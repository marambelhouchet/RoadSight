import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookies } from '@/lib/auth';
import { isDemoMode } from '@/lib/demo';
import { API_INTERNAL_URL } from '@/lib/server';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { nom?: string; email?: string; password?: string } | null;
  if (!body?.nom || !body?.email || !body?.password) {
    return NextResponse.json({ detail: 'Champs manquants.' }, { status: 422 });
  }

  if (isDemoMode()) {
    const res = NextResponse.json({ role: 'conducteur' });
    setSessionCookies(res, 'mock-token', 'conducteur');
    return res;
  }

  const upstream = await fetch(`${API_INTERNAL_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nom: body.nom, email: body.email, password: body.password }),
    cache: 'no-store',
  });
  const json = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json(json, { status: upstream.status });
  const res = NextResponse.json({ role: json.role });
  setSessionCookies(res, json.token, json.role);
  return res;
}
