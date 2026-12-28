// `npm run deploy`: deploys to whichever Cloudflare account is signed in. Safe to run again and again.
// It creates the database the first time, applies new migrations, sets PIN_PEPPER once, then deploys.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const database = config.d1_databases[0].database_name;
// Workers Builds sets this to the name of the Worker being built, which may differ from the config.
const worker = process.env.WRANGLER_CI_OVERRIDE_NAME || config.name;

const run = (...args) => execFileSync('npx', ['wrangler', ...args], { stdio: 'inherit' });
const read = (...args) =>
  execFileSync('npx', ['wrangler', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function hasPepper() {
  try {
    return JSON.parse(read('secret', 'list', '--name', worker, '--format', 'json')).some((s) => s.name === 'PIN_PEPPER');
  } catch (error) {
    // A Worker that does not exist yet has no secrets. Any other failure must stop the deploy.
    if (`${error.stdout}${error.stderr}`.includes(`Worker "${worker}" not found`)) return false;
    throw error;
  }
}

function deployWithNewPepper() {
  const [{ results }] = JSON.parse(
    read('d1', 'execute', 'DB', '--remote', '--json', '--command', 'SELECT COUNT(*) AS total FROM users'),
  );
  // Replacing the pepper would stop every existing account from logging in.
  if (results[0].total > 0) {
    throw new Error('PIN_PEPPER is missing but accounts already exist. See "PIN_PEPPER" in README.md.');
  }
  const folder = mkdtempSync(join(tmpdir(), 'jarvis-'));
  try {
    const file = join(folder, 'secrets.env');
    writeFileSync(file, `PIN_PEPPER=${randomBytes(32).toString('hex')}\n`, { mode: 0o600 });
    run('deploy', '--secrets-file', file);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function main() {
  if (!JSON.parse(read('d1', 'list', '--json')).some((each) => each.name === database)) {
    console.log(`Creating the D1 database "${database}"...`);
    read('d1', 'create', database);
  }
  run('d1', 'migrations', 'apply', 'DB', '--remote');
  if (hasPepper()) run('deploy');
  else deployWithNewPepper();
}

try {
  main();
} catch (error) {
  console.error(error.stderr ? `${error.stdout}${error.stderr}` : error.message);
  console.error('Deploy stopped. See "If something goes wrong" in README.md.');
  process.exit(1);
}
