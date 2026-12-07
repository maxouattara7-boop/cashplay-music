import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';

interface SupportArtistModalProps {
  visible: boolean;
  artistId: string;
  artistName: string;
  authToken?: string;
  onClose: () => void;
}

const PRESETS = [500, 1000, 2500, 5000];

export const SupportArtistModal: React.FC<SupportArtistModalProps> = ({
  visible,
  artistId,
  artistName,
  authToken,
  onClose,
}) => {
  const [amountXOF, setAmountXOF] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState('ORANGE_MONEY');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!authToken) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour soutenir cet artiste.');
      return;
    }
    const parsed = Number.parseInt(amountXOF, 10);
    if (!Number.isFinite(parsed) || parsed < 100) {
      Alert.alert('Montant invalide', 'Le montant minimum est de 100 F CFA.');
      return;
    }
    setSubmitting(true);
    try {
      await mobileApi.supportArtist(
        authToken,
        artistId,
        parsed,
        paymentMethod,
        message.trim() || undefined
      );
      Alert.alert(
        'Merci pour votre soutien !',
        `Votre don de ${parsed} F CFA a été envoyé à ${artistName} (+50 Boosts gagnés).`
      );
      setMessage('');
      onClose();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message || 'Impossible de finaliser le soutien.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>❤️ Soutenir l&apos;artiste</Text>
          <Text style={styles.artistName}>{artistName}</Text>

          <Text style={styles.label}>Montant (F CFA)</Text>
          <View style={styles.presetRow}>
            {PRESETS.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[styles.presetBtn, amountXOF === String(amt) && styles.presetBtnActive]}
                onPress={() => setAmountXOF(String(amt))}
              >
                <Text style={styles.presetText}>{amt} F</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={amountXOF}
            onChangeText={setAmountXOF}
            placeholder="Montant en F CFA"
            placeholderTextColor="#6B7280"
          />

          <Text style={styles.label}>Moyen de paiement</Text>
          <View style={styles.presetRow}>
            {['ORANGE_MONEY', 'MOOV_MONEY', 'WAVE'].map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.presetBtn, paymentMethod === m && styles.presetBtnActive]}
                onPress={() => setPaymentMethod(m)}
              >
                <Text style={styles.presetText}>{m.replace('_', ' ')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Message d'encouragement (optionnel)"
            placeholderTextColor="#6B7280"
          />

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.submitText}>Envoyer {amountXOF || 0} F CFA</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272A',
    gap: 10,
  },
  title: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  artistName: { color: '#FBBF24', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  label: { color: '#A1A1AA', fontSize: 11, fontWeight: '700' },
  presetRow: { flexDirection: 'row', gap: 6 },
  presetBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
  },
  presetBtnActive: {
    backgroundColor: CashPlayColors.primary,
    borderColor: CashPlayColors.primary,
  },
  presetText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  input: {
    backgroundColor: '#18181B',
    borderRadius: 10,
    padding: 10,
    color: '#FFF',
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
  },
  cancelText: { color: '#A1A1AA', fontWeight: '700', fontSize: 13 },
  submitBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
  },
  submitText: { color: '#000', fontWeight: '900', fontSize: 13 },
});
