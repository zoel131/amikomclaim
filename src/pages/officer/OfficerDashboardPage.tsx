import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  FilePlus2,
  HandHeart,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  Package,
  PackageCheck,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SAMPLE_HANDOVER_PHOTOS,
  SAMPLE_UPLOAD_OPTIONS,
} from '../../data/seedData';
import { Barang, LokasiId, StatusBarang } from '../../types';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
  readFileAsDataUrl,
  validateImageFile,
} from '../../utils/validators';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ItemDetailModal } from '../../components/common/ItemDetailModal';
import { ArchiveDetailModal } from '../../components/common/ArchiveDetailModal';

type OfficerTab = 'ringkasan' | 'catat' | 'kelola' | 'penyerahan';

export const OfficerDashboardPage: React.FC = () => {
  const {
    items,
    categories,
    locations,
    logs,
    currentUser,
    setRoute,
    addFoundItem,
    updateItem,
    updateItemStatus,
    serahkanBarang,
    pushToast,
    getLocationById,
    getCategoryName,
  } = useApp();

  const [tab, setTab] = useState<OfficerTab>('ringkasan');

  // State form pendataan barang temuan
  const defaultLoc: LokasiId = currentUser?.titikPengambilanId ?? 'upt-lab';
  const [namaBarang, setNamaBarang] = useState('');
  const [kategoriId, setKategoriId] = useState(categories[0]?.id ?? 'kat-1');
  const [deskripsi, setDeskripsi] = useState('');
  const [tanggalDitemukan, setTanggalDitemukan] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [lokasiDitemukan, setLokasiDitemukan] = useState('');
  const [titikPengambilanId, setTitikPengambilanId] = useState<LokasiId>(defaultLoc);
  const [fotoUrl, setFotoUrl] = useState<string>(SAMPLE_UPLOAD_OPTIONS[0].url);
  const [fotoError, setFotoError] = useState('');

  // State pengelolaan barang
  const [manageQuery, setManageQuery] = useState('');
  const [manageStatus, setManageStatus] = useState<'semua' | StatusBarang>('semua');
  const [manageLocation, setManageLocation] = useState<'semua' | LokasiId>('semua');
  const [editingItem, setEditingItem] = useState<Barang | null>(null);
  const [detailItem, setDetailItem] = useState<Barang | null>(null);
  const [archiveItem, setArchiveItem] = useState<Barang | null>(null);

  // State Wizard Penyerahan Barang (10 Langkah)
  const [handoverStep, setHandoverStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedHandoverId, setSelectedHandoverId] = useState<string>('');
  const [namaPenerima, setNamaPenerima] = useState('');
  const [nimPenerima, setNimPenerima] = useState('');
  const [catatanVerifikasi, setCatatanVerifikasi] = useState('');
  const [ktmTerverifikasi, setKtmTerverifikasi] = useState(false);
  const [izinPublikasiFoto, setIzinPublikasiFoto] = useState(true);
  const [fotoHandover, setFotoHandover] = useState<string>(
    SAMPLE_HANDOVER_PHOTOS[0].url
  );
  const [fotoHandoverError, setFotoHandoverError] = useState('');
  const [confirmHandoverOpen, setConfirmHandoverOpen] = useState(false);
  const [completedHandoverItem, setCompletedHandoverItem] = useState<Barang | null>(
    null
  );

  // Edit form modal state
  const [editNama, setEditNama] = useState('');
  const [editKategori, setEditKategori] = useState('');
  const [editDeskripsi, setEditDeskripsi] = useState('');
  const [editLokasiTemuan, setEditLokasiTemuan] = useState('');
  const [editPos, setEditPos] = useState<LokasiId>('upt-lab');

  const storedItems = useMemo(
    () => items.filter((i) => i.status === 'Tersimpan'),
    [items]
  );
  const claimedItems = useMemo(
    () => items.filter((i) => i.status === 'Sudah Diambil'),
    [items]
  );
  const latestFound = items.slice(0, 5);
  const recentHandoverLogs = logs
    .filter((l) => l.kategoriLog === 'penyerahan')
    .slice(0, 5);

  const filteredManageItems = useMemo(() => {
    const q = manageQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchQ =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q);
      const matchS = manageStatus === 'semua' || item.status === manageStatus;
      const matchL =
        manageLocation === 'semua' || item.titikPengambilanId === manageLocation;
      return matchQ && matchS && matchL;
    });
  }, [items, manageQuery, manageStatus, manageLocation]);

  const selectedHandoverItem =
    storedItems.find((i) => i.id === selectedHandoverId) ?? null;

  const handleUploadItemPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFotoError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setFotoError(validation.error ?? 'Berkas tidak valid.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setFotoUrl(dataUrl);
    } catch {
      setFotoError('Gagal membaca berkas gambar.');
    }
  };

  const handleUploadHandoverPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFotoHandoverError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setFotoHandoverError(validation.error ?? 'Berkas tidak valid.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setFotoHandover(dataUrl);
    } catch {
      setFotoHandoverError('Gagal membaca berkas foto dokumentasi.');
    }
  };

  const handleCreateFoundItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarang.trim() || !deskripsi.trim() || !lokasiDitemukan.trim() || !fotoUrl) {
      pushToast('error', 'Lengkapi Data Barang', 'Pastikan seluruh kolom wajib telah diisi.');
      return;
    }
    addFoundItem({
      namaBarang,
      kategoriId,
      deskripsi,
      foto: fotoUrl,
      tanggalDitemukan,
      lokasiDitemukan,
      titikPengambilanId,
    });
    setNamaBarang('');
    setDeskripsi('');
    setLokasiDitemukan('');
    setTab('kelola');
  };

  const openEditModal = (item: Barang) => {
    setEditingItem(item);
    setEditNama(item.namaBarang);
    setEditKategori(item.kategoriId);
    setEditDeskripsi(item.deskripsi);
    setEditLokasiTemuan(item.lokasiDitemukan);
    setEditPos(item.titikPengambilanId);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    updateItem(editingItem.id, {
      namaBarang: editNama,
      kategoriId: editKategori,
      deskripsi: editDeskripsi,
      lokasiDitemukan: editLokasiTemuan,
      titikPengambilanId: editPos,
    });
    setEditingItem(null);
  };

  const startHandoverForItem = (item: Barang) => {
    setCompletedHandoverItem(null);
    setSelectedHandoverId(item.id);
    setNamaPenerima('');
    setNimPenerima('');
    setCatatanVerifikasi('');
    setKtmTerverifikasi(false);
    setIzinPublikasiFoto(true);
    setFotoHandover(SAMPLE_HANDOVER_PHOTOS[0].url);
    setFotoHandoverError('');
    setHandoverStep(2);
    setTab('penyerahan');
  };

  const executeConfirmHandover = () => {
    if (!selectedHandoverItem) return;
    const result = serahkanBarang({
      barangId: selectedHandoverItem.id,
      namaPenerima,
      nimAtauIdentitas: nimPenerima,
      catatanVerifikasi,
      ktmTerverifikasi,
      fotoDokumentasi: fotoHandover,
      izinPublikasiFoto,
    });
    setConfirmHandoverOpen(false);
    if (result) {
      setCompletedHandoverItem(result);
      setSelectedHandoverId('');
      setHandoverStep(1);
    }
  };

  const myPosName = currentUser?.titikPengambilanId
    ? getLocationById(currentUser.titikPengambilanId).nama
    : 'Semua Pos';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Petugas Pos */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-900">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Portal Petugas Pos • {myPosName}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard Petugas Pos AmikomClaim
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola pendataan barang temuan, pembaruan data, dan proses penyerahan barang
            beserta dokumentasi foto penerima.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('catat')}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800"
          >
            <FilePlus2 className="h-4 w-4" />
            Catat Barang Temuan
          </button>
          <button
            type="button"
            onClick={() => {
              setCompletedHandoverItem(null);
              setTab('penyerahan');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <HandHeart className="h-4 w-4" />
            Proses Penyerahan
          </button>
        </div>
      </div>

      {/* Layout Sidebar + Konten */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 lg:flex-col">
            {[
              {
                id: 'ringkasan' as OfficerTab,
                label: 'Ringkasan Pos',
                icon: <LayoutDashboard className="h-4 w-4" />,
              },
              {
                id: 'catat' as OfficerTab,
                label: 'Pendataan Barang',
                icon: <FilePlus2 className="h-4 w-4" />,
              },
              {
                id: 'kelola' as OfficerTab,
                label: `Pengelolaan Barang (${items.length})`,
                icon: <Package className="h-4 w-4" />,
              },
              {
                id: 'penyerahan' as OfficerTab,
                label: `Penyerahan Barang (${storedItems.length})`,
                icon: <HandHeart className="h-4 w-4" />,
              },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                    active
                      ? 'bg-violet-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Info 4 Lokasi Resmi */}
          <div className="mt-4 hidden rounded-2xl border border-slate-200 bg-white p-4 lg:block">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              4 Lokasi Pos Resmi
            </p>
            <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
              {locations.map((loc) => (
                <li key={loc.id} className="flex items-center justify-between">
                  <span className="font-semibold">{loc.nama}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-600">
                    {
                      storedItems.filter((i) => i.titikPengambilanId === loc.id)
                        .length
                    }
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <main className="space-y-6 lg:col-span-9">
          {/* TAB 1: RINGKASAN */}
          {tab === 'ringkasan' && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Total Barang Temuan
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">
                    {items.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Seluruh barang tercatat di sistem
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-violet-800 uppercase">
                    Masih Tersimpan
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-violet-900">
                    {storedItems.length}
                  </p>
                  <p className="mt-1 text-xs text-violet-700">
                    Siap diambil pemilik di 4 pos resmi
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                    Sudah Diambil
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-900">
                    {claimedItems.length}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Otomatis tersimpan di halaman Arsip
                  </p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                {/* Barang Temuan Terbaru */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Barang Temuan Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('kelola')}
                      className="text-xs font-bold text-violet-700 hover:underline"
                    >
                      Kelola Semua
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {latestFound.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={item.foto}
                            alt={item.namaBarang}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {item.namaBarang}
                            </p>
                            <p className="text-xs text-slate-500">
                              {getLocationById(item.titikPengambilanId).nama} •{' '}
                              {formatTanggalIndonesia(item.tanggalDitemukan)}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Aktivitas Penyerahan Terbaru */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Aktivitas Penyerahan Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRoute('sudah-diambil')}
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      Lihat Arsip
                    </button>
                  </div>

                  {recentHandoverLogs.length === 0 ? (
                    <p className="mt-4 text-xs text-slate-500">
                      Belum ada aktivitas penyerahan tercatat.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {recentHandoverLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-800">
                              {log.aksi}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatTanggalWaktuIndonesia(log.waktu)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-700">{log.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: PENDATAAN BARANG TEMUAN */}
          {tab === 'catat' && (
            <form
              onSubmit={handleCreateFoundItem}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Formulir Pendataan Barang Temuan
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Pendataan barang hanya dilakukan oleh Petugas Pos. Barang yang disimpan
                  langsung berstatus <strong>Tersimpan</strong> dan tampil pada katalog
                  mahasiswa.
                </p>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-12">
                {/* Unggah Foto Barang */}
                <div className="space-y-3 md:col-span-5">
                  <label className="block text-xs font-bold text-slate-700">
                    Foto Barang Temuan (JPG / PNG, maks. 2 MB) *
                  </label>
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                    <img
                      src={fotoUrl}
                      alt="Pratinjau foto barang"
                      className="h-52 w-full object-cover"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-violet-300 bg-violet-50 px-4 py-2.5 text-xs font-bold text-violet-800 transition hover:bg-violet-100">
                    <ImagePlus className="h-4 w-4" />
                    Unggah Foto dari Perangkat
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handleUploadItemPhoto}
                      className="hidden"
                    />
                  </label>

                  {fotoError && (
                    <p className="text-xs font-semibold text-rose-600">{fotoError}</p>
                  )}

                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-slate-500">
                      Atau pilih foto contoh demonstrasi:
                    </p>
                    <select
                      value={
                        SAMPLE_UPLOAD_OPTIONS.some((o) => o.url === fotoUrl)
                          ? fotoUrl
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) setFotoUrl(e.target.value);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-violet-500 focus:outline-none"
                    >
                      <option value="">-- Pilih foto contoh --</option>
                      {SAMPLE_UPLOAD_OPTIONS.map((opt) => (
                        <option key={opt.url} value={opt.url}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Input Metadata Barang */}
                <div className="space-y-4 md:col-span-7">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Nama Barang *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaBarang}
                      onChange={(e) => setNamaBarang(e.target.value)}
                      placeholder="Contoh: Flashdisk Sandisk 32GB Hitam"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Kategori Barang *
                      </label>
                      <select
                        value={kategoriId}
                        onChange={(e) => setKategoriId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Tanggal Ditemukan *
                      </label>
                      <input
                        type="date"
                        required
                        value={tanggalDitemukan}
                        onChange={(e) => setTanggalDitemukan(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Lokasi Pengumpulan (4 Pos Resmi) *
                      </label>
                      <select
                        value={titikPengambilanId}
                        onChange={(e) =>
                          setTitikPengambilanId(e.target.value as LokasiId)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      >
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Tempat / Area Ditemukan *
                      </label>
                      <input
                        type="text"
                        required
                        value={lokasiDitemukan}
                        onChange={(e) => setLokasiDitemukan(e.target.value)}
                        placeholder="Contoh: Ruang Lab 2.3 Gedung 2"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Deskripsi / Ciri-ciri Barang *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={deskripsi}
                      onChange={(e) => setDeskripsi(e.target.value)}
                      placeholder="Tuliskan warna, merek, kondisi, atau ciri umum yang membantu pemilik mengenali barang..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setTab('ringkasan')}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Simpan Data Barang
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: PENGELOLAAN BARANG */}
          {tab === 'kelola' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Daftar &amp; Pengelolaan Barang Temuan
                  </h2>
                  <p className="text-xs text-slate-600">
                    Cari, edit informasi, perbarui status, atau langsung proses penyerahan
                    barang kepada pemilik.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('catat')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800"
                >
                  <FilePlus2 className="h-4 w-4" />
                  Tambah Barang
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={manageQuery}
                    onChange={(e) => setManageQuery(e.target.value)}
                    placeholder="Cari nama atau kode barang..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={manageLocation}
                  onChange={(e) =>
                    setManageLocation(e.target.value as 'semua' | LokasiId)
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                >
                  <option value="semua">Semua Lokasi (4 Pos)</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nama}
                    </option>
                  ))}
                </select>
                <select
                  value={manageStatus}
                  onChange={(e) =>
                    setManageStatus(e.target.value as 'semua' | StatusBarang)
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                >
                  <option value="semua">Semua Status</option>
                  <option value="Tersimpan">Tersimpan</option>
                  <option value="Sudah Diambil">Sudah Diambil</option>
                  <option value="Disembunyikan">Disembunyikan</option>
                </select>
              </div>

              {filteredManageItems.length === 0 ? (
                <EmptyState
                  title="Tidak Ada Data Barang"
                  description="Tidak ada barang yang cocok dengan filter pencarian Anda."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                        <th className="px-3 py-3">Barang</th>
                        <th className="px-3 py-3">Kategori</th>
                        <th className="px-3 py-3">Lokasi Pos</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredManageItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.foto}
                                alt={item.namaBarang}
                                className="h-10 w-10 shrink-0 rounded-lg object-cover"
                              />
                              <div>
                                <p className="font-bold text-slate-900">
                                  {item.namaBarang}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {item.kodeBarang} •{' '}
                                  {formatTanggalIndonesia(item.tanggalDitemukan)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs font-medium text-slate-700">
                            {getCategoryName(item.kategoriId)}
                          </td>
                          <td className="px-3 py-3 text-xs font-semibold text-slate-800">
                            {getLocationById(item.titikPengambilanId).nama}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  item.status === 'Sudah Diambil'
                                    ? setArchiveItem(item)
                                    : setDetailItem(item)
                                }
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                title="Lihat detail"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {item.status !== 'Sudah Diambil' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                    title="Edit informasi"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateItemStatus(
                                        item.id,
                                        item.status === 'Tersimpan'
                                          ? 'Disembunyikan'
                                          : 'Tersimpan'
                                      )
                                    }
                                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    {item.status === 'Tersimpan'
                                      ? 'Sembunyikan'
                                      : 'Tampilkan'}
                                  </button>
                                </>
                              )}
                              {item.status === 'Tersimpan' && (
                                <button
                                  type="button"
                                  onClick={() => startHandoverForItem(item)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  <HandHeart className="h-3.5 w-3.5" />
                                  Serahkan
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ALUR PENYERAHAN BARANG (10 LANGKAH OTOMATIS) */}
          {tab === 'penyerahan' && (
            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <HandHeart className="h-3.5 w-3.5" />
                  Alur Penyerahan Barang &amp; Pemindahan Otomatis ke Arsip
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  Proses Penyerahan Barang kepada Pemilik
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Setelah dikonfirmasi, status otomatis berubah menjadi{' '}
                  <strong>Sudah Diambil</strong>, waktu penyerahan tercatat, dan barang
                  langsung berpindah ke halaman <strong>Barang Sudah Diambil</strong>.
                </p>

                {/* Indikator 4 Tahap */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { num: 1, title: '1. Pilih Barang' },
                    { num: 2, title: '2. Data Penerima & KTM' },
                    { num: 3, title: '3. Foto Dokumentasi' },
                    { num: 4, title: '4. Ringkasan & Konfirmasi' },
                  ].map((s) => {
                    const active = handoverStep === s.num;
                    const done = handoverStep > s.num;
                    return (
                      <div
                        key={s.num}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                          active
                            ? 'border-violet-600 bg-violet-50 text-violet-900'
                            : done
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        {s.title}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Banner Sukses Setelah Penyerahan */}
              {completedHandoverItem && (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <PackageCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                      <div>
                        <h3 className="text-sm font-extrabold text-emerald-950">
                          Penyerahan Berhasil Dikonfirmasi!
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                          <strong>{completedHandoverItem.namaBarang}</strong> (
                          {completedHandoverItem.kodeBarang}) telah berstatus{' '}
                          <strong>Sudah Diambil</strong>, dikeluarkan dari katalog tersedia,
                          dan otomatis masuk ke arsip{' '}
                          <strong>Barang Sudah Diambil</strong>.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoute('sudah-diambil')}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      <Archive className="h-4 w-4" />
                      Lihat di Barang Sudah Diambil
                    </button>
                  </div>
                </div>
              )}

              {/* Tahap 1: Pilih Barang Tersimpan */}
              {handoverStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Langkah 1: Pilih Barang Tersimpan yang Akan Diserahkan
                  </h3>
                  {storedItems.length === 0 ? (
                    <EmptyState
                      title="Tidak Ada Barang Tersimpan"
                      description="Semua barang temuan telah diserahkan kepada pemiliknya."
                    />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {storedItems.map((item) => {
                        const loc = getLocationById(item.titikPengambilanId);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3.5 transition hover:border-violet-300 hover:bg-violet-50/40"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <img
                                src={item.foto}
                                alt={item.namaBarang}
                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                              />
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-violet-700">
                                  {item.kodeBarang} • {loc.nama}
                                </p>
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {item.namaBarang}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Ditemukan {formatTanggalIndonesia(item.tanggalDitemukan)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => startHandoverForItem(item)}
                              className="shrink-0 rounded-xl bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800"
                            >
                              Pilih
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Tahap 2: Periksa Barang & Data Penerima */}
              {handoverStep === 2 && selectedHandoverItem && (
                <div className="grid gap-6 md:grid-cols-12">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-5">
                    <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                      Barang yang Diperiksa
                    </p>
                    <img
                      src={selectedHandoverItem.foto}
                      alt={selectedHandoverItem.namaBarang}
                      className="mt-3 h-40 w-full rounded-xl object-cover"
                    />
                    <h4 className="mt-3 text-sm font-extrabold text-slate-900">
                      {selectedHandoverItem.namaBarang}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">
                      {selectedHandoverItem.deskripsi}
                    </p>
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-violet-800">
                      <MapPin className="h-3.5 w-3.5" />
                      {getLocationById(selectedHandoverItem.titikPengambilanId).nama}
                    </div>
                  </div>

                  <div className="space-y-4 md:col-span-7">
                    <h3 className="text-sm font-bold text-slate-900">
                      Langkah 2–3: Masukkan Informasi Penerima &amp; Verifikasi KTM
                    </h3>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Nama Lengkap Penerima *
                      </label>
                      <input
                        type="text"
                        required
                        value={namaPenerima}
                        onChange={(e) => setNamaPenerima(e.target.value)}
                        placeholder="Nama sesuai KTM / identitas resmi"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        NIM / Nomor Identitas *
                      </label>
                      <input
                        type="text"
                        required
                        value={nimPenerima}
                        onChange={(e) => setNimPenerima(e.target.value)}
                        placeholder="Contoh: 24.01.5102"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-700">
                        Catatan Pemeriksaan / Ciri Kepemilikan
                      </label>
                      <textarea
                        rows={2}
                        value={catatanVerifikasi}
                        onChange={(e) => setCatatanVerifikasi(e.target.value)}
                        placeholder="Misal: Penerima menunjukkan KTM asli dan menyebutkan ciri khusus barang..."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-600 focus:outline-none"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs text-violet-950">
                      <input
                        type="checkbox"
                        checked={ktmTerverifikasi}
                        onChange={(e) => setKtmTerverifikasi(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded accent-violet-700"
                      />
                      <span>
                        <strong>KTM &amp; Identitas Penerima Terverifikasi:</strong> Saya telah
                        memeriksa KTM/identitas asli dan kecocokan ciri barang dengan
                        penerima.
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={izinPublikasiFoto}
                        onChange={(e) => setIzinPublikasiFoto(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded accent-emerald-600"
                      />
                      <span>
                        <strong>Persetujuan Publikasi Foto Arsip:</strong> Penerima menyetujui
                        foto dokumentasi ditampilkan pada halaman publik{' '}
                        <em>Barang Sudah Diambil</em> (jika tidak dicentang, foto disamarkan
                        demi privasi).
                      </span>
                    </label>

                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setHandoverStep(1)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Kembali
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!namaPenerima.trim() || !nimPenerima.trim() || !ktmTerverifikasi) {
                            pushToast(
                              'error',
                              'Lengkapi Verifikasi Penerima',
                              'Isi nama penerima, NIM/identitas, dan centang verifikasi KTM.'
                            );
                            return;
                          }
                          setHandoverStep(3);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-800"
                      >
                        Lanjut ke Foto Dokumentasi
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tahap 3: Dokumentasi Foto Penerima Bersama Barang */}
              {handoverStep === 3 && selectedHandoverItem && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Langkah 4–5: Unggah Foto Dokumentasi Penerima Bersama Barang
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Ambil foto penerima memegang barang yang diambil di pos, lalu unggah
                      (JPG/PNG, maksimal 2 MB).
                    </p>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                      <img
                        src={fotoHandover}
                        alt="Pratinjau foto dokumentasi penyerahan"
                        className="h-64 w-full object-cover"
                      />
                    </div>

                    <div className="space-y-4">
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50 px-4 py-4 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100">
                        <Camera className="h-4 w-4" />
                        Unggah Foto Dokumentasi Penerima + Barang
                        <input
                          type="file"
                          accept="image/jpeg,image/png"
                          onChange={handleUploadHandoverPhoto}
                          className="hidden"
                        />
                      </label>

                      {fotoHandoverError && (
                        <p className="text-xs font-semibold text-rose-600">
                          {fotoHandoverError}
                        </p>
                      )}

                      <div>
                        <p className="mb-1.5 text-xs font-semibold text-slate-600">
                          Atau gunakan contoh foto dokumentasi untuk demo:
                        </p>
                        <div className="space-y-1.5">
                          {SAMPLE_HANDOVER_PHOTOS.map((opt) => (
                            <button
                              key={opt.url}
                              type="button"
                              onClick={() => setFotoHandover(opt.url)}
                              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                                fotoHandover === opt.url
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {fotoHandover === opt.url && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setHandoverStep(2)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      onClick={() => setHandoverStep(4)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-800"
                    >
                      Tinjau Ringkasan Penyerahan
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Tahap 4: Ringkasan & Konfirmasi Penyerahan */}
              {handoverStep === 4 && selectedHandoverItem && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Langkah 6–7: Ringkasan Data Penyerahan
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Periksa kembali seluruh data sebelum mengonfirmasi penyerahan barang.
                    </p>
                  </div>

                  <div className="grid gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                        Dokumentasi Foto Penerima &amp; Barang
                      </p>
                      <img
                        src={fotoHandover}
                        alt="Dokumentasi siap simpan"
                        className="h-56 w-full rounded-xl border border-slate-200 object-cover"
                      />
                    </div>

                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Barang</p>
                        <p className="font-bold text-slate-900">
                          {selectedHandoverItem.namaBarang} ({selectedHandoverItem.kodeBarang})
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Pos Pengumpulan</p>
                        <p className="font-semibold text-slate-900">
                          {getLocationById(selectedHandoverItem.titikPengambilanId).nama}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Penerima &amp; Identitas</p>
                        <p className="font-bold text-slate-900">
                          {namaPenerima} ({nimPenerima})
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Privasi Foto di Arsip Publik</p>
                        <p className="font-semibold text-slate-800">
                          {izinPublikasiFoto
                            ? 'Diizinkan tampil terbuka pada arsip Barang Sudah Diambil'
                            : 'Disamarkan pada tampilan publik (Privat)'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                        <ShieldCheck className="mb-1 inline h-4 w-4 text-emerald-700" />{' '}
                        Setelah dikonfirmasi, status barang otomatis menjadi{' '}
                        <strong>Sudah Diambil</strong> dan berpindah ke arsip.
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => setHandoverStep(3)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmHandoverOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Konfirmasi Penyerahan Barang
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modal Edit Informasi Barang */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                Edit Data Barang ({editingItem.kodeBarang})
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Kategori
                  </label>
                  <select
                    value={editKategori}
                    onChange={(e) => setEditKategori(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Lokasi Pos (4 Pos Resmi)
                  </label>
                  <select
                    value={editPos}
                    onChange={(e) => setEditPos(e.target.value as LokasiId)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Lokasi Ditemukan
                </label>
                <input
                  type="text"
                  required
                  value={editLokasiTemuan}
                  onChange={(e) => setEditLokasiTemuan(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Deskripsi / Ciri Barang
                </label>
                <textarea
                  rows={3}
                  required
                  value={editDeskripsi}
                  onChange={(e) => setEditDeskripsi(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmHandoverOpen}
        title="Konfirmasi Penyerahan Barang?"
        description={`Barang "${selectedHandoverItem?.namaBarang ?? ''}" akan diserahkan kepada ${namaPenerima}, berstatus Sudah Diambil, dan otomatis dipindahkan dari katalog tersedia ke halaman Barang Sudah Diambil.`}
        confirmLabel="Ya, Konfirmasi Penyerahan"
        onConfirm={executeConfirmHandover}
        onCancel={() => setConfirmHandoverOpen(false)}
      />

      <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} />
      <ArchiveDetailModal item={archiveItem} onClose={() => setArchiveItem(null)} />
    </div>
  );
};
