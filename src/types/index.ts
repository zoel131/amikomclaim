export type Role = 'mahasiswa' | 'petugas' | 'admin';

export type LokasiId =
  | 'upt-lab'
  | 'ruang-pengajaran'
  | 'ruang-satpam'
  | 'ruang-parkir';

export type StatusBarang = 'Tersimpan' | 'Sudah Diambil' | 'Disembunyikan';

export type PageRoute =
  | 'beranda'
  | 'katalog'
  | 'sudah-diambil'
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

export interface AktivitasLog {
  id: string;
  waktu: string;
  aktorNama: string;
  aktorPeran: Role;
  aksi: string;
  detail: string;
  kategoriLog: 'pendataan' | 'penyerahan' | 'moderasi' | 'pengguna' | 'sistem';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
