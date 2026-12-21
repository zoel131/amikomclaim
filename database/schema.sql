CREATE DATABASE IF NOT EXISTS amikomclaim
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE amikomclaim;

CREATE TABLE IF NOT EXISTS locations (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  lokasi VARCHAR(255) NOT NULL,
  jam_operasional VARCHAR(120) NOT NULL,
  keterangan TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  nim VARCHAR(64) NULL UNIQUE,
  no_telepon VARCHAR(40) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL DEFAULT '',
  peran ENUM('mahasiswa', 'petugas', 'admin') NOT NULL DEFAULT 'mahasiswa',
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  titik_pengambilan_id VARCHAR(64) NULL,
  auth_provider ENUM('local', 'google') NOT NULL DEFAULT 'local',
  google_sub VARCHAR(191) NULL,
  profil_lengkap TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_location
    FOREIGN KEY (titik_pengambilan_id) REFERENCES locations(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS items (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  kode_barang VARCHAR(64) NOT NULL UNIQUE,
  nama_barang VARCHAR(191) NOT NULL,
  kategori_id VARCHAR(64) NOT NULL,
  deskripsi TEXT NOT NULL,
  foto VARCHAR(500) NOT NULL,
  tanggal_ditemukan DATE NOT NULL,
  lokasi_ditemukan VARCHAR(255) NOT NULL,
  titik_pengambilan_id VARCHAR(64) NOT NULL,
  status ENUM('Tersimpan', 'Sudah Diambil', 'Disembunyikan') NOT NULL DEFAULT 'Tersimpan',
  dicatat_oleh_id VARCHAR(64) NOT NULL,
  dicatat_oleh_nama VARCHAR(150) NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_items_category
    FOREIGN KEY (kategori_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_items_location
    FOREIGN KEY (titik_pengambilan_id) REFERENCES locations(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS handovers (
  barang_id VARCHAR(64) NOT NULL PRIMARY KEY,
  nama_penerima VARCHAR(150) NOT NULL,
  nim_atau_identitas VARCHAR(120) NOT NULL,
  catatan_verifikasi TEXT NOT NULL,
  ktm_terverifikasi TINYINT(1) NOT NULL DEFAULT 1,
  foto_dokumentasi VARCHAR(500) NOT NULL,
  tanggal_serah_terima DATETIME NOT NULL,
  diserahkan_oleh_id VARCHAR(64) NOT NULL,
  diserahkan_oleh_nama VARCHAR(150) NOT NULL,
  izin_publikasi_foto TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_handovers_item
    FOREIGN KEY (barang_id) REFERENCES items(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claims (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  kode_klaim VARCHAR(64) NOT NULL UNIQUE,
  barang_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  nama_pengklaim VARCHAR(150) NOT NULL,
  identitas_kampus VARCHAR(120) NOT NULL,
  kontak_pengklaim VARCHAR(64) NULL,
  ciri_khusus TEXT NOT NULL,
  informasi_tambahan TEXT NULL,
  status ENUM('Menunggu Pemeriksaan', 'Sedang Diverifikasi', 'Dapat Dilanjutkan ke Penyerahan', 'Ditolak', 'Selesai') NOT NULL DEFAULT 'Menunggu Pemeriksaan',
  catatan_petugas TEXT NULL,
  dibaca_petugas TINYINT(1) NOT NULL DEFAULT 0,
  dibuat_pada DATETIME NOT NULL,
  diperbarui_pada DATETIME NOT NULL,
  CONSTRAINT fk_claims_item
    FOREIGN KEY (barang_id) REFERENCES items(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_claims_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS claim_status_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  klaim_id VARCHAR(64) NOT NULL,
  status ENUM('Menunggu Pemeriksaan', 'Sedang Diverifikasi', 'Dapat Dilanjutkan ke Penyerahan', 'Ditolak', 'Selesai') NOT NULL,
  waktu DATETIME NOT NULL,
  oleh_nama VARCHAR(150) NOT NULL,
  catatan TEXT NULL,
  CONSTRAINT fk_history_claim
    FOREIGN KEY (klaim_id) REFERENCES claims(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversations (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  barang_id VARCHAR(64) NULL,
  klaim_id VARCHAR(64) NULL,
  tipe_pengirim ENUM('tamu', 'user') NOT NULL DEFAULT 'tamu',
  guest_session_id VARCHAR(120) NULL,
  user_id VARCHAR(64) NULL,
  user_nama VARCHAR(150) NOT NULL,
  topik VARCHAR(150) NOT NULL DEFAULT 'Pertanyaan Umum',
  titik_pengambilan_id VARCHAR(64) NULL,
  status ENUM('Terbuka', 'Selesai') NOT NULL DEFAULT 'Terbuka',
  belum_dibaca_user INT NOT NULL DEFAULT 0,
  belum_dibaca_petugas INT NOT NULL DEFAULT 0,
  diperbarui_pada DATETIME NOT NULL,
  INDEX idx_conv_guest (guest_session_id),
  INDEX idx_conv_user (user_id),
  CONSTRAINT fk_conv_location
    FOREIGN KEY (titik_pengambilan_id) REFERENCES locations(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_conv_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  percakapan_id VARCHAR(64) NOT NULL,
  pengirim_id VARCHAR(120) NOT NULL,
  pengirim_nama VARCHAR(150) NOT NULL,
  pengirim_peran ENUM('mahasiswa', 'petugas', 'admin', 'tamu') NOT NULL,
  isi TEXT NOT NULL,
  waktu DATETIME NOT NULL,
  INDEX idx_msg_conv_time (percakapan_id, waktu),
  CONSTRAINT fk_msg_conv
    FOREIGN KEY (percakapan_id) REFERENCES conversations(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  waktu DATETIME NOT NULL,
  aktor_nama VARCHAR(150) NOT NULL,
  aktor_peran ENUM('mahasiswa', 'petugas', 'admin') NOT NULL,
  aksi VARCHAR(191) NOT NULL,
  detail TEXT NOT NULL,
  kategori_log ENUM('pendataan', 'laporan', 'klaim', 'penyerahan', 'moderasi', 'pengguna', 'sistem') NOT NULL,
  INDEX idx_logs_waktu (waktu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS found_item_reports (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  report_code VARCHAR(64) NOT NULL UNIQUE,
  reporter_user_id VARCHAR(64) NULL,
  guest_session_id VARCHAR(120) NULL,
  reporter_name VARCHAR(150) NOT NULL,
  reporter_nim VARCHAR(64) NULL,
  reporter_phone VARCHAR(40) NOT NULL,
  reporter_email VARCHAR(191) NULL,
  item_name VARCHAR(191) NOT NULL,
  category_id VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  photo_url VARCHAR(500) NOT NULL,
  found_date DATE NOT NULL,
  found_location VARCHAR(255) NOT NULL,
  chronology TEXT NULL,
  destination_location_id VARCHAR(64) NOT NULL,
  status ENUM('Menunggu Penyerahan', 'Barang Diterima Pos', 'Perlu Perbaikan', 'Ditolak', 'Selesai') NOT NULL DEFAULT 'Menunggu Penyerahan',
  rejection_reason TEXT NULL,
  admin_note TEXT NULL,
  read_by_officer TINYINT(1) NOT NULL DEFAULT 0,
  read_by_admin TINYINT(1) NOT NULL DEFAULT 0,
  received_by VARCHAR(64) NULL,
  received_by_name VARCHAR(150) NULL,
  received_at DATETIME NULL,
  item_id VARCHAR(64) NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reports_dest (destination_location_id, status),
  INDEX idx_reports_user (reporter_user_id),
  INDEX idx_reports_guest (guest_session_id),
  CONSTRAINT fk_reports_reporter
    FOREIGN KEY (reporter_user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_reports_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_reports_dest_location
    FOREIGN KEY (destination_location_id) REFERENCES locations(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_reports_receiver
    FOREIGN KEY (received_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_reports_item
    FOREIGN KEY (item_id) REFERENCES items(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS found_report_status_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  report_id VARCHAR(64) NOT NULL,
  status ENUM('Menunggu Penyerahan', 'Barang Diterima Pos', 'Perlu Perbaikan', 'Ditolak', 'Selesai') NOT NULL,
  waktu DATETIME NOT NULL,
  oleh_nama VARCHAR(150) NOT NULL,
  catatan TEXT NULL,
  CONSTRAINT fk_report_history_report
    FOREIGN KEY (report_id) REFERENCES found_item_reports(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
