import { stripTypeScriptTypes } from 'node:module';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function build(source, target) {
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (entry.isDirectory()) await build(join(source, entry.name), join(target, entry.name));
    else if (entry.name.endsWith('.ts')) {
      const input = await readFile(join(source, entry.name), 'utf8');
      await writeFile(join(target, entry.name.replace(/\.ts$/, '.js')), stripTypeScriptTypes(input));
    }
  }
}

await rm('dist', { recursive: true, force: true });
await build('src', 'dist');
