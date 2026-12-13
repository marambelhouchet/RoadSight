import type { MessageKey } from './messages';
import type { ConfidenceBand } from '@/lib/metrics';
import type { Usager } from '@/lib/types';

export function bandLabelKey(band: ConfidenceBand): MessageKey {
  if (band === 'validated') return 'band.validated';
  if (band === 'check') return 'band.check';
  return 'band.manual';
}

export const USAGER_LABEL: Record<Usager, MessageKey> = {
  voiture: 'usager.voiture',
  moto: 'usager.moto',
  velo: 'usager.velo',
  pieton: 'usager.pieton',
};
