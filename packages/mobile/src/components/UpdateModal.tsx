import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { CashPlayColors } from '../theme/colors';
import {
  AppUpdateManifest,
  downloadAndInstallApk,
} from '../services/update.service';

interface UpdateModalProps {
  updateInfo: AppUpdateManifest | null;
  onDismiss: () => void;
}

export function UpdateModal({ updateInfo, onDismiss }: UpdateModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!updateInfo) {
    return null;
  }

  const percent = Math.round(progress * 100);

  const handleUpdatePress = async () => {
    setErrorMessage(null);
    setIsDownloading(true);
    setProgress(0);
    try {
      await downloadAndInstallApk(updateInfo.apkUrl, (ratio) => {
        setProgress(ratio);
      });
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          "Impossible de lancer l'installation automatique. Autorisez les sources inconnues ou utilisez le lien direct."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Modal
      visible={Boolean(updateInfo)}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isDownloading) onDismiss();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>NOUVELLE VERSION</Text>
          </View>

          <Text style={styles.title}>Mise à jour disponible</Text>
          <Text style={styles.versionLine}>
            CashPlay Music v{updateInfo.version} (Build #{updateInfo.buildNumber})
          </Text>

          <Text style={styles.description}>
            Une nouvelle version de CashPlay Music est prête. Mettez à jour
            directement depuis l&apos;application sans perdre vos données ni votre
            session.
          </Text>

          {updateInfo.releaseNotes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Nouveautés :</Text>
              <Text style={styles.notesText} numberOfLines={4}>
                {updateInfo.releaseNotes}
              </Text>
            </View>
          ) : null}

          {isDownloading ? (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <ActivityIndicator size="small" color={CashPlayColors.primary} />
                <Text style={styles.progressText}>
                  Téléchargement en cours... {percent}%
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${percent}%` }]} />
              </View>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
              <TouchableOpacity
                style={styles.fallbackLink}
                onPress={() => Linking.openURL(updateInfo.apkUrl)}
              >
                <Text style={styles.fallbackLinkText}>
                  Ouvrir dans le navigateur
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.laterButton,
                isDownloading && styles.disabledButton,
              ]}
              onPress={onDismiss}
              disabled={isDownloading}
            >
              <Text style={styles.laterText}>Plus tard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.updateButton,
                isDownloading && styles.disabledButton,
              ]}
              onPress={handleUpdatePress}
              disabled={isDownloading}
            >
              <Text style={styles.updateText}>
                {isDownloading ? 'Téléchargement...' : 'Mettre à jour'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: CashPlayColors.surface,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 138, 59, 0.18)',
    borderColor: CashPlayColors.primary,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  badgeText: {
    color: CashPlayColors.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  title: {
    color: CashPlayColors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  versionLine: {
    color: CashPlayColors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    color: CashPlayColors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  notesBox: {
    backgroundColor: CashPlayColors.background,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
    marginBottom: 14,
  },
  notesLabel: {
    color: CashPlayColors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  notesText: {
    color: CashPlayColors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  progressSection: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  progressText: {
    color: CashPlayColors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    height: 8,
    backgroundColor: CashPlayColors.background,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: CashPlayColors.primary,
    borderRadius: 999,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 12,
    lineHeight: 17,
  },
  fallbackLink: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  fallbackLinkText: {
    color: CashPlayColors.primary,
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  laterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CashPlayColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: {
    color: CashPlayColors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  updateButton: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: CashPlayColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
