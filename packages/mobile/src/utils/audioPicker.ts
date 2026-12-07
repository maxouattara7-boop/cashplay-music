import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { mobileApi } from '../services/api.service';

export async function pickAndUploadAudioFile(
  token: string
): Promise<{ url: string; fileName: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  const base64 = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const mimeType =
    asset.mimeType ||
    (asset.name?.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg');
  const dataUri = `data:${mimeType};base64,${base64}`;

  const uploaded = await mobileApi.uploadAudioDataUri(token, dataUri);
  return {
    url: uploaded.url,
    fileName: asset.name || 'audio.mp3',
  };
}
