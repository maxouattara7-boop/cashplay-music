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
import { OFFICIAL_GENRES, hasForbiddenStreamingLink } from '../../../lib/music';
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
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

interface AlbumTrackDraft {
  title: string;
  priceXOF: string;
  audioUrl: string;
  featuringNames: string;
  isExplicit: boolean;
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
  const { user, updateAvatarUrl } = useAuth();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [payouts, setPayouts] = useState<any[]>([]);

  // Formulaire Ajout d'un Album/EP ou Single
  const [releaseType, setReleaseType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [genre, setGenre] = useState<string>(OFFICIAL_GENRES[0]);
  const [coverUrl, setCoverUrl] = useState(DEFAULT_COVER);
  const [singlePriceXOF, setSinglePriceXOF] = useState('500');
  const [releasePriceXOF, setReleasePriceXOF] = useState('2000');
  const [singleAudioUrl, setSingleAudioUrl] = useState(DEFAULT_AUDIO);
  const [singleAudioName, setSingleAudioName] = useState('');
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [singleFeaturing, setSingleFeaturing] = useState('');
  const [singleExplicit, setSingleExplicit] = useState(false);
  const [isGlobalDistribution, setIsGlobalDistribution] = useState(false);
  const [isAlloMusicDistribution, setIsAlloMusicDistribution] = useState(false);
  const [alloMusicSuspended, setAlloMusicSuspended] = useState(false);
  const [featuringSuggestions, setFeaturingSuggestions] = useState<any[]>([]);
  const [albumTracks, setAlbumTracks] = useState<AlbumTrackDraft[]>([
    { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
  ]);
  const [submittingRelease, setSubmittingRelease] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState(false);

  // Formulaire Profil Public & Vérification BBDA/BURIDA
  const [bio, setBio] = useState('');
  const [photoProUrl, setPhotoProUrl] = useState('');
  const [cardPhotoUrl, setCardPhotoUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [snapchatUrl, setSnapchatUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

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
      if (artistRes.profile) {
        setBio(artistRes.profile.bio || '');
        setPhotoProUrl(artistRes.profile.photoProUrl || '');
        setCardPhotoUrl(artistRes.profile.cardPhotoUrl || '');
        setFacebookUrl(artistRes.profile.facebookUrl || '');
        setSnapchatUrl(artistRes.profile.snapchatUrl || '');
        setYoutubeUrl(artistRes.profile.youtubeUrl || '');
      }
    } catch {
      // Ignore if profile missing
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    loadArtistData();
  }, [loadArtistData]);

  useEffect(() => {
    const q = singleFeaturing.split(',').pop()?.trim() || '';
    if (q.length < 2) {
      setFeaturingSuggestions([]);
      return;
    }
    apiFetch<{ artists: any[] }>(`/api/v1/artists/search?q=${encodeURIComponent(q)}`, {
      token: null,
    })
      .then((res) => setFeaturingSuggestions(res.artists || []))
      .catch(() => setFeaturingSuggestions([]));
  }, [singleFeaturing]);

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.token) return;
    setProfileMsg(null);
    if (
      hasForbiddenStreamingLink(facebookUrl) ||
      hasForbiddenStreamingLink(snapchatUrl) ||
      hasForbiddenStreamingLink(youtubeUrl)
    ) {
      setProfileMsg(
        'Les liens vers d’autres plateformes de streaming (Spotify, Boomplay, Deezer, Apple Music…) sont interdits.'
      );
      return;
    }
    setSavingProfile(true);
    try {
      await apiFetch('/api/v1/artists/me/profile', {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({
          bio,
          photoProUrl,
          cardPhotoUrl,
          facebookUrl,
          snapchatUrl,
          youtubeUrl,
        }),
      });
      updateAvatarUrl(photoProUrl || null);
      setProfileMsg('Profil et carte artiste enregistrés avec succès.');
      await loadArtistData();
    } catch (err: any) {
      setProfileMsg(err.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitRelease = async () => {
    if (!user?.token) return;
    if (!releaseTitle.trim()) {
      setReleaseError(
        releaseType === 'SINGLE'
          ? 'Veuillez saisir le titre du son.'
          : "Veuillez saisir le titre de l'album / EP."
      );
      return;
    }

    const tracksToCreate =
      releaseType === 'SINGLE'
        ? [
            {
              title: releaseTitle.trim(),
              priceXOF: Math.max(100, Number(singlePriceXOF) || 500),
              audioUrl: singleAudioUrl.trim() || DEFAULT_AUDIO,
              featuringNames: singleFeaturing.trim(),
              isExplicit: singleExplicit,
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
      setReleaseError('Ajoutez au moins un morceau dans votre projet.');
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
          genre,
          coverUrl: coverUrl.trim(),
          priceXOF:
            releaseType === 'SINGLE'
              ? Number(singlePriceXOF) || 500
              : Number(releasePriceXOF) || 2000,
          isGlobalDistribution,
          isAlloMusicDistribution,
          tracksCount: tracksToCreate.length,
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
            isExplicit: item.isExplicit,
            featuringNames: item.featuringNames || undefined,
            audioMasterUrl: item.audioUrl,
            audioPreviewUrl: item.audioUrl,
          }),
        });
      }

      setReleaseTitle('');
      setSingleFeaturing('');
      setSingleExplicit(false);
      setAlbumTracks([
        { title: '', priceXOF: '500', audioUrl: DEFAULT_AUDIO, featuringNames: '', isExplicit: false },
      ]);
      await loadArtistData();

      if (relRes.release?.distributionFeeXOF > 0 && !relRes.release?.isDistributionPaid) {
        setPublishModalOpen(false);
        setPurchaseTarget({
          id: relRes.release.id,
          title: `Publication : ${relRes.release.title}`,
          artistName: user?.fullName || 'Artiste CashPlay',
          coverUrl: relRes.release.coverUrl,
          priceXOF: relRes.release.distributionFeeXOF,
          targetType: 'RELEASE',
        });
      } else {
        setPublishSuccess(true);
      }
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
  const withdrawable = dashboardData?.stats?.withdrawableXOF ?? 0;
  const totalPayments =
    dashboardData?.stats?.totalPayments ?? dashboardData?.stats?.totalSales ?? 0;
  const totalGrossXOF =
    dashboardData?.stats?.totalGrossXOF ??
    tracks.reduce((acc: number, t: any) => acc + t.saleCount * t.priceXOF, 0);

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
            <h1 className="text-xl font-black text-white">{t('Espace strictement réservé aux Artistes', 'Artist-Only Workspace')}</h1>
            <p className="mt-2 text-xs text-gray-400 max-w-md mx-auto">
              {t(
                'Connectez-vous avec votre compte Artiste pour ajouter vos sons ou albums avec pochette, suivre les paiements reçus sur vos œuvres et retirer vos gains.',
                'Sign in with your Artist account to upload tracks or albums with cover art, track payments, and withdraw your earnings.'
              )}
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              {t('Connexion Artiste', 'Artist Sign In')}
            </button>
          </div>
        ) : (
          <>
            {/* En-tête Studio Artiste */}
            <div className="keep-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-amber-950/35 via-zinc-900 to-zinc-950 p-6 border border-amber-500/30">
              <div>
                {dashboardData?.profile?.isVerifiedArtist && (
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#008A3B]/20 border border-[#008A3B]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#00D05B]">
                      <ShieldCheck className="h-3 w-3" /> {t('Artiste vérifié', 'Verified Artist')}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-3.5 mt-1">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#008A3B] bg-zinc-800 text-lg font-black text-white">
                    {dashboardData?.profile?.photoProUrl || user.avatarUrl ? (
                      <img
                        src={dashboardData?.profile?.photoProUrl || user.avatarUrl || ''}
                        alt={dashboardData?.profile?.stageName || user.fullName || 'Artiste'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (dashboardData?.profile?.stageName || user.fullName || 'A')
                        .slice(0, 1)
                        .toUpperCase()
                    )}
                  </div>
                  <div>
                    <h1 className="text-2xl font-black text-white">
                      {dashboardData?.profile?.stageName || user.fullName || 'Mon Studio'}
                    </h1>
                    <p className="text-xs text-gray-300 mt-0.5">
                      {t(
                        'Gérez vos sons et albums en ligne, suivez chaque paiement reçu et retirez vos revenus.',
                        'Manage your tracks and albums online, track every payment received, and withdraw your earnings.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setProfileModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <ShieldCheck className="h-4 w-4 text-[#00D05B]" />
                  <span>{t('Profil & Carte BBDA/BURIDA', 'Profile & BBDA/BURIDA Card')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <Lock className="h-4 w-4 text-amber-400" />
                  <span>{t('Mot de passe', 'Password')}</span>
                </button>
                {dashboardData?.profile?.id && (
                  <Link
                    href={`/artists/${dashboardData.profile.id}`}
                    className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{t('Voir profil public', 'View public profile')}</span>
                  </Link>
                )}
                <button
                  onClick={() => setPublishModalOpen(true)}
                  className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-black shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('Ajouter un Album/EP ou Single', 'Add Album/EP or Single')}</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-gray-400">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400 mr-2" />
                Chargement de vos créations...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-[#008A3B]/40">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Solde (Total généré)', 'Balance (Total earned)')}</span>
                      <Wallet className="h-4 w-4 text-[#008A3B]" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(
                        dashboardData?.stats?.totalGeneratedXOF ??
                        (dashboardData?.stats?.salesRevenueXOF ?? 0) +
                          (dashboardData?.stats?.playlistRevenueXOF ?? 0)
                      ).toLocaleString('fr-FR')}{' '}
                      F CFA
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-2">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider">{t('Ventes', 'Sales')}</div>
                        <div className="text-xs font-bold text-white mt-0.5">
                          {(dashboardData?.stats?.salesRevenueXOF ?? 0).toLocaleString('fr-FR')} F
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-2">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wider">Playlists</div>
                        <div className="text-xs font-bold text-[#008A3B] mt-0.5">
                          {(dashboardData?.stats?.playlistRevenueXOF ?? 0).toLocaleString('fr-FR')} F
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400">
                        {t('Retirable', 'Withdrawable')} : {withdrawable.toLocaleString('fr-FR')} F CFA
                      </span>
                      <button
                        onClick={() => setPayoutModalOpen(true)}
                        className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                      >
                        {t('Demander Retrait', 'Request Payout')}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Montant total retiré', 'Total Withdrawn')}</span>
                      <DollarSign className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">
                      {(dashboardData?.stats?.totalWithdrawnXOF ?? 0).toLocaleString('fr-FR')} F CFA
                    </div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      {totalPayments} {t('paiement(s) reçu(s) sur vos sons', 'payment(s) received on your tracks')}
                    </p>
                  </div>

                  <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{t('Mes Sons en Ligne', 'My Online Tracks')}</span>
                      <Music className="h-4 w-4 text-blue-400" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-white">{tracks.length}</div>
                    <p className="mt-3 text-[11px] text-gray-400">
                      {dashboardData?.stats?.totalViews ?? 0} {t('vues', 'views')} •{' '}
                      {dashboardData?.stats?.totalStreams ?? 0} {t('écoutes', 'plays')}
                    </p>
                  </div>
                </div>

                {/* Mes Sons & Albums */}
                <section className="mt-10">
                  <h3 className="text-lg font-bold text-white mb-4">{t('Mes Sons & Albums Mis en Ligne', 'My Uploaded Tracks & Albums')}</h3>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Pochette &amp; Son</th>
                          <th className="p-3.5">Album / Format</th>
                          <th className="p-3.5">Vues / Écoutes</th>
                          <th className="p-3.5">Montant total payé</th>
                          <th className="p-3.5">Part Artiste nette</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {tracks.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-gray-400">
                              Vous n’avez pas encore mis de son en ligne. Cliquez sur « Ajouter un Album/EP ou Single ».
                            </td>
                          </tr>
                        ) : (
                          tracks.map((track: any) => {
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
                                      <div className="font-bold text-white flex items-center gap-1.5">
                                        <span>{track.title}</span>
                                        {track.isExplicit && (
                                          <span className="rounded bg-zinc-700 px-1 text-[9px] font-black">
                                            E
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-gray-400">
                                        {track.release?.genre || 'Musique'}
                                        {track.featuringNames ? ` • feat. ${track.featuringNames}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5 text-gray-300">
                                  <div className="font-semibold">
                                    {track.release?.title || track.title}
                                  </div>
                                  <div className="text-[10px] text-gray-500 uppercase">
                                    {track.release?.type || 'SINGLE'} • {track.priceXOF} F CFA
                                  </div>
                                </td>
                                <td className="p-3.5 text-gray-300">
                                  {track.viewCount ?? 0} vues • {track.streamCount ?? 0} écoutes
                                </td>
                                <td className="p-3.5">
                                  <div className="font-bold text-white">
                                    {totalAmount.toLocaleString('fr-FR')} F CFA
                                  </div>
                                  <div className="text-[10px] text-gray-400">
                                    {payments} paiement{payments > 1 ? 's' : ''}
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <div className="font-black text-[#00D05B]">
                                    {netAmount.toLocaleString('fr-FR')} F CFA
                                  </div>
                                  <div className="text-[10px] text-gray-400">
                                    Part nette (80%)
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

                {/* Historique des Paiements & Retraits */}
                <section className="mt-10">
                  <h3 className="text-lg font-bold text-white mb-4">
                    Historique des Paiements &amp; Retraits
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-zinc-900/50">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                        <tr>
                          <th className="p-3.5">Date</th>
                          <th className="p-3.5">Heure</th>
                          <th className="p-3.5">Montant</th>
                          <th className="p-3.5">Moyen de paiement</th>
                          <th className="p-3.5">Numéro</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {(dashboardData?.payouts || payouts || []).length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-gray-400">
                              Aucun retrait enregistré pour le moment.
                            </td>
                          </tr>
                        ) : (
                          (dashboardData?.payouts || payouts || []).map((p: any) => {
                            const dt = p.createdAt ? new Date(p.createdAt) : null;
                            return (
                              <tr key={p.id}>
                                <td className="p-3.5 text-white">
                                  {dt ? dt.toLocaleDateString('fr-FR') : '—'}
                                </td>
                                <td className="p-3.5 text-gray-400">
                                  {dt
                                    ? dt.toLocaleTimeString('fr-FR', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : '—'}
                                </td>
                                <td className="p-3.5 font-bold text-[#00D05B]">
                                  {Number(p.amountXOF).toLocaleString('fr-FR')} F CFA
                                </td>
                                <td className="p-3.5 text-gray-300">{p.paymentMethod}</td>
                                <td className="p-3.5 font-mono text-gray-400">{p.phoneNumber}</td>
                                <td className="p-3.5 font-bold text-[#008A3B]">{p.status}</td>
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
            {/* Top 5 des lieux d'écoute (Ville, Pays) + Ventes par projet */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                <h3 className="text-sm font-black text-white mb-3">
                  Top 5 des lieux d&apos;écoute (Web &amp; App)
                </h3>
                {(dashboardData?.stats?.topLocations || []).length === 0 ? (
                  <p className="text-xs text-gray-400">
                    Aucune donnée de localisation d&apos;écoute pour le moment.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(dashboardData?.stats?.topLocations || []).map((loc: any, i: number) => (
                      <div
                        key={`${loc.city}-${loc.country}-${i}`}
                        className="flex items-center justify-between rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs"
                      >
                        <span className="text-gray-200 font-semibold">
                          #{i + 1} {loc.city}, {loc.country}
                        </span>
                        <span className="text-[#00D05B] font-bold">
                          {loc.count} écoute(s)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-zinc-900/90 p-5 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black text-white">Ventes par projet musical</h3>
                  <span className="text-xs font-bold text-[#00D05B]">
                    Total : {totalPayments} vente(s)
                  </span>
                </div>
                {(dashboardData?.releases || []).length === 0 ? (
                  <p className="text-xs text-gray-400">Aucun projet publié.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(dashboardData?.releases || []).map((rel: any) => {
                      const relSales = (rel.tracks || []).reduce(
                        (s: number, t: any) => s + (t.saleCount || 0),
                        0
                      );
                      return (
                        <div
                          key={rel.id}
                          className="flex items-center justify-between rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs"
                        >
                          <span className="truncate text-gray-200 font-semibold">
                            {rel.title}{' '}
                            <span className="text-[10px] text-gray-400">({rel.type})</span>
                          </span>
                          <span className="text-amber-300 font-bold flex-shrink-0">
                            {relSales} vente(s)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Publicité payante & Suivi des publicités */}
            {user?.token && (
              <AdCampaignManager
                token={user.token}
                availableTracks={tracks.map((t: any) => ({
                  id: t.id,
                  title: t.title,
                  releaseStatus: t.release?.status,
                }))}
              />
            )}
          </>
        )}
      </main>

      {/* Modal Ajouter un Album/EP ou Single */}
      {publishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-white">Ajouter un Album/EP ou Single</h3>
            <p className="text-xs text-gray-400 mt-1">
              Ajoutez votre pochette (1250px×1250px), vos morceaux et fixez votre prix de vente.
            </p>

            {publishSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Enregistré dans votre espace !</h4>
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

                <div className="grid grid-cols-3 gap-2">
                  {(['SINGLE', 'EP', 'ALBUM'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReleaseType(t)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold border transition ${
                        releaseType === t
                          ? 'border-amber-400 bg-amber-500/20 text-white'
                          : 'border-white/10 bg-white/5 text-gray-400'
                      }`}
                    >
                      {t === 'SINGLE' ? <Music className="h-3.5 w-3.5" /> : <Disc className="h-3.5 w-3.5" />}
                      <span>{t}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">
                      {releaseType === 'SINGLE' ? 'Titre du Son' : `Titre de l'${releaseType}`}
                    </label>
                    <input
                      type="text"
                      value={releaseTitle}
                      onChange={(e) => setReleaseTitle(e.target.value)}
                      placeholder="Ex: Sahel Lumière"
                      className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1">Genre</label>
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full rounded-xl bg-zinc-900 border border-white/10 py-2.5 px-3 text-xs text-white"
                    >
                      {OFFICIAL_GENRES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5 mb-2">
                    <ImageIcon className="h-3.5 w-3.5 text-amber-400" />
                    <span>Pochette carrée (1250px × 1250px recommandée)</span>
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
                        onChange={(e) => handleImageUpload(e, setCoverUrl)}
                        className="block w-full text-[11px] text-gray-300 file:mr-2 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-black"
                      />
                      <input
                        type="url"
                        value={coverUrl}
                        onChange={(e) => setCoverUrl(e.target.value)}
                        placeholder="Ou coller le lien image HTTPS"
                        className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>

                {releaseType === 'SINGLE' ? (
                  <>
                    <div className="relative">
                      <label className="text-xs font-semibold text-gray-300 block mb-1">
                        Artiste en featuring (optionnel)
                      </label>
                      <input
                        type="text"
                        value={singleFeaturing}
                        onChange={(e) => setSingleFeaturing(e.target.value)}
                        placeholder="Tapez le nom d'un artiste..."
                        className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                      />
                      {featuringSuggestions.length > 0 && (
                        <div className="mt-1 rounded-lg border border-white/10 bg-zinc-900 p-1 text-xs">
                          {featuringSuggestions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setSingleFeaturing(s.stageName);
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
                          Fichier Audio (MP3 / WAV)
                        </label>
                        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/10 border border-white/15 py-2.5 px-3 text-xs text-white hover:bg-white/15 transition">
                          <span className="truncate">
                            {uploadingAudio
                              ? 'Upload en cours...'
                              : singleAudioName
                              ? `${singleAudioName} ✓`
                              : 'Choisir un fichier MP3 / WAV'}
                          </span>
                          <input
                            type="file"
                            accept=".mp3,.wav,audio/mpeg,audio/wav"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file || !user?.token) return;
                              setUploadingAudio(true);
                              setReleaseError(null);
                              try {
                                const uploaded = await uploadAudioFile(user.token, file);
                                setSingleAudioUrl(uploaded.url);
                                setSingleAudioName(file.name);
                              } catch (err: any) {
                                setReleaseError(err.message || "Erreur d'upload audio");
                              } finally {
                                setUploadingAudio(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={singleExplicit}
                        onChange={(e) => setSingleExplicit(e.target.checked)}
                        className="rounded accent-amber-400"
                      />
                      <span>Contenu Explicite (affiche un badge E)</span>
                    </label>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-300">
                        Morceaux du projet ({albumTracks.length})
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
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-white/20"
                      >
                        + Ajouter un son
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
                          className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={tr.featuringNames}
                          onChange={(e) =>
                            setAlbumTracks((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, featuringNames: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Featuring (optionnel)"
                          className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-[11px] text-white"
                        />
                        <label className="flex cursor-pointer items-center justify-between rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-[11px] text-gray-200 hover:bg-white/10 transition">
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
                              setReleaseError(null);
                              try {
                                const uploaded = await uploadAudioFile(user.token, file);
                                setAlbumTracks((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, audioUrl: uploaded.url } : item
                                  )
                                );
                              } catch (err: any) {
                                setReleaseError(err.message || "Erreur d'upload audio");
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

                {/* Option Distribution intégrale (+150 plateformes) */}
                {(() => {
                  const baseFee = releaseType === 'SINGLE' ? 2000 : 5000;
                  const globalSurplus =
                    releaseType === 'ALBUM' ? 15000 : releaseType === 'EP' ? 10000 : 5000;
                  const tracksCount = releaseType === 'SINGLE' ? 1 : Math.max(1, albumTracks.length);
                  const alloMusicSurplus = isAlloMusicDistribution ? tracksCount * 10000 : 0;
                  const totalFee =
                    (isGlobalDistribution ? baseFee + globalSurplus : baseFee) + alloMusicSurplus;
                  const isVerifiedArtist = Boolean(dashboardData?.profile?.isVerifiedArtist);
                  return (
                    <div className="space-y-2.5">
                      <div className="rounded-xl border border-[#008A3B]/35 bg-[#008A3B]/10 p-3.5 space-y-2">
                        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-white">
                          <input
                            type="checkbox"
                            checked={isGlobalDistribution}
                            onChange={(e) => setIsGlobalDistribution(e.target.checked)}
                            className="mt-0.5 rounded accent-[#008A3B]"
                          />
                          <span>
                            <span className="font-bold text-[#00D05B]">
                              Distribution intégrale (+150 plateformes) — +{globalSurplus.toLocaleString('fr-FR')} F CFA
                            </span>{' '}
                            <span className="text-gray-300">
                              (Single : +5 000 F CFA • EP : +10 000 F CFA • Album : +15 000 F CFA pour diffuser sur Spotify, Deezer, iTunes, YouTube Music…)
                            </span>
                          </span>
                        </label>
                      </div>

                      {!alloMusicSuspended && (
                        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-1.5">
                          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-white">
                            <input
                              type="checkbox"
                              disabled={!isVerifiedArtist}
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
                          {!isVerifiedArtist && (
                            <p className="text-[11px] text-amber-300/90 pl-6">
                              ⚠️ Votre carte BBDA/BURIDA doit être validée par l’administration pour activer cette option.
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] px-1 pt-1">
                        <span className="text-gray-300">
                          Total à payer ({releaseType}) :{' '}
                          <strong className="text-white">
                            {totalFee.toLocaleString('fr-FR')} F CFA
                          </strong>
                        </span>
                        {isGlobalDistribution && (
                          <span className="text-amber-300 font-semibold">
                            Délai min. : 14 jours ouvrables
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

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
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
                  >
                    {submittingRelease ? 'Publication...' : 'Mettre en ligne'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Profil Public & Carte d'Artiste BBDA/BURIDA */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-3"
          >
            <h3 className="text-lg font-black text-white">
              Profil Public &amp; Carte d&apos;Artiste (BBDA/BURIDA)
            </h3>
            <p className="text-xs text-gray-400">
              Votre photo, bio et réseaux sociaux (Facebook, Snapchat, YouTube) sont visibles sur votre fiche publique.
            </p>
            {profileMsg && (
              <div className="rounded-lg bg-white/10 p-2.5 text-xs text-amber-300">{profileMsg}</div>
            )}
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Photo de profil</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, setPhotoProUrl)}
                className="block w-full text-[11px] text-gray-300 mb-1"
              />
              <input
                type="url"
                value={photoProUrl}
                onChange={(e) => setPhotoProUrl(e.target.value)}
                placeholder="URL photo de profil"
                className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Biographie</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Présentez votre parcours musical..."
                className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="Lien Facebook"
                className="rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
              <input
                type="url"
                value={snapchatUrl}
                onChange={(e) => setSnapchatUrl(e.target.value)}
                placeholder="Lien Snapchat"
                className="rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="Lien YouTube"
                className="rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
              <label className="text-xs font-bold text-amber-300 block">
                Photo de votre carte d&apos;artiste (BBDA / BURIDA)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, setCardPhotoUrl)}
                className="block w-full text-[11px] text-gray-300"
              />
              <input
                type="url"
                value={cardPhotoUrl}
                onChange={(e) => setCardPhotoUrl(e.target.value)}
                placeholder="Ou URL photo carte BBDA/BURIDA"
                className="w-full rounded-lg bg-black/40 border border-white/10 py-1.5 px-2.5 text-xs text-white"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
              >
                Fermer
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
              >
                {savingProfile ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Retrait Mobile Money */}
      {payoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <h3 className="text-lg font-black text-white">Demander un Retrait</h3>
            <p className="text-xs text-gray-400 mt-1">
              Disponible : <strong>{withdrawable.toLocaleString('fr-FR')} F CFA</strong> (min. 2 000 F CFA)
            </p>
            {payoutSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-[#008A3B] mb-2" />
                <h4 className="text-base font-bold text-white">Retrait demandé !</h4>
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
                <input
                  type="number"
                  min={2000}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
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
                    disabled={submittingPayout}
                    onClick={handleSubmitPayout}
                    className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white"
                  >
                    {submittingPayout ? 'Envoi...' : 'Valider le Retrait'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onSuccess={() => {
          void loadArtistData();
        }}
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
