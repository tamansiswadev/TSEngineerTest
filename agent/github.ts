/**
 * Opens a real pull request through the GitHub REST API: a branch, one commit, a pull request.
 * Used only when GITHUB_TOKEN is set. The token needs Contents and Pull requests (read and write)
 * on GITHUB_REPO, and nothing else.
 */
import type { KnownFix } from './fixes.ts';

export class GitHubError extends Error {}

export interface GitHubConfig {
  token: string;
  repo: string;
  /** https://api.github.com, or a GitHub Enterprise Server API URL. */
  apiUrl: string;
}

export async function openPullRequest(
  gh: GitHubConfig,
  fix: KnownFix,
  reportId: string,
  body: string,
): Promise<{ url: string; reused: boolean }> {
  const call = async (method: string, path: string, payload?: unknown) => {
    const res = await fetch(`${gh.apiUrl}/repos/${gh.repo}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${gh.token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'simrs-fake-agent',
        ...(payload ? { 'content-type': 'application/json' } : {}),
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const json = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, json: json as Record<string, any> | null };
  };
  const must = (r: { status: number; json: Record<string, any> | null }, what: string) => {
    if (r.status >= 300) throw new GitHubError(`${what}: GitHub answered ${r.status} ${r.json?.message ?? ''}`.trim());
    return r.json!;
  };

  const repo = must(await call('GET', ''), 'Read the repo');
  const base: string = repo.default_branch;
  const branch = `agent/report-${reportId}`;

  // A pull request from an earlier run is reused, so running `fix` twice opens one pull request.
  const owner = gh.repo.split('/')[0];
  const open = must(await call('GET', `/pulls?state=open&head=${encodeURIComponent(`${owner}:${branch}`)}`), 'List pull requests');
  if (Array.isArray(open) && open.length > 0) return { url: open[0].html_url, reused: true };

  const baseRef = must(await call('GET', `/git/ref/heads/${encodeURIComponent(base)}`), `Read ${base}`);
  const fileUrl = `/contents/${fix.file.split('/').map(encodeURIComponent).join('/')}`;
  const file = must(await call('GET', `${fileUrl}?ref=${encodeURIComponent(base)}`), `Read ${fix.file}`);
  const source = Buffer.from(file.content, 'base64').toString('utf8');
  if (!source.includes(fix.find)) {
    throw new GitHubError(`${fix.file} on ${base} no longer contains the buggy line. Someone may have fixed it already.`);
  }

  const created = await call('POST', '/git/refs', { ref: `refs/heads/${branch}`, sha: baseRef.object.sha });
  let fileSha: string = file.sha;
  if (created.status === 422) {
    // The branch is left over from a run whose pull request was closed: commit on top of it.
    const onBranch = must(await call('GET', `${fileUrl}?ref=${encodeURIComponent(branch)}`), `Read ${fix.file} on ${branch}`);
    fileSha = onBranch.sha;
  } else {
    must(created, `Create ${branch}`);
  }

  must(
    await call('PUT', fileUrl, {
      message: `${fix.title}\n\nSIMRS report ${reportId}.`,
      content: Buffer.from(source.replace(fix.find, fix.replace), 'utf8').toString('base64'),
      sha: fileSha,
      branch,
    }),
    `Commit to ${branch}`,
  );

  const pr = must(await call('POST', '/pulls', { title: fix.title, head: branch, base, body }), 'Open the pull request');
  return { url: pr.html_url, reused: false };
}
