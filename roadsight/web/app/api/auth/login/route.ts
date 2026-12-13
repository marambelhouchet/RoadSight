import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookies } from '@/lib/auth/cookies';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoMode } from '@/lib/auth/demo';
import { API_INTERNAL_URL } from '@/lib/auth/server';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  if (!body?.email || !body?.password) {
    return NextResponse.json({ detail: 'Champs manquants.' }, { status: 422 });
  }

  if (isDemoMode()) {
    const account = DEMO_ACCOUNTS[body.email.toLowerCase()];
    if (!account || body.password !== DEMO_PASSWORD) {
      return NextResponse.json({ detail: 'Courriel ou mot de passe incorrect.' }, { status: 401 });
    }
    const res = NextResponse.json({ role: account.role });
    setSessionCookies(res, 'demo-token', account.role);
    return res;
  }

  const upstream = await fetch(`${API_INTERNAL_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: body.email, password: body.password }),
    cache: 'no-store',
  });
  const json = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json(json, { status: upstream.status });
  const res = NextResponse.json({ role: json.role });
  setSessionCookies(res, json.token, json.role);
  return res;
}
