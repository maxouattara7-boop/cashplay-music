import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';
import { mobileAudio } from '../services/audioManager.service';
import { SupportArtistModal } from '../components/SupportArtistModal';

interface PublicArtistScreenProps {
  artistId: string;
  authToken?: string;
  onClose: () => void;
  onSelectTrack: (track: any) => void;
}

export const PublicArtistScreen: React.FC<PublicArtistScreenProps> = ({
  artistId,
  authToken,
  onClose,
  onSelectTrack,
}) => {
  const [loading, setLoading] = useState(true);
  const [artist, setArtist] = useState<any | null>(null);
  const [supportVisible, setSupportVisible] = useState(false);

  useEffect(() => {
    setLoading(true);
    mobileApi
      .getPublicArtistProfile(artistId)
      .then((res) => setArtist(res.artist))
      .catch(() => setArtist(null))
      .finally(() => setLoading(false));
  }, [artistId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={CashPlayColors.primary} />
      </View>
    );
  }

  if (!artist) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>Profil artiste introuvable.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backBtn} onPress={onClose}>
        <Text style={styles.backText}>← Retour</Text>
      </TouchableOpacity>

      <View style={styles.heroCard}>
        <Image
          source={{
            uri:
              artist.photoProUrl ||
              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400',
          }}
          style={styles.avatar}
        />
        <View style={styles.nameRow}>
          <Text style={styles.name}>{artist.stageName}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {artist.isVerifiedArtist ? '✓ Artiste vérifié' : 'Artiste'}
            </Text>
          </View>
        </View>
        {!!artist.labelName && (
          <Text style={styles.label}>Label : {artist.labelName}</Text>
        )}
        {!!artist.bio && <Text style={styles.bio}>{artist.bio}</Text>}

        <View style={styles.statsRow}>
          <Text style={styles.stat}>{artist.releasesCount} projet(s)</Text>
          <Text style={styles.stat}>•</Text>
          <Text style={styles.stat}>{artist.tracksCount} titre(s)</Text>
          <Text style={styles.stat}>•</Text>
          <Text style={styles.stat}>{artist.totalFans} fans</Text>
        </View>

        <TouchableOpacity
          style={{
            marginTop: 12,
            backgroundColor: '#F59E0B',
            paddingHorizontal: 18,
            paddingVertical: 10,
            borderRadius: 999,
          }}
          onPress={() => setSupportVisible(true)}
        >
          <Text style={{ color: '#000', fontWeight: '900', fontSize: 12 }}>
            ❤️ Soutenir l&apos;artiste
          </Text>
        </TouchableOpacity>

        <View style={styles.socialRow}>
          {!!artist.facebookUrl && (
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => Linking.openURL(artist.facebookUrl)}
            >
              <Text style={styles.socialText}>Facebook</Text>
            </TouchableOpacity>
          )}
          {!!artist.snapchatUrl && (
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => Linking.openURL(artist.snapchatUrl)}
            >
              <Text style={styles.socialText}>Snapchat</Text>
            </TouchableOpacity>
          )}
          {!!artist.youtubeUrl && (
            <TouchableOpacity
              style={styles.socialBtn}
              onPress={() => Linking.openURL(artist.youtubeUrl)}
            >
              <Text style={styles.socialText}>YouTube</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Discographie ({artist.tracks?.length || 0})
      </Text>

      {(artist.tracks || []).map((t: any) => (
        <TouchableOpacity
          key={t.id}
          style={styles.trackRow}
          onPress={() =>
            onSelectTrack({
              id: t.id,
              title: t.title,
              artistId: artist.id,
              artist: artist.stageName,
              priceXOF: t.priceXOF,
              salesCount: t.saleCount ?? 0,
              coverUrl: t.release?.coverUrl || '',
              audioUri: t.audioPreviewUrl,
              isExplicit: Boolean(t.isExplicit),
            })
          }
        >
          <Image
            source={{
              uri:
                t.release?.coverUrl ||
                'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200',
            }}
            style={styles.trackCover}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.trackTitle}>
              {t.title}{t.isExplicit ? ' [E]' : ''}
            </Text>
            <Text style={styles.trackMeta}>
              {t.release?.genre} • {t.priceXOF} FCFA
            </Text>
          </View>
          <TouchableOpacity
            style={styles.playBtn}
            onPress={() => {
              mobileAudio.loadTrack({
                id: t.id,
                title: t.title,
                artistName: artist.stageName,
                coverUrl: t.release?.coverUrl || '',
                audioUri: t.audioPreviewUrl,
                durationSeconds: 30,
                isPreview: true,
              });
              mobileAudio.play();
            }}
          >
            <Text style={styles.playText}>▶</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
      <SupportArtistModal
        visible={supportVisible}
        artistId={artist.id}
        artistName={artist.stageName}
        authToken={authToken}
        onClose={() => setSupportVisible(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 12 },
  centered: { flex: 1, backgroundColor: CashPlayColors.background, justifyContent: 'center', alignItems: 'center', padding: 20 },
  empty: { color: '#9CA3AF', marginBottom: 12 },
  backBtn: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#18181B', borderRadius: 8 },
  backText: { color: '#E4E4E7', fontSize: 12, fontWeight: '700' },
  heroCard: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
    gap: 8,
  },
  avatar: { width: 88, height: 88, borderRadius: 20, backgroundColor: '#18181B' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  badge: { backgroundColor: 'rgba(0,138,59,0.2)', borderColor: '#008A3B', borderWidth: 1, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800' },
  label: { color: '#6EE7B7', fontSize: 12, fontWeight: '700' },
  bio: { color: '#D4D4D8', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { color: '#A1A1AA', fontSize: 12, fontWeight: '700' },
  socialRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  socialBtn: { backgroundColor: '#18181B', borderWidth: 1, borderColor: '#27272A', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  socialText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  sectionTitle: { color: '#FFF', fontSize: 16, fontWeight: '900', marginTop: 6 },
  trackRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121316', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#27272A', gap: 10 },
  trackCover: { width: 46, height: 46, borderRadius: 8 },
  trackTitle: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  trackMeta: { color: '#9CA3AF', fontSize: 11 },
  playBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: CashPlayColors.primary, alignItems: 'center', justifyContent: 'center' },
  playText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
});
