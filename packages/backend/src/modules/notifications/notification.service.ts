import { prisma } from '../../database/prisma.service';
import { UserRole } from '@prisma/client';

export class NotificationService {
  /**
   * Génère automatiquement les rappels d'expiration d'abonnement Label (1 mois, 2 semaines, 1 semaine)
   */
  private async ensureLabelExpiryReminders(userId: string) {
    const label = await prisma.labelProfile.findUnique({ where: { userId } }).catch(() => null);
    if (!label || !label.subscriptionExpiresAt) return;

    const now = new Date();
    const diffMs = label.subscriptionExpiresAt.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));

    let milestone: { key: string; title: string; message: string } | null = null;
    if (daysLeft <= 0) {
      milestone = {
        key: 'Abonnement Label expiré',
        title: 'Abonnement Label expiré',
        message:
          'Votre forfait annuel Label (15 000 F CFA/an) est arrivé à échéance. Vos œuvres restent en ligne et vos retraits restent actifs, mais vous devez renouveler pour ajouter des artistes ou distribuer de nouveaux projets.',
      };
    } else if (daysLeft <= 7) {
      milestone = {
        key: 'échéance dans 1 semaine',
        title: 'Renouvellement Label : échéance dans 1 semaine',
        message: `Il reste ${daysLeft} jour(s) avant la fin de votre abonnement Label. Renouvelez votre forfait (15 000 F CFA/an) pour continuer à ajouter des artistes et distribuer vos projets.`,
      };
    } else if (daysLeft <= 14) {
      milestone = {
        key: 'échéance dans 2 semaines',
        title: 'Renouvellement Label : échéance dans 2 semaines',
        message: `Il reste ${daysLeft} jours avant l'expiration de votre abonnement annuel Label (15 000 F CFA/an). Pensez à le renouveler.`,
      };
    } else if (daysLeft <= 30) {
      milestone = {
        key: 'échéance dans 1 mois',
        title: 'Renouvellement Label : échéance dans 1 mois',
        message: `Votre abonnement annuel Label expire dans ${daysLeft} jours. Pensez à renouveler votre forfait (15 000 F CFA/an).`,
      };
    }

    if (!milestone) return;

    const recentCutoff = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    const existing = await prisma.notification.findFirst({
      where: {
        userId,
        type: 'SUBSCRIPTION_EXPIRY',
        title: milestone.title,
        createdAt: { gte: recentCutoff },
      },
    });

    if (!existing) {
      await prisma.notification.create({
        data: {
          userId,
          title: milestone.title,
          message: milestone.message,
          type: 'SUBSCRIPTION_EXPIRY',
          linkUrl: '/dashboard/label',
        },
      });
    }
  }

  async getMyNotifications(userId: string, role?: UserRole) {
    if (role === UserRole.LABEL) {
      await this.ensureLabelExpiryReminders(userId);
    }

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { notifications, unreadCount };
  }

  async markAsRead(userId: string, notificationId: string) {
    await prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
    return { ok: true };
  }

  async markAllAsRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { ok: true };
  }

  async createUserNotification(params: {
    userId: string;
    title: string;
    message: string;
    type?: string;
    linkUrl?: string;
  }) {
    return prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type || 'SYSTEM',
        linkUrl: params.linkUrl,
      },
    });
  }

  async broadcastToAllUsers(params: {
    title: string;
    message: string;
    targetRole?: UserRole | 'ALL';
    linkUrl?: string;
  }) {
    const where: any = {};
    if (params.targetRole && params.targetRole !== 'ALL') {
      where.role = params.targetRole;
    }

    const users = await prisma.user.findMany({
      where,
      select: { id: true },
    });

    if (users.length === 0) {
      return { sentCount: 0 };
    }

    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        title: params.title,
        message: params.message,
        type: 'ADMIN_PUSH',
        linkUrl: params.linkUrl,
      })),
    });

    return { sentCount: users.length };
  }
}

export const notificationService = new NotificationService();
