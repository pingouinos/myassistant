# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A monorepo (npm workspaces) building three **Google Apps Script** modules — `rag` (Drive/Gmail discovery, Markdown generation for a Gemini GEM), `backlog` (PMO actions + meeting-notes connector), `planner` (Gantt planning) — plus a shared `core` library, around a migration PMO use case (see `ARCHITECTURE.md` §1).

**`ARCHITECTURE.md` is the authoritative spec.** It is a contract, not background reading: "en cas de doute, ce document prime sur l'existant." Read it before making any structural change (new entity, new cross-module call, new Apps Script file). This `CLAUDE.md` only covers the mechanics of *working* in this repo day to day; anything about *what the system should do* belongs in `ARCHITECTURE.md`, not here.

## Working with this codebase (there IS a build system now)

Unlike earlier revisions of this repo, this is a real TypeScript project: `npm install` at the root, then `npm run typecheck && npm run build`. Each module (`packages/rag`, `packages/backlog`, `packages/planner`) is bundled by its own `build.mjs` (esbuild, IIFE, one `dist/<module>.gs` file each) with `@plm-toolkit/core` inlined — see ARCHITECTURE.md §3.2 for why a Bibliothèque Apps Script was rejected in favor of this.

**Deploying a change**: there is no `clasp` wired up (see ARCHITECTURE.md §3.7 for the one-time check that would change this). The flow is: edit TypeScript → `npm run build` → open the `dist/<module>.gs` file → copy its *entire* content → paste into that module's single `.gs` file in the Apps Script editor → save → (for webapps) create a new deployment version. **Never hand-edit code inside the Apps Script editor** — it will be silently overwritten by the next paste (ARCHITECTURE.md §3.4, rule "le flux est à sens unique"). `appsscript.json` is not part of the bundle either; recopy it manually from `packages/<module>/appsscript.json` when it changes.

**ScriptProperties**: each of the three Apps Script projects needs its own set, pasted in manually (Project Settings → Script Properties). `scripts/print-properties.mjs` generates the exact block per module from a local, gitignored `plm-toolkit.local.json` (see that script's header for the expected shape).

**Local tooling (`scripts/*.mjs`)**: these are plain Node scripts (seed the referentiel spreadsheet, sync Gmail labels, dump a real Google Doc's structure) — they talk to Google APIs via `googleapis`, authenticated through a one-time OAuth "Desktop app" Client ID (see `scripts/lib/google-auth.mjs`). This is tooling that runs on your machine, not part of the deployed runtime, which stays 100% Apps Script.

**`npm run templates`** (`scripts/generate-xlsx-templates.mjs`) generates ready-to-import `.xlsx` workbooks into `templates/` — `MyAssistant_Reference` (hand-curated config: PROJECTS, THEMES, CLASSIFICATION_RULES...), `MyAssistant_Index` (scan-generated registries: DOCUMENTS, MEETINGS, THREADS, EMAILS, LINKS — kept in a separate workbook from `MyAssistant_Reference` on purpose, see ARCHITECTURE.md §4.3bis), `MyAssistant_Backlog` (`ACTIONS`, headers only), `MyAssistant_Planner` (`Tasks`+`Resources`, same sample data as the in-app "Create sample here" button) — no OAuth, no network call, just the tab/header structure (plus seed data where one exists). Useful to bootstrap without going through `google-auth.mjs`, or to hand someone a starting point they import into Drive themselves. Note `planner`'s column names are only one recognized spelling among several (`FIELD_SYNONYMS` in `packages/planner/src/service/schema.ts` also accepts French/other variants on a pre-existing user Sheet) — the template is a convenience default, not the only valid schema. Header lists live in `scripts/lib/sheet-schemas.mjs`, the single source shared with `seed-referentiel.mjs` — **update that file first and regenerate (`npm run templates`) whenever the data model changes** (`packages/core/src/referentiel/types.ts`, `packages/backlog/src/service/index.ts`, or `packages/planner/src/service/setup.ts`), and commit the regenerated `templates/*.xlsx` alongside the code change so they never drift.

## Things to watch for when editing

- **Never hardcode a spreadsheet/folder ID** — everything goes through `core/config`'s `getConfig()` (rag/backlog) or `planner`'s own `ProjectConfig`-equivalent (`service/config.ts`, planner intentionally does not use `core/config` — see that file's header comment for why).
- **Scrub employer/company-identifying comments or strings before committing** — generic internal project-name strings are fine, but nothing tying this repo to a specific employer's confidential context.
- **`packages/backlog/src/sync/index.ts` (meeting-notes connector) is explicitly unverified** against real Google Docs structure — see its header comment and ARCHITECTURE.md §5.3's own warning. Run `scripts/dump-doc-structure.mjs` against a real note before trusting or extending it, and never write named ranges (`documents.batchUpdate`) speculatively.
- **`packages/rag/src/mail/` (Gmail thread ingestion) is newly built, not ported from working code** — the rest of `rag` (Drive discovery/extraction) is a faithful port of code that ran in production; the Gmail side has not been run against a real account yet.
