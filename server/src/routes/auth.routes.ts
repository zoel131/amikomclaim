import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { resetAndSeedDatabase } from '../db/initDb.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { insertActivityLog } from '../utils/bootstrapData.js';
import { mapUserRow } from '../utils/serializers.js';

const router = Router();

interface GoogleTokenInfoResponse {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string;
  name?: string;
}

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ ok: false, error: 'Email dan kata sandi wajib diisi.' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (rows.length === 0) {
      res.status(401).json({ ok: false, error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const row = rows[0];
    if (row.auth_provider === 'google' && !row.password_hash) {
      res.status(401).json({
        ok: false,
        error: 'Akun ini terdaftar menggunakan Google. Silakan klik "Masuk dengan Google".',
      });
      return;
    }

    const validPassword = await bcrypt.compare(password, String(row.password_hash || ''));
    if (!validPassword) {
      res.status(401).json({ ok: false, error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    if (!row.aktif) {
      res.status(403).json({
        ok: false,
        error: 'Akun Anda berstatus nonaktif. Hubungi Administrator.',
      });
      return;
    }

    const token = signAuthToken(row.id);
    setAuthCookie(res, token);
    res.json({ ok: true, user: mapUserRow(row) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ ok: false, error: 'Terjadi kesalahan saat memproses login.' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const nama = String(req.body?.nama ?? '').trim();
    const nim = String(req.body?.nim ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const noTelepon = String(req.body?.noTelepon ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!nama || !nim || !email || password.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Lengkapi seluruh data User dengan kata sandi minimal 6 karakter.',
      });
      return;
    }

    const [existingEmail] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (existingEmail.length > 0) {
      res.status(409).json({ ok: false, error: 'Email sudah terdaftar di sistem.' });
      return;
    }

    const [existingNim] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE LOWER(nim) = LOWER(?) LIMIT 1',
      [nim]
    );
    if (existingNim.length > 0) {
      res.status(409).json({
        ok: false,
        error: 'Nomor identitas / NIM sudah terdaftar di sistem.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    await pool.query(
      `INSERT INTO users (id, nama, email, nim, no_telepon, password_hash, peran, aktif, auth_provider, profil_lengkap)
       VALUES (?, ?, ?, ?, ?, ?, 'mahasiswa', 1, 'local', 1)`,
      [id, nama, email, nim, noTelepon, passwordHash]
    );

    await insertActivityLog({
      aksi: 'Registrasi Akun User',
      detail: `User ${nama} (${nim}) mendaftarkan akun.`,
      kategoriLog: 'pengguna',
      actorNama: nama,
      actorPeran: 'mahasiswa',
    });

    const [createdRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    const user = mapUserRow(createdRows[0]);
    const token = signAuthToken(id);
    setAuthCookie(res, token);
    res.status(201).json({ ok: true, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mendaftarkan akun User.' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  const authedReq = req as AuthenticatedRequest;
  res.json({ ok: true, user: authedReq.user });
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    const currentUser = authedReq.user!;
    const nama = String(req.body?.nama ?? '').trim();
    const nim = String(req.body?.nim ?? '').trim();
    const noTelepon =
      req.body?.noTelepon !== undefined
        ? String(req.body.noTelepon ?? '').trim()
        : currentUser.noTelepon;

    if (!nama || !nim) {
      res.status(400).json({
        ok: false,
        error: 'Nama lengkap dan identitas kampus / NIM wajib diisi.',
      });
      return;
    }

    const [dupNim] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE LOWER(nim) = LOWER(?) AND id <> ? LIMIT 1',
      [nim, currentUser.id]
    );
    if (dupNim.length > 0) {
      res.status(409).json({
        ok: false,
        error: 'Nomor identitas kampus / NIM sudah digunakan akun lain.',
      });
      return;
    }

    await pool.query(
      'UPDATE users SET nama = ?, nim = ?, no_telepon = ?, profil_lengkap = 1 WHERE id = ?',
      [nama, nim, noTelepon, currentUser.id]
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [currentUser.id]
    );
    res.json({ ok: true, user: mapUserRow(rows[0]) });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui profil pengguna.' });
  }
});

async function handleGoogleUpsert(params: {
  email: string;
  nama: string;
  googleSub: string;
}) {
  const emailClean = params.email.trim().toLowerCase();
  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [emailClean]
  );

  if (existingRows.length > 0) {
    const row = existingRows[0];
    if (!row.aktif) {
      return { errorStatus: 403, error: 'Akun Anda dinonaktifkan oleh Administrator.' };
    }
    await pool.query('UPDATE users SET google_sub = ? WHERE id = ?', [
      params.googleSub,
      row.id,
    ]);
    const [updatedRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [row.id]
    );
    const user = mapUserRow(updatedRows[0]);
    const needsProfile = user.peran === 'mahasiswa' && (!user.nim || user.profilLengkap === false);
    return { user, needsProfile };
  }

  const id = `usr-g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const namaClean = params.nama.trim() || emailClean.split('@')[0];
  await pool.query(
    `INSERT INTO users (id, nama, email, nim, no_telepon, password_hash, peran, aktif, auth_provider, google_sub, profil_lengkap)
     VALUES (?, ?, ?, NULL, '', '', 'mahasiswa', 1, 'google', ?, 0)`,
    [id, namaClean, emailClean, params.googleSub]
  );

  await insertActivityLog({
    aksi: 'Registrasi Akun via Google',
    detail: `User ${namaClean} (${emailClean}) masuk menggunakan Google OAuth.`,
    kategoriLog: 'pengguna',
    actorNama: namaClean,
    actorPeran: 'mahasiswa',
  });

  const [createdRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return { user: mapUserRow(createdRows[0]), needsProfile: true };
}

router.post('/google', async (req, res) => {
  try {
    if (!env.googleClientId) {
      res.status(503).json({
        ok: false,
        error:
          'GOOGLE_CLIENT_ID belum diatur di server/.env. Gunakan login email/sandi atau mode demo.',
      });
      return;
    }

    const credential = String(req.body?.credential ?? '').trim();
    if (!credential) {
      res.status(400).json({ ok: false, error: 'Token kredensial Google wajib disertakan.' });
      return;
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      res.status(401).json({ ok: false, error: 'Token Google tidak valid atau kedaluwarsa.' });
      return;
    }

    const info = (await verifyRes.json()) as GoogleTokenInfoResponse;
    if (info.aud !== env.googleClientId) {
      res.status(401).json({
        ok: false,
        error: 'Token Google tidak ditujukan untuk aplikasi AmikomClaim ini.',
      });
      return;
    }

    if (info.email_verified !== 'true' || !info.email || !info.sub) {
      res.status(401).json({ ok: false, error: 'Email akun Google belum terverifikasi.' });
      return;
    }

    const result = await handleGoogleUpsert({
      email: info.email,
      nama: info.name || info.email.split('@')[0],
      googleSub: info.sub,
    });
    if ('error' in result || !result.user) {
      res.status(result.errorStatus ?? 400).json({ ok: false, error: result.error });
      return;
    }

    setAuthCookie(res, signAuthToken(result.user.id));
    res.json({ ok: true, user: result.user, needsProfile: result.needsProfile });
  } catch (err) {
    console.error('Google OAuth error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memverifikasi akun Google.' });
  }
});

router.post('/demo-google', async (req, res) => {
  if (!env.allowDemoMode) {
    res.status(403).json({ ok: false, error: 'Mode demonstrasi dinonaktifkan.' });
    return;
  }
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const nama = String(req.body?.nama ?? 'Pengguna Google Demo').trim();
    const googleSub = String(req.body?.googleSub ?? `demo-sub-${Date.now()}`).trim();
    if (!email) {
      res.status(400).json({ ok: false, error: 'Email simulasi Google wajib diisi.' });
      return;
    }
    const result = await handleGoogleUpsert({ email, nama, googleSub });
    if ('error' in result || !result.user) {
      res.status(result.errorStatus ?? 400).json({ ok: false, error: result.error });
      return;
    }
    setAuthCookie(res, signAuthToken(result.user.id));
    res.json({ ok: true, user: result.user, needsProfile: result.needsProfile });
  } catch (err) {
    console.error('Demo Google error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memproses login Google demo.' });
  }
});

router.post('/demo-switch', async (req, res) => {
  if (!env.allowDemoMode) {
    res.status(403).json({ ok: false, error: 'Mode demonstrasi dinonaktifkan.' });
    return;
  }
  try {
    const role = String(req.body?.role ?? 'guest');
    const lokasiId = req.body?.lokasiId ? String(req.body.lokasiId) : undefined;

    if (role === 'guest') {
      clearAuthCookie(res);
      res.json({ ok: true, user: null });
      return;
    }

    let rows: RowDataPacket[] = [];
    if (role === 'petugas' && lokasiId) {
      const [r] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM users WHERE peran = 'petugas' AND titik_pengambilan_id = ? AND aktif = 1 LIMIT 1`,
        [lokasiId]
      );
      rows = r;
    } else {
      const [r] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM users WHERE peran = ? AND aktif = 1 ORDER BY created_at ASC LIMIT 1',
        [role]
      );
      rows = r;
    }

    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Akun demo untuk peran tersebut tidak ditemukan.' });
      return;
    }

    const user = mapUserRow(rows[0]);
    setAuthCookie(res, signAuthToken(user.id));
    res.json({ ok: true, user });
  } catch (err) {
    console.error('Demo switch error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengganti peran demonstrasi.' });
  }
});

router.post('/demo-reset', async (_req, res) => {
  if (!env.allowDemoMode) {
    res.status(403).json({ ok: false, error: 'Mode demonstrasi dinonaktifkan.' });
    return;
  }
  try {
    await resetAndSeedDatabase();
    clearAuthCookie(res);
    res.json({ ok: true });
  } catch (err) {
    console.error('Demo reset error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mereset database demo MySQL.' });
  }
});

export default router;
