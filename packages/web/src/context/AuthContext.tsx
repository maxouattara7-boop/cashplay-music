'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';

export interface UserSession {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  avatarUrl?: string | null;
  role: 'AUDITOR' | 'ARTIST' | 'LABEL' | 'ADMIN' | 'ALLOMUSIC';
  referralCode: string;
  token: string;
}

interface AuthContextType {
  user: UserSession | null;
  login: (token: string, userData: any) => void;
  logout: () => void;
  updateAvatarUrl: (avatarUrl: string | null) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getSafeStorage = (): Storage | null => {
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
    if (storage && typeof storage.getItem === 'function') {
      return storage;
    }
  } catch {
    // Ignore storage access errors in restricted/test environments
  }
  return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);

  useEffect(() => {
    const storage = getSafeStorage();
    if (!storage) return;

    const savedToken = storage.getItem('cashplay_token');
    const savedUser = storage.getItem('cashplay_user');
    if (savedToken && savedUser) {
      try {
        setUser({ ...JSON.parse(savedUser), token: savedToken });
      } catch (e) {
        storage.removeItem('cashplay_token');
        storage.removeItem('cashplay_user');
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const visitedKey = 'cashplay_visited_session';
      if (!window.sessionStorage?.getItem(visitedKey)) {
        window.sessionStorage?.setItem(visitedKey, '1');
        apiFetch('/api/v1/stats/visit', { method: 'POST', token: null }).catch(() => null);
      }
    } catch {
      // Ignore storage/network errors
    }
  }, []);

  useEffect(() => {
    if (!user?.token) return;
    const sendHeartbeat = () => {
      apiFetch('/api/v1/stats/heartbeat', {
        method: 'POST',
        token: user.token,
        body: JSON.stringify({ platform: 'web' }),
      }).catch(() => null);
    };
    sendHeartbeat();
    const timer = setInterval(sendHeartbeat, 45000);
    return () => clearInterval(timer);
  }, [user?.token]);

  const login = (token: string, userData: any) => {
    const storage = getSafeStorage();
    storage?.setItem('cashplay_token', token);
    storage?.setItem('cashplay_user', JSON.stringify(userData));
    setUser({ ...userData, token });
  };

  const updateAvatarUrl = (avatarUrl: string | null) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, avatarUrl };
      const storage = getSafeStorage();
      storage?.setItem('cashplay_user', JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    const storage = getSafeStorage();
    storage?.removeItem('cashplay_token');
    storage?.removeItem('cashplay_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateAvatarUrl, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};
