import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('reports actionable findings and stable JSON', async () => {
  const root = await mkdtemp(join(tmpdir(), 'bytkit-'));
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ scripts: { test: 'npm run missing' }, main: 'missing.js' }));
    await writeFile(join(root, 'index.js'), 'console.log(process.env.API_URL)');
    const run = spawnSync(process.execPath, ['dist/cli.js', 'check', root, '--json'], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    const report = JSON.parse(run.stdout);
    assert.deepEqual(report.findings.map(item => item.rule).sort(), ['deploy/entry', 'env/documented', 'scripts/references']);
    assert.equal(report.checked, 3);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('accepts a clean project and rejects missing manifests', async () => {
  const root = await mkdtemp(join(tmpdir(), 'bytkit-'));
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ scripts: { test: 'node test.js' } }));
    const clean = spawnSync(process.execPath, ['dist/cli.js', 'check', root, '--json'], { encoding: 'utf8' });
    assert.equal(clean.status, 0);
    assert.equal(JSON.parse(clean.stdout).findings.length, 0);
    await rm(join(root, 'package.json'));
    const missing = spawnSync(process.execPath, ['dist/cli.js', 'check', root], { encoding: 'utf8' });
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /No package.json/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('catches ./dist main without build, shorthand scripts, and multiple env examples', async () => {
  const root = await mkdtemp(join(tmpdir(), 'bytkit-'));
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ main: './dist/index.js', scripts: { dev: 'npm test && yarn lint' } }));
    await writeFile(join(root, '.env.example'), 'PORT=\n');
    await writeFile(join(root, '.env.sample'), 'API_KEY=\n');
    await writeFile(join(root, 'app.js'), "console.log(process.env.PORT, process.env['API_KEY'], process.env['MISSING_VAR'])");
    const run = spawnSync(process.execPath, ['dist/cli.js', 'check', root, '--json'], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    const report = JSON.parse(run.stdout);
    assert.ok(report.findings.some(f => f.rule === 'deploy/entry' && f.message.includes('no build script')));
    assert.ok(report.findings.some(f => f.rule === 'scripts/references' && f.message.includes('"test"')));
    assert.ok(report.findings.some(f => f.rule === 'scripts/references' && f.message.includes('"lint"')));
    const envFindings = report.findings.filter(f => f.rule === 'env/documented');
    assert.equal(envFindings.length, 1);
    assert.match(envFindings[0].message, /MISSING_VAR/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
