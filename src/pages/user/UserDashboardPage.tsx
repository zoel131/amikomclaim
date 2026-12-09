import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  IdCard,
  MapPin,
  MessageSquare,
  PackageSearch,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatTanggalWaktuIndonesia } from '../../utils/validators';
import { ClaimStatusBadge, StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ChatPanel } from '../../components/chat/ChatPanel';

export const UserDashboardPage: React.FC = () => {
  const {
    currentUser,
    claims,
    items,
    userDashboardTab,
    setUserDashboardTab,
    navigateToCatalog,
    startChatFlow,
    updateUserProfile,
    getLocationById,
    getUnreadChatCount,
  } = useApp();

  const [nama, setNama] = useState(currentUser?.nama ?? '');
  const [nim, setNim] = useState(currentUser?.nim ?? '');
  const [noTelepon, setNoTelepon] = useState(currentUser?.noTelepon ?? '');
  const [profileError, setProfileError] = useState('');

  if (!currentUser) return null;

  const myClaims = useMemo(
    () =>
      claims
        .filter((c) => c.userId === currentUser.id)
        .sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada)),
    [claims, currentUser.id]
  );

  const activeClaimsCount = myClaims.filter(
    (c) => c.status !== 'Ditolak' && c.status !== 'Selesai'
  ).length;
  const completedClaimsCount = myClaims.filter((c) => c.status === 'Selesai').length;
  const unreadChatCount = getUnreadChatCount();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    const res = updateUserProfile({ nama, nim, noTelepon });
    if (!res.ok && res.error) {
      setProfileError(res.error);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Dashboard User */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-900">
            <UserCheck className="h-3.5 w-3.5" />
            Dashboard User • {currentUser.nim || currentUser.email}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Halo, {currentUser.nama}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau perkembangan pengajuan klaim barang Anda dan koordinasi langsung dengan
            Petugas Pos melalui pesan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateToCatalog()}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-violet-800 md:self-auto"
        >
          <PackageSearch className="h-4 w-4" />
          Cari Barang di Katalog
        </button>
      </div>

      {/* Ringkasan Statistik User */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-slate-500 uppercase">Total Klaim Saya</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{myClaims.length}</p>
        </div>
        <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-5 shadow-2xs">
          <p className="text-xs font-bold text-violet-800 uppercase">Klaim Dalam Proses</p>
          <p className="mt-2 text-3xl font-extrabold text-violet-900">
            {activeClaimsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs">
          <p className="text-xs font-bold text-emerald-800 uppercase">Klaim Selesai</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-900">
            {completedClaimsCount}
          </p>
        </div>
      </div>

      {/* Navigasi Tab User */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setUserDashboardTab('klaim')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            userDashboardTab === 'klaim'
              ? 'bg-violet-700 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Klaim Saya ({myClaims.length})
        </button>

        <button
          type="button"
          onClick={() => setUserDashboardTab('chat')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            userDashboardTab === 'chat'
              ? 'bg-violet-700 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Pesan / Chat Petugas
          {unreadChatCount > 0 && (
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
              {unreadChatCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setUserDashboardTab('profil')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            userDashboardTab === 'profil'
              ? 'bg-violet-700 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Profil Akun
        </button>
      </div>

      {/* Konten Tab */}
      <div className="mt-6">
        {userDashboardTab === 'klaim' && (
          <>
            {myClaims.length === 0 ? (
              <EmptyState
                title="Belum Ada Pengajuan Klaim"
                description="Anda belum pernah mengajukan klaim barang. Jelajahi katalog untuk menemukan barang Anda lalu klik tombol Klaim Barang."
                actionLabel="Buka Katalog Barang"
                onAction={() => navigateToCatalog()}
              />
            ) : (
              <div className="space-y-4">
                {myClaims.map((klm) => {
                  const item = items.find((i) => i.id === klm.barangId);
                  if (!item) return null;
                  const loc = getLocationById(item.titikPengambilanId);

                  return (
                    <article
                      key={klm.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                    >
                      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-4">
                          <img
                            src={item.foto}
                            alt={item.namaBarang}
                            className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200 object-cover"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold text-violet-700">
                                {klm.kodeKlaim}
                              </span>
                              <ClaimStatusBadge status={klm.status} />
                              <StatusBadge status={item.status} />
                            </div>
                            <h2 className="mt-1 text-base font-extrabold text-slate-900">
                              {item.namaBarang}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <MapPin className="h-3.5 w-3.5 text-violet-700" />
                                {loc.nama} ({loc.jamOperasional})
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                Diajukan {formatTanggalWaktuIndonesia(klm.dibuatPada)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startChatFlow(item.id, klm.id)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-bold text-violet-800 transition hover:bg-violet-100"
                        >
                          <MessageSquare className="h-4 w-4" />
                          Chat Petugas Pos
                        </button>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-12">
                        <div className="space-y-2 text-xs md:col-span-7">
                          <p className="font-bold text-slate-700 uppercase">
                            Ciri Khusus yang Diajukan
                          </p>
                          <p className="rounded-xl bg-slate-50 p-3 text-slate-700">
                            {klm.ciriKhusus}
                          </p>

                          {klm.catatanPetugas && (
                            <div
                              className={`rounded-xl border p-3 ${
                                klm.status === 'Ditolak'
                                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                                  : 'border-violet-200 bg-violet-50 text-violet-950'
                              }`}
                            >
                              <p className="font-bold">Catatan Petugas Pos:</p>
                              <p className="mt-0.5">{klm.catatanPetugas}</p>
                            </div>
                          )}

                          {klm.status === 'Dapat Dilanjutkan ke Penyerahan' && (
                            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                              <IdCard className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                              <span>
                                <strong>Siap Diambil di Pos:</strong> Silakan datang ke{' '}
                                <strong>{loc.nama}</strong> ({loc.lokasi}) membawa{' '}
                                <strong>KTM / identitas asli</strong> untuk serah terima dan
                                dokumentasi oleh Petugas Pos.
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Riwayat Status Klaim */}
                        <div className="md:col-span-5">
                          <p className="mb-2 text-xs font-bold text-slate-700 uppercase">
                            Riwayat Perkembangan Klaim
                          </p>
                          <div className="space-y-2 border-l-2 border-violet-200 pl-3 text-xs">
                            {klm.riwayatStatus.map((r, idx) => (
                              <div key={`${klm.id}-rw-${idx}`}>
                                <p className="font-bold text-slate-900">{r.status}</p>
                                <p className="text-[11px] text-slate-500">
                                  {formatTanggalWaktuIndonesia(r.waktu)} • {r.olehNama}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {userDashboardTab === 'chat' && <ChatPanel mode="user" />}

        {userDashboardTab === 'profil' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Profil Akun User
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Data ini otomatis digunakan saat Anda mengajukan klaim barang (tidak perlu
              diisi berulang kali).
            </p>

            {profileError && (
              <div className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {profileError}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email Terhubung
                </label>
                <input
                  type="text"
                  disabled
                  value={currentUser.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor Identitas Kampus / NIM *
                </label>
                <input
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor Telepon (Privat) *
                </label>
                <input
                  type="tel"
                  required
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Simpan Perubahan Profil
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
