import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../database/prisma.service';
import { appConfig } from '../../config/env';
import { UserRole } from '@prisma/client';

export interface RegisterDTO {
  email?: string;
  phone?: string;
  fullName: string;
  password?: string;
  role?: UserRole;
  stageName?: string;  // Si profil Artiste
  labelName?: string;  // Si profil Label
  referralCode?: string; // Si parrainé par un auditeur
}

export interface LoginDTO {
  identifier: string; // Email ou Téléphone
  password?: string;
}

export interface GoogleLoginDTO {
  idToken?: string;
  accessToken?: string;
  confirmRole?: boolean;
  role?: UserRole;
  phone?: string;
  stageName?: string;
  labelName?: string;
  referralCode?: string;
}

export class AuthService {
  /**
   * Normalise un numéro de téléphone pour garantir la synchronisation App Mobile <-> Web
   */
  private normalizePhoneVariants(raw?: string): string[] {
    if (!raw) return [];
    const cleaned = raw.replace(/[\s\-().]/g, '');
    if (!cleaned) return [];
    const variants = new Set<string>([raw.trim(), cleaned]);
    if (cleaned.startsWith('00226')) {
      const local = cleaned.slice(5);
      variants.add(local);
      variants.add(`+226${local}`);
    } else if (cleaned.startsWith('+226')) {
      variants.add(cleaned.slice(4));
    } else if (/^\d{8}$/.test(cleaned)) {
      variants.add(`+226${cleaned}`);
    }
    return Array.from(variants);
  }

  /**
   * Création d'un nouvel utilisateur (Auditeur, Artiste ou Label)
   */
  async register(data: RegisterDTO) {
    const email = data.email?.trim().toLowerCase() || undefined;
    const rawPhone = data.phone?.trim() || undefined;
    if (!email && !rawPhone) {
      throw new Error('Un email ou un numéro de téléphone est requis');
    }

    const phoneVariants = this.normalizePhoneVariants(rawPhone);
    const canonicalPhone = phoneVariants.find((v) => v.startsWith('+')) || phoneVariants[0];

    // Vérifier l'unicité (avec variantes de numéro pour synchroniser App et Web)
    const orFilters: any[] = [];
    if (email) orFilters.push({ email });
    if (phoneVariants.length > 0) orFilters.push({ phone: { in: phoneVariants } });

    const existingUser = await prisma.user.findFirst({
      where: { OR: orFilters },
    });

    if (existingUser) {
      throw new Error('Un compte existe déjà avec cet email ou ce numéro de téléphone');
    }

    const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : null;
    const role = data.role || UserRole.AUDITOR;

    // Création de l'utilisateur
    const user = await prisma.user.create({
      data: {
        email,
        phone: canonicalPhone,
        fullName: data.fullName,
        passwordHash,
        role,
      },
      include: {
        artistProfile: true,
        labelProfile: true,
      },
    });

    // Profil additionnel si Artiste
    if (role === UserRole.ARTIST) {
      await prisma.artistProfile.create({
        data: {
          userId: user.id,
          stageName: data.stageName || data.fullName,
        },
      });
    }

    // Profil additionnel si Label
    if (role === UserRole.LABEL) {
      await prisma.labelProfile.create({
        data: {
          userId: user.id,
          labelName: data.labelName || data.fullName,
        },
      });
    }

    // Prise en compte du parrainage
    if (data.referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: data.referralCode },
      });
      if (referrer && referrer.id !== user.id) {
        await prisma.affiliation.create({
          data: {
            referrerId: referrer.id,
            referredUserId: user.id,
          },
        });
      }
    }

    const token = this.generateToken(user.id, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        referralCode: user.referralCode,
      },
      token,
    };
  }

  private async findUserByIdentifier(identifier: string) {
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');
    const phoneVariants = isEmail ? [] : this.normalizePhoneVariants(trimmed);

    return prisma.user.findFirst({
      where: {
        OR: isEmail
          ? [{ email: trimmed.toLowerCase() }]
          : [{ phone: { in: phoneVariants } }],
      },
      include: {
        artistProfile: true,
        labelProfile: true,
      },
    });
  }

  private async logAdminAuthAttempt(
    adminId: string,
    action: string,
    details: Record<string, unknown>,
  ) {
    if (!adminId || !(prisma as any).adminAuditLog) return;
    try {
      await (prisma as any).adminAuditLog.create({
        data: {
          adminId,
          action,
          targetType: 'AUTH',
          targetId: adminId,
          details: JSON.stringify(details),
        },
      });
    } catch {
      // Ne bloque pas l'authentification si AdminAuditLog n'est pas mocké dans les tests
    }
  }

  /**
   * Connexion avec Email ou Téléphone (synchronisé App & Web)
   */
  async login(data: LoginDTO) {
    if (!data.identifier || !data.password) {
      throw new Error('Identifiants invalides');
    }

    const user = await this.findUserByIdentifier(data.identifier);

    if (!user || !user.passwordHash || user.role === UserRole.ADMIN) {
      throw new Error('Identifiants invalides');
    }
    if ((user as any).isSuspended) {
      throw new Error('Ce compte a été suspendu par l’administration.');
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Identifiants invalides');
    }

    const token = this.generateToken(user.id, user.role);

    return {
      user: this.formatAuthUser(user),
      token,
    };
  }

  /**
   * Connexion ou inscription via Google OAuth (Web & Mobile)
   */
  async loginWithGoogle(data: GoogleLoginDTO) {
    if (!data.idToken && !data.accessToken) {
      throw new Error('Jeton Google (idToken ou accessToken) requis');
    }

    let sub = '';
    let email = '';
    let fullName = '';
    let picture: string | undefined;

    if (data.idToken) {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(data.idToken)}`
      );
      if (!res.ok) {
        throw new Error('Jeton Google invalide ou expiré');
      }
      const payload: any = await res.json();
      const verified = payload.email_verified === true || payload.email_verified === 'true';
      if (!verified || !payload.email || !payload.sub) {
        throw new Error('Compte Google non vérifié');
      }
      if (
        appConfig.google.clientIds.length > 0 &&
        !appConfig.google.clientIds.includes(payload.aud)
      ) {
        throw new Error('Client ID Google non autorisé');
      }
      sub = payload.sub;
      email = payload.email;
      fullName = payload.name || email.split('@')[0];
      picture = payload.picture;
    } else if (data.accessToken) {
      if (appConfig.google.clientIds.length > 0) {
        const tokenInfoRes = await fetch(
          `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(data.accessToken)}`
        );
        if (!tokenInfoRes.ok) {
          throw new Error('Jeton accès Google invalide ou expiré');
        }
        const tokenInfo: any = await tokenInfoRes.json();
        const clientId = tokenInfo.aud || tokenInfo.azp;
        if (!clientId || !appConfig.google.clientIds.includes(clientId)) {
          throw new Error('Client ID Google non autorisé');
        }
      }

      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${data.accessToken}` },
      });
      if (!res.ok) {
        throw new Error('Impossible de vérifier le profil Google');
      }
      const payload: any = await res.json();
      if (payload.email_verified === false || !payload.email || !payload.sub) {
        throw new Error('Compte Google non vérifié');
      }
      sub = payload.sub;
      email = payload.email;
      fullName = payload.name || email.split('@')[0];
      picture = payload.picture;
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId: sub }, { email }],
      },
      include: {
        artistProfile: true,
        labelProfile: true,
      },
    });

    if (user) {
      if (user.role === UserRole.ADMIN) {
        throw new Error('Connexion Google non autorisée pour ce compte.');
      }
      if ((user as any).isSuspended) {
        throw new Error('Ce compte a été suspendu par l’administration.');
      }
      if (!user.googleId || (!user.avatarUrl && picture) || !user.isVerified) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: user.googleId || sub,
            avatarUrl: user.avatarUrl || picture,
            isVerified: true,
          },
          include: {
            artistProfile: true,
            labelProfile: true,
          },
        });
      }
    } else {
      if (data.confirmRole === false) {
        return {
          needsProfileCompletion: true,
          email,
          fullName,
          avatarUrl: picture,
        };
      }

      const requestedRole =
        data.role === UserRole.ARTIST || data.role === UserRole.LABEL
          ? data.role
          : UserRole.AUDITOR;

      if (requestedRole === UserRole.ARTIST && !data.stageName?.trim()) {
        throw new Error('Nom de scène requis pour créer un compte Artiste.');
      }
      if (requestedRole === UserRole.LABEL && !data.labelName?.trim()) {
        throw new Error('Nom du Label requis pour créer un compte Label.');
      }

      const rawPhone = data.phone?.trim();
      let resolvedPhone: string | undefined;
      if (rawPhone) {
        const variants = this.normalizePhoneVariants(rawPhone);
        const existingPhone = await prisma.user.findFirst({
          where: { phone: { in: variants } },
          select: { id: true },
        });
        if (existingPhone) {
          throw new Error('Ce numéro WhatsApp est déjà utilisé par un autre compte.');
        }
        resolvedPhone = variants[0] || rawPhone;
      }

      const created = await prisma.user.create({
        data: {
          email,
          phone: resolvedPhone,
          googleId: sub,
          fullName,
          avatarUrl: picture,
          role: requestedRole,
          isVerified: true,
        },
      });

      if (requestedRole === UserRole.ARTIST) {
        await prisma.artistProfile.create({
          data: {
            userId: created.id,
            stageName: data.stageName || fullName,
          },
        });
      } else if (requestedRole === UserRole.LABEL) {
        await prisma.labelProfile.create({
          data: {
            userId: created.id,
            labelName: data.labelName || fullName,
          },
        });
      }

      if (data.referralCode) {
        const referrer = await prisma.user.findUnique({
          where: { referralCode: data.referralCode },
        });
        if (referrer && referrer.id !== created.id) {
          await prisma.affiliation.create({
            data: {
              referrerId: referrer.id,
              referredUserId: created.id,
            },
          });
        }
      }

      user = await prisma.user.findUnique({
        where: { id: created.id },
        include: {
          artistProfile: true,
          labelProfile: true,
        },
      });
    }

    if (!user) {
      throw new Error('Échec de connexion Google');
    }

    const token = this.generateToken(user.id, user.role);

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        artistProfile: user.artistProfile,
        labelProfile: user.labelProfile,
        referralCode: user.referralCode,
      },
      token,
    };
  }

  /**
   * Génération de token JWT
   */
  private formatAuthUser(user: any) {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      role: user.role,
      artistProfile: user.artistProfile,
      labelProfile: user.labelProfile,
      referralCode: user.referralCode,
    };
  }

  /**
   * Connexion isolée pour l'administration (/console-portal)
   */
  async loginAdminConsole(data: LoginDTO, ipAddress?: string) {
    if (!data.identifier || !data.password) {
      throw new Error('Identifiants administrateur invalides');
    }

    const trimmedIdentifier = data.identifier.trim();
    let user = await this.findUserByIdentifier(trimmedIdentifier);
    if (!user) {
      user = await prisma.user.findFirst({
        where: {
          role: UserRole.ADMIN,
          fullName: { equals: trimmedIdentifier, mode: 'insensitive' },
        },
        include: {
          artistProfile: true,
          labelProfile: true,
        },
      });
    }

    if (!user || user.role !== UserRole.ADMIN || !user.passwordHash) {
      if (user && user.role === UserRole.ADMIN) {
        await this.logAdminAuthAttempt(user.id, 'ADMIN_LOGIN_FAILED', {
          ip: ipAddress || 'unknown',
          reason: 'missing_password_hash',
        });
      }
      throw new Error('Identifiants administrateur invalides');
    }

    if ((user as any).isSuspended) {
      await this.logAdminAuthAttempt(user.id, 'ADMIN_LOGIN_BLOCKED', {
        ip: ipAddress || 'unknown',
        reason: 'suspended',
      });
      throw new Error('Ce compte a été suspendu par l’administration.');
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      await this.logAdminAuthAttempt(user.id, 'ADMIN_LOGIN_FAILED', {
        ip: ipAddress || 'unknown',
        reason: 'invalid_password',
      });
      throw new Error('Identifiants administrateur invalides');
    }

    await this.logAdminAuthAttempt(user.id, 'ADMIN_LOGIN_SUCCESS', {
      ip: ipAddress || 'unknown',
    });

    const token = this.generateToken(user.id, user.role);
    return {
      user: this.formatAuthUser(user),
      token,
    };
  }

  generateToken(userId: string, role: UserRole): string {
    const expiresIn = role === UserRole.ADMIN ? '12h' : appConfig.jwt.expiresIn;
    return jwt.sign({ userId, role }, appConfig.jwt.secret, {
      expiresIn: expiresIn as any,
    });
  }

  /**
   * Récupération du profil connecté
   */
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        artistProfile: true,
        labelProfile: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      role: user.role,
      avatarUrl: user.avatarUrl,
      referralCode: user.referralCode,
      artistProfile: user.artistProfile,
      labelProfile: user.labelProfile,
    };
  }

  /**
   * Modification du mot de passe de l'utilisateur connecté (Artiste, Label, Auditeur, Admin)
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    if (!newPassword || newPassword.trim().length < 6) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    if (user.passwordHash) {
      if (!currentPassword) {
        throw new Error('Veuillez saisir votre mot de passe actuel.');
      }
      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        throw new Error('Mot de passe actuel incorrect.');
      }
    }

    const passwordHash = await bcrypt.hash(newPassword.trim(), 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { ok: true, message: 'Mot de passe mis à jour avec succès.' };
  }
}

export const authService = new AuthService();
