'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, ShieldCheck, Music, Building2, Users } from 'lucide-react';

export default function CguPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-16">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au catalogue</span>
        </Link>

        <section className="rounded-2xl border border-[#008A3B]/30 bg-gradient-to-r from-[#006B2E]/25 via-zinc-900 to-zinc-950 p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#00D05B]" />
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Conditions Générales d&apos;Utilisation (CGU)
            </h1>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-gray-300 leading-relaxed">
            Dernière mise à jour : Décembre 2026 • Édité par <strong>Jodala Industry</strong> (jodalaindustry@gmail.com • +226 56196345).
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#00D05B] font-bold text-sm">
            <Users className="h-4 w-4" />
            <h2>1. Pour les Utilisateurs &amp; Mélomanes</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-gray-300 leading-relaxed list-disc pl-5">
            <li>
              L&apos;écoute en aperçu gratuit est limitée à des extraits de 30 secondes. L&apos;achat d&apos;un titre, EP ou Album débloque l&apos;écoute intégrale et le téléchargement protégé hors-ligne dans votre bibliothèque.
            </li>
            <li>
              Les œuvres achetées sont strictement réservées à un usage personnel et non commercial. Toute redistribution illicite ou extraction audio est interdite.
            </li>
            <li>
              Dans l&apos;espace communautaire « Les CashPlayers », les propos haineux, le harcèlement, la publication de numéros de téléphone personnels et les spams sont interdits et modérés.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Music className="h-4 w-4" />
            <h2>2. Pour les Artistes Créateurs</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-gray-300 leading-relaxed list-disc pl-5">
            <li>
              L&apos;artiste garantit détenir 100% des droits sur les œuvres, instrumentales et visuels mis en ligne sur CashPlay Music.
            </li>
            <li>
              Répartition des revenus : <strong>80%</strong> pour l&apos;artiste (ou selon le contrat Label) <strong>hors frais de transaction des moyens de paiement</strong>, <strong>20%</strong> couvrent la commission plateforme. Les revenus générés par l&apos;achat des playlists reviennent à part égale aux artistes propriétaires des œuvres composant la playlist, après déduction de la commission de la plateforme, également hors frais de transaction des moyens de paiement.
            </li>
            <li>
              Les demandes de retrait Mobile Money (Orange Money, Moov Money, Wave) sont disponibles à partir de <strong>2 000 F CFA</strong>.
            </li>
            <li>
              L&apos;option facultative <strong>Distribution Intégrale (+150 plateformes)</strong> est facturée selon la grille en vigueur (Single +5 000 F CFA, EP +10 000 F CFA, Album +15 000 F CFA) et nécessite un délai minimum de 14 jours ouvrables.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
            <Building2 className="h-4 w-4" />
            <h2>3. Pour les Labels &amp; Maisons de Production</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-gray-300 leading-relaxed list-disc pl-5">
            <li>
              L&apos;accès à l&apos;espace Label est soumis à la licence annuelle de <strong>15 000 F CFA / an</strong>, incluant la publication illimitée sur CashPlay Music sans frais unitaires.
            </li>
            <li>
              Le Label atteste disposer des mandats contractuels signés avec chaque artiste rattaché à son catalogue et respecte le partage défini.
            </li>
            <li>
              La distribution globale optionnelle (+150 plateformes) est facturée 5 000 F CFA (Single), 10 000 F CFA (EP) ou 15 000 F CFA (Album).
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-amber-500/30 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Music className="h-4 w-4" />
            <h2>4. Offre de Distribution Allo Music (sonnerie d’appel téléphones mobiles)</h2>
          </div>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            Distribuez en même temps votre musique auprès du service allomusic des téléphones mobiles. Soumettez votre musique et recevez vos codes de souscription allomusic en 24h.{' '}
            <strong>NB :</strong> Il faut être un artiste CashPlay vérifié (avoir soumis une carte de membre BBDA/BURIDA valide) pour bénéficier de cette offre. Tarif : 10 000 F CFA par chanson. Pour tout besoin d’information supplémentaire, consultez les{' '}
            <Link
              href="/allomusic-cgu"
              className="font-bold text-[#00D05B] underline decoration-[#00D05B] hover:text-white transition"
            >
              conditions d’adhésion au service allomusic
            </Link>{' '}
            ou contactez notre service d’assistance.
          </p>
        </section>
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
