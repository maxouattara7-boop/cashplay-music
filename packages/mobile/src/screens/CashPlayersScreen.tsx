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
import type { UserAuthData } from './AuthScreen';

interface CashPlayersScreenProps {
  user: UserAuthData;
}

export const CashPlayersScreen: React.FC<CashPlayersScreenProps> = ({ user }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileApi.getCommunityPosts();
      setPosts(res.posts || []);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handlePublish = async () => {
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await mobileApi.createCommunityPost(user.token, content.trim());
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
    } catch (e: any) {
      Alert.alert('Publication refusée', e?.message || 'Impossible de publier ce message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.banner}>
        <Text style={styles.title}>Communauté « Les CashPlayers »</Text>
        <Text style={styles.subtitle}>
          Discutez des sorties et soutenez vos artistes. Numéros de téléphone et propos haineux interdits.
        </Text>
      </View>

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          multiline
          placeholder="Partagez un moment musical ou un avis..."
          placeholderTextColor="#6B7280"
          value={content}
          onChangeText={setContent}
        />
        <TouchableOpacity
          style={styles.publishBtn}
          onPress={handlePublish}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.publishText}>Publier</Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={CashPlayColors.primary} />
      ) : posts.length === 0 ? (
        <Text style={styles.empty}>Aucune publication pour le moment.</Text>
      ) : (
        posts.map((p) => (
          <View key={p.id} style={styles.postCard}>
            <View style={styles.postHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(p.author?.name || 'C').slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.authorRow}>
                  <Text style={styles.authorName}>{p.author?.name}</Text>
                  <Text style={styles.badge}>
                    {p.author?.role === 'ARTIST'
                      ? p.author?.isVerifiedArtist
                        ? '✓ Artiste vérifié'
                        : 'Artiste'
                      : `${p.author?.boostScore ?? 0} ⚡`}
                  </Text>
                </View>
                <Text style={styles.date}>
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </Text>
              </View>
            </View>
            <Text style={styles.body}>{p.content}</Text>
            {!!p.imageUrl && (
              <Image source={{ uri: p.imageUrl }} style={styles.postImage} />
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 12 },
  banner: {
    backgroundColor: '#0E1912',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.35)',
  },
  title: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  subtitle: { color: '#A1A1AA', fontSize: 12, marginTop: 4 },
  composer: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  input: {
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 12,
    color: '#FFF',
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  publishBtn: {
    backgroundColor: CashPlayColors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  publishText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  empty: { color: '#71717A', textAlign: 'center', marginTop: 20 },
  postCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authorName: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  badge: {
    color: '#FCD34D',
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  date: { color: '#71717A', fontSize: 10, marginTop: 1 },
  body: { color: '#E4E4E7', fontSize: 13, lineHeight: 19 },
  postImage: { width: '100%', height: 180, borderRadius: 12 },
});
