/**
 * Données de démonstration déterministes (graine fixe) pour le contexte de Médenine.
 * Les tracés et les positions sont ILLUSTRATIFS : ils ne reflètent pas un relevé géodésique.
 * Les barèmes de gravité reprennent backend/app/services.py (POIDS et seuils provisoires).
 */
import {
  CLASSES, type Classe, type Detection, type DetectionFilters, type Gravite,
  type Role, type Segment, type SessionItem, type Statut, type Stats, type Usager, type UserRow,
} from './domain';

const POIDS: Record<Classe, number> = {
  nid_de_poule: 5, fissure: 2, debris: 4, ralentisseur: 3, obstacle_lateral: 5, glissiere: 5,
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = makeRng(20220902);
const between = (a: number, b: number) => a + (b - a) * rand();
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const weighted = <T>(items: [T, number][]): T => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) { r -= w; if (r <= 0) return v; }
  return items[items.length - 1][0];
};

function gravite(classe: Classe, conf: number): Gravite {
  const base = POIDS[classe] * conf;
  return base >= 4 ? 'elevee' : base >= 2 ? 'moyenne' : 'faible';
}

/* ---------- Tracés illustratifs (lat, lon) ---------- */
const ROUTE_PATHS: Record<string, { km0: number; count: number; pts: [number, number][] }> = {
  RN1: { km0: 452.1, count: 120, pts: [[33.35, 10.5], [33.28, 10.7], [33.14, 11.1]] },
  RN19: { km0: 0, count: 60, pts: [[33.3549, 10.5055], [33.36, 10.515], [33.37, 10.53]] },
  RL941: { km0: 19.7, count: 100, pts: [[33.82, 10.86], [33.85, 10.86], [33.875, 10.86]] },
};

function pathPoint(pts: [number, number][], t: number): [number, number] {
  const n = pts.length - 1;
  const x = Math.min(Math.max(t, 0), 1) * n;
  const i = Math.min(Math.floor(x), n - 1);
  const f = x - i;
  const [a, b] = [pts[i], pts[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

function pkLabel(km: number): string {
  const k = Math.floor(km);
  const m = Math.round((km - k) * 1000);
  return `${k}+${String(m).padStart(3, '0')}`;
}

/* ---------- Segments ---------- */
interface SegmentRecord extends Segment { stars: Record<Usager, number>; }

const segments: SegmentRecord[] = [];
for (const [route, cfg] of Object.entries(ROUTE_PATHS)) {
  for (let i = 0; i < cfg.count; i++) {
    const t0 = i / cfg.count, t1 = (i + 1) / cfg.count;
    const p0 = pathPoint(cfg.pts, t0), p1 = pathPoint(cfg.pts, t1);
    const stars = {} as Record<Usager, number>;
    for (const u of ['voiture', 'moto', 'velo', 'pieton'] as Usager[]) {
      stars[u] = weighted<number>([[1, 2], [2, 3], [3, 4], [4, 3], [5, 2]]);
    }
    segments.push({
      id: segments.length + 1,
      route,
      pk_debut: pkLabel(cfg.km0 + i * 0.1),
      pk_fin: pkLabel(cfg.km0 + (i + 1) * 0.1),
      etoiles: stars.voiture,
      geometry: { type: 'LineString', coordinates: [[p0[1], p0[0]], [p1[1], p1[0]]] },
      stars,
    });
  }
}

/* ---------- Détections ---------- */
const DAY = 86400000;
const now = Date.now();
const detections: Detection[] = [];
for (let i = 0; i < 400; i++) {
  const seg = pick(segments);
  const t = rand();
  const cfg = ROUTE_PATHS[seg.route];
  const [lat, lon] = pathPoint(cfg.pts, (seg.id - 1) / cfg.count + t / cfg.count);
  const classe = weighted<Classe>([
    ['nid_de_poule', 30], ['fissure', 18], ['debris', 10], ['ralentisseur', 10],
    ['obstacle_lateral', 22], ['glissiere', 10],
  ]);
  const conf = between(0.42, 0.99);
  const statut: Statut = weighted<Statut>([['a_valider', 55], ['valide', 30], ['rejete', 15]]);
  detections.push({
    id: i + 1,
    classe,
    confiance: Math.round(conf * 1000) / 1000,
    gravite: gravite(classe, conf),
    statut,
    horodatage: new Date(now - rand() * 60 * DAY).toISOString(),
    image_url: null,
    lat: lat + between(-0.00005, 0.00005),
    lon: lon + between(-0.00005, 0.00005),
    route: seg.route,
    vitesse: Math.round(between(25, 85)),
    cap: Math.round(between(0, 359)),
    pk: seg.pk_debut,
  });
}

/* ---------- Utilisateurs et sessions (fictifs) ---------- */
const users: UserRow[] = [
  { id: 1, nom: 'Gestionnaire démo', email: 'admin@roadsight.tn', role: 'admin' },
  { id: 2, nom: 'Conducteur démo', email: 'conducteur@roadsight.tn', role: 'conducteur' },
  { id: 3, nom: 'Salma Trabelsi', email: 'salma.t@example.tn', role: 'conducteur' },
  { id: 4, nom: 'Youssef Ben Amor', email: 'youssef.ba@example.tn', role: 'conducteur' },
  { id: 5, nom: 'Amel Gharbi', email: 'amel.g@example.tn', role: 'admin' },
  { id: 6, nom: 'Karim Jlassi', email: 'karim.j@example.tn', role: 'conducteur' },
];

const sessions: SessionItem[] = [];
for (let i = 0; i < 14; i++) {
  const debut = now - rand() * 30 * DAY;
  const duree = between(20, 70) * 60000;
  sessions.push({
    id: 100 + i,
    debut: new Date(debut).toISOString(),
    fin: new Date(debut + duree).toISOString(),
    distance_km: Math.round(between(3, 42) * 10) / 10,
    nb_detections: Math.round(between(0, 26)),
  });
}
sessions.sort((a, b) => (a.debut < b.debut ? 1 : -1));

/* ---------- Accès (simulés avec une latence réaliste) ---------- */
const wait = <T>(v: T): Promise<T> =>
  new Promise((res) => setTimeout(() => res(structuredClone(v)), 120 + rand() * 180));

export const DEMO_ACCOUNTS: Record<string, { role: Role; nom: string }> = {
  'conducteur@roadsight.tn': { role: 'conducteur', nom: 'Conducteur démo' },
  'admin@roadsight.tn': { role: 'admin', nom: 'Gestionnaire démo' },
};
export const DEMO_PASSWORD = 'demo1234';

export const mock = {
  detections(f: DetectionFilters = {}): Promise<Detection[]> {
    let rows = detections.slice();
    if (f.classe) rows = rows.filter((d) => d.classe === f.classe);
    if (f.gravite) rows = rows.filter((d) => d.gravite === f.gravite);
    if (f.statut) rows = rows.filter((d) => d.statut === f.statut);
    if (f.date_min) rows = rows.filter((d) => d.horodatage >= (f.date_min as string));
    rows.sort((a, b) => (a.horodatage < b.horodatage ? 1 : -1));
    return wait(rows.slice(0, f.limit ?? 1000));
  },
  review(limit = 50): Promise<Detection[]> {
    const rows = detections
      .filter((d) => d.statut === 'a_valider')
      .sort((a, b) => a.confiance - b.confiance || (a.horodatage < b.horodatage ? 1 : -1))
      .slice(0, limit);
    return wait(rows);
  },
  segments(usager: Usager): Promise<Segment[]> {
    return wait(segments.map(({ stars, ...s }) => ({ ...s, etoiles: stars[usager] })));
  },
  stats(): Promise<Stats> {
    const km = sessions.reduce((s, x) => s + x.distance_km, 0);
    return wait({
      detections: detections.length,
      a_valider: detections.filter((d) => d.statut === 'a_valider').length,
      valides: detections.filter((d) => d.statut === 'valide').length,
      rejetes: detections.filter((d) => d.statut === 'rejete').length,
      utilisateurs: users.length,
      sessions: sessions.length,
      km: Math.round(km * 10) / 10,
    });
  },
  users(): Promise<UserRow[]> {
    return wait(users);
  },
  me(): Promise<UserRow> {
    return wait(users[0]);
  },
  sessions(): Promise<SessionItem[]> {
    return wait(sessions);
  },
  setStatus(id: number, statut: 'valide' | 'rejete'): Promise<{ ok: true }> {
    const d = detections.find((x) => x.id === id);
    if (d) d.statut = statut;
    return wait({ ok: true as const });
  },
  setRole(uid: number, role: Role): Promise<{ ok: true }> {
    const u = users.find((x) => x.id === uid);
    if (u) u.role = role;
    return wait({ ok: true as const });
  },
  startSession(): Promise<{ id: number }> {
    const id = 1000 + sessions.length + Math.floor(rand() * 1000);
    sessions.unshift({ id, debut: new Date().toISOString(), fin: null, distance_km: 0, nb_detections: 0 });
    return wait({ id });
  },
  endSession(id: number, km: number): Promise<{ ok: true }> {
    const s = sessions.find((x) => x.id === id);
    if (s) { s.fin = new Date().toISOString(); s.distance_km = km; }
    return wait({ ok: true as const });
  },
};

export const CLASS_LIST = CLASSES;
