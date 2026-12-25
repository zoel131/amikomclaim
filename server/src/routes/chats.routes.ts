import { Router } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import {
  getGuestSessionHeader,
  requireRole,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { INVALID_LOCATION_ERROR, isAllowedLocationId } from '../utils/locations.js';
import { mapConversationRow, toMySqlDateTime } from '../utils/serializers.js';

const router = Router();

const OFFICER_FORBIDDEN_MSG =
  'Petugas Pos tidak memiliki hak akses ke fitur Chat Administrator.';

function rejectOfficer(req: AuthenticatedRequest, res: import('express').Response): boolean {
  if (req.user?.peran === 'petugas') {
    res.status(403).json({ ok: false, error: OFFICER_FORBIDDEN_MSG });
    return true;
  }
  return false;
}

router.get('/', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    if (rejectOfficer(authedReq, res)) return;
    const currentUser = authedReq.user;
    const guestSessionId = getGuestSessionHeader(req);

    let convRows: RowDataPacket[] = [];
    if (!currentUser) {
      if (guestSessionId) {
        const [rows] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM conversations WHERE tipe_pengirim = 'tamu' AND guest_session_id = ? ORDER BY diperbarui_pada DESC`,
          [guestSessionId]
        );
        convRows = rows;
      }
    } else if (currentUser.peran === 'mahasiswa') {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM conversations WHERE tipe_pengirim = 'user' AND user_id = ? ORDER BY diperbarui_pada DESC`,
        [currentUser.id]
      );
      convRows = rows;
    } else if (currentUser.peran === 'admin') {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM conversations ORDER BY diperbarui_pada DESC'
      );
      convRows = rows;
    }

    const msgByConv = new Map<string, RowDataPacket[]>();
    if (convRows.length > 0) {
      const ids = convRows.map((c) => c.id);
      const [msgRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM chat_messages WHERE percakapan_id IN (?) ORDER BY waktu ASC, id ASC',
        [ids]
      );
      for (const m of msgRows) {
        const list = msgByConv.get(m.percakapan_id) ?? [];
        list.push(m);
        msgByConv.set(m.percakapan_id, list);
      }
    }

    res.json({
      ok: true,
      conversations: convRows.map((c) => mapConversationRow(c, msgByConv.get(c.id) ?? [])),
    });
  } catch (err) {
    console.error('Get chats error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat daftar percakapan.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    if (rejectOfficer(authedReq, res)) return;
    const currentUser = authedReq.user;
    const guestSessionId = getGuestSessionHeader(req);
    const convId = req.params.id;

    const [convRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM conversations WHERE id = ? LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Percakapan tidak ditemukan.' });
      return;
    }
    const target = convRows[0];
    const allowed =
      currentUser?.peran === 'admin' ||
      (currentUser?.peran === 'mahasiswa' &&
        target.tipe_pengirim === 'user' &&
        target.user_id === currentUser.id) ||
      (!currentUser &&
        target.tipe_pengirim === 'tamu' &&
        target.guest_session_id === guestSessionId);

    if (!allowed) {
      res.status(403).json({ ok: false, error: 'Akses ke percakapan ini ditolak.' });
      return;
    }

    const [msgRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chat_messages WHERE percakapan_id = ? ORDER BY waktu ASC, id ASC',
      [convId]
    );
    res.json({ ok: true, conversation: mapConversationRow(target, msgRows) });
  } catch (err) {
    console.error('Get chat detail error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat riwayat percakapan.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    if (rejectOfficer(authedReq, res)) return;
    const currentUser = authedReq.user;
    const guestSessionId = getGuestSessionHeader(req);

    const topik = String(req.body?.topik ?? '').trim() || 'Pertanyaan Umum';
    const lokasi = req.body?.titikPengambilanId
      ? String(req.body.titikPengambilanId).trim()
      : null;
    if (lokasi && !isAllowedLocationId(lokasi)) {
      res.status(400).json({ ok: false, error: INVALID_LOCATION_ERROR });
      return;
    }
    const targetUserId = req.body?.targetUserId
      ? String(req.body.targetUserId).trim()
      : null;
    const namaPengirim = req.body?.namaPengirim
      ? String(req.body.namaPengirim).trim()
      : '';
    const forceNew = Boolean(req.body?.forceNew);

    if (targetUserId) {
      if (!currentUser || currentUser.peran !== 'admin') {
        res.status(403).json({ ok: false, error: 'Hanya Administrator yang dapat memulai chat ke pengguna.' });
        return;
      }

      if (!forceNew) {
        const [existing] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM conversations WHERE tipe_pengirim = 'user' AND user_id = ? ORDER BY diperbarui_pada DESC LIMIT 1`,
          [targetUserId]
        );
        if (existing.length > 0) {
          const [msgRows] = await pool.query<RowDataPacket[]>(
            'SELECT * FROM chat_messages WHERE percakapan_id = ? ORDER BY waktu ASC, id ASC',
            [existing[0].id]
          );
          res.json({ ok: true, conversation: mapConversationRow(existing[0], msgRows) });
          return;
        }
      }

      const [userRows] = await pool.query<RowDataPacket[]>(
        'SELECT nama FROM users WHERE id = ? LIMIT 1',
        [targetUserId]
      );
      const id = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = toMySqlDateTime();
      await pool.query(
        `INSERT INTO conversations (id, tipe_pengirim, user_id, user_nama, topik, titik_pengambilan_id, status, belum_dibaca_user, belum_dibaca_petugas, diperbarui_pada)
         VALUES (?, 'user', ?, ?, ?, ?, 'Terbuka', 0, 0, ?)`,
        [id, targetUserId, userRows[0]?.nama ?? 'User Terdaftar', topik, lokasi, now]
      );
      const [created] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM conversations WHERE id = ? LIMIT 1',
        [id]
      );
      res.status(201).json({ ok: true, conversation: mapConversationRow(created[0], []) });
      return;
    }

    if (currentUser && currentUser.peran === 'mahasiswa') {
      if (!forceNew) {
        const [existing] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM conversations WHERE tipe_pengirim = 'user' AND user_id = ? AND status = 'Terbuka' ORDER BY diperbarui_pada DESC LIMIT 1`,
          [currentUser.id]
        );
        if (existing.length > 0) {
          const [msgRows] = await pool.query<RowDataPacket[]>(
            'SELECT * FROM chat_messages WHERE percakapan_id = ? ORDER BY waktu ASC, id ASC',
            [existing[0].id]
          );
          res.json({ ok: true, conversation: mapConversationRow(existing[0], msgRows) });
          return;
        }
      }

      const id = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = toMySqlDateTime();
      await pool.query(
        `INSERT INTO conversations (id, tipe_pengirim, user_id, user_nama, topik, titik_pengambilan_id, status, belum_dibaca_user, belum_dibaca_petugas, diperbarui_pada)
         VALUES (?, 'user', ?, ?, ?, ?, 'Terbuka', 0, 0, ?)`,
        [id, currentUser.id, currentUser.nama, topik, lokasi, now]
      );
      const [created] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM conversations WHERE id = ? LIMIT 1',
        [id]
      );
      res.status(201).json({ ok: true, conversation: mapConversationRow(created[0], []) });
      return;
    }

    if (currentUser?.peran === 'admin') {
      res.status(400).json({ ok: false, error: 'Pilih target user untuk memulai percakapan baru.' });
      return;
    }

    // Pengunjung publik (belum login)
    if (!guestSessionId) {
      res.status(400).json({ ok: false, error: 'Sesi pengunjung tidak ditemukan.' });
      return;
    }

    if (!forceNew) {
      const [existing] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM conversations WHERE tipe_pengirim = 'tamu' AND guest_session_id = ? AND status = 'Terbuka' ORDER BY diperbarui_pada DESC LIMIT 1`,
        [guestSessionId]
      );
      if (existing.length > 0) {
        const [msgRows] = await pool.query<RowDataPacket[]>(
          'SELECT * FROM chat_messages WHERE percakapan_id = ? ORDER BY waktu ASC, id ASC',
          [existing[0].id]
        );
        res.json({ ok: true, conversation: mapConversationRow(existing[0], msgRows) });
        return;
      }
    }

    const id = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const now = toMySqlDateTime();
    await pool.query(
      `INSERT INTO conversations (id, tipe_pengirim, guest_session_id, user_nama, topik, titik_pengambilan_id, status, belum_dibaca_user, belum_dibaca_petugas, diperbarui_pada)
       VALUES (?, 'tamu', ?, ?, ?, ?, 'Terbuka', 0, 0, ?)`,
      [id, guestSessionId, namaPengirim || 'Pengunjung', topik, lokasi, now]
    );
    const [created] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM conversations WHERE id = ? LIMIT 1',
      [id]
    );
    res.status(201).json({ ok: true, conversation: mapConversationRow(created[0], []) });
  } catch (err) {
    console.error('Open chat error:', err);
    res.status(500).json({ ok: false, error: 'Gagal membuka percakapan chat.' });
  }
});

router.post('/:id/messages', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    if (rejectOfficer(authedReq, res)) return;
    const currentUser = authedReq.user;
    const guestSessionId = getGuestSessionHeader(req);
    const convId = req.params.id;
    const clean = String(req.body?.isi ?? '').trim();
    const senderNameOverride = req.body?.senderName
      ? String(req.body.senderName).trim()
      : '';

    if (!clean) {
      res.status(400).json({ ok: false, error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const [convRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM conversations WHERE id = ? LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Percakapan tidak ditemukan.' });
      return;
    }

    const target = convRows[0];

    if (!currentUser) {
      if (target.tipe_pengirim !== 'tamu' || target.guest_session_id !== guestSessionId) {
        res.status(403).json({
          ok: false,
          error: 'Anda hanya dapat mengirim pesan pada sesi chat Anda sendiri.',
        });
        return;
      }
    } else if (currentUser.peran === 'mahasiswa') {
      if (target.tipe_pengirim !== 'user' || target.user_id !== currentUser.id) {
        res.status(403).json({
          ok: false,
          error: 'Anda tidak memiliki akses ke percakapan pengguna lain.',
        });
        return;
      }
    }

    const now = toMySqlDateTime();
    const isVisitorSide = !currentUser || currentUser.peran === 'mahasiswa';
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const pengirimId = currentUser ? currentUser.id : guestSessionId;
    const pengirimNama = currentUser
      ? currentUser.nama
      : senderNameOverride || target.user_nama || 'Pengunjung';
    const pengirimPeran = currentUser ? currentUser.peran : 'tamu';

    await pool.query(
      `INSERT INTO chat_messages (id, percakapan_id, pengirim_id, pengirim_nama, pengirim_peran, isi, waktu)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [msgId, convId, pengirimId, pengirimNama, pengirimPeran, clean, now]
    );

    if (isVisitorSide) {
      await pool.query(
        `UPDATE conversations
         SET diperbarui_pada = ?, status = 'Terbuka', belum_dibaca_petugas = belum_dibaca_petugas + 1, belum_dibaca_user = 0
         WHERE id = ?`,
        [now, convId]
      );
    } else {
      await pool.query(
        `UPDATE conversations
         SET diperbarui_pada = ?, belum_dibaca_user = belum_dibaca_user + 1, belum_dibaca_petugas = 0
         WHERE id = ?`,
        [now, convId]
      );
    }

    const [updatedConvRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM conversations WHERE id = ? LIMIT 1',
      [convId]
    );
    const [msgRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chat_messages WHERE percakapan_id = ? ORDER BY waktu ASC, id ASC',
      [convId]
    );

    res.status(201).json({
      ok: true,
      conversation: mapConversationRow(updatedConvRows[0], msgRows),
    });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ ok: false, error: 'Gagal mengirim pesan chat.' });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    if (rejectOfficer(authedReq, res)) return;
    const currentUser = authedReq.user;
    const guestSessionId = getGuestSessionHeader(req);
    const convId = req.params.id;

    const [convRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM conversations WHERE id = ? LIMIT 1',
      [convId]
    );
    if (convRows.length === 0) {
      res.status(404).json({ ok: false, error: 'Percakapan tidak ditemukan.' });
      return;
    }
    const target = convRows[0];

    if (!currentUser) {
      if (target.tipe_pengirim === 'tamu' && target.guest_session_id === guestSessionId) {
        await pool.query('UPDATE conversations SET belum_dibaca_user = 0 WHERE id = ?', [
          convId,
        ]);
      }
      res.json({ ok: true });
      return;
    }

    if (currentUser.peran === 'mahasiswa') {
      if (target.tipe_pengirim === 'user' && target.user_id === currentUser.id) {
        await pool.query('UPDATE conversations SET belum_dibaca_user = 0 WHERE id = ?', [
          convId,
        ]);
      }
      res.json({ ok: true });
      return;
    }

    await pool.query('UPDATE conversations SET belum_dibaca_petugas = 0 WHERE id = ?', [
      convId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Mark chat read error:', err);
    res.status(500).json({ ok: false, error: 'Gagal menandai percakapan dibaca.' });
  }
});

router.patch('/:id/status', requireRole('admin'), async (req, res) => {
  try {
    const convId = req.params.id;
    const status = req.body?.status === 'Selesai' ? 'Selesai' : 'Terbuka';
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM conversations WHERE id = ? LIMIT 1',
      [convId]
    );
    if (rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Percakapan tidak ditemukan.' });
      return;
    }
    await pool.query('UPDATE conversations SET status = ? WHERE id = ?', [status, convId]);
    res.json({ ok: true, status });
  } catch (err) {
    console.error('Update chat status error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memperbarui status percakapan.' });
  }
});

export default router;
