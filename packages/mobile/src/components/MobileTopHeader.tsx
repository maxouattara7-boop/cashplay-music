import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { useMobileTheme } from '../context/ThemeContext';
import { mobileApi } from '../services/api.service';
import type { UserAuthData } from '../screens/AuthScreen';

export type MobileTab =
  | 'home'
  | 'library'
  | 'profile'
  | 'cashplayers'
  | 'partenariat'
  | 'melomane-profile';

interface MobileTopHeaderProps {
  user: UserAuthData;
  activeTab: MobileTab;
  showSearch?: boolean;
  onToggleSearch?: () => void;
  onOpenDrawer: () => void;
  onNavigate: (tab: MobileTab) => void;
  onLogout: () => void;
}

export const MobileTopHeader: React.FC<MobileTopHeaderProps> = ({
  user,
  activeTab,
  showSearch = false,
  onToggleSearch,
  onOpenDrawer,
  onNavigate,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { theme, toggleTheme } = useMobileTheme();

  useEffect(() => {
    if (!user?.token) return;
    const fetchNotifs = () => {
      mobileApi
        .getNotifications(user.token)
        .then((res) => {
          setNotifications(res.notifications || []);
          setUnreadCount(res.unreadCount || 0);
        })
        .catch(() => null);
    };
    fetchNotifs();
    const timer = setInterval(fetchNotifs, 30000);
    return () => clearInterval(timer);
  }, [user?.token]);

  const userInitial = (
    user.name?.trim()?.[0] ||
    user.identifier?.trim()?.[0] ||
    'C'
  ).toUpperCase();

  const hasDedicatedSpace = user.role === 'artist' || user.role === 'label';

  return (
    <>
      <View style={styles.topHeader}>
        <View style={styles.leftGroup}>
          <TouchableOpacity
            style={styles.headerLogoButton}
            onPress={onOpenDrawer}
            activeOpacity={0.8}
            accessibilityLabel="Ouvrir le menu CashPlay"
          >
            <View style={styles.logoImageWrapper}>
              <Image
                source={require('../../assets/cashplay-logo.jpg')}
                style={styles.headerLogoImage}
              />
            </View>
          </TouchableOpacity>

          {activeTab !== 'home' && (
            <TouchableOpacity
              style={styles.catalogChip}
              onPress={() => onNavigate('home')}
              activeOpacity={0.75}
            >
              <Text style={styles.catalogChipText}>Catalogue</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.rightGroup}>
          {hasDedicatedSpace && (
            <TouchableOpacity
              style={[
                styles.mySpaceBtn,
                activeTab === 'profile' && styles.mySpaceBtnActive,
              ]}
              onPress={() => onNavigate('profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.mySpaceText}>Mon espace</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.circleBtn}
            onPress={toggleTheme}
            activeOpacity={0.75}
            accessibilityLabel="Changer de thème"
          >
            <Text style={styles.circleIcon}>{theme === 'dark' ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>

          {activeTab === 'home' && onToggleSearch && (
            <TouchableOpacity
              style={[styles.circleBtn, showSearch && styles.circleBtnActive]}
              onPress={onToggleSearch}
              activeOpacity={0.75}
              accessibilityLabel="Rechercher"
            >
              <Text style={styles.circleIcon}>🔍</Text>
            </TouchableOpacity>
          )}

          {/* Cloche Notifications */}
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => setNotifOpen(true)}
            activeOpacity={0.75}
            accessibilityLabel="Notifications"
          >
            <Text style={styles.circleIcon}>🔔</Text>
            {unreadCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  backgroundColor: '#EF4444',
                  borderRadius: 9,
                  minWidth: 16,
                  height: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 3,
                }}
              >
                <Text style={{ color: '#FFF', fontSize: 9, fontWeight: '900' }}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Bouton circulaire affichant uniquement l'initiale */}
          <TouchableOpacity
            style={styles.initialBtn}
            onPress={() => setMenuOpen(true)}
            activeOpacity={0.8}
            accessibilityLabel="Menu utilisateur"
          >
            <Text style={styles.initialText}>{userInitial}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Modale Notifications */}
      <Modal
        visible={notifOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNotifOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setNotifOpen(false)}>
          <View
            style={[
              styles.dropdownMenu,
              { width: 320, maxHeight: 420, padding: 14, alignSelf: 'center', marginTop: 72 },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
                paddingBottom: 8,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255,255,255,0.1)',
              }}
            >
              <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900' }}>Notifications</Text>
              {unreadCount > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                    setUnreadCount(0);
                    void mobileApi.markAllNotificationsRead(user.token).catch(() => null);
                  }}
                >
                  <Text style={{ color: '#4ADE80', fontSize: 11, fontWeight: '700' }}>
                    Tout marquer lu
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {notifications.length === 0 ? (
                <Text style={{ color: '#9CA3AF', fontSize: 12, textAlign: 'center', paddingVertical: 20 }}>
                  Aucune notification pour le moment.
                </Text>
              ) : (
                notifications.map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    onPress={() => {
                      if (!n.isRead) {
                        setNotifications((prev) =>
                          prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                        );
                        setUnreadCount((c) => Math.max(0, c - 1));
                        void mobileApi.markNotificationRead(user.token, n.id).catch(() => null);
                      }
                    }}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      marginBottom: 8,
                      backgroundColor: n.isRead ? 'rgba(255,255,255,0.04)' : 'rgba(0,138,59,0.15)',
                      borderWidth: 1,
                      borderColor: n.isRead ? 'rgba(255,255,255,0.06)' : 'rgba(0,138,59,0.45)',
                    }}
                  >
                    <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>{n.title}</Text>
                    <Text style={{ color: '#D4D4D8', fontSize: 11, marginTop: 3 }}>{n.message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Menu déroulant du bouton initiale : Mes Sons + Se déconnecter */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <View style={styles.dropdownMenu}>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setMenuOpen(false);
                onNavigate('library');
              }}
            >
              <Text style={styles.dropdownItemIcon}>🎵</Text>
              <Text style={styles.dropdownItemText}>Mes Sons</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setMenuOpen(false);
                onNavigate('melomane-profile');
              }}
            >
              <Text style={styles.dropdownItemIcon}>⚡</Text>
              <Text style={styles.dropdownItemText}>Mon Profil / Boosts</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setMenuOpen(false);
                onNavigate('cashplayers');
              }}
            >
              <Text style={styles.dropdownItemIcon}>💬</Text>
              <Text style={styles.dropdownItemText}>Les CashPlayers</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setMenuOpen(false);
                onLogout();
              }}
            >
              <Text style={styles.dropdownItemIcon}>🚪</Text>
              <Text style={styles.dropdownLogoutText}>Se déconnecter</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0c0d0e',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogoButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.4)',
    overflow: 'hidden',
  },
  logoImageWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: 9,
    overflow: 'hidden',
  },
  headerLogoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  catalogChip: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
  },
  catalogChipText: {
    color: '#E4E4E7',
    fontSize: 12,
    fontWeight: '700',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mySpaceBtn: {
    backgroundColor: CashPlayColors.primary,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
  },
  mySpaceBtnActive: {
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  mySpaceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: {
    borderColor: CashPlayColors.primary,
  },
  circleIcon: {
    fontSize: 15,
  },
  initialBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CashPlayColors.primary,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'flex-end',
    paddingTop: 62,
    paddingRight: 14,
  },
  dropdownMenu: {
    width: 190,
    backgroundColor: '#121316',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  dropdownItemIcon: {
    fontSize: 15,
  },
  dropdownItemText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  dropdownLogoutText: {
    color: '#F87171',
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#27272A',
    marginHorizontal: 10,
  },
});
