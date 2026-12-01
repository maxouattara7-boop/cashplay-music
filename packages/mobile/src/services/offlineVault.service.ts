export interface OfflineTrackMetadata {
  trackId: string;
  title: string;
  artistName: string;
  durationSeconds: number;
  priceXOF: number;
  coverUrl?: string;
  downloadedAt: string;
  encryptedFilePath: string;
  fileSizeBytes: number;
}

export interface VaultStorageAdapter {
  getVaultDir(): string;
  ensureDir(): Promise<void>;
  writeBase64(path: string, base64Data: string): Promise<void>;
  readBase64(path: string): Promise<string | null>;
  deleteFile(path: string): Promise<void>;
  writeText(path: string, content: string): Promise<void>;
  readText(path: string): Promise<string | null>;
}

const APP_SECRET = 'CASHPLAY_MUSIC_OFFLINE_PROTECTED_KEY_2026_BURKINA';

/**
 * Dérive une clé de 32 octets compatible React Native et Node sans dépendre de `node:crypto`.
 */
function deriveKeyBytes(secret: string): Uint8Array {
  const key = new Uint8Array(32);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < secret.length; i++) {
    const c = secret.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 = (h2 + c + (h2 << 6) + (h2 >> 2)) >>> 0;
  }
  for (let i = 0; i < 32; i++) {
    const mix = Math.imul(h1 ^ (i * 31), 0x45d9f3b) ^ Math.imul(h2 + i, 0x27d4eb2f);
    key[i] = ((mix >>> ((i % 4) * 8)) ^ (secret.charCodeAt(i % secret.length) + i)) & 0xff;
  }
  return key;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    result += chars[(triplet >> 18) & 0x3f];
    result += chars[(triplet >> 12) & 0x3f];
    result += i + 1 < bytes.length ? chars[(triplet >> 6) & 0x3f] : '=';
    result += i + 2 < bytes.length ? chars[triplet & 0x3f] : '=';
  }
  return result;
}

function base64ToUint8(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/=+$/, '');
  const len = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(len);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = chars.indexOf(clean[i]);
    const c1 = chars.indexOf(clean[i + 1]);
    const c2 = i + 2 < clean.length ? chars.indexOf(clean[i + 2]) : 0;
    const c3 = i + 3 < clean.length ? chars.indexOf(clean[i + 3]) : 0;
    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (p < len) out[p++] = (triplet >> 16) & 0xff;
    if (p < len) out[p++] = (triplet >> 8) & 0xff;
    if (p < len) out[p++] = triplet & 0xff;
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function toBytes(input: Uint8Array | ArrayBuffer): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function createExpoFileSystemAdapter(): VaultStorageAdapter | null {
  try {
    // Chargement paresseux uniquement dans le runtime React Native / Expo
    if (typeof navigator === 'undefined' || navigator.product !== 'ReactNative') {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const FileSystem = require('expo-file-system');
    const baseDir = FileSystem.documentDirectory;
    if (!baseDir) return null;
    const vaultDir = `${baseDir}cashplay_vault/`;

    return {
      getVaultDir: () => vaultDir,
      ensureDir: async () => {
        const info = await FileSystem.getInfoAsync(vaultDir);
        if (!info.exists) {
          await FileSystem.makeDirectoryAsync(vaultDir, { intermediates: true });
        }
      },
      writeBase64: async (path, base64Data) => {
        await FileSystem.writeAsStringAsync(path, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
      },
      readBase64: async (path) => {
        const info = await FileSystem.getInfoAsync(path);
        if (!info.exists) return null;
        return FileSystem.readAsStringAsync(path, {
          encoding: FileSystem.EncodingType.Base64,
        });
      },
      deleteFile: async (path) => {
        const info = await FileSystem.getInfoAsync(path);
        if (info.exists) {
          await FileSystem.deleteAsync(path, { idempotent: true });
        }
      },
      writeText: async (path, content) => {
        await FileSystem.writeAsStringAsync(path, content, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      },
      readText: async (path) => {
        const info = await FileSystem.getInfoAsync(path);
        if (!info.exists) return null;
        return FileSystem.readAsStringAsync(path, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      },
    };
  } catch {
    return null;
  }
}

export class OfflineVaultService {
  private static instance: OfflineVaultService;
  private vaultKey: Uint8Array;
  private inMemoryStorage: Map<string, Uint8Array> = new Map();
  private registry: Map<string, OfflineTrackMetadata> = new Map();
  private adapter: VaultStorageAdapter | null;
  private initialized = false;

  constructor(adapter?: VaultStorageAdapter | null) {
    this.vaultKey = deriveKeyBytes(APP_SECRET);
    this.adapter = adapter !== undefined ? adapter : createExpoFileSystemAdapter();
  }

  public static getInstance(): OfflineVaultService {
    if (!OfflineVaultService.instance) {
      OfflineVaultService.instance = new OfflineVaultService();
    }
    return OfflineVaultService.instance;
  }

  /**
   * Initialise la clé SHA-256 via `expo-crypto` et recharge l'index local (.cpm) depuis le sandbox privé.
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const ExpoCrypto = require('expo-crypto');
        if (ExpoCrypto?.digestStringAsync && ExpoCrypto?.CryptoDigestAlgorithm?.SHA256) {
          const hex = await ExpoCrypto.digestStringAsync(
            ExpoCrypto.CryptoDigestAlgorithm.SHA256,
            APP_SECRET
          );
          if (hex) {
            this.vaultKey = hexToBytes(hex);
          }
        }
      }
    } catch {
      // Conserve la dérivation locale déterministe si expo-crypto est indisponible
    }

    if (this.adapter) {
      await this.adapter.ensureDir();
      const indexJson = await this.adapter.readText(`${this.adapter.getVaultDir()}index.json`);
      if (indexJson) {
        try {
          const items: OfflineTrackMetadata[] = JSON.parse(indexJson);
          for (const item of items) {
            this.registry.set(item.trackId, item);
          }
        } catch {
          // Index corrompu ignoré
        }
      }
    }

    this.initialized = true;
  }

  private async persistRegistry(): Promise<void> {
    if (!this.adapter) return;
    await this.adapter.ensureDir();
    const list = Array.from(this.registry.values());
    await this.adapter.writeText(`${this.adapter.getVaultDir()}index.json`, JSON.stringify(list));
  }

  /**
   * Chiffre et scelle le morceau audio dans le coffre-fort hors-ligne (.cpm)
   * Protège contre le piratage, l'export MP3 sauvage ou le partage Bluetooth/WhatsApp
   */
  async storeEncryptedTrack(
    trackId: string,
    meta: {
      title: string;
      artistName: string;
      durationSeconds: number;
      priceXOF: number;
      coverUrl?: string;
    },
    rawAudioBytes: Uint8Array | ArrayBuffer
  ): Promise<string> {
    if (!this.initialized && this.adapter) {
      await this.init();
    }
    const encryptedBytes = this.encryptAudioBytes(toBytes(rawAudioBytes));
    const vaultDir = this.adapter
      ? this.adapter.getVaultDir()
      : '/data/user/0/africa.cashplay.music/files/vault/';
    const targetPath = `${vaultDir}${trackId}.cpm`;

    this.inMemoryStorage.set(trackId, encryptedBytes);
    if (this.adapter) {
      await this.adapter.ensureDir();
      await this.adapter.writeBase64(targetPath, uint8ToBase64(encryptedBytes));
    }

    const record: OfflineTrackMetadata = {
      trackId,
      title: meta.title,
      artistName: meta.artistName,
      durationSeconds: meta.durationSeconds,
      priceXOF: meta.priceXOF,
      coverUrl: meta.coverUrl,
      downloadedAt: new Date().toISOString(),
      encryptedFilePath: targetPath,
      fileSizeBytes: encryptedBytes.length,
    };

    this.registry.set(trackId, record);
    await this.persistRegistry();
    return targetPath;
  }

  /**
   * Télécharge le flux audio depuis l'API/CDN, le chiffre et le scelle en local (.cpm).
   */
  async downloadAndEncryptTrack(
    trackId: string,
    audioStreamUrl: string,
    meta: {
      title: string;
      artistName: string;
      durationSeconds: number;
      priceXOF: number;
      coverUrl?: string;
    }
  ): Promise<OfflineTrackMetadata> {
    const response = await fetch(audioStreamUrl);
    if (!response.ok) {
      throw new Error(`Impossible de télécharger le titre (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    await this.storeEncryptedTrack(trackId, meta, new Uint8Array(arrayBuffer));
    const record = this.registry.get(trackId);
    if (!record) {
      throw new Error('Échec de sauvegarde hors-ligne');
    }
    return record;
  }

  /**
   * Vérifie si un titre est disponible en mode hors-ligne
   */
  isDownloaded(trackId: string): boolean {
    return this.registry.has(trackId);
  }

  /**
   * Récupère le contenu brut chiffré stocké sur disque (illisible par un lecteur MP3 ordinaire)
   */
  getRawEncryptedBytes(trackId: string): Uint8Array {
    const data = this.inMemoryStorage.get(trackId);
    if (!data) throw new Error('Titre introuvable dans le coffre-fort');
    return typeof Buffer !== 'undefined' ? Buffer.from(data) : data;
  }

  /**
   * Charge et déchiffre le morceau depuis le stockage (mémoire ou sandbox Expo) pour lecture in-app.
   */
  async loadDecryptedBytesAsync(trackId: string): Promise<Uint8Array> {
    await this.init();
    const inMem = this.inMemoryStorage.get(trackId);
    if (inMem) {
      return this.decryptAudioBytes(inMem);
    }

    const meta = this.registry.get(trackId);
    if (!meta || !this.adapter) {
      throw new Error('Titre introuvable dans le coffre-fort');
    }

    const base64 = await this.adapter.readBase64(meta.encryptedFilePath);
    if (!base64) {
      throw new Error('Fichier .cpm introuvable sur le stockage local');
    }
    const encrypted = base64ToUint8(base64);
    this.inMemoryStorage.set(trackId, encrypted);
    return this.decryptAudioBytes(encrypted);
  }

  /**
   * Déchiffre le flux audio en mémoire pour le lecteur natif de l'application CashPlay
   */
  getDecryptedBytes(trackId: string): Uint8Array {
    const encrypted = this.getRawEncryptedBytes(trackId);
    const decrypted = this.decryptAudioBytes(encrypted);
    return typeof Buffer !== 'undefined' ? Buffer.from(decrypted) : decrypted;
  }

  /**
   * Liste tous les titres téléchargés pour écoute en mode hors-ligne (mode avion)
   */
  getOfflineTracks(): OfflineTrackMetadata[] {
    return Array.from(this.registry.values());
  }

  /**
   * Supprime un morceau du stockage hors-ligne
   */
  async removeOfflineTrack(trackId: string): Promise<boolean> {
    const meta = this.registry.get(trackId);
    this.inMemoryStorage.delete(trackId);
    const deleted = this.registry.delete(trackId);
    if (this.adapter && meta) {
      await this.adapter.deleteFile(meta.encryptedFilePath);
      await this.persistRegistry();
    }
    return deleted;
  }

  /**
   * Espace total utilisé sur le téléphone (en octets)
   */
  getTotalStorageUsed(): number {
    let total = 0;
    for (const item of this.registry.values()) {
      total += item.fileSizeBytes;
    }
    return total;
  }

  /**
   * Algorithme de chiffrement / brouillage de flux avec clé dérivée
   */
  private encryptAudioBytes(raw: Uint8Array): Uint8Array {
    const output = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      output[i] = raw[i] ^ this.vaultKey[i % this.vaultKey.length] ^ 0xaa;
    }
    return output;
  }

  /**
   * Déchiffrement inverse
   */
  private decryptAudioBytes(encrypted: Uint8Array): Uint8Array {
    const output = new Uint8Array(encrypted.length);
    for (let i = 0; i < encrypted.length; i++) {
      output[i] = encrypted[i] ^ 0xaa ^ this.vaultKey[i % this.vaultKey.length];
    }
    return output;
  }
}

export const offlineVault = OfflineVaultService.getInstance();
