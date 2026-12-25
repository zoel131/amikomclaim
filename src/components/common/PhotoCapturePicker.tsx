import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FolderOpen,
  ImagePlus,
  Info,
  Loader2,
  RefreshCw,
  Trash2,
  VideoOff,
} from 'lucide-react';
import {
  ALLOWED_IMAGE_TYPES,
  compressImageToDataUrl,
  formatBytesReadable,
} from '../../utils/validators';

export interface SamplePhotoOption {
  label: string;
  url: string;
}

export interface PhotoCapturePickerProps {
  value: string;
  onChange: (dataUrlOrPath: string) => void;
  accent?: 'emerald' | 'violet';
  previewCaption?: string;
  emptyLabel?: string;
  cameraTitle?: string;
  allowClear?: boolean;
  sampleOptions?: SamplePhotoOption[];
  layout?: 'horizontal' | 'stacked';
}

const ACCENT_STYLES = {
  emerald: {
    tabActive: 'bg-white text-emerald-800 shadow-2xs',
    box: 'border-emerald-200 bg-emerald-50/70',
    boxTitle: 'text-emerald-950',
    primaryBtn: 'bg-emerald-600 text-white hover:bg-emerald-700',
    secondaryBtn: 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50',
    dropzone: 'border-emerald-400 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    infoIcon: 'text-emerald-700',
    sampleActive: 'border-emerald-500 bg-emerald-50 text-emerald-900',
    sampleIcon: 'text-emerald-600',
  },
  violet: {
    tabActive: 'bg-white text-violet-800 shadow-2xs',
    box: 'border-violet-200 bg-violet-50/70',
    boxTitle: 'text-violet-950',
    primaryBtn: 'bg-violet-700 text-white hover:bg-violet-800',
    secondaryBtn: 'border-violet-300 bg-white text-violet-800 hover:bg-violet-50',
    dropzone: 'border-violet-300 bg-violet-50/60 text-violet-900 hover:bg-violet-100/70',
    infoIcon: 'text-violet-700',
    sampleActive: 'border-violet-500 bg-violet-50 text-violet-900',
    sampleIcon: 'text-violet-700',
  },
};

function getCameraErrorMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Izin kamera ditolak oleh peramban. Izinkan akses kamera di pengaturan browser atau gunakan tombol "Pilih File".';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Kamera tidak terdeteksi pada perangkat ini. Anda tetap dapat mengunggah foto melalui tombol "Pilih File".';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut atau gunakan tombol "Pilih File".';
  }
  return 'Kamera tidak tersedia atau akses ditolak (memerlukan izin pengguna dan koneksi HTTPS). Anda tetap dapat memilih foto melalui tombol "Pilih File".';
}

export const PhotoCapturePicker: React.FC<PhotoCapturePickerProps> = ({
  value,
  onChange,
  accent = 'emerald',
  previewCaption = 'Pratinjau foto (JPG/PNG, maksimal 2 MB).',
  emptyLabel = 'Belum ada foto dipilih',
  cameraTitle = 'Ambil Foto Langsung dengan Kamera',
  allowClear = true,
  sampleOptions,
  layout = 'horizontal',
}) => {
  const theme = ACCENT_STYLES[accent];
  const [sourceMode, setSourceMode] = useState<'camera' | 'file'>('file');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [compressionNote, setCompressionNote] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    setCameraStream((prev) => {
      if (prev) {
        prev.getTracks().forEach((t) => t.stop());
      }
      return null;
    });
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraStream]);

  useEffect(() => {
    if (cameraActive && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraActive, cameraStream]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setCompressionNote('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Format foto harus JPG atau PNG.');
      return;
    }

    setUploading(true);
    try {
      const result = await compressImageToDataUrl(file);
      onChange(result.dataUrl);
      if (result.compressed && result.originalBytes) {
        setCompressionNote(
          `Foto otomatis dikompresi dari ${formatBytesReadable(
            result.originalBytes
          )} menjadi ${formatBytesReadable(result.finalBytes)}.`
        );
      } else {
        setCompressionNote(`Foto siap diunggah (${formatBytesReadable(result.finalBytes)}).`);
      }
      stopCamera();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah dan memproses berkas foto.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleOpenLiveCamera = useCallback(async () => {
    setError('');
    setCompressionNote('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        'Browser ini tidak mendukung akses kamera langsung. Gunakan tombol "Kamera Native HP" atau beralih ke "Pilih File".'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      setCameraStream((prev) => {
        if (prev) prev.getTracks().forEach((t) => t.stop());
        return stream;
      });
      setCameraActive(true);
    } catch (err) {
      setError(getCameraErrorMessage(err));
    }
  }, []);

  const handleSelectCameraMode = () => {
    setSourceMode('camera');
    setError('');
    void handleOpenLiveCamera();
  };

  const handleCaptureSnapshot = async () => {
    if (!videoRef.current) return;
    setError('');
    setUploading(true);
    try {
      const result = await compressImageToDataUrl(videoRef.current);
      onChange(result.dataUrl);
      setCompressionNote(
        `Foto kamera tersimpan (${formatBytesReadable(result.finalBytes)}).`
      );
      stopCamera();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menangkap gambar dari kamera.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleClearPhoto = () => {
    onChange('');
    setError('');
    setCompressionNote('');
    stopCamera();
  };

  const handleReplacePhoto = () => {
    setError('');
    if (sourceMode === 'camera') {
      void handleOpenLiveCamera();
    } else {
      fileInputRef.current?.click();
    }
  };

  return (
    <div
      className={
        layout === 'horizontal' ? 'grid gap-5 md:grid-cols-2' : 'space-y-3.5'
      }
    >
      {/* Pratinjau Foto atau Live Camera */}
      <div className="space-y-2">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
          {cameraActive ? (
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-60 w-full object-cover"
              />
              <div className="absolute right-3 bottom-3 left-3 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700"
                >
                  <Camera className="h-4 w-4" />
                  Ambil Jepretan
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800/90 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  <VideoOff className="h-4 w-4" />
                  Tutup Kamera
                </button>
              </div>
            </div>
          ) : value ? (
            <div className="bg-slate-100 sm:relative">
              <img
                src={value}
                alt="Pratinjau foto"
                className="h-60 w-full bg-slate-100 object-contain p-1"
              />
              {allowClear && (
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-white p-2 sm:absolute sm:top-2.5 sm:right-2.5 sm:flex sm:items-center sm:gap-1.5 sm:border-0 sm:bg-transparent sm:p-0">
                  <button
                    type="button"
                    onClick={handleReplacePhoto}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-xs hover:bg-slate-900 sm:min-h-0 sm:bg-slate-900/80 sm:text-[11px]"
                    title="Ganti foto"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Ganti Foto
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 sm:min-h-0 sm:bg-rose-600/95 sm:text-[11px]"
                    title="Hapus foto"
                    aria-label="Hapus foto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-60 w-full flex-col items-center justify-center gap-2 bg-slate-50 px-4 text-center text-slate-500">
              <ImagePlus className="h-9 w-9 text-slate-400" />
              <p className="text-xs font-bold text-slate-700">{emptyLabel}</p>
              <p className="text-[11px] text-slate-500">
                Pilih <strong>Ambil Foto</strong> atau <strong>Pilih File</strong> (JPG/PNG,
                maks. 2 MB)
              </p>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 text-white">
              <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses &amp; mengompresi foto...
              </div>
            </div>
          )}
        </div>
        <p className="text-[11px] text-slate-500">{previewCaption}</p>
      </div>

      {/* Pilihan Metode Unggah */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={handleSelectCameraMode}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-bold transition sm:min-h-0 sm:py-2 ${
              sourceMode === 'camera'
                ? theme.tabActive
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="h-4 w-4 shrink-0" />
            <span>Ambil Foto</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('file');
              stopCamera();
              setError('');
            }}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-bold transition sm:min-h-0 sm:py-2 ${
              sourceMode === 'file'
                ? theme.tabActive
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Pilih File</span>
          </button>
        </div>

        {/* Input file tersembunyi untuk tombol "Ganti Foto" */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />

        {sourceMode === 'camera' ? (
          <div className={`space-y-3 rounded-2xl border p-4 ${theme.box}`}>
            <p className={`text-xs font-bold ${theme.boxTitle}`}>{cameraTitle}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleOpenLiveCamera}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${theme.primaryBtn}`}
              >
                <Camera className="h-4 w-4" />
                {cameraActive ? 'Kamera Aktif' : 'Buka Kamera'}
              </button>

              <label
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${theme.secondaryBtn}`}
              >
                <RefreshCw className="h-4 w-4" />
                Kamera Native HP
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-white/80 p-2.5 text-[11px] text-slate-600">
              <Info className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${theme.infoIcon}`} />
              <span>
                Akses kamera memerlukan izin browser dan koneksi <strong>HTTPS</strong> (atau
                localhost). Jika kamera tidak tersedia atau ditolak, gunakan tab{' '}
                <strong>Pilih File</strong>.
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-center text-xs font-bold transition ${theme.dropzone}`}
            >
              <FolderOpen className="h-4 w-4 shrink-0" />
              <span>Pilih Foto JPG/PNG dari Perangkat (otomatis maks. 2 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        )}

        {compressionNote && !error && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
            {compressionNote}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {sampleOptions && sampleOptions.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-600">
              Atau gunakan contoh foto dokumentasi untuk pengujian demo:
            </p>
            <div className="space-y-1.5">
              {sampleOptions.map((opt) => (
                <button
                  key={opt.url}
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setError('');
                    setCompressionNote('');
                    onChange(opt.url);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    value === opt.url
                      ? theme.sampleActive
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt.label}</span>
                  {value === opt.url && (
                    <CheckCircle2 className={`h-4 w-4 ${theme.sampleIcon}`} />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
