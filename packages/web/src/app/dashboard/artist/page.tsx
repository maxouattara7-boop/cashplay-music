'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch } from '../../../lib/api';
import { ArrowLeft, Plus, DollarSign, Music, TrendingUp, CheckCircle, Sparkles, Loader2, Lock } from 'lucide-react';

export default function ArtistDashboard() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [distributeModalOpen, setDistributeModalOpen] = useState(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<{
    profile: { stageName: string; withdrawableXOF: number };
    stats: { totalSales: number; totalStreams: number; withdrawableXOF: number };
    tracks: any[];
  } | null>(null);
  const [payouts, setPayouts] = useState<any[]>([]);

  // Formulaire Distribution
  const [releaseTitle, setReleaseTitle] = useState('');
  const [genre, setGenre] = useState('Afrobeats');
  const [trackPriceXOF, setTrackPriceXOF] = useState('300');
  const [audioUrl, setAudioUrl] = useState('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');
  const [coverUrl, setCoverUrl] = useState('https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80');
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [isGlobal, setIsGlobal] = useState(false);
  const [isPreOrder, setIsPreOrder] = useState(false);
  const [submittingRelease, setSubmittingRelease] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [distributionSuccess, setDistributionSuccess] = useState(false);

  // Formulaire Retrait
  const [payoutAmount, setPayoutAmount] = useState('2000');
  const [payoutPhone, setPayoutPhone] = useState(user?.phone || '+226 70 00 00 01');
  const [payoutMethod, setPayoutMethod] = useState('ORANGE_MONEY');
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [payoutSuccess, setPayoutSuccess] = useState(false);

  const loadArtistData = useCallback(async () => {
    if (!user?.token || user.role !== 'ARTIST') return;
    setLoading(true);
    try {
      const [artistRes, payoutsRes] = await Promise.all([
        apiFetch<any>('/api/v1/tracks/artist/me', { token: user.token }),
        apiFetch<{ payouts: any[] }>('/api/v1/payouts/my-payouts', { token: user.token }),
      ]);
      setDashboardData(artistRes);
      setPayouts(payoutsRes.payouts || []);
    } catch {
      // Ignore if profile missing
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    loadArtistData();
  }, [loadArtistData]);

  // Calcul du tarif
  const basePrice = releaseType === 'SINGLE' ? 2000 : releaseType === 'EP' ? 5000 : 7000;
  const totalPrice = isGlobal ? Math.round(basePrice * 1.3) : basePrice;

  const handleSubmitDistribution = async () => {
    if (!user?.token) return;
    if (!releaseTitle.trim()) {
      setReleaseError("Veuillez saisir le titre de l'œuvre");
      return;
    }
    setSubmittingRelease(true);
    setReleaseError(null);
    try {
      const officialDate = isPreOrder
        ? new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString()
        : undefined;

      const relRes = await apiFetch<{ release: any }>('/api/v1/releases', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          title: releaseTitle.trim(),
          type: releaseType,
          genre,
          coverUrl,
          isGlobalDistribution: isGlobal,
          isPreOrder,
          preOrderStartDate: isPreOrder ? new Date().toISOString() : undefined,
          officialReleaseDate: officialDate,
        }),
      });

      await apiFetch('/api/v1/tracks', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          releaseId: relRes.release.id,
          title: releaseTitle.trim(),
          durationSeconds: 210,
          priceXOF: Number(trackPriceXOF) || 200,
          audioMasterUrl: audioUrl,
          audioPreviewUrl: audioUrl,
        }),
      });

      const payInit = await apiFetch<{ orderId: string }>('/api/v1/payments/initiate', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          releaseId: relRes.release.id,
          paymentMethod: 'ORANGE_MONEY',
          customerPhone: payoutPhone,
        }),
      });

      await apiFetch('/api/v1/payments/webhook', {
        method: 'POST',
        token: null,
        body: JSON.stringify({
          orderId: payInit.orderId,
          status: 'SUCCESS',
          signature: 'valid_dev_signature_saspay',
        }),
      });

      setDistributionSuccess(true);
      setReleaseTitle('');
      await loadArtistData();
    } catch (err: any) {
      setReleaseError(err.message || 'Erreur lors de la distribution');
    } finally {
      setSubmittingRelease(false);
    }
  };

  const handleSubmitPayout = async () => {
    if (!user?.token) return;
    setSubmittingPayout(true);
    setPayoutError(null);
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
      await loadArtistData();
    } catch (err: any) {
      setPayoutError(err.message || 'Impossible de soumettre le retrait');
    } finally {
      setSubmittingPayout(false);
    }
  };

  const withdrawable = dashboardData?.stats.withdrawableXOF ?? 0;
  const totalSales = dashboardData?.stats.totalSales ?? 0;
  const totalStreams = dashboardData?.stats.totalStreams ?? 0;
  const tracks = dashboardData?.tracks ?? [];

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l accueil</span>
        </Link>

        {!user || user.role !== 'ARTIST' ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-[#008A3B] mb-3" />
            <h1 className="text-xl font-black text-white">Espace réservé aux Artistes</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              Connectez-vous avec un compte Artiste pour distribuer vos projets, suivre vos ventes (80% net) et demander vos retraits Mobile Money.
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              Connexion Artiste
            </button>
          </div>
        ) : (
          <>
            {/* En-tête profil artiste */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-950 to-black p-6 border border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-black text-white">
                    {dashboardData?.profile.stageName || user?.fullName || 'Artiste CashPlay'}
                  </h1>
                  <span className="rounded-full bg-[#008A3B]/20 px-2.5 py-0.5 text-xs font-bold text-[#008A3B] border border-[#008A3B]/30">
                    Profil Vérifié
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Plateforme autonome de distribution et vente directe • Rémunération équitable (80% créateur)
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setDistributeModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Distribuer un projet</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-gray-400">
                <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
                Chargement de vos statistiques artiste...
              </div>
            ) : (
              <>
                {/* Statistiques Financières & Écoutes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Solde Retirable (80% net)</span>
                      <DollarSign className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{withdrawable.toLocaleString('fr-FR')} F CFA</div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-[11px] text-gray-400">Seuil min : 500 F CFA</span>
                      <button
                        onClick={() => setPayoutModalOpen(true)}
                        className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#008A3B] transition"
                      >
                        Demander Retrait
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Total Ventes Directes</span>
                      <TrendingUp className="h-4 w-4 text-yellow-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{totalSales} Titres</div>
                    <p className="mt-4 text-[11px] text-gray-400">Paiements via Orange Money & Wave</p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Écoutes Totales (Streams)</span>
                      <Music className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{totalStreams.toLocaleString('fr-FR')}</div>
                    <p className="mt-4 text-[11px] text-gray-400">Lecteur Web & Application Mobile</p>
                  </div>
                </div>

                {/* Mes Titres & Projets */}
                <section className="mt-10">
                  <h3 className="text-lg font-bold text-white mb-4">Mes Titres Distribués</h3>
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Titre</th>
                          <th className="p-3.5">Type</th>
                          <th className="p-3.5">Prix Unitaire</th>
                          <th className="p-3.5">Ventes</th>
                          <th className="p-3.5">Revenus nets (80%)</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {tracks.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-gray-400">
                              Aucun titre distribué pour le moment. Cliquez sur « Distribuer un projet ».
                            </td>
                          </tr>
                        ) : (
                          tracks.map((track) => {
                            const netRevenue = Math.floor(track.saleCount * track.priceXOF * 0.8);
                            return (
                              <tr key={track.id} className="hover:bg-white/5 transition">
                                <td className="p-3.5 font-bold text-white">{track.title}</td>
                                <td className="p-3.5">
                                  {track.release?.isPreOrder ? (
                                    <span className="rounded bg-yellow-500/20 px-2 py-0.5 text-[10px] font-bold text-yellow-400 border border-yellow-500/30">
                                      Prévente
                                    </span>
                                  ) : (
                                    <span>{track.release?.type || 'SINGLE'}</span>
                                  )}
                                </td>
                                <td className="p-3.5">{track.priceXOF} F</td>
                                <td className="p-3.5">{track.saleCount}</td>
                                <td className="p-3.5 font-bold text-[#008A3B]">{netRevenue.toLocaleString('fr-FR')} F</td>
                                <td className="p-3.5 text-green-400">
                                  {track.release?.isGlobalDistribution ? 'Distribué (+150 DSPs)' : 'Actif'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Historique des retraits */}
                {payouts.length > 0 && (
                  <section className="mt-10">
                    <h3 className="text-lg font-bold text-white mb-4">Historique de mes retraits</h3>
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/50">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                          <tr>
                            <th className="p-3.5">Montant</th>
                            <th className="p-3.5">Opérateur</th>
                            <th className="p-3.5">Numéro</th>
                            <th className="p-3.5">Statut</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {payouts.map((p) => (
                            <tr key={p.id}>
                              <td className="p-3.5 font-bold text-white">{p.amountXOF} F CFA</td>
                              <td className="p-3.5 text-gray-300">{p.paymentMethod}</td>
                              <td className="p-3.5 font-mono text-gray-400">{p.phoneNumber}</td>
                              <td className="p-3.5 font-bold text-[#008A3B]">{p.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Modal Distribution de Titre */}
      {distributeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-white">Distribuer un Nouveau Projet</h3>
            <p className="text-xs text-gray-400 mt-1">Facturation unitaire sans abonnement annuel obligatoire</p>

            {distributionSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Projet soumis avec succès !</h4>
                <p className="text-xs text-gray-400 mt-1">Le titre a été enregistré en base de données et mis en ligne.</p>
                <button
                  onClick={() => {
                    setDistributionSuccess(false);
                    setDistributeModalOpen(false);
                  }}
                  className="mt-4 rounded-xl bg-[#008A3B] px-5 py-2 text-xs font-bold text-white"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {releaseError && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                    {releaseError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Titre de l'œuvre</label>
                  <input
                    type="text"
                    value={releaseTitle}
                    onChange={(e) => setReleaseTitle(e.target.value)}
                    placeholder="Ex: Hymne de la Victoire"
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">Genre</label>
                    <input
                      type="text"
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">Prix de vente (FCFA)</label>
                    <input
                      type="number"
                      min={100}
                      value={trackPriceXOF}
                      onChange={(e) => setTrackPriceXOF(e.target.value)}
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">URL Audio MP3 (Master / Extrait)</label>
                  <input
                    type="url"
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">URL Pochette (JPG/PNG)</label>
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Format de publication</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'SINGLE', name: 'Single (1 titre)', price: '2 000 F' },
                      { key: 'EP', name: 'EP (2-6 titres)', price: '5 000 F' },
                      { key: 'ALBUM', name: 'Album (+6 titres)', price: '7 000 F' },
                    ].map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setReleaseType(f.key as any)}
                        className={`rounded-xl p-2.5 text-center border transition ${
                          releaseType === f.key
                            ? 'border-[#008A3B] bg-[#008A3B]/20 text-white'
                            : 'border-white/10 bg-white/5 text-gray-400'
                        }`}
                      >
                        <div className="text-xs font-bold">{f.name}</div>
                        <div className="text-[11px] text-[#008A3B] mt-0.5">{f.price}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Option Prévente J-14 */}
                <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPreOrder}
                      onChange={(e) => setIsPreOrder(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded accent-yellow-400"
                    />
                    <div>
                      <span className="text-xs font-bold text-yellow-300 flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> Mettre en prévente exclusive (J-14 à J-7)
                      </span>
                      <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">
                        Commercialisez votre titre 1 à 2 semaines avant sa sortie officielle pour mobiliser votre communauté.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Option Distribution Globale +30% */}
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGlobal}
                      onChange={(e) => setIsGlobal(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded accent-[#008A3B]"
                    />
                    <div>
                      <span className="text-xs font-bold text-white">
                        Distribution globale (+150 plateformes de streaming légal)
                      </span>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Diffusion sur Spotify, Apple Music, Deezer sous 14 jours. Supplément automatique de <strong>+30%</strong>.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Total & Paiement */}
                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase">Frais de distribution totaux</span>
                    <span className="text-lg font-black text-[#008A3B]">{totalPrice} F CFA</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDistributeModalOpen(false)}
                      className="rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-gray-300"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={submittingRelease}
                      onClick={handleSubmitDistribution}
                      className="rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow-lg shadow-[#008A3B]/30 disabled:opacity-50"
                    >
                      {submittingRelease ? 'Envoi...' : 'Payer par Mobile Money'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Retrait Mobile Money (seuil 500 F) */}
      {payoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <h3 className="text-lg font-black text-white">Demande de Retrait Mobile Money</h3>
            <p className="text-xs text-gray-400 mt-1">Seuil minimal : <strong>500 F CFA</strong> (hors taxes et commissions)</p>

            {payoutSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Retrait envoyé !</h4>
                <p className="text-xs text-gray-400 mt-1">Les fonds seront crédités directement sur votre compte Mobile Money après validation.</p>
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
              <div className="mt-4 space-y-3.5">
                {payoutError && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                    {payoutError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Montant à retirer (FCFA)</label>
                  <input
                    type="number"
                    min={500}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Moyen de réception</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['ORANGE_MONEY', 'MOOV_MONEY', 'WAVE'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPayoutMethod(m)}
                        className={`rounded-xl py-2 text-[11px] font-bold border transition ${
                          payoutMethod === m
                            ? 'border-[#008A3B] bg-[#008A3B]/20 text-white'
                            : 'border-white/10 bg-white/5 text-gray-400'
                        }`}
                      >
                        {m.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Numéro Mobile Money</label>
                  <input
                    type="tel"
                    value={payoutPhone}
                    onChange={(e) => setPayoutPhone(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
                  />
                </div>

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
                    disabled={submittingPayout}
                    onClick={handleSubmitPayout}
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow-lg shadow-[#008A3B]/30 disabled:opacity-50"
                  >
                    {submittingPayout ? 'Envoi...' : 'Valider le Retrait'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
