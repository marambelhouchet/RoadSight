import { NextResponse, type NextRequest } from 'next/server';
import { isDemoMode } from '@/lib/auth/demo';

/**
 * Garde de navigation (Next 16 : ce fichier remplace middleware.ts).
 * En mode « api », l'accès à l'administration exige une session administrateur.
 * Le backend reste l'autorité : chaque requête est revérifiée (require_role).
 */
export function proxy(req: NextRequest) {
  if (isDemoMode()) return NextResponse.next();

  const { pathname, search } = req.nextUrl;
  const token = req.cookies.get('rs_token')?.value;
  const role = req.cookies.get('rs_role')?.value;

  if (pathname === '/login') {
    if (token && role === 'admin') return NextResponse.redirect(new URL('/admin', req.url));
    return NextResponse.next();
  }
  // Seul l'espace administrateur est protégé : la landing reste publique.
  if (!pathname.startsWith('/admin')) return NextResponse.next();
  if (!token) {
    const url = new URL('/login', req.url);
    url.searchParams.set('next', pathname + search);
    return NextResponse.redirect(url);
  }
  if (role !== 'admin') {
    const url = new URL('/login', req.url);
    url.searchParams.set('forbidden', '1');
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|images|placeholder).*)'],
};
