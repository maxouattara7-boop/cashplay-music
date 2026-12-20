import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import { mobileApi } from '../services/api.service';

export const MobileSuggestionsButton: React.FC<{ token: string }> = ({ token }) => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) {
      Alert.alert('Message requis', 'Veuillez saisir votre avis ou suggestion.');
      return;
    }
    setLoading(true);
    try {
      await mobileApi.submitSuggestion(token, message.trim());
      Alert.alert('Merci !', 'Votre suggestion a bien été envoyée à CashPlay Music.');
      setMessage('');
      setOpen(false);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message || "Impossible d'envoyer votre message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.btn} onPress={() => setOpen(true)} activeOpacity={0.8}>
        <Text style={styles.btnText}>💡 Suggestions à CashPlay</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={styles.title}>Suggestions à CashPlay</Text>
            <Text style={styles.prompt}>
              Votre avis nous intéresse, dites nous ce que vous pensez de CashPlay et faites nous des suggestions pour son amélioration. Nous ferons de notre mieux pour vous satisfaire.
            </Text>
            <TextInput
              style={styles.textarea}
              multiline
              numberOfLines={4}
              placeholder="Écrivez votre avis ou suggestion ici..."
              placeholderTextColor="#71717A"
              value={message}
              onChangeText={setMessage}
            />
            <View style={styles.actions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
                <Text style={styles.cancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.sendText}>Envoyer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  btn: {
    marginTop: 10,
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  btnText: { color: '#000', fontSize: 13, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 18 },
  card: {
    backgroundColor: '#14161A',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
  },
  title: { color: '#FFF', fontSize: 16, fontWeight: '900', marginBottom: 10 },
  prompt: {
    color: '#D4D4D8',
    fontSize: 12,
    lineHeight: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  textarea: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    color: '#FFF',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    minHeight: 96,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  actions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelText: { color: '#D4D4D8', fontSize: 13, fontWeight: '700' },
  sendBtn: {
    flex: 1,
    backgroundColor: CashPlayColors.primary,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  sendText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
});
