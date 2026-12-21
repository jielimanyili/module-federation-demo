import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Writes a small self-describing manifest for one app.
// Usage: node scripts/write-version-json.mjs <appDir> <outDir>
// Reads <appDir>/package.json (version, mfName, mfId, dependencies.react) and
// writes <outDir>/version.json.

const [, , appDirArg, outDirArg] = process.argv;
const appDir = resolve(appDirArg || '.');
const outDir = resolve(appDir, outDirArg || 'dist');

const pkg = JSON.parse(readFileSync(resolve(appDir, 'package.json'), 'utf8'));

const manifest = {
  version: pkg.version,
  name: pkg.mfName || pkg.name,
  id: pkg.mfId || pkg.name,
  react: (pkg.dependencies && pkg.dependencies.react) || 'unknown',
};

mkdirSync(outDir, { recursive: true });
const outFile = resolve(outDir, 'version.json');
writeFileSync(outFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`wrote ${outFile}`);
