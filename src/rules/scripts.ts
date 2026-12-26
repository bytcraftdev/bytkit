import type { Rule } from '../types.js';

export const scriptsRule: Rule = {
  id: 'scripts/references',
  async run(project) {
    const scripts = project.manifest.scripts;
    if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts)) return [];
    const entries = Object.entries(scripts as Record<string, unknown>);
    const names = new Set(entries.map(([name]) => name));
    return entries.flatMap(([name, command]) => {
      if (typeof command !== 'string') return [];
      const missing = [...command.matchAll(/\bnpm\s+(?:run\s+(?:--?\S+\s+)*([\w:-]+)|(test|start|stop|restart)\b)|\b(?:pnpm|yarn|bun)\s+(?:run\s+)?(?:--?\S+\s+)*([\w:-]+)/g)]
        .map(match => match[1] ?? match[2] ?? match[3]).filter((target): target is string => !!target && !names.has(target));
      return [...new Set(missing)].map(target => ({
        rule: this.id, severity: 'error' as const, file: 'package.json',
        message: `The "${name}" script calls "${target}", which is not defined.`,
        suggestion: `Add a "${target}" script or update "${name}" to call an existing script.`
      }));
    });
  }
};
