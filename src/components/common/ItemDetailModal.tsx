import React from 'react';
import {
  Calendar,
  Clock,
  HandHeart,
  MapPin,
  MessageSquare,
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
  const {
    currentUser,
    getLocationById,
    getCategoryName,
    startClaimFlow,
    startChatFlow,
  } = useApp();

  if (!item) return null;

  const location = getLocationById(item.titikPengambilanId);
  const categoryName = getCategoryName(item.kategoriId);

  const handleClaimClick = () => {
    const id = item.id;
    onClose();
    startClaimFlow(id);
  };

  const handleChatClick = () => {
    const id = item.id;
    onClose();
    startChatFlow(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm sm:px-6">
          <div>
            <p className="text-xs font-semibold tracking-wide text-violet-700 uppercase">
              Detail Barang Temuan • {item.kodeBarang}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl">
              {item.namaBarang}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup detail barang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Konten */}
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
          {/* Foto Barang */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <img
              src={item.foto}
              alt={item.namaBarang}
              className="h-64 w-full object-cover sm:h-80"
            />
          </div>

          {/* Informasi Barang */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.status} size="md" />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  <Tag className="h-3.5 w-3.5 text-violet-700" />
                  {categoryName}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Deskripsi &amp; Ciri-ciri Barang
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {item.deskripsi}
                </p>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">Tanggal Ditemukan</p>
                    <p className="font-semibold text-slate-900">
                      {formatTanggalIndonesia(item.tanggalDitemukan)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Area Penemuan &amp; Lokasi Pengumpulan
                    </p>
                    <p className="font-semibold text-slate-900">{location.nama}</p>
                    <p className="text-xs text-slate-600">
                      Ditemukan di: {item.lokasiDitemukan}
                    </p>
                    <p className="text-xs text-slate-500">{location.lokasi}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-xs font-medium text-slate-500">Jam Layanan Pos</p>
                    <p className="font-semibold text-slate-900">
                      {location.jamOperasional}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tombol Aksi Klaim & Chat */}
            {item.status === 'Tersimpan' && (
              <div className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/80 p-4">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleClaimClick}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800"
                  >
                    <HandHeart className="h-4 w-4" />
                    Klaim Barang
                  </button>
                  <button
                    type="button"
                    onClick={handleChatClick}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-300 bg-white px-4 py-2.5 text-sm font-bold text-violet-800 transition hover:bg-violet-100"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Chat Petugas Pos
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-violet-900">
                  {currentUser
                    ? 'Ajukan klaim kepemilikan agar Petugas Pos dapat memverifikasi sebelum serah terima di pos.'
                    : 'Belum masuk? Klik Klaim Barang untuk masuk/daftar lalu otomatis kembali ke barang ini.'}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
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
