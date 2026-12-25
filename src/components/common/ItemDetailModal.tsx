import React from 'react';
import {
  Calendar,
  Clock,
  HandHeart,
  MapPin,
  ShieldAlert,
  Tag,
  X,
} from 'lucide-react';
import { Barang } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatTanggalIndonesia } from '../../utils/validators';
import { StatusBadge } from './StatusBadge';

interface ItemDetailModalProps {
  item: Barang | null;
  onClose: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({ item, onClose }) => {
  const { currentUser, getLocationById, getCategoryName, startClaimFlow } = useApp();

  if (!item) return null;

  const location = getLocationById(item.titikPengambilanId);
  const categoryName = getCategoryName(item.kategoriId);

  const handleClaimClick = () => {
    const id = item.id;
    onClose();
    startClaimFlow(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-violet-700 uppercase">
              Detail Barang Temuan • {item.kodeBarang}
            </p>
            <h2 className="mt-0.5 truncate text-base font-extrabold text-slate-900 sm:text-xl">
              {item.namaBarang}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:h-9 sm:w-9"
            aria-label="Tutup detail barang"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Konten Responsif */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6">
          <div className="grid gap-5 md:grid-cols-12 md:items-start">
            {/* Panel Foto Barang (Proporsional & Utuh) */}
            <div className="md:col-span-5">
              <div className="flex aspect-[4/3] max-h-[260px] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2 sm:max-h-[300px] md:max-h-[320px]">
                <img
                  src={item.foto}
                  alt={item.namaBarang}
                  className="h-full w-full rounded-lg object-contain"
                />
              </div>
              <p className="mt-2 text-center text-[11px] font-medium text-slate-500">
                {item.kodeBarang} • Disimpan di {location.nama}
              </p>
            </div>

            {/* Panel Informasi Barang */}
            <div className="flex flex-col gap-4 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.status} size="md" locationName={location.nama} />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <Tag className="h-3.5 w-3.5 text-violet-700" />
                  {categoryName}
                </span>
              </div>

              <div>
                <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  Deskripsi &amp; Ciri-ciri Barang
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {item.deskripsi}
                </p>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-2 sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Tanggal Ditemukan</p>
                    <p className="font-semibold text-slate-900">
                      {formatTanggalIndonesia(item.tanggalDitemukan)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Jam Layanan Pos</p>
                    <p className="font-semibold text-slate-900">{location.jamOperasional}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500">
                      Pos Penyimpanan &amp; Area Penemuan
                    </p>
                    <p className="font-semibold text-slate-900">
                      {location.nama} — {location.lokasi}
                    </p>
                    <p className="text-xs text-slate-600">
                      Ditemukan di: {item.lokasiDitemukan}
                    </p>
                  </div>
                </div>
              </div>

              {/* Tombol Tindakan Klaim Barang */}
              {item.status === 'Tersimpan' && (
                <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/80 p-3.5">
                  <button
                    type="button"
                    onClick={handleClaimClick}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800"
                  >
                    <HandHeart className="h-4 w-4" />
                    Klaim Barang
                  </button>
                  <p className="text-[11px] leading-relaxed text-violet-900">
                    {currentUser
                      ? 'Ajukan klaim kepemilikan agar Petugas Pos dapat memverifikasi sebelum pengambilan di pos.'
                      : 'Belum masuk? Klik Klaim Barang untuk masuk/daftar lalu kembali mengajukan klaim. Untuk pertanyaan layanan, gunakan tombol Chat Admin di pojok kanan bawah.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            Sesuai aturan privasi (BR-07), kontak pribadi tidak ditampilkan pada katalog publik.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
