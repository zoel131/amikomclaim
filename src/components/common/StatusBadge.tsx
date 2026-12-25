import React from 'react';
import { StatusBarang, StatusKlaim, StatusLaporanPenemuan } from '../../types';

interface StatusBadgeProps {
  status: StatusBarang;
  size?: 'sm' | 'md';
  locationName?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'sm',
  locationName,
}) => {
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm';

  if (status === 'Sudah Diambil') {
    return (
      <span
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 ${padding}`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
        Sudah Diambil
      </span>
    );
  }

  if (status === 'Disembunyikan') {
    return (
      <span
        className={`inline-flex max-w-full items-center gap-1.5 rounded-full font-semibold bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 ${padding}`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
        Disembunyikan
      </span>
    );
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full font-semibold bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-700/20 ${padding}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
      <span className="break-words">{locationName ? `Tersimpan di ${locationName}` : 'Tersimpan di Pos'}</span>
    </span>
  );
};

interface ClaimStatusBadgeProps {
  status: StatusKlaim;
  size?: 'sm' | 'md';
}

export const ClaimStatusBadge: React.FC<ClaimStatusBadgeProps> = ({
  status,
  size = 'sm',
}) => {
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm';

  switch (status) {
    case 'Menunggu Pemeriksaan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-amber-50 font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Menunggu Pemeriksaan
        </span>
      );
    case 'Sedang Diverifikasi':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-sky-50 font-semibold text-sky-800 ring-1 ring-inset ring-sky-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          Sedang Diverifikasi
        </span>
      );
    case 'Dapat Dilanjutkan ke Penyerahan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-violet-50 font-semibold text-violet-800 ring-1 ring-inset ring-violet-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
          Dapat Dilanjutkan ke Penyerahan
        </span>
      );
    case 'Ditolak':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-rose-50 font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Ditolak
        </span>
      );
    case 'Selesai':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Selesai
        </span>
      );
  }
};

interface ReportStatusBadgeProps {
  status: StatusLaporanPenemuan;
  size?: 'sm' | 'md';
}

export const ReportStatusBadge: React.FC<ReportStatusBadgeProps> = ({
  status,
  size = 'sm',
}) => {
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm';

  switch (status) {
    case 'Menunggu Penyerahan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-amber-50 font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Menunggu Penyerahan
        </span>
      );
    case 'Barang Diterima Pos':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-violet-50 font-semibold text-violet-800 ring-1 ring-inset ring-violet-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
          Barang Diterima Pos
        </span>
      );
    case 'Perlu Perbaikan':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-sky-50 font-semibold text-sky-800 ring-1 ring-inset ring-sky-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          Perlu Perbaikan
        </span>
      );
    case 'Ditolak':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-rose-50 font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Ditolak
        </span>
      );
    case 'Selesai':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 ${padding}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Selesai
        </span>
      );
  }
};
