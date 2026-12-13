import { DAY_MS, REVIEW_ALERT_THRESHOLD, WINDOW_LIMIT, confidenceBand, mean, ratio, type ConfidenceBand } from '@/lib/metrics';
import { createFormatters } from '@/lib/i18n/locale';
import { HAZARD_CLASSES, USAGERS, type Detection, type HazardClass, type Segment, type Usager } from '@/lib/types';

export type KpiPeriod = 7 | 30;
export type KpiLevel = 'normal' | 'warning' | 'critical' | 'unknown';

/** Thresholds are explicit so tooltips can explain every status. */
export const THRESHOLDS = {
  pending: { warning: REVIEW_ALERT_THRESHOLD / 2, critical: REVIEW_ALERT_THRESHOLD },
  rejection: { warning: 0.2, critical: 0.4 },
  confidence: { warning: 0.8, critical: 0.6 },
  coverage: { warning: 0.8, critical: 0.5 },
} as const;

const MIN_DAILY_DECISIONS = 3;
const MIN_CLASS_DECISIONS = 10;

export type DailyValue = { key: string; time: number; value: number | null };

export type PeriodSlice = {
  current: Detection[];
  previous: Detection[];
  /** True when the fetched window reaches back far enough to compare both periods fairly. */
  comparable: boolean;
};

export function slicePeriod(detections: Detection[], days: KpiPeriod, now: number): PeriodSlice {
  const currentFrom = now - days * DAY_MS;
  const previousFrom = now - 2 * days * DAY_MS;
  const current: Detection[] = [];
  const previous: Detection[] = [];
  for (const detection of detections) {
    const time = Date.parse(detection.horodatage);
    if (time >= currentFrom) current.push(detection);
    else if (time >= previousFrom) previous.push(detection);
  }
  const oldest = detections.reduce<number>(
    (min, d) => Math.min(min, Date.parse(d.horodatage)),
    Number.POSITIVE_INFINITY,
  );
  const reachesBack = detections.length < WINDOW_LIMIT || oldest <= previousFrom;
  const minSample = days === 30 ? 30 : 10;
  return {
    current,
    previous,
    comparable: reachesBack && current.length >= minSample && previous.length >= minSample,
  };
}

function dailyBuckets(detections: Detection[], days: KpiPeriod, now: number) {
  const { dayKey } = createFormatters('fr');
  const buckets = new Map<string, { time: number; items: Detection[] }>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const time = now - offset * DAY_MS;
    buckets.set(dayKey(time), { time, items: [] });
  }
  for (const detection of detections) {
    buckets.get(dayKey(Date.parse(detection.horodatage)))?.items.push(detection);
  }
  return [...buckets.entries()].map(([key, bucket]) => ({ key, ...bucket }));
}

function rejectionRate(items: Detection[]): number | null {
  let valid = 0;
  let rejected = 0;
  for (const item of items) {
    if (item.statut === 'valide') valid += 1;
    else if (item.statut === 'rejete') rejected += 1;
  }
  return ratio(rejected, valid + rejected);
}

function decidedCount(items: Detection[]): number {
  return items.filter((item) => item.statut !== 'a_valider').length;
}

export type KpiInsights = {
  inflow: DailyValue[];
  rejectionDaily: DailyValue[];
  confidenceDaily: DailyValue[];
  inflowTotal: number;
  inflowDelta: number | null;
  periodRejection: number | null;
  rejectionDelta: number | null;
  confidence: number | null;
  confidenceDelta: number | null;
  status: Record<'a_valider' | 'valide' | 'rejete', number>;
  decisionRate: number | null;
  backlog: { count: number; oldestDays: number | null; medianDays: number | null };
  bands: Record<ConfidenceBand, number>;
  mostRejected: { classe: HazardClass; rate: number; decided: number } | null;
  comparable: boolean;
};

export function buildKpiInsights(detections: Detection[], days: KpiPeriod, now: number): KpiInsights {
  const slice = slicePeriod(detections, days, now);
  const buckets = dailyBuckets(slice.current, days, now);

  const inflow = buckets.map((b) => ({ key: b.key, time: b.time, value: b.items.length }));
  const rejectionDaily = buckets.map((b) => ({
    key: b.key,
    time: b.time,
    value: decidedCount(b.items) >= MIN_DAILY_DECISIONS ? rejectionRate(b.items) : null,
  }));
  const confidenceDaily = buckets.map((b) => ({
    key: b.key,
    time: b.time,
    value: mean(b.items.map((d) => d.confiance)),
  }));

  const periodRejection = rejectionRate(slice.current);
  const previousRejection = rejectionRate(slice.previous);
  const confidence = mean(slice.current.map((d) => d.confiance));
  const previousConfidence = mean(slice.previous.map((d) => d.confiance));

  const status = { a_valider: 0, valide: 0, rejete: 0 };
  const bands: Record<ConfidenceBand, number> = { validated: 0, check: 0, manual: 0 };
  for (const detection of slice.current) {
    status[detection.statut] += 1;
    bands[confidenceBand(detection.confiance)] += 1;
  }

  const pendingAges = slice.current
    .filter((d) => d.statut === 'a_valider')
    .map((d) => (now - Date.parse(d.horodatage)) / DAY_MS)
    .sort((a, b) => a - b);
  const medianDays = pendingAges.length > 0 ? pendingAges[Math.floor(pendingAges.length / 2)] : null;

  let mostRejected: KpiInsights['mostRejected'] = null;
  for (const classe of HAZARD_CLASSES) {
    const items = slice.current.filter((d) => d.classe === classe);
    const decided = decidedCount(items);
    const rate = rejectionRate(items);
    if (decided < MIN_CLASS_DECISIONS || rate === null) continue;
    if (!mostRejected || rate > mostRejected.rate) mostRejected = { classe, rate, decided };
  }

  return {
    inflow,
    rejectionDaily,
    confidenceDaily,
    inflowTotal: slice.current.length,
    inflowDelta: slice.comparable ? ratio(slice.current.length - slice.previous.length, slice.previous.length) : null,
    periodRejection,
    rejectionDelta:
      slice.comparable && periodRejection !== null && previousRejection !== null
        ? periodRejection - previousRejection
        : null,
    confidence,
    confidenceDelta:
      slice.comparable && confidence !== null && previousConfidence !== null ? confidence - previousConfidence : null,
    status,
    decisionRate: ratio(status.valide + status.rejete, slice.current.length),
    backlog: {
      count: status.a_valider,
      oldestDays: pendingAges.length > 0 ? pendingAges[pendingAges.length - 1] : null,
      medianDays,
    },
    bands,
    mostRejected,
    comparable: slice.comparable,
  };
}

export function coverageByUsager(lists: Record<Usager, Segment[] | undefined>) {
  return USAGERS.map((usager) => {
    const list = lists[usager] ?? [];
    const evaluated = list.filter((s) => s.etoiles !== null).length;
    return { usager, evaluated, total: list.length, share: ratio(evaluated, list.length) };
  });
}

export function levelAbove(value: number | null, warning: number, critical: number): KpiLevel {
  if (value === null) return 'unknown';
  if (value > critical) return 'critical';
  if (value > warning) return 'warning';
  return 'normal';
}

export function levelBelow(value: number | null, warning: number, critical: number): KpiLevel {
  if (value === null) return 'unknown';
  if (value < critical) return 'critical';
  if (value < warning) return 'warning';
  return 'normal';
}
