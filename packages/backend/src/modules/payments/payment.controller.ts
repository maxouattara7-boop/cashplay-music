import { Router, Request, Response } from 'express';
import { paymentService } from './payment.service';
import { requireAuth, AuthRequest } from '../auth/auth.middleware';

export const paymentRouter = Router();

// Initiation du paiement SasPay (Checkout hébergé)
paymentRouter.post('/initiate', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await paymentService.initiatePayment({
      userId: req.user!.userId,
      ...req.body,
    });
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Vérification du statut d'une commande (polling / retour de paiement)
paymentRouter.get('/orders/:orderId/status', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const orderId = Array.isArray(req.params.orderId) ? req.params.orderId[0] : req.params.orderId;
    const result = await paymentService.getOrderStatus(orderId, req.user!.userId);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Vérification de disponibilité du Webhook (ping GET/HEAD)
paymentRouter.get('/webhook', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true, service: 'cashplay-saspay-webhook' });
});

// Réception du Webhook SasPay
paymentRouter.post('/webhook', async (req: Request, res: Response) => {
  try {
    const rawBody = (req as any).rawBody || JSON.stringify(req.body || {});
    const signatureHeader = req.header('X-Webhook-Signature') || req.header('x-webhook-signature');
    const timestampHeader = req.header('X-Webhook-Timestamp') || req.header('x-webhook-timestamp');
    const eventHeader = req.header('X-Webhook-Event') || req.header('x-webhook-event');

    const result = await paymentService.handleWebhook({
      rawBody,
      payload: req.body,
      signatureHeader,
      timestampHeader,
      eventHeader,
    });
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});
