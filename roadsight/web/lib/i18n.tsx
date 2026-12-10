'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { ar, fr, type Dict } from './dict';
import type { Lang } from './format';

type Translate = (key: keyof Dict, vars?: Record<string, string | number>) => string;
interface I18nValue { lang: Lang; dir: 'ltr' | 'rtl'; t: Translate; }

const I18nContext = createContext<I18nValue>({ lang: 'fr', dir: 'ltr', t: (k) => fr[k] });

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo<I18nValue>(() => {
    const dict: Dict = lang === 'ar' ? ar : fr;
    const t: Translate = (key, vars) => {
      let s: string = dict[key];
      if (vars) for (const [name, v] of Object.entries(vars)) s = s.split(`{${name}}`).join(String(v));
      return s;
    };
    return { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t };
  }, [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const useT = () => useContext(I18nContext).t;
