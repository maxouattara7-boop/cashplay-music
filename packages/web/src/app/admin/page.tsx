'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { DistributionExportModal } from '../../components/admin/DistributionExportModal';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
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

type AdminTab = 'releases' | 'payouts' | 'orders' | 'users' | 'audit';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('releases');
  const [selectedExportRelease, setSelectedExportRelease] = useState<any | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [releaseFilter, setReleaseFilter] = useState<'ALL' | 'PENDING_REVIEW' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'>('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'AUDITOR' | 'ARTIST' | 'LABEL' | 'ADMIN'>('ALL');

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

  const loadAdminData = useCallback(async () => {
    if (!user?.token || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, releasesRes, payoutsRes, ordersRes, usersRes, auditRes] = await Promise.all([
        apiFetch<any>('/api/v1/admin/stats', { token: user.token }),
        apiFetch<{ releases: any[] }>('/api/v1/admin/releases', { token: user.token }),
        apiFetch<{ payouts: any[] }>('/api/v1/admin/payouts', { token: user.token }),
        apiFetch<{ orders: any[] }>('/api/v1/admin/orders', { token: user.token }).catch(() => ({ orders: [] })),
        apiFetch<{ users: any[] }>('/api/v1/admin/users', { token: user.token }).catch(() => ({ users: [] })),
        apiFetch<{ logs: any[] }>('/api/v1/admin/audit-logs', { token: user.token }).catch(() => ({ logs: [] })),
      ]);
      setStats({
        totalSalesXOF: statsRes.totalSalesXOF || 0,
        platformCommissionXOF: statsRes.platformCommissionXOF || 0,
        creatorRoyaltiesXOF: statsRes.creatorRoyaltiesXOF || 0,
        totalUsers: statsRes.totalUsers || 0,
        totalArtists: statsRes.totalArtists || 0,
        totalLabels: statsRes.totalLabels || 0,
      });
      setReleases(releasesRes.releases || []);
      setPayoutsList(payoutsRes.payouts || []);
      setOrdersList(ordersRes.orders || []);
      setUsersList(usersRes.users || []);
      setAuditLogs(auditRes.logs || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données admin');
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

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

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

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

        {(!user || user.role !== 'ADMIN') && (
          <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <p className="text-xs text-yellow-200">
              Connectez-vous avec un compte <strong>Administrateur</strong> pour coordonner et modérer la plateforme en direct.
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="rounded-lg bg-[#008A3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition"
            >
              Connexion Admin
            </button>
          </div>
        )}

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
              <span className="font-bold">Marge CashPlay (20%)</span>
              <TrendingUp className="h-4 w-4 text-[#008A3B]" />
            </div>
            <div className="mt-2 text-2xl font-black text-[#008A3B]">
              {stats.platformCommissionXOF.toLocaleString('fr-FR')} F CFA
            </div>
            <span className="text-[10px] text-gray-400 mt-1 block">Commission nette plateforme</span>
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

        {/* Onglets Tour de Contrôle */}
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-white/5 p-1.5 mb-6">
          {[
            { id: 'releases', label: 'Modération & Distribution' },
            { id: 'payouts', label: 'Retraits Mobile Money' },
            { id: 'orders', label: 'Transactions SasPay' },
            { id: 'users', label: 'Utilisateurs & Labels' },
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
                      return (
                        <tr key={rel.id} className="hover:bg-white/5 transition">
                          <td className="p-3.5">
                            <div className="font-bold text-white text-sm">{rel.title}</div>
                            <div className="text-xs text-[#008A3B] mb-2">
                              {rel.artist?.stageName || rel.label?.labelName || 'Artiste CashPlay'} • {rel.genre}
                            </div>
                            {previewUrl && (
                              <audio controls preload="none" className="h-7 w-52">
                                <source src={previewUrl} type="audio/mpeg" />
                              </audio>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold text-gray-200">{rel.type}</div>
                            <div className="font-mono text-[11px] text-gray-400">
                              {rel.distributionFeeXOF} F ({rel.isDistributionPaid ? 'Payé' : 'Impayé'})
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
                                <select
                                  value={rel.dspStatus || 'PENDING_DELIVERY'}
                                  onChange={(e) => handleDspChange(rel.id, e.target.value)}
                                  className="rounded-lg bg-zinc-900 border border-white/15 px-2 py-1 text-[11px] text-white"
                                >
                                  <option value="PENDING_DELIVERY">En attente DSP</option>
                                  <option value="IN_PROGRESS">Ingestion (14j)</option>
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
                              <span className="text-[11px] text-gray-500">Exclusif CashPlay</span>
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
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-2">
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
