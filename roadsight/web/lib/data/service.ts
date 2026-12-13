import type {
  AdminUser,
  Detection,
  DetectionQuery,
  ExportFilters,
  ExportKind,
  ReviewItem,
  Role,
  Segment,
  Stats,
  Usager,
} from '@/lib/types';
import { apiService } from './api';
import { IS_MOCK } from './config';
import { mockService } from './mock';

export type AdminDataService = {
  getStats(): Promise<Stats>;
  getReview(limit: number): Promise<ReviewItem[]>;
  getDetections(query: DetectionQuery): Promise<Detection[]>;
  getSegments(usager: Usager): Promise<Segment[]>;
  getUsers(): Promise<AdminUser[]>;
  setDetectionStatus(id: string, statut: 'valide' | 'rejete'): Promise<Detection>;
  setUserRole(id: string, role: Role): Promise<AdminUser>;
  exportFile(kind: ExportKind, filters?: ExportFilters): Promise<Blob>;
};

export const dataService: AdminDataService = IS_MOCK ? mockService : apiService;
