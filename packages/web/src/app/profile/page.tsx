'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../lib/api';
import { ArrowLeft, Zap, MessageSquare, Lock, Camera, Lightbulb, X, CheckCircle } from 'lucide-react';

export default function MelomaneProfilePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profile, setProfile] = useState<any | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [suggestionMsg, setSuggestionMsg] = useState('');
  const [sendingSuggestion, setSendingSuggestion] = useState(false);
  const [suggestionSent, setSuggestionSent] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user?.token) return;
    try {
      const res = await apiFetch<{ profile: any }>('/api/v1/community/profile/me', {
        token: user.token,
      });
      setProfile(res.profile);
      setAvatarUrl(res.profile?.avatarUrl || '');
    } catch {
      // ignore
    }
  }, [user?.token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveAvatar = async (nextUrl: string) => {
    if (!user?.token) return;
    setSaving(true);
    try {
      await apiFetch('/api/v1/community/profile/me', {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({ avatarUrl: nextUrl }),
      });
      await loadProfile();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Retour au catalogue', 'Back to catalog')}</span>
        </Link>

        {!user ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-[#008A3B] mb-3" />
            <h1 className="text-xl font-black text-white">{t('Connectez-vous pour voir votre Profil & Boosts', 'Sign in to view your Profile & Boosts')}</h1>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="mt-4 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white"
            >
              {t('Connexion', 'Sign In')}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="rounded-2xl border border-yellow-500/30 bg-gradient-to-r from-zinc-900 via-zinc-950 to-black p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="h-24 w-24 rounded-full object-cover border-2 border-[#008A3B]"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#008A3B] text-3xl font-black text-white">
                    {(user.fullName?.[0] || 'C').toUpperCase()}
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-zinc-800 border border-white/20 hover:bg-[#008A3B]">
                  <Camera className="h-4 w-4 text-white" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => {
                        if (typeof r.result === 'string') {
                          setAvatarUrl(r.result);
                          handleSaveAvatar(r.result);
                        }
                      };
                      r.readAsDataURL(f);
                    }}
                  />
                </label>
              </div>

              <div className="flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-yellow-500/15 border border-yellow-500/30 px-3 py-1 text-xs font-black text-yellow-300 mb-2">
                  <Zap className="h-4 w-4" />
                  <span>{String(profile?.boostScore ?? 0).padStart(3, '0')} Boosts ⚡</span>
                </div>
                <p className="text-xs text-gray-400">
                  {t(
                    '+100 Boosts par achat simple • +200 par Achat Fan VIP • +5 par commentaire • +200 par parrainage abouti',
                    '+100 Boosts per purchase • +200 per VIP Fan Buy • +5 per comment • +200 per qualified referral'
                  )}
                </p>
                {saving && <p className="text-[11px] text-[#00D05B] mt-1">{t('Photo enregistrée...', 'Photo saved...')}</p>}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSuggestionSent(false);
                    setSuggestionOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-amber-400 transition"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>{t('Suggestions à CashPlay', 'Suggestions for CashPlay')}</span>
                </button>
                <Link
                  href="/cashplayers"
                  className="rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] text-center"
                >
                  {t('Rejoindre Les CashPlayers', 'Join The CashPlayers')}
                </Link>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
              <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#008A3B]" />
                <span>{t('Historique de mes commentaires', 'My Comment History')} ({profile?.comments?.length || 0})</span>
              </h2>
              {!profile?.comments?.length ? (
                <p className="text-xs text-gray-400">{t('Aucun commentaire publié pour le moment.', 'No comments posted yet.')}</p>
              ) : (
                <div className="space-y-2.5">
                  {profile.comments.map((c: any) => (
                    <div key={c.id} className="rounded-xl bg-black/40 p-3 border border-white/5 text-xs">
                      <span className="font-bold text-[#00D05B]">{c.track?.title}</span>
                      <p className="text-gray-300 mt-1">{c.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      {suggestionOpen && user?.token && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl border border-amber-500/40 bg-zinc-950 p-6 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setSuggestionOpen(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {suggestionSent ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle className="mx-auto h-12 w-12 text-[#00D05B]" />
                <h3 className="text-lg font-black text-white">{t('Merci pour votre suggestion !', 'Thank you for your suggestion!')}</h3>
                <p className="text-xs text-gray-300">
                  {t("Votre message a bien été transmis à l'équipe CashPlay Music.", 'Your message has been sent to the CashPlay Music team.')}
                </p>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!suggestionMsg.trim()) return;
                  setSendingSuggestion(true);
                  try {
                    await apiFetch('/api/v1/suggestions', {
                      method: 'POST',
                      token: user.token,
                      body: JSON.stringify({ message: suggestionMsg.trim() }),
                    });
                    setSuggestionMsg('');
                    setSuggestionSent(true);
                    setTimeout(() => setSuggestionOpen(false), 1600);
                  } finally {
                    setSendingSuggestion(false);
                  }
                }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-amber-400" />
                  <h3 className="text-lg font-black text-white">{t('Suggestions à CashPlay', 'Suggestions for CashPlay')}</h3>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed rounded-xl bg-white/5 p-3 border border-white/10">
                  {t(
                    'Votre avis nous intéresse, dites nous ce que vous pensez de CashPlay et faites nous des suggestions pour son amélioration. Nous ferons de notre mieux pour vous satisfaire.',
                    'Your feedback matters to us! Tell us what you think about CashPlay and share your suggestions for improvement.'
                  )}
                </p>
                <textarea
                  rows={4}
                  required
                  value={suggestionMsg}
                  onChange={(e) => setSuggestionMsg(e.target.value)}
                  placeholder={t('Écrivez votre avis ou suggestion ici...', 'Write your feedback or suggestion here...')}
                  className="w-full rounded-xl bg-white/10 p-3 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="submit"
                  disabled={sendingSuggestion}
                  className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
                >
                  {sendingSuggestion ? t('Envoi en cours...', 'Sending...') : t('Envoyer', 'Send')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
