'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, PhoneCall, ShieldCheck, CheckCircle2, FileText } from 'lucide-react';
import { Navbar } from '../../components/navigation/Navbar';
import { AuthModal } from '../../components/auth/AuthModal';
import { useAuth } from '../../context/AuthContext';

export default function AlloMusicCguPage() {
  const { user } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <Link
          href="/partenariat"
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à la page Partenariat</span>
        </Link>

        <div className="rounded-3xl border border-[#008A3B]/40 bg-zinc-900/90 p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#008A3B]/15 border border-[#008A3B]/40 px-3 py-1 text-xs font-bold text-[#00D05B]">
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Service Allo Music Burkina</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Conditions Générales de Souscription au Service Allo Music Burkina
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            Les présentes conditions régissent la distribution de vos œuvres musicales en tant que sonnerie d’appel (Ringback Tone / Allo Music) auprès des opérateurs de téléphonie mobile au Burkina Faso via CashPlay Music.
          </p>
        </div>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#00D05B] font-bold text-sm">
            <ShieldCheck className="h-4 w-4" />
            <h2>1. Éligibilité et Vérification BBDA / BURIDA</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-gray-300 list-disc pl-5 leading-relaxed">
            <li>
              L’artiste soumissionnaire (indépendant ou sous Label) doit être un <strong>artiste CashPlay vérifié</strong> ayant soumis une <strong>carte de membre BBDA ou BURIDA valide</strong> approuvée par l’administration.
            </li>
            <li>
              Le soumissionnaire garantit détenir 100% des droits d’auteur et droits voisins sur l’œuvre et autorise sa mise à disposition sur les réseaux mobiles partenaires.
            </li>
            <li>
              Pour souscrire au service Allo Music dans d’autres pays, veuillez contacter directement notre service d’assistance (+226 56196345 / overlandgroupbf@gmail.com).
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <FileText className="h-4 w-4" />
            <h2>2. Tarification et Traitement des Soumissions</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-gray-300 list-disc pl-5 leading-relaxed">
            <li>
              Le tarif de souscription à la Distribution Allo Music Burkina est fixé à <strong>10 000 F CFA par chanson</strong> (10 000 F CFA pour un Single ; pour un EP ou un Album, 10 000 F CFA multiplié par le nombre de chansons composant le projet).
            </li>
            <li>
              Une commission technique et de gestion de <strong>20%</strong> est prélevée par CashPlay Music sur ce montant.
            </li>
            <li>
              Après paiement, l’équipe de gestion Allo Music vérifie les fichiers audio et métadonnées afin de vous transmettre vos codes de souscription sous <strong>24 heures</strong> via une notification directement dans votre espace CashPlay.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
            <CheckCircle2 className="h-4 w-4" />
            <h2>3. Acceptation et Engagements</h2>
          </div>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            En cochant la case « Distribution Allo Music Burkina » lors de la publication d’une œuvre sur CashPlay Music, l’artiste ou le Label reconnaît avoir lu, compris et accepté sans réserve les présentes conditions générales de souscription au service Allo Music Burkina.
          </p>
        </section>
      </main>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
