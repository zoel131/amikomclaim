import React, { useState } from 'react';
import {
  Archive,
  Bell,
  ClipboardCheck,
  FilePlus2,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PackageSearch,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LokasiId, PageRoute, Role } from '../../types';
import { formatTanggalWaktuIndonesia } from '../../utils/validators';
import { ConfirmDialog } from './ConfirmDialog';

interface NavbarProps {
  onSelectOfficerClaim?: (klaimId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onSelectOfficerClaim }) => {
  const {
    currentUser,
    route,
    claims,
    items,
    foundReports,
    conversations,
    setRoute,
    setOfficerDashboardTab,
    setAdminDashboardTab,
    switchDemoRole,
    logout,
    resetDemoData,
    getUnreadOfficerClaimsCount,
    getUnreadOfficerReportsCount,
    getUnreadAdminReportsCount,
    getUnreadChatCount,
    markClaimReadByOfficer,
    markReportRead,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadChatCount = getUnreadChatCount();
  const unreadOfficerClaimsCount =
    currentUser?.peran === 'petugas' ? getUnreadOfficerClaimsCount() : 0;
  const unreadOfficerReportsCount =
    currentUser?.peran === 'petugas' ? getUnreadOfficerReportsCount() : 0;
  const unreadAdminReportsCount =
    currentUser?.peran === 'admin' ? getUnreadAdminReportsCount() : 0;
  const totalOfficerNotifs = unreadOfficerClaimsCount + unreadOfficerReportsCount;
  const totalAdminNotifs = unreadChatCount + unreadAdminReportsCount;

  const officerPosReports =
    currentUser?.peran === 'petugas'
      ? foundReports
          .filter(
            (r) =>
              !currentUser.titikPengambilanId ||
              r.destinationLocationId === currentUser.titikPengambilanId
          )
          .slice(0, 4)
      : [];

  const officerPosClaims =
    currentUser?.peran === 'petugas'
      ? claims
          .filter((c) => {
            const item = items.find((i) => i.id === c.barangId);
            return (
              item &&
              (!currentUser.titikPengambilanId ||
                item.titikPengambilanId === currentUser.titikPengambilanId)
            );
          })
          .slice(0, 4)
      : [];

  const navItems: { id: PageRoute; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'beranda', label: 'Beranda', icon: <Home className="h-4 w-4" /> },
    {
      id: 'katalog',
      label: 'Katalog Barang',
      icon: <PackageSearch className="h-4 w-4" />,
    },
    {
      id: 'sudah-diambil',
      label: 'Barang Sudah Diambil',
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  if (!currentUser || currentUser.peran === 'mahasiswa') {
    navItems.splice(2, 0, {
      id: 'lapor-penemuan',
      label: 'Laporkan Penemuan',
      icon: <FilePlus2 className="h-4 w-4" />,
    });
  }

  if (currentUser?.peran === 'mahasiswa') {
    navItems.push({
      id: 'user',
      label: 'Dashboard User',
      icon: <LayoutDashboard className="h-4 w-4" />,
      badge: unreadChatCount,
    });
  }

  if (currentUser?.peran === 'petugas') {
    navItems.push({
      id: 'petugas',
      label: 'Dashboard Petugas Pos',
      icon: <ClipboardCheck className="h-4 w-4" />,
      badge: totalOfficerNotifs,
    });
  }

  if (currentUser?.peran === 'admin') {
    navItems.push({
      id: 'admin',
      label: 'Dashboard Admin',
      icon: <ShieldCheck className="h-4 w-4" />,
      badge: totalAdminNotifs,
    });
  }

  const handleNavigate = (target: PageRoute) => {
    setRoute(target);
    setMobileOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const roleButtonClass = (role: Role | 'guest', lokasiId?: LokasiId) => {
    const active =
      role === 'guest'
        ? !currentUser
        : currentUser?.peran === role &&
          (!lokasiId || currentUser.titikPengambilanId === lokasiId);
    return `shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-2.5 sm:py-1 ${
      active
        ? 'bg-amber-400 text-slate-950 shadow-xs'
        : 'bg-white/15 text-white hover:bg-white/25'
    }`;
  };

  const handleOpenNotifClaim = (klaimId: string) => {
    markClaimReadByOfficer(klaimId);
    setNotifOpen(false);
    setRoute('petugas');
    onSelectOfficerClaim?.(klaimId);
  };

  return (
    <>
      {/* Bilah Mode Demonstrasi */}
      <div className="bg-amikom-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="font-medium text-violet-100">
              Mode Demonstrasi — Katalog terbuka publik, ganti peran untuk uji alur sistem
            </span>
          </div>

          <div className="flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="mr-1 hidden text-violet-200 sm:inline">Mode Uji:</span>
            <button
              type="button"
              onClick={() => switchDemoRole('guest')}
              className={roleButtonClass('guest')}
            >
              Tamu (Publik)
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('mahasiswa')}
              className={roleButtonClass('mahasiswa')}
            >
              User
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('petugas', 'pos-satpam')}
              className={roleButtonClass('petugas', 'pos-satpam')}
            >
              Petugas (Pos Satpam)
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('petugas', 'ruang-pengajaran')}
              className={roleButtonClass('petugas', 'ruang-pengajaran')}
            >
              Petugas (Pengajaran)
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('petugas', 'upt-lab')}
              className={roleButtonClass('petugas', 'upt-lab')}
            >
              Petugas (UPT Lab)
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('admin')}
              className={roleButtonClass('admin')}
            >
              Administrator
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="ml-1 inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-violet-100 transition hover:bg-white/15 sm:px-2.5 sm:py-1"
              title="Kembalikan seluruh data ke kondisi awal demo"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Data
            </button>
          </div>
        </div>
      </div>

      {/* Navbar Utama */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavigate('beranda')}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-800 to-purple-600 text-white shadow-sm">
              <PackageSearch className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Amikom<span className="text-violet-700">Claim</span>
              </span>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Universitas Amikom Yogyakarta
              </p>
            </div>
          </button>

          {/* Navigasi Desktop */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition xl:text-sm ${
                    active
                      ? 'bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-700/15'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-extrabold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Status Akun + Notifikasi Petugas/Admin + Login */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {(currentUser?.peran === 'petugas' || currentUser?.peran === 'admin') && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-violet-50 hover:text-violet-800"
                  aria-label="Notifikasi sistem"
                >
                  <Bell className="h-5 w-5" />
                  {(currentUser.peran === 'petugas'
                    ? totalOfficerNotifs
                    : totalAdminNotifs) > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                      {currentUser.peran === 'petugas'
                        ? totalOfficerNotifs
                        : totalAdminNotifs}
                    </span>
                  )}
                </button>

                {notifOpen && currentUser.peran === 'petugas' && (
                  <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        Notifikasi Pos Anda
                      </span>
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                        {totalOfficerNotifs} perhatian
                      </span>
                    </div>
                    <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">
                      {officerPosReports.length > 0 && (
                        <div>
                          <p className="mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                            Laporan Penemuan Masuk
                          </p>
                          <div className="space-y-1.5">
                            {officerPosReports.map((rep) => (
                              <button
                                key={rep.id}
                                type="button"
                                onClick={() => {
                                  void markReportRead(rep.id);
                                  setNotifOpen(false);
                                  setOfficerDashboardTab('verifikasi-penerimaan');
                                  setRoute('petugas');
                                }}
                                className={`w-full rounded-xl border p-2 text-left transition ${
                                  rep.readByOfficer
                                    ? 'border-slate-100 bg-white hover:bg-slate-50'
                                    : 'border-violet-200 bg-violet-50/70 hover:bg-violet-50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-extrabold text-violet-800">
                                    {rep.reportCode}
                                  </span>
                                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                    {rep.status}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
                                  {rep.itemName}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                          Klaim Barang Masuk
                        </p>
                        {officerPosClaims.length === 0 ? (
                          <p className="py-2 text-center text-xs text-slate-500">
                            Belum ada pengajuan klaim di pos ini.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {officerPosClaims.map((klm) => {
                              const barang = items.find((i) => i.id === klm.barangId);
                              return (
                                <button
                                  key={klm.id}
                                  type="button"
                                  onClick={() => handleOpenNotifClaim(klm.id)}
                                  className={`w-full rounded-xl border p-2 text-left transition ${
                                    klm.dibacaPetugas
                                      ? 'border-slate-100 bg-white hover:bg-slate-50'
                                      : 'border-amber-200 bg-amber-50/70 hover:bg-amber-50'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold text-violet-800">
                                      {klm.kodeKlaim}
                                    </span>
                                    {!klm.dibacaPetugas && (
                                      <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        Baru
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
                                    {barang?.namaBarang ?? 'Barang Temuan'}
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    {formatTanggalWaktuIndonesia(klm.dibuatPada)}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {notifOpen && currentUser.peran === 'admin' && (
                  <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        Notifikasi Administrator
                      </span>
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                        {totalAdminNotifs} baru
                      </span>
                    </div>
                    <div className="mt-2 space-y-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setAdminDashboardTab('chat');
                          setRoute('admin');
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-violet-300"
                      >
                        <span className="font-bold text-slate-900">
                          Pesan Chat Belum Dibaca
                        </span>
                        <span className="rounded-full bg-violet-700 px-2 py-0.5 text-[11px] font-extrabold text-white">
                          {unreadChatCount}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setAdminDashboardTab('laporan');
                          setRoute('admin');
                        }}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-violet-300"
                      >
                        <span className="font-bold text-slate-900">
                          Laporan Penemuan Baru
                        </span>
                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-extrabold text-slate-950">
                          {unreadAdminReportsCount}
                        </span>
                      </button>
                      <div className="max-h-40 space-y-1 overflow-y-auto pt-1">
                        {conversations
                          .filter((c) => c.belumDibacaPetugas > 0)
                          .slice(0, 3)
                          .map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                setAdminDashboardTab('chat');
                                setRoute('admin');
                              }}
                              className="w-full rounded-lg border border-violet-100 bg-violet-50/70 px-2.5 py-1.5 text-left text-[11px]"
                            >
                              <p className="font-bold text-violet-900">{c.userNama}</p>
                              <p className="truncate text-slate-600">{c.topik}</p>
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleNavigate(
                      currentUser.peran === 'petugas'
                        ? 'petugas'
                        : currentUser.peran === 'admin'
                          ? 'admin'
                          : 'user'
                    )
                  }
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left transition hover:border-violet-300"
                >
                  <UserCheck className="h-4 w-4 text-violet-700" />
                  <div>
                    <p className="max-w-[140px] truncate text-xs font-bold text-slate-900">
                      {currentUser.nama}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      {currentUser.peran === 'petugas'
                        ? 'Petugas Pos'
                        : currentUser.peran === 'admin'
                          ? 'Administrator'
                          : 'User'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('auth')}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-violet-800"
              >
                <LogIn className="h-4 w-4" />
                Masuk / Daftar
              </button>
            )}
          </div>

          {/* Toggle Menu Mobile + Lonceng Mobile Petugas */}
          <div className="flex items-center gap-2 lg:hidden">
            {currentUser?.peran === 'petugas' && (
              <button
                type="button"
                onClick={() => handleNavigate('petugas')}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 sm:h-9 sm:w-9"
                aria-label="Buka notifikasi pos"
              >
                <Bell className="h-4 w-4" />
                {totalOfficerNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {totalOfficerNotifs}
                  </span>
                )}
              </button>
            )}
            {currentUser?.peran === 'admin' && (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 sm:h-9 sm:w-9"
                aria-label="Buka notifikasi admin"
              >
                <Bell className="h-4 w-4" />
                {totalAdminNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {totalAdminNotifs}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 sm:h-auto sm:w-auto"
              aria-label="Buka menu navigasi"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Drawer Navigasi Mobile */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                      active
                        ? 'bg-violet-50 text-violet-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              {currentUser ? (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{currentUser.nama}</p>
                    <p className="text-xs text-slate-500">
                      Peran:{' '}
                      {currentUser.peran === 'mahasiswa'
                        ? 'User'
                        : currentUser.peran === 'petugas'
                          ? 'Petugas Pos'
                          : 'Administrator'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNavigate('auth')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  Masuk / Daftar User
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Data Demonstrasi?"
        description="Seluruh perubahan data barang, pengajuan klaim, chat, arsip penyerahan, dan akun tambahan akan dikembalikan ke kondisi awal demo (tampilan publik)."
        confirmLabel="Ya, Reset Data Demo"
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
};
