# Panduan Konfigurasi Login Google (OAuth 2.0) — AmikomClaim

Aplikasi sudah menyiapkan alur **Masuk / Daftar dengan Google** lengkap dengan verifikasi token di backend (`/api/auth/google.ts`) dan cookie sesi `HttpOnly` (`/api/auth/session.ts`, `/api/auth/logout.ts`).

Agar tombol Google Login aktif secara penuh di **Vercel** maupun lokal, lengkapi langkah berikut:

## 1. Buat OAuth 2.0 Client ID di Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Buat atau pilih project, lalu masuk ke **APIs & Services → Credentials**.
3. Klik **Create Credentials → OAuth client ID** → pilih **Web application**.
4. Pada **Authorized JavaScript origins**, tambahkan:
   - `https://amikomclaim.vercel.app`
   - `http://localhost:5173` *(untuk pengujian lokal)*
5. Salin **Client ID** yang dihasilkan (jangan bagikan atau commit ke Git).

## 2. Tambahkan Environment Variables di Vercel
Buka project **amikomclaim** di Vercel → **Settings → Environment Variables**, lalu tambahkan:
- `VITE_GOOGLE_CLIENT_ID` = `<Client ID dari langkah 1>`
- `GOOGLE_CLIENT_ID` = `<Client ID yang sama untuk verifikasi token di backend>`
- `SESSION_SECRET` = `<String acak panjang minimal 32 karakter>`

Setelah menyimpan environment variables, lakukan **Redeploy** pada Vercel.

## 3. Catatan Keamanan
- Jangan menyimpan Client ID atau `SESSION_SECRET` secara hardcode di kode sumber.
- Aplikasi tidak pernah meminta atau menyimpan kata sandi akun Google pengguna.
- Setelah login Google pertama kali, User diarahkan ke halaman **Lengkapi Profil** apabila identitas kampus / nomor kontak wajib belum terisi.
