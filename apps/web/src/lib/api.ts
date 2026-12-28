const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ptb_access_token');
}

export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem('ptb_access_token', accessToken);
  localStorage.setItem('ptb_refresh_token', refreshToken);
}

export function clearTokens() {
  localStorage.removeItem('ptb_access_token');
  localStorage.removeItem('ptb_refresh_token');
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? 'Yêu cầu thất bại');
  }
  return data as T;
}
