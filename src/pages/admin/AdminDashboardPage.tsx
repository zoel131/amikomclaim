import React, { useMemo, useState } from 'react';
import {
  Activity,
  Archive,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { AdminTab, useApp } from '../../context/AppContext';
import {
  Barang,
  LaporanPenemuan,
  LokasiId,
  Role,
  StatusBarang,
  StatusLaporanPenemuan,
  User,
} from '../../types';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
  formatWhatsAppUrl,
} from '../../utils/validators';
import { ReportStatusBadge, StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ItemDetailModal } from '../../components/common/ItemDetailModal';
import { ArchiveDetailModal } from '../../components/common/ArchiveDetailModal';
import { ChatPanel } from '../../components/chat/ChatPanel';

const PAGE_SIZE = 5;

export const AdminDashboardPage: React.FC = () => {
  const {
    items,
    categories,
    users,
    locations,
    claims,
    foundReports,
    logs,
    adminDashboardTab: tab,
    setAdminDashboardTab: setTab,
    pushToast,
    updateItemStatus,
    deleteItem,
    toggleArchivePrivacy,
    addCategory,
    updateCategory,
    deleteCategory,
    addOfficer,
    updateUserRoleAndLocation,
    toggleUserActive,
    resetUserPassword,
    updateLocationDetails,
    markReportRead,
    moderateFoundReport,
    getLocationById,
    getCategoryName,
    getUnreadChatCount,
    getUnreadAdminReportsCount,
  } = useApp();

  // State Pengawasan Laporan Penemuan
  const [repPosFilter, setRepPosFilter] = useState<'semua' | LokasiId>('semua');
  const [repStatusFilter, setRepStatusFilter] = useState<'semua' | StatusLaporanPenemuan>('semua');
  const [selectedAdminReportId, setSelectedAdminReportId] = useState<string | null>(null);
  const [adminReportNote, setAdminReportNote] = useState('');

  // Filter & Pagination: Data Barang
  const [itemQuery, setItemQuery] = useState('');
  const [itemStatus, setItemStatus] = useState<'semua' | StatusBarang>('semua');
  const [itemPos, setItemPos] = useState<'semua' | LokasiId>('semua');
  const [itemPage, setItemPage] = useState(1);

  // Filter & Pagination: Arsip
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archivePage, setArchivePage] = useState(1);

  // Filter & Pagination: Pengguna & Petugas
  const [userQuery, setUserQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'semua' | Role>('semua');
  const [userPage, setUserPage] = useState(1);

  // Filter & Pagination: Aktivitas
  const [logQuery, setLogQuery] = useState('');
  const [logPage, setLogPage] = useState(1);

  // Modals & Confirm Dialogs
  const [detailItem, setDetailItem] = useState<Barang | null>(null);
  const [archiveDetail, setArchiveDetail] = useState<Barang | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    variant: 'primary' | 'danger';
    action: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    variant: 'primary',
    action: () => {},
  });

  // Add Officer Modal
  const [officerModalOpen, setOfficerModalOpen] = useState(false);
  const [offNama, setOffNama] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offTelp, setOffTelp] = useState('');
  const [offPassword, setOffPassword] = useState('password123');
  const [offPos, setOffPos] = useState<LokasiId>('upt-lab');
  const [offError, setOffError] = useState('');

  // Category Form State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');

  // Location Edit State
  const [editingLocId, setEditingLocId] = useState<LokasiId | null>(null);
  const [locAlamat, setLocAlamat] = useState('');
  const [locJam, setLocJam] = useState('');
  const [locKet, setLocKet] = useState('');

  // Stats
  const totalBarang = items.length;
  const barangTersedia = items.filter((i) => i.status === 'Tersimpan').length;
  const barangDiambil = items.filter((i) => i.status === 'Sudah Diambil').length;
  const totalPetugas = users.filter((u) => u.peran === 'petugas').length;
  const totalKlaim = claims.length;
  const totalLaporan = foundReports.length;
  const unreadChatCount = getUnreadChatCount();
  const unreadAdminReportsCount = getUnreadAdminReportsCount();

  const filteredAdminReports = useMemo(() => {
    return foundReports
      .filter((r) => repPosFilter === 'semua' || r.destinationLocationId === repPosFilter)
      .filter((r) => repStatusFilter === 'semua' || r.status === repStatusFilter)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [foundReports, repPosFilter, repStatusFilter]);

  const activeAdminReport: LaporanPenemuan | null =
    filteredAdminReports.find((r) => r.id === selectedAdminReportId) ??
    filteredAdminReports[0] ??
    null;

  // Filtered Lists
  const filteredItems = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchQ =
        !q ||
        item.namaBarang.toLowerCase().includes(q) ||
        item.kodeBarang.toLowerCase().includes(q);
      const matchS = itemStatus === 'semua' || item.status === itemStatus;
      const matchP = itemPos === 'semua' || item.titikPengambilanId === itemPos;
      return matchQ && matchS && matchP;
    });
  }, [items, itemQuery, itemStatus, itemPos]);

  const filteredArchives = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return items.filter(
      (i) =>
        i.status === 'Sudah Diambil' &&
        i.penyerahan &&
        (!q ||
          i.namaBarang.toLowerCase().includes(q) ||
          i.kodeBarang.toLowerCase().includes(q) ||
          i.penyerahan.namaPenerima.toLowerCase().includes(q))
    );
  }, [items, archiveQuery]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchR = userRoleFilter === 'semua' || u.peran === userRoleFilter;
      const matchQ =
        !q ||
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.nim ?? '').toLowerCase().includes(q);
      return matchR && matchQ;
    });
  }, [users, userQuery, userRoleFilter]);

  const filteredLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    return logs.filter(
      (l) =>
        !q ||
        l.aksi.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q) ||
        l.aktorNama.toLowerCase().includes(q)
    );
  }, [logs, logQuery]);

  // Paginated slices
  const paginate = <T,>(arr: T[], page: number) => {
    const totalPages = Math.max(1, Math.ceil(arr.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const slice = arr.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    return { slice, totalPages, safePage };
  };

  const pagedItems = paginate(filteredItems, itemPage);
  const pagedArchives = paginate(filteredArchives, archivePage);
  const pagedUsers = paginate(filteredUsers, userPage);
  const pagedLogs = paginate(filteredLogs, logPage);

  const handleAddOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    setOffError('');
    const res = await addOfficer({
      nama: offNama,
      email: offEmail,
      noTelepon: offTelp,
      password: offPassword,
      titikPengambilanId: offPos,
    });
    if (!res.ok && res.error) {
      setOffError(res.error);
      return;
    }
    setOffNama('');
    setOffEmail('');
    setOffTelp('');
    setOffPassword('password123');
    setOfficerModalOpen(false);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addCategory(newCategoryName);
    if (!res.ok && res.error) {
      pushToast('error', 'Gagal Menambah Kategori', res.error);
      return;
    }
    setNewCategoryName('');
  };

  const openConfirm = (
    title: string,
    description: string,
    action: () => void,
    variant: 'primary' | 'danger' = 'primary'
  ) => {
    setConfirmState({ open: true, title, description, variant, action });
  };

  const PaginationBar = ({
    page,
    totalPages,
    totalCount,
    onChange,
  }: {
    page: number;
    totalPages: number;
    totalCount: number;
    onChange: (p: number) => void;
  }) => (
    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
      <span>
        Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> ({totalCount}{' '}
        data)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40 hover:bg-slate-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40 hover:bg-slate-50"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Admin */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div className="min-w-0 break-words">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-900">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administrator Sistem
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard Administrator AmikomClaim
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pusat kendali statistik, moderasi data barang, arsip penyerahan, Petugas Pos,
            pengguna, kategori, dan log aktivitas sistem.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOfficerModalOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800 md:self-auto"
        >
          <Plus className="h-4 w-4" />
          Tambah Petugas Pos
        </button>
      </div>

      {/* Layout Sidebar + Konten */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 lg:flex-col">
            {[
              {
                id: 'statistik' as AdminTab,
                label: 'Statistik Sistem',
                icon: <BarChart3 className="h-4 w-4" />,
              },
              {
                id: 'laporan' as AdminTab,
                label: `Laporan Penemuan (${totalLaporan})`,
                icon: <FilePlus2 className="h-4 w-4" />,
                badge: unreadAdminReportsCount,
              },
              {
                id: 'chat' as AdminTab,
                label: 'Chat Administrator',
                icon: <MessageSquare className="h-4 w-4" />,
                badge: unreadChatCount,
              },
              {
                id: 'barang' as AdminTab,
                label: `Data Barang (${totalBarang})`,
                icon: <Package className="h-4 w-4" />,
              },
              {
                id: 'arsip' as AdminTab,
                label: `Arsip Sudah Diambil (${barangDiambil})`,
                icon: <Archive className="h-4 w-4" />,
              },
              {
                id: 'pengguna' as AdminTab,
                label: `Petugas & Pengguna (${users.length})`,
                icon: <Users className="h-4 w-4" />,
              },
              {
                id: 'kategori' as AdminTab,
                label: `Kategori (${categories.length})`,
                icon: <Tag className="h-4 w-4" />,
              },
              {
                id: 'lokasi' as AdminTab,
                label: '3 Lokasi Pos Resmi',
                icon: <MapPin className="h-4 w-4" />,
              },
              {
                id: 'aktivitas' as AdminTab,
                label: 'Riwayat Aktivitas',
                icon: <Activity className="h-4 w-4" />,
              },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition lg:whitespace-normal ${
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
        </aside>

        <main className="min-w-0 space-y-6 lg:col-span-9">
          {/* TAB 1: STATISTIK */}
          {tab === 'statistik' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-xs font-bold text-slate-500 uppercase">
                    Total Barang Temuan
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">
                    {totalBarang}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl border border-violet-200 bg-violet-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold text-violet-800 uppercase">
                    Barang Tersedia
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-violet-900">
                    {barangTersedia}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold text-emerald-800 uppercase">
                    Barang Sudah Diambil
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-900">
                    {barangDiambil}
                  </p>
                </div>
                <div className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-2xs">
                  <p className="text-xs font-bold text-amber-900 uppercase">
                    Petugas Pos Aktif
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-amber-950">
                    {totalPetugas}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <p className="text-xs font-bold text-slate-500 uppercase">
                    Total Pengajuan Klaim
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-slate-900">
                    {totalKlaim}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('laporan')}
                  className="min-w-0 rounded-2xl border border-violet-200 bg-white p-5 text-left shadow-2xs transition hover:border-violet-400"
                >
                  <p className="text-xs font-bold text-violet-800 uppercase">
                    Laporan Penemuan Masuk
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-violet-900">
                    {totalLaporan}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {unreadAdminReportsCount} laporan belum ditinjau pusat
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('chat')}
                  className="min-w-0 rounded-2xl border border-rose-200 bg-rose-50/50 p-5 text-left shadow-2xs transition hover:border-rose-400"
                >
                  <p className="text-xs font-bold text-rose-800 uppercase">
                    Chat Belum Dibalas
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-rose-900">
                    {unreadChatCount}
                  </p>
                  <p className="mt-0.5 text-xs text-rose-700">
                    Klik untuk membuka Inbox Administrator
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                  <h2 className="break-words text-base font-extrabold leading-snug text-slate-900">
                    Distribusi Barang di 3 Lokasi Resmi
                  </h2>
                  <div className="mt-4 space-y-3">
                    {locations.map((loc) => {
                      const stored = items.filter(
                        (i) => i.titikPengambilanId === loc.id && i.status === 'Tersimpan'
                      ).length;
                      const taken = items.filter(
                        (i) =>
                          i.titikPengambilanId === loc.id && i.status === 'Sudah Diambil'
                      ).length;
                      return (
                        <div
                          key={loc.id}
                          className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                        >
                          <div className="flex flex-col gap-0.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                            <span className="min-w-0 break-words font-bold text-slate-900">
                              {loc.nama}
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-slate-600">
                              {stored} tersedia • {taken} diambil
                            </span>
                          </div>
                          <p className="mt-0.5 break-words text-xs text-slate-500">
                            {loc.jamOperasional}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                  <div className="flex items-start justify-between gap-3 sm:items-center">
                    <h2 className="min-w-0 flex-1 break-words text-base font-extrabold leading-snug text-slate-900">
                      Riwayat Aktivitas Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('aktivitas')}
                      className="shrink-0 whitespace-nowrap text-xs font-bold text-violet-700 hover:underline"
                    >
                      Lihat Semua
                    </button>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {logs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                      >
                        <div className="flex flex-col gap-0.5 font-bold text-slate-900 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                          <span className="min-w-0 break-words">{log.aksi}</span>
                          <span className="shrink-0 font-normal text-slate-400">
                            {formatTanggalWaktuIndonesia(log.waktu)}
                          </span>
                        </div>
                        <p className="mt-1 break-words leading-relaxed text-slate-600">
                          {log.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB: PENGAWASAN LAPORAN PENEMUAN (UC-13) */}
          {tab === 'laporan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Monitoring Laporan Penemuan (Seluruh Pos)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Administrator memantau laporan di seluruh Pos tanpa melakukan ACC fisik.
                    Konfirmasi penerimaan fisik tetap dilakukan oleh Petugas Pos tujuan.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={repPosFilter}
                    onChange={(e) => setRepPosFilter(e.target.value as 'semua' | LokasiId)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    <option value="semua">Semua Pos</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nama}
                      </option>
                    ))}
                  </select>
                  <select
                    value={repStatusFilter}
                    onChange={(e) =>
                      setRepStatusFilter(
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
              </div>

              {filteredAdminReports.length === 0 ? (
                <EmptyState
                  title="Tidak Ada Laporan Penemuan"
                  description="Belum ada laporan yang sesuai dengan filter Pos atau status saat ini."
                />
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="space-y-2.5 lg:col-span-5">
                    {filteredAdminReports.map((rep) => {
                      const active = activeAdminReport?.id === rep.id;
                      const pos = getLocationById(rep.destinationLocationId);
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setSelectedAdminReportId(rep.id);
                            setAdminReportNote(rep.adminNote ?? '');
                            if (!rep.readByAdmin) void markReportRead(rep.id);
                          }}
                          className={`w-full rounded-2xl border p-3.5 text-left transition ${
                            active
                              ? 'border-violet-600 bg-violet-50/70'
                              : 'border-slate-200 bg-white hover:border-violet-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-violet-800">
                              {rep.reportCode}
                            </span>
                            {!rep.readByAdmin && (
                              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {rep.itemName}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {rep.reporterName} • Tujuan: <strong>{pos.nama}</strong>
                          </p>
                          <div className="mt-2">
                            <ReportStatusBadge status={rep.status} />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-7">
                    {activeAdminReport && (
                      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-extrabold text-violet-700">
                                {activeAdminReport.reportCode}
                              </span>
                              <ReportStatusBadge status={activeAdminReport.status} />
                            </div>
                            <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                              {activeAdminReport.itemName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Pos Tujuan:{' '}
                              <strong>
                                {getLocationById(activeAdminReport.destinationLocationId).nama}
                              </strong>{' '}
                              • {formatTanggalWaktuIndonesia(activeAdminReport.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <img
                            src={activeAdminReport.photoUrl}
                            alt={activeAdminReport.itemName}
                            className="h-40 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
                          />
                          <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-xs">
                            <p className="font-extrabold text-slate-900">
                              {activeAdminReport.reporterName}
                            </p>
                            {activeAdminReport.reporterNim && (
                              <p>NIM: {activeAdminReport.reporterNim}</p>
                            )}
                            {(() => {
                              const phone = activeAdminReport.reporterPhone?.trim() ?? '';
                              const waUrl = formatWhatsAppUrl(phone);
                              return (
                                <div className="flex flex-wrap items-center gap-2">
                                  <p>Kontak / WhatsApp: {phone || '-'}</p>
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
                              );
                            })()}
                            {activeAdminReport.reporterEmail && (
                              <p>Email: {activeAdminReport.reporterEmail}</p>
                            )}
                            <p className="pt-1 text-slate-500">
                              Ditemukan {formatTanggalIndonesia(activeAdminReport.foundDate)} di{' '}
                              {activeAdminReport.foundLocation}
                            </p>
                          </div>
                        </div>

                        <div className="text-xs">
                          <p className="font-bold text-slate-700 uppercase">Deskripsi</p>
                          <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">
                            {activeAdminReport.description}
                          </p>
                        </div>

                        <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50/50 p-4 text-xs">
                          <label className="block font-bold text-slate-800">
                            Catatan Pengawasan / Tindak Lanjut Pusat
                          </label>
                          <textarea
                            rows={2}
                            value={adminReportNote}
                            onChange={(e) => setAdminReportNote(e.target.value)}
                            placeholder="Tambahkan catatan monitoring untuk laporan ini..."
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-violet-600 focus:outline-none"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void moderateFoundReport(activeAdminReport.id, {
                                  adminNote: adminReportNote.trim(),
                                })
                              }
                              className="rounded-xl bg-violet-700 px-3.5 py-2 font-bold text-white hover:bg-violet-800"
                            >
                              Simpan Catatan
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void moderateFoundReport(activeAdminReport.id, {
                                  status: 'Perlu Perbaikan',
                                  adminNote:
                                    adminReportNote.trim() ||
                                    'Ditandai perlu perbaikan oleh Administrator.',
                                })
                              }
                              className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 font-bold text-sky-900 hover:bg-sky-100"
                            >
                              Tandai Perlu Perbaikan
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: CHAT ADMINISTRATOR (UC-14) */}
          {tab === 'chat' && <ChatPanel mode="admin" />}

          {/* TAB 2: DATA BARANG (MODERASI) */}
          {tab === 'barang' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-lg font-extrabold text-slate-900">
                Pengelolaan &amp; Moderasi Data Barang
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Pantau seluruh barang temuan, sembunyikan data tidak wajar, atau hapus entri.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={itemQuery}
                    onChange={(e) => {
                      setItemQuery(e.target.value);
                      setItemPage(1);
                    }}
                    placeholder="Cari nama/kode barang..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={itemPos}
                  onChange={(e) => {
                    setItemPos(e.target.value as 'semua' | LokasiId);
                    setItemPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="semua">Semua Lokasi (3 Pos)</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nama}
                    </option>
                  ))}
                </select>
                <select
                  value={itemStatus}
                  onChange={(e) => {
                    setItemStatus(e.target.value as 'semua' | StatusBarang);
                    setItemPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="semua">Semua Status</option>
                  <option value="Tersimpan">Tersimpan</option>
                  <option value="Sudah Diambil">Sudah Diambil</option>
                  <option value="Disembunyikan">Disembunyikan</option>
                </select>
              </div>

              {pagedItems.slice.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Tidak Ada Barang"
                    description="Tidak ada barang yang sesuai dengan kriteria pencarian."
                  />
                </div>
              ) : (
                <>
                  <p className="mt-4 text-[11px] font-medium text-slate-500 sm:hidden">
                    Geser tabel ke samping untuk melihat semua kolom →
                  </p>
                  <div className="mobile-table-scroll mt-1.5 w-full overflow-x-auto sm:mt-4">
                    <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                          <th className="px-3 py-3">Barang</th>
                          <th className="px-3 py-3">Kategori</th>
                          <th className="px-3 py-3">Lokasi Pos</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-3 py-3 text-right">Moderasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedItems.slice.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.foto}
                                  alt={item.namaBarang}
                                  className="h-10 w-10 rounded-lg object-cover"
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
                            <td className="px-3 py-3 text-xs">
                              {getCategoryName(item.kategoriId)}
                            </td>
                            <td className="px-3 py-3 text-xs font-semibold">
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
                                      ? setArchiveDetail(item)
                                      : setDetailItem(item)
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                  title="Detail"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                {item.status !== 'Sudah Diambil' && (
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
                                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    {item.status === 'Tersimpan'
                                      ? 'Sembunyikan'
                                      : 'Tampilkan'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    openConfirm(
                                      'Hapus Data Barang?',
                                      `Data "${item.namaBarang}" (${item.kodeBarang}) akan dihapus permanen dari sistem.`,
                                      () => deleteItem(item.id),
                                      'danger'
                                    )
                                  }
                                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                  title="Hapus data"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    page={pagedItems.safePage}
                    totalPages={pagedItems.totalPages}
                    totalCount={filteredItems.length}
                    onChange={setItemPage}
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 3: ARSIP BARANG SUDAH DIAMBIL */}
          {tab === 'arsip' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Pengelolaan Arsip Barang Sudah Diambil
                  </h2>
                  <p className="text-xs text-slate-600">
                    Kelola dokumentasi serah terima dan pengaturan privasi publikasi foto
                    penerima.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={archiveQuery}
                    onChange={(e) => {
                      setArchiveQuery(e.target.value);
                      setArchivePage(1);
                    }}
                    placeholder="Cari barang atau penerima..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {pagedArchives.slice.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Belum Ada Arsip Penyerahan"
                    description="Arsip penyerahan akan tampil otomatis saat Petugas Pos menyelesaikan proses penyerahan barang."
                  />
                </div>
              ) : (
                <>
                  <p className="mt-4 text-[11px] font-medium text-slate-500 sm:hidden">
                    Geser tabel ke samping untuk melihat semua kolom →
                  </p>
                  <div className="mobile-table-scroll mt-1.5 w-full overflow-x-auto sm:mt-4">
                    <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                          <th className="px-3 py-3">Dokumentasi &amp; Barang</th>
                          <th className="px-3 py-3">Penerima</th>
                          <th className="px-3 py-3">Waktu Penyerahan</th>
                          <th className="px-3 py-3">Privasi Foto Publik</th>
                          <th className="px-3 py-3 text-right">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedArchives.slice.map((item) => {
                          const p = item.penyerahan!;
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={p.fotoDokumentasi}
                                    alt={item.namaBarang}
                                    className="h-11 w-14 rounded-lg object-cover"
                                  />
                                  <div>
                                    <p className="font-bold text-slate-900">
                                      {item.namaBarang}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      {getLocationById(item.titikPengambilanId).nama}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-xs">
                                <p className="font-bold text-slate-900">{p.namaPenerima}</p>
                                <p className="text-slate-500">{p.nimAtauIdentitas}</p>
                              </td>
                              <td className="px-3 py-3 text-xs text-slate-700">
                                {formatTanggalWaktuIndonesia(p.tanggalSerahTerima)}
                              </td>
                              <td className="px-3 py-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleArchivePrivacy(item.id, !p.izinPublikasiFoto)
                                  }
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                                    p.izinPublikasiFoto
                                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                                      : 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20'
                                  }`}
                                >
                                  {p.izinPublikasiFoto ? (
                                    <>
                                      <Eye className="h-3.5 w-3.5" />
                                      Terbuka (Disetujui)
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="h-3.5 w-3.5" />
                                      Disamarkan (Privat)
                                    </>
                                  )}
                                </button>
                              </td>
                              <td className="px-3 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setArchiveDetail(item)}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                                >
                                  Lihat Detail
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    page={pagedArchives.safePage}
                    totalPages={pagedArchives.totalPages}
                    totalCount={filteredArchives.length}
                    onChange={setArchivePage}
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 4: DATA PETUGAS POS & PENGGUNA */}
          {tab === 'pengguna' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Data Petugas Pos &amp; Pengguna Sistem
                  </h2>
                  <p className="text-xs text-slate-600">
                    Tambah akun Petugas Pos, atur penempatan pada 3 lokasi resmi, ubah peran,
                    nonaktifkan akun, atau reset kata sandi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOfficerModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Petugas Pos
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => {
                      setUserQuery(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Cari nama, email, atau NIM..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value as 'semua' | Role);
                    setUserPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <option value="semua">Semua Peran</option>
                  <option value="petugas">Petugas Pos</option>
                  <option value="mahasiswa">User</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              <p className="mt-4 text-[11px] font-medium text-slate-500 sm:hidden">
                Geser tabel ke samping untuk melihat semua kolom →
              </p>
              <div className="mobile-table-scroll mt-1.5 w-full overflow-x-auto sm:mt-4">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                      <th className="px-3 py-3">Pengguna</th>
                      <th className="px-3 py-3">Peran</th>
                      <th className="px-3 py-3">Penempatan Pos</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedUsers.slice.map((u: User) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3">
                          <p className="font-bold text-slate-900">{u.nama}</p>
                          <p className="text-xs text-slate-500">
                            {u.email} {u.nim ? `• NIM ${u.nim}` : ''}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={u.peran}
                            onChange={(e) =>
                              updateUserRoleAndLocation(
                                u.id,
                                e.target.value as Role,
                                u.titikPengambilanId
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold capitalize"
                          >
                            <option value="mahasiswa">User</option>
                            <option value="petugas">Petugas Pos</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-3 py-3 text-xs">
                          {u.peran === 'petugas' ? (
                            <select
                              value={u.titikPengambilanId ?? 'upt-lab'}
                              onChange={(e) =>
                                updateUserRoleAndLocation(
                                  u.id,
                                  'petugas',
                                  e.target.value as LokasiId
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-violet-800"
                            >
                              {locations.map((loc) => (
                                <option key={loc.id} value={loc.id}>
                                  {loc.nama}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              u.aktif
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {u.aktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openConfirm(
                                  u.aktif ? 'Nonaktifkan Akun?' : 'Aktifkan Akun?',
                                  `Status akun ${u.nama} akan diubah menjadi ${
                                    u.aktif ? 'Nonaktif' : 'Aktif'
                                  }.`,
                                  () => toggleUserActive(u.id),
                                  u.aktif ? 'danger' : 'primary'
                                )
                              }
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openConfirm(
                                  'Reset Kata Sandi?',
                                  `Kata sandi untuk ${u.nama} akan direset ke kata sandi standar demonstrasi (password123).`,
                                  () => resetUserPassword(u.id)
                                )
                              }
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              title="Reset kata sandi"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={pagedUsers.safePage}
                totalPages={pagedUsers.totalPages}
                totalCount={filteredUsers.length}
                onChange={setUserPage}
              />
            </div>
          )}

          {/* TAB 5: KATEGORI BARANG */}
          {tab === 'kategori' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-lg font-extrabold text-slate-900">
                Pengelolaan Kategori Barang
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Kelola daftar kategori yang digunakan saat Petugas Pos mendata barang dan saat
                mahasiswa memfilter katalog.
              </p>

              <form onSubmit={handleAddCategory} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-sm font-bold text-white hover:bg-violet-800"
                >
                  <Plus className="h-4 w-4" />
                  Tambah
                </button>
              </form>

              <div className="mt-5 divide-y divide-slate-100">
                {categories.map((cat) => {
                  const usedCount = items.filter((i) => i.kategoriId === cat.id).length;
                  const isEditing = editingCategoryId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-2">
                          <input
                            type="text"
                            value={editingCategoryName}
                            onChange={(e) => setEditingCategoryName(e.target.value)}
                            className="flex-1 rounded-lg border border-violet-300 px-3 py-1.5 text-sm focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await updateCategory(cat.id, editingCategoryName);
                              if (!res.ok && res.error) {
                                pushToast('error', 'Gagal', res.error);
                              } else {
                                setEditingCategoryId(null);
                              }
                            }}
                            className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategoryId(null)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{cat.nama}</p>
                            <p className="text-xs text-slate-500">
                              Digunakan oleh {usedCount} barang
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryId(cat.id);
                                setEditingCategoryName(cat.nama);
                              }}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              title="Ubah nama kategori"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await deleteCategory(cat.id);
                                if (!res.ok && res.error) {
                                  pushToast('error', 'Tidak Dapat Dihapus', res.error);
                                }
                              }}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Hapus kategori"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: TIGA LOKASI POS RESMI */}
          {tab === 'lokasi' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Tiga Lokasi Pengumpulan Barang Resmi
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Sesuai ketentuan sistem, AmikomClaim memiliki{' '}
                    <strong>tepat tiga lokasi pengumpulan</strong>: Pos Satpam, Ruang
                    Pengajaran, dan UPT Lab.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-900">
                  <Lock className="h-3.5 w-3.5" />
                  Terkunci 3 Lokasi
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {locations.map((loc) => {
                  const isEditing = editingLocId === loc.id;
                  return (
                    <div
                      key={loc.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-slate-900">
                          {loc.nama}
                        </h3>
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLocId(loc.id);
                              setLocAlamat(loc.lokasi);
                              setLocJam(loc.jamOperasional);
                              setLocKet(loc.keterangan);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Ubah Info
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-3 space-y-2.5">
                          <input
                            type="text"
                            value={locAlamat}
                            onChange={(e) => setLocAlamat(e.target.value)}
                            placeholder="Lokasi gedung/lantai"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={locJam}
                            onChange={(e) => setLocJam(e.target.value)}
                            placeholder="Jam operasional"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <textarea
                            rows={2}
                            value={locKet}
                            onChange={(e) => setLocKet(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingLocId(null)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateLocationDetails(loc.id, {
                                  lokasi: locAlamat,
                                  jamOperasional: locJam,
                                  keterangan: locKet,
                                });
                                setEditingLocId(null);
                              }}
                              className="rounded-lg bg-violet-700 px-3 py-1 text-xs font-bold text-white"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 space-y-1 text-xs text-slate-600">
                          <p className="font-semibold text-slate-800">{loc.lokasi}</p>
                          <p className="text-violet-800">Jam: {loc.jamOperasional}</p>
                          <p>{loc.keterangan}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 7: RIWAYAT AKTIVITAS */}
          {tab === 'aktivitas' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Riwayat Aktivitas &amp; Audit Sistem
                  </h2>
                  <p className="text-xs text-slate-600">
                    Mencatat seluruh pendataan barang, penyerahan otomatis, moderasi, dan
                    pengelolaan akun.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={logQuery}
                    onChange={(e) => {
                      setLogQuery(e.target.value);
                      setLogPage(1);
                    }}
                    placeholder="Cari aktivitas atau aktor..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm"
                  />
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {pagedLogs.slice.map((log) => (
                  <div
                    key={log.id}
                    className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                      <span className="min-w-0 break-words font-extrabold text-slate-900">
                        {log.aksi}
                      </span>
                      <span className="shrink-0 text-slate-500">
                        {formatTanggalWaktuIndonesia(log.waktu)}
                      </span>
                    </div>
                    <p className="mt-1 break-words leading-relaxed text-slate-700">
                      {log.detail}
                    </p>
                    <p className="mt-1 break-words text-[11px] font-semibold text-violet-700">
                      Oleh: {log.aktorNama} ({log.aktorPeran})
                    </p>
                  </div>
                ))}
              </div>
              <PaginationBar
                page={pagedLogs.safePage}
                totalPages={pagedLogs.totalPages}
                totalCount={filteredLogs.length}
                onChange={setLogPage}
              />
            </div>
          )}
        </main>
      </div>

      {/* Modal Tambah Petugas Pos */}
      {officerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleAddOfficer}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCog className="h-5 w-5 text-violet-700" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Tambah Akun Petugas Pos
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOfficerModalOpen(false)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 sm:h-auto sm:w-auto sm:p-1"
                aria-label="Tutup modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {offError && (
              <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {offError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Petugas *
                </label>
                <input
                  type="text"
                  required
                  value={offNama}
                  onChange={(e) => setOffNama(e.target.value)}
                  placeholder="Nama lengkap petugas"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email Dinas *
                </label>
                <input
                  type="email"
                  required
                  value={offEmail}
                  onChange={(e) => setOffEmail(e.target.value)}
                  placeholder="petugas@amikom.ac.id"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor Telepon *
                </label>
                <input
                  type="tel"
                  required
                  value={offTelp}
                  onChange={(e) => setOffTelp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Penempatan Pos (3 Lokasi Resmi) *
                </label>
                <select
                  value={offPos}
                  onChange={(e) => setOffPos(e.target.value as LokasiId)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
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
                  Kata Sandi Awal *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={offPassword}
                  onChange={(e) => setOffPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setOfficerModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800"
              >
                Simpan Akun Petugas
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        variant={confirmState.variant}
        onConfirm={() => {
          confirmState.action();
          setConfirmState((s) => ({ ...s, open: false }));
        }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} />
      <ArchiveDetailModal
        item={archiveDetail}
        onClose={() => setArchiveDetail(null)}
      />
    </div>
  );
};
