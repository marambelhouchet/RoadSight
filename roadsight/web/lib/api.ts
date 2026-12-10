/**
 * Client HTTP. Toutes les requêtes passent par /api/proxy (route serveur) qui ajoute le jeton
 * stocké dans un cookie httpOnly : le navigateur ne voit jamais le JWT.
 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, method: 'GET' | 'POST' | 'PATCH', body?: unknown): Promise<T> {
  const res = await fetch(`/api/proxy${path}`, {
    method,
    cache: 'no-store',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.href = '/login?expired=1';
  }
  if (!res.ok) {
    let detail = res.statusText || 'Erreur';
    try {
      const j = await res.json();
      if (typeof j.detail === 'string') detail = j.detail;
      else if (Array.isArray(j.detail)) detail = j.detail.map((d: { msg: string }) => d.msg).join(' ');
    } catch {
      /* corps non JSON : on garde le statut */
    }
    throw new ApiError(res.status, detail);
  }
  return (await res.json()) as T;
}

export const apiGet = <T>(path: string) => request<T>(path, 'GET');
export const apiSend = <T>(path: string, method: 'POST' | 'PATCH', body?: unknown) =>
  request<T>(path, method, body);

export async function apiBlob(path: string): Promise<Blob> {
  const res = await fetch(`/api/proxy${path}`, { cache: 'no-store' });
  if (!res.ok) throw new ApiError(res.status, res.statusText);
  return res.blob();
}
