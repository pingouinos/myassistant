# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

Three independent **Google Apps Script** projects under `src/` (`planner/`, `backlog/`, `rag/`), meant to converge into one AI-augmented PMO suite (Gantt planning, action backlog, knowledge base) sharing the same project data. Each is deployed and run entirely inside Google Workspace — there is no local runtime, no bundler, and no package manager. See the root `README.md` for the full picture (module status, the shared project registry design, and the outstanding harmonization backlog) and `src/planner/README.md` for that module's detailed install/architecture doc.

## Working with this codebase (no build system)

There is no `package.json`, linter, or test suite — nothing to `npm install`/`build`/`test`. Each `.gs`/`.html` file is copy-pasted directly into the corresponding file in the Apps Script editor (script.google.com); there is no `clasp` project wired up despite the planner README mentioning it as an option.

- **Deploying a change**: after editing any file(s) for a module, every touched file must be manually recopied into that module's Apps Script project before it takes effect — a very common source of confusing bugs in this repo is editing `JavaScript.html`/`DataService.gs` together but only recopying one of them (symptoms range from silent no-ops to `null.addEventListener` fatal errors on load if `Index.html` gained a new element ID that the recopied JS now references).
- **Validating a change before handing it off**: since there's no local runtime, syntax mistakes only surface at Apps Script save-time or at runtime in the browser. A quick brace-balance check (e.g. a one-off Python loop counting `{`/`}` across the file) catches most structural mistakes in `.gs` files and inside the `<script>` block of `.html` files before asking the user to redeploy.
- **planner and backlog** are standalone web apps (`doGet` + `HtmlService`); reloading means re-opening the deployed web app URL. **rag** is a container-bound script (attached to one specific Google Sheet, no `doGet`); reloading means reloading that Sheet to pick up the custom "🤖 Parsing PMO" menu.

## Architecture

### Common shape across `planner` and `backlog`
Both are Apps Script web apps following the same pattern: server-side `.gs` files exposing functions called from the client via `google.script.run`, optimistic client-side updates with `withFailureHandler` rollback, a `CacheService`-backed server cache isolated per active spreadsheet, and a `ProjectConfig.gs` that resolves the active Google Sheet's ID from `PropertiesService` rather than a hardcoded ID (so the same deployment can be repointed at a different Sheet via `setSpreadsheetId(...)` in the Apps Script editor, or — in `planner` only — from an in-app configuration screen). They differ in how they detect columns from sheet headers: `planner`'s `SchemaService.gs` matches against an exact synonym table (`FIELD_SYNONYMS` in `Config.gs`), while `backlog`'s `getColumnMapping()` matches by substring (looser — a header that merely contains a fragment like `"id"` can false-positive).

### `planner` — Gantt (the most developed module)
Server: `Code.gs` (entry point), `Config.gs` (all tunables: sheet/tab names, `FIELD_SYNONYMS`, cache TTLs — the one file to touch for renaming things), `ProjectConfig.gs` (active-sheet + admin/access-control logic), `SchemaService.gs` (column detection), `DataService.gs` (all CRUD + scheduling logic), `CacheStore.gs` (chunked `CacheService` wrapper), `Setup.gs` (sample-data generator), `Utils.gs`. Client: `Index.html`, `CSS.html`, `JavaScript.html`, rendered with [DHTMLX Gantt v10 Community Edition (MIT)](https://github.com/DHTMLX/gantt) loaded from a CDN pinned to the major version only (`@10`, not an exact patch) — deliberately, since the free/paid split happens at major-version boundaries, not mid-branch.

Key design points that span multiple files (worth knowing before touching scheduling logic):
- **Unified hierarchy**: there is no separate "Group/Phase" concept — the `Parent` column is the *only* hierarchy mechanism, at unlimited depth. A "phase" is just a task with no parent, matching MS Project's model. A task with children becomes a "summary" task whose own `Start`/`End`/`Progress` are derived and never directly editable or draggable.
- **`applyCascadeAndRollup_`** (`DataService.gs`) is the single choke point every write path (`createTask`, `updateTask`, `updateTaskSchedule`, `deleteTask`, `addDependency`, `removeDependency`) funnels through: it iterates dependency-cascade scheduling (`cascadeSchedule_`) and parent rollup (`recomputeParentRollups_`) together (max 10 passes) until stable, so that e.g. a task depending on a summary task reschedules correctly in one request, and also recomputes lock-conflict flags (`computeLockConflicts_`) on every pass.
- **Locked tasks**: an optional `Locked` column marks a task as never auto-moved by the cascade (only manual form edits or direct drag change its date) — useful for fixed external deadlines. If a dependency would violate that fixed date anyway, this is surfaced as a `conflict` (derived, never persisted — recomputed on every read/write) rather than silently ignored, both client-side (⚠️ + dashed outline) and is enforced (not just displayed) server-side too.
- **Access control is enforced twice, deliberately**: `isReadOnly_`/hidden controls on the client are a convenience, not a security boundary; the real enforcement is `assertIsAdmin_()` at the top of every write function in `DataService.gs`/`ProjectConfig.gs`, checked against an optional `Admins` sheet tab (empty = unrestricted). This relies on `Session.getActiveUser()`, which returns nothing under a fully anonymous ("Anyone, even anonymous") deployment — the admin system silently can't identify anyone in that mode.
- **DHTMLX's event-cancellation contract is not fully trustworthy**: returning `false` from `onBeforeTaskAdd`/`onBeforeTaskMove` doesn't always reliably cancel the native action in practice (see the comments around `onBeforeTaskMove`/`handleTaskReorder_` in `JavaScript.html`). The codebase works around this by avoiding native creation entirely (a hand-built `quickAdd` grid column instead of DHTMLX's native `{name:"add"}`) and by adding defensive post-condition checks (e.g. re-validating `gantt.getParent(id)` after a move) rather than trusting the event return value alone.
- Client caching is "stale-while-revalidate" via `sessionStorage`, always followed by a background revalidation call to `getProjectData`.

### `backlog` — PMO action tracker
`index.html` holds the entire front end (Kanban + table views, filters, optimistic drag-and-drop status updates); `Code.gs` is the backend (`getActionsData`, `createAction`/`updateAction`/`updateActionStatus`, plus `extractGoogleMeetingNotesActions`). That last function's name is misleading: it does **not** call an LLM — it's a structural parser that locates a "Tasks/Action items" section in a Google Doc and its bullet points, guessing the owner from an inline `[Name]` pattern.

### `rag` — knowledge base / Gemini context builder
Container-bound (no web app), driven by a Sheet menu (`onOpen`) or a 15-minute time trigger (`setup15MinCron` → `runFullPipeline`, chunked to stay under the ~4.5 min execution limit with automatic resume). Reads three tabs (`Documents`, `Emails`, `Agenda`) and writes per-project `Connaissances_<code>.md` files to Drive. **By design, it never calls an AI model** — there's no Vertex AI access in the current professional context, so the whole pipeline exists to produce markdown files meant to be loaded as context into a Gemini **Gem** (~1M token budget, which `generateMarkdownFile()` estimates against) instead.

### Shared project registry (`Registry.gs`)
`backlog` and `rag` each carry an identical copy of `Registry.gs` (a shared "project registry" Sheet with `Projets`/`Themes` tabs, resolving free-text project names/codes/aliases to a canonical record). It is **duplicated, not an Apps Script Library** — these are three independent script projects, and sharing code between them without a Library means copy-pasting. If you change `Registry.gs`, port the change to both copies. `planner` doesn't participate in this registry (a "project" there is a whole Sheet, not a free-text field).

## Things to watch for when editing

- **Never hardcode a Sheet ID.** Every module resolves its active spreadsheet through its `ProjectConfig.gs` (or `Registry.gs` for the shared registry) via `PropertiesService`, precisely so IDs never end up committed to this public-ish repo.
- **Scrub employer/company-identifying comments or strings before committing** server-side code (this has come up in `rag`/`backlog` `Code.gs` history) — generic internal project-name strings are fine, but don't commit anything that ties this repo to a specific employer's confidential context.
