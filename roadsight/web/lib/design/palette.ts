import { useTheme } from 'next-themes';
import type { ConfidenceBand } from '@/lib/metrics';
import type { DetectionStatus, Severity } from '@/lib/types';

export type StarLevel = 1 | 2 | 3 | 4 | 5;

// Fixed star scale. Stars never use the brand tokens, so the scale reads the same in both themes.
export const STAR_COLORS: Record<StarLevel, string> = {
  1: '#C0392B',
  2: '#E67E22',
  3: '#F0B400',
  4: '#7DBB3C',
  5: '#1E8449',
};

export const STAR_INK: Record<StarLevel, string> = {
  1: '#FFFFFF',
  2: '#1C1F1B',
  3: '#1C1F1B',
  4: '#1C1F1B',
  5: '#FFFFFF',
};

export type ChartPalette = {
  primary: string;
  success: string;
  tertiary: string;
  error: string;
  secondary: string;
  neutral: string;
  grid: string;
  axis: string;
  surface: string;
};

const LIGHT: ChartPalette = {
  primary: '#0F766E',
  success: '#15803D',
  tertiary: '#B45309',
  error: '#BE123C',
  secondary: '#7C3AED',
  neutral: '#5B6259',
  grid: '#E2DED4',
  axis: '#4A5049',
  surface: '#FFFFFF',
};

const DARK: ChartPalette = {
  primary: '#2DD4BF',
  success: '#4ADE80',
  tertiary: '#FBBF6A',
  error: '#FB7185',
  secondary: '#A78BFA',
  neutral: '#9AA8A0',
  grid: '#2E3D36',
  axis: '#B5C2BA',
  surface: '#15201C',
};

export function severityColor(palette: ChartPalette, severity: Severity): string {
  if (severity === 'elevee') return palette.error;
  if (severity === 'moyenne') return palette.tertiary;
  return palette.neutral;
}

export function bandColor(palette: ChartPalette, band: ConfidenceBand): string {
  if (band === 'validated') return palette.success;
  if (band === 'check') return palette.tertiary;
  return palette.neutral;
}

export function statusColor(palette: ChartPalette, status: DetectionStatus): string {
  if (status === 'valide') return palette.success;
  if (status === 'rejete') return palette.error;
  return palette.tertiary;
}

export function useChartPalette(): ChartPalette {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === 'dark' ? DARK : LIGHT;
}
