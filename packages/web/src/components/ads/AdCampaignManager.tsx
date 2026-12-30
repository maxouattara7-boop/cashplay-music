'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Megaphone, RefreshCw, Eye, Calendar, CheckCircle2, Clock, XCircle, Loader2, X } from 'lucide-react';
import { apiFetch, getApiBaseUrl } from '../../lib/api';
import { PurchaseModal, PurchaseTarget } from '../payments/PurchaseModal';

interface AdCampaign {
  id: string;
  imageUrl: string;
  targetUrl?: string | null;
  daysCount: number;
  amountXOF: number;
  startDate?: string | null;
  endDate?: string | null;
  isPaid: boolean;
  isApproved: boolean;
  status: string;
  viewCount: number;
  campaignState: string;
  createdAt: string;
}

interface AdCampaignManagerProps {
  token: string;
  externalOpen?: boolean;
  onExternalClose?: () => void;
  availableTracks?: Array<{ id: string; title: string; releaseStatus?: string }>;
}

export const AdCampaignManager: React.FC<AdCampaignManagerProps> = ({
  token,
  externalOpen,
  onExternalClose,
  availableTracks = [],
}) => {
  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [audioAds, setAudioAds] = useState<any[]>([]);
  const [selectedAudioTrackId, setSelectedAudioTrackId] = useState('');
  const [audioWeeks, setAudioWeeks] = useState('1');
  const [creatingAudioAd, setCreatingAudioAd] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [relaunchTarget, setRelaunchTarget] = useState<AdCampaign | null>(null);

  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [daysCount, setDaysCount] = useState('1');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [purchaseTarget, setPurchaseTarget] = useState<PurchaseTarget | null>(null);

  const loadCampaigns = useCallback(async () => {
    if (!token) return;
    try {
      const [res, audioRes] = await Promise.all([
        apiFetch<{ campaigns: AdCampaign[] }>('/api/v1/ads/my-campaigns', { token }),
        apiFetch<{ audioAds: any[] }>('/api/v1/ads/audio/my', { token }).catch(() => ({
          audioAds: [],
        })),
      ]);
      setCampaigns(res.campaigns || []);
      setAudioAds(audioRes.audioAds || []);
    } catch {
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleCreateAudioAd = async () => {
    if (!selectedAudioTrackId) {
      alert('Sélectionnez une chanson déjà distribuée sur la plateforme.');
      return;
    }
    setCreatingAudioAd(true);
    try {
      const res = await apiFetch<{ audioAd: any }>('/api/v1/ads/audio/campaigns', {
        method: 'POST',
        token,
        body: JSON.stringify({
          trackId: selectedAudioTrackId,
          weeksCount: Math.max(1, Number(audioWeeks) || 1),
        }),
      });
      await loadCampaigns();
      if (res.audioAd) {
        setPurchaseTarget({
          id: res.audioAd.id,
          title: `Pub Audio : ${res.audioAd.title} (${res.audioAd.weeksCount} sem.)`,
          artistName: 'Sponsoring Audio CashPlay',
          coverUrl: '/cashplay-logo.jpg',
          priceXOF: res.audioAd.amountXOF,
          targetType: 'AUDIO_AD',
        });
      }
    } catch (err: any) {
      alert(err.message || 'Impossible de créer la publicité audio.');
    } finally {
      setCreatingAudioAd(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  useEffect(() => {
    if (externalOpen) {
      setRelaunchTarget(null);
      setError(null);
      setModalOpen(true);
    }
  }, [externalOpen]);

  const closeModal = () => {
    setModalOpen(false);
    setRelaunchTarget(null);
    setError(null);
    onExternalClose?.();
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${getApiBaseUrl()}/api/v1/uploads/cover`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur d'upload de l'image");
      setImageUrl(data.url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const parsedDays = Math.max(1, Number.parseInt(daysCount, 10) || 1);
  const totalCostXOF = parsedDays * 10000;

  const handleCreateOrRelaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!relaunchTarget && !imageUrl.trim()) {
      setError('Veuillez téléverser une image publicitaire (JPEG ou PNG).');
      return;
    }

    setSubmitting(true);
    try {
      let created: AdCampaign;
      if (relaunchTarget) {
        const res = await apiFetch<{ campaign: AdCampaign }>(
          `/api/v1/ads/campaigns/${relaunchTarget.id}/relaunch`,
          {
            method: 'POST',
            token,
            body: JSON.stringify({ daysCount: parsedDays, startDate }),
          }
        );
        created = res.campaign;
      } else {
        const res = await apiFetch<{ campaign: AdCampaign }>('/api/v1/ads/campaigns', {
          method: 'POST',
          token,
          body: JSON.stringify({
            imageUrl: imageUrl.trim(),
            targetUrl: targetUrl.trim() || undefined,
            daysCount: parsedDays,
            startDate,
          }),
        });
        created = res.campaign;
      }

      closeModal();
      setPurchaseTarget({
        id: created.id,
        title: `Publicité (${created.daysCount} jour${created.daysCount > 1 ? 's' : ''})`,
        artistName: `Début : ${new Date(startDate).toLocaleDateString('fr-FR')}`,
        coverUrl: created.imageUrl,
        priceXOF: created.amountXOF,
        targetType: 'AD_CAMPAIGN',
      });
      await loadCampaigns();
    } catch (err: any) {
      setError(err.message || 'Impossible de créer la campagne.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-amber-400" />
            <span>Suivi des publicités</span>
          </h3>
          <p className="text-xs text-gray-400">
            10 000 F CFA / jour — Diffusez votre visuel dans l&apos;espace publicitaire officiel CashPlay.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRelaunchTarget(null);
            setError(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400 transition"
        >
          <Megaphone className="h-3.5 w-3.5" />
          <span>Payer une publicité</span>
        </button>
      </div>

      {loading ? (
        <div className="py-6 text-center text-xs text-gray-400">Chargement des campagnes...</div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-white/5 bg-white/5 p-6 text-center text-xs text-gray-400">
          Aucune publicité soumise pour le moment. Cliquez sur « Payer une publicité » pour lancer une campagne.
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((ad) => (
            <div
              key={ad.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={ad.imageUrl}
                  alt="Aperçu publicité"
                  className="h-14 w-24 rounded-lg object-cover border border-white/10 bg-zinc-900 flex-shrink-0"
                />
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">
                      {ad.amountXOF.toLocaleString('fr-FR')} F CFA ({ad.daysCount} j)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ad.isApproved
                          ? 'bg-[#008A3B]/20 text-[#00D05B]'
                          : ad.status === 'REJECTED'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {ad.isApproved ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : ad.status === 'REJECTED' ? (
                        <XCircle className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {ad.isApproved
                        ? 'Validée'
                        : ad.status === 'REJECTED'
                          ? 'Refusée'
                          : 'Non validée'}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-gray-200">
                      {ad.campaignState}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {ad.startDate
                        ? new Date(ad.startDate).toLocaleDateString('fr-FR')
                        : new Date(ad.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                    <span className="flex items-center gap-1 text-blue-300 font-semibold">
                      <Eye className="h-3 w-3" />
                      {ad.viewCount} vue(s)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!ad.isPaid && (
                  <button
                    type="button"
                    onClick={() =>
                      setPurchaseTarget({
                        id: ad.id,
                        title: `Publicité (${ad.daysCount} jour${ad.daysCount > 1 ? 's' : ''})`,
                        artistName: 'Campagne CashPlay',
                        coverUrl: ad.imageUrl,
                        priceXOF: ad.amountXOF,
                        targetType: 'AD_CAMPAIGN',
                      })
                    }
                    className="rounded-lg bg-[#008A3B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition"
                  >
                    Payer maintenant
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRelaunchTarget(ad);
                    setDaysCount(String(ad.daysCount || 1));
                    setStartDate(new Date().toISOString().slice(0, 10));
                    setError(null);
                    setModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Relancer</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sous-section Pub Audio (5 000 F CFA / semaine) */}
      <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-black text-white">
              Publicité Audio Lecteur (5 000 F CFA / semaine)
            </h4>
            <p className="text-[11px] text-gray-400">
              Mettez en avant l’extrait 30s d’un de vos titres déjà distribués dans la boucle publicitaire du lecteur.
            </p>
          </div>
        </div>

        {(() => {
          const approvedTracks = availableTracks.filter(
            (t) => !t.releaseStatus || t.releaseStatus === 'APPROVED'
          );
          return (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/40 border border-white/10 p-3">
              <select
                value={selectedAudioTrackId}
                onChange={(e) => setSelectedAudioTrackId(e.target.value)}
                className="flex-1 min-w-[180px] rounded-lg bg-zinc-900 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="">Choisir un titre distribué...</option>
                {approvedTracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={audioWeeks}
                onChange={(e) => setAudioWeeks(e.target.value)}
                className="w-24 rounded-lg bg-zinc-900 border border-white/10 px-2.5 py-2 text-xs text-white"
                placeholder="Sem."
                title="Nombre de semaines"
              />
              <button
                type="button"
                disabled={creatingAudioAd || !selectedAudioTrackId}
                onClick={handleCreateAudioAd}
                className="rounded-lg bg-[#008A3B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#006B2E] disabled:opacity-50"
              >
                {creatingAudioAd
                  ? 'Préparation...'
                  : `Sponsoriser (${((Math.max(1, Number(audioWeeks) || 1)) * 5000).toLocaleString('fr-FR')} F)`}
              </button>
            </div>
          );
        })()}

        {audioAds.length > 0 && (
          <div className="space-y-2">
            {audioAds.map((aa) => (
              <div
                key={aa.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs"
              >
                <div>
                  <strong className="text-white">{aa.title}</strong>
                  <span className="text-gray-400 ml-2">
                    {aa.weeksCount} sem. ({aa.amountXOF.toLocaleString('fr-FR')} F)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#00D05B] font-bold">
                    {aa.listenCount ?? 0} écoute(s) générée(s)
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-gray-200">
                    {aa.status}
                  </span>
                  {!aa.isPaid && (
                    <button
                      type="button"
                      onClick={() =>
                        setPurchaseTarget({
                          id: aa.id,
                          title: `Pub Audio : ${aa.title}`,
                          artistName: 'Sponsoring Audio CashPlay',
                          coverUrl: '/cashplay-logo.jpg',
                          priceXOF: aa.amountXOF,
                          targetType: 'AUDIO_AD',
                        })
                      }
                      className="rounded bg-[#008A3B] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      Payer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <button
              type="button"
              onClick={closeModal}
              className="absolute right-4 top-4 text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-black text-white">
              {relaunchTarget ? 'Relancer la publicité' : 'Payer une publicité'}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Tarif officiel : <strong className="text-amber-300">10 000 F CFA / jour</strong>
            </p>

            {error && (
              <div className="mt-3 rounded-lg bg-red-500/10 border border-red-500/30 p-2.5 text-xs text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateOrRelaunch} className="mt-4 space-y-4">
              {!relaunchTarget ? (
                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Image publicitaire (JPEG ou PNG)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImageUpload(f);
                    }}
                    className="w-full text-xs text-gray-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#008A3B] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                  />
                  {uploadingImage && (
                    <p className="mt-1 text-[11px] text-amber-300">Envoi de l&apos;image en cours...</p>
                  )}
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Aperçu"
                      className="mt-2 h-24 w-full rounded-xl object-cover border border-white/10"
                    />
                  )}
                  <input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="Lien de redirection au clic (optionnel)"
                    className="mt-2 w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>
              ) : (
                <img
                  src={relaunchTarget.imageUrl}
                  alt="Aperçu"
                  className="h-24 w-full rounded-xl object-cover border border-white/10"
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Date de début
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">
                    Nombre de jours
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={daysCount}
                    onChange={(e) => setDaysCount(e.target.value)}
                    className="w-full rounded-xl bg-white/10 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#008A3B]/40 bg-[#008A3B]/10 p-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-200">Total à payer :</span>
                <span className="text-base font-black text-[#00D05B]">
                  {totalCostXOF.toLocaleString('fr-FR')} F CFA
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingImage}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#008A3B] py-3 text-xs font-bold text-white hover:bg-[#006B2E] transition disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Préparation SasPay...</span>
                  </>
                ) : (
                  <span>Valider et Payer {totalCostXOF.toLocaleString('fr-FR')} F CFA</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <PurchaseModal
        target={purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        onSuccess={() => {
          void loadCampaigns();
        }}
      />
    </section>
  );
};
