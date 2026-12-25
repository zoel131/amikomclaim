import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AktivitasLog,
  Barang,
  Kategori,
  Klaim,
  LaporanPenemuan,
  LokasiId,
  PageRoute,
  PendingAction,
  Percakapan,
  Role,
  StatusBarang,
  StatusKlaim,
  StatusLaporanPenemuan,
  StatusPercakapan,
  TitikPengambilan,
  ToastMessage,
  User,
} from '../types';
import { INITIAL_CATEGORIES, OFFICIAL_LOCATIONS } from '../data/seedData';
import { apiRequest, getOrCreateGuestSessionId } from '../services/api';

const PENDING_ACTION_KEY = 'amikomclaim_pending_action';
const GUEST_NAME_KEY = 'amikomclaim_guest_name';

function loadInitialGuestName(): string {
  try {
    return localStorage.getItem(GUEST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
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
  noTelepon?: string;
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
  identitasKampus?: string;
  kontakPengklaim?: string;
  informasiTambahan?: string;
}

export interface GoogleUserPayload {
  email: string;
  nama: string;
  googleSub: string;
  existingUser?: User;
  needsProfile?: boolean;
}

export type OfficerTab =
  | 'ringkasan'
  | 'verifikasi-penerimaan'
  | 'klaim'
  | 'catat'
  | 'kelola'
  | 'penyerahan';

export type UserDashboardTab = 'klaim' | 'laporan' | 'chat' | 'profil';

export type AdminTab =
  | 'statistik'
  | 'laporan'
  | 'chat'
  | 'barang'
  | 'arsip'
  | 'pengguna'
  | 'kategori'
  | 'lokasi'
  | 'aktivitas';

export interface SubmitFoundReportInput {
  reporterName?: string;
  reporterNim?: string;
  reporterPhone?: string;
  reporterEmail?: string;
  itemName: string;
  categoryId: string;
  description: string;
  photoUrl: string;
  foundDate: string;
  foundLocation: string;
  chronology?: string;
  destinationLocationId: LokasiId;
  statementConfirmed: boolean;
}

export interface GeneralConversationOptions {
  topik?: string;
  titikPengambilanId?: LokasiId;
  namaPengirim?: string;
  targetUserId?: string;
  forceNew?: boolean;
}

interface BootstrapResponse {
  ok: boolean;
  data: {
    currentUser: User | null;
    items: Barang[];
    categories: Kategori[];
    locations: TitikPengambilan[];
    claims: Klaim[];
    conversations: Percakapan[];
    foundReports: LaporanPenemuan[];
    users: User[];
    logs: AktivitasLog[];
    demoMode: boolean;
  };
}

interface AppContextValue {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
  claims: Klaim[];
  conversations: Percakapan[];
  foundReports: LaporanPenemuan[];
  logs: AktivitasLog[];
  currentUser: User | null;
  demoMode: boolean;
  guestSessionId: string;
  guestName: string;
  setGuestName: (name: string) => void;
  globalChatOpen: boolean;
  setGlobalChatOpen: (open: boolean) => void;
  route: PageRoute;
  catalogQuery: string;
  catalogCategory: string;
  catalogLocation: string;
  toasts: ToastMessage[];
  pendingAction: PendingAction | null;
  activeClaimBarangId: string | null;
  activeChatId: string | null;
  userDashboardTab: UserDashboardTab;
  officerDashboardTab: OfficerTab;
  adminDashboardTab: AdminTab;
  setRoute: (route: PageRoute) => void;
  setActiveClaimBarangId: (id: string | null) => void;
  setActiveChatId: (id: string | null) => void;
  setUserDashboardTab: (tab: UserDashboardTab) => void;
  setOfficerDashboardTab: (tab: OfficerTab) => void;
  setAdminDashboardTab: (tab: AdminTab) => void;
  clearPendingAction: () => void;
  navigateToCatalog: (opts?: { query?: string; category?: string; location?: string }) => void;
  setCatalogFilters: (opts: { query?: string; category?: string; location?: string }) => void;
  pushToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  switchDemoRole: (role: Role | 'guest', lokasiId?: LokasiId) => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (input: RegisterUserInput) => Promise<{ ok: boolean; error?: string }>;
  completeGoogleLogin: (payload: GoogleUserPayload) => Promise<{ needsProfile: boolean }>;
  triggerDemoGoogleLogin: () => Promise<void>;
  completeUserProfile: (input: {
    nama: string;
    nim: string;
    noTelepon?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateUserProfile: (input: {
    nama: string;
    nim: string;
    noTelepon?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  startClaimFlow: (barangId: string) => void;
  submitClaim: (
    input: SubmitClaimInput
  ) => Promise<{ ok: boolean; error?: string; klaim?: Klaim }>;
  markClaimReadByOfficer: (klaimId: string) => Promise<void>;
  updateClaimStatus: (
    klaimId: string,
    status: StatusKlaim,
    catatanPetugas?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  openOrCreateGeneralConversation: (
    opts?: GeneralConversationOptions
  ) => Promise<Percakapan | null>;
  sendChatMessage: (
    percakapanId: string,
    isi: string
  ) => Promise<{ ok: boolean; error?: string }>;
  markConversationRead: (percakapanId: string) => Promise<void>;
  updateConversationStatus: (
    percakapanId: string,
    status: StatusPercakapan
  ) => Promise<{ ok: boolean; error?: string }>;
  submitFoundReport: (
    input: SubmitFoundReportInput
  ) => Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }>;
  trackFoundReport: (
    reportCode: string,
    contact: string
  ) => Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }>;
  markReportRead: (reportId: string) => Promise<void>;
  confirmReceiveReport: (
    reportId: string,
    note?: string
  ) => Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan; item?: Barang }>;
  rejectFoundReport: (
    reportId: string,
    reason: string,
    status?: 'Ditolak' | 'Perlu Perbaikan'
  ) => Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }>;
  moderateFoundReport: (
    reportId: string,
    patch: { status?: StatusLaporanPenemuan; adminNote?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  refreshStateFromStorage: () => Promise<void>;
  addFoundItem: (input: NewItemInput) => Promise<Barang | null>;
  updateItem: (
    id: string,
    patch: Partial<Omit<Barang, 'id' | 'kodeBarang'>>
  ) => Promise<void>;
  updateItemStatus: (id: string, status: StatusBarang) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  serahkanBarang: (input: HandoverInput) => Promise<Barang | null>;
  toggleArchivePrivacy: (barangId: string, izinPublikasiFoto: boolean) => Promise<void>;
  addCategory: (nama: string) => Promise<{ ok: boolean; error?: string }>;
  updateCategory: (id: string, nama: string) => Promise<{ ok: boolean; error?: string }>;
  deleteCategory: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addOfficer: (input: NewOfficerInput) => Promise<{ ok: boolean; error?: string }>;
  updateUserRoleAndLocation: (
    userId: string,
    peran: Role,
    titikPengambilanId?: LokasiId
  ) => Promise<void>;
  toggleUserActive: (userId: string) => Promise<void>;
  resetUserPassword: (userId: string) => Promise<void>;
  updateLocationDetails: (
    id: LokasiId,
    patch: Pick<TitikPengambilan, 'lokasi' | 'jamOperasional' | 'keterangan'>
  ) => Promise<void>;
  resetDemoData: () => Promise<void>;
  getLocationById: (id: LokasiId) => TitikPengambilan;
  getCategoryName: (id: string) => string;
  getUnreadOfficerClaimsCount: (lokasiId?: LokasiId) => number;
  getUnreadOfficerReportsCount: (lokasiId?: LokasiId) => number;
  getUnreadAdminReportsCount: () => number;
  getUnreadChatCount: () => number;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<Barang[]>([]);
  const [categories, setCategories] = useState<Kategori[]>(INITIAL_CATEGORIES);
  const [users, setUsers] = useState<User[]>([]);
  const [locations, setLocations] = useState<TitikPengambilan[]>(OFFICIAL_LOCATIONS);
  const [claims, setClaims] = useState<Klaim[]>([]);
  const [conversations, setConversations] = useState<Percakapan[]>([]);
  const [foundReports, setFoundReports] = useState<LaporanPenemuan[]>([]);
  const [logs, setLogs] = useState<AktivitasLog[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [route, setRoute] = useState<PageRoute>('beranda');
  const [catalogQuery, setCatalogQuery] = useState<string>('');
  const [catalogCategory, setCatalogCategory] = useState<string>('semua');
  const [catalogLocation, setCatalogLocation] = useState<string>('semua');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingAction, setPendingActionState] = useState<PendingAction | null>(() =>
    loadPendingAction()
  );
  const [activeClaimBarangId, setActiveClaimBarangId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [userDashboardTab, setUserDashboardTab] = useState<UserDashboardTab>('klaim');
  const [officerDashboardTab, setOfficerDashboardTab] = useState<OfficerTab>('ringkasan');
  const [adminDashboardTab, setAdminDashboardTab] = useState<AdminTab>('statistik');
  const [guestSessionId] = useState<string>(() => getOrCreateGuestSessionId());
  const [guestName, setGuestNameState] = useState<string>(() => loadInitialGuestName());
  const [globalChatOpen, setGlobalChatOpen] = useState<boolean>(false);

  const setGuestName = (name: string) => {
    setGuestNameState(name);
    try {
      localStorage.setItem(GUEST_NAME_KEY, name);
    } catch {
      // Abaikan error penyimpanan
    }
  };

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

  const refreshBootstrap = async (): Promise<BootstrapResponse['data'] | null> => {
    const res = await apiRequest<BootstrapResponse>('/api/bootstrap');
    if (!res.ok || !res.data?.data) {
      if (res.error) {
        pushToast('error', 'Koneksi Backend MySQL', res.error);
      }
      return null;
    }
    const d = res.data.data;
    setCurrentUser(d.currentUser);
    setItems(d.items);
    setCategories(d.categories);
    setLocations(d.locations.length > 0 ? d.locations : OFFICIAL_LOCATIONS);
    setClaims(d.claims);
    setConversations(d.conversations);
    setFoundReports(d.foundReports ?? []);
    setUsers(d.users);
    setLogs(d.logs);
    setDemoMode(d.demoMode);
    return d;
  };

  const refreshStateFromStorage = async () => {
    await refreshBootstrap();
  };

  useEffect(() => {
    void refreshBootstrap();
  }, []);

  const navigateToCatalog = (opts?: {
    query?: string;
    category?: string;
    location?: string;
  }) => {
    setCatalogQuery(opts?.query ?? '');
    setCatalogCategory(opts?.category ?? 'semua');
    setCatalogLocation(opts?.location ?? 'semua');
    setRoute('katalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setCatalogFilters = (opts: {
    query?: string;
    category?: string;
    location?: string;
  }) => {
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
    }
  };

  const switchDemoRole = async (role: Role | 'guest', lokasiId?: LokasiId) => {
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);

    const res = await apiRequest<{ ok: boolean; user: User | null }>(
      '/api/auth/demo-switch',
      {
        method: 'POST',
        body: JSON.stringify({ role, lokasiId }),
      }
    );
    if (!res.ok) {
      pushToast('error', 'Gagal Ganti Peran', res.error);
      return;
    }

    const d = await refreshBootstrap();
    if (role === 'guest' || !d?.currentUser) {
      setRoute('beranda');
      pushToast('info', 'Mode Pengunjung Publik', 'Katalog terbuka tanpa perlu masuk akun.');
      return;
    }

    const target = d.currentUser;
    if (target.peran === 'mahasiswa') {
      setUserDashboardTab('klaim');
      setRoute('user');
    } else if (target.peran === 'petugas') {
      setOfficerDashboardTab('ringkasan');
      setRoute('petugas');
    } else {
      setRoute('admin');
    }
    pushToast(
      'info',
      `Beralih ke mode ${
        target.peran === 'mahasiswa'
          ? 'User'
          : target.peran === 'petugas'
            ? 'Petugas Pos'
            : 'Administrator'
      }`,
      `Aktif sebagai ${target.nama}`
    );
  };

  const login = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok || !res.data?.user) {
      return { ok: false, error: res.error ?? 'Email atau kata sandi tidak sesuai.' };
    }

    const d = await refreshBootstrap();
    const loggedInUser = d?.currentUser ?? res.data.user;
    pushToast('success', 'Berhasil Masuk', `Selamat datang, ${loggedInUser.nama}.`);

    if (loggedInUser.peran === 'mahasiswa' && loggedInUser.profilLengkap === false) {
      setRoute('lengkapi-profil');
    } else {
      resumePendingAfterAuth(loggedInUser);
    }
    return { ok: true };
  };

  const registerUser = async (
    input: RegisterUserInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok || !res.data?.user) {
      return { ok: false, error: res.error ?? 'Gagal mendaftarkan akun User.' };
    }

    const d = await refreshBootstrap();
    const newUser = d?.currentUser ?? res.data.user;
    pushToast('success', 'Registrasi Berhasil', `Akun User ${newUser.nama} aktif.`);
    resumePendingAfterAuth(newUser);
    return { ok: true };
  };

  const completeGoogleLogin = async (
    payload: GoogleUserPayload
  ): Promise<{ needsProfile: boolean }> => {
    const d = await refreshBootstrap();
    const user = payload.existingUser ?? d?.currentUser;
    if (!user) {
      return { needsProfile: false };
    }
    const needsProfile =
      payload.needsProfile ??
      (user.peran === 'mahasiswa' && (!user.nim?.trim() || user.profilLengkap === false));
    if (needsProfile) {
      setRoute('lengkapi-profil');
      pushToast(
        'info',
        'Lengkapi Profil User',
        'Mohon lengkapi identitas kampus / NIM sebelum melanjutkan.'
      );
      return { needsProfile: true };
    }
    pushToast('success', 'Login Google Berhasil', `Selamat datang, ${user.nama}.`);
    resumePendingAfterAuth(user);
    return { needsProfile: false };
  };

  const triggerDemoGoogleLogin = async () => {
    const res = await apiRequest<{ ok: boolean; user: User; needsProfile: boolean }>(
      '/api/auth/demo-google',
      {
        method: 'POST',
        body: JSON.stringify({
          email: `user.google.${Date.now().toString().slice(-4)}@gmail.com`,
          nama: 'Pengguna Google Demo',
          googleSub: `demo-sub-${Date.now()}`,
        }),
      }
    );
    if (!res.ok || !res.data?.user) {
      pushToast('error', 'Gagal Login Google Demo', res.error);
      return;
    }
    await completeGoogleLogin({
      email: res.data.user.email,
      nama: res.data.user.nama,
      googleSub: res.data.user.googleSub ?? '',
      existingUser: res.data.user,
      needsProfile: res.data.needsProfile,
    });
  };

  const completeUserProfile = async (input: {
    nama: string;
    nim: string;
    noTelepon?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    if (!res.ok || !res.data?.user) {
      return { ok: false, error: res.error ?? 'Gagal menyimpan profil.' };
    }
    const d = await refreshBootstrap();
    const updatedUser = d?.currentUser ?? res.data.user;
    pushToast('success', 'Profil User Lengkap', 'Data profil Anda disimpan ke MySQL.');
    resumePendingAfterAuth(updatedUser);
    return { ok: true };
  };

  const updateUserProfile = async (input: {
    nama: string;
    nim: string;
    noTelepon?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Gagal memperbarui profil.' };
    }
    await refreshBootstrap();
    pushToast('success', 'Profil Diperbarui');
    return { ok: true };
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);
    await refreshBootstrap();
    setRoute('beranda');
    pushToast('info', 'Anda Telah Keluar', 'Anda sekarang berada di tampilan publik.');
  };

  const startClaimFlow = (barangId: string) => {
    const item = items.find((i) => i.id === barangId);
    if (!item || item.status !== 'Tersimpan') {
      pushToast(
        'error',
        'Barang Tidak Tersedia',
        'Barang ini sudah diambil atau tidak tersedia untuk diklaim.'
      );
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
    if (!currentUser.nim?.trim()) {
      setPendingAction({ type: 'claim', barangId });
      setRoute('lengkapi-profil');
      pushToast(
        'info',
        'NIM Wajib Diisi',
        'Lengkapi NIM / Identitas Kampus di profil Anda sebelum mengajukan klaim.'
      );
      return;
    }
    setActiveClaimBarangId(barangId);
  };

  const openOrCreateGeneralConversation = async (
    opts?: GeneralConversationOptions
  ): Promise<Percakapan | null> => {
    if (!currentUser && opts?.namaPengirim?.trim()) {
      setGuestName(opts.namaPengirim.trim());
    }
    const res = await apiRequest<{ ok: boolean; conversation: Percakapan }>('/api/chats', {
      method: 'POST',
      body: JSON.stringify({
        topik: opts?.topik,
        titikPengambilanId: opts?.titikPengambilanId,
        namaPengirim: opts?.namaPengirim?.trim() || guestName.trim() || undefined,
        targetUserId: opts?.targetUserId,
        forceNew: opts?.forceNew,
      }),
    });
    if (!res.ok || !res.data?.conversation) {
      if (res.error) pushToast('error', 'Chat Umum', res.error);
      return null;
    }
    const conv = res.data.conversation;
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === conv.id);
      return exists ? prev.map((c) => (c.id === conv.id ? conv : c)) : [conv, ...prev];
    });
    return conv;
  };

  const submitClaim = async (
    input: SubmitClaimInput
  ): Promise<{ ok: boolean; error?: string; klaim?: Klaim }> => {
    const res = await apiRequest<{ ok: boolean; klaim: Klaim }>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok || !res.data?.klaim) {
      return { ok: false, error: res.error ?? 'Gagal mengirim pengajuan klaim.' };
    }
    setActiveClaimBarangId(null);
    await refreshBootstrap();

    const item = items.find((i) => i.id === input.barangId);
    const locName = item ? getLocationById(item.titikPengambilanId).nama : 'Pos Resmi';
    pushToast(
      'success',
      'Klaim Berhasil Dikirim',
      `Petugas pos ${locName} menerima notifikasi klaim ${res.data.klaim.kodeKlaim}.`
    );
    return { ok: true, klaim: res.data.klaim };
  };

  const markClaimReadByOfficer = async (klaimId: string) => {
    setClaims((prev) =>
      prev.map((c) => (c.id === klaimId ? { ...c, dibacaPetugas: true } : c))
    );
    await apiRequest(`/api/claims/${encodeURIComponent(klaimId)}/read`, {
      method: 'PATCH',
    });
  };

  const updateClaimStatus = async (
    klaimId: string,
    status: StatusKlaim,
    catatanPetugas?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest(
      `/api/claims/${encodeURIComponent(klaimId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, catatanPetugas }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Gagal memperbarui status klaim.' };
    }
    const target = claims.find((c) => c.id === klaimId);
    await refreshBootstrap();
    pushToast(
      'success',
      'Status Klaim Diperbarui',
      `${target?.kodeKlaim ?? 'Klaim'} → ${status}`
    );
    return { ok: true };
  };

  const sendChatMessage = async (
    percakapanId: string,
    isi: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; conversation: Percakapan }>(
      `/api/chats/${encodeURIComponent(percakapanId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({
          isi,
          senderName: !currentUser ? guestName.trim() || undefined : undefined,
        }),
      }
    );
    if (!res.ok || !res.data?.conversation) {
      return { ok: false, error: res.error ?? 'Gagal mengirim pesan chat.' };
    }
    const updated = res.data.conversation;
    setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    return { ok: true };
  };

  const markConversationRead = async (percakapanId: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== percakapanId) return c;
        if (!currentUser || currentUser.peran === 'mahasiswa') {
          return { ...c, belumDibacaUser: 0 };
        }
        return { ...c, belumDibacaPetugas: 0 };
      })
    );
    await apiRequest(`/api/chats/${encodeURIComponent(percakapanId)}/read`, {
      method: 'PATCH',
    });
  };

  const updateConversationStatus = async (
    percakapanId: string,
    status: StatusPercakapan
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest<{ ok: boolean; status: StatusPercakapan }>(
      `/api/chats/${encodeURIComponent(percakapanId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    if (!res.ok) {
      pushToast('error', 'Gagal Memperbarui Status Chat', res.error);
      return { ok: false, error: res.error };
    }
    setConversations((prev) =>
      prev.map((c) => (c.id === percakapanId ? { ...c, status } : c))
    );
    pushToast(
      'success',
      status === 'Selesai' ? 'Percakapan Ditandai Selesai' : 'Percakapan Dibuka Kembali'
    );
    return { ok: true };
  };

  const submitFoundReport = async (
    input: SubmitFoundReportInput
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }> => {
    const res = await apiRequest<{ ok: boolean; report: LaporanPenemuan }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok || !res.data?.report) {
      return { ok: false, error: res.error ?? 'Gagal mengirim laporan penemuan.' };
    }
    await refreshBootstrap();
    const destName = getLocationById(input.destinationLocationId).nama;
    pushToast(
      'success',
      'Laporan Berhasil Dikirim',
      `Kode ${res.data.report.reportCode} diteruskan ke ${destName}. Silakan bawa barang fisik ke Pos tujuan.`
    );
    return { ok: true, report: res.data.report };
  };

  const trackFoundReport = async (
    reportCode: string,
    contact: string
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }> => {
    const res = await apiRequest<{ ok: boolean; report: LaporanPenemuan }>(
      '/api/reports/track',
      {
        method: 'POST',
        body: JSON.stringify({ reportCode, contact }),
      }
    );
    if (!res.ok || !res.data?.report) {
      return { ok: false, error: res.error ?? 'Laporan tidak ditemukan.' };
    }
    return { ok: true, report: res.data.report };
  };

  const markReportRead = async (reportId: string) => {
    setFoundReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        if (currentUser?.peran === 'petugas') return { ...r, readByOfficer: true };
        if (currentUser?.peran === 'admin') return { ...r, readByAdmin: true };
        return r;
      })
    );
    await apiRequest(`/api/reports/${encodeURIComponent(reportId)}/read`, {
      method: 'PATCH',
    });
  };

  const confirmReceiveReport = async (
    reportId: string,
    note?: string
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan; item?: Barang }> => {
    const res = await apiRequest<{
      ok: boolean;
      report: LaporanPenemuan;
      item: Barang;
    }>(`/api/reports/${encodeURIComponent(reportId)}/receive`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
    if (!res.ok || !res.data?.item) {
      pushToast('error', 'Gagal Konfirmasi Penerimaan', res.error);
      return { ok: false, error: res.error };
    }
    await refreshBootstrap();
    pushToast(
      'success',
      'Barang Diterima Pos!',
      `${res.data.item.namaBarang} resmi masuk katalog publik (${res.data.item.kodeBarang}).`
    );
    return { ok: true, report: res.data.report, item: res.data.item };
  };

  const rejectFoundReport = async (
    reportId: string,
    reason: string,
    status: 'Ditolak' | 'Perlu Perbaikan' = 'Ditolak'
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }> => {
    const res = await apiRequest<{ ok: boolean; report: LaporanPenemuan }>(
      `/api/reports/${encodeURIComponent(reportId)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, status }),
      }
    );
    if (!res.ok) {
      pushToast('error', 'Gagal Memperbarui Laporan', res.error);
      return { ok: false, error: res.error };
    }
    await refreshBootstrap();
    pushToast(
      'info',
      status === 'Perlu Perbaikan' ? 'Ditandai Perlu Perbaikan' : 'Penerimaan Ditolak'
    );
    return { ok: true, report: res.data?.report };
  };

  const moderateFoundReport = async (
    reportId: string,
    patch: { status?: StatusLaporanPenemuan; adminNote?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest(`/api/reports/${encodeURIComponent(reportId)}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Menyimpan Catatan', res.error);
      return { ok: false, error: res.error };
    }
    await refreshBootstrap();
    pushToast('success', 'Pengawasan Laporan Disimpan');
    return { ok: true };
  };

  const addFoundItem = async (input: NewItemInput): Promise<Barang | null> => {
    const res = await apiRequest<{ ok: boolean; item: Barang }>('/api/items', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok || !res.data?.item) {
      pushToast('error', 'Gagal Menyimpan Barang', res.error);
      return null;
    }
    await refreshBootstrap();
    pushToast(
      'success',
      'Barang Temuan Disimpan',
      `${res.data.item.namaBarang} kini tampil di katalog publik.`
    );
    return res.data.item;
  };

  const updateItem = async (
    id: string,
    patch: Partial<Omit<Barang, 'id' | 'kodeBarang'>>
  ) => {
    const res = await apiRequest(`/api/items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Memperbarui Barang', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast('success', 'Data Barang Diperbarui');
  };

  const updateItemStatus = async (id: string, status: StatusBarang) => {
    const res = await apiRequest(`/api/items/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Mengubah Status', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast('success', `Status diubah menjadi ${status}`);
  };

  const deleteItem = async (id: string) => {
    const res = await apiRequest(`/api/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Menghapus Barang', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast('info', 'Data Barang Dihapus');
  };

  const serahkanBarang = async (input: HandoverInput): Promise<Barang | null> => {
    const res = await apiRequest<{ ok: boolean; item: Barang }>(
      `/api/items/${encodeURIComponent(input.barangId)}/handover`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    if (!res.ok || !res.data?.item) {
      pushToast('error', 'Gagal Konfirmasi Penyerahan', res.error);
      return null;
    }
    await refreshBootstrap();
    pushToast(
      'success',
      'Penyerahan Dikonfirmasi!',
      `${res.data.item.namaBarang} otomatis dipindahkan ke halaman Barang Sudah Diambil.`
    );
    return res.data.item;
  };

  const toggleArchivePrivacy = async (
    barangId: string,
    izinPublikasiFoto: boolean
  ) => {
    const res = await apiRequest(`/api/items/${encodeURIComponent(barangId)}/privacy`, {
      method: 'PATCH',
      body: JSON.stringify({ izinPublikasiFoto }),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Mengubah Privasi', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast(
      'success',
      'Pengaturan Privasi Diperbarui',
      izinPublikasiFoto
        ? 'Foto dokumentasi diizinkan tampil di galeri publik.'
        : 'Foto dokumentasi disamarkan pada tampilan publik.'
    );
  };

  const addCategory = async (
    nama: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ nama }),
    });
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    pushToast('success', 'Kategori Ditambahkan', nama.trim());
    return { ok: true };
  };

  const updateCategory = async (
    id: string,
    nama: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ nama }),
    });
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    pushToast('success', 'Kategori Diperbarui');
    return { ok: true };
  };

  const deleteCategory = async (
    id: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    pushToast('info', 'Kategori Dihapus');
    return { ok: true };
  };

  const addOfficer = async (
    input: NewOfficerInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await apiRequest('/api/users/officer', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    const locName = getLocationById(input.titikPengambilanId).nama;
    pushToast('success', 'Akun Petugas Ditambahkan', `${input.nama} ditempatkan di ${locName}.`);
    return { ok: true };
  };

  const updateUserRoleAndLocation = async (
    userId: string,
    peran: Role,
    titikPengambilanId?: LokasiId
  ) => {
    const res = await apiRequest(`/api/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ peran, titikPengambilanId }),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Memperbarui Peran', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast('success', 'Peran Pengguna Diperbarui');
  };

  const toggleUserActive = async (userId: string) => {
    const res = await apiRequest<{ ok: boolean; aktif: boolean }>(
      `/api/users/${encodeURIComponent(userId)}/toggle`,
      { method: 'PATCH' }
    );
    if (!res.ok) {
      pushToast('error', 'Gagal Mengubah Status Akun', res.error);
      return;
    }
    const target = users.find((u) => u.id === userId);
    await refreshBootstrap();
    pushToast(
      'info',
      `Akun ${res.data?.aktif ? 'Diaktifkan' : 'Dinonaktifkan'}`,
      target?.nama
    );
  };

  const resetUserPassword = async (userId: string) => {
    const res = await apiRequest(`/api/users/${encodeURIComponent(userId)}/reset-password`, {
      method: 'POST',
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Mereset Sandi', res.error);
      return;
    }
    const target = users.find((u) => u.id === userId);
    await refreshBootstrap();
    pushToast(
      'success',
      'Kata Sandi Direset',
      `Kata sandi baru untuk ${target?.nama ?? 'pengguna'}: password123`
    );
  };

  const updateLocationDetails = async (
    id: LokasiId,
    patch: Pick<TitikPengambilan, 'lokasi' | 'jamOperasional' | 'keterangan'>
  ) => {
    const res = await apiRequest(`/api/locations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      pushToast('error', 'Gagal Memperbarui Lokasi', res.error);
      return;
    }
    await refreshBootstrap();
    pushToast('success', 'Informasi Lokasi Pos Diperbarui');
  };

  const resetDemoData = async () => {
    const res = await apiRequest('/api/auth/demo-reset', { method: 'POST' });
    if (!res.ok) {
      pushToast('error', 'Gagal Reset Database Demo', res.error);
      return;
    }
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);
    setGlobalChatOpen(false);
    setRoute('beranda');
    setCatalogQuery('');
    setCatalogCategory('semua');
    setCatalogLocation('semua');
    await refreshBootstrap();
    pushToast(
      'info',
      'Database MySQL Direset',
      'Seluruh data di MySQL kembali ke kondisi awal demonstrasi.'
    );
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

  const getUnreadOfficerReportsCount = (lokasiId?: LokasiId) => {
    const pos = lokasiId ?? currentUser?.titikPengambilanId;
    return foundReports.filter((r) => {
      if (pos && r.destinationLocationId !== pos) return false;
      return !r.readByOfficer || r.status === 'Menunggu Penyerahan';
    }).length;
  };

  const getUnreadAdminReportsCount = () =>
    foundReports.filter((r) => !r.readByAdmin).length;

  const getUnreadChatCount = () => {
    if (!currentUser) {
      return conversations
        .filter((c) => c.tipePengirim === 'tamu' && c.guestSessionId === guestSessionId)
        .reduce((acc, c) => acc + c.belumDibacaUser, 0);
    }
    if (currentUser.peran === 'mahasiswa') {
      return conversations
        .filter((c) => c.tipePengirim === 'user' && c.userId === currentUser.id)
        .reduce((acc, c) => acc + c.belumDibacaUser, 0);
    }
    if (currentUser.peran === 'petugas') {
      return 0;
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
        foundReports,
        logs,
        currentUser,
        demoMode,
        guestSessionId,
        guestName,
        setGuestName,
        globalChatOpen,
        setGlobalChatOpen,
        route,
        catalogQuery,
        catalogCategory,
        catalogLocation,
        toasts,
        pendingAction,
        activeClaimBarangId,
        activeChatId,
        userDashboardTab,
        officerDashboardTab,
        adminDashboardTab,
        setRoute,
        setActiveClaimBarangId,
        setActiveChatId,
        setUserDashboardTab,
        setOfficerDashboardTab,
        setAdminDashboardTab,
        clearPendingAction,
        navigateToCatalog,
        setCatalogFilters,
        pushToast,
        dismissToast,
        switchDemoRole,
        login,
        registerUser,
        completeGoogleLogin,
        triggerDemoGoogleLogin,
        completeUserProfile,
        updateUserProfile,
        logout,
        startClaimFlow,
        submitClaim,
        markClaimReadByOfficer,
        updateClaimStatus,
        openOrCreateGeneralConversation,
        sendChatMessage,
        markConversationRead,
        updateConversationStatus,
        submitFoundReport,
        trackFoundReport,
        markReportRead,
        confirmReceiveReport,
        rejectFoundReport,
        moderateFoundReport,
        refreshStateFromStorage,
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
        getUnreadOfficerReportsCount,
        getUnreadAdminReportsCount,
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
