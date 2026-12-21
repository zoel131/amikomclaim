import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { insertActivityLog } from '../utils/bootstrapData.js';
import { mapClaimRow, toMySqlDateTime } from '../utils/serializers.js';

const router = Router();

router.post('/', requireRole('mahasiswa'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const barangId = String(req.body?.barangId ?? '').trim();
    const ciriKhusus = String(req.body?.ciriKhusus ?? '').trim();
    const informasiTambahan = req.body?.informasiTambahan
      ? String(req.body.informasiTambahan).trim()
      : '';
    const nimValue = String(req.body?.identitasKampus ?? currentUser.nim ?? '').trim();
    const kontakValue = String(
      req.body?.kontakPengklaim ?? currentUser.noTelepon ?? ''
    ).trim();

    if (!nimValue) {
      res.status(400).json({
        ok: false,
        error: 'NIM / Identitas Kampus wajib diisi di profil Anda sebelum mengajukan klaim.',
      });
      return;
    }

    if (!ciriKhusus || ciriKhusus.length < 10) {
      res.status(400).json({
        ok: false,
        error: 'Tuliskan ciri khusus kepemilikan barang minimal 10 karakter.',
      });
      return;
    }

    const [itemRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [barangId]
    );
    if (itemRows.length === 0 || itemRows[0].status !== 'Tersimpan') {
      res.status(400).json({
        ok: false,
        error: 'Barang sudah tidak tersedia untuk diklaim.',
      });
      return;
    }

    const [activeRows] = await conn.query<RowDataPacket[]>(
      `SELECT id FROM claims WHERE barang_id = ? AND user_id = ? AND status NOT IN ('Ditolak', 'Selesai') LIMIT 1`,
      [barangId, currentUser.id]
    );
    if (activeRows.length > 0) {
      res.status(409).json({
        ok: false,
        error: 'Anda sudah memiliki pengajuan klaim aktif untuk barang ini.',
      });
      return;
    }

    const [countRows] = await conn.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM claims'
    );
    const kodeKlaim = `KLM-2026-${Number(countRows[0]?.total ?? 0) + 203}`;
    const id = `klm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const now = toMySqlDateTime();

    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO claims (id, kode_klaim, barang_id, user_id, nama_pengklaim, identitas_kampus, kontak_pengklaim, ciri_khusus, informasi_tambahan, status, dibaca_petugas, dibuat_pada, diperbarui_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Pemeriksaan', 0, ?, ?)`,
      [
        id,
        kodeKlaim,
        barangId,
        currentUser.id,
        currentUser.nama,
        nimValue,
        kontakValue || null,
        ciriKhusus,
        informasiTambahan || null,
        now,
        now,
      ]
    );

    await conn.query(
      `INSERT INTO claim_status_history (klaim_id, status, waktu, oleh_nama, catatan)
       VALUES (?, 'Menunggu Pemeriksaan', ?, ?, 'Klaim diajukan oleh User.')`,
      [id, now, currentUser.nama]
    );

    const [locRows] = await conn.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [itemRows[0].titik_pengambilan_id]
    );
    const locName = locRows[0]?.nama ?? itemRows[0].titik_pengambilan_id;

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, 'mahasiswa', 'Pengajuan Klaim Baru', ?, 'klaim')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        currentUser.nama,
        `User ${currentUser.nama} mengajukan ${kodeKlaim} untuk ${itemRows[0].kode_barang} (${itemRows[0].nama_barang}) di pos ${locName}.`,
      ]
    );

    await conn.commit();

    const [cRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM claims WHERE id = ? LIMIT 1',
      [id]
    );
    const [hRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM claim_status_history WHERE klaim_id = ? ORDER BY id ASC',
      [id]
    );

    res.status(201).json({ ok: true, klaim: mapClaimRow(cRows[0], hRows) });
  } catch (err) {
    await conn.rollback();
    console.error('Submit claim error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengirim pengajuan klaim.' });
  } finally {
    conn.release();
  }
});

router.patch('/:id/read', requireRole('petugas', 'admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.id, i.titik_pengambilan_id FROM claims c
       INNER JOIN items i ON i.id = c.barang_id
       WHERE c.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Data klaim tidak ditemukan.' });
      return;
    }
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      rows[0].titik_pengambilan_id !== currentUser.titikPengambilanId
    ) {
      res.status(403).json({
        ok: false,
        error: 'Anda hanya dapat menandai klaim pada pos penugasan Anda.',
      });
      return;
    }
    await pool.query('UPDATE claims SET dibaca_petugas = 1 WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Mark claim read error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menandai klaim sudah dibaca.' });
  }
});

router.patch('/:id/status', requireRole('petugas', 'admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const klaimId = req.params.id;
    const status = String(req.body?.status ?? '');
    const catatanPetugas = req.body?.catatanPetugas
      ? String(req.body.catatanPetugas).trim()
      : '';

    const allowedStatuses = [
      'Menunggu Pemeriksaan',
      'Sedang Diverifikasi',
      'Dapat Dilanjutkan ke Penyerahan',
      'Ditolak',
      'Selesai',
    ];
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ ok: false, error: 'Status klaim tidak valid.' });
      return;
    }

    const [claimRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM claims WHERE id = ? LIMIT 1',
      [klaimId]
    );
    if (claimRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Data klaim tidak ditemukan.' });
      return;
    }

    const target = claimRows[0];
    const [itemRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [target.barang_id]
    );

    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      itemRows[0] &&
      itemRows[0].titik_pengambilan_id !== currentUser.titikPengambilanId
    ) {
      res.status(403).json({
        ok: false,
        error: 'Anda hanya dapat memproses klaim pada pos penugasan Anda.',
      });
      return;
    }

    if (status === 'Ditolak' && !catatanPetugas) {
      res.status(400).json({
        ok: false,
        error: 'Penolakan klaim wajib disertai catatan alasan untuk User.',
      });
      return;
    }

    const now = toMySqlDateTime();
    const note = catatanPetugas || `Status diperbarui menjadi ${status}.`;

    await conn.beginTransaction();

    await conn.query(
      `UPDATE claims SET status = ?, catatan_petugas = ?, dibaca_petugas = 1, diperbarui_pada = ? WHERE id = ?`,
      [status, catatanPetugas || target.catatan_petugas || null, now, klaimId]
    );

    await conn.query(
      `INSERT INTO claim_status_history (klaim_id, status, waktu, oleh_nama, catatan)
       VALUES (?, ?, ?, ?, ?)`,
      [klaimId, status, now, currentUser.nama, note]
    );

    await insertActivityLog({
      aksi: 'Pembaruan Status Klaim',
      detail: `Klaim ${target.kode_klaim} (${itemRows[0]?.nama_barang ?? ''}) diperbarui menjadi "${status}".`,
      kategoriLog: 'klaim',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    console.error('Update claim status error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui status klaim.' });
  } finally {
    conn.release();
  }
});

export default router;
