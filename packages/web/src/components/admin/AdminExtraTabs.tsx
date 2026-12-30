'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ListMusic,
  Lightbulb,
  Coins,
  Eye,
  EyeOff,
  Star,
  Trash2,
  Plus,
  Loader2,
  PhoneCall,
  Volume2,
  Tag,
  Handshake,
  PauseCircle,
  CheckCircle2,
  XCircle,
  Edit2,
} from 'lucide-react';
import { apiFetch, uploadAudioFile } from '../../lib/api';
import { useCurrency } from '../../context/CurrencyContext';

export const AdminPlaylistsTab: React.FC<{ token: string }> = ({ token }) => {
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [allTracks, setAllTracks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [coverUrl, setCoverUrl] = useState('/cashplay-logo.jpg');
  const [priceXOF, setPriceXOF] = useState('2000');
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [plRes, trRes] = await Promise.all([
        apiFetch<{ playlists: any[] }>('/api/v1/playlists/admin', { token }),
        apiFetch<{ tracks: any[] }>('/api/v1/tracks', { token: null }),
      ]);
      setPlaylists(plRes.playlists || []);
      setAllTracks(trRes.tracks || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggle = async (id: string, patch: Record<string, any>) => {
    await apiFetch(`/api/v1/playlists/admin/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(patch),
    });
    await loadData();
  };

  const handleUpdateCover = async (id: string, currentCover: string) => {
    const nextCover = window.prompt('URL ou DataURI de la nouvelle pochette :', currentCover);
    if (!nextCover) return;
    await handleToggle(id, { coverUrl: nextCover });
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <ListMusic className="h-4 w-4 text-[#00D05B]" />
            <span>Gestion des Playlists &amp; Découverte</span>
          </h3>
          <p className="text-xs text-gray-400">
            Playlists auto par genre + Playlists spéciales CashPlay (max 2 000 F CFA / 7 jours).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-[#008A3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#006B2E]"
        >
          <Plus className="h-4 w-4" />
          <span>Créer une Playlist spéciale</span>
        </button>
      </div>

      {loading ? (
        <div className="py-6 text-center text-xs text-gray-400">Chargement...</div>
      ) : playlists.length === 0 ? (
        <p className="text-xs text-gray-400">Aucune playlist pour le moment.</p>
      ) : (
        <div className="space-y-3">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={pl.coverUrl || '/cashplay-logo.jpg'}
                  alt={pl.title}
                  className="h-14 w-14 rounded-lg object-cover border border-white/10"
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>{pl.title}</span>
                    {pl.isSpecial && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-300">
                        Spéciale
                      </span>
                    )}
                    {pl.isFeatured && (
                      <span className="rounded-full bg-[#008A3B]/20 px-2 py-0.5 text-[10px] text-[#00D05B]">
                        Mise en avant
                      </span>
                    )}
                    {pl.isHidden && (
                      <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] text-red-300">
                        Cachée
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {pl.tracks?.length || 0} titre(s) • {pl.priceXOF} F CFA •{' '}
                    {pl._count?.purchases || 0} achat(s)
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleUpdateCover(pl.id, pl.coverUrl)}
                  className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
                >
                  Pochette
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggle(pl.id, { isFeatured: !pl.isFeatured })}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    pl.isFeatured
                      ? 'bg-amber-500 text-black'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  <Star className="h-3 w-3" />
                  <span>{pl.isFeatured ? 'En avant ✓' : 'Mettre en avant'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggle(pl.id, { isHidden: !pl.isHidden })}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-gray-200 hover:bg-white/20"
                >
                  {pl.isHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  <span>{pl.isHidden ? 'Afficher' : 'Cacher'}</span>
                </button>
                {pl.isSpecial && (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/v1/playlists/admin/${pl.id}`, {
                        method: 'DELETE',
                        token,
                      });
                      await loadData();
                    }}
                    className="rounded-lg bg-red-600/25 px-2.5 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-600/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await apiFetch('/api/v1/playlists/admin', {
                  method: 'POST',
                  token,
                  body: JSON.stringify({
                    title,
                    coverUrl,
                    priceXOF: Math.min(2000, Math.max(100, Number(priceXOF) || 2000)),
                    trackIds: selectedTrackIds,
                    isFeatured: true,
                  }),
                });
                setCreateOpen(false);
                setTitle('');
                setSelectedTrackIds([]);
                await loadData();
              } finally {
                setSaving(false);
              }
            }}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-6 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <h3 className="text-lg font-black text-white">Créer une Playlist spéciale CashPlay</h3>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nom de la playlist (ex: Best of Burkina 2026)"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={100}
                max={2000}
                value={priceXOF}
                onChange={(e) => setPriceXOF(e.target.value)}
                placeholder="Prix (max 2000 F)"
                className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => {
                    if (typeof r.result === 'string') setCoverUrl(r.result);
                  };
                  r.readAsDataURL(f);
                }}
                className="text-[11px] text-gray-300"
              />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-300 mb-2">
                Sélectionner les chansons ({selectedTrackIds.length} choisie(s)) :
              </p>
              <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border border-white/10 p-2 bg-black/40">
                {allTracks.map((tr) => {
                  const checked = selectedTrackIds.includes(tr.id);
                  return (
                    <label key={tr.id} className="flex items-center gap-2 text-xs text-white cursor-pointer p-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedTrackIds((prev) =>
                            e.target.checked ? [...prev, tr.id] : prev.filter((id) => id !== tr.id)
                          );
                        }}
                      />
                      <span className="truncate">
                        {tr.title} — <span className="text-gray-400">{tr.artist?.stageName}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex-1 rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-gray-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || selectedTrackIds.length === 0}
                className="flex-1 rounded-xl bg-[#008A3B] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? 'Création...' : 'Créer la Playlist'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export const AdminSuggestionsTab: React.FC<{ token: string }> = ({ token }) => {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ suggestions: any[] }>('/api/v1/suggestions', { token })
      .then((res) => setSuggestions(res.suggestions || []))
      .catch(() => setSuggestions([]))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-4">
      <h3 className="text-base font-black text-white flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-amber-400" />
        <span>Avis &amp; Suggestions des utilisateurs ({suggestions.length})</span>
      </h3>
      {loading ? (
        <div className="py-6 text-center text-xs text-gray-400">Chargement...</div>
      ) : suggestions.length === 0 ? (
        <p className="text-xs text-gray-400">Aucune suggestion reçue pour le moment.</p>
      ) : (
        <div className="space-y-3">
          {suggestions.map((s) => (
            <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white">
                  {s.user?.fullName} ({s.user?.role}) —{' '}
                  <span className="text-gray-400">{s.user?.email || s.user?.phone}</span>
                </span>
                <span className="text-[11px] text-gray-400">
                  {new Date(s.createdAt).toLocaleString('fr-FR')}
                </span>
              </div>
              <p className="text-xs text-gray-200 leading-relaxed">{s.message}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export const AdminCurrencyTab: React.FC<{ token: string }> = ({ token }) => {
  const { currency, refreshCurrency } = useCurrency();
  const [code, setCode] = useState(currency.code);
  const [symbol, setSymbol] = useState(currency.symbol);
  const [ratePerEuro, setRatePerEuro] = useState(String(currency.ratePerEuro));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setCode(currency.code);
    setSymbol(currency.symbol);
    setRatePerEuro(String(currency.ratePerEuro));
  }, [currency]);

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl space-y-4 max-w-xl">
      <div>
        <h3 className="text-base font-black text-white flex items-center gap-2">
          <Coins className="h-4 w-4 text-amber-400" />
          <span>Devise de la plateforme (indexée sur l&apos;Euro)</span>
        </h3>
        <p className="text-xs text-gray-400 mt-1">
          Par défaut : <strong>1 EUR = 655,957 FCFA (XOF)</strong>. Si une nouvelle monnaie remplace le FCFA, saisissez son code, symbole et taux par rapport à 1 Euro : toute la plateforme convertira automatiquement les montants.
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/10 p-3 text-xs text-[#00D05B] font-semibold">
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          setSavedMsg(null);
          try {
            await apiFetch('/api/v1/currency', {
              method: 'PUT',
              token,
              body: JSON.stringify({
                code,
                symbol,
                ratePerEuro: Number(ratePerEuro),
              }),
            });
            await refreshCurrency();
            setSavedMsg('Devise mise à jour avec succès sur toute la plateforme !');
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-3"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Code ISO</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="XOF"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-300 block mb-1">Symbole affiché</label>
            <input
              type="text"
              required
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="F CFA"
              className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-300 block mb-1">
            Taux de change pour 1 Euro (EUR)
          </label>
          <input
            type="number"
            step="0.001"
            min="0.001"
            required
            value={ratePerEuro}
            onChange={(e) => setRatePerEuro(e.target.value)}
            className="w-full rounded-xl bg-white/10 py-2.5 px-3 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-[#008A3B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Enregistrer la devise</span>
        </button>
      </form>
    </section>
  );
};

export const AdminAlloMusicTab: React.FC<{ token: string }> = ({ token }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<any>('/api/v1/allomusic/admin/overview', { token });
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleService = async () => {
    const next = !data?.account?.isServiceSuspended;
    await apiFetch('/api/v1/allomusic/admin/service-status', {
      method: 'PATCH',
      token,
      body: JSON.stringify({ suspended: next }),
    });
    await load();
  };

  const toggleAccount = async () => {
    const next = !data?.account?.isAccountSuspended;
    await apiFetch('/api/v1/allomusic/admin/account-status', {
      method: 'PATCH',
      token,
      body: JSON.stringify({ suspended: next }),
    });
    await load();
  };

  const handlePayout = async (id: string, status: 'PAID' | 'REJECTED') => {
    const reason =
      status === 'REJECTED' ? window.prompt('Motif du rejet (optionnel) :') || undefined : undefined;
    await apiFetch(`/api/v1/allomusic/admin/payouts/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status, rejectionReason: reason }),
    });
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-xs text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin mr-2" /> Chargement Allo Music...
      </div>
    );
  }

  const stats = data?.stats || {};
  const account = data?.account || {};
  const requests = data?.requests || [];
  const payouts = data?.payouts || [];

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#00D05B]" />
              <span>Supervision Allo Music Burkina</span>
            </h3>
            <p className="text-xs text-gray-400">
              Suivi des soumissions, solde en temps réel du compte Allo Music, retraits et suspensions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleService}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                account.isServiceSuspended
                  ? 'bg-[#008A3B] text-white'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {account.isServiceSuspended ? 'Réactiver le service Allo Music' : 'Suspendre le service Allo Music'}
            </button>
            <button
              type="button"
              onClick={toggleAccount}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                account.isAccountSuspended
                  ? 'bg-[#008A3B] text-white'
                  : 'bg-red-500/20 text-red-300 border border-red-500/40'
              }`}
            >
              {account.isAccountSuspended ? 'Réactiver le compte Allo Music' : 'Suspendre le compte Allo Music'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
            <div className="text-gray-400">Soumissions totales</div>
            <div className="text-xl font-black text-white mt-1">
              {stats.totalRequests ?? 0}{' '}
              <span className="text-[11px] font-normal text-amber-300">
                ({stats.pendingRequests ?? 0} en cours)
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
            <div className="text-gray-400">Part plateforme (20%)</div>
            <div className="text-xl font-black text-[#00D05B] mt-1">
              {(stats.platformShareXOF ?? 0).toLocaleString('fr-FR')} F
            </div>
          </div>
          <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
            <div className="text-gray-400">Solde compte Allo Music (temps réel)</div>
            <div className="text-xl font-black text-white mt-1">
              {(stats.withdrawableXOF ?? 0).toLocaleString('fr-FR')} F
            </div>
          </div>
          <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
            <div className="text-gray-400">Total retiré Allo Music</div>
            <div className="text-xl font-black text-white mt-1">
              {(stats.totalWithdrawnXOF ?? 0).toLocaleString('fr-FR')} F
            </div>
          </div>
        </div>
      </div>

      {/* Demandes de retrait Allo Music */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3">
        <h4 className="text-sm font-black text-white">Demandes de retrait du compte Allo Music</h4>
        {payouts.length === 0 ? (
          <p className="text-xs text-gray-400">Aucune demande de retrait.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {payouts.map((p: any) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 p-3"
              >
                <div>
                  <strong className="text-white">{p.amountXOF.toLocaleString('fr-FR')} F CFA</strong> —{' '}
                  {p.paymentMethod} ({p.phoneNumber})
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold">{p.status}</span>
                  {p.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handlePayout(p.id, 'PAID')}
                        className="rounded bg-[#008A3B] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Marquer Payé
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePayout(p.id, 'REJECTED')}
                        className="rounded bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300"
                      >
                        Rejeter
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Liste des soumissions */}
      <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3">
        <h4 className="text-sm font-black text-white">Soumissions Allo Music ({requests.length})</h4>
        {requests.length === 0 ? (
          <p className="text-xs text-gray-400">Aucune soumission pour le moment.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {requests.map((r: any) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 p-3"
              >
                <div>
                  <strong className="text-white">{r.releaseTitle}</strong> ({r.releaseType} • {r.tracksCount}{' '}
                  son(s)) — <span className="text-gray-400">{r.artistName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-300">
                    Total : {r.totalFeeXOF.toLocaleString('fr-FR')} F (20% = {r.platformShareXOF.toLocaleString('fr-FR')} F)
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      r.status === 'VALIDATED'
                        ? 'bg-[#008A3B]/20 text-[#00D05B]'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {r.status === 'VALIDATED' ? 'Traité' : 'En cours'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export const AdminGenresTab: React.FC<{ token: string; onGenresChanged?: () => void }> = ({
  token,
  onGenresChanged,
}) => {
  const [genres, setGenres] = useState<Array<{ id: string; name: string; tracksCount: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [newGenre, setNewGenre] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ genres: any[] }>('/api/v1/platform/genres', { token: null });
      setGenres(res.genres || []);
    } catch {
      setGenres([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGenre.trim()) return;
    setSaving(true);
    try {
      await apiFetch('/api/v1/platform/admin/genres', {
        method: 'POST',
        token,
        body: JSON.stringify({ name: newGenre.trim() }),
      });
      setNewGenre('');
      await load();
      onGenresChanged?.();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de l’ajout');
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (g: { id: string; name: string }) => {
    const next = window.prompt('Nouvelle dénomination du genre musical :', g.name);
    if (!next || !next.trim() || next.trim() === g.name) return;
    try {
      await apiFetch(`/api/v1/platform/admin/genres/${g.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ name: next.trim() }),
      });
      await load();
      onGenresChanged?.();
    } catch (err: any) {
      alert(err.message || 'Erreur lors du renommage');
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-5">
      <div>
        <h3 className="text-base font-black text-white flex items-center gap-2">
          <Tag className="h-4 w-4 text-[#00D05B]" />
          <span>Gestion des Genres Musicaux</span>
        </h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Liste des genres existants avec le nombre de chansons, ajout et renommage dynamique.
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={newGenre}
          onChange={(e) => setNewGenre(e.target.value)}
          placeholder="Ajouter un genre musical (ex: Afropop, Makossa...)"
          className="flex-1 min-w-[220px] rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#008A3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#006B2E]"
        >
          <Plus className="h-4 w-4" />
          <span>Ajouter</span>
        </button>
      </form>

      {loading ? (
        <p className="text-xs text-gray-400">Chargement...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {genres.map((g) => (
            <div
              key={g.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="font-bold text-white">{g.name}</div>
                <div className="text-[11px] text-gray-400">{g.tracksCount} chanson(s)</div>
              </div>
              <button
                type="button"
                onClick={() => handleRename(g)}
                className="rounded-lg bg-white/10 p-1.5 text-gray-300 hover:text-white hover:bg-[#008A3B]"
                title="Modifier la dénomination"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export const AdminPartnersTab: React.FC<{ token: string }> = ({ token }) => {
  const [partners, setPartners] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch<{ partners: any[] }>('/api/v1/platform/partners', { token: null }).catch(
      () => ({ partners: [] })
    );
    setPartners(res.partners || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !logoUrl.trim()) return;
    setSaving(true);
    try {
      await apiFetch('/api/v1/platform/admin/partners', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: name.trim(),
          logoUrl: logoUrl.trim(),
          websiteUrl: websiteUrl.trim() || undefined,
        }),
      });
      setName('');
      setLogoUrl('');
      setWebsiteUrl('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/v1/platform/admin/partners/${id}`, {
      method: 'DELETE',
      token,
    });
    await load();
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-5">
      <div>
        <h3 className="text-base font-black text-white flex items-center gap-2">
          <Handshake className="h-4 w-4 text-[#00D05B]" />
          <span>Partenaires — « ILS NOUS FONT CONFIANCE »</span>
        </h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Gérez les logos des marques affichés sur la page Partenariat.
        </p>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-[11px] text-gray-400 mb-1">Nom de la marque</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Orange Burkina"
            className="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-gray-400 mb-1">Logo (fichier ou URL)</label>
          <div className="flex gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="w-1/2 text-[11px] text-gray-300"
            />
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="ou URL https://..."
              className="w-1/2 rounded-xl bg-black/40 border border-white/10 px-2.5 py-2 text-xs text-white"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="Lien site (optionnel)"
            className="flex-1 rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#008A3B] px-4 py-2 text-xs font-bold text-white hover:bg-[#006B2E]"
          >
            Ajouter
          </button>
        </div>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {partners.map((p) => (
          <div
            key={p.id}
            className="relative rounded-xl border border-white/10 bg-black/40 p-3 flex flex-col items-center gap-2"
          >
            <button
              type="button"
              onClick={() => handleDelete(p.id)}
              className="absolute right-1.5 top-1.5 rounded bg-red-500/20 p-1 text-red-400 hover:bg-red-500/40"
              title="Retirer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
            <img src={p.logoUrl} alt={p.name} className="h-10 w-full object-contain" />
            <span className="text-[11px] font-bold text-gray-200 truncate max-w-full">{p.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export const AdminAudioAdsSection: React.FC<{ token: string }> = ({ token }) => {
  const [audioAds, setAudioAds] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch<{ audioAds: any[] }>('/api/v1/ads/audio/admin', { token }).catch(
      () => ({ audioAds: [] })
    );
    setAudioAds(res.audioAds || []);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUploadSpot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const up = await uploadAudioFile(token, file);
      setAudioUrl(up.url);
    } catch (err: any) {
      alert(err.message || 'Erreur upload audio');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !audioUrl.trim()) return;
    await apiFetch('/api/v1/ads/audio/admin/spot', {
      method: 'POST',
      token,
      body: JSON.stringify({ title: title.trim(), audioUrl: audioUrl.trim(), genre: genre.trim() || undefined }),
    });
    setTitle('');
    setGenre('');
    setAudioUrl('');
    await load();
  };

  const handleAction = async (id: string, action: 'SUSPEND' | 'DELETE') => {
    const confirmMsg =
      action === 'DELETE'
        ? 'Supprimer cette pub audio et rembourser le montant restant au soumissionnaire ?'
        : 'Suspendre cette pub audio et rembourser le montant restant au soumissionnaire ?';
    if (!window.confirm(confirmMsg)) return;
    const res = await apiFetch<{ refundedXOF: number }>(
      action === 'DELETE' ? `/api/v1/ads/audio/admin/${id}` : `/api/v1/ads/audio/admin/${id}/suspend`,
      { method: action === 'DELETE' ? 'DELETE' : 'PATCH', token }
    );
    if (res.refundedXOF > 0) {
      alert(`${res.refundedXOF.toLocaleString('fr-FR')} F CFA remboursés au soumissionnaire.`);
    }
    await load();
  };

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-4">
      <div>
        <h4 className="text-sm font-black text-white flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-amber-400" />
          <span>Publicités Audio (Spots Admin 60% &amp; Titres Sponsorisés 40%)</span>
        </h4>
        <p className="text-[11px] text-gray-400 mt-0.5">
          Uploadez un spot publicitaire de 30s (MP3/WAV) ou gérez les pubs audio soumises par les Artistes/Labels (5 000 F/sem. avec remboursement prorata 29,7 F/h).
        </p>
      </div>

      <form onSubmit={handleCreateSpot} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end bg-black/40 border border-white/10 rounded-xl p-3">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre du spot audio 30s"
          className="rounded-lg bg-zinc-900 border border-white/10 px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          placeholder="Genre (optionnel)"
          className="rounded-lg bg-zinc-900 border border-white/10 px-3 py-2 text-xs text-white"
        />
        <div>
          <input
            type="file"
            accept="audio/*"
            onChange={handleUploadSpot}
            className="w-full text-[11px] text-gray-300"
          />
          {uploading && <span className="text-[10px] text-amber-300">Upload en cours...</span>}
        </div>
        <button
          type="submit"
          disabled={!audioUrl || uploading}
          className="rounded-lg bg-[#008A3B] px-3 py-2 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
        >
          Ajouter Spot Admin
        </button>
      </form>

      <div className="space-y-2 text-xs">
        {audioAds.map((aa) => (
          <div
            key={aa.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 p-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <strong className="text-white">{aa.title}</strong>
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                  {aa.isAdminSpot ? 'Spot Admin' : aa.ownerUser?.fullName || 'Artiste/Label'}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    aa.isActive && aa.status === 'ACTIVE'
                      ? 'bg-[#008A3B]/20 text-[#00D05B]'
                      : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {aa.status}
                </span>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                Soumis le {new Date(aa.createdAt).toLocaleDateString('fr-FR')} •{' '}
                <strong className="text-[#00D05B]">{aa.listenCount ?? 0} écoute(s)</strong>
                {!aa.isAdminSpot && ` • Payé : ${aa.amountXOF.toLocaleString('fr-FR')} F`}
                {aa.refundedXOF > 0 && ` • Remboursé : ${aa.refundedXOF.toLocaleString('fr-FR')} F`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <audio controls src={aa.audioUrl} className="h-8 max-w-[180px]" />
              {aa.isActive && (
                <button
                  type="button"
                  onClick={() => handleAction(aa.id, 'SUSPEND')}
                  className="rounded bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300"
                >
                  Suspendre
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAction(aa.id, 'DELETE')}
                className="rounded bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300"
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
