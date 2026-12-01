'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch } from '../../../lib/api';
import {
  ArrowLeft,
  Plus,
  DollarSign,
  Music,
  CheckCircle,
  Loader2,
  Lock,
  Disc,
  Image as ImageIcon,
  Trash2,
  Wallet,
} from 'lucide-react';

interface AlbumTrackDraft {
  title: string;
  priceXOF: string;
  audioUrl: string;
}

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80';
const DEFAULT_AUDIO = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

const ARTIST_STATUS_MAP: Record<string, { label: string; style: string }> = {
  APPROVED: {
    label: 'En ligne',
    style: 'bg-[#008A3B]/20 text-[#00D05B] border-[#008A3B]/40',
  },
  PENDING_REVIEW: {
    label: 'En attente de validation',
    style: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  },
  REJECTED: {
    label: 'Refusé',
    style: 'bg-red-500/20 text-red-300 border-red-500/30',
  },
  SUSPENDED: {
    label: 'Hors ligne',
    style: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  },
};

export default function ArtistDashboard() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<{
    profile: { stageName: string; withdrawableXOF: number };
    stats: {
      totalTracks?: number;
      totalSales: number;
      totalPayments?: number;
      totalGrossXOF?: number;
      totalStreams: number;
      withdrawableXOF: number;
    };
    tracks: any[];
  } | null>(null);
  const [payouts, setPayouts] = useState<any[]>([]);

  // Formulaire Ajout d'un Son ou d'un Album avec Pochette
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'ALBUM'>('SINGLE');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [genre, setGenre] = useState('Afrobeats');
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [singlePriceXOF, setSinglePriceXOF] = useState('500');
  const [singleAudioUrl, setSingleAudioUrl] = useState(DEFAULT_AUDIO);
  const [albumTracks, setAlbumTracks] = useState<AlbumTrackDraft[]>([
    { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO },
  ]);
  const [submittingRelease, setSubmittingRelease] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState(false);

  // Formulaire Retrait Mobile Money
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

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitRelease = async () => {
    if (!user?.token) return;
    if (!releaseTitle.trim()) {
      setReleaseError(
        releaseType === 'ALBUM'
          ? "Veuillez saisir le titre de l'album."
          : 'Veuillez saisir le titre du son.'
      );
      return;
    }
    if (!coverUrl.trim()) {
      setReleaseError('Veuillez ajouter une pochette.');
      return;
    }

    const tracksToCreate =
      releaseType === 'SINGLE'
        ? [
            {
              title: releaseTitle.trim(),
              priceXOF: Math.max(100, Number(singlePriceXOF) || 500),
              audioUrl: singleAudioUrl.trim() || DEFAULT_AUDIO,
            },
          ]
        : albumTracks
            .filter((t) => t.title.trim().length > 0)
            .map((t) => ({
              title: t.title.trim(),
              priceXOF: Math.max(100, Number(t.priceXOF) || 500),
              audioUrl: t.audioUrl.trim() || DEFAULT_AUDIO,
            }));

    if (tracksToCreate.length === 0) {
      setReleaseError('Ajoutez au moins un son dans votre album.');
      return;
    }

    setSubmittingRelease(true);
    setReleaseError(null);
    try {
      const relRes = await apiFetch<{ release: any }>('/api/v1/releases', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          title: releaseTitle.trim(),
          type: releaseType,
          genre: genre.trim() || 'Afrobeats',
          coverUrl: coverUrl.trim(),
          isGlobalDistribution: false,
          isPreOrder: false,
        }),
      });

      for (let i = 0; i < tracksToCreate.length; i++) {
        const item = tracksToCreate[i];
        await apiFetch('/api/v1/tracks', {
          method: 'POST',
          token: user.token,
          body: JSON.stringify({
            releaseId: relRes.release.id,
            title: item.title,
            durationSeconds: 200,
            trackNumber: i + 1,
            priceXOF: item.priceXOF,
            audioMasterUrl: item.audioUrl,
            audioPreviewUrl: item.audioUrl,
          }),
        });
      }

      setPublishSuccess(true);
      setReleaseTitle('');
      setAlbumTracks([{ title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO }]);
      await loadArtistData();
    } catch (err: any) {
      setReleaseError(err.message || 'Impossible de publier votre création.');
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

  const tracks = dashboardData?.tracks ?? [];
  const withdrawable = dashboardData?.stats.withdrawableXOF ?? 0;
  const totalPayments = dashboardData?.stats.totalPayments ?? dashboardData?.stats.totalSales ?? 0;
  const totalGrossXOF =
    dashboardData?.stats.totalGrossXOF ??
    tracks.reduce((acc, t) => acc + t.saleCount * t.priceXOF, 0);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au catalogue</span>
        </Link>

        {!user || user.role !== 'ARTIST' ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-amber-400 mb-3" />
            <h1 className="text-xl font-black text-white">Espace strictement réservé aux Artistes</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              Connectez-vous avec votre compte Artiste pour ajouter vos sons ou albums avec pochette, suivre les paiements reçus sur vos œuvres et retirer vos gains.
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
            {/* En-tête Studio Artiste */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-amber-950/35 via-zinc-900 to-zinc-950 p-6 border border-amber-500/30">
              <div>
                <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase mb-2">
                  Espace Personnel Artiste
                </span>
                <h1 className="text-2xl font-black text-white">
                  {dashboardData?.profile.stageName || user.fullName || 'Mon Studio'}
                </h1>
                <p className="text-xs text-gray-300 mt-1">
                  Gérez uniquement vos sons et albums en ligne, suivez chaque paiement reçu et retirez vos revenus.
                </p>
              </div>

              <button
                onClick={() => setPublishModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-black shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter un album ou un son</span>
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-gray-400">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400 mr-2" />
                Chargement de vos créations...
              </div>
            ) : (
              <>
                {/* 3 KPIs Artiste uniquement */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-[#008A3B]/40">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Solde Disponible (Retrait)</span>
                      <Wallet className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {withdrawable.toLocaleString('fr-FR')} F CFA
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] text-gray-400">
                        Total généré : {totalGrossXOF.toLocaleString('fr-FR')} F
                      </span>
                      <button
                        onClick={() => setPayoutModalOpen(true)}
                        className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                      >
                        Demander Retrait
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Nombre de Paiements Reçus</span>
                      <DollarSign className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{totalPayments}</div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      Paiements cumulés sur l’ensemble de vos sons
                    </p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Mes Sons en Ligne</span>
                      <Music className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{tracks.length}</div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      Uniquement les titres mis en ligne depuis votre compte
                    </p>
                  </div>
                </div>

                {/* Mes Sons & Albums mis en ligne */}
                <section className="mt-10">
                  <h3 className="text-lg font-bold text-white mb-4">Mes Sons & Albums Mis en Ligne</h3>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Pochette & Son</th>
                          <th className="p-3.5">Album / Format</th>
                          <th className="p-3.5">Prix</th>
                          <th className="p-3.5">Paiements sur ce son</th>
                          <th className="p-3.5">Montant total</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {tracks.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-gray-400">
                              Vous n’avez pas encore mis de son en ligne. Cliquez sur « Ajouter un album ou un son ».
                            </td>
                          </tr>
                        ) : (
                          tracks.map((track) => {
                            const payments = track.paymentsCount ?? track.saleCount ?? 0;
                            const totalAmount =
                              track.grossRevenueXOF ?? payments * (track.priceXOF || 0);
                            const netAmount =
                              track.artistNetRevenueXOF ?? Math.floor(totalAmount * 0.8);
                            const badge =
                              ARTIST_STATUS_MAP[track.release?.status || 'APPROVED'] ||
                              ARTIST_STATUS_MAP.APPROVED;

                            return (
                              <tr key={track.id} className="hover:bg-white/5 transition">
                                <td className="p-3.5">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={track.release?.coverUrl || DEFAULT_COVER}
                                      alt={track.title}
                                      className="h-10 w-10 rounded-lg object-cover border border-white/10 bg-zinc-800"
                                    />
                                    <div>
                                      <div className="font-bold text-white">{track.title}</div>
                                      <div className="text-[11px] text-gray-400">
                                        {track.release?.genre || 'Musique'}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5 text-gray-300">
                                  <div className="font-semibold">
                                    {track.release?.title || track.title}
                                  </div>
                                  <div className="text-[10px] text-gray-500 uppercase">
                                    {track.release?.type || 'SINGLE'}
                                  </div>
                                </td>
                                <td className="p-3.5 text-gray-200">{track.priceXOF} F</td>
                                <td className="p-3.5 font-bold text-white">
                                  {payments} paiement{payments > 1 ? 's' : ''}
                                </td>
                                <td className="p-3.5">
                                  <div className="font-black text-[#00D05B]">
                                    {totalAmount.toLocaleString('fr-FR')} F
                                  </div>
                                  <div className="text-[10px] text-gray-400">
                                    Part artiste : {netAmount.toLocaleString('fr-FR')} F
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <span
                                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.style}`}
                                  >
                                    {badge.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Historique de mes retraits */}
                {payouts.length > 0 && (
                  <section className="mt-10">
                    <h3 className="text-lg font-bold text-white mb-4">Mes Demandes de Retrait</h3>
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
                              <td className="p-3.5 font-bold text-white">
                                {Number(p.amountXOF).toLocaleString('fr-FR')} F CFA
                              </td>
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

      {/* Modal Ajouter un Album ou un Son avec Pochette */}
      {publishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-white">Ajouter un Album ou un Son</h3>
            <p className="text-xs text-gray-400 mt-1">
              Ajoutez votre pochette, vos morceaux et fixez votre prix de vente direct aux fans.
            </p>

            {publishSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Enregistré dans votre espace !</h4>
                <p className="text-xs text-gray-400 mt-1">
                  Votre création apparaît maintenant dans la liste de vos sons.
                </p>
                <button
                  onClick={() => {
                    setPublishSuccess(false);
                    setPublishModalOpen(false);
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

                {/* Choix Son vs Album */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReleaseType('SINGLE')}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold border transition ${
                      releaseType === 'SINGLE'
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-gray-400'
                    }`}
                  >
                    <Music className="h-4 w-4" />
                    <span>Un Son (Single)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReleaseType('ALBUM')}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold border transition ${
                      releaseType === 'ALBUM'
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-gray-400'
                    }`}
                  >
                    <Disc className="h-4 w-4" />
                    <span>Un Album</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">
                      {releaseType === 'ALBUM' ? "Titre de l'Album" : 'Titre du Son'}
                    </label>
                    <input
                      type="text"
                      value={releaseTitle}
                      onChange={(e) => setReleaseTitle(e.target.value)}
                      placeholder={releaseType === 'ALBUM' ? 'Ex: Sahel Lumière' : 'Ex: Mon Premier Son'}
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">Genre</label>
                    <input
                      type="text"
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </div>

                {/* Pochette + Aperçu */}
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5 mb-2">
                    <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                    <span>Pochette du {releaseType === 'ALBUM' ? 'Projet' : 'Son'}</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <img
                      src={coverUrl || DEFAULT_COVER}
                      alt="Aperçu pochette"
                      className="h-16 w-16 rounded-xl object-cover border border-white/15 bg-zinc-800 flex-shrink-0"
                    />
                    <div className="flex-1 space-y-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverFileChange}
                        className="block w-full text-[11px] text-gray-300 file:mr-2 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-black hover:file:bg-amber-400"
                      />
                      <input
                        type="url"
                        value={coverUrl}
                        onChange={(e) => setCoverUrl(e.target.value)}
                        placeholder="Ou coller le lien image HTTPS de la pochette"
                        className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>

                {releaseType === 'SINGLE' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1">
                        Prix (FCFA)
                      </label>
                      <input
                        type="number"
                        min={100}
                        value={singlePriceXOF}
                        onChange={(e) => setSinglePriceXOF(e.target.value)}
                        className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1">
                        Lien Audio MP3
                      </label>
                      <input
                        type="url"
                        value={singleAudioUrl}
                        onChange={(e) => setSingleAudioUrl(e.target.value)}
                        className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-300">
                        Sons de l’Album ({albumTracks.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAlbumTracks((prev) => [
                            ...prev,
                            { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO },
                          ])
                        }
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-white/20"
                      >
                        + Ajouter un son
                      </button>
                    </div>

                    {albumTracks.map((tr, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-gray-400">
                            Piste #{idx + 1}
                          </span>
                          {albumTracks.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setAlbumTracks((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={tr.title}
                            onChange={(e) =>
                              setAlbumTracks((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Titre du morceau"
                            className="col-span-2 rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
                          />
                          <input
                            type="number"
                            min={100}
                            value={tr.priceXOF}
                            onChange={(e) =>
                              setAlbumTracks((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, priceXOF: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Prix F"
                            className="rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
                          />
                        </div>
                        <input
                          type="url"
                          value={tr.audioUrl}
                          onChange={(e) =>
                            setAlbumTracks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, audioUrl: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Lien audio MP3"
                          className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-[11px] text-white"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setPublishModalOpen(false)}
                    className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={submittingRelease}
                    onClick={handleSubmitRelease}
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-50"
                  >
                    {submittingRelease ? 'Publication...' : 'Mettre en ligne'}
                  </button>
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
            <h3 className="text-lg font-black text-white">Demander un Retrait</h3>
            <p className="text-xs text-gray-400 mt-1">
              Disponible : <strong>{withdrawable.toLocaleString('fr-FR')} F CFA</strong> (min. 500 F)
            </p>

            {payoutSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Retrait demandé !</h4>
                <p className="text-xs text-gray-400 mt-1">
                  Votre demande de versement Mobile Money a bien été enregistrée.
                </p>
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
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Montant à retirer (FCFA)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Opérateur Mobile Money
                  </label>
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
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Numéro Mobile Money
                  </label>
                  <input
                    type="tel"
                    value={payoutPhone}
                    onChange={(e) => setPayoutPhone(e.target.value)}
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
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
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-50"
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
