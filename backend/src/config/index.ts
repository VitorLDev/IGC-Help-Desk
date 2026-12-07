import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  },

  upload: {
    dir: process.env.UPLOAD_DIR || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10),
    allowedMimeTypes: (process.env.ALLOWED_MIME_TYPES || '').split(','),
  },

  entraId: {
    clientId: process.env.ENTRA_ID_CLIENT_ID || '',
    clientSecret: process.env.ENTRA_ID_CLIENT_SECRET || '',
    tenantId: process.env.ENTRA_ID_TENANT_ID || '',
    redirectUri: process.env.ENTRA_ID_REDIRECT_URI || '',
    authority: process.env.ENTRA_ID_AUTHORITY || 'https://login.microsoftonline.com/',
    get enabled() {
      return Boolean(this.clientId && this.clientSecret && this.tenantId && this.redirectUri);
    },
  },

  microsoftGraph: {
    sender: process.env.MICROSOFT_GRAPH_SENDER || '',
    teamsWebhookUrl: process.env.TEAMS_WEBHOOK_URL || '',
  },

  workers: {
    slaPollIntervalMs: parseInt(process.env.SLA_POLL_INTERVAL_MS || '60000', 10),
    notificationPollIntervalMs: parseInt(process.env.NOTIFICATION_POLL_INTERVAL_MS || '15000', 10),
  },

  demoMode: process.env.DEMO_MODE === 'true',
};

if (config.nodeEnv === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET deve conter pelo menos 32 caracteres em produção');
}