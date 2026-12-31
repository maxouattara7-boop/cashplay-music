import dotenv from 'dotenv';
dotenv.config();

export const appConfig = {
  appName: 'CashPlay Music API',
  environment: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  apiPrefix: '/api/v1',
  
  // Devise principale : Francs CFA (XOF)
  currency: 'XOF',
  
  // Seuil minimal de retrait pour artistes et labels (en FCFA)
  minPayoutAmount: 2000,

  // Modèle économique officiel CashPlay Music
  commission: {
    platformPercent: 20, // 20% commission prélevée par CashPlay Music
    creatorPercent: 80,  // 80% reversés à l'artiste ou partagés avec son label
  },
  
  // Grille tarifaire officielle du cahier des charges CashPlay Music
  pricing: {
    single: 2000,                           // 2 000 F CFA
    ep: 5000,                               // 5 000 F CFA
    album: 5000,                            // 5 000 F CFA
    globalDistributionSurplusPercent: 30,   // +30% pour distribution globale (+150 plateformes)
    labelAnnualSubscription: 15000,         // 15 000 F CFA / an
    adDailyFeeXOF: 10000,                   // 10 000 F CFA / jour de publicité
  },

  // Configuration SasPay (https://docs.saspay.me)
  saspay: {
    apiKey: process.env.SASPAY_API_KEY || '',
    baseUrl:
      process.env.SASPAY_BASE_URL ||
      (process.env.SASPAY_API_KEY?.startsWith('sk_live_')
        ? 'https://api.saspay.me/api/v1'
        : 'https://sandbox-api.saspay.me/api/v1'),
    webhookSecret: process.env.SASPAY_WEBHOOK_SECRET || '',
  },

  // JWT
  jwt: {
    secret: (() => {
      if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
      if (process.env.NODE_ENV === 'production') {
        throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
      }
      return 'cashplay_music_super_secret_jwt_key_2026';
    })(),
    expiresIn: '7d',
  },

  // Google OAuth (Client IDs Web, Android, iOS séparés par des virgules)
  google: {
    clientIds: (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },

  // Stockage S3 / R2
  storage: {
    bucket: process.env.STORAGE_BUCKET || 'cashplay-music-bucket',
    endpoint: process.env.STORAGE_ENDPOINT || '',
    accessKey: process.env.STORAGE_ACCESS_KEY || '',
    secretKey: process.env.STORAGE_SECRET_KEY || '',
  }
};
