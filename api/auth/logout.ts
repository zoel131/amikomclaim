import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false }));
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Set-Cookie',
    'amikomclaim_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
  );
  res.end(JSON.stringify({ ok: true }));
}
