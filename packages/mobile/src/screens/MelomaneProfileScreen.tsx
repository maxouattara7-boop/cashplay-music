import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';
import { MobileSuggestionsButton } from '../components/MobileSuggestionsButton';
import type { UserAuthData } from './AuthScreen';

interface MelomaneProfileScreenProps {
  user: UserAuthData;
  onOpenCashPlayers: () => void;
}

export const MelomaneProfileScreen: React.FC<MelomaneProfileScreenProps> = ({
  user,
  onOpenCashPlayers,
}) => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileApi.getMyMelomaneProfile(user.token);
      setProfile(res.profile);
      setAvatarUrl(res.profile?.avatarUrl || '');
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveAvatar = async () => {
    setSaving(true);
    try {
      await mobileApi.updateMyAvatar(user.token, avatarUrl);
      Alert.alert('Profil mis à jour', 'Votre photo de profil a été enregistrée.');
      loadProfile();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message || 'Impossible de mettre à jour la photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitial}>
              {(user.name?.[0] || 'C').toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.boostPill}>
          <Text style={styles.boostText}>
            {String(profile?.boostScore ?? 0).padStart(3, '0')} Boosts ⚡
          </Text>
        </View>
        <Text style={styles.boostHint}>
          +100 achat simple • +200 Fan VIP • +5 commentaire • +200 parrainage
        </Text>

        <View style={styles.avatarForm}>
          <TextInput
            style={styles.input}
            placeholder="Lien photo de profil (HTTPS)"
            placeholderTextColor="#6B7280"
            autoCapitalize="none"
            value={avatarUrl}
            onChangeText={setAvatarUrl}
          />
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSaveAvatar}
            disabled={saving}
          >
            <Text style={styles.saveText}>{saving ? '...' : 'Enregistrer'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.communityBtn} onPress={onOpenCashPlayers}>
          <Text style={styles.communityText}>Rejoindre « Les CashPlayers »</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="small" color={CashPlayColors.primary} />}

      <MobileSuggestionsButton token={user.token} />

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          Historique de mes commentaires ({profile?.comments?.length || 0})
        </Text>
        {!profile?.comments?.length ? (
          <Text style={styles.empty}>Aucun commentaire publié pour le moment.</Text>
        ) : (
          profile.comments.map((c: any) => (
            <View key={c.id} style={styles.commentBox}>
              <Text style={styles.commentTrack}>{c.track?.title || 'Titre'}</Text>
              <Text style={styles.commentBody}>{c.content}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 14 },
  heroCard: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    alignItems: 'center',
    gap: 10,
  },
  avatarImg: { width: 82, height: 82, borderRadius: 41, borderWidth: 2, borderColor: CashPlayColors.primary },
  avatarFallback: { width: 82, height: 82, borderRadius: 41, backgroundColor: CashPlayColors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#FFF', fontSize: 32, fontWeight: '900' },
  boostPill: { backgroundColor: 'rgba(245, 158, 11, 0.16)', borderColor: 'rgba(245, 158, 11, 0.4)', borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 5 },
  boostText: { color: '#FCD34D', fontSize: 14, fontWeight: '900' },
  boostHint: { color: '#9CA3AF', fontSize: 11, textAlign: 'center' },
  avatarForm: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  input: { flex: 1, backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, color: '#FFF', fontSize: 12 },
  saveBtn: { backgroundColor: CashPlayColors.primary, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' },
  saveText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  communityBtn: { width: '100%', backgroundColor: '#18181B', borderWidth: 1, borderColor: CashPlayColors.primary, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  communityText: { color: '#6EE7B7', fontSize: 13, fontWeight: '800' },
  sectionCard: { backgroundColor: '#121316', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#27272A', gap: 10 },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  empty: { color: '#71717A', fontSize: 12 },
  commentBox: { backgroundColor: '#0B0C0E', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#27272A' },
  commentTrack: { color: '#34D399', fontSize: 12, fontWeight: '800' },
  commentBody: { color: '#E4E4E7', fontSize: 12, marginTop: 3 },
});
