import { ar, fr, type MessageKey } from './messages';

export const LOCALES = ['fr', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'rs_locale';

export type TranslateFn = (key: MessageKey, vars?: Record<string, string | number>) => string;

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { fr, ar };

export function isLocale(value: string | undefined): value is Locale {
  return value === 'fr' || value === 'ar';
}

export function directionOf(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function createTranslator(locale: Locale): TranslateFn {
  const dictionary = DICTIONARIES[locale];
  return (key, vars) => {
    const template = dictionary[key];
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
    );
  };
}

const INTL_LOCALE: Record<Locale, string> = { fr: 'fr-TN', ar: 'ar-TN' };

export type Formatters = {
  number: (value: number, fractionDigits?: number) => string;
  decimal: (value: number) => string;
  percent: (ratio: number) => string;
  currencyDt: (value: number) => string;
  dayMonth: (isoOrMs: string | number) => string;
  dateTime: (isoOrMs: string | number) => string;
  dayKey: (ms: number) => string;
  monthYear: (ms: number) => string;
};

const TUNIS_TZ = 'Africa/Tunis';

export function createFormatters(locale: Locale): Formatters {
  const intl = INTL_LOCALE[locale];
  const numberFormat = (fractionDigits: number) =>
    new Intl.NumberFormat(intl, {
      numberingSystem: 'latn',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  const whole = numberFormat(0);
  const decimals = numberFormat(2);
  const percentFormat = new Intl.NumberFormat(intl, {
    numberingSystem: 'latn',
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const dayMonthFormat = new Intl.DateTimeFormat(intl, {
    numberingSystem: 'latn',
    day: '2-digit',
    month: 'short',
    timeZone: TUNIS_TZ,
  });
  const dateTimeFormat = new Intl.DateTimeFormat(intl, {
    numberingSystem: 'latn',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TUNIS_TZ,
  });
  const keyFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: TUNIS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const monthYearFormat = new Intl.DateTimeFormat(intl, {
    numberingSystem: 'latn',
    month: 'short',
    year: 'numeric',
    timeZone: TUNIS_TZ,
  });

  return {
    monthYear: (ms) => monthYearFormat.format(new Date(ms)),
    number: (value, fractionDigits = 0) =>
      fractionDigits === 0 ? whole.format(value) : numberFormat(fractionDigits).format(value),
    decimal: (value) => decimals.format(value),
    percent: (ratio) => percentFormat.format(ratio),
    currencyDt: (value) => `${whole.format(value)} DT`,
    dayMonth: (isoOrMs) => dayMonthFormat.format(new Date(isoOrMs)),
    dateTime: (isoOrMs) => dateTimeFormat.format(new Date(isoOrMs)),
    dayKey: (ms) => keyFormat.format(new Date(ms)),
  };
}
