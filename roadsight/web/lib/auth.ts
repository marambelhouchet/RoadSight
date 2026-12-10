import type { NextResponse } from 'next/server';
import { COOKIE } from './config';

const MAX_AGE = 60 * 60 * 24; // aligné sur l'expiration JWT du backend (24 h)

export function setSessionCookies(res: NextResponse, token: string, role: string) {
  const secure = process.env.COOKIE_SECURE === 'true';
  res.cookies.set(COOKIE.token, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MAX_AGE });
  res.cookies.set(COOKIE.role, role, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: MAX_AGE });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(COOKIE.token, '', { path: '/', maxAge: 0 });
  res.cookies.set(COOKIE.role, '', { path: '/', maxAge: 0 });
}

export const homeFor = (role?: string) => (role === 'admin' ? '/admin' : '/driver');
