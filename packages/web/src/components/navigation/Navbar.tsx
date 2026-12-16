'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Music, Sparkles, User, LogOut, ShieldAlert, Download, Zap, MessageCircle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getAndroidApkDownloadUrl } from '../../lib/api';

interface NavbarProps {
  onOpenAuth?: () => void;
  user?: any;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAuth,
  user,
  searchQuery,
  onSearchChange,
}) => {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery ?? '');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (searchQuery !== undefined) {
      setLocalSearch(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const userInitial = (
    user?.fullName?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    'C'
  ).toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo & Slogan */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl border border-[#008A3B]/40 bg-white p-0.5 shadow-md shadow-[#008A3B]/20 transition-transform group-hover:scale-105">
            <Image
              src="/cashplay-logo.jpg"
              alt="CashPlay Music"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-black tracking-tight text-white group-hover:text-[#008A3B] transition-colors">
              CashPlay <span className="text-[#008A3B]">MUSIC</span>
            </span>
            <span className="text-[10px] font-medium text-gray-400 -mt-0.5 hidden xs:inline">
              La musique prend de la valeur.
            </span>
          </div>
        </Link>

        {/* Barre de Recherche (fonctionnelle sur toutes les pages & écrans) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = localSearch.trim();
            if (onSearchChange) {
              onSearchChange(localSearch);
            } else if (typeof window !== 'undefined') {
              window.location.href = q ? `/?q=${encodeURIComponent(q)}` : '/';
            }
          }}
          className="flex flex-1 max-w-[190px] sm:max-w-md mx-2 sm:mx-8"
        >
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={onSearchChange ? (searchQuery ?? '') : localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              placeholder="Rechercher artistes, titres, genres..."
              className="w-full rounded-full bg-white/10 py-1.5 sm:py-2 pl-9 sm:pl-10 pr-3 sm:pr-4 text-xs sm:text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
            />
          </div>
        </form>

        {/* Liens & Navigation */}
        <nav className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Changer de thème"
            title={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 border border-white/15 text-gray-200 hover:bg-white/20 transition"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-yellow-400" /> : <Moon className="h-4 w-4 text-[#008A3B]" />}
          </button>
          <Link
            href="/partenariat"
            className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#008A3B]/10 px-3.5 py-1.5 text-xs font-semibold text-[#008A3B] border border-[#008A3B]/30 hover:bg-[#008A3B]/20 transition"
          >
            <Sparkles className="h-3.5 w-3.5 text-yellow-400" />
            <span>Partenariat</span>
          </Link>

          <a
            href={getAndroidApkDownloadUrl()}
            download="CashPlay-Music.apk"
            rel="noreferrer"
            aria-label="Télécharger l'App"
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white border border-white/15 hover:bg-white/20 transition"
          >
            <Download className="h-3.5 w-3.5 text-[#008A3B]" />
            <span className="hidden lg:inline">Télécharger l'App</span>
            <span className="lg:hidden">App</span>
          </a>

          {user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {user.role === 'ARTIST' && (
                <Link
                  href="/dashboard/artist"
                  className="rounded-lg bg-[#008A3B] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow-md shadow-[#008A3B]/25"
                >
                  Mon espace
                </Link>
              )}
              {user.role === 'LABEL' && (
                <Link
                  href="/dashboard/label"
                  className="rounded-lg bg-[#008A3B] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow-md shadow-[#008A3B]/25"
                >
                  Mon espace
                </Link>
              )}
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1 rounded-lg bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/30 transition"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </Link>
              )}

              {/* Bouton circulaire affichant uniquement l'initiale (Mes Sons + Déconnexion) */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu utilisateur"
                  aria-expanded={menuOpen}
                  className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#008A3B] text-sm font-black text-white border border-white/20 shadow-md shadow-[#008A3B]/30 hover:bg-[#006B2E] transition"
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || 'Profil'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    userInitial
                  )}
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-white/10 bg-zinc-950 p-1.5 shadow-2xl z-50">
                    <Link
                      href="/my-library"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <Music className="h-4 w-4 text-[#008A3B]" />
                      <span>Mes Sons</span>
                    </Link>
                    <Link
                      href="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <Zap className="h-4 w-4 text-yellow-400" />
                      <span>Mon Profil / Boosts</span>
                    </Link>
                    <Link
                      href="/cashplayers"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <MessageCircle className="h-4 w-4 text-[#00D05B]" />
                      <span>Les CashPlayers</span>
                    </Link>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 rounded-full bg-[#008A3B] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-[#008A3B]/30 hover:bg-[#006B2E] hover:scale-105 transition"
            >
              <User className="h-3.5 w-3.5" />
              <span>Connexion</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
