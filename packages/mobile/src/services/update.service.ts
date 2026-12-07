import { Linking, Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

export const DEFAULT_VERSION_MANIFEST_URL =
  'https://github.com/maxouattara7-boop/cashplay-music/releases/latest/download/version.json';

export const DEFAULT_APK_DOWNLOAD_URL =
  'https://github.com/maxouattara7-boop/cashplay-music/releases/latest/download/cashplay-music.apk';

export interface AppUpdateManifest {
  version: string;
  buildNumber: number;
  commitSha?: string;
  releaseNotes?: string;
  apkUrl: string;
  publishedAt?: string;
}

export interface LocalBuildInfo {
  buildNumber: number;
  commitSha: string;
}

export function getLocalBuildInfo(): LocalBuildInfo {
  const rawBuild = process.env.EXPO_PUBLIC_BUILD_NUMBER || '';
  const parsed = Number.parseInt(rawBuild, 10);
  return {
    buildNumber: Number.isFinite(parsed) && parsed > 0 ? parsed : 0,
    commitSha: (process.env.EXPO_PUBLIC_COMMIT_SHA || '').trim(),
  };
}

export function isUpdateAvailable(
  local: LocalBuildInfo,
  remote: Partial<AppUpdateManifest> | null | undefined
): remote is AppUpdateManifest {
  if (!local.buildNumber || local.buildNumber <= 0) {
    return false;
  }
  if (!remote || typeof remote.buildNumber !== 'number' || !remote.apkUrl) {
    return false;
  }
  if (remote.buildNumber > local.buildNumber) {
    return true;
  }
  if (
    remote.buildNumber === local.buildNumber &&
    remote.commitSha &&
    local.commitSha &&
    remote.commitSha !== local.commitSha
  ) {
    return true;
  }
  return false;
}

export async function checkForAppUpdate(): Promise<AppUpdateManifest | null> {
  const local = getLocalBuildInfo();
  if (!local.buildNumber) {
    return null;
  }

  const manifestUrl =
    process.env.EXPO_PUBLIC_VERSION_MANIFEST_URL || DEFAULT_VERSION_MANIFEST_URL;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(`${manifestUrl}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as Partial<AppUpdateManifest>;
    if (!isUpdateAvailable(local, data)) {
      return null;
    }
    return {
      version: data.version || `1.0.${data.buildNumber}`,
      buildNumber: data.buildNumber,
      commitSha: data.commitSha,
      releaseNotes: data.releaseNotes,
      apkUrl: data.apkUrl || DEFAULT_APK_DOWNLOAD_URL,
      publishedAt: data.publishedAt,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function downloadAndInstallApk(
  apkUrl: string,
  onProgress?: (progress: number) => void
): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openURL(apkUrl);
    return;
  }

  const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!baseDir) {
    await Linking.openURL(apkUrl);
    return;
  }

  const destinationUri = `${baseDir}cashplay-music-update.apk`;
  await FileSystem.deleteAsync(destinationUri, { idempotent: true });

  const downloadResumable = FileSystem.createDownloadResumable(
    apkUrl,
    destinationUri,
    {},
    (downloadProgress) => {
      if (
        downloadProgress.totalBytesExpectedToWrite > 0 &&
        typeof onProgress === 'function'
      ) {
        const ratio =
          downloadProgress.totalBytesWritten /
          downloadProgress.totalBytesExpectedToWrite;
        onProgress(Math.max(0, Math.min(1, ratio)));
      }
    }
  );

  const result = await downloadResumable.downloadAsync();
  if (!result || !result.uri) {
    throw new Error('Téléchargement de la mise à jour interrompu.');
  }

  onProgress?.(1);
  const contentUri = await FileSystem.getContentUriAsync(result.uri);

  try {
    await IntentLauncher.startActivityAsync('android.intent.action.INSTALL_PACKAGE', {
      data: contentUri,
      flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
      type: 'application/vnd.android.package-archive',
    });
  } catch {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
      type: 'application/vnd.android.package-archive',
    });
  }
}
