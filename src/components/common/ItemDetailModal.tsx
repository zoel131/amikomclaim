import React from 'react';
import { Calendar, Clock, IdCard, MapPin, ShieldAlert, Tag, X } from 'lucide-react';
import { Barang } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatTanggalIndonesia } from '../../utils/validators';
import { StatusBadge } from './StatusBadge';

interface ItemDetailModalProps {
  item: Barang | null;
  onClose: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({ item, onClose }) => {
  const { getLocationById, getCategoryName } = useApp();

  if (!item) return null;

  const location = getLocationById(item.titikPengambilanId);
  const categoryName = getCategoryName(item.kategoriId);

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

          {/* Informasi Barang (Tanpa Kontak Pribadi & Tanpa Form Klaim Daring) */}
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

            {/* Panduan Pengambilan Langsung (Bukan Form Klaim Daring) */}
            <div className="rounded-xl border border-violet-200 bg-violet-50/80 p-4">
              <div className="flex items-start gap-2.5">
                <IdCard className="mt-0.5 h-5 w-5 shrink-0 text-violet-800" />
                <div>
                  <p className="text-sm font-bold text-violet-950">
                    Prosedur Pengambilan Barang di Pos
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-violet-900">
                    Jika barang ini milik Anda, silakan datang langsung ke pos{' '}
                    <strong>{location.nama}</strong> dengan membawa{' '}
                    <strong>KTM asli</strong>. Petugas Pos akan memverifikasi kepemilikan,
                    mendokumentasikan penyerahan, dan menyerahkan barang secara langsung.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
            Sesuai aturan privasi (BR-07), kontak pribadi tidak ditampilkan pada halaman ini.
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
