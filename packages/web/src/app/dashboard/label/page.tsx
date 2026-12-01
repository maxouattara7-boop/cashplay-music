'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { PurchaseModal, PurchaseTarget } from '../../../components/payments/PurchaseModal';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch } from '../../../lib/api';
import {
  ArrowLeft,
  Building2,
  Users,
  Music,
  DollarSign,
  Plus,
  CheckCircle,
  Lock,
  Loader2,
  CreditCard,
} from 'lucide-react';

export default function LabelDashboardPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);

  // Modales Roster & Retrait & Distribution
  const [rosterModalOpen, setRosterModalOpen] = useState(false);
  const [stageName, setStageName] = useState('');
  const [artistEmail, setArtistEmail] = useState('');
  const [artistSplitPct, setArtistSplitPct] = useState('70');
  const [savingRoster, setSavingRoster] = useState(false);

  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('5000');
  const [payoutPhone, setPayoutPhone] = useState(user?.phone || '+226 76 98 76 54');
  const [payoutMethod, setPayoutMethod] = useState('WAVE');
  const [payoutSuccess, setPayoutSuccess] = useState(false);

  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [releaseGenre, setReleaseGenre] = useState('Afrobeats');
  const [trackPrice, setTrackPrice] = useState('500');
  const [audioUrl, setAudioUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600');
  const [submittingRelease, setSubmittingRelease] = useState(false);

  const loadLabelData = useCallback(async () => {
    if (!user?.token || user.role !== 'LABEL') return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/api/v1/labels/me', { token: user.token });
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger votre espace label');
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    loadLabelData();
  }, [loadLabelData]);

  const handleAddRosterArtist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token || !stageName.trim()) return;
    setSavingRoster(true);
    setError(null);
    try {
      await apiFetch('/api/v1/labels/roster', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          stageName: stageName.trim(),
          email: artistEmail.trim() || undefined,
          artistSplitPct: Number(artistSplitPct),
        }),
      });
      setStageName('');
      setArtistEmail('');
      setRosterModalOpen(false);
      await loadLabelData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingRoster(false);
    }
  };

  const handleUpdateSplit = async (relationId: string, nextSplit: number) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/labels/roster/${relationId}`, {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({ artistSplitPct: nextSplit }),
      });
      await loadLabelData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRequestPayout = async () => {
    if (!user?.token) return;
    setError(null);
    try {
      await apiFetch('/api/v1/payouts/request', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          amountXOF: Number(payoutAmount),
          phoneNumber: payoutPhone,
          paymentMethod: payoutMethod,
        }),
      });
      setPayoutSuccess(true);
      await loadLabelData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePublishLabelRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token || !releaseTitle.trim() || !audioUrl.trim()) return;
    setSubmittingRelease(true);
    setError(null);
    try {
      const { release } = await apiFetch<{ release: any }>('/api/v1/releases', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          title: releaseTitle.trim(),
          type: releaseType,
          genre: releaseGenre.trim() || 'Afrobeats',
          coverUrl: coverUrl.trim(),
          isGlobalDistribution: true,
        }),
      });

      await apiFetch('/api/v1/tracks', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          releaseId: release.id,
          title: releaseTitle.trim(),
          durationSeconds: 195,
          priceXOF: Math.max(100, Number(trackPrice) || 500),
          audioMasterUrl: audioUrl.trim(),
          audioPreviewUrl: audioUrl.trim(),
        }),
      });

      setReleaseTitle('');
      setAudioUrl('');
      setReleaseModalOpen(false);
      await loadLabelData();
    } catch (err: any) {
      setError(err.message || 'Impossible de publier ce projet');
    } finally {
      setSubmittingRelease(false);
    }
  };

  const profile = data?.profile;
  const stats = data?.stats || {
    rosterCount: 0,
    releasesCount: 0,
    totalSales: 0,
    totalStreams: 0,
    withdrawableXOF: 0,
  };
  const roster = data?.roster || [];
  const releases = data?.releases || [];

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l accueil</span>
        </Link>

        {!user || user.role !== 'LABEL' ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-[#008A3B] mb-3" />
            <h1 className="text-xl font-black text-white">Espace Label & Roster</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              Connectez-vous avec un compte Label pour gérer votre roster d'artistes, vos répartitions de revenus et votre abonnement annuel (15 000 F CFA/an).
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              Connexion Label
            </button>
          </div>
        ) : (
          <>
            {/* En-tête Label */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#006B2E]/30 via-zinc-950 to-black p-6 border border-[#008A3B]/30">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-6 w-6 text-[#008A3B]" />
                  <h1 className="text-2xl font-black text-white">
                    {profile?.labelName || user.fullName || 'Espace Label'}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                      profile?.isSubscriptionActive
                        ? 'bg-[#008A3B]/20 text-[#008A3B] border-[#008A3B]/30'
                        : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                    }`}
                  >
                    {profile?.isSubscriptionActive ? 'Abonnement Actif' : 'Abonnement Inactif'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Forfait annuel 15 000 F CFA/an • Gestion multi-artistes et splits de commissions (80% créateurs)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!profile?.isSubscriptionActive && (
                  <button
                    onClick={() =>
                      setPurchaseTarget({
                        id: profile?.id || user.id,
                        title: 'Abonnement Annuel Label CashPlay',
                        artistName: profile?.labelName || user.fullName,
                        coverUrl: '/cashplay-logo.jpg',
                        priceXOF: 15000,
                        targetType: 'LABEL_SUBSCRIPTION',
                      })
                    }
                    className="flex items-center gap-1.5 rounded-xl bg-yellow-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-yellow-400 transition"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Activer (15 000 F)</span>
                  </button>
                )}
                <button
                  onClick={() => setRosterModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Ajouter un artiste</span>
                </button>
                <button
                  onClick={() => setReleaseModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <Music className="h-4 w-4 text-emerald-400" />
                  <span>Publier un projet</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-gray-400">
                <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
                Chargement de votre espace label...
              </div>
            ) : (
              <>
                {/* KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Solde Label Disponible</span>
                      <DollarSign className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} F
                    </div>
                    <button
                      onClick={() => setPayoutModalOpen(true)}
                      className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#008A3B] transition"
                    >
                      Demander Retrait
                    </button>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Artistes en Roster</span>
                      <Users className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{stats.rosterCount}</div>
                    <p className="mt-3 text-[11px] text-gray-400">Contrats & splits configurés</p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Projets Publiés</span>
                      <Music className="h-4 w-4 text-yellow-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{stats.releasesCount}</div>
                    <p className="mt-3 text-[11px] text-gray-400">{stats.totalSales} ventes totales</p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Écoutes Cumulées</span>
                      <Music className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(stats.totalStreams || 0).toLocaleString('fr-FR')}
                    </div>
                    <p className="mt-3 text-[11px] text-gray-400">Web & App Mobile</p>
                  </div>
                </div>

                {/* Roster & Splits */}
                <section className="mt-10">
                  <h2 className="text-lg font-bold text-white mb-4">Roster Artistes & Répartition des Revenus</h2>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Artiste</th>
                          <th className="p-3.5">Email</th>
                          <th className="p-3.5">Part Artiste</th>
                          <th className="p-3.5">Part Label</th>
                          <th className="p-3.5 text-right">Ajuster Split</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {roster.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-gray-400">
                              Aucun artiste dans votre roster pour le moment.
                            </td>
                          </tr>
                        ) : (
                          roster.map((rel: any) => (
                            <tr key={rel.id} className="hover:bg-white/5 transition">
                              <td className="p-3.5 font-bold text-white">{rel.artist?.stageName}</td>
                              <td className="p-3.5 text-gray-400">{rel.artist?.user?.email || '—'}</td>
                              <td className="p-3.5 font-bold text-[#008A3B]">{rel.artistSplitPct}%</td>
                              <td className="p-3.5 font-bold text-yellow-400">{rel.labelSplitPct}%</td>
                              <td className="p-3.5 text-right">
                                <div className="inline-flex gap-1.5">
                                  {[50, 60, 70, 80].map((pct) => (
                                    <button
                                      key={pct}
                                      onClick={() => handleUpdateSplit(rel.id, pct)}
                                      className={`rounded px-2 py-1 text-[10px] font-bold transition ${
                                        rel.artistSplitPct === pct
                                          ? 'bg-[#008A3B] text-white'
                                          : 'bg-white/10 text-gray-300 hover:bg-white/20'
                                      }`}
                                    >
                                      {pct}/{100 - pct}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Catalogue du Label */}
                <section className="mt-10">
                  <h2 className="text-lg font-bold text-white mb-4">Projets du Label</h2>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Projet</th>
                          <th className="p-3.5">Artiste</th>
                          <th className="p-3.5">Format</th>
                          <th className="p-3.5">Pistes</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {releases.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-gray-400">
                              Aucun projet associé au label.
                            </td>
                          </tr>
                        ) : (
                          releases.map((r: any) => (
                            <tr key={r.id}>
                              <td className="p-3.5 font-bold text-white">{r.title}</td>
                              <td className="p-3.5 text-[#008A3B]">{r.artist?.stageName || profile?.labelName}</td>
                              <td className="p-3.5">{r.type}</td>
                              <td className="p-3.5">{r.tracks?.length || 0}</td>
                              <td className="p-3.5 text-green-400">
                                {r.isDistributionPaid ? 'Actif' : 'En attente de règlement'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* Modal Ajout Artiste au Roster */}
      {rosterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={handleAddRosterArtist}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-black text-white">Ajouter un artiste au Roster</h3>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Nom de scène</label>
              <input
                type="text"
                required
                value={stageName}
                onChange={(e) => setStageName(e.target.value)}
                placeholder="Ex: Kayawoto"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Email de l'artiste (optionnel)</label>
              <input
                type="email"
                value={artistEmail}
                onChange={(e) => setArtistEmail(e.target.value)}
                placeholder="artiste@cashplay.africa"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                Part reversée à l'artiste (%) — Label : {100 - (Number(artistSplitPct) || 0)}%
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={artistSplitPct}
                onChange={(e) => setArtistSplitPct(e.target.value)}
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRosterModalOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingRoster}
                className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
              >
                {savingRoster ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Retrait Label */}
      {payoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <h3 className="text-lg font-black text-white">Demande de Retrait Label</h3>
            {payoutSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <p className="text-sm font-bold text-white">Demande enregistrée !</p>
                <button
                  onClick={() => {
                    setPayoutSuccess(false);
                    setPayoutModalOpen(false);
                  }}
                  className="mt-4 rounded-xl bg-[#008A3B] px-5 py-2 text-xs font-bold text-white"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="number"
                  min={500}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                  placeholder="Montant (>= 500 F CFA)"
                />
                <div className="grid grid-cols-3 gap-2">
                  {['ORANGE_MONEY', 'MOOV_MONEY', 'WAVE'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayoutMethod(m)}
                      className={`rounded-xl py-2 text-[11px] font-bold border ${
                        payoutMethod === m
                          ? 'border-[#008A3B] bg-[#008A3B]/20 text-white'
                          : 'border-white/10 bg-white/5 text-gray-400'
                      }`}
                    >
                      {m.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                  placeholder="Numéro Mobile Money"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPayoutModalOpen(false)}
                    className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestPayout}
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
                  >
                    Valider
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Publication Projet Label */}
      {releaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <h3 className="text-lg font-black text-white">Publier un Projet du Label</h3>
            <form onSubmit={handlePublishLabelRelease} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                placeholder="Titre du Single / EP / Album"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={releaseType}
                  onChange={(e) => setReleaseType(e.target.value as 'SINGLE' | 'EP' | 'ALBUM')}
                  className="rounded-xl bg-zinc-900 border border-white/10 py-2.5 px-3 text-xs text-white"
                >
                  <option value="SINGLE">SINGLE</option>
                  <option value="EP">EP</option>
                  <option value="ALBUM">ALBUM</option>
                </select>
                <input
                  type="text"
                  value={releaseGenre}
                  onChange={(e) => setReleaseGenre(e.target.value)}
                  placeholder="Genre"
                  className="rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                />
              </div>
              <input
                type="number"
                min={100}
                value={trackPrice}
                onChange={(e) => setTrackPrice(e.target.value)}
                placeholder="Prix du titre (FCFA)"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
              <input
                type="url"
                required
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="URL Audio Master (MP3/WAV HTTPS)"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
              <input
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="URL Pochette"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReleaseModalOpen(false)}
                  className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submittingRelease}
                  className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
                >
                  {submittingRelease ? 'Envoi...' : 'Soumettre à la modération'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onSuccess={() => loadLabelData()}
      />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
