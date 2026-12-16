import crypto from 'crypto';
import { appConfig } from '../../config/env';

export interface SasPayCheckoutRequest {
  orderId: string;
  amount: number;
  currency: string;
  description: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  returnUrl?: string;
  metadata?: Record<string, any>;
}

export interface SasPayCheckoutResponse {
  success: boolean;
  sessionId: string;
  checkoutUrl: string;
  slug?: string;
  status: string;
  mode: 'live' | 'sandbox';
}

export interface SasPaySessionStatusResponse {
  id: string;
  slug?: string;
  status: string; // PENDING | PAID | CANCELLED | EXPIRED
  transaction_id?: string | null;
  transaction_status?: string | null; // PENDING | SUCCESS | FAILED | CANCELLED
  transaction_reference?: string | null;
}

const WEBHOOK_TOLERANCE_SECONDS = 300;

export class SasPayClient {
  public get baseUrl(): string {
    return appConfig.saspay.baseUrl.replace(/\/+$/, '');
  }

  public get apiKey(): string {
    return appConfig.saspay.apiKey;
  }

  public get webhookSecret(): string {
    return appConfig.saspay.webhookSecret;
  }

  public get isLiveConfigured(): boolean {
    return Boolean(this.apiKey && appConfig.environment !== 'test');
  }

  /**
   * Création d'une session de checkout hébergée SasPay (POST /checkout-sessions/)
   */
  async createCheckoutSession(request: SasPayCheckoutRequest): Promise<SasPayCheckoutResponse> {
    if (!this.isLiveConfigured) {
      const sessionId = `SAS-TEST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      return {
        success: true,
        sessionId,
        checkoutUrl: `${this.baseUrl}/checkout/${sessionId}?orderId=${request.orderId}&amount=${request.amount}`,
        status: 'PENDING',
        mode: 'sandbox',
      };
    }

    const payload: Record<string, any> = {
      amount: Number(request.amount).toFixed(2),
      currency: request.currency || 'XOF',
      description: request.description,
      customer_email: request.customerEmail,
      customer_name: request.customerName,
      customer_phone: request.customerPhone || '',
      metadata: {
        orderId: request.orderId,
        ...(request.metadata || {}),
      },
    };

    if (request.returnUrl) {
      payload.return_url = request.returnUrl;
    }

    const response = await fetch(`${this.baseUrl}/checkout-sessions/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const raw: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg =
        raw?.error?.message ||
        raw?.message ||
        raw?.detail ||
        `Erreur SasPay (${response.status})`;
      throw new Error(msg);
    }

    const session = raw?.data ?? raw;
    if (!session?.id || !session?.checkout_url) {
      throw new Error('Réponse SasPay invalide : URL de paiement manquante');
    }

    return {
      success: true,
      sessionId: session.id,
      checkoutUrl: session.checkout_url,
      slug: session.slug,
      status: session.status || 'PENDING',
      mode: 'live',
    };
  }

  /**
   * Vérification du statut d'une session de checkout (GET /checkout-sessions/{id}/status/)
   */
  async getCheckoutSessionStatus(sessionId: string): Promise<SasPaySessionStatusResponse> {
    if (!this.isLiveConfigured) {
      return {
        id: sessionId,
        status: 'PENDING',
        transaction_status: 'PENDING',
      };
    }

    const response = await fetch(`${this.baseUrl}/checkout-sessions/${encodeURIComponent(sessionId)}/status/`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    const raw: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg =
        raw?.error?.message ||
        raw?.message ||
        raw?.detail ||
        `Erreur vérification SasPay (${response.status})`;
      throw new Error(msg);
    }

    return (raw?.data ?? raw) as SasPaySessionStatusResponse;
  }

  /**
   * Vérification cryptographique du Webhook SasPay (HMAC-SHA256 sur `${timestamp}.${rawBody}`)
   */
  verifyWebhookSignature(rawBody: string, signatureHeader?: string, timestampHeader?: string): boolean {
    if (!this.isLiveConfigured) {
      return Boolean(signatureHeader && signatureHeader.length > 5);
    }

    if (!this.webhookSecret || !signatureHeader || !timestampHeader || !rawBody) {
      return false;
    }

    const timestamp = Number(timestampHeader);
    if (!Number.isFinite(timestamp)) {
      return false;
    }

    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - timestamp) > WEBHOOK_TOLERANCE_SECONDS) {
      return false;
    }

    const expected = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(`${timestampHeader}.${rawBody}`)
      .digest('hex');

    const a = Buffer.from(signatureHeader.trim().toLowerCase());
    const b = Buffer.from(expected.toLowerCase());
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
}

export const saspayClient = new SasPayClient();
