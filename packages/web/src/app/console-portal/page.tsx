'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Shield, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../lib/api';

export default function ConsolePortalPage() {
  const router = useRouter();
  const { user, login } = useAuth();
  const { t } = useLanguage();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      router.replace('/admin');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiFetch<{ user: any; token: string }>('/api/v1/auth/console-portal', {
        method: 'POST',
        token: null,
        body: JSON.stringify({ identifier, password }),
      });

      if (!res?.user || res.user.role !== 'ADMIN') {
        throw new Error(t('Accès refusé.', 'Access denied.'));
      }

      login(res.token, res.user);
      router.replace('/admin');
    } catch (err: any) {
      setError(err.message || t('Identifiants administrateur invalides', 'Invalid administrator credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#141618] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-12 w-12 rounded-xl bg-[#008A3B]/15 border border-[#008A3B]/40 flex items-center justify-center mb-4">
            <Shield className="h-6 w-6 text-[#008A3B]" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">{t('Portail Console', 'Console Portal')}</h1>
          <p className="text-xs text-gray-400 mt-1">{t("Accès réservé à l'administration", 'Administration access only')}</p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
          <div>
            <label htmlFor="admin-identifier" className="block text-xs font-medium text-gray-300 mb-2">
              {t('Identifiant', 'Identifier')}
            </label>
            <input
              id="admin-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] px-4 py-3 text-sm text-white focus:border-[#008A3B] focus:outline-none transition"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-gray-300 mb-2">
              {t('Mot de passe', 'Password')}
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] pl-10 pr-11 py-3 text-sm text-white focus:border-[#008A3B] focus:outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                aria-label={showPassword ? t('Masquer', 'Hide') : t('Afficher', 'Show')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#008A3B] px-4 py-3 text-sm font-semibold text-white hover:bg-[#006B2E] disabled:opacity-50 transition"
          >
            {loading ? t('Vérification...', 'Verifying...') : t('Accéder à la console', 'Access Console')}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
