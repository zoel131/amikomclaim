import type { GoogleUserPayload } from '../context/AppContext';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          prompt: (momentListener?: (notification: {
            isNotDisplayed: () => boolean;
            isSkippedMoment: () => boolean;
            getNotDisplayedReason: () => string;
          }) => void) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

export function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
}

export function isGoogleAuthConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

let gsiLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Lingkungan browser tidak tersedia.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Gagal memuat layanan Google.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Gagal memuat skrip Google Identity Services.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function verifyGoogleTokenOnBackend(
  credential: string
): Promise<{ ok: boolean; user?: GoogleUserPayload; error?: string }> {
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      user?: GoogleUserPayload;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.user) {
      return {
        ok: false,
        error: data.error ?? 'Verifikasi token Google pada server gagal.',
      };
    }
    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error:
        'Endpoint verifikasi backend (/api/auth/google) tidak terjangkau pada lingkungan lokal ini. Gunakan deployment Vercel dengan env GOOGLE_CLIENT_ID & SESSION_SECRET.',
    };
  }
}

export async function signInWithGoogleOAuth(): Promise<{
  ok: boolean;
  user?: GoogleUserPayload;
  error?: string;
  notConfigured?: boolean;
}> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    return {
      ok: false,
      notConfigured: true,
      error:
        'Konfigurasi Google OAuth (VITE_GOOGLE_CLIENT_ID & GOOGLE_CLIENT_ID) belum diisi pada environment project. Lihat GOOGLE_AUTH_SETUP.md untuk panduan pengaturannya.',
    };
  }

  try {
    await loadGoogleIdentityScript();
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Tidak dapat memuat layanan Google Identity Services.',
    };
  }

  if (!window.google?.accounts?.id) {
    return {
      ok: false,
      error: 'Layanan Google Identity Services tidak tersedia di peramban ini.',
    };
  }

  const credential = await new Promise<string | null>((resolve) => {
    let settled = false;
    window.google!.accounts.id.initialize({
      client_id: clientId,
      callback: (resp) => {
        if (settled) return;
        settled = true;
        resolve(resp.credential ?? null);
      },
    });
    window.google!.accounts.id.prompt((notification) => {
      if (settled) return;
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        settled = true;
        resolve(null);
      }
    });
  });

  if (!credential) {
    return {
      ok: false,
      error:
        'Popup Google Sign-In dibatalkan atau diblokir oleh peramban. Pastikan pop-up diizinkan dan origin terdaftar pada Google Cloud Console.',
    };
  }

  return verifyGoogleTokenOnBackend(credential);
}

export interface RenderGoogleButtonOptions {
  mode: 'login' | 'register';
  onVerifying?: () => void;
  onResult: (res: { ok: boolean; user?: GoogleUserPayload; error?: string }) => void;
}

export async function renderGoogleSignInButton(
  container: HTMLElement,
  options: RenderGoogleButtonOptions
): Promise<() => void> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    return () => {};
  }

  let disposed = false;
  await loadGoogleIdentityScript();

  if (disposed) {
    return () => {};
  }
  if (!window.google?.accounts?.id) {
    throw new Error('Layanan Google Identity Services tidak tersedia di peramban ini.');
  }

  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: async (resp) => {
      if (disposed) return;
      if (!resp.credential) {
        options.onResult({
          ok: false,
          error: 'Token kredensial Google tidak diterima. Silakan coba lagi.',
        });
        return;
      }
      options.onVerifying?.();
      const verified = await verifyGoogleTokenOnBackend(resp.credential);
      if (!disposed) {
        options.onResult(verified);
      }
    },
  });

  container.innerHTML = '';
  const width = Math.max(240, Math.min(400, Math.floor(container.clientWidth || 360)));
  window.google.accounts.id.renderButton(container, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: options.mode === 'login' ? 'signin_with' : 'signup_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    locale: 'id',
    width,
  });

  return () => {
    disposed = true;
    container.innerHTML = '';
  };
}
