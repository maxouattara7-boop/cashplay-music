'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, CheckCircle, CreditCard, ArrowRight, Loader2, Crown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiBaseUrl } from '../../lib/api';

export interface PurchaseTarget {
  id: string;
  title: string;
  artistName: string;
  coverUrl: string;
  priceXOF: number;
  isPreOrder?: boolean;
  isVipFlexible?: boolean;
  targetType?: 'TRACK' | 'RELEASE' | 'LABEL_SUBSCRIPTION';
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
  const [paymentMethod, setPaymentMethod] = useState<'ORANGE_MONEY' | 'MOOV_MONEY' | 'WAVE' | 'CARD'>(
    'ORANGE_MONEY'
  );
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || '');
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
    if (user?.phone && !phoneNumber) {
      setPhoneNumber(user.phone);
    }
    if (user?.token && error?.includes('connecter')) {
      setError(null);
    }
  }, [user?.phone, user?.token, phoneNumber, error]);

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
      if (!res.ok) throw new Error(data.error || 'Erreur de vérification');

      if (data.status === 'COMPLETED') {
        setPendingCheckout(null);
        setSuccess(true);
        setTimeout(() => {
          onSuccess(target);
          onClose();
        }, 1600);
      } else if (data.status === 'FAILED') {
        setPendingCheckout(null);
        setError('Le paiement a échoué ou a été annulé. Vous pouvez réessayer.');
      } else if (manual) {
        setError('Paiement toujours en attente de confirmation SasPay.');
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
      setError('Veuillez vous connecter pour finaliser votre achat.');
      onRequireAuth?.();
      return;
    }

    if (target.isVipFlexible && (Number(vipAmount) || 0) < target.priceXOF) {
      setError(`Le montant Fan VIP doit être au moins égal à ${target.priceXOF} F CFA.`);
      return;
    }

    setLoading(true);
    const apiUrl = getApiBaseUrl();

    try {
      const payload: Record<string, any> = {
        paymentMethod,
        customerPhone: phoneNumber,
        returnUrl: typeof window !== 'undefined' ? window.location.href : undefined,
      };
      if (target.targetType === 'RELEASE') {
        payload.releaseId = target.id;
      } else if (target.targetType === 'LABEL_SUBSCRIPTION') {
        payload.isLabelSubscription = true;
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
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'initiation du paiement");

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
            "Votre navigateur a bloqué l'ouverture automatique. Cliquez sur le bouton vert ci-dessous pour ouvrir SasPay."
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
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        {success ? (
          <div className="flex flex-col items-center py-6 text-center animate-fadeIn">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#008A3B]/20 text-[#008A3B] mb-3">
              <CheckCircle className="h-10 w-10" />
            </div>
            <h3 className="text-xl font-extrabold text-white">Paiement Réussi !</h3>
            <p className="mt-2 text-xs text-gray-300 max-w-xs">
              Le morceau « {target.title} » a été ajouté à votre bibliothèque « Mes Sons » pour une écoute illimitée.
            </p>
          </div>
        ) : pendingCheckout ? (
          <div className="flex flex-col items-center py-5 text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#008A3B]/20 text-[#00D05B]">
              <CreditCard className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Finalisez votre paiement sur SasPay</h3>
              <p className="mt-1.5 text-xs text-gray-300 max-w-xs">
                Réglez <span className="font-bold text-white">{finalAmount} F CFA</span> sur la page sécurisée SasPay.
                Une fois le paiement effectué, votre accès sera débloqué automatiquement.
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
                <span>Ouvrir la page de paiement SasPay</span>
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
                    <span>Vérification en cours...</span>
                  </>
                ) : (
                  <span>J&apos;ai payé, vérifier maintenant</span>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              {target.isVipFlexible && <Crown className="h-5 w-5 text-amber-400" />}
              <span>{target.isVipFlexible ? 'Achat Fan VIP' : 'Acheter le Morceau'}</span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">Paiement sécurisé via passerelle SasPay</p>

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
                    Choisissez votre montant de soutien (min. {target.priceXOF} F CFA)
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

              <div>
                <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                  Moyen de paiement :
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'ORANGE_MONEY', name: 'Orange Money' },
                    { id: 'MOOV_MONEY', name: 'Moov Money' },
                    { id: 'WAVE', name: 'Wave' },
                    { id: 'CARD', name: 'Carte Bancaire' },
                  ].map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id as any)}
                      className={`flex items-center gap-2 rounded-xl p-2.5 text-xs font-bold border transition ${
                        paymentMethod === method.id
                          ? 'border-[#008A3B] bg-[#008A3B]/20 text-white'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      <CreditCard className="h-4 w-4 text-[#008A3B]" />
                      <span>{method.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod !== 'CARD' && (
                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Numéro de téléphone Mobile Money
                  </label>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+226 70 XX XX XX"
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    Vous recevrez une invite USSD / push sur votre téléphone pour valider votre code secret.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Traitement SasPay...</span>
                  </>
                ) : (
                  <>
                    <span>Confirmer et Payer {finalAmount} F CFA</span>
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
