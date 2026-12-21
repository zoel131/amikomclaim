export type Role = 'mahasiswa' | 'petugas' | 'admin';

export type LokasiId =
  | 'upt-lab'
  | 'ruang-pengajaran'
  | 'ruang-satpam'
  | 'ruang-parkir';

export type StatusBarang = 'Tersimpan' | 'Sudah Diambil' | 'Disembunyikan';

export type StatusKlaim =
  | 'Menunggu Pemeriksaan'
  | 'Sedang Diverifikasi'
  | 'Dapat Dilanjutkan ke Penyerahan'
  | 'Ditolak'
  | 'Selesai';

export type StatusLaporanPenemuan =
  | 'Menunggu Penyerahan'
  | 'Barang Diterima Pos'
  | 'Perlu Perbaikan'
  | 'Ditolak'
  | 'Selesai';

export type StatusPercakapan = 'Terbuka' | 'Selesai';

export type PageRoute =
  | 'beranda'
  | 'katalog'
  | 'lapor-penemuan'
  | 'sudah-diambil'
  | 'user'
  | 'lengkapi-profil'
  | 'petugas'
  | 'admin'
  | 'auth';

export interface TitikPengambilan {
  id: LokasiId;
  nama: 'UPT Lab' | 'Ruang Pengajaran' | 'Ruang Satpam' | 'Ruang Parkir';
  lokasi: string;
  jamOperasional: string;
  keterangan: string;
}

export interface Kategori {
  id: string;
  nama: string;
}

export interface User {
  id: string;
  nama: string;
  email: string;
  nim?: string;
  noTelepon: string;
  password: string;
  peran: Role;
  aktif: boolean;
  titikPengambilanId?: LokasiId;
  authProvider?: 'local' | 'google';
  googleSub?: string;
  profilLengkap?: boolean;
}

export interface DataPenyerahan {
  namaPenerima: string;
  nimAtauIdentitas: string;
  catatanVerifikasi: string;
  ktmTerverifikasi: boolean;
  fotoDokumentasi: string;
  tanggalSerahTerima: string;
  diserahkanOlehId: string;
  diserahkanOlehNama: string;
  izinPublikasiFoto: boolean;
}

export interface Barang {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  kategoriId: string;
  deskripsi: string;
  foto: string;
  tanggalDitemukan: string;
  lokasiDitemukan: string;
  titikPengambilanId: LokasiId;
  status: StatusBarang;
  dicatatOlehId: string;
  dicatatOlehNama: string;
  dibuatPada: string;
  penyerahan?: DataPenyerahan;
}

export interface RiwayatStatusKlaim {
  status: StatusKlaim;
  waktu: string;
  olehNama: string;
  catatan?: string;
}

export interface Klaim {
  id: string;
  kodeKlaim: string;
  barangId: string;
  userId: string;
  namaPengklaim: string;
  identitasKampus?: string;
  kontakPengklaim?: string;
  ciriKhusus: string;
  informasiTambahan?: string;
  status: StatusKlaim;
  catatanPetugas?: string;
  dibacaPetugas: boolean;
  dibuatPada: string;
  diperbaruiPada: string;
  riwayatStatus: RiwayatStatusKlaim[];
}

export interface PesanChat {
  id: string;
  pengirimId: string;
  pengirimNama: string;
  pengirimPeran: Role | 'tamu';
  isi: string;
  waktu: string;
}

export interface Percakapan {
  id: string;
  barangId?: string;
  klaimId?: string;
  tipePengirim: 'tamu' | 'user';
  guestSessionId?: string;
  userId?: string;
  userNama: string;
  topik: string;
  titikPengambilanId?: LokasiId;
  status?: StatusPercakapan;
  pesan: PesanChat[];
  belumDibacaUser: number;
  belumDibacaPetugas: number;
  diperbaruiPada: string;
}

export interface RiwayatStatusLaporan {
  status: StatusLaporanPenemuan;
  waktu: string;
  olehNama: string;
  catatan?: string;
}

export interface LaporanPenemuan {
  id: string;
  reportCode: string;
  reporterUserId?: string;
  guestSessionId?: string;
  reporterName: string;
  reporterNim?: string;
  reporterPhone: string;
  reporterEmail?: string;
  itemName: string;
  categoryId: string;
  description: string;
  photoUrl: string;
  foundDate: string;
  foundLocation: string;
  chronology?: string;
  destinationLocationId: LokasiId;
  status: StatusLaporanPenemuan;
  rejectionReason?: string;
  adminNote?: string;
  readByOfficer: boolean;
  readByAdmin: boolean;
  receivedBy?: string;
  receivedByName?: string;
  receivedAt?: string;
  itemId?: string;
  createdAt: string;
  updatedAt: string;
  riwayatStatus: RiwayatStatusLaporan[];
}

export interface PendingAction {
  type: 'claim';
  barangId: string;
}

export interface AktivitasLog {
  id: string;
  waktu: string;
  aktorNama: string;
  aktorPeran: Role;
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
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
