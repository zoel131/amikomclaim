import React, { useMemo, useState } from 'react';
import {
  Archive,
  Calendar,
  CalendarCheck,
  EyeOff,
  Filter,
  Lock,
  MapPin,
  RotateCcw,
  Search,
  Tag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Barang } from '../../types';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
  getDateOnly,
} from '../../utils/validators';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ArchiveDetailModal } from '../../components/common/ArchiveDetailModal';

export const ClaimedArchivePage: React.FC = () => {
  const { items, categories, locations, currentUser, getLocationById, getCategoryName } =
    useApp();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [locationFilter, setLocationFilter] = useState('semua');
  const [handoverDateFilter, setHandoverDateFilter] = useState('');
  const [selectedArchive, setSelectedArchive] = useState<Barang | null>(null);

  const isStaff =
    currentUser?.peran === 'petugas' || currentUser?.peran === 'admin';

  const claimedItems = useMemo(
    () =>
      items
        .filter((item) => item.status === 'Sudah Diambil' && item.penyerahan)
        .sort((a, b) =>
          (b.penyerahan?.tanggalSerahTerima ?? '').localeCompare(
            a.penyerahan?.tanggalSerahTerima ?? ''
          )
        ),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return claimedItems.filter((item) => {
      const matchQuery =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q);
      const matchCategory =
        categoryFilter === 'semua' || item.kategoriId === categoryFilter;
      const matchLocation =
        locationFilter === 'semua' || item.titikPengambilanId === locationFilter;
      const matchDate =
        !handoverDateFilter ||
        getDateOnly(item.penyerahan?.tanggalSerahTerima ?? '') === handoverDateFilter;
      return matchQuery && matchCategory && matchLocation && matchDate;
    });
  }, [claimedItems, query, categoryFilter, locationFilter, handoverDateFilter]);

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('semua');
    setLocationFilter('semua');
    setHandoverDateFilter('');
  };

  const hasFilters =
    query.trim() !== '' ||
    categoryFilter !== 'semua' ||
    locationFilter !== 'semua' ||
    handoverDateFilter !== '';

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Khusus Halaman Barang Sudah Diambil */}
      <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-violet-50/40 p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <Archive className="h-3.5 w-3.5" />
              Arsip Resmi Serah Terima
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Barang Sudah Diambil
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
              Galeri dokumentasi barang temuan yang telah berhasil diserahkan oleh Petugas Pos
              kepada pemiliknya. Barang pada halaman ini otomatis dipindahkan dari katalog
              barang tersedia setelah serah terima dikonfirmasi.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs lg:items-end">
            <span className="text-xs font-semibold text-slate-500">
              Total Arsip Terserahkan
            </span>
            <span className="text-3xl font-extrabold text-emerald-700">
              {claimedItems.length}
            </span>
          </div>
        </div>

        {/* Pemberitahuan Kebijakan Privasi Penerima */}
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-xs text-slate-600">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
          <p className="leading-relaxed">
            <strong>Perlindungan Privasi Penerima:</strong> Foto dokumentasi penerima bersama
            barang hanya ditampilkan secara terbuka apabila penerima menyetujui publikasi saat
            serah terima. Jika penerima memilih privasi, foto disamarkan pada tampilan publik
            dan hanya dapat diakses oleh Petugas Pos atau Administrator berwenang.
          </p>
        </div>
      </div>

      {/* Pencarian & Filter Arsip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
            <Filter className="h-3.5 w-3.5 text-emerald-700" />
            Pencarian &amp; Filter Arsip Penyerahan
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Cari Barang yang Diambil
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nama atau kode barang..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kategori Barang
            </label>
            <div className="relative">
              <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="semua">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Lokasi Pengumpulan (4 Pos)
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="semua">Semua Lokasi</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal Penyerahan
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={handoverDateFilter}
                onChange={(e) => setHandoverDateFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Galeri Kartu Dokumentasi Penyerahan */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="Belum Ada Arsip Penyerahan yang Cocok"
          description="Coba ubah kata kunci pencarian atau filter tanggal penyerahan untuk melihat dokumentasi barang yang sudah diambil."
          actionLabel="Tampilkan Semua Arsip"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const loc = getLocationById(item.titikPengambilanId);
            const handover = item.penyerahan!;
            const canShowPhoto = handover.izinPublikasiFoto || isStaff;

            return (
              <article
                key={item.id}
                onClick={() => setSelectedArchive(item)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                {/* Foto Penerima Bersama Barang sebagai Elemen Visual Utama */}
                <div className="relative aspect-[16/11] overflow-hidden bg-slate-100">
                  <img
                    src={handover.fotoDokumentasi}
                    alt={`Dokumentasi penyerahan ${item.namaBarang}`}
                    className={`h-full w-full object-cover transition duration-300 ${
                      canShowPhoto
                        ? 'group-hover:scale-105'
                        : 'scale-105 blur-md brightness-75'
                    }`}
                  />

                  {!canShowPhoto && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 p-4 text-center text-white">
                      <EyeOff className="h-6 w-6 text-amber-300" />
                      <p className="mt-1.5 text-xs font-bold">
                        Foto Disamarkan (Privasi Penerima)
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-200">
                        Klik untuk detail arsip penyerahan
                      </p>
                    </div>
                  )}

                  <div className="absolute top-3 left-3">
                    <StatusBadge status="Sudah Diambil" />
                  </div>

                  {!handover.izinPublikasiFoto && isStaff && (
                    <span className="absolute top-3 right-3 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                      Privat (Akses Petugas)
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wide text-emerald-700 uppercase">
                        {getCategoryName(item.kategoriId)}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {item.kodeBarang}
                      </span>
                    </div>
                    <h2 className="mt-1 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-emerald-800">
                      {item.namaBarang}
                    </h2>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        Ditemukan: {formatTanggalIndonesia(item.tanggalDitemukan)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span className="font-semibold text-slate-800">
                        Diserahkan: {formatTanggalWaktuIndonesia(handover.tanggalSerahTerima)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                      <span className="font-semibold text-slate-800">{loc.nama}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ArchiveDetailModal
        item={selectedArchive}
        onClose={() => setSelectedArchive(null)}
      />
    </div>
  );
};
