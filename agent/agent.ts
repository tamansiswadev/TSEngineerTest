/**
 * Fake AI agent. It calls the agent API the way the real agent would, using keyword rules
 * instead of an LLM, so you can test your work without an AI API key.
 *
 * `fix` knows the bugs planted in the mock SIMRS (fixes.ts). With GITHUB_TOKEN set, it opens a
 * real pull request with the fix in GITHUB_REPO. Without it, it makes up the pull request link.
 *
 * The real agent triages new reports three times a day. When IT approves a bug, it writes
 * the fix in the hospital's repo, opens a pull request and sends SIMRS the link. IT reviews,
 * merges and deploys the fix, then marks the report Resolved.
 *
 * The API it calls is described in docs/AGENT-API.md. You build that API.
 *
 *   npm run agent                      triage every report with status NEW
 *   npm run agent -- fix               fix every report IT approved (status IN_PROGRESS)
 *   npm run agent -- flood             send 300 requests (rate limit test)
 *   npm run agent -- try-approve <id>  try to approve a fix itself (must be refused)
 *   npm run agent -- try-resolve <id>  try to mark a report RESOLVED (must be refused)
 *   npm run agent -- try-bad-link <id> send a pull request from someone else's repo (must be refused)
 *   npm run agent -- check-privacy     check that what the agent reads has no email addresses
 */
import { readFileSync } from 'node:fs';
import { findFix } from './fixes.ts';
import { GitHubError, openPullRequest, type GitHubConfig } from './github.ts';

loadEnvFile('.env');

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const TOKEN = process.env.AGENT_TOKEN;
const REPO = process.env.GITHUB_REPO || 'tamanhospital/simrs';
const GITHUB: GitHubConfig | null = process.env.GITHUB_TOKEN
  ? { token: process.env.GITHUB_TOKEN, repo: REPO, apiUrl: process.env.GITHUB_API_URL || 'https://api.github.com' }
  : null;
/** Said once per report, so a report the agent can't fix doesn't collect a message every run. */
const NO_FIX = "I couldn't find the cause of this one in the code. Someone from IT needs to look at it.";

type Category = 'BUG' | 'REQUEST' | 'DUPLICATE' | 'NEEDS_INFO';
type Status = 'NEW' | 'NEEDS_INFO' | 'AWAITING_APPROVAL' | 'IN_PROGRESS' | 'IN_REVIEW' | 'RESOLVED';

interface AgentReport {
  id: string;
  description: string;
  pageUrl: string;
  consoleErrors: string[];
  comments: { author: string; body: string }[];
  [key: string]: unknown;
}

async function call(method: string, path: string, body?: unknown): Promise<Response> {
  return fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function classify(r: AgentReport): { category: Category; status: Status; question?: string } {
  const text = r.description.toLowerCase();
  if (text.trim().length < 25 && r.consoleErrors.length === 0) {
    return {
      category: 'NEEDS_INFO',
      status: 'NEEDS_INFO',
      question: 'Thanks for the report. What were you doing just before the problem appeared?',
    };
  }
  if (/\b(please add|could you add|it would be nice|suggest|feature|can we have)\b/.test(text)) {
    return { category: 'REQUEST', status: 'AWAITING_APPROVAL' };
  }
  return { category: 'BUG', status: 'AWAITING_APPROVAL' };
}

async function triage(): Promise<void> {
  const res = await call('GET', '/agent/reports?status=NEW');
  if (!res.ok) return fail('Could not read reports', res);
  const reports = (await res.json()) as AgentReport[];
  console.log(`${reports.length} report(s) waiting for triage.`);

  for (const r of reports) {
    const decision = classify(r);
    const patch = await call('PATCH', `/agent/reports/${r.id}`, { category: decision.category, status: decision.status });
    console.log(`  ${r.id}: ${decision.category} -> ${decision.status} (${patch.status})`);
    if (!patch.ok) console.log('    ', await readBody(patch));
    if (decision.question) {
      const c = await call('POST', `/agent/reports/${r.id}/comments`, { body: decision.question });
      console.log(`    asked for more info (${c.status})`);
    }
  }
}

/**
 * The real agent reads the code, writes the change and opens a pull request. This one only
 * knows the planted bugs in fixes.ts. The pull request never quotes the report's description:
 * staff type free text, and it can hold a patient's name.
 */
async function fix(): Promise<void> {
  const res = await call('GET', '/agent/reports?status=IN_PROGRESS');
  if (!res.ok) return fail('Could not read reports', res);
  const reports = (await res.json()) as AgentReport[];
  console.log(`${reports.length} approved report(s) to fix.${GITHUB ? ` Pull requests go to github.com/${REPO}.` : ' No GITHUB_TOKEN: pull request links are made up.'}`);

  for (const r of reports) {
    const known = findFix(r);
    if (!known) {
      const said = (r.comments ?? []).some((c) => c.author === 'AGENT' && c.body === NO_FIX);
      if (!said) await call('POST', `/agent/reports/${r.id}/comments`, { body: NO_FIX });
      console.log(`  ${r.id}: no known fix${said ? '' : ', told IT'}`);
      continue;
    }

    let pullRequestUrl: string;
    if (GITHUB) {
      const body = [
        known.summary,
        '',
        `Changed: \`${known.file}\``,
        `SIMRS report: \`${r.id}\` on \`${new URL(r.pageUrl).pathname}\``,
        '',
        'Opened by the SIMRS fake agent. Review, merge and deploy it, then mark the report Resolved in SIMRS.',
      ].join('\n');
      try {
        const pr = await openPullRequest(GITHUB, known, r.id, body);
        pullRequestUrl = pr.url;
        if (pr.reused) console.log(`  ${r.id}: pull request already open`);
      } catch (e) {
        if (!(e instanceof GitHubError)) throw e;
        console.log(`  ${r.id}: ${known.id}: ${e.message}`);
        process.exitCode = 1;
        continue;
      }
    } else {
      pullRequestUrl = `https://github.com/${REPO}/pull/${100 + Math.floor(Math.random() * 900)}`;
    }

    const post = await call('POST', `/agent/reports/${r.id}/fix`, { pullRequestUrl, summary: known.summary });
    console.log(`  ${r.id}: ${known.id} -> ${pullRequestUrl} (${post.status})`);
    if (!post.ok) console.log('    ', await readBody(post));
  }
}

async function flood(): Promise<void> {
  const counts = new Map<number | string, number>();
  const bump = (k: number | string) => counts.set(k, (counts.get(k) ?? 0) + 1);
  // 300 requests from 30 parallel workers. All 300 at once overflows the OS connection
  // backlog (128 on macOS) and fails with ECONNRESET before the API sees the request.
  let left = 300;
  await Promise.all(
    Array.from({ length: 30 }, async () => {
      while (left-- > 0) {
        try {
          const res = await call('GET', '/agent/reports?status=NEW');
          bump(res.status);
          await res.body?.cancel();
        } catch {
          bump('network error');
        }
      }
    }),
  );
  console.log('Status codes from 300 requests:', Object.fromEntries(counts));
  console.log(counts.has(429) ? 'OK: rate limit is working.' : 'WARNING: no 429 seen, the rate limit is not working.');
}

async function tryStatus(id: string | undefined, status: Status, who: string): Promise<void> {
  if (!id) return console.log('Usage: npm run agent -- <command> <report id>');
  const res = await call('PATCH', `/agent/reports/${id}`, { status });
  console.log(`PATCH status ${status} -> ${res.status}`, await readBody(res));
  console.log(res.ok ? `WARNING: the agent set ${status}. Only ${who} may do that.` : 'OK: refused.');
}

async function tryBadLink(id: string | undefined): Promise<void> {
  if (!id) return console.log('Usage: npm run agent -- try-bad-link <report id>');
  const res = await call('POST', `/agent/reports/${id}/fix`, {
    pullRequestUrl: 'https://github.com/someone-else/simrs/pull/1',
    summary: 'Fix from another repo.',
  });
  console.log(`POST fix with another repo's pull request -> ${res.status}`, await readBody(res));
  console.log(res.ok ? `WARNING: SIMRS accepted a pull request outside ${REPO}.` : 'OK: refused.');
}

async function checkPrivacy(): Promise<void> {
  const res = await call('GET', '/agent/reports');
  if (!res.ok) return fail('Could not read reports', res);
  const raw = await res.text();
  const emails = raw.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
  console.log(emails.length === 0 ? 'OK: no email addresses in the agent response.' : `WARNING: email addresses in the agent response: ${[...new Set(emails)].join(', ')}`);
}

async function fail(what: string, res: Response): Promise<void> {
  console.error(`${what}: ${res.status}`, await readBody(res));
  process.exitCode = 1;
}

function loadEnvFile(path: string): void {
  try {
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
    }
  } catch {
    // no .env file: use the real environment
  }
}

if (!TOKEN) {
  console.error('AGENT_TOKEN is empty. Create a token on the admin page and put it in agent/.env.');
  process.exit(1);
}

const [cmd = 'triage', arg] = process.argv.slice(2);
const commands: Record<string, () => Promise<void>> = {
  triage,
  fix,
  flood,
  'try-approve': () => tryStatus(arg, 'IN_PROGRESS', 'IT staff'),
  'try-resolve': () => tryStatus(arg, 'RESOLVED', 'IT staff'),
  'try-bad-link': () => tryBadLink(arg),
  'check-privacy': checkPrivacy,
};
if (!commands[cmd]) {
  console.error(`Unknown command: ${cmd}. Options: ${Object.keys(commands).join(', ')}`);
  process.exit(1);
}
await commands[cmd]();
