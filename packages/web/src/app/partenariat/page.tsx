'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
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
          <span>Retour au catalogue</span>
        </Link>

        {/* En-tête Partenariat */}
        <section className="keep-dark rounded-3xl border border-[#008A3B]/30 bg-gradient-to-br from-[#006B2E]/35 via-zinc-900 to-black p-8 sm:p-12 shadow-2xl">
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            Monétisez votre musique directement avec <span className="text-[#008A3B]">CashPlay Music</span>
          </h1>
          <p className="mt-4 max-w-3xl text-sm sm:text-base text-white font-semibold leading-relaxed">
            Publiez votre chanson/album/EP sur CashPlay Music avant sa sortie, mobilisez vos fans, et faites un maximum de profits avec votre musique. Vivez enfin de votre art ! Ensuite nous faisons en sorte que votre single/EP/Album soit disponible sur toutes les plateformes de streaming après la sortie officielle.
          </p>
          <p className="mt-3 max-w-2xl text-xs sm:text-sm text-gray-300 leading-relaxed">
            La plateforme conçue pour l’industrie musicale africaine : vendez vos Singles, EPs et Albums en direct par Mobile Money (Orange Money, Moov Money, Wave) et cartes bancaires, avec des statistiques en temps réel et une protection hors-ligne chiffrée.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="rounded-full bg-[#008A3B] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
            >
              Devenir Artiste ou Label partenaire
            </button>
            <a
              href="https://wa.me/22656196345?text=Bonjour%20CashPlay%20Music%20-%20Demande%20de%20partenariat"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white/10 border border-white/15 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
            >
              Contacter l’équipe Partenariat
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
                <h2 className="text-xl font-black text-white">Offre Artiste Indépendant</h2>
                <p className="text-xs text-amber-300 font-semibold">
                  80% pour l’artiste (ou selon le contrat Label) hors frais de transaction des moyens de paiement, 20% commission plateforme. Les revenus générés par l’achat des playlists reviennent à part égale aux artistes propriétaires des œuvres composant la playlist, après déduction de la commission de la plateforme (hors frais de transaction des moyens de paiement).
                </p>
              </div>
            </div>
            <ul className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Mise en ligne directe de vos Singles, EPs et Albums avec pochette.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Suivi détaillé des vues, écoutes et paiements reçus sur chaque titre.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Badge « Artiste vérifié » après validation de votre carte d’artiste (BBDA/BURIDA).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Retrait Mobile Money dès 2 000 FCFA sur votre numéro.</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#008A3B]/40 bg-zinc-900/80 p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008A3B]/20 text-[#00D05B]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">Offre Label & Maison de Production</h2>
                <p className="text-xs text-[#00D05B] font-semibold">Licence annuelle 15 000 FCFA / an</p>
              </div>
            </div>
            <ul className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Gestion centralisée de tout votre Catalogue d’artistes et de leurs parts contractuelles.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Publication multi-pistes d’Albums/EPs avec attribution par artiste et featurings.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Tableau de bord consolidé (vues, ventes, écoutes, revenus et retraits).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Protection anti-piratage grâce au coffre-fort chiffré `.cpm` sur Android.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Encart Distribution Globale (+150 plateformes) */}
        <section className="keep-dark mt-8 rounded-2xl border border-[#008A3B]/40 bg-gradient-to-r from-[#006B2E]/25 via-zinc-900 to-zinc-950 p-7">
          <h2 className="text-lg sm:text-xl font-black text-white">
            Offre de distribution globale (+150 plateformes musicales)
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-gray-200 leading-relaxed">
            Vous pouvez décider qu&apos;à la fin de la prévente CashPlay Music se charge de rendre disponible votre musique sur les autres plateformes de streaming célèbres comme Spotify, Deezer, iTunes, YouTube Music et plus de 140 autres. Recevez des notifications périodiques par mail du nombre de streams que vous avez faits sur ces plateformes et effectuez des demandes de retrait quand le seuil de retrait de vos royalties stream internationales est atteint.
          </p>
          <p className="mt-3 text-xs sm:text-sm font-bold text-[#00D05B]">
            Avec CashPlay Music optez pour une distribution musicale qui monétise votre musique avant, pendant et après sa sortie.
          </p>
        </section>

        {/* Encart Distribution Allo Music */}
        <section className="keep-dark mt-6 rounded-2xl border border-amber-500/40 bg-zinc-900/85 p-7">
          <h2 className="text-lg sm:text-xl font-black text-white">
            Offre de Distribution allomusic (sonnerie d’appel téléphones mobiles)
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-gray-200 leading-relaxed">
            Distribuez en même temps votre musique auprès du service allomusic des téléphones mobiles. Soumettez votre musique et recevez vos codes de souscription allomusic en 24h.{' '}
            <strong className="text-amber-300">
              NB: Il faut être un artiste cashplay vérifié (avoir soumis une carte de membre BBDA/BURIDA valide) pour bénéficier de cette offre.
            </strong>{' '}
            Pour tout besoin d’information supplémentaire, consultez les{' '}
            <Link
              href="/allomusic-cgu"
              className="font-bold text-[#00D05B] underline decoration-[#00D05B] hover:text-white transition"
            >
              conditions d’adhésion au service allomusic
            </Link>{' '}
            ou contactez notre service d’assistance.
          </p>
        </section>

        {/* Piliers de confiance */}
        <section className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <Smartphone className="h-6 w-6 text-[#008A3B] mb-2" />
            <h3 className="text-sm font-bold text-white">Paiements locaux & internationaux</h3>
            <p className="mt-1 text-xs text-gray-400">
              Orange Money, Moov Money, Wave et cartes bancaires intégrés sans friction.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <TrendingUp className="h-6 w-6 text-amber-400 mb-2" />
            <h3 className="text-sm font-bold text-white">Analytique en temps réel</h3>
            <p className="mt-1 text-xs text-gray-400">
              Mesurez précisément les vues visiteurs, les écoutes et les ventes de chaque projet.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
            <ShieldCheck className="h-6 w-6 text-blue-400 mb-2" />
            <h3 className="text-sm font-bold text-white">Contrôle & Sécurité</h3>
            <p className="mt-1 text-xs text-gray-400">
              Vérification d’identité artistique (BBDA/BURIDA) et lecture hors-ligne chiffrée.
            </p>
          </div>
        </section>
        {/* Section ILS NOUS FONT CONFIANCE (avant la bannière publicité) */}
        {partners.length > 0 && (
          <section className="mt-12 rounded-2xl border border-white/10 bg-zinc-900/70 p-6 sm:p-8">
            <h2 className="text-center text-lg sm:text-xl font-black uppercase tracking-wider text-white mb-6">
              ILS NOUS FONT CONFIANCE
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
