export const ROUTES = ['RN1', 'RN19', 'RL941'] as const;
export type Route = (typeof ROUTES)[number];

export const HAZARD_CLASSES = [
  'nid_de_poule',
  'fissure',
  'debris',
  'ralentisseur',
  'obstacle_lateral',
  'glissiere',
] as const;
export type HazardClass = (typeof HAZARD_CLASSES)[number];

export const SEVERITIES = ['elevee', 'moyenne', 'faible'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const USAGERS = ['voiture', 'moto', 'velo', 'pieton'] as const;
export type Usager = (typeof USAGERS)[number];

export const DETECTION_STATUSES = ['a_valider', 'valide', 'rejete'] as const;
export type DetectionStatus = (typeof DETECTION_STATUSES)[number];

export const ROLES = ['conducteur', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export type Detection = {
  id: string;
  classe: HazardClass;
  confiance: number;
  gravite: Severity;
  statut: DetectionStatus;
  horodatage: string;
  lat: number;
  lon: number;
  route: Route;
  pk: number;
  image_url: string;
};

export type ReviewItem = Pick<
  Detection,
  'id' | 'classe' | 'confiance' | 'gravite' | 'route' | 'horodatage' | 'image_url' | 'pk'
>;

export type Stats = {
  detections: number;
  a_valider: number;
  valides: number;
  rejetes: number;
  utilisateurs: number;
  sessions: number;
  km: number;
};

export type Segment = {
  id: string;
  route: Route;
  pk_debut: number;
  pk_fin: number;
  etoiles: number | null;
  geometry: { type: 'LineString'; coordinates: [number, number][] };
};

export type AdminUser = {
  id: string;
  nom: string;
  email: string;
  role: Role;
  est_moi: boolean;
};

export type DetectionQuery = {
  classe?: HazardClass;
  gravite?: Severity;
  statut?: DetectionStatus;
  date_min?: string;
  limit?: number;
};

export type ExportKind = 'detections' | 'obstacles';

export type ExportFilters = {
  classe?: HazardClass;
  date_min?: string;
};
