# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A monorepo (npm workspaces) building one **Google Apps Script** webapp, `projects` (one task tree per project: Kanban, Gantt, dependency graph, Activity, Google Tasks sync; one workbook per project, DECISIONS.md D-030), plus a small shared `core` library (`config`, `data`/`SheetRepository`, `log`, `errors`). The older `rag`, `backlog` and `planner` modules were removed (D-037); their code lives on the `archive/modules-historiques` branch. Don't bring them back without a new decision.

**`ARCHITECTURE.md` is the authoritative spec.** It is a contract, not background reading: "en cas de doute, ce document prime sur l'existant." Read it before making any structural change (new entity, new cross-module call, new Apps Script file). This `CLAUDE.md` only covers the mechanics of *working* in this repo day to day; anything about *what the system should do* belongs in `ARCHITECTURE.md`, not here.

## Working with this codebase

`npm install` at the root, then `npm run typecheck && npm test && npm run build`. `packages/projects/build.mjs` bundles everything (esbuild, IIFE, one `dist/projects.gs`) with `@myassistant/core` inlined and the page HTML/CSS/JS inlined as text. The main page script is split into `packages/projects/src/ui/client/*.js`, glued back in name order at build time (tests read it through `ui/client-source.ts`).

**Deploying a change**: two different flows depending on which of the two siloed Google accounts/deployments you're targeting (DECISIONS.md D-011) — never mix them up.

- **Employer/work account (the real deployment) — manual, no `clasp`.** Edit TypeScript → `npm run build` → open `dist/projects.gs` → copy its *entire* content → paste into the project's single `.gs` file in the Apps Script editor → save → create a new deployment version. **Never hand-edit code inside the Apps Script editor** — it will be silently overwritten by the next paste. `appsscript.json` is not part of the bundle; recopy it manually from `packages/projects/appsscript.json` when it changes.
- **Personal account (test/feedback deployment) — `clasp push`.** One-time setup: copy the Apps Script project's Script ID → create `packages/projects/.clasp.json` (gitignored, never commit a script ID) with `{"scriptId": "<paste it>", "rootDir": "./dist"}` → rename that project's existing single file to `projects` before the first push (otherwise Apps Script throws on duplicate top-level declarations). Then `npm run build` (also copies `appsscript.json` into `dist/`) and `npm run push`. Requires `npx clasp login` once, with the **personal** Google account — never the work one (D-011).

**Configuration**: the only Script Property is `DATA_SPREADSHEET_ID` (the central workbook), written by the app's own install button on first run.

**`npm run templates`** (`scripts/generate-xlsx-templates.mjs`) generates ready-to-import `.xlsx` workbooks into `templates/`: `MyAssistant_Projects_Central` (`Users`+`ProjectRegistry`) and `MyAssistant_Project` (one project workbook, headers only) — no OAuth, no network call. **`npm run demo-data`** (`scripts/generate-demo-data.mjs`) writes a demo dataset for `projects` (three fictional projects covering every feature, including AERO, a full aerospace plan also exported as MS Project XML; dates relative to the day it runs) into `demo-data/`, committed so the files can be fetched straight from the repo (regenerate and commit to refresh the dates), with the import notice `scripts/demo-data-notice.md` copied next to it; its test reads the rows back through the real model, so a schema change that breaks it fails CI. Header lists live in `scripts/lib/sheet-schemas.mjs`, mirrored from `packages/projects/src/model/schema.ts` (checked by `schema.test.ts`) — **update that file and regenerate (`npm run templates`) whenever the data model changes**, and commit the regenerated `templates/*.xlsx` alongside the code change.

## Things to watch for when editing

- **Never hardcode a spreadsheet/folder ID** — everything goes through `core/config`'s `getConfig()` or the central workbook's registry (DECISIONS.md D-009).
- **Scrub employer/company-identifying comments or strings before committing** — generic internal project-name strings are fine, but nothing tying this repo to a specific employer's confidential context.
- **`projects` has one workbook per project (D-030)**: any change to its sheet columns (`packages/projects/src/model/task.ts`, `activity.ts`, `schema.ts`) needs an upgrade step and a `SCHEMA_VERSION` bump in `packages/projects/src/model/upgrades.ts` (rename = new `column` + old name in `aliases` + a `renameColumn` step; never delete a column), otherwise existing project workbooks drift.
- **`projects` ships its own user guide**, in French (`packages/projects/src/ui/help.md`) and English (`help.en.md`), rendered by `shared/markdown.ts` into the « ? » panel and the `?page=aide` page in the app's language: when a user-visible feature of `projects` changes, update both files in the same PR (`shared/markdown.test.ts` checks they keep the same structure).
- **`projects` ships release notes too** in French (`packages/projects/src/ui/releases.md`) and English (`releases.en.md`), shown from the avatar menu under « Nouveautés » in the app's language, with a dot while the browser hasn't seen the latest entry): every PR with a user-visible change to `projects` adds one line, in user terms (not the commit message), at the top of today's `## <date>` section, ending with the PR number in parentheses — e.g. `(#250)` — in both files. That number drives the dot, so open the PR first and add the line with its real number; `shared/releases.test.ts` checks the format and that both files list the same numbers in the same order. Pure refactors, tests and CI changes get no line.
