import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CashPlayColors } from '../theme/colors';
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

  if (effectiveUser.role === 'admin') {
    return (
      <View style={styles.adminContainer}>
        <View style={styles.adminCard}>
          <Text style={styles.adminBadge}>PORTAIL ADMINISTRATEUR</Text>
          <Text style={styles.adminTitle}>{effectiveUser.name}</Text>
          <Text style={styles.adminDesc}>
            La tour de contrôle Administrateur (modération, supervision globale, retraits et journal d’audit) est accessible exclusivement depuis l’interface Web /admin.
          </Text>
          {onLogout && (
            <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
              <Text style={styles.logoutText}>Se déconnecter</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <AuditorSpace
      user={effectiveUser}
      onNavigateToLibrary={onNavigateToLibrary}
      onLogout={onLogout}
    />
  );
};

const styles = StyleSheet.create({
  adminContainer: {
    flex: 1,
    backgroundColor: CashPlayColors.background,
    justifyContent: 'center',
    padding: 20,
  },
  adminCard: {
    backgroundColor: '#1A1112',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    gap: 10,
  },
  adminBadge: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  adminTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
  },
  adminDesc: {
    color: '#D4D4D8',
    fontSize: 13,
    lineHeight: 20,
  },
  logoutBtn: {
    marginTop: 8,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: {
    color: '#F87171',
    fontSize: 14,
    fontWeight: '700',
  },
});
