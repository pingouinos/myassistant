What changed in the app, newest first, with each change's number in parentheses. Highlighted lines arrived since your last visit.

## 3 December 2026

- **Avatar menu**: the version shown is now a readable number, **Version 338 · date**, the one of the latest change; the exact build code still shows on hover. (#338)
- **Import**: new **From a plan file…** entry to bring in a Celoxis project (.xml file exported from Celoxis): tree, dates, milestones, links, progress, notes and assigned people, with a preview before creating and a frozen version right after. (#336)

## 20 November 2026

- **Search**: in the **Filters** window, the **Narrow / Locate** toggle lines up with the conditions, set apart by a divider; its explanation shows on hover. (#334)
- **Search**: the **Narrow / Locate** button moves into the **Filters** window, to free up the header. (#333)
- **Search**: new **Narrow / Locate** toggle button right of Filters, in every view. In Locate, every task stays, the matches are highlighted and the view centres on them; Enter goes to the next. The Dashboard and the Workload always narrow. The "In the Gantt" choice in the advanced search is gone. (#332)
- **Gantt**: the search can now **locate** instead of narrowing the view: in the advanced search, choose "In the Gantt: Locate". Every task stays, the matches are highlighted and the Gantt centres on the first one; Enter goes to the next. (#331)

## 18 November 2026

- **Settings**: the backup folder is now set in Administration › Settings, next to the folder for new projects. (#330)

## 17 November 2026

- **Graph**: new **⏱ Simulate a delay** button: click a task, enter a delay in days, and the graph shows everything that slips (in orange, with the number of days), the new project end and the milestones affected. Nothing is saved. (#329)
- **Graph**: Focus is no longer a separate layout but a **◎ Focus** button in the graph toolbar; the « Layout » menu is gone. (#328)
- **Graph**: the « Free » layout gives way to **Focus**: click a task to see only it, its predecessors and its successors, to the depth you choose; click another task to follow the chain, « ← Back » or Esc to go back. (#327)
- **Performance**: the app opens faster (the project's board is requested together with the project list, and each call makes about half as many Google Sheets reads), and saving a card is faster too. (#326)
- **Graph**: a project with a dependency loop (for example a link to a parent task that holds its own predecessor) no longer freezes the page; the loop is ignored when computing the critical path. (#325)
- **Timeline**: the Gantt zoom comes to the timeline, with the − and + buttons, Ctrl + wheel and the Day to Year levels; « Whole project » (the default) fits it to the screen. Drag the background to scroll, « Today » jumps back. (#324)

## 16 November 2026

- **Dependencies**: a link to a deleted task no longer shows in the card ("task not found"); it comes back if the task is restored from the trash. (#323)

## 13 November 2026

- **Graph**: "Group" now goes down to level 5 (*Levels 1 to 5*), each sub-lot inside its lot's frame; a lot with no sub-lot keeps a tight frame. (#322)
- **Effort**: a new card section ("Add effort") with each owner's assignment in % and their work in days; change one, the other follows. The **Workload** view uses it: with nothing entered, a task in the plan counts 100 % for each owner, an action out of the plan does not count. The card's "Effort" field goes away, its values are carried over. (#320)
- **Workload**: a new tab showing, week by week, each person's load on the project against their capacity (red above 100 %). Enter the **Effort** in days on a task's card; a project admin sets each person's capacity in % (for example 50 % for someone half-time on the project). Tasks without effort are counted apart. (#319)
- **Automatic project code**: in New project, leave the code empty and the project is numbered PRJ-00001, PRJ-00002…; typing your own code still works. (#318)
- **Projects folder**: now set in Administration › Settings; on "New project", **Change folder for this project** stores one project elsewhere without changing the default folder. (#317)
- **Projects folder**: in Administration › New project, the admin chooses the Drive folder where new projects are created (by default, the central workbook's folder). (#316)
- **Undo**: Ctrl+Z, the ↶ Undo button in the header or the link in the confirmation message take back your last 20 actions in the project (saved card, column change, drag in the Gantt or the graph, List bulk action, deletion). If someone changed the card in the meantime, nothing is overwritten and the app tells you who. (#315)

## 10 November 2026

- **First launch**: if a Drive or Sheets box was unticked on Google's authorization screen, the app says so (instead of blaming sharing) and offers **Allow access** to ask for it again. (#313)
- **Presence**: avatars at the top right show who else has the project open and where (view or card); a bar offers to **Refresh** when someone else changed the project, and the card tells you when another person has it open too. (#312)

## 9 November 2026

- **Graph**: drag a frame's name into another frame to move that parent task there with its whole branch; a plain click on the name still opens its card. (#311)
- **Graph**: with "Group" on, drag a task into another parent task's frame to move it there, as with "Move…" in the card. (#310)
- **Graph**: a task whose title contains "&" no longer makes part of the graph's boxes disappear. (#309)
- **List view**: the Owners menu of the multiple selection no longer cuts long names or the “Remove” button. (#307)
- **Week numbers**: a card's date calendar shows the week number left of each Monday, like Google Calendar. (#306)

## 6 November 2026

- **Timeline**: a new tab shows the project as a tree of branches. Milestones sit on a centre line, and each lot is a branch that starts at the milestone it depends on and joins the one it feeds, from the Gantt links. It shows each lot's progress, the milestones that slipped since last week or a frozen version, and the tasks of a chosen tag. « Copy as image » pastes it into a slide. (#303)

## 5 November 2026

- **Duplicate a card**: in a card's "⋯" menu, **Duplicate** creates a copy right after it (with or without its subtasks) and opens it for renaming. It keeps dates, owners, tags, fields and dependencies on other tasks, but starts again as "To do", with no comments or Google Tasks link; a recurring task recreates its occurrences. In the List view, **Duplicate** copies all ticked cards. (#302)

## 4 November 2026

- **More targeted export for Zoho Projects**: the export window can send only milestones and tasks carrying a tag (with their parents), and cap the number of levels (4 by default). "Dates to carry over to Zoho" lists the tasks whose dates moved since a frozen version of the schedule, with old and new date, to update Zoho by hand. (#301)
- **Export for Zoho Projects**: in the project menu (click its name), a CSV file holds every task with its tree, dependencies (link types and lag), dates, owners, status, tags and custom fields, ready for Zoho Projects' import. Milestones become tasks tagged "Milestone", and a "MyAssistant ID" column lets you find the tasks again later. (#298)
- **Clearer access message**: when the central workbook won't open, the app says whether a share is missing or Google refused an authorization, with the signed-in account and Google's message, so the cause shows up the first time. Likewise, "no project" shows the signed-in account and the project workbooks Google refuses to open, and is no longer cached for five minutes. (#297)
- **Watchers**: the field's hint text is shortened instead of running under the “Follow” button. (#296)

## 3 November 2026

- **Watchers**: add the people to tell to a card (or **Follow** it). When the card moves to Done, from the card, the Kanban, the List or Google Tasks, they get an e-mail with its last comment, a single one per person when several cards are closed at once. Nothing is sent for other changes. (#295)
- **List view**: a new tab shows every task in a table, as a tree or sorted by column. Tick several tasks (Shift for a range): a bar at the bottom changes their status, priority or due date at once, adds or removes an owner or a tag, or deletes them (with “Undo”). Also fixes the card dates, shown as 14/10/2026 instead of “Oct 14”. (#294)
- **Import: decisions and risks followed**: an imported decision gets the "DECISION" tag, and a new `Risk: [Owner] Title: description` line creates a risk with the "RISK" tag (tags created if missing, "Risk" template used if there is one): both show in the dashboard's followed-tags block. (#293)
- **Import**: the header's Google Tasks button becomes **Import ▾**. **From Google Tasks** runs the same sync as before. **From meeting notes…** creates a meeting's cards in one go: paste the "Next steps" of Gemini meeting notes (`[Owner] Title: description`, `Decision: …`), check the preview (owners recognised, decisions from your Décision template, duplicates unchecked), enter the source, then create. Each card keeps the source and the link to the notes in its Origin. (#292)
- **Trash**: right after a deletion, “Undo” brings the card back. The **Project trash**, in your avatar menu, lists deleted cards with who and when, and **Restore** puts them back in place with their subtasks. (#291)
- **More visible search**: the search bar is wider, sits in the middle of the header and says it searches the open project. The advanced search button, just to its right, is now labelled “Filters” and no longer squeezed against the other buttons. (#290)
- **Wider Kanban**: on a large screen, the columns widen to fill the whole width. (#289)
- **Switch project**: click the project name to open your project list, with a search by name or code, your recent projects first, your role on each and a “Manage projects” link. (#288)
- **Dashboard: followed tags and copy as image**: a block lists the open tasks carrying the tags you follow (risks, support requests…), with their last comment. Each block, or the whole dashboard, can be copied as an image for your slides; if the browser refuses the copy, the image is downloaded. (#287)
- **Dashboard: Compare with and milestones**: pick “7 days ago” or a frozen Gantt version. Each counter shows its change, each bar its change in points, and “Done” what was finished since. A new **Milestones** block gives each milestone's planned date, current date and slip, including the pushed part. (#286)
- **View tabs**: Kanban, Gantt, Graph and Dashboard move to a tab bar below the header, which fits on one line again. The Kanban's subtask display and sort sit to the right of these tabs. (#285)
- **Dashboard**: a new view, next to the Kanban, the Gantt and the graph, sums up the project's progress to prepare a report. It shows the open, done, late and blocked tasks, then one progress bar per group. **Group by** picks the groups (tag, parent task, owner, priority or custom field). The view follows the search. (#284)
- **Attach an existing task as a subtask**: in a card, the subtask field also offers the project's existing tasks; picking one moves it under this card, with its subtasks. Enter still creates a new subtask. (#283)

## 2 November 2026

- **Dependencies on any card**: the **Add dependencies** action also shows on a card not on the schedule (a subtask created from the Kanban, say); it puts the card on the schedule, since dependencies only apply in the Gantt. (#282)
- **Project description for Gemini**: in Administration, a project admin writes its **Description** (goal, scope, milestones, stakeholders, acronyms). It opens a new **README** tab, the first of the workbook, which also explains each tab and column, and the project's custom fields and tags. Give the workbook to Gemini with @: it reads this tab to understand the project. (#278)
- **Clearer invitation e-mail**: the first time, it walks the new member through three numbered steps (open and bookmark, accept Google's screen, reload if the page stays blank), then their first steps for their role; they can reply to the e-mail if something goes wrong. Someone who already uses the app gets a short version. (#277)
- **Central workbook access fixed**: adding someone to a project also shares the central workbook with them if they lacked it, and a **Repair access** button (Administration › Users) puts back every missing share, for people who saw "no access to the central workbook". (#276)

## 1 November 2026

- **Faster Administration**: the user list loads together with the page instead of waiting, and comes from the two-minute cache instead of re-reading the central workbook. (#275)

## 30 October 2026

- **Automatic backup**: in Administration, **Backups** page, an application admin turns on a nightly copy of the central workbook and every project workbook, keeps the last N, can make one right away and pick the folder. **Restore** puts a project back as it was in a backup, without changing its links or members; the previous state is kept as a copy. (#274)
- **Slips**: when the Gantt is compared to a frozen version, the **Slips** tab of the Compare section lists the tasks finishing later, the ones late on their own first. It separates own delay from knock-on delay (pushed by a predecessor, named), and adds from the Activity the due-date postponements, the days "Blocked" or "Waiting" and the last comment. (#273)
- **Share the Gantt**: the **🔗 Share** button in the Gantt toolbar copies a link that reopens the project on this Gantt, with your search, advanced search, zoom, levels, colour, critical path and grid. A checkbox gives the version to embed in a Google Site. The recipient must already have access to the project. (#272)
- **Clearer card**: the card's properties fit in two columns, each with an icon. "In the plan", "Milestone" and "🔒" are chips. Empty sections (fields, subtasks, dependencies, recurrence, links) stay folded: an **Add…** action under the description opens them. The parent card is changed with **Move…**, at the top of the card. (#270)
- **Graph grouped by parent task**: the **Group** setting of the Graph view (Ranks layout) puts each lot's tasks in a frame with its name, tinted with its colour; "Levels 1 and 2" nests the sub-lots inside their lot. Columns still follow dependency order, and clicking a frame's name opens the parent task's card. (#269)
- **Dates in one click**: the card now has a single **Dates, Start → Due date** row that opens a calendar: click the start then the due date, or use a shortcut (Tomorrow, Next week, End of month…). Non-working days are greyed out and the duration shows in working days. The right-hand panel also separates **Comments** from the automatic **Activity**, with an **All** tab. (#268)
- **Advanced search**: the AND/OR selector is no longer cut off. (#267)
- **Help in the avatar menu**: the « ? » button leaves the toolbar; the guide opens from the **Help** entry of your avatar menu, or with the **?** key. The menu shows your name and a small icon before each entry. (#266)
- **Rename a project**: an application administrator changes a project's name and colour in Administration, "Name and colour" section. The project code stays the same. (#265)
- **What's new in English**: this page shows in the language chosen in your avatar menu, French or English. (#264)
- **Simpler new card**: you start from a template only through the **⋯** menu; the "Template" banner only appears once a template is chosen, with "No template" to remove it. (#262)
- **⋯ menu on a new card**: it offers "Start from a template…" and "Project templates…". (#261)

## 29 October 2026

- **Templates in the card's ⋯ menu**: the "Templates" button leaves the toolbar. A card's **⋯** menu saves it as a new template or replaces an existing one, applies a template's subtasks under it, and opens the template list, with a search; "Edit" opens the template there. "Choose a template…" replaces the drop-down list on new cards. (#260)
- **Edit task templates**: the toolbar's "Templates" button opens the Kanban and the Gantt on the project's templates. You add subtasks over several levels and set dates and links there, just as in the project; "+ New template" creates an empty template to fill in. (#259)
- **Help in English**: the user guide (the "?" button) shows in the language chosen in your avatar menu, French or English. (#258)
- **Versions and history panel**: the "Versions" button opens a panel next to the Gantt with the version graph. A click opens a version, "Compare" (or a right-click) compares a Base in blue with a Target in red, with the list of differences, and "Show changes" sums up each version. (#256)
- **View and compare planning versions**: "Show" opens a frozen version in the Gantt, read-only, and the bottom of the Versions window compares any two versions (or a version and the current planning). Links between tasks are now frozen too. (#255)

## 28 October 2026

- **Simpler first opening**: the invitation e-mail warns that Google will ask for permissions and explains why; right after you accept them, the app retries on its own instead of making you reload the page. (#254)
- **Help: share the Gantt with a link**: every link parameter (project, view, levels, zoom, card, embedding), embedding in a Google Site with a full-screen button, and who can see the planning. (#253)
- **Allow sending e-mails**: if your account hasn't yet allowed the app to send e-mails (invitation, assigned card), a banner offers to do it in one click instead of a Google error. (#252)
- **What's new**: this page, opened from your avatar menu. A blue dot flags what arrived since your last visit. (#251)
- **Formatted e-mails**: the invitation and the "card assigned to you" message have a proper layout (project colour, due date, button to the app); the invitation names who invites you. (#250)
- **Card assigned to someone**: when you pick a new owner from the directory, they get an e-mail (which card, in which project, by when) with a link that opens the card directly. (#249)
- **Build number** shown at the bottom of your avatar menu and next to the administration title, to check the right version is deployed. (#248)
- **Sharing without Google's e-mail**: adding a member no longer triggers Google's sharing message; the administrator can send an invitation with the direct link to the app instead. (#247)
- **Project readable by the whole domain**: an administrator can make a project viewable by everyone, for instance for a Gantt embedded in a Google Site. (#246)
- **Embedded Gantt**: `&niveaux=` and `&zoom=` in the link set the expanded levels and the zoom on opening. (#245)
- **Embedding in Google Sites**: `?vue=gantt&embed=1` shows the Gantt alone, read-only, with a link to the full app. (#244)
- **Lighter Google Tasks sync**: automatic every 30 minutes, on weekdays from 7 am to 8 pm; two projects no longer wait for each other while saving. (#243)
- **Fix**: the board stayed stuck on "Loading…" after the previous version. (#241)

## 27 October 2026

- **Fields shown per card**: a × removes a custom field from a card, "Show a field…" puts it back; a template keeps its list and passes it on to the cards created from it. (#240)
- **Template in the new card form**: the "Template" list prefills the card, and "Save only as a template" creates a template without a card. (#239)
- **Six levels** of subtasks instead of four. (#238)
- **Graph**: "Draw a link" connects two tasks with the mouse; clicking an arrow opens the card that holds the link. (#237)
- **Custom fields in the card**: a collapsible section, a count of filled fields, "Hide empty ones". (#236)
- **Dependencies in the card**: one section with predecessors and successors, each editable (✎) or removable (🗑). (#233, #235)
- **Links inherited from a parent task** shown in the card, with a link to the parent card to remove them. (#234)
- **Graph**: on hover, a link tells which parent task it comes from. (#232)
- **Google Tasks** hidden for people who edit no project (button, automatic sync and "To sort"). (#231)
- **Help**: a user guide behind the "?" button. (#230)

## 26 October 2026

- **Graph view** of dependencies, next to the Kanban and the Gantt: critical path in red, ranked or free layout, filters applied as in the Gantt. (#226, #227, #229)
- **Task templates**: save a card and its subtasks as a template, then create copies of it with shifted dates. (#225)
- **Custom fields** per project (text, number, date, list, checkbox), defined in the administration and usable in the advanced search. (#223)
- **Gantt**: a button to hide the left-hand columns. (#222)
- **Fix**: Ctrl + mouse wheel zooms the Gantt straight away. (#221)
- **"To sort"** scrolls and shows titles in full. (#220)
- **"To sort"**: "Attach…" links a Google task to an existing project task; "Ignore" on an imported task sends it back to "To sort". (#219)
