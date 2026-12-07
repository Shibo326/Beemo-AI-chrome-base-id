import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const npmCli = process.env.npm_execpath; // set when run through `npm run`
if (!npmCli) {
  console.error('Run with: npm run verify:fresh');
  process.exit(2);
}

console.log('npm_execpath:', npmCli);
console.log('node:', process.execPath);

const tmp = mkdtempSync(join(tmpdir(), 'beemo-fresh-'));
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
let failed = false;
try {
  // Committed files only. A local clone follows this checkout's HEAD.
  run('git', ['clone', '--no-hardlinks', process.cwd(), tmp], process.cwd());
  run(process.execPath, [npmCli, 'ci'], tmp);
  run(process.execPath, [npmCli, 'run', 'build'], tmp);
  run(process.execPath, [npmCli, 'test'], tmp);
  console.log('\nFRESH CLONE: build and tests passed');
} catch (e) {
  failed = true;
  console.error('\nFRESH CLONE: FAILED');
  console.error(e instanceof Error ? e.message : String(e));
} finally {
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch (cleanupError) {
    console.error('FRESH CLONE: temp cleanup failed');
    console.error(cleanupError instanceof Error ? cleanupError.message : String(cleanupError));
  }
}
process.exit(failed ? 1 : 0);
