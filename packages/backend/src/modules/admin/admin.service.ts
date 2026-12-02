import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';
import { PayoutStatus, ReleaseStatus, DspDeliveryStatus, UserRole } from '@prisma/client';

export class AdminService {
  async logAudit(
    adminId: string | undefined,
    action: string,
    targetType: string,
    targetId: string,
    details?: string
  ) {
    if (!adminId || !prisma.adminAuditLog) return;
    try {
      await prisma.adminAuditLog.create({
        data: { adminId, action, targetType, targetId, details },
      });
    } catch {
      // Ne bloque pas la transaction si le modèle n'est pas mocké dans les tests unitaires
    }
  }

  /**
   * Statistiques et indicateurs financiers globaux de la plateforme
   */
  async getGlobalStats() {
    const ordersAgg = await prisma.order.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amountXOF: true },
    });

    const totalSalesXOF = ordersAgg._sum.amountXOF || 0;
    const platformCommissionXOF = Math.floor(
      (totalSalesXOF * appConfig.commission.platformPercent) / 100
    );
    const creatorRoyaltiesXOF = Math.floor(
      (totalSalesXOF * appConfig.commission.creatorPercent) / 100
    );

    const totalUsers = await prisma.user.count();
    const totalArtists = await prisma.artistProfile.count();
    const totalLabels = await prisma.labelProfile.count();
    const totalReleases = await prisma.release.count();

    return {
      totalSalesXOF,
      platformCommissionXOF, // 20% marge CashPlay
      creatorRoyaltiesXOF, // 80% ayants droit
      totalUsers,
      totalArtists,
      totalLabels,
      totalReleases,
      currency: appConfig.currency,
    };
  }

  /**
   * Liste des sorties en attente de modération
   */
  async getPendingReleases() {
    return prisma.release.findMany({
      where: { status: ReleaseStatus.PENDING_REVIEW },
      include: {
        artist: true,
        label: true,
        tracks: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Liste complète des projets (tous statuts) pour le back-office
   */
  async getAllReleases(statusFilter?: ReleaseStatus) {
    return prisma.release.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
      include: {
        artist: true,
        label: true,
        tracks: { orderBy: { trackNumber: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Modération d'un projet (Approuver, Rejeter ou Suspendre)
   */
  async moderateRelease(
    adminId: string,
    releaseId: string,
    payload: { status: ReleaseStatus; moderationNote?: string; upc?: string }
  ) {
    const release = await prisma.release.findUnique({ where: { id: releaseId } });
    if (!release) {
      throw new Error('Sortie introuvable');
    }

    const updated = await prisma.release.update({
      where: { id: releaseId },
      data: {
        status: payload.status,
        moderationNote: payload.moderationNote ?? release.moderationNote,
        upc: payload.upc ?? release.upc,
      },
      include: { artist: true, label: true, tracks: true },
    });

    await this.logAudit(
      adminId,
      `RELEASE_${payload.status}`,
      'RELEASE',
      releaseId,
      payload.moderationNote || updated.title
    );

    return updated;
  }

  /**
   * Suppression définitive d'une œuvre (Single, EP ou Album) et de ses pistes
   */
  async deleteRelease(adminId: string, releaseId: string) {
    const release = await prisma.release.findUnique({ where: { id: releaseId } });
    if (!release) {
      throw new Error('Sortie introuvable');
    }

    await prisma.release.delete({ where: { id: releaseId } });

    await this.logAudit(adminId, 'RELEASE_DELETED', 'RELEASE', releaseId, release.title);

    return { deleted: true, id: releaseId, title: release.title };
  }

  /**
   * Suivi et mise à jour de la livraison vers les +150 DSPs (Spotify, Apple Music, Boomplay...)
   */
  async updateReleaseDspStatus(
    adminId: string,
    releaseId: string,
    payload: { dspStatus: DspDeliveryStatus; upc?: string }
  ) {
    const release = await prisma.release.findUnique({ where: { id: releaseId } });
    if (!release) {
      throw new Error('Sortie introuvable');
    }

    const updated = await prisma.release.update({
      where: { id: releaseId },
      data: {
        dspStatus: payload.dspStatus,
        upc: payload.upc ?? release.upc,
      },
      include: { artist: true, label: true, tracks: true },
    });

    await this.logAudit(
      adminId,
      `DSP_${payload.dspStatus}`,
      'RELEASE',
      releaseId,
      payload.upc ? `UPC: ${payload.upc}` : updated.title
    );

    return updated;
  }

  /**
   * Liste des demandes de retraits Mobile Money
   */
  async getAllPayouts() {
    return prisma.payout.findMany({
      include: {
        artist: { select: { stageName: true } },
        label: { select: { labelName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Traitement d'un retrait Mobile Money
   */
  async processPayout(
    payoutId: string,
    action: 'APPROVE' | 'REJECT',
    reason?: string,
    adminId?: string
  ) {
    const payout = await prisma.payout.findUnique({
      where: { id: payoutId },
    });

    if (!payout) {
      throw new Error('Demande de retrait introuvable');
    }

    if (payout.status !== PayoutStatus.PENDING) {
      throw new Error('Cette demande a déjà été traitée');
    }

    if (action === 'APPROVE') {
      const updated = await prisma.payout.update({
        where: { id: payoutId },
        data: {
          status: PayoutStatus.PAID,
          processedAt: new Date(),
        },
      });
      await this.logAudit(adminId, 'PAYOUT_APPROVED', 'PAYOUT', payoutId, `${payout.amountXOF} XOF`);
      return updated;
    } else {
      // Si rejet, recréditer immédiatement le solde
      if (payout.artistId) {
        await prisma.artistProfile.update({
          where: { id: payout.artistId },
          data: { withdrawableXOF: { increment: payout.amountXOF } },
        });
      } else if (payout.labelId) {
        await prisma.labelProfile.update({
          where: { id: payout.labelId },
          data: { withdrawableXOF: { increment: payout.amountXOF } },
        });
      }

      const updated = await prisma.payout.update({
        where: { id: payoutId },
        data: {
          status: PayoutStatus.REJECTED,
          rejectionReason: reason || 'Retrait rejeté par la modération',
          processedAt: new Date(),
        },
      });
      await this.logAudit(
        adminId,
        'PAYOUT_REJECTED',
        'PAYOUT',
        payoutId,
        reason || 'Rejet administrateur'
      );
      return updated;
    }
  }

  /**
   * Journal complet des commandes & paiements SasPay
   */
  async getAllOrders() {
    return prisma.order.findMany({
      include: {
        user: { select: { fullName: true, email: true, phone: true } },
        track: { select: { title: true } },
        release: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Supervision des comptes (Auditeurs, Artistes, Labels, Admins)
   */
  async getAllUsers(filters?: { role?: UserRole; search?: string }) {
    const where: any = {};
    if (filters?.role) {
      where.role = filters.role;
    }
    if (filters?.search) {
      where.OR = [
        { fullName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        createdAt: true,
        artistProfile: {
          select: {
            id: true,
            stageName: true,
            isClaimed: true,
            isVerifiedArtist: true,
            cardPhotoUrl: true,
            withdrawableXOF: true,
          },
        },
        labelProfile: {
          select: {
            id: true,
            labelName: true,
            isSubscriptionActive: true,
            subscriptionExpiresAt: true,
            withdrawableXOF: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Vérification d'un compte ou activation/gel manuel d'un abonnement Label
   */
  async updateUserAccount(
    adminId: string,
    targetUserId: string,
    payload: { isVerified?: boolean; isSubscriptionActive?: boolean }
  ) {
    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: { labelProfile: true },
    });
    if (!user) {
      throw new Error('Utilisateur introuvable');
    }

    if (typeof payload.isVerified === 'boolean') {
      await prisma.user.update({
        where: { id: targetUserId },
        data: { isVerified: payload.isVerified },
      });
      await prisma.artistProfile
        .updateMany({
          where: { userId: targetUserId },
          data: { isVerifiedArtist: payload.isVerified },
        })
        .catch(() => null);
      await this.logAudit(
        adminId,
        payload.isVerified ? 'USER_VERIFIED' : 'USER_UNVERIFIED',
        'USER',
        targetUserId,
        user.fullName
      );
    }

    if (typeof payload.isSubscriptionActive === 'boolean' && user.labelProfile) {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      await prisma.labelProfile.update({
        where: { id: user.labelProfile.id },
        data: {
          isSubscriptionActive: payload.isSubscriptionActive,
          subscriptionExpiresAt: payload.isSubscriptionActive
            ? user.labelProfile.subscriptionExpiresAt || nextYear
            : user.labelProfile.subscriptionExpiresAt,
        },
      });
      await this.logAudit(
        adminId,
        payload.isSubscriptionActive ? 'LABEL_ACTIVATED' : 'LABEL_SUSPENDED',
        'LABEL',
        user.labelProfile.id,
        user.labelProfile.labelName
      );
    }

    return prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isVerified: true,
        artistProfile: true,
        labelProfile: true,
      },
    });
  }

  /**
   * Historique des actions de modération et de gestion Admin
   */
  async getAuditLogs() {
    return prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }
}

export const adminService = new AdminService();
