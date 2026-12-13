import type { NextResponse } from 'next/server';

/** Cookies de session (httpOnly : jamais lisibles par le navigateur). */
export const SESSION_COOKIE = 'rs_token';
export const ROLE_COOKIE = 'rs_role';

const MAX_AGE = 60 * 60 * 24; // identique à l'expiration du JWT côté backend (24 h)

export function setSessionCookies(res: NextResponse, token: string, role: string) {
  const secure = process.env.COOKIE_SECURE === 'true';
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MAX_AGE });
  res.cookies.set(ROLE_COOKIE, role, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MAX_AGE });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
  res.cookies.set(ROLE_COOKIE, '', { path: '/', maxAge: 0 });
}
