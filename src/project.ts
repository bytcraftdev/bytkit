import { access, readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import type { Project } from './types.js';

const excluded = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage', '.turbo', 'vendor']);
const extensions = /\.(?:[cm]?[jt]sx?|json|yaml|yml)$/;

function resolveSafe(root: string, file: string): string {
  const base = resolve(root);
  const target = resolve(base, file);
  if (target !== base && !target.startsWith(base + sep)) throw new Error(`Path escapes project root: ${file}`);
  return target;
}

async function collect(root: string, directory = root): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error.code === 'EACCES' || error.code === 'EPERM')) return [];
    throw error;
  }
  const batches = await Promise.all(entries.map(async entry => {
    if (entry.name.startsWith('.') && entry.isDirectory()) return [];
    if (entry.isDirectory()) return excluded.has(entry.name) ? [] : collect(root, join(directory, entry.name));
    if (!entry.isFile() || (!extensions.test(entry.name) && !/^\.env\.(?:example|sample)$/.test(entry.name))) return [];
    return [relative(root, join(directory, entry.name)).replaceAll('\\', '/')];
  }));
  return batches.flat().sort();
}

export async function loadProject(root: string): Promise<Project> {
  let manifest: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid package.json');
    manifest = parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') throw new Error('No package.json found in this directory.');
    throw new Error('Could not read package.json. Check that it contains valid JSON.');
  }
  return {
    root,
    manifest,
    files: await collect(root),
    read: file => readFile(resolveSafe(root, file), 'utf8'),
    exists: async file => {
      try { await access(resolveSafe(root, file)); return true; } catch { return false; }
    }
  };
}
