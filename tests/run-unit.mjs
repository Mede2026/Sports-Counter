// Lance chaque test de tests/unit dans son propre processus (chacun remplace
// fetch et localStorage à sa façon) et résume.  node tests/run-unit.mjs
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'unit');
const files = readdirSync(dir).filter((f) => f.endsWith('.test.mjs')).sort();
let failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ['--no-warnings', join(dir, f)], { encoding: 'utf8', timeout: 60_000 });
  if (r.status === 0) console.log(`✅ ${f}`);
  else {
    failed += 1;
    console.log(`❌ ${f}\n${(r.stderr || r.stdout || '').split('\n').slice(0, 14).join('\n')}`);
  }
}
console.log(`\n${files.length - failed}/${files.length} tests réussis`);
process.exit(failed ? 1 : 0);
