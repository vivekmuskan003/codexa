import { NextRequest, NextResponse } from 'next/server';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function POST(req: NextRequest) {
  const cookie = req.cookies.get('admin_session');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cookie) headers['Cookie'] = `admin_session=${cookie.value}`;

  await fetch(`${API}/api/admin/logout`, { method: 'POST', headers }).catch(() => {});

  const res = NextResponse.redirect(new URL('/adminsetup', req.url));
  res.cookies.delete('admin_session');
  return res;
}
