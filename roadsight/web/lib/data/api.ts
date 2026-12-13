import type { AdminDataService } from './service';
import { API_BASE_URL } from './config';
import type { AdminUser, Detection, ReviewItem, Segment, Stats } from '@/lib/types';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Requête refusée ou en échec (HTTP ${status})`);
    this.name = 'ApiError';
    this.status = status;
  }
}

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as T;
}

export const apiService: AdminDataService = {
  getStats: () => request<Stats>('/admin/stats'),

  getReview: (limit) => request<ReviewItem[]>(`/admin/review${query({ limit })}`),

  getDetections: (params) =>
    request<Detection[]>(
      `/detections${query({
        classe: params.classe,
        gravite: params.gravite,
        statut: params.statut,
        date_min: params.date_min,
        limit: params.limit,
      })}`,
    ),

  getSegments: (usager) => request<Segment[]>(`/segments${query({ usager })}`),

  getUsers: () => request<AdminUser[]>('/admin/users'),

  setDetectionStatus: (id, statut) =>
    request<Detection>(`/detections/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ statut }),
    }),

  setUserRole: (id, role) =>
    request<AdminUser>(`/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  exportFile: async (kind, filters) => {
    const path = kind === 'detections' ? '/export/detections.csv' : '/export/obstacles.geojson';
    const response = await fetch(
      `${API_BASE_URL}${path}${query({ classe: filters?.classe, date_min: filters?.date_min })}`,
      { credentials: 'include' },
    );
    if (!response.ok) {
      throw new ApiError(response.status);
    }
    return response.blob();
  },
};
