import 'server-only';
import { ar, fr, type Dict } from './dict';
import type { Lang } from './format';

/** Traduction côté serveur (pages statiques de l'espace public). Même dictionnaire que le client. */
export function tServer(lang: Lang) {
  const dict: Dict = lang === 'ar' ? ar : fr;
  return (key: keyof Dict, vars?: Record<string, string | number>) => {
    let s: string = dict[key];
    if (vars) for (const [name, v] of Object.entries(vars)) s = s.split(`{${name}}`).join(String(v));
    return s;
  };
}
