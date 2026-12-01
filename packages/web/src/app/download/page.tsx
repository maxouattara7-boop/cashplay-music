'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar } from '../../components/navigation/Navbar';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowLeft,
  Download,
  Smartphone,
  ShieldCheck,
  WifiOff,
  CheckCircle2,
  Apple,
  ExternalLink,
} from 'lucide-react';

const DEFAULT_LOCAL_APK_PATH = '/downloads/cashplay-music.apk';

export default function DownloadAppPage() {
  const { user } = useAuth();
  const configuredApkUrl = (process.env.NEXT_PUBLIC_ANDROID_APK_URL || '').trim();
  const configuredIosUrl = (process.env.NEXT_PUBLIC_IOS_APP_URL || '').trim();

  const [localApkAvailable, setLocalApkAvailable] = useState(false);

  useEffect(() => {
    if (configuredApkUrl) return;
    fetch(DEFAULT_LOCAL_APK_PATH, { method: 'HEAD' })
      .then((res) => {
        if (res.ok) setLocalApkAvailable(true);
      })
      .catch(() => {
        // Aucun fichier APK local déposé dans public/downloads/
      });
  }, [configuredApkUrl]);

  const androidDownloadUrl = configuredApkUrl || (localApkAvailable ? DEFAULT_LOCAL_APK_PATH : '');

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-white pb-24">
      <Navbar user={user} />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l accueil</span>
        </Link>

        {/* Carte Hero Téléchargement */}
        <section className="relative overflow-hidden rounded-3xl border border-[#008A3B]/40 bg-gradient-to-br from-[#006B2E]/40 via-zinc-950 to-black p-8 sm:p-12 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#008A3B]/20 px-3.5 py-1 text-xs font-bold text-[#008A3B] border border-[#008A3B]/40 mb-4">
                <Smartphone className="h-3.5 w-3.5" />
                <span>Application Mobile CashPlay Music</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                Emportez la musique africaine <span className="text-[#008A3B]">partout avec vous.</span>
              </h1>
              <p className="mt-3 text-sm text-gray-300 leading-relaxed">
                Téléchargez l'application officielle CashPlay Music sur votre smartphone pour profiter de vos titres achetés en <strong>mode hors-ligne sécurisé</strong>, même sans connexion Internet.
              </p>

              {/* Boutons de téléchargement */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                {androidDownloadUrl ? (
                  <a
                    href={androidDownloadUrl}
                    download="CashPlay-Music.apk"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#008A3B] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#008A3B]/40 hover:bg-[#006B2E] hover:scale-105 transition"
                  >
                    <Download className="h-4 w-4" />
                    <span>Télécharger pour Android (.APK)</span>
                  </a>
                ) : (
                  <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 px-5 py-3 text-xs text-yellow-200 max-w-md">
                    <strong>Build Android (.APK) en préparation :</strong> une fois l'APK généré via Expo EAS (`eas build -p android --profile preview`), renseignez son lien dans <code className="font-mono text-yellow-300">NEXT_PUBLIC_ANDROID_APK_URL</code> pour activer le téléchargement direct.
                  </div>
                )}

                {configuredIosUrl && (
                  <a
                    href={configuredIosUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3.5 text-sm font-semibold text-white border border-white/20 hover:bg-white/20 transition"
                  >
                    <Apple className="h-4 w-4" />
                    <span>Version iOS (TestFlight / Store)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="relative h-44 w-44 flex-shrink-0 overflow-hidden rounded-3xl border-2 border-[#008A3B]/50 bg-white p-3 shadow-2xl shadow-[#008A3B]/30">
              <Image
                src="/cashplay-logo.jpg"
                alt="CashPlay Music App"
                fill
                className="object-contain p-2"
              />
            </div>
          </div>
        </section>

        {/* Avantages Mobile */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-10">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
            <WifiOff className="h-6 w-6 text-[#008A3B] mb-3" />
            <h2 className="text-base font-bold text-white">Écoute 100% Hors-Ligne</h2>
            <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
              Téléchargez vos sons achetés pour les écouter dans le bus, en voyage ou en zone sans réseau.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
            <ShieldCheck className="h-6 w-6 text-[#008A3B] mb-3" />
            <h2 className="text-base font-bold text-white">Coffre Chiffré Anti-Piratage</h2>
            <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
              Les fichiers audio (.cpm) sont chiffrés dans l'application afin de protéger les revenus des artistes.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5">
            <Smartphone className="h-6 w-6 text-[#008A3B] mb-3" />
            <h2 className="text-base font-bold text-white">Mobile Money Instantané</h2>
            <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
              Achetez des titres ou soutenez vos créateurs avec Orange Money, Moov Money, Wave et carte bancaire.
            </p>
          </div>
        </section>

        {/* Guide d'installation Android & iPhone */}
        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
            <h3 className="text-base font-black text-white mb-4">Comment installer l'APK sur Android ?</h3>
            <ol className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Appuyez sur <strong>« Télécharger pour Android (.APK) »</strong> et attendez la fin du téléchargement.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Ouvrez le fichier téléchargé et autorisez <strong>« Installer des applications inconnues »</strong> si Android le demande.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Connectez-vous avec votre compte CashPlay Music pour retrouver tous vos achats.</span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
            <h3 className="text-base font-black text-white mb-4">Utilisateurs iPhone (iOS)</h3>
            <ol className="space-y-3 text-xs text-gray-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Ouvrez le site CashPlay Music dans <strong>Safari</strong> sur votre iPhone.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>Appuyez sur l'icône <strong>Partager</strong> en bas de l'écran puis sur <strong>« Sur l'écran d'accueil »</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#008A3B] flex-shrink-0 mt-0.5" />
                <span>L'application s'ouvre en plein écran comme une application native, en attendant la sortie App Store.</span>
              </li>
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
