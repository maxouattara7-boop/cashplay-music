import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Image,
  ScrollView,
  Modal,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { CashPlayColors } from '../theme/colors';
import { mobileApi, getGoogleOAuthConfig } from '../services/api.service';

WebBrowser.maybeCompleteAuthSession();

interface GoogleOAuthButtonProps {
  webClientId?: string;
  androidClientId?: string;
  iosClientId?: string;
  isLoading: boolean;
  onStart: () => void;
  onSuccessToken: (tokens: { accessToken?: string; idToken?: string }) => void;
  onError: (msg: string) => void;
}

const GoogleOAuthButton: React.FC<GoogleOAuthButtonProps> = ({
  webClientId,
  androidClientId,
  iosClientId,
  isLoading,
  onStart,
  onSuccessToken,
  onError,
}) => {
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId,
    androidClientId,
    iosClientId,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const accessToken = response.authentication?.accessToken;
      const idToken = response.params?.id_token;
      if (!accessToken && !idToken) {
        onError('Jeton Google manquant lors de la réponse OAuth.');
        return;
      }
      onSuccessToken({ accessToken, idToken });
    } else if (response?.type === 'error') {
      onError('Connexion Google annulée ou refusée.');
    }
  }, [response]);

  return (
    <TouchableOpacity
      style={[styles.googleButton, isLoading && { opacity: 0.65 }]}
      onPress={() => {
        if (!request) {
          onError('Initialisation Google OAuth en cours...');
          return;
        }
        onStart();
        void promptAsync();
      }}
      disabled={isLoading}
      activeOpacity={0.85}
    >
      <View style={styles.googleBadge}>
        <Text style={styles.googleLetter}>G</Text>
      </View>
      <Text style={styles.googleText}>Continuer avec Google</Text>
    </TouchableOpacity>
  );
};

export interface UserAuthData {
  id?: string;
  name: string;
  identifier: string;
  role: 'auditor' | 'artist' | 'label' | 'admin';
  token?: string;
  referralCode?: string;
}

interface AuthScreenProps {
  onLoginSuccess: (user: UserAuthData) => void;
  onClose?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess, onClose }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'auditor' | 'artist' | 'label'>('auditor');

  const [fullName, setFullName] = useState('');
  const [stageName, setStageName] = useState('');
  const [labelName, setLabelName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [optionalEmail, setOptionalEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [acceptedCgu, setAcceptedCgu] = useState(false);
  const [cguModalVisible, setCguModalVisible] = useState(false);
  const [googlePending, setGooglePending] = useState<{
    accessToken?: string;
    idToken?: string;
    email: string;
    fullName: string;
  } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const googleConfig = getGoogleOAuthConfig();
  const isGoogleConfigured = Boolean(
    Platform.OS === 'android'
      ? googleConfig.androidClientId
      : Platform.OS === 'ios'
        ? googleConfig.iosClientId
        : googleConfig.webClientId
  );

  const handleGoogleSuccessTokens = ({
    accessToken,
    idToken,
  }: {
    accessToken?: string;
    idToken?: string;
  }) => {
    setIsLoading(true);
    setErrorMessage('');
    const shouldConfirm =
      tab === 'register' &&
      (role === 'auditor' ||
        (role === 'artist' && Boolean(stageName.trim())) ||
        (role === 'label' && Boolean(labelName.trim())));

    mobileApi
      .loginWithGoogle({
        accessToken,
        idToken,
        confirmRole: shouldConfirm,
        role: shouldConfirm ? role : undefined,
        stageName: shouldConfirm && role === 'artist' ? stageName.trim() : undefined,
        labelName: shouldConfirm && role === 'label' ? labelName.trim() : undefined,
        referralCode: referralCode.trim() || undefined,
      })
      .then((res) => {
        if ('needsProfileCompletion' in res && res.needsProfileCompletion) {
          setGooglePending({
            accessToken,
            idToken,
            email: res.email,
            fullName: res.fullName,
          });
          return;
        }
        const session = (res as { session: any }).session;
        onLoginSuccess({
          id: session.id,
          name: session.name,
          identifier: session.identifier,
          role: session.role,
          token: session.token,
          referralCode: session.referralCode,
        });
      })
      .catch((err: any) => {
        setErrorMessage(err?.message || 'Erreur lors de la connexion Google.');
      })
      .finally(() => setIsLoading(false));
  };

  const handleCompleteGoogleProfile = () => {
    if (!googlePending) return;
    if (!whatsappPhone.trim()) {
      setErrorMessage('Veuillez saisir votre numéro WhatsApp.');
      return;
    }
    if (role === 'artist' && !stageName.trim()) {
      setErrorMessage('Veuillez saisir votre nom de scène.');
      return;
    }
    if (role === 'label' && !labelName.trim()) {
      setErrorMessage('Veuillez saisir le nom de votre Label.');
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    mobileApi
      .loginWithGoogle({
        accessToken: googlePending.accessToken,
        idToken: googlePending.idToken,
        confirmRole: true,
        role,
        phone: whatsappPhone.trim(),
        stageName: role === 'artist' ? stageName.trim() : undefined,
        labelName: role === 'label' ? labelName.trim() : undefined,
        referralCode: referralCode.trim() || undefined,
      })
      .then((res) => {
        if ('needsProfileCompletion' in res && res.needsProfileCompletion) return;
        const session = (res as { session: any }).session;
        setGooglePending(null);
        onLoginSuccess({
          id: session.id,
          name: session.name,
          identifier: session.identifier,
          role: session.role,
          token: session.token,
          referralCode: session.referralCode,
        });
      })
      .catch((err: any) => {
        setErrorMessage(err?.message || 'Erreur lors de la création du compte.');
      })
      .finally(() => setIsLoading(false));
  };

  const handleGoogleFallbackPress = () => {
    setErrorMessage(
      'Connexion Gmail non configurée sur cette build : utilisez votre email/téléphone et mot de passe.'
    );
  };

  const handleSubmit = async () => {
    setErrorMessage('');
    if (tab === 'login' && !identifier.trim()) {
      setErrorMessage('Numéro WhatsApp ou Email requis.');
      return;
    }
    if (tab === 'register' && !whatsappPhone.trim()) {
      setErrorMessage('Numéro WhatsApp requis.');
      return;
    }
    if (!password.trim() || password.length < 4) {
      setErrorMessage("Mot de passe d'au moins 4 caractères requis.");
      return;
    }
    if (tab === 'register' && !fullName.trim()) {
      setErrorMessage('Nom complet requis.');
      return;
    }

    setIsLoading(true);
    try {
      const session =
        tab === 'login'
          ? await mobileApi.login(identifier.trim(), password)
          : await mobileApi.register({
              fullName: fullName.trim(),
              phone: whatsappPhone.trim(),
              email: optionalEmail.trim() || undefined,
              password,
              role,
              stageName: role === 'artist' ? stageName.trim() || fullName.trim() : undefined,
              labelName: role === 'label' ? labelName.trim() || fullName.trim() : undefined,
              referralCode: referralCode.trim() || undefined,
            });

      onLoginSuccess({
        id: session.id,
        name: session.name,
        identifier: session.identifier,
        role: session.role,
        token: session.token,
        referralCode: session.referralCode,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erreur de connexion au serveur CashPlay.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screenBg}
    >
      <ScrollView
        contentContainerStyle={styles.scrollCenter}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.modalCard}>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          )}

          {/* Logo & Slogan (Identique au Web AuthModal) */}
          <View style={styles.headerBlock}>
            <View style={styles.logoBox}>
              <Image
                source={require('../../assets/cashplay-logo.jpg')}
                style={styles.logoImg}
              />
            </View>
            <Text style={styles.brandTitle}>
              CashPlay <Text style={styles.brandAccent}>MUSIC</Text>
            </Text>
            <Text style={styles.brandSlogan}>La musique prend de la valeur.</Text>
          </View>

          {/* Bouton Google Officiel (en haut, identique au Web) */}
          {isGoogleConfigured ? (
            <GoogleOAuthButton
              webClientId={googleConfig.webClientId}
              androidClientId={googleConfig.androidClientId}
              iosClientId={googleConfig.iosClientId}
              isLoading={isLoading}
              onStart={() => setErrorMessage('')}
              onSuccessToken={handleGoogleSuccessTokens}
              onError={setErrorMessage}
            />
          ) : (
            <TouchableOpacity
              style={[styles.googleButton, isLoading && { opacity: 0.65 }]}
              onPress={handleGoogleFallbackPress}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <View style={styles.googleBadge}>
                <Text style={styles.googleLetter}>G</Text>
              </View>
              <Text style={styles.googleText}>Continuer avec Google</Text>
            </TouchableOpacity>
          )}

          {/* Séparateur */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>OU AVEC VOS IDENTIFIANTS</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Onglets Se Connecter / Créer un Compte */}
          <View style={styles.tabsRow}>
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'login' && styles.tabBtnActive]}
              onPress={() => {
                setTab('login');
                setErrorMessage('');
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>
                Se Connecter
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]}
              onPress={() => {
                setTab('register');
                setErrorMessage('');
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>
                Créer un Compte
              </Text>
            </TouchableOpacity>
          </View>

          {/* Sélecteur 3 Rôles (Inscription uniquement) */}
          {tab === 'register' && (
            <View style={styles.roleSection}>
              <Text style={styles.roleSectionLabel}>JE M'INSCRIS EN TANT QUE :</Text>
              <View style={styles.roleGrid}>
                {[
                  { key: 'auditor', label: 'Auditeur' },
                  { key: 'artist', label: 'Artiste' },
                  { key: 'label', label: 'Label' },
                ].map((r) => (
                  <TouchableOpacity
                    key={r.key}
                    style={[styles.rolePill, role === r.key && styles.rolePillActive]}
                    onPress={() => setRole(r.key as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.rolePillText, role === r.key && styles.rolePillTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Message d'erreur */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Formulaire */}
          <View style={styles.formStack}>
            {tab === 'register' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nom Complet</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />
              </View>
            )}

            {tab === 'register' && role === 'artist' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nom de Scène</Text>
                <TextInput
                  style={styles.input}
                  value={stageName}
                  onChangeText={setStageName}
                />
              </View>
            )}

            {tab === 'register' && role === 'label' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nom du Label</Text>
                <TextInput
                  style={styles.input}
                  value={labelName}
                  onChangeText={setLabelName}
                />
              </View>
            )}

            {tab === 'register' ? (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Numéro WhatsApp</Text>
                  <TextInput
                    style={styles.input}
                    value={whatsappPhone}
                    onChangeText={setWhatsappPhone}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Email (Optionnel)</Text>
                  <TextInput
                    style={styles.input}
                    value={optionalEmail}
                    onChangeText={setOptionalEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </>
            ) : (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Numéro WhatsApp ou Email</Text>
                <TextInput
                  style={styles.input}
                  value={identifier}
                  onChangeText={setIdentifier}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Mot de passe</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={styles.passwordInput}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {tab === 'register' && (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Code de parrainage (Optionnel)</Text>
                  <TextInput
                    style={styles.input}
                    value={referralCode}
                    onChangeText={setReferralCode}
                    autoCapitalize="characters"
                  />
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 4 }}>
                  <TouchableOpacity
                    onPress={() => setAcceptedCgu((prev) => !prev)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 5,
                      borderWidth: 1.5,
                      borderColor: acceptedCgu ? CashPlayColors.primary : '#52525B',
                      backgroundColor: acceptedCgu ? CashPlayColors.primary : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 2,
                    }}
                  >
                    {acceptedCgu && <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '900' }}>✓</Text>}
                  </TouchableOpacity>
                  <Text style={{ flex: 1, color: '#D4D4D8', fontSize: 11, lineHeight: 16 }}>
                    En créant votre compte sur CashPlay Music vous déclarez avoir lu et accepté nos{' '}
                    <Text
                      onPress={() => setCguModalVisible(true)}
                      style={{ color: '#00D05B', fontWeight: '800', textDecorationLine: 'underline' }}
                    >
                      conditions générales d&apos;utilisation
                    </Text>
                    .
                  </Text>
                </View>
              </>
            )}

            <TouchableOpacity
              style={[
                styles.submitButton,
                (isLoading || (tab === 'register' && !acceptedCgu)) && { opacity: 0.55 },
              ]}
              onPress={handleSubmit}
              disabled={isLoading || (tab === 'register' && !acceptedCgu)}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {tab === 'login' ? 'Connexion  →' : 'Valider mon inscription  →'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(googlePending)}
        transparent
        animationType="slide"
        onRequestClose={() => setGooglePending(null)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#121316', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#27272A' }}>
            <Text style={{ color: '#00D05B', fontSize: 15, fontWeight: '900', marginBottom: 4 }}>
              Finaliser votre profil Gmail
            </Text>
            <Text style={{ color: '#D4D4D8', fontSize: 12, marginBottom: 12 }}>
              {googlePending?.fullName} ({googlePending?.email})
            </Text>

            <Text style={{ color: '#A1A1AA', fontSize: 11, fontWeight: '700', marginBottom: 6 }}>
              CHOISISSEZ VOTRE PROFIL :
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {[
                { key: 'auditor', label: 'Auditeur' },
                { key: 'artist', label: 'Artiste' },
                { key: 'label', label: 'Label' },
              ].map((r) => (
                <TouchableOpacity
                  key={r.key}
                  onPress={() => setRole(r.key as any)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: role === r.key ? CashPlayColors.primary : '#27272A',
                    backgroundColor: role === r.key ? 'rgba(0, 138, 59, 0.2)' : '#18181B',
                  }}
                >
                  <Text style={{ color: role === r.key ? '#00D05B' : '#A1A1AA', fontSize: 12, fontWeight: '800' }}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {role === 'artist' && (
              <View style={{ marginBottom: 10 }}>
                <Text style={styles.fieldLabel}>Nom de scène *</Text>
                <TextInput
                  style={styles.input}
                  value={stageName}
                  onChangeText={setStageName}
                />
              </View>
            )}

            {role === 'label' && (
              <View style={{ marginBottom: 10 }}>
                <Text style={styles.fieldLabel}>Nom du Label *</Text>
                <TextInput
                  style={styles.input}
                  value={labelName}
                  onChangeText={setLabelName}
                />
              </View>
            )}

            <View style={{ marginBottom: 10 }}>
              <Text style={styles.fieldLabel}>Numéro WhatsApp *</Text>
              <TextInput
                style={styles.input}
                keyboardType="phone-pad"
                value={whatsappPhone}
                onChangeText={setWhatsappPhone}
              />
            </View>

            <View style={{ marginBottom: 10 }}>
              <Text style={styles.fieldLabel}>Code de parrainage (optionnel)</Text>
              <TextInput
                style={styles.input}
                value={referralCode}
                onChangeText={setReferralCode}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.submitButton, { flex: 0.4, backgroundColor: '#27272A' }]}
                onPress={() => setGooglePending(null)}
              >
                <Text style={styles.submitButtonText}>Retour</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitButton, { flex: 1 }]}
                onPress={handleCompleteGoogleProfile}
                disabled={isLoading}
              >
                <Text style={styles.submitButtonText}>
                  {isLoading
                    ? 'Chargement...'
                    : role === 'auditor'
                      ? 'Continuer directement'
                      : role === 'artist'
                        ? 'Créer compte Artiste'
                        : 'Créer compte Label'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={cguModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCguModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#121316', borderRadius: 18, padding: 18, maxHeight: '80%', borderWidth: 1, borderColor: '#27272A' }}>
            <Text style={{ color: '#FFF', fontSize: 17, fontWeight: '900', marginBottom: 8 }}>
              Conditions Générales d&apos;Utilisation
            </Text>
            <ScrollView style={{ marginBottom: 12 }} showsVerticalScrollIndicator={false}>
              <Text style={{ color: '#6EE7B7', fontWeight: '800', fontSize: 12, marginTop: 6 }}>
                1. Utilisateurs &amp; Mélomanes
              </Text>
              <Text style={{ color: '#D4D4D8', fontSize: 12, lineHeight: 18, marginTop: 2 }}>
                Aperçus gratuits limités à 30s. Les achats sont réservés à un usage personnel hors-ligne chiffré. Les propos haineux et numéros de téléphone sont interdits dans Les CashPlayers.
              </Text>
              <Text style={{ color: '#FBBF24', fontWeight: '800', fontSize: 12, marginTop: 10 }}>
                2. Artistes Créateurs
              </Text>
              <Text style={{ color: '#D4D4D8', fontSize: 12, lineHeight: 18, marginTop: 2 }}>
                L&apos;artiste garantit détenir 100% des droits. Répartition : 80% ayant droit (ou selon le contrat Label) hors frais de transaction des moyens de paiement / 20% CashPlay. Les revenus générés par l&apos;achat des playlists reviennent à part égale aux artistes propriétaires des œuvres composant la playlist, après déduction de la commission de la plateforme (hors frais de transaction des moyens de paiement). Retraits Mobile Money dès 2 000 F CFA. Distribution intégrale (+150 plateformes) : +5 000 / +10 000 / +15 000 F CFA (délai min. 14 jours ouvrables).
              </Text>
              <Text style={{ color: '#60A5FA', fontWeight: '800', fontSize: 12, marginTop: 10 }}>
                3. Labels &amp; Maisons de Production
              </Text>
              <Text style={{ color: '#D4D4D8', fontSize: 12, lineHeight: 18, marginTop: 2 }}>
                Licence annuelle de 15 000 F CFA/an incluant la publication sur CashPlay Music. Distribution globale optionnelle : 5 000 / 10 000 / 15 000 F CFA. Offre Allo Music Burkina (sonnerie d’appel) : 10 000 F CFA/chanson (artiste vérifié BBDA/BURIDA requis, codes sous 24h).
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.submitButton}
              onPress={() => {
                setAcceptedCgu(true);
                setCguModalVisible(false);
              }}
            >
              <Text style={styles.submitButtonText}>J&apos;accepte les CGU</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screenBg: {
    flex: 1,
    backgroundColor: '#0c0d0e',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#09090b',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 22,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 14,
    top: 14,
    padding: 6,
    zIndex: 10,
  },
  closeButtonText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '700',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,138,59,0.4)',
    overflow: 'hidden',
    padding: 4,
    marginBottom: 8,
  },
  logoImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  brandAccent: {
    color: CashPlayColors.primary,
  },
  brandSlogan: {
    fontSize: 12,
    color: '#D1D5DB',
    fontWeight: '500',
    marginTop: 2,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  googleBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLetter: {
    fontSize: 12,
    fontWeight: '900',
    color: '#4285F4',
  },
  googleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  dividerLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginHorizontal: 10,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: CashPlayColors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  roleSection: {
    marginBottom: 14,
  },
  roleSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 8,
    letterSpacing: 0.4,
  },
  roleGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  rolePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  rolePillActive: {
    borderColor: CashPlayColors.primary,
    backgroundColor: 'rgba(0,138,59,0.2)',
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  rolePillTextActive: {
    color: CashPlayColors.primary,
  },
  errorBox: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: '#F87171',
    fontSize: 12,
  },
  formStack: {
    gap: 12,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 13,
    color: '#FFFFFF',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    fontSize: 13,
    color: '#FFFFFF',
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eyeText: {
    fontSize: 14,
  },
  submitButton: {
    marginTop: 6,
    backgroundColor: CashPlayColors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
