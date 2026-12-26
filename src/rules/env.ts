import type { Rule } from '../types.js';

const reference = /\b(?:process\.env\.([A-Z][A-Z0-9_]*)\b|process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]|import\.meta\.env\.([A-Z][A-Z0-9_]*)\b)/g;
const builtIn = new Set(['NODE_ENV', 'MODE', 'DEV', 'PROD', 'SSR', 'BASE_URL', 'NO_COLOR', 'CI']);

export const envRule: Rule = {
  id: 'env/documented',
  async run(project) {
    const examples = project.files.filter(file => /^(?:\.env\.example|\.env\.sample)$/.test(file));
    const documented = new Set<string>();
    for (const example of examples) {
      for (const line of (await project.read(example)).split(/\r?\n/)) {
        const key = line.match(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/)?.[1];
        if (key) documented.add(key);
      }
    }
    const locations = new Map<string, string>();
    const source = project.files.filter(file => /\.[cm]?[jt]sx?$/.test(file) && !/(?:^|\/)(?:test|tests|__tests__)\//.test(file) && !/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file));
    const perFile = await Promise.all(source.map(async file => {
      const contents = await project.read(file);
      const keys = [...contents.matchAll(reference)].map(match => match[1] ?? match[2] ?? match[3]).filter((key): key is string => !!key && !builtIn.has(key));
      return [file, keys] as const;
    }));
    for (const [file, keys] of perFile) {
      for (const key of keys) {
        if (!locations.has(key)) locations.set(key, file);
      }
    }
    return [...locations].sort(([a], [b]) => a.localeCompare(b)).filter(([key]) => !documented.has(key)).map(([key, file]) => ({
      rule: this.id, severity: 'warning' as const, file,
      message: `${key} is used but is not listed in an environment example.`,
      suggestion: `Add ${key}= to .env.example so contributors know it is required.`
    }));
  }
};
