'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../../components/navigation/Navbar';
import { AuthModal } from '../../../components/auth/AuthModal';
import { ChangePasswordModal } from '../../../components/auth/ChangePasswordModal';
import { PurchaseModal, PurchaseTarget } from '../../../components/payments/PurchaseModal';
import { AdCampaignManager } from '../../../components/ads/AdCampaignManager';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { apiFetch, uploadAudioFile } from '../../../lib/api';
import { OFFICIAL_GENRES } from '../../../lib/music';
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
  Eye,
  Trash2,
} from 'lucide-react';

interface AlbumTrackDraft {
  title: string;
  priceXOF: string;
  audioUrl: string;
  featuringNames: string;
  isExplicit: boolean;
}

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600';
const DEFAULT_AUDIO = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

export default function LabelDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any | null>(null);

  // Modales Catalogue (ex-Roster) & Retrait
  const [catalogueModalOpen, setCatalogueModalOpen] = useState(false);
  const [stageName, setStageName] = useState('');
  const [artistEmail, setArtistEmail] = useState('');
  const [artistPassword, setArtistPassword] = useState('');
  const [artistSplitPct, setArtistSplitPct] = useState('70');
  const [savingArtist, setSavingArtist] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('5000');
  const [payoutPhone, setPayoutPhone] = useState(user?.phone || '+226 76 98 76 54');
  const [payoutMethod, setPayoutMethod] = useState('WAVE');
  const [payoutSuccess, setPayoutSuccess] = useState(false);

  // Modale Publication Projet du Label
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [selectedArtistId, setSelectedArtistId] = useState('');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [releaseGenre, setReleaseGenre] = useState<string>(OFFICIAL_GENRES[0]);
  const [releasePriceXOF, setReleasePriceXOF] = useState('2000');
  const [trackPrice, setTrackPrice] = useState('500');
  const [audioUrl, setAudioUrl] = useState(DEFAULT_AUDIO);
  const [audioFileName, setAudioFileName] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [selectedArtistProfile, setSelectedArtistProfile] = useState<any | null>(null);
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [featuringNames, setFeaturingNames] = useState('');
  const [featuringSuggestions, setFeaturingSuggestions] = useState<any[]>([]);
  const [isExplicit, setIsExplicit] = useState(false);
  const [isGlobalDistribution, setIsGlobalDistribution] = useState(false);
  const [isAlloMusicDistribution, setIsAlloMusicDistribution] = useState(false);
  const [albumTracks, setAlbumTracks] = useState<AlbumTrackDraft[]>([
    { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
  ]);
  const [submittingRelease, setSubmittingRelease] = useState(false);

  const loadLabelData = useCallback(async () => {
    if (!user?.token || user.role !== 'LABEL') return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/api/v1/labels/me', { token: user.token });
      setData(res);
      if (res.roster?.length > 0 && !selectedArtistId) {
        setSelectedArtistId(res.roster[0].artist?.id || '');
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de charger votre espace label');
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role, selectedArtistId]);

  useEffect(() => {
    loadLabelData();
  }, [loadLabelData]);

  useEffect(() => {
    const q = featuringNames.split(',').pop()?.trim() || '';
    if (q.length < 2) {
      setFeaturingSuggestions([]);
      return;
    }
    apiFetch<{ artists: any[] }>(`/api/v1/artists/search?q=${encodeURIComponent(q)}`, {
      token: null,
    })
      .then((res) => setFeaturingSuggestions(res.artists || []))
      .catch(() => setFeaturingSuggestions([]));
  }, [featuringNames]);

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCoverUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddCatalogueArtist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token || !stageName.trim()) return;
    setSavingArtist(true);
    setError(null);
    try {
      await apiFetch('/api/v1/labels/roster', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          stageName: stageName.trim(),
          identifier: artistEmail.trim() || undefined,
          password: artistPassword.trim() || undefined,
          artistSplitPct: Number(artistSplitPct),
        }),
      });
      setStageName('');
      setArtistEmail('');
      setArtistPassword('');
      setCatalogueModalOpen(false);
      await loadLabelData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingArtist(false);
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
    if (!user?.token || !releaseTitle.trim()) return;

    const tracksToCreate =
      releaseType === 'SINGLE'
        ? [
            {
              title: releaseTitle.trim(),
              priceXOF: Math.max(100, Number(trackPrice) || 500),
              audioUrl: audioUrl.trim() || DEFAULT_AUDIO,
              featuringNames: featuringNames.trim(),
              isExplicit,
            },
          ]
        : albumTracks
            .filter((t) => t.title.trim().length > 0)
            .map((t) => ({
              title: t.title.trim(),
              priceXOF: Math.max(100, Number(t.priceXOF) || 500),
              audioUrl: t.audioUrl.trim() || DEFAULT_AUDIO,
              featuringNames: t.featuringNames.trim(),
              isExplicit: t.isExplicit,
            }));

    if (tracksToCreate.length === 0) {
      setError('Ajoutez au moins un titre dans le projet.');
      return;
    }

    setSubmittingRelease(true);
    setError(null);
    try {
      const { release } = await apiFetch<{ release: any }>('/api/v1/releases', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          title: releaseTitle.trim(),
          type: releaseType,
          genre: releaseGenre,
          coverUrl: coverUrl.trim(),
          priceXOF:
            releaseType === 'SINGLE'
              ? Number(trackPrice) || 500
              : Number(releasePriceXOF) || 2000,
          artistId: selectedArtistId || undefined,
          isGlobalDistribution,
          isAlloMusicDistribution,
          tracksCount: tracksToCreate.length,
        }),
      });

      for (let i = 0; i < tracksToCreate.length; i++) {
        const item = tracksToCreate[i];
        await apiFetch('/api/v1/tracks', {
          method: 'POST',
          token: user.token,
          body: JSON.stringify({
            releaseId: release.id,
            artistId: selectedArtistId || undefined,
            title: item.title,
            durationSeconds: 195,
            trackNumber: i + 1,
            priceXOF: item.priceXOF,
            isExplicit: item.isExplicit,
            featuringNames: item.featuringNames || undefined,
            audioMasterUrl: item.audioUrl,
            audioPreviewUrl: item.audioUrl,
          }),
        });
      }

      setReleaseTitle('');
      setFeaturingNames('');
      setIsExplicit(false);
      setAlbumTracks([
        { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
      ]);
      setReleaseModalOpen(false);
      await loadLabelData();
    } catch (err: any) {
      setError(err.message || 'Impossible de publier ce projet');
    } finally {
      setSubmittingRelease(false);
    }
  };

  const profile = data?.profile;
  const isSubscriptionValid = Boolean(
    profile?.isSubscriptionActive &&
      (!profile?.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt) > new Date())
  );
  const stats = data?.stats || {
    rosterCount: 0,
    releasesCount: 0,
    totalSales: 0,
    totalStreams: 0,
    totalViews: 0,
    salesRevenueXOF: 0,
    playlistRevenueXOF: 0,
    totalGeneratedXOF: 0,
    withdrawableXOF: 0,
  };
  const catalogue = data?.roster || [];
  const releases = data?.releases || [];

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

        {!user || user.role !== 'LABEL' ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-10 text-center">
            <Lock className="mx-auto h-10 w-10 text-[#008A3B] mb-3" />
            <h1 className="text-xl font-black text-white">Espace Label & Catalogue</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              Connectez-vous avec un compte Label pour gérer votre catalogue d&apos;artistes, vos répartitions de revenus et votre abonnement annuel (15 000 F CFA/an).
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
            <div className="keep-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#006B2E]/30 via-zinc-950 to-black p-6 border border-[#008A3B]/30">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-6 w-6 text-[#008A3B]" />
                  <h1 className="text-2xl font-black text-white">
                    {profile?.labelName || user.fullName || 'Espace Label'}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                      isSubscriptionValid
                        ? 'bg-[#008A3B]/20 text-[#008A3B] border-[#008A3B]/30'
                        : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                    }`}
                  >
                    {isSubscriptionValid ? 'Abonnement Actif' : 'Abonnement Inactif'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Forfait annuel 15 000 F CFA/an • Gestion multi-artistes et parts contractuelles
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isSubscriptionValid && (
                  <button
                    onClick={() =>
                      setPurchaseTarget({
                        id: profile?.id || user.id,
                        title: t('Abonnement Annuel Label CashPlay', 'CashPlay Label Annual Subscription'),
                        artistName: profile?.labelName || user.fullName,
                        coverUrl: '/cashplay-logo.jpg',
                        priceXOF: 15000,
                        targetType: 'LABEL_SUBSCRIPTION',
                      })
                    }
                    className="flex items-center gap-1.5 rounded-xl bg-yellow-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-yellow-400 transition"
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>{t('Activer (15 000 F)', 'Activate (15,000 F)')}</span>
                  </button>
                )}
                <button
                  onClick={() => setCatalogueModalOpen(true)}
                  disabled={!isSubscriptionValid}
                  className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('Ajouter un artiste', 'Add artist')}</span>
                </button>
                <button
                  onClick={() => setReleaseModalOpen(true)}
                  disabled={!isSubscriptionValid}
                  className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Music className="h-4 w-4 text-emerald-400" />
                  <span>{t('Publier un projet', 'Publish release')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <span>{t('Mot de passe', 'Password')}</span>
                </button>
              </div>
            </div>

            {!isSubscriptionValid && (
              <div className="mt-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3.5 text-xs text-yellow-200">
                {t(
                  "Votre abonnement annuel Label n'est pas actif ou a expiré. Activez ou renouvelez votre abonnement pour pouvoir créer de nouveaux artistes ou publier des projets musicaux.",
                  'Your annual Label subscription is inactive or expired. Activate or renew it to add new artists or publish releases.'
                )}
              </div>
            )}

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
                  <div className="col-span-2 sm:col-span-1 rounded-xl bg-zinc-900/90 p-5 border border-[#008A3B]/40">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Solde Label (Total généré)', 'Label Balance (Total earned)')}</span>
                      <DollarSign className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(
                        stats.totalGeneratedXOF ??
                        (stats.salesRevenueXOF || 0) + (stats.playlistRevenueXOF || 0)
                      ).toLocaleString('fr-FR')}{' '}
                      F
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider">{t('Ventes', 'Sales')}</div>
                        <div className="text-xs font-bold text-white mt-0.5">
                          {(stats.salesRevenueXOF || 0).toLocaleString('fr-FR')} F
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider">Playlists</div>
                        <div className="text-xs font-bold text-[#008A3B] mt-0.5">
                          {(stats.playlistRevenueXOF || 0).toLocaleString('fr-FR')} F
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400">
                        {t('Retirable', 'Withdrawable')} : {(stats.withdrawableXOF || 0).toLocaleString('fr-FR')} F
                      </span>
                      <button
                        onClick={() => setPayoutModalOpen(true)}
                        className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#006B2E] transition"
                      >
                        {t('Demander Retrait', 'Request Payout')}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Artistes au Catalogue', 'Roster Artists')}</span>
                      <Users className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{stats.rosterCount}</div>
                    <p className="mt-3 text-[11px] text-gray-400">{t('Contrats & parts configurés', 'Contracts & splits configured')}</p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Projets Publiés', 'Published Releases')}</span>
                      <Music className="h-4 w-4 text-yellow-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{stats.releasesCount}</div>
                    <p className="mt-3 text-[11px] text-gray-400">{stats.totalSales} {t('ventes totales', 'total sales')}</p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Vues & Écoutes', 'Views & Plays')}</span>
                      <Eye className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(stats.totalViews || 0).toLocaleString('fr-FR')} {t('vues', 'views')}
                    </div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      {(stats.totalStreams || 0).toLocaleString('fr-FR')} {t('écoutes cumulées', 'total plays')}
                    </p>
                  </div>
                </div>

                {/* Catalogue & Parts */}
                <section className="mt-10">
                  <h2 className="text-lg font-bold text-white mb-4">
                    {t('Catalogue Artistes & Répartition des Revenus', 'Artist Roster & Revenue Splits')}
                  </h2>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">{t('Artiste', 'Artist')}</th>
                          <th className="p-3.5">Email</th>
                          <th className="p-3.5">{t('Part Artiste', 'Artist Share')}</th>
                          <th className="p-3.5">{t('Part Label', 'Label Share')}</th>
                          <th className="p-3.5 text-right">{t('Profil & Carte BBDA', 'Profile & BBDA Card')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {catalogue.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-gray-400">
                              {t('Aucun artiste dans votre catalogue pour le moment.', 'No artist in your roster yet.')}
                            </td>
                          </tr>
                        ) : (
                          catalogue.map((rel: any) => (
                            <tr key={rel.id} className="hover:bg-white/5 transition">
                              <td className="p-3.5 font-bold text-white">{rel.artist?.stageName}</td>
                              <td className="p-3.5 text-gray-400">{rel.artist?.user?.email || '—'}</td>
                              <td className="p-3.5 font-bold text-[#008A3B]">{rel.artistSplitPct}%</td>
                              <td className="p-3.5 font-bold text-yellow-400">{rel.labelSplitPct}%</td>
                              <td className="p-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedArtistProfile(rel.artist)}
                                  className="rounded-lg bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/20 transition"
                                >
                                  Voir profil &amp; BBDA
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Projets du Label */}
                <section className="mt-10">
                  <h2 className="text-lg font-bold text-white mb-4">Projets du Label</h2>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Projet</th>
                          <th className="p-3.5">Artiste</th>
                          <th className="p-3.5">Format</th>
                          <th className="p-3.5">Vues / Écoutes / Ventes</th>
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
                          releases.map((r: any) => {
                            const views = r.viewCount ?? 0;
                            const streams = (r.tracks || []).reduce(
                              (s: number, t: any) => s + (t.streamCount || 0),
                              0
                            );
                            const sales = (r.tracks || []).reduce(
                              (s: number, t: any) => s + (t.saleCount || 0),
                              0
                            );
                            return (
                              <tr key={r.id}>
                                <td className="p-3.5 font-bold text-white">{r.title}</td>
                                <td className="p-3.5 text-[#008A3B]">
                                  {r.artist?.stageName || profile?.labelName}
                                </td>
                                <td className="p-3.5">{r.type}</td>
                                <td className="p-3.5 text-gray-300">
                                  {views} vues • {streams} écoutes • {sales} ventes
                                </td>
                                <td className="p-3.5 text-green-400">{r.status || 'PENDING_REVIEW'}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Historique des retraits Label */}
                <section className="mt-10">
                  <h2 className="text-lg font-bold text-white mb-4">Historique des Retraits</h2>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Date</th>
                          <th className="p-3.5">Heure</th>
                          <th className="p-3.5">Montant</th>
                          <th className="p-3.5">Moyen de paiement</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {(!data?.payouts || data.payouts.length === 0) ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-gray-400">
                              Aucun retrait enregistré pour le moment.
                            </td>
                          </tr>
                        ) : (
                          data.payouts.map((payout: any) => {
                            const dt = new Date(payout.createdAt);
                            return (
                              <tr key={payout.id} className="hover:bg-white/5 transition">
                                <td className="p-3.5 text-white">
                                  {dt.toLocaleDateString('fr-FR')}
                                </td>
                                <td className="p-3.5 text-gray-400">
                                  {dt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                </td>
                                <td className="p-3.5 font-bold text-[#008A3B]">
                                  {(payout.amountXOF || 0).toLocaleString('fr-FR')} F CFA
                                </td>
                                <td className="p-3.5 text-gray-300">
                                  {payout.paymentMethod} ({payout.phoneNumber})
                                </td>
                                <td className="p-3.5">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      payout.status === 'PAID'
                                        ? 'bg-green-500/20 text-green-300'
                                        : payout.status === 'REJECTED'
                                        ? 'bg-red-500/20 text-red-300'
                                        : 'bg-yellow-500/20 text-yellow-300'
                                    }`}
                                  >
                                    {payout.status}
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
              </>
            )}
            {/* Top 5 des lieux d'écoute (Web & App) */}
            <div className="mt-6 rounded-xl bg-zinc-900/90 p-5 border border-white/10">
              <h3 className="text-sm font-black text-white mb-3">
                Top 5 des lieux d&apos;écoute du Label (Web &amp; App)
              </h3>
              {(stats.topLocations || []).length === 0 ? (
                <p className="text-xs text-gray-400">
                  Aucune donnée de localisation d&apos;écoute pour le moment.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {(stats.topLocations || []).map((loc: any, i: number) => (
                    <div
                      key={`${loc.city}-${loc.country}-${i}`}
                      className="rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs"
                    >
                      <div className="font-semibold text-gray-200 truncate">
                        #{i + 1} {loc.city}, {loc.country}
                      </div>
                      <div className="text-[#00D05B] font-bold mt-0.5">
                        {loc.count} écoute(s)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Publicité payante & Suivi des publicités */}
            {user?.token && (
              <div className="mt-6">
                <AdCampaignManager
                  token={user.token}
                  availableTracks={releases.flatMap((r: any) =>
                    (r.tracks || []).map((t: any) => ({
                      id: t.id,
                      title: `${r.title} — ${t.title}`,
                      releaseStatus: r.status,
                    }))
                  )}
                />
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal Ajout Artiste au Catalogue */}
      {catalogueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={handleAddCatalogueArtist}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-black text-white">Ajouter un artiste au Catalogue</h3>
            <p className="text-[11px] text-amber-300">
              Attention : la part artiste/label choisie ici est définitive après création. Toute révision ultérieure passe par l&apos;assistance avec l&apos;accord de l&apos;artiste.
            </p>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Nom de scène</label>
              <input
                type="text"
                required
                value={stageName}
                onChange={(e) => setStageName(e.target.value)}
                placeholder="Ex: Kayawoto"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                Email ou Téléphone de l&apos;artiste
              </label>
              <input
                type="text"
                value={artistEmail}
                onChange={(e) => setArtistEmail(e.target.value)}
                placeholder="artiste@email.com ou +226 70 XX XX XX"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                Mot de passe du compte artiste (min. 6 caractères)
              </label>
              <input
                type="password"
                minLength={6}
                value={artistPassword}
                onChange={(e) => setArtistPassword(e.target.value)}
                placeholder="Permet à l'artiste de se connecter"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                Part Artiste (%) — Label : {100 - Number(artistSplitPct || 0)}%
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={artistSplitPct}
                onChange={(e) => setArtistSplitPct(e.target.value)}
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatalogueModalOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingArtist}
                className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
              >
                {savingArtist ? 'Ajout...' : 'Ajouter'}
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
                  min={2000}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                  placeholder="Montant (>= 2 000 F CFA)"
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

      {/* Modal Publication Projet du Label */}
      {releaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-white">Publier un Projet du Label</h3>
            <form onSubmit={handlePublishLabelRelease} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">
                  Artiste du Catalogue
                </label>
                <select
                  value={selectedArtistId}
                  onChange={(e) => setSelectedArtistId(e.target.value)}
                  className="w-full rounded-xl bg-zinc-900 border border-white/10 py-2.5 px-3 text-xs text-white"
                >
                  <option value="">-- Publier sous le nom du Label --</option>
                  {catalogue.map((rel: any) => (
                    <option key={rel.id} value={rel.artist?.id}>
                      {rel.artist?.stageName}
                    </option>
                  ))}
                </select>
              </div>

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
                <select
                  value={releaseGenre}
                  onChange={(e) => setReleaseGenre(e.target.value)}
                  className="rounded-xl bg-zinc-900 border border-white/10 py-2.5 px-3 text-xs text-white"
                >
                  {OFFICIAL_GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pochette 1250x1250 */}
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 flex items-center gap-3">
                <img
                  src={coverUrl}
                  alt="Pochette"
                  className="h-14 w-14 rounded-lg object-cover bg-zinc-800"
                />
                <div className="flex-1 space-y-1.5">
                  <span className="text-[10px] text-gray-400 block">
                    Pochette carrée (1250px × 1250px recommandée)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverFile}
                    className="block w-full text-[11px] text-gray-300 file:mr-2 file:rounded-lg file:border-0 file:bg-[#008A3B] file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-white"
                  />
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Ou URL image HTTPS"
                    className="w-full rounded-lg bg-black/40 border border-white/10 py-1 px-2 text-[11px] text-white"
                  />
                </div>
              </div>

              {releaseType === 'SINGLE' ? (
                <>
                  <div className="relative">
                    <input
                      type="text"
                      value={featuringNames}
                      onChange={(e) => setFeaturingNames(e.target.value)}
                      placeholder="Artiste en featuring (optionnel, ex: Smarty)"
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                    />
                    {featuringSuggestions.length > 0 && (
                      <div className="mt-1 rounded-lg border border-white/10 bg-zinc-900 p-1 text-xs">
                        {featuringSuggestions.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setFeaturingNames(s.stageName);
                              setFeaturingSuggestions([]);
                            }}
                            className="block w-full text-left px-2 py-1 hover:bg-white/10 rounded"
                          >
                            {s.stageName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input
                    type="number"
                    min={100}
                    value={trackPrice}
                    onChange={(e) => setTrackPrice(e.target.value)}
                    placeholder="Prix du titre (FCFA)"
                    className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                  />
                  <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/10 border border-white/15 py-2.5 px-3 text-xs text-white hover:bg-white/15 transition">
                    <span className="truncate">
                      {uploadingAudio
                        ? 'Upload audio en cours...'
                        : audioFileName
                        ? `${audioFileName} ✓`
                        : 'Choisir un fichier audio MP3 / WAV'}
                    </span>
                    <input
                      type="file"
                      accept=".mp3,.wav,audio/mpeg,audio/wav"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !user?.token) return;
                        setUploadingAudio(true);
                        setError(null);
                        try {
                          const uploaded = await uploadAudioFile(user.token, file);
                          setAudioUrl(uploaded.url);
                          setAudioFileName(file.name);
                        } catch (err: any) {
                          setError(err.message || "Erreur d'upload audio");
                        } finally {
                          setUploadingAudio(false);
                        }
                      }}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isExplicit}
                      onChange={(e) => setIsExplicit(e.target.checked)}
                      className="rounded accent-[#008A3B]"
                    />
                    <span>Contenu Explicite (affiche le badge E)</span>
                  </label>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300">
                      Pistes du projet ({albumTracks.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAlbumTracks((prev) => [
                          ...prev,
                          {
                            title: '',
                            priceXOF: '500',
                            audioUrl: DEFAULT_AUDIO,
                            featuringNames: '',
                            isExplicit: false,
                          },
                        ])
                      }
                      className="text-[11px] font-bold text-[#00D05B]"
                    >
                      + Ajouter une piste
                    </button>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-gray-300 block mb-1">
                      Prix global de l&apos;ensemble du {releaseType} (F CFA)
                    </label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={releasePriceXOF}
                      onChange={(e) => setReleasePriceXOF(e.target.value)}
                      className="w-full rounded-xl bg-white/10 border border-white/15 py-2 px-3 text-xs text-white"
                    />
                  </div>
                  {albumTracks.map((tr, idx) => (
                    <div key={idx} className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-2">
                      <div className="flex justify-between items-center text-[11px] text-gray-400">
                        <span>Piste #{idx + 1}</span>
                        {albumTracks.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setAlbumTracks((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="Titre du morceau"
                        value={tr.title}
                        onChange={(e) =>
                          setAlbumTracks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Featuring (optionnel)"
                        value={tr.featuringNames}
                        onChange={(e) =>
                          setAlbumTracks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, featuringNames: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
                      />
                      <label className="flex cursor-pointer items-center justify-between rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-gray-200 hover:bg-white/10 transition">
                        <span className="truncate">
                          {tr.audioUrl && tr.audioUrl !== DEFAULT_AUDIO
                            ? 'Fichier audio MP3 / WAV ajouté ✓'
                            : 'Choisir un fichier audio MP3 / WAV'}
                        </span>
                        <input
                          type="file"
                          accept=".mp3,.wav,audio/mpeg,audio/wav"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file || !user?.token) return;
                            setUploadingAudio(true);
                            setError(null);
                            try {
                              const uploaded = await uploadAudioFile(user.token, file);
                              setAlbumTracks((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, audioUrl: uploaded.url } : item
                                )
                              );
                            } catch (err: any) {
                              setError(err.message || "Erreur d'upload audio");
                            } finally {
                              setUploadingAudio(false);
                            }
                          }}
                        />
                      </label>
                      <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tr.isExplicit}
                          onChange={(e) =>
                            setAlbumTracks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, isExplicit: e.target.checked } : item
                              )
                            )
                          }
                        />
                        <span>Explicite (E)</span>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Option Distribution globale (+150 plateformes) & Allo Music Burkina pour Label */}
              {(() => {
                const globalSurplus = isGlobalDistribution
                  ? releaseType === 'ALBUM'
                    ? 15000
                    : releaseType === 'EP'
                    ? 10000
                    : 5000
                  : 0;
                const tracksCount = releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length);
                const alloMusicSurplus = isAlloMusicDistribution ? tracksCount * 10000 : 0;
                const totalFee = globalSurplus + alloMusicSurplus;
                const selectedArtistVerified = Boolean(selectedArtistProfile?.isVerifiedArtist);
                return (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-[#008A3B]/35 bg-[#008A3B]/10 p-3.5 space-y-1.5">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-white">
                        <input
                          type="checkbox"
                          checked={isGlobalDistribution}
                          onChange={(e) => setIsGlobalDistribution(e.target.checked)}
                          className="mt-0.5 rounded accent-[#008A3B]"
                        />
                        <span>
                          <span className="font-bold text-[#00D05B]">
                            Distribution intégrale (+150 plateformes) —{' '}
                            {releaseType === 'ALBUM'
                              ? '15 000 F CFA'
                              : releaseType === 'EP'
                              ? '10 000 F CFA'
                              : '5 000 F CFA'}
                          </span>
                          <span className="block text-[11px] text-gray-300 mt-0.5">
                            Publication sur CashPlay Music incluse gratuitement dans votre licence Label. Cochez pour diffuser également sur Spotify, Deezer, iTunes, YouTube Music… (délai minimum : 14 jours ouvrables).
                          </span>
                        </span>
                      </label>
                    </div>

                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-1.5">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-white">
                        <input
                          type="checkbox"
                          disabled={!selectedArtistVerified}
                          checked={isAlloMusicDistribution}
                          onChange={(e) => setIsAlloMusicDistribution(e.target.checked)}
                          className="mt-0.5 rounded accent-amber-500 disabled:opacity-50"
                        />
                        <span>
                          <span className="font-bold text-amber-300">
                            Distribution Allo Music Burkina — +{(tracksCount * 10000).toLocaleString('fr-FR')} F CFA
                          </span>{' '}
                          <span className="text-gray-300">
                            : distribuez votre musique auprès des téléphones mobiles (10 000 F CFA / chanson). Vérification de l&apos;artiste requis (BBDA). Pour souscrire à allomusic des autres pays contactez nous. En cochant cette case vous déclarez avoir lu et accepté les{' '}
                            <Link
                              href="/allomusic-cgu"
                              target="_blank"
                              onClick={(e) => e.stopPropagation()}
                              className="font-bold text-[#00D05B] underline decoration-[#00D05B] hover:text-white"
                            >
                              Conditions générales de souscription allomusic
                            </Link>
                            .
                          </span>
                        </span>
                      </label>
                      {!selectedArtistVerified && (
                        <p className="text-[11px] text-amber-300/90 pl-6">
                          ⚠️ L’artiste sélectionné doit avoir une carte BBDA/BURIDA validée pour activer cette option.
                        </p>
                      )}
                    </div>

                    <p className="text-[11px] font-bold text-white px-1 pt-1">
                      Total à payer pour cette sortie :{' '}
                      {totalFee > 0 ? `${totalFee.toLocaleString('fr-FR')} F CFA` : '0 F CFA (inclus)'}
                    </p>
                  </div>
                );
              })()}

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

      {/* Modal Profil & Carte BBDA/BURIDA de l'artiste */}
      {selectedArtistProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                Profil de {selectedArtistProfile.stageName}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedArtistProfile(null)}
                className="text-xs font-bold text-gray-400 hover:text-white"
              >
                Fermer ✕
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-[#008A3B] bg-zinc-800 flex items-center justify-center font-black text-white">
                {selectedArtistProfile.photoProUrl ? (
                  <img
                    src={selectedArtistProfile.photoProUrl}
                    alt={selectedArtistProfile.stageName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (selectedArtistProfile.stageName || 'A').slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="text-xs space-y-1">
                <p className="font-bold text-white">{selectedArtistProfile.stageName}</p>
                <p className="text-gray-400">
                  {selectedArtistProfile.user?.email || selectedArtistProfile.user?.phone || '—'}
                </p>
                <span className="inline-block rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-gray-200">
                  {selectedArtistProfile.isVerifiedArtist ? '✓ Artiste vérifié' : 'En attente de vérification'}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-300 mb-1">Biographie</p>
              <p className="text-xs text-gray-400 bg-black/40 rounded-xl p-3 border border-white/10">
                {selectedArtistProfile.bio || 'Aucune biographie renseignée.'}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-300 mb-1">Réseaux sociaux</p>
              <div className="text-xs text-gray-400 space-y-1 bg-black/40 rounded-xl p-3 border border-white/10">
                <p>Facebook : {selectedArtistProfile.facebookUrl || '—'}</p>
                <p>Snapchat : {selectedArtistProfile.snapchatUrl || '—'}</p>
                <p>YouTube : {selectedArtistProfile.youtubeUrl || '—'}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-300 mb-1.5">
                Aperçu Carte BBDA / BURIDA
              </p>
              {selectedArtistProfile.cardPhotoUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#008A3B]/40 bg-black">
                  <img
                    src={selectedArtistProfile.cardPhotoUrl}
                    alt="Carte BBDA/BURIDA"
                    className="max-h-64 w-full object-contain"
                  />
                </div>
              ) : (
                <p className="text-xs text-amber-300 bg-amber-500/10 rounded-xl p-3 border border-amber-500/30">
                  Aucune carte BBDA/BURIDA déposée par cet artiste pour le moment.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onSuccess={() => loadLabelData()}
      />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      {user?.token && (
        <ChangePasswordModal
          isOpen={passwordModalOpen}
          onClose={() => setPasswordModalOpen(false)}
          token={user.token}
        />
      )}
    </div>
  );
}
