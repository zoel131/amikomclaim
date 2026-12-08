import React, { useMemo, useState } from 'react';
import { Calendar, Filter, MapPin, RotateCcw, Search, Tag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Barang } from '../../types';
import { formatTanggalIndonesia } from '../../utils/validators';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ItemDetailModal } from '../../components/common/ItemDetailModal';

export const CatalogPage: React.FC = () => {
  const {
    items,
    categories,
    locations,
    catalogQuery,
    catalogCategory,
    catalogLocation,
    setCatalogFilters,
    getLocationById,
    getCategoryName,
  } = useApp();

  const [dateFilter, setDateFilter] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<Barang | null>(null);

  const availableItems = useMemo(
    () => items.filter((item) => item.status === 'Tersimpan'),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return availableItems.filter((item) => {
      const matchQuery =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q);
      const matchCategory =
        catalogCategory === 'semua' || item.kategoriId === catalogCategory;
      const matchLocation =
        catalogLocation === 'semua' || item.titikPengambilanId === catalogLocation;
      const matchDate = !dateFilter || item.tanggalDitemukan === dateFilter;
      return matchQuery && matchCategory && matchLocation && matchDate;
    });
  }, [availableItems, catalogQuery, catalogCategory, catalogLocation, dateFilter]);

  const resetAllFilters = () => {
    setCatalogFilters({ query: '', category: 'semua', location: 'semua' });
    setDateFilter('');
  };

  const hasActiveFilters =
    catalogQuery.trim() !== '' ||
    catalogCategory !== 'semua' ||
    catalogLocation !== 'semua' ||
    dateFilter !== '';

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Halaman */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
            Katalog Mahasiswa
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Daftar Barang Temuan Tersedia
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cari barang Anda berdasarkan nama, kategori, empat lokasi resmi, atau tanggal
            ditemukan. Pengambilan dilakukan langsung di pos dengan membawa KTM asli.
          </p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-xs font-semibold text-violet-900">
          Menampilkan <strong>{filteredItems.length}</strong> dari{' '}
          <strong>{availableItems.length}</strong> barang tersimpan
        </div>
      </div>

      {/* Panel Pencarian & Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
            <Filter className="h-3.5 w-3.5 text-violet-700" />
            Pencarian &amp; Filter Katalog
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Pencarian Nama */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama / Ciri Barang
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={catalogQuery}
                onChange={(e) => setCatalogFilters({ query: e.target.value })}
                placeholder="Cari nama barang..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Kategori */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kategori Barang
            </label>
            <div className="relative">
              <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={catalogCategory}
                onChange={(e) => setCatalogFilters({ category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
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

          {/* Filter 4 Lokasi Pengumpulan */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Lokasi Pengumpulan (4 Pos)
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={catalogLocation}
                onChange={(e) => setCatalogFilters({ location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
              >
                <option value="semua">Semua Lokasi (4 Pos Resmi)</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Tanggal Ditemukan */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal Ditemukan
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid Kartu Barang */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="Barang Tidak Ditemukan"
          description="Tidak ada barang tersimpan yang cocok dengan kata kunci atau filter yang dipilih. Coba ubah filter atau periksa halaman Barang Sudah Diambil."
          actionLabel="Reset Semua Filter"
          onAction={resetAllFilters}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const loc = getLocationById(item.titikPengambilanId);
            return (
              <article
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={item.foto}
                    alt={item.namaBarang}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3">
                    <StatusBadge status={item.status} />
                  </div>
                  <span className="absolute right-3 bottom-3 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                    {item.kodeBarang}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="text-xs font-bold tracking-wide text-violet-700 uppercase">
                      {getCategoryName(item.kategoriId)}
                    </span>
                    <h2 className="mt-1 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-violet-800">
                      {item.namaBarang}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.deskripsi}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <MapPin className="h-3.5 w-3.5 text-violet-700" />
                        {loc.nama}
                      </span>
                      <span className="text-slate-500">
                        {formatTanggalIndonesia(item.tanggalDitemukan)}
                      </span>
                    </div>
                    <div className="pt-1">
                      <span className="inline-flex w-full items-center justify-center rounded-xl bg-violet-50 py-2 text-xs font-bold text-violet-800 transition group-hover:bg-violet-700 group-hover:text-white">
                        Lihat Detail &amp; Lokasi Pos
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
};
