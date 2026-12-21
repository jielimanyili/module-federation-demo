import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

// Writes a small self-describing manifest for one app.
// Usage: node scripts/write-version-json.mjs <appDir> <outDir>
// Reads <appDir>/package.json (version, mfName, mfId, dependencies.react) and
// writes <outDir>/version.json.

const [, , appDirArg, outDirArg] = process.argv;
const appDir = resolve(appDirArg || '.');
const outDir = resolve(appDir, outDirArg || 'dist');

const pkg = JSON.parse(readFileSync(resolve(appDir, 'package.json'), 'utf8'));

// Git SHA is the cache-buster for remoteEntry.js (?v=<commit>): it changes on
// every commit, so a new deploy is a new URL (no semver discipline required).
let commit = 'unknown';
try {
  commit = execSync('git rev-parse --short HEAD', { cwd: appDir, encoding: 'utf8' }).trim();
} catch {
  // not a git repo (or git unavailable) — the loader falls back to no cache-bust.
}

const manifest = {
  version: pkg.version,
  name: pkg.mfName || pkg.name,
  id: pkg.mfId || pkg.name,
  react: (pkg.dependencies && pkg.dependencies.react) || 'unknown',
  commit,
};

mkdirSync(outDir, { recursive: true });
const outFile = resolve(outDir, 'version.json');
writeFileSync(outFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`wrote ${outFile}`);
