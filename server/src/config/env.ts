import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 4000),
  dbHost: process.env.DB_HOST || '127.0.0.1',
  dbPort: Number(process.env.DB_PORT || 3306),
  dbUser: process.env.DB_USER || 'root',
  dbPassword: process.env.DB_PASSWORD ?? '',
  dbName: process.env.DB_NAME || 'amikomclaim',
  jwtSecret: process.env.JWT_SECRET || 'amikomclaim_dev_secret_change_me_2026',
  allowDemoMode: (process.env.ALLOW_DEMO_MODE ?? 'true').toLowerCase() === 'true',
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  uploadsDir: path.resolve(__dirname, '../../uploads'),
  schemaSqlPath: path.resolve(__dirname, '../../../database/schema.sql'),
};
