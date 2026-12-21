import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

interface GoogleTokenInfoResponse {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string;
  name?: string;
  exp?: string;
}

function readJsonBody(
  req: IncomingMessage & { body?: unknown }
): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) {
      try {
        const text = req.body.toString('utf8');
        return Promise.resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch {
        return Promise.reject(new Error('Body JSON tidak valid'));
      }
    }
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(
          req.body ? (JSON.parse(req.body) as Record<string, unknown>) : {}
        );
      } catch {
        return Promise.reject(new Error('Body JSON tidak valid'));
      }
    }
    if (typeof req.body === 'object') {
      return Promise.resolve(req.body as Record<string, unknown>);
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 65536) reject(new Error('Payload terlalu besar'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Body JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown, cookie?: string) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (cookie) {
    res.setHeader('Set-Cookie', cookie);
  }
  res.end(JSON.stringify(body));
}

function signSessionToken(payload: object, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Metode tidak diizinkan.' });
  }

  const clientId = (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const sessionSecret = (process.env.SESSION_SECRET || '').trim();

  if (!clientId || !sessionSecret) {
    return sendJson(res, 503, {
      ok: false,
      error:
        'Konfigurasi autentikasi Google di server belum lengkap (GOOGLE_CLIENT_ID atau SESSION_SECRET belum diatur).',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Permintaan tidak valid.' });
  }

  const credential = typeof body.credential === 'string' ? body.credential.trim() : '';
  if (!credential) {
    return sendJson(res, 400, { ok: false, error: 'Token kredensial Google wajib disertakan.' });
  }

  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return sendJson(res, 401, {
        ok: false,
        error: 'Token Google tidak valid atau telah kedaluwarsa.',
      });
    }

    const info = (await verifyRes.json()) as GoogleTokenInfoResponse;

    if (info.aud !== clientId) {
      return sendJson(res, 401, {
        ok: false,
        error: 'Token Google tidak ditujukan untuk aplikasi AmikomClaim ini.',
      });
    }

    if (String(info.email_verified) !== 'true' || !info.email || !info.sub) {
      return sendJson(res, 401, {
        ok: false,
        error: 'Email akun Google belum terverifikasi.',
      });
    }

    const userPayload = {
      email: info.email.toLowerCase(),
      nama: info.name?.trim() || info.email.split('@')[0],
      googleSub: info.sub,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };

    const signedToken = signSessionToken(userPayload, sessionSecret);
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    const cookie = [
      `amikomclaim_session=${signedToken}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${7 * 24 * 60 * 60}`,
      isProd ? 'Secure' : '',
    ]
      .filter(Boolean)
      .join('; ');

    return sendJson(
      res,
      200,
      {
        ok: true,
        user: {
          email: userPayload.email,
          nama: userPayload.nama,
          googleSub: userPayload.googleSub,
        },
      },
      cookie
    );
  } catch {
    return sendJson(res, 500, {
      ok: false,
      error: 'Terjadi gangguan saat memverifikasi akun Google.',
    });
  }
}
