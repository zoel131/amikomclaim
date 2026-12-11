export const GUEST_SESSION_KEY = 'amikomclaim_guest_session_id';

export function getOrCreateGuestSessionId(): string {
  try {
    const existing = localStorage.getItem(GUEST_SESSION_KEY);
    if (existing && existing.trim()) return existing;
    const created = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(GUEST_SESSION_KEY, created);
    return created;
  } catch {
    return `guest-fallback-${Date.now()}`;
  }
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const guestSessionId = getOrCreateGuestSessionId();
  const headers = new Headers(options.headers || {});
  headers.set('X-Guest-Session', guestSessionId);

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(path, {
      ...options,
      headers,
      credentials: 'include',
    });
    const json = (await res.json().catch(() => ({}))) as T & {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        error: json.error || `Permintaan gagal (HTTP ${res.status}).`,
      };
    }
    return { ok: true, data: json };
  } catch {
    return {
      ok: false,
      error:
        'Tidak dapat terhubung ke server Express + MySQL. Pastikan backend berjalan di port 4000.',
    };
  }
}
