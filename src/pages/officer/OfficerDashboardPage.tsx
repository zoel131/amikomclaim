import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Edit3,
  Eye,
  FilePlus2,
  HandHeart,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { OfficerTab, useApp } from '../../context/AppContext';
import { SAMPLE_HANDOVER_PHOTOS, SAMPLE_UPLOAD_OPTIONS } from '../../data/seedData';
import {
  Barang,
  Klaim,
  LaporanPenemuan,
  LokasiId,
  StatusBarang,
  StatusKlaim,
  StatusLaporanPenemuan,
} from '../../types';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
  formatWhatsAppUrl,
  readFileAsDataUrl,
  validateImageFile,
} from '../../utils/validators';
import {
  ClaimStatusBadge,
  ReportStatusBadge,
  StatusBadge,
} from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ItemDetailModal } from '../../components/common/ItemDetailModal';
import { ArchiveDetailModal } from '../../components/common/ArchiveDetailModal';
import { HandoverPhotoPicker } from '../../components/officer/HandoverPhotoPicker';

interface OfficerDashboardPageProps {
  initialClaimId?: string | null;
  onClearInitialClaim?: () => void;
}

export const OfficerDashboardPage: React.FC<OfficerDashboardPageProps> = ({
  initialClaimId,
  onClearInitialClaim,
}) => {
  const {
    items,
    categories,
    locations,
    claims,
    foundReports,
    logs,
    currentUser,
    officerDashboardTab: tab,
    setOfficerDashboardTab: setTab,
    setRoute,
    addFoundItem,
    updateItem,
    updateItemStatus,
    serahkanBarang,
    markClaimReadByOfficer,
    updateClaimStatus,
    markReportRead,
    confirmReceiveReport,
    rejectFoundReport,
    pushToast,
    getLocationById,
    getCategoryName,
    getUnreadOfficerClaimsCount,
    getUnreadOfficerReportsCount,
  } = useApp();

  // Klaim masuk state
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [claimNoteDraft, setClaimNoteDraft] = useState('');

  // Verifikasi Penerimaan Laporan state (UC-15)
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportStatusFilter, setReportStatusFilter] = useState<'semua' | StatusLaporanPenemuan>('semua');
  const [reportNoteDraft, setReportNoteDraft] = useState('');
  const [confirmReceiveReportTarget, setConfirmReceiveReportTarget] = useState<LaporanPenemuan | null>(null);

  useEffect(() => {
    if (initialClaimId) {
      setTab('klaim');
      setSelectedClaimId(initialClaimId);
      markClaimReadByOfficer(initialClaimId);
      onClearInitialClaim?.();
    }
  }, [initialClaimId]);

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
  const [manageLocation, setManageLocation] = useState<'semua' | LokasiId>(defaultLoc);
  const [editingItem, setEditingItem] = useState<Barang | null>(null);
  const [detailItem, setDetailItem] = useState<Barang | null>(null);
  const [archiveItem, setArchiveItem] = useState<Barang | null>(null);

  // State Wizard Penyerahan Barang
  const [handoverStep, setHandoverStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedHandoverId, setSelectedHandoverId] = useState<string>('');
  const [selectedHandoverKlaimId, setSelectedHandoverKlaimId] = useState<string | undefined>(
    undefined
  );
  const [namaPenerima, setNamaPenerima] = useState('');
  const [nimPenerima, setNimPenerima] = useState('');
  const [catatanVerifikasi, setCatatanVerifikasi] = useState('');
  const [ktmTerverifikasi, setKtmTerverifikasi] = useState(false);
  const [izinPublikasiFoto, setIzinPublikasiFoto] = useState(false);
  const [fotoHandover, setFotoHandover] = useState<string>(
    SAMPLE_HANDOVER_PHOTOS[0].url
  );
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

  const officerPos = currentUser?.titikPengambilanId;
  const unreadClaimsCount = getUnreadOfficerClaimsCount(officerPos);
  const unreadReportsCount = getUnreadOfficerReportsCount(officerPos);

  const posReports = useMemo(() => {
    return foundReports
      .filter((r) => !officerPos || r.destinationLocationId === officerPos)
      .filter((r) => reportStatusFilter === 'semua' || r.status === reportStatusFilter)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [foundReports, officerPos, reportStatusFilter]);

  const activeReport: LaporanPenemuan | null =
    posReports.find((r) => r.id === selectedReportId) ?? posReports[0] ?? null;

  const posItems = useMemo(
    () =>
      items.filter((i) => !officerPos || i.titikPengambilanId === officerPos),
    [items, officerPos]
  );
  const storedItems = useMemo(
    () => posItems.filter((i) => i.status === 'Tersimpan'),
    [posItems]
  );
  const claimedItems = useMemo(
    () => posItems.filter((i) => i.status === 'Sudah Diambil'),
    [posItems]
  );

  const posClaims = useMemo(() => {
    return claims
      .filter((c) => {
        const item = items.find((i) => i.id === c.barangId);
        return item && (!officerPos || item.titikPengambilanId === officerPos);
      })
      .sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada));
  }, [claims, items, officerPos]);

  const activeClaim: Klaim | null =
    posClaims.find((c) => c.id === selectedClaimId) ?? posClaims[0] ?? null;

  const latestFound = posItems.slice(0, 5);
  const recentHandoverLogs = logs
    .filter((l) => l.kategoriLog === 'penyerahan' || l.kategoriLog === 'klaim')
    .slice(0, 5);

  const filteredManageItems = useMemo(() => {
    const q = manageQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchPosScope = !officerPos || item.titikPengambilanId === officerPos;
      const matchQ =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q);
      const matchS = manageStatus === 'semua' || item.status === manageStatus;
      const matchL =
        manageLocation === 'semua' || item.titikPengambilanId === manageLocation;
      return matchPosScope && matchQ && matchS && matchL;
    });
  }, [items, officerPos, manageQuery, manageStatus, manageLocation]);

  const selectedHandoverItem =
    items.find((i) => i.id === selectedHandoverId && i.status === 'Tersimpan') ?? null;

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

  const handleCreateFoundItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarang.trim() || !deskripsi.trim() || !lokasiDitemukan.trim() || !fotoUrl) {
      pushToast('error', 'Lengkapi Data Barang', 'Pastikan seluruh kolom wajib telah diisi.');
      return;
    }
    const created = await addFoundItem({
      namaBarang,
      kategoriId,
      deskripsi,
      foto: fotoUrl,
      tanggalDitemukan,
      lokasiDitemukan,
      titikPengambilanId,
    });
    if (created) {
      setNamaBarang('');
      setDeskripsi('');
      setLokasiDitemukan('');
      setTab('kelola');
    }
  };

  const openEditModal = (item: Barang) => {
    setEditingItem(item);
    setEditNama(item.namaBarang);
    setEditKategori(item.kategoriId);
    setEditDeskripsi(item.deskripsi);
    setEditLokasiTemuan(item.lokasiDitemukan);
    setEditPos(item.titikPengambilanId);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    await updateItem(editingItem.id, {
      namaBarang: editNama,
      kategoriId: editKategori,
      deskripsi: editDeskripsi,
      lokasiDitemukan: editLokasiTemuan,
      titikPengambilanId: editPos,
    });
    setEditingItem(null);
  };

  const startHandoverForItem = (item: Barang, linkedClaim?: Klaim) => {
    setCompletedHandoverItem(null);
    setSelectedHandoverId(item.id);
    setSelectedHandoverKlaimId(linkedClaim?.id);
    setNamaPenerima(linkedClaim?.namaPengklaim ?? '');
    setNimPenerima(linkedClaim?.identitasKampus ?? '');
    setCatatanVerifikasi(
      linkedClaim
        ? `Berdasarkan klaim ${linkedClaim.kodeKlaim} dan verifikasi KTM asli di pos.`
        : ''
    );
    setKtmTerverifikasi(false);
    setIzinPublikasiFoto(false);
    setFotoHandover(SAMPLE_HANDOVER_PHOTOS[0].url);
    setHandoverStep(2);
    setTab('penyerahan');
  };

  const executeConfirmHandover = async () => {
    if (!selectedHandoverItem) return;
    const result = await serahkanBarang({
      barangId: selectedHandoverItem.id,
      klaimId: selectedHandoverKlaimId,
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
      setSelectedHandoverKlaimId(undefined);
      setHandoverStep(1);
    }
  };

  const handleSelectClaim = (klm: Klaim) => {
    setSelectedClaimId(klm.id);
    setClaimNoteDraft(klm.catatanPetugas ?? '');
    if (!klm.dibacaPetugas) {
      void markClaimReadByOfficer(klm.id);
    }
  };

  const handleClaimAction = async (klm: Klaim, nextStatus: StatusKlaim) => {
    const res = await updateClaimStatus(klm.id, nextStatus, claimNoteDraft);
    if (!res.ok && res.error) {
      pushToast('error', 'Gagal Memperbarui Klaim', res.error);
    }
  };

  const handleRejectReport = async (
    rep: LaporanPenemuan,
    status: 'Ditolak' | 'Perlu Perbaikan'
  ) => {
    if (!reportNoteDraft.trim() || reportNoteDraft.trim().length < 5) {
      pushToast(
        'error',
        'Alasan Wajib Diisi',
        'Tuliskan alasan penolakan atau catatan perbaikan minimal 5 karakter.'
      );
      return;
    }
    const res = await rejectFoundReport(rep.id, reportNoteDraft.trim(), status);
    if (res.ok) setReportNoteDraft('');
  };

  const myPosName = officerPos ? getLocationById(officerPos).nama : 'Semua Pos';

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Petugas Pos */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div className="min-w-0 break-words">
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-900">
            <ClipboardCheck className="h-3.5 w-3.5" />
            Portal Petugas Pos • {myPosName}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard Petugas Pos AmikomClaim
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verifikasi penerimaan laporan penemuan barang, tinjau klaim masuk, catat
            barang temuan, dan proses penyerahan beserta foto dokumentasi khusus Pos{' '}
            <strong>{myPosName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('verifikasi-penerimaan')}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2.5 text-sm font-bold text-violet-950 transition hover:bg-violet-100"
          >
            <PackageCheck className="h-4 w-4 text-violet-700" />
            Laporan Masuk
            <span className="rounded-full bg-violet-700 px-2 py-0.5 text-xs font-extrabold text-white">
              {unreadReportsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('klaim');
              if (activeClaim && !activeClaim.dibacaPetugas) {
                markClaimReadByOfficer(activeClaim.id);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-bold text-amber-950 transition hover:bg-amber-100"
          >
            <Bell className="h-4 w-4 text-amber-700" />
            Klaim Baru
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-extrabold text-white">
              {unreadClaimsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab('catat')}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800"
          >
            <FilePlus2 className="h-4 w-4" />
            Catat Barang Temuan
          </button>
        </div>
      </div>

      {/* Layout Sidebar + Konten */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 lg:flex-col">
            {[
              {
                id: 'ringkasan' as OfficerTab,
                label: 'Ringkasan Pos',
                icon: <LayoutDashboard className="h-4 w-4" />,
              },
              {
                id: 'verifikasi-penerimaan' as OfficerTab,
                label: 'Verifikasi Penerimaan Barang',
                icon: <PackageCheck className="h-4 w-4" />,
                badge: unreadReportsCount,
              },
              {
                id: 'klaim' as OfficerTab,
                label: `Klaim Masuk (${posClaims.length})`,
                icon: <ClipboardList className="h-4 w-4" />,
                badge: unreadClaimsCount,
              },
              {
                id: 'catat' as OfficerTab,
                label: 'Pendataan Barang',
                icon: <FilePlus2 className="h-4 w-4" />,
              },
              {
                id: 'kelola' as OfficerTab,
                label: `Pengelolaan Barang (${posItems.length})`,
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
                  className={`flex shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition lg:whitespace-normal ${
                    active
                      ? 'bg-violet-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        active ? 'bg-amber-400 text-slate-950' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Info 3 Lokasi Resmi */}
          <div className="mt-4 hidden rounded-2xl border border-slate-200 bg-white p-4 lg:block">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              3 Lokasi Pos Resmi
            </p>
            <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
              {locations.map((loc) => (
                <li key={loc.id} className="flex items-center justify-between">
                  <span className="font-semibold">{loc.nama}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-600">
                    {
                      items.filter(
                        (i) => i.status === 'Tersimpan' && i.titikPengambilanId === loc.id
                      ).length
                    }
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <main className="min-w-0 space-y-6 lg:col-span-9">
          {/* TAB 1: RINGKASAN */}
          {tab === 'ringkasan' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-amber-900 uppercase">
                    Klaim Belum Dibaca
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-amber-950">
                    {unreadClaimsCount}
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    Perlu diperiksa di pos {myPosName}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Total Temuan Pos
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">
                    {posItems.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Barang tercatat di pos Anda</p>
                </div>

                <div className="min-w-0 rounded-2xl border border-violet-200 bg-violet-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-violet-800 uppercase">
                    Masih Tersimpan
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-violet-900">
                    {storedItems.length}
                  </p>
                  <p className="mt-1 text-xs text-violet-700">Siap diverifikasi &amp; diambil</p>
                </div>

                <div className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                    Sudah Diambil
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-900">
                    {claimedItems.length}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">Masuk ke Arsip Resmi</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                  <div className="flex items-start justify-between gap-3 sm:items-center">
                    <h2 className="min-w-0 flex-1 break-words text-base font-extrabold leading-snug text-slate-900">
                      Barang Temuan Terbaru ({myPosName})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('kelola')}
                      className="shrink-0 whitespace-nowrap text-xs font-bold text-violet-700 hover:underline"
                    >
                      Kelola Semua
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {latestFound.map((item) => (
                      <div
                        key={item.id}
                        className="flex min-w-0 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <img
                            src={item.foto}
                            alt={item.namaBarang}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {item.namaBarang}
                            </p>
                            <p className="truncate text-xs text-slate-500 sm:whitespace-normal">
                              {getLocationById(item.titikPengambilanId).nama} •{' '}
                              {formatTanggalIndonesia(item.tanggalDitemukan)}
                            </p>
                          </div>
                        </div>
                        <div className="min-w-0 self-start pl-14 sm:shrink-0 sm:self-center sm:pl-0">
                          <StatusBadge
                            status={item.status}
                            locationName={getLocationById(item.titikPengambilanId).nama}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                  <div className="flex items-start justify-between gap-3 sm:items-center">
                    <h2 className="min-w-0 flex-1 break-words text-base font-extrabold leading-snug text-slate-900">
                      Aktivitas Klaim &amp; Penyerahan
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRoute('sudah-diambil')}
                      className="shrink-0 whitespace-nowrap text-xs font-bold text-emerald-700 hover:underline"
                    >
                      Lihat Arsip
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    {recentHandoverLogs.map((log) => (
                      <div
                        key={log.id}
                        className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                          <span className="min-w-0 break-words text-xs font-bold text-violet-800">
                            {log.aksi}
                          </span>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatTanggalWaktuIndonesia(log.waktu)}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-xs leading-relaxed text-slate-700">
                          {log.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: KLAIM MASUK & VERIFIKASI */}
          {tab === 'klaim' && (
            <div className="space-y-4">
              {posClaims.length === 0 ? (
                <EmptyState
                  title="Belum Ada Pengajuan Klaim"
                  description={`Belum ada User yang mengajukan klaim barang pada pos ${myPosName}.`}
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Daftar Klaim */}
                  <div className="min-w-0 space-y-2.5 lg:col-span-5">
                    {posClaims.map((klm) => {
                      const item = items.find((i) => i.id === klm.barangId);
                      const isSelected = activeClaim?.id === klm.id;

                      return (
                        <button
                          key={klm.id}
                          type="button"
                          onClick={() => handleSelectClaim(klm)}
                          className={`w-full rounded-2xl border p-4 text-left transition ${
                            isSelected
                              ? 'border-violet-600 bg-violet-50/70 shadow-xs'
                              : !klm.dibacaPetugas
                                ? 'border-amber-300 bg-amber-50/60 hover:border-amber-400'
                                : 'border-slate-200 bg-white hover:border-violet-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-violet-800">
                              {klm.kodeKlaim}
                            </span>
                            {!klm.dibacaPetugas && (
                              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-slate-900">
                            {item?.namaBarang ?? 'Barang'}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            Pengklaim: {klm.namaPengklaim}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <ClaimStatusBadge status={klm.status} />
                            <span className="text-[10px] text-slate-400">
                              {formatTanggalWaktuIndonesia(klm.dibuatPada)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Detail Klaim untuk Petugas */}
                  <div className="lg:col-span-7">
                    {activeClaim &&
                      (() => {
                        const item = items.find((i) => i.id === activeClaim.barangId);
                        if (!item) return null;
                        return (
                          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-extrabold text-violet-700">
                                    {activeClaim.kodeKlaim}
                                  </span>
                                  <ClaimStatusBadge status={activeClaim.status} />
                                </div>
                                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                                  {item.namaBarang}
                                </h2>
                                <p className="text-xs text-slate-500">
                                  Diajukan {formatTanggalWaktuIndonesia(activeClaim.dibuatPada)}
                                </p>
                              </div>
                            </div>

                            {/* Foto & Data Barang + Profil User */}
                            <div className="grid gap-4 sm:grid-cols-2">
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                <img
                                  src={item.foto}
                                  alt={item.namaBarang}
                                  className="h-32 w-full rounded-lg object-cover"
                                />
                                <p className="mt-2 text-xs font-bold text-slate-900">
                                  {item.kodeBarang} •{' '}
                                  {getLocationById(item.titikPengambilanId).nama}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-600">
                                  {item.deskripsi}
                                </p>
                              </div>

                              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                                <div className="flex items-center gap-1.5 font-extrabold text-violet-900">
                                  <UserCheck className="h-4 w-4" />
                                  Data Pengklaim
                                </div>
                                <div>
                                  <p className="text-[11px] text-slate-500">Nama User</p>
                                  <p className="font-bold text-slate-900">
                                    {activeClaim.namaPengklaim}
                                  </p>
                                </div>
                                {activeClaim.identitasKampus && (
                                  <div>
                                    <p className="text-[11px] text-slate-500">
                                      NIM / Identitas Kampus
                                    </p>
                                    <p className="font-bold text-slate-900">
                                      {activeClaim.identitasKampus}
                                    </p>
                                  </div>
                                )}
                                {activeClaim.kontakPengklaim && (
                                  <div>
                                    <p className="text-[11px] text-slate-500">Nomor Telepon</p>
                                    <p className="font-bold text-slate-900">
                                      {activeClaim.kontakPengklaim}
                                    </p>
                                  </div>
                                )}
                                <p className="text-[11px] leading-relaxed text-slate-500">
                                  Pencocokan klaim mengutamakan kesesuaian ciri khusus barang, serta verifikasi identitas asli saat pengambilan di pos.
                                </p>
                              </div>
                            </div>

                            {/* Keterangan Klaim */}
                            <div className="space-y-2 text-xs">
                              <p className="font-bold text-slate-700 uppercase">
                                Keterangan / Ciri Khusus dari User
                              </p>
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-800">
                                {activeClaim.ciriKhusus}
                              </div>
                              {activeClaim.informasiTambahan && (
                                <p className="text-slate-600">
                                  <strong>Info tambahan:</strong>{' '}
                                  {activeClaim.informasiTambahan}
                                </p>
                              )}
                            </div>

                            {/* Riwayat Status */}
                            <div className="space-y-2 text-xs">
                              <p className="font-bold text-slate-700 uppercase">
                                Riwayat Status Klaim
                              </p>
                              <div className="space-y-1.5 border-l-2 border-violet-200 pl-3">
                                {activeClaim.riwayatStatus.map((r, i) => (
                                  <div key={`${activeClaim.id}-s-${i}`}>
                                    <span className="font-bold text-slate-900">
                                      {r.status}
                                    </span>{' '}
                                    <span className="text-slate-400">
                                      ({formatTanggalWaktuIndonesia(r.waktu)})
                                    </span>
                                    {r.catatan && (
                                      <p className="text-[11px] text-slate-600">
                                        {r.catatan}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Tindakan Petugas (Hanya jika klaim belum Selesai) */}
                            {activeClaim.status !== 'Selesai' && (
                              <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
                                <label className="block text-xs font-bold text-slate-800">
                                  Catatan Pemeriksaan / Alasan untuk User (Wajib jika ditolak)
                                </label>
                                <textarea
                                  rows={2}
                                  value={claimNoteDraft}
                                  onChange={(e) => setClaimNoteDraft(e.target.value)}
                                  placeholder="Tulis catatan hasil verifikasi, permintaan info tambahan, atau instruksi jadwal pengambilan di pos..."
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-violet-600 focus:outline-none"
                                />

                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleClaimAction(activeClaim, 'Sedang Diverifikasi')
                                    }
                                    className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100"
                                  >
                                    Tandai Sedang Diverifikasi
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleClaimAction(
                                        activeClaim,
                                        'Dapat Dilanjutkan ke Penyerahan'
                                      )
                                    }
                                    className="rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800"
                                  >
                                    Lanjutkan ke Penyerahan
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleClaimAction(activeClaim, 'Ditolak')}
                                    className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                                  >
                                    Tolak Klaim
                                  </button>
                                </div>

                                {item.status === 'Tersimpan' &&
                                  activeClaim.status === 'Dapat Dilanjutkan ke Penyerahan' && (
                                    <div className="border-t border-violet-200 pt-3">
                                      <button
                                        type="button"
                                        onClick={() => startHandoverForItem(item, activeClaim)}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
                                      >
                                        <HandHeart className="h-4 w-4" />
                                        Proses Penyerahan &amp; Dokumentasi di Pos
                                      </button>
                                    </div>
                                  )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: VERIFIKASI PENERIMAAN BARANG (UC-15) */}
          {tab === 'verifikasi-penerimaan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Verifikasi Penerimaan Barang — {myPosName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Cocokkan fisik barang yang diserahkan pelapor dengan foto &amp; deskripsi
                    laporan. Setelah menekan <strong>Terima Barang</strong>, barang otomatis
                    masuk katalog publik.
                  </p>
                </div>
                <select
                  value={reportStatusFilter}
                  onChange={(e) =>
                    setReportStatusFilter(
                      e.target.value as 'semua' | StatusLaporanPenemuan
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="semua">Semua Status</option>
                  <option value="Menunggu Penyerahan">Menunggu Penyerahan</option>
                  <option value="Barang Diterima Pos">Barang Diterima Pos</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                  <option value="Ditolak">Ditolak</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>

              {posReports.length === 0 ? (
                <EmptyState
                  title="Belum Ada Laporan Penemuan untuk Pos Ini"
                  description="Laporan penemuan yang ditujukan ke pos penugasan Anda akan muncul di sini."
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="min-w-0 space-y-2.5 lg:col-span-5">
                    {posReports.map((rep) => {
                      const isActive = activeReport?.id === rep.id;
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setSelectedReportId(rep.id);
                            setReportNoteDraft('');
                            if (!rep.readByOfficer) void markReportRead(rep.id);
                          }}
                          className={`w-full rounded-2xl border p-3.5 text-left transition ${
                            isActive
                              ? 'border-violet-600 bg-violet-50/70 ring-1 ring-violet-600/20'
                              : 'border-slate-200 bg-white hover:border-violet-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-violet-800">
                              {rep.reportCode}
                            </span>
                            {!rep.readByOfficer && (
                              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {rep.itemName}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            Pelapor: {rep.reporterName}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <ReportStatusBadge status={rep.status} />
                            <span className="text-[10px] text-slate-400">
                              {formatTanggalIndonesia(rep.foundDate)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="min-w-0 lg:col-span-7">
                    {activeReport && (
                      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-extrabold text-violet-700">
                                {activeReport.reportCode}
                              </span>
                              <ReportStatusBadge status={activeReport.status} />
                            </div>
                            <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                              {activeReport.itemName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {getCategoryName(activeReport.categoryId)} • Dilaporkan{' '}
                              {formatTanggalWaktuIndonesia(activeReport.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <img
                              src={activeReport.photoUrl}
                              alt={activeReport.itemName}
                              className="h-40 w-full rounded-lg bg-white object-contain"
                            />
                            <p className="mt-2 text-xs font-bold text-slate-900">
                              Ditemukan: {formatTanggalIndonesia(activeReport.foundDate)}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {activeReport.foundLocation}
                            </p>
                          </div>

                          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                            <p className="font-extrabold text-violet-900">
                              Identitas Pelapor
                            </p>
                            <div>
                              <p className="text-[11px] text-slate-500">Nama</p>
                              <p className="font-bold text-slate-900">
                                {activeReport.reporterName}
                              </p>
                            </div>
                            {activeReport.reporterNim && (
                              <div>
                                <p className="text-[11px] text-slate-500">NIM</p>
                                <p className="font-bold text-slate-900">
                                  {activeReport.reporterNim}
                                </p>
                              </div>
                            )}
                            <div>
                              <p className="text-[11px] text-slate-500">
                                Kontak / WhatsApp
                              </p>
                              {(() => {
                                const phone = activeReport.reporterPhone?.trim() ?? '';
                                const waUrl = formatWhatsAppUrl(phone);
                                return phone ? (
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                    <p className="font-bold text-slate-900">{phone}</p>
                                    {waUrl && (
                                      <a
                                        href={waUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                      >
                                        <MessageCircle className="h-3 w-3" />
                                        WhatsApp
                                      </a>
                                    )}
                                  </div>
                                ) : (
                                  <p className="font-bold text-slate-500">-</p>
                                );
                              })()}
                            </div>
                            {activeReport.reporterEmail && (
                              <div>
                                <p className="text-[11px] text-slate-500">Email</p>
                                <p className="font-semibold text-slate-800">
                                  {activeReport.reporterEmail}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <p className="font-bold text-slate-700 uppercase">
                            Deskripsi &amp; Kronologi
                          </p>
                          <p className="rounded-xl bg-slate-50 p-3 text-slate-800">
                            {activeReport.description}
                          </p>
                          {activeReport.chronology && (
                            <p className="text-slate-600">
                              <strong>Kronologi:</strong> {activeReport.chronology}
                            </p>
                          )}
                        </div>

                        {activeReport.itemId && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                            <strong>Sudah Diterima &amp; Masuk Katalog:</strong> Barang
                            fisik telah resmi tercatat di tabel <code>items</code> (ID:{' '}
                            <code>{activeReport.itemId}</code>) oleh{' '}
                            {activeReport.receivedByName ?? 'Petugas Pos'}.
                          </div>
                        )}

                        {activeReport.rejectionReason && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                            <strong>Catatan Penolakan / Perbaikan:</strong>{' '}
                            {activeReport.rejectionReason}
                          </div>
                        )}

                        {!activeReport.itemId &&
                          (activeReport.status === 'Menunggu Penyerahan' ||
                            activeReport.status === 'Perlu Perbaikan') && (
                            <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
                              <label className="block text-xs font-bold text-slate-800">
                                Catatan Penerimaan / Alasan Penolakan (Wajib jika ditolak)
                              </label>
                              <textarea
                                rows={2}
                                value={reportNoteDraft}
                                onChange={(e) => setReportNoteDraft(e.target.value)}
                                placeholder="Tuliskan kondisi fisik saat diterima atau alasan jika penerimaan ditolak..."
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-violet-600 focus:outline-none"
                              />
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmReceiveReportTarget(activeReport)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  Terima Barang &amp; Masukkan Katalog
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRejectReport(
                                      activeReport,
                                      'Perlu Perbaikan'
                                    )
                                  }
                                  className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 hover:bg-sky-100"
                                >
                                  Tandai Perlu Perbaikan
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRejectReport(activeReport, 'Ditolak')
                                  }
                                  className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                                >
                                  Tolak Penerimaan
                                </button>
                              </div>
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PENDATAAN BARANG TEMUAN */}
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
                  langsung berstatus <strong>Tersimpan</strong> dan tampil pada katalog publik.
                </p>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-12">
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
                        Lokasi Pengumpulan (3 Pos Resmi) *
                      </label>
                      <select
                        value={titikPengambilanId}
                        disabled={Boolean(officerPos)}
                        onChange={(e) =>
                          setTitikPengambilanId(e.target.value as LokasiId)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-80"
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

          {/* TAB 5: PENGELOLAAN BARANG */}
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
                  <option value="semua">Semua Lokasi (3 Pos)</option>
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
                <>
                  <p className="text-[11px] font-medium text-slate-500 sm:hidden">
                    Geser tabel ke samping untuk melihat semua kolom →
                  </p>
                  <div className="mobile-table-scroll w-full overflow-x-auto">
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
                            <StatusBadge
                              status={item.status}
                              locationName={getLocationById(item.titikPengambilanId).nama}
                            />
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
                </>
              )}
            </div>
          )}

          {/* TAB 6: PENYERAHAN BARANG & DOKUMENTASI KAMERA/FILE */}
          {tab === 'penyerahan' && (
            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="border-b border-slate-100 pb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <HandHeart className="h-3.5 w-3.5" />
                  Alur Penyerahan Barang &amp; Pemindahan Otomatis ke Arsip
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                  Proses Penyerahan Barang kepada Penerima
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Setelah dikonfirmasi, status barang otomatis berubah menjadi{' '}
                  <strong>Sudah Diambil</strong>, klaim terkait otomatis berstatus{' '}
                  <strong>Selesai</strong>, dan barang berpindah ke halaman{' '}
                  <strong>Barang Sudah Diambil</strong>.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { num: 1, title: '1. Pilih Barang' },
                    { num: 2, title: '2. Data Penerima & KTM' },
                    { num: 3, title: '3. Foto Kamera / File' },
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

              {handoverStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Pilih Barang Tersimpan di Pos {myPosName} untuk Diserahkan
                  </h3>
                  {storedItems.length === 0 ? (
                    <EmptyState
                      title="Tidak Ada Barang Tersimpan"
                      description="Semua barang temuan di pos ini telah diserahkan kepada pemiliknya."
                    />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {storedItems.map((item) => {
                        const loc = getLocationById(item.titikPengambilanId);
                        const readyClaim = claims.find(
                          (c) =>
                            c.barangId === item.id &&
                            c.status === 'Dapat Dilanjutkan ke Penyerahan'
                        );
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
                                  {readyClaim
                                    ? `Klaim siap serah: ${readyClaim.namaPengklaim}`
                                    : `Ditemukan ${formatTanggalIndonesia(item.tanggalDitemukan)}`}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => startHandoverForItem(item, readyClaim)}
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
                      Data Penerima &amp; Verifikasi Identitas KTM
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
                        NIM / Nomor Identitas Kampus *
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
                        <strong>Persetujuan Publikasi Foto Arsip (Opsional):</strong> Centang
                        hanya jika penerima menyetujui fotonya tampil terbuka pada halaman{' '}
                        <em>Barang Sudah Diambil</em>. Secara default foto disamarkan demi
                        privasi.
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

              {handoverStep === 3 && selectedHandoverItem && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Unggah Foto Dokumentasi Penerima Bersama Barang
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      Pilih metode <strong>Ambil Foto dengan Kamera</strong> secara langsung
                      atau <strong>Pilih Foto dari Perangkat</strong> (JPG/PNG, maksimal 2 MB).
                    </p>
                  </div>

                  <HandoverPhotoPicker value={fotoHandover} onChange={setFotoHandover} />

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

              {handoverStep === 4 && selectedHandoverItem && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Ringkasan Data Penyerahan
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
                        <strong>Sudah Diambil</strong>, klaim User diperbarui menjadi{' '}
                        <strong>Selesai</strong>, dan barang berpindah ke arsip.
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
                    Lokasi Pos (3 Pos Resmi)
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
        open={Boolean(confirmReceiveReportTarget)}
        title="Konfirmasi Terima Barang Fisik?"
        description={`Laporan ${confirmReceiveReportTarget?.reportCode ?? ''} ("${confirmReceiveReportTarget?.itemName ?? ''}") akan dikonfirmasi diterima di Pos ${myPosName}, dibuatkan data barang resmi pada tabel items, dan langsung tampil di katalog publik.`}
        confirmLabel="Ya, Terima & Masukkan Katalog"
        onConfirm={async () => {
          if (!confirmReceiveReportTarget) return;
          const target = confirmReceiveReportTarget;
          setConfirmReceiveReportTarget(null);
          const res = await confirmReceiveReport(target.id, reportNoteDraft.trim());
          if (res.ok) setReportNoteDraft('');
        }}
        onCancel={() => setConfirmReceiveReportTarget(null)}
      />

      <ConfirmDialog
        open={confirmHandoverOpen}
        title="Konfirmasi Penyerahan Barang?"
        description={`Barang "${selectedHandoverItem?.namaBarang ?? ''}" akan diserahkan kepada ${namaPenerima}, berstatus Sudah Diambil, klaim terkait otomatis Selesai, dan barang dipindahkan dari katalog tersedia ke halaman Barang Sudah Diambil.`}
        confirmLabel="Ya, Konfirmasi Penyerahan"
        onConfirm={executeConfirmHandover}
        onCancel={() => setConfirmHandoverOpen(false)}
      />

      <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} />
      <ArchiveDetailModal item={archiveItem} onClose={() => setArchiveItem(null)} />
    </div>
  );
};
