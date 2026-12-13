import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/cookies';
import { API_INTERNAL_URL } from '@/lib/auth/server';

/** Préfixes de l'API autorisés : tout autre chemin est refusé (pas de relais ouvert). */
const ALLOWED = /^(me|sessions|detections|segments|admin|export|crops|health)(\/|$)/;

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await ctx.params;
  const path = segments.join('/');
  if (!ALLOWED.test(path)) return NextResponse.json({ detail: 'Introuvable.' }, { status: 404 });

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ detail: 'Session expirée, reconnectez-vous.' }, { status: 401 });
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const contentType = req.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;

  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();
  const upstream = await fetch(`${API_INTERNAL_URL}/${path}${new URL(req.url).search}`, {
    method: req.method,
    headers,
    body,
    cache: 'no-store',
  });

  const out = new NextResponse(await upstream.arrayBuffer(), { status: upstream.status });
  for (const h of ['content-type', 'content-disposition']) {
    const value = upstream.headers.get(h);
    if (value) out.headers.set(h, value);
  }
  return out;
}

export { forward as GET, forward as POST, forward as PATCH };
