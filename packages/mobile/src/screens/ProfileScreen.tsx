import React from 'react';
import { AuditorSpace } from './spaces/AuditorSpace';
import { ArtistSpace } from './spaces/ArtistSpace';
import { LabelSpace } from './spaces/LabelSpace';
import type { UserAuthData } from './AuthScreen';

interface ProfileScreenProps {
  onNavigateToLibrary: () => void;
  onLogout?: () => void;
  initialRole?: 'auditor' | 'artist' | 'label' | 'admin';
  user?: UserAuthData | null;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onNavigateToLibrary,
  onLogout,
  initialRole,
  user,
}) => {
  const effectiveUser: UserAuthData = user || {
    id: 'guest',
    name: 'Utilisateur CashPlay',
    identifier: '',
    role: initialRole || 'auditor',
    token: '',
  };

  if (effectiveUser.role === 'artist') {
    return <ArtistSpace user={effectiveUser} onLogout={onLogout} />;
  }

  if (effectiveUser.role === 'label') {
    return <LabelSpace user={effectiveUser} onLogout={onLogout} />;
  }

  return (
    <AuditorSpace
      user={effectiveUser}
      onNavigateToLibrary={onNavigateToLibrary}
      onLogout={onLogout}
    />
  );
};
