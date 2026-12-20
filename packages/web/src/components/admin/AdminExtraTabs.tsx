'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ListMusic, Lightbulb, Coins, Eye, EyeOff, Star, Trash2, Plus, Loader2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useCurrency } from '../../context/CurrencyContext';

export const AdminPlaylistsTab: React.FC<{ token: string }> = ({ token }) => {
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [allTracks, setAllTracks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [coverUrl, setCoverUrl] = useState('/cashplay-logo.jpg');
  const [priceXOF, setPriceXOF] = useState('5000');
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
            Playlists auto par genre + Playlists spéciales CashPlay (max 5 000 F CFA / 7 jours).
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
                    priceXOF: Math.min(5000, Math.max(100, Number(priceXOF) || 5000)),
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
                max={5000}
                value={priceXOF}
                onChange={(e) => setPriceXOF(e.target.value)}
                placeholder="Prix (max 5000 F)"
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
