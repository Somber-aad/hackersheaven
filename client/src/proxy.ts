import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware — lightweight edge guard.
 *
 * Auth tokens live in localStorage (client-side only). Since middleware runs on
 * the edge and cannot read localStorage, we CANNOT redirect unauthenticated
 * users here. Client-side guards in Providers/authStore handle that instead.
 *
 * This middleware only adds security headers and handles simple rewrites.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Add security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
