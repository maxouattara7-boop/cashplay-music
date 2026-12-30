import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';

interface PartenariatScreenProps {
  onOpenCatalog: () => void;
}

export const PartenariatScreen: React.FC<PartenariatScreenProps> = ({ onOpenCatalog }) => {
  const [partners, setPartners] = useState<Array<{ id: string; name: string; logoUrl: string; websiteUrl?: string | null }>>([]);

  useEffect(() => {
    mobileApi.getPartnerLogos().then((res) => setPartners(res.partners || []));
  }, []);
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <Text style={styles.title}>Monétisez votre musique avec CashPlay Music</Text>
        <Text style={[styles.subtitle, { color: '#FFF', fontWeight: '700' }]}>
          Publiez votre chanson/album/EP sur CashPlay Music avant sa sortie, mobilisez vos fans, et faites un maximum de profits avec votre musique. Vivez enfin de votre art ! Ensuite nous faisons en sorte que votre single/EP/Album soit disponible sur toutes les plateformes de streaming après la sortie officielle.
        </Text>
        <Text style={styles.subtitle}>
          Vendez vos Singles, EPs et Albums en direct par Mobile Money (Orange Money, Moov Money, Wave) et cartes bancaires, avec statistiques temps réel et lecture hors-ligne chiffrée.
        </Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              Linking.openURL(
                'https://wa.me/22656196345?text=Bonjour%20CashPlay%20Music%20-%20Demande%20de%20partenariat'
              )
            }
          >
            <Text style={styles.primaryBtnText}>Contacter l’équipe Partenariat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onOpenCatalog}>
            <Text style={styles.secondaryBtnText}>Explorer le Catalogue</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.offerCard}>
        <Text style={styles.offerTitle}>Offre Artiste Indépendant</Text>
        <Text style={styles.offerHighlight}>80% des ventes reversés à l’artiste</Text>
        <Text style={styles.offerBullet}>• Mise en ligne directe de Singles, EPs et Albums</Text>
        <Text style={styles.offerBullet}>• Suivi des vues, écoutes et paiements reçus</Text>
        <Text style={styles.offerBullet}>• Badge « Artiste vérifié » via carte BBDA/BURIDA</Text>
        <Text style={styles.offerBullet}>• Retrait Mobile Money dès 2 000 FCFA</Text>
      </View>

      <View style={styles.offerCard}>
        <Text style={styles.offerTitle}>Offre Label &amp; Maison de Production</Text>
        <Text style={styles.offerHighlight}>Licence annuelle 15 000 FCFA / an</Text>
        <Text style={styles.offerBullet}>• Gestion centralisée de votre Catalogue d’artistes</Text>
        <Text style={styles.offerBullet}>• Publication multi-pistes avec attribution &amp; featuring</Text>
        <Text style={styles.offerBullet}>• Tableau de bord consolidé (vues, ventes, écoutes)</Text>
        <Text style={styles.offerBullet}>• Protection anti-piratage hors-ligne (.cpm)</Text>
      </View>

      <View style={[styles.offerCard, { borderColor: 'rgba(0, 138, 59, 0.45)', backgroundColor: '#0E1912' }]}>
        <Text style={styles.offerTitle}>Offre de distribution globale (+150 plateformes)</Text>
        <Text style={styles.offerBullet}>
          À la fin de la prévente, CashPlay Music se charge de rendre disponible votre musique sur Spotify, Deezer, iTunes, YouTube Music et plus de 140 autres plateformes. Recevez des notifications périodiques par mail et demandez le retrait de vos royalties stream internationales.
        </Text>
        <Text style={[styles.offerHighlight, { marginTop: 6 }]}>
          Avec CashPlay Music optez pour une distribution musicale qui monétise votre musique avant, pendant et après sa sortie.
        </Text>
      </View>

      <View style={[styles.offerCard, { borderColor: 'rgba(245, 158, 11, 0.45)' }]}>
        <Text style={styles.offerTitle}>
          Offre de Distribution allomusic (sonnerie d’appel téléphones mobiles)
        </Text>
        <Text style={styles.offerBullet}>
          Distribuez en même temps votre musique auprès du service allomusic des téléphones mobiles. Soumettez votre musique et recevez vos codes de souscription allomusic en 24h. NB: Il faut être un artiste cashplay vérifié (avoir soumis une carte de membre BBDA/BURIDA valide) pour bénéficier de cette offre (10 000 F CFA / chanson).
        </Text>
        <TouchableOpacity
          onPress={() => Linking.openURL('https://cashplay-music.onrender.com/allomusic-cgu')}
        >
          <Text style={{ color: '#00D05B', fontSize: 12, fontWeight: '800', textDecorationLine: 'underline', marginTop: 4 }}>
            Consulter les conditions d’adhésion au service allomusic →
          </Text>
        </TouchableOpacity>
      </View>

      {partners.length > 0 && (
        <View style={styles.offerCard}>
          <Text style={styles.offerTitle}>ILS NOUS FONT CONFIANCE</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
            {partners.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => p.websiteUrl && Linking.openURL(p.websiteUrl)}
                style={{
                  width: '47%',
                  backgroundColor: '#0A0D0B',
                  borderRadius: 10,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: '#27272A',
                  alignItems: 'center',
                }}
              >
                <Image
                  source={{ uri: p.logoUrl }}
                  style={{ width: '100%', height: 42, resizeMode: 'contain' }}
                />
                <Text style={{ color: '#D4D4D8', fontSize: 11, fontWeight: '700', marginTop: 4 }} numberOfLines={1}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>© Jodala Industry 2026-2027 • Tous droits réservés</Text>
        <Text style={styles.footerContact}>jodalaindustry@gmail.com • +226 56196345</Text>
        <Text style={[styles.footerText, { marginTop: 4 }]}>
          Répartition : 80% pour l&apos;artiste (ou selon le contrat Label) hors frais de transaction des moyens de paiement, 20% commission plateforme. Les revenus générés par l&apos;achat des playlists reviennent à part égale aux artistes propriétaires des œuvres composant la playlist, après déduction de la commission de la plateforme (hors frais de transaction des moyens de paiement).
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CashPlayColors.background },
  content: { padding: 16, paddingBottom: 110, gap: 14 },
  heroCard: {
    backgroundColor: '#0E1912',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 138, 59, 0.35)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 138, 59, 0.16)',
    borderColor: 'rgba(0, 138, 59, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  badgeText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800' },
  title: { color: '#FFF', fontSize: 22, fontWeight: '900', lineHeight: 28 },
  subtitle: { color: '#D4D4D8', fontSize: 13, lineHeight: 19, marginTop: 8 },
  actions: { marginTop: 14, gap: 8 },
  primaryBtn: {
    backgroundColor: CashPlayColors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#E4E4E7', fontSize: 13, fontWeight: '700' },
  offerCard: {
    backgroundColor: '#121316',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 6,
  },
  offerTitle: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  offerHighlight: { color: '#FBBF24', fontSize: 12, fontWeight: '800', marginBottom: 4 },
  offerBullet: { color: '#D4D4D8', fontSize: 12, lineHeight: 18 },
  footer: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#27272A',
    alignItems: 'center',
    gap: 4,
  },
  footerText: { color: '#A1A1AA', fontSize: 11, fontWeight: '700' },
  footerContact: { color: '#71717A', fontSize: 11 },
});
