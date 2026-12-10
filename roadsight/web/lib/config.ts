/**
 * Mode de données.
 * - "mock" : données de démonstration générées localement (aucun backend requis).
 * - "api"  : appels réels vers le backend FastAPI via /api/proxy.
 */
export const DATA_MODE: 'mock' | 'api' =
  process.env.NEXT_PUBLIC_DATA_MODE === 'api' ? 'api' : 'mock';

export const isMock = DATA_MODE === 'mock';

export const COOKIE = {
  token: 'rs_token',   // httpOnly, JWT renvoyé par le backend
  role: 'rs_role',     // httpOnly, lu par le middleware (l'API reste l'autorité)
  lang: 'rs_lang',     // fr | ar
  theme: 'rs_theme',   // light | dark | system
  sound: 'rs_sound',   // on | off
  consent: 'rs_consent', // "1" une fois le consentement caméra/GPS accepté
} as const;
