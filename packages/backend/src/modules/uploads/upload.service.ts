import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const execFileAsync = promisify(execFile);

export interface CloudUploadInput {
  dataUri: string;
  resourceType?: 'image' | 'video' | 'auto';
  folder?: string;
}

export class UploadService {
  /**
   * Découpe automatiquement un extrait de 30s si ffmpeg est disponible sur le serveur.
   */
  async extract30sPreviewIfAvailable(audioDataUri: string): Promise<string | null> {
    try {
      const match = audioDataUri.match(/^data:(audio\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) return null;

      const tmpDir = os.tmpdir();
      const inputPath = path.join(tmpDir, `cashplay-in-${Date.now()}.mp3`);
      const outputPath = path.join(tmpDir, `cashplay-preview-${Date.now()}.mp3`);
      await fs.writeFile(inputPath, Buffer.from(match[2], 'base64'));

      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        inputPath,
        '-t',
        '30',
        '-acodec',
        'copy',
        outputPath,
      ]);

      const previewBytes = await fs.readFile(outputPath);
      await fs.unlink(inputPath).catch(() => null);
      await fs.unlink(outputPath).catch(() => null);
      return `data:${match[1]};base64,${previewBytes.toString('base64')}`;
    } catch {
      return null;
    }
  }

  /**
   * Upload vers Cloudinary si configuré, sinon retourne le data URI / URL sécurisée.
   */
  async uploadAsset(input: CloudUploadInput): Promise<{ url: string; previewUrl?: string; storage: 'cloudinary' | 'inline' }> {
    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
    const resourceType = input.resourceType || 'auto';
    const folder = input.folder || 'cashplay';

    let previewUrl: string | undefined;
    if (resourceType === 'video' || input.dataUri.startsWith('data:audio/')) {
      const cut = await this.extract30sPreviewIfAvailable(input.dataUri);
      if (cut) previewUrl = cut;
    }

    if (!cloudName || !apiKey || !apiSecret) {
      return { url: input.dataUri, previewUrl, storage: 'inline' };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    const body = new URLSearchParams({
      file: input.dataUri,
      api_key: apiKey,
      timestamp: String(timestamp),
      folder,
      signature,
    });

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      }
    );

    const data: any = await res.json();
    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || 'Échec upload Cloudinary');
    }

    let cloudPreviewUrl = previewUrl;
    if (previewUrl) {
      const pBody = new URLSearchParams({
        file: previewUrl,
        api_key: apiKey,
        timestamp: String(timestamp),
        folder: `${folder}/previews`,
        signature: crypto
          .createHash('sha1')
          .update(`folder=${folder}/previews&timestamp=${timestamp}${apiSecret}`)
          .digest('hex'),
      });
      const pRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: pBody.toString(),
        }
      ).catch(() => null);
      const pData: any = pRes ? await pRes.json().catch(() => null) : null;
      if (pData?.secure_url) cloudPreviewUrl = pData.secure_url;
    }

    return { url: data.secure_url, previewUrl: cloudPreviewUrl, storage: 'cloudinary' };
  }
}

export const uploadService = new UploadService();
