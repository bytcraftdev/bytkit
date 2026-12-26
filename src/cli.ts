#!/usr/bin/env node
import { resolve } from 'node:path';
import { loadProject } from './project.js';
import { envRule } from './rules/env.js';
import { scriptsRule } from './rules/scripts.js';
import { deployRule } from './rules/deploy.js';
import type { Finding } from './types.js';

const rules = [envRule, scriptsRule, deployRule];
const help = `Bytkit — clear project checks before you ship.

Usage: bytkit check [path] [--json] [--no-color]

Commands:
  check       Inspect a JavaScript or TypeScript project
  help        Show this help

Options:
  --json      Print machine-readable results
  --no-color  Disable terminal colors
  --help      Show this help`;

function format(findings: Finding[], passed: number, color: boolean): string {
  const paint = (value: string, code: number) => color ? `\u001b[${code}m${value}\u001b[0m` : value;
  const errors = findings.filter(item => item.severity === 'error');
  const warnings = findings.filter(item => item.severity === 'warning');
  const lines = [paint('◆  Bytkit', 36), '', `${paint('✓', 32)} ${passed} checks passed  ${paint('●', 31)} ${errors.length} errors  ${paint('●', 33)} ${warnings.length} warnings`];
  for (const [label, items, code] of [['Errors', errors, 31], ['Warnings', warnings, 33]] as const) {
    if (!items.length) continue;
    lines.push('', paint(label, code));
    for (const item of items) lines.push(`  ${paint('●', code)} ${item.message}`, `    ${item.file}  ·  ${item.rule}`, `    ↳ ${item.suggestion}`);
  }
  if (!findings.length) lines.push('', 'Your project looks ready to share.');
  return lines.join('\n');
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help') || args[0] === 'help') { console.log(help); return; }
  if (args[0] !== 'check' || args.some(arg => arg.startsWith('-') && !['--json', '--no-color'].includes(arg)) || args.filter(arg => !arg.startsWith('-')).length > 2) {
    console.error('Invalid command or option. Run bytkit --help for usage.');
    process.exitCode = 2;
    return;
  }
  const json = args.includes('--json');
  const color = process.stdout.isTTY && !args.includes('--no-color') && !process.env.NO_COLOR;
  const root = resolve(args.find((arg, index) => index > 0 && !arg.startsWith('-')) ?? '.');
  const project = await loadProject(root);
  let timer: NodeJS.Timeout | undefined;
  if (process.stdout.isTTY && !json) {
    const frames = ['◐', '◓', '◑', '◒'];
    let index = 0;
    process.stdout.write('Checking project ');
    timer = setInterval(() => process.stdout.write(`\rChecking project ${frames[index++ % frames.length]}`), 90);
  }
  try {
    const results = await Promise.all(rules.map(rule => rule.run(project)));
    const findings = results.flat().sort((a, b) => a.severity.localeCompare(b.severity) || a.file.localeCompare(b.file) || a.rule.localeCompare(b.rule));
    const passed = results.filter(result => !result.length).length;
    if (timer) { clearInterval(timer); process.stdout.write('\r\u001b[2K'); }
    console.log(json ? JSON.stringify({ passed, checked: rules.length, findings }, null, 2) : format(findings, passed, !!color));
    if (findings.some(item => item.severity === 'error')) process.exitCode = 1;
  } finally {
    if (timer) { clearInterval(timer); process.stdout.write('\r\u001b[2K'); }
  }
}

main().catch(error => {
  console.error(`Bytkit: ${error instanceof Error ? error.message : 'Unexpected error'}`);
  process.exitCode = 2;
});
