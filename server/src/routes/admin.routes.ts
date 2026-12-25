import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { insertActivityLog } from '../utils/bootstrapData.js';
import { INVALID_LOCATION_ERROR, isAllowedLocationId } from '../utils/locations.js';

const router = Router();

// Upload foto barang/penyerahan ke server/uploads
router.post(
  '/uploads/image',
  requireRole('petugas', 'admin'),
  imageUpload.single('image'),
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ ok: false, error: 'Berkas foto tidak ditemukan.' });
      return;
    }
    res.status(201).json({ ok: true, url: `/uploads/${req.file.filename}` });
  }
);

// Kategori CRUD (Admin)
router.post('/categories', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const nama = String(req.body?.nama ?? '').trim();
    if (!nama) {
      res.status(400).json({ ok: false, error: 'Nama kategori tidak boleh kosong.' });
      return;
    }
    const [dup] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM categories WHERE LOWER(nama) = LOWER(?) LIMIT 1',
      [nama]
    );
    if (dup.length > 0) {
      res.status(409).json({ ok: false, error: 'Kategori dengan nama tersebut sudah ada.' });
      return;
    }
    const id = `kat-${Date.now()}`;
    await pool.query('INSERT INTO categories (id, nama) VALUES (?, ?)', [id, nama]);
    await insertActivityLog({
      aksi: 'Penambahan Kategori',
      detail: `Menambahkan kategori barang "${nama}".`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });
    res.status(201).json({ ok: true, category: { id, nama } });
  } catch (err) {
    console.error('Add category error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menambahkan kategori.' });
  }
});

router.patch('/categories/:id', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const id = req.params.id;
    const nama = String(req.body?.nama ?? '').trim();
    if (!nama) {
      res.status(400).json({ ok: false, error: 'Nama kategori tidak boleh kosong.' });
      return;
    }
    const [dup] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM categories WHERE LOWER(nama) = LOWER(?) AND id <> ? LIMIT 1',
      [nama, id]
    );
    if (dup.length > 0) {
      res.status(409).json({ ok: false, error: 'Nama kategori sudah digunakan.' });
      return;
    }
    await pool.query('UPDATE categories SET nama = ? WHERE id = ?', [nama, id]);
    await insertActivityLog({
      aksi: 'Pembaruan Kategori',
      detail: `Mengubah nama kategori menjadi "${nama}".`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui kategori.' });
  }
});

router.delete('/categories/:id', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const id = req.params.id;
    const [inUse] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM items WHERE kategori_id = ? LIMIT 1',
      [id]
    );
    if (inUse.length > 0) {
      res.status(409).json({
        ok: false,
        error: 'Kategori tidak dapat dihapus karena masih digunakan oleh data barang.',
      });
      return;
    }
    const [target] = await pool.query<RowDataPacket[]>(
      'SELECT nama FROM categories WHERE id = ? LIMIT 1',
      [id]
    );
    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    if (target.length > 0) {
      await insertActivityLog({
        aksi: 'Penghapusan Kategori',
        detail: `Menghapus kategori "${target[0].nama}".`,
        kategoriLog: 'moderasi',
        actorNama: currentUser.nama,
        actorPeran: currentUser.peran,
      });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menghapus kategori.' });
  }
});

// Lokasi Pos Resmi update detail (Admin)
router.patch('/locations/:id', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const id = req.params.id;
    if (!isAllowedLocationId(id)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }
    const lokasi = String(req.body?.lokasi ?? '').trim();
    const jamOperasional = String(req.body?.jamOperasional ?? '').trim();
    const keterangan = String(req.body?.keterangan ?? '').trim();

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Lokasi pos tidak ditemukan.' });
      return;
    }

    await pool.query(
      'UPDATE locations SET lokasi = ?, jam_operasional = ?, keterangan = ? WHERE id = ?',
      [lokasi, jamOperasional, keterangan, id]
    );

    await insertActivityLog({
      aksi: 'Pembaruan Informasi Lokasi Pos',
      detail: `Memperbarui detail operasional pos ${rows[0].nama}.`,
      kategoriLog: 'sistem',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Update location error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui lokasi pos.' });
  }
});

// Manajemen Petugas & Pengguna (Admin)
router.post('/users/officer', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const nama = String(req.body?.nama ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const noTelepon = String(req.body?.noTelepon ?? '').trim();
    const password = String(req.body?.password ?? '');
    const titikPengambilanId = String(req.body?.titikPengambilanId ?? '').trim();

    if (!nama || !email || !noTelepon || password.length < 6 || !titikPengambilanId) {
      res.status(400).json({
        ok: false,
        error: 'Lengkapi seluruh data petugas (kata sandi minimal 6 karakter).',
      });
      return;
    }
    if (!isAllowedLocationId(titikPengambilanId)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }

    const [dup] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (dup.length > 0) {
      res.status(409).json({ ok: false, error: 'Email sudah terdaftar di sistem.' });
      return;
    }

    const id = `usr-ptg-${Date.now()}`;
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (id, nama, email, nim, no_telepon, password_hash, peran, aktif, titik_pengambilan_id, auth_provider, profil_lengkap)
       VALUES (?, ?, ?, NULL, ?, ?, 'petugas', 1, ?, 'local', 1)`,
      [id, nama, email, noTelepon, hash, titikPengambilanId]
    );

    const [locRows] = await pool.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [titikPengambilanId]
    );
    const locName = locRows[0]?.nama ?? titikPengambilanId;

    await insertActivityLog({
      aksi: 'Penambahan Akun Petugas Pos',
      detail: `Menambahkan petugas ${nama} pada pos ${locName}.`,
      kategoriLog: 'pengguna',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Add officer error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menambahkan akun Petugas Pos.' });
  }
});

router.patch('/users/:id/role', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const userId = req.params.id;
    const peran = String(req.body?.peran ?? '');
    const titikPengambilanId = req.body?.titikPengambilanId
      ? String(req.body.titikPengambilanId)
      : null;

    if (!['mahasiswa', 'petugas', 'admin'].includes(peran)) {
      res.status(400).json({ ok: false, error: 'Peran pengguna tidak valid.' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT nama, titik_pengambilan_id FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Pengguna tidak ditemukan.' });
      return;
    }

    const nextLoc =
      peran === 'petugas'
        ? titikPengambilanId || rows[0].titik_pengambilan_id || 'pos-satpam'
        : null;

    if (peran === 'petugas' && nextLoc && !isAllowedLocationId(nextLoc)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }

    await pool.query('UPDATE users SET peran = ?, titik_pengambilan_id = ? WHERE id = ?', [
      peran,
      nextLoc,
      userId,
    ]);

    await insertActivityLog({
      aksi: 'Perubahan Peran Pengguna',
      detail: `Mengubah peran ${rows[0].nama} menjadi ${peran}.`,
      kategoriLog: 'pengguna',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Update user role error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui peran pengguna.' });
  }
});

router.patch('/users/:id/toggle', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const userId = req.params.id;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT nama, aktif FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const nextAktif = rows[0].aktif ? 0 : 1;
    await pool.query('UPDATE users SET aktif = ? WHERE id = ?', [nextAktif, userId]);

    await insertActivityLog({
      aksi: 'Status Akun Pengguna',
      detail: `Akun ${rows[0].nama} diubah menjadi ${nextAktif ? 'Aktif' : 'Nonaktif'}.`,
      kategoriLog: 'pengguna',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true, aktif: Boolean(nextAktif) });
  } catch (err) {
    console.error('Toggle user error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengubah status akun.' });
  }
});

router.post('/users/:id/reset-password', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const userId = req.params.id;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT nama FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const hash = await bcrypt.hash('password123', 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId]);

    await insertActivityLog({
      aksi: 'Reset Kata Sandi',
      detail: `Kata sandi ${rows[0].nama} direset ke kata sandi standar demonstrasi.`,
      kategoriLog: 'pengguna',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mereset kata sandi pengguna.' });
  }
});

export default router;
