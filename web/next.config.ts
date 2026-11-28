import type { NextConfig } from 'next';
import path from 'node:path';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  // web/ has its own lockfile next to the root one; pin the root so Turbopack does not guess.
  turbopack: { root: path.join(__dirname) },
  // Next.js writes AGENTS.md and CLAUDE.md on `next dev` unless this is off.
  agentRules: false,
  // The browser calls /api/v1/* on this origin and Next forwards it to the API,
  // so the session cookie is first-party and there is no CORS in the browser.
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiUrl}/api/v1/:path*` }];
  },
};

export default nextConfig;
