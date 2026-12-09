import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AktivitasLog,
  Barang,
  DataPenyerahan,
  Kategori,
  Klaim,
  LokasiId,
  PageRoute,
  PendingAction,
  Percakapan,
  PesanChat,
  Role,
  StatusBarang,
  StatusKlaim,
  TitikPengambilan,
  ToastMessage,
  User,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_CLAIMS,
  INITIAL_CONVERSATIONS,
  INITIAL_ITEMS,
  INITIAL_LOGS,
  INITIAL_USERS,
  OFFICIAL_LOCATIONS,
} from '../data/seedData';

const STORAGE_KEY = 'amikomclaim_state_v2';
const PENDING_ACTION_KEY = 'amikomclaim_pending_action';

interface PersistedState {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
  claims: Klaim[];
  conversations: Percakapan[];
  logs: AktivitasLog[];
  currentUserId: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (
        Array.isArray(parsed.items) &&
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.locations) &&
        parsed.locations.length === 4 &&
        Array.isArray(parsed.claims) &&
        Array.isArray(parsed.conversations)
      ) {
        return parsed;
      }
    }
  } catch {
    // Abaikan error localStorage dan gunakan seed default
  }
  return {
    items: INITIAL_ITEMS,
    categories: INITIAL_CATEGORIES,
    users: INITIAL_USERS,
    locations: OFFICIAL_LOCATIONS,
    claims: INITIAL_CLAIMS,
    conversations: INITIAL_CONVERSATIONS,
    logs: INITIAL_LOGS,
    // Pengunjung awal bersifat publik (belum login) agar katalog terbuka tanpa login
    currentUserId: '',
  };
}

function loadPendingAction(): PendingAction | null {
  try {
    const raw = sessionStorage.getItem(PENDING_ACTION_KEY);
    return raw ? (JSON.parse(raw) as PendingAction) : null;
  } catch {
    return null;
  }
}

export interface NewItemInput {
  namaBarang: string;
  kategoriId: string;
  deskripsi: string;
  foto: string;
  tanggalDitemukan: string;
  lokasiDitemukan: string;
  titikPengambilanId: LokasiId;
}

export interface HandoverInput {
  barangId: string;
  klaimId?: string;
  namaPenerima: string;
  nimAtauIdentitas: string;
  catatanVerifikasi: string;
  ktmTerverifikasi: boolean;
  fotoDokumentasi: string;
  izinPublikasiFoto: boolean;
}

export interface RegisterUserInput {
  nama: string;
  nim: string;
  email: string;
  noTelepon: string;
  password: string;
}

export interface NewOfficerInput {
  nama: string;
  email: string;
  noTelepon: string;
  password: string;
  titikPengambilanId: LokasiId;
}

export interface SubmitClaimInput {
  barangId: string;
  ciriKhusus: string;
  informasiTambahan?: string;
}

export interface GoogleUserPayload {
  email: string;
  nama: string;
  googleSub: string;
}

interface AppContextValue {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
  claims: Klaim[];
  conversations: Percakapan[];
  logs: AktivitasLog[];
  currentUser: User | null;
  route: PageRoute;
  catalogQuery: string;
  catalogCategory: string;
  catalogLocation: string;
  toasts: ToastMessage[];
  pendingAction: PendingAction | null;
  activeClaimBarangId: string | null;
  activeChatId: string | null;
  userDashboardTab: 'klaim' | 'chat' | 'profil';
  setRoute: (route: PageRoute) => void;
  setActiveClaimBarangId: (id: string | null) => void;
  setActiveChatId: (id: string | null) => void;
  setUserDashboardTab: (tab: 'klaim' | 'chat' | 'profil') => void;
  clearPendingAction: () => void;
  navigateToCatalog: (opts?: { query?: string; category?: string; location?: string }) => void;
  setCatalogFilters: (opts: { query?: string; category?: string; location?: string }) => void;
  pushToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  switchDemoRole: (role: Role | 'guest', lokasiId?: LokasiId) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  registerUser: (input: RegisterUserInput) => { ok: boolean; error?: string };
  completeGoogleLogin: (payload: GoogleUserPayload) => { needsProfile: boolean };
  completeUserProfile: (input: { nama: string; nim: string; noTelepon: string }) => { ok: boolean; error?: string };
  updateUserProfile: (input: { nama: string; nim: string; noTelepon: string }) => { ok: boolean; error?: string };
  logout: () => void;
  startClaimFlow: (barangId: string) => void;
  startChatFlow: (barangId: string, klaimId?: string) => void;
  submitClaim: (input: SubmitClaimInput) => { ok: boolean; error?: string; klaim?: Klaim };
  markClaimReadByOfficer: (klaimId: string) => void;
  updateClaimStatus: (
    klaimId: string,
    status: StatusKlaim,
    catatanPetugas?: string
  ) => { ok: boolean; error?: string };
  openOrCreateConversation: (barangId: string, klaimId?: string, targetUserId?: string) => Percakapan | null;
  sendChatMessage: (percakapanId: string, isi: string) => { ok: boolean; error?: string };
  markConversationRead: (percakapanId: string) => void;
  addFoundItem: (input: NewItemInput) => Barang;
  updateItem: (id: string, patch: Partial<Omit<Barang, 'id' | 'kodeBarang'>>) => void;
  updateItemStatus: (id: string, status: StatusBarang) => void;
  deleteItem: (id: string) => void;
  serahkanBarang: (input: HandoverInput) => Barang | null;
  toggleArchivePrivacy: (barangId: string, izinPublikasiFoto: boolean) => void;
  addCategory: (nama: string) => { ok: boolean; error?: string };
  updateCategory: (id: string, nama: string) => { ok: boolean; error?: string };
  deleteCategory: (id: string) => { ok: boolean; error?: string };
  addOfficer: (input: NewOfficerInput) => { ok: boolean; error?: string };
  updateUserRoleAndLocation: (userId: string, peran: Role, titikPengambilanId?: LokasiId) => void;
  toggleUserActive: (userId: string) => void;
  resetUserPassword: (userId: string) => void;
  updateLocationDetails: (id: LokasiId, patch: Pick<TitikPengambilan, 'lokasi' | 'jamOperasional' | 'keterangan'>) => void;
  resetDemoData: () => void;
  getLocationById: (id: LokasiId) => TitikPengambilan;
  getCategoryName: (id: string) => string;
  getUnreadOfficerClaimsCount: (lokasiId?: LokasiId) => number;
  getUnreadChatCount: () => number;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [items, setItems] = useState<Barang[]>(initial.items);
  const [categories, setCategories] = useState<Kategori[]>(initial.categories);
  const [users, setUsers] = useState<User[]>(initial.users);
  const [locations, setLocations] = useState<TitikPengambilan[]>(initial.locations);
  const [claims, setClaims] = useState<Klaim[]>(initial.claims);
  const [conversations, setConversations] = useState<Percakapan[]>(initial.conversations);
  const [logs, setLogs] = useState<AktivitasLog[]>(initial.logs);
  const [currentUserId, setCurrentUserId] = useState<string>(initial.currentUserId);
  const [route, setRoute] = useState<PageRoute>('beranda');
  const [catalogQuery, setCatalogQuery] = useState<string>('');
  const [catalogCategory, setCatalogCategory] = useState<string>('semua');
  const [catalogLocation, setCatalogLocation] = useState<string>('semua');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingAction, setPendingActionState] = useState<PendingAction | null>(() => loadPendingAction());
  const [activeClaimBarangId, setActiveClaimBarangId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [userDashboardTab, setUserDashboardTab] = useState<'klaim' | 'chat' | 'profil'>('klaim');

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  useEffect(() => {
    try {
      const payload: PersistedState = {
        items,
        categories,
        users,
        locations,
        claims,
        conversations,
        logs,
        currentUserId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [items, categories, users, locations, claims, conversations, logs, currentUserId]);

  const setPendingAction = (action: PendingAction | null) => {
    setPendingActionState(action);
    try {
      if (action) {
        sessionStorage.setItem(PENDING_ACTION_KEY, JSON.stringify(action));
      } else {
        sessionStorage.removeItem(PENDING_ACTION_KEY);
      }
    } catch {
      // Abaikan error sessionStorage
    }
  };

  const clearPendingAction = () => setPendingAction(null);

  const pushToast = (type: ToastMessage['type'], title: string, description?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const appendLog = (
    aksi: string,
    detail: string,
    kategoriLog: AktivitasLog['kategoriLog'],
    actorOverride?: { nama: string; peran: Role }
  ) => {
    const actor = actorOverride ?? {
      nama: currentUser?.nama ?? 'Sistem',
      peran: currentUser?.peran ?? 'admin',
    };
    const entry: AktivitasLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      waktu: new Date().toISOString(),
      aktorNama: actor.nama,
      aktorPeran: actor.peran,
      aksi,
      detail,
      kategoriLog,
    };
    setLogs((prev) => [entry, ...prev]);
  };

  const navigateToCatalog = (opts?: { query?: string; category?: string; location?: string }) => {
    setCatalogQuery(opts?.query ?? '');
    setCatalogCategory(opts?.category ?? 'semua');
    setCatalogLocation(opts?.location ?? 'semua');
    setRoute('katalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setCatalogFilters = (opts: { query?: string; category?: string; location?: string }) => {
    if (opts.query !== undefined) setCatalogQuery(opts.query);
    if (opts.category !== undefined) setCatalogCategory(opts.category);
    if (opts.location !== undefined) setCatalogLocation(opts.location);
  };

  const resumePendingAfterAuth = (user: User, actionOverride?: PendingAction | null) => {
    const action = actionOverride !== undefined ? actionOverride : pendingAction;
    if (!action) {
      if (user.peran === 'petugas') setRoute('petugas');
      else if (user.peran === 'admin') setRoute('admin');
      else setRoute('user');
      return;
    }

    if (user.peran !== 'mahasiswa') {
      setPendingAction(null);
      setRoute(user.peran === 'petugas' ? 'petugas' : 'admin');
      return;
    }

    if (action.type === 'claim') {
      setPendingAction(null);
      setCatalogFilters({ query: '', category: 'semua', location: 'semua' });
      setRoute('katalog');
      setActiveClaimBarangId(action.barangId);
    } else if (action.type === 'chat') {
      setPendingAction(null);
      const item = items.find((i) => i.id === action.barangId);
      if (item) {
        const existing = conversations.find(
          (c) => c.userId === user.id && c.barangId === item.id
        );
        if (existing) {
          setActiveChatId(existing.id);
        } else {
          const created: Percakapan = {
            id: `chat-${Date.now()}`,
            barangId: item.id,
            userId: user.id,
            userNama: user.nama,
            titikPengambilanId: item.titikPengambilanId,
            pesan: [],
            belumDibacaUser: 0,
            belumDibacaPetugas: 0,
            diperbaruiPada: new Date().toISOString(),
          };
          setConversations((prev) => [created, ...prev]);
          setActiveChatId(created.id);
        }
      }
      setUserDashboardTab('chat');
      setRoute('user');
    }
  };

  const switchDemoRole = (role: Role | 'guest', lokasiId?: LokasiId) => {
    setPendingAction(null);
    setActiveClaimBarangId(null);
    if (role === 'guest') {
      setCurrentUserId('');
      setRoute('beranda');
      pushToast('info', 'Mode Pengunjung Publik', 'Katalog terbuka tanpa perlu masuk akun.');
      return;
    }
    const target =
      role === 'petugas' && lokasiId
        ? users.find((u) => u.peran === 'petugas' && u.titikPengambilanId === lokasiId && u.aktif)
        : users.find((u) => u.peran === role && u.aktif) ??
          users.find((u) => u.peran === role);
    if (!target) return;
    setCurrentUserId(target.id);
    if (role === 'mahasiswa') {
      setUserDashboardTab('klaim');
      setRoute('user');
    } else if (role === 'petugas') {
      setRoute('petugas');
    } else {
      setRoute('admin');
    }
    pushToast(
      'info',
      `Beralih ke mode ${
        role === 'mahasiswa' ? 'User' : role === 'petugas' ? 'Petugas Pos' : 'Administrator'
      }`,
      `Aktif sebagai ${target.nama}`
    );
  };

  const login = (email: string, password: string): { ok: boolean; error?: string } => {
    const normalized = email.trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) {
      return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
    }
    if (user.authProvider === 'google' && !user.password) {
      return {
        ok: false,
        error: 'Akun ini terdaftar menggunakan Google. Silakan klik "Masuk dengan Google".',
      };
    }
    if (user.password !== password) {
      return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
    }
    if (!user.aktif) {
      return { ok: false, error: 'Akun Anda berstatus nonaktif. Hubungi Administrator.' };
    }
    setCurrentUserId(user.id);
    pushToast('success', 'Berhasil Masuk', `Selamat datang, ${user.nama}.`);
    if (user.peran === 'mahasiswa' && user.profilLengkap === false) {
      setRoute('lengkapi-profil');
    } else {
      resumePendingAfterAuth(user);
    }
    return { ok: true };
  };

  const registerUser = (input: RegisterUserInput): { ok: boolean; error?: string } => {
    const emailClean = input.email.trim().toLowerCase();
    const nimClean = input.nim.trim();
    if (
      !input.nama.trim() ||
      !nimClean ||
      !emailClean ||
      !input.noTelepon.trim() ||
      input.password.length < 6
    ) {
      return {
        ok: false,
        error: 'Lengkapi seluruh data User dengan kata sandi minimal 6 karakter.',
      };
    }
    if (users.some((u) => u.email.toLowerCase() === emailClean)) {
      return { ok: false, error: 'Email sudah terdaftar di sistem.' };
    }
    if (users.some((u) => u.nim?.toLowerCase() === nimClean.toLowerCase())) {
      return { ok: false, error: 'Nomor identitas / NIM sudah terdaftar di sistem.' };
    }
    const newUser: User = {
      id: `usr-${Date.now()}`,
      nama: input.nama.trim(),
      nim: nimClean,
      email: emailClean,
      noTelepon: input.noTelepon.trim(),
      password: input.password,
      peran: 'mahasiswa',
      aktif: true,
      authProvider: 'local',
      profilLengkap: true,
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    appendLog(
      'Registrasi Akun User',
      `User ${newUser.nama} (${newUser.nim}) mendaftarkan akun.`,
      'pengguna',
      { nama: newUser.nama, peran: 'mahasiswa' }
    );
    pushToast('success', 'Registrasi Berhasil', `Akun User ${newUser.nama} aktif.`);
    resumePendingAfterAuth(newUser);
    return { ok: true };
  };

  const completeGoogleLogin = (payload: GoogleUserPayload): { needsProfile: boolean } => {
    const emailClean = payload.email.trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === emailClean);

    if (existing) {
      if (!existing.aktif) {
        pushToast('error', 'Akun Nonaktif', 'Akun Anda dinonaktifkan oleh Administrator.');
        return { needsProfile: false };
      }
      const updatedUser: User = {
        ...existing,
        googleSub: payload.googleSub,
        authProvider: existing.authProvider ?? 'google',
      };
      setUsers((prev) => prev.map((u) => (u.id === existing.id ? updatedUser : u)));
      setCurrentUserId(updatedUser.id);
      const needsProfile =
        updatedUser.peran === 'mahasiswa' &&
        (!updatedUser.nim?.trim() || !updatedUser.noTelepon?.trim() || updatedUser.profilLengkap === false);
      if (needsProfile) {
        setRoute('lengkapi-profil');
        pushToast(
          'info',
          'Lengkapi Profil User',
          'Mohon lengkapi identitas kampus dan nomor kontak sebelum melanjutkan.'
        );
        return { needsProfile: true };
      }
      pushToast('success', 'Login Google Berhasil', `Selamat datang, ${updatedUser.nama}.`);
      resumePendingAfterAuth(updatedUser);
      return { needsProfile: false };
    }

    // Buat akun User baru tanpa menyimpan password Google
    const newGoogleUser: User = {
      id: `usr-g-${Date.now()}`,
      nama: payload.nama.trim() || emailClean.split('@')[0],
      email: emailClean,
      nim: '',
      noTelepon: '',
      password: '',
      peran: 'mahasiswa',
      aktif: true,
      authProvider: 'google',
      googleSub: payload.googleSub,
      profilLengkap: false,
    };
    setUsers((prev) => [...prev, newGoogleUser]);
    setCurrentUserId(newGoogleUser.id);
    appendLog(
      'Registrasi Akun via Google',
      `User ${newGoogleUser.nama} (${newGoogleUser.email}) masuk menggunakan Google OAuth.`,
      'pengguna',
      { nama: newGoogleUser.nama, peran: 'mahasiswa' }
    );
    setRoute('lengkapi-profil');
    pushToast(
      'info',
      'Akun Google Terhubung',
      'Silakan lengkapi nomor identitas kampus dan kontak Anda.'
    );
    return { needsProfile: true };
  };

  const completeUserProfile = (input: {
    nama: string;
    nim: string;
    noTelepon: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    const namaClean = input.nama.trim();
    const nimClean = input.nim.trim();
    const telpClean = input.noTelepon.trim();

    if (!namaClean || !nimClean || !telpClean) {
      return { ok: false, error: 'Nama lengkap, identitas kampus/NIM, dan kontak wajib diisi.' };
    }
    if (
      users.some(
        (u) => u.id !== currentUser.id && u.nim?.toLowerCase() === nimClean.toLowerCase()
      )
    ) {
      return { ok: false, error: 'Nomor identitas kampus / NIM sudah digunakan akun lain.' };
    }

    const updatedUser: User = {
      ...currentUser,
      nama: namaClean,
      nim: nimClean,
      noTelepon: telpClean,
      profilLengkap: true,
    };
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
    pushToast('success', 'Profil User Lengkap', 'Data profil Anda telah disimpan.');
    resumePendingAfterAuth(updatedUser);
    return { ok: true };
  };

  const updateUserProfile = (input: {
    nama: string;
    nim: string;
    noTelepon: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    const namaClean = input.nama.trim();
    const nimClean = input.nim.trim();
    const telpClean = input.noTelepon.trim();
    if (!namaClean || !nimClean || !telpClean) {
      return { ok: false, error: 'Seluruh kolom profil wajib diisi.' };
    }
    if (
      users.some(
        (u) => u.id !== currentUser.id && u.nim?.toLowerCase() === nimClean.toLowerCase()
      )
    ) {
      return { ok: false, error: 'Nomor identitas kampus sudah digunakan akun lain.' };
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, nama: namaClean, nim: nimClean, noTelepon: telpClean, profilLengkap: true }
          : u
      )
    );
    pushToast('success', 'Profil Diperbarui');
    return { ok: true };
  };

  const logout = () => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setCurrentUserId('');
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);
    setRoute('beranda');
    pushToast('info', 'Anda Telah Keluar', 'Anda sekarang berada di tampilan publik.');
  };

  const startClaimFlow = (barangId: string) => {
    const item = items.find((i) => i.id === barangId);
    if (!item || item.status !== 'Tersimpan') {
      pushToast('error', 'Barang Tidak Tersedia', 'Barang ini sudah diambil atau tidak tersedia untuk diklaim.');
      return;
    }
    if (!currentUser) {
      setPendingAction({ type: 'claim', barangId });
      setRoute('auth');
      pushToast(
        'info',
        'Masuk Diperlukan untuk Klaim',
        `Masuk atau daftar terlebih dahulu untuk mengklaim "${item.namaBarang}".`
      );
      return;
    }
    if (currentUser.peran !== 'mahasiswa') {
      pushToast(
        'info',
        'Fitur Khusus Akun User',
        'Silakan masuk menggunakan akun User untuk mengajukan klaim barang.'
      );
      return;
    }
    if (currentUser.profilLengkap === false || !currentUser.nim || !currentUser.noTelepon) {
      setPendingAction({ type: 'claim', barangId });
      setRoute('lengkapi-profil');
      pushToast('info', 'Lengkapi Profil', 'Lengkapi identitas kampus Anda sebelum mengajukan klaim.');
      return;
    }
    setActiveClaimBarangId(barangId);
  };

  const openOrCreateConversation = (
    barangId: string,
    klaimId?: string,
    targetUserId?: string
  ): Percakapan | null => {
    const item = items.find((i) => i.id === barangId);
    const uid = targetUserId ?? currentUser?.id;
    const owner = users.find((u) => u.id === uid);
    if (!item || !owner) return null;

    const existing = conversations.find(
      (c) => c.userId === owner.id && c.barangId === item.id
    );
    if (existing) {
      if (klaimId && !existing.klaimId) {
        setConversations((prev) =>
          prev.map((c) => (c.id === existing.id ? { ...c, klaimId } : c))
        );
      }
      return existing;
    }

    const created: Percakapan = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      barangId: item.id,
      klaimId,
      userId: owner.id,
      userNama: owner.nama,
      titikPengambilanId: item.titikPengambilanId,
      pesan: [],
      belumDibacaUser: 0,
      belumDibacaPetugas: 0,
      diperbaruiPada: new Date().toISOString(),
    };
    setConversations((prev) => [created, ...prev]);
    return created;
  };

  const startChatFlow = (barangId: string, klaimId?: string) => {
    const item = items.find((i) => i.id === barangId);
    if (!item) return;
    if (!currentUser) {
      setPendingAction({ type: 'chat', barangId });
      setRoute('auth');
      pushToast(
        'info',
        'Masuk Diperlukan untuk Chat',
        `Masuk terlebih dahulu untuk menghubungi Petugas Pos terkait "${item.namaBarang}".`
      );
      return;
    }
    if (currentUser.peran !== 'mahasiswa') {
      pushToast('info', 'Gunakan Tab Pesan', 'Buka tab Pesan pada dashboard Petugas Pos Anda.');
      return;
    }
    if (currentUser.profilLengkap === false) {
      setPendingAction({ type: 'chat', barangId });
      setRoute('lengkapi-profil');
      return;
    }
    const conv = openOrCreateConversation(barangId, klaimId, currentUser.id);
    if (conv) {
      setActiveChatId(conv.id);
      setUserDashboardTab('chat');
      setRoute('user');
    }
  };

  const submitClaim = (
    input: SubmitClaimInput
  ): { ok: boolean; error?: string; klaim?: Klaim } => {
    if (!currentUser || currentUser.peran !== 'mahasiswa') {
      return { ok: false, error: 'Anda harus masuk sebagai User untuk mengajukan klaim.' };
    }
    const item = items.find((i) => i.id === input.barangId);
    if (!item || item.status !== 'Tersimpan') {
      return { ok: false, error: 'Barang sudah tidak tersedia untuk diklaim.' };
    }
    if (!input.ciriKhusus.trim() || input.ciriKhusus.trim().length < 10) {
      return {
        ok: false,
        error: 'Tuliskan ciri khusus kepemilikan barang minimal 10 karakter.',
      };
    }
    const alreadyActive = claims.some(
      (c) =>
        c.barangId === item.id &&
        c.userId === currentUser.id &&
        c.status !== 'Ditolak' &&
        c.status !== 'Selesai'
    );
    if (alreadyActive) {
      return {
        ok: false,
        error: 'Anda sudah memiliki pengajuan klaim aktif untuk barang ini.',
      };
    }

    const now = new Date().toISOString();
    const kodeKlaim = `KLM-2026-${claims.length + 203}`;
    const newClaim: Klaim = {
      id: `klm-${Date.now()}`,
      kodeKlaim,
      barangId: item.id,
      userId: currentUser.id,
      namaPengklaim: currentUser.nama,
      identitasKampus: currentUser.nim ?? '-',
      kontakPengklaim: currentUser.noTelepon,
      ciriKhusus: input.ciriKhusus.trim(),
      informasiTambahan: input.informasiTambahan?.trim() || undefined,
      status: 'Menunggu Pemeriksaan',
      dibacaPetugas: false,
      dibuatPada: now,
      diperbaruiPada: now,
      riwayatStatus: [
        {
          status: 'Menunggu Pemeriksaan',
          waktu: now,
          olehNama: currentUser.nama,
          catatan: 'Klaim diajukan oleh User.',
        },
      ],
    };

    setClaims((prev) => [newClaim, ...prev]);
    setActiveClaimBarangId(null);

    const locName = getLocationById(item.titikPengambilanId).nama;
    appendLog(
      'Pengajuan Klaim Baru',
      `User ${currentUser.nama} mengajukan ${kodeKlaim} untuk ${item.kodeBarang} (${item.namaBarang}) di pos ${locName}.`,
      'klaim'
    );
    pushToast(
      'success',
      'Klaim Berhasil Dikirim',
      `Petugas pos ${locName} menerima notifikasi klaim ${kodeKlaim}.`
    );
    return { ok: true, klaim: newClaim };
  };

  const markClaimReadByOfficer = (klaimId: string) => {
    setClaims((prev) =>
      prev.map((c) => (c.id === klaimId ? { ...c, dibacaPetugas: true } : c))
    );
  };

  const updateClaimStatus = (
    klaimId: string,
    status: StatusKlaim,
    catatanPetugas?: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser || (currentUser.peran !== 'petugas' && currentUser.peran !== 'admin')) {
      return { ok: false, error: 'Hanya Petugas Pos atau Administrator yang berwenang.' };
    }
    const target = claims.find((c) => c.id === klaimId);
    if (!target) return { ok: false, error: 'Data klaim tidak ditemukan.' };
    const item = items.find((i) => i.id === target.barangId);
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      item &&
      item.titikPengambilanId !== currentUser.titikPengambilanId
    ) {
      return { ok: false, error: 'Anda hanya dapat memproses klaim pada pos penugasan Anda.' };
    }
    if (status === 'Ditolak' && !catatanPetugas?.trim()) {
      return { ok: false, error: 'Penolakan klaim wajib disertai catatan alasan untuk User.' };
    }

    const now = new Date().toISOString();
    const note = catatanPetugas?.trim() || `Status diperbarui menjadi ${status}.`;

    setClaims((prev) =>
      prev.map((c) =>
        c.id === klaimId
          ? {
              ...c,
              status,
              catatanPetugas: catatanPetugas?.trim() || c.catatanPetugas,
              dibacaPetugas: true,
              diperbaruiPada: now,
              riwayatStatus: [
                ...c.riwayatStatus,
                {
                  status,
                  waktu: now,
                  olehNama: currentUser.nama,
                  catatan: note,
                },
              ],
            }
          : c
      )
    );

    appendLog(
      'Pembaruan Status Klaim',
      `Klaim ${target.kodeKlaim} (${item?.namaBarang ?? ''}) diperbarui menjadi "${status}".`,
      'klaim'
    );
    pushToast('success', 'Status Klaim Diperbarui', `${target.kodeKlaim} → ${status}`);
    return { ok: true };
  };

  const sendChatMessage = (
    percakapanId: string,
    isi: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Silakan masuk untuk mengirim pesan.' };
    const clean = isi.trim();
    if (!clean) return { ok: false, error: 'Pesan tidak boleh kosong.' };
    const target = conversations.find((c) => c.id === percakapanId);
    if (!target) return { ok: false, error: 'Percakapan tidak ditemukan.' };

    // Validasi hak akses percakapan
    if (currentUser.peran === 'mahasiswa' && target.userId !== currentUser.id) {
      return { ok: false, error: 'Anda tidak memiliki akses ke percakapan ini.' };
    }
    if (
      currentUser.peran === 'petugas' &&
      currentUser.titikPengambilanId &&
      target.titikPengambilanId !== currentUser.titikPengambilanId
    ) {
      return { ok: false, error: 'Percakapan ini berada di pos lain.' };
    }

    const now = new Date().toISOString();
    const msg: PesanChat = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pengirimId: currentUser.id,
      pengirimNama: currentUser.nama,
      pengirimPeran: currentUser.peran,
      isi: clean,
      waktu: now,
    };

    const isFromUser = currentUser.peran === 'mahasiswa';
    setConversations((prev) =>
      prev.map((c) =>
        c.id === percakapanId
          ? {
              ...c,
              pesan: [...c.pesan, msg],
              diperbaruiPada: now,
              belumDibacaPetugas: isFromUser ? c.belumDibacaPetugas + 1 : 0,
              belumDibacaUser: isFromUser ? 0 : c.belumDibacaUser + 1,
            }
          : c
      )
    );
    return { ok: true };
  };

  const markConversationRead = (percakapanId: string) => {
    if (!currentUser) return;
    const isUser = currentUser.peran === 'mahasiswa';
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== percakapanId) return c;
        if (isUser && c.userId === currentUser.id && c.belumDibacaUser > 0) {
          return { ...c, belumDibacaUser: 0 };
        }
        if (!isUser && c.belumDibacaPetugas > 0) {
          return { ...c, belumDibacaPetugas: 0 };
        }
        return c;
      })
    );
  };

  const addFoundItem = (input: NewItemInput): Barang => {
    const nextNum = items.length + 106;
    const kodeBarang = `AC-2026-${nextNum}`;
    const newItem: Barang = {
      id: `brg-${Date.now()}`,
      kodeBarang,
      namaBarang: input.namaBarang.trim(),
      kategoriId: input.kategoriId,
      deskripsi: input.deskripsi.trim(),
      foto: input.foto,
      tanggalDitemukan: input.tanggalDitemukan,
      lokasiDitemukan: input.lokasiDitemukan.trim(),
      titikPengambilanId: input.titikPengambilanId,
      status: 'Tersimpan',
      dicatatOlehId: currentUser?.id ?? 'usr-ptg-1',
      dicatatOlehNama: currentUser?.nama ?? 'Petugas Pos',
      dibuatPada: new Date().toISOString(),
    };
    setItems((prev) => [newItem, ...prev]);
    const locName =
      locations.find((l) => l.id === input.titikPengambilanId)?.nama ??
      input.titikPengambilanId;
    appendLog(
      'Pendataan Barang Temuan',
      `Mencatat ${kodeBarang} (${newItem.namaBarang}) di pos ${locName}.`,
      'pendataan'
    );
    pushToast(
      'success',
      'Barang Temuan Disimpan',
      `${newItem.namaBarang} kini tampil di katalog publik.`
    );
    return newItem;
  };

  const updateItem = (id: string, patch: Partial<Omit<Barang, 'id' | 'kodeBarang'>>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    const target = items.find((i) => i.id === id);
    if (target) {
      appendLog(
        'Pembaruan Data Barang',
        `Memperbarui informasi ${target.kodeBarang} (${patch.namaBarang ?? target.namaBarang}).`,
        'moderasi'
      );
    }
    pushToast('success', 'Data Barang Diperbarui');
  };

  const updateItemStatus = (id: string, status: StatusBarang) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    const target = items.find((i) => i.id === id);
    if (target) {
      appendLog(
        'Perubahan Status Barang',
        `Status ${target.kodeBarang} diubah menjadi ${status}.`,
        'moderasi'
      );
    }
    pushToast('success', `Status diubah menjadi ${status}`);
  };

  const deleteItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      appendLog(
        'Penghapusan Data Barang',
        `Menghapus data ${target.kodeBarang} (${target.namaBarang}).`,
        'moderasi'
      );
    }
    pushToast('info', 'Data Barang Dihapus');
  };

  const serahkanBarang = (input: HandoverInput): Barang | null => {
    const target = items.find((i) => i.id === input.barangId);
    if (!target) return null;

    const now = new Date().toISOString();
    const penyerahan: DataPenyerahan = {
      namaPenerima: input.namaPenerima.trim(),
      nimAtauIdentitas: input.nimAtauIdentitas.trim(),
      catatanVerifikasi: input.catatanVerifikasi.trim(),
      ktmTerverifikasi: input.ktmTerverifikasi,
      fotoDokumentasi: input.fotoDokumentasi,
      tanggalSerahTerima: now,
      diserahkanOlehId: currentUser?.id ?? 'usr-ptg-1',
      diserahkanOlehNama: currentUser?.nama ?? 'Petugas Pos',
      izinPublikasiFoto: input.izinPublikasiFoto,
    };

    const updated: Barang = {
      ...target,
      status: 'Sudah Diambil',
      penyerahan,
    };

    setItems((prev) => prev.map((item) => (item.id === input.barangId ? updated : item)));

    // Otomatis selesaikan klaim terkait agar Dashboard User ikut terbarui
    setClaims((prev) =>
      prev.map((c) => {
        const isMatched = input.klaimId
          ? c.id === input.klaimId
          : c.barangId === input.barangId && c.status !== 'Ditolak' && c.status !== 'Selesai';
        if (!isMatched) return c;
        return {
          ...c,
          status: 'Selesai',
          dibacaPetugas: true,
          diperbaruiPada: now,
          catatanPetugas: `Barang telah diserahkan kepada ${penyerahan.namaPenerima} pada pos ${
            getLocationById(target.titikPengambilanId).nama
          }.`,
          riwayatStatus: [
            ...c.riwayatStatus,
            {
              status: 'Selesai',
              waktu: now,
              olehNama: penyerahan.diserahkanOlehNama,
              catatan: 'Serah terima barang dikonfirmasi dan didokumentasikan.',
            },
          ],
        };
      })
    );

    appendLog(
      'Penyerahan Barang Otomatis',
      `${target.kodeBarang} (${target.namaBarang}) diserahkan kepada ${penyerahan.namaPenerima} dan otomatis dipindahkan ke halaman Barang Sudah Diambil.`,
      'penyerahan'
    );
    pushToast(
      'success',
      'Penyerahan Dikonfirmasi!',
      `${target.namaBarang} otomatis dipindahkan ke halaman Barang Sudah Diambil.`
    );
    return updated;
  };

  const toggleArchivePrivacy = (barangId: string, izinPublikasiFoto: boolean) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === barangId && item.penyerahan
          ? {
              ...item,
              penyerahan: { ...item.penyerahan, izinPublikasiFoto },
            }
          : item
      )
    );
    const target = items.find((i) => i.id === barangId);
    if (target) {
      appendLog(
        'Pengaturan Privasi Foto Arsip',
        `Izin publikasi foto arsip ${target.kodeBarang} diubah menjadi ${
          izinPublikasiFoto ? 'Terbuka dengan Persetujuan' : 'Disamarkan (Privat)'
        }.`,
        'moderasi'
      );
    }
    pushToast(
      'success',
      'Pengaturan Privasi Diperbarui',
      izinPublikasiFoto
        ? 'Foto dokumentasi diizinkan tampil di galeri publik.'
        : 'Foto dokumentasi disamarkan pada tampilan publik.'
    );
  };

  const addCategory = (nama: string): { ok: boolean; error?: string } => {
    const clean = nama.trim();
    if (!clean) return { ok: false, error: 'Nama kategori tidak boleh kosong.' };
    if (categories.some((c) => c.nama.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: 'Kategori dengan nama tersebut sudah ada.' };
    }
    const newCat: Kategori = { id: `kat-${Date.now()}`, nama: clean };
    setCategories((prev) => [...prev, newCat]);
    appendLog('Penambahan Kategori', `Menambahkan kategori barang "${clean}".`, 'moderasi');
    pushToast('success', 'Kategori Ditambahkan', clean);
    return { ok: true };
  };

  const updateCategory = (id: string, nama: string): { ok: boolean; error?: string } => {
    const clean = nama.trim();
    if (!clean) return { ok: false, error: 'Nama kategori tidak boleh kosong.' };
    if (categories.some((c) => c.id !== id && c.nama.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: 'Nama kategori sudah digunakan.' };
    }
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, nama: clean } : c)));
    appendLog('Pembaruan Kategori', `Mengubah nama kategori menjadi "${clean}".`, 'moderasi');
    pushToast('success', 'Kategori Diperbarui');
    return { ok: true };
  };

  const deleteCategory = (id: string): { ok: boolean; error?: string } => {
    const inUse = items.some((i) => i.kategoriId === id);
    if (inUse) {
      return {
        ok: false,
        error: 'Kategori tidak dapat dihapus karena masih digunakan oleh data barang.',
      };
    }
    const target = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (target) {
      appendLog('Penghapusan Kategori', `Menghapus kategori "${target.nama}".`, 'moderasi');
    }
    pushToast('info', 'Kategori Dihapus');
    return { ok: true };
  };

  const addOfficer = (input: NewOfficerInput): { ok: boolean; error?: string } => {
    const emailClean = input.email.trim().toLowerCase();
    if (
      !input.nama.trim() ||
      !emailClean ||
      !input.noTelepon.trim() ||
      input.password.length < 6
    ) {
      return {
        ok: false,
        error: 'Lengkapi seluruh data petugas (kata sandi minimal 6 karakter).',
      };
    }
    if (users.some((u) => u.email.toLowerCase() === emailClean)) {
      return { ok: false, error: 'Email sudah terdaftar di sistem.' };
    }
    const newOfficer: User = {
      id: `usr-ptg-${Date.now()}`,
      nama: input.nama.trim(),
      email: emailClean,
      noTelepon: input.noTelepon.trim(),
      password: input.password,
      peran: 'petugas',
      aktif: true,
      titikPengambilanId: input.titikPengambilanId,
      authProvider: 'local',
      profilLengkap: true,
    };
    setUsers((prev) => [...prev, newOfficer]);
    const locName =
      locations.find((l) => l.id === input.titikPengambilanId)?.nama ??
      input.titikPengambilanId;
    appendLog(
      'Penambahan Akun Petugas Pos',
      `Menambahkan petugas ${newOfficer.nama} pada pos ${locName}.`,
      'pengguna'
    );
    pushToast(
      'success',
      'Akun Petugas Ditambahkan',
      `${newOfficer.nama} ditempatkan di ${locName}.`
    );
    return { ok: true };
  };

  const updateUserRoleAndLocation = (
    userId: string,
    peran: Role,
    titikPengambilanId?: LokasiId
  ) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              peran,
              titikPengambilanId:
                peran === 'petugas'
                  ? titikPengambilanId ?? u.titikPengambilanId ?? 'upt-lab'
                  : undefined,
            }
          : u
      )
    );
    const target = users.find((u) => u.id === userId);
    if (target) {
      appendLog(
        'Perubahan Peran Pengguna',
        `Mengubah peran ${target.nama} menjadi ${peran}.`,
        'pengguna'
      );
    }
    pushToast('success', 'Peran Pengguna Diperbarui');
  };

  const toggleUserActive = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextAktif = !target.aktif;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, aktif: nextAktif } : u))
    );
    appendLog(
      'Status Akun Pengguna',
      `Akun ${target.nama} diubah menjadi ${nextAktif ? 'Aktif' : 'Nonaktif'}.`,
      'pengguna'
    );
    pushToast('info', `Akun ${nextAktif ? 'Diaktifkan' : 'Dinonaktifkan'}`, target.nama);
  };

  const resetUserPassword = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: 'password123' } : u))
    );
    appendLog(
      'Reset Kata Sandi',
      `Kata sandi ${target.nama} direset ke kata sandi standar demonstrasi.`,
      'pengguna'
    );
    pushToast(
      'success',
      'Kata Sandi Direset',
      `Kata sandi baru untuk ${target.nama}: password123`
    );
  };

  const updateLocationDetails = (
    id: LokasiId,
    patch: Pick<TitikPengambilan, 'lokasi' | 'jamOperasional' | 'keterangan'>
  ) => {
    setLocations((prev) =>
      prev.map((loc) => (loc.id === id ? { ...loc, ...patch } : loc))
    );
    const target = locations.find((l) => l.id === id);
    appendLog(
      'Pembaruan Informasi Lokasi Pos',
      `Memperbarui detail operasional pos ${target?.nama ?? id}.`,
      'sistem'
    );
    pushToast('success', 'Informasi Lokasi Pos Diperbarui');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);
    setItems(INITIAL_ITEMS);
    setCategories(INITIAL_CATEGORIES);
    setUsers(INITIAL_USERS);
    setLocations(OFFICIAL_LOCATIONS);
    setClaims(INITIAL_CLAIMS);
    setConversations(INITIAL_CONVERSATIONS);
    setLogs(INITIAL_LOGS);
    setCurrentUserId('');
    setRoute('beranda');
    setCatalogQuery('');
    setCatalogCategory('semua');
    setCatalogLocation('semua');
    pushToast('info', 'Data Demo Direset', 'Seluruh data kembali ke kondisi awal demonstrasi.');
  };

  const getLocationById = (id: LokasiId) =>
    locations.find((l) => l.id === id) ?? locations[0];

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.nama ?? 'Lainnya';

  const getUnreadOfficerClaimsCount = (lokasiId?: LokasiId) => {
    const pos = lokasiId ?? currentUser?.titikPengambilanId;
    return claims.filter((c) => {
      if (c.dibacaPetugas) return false;
      const item = items.find((i) => i.id === c.barangId);
      if (!item) return false;
      return pos ? item.titikPengambilanId === pos : true;
    }).length;
  };

  const getUnreadChatCount = () => {
    if (!currentUser) return 0;
    if (currentUser.peran === 'mahasiswa') {
      return conversations
        .filter((c) => c.userId === currentUser.id)
        .reduce((acc, c) => acc + c.belumDibacaUser, 0);
    }
    if (currentUser.peran === 'petugas') {
      return conversations
        .filter(
          (c) =>
            !currentUser.titikPengambilanId ||
            c.titikPengambilanId === currentUser.titikPengambilanId
        )
        .reduce((acc, c) => acc + c.belumDibacaPetugas, 0);
    }
    return conversations.reduce((acc, c) => acc + c.belumDibacaPetugas, 0);
  };

  return (
    <AppContext.Provider
      value={{
        items,
        categories,
        users,
        locations,
        claims,
        conversations,
        logs,
        currentUser,
        route,
        catalogQuery,
        catalogCategory,
        catalogLocation,
        toasts,
        pendingAction,
        activeClaimBarangId,
        activeChatId,
        userDashboardTab,
        setRoute,
        setActiveClaimBarangId,
        setActiveChatId,
        setUserDashboardTab,
        clearPendingAction,
        navigateToCatalog,
        setCatalogFilters,
        pushToast,
        dismissToast,
        switchDemoRole,
        login,
        registerUser,
        completeGoogleLogin,
        completeUserProfile,
        updateUserProfile,
        logout,
        startClaimFlow,
        startChatFlow,
        submitClaim,
        markClaimReadByOfficer,
        updateClaimStatus,
        openOrCreateConversation,
        sendChatMessage,
        markConversationRead,
        addFoundItem,
        updateItem,
        updateItemStatus,
        deleteItem,
        serahkanBarang,
        toggleArchivePrivacy,
        addCategory,
        updateCategory,
        deleteCategory,
        addOfficer,
        updateUserRoleAndLocation,
        toggleUserActive,
        resetUserPassword,
        updateLocationDetails,
        resetDemoData,
        getLocationById,
        getCategoryName,
        getUnreadOfficerClaimsCount,
        getUnreadChatCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider');
  return ctx;
}
