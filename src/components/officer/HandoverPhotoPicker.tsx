import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FolderOpen,
  Info,
  Loader2,
  RefreshCw,
  VideoOff,
} from 'lucide-react';
import { SAMPLE_HANDOVER_PHOTOS } from '../../data/seedData';
import { readFileAsDataUrl, validateImageFile } from '../../utils/validators';

interface HandoverPhotoPickerProps {
  value: string;
  onChange: (dataUrlOrPath: string) => void;
}

export const HandoverPhotoPicker: React.FC<HandoverPhotoPickerProps> = ({
  value,
  onChange,
}) => {
  const [sourceMode, setSourceMode] = useState<'camera' | 'file'>('file');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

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
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error ?? 'Berkas foto tidak valid.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await new Promise((r) => window.setTimeout(r, 250));
      onChange(dataUrl);
      stopCamera();
    } catch {
      setError('Gagal mengunggah dan memproses foto dokumentasi.');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenLiveCamera = async () => {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        'Browser ini tidak mendukung akses kamera langsung. Gunakan tombol "Ambil via Kamera HP" atau pilih foto dari perangkat.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      setCameraStream(stream);
      setCameraActive(true);
    } catch {
      setError(
        'Izin kamera ditolak atau kamera tidak tersedia (akses kamera memerlukan izin pengguna dan koneksi HTTPS). Anda tetap dapat memilih foto dari perangkat.'
      );
    }
  };

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Gagal menangkap gambar dari kamera.');
      return;
    }
    setUploading(true);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onChange(dataUrl);
    stopCamera();
    setUploading(false);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Pratinjau Foto atau Live Camera */}
      <div className="space-y-2.5">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
          {cameraActive ? (
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-64 w-full object-cover"
              />
              <div className="absolute right-3 bottom-3 left-3 flex justify-center gap-2">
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
          ) : (
            <img
              src={value}
              alt="Pratinjau foto dokumentasi penyerahan"
              className="h-64 w-full bg-slate-100 object-cover"
            />
          )}

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 text-white">
              <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses &amp; menyimpan foto...
              </div>
            </div>
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          Pratinjau foto yang akan disimpan bersama data penyerahan dan arsip Barang Sudah Diambil.
        </p>
      </div>

      {/* Pilihan Metode Unggah */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setSourceMode('camera');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              sourceMode === 'camera'
                ? 'bg-white text-emerald-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="h-4 w-4" />
            Ambil Foto dengan Kamera
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceMode('file');
              stopCamera();
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              sourceMode === 'file'
                ? 'bg-white text-emerald-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderOpen className="h-4 w-4" />
            Pilih Foto dari Perangkat
          </button>
        </div>

        {sourceMode === 'camera' ? (
          <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-bold text-emerald-950">
              Ambil Foto Langsung di Pos Penyerahan
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleOpenLiveCamera}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Camera className="h-4 w-4" />
                {cameraActive ? 'Kamera Aktif' : 'Buka Kamera Browser'}
              </button>

              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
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
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>
                Akses kamera memerlukan izin browser dan koneksi <strong>HTTPS</strong> (atau
                localhost). Jika tidak didukung atau ditolak, silakan beralih ke tab{' '}
                <strong>Pilih Foto dari Perangkat</strong>.
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50 px-4 py-4 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100">
              <FolderOpen className="h-4 w-4" />
              Pilih Foto dari Komputer / Galeri HP (JPG/PNG, maks. 2 MB)
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-600">
            Atau gunakan contoh foto dokumentasi untuk pengujian demo:
          </p>
          <div className="space-y-1.5">
            {SAMPLE_HANDOVER_PHOTOS.map((opt) => (
              <button
                key={opt.url}
                type="button"
                onClick={() => {
                  stopCamera();
                  onChange(opt.url);
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  value === opt.url
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{opt.label}</span>
                {value === opt.url && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
