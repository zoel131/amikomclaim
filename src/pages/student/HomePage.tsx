import React, { useState } from 'react';
import {
  Archive,
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  FilePlus2,
  IdCard,
  MapPin,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Barang } from '../../types';
import { formatTanggalIndonesia } from '../../utils/validators';
import { ItemDetailModal } from '../../components/common/ItemDetailModal';
import { EmptyState } from '../../components/common/EmptyState';

export const HomePage: React.FC = () => {
  const {
    items,
    categories,
    locations,
    navigateToCatalog,
    setRoute,
    getLocationById,
    getCategoryName,
  } = useApp();

  const [searchInput, setSearchInput] = useState('');
  const [selectedItem, setSelectedItem] = useState<Barang | null>(null);

  const availableItems = items.filter((i) => i.status === 'Tersimpan');
  const claimedItems = items.filter((i) => i.status === 'Sudah Diambil');
  const latestItems = availableItems.slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateToCatalog({ query: searchInput.trim() });
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-amikom-950 via-amikom-900 to-violet-700 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4" />
                Pusat Layanan Barang Hilang • Universitas Amikom Yogyakarta
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                Temukan Kembali Barang Anda di Kampus Lebih Cepat
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-violet-100 sm:text-base">
                <strong>AmikomClaim</strong> membuka katalog barang temuan untuk seluruh
                pengunjung tanpa perlu login. Menemukan barang? Laporkan langsung melalui
                website lalu serahkan ke Pos tujuan. Bila menemukan barang milik Anda, login
                dan ajukan klaim, atau hubungi Administrator melalui Chat Admin.
              </p>

              {/* Kolom Pencarian Barang Hilang */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-6 flex flex-col gap-2.5 rounded-2xl bg-white p-2 shadow-xl sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari nama barang hilang (misal: earbuds, dompet, kunci)..."
                    className="w-full py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
                >
                  Cari Barang
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Navigasi Cepat */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateToCatalog()}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
                >
                  <PackageSearch className="h-4 w-4" />
                  Lihat Katalog ({availableItems.length} Tersedia)
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('lapor-penemuan')}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-900 shadow-sm transition hover:bg-violet-50"
                >
                  <FilePlus2 className="h-4 w-4" />
                  Laporkan Penemuan Barang
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('sudah-diambil')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <Archive className="h-4 w-4" />
                  Arsip ({claimedItems.length})
                </button>
              </div>
            </div>

            {/* Ringkasan Alur Sistem */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md sm:p-6">
                <h2 className="text-sm font-bold tracking-wide text-amber-300 uppercase">
                  Alur Klaim &amp; Pengambilan Barang
                </h2>
                <div className="mt-4 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-xs font-extrabold text-slate-950">
                      1
                    </span>
                    <div>
                      <p className="text-sm font-bold">Jelajahi Katalog Tanpa Login</p>
                      <p className="text-xs text-violet-100">
                        Siapa pun dapat mencari dan memeriksa foto barang temuan yang didata
                        Petugas Pos pada empat lokasi resmi.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-xs font-extrabold text-slate-950">
                      2
                    </span>
                    <div>
                      <p className="text-sm font-bold">Klik Klaim Barang &amp; Masuk Akun</p>
                      <p className="text-xs text-violet-100">
                        Login dengan email atau Google saat akan mengklaim dan isi ciri
                        khusus kepemilikan. Untuk tanya jawab, gunakan Chat Administrator
                        tanpa perlu login.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-xs font-extrabold text-slate-950">
                      3
                    </span>
                    <div>
                      <p className="text-sm font-bold">Verifikasi &amp; Dokumentasi di Pos</p>
                      <p className="text-xs text-violet-100">
                        Petugas memverifikasi klaim dan menyerahkan barang dengan foto
                        dokumentasi; status otomatis berpindah ke Barang Sudah Diambil.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Barang */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Telusuri Berdasarkan Kategori
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pilih kategori untuk menyaring barang temuan yang masih tersimpan di pos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToCatalog()}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 hover:text-violet-900"
          >
            Semua Kategori
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          {categories.map((cat) => {
            const count = availableItems.filter((i) => i.kategoriId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigateToCatalog({ category: cat.id })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-900"
              >
                <Tag className="h-4 w-4 text-violet-700" />
                <span>{cat.nama}</span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daftar Barang Temuan Terbaru */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              Barang Temuan Terbaru
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Klik barang untuk melihat ciri lengkap, lokasi pos penyimpanan, atau mengajukan
              klaim.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToCatalog()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-bold text-violet-800 transition hover:bg-violet-100"
          >
            Lihat Semua Barang
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {latestItems.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Belum Ada Barang Temuan Tersedia"
              description="Saat ini seluruh barang temuan telah diserahkan kepada pemiliknya. Anda dapat melihat dokumentasi penyerahan di halaman Barang Sudah Diambil."
              actionLabel="Buka Halaman Barang Sudah Diambil"
              onAction={() => setRoute('sudah-diambil')}
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestItems.map((item) => {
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
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <span className="text-xs font-bold tracking-wide text-violet-700 uppercase">
                        {getCategoryName(item.kategoriId)}
                      </span>
                      <h3 className="mt-1 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-violet-800">
                        {item.namaBarang}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {item.deskripsi}
                      </p>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                        <span className="font-semibold text-slate-800">{loc.nama}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>Ditemukan {formatTanggalIndonesia(item.tanggalDitemukan)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Empat Lokasi Pengumpulan Barang Resmi */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">
              <Building2 className="h-3.5 w-3.5" />
              Tepat 4 Titik Pengumpulan Resmi
            </span>
            <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Lokasi Pengumpulan &amp; Pengambilan Barang
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Barang temuan dikelola oleh Petugas Pos pada empat pos resmi berikut. Setelah
              klaim diverifikasi, serah terima dilakukan langsung di pos terkait.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {locations.map((loc, index) => {
              const count = availableItems.filter(
                (i) => i.titikPengambilanId === loc.id
              ).length;
              return (
                <div
                  key={loc.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-violet-300 hover:bg-white"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-700 text-xs font-extrabold text-white">
                        0{index + 1}
                      </span>
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800">
                        {count} tersimpan
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-slate-900">
                      {loc.nama}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-700">{loc.lokasi}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      {loc.keterangan}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-200/80 pt-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-violet-700" />
                      {loc.jamOperasional}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToCatalog({ location: loc.id })}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-violet-800 transition hover:border-violet-300 hover:bg-violet-50"
                    >
                      Lihat Barang di Pos Ini
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Banner Ajakan ke Arsip Barang Sudah Diambil */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-emerald-800 to-teal-700 p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <PackageCheck className="h-6 w-6 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold sm:text-xl">
                Arsip Dokumentasi Barang Sudah Diambil
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-emerald-100">
                Setiap barang yang telah diserahkan oleh Petugas Pos kepada pemiliknya otomatis
                tercatat di galeri arsip lengkap dengan waktu penyerahan dan dokumentasi foto
                penerima (dengan perlindungan privasi).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoute('sudah-diambil')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-900 shadow-sm transition hover:bg-emerald-50"
          >
            <IdCard className="h-4 w-4" />
            Buka Arsip Penyerahan
          </button>
        </div>
      </section>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
};
