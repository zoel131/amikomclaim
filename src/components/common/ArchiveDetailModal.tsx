import React from 'react';
import {
  Calendar,
  CalendarCheck,
  EyeOff,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { Barang } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
} from '../../utils/validators';
import { StatusBadge } from './StatusBadge';

interface ArchiveDetailModalProps {
  item: Barang | null;
  onClose: () => void;
}

export const ArchiveDetailModal: React.FC<ArchiveDetailModalProps> = ({
  item,
  onClose,
}) => {
  const { currentUser, getLocationById, getCategoryName } = useApp();

  if (!item || !item.penyerahan) return null;

  const location = getLocationById(item.titikPengambilanId);
  const categoryName = getCategoryName(item.kategoriId);
  const isStaff =
    currentUser?.peran === 'petugas' || currentUser?.peran === 'admin';
  const canViewClearPhoto = item.penyerahan.izinPublikasiFoto || isStaff;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm sm:px-6">
          <div>
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
              Arsip Dokumentasi Penyerahan • {item.kodeBarang}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl">
              {item.namaBarang}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:h-auto sm:w-auto"
            aria-label="Tutup detail arsip"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
          {/* Foto Dokumentasi Penerima Bersama Barang */}
          <div className="space-y-2.5">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={item.penyerahan.fotoDokumentasi}
                alt={`Dokumentasi penyerahan ${item.namaBarang}`}
                className={`h-64 w-full object-cover sm:h-80 transition duration-300 ${
                  canViewClearPhoto ? '' : 'scale-105 blur-lg brightness-75'
                }`}
              />
              {!canViewClearPhoto && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 p-5 text-center text-white">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                    <EyeOff className="h-6 w-6 text-amber-300" />
                  </div>
                  <p className="mt-3 text-sm font-bold">
                    Foto Disamarkan Demi Privasi Penerima
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-200">
                    Dokumentasi serah terima tersimpan di sistem pos, namun penerima
                    memilih agar foto tidak dipublikasikan secara terbuka.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-violet-700" />
              <span>
                {item.penyerahan.izinPublikasiFoto
                  ? 'Penerima memberikan persetujuan publikasi foto dokumentasi pada arsip.'
                  : isStaff
                    ? 'Ditampilkan penuh khusus untuk Petugas Pos / Admin. Publik melihat versi tersamarkan.'
                    : 'Mode privasi aktif: hanya petugas berwenang yang dapat mengakses foto asli.'}
              </span>
            </div>
          </div>

          {/* Detail Arsip & Informasi Penyerahan */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="Sudah Diambil" size="md" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                <Tag className="h-3.5 w-3.5 text-violet-700" />
                {categoryName}
              </span>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Informasi Barang
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {item.deskripsi}
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="text-xs text-slate-500">Tanggal Ditemukan</p>
                  <p className="font-semibold text-slate-900">
                    {formatTanggalIndonesia(item.tanggalDitemukan)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-xs text-slate-500">Waktu Penyerahan</p>
                  <p className="font-semibold text-slate-900">
                    {formatTanggalWaktuIndonesia(item.penyerahan.tanggalSerahTerima)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                <div>
                  <p className="text-xs text-slate-500">Lokasi Pengumpulan</p>
                  <p className="font-semibold text-slate-900">{location.nama}</p>
                  <p className="text-xs text-slate-500">{location.lokasi}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                <div>
                  <p className="text-xs text-slate-500">Petugas Penyerah</p>
                  <p className="font-semibold text-slate-900">
                    {item.penyerahan.diserahkanOlehNama}
                  </p>
                </div>
              </div>

              {isStaff && (
                <div className="mt-1 border-t border-slate-200 pt-2.5">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-xs text-slate-500">
                        Data Penerima (Akses Petugas/Admin)
                      </p>
                      <p className="font-semibold text-slate-900">
                        {item.penyerahan.namaPenerima} —{' '}
                        {item.penyerahan.nimAtauIdentitas}
                      </p>
                      {item.penyerahan.catatanVerifikasi && (
                        <p className="mt-0.5 text-xs text-slate-600">
                          Catatan: {item.penyerahan.catatanVerifikasi}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
