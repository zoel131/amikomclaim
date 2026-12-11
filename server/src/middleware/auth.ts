import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { mapUserRow, type SafeUserDto } from '../utils/serializers.js';

export const AUTH_COOKIE_NAME = 'amikomclaim_token';

declare global {
  namespace Express {
    interface Request {
      user?: SafeUserDto | null;
    }
  }
}

export type AuthenticatedRequest = Request;

interface JwtTokenPayload {
  userId: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: '7d' });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    secure: process.env.NODE_ENV === 'production',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}

export function getGuestSessionHeader(req: Request): string {
  const raw = req.header('x-guest-session');
  return raw ? raw.trim().slice(0, 120) : '';
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authedReq = req as AuthenticatedRequest;
  authedReq.user = null;

  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    const authHeader = req.header('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      next();
      return;
    }

    const decoded = jwt.verify(token, env.jwtSecret) as JwtTokenPayload;
    if (!decoded?.userId) {
      next();
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [decoded.userId]
    );
    if (rows.length > 0 && rows[0].aktif) {
      authedReq.user = mapUserRow(rows[0]);
    }
  } catch {
    authedReq.user = null;
  }

  next();
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authedReq = req as AuthenticatedRequest;
  if (!authedReq.user) {
    res.status(401).json({ ok: false, error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  next();
}

export function requireRole(...roles: Array<'mahasiswa' | 'petugas' | 'admin'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authedReq = req as AuthenticatedRequest;
    if (!authedReq.user) {
      res.status(401).json({ ok: false, error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    if (!roles.includes(authedReq.user.peran)) {
      res.status(403).json({
        ok: false,
        error: 'Anda tidak memiliki hak akses untuk melakukan aksi ini.',
      });
      return;
    }
    next();
  };
}
