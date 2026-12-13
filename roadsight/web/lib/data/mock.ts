import type {
  AdminDataService,
} from './service';
import {
  HAZARD_CLASSES,
  ROUTES,
  USAGERS,
  type AdminUser,
  type Detection,
  type DetectionQuery,
  type HazardClass,
  type Role,
  type Route,
  type Segment,
  type Severity,
  type Stats,
  type Usager,
} from '@/lib/types';

const DAY_MS = 86_400_000;
const NETWORK_DELAY_MS = 380;
const SEED = 20260412;
const HISTORY_DAYS = 90;
const DETECTION_COUNT = 2400;
const PLACEHOLDER_IMAGE = '/placeholder.svg?height=96&width=96';

type Anchor = [lat: number, lon: number];

// Indicative geometry for the three surveyed sections around Médenine. Lengths are
// computed from these anchors, so PK values and segment counts stay consistent.
const ROUTE_ANCHORS: Record<Route, Anchor[]> = {
  RN1: [
    [33.56, 10.36],
    [33.46, 10.44],
    [33.36, 10.49],
    [33.3, 10.56],
  ],
  RN19: [
    [33.36, 10.49],
    [33.41, 10.66],
    [33.47, 10.84],
  ],
  RL941: [
    [33.36, 10.49],
    [33.37, 10.36],
    [33.33, 10.25],
  ],
};

const CLASS_WEIGHT: Record<HazardClass, number> = {
  nid_de_poule: 0.3,
  fissure: 0.22,
  debris: 0.1,
  ralentisseur: 0.1,
  obstacle_lateral: 0.16,
  glissiere: 0.12,
};

const CLASS_SEVERITY: Record<HazardClass, number> = {
  nid_de_poule: 0.7,
  fissure: 0.4,
  debris: 0.5,
  ralentisseur: 0.3,
  obstacle_lateral: 0.8,
  glissiere: 0.9,
};

const USAGER_OFFSET: Record<Usager, number> = {
  voiture: 0.3,
  moto: -0.5,
  velo: -0.2,
  pieton: 0,
};

const ROSTER: Array<{ nom: string; role: Role }> = [
  { nom: 'Sana Gharbi', role: 'admin' },
  { nom: 'Mohamed Ben Salah', role: 'admin' },
  { nom: 'Amina Trabelsi', role: 'admin' },
  { nom: 'Youssef Hammami', role: 'conducteur' },
  { nom: 'Ines Mejri', role: 'conducteur' },
  { nom: 'Karim Bouaziz', role: 'conducteur' },
  { nom: 'Rim Chaabane', role: 'conducteur' },
  { nom: 'Anis Ben Othman', role: 'conducteur' },
  { nom: 'Fatma Ghanmi', role: 'conducteur' },
  { nom: 'Sofiane Driss', role: 'conducteur' },
  { nom: 'Hela Zarrouk', role: 'conducteur' },
  { nom: 'Aymen Jebali', role: 'conducteur' },
  { nom: 'Nour Belhaj', role: 'conducteur' },
  { nom: 'Walid Khelifi', role: 'conducteur' },
  { nom: 'Asma Sassi', role: 'conducteur' },
  { nom: 'Skander Triki', role: 'conducteur' },
  { nom: 'Mariem Dridi', role: 'conducteur' },
  { nom: 'Riadh Mansouri', role: 'conducteur' },
  { nom: 'Salma Bouzid', role: 'conducteur' },
  { nom: 'Hichem Lakhal', role: 'conducteur' },
  { nom: 'Dorra Mathlouthi', role: 'conducteur' },
  { nom: 'Ali Ferjani', role: 'conducteur' },
  { nom: 'Wafa Ben Youssef', role: 'conducteur' },
  { nom: 'Tarek Bouslama', role: 'conducteur' },
];

type MockSegment = {
  id: string;
  route: Route;
  pk_debut: number;
  pk_fin: number;
  geometry: Segment['geometry'];
  risk: number;
  evaluations: Record<Usager, number | null>;
};

type MockDataset = {
  segments: MockSegment[];
  detections: Detection[];
  users: AdminUser[];
  sessions: number;
  km: number;
};

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function haversineKm(a: Anchor, b: Anchor): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function polylineLengthKm(anchors: Anchor[]): number {
  let total = 0;
  for (let i = 0; i < anchors.length - 1; i += 1) {
    total += haversineKm(anchors[i], anchors[i + 1]);
  }
  return total;
}

function pointAlong(anchors: Anchor[], km: number): Anchor {
  let remaining = km;
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const from = anchors[i];
    const to = anchors[i + 1];
    const length = haversineKm(from, to);
    if (remaining <= length || i === anchors.length - 2) {
      const t = clamp(remaining / length, 0, 1);
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    }
    remaining -= length;
  }
  return anchors[anchors.length - 1];
}

function pickWeighted<T extends string>(items: readonly T[], weights: Record<T, number>, roll: number): T {
  let cumulative = 0;
  for (const item of items) {
    cumulative += weights[item];
    if (roll <= cumulative) return item;
  }
  return items[items.length - 1];
}

function slug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '.');
}

function buildDataset(): MockDataset {
  const random = createRandom(SEED);
  const now = Date.now();

  const segments: MockSegment[] = [];
  for (const route of ROUTES) {
    const anchors = ROUTE_ANCHORS[route];
    const count = Math.floor(polylineLengthKm(anchors) * 10);
    for (let index = 0; index < count; index += 1) {
      const start = pointAlong(anchors, index / 10);
      const end = pointAlong(anchors, (index + 1) / 10);
      const risk = random();
      const evaluations = {} as Record<Usager, number | null>;
      for (const usager of USAGERS) {
        if (random() < 0.55) {
          evaluations[usager] = null;
          continue;
        }
        const raw = 4.6 - risk * 3.1 + USAGER_OFFSET[usager] + (random() - 0.5) * 1.4;
        evaluations[usager] = clamp(Math.round(raw), 1, 5);
      }
      segments.push({
        id: `${route}-${String(index + 1).padStart(4, '0')}`,
        route,
        pk_debut: round(index / 10, 1),
        pk_fin: round((index + 1) / 10, 1),
        geometry: {
          type: 'LineString',
          coordinates: [
            [start[1], start[0]],
            [end[1], end[0]],
          ],
        },
        risk,
        evaluations,
      });
    }
  }

  const detections: Detection[] = [];
  for (let k = 0; k < DETECTION_COUNT; k += 1) {
    let segment = segments[Math.floor(random() * segments.length)];
    while (random() > 0.25 + segment.risk * 0.9) {
      segment = segments[Math.floor(random() * segments.length)];
    }

    const ageDays = random() * HISTORY_DAYS;
    const classe = pickWeighted(HAZARD_CLASSES, CLASS_WEIGHT, random());
    const confiance = round(clamp(0.25 + 0.75 * Math.sqrt(random()), 0.25, 0.99), 2);
    const score = segment.risk * 0.55 + CLASS_SEVERITY[classe] * 0.45 + (random() - 0.5) * 0.2;
    const gravite: Severity = score > 0.66 ? 'elevee' : score > 0.42 ? 'moyenne' : 'faible';
    const midLat = (segment.geometry.coordinates[0][1] + segment.geometry.coordinates[1][1]) / 2;
    const midLon = (segment.geometry.coordinates[0][0] + segment.geometry.coordinates[1][0]) / 2;

    let statut: Detection['statut'];
    if (ageDays <= 21 && random() < 0.75) {
      statut = 'a_valider';
    } else {
      const rejectRate = confiance < 0.6 ? 0.4 : 0.05;
      statut = random() < rejectRate ? 'rejete' : 'valide';
    }

    detections.push({
      id: `DET-${String(k + 1).padStart(5, '0')}`,
      classe,
      confiance,
      gravite,
      statut,
      horodatage: new Date(Math.floor(now - ageDays * DAY_MS)).toISOString(),
      lat: round(midLat + (random() - 0.5) * 0.0006, 6),
      lon: round(midLon + (random() - 0.5) * 0.0006, 6),
      route: segment.route,
      pk: round(segment.pk_debut + random() * 0.099, 2),
      image_url: PLACEHOLDER_IMAGE,
    });
  }
  detections.sort((a, b) => Date.parse(b.horodatage) - Date.parse(a.horodatage));

  const users: AdminUser[] = ROSTER.map((entry, index) => ({
    id: `usr-${String(index + 1).padStart(3, '0')}`,
    nom: entry.nom,
    email: `${slug(entry.nom)}@roadsight.example`,
    role: entry.role,
    est_moi: index === 0,
  }));

  return { segments, detections, users, sessions: 412, km: 3862.4 };
}

let dataset: MockDataset | null = null;

function store(): MockDataset {
  if (!dataset) dataset = buildDataset();
  return dataset;
}

function respond<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(value)), NETWORK_DELAY_MS);
  });
}

function fail<T>(message: string): Promise<T> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), NETWORK_DELAY_MS);
  });
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function filterForExport(
  detections: Detection[],
  filters?: { classe?: Detection['classe']; date_min?: string },
): Detection[] {
  return detections.filter(
    (d) =>
      (!filters?.classe || d.classe === filters.classe) &&
      (!filters?.date_min || d.horodatage >= filters.date_min),
  );
}

function buildCsv(detections: Detection[]): Blob {
  const header = ['id', 'classe', 'confiance', 'gravite', 'statut', 'horodatage', 'route', 'pk', 'lat', 'lon'];
  const rows = detections.map((d) =>
    [d.id, d.classe, d.confiance, d.gravite, d.statut, d.horodatage, d.route, d.pk, d.lat, d.lon]
      .map(csvCell)
      .join(','),
  );
  return new Blob(['\uFEFF' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
}

function buildGeoJson(detections: Detection[]): Blob {
  const collection = {
    type: 'FeatureCollection',
    features: detections.map((d) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [d.lon, d.lat] },
      properties: {
        id: d.id,
        classe: d.classe,
        gravite: d.gravite,
        confiance: d.confiance,
        route: d.route,
        pk: d.pk,
        horodatage: d.horodatage,
      },
    })),
  };
  return new Blob([JSON.stringify(collection)], { type: 'application/geo+json' });
}

export const mockService: AdminDataService = {
  getStats: () => {
    const { detections, users, sessions, km } = store();
    const stats: Stats = {
      detections: detections.length,
      a_valider: detections.filter((d) => d.statut === 'a_valider').length,
      valides: detections.filter((d) => d.statut === 'valide').length,
      rejetes: detections.filter((d) => d.statut === 'rejete').length,
      utilisateurs: users.length,
      sessions,
      km,
    };
    return respond(stats);
  },

  getReview: (limit) => {
    const review = store()
      .detections.filter((d) => d.statut === 'a_valider')
      .sort((a, b) => a.confiance - b.confiance)
      .slice(0, limit);
    return respond(review);
  },

  getDetections: (query: DetectionQuery) => {
    const from = query.date_min ? Date.parse(`${query.date_min}T00:00:00+01:00`) : Number.NEGATIVE_INFINITY;
    const matching = store()
      .detections.filter(
        (d) =>
          (!query.classe || d.classe === query.classe) &&
          (!query.gravite || d.gravite === query.gravite) &&
          (!query.statut || d.statut === query.statut) &&
          Date.parse(d.horodatage) >= from,
      )
      .slice(0, query.limit ?? 200);
    return respond(matching);
  },

  getSegments: (usager) => {
    const segments: Segment[] = store().segments.map((segment) => ({
      id: segment.id,
      route: segment.route,
      pk_debut: segment.pk_debut,
      pk_fin: segment.pk_fin,
      etoiles: segment.evaluations[usager],
      geometry: segment.geometry,
    }));
    return respond(segments);
  },

  getUsers: () => respond(store().users),

  setDetectionStatus: (id, statut) => {
    const detection = store().detections.find((d) => d.id === id);
    if (!detection) return fail(`Détection introuvable : ${id}`);
    detection.statut = statut;
    return respond(detection);
  },

  setUserRole: (id, role) => {
    const user = store().users.find((u) => u.id === id);
    if (!user) return fail(`Utilisateur introuvable : ${id}`);
    if (user.est_moi) return fail('Le rôle de l’administrateur courant est verrouillé.');
    user.role = role;
    return respond(user);
  },

  exportFile: (kind, filters) => {
    const scoped = filterForExport(store().detections, filters);
    if (kind === 'detections') return respond(buildCsv(scoped));
    return respond(buildGeoJson(scoped.filter((d) => d.statut === 'valide')));
  },
};
