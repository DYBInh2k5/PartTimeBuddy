const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ptb_access_token');
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ptb_refresh_token');
}

export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('ptb_access_token', accessToken);
  localStorage.setItem('ptb_refresh_token', refreshToken);
}

export function clearTokens() {
  localStorage.removeItem('ptb_access_token');
  localStorage.removeItem('ptb_refresh_token');
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearTokens();
          return null;
        }
        const data = (await res.json()) as { accessToken: string; refreshToken: string };
        setTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function apiFetch<T>(path: string, init?: RequestInit, retry = true): Promise<T> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      return apiFetch<T>(path, init, false);
    }
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? 'Yêu cầu thất bại');
  }
  return data as T;
}
