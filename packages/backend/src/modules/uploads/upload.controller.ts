import { Router, Response } from 'express';
import { uploadService } from './upload.service';
import { requireAuth, AuthRequest } from '../auth/auth.middleware';

export const uploadRouter = Router();

uploadRouter.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { dataUri, resourceType, folder } = req.body;
    if (!dataUri) {
      res.status(400).json({ error: 'Fichier manquant' });
      return;
    }
    const result = await uploadService.uploadAsset({ dataUri, resourceType, folder });
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
