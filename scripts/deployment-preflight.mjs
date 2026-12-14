import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
const required = ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','SUPABASE_PROJECT_ID','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_PAGES_PROJECT','CLOUDFLARE_API_TOKEN'];
for (const key of required) if (!process.env[key]) throw new Error(`Missing deployment setting: ${key}`);

const isCommit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const isAncestor = commit => {
  try { execFileSync('git', ['merge-base', '--is-ancestor', commit, 'HEAD']); return true; } catch { return false; }
};

// The last main deployment that finished successfully. A failed or skipped deployment never
// becomes the baseline, so its backend changes are deployed again by the next run.
async function lastSuccessfulDeployment() {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) return null;
  const url = `https://api.github.com/repos/${repo}/actions/workflows/repository-checks.yml/runs?branch=main&status=success&per_page=30`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
  if (!response.ok) { console.log(`Deployment history unavailable (${response.status}); using BACKEND_BASELINE_COMMIT.`); return null; }
  const { workflow_runs: runs = [] } = await response.json();
  const run = runs.find(item => item.event === 'push' || item.event === 'workflow_dispatch');
  return isCommit(run?.head_sha) ? run.head_sha : null;
}

const deployed = await lastSuccessfulDeployment();
const fallback = process.env.BACKEND_BASELINE_COMMIT;
let baseline;
if (deployed && isAncestor(deployed)) baseline = deployed;
else if (isCommit(fallback) && isAncestor(fallback)) baseline = fallback;
else throw new Error('No verified backend baseline: no earlier successful main deployment and no owner-verified BACKEND_BASELINE_COMMIT. See docs/deployment.md.');

const changed = execFileSync('git', ['diff','--name-only',baseline,'HEAD','--','apps/home-preview/supabase/migrations','apps/home-preview/supabase/functions','apps/home-preview/supabase/config.toml'],{encoding:'utf8'}).trim().length > 0;
if (changed) for (const key of ['SUPABASE_ACCESS_TOKEN','SUPABASE_DB_PASSWORD']) if (!process.env[key]) throw new Error(`Backend changes require ${key}. Frontend deployment stopped to prevent a mismatched release.`);
console.log(`Backend baseline: ${baseline} (${baseline === deployed ? 'last successful deployment' : 'BACKEND_BASELINE_COMMIT'})`);
console.log(`Backend changes since baseline: ${changed}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,`changed=${changed}\n`);
