import React, { useEffect, useState } from 'react';
import { CheckCircle2, HandHeart, Loader2, MapPin, UserCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ClaimFormModal: React.FC = () => {
  const {
    items,
    currentUser,
    activeClaimBarangId,
    setActiveClaimBarangId,
    submitClaim,
    setRoute,
    setUserDashboardTab,
    getLocationById,
    getCategoryName,
  } = useApp();

  const [ciriKhusus, setCiriKhusus] = useState('');
  const [identitasKampus, setIdentitasKampus] = useState(currentUser?.nim ?? '');
  const [kontakPengklaim, setKontakPengklaim] = useState(currentUser?.noTelepon ?? '');
  const [informasiTambahan, setInformasiTambahan] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activeClaimBarangId && currentUser) {
      setIdentitasKampus(currentUser.nim ?? '');
      setKontakPengklaim(currentUser.noTelepon ?? '');
    }
  }, [activeClaimBarangId, currentUser]);

  if (!activeClaimBarangId || !currentUser) return null;

  const item = items.find((i) => i.id === activeClaimBarangId);
  if (!item) return null;

  const location = getLocationById(item.titikPengambilanId);

  const handleClose = () => {
    setActiveClaimBarangId(null);
    setCiriKhusus('');
    setInformasiTambahan('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    window.setTimeout(() => {
      const res = submitClaim({
        barangId: item.id,
        ciriKhusus,
        identitasKampus,
        kontakPengklaim,
        informasiTambahan,
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? 'Gagal mengirim pengajuan klaim.');
        return;
      }
      setCiriKhusus('');
      setIdentitasKampus('');
      setKontakPengklaim('');
      setInformasiTambahan('');
      setUserDashboardTab('klaim');
      setRoute('user');
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <HandHeart className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-violet-700 uppercase">
                Formulir Klaim Barang • {item.kodeBarang}
              </p>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                Ajukan Klaim Kepemilikan
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup formulir klaim"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          {/* Barang yang Diklaim (Terhubung Otomatis) */}
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <img
              src={item.foto}
              alt={item.namaBarang}
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold text-violet-700 uppercase">
                {getCategoryName(item.kategoriId)}
              </span>
              <h3 className="truncate text-sm font-extrabold text-slate-900">
                {item.namaBarang}
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-violet-700" />
                Disimpan di <strong>{location.nama}</strong>
              </p>
            </div>
          </div>

          {/* Data User Otomatis dari Profil */}
          <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-900">
                <UserCheck className="h-4 w-4" />
                Data User (Terisi Otomatis dari Profil)
              </span>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  setUserDashboardTab('profil');
                  setRoute('user');
                }}
                className="text-xs font-bold text-violet-700 hover:underline"
              >
                Ubah di Profil
              </button>
            </div>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-white px-3 py-2">
                <p className="text-[11px] text-slate-500">Nama User</p>
                <p className="font-bold text-slate-900">{currentUser.nama}</p>
              </div>
              <div className="rounded-xl bg-white px-3 py-2">
                <p className="text-[11px] text-slate-500">Email Akun</p>
                <p className="truncate font-bold text-slate-900">{currentUser.email}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* NIM & No. Telepon Opsional */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800">
                NIM / Identitas Kampus (Opsional)
              </label>
              <input
                type="text"
                value={identitasKampus}
                onChange={(e) => setIdentitasKampus(e.target.value)}
                placeholder="Contoh: 24.01.5102"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800">
                Nomor Telepon (Opsional)
              </label>
              <input
                type="tel"
                value={kontakPengklaim}
                onChange={(e) => setKontakPengklaim(e.target.value)}
                placeholder="Contoh: 08xxxxxxxxxx"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Ciri Khusus */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800">
              Keterangan &amp; Ciri Khusus Kepemilikan Barang *
            </label>
            <textarea
              required
              rows={4}
              value={ciriKhusus}
              onChange={(e) => setCiriKhusus(e.target.value)}
              placeholder="Sebutkan ciri yang hanya diketahui pemilik asli (misal: isi dompet, stiker khusus, goresan tertentu, isi folder, atau perkiraan waktu tertinggal)..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          {/* Informasi Tambahan */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800">
              Informasi Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={informasiTambahan}
              onChange={(e) => setInformasiTambahan(e.target.value)}
              placeholder="Misal: Jadwal perkiraan bisa datang mengambil barang di pos"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim Klaim...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Kirim Pengajuan Klaim
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
