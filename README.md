# Bytkit

Practical project checks, with answers you can act on.

![Bytkit terminal demo](assets/demo.svg)

Run one command to spot common setup issues in a JavaScript or TypeScript project:

```sh
npx bytkit check
```

You can also inspect another directory:

```sh
npx bytkit check ./my-app
```

Bytkit checks environment variables referenced in source against `.env.example` or `.env.sample`, script calls to missing npm, pnpm, yarn, or bun scripts, and missing package entry files when no build script is defined. Checks never edit project files.

```text
◆  Bytkit

✓ 0 checks passed  ● 1 errors  ● 2 warnings

Errors
  ● The "test" script calls "missing", which is not defined.
    package.json  ·  scripts/references
    ↳ Add a "missing" script or update "test" to call an existing script.

Warnings
  ● The main entry "missing.js" is not present.
    package.json  ·  deploy/entry
    ↳ Build the project before publishing, or update main to an existing file.
  ● API_URL is used but is not listed in an environment example.
    index.js  ·  env/documented
    ↳ Add API_URL= to .env.example so contributors know it is required.
```

The demo shows this sample project. Actual findings depend on your files. Run `bytkit check --json` for structured output in CI. Bytkit exits with `0` when there are no errors, `1` when it finds errors, and `2` for invalid input or a failed scan. Warnings do not fail CI. Interactive progress appears only in a terminal; redirected output and JSON stay clean. Set `NO_COLOR=1` or pass `--no-color` to disable color.

## Local development

Node.js 22.13 or newer is required. The build uses Node's TypeScript type stripping. The source uses erasable TypeScript syntax and has no runtime dependencies.

```sh
npm run build
npm test
node dist/cli.js check .
```

Install development dependencies to run `npm run typecheck`. Before publishing, inspect the package with `npm pack --dry-run`. This repository is not published to npm by itself; check package name availability before release.

## Contributing

Issues with a small reproducible project are especially helpful. A check lives in `src/rules/`, returns findings with a rule ID, severity, file, message, and suggested action, and should have a focused fixture test. Keep findings precise and avoid guessing about a project's intent. See [CONTRIBUTING.md](CONTRIBUTING.md).

MIT licensed.
