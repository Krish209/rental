import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { seed } from '@/lib/seed';
import { authorized } from '@/lib/auth';
import { redis } from '@/lib/redis';
import type { Data } from '@/lib/rent';

export const dynamic = 'force-dynamic';

const KEY = 'house-manager-data';
const file = path.join(process.cwd(), '.data', 'data.json');
const noStore = { headers: { 'Cache-Control': 'no-store' } };

// Live site: data lives in Upstash Redis. On your own computer (no Redis set up): data lives in .data/data.json.
async function read(): Promise<Data> {
  if (redis) return (await redis.get<Data>(KEY)) ?? seed();
  if (process.env.VERCEL) throw new Error('No database connected');
  try { return JSON.parse(await fs.readFile(file, 'utf8')) as Data; } catch { return seed(); }
}
async function write(data: Data) {
  if (redis) { await redis.set(KEY, data); return; }
  if (process.env.VERCEL) throw new Error('No database connected');
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2));
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'locked' }, { status: 401 });
  try {
    return NextResponse.json(await read(), noStore);
  } catch {
    return NextResponse.json({ error: 'storage' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'locked' }, { status: 401 });
  const data = await req.json().catch(() => null);
  if (!data || !Array.isArray(data.houses)) return NextResponse.json({ error: 'bad data' }, { status: 400 });
  try {
    await write(data);
    return NextResponse.json({ ok: true }, noStore);
  } catch {
    return NextResponse.json({ error: 'storage' }, { status: 500 });
  }
}
