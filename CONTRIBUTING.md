# Contributing

Thank you for looking. Small fixes are welcome as pull requests. For a larger change, open an issue first, so we can agree on the idea.

1. Install Node 24.15 or newer, then run `npm ci` and `npx playwright install`.
2. Make the change. Add a test that fails without it.
3. Run `npm run check`. It runs lint, types, unit tests, the build and end-to-end tests.
4. If you change the packer or the search, run `npm run bench` before and after, and put both results in the pull request.

A new text needs all three languages. If you do not speak one of them, say so in the pull request.

Use invented names and sizes in tests and examples. Rules for the code are in [AGENTS.md](AGENTS.md).
