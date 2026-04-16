import { NextRequest, NextResponse } from 'next/server';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function handler(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const pathStr = path.join('/');
  const url = `${API}/api/admin/${pathStr}${req.nextUrl.search}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Forward the admin_session cookie stored on localhost:3000 to the backend
  const sessionCookie = req.cookies.get('admin_session');
  if (sessionCookie) {
    headers['Cookie'] = `admin_session=${sessionCookie.value}`;
  }

  const body =
    req.method !== 'GET' && req.method !== 'HEAD' ? await req.text() : undefined;

  const backendRes = await fetch(url, { method: req.method, headers, body });
  const text = await backendRes.text();

  const response = new NextResponse(text, {
    status: backendRes.status,
    headers: { 'Content-Type': 'application/json' },
  });

  // If backend sets admin_session cookie, re-set it on localhost:3000
  const setCookie = backendRes.headers.get('set-cookie');
  if (setCookie) {
    // Extract just the token value
    const match = setCookie.match(/admin_session=([^;]+)/);
    if (match) {
      response.cookies.set('admin_session', match[1], {
        httpOnly: true,
        sameSite: 'lax',
        secure: false, // false for localhost
        path: '/',
        maxAge: 4 * 60 * 60, // 4 hours
      });
    }
  }

  // Handle logout — clear the cookie
  if (pathStr === 'logout') {
    response.cookies.delete('admin_session');
  }

  return response;
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
