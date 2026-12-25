export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB sesuai NFR-05
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export interface PhoneValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(file: File): ImageValidationResult {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Format foto harus JPG atau PNG sesuai ketentuan sistem (NFR-05).',
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran berkas foto maksimal 2 MB.',
    };
  }
  return { valid: true };
}

export function validateOptionalPhone(raw: string): PhoneValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true };
  }
  if (!/^[+\d\s\-()]+$/.test(trimmed)) {
    return {
      valid: false,
      error:
        'Format nomor WhatsApp tidak valid (gunakan awalan 08... atau +62..., 8–15 digit).',
    };
  }
  const digits = trimmed.replace(/\D/g, '');
  const validPrefix = digits.startsWith('0') || digits.startsWith('62');
  if (digits.length < 8 || digits.length > 15 || !validPrefix) {
    return {
      valid: false,
      error:
        'Format nomor WhatsApp tidak valid (gunakan awalan 08... atau +62..., 8–15 digit).',
    };
  }
  return { valid: true };
}

export function formatWhatsAppUrl(phone?: string | null): string | null {
  const trimmed = (phone ?? '').trim();
  if (!trimmed) return null;
  if (!validateOptionalPhone(trimmed).valid) return null;
  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  return digits.length >= 9 ? `https://wa.me/${digits}` : null;
}

export function dataUrlByteSize(dataUrl: string): number {
  const base64Idx = dataUrl.indexOf(',');
  if (base64Idx === -1) return 0;
  const base64 = dataUrl.slice(base64Idx + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal memproses berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElementFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat berkas gambar untuk kompresi.'));
    img.src = url;
  });
}

function drawScaledToCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  quality: number
): string {
  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight, 1));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak dapat memproses kanvas gambar.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export interface CompressImageResult {
  dataUrl: string;
  compressed: boolean;
  originalBytes?: number;
  finalBytes: number;
}

const COMPRESSION_STEPS: Array<[number, number]> = [
  [1920, 0.85],
  [1600, 0.8],
  [1440, 0.72],
  [1280, 0.65],
  [1024, 0.58],
  [800, 0.5],
];

export async function compressImageToDataUrl(
  source: File | HTMLVideoElement,
  options?: { maxBytes?: number; maxDimension?: number }
): Promise<CompressImageResult> {
  const maxBytes = options?.maxBytes ?? MAX_IMAGE_BYTES;

  if (source instanceof File) {
    if (!ALLOWED_IMAGE_TYPES.includes(source.type)) {
      throw new Error('Format foto harus JPG atau PNG.');
    }
    if (source.size <= maxBytes) {
      const dataUrl = await readFileAsDataUrl(source);
      return {
        dataUrl,
        compressed: false,
        originalBytes: source.size,
        finalBytes: source.size,
      };
    }

    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await loadImageElementFromUrl(objectUrl);
      const srcWidth = img.naturalWidth || img.width;
      const srcHeight = img.naturalHeight || img.height;
      for (const [stepDim, quality] of COMPRESSION_STEPS) {
        const capDim = options?.maxDimension
          ? Math.min(options.maxDimension, stepDim)
          : stepDim;
        const dataUrl = drawScaledToCanvas(img, srcWidth, srcHeight, capDim, quality);
        const finalBytes = dataUrlByteSize(dataUrl);
        if (finalBytes <= maxBytes) {
          return {
            dataUrl,
            compressed: true,
            originalBytes: source.size,
            finalBytes,
          };
        }
      }
      throw new Error(
        'Ukuran foto melebihi 2 MB meski sudah dikompresi. Pilih foto dengan resolusi lebih kecil.'
      );
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const srcWidth = source.videoWidth || 1280;
  const srcHeight = source.videoHeight || 720;
  const capMax = options?.maxDimension ?? 1600;
  for (const [stepDim, quality] of COMPRESSION_STEPS) {
    const dataUrl = drawScaledToCanvas(
      source,
      srcWidth,
      srcHeight,
      Math.min(capMax, stepDim),
      quality
    );
    const finalBytes = dataUrlByteSize(dataUrl);
    if (finalBytes <= maxBytes) {
      return {
        dataUrl,
        compressed: finalBytes < srcWidth * srcHeight,
        finalBytes,
      };
    }
  }
  throw new Error('Hasil jepretan kamera melebihi 2 MB. Coba ulangi pengambilan foto.');
}

export function formatBytesReadable(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatTanggalIndonesia(dateStr: string): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTanggalWaktuIndonesia(dateTimeStr: string): string {
  if (!dateTimeStr) return '-';
  const date = new Date(dateTimeStr);
  if (Number.isNaN(date.getTime())) return dateTimeStr;
  return (
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date) + ' WIB'
  );
}

export function getDateOnly(dateTimeStr: string): string {
  if (!dateTimeStr) return '';
  return dateTimeStr.slice(0, 10);
}
