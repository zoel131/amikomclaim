# Panduan Menjalankan AmikomClaim Full-Stack (Node.js + Express + MySQL XAMPP)

Proyek ini sekarang sudah menggunakan arsitektur full-stack lokal:
- **Frontend:** React + Vite + Tailwind CSS (`src/`)
- **Backend API:** Node.js + Express + TypeScript (`server/`)
- **Database:** MySQL / MariaDB XAMPP (`database/schema.sql`, database `amikomclaim`)

---

## 1. Nyalakan MySQL di XAMPP
1. Buka **XAMPP Control Panel**.
2. Klik **Start** pada modul **MySQL** (pastikan berjalan di port `3306`, user default `root`, password kosong `""`).
3. *(Opsional)* Klik **Admin** pada MySQL untuk membuka **phpMyAdmin** (`http://localhost/phpmyadmin`).

---

## 2. Konfigurasi Environment Backend (`server/.env`)
File `server/.env` sudah disiapkan untuk konfigurasi default XAMPP:
```env
PORT=4000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=amikomclaim
JWT_SECRET=amikomclaim_dev_secret_change_me_2026
ALLOW_DEMO_MODE=true
GOOGLE_CLIENT_ID=
```
*(Ubah `ALLOW_DEMO_MODE=false` jika ingin menyembunyikan bilah pengalih peran demo saat presentasi selesai/rilis produksi.)*

---

## 3. Inisialisasi Tabel & Data Awal ke MySQL
Dari root folder `C:\Users\Asus\.gemini\antigravity\scratch\amikomclaim`:
```bash
npm run db:init
```
Perintah ini otomatis membuat database `amikomclaim`, **12 tabel relasional** (`locations`, `categories`, `users`, `items`, `handovers`, `claims`, `claim_status_history`, `conversations`, `chat_messages`, `found_item_reports`, `found_report_status_history`, `activity_logs`), serta mengisi data contoh (dengan password yang di-hash `bcryptjs`).

### Endpoint Baru & Revisi v2.0
- **Laporan Penemuan Barang (`/api/reports`):**
  - `GET /api/reports` — daftar laporan ter-scope berdasarkan role/sesi tamu
  - `GET /api/reports/stats` — statistik laporan (Admin semua Pos, Petugas posnya saja)
  - `POST /api/reports/track` — pelacakan publik aman (`reportCode` + `contact`)
  - `GET /api/reports/:id` — detail laporan
  - `POST /api/reports` — kirim laporan (Tamu & User login, anti-duplikasi cepat)
  - `PATCH /api/reports/:id/read` — tandai dibaca (Petugas Pos tujuan / Admin)
  - `POST /api/reports/:id/receive` — **UC-15 Verifikasi Penerimaan Barang** (khusus Petugas Pos tujuan, otomatis membuat barang resmi di `items` dengan kunci `item_id UNIQUE` anti-duplikat)
  - `POST /api/reports/:id/reject` — tolak / tandai `Perlu Perbaikan` (wajib alasan)
  - `PATCH /api/reports/:id/moderate` — pengawasan pusat Administrator (tanpa ACC fisik)
- **Chat Administrator (`/api/chats`):**
  - `GET /api/chats`, `GET /api/chats/:id`, `POST /api/chats`, `POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/status` (Admin menandai `Selesai`/`Terbuka`).
  - **Aturan RBAC:** seluruh endpoint `/api/chats*` **menolak role `petugas` (`403 Forbidden`)**; hanya Pengunjung (sesi sendiri), User (akun sendiri), dan Administrator yang dapat mengakses.
- **Catatan Deployment Vercel:**
  - Frontend React + Vite di-deploy melalui Vercel (branch `main`). Untuk menghubungkan frontend Vercel ke backend Express + MySQL, deploy folder `server/` ke layanan Node.js/VPS dengan database MySQL cloud dan arahkan proxy/base URL API serta isi `GOOGLE_CLIENT_ID`, `JWT_SECRET`, dan `DB_*` melalui environment variables (jangan menyimpan kredensial di frontend).

---

## 4. Menjalankan Backend & Frontend Secara Bersamaan
Buka **2 terminal** pada folder proyek (`amikomclaim`):

- **Terminal 1 (Backend Express + MySQL pada port `4000`):**
  ```bash
  npm run dev:server
  ```
- **Terminal 2 (Frontend Vite pada port `5173`, otomatis proxy `/api` ke port `4000`):**
  ```bash
  npm run dev
  ```

Buka browser di **`http://localhost:5173`** (cek kesehatan koneksi MySQL di `http://127.0.0.1:4000/api/health`).

---

## 5. Akun Contoh Login (Password: `password123`)
- **User:** `nadia.putri@students.amikom.ac.id`
- **Petugas Pos (UPT Lab):** `budi.lab@amikom.ac.id`
- **Petugas Pos (Ruang Pengajaran):** `siti.pengajaran@amikom.ac.id`
- **Petugas Pos (Ruang Satpam):** `hendra.satpam@amikom.ac.id`
- **Petugas Pos (Ruang Parkir):** `agus.parkir@amikom.ac.id`
- **Administrator:** `admin@amikom.ac.id`
