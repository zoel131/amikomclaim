import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  isGoogleAuthConfigured,
  renderGoogleSignInButton,
  signInWithGoogleOAuth,
} from '../../services/googleAuth';

export const AuthPage: React.FC = () => {
  const {
    items,
    pendingAction,
    login,
    registerUser,
    completeGoogleLogin,
    clearPendingAction,
  } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Register state
  const [regNama, setRegNama] = useState('');
  const [regNim, setRegNim] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');

  // Google OAuth state
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleFeedback, setGoogleFeedback] = useState('');
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const completeGoogleLoginRef = useRef(completeGoogleLogin);
  completeGoogleLoginRef.current = completeGoogleLogin;

  const pendingItem = pendingAction
    ? items.find((i) => i.id === pendingAction.barangId)
    : null;

  const googleConfigured = isGoogleAuthConfigured();

  useEffect(() => {
    if (!googleConfigured || !googleButtonRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    renderGoogleSignInButton(googleButtonRef.current, {
      mode,
      onVerifying: () => {
        setGoogleFeedback('');
        setLoginError('');
        setRegError('');
        setGoogleLoading(true);
      },
      onResult: (res) => {
        setGoogleLoading(false);
        if (!res.ok || !res.user) {
          setGoogleFeedback(res.error ?? 'Autentikasi Google gagal.');
          return;
        }
        completeGoogleLoginRef.current(res.user);
      },
    })
      .then((fn) => {
        if (cancelled) {
          fn();
        } else {
          cleanup = fn;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGoogleFeedback(
            'Gagal memuat tombol Google Sign-In. Pastikan koneksi internet aktif dan tidak diblokir ad-blocker.'
          );
        }
      });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [googleConfigured, mode]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setGoogleFeedback('');
    setAuthLoading(true);
    window.setTimeout(() => {
      const res = login(loginEmail, loginPassword);
      setAuthLoading(false);
      if (!res.ok && res.error) {
        setLoginError(res.error);
      }
    }, 200);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setGoogleFeedback('');
    setAuthLoading(true);
    window.setTimeout(() => {
      const res = registerUser({
        nama: regNama,
        nim: regNim,
        email: regEmail,
        password: regPassword,
      });
      setAuthLoading(false);
      if (!res.ok && res.error) {
        setRegError(res.error);
      }
    }, 200);
  };

  const handleGoogleAuth = async () => {
    setGoogleFeedback('');
    setLoginError('');
    setRegError('');
    setGoogleLoading(true);
    const res = await signInWithGoogleOAuth();
    setGoogleLoading(false);
    if (!res.ok || !res.user) {
      setGoogleFeedback(res.error ?? 'Autentikasi Google gagal.');
      return;
    }
    completeGoogleLogin(res.user);
  };

  const handleDemoGoogleTest = () => {
    completeGoogleLogin({
      email: `user.google.${Date.now().toString().slice(-4)}@gmail.com`,
      nama: 'Pengguna Google Demo',
      googleSub: `demo-sub-${Date.now()}`,
    });
  };

  const fillDemoAccount = (email: string) => {
    setMode('login');
    setLoginEmail(email);
    setLoginPassword('password123');
    setLoginError('');
    setGoogleFeedback('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Banner Konteks Jika Dialihkan Dari Klaim / Chat */}
      {pendingItem && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-3.5 text-sm text-violet-950">
          <div className="flex items-center gap-2.5">
            <ArrowRight className="h-4 w-4 shrink-0 text-violet-700" />
            <span>
              Masuk atau daftar untuk melanjutkan{' '}
              <strong>pengajuan klaim</strong> pada barang:{' '}
              <strong>{pendingItem.namaBarang}</strong> ({pendingItem.kodeBarang}).
            </span>
          </div>
          <button
            type="button"
            onClick={clearPendingAction}
            className="text-xs font-bold text-violet-700 hover:underline"
          >
            Batalkan Pengalihan
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form Masuk / Registrasi */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setGoogleFeedback('');
              }}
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
              onClick={() => {
                setMode('register');
                setGoogleFeedback('');
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-violet-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Daftar User
            </button>
          </div>

          {/* Tombol Google Auth */}
          <div className="mt-6">
            {googleConfigured ? (
              <div className="relative flex min-h-[44px] w-full flex-col items-center justify-center">
                <div ref={googleButtonRef} className="flex w-full justify-center" />
                {googleLoading && (
                  <div className="mt-2 flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Memverifikasi akun Google...</span>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={googleLoading}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-violet-700" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>
                  {mode === 'login' ? 'Masuk dengan Google' : 'Daftar dengan Google'}
                </span>
              </button>
            )}

            <p className="mt-2 text-center text-[11px] text-slate-500">
              {googleConfigured
                ? 'OAuth Google aktif dan diverifikasi oleh server (/api/auth/google). Setelah masuk pertama kali, lengkapi identitas kampus Anda.'
                : 'OAuth Google memerlukan konfigurasi VITE_GOOGLE_CLIENT_ID & GOOGLE_CLIENT_ID pada environment (lihat GOOGLE_AUTH_SETUP.md).'}
            </p>

            {googleFeedback && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{googleFeedback}</span>
              </div>
            )}

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 font-semibold text-slate-400">
                  atau gunakan email &amp; kata sandi
                </span>
              </div>
            </div>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Masuk ke AmikomClaim
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Sistem akan mengarahkan Anda ke dashboard sesuai peran (User, Petugas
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
                disabled={authLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 py-3 text-sm font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
              >
                {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Masuk Sekarang
              </button>

              <p className="text-center text-xs text-slate-600">
                Belum punya akun User?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-bold text-violet-700 hover:underline"
                >
                  Daftar di sini
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Registrasi Akun User
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Registrasi mandiri untuk akun User (BR-06). Jika memakai Google, data
                  identitas kampus dilengkapi setelah login Google.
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
                    placeholder="Nama sesuai identitas"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    NIM / Identitas Kampus (Unik)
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

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Email User (Unik)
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
                disabled={authLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 py-3 text-sm font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
              >
                {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Buat Akun User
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
                role: 'User (Pemilik / Pengklaim)',
                email: 'nadia.putri@students.amikom.ac.id',
                desc: 'Ajukan klaim barang, pantau status klaim & chat dengan Petugas Pos',
              },
              {
                role: 'Petugas Pos (Pos Satpam)',
                email: 'hendra.satpam@amikom.ac.id',
                desc: 'Pos Keamanan Utama 24 jam beserta verifikasi penerimaan & penyerahan barang',
              },
              {
                role: 'Petugas Pos (Ruang Pengajaran)',
                email: 'siti.pengajaran@amikom.ac.id',
                desc: 'Pos akademik Gedung 1 Lt. 1 beserta verifikasi klaim & penyerahan barang',
              },
              {
                role: 'Petugas Pos (UPT Lab)',
                email: 'budi.lab@amikom.ac.id',
                desc: 'Notifikasi klaim baru, verifikasi penerimaan, kamera & penyerahan barang',
              },
              {
                role: 'Administrator Sistem',
                email: 'admin@amikom.ac.id',
                desc: 'Statistik sistem, moderasi data, kelola petugas, user & kategori',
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

            <button
              type="button"
              onClick={handleDemoGoogleTest}
              className="w-full rounded-2xl border border-dashed border-violet-300 bg-white/80 p-3 text-left transition hover:border-violet-500 hover:bg-white"
            >
              <span className="text-xs font-extrabold text-violet-800">
                Uji Alur Pelengkapan Profil Google (Mode Demo)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Simulasikan hasil callback Google OAuth pertama kali untuk menguji form
                pelengkapan profil wajib sebelum klaim/chat.
              </p>
            </button>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
            <span>
              Kata sandi Google tidak pernah disimpan. Autentikasi Google diverifikasi oleh
              endpoint backend sebelum sesi dibuat.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
