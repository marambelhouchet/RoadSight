/** Types et constantes du domaine, alignés sur backend/app/schemas.py et main.py. */

export const CLASSES = [
  'nid_de_poule',
  'fissure',
  'debris',
  'ralentisseur',
  'obstacle_lateral',
  'glissiere',
] as const;
export type Classe = (typeof CLASSES)[number];

export const GRAVITES = ['elevee', 'moyenne', 'faible'] as const;
export type Gravite = (typeof GRAVITES)[number];

export const STATUTS = ['a_valider', 'valide', 'rejete'] as const;
export type Statut = (typeof STATUTS)[number];

export const USAGERS = ['voiture', 'moto', 'velo', 'pieton'] as const;
export type Usager = (typeof USAGERS)[number];

export const ROLES = ['conducteur', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const ROUTES = ['RN1', 'RN19', 'RL941'] as const;

export interface Detection {
  id: number;
  classe: Classe;
  confiance: number;
  gravite: Gravite;
  statut: Statut;
  horodatage: string;
  image_url: string | null;
  lat: number;
  lon: number;
  route: string | null;
  /** Champs présents en mode démo uniquement (non renvoyés par la liste API). */
  vitesse?: number | null;
  cap?: number | null;
  pk?: string | null;
}

export interface Segment {
  id: number;
  route: string;
  pk_debut: string;
  pk_fin: string;
  /** Étoiles 1 (dangereux) à 5 (sûr) pour l'usager demandé. */
  etoiles: number;
  geometry: { type: 'LineString'; coordinates: [number, number][] };
}

export interface SessionItem {
  id: number;
  debut: string;
  fin: string | null;
  distance_km: number;
  nb_detections: number;
}

export interface Stats {
  detections: number;
  a_valider: number;
  valides: number;
  rejetes: number;
  utilisateurs: number;
  sessions: number;
  km: number;
}

export interface UserRow {
  id: number;
  nom: string;
  email: string;
  role: Role;
}

export interface DetectionFilters {
  classe?: Classe | '';
  gravite?: Gravite | '';
  statut?: Statut | '';
  date_min?: string;
  limit?: number;
}

/** Seuils de confiance du cahier des charges (section 7.1). */
export type ConfidenceBand = 'high' | 'mid' | 'low';
export function confidenceBand(c: number): ConfidenceBand {
  if (c >= 0.8) return 'high';
  if (c >= 0.6) return 'mid';
  return 'low';
}

/** Couleurs des étoiles (1 = dangereux, 5 = sûr). Toujours associées au chiffre. */
export const STAR_COLORS: Record<number, string> = {
  5: '#1e8449',
  4: '#7dbb3c',
  3: '#f0b400',
  2: '#e67e22',
  1: '#c0392b',
};

/** Couleurs de gravité des dangers (toujours associées à une icône et un libellé). */
export const GRAVITE_COLORS: Record<Gravite, string> = {
  elevee: '#c0392b',
  moyenne: '#e67e22',
  faible: '#2e8b57',
};

/**
 * Référentiel de contre-mesures du rapport d'étude de Médenine (tableau 4, prix TTC en dinars).
 * Source : rapport d'étude Médenine, §IV et tableau 4 ; iRAP Coding Manual v5.3.
 */
export const COUNTERMEASURES = [
  { key: 'cm_obstacles', amount: 10000, unit: 'per_km_side' },
  { key: 'cm_barrier', amount: 110000, unit: 'per_km_side' },
  { key: 'cm_shoulder', amount: 60000, unit: 'per_km_side_lt1' },
  { key: 'cm_shoulder_wide', amount: 90000, unit: 'per_km_side_gt1' },
  { key: 'cm_median', amount: 53550, unit: 'per_km' },
  { key: 'cm_posts', amount: 2000, unit: 'per_km' },
  { key: 'cm_sidewalk', amount: 90000, unit: 'per_km' },
  { key: 'cm_crossing', amount: 2500, unit: 'per_unit' },
  { key: 'cm_refuge', amount: 200, unit: 'per_unit' },
  { key: 'cm_roundabout', amount: 35000, unit: 'per_intersection' },
  { key: 'cm_leftturn', amount: 30000, unit: 'per_intersection' },
] as const;
export type CountermeasureKey = (typeof COUNTERMEASURES)[number]['key'];
