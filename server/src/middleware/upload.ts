import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

export function ensureUploadsDir(): string {
  if (!fs.existsSync(env.uploadsDir)) {
    fs.mkdirSync(env.uploadsDir, { recursive: true });
  }
  return env.uploadsDir;
}

ensureUploadsDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, ensureUploadsDir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.png';
    const rand = crypto.randomBytes(6).toString('hex');
    cb(null, `img-${Date.now()}-${rand}${safeExt}`);
  },
});

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Format foto harus JPG, PNG, atau WEBP.'));
      return;
    }
    cb(null, true);
  },
});

export function persistImageIfDataUrl(foto: string): string {
  const clean = (foto || '').trim();
  if (!clean.startsWith('data:')) {
    return clean;
  }

  const match = clean.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) {
    throw new Error('Format foto harus JPG, PNG, atau WEBP.');
  }

  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 2 * 1024 * 1024) {
    throw new Error('Ukuran foto maksimal 2 MB.');
  }
  const filename = `img-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const fullPath = path.join(ensureUploadsDir(), filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${filename}`;
}
