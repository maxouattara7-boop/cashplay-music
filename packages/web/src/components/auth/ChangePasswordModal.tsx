'use client';

import React, { useState } from 'react';
import { Lock, X, Loader2, CheckCircle } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useLanguage } from '../../context/LanguageContext';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  token,
}) => {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.trim().length < 6) {
      setError(t('Le nouveau mot de passe doit contenir au moins 6 caractères.', 'The new password must be at least 6 characters.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('Les deux mots de passe ne correspondent pas.', 'Passwords do not match.'));
      return;
    }

    setLoading(true);
    try {
      await apiFetch('/api/v1/auth/change-password', {
        method: 'POST',
        token,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || t('Impossible de modifier le mot de passe.', 'Unable to update password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {success ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle className="mx-auto h-12 w-12 text-[#00D05B]" />
            <h3 className="text-lg font-black text-white">{t('Mot de passe mis à jour !', 'Password updated!')}</h3>
            <p className="text-xs text-gray-300">
              {t('Vous pouvez désormais vous connecter avec votre nouveau mot de passe.', 'You can now sign in with your new password.')}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#00D05B]" />
              <h3 className="text-lg font-black text-white">{t('Modifier mon mot de passe', 'Change my password')}</h3>
            </div>

            {error && (
              <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                {t('Mot de passe actuel', 'Current password')}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                {t('Nouveau mot de passe (min. 6 caractères)', 'New password (min. 6 characters)')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                {t('Confirmer le nouveau mot de passe', 'Confirm new password')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
              >
                {t('Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>{t('Enregistrer', 'Save')}</span>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
