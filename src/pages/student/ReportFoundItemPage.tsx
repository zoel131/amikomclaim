import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  ImagePlus,
  Loader2,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LaporanPenemuan, LokasiId } from '../../types';
import {
  formatTanggalIndonesia,
  formatTanggalWaktuIndonesia,
  readFileAsDataUrl,
  validateImageFile,
} from '../../utils/validators';
import { ReportStatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

export const ReportFoundItemPage: React.FC = () => {
  const {
    currentUser,
    categories,
    locations,
    foundReports,
    guestSessionId,
    setRoute,
    submitFoundReport,
    trackFoundReport,
    getLocationById,
    getCategoryName,
  } = useApp();

  const [tab, setTab] = useState<'form' | 'lacak'>('form');

  // Form state (A. Identitas, B. Info Barang, C. Info Penemuan, D. Konfirmasi)
  const [reporterName, setReporterName] = useState(currentUser?.nama ?? '');
  const [reporterNim] = useState(currentUser?.nim ?? '');
  const [reporterPhone, setReporterPhone] = useState(currentUser?.noTelepon ?? '');
  const [reporterEmail, setReporterEmail] = useState(currentUser?.email ?? '');
  const [itemName, setItemName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'kat-1');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [foundDate, setFoundDate] = useState(new Date().toISOString().slice(0, 10));
  const [foundLocation, setFoundLocation] = useState('');
  const [chronology, setChronology] = useState('');
  const [destinationLocationId, setDestinationLocationId] = useState<LokasiId>(
    (locations[0]?.id as LokasiId) ?? 'upt-lab'
  );
  const [statementConfirmed, setStatementConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedReport, setSubmittedReport] = useState<LaporanPenemuan | null>(null);

  // Tracking state
  const [trackCode, setTrackCode] = useState('');
  const [trackContact, setTrackContact] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedReport, setTrackedReport] = useState<LaporanPenemuan | null>(null);

  const isStaff = currentUser?.peran === 'petugas' || currentUser?.peran === 'admin';

  const myReports = useMemo(() => {
    if (currentUser?.peran === 'mahasiswa') {
      return foundReports.filter((r) => r.reporterUserId === currentUser.id);
    }
    if (!currentUser) {
      return foundReports.filter((r) => r.guestSessionId === guestSessionId);
    }
    return [];
  }, [foundReports, currentUser, guestSessionId]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setPhotoError(validation.error ?? 'Format foto tidak valid.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch {
      setPhotoError('Gagal membaca berkas foto.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!currentUser) {
      if (!reporterName.trim()) {
        setFormError('Nama lengkap pelapor wajib diisi.');
        return;
      }
      if (!reporterPhone.trim() || reporterPhone.replace(/\D/g, '').length < 8) {
        setFormError('Nomor WhatsApp / kontak aktif wajib diisi (minimal 8 digit).');
        return;
      }
    } else if (!(reporterPhone.trim() || currentUser.noTelepon?.trim())) {
      setFormError('Masukkan nomor WhatsApp / kontak aktif agar petugas mudah menghubungi.');
      return;
    }

    if (!itemName.trim() || !description.trim() || !foundDate || !foundLocation.trim()) {
      setFormError('Lengkapi seluruh kolom informasi barang dan penemuan yang bertanda *.');
      return;
    }
    if (!photoUrl) {
      setFormError('Foto barang wajib diunggah (JPG/PNG, maks. 2 MB).');
      return;
    }
    if (!statementConfirmed) {
      setFormError('Centang pernyataan kebenaran informasi sebelum mengirim laporan.');
      return;
    }

    setSubmitting(true);
    const res = await submitFoundReport({
      reporterName: currentUser ? currentUser.nama : reporterName.trim(),
      reporterNim: currentUser ? currentUser.nim : reporterNim.trim() || undefined,
      reporterPhone: reporterPhone.trim() || currentUser?.noTelepon || '',
      reporterEmail: currentUser ? currentUser.email : reporterEmail.trim() || undefined,
      itemName: itemName.trim(),
      categoryId,
      description: description.trim(),
      photoUrl,
      foundDate,
      foundLocation: foundLocation.trim(),
      chronology: chronology.trim() || undefined,
      destinationLocationId,
      statementConfirmed,
    });
    setSubmitting(false);

    if (!res.ok || !res.report) {
      setFormError(res.error ?? 'Gagal mengirim laporan penemuan.');
      return;
    }

    setSubmittedReport(res.report);
    setItemName('');
    setDescription('');
    setPhotoUrl('');
    setFoundLocation('');
    setChronology('');
    setStatementConfirmed(false);
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedReport(null);
    if (!trackCode.trim() || !trackContact.trim()) {
      setTrackError('Masukkan kode laporan dan nomor WhatsApp/email pelapor.');
      return;
    }
    setTrackLoading(true);
    const res = await trackFoundReport(trackCode.trim(), trackContact.trim());
    setTrackLoading(false);
    if (!res.ok || !res.report) {
      setTrackError(res.error ?? 'Laporan tidak ditemukan atau kontak tidak sesuai.');
      return;
    }
    setTrackedReport(res.report);
  };

  const selectedPos = getLocationById(destinationLocationId);

  const renderReportDetailCard = (rep: LaporanPenemuan) => {
    const pos = getLocationById(rep.destinationLocationId);
    return (
      <div
        key={rep.id}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-extrabold text-violet-800">
                {rep.reportCode}
              </span>
              <ReportStatusBadge status={rep.status} />
            </div>
            <h3 className="mt-1 text-base font-extrabold text-slate-900">
              {rep.itemName}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {getCategoryName(rep.categoryId)} • Dilaporkan{' '}
              {formatTanggalWaktuIndonesia(rep.createdAt)}
            </p>
          </div>
          <img
            src={rep.photoUrl}
            alt={rep.itemName}
            className="h-16 w-20 rounded-xl border border-slate-200 bg-slate-100 object-cover"
          />
        </div>

        <div className="mt-3.5 grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="font-bold text-slate-500 uppercase">Pos Tujuan Penyerahan</p>
            <p className="mt-0.5 font-bold text-slate-900">{pos.nama}</p>
            <p className="text-slate-600">{pos.lokasi}</p>
            <p className="mt-0.5 text-slate-500">{pos.jamOperasional}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="font-bold text-slate-500 uppercase">Detail Penemuan</p>
            <p className="mt-0.5 font-semibold text-slate-800">
              {formatTanggalIndonesia(rep.foundDate)}
            </p>
            <p className="text-slate-600">{rep.foundLocation}</p>
            <p className="mt-1 text-slate-500 line-clamp-2">{rep.description}</p>
          </div>
        </div>

        {rep.rejectionReason && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <p className="font-bold">Catatan Penolakan / Perbaikan:</p>
            <p className="mt-0.5">{rep.rejectionReason}</p>
          </div>
        )}

        {rep.adminNote && (
          <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900">
            <p className="font-bold">Catatan Pengawasan Administrator:</p>
            <p className="mt-0.5">{rep.adminNote}</p>
          </div>
        )}

        {rep.riwayatStatus.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Riwayat Perkembangan Laporan
            </p>
            <ol className="space-y-2">
              {rep.riwayatStatus.map((h, idx) => (
                <li
                  key={`${rep.id}-h-${idx}`}
                  className="flex items-start gap-2.5 text-xs"
                >
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-600" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{h.status}</span>
                    <span className="text-slate-500">
                      {' '}
                      • {formatTanggalWaktuIndonesia(h.waktu)} • {h.olehNama}
                    </span>
                    {h.catatan && (
                      <p className="mt-0.5 text-slate-600">{h.catatan}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-amikom-950 via-amikom-900 to-violet-700 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300">
          <FilePlus2 className="h-3.5 w-3.5" />
          Layanan Terbuka • Login &amp; Tanpa Login (UC-10)
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Laporkan Penemuan Barang
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-violet-100">
          Menemukan barang di lingkungan Universitas Amikom Yogyakarta? Laporkan di sini dan
          pilih Pos tujuan penyerahan. Barang baru akan tampil di katalog publik setelah
          diterima secara fisik dan diverifikasi oleh Petugas Pos (tanpa menunggu ACC
          Administrator).
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('form');
              setSubmittedReport(null);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'form'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <FilePlus2 className="h-4 w-4" />
            Formulir Laporan
          </button>
          <button
            type="button"
            onClick={() => setTab('lacak')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'lacak'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Search className="h-4 w-4" />
            Riwayat &amp; Lacak Laporan ({myReports.length})
          </button>
        </div>
      </div>

      {isStaff && tab === 'form' && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Anda sedang masuk sebagai {currentUser?.peran === 'petugas' ? 'Petugas Pos' : 'Administrator'}</p>
            <p className="mt-0.5 text-xs">
              Formulir pelaporan penemuan ditujukan untuk Pengunjung atau akun User. Petugas
              Pos dapat langsung mencatat barang fisik melalui menu Pendataan Barang atau
              memverifikasi laporan pada menu Verifikasi Penerimaan Barang.
            </p>
          </div>
        </div>
      )}

      {tab === 'form' && submittedReport && (
        <div className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-emerald-950">
                Laporan Penemuan Berhasil Dikirim!
              </h2>
              <p className="mt-1 text-sm text-emerald-900/90">
                Simpan kode laporan Anda dan serahkan barang fisik langsung ke Pos tujuan
                tanpa perlu menunggu persetujuan Administrator.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Kode Laporan</p>
              <p className="mt-1 font-mono text-lg font-extrabold text-violet-800">
                {submittedReport.reportCode}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 sm:col-span-2">
              <p className="text-[11px] font-bold text-slate-500 uppercase">
                Pos Tujuan Penyerahan
              </p>
              <p className="mt-1 text-sm font-extrabold text-slate-900">
                {getLocationById(submittedReport.destinationLocationId).nama} —{' '}
                {getLocationById(submittedReport.destinationLocationId).lokasi}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Jam layanan:{' '}
                {getLocationById(submittedReport.destinationLocationId).jamOperasional}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setTrackCode(submittedReport.reportCode);
                setTrackContact(submittedReport.reporterPhone);
                setTab('lacak');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
            >
              <ClipboardCheck className="h-4 w-4" />
              Pantau Status Laporan
            </button>
            <button
              type="button"
              onClick={() => setSubmittedReport(null)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Buat Laporan Lain
            </button>
          </div>
        </div>
      )}

      {tab === 'form' && !submittedReport && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Bagian A: Identitas Pelapor */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-sm font-extrabold text-violet-900 uppercase">
                A. Identitas Pelapor
              </h2>
              <p className="text-xs text-slate-500">
                {currentUser
                  ? 'Terisi otomatis dari profil akun Anda.'
                  : 'Isi nama dan nomor WhatsApp aktif agar Petugas Pos dapat menghubungi bila diperlukan.'}
              </p>
            </div>

            {currentUser ? (
              <div className="grid gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-slate-500">Nama Pelapor</p>
                  <p className="mt-0.5 font-bold text-slate-900">{currentUser.nama}</p>
                </div>
                <div>
                  <p className="text-slate-500">NIM / Identitas Kampus</p>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {currentUser.nim || '-'}
                  </p>
                </div>
                <div>
                  <label className="block text-slate-500">
                    Nomor Telepon / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="mt-1 w-full rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nomor WhatsApp / Kontak Aktif *
                  </label>
                  <input
                    type="tel"
                    required
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="email@students.amikom.ac.id"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Bagian B: Informasi Barang */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-sm font-extrabold text-violet-900 uppercase">
                B. Informasi Barang Temuan
              </h2>
              <p className="text-xs text-slate-500">
                Cantumkan deskripsi umum yang jelas (hindari menuliskan rahasia kepemilikan
                sensitif).
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-12">
              <div className="md:col-span-5">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Foto Barang (JPG/PNG, maks. 2 MB) *
                </label>
                {photoUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                    <img
                      src={photoUrl}
                      alt="Pratinjau barang temuan"
                      className="aspect-[4/3] w-full object-contain p-2"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="absolute top-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600 text-white shadow-sm hover:bg-rose-700"
                      aria-label="Hapus foto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 p-4 text-center transition hover:border-violet-500 hover:bg-violet-50">
                    <ImagePlus className="h-8 w-8 text-violet-600" />
                    <span className="text-xs font-bold text-violet-900">
                      Pilih Foto Barang
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Format JPG atau PNG (maksimal 2 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                )}
                {photoError && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">{photoError}</p>
                )}
              </div>

              <div className="space-y-4 md:col-span-7">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nama Barang *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Contoh: Mouse Wireless Hitam / Dompet Kulit"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Kategori Barang *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Deskripsi Barang *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tuliskan warna, merek, kondisi fisik, atau detail umum barang..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Bagian C: Informasi Penemuan */}
          <section className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h2 className="text-sm font-extrabold text-violet-900 uppercase">
                C. Informasi Penemuan &amp; Pos Tujuan
              </h2>
              <p className="text-xs text-slate-500">
                Pilih salah satu Pos resmi kampus yang dikelola di sistem untuk menyerahkan
                barang fisik.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tanggal Ditemukan *
                </label>
                <input
                  type="date"
                  required
                  value={foundDate}
                  onChange={(e) => setFoundDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Lokasi Ditemukan *
                </label>
                <input
                  type="text"
                  required
                  value={foundLocation}
                  onChange={(e) => setFoundLocation(e.target.value)}
                  placeholder="Contoh: Lab Komputer 2.2 Gedung 2"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Keterangan Tambahan / Kronologi (Opsional)
              </label>
              <textarea
                rows={2}
                value={chronology}
                onChange={(e) => setChronology(e.target.value)}
                placeholder="Ceritakan singkat waktu atau situasi penemuan barang..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-700">
                Pilih Pos Tujuan Penyerahan Barang *
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {locations.map((loc) => {
                  const active = destinationLocationId === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setDestinationLocationId(loc.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-violet-700 bg-violet-50 ring-2 ring-violet-600/20'
                          : 'border-slate-200 bg-white hover:border-violet-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                          <MapPin className="h-4 w-4 text-violet-700" />
                          {loc.nama}
                        </span>
                        {active && (
                          <span className="rounded-full bg-violet-700 px-2 py-0.5 text-[10px] font-bold text-white">
                            Dipilih
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-700">
                        {loc.lokasi}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {loc.jamOperasional}
                      </p>
                    </button>
                  );
                })}
              </div>
              {selectedPos && (
                <p className="mt-2 text-xs text-slate-500">
                  Setelah mengirim laporan, Anda dapat langsung membawa barang fisik ke{' '}
                  <strong className="text-slate-800">{selectedPos.nama}</strong> (
                  {selectedPos.lokasi}).
                </p>
              )}
            </div>
          </section>

          {/* Bagian D: Konfirmasi */}
          <section className="space-y-4 border-t border-slate-100 pt-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={statementConfirmed}
                onChange={(e) => setStatementConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-700 focus:ring-violet-600"
              />
              <span>
                Saya menyatakan bahwa informasi, deskripsi, dan foto barang yang dilaporkan
                adalah benar serta akan menyerahkan barang fisik tersebut ke{' '}
                <strong>{selectedPos.nama}</strong> untuk diverifikasi Petugas Pos.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRoute('beranda')}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || isStaff}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-violet-800 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Kirim Laporan Penemuan
              </button>
            </div>
          </section>
        </form>
      )}

      {tab === 'lacak' && (
        <div className="mt-6 space-y-6">
          {/* Form Lacak Aman */}
          <form
            onSubmit={handleTrack}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-2 text-violet-900">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-extrabold">
                Lacak Status Laporan dengan Kode Unik
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Untuk keamanan privasi, pelacakan publik memerlukan kode laporan dan nomor
              WhatsApp atau email yang digunakan saat melapor.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Kode Laporan (mis: LPR-2026-402)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none sm:col-span-5"
              />
              <input
                type="text"
                value={trackContact}
                onChange={(e) => setTrackContact(e.target.value)}
                placeholder="No. WhatsApp atau Email pelapor"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none sm:col-span-5"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-60 sm:col-span-2"
              >
                {trackLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Lacak
              </button>
            </div>

            {trackError && (
              <p className="mt-3 text-xs font-semibold text-rose-600">{trackError}</p>
            )}
          </form>

          {trackedReport && (
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-violet-800 uppercase">
                Hasil Pelacakan
              </p>
              {renderReportDetailCard(trackedReport)}
            </div>
          )}

          {/* Riwayat Sesi / Akun */}
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              {currentUser
                ? 'Riwayat Laporan Penemuan Akun Anda'
                : 'Riwayat Laporan dari Sesi Browser Ini'}
            </h2>
            {myReports.length === 0 ? (
              <EmptyState
                title="Belum Ada Laporan Penemuan"
                description="Laporan yang Anda kirimkan melalui formulir akan tampil di sini beserta perkembangan statusnya."
              />
            ) : (
              <div className="space-y-4">
                {myReports.map((rep) => renderReportDetailCard(rep))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
