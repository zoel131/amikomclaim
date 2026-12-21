import type { RowDataPacket } from 'mysql2/promise';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toMySqlDateTime(input?: string | Date): string {
  if (typeof input === 'string') {
    const naiveMatch = input.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})$/);
    if (naiveMatch) {
      return `${naiveMatch[1]} ${naiveMatch[2]}`;
    }
  }
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(
      now.getHours()
    )}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function toIsoLocalString(mysqlDt: string | null | undefined): string {
  if (!mysqlDt) return '';
  return String(mysqlDt).trim().replace(' ', 'T');
}

export interface SafeUserDto {
  id: string;
  nama: string;
  email: string;
  nim?: string;
  noTelepon: string;
  peran: 'mahasiswa' | 'petugas' | 'admin';
  aktif: boolean;
  titikPengambilanId?: 'upt-lab' | 'ruang-pengajaran' | 'ruang-satpam' | 'ruang-parkir';
  authProvider?: 'local' | 'google';
  googleSub?: string;
  profilLengkap?: boolean;
}

export function mapUserRow(row: RowDataPacket): SafeUserDto {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    nim: row.nim || undefined,
    noTelepon: row.no_telepon || '',
    peran: row.peran,
    aktif: Boolean(row.aktif),
    titikPengambilanId: row.titik_pengambilan_id || undefined,
    authProvider: row.auth_provider || 'local',
    googleSub: row.google_sub || undefined,
    profilLengkap: Boolean(row.profil_lengkap),
  };
}

export function mapLocationRow(row: RowDataPacket) {
  return {
    id: row.id,
    nama: row.nama,
    lokasi: row.lokasi,
    jamOperasional: row.jam_operasional,
    keterangan: row.keterangan,
  };
}

export function mapCategoryRow(row: RowDataPacket) {
  return {
    id: row.id,
    nama: row.nama,
  };
}

export function mapItemRow(row: RowDataPacket, handoverRow?: RowDataPacket) {
  const base = {
    id: row.id,
    kodeBarang: row.kode_barang,
    namaBarang: row.nama_barang,
    kategoriId: row.kategori_id,
    deskripsi: row.deskripsi,
    foto: row.foto,
    tanggalDitemukan: String(row.tanggal_ditemukan).slice(0, 10),
    lokasiDitemukan: row.lokasi_ditemukan,
    titikPengambilanId: row.titik_pengambilan_id,
    status: row.status,
    dicatatOlehId: row.dicatat_oleh_id,
    dicatatOlehNama: row.dicatat_oleh_nama,
    dibuatPada: toIsoLocalString(row.dibuat_pada),
  };

  if (!handoverRow) return base;

  return {
    ...base,
    penyerahan: {
      namaPenerima: handoverRow.nama_penerima,
      nimAtauIdentitas: handoverRow.nim_atau_identitas,
      catatanVerifikasi: handoverRow.catatan_verifikasi,
      ktmTerverifikasi: Boolean(handoverRow.ktm_terverifikasi),
      fotoDokumentasi: handoverRow.foto_dokumentasi,
      tanggalSerahTerima: toIsoLocalString(handoverRow.tanggal_serah_terima),
      diserahkanOlehId: handoverRow.diserahkan_oleh_id,
      diserahkanOlehNama: handoverRow.diserahkan_oleh_nama,
      izinPublikasiFoto: Boolean(handoverRow.izin_publikasi_foto),
    },
  };
}

export function mapClaimRow(row: RowDataPacket, historyRows: RowDataPacket[]) {
  return {
    id: row.id,
    kodeKlaim: row.kode_klaim,
    barangId: row.barang_id,
    userId: row.user_id,
    namaPengklaim: row.nama_pengklaim,
    identitasKampus: row.identitas_kampus || undefined,
    kontakPengklaim: row.kontak_pengklaim || undefined,
    ciriKhusus: row.ciri_khusus,
    informasiTambahan: row.informasi_tambahan || undefined,
    status: row.status,
    catatanPetugas: row.catatan_petugas || undefined,
    dibacaPetugas: Boolean(row.dibaca_petugas),
    dibuatPada: toIsoLocalString(row.dibuat_pada),
    diperbaruiPada: toIsoLocalString(row.diperbarui_pada),
    riwayatStatus: historyRows.map((h) => ({
      status: h.status,
      waktu: toIsoLocalString(h.waktu),
      olehNama: h.oleh_nama,
      catatan: h.catatan || undefined,
    })),
  };
}

export function mapConversationRow(row: RowDataPacket, msgRows: RowDataPacket[]) {
  return {
    id: row.id,
    barangId: row.barang_id || undefined,
    klaimId: row.klaim_id || undefined,
    tipePengirim: row.tipe_pengirim,
    guestSessionId: row.guest_session_id || undefined,
    userId: row.user_id || undefined,
    userNama: row.user_nama,
    topik: row.topik,
    titikPengambilanId: row.titik_pengambilan_id || undefined,
    status: (row.status || 'Terbuka') as 'Terbuka' | 'Selesai',
    belumDibacaUser: Number(row.belum_dibaca_user || 0),
    belumDibacaPetugas: Number(row.belum_dibaca_petugas || 0),
    diperbaruiPada: toIsoLocalString(row.diperbarui_pada),
    pesan: msgRows.map((m) => ({
      id: m.id,
      pengirimId: m.pengirim_id,
      pengirimNama: m.pengirim_nama,
      pengirimPeran: m.pengirim_peran,
      isi: m.isi,
      waktu: toIsoLocalString(m.waktu),
    })),
  };
}

export function mapFoundReportRow(row: RowDataPacket, historyRows: RowDataPacket[] = []) {
  return {
    id: row.id,
    reportCode: row.report_code,
    reporterUserId: row.reporter_user_id || undefined,
    guestSessionId: row.guest_session_id || undefined,
    reporterName: row.reporter_name,
    reporterNim: row.reporter_nim || undefined,
    reporterPhone: row.reporter_phone,
    reporterEmail: row.reporter_email || undefined,
    itemName: row.item_name,
    categoryId: row.category_id,
    description: row.description,
    photoUrl: row.photo_url,
    foundDate: String(row.found_date).slice(0, 10),
    foundLocation: row.found_location,
    chronology: row.chronology || undefined,
    destinationLocationId: row.destination_location_id,
    status: row.status,
    rejectionReason: row.rejection_reason || undefined,
    adminNote: row.admin_note || undefined,
    readByOfficer: Boolean(row.read_by_officer),
    readByAdmin: Boolean(row.read_by_admin),
    receivedBy: row.received_by || undefined,
    receivedByName: row.received_by_name || undefined,
    receivedAt: row.received_at ? toIsoLocalString(row.received_at) : undefined,
    itemId: row.item_id || undefined,
    createdAt: toIsoLocalString(row.created_at),
    updatedAt: toIsoLocalString(row.updated_at),
    riwayatStatus: historyRows.map((h) => ({
      status: h.status,
      waktu: toIsoLocalString(h.waktu),
      olehNama: h.oleh_nama,
      catatan: h.catatan || undefined,
    })),
  };
}

export function mapLogRow(row: RowDataPacket) {
  return {
    id: row.id,
    waktu: toIsoLocalString(row.waktu),
    aktorNama: row.aktor_nama,
    aktorPeran: row.aktor_peran,
    aksi: row.aksi,
    detail: row.detail,
    kategoriLog: row.kategori_log,
  };
}
