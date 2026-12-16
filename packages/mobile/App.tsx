import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar as RNStatusBar,
  BackHandler,
  ToastAndroid,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CashPlayColors } from './src/theme/colors';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { CashPlayersScreen } from './src/screens/CashPlayersScreen';
import { PartenariatScreen } from './src/screens/PartenariatScreen';
import { MelomaneProfileScreen } from './src/screens/MelomaneProfileScreen';
import { PublicArtistScreen } from './src/screens/PublicArtistScreen';
import { TrackDetailScreen, TrackDetailData } from './src/screens/TrackDetailScreen';
import { MiniPlayer } from './src/components/MiniPlayer';
import { SideDrawer } from './src/components/SideDrawer';
import { MobileTopHeader, MobileTab } from './src/components/MobileTopHeader';
import { AuthScreen, UserAuthData } from './src/screens/AuthScreen';
import { AnimatedSplashScreen } from './src/screens/SplashScreen';
import { MobileThemeProvider, useMobileTheme } from './src/context/ThemeContext';
import { loadMobileSession, saveMobileSession, mobileApi } from './src/services/api.service';
import { UpdateModal } from './src/components/UpdateModal';
import { AppUpdateManifest, checkForAppUpdate } from './src/services/update.service';

export default function App() {
  return (
    <MobileThemeProvider>
      <AppContent />
    </MobileThemeProvider>
  );
}

function AppContent() {
  const { theme, bgColor } = useMobileTheme();
  const [isSplashFinished, setIsSplashFinished] = useState(false);
  const [isSessionLoaded, setIsSessionLoaded] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserAuthData | null>(null);
  const [activeTab, setActiveTab] = useState<MobileTab>('home');
  const [tabHistory, setTabHistory] = useState<MobileTab[]>([]);
  const [showHomeSearch, setShowHomeSearch] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<TrackDetailData | null>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [purchasedTrackIds, setPurchasedTrackIds] = useState<string[]>([]);
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateManifest | null>(null);
  const lastBackPressRef = useRef<number>(0);

  const navigateToTab = useCallback(
    (nextTab: MobileTab) => {
      if (nextTab === activeTab) return;
      setTabHistory((prev) => [...prev, activeTab]);
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  useEffect(() => {
    const onHardwareBackPress = () => {
      if (!currentUser) {
        return false;
      }

      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }

      if (selectedTrack) {
        setSelectedTrack(null);
        return true;
      }

      if (selectedArtistId) {
        setSelectedArtistId(null);
        return true;
      }

      if (activeTab === 'home' && showHomeSearch) {
        setShowHomeSearch(false);
        return true;
      }

      if (tabHistory.length > 0) {
        const previousTab = tabHistory[tabHistory.length - 1];
        setTabHistory((prev) => prev.slice(0, -1));
        setActiveTab(previousTab);
        return true;
      }

      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }

      // Double appui sur Retour depuis l'accueil pour éviter de quitter accidentellement
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        return false;
      }
      lastBackPressRef.current = now;
      if (Platform.OS === 'android') {
        ToastAndroid.show('Appuyez encore une fois pour quitter', ToastAndroid.SHORT);
      }
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBackPress);
    return () => subscription.remove();
  }, [currentUser, isDrawerOpen, selectedTrack, selectedArtistId, activeTab, showHomeSearch, tabHistory]);

  useEffect(() => {
    loadMobileSession()
      .then((session) => {
        if (session) {
          setCurrentUser({
            id: session.id,
            name: session.name,
            identifier: session.identifier,
            role: session.role,
            token: session.token,
            referralCode: session.referralCode,
          });
        }
      })
      .finally(() => setIsSessionLoaded(true));
  }, []);

  useEffect(() => {
    checkForAppUpdate().then((update) => {
      if (update) {
        setAvailableUpdate(update);
      }
    });
    mobileApi.recordVisit().catch(() => null);
  }, []);

  useEffect(() => {
    if (!currentUser?.token) return;
    const sendPing = () => {
      mobileApi.sendHeartbeat(currentUser.token, 'mobile').catch(() => null);
    };
    sendPing();
    const timer = setInterval(sendPing, 45000);
    return () => clearInterval(timer);
  }, [currentUser?.token]);

  useEffect(() => {
    if (!currentUser?.token) {
      setPurchasedTrackIds([]);
      return;
    }
    mobileApi
      .getMyLibrary(currentUser.token)
      .then(({ purchases }) => {
        setPurchasedTrackIds((purchases || []).map((p: any) => p.trackId));
      })
      .catch(() => {
        // Hors-ligne : ignorer
      });
  }, [currentUser?.token]);

  // 1. ANIMATION D'OUVERTURE PLEINE PAGE
  if (!isSplashFinished || !isSessionLoaded) {
    return <AnimatedSplashScreen onFinish={() => setIsSplashFinished(true)} />;
  }

  // 2. Si l'utilisateur n'est pas connecté, afficher la page de connexion connectée à l'API
  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <AuthScreen
          onLoginSuccess={(user) => {
            setActiveTab('home');
            setShowHomeSearch(false);
            setCurrentUser(user);
          }}
        />
        <UpdateModal
          updateInfo={availableUpdate}
          onDismiss={() => setAvailableUpdate(null)}
        />
      </SafeAreaView>
    );
  }

  const handleLogout = async () => {
    setIsDrawerOpen(false);
    setShowHomeSearch(false);
    setSelectedTrack(null);
    setTabHistory([]);
    setActiveTab('home');
    await saveMobileSession(null);
    setCurrentUser(null);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />

      {/* Écran Détail de l'Œuvre */}
      {selectedTrack ? (
        <TrackDetailScreen
          track={selectedTrack}
          authToken={currentUser.token}
          userId={currentUser.id}
          isInitiallyPurchased={purchasedTrackIds.includes(selectedTrack.id)}
          onClose={() => setSelectedTrack(null)}
          onOpenArtist={(artistId) => {
            setSelectedTrack(null);
            setSelectedArtistId(artistId);
          }}
          onTrackPurchased={(id) => {
            setPurchasedTrackIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
            setSelectedTrack(null);
            navigateToTab('library');
          }}
        />
      ) : selectedArtistId ? (
        <PublicArtistScreen
          artistId={selectedArtistId}
          authToken={currentUser.token}
          onClose={() => setSelectedArtistId(null)}
          onSelectTrack={(track) => {
            setSelectedArtistId(null);
            setSelectedTrack(track);
          }}
        />
      ) : (
        <>
          <SideDrawer
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
            onNavigate={(tab) => {
              navigateToTab(tab);
              setIsDrawerOpen(false);
            }}
            onLogout={handleLogout}
            user={{
              name: currentUser.name,
              role:
                currentUser.role === 'label'
                  ? 'Label & Management'
                  : currentUser.role === 'artist'
                  ? 'Artiste Créateur'
                  : currentUser.role === 'admin'
                  ? 'Administrateur'
                  : 'Mélomane & Auditeur',
              phone: currentUser.identifier,
            }}
          />

          {/* En-tête unifié avec bouton Initiale (Mes Sons + Déconnexion) et Mon espace (Artiste / Label) */}
          <MobileTopHeader
            user={currentUser}
            activeTab={activeTab}
            showSearch={showHomeSearch}
            onToggleSearch={() => setShowHomeSearch((prev) => !prev)}
            onOpenDrawer={() => setIsDrawerOpen(true)}
            onNavigate={(tab) => navigateToTab(tab)}
            onLogout={handleLogout}
          />

          {/* Écran actif */}
          <View style={styles.screenContainer}>
            {activeTab === 'home' && (
              <HomeScreen
                authToken={currentUser.token}
                onOpenDrawer={() => setIsDrawerOpen(true)}
                onNavigateToLibrary={() => navigateToTab('library')}
                onNavigateToProfile={() => navigateToTab('profile')}
                onNavigateToCashPlayers={() => navigateToTab('cashplayers')}
                onSelectTrack={(track) => setSelectedTrack(track)}
                onOpenArtist={(artistId) => setSelectedArtistId(artistId)}
                showSearch={showHomeSearch}
              />
            )}
            {activeTab === 'library' && <LibraryScreen authToken={currentUser.token} />}
            {activeTab === 'cashplayers' && (
              <CashPlayersScreen
                user={currentUser}
                onOpenArtist={(artistId) => setSelectedArtistId(artistId)}
              />
            )}
            {activeTab === 'partenariat' && (
              <PartenariatScreen onOpenCatalog={() => navigateToTab('home')} />
            )}
            {activeTab === 'melomane-profile' && (
              <MelomaneProfileScreen
                user={currentUser}
                onOpenCashPlayers={() => navigateToTab('cashplayers')}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileScreen
                onNavigateToLibrary={() => navigateToTab('library')}
                onLogout={handleLogout}
                initialRole={currentUser.role}
                user={currentUser}
              />
            )}
          </View>

          <MiniPlayer onNavigateToLibrary={() => navigateToTab('library')} />
        </>
      )}

      <UpdateModal
        updateInfo={availableUpdate}
        onDismiss={() => setAvailableUpdate(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CashPlayColors.background,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) : 0,
  },
  screenContainer: {
    flex: 1,
  },
});
