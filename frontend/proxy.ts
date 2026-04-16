import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_PATH = process.env.NEXT_PUBLIC_ADMIN_PATH || 'adminsetup';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only rewrite if the public path differs from the internal folder name.
  // If NEXT_PUBLIC_ADMIN_PATH=adminsetup (same as folder), skip — no rewrite needed.
  if (ADMIN_PATH !== 'adminsetup') {
    if (pathname === `/${ADMIN_PATH}` || pathname.startsWith(`/${ADMIN_PATH}/`)) {
      const rewritten = pathname.replace(`/${ADMIN_PATH}`, '/adminsetup');
      const url = request.nextUrl.clone();
      url.pathname = rewritten;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
