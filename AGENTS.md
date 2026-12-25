# AGENTS.md

Instructions for every AI agent working in this repository. `CLAUDE.md` only imports this file, so edit the rules here.

## Project

ClothPlan is a free browser calculator for upholsterers and small furniture makers. You enter the parts to cover. It shows how much fabric to buy and how to cut it.

**Stack:** Vue 3, TypeScript (strict), Vite, Vitest, Playwright, ESLint. Vue is the only runtime dependency.

**Out of scope for v0.1.0:** a server, accounts, shaped (non-rectangular) pieces, several rolls, joining a part from two pieces.

## Start of every session

1. If `.local/PROMPT.md` exists, read it. It holds the owner's goal, permissions and limits, and it wins over this file if they conflict.
2. Read `docs/PROGRESS.md` and `docs/PLAN.md`, then check `git status` and the last commits.
3. Continue from the next unfinished step. Do not restart finished work.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` |
| Start on http://localhost:8160 | `npm run dev` |
| Build and open the built site on http://localhost:8161 | `npm run build`, `npm run preview` |
| Lint, types, unit tests | `npm run lint`, `npm run typecheck`, `npm test` |
| One unit test | `npx vitest run -t "ignores an old answer"` |
| End-to-end tests in three browsers | `npx playwright install && npm run e2e` |
| End-to-end tests in one browser | `npm run e2e -- --project=firefox` |
| Everything above in one go | `npm run check` |
| Numbers for the README | `npm run bench` |
| Pictures for the README (the preview must run) | `npm run screenshots` |

Ports: use only 8160-8169.

## Where things are

| Folder | What it holds |
|---|---|
| `src/core/` | Units, plan, packer, search, lower bound, checker. No Vue and no browser APIs |
| `src/worker/` | Runs the search outside the page |
| `src/share/` | Links, CSV, cutting map as shapes, SVG file |
| `src/i18n/` | English, Romanian, Russian |
| `src/ui/` | Vue components and page state |

## Rules specific to this project

- Lengths are whole steps of 0.0005 mm everywhere except in the fields and on the map. See `docs/decisions/001-units.md`.
- The same plan must give the same final result. Never stop the search by time.
- Never call a layout optimal or shortest unless its length equals the lower bound.
- `check.ts` must not import from the packer or the search.
- Text from links and from storage is untrusted. It goes through `decodePlan` only.
- No request to any server. The content policy in `vite.config.ts` must stay strict.
- Every text exists in three languages. Every input has a label.
- Colour never carries meaning alone: each piece has a number.

## Code and tests

- Write simple, readable code. A person must be able to explain every part of it.
- Add a dependency only when the project is clearly worse without it.
- Record important choices in `docs/decisions/`, each under 30 lines.
- Test behaviour. Make sure an important test fails when the code is broken.
- Never weaken a test, a type or a lint rule only to get a green result.

## Git and public content

- Keep commits small, in simple English. Never rewrite pushed history. Do not change the configured author.
- Never commit secrets, personal data or anything from `.local/`.
- Use invented names and data only.
- Put a number in the README only if a command in this repository prints it. Give the command, the computer and the date.
- State limitations honestly. Never invent users or reviews.

## Keep these files current

| File | Purpose |
|---|---|
| `docs/PLAN.md` | Scope and acceptance criteria |
| `docs/PROGRESS.md` | Done, in progress, next step |
| `CHANGELOG.md` | Changes that users will notice |
