// End-to-end runtime check for the version-skew demo (ADR-0006).
//
// Spawns the four MF dev servers, opens headless Chrome via Puppeteer, loads the
// host, and reports the actual runtime behavior of remote-react18:
//
//   singleton (default): remote shares React as a singleton -> the host's React 19
//     wins, so the component renders "Running React: 19.x.x" and no hook error.
//   isolated:            remote bundles its own React 18 -> two Reacts -> the hook
//     call throws and the host's error boundary shows the "two Reacts" fallback.
//
// Usage:
//   node verify-version-skew.mjs [singleton|isolated]

import puppeteer from 'puppeteer';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODE = process.argv[2] || 'singleton';

const APPS = [
  { name: 'remote-a', dir: 'remote-a', port: 3002 },
  { name: 'remote-b', dir: 'remote-b', port: 3003 },
  { name: 'remote-react18', dir: 'remote-react18', port: 3004, env: { VERSION_SKEW_MODE: MODE } },
  { name: 'host', dir: 'host', port: 3001 },
];

const procs = [];
const consoleLogs = [];

function teardown() {
  for (const p of procs) {
    try { p.kill('SIGTERM'); } catch {}
  }
}

async function waitForPort(port, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/`);
      if (res.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`port ${port} never became ready`);
}

async function main() {
  console.log(`\n=== version-skew runtime check: MODE=${MODE} ===\n`);
  for (const app of APPS) {
    const proc = spawn('npm', ['start'], {
      cwd: path.join(ROOT, app.dir),
      env: { ...process.env, ...(app.env || {}) },
      stdio: 'ignore',
    });
    procs.push(proc);
    console.log(`  spawned ${app.name} (:${app.port})`);
  }

  console.log('  waiting for dev servers (first webpack compile)…');
  await Promise.all(APPS.map((a) => waitForPort(a.port)));
  console.log('  all servers up\n');

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  page.on('console', (m) => consoleLogs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => consoleLogs.push(`pageerror: ${e.message}`));

  await page.goto('http://localhost:3001/', { waitUntil: 'domcontentloaded', timeout: 30000 });

  // Poll until the version-skew section settles (lazy remote load + hooks).
  let bodyText = '';
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    bodyText = await page.evaluate(() => document.body.innerText);
    if (bodyText.includes('Running React') || bodyText.includes('two Reacts')) break;
    await sleep(300);
  }

  const runningReact = bodyText.match(/Running React:\s*([^\s]+)/)?.[1] ?? '(not found)';
  const hasErrorFallback = bodyText.includes('two Reacts');

  await page.screenshot({
    path: path.join(ROOT, 'e2e', `version-skew-${MODE}.png`),
    fullPage: true,
  });

  console.log('=== RESULT ===');
  console.log(`  Running React: ${runningReact}`);
  console.log(`  "two Reacts" fallback shown: ${hasErrorFallback}`);

  const relevant = consoleLogs.filter((l) => /Unsatisfied version|Invalid hook/i.test(l));
  console.log('\n=== relevant console messages ===');
  if (relevant.length === 0) console.log('  (none)');
  for (const l of [...new Set(relevant)].slice(0, 20)) console.log('  ' + l);

  await browser.close();
  teardown();

  const pass =
    MODE === 'singleton'
      ? runningReact.startsWith('19') && !hasErrorFallback
      : hasErrorFallback;

  console.log(
    `\nVERDICT (${MODE}): ${pass ? 'PASS ✅' : 'CHECK NEEDED ❌'} — ${
      MODE === 'singleton'
        ? 'host React 19 wins, no crash'
        : 'two Reacts -> hook error caught by error boundary'
    }`,
  );
  process.exit(pass ? 0 : 1);
}

process.on('SIGINT', () => { teardown(); process.exit(1); });
main().catch((e) => {
  console.error('FAILED:', e.message);
  teardown();
  process.exit(1);
});
