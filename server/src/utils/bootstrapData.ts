import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  mapCategoryRow,
  mapClaimRow,
  mapConversationRow,
  mapFoundReportRow,
  mapItemRow,
  mapLocationRow,
  mapLogRow,
  mapUserRow,
  toMySqlDateTime,
  type SafeUserDto,
} from './serializers.js';

export async function insertActivityLog(params: {
  aksi: string;
  detail: string;
  kategoriLog:
    | 'pendataan'
    | 'laporan'
    | 'klaim'
    | 'penyerahan'
    | 'moderasi'
    | 'pengguna'
    | 'sistem';
  actorNama: string;
  actorPeran: 'mahasiswa' | 'petugas' | 'admin';
}) {
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const waktu = toMySqlDateTime();
  await pool.query(
    `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, waktu, params.actorNama, params.actorPeran, params.aksi, params.detail, params.kategoriLog]
  );
}

export async function loadBootstrapData(
  currentUser: SafeUserDto | null,
  guestSessionId: string
) {
  const [locRows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM locations WHERE id IN ('pos-satpam', 'ruang-pengajaran', 'upt-lab') ORDER BY FIELD(id, 'pos-satpam', 'ruang-pengajaran', 'upt-lab')"
  );
  const [catRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM categories ORDER BY id ASC'
  );
  const [itemRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM items ORDER BY dibuat_pada DESC'
  );
  const [handoverRows] = await pool.query<RowDataPacket[]>('SELECT * FROM handovers');

  const handoverByItem = new Map<string, RowDataPacket>();
  for (const h of handoverRows) {
    handoverByItem.set(h.barang_id, h);
  }

  const items = itemRows.map((row) => mapItemRow(row, handoverByItem.get(row.id)));

  // Claims scoped by role
  let claimRows: RowDataPacket[] = [];
  if (currentUser?.peran === 'admin') {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM claims ORDER BY diperbarui_pada DESC'
    );
    claimRows = rows;
  } else if (currentUser?.peran === 'petugas') {
    if (currentUser.titikPengambilanId) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT c.* FROM claims c
         INNER JOIN items i ON i.id = c.barang_id
         WHERE i.titik_pengambilan_id = ?
         ORDER BY c.diperbarui_pada DESC`,
        [currentUser.titikPengambilanId]
      );
      claimRows = rows;
    } else {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM claims ORDER BY diperbarui_pada DESC'
      );
      claimRows = rows;
    }
  } else if (currentUser?.peran === 'mahasiswa') {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM claims WHERE user_id = ? ORDER BY diperbarui_pada DESC',
      [currentUser.id]
    );
    claimRows = rows;
  }

  const historyByClaim = new Map<string, RowDataPacket[]>();
  if (claimRows.length > 0) {
    const claimIds = claimRows.map((c) => c.id);
    const [histRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM claim_status_history WHERE klaim_id IN (?) ORDER BY id ASC',
      [claimIds]
    );
    for (const h of histRows) {
      const list = historyByClaim.get(h.klaim_id) ?? [];
      list.push(h);
      historyByClaim.set(h.klaim_id, list);
    }
  }

  const claims = claimRows.map((c) => mapClaimRow(c, historyByClaim.get(c.id) ?? []));

  // Conversations strictly scoped: Admin melihat semua, User melihat miliknya, Tamu melihat sesinya, Petugas TIDAK memiliki akses chat
  let convRows: RowDataPacket[] = [];
  if (!currentUser) {
    if (guestSessionId) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM conversations
         WHERE tipe_pengirim = 'tamu' AND guest_session_id = ?
         ORDER BY diperbarui_pada DESC`,
        [guestSessionId]
      );
      convRows = rows;
    }
  } else if (currentUser.peran === 'mahasiswa') {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM conversations
       WHERE tipe_pengirim = 'user' AND user_id = ?
       ORDER BY diperbarui_pada DESC`,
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
    const convIds = convRows.map((c) => c.id);
    const [msgRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chat_messages WHERE percakapan_id IN (?) ORDER BY waktu ASC, id ASC',
      [convIds]
    );
    for (const m of msgRows) {
      const list = msgByConv.get(m.percakapan_id) ?? [];
      list.push(m);
      msgByConv.set(m.percakapan_id, list);
    }
  }

  const conversations = convRows.map((c) =>
    mapConversationRow(c, msgByConv.get(c.id) ?? [])
  );

  // Found item reports strictly scoped by role / guest session
  let reportRows: RowDataPacket[] = [];
  if (!currentUser) {
    if (guestSessionId) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM found_item_reports
         WHERE guest_session_id = ?
         ORDER BY updated_at DESC`,
        [guestSessionId]
      );
      reportRows = rows;
    }
  } else if (currentUser.peran === 'mahasiswa') {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM found_item_reports
       WHERE reporter_user_id = ?
       ORDER BY updated_at DESC`,
      [currentUser.id]
    );
    reportRows = rows;
  } else if (currentUser.peran === 'petugas') {
    if (currentUser.titikPengambilanId) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM found_item_reports
         WHERE destination_location_id = ?
         ORDER BY updated_at DESC`,
        [currentUser.titikPengambilanId]
      );
      reportRows = rows;
    }
  } else {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM found_item_reports ORDER BY updated_at DESC'
    );
    reportRows = rows;
  }

  const repHistoryMap = new Map<string, RowDataPacket[]>();
  if (reportRows.length > 0) {
    const reportIds = reportRows.map((r) => r.id);
    const [rhRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM found_report_status_history WHERE report_id IN (?) ORDER BY id ASC',
      [reportIds]
    );
    for (const h of rhRows) {
      const list = repHistoryMap.get(h.report_id) ?? [];
      list.push(h);
      repHistoryMap.set(h.report_id, list);
    }
  }

  const foundReports = reportRows.map((r) =>
    mapFoundReportRow(r, repHistoryMap.get(r.id) ?? [])
  );

  // Users and activity logs: full list for admin/officer logs; minimal for others
  let users: SafeUserDto[] = currentUser ? [currentUser] : [];
  if (currentUser?.peran === 'admin') {
    const [uRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM users ORDER BY created_at ASC'
    );
    users = uRows.map(mapUserRow);
  }

  let logs: ReturnType<typeof mapLogRow>[] = [];
  if (currentUser?.peran === 'admin' || currentUser?.peran === 'petugas') {
    const [lRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM activity_logs ORDER BY waktu DESC LIMIT 100'
    );
    logs = lRows.map(mapLogRow);
  }

  return {
    currentUser,
    items,
    categories: catRows.map(mapCategoryRow),
    locations: locRows.map(mapLocationRow),
    claims,
    conversations,
    foundReports,
    users,
    logs,
    demoMode: env.allowDemoMode,
  };
}
