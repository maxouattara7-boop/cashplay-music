import { prisma } from '../../database/prisma.service';
import { saspayClient } from './saspay.client';
import { appConfig } from '../../config/env';
import { PaymentStatus } from '@prisma/client';

export interface InitiatePaymentDTO {
  userId: string;
  trackId?: string;
  releaseId?: string;
  adBannerId?: string;
  playlistId?: string;
  isLabelSubscription?: boolean;
  customAmountXOF?: number; // Pour Achat Fan VIP
  paymentMethod?: string; // ORANGE_MONEY, MOOV_MONEY, WAVE, CARD, SASPAY_CHECKOUT
  customerPhone?: string;
  customerEmail?: string;
  customerName?: string;
  returnUrl?: string;
}

export interface HandleWebhookInput {
  rawBody: string;
  payload: any;
  signatureHeader?: string;
  timestampHeader?: string;
  eventHeader?: string;
}

export class PaymentService {
  /**
   * Initialisation d'une commande et création de la session SasPay Checkout
   */
  async initiatePayment(data: InitiatePaymentDTO) {
    let amountXOF = 0;
    let isVipPurchase = false;
    let description = 'Paiement CashPlay Music';

    if (data.trackId) {
      const track = await prisma.track.findUnique({ where: { id: data.trackId } });
      if (!track) throw new Error('Morceau introuvable');
      if (data.customAmountXOF !== undefined && data.customAmountXOF !== null) {
        const vipAmount = Math.round(Number(data.customAmountXOF));
        if (Number.isNaN(vipAmount) || vipAmount < track.priceXOF) {
          throw new Error(
            `Le montant Achat Fan VIP doit être au moins égal à ${track.priceXOF} FCFA`
          );
        }
        amountXOF = vipAmount;
        isVipPurchase = true;
        description = `Achat Fan VIP : ${track.title}`;
      } else {
        amountXOF = track.priceXOF;
        description = `Achat titre : ${track.title}`;
      }
    } else if (data.releaseId) {
      const release = await prisma.release.findUnique({ where: { id: data.releaseId } });
      if (!release) throw new Error('Sortie introuvable');
      amountXOF = release.distributionFeeXOF;
      description = `Frais de distribution : ${release.title}`;
    } else if (data.adBannerId) {
      const ad = await prisma.adBanner.findUnique({ where: { id: data.adBannerId } });
      if (!ad) throw new Error('Campagne publicitaire introuvable');
      amountXOF = ad.amountXOF || ad.daysCount * appConfig.pricing.adDailyFeeXOF;
      description = `Campagne publicitaire (${ad.daysCount} jour${ad.daysCount > 1 ? 's' : ''})`;
    } else if (data.playlistId) {
      const playlist = await prisma.playlist.findUnique({ where: { id: data.playlistId } });
      if (!playlist) throw new Error('Playlist introuvable');
      amountXOF = Math.min(2000, playlist.priceXOF || 2000);
      description = `Playlist 7 jours : ${playlist.title}`;
    } else if (data.isLabelSubscription) {
      amountXOF = appConfig.pricing.labelAnnualSubscription; // 15 000 FCFA
      description = 'Abonnement annuel Label CashPlay Music';
    } else {
      throw new Error('Cible de paiement non spécifiée');
    }

    const user = await prisma.user
      .findUnique({
        where: { id: data.userId },
        select: { email: true, fullName: true, phone: true },
      })
      .catch(() => null);

    const paymentMethod = data.paymentMethod || 'SASPAY_CHECKOUT';
    const order = await prisma.order.create({
      data: {
        userId: data.userId,
        trackId: data.trackId,
        releaseId: data.releaseId,
        adBannerId: data.adBannerId,
        playlistId: data.playlistId,
        amountXOF,
        isVipPurchase,
        paymentMethod,
        status: PaymentStatus.PENDING,
      },
    });

    const sasResponse = await saspayClient.createCheckoutSession({
      orderId: order.id,
      amount: amountXOF,
      currency: appConfig.currency,
      description,
      customerEmail: data.customerEmail || user?.email || 'client@cashplay.africa',
      customerName: data.customerName || user?.fullName || 'Client CashPlay',
      customerPhone: data.customerPhone || user?.phone || '',
      returnUrl: data.returnUrl,
      metadata: {
        orderId: order.id,
        userId: data.userId,
        trackId: data.trackId || null,
        releaseId: data.releaseId || null,
        isLabelSubscription: Boolean(data.isLabelSubscription),
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { providerRef: sasResponse.sessionId },
    });

    return {
      orderId: order.id,
      sessionId: sasResponse.sessionId,
      amountXOF,
      currency: appConfig.currency,
      paymentUrl: sasResponse.checkoutUrl,
      mode: sasResponse.mode,
    };
  }

  /**
   * Validation idempotente d'une commande payée
   */
  private async completeOrder(order: any) {
    if (order.status === PaymentStatus.COMPLETED) {
      return { received: true, status: PaymentStatus.COMPLETED, message: 'Déjà traité' };
    }

    await prisma.order.update({
      where: { id: order.id },
      data: { status: PaymentStatus.COMPLETED },
    });

    if (order.trackId && order.track) {
      const existingPurchase = await prisma.purchasedTrack.findUnique({
        where: {
          userId_trackId: {
            userId: order.userId,
            trackId: order.trackId,
          },
        },
      });

      if (!existingPurchase) {
        await prisma.purchasedTrack.create({
          data: {
            userId: order.userId,
            trackId: order.trackId,
            pricePaid: order.amountXOF,
          },
        });
      }

      await prisma.track.update({
        where: { id: order.trackId },
        data: { saleCount: { increment: 1 } },
      });

      await prisma.user
        .update({
          where: { id: order.userId },
          data: { boostScore: { increment: (order as any).isVipPurchase ? 200 : 100 } },
        })
        .catch(() => null);

      if (order.track.artistId) {
        const creatorShare = Math.floor(
          (order.amountXOF * appConfig.commission.creatorPercent) / 100
        );

        let labelCredited = 0;
        if (order.track.releaseId) {
          const release = await prisma.release
            .findUnique({
              where: { id: order.track.releaseId },
              select: { labelId: true },
            })
            .catch(() => null);

          if (release?.labelId) {
            const relation = await prisma.labelArtistRelation
              .findFirst({
                where: { labelId: release.labelId, artistId: order.track.artistId },
                select: { labelSplitPct: true },
              })
              .catch(() => null);
            const labelPct = relation?.labelSplitPct ?? 30;
            labelCredited = Math.floor((creatorShare * labelPct) / 100);
            if (labelCredited > 0) {
              await prisma.labelProfile.update({
                where: { id: release.labelId },
                data: { withdrawableXOF: { increment: labelCredited } },
              });
            }
          }
        }

        const artistCredited = creatorShare - labelCredited;
        if (artistCredited > 0) {
          await prisma.artistProfile.update({
            where: { id: order.track.artistId },
            data: { withdrawableXOF: { increment: artistCredited } },
          });
        }
      }
    }

    if (order.releaseId) {
      await prisma.release.update({
        where: { id: order.releaseId },
        data: { isDistributionPaid: true },
      });
    }

    if (order.adBannerId) {
      await prisma.adBanner.update({
        where: { id: order.adBannerId },
        data: {
          isPaid: true,
          status: 'PENDING_VALIDATION',
          isApproved: false,
          isActive: false,
        },
      });
    }

    if (order.playlistId) {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await prisma.playlistPurchase.create({
        data: {
          userId: order.userId,
          playlistId: order.playlistId,
          amountXOF: order.amountXOF,
          expiresAt,
        },
      });

      const playlistTracks = await prisma.playlistTrack.findMany({
        where: { playlistId: order.playlistId },
        include: {
          track: {
            select: {
              artistId: true,
              release: { select: { labelId: true } },
            },
          },
        },
      });
      const uniqueArtistIds = Array.from(
        new Set(playlistTracks.map((pt) => pt.track?.artistId).filter(Boolean) as string[])
      );
      if (uniqueArtistIds.length > 0) {
        const creatorPool = Math.floor(
          (order.amountXOF * appConfig.commission.creatorPercent) / 100
        );
        const perArtistShare = Math.floor(creatorPool / uniqueArtistIds.length);
        if (perArtistShare > 0) {
          for (const artistId of uniqueArtistIds) {
            const labelId = playlistTracks.find(
              (pt) => pt.track?.artistId === artistId && pt.track?.release?.labelId
            )?.track?.release?.labelId;

            let labelCredited = 0;
            if (labelId) {
              const relation = await prisma.labelArtistRelation
                .findFirst({
                  where: { labelId, artistId },
                  select: { labelSplitPct: true },
                })
                .catch(() => null);
              const labelPct = relation?.labelSplitPct ?? 30;
              labelCredited = Math.floor((perArtistShare * labelPct) / 100);
              if (labelCredited > 0) {
                await prisma.labelProfile.update({
                  where: { id: labelId },
                  data: { withdrawableXOF: { increment: labelCredited } },
                });
              }
            }

            const artistCredited = perArtistShare - labelCredited;
            if (artistCredited > 0) {
              await prisma.artistProfile.update({
                where: { id: artistId },
                data: { withdrawableXOF: { increment: artistCredited } },
              });
            }
          }
        }
      }
    }

    if (
      !order.trackId &&
      !order.releaseId &&
      !order.adBannerId &&
      !order.playlistId &&
      order.amountXOF === appConfig.pricing.labelAnnualSubscription
    ) {
      const oneYearLater = new Date();
      oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
      await prisma.labelProfile.updateMany({
        where: { userId: order.userId },
        data: {
          isSubscriptionActive: true,
          subscriptionExpiresAt: oneYearLater,
        },
      });
    }

    return { received: true, status: PaymentStatus.COMPLETED };
  }

  /**
   * Vérification active du statut d'une commande (avec interrogation SasPay si PENDING)
   */
  async getOrderStatus(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        track: true,
        release: true,
      },
    });

    if (!order) {
      throw new Error('Commande introuvable');
    }
    if (order.userId !== userId) {
      throw new Error('Accès non autorisé à cette commande');
    }

    if (order.status === PaymentStatus.PENDING && order.providerRef && saspayClient.isLiveConfigured) {
      try {
        const sasStatus = await saspayClient.getCheckoutSessionStatus(order.providerRef);
        const sessionState = (sasStatus.status || '').toUpperCase();
        const txState = (sasStatus.transaction_status || '').toUpperCase();

        if (sessionState === 'PAID' || txState === 'SUCCESS' || txState === 'COMPLETED') {
          await this.completeOrder(order);
          return {
            orderId: order.id,
            status: PaymentStatus.COMPLETED,
            amountXOF: order.amountXOF,
          };
        }

        if (
          sessionState === 'CANCELLED' ||
          sessionState === 'EXPIRED' ||
          txState === 'FAILED' ||
          txState === 'CANCELLED'
        ) {
          await prisma.order.update({
            where: { id: order.id },
            data: { status: PaymentStatus.FAILED },
          });
          return {
            orderId: order.id,
            status: PaymentStatus.FAILED,
            amountXOF: order.amountXOF,
          };
        }
      } catch (err) {
        console.warn('Vérification SasPay temporairement indisponible:', (err as Error).message);
      }
    }

    return {
      orderId: order.id,
      status: order.status,
      amountXOF: order.amountXOF,
    };
  }

  /**
   * Traitement du Webhook SasPay
   */
  async handleWebhook(input: HandleWebhookInput) {
    const payload = input.payload || {};
    const eventType = String(payload.event || input.eventHeader || '').toLowerCase();
    const hasOrderRef = Boolean(
      payload?.orderId ||
        payload?.data?.orderId ||
        payload?.data?.metadata?.orderId ||
        payload?.data?.checkout_session_id ||
        payload?.data?.session_id
    );
    const isFinancialEvent =
      eventType.startsWith('transaction.') ||
      eventType.startsWith('settlement.') ||
      eventType.startsWith('wallet_transfer.') ||
      hasOrderRef;

    // Autoriser les pings de vérification / test lors de l'enregistrement du webhook (aucun impact financier)
    if (!isFinancialEvent || eventType === 'webhook.test') {
      return { received: true, status: 'TEST_OK' };
    }

    const signature = input.signatureHeader || payload.signature;
    const isValid = saspayClient.verifyWebhookSignature(
      input.rawBody,
      signature,
      input.timestampHeader
    );

    if (!isValid) {
      throw new Error('Signature webhook invalide');
    }

    const data = payload.data || payload;
    const orderId = data?.metadata?.orderId || data?.orderId || payload?.orderId;
    const providerRef = data?.checkout_session_id || data?.session_id || data?.id;
    const rawStatus = String(data?.status || payload?.status || '').toUpperCase();

    if (eventType === 'webhook.test') {
      return { received: true, status: 'TEST_OK' };
    }

    let order = orderId
      ? await prisma.order.findUnique({
          where: { id: orderId },
          include: { track: true, release: true },
        })
      : null;

    if (!order && providerRef) {
      order = await prisma.order.findUnique({
        where: { providerRef: String(providerRef) },
        include: { track: true, release: true },
      });
    }

    if (!order) {
      throw new Error('Commande introuvable');
    }

    if (order.status === PaymentStatus.COMPLETED) {
      return { received: true, status: order.status, message: 'Déjà traité' };
    }

    const isSuccess =
      eventType === 'transaction.success' ||
      rawStatus === 'SUCCESS' ||
      rawStatus === 'COMPLETED' ||
      rawStatus === 'PAID';

    if (isSuccess) {
      return this.completeOrder(order);
    }

    const isFailure =
      eventType === 'transaction.failed' ||
      eventType === 'transaction.cancelled' ||
      rawStatus === 'FAILED' ||
      rawStatus === 'CANCELLED';

    if (isFailure) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: PaymentStatus.FAILED },
      });
      return { received: true, status: PaymentStatus.FAILED };
    }

    return { received: true, status: order.status };
  }
}

export const paymentService = new PaymentService();
