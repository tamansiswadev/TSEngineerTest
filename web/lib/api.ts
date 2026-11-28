import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
export const SESSION_COOKIE = 'simrs_sid';

/** Server-side GET to the mock API with the visitor's session cookie. Sends them to /login on 401. */
export async function apiGet<T>(path: string): Promise<T> {
  const store = await cookies();
  const sid = store.get(SESSION_COOKIE)?.value;
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    headers: sid ? { cookie: `${SESSION_COOKIE}=${sid}` } : {},
    cache: 'no-store',
  });
  if (res.status === 401) redirect('/login');
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

/** Public endpoints (no session). Returns null on 404. */
export async function apiGetPublic<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}/api/v1${path}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}
