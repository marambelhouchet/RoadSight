import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE } from './config';
import type { Lang } from './format';

/** Backend FastAPI, joignable côté serveur uniquement (jamais exposé au navigateur). */
export const API_INTERNAL_URL = process.env.API_INTERNAL_URL || 'http://localhost:8000';

export function getLang(): Lang {
  return cookies().get(COOKIE.lang)?.value === 'ar' ? 'ar' : 'fr';
}
export function getTheme(): 'light' | 'dark' | 'system' {
  const v = cookies().get(COOKIE.theme)?.value;
  return v === 'light' || v === 'dark' ? v : 'system';
}
export function getRole(): string | undefined {
  return cookies().get(COOKIE.role)?.value;
}
export function hasToken(): boolean {
  return Boolean(cookies().get(COOKIE.token)?.value);
}
export function getSoundOn(): boolean {
  return cookies().get(COOKIE.sound)?.value !== 'off';
}
export function hasConsent(): boolean {
  return cookies().get(COOKIE.consent)?.value === '1';
}
