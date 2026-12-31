'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  PhoneCall,
  Wallet,
  CheckCircle2,
  Clock,
  Download,
  Play,
  Send,
  BarChart3,
  Loader2,
  X,
} from 'lucide-react';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { apiFetch } from '../../../lib/api';

export default function AlloMusicDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  // Validation modal
  const [validateTarget, setValidateTarget] = useState<any>(null);
  const [validationMessage, setValidationMessage] = useState('');
  const [validating, setValidating] = useState(false);

  // Payout modal
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutPhone, setPayoutPhone] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('ORANGE_MONEY');
  const [payoutSaving, setPayoutSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user?.token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/api/v1/allomusic/dashboard', { token: user.token });
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger l’espace Allo Music.');
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token || !validateTarget) return;
    setValidating(true);
    try {
      await apiFetch(`/api/v1/allomusic/requests/${validateTarget.id}/validate`, {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({ message: validationMessage.trim() }),
      });
      setValidateTarget(null);
      setValidationMessage('');
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la validation.');
    } finally {
      setValidating(false);
    }
  };

  const handlePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token) return;
    setPayoutSaving(true);
    try {
      await apiFetch('/api/v1/allomusic/payouts', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          amountXOF: Number(payoutAmount),
          phoneNumber: payoutPhone,
          paymentMethod: payoutMethod,
        }),
      });
      setPayoutOpen(false);
      setPayoutAmount('');
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la demande de retrait.');
    } finally {
      setPayoutSaving(false);
    }
  };

  const stats = data?.stats || {};
  const requests = data?.requests || [];
  const payouts = data?.payouts || [];

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Retour au catalogue', 'Back to catalog')}</span>
        </Link>

        {!user || user.role !== 'ALLOMUSIC' ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-zinc-900 p-8 text-center">
            <PhoneCall className="h-10 w-10 text-[#00D05B] mx-auto mb-3" />
            <h1 className="text-xl font-black">{t('Espace Gestion Allo Music Burkina', 'Allo Music Burkina Management')}</h1>
            <p className="mt-2 text-xs text-gray-400">
              {t(
                'Connectez-vous avec le compte de gestion Allo Music pour traiter les requêtes et suivre vos revenus.',
                'Sign in with the Allo Music management account to process requests and track your revenue.'
              )}
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E]"
            >
              {t('Se connecter', 'Sign In')}
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
            {t('Chargement de l’espace Allo Music...', 'Loading Allo Music workspace...')}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">
            {error}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                  <PhoneCall className="h-6 w-6 text-[#00D05B]" />
                  <span>{t('Tableau de bord Allo Music Burkina', 'Allo Music Burkina Dashboard')}</span>
                </h1>
                <p className="text-xs text-gray-400 mt-1">
                  {t(
                    'Validation des sonneries d’appel, écoute/téléchargement des titres et suivi financier (80% net hors part plateforme).',
                    'Ringback tone validation, track playback/download, and financial tracking (80% net excluding platform fee).'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayoutOpen(true)}
                className="rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
              >
                {t('Demander un Retrait', 'Request Payout')}
              </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-xl border border-white/10 bg-zinc-900/90 p-4">
                <span className="text-[11px] text-gray-400">{t('Total Requêtes', 'Total Requests')}</span>
                <div className="text-2xl font-black text-white mt-1">{stats.totalRequests ?? 0}</div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-zinc-900/90 p-4">
                <span className="text-[11px] text-amber-300">{t('En attente', 'Pending')}</span>
                <div className="text-2xl font-black text-amber-400 mt-1">{stats.pendingRequests ?? 0}</div>
              </div>
              <div className="rounded-xl border border-[#008A3B]/40 bg-zinc-900/90 p-4">
                <span className="text-[11px] text-gray-400">{t('Solde Disponible (80%)', 'Available Balance (80%)')}</span>
                <div className="text-xl font-black text-[#00D05B] mt-1">
                  {(stats.withdrawableXOF ?? 0).toLocaleString('fr-FR')} F
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-900/90 p-4">
                <span className="text-[11px] text-gray-400">{t('Retraits en attente', 'Pending Payouts')}</span>
                <div className="text-xl font-black text-yellow-400 mt-1">
                  {(stats.pendingPayoutsXOF ?? 0).toLocaleString('fr-FR')} F
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-zinc-900/90 p-4">
                <span className="text-[11px] text-gray-400">{t('Total retiré (début)', 'Total Withdrawn')}</span>
                <div className="text-xl font-black text-white mt-1">
                  {(stats.totalWithdrawnXOF ?? 0).toLocaleString('fr-FR')} F
                </div>
              </div>
            </div>

            {/* Statistiques Semaine / Mois passé / Année */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
              <h2 className="text-sm font-black text-white flex items-center gap-2 mb-4">
                <BarChart3 className="h-4 w-4 text-[#00D05B]" />
                <span>{t('Performances & Revenus Allo Music (hors part plateforme)', 'Allo Music Performance & Revenue (excl. platform share)')}</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-xl bg-black/40 border border-white/10 p-4">
                  <div className="text-gray-400">{t('Cette semaine', 'This week')}</div>
                  <div className="text-lg font-black text-white mt-1">
                    {(stats.weeklyEarnedXOF ?? 0).toLocaleString('fr-FR')} F CFA
                  </div>
                  <div className="text-[11px] text-[#00D05B] mt-0.5">
                    {stats.weeklyRequests ?? 0} distribution(s)
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/10 p-4">
                  <div className="text-gray-400">{t('Le mois passé', 'Last month')}</div>
                  <div className="text-lg font-black text-white mt-1">
                    {(stats.lastMonthEarnedXOF ?? 0).toLocaleString('fr-FR')} F CFA
                  </div>
                  <div className="text-[11px] text-[#00D05B] mt-0.5">
                    {stats.lastMonthRequests ?? 0} distribution(s)
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/10 p-4">
                  <div className="text-gray-400">{t('Durant l’année', 'This year')}</div>
                  <div className="text-lg font-black text-white mt-1">
                    {(stats.yearlyEarnedXOF ?? 0).toLocaleString('fr-FR')} F CFA
                  </div>
                  <div className="text-[11px] text-[#00D05B] mt-0.5">
                    {stats.yearlyRequests ?? 0} distribution(s)
                  </div>
                </div>
              </div>
            </div>

            {/* Liste des requêtes Allo Music */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-4">
              <h2 className="text-sm font-black text-white">
                {t('Requêtes de distribution Allo Music', 'Allo Music Distribution Requests')} ({requests.length})
              </h2>

              {requests.length === 0 ? (
                <p className="text-xs text-gray-400">{t('Aucune requête Allo Music pour le moment.', 'No Allo Music requests yet.')}</p>
              ) : (
                <div className="space-y-4">
                  {requests.map((req: any) => (
                    <div
                      key={req.id}
                      className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {req.coverUrl && (
                            <img
                              src={req.coverUrl}
                              alt={req.releaseTitle}
                              className="h-14 w-14 rounded-lg object-cover border border-white/10"
                            />
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">{req.releaseTitle}</span>
                              <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-gray-200">
                                {req.releaseType} • {req.tracksCount} titre(s)
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  req.status === 'VALIDATED'
                                    ? 'bg-[#008A3B]/20 text-[#00D05B]'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {req.status === 'VALIDATED' ? 'Validée' : 'En attente'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-300 mt-1">
                              <strong>Artiste :</strong> {req.artistMeta?.stageName} ({req.artistMeta?.fullName})
                            </p>
                            <p className="text-[11px] text-gray-400">
                              Contact : {req.artistMeta?.email || '—'} • {req.artistMeta?.phone || '—'} • Part Allo Music :{' '}
                              <strong className="text-[#00D05B]">
                                {(req.alloMusicShareXOF ?? 0).toLocaleString('fr-FR')} F CFA
                              </strong>
                            </p>
                            {req.artistMeta?.cardPhotoUrl && (
                              <a
                                href={req.artistMeta.cardPhotoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block mt-1 text-[11px] text-blue-400 underline hover:text-blue-300"
                              >
                                Voir photo carte BBDA / BURIDA
                              </a>
                            )}
                          </div>
                        </div>

                        {req.status === 'PENDING' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setValidateTarget(req);
                              setValidationMessage('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#008A3B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006B2E]"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Valider &amp; Notifier (160 car.)</span>
                          </button>
                        ) : (
                          <div className="rounded-lg bg-[#008A3B]/10 border border-[#008A3B]/30 px-3 py-1.5 text-[11px] text-[#00D05B] max-w-xs">
                            <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" />
                            {req.validationMessage}
                          </div>
                        )}
                      </div>

                      {/* Pistes audio avec écoute et téléchargement */}
                      {req.tracks && req.tracks.length > 0 && (
                        <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                          {req.tracks.map((t: any, idx: number) => (
                            <div
                              key={t.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-900/70 px-3 py-2 text-xs"
                            >
                              <span className="font-semibold text-gray-200">
                                {idx + 1}. {t.title}
                              </span>
                              <div className="flex items-center gap-2">
                                <audio
                                  controls
                                  src={t.audioMasterUrl || t.audioPreviewUrl}
                                  className="h-8 max-w-[220px]"
                                />
                                <a
                                  href={t.audioMasterUrl || t.audioPreviewUrl}
                                  download={`${t.title}.mp3`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#008A3B] transition"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Télécharger</span>
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Historique retraits */}
            {payouts.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3">
                <h2 className="text-sm font-black text-white">Historique des retraits Allo Music</h2>
                <div className="space-y-2 text-xs">
                  {payouts.map((p: any) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-black/40 border border-white/10 px-3 py-2"
                    >
                      <div>
                        <strong className="text-white">{p.amountXOF.toLocaleString('fr-FR')} F CFA</strong> —{' '}
                        {p.paymentMethod} ({p.phoneNumber})
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          p.status === 'PAID'
                            ? 'bg-[#008A3B]/20 text-[#00D05B]'
                            : p.status === 'REJECTED'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modale Validation <= 160 caractères */}
      {validateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleValidate}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Valider la distribution Allo Music</h3>
              <button type="button" onClick={() => setValidateTarget(null)}>
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Œuvre : <strong className="text-white">{validateTarget.releaseTitle}</strong>. Envoyez les codes ou la confirmation à l’artiste (max 160 caractères).
            </p>
            <div>
              <textarea
                required
                maxLength={160}
                rows={3}
                value={validationMessage}
                onChange={(e) => setValidationMessage(e.target.value)}
                placeholder="Ex: Votre son est disponible sur Allo Music Burkina ! Code : *123*456#..."
                className="w-full rounded-xl bg-zinc-900 border border-white/10 p-3 text-xs text-white focus:border-[#008A3B] focus:outline-none"
              />
              <div className="text-right text-[10px] text-gray-400 mt-1">
                {validationMessage.length} / 160 caractères
              </div>
            </div>
            <button
              type="submit"
              disabled={validating}
              className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
            >
              {validating ? 'Envoi...' : 'Valider et envoyer la notification'}
            </button>
          </form>
        </div>
      )}

      {/* Modale Retrait Allo Music */}
      {payoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handlePayout}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Demander un retrait Allo Music</h3>
              <button type="button" onClick={() => setPayoutOpen(false)}>
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>
            <input
              type="number"
              required
              min={500}
              max={stats.withdrawableXOF || 0}
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              placeholder={`Montant (max ${stats.withdrawableXOF || 0} F CFA)`}
              className="w-full rounded-xl bg-zinc-900 border border-white/10 px-3 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              required
              value={payoutPhone}
              onChange={(e) => setPayoutPhone(e.target.value)}
              placeholder="Numéro Mobile Money (ex: +226...)"
              className="w-full rounded-xl bg-zinc-900 border border-white/10 px-3 py-2.5 text-xs text-white"
            />
            <select
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-white/10 px-3 py-2.5 text-xs text-white"
            >
              <option value="ORANGE_MONEY">Orange Money</option>
              <option value="MOOV_MONEY">Moov Money</option>
              <option value="WAVE">Wave</option>
            </select>
            <button
              type="submit"
              disabled={payoutSaving}
              className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
            >
              {payoutSaving ? 'Envoi...' : 'Confirmer le retrait'}
            </button>
          </form>
        </div>
      )}

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
