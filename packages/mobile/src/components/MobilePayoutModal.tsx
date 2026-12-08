import React, { useState, useEffect } from 'react';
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

interface MobilePayoutModalProps {
  visible: boolean;
  maxWithdrawableXOF: number;
  defaultPhone?: string;
  onClose: () => void;
  onSubmit: (payload: {
    amountXOF: number;
    phoneNumber: string;
    paymentMethod: string;
  }) => Promise<void>;
}

const OPERATORS = [
  { id: 'ORANGE_BURKINA', label: 'Orange Money' },
  { id: 'MOOV_BURKINA', label: 'Moov Money' },
  { id: 'WAVE_BF_CI', label: 'Wave' },
];

export const MobilePayoutModal: React.FC<MobilePayoutModalProps> = ({
  visible,
  maxWithdrawableXOF,
  defaultPhone,
  onClose,
  onSubmit,
}) => {
  const [amount, setAmount] = useState(
    maxWithdrawableXOF >= 2000 ? String(maxWithdrawableXOF) : '2000'
  );
  const [phone, setPhone] = useState(defaultPhone || '+226 70000000');
  const [operator, setOperator] = useState('ORANGE_BURKINA');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      setAmount(maxWithdrawableXOF >= 2000 ? String(maxWithdrawableXOF) : '2000');
      if (defaultPhone) setPhone(defaultPhone);
    }
  }, [visible, maxWithdrawableXOF, defaultPhone]);

  const handleConfirm = async () => {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 2000) {
      Alert.alert('Montant invalide', 'Le seuil minimum de retrait est de 2 000 FCFA.');
      return;
    }
    if (parsedAmount > maxWithdrawableXOF) {
      Alert.alert(
        'Solde insuffisant',
        `Votre solde disponible est de ${maxWithdrawableXOF.toLocaleString('fr-FR')} FCFA.`
      );
      return;
    }
    if (!phone.trim() || phone.trim().length < 6) {
      Alert.alert('Numéro requis', 'Veuillez renseigner votre numéro Mobile Money.');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        amountXOF: parsedAmount,
        phoneNumber: phone.trim(),
        paymentMethod: operator,
      });
      onClose();
    } catch (e: any) {
      Alert.alert('Échec du retrait', e?.message || 'Impossible de soumettre la demande.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Retrait Mobile Money</Text>
          <Text style={styles.subtitle}>
            Disponible : {maxWithdrawableXOF.toLocaleString('fr-FR')} FCFA (Seuil min. 2 000 F CFA)
          </Text>

          <Text style={styles.label}>Opérateur</Text>
          <View style={styles.operatorRow}>
            {OPERATORS.map((op) => {
              const active = operator === op.id;
              return (
                <TouchableOpacity
                  key={op.id}
                  style={[styles.opBtn, active && styles.opBtnActive]}
                  onPress={() => setOperator(op.id)}
                >
                  <Text style={[styles.opText, active && styles.opTextActive]}>{op.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Montant (FCFA)</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="500"
            placeholderTextColor="#6B7280"
          />

          <Text style={styles.label}>Numéro bénéficiaire</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+226 70 00 00 00"
            placeholderTextColor="#6B7280"
          />

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={loading}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitBtn} onPress={handleConfirm} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitText}>Confirmer</Text>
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
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#121316',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  title: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    color: CashPlayColors.primaryLight,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 16,
  },
  label: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  operatorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  opBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
  },
  opBtnActive: {
    borderColor: CashPlayColors.primary,
    backgroundColor: 'rgba(0, 138, 59, 0.16)',
  },
  opText: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '700',
  },
  opTextActive: {
    color: '#FFF',
  },
  input: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFF',
    fontSize: 14,
    marginBottom: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: '#18181B',
    alignItems: 'center',
  },
  cancelText: {
    color: '#D4D4D8',
    fontWeight: '700',
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFF',
    fontWeight: '800',
  },
});
