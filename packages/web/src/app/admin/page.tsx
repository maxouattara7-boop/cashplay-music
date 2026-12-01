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
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'releases' | 'payouts'>('releases');
  const [selectedExportRelease, setSelectedExportRelease] = useState<any | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalSalesXOF: 0,
    platformCommissionXOF: 0,
    creatorRoyaltiesXOF: 0,
    totalUsers: 0,
    totalArtists: 0,
    totalLabels: 0,
  });
  const [releases, setReleases] = useState<any[]>([]);
  const [payoutsList, setPayoutsList] = useState<any[]>([]);

  const loadAdminData = useCallback(async () => {
    if (!user?.token || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const [statsRes, releasesRes, payoutsRes] = await Promise.all([
        apiFetch<any>('/api/v1/admin/stats', { token: user.token }),
        apiFetch<{ releases: any[] }>('/api/v1/admin/releases', { token: user.token }),
        apiFetch<{ payouts: any[] }>('/api/v1/admin/payouts', { token: user.token }),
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
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données admin');
    } finally {
      setLoading(false);
    }
  }, [user?.token, user?.role]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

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
              Supervision de la plateforme, modération du catalogue, retraits Mobile Money et exports vers les +150 DSPs.
            </p>
          </div>
        </div>

        {(!user || user.role !== 'ADMIN') && (
          <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <p className="text-xs text-yellow-200">
              Connectez-vous avec un compte <strong>Administrateur</strong> pour charger et gérer les données en direct depuis PostgreSQL.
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="rounded-xl bg-zinc-900/90 p-4 border border-white/10">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Volume des Ventes</span>
              <DollarSign className="h-4 w-4 text-[#008A3B]" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">{stats.totalSalesXOF.toLocaleString('fr-FR')} F</div>
            <span className="text-[10px] text-gray-400 mt-1 block">Ventes directes & distributions</span>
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
              <span>Reversé Artistes (80%)</span>
              <Music className="h-4 w-4 text-yellow-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {stats.creatorRoyaltiesXOF.toLocaleString('fr-FR')} F CFA
            </div>
            <span className="text-[10px] text-gray-400 mt-1 block">Droits et parts labels</span>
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

        {/* Onglets de Gestion */}
        <div className="flex rounded-xl bg-white/5 p-1 mb-6 max-w-md">
          <button
            onClick={() => setActiveTab('releases')}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'releases' ? 'bg-[#008A3B] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            Modération & Distribution
          </button>
          <button
            onClick={() => setActiveTab('payouts')}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'payouts' ? 'bg-[#008A3B] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            Retraits Mobile Money
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-8 text-xs text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#008A3B] mr-2" />
            Chargement des données en cours...
          </div>
        )}

        {/* Section 1 : Modération & Distribution Globale */}
        {activeTab === 'releases' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-black text-white">Projets Téléversés & Distribution Globale</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Validation des métadonnées, audio master et export vers les +150 plateformes de streaming légal (délai 14 jours).
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/5 text-gray-400 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Œuvre & Artiste</th>
                    <th className="p-3.5">Format</th>
                    <th className="p-3.5">Frais Réglés</th>
                    <th className="p-3.5">Options</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5 text-right">Actions Distribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {releases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">
                        Aucune sortie à afficher.
                      </td>
                    </tr>
                  ) : (
                    releases.map((rel) => (
                      <tr key={rel.id} className="hover:bg-white/5 transition">
                        <td className="p-3.5">
                          <div className="font-bold text-white text-sm">{rel.title}</div>
                          <div className="text-xs text-[#008A3B]">
                            {rel.artist?.stageName || rel.label?.labelName || 'Artiste CashPlay'} • {rel.genre}
                          </div>
                        </td>
                        <td className="p-3.5 font-semibold text-gray-300">{rel.type}</td>
                        <td className="p-3.5 font-mono text-white">{rel.distributionFeeXOF} F CFA</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap gap-1">
                            {rel.isGlobalDistribution && (
                              <span className="rounded bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-400 border border-blue-500/30">
                                +150 DSPs (+30%)
                              </span>
                            )}
                            {rel.isPreOrder && (
                              <span className="rounded bg-yellow-500/20 px-2 py-0.5 text-[10px] font-bold text-yellow-400 border border-yellow-500/30">
                                Prévente
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="rounded-full bg-green-500/20 px-2.5 py-0.5 text-[10px] font-bold text-green-400 border border-green-500/30">
                            {rel.isDistributionPaid ? 'LIVE_CASHPAY' : 'PENDING_PAYMENT'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          {rel.isGlobalDistribution ? (
                            <button
                              onClick={() => handleOpenExport(rel)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              <span>Exporter pour 150+ DSPs</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-gray-500">Exclusivité CashPlay</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Section 2 : Retraits Mobile Money */}
        {activeTab === 'payouts' && (
          <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-black text-white">Demandes de Retraits Mobile Money</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Validation des versements vers Orange Money, Moov Money et Wave (Seuil minimal vérifié : 500 F CFA).
                </p>
              </div>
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
      </main>

      {/* Modale d'Export DDEX vers les +150 DSPs */}
      <DistributionExportModal
        release={selectedExportRelease}
        onClose={() => setSelectedExportRelease(null)}
      />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
