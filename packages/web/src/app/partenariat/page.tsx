'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiFetch } from '../../lib/api';
import {
  ArrowLeft,
  Music,
  Building2,
  ShieldCheck,
  TrendingUp,
  Smartphone,
  CheckCircle,
} from 'lucide-react';

export default function PartenariatPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [partners, setPartners] = useState<Array<{ id: string; name: string; logoUrl: string; websiteUrl?: string | null }>>([]);

  useEffect(() => {
    apiFetch<{ partners: any[] }>('/api/v1/platform/partners', { token: null })
      .then((res) => setPartners(res.partners || []))
      .catch(() => setPartners([]));
  }, []);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('Retour au catalogue', 'Back to catalog')}</span>
        </Link>

        {/* En-tête Partenariat */}
        <section className="keep-dark rounded-3xl border border-[#008A3B]/30 bg-gradient-to-br from-[#006B2E]/35 via-zinc-900 to-black p-8 sm:p-12 shadow-2xl">
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {t('Monétisez votre musique directement avec', 'Monetize your music directly with')} <span className="text-[#008A3B]">CashPlay Music</span>
          </h1>
          <p className="mt-4 max-w-3xl text-sm sm:text-base text-white font-semibold leading-relaxed">
            {t(
              'Publiez votre chanson/album/EP sur CashPlay Music avant sa sortie, mobilisez vos fans, et faites un maximum de profits avec votre musique. Vivez enfin de votre art ! Ensuite nous faisons en sorte que votre single/EP/Album soit disponible sur toutes les plateformes de streaming après la sortie officielle.',
              'Release your song/album/EP on CashPlay Music ahead of its drop, rally your fans, and maximize your music earnings. Make a living from your art! We then distribute your single/EP/Album across all major streaming platforms after the official release.'
            )}
          </p>
          <p className="mt-3 max-w-2xl text-xs sm:text-sm text-gray-300 leading-relaxed">
            {t(
              'La plateforme conçue pour l’industrie musicale africaine : vendez vos Singles, EPs et Albums en direct par Mobile Money (Orange Money, Moov Money, Wave) et cartes bancaires, avec des statistiques en temps réel et une protection hors-ligne chiffrée.',
              'Built for the African music industry: sell your Singles, EPs, and Albums directly via Mobile Money (Orange Money, Moov Money, Wave) and bank cards, with real-time analytics and encrypted offline protection.'
            )}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="rounded-full bg-[#008A3B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
            >
              {t('Devenir Artiste ou Label partenaire', 'Become a Partner Artist or Label')}
            </button>
            <a
              href="https://wa.me/22656196345?text=Bonjour%20CashPlay%20Music%20-%20Demande%20de%20partenariat"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white/10 border border-white/15 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              {t('Contacter l’équipe Partenariat', 'Contact Partnership Team')}
            </a>
          </div>
        </section>

        {/* Offres Artistes vs Labels */}
        <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-amber-500/30 bg-zinc-900/80 p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                <Music className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">{t('Offre Artiste Indépendant', 'Independent Artist Plan')}</h2>
                <p className="text-xs text-amber-300 font-semibold">
                  {t(
                    '80% pour l’artiste (ou selon le contrat Label) hors frais de transaction des moyens de paiement, 20% commission plateforme. Les revenus générés par l’achat des playlists reviennent à part égale aux artistes propriétaires des œuvres composant la playlist, après déduction de la commission de la plateforme (hors frais de transaction des moyens de paiement).',
                    '80% for the artist (or per Label contract) excluding payment gateway fees, 20% platform fee. Playlist revenue is split equally among the artists whose tracks are featured in the playlist, after platform fee deduction (excluding gateway fees).'
                  )}
                </p>
              </div>
            </div>
            <ul className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Mise en ligne directe de vos Singles, EPs et Albums avec pochette.', 'Direct upload of your Singles, EPs, and Albums with cover art.')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Suivi détaillé des vues, écoutes et paiements reçus sur chaque titre.', 'Detailed tracking of views, plays, and payments per track.')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Badge « Artiste vérifié » après validation de votre carte d’artiste (BBDA/BURIDA).', '“Verified Artist” badge after validating your artist card (BBDA/BURIDA).')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Retrait Mobile Money dès 2 000 FCFA sur votre numéro.', 'Mobile Money withdrawal starting at 2,000 FCFA.')}</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#008A3B]/40 bg-zinc-900/80 p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008A3B]/20 text-[#00D05B]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">{t('Offre Label & Maison de Production', 'Label & Production House Plan')}</h2>
                <p className="text-xs text-[#00D05B] font-semibold">{t('Licence annuelle 15 000 FCFA / an', 'Annual license 15,000 FCFA / year')}</p>
              </div>
            </div>
            <ul className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Gestion centralisée de tout votre Catalogue d’artistes et de leurs parts contractuelles.', 'Centralized management of your artist roster and revenue splits.')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Publication multi-pistes d’Albums/EPs avec attribution par artiste et featurings.', 'Multi-track Album/EP publishing with per-artist and featuring credits.')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Tableau de bord consolidé (vues, ventes, écoutes, revenus et retraits).', 'Consolidated dashboard (views, sales, plays, revenue, and payouts).')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>{t('Protection anti-piratage grâce au coffre-fort chiffré `.cpm` sur Android.', 'Anti-piracy protection via encrypted `.cpm` vault on Android.')}</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Encart Distribution Globale (+150 plateformes) */}
        <section className="keep-dark mt-8 rounded-2xl border border-[#008A3B]/40 bg-gradient-to-r from-[#006B2E]/25 via-zinc-900 to-zinc-950 p-7">
          <h2 className="text-lg sm:text-xl font-black text-white">
            {t('Offre de distribution globale (+150 plateformes musicales)', 'Global Distribution Offer (+150 music platforms)')}
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-gray-200 leading-relaxed">
            {t(
              "Vous pouvez décider qu'à la fin de la prévente CashPlay Music se charge de rendre disponible votre musique sur les autres plateformes de streaming célèbres comme Spotify, Deezer, iTunes, YouTube Music et plus de 140 autres. Recevez des notifications périodiques par mail du nombre de streams que vous avez faits sur ces plateformes et effectuez des demandes de retrait quand le seuil de retrait de vos royalties stream internationales est atteint.",
              'After your presale ends, CashPlay Music can distribute your music to Spotify, Deezer, iTunes, YouTube Music, and 140+ streaming platforms. Receive periodic email updates on your global streams and request payouts once your international streaming royalty threshold is met.'
            )}
          </p>
          <p className="mt-3 text-xs sm:text-sm font-bold text-[#00D05B]">
            {t(
              'Avec CashPlay Music optez pour une distribution musicale qui monétise votre musique avant, pendant et après sa sortie.',
              'With CashPlay Music, choose music distribution that monetizes your art before, during, and after release.'
            )}
          </p>
        </section>

        {/* Encart Distribution Allo Music */}
        <section className="keep-dark mt-6 rounded-2xl border border-amber-500/40 bg-zinc-900/85 p-7">
          <h2 className="text-lg sm:text-xl font-black text-white">
            {t('Offre de Distribution allomusic (sonnerie d’appel téléphones mobiles)', 'AlloMusic Distribution Offer (mobile ringback tones)')}
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-gray-200 leading-relaxed">
            {t(
              'Distribuez en même temps votre musique auprès du service allomusic des téléphones mobiles. Soumettez votre musique et recevez vos codes de souscription allomusic en 24h.',
              'Distribute your music to mobile carrier AlloMusic ringback tone services at the same time. Submit your track and get your AlloMusic subscription codes within 24 hours.'
            )}{' '}
            <strong className="text-amber-300">
              {t(
                'NB: Il faut être un artiste cashplay vérifié (avoir soumis une carte de membre BBDA/BURIDA valide) pour bénéficier de cette offre.',
                'Note: You must be a verified CashPlay artist (valid BBDA/BURIDA member card submitted) to use this offer.'
              )}
            </strong>{' '}
            {t('Pour tout besoin d’information supplémentaire, consultez les', 'For more information, read the')}{' '}
            <Link
              href="/allomusic-cgu"
              className="font-bold text-[#00D05B] underline decoration-[#00D05B] hover:text-white transition"
            >
              {t('conditions d’adhésion au service allomusic', 'AlloMusic service terms')}
            </Link>{' '}
            {t('ou contactez notre service d’assistance.', 'or contact our support team.')}
          </p>
        </section>

        {/* Piliers de confiance */}
        <section className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <Smartphone className="h-6 w-6 text-[#008A3B] mb-2" />
            <h3 className="text-sm font-bold text-white">{t('Paiements locaux & internationaux', 'Local & international payments')}</h3>
            <p className="mt-1 text-xs text-gray-400">
              {t('Orange Money, Moov Money, Wave et cartes bancaires intégrés sans friction.', 'Orange Money, Moov Money, Wave, and bank cards seamlessly integrated.')}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <TrendingUp className="h-6 w-6 text-amber-400 mb-2" />
            <h3 className="text-sm font-bold text-white">{t('Analytique en temps réel', 'Real-time analytics')}</h3>
            <p className="mt-1 text-xs text-gray-400">
              {t('Mesurez précisément les vues visiteurs, les écoutes et les ventes de chaque projet.', 'Accurately track visitor views, plays, and sales for every release.')}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <ShieldCheck className="h-6 w-6 text-blue-400 mb-2" />
            <h3 className="text-sm font-bold text-white">{t('Contrôle & Sécurité', 'Control & Security')}</h3>
            <p className="mt-1 text-xs text-gray-400">
              {t('Vérification d’identité artistique (BBDA/BURIDA) et lecture hors-ligne chiffrée.', 'Artist identity verification (BBDA/BURIDA) and encrypted offline playback.')}
            </p>
          </div>
        </section>
        {/* Section ILS NOUS FONT CONFIANCE (avant la bannière publicité) */}
        {partners.length > 0 && (
          <section className="mt-12 rounded-2xl border border-white/10 bg-zinc-900/70 p-6 sm:p-8">
            <h2 className="text-center text-lg sm:text-xl font-black uppercase tracking-wider text-white mb-6">
              {t('ILS NOUS FONT CONFIANCE', 'THEY TRUST US')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 items-center">
              {partners.map((p) => (
                <a
                  key={p.id}
                  href={p.websiteUrl || '#'}
                  target={p.websiteUrl ? '_blank' : undefined}
                  rel="noreferrer"
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/10 bg-black/40 p-3 hover:border-[#008A3B]/50 transition"
                >
                  <img
                    src={p.logoUrl}
                    alt={p.name}
                    className="h-12 w-full object-contain"
                  />
                  <span className="text-[11px] font-bold text-gray-300 truncate max-w-full">
                    {p.name}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultTab="register" />
    </div>
  );
}
