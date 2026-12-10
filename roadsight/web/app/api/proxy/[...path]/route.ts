import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE } from '@/lib/config';
import { API_INTERNAL_URL } from '@/lib/server';

/** Préfixes de l'API autorisés : tout autre chemin est refusé (pas de relais ouvert). */
const ALLOWED = /^(me|sessions|detections|segments|admin|export|crops|health)(\/|$)/;

async function forward(req: NextRequest, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/');
  if (!ALLOWED.test(path)) return NextResponse.json({ detail: 'Introuvable.' }, { status: 404 });

  const token = cookies().get(COOKIE.token)?.value;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const ct = req.headers.get('content-type');
  if (ct) headers['Content-Type'] = ct;

  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();
  const search = new URL(req.url).search;
  const upstream = await fetch(`${API_INTERNAL_URL}/${path}${search}`, {
    method: req.method,
    headers,
    body,
    cache: 'no-store',
  });

  const out = new NextResponse(await upstream.arrayBuffer(), { status: upstream.status });
  for (const h of ['content-type', 'content-disposition']) {
    const v = upstream.headers.get(h);
    if (v) out.headers.set(h, v);
  }
  return out;
}

export { forward as GET, forward as POST, forward as PATCH };
