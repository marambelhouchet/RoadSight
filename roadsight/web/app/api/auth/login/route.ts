import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookies } from '@/lib/auth';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoMode } from '@/lib/demo';
import { API_INTERNAL_URL } from '@/lib/server';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  if (!body?.email || !body?.password) {
    return NextResponse.json({ detail: 'Champs manquants.' }, { status: 422 });
  }

  if (isDemoMode()) {
    const acc = DEMO_ACCOUNTS[body.email.toLowerCase()];
    if (!acc || body.password !== DEMO_PASSWORD) {
      return NextResponse.json({ detail: 'E-mail ou mot de passe incorrect.' }, { status: 401 });
    }
    const res = NextResponse.json({ role: acc.role });
    setSessionCookies(res, 'mock-token', acc.role);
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
