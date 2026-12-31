'use client';

import React, { useState } from 'react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Heart, Loader2, X, CheckCircle } from 'lucide-react';

interface SupportArtistModalProps {
  artistId: string | null;
  artistName: string;
  isOpen: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
}

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

export const SupportArtistModal: React.FC<SupportArtistModalProps> = ({
  artistId,
  artistName,
  isOpen,
  onClose,
  onRequireAuth,
}) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [amountXOF, setAmountXOF] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState('ORANGE_MONEY');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen || !artistId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token) {
      onRequireAuth();
      return;
    }
    const parsedAmount = Number.parseInt(amountXOF, 10);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      setError(t('Le montant minimum de soutien est de 100 F CFA.', 'Minimum support amount is 100 F CFA.'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/artists/${artistId}/support`, {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          amountXOF: parsedAmount,
          paymentMethod,
          message: message.trim() || undefined,
        }),
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || t('Impossible de finaliser le soutien.', 'Unable to complete support.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setSuccess(false);
            setError(null);
            onClose();
          }}
          className="absolute right-4 top-4 text-gray-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {success ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle className="mx-auto h-12 w-12 text-[#00D05B]" />
            <h3 className="text-lg font-black text-white">{t('Merci pour votre soutien !', 'Thank you for your support!')}</h3>
            <p className="text-xs text-gray-300">
              {t('Votre don de', 'Your donation of')} <span className="font-bold text-white">{amountXOF} F CFA</span>{' '}
              {t('a été crédité pour', 'has been credited to')}{' '}
              <span className="font-bold text-[#00D05B]">{artistName}</span> (+50 {t('Boosts gagnés', 'Boosts earned')}).
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccess(false);
                onClose();
              }}
              className="mt-2 w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              {t('Fermer', 'Close')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/15 border border-amber-500/30">
                <Heart className="h-5 w-5 text-amber-400 fill-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">{t("Soutenir l'artiste", 'Support the artist')}</h3>
                <p className="text-xs text-gray-400">{artistName}</p>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                {t('Montant du soutien (F CFA)', 'Support amount (F CFA)')}
              </label>
              <div className="grid grid-cols-4 gap-2 mb-2">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountXOF(String(amt))}
                    className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                      amountXOF === String(amt)
                        ? 'bg-[#008A3B] border-[#008A3B] text-white'
                        : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {amt} F
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={100}
                value={amountXOF}
                onChange={(e) => setAmountXOF(e.target.value)}
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1.5">
                {t('Moyen de paiement', 'Payment method')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['ORANGE_MONEY', 'MOOV_MONEY', 'WAVE'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`rounded-lg py-2 text-[10px] font-bold border transition ${
                      paymentMethod === m
                        ? 'bg-[#008A3B] border-[#008A3B] text-white'
                        : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                {t("Message d'encouragement (optionnel)", 'Encouragement message (optional)')}
              </label>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("Force à toi l'artiste !", 'Keep going!')}
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-xs font-black text-black hover:bg-amber-400 transition disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
              <span>{submitting ? t('Traitement...', 'Processing...') : `${t('Envoyer', 'Send')} ${amountXOF || 0} F CFA`}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
