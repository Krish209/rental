import { createHash } from 'crypto';

export const COOKIE = 'hm_auth';

export const token = () => createHash('sha256').update(`house-manager:${process.env.APP_PIN}`).digest('hex');

/** Live site: the APP_PIN setting is required. On your own computer with no APP_PIN set, there is no lock. */
export function authorized(req: Request): boolean {
  if (!process.env.APP_PIN) return !process.env.VERCEL;
  const cookies = (req.headers.get('cookie') ?? '').split(/;\s*/);
  return cookies.includes(`${COOKIE}=${token()}`);
}
