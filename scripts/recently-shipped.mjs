// Rewrites the "Recently shipped" list in README.md with my latest merged
// pull requests in public repositories.
//
// Run with `GITHUB_TOKEN=... node scripts/recently-shipped.mjs`. The search
// is limited to public repos, so a token with private access is safe to use.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const USER = process.env.GITHUB_USER || 'CtrlNate';
const COUNT = 5;
const PER_REPO = 2; // so one busy repo doesn't fill the list
const README = join(dirname(fileURLToPath(import.meta.url)), '..', 'README.md');
const START = '<!-- SHIPPED:START -->';
const END = '<!-- SHIPPED:END -->';

// Housekeeping that isn't worth showing off.
const SKIP_REPOS = new Set([`${USER}/${USER}`.toLowerCase()]);
const SKIP_TITLE = /^(bump|chore|update dependencies|merge|revert)\b|dependabot/i;

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'profile-readme-updater',
  ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
};

const q = `is:pr is:merged is:public author:${USER}`;
const res = await fetch(
  `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=100`,
  { headers },
);
if (!res.ok) throw new Error(`GitHub search failed: ${res.status} ${await res.text()}`);
const { items } = await res.json();

// A PR merged into my own fork never reached the upstream project, so listing
// it would overstate the contribution.
const repos = [...new Set(items.map((pr) => pr.repository_url))];
const forks = new Set();
for (const url of repos) {
  const r = await fetch(url, { headers });
  if (r.ok && (await r.json()).fork) forks.add(url);
}

const esc = (s) => s.replace(/[\\[\]<>*_`|]/g, (c) => '\\' + c);
const month = (iso) =>
  new Date(iso).toLocaleDateString('en-CA', { month: 'short', year: 'numeric', timeZone: 'UTC' });

const prs = items
  .map((pr) => ({ ...pr, repo: pr.repository_url.split('/repos/')[1] }))
  .filter((pr) => !forks.has(pr.repository_url))
  .filter((pr) => !SKIP_REPOS.has(pr.repo.toLowerCase()) && !SKIP_TITLE.test(pr.title))
  .sort((a, b) => new Date(b.pull_request.merged_at ?? b.closed_at) - new Date(a.pull_request.merged_at ?? a.closed_at))
  .filter((pr, _, all) => all.filter((o) => o.repo === pr.repo).indexOf(pr) < PER_REPO)
  .slice(0, COUNT);

if (prs.length === 0) {
  console.log('No merged public pull requests found; leaving README unchanged.');
  process.exit(0);
}

const list = prs
  .map(
    (pr) =>
      `- [${esc(pr.title)}](${pr.html_url}) in [${pr.repo}](https://github.com/${pr.repo}) · <sub>${month(pr.pull_request.merged_at ?? pr.closed_at)}</sub>`,
  )
  .join('\n');

const readme = readFileSync(README, 'utf8');
const a = readme.indexOf(START);
const b = readme.indexOf(END);
if (a === -1 || b === -1 || b < a) throw new Error(`README is missing ${START} / ${END}`);
const next = readme.slice(0, a + START.length) + '\n' + list + '\n' + readme.slice(b);
if (next !== readme) writeFileSync(README, next);
console.log(list);
