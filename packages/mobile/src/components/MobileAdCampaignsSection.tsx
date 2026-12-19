import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';

interface MobileAdCampaignsSectionProps {
  token: string;
}

export const MobileAdCampaignsSection: React.FC<MobileAdCampaignsSectionProps> = ({ token }) => {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [relaunchTarget, setRelaunchTarget] = useState<any | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [daysCount, setDaysCount] = useState('1');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const loadCampaigns = useCallback(async () => {
    if (!token) return;
    try {
      const res = await mobileApi.getMyAdCampaigns(token);
      setCampaigns(res.campaigns || []);
    } catch {
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const handlePickImage = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['image/jpeg', 'image/png', 'image/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets || res.assets.length === 0) return;
      const asset = res.assets[0];
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const mime = asset.mimeType || 'image/jpeg';
      setImageUrl(`data:${mime};base64,${base64}`);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || "Impossible de sélectionner l'image.");
    }
  };

  const parsedDays = Math.max(1, Number.parseInt(daysCount, 10) || 1);
  const totalCostXOF = parsedDays * 10000;

  const handleSubmit = async () => {
    if (!relaunchTarget && !imageUrl.trim()) {
      Alert.alert('Image requise', 'Sélectionnez une image JPEG ou PNG.');
      return;
    }

    setSubmitting(true);
    try {
      const createdRes = relaunchTarget
        ? await mobileApi.relaunchAdCampaign(token, relaunchTarget.id, {
            daysCount: parsedDays,
            startDate,
          })
        : await mobileApi.createAdCampaign(token, {
            imageUrl: imageUrl.trim(),
            targetUrl: targetUrl.trim() || undefined,
            daysCount: parsedDays,
            startDate,
          });

      setModalOpen(false);
      setRelaunchTarget(null);
      await mobileApi.payAdCampaign(token, createdRes.campaign.id);
      Alert.alert(
        'Publicité payée',
        'Votre demande de publicité a été transmise à l’administrateur pour validation.'
      );
      await loadCampaigns();
    } catch (err: any) {
      Alert.alert('Information SasPay', err?.message || 'Paiement en attente ou annulé.');
      await loadCampaigns();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Suivi des publicités</Text>
          <Text style={styles.sectionSubtitle}>10 000 F CFA / jour</Text>
        </View>
        <TouchableOpacity
          style={styles.payAdBtn}
          onPress={() => {
            setRelaunchTarget(null);
            setDaysCount('1');
            setStartDate(new Date().toISOString().slice(0, 10));
            setModalOpen(true);
          }}
        >
          <Text style={styles.payAdBtnText}>Payer une publicité</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={CashPlayColors.primary} style={{ marginVertical: 14 }} />
      ) : campaigns.length === 0 ? (
        <Text style={styles.emptyText}>Aucune publicité soumise pour le moment.</Text>
      ) : (
        campaigns.map((ad) => (
          <View key={ad.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Image source={{ uri: ad.imageUrl }} style={styles.previewImg} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.cardAmount}>
                  {(ad.amountXOF || 0).toLocaleString('fr-FR')} F CFA ({ad.daysCount} j)
                </Text>
                <Text style={styles.cardMeta}>
                  Date :{' '}
                  {ad.startDate
                    ? new Date(ad.startDate).toLocaleDateString('fr-FR')
                    : new Date(ad.createdAt).toLocaleDateString('fr-FR')}
                </Text>
                <Text style={styles.cardMeta}>
                  Validité : {ad.isApproved ? 'Validée ✓' : ad.status === 'REJECTED' ? 'Refusée' : 'Non validée'} •{' '}
                  {ad.campaignState}
                </Text>
                <Text style={styles.viewsText}>👁 {ad.viewCount || 0} vue(s)</Text>
              </View>
            </View>
            <View style={styles.actionsRow}>
              {!ad.isPaid && (
                <TouchableOpacity
                  style={styles.payNowBtn}
                  onPress={async () => {
                    try {
                      await mobileApi.payAdCampaign(token, ad.id);
                      await loadCampaigns();
                    } catch (err: any) {
                      Alert.alert('Information', err?.message || 'Paiement non finalisé.');
                    }
                  }}
                >
                  <Text style={styles.payNowText}>Payer maintenant</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.relaunchBtn}
                onPress={() => {
                  setRelaunchTarget(ad);
                  setDaysCount(String(ad.daysCount || 1));
                  setStartDate(new Date().toISOString().slice(0, 10));
                  setModalOpen(true);
                }}
              >
                <Text style={styles.relaunchText}>Relancer</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {relaunchTarget ? 'Relancer la publicité' : 'Payer une publicité (10 000 F / j)'}
            </Text>

            {!relaunchTarget ? (
              <>
                <TouchableOpacity style={styles.pickBtn} onPress={handlePickImage}>
                  <Text style={styles.pickBtnText}>
                    {imageUrl ? 'Image sélectionnée ✓' : 'Choisir une image (JPEG / PNG)'}
                  </Text>
                </TouchableOpacity>
                <TextInput
                  value={targetUrl}
                  onChangeText={setTargetUrl}
                  placeholder="Lien de redirection (optionnel)"
                  placeholderTextColor="#71717A"
                  style={styles.input}
                />
              </>
            ) : (
              <Image source={{ uri: relaunchTarget.imageUrl }} style={styles.modalPreview} />
            )}

            <Text style={styles.label}>Date de début (AAAA-MM-JJ)</Text>
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="2026-12-20"
              placeholderTextColor="#71717A"
              style={styles.input}
            />

            <Text style={styles.label}>Nombre de jours</Text>
            <TextInput
              value={daysCount}
              onChangeText={setDaysCount}
              keyboardType="numeric"
              style={styles.input}
            />

            <Text style={styles.totalText}>
              Total : {totalCostXOF.toLocaleString('fr-FR')} F CFA
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setModalOpen(false);
                  setRelaunchTarget(null);
                }}
              >
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.submitText}>Payer via SasPay</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: 18,
    backgroundColor: '#14161A',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  sectionSubtitle: { color: '#A1A1AA', fontSize: 11 },
  payAdBtn: { backgroundColor: '#F59E0B', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  payAdBtnText: { color: '#000', fontSize: 12, fontWeight: '800' },
  emptyText: { color: '#71717A', fontSize: 12, textAlign: 'center', paddingVertical: 12 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  cardTop: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  previewImg: { width: 72, height: 48, borderRadius: 8, backgroundColor: '#27272A' },
  cardAmount: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  cardMeta: { color: '#A1A1AA', fontSize: 11 },
  viewsText: { color: '#60A5FA', fontSize: 11, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  payNowBtn: { backgroundColor: CashPlayColors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  payNowText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  relaunchBtn: {
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.5)',
    backgroundColor: 'rgba(245,158,11,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  relaunchText: { color: '#FCD34D', fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#14161A', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  modalTitle: { color: '#FFF', fontSize: 16, fontWeight: '900', marginBottom: 12 },
  pickBtn: { backgroundColor: 'rgba(0,138,59,0.2)', borderWidth: 1, borderColor: CashPlayColors.primary, padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  pickBtnText: { color: '#4ADE80', fontSize: 12, fontWeight: '700' },
  modalPreview: { width: '100%', height: 90, borderRadius: 10, marginBottom: 10 },
  label: { color: '#D4D4D8', fontSize: 11, fontWeight: '600', marginBottom: 4 },
  input: { backgroundColor: 'rgba(255,255,255,0.08)', color: '#FFF', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, marginBottom: 10 },
  totalText: { color: '#4ADE80', fontSize: 15, fontWeight: '900', textAlign: 'right', marginBottom: 12 },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  cancelText: { color: '#D4D4D8', fontSize: 13, fontWeight: '700' },
  submitBtn: { flex: 1, backgroundColor: CashPlayColors.primary, paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  submitText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
});
