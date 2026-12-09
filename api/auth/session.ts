import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = val;
  }
  return out;
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { authenticated: false });
  }

  const secret = (process.env.SESSION_SECRET || '').trim();
  if (!secret) {
    return sendJson(res, 200, { authenticated: false });
  }

  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies.amikomclaim_session;
  if (!raw || !raw.includes('.')) {
    return sendJson(res, 200, { authenticated: false });
  }

  const [encoded, sig] = raw.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);

  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return sendJson(res, 200, { authenticated: false });
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      email: string;
      nama: string;
      googleSub: string;
      exp: number;
    };
    if (!payload.exp || Date.now() > payload.exp) {
      return sendJson(res, 200, { authenticated: false });
    }
    return sendJson(res, 200, {
      authenticated: true,
      user: {
        email: payload.email,
        nama: payload.nama,
        googleSub: payload.googleSub,
      },
    });
  } catch {
    return sendJson(res, 200, { authenticated: false });
  }
}
