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
Perintah ini otomatis membuat database `amikomclaim`, 10 tabel relasional (`locations`, `categories`, `users`, `items`, `handovers`, `claims`, `claim_status_history`, `conversations`, `chat_messages`, `activity_logs`), serta mengisi data contoh (dengan password yang di-hash `bcryptjs`).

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
