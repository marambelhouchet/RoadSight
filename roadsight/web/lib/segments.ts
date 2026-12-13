import { USAGERS, type Segment, type Usager } from './types';

/**
 * A 100 m segment counts as evaluated when at least one usager has rated it.
 * Returns null until every usager list has loaded, so partial data is never shown as a total.
 */
export function segmentCoverage(
  lists: Record<Usager, Segment[] | undefined>,
): { evaluated: number; total: number } | null {
  const rated = new Map<string, boolean>();
  for (const usager of USAGERS) {
    const list = lists[usager];
    if (!list) return null;
    for (const segment of list) {
      rated.set(segment.id, (rated.get(segment.id) ?? false) || segment.etoiles !== null);
    }
  }
  if (rated.size === 0) return null;
  let evaluated = 0;
  for (const isRated of rated.values()) {
    if (isRated) evaluated += 1;
  }
  return { evaluated, total: rated.size };
}
