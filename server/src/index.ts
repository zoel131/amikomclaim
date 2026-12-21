import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { pool } from './config/db.js';
import { env } from './config/env.js';
import { optionalAuth } from './middleware/auth.js';
import { ensureUploadsDir } from './middleware/upload.js';
import authRoutes from './routes/auth.routes.js';
import bootstrapRoutes from './routes/bootstrap.routes.js';
import itemsRoutes from './routes/items.routes.js';
import claimsRoutes from './routes/claims.routes.js';
import chatsRoutes from './routes/chats.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(ensureUploadsDir()));

app.use(optionalAuth);

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected', database: env.dbName });
  } catch (err) {
    console.error('Healthcheck error:', err);
    res.status(500).json({ ok: false, db: 'disconnected' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/bootstrap', bootstrapRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/claims', claimsRoutes);
app.use('/api/chats', chatsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api', adminRoutes);

app.listen(env.port, () => {
  console.log(`AmikomClaim Express API + MySQL berjalan di http://127.0.0.1:${env.port}`);
});
