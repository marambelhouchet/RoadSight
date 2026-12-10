/**
 * Point d'entrée unique des données. Basculer de "mock" à "api" se fait dans lib/config.ts
 * (NEXT_PUBLIC_DATA_MODE). Aucun composant n'appelle fetch directement.
 */
import { isMock } from './config';
import { apiBlob, apiGet, apiSend } from './api';
import { mock } from './mock';
import type {
  Detection, DetectionFilters, Role, Segment, SessionItem, Stats, Statut, Usager, UserRow,
} from './domain';

const qs = (obj: Record<string, string | number | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  return p.toString();
};

export const data = {
  detections(f: DetectionFilters = {}): Promise<Detection[]> {
    if (isMock) return mock.detections(f);
    const q = qs({ classe: f.classe, gravite: f.gravite, statut: f.statut, date_min: f.date_min, limit: f.limit });
    return apiGet<Detection[]>(`/detections${q ? `?${q}` : ''}`);
  },
  review(limit = 50): Promise<Detection[]> {
    return isMock ? mock.review(limit) : apiGet<Detection[]>(`/admin/review?limit=${limit}`);
  },
  segments(usager: Usager): Promise<Segment[]> {
    return isMock ? mock.segments(usager) : apiGet<Segment[]>(`/segments?usager=${usager}`);
  },
  stats(): Promise<Stats> {
    return isMock ? mock.stats() : apiGet<Stats>('/admin/stats');
  },
  users(): Promise<UserRow[]> {
    return isMock ? mock.users() : apiGet<UserRow[]>('/admin/users');
  },
  me(): Promise<UserRow> {
    return isMock ? mock.me() : apiGet<UserRow>('/me');
  },
  sessions(): Promise<SessionItem[]> {
    return isMock ? mock.sessions() : apiGet<SessionItem[]>('/sessions');
  },
  setStatus(id: number, statut: Exclude<Statut, 'a_valider'>): Promise<{ ok: true }> {
    return isMock ? mock.setStatus(id, statut) : apiSend<{ ok: true }>(`/detections/${id}`, 'PATCH', { statut });
  },
  setRole(uid: number, role: Role): Promise<{ ok: true }> {
    return isMock
      ? mock.setRole(uid, role)
      : apiSend<{ ok: true }>(`/admin/users/${uid}/role`, 'PATCH', { role });
  },
  startSession(): Promise<{ id: number }> {
    return isMock
      ? mock.startSession()
      : apiSend<{ id: number }>('/sessions', 'POST', { appareil: 'web-next', version_modele: 'web-0.2' });
  },
  endSession(id: number, km: number): Promise<{ ok: true }> {
    return isMock
      ? mock.endSession(id, km)
      : apiSend<{ ok: true }>(`/sessions/${id}/end?distance_km=${km.toFixed(2)}`, 'POST');
  },
  /** Export CSV des détections. En mode démo, le CSV est généré depuis les données fictives. */
  async exportDetectionsCsv(): Promise<Blob> {
    if (!isMock) return apiBlob('/export/detections.csv');
    const rows = await mock.detections({});
    const head = 'id,classe,confiance,gravite,statut,horodatage,lat,lon,route';
    const lines = rows.map((d) =>
      [d.id, d.classe, d.confiance, d.gravite, d.statut, d.horodatage, d.lat, d.lon, d.route ?? ''].join(','),
    );
    return new Blob([[head, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  },
  /** Export GeoJSON des obstacles. Démo : points des détections validées. */
  async exportObstaclesGeoJson(): Promise<Blob> {
    if (!isMock) return apiBlob('/export/obstacles.geojson');
    const rows = (await mock.detections({ statut: 'valide' })).map((d) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [d.lon, d.lat] },
      properties: { id: d.id, classe: d.classe, gravite: d.gravite },
    }));
    return new Blob([JSON.stringify({ type: 'FeatureCollection', features: rows })], {
      type: 'application/geo+json',
    });
  },
};
