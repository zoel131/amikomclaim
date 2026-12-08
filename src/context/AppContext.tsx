import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AktivitasLog,
  Barang,
  DataPenyerahan,
  Kategori,
  LokasiId,
  PageRoute,
  Role,
  StatusBarang,
  TitikPengambilan,
  ToastMessage,
  User,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_ITEMS,
  INITIAL_LOGS,
  INITIAL_USERS,
  OFFICIAL_LOCATIONS,
} from '../data/seedData';

const STORAGE_KEY = 'amikomclaim_state_v1';

interface PersistedState {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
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
        parsed.locations.length === 4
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
    logs: INITIAL_LOGS,
    currentUserId: 'usr-mhs-1',
  };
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
  namaPenerima: string;
  nimAtauIdentitas: string;
  catatanVerifikasi: string;
  ktmTerverifikasi: boolean;
  fotoDokumentasi: string;
  izinPublikasiFoto: boolean;
}

export interface RegisterMahasiswaInput {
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

interface AppContextValue {
  items: Barang[];
  categories: Kategori[];
  users: User[];
  locations: TitikPengambilan[];
  logs: AktivitasLog[];
  currentUser: User | null;
  route: PageRoute;
  catalogQuery: string;
  catalogCategory: string;
  catalogLocation: string;
  toasts: ToastMessage[];
  setRoute: (route: PageRoute) => void;
  navigateToCatalog: (opts?: { query?: string; category?: string; location?: string }) => void;
  setCatalogFilters: (opts: { query?: string; category?: string; location?: string }) => void;
  pushToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  switchDemoRole: (role: Role) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  registerMahasiswa: (input: RegisterMahasiswaInput) => { ok: boolean; error?: string };
  logout: () => void;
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
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [items, setItems] = useState<Barang[]>(initial.items);
  const [categories, setCategories] = useState<Kategori[]>(initial.categories);
  const [users, setUsers] = useState<User[]>(initial.users);
  const [locations, setLocations] = useState<TitikPengambilan[]>(initial.locations);
  const [logs, setLogs] = useState<AktivitasLog[]>(initial.logs);
  const [currentUserId, setCurrentUserId] = useState<string>(initial.currentUserId);
  const [route, setRoute] = useState<PageRoute>('beranda');
  const [catalogQuery, setCatalogQuery] = useState<string>('');
  const [catalogCategory, setCatalogCategory] = useState<string>('semua');
  const [catalogLocation, setCatalogLocation] = useState<string>('semua');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  useEffect(() => {
    try {
      const payload: PersistedState = {
        items,
        categories,
        users,
        locations,
        logs,
        currentUserId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [items, categories, users, locations, logs, currentUserId]);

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

  const switchDemoRole = (role: Role) => {
    const target = users.find((u) => u.peran === role && u.aktif) ?? users.find((u) => u.peran === role);
    if (!target) return;
    setCurrentUserId(target.id);
    if (role === 'mahasiswa') {
      setRoute('beranda');
    } else if (role === 'petugas') {
      setRoute('petugas');
    } else {
      setRoute('admin');
    }
    pushToast('info', `Beralih ke mode ${role === 'mahasiswa' ? 'Mahasiswa' : role === 'petugas' ? 'Petugas Pos' : 'Administrator'}`, `Aktif sebagai ${target.nama}`);
  };

  const login = (email: string, password: string): { ok: boolean; error?: string } => {
    const normalized = email.trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || user.password !== password) {
      return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
    }
    if (!user.aktif) {
      return { ok: false, error: 'Akun Anda berstatus nonaktif. Hubungi Administrator.' };
    }
    setCurrentUserId(user.id);
    if (user.peran === 'petugas') setRoute('petugas');
    else if (user.peran === 'admin') setRoute('admin');
    else setRoute('beranda');
    pushToast('success', 'Berhasil Masuk', `Selamat datang, ${user.nama}.`);
    return { ok: true };
  };

  const registerMahasiswa = (input: RegisterMahasiswaInput): { ok: boolean; error?: string } => {
    const emailClean = input.email.trim().toLowerCase();
    const nimClean = input.nim.trim();
    if (!input.nama.trim() || !nimClean || !emailClean || !input.noTelepon.trim() || input.password.length < 6) {
      return { ok: false, error: 'Lengkapi seluruh data dengan kata sandi minimal 6 karakter.' };
    }
    if (users.some((u) => u.email.toLowerCase() === emailClean)) {
      return { ok: false, error: 'Email sudah terdaftar di sistem.' };
    }
    if (users.some((u) => u.nim?.toLowerCase() === nimClean.toLowerCase())) {
      return { ok: false, error: 'NIM sudah terdaftar di sistem.' };
    }
    const newUser: User = {
      id: `usr-mhs-${Date.now()}`,
      nama: input.nama.trim(),
      nim: nimClean,
      email: emailClean,
      noTelepon: input.noTelepon.trim(),
      password: input.password,
      peran: 'mahasiswa',
      aktif: true,
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    setRoute('beranda');
    appendLog('Registrasi Akun Mahasiswa', `Mahasiswa ${newUser.nama} (${newUser.nim}) mendaftarkan akun.`, 'pengguna', {
      nama: newUser.nama,
      peran: 'mahasiswa',
    });
    pushToast('success', 'Registrasi Berhasil', `Akun mahasiswa atas nama ${newUser.nama} aktif.`);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId('');
    setRoute('beranda');
    pushToast('info', 'Anda Telah Keluar', 'Anda sekarang melihat halaman publik mahasiswa.');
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
    const locName = locations.find((l) => l.id === input.titikPengambilanId)?.nama ?? input.titikPengambilanId;
    appendLog('Pendataan Barang Temuan', `Mencatat ${kodeBarang} (${newItem.namaBarang}) di pos ${locName}.`, 'pendataan');
    pushToast('success', 'Barang Temuan Disimpan', `${newItem.namaBarang} kini tampil di katalog mahasiswa.`);
    return newItem;
  };

  const updateItem = (id: string, patch: Partial<Omit<Barang, 'id' | 'kodeBarang'>>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    const target = items.find((i) => i.id === id);
    if (target) {
      appendLog('Pembaruan Data Barang', `Memperbarui informasi ${target.kodeBarang} (${patch.namaBarang ?? target.namaBarang}).`, 'moderasi');
    }
    pushToast('success', 'Data Barang Diperbarui');
  };

  const updateItemStatus = (id: string, status: StatusBarang) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    const target = items.find((i) => i.id === id);
    if (target) {
      appendLog('Perubahan Status Barang', `Status ${target.kodeBarang} diubah menjadi ${status}.`, 'moderasi');
    }
    pushToast('success', `Status diubah menjadi ${status}`);
  };

  const deleteItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      appendLog('Penghapusan Data Barang', `Menghapus data ${target.kodeBarang} (${target.namaBarang}).`, 'moderasi');
    }
    pushToast('info', 'Data Barang Dihapus');
  };

  const serahkanBarang = (input: HandoverInput): Barang | null => {
    const target = items.find((i) => i.id === input.barangId);
    if (!target) return null;

    const penyerahan: DataPenyerahan = {
      namaPenerima: input.namaPenerima.trim(),
      nimAtauIdentitas: input.nimAtauIdentitas.trim(),
      catatanVerifikasi: input.catatanVerifikasi.trim(),
      ktmTerverifikasi: input.ktmTerverifikasi,
      fotoDokumentasi: input.fotoDokumentasi,
      tanggalSerahTerima: new Date().toISOString(),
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
        `Izin publikasi foto arsip ${target.kodeBarang} diubah menjadi ${izinPublikasiFoto ? 'Terbuka dengan Persetujuan' : 'Disamarkan (Privat)'}.`,
        'moderasi'
      );
    }
    pushToast(
      'success',
      'Pengaturan Privasi Diperbarui',
      izinPublikasiFoto ? 'Foto dokumentasi diizinkan tampil di galeri publik.' : 'Foto dokumentasi disamarkan pada tampilan publik.'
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
      return { ok: false, error: 'Kategori tidak dapat dihapus karena masih digunakan oleh data barang.' };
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
    if (!input.nama.trim() || !emailClean || !input.noTelepon.trim() || input.password.length < 6) {
      return { ok: false, error: 'Lengkapi seluruh data petugas (kata sandi minimal 6 karakter).' };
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
    };
    setUsers((prev) => [...prev, newOfficer]);
    const locName = locations.find((l) => l.id === input.titikPengambilanId)?.nama ?? input.titikPengambilanId;
    appendLog('Penambahan Akun Petugas Pos', `Menambahkan petugas ${newOfficer.nama} pada pos ${locName}.`, 'pengguna');
    pushToast('success', 'Akun Petugas Ditambahkan', `${newOfficer.nama} ditempatkan di ${locName}.`);
    return { ok: true };
  };

  const updateUserRoleAndLocation = (userId: string, peran: Role, titikPengambilanId?: LokasiId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              peran,
              titikPengambilanId: peran === 'petugas' ? titikPengambilanId ?? u.titikPengambilanId ?? 'upt-lab' : undefined,
            }
          : u
      )
    );
    const target = users.find((u) => u.id === userId);
    if (target) {
      appendLog('Perubahan Peran Pengguna', `Mengubah peran ${target.nama} menjadi ${peran}.`, 'pengguna');
    }
    pushToast('success', 'Peran Pengguna Diperbarui');
  };

  const toggleUserActive = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextAktif = !target.aktif;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, aktif: nextAktif } : u)));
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
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, password: 'password123' } : u)));
    appendLog('Reset Kata Sandi', `Kata sandi ${target.nama} direset ke kata sandi standar demonstrasi.`, 'pengguna');
    pushToast('success', 'Kata Sandi Direset', `Kata sandi baru untuk ${target.nama}: password123`);
  };

  const updateLocationDetails = (
    id: LokasiId,
    patch: Pick<TitikPengambilan, 'lokasi' | 'jamOperasional' | 'keterangan'>
  ) => {
    setLocations((prev) => prev.map((loc) => (loc.id === id ? { ...loc, ...patch } : loc)));
    const target = locations.find((l) => l.id === id);
    appendLog('Pembaruan Informasi Lokasi Pos', `Memperbarui detail operasional pos ${target?.nama ?? id}.`, 'sistem');
    pushToast('success', 'Informasi Lokasi Pos Diperbarui');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setItems(INITIAL_ITEMS);
    setCategories(INITIAL_CATEGORIES);
    setUsers(INITIAL_USERS);
    setLocations(OFFICIAL_LOCATIONS);
    setLogs(INITIAL_LOGS);
    setCurrentUserId('usr-mhs-1');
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

  return (
    <AppContext.Provider
      value={{
        items,
        categories,
        users,
        locations,
        logs,
        currentUser,
        route,
        catalogQuery,
        catalogCategory,
        catalogLocation,
        toasts,
        setRoute,
        navigateToCatalog,
        setCatalogFilters,
        pushToast,
        dismissToast,
        switchDemoRole,
        login,
        registerMahasiswa,
        logout,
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
