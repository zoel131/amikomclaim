import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db.js';

const POS_SATPAM_DESC =
  'Pos pusat penerimaan barang temuan dari area umum kampus, parkir, kantin, masjid, dan penyerahan di luar jam kerja kantor.';

async function runMigration(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    console.log('=== Migrasi Non-Destruktif AmikomClaim (Revisi 1-3) ===');

    // 1. Izinkan reporter_phone bernilai NULL pada found_item_reports
    await conn.query(
      'ALTER TABLE found_item_reports MODIFY COLUMN reporter_phone VARCHAR(40) NULL'
    );
    console.log('[OK] Kolom found_item_reports.reporter_phone diubah menjadi NULLABLE.');

    await conn.beginTransaction();

    const [locRows] = await conn.query<RowDataPacket[]>(
      'SELECT id, nama FROM locations ORDER BY id ASC'
    );
    const locIds = new Set(locRows.map((r) => String(r.id)));
    console.log('Lokasi sebelum migrasi:', locRows.map((r) => `${r.id} (${r.nama})`).join(', '));

    // 2. Pastikan pos-satpam tersedia (rename dari ruang-satpam jika ada, menjaga FK CASCADE)
    if (locIds.has('ruang-satpam') && !locIds.has('pos-satpam')) {
      await conn.query(
        `UPDATE locations
         SET id = 'pos-satpam', nama = 'Pos Satpam', keterangan = ?
         WHERE id = 'ruang-satpam'`,
        [POS_SATPAM_DESC]
      );
      console.log('[OK] Lokasi ruang-satpam diubah menjadi pos-satpam (Pos Satpam).');
    } else if (!locIds.has('pos-satpam')) {
      await conn.query(
        `INSERT INTO locations (id, nama, lokasi, jam_operasional, keterangan)
         VALUES ('pos-satpam', 'Pos Satpam', 'Pos Keamanan Utama Gerbang Depan Kampus', '24 Jam (Setiap Hari)', ?)`,
        [POS_SATPAM_DESC]
      );
      console.log('[OK] Lokasi pos-satpam ditambahkan.');
    } else {
      await conn.query(
        `UPDATE locations
         SET nama = 'Pos Satpam', keterangan = ?
         WHERE id = 'pos-satpam'`,
        [POS_SATPAM_DESC]
      );
      if (locIds.has('ruang-satpam')) {
        await conn.query(
          "UPDATE items SET titik_pengambilan_id = 'pos-satpam' WHERE titik_pengambilan_id = 'ruang-satpam'"
        );
        await conn.query(
          "UPDATE users SET titik_pengambilan_id = 'pos-satpam' WHERE titik_pengambilan_id = 'ruang-satpam'"
        );
        await conn.query(
          "UPDATE found_item_reports SET destination_location_id = 'pos-satpam' WHERE destination_location_id = 'ruang-satpam'"
        );
        await conn.query(
          "UPDATE conversations SET titik_pengambilan_id = 'pos-satpam' WHERE titik_pengambilan_id = 'ruang-satpam'"
        );
        await conn.query("DELETE FROM locations WHERE id = 'ruang-satpam'");
        console.log('[OK] Referensi ruang-satpam dipindahkan ke pos-satpam.');
      }
    }

    // 3. Pindahkan data lama ruang-parkir ke pos-satpam tanpa menghapus data transaksi/pengguna
    const [itemsMoved] = await conn.query<import('mysql2/promise').ResultSetHeader>(
      `UPDATE items
       SET titik_pengambilan_id = 'pos-satpam',
           dicatat_oleh_nama = REPLACE(dicatat_oleh_nama, '(Petugas Parkir)', '(Petugas Pos Satpam)')
       WHERE titik_pengambilan_id = 'ruang-parkir'`
    );
    const [handoversUpdated] = await conn.query<import('mysql2/promise').ResultSetHeader>(
      `UPDATE handovers
       SET diserahkan_oleh_nama = REPLACE(diserahkan_oleh_nama, '(Petugas Parkir)', '(Petugas Pos Satpam)')
       WHERE diserahkan_oleh_nama LIKE '%(Petugas Parkir)%'`
    );
    const [usersMoved] = await conn.query<import('mysql2/promise').ResultSetHeader>(
      `UPDATE users
       SET titik_pengambilan_id = 'pos-satpam',
           nama = REPLACE(nama, '(Petugas Parkir)', '(Petugas Pos Satpam)')
       WHERE titik_pengambilan_id = 'ruang-parkir'`
    );
    const [reportsMoved] = await conn.query<import('mysql2/promise').ResultSetHeader>(
      `UPDATE found_item_reports
       SET destination_location_id = 'pos-satpam'
       WHERE destination_location_id = 'ruang-parkir'`
    );
    const [convsMoved] = await conn.query<import('mysql2/promise').ResultSetHeader>(
      `UPDATE conversations
       SET titik_pengambilan_id = 'pos-satpam'
       WHERE titik_pengambilan_id = 'ruang-parkir'`
    );

    console.log(
      `[OK] Data ruang-parkir dipindahkan ke pos-satpam -> items: ${itemsMoved.affectedRows}, handovers label: ${handoversUpdated.affectedRows}, users: ${usersMoved.affectedRows}, reports: ${reportsMoved.affectedRows}, conversations: ${convsMoved.affectedRows}`
    );

    // 4. Pastikan tidak ada lagi referensi ruang-parkir sebelum menghapus master row ruang-parkir
    const [remainingRows] = await conn.query<RowDataPacket[]>(
      `SELECT
        (SELECT COUNT(*) FROM items WHERE titik_pengambilan_id = 'ruang-parkir') +
        (SELECT COUNT(*) FROM users WHERE titik_pengambilan_id = 'ruang-parkir') +
        (SELECT COUNT(*) FROM found_item_reports WHERE destination_location_id = 'ruang-parkir') +
        (SELECT COUNT(*) FROM conversations WHERE titik_pengambilan_id = 'ruang-parkir') AS total_sisa`
    );
    const totalSisa = Number(remainingRows[0]?.total_sisa ?? 0);
    if (totalSisa > 0) {
      throw new Error(`Masih ada ${totalSisa} data yang merujuk ke ruang-parkir.`);
    }

    await conn.query("DELETE FROM locations WHERE id = 'ruang-parkir'");
    await conn.commit();

    // 5. Verifikasi hasil akhir
    const [finalLocs] = await conn.query<RowDataPacket[]>(
      "SELECT id, nama FROM locations ORDER BY FIELD(id, 'pos-satpam', 'ruang-pengajaran', 'upt-lab')"
    );
    const [itemCount] = await conn.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM items');
    const [userCount] = await conn.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM users');
    const [phoneCol] = await conn.query<RowDataPacket[]>(
      "SHOW COLUMNS FROM found_item_reports LIKE 'reporter_phone'"
    );
    const [movedCheck] = await conn.query<RowDataPacket[]>(
      "SELECT kode_barang, titik_pengambilan_id, status FROM items WHERE kode_barang IN ('AC-2026-103', 'AC-2026-100') ORDER BY kode_barang"
    );
    const [officerCheck] = await conn.query<RowDataPacket[]>(
      "SELECT id, nama, email, aktif, titik_pengambilan_id FROM users WHERE id = 'usr-ptg-4'"
    );

    console.log('--- VERIFIKASI AKHIR ---');
    console.log('Lokasi resmi:', JSON.stringify(finalLocs));
    console.log('Total items:', itemCount[0]?.total, '| Total users:', userCount[0]?.total);
    console.log('found_item_reports.reporter_phone Null:', phoneCol[0]?.Null);
    console.log('Barang lama ruang-parkir:', JSON.stringify(movedCheck));
    console.log('Petugas lama ruang-parkir:', JSON.stringify(officerCheck));
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

runMigration()
  .then(() => {
    console.log('Migrasi non-destruktif selesai tanpa menghapus data transaksi/pengguna.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Gagal menjalankan migrasi:', err);
    process.exit(1);
  });
