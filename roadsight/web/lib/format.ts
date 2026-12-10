/** Formatage localisé. Les chiffres techniques restent en chiffres latins (PK, coordonnées). */

export type Lang = 'fr' | 'ar';

const dateLocale = (lang: Lang) => (lang === 'ar' ? 'ar-TN-u-nu-latn' : 'fr-TN');

export function formatDateTime(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(dateLocale(lang), {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(d);
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(dateLocale(lang), { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

export function formatNumber(n: number, lang: Lang, digits = 0): string {
  return new Intl.NumberFormat(dateLocale(lang), {
    maximumFractionDigits: digits, minimumFractionDigits: digits,
  }).format(n);
}

export function formatDT(n: number, lang: Lang): string {
  return `${formatNumber(n, lang)} DT`;
}

export function formatConfidence(c: number): string {
  return c.toFixed(2);
}
