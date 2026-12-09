import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CompleteProfilePage: React.FC = () => {
  const { currentUser, pendingAction, items, completeUserProfile, logout } = useApp();
  const [nama, setNama] = useState(currentUser?.nama ?? '');
  const [nim, setNim] = useState(currentUser?.nim ?? '');
  const [noTelepon, setNoTelepon] = useState(currentUser?.noTelepon ?? '');
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const pendingItem = pendingAction
    ? items.find((i) => i.id === pendingAction.barangId)
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = completeUserProfile({ nama, nim, noTelepon });
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-violet-700 uppercase">
              Pelengkapan Profil Akun Google
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">
              Lengkapi Data Identitas User
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Akun Google Anda (<strong>{currentUser.email}</strong>) berhasil terhubung. Lengkapi
          data berikut sekali saja agar otomatis terisi saat Anda mengajukan klaim barang atau
          menghubungi Petugas Pos.
        </p>

        {pendingItem && (
          <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs text-violet-900">
            Setelah disimpan, Anda akan langsung diarahkan kembali ke barang:{' '}
            <strong>{pendingItem.namaBarang}</strong>.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama lengkap sesuai identitas kampus"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Nomor Identitas Kampus / NIM *
            </label>
            <input
              type="text"
              required
              value={nim}
              onChange={(e) => setNim(e.target.value)}
              placeholder="Contoh: 24.01.5200"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Nomor Telepon / WhatsApp Aktif (Privat) *
            </label>
            <input
              type="tel"
              required
              value={noTelepon}
              onChange={(e) => setNoTelepon(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
            <span>
              Nomor telepon dan email tidak ditampilkan pada halaman publik katalog barang
              (BR-07).
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Keluar
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              Simpan Profil &amp; Lanjutkan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
