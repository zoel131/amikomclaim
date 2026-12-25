import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { persistImageIfDataUrl } from '../middleware/upload.js';
import { insertActivityLog } from '../utils/bootstrapData.js';
import { INVALID_LOCATION_ERROR, isAllowedLocationId } from '../utils/locations.js';
import { mapItemRow, toMySqlDateTime } from '../utils/serializers.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [itemRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items ORDER BY dibuat_pada DESC'
    );
    const [handoverRows] = await pool.query<RowDataPacket[]>('SELECT * FROM handovers');
    const handoverByItem = new Map<string, RowDataPacket>();
    for (const h of handoverRows) handoverByItem.set(h.barang_id, h);
    res.json({
      ok: true,
      items: itemRows.map((row) => mapItemRow(row, handoverByItem.get(row.id))),
    });
  } catch (err) {
    console.error('Get items error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat data barang.' });
  }
});

router.post('/', requireRole('petugas', 'admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const namaBarang = String(req.body?.namaBarang ?? '').trim();
    const kategoriId = String(req.body?.kategoriId ?? '').trim();
    const deskripsi = String(req.body?.deskripsi ?? '').trim();
    const tanggalDitemukan = String(req.body?.tanggalDitemukan ?? '').slice(0, 10);
    const lokasiDitemukan = String(req.body?.lokasiDitemukan ?? '').trim();
    const titikPengambilanId =
      currentUser.peran === 'petugas' && currentUser.titikPengambilanId
        ? currentUser.titikPengambilanId
        : String(req.body?.titikPengambilanId ?? '').trim();
    let foto = '';
    try {
      foto = persistImageIfDataUrl(String(req.body?.foto ?? ''));
    } catch (imgErr) {
      res.status(400).json({
        ok: false,
        error: imgErr instanceof Error ? imgErr.message : 'Format foto tidak valid.',
      });
      return;
    }

    if (
      !namaBarang ||
      !kategoriId ||
      !deskripsi ||
      !tanggalDitemukan ||
      !lokasiDitemukan ||
      !titikPengambilanId ||
      !foto
    ) {
      res.status(400).json({
        ok: false,
        error: 'Lengkapi seluruh data barang temuan sebelum menyimpan.',
      });
      return;
    }
    if (!isAllowedLocationId(titikPengambilanId)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM items'
    );
    const nextNum = Number(countRows[0]?.total ?? 0) + 106;
    const kodeBarang = `AC-2026-${nextNum}`;
    const id = `brg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const dibuatPada = toMySqlDateTime();

    await pool.query(
      `INSERT INTO items (id, kode_barang, nama_barang, kategori_id, deskripsi, foto, tanggal_ditemukan, lokasi_ditemukan, titik_pengambilan_id, status, dicatat_oleh_id, dicatat_oleh_nama, dibuat_pada)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Tersimpan', ?, ?, ?)`,
      [
        id,
        kodeBarang,
        namaBarang,
        kategoriId,
        deskripsi,
        foto,
        tanggalDitemukan,
        lokasiDitemukan,
        titikPengambilanId,
        currentUser.id,
        currentUser.nama,
        dibuatPada,
      ]
    );

    const [locRows] = await pool.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [titikPengambilanId]
    );
    const locName = locRows[0]?.nama ?? titikPengambilanId;

    await insertActivityLog({
      aksi: 'Pendataan Barang Temuan',
      detail: `Mencatat ${kodeBarang} (${namaBarang}) di pos ${locName}.`,
      kategoriLog: 'pendataan',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    const [createdRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [id]
    );
    res.status(201).json({ ok: true, item: mapItemRow(createdRows[0]) });
  } catch (err) {
    console.error('Create item error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menyimpan data barang temuan.' });
  }
});

router.patch('/:id', requireRole('petugas', 'admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const itemId = req.params.id;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Barang tidak ditemukan.' });
      return;
    }

    const existing = rows[0];
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      existing.titik_pengambilan_id !== currentUser.titikPengambilanId
    ) {
      res.status(403).json({
        ok: false,
        error: 'Petugas Pos hanya dapat mengubah barang pada Pos penugasannya.',
      });
      return;
    }
    const namaBarang =
      req.body?.namaBarang !== undefined
        ? String(req.body.namaBarang).trim()
        : existing.nama_barang;
    const kategoriId =
      req.body?.kategoriId !== undefined
        ? String(req.body.kategoriId).trim()
        : existing.kategori_id;
    const deskripsi =
      req.body?.deskripsi !== undefined
        ? String(req.body.deskripsi).trim()
        : existing.deskripsi;
    const lokasiDitemukan =
      req.body?.lokasiDitemukan !== undefined
        ? String(req.body.lokasiDitemukan).trim()
        : existing.lokasi_ditemukan;
    const titikPengambilanId =
      currentUser.peran === 'petugas' && currentUser.titikPengambilanId
        ? currentUser.titikPengambilanId
        : req.body?.titikPengambilanId !== undefined
          ? String(req.body.titikPengambilanId).trim()
          : existing.titik_pengambilan_id;

    if (!isAllowedLocationId(titikPengambilanId)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }

    await pool.query(
      `UPDATE items SET nama_barang = ?, kategori_id = ?, deskripsi = ?, lokasi_ditemukan = ?, titik_pengambilan_id = ? WHERE id = ?`,
      [namaBarang, kategoriId, deskripsi, lokasiDitemukan, titikPengambilanId, itemId]
    );

    await insertActivityLog({
      aksi: 'Pembaruan Data Barang',
      detail: `Memperbarui informasi ${existing.kode_barang} (${namaBarang}).`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Update item error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui data barang.' });
  }
});

router.patch('/:id/status', requireRole('petugas', 'admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const itemId = req.params.id;
    const status = String(req.body?.status ?? '');
    if (!['Tersimpan', 'Sudah Diambil', 'Disembunyikan'].includes(status)) {
      res.status(400).json({ ok: false, error: 'Status barang tidak valid.' });
      return;
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Barang tidak ditemukan.' });
      return;
    }
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      rows[0].titik_pengambilan_id !== currentUser.titikPengambilanId
    ) {
      res.status(403).json({
        ok: false,
        error: 'Petugas Pos hanya dapat mengubah status barang pada Pos penugasannya.',
      });
      return;
    }

    await pool.query('UPDATE items SET status = ? WHERE id = ?', [status, itemId]);
    await insertActivityLog({
      aksi: 'Perubahan Status Barang',
      detail: `Status ${rows[0].kode_barang} diubah menjadi ${status}.`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengubah status barang.' });
  }
});

router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const itemId = req.params.id;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Barang tidak ditemukan.' });
      return;
    }

    await pool.query('DELETE FROM items WHERE id = ?', [itemId]);
    await insertActivityLog({
      aksi: 'Penghapusan Data Barang',
      detail: `Menghapus data ${rows[0].kode_barang} (${rows[0].nama_barang}).`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Delete item error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menghapus barang.' });
  }
});

router.post('/:id/handover', requireRole('petugas', 'admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const itemId = req.params.id;
    const klaimId = req.body?.klaimId ? String(req.body.klaimId) : undefined;
    const namaPenerima = String(req.body?.namaPenerima ?? '').trim();
    const nimAtauIdentitas = String(req.body?.nimAtauIdentitas ?? '').trim();
    const catatanVerifikasi = String(req.body?.catatanVerifikasi ?? '').trim();
    const ktmTerverifikasi = Boolean(req.body?.ktmTerverifikasi);
    const izinPublikasiFoto = Boolean(req.body?.izinPublikasiFoto);
    let fotoDokumentasi = '';
    try {
      fotoDokumentasi = persistImageIfDataUrl(
        String(req.body?.fotoDokumentasi ?? '')
      );
    } catch (imgErr) {
      res.status(400).json({
        ok: false,
        error: imgErr instanceof Error ? imgErr.message : 'Foto dokumentasi tidak valid.',
      });
      return;
    }

    if (!namaPenerima || !nimAtauIdentitas || !ktmTerverifikasi || !fotoDokumentasi) {
      res.status(400).json({
        ok: false,
        error: 'Lengkapi data penerima, verifikasi KTM asli, dan foto dokumentasi penyerahan.',
      });
      return;
    }

    const [itemRows] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    if (itemRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Barang tidak ditemukan.' });
      return;
    }

    const target = itemRows[0];
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      target.titik_pengambilan_id !== currentUser.titikPengambilanId
    ) {
      res.status(403).json({
        ok: false,
        error: 'Petugas Pos hanya dapat menyerahkan barang pada Pos penugasannya.',
      });
      return;
    }
    const now = toMySqlDateTime();

    await conn.beginTransaction();

    await conn.query(
      `REPLACE INTO handovers (barang_id, nama_penerima, nim_atau_identitas, catatan_verifikasi, ktm_terverifikasi, foto_dokumentasi, tanggal_serah_terima, diserahkan_oleh_id, diserahkan_oleh_nama, izin_publikasi_foto)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId,
        namaPenerima,
        nimAtauIdentitas,
        catatanVerifikasi,
        ktmTerverifikasi ? 1 : 0,
        fotoDokumentasi,
        now,
        currentUser.id,
        currentUser.nama,
        izinPublikasiFoto ? 1 : 0,
      ]
    );

    await conn.query("UPDATE items SET status = 'Sudah Diambil' WHERE id = ?", [itemId]);

    const [locRows] = await conn.query<RowDataPacket[]>(
      'SELECT nama FROM locations WHERE id = ? LIMIT 1',
      [target.titik_pengambilan_id]
    );
    const locName = locRows[0]?.nama ?? target.titik_pengambilan_id;

    let matchingClaims: RowDataPacket[] = [];
    if (klaimId) {
      const [cRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM claims WHERE id = ?',
        [klaimId]
      );
      matchingClaims = cRows;
    } else {
      const [cRows] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM claims WHERE barang_id = ? AND status NOT IN ('Ditolak', 'Selesai')",
        [itemId]
      );
      matchingClaims = cRows;
    }

    for (const c of matchingClaims) {
      await conn.query(
        `UPDATE claims SET status = 'Selesai', dibaca_petugas = 1, diperbarui_pada = ?, catatan_petugas = ? WHERE id = ?`,
        [
          now,
          `Barang telah diserahkan kepada ${namaPenerima} pada pos ${locName}.`,
          c.id,
        ]
      );
      await conn.query(
        `INSERT INTO claim_status_history (klaim_id, status, waktu, oleh_nama, catatan)
         VALUES (?, 'Selesai', ?, ?, ?)`,
        [c.id, now, currentUser.nama, 'Serah terima barang dikonfirmasi dan didokumentasikan.']
      );
    }

    // Jika barang berasal dari Laporan Penemuan, tandai laporan sebagai Selesai
    const [linkedReports] = await conn.query<RowDataPacket[]>(
      'SELECT id FROM found_item_reports WHERE item_id = ? LIMIT 1',
      [itemId]
    );
    if (linkedReports.length > 0) {
      await conn.query(
        `UPDATE found_item_reports SET status = 'Selesai', updated_at = ? WHERE id = ?`,
        [now, linkedReports[0].id]
      );
      await conn.query(
        `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
         VALUES (?, 'Selesai', ?, ?, ?)`,
        [
          linkedReports[0].id,
          now,
          currentUser.nama,
          `Barang (${target.kode_barang}) telah diserahterimakan kepada pemilik sah (${namaPenerima}).`,
        ]
      );
    }

    await conn.query(
      `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
       VALUES (?, ?, ?, ?, ?, ?, 'penyerahan')`,
      [
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        now,
        currentUser.nama,
        currentUser.peran,
        'Penyerahan Barang Otomatis',
        `${target.kode_barang} (${target.nama_barang}) diserahkan kepada ${namaPenerima} dan otomatis dipindahkan ke halaman Barang Sudah Diambil.`,
      ]
    );

    await conn.commit();

    const [updatedItems] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    const [updatedHandover] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM handovers WHERE barang_id = ? LIMIT 1',
      [itemId]
    );
    res.json({
      ok: true,
      item: mapItemRow(updatedItems[0], updatedHandover[0]),
    });
  } catch (err) {
    await conn.rollback();
    console.error('Handover error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengonfirmasi penyerahan barang.' });
  } finally {
    conn.release();
  }
});

router.patch('/:id/privacy', requireRole('admin'), async (req, res) => {
  try {
    const currentUser = (req as AuthenticatedRequest).user!;
    const itemId = req.params.id;
    const izinPublikasiFoto = Boolean(req.body?.izinPublikasiFoto);

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT kode_barang FROM items WHERE id = ? LIMIT 1',
      [itemId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Arsip barang tidak ditemukan.' });
      return;
    }

    await pool.query(
      'UPDATE handovers SET izin_publikasi_foto = ? WHERE barang_id = ?',
      [izinPublikasiFoto ? 1 : 0, itemId]
    );

    await insertActivityLog({
      aksi: 'Pengaturan Privasi Foto Arsip',
      detail: `Izin publikasi foto arsip ${rows[0].kode_barang} diubah menjadi ${
        izinPublikasiFoto ? 'Terbuka dengan Persetujuan' : 'Disamarkan (Privat)'
      }.`,
      kategoriLog: 'moderasi',
      actorNama: currentUser.nama,
      actorPeran: currentUser.peran,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Privacy update error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui privasi foto arsip.' });
  }
});

export default router;
