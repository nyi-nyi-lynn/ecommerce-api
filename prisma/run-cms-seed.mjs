import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const compiler = resolve(projectRoot, 'node_modules/typescript/bin/tsc');
const seedConfig = resolve(projectRoot, 'prisma/tsconfig.cmsseed.json');
const compiledSeed = resolve(projectRoot, 'dist-cms-seed/prisma/cmsseed.js');

const compile = spawnSync(process.execPath, [compiler, '--project', seedConfig], {
  cwd: projectRoot,
  stdio: 'inherit',
});

if (compile.error) throw compile.error;
if (compile.status !== 0) {
  process.exit(compile.status ?? 1);
}

const run = spawnSync(process.execPath, [compiledSeed], {
  cwd: projectRoot,
  stdio: 'inherit',
});

if (run.error) throw run.error;
process.exit(run.status ?? 1);
