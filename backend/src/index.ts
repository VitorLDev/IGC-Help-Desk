import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import authRoutes from './routes/auth.routes';
import ticketRoutes from './routes/ticket.routes';
import userRoutes from './routes/user.routes';
import categoryRoutes from './routes/category.routes';
import departmentRoutes from './routes/department.routes';
import settingsRoutes from './routes/settings.routes';
import rbacRoutes from './routes/rbac.routes';
import notificationRoutes from './routes/notification.routes';
import auditRoutes from './routes/audit.routes';
import reportRoutes from './routes/report.routes';
import slaRoutes from './routes/sla.routes';
import { initializeRbac } from './services/rbac.service';
import { initializeDefaultSlaPolicy, startSlaMonitor } from './services/sla.service';
import { startOutboxWorker } from './services/outbox.service';
import prisma from './config/prisma';
import rateLimit from 'express-rate-limit';

const app = express();
app.set('trust proxy', 1);

app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login; tente novamente mais tarde' },
}));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/rbac', rbacRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/sla', slaRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await prisma.$connect();
    console.log('✅ Conectado ao banco de dados');

    await initializeRbac();
    console.log('✅ RBAC inicializado');
    await initializeDefaultSlaPolicy();
    console.log('✅ Políticas de SLA inicializadas');
    startSlaMonitor();
    startOutboxWorker();

    app.listen(config.port, config.host, () => {
      console.log(`🚀 Servidor rodando em ${config.host}:${config.port}`);
      console.log(`📝 Ambiente: ${config.nodeEnv}`);
    });
  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

start();

export default app;