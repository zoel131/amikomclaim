import React from 'react';
import { StatusBarang } from '../../types';

interface StatusBadgeProps {
  status: StatusBarang;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs sm:text-sm';

  if (status === 'Sudah Diambil') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 ${padding}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Sudah Diambil
      </span>
    );
  }

  if (status === 'Disembunyikan') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 ${padding}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Disembunyikan
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-700/20 ${padding}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
      Tersimpan di Pos
    </span>
  );
};
