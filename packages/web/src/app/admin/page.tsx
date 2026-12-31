'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../components/navigation/Navbar';
import { DistributionExportModal } from '../../components/admin/DistributionExportModal';
import {
  AdminPlaylistsTab,
  AdminSuggestionsTab,
  AdminCurrencyTab,
  AdminAlloMusicTab,
  AdminGenresTab,
  AdminPartnersTab,
  AdminAudioAdsSection,
} from '../../components/admin/AdminExtraTabs';
import { useAuth } from '../../context/AuthContext';
import { apiFetch, getStoredToken, uploadAudioFile } from '../../lib/api';
import {
  ShieldAlert,
  ArrowLeft,
  DollarSign,
  TrendingUp,
  Music,
  Users,
  Globe,
  Loader2,
  CheckCircle2,
  XCircle,
  PauseCircle,
  Search,
  History,
  CreditCard,
  Trash2,
} from 'lucide-react';

type AdminTab =
  | 'releases'
  | 'payouts'
  | 'orders'
  | 'users'
  | 'moderation'
  | 'ads'
  | 'allomusic'
  | 'playlists'
  | 'genres'
  | 'partners'
  | 'suggestions'
  | 'currency'
  | 'notifications'
  | 'rewards'
  | 'audit';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('releases');
  const [selectedExportRelease, setSelectedExportRelease] = useState<any | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [releaseFilter, setReleaseFilter] = useState<'ALL' | 'PENDING_REVIEW' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'>('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'AUDITOR' | 'ARTIST' | 'LABEL' | 'ADMIN'>('ALL');
  const [createAdminModalOpen, setCreateAdminModalOpen] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [purgingProduction, setPurgingProduction] = useState(false);

  const [stats, setStats] = useState<any>({
    totalSalesXOF: 0,
    platformCommissionXOF: 0,
    creatorRoyaltiesXOF: 0,
    totalUsers: 0,
    totalArtists: 0,
    totalLabels: 0,
  });
  const [releases, setReleases] = useState<any[]>([]);
  const [payoutsList, setPayoutsList] = useState<any[]>([]);
  const [ordersList, setOrdersList] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [modMessages, setModMessages] = useState<{ posts: any[]; comments: any[] }>({
    posts: [],
    comments: [],
  });
  const [adImageUrl, setAdImageUrl] = useState('');
  const [adTargetUrl, setAdTargetUrl] = useState('');
  const [savingAd, setSavingAd] = useState(false);
  const [adCampaigns, setAdCampaigns] = useState<any[]>([]);
  const [pushTitle, setPushTitle] = useState('');
  const [pushMessage, setPushMessage] = useState('');
  const [pushRole, setPushRole] = useState<'ALL' | 'AUDITOR' | 'ARTIST' | 'LABEL'>('ALL');
  const [sendingPush, setSendingPush] = useState(false);
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);

  // Modales création gratuite Artiste / Label / Œuvre
  const [creatorModalOpen, setCreatorModalOpen] = useState(false);
  const [creatorRole, setCreatorRole] = useState<'ARTIST' | 'LABEL'>('ARTIST');
  const [creatorFullName, setCreatorFullName] = useState('');
  const [creatorStageName, setCreatorStageName] = useState('');
  const [creatorIdentifier, setCreatorIdentifier] = useState('');
  const [creatorPassword, setCreatorPassword] = useState('CashPlay2026!');

  const [adminPublishOpen, setAdminPublishOpen] = useState(false);
  const [pubArtistId, setPubArtistId] = useState('');
  const [pubTitle, setPubTitle] = useState('');
  const [pubType, setPubType] = useState<'SINGLE' | 'EP' | 'ALBUM'>('SINGLE');
  const [pubGenre, setPubGenre] = useState('Afrobeats');
  const [pubCoverUrl, setPubCoverUrl] = useState(
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600'
  );
  const [pubAudioUrl, setPubAudioUrl] = useState(
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  );
  const [pubPrice, setPubPrice] = useState('500');
  const [pubGlobal, setPubGlobal] = useState(false);
  const [pubPaymentMode, setPubPaymentMode] = useState<'COMPTANT' | 'DIFFERE' | 'OFFERT'>('COMPTANT');
  const [uploadingAdminAudio, setUploadingAdminAudio] = useState(false);
  const [expandedReleaseIds, setExpandedReleaseIds] = useState<string[]>([]);
  const [previewUserProfile, setPreviewUserProfile] = useState<any | null>(null);
  const [rewardsPeriod, setRewardsPeriod] = useState<30 | 90 | 365>(30);
  const [rewardsData, setRewardsData] = useState<any | null>(null);
  const [platformGenres, setPlatformGenres] = useState<Array<{ id: string; name: string }>>([]);

  const loadAdminData = useCallback(async () => {
    if (!user?.token || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, releasesRes, payoutsRes, ordersRes, usersRes, auditRes, modRes, adRes, campaignsRes] =
        await Promise.all([
          apiFetch<any>('/api/v1/admin/stats', { token: user.token }),
          apiFetch<{ releases: any[] }>('/api/v1/admin/releases', { token: user.token }),
          apiFetch<{ payouts: any[] }>('/api/v1/admin/payouts', { token: user.token }),
          apiFetch<{ orders: any[] }>('/api/v1/admin/orders', { token: user.token }).catch(() => ({ orders: [] })),
          apiFetch<{ users: any[] }>('/api/v1/admin/users', { token: user.token }).catch(() => ({ users: [] })),
          apiFetch<{ logs: any[] }>('/api/v1/admin/audit-logs', { token: user.token }).catch(() => ({ logs: [] })),
          apiFetch<{ posts: any[]; comments: any[] }>('/api/v1/admin/moderation/messages', {
            token: user.token,
          }).catch(() => ({ posts: [], comments: [] })),
          apiFetch<{ ad: any }>('/api/v1/ads/active', { token: null }).catch(() => ({ ad: null })),
          apiFetch<{ campaigns: any[] }>('/api/v1/admin/ads/campaigns', { token: user.token }).catch(() => ({ campaigns: [] })),
        ]);
      apiFetch<{ genres: any[] }>('/api/v1/platform/genres', { token: null })
        .then((gRes) => setPlatformGenres(gRes.genres || []))
        .catch(() => null);
      setStats(statsRes);
      setReleases(releasesRes.releases || []);
      setPayoutsList(payoutsRes.payouts || []);
      setOrdersList(ordersRes.orders || []);
      setUsersList(usersRes.users || []);
      setModMessages({ posts: modRes.posts || [], comments: modRes.comments || [] });
      setAdCampaigns(campaignsRes.campaigns || []);
      if (adRes.ad) {
        setAdImageUrl(adRes.ad.imageUrl || '');
        setAdTargetUrl(adRes.ad.targetUrl || '');
      }
      setAuditLogs(auditRes.logs || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données admin');
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    const storedToken = getStoredToken();
    if (!user && !storedToken) {
      router.replace('/console-portal');
      return;
    }
    if (user && user.role !== 'ADMIN') {
      router.replace('/');
    }
  }, [user, router]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!user?.token || user.role !== 'ADMIN') return;
    apiFetch<any>(`/api/v1/admin/rewards?days=${rewardsPeriod}`, { token: user.token })
      .then((res) => setRewardsData(res))
      .catch(() => null);
  }, [user?.token, user?.role, rewardsPeriod]);

  const handleModerateRelease = async (
    releaseId: string,
    status: 'APPROVED' | 'REJECTED' | 'SUSPENDED',
    moderationNote?: string
  ) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/admin/releases/${releaseId}/moderate`, {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({ status, moderationNote }),
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDspChange = async (releaseId: string, dspStatus: string) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/admin/releases/${releaseId}/dsp`, {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({ dspStatus }),
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteRelease = async (releaseId: string, title: string) => {
    if (!user?.token) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer définitivement « ${title} » et toutes ses pistes ?`)
    ) {
      return;
    }
    try {
      await apiFetch(`/api/v1/admin/releases/${releaseId}`, {
        method: 'DELETE',
        token: user.token,
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleProcessPayout = async (id: string, action: 'APPROVE' | 'REJECT') => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/admin/payouts/${id}/process`, {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({
          action,
          reason: action === 'REJECT' ? 'Rejeté par la modération CashPlay' : undefined,
        }),
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleUserFlag = async (
    targetUserId: string,
    payload: { isVerified?: boolean; isSubscriptionActive?: boolean }
  ) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/admin/users/${targetUserId}`, {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify(payload),
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleVerifyArtistCard = async (artistId: string, isVerifiedArtist: boolean) => {
    if (!user?.token) return;
    try {
      await apiFetch(`/api/v1/admin/artists/${artistId}/verify`, {
        method: 'PATCH',
        token: user.token,
        body: JSON.stringify({ isVerifiedArtist }),
      });
      await loadAdminData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleOpenExport = async (rel: any) => {
    if (!user?.token) return;
    try {
      const manifest = await apiFetch<any>(`/api/v1/admin/releases/${rel.id}/export`, {
        token: user.token,
      });
      setSelectedExportRelease({
        id: manifest.releaseId,
        title: manifest.title,
        artistName: manifest.artistName,
        genre: manifest.genre,
        type: manifest.type,
      });
    } catch {
      setSelectedExportRelease({
        id: rel.id,
        title: rel.title,
        artistName: rel.artist?.stageName || rel.label?.labelName || 'Artiste CashPlay',
        genre: rel.genre,
        type: rel.type,
      });
    }
  };

  const pendingReleasesCount = releases.filter((r) => r.status === 'PENDING_REVIEW').length;
  const pendingPayoutsCount = payoutsList.filter((p) => p.status === 'PENDING').length;

  const filteredReleases = releases.filter((r) => {
    if (releaseFilter === 'ALL') return true;
    return r.status === releaseFilter;
  });

  const filteredUsers = usersList.filter((u) => {
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-[#0c0d0e] text-white flex items-center justify-center">
        <p className="text-xs text-gray-400">Vérification de l&apos;accès...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => router.replace('/console-portal')} />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Retour à l accueil</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/20 text-red-400">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <h1 className="text-2xl font-black text-white">Back-Office Administrateur</h1>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Tour de contrôle CashPlay : modération catalogue, distribution +150 DSPs, retraits Mobile Money, comptes et traçabilité.
            </p>
          </div>

          {user?.role === 'ADMIN' && (
            <div className="flex items-center gap-2 text-xs">
              {pendingReleasesCount > 0 && (
                <button
                  onClick={() => {
                    setActiveTab('releases');
                    setReleaseFilter('PENDING_REVIEW');
                  }}
                  className="rounded-full bg-yellow-500/20 border border-yellow-500/30 px-3 py-1.5 font-bold text-yellow-300"
                >
                  {pendingReleasesCount} sortie(s) à modérer
                </button>
              )}
              {pendingPayoutsCount > 0 && (
                <button
                  onClick={() => setActiveTab('payouts')}
                  className="rounded-full bg-[#008A3B]/20 border border-[#008A3B]/40 px-3 py-1.5 font-bold text-[#008A3B]"
                >
                  {pendingPayoutsCount} retrait(s) en attente
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* KPIs Financiers & Supervision Globale */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Volume des Ventes</span>
              <DollarSign className="h-4 w-4 text-[#008A3B]" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {stats.totalSalesXOF.toLocaleString('fr-FR')} F CFA
            </div>
            <span className="text-[10px] text-gray-400 mt-1 block">
              {stats.salesBreakdown?.totalCount ?? 0} ventes ({stats.salesBreakdown?.albumsCount ?? 0} Albums,{' '}
              {stats.salesBreakdown?.epsCount ?? 0} EP, {stats.salesBreakdown?.singlesCount ?? 0} Singles)
            </span>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-[#008A3B]/40 bg-[#008A3B]/5">
            <div className="flex items-center justify-between text-xs text-[#008A3B]">
              <span className="font-bold">Marges CashPlay</span>
              <TrendingUp className="h-4 w-4 text-[#008A3B]" />
            </div>
            <div className="mt-2 text-2xl font-black text-[#008A3B]">
              {(stats.marginsBreakdown?.totalMarginsXOF ?? stats.platformCommissionXOF).toLocaleString('fr-FR')} F CFA
            </div>
            <div className="mt-2 space-y-0.5 text-[10px] text-gray-300 border-t border-white/10 pt-1.5">
              <div className="flex justify-between">
                <span>Commissions (20% ventes &amp; dons) :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.commissionsXOF ?? stats.platformCommissionXOF).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Playlists (20% achats) :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.playlistsXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Allomusic (20%) :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.alloMusicXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Pub audio :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.audioAdsXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Frais Distrib. CashPlay :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.cashplayDistributionXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Frais Distrib. globale :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.globalDistributionXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
              <div className="flex justify-between">
                <span>Publicité :</span>
                <strong className="text-white">{(stats.marginsBreakdown?.advertisingXOF ?? 0).toLocaleString('fr-FR')} F</strong>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Part Reversée (80%)</span>
              <Music className="h-4 w-4 text-yellow-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {stats.creatorRoyaltiesXOF.toLocaleString('fr-FR')} F CFA
            </div>
            <span className="text-[10px] text-gray-300 mt-1 block">
              Aux artistes : {(stats.reversedBreakdown?.artistsXOF ?? 0).toLocaleString('fr-FR')} F CFA • Aux Labels :{' '}
              {(stats.reversedBreakdown?.labelsXOF ?? 0).toLocaleString('fr-FR')} F CFA
            </span>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Communauté</span>
              <Users className="h-4 w-4 text-blue-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">{stats.totalUsers}</div>
            <span className="text-[10px] text-gray-400 mt-1 block">
              {stats.totalArtists} Artistes • {stats.totalLabels} Labels
            </span>
          </div>
        </div>

        {/* Cartes Statistiques V2 : Visiteurs, Temps réel, Top Projets, Mécène & Vrai Fan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <span className="text-xs text-gray-400">Statistique des Visiteurs</span>
            <div className="mt-2 text-2xl font-black text-white">
              {(stats.visitorsTotal ?? 0).toLocaleString('fr-FR')}
            </div>
            <span className="text-[10px] text-gray-400 mt-1 block">
              Visiteurs cumulés depuis le lancement
            </span>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-[#008A3B]/30">
            <span className="text-xs text-[#00D05B] font-bold">Profils connectés en temps réel</span>
            <div className="mt-2 text-2xl font-black text-white">
              {stats.connectedRealtime?.total ?? 0}{' '}
              <span className="text-xs font-semibold text-gray-400">
                (App Mobile : {stats.connectedRealtime?.mobile ?? 0} • Web : {stats.connectedRealtime?.web ?? 0})
              </span>
            </div>
            <span className="text-[10px] text-gray-400 mt-1 block">
              {stats.connectedRealtime?.byRole?.auditors ?? 0} Mélomanes •{' '}
              {stats.connectedRealtime?.byRole?.artists ?? 0} Artistes •{' '}
              {stats.connectedRealtime?.byRole?.labels ?? 0} Labels
            </span>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <span className="text-xs text-gray-400">Projet le plus vendu &amp; plus écouté</span>
            <div className="mt-2 text-xs text-white space-y-1">
              <p className="truncate">
                <span className="font-bold text-yellow-400">Top Vente :</span>{' '}
                {stats.bestSellingProject
                  ? `${stats.bestSellingProject.artistName} — ${stats.bestSellingProject.title} (${stats.bestSellingProject.salesCount} ventes)`
                  : 'Aucune vente'}
              </p>
              <p className="truncate">
                <span className="font-bold text-[#00D05B]">Plus écouté :</span>{' '}
                {stats.mostListenedProject
                  ? `${stats.mostListenedProject.artistName} — ${stats.mostListenedProject.title} (${stats.mostListenedProject.playCount} écoutes • ${stats.mostListenedProject.salesCount} ventes)`
                  : 'Aucune écoute'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <span className="text-xs text-gray-400">Meilleur Mécène &amp; Vrai Fan</span>
            <div className="mt-2 text-xs text-white space-y-1">
              <p className="truncate">
                <span className="font-bold text-amber-300">Meilleur mécène :</span>{' '}
                {stats.topPatron
                  ? `${stats.topPatron.name} (${stats.topPatron.totalSpentXOF.toLocaleString('fr-FR')} F CFA)`
                  : '—'}
              </p>
              <p className="truncate">
                <span className="font-bold text-blue-300">Meilleur Vrai Fan :</span>{' '}
                {stats.topTrueFan
                  ? `${stats.topTrueFan.name} (${stats.topTrueFan.purchaseCount} achats)`
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Top 5 des lieux d'écoute (Plateforme Web & App) */}
        {(stats.topLocations || []).length > 0 && (
          <div className="mb-6 rounded-xl border border-white/10 bg-zinc-900/80 p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-300 mb-2.5">
              Top 5 des lieux d&apos;écoute sur la plateforme (Web &amp; App)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              {(stats.topLocations || []).map((loc: any, i: number) => (
                <div
                  key={`${loc.city}-${loc.country}-${i}`}
                  className="rounded-lg bg-black/40 border border-white/10 px-3 py-2"
                >
                  <div className="font-bold text-white truncate">
                    #{i + 1} {loc.city}, {loc.country}
                  </div>
                  <div className="text-[11px] text-[#00D05B] font-semibold">
                    {loc.count} écoute(s)
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Onglets Tour de Contrôle */}
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white/5 p-1.5 mb-6">
          {[
            { id: 'releases', label: 'Modération & Distribution' },
            { id: 'payouts', label: 'Retraits Mobile Money' },
            { id: 'orders', label: 'Transactions SasPay' },
            { id: 'users', label: 'Utilisateurs & Labels' },
            { id: 'moderation', label: 'Communauté & Commentaires' },
            { id: 'ads', label: 'Publicité' },
            { id: 'allomusic', label: 'Allo Music' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'genres', label: 'Genres musicaux' },
            { id: 'partners', label: 'Ils nous font confiance' },
            { id: 'suggestions', label: 'Suggestions' },
            { id: 'currency', label: 'Devise' },
            { id: 'notifications', label: 'Notifications Push' },
            { id: 'rewards', label: 'Récompenses (Top 5)' },
            { id: 'audit', label: "Journal d'Audit" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as AdminTab)}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                activeTab === t.id ? 'bg-[#008A3B] text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex items-center justify-center py-8 text-xs text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
            Chargement des données en cours...
          </div>
        )}

        {/* Onglet 1 : Modération & Distribution Globale */}
        {activeTab === 'releases' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-black text-white">Modération du Catalogue & Export DSP (+150 plateformes)</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Écoutez chaque titre soumis avant approbation. Seules les sorties approuvées apparaissent sur le site public.
                </p>
              </div>
              <div className="flex gap-1.5">
                {[
                  { key: 'ALL', label: 'Toutes' },
                  { key: 'PENDING_REVIEW', label: 'En attente' },
                  { key: 'APPROVED', label: 'Approuvées' },
                  { key: 'SUSPENDED', label: 'Suspendues' },
                  { key: 'REJECTED', label: 'Rejetées' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setReleaseFilter(f.key as any)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      releaseFilter === f.key ? 'bg-[#008A3B] text-white' : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              {successMsg && (
                <div className="mb-4 rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/15 px-4 py-2.5 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Œuvre & Pré-écoute</th>
                    <th className="p-3.5">Format & Frais</th>
                    <th className="p-3.5">Statut Modération</th>
                    <th className="p-3.5">Livraison +150 DSPs</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredReleases.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-400">
                        Aucune sortie à afficher dans cette vue.
                      </td>
                    </tr>
                  ) : (
                    filteredReleases.map((rel) => {
                      const previewUrl = rel.tracks?.[0]?.audioPreviewUrl;
                      const isMultiTrack = (rel.tracks?.length || 0) > 1;
                      const isExpanded = expandedReleaseIds.includes(rel.id);
                      const submittedAt = rel.createdAt
                        ? new Date(rel.createdAt).toLocaleString('fr-FR')
                        : '—';
                      return (
                        <tr key={rel.id} className="hover:bg-white/5 transition align-top">
                          <td className="p-3.5">
                            <div className="font-bold text-white text-sm">{rel.title}</div>
                            <div className="text-xs text-[#008A3B] mb-2">
                              {rel.artist?.stageName || rel.label?.labelName || 'Artiste CashPlay'} • {rel.genre}
                            </div>
                            {previewUrl && !isExpanded && (
                              <audio controls preload="none" className="h-7 w-52">
                                <source src={previewUrl} type="audio/mpeg" />
                              </audio>
                            )}
                            {isMultiTrack && (
                              <div className="mt-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedReleaseIds((prev) =>
                                      prev.includes(rel.id)
                                        ? prev.filter((id) => id !== rel.id)
                                        : [...prev, rel.id]
                                    )
                                  }
                                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#00D05B] hover:bg-white/15"
                                >
                                  {isExpanded
                                    ? 'Masquer les pistes ▲'
                                    : `Écouter les ${rel.tracks.length} pistes ▼`}
                                </button>
                                {isExpanded && (
                                  <div className="mt-2 space-y-2 rounded-xl border border-white/10 bg-black/40 p-2.5">
                                    {rel.tracks.map((tr: any, idx: number) => (
                                      <div key={tr.id} className="space-y-1">
                                        <p className="text-[11px] font-semibold text-gray-200">
                                          {idx + 1}. {tr.title}
                                        </p>
                                        <audio controls preload="none" className="h-7 w-52">
                                          <source src={tr.audioPreviewUrl} type="audio/mpeg" />
                                        </audio>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold text-gray-200">{rel.type}</div>
                            <div className="font-mono text-[11px] text-gray-400">
                              {rel.distributionFeeXOF} F CFA ({rel.isDistributionPaid ? 'Payé' : 'Impayé'})
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1">
                              Soumis le {submittedAt}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                                rel.status === 'APPROVED'
                                  ? 'bg-green-500/20 text-green-400 border-green-500/30'
                                  : rel.status === 'PENDING_REVIEW'
                                  ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                                  : 'bg-red-500/20 text-red-400 border-red-500/30'
                              }`}
                            >
                              {rel.status}
                            </span>
                          </td>
                          <td className="p-3.5">
                            {rel.isGlobalDistribution ? (
                              <div className="space-y-1.5">
                                <span className="block text-[10px] font-bold text-[#00D05B]">
                                  CashPlay + Global (+150 DSPs)
                                </span>
                                <select
                                  value={rel.dspStatus || 'PENDING_DELIVERY'}
                                  onChange={(e) => handleDspChange(rel.id, e.target.value)}
                                  className="rounded-lg bg-zinc-900 border border-white/15 px-2 py-1 text-[11px] text-white"
                                >
                                  <option value="PENDING_DELIVERY">En attente d&apos;envoi DSP</option>
                                  <option value="IN_PROGRESS">Ingestion en cours (14j)</option>
                                  <option value="LIVE_DSPS">En ligne (+150 DSPs)</option>
                                </select>
                                <button
                                  onClick={() => handleOpenExport(rel)}
                                  className="flex items-center gap-1 text-[11px] font-bold text-[#008A3B] hover:underline"
                                >
                                  <Globe className="h-3 w-3" />
                                  <span>Exporter DDEX</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-gray-400">
                                CashPlay uniquement
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {rel.status !== 'APPROVED' && (
                                <button
                                  onClick={() => handleModerateRelease(rel.id, 'APPROVED', 'Validé par modération')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#008A3B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#006B2E]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approuver</span>
                                </button>
                              )}
                              {rel.status === 'APPROVED' && (
                                <button
                                  onClick={() => handleModerateRelease(rel.id, 'SUSPENDED', 'Suspendu temporairement')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-yellow-500/20 text-yellow-300 px-2.5 py-1.5 text-[11px] font-bold hover:bg-yellow-500/30"
                                >
                                  <PauseCircle className="h-3.5 w-3.5" />
                                  <span>Suspendre</span>
                                </button>
                              )}
                              {rel.status !== 'REJECTED' && (
                                <button
                                  onClick={() => handleModerateRelease(rel.id, 'REJECTED', 'Non conforme')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-500/20 text-red-400 px-2.5 py-1.5 text-[11px] font-bold hover:bg-red-500/30"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Rejeter</span>
                                </button>
                              )}
                              {rel.paymentMode === 'DIFFERE' && !rel.isDistributionPaid && (
                                <button
                                  onClick={async () => {
                                    if (!user?.token) return;
                                    try {
                                      await apiFetch(`/api/v1/admin/releases/${rel.id}/settle`, {
                                        method: 'POST',
                                        token: user.token,
                                      });
                                      await loadAdminData();
                                    } catch (err: any) {
                                      setError(err.message);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 text-black px-2.5 py-1.5 text-[11px] font-black hover:bg-amber-400"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Réglé ({rel.distributionFeeXOF.toLocaleString('fr-FR')} F)</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteRelease(rel.id, rel.title)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-600/25 border border-red-500/40 text-red-300 px-2.5 py-1.5 text-[11px] font-bold hover:bg-red-600/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Supprimer</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Onglet 2 : Retraits Mobile Money */}
        {activeTab === 'payouts' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="mb-4">
              <h3 className="text-base font-black text-white">Demandes de Retraits Mobile Money</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Validation des versements vers Orange Money, Moov Money et Wave (Seuil minimal : 500 F CFA).
              </p>
            </div>

            <div className="overflow-x-auto">
              {successMsg && (
                <div className="mb-4 rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/15 px-4 py-2.5 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Bénéficiaire</th>
                    <th className="p-3.5">Montant Net</th>
                    <th className="p-3.5">Opérateur & Numéro</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5 text-right">Validation SasPay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payoutsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">
                        Aucune demande de retrait pour le moment.
                      </td>
                    </tr>
                  ) : (
                    payoutsList.map((payout) => {
                      const creatorName = payout.artist?.stageName
                        ? `${payout.artist.stageName} (Artiste)`
                        : payout.label?.labelName
                        ? `${payout.label.labelName} (Label)`
                        : 'Créateur';

                      return (
                        <tr key={payout.id} className="hover:bg-white/5 transition">
                          <td className="p-3.5 font-bold text-white">{creatorName}</td>
                          <td className="p-3.5 font-black text-[#008A3B] text-sm">{payout.amountXOF} F CFA</td>
                          <td className="p-3.5 font-mono text-gray-300">
                            {payout.paymentMethod} • {payout.phoneNumber}
                          </td>
                          <td className="p-3.5 text-gray-400">
                            {new Date(payout.createdAt).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                payout.status === 'PAID'
                                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                  : payout.status === 'REJECTED'
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                  : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                              }`}
                            >
                              {payout.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            {payout.status === 'PENDING' ? (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleProcessPayout(payout.id, 'APPROVE')}
                                  className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                                >
                                  Valider Virement
                                </button>
                                <button
                                  onClick={() => handleProcessPayout(payout.id, 'REJECT')}
                                  className="rounded-lg bg-red-500/20 text-red-400 px-2.5 py-1.5 text-xs font-bold hover:bg-red-500/30 transition"
                                >
                                  Rejeter
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-gray-500">Traité</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Onglet 3 : Journal des Transactions SasPay */}
        {activeTab === 'orders' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="h-5 w-5 text-[#008A3B]" />
              <h3 className="text-base font-black text-white">Transactions & Commandes SasPay</h3>
            </div>
            <div className="overflow-x-auto">
              {successMsg && (
                <div className="mb-4 rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/15 px-4 py-2.5 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Utilisateur</th>
                    <th className="p-3.5">Objet</th>
                    <th className="p-3.5">Montant</th>
                    <th className="p-3.5">Méthode</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {ordersList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">
                        Aucune transaction enregistrée.
                      </td>
                    </tr>
                  ) : (
                    ordersList.map((ord) => (
                      <tr key={ord.id}>
                        <td className="p-3.5">
                          <div className="font-bold text-white">{ord.user?.fullName || 'Client'}</div>
                          <div className="text-[11px] text-gray-400">{ord.user?.email || ord.user?.phone}</div>
                        </td>
                        <td className="p-3.5 text-gray-200">
                          {ord.track?.title || ord.release?.title || 'Abonnement Label'}
                        </td>
                        <td className="p-3.5 font-bold text-[#008A3B]">{ord.amountXOF} F CFA</td>
                        <td className="p-3.5 font-mono text-gray-300">{ord.paymentMethod || 'SASPAY'}</td>
                        <td className="p-3.5 font-bold">{ord.status}</td>
                        <td className="p-3.5 text-gray-400">
                          {new Date(ord.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Onglet 4 : Utilisateurs, Artistes & Labels */}
        {activeTab === 'users' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <h3 className="text-base font-black text-white">Utilisateurs, Artistes & Labels</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCreateAdminModalOpen(true)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500"
                >
                  + Créer Admin
                </button>
                <button
                  type="button"
                  disabled={purgingProduction}
                  onClick={async () => {
                    if (
                      !confirm(
                        'ATTENTION : Cette action va supprimer TOUTES les œuvres, transactions, commentaires et comptes de test (seul votre compte Admin actuel sera conservé). Continuer ?'
                      )
                    ) {
                      return;
                    }
                    setPurgingProduction(true);
                    setError(null);
                    try {
                      await apiFetch('/api/v1/admin/purge-demo-data', {
                        method: 'POST',
                        token: user.token,
                      });
                      setSuccessMsg('Purge de mise en production effectuée avec succès.');
                      await loadAdminData();
                    } catch (err: any) {
                      setError(err.message || 'Erreur lors de la purge.');
                    } finally {
                      setPurgingProduction(false);
                    }
                  }}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {purgingProduction ? 'Purge en cours...' : 'Purger pour la production'}
                </button>
                <button
                  type="button"
                  onClick={() => setCreatorModalOpen(true)}
                  className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E]"
                >
                  + Créer Artiste / Label
                </button>
                <button
                  type="button"
                  onClick={() => setAdminPublishOpen(true)}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-black hover:bg-amber-400"
                >
                  + Publier Œuvre (Gratuit)
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Rechercher nom, email..."
                    className="rounded-lg bg-white/10 pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value as any)}
                  className="rounded-lg bg-zinc-900 border border-white/15 px-3 py-1.5 text-xs text-white"
                >
                  <option value="ALL">Tous les rôles</option>
                  <option value="AUDITOR">Auditeurs</option>
                  <option value="ARTIST">Artistes</option>
                  <option value="LABEL">Labels</option>
                  <option value="ADMIN">Admins</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              {successMsg && (
                <div className="mb-4 rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/15 px-4 py-2.5 text-xs text-emerald-200">
                  {successMsg}
                </div>
              )}
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Compte</th>
                    <th className="p-3.5">Rôle</th>
                    <th className="p-3.5">Statut Vérification / Abonnement</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3.5">
                        <div className="font-bold text-white">{u.fullName}</div>
                        <div className="text-[11px] text-gray-400">{u.email || u.phone}</div>
                        {u.createdAt && (
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            Créé le {new Date(u.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 font-bold text-[#008A3B]">{u.role}</td>
                      <td className="p-3.5">
                        <span className="text-gray-300">
                          {u.isVerified ? '✓ Vérifié' : 'Non vérifié'}
                        </span>
                        {u.artistProfile && (
                          <div className="text-[11px] text-amber-300 mt-0.5 flex flex-wrap items-center gap-2">
                            <span>
                              Carte BBDA/BURIDA :{' '}
                              {u.artistProfile.isVerifiedArtist
                                ? '✓ Artiste vérifié'
                                : u.artistProfile.cardPhotoUrl
                                ? 'Soumise (en attente)'
                                : 'Non soumise'}
                            </span>
                            {u.artistProfile.cardPhotoUrl && (
                              <a
                                href={u.artistProfile.cardPhotoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="underline text-blue-300"
                              >
                                Voir carte
                              </a>
                            )}
                          </div>
                        )}
                        {u.labelProfile && (
                          <div className="text-[11px] text-yellow-300 mt-0.5">
                            Label : {u.labelProfile.isSubscriptionActive ? 'Abonnement Actif' : 'Abonnement Gelé'}
                            {u.labelProfile.isSubscriptionActive && u.labelProfile.subscriptionExpiresAt && (
                              <span className="text-gray-300 ml-1">
                                (Expire le{' '}
                                {new Date(u.labelProfile.subscriptionExpiresAt).toLocaleDateString('fr-FR')})
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          onClick={() => setPreviewUserProfile(u)}
                          className="rounded-lg bg-blue-500/20 px-2.5 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-500/30"
                        >
                          Voir profil &amp; BBDA
                        </button>
                        <button
                          onClick={() => handleToggleUserFlag(u.id, { isVerified: !u.isVerified })}
                          className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#008A3B]"
                        >
                          {u.isVerified ? 'Retirer vérif.' : 'Vérifier'}
                        </button>
                        {u.artistProfile && (
                          <button
                            onClick={() =>
                              handleVerifyArtistCard(
                                u.artistProfile.id,
                                !u.artistProfile.isVerifiedArtist
                              )
                            }
                            className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30"
                          >
                            {u.artistProfile.isVerifiedArtist ? 'Retirer badge' : 'Valider Carte'}
                          </button>
                        )}
                        {u.labelProfile && (
                          <button
                            onClick={() =>
                              handleToggleUserFlag(u.id, {
                                isSubscriptionActive: !u.labelProfile.isSubscriptionActive,
                              })
                            }
                            className="rounded-lg bg-yellow-500/20 px-2.5 py-1 text-[11px] font-semibold text-yellow-300 hover:bg-yellow-500/30"
                          >
                            {u.labelProfile.isSubscriptionActive ? 'Geler Label' : 'Activer Label'}
                          </button>
                        )}
                        {u.role !== 'ADMIN' && (
                          <button
                            onClick={async () => {
                              if (!user?.token) return;
                              if (!confirm(`Supprimer définitivement le compte "${u.fullName}" ?`)) return;
                              await apiFetch(`/api/v1/admin/users/${u.id}`, {
                                method: 'DELETE',
                                token: user.token,
                              });
                              await loadAdminData();
                            }}
                            className="rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/30"
                          >
                            Supprimer
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Onglet Communauté & Commentaires (Suppression modération Admin) */}
        {activeTab === 'moderation' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-6">
            <div>
              <h3 className="text-base font-black text-white mb-3">
                Messages Communauté « Les CashPlayers » ({modMessages.posts.length})
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {modMessages.posts.map((p: any) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">{p.author?.fullName}</span>{' '}
                      <span className="text-[10px] text-gray-400">({p.author?.role})</span>
                      <p className="mt-1 text-gray-300">{p.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user?.token) return;
                        await apiFetch(`/api/v1/admin/moderation/posts/${p.id}`, {
                          method: 'DELETE',
                          token: user.token,
                        });
                        setModMessages((prev) => ({
                          ...prev,
                          posts: prev.posts.filter((x) => x.id !== p.id),
                        }));
                      }}
                      className="rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/30"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-base font-black text-white mb-3">
                Commentaires sur les titres ({modMessages.comments.length})
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {modMessages.comments.map((c: any) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">{c.user?.fullName}</span>{' '}
                      <span className="text-[10px] text-[#00D05B]">sur {c.track?.title}</span>
                      <p className="mt-1 text-gray-300">{c.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user?.token) return;
                        await apiFetch(`/api/v1/admin/moderation/comments/${c.id}`, {
                          method: 'DELETE',
                          token: user.token,
                        });
                        setModMessages((prev) => ({
                          ...prev,
                          comments: prev.comments.filter((x) => x.id !== c.id),
                        }));
                      }}
                      className="rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/30"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Onglet Publicité (Bannière Admin Web + Mobile + Demandes Artistes/Labels) */}
        {activeTab === 'ads' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-6">
            <div>
              <h3 className="text-base font-black text-white">
                Demandes publicitaires Artistes &amp; Labels
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Validez les campagnes payées (10 000 F CFA / jour) pour les afficher aux dates prévues.
              </p>
              <div className="mt-3 space-y-2.5">
                {adCampaigns.filter((c) => c.ownerUserId).length === 0 ? (
                  <p className="rounded-xl border border-white/5 bg-white/5 p-4 text-xs text-gray-400">
                    Aucune demande publicitaire d&apos;artiste ou label pour le moment.
                  </p>
                ) : (
                  adCampaigns
                    .filter((c) => c.ownerUserId)
                    .map((camp) => (
                      <div
                        key={camp.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={camp.imageUrl}
                            alt="Pub"
                            className="h-14 w-24 rounded-lg object-cover border border-white/10 bg-zinc-900"
                          />
                          <div className="text-xs space-y-0.5">
                            <div className="font-bold text-white">
                              {camp.ownerUser?.fullName || 'Créateur'} ({camp.ownerUser?.role}) —{' '}
                              <span className="text-[#00D05B]">
                                {camp.amountXOF.toLocaleString('fr-FR')} F CFA ({camp.daysCount} j)
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-400">
                              Début :{' '}
                              {camp.startDate
                                ? new Date(camp.startDate).toLocaleDateString('fr-FR')
                                : 'Immédiat'}{' '}
                              • Payée : {camp.isPaid ? 'Oui' : 'Non'} • Statut :{' '}
                              <strong className="text-white">{camp.campaignState}</strong> •{' '}
                              {camp.viewCount} vue(s)
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={camp.imageUrl}
                            download={`pub-banniere-${camp.id}.png`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold text-gray-200 hover:bg-white/20"
                          >
                            Télécharger
                          </a>
                          <label className="cursor-pointer rounded-lg bg-blue-500/20 border border-blue-500/40 px-2.5 py-1.5 text-xs font-bold text-blue-300 hover:bg-blue-500/30">
                            Remplacer image
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file || !user?.token) return;
                                const reader = new FileReader();
                                reader.onload = async () => {
                                  if (typeof reader.result !== 'string') return;
                                  await apiFetch(`/api/v1/ads/admin/${camp.id}/image`, {
                                    method: 'PATCH',
                                    token: user.token,
                                    body: JSON.stringify({ imageUrl: reader.result }),
                                  });
                                  await loadAdminData();
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user?.token) return;
                              await apiFetch(`/api/v1/admin/ads/campaigns/${camp.id}`, {
                                method: 'PATCH',
                                token: user.token,
                                body: JSON.stringify({ approve: true }),
                              });
                              await loadAdminData();
                            }}
                            className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E]"
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user?.token) return;
                              await apiFetch(`/api/v1/admin/ads/campaigns/${camp.id}`, {
                                method: 'PATCH',
                                token: user.token,
                                body: JSON.stringify({ approve: false }),
                              });
                              await loadAdminData();
                            }}
                            className="rounded-lg bg-red-600/25 border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-600/40"
                          >
                            Refuser
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user?.token) return;
                              if (
                                !window.confirm(
                                  'Supprimer cette publicité bannière et rembourser le soumissionnaire ?'
                                )
                              )
                                return;
                              const res = await apiFetch<{ refundedXOF: number }>(
                                `/api/v1/ads/admin/${camp.id}/refund`,
                                { method: 'DELETE', token: user.token }
                              );
                              if (res.refundedXOF > 0) {
                                alert(`${res.refundedXOF.toLocaleString('fr-FR')} F CFA remboursés.`);
                              }
                              await loadAdminData();
                            }}
                            className="rounded-lg bg-red-500/20 px-2.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/35"
                          >
                            Supprimer &amp; Rembourser
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5 space-y-4">
              <h3 className="text-base font-black text-white">
                Gestion de l&apos;Espace Publicitaire (Web &amp; Mobile)
              </h3>
              <p className="text-xs text-gray-400">
                Uploadez une bannière publicitaire (format paysage recommandé) ou collez un lien image HTTPS.
              </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">
                  Image publicitaire (Upload ou URL)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') setAdImageUrl(reader.result);
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="mb-2 block w-full text-xs text-gray-300 file:mr-2 file:rounded-lg file:border-0 file:bg-[#008A3B] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
                <input
                  type="url"
                  value={adImageUrl}
                  onChange={(e) => setAdImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">
                  Lien de redirection au clic (optionnel)
                </label>
                <input
                  type="url"
                  value={adTargetUrl}
                  onChange={(e) => setAdTargetUrl(e.target.value)}
                  placeholder="https://partenaire.com"
                  className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
                />
              </div>
            </div>
            {adImageUrl && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                <img src={adImageUrl} alt="Aperçu pub" className="h-[210px] w-full object-cover" />
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={savingAd || !adImageUrl.trim()}
                onClick={async () => {
                  if (!user?.token) return;
                  setSavingAd(true);
                  try {
                    await apiFetch('/api/v1/admin/ads', {
                      method: 'PUT',
                      token: user.token,
                      body: JSON.stringify({ imageUrl: adImageUrl, targetUrl: adTargetUrl }),
                    });
                    alert('Bannière publicitaire mise à jour sur le site et l’application.');
                  } catch (err: any) {
                    setError(err.message);
                  } finally {
                    setSavingAd(false);
                  }
                }}
                className="rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
              >
                {savingAd ? 'Enregistrement...' : 'Publier la publicité'}
              </button>

              <button
                type="button"
                disabled={savingAd}
                onClick={async () => {
                  if (!user?.token) return;
                  setSavingAd(true);
                  try {
                    await apiFetch('/api/v1/admin/ads', {
                      method: 'DELETE',
                      token: user.token,
                    });
                    setAdImageUrl('');
                    setAdTargetUrl('');
                    alert('Publicité supprimée. L’encart « VOTRE PUBLICITÉ ICI » est rétabli.');
                  } catch (err: any) {
                    setError(err.message);
                  } finally {
                    setSavingAd(false);
                  }
                }}
                className="rounded-xl bg-red-500/20 border border-red-500/30 px-5 py-2.5 text-xs font-bold text-red-300 hover:bg-red-500/30 disabled:opacity-50"
              >
                Supprimer la publicité
              </button>
            </div>
            </div>
            {user?.token && <AdminAudioAdsSection token={user.token} />}
          </section>
        )}

        {activeTab === 'allomusic' && user?.token && <AdminAlloMusicTab token={user.token} />}
        {activeTab === 'playlists' && user?.token && <AdminPlaylistsTab token={user.token} />}
        {activeTab === 'genres' && user?.token && (
          <AdminGenresTab token={user.token} onGenresChanged={() => void loadAdminData()} />
        )}
        {activeTab === 'partners' && user?.token && <AdminPartnersTab token={user.token} />}
        {activeTab === 'suggestions' && user?.token && <AdminSuggestionsTab token={user.token} />}
        {activeTab === 'currency' && user?.token && <AdminCurrencyTab token={user.token} />}

        {/* Onglet Notifications Push */}
        {activeTab === 'notifications' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white">
                  Envoyer une notification Push (Web &amp; App Mobile)
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Diffusez une annonce ou déclenchez le bilan hebdomadaire Artistes &amp; Labels.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!user?.token) return;
                  try {
                    const res = await apiFetch<{ sentCount: number }>(
                      '/api/v1/platform/admin/weekly-digest',
                      { method: 'POST', token: user.token }
                    );
                    setPushStatusMsg(
                      `Bilan hebdomadaire envoyé à ${res.sentCount} compte(s) Artiste/Label !`
                    );
                  } catch (err: any) {
                    setPushStatusMsg(err.message || 'Erreur envoi bilan');
                  }
                }}
                className="rounded-xl bg-amber-500/20 border border-amber-500/40 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/30"
              >
                Envoyer bilan hebdomadaire
              </button>
            </div>

            {pushStatusMsg && (
              <div className="rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/10 p-3 text-xs text-[#00D05B] font-semibold">
                {pushStatusMsg}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!user?.token) return;
                setSendingPush(true);
                setPushStatusMsg(null);
                try {
                  const res = await apiFetch<{ sentCount: number }>(
                    '/api/v1/admin/notifications/broadcast',
                    {
                      method: 'POST',
                      token: user.token,
                      body: JSON.stringify({
                        title: pushTitle,
                        message: pushMessage,
                        targetRole: pushRole,
                      }),
                    }
                  );
                  setPushStatusMsg(
                    `Notification envoyée avec succès à ${res.sentCount} utilisateur(s) !`
                  );
                  setPushTitle('');
                  setPushMessage('');
                } catch (err: any) {
                  setError(err.message);
                } finally {
                  setSendingPush(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Public cible</label>
                <select
                  value={pushRole}
                  onChange={(e) => setPushRole(e.target.value as any)}
                  className="w-full rounded-xl bg-zinc-900 border border-white/15 py-2.5 px-3 text-xs text-white"
                >
                  <option value="ALL">Tous les utilisateurs (Mélomanes, Artistes, Labels)</option>
                  <option value="AUDITOR">Mélomanes uniquement</option>
                  <option value="ARTIST">Artistes uniquement</option>
                  <option value="LABEL">Labels uniquement</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Titre</label>
                <input
                  type="text"
                  required
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  placeholder="Ex: Nouvelle sortie exclusive sur CashPlay !"
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Message</label>
                <textarea
                  rows={3}
                  required
                  value={pushMessage}
                  onChange={(e) => setPushMessage(e.target.value)}
                  placeholder="Rédigez votre message..."
                  className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={sendingPush}
                className="rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
              >
                {sendingPush ? 'Envoi en cours...' : 'Envoyer la notification Push'}
              </button>
            </form>
          </section>
        )}

        {/* Onglet Récompenses (Top 5 par période) */}
        {activeTab === 'rewards' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white">
                  Classements Récompenses — Top 5 par période
                </h3>
                <p className="text-xs text-gray-400">
                  Sélectionnez la période pour identifier et primer les utilisateurs les plus méritants.
                </p>
              </div>
              <div className="flex gap-2">
                {[
                  { days: 30 as const, label: '30 derniers jours' },
                  { days: 90 as const, label: '3 derniers mois' },
                  { days: 365 as const, label: '12 derniers mois' },
                ].map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setRewardsPeriod(opt.days)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      rewardsPeriod === opt.days
                        ? 'bg-[#008A3B] text-white'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {!rewardsData ? (
              <p className="text-xs text-gray-400">Chargement des classements...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: '🎧 Artistes les plus écoutés',
                    items: rewardsData.topListenedArtists || [],
                    renderVal: (it: any) => `${it.count} écoutes`,
                  },
                  {
                    title: '💿 Artistes les plus vendeurs',
                    items: rewardsData.topSellingArtists || [],
                    renderVal: (it: any) => `${it.count} ventes (${(it.amountXOF || 0).toLocaleString('fr-FR')} F CFA)`,
                  },
                  {
                    title: '🏢 Labels les plus rentables',
                    items: rewardsData.topProfitableLabels || [],
                    renderVal: (it: any) => `${(it.amountXOF || 0).toLocaleString('fr-FR')} F CFA`,
                  },
                  {
                    title: '⚡ Fans les plus engagés (Boosts)',
                    items: rewardsData.topEngagedFans || [],
                    renderVal: (it: any) => `${it.points} Boosts`,
                  },
                  {
                    title: '🛒 Meilleurs Vrais Fans',
                    items: rewardsData.topTrueFans || [],
                    renderVal: (it: any) => `${it.count} achats`,
                  },
                  {
                    title: '👑 Meilleurs Fans VIP',
                    items: rewardsData.topVipFans || [],
                    renderVal: (it: any) => `${it.count} achats VIP (${(it.amountXOF || 0).toLocaleString('fr-FR')} F CFA)`,
                  },
                  {
                    title: '🤝 Meilleurs Parrains (Affiliation)',
                    items: rewardsData.topReferrers || [],
                    renderVal: (it: any) => `${it.count} inscrits`,
                  },
                ].map((cat) => (
                  <div
                    key={cat.title}
                    className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2.5"
                  >
                    <h4 className="text-xs font-black text-white">{cat.title}</h4>
                    {cat.items.length === 0 ? (
                      <p className="text-[11px] text-gray-500">Aucune donnée sur cette période.</p>
                    ) : (
                      <ol className="space-y-1.5 text-xs">
                        {cat.items.map((item: any, idx: number) => (
                          <li
                            key={item.id || idx}
                            className="flex items-center justify-between gap-2 rounded-lg bg-black/30 px-2.5 py-1.5"
                          >
                            <span className="truncate text-gray-200 font-semibold">
                              #{idx + 1} {item.name}
                            </span>
                            <span className="text-[11px] font-bold text-[#00D05B] whitespace-nowrap">
                              {cat.renderVal(item)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Onglet 5 : Journal d'Audit */}
        {activeTab === 'audit' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <History className="h-5 w-5 text-[#008A3B]" />
              <h3 className="text-base font-black text-white">Journal d'Audit & Traçabilité Admin</h3>
            </div>
            <div className="space-y-2.5">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-gray-400">Aucune action enregistrée pour le moment.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#008A3B]">{log.action}</span>{' '}
                      <span className="text-gray-300">• {log.targetType}</span>
                      {log.details && <span className="text-gray-400"> ({log.details})</span>}
                    </div>
                    <span className="text-[11px] text-gray-500">
                      {new Date(log.createdAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>

      <DistributionExportModal
        release={selectedExportRelease}
        onClose={() => setSelectedExportRelease(null)}
      />

      {/* Modal Admin : Créer un Artiste ou Label gratuitement (paiement externe) */}
      {creatorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user?.token) return;
              try {
                await apiFetch('/api/v1/admin/creators', {
                  method: 'POST',
                  token: user.token,
                  body: JSON.stringify({
                    role: creatorRole,
                    fullName: creatorFullName,
                    stageOrLabelName: creatorStageName,
                    identifier: creatorIdentifier,
                    password: creatorPassword,
                    activateSubscription: true,
                  }),
                });
                setCreatorModalOpen(false);
                setCreatorFullName('');
                setCreatorStageName('');
                setCreatorIdentifier('');
                await loadAdminData();
              } catch (err: any) {
                setError(err.message);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-3"
          >
            <h3 className="text-lg font-black text-white">Créer Artiste / Label (Gratuit)</h3>
            <select
              value={creatorRole}
              onChange={(e) => setCreatorRole(e.target.value as any)}
              className="w-full rounded-xl bg-zinc-900 border border-white/15 py-2.5 px-3 text-xs text-white"
            >
              <option value="ARTIST">Artiste</option>
              <option value="LABEL">Label (licence activée)</option>
            </select>
            <input
              type="text"
              required
              value={creatorFullName}
              onChange={(e) => setCreatorFullName(e.target.value)}
              placeholder="Nom complet"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <input
              type="text"
              required
              value={creatorStageName}
              onChange={(e) => setCreatorStageName(e.target.value)}
              placeholder={creatorRole === 'LABEL' ? 'Nom du Label' : "Nom d'artiste / scène"}
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <input
              type="text"
              required
              value={creatorIdentifier}
              onChange={(e) => setCreatorIdentifier(e.target.value)}
              placeholder="Email ou Téléphone"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <input
              type="text"
              required
              value={creatorPassword}
              onChange={(e) => setCreatorPassword(e.target.value)}
              placeholder="Mot de passe initial"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreatorModalOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#008A3B] py-2 text-xs font-bold text-white"
              >
                Créer le compte
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Admin : Publier une œuvre gratuitement (paiement externe) */}
      {adminPublishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user?.token) return;
              try {
                await apiFetch('/api/v1/admin/releases', {
                  method: 'POST',
                  token: user.token,
                  body: JSON.stringify({
                    artistId: pubArtistId || undefined,
                    title: pubTitle,
                    type: pubType,
                    genre: pubGenre,
                    coverUrl: pubCoverUrl,
                    isGlobalDistribution: pubGlobal,
                    paymentMode: pubPaymentMode,
                    tracks: [
                      {
                        title: pubTitle,
                        priceXOF: Number(pubPrice) || 500,
                        audioUrl: pubAudioUrl,
                      },
                    ],
                  }),
                });
                setAdminPublishOpen(false);
                setPubTitle('');
                await loadAdminData();
              } catch (err: any) {
                setError(err.message);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-3"
          >
            <h3 className="text-lg font-black text-white">
              Publier une œuvre (Paiement externe)
            </h3>
            <select
              required
              value={pubArtistId}
              onChange={(e) => setPubArtistId(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-white/15 py-2.5 px-3 text-xs text-white"
            >
              <option value="">-- Choisir l&apos;artiste --</option>
              {usersList
                .filter((u) => u.artistProfile)
                .map((u) => (
                  <option key={u.artistProfile.id} value={u.artistProfile.id}>
                    {u.artistProfile.stageName} ({u.fullName})
                  </option>
                ))}
            </select>
            <input
              type="text"
              required
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              placeholder="Titre du morceau / projet"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={pubType}
                onChange={(e) => setPubType(e.target.value as any)}
                className="rounded-xl bg-zinc-900 border border-white/15 py-2 px-3 text-xs text-white"
              >
                <option value="SINGLE">SINGLE</option>
                <option value="EP">EP</option>
                <option value="ALBUM">ALBUM</option>
              </select>
              <select
                value={pubGenre}
                onChange={(e) => setPubGenre(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-white/15 py-2 px-3 text-xs text-white"
              >
                {platformGenres.length === 0 ? (
                  <option value={pubGenre || 'Afrobeats'}>{pubGenre || 'Afrobeats'}</option>
                ) : (
                  platformGenres.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <input
              type="number"
              min={100}
              value={pubPrice}
              onChange={(e) => setPubPrice(e.target.value)}
              placeholder="Prix de vente (FCFA)"
              className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
            />
            <div>
              <label className="text-[11px] font-semibold text-gray-300 block mb-1">
                Pochette (PNG / JPEG)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setPubCoverUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                }}
                className="mb-1.5 block w-full text-[11px] text-gray-300 file:mr-2 file:rounded-lg file:border-0 file:bg-[#008A3B] file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-white"
              />
              <input
                type="url"
                value={pubCoverUrl}
                onChange={(e) => setPubCoverUrl(e.target.value)}
                placeholder="Ou URL Pochette"
                className="w-full rounded-xl bg-white/10 py-2 px-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-gray-300 block mb-1">
                Fichier Audio (MP3 / WAV)
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/10 border border-white/15 py-2 px-3 text-xs text-white hover:bg-white/15">
                <span className="truncate">
                  {uploadingAdminAudio
                    ? 'Upload audio en cours...'
                    : pubAudioUrl && !pubAudioUrl.includes('soundhelix')
                    ? 'Fichier audio MP3 / WAV prêt ✓'
                    : 'Choisir un fichier MP3 / WAV'}
                </span>
                <input
                  type="file"
                  accept=".mp3,.wav,audio/mpeg,audio/wav"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || !user?.token) return;
                    setUploadingAdminAudio(true);
                    try {
                      const uploaded = await uploadAudioFile(user.token, file);
                      setPubAudioUrl(uploaded.url);
                    } catch (err: any) {
                      setError(err.message);
                    } finally {
                      setUploadingAdminAudio(false);
                    }
                  }}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-300">
              <input
                type="checkbox"
                checked={pubGlobal}
                onChange={(e) => setPubGlobal(e.target.checked)}
              />
              <span>Inclure Distribution Intégrale (+150 plateformes)</span>
            </label>
            <div>
              <label className="text-[11px] font-semibold text-gray-300 block mb-1">
                Mode de paiement (Comptabilité Admin)
              </label>
              <select
                value={pubPaymentMode}
                onChange={(e) => setPubPaymentMode(e.target.value as any)}
                className="w-full rounded-xl bg-zinc-900 border border-white/15 py-2 px-3 text-xs text-white"
              >
                <option value="COMPTANT">Comptant (Réglé immédiatement)</option>
                <option value="DIFFERE">Différé (À régler — bouton Réglé requis)</option>
                <option value="OFFERT">Offert (Gratuit / 0 F CFA)</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdminPublishOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-amber-500 py-2 text-xs font-bold text-black"
              >
                Publier ({pubPaymentMode})
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Admin : Aperçu Profil, Bio & Carte BBDA/BURIDA */}
      {previewUserProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                Profil de {previewUserProfile.artistProfile?.stageName || previewUserProfile.labelProfile?.labelName || previewUserProfile.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewUserProfile(null)}
                className="text-xs font-bold text-gray-400 hover:text-white"
              >
                Fermer ✕
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-[#008A3B] bg-zinc-800 flex items-center justify-center font-black text-white">
                {previewUserProfile.artistProfile?.photoProUrl || previewUserProfile.avatarUrl ? (
                  <img
                    src={previewUserProfile.artistProfile?.photoProUrl || previewUserProfile.avatarUrl}
                    alt={previewUserProfile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (previewUserProfile.fullName || 'U').slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-white">{previewUserProfile.fullName}</p>
                <p className="text-gray-400">{previewUserProfile.email || previewUserProfile.phone}</p>
                <p className="text-[11px] text-[#00D05B] font-semibold">{previewUserProfile.role}</p>
              </div>
            </div>

            {previewUserProfile.artistProfile && (
              <>
                <div>
                  <p className="text-xs font-bold text-gray-300 mb-1">Biographie</p>
                  <p className="text-xs text-gray-400 bg-black/40 rounded-xl p-3 border border-white/10">
                    {previewUserProfile.artistProfile.bio || 'Aucune biographie renseignée.'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-300 mb-1.5">
                    Carte BBDA / BURIDA soumise
                  </p>
                  {previewUserProfile.artistProfile.cardPhotoUrl ? (
                    <div className="overflow-hidden rounded-xl border border-[#008A3B]/40 bg-black">
                      <img
                        src={previewUserProfile.artistProfile.cardPhotoUrl}
                        alt="Carte BBDA/BURIDA"
                        className="max-h-64 w-full object-contain"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-amber-300 bg-amber-500/10 rounded-xl p-3 border border-amber-500/30">
                      Aucune carte BBDA/BURIDA soumise pour le moment.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {createAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#141618] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-black text-white">Créer un nouvel Administrateur</h3>
              <button
                type="button"
                onClick={() => setCreateAdminModalOpen(false)}
                className="text-xs text-gray-400 hover:text-white"
              >
                Fermer
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreatingAdmin(true);
                setError(null);
                try {
                  await apiFetch('/api/v1/admin/admins', {
                    method: 'POST',
                    token: user.token,
                    body: JSON.stringify(newAdminForm),
                  });
                  setNewAdminForm({ fullName: '', email: '', phone: '', password: '' });
                  setCreateAdminModalOpen(false);
                  setSuccessMsg('Nouvel administrateur créé. Vous pouvez maintenant vous connecter avec sur /console-portal.');
                  await loadAdminData();
                } catch (err: any) {
                  setError(err.message || 'Erreur lors de la création de l’administrateur.');
                } finally {
                  setCreatingAdmin(false);
                }
              }}
              className="space-y-4"
              autoComplete="off"
            >
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Nom complet</label>
                <input
                  type="text"
                  required
                  value={newAdminForm.fullName}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, fullName: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] px-3.5 py-2.5 text-xs text-white focus:border-[#008A3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Email</label>
                <input
                  type="email"
                  value={newAdminForm.email}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, email: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] px-3.5 py-2.5 text-xs text-white focus:border-[#008A3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Numéro WhatsApp</label>
                <input
                  type="text"
                  value={newAdminForm.phone}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] px-3.5 py-2.5 text-xs text-white focus:border-[#008A3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Mot de passe (8 caractères min.)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminForm.password}
                  onChange={(e) => setNewAdminForm({ ...newAdminForm, password: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#0c0d0e] px-3.5 py-2.5 text-xs text-white focus:border-[#008A3B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creatingAdmin}
                className="w-full rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
              >
                {creatingAdmin ? 'Création...' : 'Créer le compte Admin'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
