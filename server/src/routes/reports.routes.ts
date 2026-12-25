import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import {
  getGuestSessionHeader,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { persistImageIfDataUrl } from '../middleware/upload.js';
import { INVALID_LOCATION_ERROR, isAllowedLocationId } from '../utils/locations.js';
import { mapFoundReportRow, mapItemRow, toMySqlDateTime } from '../utils/serializers.js';

const router = Router();

function normalizeContact(value: string): string {
  return value.trim().toLowerCase().replace(/[\s\-()]/g, '');
}

function validateOptionalPhone(raw: string): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  if (!/^[+\d\s\-()]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: null,
      error: 'Format nomor WhatsApp tidak valid (gunakan awalan 08... atau +62..., 8–15 digit).',
    };
  }
  const digits = trimmed.replace(/\D/g, '');
  const validPrefix = digits.startsWith('0') || digits.startsWith('62');
  if (digits.length < 8 || digits.length > 15 || !validPrefix) {
    return {
      valid: false,
      normalized: null,
      error: 'Format nomor WhatsApp tidak valid (gunakan awalan 08... atau +62..., 8–15 digit).',
    };
  }
  return { valid: true, normalized: trimmed };
}

async function fetchReportWithHistory(reportId: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM found_item_reports WHERE id = ? LIMIT 1',
    [reportId]
  );
  if (rows.length === 0) return null;
  const [hist] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM found_report_status_history WHERE report_id = ? ORDER BY id ASC',
    [reportId]
  );
  return mapFoundReportRow(rows[0], hist);
}

router.get('/', async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user;
    const guestSessionId = getGuestSessionHeader(req);
    const statusFilter = req.query.status ? String(req.query.status).trim() : '';
    const posFilter = req.query.location ? String(req.query.location).trim() : '';

    let rows: RowDataPacket[] = [];
    const where: string[] = [];
    const params: unknown[] = [];

    if (!currentUser) {
      if (!guestSessionId) {
        res.json({ ok: true, reports: [] });
        return;
      }
      where.push('guest_session_id = ?');
      params.push(guestSessionId);
    } else if (currentUser.peran === 'mahasiswa') {
      where.push('reporter_user_id = ?');
      params.push(currentUser.id);
    } else if (currentUser.peran === 'petugas') {
      if (!currentUser.titikPengambilanId) {
        res.json({ ok: true, reports: [] });
        return;
      }
      where.push('destination_location_id = ?');
      params.push(currentUser.titikPengambilanId);
    } else if (posFilter && posFilter !== 'semua') {
      where.push('destination_location_id = ?');
      params.push(posFilter);
    }

    if (statusFilter && statusFilter !== 'semua') {
      where.push('status = ?');
      params.push(statusFilter);
    }

    const sql =
      `SELECT * FROM found_item_reports` +
      (where.length > 0 ? ` WHERE ${where.join(' AND ')}` : '') +
      ` ORDER BY updated_at DESC`;

    const [fetched] = await pool.query<RowDataPacket[]>(sql, params);
    rows = fetched;

    const histMap = new Map<string, RowDataPacket[]>();
    if (rows.length > 0) {
      const ids = rows.map((r) => r.id);
      const [histRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM found_report_status_history WHERE report_id IN (?) ORDER BY id ASC',
        [ids]
      );
      for (const h of histRows) {
        const list = histMap.get(h.report_id) ?? [];
        list.push(h);
        histMap.set(h.report_id, list);
      }
    }

    res.json({
      ok: true,
      reports: rows.map((r) => mapFoundReportRow(r, histMap.get(r.id) ?? [])),
    });
  } catch (err) {
    console.error('Get reports error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat data laporan penemuan.' });
  }
});

router.get('/stats', requireRole('admin', 'petugas'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const params: unknown[] = [];
    const whereClause =
      currentUser.peran === 'petugas' ? 'WHERE destination_location_id = ?' : '';
    if (currentUser.peran === 'petugas') {
      params.push(currentUser.titikPengambilanId || '');
    }

    const [byStatus] = await pool.query<RowDataPacket[]>(
      `SELECT status, COUNT(*) AS total FROM found_item_reports ${whereClause} GROUP BY status`,
      params
    );
    const [byPos] = await pool.query<RowDataPacket[]>(
      `SELECT destination_location_id, COUNT(*) AS total FROM found_item_reports ${whereClause} GROUP BY destination_location_id`,
      params
    );
    const [totalRow] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM found_item_reports ${whereClause}`,
      params
    );

    res.json({
      ok: true,
      stats: {
        total: Number(totalRow[0]?.total ?? 0),
        byStatus: Object.fromEntries(byStatus.map((r) => [r.status, Number(r.total)])),
        byLocation: Object.fromEntries(
          byPos.map((r) => [r.destination_location_id, Number(r.total)])
        ),
      },
    });
  } catch (err) {
    console.error('Report stats error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat statistik laporan.' });
  }
});

router.post('/track', async (req, res) => {
  try {
    const reportCode = String(req.body?.reportCode ?? '').trim().toUpperCase();
    const contact = normalizeContact(String(req.body?.contact ?? ''));

    if (!reportCode || !contact) {
      res.status(400).json({
        ok: false,
        error: 'Masukkan kode laporan dan nomor WhatsApp/email pelapor.',
      });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports WHERE UPPER(report_code) = ? LIMIT 1',
      [reportCode]
    );
    if (rows.length === 0) {
      res.status(404).json({
        ok: false,
        error: 'Laporan tidak ditemukan atau kontak verifikasi tidak sesuai.',
      });
      return;
    }

    const rep = rows[0];
    const phoneMatch =
      Boolean(rep.reporter_phone) &&
      normalizeContact(String(rep.reporter_phone)) === contact;
    const emailMatch =
      Boolean(rep.reporter_email) &&
      normalizeContact(String(rep.reporter_email ?? '')) === contact;

    if (!phoneMatch && !emailMatch) {
      res.status(403).json({
        ok: false,
        error: 'Laporan tidak ditemukan atau kontak verifikasi tidak sesuai.',
      });
      return;
    }

    const report = await fetchReportWithHistory(rep.id);
    res.json({ ok: true, report });
  } catch (err) {
    console.error('Track report error:', err);
    res.status(500).json({ ok: false, error: 'Gagal melacak laporan penemuan.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user;
    const guestSessionId = getGuestSessionHeader(req);
    const reportId = req.params.id;

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports WHERE id = ? LIMIT 1',
      [reportId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Laporan tidak ditemukan.' });
      return;
    }

    const r = rows[0];
    const allowed =
      currentUser?.peran === 'admin' ||
      (currentUser?.peran === 'petugas' &&
        r.destination_location_id === currentUser.titikPengambilanId) ||
      (currentUser?.peran === 'mahasiswa' && r.reporter_user_id === currentUser.id) ||
      (!currentUser && guestSessionId && r.guest_session_id === guestSessionId);

    if (!allowed) {
      res.status(403).json({ ok: false, error: 'Anda tidak memiliki akses ke laporan ini.' });
      return;
    }

    const report = await fetchReportWithHistory(reportId);
    res.json({ ok: true, report });
  } catch (err) {
    console.error('Get report detail error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat detail laporan.' });
  }
});

router.post('/', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user;
    const guestSessionId = getGuestSessionHeader(req);

    if (currentUser && (currentUser.peran === 'petugas' || currentUser.peran === 'admin')) {
      res.status(403).json({
        ok: false,
        error: 'Gunakan akun Pengguna atau pengunjung untuk membuat laporan penemuan.',
      });
      return;
    }

    const statementConfirmed = Boolean(req.body?.statementConfirmed);
    if (!statementConfirmed) {
      res.status(400).json({
        ok: false,
        error: 'Centang pernyataan kebenaran informasi sebelum mengirim laporan.',
      });
      return;
    }

    const reporterName = currentUser
      ? currentUser.nama
      : String(req.body?.reporterName ?? '').trim();
    const reporterNim = currentUser
      ? currentUser.nim || null
      : req.body?.reporterNim
        ? String(req.body.reporterNim).trim()
        : null;
    const reporterPhoneRaw = String(req.body?.reporterPhone ?? '').trim();
    const reporterEmail = currentUser
      ? currentUser.email
      : req.body?.reporterEmail
        ? String(req.body.reporterEmail).trim().toLowerCase()
        : null;

    const itemName = String(req.body?.itemName ?? '').trim();
    const categoryId = String(req.body?.categoryId ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const foundDate = String(req.body?.foundDate ?? '').slice(0, 10);
    const foundLocation = String(req.body?.foundLocation ?? '').trim();
    const chronology = req.body?.chronology ? String(req.body.chronology).trim() : null;
    const destinationLocationId = String(req.body?.destinationLocationId ?? '').trim();

    if (!reporterName) {
      res.status(400).json({ ok: false, error: 'Nama lengkap pelapor wajib diisi.' });
      return;
    }
    const phoneValidation = validateOptionalPhone(reporterPhoneRaw);
    if (!phoneValidation.valid) {
      res.status(400).json({ ok: false, error: phoneValidation.error });
      return;
    }
    const reporterPhone = phoneValidation.normalized;
    if (
      !itemName ||
      !categoryId ||
      !description ||
      !foundDate ||
      !foundLocation ||
      !destinationLocationId
    ) {
      res.status(400).json({
        ok: false,
        error: 'Lengkapi seluruh informasi barang, penemuan, dan Pos tujuan penyerahan.',
      });
      return;
    }
    if (!isAllowedLocationId(destinationLocationId)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }

    let photoUrl = '';
    try {
      photoUrl = persistImageIfDataUrl(String(req.body?.photoUrl ?? ''));
    } catch (imgErr) {
      res.status(400).json({
        ok: false,
        error: imgErr instanceof Error ? imgErr.message : 'Foto barang tidak valid.',
      });
      return;
    }

    if (!photoUrl) {
      res.status(400).json({ ok: false, error: 'Foto barang wajib diunggah (JPG/PNG).' });
      return;
    }

    const [catRows] = await conn.query<RowDataPacket[]>(
      'SELECT id FROM categories WHERE id = ? LIMIT 1',
      [categoryId]
    );
    if (catRows.length === 0) {
      res.status(400).json({ ok: false, error: 'Kategori barang tidak valid.' });
      return;
    }

    const [locRows] = await conn.query<RowDataPacket[]>(
      'SELECT id, nama FROM locations WHERE id = ? LIMIT 1',
      [destinationLocationId]
    );
    if (locRows.length === 0) {
      res.status(400).json({ ok: false, error: 'Pos tujuan penyerahan tidak valid.' });
      return;
    }

    // Cek duplikasi cepat dalam 2 menit terakhir
    const [dupRows] = await conn.query<RowDataPacket[]>(
      `SELECT id FROM found_item_reports
       WHERE LOWER(item_name) = LOWER(?)
         AND destination_location_id = ?
         AND LOWER(reporter_name) = LOWER(?)
         AND COALESCE(reporter_phone, '') = ?
         AND created_at >= (NOW() - INTERVAL 2 MINUTE)
       LIMIT 1`,
      [itemName, destinationLocationId, reporterName, reporterPhone ?? '']
    );
    if (dupRows.length > 0) {
      res.status(409).json({
        ok: false,
        error: 'Laporan serupa baru saja dikirim. Periksa riwayat laporan Anda.',
      });
      return;
    }

    const [countRows] = await conn.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM found_item_reports'
    );
    const reportCode = `LPR-2026-${Number(countRows[0]?.total ?? 0) + 404}`;
    const id = `lpr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const now = toMySqlDateTime();

    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO found_item_reports (
        id, report_code, reporter_user_id, guest_session_id, reporter_name, reporter_nim,
        reporter_phone, reporter_email, item_name, category_id, description, photo_url,
        found_date, found_location, chronology, destination_location_id, status,
        read_by_officer, read_by_admin, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Penyerahan', 0, 0, ?, ?)`,
      [
        id,
        reportCode,
        currentUser ? currentUser.id : null,
        !currentUser ? guestSessionId || null : null,
        reporterName,
        reporterNim,
        reporterPhone,
        reporterEmail,
        itemName,
        categoryId,
        description,
        photoUrl,
        foundDate,
        foundLocation,
        chronology,
        destinationLocationId,
        now,
        now,
      ]
    );

    await conn.query(
      `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
       VALUES (?, 'Menunggu Penyerahan', ?, ?, ?)`,
      [
        id,
        now,
        reporterName,
        `Laporan penemuan dikirim ke pos ${locRows[0].nama}. Silakan bawa barang fisik ke pos tujuan.`,
      ]
    );

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, 'mahasiswa', 'Laporan Penemuan Barang Baru', ?, 'laporan')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        reporterName,
        `${reporterName} melaporkan ${reportCode} (${itemName}) untuk diserahkan ke pos ${locRows[0].nama}.`,
      ]
    );

    await conn.commit();

    const report = await fetchReportWithHistory(id);
    res.status(201).json({ ok: true, report });
  } catch (err) {
    await conn.rollback();
    console.error('Create report error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengirim laporan penemuan barang.' });
  } finally {
    conn.release();
  }
});

router.patch('/:id/read', requireRole('petugas', 'admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const reportId = req.params.id;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT destination_location_id FROM found_item_reports WHERE id = ? LIMIT 1',
      [reportId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Laporan tidak ditemukan.' });
      return;
    }

    if (currentUser.peran === 'petugas') {
      if (rows[0].destination_location_id !== currentUser.titikPengambilanId) {
        res.status(403).json({
          ok: false,
          error: 'Anda tidak memiliki akses ke laporan pos lain.',
        });
        return;
      }
      await pool.query('UPDATE found_item_reports SET read_by_officer = 1 WHERE id = ?', [
        reportId,
      ]);
    } else {
      await pool.query('UPDATE found_item_reports SET read_by_admin = 1 WHERE id = ?', [
        reportId,
      ]);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Mark report read error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menandai laporan sudah dibaca.' });
  }
});

// UC-15: Verifikasi Penerimaan Barang (khusus Petugas Pos tujuan)
router.post('/:id/receive', requireRole('petugas'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const reportId = req.params.id;
    const note = req.body?.note ? String(req.body.note).trim() : '';

    await conn.beginTransaction();

    const [repRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports WHERE id = ? LIMIT 1 FOR UPDATE',
      [reportId]
    );
    if (repRows.length === 0) {
      await conn.rollback();
      res.status(404).json({ ok: false, error: 'Laporan tidak ditemukan.' });
      return;
    }

    const rep = repRows[0];
    if (rep.destination_location_id !== currentUser.titikPengambilanId) {
      await conn.rollback();
      res.status(403).json({
        ok: false,
        error: 'Hanya Petugas Pos tujuan yang dapat mengonfirmasi penerimaan barang ini.',
      });
      return;
    }

    if (rep.item_id || rep.status === 'Barang Diterima Pos' || rep.status === 'Selesai') {
      await conn.rollback();
      res.status(409).json({
        ok: false,
        error:
          'Laporan ini sudah pernah dikonfirmasi penerimaannya dan telah terhubung ke barang resmi.',
      });
      return;
    }

    if (rep.status === 'Ditolak') {
      await conn.rollback();
      res.status(400).json({
        ok: false,
        error: 'Laporan yang sudah ditolak tidak dapat dikonfirmasi diterima.',
      });
      return;
    }

    const [countRows] = await conn.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM items'
    );
    const nextNum = Number(countRows[0]?.total ?? 0) + 106;
    const kodeBarang = `AC-2026-${nextNum}`;
    const itemId = `brg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const now = toMySqlDateTime();

    await conn.query(
      `INSERT INTO items (id, kode_barang, nama_barang, kategori_id, deskripsi, foto, tanggal_ditemukan, lokasi_ditemukan, titik_pengambilan_id, status, dicatat_oleh_id, dicatat_oleh_nama, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Tersimpan', ?, ?, ?)`,
      [
        itemId,
        kodeBarang,
        rep.item_name,
        rep.category_id,
        rep.description,
        rep.photo_url,
        String(rep.found_date).slice(0, 10),
        rep.found_location,
        rep.destination_location_id,
        currentUser.id,
        currentUser.nama,
        now,
      ]
    );

    await conn.query(
      `UPDATE found_item_reports
       SET status = 'Barang Diterima Pos',
           received_by = ?,
           received_by_name = ?,
           received_at = ?,
           item_id = ?,
           read_by_officer = 1,
           rejection_reason = NULL,
           updated_at = ?
       WHERE id = ?`,
      [currentUser.id, currentUser.nama, now, itemId, now, reportId]
    );

    const historyNote =
      note ||
      `Barang fisik cocok dengan laporan dan resmi masuk katalog publik dengan kode ${kodeBarang}.`;
    await conn.query(
      `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
       VALUES (?, 'Barang Diterima Pos', ?, ?, ?)`,
      [reportId, now, currentUser.nama, historyNote]
    );

    const [locRows] = await conn.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [rep.destination_location_id]
    );
    const locName = locRows[0]?.nama ?? rep.destination_location_id;

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, 'petugas', 'Verifikasi Penerimaan Barang', ?, 'laporan')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        currentUser.nama,
        `Menerima barang fisik dari laporan ${rep.report_code} (${rep.item_name}) di pos ${locName} → resmi masuk katalog sebagai ${kodeBarang}.`,
      ]
    );

    await conn.commit();

    const [createdItemRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    const report = await fetchReportWithHistory(reportId);
    res.json({
      ok: true,
      report,
      item: mapItemRow(createdItemRows[0]),
    });
  } catch (err) {
    await conn.rollback();
    console.error('Receive report error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengonfirmasi penerimaan barang.' });
  } finally {
    conn.release();
  }
});

// Tolak atau minta perbaikan laporan (khusus Petugas Pos tujuan)
router.post('/:id/reject', requireRole('petugas'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const reportId = req.params.id;
    const reason = String(req.body?.reason ?? '').trim();
    const targetStatus =
      req.body?.status === 'Perlu Perbaikan' ? 'Perlu Perbaikan' : 'Ditolak';

    if (!reason || reason.length < 5) {
      res.status(400).json({
        ok: false,
        error: 'Sertakan alasan penolakan atau catatan perbaikan minimal 5 karakter.',
      });
      return;
    }

    const [repRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports WHERE id = ? LIMIT 1',
      [reportId]
    );
    if (repRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Laporan tidak ditemukan.' });
      return;
    }
    const rep = repRows[0];
    if (rep.destination_location_id !== currentUser.titikPengambilanId) {
      res.status(403).json({
        ok: false,
        error: 'Anda tidak memiliki akses ke laporan pos lain.',
      });
      return;
    }
    if (rep.item_id || rep.status === 'Barang Diterima Pos' || rep.status === 'Selesai') {
      res.status(409).json({
        ok: false,
        error: 'Barang sudah diterima dan tidak dapat ditolak melalui menu ini.',
      });
      return;
    }

    const now = toMySqlDateTime();
    await conn.beginTransaction();

    await conn.query(
      `UPDATE found_item_reports
       SET status = ?, rejection_reason = ?, read_by_officer = 1, updated_at = ?
       WHERE id = ?`,
      [targetStatus, reason, now, reportId]
    );

    await conn.query(
      `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
       VALUES (?, ?, ?, ?, ?)`,
      [reportId, targetStatus, now, currentUser.nama, reason]
    );

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, 'petugas', ?, ?, 'laporan')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        currentUser.nama,
        targetStatus === 'Perlu Perbaikan'
          ? 'Permintaan Perbaikan Laporan'
          : 'Penolakan Penerimaan Barang',
        `${rep.report_code} (${rep.item_name}) ditandai "${targetStatus}": ${reason}`,
      ]
    );

    await conn.commit();
    const report = await fetchReportWithHistory(reportId);
    res.json({ ok: true, report });
  } catch (err) {
    await conn.rollback();
    console.error('Reject report error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui status laporan.' });
  } finally {
    conn.release();
  }
});

// Pengawasan pusat Administrator (tidak membuat barang resmi)
router.patch('/:id/moderate', requireRole('admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const reportId = req.params.id;
    const adminNote = req.body?.adminNote ? String(req.body.adminNote).trim() : '';
    const nextStatus = req.body?.status ? String(req.body.status).trim() : '';

    const allowedAdminStatuses = ['', 'Perlu Perbaikan', 'Ditolak', 'Selesai'];
    if (!allowedAdminStatuses.includes(nextStatus)) {
      res.status(400).json({
        ok: false,
        error:
          'Administrator hanya dapat memberi catatan pengawasan atau menandai Perlu Perbaikan / Ditolak / Selesai.',
      });
      return;
    }

    const [rows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports WHERE id = ? LIMIT 1',
      [reportId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Laporan tidak ditemukan.' });
      return;
    }
    const rep = rows[0];
    const now = toMySqlDateTime();
    const finalStatus = nextStatus || rep.status;

    await conn.beginTransaction();

    await conn.query(
      `UPDATE found_item_reports
       SET status = ?, admin_note = ?, read_by_admin = 1, updated_at = ?
       WHERE id = ?`,
      [finalStatus, adminNote || rep.admin_note, now, reportId]
    );

    if (nextStatus || adminNote) {
      await conn.query(
        `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
         VALUES (?, ?, ?, ?, ?)`,
        [
          reportId,
          finalStatus,
          now,
          currentUser.nama,
          adminNote || `Catatan pengawasan Administrator (${finalStatus}).`,
        ]
      );
    }

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, 'admin', 'Pengawasan Laporan Penemuan', ?, 'moderasi')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        currentUser.nama,
        `Meninjau ${rep.report_code} (${rep.item_name}) -> status ${finalStatus}. ${adminNote}`,
      ]
    );

    await conn.commit();
    const report = await fetchReportWithHistory(reportId);
    res.json({ ok: true, report });
  } catch (err) {
    await conn.rollback();
    console.error('Moderate report error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menyimpan catatan pengawasan.' });
  } finally {
    conn.release();
  }
});

export default router;
