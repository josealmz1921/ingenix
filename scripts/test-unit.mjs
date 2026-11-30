import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// Rules need the emulator and run separately with test:rules, never in production.
const files = readdirSync(new URL('../tests/', import.meta.url))
  .filter((file) => /\.test\.(cjs|mjs)$/.test(file) && file !== 'firestore.rules.test.cjs')
  .sort()
  .map((file) => `tests/${file}`);

if (!files.length) throw new Error('No se encontraron pruebas unitarias.');

const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...files], {
  cwd: root,
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
