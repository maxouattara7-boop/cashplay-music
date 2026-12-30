'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Music, User, LogOut, ShieldAlert, Download, Zap, MessageCircle, Bell, ChevronDown, Smartphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getAndroidApkDownloadUrl, apiFetch } from '../../lib/api';
import { IosInstallGuideModal } from './IosInstallGuideModal';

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
  const { lang, setLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [localSearch, setLocalSearch] = useState(searchQuery ?? '');
  const menuRef = useRef<HTMLDivElement | null>(null);
  const appMenuRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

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
      if (appMenuRef.current && !appMenuRef.current.contains(event.target as Node)) {
        setAppMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user?.token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const fetchNotifs = () => {
      apiFetch<{ notifications: any[]; unreadCount: number }>('/api/v1/notifications', {
        token: user.token,
      })
        .then((res) => {
          setNotifications(res.notifications || []);
          setUnreadCount(res.unreadCount || 0);
        })
        .catch(() => null);
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, [user?.token]);

  const markNotifRead = async (id: string) => {
    if (!user?.token) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await apiFetch(`/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
      token: user.token,
    }).catch(() => null);
  };

  const markAllNotifsRead = async () => {
    if (!user?.token) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await apiFetch('/api/v1/notifications/read-all', {
      method: 'PATCH',
      token: user.token,
    }).catch(() => null);
  };

  const userInitial = (
    user?.fullName?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    'C'
  ).toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Logo & Slogan */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
          <div className="relative h-9 w-9 sm:h-11 sm:w-11 flex-shrink-0 overflow-hidden rounded-xl border border-[#008A3B]/40 bg-white p-0.5 shadow-md shadow-[#008A3B]/20 transition-transform group-hover:scale-105">
            <Image
              src="/cashplay-logo.jpg"
              alt="CashPlay Music"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm sm:text-base font-black tracking-tight text-white group-hover:text-[#008A3B] transition-colors truncate">
              CashPlay <span className="text-[#008A3B]">MUSIC</span>
            </span>
            <span className="text-[10px] font-medium text-gray-400 -mt-0.5 hidden sm:inline">
              La musique prend de la valeur.
            </span>
          </div>
        </Link>

        {/* Barre de Recherche Desktop */}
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
          className="hidden md:flex flex-1 max-w-md mx-6"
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
              className="w-full rounded-full bg-white/10 py-2 pl-10 pr-4 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
            />
          </div>
        </form>

        {/* Liens & Navigation */}
        <nav className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Rechercher"
            className="flex md:hidden h-8 w-8 items-center justify-center rounded-full bg-white/10 border border-white/15 text-gray-200 hover:bg-white/20 transition"
          >
            <Search className="h-4 w-4" />
          </button>
          <Link
            href="/partenariat"
            className="hidden sm:flex items-center gap-1.5 rounded-full bg-[#008A3B]/10 px-3.5 py-1.5 text-xs font-semibold text-[#008A3B] border border-[#008A3B]/30 hover:bg-[#008A3B]/20 transition"
          >
            <span>{t('Partenariat', 'Partnership')}</span>
          </Link>

          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            title={t('Passer en anglais', 'Switch to French')}
            className="rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-black text-gray-200 border border-white/15 hover:bg-white/20 transition uppercase"
          >
            {lang}
          </button>

          <div className="relative" ref={appMenuRef}>
            <button
              type="button"
              onClick={() => setAppMenuOpen((prev) => !prev)}
              aria-label="Télécharger l'App"
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white border border-white/15 hover:bg-white/20 transition"
            >
              <Download className="h-3.5 w-3.5 text-[#008A3B]" />
              <span className="hidden lg:inline">App</span>
              <span className="lg:hidden">App</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>

            {appMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/10 bg-zinc-950 p-2 shadow-2xl z-50 space-y-1">
                <a
                  href={getAndroidApkDownloadUrl()}
                  download="CashPlay-Music.apk"
                  rel="noreferrer"
                  onClick={() => setAppMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white hover:bg-[#008A3B]/20 transition"
                >
                  <Download className="h-4 w-4 text-[#00D05B]" />
                  <div>
                    <div>Android (APK)</div>
                    <div className="text-[10px] font-normal text-gray-400">
                      Télécharger &amp; installer l&apos;application
                    </div>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setAppMenuOpen(false);
                    setIosGuideOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-white hover:bg-white/10 transition"
                >
                  <Smartphone className="h-4 w-4 text-blue-400" />
                  <div>
                    <div>iPhone / iPad</div>
                    <div className="text-[10px] font-normal text-gray-400">
                      Mode d&apos;emploi écran d&apos;accueil
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <IosInstallGuideModal isOpen={iosGuideOpen} onClose={() => setIosGuideOpen(false)} />

          {user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {user.role === 'ALLOMUSIC' && (
                <Link
                  href="/dashboard/allomusic"
                  className="rounded-lg bg-[#008A3B] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#006B2E] transition shadow-md shadow-[#008A3B]/25"
                >
                  Allo Music
                </Link>
              )}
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

              {/* Cloche Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 border border-white/15 text-gray-200 hover:bg-white/20 transition"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-white/10 bg-zinc-950 p-3 shadow-2xl z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                      <span className="text-xs font-black text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotifsRead}
                          className="text-[11px] font-semibold text-[#00D05B] hover:underline"
                        >
                          Tout marquer lu
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-gray-400">
                          Aucune notification pour le moment.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.isRead) void markNotifRead(n.id);
                              if (n.linkUrl && typeof window !== 'undefined') {
                                window.location.href = n.linkUrl;
                              }
                            }}
                            className={`w-full text-left rounded-xl p-2.5 border transition ${
                              n.isRead
                                ? 'border-white/5 bg-white/5 text-gray-400'
                                : 'border-[#008A3B]/40 bg-[#008A3B]/10 text-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold truncate">{n.title}</span>
                              {!n.isRead && (
                                <span className="h-2 w-2 rounded-full bg-[#00D05B] flex-shrink-0" />
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug opacity-90">{n.message}</p>
                            <span className="mt-1 block text-[10px] opacity-60">
                              {new Date(n.createdAt).toLocaleString('fr-FR')}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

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
                    <Link
                      href="/partenariat"
                      onClick={() => setMenuOpen(false)}
                      className="flex sm:hidden items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <ShieldAlert className="h-4 w-4 text-[#008A3B]" />
                      <span>Partenariat</span>
                    </Link>
                    {user?.role === 'ALLOMUSIC' && (
                      <Link
                        href="/dashboard/allomusic"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#00D05B] hover:bg-white/10 transition"
                      >
                        <Music className="h-4 w-4 text-[#00D05B]" />
                        <span>Espace Allo Music</span>
                      </Link>
                    )}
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

      {/* Barre de Recherche Mobile dépliable */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-white/10 px-3 py-2.5 bg-black/95">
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
            className="relative w-full"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              autoFocus
              value={onSearchChange ? (searchQuery ?? '') : localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                onSearchChange?.(e.target.value);
              }}
              placeholder="Rechercher artistes, titres, genres..."
              className="w-full rounded-full bg-white/10 py-2 pl-10 pr-4 text-xs text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#008A3B]"
            />
          </form>
        </div>
      )}
    </header>
  );
};
