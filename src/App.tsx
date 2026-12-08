import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/common/Navbar';
import { ToastContainer } from './components/common/ToastContainer';
import { HomePage } from './pages/student/HomePage';
import { CatalogPage } from './pages/student/CatalogPage';
import { ClaimedArchivePage } from './pages/student/ClaimedArchivePage';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AuthPage } from './pages/auth/AuthPage';

const AppShell: React.FC = () => {
  const { route, currentUser, setRoute } = useApp();

  const renderPage = () => {
    if (route === 'katalog') return <CatalogPage />;
    if (route === 'sudah-diambil') return <ClaimedArchivePage />;
    if (route === 'auth') return <AuthPage />;
    if (route === 'petugas') {
      if (currentUser?.peran === 'petugas') return <OfficerDashboardPage />;
      return <HomePage />;
    }
    if (route === 'admin') {
      if (currentUser?.peran === 'admin') return <AdminDashboardPage />;
      return <HomePage />;
    }
    return <HomePage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="flex-1">{renderPage()}</div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-bold text-slate-800">
              AmikomClaim — Pusat Informasi Barang Hilang &amp; Temuan
            </p>
            <p className="mt-0.5">
              Universitas Amikom Yogyakarta • 4 Pos Resmi: UPT Lab, Ruang Pengajaran, Ruang
              Satpam, Ruang Parkir
            </p>
          </div>
          <div className="flex flex-wrap gap-4 font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setRoute('beranda')}
              className="hover:text-violet-700"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => setRoute('katalog')}
              className="hover:text-violet-700"
            >
              Daftar Barang Temuan
            </button>
            <button
              type="button"
              onClick={() => setRoute('sudah-diambil')}
              className="hover:text-violet-700"
            >
              Barang Sudah Diambil
            </button>
          </div>
        </div>
      </footer>

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
