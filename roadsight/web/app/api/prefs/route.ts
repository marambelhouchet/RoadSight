import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE } from '@/lib/config';

const YEAR = 60 * 60 * 24 * 365;

/** Préférences d'affichage et consentement, stockés en cookies (jamais en localStorage). */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const res = NextResponse.json({ ok: true });
  const opts = { path: '/', sameSite: 'lax' as const, maxAge: YEAR, secure: process.env.COOKIE_SECURE === 'true' };

  if (body.lang === 'fr' || body.lang === 'ar') res.cookies.set(COOKIE.lang, body.lang, { ...opts, httpOnly: false });
  if (body.theme === 'light' || body.theme === 'dark' || body.theme === 'system') {
    res.cookies.set(COOKIE.theme, body.theme, { ...opts, httpOnly: false });
  }
  if (body.sound === 'on' || body.sound === 'off') res.cookies.set(COOKIE.sound, body.sound, { ...opts, httpOnly: false });
  if (body.consent === true) res.cookies.set(COOKIE.consent, '1', { ...opts, httpOnly: true });
  return res;
}
