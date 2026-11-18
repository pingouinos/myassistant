# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A monorepo (npm workspaces) building one **Google Apps Script** webapp, `projects` (one task tree per project: Kanban, Gantt, dependency graph, Activity, Google Tasks sync; one workbook per project, DECISIONS.md D-030), plus a small shared `core` library (`config`, `data`/`SheetRepository`, `log`, `errors`). The older `rag`, `backlog` and `planner` modules were removed (D-037); their code lives on the `archive/modules-historiques` branch. Don't bring them back without a new decision.

**`ARCHITECTURE.md` is the authoritative spec.** It is a contract, not background reading: "en cas de doute, ce document prime sur l'existant." Read it before making any structural change (new entity, new cross-module call, new Apps Script file). This `CLAUDE.md` only covers the mechanics of *working* in this repo day to day; anything about *what the system should do* belongs in `ARCHITECTURE.md`, not here.

## Working with this codebase

`npm install` at the root, then `npm run typecheck && npm test && npm run build`. `packages/projects/build.mjs` bundles everything (esbuild, IIFE, one `dist/projects.gs`) with `@myassistant/core` inlined and the page HTML/CSS/JS inlined as text. The main page script is split into `packages/projects/src/ui/client/*.js`, glued back in name order at build time (tests read it through `ui/client-source.ts`).

**Deploying a change** — manual, no `clasp`: edit TypeScript → `npm run build` (or download `projects.gs` from the GitLab CI job artifacts) → open `dist/projects.gs` → copy its *entire* content → paste into the project's single `.gs` file in the Apps Script editor → save → create a new deployment version. **Never hand-edit code inside the Apps Script editor** — it will be silently overwritten by the next paste. `appsscript.json` is not part of the bundle; recopy it manually from `packages/projects/appsscript.json` when it changes. (Optional: `npm run push` with `clasp` on a separate test Apps Script project, see `HANDOVER.md`; never commit a `.clasp.json`.)

**Configuration**: the only Script Property is `DATA_SPREADSHEET_ID` (the central workbook), written by the app's own install button on first run.

**`npm run templates`** (`scripts/generate-xlsx-templates.mjs`) generates ready-to-import `.xlsx` workbooks into `templates/`: `MyAssistant_Projects_Central` (`Users`+`ProjectRegistry`) and `MyAssistant_Project` (one project workbook, headers only) — no OAuth, no network call. **`npm run demo-data`** (`scripts/generate-demo-data.mjs`) writes a demo dataset for `projects` (two fictional projects covering every feature, dates relative to the day it runs) into `demo-data/` (gitignored), with the import notice `scripts/demo-data-notice.md` copied next to it; its test reads the rows back through the real model, so a schema change that breaks it fails CI. Header lists live in `scripts/lib/sheet-schemas.mjs`, mirrored from `packages/projects/src/model/schema.ts` (checked by `schema.test.ts`) — **update that file and regenerate (`npm run templates`) whenever the data model changes**, and commit the regenerated `templates/*.xlsx` alongside the code change.

## Things to watch for when editing

- **Never hardcode a spreadsheet/folder ID** — everything goes through `core/config`'s `getConfig()` or the central workbook's registry (DECISIONS.md D-009).
- **`projects` has one workbook per project (D-030)**: any change to its sheet columns (`packages/projects/src/model/task.ts`, `activity.ts`, `schema.ts`) needs an upgrade step and a `SCHEMA_VERSION` bump in `packages/projects/src/model/upgrades.ts` (rename = new `column` + old name in `aliases` + a `renameColumn` step; never delete a column), otherwise existing project workbooks drift.
- **`projects` ships its own user guide**, in French (`packages/projects/src/ui/help.md`) and English (`help.en.md`), rendered by `shared/markdown.ts` into the « ? » panel and the `?page=aide` page in the app's language: when a user-visible feature of `projects` changes, update both files in the same merge request (`shared/markdown.test.ts` checks they keep the same structure).
- **`projects` ships release notes too** in French (`packages/projects/src/ui/releases.md`) and English (`releases.en.md`), shown from the avatar menu under « Nouveautés » in the app's language, with a dot while the browser hasn't seen the latest entry): every merge request with a user-visible change to `projects` adds one line, in user terms (not the commit message), at the top of today's `## <date>` section, ending with a release number in parentheses — e.g. `(#331)` — in both files. **That number is a sequential counter, not the GitLab MR number**: take the largest number already in `releases.md` plus one (the dot compares the largest number with the one the browser last saw; numbers up to #330 come from the former repository, and GitLab MR numbers restart at 1, so using them would hide the dot). `shared/releases.test.ts` checks the format and that both files list the same numbers in the same order. Pure refactors, tests and CI changes get no line.
