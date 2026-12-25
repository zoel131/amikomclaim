import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/common/Navbar';
import { ToastContainer } from './components/common/ToastContainer';
import { ClaimFormModal } from './components/user/ClaimFormModal';
import { GlobalChatWidget } from './components/chat/GlobalChatWidget';
import { HomePage } from './pages/student/HomePage';
import { CatalogPage } from './pages/student/CatalogPage';
import { ClaimedArchivePage } from './pages/student/ClaimedArchivePage';
import { ReportFoundItemPage } from './pages/student/ReportFoundItemPage';
import { UserDashboardPage } from './pages/user/UserDashboardPage';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AuthPage } from './pages/auth/AuthPage';
import { CompleteProfilePage } from './pages/auth/CompleteProfilePage';

const AppShell: React.FC = () => {
  const { route, currentUser, setRoute } = useApp();
  const [selectedOfficerClaimId, setSelectedOfficerClaimId] = useState<string | null>(
    null
  );

  const renderPage = () => {
    if (route === 'katalog') return <CatalogPage />;
    if (route === 'lapor-penemuan') return <ReportFoundItemPage />;
    if (route === 'sudah-diambil') return <ClaimedArchivePage />;
    if (route === 'auth') return <AuthPage />;
    if (route === 'lengkapi-profil') {
      if (currentUser) return <CompleteProfilePage />;
      return <AuthPage />;
    }
    if (route === 'user') {
      if (currentUser?.peran === 'mahasiswa') return <UserDashboardPage />;
      return <AuthPage />;
    }
    if (route === 'petugas') {
      if (currentUser?.peran === 'petugas') {
        return (
          <OfficerDashboardPage
            initialClaimId={selectedOfficerClaimId}
            onClearInitialClaim={() => setSelectedOfficerClaimId(null)}
          />
        );
      }
      return <HomePage />;
    }
    if (route === 'admin') {
      if (currentUser?.peran === 'admin') return <AdminDashboardPage />;
      return <HomePage />;
    }
    return <HomePage />;
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 text-slate-900">
      <Navbar
        onSelectOfficerClaim={(klaimId) => {
          setSelectedOfficerClaimId(klaimId);
        }}
      />
      <div className="w-full min-w-0 flex-1">{renderPage()}</div>

      <footer className="w-full border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 pt-6 pb-24 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 sm:py-6 sm:pr-44 lg:px-8 lg:pr-48">
          <div className="min-w-0 break-words">
            <p className="font-bold text-slate-800">
              AmikomClaim — Pusat Informasi Barang Hilang &amp; Temuan
            </p>
            <p className="mt-0.5">
              Universitas Amikom Yogyakarta • 3 Pos Resmi: Pos Satpam, Ruang Pengajaran,
              UPT Lab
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
              onClick={() => setRoute('lapor-penemuan')}
              className="hover:text-violet-700"
            >
              Laporkan Penemuan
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

      <ClaimFormModal />
      <GlobalChatWidget />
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
