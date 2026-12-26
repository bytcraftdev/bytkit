# Contributing

Thanks for helping make Bytkit useful. Before a large change, open an issue describing the project setup, expected result, and current result.

## Development

Use Node.js 22.13 or newer. Run `npm run build` and `npm test`. Run `npm run typecheck` after installing dev dependencies. Tests should use temporary fixture projects and verify observable CLI behavior.

Add checks as separate modules in `src/rules/`. A finding should describe a verifiable problem and give one practical next step. Keep checks read-only, avoid network access, and support Windows paths. Interactive effects belong in the CLI presentation layer; JSON output must remain stable and free of progress text.

Keep pull requests focused. Explain the case your change handles and include a sample before and after when changing output.
