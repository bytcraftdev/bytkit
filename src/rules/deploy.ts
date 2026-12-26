import type { Rule } from '../types.js';

export const deployRule: Rule = {
  id: 'deploy/entry',
  async run(project) {
    const findings = [];
    const main = project.manifest.main;
    const scripts = project.manifest.scripts;
    const hasBuild = !!scripts && typeof scripts === 'object' && !Array.isArray(scripts) && 'build' in scripts;
    const target = typeof main === 'string' ? main.replace(/^\.\//, '') : '';
    if (target && !main.includes('*') && !hasBuild && !project.files.includes(target) && !(await project.exists(target))) {
      findings.push({ rule: this.id, severity: 'warning' as const, file: 'package.json',
        message: `The main entry "${main}" is not present.`,
        suggestion: 'Build the project before publishing, or update main to an existing file.' });
    }
    if (target && !hasBuild && /^(?:dist|build)\//.test(target)) {
      findings.push({ rule: this.id, severity: 'warning' as const, file: 'package.json',
        message: 'The package points to generated output but has no build script.',
        suggestion: 'Add a build script that produces the main entry before publishing.' });
    }
    return findings;
  }
};
