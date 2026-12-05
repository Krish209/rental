import { NextResponse } from 'next/server';
import { COOKIE, token } from '@/lib/auth';
import { redis } from '@/lib/redis';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!process.env.APP_PIN) {
    return NextResponse.json({ error: 'APP_PIN is not set' }, { status: process.env.VERCEL ? 500 : 200 });
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  const key = `login-fails:${ip}`;
  try {
    if (redis && Number((await redis.get(key)) ?? 0) >= 5) return NextResponse.json({ error: 'too many tries' }, { status: 429 });
  } catch {}

  const body = await req.json().catch(() => ({}));
  if (String(body.pin ?? '') !== process.env.APP_PIN) {
    try {
      if (redis && (await redis.incr(key)) === 1) await redis.expire(key, 600);
    } catch {}
    return NextResponse.json({ error: 'wrong pin' }, { status: 401 });
  }
  try { await redis?.del(key); } catch {}

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token(), { httpOnly: true, secure: !!process.env.VERCEL, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/' });
  return res;
}
