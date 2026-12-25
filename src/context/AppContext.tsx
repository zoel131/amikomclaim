import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  AktivitasLog,
  Barang,
  DataPenyerahan,
  Kategori,
  Klaim,
  LaporanPenemuan,
  LokasiId,
  PageRoute,
  PendingAction,
  Percakapan,
  PesanChat,
  Role,
  StatusBarang,
  StatusKlaim,
  StatusLaporanPenemuan,
  StatusPercakapan,
  TitikPengambilan,
  ToastMessage,
  User,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_CLAIMS,
  INITIAL_CONVERSATIONS,
  INITIAL_FOUND_REPORTS,
  INITIAL_ITEMS,
  INITIAL_LOGS,
  INITIAL_USERS,
  OFFICIAL_LOCATIONS,
} from '../data/seedData';
import { validateOptionalPhone } from '../utils/validators';

const ALLOWED_LOCATION_IDS: readonly LokasiId[] = [
  'pos-satpam',
  'ruang-pengajaran',
  'upt-lab',
];

function isAllowedLocationId(id: string): id is LokasiId {
  return (ALLOWED_LOCATION_IDS as readonly string[]).includes(id);
}

function normalizeLegacyLocationId(id: unknown): LokasiId {
  const s = String(id ?? '');
  if (s === 'ruang-pengajaran' || s === 'upt-lab' || s === 'pos-satpam') return s;
  return 'pos-satpam';
}

const STORAGE_KEY = 'amikomclaim_state_v4';
const LEGACY_STORAGE_KEY = 'amikomclaim_state_v3';
const PENDING_ACTION_KEY = 'amikomclaim_pending_action';
const GUEST_SESSION_KEY = 'amikomclaim_guest_session_id';
const GUEST_NAME_KEY = 'amikomclaim_guest_name';

function normalizeConversations(rawList: unknown[]): Percakapan[] {
  return rawList.map((raw) => {
    const c = raw as Partial<Percakapan> & { barangId?: string };
    return {
      id: String(c.id ?? `chat-${Date.now()}`),
      barangId: c.barangId,
      klaimId: c.klaimId,
      tipePengirim: c.tipePengirim ?? 'user',
      guestSessionId: c.guestSessionId,
      userId: c.userId,
      userNama: String(c.userNama ?? 'Pengunjung'),
      topik: c.topik ?? 'Pertanyaan Umum',
      titikPengambilanId: c.titikPengambilanId,
      status: c.status ?? 'Terbuka',
      pesan: Array.isArray(c.pesan) ? c.pesan : [],
      belumDibacaUser: Number(c.belumDibacaUser ?? 0),
      belumDibacaPetugas: Number(c.belumDibacaPetugas ?? 0),
      diperbaruiPada: String(c.diperbaruiPada ?? new Date().toISOString()),
    };
  });
}

function getOrCreateGuestSessionId(): string {
  try {
    const existing = localStorage.getItem(GUEST_SESSION_KEY);
    if (existing && existing.trim()) return existing;
    const created = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(GUEST_SESSION_KEY, created);
    return created;
  } catch {
    return `guest-fallback-${Date.now()}`;
  }
}

function loadInitialGuestName(): string {
  try {
    return localStorage.getItem(GUEST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

interface PersistedState {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
  claims: Klaim[];
  conversations: Percakapan[];
  foundReports: LaporanPenemuan[];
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
        Array.isArray(parsed.claims) &&
        Array.isArray(parsed.conversations)
      ) {
        const normalizedItems = parsed.items.map((it) => ({
          ...it,
          titikPengambilanId: normalizeLegacyLocationId(it.titikPengambilanId),
          dicatatOlehNama: String(it.dicatatOlehNama ?? '').replace(
            '(Petugas Parkir)',
            '(Petugas Pos Satpam)'
          ),
          penyerahan: it.penyerahan
            ? {
                ...it.penyerahan,
                diserahkanOlehNama: String(it.penyerahan.diserahkanOlehNama ?? '').replace(
                  '(Petugas Parkir)',
                  '(Petugas Pos Satpam)'
                ),
              }
            : undefined,
        }));
        const normalizedUsers = parsed.users.map((u) => ({
          ...u,
          nama: String(u.nama ?? '').replace('(Petugas Parkir)', '(Petugas Pos Satpam)'),
          titikPengambilanId: u.titikPengambilanId
            ? normalizeLegacyLocationId(u.titikPengambilanId)
            : undefined,
        }));
        const normalizedReports = Array.isArray(parsed.foundReports)
          ? parsed.foundReports.map((r) => ({
              ...r,
              reporterPhone: r.reporterPhone ?? '',
              destinationLocationId: normalizeLegacyLocationId(r.destinationLocationId),
            }))
          : INITIAL_FOUND_REPORTS;
        const normalizedConvs = normalizeConversations(parsed.conversations).map((c) => ({
          ...c,
          titikPengambilanId: c.titikPengambilanId
            ? normalizeLegacyLocationId(c.titikPengambilanId)
            : undefined,
        }));

        return {
          ...parsed,
          items: normalizedItems,
          users: normalizedUsers,
          locations: OFFICIAL_LOCATIONS,
          conversations: normalizedConvs,
          foundReports: normalizedReports,
        };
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
    foundReports: INITIAL_FOUND_REPORTS,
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
  switchDemoRole: (role: Role | 'guest', lokasiId?: LokasiId) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  registerUser: (input: RegisterUserInput) => { ok: boolean; error?: string };
  completeGoogleLogin: (payload: GoogleUserPayload) => { needsProfile: boolean };
  completeUserProfile: (input: { nama: string; nim: string; noTelepon?: string }) => { ok: boolean; error?: string };
  updateUserProfile: (input: { nama: string; nim: string; noTelepon?: string }) => { ok: boolean; error?: string };
  logout: () => void;
  startClaimFlow: (barangId: string) => void;
  submitClaim: (input: SubmitClaimInput) => { ok: boolean; error?: string; klaim?: Klaim };
  markClaimReadByOfficer: (klaimId: string) => void;
  updateClaimStatus: (
    klaimId: string,
    status: StatusKlaim,
    catatanPetugas?: string
  ) => { ok: boolean; error?: string };
  openOrCreateGeneralConversation: (opts?: GeneralConversationOptions) => Percakapan;
  sendChatMessage: (percakapanId: string, isi: string) => { ok: boolean; error?: string };
  markConversationRead: (percakapanId: string) => void;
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
  refreshStateFromStorage: () => void;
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
  getUnreadOfficerReportsCount: (lokasiId?: LokasiId) => number;
  getUnreadAdminReportsCount: () => number;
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
  const conversationsRef = useRef<Percakapan[]>(initial.conversations);
  conversationsRef.current = conversations;
  const [foundReports, setFoundReports] = useState<LaporanPenemuan[]>(initial.foundReports);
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
  const [userDashboardTab, setUserDashboardTab] = useState<UserDashboardTab>('klaim');
  const [officerDashboardTab, setOfficerDashboardTab] = useState<OfficerTab>('ringkasan');
  const [adminDashboardTab, setAdminDashboardTab] = useState<AdminTab>('statistik');
  const [guestSessionId] = useState<string>(() => getOrCreateGuestSessionId());
  const [guestName, setGuestNameState] = useState<string>(() => loadInitialGuestName());
  const [globalChatOpen, setGlobalChatOpen] = useState<boolean>(false);

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  const setGuestName = (name: string) => {
    setGuestNameState(name);
    try {
      localStorage.setItem(GUEST_NAME_KEY, name);
    } catch {
      // Abaikan error penyimpanan
    }
  };

  const refreshStateFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.conversations)) {
        setConversations(normalizeConversations(parsed.conversations));
      }
      if (Array.isArray(parsed.claims)) {
        setClaims(parsed.claims);
      }
      if (Array.isArray(parsed.items)) {
        setItems(parsed.items);
      }
      if (Array.isArray(parsed.foundReports)) {
        setFoundReports(parsed.foundReports);
      }
    } catch {
      // Abaikan error sinkronisasi
    }
  };

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        refreshStateFromStorage();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        items,
        categories,
        users,
        locations,
        claims,
        conversations,
        foundReports,
        logs,
        currentUserId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [items, categories, users, locations, claims, conversations, foundReports, logs, currentUserId]);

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
    }
  };

  const switchDemoRole = (role: Role | 'guest', lokasiId?: LokasiId) => {
    setPendingAction(null);
    setActiveClaimBarangId(null);
    if (role === 'guest') {
      setCurrentUserId('');
      setActiveChatId(null);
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
    setActiveChatId(null);
    if (role === 'mahasiswa') {
      setUserDashboardTab('klaim');
      setRoute('user');
    } else if (role === 'petugas') {
      setOfficerDashboardTab('ringkasan');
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
      noTelepon: input.noTelepon?.trim() ?? '',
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
        (!updatedUser.nim?.trim() || updatedUser.profilLengkap === false);
      if (needsProfile) {
        setRoute('lengkapi-profil');
        pushToast(
          'info',
          'Lengkapi Profil User',
          'Mohon lengkapi identitas kampus sebelum melanjutkan.'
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
      'Silakan lengkapi nomor identitas kampus Anda.'
    );
    return { needsProfile: true };
  };

  const completeUserProfile = (input: {
    nama: string;
    nim: string;
    noTelepon?: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    const namaClean = input.nama.trim();
    const nimClean = input.nim.trim();
    const telpClean = input.noTelepon?.trim() ?? currentUser.noTelepon ?? '';

    if (!namaClean || !nimClean) {
      return { ok: false, error: 'Nama lengkap dan identitas kampus/NIM wajib diisi.' };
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
    noTelepon?: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
    const namaClean = input.nama.trim();
    const nimClean = input.nim.trim();
    const telpClean = input.noTelepon?.trim() ?? '';
    if (!namaClean || !nimClean) {
      return { ok: false, error: 'Nama lengkap dan identitas kampus wajib diisi.' };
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

  const openOrCreateGeneralConversation = (
    opts?: GeneralConversationOptions
  ): Percakapan => {
    const topikClean = opts?.topik?.trim() || 'Pertanyaan Umum';
    const lokasi = opts?.titikPengambilanId;

    if (opts?.targetUserId) {
      const targetUser = users.find((u) => u.id === opts.targetUserId);
      const existingUserConv =
        !opts.forceNew &&
        conversations.find(
          (c) =>
            c.tipePengirim === 'user' &&
            c.userId === opts.targetUserId &&
            (!lokasi || c.titikPengambilanId === lokasi || !c.titikPengambilanId)
        );
      if (existingUserConv) return existingUserConv;

      const created: Percakapan = {
        id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        tipePengirim: 'user',
        userId: opts.targetUserId,
        userNama: targetUser?.nama ?? 'User Terdaftar',
        topik: topikClean,
        titikPengambilanId: lokasi ?? currentUser?.titikPengambilanId,
        pesan: [],
        belumDibacaUser: 0,
        belumDibacaPetugas: 0,
        diperbaruiPada: new Date().toISOString(),
      };
      conversationsRef.current = [created, ...conversationsRef.current];
      setConversations(conversationsRef.current);
      return created;
    }

    if (currentUser && currentUser.peran === 'mahasiswa') {
      const existing =
        !opts?.forceNew &&
        conversationsRef.current.find(
          (c) => c.tipePengirim === 'user' && c.userId === currentUser.id
        );
      if (existing) return existing;

      const created: Percakapan = {
        id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        tipePengirim: 'user',
        userId: currentUser.id,
        userNama: currentUser.nama,
        topik: topikClean,
        titikPengambilanId: lokasi,
        pesan: [],
        belumDibacaUser: 0,
        belumDibacaPetugas: 0,
        diperbaruiPada: new Date().toISOString(),
      };
      conversationsRef.current = [created, ...conversationsRef.current];
      setConversations(conversationsRef.current);
      return created;
    }

    // Pengunjung publik (belum login) — tidak wajib login atau NIM
    const displayName = opts?.namaPengirim?.trim() || guestName.trim() || 'Pengunjung';
    if (opts?.namaPengirim?.trim()) {
      setGuestName(opts.namaPengirim.trim());
    }
    const existingGuest =
      !opts?.forceNew &&
      conversationsRef.current.find(
        (c) => c.tipePengirim === 'tamu' && c.guestSessionId === guestSessionId
      );
    if (existingGuest) return existingGuest;

    const createdGuest: Percakapan = {
      id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tipePengirim: 'tamu',
      guestSessionId,
      userNama: displayName,
      topik: topikClean,
      titikPengambilanId: lokasi,
      pesan: [],
      belumDibacaUser: 0,
      belumDibacaPetugas: 0,
      diperbaruiPada: new Date().toISOString(),
    };
    conversationsRef.current = [createdGuest, ...conversationsRef.current];
    setConversations(conversationsRef.current);
    return createdGuest;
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
    const nimValue = (input.identitasKampus ?? currentUser.nim ?? '').trim();
    if (!nimValue) {
      return {
        ok: false,
        error: 'NIM / Identitas Kampus wajib diisi di profil Anda sebelum mengajukan klaim.',
      };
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
      identitasKampus: nimValue,
      kontakPengklaim: (input.kontakPengklaim ?? currentUser.noTelepon ?? '').trim() || undefined,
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
    const clean = isi.trim();
    if (!clean) return { ok: false, error: 'Pesan tidak boleh kosong.' };
    const target = conversationsRef.current.find((c) => c.id === percakapanId);
    if (!target) return { ok: false, error: 'Percakapan tidak ditemukan.' };

    // Validasi hak akses percakapan (Pengunjung publik, User login, Petugas, Admin)
    if (!currentUser) {
      if (target.tipePengirim !== 'tamu' || target.guestSessionId !== guestSessionId) {
        return { ok: false, error: 'Anda hanya dapat mengirim pesan pada sesi chat Anda sendiri.' };
      }
    } else if (currentUser.peran === 'mahasiswa') {
      if (target.tipePengirim !== 'user' || target.userId !== currentUser.id) {
        return { ok: false, error: 'Anda tidak memiliki akses ke percakapan pengguna lain.' };
      }
    } else if (currentUser.peran === 'petugas') {
      return {
        ok: false,
        error: 'Petugas Pos tidak memiliki hak akses ke fitur Chat Administrator.',
      };
    }

    const now = new Date().toISOString();
    const isVisitorSide = !currentUser || currentUser.peran === 'mahasiswa';
    const msg: PesanChat = currentUser
      ? {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          pengirimId: currentUser.id,
          pengirimNama: currentUser.nama,
          pengirimPeran: currentUser.peran,
          isi: clean,
          waktu: now,
        }
      : {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          pengirimId: guestSessionId,
          pengirimNama: guestName.trim() || target.userNama || 'Pengunjung',
          pengirimPeran: 'tamu',
          isi: clean,
          waktu: now,
        };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === percakapanId
          ? {
              ...c,
              pesan: [...c.pesan, msg],
              diperbaruiPada: now,
              status: isVisitorSide ? 'Terbuka' : c.status ?? 'Terbuka',
              belumDibacaPetugas: isVisitorSide ? c.belumDibacaPetugas + 1 : 0,
              belumDibacaUser: isVisitorSide ? 0 : c.belumDibacaUser + 1,
            }
          : c
      )
    );
    return { ok: true };
  };

  const markConversationRead = (percakapanId: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== percakapanId) return c;
        if (!currentUser) {
          if (c.tipePengirim === 'tamu' && c.guestSessionId === guestSessionId && c.belumDibacaUser > 0) {
            return { ...c, belumDibacaUser: 0 };
          }
          return c;
        }
        if (currentUser.peran === 'mahasiswa') {
          if (c.tipePengirim === 'user' && c.userId === currentUser.id && c.belumDibacaUser > 0) {
            return { ...c, belumDibacaUser: 0 };
          }
          return c;
        }
        if (currentUser.peran === 'admin' && c.belumDibacaPetugas > 0) {
          return { ...c, belumDibacaPetugas: 0 };
        }
        return c;
      })
    );
  };

  const updateConversationStatus = async (
    percakapanId: string,
    status: StatusPercakapan
  ): Promise<{ ok: boolean; error?: string }> => {
    if (currentUser?.peran !== 'admin') {
      return { ok: false, error: 'Hanya Administrator yang dapat mengubah status chat.' };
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
    if (!input.statementConfirmed) {
      return {
        ok: false,
        error: 'Centang pernyataan kebenaran informasi sebelum mengirim laporan.',
      };
    }
    const reporterName = currentUser ? currentUser.nama : (input.reporterName ?? '').trim();
    const reporterPhone = (input.reporterPhone ?? '').trim();
    if (!reporterName) return { ok: false, error: 'Nama pelapor wajib diisi.' };
    const phoneCheck = validateOptionalPhone(reporterPhone);
    if (!phoneCheck.valid) {
      return {
        ok: false,
        error: phoneCheck.error ?? 'Format nomor WhatsApp tidak valid.',
      };
    }
    if (!isAllowedLocationId(input.destinationLocationId)) {
      return {
        ok: false,
        error:
          'Pilihan tempat hanya diperbolehkan: Pos Satpam, Ruang Pengajaran, atau UPT Lab.',
      };
    }
    if (!input.photoUrl) return { ok: false, error: 'Foto barang wajib diunggah.' };

    const nowMs = Date.now();
    const dup = foundReports.find(
      (r) =>
        r.itemName.toLowerCase() === input.itemName.trim().toLowerCase() &&
        r.destinationLocationId === input.destinationLocationId &&
        r.reporterName.toLowerCase() === reporterName.toLowerCase() &&
        (r.reporterPhone ?? '') === reporterPhone &&
        nowMs - new Date(r.createdAt).getTime() < 2 * 60 * 1000
    );
    if (dup) {
      return {
        ok: false,
        error: 'Laporan serupa baru saja dikirim. Periksa riwayat laporan Anda.',
      };
    }

    const now = new Date().toISOString();
    const reportCode = `LPR-2026-${foundReports.length + 404}`;
    const destName = getLocationById(input.destinationLocationId).nama;
    const created: LaporanPenemuan = {
      id: `lpr-${nowMs}`,
      reportCode,
      reporterUserId: currentUser?.id,
      guestSessionId: !currentUser ? guestSessionId : undefined,
      reporterName,
      reporterNim: currentUser?.nim || input.reporterNim,
      reporterPhone,
      reporterEmail: currentUser?.email || input.reporterEmail,
      itemName: input.itemName.trim(),
      categoryId: input.categoryId,
      description: input.description.trim(),
      photoUrl: input.photoUrl,
      foundDate: input.foundDate,
      foundLocation: input.foundLocation.trim(),
      chronology: input.chronology?.trim() || undefined,
      destinationLocationId: input.destinationLocationId,
      status: 'Menunggu Penyerahan',
      readByOfficer: false,
      readByAdmin: false,
      createdAt: now,
      updatedAt: now,
      riwayatStatus: [
        {
          status: 'Menunggu Penyerahan',
          waktu: now,
          olehNama: reporterName,
          catatan: `Laporan penemuan dikirim ke pos ${destName}. Silakan bawa barang fisik ke pos tujuan.`,
        },
      ],
    };
    setFoundReports((prev) => [created, ...prev]);
    appendLog(
      'Laporan Penemuan Barang Baru',
      `${reporterName} melaporkan ${reportCode} (${created.itemName}) untuk diserahkan ke pos ${destName}.`,
      'laporan',
      { nama: reporterName, peran: 'mahasiswa' }
    );
    pushToast(
      'success',
      'Laporan Berhasil Dikirim',
      `Kode ${reportCode} diteruskan ke ${destName}.`
    );
    return { ok: true, report: created };
  };

  const trackFoundReport = async (
    reportCode: string,
    contact: string
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }> => {
    const norm = (v: string) => v.trim().toLowerCase().replace(/[\s\-()]/g, '');
    const code = reportCode.trim().toUpperCase();
    const targetContact = norm(contact);
    const found = foundReports.find((r) => r.reportCode.toUpperCase() === code);
    if (!found) {
      return { ok: false, error: 'Laporan tidak ditemukan atau kontak tidak sesuai.' };
    }
    const phoneOk =
      Boolean(found.reporterPhone) && norm(found.reporterPhone!) === targetContact;
    const emailOk =
      Boolean(found.reporterEmail) && norm(found.reporterEmail!) === targetContact;
    if (!phoneOk && !emailOk) {
      return { ok: false, error: 'Laporan tidak ditemukan atau kontak tidak sesuai.' };
    }
    return { ok: true, report: found };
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
  };

  const confirmReceiveReport = async (
    reportId: string,
    note?: string
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan; item?: Barang }> => {
    if (currentUser?.peran !== 'petugas') {
      return {
        ok: false,
        error: 'Hanya Petugas Pos tujuan yang dapat mengonfirmasi penerimaan fisik.',
      };
    }
    const rep = foundReports.find((r) => r.id === reportId);
    if (!rep) return { ok: false, error: 'Laporan tidak ditemukan.' };
    if (
      currentUser.titikPengambilanId &&
      rep.destinationLocationId !== currentUser.titikPengambilanId
    ) {
      return { ok: false, error: 'Laporan ini ditujukan ke pos lain.' };
    }
    if (rep.itemId || rep.status === 'Barang Diterima Pos' || rep.status === 'Selesai') {
      return {
        ok: false,
        error: 'Laporan ini sudah pernah dikonfirmasi penerimaannya.',
      };
    }

    const now = new Date().toISOString();
    const kodeBarang = `AC-2026-${items.length + 106}`;
    const newItem: Barang = {
      id: `brg-${Date.now()}`,
      kodeBarang,
      namaBarang: rep.itemName,
      kategoriId: rep.categoryId,
      deskripsi: rep.description,
      foto: rep.photoUrl,
      tanggalDitemukan: rep.foundDate,
      lokasiDitemukan: rep.foundLocation,
      titikPengambilanId: rep.destinationLocationId,
      status: 'Tersimpan',
      dicatatOlehId: currentUser.id,
      dicatatOlehNama: currentUser.nama,
      dibuatPada: now,
    };
    const updatedReport: LaporanPenemuan = {
      ...rep,
      status: 'Barang Diterima Pos',
      receivedBy: currentUser.id,
      receivedByName: currentUser.nama,
      receivedAt: now,
      itemId: newItem.id,
      readByOfficer: true,
      rejectionReason: undefined,
      updatedAt: now,
      riwayatStatus: [
        ...rep.riwayatStatus,
        {
          status: 'Barang Diterima Pos',
          waktu: now,
          olehNama: currentUser.nama,
          catatan:
            note?.trim() ||
            `Barang fisik cocok dengan laporan dan resmi masuk katalog (${kodeBarang}).`,
        },
      ],
    };

    setItems((prev) => [newItem, ...prev]);
    setFoundReports((prev) => prev.map((r) => (r.id === reportId ? updatedReport : r)));
    appendLog(
      'Verifikasi Penerimaan Barang',
      `Menerima ${rep.reportCode} (${rep.itemName}) → masuk katalog sebagai ${kodeBarang}.`,
      'laporan'
    );
    pushToast(
      'success',
      'Barang Diterima Pos!',
      `${newItem.namaBarang} resmi masuk katalog publik (${kodeBarang}).`
    );
    return { ok: true, report: updatedReport, item: newItem };
  };

  const rejectFoundReport = async (
    reportId: string,
    reason: string,
    status: 'Ditolak' | 'Perlu Perbaikan' = 'Ditolak'
  ): Promise<{ ok: boolean; error?: string; report?: LaporanPenemuan }> => {
    if (currentUser?.peran !== 'petugas') {
      return { ok: false, error: 'Hanya Petugas Pos yang dapat memproses penerimaan.' };
    }
    const clean = reason.trim();
    if (clean.length < 5) {
      return { ok: false, error: 'Sertakan alasan minimal 5 karakter.' };
    }
    const rep = foundReports.find((r) => r.id === reportId);
    if (!rep) return { ok: false, error: 'Laporan tidak ditemukan.' };
    const now = new Date().toISOString();
    const updatedReport: LaporanPenemuan = {
      ...rep,
      status,
      rejectionReason: clean,
      readByOfficer: true,
      updatedAt: now,
      riwayatStatus: [
        ...rep.riwayatStatus,
        { status, waktu: now, olehNama: currentUser.nama, catatan: clean },
      ],
    };
    setFoundReports((prev) => prev.map((r) => (r.id === reportId ? updatedReport : r)));
    appendLog(
      status === 'Perlu Perbaikan'
        ? 'Permintaan Perbaikan Laporan'
        : 'Penolakan Penerimaan Barang',
      `${rep.reportCode} (${rep.itemName}) ditandai "${status}": ${clean}`,
      'laporan'
    );
    pushToast(
      'info',
      status === 'Perlu Perbaikan' ? 'Ditandai Perlu Perbaikan' : 'Penerimaan Ditolak'
    );
    return { ok: true, report: updatedReport };
  };

  const moderateFoundReport = async (
    reportId: string,
    patch: { status?: StatusLaporanPenemuan; adminNote?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (currentUser?.peran !== 'admin') {
      return { ok: false, error: 'Khusus Administrator.' };
    }
    const now = new Date().toISOString();
    setFoundReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        const nextStatus = patch.status ?? r.status;
        return {
          ...r,
          status: nextStatus,
          adminNote: patch.adminNote ?? r.adminNote,
          readByAdmin: true,
          updatedAt: now,
          riwayatStatus: [
            ...r.riwayatStatus,
            {
              status: nextStatus,
              waktu: now,
              olehNama: currentUser.nama,
              catatan:
                patch.adminNote || `Catatan pengawasan Administrator (${nextStatus}).`,
            },
          ],
        };
      })
    );
    pushToast('success', 'Pengawasan Laporan Disimpan');
    return { ok: true };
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

    setFoundReports((prev) =>
      prev.map((r) => {
        if (r.itemId !== input.barangId) return r;
        return {
          ...r,
          status: 'Selesai',
          updatedAt: now,
          riwayatStatus: [
            ...r.riwayatStatus,
            {
              status: 'Selesai',
              waktu: now,
              olehNama: penyerahan.diserahkanOlehNama,
              catatan: `Barang (${target.kodeBarang}) telah diserahkan kepada ${penyerahan.namaPenerima}.`,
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
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    setPendingAction(null);
    setActiveClaimBarangId(null);
    setActiveChatId(null);
    setGlobalChatOpen(false);
    setItems(INITIAL_ITEMS);
    setCategories(INITIAL_CATEGORIES);
    setUsers(INITIAL_USERS);
    setLocations(OFFICIAL_LOCATIONS);
    setClaims(INITIAL_CLAIMS);
    setConversations(INITIAL_CONVERSATIONS);
    setFoundReports(INITIAL_FOUND_REPORTS);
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
