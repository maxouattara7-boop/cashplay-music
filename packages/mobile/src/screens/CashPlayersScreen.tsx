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
  onOpenArtist?: (artistId: string) => void;
}

export const CashPlayersScreen: React.FC<CashPlayersScreenProps> = ({ user, onOpenArtist }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [eligibility, setEligibility] = useState<{ eligible: boolean; reason?: string }>({
    eligible: true,
  });
  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mobileApi.getCommunityPosts(user.token);
      setPosts(res.posts || []);
      if (res.eligibility) setEligibility(res.eligibility);
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handlePublish = async () => {
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await mobileApi.createCommunityPost(
        user.token,
        content.trim(),
        undefined,
        replyTo?.id
      );
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setReplyTo(null);
    } catch (e: any) {
      Alert.alert('Publication refusée', e?.message || 'Impossible de publier ce message.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    try {
      const res = await mobileApi.toggleCommunityLike(user.token, postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isLikedByMe: res.liked, likesCount: res.likesCount } : p
        )
      );
    } catch (e: any) {
      Alert.alert('Action impossible', e?.message || 'Impossible de liker ce message.');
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
          Discutez des sorties, likez, citez les messages et soutenez vos artistes.
        </Text>
        <View style={styles.moderationBox}>
          <Text style={styles.moderationText}>
            🛡️ Modération active : les propos haineux et numéros de téléphone sont bloqués.
          </Text>
        </View>
        {!eligibility.eligible && (
          <View style={styles.eligibilityBox}>
            <Text style={styles.eligibilityText}>
              🔒 {eligibility.reason || 'Réservé aux membres actifs (1 achat mélomane, 1 son artiste ou abonnement label).'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.composer}>
        {replyTo && (
          <View style={styles.replyBanner}>
            <Text style={styles.replyBannerText} numberOfLines={1}>
              ↩️ Réponse à {replyTo.author?.name} : {replyTo.content}
            </Text>
            <TouchableOpacity onPress={() => setReplyTo(null)}>
              <Text style={styles.replyCancel}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        <TextInput
          style={styles.input}
          multiline
          editable={eligibility.eligible}
          placeholder={
            eligibility.eligible
              ? 'Partagez un moment musical ou un avis...'
              : eligibility.reason || 'Participation réservée aux membres actifs.'
          }
          placeholderTextColor="#6B7280"
          value={content}
          onChangeText={setContent}
        />
        <TouchableOpacity
          style={[styles.publishBtn, !eligibility.eligible && { opacity: 0.5 }]}
          onPress={handlePublish}
          disabled={submitting || !eligibility.eligible}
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
              {p.author?.avatarUrl ? (
                <Image source={{ uri: p.author.avatarUrl }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(p.author?.name || 'C').slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={styles.authorRow}>
                  <TouchableOpacity
                    disabled={!p.author?.artistId || !onOpenArtist}
                    onPress={() => p.author?.artistId && onOpenArtist?.(p.author.artistId)}
                  >
                    <Text style={styles.authorName}>{p.author?.name}</Text>
                  </TouchableOpacity>
                  <Text style={styles.roleBadge}>
                    {p.author?.accountTitle ||
                      (p.author?.role === 'LABEL'
                        ? 'Label'
                        : p.author?.role === 'ARTIST'
                        ? p.author?.isVerifiedArtist
                          ? '✓ Artiste vérifié'
                          : 'Artiste non vérifié'
                        : 'Mélomane')}
                  </Text>
                  <Text style={styles.badge}>⚡ {p.author?.boostScore ?? 0}</Text>
                </View>
                <Text style={styles.date}>
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </Text>
              </View>
            </View>

            {p.parent && (
              <View style={styles.quoteBox}>
                <Text style={styles.quoteAuthor}>
                  {p.parent.authorName} ({p.parent.accountTitle})
                </Text>
                <Text style={styles.quoteText} numberOfLines={2}>
                  {p.parent.content}
                </Text>
              </View>
            )}

            <Text style={styles.body}>{p.content}</Text>
            {!!p.imageUrl && (
              <View style={styles.postImageWrap}>
                <Image
                  source={{ uri: p.imageUrl }}
                  style={styles.postImage}
                  resizeMode="contain"
                />
              </View>
            )}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => handleToggleLike(p.id)}
              >
                <Text style={[styles.actionText, p.isLikedByMe && styles.actionLiked]}>
                  {p.isLikedByMe ? '❤️' : '🤍'} {p.likesCount ?? 0} J&apos;aime
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => setReplyTo(p)}
              >
                <Text style={styles.actionText}>↩️ Répondre / Citer</Text>
              </TouchableOpacity>

              {p.author?.id === user.id && (
                <TouchableOpacity
                  style={[styles.actionBtn, { marginLeft: 'auto' }]}
                  onPress={async () => {
                    try {
                      await mobileApi.deleteCommunityPost(user.token, p.id);
                      setPosts((prev) => prev.filter((item) => item.id !== p.id));
                    } catch (e: any) {
                      Alert.alert('Erreur', e?.message || 'Suppression impossible.');
                    }
                  }}
                >
                  <Text style={[styles.actionText, { color: '#F87171' }]}>🗑️ Supprimer</Text>
                </TouchableOpacity>
              )}
            </View>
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
  moderationBox: {
    marginTop: 8,
    backgroundColor: 'rgba(234, 179, 8, 0.12)',
    borderColor: 'rgba(234, 179, 8, 0.3)',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  moderationText: { color: '#FDE68A', fontSize: 11, fontWeight: '600' },
  eligibilityBox: {
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 8,
  },
  eligibilityText: { color: '#D4D4D8', fontSize: 11, fontWeight: '600' },
  composer: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 138, 59, 0.14)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  replyBannerText: { color: '#6EE7B7', fontSize: 11, fontWeight: '700', flex: 1 },
  replyCancel: { color: '#FFF', fontWeight: '800', paddingLeft: 10 },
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CashPlayColors.primary,
  },
  avatarText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
  authorRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  authorName: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  roleBadge: {
    color: '#E4E4E7',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  badge: {
    color: '#FCD34D',
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  date: { color: '#71717A', fontSize: 10, marginTop: 2 },
  quoteBox: {
    borderLeftWidth: 2,
    borderLeftColor: CashPlayColors.primary,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  quoteAuthor: { color: '#6EE7B7', fontSize: 11, fontWeight: '700' },
  quoteText: { color: '#A1A1AA', fontSize: 11, marginTop: 2 },
  body: { color: '#E4E4E7', fontSize: 13, lineHeight: 19 },
  postImageWrap: {
    width: '100%',
    backgroundColor: '#09090B',
    borderRadius: 12,
    overflow: 'hidden',
  },
  postImage: { width: '100%', height: 240 },
  actionsRow: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  actionBtn: { paddingVertical: 4 },
  actionText: { color: '#A1A1AA', fontSize: 12, fontWeight: '600' },
  actionLiked: { color: '#F87171', fontWeight: '800' },
});
