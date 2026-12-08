import React, { useState } from 'react';
import {
  Archive,
  ClipboardCheck,
  Home,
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
import { PageRoute, Role } from '../../types';
import { ConfirmDialog } from './ConfirmDialog';

export const Navbar: React.FC = () => {
  const { currentUser, route, setRoute, switchDemoRole, logout, resetDemoData } =
    useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const navItems: { id: PageRoute; label: string; icon: React.ReactNode }[] = [
    { id: 'beranda', label: 'Beranda', icon: <Home className="h-4 w-4" /> },
    {
      id: 'katalog',
      label: 'Daftar Barang Temuan',
      icon: <PackageSearch className="h-4 w-4" />,
    },
    {
      id: 'sudah-diambil',
      label: 'Barang Sudah Diambil',
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  if (currentUser?.peran === 'petugas') {
    navItems.push({
      id: 'petugas',
      label: 'Dashboard Petugas Pos',
      icon: <ClipboardCheck className="h-4 w-4" />,
    });
  }

  if (currentUser?.peran === 'admin') {
    navItems.push({
      id: 'admin',
      label: 'Dashboard Admin',
      icon: <ShieldCheck className="h-4 w-4" />,
    });
  }

  const handleNavigate = (target: PageRoute) => {
    setRoute(target);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const roleButtonClass = (role: Role) => {
    const active = currentUser?.peran === role;
    return `rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
      active
        ? 'bg-amber-400 text-slate-950 shadow-xs'
        : 'bg-white/15 text-white hover:bg-white/25'
    }`;
  };

  return (
    <>
      {/* Bilah Mode Demonstrasi Transparan */}
      <div className="bg-amikom-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="font-medium text-violet-100">
              Mode Demonstrasi — Data contoh untuk pengujian prototipe AmikomClaim
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 hidden text-violet-200 sm:inline">Ganti Peran Cepat:</span>
            <button
              type="button"
              onClick={() => switchDemoRole('mahasiswa')}
              className={roleButtonClass('mahasiswa')}
            >
              Mahasiswa
            </button>
            <button
              type="button"
              onClick={() => switchDemoRole('petugas')}
              className={roleButtonClass('petugas')}
            >
              Petugas Pos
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
              className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 text-xs font-medium text-violet-100 transition hover:bg-white/15"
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
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavigate('beranda')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-800 to-purple-600 text-white shadow-sm">
              <PackageSearch className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  Amikom<span className="text-violet-700">Claim</span>
                </span>
              </div>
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
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Status Pengguna & Tombol Masuk/Keluar */}
          <div className="hidden items-center gap-3 lg:flex">
            {currentUser ? (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <UserCheck className="h-4 w-4 text-violet-700" />
                  <div className="text-left">
                    <p className="max-w-[160px] truncate text-xs font-bold text-slate-900">
                      {currentUser.nama}
                    </p>
                    <p className="text-[11px] font-medium capitalize text-slate-500">
                      {currentUser.peran === 'petugas'
                        ? 'Petugas Pos'
                        : currentUser.peran === 'admin'
                          ? 'Administrator'
                          : 'Mahasiswa'}
                    </p>
                  </div>
                </div>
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

          {/* Toggle Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Buka menu navigasi"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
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
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                      active
                        ? 'bg-violet-50 text-violet-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              {currentUser ? (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{currentUser.nama}</p>
                    <p className="text-xs capitalize text-slate-500">
                      Peran: {currentUser.peran}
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
                  Masuk / Daftar Mahasiswa
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Data Demonstrasi?"
        description="Seluruh perubahan data barang, arsip penyerahan, akun tambahan, dan riwayat aktivitas di browser akan dikembalikan ke data contoh awal."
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
