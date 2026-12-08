import React, { useState } from 'react';
import { KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AuthPage: React.FC = () => {
  const { login, registerMahasiswa } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Register state
  const [regNama, setRegNama] = useState('');
  const [regNim, setRegNim] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regTelp, setRegTelp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = login(loginEmail, loginPassword);
    if (!res.ok && res.error) {
      setLoginError(res.error);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    const res = registerMahasiswa({
      nama: regNama,
      nim: regNim,
      email: regEmail,
      noTelepon: regTelp,
      password: regPassword,
    });
    if (!res.ok && res.error) {
      setRegError(res.error);
    }
  };

  const fillDemoAccount = (email: string) => {
    setMode('login');
    setLoginEmail(email);
    setLoginPassword('password123');
    setLoginError('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form Masuk / Registrasi */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-violet-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Masuk Sistem
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-violet-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Daftar Mahasiswa
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Masuk ke AmikomClaim
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Sistem akan mengarahkan Anda ke dashboard sesuai peran (Mahasiswa, Petugas
                  Pos, atau Administrator).
                </p>
              </div>

              {loginError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {loginError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Email Terdaftar
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama@amikom.ac.id"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-violet-700 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
              >
                Masuk Sekarang
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Registrasi Akun Mahasiswa
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Registrasi mandiri khusus mahasiswa (BR-06). Akun Petugas Pos dan
                  Administrator dikelola oleh Admin Sistem.
                </p>
              </div>

              {regError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {regError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={regNama}
                    onChange={(e) => setRegNama(e.target.value)}
                    placeholder="Nama sesuai KTM"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    NIM (Harus Unik)
                  </label>
                  <input
                    type="text"
                    required
                    value={regNim}
                    onChange={(e) => setRegNim(e.target.value)}
                    placeholder="Contoh: 24.01.5199"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Email Mahasiswa
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="nama@students.amikom.ac.id"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Nomor Telepon (Privat)
                  </label>
                  <input
                    type="tel"
                    required
                    value={regTelp}
                    onChange={(e) => setRegTelp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Kata Sandi (Minimal 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Buat kata sandi"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-violet-700 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
              >
                Buat Akun Mahasiswa
              </button>
            </form>
          )}
        </div>

        {/* Kartu Akun Contoh Demonstrasi */}
        <div className="rounded-3xl border border-violet-200 bg-violet-50/70 p-6 sm:p-8 lg:col-span-5">
          <div className="flex items-center gap-2 text-violet-900">
            <KeyRound className="h-5 w-5" />
            <h2 className="text-base font-extrabold">Akun Contoh Demonstrasi</h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-violet-900/80">
            Klik salah satu akun demo di bawah untuk mengisi email &amp; kata sandi (
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">password123</code>)
            secara otomatis.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              {
                role: 'Mahasiswa',
                email: 'nadia.putri@students.amikom.ac.id',
                desc: 'Akses Beranda, Katalog Barang & Arsip Barang Sudah Diambil',
              },
              {
                role: 'Petugas Pos (UPT Lab)',
                email: 'budi.lab@amikom.ac.id',
                desc: 'Pendataan barang temuan & proses penyerahan + dokumentasi foto',
              },
              {
                role: 'Petugas Pos (Ruang Satpam)',
                email: 'hendra.satpam@amikom.ac.id',
                desc: 'Pos keamanan gerbang depan (layanan 24 jam)',
              },
              {
                role: 'Administrator Sistem',
                email: 'admin@amikom.ac.id',
                desc: 'Statistik sistem, moderasi data, kelola petugas, pengguna & kategori',
              },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemoAccount(acc.email)}
                className="w-full rounded-2xl border border-violet-200 bg-white p-3.5 text-left transition hover:border-violet-400 hover:shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-violet-800">
                    {acc.role}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Klik untuk isi
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-xs text-slate-700">{acc.email}</p>
                <p className="mt-1 text-[11px] text-slate-500">{acc.desc}</p>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
            <span>
              Semua data pada sesi ini tersimpan secara lokal di peramban sebagai data
              demonstrasi.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
