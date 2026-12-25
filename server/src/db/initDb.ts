import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { createBootstrapConnection, pool } from '../config/db.js';
import { env } from '../config/env.js';
import { toMySqlDateTime } from '../utils/serializers.js';
import {
  INITIAL_CATEGORIES,
  INITIAL_CLAIMS,
  INITIAL_CONVERSATIONS,
  INITIAL_FOUND_REPORTS,
  INITIAL_ITEMS,
  INITIAL_LOGS,
  INITIAL_USERS,
  INITIAL_LOCATIONS as OFFICIAL_LOCATIONS,
} from './seedFixtures.js';

export async function resetAndSeedDatabase(): Promise<void> {
  const schemaSql = fs.readFileSync(env.schemaSqlPath, 'utf8');
  const bootstrapConn = await createBootstrapConnection();

  try {
    await bootstrapConn.query(schemaSql);
  } finally {
    await bootstrapConn.end();
  }

  const conn = await pool.getConnection();
  try {
    // Pastikan kolom & ENUM pada database lama ter-upgrade aman tanpa error
    const [convStatusCol] = await conn.query<import('mysql2/promise').RowDataPacket[]>(
      "SHOW COLUMNS FROM conversations LIKE 'status'"
    );
    if (convStatusCol.length === 0) {
      await conn.query(
        "ALTER TABLE conversations ADD COLUMN status ENUM('Terbuka', 'Selesai') NOT NULL DEFAULT 'Terbuka' AFTER titik_pengambilan_id"
      );
    }
    await conn.query(
      "ALTER TABLE activity_logs MODIFY COLUMN kategori_log ENUM('pendataan', 'laporan', 'klaim', 'penyerahan', 'moderasi', 'pengguna', 'sistem') NOT NULL"
    );
    await conn.query(
      'ALTER TABLE found_item_reports MODIFY COLUMN reporter_phone VARCHAR(40) NULL'
    );

    await conn.beginTransaction();
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE activity_logs');
    await conn.query('TRUNCATE TABLE found_report_status_history');
    await conn.query('TRUNCATE TABLE found_item_reports');
    await conn.query('TRUNCATE TABLE chat_messages');
    await conn.query('TRUNCATE TABLE conversations');
    await conn.query('TRUNCATE TABLE claim_status_history');
    await conn.query('TRUNCATE TABLE claims');
    await conn.query('TRUNCATE TABLE handovers');
    await conn.query('TRUNCATE TABLE items');
    await conn.query('TRUNCATE TABLE users');
    await conn.query('TRUNCATE TABLE categories');
    await conn.query('TRUNCATE TABLE locations');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    for (const loc of OFFICIAL_LOCATIONS) {
      await conn.query(
        'INSERT INTO locations (id, nama, lokasi, jam_operasional, keterangan) VALUES (?, ?, ?, ?, ?)',
        [loc.id, loc.nama, loc.lokasi, loc.jamOperasional, loc.keterangan]
      );
    }

    for (const cat of INITIAL_CATEGORIES) {
      await conn.query('INSERT INTO categories (id, nama) VALUES (?, ?)', [cat.id, cat.nama]);
    }

    const hashCache = new Map<string, string>();
    for (const u of INITIAL_USERS) {
      let hash = hashCache.get(u.password);
      if (!hash) {
        hash = u.password ? await bcrypt.hash(u.password, 10) : '';
        hashCache.set(u.password, hash);
      }
      await conn.query(
        `INSERT INTO users (id, nama, email, nim, no_telepon, password_hash, peran, aktif, titik_pengambilan_id, auth_provider, google_sub, profil_lengkap)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          u.id,
          u.nama,
          u.email.toLowerCase(),
          u.nim ?? null,
          u.noTelepon ?? '',
          hash,
          u.peran,
          u.aktif ? 1 : 0,
          u.titikPengambilanId ?? null,
          u.authProvider ?? 'local',
          ('googleSub' in u ? (u as { googleSub?: string }).googleSub : null) ?? null,
          u.profilLengkap === false ? 0 : 1,
        ]
      );
    }

    for (const item of INITIAL_ITEMS) {
      await conn.query(
        `INSERT INTO items (id, kode_barang, nama_barang, kategori_id, deskripsi, foto, tanggal_ditemukan, lokasi_ditemukan, titik_pengambilan_id, status, dicatat_oleh_id, dicatat_oleh_nama, dibuat_pada)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.kodeBarang,
          item.namaBarang,
          item.kategoriId,
          item.deskripsi,
          item.foto,
          item.tanggalDitemukan,
          item.lokasiDitemukan,
          item.titikPengambilanId,
          item.status,
          item.dicatatOlehId,
          item.dicatatOlehNama,
          toMySqlDateTime(item.dibuatPada),
        ]
      );

      if (item.penyerahan) {
        const p = item.penyerahan;
        await conn.query(
          `INSERT INTO handovers (barang_id, nama_penerima, nim_atau_identitas, catatan_verifikasi, ktm_terverifikasi, foto_dokumentasi, tanggal_serah_terima, diserahkan_oleh_id, diserahkan_oleh_nama, izin_publikasi_foto)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id,
            p.namaPenerima,
            p.nimAtauIdentitas,
            p.catatanVerifikasi,
            p.ktmTerverifikasi ? 1 : 0,
            p.fotoDokumentasi,
            toMySqlDateTime(p.tanggalSerahTerima),
            p.diserahkanOlehId,
            p.diserahkanOlehNama,
            p.izinPublikasiFoto ? 1 : 0,
          ]
        );
      }
    }

    for (const cl of INITIAL_CLAIMS) {
      await conn.query(
        `INSERT INTO claims (id, kode_klaim, barang_id, user_id, nama_pengklaim, identitas_kampus, kontak_pengklaim, ciri_khusus, informasi_tambahan, status, catatan_petugas, dibaca_petugas, dibuat_pada, diperbarui_pada)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cl.id,
          cl.kodeKlaim,
          cl.barangId,
          cl.userId,
          cl.namaPengklaim,
          cl.identitasKampus ?? '',
          cl.kontakPengklaim ?? null,
          cl.ciriKhusus,
          cl.informasiTambahan ?? null,
          cl.status,
          cl.catatanPetugas ?? null,
          cl.dibacaPetugas ? 1 : 0,
          toMySqlDateTime(cl.dibuatPada),
          toMySqlDateTime(cl.diperbaruiPada),
        ]
      );

      for (const h of cl.riwayatStatus) {
        await conn.query(
          `INSERT INTO claim_status_history (klaim_id, status, waktu, oleh_nama, catatan)
           VALUES (?, ?, ?, ?, ?)`,
          [cl.id, h.status, toMySqlDateTime(h.waktu), h.olehNama, h.catatan ?? null]
        );
      }
    }

    for (const conv of INITIAL_CONVERSATIONS) {
      await conn.query(
        `INSERT INTO conversations (id, barang_id, klaim_id, tipe_pengirim, guest_session_id, user_id, user_nama, topik, titik_pengambilan_id, status, belum_dibaca_user, belum_dibaca_petugas, diperbarui_pada)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          conv.id,
          conv.barangId ?? null,
          conv.klaimId ?? null,
          conv.tipePengirim,
          conv.guestSessionId ?? null,
          conv.userId ?? null,
          conv.userNama,
          conv.topik,
          conv.titikPengambilanId ?? null,
          conv.status ?? 'Terbuka',
          conv.belumDibacaUser,
          conv.belumDibacaPetugas,
          toMySqlDateTime(conv.diperbaruiPada),
        ]
      );

      for (const m of conv.pesan) {
        await conn.query(
          `INSERT INTO chat_messages (id, percakapan_id, pengirim_id, pengirim_nama, pengirim_peran, isi, waktu)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            m.id,
            conv.id,
            m.pengirimId,
            m.pengirimNama,
            m.pengirimPeran,
            m.isi,
            toMySqlDateTime(m.waktu),
          ]
        );
      }
    }

    for (const rep of INITIAL_FOUND_REPORTS) {
      await conn.query(
        `INSERT INTO found_item_reports (
          id, report_code, reporter_user_id, guest_session_id, reporter_name, reporter_nim,
          reporter_phone, reporter_email, item_name, category_id, description, photo_url,
          found_date, found_location, chronology, destination_location_id, status,
          rejection_reason, admin_note, read_by_officer, read_by_admin, received_by,
          received_by_name, received_at, item_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          rep.id,
          rep.reportCode,
          rep.reporterUserId ?? null,
          rep.guestSessionId ?? null,
          rep.reporterName,
          rep.reporterNim ?? null,
          rep.reporterPhone,
          rep.reporterEmail ?? null,
          rep.itemName,
          rep.categoryId,
          rep.description,
          rep.photoUrl,
          rep.foundDate,
          rep.foundLocation,
          rep.chronology ?? null,
          rep.destinationLocationId,
          rep.status,
          rep.rejectionReason ?? null,
          rep.adminNote ?? null,
          rep.readByOfficer ? 1 : 0,
          rep.readByAdmin ? 1 : 0,
          rep.receivedBy ?? null,
          rep.receivedByName ?? null,
          rep.receivedAt ? toMySqlDateTime(rep.receivedAt) : null,
          rep.itemId ?? null,
          toMySqlDateTime(rep.createdAt),
          toMySqlDateTime(rep.updatedAt),
        ]
      );

      for (const h of rep.riwayatStatus) {
        await conn.query(
          `INSERT INTO found_report_status_history (report_id, status, waktu, oleh_nama, catatan)
           VALUES (?, ?, ?, ?, ?)`,
          [rep.id, h.status, toMySqlDateTime(h.waktu), h.olehNama, h.catatan ?? null]
        );
      }
    }

    for (const log of INITIAL_LOGS) {
      await conn.query(
        `INSERT INTO activity_logs (id, waktu, aktor_nama, aktor_peran, aksi, detail, kategori_log)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          log.id,
          toMySqlDateTime(log.waktu),
          log.aktorNama,
          log.aktorPeran,
          log.aksi,
          log.detail,
          log.kategoriLog,
        ]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  resetAndSeedDatabase()
    .then(async () => {
      console.log('Database amikomclaim berhasil diinisialisasi dan di-seed ke MySQL!');
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Gagal inisialisasi database amikomclaim:', err);
      await pool.end();
      process.exit(1);
    });
}
