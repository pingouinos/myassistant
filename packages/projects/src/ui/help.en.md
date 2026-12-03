# User guide

MyAssistant Projects brings a project's action tracking and its planning together in a single task list. The same cards show as a **Kanban**, a **Gantt** and a **dependency graph**, with a **dashboard** to prepare your reports, and your tasks sync with **Google Tasks**.

> This guide opens from the **Help** entry of your avatar menu, at the top right, or with the **?** key (outside text fields). It ships with the application: it describes the version you are using.

## Getting started

### Opening a project

- **First launch**: Google asks you to let the app access your account (Drive and Sheets, Google Tasks, directory, sending e-mails), even if you are only a reader. This is expected: the app runs as your own account and only uses it for the project workbooks, your Google Tasks and its own e-mails. If opening fails right after you accept, the app retries by itself for a few seconds, then offers **Reload the application**. Keep every box ticked on Google's screen ("Select all"): without Drive and Sheets no project opens, and the app then shows an **Allow access** button to ask for them again.
- Click the **project name** next to the logo to open your project list: type a few letters of the name or code to filter, then Enter or click. Your recent projects come first (in this browser), with your role on each, and **Manage projects** leads to the admin page if you administer one. You only see the projects you are a member of (an application administrator sees them all).
- The browser address follows the open project (`?projet=CODE`): copy it to send a direct link to a project.
- Add `&vue=gantt` (or `kanban`, `graphe`) to the address to open straight on that view. All link parameters are described in **Sharing the Gantt with a link**.
- `&carte=ID` opens a card directly: this is the link in the e-mail sent to a new owner.
- The badge next to the project shows your role: **Admin**, **Editor** or **Reader**. A reader sees everything but cannot change anything.

### The header

| Item | Purpose |
|---|---|
| Search | Filters cards on their title and description as you type. |
| Magnifier | Opens the advanced search (conditions combined with AND / OR). |
| ⇩ Import | **From Google Tasks** syncs your Google Tasks, then shows what just arrived (hidden if you are not an editor of any project). **From meeting notes…** creates cards from a pasted list. **From a plan file…** brings in a Celoxis project (.xml file). |
| + New card | Creates a card. |
| Coloured avatars | The other people on this project right now (green dot: active, orange: tab in the background). A click shows where each of them is. |
| 📥 To sort | Google Tasks that have no project yet. |
| ⚙ Admin | Projects, members, tags, fields, users (depending on your rights). |
| Your avatar | Language (FR / EN), automatic Google Tasks sync, **Help** (this guide, also with the **?** key) and **What's new**. |

Below the header, the **Kanban / List / Gantt / Graph / Dashboard / Timeline / Workload tabs** switch view; the chosen view is remembered in your browser. To the right of the tabs, in the Kanban only: the **subtask display** (collapsed, expanded or as separate cards) and the **sort** (by priority, by due date or in manual order).

### Loading and saving

The Google Sheets workbook sometimes takes a few seconds to answer. A badge at the bottom of the screen shows "Loading…" or "Saving…" while a call is running. Changes show up immediately and the server follows in the background; if it fails, a message appears and the screen rolls back.

### Undo

**Ctrl+Z** (Cmd+Z on a Mac), the **↶ Undo** button in the header or the **Undo** link in the confirmation message take back your last action in the open project: a saved card, a Kanban column change, a drag in the Gantt or the graph, a List bulk action, a deletion (the card comes back from the trash). Tasks a drag rescheduled come back with it. The button's tooltip says what will be undone.

You can undo your last 20 actions per project, as long as you don't reload the page. In a text field, Ctrl+Z undoes your typing as usual. If someone changed one of the cards since, nothing is undone and a message says who. Creating a card and comments can't be undone, and an e-mail already sent (new owner, watchers) stays sent; the linked Google task is ticked or unticked back, though.

### Who's here, who changed what

The avatars to the right of "+ New card" show the other people who have this project open, updated every minute. A click opens the list: each person's view, or the card they have open (a click opens it for you too). Someone who closes their tab disappears after two to three minutes.

When someone else changes the project while you have it open, a bar at the bottom of the screen says so: **Refresh** reloads the project, **✕** hides it until the next change. If another person has the same card open as you, a yellow notice says so at the top of the card: if you both save, the last save wins.

## Cards

A card is a task of the project. Cards nest up to **six levels** (for example lot › task › subtask › action, with two levels to spare). Beyond that, it is better to split the work into a separate project.

### Creating a card

- **+ New card** in the header creates a top-level card, or one under another card if you pick a parent card.
- In a saved card, the **+ New subtask** field (then Enter) creates a subtask.
- The same field also offers the project's **existing tasks**: picking one from the list moves it under this card, with its own subtasks. Only tasks that create no loop and fit within six levels are offered.
- In the Gantt, the **+** on a row adds a subtask that is already in the plan.
- **⋯ › Start from a template…**, at the top of a new card, pre-fills it from a project template and creates its subtasks with it (see [Task templates](#task-templates)).

### Duplicating a card

- **⋯ › Duplicate**, at the top of a saved card, creates a copy right after it, under the same parent card, and opens it so you can rename it. **Duplicate with subtasks** copies its whole branch too.
- The copy keeps the title (followed by "(copy)"), description, dates, "In the plan", owners, watchers, tags, priority, type, links and custom fields. It starts again as **To do**, with no progress, no comments or history, and no Google Tasks link: the sync handles it like any new card.
- **Dependencies** on tasks left in place are kept, those between copied tasks point to the copies; the original's successors don't depend on the copy.
- A **recurring task** is duplicated with its rule: its occurrences are recreated. A single occurrence can't be duplicated.
- The copy starts from the **saved** card: save any pending edit first.

### A card's details

Clicking a card opens its details: the fields on the left, the **Activity** on the right. The properties (status, dates, planning, tags, owners, priority, type, progress) are laid out in two columns. An empty section (custom fields, subtasks, effort, dependencies, recurrence, links) stays folded: an **Add…** action under the description opens it.

| Field | Use |
|---|---|
| Title | Enter saves the card. |
| Status | To do, In progress, Waiting, Blocked, Done: the Kanban columns. |
| Priority | P0 critical, P1 high, P2 normal (default), P3 low. |
| Dates | **Start → Due date**, picked in a calendar: click the start then the due date, or use a shortcut (Today, Tomorrow, End of week, Next week, In 2 weeks, End of month). The start is optional. The week number shows left of each Monday. The project's non-working days are greyed out and the duration shows in working days. In the plan, the range becomes the Gantt bar; a milestone has a single date. **Repeat…** leads to the recurrence. |
| Owners | One or more people, looked up in the Google directory (name or e-mail). An unknown name can be added as free text with Enter. A person you add receives an e-mail (see below). |
| Watchers | Directory people to e-mail when the card moves to **Done** (see below). **Follow** adds or removes you. |
| Tags | Project tags. A tag you type that does not exist yet is added to the project. |
| Parent card | **Move…** link next to the card's path, at the top of the card: moves the card (and its subtasks) under another one. Only parents that keep the branch within six levels are offered. |
| Recurrence | **Repeat the task**, or **Repeat…** in the dates calendar: repeats the task (see [Recurring tasks](#recurring-tasks)). |
| Type | One or more types to qualify the card. |
| Effort | Collapsible section, opened by **Add effort**: one row per owner with their **assignment** in % and their **work** in days. Work = the task's working days × assignment; change one, the other follows. With nothing entered, an owner is at 100 % on a task in the plan, and at 0 % on an action out of the plan. See [Workload](#workload). |
| Planning | **In the plan** chip: shows the card in the Gantt and the graph (see [Planning](#planning)). A planned card also has the **Milestone** and **🔒** (locked in the Gantt) chips, and the **Progress** row. |
| Dependencies | Collapsible section of a planned card, opened by **Add dependencies** (on an unplanned card, the action first puts it on the schedule): its **Predecessors** and **Successors**, to add, edit or delete (see [Dependencies](#dependencies)). |
| Custom fields | The project's own fields, one per row: name on the left, value on the right. The section collapses, "Hide empty" hides fields with no value (remembered by the browser), and the **+** lets a project admin create a field without leaving the card. The **×** shown on hover removes that field from the card (its value is cleared); **Show a field…** brings it back. A card created from a template only shows the template's fields. |
| Description | Context, goal, done criteria. |
| Links | Documents, e-mails or web pages linked to the card, shown as tiles. A link can be renamed or removed. |
| Subtasks | The direct subtasks, with a box to mark them done. |

Esc closes the card; **Save** saves it. A card that came from Google Tasks shows an **Origin** link at the top to the e-mail or document that created it.

### Assigning a card to someone

Google Tasks cannot assign a task to another person, so the application tells them by e-mail. When you save (or create) a card with a **new owner** picked from the directory, they receive a short message from your account, "*Your name* assigned you the card …", with the project, the due date and an **Open the card** button.

- Only **added** owners are told: saving the card again, or changing something else, sends nothing.
- You are never told about yourself, nor is an owner typed as free text (with no e-mail).
- If the person is not a member of the project, the e-mail says so: add them from the Admin page so they can open the card.
- The occurrences of a recurring task take the series' owners without an e-mail: only the series' one is sent.
- The "e-mail sent to …" message confirms the sending. A failed sending does not prevent the save.
- The first time, Google may ask for your consent for the application to send e-mails from your account. A yellow banner then shows an **Allow sending e-mails** button: it opens Google's screen in a new tab. Accept, then save the card again (remove the owner and add them back) so the e-mail goes out. You do not need to be an editor of the script.

### Telling watchers when a card is done

A card's **Watchers** get an e-mail when it moves to **Done**: who finished it, its last comment and an **Open the card** button. Nothing else is sent to them (no date change, no comment).

- The e-mail is sent from the account of the person who closes the card, never to themselves. A card ticked in Google Tasks tells its watchers at the next sync, from the syncing account.
- Several cards closed at once (List view): one e-mail per watcher, listing them all.
- A watcher need not be a project member: the e-mail tells them to ask for access to open the card. They are not added to the project.
- The card's Activity shows who was told. Only directory people (with an address) can be watchers.

### Activity

The right-hand panel keeps the card's history, in three tabs: **Comments** (the default), **Activity** (the automatic changes) and **All**. The browser remembers the chosen tab.

- **comments** (Ctrl+Enter to send), which their author can edit and delete; http(s) links in them are clickable;
- **automatic changes**: creation, status, priority, owners, dates, parent, "in the plan"… with the before and after.

### Finishing, deleting or removing

- Drag the card to the **Done** column, or tick its box in its parent's subtask list.
- When the last subtask of a card is done, the application offers to finish the parent card too.
- **Delete** removes the card and all its subtasks from the project. Linked Google Tasks are deleted too, except those of another account: their owner has to delete them.
- **Remove from project** (cards that came from Google Tasks) takes the card out without touching the task in Google Tasks; it will not be imported again.
- **Undo**: right after a deletion, the message at the bottom right offers “Undo” for a few seconds.
- **Project trash** (your avatar menu, for editors): it lists deleted cards, most recent first, with who deleted them and when. **Restore** puts the card back under its parent card (or at level 1 if the parent is gone), with the subtasks deleted together with it; a subtask deleted on its own earlier stays in the trash. Google tasks deleted with the card do not come back: their owner's next sync creates a new one in “MyAssistant”. Dependency links to a deleted card disappear from cards and from the plan; they come back with it if it is restored.

## The Kanban

One column per status. **Drag a card** from one column to another to change its status.

### Subtasks

The display selector sets where subtasks go:

- **Subtasks collapsed**: one card per top-level task; the ☐ 2/5 counter expands its subtasks on click.
- **Subtasks expanded**: each card shows the list of its subtasks.
- **Subtasks as cards**: every task, at every level, has its own card, with the path of its parents above the title.

To **step into a task** (see its direct children as cards, like a list), filter on that single task with the "Parent task is under" condition of the advanced search.

### Card badges

| Badge | Meaning |
|---|---|
| Date | Due date: red when overdue, orange within two days, green when the card is done. |
| P0 … P3 | Priority. |
| ☐ 2/5 | Subtasks done out of the total. |
| ▤ | In the plan; ◆ for a milestone. |
| ⚠ 2 | Late subtasks outside the plan. |
| ↻ | Recurring task. |
| ≡ | The card has a description. |
| Fields | Values of the custom fields shown "on the card". |
| Avatars | The card's owners. |

### Sorting

- **Priority**: P0 at the top.
- **Due date**: the nearest at the top.
- **Manual order**: the order of the tasks in the project, the same as in the Gantt grid, where you change it by dragging rows.

## The List view

The **List** view shows every task of the project in a table, including those not on the plan: title, status, priority, owners, due date (the end for a task on the plan), tags and “On the plan”. It follows the search and the Filters. Clicking a row opens its card.

- **Tree**: without a sort, subtasks sit under their parent; ▾ folds a branch.
- **Sort**: clicking a column title sorts the list flat (the parent is shown next to the title); a second click reverses it, a third one goes back to the tree.
- **Multiple selection**: tick rows, or tick one row then another with Shift to take the whole range; the header box takes every row shown. Esc clears the selection.

As soon as a row is ticked, a bar appears at the bottom of the screen to change every ticked task at once:

- **Status**, **Priority**: the same value for all.
- **Owners**, **Tags**: **Add** or **Remove** a person or a tag, without touching the others. The counter shows how many ticked tasks already have it. New owners get the usual e-mail.
- **Due**: a date, or clear it. Tasks on the plan keep theirs: it is their end, change it in the Gantt.
- **Duplicate**: **With their subtasks** or **Without subtasks**; each copy goes right after its original (see [Duplicating a card](#duplicating-a-card)), then the copies stay ticked.
- **Delete**: the ticked tasks and their subtasks go to the trash; “Undo” brings them back.

The selection stays after an action, so you can chain another one. Readers see the list without checkboxes.

## Searching and filtering

- The **search bar** filters on the cards' text.
- The **advanced search** (**Filters** button, right of the search) combines "field, operator, value" conditions: title, description, parent task, tag, priority, owner, status, dates, in the plan, milestone and custom fields. The number of tasks found shows under the conditions.
- Conditions are joined with **AND** or **OR**. AND binds before OR: `A AND B OR C` reads `(A AND B) OR C`.
- A matching subtask keeps its parent card visible. In the Gantt, the ancestors of the matching tasks stay shown to place the branch.
- **Narrow / Locate.** The toggle button at the top of the **Filters** window, "Results" row (hover it for the explanation) chooses what the search (search bar and advanced search) does. **Narrow** keeps only the matching tasks in the view. **Locate** keeps every task, highlights the matches in yellow and centres the view on the first one, expanding what hides it (a card's subtasks, List or Gantt branches). The search bar then shows "2 / 7": **Enter** or ▼ goes to the next one, **Shift+Enter** or ▲ to the previous one. Locate works in the Kanban, the List, the Gantt, the Graph (a matching parent task highlights its tasks) and the Timeline (the lot holding a match is highlighted). The Dashboard and the Workload add tasks up: they always narrow. Your choice is remembered by this browser.
- **Clear all** resets the filters. The number on the Filters button recalls how many conditions are active.

Filters also apply to the Gantt and the graph, critical path included.

## Planning

A card enters the Gantt when you tick **In the plan (shown in the Gantt)**. The others remain plain Kanban actions.

### Rules

- Ticking "In the plan" also brings in the parent tasks; unticking it takes out the subtasks. The application asks for confirmation and lists the cards concerned.
- A planned card has a **Start**, a **Duration** and an **End**, set in the calendar of the **Dates** row, where the end is the due date. Changing the duration recomputes the end, and the other way round; a duration alone, with no start, dates the task when it is saved.
- Durations count the project's **working days**, start and end included (set by a project administrator, Monday to Friday by default).
- A parent task is not dated by hand: its dates and progress are **computed from its planned subtasks**. The card flags open subtasks outside the plan.
- A **milestone** lasts 0 days: its end is its start. It shows as a diamond.
- **🔒 Locked in the Gantt** prevents moving or stretching the bar; progress can still be changed. A locked task no longer follows its links.
- **Progress %**: from 0 to 100, typed in the card or set by dragging the bar's handle.

## The Gantt

### Toolbar

| Button | Purpose |
|---|---|
| ◧ | Hides or shows the left-hand columns (Task, Days, Owner, Start) to give the whole width to the planning. |
| − / + | Zoom: day, week, month, quarter, year. |
| Today | Goes back to today's date. |
| 🕓 Versions | Opens the Versions and history panel: freeze, show a version, compare two entries (see [Versions and drift](#versions-and-drift)). |
| Critical path | Highlights the tasks whose slightest delay pushes back the end of the project. |
| Levels | Shows only the first N levels: deeper tasks are summarised in their parent's bar. Handy for an export to slides. |
| Colour | Colours the bars by group, tag, owner, status or criticality. |
| ⤓ Export | Exports a date range as a PNG image or a PDF, full width, as displayed (levels, comparison, critical path). |
| 🔗 Share | Copies a link that reopens this Gantt with your search, filters and settings (see [Sharing the Gantt with a link](#sharing-the-gantt-with-a-link)). |

Display settings (zoom, colour, levels, grid) are remembered in your browser.

### Editing by dragging

- **Dragging a bar** changes its dates; **stretching its right edge** changes its duration.
- **Dragging the progress handle** changes the percentage.
- **Dragging a row in the left grid** moves it: between two tasks to change the order, or onto another task to change its parent (six levels at most).
- **Double-clicking a bar** opens the card.
- The **+** on a row adds a planned subtask.

### Dependencies

To link two tasks, **draw a line from the dot at the end of a bar** to the start or end of another one. **Double-click an arrow** to choose its type and lag, or to delete it.

You can also do it all **from the card**, which helps when the bars are too small to aim at: under the dates, the collapsible **Dependencies** section groups the task's **Predecessors** and **Successors**.

- Each link shows on one line: the task, then its type and lag. **✎** opens the type and lag to edit them, **🗑** deletes that link alone.
- **+** at the end of "Predecessors" or "Successors" adds a link: choose its type, then type part of the task's name and pick it in the list (or Enter). The lag is then set with ✎.
- Changes go out with **Save**, and the planning is rescheduled as from the Gantt.
- A link set on a **parent task** also applies to its subtasks: it shows in their card under "Links set on a parent task", read-only. To remove it, click "via …" and delete it in the parent's card.
- Only planned tasks are offered: not the task itself, nor its parent task or subtasks, nor a task that would create a loop.

| Type | The next task… |
|---|---|
| Finish → start (FS) | starts after the previous one finishes (the usual case). |
| Start → start (SS) | starts at the earliest with the previous one. |
| Finish → finish (FF) | finishes at the earliest with the previous one. |
| Start → finish (SF) | finishes at the earliest when the previous one starts. |

- The **lag** counts working days: positive for a wait, negative for an overlap.
- A linked task starts **as soon as possible**: when a previous task moves, the following ones are rescheduled by the same amount, with the same duration. A message says how many tasks were pushed back.
- A link that would create a loop is refused, as is a link between a task and its parent task or subtasks.
- A locked task does not move: if it starts before the end of a task it depends on, it shows as a **conflict** ⚠. Move it or unlock it.

### Versions and drift

**🕓 Versions** opens the **Versions and history** panel, to the right of the Gantt. A vertical graph shows the **current planning** at the top (hollow dot, in italics), then the frozen versions (solid dots), from newest to oldest. The **Modified** column says who froze the version and when. The entry shown in the Gantt is highlighted in blue.

- **＋ Create a version**: give a name (for example "Steering baseline") and an optional description. The dates, progress, links and order of the planned tasks are saved in the workbook's "Versions" tab.
- **Clicking an entry**: the Gantt shows that version as it was when frozen, read-only, with a purple banner. Clicking **Current planning** (or **Back to the current planning** in the banner) brings back the editable planning. A version frozen before 29 October 2026 shows without the link arrows.
- **› Show changes** under an entry: what changed since the previous entry (project end, tasks moved, added, removed), with a **Compare in detail** link.
- **⇄ Compare**: click the **Base** (outlined in blue), then the **Target** (outlined in red), any two of them, current planning included. You can also **right-click** an entry, then **Compare**: the Base is then what is shown, and the Target the entry you clicked.
- During a comparison, the Gantt shows the Target. The Base dates appear as blue bars, the tasks that differ are outlined in red, and the **Drift** column gives the end shift. At the bottom of the panel, the **Compare** section lists the differences: **≠** different dates, **<** only in the Base, **>** only in the Target, **⇅** moved elsewhere in the tree. Clicking a line takes the Gantt to the task. **List all tasks** adds the identical tasks, and **Reverse** swaps the Base and the Target.
- The **Slips** tab of the Compare section (when the Base is a frozen version) answers "why did this take so long?". It lists the tasks finishing later than in the Base, the ones late on their own first. The bar splits the **own** part (solid) from the **knock-on** part (hatched), that is the delay coming from a predecessor, named under the task. The Activity since the Base was frozen adds the number of due-date postponements, the days spent "Blocked" or "Waiting", and the last comment. Those days are only right if tasks are really moved to these statuses. A click locates the task in the Gantt, a double-click opens its card.
- **Stop comparing** (in the banner or with the section's ×) removes the blue bars and the drift, without leaving the entry shown.

### Sharing the Gantt with a link

A link to the app can open a project directly, on the view and with the Gantt settings of your choice. Use it to send a planning by e-mail or in a chat, or to embed it in a Google Site.

**The easy way: the 🔗 Share button** in the Gantt toolbar. It shows the link to what you are looking at and copies it: the search, the advanced search, the zoom, the levels, the colour, the critical path and the grid. Tick **For embedding in a site** to get the version to paste into a Google Site (read-only, no header). If the browser refuses to copy, select the link shown and copy it with Ctrl+C.

The link grants no rights: the recipient must already have access to the project (see **Who sees the planning?** below). A version being viewed or compared is not part of it.

To write a link by hand:

**1. Get the base address.** Open the project in the app and copy the browser address: it ends with `/exec?projet=CODE`. The project code is also shown in the project list, next to its name.

**2. Add the parameters** after it, each one preceded by `&`:

| Parameter | Values | Effect |
|---|---|---|
| `projet` | project code, for example `MIGR` | Project opened. Already in the copied address. |
| `vue` | `gantt`, `graphe` or `kanban` | View shown on opening. |
| `embed` | `1` | Shows the view alone, read-only: no header, no dragging, no creating. For a Google Site. |
| `niveaux` | `1` to `6`, or `tous` | Levels expanded in the Gantt: `1` = lots only. |
| `zoom` | `jour`, `semaine`, `mois`, `trimestre` or `annee` | Gantt time scale (day, week, month, quarter, year). |
| `couleur` | `lot`, `tag`, `porteur`, `statut` or `criticite` | Gantt bar colour (group, tag, owner, status, criticality). |
| `critique` | `1` or `0` | Shows the critical path or not. |
| `grille` | `1` or `0` | Shows or hides the Gantt's left-hand columns. |
| `recherche` | text | Search in the cards' title and description. |
| `filtres` | advanced search | Rows of the advanced search. Easier to get with 🔗 Share than to write. |
| `reperer` | `1` | The search highlights and centres instead of narrowing the view (**Locate** mode). |
| `carte` | a card's identifier | Opens that card directly. This is the link in the "card assigned" e-mail. |

`niveaux`, `zoom`, `couleur`, `critique` and `grille` only apply on opening: anyone can then change them, and their own settings are left untouched. `recherche` and `filtres` apply to the link's project, in all its views. The order of the parameters does not matter. Examples:

- lots over the year, to send by e-mail: `…/exec?projet=MIGR&vue=gantt&niveaux=1&zoom=annee`;
- Gantt to embed in a Google Site: `…/exec?projet=MIGR&vue=gantt&embed=1&niveaux=2&zoom=trimestre`;
- embedded dependency graph: `…/exec?projet=MIGR&vue=graphe&embed=1`.

**3. Embedding it in a Google Site**

1. In Google Sites, **Insert › Embed › By URL**, paste the link with `&embed=1`, then **Insert**.
2. Enlarge the frame with its handles: the Gantt takes all the available space.
3. For a full-screen button, **Insert › Button**, with the same link **without** `&embed=1` (the full app, on the Gantt) or with it (the Gantt alone, large). It opens in a new tab.

In the frame, clicking a bar opens the card read-only, and the **Open in MyAssistant ↗** link opens the full app in a tab.

**Who sees the planning?**

- The planning is up to date each time it is shown: the app reads the project workbook with the account of the person looking at it. They must therefore be signed in to their work Google account.
- By default, only **project members** see it. Others see a frame saying they have no access to any project.
- For the whole domain to see it, including people who are not registered, an application administrator ticks **Read access for the whole domain** in the project's admin page (see **Projects** below). The link then only ever opens read-only: `embed=1` or not, a non-member cannot change anything.
- The first time, Google asks everyone to authorise the app. In a frame, that screen may not show: open the app once in a tab (**Open in MyAssistant ↗** link or full-screen button), accept, then reload the Site page.
- If the frame stays empty or asks for a sign-in, there are often several Google accounts signed in to the browser: open the Site in a window where only the work account is signed in.

## The dependency graph

The **Graph** view shows the planned tasks and their links, as a network diagram. You can draw a link there; you change or remove it in the card or the Gantt.

- Each node shows the title, the dates, the duration, the owner and the progress. Milestones have their own shape. Parent tasks are hidden; a link set on a parent task is drawn separately.
- The **critical path** is in red, with the number of critical tasks.
- **Open ends** circles the tasks with no predecessor or no successor: it is the tool to check the planning's logic. The counters show the tasks with no predecessor, no successor and no link at all.
- Tasks are laid out in columns in dependency order.
- **◎ Focus** is for following a chain: with the button on, click a task and the graph shows only it (on a blue background), its predecessors on the left and its successors on the right. **Depth** sets how many links are followed on each side (1, 2, 3, 5 or the *All* chain) and **Direction** limits it to predecessors or successors. A task at the edge says how many others are hidden beyond it ("◀ +2 before", "+1 after ▶"). Click another task to centre on it; **← Back** (or **Esc**) returns to the previous task, **✕ Whole graph** returns to the full view, and clicking **◎ Focus** again turns the mode off. Clicking the central task, or its name in the bar, opens its card. Around a task, filters do not apply: use them to find the task to centre on. Your browser remembers the mode, depth and direction.
- **⏱ Simulate a delay** answers "what if this task ran N days late?": with the button on, click the task (framed in purple), then set the delay in project working days (5 by default; a negative number simulates an advance). The graph then shows the simulated plan: every task that slips turns orange with its slip ("⏱ +3 d"), the critical path is recomputed, and the bar sums up how many tasks slip, the new project end and the milestones affected. A locked task does not move but shows as in conflict. The calculation follows the same rules as automatic rescheduling (link types, lags, working days), but **nothing is saved**: **✕ Stop** (or **Esc**) returns to the real plan. With **◎ Focus** on, the chosen task is also centred, handy with *Direction* set to *Successors* to see only the affected chain.
- **Group**: puts the tasks of each parent task in a frame with its name, tinted with the lot's colour. *Level 1* makes one band per lot; *Levels 1 and 2* (up to *1 to 5*) nests the sub-lots inside their lot, each level inside the previous one; a lot with no sub-lot keeps a tight frame. Columns still follow dependency order, and clicking a frame's name opens the parent task's card. Your browser remembers the setting. If you edit the project, **drag a task into another frame** to move it under that parent task, as with **Move…** in the card: the target frame lights up blue (red if the move would exceed the maximum depth). Dropped outside the frames or in a frame that already holds it, the task goes back to its place. The move is recorded in the card's Activity. To move a whole sub-lot, drag its **frame's name** the same way: the whole branch follows (a plain click on the name still opens the card).
- **Fit** shows the whole graph; the mouse wheel zooms, dragging moves the view.
- With a filter, a predecessor or successor outside the filter stays visible, greyed out.
- **PNG image** saves the graph as shown.
- Clicking a node opens the card (in *Focus*, it centres the graph on the task).
- **Draw a link** (if you edit the project): drag from a task to its successor, then choose the type and lag, as in the Gantt. Duplicate links, loops and links between a task and its parent are refused. You can draw several links in a row; **Esc** or clicking the button again stops drawing.
- Clicking an **arrow** opens the card of the following task with its **Dependencies** section expanded: that is where you change the type or lag, or remove the link. For a dotted link, it is the card of the task that holds the link, sometimes the parent task.

## The dashboard

The **Dashboard** view sums up the project's progress, to prepare a report. It is read-only and follows the search and the advanced search: filter on a lot or a tag to get the dashboard of that part of the project.

- It counts tasks **without subtasks** (a parent task is only the sum of its children), excluding occurrences of recurring tasks. With a filter, a task counts if it or one of its parent tasks matches.
- The **counters** give the open, done, late, and blocked or waiting tasks. A task is **late** when it is not done and its due date, or failing that its planned end, has passed.
- **Progress by…** shows one bar per group, split by state, with the share of tasks done (not weighted by duration) and the number of late tasks.
- **Group by** picks the groups: *Tag*, *Parent task (top level)*, *Owner*, *Priority*, or a list-type custom field. Tags and fields also apply to the subtasks of the card that holds them. A task with several tags or owners counts in each. Your browser remembers the setting, for each project.
- **Compare with** picks the starting point of the changes: *7 days ago* (the default, for a weekly review), a **frozen version** of the Gantt, or *Nothing*. The project at that date is rebuilt from the Activity (changes of state, dates and place): each counter shows its change, each bar its change in points, and **Done** the number of tasks done since. Tasks deleted since are no longer counted, and the history does not go back before the Activity existed. For a reliable report, freeze a Gantt version each week before your report and compare with it.
- **Milestones** lists the planned milestones by date, with their planned date in the version (or 7 days ago), their current date and the **slip** in calendar days. The **pushed** part is when a predecessor pushed the milestone, as in the Gantt's Slips tab. Clicking a milestone opens its card.
- **Followed tags** lists the open tasks carrying one of the chosen tags (risks, support requests, decisions…), with their owner, state, due date and last comment. Click the tags at the top of the block to follow them or not; at first, those whose name speaks of risk, support or decision are on. Your browser remembers the choice, for each project.
- **Copy as image**, on each block, and **Copy all as image**, in the top bar, copy the block (or the whole dashboard) to paste into a slide or an email. If the browser refuses the copy, the image is downloaded as a PNG.

## The timeline

The **Timeline** view shows the project as a tree of branches, in one picture for a presentation. It is read-only and follows the search and the advanced search.

- The **centre line** carries every planned milestone, by date. A done milestone is filled.
- Each **lot** is a branch: a task at the level chosen in **Lots** (level 1 by default), with its progress as a percentage. The solid stroke covers the done part, the dashed one the rest. Series of recurring tasks are not lots.
- Branches are not entered, they **come from the links**: a lot starts at the milestone one of its tasks depends on (or a milestone it holds at its start) and joins the milestone it feeds (or a milestone it holds at its end). A thin thread links the milestone to the lot when they are far apart. A link from one lot to another is a thin **connector** between the two branches.
- A lot with no start or end milestone ends with an **empty circle**: it is often a link missing in the Gantt.
- **Dots** shows on each branch the tasks that carry the chosen tag (key deliverables, for example).
- **Compare to** (*Last week* by default, a frozen version, or *Nothing*) puts a dashed red diamond where each milestone was, with the slip in days and the inherited part, as in the dashboard.
- **Zoom**: the **−** and **+** buttons (or Ctrl + wheel, Cmd on Mac) step through the same levels as the Gantt, *Day*, *Week*, *Month*, *Quarter*, *Year*, plus **Whole project** (the default), which fits the timeline to the screen width. When it overflows, drag the background to scroll; **Today** jumps back to today. The zoom is remembered by your browser.
- Clicking a lot, a dot or a milestone opens its card. **Copy as image** copies the timeline to paste it into a slide; if the browser refuses the copy, the image is downloaded as PNG. Settings are remembered by your browser, for each project.

## Workload

The **Workload** view shows, on this project only, how much work each person has per week, compared with what they can give to it. It follows the search and the advanced search. It never moves a date.

- One row per **owner**, plus **No owner** for tasks without one; one column per week (number and Monday), over 12 weeks from the current one. **‹ Earlier** and **Later ›** shift by 4 weeks, **This week** goes back to the start.
- Each cell adds up the person's **work** (in days) that week: each working day of a task, between its start and end (or the single day of its due date), weighs the owner's **assignment**, entered in the card's **Effort** section. With nothing entered, a task **in the plan** counts 100 % for each of its owners. A two-week task where Alice is at 50 % weighs 2.5 days a week for her.
- The colour compares with the person's **capacity**: blue up to 80 %, yellow from 80 to 100 %, red beyond. Capacity is the week's working days × the percentage in the **Capacity** column (100 % by default). A project admin clicks that percentage to change it, for example 50 % for someone half-time on the project.
- **+n** counts **actions out of the plan with no assignment**: they keep the person busy but weigh nothing until they get a % or days. An older card that only had an effort in days sees it split evenly between its owners.
- Only tasks **without subtasks** count (a parent task's effort is ignored), not done, and not milestones. For a recurring series, its occurrences count.
- **Overdue** gathers tasks whose end has passed without being done; **Unscheduled**, those with no date at all (without dates, a % gives no days).
- Clicking a cell lists its tasks with each one's assignment and work; clicking a task opens its card.
- The view sees neither other projects nor leave. To block leave, create a "Leave" task in the plan given to the person, over the days off.

## Recurring tasks

A card's **Recurrence** field creates a series: each occurrence becomes a **dated subtask** ("Title 1", "Title 2"…).

- Pattern: **daily** (every N working days), **weekly** (every N weeks, on the ticked days) or **monthly** (every N months).
- **Starting on**: date of the first occurrence; **Duration of each occurrence** in days.
- An end is required: **after N occurrences** or **by** a given date; 100 occurrences at most.
- Editing the series regenerates the occurrences not started yet; those started or done are kept.
- Google Tasks only gets the occurrences of the next 7 days.
- A task on the sixth and last level cannot carry a recurrence (its occurrences would be a seventh level).

## Task templates

A template is a card, or a branch of tasks, reusable in the same project: a decision, a risk, a go-live checklist…

- **Creating a template**: open a card, click **⋯** at the top right of its details, then **Save as template…**, and choose **+ New template**: the card and all its subtasks become a template. For a template with no card in the project, fill in **+ New card** and tick **Save only as a template** at the bottom.
- **Using a template**: in **+ New card**, click **⋯ › Start from a template…** at the top right and search for it by name. The form is pre-filled (title, tags, owners, custom fields, description) and you can adjust everything before **Create**. The template's subtasks are created with the card, under the chosen parent card. The chosen template is shown at the top of the form, where **No template** cancels the choice.
- **Applying a template to an existing card**: **⋯ › Apply a template…** adds the template's subtasks under the open card, dated from its start (or due date), otherwise from today. The card itself does not change.
- A template also keeps its **shown fields**: remove with **×** those that are not needed (for example, for a decision, keep only Type, Decision status and Decided by). Cards created from it only show those, and **Show a field…** brings one back if needed.
- The copy is reset to "To do" and keeps neither the recurrence nor the Google Tasks link. If the template has dates, they are shifted in working days to start on the **start** (or **due date**) you entered, otherwise today.
- **Editing a template**: in the template list (**⋯ › Project templates…**), **Edit** opens the Templates space on that template: the Kanban, the Gantt and the graph show the project's templates, under an amber banner. You work there as in the project: open a card, add or move subtasks over several levels, set dates and dependencies, delete a branch; **+ New template** creates an empty template to fill in. These tasks stay out of the project and of Google Tasks, notify nobody by e-mail and cannot be recurring; versions are not offered there. **Back to the project**, in the banner, leaves it.
- **Replacing a template**, the ClickUp way: adjust a card in the project, then **⋯ › Save as template…** and click the template to replace. It keeps its name and place; its content becomes the card's. The **×** on a row removes a template. Cards already created from a template never change.

## Importing meeting notes

**Import › From meeting notes…** creates the actions and decisions of a meeting in one go. Paste on the left the "Next steps" block of Gemini meeting notes, or any list in the same format, one line per item:

- `[First Last] Title: description #tag due:15/11/2026 P1` for an action;
- `Decision: Title: description #tag` for a decision;
- `Risk: [Owner] Title: description #tag` for a risk.

What the preview does:

- **[Owner]** is matched against the users, the owners already seen in the project, then the directory. An owner not found stays as text, with no e-mail; an owner without access to the project is flagged. `[The group]` or `[ ]` gives a card with no owner.
- A **decision** gets the **DECISION** tag and a **risk** the **RISK** tag (created in the project if missing; an existing "Décision" or "Risque" tag is reused), so the dashboard can follow them. Each also starts from the **project template whose name contains "Decision" or "Risk"** (in French too), if there is one.
- If at least one line follows this format, other lines are ignored, except those that look like a decision ("agreed", "validé"…): they are offered **unchecked**. With no line in this format, each line becomes an action.
- A line whose title looks like an open card of the project comes **unchecked**, to avoid importing twice.
- In the preview, check what you keep, fix a title or remove an owner. A tag unknown to the project is ignored.
- The **Source** (for example "Network committee 03/11/2026") and the link to the notes become the **Origin** of each card, and a line is added to its Activity. **Create under** picks the parent card.
- Owners get the usual e-mail, and the card goes to their "MyAssistant" Google list if they use the app.

To spot decisions and risks better, a Gemini "Action extractor" skill can produce this format from any meeting notes, e-mail or chat thread.

## Importing a plan file

**Import › From a plan file…** brings in a whole project from another tool in one go, for example **Celoxis**: in Celoxis, project menu › More › Export, XML format. Any plan exported in this same standard XML format works too.

- Choose the .xml file: the preview shows the number of tasks, milestones and links, the plan's dates, the assigned people and the first rows of the tree. Nothing is written before **Import**.
- **Imported**: the tree (summary tasks become parent cards), task dates, milestones, links with their type (finish → start, start → start, finish → finish, start → finish) and their lag in days, progress (100 % = done), notes (into the description) and assigned people, matched with users, the project's owners, then the directory. An assignment below 100 % goes into the workload.
- **Not imported**: calendars (working days are the project's), custom fields, inactive tasks and lags given in %. Beyond 6 levels, tasks are attached to the last allowed level. The preview says so.
- Every dated task arrives in the planning. **Create under** picks the parent card; the simplest is an empty project, created by an admin.
- **Freeze a version after the import** (checked by default) keeps the plan as it arrived: the Gantt will then show what has slipped since.
- Nobody gets an e-mail. Importing the same file again creates duplicates.

## Exporting to Zoho Projects

In the project menu (click its name at the top left), **⇪ Export for Zoho Projects…** opens a window that prepares CSV files for Zoho Projects' import (Tasks › Import, CSV format).

### Choosing the tasks

- **The whole project**, or **milestones and tasks with a tag** (for example a "Zoho" tag set on the deliverables other projects care about). In that case their parent tasks are added to keep the structure.
- **Levels at most** (4 by default): beyond that, a task moves up under its ancestor on the last level kept, to fit your Zoho portal's limit.
- The choice is remembered for the project in this browser.

The file holds:

- one row per task, parents before their children: the **Parent Task ID** column rebuilds the tree;
- **Predecessor** carries the dependencies between exported tasks in Zoho's format (`T3 FS + 2d`), with the four link types and the lag;
- start and end dates for a task on the schedule, otherwise the due date as end date (dates as `yyyy-mm-dd`, to pick in the import wizard);
- owners by e-mail, status, priority (P0 and P1 become High), progress, tags, and one column per custom field;
- a **milestone** becomes a one-day task tagged "Milestone": Zoho milestones are separate objects;
- the card's links and source, at the end of the description;
- the **MyAssistant ID** column: import it into a Zoho custom field to find each task again.

Importing the file again into Zoho creates new tasks instead of updating the old ones: the export is for the first load.

### Carrying over slips

**Dates to carry over to Zoho** downloads, for the same tasks, those whose start or end moved since a frozen version of the schedule (Gantt › Versions), and those added since, with old and new date and the end slip in days, biggest first. Freeze a version after each Zoho update: the next list will only hold what moved since. Find each task in Zoho by its MyAssistant ID.

Not carried over: the Activity, watchers, recurrence and the Google Tasks link. Set the Zoho project's working days before importing: Zoho recomputes the dates of linked tasks with its own calendar.

## Google Tasks

Everyone syncs **their own** Google Tasks lists with the projects where they are an editor or admin. Someone who is only a reader of their projects has neither **Import › From Google Tasks**, nor "To sort", nor the automatic sync: they could not write anything to a project. If they lose their last editor rights, their automatic sync turns itself off.

### Syncing

- **Import › From Google Tasks**, in the header, runs a sync, then shows what arrived.
- In your avatar menu, **Automatic Google Tasks sync** runs it again every 30 minutes, Monday to Friday from 7 am to 8 pm, even with the browser closed. The manual import works at any time.

### What is synced

- **A Google list named after a project** (its name or its code, ignoring case and accents) is filed into that project: each open task in it becomes a card. A list that matches several projects is ignored.
- **Your open cards with no subtask** are sent to a single Google list, **"MyAssistant"**, with the project code before the title (`[MIGR] Follow up with François`). The application stays master of the title and the due date.
- **Done / not done** syncs both ways: the side changed last wins.
- A card that came from a Gmail e-mail keeps the link to that e-mail (**Origin**).
- A card deleted in the application is never imported again.

### 📥 To sort

The open tasks of your other Google lists wait in **To sort** (the counter shows in the header). For each one:

- **File**: choose a project and, if you like, a lot; the task becomes a card linked to Google Tasks.
- **Attach…**: links the Google task to a card that already exists. The application keeps its title and due date; the Google task's notes become a comment.
- **Ignore**: stop offering it (it stays in Google Tasks).

After a sync, the **Imported into a project** section lists the tasks filed automatically. **Ignore** takes them out of the project without touching them in Google; they then move to "To sort" to be filed elsewhere.

## Administration

The **⚙ Admin** button shows for an application administrator or the admin of at least one project. The left-hand menu lists your projects, then the application settings.

### Roles

| Role | Can… |
|---|---|
| Application administrator | Manage everything: create and rename projects, register users, update the workbooks. Sees all projects. |
| Project admin | Manage the project's members, tags, custom fields and working days, and edit its cards. |
| Editor | Create and edit the project's cards, file their Google Tasks into it. |
| Reader | View the project without changing anything. On a project open to the whole domain, anyone in the domain is a reader, even unregistered. |

The real rights are **Drive shares**: each project is a Google Sheets workbook, shared for editing with its admins and editors, and read-only with its readers.

### Projects

- **Create project** (application administrator): a name and, if you like, a short code (for example `MIGR`); left empty, the code is numbered automatically `PRJ-00001`, `PRJ-00002`… The code never changes afterwards: it appears in links, before titles in Google Tasks and in the workbook's name. The project workbook is created in the default projects folder (see **Settings**), shown under the form; **Change folder for this project** lets you paste the link to another Drive folder for this project only. Existing projects do not move: you can move them yourself in Drive, their links and sharing stay valid (in a shared drive, only managers can move a file).
- **Name and colour** (application administrator): rename the project or change its colour. The code does not change: it appears in links already sent, before task titles in Google Tasks and in the workbook's name, which therefore stays the same.
- **Description**: goal, scope, key milestones, stakeholders, acronyms. The text opens the **README** tab, the first one of the workbook, followed by a description of each tab and column, and of the project's custom fields and tags. The app rewrites this tab on every change: do not edit it by hand. To have Gemini analyse the project, give it the workbook with @: it reads this tab first. The tab is in the app language of whoever saves the description. Every member sees it, viewers included.
- **Members**: register an active user with their role. The role is also applied to the workbook's Drive share; removing a member removes the share. Google no longer sends its sharing e-mail: tick **Send an invitation** for the new member to receive, from you, an e-mail with the project, their role and the direct link to the app (in French and English). The first time, it also lists the three first-opening steps (including Google's authorization screen) and their first steps; once they have opened the app, later invitations are short. They can reply to the e-mail directly: the reply reaches you. Unticked, no e-mail is sent; a role change sends none. If your account has not yet allowed sending e-mails, the member is not registered: a banner offers **Allow sending e-mails**; accept Google's screen, then click **Add** again.
- **Tags**: the tags offered on cards, with their colour. A removed tag stays on the cards that already have it.
- **Custom fields**: text, number, date, list or checkbox. Choose whether they show **on the card** and in which order. The type no longer changes once the field is created; a removed field keeps its values in the workbook but is no longer shown.
- **Working days**: the days of the week that count in durations and lags. Dates already set do not move; the change applies at the next planning change.
- **Read access for the whole domain** (application administrator): anyone in the domain can view the project read-only without being registered, for example in a Gantt embedded in a Google Site. The project workbook and the central workbook switch to "Anyone in the domain with the link", read-only: nobody gets an e-mail, but whoever has the link can also open the raw workbook. A deactivated user stays excluded. Unticking sets the share back to "Restricted".
- **Open the workbook** and **Open the board** lead to the project's Google Sheet and Kanban.

### Application

- **Users**: the people who can use the application, with their role (Administrator or Member) and their state (active or not). A member only sees the projects they are registered in. Adding a user shares the central workbook with them read-only (editable for an administrator); if someone still gets the message "You don't have access to the central workbook" (added by hand in the workbook, share removed in Drive), **Repair access** puts back the missing shares, on the central workbook and on project workbooks, without removing anything or sending any e-mail.
- **Workbook model**: after an application update, **Check workbooks** lists those that are behind and **Update all** adds the missing columns and tabs. Nothing is ever deleted. A workbook is also updated when it is opened.
- **Backups**: tick **Back up every night** to get a copy of the central workbook and of every project workbook around 2 a.m., in a dated folder. Choose how many to keep (14 by default): the oldest go to the Drive trash, recoverable for 30 days; an incomplete backup never pushes out the good ones. The backup runs with the account of the admin who turned it on (an application admin is an editor of every workbook); if it fails, Google e-mails them. **Back up now** makes one right away, for instance before a big change.
  - **Folder** (set in **Settings**): by default "MyAssistant_Sauvegardes", created next to the central workbook. Pasting the link of a folder outside the workbooks' shared drive is safer: a backup stored in the same place disappears with it. The folder can be moved in Drive, the application finds it again. It holds every project's data: share it with admins only.
  - **Restore a project**: pick the backup, then the project. Its tasks, tags, activity, versions, fields and settings go back to what they were, in the same workbook: links already sent, sharing and members do not change. Everything done in this project since then is replaced; the current state is first copied into the backup folder. Google Tasks linked to cards created after the backup may come back in "To sort". The central workbook is restored by hand, from its copy in the dated folder.
- **Settings**: the **folder for new projects**, where every new project workbook is created by default (paste the link to a Drive folder, for example "MyAssistant_Projects", then **Change folder**; empty: the central workbook's folder). If that folder no longer opens, projects are created next to the central workbook and the administration says so. The **backup folder** is set in the same place (see **Backups**).

### First installation

On the very first launch, the person who deployed the application chooses the **central workbook** (list of users and project registry): create a new one, or reuse an existing Google Sheet, for example in the shared Drive. They become the application administrator. Others get access once added as users; nothing is shared before.

## Tips and troubleshooting

- **I see no project**: ask an administrator to register you as a member of a project.
- **A change does not show**: wait for the "Saving…" badge to finish, then reload the page.
- **After an application update**, if the screen looks old: wait one or two minutes, then reload with **Ctrl+F5**. The build number (commit and date) shows at the bottom of your avatar menu and next to the admin page title: compare it with the latest commit of the main branch to know whether the right version is deployed.
- **What changed**: the "What's new" entry in your avatar menu lists recent changes, day by day. A blue dot on the avatar signals new ones since your last visit; the lines concerned are highlighted.
- **The Gantt or the graph does not show**: these views load a library from the Internet; an ad blocker or the network may prevent it.
- **The data lives in Google Sheets**: each project has its workbook (tabs Tasks, Members, Tags, Activity, Versions, Fields). Avoid editing it by hand while the application is working.
- Display preferences (view, sort, subtasks, zoom, colour, levels) are specific to each browser.
