'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, CheckCircle, CreditCard, ArrowRight, Loader2, Crown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { getApiBaseUrl } from '../../lib/api';
import { recordAbandonedPayment, clearAbandonedPayment } from './PaymentReminderPopup';

export interface PurchaseTarget {
  id: string;
  title: string;
  artistName: string;
  coverUrl: string;
  priceXOF: number;
  isPreOrder?: boolean;
  isVipFlexible?: boolean;
  targetType?:
    | 'TRACK'
    | 'RELEASE'
    | 'RELEASE_BUY'
    | 'LABEL_SUBSCRIPTION'
    | 'AD_CAMPAIGN'
    | 'AUDIO_AD'
    | 'PLAYLIST';
}

interface PurchaseModalProps {
  target: PurchaseTarget | null;
  onClose: () => void;
  onSuccess: (target: PurchaseTarget) => void;
  onRequireAuth?: () => void;
}

export const PurchaseModal: React.FC<PurchaseModalProps> = ({
  target,
  onClose,
  onSuccess,
  onRequireAuth,
}) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [vipAmount, setVipAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<{
    orderId: string;
    paymentUrl: string;
  } | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    if (target) {
      setVipAmount(String(target.isVipFlexible ? target.priceXOF * 2 : target.priceXOF));
      setError(null);
      setSuccess(false);
      setPendingCheckout(null);
    }
  }, [target]);

  useEffect(() => {
    if (user?.token && error?.includes('connecter')) {
      setError(null);
    }
  }, [user?.token, error]);

  const checkOrderStatus = async (orderId: string, manual = false) => {
    const token = user?.token || localStorage.getItem('cashplay_token');
    if (!token || !target) return;
    if (manual) setCheckingStatus(true);
    try {
      const apiUrl = getApiBaseUrl();
      const res = await fetch(`${apiUrl}/api/v1/payments/orders/${orderId}/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Erreur de vérification', 'Verification error'));

      if (data.status === 'COMPLETED') {
        clearAbandonedPayment(target.id);
        setPendingCheckout(null);
        setSuccess(true);
        setTimeout(() => {
          onSuccess(target);
          onClose();
        }, 1600);
      } else if (data.status === 'FAILED') {
        if (!target.targetType || target.targetType === 'TRACK') {
          recordAbandonedPayment(target);
        }
        setPendingCheckout(null);
        setError(t('Le paiement a échoué ou a été annulé. Vous pouvez réessayer.', 'Payment failed or was cancelled. Please try again.'));
      } else if (manual) {
        setError(t('Paiement toujours en attente de confirmation SasPay.', 'Payment still awaiting SasPay confirmation.'));
      }
    } catch (err: any) {
      if (manual) setError(err.message);
    } finally {
      if (manual) setCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (!pendingCheckout || success) return;
    const interval = setInterval(() => {
      void checkOrderStatus(pendingCheckout.orderId, false);
    }, 3000);
    return () => clearInterval(interval);
  }, [pendingCheckout, success]);

  if (!target) return null;

  const finalAmount = target.isVipFlexible
    ? Math.max(target.priceXOF, Number(vipAmount) || target.priceXOF)
    : target.priceXOF;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const token = user?.token || localStorage.getItem('cashplay_token');
    if (!token) {
      setError(t('Veuillez vous connecter pour finaliser votre achat.', 'Please sign in to complete your purchase.'));
      onRequireAuth?.();
      return;
    }

    if (target.isVipFlexible && (Number(vipAmount) || 0) < target.priceXOF) {
      setError(`${t('Le montant Fan VIP doit être au moins égal à', 'VIP Fan amount must be at least')} ${target.priceXOF} F CFA.`);
      return;
    }

    setLoading(true);
    const apiUrl = getApiBaseUrl();

    try {
      const payload: Record<string, any> = {
        paymentMethod: 'SASPAY_CHECKOUT',
        customerPhone: user?.phone || undefined,
        returnUrl: typeof window !== 'undefined' ? window.location.href : undefined,
      };
      if (target.targetType === 'RELEASE') {
        payload.releaseId = target.id;
      } else if (target.targetType === 'RELEASE_BUY') {
        payload.buyReleaseId = target.id;
      } else if (target.targetType === 'LABEL_SUBSCRIPTION') {
        payload.isLabelSubscription = true;
      } else if (target.targetType === 'AD_CAMPAIGN') {
        payload.adBannerId = target.id;
      } else if (target.targetType === 'AUDIO_AD') {
        payload.audioAdId = target.id;
      } else if (target.targetType === 'PLAYLIST') {
        payload.playlistId = target.id;
      } else {
        payload.trackId = target.id;
        if (target.isVipFlexible) {
          payload.customAmountXOF = finalAmount;
        }
      }

      const res = await fetch(`${apiUrl}/api/v1/payments/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("Erreur lors de l'initiation du paiement", 'Payment initiation error'));

      if (data.mode === 'sandbox') {
        await fetch(`${apiUrl}/api/v1/payments/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: data.orderId,
            status: 'SUCCESS',
            signature: 'valid_dev_signature_saspay',
          }),
        });

        setSuccess(true);
        setTimeout(() => {
          onSuccess(target);
          onClose();
        }, 1600);
        return;
      }

      setPendingCheckout({ orderId: data.orderId, paymentUrl: data.paymentUrl });
      if (typeof window !== 'undefined' && data.paymentUrl) {
        const popup = window.open(data.paymentUrl, '_blank', 'noopener,noreferrer');
        if (!popup) {
          setError(
            t(
              "Votre navigateur a bloqué l'ouverture automatique. Cliquez sur le bouton vert ci-dessous pour ouvrir SasPay.",
              'Your browser blocked the automatic popup. Click the green button below to open SasPay.'
            )
          );
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#008A3B]/40 bg-zinc-950 p-6 shadow-2xl">
        <button
          onClick={() => {
            if (pendingCheckout && !success && (!target.targetType || target.targetType === 'TRACK')) {
              recordAbandonedPayment(target);
            }
            onClose();
          }}
          className="absolute right-4 top-4 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        {success ? (
          <div className="flex flex-col items-center py-6 text-center animate-fadeIn">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#008A3B]/20 text-[#008A3B] mb-3">
              <CheckCircle className="h-10 w-10" />
            </div>
            <h3 className="text-xl font-extrabold text-white">{t('Paiement Réussi !', 'Payment Successful!')}</h3>
            <p className="mt-2 text-xs text-gray-300 max-w-xs">
              {t('Le morceau', 'The track')} « {target.title} »{' '}
              {t('a été ajouté à votre bibliothèque « Mes Sons » pour une écoute illimitée.', 'has been added to your “My Tracks” library for unlimited listening.')}
            </p>
          </div>
        ) : pendingCheckout ? (
          <div className="flex flex-col items-center py-5 text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#008A3B]/20 text-[#00D05B]">
              <CreditCard className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">{t('Finalisez votre paiement sur SasPay', 'Complete your payment on SasPay')}</h3>
              <p className="mt-1.5 text-xs text-gray-300 max-w-xs">
                {t('Réglez', 'Pay')} <span className="font-bold text-white">{finalAmount} F CFA</span>{' '}
                {t(
                  'sur la page sécurisée SasPay. Une fois le paiement effectué, votre accès sera débloqué automatiquement.',
                  'on the secure SasPay page. Once paid, your access will unlock automatically.'
                )}
              </p>
            </div>

            {error && (
              <div className="w-full rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                {error}
              </div>
            )}

            <div className="w-full space-y-2.5">
              <a
                href={pendingCheckout.paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
              >
                <span>{t('Ouvrir la page de paiement SasPay', 'Open SasPay payment page')}</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              <button
                type="button"
                disabled={checkingStatus}
                onClick={() => void checkOrderStatus(pendingCheckout.orderId, true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/10 transition disabled:opacity-50"
              >
                {checkingStatus ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{t('Vérification en cours...', 'Checking status...')}</span>
                  </>
                ) : (
                  <span>{t("J'ai payé, vérifier maintenant", 'I paid, verify now')}</span>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              {target.isVipFlexible && <Crown className="h-5 w-5 text-amber-400" />}
              <span>{target.isVipFlexible ? t('Achat Fan VIP', 'VIP Fan Buy') : t('Acheter le Morceau', 'Buy Track')}</span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">{t('Paiement sécurisé via passerelle SasPay', 'Secure payment via SasPay gateway')}</p>

            {/* Récapitulatif Titre */}
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/5 p-3 border border-white/5">
              <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-zinc-800">
                <Image src={target.coverUrl} alt={target.title} fill className="object-cover" />
              </div>
              <div className="flex-1 overflow-hidden">
                <h4 className="truncate text-sm font-bold text-white">{target.title}</h4>
                <p className="truncate text-xs text-gray-400">{target.artistName}</p>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-[#008A3B]">{finalAmount} F CFA</span>
              </div>
            </div>

            {error && (
              <div className="mt-3 rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handlePay} className="mt-5 space-y-4">
              {target.isVipFlexible && (
                <div>
                  <label className="text-xs font-semibold text-amber-300 block mb-1">
                    {t('Choisissez votre montant de soutien (min.', 'Choose your support amount (min.')} {target.priceXOF} F CFA)
                  </label>
                  <input
                    type="number"
                    min={target.priceXOF}
                    required
                    value={vipAmount}
                    onChange={(e) => setVipAmount(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-[11px] text-gray-300">
                {t('Vous choisirez votre moyen de paiement (', 'You will choose your payment method (')}
                <span className="font-semibold text-white">Orange Money, Moov, MTN, Wave {t('ou Carte bancaire', 'or Bank card')}</span>
                {t(') directement sur la page sécurisée SasPay.', ') directly on the secure SasPay page.')}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t('Traitement SasPay...', 'Processing SasPay...')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('Confirmer et Payer', 'Confirm & Pay')} {finalAmount} F CFA</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
