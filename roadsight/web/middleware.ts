import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/driver', '/map', '/settings', '/admin'];
const AUTH_PAGES = ['/login', '/register'];

const homeFor = (role?: string) => (role === 'admin' ? '/admin' : '/driver');

/**
 * Garde de navigation : redirige selon la présence du jeton et le rôle.
 * Il ne remplace pas l'API, qui vérifie chaque requête (require_role).
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const token = req.cookies.get('rs_token')?.value;
  const role = req.cookies.get('rs_role')?.value;

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !token) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith('/admin') && role !== 'admin') {
    const url = req.nextUrl.clone();
    url.pathname = '/driver';
    url.search = '?forbidden=1';
    return NextResponse.redirect(url);
  }
  if (AUTH_PAGES.includes(pathname) && token) {
    const url = req.nextUrl.clone();
    url.pathname = homeFor(role);
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|crops).*)'],
};
