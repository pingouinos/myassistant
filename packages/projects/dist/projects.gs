/**
 * ⚠️ CODE GÉNÉRÉ — NE PAS MODIFIER DANS L'ÉDITEUR APPS SCRIPT
 * Build   : 23fbb7e — 2026-11-03T20:08:33.452Z
 */
var BUILD_INFO = { sha: '23fbb7e', date: '2026-11-03T20:08:33.452Z' };
"use strict";
var App = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  var main_exports = {};
  __export(main_exports, {
    api: () => api,
    doGet: () => doGet,
    onBackupTimer: () => onBackupTimer,
    onGoogleTasksTimer: () => onGoogleTasksTimer
  });

  var ui_default = `<!DOCTYPE html>
<html>
<head>
<base target="_top">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.css"
      onerror="this.onerror=null;this.href='https://unpkg.com/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.css';">
<style>/*__CSS__*/</style>
<style>/*__GANTT_CSS__*/</style>
<style>/*__NETWORK_CSS__*/</style>
<style>/*__DASHBOARD_CSS__*/</style>
<style>/*__HELP_CSS__*/</style>
</head>
<body>
<header>
  <div class="logo-area">
    <h1><svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg><span>MyAssistant</span></h1>
    <select id="projectSelect" class="project-select" data-i18n-title="project.switch" hidden></select>
    <span id="roleBadge" class="role-badge" hidden></span>
  </div>

  <div class="filters-area" id="boardTools" hidden>
    <div class="search-box">
      <span class="search-icon">\u2315</span>
      <input type="text" id="filterSearch" class="search-input" data-i18n-placeholder="filter.searchPlaceholder">
    </div>
    <button type="button" class="btn-filter btn-query" id="btnFilters" data-i18n-title="filter.button">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="M15.2 15.2L21 21"/><path d="M7 8.5h6M7 11.5h4"/>
      </svg><span class="filter-count" id="filterCount"></span>
    </button>

    <button type="button" class="btn-filter" id="btnSyncToolbar" hidden data-i18n-title="gtasks.toolbarTitle"><span class="filter-icon">\u27F3</span><span id="syncToolbarLabel" data-i18n="gtasks.toolbar"></span></button>

    <button class="btn-primary" id="btnNewTask" data-i18n="task.new"></button>
  </div>
  <div class="header-end">
    <button type="button" id="inboxButton" class="inbox-button" data-i18n-title="inbox.tooltip" hidden>\u{1F4E5} <span data-i18n="inbox.title"></span> <span class="inbox-count" id="inboxCount"></span></button>
    <a id="adminLink" class="btn-filter admin-link" href="#" target="_top" data-i18n-title="admin.tooltip" hidden><span class="filter-icon">\u2699</span><span data-i18n="admin.button"></span></a>
    <div class="user-anchor">
      <button type="button" id="userBadge" class="user-badge" hidden></button>
      <div class="user-menu" id="userMenu">
        <div class="user-menu-head">
          <span class="user-badge user-menu-avatar" id="userMenuAvatar" aria-hidden="true"></span>
          <div class="user-menu-who">
            <div class="user-menu-name" id="userMenuName"></div>
            <div class="user-menu-email" id="userMenuEmail"></div>
          </div>
        </div>
        <div class="user-menu-row">
          <span class="user-menu-label"><span class="user-menu-icon" aria-hidden="true">\u{1F310}</span><span data-i18n="menu.language"></span></span>
          <div class="lang-switch" id="lang-switch">
            <button type="button" class="lang-btn" data-lang="fr">FR</button>
            <button type="button" class="lang-btn" data-lang="en">EN</button>
          </div>
        </div>
        <label class="check-row user-menu-check" id="autoSyncRow" hidden><span class="user-menu-icon" aria-hidden="true">\u27F3</span><span data-i18n="gtasks.auto"></span><input type="checkbox" id="inputAutoSync"></label>
        <div class="user-menu-sep"></div>
        <button type="button" class="user-menu-item" id="helpButton" data-i18n-title="help.tooltip"><span class="user-menu-icon" aria-hidden="true">?</span><span data-i18n="help.menu"></span><kbd class="user-menu-kbd">?</kbd></button>
        <button type="button" class="user-menu-item user-menu-releases" id="releasesButton"><span class="user-menu-icon" aria-hidden="true">\u2728</span><span data-i18n="releases.title"></span><span class="releases-dot" aria-hidden="true"></span></button>
        <div class="user-menu-version build-version"></div>
      </div>
    </div>
  </div>
</header>
<nav class="view-tabs" id="viewTabs" hidden>
  <div class="view-toggle" role="tablist">
    <button id="btnKanbanView" class="active" data-view="kanban" role="tab"><svg class="view-tab-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="2" y="2.5" width="3" height="11" rx=".8"/><rect x="6.5" y="2.5" width="3" height="7" rx=".8"/><rect x="11" y="2.5" width="3" height="9" rx=".8"/></svg><span>Kanban</span></button>
    <button id="btnGanttView" data-view="gantt" role="tab"><svg class="view-tab-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 4h6M5 8h7M9 12h5"/></svg><span>Gantt</span></button>
    <button id="btnNetworkView" data-view="network" role="tab" data-i18n-title="view.networkTitle"><svg class="view-tab-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="3.5" cy="8" r="1.8"/><circle cx="12.5" cy="3.5" r="1.8"/><circle cx="12.5" cy="12.5" r="1.8"/><path d="M5.2 7.2l5.6-2.9M5.2 8.8l5.6 2.9"/></svg><span data-i18n="view.network"></span></button>
    <button id="btnDashboardView" data-view="dashboard" role="tab" data-i18n-title="view.dashboardTitle"><svg class="view-tab-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2.5 13.5h11M4.5 11V7.5M8 11V3.5M11.5 11V6"/></svg><span data-i18n="view.dashboard"></span></button>
  </div>
  <div class="view-tabs-tools">
    <select id="subtaskMode" class="sort-select" data-i18n-title="subtasks.title">
      <option value="collapsed" data-i18n="subtasks.collapsed"></option>
      <option value="expanded" data-i18n="subtasks.expanded"></option>
      <option value="separate" data-i18n="subtasks.separate"></option>
    </select>

    <select id="sortSelect" class="sort-select" data-i18n-title="sort.title">
      <option value="priority" data-i18n="sort.priority"></option>
      <option value="due" data-i18n="sort.due"></option>
      <option value="order" data-i18n="sort.order"></option>
    </select>
  </div>
</nav>

<div class="query-panel" id="queryPanel" hidden>
  <div class="filter-panel-head">
    <span data-i18n="filter.button"></span>
    <span>
      <button type="button" class="link-btn" id="btnClearFilters" data-i18n="filter.clear"></button>
      <button type="button" class="link-btn" id="btnCloseQuery" data-i18n="query.close"></button>
    </span>
  </div>
  <div id="queryRows"></div>
  <div class="q-foot">
    <button type="button" class="link-btn" id="btnAddCondition" data-i18n="query.add"></button>
    <span class="q-found" id="queryFound"></span>
  </div>
  <div class="q-hint" data-i18n="query.hint"></div>
</div>
<div class="query-picker" id="queryPicker"></div>

<div class="templates-banner" id="templatesBanner" hidden>
  <span data-i18n="templates.banner"></span>
  <button type="button" class="link-btn" id="btnTemplatesBack" data-i18n="templates.back"></button>
</div>

<main>
  <div id="loadingOverlay" class="loading-overlay visible" role="status">
    <div class="spinner"></div>
    <span data-i18n="toast.loading"></span>
  </div>
  <div id="emptyState" class="empty-state" hidden></div>
  <div id="kanbanView" class="kanban-board"></div>
  <div id="ganttView" class="gantt-view" hidden></div>
  <div id="networkView" class="network-view" hidden></div>
  <div id="dashboardView" class="dashboard-view" hidden></div>
</main>

<!-- D\xE9tail d'une carte, \xE0 la ClickUp : champs \xE0 gauche, Activit\xE9 \xE0 droite. -->
<div class="modal-overlay" id="taskModal">
  <div class="modal modal-task">
    <div class="modal-header">
      <div class="task-head">
        <div class="breadcrumb-row"><div class="breadcrumb" id="taskBreadcrumb"></div>
          <button type="button" class="link-btn" id="btnMoveTask" data-i18n="form.move" data-i18n-title="form.moveTitle"></button></div>
        <input type="text" id="inputTitle" class="title-input" maxlength="300" data-i18n-placeholder="placeholder.title">
        <a id="taskSourceLink" class="source-link-row" target="_blank" rel="noopener" hidden></a>
      </div>
      <!-- Menu \xAB \u22EF \xBB de la fiche, \xE0 la ClickUp : mod\xE8les (D-034). -->
      <div class="task-menu-wrap" id="taskMenuWrap" hidden>
        <button type="button" class="modal-close task-menu-btn" id="btnTaskMenu" aria-haspopup="true" aria-expanded="false" data-i18n-title="taskMenu.title">\u22EF</button>
        <div class="task-menu" id="taskMenu" role="menu" hidden>
          <button type="button" role="menuitem" data-task-menu="pick" data-i18n="taskMenu.pick"></button>
          <button type="button" role="menuitem" data-task-menu="save" data-i18n="taskMenu.save"></button>
          <button type="button" role="menuitem" data-task-menu="apply" data-i18n="taskMenu.apply"></button>
          <button type="button" role="menuitem" data-task-menu="manage" data-i18n="taskMenu.manage"></button>
        </div>
      </div>
      <button type="button" class="modal-close" id="btnCloseTask">&times;</button>
    </div>
    <div class="task-body modal-body">
      <div class="task-main">
        <input type="hidden" id="editTaskId" value="">
        <!-- Carte parente : ouverte depuis \xAB D\xE9placer\u2026 \xBB du fil d'Ariane. -->
        <div class="form-group parent-row" id="parentRow" hidden>
          <label for="inputParent" data-i18n="form.parent"></label>
          <select id="inputParent"></select>
        </div>
        <!-- Nouvelle carte : partir d'un mod\xE8le du projet, \xE0 la ClickUp (D-034). -->
        <div class="template-pick" id="templatePickRow" hidden>
          <label for="btnPickTemplate" data-i18n="template.pick"></label>
          <input type="hidden" id="inputTemplate" value="">
          <button type="button" class="btn-secondary template-pick-btn" id="btnPickTemplate"></button>
          <button type="button" class="link-btn" id="btnClearTemplate" data-i18n="template.clear"></button>
        </div>
        <!-- Propri\xE9t\xE9s sur deux colonnes, une ic\xF4ne et un libell\xE9 chacune. -->
        <div class="prop-grid">
          <div class="prop-col">
            <div class="prop">
              <label class="prop-label" for="inputState"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2"/></svg><span data-i18n="form.state"></span></label>
              <div class="prop-value">
                <select id="inputState"></select>
              </div>
            </div>
            <div class="prop" id="datesGroup">
              <label class="prop-label" for="btnDates"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3"/></svg><span data-i18n="form.dates"></span></label>
              <div class="prop-value">
                <button type="button" class="date-range-btn" id="btnDates" aria-haspopup="dialog" aria-expanded="false"></button>
                <input type="hidden" id="inputDue">
                <input type="hidden" id="inputStart">
                <input type="hidden" id="inputEnd">
                <div class="date-pop" id="datePop" role="dialog" hidden>
                  <div class="date-pop-shortcuts" id="dateShortcuts"></div>
                  <div class="date-pop-main">
                    <div class="date-pop-fields">
                      <label class="date-pop-field" id="dpStartField"><span data-i18n="form.start"></span><input type="date" id="dpStart"></label>
                      <label class="date-pop-field" id="dpEndField"><span data-i18n="form.due"></span><input type="date" id="dpEnd"></label>
                    </div>
                    <div class="date-pop-nav">
                      <button type="button" class="dp-nav" id="dpPrev" data-i18n-title="dates.prevMonth">\u2039</button>
                      <span id="dpMonth"></span>
                      <button type="button" class="dp-nav" id="dpNext" data-i18n-title="dates.nextMonth">\u203A</button>
                    </div>
                    <div class="date-pop-grid" id="dpGrid"></div>
                    <div class="date-pop-foot">
                      <label class="dp-duration" id="dpDurationRow" data-i18n-title="form.durationTitle"><span data-i18n="dates.duration"></span>
                        <input type="number" id="inputDuration" min="1" step="1"> <span data-i18n="dates.workdays"></span></label>
                      <span class="dp-days" id="dpDays"></span>
                      <button type="button" class="link-btn" id="btnDpRepeat" data-i18n="dates.repeat"></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="prop">
              <label class="prop-label"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h7M2 8h12M2 12h5"/></svg><span data-i18n="form.planning"></span></label>
              <div class="prop-value">
                <div class="chip-checks">
                  <label class="chip-check" data-i18n-title="form.inPlanning"><input type="checkbox" id="inputInPlanning"> <span data-i18n="task.inPlanning"></span></label>
                  <label class="chip-check"><input type="checkbox" id="inputMilestone"> <span data-i18n="form.milestone"></span></label>
                  <label class="chip-check" data-i18n-title="form.lockedTitle"><input type="checkbox" id="inputLocked"> <span data-i18n="form.lockedShort"></span></label>
                </div>
              </div>
            </div>
            <div class="prop">
              <label class="prop-label"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h6l6 6-6 6-6-6z"/><circle cx="5.5" cy="5.5" r="1"/></svg><span data-i18n="form.tags"></span></label>
              <div class="prop-value">
                <div id="inputTagsPicker" class="chip-picker"></div>
              </div>
            </div>
          </div>
          <div class="prop-col">
            <div class="prop">
              <label class="prop-label"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="3"/><path d="M2.5 14c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/></svg><span data-i18n="form.owner"></span></label>
              <div class="prop-value">
                <div id="inputOwnerPicker" class="chip-picker owner-picker"></div>
              </div>
            </div>
            <div class="prop">
              <label class="prop-label" for="inputPriority"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 14V2M3 2.5h9l-2 3 2 3H3"/></svg><span data-i18n="form.priority"></span></label>
              <div class="prop-value">
                <select id="inputPriority">
                  <option value="P0">P0</option><option value="P1">P1</option><option value="P2" selected>P2</option><option value="P3">P3</option>
                </select>
              </div>
            </div>
            <div class="prop">
              <label class="prop-label"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg><span data-i18n="form.nature"></span></label>
              <div class="prop-value">
                <div id="inputTypePicker" class="chip-picker"></div>
              </div>
            </div>
            <div class="prop" id="planningFields">
              <label class="prop-label" for="inputProgress"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 6 6H8z" fill="currentColor"/></svg><span data-i18n="form.progressShort"></span></label>
              <div class="prop-value">
                <input type="number" id="inputProgress" min="0" max="100" step="5"> <span class="prop-unit">%</span>
              </div>
            </div>
          </div>
        </div>
        <p class="hint" id="rollupHint" hidden></p>
        <p class="hint" id="recurrenceNote" hidden></p>

        <!-- R\xE9currence : affich\xE9e quand la carte se r\xE9p\xE8te, ou depuis \xAB R\xE9p\xE9ter\u2026 \xBB du calendrier. -->
        <div class="card-section" id="recurrenceSection" hidden>
          <div class="form-group" id="recurrenceGroup">
            <label for="inputRecurrence" data-i18n="form.recurrence"></label>
            <select id="inputRecurrence"></select>
          </div>
        <div class="recurrence-box" id="recurrenceBox" hidden>
          <div class="form-row form-row-3">
            <div class="form-group">
              <label for="inputRecurrenceEvery" id="recurrenceEveryLabel"></label>
              <input type="number" id="inputRecurrenceEvery" min="1" step="1" value="1">
            </div>
            <div class="form-group">
              <label for="inputRecurrenceStart" data-i18n="recurrence.start"></label>
              <input type="date" id="inputRecurrenceStart">
            </div>
            <div class="form-group">
              <label for="inputRecurrenceDuration" data-i18n="recurrence.duration"></label>
              <input type="number" id="inputRecurrenceDuration" min="1" step="1" value="1">
            </div>
          </div>
          <div class="weekday-row" id="recurrenceDays"></div>
          <div class="recurrence-end">
            <label class="check-row"><input type="radio" name="recurrenceEnd" value="count" id="recurrenceEndCount"> <span data-i18n="recurrence.endAfter"></span>
              <input type="number" id="inputRecurrenceCount" min="1" max="100" step="1"> <span data-i18n="recurrence.occurrences"></span></label>
            <label class="check-row"><input type="radio" name="recurrenceEnd" value="until" id="recurrenceEndUntil"> <span data-i18n="recurrence.endBy"></span>
              <input type="date" id="inputRecurrenceUntil"></label>
          </div>
          <p class="hint" data-i18n="recurrence.hint"></p>
        </div>
        </div>

        <!-- D\xE9pendances : pr\xE9d\xE9cesseurs et successeurs, comme les onglets de MS Project (D-031). -->
          <details class="deps-box" id="depsBox">
            <summary><span data-i18n="deps.section"></span> <span id="depsTotal"></span></summary>
            <div class="deps-head"><span data-i18n="deps.title"></span> <span id="depsCount"></span>
              <button type="button" class="dep-add-btn" id="btnAddPred" data-i18n-title="deps.addPred">+</button></div>
            <ul id="depsList" class="deps-list"></ul>
            <div class="dep-add-row" id="predAddRow" hidden>
              <select id="inputPredType"></select>
              <input type="search" id="inputDepSearch" list="depsCandidates" autocomplete="off" data-i18n-placeholder="deps.addPlaceholder">
            </div>
            <datalist id="depsCandidates"></datalist>
            <div id="inheritedBox" class="deps-sub" hidden>
              <label data-i18n="deps.inherited"></label>
              <ul id="inheritedList" class="deps-list deps-succ"></ul>
            </div>
            <div class="deps-head"><span data-i18n="deps.successors"></span> <span id="succCount"></span>
              <button type="button" class="dep-add-btn" id="btnAddSucc" data-i18n-title="deps.addSucc">+</button></div>
            <ul id="succList" class="deps-list"></ul>
            <div class="dep-add-row" id="succAddRow" hidden>
              <select id="inputSuccType"></select>
              <input type="search" id="inputSuccSearch" list="succCandidates" autocomplete="off" data-i18n-placeholder="deps.addSuccessor">
            </div>
            <datalist id="succCandidates"></datalist>
            <p class="hint" data-i18n="deps.hint"></p>
          </details>

        <!-- Champs personnalis\xE9s du projet, une ligne par champ comme dans ClickUp (D-034). -->
        <details class="cf-box" id="customFieldsBox" hidden open>
          <summary><span data-i18n="cf.section"></span> <span class="cf-count" id="cfCount"></span>
            <span class="cf-tools">
              <button type="button" class="link-btn" id="btnCfHideEmpty"></button>
              <button type="button" class="dep-add-btn" id="btnCfAdd" data-i18n-title="cf.add">+</button>
            </span></summary>
          <div class="cf-list" id="customFieldsGrid"></div>
          <select id="inputCfShow" class="cf-show" hidden></select>
          <p class="hint" id="cfEmpty" data-i18n="cf.none" hidden></p>
          <div class="cf-add" id="cfAddRow" hidden>
            <input type="text" id="inputCfName" data-i18n-placeholder="cf.namePlaceholder">
            <select id="inputCfType"></select>
            <input type="text" id="inputCfOptions" data-i18n-placeholder="cf.optionsPlaceholder" hidden>
            <button type="button" class="btn-secondary" id="btnCfCreate" data-i18n="cf.create"></button>
          </div>
        </details>

        <div class="form-group">
          <label for="inputDescription" data-i18n="form.description"></label>
          <textarea id="inputDescription" rows="4" data-i18n-placeholder="placeholder.description"></textarea>
        </div>

        <div class="form-group card-section" id="linksBox">
          <label><span data-i18n="form.links"></span> <span id="linksCount"></span></label>
          <div id="linksGrid" class="links-grid"></div>
          <div id="linkAddForm" class="link-add-form" hidden>
            <input type="url" id="inputLinkUrl" data-i18n-placeholder="links.urlPlaceholder">
            <input type="text" id="inputLinkTitle" data-i18n-placeholder="links.titlePlaceholder">
            <button type="button" class="btn-primary" id="btnAddLink" data-i18n="links.addButton"></button>
          </div>
        </div>

        <div class="form-group card-section" id="subtasksBox">
          <label><span data-i18n="form.subtasks"></span> <span id="subtasksCount"></span></label>
          <ul id="subtasksList" class="subtask-list"></ul>
          <input type="text" id="inputNewSubtask" class="subtask-add" list="subtaskCandidates" autocomplete="off" data-i18n-placeholder="subtasks.addPlaceholder">
          <datalist id="subtaskCandidates"></datalist>
        </div>

        <!-- Sections vides repli\xE9es : une action \xAB Ajouter\u2026 \xBB les ouvre. -->
        <div class="add-actions" id="addActions">
          <button type="button" class="add-action" data-add="fields" id="actFields"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2"/><path d="M8 5v6M5 8h6"/></svg><span data-i18n="add.fields"></span></button>
          <button type="button" class="add-action" data-add="subtask" id="actSubtask"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2v8a2 2 0 0 0 2 2h6M9.5 9.5L12 12l-2.5 2.5"/></svg><span data-i18n="add.subtask"></span></button>
          <button type="button" class="add-action" data-add="deps" id="actDeps"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.5" cy="8" r="2"/><circle cx="12.5" cy="8" r="2"/><path d="M5.5 8h5"/></svg><span data-i18n="add.deps"></span></button>
          <button type="button" class="add-action" data-add="repeat" id="actRepeat"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 6A5.5 5.5 0 0 0 3 5M3 2v3h3M3 10a5.5 5.5 0 0 0 10 1M13 14v-3h-3"/></svg><span data-i18n="add.repeat"></span></button>
          <button type="button" class="add-action" data-add="link" id="actLink"><svg class="prop-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.5-1.5a2.5 2.5 0 0 1 3.5 3.5L10.5 8M9 11.5L7.5 13a2.5 2.5 0 0 1-3.5-3.5L5.5 8"/></svg><span data-i18n="add.link"></span></button>
        </div>
      </div>

      <aside class="task-activity">
        <h4 data-i18n="activity.title"></h4>
        <!-- Commentaires et changements automatiques s\xE9par\xE9s, \xAB Tout \xBB pour les deux (retenu par le navigateur). -->
        <div class="activity-tabs" id="activityTabs" role="tablist">
          <button type="button" role="tab" data-feed="comments"><span data-i18n="activity.tabComments"></span> <span class="activity-tab-count"></span></button>
          <button type="button" role="tab" data-feed="changes"><span data-i18n="activity.tabChanges"></span> <span class="activity-tab-count"></span></button>
          <button type="button" role="tab" data-feed="all"><span data-i18n="activity.tabAll"></span></button>
        </div>
        <div class="comment-box">
          <textarea id="inputComment" rows="2" data-i18n-placeholder="activity.placeholder"></textarea>
          <button type="button" class="btn-primary" id="btnAddComment" data-i18n="activity.send"></button>
        </div>
        <ul id="activityList" class="activity-list"></ul>
      </aside>
    </div>
    <div class="modal-footer">
      <label class="check-row template-only" id="templateOnlyRow" data-i18n-title="template.onlyTitle" hidden><input type="checkbox" id="inputTemplateOnly"> <span data-i18n="template.only"></span></label>
      <button type="button" class="btn-secondary" id="btnRemoveTask" data-i18n="action.removeFromProject" data-i18n-title="action.removeFromProjectTitle" hidden></button>
      <button type="button" class="btn-danger" id="btnDeleteTask" data-i18n="action.delete" hidden></button>
      <button type="button" class="btn-secondary" id="btnCancelTask" data-i18n="action.cancel"></button>
      <button type="button" class="btn-primary" id="btnSaveTask" data-i18n="action.save"></button>
    </div>
  </div>
</div>

<!-- \xAB \xC0 trier \xBB : t\xE2ches Google Tasks qu'aucun projet ne conna\xEEt encore. -->
<div class="modal-overlay" id="inboxModal">
  <div class="modal modal-inbox">
    <div class="modal-header">
      <h2 data-i18n="inbox.title"></h2>
      <button type="button" class="modal-close" id="btnCloseInbox">&times;</button>
    </div>
    <div class="modal-body">
      <p class="inbox-summary" id="inboxSummary" hidden></p>
      <div id="importedSection" hidden>
        <h3 class="inbox-heading" data-i18n="inbox.importedTitle"></h3>
        <p class="hint" data-i18n="inbox.importedHint"></p>
        <div id="importedBody" class="inbox-list"></div>
      </div>
      <h3 class="inbox-heading" data-i18n="inbox.title"></h3>
      <p class="hint" data-i18n="inbox.hint"></p>
      <div id="inboxBody" class="inbox-list"></div>
    </div>
  </div>
</div>

<!-- Mod\xE8les du projet : recherche, puis choisir, appliquer, remplacer, modifier ou retirer (D-034). -->
<div class="modal-overlay" id="templateModal">
  <div class="modal modal-templates" role="dialog" aria-labelledby="templateModalTitle">
    <div class="modal-header">
      <h2 id="templateModalTitle"></h2>
      <button type="button" class="modal-close" id="btnCloseTemplates">&times;</button>
    </div>
    <div class="modal-body">
      <input type="text" id="templateSearch" class="tpl-search" data-i18n-placeholder="template.search" autocomplete="off">
      <p class="tpl-hint" id="templateHint"></p>
      <div class="tpl-list" id="templateList"></div>
    </div>
  </div>
</div>

<!-- Guide d'utilisation (ui/help.md, rendu au doGet) : sommaire \xE0 gauche, texte \xE0 droite. -->
<div class="modal-overlay" id="helpModal">
  <div class="modal modal-help" role="dialog" aria-labelledby="helpTitle">
    <div class="modal-header">
      <h2 id="helpTitle" data-i18n="help.title"></h2>
      <div class="help-head-actions">
        <a id="helpNewTab" href="#" target="_blank" rel="noopener" data-i18n="help.newTab"></a>
        <button type="button" class="modal-close" id="btnCloseHelp">&times;</button>
      </div>
    </div>
    <div class="help-layout">
      <nav class="help-toc" id="helpToc">/*__HELP_TOC__*/</nav>
      <article class="help-doc" id="helpDoc">/*__HELP__*/</article>
    </div>
  </div>
</div>

<!-- Notes de version (ui/releases.md, rendu au doGet), ouvertes depuis le menu de l'avatar. -->
<div class="modal-overlay" id="releasesModal">
  <div class="modal modal-help modal-releases" role="dialog" aria-labelledby="releasesTitle">
    <div class="modal-header">
      <h2 id="releasesTitle" data-i18n="releases.title"></h2>
      <button type="button" class="modal-close" id="btnCloseReleases">&times;</button>
    </div>
    <article class="help-doc" id="releasesDoc">/*__RELEASES__*/</article>
  </div>
</div>

<div id="busyIndicator" class="busy-indicator" role="status" aria-live="polite" hidden><span class="spinner spinner-sm"></span><span id="busyLabel"></span></div>
<div id="toast"></div>

<script src="https://cdn.jsdelivr.net/npm/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.js"><\/script>
<script>
  if (typeof window.gantt === 'undefined') {
    document.write('<script src="https://unpkg.com/dhtmlx-gantt@10/codebase/dhtmlxgantt.min.js"><\\/script>');
  }
<\/script>
<!-- Export PNG / PDF du Gantt, 100 % dans le navigateur (voir exportChart dans gantt.js) :
     aucune donn\xE9e du planning n'est envoy\xE9e \xE0 un service tiers. -->
<script src="https://cdn.jsdelivr.net/npm/html2canvas@1/dist/html2canvas.min.js"><\/script>
<script>
  if (typeof window.html2canvas === 'undefined') {
    document.write('<script src="https://unpkg.com/html2canvas@1/dist/html2canvas.min.js"><\\/script>');
  }
<\/script>
<script src="https://cdn.jsdelivr.net/npm/jspdf@2/dist/jspdf.umd.min.js"><\/script>
<script>
  if (typeof window.jspdf === 'undefined') {
    document.write('<script src="https://unpkg.com/jspdf@2/dist/jspdf.umd.min.js"><\\/script>');
  }
<\/script>
<script>/*__BOOT__*/<\/script>
<script>/*__GANTT_JS__*/<\/script>
<script>/*__NETWORK_JS__*/<\/script>
<script>/*__DASHBOARD_JS__*/<\/script>
<script>/*__JS__*/<\/script>
</body>
</html>
`;

  var styles_default = `/* Port\xE9 depuis l'ancien module backlog (retir\xE9, D-037) \u2014 inchang\xE9, juste extrait dans son propre fichier (\xA74.9). */
:root {
  --bg-primary: #f4f6f9;
  --panel-bg: #ffffff;
  --text-main: #1f2937;
  --text-muted: #6b7280;
  --border-color: #d1d5db;
  --primary-color: #2563eb;
  --primary-hover: #1d4ed8;
}

.lang-switch {
  display: inline-flex;
  flex-shrink: 0;
  border: 1px solid var(--border-color);
  border-radius: 999px;
  overflow: hidden;
  height: 34px;
}
.lang-btn {
  background: white;
  border: none;
  color: var(--text-muted);
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0 10px;
  cursor: pointer;
}
.lang-btn.active { background: var(--primary-color); color: #fff; }

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

body {
  background-color: var(--bg-primary);
  color: var(--text-main);
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

header {
  background: var(--panel-bg);
  border-bottom: 1px solid #e5e7eb;
  padding: 10px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.logo-area h1 {
  font-size: 1.15rem;
  font-weight: 700;
  color: #111827;
}

.filters-area {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  flex-grow: 1;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  position: relative;
}

.search-input { height: 34px; width: 150px; }

/* \xC9crans \xE9troits (~14") : header/.filters-area passent d\xE9j\xE0 \xE0 la ligne
   (flex-wrap ci-dessus) \u2014 on r\xE9duit juste la recherche pour limiter le
   nombre de retours \xE0 la ligne n\xE9cessaires. */
@media (max-width: 900px) {
  .search-input { width: 110px; }
}

.filter-group label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-muted);
}

input,
button,
select {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  font-size: 0.825rem;
  outline: none;
}

input:focus,
textarea:focus {
  border-color: var(--primary-color);
}

.custom-dropdown-btn {
  background: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 0.825rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 130px;
  height: 34px;
  user-select: none;
}

.custom-dropdown-btn:hover {
  border-color: #9ca3af;
}

.custom-dropdown-btn::after {
  content: "\u25BC";
  font-size: 0.6rem;
  color: var(--text-muted);
}

.custom-dropdown-menu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: white;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.15);
  z-index: 999;
  min-width: 180px;
  max-height: 250px;
  overflow-y: auto;
  padding: 6px;
}

.custom-dropdown-menu.show {
  display: block !important;
}

.dropdown-item {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 5px 8px;
  font-size: 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  user-select: none;
  color: var(--text-main);
}

.dropdown-item:hover {
  background: #f3f4f6;
}

.dropdown-item input[type="checkbox"] {
  cursor: pointer;
  accent-color: var(--primary-color);
  width: 14px;
  height: 14px;
}

.btn-primary {
  background-color: var(--primary-color);
  color: white;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  height: 34px;
}

.btn-primary:hover {
  background-color: var(--primary-hover);
}

.view-toggle {
  display: flex;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
  height: 34px;
}

.view-toggle button {
  border: none;
  border-radius: 0;
  background: white;
  cursor: pointer;
  padding: 6px 12px;
  color: var(--text-muted);
  height: 100%;
}

.view-toggle button.active {
  background: #e0e7ff;
  color: var(--primary-color);
  font-weight: 600;
}

main {
  flex: 1;
  padding: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  /* Hauteur donn\xE9e par le flex du body : l'en-t\xEAte et les onglets de vues prennent le reste. */
  min-height: 0;
}

.kanban-board {
  display: grid;
  grid-template-columns: repeat(5, minmax(250px, 1fr));
  gap: 14px;
  height: 100%;
  align-items: stretch;
  overflow-x: auto;
}

.kanban-col {
  background: #ebedf0;
  border-radius: 8px;
  padding: 10px;
  height: 100%;
  display: flex;
  flex-direction: column;
  transition: background 0.2s;
  overflow: hidden;
}

.kanban-col.drag-over {
  background: #dbeafe;
  border: 2px dashed #2563eb;
}

.kanban-col-header {
  font-weight: 700;
  font-size: 0.875rem;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #374151;
  flex-shrink: 0;
}

.kanban-col-count {
  background: #d1d5db;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
}

.kanban-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  flex: 1;
  padding-right: 4px;
}

.card {
  position: relative;
  background: white;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  cursor: move;
  transition: transform 0.15s, box-shadow 0.15s;
  border-left: 4px solid #3b82f6;
  user-select: none;
  flex-shrink: 0;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
}

.card.dragging {
  opacity: 0.3;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-bottom: 4px;
  padding-right: 20px;
}

.card-title {
  font-weight: 500;
  font-size: 0.85rem;
  margin: 6px 0;
  line-height: 1.35;
  color: #1f2937;
  word-break: break-word;
}

.card-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.tag {
  font-size: 0.68rem;
  padding: 1px 5px;
  border-radius: 3px;
  background: #f3f4f6;
  color: #4b5563;
  font-weight: 500;
}

.tag-freq {
  background: #e0f2fe;
  color: #0369a1;
}

.tag-nature {
  background: #fef3c7;
  color: #92400e;
}






.card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.72rem;
  color: var(--text-muted);
  border-top: 1px solid #f3f4f6;
  padding-top: 6px;
  margin-top: 4px;
}

.btn-edit-card {
  position: absolute;
  top: 8px;
  right: 8px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 0.85rem;
  opacity: 0.4;
  transition: opacity 0.2s;
  padding: 2px;
}

.card:hover .btn-edit-card {
  opacity: 1;
}

.tooltip-icon {
  display: inline-block;
  margin-left: 4px;
  cursor: help;
  font-size: 0.8rem;
}

[data-tooltip] {
  position: relative;
}

[data-tooltip]:hover::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background-color: #1f2937;
  color: #ffffff;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  white-space: pre-wrap;
  max-width: 240px;
  width: max-content;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
  z-index: 100;
  pointer-events: none;
  margin-bottom: 6px;
}

.prio-P0 {
  border-left-color: #7f1d1d;
}

.prio-Haute,
.prio-High,
.prio-P1 {
  border-left-color: #ef4444;
}

.prio-Moyenne,
.prio-Medium,
.prio-P2 {
  border-left-color: #f59e0b;
}

.prio-Basse,
.prio-Low,
.prio-P3 {
  border-left-color: #10b981;
}

.table-container {
  background: white;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  overflow: auto;
  height: 100%;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.85rem;
}

th,
td {
  padding: 10px 14px;
  border-bottom: 1px solid #e5e7eb;
}

th {
  background: #f9fafb;
  font-weight: 600;
  position: sticky;
  top: 0;
}

tbody tr:hover {
  background: #f9fafb;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}

.modal-overlay.active {
  opacity: 1;
  pointer-events: auto;
}

.modal {
  background: white;
  border-radius: 8px;
  width: 100%;
  max-width: 550px;
  padding: 20px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.settings-install-row {
  margin-bottom: 14px;
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--border-color);
  border-radius: 6px;
}
.settings-install-row strong { display: block; font-size: 0.85rem; margin-bottom: 3px; }

.settings-hint {
  color: var(--text-muted);
  font-size: 0.75rem;
  margin: 0 0 8px;
}

.setup-report { margin-top: 8px; font-size: 0.78rem; }
.setup-report ul { margin: 4px 0 0; padding-left: 18px; }
.setup-report .ok { color: #15803d; }
.setup-report .ko { color: #b91c1c; }

.form-group {
  margin-bottom: 10px;
}


.form-group label {
  display: block;
  font-size: 0.7rem;
  font-weight: 600;
  margin-bottom: 3px;
  text-transform: uppercase;
  color: var(--text-muted);
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
  line-height: 1.45;
  font-family: inherit;
}

.form-group {
  margin-bottom: 10px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

#toast {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: #1f2937;
  color: white;
  padding: 12px 20px;
  border-radius: 6px;
  font-size: 0.875rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  display: none;
  z-index: 2000;
}

/* ----------------------------------------------------------------------
   D\xE9cisions (\xA77, D-014). \`display: contents\` sur les conteneurs de mode :
   ils groupent les filtres sans s'interposer dans le flex de .filters-area,
   qui continue donc d'aligner les .filter-group comme avant.
   ---------------------------------------------------------------------- */
.mode-pane { display: contents; }
.mode-pane[style*="none"] { display: none !important; }

.mode-switch { display: flex; gap: 4px; margin-right: 12px; }
.mode-switch button {
  padding: 6px 14px; border: 1px solid #d1d5db; background: #fff;
  border-radius: 6px; cursor: pointer; font-size: 0.85rem;
}
.mode-switch button.active { background: #1f2937; color: #fff; border-color: #1f2937; }

/* Statuts de d\xE9cision : couleurs porteuses de sens, pas d\xE9coratives \u2014
   \`superseded\` et \`revoked\` doivent se distinguer d'un coup d'oeil d'une
   d\xE9cision en vigueur. */
.dec-candidate { background: #eff6ff; color: #1d4ed8; }
.dec-confirmed { background: #ecfdf5; color: #047857; }
.dec-superseded { background: #f3f4f6; color: #6b7280; text-decoration: line-through; }
.dec-revoked { background: #fef2f2; color: #b91c1c; text-decoration: line-through; }

.frozen-banner {
  margin: 0 20px 12px; padding: 8px 12px; border-radius: 6px;
  background: #f3f4f6; color: #374151; font-size: 0.8rem; border-left: 3px solid #9ca3af;
}

.source-link {
  text-decoration: none;
  margin-left: 4px;
}

.source-link-row {
  display: inline-block;
  margin-bottom: 8px;
  font-size: 0.8rem;
  color: #2563eb;
}

/* ----------------------------------------------------------------------
   Formulaires d'\xE9dition (actions, d\xE9cisions) : une seule apparence pour
   tous les champs, textes longs compris.
   ---------------------------------------------------------------------- */
.modal.modal-wide {
  max-width: 760px;
  padding: 0;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 40px);
  border-radius: 12px;
}

.modal-wide .modal-header {
  padding: 18px 22px 12px;
  margin: 0;
  border-bottom: 1px solid #eef0f3;
  align-items: flex-start;
}

.modal-wide .modal-header h3 {
  font-size: 1.05rem;
}

.modal-close {
  border: none;
  background: none;
  cursor: pointer;
  font-size: 1.4rem;
  line-height: 1;
  color: var(--text-muted);
  padding: 2px 6px;
}
.modal-close:hover { color: var(--text-main); }

.modal-body {
  padding: 16px 22px;
  overflow-y: auto;
}

.modal-wide > .modal-footer {
  margin: 0;
  padding: 12px 22px;
  border-top: 1px solid #eef0f3;
  background: #fafbfc;
  border-radius: 0 0 12px 12px;
}

.modal-body .form-group {
  margin-bottom: 14px;
}

.modal-body .form-group > label {
  font-size: 0.68rem;
  letter-spacing: 0.03em;
  margin-bottom: 5px;
}

.modal-body input[type="text"],
.modal-body input[type="date"],
.modal-body select,
.modal-body textarea {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  color: var(--text-main);
  font-size: 0.875rem;
  font-family: inherit;
  line-height: 1.4;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.modal-body input[type="text"],
.modal-body input[type="date"],
.modal-body select {
  height: 38px;
}

.modal-body textarea {
  min-height: 0;
  resize: vertical;
}

.modal-body input[type="text"]:focus,
.modal-body input[type="date"]:focus,
.modal-body select:focus,
.modal-body textarea:focus {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.modal-body input:disabled,
.modal-body select:disabled,
.modal-body textarea:disabled {
  background: #f3f4f6;
  color: var(--text-muted);
}

.form-row.form-row-3 {
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.form-row.form-row-4 {
  grid-template-columns: 1.3fr 0.8fr 1.3fr 0.8fr;
  gap: 12px;
}

@media (max-width: 640px) {
  .form-row, .form-row.form-row-3, .form-row.form-row-4 { grid-template-columns: 1fr; }
}

.btn-secondary {
  background: #fff;
  border: 1px solid var(--border-color);
  height: 34px;
  cursor: pointer;
  font-weight: 500;
}
.btn-secondary:hover { background: #f3f4f6; }

.source-link-row {
  display: inline-block;
  margin-top: 4px;
  font-size: 0.8rem;
  color: var(--primary-color);
  text-decoration: none;
}
.source-link-row:hover { text-decoration: underline; }

/* Pastilles de labels Gmail : couleur d'origine du label quand il en a une. */
.chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
  background: #f3f4f6;
  color: #374151;
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chip-sm {
  padding: 1px 7px;
  font-size: 0.68rem;
}

.chip-project {
  font-weight: 700;
}

.chip-picker {
  position: relative;
}

.chip-picker .tag-input {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 4px 8px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  cursor: text;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.chip-picker .tag-input:focus-within {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.chip-picker .tag-selected {
  display: contents;
}

.modal-body .chip-picker input.tag-typed {
  flex: 1;
  min-width: 140px;
  width: auto;
  height: 28px;
  padding: 0 2px;
  border: none;
  box-shadow: none;
  background: transparent;
}

.chip-picker .chip-remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 0.95rem;
  line-height: 1;
  padding: 0 0 0 4px;
  height: auto;
  opacity: 0.75;
}
.chip-picker .chip-remove:hover { opacity: 1; }

.chip-picker .chip.outside {
  border-style: dashed;
  background: #fff;
}

.chip-picker .tag-suggest {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 260px;
  overflow-y: auto;
  padding: 4px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
}

.chip-picker .tag-option {
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
}
.chip-picker .tag-option:hover,
.chip-picker .tag-option.active {
  background: #eef2ff;
}

.chip-picker .tag-empty {
  padding: 6px 8px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.chip-picker.disabled .tag-input {
  background: #f3f4f6;
  cursor: default;
}

.chip-notice:empty { display: none; }
.chip-notice { margin-top: 4px; }

.chip-empty {
  font-size: 0.8rem;
  color: var(--text-muted);
}
.chip-empty.error {
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 6px 8px;
  border-radius: 6px;
  background: #fef2f2;
  color: #b91c1c;
}

.chip-account {
  margin-top: 6px;
  padding: 0 4px;
  font-size: 0.72rem;
  color: var(--text-muted);
}

/* Owner : suggestions de l'annuaire sous le champ (\xAB @\u2026 \xBB). */
.owner-picker .tag-option {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.owner-picker .owner-email {
  color: var(--text-muted);
  font-size: 0.75rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.owner-picker .tag-empty.error {
  color: #b91c1c;
}

.owner-picker .tag-suggest {
  right: auto;
  min-width: 100%;
  width: max-content;
  max-width: 420px;
}

/* Porteurs : chip \xAB personne \xBB, comme dans Google Sheets / Docs. */
.chip.person-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px 2px 2px;
  background: #e8f0fe;
  border-color: #d2e3fc;
  color: #174ea6;
  border-radius: 999px;
}

.chip.person-chip.no-email {
  background: #f1f3f4;
  border-color: #e0e0e0;
  color: var(--text-main);
}

.person-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #1a73e8;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
}

.person-chip.no-email .person-avatar {
  background: #9aa0a6;
}

.person-inline {
  white-space: nowrap;
}

/* ===========================================================================
   Th\xE8me \xAB Trello \xBB : fond de tableau color\xE9, en-t\xEAte translucide, colonnes
   grises arrondies, cartes blanches plates, un seul bouton Filtres.
   =========================================================================== */
:root {
  --trello-text: #172b4d;
  --trello-subtle: #44546f;
  --trello-list: #f1f2f4;
  --trello-blue: #0c66e4;
  --text-main: #172b4d;
  --text-muted: #626f86;
  --primary-color: #0c66e4;
  --primary-hover: #0055cc;
}

* {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Noto Sans", "Ubuntu", "Droid Sans", "Helvetica Neue", sans-serif;
}

body {
  background: linear-gradient(135deg, #0c66e4 0%, #5e4db2 100%);
  color: var(--trello-text);
  font-size: 14px;
}

header {
  background: rgba(0, 0, 0, 0.32);
  border-bottom: none;
  padding: 8px 16px;
  backdrop-filter: blur(6px);
  /* Le flou cr\xE9e un contexte d'empilement : sans z-index, le panneau Filtres passerait sous le tableau. */
  position: relative;
  z-index: 50;
}

.logo-area h1 {
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.filters-area {
  align-items: center;
  gap: 6px;
}

.mode-pane {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

header button,
header .view-toggle {
  height: 32px;
}

.mode-switch button,
.view-toggle button,
.btn-filter,
.btn-icon,
.lang-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: none;
  font-weight: 500;
  cursor: pointer;
}

.mode-switch button:hover,
.view-toggle button:hover,
.btn-filter:hover,
.btn-icon:hover,
.lang-btn:hover {
  background: rgba(255, 255, 255, 0.32);
}

.mode-switch button.active,
.view-toggle button.active,
.lang-btn.active {
  background: #fff;
  color: var(--trello-text);
  font-weight: 600;
}

.view-toggle,
.lang-switch {
  border: none;
  border-radius: 4px;
  gap: 2px;
  background: transparent;
}

.lang-switch { height: 32px; border-radius: 4px; }

.view-toggle button { border-radius: 4px; }

.btn-primary {
  background: #fff;
  color: var(--trello-text);
  border-radius: 4px;
  height: 32px;
  padding: 0 12px;
}

.btn-primary:hover { background: #dcdfe4; }

/* Recherche unique, toujours visible. */
.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 9px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 15px;
  pointer-events: none;
}

.search-box .search-input {
  height: 32px;
  width: 220px;
  padding-left: 28px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
  transition: background 0.15s, width 0.15s;
}

.search-box .search-input::placeholder { color: rgba(255, 255, 255, 0.8); }

.search-box .search-input:focus {
  background: #fff;
  color: var(--trello-text);
  width: 280px;
  border-color: #fff;
}

.search-box:focus-within .search-icon { color: var(--trello-subtle); }

@media (max-width: 900px) {
  .search-box .search-input, .search-box .search-input:focus { width: 150px; }
}

/* Bouton et panneau \xAB Filtres \xBB. */
.filter-anchor { position: relative; }

.btn-filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-radius: 4px;
}

.btn-filter.active { background: #fff; color: var(--trello-text); }

.filter-count {
  display: none;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--trello-blue);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}

.filter-panel {
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 1000;
  width: 320px;
  max-height: 70vh;
  overflow-y: auto;
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 12px #091e4226, 0 0 1px #091e424f;
  color: var(--trello-text);
}

.filter-panel.show { display: block; }

.filter-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  font-size: 14px;
  color: var(--trello-subtle);
  padding-bottom: 8px;
  margin-bottom: 4px;
  border-bottom: 1px solid #dcdfe4;
}

.link-btn {
  background: none;
  border: none;
  color: var(--trello-blue);
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;
  height: auto;
}

.link-btn:hover { text-decoration: underline; }

.filter-section { padding: 8px 0 4px; }

.filter-section-title {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--trello-subtle);
  margin-bottom: 4px;
}

.filter-summary { font-weight: 400; color: var(--text-muted); }

.filter-list {
  display: flex;
  flex-direction: column;
  max-height: 180px;
  overflow-y: auto;
}

.filter-list .dropdown-item {
  font-size: 14px;
  padding: 4px 6px;
  color: var(--trello-text);
}

/* Colonnes. */
main { padding: 12px 12px 0; }

.kanban-board {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 12px;
}

.kanban-col {
  flex: 0 0 272px;
  max-height: 100%;
  height: auto;
  background: var(--trello-list);
  border-radius: 12px;
  padding: 8px 8px 4px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
}

.kanban-col.drag-over {
  background: #e9f2ff;
  border: none;
  box-shadow: 0 0 0 2px var(--trello-blue);
}

.kanban-col-header {
  font-size: 14px;
  font-weight: 600;
  color: var(--trello-text);
  padding: 4px 8px 8px;
  margin: 0;
}

.kanban-col-count {
  background: transparent;
  color: var(--trello-subtle);
  font-weight: 400;
  font-size: 12px;
}

.kanban-cards {
  gap: 8px;
  padding: 0 0 4px;
}

/* Cartes. */
.card {
  border-left: none;
  border-radius: 8px;
  padding: 8px 12px 6px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
  cursor: pointer;
  outline: 2px solid transparent;
  transition: outline-color 0.1s;
}

.card:hover {
  transform: none;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
  outline-color: var(--trello-blue);
}

.card-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
  padding-right: 22px;
}

.card-labels .chip {
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  padding: 0 8px;
  min-height: 16px;
}

.card-title {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  margin: 0 0 4px;
  color: var(--trello-text);
  padding-right: 18px;
}

.card-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
}

.card-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
  min-height: 22px;
  font-size: 12px;
  color: var(--trello-subtle);
}

.badge-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 4px;
  border-radius: 3px;
  line-height: 18px;
}

.badge-item.due-late { background: #c9372c; color: #fff; }
.badge-item.due-soon { background: #f5cd47; color: var(--trello-text); }
.badge-item.due-done { background: #1f845a; color: #fff; }
.badge-item.prio-high { color: #c9372c; font-weight: 600; }

.card-badges .source-link { text-decoration: none; font-size: 12px; }

.card-members {
  display: flex;
  flex-shrink: 0;
}

.member {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: -4px;
  border-radius: 50%;
  border: 2px solid #fff;
  background: var(--trello-blue);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}

.member.no-email { background: #8590a2; }

.btn-edit-card {
  top: 6px;
  right: 6px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f1f2f4;
  color: var(--trello-subtle);
  font-size: 13px;
  opacity: 0;
  padding: 0;
}

.card:hover .btn-edit-card { opacity: 1; }
.btn-edit-card:hover { background: #dcdfe4; }

/* Supprimer \xE0 gauche du pied de la modale, loin d'Enregistrer. */
.btn-danger {
  margin-right: auto;
  padding: 8px 14px;
  border: 1px solid #f87168;
  border-radius: 6px;
  background: #fff;
  color: #ae2e24;
  font-weight: 600;
  cursor: pointer;
}
.btn-danger:hover { background: #ffeceb; }

/* Vue tableau sur le fond color\xE9. */
.table-container { border: none; border-radius: 12px; }
th { color: var(--trello-subtle); font-size: 12px; text-transform: uppercase; letter-spacing: 0.02em; }
td { color: var(--trello-text); }

/* Logo devant le titre, comme le planner. */
.logo-area h1 { display: inline-flex; align-items: center; gap: 8px; }
.logo-icon { width: 20px; height: 20px; flex-shrink: 0; }

/* Premier chargement sans liste en cache : voile et spinner sur le tableau. */
main { position: relative; }
.loading-overlay {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  z-index: 20;
}
.loading-overlay.visible { display: flex; }
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: backlog-spin .8s linear infinite;
}
@keyframes backlog-spin { to { transform: rotate(360deg); } }

/* Changement de projet : le voile assombrit le tableau pr\xE9c\xE9dent pendant la lecture. */
.loading-overlay.visible { background: rgba(9, 30, 66, 0.35); }

/* Appel serveur en cours (Sheets est lent) : pastille en bas \xE0 gauche, le toast reste \xE0 droite. */
.busy-indicator {
  position: fixed;
  left: 20px;
  bottom: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #1f2937;
  color: #fff;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 0.8125rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 2000;
}
.busy-indicator[hidden] { display: none; }
.spinner-sm { width: 14px; height: 14px; border-width: 2px; }

/* Bouton dont l'action tourne c\xF4t\xE9 serveur : d\xE9sactiv\xE9, avec un petit spinner devant le libell\xE9. */
button.is-busy { cursor: progress; opacity: 0.75; }
button.is-busy::before {
  content: '';
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 6px;
  vertical-align: -2px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: backlog-spin .8s linear infinite;
}

/* Liens de la carte : mini-vignettes cliquables sans ouvrir la carte. */
.card-links { display: flex; gap: 4px; margin-top: 8px; align-items: center; }
.mini-link {
  width: 44px; height: 30px; border-radius: 5px; border: 1px solid #e5e7eb;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 15px; text-decoration: none;
}
a.mini-link:hover { border-color: var(--primary-color); }
.mini-more { font-size: 11px; color: var(--text-muted); margin-left: 2px; }

/* Fiche : grille de vignettes, ajout par URL. */
.links-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.link-tile { position: relative; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; background: #fff; }
.link-tile:hover { box-shadow: 0 0 0 2px var(--primary-color); }
.link-tile > a { display: block; color: inherit; text-decoration: none; }
.link-thumb { position: relative; height: 70px; display: flex; align-items: center; justify-content: center; font-size: 28px; }
.link-tag { position: absolute; left: 8px; bottom: 6px; font-size: 10px; font-weight: 700; color: #fff; padding: 1px 6px; border-radius: 4px; }
.link-cap { display: block; padding: 7px 9px; min-width: 0; }
.link-cap b { display: block; font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.link-cap span { font-size: 11px; color: var(--text-muted); }
.link-cap .link-rename { width: 100%; font-size: 12.5px; padding: 2px 4px; }
.link-acts { position: absolute; top: 6px; right: 6px; display: none; gap: 4px; z-index: 1; }
.link-tile:hover .link-acts, .link-tile:focus-within .link-acts { display: flex; }
.link-acts button {
  width: 24px; height: 24px; border: none; border-radius: 6px; background: #fff; cursor: pointer;
  font-size: 12px; box-shadow: 0 1px 3px rgba(0, 0, 0, .25); padding: 0;
}
.link-add-tile {
  min-height: 110px; border: 2px dashed #cbd5e1; border-radius: 10px; background: none; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  color: var(--primary-color); font-weight: 600; font-size: 13px;
}
.link-add-tile:hover { border-color: var(--primary-color); }
.link-add-form { display: flex; gap: 8px; margin-top: 10px; padding: 10px; border: 1px solid #bfdbfe; background: #eff6ff; border-radius: 10px; flex-wrap: wrap; }
.link-add-form input { flex: 1 1 200px; min-width: 0; }
.link-add-form input#inputLinkTitle { flex: .7 1 140px; }

/* Tri des cartes : m\xEAme habillage que le bouton \xAB Filtres \xBB. */
.sort-select {
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}
.sort-select:hover { background: rgba(255, 255, 255, 0.32); }
.sort-select option { color: var(--trello-text); background: #fff; }

/* Utilisateur connect\xE9, en haut \xE0 droite apr\xE8s les r\xE9glages : photo Google ou initiales. */
.user-badge {
  width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: #0079bf; color: #fff; font-size: 12px; font-weight: 600;
  overflow: hidden; cursor: default; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.7);
}
.user-badge[hidden] { display: none; }
.user-badge img { width: 100%; height: 100%; object-fit: cover; }
.admin-link { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 16px; background: #fff; color: #172b4d; font-size: 13px; font-weight: 600; }
.admin-link:hover { background: #f1f2f4; }
.admin-link[hidden] { display: none; }

/* --- projects (D-030) : s\xE9lecteur de projet, sous-t\xE2ches, fiche avec Activit\xE9 --- */
[hidden] { display: none !important; }

.project-select {
  height: 32px; max-width: 260px; padding: 0 8px; border: none; border-radius: 4px;
  background: rgba(255, 255, 255, 0.2); color: #fff; font: inherit; font-weight: 600; cursor: pointer;
}
.project-select:hover { background: rgba(255, 255, 255, 0.32); }
.project-select option { color: var(--trello-text); background: #fff; }
.role-badge {
  font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.25); color: #fff; text-transform: uppercase; letter-spacing: .03em;
}
.role-badge.role-viewer { background: #f5cd47; color: var(--trello-text); }
.logo-area { display: flex; align-items: center; gap: 10px; }
.header-end { display: flex; align-items: center; gap: 10px; }

.filter-item { display: flex; align-items: center; gap: 6px; font-size: 14px; padding: 4px 6px; cursor: pointer; border-radius: 4px; }
.filter-item:hover { background: #f1f2f4; }
.filter-find { width: 100%; box-sizing: border-box; font-size: 13px; padding: 4px 8px; margin-bottom: 4px; border: 1px solid #dcdfe4; border-radius: 4px; }
.filter-list-tall { max-height: 260px; }

/* Recherche avanc\xE9e : lignes champ / op\xE9rateur / valeur reli\xE9es par ET / OU. */
.btn-query { padding: 0 8px; }
.btn-query .filter-count { margin-left: -2px; }
.query-panel { position: fixed; z-index: 1050; width: 720px; max-width: calc(100vw - 16px); box-sizing: border-box; padding: 10px 14px; background: #fff; border-radius: 10px; box-shadow: 0 8px 24px #091e4240, 0 0 1px #091e424f; color: var(--trello-text); max-height: 70vh; overflow-y: auto; }
.q-row { display: grid; grid-template-columns: 84px 140px 140px minmax(0, 1fr) 28px; gap: 8px; align-items: center; margin-bottom: 6px; }
.q-row select, .q-row input, .q-pick { height: 32px; box-sizing: border-box; border: 1px solid #c7ccd4; border-radius: 5px; padding: 0 8px; background: #fff; font-size: 13px; color: var(--trello-text); width: 100%; }
.q-row .q-join { font-weight: 700; color: var(--trello-blue); }
.q-pick { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; text-align: left; cursor: pointer; height: auto; min-height: 32px; padding: 3px 8px; }
.q-chip { background: #e9f2ff; border-radius: 10px; padding: 1px 8px; font-size: 12px; }
.q-placeholder { color: var(--text-muted); }
.q-dates { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.q-remove { background: none; border: none; color: var(--trello-subtle); cursor: pointer; font-size: 14px; }
.q-foot { display: flex; align-items: center; gap: 12px; }
.q-foot .link-btn { font-size: 13px; }
.q-found { font-size: 13px; color: var(--trello-subtle); }
.q-hint { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
.query-picker { display: none; position: fixed; z-index: 1100; width: 320px; padding: 8px; background: #fff; border-radius: 8px; box-shadow: 0 8px 12px #091e4226, 0 0 1px #091e424f; color: var(--trello-text); }
.query-picker.show { display: block; }
@media (max-width: 760px) { .q-row { grid-template-columns: 1fr 1fr; } }
.filter-empty { font-size: 13px; color: var(--text-muted); padding: 4px 6px; }
.btn-filter.has-filters { background: #fff; color: var(--trello-text); }

/* Menu de l'utilisateur : synchro Google Tasks. */
.user-anchor { position: relative; }
button.user-badge { border: none; padding: 0; cursor: pointer; height: 32px; }
.user-menu {
  display: none; position: absolute; top: calc(100% + 6px); right: 0; z-index: 1000; width: 300px;
  padding: 12px; background: #fff; border-radius: 8px; color: var(--trello-text);
  box-shadow: 0 8px 12px #091e4226, 0 0 1px #091e424f;
}
.user-menu.open { display: block; }
/* En-t\xEAte fa\xE7on carte de visite : avatar, nom, e-mail. */
.user-menu-head { display: flex; align-items: center; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid #dcdfe4; margin-bottom: 8px; }
.user-menu-avatar { width: 36px; height: 36px; box-shadow: none; font-size: 13px; }
.user-menu-who { min-width: 0; }
.user-menu-name { font-weight: 600; font-size: 14px; text-transform: capitalize; }
.user-menu-email { color: #626f86; font-size: 12px; word-break: break-all; }
/* Chaque entr\xE9e a sa petite ic\xF4ne devant, dans une colonne de largeur fixe. */
.user-menu-icon { display: inline-flex; align-items: center; justify-content: center; width: 20px; flex-shrink: 0; color: #44546f; font-size: 14px; font-weight: 700; }
.user-menu-label { display: inline-flex; align-items: center; gap: 8px; }
.user-menu .user-menu-check { display: flex; width: 100%; gap: 8px; font-size: 13px; font-weight: 400; margin-bottom: 4px; }
.user-menu-check input { margin-left: auto; }
.user-menu-sep { border-top: 1px solid #dcdfe4; margin: 8px 0 4px; }
.user-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; height: auto; padding: 6px 4px; margin: 0 -4px; box-sizing: content-box; border: none; border-radius: 4px; background: none; color: var(--trello-text); font-size: 13px; text-align: left; cursor: pointer; }
.user-menu-item:hover { background: #f1f2f4; }
.user-menu-kbd { margin-left: auto; padding: 0 5px; border: 1px solid #dcdfe4; border-radius: 3px; color: #626f86; font: 11px ui-monospace, Menlo, Consolas, monospace; }
.user-menu .btn-secondary { height: 32px; }
/* R\xE9glages de l'utilisateur : langue, synchro Google Tasks. */
.user-menu-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; margin-bottom: 10px; }
.user-menu .lang-switch { height: 28px; border: 1px solid #dcdfe4; border-radius: 4px; overflow: hidden; gap: 0; }
.user-menu .lang-btn { background: #fff; color: #44546f; padding: 0 12px; }
.user-menu .lang-btn:hover { background: #f1f2f4; }
.user-menu .lang-btn.active { background: #0c66e4; color: #fff; }

.empty-state {
  margin: 60px auto; max-width: 520px; padding: 24px; background: #fff; border-radius: 12px;
  color: var(--trello-text); text-align: center; display: flex; flex-direction: column; gap: 14px; align-items: center;
  box-shadow: 0 8px 24px rgba(0, 0, 0, .15);
}
.empty-state a.btn-primary { text-decoration: none; display: inline-flex; align-items: center; padding: 8px 14px; }
/* Dans la bo\xEEte blanche, le bouton principal reprend le bleu (il est blanc dans l'en-t\xEAte). */
.empty-state .btn-primary { background: var(--trello-blue); color: #fff; }
.empty-state .btn-primary:hover { background: var(--primary-hover); }
.empty-state.setup { max-width: 792px; margin: 40px auto; padding: 0 16px; box-sizing: border-box; background: none; box-shadow: none; text-align: left; display: block; }
.setup-card { background: #fff; border-radius: 16px; box-shadow: 0 20px 48px rgba(9, 30, 66, .25); padding: 32px 36px 24px; color: var(--trello-text); }
.setup-head { display: flex; align-items: center; gap: 14px; }
.setup-logo { width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, #0c66e4, #6e5dc6); color: #fff; display: inline-flex; align-items: center; justify-content: center; flex: none; }
.setup-logo svg { width: 26px; height: 26px; }
.setup-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--trello-blue); }
.setup-title { margin: 2px 0 0; font-size: 22px; line-height: 1.25; }
.setup-intro { margin: 16px 0 0; font-size: 14px; line-height: 1.55; color: var(--trello-subtle); }
.setup-steps { list-style: none; display: flex; gap: 8px; margin: 20px 0 0; padding: 0; counter-reset: none; }
.setup-steps li { flex: 1; display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--trello-subtle); padding-top: 10px; border-top: 3px solid #dcdfe4; }
.setup-steps li.active { color: var(--trello-text); font-weight: 600; border-top-color: var(--trello-blue); }
.setup-step-num { width: 22px; height: 22px; border-radius: 50%; background: #e9ebee; display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex: none; }
.setup-steps li.active .setup-step-num { background: var(--trello-blue); color: #fff; }
.setup-options { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 24px; }
.setup-option { display: flex; flex-direction: column; gap: 10px; border: 1px solid #dcdfe4; border-radius: 12px; padding: 18px; }
.setup-option.recommended { border-color: var(--trello-blue); box-shadow: 0 0 0 1px var(--trello-blue) inset; background: #f5f9ff; }
.setup-option-head { display: flex; align-items: center; justify-content: space-between; }
.setup-option-icon { width: 36px; height: 36px; border-radius: 10px; background: #e9f2ff; color: var(--trello-blue); display: inline-flex; align-items: center; justify-content: center; }
.setup-option-icon svg { width: 20px; height: 20px; }
.setup-badge { font-size: 11px; font-weight: 600; color: #fff; background: var(--trello-blue); border-radius: 999px; padding: 3px 10px; }
.setup-option h3 { margin: 0; font-size: 15px; }
.setup-option p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--trello-subtle); flex: 1; }
.setup-option input { width: 100%; box-sizing: border-box; height: 34px; padding: 0 10px; border: 1px solid #c7ccd4; border-radius: 6px; font: inherit; font-size: 13px; }
.setup-option input:focus { outline: 2px solid var(--trello-blue); outline-offset: -1px; border-color: transparent; }
.setup-option button { width: 100%; height: 36px; border-radius: 6px; justify-content: center; }
.setup-option .btn-secondary { background: #fff; border: 1px solid #c7ccd4; color: var(--trello-text); font-weight: 600; cursor: pointer; }
.setup-option .btn-secondary:hover { background: #f1f2f4; }
.setup-footer { display: flex; align-items: flex-start; gap: 8px; margin: 20px 0 0; padding-top: 16px; border-top: 1px solid #ebecf0; font-size: 12px; line-height: 1.5; color: var(--trello-subtle); }
.setup-footer svg { width: 16px; height: 16px; flex: none; margin-top: 1px; color: #22a06b; }
@media (max-width: 680px) {
  .setup-card { padding: 24px 20px 20px; border-radius: 12px; }
  .setup-options { grid-template-columns: 1fr; }
  .setup-steps li { font-size: 12px; }
}

/* Tableau : un bandeau facultatif (lot ouvert) au-dessus des colonnes. */
.kanban-board { flex-direction: column; align-items: stretch; height: 100%; }
.kanban-columns { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-height: 0; }
.drill-hint { color: #fff; font-weight: 600; font-size: 14px; padding: 2px 4px 8px; }
.col-empty { font-size: 12px; color: var(--trello-subtle); padding: 6px 8px; font-style: italic; }
.kanban-board.readonly .card { cursor: pointer; }

.card-crumbs { font-size: 11px; color: var(--trello-subtle); margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-done .card-title { color: var(--trello-subtle); text-decoration: line-through; }
button.badge-item { border: none; font: inherit; cursor: pointer; }
.subtask-count:hover { background: #dcdfe4; }
.subtask-count.all-done { background: #baf3db; color: #164b35; }
.badge-item.planning { color: var(--trello-blue); }
.card-subtasks { list-style: none; margin-top: 8px; padding-top: 6px; border-top: 1px solid #dcdfe4; display: flex; flex-direction: column; gap: 2px; }
.card-subtasks li { display: flex; align-items: center; gap: 6px; font-size: 13px; padding: 2px 0; }
.card-subtasks li.done .sub-title { text-decoration: line-through; color: var(--trello-subtle); }
.card-subtasks .card-members { margin-left: auto; }
.card-subtasks .member { width: 20px; height: 20px; font-size: 9px; }
.sub-title { flex: 1; min-width: 0; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub-title:hover { text-decoration: underline; }
.sub-count { font-size: 11px; color: var(--trello-subtle); }

/* Fiche d'une carte : champs \xE0 gauche, Activit\xE9 \xE0 droite (comme ClickUp). */
.modal.modal-task { max-width: 1080px; width: 96vw; max-height: 92vh; display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.modal-task .modal-header { padding: 16px 20px 10px; align-items: flex-start; border-bottom: 1px solid #e5e7eb; }
.task-head { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.breadcrumb { font-size: 12px; color: var(--trello-subtle); }
.breadcrumb a { color: var(--trello-blue); text-decoration: none; }
.breadcrumb a:hover { text-decoration: underline; }
.title-input { font-size: 20px; font-weight: 600; border: 1px solid transparent; border-radius: 6px; padding: 4px 6px; width: 100%; color: var(--trello-text); }
.title-input:hover, .title-input:focus { border-color: #d1d5db; }
.title-input:disabled { background: none; }
.source-link-row { font-size: 12px; color: var(--trello-blue); text-decoration: none; }
.task-body { display: flex; flex: 1; min-height: 0; }
.task-main { flex: 1 1 62%; padding: 16px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
.task-activity { flex: 1 1 38%; max-width: 420px; background: #f7f8f9; border-left: 1px solid #e5e7eb; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.task-activity h4 { font-size: 14px; color: var(--trello-text); }
.form-row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.modal-task .modal-footer { padding: 12px 20px; border-top: 1px solid #e5e7eb; margin: 0; }

/* Propri\xE9t\xE9s de la fiche sur deux colonnes : ic\xF4ne et libell\xE9 \xE0 gauche, valeur \xE0 droite. */
.prop-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 28px; margin-bottom: 10px; }
.prop-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.prop { display: flex; align-items: flex-start; gap: 8px; min-height: 40px; }
.prop[hidden] { display: none; }
.modal-body .prop-label {
  flex: 0 0 104px; display: flex; align-items: center; gap: 8px; min-height: 38px; margin: 0;
  font-size: 13px; letter-spacing: 0; text-transform: none; font-weight: 500; color: var(--trello-subtle);
}
.prop-icon { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.prop-value { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; min-height: 38px; gap: 6px; }
.prop-value > * { flex: 1 1 auto; min-width: 0; }
.prop-value > .prop-unit { flex: none; color: var(--text-muted); }
.modal-body .prop-value input[type="number"] { width: 90px; flex: none; height: 38px; padding: 6px 10px; border: 1px solid var(--border-color); border-radius: 8px; font: inherit; }
.chip-checks { display: flex; flex-wrap: wrap; gap: 4px; }
.chip-check {
  display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border: 1px dashed #9ca3af; border-radius: 999px;
  font-size: 13px; color: var(--trello-subtle); cursor: pointer; background: #fff; user-select: none;
}
.chip-check[hidden] { display: none; }
.chip-check { position: relative; }
.chip-check input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; pointer-events: none; }
.chip-check:has(input:focus-visible) { box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.25); }
.chip-check:has(input:checked) { border-style: solid; border-color: #93c5fd; background: #dbeafe; color: #1e40af; font-weight: 600; }
.chip-check:has(input:disabled) { cursor: default; opacity: .75; }
.breadcrumb-row { display: flex; align-items: center; gap: 8px; }
.breadcrumb-row .link-btn[hidden] { display: none; }
.parent-row { max-width: 420px; }
.card-section[hidden], .add-actions[hidden], .add-action[hidden] { display: none; }
.add-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; margin: 4px 0 8px; }
.add-action { display: inline-flex; align-items: center; gap: 10px; border: 0; background: none; padding: 7px 4px; border-radius: 6px; font: inherit; font-size: 14px; color: var(--trello-subtle); cursor: pointer; }
.add-action:hover { background: #f1f2f4; color: var(--trello-text); }
@media (max-width: 820px) {
  .prop-grid { grid-template-columns: 1fr; }
}
.deps-box { border: 1px solid #dbeafe; background: #f5f9ff; border-radius: 10px; padding: 8px 12px; margin: 0 0 12px; }
.deps-box[hidden] { display: none; }
.deps-box summary { cursor: pointer; font-size: 14px; font-weight: 500; }
.deps-box[open] summary { margin-bottom: 6px; }
.deps-list { list-style: none; display: flex; flex-direction: column; gap: 4px; margin-bottom: 6px; }
.deps-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 8px; font-size: 14px; padding: 2px 4px; border-radius: 6px; }
.deps-list li:hover { background: #eaf2ff; }
.deps-list li a { color: var(--trello-text); text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.deps-list li a:hover { text-decoration: underline; }
.deps-list li .dep-missing { color: var(--text-muted); font-style: italic; }
.deps-list .dep-kind { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
.deps-list .dep-edit { display: inline-flex; gap: 6px; }
.deps-list .dep-edit select, .deps-list .dep-edit input { width: auto; min-width: 0; padding: 3px 6px; }
.deps-list .dep-edit input { width: 64px; }
.deps-list .dep-actions { display: inline-flex; gap: 2px; }
.deps-list .dep-icon { border: none; background: none; cursor: pointer; color: var(--text-muted); font-size: 14px; padding: 2px 5px; border-radius: 4px; line-height: 1; }
.deps-list .dep-icon:hover, .deps-list .dep-icon.active { background: #dbeafe; color: var(--trello-text); }
.deps-list .dep-remove:hover { background: #fee2e2; }
.deps-succ li { grid-template-columns: minmax(0, 1fr) auto; }
.deps-box summary { display: flex; align-items: center; gap: 6px; }
.deps-box summary::before { content: '\u25B8'; font-size: 11px; color: var(--text-muted); }
.deps-box[open] summary::before { content: '\u25BE'; }
.deps-box summary::-webkit-details-marker { display: none; }
.deps-box summary { list-style: none; }
.deps-head { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--trello-text); margin: 8px 0 4px; }
.dep-add-btn { margin-left: auto; border: 1px solid #bfdbfe; background: #fff; color: var(--trello-blue); border-radius: 6px; width: 24px; height: 24px; line-height: 1; font-size: 16px; cursor: pointer; padding: 0; }
.dep-add-btn:hover { background: #dbeafe; }
.dep-add-row { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px; margin: 2px 0 6px; }
.dep-add-row select, .dep-add-row input { width: auto; min-width: 0; padding: 4px 6px; }
.deps-sub label { display: block; margin: 4px 0 2px; font-size: 12px; font-weight: 500; color: var(--text-muted); }
@media (max-width: 600px) { .deps-list li > a, .deps-list li > .dep-missing { grid-column: 1 / -1; } .deps-succ li > a { grid-column: auto; } }
.check-row { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; cursor: pointer; font-weight: 500; }
.check-row input { width: auto; }
.recurrence-box { border: 1px solid #e9d5ff; background: #faf5ff; border-radius: 10px; padding: 10px 12px; margin: 0 0 12px; display: flex; flex-direction: column; gap: 8px; }
.recurrence-box .form-group { margin-bottom: 0; }
.weekday-row { display: flex; flex-wrap: wrap; gap: 6px; }
.weekday-row label { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; padding: 3px 8px; border: 1px solid #d8b4fe; border-radius: 999px; background: #fff; cursor: pointer; }
.weekday-row input { width: auto; }
.recurrence-end { display: flex; flex-direction: column; gap: 6px; }
.recurrence-end input[type=number] { width: 70px; }
.recurrence-end input[type=date] { width: auto; }
.hint { font-size: 12px; color: var(--text-muted); line-height: 1.4; }

.subtask-list { list-style: none; display: flex; flex-direction: column; gap: 2px; margin-bottom: 6px; }
.subtask-list li { display: flex; align-items: center; gap: 8px; padding: 5px 6px; border-radius: 6px; font-size: 14px; }
.subtask-list li:hover { background: #f1f2f4; }
.subtask-list li a { flex: 1; color: var(--trello-text); text-decoration: none; }
.subtask-list li.done a { text-decoration: line-through; color: var(--trello-subtle); }
.subtask-list input { width: auto; }
.subtask-list .member { width: 22px; height: 22px; font-size: 9px; }
.subtask-add { width: 100%; }

.comment-box { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
.comment-box textarea { width: 100%; resize: vertical; }
.activity-list { list-style: none; display: flex; flex-direction: column; gap: 10px; }
.activity-list li { display: flex; gap: 8px; font-size: 13px; color: var(--trello-text); }
.activity-empty { color: var(--text-muted); font-style: italic; }
.activity-empty.error { color: #dc2626; font-style: normal; }
.activity-avatar {
  width: 26px; height: 26px; border-radius: 50%; flex-shrink: 0; background: #dfe1e6; color: var(--trello-text);
  display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700;
}
.activity-body { flex: 1; min-width: 0; line-height: 1.4; }
.activity-who { font-weight: 600; }
.activity-when { font-size: 11px; color: var(--text-muted); }
.activity-change { color: var(--trello-subtle); }
.activity-change .activity-body { color: var(--trello-subtle); }
.comment-text { margin-top: 4px; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 10px; word-wrap: break-word; }
.comment-text textarea { width: 100%; }
.comment-acts { margin-top: 2px; font-size: 11px; color: var(--text-muted); display: flex; gap: 4px; align-items: center; }
.comment-text .comment-acts { margin-top: 6px; }
.btn-sm { padding: 4px 10px; font-size: 12px; height: auto; }

/* Onglets du panneau Activit\xE9 : Commentaires / Activit\xE9 / Tout. */
.activity-tabs { display: flex; gap: 2px; background: #e9ebee; border-radius: 6px; padding: 3px; }
.activity-tabs button { flex: 1 1 0; border: 0; background: transparent; border-radius: 4px; padding: 5px 4px; font: inherit; font-size: 12px; color: var(--trello-subtle); cursor: pointer; white-space: nowrap; }
.activity-tabs button:hover { color: var(--trello-text); }
.activity-tabs button.active { background: #fff; color: var(--trello-text); font-weight: 600; box-shadow: 0 1px 2px #091e4226; }
.activity-tab-count { color: var(--text-muted); font-weight: 400; }

/* Ligne Dates : \xAB D\xE9but \u2192 \xC9ch\xE9ance \xB7 N j \xBB, et son calendrier. */
.date-range-btn {
  width: 100%; height: 38px; display: flex; align-items: center; gap: 6px; padding: 0 10px;
  border: 1px solid var(--border-color); border-radius: 8px; background: #fff; color: var(--text-main);
  font: inherit; font-size: 0.875rem; cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden;
}
.date-range-btn:hover:not(:disabled), .date-range-btn[aria-expanded="true"] { border-color: var(--primary-color); }
.date-range-btn:disabled { background: #f3f4f6; color: var(--text-muted); cursor: default; }
.date-range-btn .dr-empty { color: var(--text-muted); }
.date-range-btn .dr-arrow { color: var(--text-muted); }
.date-range-btn .dr-days { margin-left: auto; font-size: 12px; color: var(--text-muted); }
.date-range-btn .dr-milestone { color: #7c3aed; }
.date-pop {
  position: fixed; z-index: 1100; display: flex; width: 540px; max-width: calc(100vw - 16px); box-sizing: border-box;
  background: #fff; border-radius: 10px; box-shadow: 0 8px 24px #091e4240, 0 0 1px #091e424f; color: var(--trello-text); font-size: 13px;
}
.date-pop[hidden] { display: none; }
.date-pop-shortcuts { flex: 0 0 170px; display: flex; flex-direction: column; padding: 6px 0; border-right: 1px solid #e5e7eb; }
.date-pop-shortcuts button { display: flex; justify-content: space-between; gap: 8px; border: 0; background: none; padding: 8px 12px; font: inherit; color: inherit; cursor: pointer; text-align: left; }
.date-pop-shortcuts button:hover { background: #f1f2f4; }
.date-pop-shortcuts .dp-hint { color: var(--text-muted); font-size: 12px; }
.date-pop-shortcuts .dp-clear { margin-top: auto; border-top: 1px solid #e5e7eb; color: var(--text-muted); }
.date-pop-main { flex: 1 1 auto; min-width: 0; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.date-pop-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.date-pop-field { display: flex; flex-direction: column; gap: 2px; font-size: 11px; color: var(--text-muted); }
.date-pop-field input { height: 32px; padding: 4px 8px; border: 1px solid var(--border-color); border-radius: 6px; font: inherit; font-size: 13px; color: var(--text-main); }
.date-pop-field.active input { border-color: var(--primary-color); box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15); }
.date-pop-field input:disabled { background: #f3f4f6; color: var(--text-muted); box-shadow: none; }
.date-pop-nav { display: flex; align-items: center; justify-content: space-between; font-weight: 600; text-transform: capitalize; }
.dp-nav { border: 0; background: none; font-size: 18px; line-height: 1; padding: 4px 10px; border-radius: 6px; cursor: pointer; color: inherit; }
.dp-nav:hover { background: #f1f2f4; }
.date-pop-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px 0; text-align: center; }
.dp-wd { font-size: 11px; color: var(--text-muted); padding: 2px 0 4px; }
.dp-day { height: 32px; border: 0; background: none; border-radius: 6px; font: inherit; color: inherit; cursor: pointer; }
.dp-day:hover { background: #e9f2ff; }
.dp-day.off { color: #8590a2; }
.dp-day.other { color: #c1c7d0; }
.dp-day.today { box-shadow: inset 0 0 0 1px var(--primary-color); }
.dp-day.in-range { background: #e9f2ff; border-radius: 0; }
.dp-day.edge { background: var(--primary-color); color: #fff; font-weight: 700; }
.date-pop-grid.readonly .dp-day { cursor: default; }
.date-pop-foot { display: flex; align-items: center; gap: 10px; border-top: 1px solid #e5e7eb; padding-top: 8px; color: var(--trello-subtle); }
.date-pop-foot[hidden], .dp-duration[hidden], .date-pop-foot .link-btn[hidden] { display: none; }
.dp-duration { display: flex; align-items: center; gap: 6px; }
.dp-duration input { width: 60px; height: 28px; padding: 2px 6px; border: 1px solid var(--border-color); border-radius: 6px; font: inherit; }
.date-pop-foot .link-btn { margin-left: auto; }
@media (max-width: 560px) {
  .date-pop { flex-direction: column; }
  .date-pop-shortcuts { flex: none; flex-direction: row; flex-wrap: wrap; border-right: 0; border-bottom: 1px solid #e5e7eb; }
  .date-pop-shortcuts button { padding: 6px 10px; }
  .date-pop-shortcuts .dp-hint { display: none; }
  .date-pop-shortcuts .dp-clear { margin-top: 0; border-top: 0; }
}

.gantt-view { flex: 1; min-height: 0; background: #fff; border-radius: 10px; overflow: hidden; }

@media (max-width: 820px) {
  .task-body { flex-direction: column; overflow-y: auto; }
  .task-main, .task-activity { max-width: none; overflow: visible; }
  .task-activity { border-left: none; border-top: 1px solid #e5e7eb; }
  .form-row-3 { grid-template-columns: 1fr; }
}
.modal .btn-primary { background: var(--trello-blue); color: #fff; border: none; }
.modal .btn-primary:hover { background: #0055cc; }
.modal .btn-primary:disabled { opacity: .6; }
.modal-task .task-body { padding: 0; }
#subtaskMode, #sortSelect { max-width: 190px; }

/* --- \xAB \xC0 trier \xBB (projects) --- */
.inbox-button { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 1px solid #dcdfe4; border-radius: 16px; background: #fff; font-size: 13px; font-weight: 600; cursor: pointer; color: #172b4d; }
.inbox-button:hover { background: #f1f2f4; }
.inbox-count { min-width: 20px; padding: 0 6px; border-radius: 10px; background: #0c66e4; color: #fff; font-size: 12px; line-height: 20px; text-align: center; }
.modal.modal-inbox { max-width: 900px; width: 96vw; max-height: 90vh; display: flex; flex-direction: column; }
/* Seul le contenu d\xE9file : l'en-t\xEAte et sa croix restent visibles. */
.modal-inbox .modal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 4px 0 0; }
.vh { position: relative; font-size: 13px; color: #172b4d; }
.vh-head { display: flex; align-items: center; gap: 6px; padding: 10px 12px; border-bottom: 1px solid #dcdfe4; position: sticky; top: 0; background: #fff; z-index: 2; }
.vh-head h3 { flex: 1; margin: 0; font-size: 14px; }
.vh-icon { border: 1px solid #dcdfe4; background: #fff; border-radius: 6px; padding: 3px 8px; font-size: 13px; cursor: pointer; color: #44546f; }
.vh-icon:hover { background: #f1f2f4; }
.vh-icon.on { background: #e9f2ff; border-color: #0c66e4; color: #0c66e4; }
.vh-freeze { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-bottom: 1px solid #dcdfe4; background: #f7f8f9; }
.vh-freeze[hidden] { display: none; }
.vh-freeze input { padding: 6px 8px; border: 1px solid #dcdfe4; border-radius: 6px; font-size: 13px; }
.vh-actions { display: flex; justify-content: flex-end; gap: 6px; }
.vh-picking { display: flex; align-items: center; gap: 8px; justify-content: space-between; padding: 8px 12px; background: #e9f2ff; color: #0c66e4; font-weight: 600; }
.vh-cols, .vh-row { display: grid; grid-template-columns: 34px 1fr 108px; column-gap: 4px; }
.vh-cols { padding: 6px 12px 4px 0; font-weight: 700; font-size: 12px; color: #44546f; border-bottom: 1px solid #f1f2f4; }
.vh-row { padding: 0 12px 0 0; cursor: pointer; border-left: 3px solid transparent; }
.vh-row:hover { background: #f7f8f9; }
.vh-row.active { background: #e9f2ff; border-left-color: #0c66e4; }
.vh-row.base { box-shadow: inset 0 0 0 2px #0c66e4; }
.vh-row.target { box-shadow: inset 0 0 0 2px #e34948; }
.vh-rail { position: relative; }
.vh-rail::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #1d4ed8; }
.vh-row.first .vh-rail::before { top: 17px; }
.vh-row.last .vh-rail::before { bottom: calc(100% - 17px); }
.vh-row.first.last .vh-rail::before { display: none; }
.vh-dot { position: absolute; left: 50%; top: 11px; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: #1d4ed8; border: 2px solid #1d4ed8; box-sizing: border-box; }
.vh-dot.open { width: 16px; height: 16px; margin-left: -8px; top: 9px; background: #fff; }
.vh-name { padding: 8px 0; min-width: 0; }
.vh-title { font-weight: 600; overflow-wrap: anywhere; }
.vh-title.current { font-weight: 700; font-style: italic; }
.vh-note { font-size: 12px; color: #44546f; }
.vh-mod { padding: 8px 0; font-size: 12px; text-align: left; }
.vh-muted { color: #626f86; font-size: 12px; }
.vh-pad { padding: 10px 12px 10px 40px; }
.vh-changes-toggle, .vh-link { border: 0; background: none; padding: 2px 0; color: #626f86; font-size: 12px; cursor: pointer; }
.vh-changes-toggle:hover, .vh-link:hover { color: #0c66e4; text-decoration: underline; }
.vh-link { color: #0c66e4; }
.vh-changes { display: flex; flex-direction: column; gap: 2px; padding: 4px 0 2px; cursor: default; }
.vh-chip { display: inline-block; padding: 0 6px; border-radius: 8px; font-size: 11px; font-weight: 700; color: #fff; vertical-align: 1px; }
.vh-chip.base { background: #0c66e4; }
.vh-chip.target { background: #e34948; }
.vh-compare { border-top: 1px solid #dcdfe4; padding: 10px 12px 14px; }
.vh-compare-head { display: flex; align-items: center; gap: 6px; }
.vh-compare-head h4 { flex: 1; margin: 0; font-size: 14px; }
.vh-pair { display: flex; flex-direction: column; gap: 4px; margin: 8px 0; }
.vh-summary { font-weight: 600; margin-bottom: 6px; }
.vh-all { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #44546f; }
.vh-legend { font-size: 11px; color: #626f86; margin: 4px 0 6px; }
.vh-diffs { display: flex; flex-direction: column; }
.vh-diff { display: flex; gap: 8px; padding: 5px 4px; border-radius: 6px; cursor: pointer; }
.vh-diff:hover { background: #f1f2f4; }
.vh-diff-icons { width: 30px; flex: none; display: flex; gap: 2px; }
.vh-diff-icon { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 4px; font-size: 12px; font-weight: 700; background: #f1f2f4; color: #44546f; }
.vh-diff-icon.changed { background: #fff3e0; color: #a54800; }
.vh-diff-icon.base { background: #e9f2ff; color: #0c66e4; }
.vh-diff-icon.target { background: #fdecec; color: #c9372c; }
.vh-diff-icon.same { visibility: hidden; }
.vh-diff-main { min-width: 0; flex: 1; }
.vh-diff-title { overflow-wrap: anywhere; }
.vh-diff-dates { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 11px; }
.vh-base-txt { color: #0c66e4; }
.vh-target-txt { color: #c9372c; }
.vh-shift { font-size: 11px; font-weight: 700; padding: 0 5px; border-radius: 8px; }
.vh-shift.late { background: #fdecec; color: #c9372c; }
.vh-shift.early { background: #e6f4ea; color: #1f845a; }
/* Onglets Diff\xE9rences / Glissements de la section \xAB Comparer \xBB. */
.vh-tabs { display: flex; gap: 4px; border-bottom: 1px solid #dcdfe4; margin: 4px 0 8px; }
.vh-tabs button { border: 0; background: none; padding: 6px 8px; font-size: 13px; font-weight: 600; color: #626f86; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
.vh-tabs button.on { color: #0c66e4; border-bottom-color: #0c66e4; }
.vh-slip { padding: 7px 4px; border-bottom: 1px solid #eef0f2; border-radius: 6px; cursor: pointer; }
.vh-slip:hover { background: #f1f2f4; }
.vh-slip-title { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; overflow-wrap: anywhere; }
.vh-slip.done .vh-slip-title > span:first-child { color: #44546f; }
/* Part propre en plein, part subie hachur\xE9e, \xE0 l'\xE9chelle du plus gros glissement de la liste. */
.vh-slip-bar { display: flex; height: 6px; margin: 4px 0; border-radius: 3px; background: #f1f2f4; overflow: hidden; }
.vh-slip-bar .own { background: #c9372c; }
.vh-slip-bar .inherited { background: repeating-linear-gradient(45deg, #f8a59c 0 3px, #fdd0ca 3px 6px); }
.vh-slip-meta { font-size: 11px; color: #44546f; }
.vh-slip-pushed { font-size: 11px; color: #a54800; }
.vh-slip-comment { font-size: 11px; color: #172b4d; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vh-menu { position: absolute; z-index: 10; min-width: 200px; background: #fff; border: 1px solid #dcdfe4; border-radius: 8px; box-shadow: 0 8px 16px #091e4226; padding: 4px; display: flex; flex-direction: column; }
.vh-menu[hidden] { display: none; }
.vh-menu button { text-align: left; border: 0; background: none; padding: 6px 10px; border-radius: 6px; font-size: 13px; cursor: pointer; }
.vh-menu button:hover { background: #f1f2f4; }
.inbox-list { display: flex; flex-direction: column; gap: 8px; }
/* Titre sur toute la largeur, actions en dessous : un long titre n'est plus \xE9cras\xE9 en colonne. */
.inbox-item { display: grid; grid-template-columns: 1fr; gap: 8px; padding: 10px 12px; border: 1px solid #dcdfe4; border-radius: 8px; background: #fff; }
.inbox-title { font-weight: 600; font-size: 14px; word-break: break-word; }
.inbox-title a { margin-left: 6px; text-decoration: none; font-weight: 400; }
.inbox-meta { font-size: 12px; color: #626f86; margin-top: 2px; }
.inbox-actions { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.inbox-actions select { height: 32px; padding: 0 8px; font-size: 13px; line-height: 30px; width: 220px; max-width: 100%; margin: 0; }
.inbox-actions button { height: 32px; }
.inbox-actions .inbox-dismiss { margin-left: auto; }
.inbox-empty { padding: 24px; text-align: center; color: #626f86; }
.inbox-attach-panel { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 4px; }
.inbox-attach-panel[hidden] { display: none; }
.inbox-attach-search { height: 32px; padding: 0 8px; font-size: 13px; margin: 0; }
.inbox-attach-results { display: flex; flex-direction: column; gap: 2px; }
.inbox-attach-hit { text-align: left; padding: 6px 8px; border: 1px solid transparent; border-radius: 6px; background: #f7f8f9; font-size: 13px; cursor: pointer; color: #172b4d; }
.inbox-attach-hit:hover { background: #e9f2ff; border-color: #cce0ff; }
.inbox-attach-hit .inbox-meta { display: inline; margin: 0; }
@media (max-width: 640px) { .inbox-actions select { width: 100%; } }
.inbox-heading { font-size: 14px; font-weight: 600; margin: 16px 0 4px; }
.inbox-summary { font-size: 13px; padding: 8px 12px; border-radius: 6px; background: #e9f2ff; color: #0c66e4; margin: 0 0 4px; }
#importedSection .inbox-heading { margin-top: 8px; }

/* Champs personnalis\xE9s du projet (model/fields.ts) : dans la fiche et en pastilles sur la carte. */
.cf-box { border-top: 1px solid #dbeafe; padding-top: 6px; margin-bottom: 12px; }
.cf-box summary { cursor: pointer; font-size: 14px; font-weight: 500; display: flex; align-items: center; gap: 6px; list-style: none; }
.cf-box summary::-webkit-details-marker { display: none; }
.cf-box summary::before { content: '\u25B8'; font-size: 11px; color: var(--text-muted); width: 10px; }
.cf-box[open] summary::before { content: '\u25BE'; }
.cf-box[open] summary { margin-bottom: 6px; }
.cf-count { font-size: 12px; color: var(--text-muted); font-weight: normal; }
.cf-tools { margin-left: auto; display: inline-flex; align-items: center; gap: 10px; }
.cf-tools .link-btn { font-size: 13px; }
.cf-tools .dep-add-btn { margin-left: 0; }
.cf-list { display: flex; flex-direction: column; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
.cf-list:empty { display: none; }
.cf-row { display: grid; grid-template-columns: minmax(120px, 36%) minmax(0, 1fr); align-items: center; min-height: 38px; border-top: 1px solid #eef0f3; }
.cf-row:first-child { border-top: 0; }
.cf-row:hover { background: #f7f9fc; }
.cf-row label { display: flex; align-items: center; gap: 8px; margin: 0; padding: 6px 10px; text-transform: none; letter-spacing: normal; font-size: 14px; font-weight: normal; color: var(--text-muted); border-right: 1px solid #eef0f3; align-self: stretch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cf-icon { display: inline-block; min-width: 18px; text-align: center; font-size: 12px; color: #626f86; }
.cf-row input:not([type=checkbox]), .cf-row select { border: 1px solid transparent; background: transparent; margin: 0; padding: 4px 10px; width: 100%; min-width: 0; height: 36px; border-radius: 0; }
.cf-row input:not([type=checkbox]):hover, .cf-row select:hover { border-color: #dfe1e6; }
.cf-row input:focus, .cf-row select:focus { background: #fff; border-color: var(--trello-blue); }
.cf-row input[type=checkbox] { justify-self: start; margin: 0 10px; width: 16px; height: 16px; }
.cf-box.hide-empty .cf-row.is-empty { display: none; }
.cf-row.is-off { display: none; }
.cf-row { grid-template-columns: minmax(120px, 36%) minmax(0, 1fr) 28px; }
.cf-off { border: 0; background: transparent; color: #8590a2; font-size: 16px; line-height: 1; cursor: pointer; visibility: hidden; padding: 0; height: 100%; }
.cf-row:hover .cf-off, .cf-off:focus { visibility: visible; }
.cf-off:hover { color: #c9372c; }
#customFieldsBox .cf-show { margin-top: 6px; width: auto; max-width: 100%; height: 30px; padding: 0 8px; font-size: 13px; color: var(--trello-blue); border: 1px dashed #c1c7d0; background: transparent; }
#customFieldsBox .cf-show[hidden] { display: none; }
.cf-add { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.cf-add[hidden] { display: none; }
.cf-add input, .cf-add select { flex: 1 1 140px; margin: 0; min-width: 0; height: 32px; padding: 0 8px; }
.cf-add input[hidden] { display: none; }
.cf-add .btn-secondary { height: 32px; }
.badge-item.cf-badge { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: #f1f2f4; border-radius: 3px; padding: 0 4px; }

/* T\xE2ches mod\xE8les (D-034) : choix du mod\xE8le en t\xEAte du formulaire de nouvelle carte. */
.template-pick { display: flex; align-items: center; gap: 10px; background: #f5f8ff; border: 1px solid #dbeafe; border-radius: 8px; padding: 8px 12px; margin-bottom: 14px; }
.template-pick label { margin: 0; font-size: 13px; font-weight: 600; color: #1e3a8a; text-transform: none; letter-spacing: 0; }
.template-pick select { flex: 0 1 280px; }
.modal-footer .template-only { margin-right: auto; font-size: 13px; }

/* Mode int\xE9gr\xE9 (\`&embed=1\`, Google Sites\u2026) : la vue seule, sur toute la hauteur du cadre. */
body.embed header,
body.embed .query-panel { display: none; }
body.embed main { height: 100vh; padding: 6px; }
.embed-open {
  position: fixed;
  right: 12px;
  bottom: 10px;
  z-index: 60;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.92);
  color: #0c66e4;
  font-size: 12px;
  text-decoration: none;
  box-shadow: 0 1px 3px rgba(9, 30, 66, 0.3);
}
.embed-open:hover { text-decoration: underline; }
.user-menu-version { margin-top: 8px; padding-top: 8px; border-top: 1px solid #dcdfe4; color: #626f86; font-size: 11px; font-family: ui-monospace, Menlo, Consolas, monospace; }

/* Bandeau \xAB Autoriser l'envoi d'e-mails \xBB (client.js / admin.js : showMailAuth). */
.mail-auth {
  position: fixed;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  width: min(560px, calc(100vw - 32px));
  background: #fff7d6;
  color: #533f04;
  border: 1px solid #f5cd47;
  border-radius: 8px;
  padding: 14px 16px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
  z-index: 2100;
  font-size: 0.9rem;
  line-height: 1.4;
}
.mail-auth p { margin: 0 0 10px; }
.mail-auth-actions { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
.mail-auth-go, .mail-auth-close {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 14px;
  border-radius: 4px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
}
.mail-auth-go { background: #0c66e4; color: #fff; border: none; }
.mail-auth-go:hover { background: #0055cc; }
.mail-auth-close { background: transparent; color: #533f04; border: 1px solid #d4b24a; }

/* Espace \xAB Mod\xE8les \xBB (D-034) : bandeau ambre, et rien de ce qui ne vaut que pour le projet. */
.templates-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 8px 16px;
  background: #fef3c7;
  border-bottom: 1px solid #fcd34d;
  color: #78350f;
  font-size: 13px;
}

.templates-banner[hidden] { display: none; }

.templates-banner .link-btn { color: #92400e; font-weight: 600; }

body.templates-space #btnDashboardView,
body.templates-space #btnSyncToolbar,
body.templates-space #inboxButton,
body.templates-space .pg-btn[data-pg-action="versions"] {
  display: none !important;
}

/* Menu \xAB \u22EF \xBB de la fiche et fen\xEAtre des mod\xE8les, \xE0 la ClickUp (D-034). */
.task-menu-wrap { position: relative; display: flex; align-items: flex-start; }
.task-menu-wrap[hidden] { display: none; }
.task-menu-btn { font-size: 1.3rem; letter-spacing: 1px; }
.task-menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 30;
  min-width: 230px;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
}
.task-menu[hidden],
.task-menu button[hidden] { display: none; }
.task-menu button {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: none;
  background: none;
  border-radius: 6px;
  text-align: left;
  font-size: 14px;
  color: var(--text-main, #1e293b);
  cursor: pointer;
}
.task-menu button:hover:not(:disabled) { background: #f1f5f9; }
.task-menu button:disabled { color: var(--text-muted, #94a3b8); cursor: default; }

.template-pick-btn { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.modal-templates { width: min(520px, calc(100vw - 32px)); max-height: min(640px, calc(100vh - 48px)); display: flex; flex-direction: column; }
.modal-templates .modal-header h2 { font-size: 1.05rem; margin: 0; }
.tpl-search { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--border-color, #cbd5e1); border-radius: 6px; font-size: 14px; }
.tpl-hint { margin: 8px 0 10px; font-size: 13px; color: var(--text-muted, #64748b); }
.tpl-list { display: flex; flex-direction: column; gap: 4px; }
.tpl-row { display: flex; align-items: center; gap: 6px; border-radius: 6px; }
.tpl-row:hover { background: #f1f5f9; }
.tpl-main, .tpl-new {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: none;
  background: none;
  text-align: left;
  font-size: 14px;
  color: var(--text-main, #1e293b);
  cursor: pointer;
}
.tpl-new { color: var(--primary-color); font-weight: 600; border-radius: 6px; }
.tpl-new:hover { background: #eef2ff; }
.tpl-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tpl-count { font-size: 12px; color: var(--text-muted, #64748b); white-space: nowrap; }
.tpl-action-hint { margin-left: auto; font-size: 12px; color: var(--primary-color); opacity: 0; }
.tpl-row:hover .tpl-action-hint { opacity: 1; }
.tpl-del { font-size: 16px; padding: 0 8px; color: var(--text-muted, #64748b); }
.tpl-del:hover { color: #dc2626; }
.tpl-empty { margin: 8px 0; font-size: 13px; color: var(--text-muted, #64748b); font-style: italic; }

/* Onglets de vues, sous l'en-t\xEAte ; \xE0 droite, les r\xE9glages propres \xE0 la vue (Kanban : sous-t\xE2ches, tri). */
.view-tabs {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  background: rgba(255, 255, 255, 0.12);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  flex-shrink: 0;
  overflow-x: auto;
}
.view-tabs[hidden] { display: none; }
.view-tabs .view-toggle { display: flex; gap: 2px; height: auto; border: none; border-radius: 0; overflow: visible; background: transparent; }
.view-tabs .view-toggle button,
.view-tabs .view-toggle button:hover,
.view-tabs .view-toggle button.active {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 12px;
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  border-radius: 0;
  color: rgba(255, 255, 255, 0.85);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}
.view-tabs .view-toggle button:hover { color: #fff; background: rgba(255, 255, 255, 0.1); }
.view-tabs .view-toggle button.active { color: #fff; font-weight: 600; border-bottom-color: #fff; }
.view-tab-icon { width: 16px; height: 16px; flex-shrink: 0; }
.view-tabs-tools { display: flex; align-items: center; gap: 6px; margin-left: auto; padding: 4px 0; }
body.embed .view-tabs { display: none; }
`;

  var client_default = `// Interface de \`projects\` (DECISIONS.md D-030) : un projet \xE0 la fois, ses
// t\xE2ches en Kanban (sous-t\xE2ches \xE0 la ClickUp) ou en Gantt, et le d\xE9tail d'une
// carte avec son Activit\xE9. Les droits r\xE9els sont port\xE9s par Drive : l'interface
// ne fait que masquer ce qu'un lecteur ne peut pas faire.

const LANG_STORAGE_KEY = 'myassistant_lang';
const PREFS_KEY = 'myassistant.projects.prefs.v1';

const STRINGS = {
  fr: {
    'project.switch': 'Changer de projet',
    'project.none': 'Tu n\\'as encore acc\xE8s \xE0 aucun projet. Demande \xE0 un administrateur de t\\'ajouter comme membre.',
    'project.noneAdmin': 'Aucun projet pour l\\'instant : cr\xE9e le premier depuis l\\'administration.',
    'project.openAdmin': 'Ouvrir l\\'administration',
    'project.unknown': 'Le projet \xAB {code} \xBB n\\'existe pas ou tu n\\'y as pas acc\xE8s.',
    'project.openSheet': 'Ouvrir le classeur du projet',
    'role.admin': 'Admin', 'role.editor': '\xC9diteur', 'role.viewer': 'Lecteur',
    'setup.install': 'Installer l\\'application',
    'setup.installing': 'Installation\u2026',
    'setup.done': 'Application install\xE9e : tu en es l\\'administrateur.',
    'setup.eyebrow': 'Premi\xE8re installation',
    'setup.notAllowed': 'L\\'application n\\'est pas encore install\xE9e. Seul l\\'administrateur qui l\\'a d\xE9ploy\xE9e peut l\\'installer : reviens une fois qu\\'il t\\'aura ajout\xE9 comme utilisateur.',
    'setup.welcome': 'Bienvenue dans MyAssistant Projects',
    'setup.intro': 'Avant de cr\xE9er ton premier projet, l\\'application a besoin d\\'un classeur central : il contient la liste des utilisateurs et le registre des projets. Les classeurs des projets seront cr\xE9\xE9s dans le m\xEAme dossier que lui.',
    'setup.step1': 'Classeur central',
    'setup.step2': 'Utilisateurs',
    'setup.step3': 'Premier projet',
    'setup.recommended': 'Recommand\xE9',
    'setup.createTitle': 'Cr\xE9er un nouveau classeur',
    'setup.createText': 'Un classeur \xAB MyAssistant_Projects_Central \xBB est cr\xE9\xE9 dans ton Drive. Pour travailler en \xE9quipe, d\xE9place-le dans le Drive partag\xE9 avant de cr\xE9er le premier projet.',
    'setup.create': 'Cr\xE9er le classeur',
    'setup.existingTitle': 'Reprendre un classeur existant',
    'setup.existingText': 'Colle le lien d\\'un Google Sheet auquel tu as acc\xE8s en \xE9criture, par exemple un classeur vide d\xE9j\xE0 cr\xE9\xE9 dans le Drive partag\xE9.',
    'setup.existingPlaceholder': 'https://docs.google.com/spreadsheets/d/\u2026',
    'setup.useExisting': 'Utiliser ce classeur',
    'setup.footer': 'Tu deviendras administrateur de l\\'application. Les autres personnes y acc\xE8dent une fois ajout\xE9es depuis l\\'administration ; rien n\\'est partag\xE9 avant.',
    'filter.searchPlaceholder': 'Rechercher une carte\u2026',
    'filter.button': 'Recherche avanc\xE9e',
    'filter.clear': 'Tout effacer',
    'query.field.title': 'Titre', 'query.field.description': 'Description', 'query.field.parent': 'T\xE2che parente',
    'query.field.tags': 'Tag', 'query.field.priority': 'Priorit\xE9', 'query.field.owners': 'Porteur', 'query.field.state': 'Statut',
    'query.field.start': 'D\xE9but', 'query.field.due': '\xC9ch\xE9ance', 'query.field.end': 'Fin',
    'query.field.inPlanning': 'Au planning', 'query.field.milestone': 'Jalon',
    'query.op.contains': 'contient', 'query.op.notContains': 'ne contient pas', 'query.op.is': 'est', 'query.op.startsWith': 'commence par',
    'query.op.under': 'est sous', 'query.op.notUnder': "n'est pas sous", 'query.op.in': 'est parmi', 'query.op.notIn': "n'est pas parmi",
    'query.op.before': 'avant le', 'query.op.after': 'apr\xE8s le', 'query.op.between': 'entre le', 'query.op.empty': 'est vide', 'query.op.notEmpty': "n'est pas vide",
    'query.op.yes': 'oui', 'query.op.no': 'non',
    'query.op.eq': 'est \xE9gal \xE0', 'query.op.gt': 'est sup\xE9rieur \xE0', 'query.op.lt': 'est inf\xE9rieur \xE0',
    'query.customFields': 'Champs personnalis\xE9s',
    'card.fieldValue': '{name} : {value}', 'field.custom': '\xAB {name} \xBB',
    'query.join.and': 'ET', 'query.join.or': 'OU',
    'query.and': 'et le',
    'query.add': '+ Ajouter une condition',
    'query.remove': 'Retirer cette condition',
    'query.pick': 'Choisir\u2026',
    'query.find': 'Chercher\u2026',
    'query.typeText': 'Texte \xE0 chercher',
    'query.found': '{n} t\xE2che(s) trouv\xE9e(s)',
    'query.close': 'Fermer',
    'query.hint': 'Le ET passe avant le OU : A ET B OU C se lit (A ET B) OU C. Une sous-t\xE2che trouv\xE9e garde sa carte parente visible.',
    'filter.empty': 'Aucun',
    'filter.noOwner': 'Sans porteur',
    'subtasks.title': 'Affichage des sous-t\xE2ches',
    'subtasks.collapsed': 'Sous-t\xE2ches repli\xE9es',
    'subtasks.expanded': 'Sous-t\xE2ches d\xE9pli\xE9es',
    'subtasks.separate': 'Sous-t\xE2ches en cartes',
    'subtasks.addPlaceholder': '+ Nouvelle sous-t\xE2che (Entr\xE9e), ou choisir une t\xE2che existante',
    'subtasks.attached': '\xAB {title} \xBB est maintenant sous-t\xE2che de \xAB {parent} \xBB.',
    'subtasks.saveFirst': 'Enregistre la carte avant d\\'y ajouter des sous-t\xE2ches.',
    'subtasks.maxDepth': '{n} niveaux au plus : cette carte ne peut plus avoir de sous-t\xE2ches.',
    'deps.section': 'D\xE9pendances',
    'deps.putInPlanning': 'T\xE2che mise au planning : les d\xE9pendances ne valent qu\u2019au Gantt.',
    'cf.section': 'Champs personnalis\xE9s', 'cf.add': 'Nouveau champ (admins du projet)',
    'cf.hideEmpty': 'Masquer les vides', 'cf.showEmpty': 'Afficher les vides ({count})',
    'cf.none': 'Aucun champ pour ce projet : ajoute le premier avec +.',
    'cf.namePlaceholder': 'Nom du champ', 'cf.optionsPlaceholder': 'Valeurs, s\xE9par\xE9es par des virgules',
    'cf.create': 'Ajouter', 'cf.created': 'Champ \xAB {name} \xBB ajout\xE9.',
    'cf.off': 'Retirer ce champ de la carte (sa valeur est effac\xE9e)',
    'cf.showFieldPick': 'Afficher un champ\u2026',
    'ftype.text': 'Texte', 'ftype.number': 'Nombre', 'ftype.date': 'Date', 'ftype.select': 'Liste', 'ftype.checkbox': 'Case \xE0 cocher',
    'deps.title': 'Pr\xE9d\xE9cesseurs',
    'deps.addPlaceholder': 'Cherche une t\xE2che par son nom\u2026',
    'deps.saveFirst': 'Enregistre la carte avant de la lier \xE0 d\\'autres t\xE2ches.',
    'deps.hint': 'Type et d\xE9calage en jours travaill\xE9s (n\xE9gatif = chevauchement). Pris en compte \xE0 l\\'enregistrement de la carte.',
    'deps.successors': 'Successeurs',
    'deps.addSuccessor': 'Cherche une t\xE2che par son nom\u2026',
    'deps.inherited': 'Liens pos\xE9s sur une t\xE2che parente (\xE0 modifier depuis sa fiche)',
    'deps.via': 'via \xAB {title} \xBB',
    'deps.missing': 't\xE2che introuvable',
    'deps.remove': 'Supprimer ce lien',
    'deps.edit': 'Modifier le type et le d\xE9calage',
    'deps.addPred': 'Ajouter un pr\xE9d\xE9cesseur',
    'deps.addSucc': 'Ajouter un successeur',
    'deps.editDone': 'Terminer la modification',
    'deps.lag': 'D\xE9calage (jours)',
    'deps.lagShort': '{n} j',
    'deps.noMatch': 'Aucune t\xE2che au planning ne correspond (ni elle-m\xEAme, ni sa t\xE2che parente ou ses sous-t\xE2ches, ni un lien qui cr\xE9erait une boucle).',
    'sort.title': 'Tri des cartes',
    'sort.priority': 'Tri : priorit\xE9',
    'sort.due': 'Tri : \xE9ch\xE9ance',
    'sort.order': 'Tri : ordre manuel',
    'task.new': '+ Nouvelle carte',
    'template.saveTitle': 'Copier cette carte et ses sous-t\xE2ches en mod\xE8le, r\xE9utilisable dans ce projet',
    'template.saved': 'Mod\xE8le \xAB {title} \xBB enregistr\xE9 ({n} t\xE2che(s)).',
    'template.pick': 'Mod\xE8le',
    'template.option': '{title} ({n} t\xE2ches)',
    'template.only': 'Enregistrer seulement comme mod\xE8le (sans cr\xE9er de carte)',
    'template.onlyTitle': 'Le mod\xE8le appara\xEEtra dans la liste \xAB Mod\xE8le \xBB des prochaines cartes ; aucune carte n\\'est ajout\xE9e au projet.',
    'template.removeThis': 'Retirer ce mod\xE8le',
    'template.create': 'Cr\xE9er le mod\xE8le',
    'template.confirmRemove': 'Retirer le mod\xE8le \xAB {title} \xBB ? Les cartes d\xE9j\xE0 cr\xE9\xE9es depuis lui ne changent pas.',
    'template.removed': 'Mod\xE8le \xAB {title} \xBB retir\xE9.',
    'template.created': '\xAB {title} \xBB cr\xE9\xE9 depuis le mod\xE8le ({n} t\xE2che(s)).',
    'template.clear': 'Sans mod\xE8le',
    'template.search': 'Rechercher un mod\xE8le\u2026',
    'taskMenu.title': 'Plus d\\'actions',
    'taskMenu.pick': 'Partir d\\'un mod\xE8le\u2026',
    'taskMenu.save': 'Enregistrer comme mod\xE8le\u2026',
    'taskMenu.apply': 'Appliquer un mod\xE8le\u2026',
    'taskMenu.manage': 'Mod\xE8les du projet\u2026',
    'templates.title.pick': 'Partir d\\'un mod\xE8le',
    'templates.title.apply': 'Appliquer un mod\xE8le',
    'templates.title.save': 'Enregistrer comme mod\xE8le',
    'templates.title.manage': 'Mod\xE8les du projet',
    'templates.hint.pick': 'Le mod\xE8le pr\xE9-remplit la carte ; ses sous-t\xE2ches sont cr\xE9\xE9es avec elle.',
    'templates.hint.apply': 'Les sous-t\xE2ches du mod\xE8le sont ajout\xE9es sous cette carte, dat\xE9es \xE0 partir de son d\xE9but.',
    'templates.hint.save': '\xAB {title} \xBB et ses sous-t\xE2ches deviennent un nouveau mod\xE8le, ou remplacent un mod\xE8le existant.',
    'templates.hint.manage': '\xAB Modifier \xBB ouvre le mod\xE8le dans l\\'espace Mod\xE8les : Kanban, Gantt et fiches, comme dans le projet.',
    'templates.saveNew': '+ Nouveau mod\xE8le \xAB {title} \xBB',
    'templates.replace': 'Remplacer',
    'templates.edit': 'Modifier',
    'templates.count': '{n} t\xE2ches',
    'templates.single': '1 t\xE2che',
    'templates.none': 'Aucun mod\xE8le dans ce projet pour l\\'instant.',
    'templates.noMatch': 'Aucun mod\xE8le ne correspond.',
    'templates.confirmReplace': 'Remplacer le contenu du mod\xE8le \xAB {template} \xBB par \xAB {title} \xBB et ses sous-t\xE2ches ? Les cartes d\xE9j\xE0 cr\xE9\xE9es depuis lui ne changent pas.',
    'templates.replaced': 'Mod\xE8le \xAB {template} \xBB remplac\xE9 ({n} t\xE2che(s)).',
    'templates.applied': '{n} sous-t\xE2che(s) ajout\xE9e(s) sous \xAB {title} \xBB.',
    'templates.noChildren': '\xAB {title} \xBB n\\'a pas de sous-t\xE2ches \xE0 ajouter.',
    'templates.banner': 'Tu modifies les mod\xE8les de ce projet. Ces t\xE2ches ne sont ni dans le projet ni dans Google Tasks : \xAB Mod\xE8le \xBB sur une nouvelle carte en cr\xE9e une copie.',
    'templates.back': 'Revenir au projet',
    'templates.new': '+ Nouveau mod\xE8le',
    'task.newTitle': 'Nouvelle carte',
    'task.created': 'Carte cr\xE9\xE9e.',
    'task.saved': 'Carte enregistr\xE9e.',
    'task.notified': 'Carte enregistr\xE9e ; e-mail envoy\xE9 \xE0 {list}.',
    'task.unnotified': 'Carte enregistr\xE9e, mais l\\'e-mail \xE0 {list} n\\'est pas parti.',
    'mailAuth.text': 'Ton compte n\\'a pas encore autoris\xE9 MyAssistant \xE0 envoyer des e-mails. Clique sur \xAB Autoriser l\\'envoi d\\'e-mails \xBB, accepte l\\'\xE9cran Google (tu peux tout cocher), puis recommence.',
    'mailAuth.button': 'Autoriser l\\'envoi d\\'e-mails',
    'mailAuth.close': 'Fermer',
    'task.unknownCard': 'Cette carte n\\'existe plus dans le projet.',
    'task.deleted': 'Carte supprim\xE9e.',
    'task.deleteConfirm': 'Supprimer \xAB {title} \xBB ?',
    'task.deleteConfirmBranch': 'Supprimer \xAB {title} \xBB et ses {n} sous-t\xE2ches ?',
    'task.moved': '\xAB {title} \xBB \u2192 {state}',
    'task.root': '\u2014 Aucune (niveau 1) \u2014',
    'task.empty': 'Aucune carte',
    'task.drillHint': '\xAB {title} \xBB : ses sous-t\xE2ches en cartes.',
    'task.subtaskCount': '{done}/{total} sous-t\xE2ches termin\xE9es',
    'task.lateOutside': '{n} sous-t\xE2che(s) hors planning en retard',
    'task.inPlanning': 'Au planning',
    'task.milestone': 'Jalon',
    'task.hasDescription': 'A une description',
    'task.closeParent': 'Toutes les sous-t\xE2ches de \xAB {title} \xBB sont termin\xE9es. La terminer aussi ?',
    'planning.cascadeOn': 'Mettre au planning fera aussi entrer : {list}. Continuer ?',
    'planning.cascadeOff': 'Retirer du planning retirera aussi : {list}. Continuer ?',
    'planning.rollup': 'Calcul\xE9 depuis les sous-t\xE2ches au planning : {start} \u2192 {end}, {progress} %.',
    'planning.rollupOutside': '{n} sous-t\xE2che(s) hors planning non termin\xE9e(s).',
    'form.state': 'Statut',
    'form.priority': 'Priorit\xE9',
    'form.due': '\xC9ch\xE9ance',
    'form.dates': 'Dates',
    'form.planning': 'Planning', 'form.lockedShort': '\u{1F512}', 'form.progressShort': 'Avancement',
    'form.move': 'D\xE9placer\u2026', 'form.moveTitle': 'Changer la carte parente',
    'add.fields': 'Ajouter des champs', 'add.subtask': 'Ajouter une sous-t\xE2che', 'add.deps': 'Ajouter des d\xE9pendances', 'add.link': 'Joindre un lien', 'add.repeat': 'R\xE9p\xE9ter la t\xE2che',
    'dates.prevMonth': 'Mois pr\xE9c\xE9dent', 'dates.nextMonth': 'Mois suivant',
    'dates.duration': 'Dur\xE9e', 'dates.workdays': 'jours travaill\xE9s',
    'dates.days': '{n} j', 'dates.daysLong': '{n} jours travaill\xE9s', 'dates.dayLong': '1 jour travaill\xE9',
    'dates.repeat': 'R\xE9p\xE9ter\u2026', 'dates.milestone': 'Jalon',
    'dates.today': 'Aujourd\\'hui', 'dates.tomorrow': 'Demain', 'dates.endOfWeek': 'Fin de semaine',
    'dates.nextWeek': 'Semaine prochaine', 'dates.twoWeeks': 'Dans 2 semaines', 'dates.endOfMonth': 'Fin du mois',
    'dates.clear': 'Effacer',
    'form.owner': 'Porteurs',
    'form.tags': 'Tags',
    'form.parent': 'Carte parente',
    'form.nature': 'Nature',
    'form.recurrence': 'R\xE9currence',
    'recurrence.none': 'Aucune',
    'recurrence.Daily': 'Quotidienne',
    'recurrence.Weekly': 'Hebdomadaire',
    'recurrence.Monthly': 'Mensuelle',
    'recurrence.everyDaily': 'Tous les \u2026 jours travaill\xE9s',
    'recurrence.everyWeekly': 'Toutes les \u2026 semaines',
    'recurrence.everyMonthly': 'Tous les \u2026 mois',
    'recurrence.start': '\xC0 partir du',
    'recurrence.duration': 'Dur\xE9e de chaque occurrence (j)',
    'recurrence.endAfter': 'Fin apr\xE8s',
    'recurrence.occurrences': 'occurrences',
    'recurrence.endBy': 'Fin le',
    'recurrence.days': 'L,M,M,J,V,S,D',
    'recurrence.hint': 'Comme dans MS Project : chaque occurrence devient une sous-t\xE2che dat\xE9e (\xAB Titre 1 \xBB, \xAB Titre 2 \xBB\u2026), 100 au plus. Modifier la s\xE9rie r\xE9g\xE9n\xE8re celles pas encore commenc\xE9es. Google Tasks ne re\xE7oit que celles des 7 prochains jours.',
    'recurrence.occurrenceOf': 'Occurrence {n} de la s\xE9rie \xAB {title} \xBB.',
    'recurrence.legacy': 'Ancienne r\xE9currence \xAB {frequency} \xBB : choisis un rythme pour g\xE9n\xE9rer les occurrences.',
    'recurrence.saved': '{n} occurrence(s) dans la s\xE9rie.',
    'form.inPlanning': 'Au planning (visible dans le Gantt)',
    'form.start': 'D\xE9but',
    'menu.language': 'Langue',
    'gantt.rescheduled': '{count} t\xE2che(s) d\xE9pendante(s) report\xE9e(s).',
    'versions.title': 'Versions et historique',
    'versions.freezeHint': "Enregistre les dates, l'avancement et les liens des t\xE2ches au planning dans l'onglet \xAB Versions \xBB du classeur.",
    'versions.namePlaceholder': 'Nom de la version (ex. Baseline COPIL)',
    'versions.notePlaceholder': 'Description (facultatif)',
    'versions.freeze': 'Cr\xE9er la version',
    'versions.create': 'Cr\xE9er une version',
    'versions.cancel': 'Annuler',
    'versions.close': 'Fermer',
    'versions.none': 'Aucune version fig\xE9e pour l\\'instant.',
    'versions.loading': 'Chargement\u2026',
    'versions.colName': 'Nom',
    'versions.colModified': 'Modifi\xE9',
    'versions.current': 'Planning actuel',
    'versions.currentMeta': 'modifiable',
    'versions.showChanges': 'Voir les changements',
    'versions.since': 'Depuis \xAB {name} \xBB',
    'versions.more': '\u2026 et {n} autre(s)',
    'versions.compareDetail': 'Comparer en d\xE9tail',
    'versions.compare': 'Comparer',
    'versions.compareTitle': 'Choisir deux entr\xE9es \xE0 comparer : la Base, puis la Cible',
    'versions.pickBase': 'Clique la Base (en bleu).',
    'versions.pickTarget': 'Clique la Cible (en rouge).',
    'versions.open': 'Ouvrir',
    'versions.compareWith': 'Comparer (Base : \xAB {name} \xBB)',
    'versions.base': 'Base',
    'versions.target': 'Cible',
    'versions.swap': 'Inverser',
    'versions.swapTitle': '\xC9changer la Base et la Cible',
    'versions.stop': 'Arr\xEAter la comparaison',
    'versions.listAll': 'Lister toutes les t\xE2ches',
    'versions.summary': 'Fin du projet {shift} j \xB7 {slipped} finissent plus tard \xB7 {added} ajout\xE9e(s) \xB7 {removed} retir\xE9e(s)',
    'versions.noDiff': 'Aucune diff\xE9rence.',
    'versions.tabDiff': 'Diff\xE9rences',
    'versions.tabSlips': 'Glissements',
    'slips.summary': 'Fin du projet {shift} j \xB7 {count} t\xE2che(s) finissent plus tard \xB7 {own} j propres, {inherited} j subis',
    'slips.own': '{n} j propres',
    'slips.inherited': '{n} j subis',
    'slips.pushedBy': 'pouss\xE9e par \xAB {name} \xBB',
    'slips.postponed': '{n} report(s)',
    'slips.blocked': 'bloqu\xE9e {n} j',
    'slips.waiting': 'en attente {n} j',
    'slips.none': 'Aucune t\xE2che ne finit plus tard que dans la Base.',
    'slips.loading': 'Lecture de l\\u2019activit\xE9\u2026',
    'slips.legend': 'Plein : glissement propre \xB7 hachur\xE9 : subi (pouss\xE9e par une pr\xE9c\xE9dente)',
    'slips.hint': 'Clic : situe la t\xE2che dans le Gantt \xB7 double-clic : ouvre la carte',
    'versions.diff.changed': 'dates diff\xE9rentes',
    'versions.diff.base': 'dans la Base seulement',
    'versions.diff.target': 'dans la Cible seulement',
    'versions.diff.same': 'identique',
    'versions.diff.moved': 'rattach\xE9e ailleurs',
    'versions.days': 'j',
    'versions.notShown': 'Cette t\xE2che n\\'est pas dans le Gantt affich\xE9.',
    'versions.sameVersion': 'Choisis deux entr\xE9es diff\xE9rentes.',
    'versions.frozen': 'Version \xAB {name} \xBB cr\xE9\xE9e ({count} t\xE2ches).',
    'form.end': 'Fin (\xE9ch\xE9ance)',
    'form.duration': 'Dur\xE9e (j)',
    'form.durationTitle': 'Jours travaill\xE9s du projet, d\xE9but et fin compris, comme la colonne \xAB Jours \xBB du Gantt. Changer la dur\xE9e recalcule la fin, et inversement.',
    'form.progress': 'Avancement %',
    'form.milestone': 'Jalon',
    'form.locked': '\u{1F512} Verrouill\xE9e dans le Gantt',
    'form.lockedTitle': "Une t\xE2che verrouill\xE9e ne peut plus \xEAtre gliss\xE9e ni \xE9tir\xE9e dans le Gantt. Un jalon suit ses liens comme une t\xE2che, sauf s'il est verrouill\xE9.",
    'form.description': 'Description',
    'form.links': 'Liens',
    'form.subtasks': 'Sous-t\xE2ches',
    'placeholder.title': 'Titre de la carte',
    'placeholder.description': 'Contexte, objectif, crit\xE8res de fin\u2026',
    'placeholder.owner': 'Nom ou email\u2026',
    'picker.search': 'Rechercher\u2026',
    'picker.searchTag': 'Tag existant ou nouveau\u2026',
    'picker.searchType': 'Nature\u2026',
    'picker.noMatch': 'Aucune correspondance',
    'owner.searching': 'Recherche dans l\\'annuaire\u2026',
    'owner.noMatch': 'Personne trouv\xE9e : Entr\xE9e pour l\\'ajouter en texte libre.',
    'owner.noEmail': 'Sans email : pas une personne de l\\'annuaire',
    'links.add': 'Ajouter un lien',
    'links.addButton': 'Ajouter',
    'links.urlPlaceholder': 'https://\u2026',
    'links.titlePlaceholder': 'Titre (facultatif)',
    'links.rename': 'Renommer',
    'links.remove': 'Retirer',
    'links.invalid': 'Le lien doit commencer par http:// ou https://.',
    'links.noUrl': 'sans lien',
    'links.more': '{n} lien(s) de plus',
    'source.open': 'Ouvrir l\\'\xE9l\xE9ment d\\'origine',
    'source.link': 'Origine',
    'source.account': 'Compte Google : {email}',
    'source.tasksOf': 'Tasks de {name}',
    'activity.title': 'Activit\xE9',
    'activity.placeholder': '\xC9crire un commentaire\u2026',
    'activity.send': 'Commenter',
    'activity.empty': 'Rien pour l\\'instant.',
    'activity.loading': 'Chargement\u2026',
    'activity.edit': 'Modifier',
    'activity.delete': 'Supprimer',
    'activity.deleteConfirm': 'Supprimer ce commentaire ?',
    'activity.edited': '(modifi\xE9)',
    'activity.created': 'a cr\xE9\xE9 la carte',
    'activity.deleted': 'a supprim\xE9 la carte',
    'activity.changed': 'a chang\xE9 {field} : {before} \u2192 {after}',
    'activity.set': 'a mis {field} \xE0 {after}',
    'activity.cleared': 'a vid\xE9 {field}',
    'activity.saveFirst': 'L\\'activit\xE9 appara\xEEt une fois la carte cr\xE9\xE9e.',
    'activity.tabComments': 'Commentaires', 'activity.tabChanges': 'Activit\xE9', 'activity.tabAll': 'Tout',
    'activity.noComments': 'Aucun commentaire.', 'activity.noChanges': 'Aucun changement.',
    'field.title': 'le titre', 'field.state': 'le statut', 'field.priority': 'la priorit\xE9', 'field.owner': 'les porteurs',
    'field.due': 'l\\'\xE9ch\xE9ance', 'field.start': 'le d\xE9but', 'field.end': 'la fin', 'field.parentId': 'la carte parente',
    'field.inPlanning': '\xAB au planning \xBB', 'field.milestone': '\xAB jalon \xBB', 'field.locked': '\xAB verrouill\xE9e \xBB',
    'state.Not started': '\xC0 faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqu\xE9', 'state.Done': 'Termin\xE9',
    'priority.P0': 'P0 \xB7 critique', 'priority.P1': 'P1 \xB7 haute', 'priority.P2': 'P2 \xB7 normale', 'priority.P3': 'P3 \xB7 basse',
    'action.delete': 'Supprimer',
    'action.removeFromProject': 'Retirer du projet',
    'action.removeFromProjectTitle': 'Retire la carte sans toucher \xE0 la t\xE2che dans Google Tasks ; elle ne sera plus import\xE9e.',
    'task.removeConfirm': 'Retirer \xAB {title} \xBB du projet ? La t\xE2che reste dans Google Tasks et ne sera plus import\xE9e.',
    'task.removed': 'Carte retir\xE9e du projet ; la t\xE2che reste dans Google Tasks.',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'action.create': 'Cr\xE9er',
    'admin.tooltip': 'Administration',
    'readonly.banner': 'Lecture seule : tu es lecteur de ce projet.',
    'embed.open': 'Ouvrir dans MyAssistant \u2197',
    'toast.loading': 'Chargement\u2026',
    'busy.loading': 'Chargement\u2026',
    'busy.saving': 'Enregistrement\u2026',
    'toast.error': 'Erreur : {message}',
    'boot.reload': 'Recharger l\\'application',
    'gantt.unavailable': 'Le Gantt n\\'a pas pu se charger (biblioth\xE8que bloqu\xE9e ?).',
    'view.network': 'Graphe',
    'view.networkTitle': 'D\xE9pendances entre les t\xE2ches au planning, chemin critique en rouge',
    'view.dashboard': 'Tableau de bord',
    'view.dashboardTitle': 'Compteurs et avancement group\xE9, pour pr\xE9parer un rapport',
    'gtasks.pushed': '{count} envoy\xE9e(s) dans Google Tasks.',
    'gtasks.inbox': '{count} t\xE2che(s) \xE0 trier.',
    'inbox.title': '\xC0 trier',
    'inbox.tooltip': 'T\xE2ches Google Tasks \xE0 ranger dans un projet',
    'inbox.hint': 'T\xE2ches de tes listes Google Tasks qu\\'aucun projet ne conna\xEEt encore. Range-les dans un projet (et un lot), ou rattache-les \xE0 une t\xE2che qui existe d\xE9j\xE0 : elles restent li\xE9es \xE0 Google Tasks.',
    'inbox.loading': 'Lecture de tes listes Google Tasks\u2026',
    'inbox.empty': 'Rien \xE0 trier.',
    'inbox.noLot': '\u2014 sans lot \u2014',
    'inbox.file': 'Ranger',
    'inbox.dismiss': 'Ignorer',
    'inbox.dismissTitle': 'Ne plus la proposer ici (elle reste dans Google Tasks)',
    'inbox.filed': 'Rang\xE9e dans {project}.',
    'inbox.attach': 'Rattacher\u2026',
    'inbox.attachTitle': 'La lier \xE0 une t\xE2che qui existe d\xE9j\xE0 dans le projet choisi, au lieu d\\'en cr\xE9er une',
    'inbox.attachSearch': 'Chercher la t\xE2che existante\u2026',
    'inbox.attachNone': 'Aucune t\xE2che ouverte libre dans ce projet.',
    'inbox.attached': 'Rattach\xE9e \xE0 \xAB {title} \xBB.',
    'inbox.attachedCopy': 'Rattach\xE9e \xE0 \xAB {title} \xBB ; sa copie dans la liste MyAssistant a \xE9t\xE9 supprim\xE9e.',
    'activity.gtaskLinked': 'a rattach\xE9 la t\xE2che Google \xAB {title} \xBB',
    'inbox.noProject': 'Tu n\\'es \xE9diteur d\\'aucun projet : rien ne peut \xEAtre rang\xE9.',
    'gtasks.toolbar': 'Google Tasks',
    'gtasks.toolbarTitle': 'Synchroniser tes Google Tasks, puis trier ce qui arrive',
    'admin.button': 'Administration',
    'help.tooltip': 'Aide : guide d\\'utilisation (touche ?)',
    'help.menu': 'Aide',
    'help.title': 'Guide d\\'utilisation',
    'help.newTab': 'Ouvrir dans un onglet',
    'releases.title': 'Nouveaut\xE9s',
    'releases.badge': 'Nouveaut\xE9s depuis ta derni\xE8re visite',
    'inbox.importedTitle': 'Import\xE9es dans un projet',
    'inbox.importedHint': 'T\xE2ches de listes au nom d\\'un projet, rang\xE9es d\\'office par cette synchro. \xAB Ignorer \xBB les retire du projet sans les toucher dans Google ; elles passent alors dans \xAB \xC0 trier \xBB, pour les ranger dans un autre projet.',
    'gtasks.syncing': 'Synchronisation\u2026',
    'gtasks.auto': 'Synchro Google Tasks automatique (toutes les 30 min, en semaine 7 h-20 h)',
    'gtasks.autoOn': 'Synchro automatique activ\xE9e.',
    'gtasks.autoOff': 'Synchro automatique d\xE9sactiv\xE9e.',
    'gtasks.done': '{created} import\xE9e(s), {closed} termin\xE9e(s), {reopened} rouverte(s).',
    'gtasks.ignored': 'Listes sans projet : {list}.',
    'gtasks.ambiguous': 'Listes qui correspondent \xE0 plusieurs projets : {list}.',
    'task.deletedGoogle': '{n} t\xE2che(s) Google Tasks supprim\xE9e(s) aussi.',
    'task.leftGoogle': '{n} t\xE2che(s) Google Tasks d\\'autres comptes restent \xE0 supprimer par leur propri\xE9taire.'
  },
  en: {
    'project.switch': 'Switch project',
    'project.none': 'You don\\'t have access to any project yet. Ask an administrator to add you as a member.',
    'project.noneAdmin': 'No project yet: create the first one from the admin page.',
    'project.openAdmin': 'Open admin',
    'project.unknown': 'Project "{code}" doesn\\'t exist or you don\\'t have access to it.',
    'project.openSheet': 'Open the project workbook',
    'role.admin': 'Admin', 'role.editor': 'Editor', 'role.viewer': 'Viewer',
    'setup.install': 'Install the app',
    'setup.installing': 'Installing\u2026',
    'setup.done': 'App installed: you are its administrator.',
    'setup.eyebrow': 'First-time setup',
    'setup.notAllowed': 'The app is not installed yet. Only the administrator who deployed it can install it: come back once they have added you as a user.',
    'setup.welcome': 'Welcome to MyAssistant Projects',
    'setup.intro': 'Before your first project, the app needs a central workbook: it holds the list of users and the project registry. Project workbooks will be created in the same folder.',
    'setup.step1': 'Central workbook',
    'setup.step2': 'Users',
    'setup.step3': 'First project',
    'setup.recommended': 'Recommended',
    'setup.createTitle': 'Create a new workbook',
    'setup.createText': 'A "MyAssistant_Projects_Central" workbook is created in your Drive. For team use, move it to the shared drive before creating the first project.',
    'setup.create': 'Create the workbook',
    'setup.existingTitle': 'Use an existing workbook',
    'setup.existingText': 'Paste the link of a Google Sheet you can edit, for example an empty workbook already created in the shared drive.',
    'setup.existingPlaceholder': 'https://docs.google.com/spreadsheets/d/\u2026',
    'setup.useExisting': 'Use this workbook',
    'setup.footer': 'You will become the app\\'s administrator. Other people get access once you add them from the admin page; nothing is shared before that.',
    'filter.searchPlaceholder': 'Search cards\u2026',
    'filter.button': 'Advanced search',
    'filter.clear': 'Clear all',
    'query.field.title': 'Title', 'query.field.description': 'Description', 'query.field.parent': 'Parent task',
    'query.field.tags': 'Tag', 'query.field.priority': 'Priority', 'query.field.owners': 'Owner', 'query.field.state': 'Status',
    'query.field.start': 'Start', 'query.field.due': 'Due', 'query.field.end': 'End',
    'query.field.inPlanning': 'In planning', 'query.field.milestone': 'Milestone',
    'query.op.contains': 'contains', 'query.op.notContains': 'does not contain', 'query.op.is': 'is', 'query.op.startsWith': 'starts with',
    'query.op.under': 'is under', 'query.op.notUnder': 'is not under', 'query.op.in': 'is any of', 'query.op.notIn': 'is none of',
    'query.op.before': 'before', 'query.op.after': 'after', 'query.op.between': 'between', 'query.op.empty': 'is empty', 'query.op.notEmpty': 'is not empty',
    'query.op.yes': 'yes', 'query.op.no': 'no',
    'query.op.eq': 'equals', 'query.op.gt': 'is greater than', 'query.op.lt': 'is less than',
    'query.customFields': 'Custom fields',
    'card.fieldValue': '{name}: {value}', 'field.custom': '"{name}"',
    'query.join.and': 'AND', 'query.join.or': 'OR',
    'query.and': 'and',
    'query.add': '+ Add a condition',
    'query.remove': 'Remove this condition',
    'query.pick': 'Pick\u2026',
    'query.find': 'Search\u2026',
    'query.typeText': 'Text to find',
    'query.found': '{n} task(s) found',
    'query.close': 'Close',
    'query.hint': 'AND binds before OR: A AND B OR C reads (A AND B) OR C. A matching subtask keeps its parent card visible.',
    'filter.empty': 'None',
    'filter.noOwner': 'No owner',
    'subtasks.title': 'Subtask display',
    'subtasks.collapsed': 'Subtasks collapsed',
    'subtasks.expanded': 'Subtasks expanded',
    'subtasks.separate': 'Subtasks as cards',
    'subtasks.addPlaceholder': '+ New subtask (Enter), or pick an existing task',
    'subtasks.attached': '\u201C{title}\u201D is now a subtask of \u201C{parent}\u201D.',
    'subtasks.saveFirst': 'Save the card before adding subtasks.',
    'subtasks.maxDepth': '{n} levels at most: this card can\\'t have subtasks.',
    'deps.section': 'Dependencies',
    'deps.putInPlanning': 'Task put on the schedule: dependencies only apply in the Gantt.',
    'cf.section': 'Custom fields', 'cf.add': 'New field (project admins)',
    'cf.hideEmpty': 'Hide empty', 'cf.showEmpty': 'Show empty ({count})',
    'cf.none': 'No field in this project yet: add the first one with +.',
    'cf.namePlaceholder': 'Field name', 'cf.optionsPlaceholder': 'Values, comma-separated',
    'cf.create': 'Add', 'cf.created': 'Field "{name}" added.',
    'cf.off': 'Remove this field from the card (its value is cleared)',
    'cf.showFieldPick': 'Show a field\u2026',
    'ftype.text': 'Text', 'ftype.number': 'Number', 'ftype.date': 'Date', 'ftype.select': 'List', 'ftype.checkbox': 'Checkbox',
    'deps.title': 'Predecessors',
    'deps.addPlaceholder': 'Search a task by name\u2026',
    'deps.saveFirst': 'Save the card before linking it to other tasks.',
    'deps.hint': 'Type and lag in working days (negative = overlap). Applied when the card is saved.',
    'deps.successors': 'Successors',
    'deps.addSuccessor': 'Search a task by name\u2026',
    'deps.inherited': 'Links set on a parent task (edit them from its card)',
    'deps.via': 'via \u201C{title}\u201D',
    'deps.missing': 'task not found',
    'deps.remove': 'Delete this link',
    'deps.edit': 'Edit type and lag',
    'deps.addPred': 'Add a predecessor',
    'deps.addSucc': 'Add a successor',
    'deps.editDone': 'Done editing',
    'deps.lag': 'Lag (days)',
    'deps.lagShort': '{n} d',
    'deps.noMatch': 'No planned task matches (not itself, its parent or subtasks, nor a link that would create a loop).',
    'sort.title': 'Card order',
    'sort.priority': 'Sort: priority',
    'sort.due': 'Sort: due date',
    'sort.order': 'Sort: manual order',
    'task.new': '+ New card',
    'template.saveTitle': 'Copy this card and its subtasks as a template, reusable in this project',
    'template.saved': 'Template "{title}" saved ({n} task(s)).',
    'template.pick': 'Template',
    'template.option': '{title} ({n} tasks)',
    'template.only': 'Save only as a template (no card created)',
    'template.onlyTitle': 'The template will show in the "Template" list of the next cards; no card is added to the project.',
    'template.removeThis': 'Remove this template',
    'template.create': 'Create template',
    'template.confirmRemove': 'Remove the template "{title}"? Cards already created from it do not change.',
    'template.removed': 'Template "{title}" removed.',
    'template.created': '"{title}" created from the template ({n} task(s)).',
    'template.clear': 'No template',
    'template.search': 'Search templates\u2026',
    'taskMenu.title': 'More actions',
    'taskMenu.pick': 'Start from a template\u2026',
    'taskMenu.save': 'Save as template\u2026',
    'taskMenu.apply': 'Apply a template\u2026',
    'taskMenu.manage': 'Project templates\u2026',
    'templates.title.pick': 'Start from a template',
    'templates.title.apply': 'Apply a template',
    'templates.title.save': 'Save as template',
    'templates.title.manage': 'Project templates',
    'templates.hint.pick': 'The template pre-fills the card; its subtasks are created with it.',
    'templates.hint.apply': 'The template\\'s subtasks are added under this card, dated from its start.',
    'templates.hint.save': '"{title}" and its subtasks become a new template, or replace an existing one.',
    'templates.hint.manage': '"Edit" opens the template in the Templates space: Kanban, Gantt and cards, as in the project.',
    'templates.saveNew': '+ New template "{title}"',
    'templates.replace': 'Replace',
    'templates.edit': 'Edit',
    'templates.count': '{n} tasks',
    'templates.single': '1 task',
    'templates.none': 'No template in this project yet.',
    'templates.noMatch': 'No template matches.',
    'templates.confirmReplace': 'Replace the content of the template "{template}" with "{title}" and its subtasks? Cards already created from it do not change.',
    'templates.replaced': 'Template "{template}" replaced ({n} task(s)).',
    'templates.applied': '{n} subtask(s) added under "{title}".',
    'templates.noChildren': '"{title}" has no subtasks to add.',
    'templates.banner': 'You are editing this project\\'s templates. These tasks are neither in the project nor in Google Tasks: "Template" on a new card makes a copy.',
    'templates.back': 'Back to the project',
    'templates.new': '+ New template',
    'task.newTitle': 'New card',
    'task.created': 'Card created.',
    'task.saved': 'Card saved.',
    'task.notified': 'Card saved; e-mail sent to {list}.',
    'task.unnotified': 'Card saved, but the e-mail to {list} was not sent.',
    'mailAuth.text': 'Your account has not yet allowed MyAssistant to send e-mails. Click \xAB Allow sending e-mails \xBB, accept Google\\'s screen (you can tick everything), then try again.',
    'mailAuth.button': 'Allow sending e-mails',
    'mailAuth.close': 'Close',
    'task.unknownCard': 'This card no longer exists in the project.',
    'task.deleted': 'Card deleted.',
    'task.deleteConfirm': 'Delete "{title}"?',
    'task.deleteConfirmBranch': 'Delete "{title}" and its {n} subtasks?',
    'task.moved': '"{title}" \u2192 {state}',
    'task.root': '\u2014 None (level 1) \u2014',
    'task.empty': 'No cards',
    'task.drillHint': '"{title}": its subtasks as cards.',
    'task.subtaskCount': '{done}/{total} subtasks done',
    'task.lateOutside': '{n} late subtask(s) outside the plan',
    'task.inPlanning': 'In the plan',
    'task.milestone': 'Milestone',
    'task.hasDescription': 'Has a description',
    'task.closeParent': 'All subtasks of "{title}" are done. Mark it done too?',
    'planning.cascadeOn': 'Adding to the plan also adds: {list}. Continue?',
    'planning.cascadeOff': 'Removing from the plan also removes: {list}. Continue?',
    'planning.rollup': 'Computed from subtasks in the plan: {start} \u2192 {end}, {progress}%.',
    'planning.rollupOutside': '{n} open subtask(s) outside the plan.',
    'form.state': 'Status',
    'form.priority': 'Priority',
    'form.due': 'Due date',
    'form.dates': 'Dates',
    'form.planning': 'Planning', 'form.lockedShort': '\u{1F512}', 'form.progressShort': 'Progress',
    'form.move': 'Move\u2026', 'form.moveTitle': 'Change the parent card',
    'add.fields': 'Add fields', 'add.subtask': 'Add a subtask', 'add.deps': 'Add dependencies', 'add.link': 'Attach a link', 'add.repeat': 'Repeat the task',
    'dates.prevMonth': 'Previous month', 'dates.nextMonth': 'Next month',
    'dates.duration': 'Duration', 'dates.workdays': 'working days',
    'dates.days': '{n} d', 'dates.daysLong': '{n} working days', 'dates.dayLong': '1 working day',
    'dates.repeat': 'Repeat\u2026', 'dates.milestone': 'Milestone',
    'dates.today': 'Today', 'dates.tomorrow': 'Tomorrow', 'dates.endOfWeek': 'End of week',
    'dates.nextWeek': 'Next week', 'dates.twoWeeks': 'In 2 weeks', 'dates.endOfMonth': 'End of month',
    'dates.clear': 'Clear',
    'form.owner': 'Owners',
    'form.tags': 'Tags',
    'form.parent': 'Parent card',
    'form.nature': 'Type',
    'form.recurrence': 'Recurrence',
    'recurrence.none': 'None',
    'recurrence.Daily': 'Daily',
    'recurrence.Weekly': 'Weekly',
    'recurrence.Monthly': 'Monthly',
    'recurrence.everyDaily': 'Every \u2026 working days',
    'recurrence.everyWeekly': 'Every \u2026 weeks',
    'recurrence.everyMonthly': 'Every \u2026 months',
    'recurrence.start': 'Starting on',
    'recurrence.duration': 'Duration of each occurrence (d)',
    'recurrence.endAfter': 'End after',
    'recurrence.occurrences': 'occurrences',
    'recurrence.endBy': 'End by',
    'recurrence.days': 'Mo,Tu,We,Th,Fr,Sa,Su',
    'recurrence.hint': 'Like MS Project: each occurrence becomes a dated sub-task ("Title 1", "Title 2"\u2026), 100 at most. Editing the series regenerates the ones not started yet. Google Tasks only gets the ones due in the next 7 days.',
    'recurrence.occurrenceOf': 'Occurrence {n} of the series "{title}".',
    'recurrence.legacy': 'Old recurrence "{frequency}": pick a pattern to generate the occurrences.',
    'recurrence.saved': '{n} occurrence(s) in the series.',
    'form.inPlanning': 'In the plan (shown in the Gantt)',
    'form.start': 'Start',
    'menu.language': 'Language',
    'gantt.rescheduled': '{count} dependent task(s) pushed back.',
    'versions.title': 'Versions and history',
    'versions.freezeHint': 'Saves the dates, progress and links of the planned tasks in the workbook\\'s "Versions" tab.',
    'versions.namePlaceholder': 'Version name (e.g. Steering baseline)',
    'versions.notePlaceholder': 'Description (optional)',
    'versions.freeze': 'Create version',
    'versions.create': 'Create a version',
    'versions.cancel': 'Cancel',
    'versions.close': 'Close',
    'versions.none': 'No frozen version yet.',
    'versions.loading': 'Loading\u2026',
    'versions.colName': 'Name',
    'versions.colModified': 'Modified',
    'versions.current': 'Current planning',
    'versions.currentMeta': 'editable',
    'versions.showChanges': 'Show changes',
    'versions.since': 'Since "{name}"',
    'versions.more': '\u2026 and {n} more',
    'versions.compareDetail': 'Compare in detail',
    'versions.compare': 'Compare',
    'versions.compareTitle': 'Pick two entries to compare: the Base, then the Target',
    'versions.pickBase': 'Click the Base (blue).',
    'versions.pickTarget': 'Click the Target (red).',
    'versions.open': 'Open',
    'versions.compareWith': 'Compare (Base: "{name}")',
    'versions.base': 'Base',
    'versions.target': 'Target',
    'versions.swap': 'Reverse',
    'versions.swapTitle': 'Swap Base and Target',
    'versions.stop': 'Stop comparing',
    'versions.listAll': 'List all tasks',
    'versions.summary': 'Project end {shift} d \xB7 {slipped} finishing later \xB7 {added} added \xB7 {removed} removed',
    'versions.noDiff': 'No difference.',
    'versions.tabDiff': 'Differences',
    'versions.tabSlips': 'Slips',
    'slips.summary': 'Project end {shift} d \xB7 {count} task(s) finishing later \xB7 {own} d own, {inherited} d knock-on',
    'slips.own': '{n} d own',
    'slips.inherited': '{n} d knock-on',
    'slips.pushedBy': 'pushed by "{name}"',
    'slips.postponed': '{n} postponement(s)',
    'slips.blocked': 'blocked {n} d',
    'slips.waiting': 'waiting {n} d',
    'slips.none': 'No task finishes later than in the Base.',
    'slips.loading': 'Reading the activity\u2026',
    'slips.legend': 'Solid: own slip \xB7 hatched: knock-on (pushed by a predecessor)',
    'slips.hint': 'Click: locate the task in the Gantt \xB7 double-click: open the card',
    'versions.diff.changed': 'different dates',
    'versions.diff.base': 'only in the Base',
    'versions.diff.target': 'only in the Target',
    'versions.diff.same': 'identical',
    'versions.diff.moved': 'moved in the tree',
    'versions.days': 'd',
    'versions.notShown': 'This task is not in the Gantt shown.',
    'versions.sameVersion': 'Pick two different entries.',
    'versions.frozen': 'Version "{name}" created ({count} tasks).',
    'form.end': 'End (deadline)',
    'form.duration': 'Duration (d)',
    'form.durationTitle': 'The project\\'s working days, start and end included, like the Gantt "Days" column. Changing the duration recomputes the end, and the other way round.',
    'form.progress': 'Progress %',
    'form.milestone': 'Milestone',
    'form.locked': '\u{1F512} Locked in the Gantt',
    'form.lockedTitle': 'A locked task can no longer be dragged or resized in the Gantt. A milestone follows its links like a task unless it is locked.',
    'form.description': 'Description',
    'form.links': 'Links',
    'form.subtasks': 'Subtasks',
    'placeholder.title': 'Card title',
    'placeholder.description': 'Context, goal, definition of done\u2026',
    'placeholder.owner': 'Name or email\u2026',
    'picker.search': 'Search\u2026',
    'picker.searchTag': 'Existing or new tag\u2026',
    'picker.searchType': 'Type\u2026',
    'picker.noMatch': 'No match',
    'owner.searching': 'Searching the directory\u2026',
    'owner.noMatch': 'Nobody found: press Enter to add as free text.',
    'owner.noEmail': 'No email: not a directory person',
    'links.add': 'Add a link',
    'links.addButton': 'Add',
    'links.urlPlaceholder': 'https://\u2026',
    'links.titlePlaceholder': 'Title (optional)',
    'links.rename': 'Rename',
    'links.remove': 'Remove',
    'links.invalid': 'The link must start with http:// or https://.',
    'links.noUrl': 'no link',
    'links.more': '{n} more link(s)',
    'source.open': 'Open the original item',
    'source.link': 'Origin',
    'source.account': 'Google account: {email}',
    'source.tasksOf': '{name}\\'s Tasks',
    'activity.title': 'Activity',
    'activity.placeholder': 'Write a comment\u2026',
    'activity.send': 'Comment',
    'activity.empty': 'Nothing yet.',
    'activity.loading': 'Loading\u2026',
    'activity.edit': 'Edit',
    'activity.delete': 'Delete',
    'activity.deleteConfirm': 'Delete this comment?',
    'activity.edited': '(edited)',
    'activity.created': 'created the card',
    'activity.deleted': 'deleted the card',
    'activity.changed': 'changed {field}: {before} \u2192 {after}',
    'activity.set': 'set {field} to {after}',
    'activity.cleared': 'cleared {field}',
    'activity.saveFirst': 'Activity shows up once the card is created.',
    'activity.tabComments': 'Comments', 'activity.tabChanges': 'Activity', 'activity.tabAll': 'All',
    'activity.noComments': 'No comments yet.', 'activity.noChanges': 'No changes yet.',
    'field.title': 'the title', 'field.state': 'the status', 'field.priority': 'the priority', 'field.owner': 'the owners',
    'field.due': 'the due date', 'field.start': 'the start', 'field.end': 'the end', 'field.parentId': 'the parent card',
    'field.inPlanning': '"in the plan"', 'field.milestone': '"milestone"', 'field.locked': '"locked"',
    'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done',
    'priority.P0': 'P0 \xB7 critical', 'priority.P1': 'P1 \xB7 high', 'priority.P2': 'P2 \xB7 normal', 'priority.P3': 'P3 \xB7 low',
    'action.delete': 'Delete',
    'action.removeFromProject': 'Remove from project',
    'action.removeFromProjectTitle': 'Removes the card without touching the task in Google Tasks; it will not be imported again.',
    'task.removeConfirm': 'Remove "{title}" from the project? The task stays in Google Tasks and will not be imported again.',
    'task.removed': 'Card removed from the project; the task stays in Google Tasks.',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'action.create': 'Create',
    'admin.tooltip': 'Administration',
    'readonly.banner': 'Read-only: you are a viewer of this project.',
    'embed.open': 'Open in MyAssistant \u2197',
    'toast.loading': 'Loading\u2026',
    'busy.loading': 'Loading\u2026',
    'busy.saving': 'Saving\u2026',
    'toast.error': 'Error: {message}',
    'boot.reload': 'Reload the app',
    'gantt.unavailable': 'The Gantt could not load (library blocked?).',
    'view.network': 'Graph',
    'view.networkTitle': 'Dependencies between planned tasks, critical path in red',
    'view.dashboard': 'Dashboard',
    'view.dashboardTitle': 'Counters and grouped progress, to prepare a report',
    'gtasks.pushed': '{count} sent to Google Tasks.',
    'gtasks.inbox': '{count} task(s) to sort.',
    'inbox.title': 'To sort',
    'inbox.tooltip': 'Google Tasks to file into a project',
    'inbox.hint': 'Tasks from your Google Tasks lists that no project knows yet. File them into a project (and a lot), or attach them to a task that already exists: they stay linked to Google Tasks.',
    'inbox.loading': 'Reading your Google Tasks lists\u2026',
    'inbox.empty': 'Nothing to sort.',
    'inbox.noLot': '\u2014 no lot \u2014',
    'inbox.file': 'File',
    'inbox.dismiss': 'Ignore',
    'inbox.dismissTitle': 'Stop offering it here (it stays in Google Tasks)',
    'inbox.filed': 'Filed in {project}.',
    'inbox.attach': 'Attach\u2026',
    'inbox.attachTitle': 'Link it to a task that already exists in the chosen project, instead of creating one',
    'inbox.attachSearch': 'Search the existing task\u2026',
    'inbox.attachNone': 'No free open task in this project.',
    'inbox.attached': 'Attached to \xAB {title} \xBB.',
    'inbox.attachedCopy': 'Attached to \xAB {title} \xBB; its copy in the MyAssistant list was deleted.',
    'activity.gtaskLinked': 'attached the Google task \xAB {title} \xBB',
    'inbox.noProject': 'You are not an editor of any project: nothing can be filed.',
    'gtasks.toolbar': 'Google Tasks',
    'gtasks.toolbarTitle': 'Sync your Google Tasks, then sort what arrives',
    'admin.button': 'Admin',
    'help.tooltip': 'Help: user guide (? key)',
    'help.menu': 'Help',
    'help.title': 'User guide',
    'help.newTab': 'Open in a new tab',
    'releases.title': 'What\\'s new',
    'releases.badge': 'New since your last visit',
    'inbox.importedTitle': 'Imported into a project',
    'inbox.importedHint': 'Tasks from lists named after a project, filed by this sync. \xAB Ignore \xBB removes them from the project without touching them in Google; they then move to \xAB To sort \xBB, to file them into another project.',
    'gtasks.syncing': 'Syncing\u2026',
    'gtasks.auto': 'Automatic Google Tasks sync (every 30 min, weekdays 7am-8pm)',
    'gtasks.autoOn': 'Automatic sync on.',
    'gtasks.autoOff': 'Automatic sync off.',
    'gtasks.done': '{created} imported, {closed} closed, {reopened} reopened.',
    'gtasks.ignored': 'Lists without a project: {list}.',
    'gtasks.ambiguous': 'Lists matching several projects: {list}.',
    'task.deletedGoogle': '{n} Google Tasks task(s) deleted too.',
    'task.leftGoogle': '{n} Google Tasks task(s) from other accounts are left for their owners to delete.'
  }
};

let currentLang = readStored(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function readStored(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function writeStored(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* stockage indisponible : sans effet */ }
}

function t(key, vars) {
  const table = STRINGS[currentLang] || STRINGS.fr;
  let s = table[key] !== undefined ? table[key] : (STRINGS.fr[key] !== undefined ? STRINGS.fr[key] : key);
  Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
  applyHelpLang();
}

function setLang(lang) {
  currentLang = lang;
  writeStored(LANG_STORAGE_KEY, lang);
  applyTranslations();
  fillStateSelect();
  if (ganttMounted) unmountGantt(); // le Gantt prend sa langue au montage
  if (networkMounted) unmountNetwork(); // le graphe aussi
  if (dashboardMounted) unmountDashboard(); // et le tableau de bord
  if (board) { renderSpace(); renderFilters(); render(); }
  if (currentTask && document.getElementById('taskModal').classList.contains('active')) renderActivity();
}

// --- Appels serveur -------------------------------------------------------------

// Sheets r\xE9pond souvent en plusieurs secondes : une pastille signale chaque appel en cours
// (\xAB Enregistrement\u2026 \xBB d\xE8s qu'une \xE9criture attend), et quitter la page pendant une \xE9criture
// demande confirmation (au mieux : le bac \xE0 sable Apps Script peut ne pas relayer l'alerte).
const SILENT_CALLS = ['searchPeople', 'getCurrentUser'];
const pendingCalls = { read: 0, write: 0 };
let busyTimer = null;
function trackCall(name, delta) {
  if (SILENT_CALLS.indexOf(name) >= 0) return;
  pendingCalls[/^(get|list|check)/.test(name) ? 'read' : 'write'] += delta;
  clearTimeout(busyTimer);
  const el = document.getElementById('busyIndicator');
  const overlay = document.getElementById('loadingOverlay');
  const covered = overlay && overlay.classList.contains('visible') && !pendingCalls.write;
  if ((!pendingCalls.read && !pendingCalls.write) || covered) { el.hidden = true; return; }
  // Court d\xE9lai avant d'appara\xEEtre : une r\xE9ponse rapide ne fait pas clignoter la pastille.
  busyTimer = setTimeout(() => {
    document.getElementById('busyLabel').textContent = t(pendingCalls.write ? 'busy.saving' : 'busy.loading');
    el.hidden = false;
  }, el.hidden ? 300 : 0);
}
window.addEventListener('beforeunload', e => {
  if (!pendingCalls.write) return;
  e.preventDefault();
  e.returnValue = '';
});

/** Bouton dont l'action attend le serveur : d\xE9sactiv\xE9 (pas de double envoi) et un spinner. */
function setBusy(btn, on) {
  btn.disabled = !!on;
  btn.classList.toggle('is-busy', !!on);
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
}

/** google.script.run en promesse : run('getBoard', code) appelle api_getBoard(code). */
function run(name) {
  const args = Array.prototype.slice.call(arguments, 1);
  trackCall(name, 1);
  return new Promise((resolve, reject) => {
    const settle = fn => value => { trackCall(name, -1); fn(value); };
    const runner = google.script.run.withSuccessHandler(settle(resolve)).withFailureHandler(settle(reject));
    runner['api_' + name].apply(runner, args);
  });
}

function failure(err) {
  const message = (err && err.message) || String(err);
  const link = mailAuthLink(message);
  if (link !== null) { showMailAuth(link); return; }
  showToast(t('toast.error', { message }), true);
}

/** Responsables non pr\xE9venus faute d'autorisation : le bandeau le dit et propose de l'accorder. */
function reportUnsentMails(res) {
  if (!res || !res.mailAuthError) return false;
  showMailAuth(mailAuthLink(res.mailAuthError), t('task.unnotified', { list: (res.unnotified || []).join(', ') }));
  return true;
}

// --- Autorisation d'envoyer des e-mails -------------------------------------------
// Le serveur joint \`[mail-auth:URL]\` \xE0 son message quand le compte connect\xE9 n'a
// pas encore accord\xE9 l'envoi d'e-mails : on en fait un bandeau avec un bouton
// qui ouvre l'\xE9cran de consentement Google (service/notify.ts).

const MAIL_AUTH_RE = /\\[mail-auth:([^\\]\\s]*)\\]/;

/** Lien d'autorisation contenu dans un message du serveur, ou null. */
function mailAuthLink(message) {
  const m = MAIL_AUTH_RE.exec(String(message || ''));
  return m ? m[1] : null;
}

function showMailAuth(url, lead) {
  let box = document.getElementById('mailAuth');
  if (!box) {
    box = document.createElement('div');
    box.id = 'mailAuth';
    box.className = 'mail-auth';
    box.setAttribute('role', 'alert');
    document.body.appendChild(box);
  }
  box.innerHTML = '<p>' + escapeHtml((lead ? lead + ' ' : '') + t('mailAuth.text')) + '</p>'
    + '<div class="mail-auth-actions">'
    + (url ? '<a class="mail-auth-go" target="_blank" rel="noopener" href="' + escapeHtml(url) + '">' + escapeHtml(t('mailAuth.button')) + '</a>' : '')
    + '<button type="button" class="mail-auth-close">' + escapeHtml(t('mailAuth.close')) + '</button></div>';
  box.querySelector('.mail-auth-close').addEventListener('click', () => box.remove());
}

// --- \xC9tat -----------------------------------------------------------------------

const STATES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'];
const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };
const RECURRENCE_PATTERNS = ['Daily', 'Weekly', 'Monthly'];
const CHOICE_DEFAULTS = {
  type: ['Email', 'Meeting', 'Presentation', 'Files update']
};

let sessionInfo = null;
let me = '';
let currentCode = '';
let board = null;
let tree = { byId: new Map(), children: new Map(), roots: [] };
let currentView = 'kanban';
/** Espace \xAB Mod\xE8les \xBB : les vues et la fiche travaillent sur les mod\xE8les du projet (D-034). */
let templateSpace = false;
let ganttMounted = false;
let networkMounted = false;
let dashboardMounted = false;
let draggedId = null;
/** Cartes d\xE9pli\xE9es une \xE0 une en mode repli\xE9 (clic sur le compteur). */
const openedCards = new Set();

const prefs = loadPrefs();
// Int\xE9gration (Google Sites\u2026) : une seule vue, sans en-t\xEAte ni \xE9criture, pr\xE9f\xE9rences intactes.
const EMBED = typeof BOOT !== 'undefined' && !!BOOT.embed;
const URL_VIEW = (typeof BOOT !== 'undefined' && BOOT.view) || '';
if (URL_VIEW && !EMBED) prefs.view = URL_VIEW;
// \`&niveaux=\`, \`&zoom=\`, \`&couleur=\`, \`&critique=\`, \`&grille=\` : pr\xE9sentation du premier Gantt affich\xE9
// seulement, l'utilisateur garde la main ensuite.
let urlGantt = typeof BOOT !== 'undefined' ? bootGantt() : {};
// \`&recherche=\` et \`&filtres=\` (lien \xAB Partager \xBB) : appliqu\xE9s \xE0 l'ouverture du projet de l'URL.
let urlFilters = typeof BOOT !== 'undefined' && (BOOT.search || (BOOT.query && BOOT.query.length))
  ? { search: String(BOOT.search || ''), rows: (BOOT.query || []).slice() } : null;
const filters = emptyFilters();

/** Filtres vides ; seule source de leur forme (un champ texte remis \xE0 [] cassait le chargement). */
function emptyFilters() {
  return { search: '', rows: [] };
}

/** R\xE9glages du Gantt pass\xE9s dans l'URL ; absents : ceux retenus par le navigateur. */
function bootGantt() {
  return { level: BOOT.level, zoom: BOOT.zoom || '', colorBy: BOOT.colorBy || '', critical: BOOT.critical, grid: BOOT.grid };
}

function clearFilters() {
  Object.assign(filters, emptyFilters());
  document.getElementById('filterSearch').value = '';
}

function loadPrefs() {
  try {
    const p = JSON.parse(readStored(PREFS_KEY) || '{}');
    return { subtaskMode: p.subtaskMode || 'collapsed', sort: p.sort || 'priority', view: p.view || 'kanban', project: p.project || '', cfHideEmpty: !!p.cfHideEmpty, cfClosed: !!p.cfClosed, activityFeed: p.activityFeed || 'comments' };
  } catch (e) {
    return { subtaskMode: 'collapsed', sort: 'priority', view: 'kanban', project: '', cfHideEmpty: false, cfClosed: false, activityFeed: 'comments' };
  }
}

function savePrefs() {
  writeStored(PREFS_KEY, JSON.stringify(prefs));
}

function canEdit() {
  return !EMBED && !!(board && board.project && board.project.role !== 'viewer');
}

/** Dernier argument des appels sur les t\xE2ches : l'espace o\xF9 ils s'appliquent. */
function space() {
  return templateSpace ? 'templates' : '';
}

// --- Arbre (m\xEAmes r\xE8gles que model/tree.ts) -------------------------------------

function buildTree(tasks) {
  const byId = new Map();
  tasks.forEach(task => byId.set(task.id, task));
  const children = new Map();
  const roots = [];
  tasks.forEach(task => {
    let parent = task.parentId && byId.get(task.parentId);
    // Boucle ou parent supprim\xE9 : la t\xE2che remonte \xE0 la racine.
    for (let p = parent, guard = 0; p && guard < 10; p = byId.get(p.parentId), guard++) {
      if (p.id === task.id) { parent = null; break; }
    }
    if (parent) {
      if (!children.has(parent.id)) children.set(parent.id, []);
      children.get(parent.id).push(task);
    } else {
      roots.push(task);
    }
  });
  return { byId, children, roots };
}

function kids(id) {
  return tree.children.get(id) || [];
}

function parentOf(task) {
  const p = task && task.parentId ? tree.byId.get(task.parentId) : null;
  return p && kids(p.id).indexOf(task) >= 0 ? p : null;
}

function ancestorsOf(task) {
  const out = [];
  for (let p = parentOf(task); p && out.length < 10; p = parentOf(p)) out.unshift(p);
  return out;
}

function descendantsOf(id) {
  const out = [];
  const walk = x => kids(x).forEach(c => { out.push(c); walk(c.id); });
  walk(id);
  return out;
}

function depthOf(task) {
  return ancestorsOf(task).length + 1;
}

function heightOf(id) {
  const k = kids(id);
  return k.length ? 1 + Math.max.apply(null, k.map(c => heightOf(c.id))) : 1;
}

function isDone(task) {
  return task.state === 'Done';
}

// --- D\xE9marrage ------------------------------------------------------------------

// Juste apr\xE8s l'\xE9cran d'autorisation de Google, le premier appel au serveur
// \xE9choue parfois, le temps que l'accord soit pris en compte : on r\xE9essaie
// quelques secondes plus tard au lieu d'obliger \xE0 recharger la page.
const BOOT_RETRIES = 3;

function runAtBoot(name, retries) {
  return run(name).catch(err => {
    if (!retries) throw err;
    const wait = 1000 * (BOOT_RETRIES - retries + 1);
    return new Promise(resolve => setTimeout(resolve, wait)).then(() => runAtBoot(name, retries - 1));
  });
}

/** Si l'ouverture \xE9choue malgr\xE9 tout : un bouton qui recharge l'appli sur le m\xEAme projet. */
function reloadButton() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return [];
  const code = BOOT.project ? (base.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(BOOT.project) : '';
  return [{ label: t('boot.reload'), href: base + code }];
}

function boot() {
  showBuildVersion();
  if (EMBED) setupEmbed();
  applyTranslations();
  fillStateSelect();
  wireEvents();
  document.getElementById('subtaskMode').value = prefs.subtaskMode;
  document.getElementById('sortSelect').value = prefs.sort;
  runAtBoot('getSession', BOOT_RETRIES).then(onSession, err => showEmpty(err.message || String(err), reloadButton()));
  run('getCurrentUser').then(showUserBadge, () => undefined);
  wireUserMenu();
  wireHelp();
  wireReleases();
}

function onSession(s) {
  sessionInfo = s;
  me = s.email;
  if (document.getElementById('userBadge').hidden && s.email) showUserBadge({ email: s.email, name: '', photoUrl: '' });
  showAdminLink();
  showTasksControls(s);
  // Installer fait de soi l'administrateur : seulement pour qui a d\xE9ploy\xE9 le script (rev\xE9rifi\xE9 c\xF4t\xE9 serveur).
  if (s.setupStep && !s.canInstall) { showEmpty(t('setup.notAllowed')); return; }
  if (s.setupStep === 'workbook') { showSetup(); return; }
  if (s.setupError) {
    showEmpty(s.setupError, s.setupStep === 'users' ? [{ label: t('setup.install'), onClick: btn => handleInstall(btn) }] : []);
    return;
  }
  fillProjectSelect();
  if (!s.projects.length) {
    const admin = s.globalRole === 'admin';
    showEmpty(t(admin ? 'project.noneAdmin' : 'project.none'), admin && adminUrl() ? [{ label: t('project.openAdmin'), href: adminUrl() }] : []);
    return;
  }
  const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
  const known = code => s.projects.some(p => p.code === code);
  if (wanted && !known(wanted)) showToast(t('project.unknown', { code: wanted }), true);
  const code = known(wanted) ? wanted : known(prefs.project) ? prefs.project : s.projects[0].code;
  // \`&carte=ID\` (lien de l'e-mail envoy\xE9 au responsable) ouvre cette carte une fois le tableau charg\xE9.
  const card = !EMBED && code === wanted ? String((typeof BOOT !== 'undefined' && BOOT.card) || '') : '';
  // Le compte \xAB \xC0 trier \xBB attend le tableau : il lit toutes les listes Google et ne doit pas le retarder.
  const initial = code === wanted ? urlFilters : null;
  urlFilters = null;
  openProject(code, initial).then(() => {
    if (card && board && board.project.code === code) {
      if (tree.byId.has(card)) openTask(card);
      else showToast(t('task.unknownCard'), true);
    }
    if (!EMBED && isTasksEditor(s)) refreshInboxCount();
  });
}

/** Build d\xE9ploy\xE9 (commit et date du bundle), pour v\xE9rifier qu'on a coll\xE9 le bon. */
function showBuildVersion() {
  const sha = typeof BOOT !== 'undefined' && BOOT.build ? String(BOOT.build) : '';
  const date = typeof BOOT !== 'undefined' && BOOT.buildDate ? String(BOOT.buildDate) : '';
  document.querySelectorAll('.build-version').forEach(el => {
    el.textContent = sha ? 'Build ' + sha + (date ? ' \xB7 ' + date.slice(0, 10) : '') : '';
    el.title = date ? date.replace('T', ' ').slice(0, 16) + ' UTC' : '';
  });
}

/** Mode int\xE9gr\xE9 : l'en-t\xEAte dispara\xEEt, un lien discret ouvre l'appli compl\xE8te dans un onglet. */
function setupEmbed() {
  document.body.classList.add('embed');
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base) return;
  const link = document.createElement('a');
  link.id = 'embedOpen';
  link.className = 'embed-open';
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('data-i18n', 'embed.open');
  document.body.appendChild(link);
}

function updateEmbedLink() {
  const link = document.getElementById('embedOpen');
  if (!link) return;
  // Le cadre ne change ni ses filtres ni son Gantt : ceux de son URL suffisent.
  const url = viewUrl(currentView, bootGantt(), false);
  if (url) link.href = url;
}

const URL_ZOOMS = { day: 'jour', week: 'semaine', month: 'mois', quarter: 'trimestre', year: 'annee' };
const URL_COLORS = { lot: 'lot', tag: 'tag', owner: 'porteur', state: 'statut', priority: 'criticite' };

/** Recherche avanc\xE9e en lignes \`[liaison, champ, op\xE9rateur, valeur, valeur2]\`, sans les vides de fin (lu par parseQueryRows). */
function queryParam(rows) {
  return JSON.stringify(rows.map(row => {
    const out = [row.join === 'or' ? 'or' : 'and', row.field, row.op, row.value, row.value2 || ''];
    while (out.length > 3 && (out[out.length - 1] === '' || out[out.length - 1] === undefined)) out.pop();
    return out;
  }));
}

/**
 * Lien qui rouvre le projet sur cette vue, avec la recherche, la recherche avanc\xE9e et
 * les r\xE9glages du Gantt (\`gantt\` : ceux de ProjectsGantt.settings()) ; \`embed\` pour un site.
 */
function viewUrl(view, gantt, embed) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  if (!base || !currentCode) return '';
  const p = [['projet', currentCode], ['vue', view === 'network' ? 'graphe' : view === 'dashboard' ? 'tableau' : view]];
  const g = gantt || {};
  if (view === 'gantt') {
    if (URL_ZOOMS[g.zoom]) p.push(['zoom', URL_ZOOMS[g.zoom]]);
    if (typeof g.level === 'number') p.push(['niveaux', g.level === 0 ? 'tous' : String(g.level)]);
    if (URL_COLORS[g.colorBy]) p.push(['couleur', URL_COLORS[g.colorBy]]);
    if (typeof g.critical === 'boolean') p.push(['critique', g.critical ? '1' : '0']);
    if (typeof g.grid === 'boolean') p.push(['grille', g.grid ? '1' : '0']);
  }
  if (filters.search.trim()) p.push(['recherche', filters.search.trim()]);
  const rows = activeRows();
  if (rows.length) p.push(['filtres', queryParam(rows)]);
  if (embed) p.push(['embed', '1']);
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + p.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}

/** Google Tasks ne sert qu'\xE0 qui est \xE9diteur ou admin d'au moins un projet (rev\xE9rifi\xE9 c\xF4t\xE9 serveur). */
function isTasksEditor(s) {
  return !s.setupError && s.projects.some(p => p.role === 'admin' || p.role === 'editor');
}

function showTasksControls(s) {
  const on = isTasksEditor(s);
  document.getElementById('btnSyncToolbar').hidden = !on;
  document.getElementById('autoSyncRow').hidden = !on;
}

/** \`source\` : lien d'un classeur existant ; vide, le classeur central est cr\xE9\xE9 (ou celui d\xE9j\xE0 configur\xE9 est pr\xE9par\xE9). */
function handleInstall(btn, source) {
  const label = btn.textContent;
  setBusy(btn, true);
  btn.textContent = t('setup.installing');
  run('install', source || '').then(s => { showToast(t('setup.done')); onSession(s); }, err => { setBusy(btn, false); btn.textContent = label; failure(err); });
}

const SETUP_ICONS = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg>',
  create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><path d="M14 3v6h6"></path><path d="M12 12v6"></path><path d="M9 15h6"></path></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"></path></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>'
};

/** Premier lancement : aucun classeur central configur\xE9. */
function showSetup() {
  showEmpty('');
  const box = document.getElementById('emptyState');
  const steps = ['setup.step1', 'setup.step2', 'setup.step3']
    .map((k, i) => \`<li class="\${i === 0 ? 'active' : ''}"><span class="setup-step-num">\${i + 1}</span>\${escapeHtml(t(k))}</li>\`).join('');
  box.innerHTML = \`
    <div class="setup-card">
      <div class="setup-head">
        <span class="setup-logo">\${SETUP_ICONS.logo}</span>
        <div>
          <div class="setup-eyebrow">\${escapeHtml(t('setup.eyebrow'))}</div>
          <h2 class="setup-title">\${escapeHtml(t('setup.welcome'))}</h2>
        </div>
      </div>
      <p class="setup-intro">\${escapeHtml(t('setup.intro'))}</p>
      <ol class="setup-steps">\${steps}</ol>
      <div class="setup-options">
        <section class="setup-option recommended">
          <div class="setup-option-head"><span class="setup-option-icon">\${SETUP_ICONS.create}</span><span class="setup-badge">\${escapeHtml(t('setup.recommended'))}</span></div>
          <h3>\${escapeHtml(t('setup.createTitle'))}</h3>
          <p>\${escapeHtml(t('setup.createText'))}</p>
          <button type="button" class="btn-primary" id="setupCreate">\${escapeHtml(t('setup.create'))}</button>
        </section>
        <section class="setup-option">
          <div class="setup-option-head"><span class="setup-option-icon">\${SETUP_ICONS.link}</span></div>
          <h3>\${escapeHtml(t('setup.existingTitle'))}</h3>
          <p>\${escapeHtml(t('setup.existingText'))}</p>
          <input type="url" id="setupLink" placeholder="\${escapeHtml(t('setup.existingPlaceholder'))}">
          <button type="button" class="btn-secondary" id="setupUse">\${escapeHtml(t('setup.useExisting'))}</button>
        </section>
      </div>
      <p class="setup-footer">\${SETUP_ICONS.shield}<span>\${escapeHtml(t('setup.footer'))}</span></p>
    </div>\`;
  box.classList.add('setup');
  const input = document.getElementById('setupLink');
  const use = document.getElementById('setupUse');
  document.getElementById('setupCreate').addEventListener('click', e => handleInstall(e.currentTarget));
  use.addEventListener('click', () => { if (input.value.trim()) handleInstall(use, input.value.trim()); else input.focus(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') use.click(); });
}

function adminUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=admin' : '';
}

/** L'administration sert \xE0 un admin de l'app ou d'au moins un projet. */
function showAdminLink() {
  const link = document.getElementById('adminLink');
  const url = adminUrl();
  const manages = sessionInfo && (sessionInfo.globalRole === 'admin' || sessionInfo.projects.some(p => p.role === 'admin'));
  link.hidden = !(url && manages);
  if (url) link.href = url;
}

function fillProjectSelect() {
  const select = document.getElementById('projectSelect');
  select.innerHTML = sessionInfo.projects.map(p => \`<option value="\${escapeHtml(p.code)}">\${escapeHtml(p.name || p.code)} (\${escapeHtml(p.code)})</option>\`).join('');
  select.hidden = !sessionInfo.projects.length;
  if (currentCode) select.value = currentCode;
}

/** \`initial\` : recherche et filtres \xE0 appliquer \xE0 l'ouverture (lien \xAB Partager \xBB). */
function openProject(code, initial) {
  currentCode = code;
  templateSpace = false;
  prefs.project = code;
  savePrefs();
  document.getElementById('projectSelect').value = code;
  // L'URL du navigateur suit le projet ouvert : elle se partage telle quelle.
  if (!EMBED) {
    try { google.script.history.replace(null, { projet: code }); } catch (e) { /* hors Apps Script */ }
  }
  if (ganttMounted) unmountGantt(); // les droits peuvent changer d'un projet \xE0 l'autre
  if (networkMounted) unmountNetwork();
  if (dashboardMounted) unmountDashboard();
  clearFilters();
  if (initial) {
    filters.search = initial.search;
    filters.rows = initial.rows;
    document.getElementById('filterSearch').value = initial.search;
  }
  openedCards.clear();
  return loadBoard(true);
}

// Chaque \xE9criture recharge le tableau en arri\xE8re-plan ; avec la lenteur d'Apps Script, une
// r\xE9ponse plus ancienne peut arriver apr\xE8s une plus r\xE9cente. Seule la derni\xE8re demand\xE9e s'affiche,
// sinon un lien tout juste tir\xE9 dans le Gantt dispara\xEEtrait de l'\xE9cran. Pour la m\xEAme raison, on
// attend la fin des \xE9critures du Gantt en cours : chacune redemande le tableau en finissant.
let boardRequest = 0;
let ganttWrites = 0;

/** \xC9criture lanc\xE9e depuis le Gantt ; l'appelant recharge le tableau apr\xE8s, ou ici en cas d'\xE9chec. */
function ganttWrite(promise) {
  ganttWrites++;
  return promise.then(res => { ganttWrites--; return res; }, err => { ganttWrites--; loadBoard(false); throw err; });
}

function loadBoard(showSpinner) {
  if (showSpinner) setLoading(true);
  const code = currentCode;
  const request = ++boardRequest;
  return run('getBoard', code, space()).then(b => {
    if (code !== currentCode || request !== boardRequest || ganttWrites) return;
    setBoard(b);
    setLoading(false);
  }).catch(err => {
    // Une erreur du serveur comme une erreur d'affichage : jamais de \xAB Chargement\u2026 \xBB sans fin.
    if (request !== boardRequest) return;
    setLoading(false);
    showEmpty(err.message || String(err));
  });
}

function setBoard(b) {
  board = b;
  tree = buildTree(board.tasks);
  board.tasks.forEach(task => (task.owners || []).forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); }));
  document.getElementById('emptyState').hidden = true;
  document.getElementById('boardTools').hidden = false;
  document.getElementById('viewTabs').hidden = false;
  document.getElementById('btnNewTask').hidden = !canEdit();
  renderSpace();
  const badge = document.getElementById('roleBadge');
  badge.textContent = t('role.' + board.project.role);
  badge.className = 'role-badge role-' + board.project.role;
  badge.title = board.project.role === 'viewer' ? t('readonly.banner') : '';
  badge.hidden = false;
  renderFilters();
  switchView(EMBED ? URL_VIEW || 'gantt' : prefs.view, true);
}

/** Bouton \xAB Mod\xE8les \xBB, bandeau et r\xE9glages propres \xE0 l'espace ouvert. */
function renderSpace() {
  if (templateSpace && !canEdit()) templateSpace = false;
  document.body.classList.toggle('templates-space', templateSpace);
  document.getElementById('templatesBanner').hidden = !templateSpace;
  document.getElementById('btnNewTask').textContent = t(templateSpace ? 'templates.new' : 'task.new');
}

/** Passe du projet \xE0 ses mod\xE8les et retour : m\xEAmes vues, m\xEAmes fiches, autre jeu de t\xE2ches. */
function setTemplateSpace(on) {
  if (on === templateSpace || (on && !canEdit())) return Promise.resolve();
  templateSpace = on;
  if (ganttMounted) unmountGantt();
  if (networkMounted) unmountNetwork();
  if (dashboardMounted) unmountDashboard();
  if (on && currentView === 'dashboard') switchView('kanban'); // les mod\xE8les n'ont pas de tableau de bord
  viewedVersion = null;
  comparedVersion = null;
  vh.open = false;
  clearFilters();
  openedCards.clear();
  renderSpace();
  return loadBoard(true);
}

function setLoading(on) {
  document.getElementById('loadingOverlay').classList.toggle('visible', !!on);
  trackCall('', 0); // tant que le voile est l\xE0, il remplace la pastille
}

function showEmpty(message, buttons) {
  setLoading(false);
  document.getElementById('boardTools').hidden = true;
  document.getElementById('viewTabs').hidden = true;
  document.getElementById('kanbanView').hidden = true;
  document.getElementById('ganttView').hidden = true;
  document.getElementById('networkView').hidden = true;
  document.getElementById('dashboardView').hidden = true;
  const box = document.getElementById('emptyState');
  box.classList.remove('setup');
  box.innerHTML = \`<p>\${escapeHtml(message)}</p>\`;
  (buttons || []).forEach(b => {
    const el = document.createElement(b.href ? 'a' : 'button');
    el.className = 'btn-primary';
    el.textContent = b.label;
    if (b.href) { el.href = b.href; el.target = '_top'; } else { el.type = 'button'; el.addEventListener('click', () => b.onClick(el)); }
    box.appendChild(el);
  });
  box.hidden = false;
}

// --- Filtres et tri -------------------------------------------------------------

function tagByName(name) {
  return board ? board.tags.find(x => x.name.toLowerCase() === String(name).toLowerCase()) : null;
}

// Recherche avanc\xE9e, \xE0 la mani\xE8re d'Arena : des lignes \xAB champ + op\xE9rateur +
// valeur \xBB reli\xE9es par ET / OU. Le ET passe avant le OU, comme en SQL :
// A ET B OU C ET D se lit (A ET B) OU (C ET D).

const QUERY_FIELDS = {
  title: 'text',
  description: 'text',
  parent: 'parent',
  tags: 'list',
  priority: 'list',
  owners: 'list',
  state: 'list',
  start: 'date',
  due: 'date',
  end: 'date',
  inPlanning: 'bool',
  milestone: 'bool'
};

const QUERY_OPS = {
  text: ['contains', 'notContains', 'is', 'startsWith'],
  parent: ['under', 'notUnder'],
  list: ['in', 'notIn'],
  date: ['before', 'after', 'between', 'empty', 'notEmpty'],
  bool: ['yes', 'no'],
  number: ['eq', 'gt', 'lt', 'empty', 'notEmpty']
};

function newQueryRow(join) {
  return { join: join || 'and', field: 'title', op: 'contains', value: '', value2: '' };
}

/** Champ personnalis\xE9 d\xE9sign\xE9 par une cl\xE9 \xAB cf:<id> \xBB (ligne de requ\xEAte, Activit\xE9), ou null. */
function customField(key) {
  const k = String(key || '');
  if (k.indexOf('cf:') !== 0 || !board) return null;
  return (board.fields || []).find(f => f.id === k.slice(3)) || null;
}

function fieldType(row) {
  if (String(row.field).indexOf('cf:') === 0) {
    const f = customField(row.field);
    return f ? { text: 'text', number: 'number', date: 'date', select: 'list', checkbox: 'bool' }[f.type] || 'text' : 'text';
  }
  return QUERY_FIELDS[row.field] || 'text';
}

/** Valeur d'un champ de la t\xE2che, champs personnalis\xE9s compris (cl\xE9 \xAB cf:<id> \xBB). */
function taskValue(task, field) {
  if (String(field).indexOf('cf:') === 0) {
    const v = (task.fields || {})[field.slice(3)];
    return v === undefined || v === null ? '' : v;
  }
  return task[field];
}

/** Ligne prise en compte : sa valeur est saisie quand l'op\xE9rateur en demande une. */
function rowComplete(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return true;
  if (type === 'parent' || type === 'list') return Array.isArray(row.value) && row.value.length > 0;
  if (row.op === 'between') return !!(row.value || row.value2);
  return String(row.value || '').trim() !== '';
}

function activeRows() {
  return filters.rows.filter(rowComplete);
}

/** Valeurs de la t\xE2che pour un champ de liste, en minuscules pour comparer sans la casse. */
function listValues(task, field) {
  if (field === 'tags') return (task.tags || []).map(n => n.toLowerCase());
  if (field === 'owners') {
    const names = (task.owners || []).map(p => p.name.toLowerCase());
    return names.length ? names : ['']; // '' = sans porteur
  }
  if (field === 'state') return [task.state || 'Not started'].map(s => s.toLowerCase());
  return [String(taskValue(task, field) || '').toLowerCase()];
}

function rowMatches(task, row) {
  const type = fieldType(row);
  if (type === 'bool') return !!taskValue(task, row.field) === (row.op === 'yes');
  if (type === 'parent') {
    const ids = [task.id].concat(ancestorsOf(task).map(a => a.id));
    const under = row.value.some(id => ids.indexOf(id) >= 0);
    return row.op === 'notUnder' ? !under : under;
  }
  if (type === 'list') {
    const have = listValues(task, row.field);
    const hit = row.value.some(v => have.indexOf(String(v).toLowerCase()) >= 0);
    return row.op === 'notIn' ? !hit : hit;
  }
  if (type === 'number') {
    const v = taskValue(task, row.field);
    const has = v !== '' && v !== null && v !== undefined && !isNaN(Number(v));
    if (row.op === 'empty') return !has;
    if (row.op === 'notEmpty') return has;
    const q = Number(String(row.value).replace(',', '.'));
    if (!has || isNaN(q)) return false;
    if (row.op === 'gt') return Number(v) > q;
    if (row.op === 'lt') return Number(v) < q;
    return Number(v) === q;
  }
  if (type === 'date') {
    const d = taskValue(task, row.field) || '';
    if (row.op === 'empty') return !d;
    if (row.op === 'notEmpty') return !!d;
    if (!d) return false;
    if (row.op === 'before') return d < row.value;
    if (row.op === 'after') return d > row.value;
    return (!row.value || d >= row.value) && (!row.value2 || d <= row.value2);
  }
  const text = String(taskValue(task, row.field) || '').toLowerCase();
  const q = String(row.value).trim().toLowerCase();
  if (row.op === 'is') return text === q;
  if (row.op === 'startsWith') return text.indexOf(q) === 0;
  if (row.op === 'notContains') return text.indexOf(q) < 0;
  return text.indexOf(q) >= 0;
}

/** Groupes de lignes reli\xE9es par ET ; un OU ouvre un nouveau groupe. */
function queryGroups() {
  const groups = [];
  activeRows().forEach((row, i) => {
    if (i === 0 || row.join === 'or') groups.push([]);
    groups[groups.length - 1].push(row);
  });
  return groups;
}

function hasActiveFilters() {
  return !!(filters.search.trim() || activeRows().length);
}

/** La t\xE2che elle-m\xEAme correspond aux filtres (sans regarder ses sous-t\xE2ches). */
function matchesSelf(task) {
  const q = filters.search.trim().toLowerCase();
  if (q && (task.title + ' ' + (task.description || '')).toLowerCase().indexOf(q) < 0) return false;
  const groups = queryGroups();
  return !groups.length || groups.some(g => g.every(row => rowMatches(task, row)));
}

/** Une carte reste visible si elle ou l'une de ses sous-t\xE2ches correspond. */
function matchesBranch(task) {
  return matchesSelf(task) || descendantsOf(task.id).some(matchesSelf);
}

/**
 * T\xE2ches parentes d'o\xF9 partir dans le Kanban : celles d'une ligne \xAB T\xE2che
 * parente est sous \xBB quand la requ\xEAte n'a que des ET (avec un OU, une branche
 * peut venir d'ailleurs). Celles d\xE9j\xE0 sous une autre de la liste sont \xE9cart\xE9es.
 */
function scopeTops() {
  const rows = activeRows();
  if (rows.some((r, i) => i > 0 && r.join === 'or')) return [];
  const under = rows.filter(r => r.field === 'parent' && r.op === 'under');
  if (under.length !== 1) return [];
  const ids = under[0].value;
  return ids.map(id => tree.byId.get(id)).filter(x => x && !ancestorsOf(x).some(a => ids.indexOf(a.id) >= 0));
}

/** T\xE2ches qui ont des sous-t\xE2ches, dans l'ordre de l'arbre, avec leur niveau (0 = lot). */
function parentTasks() {
  const out = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (!kids(x.id).length) return;
    out.push({ task: x, depth });
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 0);
  return out;
}

/** Valeurs propos\xE9es pour un champ de liste : { value, label, html, depth }. */
function fieldChoices(field) {
  const custom = customField(field);
  if (custom) return custom.options.map(o => ({ value: o, label: o, html: escapeHtml(o) }));
  if (field === 'parent') return parentTasks().map(p => ({ value: p.task.id, label: p.task.title, html: escapeHtml(p.task.title), depth: p.depth, task: p.task }));
  if (field === 'priority') return PRIORITIES.map(p => ({ value: p, label: t('priority.' + p), html: escapeHtml(t('priority.' + p)) }));
  if (field === 'state') return STATES.map(s => ({ value: s, label: t('state.' + s), html: escapeHtml(t('state.' + s)) }));
  if (field === 'tags') {
    const names = new Map();
    board.tags.forEach(x => names.set(x.name.toLowerCase(), x.name));
    board.tasks.forEach(task => (task.tags || []).forEach(n => { if (!names.has(n.toLowerCase())) names.set(n.toLowerCase(), n); }));
    return [...names.values()].sort().map(n => ({ value: n, label: n, html: tagChip(n, 'chip-sm') }));
  }
  const owners = new Map();
  board.tasks.forEach(task => (task.owners || []).forEach(p => owners.set(p.name.toLowerCase(), p.name)));
  return [{ value: '', label: t('filter.noOwner'), html: \`<em>\${escapeHtml(t('filter.noOwner'))}</em>\` }]
    .concat([...owners.values()].sort().map(n => ({ value: n, label: n, html: escapeHtml(n) })));
}

function renderFilters() {
  // Un champ personnalis\xE9 retir\xE9, ou d'un autre projet, sort de la requ\xEAte.
  filters.rows = filters.rows.filter(row => String(row.field).indexOf('cf:') !== 0 || customField(row.field));
  filters.rows.forEach(fitQueryRow);
  // Une valeur disparue (t\xE2che supprim\xE9e, autre projet) est oubli\xE9e.
  filters.rows.forEach(row => {
    if (fieldType(row) !== 'parent' || !Array.isArray(row.value)) return;
    row.value = row.value.filter(id => tree.byId.has(id));
  });
  renderQueryRows();
  updateFilterCount();
}

/** Remet une ligne d'aplomb sur son champ (lien partag\xE9, champ dont le type a chang\xE9) : op\xE9rateur connu, valeur de la bonne forme. */
function fitQueryRow(row) {
  const type = fieldType(row);
  if (QUERY_OPS[type].indexOf(row.op) < 0) row.op = QUERY_OPS[type][0];
  const many = type === 'parent' || type === 'list';
  if (many && !Array.isArray(row.value)) row.value = String(row.value || '') ? [String(row.value)] : [];
  if (!many && Array.isArray(row.value)) row.value = String(row.value[0] || '');
  if (row.join !== 'or') row.join = 'and';
  if (typeof row.value2 !== 'string') row.value2 = '';
}

function selectHtml(cls, options, value) {
  return \`<select class="\${cls}">\${options.map(o => \`<option value="\${escapeHtml(o)}"\${o === value ? ' selected' : ''}>\${escapeHtml(t(cls.replace('q-', 'query.') + '.' + o))}</option>\`).join('')}</select>\`;
}

/** Liste des champs d'une ligne : ceux de toute t\xE2che, puis les champs personnalis\xE9s du projet. */
function fieldSelectHtml(value) {
  const opt = (v, label) => \`<option value="\${escapeHtml(v)}"\${v === value ? ' selected' : ''}>\${escapeHtml(label)}</option>\`;
  const custom = (board && board.fields) || [];
  return \`<select class="q-field">\${Object.keys(QUERY_FIELDS).map(k => opt(k, t('query.field.' + k))).join('')}\${custom.length
    ? \`<optgroup label="\${escapeHtml(t('query.customFields'))}">\${custom.map(f => opt('cf:' + f.id, f.name)).join('')}</optgroup>\` : ''}</select>\`;
}

function valueHtml(row) {
  const type = fieldType(row);
  if (type === 'bool' || row.op === 'empty' || row.op === 'notEmpty') return '<span></span>';
  if (type === 'parent' || type === 'list') {
    const choices = fieldChoices(row.field);
    const picked = row.value.map(v => choices.find(c => c.value === v) || { value: v, label: v });
    return \`<button type="button" class="q-pick">\${picked.length
      ? picked.map(c => \`<span class="q-chip">\${escapeHtml(c.label)}</span>\`).join('')
      : \`<span class="q-placeholder">\${escapeHtml(t('query.pick'))}</span>\`}</button>\`;
  }
  if (type === 'date') {
    return row.op === 'between'
      ? \`<span class="q-dates"><input type="date" class="q-value" value="\${escapeHtml(row.value)}"><span>\${escapeHtml(t('query.and'))}</span><input type="date" class="q-value2" value="\${escapeHtml(row.value2)}"></span>\`
      : \`<input type="date" class="q-value" value="\${escapeHtml(row.value)}">\`;
  }
  if (type === 'number') return \`<input type="number" step="any" class="q-value" value="\${escapeHtml(row.value)}">\`;
  return \`<input type="text" class="q-value" value="\${escapeHtml(row.value)}" placeholder="\${escapeHtml(t('query.typeText'))}">\`;
}

function renderQueryRows() {
  const box = document.getElementById('queryRows');
  if (!filters.rows.length) filters.rows.push(newQueryRow());
  box.innerHTML = filters.rows.map((row, i) => \`
    <div class="q-row" data-i="\${i}">
      \${i ? selectHtml('q-join', ['and', 'or'], row.join) : '<span></span>'}
      \${fieldSelectHtml(row.field)}
      \${selectHtml('q-op', QUERY_OPS[fieldType(row)], row.op)}
      \${valueHtml(row)}
      <button type="button" class="q-remove" title="\${escapeHtml(t('query.remove'))}">\u2715</button>
    </div>\`).join('');
  box.querySelectorAll('.q-row').forEach(el => {
    const row = filters.rows[Number(el.dataset.i)];
    const on = (sel, ev, fn) => { const x = el.querySelector(sel); if (x) x.addEventListener(ev, fn); };
    on('.q-join', 'change', e => { row.join = e.target.value; queryChanged(); });
    on('.q-field', 'change', e => {
      row.field = e.target.value;
      row.op = QUERY_OPS[fieldType(row)][0];
      row.value = fieldType(row) === 'parent' || fieldType(row) === 'list' ? [] : '';
      row.value2 = '';
      queryChanged(true);
    });
    on('.q-op', 'change', e => { row.op = e.target.value; queryChanged(true); });
    on('.q-value', 'input', e => { row.value = e.target.value; queryChanged(); });
    on('.q-value2', 'input', e => { row.value2 = e.target.value; queryChanged(); });
    on('.q-pick', 'click', e => { e.stopPropagation(); openValuePicker(row, e.currentTarget); });
    on('.q-remove', 'click', () => {
      filters.rows.splice(Number(el.dataset.i), 1);
      queryChanged(true);
    });
  });
}

/** Apr\xE8s un changement de la requ\xEAte ; \`redraw\` refait les lignes (champ, op\xE9rateur\u2026). */
function queryChanged(redraw) {
  if (redraw) renderQueryRows();
  updateFilterCount();
  render();
}

function updateFilterCount() {
  const n = activeRows().length;
  document.getElementById('filterCount').textContent = n ? String(n) : '';
  document.getElementById('btnFilters').classList.toggle('has-filters', n > 0);
  const found = document.getElementById('queryFound');
  found.textContent = board && n ? t('query.found', { n: board.tasks.filter(matchesSelf).length }) : '';
}

/**
 * Liste de valeurs \xE0 cocher, avec recherche, sous le bouton de la ligne. Pour
 * les t\xE2ches parentes, l'arbre est indent\xE9 et la recherche garde les anc\xEAtres
 * des r\xE9sultats pour situer une sous-t\xE2che au nom ambigu.
 */
function openValuePicker(row, anchor) {
  const pop = document.getElementById('queryPicker');
  const choices = fieldChoices(row.field);
  pop.innerHTML = \`<input type="text" class="filter-find" placeholder="\${escapeHtml(t('query.find'))}"><div class="filter-list filter-list-tall"></div>\`;
  const list = pop.querySelector('.filter-list');
  const draw = q => {
    let shown = choices;
    if (q) {
      const keep = new Set();
      choices.forEach(c => {
        if (c.label.toLowerCase().indexOf(q) < 0 && row.value.indexOf(c.value) < 0) return;
        keep.add(c.value);
        if (c.task) ancestorsOf(c.task).forEach(a => keep.add(a.id));
      });
      shown = choices.filter(c => keep.has(c.value));
    }
    list.innerHTML = shown.length
      ? shown.map(c => \`<label class="filter-item"\${c.depth ? \` style="padding-left:\${6 + c.depth * 16}px"\` : ''}><input type="checkbox" value="\${escapeHtml(c.value)}"\${row.value.indexOf(c.value) >= 0 ? ' checked' : ''}> \${c.html}</label>\`).join('')
      : \`<div class="filter-empty">\${escapeHtml(t('filter.empty'))}</div>\`;
    list.querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
      row.value = input.checked ? row.value.concat(input.value) : row.value.filter(v => v !== input.value);
      queryChanged();
      const btn = document.querySelector(\`.q-row[data-i="\${filters.rows.indexOf(row)}"] .q-pick\`);
      if (btn) btn.outerHTML = valueHtml(row);
      const fresh = document.querySelector(\`.q-row[data-i="\${filters.rows.indexOf(row)}"] .q-pick\`);
      if (fresh) fresh.addEventListener('click', e => { e.stopPropagation(); openValuePicker(row, fresh); });
    }));
  };
  draw('');
  pop.querySelector('.filter-find').addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.min(r.left, window.innerWidth - 340) + 'px';
  pop.style.top = (r.bottom + 4) + 'px';
  pop.classList.add('show');
  pop.querySelector('.filter-find').focus();
}

function closeValuePicker() {
  document.getElementById('queryPicker').classList.remove('show');
}

function toggleQueryPanel(open) {
  const panel = document.getElementById('queryPanel');
  panel.hidden = open === undefined ? !panel.hidden : !open;
  document.getElementById('btnFilters').classList.toggle('active', !panel.hidden);
  closeValuePicker();
  if (panel.hidden) return;
  renderQueryRows();
  // Fen\xEAtre flottante sous l'ic\xF4ne, sans d\xE9border de l'\xE9cran.
  const r = document.getElementById('btnFilters').getBoundingClientRect();
  panel.style.top = (r.bottom + 6) + 'px';
  panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - panel.offsetWidth - 8)) + 'px';
}

function byOrder(a, b) {
  return (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title));
}

function compareCards(a, b) {
  const prio = (PRIORITY_RANK[a.priority] !== undefined ? PRIORITY_RANK[a.priority] : 2) - (PRIORITY_RANK[b.priority] !== undefined ? PRIORITY_RANK[b.priority] : 2);
  const due = (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0;
  if (prefs.sort === 'order') return byOrder(a, b);
  if (prefs.sort === 'due') return due || prio || byOrder(a, b);
  return prio || due || byOrder(a, b);
}

/**
 * Cartes du tableau selon l'affichage des sous-t\xE2ches :
 * - repli\xE9/d\xE9pli\xE9 : les t\xE2ches de premier niveau, ou les enfants directs de la t\xE2che
 *   quand une seule t\xE2che parente est filtr\xE9e (on \xAB entre \xBB dedans, comme une liste ClickUp) ;
 * - en cartes : chaque t\xE2che, avec son fil d'Ariane.
 */
function boardCards() {
  if (prefs.subtaskMode === 'separate') return board.tasks.filter(matchesSelf);
  const tops = scopeTops();
  const top = drillParent() ? kids(drillParent().id) : tops.length ? tops : tree.roots;
  return top.filter(matchesBranch);
}

function drillParent() {
  if (prefs.subtaskMode === 'separate') return null;
  const tops = scopeTops();
  return tops.length === 1 ? tops[0] : null;
}

// --- Rendu ----------------------------------------------------------------------

function render() {
  if (!board) return;
  if (currentView === 'gantt') renderGantt();
  else if (currentView === 'network') renderNetwork();
  else if (currentView === 'dashboard') renderDashboard();
  else renderKanban();
}

function switchView(view, force) {
  if (view !== 'gantt' && view !== 'network' && view !== 'dashboard') view = 'kanban';
  if (view === currentView && !force) return;
  currentView = view;
  if (!EMBED) {
    prefs.view = view;
    savePrefs();
  }
  updateEmbedLink();
  document.getElementById('btnKanbanView').classList.toggle('active', view === 'kanban');
  document.getElementById('btnGanttView').classList.toggle('active', view === 'gantt');
  document.getElementById('btnNetworkView').classList.toggle('active', view === 'network');
  document.getElementById('btnDashboardView').classList.toggle('active', view === 'dashboard');
  document.getElementById('kanbanView').hidden = view !== 'kanban';
  document.getElementById('ganttView').hidden = view !== 'gantt';
  document.getElementById('networkView').hidden = view !== 'network';
  document.getElementById('dashboardView').hidden = view !== 'dashboard';
  // Les r\xE9glages propres au Kanban n'ont pas de sens dans le Gantt ni le graphe.
  document.getElementById('subtaskMode').hidden = view !== 'kanban';
  document.getElementById('sortSelect').hidden = view !== 'kanban';
  if (view !== 'gantt' && ganttMounted) unmountGantt();
  if (view !== 'network' && networkMounted) unmountNetwork();
  if (view !== 'dashboard' && dashboardMounted) unmountDashboard();
  render();
}

function renderKanban() {
  const view = document.getElementById('kanbanView');
  const cards = boardCards();
  const lot = drillParent();
  view.innerHTML = '';
  view.classList.toggle('readonly', !canEdit());
  if (lot) {
    const hint = document.createElement('div');
    hint.className = 'drill-hint';
    hint.textContent = t('task.drillHint', { title: lot.title });
    view.appendChild(hint);
  }
  const columns = document.createElement('div');
  columns.className = 'kanban-columns';
  STATES.forEach(state => {
    const list = cards.filter(c => (c.state || 'Not started') === state).sort(compareCards);
    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.state = state;
    col.innerHTML = \`
      <div class="kanban-col-header">
        <span>\${escapeHtml(t('state.' + state))}</span>
        <span class="kanban-col-count">\${list.length}</span>
      </div>
      <div class="kanban-cards">\${list.length ? '' : \`<div class="col-empty">\${escapeHtml(t('task.empty'))}</div>\`}</div>\`;
    const holder = col.querySelector('.kanban-cards');
    list.forEach(task => holder.appendChild(cardElement(task)));
    if (canEdit()) wireDrop(col, state);
    columns.appendChild(col);
  });
  view.appendChild(columns);
}

/** Pastilles des champs personnalis\xE9s \xAB sur la carte \xBB qui ont une valeur. */
function customBadges(task) {
  return (board.fields || []).filter(f => f.onCard).map(f => {
    const v = (task.fields || {})[f.id];
    if (v === undefined || v === null || v === '' || v === false) return '';
    const text = f.type === 'checkbox' ? '\u2713 ' + f.name : t('card.fieldValue', { name: f.name, value: f.type === 'date' ? formatDate(v) : String(v) });
    return \`<span class="badge-item cf-badge" title="\${escapeHtml(f.name)}">\${escapeHtml(text)}</span>\`;
  }).join('');
}

function wireDrop(col, state) {
  col.addEventListener('dragover', e => {
    if (!draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    col.classList.add('drag-over');
  });
  col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
  col.addEventListener('drop', e => {
    e.preventDefault();
    col.classList.remove('drag-over');
    const id = draggedId;
    draggedId = null;
    if (id) changeState(id, state);
  });
}

function cardElement(task) {
  const card = document.createElement('div');
  const subs = kids(task.id);
  const done = subs.filter(isDone).length;
  const rollup = board.rollups[task.id];
  const showSubs = subs.length && prefs.subtaskMode !== 'separate' && (prefs.subtaskMode === 'expanded' || openedCards.has(task.id));
  card.className = \`card prio-\${task.priority}\${isDone(task) ? ' card-done' : ''}\`;
  card.dataset.id = task.id;
  card.setAttribute('draggable', canEdit() ? 'true' : 'false');
  const crumbs = prefs.subtaskMode === 'separate' || drillParent() ? ancestorsOf(task).filter(a => a !== drillParent()) : [];
  card.innerHTML = \`
    \${crumbs.length ? \`<div class="card-crumbs">\${crumbs.map(a => escapeHtml(a.title)).join(' \u203A ')}</div>\` : ''}
    \${(task.tags || []).length ? \`<div class="card-labels">\${task.tags.map(n => tagChip(n, 'chip-sm')).join('')}</div>\` : ''}
    <div class="card-title">\${escapeHtml(task.title)}</div>
    <div class="card-footer">
      <div class="card-badges">
        \${dueBadge(task)}
        \${priorityBadge(task)}
        \${customBadges(task)}
        \${subs.length ? \`<button type="button" class="badge-item subtask-count\${done === subs.length ? ' all-done' : ''}" data-act="toggle" title="\${escapeHtml(t('task.subtaskCount', { done, total: subs.length }))}">\u2610 \${done}/\${subs.length}</button>\` : ''}
        \${task.inPlanning ? \`<span class="badge-item planning" title="\${escapeHtml(t('task.inPlanning'))}">\u25A4\${task.milestone ? ' \u25C6' : ''}</span>\` : ''}
        \${rollup && rollup.lateOutside ? \`<span class="badge-item due-late" title="\${escapeHtml(t('task.lateOutside', { n: rollup.lateOutside }))}">\u26A0 \${rollup.lateOutside}</span>\` : ''}
        \${task.frequency && task.frequency !== 'One-off' ? \`<span class="badge-item" title="\${escapeHtml(t('form.recurrence'))}">\u21BB \${escapeHtml(RECURRENCE_PATTERNS.indexOf(task.frequency) >= 0 ? t('recurrence.' + task.frequency) : task.frequency)}</span>\` : ''}
        \${task.description ? \`<span class="badge-item" title="\${escapeHtml(t('task.hasDescription'))}">\u2261</span>\` : ''}
        \${sourceLink(task)}
      </div>
      <div class="card-members">\${ownerAvatars(task)}</div>
    </div>
    \${cardLinksHtml(task)}
    \${showSubs ? subtaskListHtml(task) : ''}\`;

  card.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act && act.dataset.act === 'toggle') {
      e.stopPropagation();
      if (prefs.subtaskMode === 'collapsed') {
        if (openedCards.has(task.id)) openedCards.delete(task.id); else openedCards.add(task.id);
        renderKanban();
      }
      return;
    }
    if (act && act.dataset.act === 'check') {
      e.stopPropagation();
      if (canEdit()) changeState(act.dataset.id, act.checked ? 'Done' : 'Not started');
      else act.checked = !act.checked;
      return;
    }
    if (act && act.dataset.act === 'open') {
      e.stopPropagation();
      openTask(act.dataset.id);
      return;
    }
    if (e.target.closest('a')) return;
    openTask(task.id);
  });
  if (canEdit()) {
    card.addEventListener('dragstart', e => {
      draggedId = task.id;
      e.dataTransfer.setData('text/plain', task.id);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => { card.classList.remove('dragging'); draggedId = null; });
  }
  return card;
}

/** Sous-t\xE2ches directes dans la carte : case \xE0 cocher (termin\xE9e) et titre cliquable. */
function subtaskListHtml(task) {
  return '<ul class="card-subtasks">' + kids(task.id).slice().sort(byOrder).map(s => {
    const n = kids(s.id).length;
    return \`<li class="\${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-act="check" data-id="\${escapeHtml(s.id)}"\${isDone(s) ? ' checked' : ''}\${canEdit() ? '' : ' disabled'}>
      <span class="sub-title" data-act="open" data-id="\${escapeHtml(s.id)}">\${escapeHtml(s.title)}</span>
      \${n ? \`<span class="sub-count">\u2610 \${kids(s.id).filter(isDone).length}/\${n}</span>\` : ''}
      \${s.owners && s.owners.length ? \`<span class="card-members">\${ownerAvatars(s)}</span>\` : ''}
    </li>\`;
  }).join('') + '</ul>';
}

// --- \xC9critures rapides (statut) -------------------------------------------------

function patchLocal(task) {
  const i = board.tasks.findIndex(x => x.id === task.id);
  if (i >= 0) board.tasks[i] = task; else board.tasks.push(task);
  tree = buildTree(board.tasks);
}

/** La r\xE9ponse de updateTask est la t\xE2che, ou { task, next } pour une r\xE9currence termin\xE9e. */
function unwrapUpdate(res) {
  return res && res.task ? res : { task: res };
}

function changeState(id, state) {
  const task = tree.byId.get(id);
  if (!task || task.state === state) return;
  const before = task.state;
  task.state = state;
  render();
  showToast(t('task.moved', { title: task.title, state: t('state.' + state) }));
  run('updateTask', currentCode, id, { state }, space()).then(res => {
    const out = unwrapUpdate(res);
    patchLocal(out.task);
    refreshRollups();
    render();
    if (state === 'Done') offerCloseParent(out.task);
  }, err => {
    task.state = before;
    render();
    failure(err);
  });
}

/** Comme ClickUp : la derni\xE8re sous-t\xE2che termin\xE9e propose de terminer le parent. */
function offerCloseParent(task) {
  const parent = parentOf(task);
  if (!parent || isDone(parent)) return;
  if (!kids(parent.id).every(isDone)) return;
  if (confirm(t('task.closeParent', { title: parent.title }))) changeState(parent.id, 'Done');
}

/** Les cumuls viennent du serveur ; apr\xE8s une \xE9criture, on recharge en arri\xE8re-plan. */
let rollupTimer = null;
function refreshRollups() {
  clearTimeout(rollupTimer);
  rollupTimer = setTimeout(() => loadBoard(false), 1500);
}

// --- Gantt ----------------------------------------------------------------------

function renderGantt() {
  const G = window.ProjectsGantt;
  const box = document.getElementById('ganttView');
  if (!G) { box.textContent = t('gantt.unavailable'); return; }
  if (!ganttMounted) {
    // Un rejet est signal\xE9 par le Gantt lui-m\xEAme (il redessine depuis le dernier tableau) : pas de toast ici.
    const first = urlGantt;
    urlGantt = {};
    G.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      level: first.level,
      zoom: first.zoom,
      colorBy: first.colorBy,
      critical: first.critical,
      grid: first.grid,
      // Pas de \xAB Partager \xBB dans un cadre : son lien \xAB Ouvrir dans MyAssistant \xBB en tient lieu.
      shareUrl: EMBED ? null : (settings, embed) => viewUrl('gantt', settings, embed),
      onUpdate: (id, patch) => ganttWrite(run('updateTask', currentCode, id, patch, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      }),
      onMove: (id, parentId, order) => ganttWrite(run('moveTask', currentCode, id, parentId, order, space())).then(() => loadBoard(false)),
      onOpen: id => openTask(id),
      onCreate: parentId => openTaskForCreate({ parentId: parentId || '', origin: 'gantt' }),
      onVersions: openVersions,
      onStopCompare: () => { comparedVersion = null; renderVersionsPanel(); },
      onStopView: () => { viewedVersion = null; renderVersionsPanel(); }
    });
    ganttMounted = true;
    wireVersionsPanel(G.side());
    // Remont\xE9 (langue, projet\u2026) : la version affich\xE9e, la comparaison et le panneau restent.
    if (viewedVersion && viewedVersion.code === currentCode) G.setView(viewedVersion.detail);
    else viewedVersion = null;
    if (comparedVersion && comparedVersion.code === currentCode) G.setBaseline(comparedVersion.detail);
    else comparedVersion = null;
    if (vh.open) { vh.open = false; openVersions(); }
  }
  // Les anc\xEAtres des t\xE2ches trouv\xE9es restent affich\xE9s : ils situent la branche
  // et gardent la couleur de son lot.
  let tasks = board.tasks;
  if (hasActiveFilters()) {
    const keep = new Set();
    board.tasks.filter(matchesSelf).forEach(x => [x].concat(ancestorsOf(x)).forEach(a => keep.add(a.id)));
    tasks = board.tasks.filter(x => keep.has(x.id));
  }
  const visible = Object.assign({}, board, { tasks });
  G.render(visible);
  // Base = planning actuel : elle suit ses modifications, comme la liste des diff\xE9rences.
  if (comparedVersion && comparedVersion.code === currentCode && comparedVersion.id === CURRENT_ID) {
    comparedVersion.detail = currentDetail();
    G.setBaseline(comparedVersion.detail);
  }
  // Liste des diff\xE9rences recalcul\xE9e ; pas pendant une saisie (le panneau est redessin\xE9 en entier).
  if (vh.open && !vh.loading && comparedId() && !vh.freezeOpen) renderVersionsPanel();
}

// --- Graphe des d\xE9pendances ------------------------------------------------------

/**
 * Un clic sur un n\u0153ud ouvre la carte, sur une fl\xE8che la fiche de la t\xE2che qui porte le lien.
 * Seule \xE9criture : un lien trac\xE9 d'un n\u0153ud \xE0 l'autre (D-035).
 */
function renderNetwork() {
  const N = window.ProjectsNetwork;
  const box = document.getElementById('networkView');
  if (!N || !window.ProjectsGanttMap) { box.textContent = t('gantt.unavailable'); return; }
  if (!networkMounted) {
    N.mount(box, {
      lang: currentLang,
      canEdit: canEdit(),
      onOpen: (id, opts) => openTask(id, opts),
      onLink: (id, deps) => ganttWrite(run('updateTask', currentCode, id, { dependencies: deps }, space())).then(res => {
        if (res && res.rescheduled) showToast(t('gantt.rescheduled', { count: res.rescheduled }));
        return loadBoard(false);
      })
    });
    networkMounted = true;
  }
  let keep = null;
  if (hasActiveFilters()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  N.render(board, keep);
}

function unmountNetwork() {
  if (window.ProjectsNetwork) window.ProjectsNetwork.unmount();
  networkMounted = false;
}

// --- Tableau de bord --------------------------------------------------------------

/** Compteurs et avancement group\xE9 ; suit la recherche et la recherche avanc\xE9e, en lecture seule. */
function renderDashboard() {
  const D = window.ProjectsDashboard;
  const box = document.getElementById('dashboardView');
  if (!D) { box.textContent = t('gantt.unavailable'); return; }
  if (!dashboardMounted) {
    D.mount(box, { lang: currentLang, storageKey: 'projects.dashboard.groupBy.' + currentCode });
    dashboardMounted = true;
  }
  let keep = null;
  if (hasActiveFilters()) {
    keep = {};
    board.tasks.filter(matchesSelf).forEach(x => { keep[x.id] = true; });
  }
  D.render(board, keep);
}

function unmountDashboard() {
  if (window.ProjectsDashboard) window.ProjectsDashboard.unmount();
  dashboardMounted = false;
}
// --- Versions et historique du planning (D-027) -------------------------------------
//
// Panneau \xE0 droite du Gantt (ProjectsGantt.side()) : un graphe vertical, le
// planning actuel en t\xEAte (pastille creuse, comme un espace de travail
// modifiable), les versions fig\xE9es dessous (pastilles pleines), la plus r\xE9cente
// en haut. Un clic ouvre une entr\xE9e ; \xAB Comparer \xBB (ou le clic droit) compare
// deux entr\xE9es : la Base en bleu, la Cible en rouge.

/** Identifiant du planning actuel dans le panneau (une version a un id \`V<n>\`). */
const CURRENT_ID = '~current';
/** Version compar\xE9e dans le Gantt (Base, barres bleues) : { code, id, detail } ; null sans comparaison. */
let comparedVersion = null;
/** Version affich\xE9e dans le Gantt \xE0 la place du planning courant : { code, detail } ; null = planning courant. */
let viewedVersion = null;
let versionsList = [];
/** Versions d\xE9j\xE0 lues, par projet puis par id. */
let versionCache = {};
/** \xC9tat du panneau, gard\xE9 quand le Gantt est remont\xE9. */
let vh = { open: false, loading: false, freezeOpen: false, picking: false, picks: [], showAll: false, expanded: {}, changes: {}, tab: 'diff', facts: null };

function vhSide() {
  return window.ProjectsGantt && ganttMounted ? window.ProjectsGantt.side() : null;
}

function openVersions() {
  if (vh.open) { closeVersions(); return; }
  vh.open = true;
  vh.expanded = {};
  vh.changes = {};
  vh.picking = false;
  vh.picks = [];
  vh.loading = true;
  renderVersionsPanel();
  const code = currentCode;
  run('listVersions', code).then(list => {
    if (code !== currentCode) return;
    versionsList = list || [];
    vh.loading = false;
    renderVersionsPanel();
  }, err => { vh.loading = false; renderVersionsPanel(); failure(err); });
}

function closeVersions() {
  vh.open = false;
  vh.picking = false;
  vh.picks = [];
  const side = vhSide();
  if (side) { side.hidden = true; side.innerHTML = ''; }
}

function shortIsoDate(iso) {
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(iso || '');
  return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
}

function shortIsoDateTime(iso) {
  const m = /T(\\d{2}):(\\d{2})/.exec(iso || '');
  return shortIsoDate(iso) + (m ? ' ' + m[1] + ':' + m[2] : '');
}

/** Ce que montre le Gantt : une version, ou le planning actuel. */
function displayedId() {
  return viewedVersion && viewedVersion.code === currentCode ? viewedVersion.detail.version.id : CURRENT_ID;
}

function comparedId() {
  return comparedVersion && comparedVersion.code === currentCode ? comparedVersion.id : '';
}

function entryName(id) {
  if (id === CURRENT_ID) return t('versions.current');
  const v = versionsList.find(x => x.id === id);
  return v ? v.name : id;
}

/** Le planning actuel vu comme une version (comparable dans les deux sens). */
function currentDetail() {
  return {
    version: { id: CURRENT_ID, name: t('versions.current'), parentId: '', frozenAt: '', frozenBy: '', note: '', taskCount: 0 },
    tasks: window.ProjectsGanttMap.baselineFromBoard(board)
  };
}

/** D\xE9tail d'une entr\xE9e du panneau, lu une fois par version. */
function versionDetail(id) {
  if (id === CURRENT_ID) return Promise.resolve(currentDetail());
  const code = currentCode;
  const cache = versionCache[code] = versionCache[code] || {};
  if (cache[id]) return Promise.resolve(cache[id]);
  return run('getVersion', code, id).then(d => { cache[id] = d; return d; });
}

/** Entr\xE9e pr\xE9c\xE9dente (plus ancienne) dans le graphe : la base de \xAB Voir les changements \xBB. */
function previousEntry(id) {
  if (id === CURRENT_ID) return versionsList.length ? versionsList[versionsList.length - 1].id : '';
  const i = versionsList.findIndex(v => v.id === id);
  return i > 0 ? versionsList[i - 1].id : '';
}

/** Diff\xE9rences de \`target\` par rapport \xE0 \`base\` (d\xE9tails de version), dans l'ordre du Gantt de la Cible. */
function diffEntries(base, target, all) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  return M.compareEntries(M.mapBoard(shown).rows, base.tasks, all);
}

const DIFF_ICONS = { changed: '\u2260', base: '<', target: '>', same: '' };

function diffLine(e, compact) {
  const dates = (s, en) => s ? (en && en !== s ? shortIsoDate(s) + ' \u2192 ' + shortIsoDate(en) : shortIsoDate(s)) : '\u2014';
  const shift = e.kind === 'changed' && e.endShift ? \`<span class="vh-shift \${e.endShift > 0 ? 'late' : 'early'}">\${e.endShift > 0 ? '+' : '\u2212'}\${Math.abs(e.endShift)} \${escapeHtml(t('versions.days'))}</span>\` : '';
  const icon = \`<span class="vh-diff-icon \${e.kind}" title="\${escapeHtml(t('versions.diff.' + e.kind))}">\${DIFF_ICONS[e.kind]}</span>\` +
    (e.reparented ? \`<span class="vh-diff-icon moved" title="\${escapeHtml(t('versions.diff.moved'))}">\u21C5</span>\` : '');
  const detail = compact ? '' : \`<div class="vh-diff-dates"><span class="vh-base-txt">\${escapeHtml(dates(e.baseStart, e.baseEnd))}</span><span class="vh-target-txt">\${escapeHtml(dates(e.start, e.end))}</span></div>\`;
  return \`<div class="vh-diff \${e.kind}" data-vh-task="\${escapeHtml(e.id)}">
      <div class="vh-diff-icons">\${icon}</div>
      <div class="vh-diff-main"><div class="vh-diff-title">\${escapeHtml(e.title)} \${shift}</div>\${detail}</div>
    </div>\`;
}

function summaryText(s) {
  return t('versions.summary', {
    shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '\u2212' : '\xB1') + Math.abs(s.endShift),
    slipped: s.slipped, added: s.added, removed: s.removed
  });
}

function renderVersionsPanel() {
  const side = vhSide();
  if (!side) return;
  if (!vh.open) { side.hidden = true; return; }
  side.hidden = false;
  const shownId = displayedId();
  const baseId = comparedId();
  const targetId = baseId ? shownId : '';
  const entries = [{ id: CURRENT_ID, current: true }].concat(versionsList.slice().reverse().map(v => ({ id: v.id, v })));
  const rows = entries.map((e, i) => {
    const v = e.v;
    const classes = ['vh-row'];
    if (e.id === shownId) classes.push('active');
    if (vh.picking && vh.picks[0] === e.id) classes.push('base');
    else if (!vh.picking && e.id === baseId) classes.push('base');
    if (!vh.picking && e.id === targetId) classes.push('target');
    if (i === 0) classes.push('first');
    if (i === entries.length - 1) classes.push('last');
    const name = e.current ? t('versions.current') : v.name;
    const by = e.current ? '' : (v.frozenBy || '').split('@')[0];
    const when = e.current ? t('versions.currentMeta') : shortIsoDateTime(v.frozenAt);
    const role = classes.includes('base') ? \`<span class="vh-chip base">\${escapeHtml(t('versions.base'))}</span>\` :
      classes.includes('target') ? \`<span class="vh-chip target">\${escapeHtml(t('versions.target'))}</span>\` : '';
    const prev = previousEntry(e.id);
    const open = !!vh.expanded[e.id];
    const changes = open ? (vh.changes[e.id] || \`<div class="vh-muted">\${escapeHtml(t('versions.loading'))}</div>\`) : '';
    const toggle = prev ? \`<button type="button" class="vh-changes-toggle" data-vh-changes="\${escapeHtml(e.id)}" aria-expanded="\${open}">\${open ? '\u2304' : '\u203A'} \${escapeHtml(t('versions.showChanges'))}</button>\` : '';
    return \`<div class="\${classes.join(' ')}" data-vh-row="\${escapeHtml(e.id)}" title="\${escapeHtml(v && v.note ? v.note : '')}">
        <div class="vh-rail"><span class="vh-dot\${e.current ? ' open' : ''}"></span></div>
        <div class="vh-name">
          <div class="vh-title\${e.current ? ' current' : ''}">\${escapeHtml(name)} \${role}</div>
          \${v && v.note ? \`<div class="vh-note">\${escapeHtml(v.note)}</div>\` : ''}
          \${toggle}
          \${open ? \`<div class="vh-changes">\${changes}</div>\` : ''}
        </div>
        <div class="vh-mod"><div>\${escapeHtml(by)}</div><div class="vh-muted">\${escapeHtml(when)}</div></div>
      </div>\`;
  }).join('');

  const freeze = canEdit() ? \`
      <form class="vh-freeze" data-vh-form="freeze"\${vh.freezeOpen ? '' : ' hidden'}>
        <input type="text" name="name" placeholder="\${escapeHtml(t('versions.namePlaceholder'))}" autocomplete="off">
        <input type="text" name="note" placeholder="\${escapeHtml(t('versions.notePlaceholder'))}" autocomplete="off">
        <p class="hint">\${escapeHtml(t('versions.freezeHint'))}</p>
        <div class="vh-actions"><button type="button" class="btn-secondary" data-vh="freeze-cancel">\${escapeHtml(t('versions.cancel'))}</button>
          <button type="submit" class="btn-primary" data-vh-submit>\${escapeHtml(t('versions.freeze'))}</button></div>
      </form>\` : '';
  const picking = vh.picking ? \`<div class="vh-picking">\${escapeHtml(t(vh.picks.length ? 'versions.pickTarget' : 'versions.pickBase'))}
      <button type="button" class="btn-secondary" data-vh="pick-cancel">\${escapeHtml(t('versions.cancel'))}</button></div>\` : '';

  side.innerHTML = \`<div class="vh">
      <div class="vh-head">
        <h3>\${escapeHtml(t('versions.title'))}</h3>
        \${canEdit() ? \`<button type="button" class="vh-icon" data-vh="freeze" title="\${escapeHtml(t('versions.create'))}" aria-label="\${escapeHtml(t('versions.create'))}">\uFF0B</button>\` : ''}
        <button type="button" class="vh-icon\${vh.picking ? ' on' : ''}" data-vh="pick" title="\${escapeHtml(t('versions.compareTitle'))}" aria-pressed="\${vh.picking}">\u21C4 \${escapeHtml(t('versions.compare'))}</button>
        <button type="button" class="vh-icon" data-vh="close" title="\${escapeHtml(t('versions.close'))}" aria-label="\${escapeHtml(t('versions.close'))}">\xD7</button>
      </div>
      \${freeze}
      \${picking}
      <div class="vh-cols"><span></span><span>\${escapeHtml(t('versions.colName'))}</span><span>\${escapeHtml(t('versions.colModified'))}</span></div>
      <div class="vh-list">\${rows}\${vh.loading ? \`<div class="vh-muted vh-pad">\${escapeHtml(t('versions.loading'))}</div>\` :
        versionsList.length ? '' : \`<div class="vh-muted vh-pad">\${escapeHtml(t('versions.none'))}</div>\`}</div>
      \${baseId ? compareSection(baseId, targetId) : ''}
      <div class="vh-menu" hidden></div>
    </div>\`;
}

/** Section \xAB Comparer \xBB : Base / Cible, options et liste des diff\xE9rences. */
function compareSection(baseId, targetId) {
  const base = comparedVersion.detail;
  const target = targetId === CURRENT_ID ? currentDetail() : viewedVersion.detail;
  // Glissements : seulement par rapport \xE0 une version fig\xE9e (le planning actuel n'a pas d'avant).
  const slips = baseId !== CURRENT_ID && vh.tab === 'slips';
  const tabs = baseId === CURRENT_ID ? '' : \`<div class="vh-tabs" role="tablist">
        <button type="button" role="tab" data-vh="tab-diff" aria-selected="\${!slips}" class="\${slips ? '' : 'on'}">\${escapeHtml(t('versions.tabDiff'))}</button>
        <button type="button" role="tab" data-vh="tab-slips" aria-selected="\${slips}" class="\${slips ? 'on' : ''}">\${escapeHtml(t('versions.tabSlips'))}</button>
      </div>\`;
  if (slips) return compareShell(baseId, targetId, tabs, slipsSection(base, target));
  const res = diffEntries(base, target, vh.showAll);
  const list = res.entries.length ? res.entries.map(e => diffLine(e, false)).join('') : \`<div class="vh-muted vh-pad">\${escapeHtml(t('versions.noDiff'))}</div>\`;
  return compareShell(baseId, targetId, tabs, \`<div class="vh-summary">\${escapeHtml(summaryText(res.summary))}</div>
      <label class="vh-all"><input type="checkbox" data-vh="all"\${vh.showAll ? ' checked' : ''}> \${escapeHtml(t('versions.listAll'))}</label>
      <div class="vh-legend">\u2260 \${escapeHtml(t('versions.diff.changed'))} \xB7 &lt; \${escapeHtml(t('versions.diff.base'))} \xB7 &gt; \${escapeHtml(t('versions.diff.target'))} \xB7 \u21C5 \${escapeHtml(t('versions.diff.moved'))}</div>
      <div class="vh-diffs">\${list}</div>\`);
}

function compareShell(baseId, targetId, tabs, body) {
  return \`<div class="vh-compare">
      <div class="vh-compare-head">
        <h4>\${escapeHtml(t('versions.compare'))}</h4>
        <button type="button" class="vh-icon" data-vh="swap" title="\${escapeHtml(t('versions.swapTitle'))}">\u21C5 \${escapeHtml(t('versions.swap'))}</button>
        <button type="button" class="vh-icon" data-vh="stop" title="\${escapeHtml(t('versions.stop'))}">\xD7</button>
      </div>
      <div class="vh-pair">
        <div><span class="vh-chip base">\${escapeHtml(t('versions.base'))}</span> \${escapeHtml(entryName(baseId))}</div>
        <div><span class="vh-chip target">\${escapeHtml(t('versions.target'))}</span> \${escapeHtml(entryName(targetId))}</div>
      </div>
      \${tabs}
      \${body}
    </div>\`;
}

/**
 * Onglet \xAB Glissements \xBB : t\xE2ches qui finissent plus tard que dans la Base,
 * part propre / part subie (ProjectsGanttMap.slipEntries), et ce que
 * l'Activit\xE9 en dit entre le figeage de la Base et la Cible (lu une fois par paire).
 */
function slipsSection(base, target) {
  const M = window.ProjectsGanttMap;
  const shown = target.version.id === CURRENT_ID ? board : M.versionBoard(target, board);
  const res = M.slipEntries(M.mapBoard(shown), base.tasks);
  const facts = slipFactsFor(base, target);
  const title = id => { const x = (shown.tasks || []).find(k => k.id === id); return x ? x.title : id; };
  const max = res.entries.reduce((m, e) => Math.max(m, e.endShift), 1);
  const day = escapeHtml(t('versions.days'));
  const list = res.entries.map(e => {
    const f = facts.data && facts.data[e.id];
    const meta = [];
    if (e.inherited) {
      if (e.own) meta.push(\`<b>\${escapeHtml(t('slips.own', { n: e.own }))}</b>\`);
      meta.push(escapeHtml(t('slips.inherited', { n: e.inherited })));
    }
    if (f && f.postponed) meta.push(escapeHtml(t('slips.postponed', { n: f.postponed })));
    if (f && f.blockedDays) meta.push(escapeHtml(t('slips.blocked', { n: f.blockedDays })));
    if (f && f.waitingDays) meta.push(escapeHtml(t('slips.waiting', { n: f.waitingDays })));
    const pushed = e.pushedBy ? \`<div class="vh-slip-pushed">\u21E0 \${escapeHtml(t('slips.pushedBy', { name: title(e.pushedBy) }))}</div>\` : '';
    const comment = f && f.lastComment ? \`<div class="vh-slip-comment" title="\${escapeHtml(f.lastComment.text)}"><span class="vh-muted">\${escapeHtml(shortIsoDate(f.lastComment.at))} \xB7 \${escapeHtml((f.lastComment.by || '').split('@')[0])} :</span> \${escapeHtml(f.lastComment.text)}</div>\` : '';
    return \`<div class="vh-slip\${e.done ? ' done' : ''}" data-vh-task="\${escapeHtml(e.id)}">
        <div class="vh-slip-title"><span>\${escapeHtml(e.title)}</span><span class="vh-shift late">+\${e.endShift} \${day}</span></div>
        <div class="vh-slip-bar"><span class="own" style="width:\${(100 * e.own / max).toFixed(1)}%"></span><span class="inherited" style="width:\${(100 * e.inherited / max).toFixed(1)}%"></span></div>
        <div class="vh-slip-meta"><span class="vh-base-txt">\${escapeHtml(shortIsoDate(e.baseEnd))}</span> \u2192 <span class="vh-target-txt">\${escapeHtml(shortIsoDate(e.end))}</span>\${meta.length ? ' \xB7 ' + meta.join(' \xB7 ') : ''}</div>
        \${pushed}\${comment}
      </div>\`;
  }).join('');
  const s = res.summary;
  return \`<div class="vh-summary">\${escapeHtml(t('slips.summary', {
      shift: (s.endShift > 0 ? '+' : s.endShift < 0 ? '\u2212' : '\xB1') + Math.abs(s.endShift), count: s.slipped, own: s.own, inherited: s.inherited
    }))}</div>
      <div class="vh-legend">\${escapeHtml(t('slips.legend'))}\${facts.loading ? ' \xB7 ' + escapeHtml(t('slips.loading')) : ''}</div>
      <div class="vh-diffs">\${list || \`<div class="vh-muted vh-pad">\${escapeHtml(t('slips.none'))}</div>\`}</div>
      \${list ? \`<div class="vh-legend">\${escapeHtml(t('slips.hint'))}</div>\` : ''}\`;
}

/** Faits de l'Activit\xE9 pour la paire Base / Cible : lus au premier affichage, puis gard\xE9s. */
function slipFactsFor(base, target) {
  const since = base.version.frozenAt || '';
  const until = target.version.id === CURRENT_ID ? '' : (target.version.frozenAt || '');
  const key = currentCode + '|' + since + '|' + until;
  if (vh.facts && vh.facts.key === key) return vh.facts;
  const facts = vh.facts = { key, loading: true, data: null };
  run('listSlipFacts', currentCode, since, until).then(data => {
    facts.loading = false;
    facts.data = data || {};
    if (vh.facts === facts && vh.tab === 'slips') renderVersionsPanel();
  }, err => {
    facts.loading = false;
    if (vh.facts === facts) vh.facts = null;
    failure(err);
  });
  return facts;
}

/** Ouvre une entr\xE9e dans le Gantt (le planning actuel, ou une version en lecture seule). */
function viewVersion(id) {
  const G = window.ProjectsGantt;
  const code = currentCode;
  if (id === CURRENT_ID) {
    viewedVersion = null;
    if (G && ganttMounted) G.setView(null);
    renderVersionsPanel();
    return;
  }
  versionDetail(id).then(detail => {
    if (code !== currentCode) return;
    viewedVersion = { code, detail };
    if (G && ganttMounted) G.setView(detail);
    renderVersionsPanel();
  }, failure);
}

/** Compare deux entr\xE9es : la Base en barres bleues, la Cible affich\xE9e dans le Gantt. */
function compareVersions(baseId, targetId) {
  if (baseId === targetId) { showToast(t('versions.sameVersion')); return; }
  const code = currentCode;
  Promise.all([versionDetail(baseId), targetId === CURRENT_ID ? null : versionDetail(targetId)]).then(([base, target]) => {
    if (code !== currentCode) return;
    viewedVersion = target ? { code, detail: target } : null;
    comparedVersion = { code, id: baseId, detail: base };
    const G = window.ProjectsGantt;
    if (G && ganttMounted) {
      G.setView(target);
      G.setBaseline(base);
    }
    renderVersionsPanel();
    const section = vhSide() && vhSide().querySelector('.vh-compare');
    if (section) section.scrollIntoView({ block: 'nearest' });
  }, failure);
}

/** \xAB Voir les changements \xBB : diff\xE9rences d'une entr\xE9e avec la pr\xE9c\xE9dente, charg\xE9es \xE0 l'ouverture. */
function toggleChanges(id) {
  if (vh.expanded[id]) { delete vh.expanded[id]; renderVersionsPanel(); return; }
  vh.expanded[id] = true;
  delete vh.changes[id];
  renderVersionsPanel();
  const prev = previousEntry(id);
  const code = currentCode;
  Promise.all([versionDetail(prev), versionDetail(id)]).then(([base, target]) => {
    if (code !== currentCode) return;
    const res = diffEntries(base, target, false);
    const shown = res.entries.slice(0, 6).map(e => diffLine(e, true)).join('');
    const more = res.entries.length > 6 ? \`<div class="vh-muted">\${escapeHtml(t('versions.more', { n: res.entries.length - 6 }))}</div>\` : '';
    vh.changes[id] = \`<div class="vh-muted">\${escapeHtml(t('versions.since', { name: entryName(prev) }))} \xB7 \${escapeHtml(summaryText(res.summary))}</div>\` +
      (res.entries.length ? shown + more : \`<div class="vh-muted">\${escapeHtml(t('versions.noDiff'))}</div>\`) +
      \`<button type="button" class="vh-link" data-vh-compare="\${escapeHtml(prev)}|\${escapeHtml(id)}">\${escapeHtml(t('versions.compareDetail'))}</button>\`;
    renderVersionsPanel();
  }, err => { delete vh.expanded[id]; renderVersionsPanel(); failure(err); });
}

function freezeVersion(form) {
  const btn = form.querySelector('[data-vh-submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('freezeVersion', currentCode, { name: form.elements.name.value, note: form.elements.note.value }).then(v => {
    setBusy(btn, false);
    showToast(t('versions.frozen', { name: v.name, count: v.taskCount }));
    versionsList.push(v);
    vh.freezeOpen = false;
    renderVersionsPanel();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Menu du clic droit : Ouvrir, ou Comparer (Base = ce qui est affich\xE9, Cible = l'entr\xE9e cliqu\xE9e). */
function showVersionMenu(side, id, e) {
  const menu = side.querySelector('.vh-menu');
  const shown = displayedId();
  const items = [\`<button type="button" data-vh-open="\${escapeHtml(id)}">\${escapeHtml(t('versions.open'))}</button>\`];
  if (id !== shown) items.push(\`<button type="button" data-vh-compare="\${escapeHtml(shown)}|\${escapeHtml(id)}">\${escapeHtml(t('versions.compareWith', { name: entryName(shown) }))}</button>\`);
  menu.innerHTML = items.join('');
  const box = side.getBoundingClientRect();
  menu.style.left = Math.min(e.clientX - box.left, box.width - 220) + 'px';
  menu.style.top = (e.clientY - box.top + side.scrollTop) + 'px';
  menu.hidden = false;
}

/** \xC9v\xE9nements du panneau, branch\xE9s une fois par montage du Gantt. */
function wireVersionsPanel(side) {
  side.addEventListener('click', e => {
    const menu = side.querySelector('.vh-menu');
    if (menu && !menu.hidden && !e.target.closest('.vh-menu')) menu.hidden = true;
    const action = e.target.closest('[data-vh]');
    if (action && action.tagName !== 'INPUT') {
      const a = action.getAttribute('data-vh');
      if (a === 'close') closeVersions();
      else if (a === 'freeze') { vh.freezeOpen = !vh.freezeOpen; renderVersionsPanel(); }
      else if (a === 'freeze-cancel') { vh.freezeOpen = false; renderVersionsPanel(); }
      else if (a === 'pick') { vh.picking = !vh.picking; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'pick-cancel') { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
      else if (a === 'swap') compareVersions(displayedId(), comparedId());
      else if (a === 'stop' && window.ProjectsGantt) window.ProjectsGantt.setBaseline(null);
      else if (a === 'tab-diff' || a === 'tab-slips') { vh.tab = a === 'tab-slips' ? 'slips' : 'diff'; renderVersionsPanel(); }
      return;
    }
    const cmp = e.target.closest('[data-vh-compare]');
    if (cmp) { const [b, tg] = cmp.getAttribute('data-vh-compare').split('|'); compareVersions(b, tg); return; }
    const open = e.target.closest('[data-vh-open]');
    if (open) { viewVersion(open.getAttribute('data-vh-open')); return; }
    const changes = e.target.closest('[data-vh-changes]');
    if (changes) { toggleChanges(changes.getAttribute('data-vh-changes')); return; }
    const task = e.target.closest('[data-vh-task]');
    if (task) {
      if (!window.ProjectsGantt.showTask(task.getAttribute('data-vh-task'))) showToast(t('versions.notShown'));
      return;
    }
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    const id = row.getAttribute('data-vh-row');
    if (vh.picking) {
      vh.picks.push(id);
      if (vh.picks.length < 2) { renderVersionsPanel(); return; }
      const [b, tg] = vh.picks;
      vh.picking = false;
      vh.picks = [];
      if (b === tg) { showToast(t('versions.sameVersion')); renderVersionsPanel(); return; }
      compareVersions(b, tg);
      return;
    }
    viewVersion(id);
  });
  side.addEventListener('dblclick', e => {
    const slip = e.target.closest('.vh-slip[data-vh-task]');
    if (slip) openTask(slip.getAttribute('data-vh-task'));
  });
  side.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-vh-row]');
    if (!row) return;
    e.preventDefault();
    showVersionMenu(side, row.getAttribute('data-vh-row'), e);
  });
  side.addEventListener('change', e => {
    if (e.target.matches('[data-vh="all"]')) { vh.showAll = e.target.checked; renderVersionsPanel(); }
  });
  side.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.matches('[data-vh-form="freeze"]')) freezeVersion(e.target);
  });
  side.addEventListener('keydown', e => {
    if (e.key === 'Escape' && vh.picking) { vh.picking = false; vh.picks = []; renderVersionsPanel(); }
  });
}

function unmountGantt() {
  if (window.ProjectsGantt) window.ProjectsGantt.unmount();
  ganttMounted = false;
}

// --- Fiche d'une carte ----------------------------------------------------------

/** Carte ouverte ; \`null\` pour une cr\xE9ation. */
let currentTask = null;
let createContext = { parentId: '', origin: 'kanban' };
let activityItems = [];

function fillStateSelect() {
  const select = document.getElementById('inputState');
  const value = select.value;
  select.innerHTML = STATES.map(s => \`<option value="\${s}">\${escapeHtml(t('state.' + s))}</option>\`).join('');
  if (value) select.value = value;
  const prio = document.getElementById('inputPriority');
  const pv = prio.value || 'P2';
  prio.innerHTML = PRIORITIES.map(p => \`<option value="\${p}">\${escapeHtml(t('priority.' + p))}</option>\`).join('');
  prio.value = pv;
}

/** Carte vierge sous \`parentId\` : tags du parent, \xAB Au planning \xBB selon l'endroit o\xF9 elle est cr\xE9\xE9e. */
function newTaskDraft(parentId) {
  const parent = parentId ? tree.byId.get(parentId) : null;
  const inPlanning = createContext.origin === 'gantt' || !!(parent && parent.inPlanning);
  return {
    id: '', parentId, title: '', description: '', state: 'Not started', priority: 'P2', owners: [],
    tags: parent ? parent.tags || [] : [], inPlanning, start: '', end: '', due: '', progress: 0, milestone: false, locked: false,
    type: '', frequency: '', series: null, occurrence: null, links: []
  };
}

function openTaskForCreate(ctx) {
  if (!canEdit()) return;
  currentTask = null;
  createContext = Object.assign({ parentId: '', origin: currentView === 'gantt' ? 'gantt' : 'kanban' }, ctx || {});
  fillTaskForm(newTaskDraft(createContext.parentId));
  fillTemplatePick(false);
  document.getElementById('btnSaveTask').textContent = t('action.create');
  document.getElementById('taskModal').classList.add('active');
  document.getElementById('inputTitle').focus();
}

/** opts.deps : d\xE9plie la rubrique D\xE9pendances (clic sur une fl\xE8che du graphe). */
function openTask(id, opts) {
  const task = tree.byId.get(id);
  if (!task) return;
  currentTask = task;
  fillTaskForm(task);
  fillTemplatePick(true);
  document.getElementById('btnSaveTask').textContent = t('action.save');
  document.getElementById('taskModal').classList.add('active');
  loadActivity(task.id);
  if (opts && opts.deps) revealSection('deps');
}

function fillTaskForm(task) {
  const editing = !!task.id;
  closeDatePop();
  resetSections();
  const ro = !canEdit();
  document.getElementById('editTaskId').value = task.id;
  document.getElementById('inputTitle').value = task.title;
  renderBreadcrumb(task);
  showSource(editing ? task : null);
  document.getElementById('inputState').value = task.state || 'Not started';
  setSelectValue('inputPriority', task.priority, 'P2');
  document.getElementById('inputDue').value = task.due || '';
  setPicker('inputOwner', (task.owners || []).map(p => p.name));
  setPicker('inputTags', task.tags || []);
  setPicker('inputType', splitTypes(task.type));
  fillParentSelect(task);
  fillRecurrence(task);
  document.getElementById('inputInPlanning').checked = !!task.inPlanning;
  document.getElementById('inputStart').value = task.start || '';
  document.getElementById('inputEnd').value = task.end || '';
  document.getElementById('inputMilestone').checked = !!task.milestone;
  syncDuration();
  document.getElementById('inputProgress').value = task.progress || 0;
  document.getElementById('inputLocked').checked = !!task.locked;
  document.getElementById('inputDescription').value = task.description || '';
  setFormLinks(task.links || []);
  renderCustomFields(task);
  setFormDeps(task);
  document.getElementById('btnDeleteTask').hidden = !editing || ro;
  renderTaskMenu(task);
  // Une t\xE2che venue de Google Tasks qui n'a rien \xE0 faire dans ce projet : on la retire sans la supprimer dans Google.
  document.getElementById('btnRemoveTask').hidden = !editing || ro || !task.googleTaskLinked || descendantsOf(task.id).length > 0;
  document.getElementById('btnSaveTask').hidden = ro;
  document.getElementById('inputComment').value = '';
  document.querySelector('.comment-box').hidden = !editing || ro;
  if (!editing) {
    activityItems = [];
    renderActivityTabs();
    document.getElementById('activityList').innerHTML = \`<li class="activity-empty">\${escapeHtml(t('activity.saveFirst'))}</li>\`;
  }
  // Lecteur : tout est gris\xE9, rien n'est envoy\xE9.
  document.querySelectorAll('#taskModal .task-main input, #taskModal .task-main select, #taskModal .task-main textarea, #inputTitle')
    .forEach(el => { el.disabled = ro; });
  ['inputOwner', 'inputTags', 'inputType'].forEach(id => setPickerDisabled(id, ro));
  // Apr\xE8s le grisage des lecteurs : ces deux blocs d\xE9sactivent aussi des champs pour un \xE9diteur
  // (dates calcul\xE9es d'un parent, sous-t\xE2che au dernier niveau).
  renderPlanningBox();
  renderSubtasks();
}

const CF_ICONS = { text: 'Aa', number: '#', date: '\u{1F4C5}', select: '\u25BE', checkbox: '\u2611' };

/** Valeurs montr\xE9es dans la section, gard\xE9es pour la redessiner sans perdre la saisie. */
let cfValues = {};
/** Champs affich\xE9s sur la carte ouverte (ids), null = tous ; repris d'un mod\xE8le ou retir\xE9s \xE0 la main. */
let cfActive = null;

const cfEmpty = v => v === undefined || v === null || v === '' || v === false;

function canManageProject() {
  return !!(board && board.project && board.project.role === 'admin');
}

/**
 * Champs personnalis\xE9s du projet dans la fiche, \xE0 la mani\xE8re de ClickUp : une
 * ligne par champ (ic\xF4ne du type et nom, puis la valeur), section repliable,
 * vides masquables, et \xAB + \xBB pour qu'un admin du projet cr\xE9e un champ sur place.
 * \`keep\` : un champ montr\xE9 m\xEAme vide (celui qu'on vient de cr\xE9er).
 */
function renderCustomFields(task, keep) {
  const defs = (board && board.fields) || [];
  const values = cfValues = Object.assign({}, task.fields || {});
  if (keep === undefined) cfActive = task.activeFields && task.activeFields.length ? new Set(task.activeFields) : null;
  else if (cfActive && keep) cfActive.add(keep);
  const admin = canManageProject() && canEdit();
  const box = document.getElementById('customFieldsBox');
  box.open = !prefs.cfClosed;
  box.classList.toggle('hide-empty', !!prefs.cfHideEmpty);
  document.getElementById('btnCfAdd').hidden = !admin;
  document.getElementById('cfEmpty').hidden = defs.length > 0;
  document.getElementById('cfAddRow').hidden = true;
  document.getElementById('inputCfType').innerHTML = Object.keys(CF_ICONS)
    .map(x => \`<option value="\${x}">\${CF_ICONS[x]} \${escapeHtml(t('ftype.' + x))}</option>\`).join('');
  syncCfTypeOptions();
  document.getElementById('customFieldsGrid').innerHTML = defs.map(f => {
    const v = cfEmpty(values[f.id]) ? '' : values[f.id];
    const attrs = \`id="cf-\${escapeHtml(f.id)}" data-cf="\${escapeHtml(f.id)}"\`;
    let control;
    if (f.type === 'checkbox') {
      control = \`<input type="checkbox" \${attrs}\${v ? ' checked' : ''}>\`;
    } else if (f.type === 'select') {
      // Une valeur retir\xE9e de la liste depuis reste affich\xE9e, pour ne pas la perdre \xE0 l'enregistrement.
      const options = v && f.options.indexOf(v) < 0 ? f.options.concat([v]) : f.options;
      control = \`<select \${attrs}><option value=""></option>\${options.map(o => \`<option value="\${escapeHtml(o)}"\${o === v ? ' selected' : ''}>\${escapeHtml(o)}</option>\`).join('')}</select>\`;
    } else {
      const type = f.type === 'number' ? 'number" step="any' : f.type === 'date' ? 'date' : 'text';
      control = \`<input type="\${type}" \${attrs} value="\${escapeHtml(String(v))}">\`;
    }
    const empty = v === '' && f.id !== keep;
    const off = cfActive && !cfActive.has(f.id);
    return \`<div class="cf-row\${empty ? ' is-empty' : ''}\${off ? ' is-off' : ''}" data-row="\${escapeHtml(f.id)}"><label for="cf-\${escapeHtml(f.id)}" title="\${escapeHtml(t('ftype.' + f.type))}">\`
      + \`<span class="cf-icon">\${CF_ICONS[f.type] || ''}</span>\${escapeHtml(f.name)}</label>\${control}\`
      + (canEdit() ? \`<button type="button" class="cf-off" data-off="\${escapeHtml(f.id)}" title="\${escapeHtml(t('cf.off'))}" aria-label="\xD7">\xD7</button>\` : '') + '</div>';
  }).join('');
  document.querySelectorAll('#customFieldsGrid .cf-off').forEach(b => b.addEventListener('click', () => setFieldActive(b.dataset.off, false)));
  syncCustomFieldsHead();
}

/** Compteur \xAB remplis/total \xBB et libell\xE9 du bouton des vides. */
function syncCustomFieldsHead() {
  const defs = (board && board.fields) || [];
  const typed = readCustomFields() || {};
  const shown = defs.filter(f => !cfActive || cfActive.has(f.id));
  const filled = shown.filter(f => !cfEmpty(typed[f.id])).length;
  document.getElementById('cfCount').textContent = shown.length ? \`\${filled}/\${shown.length}\` : '';
  // Champs retir\xE9s de cette carte : une liste pour en remettre un.
  const pick = document.getElementById('inputCfShow');
  const hiddenDefs = defs.filter(f => cfActive && !cfActive.has(f.id));
  pick.hidden = !hiddenDefs.length || !canEdit();
  pick.innerHTML = \`<option value="">\${escapeHtml(t('cf.showFieldPick'))}</option>\` +
    hiddenDefs.map(f => \`<option value="\${escapeHtml(f.id)}">\${escapeHtml(f.name)}</option>\`).join('');
  const btn = document.getElementById('btnCfHideEmpty');
  const hidden = document.querySelectorAll('#customFieldsGrid .cf-row.is-empty').length;
  btn.hidden = !defs.length;
  btn.textContent = prefs.cfHideEmpty ? t('cf.showEmpty', { count: hidden }) : t('cf.hideEmpty');
}

/** Affiche ou retire un champ de la carte ouverte ; un champ retir\xE9 perd sa valeur. */
function setFieldActive(id, on) {
  const defs = (board && board.fields) || [];
  if (!cfActive) cfActive = new Set(defs.map(f => f.id));
  const row = document.querySelector(\`#customFieldsGrid .cf-row[data-row="\${CSS.escape(id)}"]\`);
  if (!row) return;
  if (on) {
    cfActive.add(id);
    row.classList.remove('is-off', 'is-empty');
    const el = row.querySelector('[data-cf]');
    if (el) el.focus();
  } else {
    cfActive.delete(id);
    const el = row.querySelector('[data-cf]');
    if (el) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; }
    row.classList.add('is-off');
  }
  syncCustomFieldsHead();
}

/** Ce que la carte enregistre : [] = tous les champs (un nouveau champ du projet y appara\xEEtra). */
function readActiveFields() {
  const defs = (board && board.fields) || [];
  if (!cfActive || defs.every(f => cfActive.has(f.id))) return [];
  return defs.filter(f => cfActive.has(f.id)).map(f => f.id);
}

function toggleCfHideEmpty(e) {
  e.preventDefault();
  prefs.cfHideEmpty = !prefs.cfHideEmpty;
  savePrefs();
  // Les lignes vid\xE9es depuis l'ouverture de la fiche rejoignent les vides au prochain basculement.
  const typed = readCustomFields() || {};
  document.querySelectorAll('#customFieldsGrid .cf-row').forEach(row => {
    const el = row.querySelector('[data-cf]');
    row.classList.toggle('is-empty', cfEmpty(el.type === 'checkbox' ? el.checked : typed[el.dataset.cf]));
  });
  document.getElementById('customFieldsBox').classList.toggle('hide-empty', prefs.cfHideEmpty);
  syncCustomFieldsHead();
}

function toggleCfAddRow(e) {
  e.preventDefault();
  const box = document.getElementById('customFieldsBox');
  const row = document.getElementById('cfAddRow');
  box.open = true;
  row.hidden = !row.hidden;
  if (!row.hidden) document.getElementById('inputCfName').focus();
}

function syncCfTypeOptions() {
  document.getElementById('inputCfOptions').hidden = document.getElementById('inputCfType').value !== 'select';
}

/** Cr\xE9e le champ dans le projet (admins, rev\xE9rifi\xE9 c\xF4t\xE9 serveur) et le montre aussit\xF4t dans la fiche. */
function createCustomField() {
  const name = document.getElementById('inputCfName').value.trim();
  const type = document.getElementById('inputCfType').value;
  const options = document.getElementById('inputCfOptions').value;
  const btn = document.getElementById('btnCfCreate');
  const before = new Set(((board && board.fields) || []).map(f => f.id));
  setBusy(btn, true);
  run('saveField', board.project.code, { name, type, options }).then(fields => {
    setBusy(btn, false);
    const typed = readCustomFields() || {};
    board.fields = fields;
    const added = fields.find(f => !before.has(f.id));
    ['inputCfName', 'inputCfOptions'].forEach(id => { document.getElementById(id).value = ''; });
    renderCustomFields({ fields: Object.assign({}, cfValues, typed) }, added ? added.id : '');
    showToast(t('cf.created', { name }));
    if (added) document.getElementById('cf-' + added.id).focus();
  }, err => { setBusy(btn, false); failure(err); });
}

/** Valeurs saisies des champs personnalis\xE9s, ou null si le projet n'en a pas. */
function readCustomFields() {
  const out = {};
  document.querySelectorAll('#customFieldsGrid [data-cf]').forEach(el => { out[el.dataset.cf] = el.type === 'checkbox' ? el.checked : el.value; });
  return Object.keys(out).length ? out : null;
}

function renderBreadcrumb(task) {
  const box = document.getElementById('taskBreadcrumb');
  const chain = task.id ? ancestorsOf(task) : (task.parentId && tree.byId.get(task.parentId) ? ancestorsOf(tree.byId.get(task.parentId)).concat([tree.byId.get(task.parentId)]) : []);
  box.innerHTML = [\`<span>\${escapeHtml(board.project.name || board.project.code)}</span>\`]
    .concat(chain.map(a => \`<a href="#" data-id="\${escapeHtml(a.id)}">\${escapeHtml(a.title)}</a>\`)).join(' \u203A ');
  box.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
}

function showSource(task) {
  const link = document.getElementById('taskSourceLink');
  const url = safeUrl(task && task.sourceUrl);
  link.hidden = !(task && (url || task.source));
  if (link.hidden) return;
  link.href = url || '#';
  link.textContent = '\u{1F517} ' + t('source.link') + ' \xB7 ' + sourceText(task);
  link.title = task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '';
}

/** Parents possibles : pas soi-m\xEAme ni sa branche, et la branche d\xE9plac\xE9e tient dans board.maxDepth niveaux. */
function fillParentSelect(task) {
  const select = document.getElementById('inputParent');
  const branch = task.id ? heightOf(task.id) : 1;
  const excluded = new Set(task.id ? [task.id].concat(descendantsOf(task.id).map(d => d.id)) : []);
  const options = [];
  const walk = (list, depth) => list.slice().sort(byOrder).forEach(x => {
    if (excluded.has(x.id)) return;
    if (depth + branch <= board.maxDepth) options.push(\`<option value="\${escapeHtml(x.id)}">\${'  '.repeat(depth - 1).replace(/ /g, '\xA0')}\${depth > 1 ? '\u2514 ' : ''}\${escapeHtml(x.title)}</option>\`);
    walk(kids(x.id), depth + 1);
  });
  walk(tree.roots, 1);
  select.innerHTML = \`<option value="">\${escapeHtml(t('task.root'))}</option>\` + options.join('');
  select.value = task.parentId && tree.byId.has(task.parentId) ? task.parentId : '';
}

function renderPlanningBox() {
  const on = document.getElementById('inputInPlanning').checked;
  document.getElementById('planningFields').hidden = !on;
  document.getElementById('inputMilestone').closest('.chip-check').hidden = !on;
  document.getElementById('inputLocked').closest('.chip-check').hidden = !on;
  const hint = document.getElementById('rollupHint');
  const id = document.getElementById('editTaskId').value;
  const planned = id ? kids(id).filter(k => k.inPlanning) : [];
  const r = id && board.rollups[id];
  const fromChildren = on && planned.length > 0;
  ['inputStart', 'inputDuration', 'inputEnd', 'inputProgress'].forEach(x => { document.getElementById(x).disabled = fromChildren || !canEdit(); });
  if (isMilestoneForm()) {
    document.getElementById('inputDuration').disabled = true;
    document.getElementById('inputEnd').disabled = true;
    document.getElementById('inputDuration').value = '0';
  }
  const lines = [];
  if (fromChildren && r) lines.push(t('planning.rollup', { start: formatDate(r.start) || '\u2026', end: formatDate(r.end) || '\u2026', progress: r.progress || 0 }));
  if (r && r.openOutside) lines.push(t('planning.rollupOutside', { n: r.openOutside }));
  hint.textContent = lines.join(' ');
  hint.hidden = !lines.length;
  renderDates();
  syncSections();
}

// --- Sections de la fiche : une section vide est repli\xE9e en action \xAB Ajouter\u2026 \xBB ---
// Une section montr\xE9e le reste jusqu'\xE0 la fermeture de la fiche, m\xEAme vid\xE9e entre-temps.
const revealed = { recurrence: false, deps: false, fields: false, links: false, subtasks: false };

function resetSections() {
  Object.keys(revealed).forEach(k => { revealed[k] = false; });
  document.getElementById('parentRow').hidden = true;
}

function syncSections() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const on = document.getElementById('inputInPlanning').checked;
  const task = id ? tree.byId.get(id) : null;
  const defs = (board && board.fields) || [];
  const fieldsAllowed = defs.length > 0 || (canManageProject() && !ro);
  if (defs.some(f => !cfEmpty(cfValues[f.id])) || cfActive) revealed.fields = true;
  if (document.getElementById('depsTotal').textContent) revealed.deps = true;
  if (formLinks.length) revealed.links = true;
  if (id && kids(id).length) revealed.subtasks = true;
  if (document.getElementById('inputRecurrence').value) revealed.recurrence = true;
  const show = (elId, visible) => { document.getElementById(elId).hidden = !visible; return visible; };
  const fields = show('customFieldsBox', fieldsAllowed && revealed.fields);
  const deps = show('depsBox', on && revealed.deps);
  const links = show('linksBox', revealed.links);
  const subtasks = show('subtasksBox', revealed.subtasks);
  const repeatAllowed = !document.getElementById('recurrenceGroup').hidden;
  const recurrence = show('recurrenceSection', repeatAllowed && revealed.recurrence);
  const actions = [
    show('actFields', !ro && fieldsAllowed && !fields),
    show('actSubtask', !ro && !subtasks && !!task && depthOf(task) < board.maxDepth),
    // Hors planning aussi : un lien n'a de sens qu'au Gantt, l'action y met donc la t\xE2che.
    show('actDeps', !ro && !!id && !deps),
    show('actLink', !ro && !links),
    show('actRepeat', !ro && repeatAllowed && !recurrence)
  ];
  document.getElementById('addActions').hidden = !actions.some(Boolean);
  document.getElementById('btnMoveTask').hidden = ro;
}

/** Ouvre une section repli\xE9e et y place le curseur. */
function revealSection(kind) {
  revealed[kind] = true;
  const planning = document.getElementById('inputInPlanning');
  if (kind === 'deps' && !planning.checked && canEdit()) {
    planning.checked = true;
    planning.dispatchEvent(new Event('change'));
    showToast(t('deps.putInPlanning'));
  }
  syncSections();
  if (kind === 'fields') {
    const box = document.getElementById('customFieldsBox');
    box.open = true;
    if (!((board && board.fields) || []).length) toggleCfAddRow();
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'subtasks') {
    document.getElementById('inputNewSubtask').focus();
  } else if (kind === 'deps') {
    const box = document.getElementById('depsBox');
    box.open = true;
    box.scrollIntoView({ block: 'nearest' });
  } else if (kind === 'links') {
    showLinkAddForm();
  } else if (kind === 'recurrence') {
    const select = document.getElementById('inputRecurrence');
    select.scrollIntoView({ block: 'center' });
    select.focus();
  }
}

// --- T\xE2ches pr\xE9c\xE9dentes (onglet \xAB Pr\xE9d\xE9cesseurs \xBB de MS Project, D-031) ---
// La fiche garde sa liste en cours d'\xE9dition ; elle part avec l'enregistrement,
// le serveur refuse boucle et lien parent / sous-t\xE2che et recale le planning.

let formDeps = [];
let formSuccs = []; // { id: t\xE2che suivante, type, lag, removed } : le lien est stock\xE9 sur la suivante
let depChoices = new Map(); // texte propos\xE9 dans la liste -> id de t\xE2che
let succChoices = new Map();
let editingLinks = new Set(); // liens ouverts en modification ('p' ou 's' + id de l'autre t\xE2che)

function G() { return window.ProjectsGanttMap; }

function depsTokens(task) {
  return ((task && task.dependencies) || []).map(d => G().parseDep(d)).filter(Boolean).map(d => G().formatDep(d));
}

function setFormDeps(task) {
  const seen = new Set();
  formDeps = ((task && task.dependencies) || []).map(d => G().parseDep(d))
    .filter(d => d && d.id !== task.id && !seen.has(d.id) && seen.add(d.id));
  formSuccs = task && task.id ? successorLinks(task.id).map(({ task: x, dep }) => ({ id: x.id, type: dep.type, lag: dep.lag, removed: false })) : [];
  document.getElementById('inputDepSearch').value = '';
  document.getElementById('inputSuccSearch').value = '';
  editingLinks = new Set();
  ['predAddRow', 'succAddRow'].forEach(x => { document.getElementById(x).hidden = true; });
  renderDeps();
}

/** T\xE2ches qui d\xE9pendent de \`id\`, avec le lien tel qu'elles le portent. */
function successorLinks(id) {
  const out = [];
  (board.tasks || []).forEach(x => {
    if (x.id === id) return;
    const dep = depsTokens(x).map(tok => G().parseDep(tok)).find(d => d.id === id);
    if (dep) out.push({ task: x, dep });
  });
  return out;
}

/**
 * Liens vers les suivantes modifi\xE9s dans la fiche : la nouvelle liste de
 * d\xE9pendances de chaque suivante concern\xE9e, \xE0 envoyer apr\xE8s la t\xE2che elle-m\xEAme.
 */
function successorUpdates(selfId) {
  const out = [];
  formSuccs.forEach(f => {
    const x = tree.byId.get(f.id);
    if (!x) return;
    const before = depsTokens(x);
    const mine = G().formatDep({ id: selfId, type: f.type, lag: f.lag });
    const after = before.map(tok => G().parseDep(tok).id !== selfId ? tok : f.removed ? null : mine).filter(Boolean);
    if (!f.removed && !before.some(tok => G().parseDep(tok).id === selfId)) after.push(mine); // successeur ajout\xE9 ici
    if (after.join(',') !== before.join(',')) out.push({ id: f.id, dependencies: after });
  });
  return out;
}

function depLabel(task) {
  const parent = parentOf(task);
  return task.title + (parent ? ' \u2014 ' + parent.title : '');
}

function linkTypeText(type) {
  return G().translate(currentLang, 'link' + type);
}

/** Le board tel que la fiche le laisserait : liens de la t\xE2che et de ses successeurs en cours d'\xE9dition. */
function formBoard(selfId) {
  const succ = new Map(successorUpdates(selfId).map(u => [u.id, u.dependencies]));
  const tasks = (board.tasks || []).map(x => x.id === selfId
    ? Object.assign({}, x, { inPlanning: true, dependencies: formDeps.map(d => G().formatDep(d)) })
    : succ.has(x.id) ? Object.assign({}, x, { dependencies: succ.get(x.id) }) : x);
  return Object.assign({}, board, { tasks });
}

/**
 * T\xE2ches qui peuvent devenir pr\xE9d\xE9cesseurs (\`pred\`) ou successeurs : m\xEAme r\xE8gle
 * que le trac\xE9 dans le Gantt (checkLink : au planning, pas de doublon, de boucle
 * ni de lien avec sa t\xE2che parente ou ses sous-t\xE2ches).
 */
function depCandidates(selfId, pred) {
  const b = formBoard(selfId);
  return (board.tasks || []).filter(x => x.id !== selfId && x.inPlanning
    && !G().checkLink(b, pred ? x.id : selfId, pred ? selfId : x.id, '0'));
}

/** Texte propos\xE9 -> id ; deux t\xE2ches de m\xEAme titre sous le m\xEAme parent : l'identifiant les distingue. */
function fillChoices(datalistId, list) {
  const choices = new Map();
  list.sort(byOrder).forEach(x => choices.set(choices.has(depLabel(x)) ? depLabel(x) + ' (' + x.id + ')' : depLabel(x), x.id));
  document.getElementById(datalistId).innerHTML = [...choices.keys()].map(k => \`<option value="\${escapeHtml(k)}"></option>\`).join('');
  return choices;
}

function renderDeps() {
  const id = document.getElementById('editTaskId').value;
  const ro = !canEdit();
  const list = document.getElementById('depsList');
  document.getElementById('depsCount').textContent = formDeps.length ? '(' + formDeps.length + ')' : '';
  renderLinkRows(document.getElementById('depsList'), formDeps, 'p', ro, i => { formDeps.splice(i, 1); });

  // \xAB + \xBB : pas pour un lecteur ; une carte pas encore enregistr\xE9e n'a pas d'identifiant \xE0 lier.
  ['btnAddPred', 'btnAddSucc'].forEach(b => { const btn = document.getElementById(b); btn.hidden = ro; btn.disabled = !id; btn.title = id ? t(b === 'btnAddPred' ? 'deps.addPred' : 'deps.addSucc') : t('deps.saveFirst'); });
  depChoices = fillChoices('depsCandidates', id && !ro ? depCandidates(id, true) : []);
  succChoices = fillChoices('succCandidates', id && !ro ? depCandidates(id, false) : []);

  // Liens pos\xE9s sur une t\xE2che parente : ils s'appliquent aussi \xE0 celle-ci (Gantt, graphe),
  // mais se retirent depuis la fiche du parent ; on les montre pour qu'on sache o\xF9 aller.
  const task = id ? tree.byId.get(id) : null;
  const inherited = [];
  (task ? ancestorsOf(task) : []).forEach(a => depsTokens(a).forEach(tok => inherited.push({ via: a, dep: G().parseDep(tok) })));
  document.getElementById('depsCount').textContent = formDeps.length + inherited.length ? '(' + (formDeps.length + inherited.length) + ')' : '';
  document.getElementById('inheritedBox').hidden = !inherited.length;
  const inheritedList = document.getElementById('inheritedList');
  inheritedList.innerHTML = inherited.map(({ via, dep }) => {
    const pred = tree.byId.get(dep.id);
    const lag = dep.lag ? ' ' + t('deps.lagShort', { n: (dep.lag > 0 ? '+' : '') + dep.lag }) : '';
    return \`<li><span>\${escapeHtml(pred ? pred.title : dep.id)} \xB7 <span class="dep-kind">\${escapeHtml(linkTypeText(dep.type) + lag)}</span></span>\`
      + \`<a href="#" data-id="\${escapeHtml(via.id)}" class="dep-kind">\${escapeHtml(t('deps.via', { title: via.title }))}</a></li>\`;
  }).join('');
  inheritedList.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));

  // T\xE2ches suivantes : le lien est port\xE9 par la suivante ; il part avec l'enregistrement de cette fiche.
  const shown = formSuccs.filter(f => !f.removed);
  document.getElementById('succCount').textContent = shown.length ? '(' + shown.length + ')' : '';
  const total = formDeps.length + inherited.length + shown.length;
  document.getElementById('depsTotal').textContent = total ? '(' + total + ')' : '';
  renderLinkRows(document.getElementById('succList'), formSuccs, 's', ro, i => { formSuccs[i].removed = true; });
}

/**
 * Une ligne par lien : la t\xE2che, son type et son d\xE9calage en clair, \u270E pour
 * les modifier sur place, \u{1F5D1} pour retirer ce lien seul. \`kind\` ('p'|'s')
 * distingue pr\xE9d\xE9cesseurs et successeurs dans \`editingLinks\`.
 */
function renderLinkRows(list, links, kind, ro, remove) {
  const typeOptions = G().LINK_TYPES.map(k => \`<option value="\${k}">\${escapeHtml(linkTypeText(k))}</option>\`).join('');
  list.innerHTML = links.map((d, i) => {
    if (d.removed) return '';
    const task = tree.byId.get(d.id);
    const name = task ? \`<a href="#" data-id="\${escapeHtml(d.id)}" title="\${escapeHtml(depLabel(task))}">\${escapeHtml(task.title)}</a>\`
      : \`<span class="dep-missing">\${escapeHtml(d.id)} \xB7 \${escapeHtml(t('deps.missing'))}</span>\`;
    const editing = !ro && editingLinks.has(kind + d.id);
    const lag = d.lag ? ' ' + t('deps.lagShort', { n: (d.lag > 0 ? '+' : '') + d.lag }) : '';
    const detail = editing
      ? \`<span class="dep-edit"><select data-dep-type>\${typeOptions}</select><input type="number" step="1" data-dep-lag value="\${d.lag}" title="\${escapeHtml(t('deps.lag'))}"></span>\`
      : \`<span class="dep-kind">\${escapeHtml(linkTypeText(d.type) + lag)}</span>\`;
    const actions = ro ? '' : \`<span class="dep-actions">\`
      + \`<button type="button" class="dep-icon\${editing ? ' active' : ''}" data-dep-edit title="\${escapeHtml(t(editing ? 'deps.editDone' : 'deps.edit'))}">\${editing ? '\u2713' : '\u270E'}</button>\`
      + \`<button type="button" class="dep-icon dep-remove" data-dep-remove title="\${escapeHtml(t('deps.remove'))}">\u{1F5D1}</button></span>\`;
    return \`<li data-i="\${i}">\${name}\${detail}\${actions}</li>\`;
  }).join('');
  list.querySelectorAll('li').forEach(li => {
    const i = Number(li.dataset.i);
    const d = links[i];
    const select = li.querySelector('select');
    if (select) {
      select.value = d.type;
      select.addEventListener('change', () => { d.type = select.value; });
      const lag = li.querySelector('input');
      lag.addEventListener('change', () => { d.lag = Math.round(Number(lag.value)) || 0; lag.value = d.lag; });
    }
    const edit = li.querySelector('[data-dep-edit]');
    if (edit) edit.addEventListener('click', () => {
      if (!editingLinks.delete(kind + d.id)) editingLinks.add(kind + d.id);
      renderDeps();
    });
    const rm = li.querySelector('[data-dep-remove]');
    if (rm) rm.addEventListener('click', () => { editingLinks.delete(kind + d.id); remove(i); renderDeps(); });
    const a = li.querySelector('a');
    if (a) a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); });
  });
}

/** Choix dans une liste propos\xE9e : lien du type choisi, sans d\xE9calage, vers un pr\xE9d\xE9cesseur ou un successeur. */
function addLinkFromSearch(pred) {
  const search = document.getElementById(pred ? 'inputDepSearch' : 'inputSuccSearch');
  const choices = pred ? depChoices : succChoices;
  const text = search.value.trim();
  if (!text) return;
  let id = choices.get(text);
  if (!id) {
    // Saisie libre : le seul titre qui contient le texte tap\xE9.
    const low = text.toLowerCase();
    const hits = [...choices.entries()].filter(([k]) => k.toLowerCase().indexOf(low) >= 0);
    if (hits.length === 1) id = hits[0][1];
    else { if (!hits.length) showToast(t('deps.noMatch'), true); return; }
  }
  const type = document.getElementById(pred ? 'inputPredType' : 'inputSuccType').value || 'FS';
  if (pred) formDeps.push({ id, type, lag: 0 });
  else {
    const old = formSuccs.find(f => f.id === id); // retir\xE9 puis repris : on le ranime
    if (old) Object.assign(old, { removed: false, type, lag: 0 });
    else formSuccs.push({ id, type, lag: 0, removed: false });
  }
  search.value = '';
  renderDeps();
  search.focus();
}

function wireDeps() {
  [['btnAddPred', 'predAddRow', 'inputPredType', 'inputDepSearch'], ['btnAddSucc', 'succAddRow', 'inputSuccType', 'inputSuccSearch']]
    .forEach(([b, row, type, search]) => {
      document.getElementById(b).addEventListener('click', () => {
        const r = document.getElementById(row);
        const select = document.getElementById(type);
        if (!select.options.length) select.innerHTML = G().LINK_TYPES.map(k => \`<option value="\${k}">\${escapeHtml(linkTypeText(k))}</option>\`).join('');
        if (r.hidden) select.value = 'FS';
        r.hidden = false;
        document.getElementById(search).focus();
      });
    });
  [['inputDepSearch', true], ['inputSuccSearch', false]].forEach(([sid, pred]) => {
    const search = document.getElementById(sid);
    // Un clic dans la liste propos\xE9e remplit le champ d'une valeur exacte : on l'ajoute tout de suite.
    search.addEventListener('input', () => { if ((pred ? depChoices : succChoices).has(search.value)) addLinkFromSearch(pred); });
    search.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addLinkFromSearch(pred); } });
  });
}

function renderSubtasks() {
  const id = document.getElementById('editTaskId').value;
  const list = document.getElementById('subtasksList');
  const input = document.getElementById('inputNewSubtask');
  const subs = id ? kids(id).slice().sort(byOrder) : [];
  const task = id ? tree.byId.get(id) : null;
  const full = task && depthOf(task) >= board.maxDepth;
  document.getElementById('subtasksCount').textContent = subs.length ? \`(\${subs.filter(isDone).length}/\${subs.length})\` : '';
  list.innerHTML = subs.map(s => \`<li class="\${isDone(s) ? 'done' : ''}">
      <input type="checkbox" data-id="\${escapeHtml(s.id)}"\${isDone(s) ? ' checked' : ''}\${canEdit() ? '' : ' disabled'}>
      <a href="#" data-id="\${escapeHtml(s.id)}">\${escapeHtml(s.title)}</a>
      \${kids(s.id).length ? \`<span class="sub-count">\u2610 \${kids(s.id).filter(isDone).length}/\${kids(s.id).length}</span>\` : ''}
      \${s.inPlanning ? \`<span class="sub-count" title="\${escapeHtml(t('task.inPlanning'))}">\u25A4</span>\` : ''}
      <span class="card-members">\${ownerAvatars(s)}</span>
    </li>\`).join('');
  list.querySelectorAll('input[type=checkbox]').forEach(cb => cb.addEventListener('change', () => {
    changeState(cb.dataset.id, cb.checked ? 'Done' : 'Not started');
    setTimeout(renderSubtasks, 0);
  }));
  list.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openTask(a.dataset.id); }));
  input.hidden = !canEdit();
  input.disabled = !id || full;
  subtaskChoices = fillChoices('subtaskCandidates', id && !full && canEdit() ? subtaskCandidates(id) : []);
  input.placeholder = !id ? t('subtasks.saveFirst') : full ? t('subtasks.maxDepth', { n: board.maxDepth }) : t('subtasks.addPlaceholder');
}

let subtaskChoices = new Map(); // texte propos\xE9 dans la liste -> id de t\xE2che

/** T\xE2ches existantes qu'on peut ranger sous \`parentId\` : ni lui, ni ses anc\xEAtres, ni ses enfants, et la branche tient dans board.maxDepth. */
function subtaskCandidates(parentId) {
  const parent = tree.byId.get(parentId);
  if (!parent) return [];
  const room = board.maxDepth - depthOf(parent);
  const excluded = new Set([parentId].concat(ancestorsOf(parent).map(a => a.id), kids(parentId).map(k => k.id)));
  return (board.tasks || []).filter(x => !excluded.has(x.id) && heightOf(x.id) <= room);
}

/** Range une t\xE2che existante sous la carte ouverte (m\xEAme r\xE8gle que \xAB D\xE9placer\u2026 \xBB depuis la sous-t\xE2che). */
function attachSubtask(childId) {
  const input = document.getElementById('inputNewSubtask');
  const parentId = document.getElementById('editTaskId').value;
  const child = tree.byId.get(childId);
  if (!child || !parentId) return;
  input.value = '';
  input.disabled = true;
  const code = currentCode;
  run('moveTask', code, childId, parentId, null, space()).then(tasks => {
    if (code !== currentCode) return;
    board.tasks = tasks;
    tree = buildTree(board.tasks);
    const parent = tree.byId.get(parentId);
    // Une sous-t\xE2che au planning y fait entrer son nouveau parent : la fiche ouverte suit.
    if (parent && currentTask && currentTask.id === parentId && parent.inPlanning && !currentTask.inPlanning) {
      currentTask = parent;
      document.getElementById('inputInPlanning').checked = true;
      renderPlanningBox();
    }
    input.disabled = false;
    revealed.subtasks = true;
    renderSubtasks();
    syncSections();
    render();
    refreshRollups();
    loadActivity(parentId, true);
    showToast(t('subtasks.attached', { title: child.title, parent: parent ? parent.title : '' }));
  }, err => { input.disabled = false; failure(err); });
}

function addSubtask() {
  const input = document.getElementById('inputNewSubtask');
  const parentId = document.getElementById('editTaskId').value;
  const title = input.value.trim();
  if (!title || !parentId) return;
  input.value = '';
  input.disabled = true;
  run('createTask', currentCode, { title, parentId, origin: 'kanban' }, space()).then(task => {
    patchLocal(task);
    input.disabled = false;
    input.focus();
    renderSubtasks();
    render();
    refreshRollups();
    loadActivity(parentId, true);
  }, err => { input.disabled = false; input.value = title; failure(err); });
}

function closeTask() {
  closeDatePop();
  document.getElementById('taskModal').classList.remove('active');
  currentTask = null;
}

/** Ce que le formulaire envoie (hors parent et \xAB au planning \xBB, trait\xE9s \xE0 part). */
function readTaskForm() {
  const input = {
    title: document.getElementById('inputTitle').value.trim(),
    state: document.getElementById('inputState').value,
    priority: document.getElementById('inputPriority').value,
    due: document.getElementById('inputDue').value,
    owners: selectedOwners(),
    tags: pickers.inputTags.selected.slice(),
    type: pickers.inputType.selected.join(', '),
    description: document.getElementById('inputDescription').value,
    links: formLinks.slice(),
    milestone: document.getElementById('inputMilestone').checked,
    locked: document.getElementById('inputLocked').checked
  };
  if (!document.getElementById('inputStart').disabled) {
    input.start = document.getElementById('inputStart').value;
    input.end = document.getElementById('inputEnd').value;
    input.progress = Number(document.getElementById('inputProgress').value || 0);
    // Dur\xE9e seule, sans d\xE9but : le serveur date la t\xE2che (lendemain de ses pr\xE9d\xE9cesseurs, sinon aujourd'hui).
    const days = Math.round(Number(document.getElementById('inputDuration').value));
    // Jalon : fin = d\xE9but ; sans d\xE9but, le serveur le date (fin de ses pr\xE9d\xE9cesseurs, sinon aujourd'hui).
    if (input.milestone && document.getElementById('inputInPlanning').checked) input.end = input.start;
    else if (!input.start && days >= 1) { input.duration = days; input.end = ''; }
    // Au planning, la fin tient lieu d'\xE9ch\xE9ance (le champ \xC9ch\xE9ance est masqu\xE9).
    if (document.getElementById('inputInPlanning').checked && input.end) input.due = input.end;
  }
  const fields = readCustomFields();
  if (fields) input.fields = fields;
  const active = readActiveFields();
  if (active.join(',') !== ((currentTask && currentTask.activeFields) || []).join(',')) input.activeFields = active;
  // Liens envoy\xE9s seulement s'ils ont chang\xE9 : un enregistrement sans retouche ne recale rien.
  const deps = formDeps.map(d => G().formatDep(d));
  if (currentTask && deps.join(',') !== depsTokens(currentTask).join(',')) input.dependencies = deps;
  const rule = readRecurrence();
  if (rule) input.recurrence = rule;
  else if (currentTask && currentTask.series) input.recurrence = null;
  return input;
}

// --- R\xE9currence : une s\xE9rie et ses occurrences en sous-t\xE2ches, comme dans MS Project (D-033) ---

function fillRecurrence(task) {
  const select = document.getElementById('inputRecurrence');
  select.innerHTML = \`<option value="">\${escapeHtml(t('recurrence.none'))}</option>\` +
    RECURRENCE_PATTERNS.map(p => \`<option value="\${p}">\${escapeHtml(t('recurrence.' + p))}</option>\`).join('');
  const rule = task.series || null;
  select.value = rule ? rule.pattern : '';
  const today = (board && board.today) || '';
  const start = (rule && rule.start) || task.due || task.start || today;
  document.getElementById('inputRecurrenceEvery').value = rule ? rule.every : 1;
  document.getElementById('inputRecurrenceStart').value = start;
  document.getElementById('inputRecurrenceDuration').value = rule ? rule.duration : 1;
  document.getElementById('inputRecurrenceCount').value = rule && rule.count ? rule.count : 10;
  document.getElementById('inputRecurrenceUntil').value = rule ? rule.until : '';
  document.getElementById(rule && rule.until ? 'recurrenceEndUntil' : 'recurrenceEndCount').checked = true;
  const names = t('recurrence.days').split(',');
  const ticked = rule && rule.days && rule.days.length ? rule.days : [weekdayOf(start)];
  document.getElementById('recurrenceDays').innerHTML = names.map((n, i) =>
    \`<label><input type="checkbox" value="\${i + 1}"\${ticked.indexOf(i + 1) >= 0 ? ' checked' : ''}> \${escapeHtml(n)}</label>\`).join('');
  // Une occurrence ne se r\xE9p\xE8te pas elle-m\xEAme ; une t\xE2che au dernier niveau ne peut pas porter d'occurrences.
  const parent = task.parentId ? tree.byId.get(task.parentId) : null;
  const depth = task.id ? depthOf(task) : (parent ? depthOf(parent) + 1 : 1);
  // Un mod\xE8le n'est pas r\xE9current : sa copie ne reprendrait pas la r\xE8gle.
  document.getElementById('recurrenceGroup').hidden = templateSpace || !!task.occurrence || (!rule && depth >= board.maxDepth);
  const note = document.getElementById('recurrenceNote');
  const series = task.occurrence ? tree.byId.get(task.occurrence.series) : null;
  note.textContent = task.occurrence
    ? t('recurrence.occurrenceOf', { n: task.occurrence.n, title: series ? series.title : '' })
    : !rule && task.frequency && task.frequency !== 'One-off' ? t('recurrence.legacy', { frequency: task.frequency }) : '';
  note.hidden = !note.textContent;
  renderRecurrenceBox();
}

function weekdayOf(iso) {
  const d = /^\\d{4}-\\d{2}-\\d{2}$/.test(iso || '') ? new Date(iso + 'T00:00:00Z') : new Date();
  return ((d.getUTCDay() + 6) % 7) + 1;
}

function renderRecurrenceBox() {
  const pattern = document.getElementById('inputRecurrence').value;
  const shown = !!pattern && !document.getElementById('recurrenceGroup').hidden;
  document.getElementById('recurrenceBox').hidden = !shown;
  if (!shown) return;
  document.getElementById('recurrenceEveryLabel').textContent = t('recurrence.every' + pattern);
  document.getElementById('recurrenceDays').hidden = pattern !== 'Weekly';
  const byCount = document.getElementById('recurrenceEndCount').checked;
  document.getElementById('inputRecurrenceCount').disabled = !byCount || !canEdit();
  document.getElementById('inputRecurrenceUntil').disabled = byCount || !canEdit();
}

/** La r\xE8gle saisie, ou null sans r\xE9currence ; le serveur la v\xE9rifie (fin obligatoire, 100 occurrences au plus). */
function readRecurrence() {
  const pattern = document.getElementById('inputRecurrence').value;
  if (!pattern || document.getElementById('recurrenceGroup').hidden) return null;
  const byCount = document.getElementById('recurrenceEndCount').checked;
  return {
    pattern,
    every: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceEvery').value)) || 1),
    days: pattern === 'Weekly'
      ? [...document.querySelectorAll('#recurrenceDays input:checked')].map(cb => Number(cb.value))
      : [],
    start: document.getElementById('inputRecurrenceStart').value,
    count: byCount ? Math.round(Number(document.getElementById('inputRecurrenceCount').value)) || 0 : 0,
    until: byCount ? '' : document.getElementById('inputRecurrenceUntil').value,
    duration: Math.max(1, Math.round(Number(document.getElementById('inputRecurrenceDuration').value)) || 1)
  };
}

function wireRecurrence() {
  ['inputRecurrence', 'recurrenceEndCount', 'recurrenceEndUntil'].forEach(id =>
    document.getElementById(id).addEventListener('change', renderRecurrenceBox));
}

// --- D\xE9but + dur\xE9e ou d\xE9but + fin : les deux restent d'accord (jours travaill\xE9s du projet, bornes comprises, D-032) ---

function workCalendar() {
  const G = window.ProjectsGanttMap;
  return G.workCalendar(board && board.project && board.project.workingDays);
}

/** Fin d'une t\xE2che de \`days\` jours travaill\xE9s commen\xE7ant \xE0 \`iso\`. */
function endAfterDays(iso, days) {
  const cal = workCalendar();
  const s = cal.startIdx(iso);
  return s === null ? '' : cal.fromIdx(s + days - 1);
}

function daysBetween(start, end) {
  const cal = workCalendar();
  const a = cal.startIdx(start);
  const b = cal.endIdx(end);
  return a === null || b === null || end < start ? 0 : Math.max(1, b - a + 1);
}

function isMilestoneForm() {
  return document.getElementById('inputInPlanning').checked && document.getElementById('inputMilestone').checked;
}

/** Jalon : la fin suit le d\xE9but, dur\xE9e 0. */
function syncMilestone() {
  if (!isMilestoneForm()) { syncDuration(); return; }
  document.getElementById('inputEnd').value = document.getElementById('inputStart').value;
  document.getElementById('inputDuration').value = '0';
}

/** Dur\xE9e affich\xE9e d'apr\xE8s D\xE9but / Fin. */
function syncDuration() {
  if (isMilestoneForm()) { syncMilestone(); return; }
  const days = daysBetween(document.getElementById('inputStart').value, document.getElementById('inputEnd').value);
  document.getElementById('inputDuration').value = days || '';
}

/** Fin recalcul\xE9e d'apr\xE8s D\xE9but + Dur\xE9e. */
function syncEndFromDuration() {
  const start = document.getElementById('inputStart').value;
  const days = Math.round(Number(document.getElementById('inputDuration').value));
  if (start && days >= 1) document.getElementById('inputEnd').value = endAfterDays(start, days);
}

function wireDuration() {
  // D\xE9but chang\xE9 : la dur\xE9e saisie est gard\xE9e, la fin suit ; sans dur\xE9e, on la d\xE9duit de la fin.
  document.getElementById('inputStart').addEventListener('change', () => {
    if (isMilestoneForm()) syncMilestone();
    else if (Number(document.getElementById('inputDuration').value) >= 1) syncEndFromDuration();
    else syncDuration();
  });
  document.getElementById('inputDuration').addEventListener('input', () => { syncEndFromDuration(); renderDates(); });
  document.getElementById('inputEnd').addEventListener('change', syncDuration);
}

// --- Dates : une seule ligne D\xE9but \u2192 \xC9ch\xE9ance, choisie dans un calendrier ---
// Hors planning, l'\xE9ch\xE9ance est la colonne \`due\` ; au planning, c'est la fin (le serveur recopie due = fin).
// Les champs cach\xE9s inputStart / inputEnd / inputDue restent la source de ce que la fiche enregistre.

function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** \`iso\` s'il est travaill\xE9, sinon le jour travaill\xE9 le plus proche dans le sens \`step\` (+1 ou -1). */
function workingFrom(iso, step, cal) {
  let d = iso;
  for (let i = 0; i < 14 && !cal.isWorking(d); i++) d = addDaysIso(d, step);
  return d;
}

/** Raccourcis du calendrier, d'apr\xE8s aujourd'hui et les jours travaill\xE9s du projet. */
function dateShortcuts(today, cal) {
  const monday = addDaysIso(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const nextMonday = addDaysIso(monday, 7);
  const notBefore = iso => (iso < today ? today : iso);
  const monthEnd = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).toISOString().slice(0, 10);
  return [
    { key: 'today', end: today },
    { key: 'tomorrow', end: workingFrom(addDaysIso(today, 1), 1, cal) },
    { key: 'endOfWeek', end: notBefore(workingFrom(addDaysIso(monday, 6), -1, cal)) },
    { key: 'nextWeek', start: workingFrom(nextMonday, 1, cal), end: workingFrom(addDaysIso(nextMonday, 6), -1, cal) },
    { key: 'twoWeeks', end: workingFrom(addDaysIso(today, 14), 1, cal) },
    { key: 'endOfMonth', end: notBefore(workingFrom(monthEnd, -1, cal)) }
  ];
}

const datePick = { focus: 'end', month: '' };

function inPlanningForm() {
  return document.getElementById('inputInPlanning').checked;
}

function todayIso() {
  return (board && board.today) || new Date().toISOString().slice(0, 10);
}

/** La plage affich\xE9e : le d\xE9but, et la fin au planning ou l'\xE9ch\xE9ance hors planning. */
function formRange() {
  return {
    start: document.getElementById('inputStart').value,
    end: document.getElementById(inPlanningForm() ? 'inputEnd' : 'inputDue').value
  };
}

/** \xC9crit la plage choisie : d\xE9but, \xE9ch\xE9ance, et la fin pour une carte au planning. */
function setFormRange(start, end) {
  const s = document.getElementById('inputStart');
  const e = document.getElementById('inputEnd');
  if (!s.disabled) s.value = start || '';
  document.getElementById('inputDue').value = end || '';
  if (inPlanningForm()) {
    if (isMilestoneForm()) syncMilestone();
    else {
      if (!e.disabled) e.value = end || '';
      syncDuration();
    }
  }
  renderDates();
}

/** Nouvelle \xE9ch\xE9ance ; au planning sans d\xE9but, la dur\xE9e saisie est gard\xE9e (le d\xE9but recule). */
function pickDeadline(end) {
  if (isMilestoneForm()) { setFormRange(end, end); return; }
  let start = formRange().start;
  if (start && start > end) start = end;
  if (!start && end && inPlanningForm()) {
    const days = Math.round(Number(document.getElementById('inputDuration').value)) || 1;
    const cal = workCalendar();
    const last = cal.endIdx(end);
    start = last === null ? end : cal.fromIdx(last - days + 1);
  }
  setFormRange(start, end);
}

function pickDay(iso) {
  const { start, end } = formRange();
  if (isMilestoneForm()) setFormRange(iso, iso);
  else if (datePick.focus === 'start') {
    setFormRange(iso, end && end < iso ? '' : end);
    datePick.focus = 'end';
  } else if (start && iso < start) setFormRange(iso, iso);
  else pickDeadline(iso);
  renderDatePop();
}

function dateLocale() {
  return currentLang === 'fr' ? 'fr-FR' : 'en-US';
}

function isoToLocal(iso) {
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(iso || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** \xAB 3 nov. \xBB, avec l'ann\xE9e quand ce n'est pas celle d'aujourd'hui. */
function shortDate(iso) {
  const d = isoToLocal(iso);
  if (!d) return iso || '';
  const opts = { day: 'numeric', month: 'short' };
  if (iso.slice(0, 4) !== todayIso().slice(0, 4)) opts.year = 'numeric';
  return d.toLocaleDateString(dateLocale(), opts);
}

/** Le bouton de la ligne Dates : \xAB D\xE9but \u2192 \xC9ch\xE9ance \xB7 N j \xBB, ou \u25C6 et la date d'un jalon. */
function renderDates() {
  const btn = document.getElementById('btnDates');
  const { start, end } = formRange();
  const part = (iso, empty) => \`<span class="\${iso ? 'dr-date' : 'dr-empty'}">\${escapeHtml(iso ? shortDate(iso) : t(empty))}</span>\`;
  if (isMilestoneForm()) {
    btn.innerHTML = \`<span class="dr-milestone">\u25C6</span> \${part(start, 'dates.milestone')}\`;
  } else {
    const days = inPlanningForm() ? Math.round(Number(document.getElementById('inputDuration').value)) || 0 : daysBetween(start, end);
    btn.innerHTML = \`\${part(start, 'form.start')}<span class="dr-arrow">\u2192</span>\${part(end, 'form.due')}\` +
      (days ? \`<span class="dr-days">\${escapeHtml(t('dates.days', { n: days }))}</span>\` : '');
  }
  btn.disabled = document.getElementById('inputStart').disabled;
  if (btn.disabled) closeDatePop();
  renderDatePop();
}

function renderDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  const { start, end } = formRange();
  const planning = inPlanningForm();
  const milestone = isMilestoneForm();
  const dpStart = document.getElementById('dpStart');
  const dpEnd = document.getElementById('dpEnd');
  dpStart.value = start;
  dpEnd.value = milestone ? start : end;
  dpStart.disabled = document.getElementById('inputStart').disabled;
  dpEnd.disabled = milestone || document.getElementById(planning ? 'inputEnd' : 'inputDue').disabled;
  document.getElementById('dpStartField').classList.toggle('active', milestone || datePick.focus === 'start');
  document.getElementById('dpEndField').classList.toggle('active', !milestone && datePick.focus === 'end');
  document.getElementById('dpDurationRow').hidden = !planning || milestone;
  const n = planning ? 0 : daysBetween(start, end);
  document.getElementById('dpDays').textContent = n ? t(n === 1 ? 'dates.dayLong' : 'dates.daysLong', { n }) : '';
  document.getElementById('btnDpRepeat').hidden = document.getElementById('recurrenceGroup').hidden;

  const cal = workCalendar();
  const today = todayIso();
  // Dans la semaine qui vient, le jour suffit (\xAB lun. \xBB) ; au-del\xE0, la date (\xAB 13 nov. \xBB).
  const hint = iso => escapeHtml(iso <= addDaysIso(today, 6)
    ? isoToLocal(iso).toLocaleDateString(dateLocale(), { weekday: 'short' })
    : shortDate(iso));
  document.getElementById('dateShortcuts').innerHTML = dateShortcuts(today, cal).map(sc =>
    \`<button type="button" data-start="\${sc.start || ''}" data-end="\${sc.end}"><span>\${escapeHtml(t('dates.' + sc.key))}</span>\` +
    \`<span class="dp-hint">\${hint(sc.start || sc.end)}</span></button>\`).join('') +
    \`<button type="button" class="dp-clear" data-clear="1"><span>\${escapeHtml(t('dates.clear'))}</span></button>\`;

  const first = datePick.month + '-01';
  const month = isoToLocal(first);
  document.getElementById('dpMonth').textContent = month.toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' });
  const gridStart = addDaysIso(first, -(weekdayOf(first) - 1));
  const last = new Date(Date.UTC(month.getFullYear(), month.getMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((weekdayOf(first) - 1 + last) / 7) * 7;
  const shownEnd = milestone ? start : end;
  let html = t('recurrence.days').split(',').map(d => \`<span class="dp-wd">\${escapeHtml(d)}</span>\`).join('');
  for (let i = 0; i < cells; i++) {
    const iso = addDaysIso(gridStart, i);
    const cls = ['dp-day'];
    if (iso.slice(0, 7) !== datePick.month) cls.push('other');
    if (!cal.isWorking(iso)) cls.push('off');
    if (iso === today) cls.push('today');
    if (start && shownEnd && iso > start && iso < shownEnd) cls.push('in-range');
    if (iso === start || iso === shownEnd) cls.push('edge');
    html += \`<button type="button" class="\${cls.join(' ')}" data-day="\${iso}">\${+iso.slice(8)}</button>\`;
  }
  const grid = document.getElementById('dpGrid');
  grid.innerHTML = html;
  grid.classList.toggle('readonly', dpEnd.disabled && dpStart.disabled);
}

function positionDatePop() {
  const pop = document.getElementById('datePop');
  const rect = document.getElementById('btnDates').getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
  const below = rect.bottom + 4;
  const above = rect.top - pop.offsetHeight - 4;
  pop.style.top = (below + pop.offsetHeight > window.innerHeight - 8 && above > 8 ? above : Math.max(8, below)) + 'px';
}

function openDatePop() {
  const btn = document.getElementById('btnDates');
  if (btn.disabled) return;
  const { start, end } = formRange();
  datePick.focus = inPlanningForm() && !start && !end ? 'start' : 'end';
  datePick.month = (end || start || todayIso()).slice(0, 7);
  document.getElementById('datePop').hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  renderDatePop();
  positionDatePop();
}

function closeDatePop() {
  const pop = document.getElementById('datePop');
  if (pop.hidden) return;
  pop.hidden = true;
  document.getElementById('btnDates').setAttribute('aria-expanded', 'false');
}

function shiftDateMonth(n) {
  const [y, m] = datePick.month.split('-').map(Number);
  datePick.month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  renderDatePop();
}

function wireDates() {
  const pop = document.getElementById('datePop');
  // Hors de la fiche : le calendrier passe au-dessus de tout, sans \xEAtre rogn\xE9 par le d\xE9filement de la fiche.
  document.body.appendChild(pop);
  document.getElementById('btnDates').addEventListener('click', () => {
    if (pop.hidden) openDatePop(); else closeDatePop();
  });
  document.getElementById('dpPrev').addEventListener('click', () => shiftDateMonth(-1));
  document.getElementById('dpNext').addEventListener('click', () => shiftDateMonth(1));
  document.getElementById('dpGrid').addEventListener('click', e => {
    const day = e.target.closest('[data-day]');
    if (day && !document.getElementById('dpGrid').classList.contains('readonly')) pickDay(day.dataset.day);
  });
  document.getElementById('dateShortcuts').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.clear) setFormRange('', '');
    else if (btn.dataset.start && !isMilestoneForm()) setFormRange(btn.dataset.start, btn.dataset.end);
    else pickDeadline(btn.dataset.end);
    datePick.month = (formRange().end || formRange().start || todayIso()).slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpStartField').addEventListener('focusin', () => { datePick.focus = 'start'; renderDatePop(); });
  document.getElementById('dpEndField').addEventListener('focusin', () => { datePick.focus = 'end'; renderDatePop(); });
  document.getElementById('dpStart').addEventListener('change', e => {
    const start = e.target.value;
    const end = formRange().end;
    if (isMilestoneForm()) setFormRange(start, start);
    else setFormRange(start, end && start && end < start ? '' : end);
    if (start) datePick.month = start.slice(0, 7);
    renderDatePop();
  });
  document.getElementById('dpEnd').addEventListener('change', e => {
    if (e.target.value) { pickDeadline(e.target.value); datePick.month = e.target.value.slice(0, 7); }
    else setFormRange(formRange().start, '');
    renderDatePop();
  });
  document.getElementById('btnDpRepeat').addEventListener('click', () => {
    closeDatePop();
    revealSection('recurrence');
  });
  document.addEventListener('mousedown', e => {
    if (pop.hidden || pop.contains(e.target) || document.getElementById('btnDates').contains(e.target)) return;
    closeDatePop();
  });
  document.addEventListener('scroll', e => { if (!pop.hidden && !pop.contains(e.target)) positionDatePop(); }, true);
  window.addEventListener('resize', closeDatePop);
}

/** T\xE2ches dont \xAB au planning \xBB basculera avec celle-ci (m\xEAme r\xE8gle que planningChanges c\xF4t\xE9 serveur). */
function planningCascade(task, value) {
  const others = value ? ancestorsOf(task).filter(a => !a.inPlanning) : descendantsOf(task.id).filter(d => d.inPlanning);
  return others;
}

async function saveTask() {
  if (!canEdit()) return;
  const input = readTaskForm();
  if (!input.title) { showToast(t('placeholder.title'), true); document.getElementById('inputTitle').focus(); return; }
  const parentId = document.getElementById('inputParent').value;
  const inPlanning = document.getElementById('inputInPlanning').checked;
  if (!currentTask) return createFromForm(input, parentId, inPlanning);

  const task = currentTask;
  const id = task.id;
  const code = currentCode;
  const where = space();
  const planningChanged = inPlanning !== !!task.inPlanning;
  if (planningChanged) {
    const others = planningCascade(task, inPlanning);
    if (others.length && !confirm(t(inPlanning ? 'planning.cascadeOn' : 'planning.cascadeOff', { list: others.map(o => '\xAB ' + o.title + ' \xBB').join(', ') }))) return;
  }
  const parentChanged = parentId !== (parentOf(task) ? task.parentId : '');
  const succUpdates = successorUpdates(id);
  // Enregistrement optimiste : la carte change tout de suite, le serveur suit en arri\xE8re-plan.
  closeTask();
  patchLocal(Object.assign({}, task, input, { parentId, inPlanning }));
  succUpdates.forEach(u => { const x = tree.byId.get(u.id); if (x) patchLocal(Object.assign({}, x, { dependencies: u.dependencies })); });
  render();
  try {
    await createMissingTags(input.tags);
    const res = unwrapUpdate(await run('updateTask', code, id, input, where));
    if (parentChanged) await run('moveTask', code, id, parentId, null, where);
    if (planningChanged) await run('setInPlanning', code, id, inPlanning, where);
    let moved = res.rescheduled || 0;
    for (const u of succUpdates) moved += unwrapUpdate(await run('updateTask', code, u.id, { dependencies: u.dependencies }, where)).rescheduled || 0;
    showToast(res.occurrences ? t('recurrence.saved', { n: res.occurrences }) : moved ? t('gantt.rescheduled', { count: moved })
      : res.notified ? t('task.notified', { list: res.notified.join(', ') }) : t('task.saved'));
    reportUnsentMails(res);
  } catch (err) {
    failure(err);
  }
  // Cumuls, occurrence suivante, cascade du planning : la v\xE9rit\xE9 du serveur.
  if (code === currentCode) loadBoard(false);
}

async function createFromForm(input, parentId, inPlanning) {
  const btn = document.getElementById('btnSaveTask');
  if (btn.disabled) return;
  setBusy(btn, true);
  try {
    await createMissingTags(input.tags);
    if (document.getElementById('inputTemplateOnly').checked) {
      board.templates = await run('createTemplate', currentCode, Object.assign(input, { inPlanning }));
      closeTask();
      showToast(t('template.saved', { title: input.title, n: 1 }));
      return;
    }
    const tpl = pickedTemplate();
    if (tpl) {
      const n = await createFromPickedTemplate(tpl, input, parentId, inPlanning);
      closeTask();
      showToast(t('template.created', { title: input.title, n }));
      loadBoard(false);
      return;
    }
    const created = await run('createTask', currentCode, Object.assign(input, { parentId, inPlanning, origin: createContext.origin }), space());
    patchLocal(created);
    closeTask();
    render();
    if (!reportUnsentMails(created)) showToast(t('task.created'));
    loadBoard(false);
  } catch (err) {
    failure(err);
  } finally {
    setBusy(btn, false);
  }
}

/** Un tag saisi qui n'existe pas encore est ajout\xE9 aux tags du projet. */
async function createMissingTags(names) {
  for (const name of names) {
    if (!tagByName(name)) board.tags = await run('saveTag', currentCode, { name });
  }
}

async function deleteCurrentTask(keepGoogle) {
  if (!currentTask || !canEdit()) return;
  const n = descendantsOf(currentTask.id).length;
  const msg = keepGoogle ? t('task.removeConfirm', { title: currentTask.title })
    : n ? t('task.deleteConfirmBranch', { title: currentTask.title, n }) : t('task.deleteConfirm', { title: currentTask.title });
  if (!confirm(msg)) return;
  const id = currentTask.id;
  closeTask();
  const removed = new Set([id].concat(descendantsOf(id).map(d => d.id)));
  board.tasks = board.tasks.filter(x => !removed.has(x.id));
  tree = buildTree(board.tasks);
  render();
  try {
    const res = await run('deleteTask', currentCode, id, !!keepGoogle, space());
    if (keepGoogle) { showToast(t('task.removed')); refreshRollups(); return; }
    const extra = [];
    if (res && res.googleTasksDeleted) extra.push(t('task.deletedGoogle', { n: res.googleTasksDeleted }));
    if (res && res.googleTasksLeft && res.googleTasksLeft.length) extra.push(t('task.leftGoogle', { n: res.googleTasksLeft.length }));
    showToast([t('task.deleted')].concat(extra).join(' '));
    refreshRollups();
  } catch (err) {
    failure(err);
    loadBoard(false);
  }
}

// --- Activit\xE9 -------------------------------------------------------------------

function loadActivity(taskId, quiet) {
  const list = document.getElementById('activityList');
  if (!quiet) {
    activityItems = [];
    renderActivityTabs();
    list.innerHTML = \`<li class="activity-empty">\${escapeHtml(t('activity.loading'))}</li>\`;
  }
  run('listActivity', currentCode, taskId).then(items => {
    if (!currentTask || currentTask.id !== taskId) return;
    activityItems = items;
    renderActivity();
  }, err => { list.innerHTML = \`<li class="activity-empty error">\${escapeHtml(err.message || String(err))}</li>\`; });
}

/** Nom affich\xE9 d'un auteur ; \xAB Toi \xBB pour soi, sauf pour les initiales (\`real\`). */
function personName(email, real) {
  if (!email) return '?';
  if (email === me && !real) return currentLang === 'fr' ? 'Toi' : 'You';
  for (const [name, mail] of ownerEmails) if (mail === email) return name;
  return email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\\b\\w/g, c => c.toUpperCase());
}

function formatWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso || '';
  return d.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function changeValue(field, value) {
  if (value === '' || value === undefined || value === null) return '\u2205';
  if (field === 'state') return t('state.' + value);
  if (field === 'oui' || value === 'oui') return currentLang === 'fr' ? 'oui' : 'yes';
  if (value === 'non') return currentLang === 'fr' ? 'non' : 'no';
  if (field === 'parentId') { const p = tree.byId.get(value); return p ? p.title : value; }
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return formatDate(value);
  return value;
}

function changeText(item) {
  if (item.field === 'created') return t('activity.created');
  if (item.field === 'deleted') return t('activity.deleted');
  if (item.field === 'gtaskLinked') return t('activity.gtaskLinked', { title: item.after });
  const field = String(item.field).indexOf('cf:') === 0 ? t('field.custom', { name: item.field.slice(3) }) : t('field.' + item.field);
  if (!item.before) return t('activity.set', { field, after: changeValue(item.field, item.after) });
  if (!item.after) return t('activity.cleared', { field });
  return t('activity.changed', { field, before: changeValue(item.field, item.before), after: changeValue(item.field, item.after) });
}

/** Onglet du panneau Activit\xE9 : commentaires (par d\xE9faut), changements automatiques, ou les deux. */
function activityFeed() {
  return ['comments', 'changes', 'all'].indexOf(prefs.activityFeed) >= 0 ? prefs.activityFeed : 'comments';
}

function setActivityFeed(feed) {
  if (prefs.activityFeed === feed) return;
  prefs.activityFeed = feed;
  savePrefs();
  renderActivity();
}

function renderActivityTabs() {
  const feed = activityFeed();
  const comments = activityItems.filter(i => i.kind === 'comment').length;
  const counts = { comments, changes: activityItems.length - comments };
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => {
    const on = btn.dataset.feed === feed;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
    const count = btn.querySelector('.activity-tab-count');
    if (count) count.textContent = counts[btn.dataset.feed] ? String(counts[btn.dataset.feed]) : '';
  });
}

function renderActivity() {
  const list = document.getElementById('activityList');
  renderActivityTabs();
  const feed = activityFeed();
  const shown = activityItems.filter(i => feed === 'all' || (feed === 'comments') === (i.kind === 'comment'));
  if (!shown.length) {
    const empty = !activityItems.length ? 'activity.empty' : feed === 'comments' ? 'activity.noComments' : 'activity.noChanges';
    list.innerHTML = \`<li class="activity-empty">\${escapeHtml(t(empty))}</li>\`;
    return;
  }
  list.innerHTML = shown.map(item => {
    const who = \`<span class="activity-avatar" title="\${escapeHtml(item.by)}">\${escapeHtml(initials(personName(item.by, true)))}</span>\`;
    const head = \`<span class="activity-who">\${escapeHtml(personName(item.by))}</span> <span class="activity-when">\${escapeHtml(formatWhen(item.at))}</span>\`;
    if (item.kind === 'comment') {
      const mine = item.by === me && canEdit();
      return \`<li class="activity-comment" data-id="\${escapeHtml(item.id)}">\${who}<div class="activity-body">
        <div class="activity-head">\${head}\${item.edited ? \` <span class="activity-when">\${escapeHtml(t('activity.edited'))}</span>\` : ''}</div>
        <div class="comment-text">\${linkify(item.text)}</div>
        \${mine ? \`<div class="comment-acts"><button type="button" class="link-btn" data-act="edit">\${escapeHtml(t('activity.edit'))}</button> \xB7 <button type="button" class="link-btn" data-act="delete">\${escapeHtml(t('activity.delete'))}</button></div>\` : ''}
      </div></li>\`;
    }
    return \`<li class="activity-change">\${who}<div class="activity-body"><span class="activity-who">\${escapeHtml(personName(item.by))}</span> \${escapeHtml(changeText(item))} <span class="activity-when">\${escapeHtml(formatWhen(item.at))}</span></div></li>\`;
  }).join('');
  list.querySelectorAll('.activity-comment [data-act]').forEach(btn => btn.addEventListener('click', () => {
    const li = btn.closest('li');
    if (btn.dataset.act === 'delete') deleteComment(li.dataset.id);
    else startEditComment(li);
  }));
}

/** Texte d'un commentaire : \xE9chapp\xE9, liens http(s) cliquables, retours \xE0 la ligne gard\xE9s. */
function linkify(text) {
  return escapeHtml(text).replace(/https?:\\/\\/[^\\s<]+/g, u => \`<a href="\${u}" target="_blank" rel="noopener">\${u}</a>\`).replace(/\\n/g, '<br>');
}

function addComment() {
  const box = document.getElementById('inputComment');
  const text = box.value.trim();
  if (!text || !currentTask) return;
  const btn = document.getElementById('btnAddComment');
  if (btn.disabled) return; // Ctrl+Entr\xE9e passe outre le bouton d\xE9sactiv\xE9
  setBusy(btn, true);
  run('addComment', currentCode, currentTask.id, text, space()).then(item => {
    box.value = '';
    setBusy(btn, false);
    activityItems.unshift(item);
    // Un commentaire envoy\xE9 depuis l'onglet des changements : on montre o\xF9 il est all\xE9.
    if (activityFeed() === 'changes') setActivityFeed('comments');
    else renderActivity();
  }, err => { setBusy(btn, false); failure(err); });
}

function startEditComment(li) {
  const item = activityItems.find(i => i.id === li.dataset.id);
  if (!item) return;
  const body = li.querySelector('.comment-text');
  body.innerHTML = \`<textarea rows="3" class="comment-edit">\${escapeHtml(item.text)}</textarea>
    <div class="comment-acts"><button type="button" class="btn-primary btn-sm" data-act="save">\${escapeHtml(t('action.save'))}</button>
    <button type="button" class="btn-secondary btn-sm" data-act="cancel">\${escapeHtml(t('action.cancel'))}</button></div>\`;
  li.querySelector('.activity-body > .comment-acts') && (li.querySelector('.activity-body > .comment-acts').hidden = true);
  const area = body.querySelector('textarea');
  area.focus();
  body.querySelector('[data-act=cancel]').addEventListener('click', renderActivity);
  body.querySelector('[data-act=save]').addEventListener('click', e => {
    const text = area.value.trim();
    if (!text) return;
    const btn = e.currentTarget;
    setBusy(btn, true);
    run('editComment', currentCode, item.id, text).then(updated => {
      Object.assign(item, updated);
      renderActivity();
    }, err => { setBusy(btn, false); failure(err); });
  });
}

function deleteComment(id) {
  if (!confirm(t('activity.deleteConfirm'))) return;
  run('deleteComment', currentCode, id).then(() => {
    activityItems = activityItems.filter(i => i.id !== id);
    renderActivity();
  }, failure);
}

// --- Pickers (repris du backlog) ------------------------------------------------

const pickers = {
  inputOwner: { containerId: 'inputOwnerPicker', multiple: true, allowNew: true, options: ownerOptions, placeholder: 'placeholder.owner',
    onQuery: searchOwners, suggest: ownerSuggestionNames, renderOption: ownerOptionHtml, chipHtml: ownerChipHtml, status: ownerStatusHtml },
  inputTags: { containerId: 'inputTagsPicker', multiple: true, allowNew: true, options: tagOptions, placeholder: 'picker.searchTag',
    renderOption: n => tagChip(n, 'chip-sm'), chipHtml: tagPickerChip },
  inputType: { containerId: 'inputTypePicker', multiple: true, allowNew: true, options: typeOptions, placeholder: 'picker.searchType' }
};

const PICKER_MAX_SUGGESTIONS = 12;

function setPicker(id, values) {
  const state = pickers[id];
  state.selected = (values || []).filter(Boolean);
  state.query = '';
  state.active = 0;
  state.open = false;
  state.disabled = false;
  const box = document.getElementById(state.containerId);
  box.innerHTML = \`
    <div class="tag-input">
      <span class="tag-selected"></span>
      <input type="text" class="tag-typed" autocomplete="off" placeholder="\${escapeHtml(t(state.placeholder || 'picker.search'))}">
    </div>
    <div class="tag-suggest" role="listbox"></div>\`;
  const input = box.querySelector('.tag-typed');
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.open = true;
    if (state.onQuery) state.onQuery(id);
    renderPicker(id);
  });
  input.addEventListener('focus', () => { state.open = true; renderPicker(id); });
  // Un clic dans la liste (mousedown) passe avant la perte de focus : on referme apr\xE8s.
  input.addEventListener('blur', () => setTimeout(() => { state.open = false; renderPicker(id); }, 150));
  input.addEventListener('keydown', e => onPickerKey(id, e));
  box.querySelector('.tag-input').addEventListener('click', e => {
    const remove = e.target.closest('.chip-remove');
    if (remove && !state.disabled) { togglePickerValue(id, remove.getAttribute('data-name')); return; }
    if (!state.disabled) input.focus();
  });
  box.querySelector('.tag-suggest').addEventListener('mousedown', e => {
    const item = e.target.closest('.tag-option');
    if (!item) return;
    e.preventDefault();
    choosePickerValue(id, item.getAttribute('data-name'));
  });
  renderPicker(id);
}

function pickerSuggestions(id) {
  const state = pickers[id];
  if (state.suggest) return state.suggest(id).filter(n => state.selected.indexOf(n) === -1).slice(0, PICKER_MAX_SUGGESTIONS);
  const needle = (state.query || '').trim().toLowerCase();
  return state.options()
    .filter(n => state.selected.indexOf(n) === -1)
    .filter(n => !needle || n.toLowerCase().indexOf(needle) !== -1)
    .sort((a, b) => (needle && a.toLowerCase().indexOf(needle) === 0 ? 0 : 1) - (needle && b.toLowerCase().indexOf(needle) === 0 ? 0 : 1))
    .slice(0, PICKER_MAX_SUGGESTIONS);
}

function onPickerKey(id, e) {
  const state = pickers[id];
  const suggestions = pickerSuggestions(id);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!suggestions.length) return;
    state.open = true;
    state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length;
    renderPicker(id);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (state.open && suggestions[state.active]) choosePickerValue(id, suggestions[state.active]);
    else if (state.allowNew && e.target.value.trim()) choosePickerValue(id, e.target.value.trim());
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    state.open = false;
    renderPicker(id);
  } else if (e.key === 'Backspace' && !e.target.value && state.selected.length) {
    state.selected.pop();
    renderPicker(id);
  }
}

function choosePickerValue(id, name) {
  const state = pickers[id];
  name = String(name).replace(/^@+/, '').trim();
  if (!name) return;
  const known = state.options().find(n => n.toLowerCase() === name.toLowerCase());
  if (known) name = known;
  if (state.selected.indexOf(name) === -1) state.selected.push(name);
  state.query = '';
  state.active = 0;
  state.open = true;
  document.getElementById(state.containerId).querySelector('.tag-typed').value = '';
  renderPicker(id);
}

function togglePickerValue(id, name) {
  const state = pickers[id];
  const i = state.selected.indexOf(name);
  if (i !== -1) state.selected.splice(i, 1);
  else choosePickerValue(id, name);
  renderPicker(id);
}

function setPickerDisabled(id, disabled) {
  const state = pickers[id];
  state.disabled = disabled;
  const box = document.getElementById(state.containerId);
  box.classList.toggle('disabled', disabled);
  box.querySelector('.tag-typed').disabled = disabled;
  renderPicker(id);
}

function renderPicker(id) {
  const state = pickers[id];
  const box = document.getElementById(state.containerId);
  box.querySelector('.tag-selected').innerHTML = state.selected.map(n => state.chipHtml
    ? state.chipHtml(n, state.disabled)
    : \`<span class="chip">\${escapeHtml(n)}\${state.disabled ? '' : \`<button type="button" class="chip-remove" data-name="\${escapeHtml(n)}" aria-label="\xD7">\xD7</button>\`}</span>\`).join('');
  const suggest = box.querySelector('.tag-suggest');
  const suggestions = pickerSuggestions(id);
  const status = state.status ? state.status(id) : '';
  if (state.open && !state.disabled && (suggestions.length || status)) {
    suggest.innerHTML = suggestions.map((n, i) => \`<div class="tag-option\${i === state.active ? ' active' : ''}" role="option" data-name="\${escapeHtml(n)}">\` +
      (state.renderOption ? state.renderOption(n) : escapeHtml(n)) + '</div>').join('') + status;
    suggest.style.display = 'block';
  } else {
    suggest.innerHTML = '';
    suggest.style.display = 'none';
  }
}

function setSelectValue(id, value, fallback) {
  const select = document.getElementById(id);
  select.querySelectorAll('option.legacy').forEach(o => o.remove());
  const wanted = String(value || '').trim();
  if (!wanted) { select.value = fallback; return; }
  const needle = wanted.toLowerCase();
  const match = [...select.options].find(o => o.value.toLowerCase() === needle || o.textContent.trim().toLowerCase() === needle);
  if (match) { select.value = match.value; return; }
  const extra = document.createElement('option');
  extra.className = 'legacy';
  extra.value = wanted;
  extra.textContent = wanted;
  select.appendChild(extra);
  select.value = wanted;
}

function splitTypes(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

function typeOptions() {
  const seen = new Map();
  CHOICE_DEFAULTS.type.concat(board ? board.tasks.flatMap(x => splitTypes(x.type)) : []).forEach(v => {
    if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  });
  return [...seen.values()];
}

// --- Tags -----------------------------------------------------------------------

function tagOptions() {
  return board ? board.tags.map(x => x.name) : [];
}

/** Texte noir ou blanc selon la couleur de fond. */
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#1f2937';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1f2937' : '#ffffff';
}

function tagStyle(name) {
  const tag = tagByName(name);
  return tag && tag.color ? \`background:\${tag.color};color:\${contrastText(tag.color)};border-color:\${tag.color};\` : '';
}

function tagChip(name, extraClass) {
  return \`<span class="chip \${extraClass || ''}" style="\${escapeHtml(tagStyle(name))}">\${escapeHtml(name)}</span>\`;
}

function tagPickerChip(name, disabled) {
  return \`<span class="chip" style="\${escapeHtml(tagStyle(name))}">\${escapeHtml(name)}\` +
    (disabled ? '' : \`<button type="button" class="chip-remove" data-name="\${escapeHtml(name)}" aria-label="\xD7">\xD7</button>\`) + '</span>';
}

// --- Porteurs (annuaire Google Workspace) ---------------------------------------

const ownerEmails = new Map();
const ownerSearch = { query: '', people: [], error: '', loading: false, timer: null, seq: 0 };

function ownerOptions() {
  const seen = new Set();
  const names = [];
  (board ? board.tasks : []).forEach(x => (x.owners || []).forEach(p => {
    if (!seen.has(p.name.toLowerCase())) { seen.add(p.name.toLowerCase()); names.push(p.name); }
  }));
  return names;
}

function ownerSuggestionNames(id) {
  const needle = String(pickers[id].query || '').replace(/^@+/, '').trim().toLowerCase();
  if (!needle) return [];
  const names = ownerSearch.people.map(p => p.name);
  ownerOptions().forEach(n => {
    if (n.toLowerCase().indexOf(needle) !== -1 && !names.some(m => m.toLowerCase() === n.toLowerCase())) names.push(n);
  });
  return names;
}

function searchOwners(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  clearTimeout(ownerSearch.timer);
  const seq = ++ownerSearch.seq;
  ownerSearch.people = [];
  ownerSearch.error = '';
  ownerSearch.loading = query.length >= 2;
  if (!ownerSearch.loading) return;
  ownerSearch.timer = setTimeout(() => {
    run('searchPeople', query).then(res => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.people = (res && res.people) || [];
      ownerSearch.error = (res && res.error) || '';
      ownerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
      renderPicker(id);
    }, err => {
      if (seq !== ownerSearch.seq) return;
      ownerSearch.loading = false;
      ownerSearch.error = err.message;
      renderPicker(id);
    });
  }, 250);
}

function ownerOptionHtml(name) {
  const email = ownerEmails.get(name);
  return \`<span class="owner-name">\${escapeHtml(name)}</span>\${email ? \`<span class="owner-email">\${escapeHtml(email)}</span>\` : ''}\`;
}

function ownerChipHtml(name, disabled) {
  const email = ownerEmails.get(name);
  return \`<span class="chip person-chip\${email ? '' : ' no-email'}" title="\${escapeHtml(email || t('owner.noEmail'))}">\` +
    \`<span class="person-avatar">\${escapeHtml(name.charAt(0).toUpperCase())}</span>\${escapeHtml(name)}\` +
    (disabled ? '' : \`<button type="button" class="chip-remove" data-name="\${escapeHtml(name)}" aria-label="\xD7">\xD7</button>\`) + '</span>';
}

function ownerStatusHtml(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  if (query.length < 2) return '';
  if (ownerSearch.loading) return \`<div class="tag-empty">\${escapeHtml(t('owner.searching'))}</div>\`;
  if (ownerSearch.error) return \`<div class="tag-empty error">\${escapeHtml(ownerSearch.error)}</div>\`;
  if (!ownerSuggestionNames(id).length) return \`<div class="tag-empty">\${escapeHtml(t('owner.noMatch'))}</div>\`;
  return '';
}

function selectedOwners() {
  return pickers.inputOwner.selected.map(name => ({ name, email: ownerEmails.get(name) || '' }));
}

function ownerAvatars(task) {
  return (task.owners || []).map(p => \`<span class="member\${p.email ? '' : ' no-email'}" title="\${escapeHtml(p.name + (p.email ? ' \xB7 ' + p.email : ''))}">\${escapeHtml(initials(p.name))}</span>\`).join('');
}

function initials(name) {
  const parts = String(name || '').trim().split(/\\s+/).filter(Boolean);
  return ((parts[0] || '').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
}

/** Pastille de l'utilisateur connect\xE9 : photo Google, sinon initiales. */
function showUserBadge(user) {
  const badge = document.getElementById('userBadge');
  if (!badge || !user || !user.email) return;
  const name = user.name && user.name !== user.email ? user.name : user.email.split('@')[0].replace(/[._-]+/g, ' ');
  badge.title = user.name && user.name !== user.email ? user.name + ' \xB7 ' + user.email : user.email;
  // En-t\xEAte du menu : avatar, nom, puis e-mail en dessous.
  const avatar = document.getElementById('userMenuAvatar');
  document.getElementById('userMenuName').textContent = name;
  document.getElementById('userMenuEmail').textContent = user.email;
  badge.textContent = initials(name);
  avatar.textContent = badge.textContent;
  if (user.photoUrl) {
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      badge.textContent = '';
      badge.appendChild(img);
      avatar.textContent = '';
      avatar.appendChild(img.cloneNode());
    };
    img.src = user.photoUrl;
  }
  badge.hidden = false;
}

// --- Menu utilisateur, synchro Google Tasks (propre \xE0 chacun) ------------------

function wireUserMenu() {
  const menu = document.getElementById('userMenu');
  document.getElementById('userBadge').addEventListener('click', e => {
    e.stopPropagation();
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    if (open && !document.getElementById('autoSyncRow').hidden) run('getTasksAutoSync').then(on => { document.getElementById('inputAutoSync').checked = !!on; }, () => undefined);
  });
  menu.addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => menu.classList.remove('open'));
  document.getElementById('btnSyncToolbar').addEventListener('click', syncTasks);
  document.getElementById('inboxButton').addEventListener('click', openInbox);
  document.getElementById('btnCloseInbox').addEventListener('click', closeInbox);
  document.getElementById('inboxModal').addEventListener('mousedown', e => { if (e.target.id === 'inboxModal') closeInbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('inboxModal').classList.contains('active')) closeInbox();
  });
  document.getElementById('inputAutoSync').addEventListener('change', e => {
    const box = e.target;
    box.disabled = true;
    run('setTasksAutoSync', box.checked).then(on => {
      box.disabled = false;
      box.checked = !!on;
      showToast(t(on ? 'gtasks.autoOn' : 'gtasks.autoOff'));
    }, err => { box.disabled = false; box.checked = !box.checked; failure(err); });
  });
}

/** Synchronise, puis montre ce qui vient d'arriver : import\xE9es d'office (\xE0 retirer si besoin) et \xAB \xC0 trier \xBB. */
function syncTasks() {
  const button = document.getElementById('btnSyncToolbar');
  const label = document.getElementById('syncToolbarLabel');
  if (button.disabled) return;
  const busy = on => {
    setBusy(button, on);
    label.textContent = t(on ? 'gtasks.syncing' : 'gtasks.toolbar');
  };
  busy(true);
  document.getElementById('userMenu').classList.remove('open');
  run('syncGoogleTasks').then(res => {
    busy(false);
    const lines = [t('gtasks.done', {
      created: res.created,
      closed: res.closedInApp + res.closedInGoogle,
      reopened: res.reopenedInApp + res.reopenedInGoogle
    })];
    if (res.pushed) lines.push(t('gtasks.pushed', { count: res.pushed }));
    if (res.inbox) lines.push(t('gtasks.inbox', { count: res.inbox }));
    if (res.ambiguousLists.length) lines.push(t('gtasks.ambiguous', { list: res.ambiguousLists.join(', ') }));
    lines.push.apply(lines, res.errors);
    inbox = res.inboxDetail;
    imported = res.imported || [];
    setInboxCount(inbox.tasks.length);
    if (currentCode) loadBoard(false);
    if (imported.length || inbox.tasks.length) showInbox(lines.join(' '));
    else showToast(lines.join(' '));
  }, err => {
    busy(false);
    failure(err);
  });
}

// --- \xAB \xC0 trier \xBB : t\xE2ches Google qu'aucun projet ne conna\xEEt encore ------------------

let inbox = null;
/** T\xE2ches import\xE9es d'office par la derni\xE8re synchro : on peut les retirer aussit\xF4t. */
let imported = [];

function setInboxCount(count) {
  document.getElementById('inboxCount').textContent = count || '';
  document.getElementById('inboxButton').hidden = !count;
}

/** Compte au chargement, en arri\xE8re-plan : la lecture de toutes les listes Google prend quelques secondes. */
function refreshInboxCount() {
  run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); }, () => undefined);
}

function openInbox() {
  imported = [];
  document.getElementById('inboxModal').classList.add('active');
  document.getElementById('inboxSummary').hidden = true;
  document.getElementById('importedSection').hidden = true;
  const body = document.getElementById('inboxBody');
  body.innerHTML = \`<div class="inbox-empty">\${escapeHtml(t('inbox.loading'))}</div>\`;
  run('listInbox').then(res => {
    inbox = res;
    setInboxCount(res.tasks.length);
    renderInbox();
    if (res.errors.length) showToast(res.errors.join(' '), true);
  }, err => { closeInbox(); failure(err); });
}

/** Apr\xE8s une synchro : le r\xE9sum\xE9, les t\xE2ches import\xE9es d'office, puis \xAB \xC0 trier \xBB, sans relire les listes. */
function showInbox(summary) {
  document.getElementById('inboxModal').classList.add('active');
  const box = document.getElementById('inboxSummary');
  box.textContent = summary || '';
  box.hidden = !summary;
  renderImported();
  renderInbox();
}

function renderImported() {
  const section = document.getElementById('importedSection');
  section.hidden = !imported.length;
  const body = document.getElementById('importedBody');
  body.innerHTML = imported.map((task, i) => \`<div class="inbox-item" data-index="\${i}">
      <div><div class="inbox-title">\${escapeHtml(task.title)}</div><div class="inbox-meta">\${escapeHtml(task.projectName)}</div></div>
      <div class="inbox-actions">
        <button type="button" class="btn-secondary imported-remove" title="\${escapeHtml(t('action.removeFromProjectTitle'))}">\${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
    </div>\`).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = imported[Number(row.dataset.index)];
    row.querySelector('.imported-remove').addEventListener('click', e => {
      const btn = e.currentTarget;
      setBusy(btn, true);
      run('deleteTask', task.code, task.id, true).then(() => {
        imported = imported.filter(x => x !== task);
        renderImported();
        if (task.code === currentCode) loadBoard(false);
        // Retir\xE9e de ce projet, elle revient dans \xAB \xC0 trier \xBB pour \xEAtre rang\xE9e ailleurs.
        run('listInbox').then(res => { inbox = res; setInboxCount(res.tasks.length); renderInbox(); }, () => undefined);
      }, err => { setBusy(btn, false); failure(err); });
    });
  });
}

// --- Mod\xE8les (D-034) ---------------------------------------------------------------

/**
 * Fen\xEAtre des mod\xE8les, ouverte depuis le menu \xAB \u22EF \xBB d'une carte ou la liste
 * \xAB Mod\xE8le \xBB d'une nouvelle carte (\xE0 la ClickUp). \`mode\` : 'pick' (nouvelle
 * carte), 'apply' (sous-t\xE2ches d'un mod\xE8le sous la carte), 'save' (nouveau
 * mod\xE8le ou remplacement d'un existant), 'manage' (modifier, retirer).
 */
let templateMode = 'manage';

function openTemplates(mode) {
  if (!canEdit()) return;
  templateMode = mode;
  closeTaskMenu();
  document.getElementById('templateModalTitle').textContent = t('templates.title.' + mode);
  const hint = mode === 'save' && currentTask ? t('templates.hint.save', { title: currentTask.title }) : t('templates.hint.' + mode);
  document.getElementById('templateHint').textContent = hint;
  const search = document.getElementById('templateSearch');
  search.value = '';
  renderTemplateList();
  document.getElementById('templateModal').classList.add('active');
  search.focus();
}

function closeTemplates() {
  document.getElementById('templateModal').classList.remove('active');
}

function renderTemplateList() {
  const q = document.getElementById('templateSearch').value.trim().toLowerCase();
  const items = (board.templates || []).filter(x => !q || x.title.toLowerCase().indexOf(q) >= 0);
  const box = document.getElementById('templateList');
  const rows = [];
  if (templateMode === 'save' && currentTask) {
    rows.push(\`<button type="button" class="tpl-row tpl-new" data-tpl-new="1"><span class="tpl-title">\${escapeHtml(t('templates.saveNew', { title: currentTask.title }))}</span></button>\`);
  }
  items.forEach(x => {
    const count = x.count > 1 ? t('templates.count', { n: x.count }) : t('templates.single');
    rows.push(\`<div class="tpl-row" data-tpl="\${escapeHtml(x.id)}">\` +
      \`<button type="button" class="tpl-main" data-tpl-use="\${escapeHtml(x.id)}"><span class="tpl-title">\${escapeHtml(x.title)}</span><span class="tpl-count">\${escapeHtml(count)}</span>\` +
      (templateMode === 'save' ? \`<span class="tpl-action-hint">\${escapeHtml(t('templates.replace'))}</span>\` : '') + '</button>' +
      \`<button type="button" class="link-btn" data-tpl-edit="\${escapeHtml(x.id)}">\${escapeHtml(t('templates.edit'))}</button>\` +
      \`<button type="button" class="link-btn tpl-del" data-tpl-del="\${escapeHtml(x.id)}" title="\${escapeHtml(t('template.removeThis'))}">\xD7</button>\` +
      '</div>');
  });
  if (!items.length) rows.push(\`<p class="tpl-empty">\${escapeHtml(t((board.templates || []).length ? 'templates.noMatch' : 'templates.none'))}</p>\`);
  box.innerHTML = rows.join('');
}

/** Clic sur un mod\xE8le : son usage d\xE9pend de la fa\xE7on dont la fen\xEAtre a \xE9t\xE9 ouverte. */
async function useTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x) return;
  if (templateMode === 'pick') { closeTemplates(); setPickedTemplate(x); return; }
  if (templateMode === 'manage') { editTemplate(id); return; }
  if (!currentTask) return;
  const task = currentTask;
  if (templateMode === 'save') {
    if (!confirm(t('templates.confirmReplace', { template: x.title, title: task.title }))) return;
    closeTemplates();
    try {
      board.templates = await run('replaceTemplate', currentCode, x.id, task.id);
      showToast(t('templates.replaced', { template: x.title, n: 1 + descendantsOf(task.id).length }));
    } catch (err) {
      failure(err);
    }
    return;
  }
  // 'apply'
  if (x.count < 2) { showToast(t('templates.noChildren', { title: x.title }), true); return; }
  closeTemplates();
  closeTask();
  try {
    const created = await run('applyTemplate', currentCode, x.id, task.id);
    showToast(t('templates.applied', { n: created.filter(c => c.parentId && c.id !== task.id).length, title: task.title }));
    loadBoard(false);
  } catch (err) {
    failure(err);
  }
}

async function saveCurrentAsNewTemplate() {
  if (!currentTask) return;
  const task = currentTask;
  closeTemplates();
  try {
    board.templates = await run('saveAsTemplate', currentCode, task.id);
    showToast(t('template.saved', { title: task.title, n: 1 + descendantsOf(task.id).length }));
  } catch (err) {
    failure(err);
  }
}

/** \xAB Modifier \xBB : l'espace Mod\xE8les, sur la fiche du mod\xE8le. */
function editTemplate(id) {
  closeTemplates();
  closeTask();
  if (templateSpace) { openTask(id); return; }
  setTemplateSpace(true).then(() => openTask(id));
}

async function removeTemplate(id) {
  const x = (board.templates || []).find(tpl => tpl.id === id);
  if (!x || !confirm(t('template.confirmRemove', { title: x.title }))) return;
  try {
    board.templates = await run('deleteTemplate', currentCode, x.id);
    if (document.getElementById('inputTemplate').value === x.id) setPickedTemplate(null);
    renderTemplateList();
    showToast(t('template.removed', { title: x.title }));
  } catch (err) {
    failure(err);
  }
}

function wireTemplates() {
  document.getElementById('btnCloseTemplates').addEventListener('click', closeTemplates);
  document.getElementById('templateModal').addEventListener('click', e => { if (e.target.id === 'templateModal') closeTemplates(); });
  document.getElementById('templateSearch').addEventListener('input', renderTemplateList);
  document.getElementById('templateSearch').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = document.querySelector('#templateList [data-tpl-use]');
    if (first) { e.preventDefault(); useTemplate(first.getAttribute('data-tpl-use')); }
  });
  document.getElementById('templateList').addEventListener('click', e => {
    const el = e.target.closest('[data-tpl-new],[data-tpl-use],[data-tpl-edit],[data-tpl-del]');
    if (!el) return;
    if (el.hasAttribute('data-tpl-new')) saveCurrentAsNewTemplate();
    else if (el.hasAttribute('data-tpl-edit')) editTemplate(el.getAttribute('data-tpl-edit'));
    else if (el.hasAttribute('data-tpl-del')) removeTemplate(el.getAttribute('data-tpl-del'));
    else useTemplate(el.getAttribute('data-tpl-use'));
  });
  document.getElementById('btnTaskMenu').addEventListener('click', e => {
    e.stopPropagation();
    const menu = document.getElementById('taskMenu');
    if (menu.hidden) openTaskMenu(); else closeTaskMenu();
  });
  document.getElementById('taskMenu').addEventListener('click', e => {
    const item = e.target.closest('[data-task-menu]');
    if (item) openTemplates(item.getAttribute('data-task-menu'));
  });
  document.addEventListener('click', e => { if (!e.target.closest('#taskMenuWrap')) closeTaskMenu(); });
  document.getElementById('btnPickTemplate').addEventListener('click', () => openTemplates('pick'));
  document.getElementById('btnClearTemplate').addEventListener('click', () => setPickedTemplate(null));
}

/**
 * Menu \xAB \u22EF \xBB : pour un \xE9diteur, hors de l'espace Mod\xE8les. Une carte existante
 * s'enregistre comme mod\xE8le ou en re\xE7oit un ; une nouvelle carte part d'un mod\xE8le.
 */
function renderTaskMenu(task) {
  document.getElementById('taskMenuWrap').hidden = !canEdit() || templateSpace;
  const menu = document.getElementById('taskMenu');
  menu.querySelector('[data-task-menu="pick"]').hidden = !!task.id;
  menu.querySelector('[data-task-menu="save"]').hidden = !task.id;
  menu.querySelector('[data-task-menu="apply"]').hidden = !task.id;
  closeTaskMenu();
}

function openTaskMenu() {
  const menu = document.getElementById('taskMenu');
  const hasChildren = !!(currentTask && descendantsOf(currentTask.id).length);
  // Appliquer ajoute des sous-t\xE2ches : il faut un mod\xE8le qui en a.
  menu.querySelector('[data-task-menu="apply"]').disabled = !(board.templates || []).some(x => x.count > 1);
  menu.querySelector('[data-task-menu="pick"]').disabled = !(board.templates || []).length;
  menu.querySelector('[data-task-menu="save"]').title = hasChildren ? t('template.saveTitle') : '';
  menu.hidden = false;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'true');
}

function closeTaskMenu() {
  document.getElementById('taskMenu').hidden = true;
  document.getElementById('btnTaskMenu').setAttribute('aria-expanded', 'false');
}

/** Nouvelle carte d'un \xE9diteur : elle peut partir d'un mod\xE8le (menu \xAB \u22EF \xBB, \xE0 la ClickUp). */
let templatePickAllowed = false;

function fillTemplatePick(editing) {
  templatePickAllowed = !editing && canEdit() && !templateSpace;
  document.getElementById('templateOnlyRow').hidden = !templatePickAllowed;
  document.getElementById('inputTemplateOnly').checked = false;
  document.getElementById('inputTemplate').value = '';
  renderTemplatePick();
}

/** Le bandeau \xAB Mod\xE8le \xBB ne rappelle que le mod\xE8le choisi ; le choix se fait par \xAB \u22EF \u203A Partir d'un mod\xE8le\u2026 \xBB. */
function renderTemplatePick() {
  const x = pickedTemplate();
  document.getElementById('templatePickRow').hidden = !x;
  if (!x) return;
  document.getElementById('btnPickTemplate').textContent = x.count > 1 ? t('template.option', { title: x.title, n: x.count }) : x.title;
}

function pickedTemplate() {
  const id = templatePickAllowed ? document.getElementById('inputTemplate').value : '';
  return id ? (board.templates || []).find(x => x.id === id) || null : null;
}

/** Choisir un mod\xE8le pr\xE9-remplit le formulaire avec sa t\xE2che racine ; l'enlever le vide. */
function setPickedTemplate(x) {
  const parentId = document.getElementById('inputParent').value;
  const base = x ? Object.assign({}, x.task, {
    id: '', state: 'Not started', progress: 0, series: null, occurrence: null, dependencies: [], googleTaskLinked: false
  }) : newTaskDraft(parentId);
  base.parentId = parentId;
  fillTaskForm(base);
  document.getElementById('inputTemplate').value = x ? x.id : '';
  renderTemplatePick();
  document.getElementById('inputTitle').focus();
}

/**
 * Nouvelle carte depuis un mod\xE8le : le serveur copie la branche (sous-t\xE2ches,
 * dates d\xE9cal\xE9es en jours travaill\xE9s), puis la racine re\xE7oit les retouches du
 * formulaire. Un mod\xE8le dat\xE9 d\xE9marre au d\xE9but (ou \xE0 l'\xE9ch\xE9ance) saisi, sinon
 * aujourd'hui ; ses dates viennent alors du d\xE9calage, pas du formulaire.
 */
async function createFromPickedTemplate(x, input, parentId, inPlanning) {
  const anchored = !!x.start;
  const start = anchored ? input.start || input.due || board.today || '' : '';
  const created = await run('createFromTemplate', currentCode, x.id, { parentId, start });
  const root = created[0];
  const patch = Object.assign({}, input);
  if (anchored) ['start', 'end', 'due', 'duration'].forEach(k => { delete patch[k]; });
  await run('updateTask', currentCode, root.id, patch);
  if (inPlanning !== !!root.inPlanning) await run('setInPlanning', currentCode, root.id, inPlanning);
  return x.count;
}

function closeInbox() {
  document.getElementById('inboxModal').classList.remove('active');
}

function inboxLots(code) {
  const p = inbox && inbox.projects.find(x => x.code === code);
  return \`<option value="">\${escapeHtml(t('inbox.noLot'))}</option>\` +
    (p ? p.lots.map(l => \`<option value="\${escapeHtml(l.id)}">\${escapeHtml(l.title)}</option>\`).join('') : '');
}

function renderInbox() {
  const body = document.getElementById('inboxBody');
  if (!inbox.tasks.length) {
    body.innerHTML = \`<div class="inbox-empty">\${escapeHtml(t('inbox.empty'))}</div>\`;
    return;
  }
  const projects = inbox.projects;
  // Le projet affich\xE9 est propos\xE9 d'abord.
  const first = projects.some(p => p.code === currentCode) ? currentCode : (projects[0] ? projects[0].code : '');
  const options = projects.map(p => \`<option value="\${escapeHtml(p.code)}"\${p.code === first ? ' selected' : ''}>\${escapeHtml(p.name || p.code)}</option>\`).join('');
  body.innerHTML = (projects.length ? '' : \`<p class="hint">\${escapeHtml(t('inbox.noProject'))}</p>\`) + inbox.tasks.map((task, i) => {
    const meta = [task.listTitle, task.due ? '\u25F7 ' + formatDate(task.due) : ''].filter(Boolean).join(' \xB7 ');
    const link = task.sourceUrl ? \`<a href="\${escapeHtml(task.sourceUrl)}" target="_blank" rel="noopener">\u2197</a>\` : '';
    return \`<div class="inbox-item" data-index="\${i}">
      <div><div class="inbox-title">\${escapeHtml(task.title)}\${link}</div><div class="inbox-meta">\${escapeHtml(meta)}</div></div>
      <div class="inbox-actions">
        \${projects.length ? \`<select class="inbox-project">\${options}</select><select class="inbox-lot">\${inboxLots(first)}</select>
        <button type="button" class="btn-primary inbox-file">\${escapeHtml(t('inbox.file'))}</button>
        <button type="button" class="btn-secondary inbox-attach" title="\${escapeHtml(t('inbox.attachTitle'))}">\${escapeHtml(t('inbox.attach'))}</button>\` : ''}
        <button type="button" class="btn-secondary inbox-dismiss" title="\${escapeHtml(t('inbox.dismissTitle'))}">\${escapeHtml(t('inbox.dismiss'))}</button>
      </div>
      <div class="inbox-attach-panel" hidden>
        <input type="text" class="inbox-attach-search" autocomplete="off" placeholder="\${escapeHtml(t('inbox.attachSearch'))}">
        <div class="inbox-attach-results"></div>
      </div>
    </div>\`;
  }).join('');
  body.querySelectorAll('.inbox-item').forEach(row => {
    const task = inbox.tasks[Number(row.dataset.index)];
    const project = row.querySelector('.inbox-project');
    const panel = row.querySelector('.inbox-attach-panel');
    const search = row.querySelector('.inbox-attach-search');
    if (project) project.addEventListener('change', () => {
      row.querySelector('.inbox-lot').innerHTML = inboxLots(project.value);
      if (!panel.hidden) renderAttachResults(row, task, project.value);
    });
    const attach = row.querySelector('.inbox-attach');
    if (attach) attach.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (panel.hidden) return;
      search.value = '';
      renderAttachResults(row, task, project.value);
      search.focus();
    });
    search.addEventListener('input', () => renderAttachResults(row, task, project.value));
    const file = row.querySelector('.inbox-file');
    if (file) file.addEventListener('click', () => {
      const code = project.value;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      file.classList.add('is-busy');
      run('fileInboxTask', task.listId, task.id, code, row.querySelector('.inbox-lot').value).then(() => {
        const p = inbox.projects.find(x => x.code === code);
        showToast(t('inbox.filed', { project: p ? p.name : code }));
        removeInboxTask(task);
        if (code === currentCode) loadBoard(false);
      }, err => { file.classList.remove('is-busy'); row.querySelectorAll('button, select').forEach(el => { el.disabled = false; }); failure(err); });
    });
    row.querySelector('.inbox-dismiss').addEventListener('click', e => {
      const btn = e.currentTarget;
      row.querySelectorAll('button, select').forEach(el => { el.disabled = true; });
      btn.classList.add('is-busy');
      run('dismissInboxTask', task.listId, task.id).then(() => removeInboxTask(task), err => {
        btn.classList.remove('is-busy');
        row.querySelectorAll('button, select').forEach(el => { el.disabled = false; });
        failure(err);
      });
    });
  });
}

/** T\xE2ches existantes du projet choisi qui correspondent \xE0 la recherche, cliquables pour y rattacher la t\xE2che Google. */
function renderAttachResults(row, task, code) {
  const box = row.querySelector('.inbox-attach-results');
  const p = inbox.projects.find(x => x.code === code);
  const q = row.querySelector('.inbox-attach-search').value.trim().toLowerCase();
  const all = (p && p.targets) || [];
  const hits = all.filter(x => !q || (x.path + ' ' + x.title).toLowerCase().indexOf(q) >= 0).slice(0, 8);
  if (!hits.length) {
    box.innerHTML = \`<div class="inbox-meta">\${escapeHtml(t(all.length ? 'picker.noMatch' : 'inbox.attachNone'))}</div>\`;
    return;
  }
  box.innerHTML = hits.map((x, i) => \`<button type="button" class="inbox-attach-hit" data-index="\${i}">
      \${x.path ? \`<span class="inbox-meta">\${escapeHtml(x.path)} \u203A </span>\` : ''}\${escapeHtml(x.title)}</button>\`).join('');
  box.querySelectorAll('.inbox-attach-hit').forEach(btn => btn.addEventListener('click', () => {
    const target = hits[Number(btn.dataset.index)];
    row.querySelectorAll('button, select, input').forEach(el => { el.disabled = true; });
    btn.classList.add('is-busy');
    run('attachInboxTask', task.listId, task.id, code, target.id).then(res => {
      showToast([t(res.replacedCopy ? 'inbox.attachedCopy' : 'inbox.attached', { title: target.title })].concat(res.warnings).join(' '), res.warnings.length > 0);
      p.targets = p.targets.filter(x => x.id !== target.id);
      removeInboxTask(task);
      if (code === currentCode) loadBoard(false);
    }, err => {
      btn.classList.remove('is-busy');
      row.querySelectorAll('button, select, input').forEach(el => { el.disabled = false; });
      failure(err);
    });
  }));
}

function removeInboxTask(task) {
  inbox.tasks = inbox.tasks.filter(x => x !== task);
  setInboxCount(inbox.tasks.length);
  renderInbox();
}

// --- Badges ---------------------------------------------------------------------

function formatDate(value) {
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value || '');
  if (!m) return value || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** \xC9ch\xE9ance fa\xE7on Trello : rouge si d\xE9pass\xE9e, orange sous 2 jours, vert si termin\xE9e. */
function dueBadge(task) {
  if (!task.due) return '';
  let cls = '';
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(task.due);
  if (isDone(task)) cls = ' due-done';
  else if (m) {
    const days = (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(new Date().toDateString())) / 86400000;
    if (days < 0) cls = ' due-late';
    else if (days <= 2) cls = ' due-soon';
  }
  return \`<span class="badge-item due\${cls}" title="\${escapeHtml(t('form.due'))}">\u25F7 \${escapeHtml(formatDate(task.due))}</span>\`;
}

function priorityBadge(task) {
  if (task.priority !== 'P0' && task.priority !== 'P1') return '';
  return \`<span class="badge-item prio-high" title="\${escapeHtml(t('priority.' + task.priority))}">\u25B2 \${escapeHtml(task.priority)}</span>\`;
}

// --- Liens (repris du backlog) --------------------------------------------------

function safeUrl(url) {
  return /^https?:\\/\\//i.test(url || '') ? url : '';
}

function linkKind(url) {
  const u = String(url || '').toLowerCase();
  if (!u) return 'text';
  if (u.indexOf('docs.google.com/document') !== -1) return 'docs';
  if (u.indexOf('docs.google.com/spreadsheets') !== -1) return 'sheets';
  if (u.indexOf('docs.google.com/presentation') !== -1) return 'slides';
  if (u.indexOf('docs.google.com/forms') !== -1) return 'forms';
  if (/drive\\.google\\.com\\/drive\\/.*folders/.test(u)) return 'folder';
  if (/\\.pdf($|[?#])/.test(u)) return 'pdf';
  if (u.indexOf('drive.google.com') !== -1) return 'drive';
  if (/sharepoint\\.com|onedrive|office\\.com|\\.(docx?|xlsx?|pptx?)($|[?#])/.test(u)) return 'office';
  return 'web';
}

const LINK_KINDS = {
  docs: { icon: '\u{1F4C4}', label: 'Docs', bg: '#e8f0fe', tag: '#4285f4' },
  sheets: { icon: '\u{1F4CA}', label: 'Sheets', bg: '#e6f4ea', tag: '#0f9d58' },
  slides: { icon: '\u{1F4FD}\uFE0F', label: 'Slides', bg: '#fef7e0', tag: '#e8a600' },
  forms: { icon: '\u{1F4DD}', label: 'Forms', bg: '#f3e8fd', tag: '#7248b9' },
  folder: { icon: '\u{1F4C1}', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  drive: { icon: '\u{1F5C2}\uFE0F', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  pdf: { icon: '\u{1F4D5}', label: 'PDF', bg: '#fce8e6', tag: '#db4437' },
  office: { icon: '\u{1F4D8}', label: 'Office', bg: '#e7effa', tag: '#185abd' },
  web: { icon: '\u{1F310}', label: 'Web', bg: '#eef2ff', tag: '#6366f1' },
  text: { icon: '\u{1F4CE}', label: '', bg: '#f3f4f6', tag: '#6b7280' }
};

function linkHost(url) {
  const m = /^https?:\\/\\/([^/?#]+)/i.exec(url || '');
  return m ? m[1].replace(/^www\\./, '') : '';
}

function linkLabel(link) {
  if (link.title) return link.title;
  const kind = linkKind(link.url);
  if (kind !== 'web' && kind !== 'office' && kind !== 'pdf' && LINK_KINDS[kind].label) return LINK_KINDS[kind].label;
  const path = String(link.url || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
  const last = path.length > 2 ? decodeURIComponent(path[path.length - 1]) : '';
  return last || linkHost(link.url) || link.url;
}

function cardLinksHtml(task) {
  const links = task.links || [];
  if (!links.length) return '';
  const minis = links.slice(0, 3).map(l => {
    const k = LINK_KINDS[linkKind(l.url)];
    const tip = escapeHtml(linkLabel(l) + (l.url ? '' : ' \u2014 ' + t('links.noUrl')));
    const url = safeUrl(l.url);
    return url
      ? \`<a class="mini-link" style="background:\${k.bg}" href="\${escapeHtml(url)}" target="_blank" rel="noopener" title="\${tip}" draggable="false">\${k.icon}</a>\`
      : \`<span class="mini-link" style="background:\${k.bg}" title="\${tip}">\${k.icon}</span>\`;
  }).join('');
  const more = links.length > 3 ? \`<span class="mini-more" title="\${escapeHtml(t('links.more', { n: links.length - 3 }))}">+\${links.length - 3}</span>\` : '';
  return \`<div class="card-links">\${minis}\${more}</div>\`;
}

let formLinks = [];
let renamingLink = -1;

function setFormLinks(links) {
  formLinks = (links || []).map(l => ({ title: l.title || '', url: l.url || '' }));
  renamingLink = -1;
  hideLinkAddForm();
  renderLinkTiles();
}

function renderLinkTiles() {
  const grid = document.getElementById('linksGrid');
  document.getElementById('linksCount').textContent = formLinks.length ? \`(\${formLinks.length})\` : '';
  const readonly = !canEdit();
  grid.innerHTML = formLinks.map((l, i) => {
    const k = LINK_KINDS[linkKind(l.url)];
    const url = safeUrl(l.url);
    const caption = renamingLink === i
      ? \`<input type="text" class="link-rename" id="linkRename\${i}" value="\${escapeHtml(l.title || linkLabel(l))}">\`
      : \`<b title="\${escapeHtml(linkLabel(l))}">\${escapeHtml(linkLabel(l))}</b>\`;
    const tag = k.label ? \`<span class="link-tag" style="background:\${k.tag}">\${k.label}</span>\` : '';
    const acts = readonly ? '' : \`<span class="link-acts">
        <button type="button" title="\${escapeHtml(t('links.rename'))}" data-act="rename" data-i="\${i}">\u270E</button>
        <button type="button" title="\${escapeHtml(t('links.remove'))}" data-act="remove" data-i="\${i}">\u2715</button>
      </span>\`;
    const thumb = \`<span class="link-thumb" style="background:\${k.bg}">\${k.icon}\${tag}</span>\`;
    const body = \`\${thumb}<span class="link-cap">\${caption}<span>\${escapeHtml(url ? linkHost(url) : t('links.noUrl'))}</span></span>\`;
    return url && renamingLink !== i
      ? \`<div class="link-tile">\${acts}<a href="\${escapeHtml(url)}" target="_blank" rel="noopener">\${body}</a></div>\`
      : \`<div class="link-tile">\${acts}\${body}</div>\`;
  }).join('') + (readonly ? '' : \`<button type="button" class="link-add-tile" data-act="add"><span>\uFF0B</span>\${escapeHtml(t('links.add'))}</button>\`);
  grid.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const i = Number(b.dataset.i);
    if (b.dataset.act === 'add') showLinkAddForm();
    else if (b.dataset.act === 'remove') { formLinks.splice(i, 1); renamingLink = -1; renderLinkTiles(); }
    else { renamingLink = i; renderLinkTiles(); }
  }));
  if (renamingLink >= 0) {
    const input = document.getElementById('linkRename' + renamingLink);
    input.focus();
    input.select();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); renamingLink = -1; renderLinkTiles(); }
    });
    input.addEventListener('blur', () => {
      if (renamingLink < 0) return;
      formLinks[renamingLink].title = input.value.trim();
      renamingLink = -1;
      renderLinkTiles();
    });
  }
}

function showLinkAddForm() {
  document.getElementById('linkAddForm').hidden = false;
  document.getElementById('inputLinkUrl').focus();
}

function hideLinkAddForm() {
  document.getElementById('linkAddForm').hidden = true;
  document.getElementById('inputLinkUrl').value = '';
  document.getElementById('inputLinkTitle').value = '';
}

function addLinkFromForm() {
  const url = document.getElementById('inputLinkUrl').value.trim();
  const title = document.getElementById('inputLinkTitle').value.trim();
  if (!safeUrl(url)) { showToast(t('links.invalid'), true); return; }
  formLinks.push({ title, url });
  hideLinkAddForm();
  renderLinkTiles();
}

/** Provenance (\xAB Tasks de Paul \xBB), cliquable vers l'\xE9l\xE9ment d'origine quand le lien est connu. */
function sourceLink(task) {
  const url = safeUrl(task.sourceUrl);
  const text = sourceText(task);
  if (!url && !text) return '';
  const title = [task.tasksAccount ? t('source.account', { email: task.tasksAccount }) : '', url ? t('source.open') : ''].filter(Boolean).join(' \xB7 ');
  if (url) return \`<a class="source-link" href="\${escapeHtml(url)}" target="_blank" rel="noopener" title="\${escapeHtml(title)}">\u{1F517} \${escapeHtml(text)}</a>\`;
  return \`<span class="badge-item source-link" title="\${escapeHtml(title)}">\${escapeHtml(text)}</span>\`;
}

function sourceText(task) {
  if (!task.tasksAccount) return task.source || '';
  const first = String(task.tasksAccount).split('@')[0].split(/[._-]+/)[0] || task.tasksAccount;
  return t('source.tasksOf', { name: first.charAt(0).toUpperCase() + first.slice(1) });
}

// --- Divers ---------------------------------------------------------------------

let toastTimer = null;
function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : 3000);
}

// --- Aide : guide d'utilisation (ui/help.md, rendu c\xF4t\xE9 serveur dans la page) ---

function helpUrl() {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'page=aide' : '';
}

function openHelp() {
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('helpModal').classList.add('active');
  document.getElementById('helpDoc').focus({ preventScroll: true });
}

function closeHelp() {
  document.getElementById('helpModal').classList.remove('active');
}

/** Section du sommaire en cours de lecture : la derni\xE8re dont le titre est pass\xE9 en haut. */
function markHelpSection() {
  const doc = document.getElementById('helpDoc');
  const top = doc.getBoundingClientRect().top + 24;
  let current = '';
  doc.querySelectorAll('[data-help-lang]:not([hidden]) h2[id]').forEach(h => { if (h.getBoundingClientRect().top <= top) current = h.id; });
  document.querySelectorAll('#helpToc [data-help-lang]:not([hidden]) a').forEach(a => a.classList.toggle('active', a.getAttribute('data-help-anchor') === current));
}

/** Le guide et les notes de version existent en fran\xE7ais et en anglais (main.ts) : on montre la langue choisie. */
function applyHelpLang() {
  document.querySelectorAll('#helpToc [data-help-lang], #helpDoc [data-help-lang], #releasesDoc [data-help-lang]').forEach(el => {
    el.hidden = el.getAttribute('data-help-lang') !== currentLang;
  });
}

function isTypingTarget(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function wireHelp() {
  const link = document.getElementById('helpNewTab');
  const url = helpUrl();
  link.hidden = !url;
  if (url) link.href = url;
  document.getElementById('helpDoc').tabIndex = -1;
  document.getElementById('helpButton').addEventListener('click', openHelp);
  document.getElementById('btnCloseHelp').addEventListener('click', closeHelp);
  document.getElementById('helpModal').addEventListener('mousedown', e => { if (e.target.id === 'helpModal') closeHelp(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('helpModal').classList.contains('active')) closeHelp();
    // Touche \xAB ? \xBB hors saisie : le bouton a quitt\xE9 la barre d'outils pour le menu de l'avatar.
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target) && !document.querySelector('.modal-overlay.active')) {
      e.preventDefault();
      openHelp();
    }
  });
  // Les ancres d\xE9filent dans le panneau : avec <base target="_top">, un href="#\u2026" quitterait l'appli.
  document.getElementById('helpModal').addEventListener('click', e => {
    const a = e.target.closest('[data-help-anchor]');
    if (!a) return;
    e.preventDefault();
    // Les deux langues ont des titres en commun (\xAB Google Tasks \xBB\u2026) : on cherche dans celle affich\xE9e.
    const target = document.querySelector('#helpDoc [data-help-lang]:not([hidden]) [id="' + a.getAttribute('data-help-anchor') + '"]');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('helpDoc').addEventListener('scroll', markHelpSection);
}

// --- Nouveaut\xE9s : notes de version (ui/releases.md, rendues c\xF4t\xE9 serveur dans la page) ---

const RELEASES_SEEN_KEY = 'myassistant.projects.releasesSeen';

function releasesLatest() {
  return typeof BOOT !== 'undefined' && BOOT.releasesLatest ? Number(BOOT.releasesLatest) : 0;
}

/** Dernier num\xE9ro de notes vu dans ce navigateur ; 0 au premier passage, pour faire d\xE9couvrir la page. */
function releasesSeen() {
  return Number(readStored(RELEASES_SEEN_KEY)) || 0;
}

/** Pastille sur l'avatar et sur l'entr\xE9e du menu tant que les notes ont un num\xE9ro pas encore vu. */
function showReleasesBadge() {
  const unseen = !EMBED && releasesLatest() > releasesSeen();
  document.querySelector('.user-anchor').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').classList.toggle('has-news', unseen);
  document.getElementById('releasesButton').title = unseen ? t('releases.badge') : '';
}

function openReleases() {
  const seen = releasesSeen();
  // Rep\xE8re les lignes arriv\xE9es depuis la derni\xE8re visite (num\xE9ros entre parenth\xE8ses en fin de ligne).
  document.querySelectorAll('#releasesDoc li').forEach(li => {
    const tail = /\\(((?:#\\d+(?:,\\s*)?)+)\\)\\s*$/.exec(li.textContent);
    const numbers = tail ? (tail[1].match(/\\d+/g) || []).map(Number) : [];
    li.classList.toggle('release-new', seen > 0 && numbers.some(n => n > seen));
  });
  document.getElementById('userMenu').classList.remove('open');
  document.getElementById('releasesModal').classList.add('active');
  document.getElementById('releasesDoc').focus({ preventScroll: true });
  if (releasesLatest()) writeStored(RELEASES_SEEN_KEY, String(releasesLatest()));
  showReleasesBadge();
}

function closeReleases() {
  document.getElementById('releasesModal').classList.remove('active');
}

function wireReleases() {
  document.getElementById('releasesDoc').tabIndex = -1;
  document.getElementById('releasesButton').addEventListener('click', openReleases);
  document.getElementById('btnCloseReleases').addEventListener('click', closeReleases);
  document.getElementById('releasesModal').addEventListener('mousedown', e => { if (e.target.id === 'releasesModal') closeReleases(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('releasesModal').classList.contains('active')) closeReleases();
  });
  showReleasesBadge();
}

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wireEvents() {
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => setLang(b.getAttribute('data-lang'))));
  document.getElementById('projectSelect').addEventListener('change', e => openProject(e.target.value));
  document.getElementById('filterSearch').addEventListener('input', e => { filters.search = e.target.value; updateFilterCount(); render(); });
  document.getElementById('btnFilters').addEventListener('click', e => { e.stopPropagation(); toggleQueryPanel(); });
  document.getElementById('btnCloseQuery').addEventListener('click', () => toggleQueryPanel(false));
  document.getElementById('btnAddCondition').addEventListener('click', () => { filters.rows.push(newQueryRow()); renderQueryRows(); });
  document.getElementById('queryPicker').addEventListener('click', e => e.stopPropagation());
  document.getElementById('queryPanel').addEventListener('click', e => { e.stopPropagation(); closeValuePicker(); });
  document.addEventListener('click', () => { closeValuePicker(); toggleQueryPanel(false); });
  document.getElementById('btnClearFilters').addEventListener('click', () => {
    const search = filters.search;
    clearFilters();
    filters.search = search; // \xAB Tout effacer \xBB vide le panneau, pas la recherche de cartes
    document.getElementById('filterSearch').value = search;
    renderFilters();
    render();
  });
  document.getElementById('subtaskMode').addEventListener('change', e => { prefs.subtaskMode = e.target.value; savePrefs(); render(); });
  document.getElementById('sortSelect').addEventListener('change', e => { prefs.sort = e.target.value; savePrefs(); render(); });
  document.getElementById('btnKanbanView').addEventListener('click', () => switchView('kanban'));
  document.getElementById('btnGanttView').addEventListener('click', () => switchView('gantt'));
  document.getElementById('btnNetworkView').addEventListener('click', () => switchView('network'));
  document.getElementById('btnDashboardView').addEventListener('click', () => switchView('dashboard'));
  wireTemplates();
  document.getElementById('btnTemplatesBack').addEventListener('click', () => setTemplateSpace(false));
  document.getElementById('btnNewTask').addEventListener('click', () => openTaskForCreate({ parentId: drillParent() ? drillParent().id : '' }));
  document.getElementById('btnCfHideEmpty').addEventListener('click', toggleCfHideEmpty);
  document.getElementById('btnCfAdd').addEventListener('click', toggleCfAddRow);
  document.getElementById('inputCfShow').addEventListener('change', e => { const id = e.target.value; if (id) setFieldActive(id, true); });
  document.getElementById('btnCfCreate').addEventListener('click', createCustomField);
  document.getElementById('inputCfName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); createCustomField(); } });
  document.getElementById('inputCfType').addEventListener('change', syncCfTypeOptions);
  document.getElementById('customFieldsGrid').addEventListener('input', syncCustomFieldsHead);
  document.getElementById('customFieldsGrid').addEventListener('change', syncCustomFieldsHead);
  document.getElementById('customFieldsBox').addEventListener('toggle', e => {
    if (prefs.cfClosed === !e.target.open) return;
    prefs.cfClosed = !e.target.open;
    savePrefs();
  });
  document.getElementById('inputTemplateOnly').addEventListener('change', e => {
    document.getElementById('btnSaveTask').textContent = t(e.target.checked ? 'template.create' : 'action.create');
  });

  document.getElementById('btnCloseTask').addEventListener('click', closeTask);
  document.getElementById('btnCancelTask').addEventListener('click', closeTask);
  wireDuration();
  wireDates();
  wireRecurrence();
  wireDeps();
  document.getElementById('btnSaveTask').addEventListener('click', saveTask);
  document.getElementById('btnDeleteTask').addEventListener('click', () => deleteCurrentTask(false));
  document.getElementById('btnRemoveTask').addEventListener('click', () => deleteCurrentTask(true));
  document.getElementById('taskModal').addEventListener('mousedown', e => { if (e.target.id === 'taskModal') closeTask(); });
  document.getElementById('inputInPlanning').addEventListener('change', e => {
    // Mise au planning : l'\xE9ch\xE9ance devient la fin (et le d\xE9but, s'il manque ou la d\xE9passe).
    // Retrait : la fin devient l'\xE9ch\xE9ance, pour que la ligne Dates montre la m\xEAme plage.
    const due = document.getElementById('inputDue');
    const end = document.getElementById('inputEnd');
    const start = document.getElementById('inputStart');
    if (e.target.checked && due.value && !end.disabled) {
      end.value = due.value;
      if (!start.value || start.value > due.value) start.value = due.value;
      syncDuration();
    } else if (!e.target.checked && end.value) due.value = end.value;
    renderPlanningBox();
  });
  // Un jalon n'a pas de dur\xE9e (0 jour, comme dans MS Project) : sa fin est son d\xE9but.
  document.getElementById('inputMilestone').addEventListener('change', () => { syncMilestone(); renderPlanningBox(); });
  document.getElementById('inputNewSubtask').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSubtask(); } });
  // Un clic dans la liste propos\xE9e range la t\xE2che existante ici ; Entr\xE9e cr\xE9e toujours une nouvelle sous-t\xE2che,
  // m\xEAme si le titre tap\xE9 est celui d'une t\xE2che existante.
  document.getElementById('inputNewSubtask').addEventListener('input', e => {
    const id = subtaskChoices.get(e.target.value);
    if (id && (!e.inputType || e.inputType === 'insertReplacementText')) attachSubtask(id);
  });
  document.getElementById('btnAddComment').addEventListener('click', addComment);
  document.querySelectorAll('#addActions [data-add]').forEach(btn => btn.addEventListener('click', () =>
    revealSection({ fields: 'fields', subtask: 'subtasks', deps: 'deps', link: 'links', repeat: 'recurrence' }[btn.dataset.add])));
  document.getElementById('btnMoveTask').addEventListener('click', () => {
    const row = document.getElementById('parentRow');
    row.hidden = !row.hidden;
    if (!row.hidden) document.getElementById('inputParent').focus();
  });
  document.querySelectorAll('#activityTabs [data-feed]').forEach(btn => btn.addEventListener('click', () => setActivityFeed(btn.dataset.feed)));
  document.getElementById('inputComment').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addComment(); });
  document.getElementById('btnAddLink').addEventListener('click', addLinkFromForm);
  ['inputLinkUrl', 'inputLinkTitle'].forEach(id => document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addLinkFromForm(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideLinkAddForm(); }
  }));
  document.getElementById('inputTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveTask(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    // La fen\xEAtre des mod\xE8les et le menu \xAB \u22EF \xBB passent devant la fiche : \xC9chap les ferme d'abord.
    if (!document.getElementById('datePop').hidden) closeDatePop();
    else if (document.getElementById('templateModal').classList.contains('active')) closeTemplates();
    else if (!document.getElementById('taskMenu').hidden) closeTaskMenu();
    else if (document.getElementById('taskModal').classList.contains('active')) closeTask();
  });
}

boot();
`;

  var gantt_default = `/* Vue Gantt de projects (DECISIONS.md D-030) : voir gantt.js. Aspect port\xE9 de
   planner (th\xE8me \xAB Trello \xBB, module retir\xE9 par D-037). Toutes les
   classes propres \xE0 la vue commencent par pg-. */

.gantt-view:not([hidden]) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.pg-host {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 1px #091e4240, 0 0 1px #091e424f;
  overflow: hidden;
}

.pg-root {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.pg-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-bottom: 1px solid #dcdfe4;
  background: #fff;
}

.pg-zoom { display: inline-flex; align-items: center; gap: 4px; }
.pg-zoom-label { min-width: 70px; text-align: center; font-size: 12px; font-weight: 600; color: #626f86; }

.pg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid #dcdfe4;
  border-radius: 6px;
  background: #fff;
  color: #44546f;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
}
.pg-btn:hover { background: #f1f2f4; }
.pg-btn-text { font-size: 13px; font-weight: 600; padding: 0 10px; }
.pg-btn-toggle.active { background: #fff7d6; border-color: #f5a524; color: #7f5f01; }
/* Colonnes de gauche masqu\xE9es : le bouton le signale, pour qu'on sache o\xF9 les retrouver. */
.pg-btn-grid.off { background: #e9f2ff; border-color: #0c66e4; color: #0c66e4; }
.pg-btn-primary { background: #0c66e4; border-color: #0c66e4; color: #fff; }
.pg-btn-primary:hover { background: #0055cc; }

/* Vue par niveaux : contr\xF4le segment\xE9 sous le bouton. */
.pg-pop-wrap { position: relative; }
.pg-pop {
  position: absolute; top: 34px; left: 0; z-index: 20; width: 260px;
  display: flex; flex-direction: column; gap: 8px; padding: 12px;
  background: #fff; border-radius: 8px; box-shadow: 0 8px 24px rgba(9, 30, 66, 0.25);
  font-size: 13px; color: #172b4d;
}
.pg-pop[hidden] { display: none; }
.pg-pop-label { font-weight: 600; color: #44546f; }
.pg-pop-hint { margin: 0; color: #626f86; font-size: 12px; }
.pg-level-choice { display: inline-flex; border: 1px solid #dcdfe4; border-radius: 6px; overflow: hidden; align-self: flex-start; }
.pg-level { min-width: 34px; height: 28px; padding: 0 10px; border: 0; border-right: 1px solid #dcdfe4; background: #fff; color: #44546f; font: inherit; font-weight: 600; cursor: pointer; }
.pg-level:last-child { border-right: 0; }
.pg-level:hover { background: #f1f2f4; }
.pg-level.active { background: #0c66e4; color: #fff; }
.pg-levels-wrap .pg-btn.active { background: #e9f2ff; border-color: #85b8ff; color: #0c66e4; }
.pg-levels-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 16px; margin-left: 4px; border-radius: 8px; background: #0c66e4; color: #fff; font-size: 11px; }
.pg-levels-badge[hidden] { display: none; }

/* Export PNG / PDF : petit panneau sous le bouton. */
.pg-export-wrap { position: relative; }
.pg-export {
  position: absolute; top: 34px; left: 0; z-index: 20; width: 300px;
  display: flex; flex-direction: column; gap: 10px; padding: 12px;
  background: #fff; border-radius: 8px; box-shadow: 0 8px 24px rgba(9, 30, 66, 0.25);
  font-size: 13px; color: #172b4d;
}
.pg-export[hidden] { display: none; }
.pg-export label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; color: #44546f; flex: 1; }
.pg-export input, .pg-export select { font: inherit; padding: 4px 6px; border: 1px solid #dcdfe4; border-radius: 6px; }
.pg-export-row { display: flex; gap: 8px; }
.pg-export-hint { margin: 0; color: #626f86; font-size: 12px; }
.pg-export-actions { display: flex; justify-content: flex-end; gap: 8px; }
/* Partager : le lien de la vue, toujours s\xE9lectionnable \xE0 la main. */
.pg-share-wrap { position: relative; }
.pg-share-wrap[hidden] { display: none; }
.pg-share { width: 360px; max-width: calc(100vw - 32px); left: auto; right: 0; }
.pg-share input[name="url"] { font-size: 12px; color: #44546f; }
.pg-export .pg-share-check { flex-direction: row; align-items: center; gap: 6px; font-weight: 400; color: #172b4d; }
/* Jours ch\xF4m\xE9s du projet, au zoom \xAB jour \xBB. */
.pg-host .gantt_task_cell.pg-nonwork { background: #f1f2f4; }

/* Type et d\xE9calage d'un lien (double clic sur la fl\xE8che). */
.pg-linkform {
  position: fixed; z-index: 30; width: 280px;
  display: flex; flex-direction: column; gap: 10px; padding: 12px;
  background: #fff; border-radius: 8px; box-shadow: 0 8px 24px rgba(9, 30, 66, 0.25);
  font-size: 13px; color: #172b4d;
}
.pg-linkform[hidden] { display: none; }
.pg-link-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pg-linkform label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; color: #44546f; }
.pg-linkform input, .pg-linkform select { font: inherit; padding: 4px 6px; border: 1px solid #dcdfe4; border-radius: 6px; }
.pg-linkform .pg-spacer { flex: 1; }
.pg-link-delete { color: #c9372c; }
/* Pendant la capture : le Gantt sort de la page \xE0 sa taille r\xE9elle. */
.pg-host.pg-exporting { position: fixed; left: 0; top: 0; z-index: 9999; overflow: visible; border-radius: 0; box-shadow: none; }
.pg-exporting .pg-chart { flex: none; }
.pg-exporting .pg-add { visibility: hidden; }

/* Comparaison \xE0 une version fig\xE9e (comme planner). */
.pg-color-by { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: #44546f; }
.pg-color-by select { height: 28px; padding: 0 6px; border: 1px solid #dcdfe4; border-radius: 6px; background: #fff; color: #172b4d; font: inherit; font-weight: 500; }
.pg-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 6px 12px; border-bottom: 1px solid #ebecf0; font-size: 12px; color: #44546f; }
.pg-legend[hidden] { display: none; }
.pg-legend-item { display: inline-flex; align-items: center; gap: 6px; }
.pg-legend-swatch { width: 12px; height: 12px; border-radius: 3px; }
.pg-drift-bar { display: flex; align-items: center; gap: 10px; padding: 6px 12px; background: #e9f2ff; color: #0c66e4; font-size: 13px; border-bottom: 1px solid #cce0ff; }
.pg-drift-bar[hidden] { display: none; }
.pg-drift-bar.late { background: #fff3e0; color: #a54800; border-bottom-color: #fedec8; }
.pg-drift-summary { flex: 1; }
.pg-view-bar { display: flex; align-items: center; gap: 10px; padding: 6px 12px; background: #f3f0ff; color: #5e4db2; font-size: 13px; font-weight: 600; border-bottom: 1px solid #dfd8fd; }
.pg-view-bar[hidden] { display: none; }
.pg-view-summary { flex: 1; }
.pg-drift { display: inline-block; padding: 1px 6px; border-radius: 10px; font-size: 11px; font-weight: 600; line-height: 16px; }
.pg-drift.late { background: #fdecec; color: #c9372c; }
.pg-drift.early { background: #e6f4ea; color: #1f845a; }
.pg-drift.added { background: #f1f2f4; color: #626f86; }
.pg-baseline { position: absolute; height: 5px; border-radius: 3px; background: #0c66e4; opacity: 0.6; pointer-events: none; z-index: 1; }

.pg-notice {
  margin-left: auto;
  padding: 4px 10px;
  border-radius: 6px;
  background: #fff4e5;
  color: #a54800;
  font-size: 12px;
  font-weight: 600;
}
.pg-notice[hidden] { display: none; }

.pg-body { flex: 1; min-height: 0; display: flex; position: relative; }
.pg-chart { flex: 1; min-width: 0; min-height: 240px; position: relative; }
.pg-side { width: 380px; flex: none; border-left: 1px solid #dcdfe4; overflow-y: auto; background: #fff; }
.pg-side[hidden], .pg-exporting .pg-side { display: none; }
@media (max-width: 760px) { .pg-side { position: absolute; right: 0; top: 0; bottom: 0; width: min(380px, 100%); z-index: 5; box-shadow: -4px 0 12px #091e4226; } }
.pg-host .gantt_task_line.pg-diff { box-shadow: 0 0 0 2px #e34948; }

.pg-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -30%);
  text-align: center;
  padding: 18px 24px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 1px 4px rgba(9, 30, 66, 0.2);
  z-index: 5;
}
.pg-empty[hidden], .pg-empty-create[hidden] { display: none; }
.pg-empty-title { font-weight: 700; margin-bottom: 4px; }
.pg-empty-hint { color: #626f86; font-size: 13px; margin-bottom: 10px; }

/* --- Th\xE8me DHTMLX (comme planner) --- */
.pg-host .gantt_container,
.pg-host .gantt_grid,
.pg-host .gantt_task {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", Ubuntu, "Droid Sans", "Helvetica Neue", sans-serif;
  color: #172b4d;
}
.pg-host .gantt_container { border: 0; }
.pg-host .gantt_grid_scale, .pg-host .gantt_task_scale { background: #f7f8f9; color: #626f86; font-weight: 600; }
.pg-host .gantt_grid_head_cell { color: #626f86; font-weight: 600; }
.pg-host .gantt_row.gantt_selected, .pg-host .gantt_row.odd.gantt_selected,
.pg-host .gantt_task_row.gantt_selected { background: #e9f2ff; }
.pg-host .gantt_task_line { border-radius: 4px; cursor: pointer; }
.pg-host .gantt_task_line.gantt_project { border-color: rgba(0, 0, 0, 0.35); }

/* Libell\xE9 dans la barre : blanc + liser\xE9 sombre ; \xE0 droite de la barre : texte normal en gras. */
.pg-host .gantt_task_content { color: #fff; font-weight: 600; text-shadow: 0 1px 1px rgba(0, 0, 0, 0.35); }
.pg-host .gantt_task_line .gantt_side_content { color: #172b4d; font-weight: 600; }
/* Libell\xE9 \xE0 droite d'une barre trop courte : d\xE9cal\xE9 au-del\xE0 du rond de fin, sinon il le recouvre
   et on attrape le texte au lieu du rond en tirant une d\xE9pendance. */
.pg-host .gantt_task_line .gantt_side_content.gantt_right { padding-left: 24px; }

/* Fond du planning : glisser pour se d\xE9placer (voir wireDom). */
.pg-host .gantt_task { cursor: grab; }
.pg-chart.pg-panning .gantt_task { cursor: grabbing; }

/* Trait du jour (le CSS du plugin marker est encore livr\xE9 avec DHTMLX). */
.pg-host .gantt_marker.pg-today { background-color: #d03b3b; width: 2px; pointer-events: none; }
.pg-host .gantt_marker.pg-today .gantt_marker_content {
  background-color: #d03b3b;
  color: #fff;
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 3px;
  white-space: nowrap;
}

/* --- Grille --- */
.pg-name { cursor: pointer; }
.pg-name:hover { text-decoration: underline; color: #0c66e4; }
.pg-row-parent .pg-name { font-weight: 700; }
.pg-row-nodate .pg-name { color: #626f86; font-style: italic; }
.pg-nodate { color: #8590a2; }

.pg-count {
  display: inline-block;
  margin-left: 4px;
  padding: 0 6px;
  border-radius: 10px;
  background: #e9edf2;
  color: #44546f;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  vertical-align: 1px;
  white-space: nowrap;
}
.pg-count-late { background: #fdecec; color: #c9372c; }

/* \xAB + \xBB rond, comme la colonne quickAdd de planner. */
.pg-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  color: #626f86;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  user-select: none;
}
.pg-add:hover { background: #0c66e4; color: #fff; }
.pg-add.pg-add-off { opacity: 0.3; cursor: not-allowed; }
.pg-add.pg-add-off:hover { background: none; color: #626f86; }

/* --- Barres --- */
/* Un parent est calcul\xE9 : ni poign\xE9es de redimensionnement ni d'avancement. */
.pg-host .gantt_task_line.pg-parent .gantt_task_drag,
.pg-host .gantt_task_line.pg-parent .gantt_task_progress_drag { display: none !important; }
.pg-host .gantt_task_line.pg-parent { cursor: default; opacity: 0.92; }
/* Verrouill\xE9e : plus de poign\xE9es de dates ; l'avancement reste r\xE9glable. */
.pg-host .gantt_task_line.pg-locked .gantt_task_drag { display: none !important; }
.pg-host .gantt_task_line.pg-locked { cursor: default; }
.pg-lock { font-size: 11px; margin-right: 4px; }
.pg-lock-conflict { color: #c9372c; font-weight: 700; }
/* Chemin critique (comme planner) : halo orang\xE9 sur la barre et sur les liens
   tendus. D\xE9clar\xE9 avant le conflit, dont le rouge l'emporte. */
.pg-host .gantt_task_line.pg-critical { box-shadow: 0 0 0 3px #f5a524, 0 0 8px 1px rgba(245, 165, 36, 0.8); }
.pg-host .gantt_task_link.pg-critical-link .gantt_line_wrapper div { background-color: #f5a524; box-shadow: 0 0 4px 1px rgba(245, 165, 36, 0.8); }
.pg-host .gantt_task_link.pg-critical-link .gantt_link_arrow_right { border-left-color: #f5a524; }
.pg-host .gantt_task_link.pg-critical-link .gantt_link_arrow_left { border-right-color: #f5a524; }
.pg-host .gantt_task_link.pg-critical-link .gantt_link_arrow_top { border-bottom-color: #f5a524; }
.pg-host .gantt_task_link.pg-critical-link .gantt_link_arrow_bottom { border-top-color: #f5a524; }
/* Verrouill\xE9e en conflit avec une pr\xE9c\xE9dente (le report ne la bouge pas). */
.pg-host .gantt_task_line.pg-conflict { box-shadow: 0 0 0 2px #c9372c; }

/* Une sous-t\xE2che hors planning en retard marque la barre du lot. */
.pg-host .gantt_task_line.pg-late {
  outline: 2px solid #c9372c;
  outline-offset: 1px;
  background-image: repeating-linear-gradient(135deg, rgba(201, 55, 44, 0.35) 0 6px, transparent 6px 12px);
}
.pg-row-late .pg-name { color: #ae2e24; }

.pg-host .gantt_task_line.pg-done { opacity: 0.6; }
`;

  var gantt_default2 = `// Vue Gantt de projects (DECISIONS.md D-030), port\xE9e du Gantt de planner
// (client.js, gantt-adapter.js, module retir\xE9 par D-037) sur DHTMLX Gantt v10
// (\xE9dition libre, \`window.gantt\`, charg\xE9e par index.html). Contrat avec client.js :
//
//   window.ProjectsGantt.mount(container, {
//     lang,                         // 'fr' | 'en'
//     canEdit,                      // false pour un lecteur : ni glisser, ni lien, ni \xAB + \xBB
//     onUpdate(id, patch),          // sous-ensemble de { start, end, progress, dependencies }
//                                   //   (dates 'YYYY-MM-DD') -> Promise ; rejet = on annule
//     onMove(id, parentId, order),  // rattachement dans la grille -> Promise
//     onOpen(id),                   // ouvre le d\xE9tail de la carte
//     onCreate(parentId)            // nouvelle t\xE2che au planning sous parentId ('' = racine)
//   });
//     onVersions()                  // bouton \xAB Versions \xBB : figer / choisir une version \xE0 comparer
//   window.ProjectsGantt.render(board);   // board = r\xE9sultat de api_getBoard, \xE0 chaque changement
//   window.ProjectsGantt.setBaseline(v);  // v = api_getVersion (version + t\xE2ches fig\xE9es), null = fin de la comparaison
//   window.ProjectsGantt.setView(v);      // affiche la version v (lecture seule) au lieu du planning courant, null = retour
//                                         //   (opts.onStopView pr\xE9venu) ; avec setBaseline, compare deux versions quelconques
//   window.ProjectsGantt.side();          // panneau lat\xE9ral (\xE0 droite du Gantt) que client.js remplit : versions et historique
//   window.ProjectsGantt.showTask(id);    // fait d\xE9filer jusqu'\xE0 la t\xE2che et la s\xE9lectionne
//   window.ProjectsGantt.unmount();
//
// R\xE8gles (D-030) : seules les t\xE2ches \xAB Au planning \xBB sont montr\xE9es, en arbre.
// Un parent (une t\xE2che qui a des enfants au planning) est une ligne \xAB project \xBB
// en lecture seule : dates et avancement viennent de board.rollups, calcul\xE9s
// sur ses enfants au planning. Ses enfants hors planning n'apparaissent que
// comme compteur (\xAB 3 ouvertes \xB7 1 en retard \xBB), et un retard marque la barre.
//
// Dates : \`end\` est INCLUSIVE c\xF4t\xE9 donn\xE9es (une t\xE2che du 3 au 3 dure un jour,
// comme rollup() dans model/tree.ts) ; DHTMLX attend une fin exclusive, d'o\xF9
// le +1 jour \xE0 l'aller et le -1 jour au retour. Une t\xE2che sans dates reste
// dans la grille, sans barre (\xAB unscheduled \xBB de DHTMLX) : on la date depuis
// sa carte.
//
// La premi\xE8re partie (ProjectsGanttMap) est pure \u2014 ni DOM ni DHTMLX \u2014 pour
// \xEAtre test\xE9e hors navigateur (gantt-map.test.ts). Ce fichier est ins\xE9r\xE9 tel
// quel dans la page (loader "text" d'esbuild), il n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : board -> lignes et liens du Gantt, contr\xF4les de l'arbre.
  // ======================================================================

  // M\xEAme palette que planner (gantt-adapter.js), une couleur par lot racine.
  var COLOR_PRESETS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
  var DEFAULT_MAX_DEPTH = 6;
  var RANGE_PADDING_DAYS = 30;

  function isIsoDate(s) {
    return /^\\d{4}-\\d{2}-\\d{2}$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z'));
  }

  function addDaysIso(iso, n) {
    var t = Date.parse(iso + 'T00:00:00Z');
    if (isNaN(t)) return '';
    return new Date(t + n * 86400000).toISOString().slice(0, 10);
  }

  function clampProgress(n) {
    n = Math.round(Number(n) || 0);
    return Math.min(100, Math.max(0, n));
  }

  function isDoneState(state) {
    return String(state || '').trim().toLowerCase() === 'done';
  }

  /**
   * Arbre complet (toutes les t\xE2ches, au planning ou non), avec la m\xEAme
   * correction que buildTree (model/tree.ts) : un parent absent ou une boucle
   * renvoie la t\xE2che \xE0 la racine.
   */
  function fullTree(tasks) {
    var byId = {};
    (tasks || []).forEach(function (t) { if (t && t.id) byId[t.id] = t; });
    var parent = {};
    Object.keys(byId).forEach(function (id) {
      var t = byId[id];
      var p = t.parentId;
      if (!p || !byId[p]) { parent[id] = ''; return; }
      var seen = {};
      seen[id] = true;
      var cur = p;
      var loop = false;
      while (cur) {
        if (seen[cur]) { loop = true; break; }
        seen[cur] = true;
        var c = byId[cur];
        cur = c && c.parentId && byId[c.parentId] ? c.parentId : '';
      }
      parent[id] = loop ? '' : p;
    });
    var children = {};
    Object.keys(parent).forEach(function (id) {
      var p = parent[id];
      if (!p) return;
      (children[p] = children[p] || []).push(id);
    });
    return { byId: byId, parent: parent, children: children };
  }

  function depthIn(tree, id) {
    var d = 1;
    var p = tree.parent[id];
    while (p) { d++; p = tree.parent[p]; }
    return d;
  }

  function heightIn(tree, id) {
    var kids = tree.children[id] || [];
    var h = 0;
    kids.forEach(function (k) { h = Math.max(h, heightIn(tree, k)); });
    return 1 + h;
  }

  function isDescendant(tree, candidate, ancestor) {
    var p = tree.parent[candidate];
    while (p) {
      if (p === ancestor) return true;
      p = tree.parent[p];
    }
    return false;
  }

  /**
   * Peut-on rattacher \`id\` (et sa branche) sous \`newParentId\` ('' = racine) ?
   * M\xEAme r\xE8gle que canMove (model/tree.ts), que le serveur applique aussi.
   * Renvoie { ok: true } ou { ok: false, reason: 'self'|'descendant'|'depth'|'unknown' }.
   */
  function checkMove(board, id, newParentId) {
    var tree = fullTree(board && board.tasks);
    var max = (board && board.maxDepth) || DEFAULT_MAX_DEPTH;
    var target = newParentId ? String(newParentId) : '';
    if (!tree.byId[id]) return { ok: false, reason: 'unknown' };
    if (!target) return heightIn(tree, id) <= max ? { ok: true } : { ok: false, reason: 'depth' };
    if (!tree.byId[target]) return { ok: false, reason: 'unknown' };
    if (target === id) return { ok: false, reason: 'self' };
    if (isDescendant(tree, target, id)) return { ok: false, reason: 'descendant' };
    return depthIn(tree, target) + heightIn(tree, id) <= max ? { ok: true } : { ok: false, reason: 'depth' };
  }

  /**
   * Rang \xE0 envoyer \xE0 onMove pour une t\xE2che pos\xE9e entre deux fr\xE8res (leurs
   * \`order\`, null s'il n'y en a pas de ce c\xF4t\xE9).
   */
  function orderBetween(prev, next) {
    var hasPrev = prev !== null && prev !== undefined && !isNaN(Number(prev));
    var hasNext = next !== null && next !== undefined && !isNaN(Number(next));
    if (!hasPrev && !hasNext) return 0;
    if (!hasPrev) return Number(next) - 1;
    if (!hasNext) return Number(prev) + 1;
    prev = Number(prev);
    next = Number(next);
    return next > prev ? (prev + next) / 2 : prev + 1;
  }

  // D\xE9pendances \xE0 la MS Project (D-031, model/deps.ts) : un jeton par pr\xE9c\xE9dente,
  // \xAB T-1 \xBB (fin \u2192 d\xE9but), \xAB T-1:SS \xBB, \xAB T-1:FS+2 \xBB, \xAB T-1:FF-1 \xBB.
  var LINK_TYPES = ['FS', 'SS', 'FF', 'SF']; // index = type de lien DHTMLX ('0' fin \u2192 d\xE9but \u2026 '3' d\xE9but \u2192 fin)

  function parseDep(token) {
    var m = /^(.+?)(?::(FS|SS|FF|SF)([+-]\\d+)?)?$/.exec(String(token == null ? '' : token).trim());
    return m && m[1].trim() ? { id: m[1].trim(), type: m[2] || 'FS', lag: m[3] ? parseInt(m[3], 10) : 0 } : null;
  }

  function formatDep(d) {
    var lag = Math.round(Number(d.lag) || 0);
    if (d.type === 'FS' && !lag) return d.id;
    return d.id + ':' + d.type + (lag ? (lag > 0 ? '+' : '') + lag : '');
  }

  function depsOfTask(t) {
    var seen = {};
    return ((t && t.dependencies) || []).map(parseDep).filter(function (d) {
      if (!d || d.id === (t && t.id) || seen[d.id]) return false;
      seen[d.id] = true;
      return true;
    });
  }

  /**
   * D\xE9but au plus t\xF4t (num\xE9ro de jour) qu'imposent les liens \`deps\` \xE0 une t\xE2che
   * de \`len\` jours apr\xE8s son d\xE9but ; null sans pr\xE9c\xE9dente dat\xE9e. \`span(id)\`
   * donne { start, end } (ISO, fin incluse) de la pr\xE9c\xE9dente. M\xEAme r\xE8gle que
   * model/schedule.ts.
   */
  /**
   * Jours travaill\xE9s du projet (D-032), m\xEAme calcul que model/calendar.ts :
   * les jours travaill\xE9s sont num\xE9rot\xE9s \xE0 la suite, un jour ch\xF4m\xE9 prend le
   * num\xE9ro du suivant comme d\xE9but et du pr\xE9c\xE9dent comme fin. Sans liste, tous
   * les jours comptent (jours calendaires).
   */
  var WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
  function workCalendar(workingDays) {
    var days = WEEKDAYS.filter(function (d) { return (workingDays || WEEKDAYS).some(function (v) { return Number(v) === d; }); });
    if (!days.length) days = [1, 2, 3, 4, 5];
    var works = WEEKDAYS.map(function (d) { return days.indexOf(d) >= 0; }); // 0 = lundi
    var prefix = [0];
    works.forEach(function (w, r) { prefix.push(prefix[r] + (w ? 1 : 0)); });
    var perWeek = days.length;
    // Le jour 0 (1970-01-01) est un jeudi : le lundi pr\xE9c\xE9dent est le jour -3.
    var before = function (n) {
      var m = n + 3;
      var weeks = Math.floor(m / 7);
      return weeks * perWeek + prefix[m - weeks * 7];
    };
    return {
      days: days,
      startIdx: function (iso) { var n = dayNum(iso); return n === null ? null : before(n); },
      endIdx: function (iso) { var n = dayNum(iso); return n === null ? null : before(n + 1) - 1; },
      fromIdx: function (i) {
        var weeks = Math.floor(i / perWeek);
        var rem = i - weeks * perWeek;
        var r = 0;
        while (!(works[r] && prefix[r] === rem)) r++;
        return new Date((weeks * 7 + r - 3) * 86400000).toISOString().slice(0, 10);
      },
      isWorking: function (iso) {
        var n = dayNum(iso);
        return n === null || works[(((n + 3) % 7) + 7) % 7];
      }
    };
  }

  function earliestDay(deps, len, span, milestone, cal) {
    var best = null;
    deps.forEach(function (d) {
      var s = span(d.id);
      if (!s || !s.start || !s.end) return;
      var ps = cal.startIdx(s.start);
      var pe = cal.endIdx(s.end);
      // Un jalon (0 jour, comme dans MS Project) tombe le jour m\xEAme de la fin de sa pr\xE9c\xE9dente.
      var day = d.type === 'FS' ? pe + (milestone ? 0 : 1) + d.lag : d.type === 'SS' ? ps + d.lag : d.type === 'FF' ? pe + d.lag - len : ps - 1 + d.lag - len;
      if (best === null || day > best) best = day;
    });
    return best;
  }

  /** Vrai si \`from\` d\xE9pend d\xE9j\xE0, directement ou non, de \`to\` (le lien to \u2192 from ferait une boucle). */
  function dependsOn(byId, from, to) {
    var seen = {};
    var stack = [from];
    while (stack.length) {
      var cur = stack.pop();
      if (cur === to) return true;
      if (seen[cur]) continue;
      seen[cur] = true;
      depsOfTask(byId[cur]).forEach(function (d) { stack.push(d.id); });
    }
    return false;
  }

  /**
   * Un lien source \u2192 target dessin\xE9 dans le Gantt est-il acceptable ?
   * Renvoie '' si oui, sinon la raison ('type'|'self'|'hidden'|'duplicate'|'family'|'cycle').
   */
  function checkLink(board, source, target, type) {
    if (!LINK_TYPES[Number(type)]) return 'type';
    if (source === target) return 'self';
    var byId = {};
    (board && board.tasks || []).forEach(function (t) { byId[t.id] = t; });
    var s = byId[source];
    var t = byId[target];
    if (!s || !t || !s.inPlanning || !t.inPlanning) return 'hidden';
    if (depsOfTask(t).some(function (d) { return d.id === source; })) return 'duplicate';
    if (isAncestor(byId, source, target) || isAncestor(byId, target, source)) return 'family';
    if (dependsOn(byId, source, target)) return 'cycle';
    return '';
  }

  /** Vrai si \`anc\` est un anc\xEAtre de \`id\` (comme MS Project, on ne lie pas une t\xE2che \xE0 son r\xE9capitulatif). */
  function isAncestor(byId, anc, id) {
    var cur = byId[id] && byId[id].parentId;
    for (var i = 0; cur && i < 20; i++) {
      if (cur === anc) return true;
      cur = byId[cur] && byId[cur].parentId;
    }
    return false;
  }

  /**
   * Board -> { rows, links, range }. Chaque ligne :
   *   id, text, parent ('' = racine), kind ('parent'|'milestone'|'task'),
   *   start, endExclusive (ISO, vides si non planifi\xE9e), unscheduled, days,
   *   progress (0..100), color, depth, canAddChild, openOutside, lateOutside, done, locked, owners.
   * Les lignes sont dans l'ordre d'affichage (parcours en profondeur, fr\xE8res tri\xE9s par \`order\`).
   */
  function mapBoard(board) {
    var tasks = (board && board.tasks) || [];
    var rollups = (board && board.rollups) || {};
    var today = (board && isIsoDate(board.today)) ? board.today : new Date().toISOString().slice(0, 10);
    var max = (board && board.maxDepth) || DEFAULT_MAX_DEPTH;
    var cal = workCalendar(board && board.project && board.project.workingDays);
    var tree = fullTree(tasks);
    var index = {};
    tasks.forEach(function (t, i) { index[t.id] = i; });

    var shown = {};
    tasks.forEach(function (t) { if (t && t.id && t.inPlanning === true) shown[t.id] = true; });

    // Parent dans le Gantt : l'anc\xEAtre au planning le plus proche (normalement
    // le parent direct, puisque cocher une t\xE2che coche ses anc\xEAtres).
    var gParent = {};
    Object.keys(shown).forEach(function (id) {
      var p = tree.parent[id];
      while (p && !shown[p]) p = tree.parent[p];
      gParent[id] = p || '';
    });
    var gChildren = {};
    var gRoots = [];
    Object.keys(shown).forEach(function (id) {
      var p = gParent[id];
      if (p) (gChildren[p] = gChildren[p] || []).push(id);
      else gRoots.push(id);
    });
    var bySiblingOrder = function (a, b) {
      var oa = Number(tree.byId[a].order) || 0;
      var ob = Number(tree.byId[b].order) || 0;
      return oa !== ob ? oa - ob : index[a] - index[b];
    };

    var rows = [];
    var colorOfRoot = {};
    var nextColor = 0;
    var minDate = today;
    var maxDate = today;

    var visit = function (id, rootId) {
      var t = tree.byId[id];
      var kids = (gChildren[id] || []).slice().sort(bySiblingOrder);
      var isParent = kids.length > 0;
      var r = rollups[id] || null;
      var start = '';
      var end = '';
      var progress = 0;
      var done = isDoneState(t.state);
      if (isParent && r) {
        start = r.start || '';
        end = r.end || '';
        progress = clampProgress(r.progress);
      } else {
        start = t.start || '';
        end = t.end || '';
        progress = done ? 100 : clampProgress(t.progress);
      }
      if (!isIsoDate(start)) start = '';
      if (!isIsoDate(end)) end = '';
      if (start && !end) end = start;
      if (end && !start) start = end;
      if (start && end < start) end = start;

      var milestone = !isParent && t.milestone === true;
      if (milestone && start) start = end; // un jalon tombe sur son \xE9ch\xE9ance
      var kind = isParent ? 'parent' : (milestone ? 'milestone' : 'task');
      var unscheduled = !start;

      if (!colorOfRoot[rootId]) {
        colorOfRoot[rootId] = COLOR_PRESETS[nextColor % COLOR_PRESETS.length];
        nextColor++;
      }
      if (start && start < minDate) minDate = start;
      if (end && end > maxDate) maxDate = end;

      var depth = depthIn(tree, id);
      rows.push({
        id: id,
        text: String(t.title || ''),
        parent: gParent[id],
        kind: kind,
        start: start,
        endExclusive: unscheduled ? '' : (milestone ? start : addDaysIso(end, 1)),
        unscheduled: unscheduled,
        days: unscheduled || milestone ? 0 : Math.max(1, cal.endIdx(end) - cal.startIdx(start) + 1),
        progress: progress,
        color: colorOfRoot[rootId],
        depth: depth,
        canAddChild: depth < max,
        openOutside: r ? Number(r.openOutside) || 0 : 0,
        lateOutside: r ? Number(r.lateOutside) || 0 : 0,
        done: done,
        locked: !isParent && t.locked === true,
        series: isParent && !!t.series,
        owners: (t.owners || []).map(function (o) { return o && (o.name || o.email) || ''; }).filter(Boolean)
      });
      kids.forEach(function (k) { visit(k, rootId); });
    };
    gRoots.sort(bySiblingOrder).forEach(function (id) { visit(id, id); });

    // Verrouill\xE9e mais commen\xE7ant plus t\xF4t que ses liens ne le permettent : le
    // recalage automatique ne la bouge pas, c'est \xE0 r\xE9gler \xE0 la main (comme planner).
    var spanOf = {};
    rows.forEach(function (r) {
      spanOf[r.id] = r.unscheduled ? null : { start: r.start, end: r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1) };
    });
    rows.forEach(function (r) {
      r.conflict = false;
      if (!r.locked || r.unscheduled) return;
      var span = spanOf[r.id];
      var len = Math.max(0, cal.endIdx(span.end) - cal.startIdx(span.start));
      var e = earliestDay(depsOfTask(tree.byId[r.id]), len, function (id) { return spanOf[id]; }, r.kind === 'milestone', cal);
      if (e !== null && e > cal.startIdx(r.start)) r.conflict = true;
    });

    var links = [];
    rows.forEach(function (row) {
      depsOfTask(tree.byId[row.id]).forEach(function (d) {
        if (!shown[d.id]) return; // d\xE9pendance vers une t\xE2che non montr\xE9e : ignor\xE9e
        var link = { id: d.id + '__' + row.id, source: d.id, target: row.id, type: String(LINK_TYPES.indexOf(d.type)) };
        if (d.lag) link.lag = d.lag;
        links.push(link);
      });
    });

    return {
      rows: rows,
      links: links,
      range: { start: addDaysIso(minDate, -RANGE_PADDING_DAYS), end: addDaysIso(maxDate, RANGE_PADDING_DAYS) },
      today: today,
      workingDays: cal.days
    };
  }

  function dayNum(iso) {
    var t = Date.parse(String(iso || '') + 'T00:00:00Z');
    return isNaN(t) ? null : Math.round(t / 86400000);
  }

  /** \xC9cart en jours calendaires de \`before\` \xE0 \`after\` ; 0 si l'une des dates manque. */
  function shiftDays(before, after) {
    var a = dayNum(before);
    var b = dayNum(after);
    return a === null || b === null ? 0 : b - a;
  }

  /**
   * Lignes du Gantt (mapBoard) compar\xE9es aux t\xE2ches d'une version fig\xE9e
   * (D-027, comme planner) : \xE9cart de d\xE9but / fin par t\xE2che (jours
   * calendaires, positif = plus tard), t\xE2ches ajout\xE9es depuis la version,
   * t\xE2ches de la version qui ne sont plus au planning, d\xE9rive de la fin.
   */
  function computeDrift(rows, baseline) {
    var base = {};
    (baseline || []).forEach(function (b) { base[b.id] = b; });
    var byTask = {};
    var slipped = 0;
    var advanced = 0;
    var added = 0;
    var currentEnd = '';
    var seen = {};
    rows.forEach(function (r) {
      seen[r.id] = true;
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      if (end && end > currentEnd) currentEnd = end;
      var b = base[r.id];
      if (!b) {
        added++;
        byTask[r.id] = { baseStart: '', baseEnd: '', startShift: 0, endShift: 0, status: 'added' };
        return;
      }
      var startShift = r.unscheduled ? 0 : shiftDays(b.start, r.start);
      var endShift = shiftDays(b.end, end);
      if (endShift > 0) slipped++;
      if (endShift < 0) advanced++;
      byTask[r.id] = {
        baseStart: b.start, baseEnd: b.end, startShift: startShift, endShift: endShift,
        status: startShift || endShift ? 'moved' : 'same',
        // Rattach\xE9e ailleurs dans l'arbre (\u21C5 : pr\xE9sente des deux c\xF4t\xE9s, pas \xE0 la m\xEAme place).
        reparented: (b.parentId || '') !== (r.parent || '')
      };
    });
    var removed = (baseline || []).filter(function (b) { return !seen[b.id]; });
    var baselineEnd = (baseline || []).reduce(function (m, b) { return b.end && b.end > m ? b.end : m; }, '');
    return {
      byTask: byTask,
      removed: removed,
      summary: { baselineEnd: baselineEnd, currentEnd: currentEnd, endShift: shiftDays(baselineEnd, currentEnd), slipped: slipped, advanced: advanced, added: added, removed: removed.length }
    };
  }

  /**
   * Board \xE0 afficher pour une version fig\xE9e (api_getVersion) : ses t\xE2ches, au
   * planning, avec les dates fig\xE9es. Un parent garde ses dates fig\xE9es (d\xE9j\xE0
   * cumul\xE9es au figeage) en guise de rollups. Calendrier, tags et profondeur
   * viennent du board courant. Une version fig\xE9e avant le mod\xE8le v9 n'a ni
   * liens ni ordre : les t\xE2ches y gardent l'ordre de l'onglet.
   */
  function versionBoard(detail, board) {
    var list = (detail && detail.tasks) || [];
    var rollups = {};
    var tasks = list.map(function (b, i) {
      rollups[b.id] = { start: b.start || '', end: b.end || '', progress: b.progress || 0, openOutside: 0, lateOutside: 0 };
      return {
        id: b.id,
        parentId: b.parentId || '',
        title: b.title,
        start: b.start || '',
        end: b.end || '',
        progress: b.progress || 0,
        milestone: !!b.milestone,
        inPlanning: true,
        order: b.order === null || b.order === undefined ? i : b.order,
        dependencies: b.dependencies || [],
        owners: []
      };
    });
    return {
      tasks: tasks,
      rollups: rollups,
      today: board && board.today,
      maxDepth: board && board.maxDepth,
      project: board && board.project,
      tags: (board && board.tags) || []
    };
  }

  /**
   * Le planning courant vu comme une version (t\xE2ches fig\xE9es) : pour le
   * comparer \xE0 une version, dans un sens ou dans l'autre. M\xEAmes dates que
   * le Gantt (mapBoard), parent = parent dans le Gantt.
   */
  function baselineFromBoard(board) {
    return mapBoard(board).rows.map(function (r) {
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      return { id: r.id, title: r.text, parentId: r.parent || '', start: r.start, end: end, progress: r.progress, milestone: r.kind === 'milestone' };
    });
  }

  /**
   * Liste des diff\xE9rences de la section \xAB Comparer \xBB : \`changed\`
   * (\u2260, dates diff\xE9rentes), \`base\` (<, seulement dans la Base), \`target\` (>,
   * seulement dans la Cible), \`same\` (identique, list\xE9e seulement avec
   * \`all\`), et \`reparented\` (\u21C5) en plus. Dans l'ordre du Gantt de la Cible,
   * les t\xE2ches retir\xE9es \xE0 la fin.
   */
  function compareEntries(rows, baseline, all) {
    var drift = computeDrift(rows, baseline);
    var out = [];
    rows.forEach(function (r) {
      var d = drift.byTask[r.id];
      var end = r.unscheduled ? '' : (r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1));
      var kind = d.status === 'added' ? 'target' : d.status === 'moved' ? 'changed' : 'same';
      if (kind === 'same' && !d.reparented && !all) return;
      out.push({
        id: r.id, title: r.text, kind: kind, reparented: !!d.reparented,
        baseStart: d.baseStart, baseEnd: d.baseEnd, start: r.start, end: end, endShift: d.endShift
      });
    });
    drift.removed.forEach(function (b) {
      out.push({ id: b.id, title: b.title, kind: 'base', reparented: false, baseStart: b.start, baseEnd: b.end, start: '', end: '', endShift: 0 });
    });
    return { entries: out, summary: drift.summary };
  }

  /**
   * Onglet \xAB Glissements \xBB de la section \xAB Comparer \xBB : les t\xE2ches (pas les
   * lots) qui finissent plus tard que dans la Base, l'\xE9cart de fin d\xE9coup\xE9 en
   * part subie (pouss\xE9e par une pr\xE9c\xE9dente) et part propre. Subi = le d\xE9but a
   * gliss\xE9, au plus d'autant que la plus en retard de ses pr\xE9c\xE9dentes (sa fin
   * pour un lien fin \u2192 d\xE9but ou fin \u2192 fin, son d\xE9but pour les deux autres), et
   * jamais plus que l'\xE9cart de fin ; le reste est propre. Calcul\xE9 sur les
   * dates seules, sans l'Activit\xE9 : vaut aussi pour l'historique ancien.
   * Tri\xE9es par part propre, puis par \xE9cart total.
   */
  function slipEntries(mapped, baseline) {
    var rows = (mapped && mapped.rows) || [];
    var drift = computeDrift(rows, baseline);
    var preds = {};
    ((mapped && mapped.links) || []).forEach(function (l) {
      (preds[l.target] = preds[l.target] || []).push(l);
    });
    var out = [];
    rows.forEach(function (r) {
      var d = drift.byTask[r.id];
      if (r.kind === 'parent' || !d || d.status === 'added' || d.endShift <= 0) return;
      var pushed = 0;
      var by = '';
      (preds[r.id] || []).forEach(function (l) {
        var p = drift.byTask[l.source];
        if (!p || p.status === 'added') return;
        var type = LINK_TYPES[Number(l.type)] || 'FS';
        var shift = type === 'FS' || type === 'FF' ? p.endShift : p.startShift;
        if (shift > pushed) { pushed = shift; by = l.source; }
      });
      var inherited = Math.max(0, Math.min(d.startShift, pushed, d.endShift));
      var end = r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1);
      out.push({
        id: r.id, title: r.text, baseEnd: d.baseEnd, end: end, done: !!r.done, owners: r.owners || [],
        endShift: d.endShift, inherited: inherited, own: d.endShift - inherited, pushedBy: inherited ? by : ''
      });
    });
    out.sort(function (a, b) { return b.own - a.own || b.endShift - a.endShift; });
    var own = out.reduce(function (s, e) { return s + e.own; }, 0);
    return { entries: out, summary: { endShift: drift.summary.endShift, slipped: out.length, own: own, inherited: out.reduce(function (s, e) { return s + e.inherited; }, 0) } };
  }

  /**
   * Chemin critique (m\xE9thode du chemin critique, repris de planner,
   * scheduling.computeCriticalPath). Comme dans planner, chaque t\xE2che sans
   * pr\xE9c\xE9dente part de son d\xE9but r\xE9el, et chaque suivante est recal\xE9e au
   * lendemain de la fin de ses pr\xE9c\xE9dentes : un \xE9cart laiss\xE9 \xE0 la main entre
   * deux t\xE2ches li\xE9es (un week-end, par exemple) ne donne donc pas de marge.
   * Une t\xE2che est critique si sa marge (d\xE9but au plus tard \u2212 d\xE9but au plus
   * t\xF4t) est nulle : un jour de retard repousse la fin du projet.
   *
   * Le calcul porte sur les feuilles (un parent n'a pas de dur\xE9e propre) :
   * un lien qui part d'un parent part de chacune de ses feuilles, un lien qui
   * arrive sur un parent arrive sur chacune. Un parent est critique s'il
   * contient une feuille critique. Un lien est critique s'il relie deux
   * feuilles critiques sans jeu. Dates inclusives, jours calendaires, comme
   * le report automatique.
   *
   * mapped : sortie de mapBoard. Renvoie { tasks: {id: true}, links: {id: true},
   * projectEnd } (fin au plus t\xF4t, \xE9carts laiss\xE9s \xE0 la main retir\xE9s).
   */
  function computeCriticalPath(mapped) {
    var cal = workCalendar(mapped && mapped.workingDays);
    var rows = (mapped && mapped.rows) || [];
    var links = (mapped && mapped.links) || [];
    var byId = {};
    var kids = {};
    rows.forEach(function (r) {
      byId[r.id] = r;
      if (r.parent) (kids[r.parent] = kids[r.parent] || []).push(r.id);
    });
    var leavesOf = function (id) {
      var out = [];
      var stack = [id];
      var seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (seen[cur]) continue;
        seen[cur] = true;
        var k = kids[cur];
        if (k && k.length) Array.prototype.push.apply(stack, k);
        else if (byId[cur] && !byId[cur].unscheduled) out.push(cur);
      }
      return out;
    };

    var leaves = rows.filter(function (r) { return !(kids[r.id] && kids[r.id].length) && !r.unscheduled; });
    if (!leaves.length) return { tasks: {}, links: {}, projectEnd: '' };

    // Ar\xEAtes entre feuilles, liens vers / depuis un parent d\xE9pli\xE9s ; chacune
    // garde le type et le d\xE9calage de son lien (D-031).
    var preds = {}; // feuille -> [ar\xEAte]
    var succs = {};
    var edgesOf = {}; // id du lien -> [ar\xEAte]
    links.forEach(function (l) {
      if (!byId[l.source] || !byId[l.target]) return;
      var targets = leavesOf(l.target);
      var type = LINK_TYPES[Number(l.type)] || 'FS';
      edgesOf[l.id] = [];
      leavesOf(l.source).forEach(function (a) {
        targets.forEach(function (b) {
          if (a === b) return;
          var edge = { a: a, b: b, type: type, lag: Number(l.lag) || 0 };
          edgesOf[l.id].push(edge);
          (preds[b] = preds[b] || []).push(edge);
          (succs[a] = succs[a] || []).push(edge);
        });
      });
    });

    // Dur\xE9e en jours travaill\xE9s (fin incluse ; un jalon compte un jour, comme dans le report).
    var dur = {};
    leaves.forEach(function (r) {
      dur[r.id] = r.kind === 'milestone' ? 1 : Math.max(1, cal.endIdx(addDaysIso(r.endExclusive, -1)) - cal.startIdx(r.start) + 1);
    });

    // Un jalon cible d'un lien fin \u2192 d\xE9but tombe le jour de la fin de sa pr\xE9c\xE9dente, pas le lendemain.
    var gap = function (e) { return e.type === 'FS' && byId[e.b].kind === 'milestone' ? -1 : 0; };

    // D\xE9but au plus t\xF4t qu'une ar\xEAte impose \xE0 sa cible (fins exclusives).
    var bound = function (e) {
      return e.type === 'FS' ? ef[e.a] + e.lag + gap(e) : e.type === 'SS' ? es[e.a] + e.lag
        : e.type === 'FF' ? ef[e.a] + e.lag - dur[e.b] : es[e.a] + e.lag - dur[e.b];
    };

    // Dates au plus t\xF4t (fin exclusive), en descendant les liens.
    var es = {};
    var ef = {};
    var onStack = {};
    var early = function (id) {
      if (ef[id] !== undefined) return ef[id];
      if (onStack[id]) return cal.startIdx(byId[id].start) + dur[id]; // boucle (ne devrait pas arriver) : coup\xE9e
      onStack[id] = true;
      var p = preds[id] || [];
      p.forEach(function (e) { early(e.a); });
      es[id] = p.length ? p.reduce(function (m, e) { return Math.max(m, bound(e)); }, -Infinity) : cal.startIdx(byId[id].start);
      ef[id] = es[id] + dur[id];
      delete onStack[id];
      return ef[id];
    };
    leaves.forEach(function (r) { early(r.id); });
    var endNum = leaves.reduce(function (m, r) { return Math.max(m, ef[r.id]); }, -Infinity);

    // Dates au plus tard, en remontant depuis la fin du projet.
    var ls = {};
    var late = function (id) {
      if (ls[id] !== undefined) return ls[id];
      if (onStack[id]) return endNum - dur[id];
      onStack[id] = true;
      // Fin au plus tard que chaque suivante laisse \xE0 cette t\xE2che.
      var lf = (succs[id] || []).reduce(function (m, e) {
        var lsb = late(e.b);
        var limit = e.type === 'FS' ? lsb - e.lag - gap(e) : e.type === 'SS' ? lsb - e.lag + dur[id]
          : e.type === 'FF' ? lsb + dur[e.b] - e.lag : lsb + dur[e.b] - e.lag + dur[id];
        return Math.min(m, limit);
      }, endNum);
      ls[id] = lf - dur[id];
      delete onStack[id];
      return ls[id];
    };

    var critical = {};
    var tasks = {};
    leaves.forEach(function (r) {
      if (late(r.id) > es[r.id]) return;
      critical[r.id] = true;
      for (var p = r.id; p && byId[p]; p = byId[p].parent) tasks[p] = true;
    });

    var critLinks = {};
    Object.keys(edgesOf).forEach(function (lid) {
      if (edgesOf[lid].some(function (e) { return critical[e.a] && critical[e.b] && bound(e) === es[e.b]; })) critLinks[lid] = true;
    });
    return { tasks: tasks, links: critLinks, projectEnd: cal.fromIdx(endNum - 1) };
  }

  /**
   * Vue par niveaux (reprise de planner) : quelles lignes replier pour ne
   * montrer que \`level\` niveaux du Gantt (0 = tout d\xE9plier). Un parent est
   * repli\xE9 s'il est au niveau \`level\` ou plus bas ; ses barres r\xE9sument
   * alors toute sa descendance. Renvoie { collapsed: {id: true}, maxLevel }.
   */
  function levelView(rows, level) {
    var depth = {};
    var hasKids = {};
    (rows || []).forEach(function (r) {
      depth[r.id] = r.parent && depth[r.parent] ? depth[r.parent] + 1 : 1; // lignes dans l'ordre d'affichage : le parent d'abord
      if (r.parent) hasKids[r.parent] = true;
    });
    var maxLevel = 0;
    var collapsed = {};
    Object.keys(depth).forEach(function (id) {
      if (depth[id] > maxLevel) maxLevel = depth[id];
      if (level > 0 && hasKids[id] && depth[id] >= level) collapsed[id] = true;
    });
    return { collapsed: collapsed, maxLevel: maxLevel };
  }

  var STRINGS = {
    fr: {
      colTask: 'T\xE2che',
      colOwner: 'Responsable',
      colStart: 'D\xE9but',
      colDays: 'Jours',
      addChild: 'Ajouter une sous-t\xE2che au planning',
      addRoot: 'Nouvelle t\xE2che au planning',
      maxDepth: '{n} niveaux au plus',
      today: "Aujourd'hui",
      todayTitle: "Aller \xE0 aujourd'hui",
      todayPrefix: "Aujourd'hui : ",
      zoomIn: 'Zoom avant',
      zoomOut: 'Zoom arri\xE8re',
      zoom_day: 'Jour', zoom_week: 'Semaine', zoom_month: 'Mois', zoom_quarter: 'Trimestre', zoom_year: 'Ann\xE9e',
      weekFormat: 'Sem. %W',
      quarterFormat: 'T{q} {yyyy}',
      openOne: '{n} ouverte',
      openMany: '{n} ouvertes',
      late: '{n} en retard',
      counterTitle: 'Sous-t\xE2ches hors planning, non termin\xE9es',
      lateTitle: 'Une sous-t\xE2che hors planning est en retard',
      rolledUp: 'Dates et avancement calcul\xE9s depuis les sous-t\xE2ches au planning',
      unscheduled: 'Sans dates : ouvre la carte pour la planifier',
      locked: 'Verrouill\xE9e : d\xE9coche \xAB Verrouill\xE9e dans le Gantt \xBB dans la carte pour la d\xE9placer',
      lockConflict: 'Conflit : verrouill\xE9e, elle commence avant la fin d\\'une t\xE2che dont elle d\xE9pend. D\xE9cale-la ou d\xE9verrouille-la.',
      versions: 'Versions',
      versionsTitle: 'Figer le planning, afficher une version fig\xE9e ou comparer deux versions',
      viewSummary: 'Version \xAB {name} \xBB, fig\xE9e le {date} : lecture seule',
      viewStop: 'Revenir au planning actuel',
      viewGone: 'Cette t\xE2che n\\'existe plus dans le planning actuel.',
      critical: 'Chemin critique',
      gridTitle: 'Afficher ou masquer les colonnes de gauche (T\xE2che, Jours, Responsable, D\xE9but\u2026) pour donner toute la largeur au planning',
      levels: 'Niveaux',
      levelsTitle: 'Choisir le nombre de niveaux affich\xE9s : une vue simplifi\xE9e, par exemple pour un export vers des slides',
      levelsLabel: 'Niveaux affich\xE9s',
      levelsAll: 'Tous',
      levelsAllTitle: 'Tous les niveaux',
      levelOne: '1 niveau',
      levelMany: '{n} niveaux',
      levelsHint: "Les t\xE2ches plus profondes sont repli\xE9es dans leur parent, dont la barre r\xE9sume toute la branche. L'export reprend ce qui est affich\xE9.",
      export: 'Exporter',
      exportTitle: 'Exporter le planning en image PNG ou en PDF',
      exportFrom: 'Du',
      exportTo: 'Au',
      exportFormat: 'Format',
      exportPng: 'Image PNG',
      exportPdf: 'Document PDF',
      exportGo: 'Exporter',
      exportCancel: 'Annuler',
      exportHint: "Toute la plage de dates, en pleine largeur, quels que soient le zoom et le d\xE9filement. Ce qui est repli\xE9, compar\xE9 ou mis en \xE9vidence \xE0 l'\xE9cran l'est aussi dans l'export.",
      exportBadRange: 'Plage de dates invalide.',
      exportRunning: 'Export en cours\u2026',
      exportDone: 'Planning export\xE9.',
      exportFailed: "\xC9chec de l'export : ",
      share: 'Partager',
      shareTitle: 'Copier un lien qui rouvre ce Gantt avec la recherche, les filtres et les r\xE9glages actuels',
      shareLink: 'Lien de cette vue',
      shareEmbed: 'Pour int\xE9grer dans un site (lecture seule, sans en-t\xEAte)',
      shareHint: "Le lien reprend la recherche, la recherche avanc\xE9e, le zoom, les niveaux, la couleur, le chemin critique et la grille. Il ne donne aucun droit : le destinataire doit d\xE9j\xE0 avoir acc\xE8s au projet.",
      shareCopy: 'Copier le lien',
      shareClose: 'Fermer',
      shareCopied: 'Lien copi\xE9.',
      shareCopyFailed: 'Copie impossible : s\xE9lectionnez le lien et copiez-le (Ctrl+C).',
      exportNoLib: "Export impossible : la biblioth\xE8que {lib} n'a pas pu se charger (r\xE9seau ou bloqueur ?).",
      criticalTitle: 'Afficher ou masquer le chemin critique : les t\xE2ches dont le moindre retard repousse la fin du projet',
      colDrift: '\xC9cart',
      driftDays: '{n} j',
      driftNew: 'nouv.',
      driftNewTitle: 'T\xE2che absente de la Base',
      driftShiftTitle: 'Base : {start} \u2192 {end}',
      driftCurrent: 'planning actuel',
      driftSummary: 'Base \xAB {name} \xBB (bleu) \u2192 Cible \xAB {target} \xBB (rouge) : fin du projet {shift} ({from} \u2192 {to}) \xB7 {slipped} t\xE2che(s) qui finissent plus tard \xB7 {added} ajout\xE9e(s) \xB7 {removed} retir\xE9e(s)',
      driftRemovedTitle: 'Dans la Base seulement : {list}',
      driftStop: 'Arr\xEAter la comparaison',
      empty: 'Aucune t\xE2che au planning.',
      emptyHint: 'Coche \xAB Au planning \xBB sur une carte du Kanban, ou cr\xE9e une t\xE2che ici.',
      create: '+ Nouvelle t\xE2che',
      saveFailed: "Modification non enregistr\xE9e, l'affichage est revenu en arri\xE8re.",
      moveSelf: 'Une t\xE2che ne peut pas \xEAtre son propre parent.',
      moveDescendant: "Impossible de d\xE9placer une t\xE2che sous l'une de ses sous-t\xE2ches.",
      moveDepth: '{n} niveaux au plus : ce d\xE9placement en ferait un de trop.',
      linkType: 'Type de lien inconnu.',
      linkCycle: 'Ce lien cr\xE9erait une boucle de d\xE9pendances.',
      linkFamily: 'Une t\xE2che ne se lie pas \xE0 sa t\xE2che parente ni \xE0 ses sous-t\xE2ches.',
      linkTitle: '{from} \u2192 {to}',
      linkTypeLabel: 'Type de lien',
      linkFS: 'Fin \u2192 d\xE9but (FD)',
      linkSS: 'D\xE9but \u2192 d\xE9but (DD)',
      linkFF: 'Fin \u2192 fin (FF)',
      linkSF: 'D\xE9but \u2192 fin (DF)',
      linkLag: 'D\xE9calage (jours)',
      linkLagHint: 'Positif = attente, n\xE9gatif = chevauchement. La t\xE2che suivante d\xE9marre au plus t\xF4t.',
      linkDelete: 'Supprimer le lien',
      linkCancel: 'Annuler',
      linkSave: 'Enregistrer',
      noLibrary: "La biblioth\xE8que Gantt n'a pas pu \xEAtre charg\xE9e (r\xE9seau ou bloqueur ?).",
      colorBy: 'Couleur',
      colorByTitle: 'Colorer les barres selon un crit\xE8re (retenu dans ce navigateur)',
      'colorMode.lot': 'Par lot',
      'colorMode.tag': 'Par tag',
      'colorMode.owner': 'Par responsable',
      'colorMode.state': 'Par statut',
      'colorMode.priority': 'Par criticit\xE9',
      colorNone: 'Aucun',
      colorParents: 'T\xE2ches parentes',
      'state.Not started': '\xC0 faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqu\xE9', 'state.Done': 'Termin\xE9'
    },
    en: {
      colTask: 'Task',
      colOwner: 'Owner',
      colStart: 'Start',
      colDays: 'Days',
      addChild: 'Add a planned sub-task',
      addRoot: 'New planned task',
      maxDepth: '{n} levels at most',
      today: 'Today',
      todayTitle: 'Jump to today',
      todayPrefix: 'Today: ',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoom_day: 'Day', zoom_week: 'Week', zoom_month: 'Month', zoom_quarter: 'Quarter', zoom_year: 'Year',
      weekFormat: 'Week #%W',
      quarterFormat: 'Q{q} {yyyy}',
      openOne: '{n} open',
      openMany: '{n} open',
      late: '{n} late',
      counterTitle: 'Sub-tasks outside the planning, not done',
      lateTitle: 'A sub-task outside the planning is late',
      rolledUp: 'Dates and progress computed from the planned sub-tasks',
      unscheduled: 'No dates yet: open the card to schedule it',
      locked: 'Locked: untick "Locked in the Gantt" on the card to move it',
      lockConflict: 'Conflict: locked, it starts before a task it depends on ends. Move it or unlock it.',
      versions: 'Versions',
      versionsTitle: 'Freeze the planning, show a frozen version or compare two versions',
      viewSummary: 'Version "{name}", frozen on {date}: read-only',
      viewStop: 'Back to the current planning',
      viewGone: 'This task no longer exists in the current planning.',
      critical: 'Critical path',
      gridTitle: 'Show or hide the left-hand columns (Task, Days, Owner, Start\u2026) to give the whole width to the chart',
      levels: 'Levels',
      levelsTitle: 'Choose how many levels are shown: a simplified view, for instance to export into slides',
      levelsLabel: 'Levels shown',
      levelsAll: 'All',
      levelsAllTitle: 'All levels',
      levelOne: '1 level',
      levelMany: '{n} levels',
      levelsHint: 'Deeper tasks are collapsed into their parent, whose bar sums up the whole branch. The export captures what is shown.',
      export: 'Export',
      exportTitle: 'Export the planning as a PNG image or a PDF',
      exportFrom: 'From',
      exportTo: 'To',
      exportFormat: 'Format',
      exportPng: 'PNG image',
      exportPdf: 'PDF document',
      exportGo: 'Export',
      exportCancel: 'Cancel',
      exportHint: 'The whole date range at full width, whatever the zoom and scroll position. What is collapsed, compared or highlighted on screen is exported the same way.',
      exportBadRange: 'Invalid date range.',
      exportRunning: 'Exporting\u2026',
      exportDone: 'Planning exported.',
      share: 'Share',
      shareTitle: 'Copy a link that reopens this Gantt with the current search, filters and settings',
      shareLink: 'Link to this view',
      shareEmbed: 'For embedding in a site (read-only, no header)',
      shareHint: 'The link carries the search, the advanced search, the zoom, the levels, the colour, the critical path and the grid. It grants no rights: the recipient must already have access to the project.',
      shareCopy: 'Copy link',
      shareClose: 'Close',
      shareCopied: 'Link copied.',
      shareCopyFailed: 'Could not copy: select the link and copy it (Ctrl+C).',
      exportFailed: 'Export failed: ',
      exportNoLib: 'Cannot export: the {lib} library failed to load (network issue or blocker?).',
      criticalTitle: 'Show or hide the critical path: the tasks whose slightest delay pushes back the project end',
      colDrift: 'Drift',
      driftDays: '{n} d',
      driftNew: 'new',
      driftNewTitle: 'Task not in the Base',
      driftShiftTitle: 'Base: {start} \u2192 {end}',
      driftCurrent: 'current planning',
      driftSummary: 'Base "{name}" (blue) \u2192 Target "{target}" (red): project end {shift} ({from} \u2192 {to}) \xB7 {slipped} task(s) finishing later \xB7 {added} added \xB7 {removed} removed',
      driftRemovedTitle: 'Only in the Base: {list}',
      driftStop: 'Stop comparing',
      empty: 'No task in the planning.',
      emptyHint: 'Tick "In planning" on a Kanban card, or create a task here.',
      create: '+ New task',
      saveFailed: 'Change not saved, the chart was reverted.',
      moveSelf: 'A task cannot be its own parent.',
      moveDescendant: 'Cannot move a task under one of its own sub-tasks.',
      moveDepth: '{n} levels at most: this move would add one too many.',
      linkType: 'Unknown link type.',
      linkCycle: 'This link would create a dependency loop.',
      linkFamily: 'A task cannot be linked to its own parent or subtasks.',
      linkTitle: '{from} \u2192 {to}',
      linkTypeLabel: 'Link type',
      linkFS: 'Finish \u2192 start (FS)',
      linkSS: 'Start \u2192 start (SS)',
      linkFF: 'Finish \u2192 finish (FF)',
      linkSF: 'Start \u2192 finish (SF)',
      linkLag: 'Lag (days)',
      linkLagHint: 'Positive = wait, negative = overlap. The next task starts as soon as possible.',
      linkDelete: 'Delete link',
      linkCancel: 'Cancel',
      linkSave: 'Save',
      noLibrary: 'The Gantt library failed to load (network issue or blocker?).',
      colorBy: 'Colour',
      colorByTitle: 'Colour the bars by a criterion (remembered in this browser)',
      'colorMode.lot': 'By group',
      'colorMode.tag': 'By tag',
      'colorMode.owner': 'By owner',
      'colorMode.state': 'By status',
      'colorMode.priority': 'By criticality',
      colorNone: 'None',
      colorParents: 'Parent tasks',
      'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done'
    }
  };

  function translate(lang, key, vars) {
    var dict = STRINGS[lang] || STRINGS.fr;
    var s = dict[key] !== undefined ? dict[key] : (STRINGS.fr[key] !== undefined ? STRINGS.fr[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  /** \xAB 3 ouvertes \xB7 1 en retard \xBB ; '' quand rien n'est ouvert hors planning. */
  function counterText(lang, openOutside, lateOutside) {
    if (!openOutside) return '';
    var s = translate(lang, openOutside === 1 ? 'openOne' : 'openMany', { n: openOutside });
    if (lateOutside > 0) s += ' \xB7 ' + translate(lang, 'late', { n: lateOutside });
    return s;
  }

  // ----------------------------------------------------------------------
  // Couleur des barres selon un crit\xE8re (comme les styles de barre de MS
  // Project) : lot (par d\xE9faut, palette par lot racine), tag, responsable,
  // statut ou criticit\xE9 (priorit\xE9 P0 \xE0 P3). Hors mode \xAB lot \xBB, les t\xE2ches
  // parentes passent en gris fonc\xE9 pour laisser parler les t\xE2ches feuilles.
  // ----------------------------------------------------------------------
  var COLOR_MODES = ['lot', 'tag', 'owner', 'state', 'priority'];
  var PARENT_COLOR = '#44546f';
  var NONE_COLOR = '#a5adba';
  var STATE_COLORS = { 'Not started': '#8590a2', 'In progress': '#2a78d6', 'Waiting': '#eda100', 'Blocked': '#e34948', 'Done': '#1baf7a' };
  var PRIORITY_COLORS = { P0: '#e34948', P1: '#eb6834', P2: '#2a78d6', P3: '#8590a2' };

  function hexColor(c) {
    var v = String(c || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : '';
  }

  /**
   * Couleur de chaque ligne (mapBoard) pour un crit\xE8re, et la l\xE9gende des
   * valeurs pr\xE9sentes. Une t\xE2che \xE0 plusieurs tags ou responsables prend le
   * premier.
   */
  function colorRows(rows, board, mode, lang) {
    var colors = {};
    if (COLOR_MODES.indexOf(mode) < 0 || mode === 'lot') {
      rows.forEach(function (r) { colors[r.id] = r.color; });
      return { colors: colors, legend: [] };
    }
    var byId = {};
    (board.tasks || []).forEach(function (task) { byId[task.id] = task; });
    var tagList = board.tags || [];
    // Une t\xE2che porte les noms de ses tags (casse libre), pas leurs ID.
    var tagByKey = {};
    tagList.forEach(function (tag, i) {
      tagByKey[String(tag.name || '').toLowerCase()] = { key: String(tag.name || '').toLowerCase(), name: tag.name, color: hexColor(tag.color) || COLOR_PRESETS[i % COLOR_PRESETS.length], rank: i };
    });
    var extraTags = 0;
    var tagOf = function (name) {
      var key = String(name || '').trim().toLowerCase();
      if (!key) return null;
      // Tag saisi sur la t\xE2che mais absent de l'onglet Tags : couleur de la palette, \xE0 la suite.
      if (!tagByKey[key]) tagByKey[key] = { key: key, name: String(name).trim(), color: COLOR_PRESETS[(tagList.length + extraTags++) % COLOR_PRESETS.length], rank: tagList.length + extraTags };
      return tagByKey[key];
    };
    var ownerColor = {};
    var nextOwner = 0;
    var used = {};
    var order = [];
    var hasParent = false;
    var note = function (key, label, color) {
      if (!used[key]) { used[key] = { label: label, color: color }; order.push(key); }
      return color;
    };
    // Tag : celui de la t\xE2che, sinon celui de son plus proche parent tagu\xE9
    // (les lignes arrivent parents d'abord). Une barre parente tagu\xE9e prend sa couleur.
    var tagOfRow = {};
    rows.forEach(function (r) {
      if (mode !== 'tag') return;
      tagOfRow[r.id] = ((byId[r.id] || {}).tags || []).map(tagOf).filter(Boolean)[0] || tagOfRow[r.parent] || null;
    });
    rows.forEach(function (r) {
      if (r.kind === 'parent' && !tagOfRow[r.id]) { hasParent = true; colors[r.id] = PARENT_COLOR; return; }
      var task = byId[r.id] || {};
      var none = function () { return note('~none', translate(lang, 'colorNone'), NONE_COLOR); };
      if (mode === 'state') {
        var st = STATE_COLORS[task.state] ? task.state : 'Not started';
        colors[r.id] = note('s:' + st, translate(lang, 'state.' + st), STATE_COLORS[st]);
      } else if (mode === 'priority') {
        var p = PRIORITY_COLORS[task.priority] ? task.priority : 'P2';
        colors[r.id] = PRIORITY_COLORS[p];
      } else if (mode === 'tag') {
        var tag = tagOfRow[r.id];
        colors[r.id] = tag ? note('t:' + tag.key, tag.name, tag.color) : none();
      } else {
        var owner = (r.owners || [])[0];
        if (!owner) { colors[r.id] = none(); return; }
        if (!ownerColor[owner]) ownerColor[owner] = COLOR_PRESETS[nextOwner++ % COLOR_PRESETS.length];
        colors[r.id] = note('o:' + owner, owner, ownerColor[owner]);
      }
    });
    // L\xE9gende dans un ordre lisible : celui des valeurs (statut, tags), \xAB aucun \xBB en dernier.
    var rank = function (key) {
      if (key === '~none') return 1e6;
      if (key.indexOf('s:') === 0) return Object.keys(STATE_COLORS).indexOf(key.slice(2));
      if (key.indexOf('t:') === 0) return tagByKey[key.slice(2)].rank;
      return order.indexOf(key);
    };
    var legend = order.slice().sort(function (a, b) { return rank(a) - rank(b); }).map(function (k) { return used[k]; });
    if (hasParent) legend.push({ label: translate(lang, 'colorParents'), color: PARENT_COLOR });
    // Criticit\xE9 : rouge \u2192 gris parle de lui-m\xEAme, pas de l\xE9gende (choix de S\xE9bastien).
    return { colors: colors, legend: mode === 'priority' ? [] : legend };
  }

  var Map_ = {
    mapBoard: mapBoard,
    colorRows: colorRows,
    COLOR_MODES: COLOR_MODES,
    checkMove: checkMove,
    checkLink: checkLink,
    orderBetween: orderBetween,
    counterText: counterText,
    computeDrift: computeDrift,
    versionBoard: versionBoard,
    baselineFromBoard: baselineFromBoard,
    compareEntries: compareEntries,
    slipEntries: slipEntries,
    computeCriticalPath: computeCriticalPath,
    workCalendar: workCalendar,
    parseDep: parseDep,
    formatDep: formatDep,
    LINK_TYPES: LINK_TYPES,
    levelView: levelView,
    translate: translate,
    addDaysIso: addDaysIso,
    STRINGS: STRINGS
  };
  root.ProjectsGanttMap = Map_;

  if (typeof document === 'undefined') return; // hors navigateur (tests) : la partie pure suffit

  // ======================================================================
  // Partie navigateur : DHTMLX.
  // ======================================================================

  var ZOOM_LEVELS = ['day', 'week', 'month', 'quarter', 'year'];
  var ZOOM_KEY = 'projects.gantt.zoom';
  var CRITICAL_KEY = 'projects.gantt.critical';
  var GRID_KEY = 'projects.gantt.grid';
  var LEVEL_KEY = 'projects.gantt.level';
  var COLOR_KEY = 'projects.gantt.colorBy';
  var GRID_WIDTH = 610;
  var DRIFT_WIDTH = 64;

  var state = null; // null tant que rien n'est mont\xE9

  function storedZoom() {
    try {
      var v = window.localStorage.getItem(ZOOM_KEY);
      var i = ZOOM_LEVELS.indexOf(v);
      if (i >= 0) return i;
    } catch (e) { /* stockage indisponible : zoom par d\xE9faut */ }
    return ZOOM_LEVELS.indexOf('month');
  }

  function rememberZoom(i) {
    try { window.localStorage.setItem(ZOOM_KEY, ZOOM_LEVELS[i]); } catch (e) { /* sans importance */ }
  }

  function storedCritical() {
    try { return window.localStorage.getItem(CRITICAL_KEY) === '1'; } catch (e) { return false; }
  }

  function rememberCritical(on) {
    try { window.localStorage.setItem(CRITICAL_KEY, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function storedGrid() {
    try { return window.localStorage.getItem(GRID_KEY) !== '0'; } catch (e) { return true; }
  }

  function rememberGrid(on) {
    try { window.localStorage.setItem(GRID_KEY, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function storedLevel() {
    try {
      var v = window.localStorage.getItem(LEVEL_KEY);
      return v === null || v === '' ? 0 : (v === 'custom' ? null : Math.max(0, parseInt(v, 10) || 0));
    } catch (e) { return 0; }
  }

  function rememberLevel(level) {
    try { window.localStorage.setItem(LEVEL_KEY, level === null ? 'custom' : String(level)); } catch (e) { /* sans importance */ }
  }

  function storedColorMode() {
    try {
      var v = window.localStorage.getItem(COLOR_KEY);
      if (COLOR_MODES.indexOf(v) >= 0) return v;
    } catch (e) { /* stockage indisponible : par lot */ }
    return 'lot';
  }

  function rememberColorMode(mode) {
    try { window.localStorage.setItem(COLOR_KEY, mode); } catch (e) { /* sans importance */ }
  }

  function t(key, vars) { return translate(state ? state.lang : 'fr', key, vars); }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isoToDate(iso) {
    var p = String(iso).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function dateToIso(d) {
    var dt = d instanceof Date ? d : new Date(d);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  function shortDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (state && state.lang === 'en') {
      return p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(p[1]) - 1] + ' ' + p[0].slice(2);
    }
    return p[2] + '/' + p[1] + '/' + p[0].slice(2);
  }

  /** Ouvre la carte ; un double clic sur le nom ne l'ouvre qu'une fois. */
  function openCard(id) {
    var now = Date.now();
    if (state.lastOpen && state.lastOpen.id === id && now - state.lastOpen.at < 600) return;
    state.lastOpen = { id: id, at: now };
    if (state.view && !taskOf(id)) { notify(t('viewGone')); return; }
    if (state.opts.onOpen) state.opts.onOpen(id);
  }

  function rowOf(id) { return state && state.rowsById[id]; }

  function taskOf(id) {
    if (!state || !state.board) return null;
    var list = state.board.tasks || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /** Bandeau du Gantt ; \`long\` le garde plus longtemps (message d'erreur du serveur \xE0 lire). */
  function notify(message, long) {
    if (!state) return;
    var el = state.noticeEl;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(state.noticeTimer);
    state.noticeTimer = setTimeout(function () { if (state) state.noticeEl.hidden = true; }, long ? 10000 : 4000);
  }

  /** Appelle un callback du client ; un rejet (ou une exception) remet l'affichage du dernier board. */
  function call(fn, args) {
    var revert = function (err) {
      var detail = err && (err.message || (typeof err === 'string' ? err : ''));
      notify(t('saveFailed') + (detail ? ' ' + detail : ''), !!detail);
      if (state && state.board) draw(state.board);
    };
    var res;
    try {
      res = typeof fn === 'function' ? fn.apply(null, args) : undefined;
    } catch (e) {
      revert(e);
      return;
    }
    if (res && typeof res.then === 'function') res.then(null, revert);
  }

  function on(name, fn) { state.events.push(gantt.attachEvent(name, fn)); }

  function listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    state.listeners.push(function () { target.removeEventListener(type, fn, opts); });
  }

  // ----------------------------------------------------------------------
  // Configuration (r\xE9appliqu\xE9e \xE0 chaque mount : \`gantt\` est un singleton).
  // ----------------------------------------------------------------------
  function buildColumns() {
    var cols = [
      { name: 'text', label: t('colTask'), tree: true, width: '*', min_width: 220, resize: true, template: function (task) {
          var row = rowOf(task.id);
          if (!row) return esc(task.text);
          var html = (row.locked ? '<span class="pg-lock' + (row.conflict ? ' pg-lock-conflict' : '') + '" title="' + esc(t(row.conflict ? 'lockConflict' : 'locked')) + '">' + (row.conflict ? '\u26A0' : '\u{1F512}') + '</span>' : '') +
            '<span class="pg-name" data-pg-open="' + esc(row.id) + '">' + esc(row.text) + '</span>';
          var count = counterText(state.lang, row.openOutside, row.lateOutside);
          if (count) {
            html += ' <span class="pg-count' + (row.lateOutside > 0 ? ' pg-count-late' : '') + '" title="' +
              esc(row.lateOutside > 0 ? t('lateTitle') : t('counterTitle')) + '">' + esc(count) + '</span>';
          }
          return html;
        } }
    ];
    if (state.canEdit) {
      cols.push({ name: 'pgAdd', width: 36, align: 'center',
        label: '<span class="pg-add" data-pg-add="" title="' + esc(t('addRoot')) + '">+</span>',
        template: function (task) {
          var row = rowOf(task.id);
          if (!row) return '';
          if (!row.canAddChild) return '<span class="pg-add pg-add-off" title="' + esc(t('maxDepth', { n: (state.board && state.board.maxDepth) || DEFAULT_MAX_DEPTH })) + '">+</span>';
          return '<span class="pg-add" data-pg-add="' + esc(row.id) + '" title="' + esc(t('addChild')) + '">+</span>';
        } });
    }
    cols.push(
      { name: 'pgOwner', label: t('colOwner'), width: 100, align: 'center', resize: true, template: function (task) {
          var row = rowOf(task.id);
          return row && row.owners.length ? '<span title="' + esc(row.owners.join(', ')) + '">' + esc(row.owners.join(', ')) + '</span>' : '';
        } },
      { name: 'pgStart', label: t('colStart'), width: 84, align: 'center', resize: true, template: function (task) {
          var row = rowOf(task.id);
          if (!row) return '';
          if (row.unscheduled) return '<span class="pg-nodate" title="' + esc(t('unscheduled')) + '">\u2014</span>';
          return esc(shortDate(row.start));
        } },
      { name: 'pgDays', label: t('colDays'), width: 46, align: 'center', template: function (task) {
          var row = rowOf(task.id);
          if (!row || row.unscheduled) return '';
          return row.kind === 'milestone' ? '\u25C6' : String(row.days);
        } }
    );
    if (state.baseline) {
      cols.push({ name: 'pgDrift', label: t('colDrift'), width: DRIFT_WIDTH, align: 'center', template: function (task) {
          var d = state.drift && state.drift.byTask[task.id];
          if (!d) return '';
          if (d.status === 'added') return '<span class="pg-drift added" title="' + esc(t('driftNewTitle')) + '">' + esc(t('driftNew')) + '</span>';
          if (!d.endShift) return '';
          return '<span class="pg-drift ' + (d.endShift > 0 ? 'late' : 'early') + '" title="' +
            esc(t('driftShiftTitle', { start: shortDate(d.baseStart), end: shortDate(d.baseEnd) })) + '">' + esc(signedDays(d.endShift)) + '</span>';
        } });
    }
    return cols;
  }

  function applyZoom() {
    var unit = ZOOM_LEVELS[state.zoom];
    if (unit === 'day') {
      gantt.config.scales = [{ unit: 'month', step: 1, format: '%F %Y' }, { unit: 'day', step: 1, format: '%d' }];
    } else if (unit === 'week') {
      gantt.config.scales = [{ unit: 'month', step: 1, format: '%F %Y' }, { unit: 'week', step: 1, format: t('weekFormat') }];
    } else if (unit === 'month') {
      gantt.config.scales = [{ unit: 'year', step: 1, format: '%Y' }, { unit: 'month', step: 1, format: '%M' }];
    } else if (unit === 'quarter') {
      gantt.config.scales = [
        { unit: 'year', step: 1, format: '%Y' },
        { unit: 'quarter', step: 1, template: function (date) {
            return t('quarterFormat', { q: Math.floor(date.getMonth() / 3) + 1, yyyy: date.getFullYear() });
          } }
      ];
    } else {
      gantt.config.scales = [{ unit: 'year', step: 1, format: '%Y' }];
    }
    state.zoomLabel.textContent = t('zoom_' + unit);
  }

  function changeZoom(delta) {
    var next = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, state.zoom + delta));
    if (next === state.zoom) return;
    state.zoom = next;
    rememberZoom(next);
    applyZoom();
    gantt.render();
  }

  var measureCtx = null;
  function labelFits(start, end, label) {
    if (!label) return true;
    if (!measureCtx) {
      measureCtx = document.createElement('canvas').getContext('2d');
      measureCtx.font = '600 13px Arial, sans-serif';
    }
    return measureCtx.measureText(label).width + 12 <= gantt.posFromDate(end) - gantt.posFromDate(start);
  }

  /** Droits d'\xE9dition dans DHTMLX : ni glisser ni lien pour un lecteur, ni sur une version fig\xE9e affich\xE9e. */
  function applyEditConfig() {
    var cfg = gantt.config;
    state.canEdit = state.editAllowed && !state.view;
    cfg.readonly = !state.canEdit;
    cfg.drag_move = state.canEdit;
    cfg.drag_resize = state.canEdit;
    cfg.drag_progress = state.canEdit;
    cfg.drag_links = state.canEdit;
    // Glisser une ligne de la grille : r\xE9ordonner ET changer de parent ; le
    // mode \xAB marker \xBB ne touche aux donn\xE9es qu'au l\xE2cher.
    cfg.order_branch = state.canEdit ? 'marker' : false;
    cfg.columns = buildColumns();
  }

  function configure() {
    var cfg = gantt.config;
    if (gantt.i18n && gantt.i18n.setLocale) gantt.i18n.setLocale(state.lang === 'en' ? 'en' : 'fr');
    cfg.date_format = '%Y-%m-%d';
    cfg.duration_unit = 'day';
    // Glisser au jour pr\xE8s, quel que soit le zoom (sinon DHTMLX cale sur l'unit\xE9 de l'\xE9chelle : le mois).
    cfg.round_dnd_dates = false;
    cfg.time_step = 24 * 60;
    cfg.row_height = 32;
    cfg.bar_height = 20;
    cfg.scale_height = 50;
    cfg.grid_width = GRID_WIDTH + (state.baseline ? DRIFT_WIDTH : 0);
    cfg.show_grid = state.showGrid;
    cfg.auto_types = false;
    cfg.show_unscheduled = true;
    cfg.show_progress = true;
    cfg.show_errors = false;
    cfg.drag_project = false;
    cfg.details_on_dblclick = false;
    cfg.details_on_create = false;
    applyEditConfig();
    cfg.order_branch_free = true;
    if (!state.lightboxPatched) {
      // Toujours notre propre d\xE9tail de carte, jamais la lightbox native (comme planner).
      state.savedShowLightbox = gantt.showLightbox;
      gantt.showLightbox = function () {};
      state.lightboxPatched = true;
    }

    // Trimestre calendaire, absent de DHTMLX (voir planner, initGantt_).
    gantt.date.quarter_start = function (date) {
      return new Date(date.getFullYear(), date.getMonth() - (date.getMonth() % 3), 1);
    };
    gantt.date.add_quarter = function (date, inc) { return gantt.date.add(date, inc * 3, 'month'); };

    gantt.templates.task_text = function (start, end, task) {
      if (task.type === gantt.config.types.milestone) return '';
      return labelFits(start, end, task.text) ? esc(task.text) : '';
    };
    gantt.templates.rightside_text = function (start, end, task) {
      var row = rowOf(task.id);
      var label = task.type === gantt.config.types.milestone || !labelFits(start, end, task.text) ? esc(task.text) : '';
      var count = row ? counterText(state.lang, row.openOutside, row.lateOutside) : '';
      if (count) label += ' <span class="pg-count' + (row.lateOutside > 0 ? ' pg-count-late' : '') + '">' + esc(count) + '</span>';
      return label;
    };
    gantt.templates.task_class = function (start, end, task) {
      var row = rowOf(task.id);
      if (!row) return '';
      var c = [];
      if (row.kind === 'parent') c.push('pg-parent');
      if (row.locked) c.push('pg-locked');
      if (row.conflict) c.push('pg-conflict');
      if (state.criticalPath && state.criticalPath.tasks[task.id]) c.push('pg-critical');
      if (row.lateOutside > 0) c.push('pg-late');
      if (row.done) c.push('pg-done');
      var d = state.drift && state.drift.byTask[task.id];
      if (d && (d.status !== 'same' || d.reparented)) c.push('pg-diff');
      return c.join(' ');
    };
    gantt.templates.link_class = function (link) {
      return state.criticalPath && state.criticalPath.links[link.id] ? 'pg-critical-link' : '';
    };
    gantt.templates.grid_row_class = function (start, end, task) {
      var row = rowOf(task.id);
      if (!row) return '';
      var c = [];
      if (row.kind === 'parent') c.push('pg-row-parent');
      if (row.lateOutside > 0) c.push('pg-row-late');
      if (row.unscheduled) c.push('pg-row-nodate');
      return c.join(' ');
    };
    gantt.templates.tooltip_text = function () { return ''; };
    // Jours ch\xF4m\xE9s du projet gris\xE9s au zoom \xAB jour \xBB (D-032).
    gantt.templates.timeline_cell_class = function (task, date) {
      return ZOOM_LEVELS[state.zoom] === 'day' && state.cal && !state.cal.isWorking(dateToIso(date)) ? 'pg-nonwork' : '';
    };
    applyZoom();
  }

  function wireEvents() {
    on('onBeforeTaskDrag', function (id, mode) {
      var row = rowOf(id);
      if (!state.canEdit || !row || row.kind === 'parent') return false;
      // Verrouill\xE9e : ses dates ne bougent plus au glisser ; l'avancement, si.
      return !(row.locked && mode !== gantt.config.drag_mode.progress);
    });

    on('onAfterTaskDrag', function (id, mode) {
      if (state.rebuilding) return;
      var row = rowOf(id);
      if (!row || row.kind === 'parent') return;
      var gt = gantt.getTask(id);
      if (mode === gantt.config.drag_mode.progress) {
        var p = clampProgress((gt.progress || 0) * 100);
        if (p !== row.progress) call(state.opts.onUpdate, [id, { progress: p }]);
        return;
      }
      var start = dateToIso(gt.start_date);
      var end;
      if (row.kind === 'milestone') {
        // Losange pos\xE9 en fin de journ\xE9e (toGanttTask) : sa date est la veille de la position.
        var day = new Date(gt.start_date.getTime());
        day.setDate(day.getDate() - 1);
        start = end = dateToIso(day);
      } else {
        var last = new Date(gt.end_date.getTime());
        last.setDate(last.getDate() - 1); // fin exclusive DHTMLX -> fin inclusive
        end = dateToIso(last);
        if (end < start) end = start;
      }
      var task = taskOf(id) || {};
      if (start === task.start && end === task.end) return;
      call(state.opts.onUpdate, [id, { start: start, end: end }]);
    });

    on('onTaskDblClick', function (id, e) {
      // Double clic sur une fl\xE8che : DHTMLX propose de supprimer la d\xE9pendance.
      if (e && e.target && e.target.closest && e.target.closest('.gantt_task_link')) return true;
      if (id && rowOf(id)) openCard(String(id));
      return false;
    });
    on('onBeforeTaskAdd', function () { return state.rebuilding; });
    on('onBeforeTaskDelete', function () { return state.rebuilding; });
    // Une branche ouverte ou ferm\xE9e \xE0 la main : la vue n'est plus \xAB N niveaux \xBB.
    on('onTaskOpened', function (id) { if (!state.rebuilding) { delete state.collapsed[id]; state.opened[id] = true; customLevel(); } });
    on('onTaskClosed', function (id) { if (!state.rebuilding) { state.collapsed[id] = true; delete state.opened[id]; customLevel(); } });

    // --- D\xE9pendances (fin \u2192 d\xE9but, d\xE9but \u2192 d\xE9but, fin \u2192 fin, d\xE9but \u2192 fin ; D-031) ---
    on('onBeforeLinkAdd', function (id, link) {
      if (state.rebuilding) return true;
      if (!state.canEdit) return false;
      var reason = checkLink(withPendingDeps(state.board), String(link.source), String(link.target), link.type);
      if (reason === 'type') notify(t('linkType'));
      if (reason === 'cycle') notify(t('linkCycle'));
      if (reason === 'family') notify(t('linkFamily'));
      return !reason;
    });
    on('onAfterLinkAdd', function (id, link) {
      if (state.rebuilding) return;
      var target = String(link.target);
      var deps = depsOf(target).concat([formatDep({ id: String(link.source), type: LINK_TYPES[Number(link.type)] || 'FS', lag: 0 })]);
      state.pendingDeps[target] = deps;
      call(state.opts.onUpdate, [target, { dependencies: deps }]);
    });
    on('onBeforeLinkDelete', function () { return state.rebuilding || state.canEdit; });
    // Double clic sur une fl\xE8che : type et d\xE9calage, comme la bo\xEEte \xAB D\xE9pendance \xBB de MS Project.
    on('onLinkDblClick', function (id, e) {
      if (state.canEdit) openLinkForm(String(id), e);
      return false;
    });
    on('onAfterLinkDelete', function (id, link) {
      if (state.rebuilding) return;
      var target = String(link.target);
      var source = String(link.source);
      var deps = depsOf(target).filter(function (d) { var p = parseDep(d); return !p || p.id !== source; });
      state.pendingDeps[target] = deps;
      call(state.opts.onUpdate, [target, { dependencies: deps }]);
    });

    // --- Rattachement par glisser-d\xE9poser dans la grille ---
    // DHTMLX passe le parent et le rang VIS\xC9S ; la ligne n'a pas encore boug\xE9.
    on('onBeforeRowDragMove', function (id, parent) {
      return checkMove(state.board, String(id), parentKey(parent)).ok;
    });
    on('onRowDragStart', function (id) {
      var tid = String(id);
      state.rowDrag = { id: tid, parent: parentKey(gantt.getParent(tid)), index: gantt.getTaskIndex(tid) };
      return true;
    });
    on('onBeforeRowDragEnd', function (id, parent) {
      if (state.rebuilding) return true;
      var check = checkMove(state.board, String(id), parentKey(parent));
      if (!check.ok) {
        state.rowDrag = null;
        notify(t(check.reason === 'self' ? 'moveSelf' : check.reason === 'descendant' ? 'moveDescendant' : 'moveDepth', { n: state.board.maxDepth || DEFAULT_MAX_DEPTH }));
        return false;
      }
      return true;
    });
    // La ligne est \xE0 sa nouvelle place : on en d\xE9duit le rang entre ses voisines.
    on('onAfterTaskMove', function (id) {
      var drag = state.rowDrag;
      var tid = String(id);
      if (state.rebuilding || !drag || drag.id !== tid) return;
      state.rowDrag = null;
      var parentId = parentKey(gantt.getParent(tid));
      var siblings = gantt.getChildren(parentId || gantt.config.root_id).map(String);
      var idx = siblings.indexOf(tid);
      if (parentId === drag.parent && idx === drag.index) return; // repos\xE9e \xE0 sa place
      var orderOf = function (sid) { var tk = taskOf(sid); return tk ? Number(tk.order) || 0 : null; };
      var order = orderBetween(idx > 0 ? orderOf(siblings[idx - 1]) : null,
        idx >= 0 && idx < siblings.length - 1 ? orderOf(siblings[idx + 1]) : null);
      call(state.opts.onMove, [tid, parentId, order]);
    });
    on('onRowDragEnd', function () { state.rowDrag = null; });
  }

  function parentKey(p) {
    return p === undefined || p === null || p === 0 || p === '0' || p === gantt.config.root_id ? '' : String(p);
  }

  function depsOf(id) {
    if (state.pendingDeps[id]) return state.pendingDeps[id].slice();
    var task = taskOf(id);
    return task && task.dependencies ? task.dependencies.slice() : [];
  }

  /** Le board, avec les d\xE9pendances envoy\xE9es mais pas encore revenues du serveur. */
  function withPendingDeps(board) {
    var keys = Object.keys(state.pendingDeps);
    if (!keys.length) return board;
    return Object.assign({}, board, {
      tasks: (board.tasks || []).map(function (tk) {
        return state.pendingDeps[tk.id] ? Object.assign({}, tk, { dependencies: state.pendingDeps[tk.id] }) : tk;
      })
    });
  }

  // ----------------------------------------------------------------------
  // Interactions DOM (clic sur le nom, \xAB + \xBB, navigation fa\xE7on carte).
  // ----------------------------------------------------------------------
  function openLinkForm(linkId, e) {
    if (!gantt.isLinkExists(linkId)) return;
    var link = gantt.getLink(linkId);
    var source = String(link.source);
    var target = String(link.target);
    var dep = null;
    depsOf(target).forEach(function (d) { var p = parseDep(d); if (p && p.id === source) dep = p; });
    if (!dep) return;
    var form = state.linkForm;
    var from = taskOf(source);
    var to = taskOf(target);
    form.querySelector('.pg-link-title').textContent = t('linkTitle', { from: from ? from.title : source, to: to ? to.title : target });
    form.elements.type.value = dep.type;
    form.elements.lag.value = String(dep.lag);
    form.setAttribute('data-source', source);
    form.setAttribute('data-target', target);
    var x = e && e.clientX ? e.clientX : window.innerWidth / 2;
    var y = e && e.clientY ? e.clientY : window.innerHeight / 3;
    form.hidden = false;
    form.style.left = Math.max(8, Math.min(x, window.innerWidth - form.offsetWidth - 8)) + 'px';
    form.style.top = Math.max(8, Math.min(y + 8, window.innerHeight - form.offsetHeight - 8)) + 'px';
    form.elements.lag.focus();
  }

  /** Remplace (ou retire, \`next\` nul) le lien source \u2192 cible et l'enregistre. */
  function saveLink(source, target, next) {
    var deps = [];
    depsOf(target).forEach(function (d) {
      var p = parseDep(d);
      if (!p || p.id !== source) deps.push(d);
      else if (next) deps.push(formatDep(next));
    });
    state.pendingDeps[target] = deps;
    call(state.opts.onUpdate, [target, { dependencies: deps }]);
  }

  function wireDom() {
    listen(state.root, 'click', function (e) {
      var add = e.target.closest('[data-pg-add]');
      if (add && state.canEdit) {
        e.stopPropagation();
        if (state.opts.onCreate) state.opts.onCreate(add.getAttribute('data-pg-add') || '');
        return;
      }
      var name = e.target.closest('[data-pg-open]');
      if (name) {
        e.stopPropagation();
        openCard(name.getAttribute('data-pg-open'));
        return;
      }
      var btn = e.target.closest('[data-pg-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-pg-action');
      if (action === 'zoom-in') changeZoom(-1);
      else if (action === 'zoom-out') changeZoom(1);
      else if (action === 'today') showToday();
      else if (action === 'create' && state.opts.onCreate) state.opts.onCreate('');
      else if (action === 'versions' && state.opts.onVersions) state.opts.onVersions();
      else if (action === 'stop-compare') setBaseline(null);
      else if (action === 'stop-view') setView(null);
      else if (action === 'critical') toggleCritical();
      else if (action === 'grid') toggleGrid();
      else if (action === 'export') toggleExportForm();
      else if (action === 'share') toggleShareForm();
      else if (action === 'share-close') state.shareForm.hidden = true;
      else if (action === 'levels') toggleLevels();
      else if (action === 'level') setLevel(Number(btn.getAttribute('data-level')) || 0);
      else if (action === 'export-cancel') state.exportForm.hidden = true;
      else if (action === 'link-cancel') state.linkForm.hidden = true;
      else if (action === 'link-delete') {
        state.linkForm.hidden = true;
        saveLink(state.linkForm.getAttribute('data-source'), state.linkForm.getAttribute('data-target'), null);
      }
    }, true);

    listen(state.colorSelect, 'change', function () { setColorMode(state.colorSelect.value); });

    // Ctrl/Cmd + molette = zoom, glisser le fond = d\xE9filement (comme planner).
    var lastWheel = 0;
    listen(state.exportForm, 'submit', function (e) {
      e.preventDefault();
      var f = state.exportForm.elements;
      var from = f.from.value;
      var to = f.to.value;
      if (!isIsoDate(from) || !isIsoDate(to) || to < from) { notify(t('exportBadRange')); return; }
      state.exportForm.hidden = true;
      exportChart(from, to, f.format.value);
    });
    listen(state.shareForm, 'submit', function (e) {
      e.preventDefault();
      copyShareUrl();
    });
    listen(state.shareForm.elements.embed, 'change', fillShareUrl);
    listen(state.linkForm, 'submit', function (e) {
      e.preventDefault();
      var f = state.linkForm.elements;
      var lag = Math.round(Number(f.lag.value) || 0);
      state.linkForm.hidden = true;
      saveLink(state.linkForm.getAttribute('data-source'), state.linkForm.getAttribute('data-target'),
        { id: state.linkForm.getAttribute('data-source'), type: LINK_TYPES.indexOf(f.type.value) >= 0 ? f.type.value : 'FS', lag: lag });
    });
    listen(document, 'mousedown', function (e) {
      if (!state.linkForm.hidden && !e.target.closest('.pg-linkform')) state.linkForm.hidden = true;
      if (!state.exportForm.hidden && !e.target.closest('.pg-export-wrap')) state.exportForm.hidden = true;
      if (!state.shareForm.hidden && !e.target.closest('.pg-share-wrap')) state.shareForm.hidden = true;
      if (!state.levelsPanel.hidden && !e.target.closest('.pg-levels-wrap')) state.levelsPanel.hidden = true;
    });

    // En capture : DHTMLX fait d\xE9filer la frise sur la molette (Ctrl compris) et
    // arr\xEAte la propagation tant que l'ascenseur n'est pas en but\xE9e ; \xE9cout\xE9 en
    // bulle, le zoom n'arrivait qu'en fin de course.
    listen(state.chart, 'wheel', function (e) {
      if (!e.target.closest('.gantt_task')) return;
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      var now = Date.now();
      if (now - lastWheel < 220) return;
      lastWheel = now;
      changeZoom(e.deltaY > 0 ? 1 : -1);
    }, { passive: false, capture: true });

    listen(state.chart, 'mousedown', function (e) {
      if (e.button !== 0 || !e.target.closest('.gantt_task')) return;
      if (e.target.closest('.gantt_task_line, .gantt_link_control, .gantt_task_link, .gantt_hor_scroll, .gantt_ver_scroll, .gantt_task_scale')) return;
      var s = gantt.getScrollState();
      state.pan = { x: e.clientX, y: e.clientY, sx: s.x, sy: s.y };
      state.chart.classList.add('pg-panning');
      e.preventDefault();
    });
    listen(document, 'mousemove', function (e) {
      if (!state.pan) return;
      gantt.scrollTo(state.pan.sx + (state.pan.x - e.clientX), state.pan.sy + (state.pan.y - e.clientY));
    });
    listen(document, 'mouseup', function () {
      if (!state.pan) return;
      state.pan = null;
      state.chart.classList.remove('pg-panning');
    });

    // Le conteneur passe de cach\xE9 \xE0 visible (bascule Kanban/Gantt) ou change de taille.
    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (state && state.chart.offsetWidth) gantt.setSizes();
      });
      ro.observe(state.chart);
      state.listeners.push(function () { ro.disconnect(); });
    } else {
      listen(window, 'resize', function () { gantt.setSizes(); });
    }
  }

  /**
   * Trait du jour, recr\xE9\xE9 \xE0 la main comme dans planner : la v10 libre de
   * DHTMLX n'a plus le JS du plugin \xAB marker \xBB, mais garde son CSS.
   */
  function refreshTodayMarker() {
    if (!state || !gantt.$task_data) return;
    var area = gantt.$task_data.querySelector('.gantt_marker_area');
    if (!area) {
      area = document.createElement('div');
      area.className = 'gantt_marker_area';
      gantt.$task_data.appendChild(area);
    }
    var marker = area.querySelector('.pg-today');
    if (!marker) {
      marker = document.createElement('div');
      marker.className = 'gantt_marker pg-today';
      area.appendChild(marker);
    }
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    marker.innerHTML = '<div class="gantt_marker_content">' + esc(t('today')) + '</div>';
    marker.title = t('todayPrefix') + shortDate(today);
    marker.style.left = gantt.posFromDate(isoToDate(today)) + 'px';
    marker.style.height = Math.max(gantt.getRowTop(gantt.getVisibleTaskCount()), 0) + 'px';
  }

  function showToday() {
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    gantt.showDate(isoToDate(today));
  }

  // ----------------------------------------------------------------------
  // Rendu
  // ----------------------------------------------------------------------
  function toGanttTask(row) {
    var types = gantt.config.types;
    var task = {
      id: row.id,
      text: row.text,
      parent: row.parent || gantt.config.root_id,
      type: row.kind === 'parent' ? types.project : row.kind === 'milestone' ? types.milestone : types.task,
      progress: row.progress / 100,
      color: row.color,
      // Une s\xE9rie (t\xE2che r\xE9currente) s'affiche repli\xE9e, comme dans MS Project, tant qu'on ne l'a pas
      // ouverte ou qu'un nombre de niveaux n'a pas \xE9t\xE9 choisi.
      open: !state.collapsed[row.id] && !(row.series && !state.levelPicked && !state.opened[row.id])
    };
    if (row.unscheduled) {
      task.unscheduled = true;
      // DHTMLX veut des dates m\xEAme pour une t\xE2che non planifi\xE9e : elles ne sont pas dessin\xE9es.
      task.start_date = state.mapped.today;
      task.end_date = addDaysIso(state.mapped.today, 1);
    } else if (row.kind === 'milestone') {
      // Comme dans MS Project, un jalon tombe en fin de journ\xE9e : son losange
      // s'aligne sur la fin de la barre qui le pr\xE9c\xE8de (fin \u2192 d\xE9but, D-031).
      task.start_date = addDaysIso(row.start, 1);
      task.duration = 0;
    } else {
      task.start_date = row.start;
      task.end_date = row.endExclusive;
    }
    return task;
  }

  function draw(board) {
    if (state.view) board = versionBoard(state.view, board);
    var mapped = mapBoard(board);
    state.mapped = mapped;
    state.cal = workCalendar(mapped.workingDays);
    // Niveau choisi : appliqu\xE9 aussi aux lignes apparues depuis.
    if (state.level !== null) state.collapsed = levelView(mapped.rows, state.level).collapsed;
    state.drift = state.baseline ? computeDrift(mapped.rows, state.baseline.tasks) : null;
    state.criticalPath = state.showCritical ? computeCriticalPath(mapped) : null;
    var coloring = colorRows(mapped.rows, board, state.colorMode, state.lang);
    mapped.rows.forEach(function (r) { r.color = coloring.colors[r.id] || r.color; });
    renderLegend(coloring.legend);
    renderDriftBar();
    renderViewBar();
    state.rowsById = {};
    mapped.rows.forEach(function (r) { state.rowsById[r.id] = r; });

    var first = !state.drawn;
    var scroll = first ? null : gantt.getScrollState();
    gantt.config.start_date = isoToDate(mapped.range.start);
    gantt.config.end_date = isoToDate(mapped.range.end);

    state.rebuilding = true;
    try {
      gantt.clearAll();
      gantt.parse({ data: mapped.rows.map(toGanttTask), links: mapped.links });
    } finally {
      state.rebuilding = false;
    }
    state.drawn = true;

    state.emptyEl.hidden = mapped.rows.length > 0;
    state.emptyEl.querySelector('.pg-empty-create').hidden = !state.canEdit;

    refreshTodayMarker();
    if (first) showToday();
    else if (scroll) gantt.scrollTo(scroll.x, scroll.y);
  }

  function shellHtml() {
    return '' +
      '<div class="pg-toolbar">' +
        '<button type="button" class="pg-btn pg-btn-grid" data-pg-action="grid" aria-pressed="true" title="' + esc(t('gridTitle')) + '" aria-label="' + esc(t('gridTitle')) + '">\u25E7</button>' +
        '<div class="pg-zoom">' +
          '<button type="button" class="pg-btn" data-pg-action="zoom-out" title="' + esc(t('zoomOut')) + '" aria-label="' + esc(t('zoomOut')) + '">\u2212</button>' +
          '<span class="pg-zoom-label"></span>' +
          '<button type="button" class="pg-btn" data-pg-action="zoom-in" title="' + esc(t('zoomIn')) + '" aria-label="' + esc(t('zoomIn')) + '">+</button>' +
        '</div>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="today" title="' + esc(t('todayTitle')) + '">' + esc(t('today')) + '</button>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="versions" title="' + esc(t('versionsTitle')) + '">\u{1F553} ' + esc(t('versions')) + '</button>' +
        '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pg-action="critical" aria-pressed="false" title="' + esc(t('criticalTitle')) + '">' + esc(t('critical')) + '</button>' +
        '<div class="pg-pop-wrap pg-levels-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="levels" title="' + esc(t('levelsTitle')) + '">' + esc(t('levels')) + ' <span class="pg-levels-badge" hidden></span></button>' +
          '<div class="pg-pop pg-levels" hidden></div>' +
        '</div>' +
        '<label class="pg-color-by" title="' + esc(t('colorByTitle')) + '">' + esc(t('colorBy')) +
          '<select data-pg-color-by>' +
            COLOR_MODES.map(function (m) { return '<option value="' + m + '">' + esc(t('colorMode.' + m)) + '</option>'; }).join('') +
          '</select>' +
        '</label>' +
        '<div class="pg-export-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="export" title="' + esc(t('exportTitle')) + '">\u2913 ' + esc(t('export')) + '</button>' +
          '<form class="pg-export" hidden>' +
            '<div class="pg-export-row">' +
              '<label>' + esc(t('exportFrom')) + '<input type="date" name="from" required></label>' +
              '<label>' + esc(t('exportTo')) + '<input type="date" name="to" required></label>' +
            '</div>' +
            '<label>' + esc(t('exportFormat')) + '<select name="format">' +
              '<option value="png">' + esc(t('exportPng')) + '</option>' +
              '<option value="pdf">' + esc(t('exportPdf')) + '</option>' +
            '</select></label>' +
            '<p class="pg-export-hint">' + esc(t('exportHint')) + '</p>' +
            '<div class="pg-export-actions">' +
              '<button type="button" class="pg-btn pg-btn-text" data-pg-action="export-cancel">' + esc(t('exportCancel')) + '</button>' +
              '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('exportGo')) + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
        '<div class="pg-share-wrap">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="share" title="' + esc(t('shareTitle')) + '">\u{1F517} ' + esc(t('share')) + '</button>' +
          '<form class="pg-export pg-share" hidden>' +
            '<label>' + esc(t('shareLink')) + '<input type="text" name="url" readonly></label>' +
            '<label class="pg-share-check"><input type="checkbox" name="embed"> ' + esc(t('shareEmbed')) + '</label>' +
            '<p class="pg-export-hint">' + esc(t('shareHint')) + '</p>' +
            '<div class="pg-export-actions">' +
              '<button type="button" class="pg-btn pg-btn-text" data-pg-action="share-close">' + esc(t('shareClose')) + '</button>' +
              '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('shareCopy')) + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
        '<div class="pg-notice" role="status" hidden></div>' +
      '</div>' +
      '<form class="pg-linkform" hidden>' +
        '<div class="pg-link-title"></div>' +
        '<label>' + esc(t('linkTypeLabel')) + '<select name="type">' +
          LINK_TYPES.map(function (k) { return '<option value="' + k + '">' + esc(t('link' + k)) + '</option>'; }).join('') +
        '</select></label>' +
        '<label>' + esc(t('linkLag')) + '<input type="number" name="lag" step="1"></label>' +
        '<p class="pg-export-hint">' + esc(t('linkLagHint')) + '</p>' +
        '<div class="pg-export-actions">' +
          '<button type="button" class="pg-btn pg-btn-text pg-link-delete" data-pg-action="link-delete">' + esc(t('linkDelete')) + '</button>' +
          '<span class="pg-spacer"></span>' +
          '<button type="button" class="pg-btn pg-btn-text" data-pg-action="link-cancel">' + esc(t('linkCancel')) + '</button>' +
          '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(t('linkSave')) + '</button>' +
        '</div>' +
      '</form>' +
      '<div class="pg-legend" hidden></div>' +
      '<div class="pg-view-bar" hidden><span class="pg-view-summary"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="stop-view">' + esc(t('viewStop')) + '</button></div>' +
      '<div class="pg-drift-bar" hidden><span class="pg-drift-summary"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pg-action="stop-compare">' + esc(t('driftStop')) + '</button></div>' +
      '<div class="pg-body"><div class="pg-chart"></div><aside class="pg-side" hidden></aside></div>' +
      '<div class="pg-empty" hidden>' +
        '<p class="pg-empty-title">' + esc(t('empty')) + '</p>' +
        '<p class="pg-empty-hint">' + esc(t('emptyHint')) + '</p>' +
        '<button type="button" class="pg-btn pg-btn-text pg-empty-create" data-pg-action="create">' + esc(t('create')) + '</button>' +
      '</div>';
  }

  function unmount() {
    if (!state) return;
    var s = state;
    s.events.forEach(function (id) { gantt.detachEvent(id); });
    s.listeners.forEach(function (off) { off(); });
    clearTimeout(s.noticeTimer);
    if (s.lightboxPatched && s.savedShowLightbox) gantt.showLightbox = s.savedShowLightbox;
    s.rebuilding = true;
    try { gantt.clearAll(); } catch (e) { /* d\xE9j\xE0 vid\xE9 */ }
    s.container.classList.remove('pg-host');
    s.container.innerHTML = '';
    state = null;
  }

  function mount(container, opts) {
    if (state) unmount();
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en' : 'fr';
    if (typeof window.gantt === 'undefined' || !window.gantt) {
      container.textContent = translate(lang, 'noLibrary');
      return;
    }
    container.classList.add('pg-host');
    state = {
      container: container,
      opts: opts,
      lang: lang,
      canEdit: !!opts.canEdit,
      editAllowed: !!opts.canEdit,
      view: null,
      zoom: ZOOM_LEVELS.indexOf(opts.zoom) >= 0 ? ZOOM_LEVELS.indexOf(opts.zoom) : storedZoom(),
      events: [],
      listeners: [],
      collapsed: {},
      opened: {},
      levelPicked: false,
      pendingDeps: {},
      rowsById: {},
      board: null,
      mapped: null,
      drawn: false,
      rebuilding: false,
      pan: null,
      baseline: null,
      drift: null,
      // \`opts.critical\`, \`opts.grid\`, \`opts.colorBy\` (URL) : ce Gantt seulement, rien n'est retenu.
      showCritical: typeof opts.critical === 'boolean' ? opts.critical : storedCritical(),
      showGrid: typeof opts.grid === 'boolean' ? opts.grid : storedGrid(),
      // 0 = tous les niveaux, null = branches repli\xE9es \xE0 la main ; \`opts.level\` (URL) passe avant le r\xE9glage retenu.
      level: typeof opts.level === 'number' && opts.level >= 0 ? opts.level : storedLevel(),
      colorMode: COLOR_MODES.indexOf(opts.colorBy) >= 0 ? opts.colorBy : storedColorMode(),
      criticalPath: null
    };
    container.innerHTML = '<div class="pg-root">' + shellHtml() + '</div>';
    state.root = container.querySelector('.pg-root');
    state.chart = container.querySelector('.pg-chart');
    state.side = container.querySelector('.pg-side');
    state.noticeEl = container.querySelector('.pg-notice');
    state.emptyEl = container.querySelector('.pg-empty');
    state.zoomLabel = container.querySelector('.pg-zoom-label');
    state.driftBar = container.querySelector('.pg-drift-bar');
    state.viewBar = container.querySelector('.pg-view-bar');
    state.criticalBtn = container.querySelector('[data-pg-action="critical"]');
    state.gridBtn = container.querySelector('[data-pg-action="grid"]');
    state.exportForm = container.querySelector('.pg-export-wrap .pg-export');
    state.shareForm = container.querySelector('.pg-share');
    state.container.querySelector('.pg-share-wrap').hidden = typeof opts.shareUrl !== 'function';
    state.linkForm = container.querySelector('.pg-linkform');
    state.levelsPanel = container.querySelector('.pg-levels');
    state.levelsBadge = container.querySelector('.pg-levels-badge');
    state.legendEl = container.querySelector('.pg-legend');
    state.colorSelect = container.querySelector('[data-pg-color-by]');
    state.colorSelect.value = state.colorMode;
    syncLevelBadge();
    syncCriticalButton();
    syncGridButton();

    configure();
    wireEvents();
    gantt.init(state.chart);
    on('onGanttRender', refreshTodayMarker);
    on('onDataRender', refreshTodayMarker);
    on('onGanttRender', drawBaselines);
    on('onDataRender', drawBaselines);
    wireDom();
  }

  function render(board) {
    if (!state || !board) return;
    state.board = board;
    state.pendingDeps = {};
    draw(board);
  }

  // ----------------------------------------------------------------------
  // Comparaison \xE0 une version fig\xE9e : colonne \xAB \xC9cart \xBB, barre grise aux
  // dates de la version sous chaque t\xE2che, bandeau de synth\xE8se.
  // ----------------------------------------------------------------------
  function signedDays(n) {
    return t('driftDays', { n: (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n) });
  }

  function renderDriftBar() {
    var bar = state.driftBar;
    if (!bar) return;
    if (!state.drift) { bar.hidden = true; return; }
    var s = state.drift.summary;
    var text = bar.querySelector('.pg-drift-summary');
    text.textContent = t('driftSummary', {
      name: state.baseline.version.name, target: state.view ? state.view.version.name : t('driftCurrent'), shift: signedDays(s.endShift),
      from: shortDate(s.baselineEnd), to: shortDate(s.currentEnd),
      slipped: s.slipped, added: s.added, removed: s.removed
    });
    text.title = s.removed ? t('driftRemovedTitle', { list: state.drift.removed.map(function (b) { return b.title; }).join(', ') }) : '';
    bar.classList.toggle('late', s.endShift > 0);
    bar.hidden = false;
  }

  /**
   * Barre grise sous chaque t\xE2che, aux dates de la version compar\xE9e. Dessin\xE9e
   * \xE0 la main dans la zone des barres, comme dans planner : addTaskLayer
   * n'existe pas dans l'\xE9dition libre de DHTMLX. Redessin\xE9e \xE0 chaque rendu.
   */
  function drawBaselines() {
    if (!state) return;
    var container = gantt.$task_bars || gantt.$task_data;
    if (!container) return;
    Array.prototype.slice.call(container.querySelectorAll('.pg-baseline')).forEach(function (el) { el.parentNode.removeChild(el); });
    if (!state.drift) return;
    var fragment = document.createDocumentFragment();
    gantt.eachTask(function (task) {
      var d = state.drift.byTask[task.id];
      if (!d || !d.baseStart || !d.baseEnd || !gantt.isTaskVisible(task.id)) return;
      var pos = gantt.getTaskPosition(task, isoToDate(d.baseStart), isoToDate(addDaysIso(d.baseEnd, 1)));
      var el = document.createElement('div');
      el.className = 'pg-baseline';
      el.style.left = pos.left + 'px';
      el.style.width = Math.max(pos.width, 4) + 'px';
      el.style.top = (pos.top + (pos.rowHeight || gantt.config.row_height) - 6) + 'px';
      fragment.appendChild(el);
    });
    container.appendChild(fragment);
  }

  function setBaseline(detail) {
    if (!state) return;
    var had = !!state.baseline;
    state.baseline = detail && detail.version ? detail : null;
    if (had !== !!state.baseline) {
      gantt.config.columns = buildColumns();
      gantt.config.grid_width = GRID_WIDTH + (state.baseline ? DRIFT_WIDTH : 0);
    }
    if (state.board) draw(state.board);
    if (!state.baseline && state.opts.onStopCompare) state.opts.onStopCompare();
  }

  // ----------------------------------------------------------------------
  // Version fig\xE9e affich\xE9e \xE0 la place du planning courant (lecture seule) :
  // la cliquer dans l'arbre des versions l'ouvre. Avec
  // setBaseline, on compare ainsi deux versions quelconques.
  // ----------------------------------------------------------------------
  function renderViewBar() {
    var bar = state.viewBar;
    if (!bar) return;
    if (!state.view) { bar.hidden = true; return; }
    bar.querySelector('.pg-view-summary').textContent = t('viewSummary', {
      name: state.view.version.name, date: shortDate(String(state.view.version.frozenAt || '').slice(0, 10))
    });
    bar.hidden = false;
  }

  function setView(detail) {
    if (!state) return;
    var had = !!state.view;
    state.view = detail && detail.version ? detail : null;
    applyEditConfig();
    if (state.board) draw(state.board);
    else renderViewBar();
    if (had && !state.view && state.opts.onStopView) state.opts.onStopView();
  }

  // ----------------------------------------------------------------------
  // Colonnes de gauche (grille DHTMLX) masquables d'un clic, comme dans planner :
  // option native show_grid, m\xE9moris\xE9e dans ce navigateur.
  // ----------------------------------------------------------------------
  function syncGridButton() {
    state.gridBtn.classList.toggle('off', !state.showGrid);
    state.gridBtn.setAttribute('aria-pressed', state.showGrid ? 'true' : 'false');
  }

  function toggleGrid() {
    state.showGrid = !state.showGrid;
    rememberGrid(state.showGrid);
    syncGridButton();
    gantt.config.show_grid = state.showGrid;
    gantt.render();
  }

  // ----------------------------------------------------------------------
  // Chemin critique : recalcul\xE9 \xE0 chaque rendu depuis le board charg\xE9.
  // ----------------------------------------------------------------------
  function syncCriticalButton() {
    if (!state.criticalBtn) return;
    state.criticalBtn.classList.toggle('active', state.showCritical);
    state.criticalBtn.setAttribute('aria-pressed', state.showCritical ? 'true' : 'false');
  }

  function toggleCritical() {
    state.showCritical = !state.showCritical;
    rememberCritical(state.showCritical);
    syncCriticalButton();
    if (state.board) draw(state.board);
  }

  // ----------------------------------------------------------------------
  // Couleur des barres selon un crit\xE8re (colorRows), l\xE9gende sous la barre d'outils.
  // ----------------------------------------------------------------------
  function setColorMode(mode) {
    state.colorMode = COLOR_MODES.indexOf(mode) >= 0 ? mode : 'lot';
    rememberColorMode(state.colorMode);
    if (state.board) draw(state.board);
  }

  function renderLegend(items) {
    state.legendItems = items;
    var el = state.legendEl;
    if (!el) return;
    el.hidden = !items.length;
    el.innerHTML = items.map(function (it) {
      return '<span class="pg-legend-item"><span class="pg-legend-swatch" style="background:' + esc(it.color) + '"></span>' + esc(it.label) + '</span>';
    }).join('');
  }

  // ----------------------------------------------------------------------
  // Vue par niveaux (reprise de planner) : ne garder que les N premiers
  // niveaux, le reste repli\xE9 dans son parent. Pens\xE9e pour un export vers des
  // slides ; retenue d'une visite \xE0 l'autre dans ce navigateur.
  // ----------------------------------------------------------------------
  function levelLabel(n) {
    return n === 1 ? t('levelOne') : t('levelMany', { n: n });
  }

  function renderLevelsPanel() {
    var max = state.mapped ? levelView(state.mapped.rows, 0).maxLevel : 1;
    // Le niveau le plus profond n'est pas propos\xE9 : c'est \xAB Tous \xBB.
    var options = [{ value: 0, text: t('levelsAll'), title: t('levelsAllTitle') }];
    for (var n = 1; n < max; n++) options.push({ value: n, text: String(n), title: levelLabel(n) });
    state.levelsPanel.innerHTML =
      '<div class="pg-pop-label">' + esc(t('levelsLabel')) + '</div>' +
      '<div class="pg-level-choice" role="group" aria-label="' + esc(t('levelsLabel')) + '">' +
        options.map(function (o) {
          var on = o.value === state.level;
          return '<button type="button" class="pg-level' + (on ? ' active' : '') + '" data-pg-action="level" data-level="' + o.value + '" aria-pressed="' + on + '" title="' + esc(o.title) + '">' + esc(o.text) + '</button>';
        }).join('') +
      '</div>' +
      '<p class="pg-pop-hint">' + esc(t('levelsHint')) + '</p>';
  }

  function toggleLevels() {
    if (!state.levelsPanel.hidden) { state.levelsPanel.hidden = true; return; }
    renderLevelsPanel();
    state.levelsPanel.hidden = false;
  }

  function syncLevelBadge() {
    if (!state.levelsBadge) return;
    var shown = state.level !== null && state.level > 0;
    state.levelsBadge.hidden = !shown;
    state.levelsBadge.textContent = shown ? String(state.level) : '';
    state.levelsBadge.parentNode.classList.toggle('active', shown);
  }

  function setLevel(level) {
    state.level = level;
    state.levelPicked = true;
    rememberLevel(level);
    syncLevelBadge();
    // Le panneau reste ouvert pour encha\xEEner les essais avant un export.
    if (state.board) draw(state.board);
    renderLevelsPanel();
  }

  function customLevel() {
    if (state.level === null) return;
    state.level = null;
    rememberLevel(null);
    syncLevelBadge();
    if (!state.levelsPanel.hidden) renderLevelsPanel();
  }

  // ----------------------------------------------------------------------
  // Partager : l'appli construit le lien (projet, vue, filtres) avec les
  // r\xE9glages de ce Gantt ; on le montre pour qu'il reste copiable \xE0 la main.
  // ----------------------------------------------------------------------
  /** R\xE9glages d'affichage en cours ; \`level\` vaut null quand les branches sont repli\xE9es \xE0 la main. */
  function settings() {
    if (!state) return null;
    return { zoom: ZOOM_LEVELS[state.zoom], level: state.level, critical: state.showCritical, grid: state.showGrid, colorBy: state.colorMode };
  }

  function fillShareUrl() {
    var f = state.shareForm.elements;
    f.url.value = state.opts.shareUrl(settings(), f.embed.checked) || '';
  }

  function toggleShareForm() {
    var form = state.shareForm;
    if (!form.hidden) { form.hidden = true; return; }
    fillShareUrl();
    form.hidden = false;
    form.elements.url.focus();
    form.elements.url.select();
  }

  function copyShareUrl() {
    var input = state.shareForm.elements.url;
    var done = function () { if (state) { state.shareForm.hidden = true; notify(t('shareCopied')); } };
    // Repli : dans le cadre d'Apps Script, l'API presse-papiers peut \xEAtre refus\xE9e.
    var fallback = function () {
      input.focus();
      input.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) done(); else notify(t('shareCopyFailed'), true);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(input.value).then(done, fallback);
    else fallback();
  }

  // ----------------------------------------------------------------------
  // Export PNG / PDF (repris de planner) : capture 100 % dans le navigateur
  // (html2canvas, jsPDF), rien n'est envoy\xE9 \xE0 un service tiers. Le Gantt est
  // redessin\xE9 le temps de la capture sur la plage demand\xE9e, en pleine
  // largeur et hauteur, puis remis comme avant.
  // ----------------------------------------------------------------------
  var EXPORT_SCALE = 2; // capture \xE0 2x, nette \xE0 l'impression

  function toggleExportForm() {
    var form = state.exportForm;
    if (!form.hidden) { form.hidden = true; return; }
    var rows = state.mapped ? state.mapped.rows : [];
    var from = '';
    var to = '';
    rows.forEach(function (r) {
      if (r.unscheduled) return;
      var end = r.kind === 'milestone' ? r.start : addDaysIso(r.endExclusive, -1);
      if (!from || r.start < from) from = r.start;
      if (!to || end > to) to = end;
    });
    var today = state.mapped ? state.mapped.today : dateToIso(new Date());
    // Un peu de marge : le nom affich\xE9 \xE0 droite d'un jalon ou d'une barre courte reste dans l'image.
    form.elements.from.value = from ? addDaysIso(from, -2) : today;
    form.elements.to.value = to ? addDaysIso(to, 7) : addDaysIso(today, 30);
    form.hidden = false;
  }

  function jsPdfConstructor() {
    return (window.jspdf && window.jspdf.jsPDF) || null;
  }

  /**
   * Ce que html2canvas ne sait pas dessiner est retrac\xE9 sur le canvas : le
   * losange d'un jalon et son nom (DHTMLX les met dans un parent
   * \`visibility:hidden\`, que html2canvas saute), les halos (box-shadow).
   * Voir planner (drawMilestoneDiamonds_, issue #83). html2canvas laisse sa propre mise \xE0
   * l'\xE9chelle active sur le contexte : on repasse en identit\xE9 pour tracer.
   */
  function drawMissing(canvas, target, scale) {
    var ctx = canvas.getContext('2d');
    var origin = target.getBoundingClientRect();
    var previous = ctx.getTransform();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    try {
      var contents = target.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_task_content');
      for (var i = 0; i < contents.length; i++) {
        var box = contents[i].getBoundingClientRect();
        if (!box.width || !box.height) continue;
        var cx = (box.left - origin.left + box.width / 2) * scale;
        var cy = (box.top - origin.top + box.height / 2) * scale;
        var half = Math.min(box.width, box.height) / 2 * scale;
        ctx.beginPath();
        ctx.moveTo(cx, cy - half);
        ctx.lineTo(cx + half, cy);
        ctx.lineTo(cx, cy + half);
        ctx.lineTo(cx - half, cy);
        ctx.closePath();
        ctx.fillStyle = window.getComputedStyle(contents[i]).backgroundColor;
        ctx.fill();
      }
      // Ni box-shadow ni outline ne passent : halo du chemin critique et cadre
      // du conflit retrac\xE9s autour des barres (le rouge du conflit par-dessus).
      [['.gantt_task_line.pg-critical:not(.gantt_milestone)', '#f5a524', 3], ['.gantt_task_line.pg-conflict:not(.gantt_milestone)', '#c9372c', 2]].forEach(function (spec) {
        var bars = target.querySelectorAll(spec[0]);
        for (var k = 0; k < bars.length; k++) {
          var bb = bars[k].getBoundingClientRect();
          if (!bb.width) continue;
          ctx.strokeStyle = spec[1];
          ctx.lineWidth = spec[2] * scale;
          var pad = (spec[2] / 2 + 1) * scale;
          ctx.strokeRect((bb.left - origin.left) * scale - pad, (bb.top - origin.top) * scale - pad, bb.width * scale + 2 * pad, bb.height * scale + 2 * pad);
        }
      });
      // Le nom \xE0 droite du jalon est dans le m\xEAme parent cach\xE9 : retrac\xE9 aussi.
      var labels = target.querySelectorAll('.gantt_task_line.gantt_milestone .gantt_side_content.gantt_right');
      for (var j = 0; j < labels.length; j++) {
        var text = labels[j].textContent;
        var lb = labels[j].getBoundingClientRect();
        if (!text || !lb.width) continue;
        var cs = window.getComputedStyle(labels[j]);
        ctx.font = cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * scale) + 'px ' + cs.fontFamily;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, (lb.left - origin.left + (parseFloat(cs.paddingLeft) || 0)) * scale, (lb.top - origin.top + lb.height / 2) * scale);
      }
    } finally {
      ctx.setTransform(previous);
    }
  }

  function renderToCanvas(fromIso, toIso) {
    var chart = state.chart;
    var prevStart = gantt.config.start_date;
    var prevEnd = gantt.config.end_date;
    var scroll = gantt.getScrollState();
    gantt.config.start_date = isoToDate(fromIso);
    gantt.config.end_date = isoToDate(addDaysIso(toIso, 1)); // fin exclusive pour DHTMLX
    gantt.render();
    var width = (gantt.config.show_grid ? gantt.config.grid_width || 0 : 0) + gantt.posFromDate(gantt.config.end_date) - gantt.posFromDate(gantt.config.start_date) + 20;
    var height = gantt.config.scale_height + gantt.getRowTop(gantt.getVisibleTaskCount()) + gantt.config.row_height;
    // Le Gantt sort de la page le temps de la capture, \xE0 sa taille r\xE9elle :
    // aucun parent ne le rogne et il n'a plus de barre de d\xE9filement.
    state.container.classList.add('pg-exporting');
    chart.style.width = width + 'px';
    chart.style.height = height + 'px';
    gantt.setSizes();
    gantt.render();

    var restore = function () {
      state.container.classList.remove('pg-exporting');
      chart.style.width = '';
      chart.style.height = '';
      gantt.config.start_date = prevStart;
      gantt.config.end_date = prevEnd;
      gantt.setSizes();
      gantt.render();
      gantt.scrollTo(scroll.x, scroll.y);
    };
    // Laisse DHTMLX finir de recalculer sa mise en page avant la capture.
    return new Promise(function (resolve) { setTimeout(resolve, 80); })
      .then(function () { return window.html2canvas(chart, { backgroundColor: '#ffffff', scale: EXPORT_SCALE, logging: false }); })
      .then(function (canvas) {
        drawMissing(canvas, chart, EXPORT_SCALE);
        restore();
        return withLegend(canvas, state.legendItems || [], EXPORT_SCALE);
      }, function (err) {
        restore();
        throw err;
      });
  }

  /** L\xE9gende des couleurs (hors mode \xAB lot \xBB) ajout\xE9e sous la capture, pour qu'une slide se lise seule. */
  function withLegend(canvas, items, scale) {
    if (!items.length) return canvas;
    var font = '600 ' + 12 * scale + 'px sans-serif';
    var pad = 10 * scale;
    var swatch = 12 * scale;
    var lineH = 22 * scale;
    var measure = document.createElement('canvas').getContext('2d');
    measure.font = font;
    // \xC9l\xE9ments pos\xE9s de gauche \xE0 droite, \xE0 la ligne quand la largeur est atteinte.
    var x = pad;
    var lines = 1;
    var placed = items.map(function (it) {
      var w = swatch + 6 * scale + measure.measureText(it.label).width + 16 * scale;
      if (x + w > canvas.width - pad && x > pad) { x = pad; lines++; }
      var at = { item: it, x: x, line: lines - 1 };
      x += w;
      return at;
    });
    var out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + lines * lineH + pad;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    ctx.font = font;
    ctx.textBaseline = 'middle';
    placed.forEach(function (p) {
      var y = canvas.height + pad / 2 + p.line * lineH + lineH / 2;
      ctx.fillStyle = p.item.color;
      ctx.fillRect(p.x, y - swatch / 2, swatch, swatch);
      ctx.fillStyle = '#44546f';
      ctx.fillText(p.item.label, p.x + swatch + 6 * scale, y);
    });
    return out;
  }

  function download(href, filename) {
    var a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function exportChart(fromIso, toIso, format) {
    if (typeof window.html2canvas !== 'function') { notify(t('exportNoLib', { lib: 'html2canvas' })); return; }
    if (format === 'pdf' && !jsPdfConstructor()) { notify(t('exportNoLib', { lib: 'jsPDF' })); return; }
    notify(t('exportRunning'));
    var project = state.board && state.board.project;
    var name = (project && project.code ? project.code + '_' : '') + 'planning_' + fromIso + '_' + toIso;
    renderToCanvas(fromIso, toIso).then(function (canvas) {
      if (format === 'pdf') {
        // Une seule page aux proportions du planning, en points \xE0 la taille d'\xE9cran.
        var w = canvas.width / EXPORT_SCALE;
        var h = canvas.height / EXPORT_SCALE;
        var JsPdf = jsPdfConstructor();
        var pdf = new JsPdf({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'pt', format: [w, h], compress: true });
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, w, h);
        pdf.save(name + '.pdf');
        if (state) notify(t('exportDone'));
        return;
      }
      canvas.toBlob(function (blob) {
        var url = URL.createObjectURL(blob);
        download(url, name + '.png');
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        if (state) notify(t('exportDone'));
      }, 'image/png');
    }).catch(function (err) {
      if (state) notify(t('exportFailed') + (err && err.message || err));
    });
  }

  root.ProjectsGantt = { mount: mount, render: render, unmount: unmount, setBaseline: setBaseline, setView: setView, settings: settings,
    side: function () { return state ? state.side : null; },
    showTask: function (id) {
      if (!state || !gantt.isTaskExists(id)) return false;
      gantt.showTask(id);
      gantt.selectTask(id);
      return true;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;

  var network_default = "/* Vue \xAB Graphe \xBB de projects : voir network.js. Les boutons reprennent ceux\n   du Gantt (pg-btn, gantt.css) ; les classes propres \xE0 la vue commencent par pn-. */\n\n.network-view:not([hidden]) {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.pn-root {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  flex: 1;\n  min-height: 0;\n  height: 100%;\n}\n\n.pn-toolbar { flex-wrap: wrap; }\n.pn-stats { font-size: 12px; font-weight: 600; color: #626f86; }\n.pn-legend { margin-left: auto; display: inline-flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: #626f86; }\n.pn-legend > span { display: inline-flex; align-items: center; gap: 6px; }\n.pn-legend > span[hidden] { display: none; }\n.pn-swatch { display: inline-block; width: 18px; height: 0; border-top: 3px solid #e34948; }\n.pn-swatch-parent { border-top: 2px dashed #8590a2; }\n.pn-swatch-context { width: 14px; height: 10px; border: 2px solid #c1c7d0; border-radius: 3px; background: #f7f8f9; }\n\n.pn-canvas { flex: 1; min-height: 360px; background: #fafbfc; }\n\n.pn-message {\n  position: absolute;\n  inset: 60px 0 auto 0;\n  text-align: center;\n  color: #626f86;\n  font-size: 14px;\n  pointer-events: none;\n}\n\n/* Infobulle de vis-network */\n.pn-root div.vis-tooltip {\n  white-space: pre-line;\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  background: #172b4d;\n  color: #fff;\n  border: 0;\n  border-radius: 6px;\n  padding: 6px 8px;\n  max-width: 280px;\n}\n\n/* Mode \xAB Tracer un lien \xBB */\n.pn-notice { margin-left: 0; }\n.pn-draw-hint {\n  position: absolute;\n  left: 50%;\n  bottom: 16px;\n  transform: translateX(-50%);\n  padding: 6px 12px;\n  border-radius: 6px;\n  background: #172b4d;\n  color: #fff;\n  font-size: 12px;\n  font-weight: 600;\n  pointer-events: none;\n}\n.pn-draw-hint[hidden] { display: none; }\n\n/* R\xE9glage \xAB Regrouper \xBB gris\xE9 en disposition Libre */\n.pn-root .pn-disabled { opacity: 0.55; }\n";

  var network_default2 = `// Vue \xAB Graphe \xBB de projects : les d\xE9pendances entre t\xE2ches, \xE0 la mani\xE8re du
// Diagramme r\xE9seau de MS Project. Seule \xE9criture : \xAB Tracer un lien \xBB (glisser
// d'un n\u0153ud \xE0 l'autre) ; un lien se modifie ou se retire dans la fiche ou le
// Gantt (D-031, D-035). Contrat avec client.js :
//
//   window.ProjectsNetwork.mount(container, {
//     lang,                  // 'fr' | 'en'
//     canEdit,               // montre \xAB Tracer un lien \xBB
//     onOpen(id, opts)       // ouvre la fiche ; opts.deps : sur ses d\xE9pendances (clic sur une fl\xE8che)
//     onLink(id, deps)       // \xE9crit la colonne dependencies de id (Promise)
//   });
//   window.ProjectsNetwork.render(board, keep);  // keep = {id: true} des t\xE2ches trouv\xE9es par
//                                                //   les filtres, null sans filtre
//   window.ProjectsNetwork.unmount();
//
// R\xE8gles :
// - un n\u0153ud par t\xE2che \xAB Au planning \xBB sans enfant au planning (une feuille du
//   Gantt) ; les t\xE2ches parentes ne sont pas des n\u0153uds, comme dans MS Project
//   par d\xE9faut. Un lien pos\xE9 sur une t\xE2che parente part de ses derni\xE8res
//   feuilles (celles sans suivante dans la branche) et arrive sur ses
//   premi\xE8res ; il est trac\xE9 en pointill\xE9 ;
// - colonnes de gauche \xE0 droite par rang de d\xE9pendance (le plus long chemin
//   depuis une t\xE2che sans pr\xE9c\xE9dente). Disposition calcul\xE9e ici, pas par
//   vis-network : elle est stable d'un rendu \xE0 l'autre et test\xE9e ;
//   un r\xE9glage \xAB Disposition : Libre \xBB laisse la physique de vis-network placer
//   les n\u0153uds (en partant des rangs) et permet de les d\xE9placer \xE0 la souris ;
// - chemin critique en rouge, calcul\xE9 par le Gantt (ProjectsGanttMap.computeCriticalPath) ;
// - avec un filtre, les t\xE2ches trouv\xE9es sont montr\xE9es, plus leurs pr\xE9c\xE9dentes
//   et suivantes directes en gris\xE9, pour que les cha\xEEnes ne paraissent pas cass\xE9es ;
// - les t\xE2ches sans pr\xE9c\xE9dente ou sans suivante (\xAB extr\xE9mit\xE9s ouvertes \xBB) sont
//   compt\xE9es : ce sont elles qui faussent le chemin critique.
//
// La biblioth\xE8que de dessin (vis-network, version fig\xE9e ci-dessous) n'est
// charg\xE9e qu'\xE0 la premi\xE8re ouverture de la vue, depuis jsDelivr puis unpkg en
// secours, comme DHTMLX pour le Gantt.
//
// La premi\xE8re partie (ProjectsNetworkMap) est pure, pour \xEAtre test\xE9e hors
// navigateur (network-map.test.ts). Ce fichier est ins\xE9r\xE9 tel quel dans la
// page (loader "text" d'esbuild), il n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : lignes du Gantt -> n\u0153uds et liens du graphe.
  // ======================================================================

  var LINK_TYPES = ['FS', 'SS', 'FF', 'SF']; // m\xEAme ordre que gantt.js (type DHTMLX '0' \u2026 '3')
  var COL_WIDTH = 250;
  var ROW_HEIGHT = 96;
  var LOOSE_COLUMNS = 4; // t\xE2ches sans aucun lien : rang\xE9es en grille sous le graphe
  // Regroupement par t\xE2che parente (en pixels, centres des n\u0153uds) : place du titre
  // d'un cadre au-dessus de son contenu, marge par niveau d'embo\xEEtement, demi-taille d'un n\u0153ud.
  var GROUP_HEAD = 34;
  var GROUP_PAD = 14;
  var NODE_HALF_WIDTH = 105;
  var NODE_HALF_HEIGHT = 36;

  var STRINGS = {
    fr: {
      fit: 'Ajuster',
      fitTitle: 'Voir tout le graphe',
      openEnds: 'Extr\xE9mit\xE9s ouvertes',
      openEndsTitle: 'Entourer les t\xE2ches sans pr\xE9c\xE9dente ou sans suivante',
      layout: 'Disposition',
      layoutTitle: 'Rangs : colonnes dans l\\'ordre des d\xE9pendances. Libre : les n\u0153uds se placent d\\'eux-m\xEAmes et se d\xE9placent \xE0 la souris',
      layoutRanks: 'Rangs',
      group: 'Regrouper',
      groupTitle: 'Range les t\xE2ches de chaque t\xE2che parente dans une bande \xE0 son nom (disposition Rangs). Un clic sur le nom ouvre sa fiche',
      groupFreeTitle: 'Le regroupement ne s\\'applique qu\\'en disposition Rangs',
      groupNone: 'Aucun',
      group1: 'Niveau 1',
      group2: 'Niveaux 1 et 2',
      group3: 'Niveaux 1 \xE0 3',
      layoutFree: 'Libre',
      exportPng: 'Image PNG',
      exportTitle: 'Enregistrer le graphe affich\xE9 en image PNG',
      stats: '{tasks} t\xE2che(s) \xB7 {links} lien(s)',
      critical: '{count} sur le chemin critique',
      noCritical: 'aucune t\xE2che critique montr\xE9e',
      noPred: '{count} sans pr\xE9c\xE9dente',
      noSucc: '{count} sans suivante',
      loose: '{count} sans lien',
      legendCritical: 'Chemin critique',
      legendParent: 'Lien pos\xE9 sur une t\xE2che parente',
      legendContext: 'Hors filtre (pr\xE9c\xE9dente ou suivante)',
      empty: 'Aucune t\xE2che au planning. Cochez \xAB Au planning \xBB sur des cartes pour les voir ici.',
      loading: 'Chargement du graphe\u2026',
      unavailable: 'Le graphe n\\'a pas pu se charger (biblioth\xE8que bloqu\xE9e ?).',
      undated: 'non dat\xE9e',
      days: '{n} j',
      milestone: 'Jalon',
      tipNoPred: 'Aucune t\xE2che pr\xE9c\xE9dente',
      tipNoSucc: 'Aucune t\xE2che suivante',
      tipCritical: 'Sur le chemin critique',
      tipOpen: 'Cliquer pour ouvrir la fiche',
      tipViaParent: 'Lien pos\xE9 sur la t\xE2che parente {parents} : il relie ses premi\xE8res ou derni\xE8res sous-t\xE2ches.',
      tipViaParents: 'Lien pos\xE9 entre les t\xE2ches parentes {parents} : il relie leurs derni\xE8res et premi\xE8res sous-t\xE2ches.',
      tipEdgeOpen: 'Cliquer pour ouvrir ce lien dans la fiche de {task}',
      draw: 'Tracer un lien',
      drawTitle: 'Glisser d\\'une t\xE2che vers sa t\xE2che suivante pour les lier. Les liens se modifient ou se retirent dans la fiche (clic sur une fl\xE8che)',
      drawHint: 'Glissez d\\'une t\xE2che vers sa suivante \xB7 \xC9chap pour arr\xEAter',
      linkAdd: 'Ajouter le lien',
      linkDuplicate: 'Ces deux t\xE2ches sont d\xE9j\xE0 li\xE9es.',
      linkFailed: 'Le lien n\\'a pas \xE9t\xE9 enregistr\xE9 : {message}'
    },
    en: {
      fit: 'Fit',
      fitTitle: 'Show the whole graph',
      openEnds: 'Open ends',
      openEndsTitle: 'Circle tasks with no predecessor or no successor',
      layout: 'Layout',
      layoutTitle: 'Ranks: columns in dependency order. Free: nodes settle by themselves and can be dragged',
      layoutRanks: 'Ranks',
      group: 'Group',
      groupTitle: 'Put the tasks of each parent task in a band with its name (Ranks layout). Click the name to open its card',
      groupFreeTitle: 'Grouping only applies to the Ranks layout',
      groupNone: 'None',
      group1: 'Level 1',
      group2: 'Levels 1 and 2',
      group3: 'Levels 1 to 3',
      layoutFree: 'Free',
      exportPng: 'PNG image',
      exportTitle: 'Save the graph as shown as a PNG image',
      stats: '{tasks} task(s) \xB7 {links} link(s)',
      critical: '{count} on the critical path',
      noCritical: 'no critical task shown',
      noPred: '{count} with no predecessor',
      noSucc: '{count} with no successor',
      loose: '{count} with no link',
      legendCritical: 'Critical path',
      legendParent: 'Link set on a parent task',
      legendContext: 'Outside the filter (predecessor or successor)',
      empty: 'No task in the planning. Tick "In planning" on cards to see them here.',
      loading: 'Loading the graph\u2026',
      unavailable: 'The graph could not load (library blocked?).',
      undated: 'no dates',
      days: '{n} d',
      milestone: 'Milestone',
      tipNoPred: 'No predecessor',
      tipNoSucc: 'No successor',
      tipCritical: 'On the critical path',
      tipOpen: 'Click to open the card',
      tipViaParent: 'Link set on the parent task {parents}: it joins its first or last subtasks.',
      tipViaParents: 'Link set between the parent tasks {parents}: it joins their last and first subtasks.',
      tipEdgeOpen: 'Click to open this link in the card of {task}',
      draw: 'Draw a link',
      drawTitle: 'Drag from a task to its successor to link them. Links are changed or removed in the card (click an arrow)',
      drawHint: 'Drag from a task to its successor \xB7 Esc to stop',
      linkAdd: 'Add the link',
      linkDuplicate: 'These two tasks are already linked.',
      linkFailed: 'The link was not saved: {message}'
    }
  };

  function translate(lang, key, vars) {
    var s = (STRINGS[lang] || STRINGS.fr)[key] || STRINGS.fr[key] || key;
    Object.keys(vars || {}).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  function linkLabel(type, lag) {
    var t = LINK_TYPES[Number(type)] || 'FS';
    lag = Math.round(Number(lag) || 0);
    if (t === 'FS' && !lag) return '';
    return t + (lag ? (lag > 0 ? '+' : '') + lag : '');
  }

  /**
   * mapped : sortie de ProjectsGanttMap.mapBoard ; critical : sortie de
   * computeCriticalPath (ou null) ; keep : {id: true} des t\xE2ches trouv\xE9es
   * par les filtres, null sans filtre ; opts.groupDepth : 0 (d\xE9faut), ou nombre de
   * niveaux de t\xE2ches parentes dont les feuilles sont regroup\xE9es en bandes.
   *
   * Renvoie { nodes, edges, groups, stats } :
   * - nodes : { id, row, rank, x, y, critical, context, noPred, noSucc, loose } ;
   * - edges : { id, from, to, label, critical, viaParent, linkFrom, linkTo, fromParent, toParent }
   *   (linkFrom / linkTo : titres des t\xE2ches du lien pos\xE9, parentes comprises) ;
   * - groups : cadres des t\xE2ches parentes, du plus large au plus imbriqu\xE9 :
   *   { id, title, depth (1 = niveau 1), color, tasks, x, y, width, height } ;
   * - stats : { tasks, links, noPred, noSucc, loose } sur les t\xE2ches montr\xE9es.
   * Les extr\xE9mit\xE9s ouvertes sont jug\xE9es sur tous les liens, filtre ou non.
   */
  function buildNetwork(mapped, critical, keep, opts) {
    var rows = (mapped && mapped.rows) || [];
    var links = (mapped && mapped.links) || [];
    var byId = {};
    var kids = {};
    rows.forEach(function (r) {
      byId[r.id] = r;
      if (r.parent) (kids[r.parent] = kids[r.parent] || []).push(r.id);
    });
    var isLeaf = function (id) { return !!byId[id] && !(kids[id] && kids[id].length); };
    var leaves = rows.filter(function (r) { return isLeaf(r.id); });

    var leavesOf = function (id) {
      var out = [];
      var stack = [id];
      var seen = {};
      while (stack.length) {
        var cur = stack.pop();
        if (seen[cur]) continue;
        seen[cur] = true;
        if (isLeaf(cur)) out.push(cur);
        else Array.prototype.push.apply(stack, kids[cur] || []);
      }
      return out;
    };

    // Premi\xE8res (ou derni\xE8res) feuilles d'une branche : celles sans pr\xE9c\xE9dente
    // (ou sans suivante) dans la branche elle-m\xEAme.
    var ends = function (id, hasLink) {
      var all = leavesOf(id);
      var inBranch = {};
      all.forEach(function (x) { inBranch[x] = true; });
      var inside = function (x) {
        return links.some(function (l) {
          return hasLink === 'succ' ? l.source === x && inBranch[l.target] : l.target === x && inBranch[l.source];
        });
      };
      var picked = all.filter(function (x) { return !inside(x); });
      return picked.length ? picked : all; // boucle dans la branche : toutes
    };

    // Liens d\xE9pli\xE9s jusqu'aux feuilles, sans doublon.
    var edges = [];
    var edgeKey = {};
    links.forEach(function (l) {
      if (!byId[l.source] || !byId[l.target]) return;
      var viaParent = !isLeaf(l.source) || !isLeaf(l.target);
      var froms = isLeaf(l.source) ? [l.source] : ends(l.source, 'succ');
      var tos = isLeaf(l.target) ? [l.target] : ends(l.target, 'pred');
      froms.forEach(function (a) {
        tos.forEach(function (b) {
          if (a === b || edgeKey[a + '>' + b]) return;
          edgeKey[a + '>' + b] = true;
          edges.push({
            id: a + '__' + b,
            from: a,
            to: b,
            label: linkLabel(l.type, l.lag),
            critical: !!(critical && critical.links && critical.links[l.id] && critical.tasks[a] && critical.tasks[b]),
            viaParent: viaParent,
            // Le lien tel qu'il est pos\xE9 (une t\xE2che parente pour un lien en pointill\xE9) : pour l'infobulle.
            linkFrom: byId[l.source].text,
            linkTo: byId[l.target].text,
            linkTarget: l.target, // la t\xE2che qui porte le lien : sa fiche le montre et le modifie
            fromParent: !isLeaf(l.source),
            toParent: !isLeaf(l.target)
          });
        });
      });
    });

    var preds = {};
    var succs = {};
    edges.forEach(function (e) {
      (preds[e.to] = preds[e.to] || []).push(e.from);
      (succs[e.from] = succs[e.from] || []).push(e.to);
    });

    // T\xE2ches montr\xE9es : trouv\xE9es par le filtre (elles, ou une t\xE2che parente
    // trouv\xE9e), puis leurs voisines directes en contexte.
    var shown = {};
    var context = {};
    var matched = function (id) {
      for (var p = id; p && byId[p]; p = byId[p].parent) if (keep[p]) return true;
      return false;
    };
    leaves.forEach(function (r) { if (!keep || matched(r.id)) shown[r.id] = true; });
    if (keep) {
      Object.keys(shown).forEach(function (id) {
        (preds[id] || []).concat(succs[id] || []).forEach(function (n) {
          if (!shown[n]) context[n] = true;
        });
      });
      Object.keys(context).forEach(function (id) { shown[id] = true; });
    }
    var shownEdges = edges.filter(function (e) {
      // Deux voisines en contexte ne sont pas reli\xE9es entre elles : ce lien sort du filtre.
      return shown[e.from] && shown[e.to] && !(context[e.from] && context[e.to]);
    });

    // Rang : plus long chemin depuis une t\xE2che sans pr\xE9c\xE9dente (liens montr\xE9s).
    var shownPreds = {};
    var shownSuccs = {};
    shownEdges.forEach(function (e) {
      (shownPreds[e.to] = shownPreds[e.to] || []).push(e.from);
      (shownSuccs[e.from] = shownSuccs[e.from] || []).push(e.to);
    });
    var rank = {};
    var onStack = {};
    var rankOf = function (id) {
      if (rank[id] !== undefined) return rank[id];
      if (onStack[id]) return 0; // boucle (le Gantt les refuse) : coup\xE9e
      onStack[id] = true;
      var r = 0;
      (shownPreds[id] || []).forEach(function (p) { r = Math.max(r, rankOf(p) + 1); });
      delete onStack[id];
      rank[id] = r;
      return r;
    };

    var order = {};
    leaves.forEach(function (r, i) { order[r.id] = i; }); // ordre du Gantt : les lots restent group\xE9s
    var linked = leaves.filter(function (r) { return shown[r.id] && (shownPreds[r.id] || shownSuccs[r.id]); });
    var loose = leaves.filter(function (r) { return shown[r.id] && !shownPreds[r.id] && !shownSuccs[r.id]; });
    linked.forEach(function (r) { rankOf(r.id); });

    var columns = [];
    linked.forEach(function (r) { (columns[rank[r.id]] = columns[rank[r.id]] || []).push(r.id); });
    for (var c = 0; c < columns.length; c++) if (!columns[c]) columns[c] = [];

    // Ordre dans chaque colonne : moyenne des positions des voisines (barycentre),
    // de gauche \xE0 droite puis de droite \xE0 gauche, deux fois. \xC0 \xE9galit\xE9, l'ordre du Gantt.
    var pos = {};
    columns.forEach(function (col) { col.sort(function (a, b) { return order[a] - order[b]; }); });
    var place = function (col) { col.forEach(function (id, i) { pos[id] = i; }); };
    columns.forEach(place);
    var bary = function (id, neighbours) {
      var list = (neighbours[id] || []).filter(function (n) { return pos[n] !== undefined; });
      if (!list.length) return null;
      return list.reduce(function (s, n) { return s + pos[n]; }, 0) / list.length;
    };
    var sweep = function (col, neighbours) {
      var key = {};
      col.forEach(function (id) { var b = bary(id, neighbours); key[id] = b === null ? pos[id] : b; });
      col.sort(function (a, b) { return key[a] - key[b] || order[a] - order[b]; });
      place(col);
    };
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 1; i < columns.length; i++) sweep(columns[i], shownPreds);
      for (var j = columns.length - 2; j >= 0; j--) sweep(columns[j], shownSuccs);
    }

    var nodes = [];
    var nodeOf = function (id, x, y) {
      return {
        id: id,
        row: byId[id],
        rank: rank[id] !== undefined ? rank[id] : -1,
        x: x,
        y: y,
        critical: !!(critical && critical.tasks && critical.tasks[id]),
        context: !!context[id],
        noPred: !preds[id],
        noSucc: !succs[id],
        loose: !preds[id] && !succs[id]
      };
    };
    var width = Math.max(LOOSE_COLUMNS, columns.length);

    // Hauteur dans un ensemble de feuilles (tout le graphe, ou une bande) : chaque n\u0153ud
    // au plus pr\xE8s de ses pr\xE9c\xE9dentes du m\xEAme ensemble, sans chevaucher le n\u0153ud du
    // dessus ; une cha\xEEne simple reste donc sur une seule ligne. Les t\xE2ches sans lien
    // suivent en grille. Renvoie le nombre de lignes occup\xE9es.
    var placeRows = function (ids, top, looseGap) {
      var inSet = {};
      ids.forEach(function (id) { inSet[id] = true; });
      var level = {};
      var maxLevel = -1;
      columns.forEach(function (col) {
        var floor = -1;
        col.forEach(function (id) {
          if (!inSet[id]) return;
          var ps = (shownPreds[id] || []).filter(function (p) { return level[p] !== undefined; });
          var wish = ps.length ? Math.round(ps.reduce(function (s, p) { return s + level[p]; }, 0) / ps.length) : floor + 1;
          level[id] = Math.max(floor + 1, wish);
          floor = level[id];
          if (floor > maxLevel) maxLevel = floor;
        });
      });
      linked.forEach(function (r) { if (inSet[r.id]) nodes.push(nodeOf(r.id, rank[r.id] * COL_WIDTH, top + level[r.id] * ROW_HEIGHT)); });
      var mineLoose = loose.filter(function (r) { return inSet[r.id]; });
      var looseTop = maxLevel + 1 + (maxLevel >= 0 ? looseGap : 0);
      mineLoose.forEach(function (r, k) {
        nodes.push(nodeOf(r.id, (k % width) * COL_WIDTH, top + (looseTop + Math.floor(k / width)) * ROW_HEIGHT));
      });
      return mineLoose.length ? looseTop + Math.ceil(mineLoose.length / width) : maxLevel + 1;
    };

    var groups = [];
    var groupDepth = Math.max(0, Math.min(3, Math.round(Number(opts && opts.groupDepth) || 0)));
    var allShown = linked.concat(loose).map(function (r) { return r.id; });
    if (!groupDepth) {
      placeRows(allShown, 0, 1); // une ligne vide avant les t\xE2ches sans lien, rang\xE9es \xE0 part
    } else {
      // Bandes par t\xE2che parente : les feuilles d'un m\xEAme parent (niveau 1, puis 2\u2026)
      // occupent des lignes qui se suivent, dans l'ordre du Gantt ; les colonnes restent
      // celles des rangs. Les cadres se calculent en pixels, au centre des n\u0153uds.
      var ancestors = {};
      var chainOf = function (id) {
        if (ancestors[id]) return ancestors[id];
        var chain = [];
        for (var p = byId[id] && byId[id].parent; p && byId[p]; p = byId[p].parent) chain.unshift(p);
        ancestors[id] = chain;
        return chain;
      };
      var minOrder = function (ids) { return Math.min.apply(null, ids.map(function (id) { return order[id]; })); };
      var layout = function (ids, d, top) { // renvoie le bas (centre de la derni\xE8re ligne)
        if (d >= groupDepth) {
          var used = placeRows(ids, top, 0);
          return top + Math.max(0, used - 1) * ROW_HEIGHT;
        }
        var chunks = {};
        var keys = [];
        ids.forEach(function (id) {
          var key = chainOf(id)[d] || '';
          if (!chunks[key]) { chunks[key] = []; keys.push(key); }
          chunks[key].push(id);
        });
        keys.sort(function (a, b) { return minOrder(chunks[a]) - minOrder(chunks[b]); });
        var cursor = top;
        var bottom = top;
        keys.forEach(function (key, i) {
          if (i) cursor = bottom + ROW_HEIGHT + 2 * GROUP_PAD * (groupDepth - d); // sous la bande pr\xE9c\xE9dente, cadres compris
          if (!key) { bottom = layout(chunks[key], groupDepth, cursor); return; }
          var group = { id: key, title: byId[key].text, depth: d, color: byId[key].color || '', members: chunks[key], top: cursor };
          groups.push(group);
          bottom = layout(chunks[key], d + 1, cursor + GROUP_HEAD);
          group.bottom = bottom;
        });
        return bottom;
      };
      layout(allShown, 0, 0);
      // Cadres : du premier au dernier n\u0153ud, plus une marge par niveau d'embo\xEEtement
      // (un cadre de niveau 1 entoure ceux de niveau 2).
      var xs = {};
      nodes.forEach(function (n) { xs[n.id] = n.x; });
      groups.forEach(function (g) {
        var inner = groupDepth - g.depth;
        var minX = Math.min.apply(null, g.members.map(function (id) { return xs[id]; }));
        var maxX = Math.max.apply(null, g.members.map(function (id) { return xs[id]; }));
        var pad = NODE_HALF_WIDTH + GROUP_PAD * inner;
        var headTop = g.top - NODE_HALF_HEIGHT; // chaque niveau d\xE9cale son contenu de GROUP_HEAD
        groups[groups.indexOf(g)] = {
          id: g.id,
          title: g.title,
          depth: g.depth + 1,
          color: g.color,
          tasks: g.members.length,
          x: minX - pad,
          y: headTop,
          width: maxX - minX + 2 * pad,
          height: g.bottom + NODE_HALF_HEIGHT + GROUP_PAD * inner - headTop
        };
      });
    }

    var mine = nodes.filter(function (n) { return !n.context; });
    return {
      nodes: nodes,
      edges: shownEdges,
      groups: groups,
      stats: {
        tasks: mine.length,
        links: shownEdges.length,
        noPred: mine.filter(function (n) { return n.noPred && !n.loose; }).length,
        noSucc: mine.filter(function (n) { return n.noSucc && !n.loose; }).length,
        loose: mine.filter(function (n) { return n.loose; }).length,
        critical: mine.filter(function (n) { return n.critical; }).length
      }
    };
  }

  function shortDate(iso) {
    var m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] : '';
  }

  /**
   * Neutralise ce que le mode \xAB html \xBB des libell\xE9s de vis-network lirait comme
   * balise (<b>, <i>, <code> et leurs fermetures) : une espace sans largeur apr\xE8s
   * le \xAB < \xBB. Ses entit\xE9s (&lt;, &amp;) ne sont pas d\xE9cod\xE9es en 10.1.2, on n'en
   * met donc pas ; un \xAB < \xBB ou un \xAB & \xBB isol\xE9 s'affiche tel quel.
   */
  function escLabel(s) {
    return String(s == null ? '' : s).replace(/<(?=\\/?(?:b|i|code)>)/gi, '<\\u200b');
  }

  function cut(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n - 1) + '\u2026' : s;
  }

  /** Texte du n\u0153ud : titre, dates et dur\xE9e, responsable et avancement. */
  function nodeLabel(node, lang) {
    var r = node.row;
    var lines = [];
    lines.push('<b>' + (r.kind === 'milestone' ? '\u25C6 ' : '') + escLabel(cut(r.text, 60)) + '</b>');
    if (r.unscheduled) lines.push('<i>' + escLabel(translate(lang, 'undated')) + '</i>');
    else if (r.kind === 'milestone') lines.push(shortDate(r.start));
    else {
      var end = r.endExclusive ? new Date(Date.parse(r.endExclusive + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10) : r.start;
      lines.push(shortDate(r.start) + ' \u2192 ' + shortDate(end) + ' \xB7 ' + translate(lang, 'days', { n: r.days }));
    }
    var who = (r.owners || [])[0] || '';
    var bits = [];
    if (who) bits.push(escLabel(cut(who, 24)));
    if (r.kind !== 'milestone') bits.push((Number(r.progress) || 0) + ' %');
    if (bits.length) lines.push(bits.join(' \xB7 '));
    return lines.join('\\n');
  }

  /** Infobulle (texte brut). */
  function nodeTip(node, lang) {
    var out = [node.row.text];
    if (node.row.kind === 'milestone') out.push(translate(lang, 'milestone'));
    if (node.critical) out.push(translate(lang, 'tipCritical'));
    if (node.noPred) out.push(translate(lang, 'tipNoPred'));
    if (node.noSucc) out.push(translate(lang, 'tipNoSucc'));
    out.push(translate(lang, 'tipOpen'));
    return out.join('\\n');
  }

  /**
   * Infobulle d'un lien (texte brut). Un lien en pointill\xE9 n'existe pas tel quel :
   * il vient d'un lien pos\xE9 sur une t\xE2che parente, qu'on nomme. Un clic ouvre la
   * fiche de la t\xE2che qui porte le lien (la suivante), o\xF9 il se modifie.
   */
  function edgeTip(edge, lang) {
    var q = function (s) { return '\xAB ' + s + ' \xBB'; };
    var out = [q(edge.linkFrom) + ' \u2192 ' + q(edge.linkTo) + (edge.label ? ' \xB7 ' + edge.label : '')];
    if (edge.viaParent) {
      var parents = [];
      if (edge.fromParent) parents.push(q(edge.linkFrom));
      if (edge.toParent) parents.push(q(edge.linkTo));
      out.push(translate(lang, parents.length > 1 ? 'tipViaParents' : 'tipViaParent', { parents: parents.join(', ') }));
    }
    out.push(translate(lang, 'tipEdgeOpen', { task: q(edge.linkTo) }));
    return out.join('\\n');
  }

  /**
   * Chemin critique calcul\xE9 comme le Gantt l'affiche : avec un filtre, sur les
   * seules t\xE2ches trouv\xE9es et leurs anc\xEAtres (ce que montre le Gantt filtr\xE9),
   * plus les descendantes d'une t\xE2che parente trouv\xE9e, que le graphe montre.
   * Calcul\xE9 sur tout le projet, une t\xE2che masqu\xE9e qui finit plus tard prenait le
   * chemin critique pour elle, et le graphe filtr\xE9 n'en montrait aucun.
   */
  function criticalFor(board, keep) {
    var G = root.ProjectsGanttMap;
    var tasks = (board && board.tasks) || [];
    if (keep) {
      var byId = {};
      tasks.forEach(function (t) { byId[t.id] = t; });
      var shown = {};
      var under = function (id) { // la t\xE2che ou l'un de ses anc\xEAtres est trouv\xE9
        var seen = {};
        for (var p = id; p && byId[p] && !seen[p]; p = byId[p].parentId) { if (keep[p]) return true; seen[p] = true; }
        return false;
      };
      tasks.forEach(function (t) {
        if (!under(t.id)) return;
        var seen = {};
        for (var p = t.id; p && byId[p] && !seen[p]; p = byId[p].parentId) { seen[p] = true; shown[p] = true; }
      });
      board = Object.assign({}, board, { tasks: tasks.filter(function (t) { return shown[t.id]; }) });
    }
    return G.computeCriticalPath(G.mapBoard(board));
  }

  /**
   * Lien trac\xE9 dans le graphe de \`source\` vers \`target\` : m\xEAmes contr\xF4les que le
   * Gantt (checkLink). Renvoie { error } ('self'|'hidden'|'duplicate'|'family'|'cycle')
   * ou { deps } : la colonne \`dependencies\` de \`target\` avec le nouveau lien.
   */
  function addLink(board, source, target, type, lag) {
    var G = root.ProjectsGanttMap;
    var kind = LINK_TYPES.indexOf(type) >= 0 ? type : 'FS';
    var reason = G.checkLink(board, source, target, String(LINK_TYPES.indexOf(kind)));
    if (reason) return { error: reason };
    var task = ((board && board.tasks) || []).filter(function (x) { return x.id === target; })[0];
    var deps = ((task && task.dependencies) || []).map(G.parseDep).filter(Boolean).map(G.formatDep);
    return { deps: deps.concat([G.formatDep({ id: source, type: kind, lag: lag })]) };
  }

  root.ProjectsNetworkMap = {
    addLink: addLink,
    buildNetwork: buildNetwork,
    criticalFor: criticalFor,
    nodeLabel: nodeLabel,
    nodeTip: nodeTip,
    edgeTip: edgeTip,
    linkLabel: linkLabel,
    translate: translate,
    COL_WIDTH: COL_WIDTH,
    ROW_HEIGHT: ROW_HEIGHT
  };

  if (typeof document === 'undefined') return; // hors navigateur (tests) : la partie pure suffit

  // ======================================================================
  // Partie navigateur : vis-network.
  // ======================================================================

  var VIS_VERSION = '10.1.2';
  var VIS_SOURCES = [
    'https://cdn.jsdelivr.net/npm/vis-network@' + VIS_VERSION + '/standalone/umd/vis-network.min.js',
    'https://unpkg.com/vis-network@' + VIS_VERSION + '/standalone/umd/vis-network.min.js'
  ];
  var OPEN_ENDS_KEY = 'projects.network.openEnds';
  var FREE_KEY = 'projects.network.free';
  var GROUP_KEY = 'projects.network.group';
  var CRITICAL = '#e34948';
  var OPEN_END = '#f5a524';
  var EDGE = '#8590a2';
  var CONTEXT = '#c1c7d0';
  var CRITICAL_BG = '#ffeceb';
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'; // celle de la page : un canvas ne conna\xEEt pas \xAB inherit \xBB

  var state = null;
  var libPromise = null;

  function loadLib() {
    if (root.vis && root.vis.Network) return Promise.resolve(root.vis);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      var tryAt = function (i) {
        if (i >= VIS_SOURCES.length) { libPromise = null; reject(new Error('vis-network')); return; }
        var s = document.createElement('script');
        s.src = VIS_SOURCES[i];
        s.onload = function () { if (root.vis && root.vis.Network) resolve(root.vis); else tryAt(i + 1); };
        s.onerror = function () { s.remove(); tryAt(i + 1); };
        document.head.appendChild(s);
      };
      tryAt(0);
    });
    return libPromise;
  }

  function t(key, vars) { return translate(state ? state.lang : 'fr', key, vars); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function readFlag(key) {
    try { return window.localStorage.getItem(key) === '1'; } catch (e) { return false; }
  }

  function writeFlag(key, on) {
    try { window.localStorage.setItem(key, on ? '1' : '0'); } catch (e) { /* sans importance */ }
  }

  function mount(container, opts) {
    unmount();
    container.innerHTML =
      '<div class="pn-root pg-host">' +
        '<div class="pg-toolbar pn-toolbar">' +
          '<button type="button" class="pg-btn pg-btn-text" data-pn-action="fit" title="' + esc(translate(opts.lang, 'fitTitle')) + '">\u2922 ' + esc(translate(opts.lang, 'fit')) + '</button>' +
          '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="open-ends" aria-pressed="false" title="' + esc(translate(opts.lang, 'openEndsTitle')) + '">' + esc(translate(opts.lang, 'openEnds')) + '</button>' +
          '<label class="pg-color-by" title="' + esc(translate(opts.lang, 'layoutTitle')) + '">' + esc(translate(opts.lang, 'layout')) +
            '<select data-pn-layout>' +
              '<option value="ranks">' + esc(translate(opts.lang, 'layoutRanks')) + '</option>' +
              '<option value="free">' + esc(translate(opts.lang, 'layoutFree')) + '</option>' +
            '</select>' +
          '</label>' +
          '<label class="pg-color-by" data-pn-group-label title="' + esc(translate(opts.lang, 'groupTitle')) + '">' + esc(translate(opts.lang, 'group')) +
            '<select data-pn-group>' +
              ['groupNone', 'group1', 'group2', 'group3'].map(function (k, i) { return '<option value="' + i + '">' + esc(translate(opts.lang, k)) + '</option>'; }).join('') +
            '</select>' +
          '</label>' +
          '<button type="button" class="pg-btn pg-btn-text" data-pn-action="export" title="' + esc(translate(opts.lang, 'exportTitle')) + '">\u2913 ' + esc(translate(opts.lang, 'exportPng')) + '</button>' +
          (opts.canEdit
            ? '<button type="button" class="pg-btn pg-btn-text pg-btn-toggle" data-pn-action="draw" aria-pressed="false" title="' + esc(translate(opts.lang, 'drawTitle')) + '">\u270E ' + esc(translate(opts.lang, 'draw')) + '</button>'
            : '') +
          '<span class="pn-stats"></span>' +
          '<span class="pg-notice pn-notice" role="status" hidden></span>' +
          '<span class="pn-legend">' +
            '<span><i class="pn-swatch pn-swatch-critical"></i>' + esc(translate(opts.lang, 'legendCritical')) + '</span>' +
            '<span><i class="pn-swatch pn-swatch-parent"></i>' + esc(translate(opts.lang, 'legendParent')) + '</span>' +
            '<span class="pn-legend-context" hidden><i class="pn-swatch pn-swatch-context"></i>' + esc(translate(opts.lang, 'legendContext')) + '</span>' +
          '</span>' +
        '</div>' +
        '<div class="pn-canvas"></div>' +
        '<div class="pn-message" hidden></div>' +
        '<div class="pn-draw-hint" hidden>' + esc(translate(opts.lang, 'drawHint')) + '</div>' +
      '</div>' +
      linkFormHtml(opts.lang);
    state = {
      lang: opts.lang || 'fr',
      onOpen: opts.onOpen || function () {},
      onLink: opts.onLink || null,
      canEdit: !!opts.canEdit && !!opts.onLink,
      drawing: false,
      pending: {}, // dependencies \xE9crites, en attente du board recharg\xE9
      pointer: { x: 0, y: 0 },
      noticeTimer: null,
      container: container,
      canvasEl: container.querySelector('.pn-canvas'),
      messageEl: container.querySelector('.pn-message'),
      network: null,
      board: null,
      keep: null,
      keepKey: '',
      openEnds: readFlag(OPEN_ENDS_KEY),
      free: readFlag(FREE_KEY),
      group: readGroup(),
      groups: [],
      fitted: false,
      projectCode: ''
    };
    syncOpenEndsButton();
    container.querySelector('.pn-toolbar').addEventListener('click', onToolbar);
    // vis-network ne dit pas o\xF9 le lien a \xE9t\xE9 l\xE2ch\xE9 : le formulaire s'ouvre sous le pointeur.
    state.canvasEl.addEventListener('pointerup', function (e) { if (state) state.pointer = { x: e.clientX, y: e.clientY }; }, true);
    wireLinkForm(container.querySelector('.pn-linkform'));
    document.addEventListener('keydown', onKey);
    var layout = container.querySelector('[data-pn-layout]');
    layout.value = state.free ? 'free' : 'ranks';
    layout.addEventListener('change', function () {
      if (!state) return;
      state.free = layout.value === 'free';
      writeFlag(FREE_KEY, state.free);
      syncGroupSelect();
      // Physique ou non : options de construction, on repart d'un graphe neuf.
      if (state.network) { state.network.destroy(); state.network = null; }
      state.fitted = false;
      draw();
    });
    var group = container.querySelector('[data-pn-group]');
    group.value = String(state.group);
    group.addEventListener('change', function () {
      if (!state) return;
      state.group = Number(group.value) || 0;
      try { window.localStorage.setItem(GROUP_KEY, String(state.group)); } catch (e) { /* sans importance */ }
      state.fitted = false; // les n\u0153uds changent tous de place : on recadre
      draw();
    });
    syncGroupSelect();
  }

  function readGroup() {
    var v = 0;
    try { v = Number(window.localStorage.getItem(GROUP_KEY)) || 0; } catch (e) { v = 0; }
    return v >= 0 && v <= 3 ? Math.round(v) : 0;
  }

  /** En disposition Libre, la physique place les n\u0153uds : pas de bandes. */
  function syncGroupSelect() {
    var select = state.container.querySelector('[data-pn-group]');
    var label = state.container.querySelector('[data-pn-group-label]');
    select.disabled = state.free;
    label.title = translate(state.lang, state.free ? 'groupFreeTitle' : 'groupTitle');
    label.classList.toggle('pn-disabled', state.free);
  }

  /** Cadres des t\xE2ches parentes, dessin\xE9s sous les n\u0153uds (rep\xE8re du graphe). */
  function drawGroups(ctx) {
    if (!state || !state.groups.length) return;
    state.groups.forEach(function (g) {
      var color = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : EDGE;
      ctx.save();
      ctx.beginPath();
      roundedRect(ctx, g.x, g.y, g.width, g.height, 10);
      ctx.globalAlpha = g.depth === 1 ? 0.07 : 0.06;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = g.depth === 1 ? 1.5 : 1;
      ctx.setLineDash(g.depth === 1 ? [] : [5, 4]);
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.font = '600 ' + (g.depth === 1 ? 14 : 13) + 'px ' + FONT;
      ctx.fillStyle = '#172b4d';
      ctx.textBaseline = 'middle';
      var text = fitText(ctx, g.title, g.width - 24);
      ctx.fillText(text, g.x + 12, g.y + 17);
      ctx.restore();
    });
  }

  /** Tout le graphe \xE0 l'\xE9cran, cadres compris (fit de vis-network ne voit que les n\u0153uds). */
  function fitAll() {
    if (!state || !state.network) return;
    state.network.fit({ animation: false });
    if (!state.groups.length) return;
    var box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    var grow = function (x0, y0, x1, y1) {
      box.x0 = Math.min(box.x0, x0); box.y0 = Math.min(box.y0, y0);
      box.x1 = Math.max(box.x1, x1); box.y1 = Math.max(box.y1, y1);
    };
    state.groups.forEach(function (g) { grow(g.x, g.y, g.x + g.width, g.y + g.height); });
    var positions = state.network.getPositions();
    Object.keys(positions).forEach(function (id) { var p = positions[id]; grow(p.x - 110, p.y - 40, p.x + 110, p.y + 40); });
    var w = state.canvasEl.clientWidth || 800;
    var h = state.canvasEl.clientHeight || 500;
    var scale = Math.min(1, w / (box.x1 - box.x0 + 40), h / (box.y1 - box.y0 + 40));
    state.network.moveTo({ position: { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 }, scale: scale, animation: false });
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    var s = text;
    while (s.length > 1 && ctx.measureText(s + '\u2026').width > max) s = s.slice(0, -1);
    return s + '\u2026';
  }

  /** Le cadre dont le titre est sous le point (rep\xE8re du graphe), le plus imbriqu\xE9 d'abord. */
  function groupAt(point) {
    for (var i = state.groups.length - 1; i >= 0; i--) {
      var g = state.groups[i];
      if (point.x >= g.x && point.x <= g.x + g.width && point.y >= g.y && point.y <= g.y + 32) return g;
    }
    return null;
  }

  function onToolbar(e) {
    var btn = e.target.closest('[data-pn-action]');
    if (!btn || !state) return;
    var action = btn.getAttribute('data-pn-action');
    if (action === 'fit' && state.network) fitAll();
    if (action === 'open-ends') {
      state.openEnds = !state.openEnds;
      writeFlag(OPEN_ENDS_KEY, state.openEnds);
      syncOpenEndsButton();
      draw();
    }
    if (action === 'export') exportPng();
    if (action === 'draw') setDrawing(!state.drawing);
  }

  function onKey(e) {
    if (e.key !== 'Escape' || !state) return;
    var form = state.container.querySelector('.pn-linkform');
    if (!form.hidden) { form.hidden = true; return; }
    if (state.drawing) setDrawing(false);
  }

  /** Mode trac\xE9 : glisser d'un n\u0153ud vers un autre cr\xE9e un lien (manipulation de vis-network). */
  function setDrawing(on) {
    if (!state.canEdit) on = false;
    state.drawing = on;
    var b = state.container.querySelector('[data-pn-action="draw"]');
    if (b) { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    state.container.querySelector('.pn-draw-hint').hidden = !on;
    if (!state.network) return;
    if (on) state.network.addEdgeMode();
    else { state.network.disableEditMode(); state.container.querySelector('.pn-linkform').hidden = true; }
  }

  function notify(text) {
    var el = state.container.querySelector('.pn-notice');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(state.noticeTimer);
    state.noticeTimer = setTimeout(function () { if (state) el.hidden = true; }, 5000);
  }

  /** Le board tel qu'il sera une fois les \xE9critures en cours recharg\xE9es. */
  function boardWithPending() {
    var pending = state.pending;
    if (!Object.keys(pending).length) return state.board;
    return Object.assign({}, state.board, {
      tasks: state.board.tasks.map(function (x) { return pending[x.id] ? Object.assign({}, x, { dependencies: pending[x.id] }) : x; })
    });
  }

  function titleOf(id) {
    var x = (state.board.tasks || []).filter(function (k) { return k.id === id; })[0];
    return x ? x.title : id;
  }

  /** Lien l\xE2ch\xE9 sur un n\u0153ud : contr\xF4les du Gantt, puis type et d\xE9calage. */
  function onDrawn(from, to) {
    if (!state || !from || !to || from === to) return;
    var check = addLink(boardWithPending(), from, to, 'FS', 0);
    var G = root.ProjectsGanttMap;
    if (check.error === 'duplicate') return notify(t('linkDuplicate'));
    if (check.error === 'cycle') return notify(G.translate(state.lang, 'linkCycle'));
    if (check.error === 'family') return notify(G.translate(state.lang, 'linkFamily'));
    if (check.error) return;
    var form = state.container.querySelector('.pn-linkform');
    form.setAttribute('data-source', from);
    form.setAttribute('data-target', to);
    form.querySelector('.pg-link-title').textContent = '\xAB ' + titleOf(from) + ' \xBB \u2192 \xAB ' + titleOf(to) + ' \xBB';
    form.elements.type.value = 'FS';
    form.elements.lag.value = '0';
    form.hidden = false;
    var x = Math.min(state.pointer.x + 8, window.innerWidth - form.offsetWidth - 8);
    var y = Math.min(state.pointer.y + 8, window.innerHeight - form.offsetHeight - 8);
    form.style.left = Math.max(8, x) + 'px';
    form.style.top = Math.max(8, y) + 'px';
    form.elements.type.focus();
  }

  function linkFormHtml(lang) {
    var g = function (key) { return esc(root.ProjectsGanttMap.translate(lang, key)); };
    return '<form class="pg-linkform pn-linkform" hidden>' +
      '<div class="pg-link-title"></div>' +
      '<label>' + g('linkTypeLabel') + '<select name="type">' +
        LINK_TYPES.map(function (k) { return '<option value="' + k + '">' + g('link' + k) + '</option>'; }).join('') +
      '</select></label>' +
      '<label>' + g('linkLag') + '<input type="number" name="lag" step="1"></label>' +
      '<p class="pg-export-hint">' + g('linkLagHint') + '</p>' +
      '<div class="pg-export-actions">' +
        '<span class="pg-spacer"></span>' +
        '<button type="button" class="pg-btn pg-btn-text" data-pn-form="cancel">' + g('linkCancel') + '</button>' +
        '<button type="submit" class="pg-btn pg-btn-text pg-btn-primary">' + esc(translate(lang, 'linkAdd')) + '</button>' +
      '</div>' +
    '</form>';
  }

  function wireLinkForm(form) {
    form.addEventListener('click', function (e) {
      if (e.target.closest('[data-pn-form="cancel"]')) form.hidden = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!state) return;
      form.hidden = true;
      var source = form.getAttribute('data-source');
      var target = form.getAttribute('data-target');
      var res = addLink(boardWithPending(), source, target, form.elements.type.value, Math.round(Number(form.elements.lag.value) || 0));
      if (!res.deps) return;
      var mine = state;
      mine.pending[target] = res.deps;
      Promise.resolve()
        .then(function () { return mine.onLink(target, res.deps); })
        .catch(function (err) {
          if (state !== mine) return;
          delete mine.pending[target];
          notify(t('linkFailed', { message: (err && err.message) || String(err) }));
        });
    });
  }

  function syncOpenEndsButton() {
    var b = state.container.querySelector('[data-pn-action="open-ends"]');
    b.classList.toggle('active', state.openEnds);
    b.setAttribute('aria-pressed', state.openEnds ? 'true' : 'false');
  }

  function showMessage(text) {
    state.messageEl.textContent = text || '';
    state.messageEl.hidden = !text;
  }

  function render(board, keep) {
    if (!state) return;
    state.board = board;
    state.pending = {}; // le board recharg\xE9 contient les liens \xE9crits
    state.keep = keep || null;
    var keepKey = keep ? Object.keys(keep).sort().join(',') : '';
    if (keepKey !== state.keepKey) { state.keepKey = keepKey; state.fitted = false; } // nouveau filtre : on recadre
    var code = board && board.project ? board.project.code : '';
    if (code !== state.projectCode) { state.projectCode = code; state.fitted = false; }
    if (!(root.vis && root.vis.Network)) {
      showMessage(t('loading'));
      var mine = state;
      loadLib().then(function () { if (state === mine) draw(); }, function () { if (state === mine) showMessage(t('unavailable')); });
      return;
    }
    draw();
  }

  function visData() {
    var G = root.ProjectsGanttMap;
    var mapped = G.mapBoard(state.board);
    var critical = criticalFor(state.board, state.keep);
    var net = buildNetwork(mapped, critical, state.keep, { groupDepth: state.free ? 0 : state.group });
    state.groups = net.groups;
    var lang = state.lang;
    var nodes = net.nodes.map(function (n) {
      var r = n.row;
      var openEnd = state.openEnds && (n.noPred || n.noSucc);
      // Bordure neutre : la couleur du lot (celle du Gantt) se confondait avec le rouge du
      // chemin critique, un seul lot orange suffisait \xE0 tout teinter. Le rouge est r\xE9serv\xE9
      // au chemin critique, l'orange aux extr\xE9mit\xE9s ouvertes. Hors filtre : gris\xE9, mais
      // opaque (un n\u0153ud transparent laisse voir les liens qui passent dessous).
      var border = n.context ? CONTEXT : n.critical ? CRITICAL : openEnd ? OPEN_END : EDGE;
      var background = n.context ? '#f7f8f9' : n.critical ? CRITICAL_BG : r.done ? '#f1f2f4' : (r.kind === 'milestone' ? '#fff7d6' : '#ffffff');
      return {
        id: n.id,
        x: n.x,
        y: n.y,
        label: nodeLabel(n, lang),
        title: nodeTip(n, lang),
        shape: r.kind === 'milestone' ? 'ellipse' : 'box',
        margin: 10,
        widthConstraint: { minimum: 150, maximum: 190 },
        borderWidth: n.critical || openEnd ? 3 : 1,
        shapeProperties: { borderRadius: 6, borderDashes: openEnd && !n.critical ? [6, 4] : false },
        color: {
          background: background,
          border: border,
          highlight: { background: '#e9f2ff', border: border },
          hover: { background: '#f7f8f9', border: border }
        },
        font: { multi: 'html', size: 13, face: FONT, color: n.context || r.done ? '#8590a2' : '#172b4d', bold: { color: n.context ? '#8590a2' : n.critical ? '#ae2e24' : '#172b4d' } },
        context: n.context
      };
    });
    var edges = net.edges.map(function (e) {
      return {
        id: e.id,
        from: e.from,
        to: e.to,
        label: e.label || undefined,
        title: edgeTip(e, lang),
        arrows: { to: { enabled: true, scaleFactor: 0.6 } },
        dashes: e.viaParent,
        width: e.critical ? 2.5 : 1.2,
        color: { color: e.critical ? CRITICAL : EDGE, highlight: e.critical ? CRITICAL : '#0c66e4', hover: e.critical ? CRITICAL : '#44546f', inherit: false },
        font: { size: 11, face: FONT, color: '#44546f', strokeWidth: 0, background: '#ffffff', align: 'horizontal' },
        smooth: { enabled: true, type: 'cubicBezier', forceDirection: 'horizontal', roundness: 0.45 }
      };
    });
    return { net: net, nodes: nodes, edges: edges };
  }

  function draw() {
    if (!state || !state.board || !(root.vis && root.vis.Network)) return;
    var data = visData();
    state.edgeById = {};
    data.net.edges.forEach(function (e) { state.edgeById[e.id] = e; });
    var stats = data.net.stats;
    var parts = [t('stats', { tasks: stats.tasks, links: stats.links })];
    parts.push(stats.critical ? t('critical', { count: stats.critical }) : t('noCritical'));
    if (stats.noPred) parts.push(t('noPred', { count: stats.noPred }));
    if (stats.noSucc) parts.push(t('noSucc', { count: stats.noSucc }));
    if (stats.loose) parts.push(t('loose', { count: stats.loose }));
    state.container.querySelector('.pn-stats').textContent = parts.join(' \xB7 ');
    state.container.querySelector('.pn-legend-context').hidden = !data.nodes.some(function (n) { return n.context; });
    if (!data.nodes.length) {
      showMessage(t('empty'));
      if (state.network) state.network.setData({ nodes: [], edges: [] });
      return;
    }
    showMessage('');

    var vis = root.vis;
    var free = state.free;
    if (free) {
      // Libre : les rangs servent de point de d\xE9part, la physique de vis-network fait le reste ;
      // un n\u0153ud d\xE9j\xE0 plac\xE9 (\xE0 la main ou par la physique) garde sa place d'un rendu \xE0 l'autre.
      var placed = state.network ? state.network.getPositions() : {};
      data.edges.forEach(function (e) { e.smooth = { enabled: true, type: 'continuous', roundness: 0.4 }; });
      data.nodes.forEach(function (n) { if (placed[n.id]) { n.x = placed[n.id].x; n.y = placed[n.id].y; } });
    }
    if (!state.network) {
      state.network = new vis.Network(state.canvasEl, { nodes: data.nodes, edges: data.edges }, {
        autoResize: true,
        physics: free
          ? { enabled: true, solver: 'forceAtlas2Based', forceAtlas2Based: { gravitationalConstant: -80, springLength: 180, avoidOverlap: 1 }, stabilization: { iterations: 300 } }
          : false,
        layout: { hierarchical: false, randomSeed: 1 },
        interaction: { dragNodes: free, hover: true, tooltipDelay: 250, zoomView: true, dragView: true, keyboard: false, selectConnectedEdges: true },
        nodes: { fixed: !free },
        edges: { selectionWidth: 1 },
        // Pas de barre d'outils vis : le bouton \xAB Tracer un lien \xBB active addEdgeMode.
        manipulation: {
          enabled: false,
          addEdge: function (data, callback) {
            callback(null); // le lien n'appara\xEEt qu'une fois \xE9crit et le board recharg\xE9
            var from = data.from;
            var to = data.to;
            if (state && state.drawing && state.network) state.network.addEdgeMode(); // on encha\xEEne les trac\xE9s
            onDrawn(from, to);
          }
        }
      });
      if (free) state.network.once('stabilizationIterationsDone', function () { if (state && state.network) fitAll(); });
      state.network.on('click', function (p) {
        if (!state || state.drawing) return;
        if (p.nodes && p.nodes.length) { state.onOpen(p.nodes[0]); return; }
        // Clic sur une fl\xE8che : la fiche de la t\xE2che qui porte le lien, o\xF9 il se modifie ou se retire.
        var edge = p.edges && p.edges.length === 1 && state.edgeById[p.edges[0]];
        if (edge) { state.onOpen(edge.linkTarget, { deps: true }); return; }
        // Clic sur le titre d'un cadre : la fiche de la t\xE2che parente.
        var group = p.pointer && groupAt(p.pointer.canvas);
        if (group) state.onOpen(group.id);
      });
      state.network.on('beforeDrawing', drawGroups);
      state.network.once('afterDrawing', function () { if (state && state.network) fitAll(); });
      state.fitted = true;
      if (state.drawing) state.network.addEdgeMode();
      return;
    }
    // Nouveau rendu (\xE9criture, filtre\u2026) : on garde le cadrage de l'utilisateur.
    var view = { position: state.network.getViewPosition(), scale: state.network.getScale() };
    state.network.setData({ nodes: data.nodes, edges: data.edges });
    if (state.fitted) state.network.moveTo({ position: view.position, scale: view.scale, animation: false });
    else { fitAll(); state.fitted = true; }
    if (state.drawing) state.network.addEdgeMode(); // setData sort du mode trac\xE9
  }

  /** Le graphe tel qu'affich\xE9, sur fond blanc (le canvas de vis-network est transparent). */
  function exportPng() {
    var src = state && state.canvasEl.querySelector('canvas');
    if (!src) return;
    var out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    var name = (state.projectCode ? state.projectCode + '_' : '') + 'graphe.png';
    out.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  }

  function unmount() {
    if (!state) return;
    document.removeEventListener('keydown', onKey);
    clearTimeout(state.noticeTimer);
    if (state.network) state.network.destroy();
    state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsNetwork = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
`;

  var dashboard_default = "/* Vue \xAB Tableau de bord \xBB de projects : voir dashboard.js. Classes en pd-. */\n\n.dashboard-view:not([hidden]) {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n}\n\n.pd-root { padding: 12px 20px 24px; }\n.pd-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 14px; padding: 10px 14px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; font-size: 0.85rem; }\n.pd-toolbar select { border: 1px solid #d1d5db; border-radius: 6px; padding: 5px 8px; background: #fff; font-size: 0.85rem; }\n.pd-filtered { color: #6b7280; font-style: italic; }\n\n.pd-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }\n.pd-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; min-width: 0; }\n.pd-wide { grid-column: 1 / -1; }\n.pd-card-title { font-size: 0.85rem; color: #6b7280; font-weight: 600; margin-bottom: 10px; }\n.pd-kpi-value { font-size: 2rem; font-weight: 700; line-height: 1.1; }\n.pd-kpi-sub { font-size: 0.78rem; color: #6b7280; margin-top: 4px; }\n.pd-bad { color: #dc2626; }\n\n.pd-row { display: grid; grid-template-columns: minmax(120px, 220px) 1fr minmax(150px, auto); align-items: center; gap: 10px; margin: 8px 0; font-size: 0.85rem; }\n.pd-label { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.pd-label i { font-weight: 400; color: #6b7280; }\n.pd-stack { display: flex; height: 18px; border-radius: 4px; overflow: hidden; background: #f3f4f6; }\n.pd-stack span { display: block; height: 100%; }\n.pd-muted { color: #6b7280; }\n.pd-late { color: #dc2626; font-size: 0.78rem; }\n.pd-legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 0.75rem; color: #6b7280; margin-top: 10px; }\n.pd-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }\n.pd-hint, .pd-empty { font-size: 0.75rem; color: #6b7280; font-style: italic; margin-top: 6px; }\n\n@media (max-width: 800px) {\n  .pd-root { padding: 12px 16px 20px; }\n  .pd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n  .pd-row { grid-template-columns: 1fr; gap: 4px; }\n}\n";

  var dashboard_default2 = `// Vue \xAB Tableau de bord \xBB de projects : compteurs et avancement group\xE9, pour
// pr\xE9parer un rapport d'avancement. Lecture seule. Contrat avec client.js :
//
//   window.ProjectsDashboard.mount(container, {
//     lang,              // 'fr' | 'en'
//     storageKey,        // cl\xE9 du navigateur o\xF9 retenir \xAB Regrouper par \xBB (par projet)
//   });
//   window.ProjectsDashboard.render(board, keep);  // keep = {id: true} des t\xE2ches trouv\xE9es
//                                                  //   par les filtres, null sans filtre
//   window.ProjectsDashboard.unmount();
//
// R\xE8gles (partie pure ProjectsDashboardMap, test\xE9e dans dashboard-map.test.ts) :
// - on compte les t\xE2ches \xAB feuilles \xBB (sans sous-t\xE2che) : une t\xE2che parente
//   n'est que la somme de ses enfants, la compter fausserait les totaux ;
// - les occurrences d'une t\xE2che r\xE9currente sont \xE9cart\xE9es : une r\xE9union
//   hebdomadaire n'est pas un livrable et ferait baisser l'avancement ;
// - avec un filtre, une feuille compte si elle ou l'un de ses anc\xEAtres est
//   trouv\xE9 (filtrer un lot par son tag prend ses sous-t\xE2ches) ;
// - une t\xE2che est en retard si elle n'est pas termin\xE9e et que son \xE9ch\xE9ance,
//   ou \xE0 d\xE9faut sa fin au planning, est pass\xE9e ;
// - \xAB Regrouper par \xBB : tag, t\xE2che parente de premier niveau (lot),
//   responsable (une t\xE2che de premier niveau sans sous-t\xE2che va dans \xAB Hors t\xE2che parente \xBB), priorit\xE9 ou champ personnalis\xE9 de type liste. Tags et champs
//   s'h\xE9ritent des anc\xEAtres (un tag pos\xE9 sur un lot vaut pour ses sous-t\xE2ches) ;
//   une t\xE2che \xE0 plusieurs tags ou responsables compte dans chacun ;
// - l'avancement d'un groupe est la part de ses t\xE2ches termin\xE9es, sans
//   pond\xE9ration par la dur\xE9e.
//
// Ce fichier est ins\xE9r\xE9 tel quel dans la page (loader "text" d'esbuild), il
// n'est pas un module.
(function (root) {
  'use strict';

  // ======================================================================
  // Partie pure : tableau du projet -> compteurs et groupes.
  // ======================================================================

  var STATES = ['Done', 'In progress', 'Waiting', 'Blocked', 'Not started'];
  var PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
  var NONE = '\\u0000none';

  /** \xC9ch\xE9ance retenue pour le retard : la date d'\xE9ch\xE9ance, sinon la fin au planning. */
  function deadline(task) {
    if (task.due) return task.due;
    return task.inPlanning ? task.end || '' : '';
  }

  function isLate(task, today) {
    var d = deadline(task);
    return task.state !== 'Done' && !!d && d < today;
  }

  function index(board) {
    var byId = {};
    var kids = {};
    (board.tasks || []).forEach(function (t) { byId[t.id] = t; });
    (board.tasks || []).forEach(function (t) {
      if (t.parentId && byId[t.parentId]) (kids[t.parentId] = kids[t.parentId] || []).push(t);
    });
    function ancestors(t) {
      var out = [];
      var seen = {};
      var p = byId[t.parentId];
      while (p && !seen[p.id]) { seen[p.id] = true; out.push(p); p = byId[p.parentId]; }
      return out;
    }
    return { byId: byId, kids: kids, ancestors: ancestors };
  }

  /** Feuilles compt\xE9es, dans l'ordre du tableau. */
  function countedLeaves(board, keep) {
    var ix = index(board);
    return (board.tasks || []).filter(function (t) {
      if (ix.kids[t.id]) return false;
      if (t.occurrence) return false;
      if (!keep) return true;
      return [t].concat(ix.ancestors(t)).some(function (a) { return !!keep[a.id]; });
    });
  }

  function counters(leaves, today) {
    var c = { total: leaves.length, open: 0, done: 0, late: 0, blocked: 0, waiting: 0, percent: 0 };
    leaves.forEach(function (t) {
      if (t.state === 'Done') c.done++;
      else c.open++;
      if (t.state === 'Blocked') c.blocked++;
      if (t.state === 'Waiting') c.waiting++;
      if (isLate(t, today)) c.late++;
    });
    c.percent = c.total ? Math.round((100 * c.done) / c.total) : 0;
    return c;
  }

  /** Crit\xE8res propos\xE9s dans \xAB Regrouper par \xBB pour ce projet. */
  function groupOptions(board) {
    var out = [{ id: 'tag' }, { id: 'lot' }, { id: 'owner' }, { id: 'priority' }];
    (board.fields || []).forEach(function (f) {
      if (f.type === 'select') out.push({ id: 'field:' + f.id, name: f.name });
    });
    return out;
  }

  function validGroupBy(board, groupBy) {
    return groupOptions(board).some(function (o) { return o.id === groupBy; }) ? groupBy : 'tag';
  }

  /**
   * Valeurs d'une feuille pour le crit\xE8re, chacune { key, label, rank }.
   * Vide : la feuille va dans \xAB Sans \u2026 \xBB.
   */
  function valuesOf(task, groupBy, board, ix) {
    var chain = [task].concat(ix.ancestors(task));
    if (groupBy === 'tag') {
      var seen = {};
      var out = [];
      chain.forEach(function (a) {
        (a.tags || []).forEach(function (name) {
          var key = String(name).trim().toLowerCase();
          if (!key || seen[key]) return;
          seen[key] = true;
          out.push({ key: key, label: String(name).trim() });
        });
      });
      return out;
    }
    if (groupBy === 'lot') {
      // Une t\xE2che isol\xE9e au premier niveau n'est pas un lot : elle va dans \xAB Hors t\xE2che parente \xBB.
      if (chain.length < 2) return [];
      var top = chain[chain.length - 1];
      return [{ key: top.id, label: top.title }];
    }
    if (groupBy === 'owner') {
      return (task.owners || []).map(function (o) {
        var key = String(o.email || o.name || '').trim().toLowerCase();
        return key ? { key: key, label: o.name || o.email } : null;
      }).filter(Boolean);
    }
    if (groupBy === 'priority') {
      return PRIORITIES.indexOf(task.priority) >= 0 ? [{ key: task.priority, label: task.priority }] : [];
    }
    if (groupBy.indexOf('field:') === 0) {
      var id = groupBy.slice(6);
      for (var i = 0; i < chain.length; i++) {
        var v = chain[i].fields ? chain[i].fields[id] : undefined;
        if (v !== undefined && v !== null && String(v).trim() !== '') return [{ key: String(v), label: String(v) }];
      }
      return [];
    }
    return [];
  }

  /** Ordre des groupes : celui du projet (tags, lots, options du champ), puis alphab\xE9tique. */
  function rankFor(groupBy, board, ix) {
    var order = {};
    if (groupBy === 'tag') (board.tags || []).forEach(function (t, i) { order[String(t.name).trim().toLowerCase()] = i; });
    else if (groupBy === 'lot') {
      (board.tasks || []).filter(function (t) { return !t.parentId || !ix.byId[t.parentId]; })
        .sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
        .forEach(function (t, i) { order[t.id] = i; });
    } else if (groupBy === 'priority') PRIORITIES.forEach(function (p, i) { order[p] = i; });
    else if (groupBy.indexOf('field:') === 0) {
      var f = (board.fields || []).filter(function (x) { return 'field:' + x.id === groupBy; })[0];
      (f ? f.options : []).forEach(function (o, i) { order[o] = i; });
    }
    return function (key) { return Object.prototype.hasOwnProperty.call(order, key) ? order[key] : Infinity; };
  }

  function emptyStates() {
    var s = {};
    STATES.forEach(function (x) { s[x] = 0; });
    return s;
  }

  /**
   * board : tableau du projet (getBoard) ; keep : t\xE2ches trouv\xE9es par les
   * filtres ou null ; groupBy : un id de groupOptions.
   */
  function compute(board, keep, groupBy) {
    var ix = index(board);
    var today = board.today || '';
    var leaves = countedLeaves(board, keep);
    groupBy = validGroupBy(board, groupBy);
    var groups = {};
    var none = null;
    leaves.forEach(function (t) {
      var vals = valuesOf(t, groupBy, board, ix);
      var targets = vals.length ? vals : [{ key: NONE, label: '' }];
      targets.forEach(function (v) {
        var g = v.key === NONE
          ? (none = none || { key: NONE, label: '', none: true, total: 0, done: 0, late: 0, states: emptyStates() })
          : (groups[v.key] = groups[v.key] || { key: v.key, label: v.label, none: false, total: 0, done: 0, late: 0, states: emptyStates() });
        g.total++;
        var st = STATES.indexOf(t.state) >= 0 ? t.state : 'Not started';
        g.states[st]++;
        if (st === 'Done') g.done++;
        if (isLate(t, today)) g.late++;
      });
    });
    var rank = rankFor(groupBy, board, ix);
    var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) {
      var ra = rank(a.key);
      var rb = rank(b.key);
      if (ra !== rb) return ra < rb ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
    if (none) list.push(none);
    list.forEach(function (g) { g.percent = g.total ? Math.round((100 * g.done) / g.total) : 0; });
    return { groupBy: groupBy, counters: counters(leaves, today), groups: list };
  }

  root.ProjectsDashboardMap = {
    compute: compute,
    groupOptions: groupOptions,
    isLate: isLate,
    STATES: STATES
  };

  // ======================================================================
  // Partie navigateur : dessin de la vue.
  // ======================================================================

  if (typeof document === 'undefined') return;

  // M\xEAmes couleurs que le Gantt colori\xE9 par statut (gantt.js, STATE_COLORS).
  var STATE_COLORS = { 'Not started': '#c1c7d0', 'In progress': '#2a78d6', 'Waiting': '#eda100', 'Blocked': '#e34948', 'Done': '#1baf7a' };

  var STRINGS = {
    fr: {
      groupBy: 'Regrouper par',
      groupByTitle: 'Crit\xE8re des lignes de l\\'avancement (retenu dans ce navigateur, pour ce projet)',
      'by.tag': 'Tag', 'by.lot': 'T\xE2che parente (1er niveau)', 'by.owner': 'Responsable', 'by.priority': 'Priorit\xE9',
      'none.tag': 'Sans tag', 'none.lot': 'Hors t\xE2che parente', 'none.owner': 'Sans responsable', 'none.priority': 'Sans priorit\xE9', 'none.field': 'Sans valeur',
      open: 'Ouvertes', openSub: 'sur {total} t\xE2ches', done: 'Termin\xE9es', doneSub: '{percent} % du total',
      late: 'En retard', lateSub: '\xE9ch\xE9ance pass\xE9e', blocked: 'Bloqu\xE9es / en attente', blockedSub: '{blocked} bloqu\xE9e(s), {waiting} en attente',
      progress: 'Avancement par {by}', progressHint: 'Part des t\xE2ches termin\xE9es. Une t\xE2che \xE0 plusieurs valeurs compte dans chacune.',
      lateCount: '{n} en retard', filtered: 'Filtres actifs : seules les t\xE2ches trouv\xE9es sont compt\xE9es.',
      empty: 'Aucune t\xE2che \xE0 compter.', scope: 'T\xE2ches sans sous-t\xE2che, hors occurrences de t\xE2ches r\xE9currentes.',
      'state.Not started': '\xC0 faire', 'state.In progress': 'En cours', 'state.Waiting': 'En attente', 'state.Blocked': 'Bloqu\xE9', 'state.Done': 'Termin\xE9'
    },
    en: {
      groupBy: 'Group by',
      groupByTitle: 'Criterion for the progress rows (remembered in this browser, for this project)',
      'by.tag': 'Tag', 'by.lot': 'Parent task (top level)', 'by.owner': 'Owner', 'by.priority': 'Priority',
      'none.tag': 'No tag', 'none.lot': 'No parent task', 'none.owner': 'No owner', 'none.priority': 'No priority', 'none.field': 'No value',
      open: 'Open', openSub: 'out of {total} tasks', done: 'Done', doneSub: '{percent}% of total',
      late: 'Late', lateSub: 'past due', blocked: 'Blocked / waiting', blockedSub: '{blocked} blocked, {waiting} waiting',
      progress: 'Progress by {by}', progressHint: 'Share of tasks done. A task with several values counts in each.',
      lateCount: '{n} late', filtered: 'Filters on: only matching tasks are counted.',
      empty: 'No task to count.', scope: 'Tasks without subtasks, excluding occurrences of recurring tasks.',
      'state.Not started': 'To do', 'state.In progress': 'In progress', 'state.Waiting': 'Waiting', 'state.Blocked': 'Blocked', 'state.Done': 'Done'
    }
  };

  var state = null;

  function t(key, vars) {
    var lang = state ? state.lang : 'fr';
    var s = (STRINGS[lang] || STRINGS.fr)[key] || STRINGS.fr[key] || key;
    return s.replace(/\\{(\\w+)\\}/g, function (_m, k) { return vars && vars[k] !== undefined ? String(vars[k]) : ''; });
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stored() {
    try { return state.storageKey ? localStorage.getItem(state.storageKey) || '' : ''; } catch (e) { return ''; }
  }

  function store(value) {
    try { if (state.storageKey) localStorage.setItem(state.storageKey, value); } catch (e) { /* navigation priv\xE9e */ }
  }

  function optionLabel(o) {
    return o.name || t('by.' + o.id);
  }

  function noneLabel(groupBy) {
    return groupBy.indexOf('field:') === 0 ? t('none.field') : t('none.' + groupBy);
  }

  function mount(container, opts) {
    unmount();
    state = {
      container: container,
      lang: opts && opts.lang === 'en' ? 'en' : 'fr',
      storageKey: (opts && opts.storageKey) || '',
      groupBy: '',
      board: null,
      keep: null
    };
    state.groupBy = stored();
    container.innerHTML = '';
    var rootEl = document.createElement('div');
    rootEl.className = 'pd-root';
    container.appendChild(rootEl);
    state.root = rootEl;
    rootEl.addEventListener('change', function (e) {
      if (e.target && e.target.classList.contains('pd-group-by')) {
        state.groupBy = e.target.value;
        store(state.groupBy);
        draw();
      }
    });
  }

  function render(board, keep) {
    if (!state) return;
    state.board = board;
    state.keep = keep || null;
    draw();
  }

  function kpi(title, value, sub, cls) {
    return '<div class="pd-card pd-kpi"><div class="pd-card-title">' + esc(title) + '</div>' +
      '<div class="pd-kpi-value' + (cls ? ' ' + cls : '') + '">' + esc(value) + '</div>' +
      '<div class="pd-kpi-sub">' + esc(sub) + '</div></div>';
  }

  function bar(g) {
    return '<div class="pd-stack" role="img" aria-label="' + esc(STATES.map(function (s) { return t('state.' + s) + ' ' + g.states[s]; }).join(', ')) + '">' +
      STATES.filter(function (s) { return g.states[s]; }).map(function (s) {
        var title = t('state.' + s) + ' : ' + g.states[s];
        return '<span style="width:' + ((100 * g.states[s]) / g.total).toFixed(2) + '%;background:' + STATE_COLORS[s] + '" title="' + esc(title) + '"></span>';
      }).join('') + '</div>';
  }

  function draw() {
    if (!state || !state.board) return;
    var board = state.board;
    var options = groupOptions(board);
    var data = compute(board, state.keep, state.groupBy);
    var c = data.counters;
    var current = options.filter(function (o) { return o.id === data.groupBy; })[0];
    var html = '<div class="pd-toolbar"><label title="' + esc(t('groupByTitle')) + '">' + esc(t('groupBy')) +
      ' <select class="pd-group-by">' + options.map(function (o) {
        return '<option value="' + esc(o.id) + '"' + (o.id === data.groupBy ? ' selected' : '') + '>' + esc(optionLabel(o)) + '</option>';
      }).join('') + '</select></label>' +
      (state.keep ? '<span class="pd-filtered">' + esc(t('filtered')) + '</span>' : '') + '</div>';
    html += '<div class="pd-grid">' +
      kpi(t('open'), c.open, t('openSub', { total: c.total })) +
      kpi(t('done'), c.done, t('doneSub', { percent: c.percent })) +
      kpi(t('late'), c.late, t('lateSub'), c.late ? 'pd-bad' : '') +
      kpi(t('blocked'), c.blocked + c.waiting, t('blockedSub', { blocked: c.blocked, waiting: c.waiting }), c.blocked ? 'pd-bad' : '');
    html += '<div class="pd-card pd-wide"><div class="pd-card-title">' + esc(t('progress', { by: optionLabel(current).toLowerCase() })) + '</div>';
    if (!data.groups.length) html += '<p class="pd-empty">' + esc(t('empty')) + '</p>';
    data.groups.forEach(function (g) {
      html += '<div class="pd-row"><span class="pd-label" title="' + esc(g.none ? noneLabel(data.groupBy) : g.label) + '">' +
        (g.none ? '<i>' + esc(noneLabel(data.groupBy)) + '</i>' : esc(g.label)) + '</span>' + bar(g) +
        '<span class="pd-pct"><b>' + g.percent + ' %</b> <span class="pd-muted">' + g.done + '/' + g.total + '</span>' +
        (g.late ? ' <span class="pd-late">' + esc(t('lateCount', { n: g.late })) + '</span>' : '') + '</span></div>';
    });
    html += '<div class="pd-legend">' + STATES.map(function (s) {
      return '<span><i style="background:' + STATE_COLORS[s] + '"></i>' + esc(t('state.' + s)) + '</span>';
    }).join('') + '</div><p class="pd-hint">' + esc(t('progressHint')) + ' ' + esc(t('scope')) + '</p></div></div>';
    state.root.innerHTML = html;
  }

  function unmount() {
    if (state && state.container) state.container.innerHTML = '';
    state = null;
  }

  root.ProjectsDashboard = { mount: mount, render: render, unmount: unmount };
})(typeof window !== 'undefined' ? window : globalThis);
`;

  var admin_default = `<!DOCTYPE html>
<html>
<head>
<base target="_top">
<style>/*__CSS__*/</style>
<style>/*__ADMIN_CSS__*/</style>
</head>
<body class="admin-page">
<header>
  <div class="logo-area">
    <h1><svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg><span>MyAssistant</span></h1>
    <span class="admin-title" data-i18n="admin.title"></span>
    <span class="admin-version build-version"></span>
  </div>
  <div class="header-end">
    <div class="lang-switch">
      <button type="button" class="lang-btn" data-lang="fr">FR</button>
      <button type="button" class="lang-btn" data-lang="en">EN</button>
    </div>
    <a id="helpLink" class="admin-back help-button" href="#" target="_blank" rel="noopener" data-i18n-title="admin.help">?</a>
    <a id="backLink" class="admin-back" href="#" target="_top" data-i18n="admin.back"></a>
  </div>
</header>

<div class="admin-layout">
  <!-- Menu lat\xE9ral, comme ClickUp : une entr\xE9e par projet, puis les r\xE9glages de l'application. -->
  <nav class="admin-sidebar" id="adminSidebar" hidden>
    <div class="side-group">
      <div class="side-title"><span data-i18n="admin.projects"></span>
        <button type="button" class="side-add" id="navNewProject" data-i18n-title="admin.createProject" hidden>\uFF0B</button>
      </div>
      <div id="projectList" class="side-list"></div>
    </div>
    <div class="side-group" id="appGroup" hidden>
      <div class="side-title"><span data-i18n="admin.app"></span></div>
      <button type="button" class="side-item" data-view="users"><span class="side-icon">\u{1F464}</span><span data-i18n="admin.users"></span></button>
      <button type="button" class="side-item" data-view="workbooks"><span class="side-icon">\u25A6</span><span data-i18n="admin.workbooks"></span></button>
      <button type="button" class="side-item" data-view="backups"><span class="side-icon">\u26C1</span><span data-i18n="admin.backups"></span></button>
    </div>
  </nav>

  <main class="admin-main">
    <div id="adminError" class="admin-error" hidden></div>
    <div id="adminLoading" class="admin-panel admin-empty" data-i18n="admin.loading"></div>

    <!-- Nouveau projet (admin global). -->
    <section id="viewNewProject" class="admin-panel admin-view" hidden>
      <div class="admin-panel-head">
        <h2 data-i18n="admin.createProject"></h2>
        <span class="admin-hint" data-i18n="admin.projectsHint"></span>
      </div>
      <form id="newProjectForm" class="admin-form">
        <input id="newProjectCode" type="text" required maxlength="32" data-i18n-placeholder="admin.codePlaceholder">
        <input id="newProjectName" type="text" required data-i18n-placeholder="admin.projectNamePlaceholder">
        <span id="newProjectColor" class="color-picker"></span>
        <button type="submit" class="btn-primary" data-i18n="admin.createProject"></button>
      </form>
    </section>

    <!-- Un projet : membres, tags, champs personnalis\xE9s et jours travaill\xE9s, en sections repliables. -->
    <section id="viewProject" class="admin-panel admin-view" hidden>
      <div class="admin-panel-head">
        <h2 id="projectTitle"></h2>
        <a id="projectSheetLink" class="admin-hint admin-link-out" target="_blank" rel="noopener" data-i18n="admin.openSheet"></a>
        <a id="projectOpenLink" class="admin-hint admin-link-out" target="_top" data-i18n="admin.openBoard"></a>
      </div>
      <!-- Nom et couleur (registre du classeur central) : admin de l'application seulement. -->
      <details class="admin-section" data-section="identity" id="identitySection" hidden>
        <summary><span data-i18n="admin.identity"></span></summary>
        <p class="admin-hint" data-i18n="admin.identityHint"></p>
        <form id="identityForm" class="admin-form">
          <input id="identityName" type="text" required data-i18n-placeholder="admin.projectNamePlaceholder">
          <span id="identityColor" class="color-picker"></span>
          <button type="submit" class="btn-primary" data-i18n="admin.save"></button>
        </form>
      </details>
      <!-- Description du projet, recopi\xE9e dans l'onglet README du classeur (lecture par Gemini). -->
      <details class="admin-section" data-section="description">
        <summary><span data-i18n="admin.description"></span> <span id="descriptionSummary" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.descriptionHint"></p>
        <form id="descriptionForm" class="admin-form admin-description">
          <textarea id="inputDescription" rows="10" maxlength="20000" data-i18n-placeholder="admin.descriptionPlaceholder"></textarea>
          <button type="submit" class="btn-primary" data-i18n="admin.save"></button>
        </form>
      </details>
      <details class="admin-section" data-section="members" open>
        <summary><span data-i18n="admin.members"></span> <span id="membersCount" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.membersHint"></p>
        <table class="admin-table">
          <thead><tr><th data-i18n="admin.email"></th><th data-i18n="admin.role"></th><th></th></tr></thead>
          <tbody id="membersBody"></tbody>
        </table>
        <form id="memberForm" class="admin-form">
          <select id="newMemberEmail" required></select>
          <select id="newMemberRole">
            <option value="editor" data-i18n="prole.editor"></option>
            <option value="viewer" data-i18n="prole.viewer"></option>
            <option value="admin" data-i18n="prole.admin"></option>
          </select>
          <label class="admin-check" data-i18n-title="admin.notifyTitle"><input type="checkbox" id="newMemberNotify" checked> <span data-i18n="admin.notify"></span></label>
          <button type="submit" class="btn-primary" data-i18n="admin.addMember"></button>
        </form>
      </details>
      <details class="admin-section" data-section="tags" open>
        <summary><span data-i18n="admin.tags"></span> <span id="tagsCount" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.tagsHint"></p>
        <ul id="tagsList" class="admin-tags"></ul>
        <form id="tagForm" class="admin-form">
          <input id="newTagName" type="text" required data-i18n-placeholder="admin.tagPlaceholder">
          <span id="newTagColor" class="color-picker"></span>
          <button type="submit" class="btn-primary" data-i18n="admin.addTag"></button>
        </form>
      </details>
      <details class="admin-section" data-section="fields" open>
        <summary><span data-i18n="admin.fields"></span> <span id="fieldsCount" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.fieldsHint"></p>
        <table class="admin-table admin-fields">
          <thead><tr><th data-i18n="admin.fieldName"></th><th data-i18n="admin.fieldType"></th><th data-i18n="admin.fieldOptions"></th><th data-i18n="admin.fieldOnCard"></th><th></th></tr></thead>
          <tbody id="fieldsBody"></tbody>
        </table>
        <form id="fieldForm" class="admin-form">
          <input id="newFieldName" type="text" required data-i18n-placeholder="admin.fieldPlaceholder">
          <select id="newFieldType"></select>
          <input id="newFieldOptions" type="text" data-i18n-placeholder="admin.optionsPlaceholder" hidden>
          <label class="admin-check"><input type="checkbox" id="newFieldOnCard"> <span data-i18n="admin.fieldOnCard"></span></label>
          <button type="submit" class="btn-primary" data-i18n="admin.addField"></button>
        </form>
      </details>
      <details class="admin-section" data-section="workingDays">
        <summary><span data-i18n="admin.workingDays"></span> <span id="workingDaysSummary" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.workingDaysHint"></p>
        <form id="workingDaysForm" class="admin-form admin-weekdays">
          <span id="workingDaysBoxes" class="admin-weekday-list"></span>
          <button type="submit" class="btn-primary" data-i18n="admin.save"></button>
        </form>
      </details>
      <!-- Lecture par tout le domaine (D-036) : admin de l'application seulement. -->
      <details class="admin-section" data-section="domainRead" id="domainReadSection" hidden>
        <summary><span data-i18n="admin.domainRead"></span> <span id="domainReadSummary" class="admin-count"></span></summary>
        <p class="admin-hint" data-i18n="admin.domainReadHint"></p>
        <label class="admin-check"><input type="checkbox" id="inputDomainRead"> <span data-i18n="admin.domainReadLabel"></span></label>
      </details>
    </section>

    <!-- Utilisateurs de l'application : admin global seulement. -->
    <section id="viewUsers" class="admin-panel admin-view" hidden>
      <div class="admin-panel-head">
        <h2 data-i18n="admin.users"></h2>
        <span class="admin-hint" data-i18n="admin.usersHint"></span>
      </div>
      <table class="admin-table">
        <thead><tr><th data-i18n="admin.email"></th><th data-i18n="admin.name"></th><th data-i18n="admin.role"></th><th data-i18n="admin.active"></th></tr></thead>
        <tbody id="usersBody"></tbody>
      </table>
      <form id="userForm" class="admin-form">
        <input id="newUserEmail" type="email" required list="directoryList" autocomplete="off" data-i18n-placeholder="admin.emailPlaceholder">
        <input id="newUserName" type="text" data-i18n-placeholder="admin.namePlaceholder">
        <select id="newUserRole"><option value="member" data-i18n="role.member"></option><option value="admin" data-i18n="role.admin"></option></select>
        <button type="submit" class="btn-primary" data-i18n="admin.addUser"></button>
      </form>
      <datalist id="directoryList"></datalist>
      <div class="admin-form">
        <button type="button" class="btn-secondary" id="btnRepairAccess" data-i18n="admin.repairAccess"></button>
        <span class="admin-hint" data-i18n="admin.repairAccessHint"></span>
      </div>
      <ul id="repairAccessResult" class="admin-hint" hidden></ul>
    </section>

    <!-- Mod\xE8le des classeurs projet (\xE9volutions, D-030). -->
    <section id="viewWorkbooks" class="admin-panel admin-view" hidden>
      <div class="admin-panel-head">
        <h2 data-i18n="admin.workbooks"></h2>
        <span class="admin-hint" data-i18n="admin.workbooksHint"></span>
      </div>
      <div class="admin-form">
        <button type="button" class="btn-secondary" id="btnCheckWorkbooks" data-i18n="admin.check"></button>
        <button type="button" class="btn-primary" id="btnUpgradeWorkbooks" data-i18n="admin.upgrade" hidden></button>
      </div>
      <table class="admin-table" id="workbooksTable" hidden>
        <thead><tr><th data-i18n="admin.project"></th><th data-i18n="admin.version"></th><th data-i18n="admin.state"></th></tr></thead>
        <tbody id="workbooksBody"></tbody>
      </table>
    </section>

    <!-- Sauvegarde nocturne de tous les classeurs, et restauration d'un projet. -->
    <section id="viewBackups" class="admin-panel admin-view" hidden>
      <div class="admin-panel-head">
        <h2 data-i18n="admin.backups"></h2>
        <span class="admin-hint" data-i18n="admin.backupsHint"></span>
      </div>
      <p id="backupState" class="admin-hint"></p>
      <form id="backupScheduleForm" class="admin-form">
        <label class="admin-check"><input type="checkbox" id="backupEnabled"> <span data-i18n="admin.backupNightly"></span></label>
        <label class="admin-check"><span data-i18n="admin.backupKeep"></span> <input id="backupKeep" type="number" min="1" max="90" step="1" class="admin-number"> <span data-i18n="admin.backupKeepSuffix"></span></label>
        <button type="submit" class="btn-primary" data-i18n="admin.save"></button>
        <button type="button" class="btn-secondary" id="btnBackupNow" data-i18n="admin.backupNow"></button>
      </form>
      <p class="admin-hint"><span data-i18n="admin.backupFolder"></span> <a id="backupFolderLink" class="admin-link-out" target="_blank" rel="noopener"></a></p>
      <form id="backupFolderForm" class="admin-form">
        <input id="backupFolderInput" type="text" data-i18n-placeholder="admin.backupFolderPlaceholder">
        <button type="submit" class="btn-secondary" data-i18n="admin.backupFolderSave"></button>
      </form>
      <p class="admin-hint" data-i18n="admin.backupFolderHint"></p>
      <p id="backupLast" class="admin-hint"></p>
      <h3 class="admin-subtitle" data-i18n="admin.backupList"></h3>
      <p class="admin-hint" data-i18n="admin.restoreHint"></p>
      <table class="admin-table" id="backupsTable" hidden>
        <thead><tr><th data-i18n="admin.backupDate"></th><th data-i18n="admin.state"></th><th data-i18n="admin.restore"></th></tr></thead>
        <tbody id="backupsBody"></tbody>
      </table>
      <p id="backupsEmpty" class="admin-hint" data-i18n="admin.noBackups" hidden></p>
    </section>

    <section id="viewEmpty" class="admin-panel admin-view admin-empty" hidden data-i18n="admin.pickSection"></section>
  </main>
</div>

<div id="busyIndicator" class="busy-indicator" role="status" aria-live="polite" hidden><span class="spinner spinner-sm"></span><span id="busyLabel"></span></div>
<div id="toast"></div>
<script>/*__BOOT__*/<\/script>
<script>/*__ADMIN_JS__*/<\/script>
</body>
</html>
`;

  var admin_default2 = "/* Page Administration : m\xEAmes en-t\xEAte et boutons que le tableau, contenu en panneaux blancs. */\nbody { overflow-y: auto; }\n.admin-title { color: #fff; font-weight: 600; opacity: 0.85; margin-left: 4px; }\n.admin-back { text-decoration: none; display: inline-flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 6px; background: rgba(255, 255, 255, 0.2); color: #fff; border: none; font-size: 14px; font-weight: 500; }\n.admin-back:hover { background: rgba(255, 255, 255, 0.3); }\n.admin-back.help-button { width: 32px; padding: 0; justify-content: center; border-radius: 50%; font-weight: 700; font-size: 16px; }\n.admin-panel .btn-primary { background: #0c66e4; color: #fff; border: none; border-radius: 6px; height: 30px; padding: 0 14px; font-weight: 600; cursor: pointer; }\n.admin-panel .btn-primary:hover { background: #0055cc; }\n.admin-main { flex: 1; min-width: 0; height: auto; overflow-y: auto; padding: 20px 24px 40px; display: flex; flex-direction: column; gap: 20px; }\n.admin-main > * { width: 100%; max-width: 1000px; }\n.admin-panel { background: #fff; border-radius: 12px; padding: 16px 20px; box-shadow: 0 1px 2px rgba(9, 30, 66, 0.25); color: var(--trello-text, #172b4d); }\n.admin-panel-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }\n.admin-panel-head h2 { font-size: 16px; margin: 0; }\n.admin-hint { color: #626f86; font-size: 12px; }\n.admin-error { background: #ffeceb; color: #ae2e24; border-radius: 8px; padding: 10px 14px; }\n.admin-table { width: 100%; border-collapse: collapse; font-size: 13px; }\n.admin-table th { text-align: left; color: #626f86; font-weight: 600; padding: 6px 8px; border-bottom: 1px solid #dcdfe4; }\n.admin-table td { padding: 6px 8px; border-bottom: 1px solid #f1f2f4; vertical-align: middle; }\n.admin-table select, .admin-form input, .admin-form select, .admin-project-pick input, .member-form select {\n  height: 30px; border: 1px solid #c1c7d0; border-radius: 6px; padding: 0 8px; font-size: 13px; background: #fff;\n}\n.admin-form, .member-form { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }\n.admin-form input[type=email] { flex: 1 1 220px; }\n.admin-form input[type=text] { flex: 1 1 160px; }\n.admin-fixed { color: #626f86; font-size: 12px; }\n.link-danger { background: none; border: none; color: #ae2e24; cursor: pointer; font-size: 12px; }\n.link-danger:hover { text-decoration: underline; }\n.admin-project-pick { display: flex; flex-direction: column; gap: 8px; }\n.admin-project-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 120px; overflow-y: auto; }\n.project-chip { border: none; border-radius: 4px; padding: 4px 10px; font-size: 12px; cursor: pointer; background: #dfe1e6; color: #172b4d; }\n.project-chip.selected { outline: 2px solid #0c66e4; outline-offset: 1px; }\n.project-chip .count { opacity: 0.7; margin-left: 4px; }\n.admin-project-members { margin-top: 14px; }\n.admin-project-members h3 { font-size: 14px; margin: 0 0 6px; }\n.admin-empty { color: #626f86; font-size: 13px; }\n.inactive td { color: #8590a2; }\n.admin-page header .header-end { display: flex; gap: 10px; align-items: center; }\n.admin-project-detail { margin-top: 18px; padding-top: 14px; border-top: 1px solid #dcdfe4; }\n.admin-project-detail h3 { font-size: 15px; margin: 0; }\n.admin-project-detail a.admin-hint { color: #0c66e4; text-decoration: none; }\n.admin-tags { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px 16px; margin: 8px 0 0; padding: 0; }\n.admin-tags li { display: flex; align-items: center; gap: 8px; }\n.admin-tags li { position: relative; }\n.tag-color-btn { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px #c1c7d0; cursor: pointer; padding: 0; flex-shrink: 0; }\n.tag-color-btn:hover { box-shadow: 0 0 0 2px #0c66e4; }\n/* Palette : pastilles pr\xE9d\xE9finies, puis \xAB + \xBB pour une couleur libre. */\n.color-picker { display: inline-flex; flex-wrap: wrap; gap: 5px; max-width: 220px; align-items: center; }\n.color-swatch { position: relative; width: 22px; height: 22px; border-radius: 50%; border: 2px solid transparent; padding: 0; cursor: pointer; box-sizing: border-box; }\n.color-swatch:hover { transform: scale(1.12); }\n.color-swatch.selected { border-color: #172b4d; box-shadow: 0 0 0 2px #fff inset; }\n.color-swatch-custom { display: inline-flex; align-items: center; justify-content: center; background: #f1f2f4; color: #626f86; border: 1px dashed #8590a2; font-size: 15px; line-height: 1; overflow: hidden; }\n.color-swatch-custom.selected { border-style: solid; }\n.color-swatch-custom input[type=color] { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }\n.color-popover { position: absolute; top: 28px; left: 0; z-index: 20; padding: 8px; background: #fff; border: 1px solid #dcdfe4; border-radius: 8px; box-shadow: 0 6px 18px rgba(9, 30, 66, 0.18); }\n.admin-form #newMemberEmail { flex: 1 1 220px; }\n.admin-form #newProjectCode { flex: 0 1 140px; text-transform: uppercase; }\n.admin-form #newProjectName { flex: 1 1 220px; }\n.admin-form #newTagName { flex: 1 1 160px; }\n.admin-description { flex-direction: column; align-items: flex-start; }\n.admin-description textarea { width: 100%; box-sizing: border-box; border: 1px solid #c1c7d0; border-radius: 6px; padding: 8px; font: inherit; font-size: 13px; resize: vertical; }\n.admin-bad { color: #ae2e24; }\n.admin-panel .btn-secondary { height: 30px; }\n\n/* Menu lat\xE9ral \xE0 la ClickUp : projets, puis r\xE9glages de l'application. */\nbody.admin-page { overflow: hidden; }\n.admin-layout { flex: 1; min-height: 0; display: flex; }\n.admin-sidebar {\n  width: 250px; flex-shrink: 0; overflow-y: auto; padding: 14px 10px;\n  background: rgba(255, 255, 255, 0.96); border-right: 1px solid #dcdfe4; color: #172b4d;\n  display: flex; flex-direction: column; gap: 18px;\n}\n.side-group { display: flex; flex-direction: column; gap: 2px; }\n.side-title {\n  display: flex; align-items: center; justify-content: space-between; padding: 0 8px 6px;\n  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #626f86;\n}\n.side-add { border: none; background: none; cursor: pointer; font-size: 15px; color: #626f86; width: 24px; height: 24px; border-radius: 4px; padding: 0; }\n.side-add:hover, .side-add.active { background: #e9f2ff; color: #0c66e4; }\n.side-list { display: flex; flex-direction: column; gap: 2px; }\n.side-item {\n  display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 8px; border: none; border-radius: 6px;\n  background: none; color: #172b4d; font-size: 14px; text-align: left; cursor: pointer;\n}\n.side-item:hover { background: #f1f2f4; }\n.side-item.active { background: #e9f2ff; color: #0c66e4; font-weight: 600; }\n.side-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }\n.side-icon { width: 16px; text-align: center; flex-shrink: 0; }\n.side-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.side-code { font-size: 11px; color: #8590a2; }\n.side-empty { font-size: 13px; color: #626f86; padding: 4px 8px; }\n.admin-link-out { color: #0c66e4; text-decoration: none; }\n.admin-link-out:hover { text-decoration: underline; }\n@media (max-width: 760px) {\n  .admin-layout { flex-direction: column; }\n  .admin-sidebar { width: auto; max-height: 40vh; border-right: none; border-bottom: 1px solid #dcdfe4; }\n}\n\n/* Jours travaill\xE9s du projet (D-032). */\n.admin-weekday-list { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }\n.admin-weekday { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; }\n\n/* Sections repliables de la fiche projet ; l'\xE9tat ouvert/ferm\xE9 est retenu par navigateur. */\n.admin-section { border-top: 1px solid #dcdfe4; padding: 10px 0 12px; }\n.admin-section summary { cursor: pointer; font-size: 14px; font-weight: 600; list-style: none; display: flex; align-items: center; gap: 6px; user-select: none; }\n.admin-section summary::-webkit-details-marker { display: none; }\n.admin-section summary::before { content: '\\25B8'; color: #626f86; width: 12px; transition: transform .15s; }\n.admin-section[open] summary::before { transform: rotate(90deg); }\n.admin-section summary:hover { color: #0c66e4; }\n.admin-section > p.admin-hint { margin: 6px 0 8px; }\n.admin-count { color: #626f86; font-weight: 400; font-size: 13px; }\n/* Champs personnalis\xE9s : nom et valeurs se modifient sur place. */\n.admin-fields input[type=text] { width: 100%; box-sizing: border-box; padding: 4px 6px; border: 1px solid transparent; border-radius: 4px; font: inherit; background: transparent; }\n.admin-fields input[type=text]:hover, .admin-fields input[type=text]:focus { border-color: #dfe1e6; background: #fff; }\n.admin-row-acts { white-space: nowrap; text-align: right; }\n.admin-row-acts .link-btn:disabled { opacity: .3; cursor: default; text-decoration: none; }\n.admin-check { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; }\n.admin-form #newFieldOptions { flex: 2 1 220px; }\n.admin-version { color: #fff; opacity: 0.6; font-size: 11px; margin-left: 10px; font-family: ui-monospace, Menlo, Consolas, monospace; }\n\n.admin-number { width: 64px; }\n.admin-subtitle { font-size: 14px; margin: 18px 0 4px; }\n#backupFolderInput { flex: 1; min-width: 220px; }\n";

  var admin_default3 = `// Administration de \`projects\` (DECISIONS.md D-030) : projets et leurs membres
// et tags, utilisateurs de l'application, mod\xE8le des classeurs. Chaque appel
// est rev\xE9rifi\xE9 c\xF4t\xE9 serveur ; la page ne fait que masquer ce qui serait refus\xE9.

const LANG_STORAGE_KEY = 'myassistant_lang';
const STRINGS = {
  fr: {
    'admin.title': 'Administration',
    'admin.back': '\u2190 Retour aux projets',
    'admin.help': 'Aide : guide d\\'utilisation (nouvel onglet)',
    'admin.loading': 'Chargement\u2026',
    'busy.loading': 'Chargement\u2026',
    'busy.saving': 'Enregistrement\u2026',
    'admin.projects': 'Projets',
    'admin.app': 'Application',
    'admin.pickSection': 'Choisis une entr\xE9e dans le menu.',
    'admin.projectsHint': 'Un projet = un classeur partag\xE9 dans Drive. Choisis-en un pour g\xE9rer ses membres et ses tags.',
    'admin.codePlaceholder': 'Code (ex. MIGR)',
    'admin.projectNamePlaceholder': 'Nom du projet',
    'admin.createProject': 'Cr\xE9er le projet',
    'admin.projectCreated': 'Projet {code} cr\xE9\xE9.',
    'admin.noProjects': 'Aucun projet que tu administres.',
    'admin.openSheet': 'Ouvrir le classeur',
    'admin.openBoard': 'Ouvrir le tableau',
    'admin.members': 'Membres',
    'admin.membersHint': 'Le r\xF4le est aussi appliqu\xE9 au partage Drive du classeur : \xE9diteur pour admin et \xE9diteur, lecteur sinon.',
    'admin.notManager': 'Seuls les admins de ce projet voient et g\xE8rent ses membres.',
    'admin.noMembers': 'Aucun membre pour l\\'instant.',
    'admin.addMember': 'Inscrire',
    'admin.notify': 'Envoyer une invitation',
    'admin.notifyTitle': 'Un e-mail de ta part : le projet, son r\xF4le et le lien direct vers l\\'appli. Sans cette case, aucun e-mail ne part.',
    'admin.pickUser': 'Utilisateur\u2026',
    'admin.noUserLeft': 'Tous les utilisateurs actifs sont d\xE9j\xE0 membres.',
    'admin.remove': 'Retirer',
    'admin.confirmRemoveMember': 'Retirer {email} de ce projet (et du partage du classeur) ?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Propos\xE9s sur les cartes du projet. Un tag retir\xE9 reste sur les cartes qui l\\'ont d\xE9j\xE0.',
    'admin.tagPlaceholder': 'Nouveau tag',
    'admin.addTag': 'Ajouter',
    'admin.noTags': 'Aucun tag.',
    'admin.confirmRemoveTag': 'Retirer le tag \xAB {name} \xBB ?',
    'admin.changeColor': 'Changer la couleur',
    'admin.customColor': 'Couleur personnalis\xE9e',
    'admin.fields': 'Champs personnalis\xE9s',
    'admin.fieldsHint': 'Propos\xE9s dans la fiche de chaque t\xE2che du projet, et dans la recherche avanc\xE9e. Un champ retir\xE9 garde ses valeurs dans le classeur, mais n\\'est plus affich\xE9. Le type ne change plus une fois le champ cr\xE9\xE9.',
    'admin.fieldName': 'Nom',
    'admin.fieldType': 'Type',
    'admin.fieldOptions': 'Valeurs de la liste',
    'admin.fieldOnCard': 'Sur la carte',
    'admin.fieldPlaceholder': 'Nouveau champ',
    'admin.optionsPlaceholder': 'Valeurs, s\xE9par\xE9es par des virgules',
    'admin.addField': 'Ajouter',
    'admin.noFields': 'Aucun champ.',
    'admin.moveUp': 'Monter',
    'admin.moveDown': 'Descendre',
    'admin.confirmRemoveField': 'Retirer le champ \xAB {name} \xBB ? Ses valeurs restent dans le classeur mais ne sont plus affich\xE9es.',
    'ftype.text': 'Texte', 'ftype.number': 'Nombre', 'ftype.date': 'Date', 'ftype.select': 'Liste', 'ftype.checkbox': 'Case \xE0 cocher',
    'admin.description': 'Description',
    'admin.descriptionHint': 'Objectif, p\xE9rim\xE8tre, jalons cl\xE9s, acteurs, acronymes : ce texte s\\'affiche en t\xEAte de l\\'onglet README du classeur, avec la description des onglets et des colonnes. Donne le classeur \xE0 Gemini (avec @) : il lit cet onglet pour comprendre le projet. Tous les membres le voient, lecteurs compris : rien de confidentiel.',
    'admin.descriptionPlaceholder': 'Objectif :\\nP\xE9rim\xE8tre :\\nJalons cl\xE9s :\\nActeurs :\\nAcronymes :',
    'admin.descriptionEmpty': '(vide)',
    'admin.workingDays': 'Jours travaill\xE9s',
    'admin.workingDaysHint': 'Dur\xE9es et d\xE9calages des liens du Gantt se comptent en jours travaill\xE9s. Les dates d\xE9j\xE0 pos\xE9es ne bougent pas ; le changement compte \xE0 la prochaine modification du planning.',
    'admin.weekdays': 'Lun,Mar,Mer,Jeu,Ven,Sam,Dim',
    'admin.identity': 'Nom et couleur',
    'admin.identityHint': 'Le nom et la couleur s\\'affichent dans la liste des projets et dans les e-mails. Le code ne change pas : il figure dans les liens d\xE9j\xE0 envoy\xE9s, devant le titre des t\xE2ches dans Google Tasks et dans le nom du classeur.',
    'admin.domainRead': 'Lecture par tout le domaine',
    'admin.domainReadOn': '(ouvert)',
    'admin.domainReadLabel': 'Toute personne du domaine peut consulter ce projet en lecture',
    'admin.domainReadHint': 'Pour un Gantt int\xE9gr\xE9 dans un Google Site, par exemple. Le classeur du projet (et le classeur central, qui liste les projets) passe en \xAB Toute personne du domaine disposant du lien \xBB, en lecture, sans aucun e-mail envoy\xE9. Quiconque l\\'ouvre devient Lecteur, inscrit ou non, sauf un utilisateur d\xE9sactiv\xE9 ; il peut aussi ouvrir le classeur brut s\\'il en a le lien.',
    'admin.domainReadConfirm': 'Ouvrir \xAB {name} \xBB en lecture \xE0 tout le domaine ?',
    'admin.save': 'Enregistrer',
    'admin.users': 'Utilisateurs',
    'admin.usersHint': 'Les personnes qui peuvent utiliser l\\'application. Un administrateur g\xE8re tout et voit tous les projets ; un membre ne voit que ceux o\xF9 il est inscrit.',
    'admin.email': 'Email',
    'admin.name': 'Nom',
    'admin.role': 'R\xF4le',
    'admin.active': 'Actif',
    'admin.emailPlaceholder': 'adresse@domaine.com (ou un nom, pour chercher)',
    'admin.namePlaceholder': 'Nom (facultatif)',
    'admin.addUser': 'Ajouter',
    'admin.repairAccess': 'R\xE9parer les acc\xE8s',
    'admin.repairAccessHint': 'Partage le classeur central \xE0 chaque utilisateur actif, et chaque classeur projet \xE0 ses membres, quand Google ne le fait plus (ajout \xE0 la main dans le classeur, partage retir\xE9 dans Drive). N\\'enl\xE8ve rien, n\\'envoie aucun e-mail.',
    'admin.repairAccessNone': 'Tous les acc\xE8s \xE9taient d\xE9j\xE0 en place.',
    'admin.repairAccessDone': '{n} partage(s) ajout\xE9(s).',
    'admin.workbooks': 'Mod\xE8le des classeurs',
    'admin.workbooksHint': 'Apr\xE8s une mise \xE0 jour de l\\'application, ajoute les colonnes et onglets manquants dans les classeurs projet. Rien n\\'est jamais supprim\xE9.',
    'admin.check': 'V\xE9rifier les classeurs',
    'admin.upgrade': 'Tout mettre \xE0 jour',
    'admin.project': 'Projet',
    'admin.version': 'Version',
    'admin.state': '\xC9tat',
    'admin.upToDate': '\xC0 jour',
    'admin.missing': 'Manque : {list}',
    'admin.behind': 'Version {version} \u2192 {target}',
    'admin.applied': 'Mis \xE0 jour : {list}',
    'admin.backups': 'Sauvegardes',
    'admin.backupsHint': 'Une copie du classeur central et de chaque classeur projet, dans un dossier dat\xE9. Les plus anciennes vont \xE0 la corbeille de Drive.',
    'admin.backupNightly': 'Sauvegarder chaque nuit',
    'admin.backupKeep': 'Garder les',
    'admin.backupKeepSuffix': 'derni\xE8res',
    'admin.backupNow': 'Sauvegarder maintenant',
    'admin.backupOn': 'Sauvegarde automatique : chaque nuit vers {hour} h, par le compte {owner}.',
    'admin.backupOnMine': 'Sauvegarde automatique : chaque nuit vers {hour} h, par ton compte.',
    'admin.backupOff': 'Sauvegarde automatique : coup\xE9e.',
    'admin.backupFolder': 'Dossier des sauvegardes :',
    'admin.backupFolderNone': 'cr\xE9\xE9 \xE0 c\xF4t\xE9 du classeur central \xE0 la premi\xE8re sauvegarde',
    'admin.backupFolderPlaceholder': 'Lien d\\'un autre dossier Drive (vide : \xE0 c\xF4t\xE9 du classeur central)',
    'admin.backupFolderSave': 'Changer de dossier',
    'admin.backupFolderHint': 'Mieux vaut un dossier hors du Drive partag\xE9 des classeurs : une sauvegarde rang\xE9e au m\xEAme endroit dispara\xEEt avec lui. Les sauvegardes d\xE9j\xE0 faites restent dans l\\'ancien dossier. Ce dossier contient les donn\xE9es de tous les projets : ne le partage qu\\'aux administrateurs.',
    'admin.backupLast': 'Derni\xE8re sauvegarde : {date} par {by}, {count} classeurs copi\xE9s.',
    'admin.backupLastErrors': 'Derni\xE8re sauvegarde incompl\xE8te ({date}) : {errors}',
    'admin.backupDone': 'Sauvegarde faite : {count} classeurs copi\xE9s.',
    'admin.backupList': 'Sauvegardes gard\xE9es',
    'admin.restoreHint': 'Restaurer remet les t\xE2ches, tags, activit\xE9, versions, champs et r\xE9glages du projet tels qu\\'ils \xE9taient, dans le m\xEAme classeur : les liens, les partages et les membres ne changent pas. L\\'\xE9tat d\\'avant est d\\'abord copi\xE9 dans le dossier des sauvegardes.',
    'admin.backupDate': 'Date',
    'admin.backupComplete': 'Compl\xE8te',
    'admin.backupPartial': 'Incompl\xE8te',
    'admin.restore': 'Restaurer un projet',
    'admin.restoreBtn': 'Restaurer',
    'admin.restorePick': 'Projet\u2026',
    'admin.confirmRestore': 'Remettre le projet {code} tel qu\\'il \xE9tait le {date} ? Tout ce qui a \xE9t\xE9 fait depuis dans ce projet (cartes, commentaires, versions) sera remplac\xE9. Une copie de l\\'\xE9tat actuel est gard\xE9e dans le dossier des sauvegardes.',
    'admin.restored': 'Projet {code} restaur\xE9. Copie de l\\'\xE9tat d\\'avant : {url}',
    'admin.noBackups': 'Aucune sauvegarde pour l\\'instant.',
    'admin.saved': 'Enregistr\xE9.',
    'mailAuth.memberAdded': 'Membre inscrit, mais l\\'invitation n\\'est pas partie : retire-le puis r\xE9ajoute-le une fois l\\'envoi autoris\xE9.',
    'mailAuth.text': 'Ton compte n\\'a pas encore autoris\xE9 MyAssistant \xE0 envoyer des e-mails. Clique sur \xAB Autoriser l\\'envoi d\\'e-mails \xBB, accepte l\\'\xE9cran Google (tu peux tout cocher), puis recommence.',
    'mailAuth.button': 'Autoriser l\\'envoi d\\'e-mails',
    'mailAuth.close': 'Fermer',
    'role.admin': 'Administrateur',
    'role.member': 'Membre',
    'prole.admin': 'Admin du projet',
    'prole.editor': '\xC9diteur',
    'prole.viewer': 'Lecteur',
    'error': 'Erreur : {message}'
  },
  en: {
    'admin.title': 'Administration',
    'admin.back': '\u2190 Back to projects',
    'admin.help': 'Help: user guide, in French (new tab)',
    'admin.loading': 'Loading\u2026',
    'busy.loading': 'Loading\u2026',
    'busy.saving': 'Saving\u2026',
    'admin.projects': 'Projects',
    'admin.app': 'Application',
    'admin.pickSection': 'Pick an entry in the menu.',
    'admin.projectsHint': 'A project is a workbook shared in Drive. Pick one to manage its members and tags.',
    'admin.codePlaceholder': 'Code (e.g. MIGR)',
    'admin.projectNamePlaceholder': 'Project name',
    'admin.createProject': 'Create project',
    'admin.projectCreated': 'Project {code} created.',
    'admin.noProjects': 'No project you administer.',
    'admin.openSheet': 'Open the workbook',
    'admin.openBoard': 'Open the board',
    'admin.members': 'Members',
    'admin.membersHint': 'The role is also applied to the workbook\\'s Drive sharing: editor for admins and editors, viewer otherwise.',
    'admin.notManager': 'Only this project\\'s admins see and manage its members.',
    'admin.noMembers': 'No members yet.',
    'admin.addMember': 'Add',
    'admin.notify': 'Send an invitation',
    'admin.notifyTitle': 'An e-mail from you: the project, their role and a direct link to the app. Unchecked, no e-mail is sent.',
    'admin.pickUser': 'User\u2026',
    'admin.noUserLeft': 'Every active user is already a member.',
    'admin.remove': 'Remove',
    'admin.confirmRemoveMember': 'Remove {email} from this project (and from the workbook\\'s sharing)?',
    'admin.tags': 'Tags',
    'admin.tagsHint': 'Offered on the project\\'s cards. A removed tag stays on cards that already have it.',
    'admin.tagPlaceholder': 'New tag',
    'admin.addTag': 'Add',
    'admin.noTags': 'No tags.',
    'admin.confirmRemoveTag': 'Remove tag "{name}"?',
    'admin.fields': 'Custom fields',
    'admin.fieldsHint': 'Shown on every task form of the project, and in the advanced search. A removed field keeps its values in the workbook but is no longer shown. The type cannot change once the field is created.',
    'admin.fieldName': 'Name',
    'admin.fieldType': 'Type',
    'admin.fieldOptions': 'List values',
    'admin.fieldOnCard': 'On the card',
    'admin.fieldPlaceholder': 'New field',
    'admin.optionsPlaceholder': 'Values, separated by commas',
    'admin.addField': 'Add',
    'admin.noFields': 'No fields.',
    'admin.moveUp': 'Move up',
    'admin.moveDown': 'Move down',
    'admin.confirmRemoveField': 'Remove field "{name}"? Its values stay in the workbook but are no longer shown.',
    'ftype.text': 'Text', 'ftype.number': 'Number', 'ftype.date': 'Date', 'ftype.select': 'List', 'ftype.checkbox': 'Checkbox',
    'admin.changeColor': 'Change colour',
    'admin.customColor': 'Custom colour',
    'admin.description': 'Description',
    'admin.descriptionHint': 'Goal, scope, key milestones, stakeholders, acronyms: this text opens the README tab of the workbook, followed by a description of the tabs and columns. Give the workbook to Gemini (with @): it reads this tab to understand the project. Every member sees it, viewers included: nothing confidential.',
    'admin.descriptionPlaceholder': 'Goal:\\nScope:\\nKey milestones:\\nStakeholders:\\nAcronyms:',
    'admin.descriptionEmpty': '(empty)',
    'admin.workingDays': 'Working days',
    'admin.workingDaysHint': 'Gantt durations and link lags count working days. Dates already set do not move; the change applies at the next planning edit.',
    'admin.weekdays': 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
    'admin.identity': 'Name and colour',
    'admin.identityHint': 'The name and colour show in the project list and in e-mails. The code does not change: it appears in links already sent, before task titles in Google Tasks and in the workbook\\'s name.',
    'admin.domainRead': 'Read access for the whole domain',
    'admin.domainReadOn': '(open)',
    'admin.domainReadLabel': 'Anyone in the domain can view this project',
    'admin.domainReadHint': 'For a Gantt embedded in a Google Site, for instance. The project workbook (and the central workbook, which lists projects) switches to "Anyone in the domain with the link", view only, with no email sent. Whoever opens it becomes a Viewer, registered or not, except a deactivated user; they can also open the raw workbook if they have its link.',
    'admin.domainReadConfirm': 'Open "{name}" read-only to the whole domain?',
    'admin.save': 'Save',
    'admin.users': 'Users',
    'admin.usersHint': 'People who can use the app. An administrator manages everything and sees every project; a member only sees the projects they belong to.',
    'admin.email': 'Email',
    'admin.name': 'Name',
    'admin.role': 'Role',
    'admin.active': 'Active',
    'admin.emailPlaceholder': 'name@domain.com (or a name, to search)',
    'admin.namePlaceholder': 'Name (optional)',
    'admin.addUser': 'Add',
    'admin.repairAccess': 'Repair access',
    'admin.repairAccessHint': 'Shares the central workbook with every active user, and each project workbook with its members, when Google no longer does (added by hand in the workbook, share removed in Drive). Removes nothing, sends no e-mail.',
    'admin.repairAccessNone': 'All access was already in place.',
    'admin.repairAccessDone': '{n} share(s) added.',
    'admin.workbooks': 'Workbook model',
    'admin.workbooksHint': 'After an app update, adds the missing columns and tabs to the project workbooks. Nothing is ever deleted.',
    'admin.check': 'Check workbooks',
    'admin.upgrade': 'Update all',
    'admin.project': 'Project',
    'admin.version': 'Version',
    'admin.state': 'State',
    'admin.upToDate': 'Up to date',
    'admin.missing': 'Missing: {list}',
    'admin.behind': 'Version {version} \u2192 {target}',
    'admin.applied': 'Updated: {list}',
    'admin.backups': 'Backups',
    'admin.backupsHint': 'A copy of the central workbook and of every project workbook, in a dated folder. The oldest go to the Drive trash.',
    'admin.backupNightly': 'Back up every night',
    'admin.backupKeep': 'Keep the last',
    'admin.backupKeepSuffix': '',
    'admin.backupNow': 'Back up now',
    'admin.backupOn': 'Automatic backup: every night around {hour}:00, by the account {owner}.',
    'admin.backupOnMine': 'Automatic backup: every night around {hour}:00, by your account.',
    'admin.backupOff': 'Automatic backup: off.',
    'admin.backupFolder': 'Backup folder:',
    'admin.backupFolderNone': 'created next to the central workbook on the first backup',
    'admin.backupFolderPlaceholder': 'Link to another Drive folder (empty: next to the central workbook)',
    'admin.backupFolderSave': 'Change folder',
    'admin.backupFolderHint': 'A folder outside the workbooks\\' shared drive is safer: a backup stored in the same place disappears with it. Backups already made stay in the old folder. This folder holds every project\\'s data: share it with admins only.',
    'admin.backupLast': 'Last backup: {date} by {by}, {count} workbooks copied.',
    'admin.backupLastErrors': 'Last backup incomplete ({date}): {errors}',
    'admin.backupDone': 'Backup done: {count} workbooks copied.',
    'admin.backupList': 'Backups kept',
    'admin.restoreHint': 'Restoring puts the project\\'s tasks, tags, activity, versions, fields and settings back as they were, in the same workbook: links, sharing and members do not change. The current state is first copied into the backup folder.',
    'admin.backupDate': 'Date',
    'admin.backupComplete': 'Complete',
    'admin.backupPartial': 'Incomplete',
    'admin.restore': 'Restore a project',
    'admin.restoreBtn': 'Restore',
    'admin.restorePick': 'Project\u2026',
    'admin.confirmRestore': 'Put project {code} back as it was on {date}? Everything done in this project since then (cards, comments, versions) will be replaced. A copy of the current state is kept in the backup folder.',
    'admin.restored': 'Project {code} restored. Copy of the previous state: {url}',
    'admin.noBackups': 'No backup yet.',
    'admin.saved': 'Saved.',
    'mailAuth.memberAdded': 'Member added, but the invitation was not sent: remove and add them again once sending is allowed.',
    'mailAuth.text': 'Your account has not yet allowed MyAssistant to send e-mails. Click \xAB Allow sending e-mails \xBB, accept Google\\'s screen (you can tick everything), then try again.',
    'mailAuth.button': 'Allow sending e-mails',
    'mailAuth.close': 'Close',
    'role.admin': 'Administrator',
    'role.member': 'Member',
    'prole.admin': 'Project admin',
    'prole.editor': 'Editor',
    'prole.viewer': 'Viewer',
    'error': 'Error: {message}'
  }
};

let currentLang = 'fr';
try { currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) { /* stockage indisponible */ }

function t(key, vars) {
  let s = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === currentLang));
}

// Sheets r\xE9pond souvent en plusieurs secondes : une pastille signale chaque appel en cours
// (\xAB Enregistrement\u2026 \xBB d\xE8s qu'une \xE9criture attend), et quitter la page pendant une \xE9criture
// demande confirmation (au mieux : le bac \xE0 sable Apps Script peut ne pas relayer l'alerte).
const SILENT_CALLS = ['searchPeople', 'getCurrentUser'];
const pendingCalls = { read: 0, write: 0 };
let busyTimer = null;
function trackCall(name, delta) {
  if (SILENT_CALLS.indexOf(name) >= 0) return;
  pendingCalls[/^(get|list|check)/.test(name) ? 'read' : 'write'] += delta;
  clearTimeout(busyTimer);
  const el = document.getElementById('busyIndicator');
  const overlay = document.getElementById('loadingOverlay');
  const covered = overlay && overlay.classList.contains('visible') && !pendingCalls.write;
  if ((!pendingCalls.read && !pendingCalls.write) || covered) { el.hidden = true; return; }
  // Court d\xE9lai avant d'appara\xEEtre : une r\xE9ponse rapide ne fait pas clignoter la pastille.
  busyTimer = setTimeout(() => {
    document.getElementById('busyLabel').textContent = t(pendingCalls.write ? 'busy.saving' : 'busy.loading');
    el.hidden = false;
  }, el.hidden ? 300 : 0);
}
window.addEventListener('beforeunload', e => {
  if (!pendingCalls.write) return;
  e.preventDefault();
  e.returnValue = '';
});

/** Bouton dont l'action attend le serveur : d\xE9sactiv\xE9 (pas de double envoi) et un spinner. */
function setBusy(btn, on) {
  btn.disabled = !!on;
  btn.classList.toggle('is-busy', !!on);
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
}

function run(name) {
  const args = Array.prototype.slice.call(arguments, 1);
  trackCall(name, 1);
  return new Promise((resolve, reject) => {
    const settle = fn => value => { trackCall(name, -1); fn(value); };
    const runner = google.script.run.withSuccessHandler(settle(resolve)).withFailureHandler(settle(reject));
    runner['api_' + name].apply(runner, args);
  });
}

function failure(err) {
  const message = (err && err.message) || String(err);
  const link = mailAuthLink(message);
  // Repli rare : l'envoi a \xE9chou\xE9 apr\xE8s l'inscription (le serveur v\xE9rifie l'autorisation avant).
  if (link !== null) { showMailAuth(link, message.indexOf('Membre inscrit') >= 0 ? t('mailAuth.memberAdded') : ''); return; }
  showToast(t('error', { message }), true);
}

// --- Autorisation d'envoyer des e-mails -------------------------------------------
// Le serveur joint \`[mail-auth:URL]\` \xE0 son message quand le compte connect\xE9 n'a
// pas encore accord\xE9 l'envoi d'e-mails : on en fait un bandeau avec un bouton
// qui ouvre l'\xE9cran de consentement Google (service/notify.ts).

const MAIL_AUTH_RE = /\\[mail-auth:([^\\]\\s]*)\\]/;

/** Lien d'autorisation contenu dans un message du serveur, ou null. */
function mailAuthLink(message) {
  const m = MAIL_AUTH_RE.exec(String(message || ''));
  return m ? m[1] : null;
}

function showMailAuth(url, lead) {
  let box = document.getElementById('mailAuth');
  if (!box) {
    box = document.createElement('div');
    box.id = 'mailAuth';
    box.className = 'mail-auth';
    box.setAttribute('role', 'alert');
    document.body.appendChild(box);
  }
  box.innerHTML = '<p>' + escapeHtml((lead ? lead + ' ' : '') + t('mailAuth.text')) + '</p>'
    + '<div class="mail-auth-actions">'
    + (url ? '<a class="mail-auth-go" target="_blank" rel="noopener" href="' + escapeHtml(url) + '">' + escapeHtml(t('mailAuth.button')) + '</a>' : '')
    + '<button type="button" class="mail-auth-close">' + escapeHtml(t('mailAuth.close')) + '</button></div>';
  box.querySelector('.mail-auth-close').addEventListener('click', () => box.remove());
}

function escapeHtml(str) {
  if (str === undefined || str === null || str === '') return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let toastTimer = null;
function showToast(message, isError) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, isError ? 6000 : 3000);
}

function appUrl(params) {
  const base = typeof BOOT !== 'undefined' && BOOT.appUrl ? BOOT.appUrl : '';
  const q = Object.keys(params || {}).map(k => k + '=' + encodeURIComponent(params[k])).join('&');
  return base + (q ? (base.indexOf('?') >= 0 ? '&' : '?') + q : '');
}

// --- \xC9tat -----------------------------------------------------------------------

let sessionInfo = null;
let users = [];
let selected = null; // ProjectInfo du projet ouvert
let tags = [];
let fields = [];
let description = ''; // description du projet ouvert (onglet Settings)
const FIELD_TYPES = ['text', 'number', 'date', 'select', 'checkbox'];

const isGlobalAdmin = () => !!(sessionInfo && sessionInfo.globalRole === 'admin');

/** Build d\xE9ploy\xE9 (commit et date du bundle), pour v\xE9rifier qu'on a coll\xE9 le bon. */
function showBuildVersion() {
  const sha = typeof BOOT !== 'undefined' && BOOT.build ? String(BOOT.build) : '';
  const date = typeof BOOT !== 'undefined' && BOOT.buildDate ? String(BOOT.buildDate) : '';
  document.querySelectorAll('.build-version').forEach(el => {
    el.textContent = sha ? 'Build ' + sha + (date ? ' \xB7 ' + date.slice(0, 10) : '') : '';
    el.title = date ? date.replace('T', ' ').slice(0, 16) + ' UTC' : '';
  });
}

function boot() {
  showBuildVersion();
  applyTranslations();
  document.getElementById('backLink').href = appUrl();
  document.getElementById('helpLink').href = appUrl({ page: 'aide' });
  wire();
  // La liste des utilisateurs part en m\xEAme temps que la session au lieu d'attendre sa r\xE9ponse.
  const usersCall = run('listUsers');
  usersCall.catch(() => {}); // affich\xE9e seulement si la session ouvre l'administration
  run('getSession').then(s => {
    sessionInfo = s;
    resetNewProjectColor();
    document.getElementById('adminLoading').hidden = true;
    if (s.setupError) { showError(s.setupError); return; }
    const managed = s.projects.filter(p => p.role === 'admin');
    if (!isGlobalAdmin() && !managed.length) { showError(t('admin.notManager')); return; }
    document.getElementById('adminSidebar').hidden = false;
    document.getElementById('navNewProject').hidden = !isGlobalAdmin();
    document.getElementById('appGroup').hidden = !isGlobalAdmin();
    renderProjectList();
    usersCall.then(list => { users = list; renderUsers(); renderMemberChoices(); }, failure);
    const wanted = String((typeof BOOT !== 'undefined' && BOOT.project) || '').toUpperCase();
    const first = managed.find(p => p.code === wanted) || managed[0];
    if (first) openProject(first.code);
    else showView(isGlobalAdmin() ? 'newProject' : 'empty');
  }, err => { document.getElementById('adminLoading').hidden = true; showError(err.message || String(err)); });
}

function showError(message) {
  const box = document.getElementById('adminError');
  box.textContent = message;
  box.hidden = false;
}

// --- Projets --------------------------------------------------------------------

/** Une seule section visible \xE0 droite ; l'entr\xE9e du menu correspondante est surlign\xE9e. */
let currentView = '';
function showView(name) {
  currentView = name;
  ['newProject', 'project', 'users', 'workbooks', 'backups', 'empty'].forEach(v => {
    document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1)).hidden = v !== name;
  });
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  document.getElementById('navNewProject').classList.toggle('active', name === 'newProject');
  if (name !== 'project') { selected = null; renderProjectList(); }
  if (name === 'backups') loadBackups();
}

function renderProjectList() {
  const box = document.getElementById('projectList');
  const managed = sessionInfo.projects.filter(p => p.role === 'admin');
  box.innerHTML = managed.length
    ? managed.map(p => \`<button type="button" class="side-item\${selected && selected.code === p.code ? ' active' : ''}" data-code="\${escapeHtml(p.code)}">
        <span class="side-dot" style="background:\${escapeHtml(p.color || '#8590a2')}"></span><span class="side-label">\${escapeHtml(p.name)}</span><span class="side-code">\${escapeHtml(p.code)}</span>
      </button>\`).join('')
    : \`<span class="side-empty">\${escapeHtml(t('admin.noProjects'))}</span>\`;
  box.querySelectorAll('[data-code]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.code)));
}

function openProject(code) {
  Promise.all([run('getProject', code), run('listTags', code), run('listFields', code), run('getProjectDescription', code)]).then(([project, list, fieldList, desc]) => {
    showView('project');
    selected = project;
    tags = list;
    fields = fieldList;
    description = (desc && desc.description) || '';
    renderDescription();
    renderProjectList();
    document.getElementById('projectTitle').textContent = project.name + ' (' + project.code + ')';
    const sheet = document.getElementById('projectSheetLink');
    sheet.href = project.workbookUrl || '#';
    sheet.hidden = !project.workbookUrl;
    document.getElementById('projectOpenLink').href = appUrl({ projet: project.code });
    renderMembers();
    renderTags();
    renderFields();
    renderWorkingDays();
    renderDomainRead();
    renderIdentity();
  }, failure);
}

// --- Nom et couleur ---------------------------------------------------------------

function renderIdentity() {
  document.getElementById('identitySection').hidden = !isGlobalAdmin();
  document.getElementById('identityName').value = selected.name;
  mountColorPicker(document.getElementById('identityColor'), selected.color);
}

function saveIdentity(e) {
  e.preventDefault();
  const name = document.getElementById('identityName').value.trim();
  const color = document.getElementById('identityColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('saveProjectIdentity', selected.code, { name, color }).then(project => {
    setBusy(btn, false);
    selected.name = project.name;
    selected.color = project.color;
    sessionInfo.projects.forEach(p => { if (p.code === project.code) { p.name = project.name; p.color = project.color; } });
    document.getElementById('projectTitle').textContent = project.name + ' (' + project.code + ')';
    renderProjectList();
    renderIdentity();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Lecture par tout le domaine (D-036) -------------------------------------------

function renderDomainRead() {
  document.getElementById('domainReadSection').hidden = !isGlobalAdmin();
  document.getElementById('inputDomainRead').checked = !!selected.domainRead;
  document.getElementById('domainReadSummary').textContent = selected.domainRead ? t('admin.domainReadOn') : '';
}

function saveDomainRead(e) {
  const box = e.target;
  const on = box.checked;
  if (on && !window.confirm(t('admin.domainReadConfirm', { name: selected.name }))) { box.checked = false; return; }
  box.disabled = true;
  run('saveProjectSettings', selected.code, { domainRead: on }).then(project => {
    box.disabled = false;
    selected.domainRead = project.domainRead;
    renderDomainRead();
    showToast(t('admin.saved'));
  }, err => { box.disabled = false; failure(err); renderDomainRead(); });
}

// --- Description (onglet README du classeur) ---------------------------------------

function renderDescription() {
  document.getElementById('inputDescription').value = description;
  document.getElementById('descriptionSummary').textContent = description ? '' : t('admin.descriptionEmpty');
}

function saveDescription(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  const text = document.getElementById('inputDescription').value;
  setBusy(btn, true);
  // La langue de l'appli fixe celle de l'onglet README.
  run('saveProjectSettings', selected.code, { description: text, lang: currentLang }).then(() => {
    setBusy(btn, false);
    description = text.trim();
    renderDescription();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Jours travaill\xE9s (D-032) --------------------------------------------------

function renderWorkingDays() {
  const days = selected.workingDays || [1, 2, 3, 4, 5];
  const names = t('admin.weekdays').split(',');
  document.getElementById('workingDaysBoxes').innerHTML = names.map((name, i) => \`<label class="admin-weekday">
      <input type="checkbox" value="\${i + 1}"\${days.indexOf(i + 1) >= 0 ? ' checked' : ''}> \${escapeHtml(name)}
    </label>\`).join('');
  document.getElementById('workingDaysSummary').textContent = days.length === 7 ? '' : '(' + names.filter((n, i) => days.indexOf(i + 1) >= 0).join(', ') + ')';
}

function saveWorkingDays(e) {
  e.preventDefault();
  const days = Array.from(document.querySelectorAll('#workingDaysBoxes input:checked')).map(b => Number(b.value));
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('saveProjectSettings', selected.code, { workingDays: days }).then(project => {
    setBusy(btn, false);
    selected.workingDays = project.workingDays;
    renderWorkingDays();
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); renderWorkingDays(); });
}

function resetNewProjectColor() {
  mountColorPicker(document.getElementById('newProjectColor'), nextFreeColor(((sessionInfo && sessionInfo.projects) || []).map(p => p.color)));
}

function createProject(e) {
  e.preventDefault();
  const code = document.getElementById('newProjectCode').value.trim();
  const name = document.getElementById('newProjectName').value.trim();
  const color = document.getElementById('newProjectColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('createProject', { code, name, color }).then(project => {
    setBusy(btn, false);
    e.target.reset();
    resetNewProjectColor();
    showToast(t('admin.projectCreated', { code: project.code }));
    return run('getSession').then(s => { sessionInfo = s; renderProjectList(); openProject(project.code); });
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Membres --------------------------------------------------------------------

function renderMembers() {
  const body = document.getElementById('membersBody');
  const members = selected.members || [];
  body.innerHTML = members.length ? members.map(m => \`<tr>
      <td>\${escapeHtml(m.email)}\${userName(m.email) ? \` <span class="admin-fixed">\${escapeHtml(userName(m.email))}</span>\` : ''}</td>
      <td><select data-email="\${escapeHtml(m.email)}">\${['admin', 'editor', 'viewer'].map(r => \`<option value="\${r}"\${r === m.role ? ' selected' : ''}>\${escapeHtml(t('prole.' + r))}</option>\`).join('')}</select></td>
      <td><button type="button" class="link-danger" data-remove="\${escapeHtml(m.email)}">\${escapeHtml(t('admin.remove'))}</button></td>
    </tr>\`).join('') : \`<tr><td colspan="3" class="admin-empty">\${escapeHtml(t('admin.noMembers'))}</td></tr>\`;
  document.getElementById('membersCount').textContent = '(' + members.length + ')';
  body.querySelectorAll('select').forEach(sel => sel.addEventListener('change', () => saveMember(sel.dataset.email, sel.value)));
  body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveMember', { email: b.dataset.remove }))) return;
    run('deleteMember', selected.code, b.dataset.remove).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => { failure(err); renderMembers(); });
  }));
  renderMemberChoices();
}

function userName(email) {
  const u = users.find(x => x.email === email);
  return u && u.name && u.name !== email ? u.name : '';
}

/** On n'inscrit que des utilisateurs actifs de l'app qui ne sont pas d\xE9j\xE0 membres. */
function renderMemberChoices() {
  const select = document.getElementById('newMemberEmail');
  if (!selected) return;
  const taken = new Set((selected.members || []).map(m => m.email));
  const free = users.filter(u => u.active && !taken.has(u.email));
  select.innerHTML = free.length
    ? \`<option value="">\${escapeHtml(t('admin.pickUser'))}</option>\` + free.map(u => \`<option value="\${escapeHtml(u.email)}">\${escapeHtml(u.name && u.name !== u.email ? u.name + ' \xB7 ' + u.email : u.email)}</option>\`).join('')
    : \`<option value="">\${escapeHtml(t('admin.noUserLeft'))}</option>\`;
}

function saveMember(email, role, notify) {
  const code = selected.code;
  return run('saveMember', code, { email, role, notify: !!notify }).then(list => { selected.members = list; renderMembers(); showToast(t('admin.saved')); }, err => {
    failure(err);
    // L'invitation a pu \xE9chouer apr\xE8s l'inscription : on relit la liste.
    run('getProject', code).then(p => { if (selected && selected.code === code) { selected.members = p.members; renderMembers(); } }, () => renderMembers());
  });
}

// --- Couleurs -------------------------------------------------------------------

// Les 8 premi\xE8res sont celles du Gantt (gantt.js), puis des teintes plus
// claires pour varier les tags ; \xAB + \xBB ouvre le s\xE9lecteur libre du navigateur.
const COLOR_PALETTE = [
  '#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948',
  '#00a3bf', '#8f7ee7', '#a54800', '#8590a2',
  '#9fc5f8', '#ffc8a8', '#a7e3c4', '#fbe08a', '#f5c6dc', '#d3d6dc',
];

/** Texte noir ou blanc selon la couleur de fond (m\xEAme r\xE8gle que client.js). */
function contrastText(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#1f2937';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#1f2937' : '#ffffff';
}

/** Premi\xE8re couleur de la palette pas encore prise, pour proposer un tag distinct. */
function nextFreeColor(used) {
  const taken = new Set(used.map(c => String(c || '').toLowerCase()));
  return COLOR_PALETTE.find(c => !taken.has(c)) || COLOR_PALETTE[0];
}

/**
 * Pastilles de la palette + \xAB + \xBB pour une couleur libre, dans \`host\`.
 * La valeur courante est dans host.dataset.value ; onPick est appel\xE9 \xE0 chaque choix.
 */
function mountColorPicker(host, value, onPick) {
  const current = String(value || '').toLowerCase();
  const custom = current && !COLOR_PALETTE.includes(current);
  host.dataset.value = current;
  host.innerHTML = COLOR_PALETTE.map(c => \`<button type="button" class="color-swatch\${c === current ? ' selected' : ''}" data-color="\${c}" style="background:\${c}" title="\${c}"></button>\`).join('')
    + \`<label class="color-swatch color-swatch-custom\${custom ? ' selected' : ''}" title="\${escapeHtml(t('admin.customColor'))}"\${custom ? \` style="background:\${escapeHtml(current)}"\` : ''}><span\${custom ? ' hidden' : ''}>+</span>\`
    + \`<input type="color" value="\${escapeHtml(custom ? current : '#4f8cff')}"></label>\`;
  const pick = color => {
    host.dataset.value = color;
    host.querySelectorAll('.color-swatch').forEach(b => b.classList.toggle('selected', b.dataset.color === color));
    const customBtn = host.querySelector('.color-swatch-custom');
    const isCustom = !COLOR_PALETTE.includes(color);
    customBtn.classList.toggle('selected', isCustom);
    customBtn.style.background = isCustom ? color : '';
    customBtn.querySelector('span').hidden = isCustom;
    if (onPick) onPick(color);
  };
  host.querySelectorAll('button.color-swatch').forEach(b => b.addEventListener('click', () => pick(b.dataset.color)));
  // \`change\` et non \`input\` : le s\xE9lecteur natif envoie un \`input\` par mouvement de souris.
  host.querySelector('input[type=color]').addEventListener('change', e => pick(e.target.value.toLowerCase()));
}

function closeColorPopovers() {
  document.querySelectorAll('.color-popover').forEach(p => p.remove());
}

// --- Tags -----------------------------------------------------------------------

function renderTags() {
  const list = document.getElementById('tagsList');
  list.innerHTML = tags.length ? tags.map(tag => \`<li>
      <button type="button" class="tag-color-btn" data-id="\${escapeHtml(tag.id)}" title="\${escapeHtml(t('admin.changeColor'))}" style="background:\${escapeHtml(tag.color || '#dfe1e6')}"></button>
      <span class="chip" style="background:\${escapeHtml(tag.color || '#dfe1e6')};color:\${contrastText(tag.color)}">\${escapeHtml(tag.name)}</span>
      <button type="button" class="link-danger" data-remove="\${escapeHtml(tag.id)}" data-name="\${escapeHtml(tag.name)}">\${escapeHtml(t('admin.remove'))}</button>
    </li>\`).join('') : \`<li class="admin-empty">\${escapeHtml(t('admin.noTags'))}</li>\`;
  document.getElementById('tagsCount').textContent = '(' + tags.length + ')';
  list.querySelectorAll('.tag-color-btn').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const wasOpen = btn.parentElement.querySelector('.color-popover');
    closeColorPopovers();
    if (wasOpen) return;
    const tag = tags.find(x => x.id === btn.dataset.id);
    const pop = document.createElement('div');
    pop.className = 'color-popover color-picker';
    pop.addEventListener('click', ev => ev.stopPropagation());
    btn.parentElement.appendChild(pop);
    mountColorPicker(pop, tag.color, color => {
      closeColorPopovers();
      if (color === String(tag.color || '').toLowerCase()) return;
      run('saveTag', selected.code, { id: tag.id, name: tag.name, color }).then(next => { tags = next; renderTags(); }, failure);
    });
  }));
  list.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(t('admin.confirmRemoveTag', { name: b.dataset.name }))) return;
    run('deleteTag', selected.code, b.dataset.remove).then(next => { tags = next; renderTags(); }, failure);
  }));
  resetNewTagColor();
}

function resetNewTagColor() {
  mountColorPicker(document.getElementById('newTagColor'), nextFreeColor(tags.map(x => x.color)));
}

function addTag(e) {
  e.preventDefault();
  const name = document.getElementById('newTagName').value.trim();
  const color = document.getElementById('newTagColor').dataset.value;
  const btn = e.target.querySelector('button[type=submit]');
  if (!name || btn.disabled) return;
  setBusy(btn, true);
  run('saveTag', selected.code, { name, color }).then(next => { setBusy(btn, false); tags = next; e.target.reset(); renderTags(); }, err => { setBusy(btn, false); failure(err); });
}

// --- Champs personnalis\xE9s --------------------------------------------------------

function renderFields() {
  const body = document.getElementById('fieldsBody');
  body.innerHTML = fields.length ? fields.map((f, i) => \`<tr data-id="\${escapeHtml(f.id)}">
      <td><input type="text" data-field="name" value="\${escapeHtml(f.name)}"></td>
      <td>\${escapeHtml(t('ftype.' + f.type))}</td>
      <td>\${f.type === 'select' ? \`<input type="text" data-field="options" value="\${escapeHtml(f.options.join(', '))}">\` : ''}</td>
      <td><input type="checkbox" data-field="onCard"\${f.onCard ? ' checked' : ''}></td>
      <td class="admin-row-acts">
        <button type="button" class="link-btn" data-move="-1" title="\${escapeHtml(t('admin.moveUp'))}"\${i ? '' : ' disabled'}>\u2191</button>
        <button type="button" class="link-btn" data-move="1" title="\${escapeHtml(t('admin.moveDown'))}"\${i < fields.length - 1 ? '' : ' disabled'}>\u2193</button>
        <button type="button" class="link-danger" data-remove>\${escapeHtml(t('admin.remove'))}</button>
      </td>
    </tr>\`).join('') : \`<tr><td colspan="5" class="admin-empty">\${escapeHtml(t('admin.noFields'))}</td></tr>\`;
  document.getElementById('fieldsCount').textContent = '(' + fields.length + ')';
  const done = next => { fields = next; renderFields(); };
  // Une erreur (nom en double, liste vide) remet la ligne comme avant.
  const undo = err => { failure(err); renderFields(); };
  body.querySelectorAll('tr[data-id]').forEach(tr => {
    const f = fields.find(x => x.id === tr.dataset.id);
    tr.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', () => {
      const input = { id: f.id, name: f.name };
      if (el.dataset.field === 'name') input.name = el.value.trim();
      if (el.dataset.field === 'options') input.options = el.value;
      if (el.dataset.field === 'onCard') input.onCard = el.checked;
      run('saveField', selected.code, input).then(done, undo);
    }));
    tr.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => run('moveField', selected.code, f.id, Number(b.dataset.move)).then(done, failure)));
    tr.querySelector('[data-remove]').addEventListener('click', () => {
      if (!confirm(t('admin.confirmRemoveField', { name: f.name }))) return;
      run('deleteField', selected.code, f.id).then(done, failure);
    });
  });
}

function fillFieldTypes() {
  const select = document.getElementById('newFieldType');
  const value = select.value || 'text';
  select.innerHTML = FIELD_TYPES.map(x => \`<option value="\${x}">\${escapeHtml(t('ftype.' + x))}</option>\`).join('');
  select.value = value;
  document.getElementById('newFieldOptions').hidden = select.value !== 'select';
}

function addField(e) {
  e.preventDefault();
  const name = document.getElementById('newFieldName').value.trim();
  const type = document.getElementById('newFieldType').value;
  const btn = e.target.querySelector('button[type=submit]');
  if (!name || btn.disabled) return;
  setBusy(btn, true);
  const input = { name, type, onCard: document.getElementById('newFieldOnCard').checked };
  if (type === 'select') input.options = document.getElementById('newFieldOptions').value;
  run('saveField', selected.code, input).then(next => {
    setBusy(btn, false);
    fields = next;
    e.target.reset();
    fillFieldTypes();
    renderFields();
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Utilisateurs ---------------------------------------------------------------

function renderUsers() {
  const body = document.getElementById('usersBody');
  body.innerHTML = users.map(u => \`<tr class="\${u.active ? '' : 'inactive'}">
      <td>\${escapeHtml(u.email)}</td>
      <td>\${escapeHtml(u.name)}</td>
      <td><select data-email="\${escapeHtml(u.email)}" data-field="role"\${isGlobalAdmin() ? '' : ' disabled'}>
        \${['admin', 'member'].map(r => \`<option value="\${r}"\${r === u.role ? ' selected' : ''}>\${escapeHtml(t('role.' + r))}</option>\`).join('')}
      </select></td>
      <td><input type="checkbox" data-email="\${escapeHtml(u.email)}" data-field="active"\${u.active ? ' checked' : ''}\${isGlobalAdmin() ? '' : ' disabled'}></td>
    </tr>\`).join('');
  body.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', () => {
    const u = users.find(x => x.email === el.dataset.email);
    const input = { email: u.email, name: u.name, role: u.role, active: u.active };
    input[el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
    saveUser(input);
  }));
}

function saveUser(input, form) {
  return run('saveUser', input).then(list => {
    users = list;
    renderUsers();
    renderMemberChoices();
    if (form) form.reset();
    showToast(t('admin.saved'));
  }, err => { failure(err); renderUsers(); });
}

function repairAccess() {
  const btn = document.getElementById('btnRepairAccess');
  if (btn.disabled) return;
  setBusy(btn, true);
  run('repairAccess').then(res => {
    setBusy(btn, false);
    const list = document.getElementById('repairAccessResult');
    const lines = res.fixed.map(l => \`<li>\${escapeHtml(l)}</li>\`)
      .concat(res.errors.map(l => \`<li class="admin-bad">\${escapeHtml(l)}</li>\`));
    list.innerHTML = lines.join('');
    list.hidden = !lines.length;
    showToast(res.fixed.length ? t('admin.repairAccessDone', { n: res.fixed.length }) : t('admin.repairAccessNone'));
  }, err => { setBusy(btn, false); failure(err); });
}

function addUser(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  if (btn.disabled) return;
  setBusy(btn, true);
  saveUser({
    email: document.getElementById('newUserEmail').value.trim(),
    name: document.getElementById('newUserName').value.trim(),
    role: document.getElementById('newUserRole').value,
    active: true
  }, e.target).then(() => setBusy(btn, false));
}

/** Saisie d'un nom : propose les personnes de l'annuaire, et remplit le nom au choix. */
let searchTimer = null;
const directory = new Map();
function searchDirectory(value) {
  clearTimeout(searchTimer);
  const known = directory.get(value);
  if (known) { document.getElementById('newUserName').value = known; return; }
  if (String(value).trim().length < 2 || value.indexOf('@') >= 0) return;
  searchTimer = setTimeout(() => run('searchPeople', value).then(res => {
    const list = document.getElementById('directoryList');
    list.innerHTML = ((res && res.people) || []).map(p => {
      directory.set(p.email, p.name);
      return \`<option value="\${escapeHtml(p.email)}">\${escapeHtml(p.name)}</option>\`;
    }).join('');
  }, () => undefined), 250);
}

// --- Classeurs ------------------------------------------------------------------

function checkWorkbooks(apply) {
  const buttons = [document.getElementById('btnCheckWorkbooks'), document.getElementById('btnUpgradeWorkbooks')];
  buttons.forEach(b => { b.disabled = true; });
  setBusy(buttons[apply ? 1 : 0], true);
  run('checkWorkbooks', apply).then(res => {
    buttons.forEach(b => setBusy(b, false));
    const body = document.getElementById('workbooksBody');
    body.innerHTML = res.projects.map(p => {
      let state;
      if (p.error) state = \`<span class="admin-bad">\${escapeHtml(p.error)}</span>\`;
      else if (p.upToDate) state = escapeHtml(t('admin.upToDate')) + (p.applied && p.applied.length ? \` \xB7 \${escapeHtml(t('admin.applied', { list: p.applied.join(' ; ') }))}\` : '');
      else {
        const missing = Object.keys(p.missing || {}).map(tab => tab + ' (' + p.missing[tab].join(', ') + ')');
        state = \`<span class="admin-bad">\${escapeHtml(missing.length ? t('admin.missing', { list: missing.join(' ; ') }) : t('admin.behind', { version: p.version, target: res.schemaVersion }))}</span>\`;
      }
      return \`<tr><td>\${escapeHtml(p.name)} <span class="admin-fixed">\${escapeHtml(p.code)}</span></td><td>\${p.version === undefined ? '' : p.version + ' / ' + res.schemaVersion}</td><td>\${state}</td></tr>\`;
    }).join('');
    document.getElementById('workbooksTable').hidden = false;
    document.getElementById('btnUpgradeWorkbooks').hidden = res.projects.every(p => p.error || p.upToDate);
  }, err => { buttons.forEach(b => setBusy(b, false)); failure(err); });
}

// --- Sauvegardes ----------------------------------------------------------------

let backupStatus = null;

function formatStamp(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || '');
  return d.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function loadBackups() {
  run('getBackupStatus').then(renderBackups, failure);
}

function renderBackups(status) {
  if (status) backupStatus = status;
  const s = backupStatus;
  if (!s) return;
  document.getElementById('backupState').textContent = !s.owner ? t('admin.backupOff')
    : t(s.mine ? 'admin.backupOnMine' : 'admin.backupOn', { hour: s.hour, owner: s.owner });
  document.getElementById('backupEnabled').checked = !!s.owner;
  document.getElementById('backupKeep').value = s.keep;
  const link = document.getElementById('backupFolderLink');
  link.textContent = s.folderUrl ? s.folderName : t('admin.backupFolderNone');
  if (s.folderUrl) link.href = s.folderUrl; else link.removeAttribute('href');
  const last = document.getElementById('backupLast');
  last.className = 'admin-hint' + (s.last && !s.last.complete ? ' admin-bad' : '');
  last.textContent = !s.last ? '' : s.last.complete
    ? t('admin.backupLast', { date: formatStamp(s.last.at), by: s.last.by, count: s.last.copied })
    : t('admin.backupLastErrors', { date: formatStamp(s.last.at), errors: s.last.errors.join(' ; ') });
  document.getElementById('backupsTable').hidden = !s.sets.length;
  document.getElementById('backupsEmpty').hidden = !!s.sets.length;
  document.getElementById('backupsBody').innerHTML = s.sets.map(set => \`<tr data-set="\${escapeHtml(set.id)}" data-at="\${escapeHtml(set.at)}">
      <td><a class="admin-link-out" href="\${escapeHtml(set.url)}" target="_blank" rel="noopener">\${escapeHtml(formatStamp(set.at))}</a></td>
      <td>\${set.complete ? escapeHtml(t('admin.backupComplete')) : \`<span class="admin-bad">\${escapeHtml(t('admin.backupPartial'))}</span>\`}</td>
      <td><select class="restore-code"><option value="">\${escapeHtml(t('admin.restorePick'))}</option>\${set.projects.map(p =>
        \`<option value="\${escapeHtml(p.code)}">\${escapeHtml(p.name)} (\${escapeHtml(p.code)})</option>\`).join('')}</select>
        <button type="button" class="btn-secondary restore-btn">\${escapeHtml(t('admin.restoreBtn'))}</button></td>
    </tr>\`).join('');
  document.querySelectorAll('#backupsBody .restore-btn').forEach(btn => btn.addEventListener('click', () => {
    const row = btn.closest('tr');
    const code = row.querySelector('.restore-code').value;
    if (!code || !confirm(t('admin.confirmRestore', { code, date: formatStamp(row.dataset.at) }))) return;
    setBusy(btn, true);
    run('restoreProject', code, row.dataset.set).then(res => {
      setBusy(btn, false);
      showToast(t('admin.restored', { code: res.code, url: res.beforeUrl }));
      if (selected && selected.code === res.code) openProject(res.code);
      loadBackups();
    }, err => { setBusy(btn, false); failure(err); });
  }));
}

function saveBackupSchedule(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  setBusy(btn, true);
  run('setBackupSchedule', document.getElementById('backupEnabled').checked, Number(document.getElementById('backupKeep').value))
    .then(status => { setBusy(btn, false); renderBackups(status); showToast(t('admin.saved')); }, err => { setBusy(btn, false); failure(err); });
}

function saveBackupFolder(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  const input = document.getElementById('backupFolderInput');
  setBusy(btn, true);
  run('setBackupFolder', input.value).then(status => {
    setBusy(btn, false);
    input.value = '';
    renderBackups(status);
    showToast(t('admin.saved'));
  }, err => { setBusy(btn, false); failure(err); });
}

function backupNow() {
  const btn = document.getElementById('btnBackupNow');
  setBusy(btn, true);
  run('runBackup').then(res => {
    setBusy(btn, false);
    showToast(res.complete ? t('admin.backupDone', { count: res.copied }) : t('admin.backupLastErrors', { date: formatStamp(res.at), errors: res.errors.join(' ; ') }), !res.complete);
    loadBackups();
  }, err => { setBusy(btn, false); failure(err); });
}

// --- Sections repliables ------------------------------------------------------

// L'\xE9tat ouvert/ferm\xE9 de chaque section de la fiche projet est retenu par navigateur,
// commun \xE0 tous les projets ; sans stockage disponible, on garde l'\xE9tat par d\xE9faut du HTML.
const SECTIONS_STORAGE_KEY = 'myassistant_admin_sections';

function wireSections() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SECTIONS_STORAGE_KEY) || '{}') || {}; } catch (e) { /* stockage indisponible */ }
  document.querySelectorAll('.admin-section').forEach(section => {
    const key = section.dataset.section;
    if (typeof saved[key] === 'boolean') section.open = saved[key];
    section.addEventListener('toggle', () => {
      saved[key] = section.open;
      try { localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(saved)); } catch (e) { /* stockage indisponible */ }
    });
  });
}

function wire() {
  wireSections();
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    currentLang = b.getAttribute('data-lang');
    try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch (e) { /* stockage indisponible */ }
    applyTranslations();
    if (sessionInfo) { renderProjectList(); renderUsers(); }
    if (currentView === 'backups') renderBackups();
    fillFieldTypes();
    if (selected) { renderMembers(); renderTags(); renderFields(); renderWorkingDays(); renderDomainRead(); document.getElementById('descriptionSummary').textContent = description ? '' : t('admin.descriptionEmpty'); }
  }));
  document.getElementById('newProjectForm').addEventListener('submit', createProject);
  document.addEventListener('click', closeColorPopovers);
  resetNewProjectColor();
  document.getElementById('navNewProject').addEventListener('click', () => showView('newProject'));
  document.querySelectorAll('.side-item[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
  document.getElementById('memberForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('newMemberEmail').value;
    const btn = e.target.querySelector('button');
    if (!email || btn.disabled) return;
    setBusy(btn, true);
    saveMember(email, document.getElementById('newMemberRole').value, document.getElementById('newMemberNotify').checked).then(() => setBusy(btn, false));
  });
  document.getElementById('tagForm').addEventListener('submit', addTag);
  document.getElementById('fieldForm').addEventListener('submit', addField);
  document.getElementById('newFieldType').addEventListener('change', fillFieldTypes);
  fillFieldTypes();
  document.getElementById('identityForm').addEventListener('submit', saveIdentity);
  document.getElementById('workingDaysForm').addEventListener('submit', saveWorkingDays);
  document.getElementById('descriptionForm').addEventListener('submit', saveDescription);
  document.getElementById('inputDomainRead').addEventListener('change', saveDomainRead);
  document.getElementById('userForm').addEventListener('submit', addUser);
  document.getElementById('btnRepairAccess').addEventListener('click', repairAccess);
  document.getElementById('newUserEmail').addEventListener('input', e => searchDirectory(e.target.value));
  document.getElementById('btnCheckWorkbooks').addEventListener('click', () => checkWorkbooks(false));
  document.getElementById('btnUpgradeWorkbooks').addEventListener('click', () => checkWorkbooks(true));
  document.getElementById('backupScheduleForm').addEventListener('submit', saveBackupSchedule);
  document.getElementById('backupFolderForm').addEventListener('submit', saveBackupFolder);
  document.getElementById('btnBackupNow').addEventListener('click', backupNow);
}

boot();
`;

  var help_default = "# Guide d'utilisation\n\nMyAssistant Projects r\xE9unit le suivi des actions et le planning d'un projet dans une seule liste de t\xE2ches. Les m\xEAmes cartes se voient en **Kanban**, en **Gantt** et en **graphe des d\xE9pendances**, avec un **tableau de bord** pour pr\xE9parer tes rapports, et tes t\xE2ches se synchronisent avec **Google Tasks**.\n\n> Ce guide s'ouvre depuis l'entr\xE9e **Aide** du menu de ton avatar, en haut \xE0 droite, ou avec la touche **?** du clavier (hors saisie). Il est livr\xE9 avec l'application : il d\xE9crit la version que tu utilises.\n\n## Prise en main\n\n### Ouvrir un projet\n\n- **Premi\xE8re ouverture** : Google te demande d'autoriser l'appli \xE0 acc\xE9der \xE0 ton compte (Drive et Sheets, Google Tasks, annuaire, envoi d'e-mails), m\xEAme si tu n'es que lecteur. C'est normal : l'appli s'ex\xE9cute avec ton propre compte, et ne s'en sert que pour les classeurs des projets, tes Google Tasks et ses propres e-mails. Si l'ouverture \xE9choue juste apr\xE8s l'acceptation, l'appli r\xE9essaie seule quelques secondes, puis propose **Recharger l'application**.\n- Le menu d\xE9roulant \xE0 c\xF4t\xE9 du logo change de projet. Tu ne vois que les projets o\xF9 tu es inscrit (un administrateur de l'application les voit tous).\n- L'adresse du navigateur suit le projet ouvert (`?projet=CODE`) : copie-la pour envoyer un lien direct vers un projet.\n- Ajoute `&vue=gantt` (ou `kanban`, `graphe`) \xE0 l'adresse pour ouvrir directement sur cette vue. Tous les param\xE8tres du lien sont d\xE9crits dans **Partager le Gantt par un lien**.\n- `&carte=ID` ouvre directement la fiche d'une carte : c'est le lien de l'e-mail envoy\xE9 \xE0 un nouveau porteur.\n- La pastille \xE0 c\xF4t\xE9 du projet indique ton r\xF4le : **Admin**, **\xC9diteur** ou **Lecteur**. Un lecteur voit tout mais ne peut rien modifier.\n\n### L'en-t\xEAte\n\n| \xC9l\xE9ment | R\xF4le |\n|---|---|\n| Recherche | Filtre les cartes sur leur titre et leur description, au fil de la frappe. |\n| Loupe | Ouvre la recherche avanc\xE9e (conditions combin\xE9es par ET / OU). |\n| Google Tasks | Synchronise tes Google Tasks, puis montre ce qui vient d'arriver. Absent si tu n'es \xE9diteur d'aucun projet. |\n| + Nouvelle carte | Cr\xE9e une carte. |\n| \u{1F4E5} \xC0 trier | T\xE2ches Google Tasks qui n'ont pas encore de projet. |\n| \u2699 Administration | Projets, membres, tags, champs, utilisateurs (selon tes droits). |\n| Ton avatar | Langue (FR / EN), synchro Google Tasks automatique, **Aide** (ce guide, aussi par la touche **?**) et **Nouveaut\xE9s**. |\n\nSous l'en-t\xEAte, les **onglets Kanban / Gantt / Graphe / Tableau de bord** changent de vue ; la vue choisie est retenue dans ton navigateur. \xC0 droite des onglets, en Kanban seulement : l'**affichage des sous-t\xE2ches** (repli\xE9es, d\xE9pli\xE9es ou en cartes s\xE9par\xE9es) et le **tri** (par priorit\xE9, par \xE9ch\xE9ance ou dans l'ordre manuel).\n\n### Chargement et enregistrement\n\nLe classeur Google Sheets r\xE9pond parfois en quelques secondes. Une pastille en bas de l'\xE9cran indique \xAB Chargement\u2026 \xBB ou \xAB Enregistrement\u2026 \xBB tant qu'un appel est en cours. Les modifications s'affichent tout de suite et le serveur suit en arri\xE8re-plan ; en cas d'\xE9chec, un message s'affiche et l'\xE9cran revient en arri\xE8re.\n\n## Les cartes\n\nUne carte est une t\xE2che du projet. Les cartes s'embo\xEEtent sur **six niveaux au plus** (par exemple lot \u203A t\xE2che \u203A sous-t\xE2che \u203A action, avec deux niveaux de marge). Au-del\xE0, mieux vaut d\xE9couper le travail en un projet s\xE9par\xE9.\n\n### Cr\xE9er une carte\n\n- **+ Nouvelle carte** dans l'en-t\xEAte cr\xE9e une carte au premier niveau, ou sous une autre si tu choisis une carte parente.\n- Dans une carte enregistr\xE9e, le champ **+ Nouvelle sous-t\xE2che** (puis Entr\xE9e) cr\xE9e une sous-t\xE2che.\n- Le m\xEAme champ propose aussi les **t\xE2ches existantes** du projet : en choisir une dans la liste la range sous cette carte, avec ses propres sous-t\xE2ches. Ne sont propos\xE9es que celles qui ne cr\xE9ent pas de boucle et tiennent dans six niveaux.\n- Dans le Gantt, le **+** d'une ligne ajoute une sous-t\xE2che d\xE9j\xE0 au planning.\n- **\u22EF \u203A Partir d'un mod\xE8le\u2026**, en haut d'une nouvelle carte, la pr\xE9-remplit \xE0 partir d'un mod\xE8le du projet et cr\xE9e ses sous-t\xE2ches avec elle (voir [Mod\xE8les de t\xE2ches](#modeles-de-taches)).\n\n### La fiche d'une carte\n\nUn clic sur une carte ouvre sa fiche : les champs \xE0 gauche, l'**Activit\xE9** \xE0 droite. Les propri\xE9t\xE9s (statut, dates, planning, tags, porteurs, priorit\xE9, nature, avancement) sont pr\xE9sent\xE9es sur deux colonnes. Une section vide (champs personnalis\xE9s, sous-t\xE2ches, d\xE9pendances, r\xE9currence, liens) reste repli\xE9e : une action **Ajouter\u2026** sous la description l'ouvre.\n\n| Champ | Usage |\n|---|---|\n| Titre | Entr\xE9e enregistre la carte. |\n| Statut | \xC0 faire, En cours, En attente, Bloqu\xE9, Termin\xE9 : les colonnes du Kanban. |\n| Priorit\xE9 | P0 critique, P1 haute, P2 normale (par d\xE9faut), P3 basse. |\n| Dates | **D\xE9but \u2192 \xC9ch\xE9ance**, choisis dans un calendrier : clic sur le d\xE9but puis sur l'\xE9ch\xE9ance, ou un raccourci (Aujourd'hui, Demain, Fin de semaine, Semaine prochaine, Dans 2 semaines, Fin du mois). Le d\xE9but est facultatif. Les jours non travaill\xE9s du projet sont gris\xE9s et la dur\xE9e s'affiche en jours travaill\xE9s. Au planning, la plage devient la barre du Gantt ; un jalon n'a qu'une date. **R\xE9p\xE9ter\u2026** m\xE8ne \xE0 la r\xE9currence. |\n| Porteurs | Une ou plusieurs personnes, cherch\xE9es dans l'annuaire Google (nom ou email). Un nom inconnu peut \xEAtre ajout\xE9 en texte libre avec Entr\xE9e. Une personne que tu ajoutes re\xE7oit un e-mail (voir plus bas). |\n| Tags | Tags du projet. Un tag saisi qui n'existe pas encore est ajout\xE9 au projet. |\n| Carte parente | Lien **D\xE9placer\u2026** \xE0 c\xF4t\xE9 du chemin de la carte, en haut de la fiche : d\xE9place la carte (et ses sous-t\xE2ches) sous une autre. Seuls les parents qui gardent la branche dans six niveaux sont propos\xE9s. |\n| R\xE9currence | **R\xE9p\xE9ter la t\xE2che**, ou **R\xE9p\xE9ter\u2026** dans le calendrier des dates : r\xE9p\xE8te la t\xE2che (voir [T\xE2ches r\xE9currentes](#taches-recurrentes)). |\n| Nature | Une ou plusieurs natures pour qualifier la carte. |\n| Planning | Pastille **Au planning** : fait appara\xEEtre la carte dans le Gantt et le graphe (voir [Planifier](#planifier)). Une carte au planning a aussi les pastilles **Jalon** et **\u{1F512}** (verrouill\xE9e dans le Gantt), et la ligne **Avancement**. |\n| D\xE9pendances | Section repliable d'une carte au planning, ouverte par **Ajouter des d\xE9pendances** (sur une carte hors planning, l'action la met d'abord au planning) : ses **Pr\xE9d\xE9cesseurs** et **Successeurs**, \xE0 ajouter, modifier ou supprimer (voir [D\xE9pendances](#dependances)). |\n| Champs personnalis\xE9s | Les champs propres au projet, un par ligne : nom \xE0 gauche, valeur \xE0 droite. La section se replie, \xAB Masquer les vides \xBB cache les champs sans valeur (retenu par le navigateur), et le **+** permet \xE0 un admin du projet de cr\xE9er un champ sans quitter la fiche. Le **\xD7** au survol d'une ligne retire ce champ de la carte (sa valeur est effac\xE9e) ; **Afficher un champ\u2026** le remet. Une carte cr\xE9\xE9e depuis un mod\xE8le n'affiche que les champs du mod\xE8le. |\n| Description | Contexte, objectif, crit\xE8res de fin. |\n| Liens | Documents, mails ou pages web li\xE9s \xE0 la carte, affich\xE9s en vignettes. Un lien peut \xEAtre renomm\xE9 ou retir\xE9. |\n| Sous-t\xE2ches | Les sous-t\xE2ches directes, avec une case pour les terminer. |\n\n\xC9chap ferme la fiche ; **Enregistrer** l'enregistre. Une carte venue de Google Tasks affiche en haut un lien **Origine** vers le mail ou le document qui l'a cr\xE9\xE9e.\n\n### Confier une carte \xE0 quelqu'un\n\nGoogle Tasks ne permet pas d'assigner une t\xE2che \xE0 une autre personne : l'application la pr\xE9vient donc par e-mail. Quand tu enregistres une carte (ou en cr\xE9es une) avec un **nouveau porteur** choisi dans l'annuaire, il re\xE7oit depuis ton compte un court message \xAB *Ton nom* vous a confi\xE9 la carte \u2026 \xBB, avec le projet, l'\xE9ch\xE9ance et un bouton **Ouvrir la carte**.\n\n- Seuls les porteurs **ajout\xE9s** sont pr\xE9venus : r\xE9enregistrer la carte, ou modifier autre chose, n'envoie rien.\n- Tu n'es jamais pr\xE9venu pour toi-m\xEAme, et un porteur saisi en texte libre (sans email) non plus.\n- Si la personne n'est pas membre du projet, l'e-mail le lui dit : ajoute-la depuis l'Administration pour qu'elle puisse ouvrir la carte.\n- Les occurrences d'une t\xE2che r\xE9currente reprennent les porteurs de la s\xE9rie sans e-mail : seul celui de la s\xE9rie part.\n- Le message \xAB e-mail envoy\xE9 \xE0 \u2026 \xBB confirme l'envoi. Un envoi qui \xE9choue n'emp\xEAche pas l'enregistrement.\n- La premi\xE8re fois, Google peut demander ton accord pour que l'application envoie des e-mails depuis ton compte. Un bandeau jaune appara\xEEt alors avec le bouton **Autoriser l'envoi d'e-mails** : il ouvre l'\xE9cran Google dans un nouvel onglet. Accepte, puis enregistre de nouveau la carte (retire le porteur puis remets-le) pour que l'e-mail parte. Pas besoin d'\xEAtre \xE9diteur du script.\n\n### L'Activit\xE9\n\nLe panneau de droite garde l'historique de la carte, en trois onglets : **Commentaires** (par d\xE9faut), **Activit\xE9** (les changements automatiques) et **Tout**. Le navigateur retient l'onglet choisi.\n\n- les **commentaires** (Ctrl+Entr\xE9e pour envoyer), modifiables et supprimables par leur auteur ; les liens http(s) y sont cliquables ;\n- les **changements automatiques** : cr\xE9ation, statut, priorit\xE9, porteurs, dates, parent, \xAB au planning \xBB\u2026 avec l'avant et l'apr\xE8s.\n\n### Terminer, supprimer ou retirer\n\n- Glisser la carte dans la colonne **Termin\xE9**, ou cocher sa case dans la liste des sous-t\xE2ches de son parent.\n- Quand la derni\xE8re sous-t\xE2che d'une carte est termin\xE9e, l'application propose de terminer la carte parente aussi.\n- **Supprimer** retire la carte et toutes ses sous-t\xE2ches du projet. Les t\xE2ches Google Tasks li\xE9es sont supprim\xE9es aussi, sauf celles d'un autre compte : leur propri\xE9taire doit les supprimer lui-m\xEAme.\n- **Retirer du projet** (cartes venues de Google Tasks) enl\xE8ve la carte sans toucher \xE0 la t\xE2che dans Google Tasks ; elle ne sera plus import\xE9e.\n\n## Le Kanban\n\nUne colonne par statut. **Glisse une carte** d'une colonne \xE0 l'autre pour changer son statut.\n\n### Sous-t\xE2ches\n\nLe s\xE9lecteur d'affichage r\xE8gle la place des sous-t\xE2ches :\n\n- **Sous-t\xE2ches repli\xE9es** : une carte par t\xE2che de premier niveau ; le compteur \u2610 2/5 d\xE9plie ses sous-t\xE2ches au clic.\n- **Sous-t\xE2ches d\xE9pli\xE9es** : chaque carte montre la liste de ses sous-t\xE2ches.\n- **Sous-t\xE2ches en cartes** : chaque t\xE2che, \xE0 tous les niveaux, a sa propre carte, avec le chemin de ses parents au-dessus du titre.\n\nPour **entrer dans une t\xE2che** (voir ses enfants directs en cartes, comme une liste), filtre sur cette seule t\xE2che avec la condition \xAB T\xE2che parente est sous \xBB de la recherche avanc\xE9e.\n\n### Les badges d'une carte\n\n| Badge | Signification |\n|---|---|\n| Date | \xC9ch\xE9ance : rouge si d\xE9pass\xE9e, orange dans les deux jours, verte si la carte est termin\xE9e. |\n| P0 \u2026 P3 | Priorit\xE9. |\n| \u2610 2/5 | Sous-t\xE2ches termin\xE9es sur le total. |\n| \u25A4 | Au planning ; \u25C6 pour un jalon. |\n| \u26A0 2 | Sous-t\xE2ches hors planning en retard. |\n| \u21BB | T\xE2che r\xE9currente. |\n| \u2261 | La carte a une description. |\n| Champs | Valeurs des champs personnalis\xE9s affich\xE9s \xAB sur la carte \xBB. |\n| Avatars | Porteurs de la carte. |\n\n### Tri\n\n- **Priorit\xE9** : P0 en haut.\n- **\xC9ch\xE9ance** : la plus proche en haut.\n- **Ordre manuel** : l'ordre des t\xE2ches dans le projet, le m\xEAme que dans la grille du Gantt, o\xF9 on le change en glissant les lignes.\n\n## Rechercher et filtrer\n\n- La **barre de recherche** filtre sur le texte des cartes.\n- La **recherche avanc\xE9e** (loupe) combine des conditions \xAB champ, op\xE9rateur, valeur \xBB : titre, description, t\xE2che parente, tag, priorit\xE9, porteur, statut, dates, au planning, jalon et champs personnalis\xE9s. Le nombre de t\xE2ches trouv\xE9es s'affiche sous les conditions.\n- Les conditions se relient par **ET** ou **OU**. Le ET passe avant le OU : `A ET B OU C` se lit `(A ET B) OU C`.\n- Une sous-t\xE2che trouv\xE9e garde sa carte parente visible. Dans le Gantt, les anc\xEAtres des t\xE2ches trouv\xE9es restent affich\xE9s pour situer la branche.\n- **Tout effacer** remet les filtres \xE0 z\xE9ro. Le chiffre sur la loupe rappelle le nombre de conditions actives.\n\nLes filtres s'appliquent aussi au Gantt et au graphe, chemin critique compris.\n\n## Planifier\n\nUne carte entre dans le Gantt quand on coche **Au planning (visible dans le Gantt)**. Les autres restent de simples actions du Kanban.\n\n### R\xE8gles\n\n- Cocher \xAB Au planning \xBB y fait aussi entrer les t\xE2ches parentes ; le d\xE9cocher en retire les sous-t\xE2ches. L'application demande confirmation et liste les cartes concern\xE9es.\n- Une carte au planning a un **D\xE9but**, une **Dur\xE9e** et une **Fin**, r\xE9gl\xE9s dans le calendrier de la ligne **Dates** : la fin y est l'\xE9ch\xE9ance. Changer la dur\xE9e recalcule la fin, et inversement ; une dur\xE9e seule, sans d\xE9but, date la t\xE2che \xE0 l'enregistrement.\n- Les dur\xE9es se comptent en **jours travaill\xE9s** du projet, d\xE9but et fin compris (r\xE9gl\xE9s par un administrateur du projet, du lundi au vendredi par d\xE9faut).\n- Une t\xE2che parente ne se date pas \xE0 la main : ses dates et son avancement sont **calcul\xE9s depuis ses sous-t\xE2ches au planning**. La fiche signale les sous-t\xE2ches hors planning non termin\xE9es.\n- Un **jalon** dure 0 jour : sa fin est son d\xE9but. Il s'affiche en losange.\n- **\u{1F512} Verrouill\xE9e dans le Gantt** emp\xEAche de d\xE9placer ou d'\xE9tirer la barre ; l'avancement reste modifiable. Une t\xE2che verrouill\xE9e ne suit plus ses liens.\n- **Avancement %** : de 0 \xE0 100, saisi dans la fiche ou en tirant la poign\xE9e de la barre.\n\n## Le Gantt\n\n### Barre d'outils\n\n| Bouton | R\xF4le |\n|---|---|\n| \u25E7 | Masque ou affiche les colonnes de gauche (T\xE2che, Jours, Responsable, D\xE9but) pour donner toute la largeur au planning. |\n| \u2212 / + | Zoom : jour, semaine, mois, trimestre, ann\xE9e. |\n| Aujourd'hui | Revient \xE0 la date du jour. |\n| \u{1F553} Versions | Ouvre le panneau Versions et historique : figer, afficher une version, comparer deux entr\xE9es (voir [Versions et d\xE9rive](#versions-et-derive)). |\n| Chemin critique | Met en \xE9vidence les t\xE2ches dont le moindre retard repousse la fin du projet. |\n| Niveaux | N'affiche que les N premiers niveaux : les t\xE2ches plus profondes sont r\xE9sum\xE9es dans la barre de leur parent. Pratique pour un export vers des slides. |\n| Couleur | Colore les barres par lot, tag, responsable, statut ou criticit\xE9. |\n| \u2913 Exporter | Exporte en image PNG ou en PDF une plage de dates, en pleine largeur, telle qu'elle est affich\xE9e (niveaux, comparaison, chemin critique). |\n| \u{1F517} Partager | Copie un lien qui rouvre ce Gantt avec ta recherche, tes filtres et tes r\xE9glages (voir [Partager le Gantt par un lien](#partager-le-gantt-par-un-lien)). |\n\nLes r\xE9glages d'affichage (zoom, couleur, niveaux, grille) sont retenus dans ton navigateur.\n\n### Modifier au glisser\n\n- **Glisser une barre** change ses dates ; **\xE9tirer son bord droit** change sa dur\xE9e.\n- **Tirer la poign\xE9e d'avancement** change le pourcentage.\n- **Glisser une ligne dans la grille** de gauche la range ailleurs : entre deux t\xE2ches pour changer l'ordre, ou sous une autre t\xE2che pour changer de parent (six niveaux au plus).\n- **Double-cliquer une barre** ouvre la fiche de la carte.\n- Le **+** d'une ligne ajoute une sous-t\xE2che au planning.\n\n### D\xE9pendances\n\nPour lier deux t\xE2ches, **tire un trait depuis le rond au bout d'une barre** jusqu'au d\xE9but ou \xE0 la fin d'une autre. **Double-clique une fl\xE8che** pour choisir son type et son d\xE9calage, ou la supprimer.\n\nTu peux aussi tout faire **depuis la fiche**, pratique quand les barres sont trop petites pour viser : sous les dates, la section repliable **D\xE9pendances** regroupe les **Pr\xE9d\xE9cesseurs** et les **Successeurs** de la t\xE2che, comme les onglets de MS Project.\n\n- Chaque lien s'affiche sur une ligne : la t\xE2che, puis son type et son d\xE9calage. **\u270E** ouvre le type et le d\xE9calage pour les modifier, **\u{1F5D1}** supprime ce lien seul.\n- **+** au bout de \xAB Pr\xE9d\xE9cesseurs \xBB ou \xAB Successeurs \xBB ajoute un lien : choisis son type, puis tape une partie du nom de la t\xE2che et choisis-la dans la liste (ou Entr\xE9e). Le d\xE9calage se r\xE8gle ensuite avec \u270E.\n- Les changements partent avec **Enregistrer**, et le planning est recal\xE9 comme depuis le Gantt.\n- Un lien pos\xE9 sur une **t\xE2che parente** s'applique aussi \xE0 ses sous-t\xE2ches : il appara\xEEt dans leur fiche sous \xAB Liens pos\xE9s sur une t\xE2che parente \xBB, en lecture. Pour le retirer, clique sur \xAB via \u2026 \xBB et supprime-le dans la fiche du parent.\n- Seules les t\xE2ches au planning sont propos\xE9es : ni la t\xE2che elle-m\xEAme, ni sa t\xE2che parente ou ses sous-t\xE2ches, ni une t\xE2che qui cr\xE9erait une boucle.\n\n| Type | La t\xE2che suivante\u2026 |\n|---|---|\n| Fin \u2192 d\xE9but (FD) | commence apr\xE8s la fin de la pr\xE9c\xE9dente (le cas courant). |\n| D\xE9but \u2192 d\xE9but (DD) | commence au plus t\xF4t avec la pr\xE9c\xE9dente. |\n| Fin \u2192 fin (FF) | finit au plus t\xF4t avec la pr\xE9c\xE9dente. |\n| D\xE9but \u2192 fin (DF) | finit au plus t\xF4t au d\xE9but de la pr\xE9c\xE9dente. |\n\n- Le **d\xE9calage** se compte en jours travaill\xE9s : positif pour une attente, n\xE9gatif pour un chevauchement.\n- Comme dans MS Project, une t\xE2che li\xE9e d\xE9marre **d\xE8s que possible** : quand une pr\xE9c\xE9dente bouge, les suivantes sont recal\xE9es d'autant, \xE0 dur\xE9e \xE9gale. Un message indique combien de t\xE2ches ont \xE9t\xE9 report\xE9es.\n- Un lien qui cr\xE9erait une boucle est refus\xE9, comme un lien entre une t\xE2che et sa t\xE2che parente ou ses sous-t\xE2ches.\n- Une t\xE2che verrouill\xE9e ne bouge pas : si elle commence avant la fin d'une t\xE2che dont elle d\xE9pend, elle s'affiche en **conflit** \u26A0. D\xE9cale-la ou d\xE9verrouille-la.\n\n### Versions et d\xE9rive\n\n**\u{1F553} Versions** ouvre, \xE0 droite du Gantt, le panneau **Versions et historique**. Un graphe vertical montre le **planning actuel** en t\xEAte (pastille creuse, en italique), puis les versions fig\xE9es (pastilles pleines), de la plus r\xE9cente \xE0 la plus ancienne. La colonne **Modifi\xE9** indique qui a fig\xE9 la version et quand. L'entr\xE9e affich\xE9e dans le Gantt est surlign\xE9e en bleu.\n\n- **\uFF0B Cr\xE9er une version** : donne un nom (par exemple \xAB Baseline COPIL \xBB) et une description facultative. Les dates, l'avancement, les liens et l'ordre des t\xE2ches au planning sont enregistr\xE9s dans l'onglet \xAB Versions \xBB du classeur.\n- **Clic sur une entr\xE9e** : le Gantt affiche cette version telle qu'elle \xE9tait au figeage, en lecture seule, avec un bandeau violet. Un clic sur **Planning actuel** (ou **Revenir au planning actuel** dans le bandeau) retrouve le planning modifiable. Une version fig\xE9e avant le 29 octobre 2026 s'affiche sans les fl\xE8ches des liens.\n- **\u203A Voir les changements** sous une entr\xE9e : ce qui a chang\xE9 depuis l'entr\xE9e pr\xE9c\xE9dente (fin du projet, t\xE2ches d\xE9cal\xE9es, ajout\xE9es, retir\xE9es), avec un lien **Comparer en d\xE9tail**.\n- **\u21C4 Comparer** : clique la **Base** (encadr\xE9e en bleu), puis la **Cible** (encadr\xE9e en rouge), n'importe lesquelles, planning actuel compris. Tu peux aussi faire un **clic droit** sur une entr\xE9e puis **Comparer** : la Base est alors ce qui est affich\xE9, et la Cible l'entr\xE9e cliqu\xE9e.\n- Pendant une comparaison, le Gantt affiche la Cible. Les dates de la Base y apparaissent en barres bleues, les t\xE2ches qui diff\xE8rent sont entour\xE9es de rouge, et la colonne **\xC9cart** donne le d\xE9calage de fin. En bas du panneau, la section **Comparer** liste les diff\xE9rences : **\u2260** dates diff\xE9rentes, **<** dans la Base seulement, **>** dans la Cible seulement, **\u21C5** rattach\xE9e ailleurs dans l'arbre. Un clic sur une ligne am\xE8ne le Gantt sur la t\xE2che. **Lister toutes les t\xE2ches** ajoute les t\xE2ches identiques, et **Inverser** \xE9change la Base et la Cible.\n- L'onglet **Glissements** de la section Comparer (quand la Base est une version fig\xE9e) r\xE9pond \xE0 \xAB pourquoi \xE7a a pris du temps ? \xBB. Il liste les t\xE2ches qui finissent plus tard que dans la Base, la plus en retard par elle-m\xEAme en t\xEAte. La barre s\xE9pare la part **propre** (en plein) de la part **subie** (hachur\xE9e), c'est-\xE0-dire le retard venu d'une pr\xE9c\xE9dente, nomm\xE9e sous la t\xE2che. L'Activit\xE9 depuis le figeage de la Base y ajoute le nombre de reports d'\xE9ch\xE9ance, les jours pass\xE9s \xAB Bloqu\xE9 \xBB ou \xAB En attente \xBB, et le dernier commentaire. Ces jours ne sont justes que si l'on passe vraiment les t\xE2ches dans ces statuts. Un clic situe la t\xE2che dans le Gantt, un double-clic ouvre sa carte.\n- **Arr\xEAter la comparaison** (dans le bandeau ou par le \xD7 de la section) retire les barres bleues et l'\xE9cart, sans quitter l'entr\xE9e affich\xE9e.\n\n### Partager le Gantt par un lien\n\nUn lien vers l'appli peut ouvrir directement un projet, sur la vue et avec le r\xE9glage du Gantt de ton choix. Il sert \xE0 envoyer un planning par e-mail ou dans un chat, ou \xE0 l'int\xE9grer dans un Google Site.\n\n**Le plus simple : le bouton \u{1F517} Partager** de la barre d'outils du Gantt. Il affiche le lien de ce que tu vois et le copie : la recherche, la recherche avanc\xE9e, le zoom, les niveaux, la couleur, le chemin critique et la grille. Coche **Pour int\xE9grer dans un site** pour obtenir la version \xE0 coller dans un Google Site (lecture seule, sans en-t\xEAte). Si la copie est refus\xE9e par le navigateur, s\xE9lectionne le lien affich\xE9 et copie-le avec Ctrl+C.\n\nLe lien ne donne aucun droit : le destinataire doit d\xE9j\xE0 avoir acc\xE8s au projet (voir **Qui voit le planning ?** plus bas). Une version affich\xE9e ou compar\xE9e n'en fait pas partie.\n\nPour \xE9crire un lien \xE0 la main :\n\n**1. R\xE9cup\xE9rer l'adresse de base.** Ouvre le projet dans l'appli et copie l'adresse du navigateur : elle se termine par `/exec?projet=CODE`. Le code du projet est aussi affich\xE9 dans le menu d\xE9roulant des projets.\n\n**2. Ajouter les param\xE8tres** \xE0 la suite, chacun pr\xE9c\xE9d\xE9 de `&` :\n\n| Param\xE8tre | Valeurs | Effet |\n|---|---|---|\n| `projet` | code du projet, par exemple `MIGR` | Projet ouvert. D\xE9j\xE0 pr\xE9sent dans l'adresse copi\xE9e. |\n| `vue` | `gantt`, `graphe` ou `kanban` | Vue affich\xE9e \xE0 l'ouverture. |\n| `embed` | `1` | Affiche la vue seule, en lecture : pas d'en-t\xEAte, ni glisser, ni cr\xE9ation. Pour un Google Site. |\n| `niveaux` | `1` \xE0 `6`, ou `tous` | Niveaux d\xE9pli\xE9s dans le Gantt : `1` = lots seuls. |\n| `zoom` | `jour`, `semaine`, `mois`, `trimestre` ou `annee` | \xC9chelle de temps du Gantt. |\n| `couleur` | `lot`, `tag`, `porteur`, `statut` ou `criticite` | Couleur des barres du Gantt. |\n| `critique` | `1` ou `0` | Affiche ou non le chemin critique. |\n| `grille` | `1` ou `0` | Affiche ou masque les colonnes de gauche du Gantt. |\n| `recherche` | texte | Recherche dans le titre et la description des cartes. |\n| `filtres` | recherche avanc\xE9e | Lignes de la recherche avanc\xE9e. Plus simple \xE0 obtenir avec \u{1F517} Partager qu'\xE0 \xE9crire. |\n| `carte` | identifiant d'une carte | Ouvre directement la fiche de cette carte. C'est le lien de l'e-mail \xAB carte confi\xE9e \xBB. |\n\n`niveaux`, `zoom`, `couleur`, `critique` et `grille` valent \xE0 l'ouverture seulement : chacun peut ensuite les changer, et ses propres r\xE9glages ne sont pas modifi\xE9s. `recherche` et `filtres` s'appliquent au projet du lien, sur toutes ses vues. L'ordre des param\xE8tres n'a pas d'importance. Exemples :\n\n- planning des lots sur l'ann\xE9e, \xE0 envoyer par e-mail : `\u2026/exec?projet=MIGR&vue=gantt&niveaux=1&zoom=annee` ;\n- Gantt \xE0 int\xE9grer dans un Google Site : `\u2026/exec?projet=MIGR&vue=gantt&embed=1&niveaux=2&zoom=trimestre` ;\n- graphe des d\xE9pendances int\xE9gr\xE9 : `\u2026/exec?projet=MIGR&vue=graphe&embed=1`.\n\n**3. L'int\xE9grer dans un Google Site**\n\n1. Dans Google Sites, **Ins\xE9rer \u203A Int\xE9grer \u203A Par URL**, colle le lien avec `&embed=1`, puis **Ins\xE9rer**.\n2. Agrandis le cadre aux poign\xE9es : le Gantt prend toute la place disponible.\n3. Pour un bouton plein \xE9cran, **Ins\xE9rer \u203A Bouton**, avec le m\xEAme lien **sans** `&embed=1` (l'appli compl\xE8te, sur le Gantt) ou avec (le Gantt seul, en grand). Il s'ouvre dans un nouvel onglet.\n\nDans le cadre, un clic sur une barre ouvre la fiche en lecture, et le lien **Ouvrir dans MyAssistant \u2197** ouvre l'appli compl\xE8te dans un onglet.\n\n**Qui voit le planning ?**\n\n- Le planning est \xE0 jour \xE0 chaque affichage : l'appli lit le classeur du projet avec le compte de la personne qui regarde. Il faut donc \xEAtre connect\xE9 \xE0 son compte Google professionnel.\n- Par d\xE9faut, seuls les **membres du projet** le voient. Les autres voient un cadre qui indique qu'ils n'ont acc\xE8s \xE0 aucun projet.\n- Pour que tout le domaine le voie, y compris des personnes non inscrites, un administrateur de l'application coche **Lecture par tout le domaine** dans l'administration du projet (voir **Projets** plus bas). Le lien n'ouvre alors jamais que de la lecture : `embed=1` ou non, un non-membre ne peut rien modifier.\n- La premi\xE8re fois, Google demande \xE0 chacun d'autoriser l'appli. Dans un cadre, cet \xE9cran peut ne pas s'afficher : ouvre une fois l'appli dans un onglet (lien **Ouvrir dans MyAssistant \u2197** ou bouton plein \xE9cran), accepte, puis recharge la page du Site.\n- Si le cadre reste vide ou demande une connexion, c'est souvent qu'il y a plusieurs comptes Google ouverts dans le navigateur : ouvre le Site dans une fen\xEAtre o\xF9 seul le compte professionnel est connect\xE9.\n\n## Le graphe des d\xE9pendances\n\nLa vue **Graphe** montre les t\xE2ches au planning et leurs liens, comme le diagramme de r\xE9seau de MS Project. On peut y tracer un lien ; on le modifie ou on le retire dans la fiche ou le Gantt.\n\n- Chaque n\u0153ud montre le titre, les dates, la dur\xE9e, le porteur et l'avancement. Les jalons ont leur propre forme. Les t\xE2ches parentes sont masqu\xE9es ; un lien pos\xE9 sur une t\xE2che parente est dessin\xE9 \xE0 part.\n- Le **chemin critique** est en rouge, avec le nombre de t\xE2ches critiques.\n- **Extr\xE9mit\xE9s ouvertes** entoure les t\xE2ches sans pr\xE9c\xE9dente ou sans suivante : c'est l'outil pour v\xE9rifier la logique du planning. Les compteurs indiquent les t\xE2ches sans pr\xE9c\xE9dente, sans suivante et sans aucun lien.\n- **Disposition** : *Rangs* aligne les t\xE2ches en colonnes dans l'ordre des d\xE9pendances ; *Libre* laisse les n\u0153uds se placer d'eux-m\xEAmes, et on peut les d\xE9placer \xE0 la souris.\n- **Regrouper** (disposition *Rangs*) : range les t\xE2ches de chaque t\xE2che parente dans un cadre \xE0 son nom, teint\xE9 de la couleur du lot. *Niveau 1* fait une bande par lot ; *Niveaux 1 et 2* (ou *1 \xE0 3*) embo\xEEte les sous-lots dans leur lot. Les colonnes suivent toujours l'ordre des d\xE9pendances, et un clic sur le nom d'un cadre ouvre la fiche de la t\xE2che parente. Le r\xE9glage est retenu par ton navigateur.\n- **Ajuster** montre tout le graphe ; la molette zoome, le glisser d\xE9place la vue.\n- Avec un filtre, une pr\xE9c\xE9dente ou une suivante hors filtre reste visible, gris\xE9e.\n- **Image PNG** enregistre le graphe tel qu'il est affich\xE9.\n- Un clic sur un n\u0153ud ouvre la fiche de la carte.\n- **Tracer un lien** (si tu modifies le projet) : glisse d'une t\xE2che vers sa t\xE2che suivante, puis choisis le type et le d\xE9calage, comme dans le Gantt. Les liens en double, les boucles et les liens entre une t\xE2che et sa parente sont refus\xE9s. On peut encha\xEEner plusieurs liens ; **\xC9chap** ou un nouveau clic sur le bouton arr\xEAte le trac\xE9.\n- Un clic sur une **fl\xE8che** ouvre la fiche de la t\xE2che suivante, rubrique **D\xE9pendances** d\xE9pli\xE9e : c'est l\xE0 qu'on change le type ou le d\xE9calage, ou qu'on retire le lien. Pour un lien en pointill\xE9, c'est la fiche de la t\xE2che qui porte le lien, parfois la t\xE2che parente.\n\n## Le tableau de bord\n\nLa vue **Tableau de bord** r\xE9sume l'avancement du projet, pour pr\xE9parer un rapport. Elle est en lecture seule et suit la recherche et la recherche avanc\xE9e : filtre sur un lot ou un tag pour obtenir le tableau de bord de cette partie du projet.\n\n- On compte les t\xE2ches **sans sous-t\xE2che** (une t\xE2che parente n'est que la somme de ses enfants), hors occurrences de t\xE2ches r\xE9currentes. Avec un filtre, une t\xE2che compte si elle ou l'une de ses t\xE2ches parentes est trouv\xE9e.\n- Les **compteurs** donnent les t\xE2ches ouvertes, termin\xE9es, en retard et bloqu\xE9es ou en attente. Une t\xE2che est **en retard** si elle n'est pas termin\xE9e et que son \xE9ch\xE9ance, ou \xE0 d\xE9faut sa fin au planning, est pass\xE9e.\n- **Avancement par\u2026** montre une barre par groupe, d\xE9coup\xE9e par \xE9tat, avec la part des t\xE2ches termin\xE9es (sans pond\xE9ration par la dur\xE9e) et le nombre de t\xE2ches en retard.\n- **Regrouper par** choisit les groupes : *Tag*, *T\xE2che parente (1er niveau)*, *Responsable*, *Priorit\xE9*, ou un champ personnalis\xE9 de type liste. Tags et champs valent aussi pour les sous-t\xE2ches de la carte qui les porte. Une t\xE2che \xE0 plusieurs tags ou responsables compte dans chacun. Le r\xE9glage est retenu par ton navigateur, pour chaque projet.\n\n## T\xE2ches r\xE9currentes\n\nLe champ **R\xE9currence** d'une carte cr\xE9e une s\xE9rie, comme dans MS Project : chaque occurrence devient une **sous-t\xE2che dat\xE9e** (\xAB Titre 1 \xBB, \xAB Titre 2 \xBB\u2026).\n\n- Rythme : **quotidien** (tous les N jours travaill\xE9s), **hebdomadaire** (toutes les N semaines, les jours coch\xE9s) ou **mensuel** (tous les N mois).\n- **\xC0 partir du** : date de la premi\xE8re occurrence ; **Dur\xE9e de chaque occurrence** en jours.\n- Fin obligatoire : **apr\xE8s N occurrences** ou **le** une date donn\xE9e ; 100 occurrences au plus.\n- Modifier la s\xE9rie r\xE9g\xE9n\xE8re les occurrences pas encore commenc\xE9es ; celles commenc\xE9es ou termin\xE9es sont gard\xE9es.\n- Google Tasks ne re\xE7oit que les occurrences des 7 prochains jours.\n- Une t\xE2che au sixi\xE8me et dernier niveau ne peut pas porter de r\xE9currence (ses occurrences seraient un septi\xE8me niveau).\n\n## Mod\xE8les de t\xE2ches\n\nUn mod\xE8le est une carte, ou une branche de t\xE2ches, r\xE9utilisable dans le m\xEAme projet : une d\xE9cision, un risque, la checklist d'une mise en production\u2026\n\n- **Cr\xE9er un mod\xE8le** : ouvre une carte, clique sur **\u22EF** en haut \xE0 droite de sa fiche puis sur **Enregistrer comme mod\xE8le\u2026**, et choisis **+ Nouveau mod\xE8le** : la carte et toutes ses sous-t\xE2ches deviennent un mod\xE8le. Pour un mod\xE8le sans carte dans le projet, remplis **+ Nouvelle carte** et coche **Enregistrer seulement comme mod\xE8le** en bas.\n- **Utiliser un mod\xE8le** : dans **+ Nouvelle carte**, clique sur **\u22EF \u203A Partir d'un mod\xE8le\u2026** en haut \xE0 droite et cherche-le par son nom. Le formulaire se pr\xE9-remplit (titre, tags, porteurs, champs personnalis\xE9s, description) et tu peux tout retoucher avant **Cr\xE9er**. Les sous-t\xE2ches du mod\xE8le sont cr\xE9\xE9es avec la carte, sous la carte parente choisie. Le mod\xE8le choisi est rappel\xE9 en haut du formulaire, o\xF9 **Sans mod\xE8le** annule le choix.\n- **Appliquer un mod\xE8le \xE0 une carte existante** : **\u22EF \u203A Appliquer un mod\xE8le\u2026** ajoute les sous-t\xE2ches du mod\xE8le sous la carte ouverte, dat\xE9es \xE0 partir de son d\xE9but (ou de son \xE9ch\xE9ance), sinon d'aujourd'hui. La carte elle-m\xEAme ne change pas.\n- Un mod\xE8le retient aussi ses **champs affich\xE9s** : retire avec **\xD7** ceux qui ne servent pas (par exemple, pour une d\xE9cision, ne garder que Type, Statut d\xE9cision et D\xE9cid\xE9 par). Les cartes cr\xE9\xE9es depuis lui n'affichent que ceux-l\xE0, et **Afficher un champ\u2026** en remet un au besoin.\n- La copie est remise \xE0 \xAB \xC0 faire \xBB et ne reprend ni la r\xE9currence ni le lien Google Tasks. Si le mod\xE8le a des dates, elles sont d\xE9cal\xE9es en jours travaill\xE9s pour commencer au **d\xE9but** (ou \xE0 l'**\xE9ch\xE9ance**) saisi, sinon aujourd'hui.\n- **Modifier un mod\xE8le** : dans la liste des mod\xE8les (**\u22EF \u203A Mod\xE8les du projet\u2026**), **Modifier** ouvre l'espace Mod\xE8les sur ce mod\xE8le : le Kanban, le Gantt et le graphe montrent les mod\xE8les du projet, sous un bandeau ambre. Tu y travailles comme dans le projet : ouvrir une carte, ajouter ou d\xE9placer des sous-t\xE2ches sur plusieurs niveaux, r\xE9gler dates et d\xE9pendances, supprimer une branche ; **+ Nouveau mod\xE8le** y cr\xE9e un mod\xE8le vide \xE0 compl\xE9ter. Ces t\xE2ches restent hors du projet et de Google Tasks, ne pr\xE9viennent personne par e-mail et ne peuvent pas \xEAtre r\xE9currentes ; les versions n'y sont pas propos\xE9es. **Revenir au projet**, dans le bandeau, en ressort.\n- **Remplacer un mod\xE8le**, \xE0 la fa\xE7on de ClickUp : retouche une carte du projet, puis **\u22EF \u203A Enregistrer comme mod\xE8le\u2026** et clique sur le mod\xE8le \xE0 remplacer. Il garde son nom et sa place ; son contenu devient celui de la carte. Le **\xD7** d'une ligne retire un mod\xE8le. Les cartes d\xE9j\xE0 cr\xE9\xE9es depuis un mod\xE8le ne changent jamais.\n\n## Google Tasks\n\nChacun synchronise **ses propres** listes Google Tasks avec les projets o\xF9 il est \xE9diteur ou admin. Qui n'est lecteur que de ses projets n'a ni le bouton **Google Tasks**, ni \xAB \xC0 trier \xBB, ni la synchro automatique : il ne pourrait rien \xE9crire dans un projet. S'il perd ses derniers droits d'\xE9diteur, sa synchro automatique se coupe d'elle-m\xEAme.\n\n### Synchroniser\n\n- Le bouton **Google Tasks** de l'en-t\xEAte lance une synchro, puis affiche ce qui est arriv\xE9.\n- Dans le menu de ton avatar, **Synchro Google Tasks automatique** la relance toutes les 30 minutes, du lundi au vendredi de 7 h \xE0 20 h, m\xEAme navigateur ferm\xE9. Le bouton, lui, marche \xE0 toute heure.\n\n### Ce qui est synchronis\xE9\n\n- **Une liste Google au nom d'un projet** (son nom ou son code, sans tenir compte des majuscules ni des accents) est rang\xE9e dans ce projet : chaque t\xE2che ouverte y devient une carte. Une liste qui correspond \xE0 plusieurs projets est ignor\xE9e.\n- **Tes cartes ouvertes sans sous-t\xE2che** sont envoy\xE9es dans une seule liste Google, **\xAB MyAssistant \xBB**, avec le code du projet devant le titre (`[MIGR] Relancer Fran\xE7ois`). L'application reste ma\xEEtre du titre et de l'\xE9ch\xE9ance.\n- **Termin\xE9 / pas termin\xE9** se synchronise dans les deux sens : le c\xF4t\xE9 modifi\xE9 en dernier l'emporte.\n- Une carte venue d'un mail Gmail garde le lien vers ce mail (**Origine**).\n- Une carte supprim\xE9e dans l'application n'est jamais r\xE9import\xE9e.\n\n### \u{1F4E5} \xC0 trier\n\nLes t\xE2ches ouvertes de tes autres listes Google attendent dans **\xC0 trier** (le compteur s'affiche dans l'en-t\xEAte). Pour chacune :\n\n- **Ranger** : choisis un projet et, si tu veux, un lot ; la t\xE2che devient une carte li\xE9e \xE0 Google Tasks.\n- **Rattacher\u2026** : lie la t\xE2che Google \xE0 une carte qui existe d\xE9j\xE0. L'application garde son titre et son \xE9ch\xE9ance ; les notes de la t\xE2che Google deviennent un commentaire.\n- **Ignorer** : ne plus la proposer (elle reste dans Google Tasks).\n\nApr\xE8s une synchro, la section **Import\xE9es dans un projet** liste les t\xE2ches rang\xE9es d'office. **Ignorer** les retire du projet sans les toucher dans Google ; elles passent alors dans \xAB \xC0 trier \xBB pour \xEAtre rang\xE9es ailleurs.\n\n## Administration\n\nLe bouton **\u2699 Administration** appara\xEEt pour un administrateur de l'application ou d'au moins un projet. Le menu de gauche liste tes projets, puis les r\xE9glages de l'application.\n\n### R\xF4les\n\n| R\xF4le | Peut\u2026 |\n|---|---|\n| Administrateur de l'application | Tout g\xE9rer : cr\xE9er et renommer des projets, inscrire des utilisateurs, mettre \xE0 jour les classeurs. Voit tous les projets. |\n| Admin du projet | G\xE9rer les membres, tags, champs personnalis\xE9s et jours travaill\xE9s du projet, et modifier ses cartes. |\n| \xC9diteur | Cr\xE9er et modifier les cartes du projet, y ranger ses Google Tasks. |\n| Lecteur | Consulter le projet, sans rien modifier. Sur un projet ouvert \xE0 tout le domaine, toute personne du domaine est lectrice, m\xEAme non inscrite. |\n\nLes droits r\xE9els sont des **partages Drive** : chaque projet est un classeur Google Sheets, partag\xE9 en modification avec ses admins et \xE9diteurs, en lecture avec ses lecteurs.\n\n### Projets\n\n- **Cr\xE9er le projet** (administrateur de l'application) : un code court (par exemple `MIGR`) et un nom. Le classeur du projet est cr\xE9\xE9 dans le m\xEAme dossier que le classeur central.\n- **Nom et couleur** (administrateur de l'application) : renomme le projet ou change sa couleur. Le code ne change pas : il figure dans les liens d\xE9j\xE0 envoy\xE9s, devant le titre des t\xE2ches dans Google Tasks et dans le nom du classeur, qui reste donc le m\xEAme.\n- **Description** : objectif, p\xE9rim\xE8tre, jalons cl\xE9s, acteurs, acronymes. Le texte s'affiche en t\xEAte de l'onglet **README**, le premier du classeur, suivi d'une description de chaque onglet et de chaque colonne, des champs personnalis\xE9s et des tags du projet. L'appli r\xE9\xE9crit cet onglet \xE0 chaque changement : ne le modifie pas \xE0 la main. Pour faire analyser le projet par Gemini, donne-lui le classeur avec @ : il lit d'abord cet onglet. L'onglet est dans la langue de l'appli de qui enregistre la description. Tous les membres le voient, lecteurs compris.\n- **Membres** : inscris un utilisateur actif avec son r\xF4le. Le r\xF4le est aussi appliqu\xE9 au partage Drive du classeur ; retirer un membre retire le partage. Google n'envoie plus son e-mail de partage : coche **Envoyer une invitation** pour que le nouveau membre re\xE7oive, de ta part, un e-mail avec le projet, son r\xF4le et le lien direct vers l'appli (en fran\xE7ais et en anglais). La premi\xE8re fois, il y trouve aussi les trois \xE9tapes de la premi\xE8re ouverture (dont l'\xE9cran d'autorisation Google) et ses premiers pas ; une fois qu'il a ouvert l'appli, les invitations suivantes sont courtes. Il peut r\xE9pondre directement \xE0 l'e-mail : la r\xE9ponse t'arrive. Case d\xE9coch\xE9e, aucun e-mail ne part ; un changement de r\xF4le n'en envoie pas. Si ton compte n'a pas encore autoris\xE9 l'envoi d'e-mails, le membre n'est pas inscrit : un bandeau propose **Autoriser l'envoi d'e-mails**, accepte l'\xE9cran Google puis clique de nouveau sur **Ajouter**.\n- **Tags** : les tags propos\xE9s sur les cartes, avec leur couleur. Un tag retir\xE9 reste sur les cartes qui l'ont d\xE9j\xE0.\n- **Champs personnalis\xE9s** : texte, nombre, date, liste ou case \xE0 cocher. Choisis s'ils s'affichent **sur la carte** et dans quel ordre. Le type ne change plus une fois le champ cr\xE9\xE9 ; un champ retir\xE9 garde ses valeurs dans le classeur mais n'est plus affich\xE9.\n- **Jours travaill\xE9s** : les jours de la semaine qui comptent dans les dur\xE9es et les d\xE9calages. Les dates d\xE9j\xE0 pos\xE9es ne bougent pas ; le changement compte \xE0 la prochaine modification du planning.\n- **Lecture par tout le domaine** (administrateur de l'application) : toute personne du domaine peut consulter le projet en lecture, sans \xEAtre inscrite, par exemple dans un Gantt int\xE9gr\xE9 \xE0 un Google Site. Le classeur du projet et le classeur central passent en \xAB Toute personne du domaine disposant du lien \xBB, en lecture : personne ne re\xE7oit d'e-mail, mais qui a le lien peut aussi ouvrir le classeur brut. Un utilisateur d\xE9sactiv\xE9 reste exclu. D\xE9cocher remet le partage \xAB Restreint \xBB.\n- **Ouvrir le classeur** et **Ouvrir le tableau** m\xE8nent au Google Sheet et au Kanban du projet.\n\n### Application\n\n- **Utilisateurs** : les personnes qui peuvent utiliser l'application, avec leur r\xF4le (Administrateur ou Membre) et leur \xE9tat (actif ou non). Un membre ne voit que les projets o\xF9 il est inscrit. Ajouter un utilisateur lui partage le classeur central en lecture (en \xE9criture pour un administrateur) ; si quelqu'un a pourtant le message \xAB Tu n'as pas acc\xE8s au classeur central \xBB (ajout\xE9 \xE0 la main dans le classeur, partage retir\xE9 dans Drive), **R\xE9parer les acc\xE8s** remet les partages qui manquent, sur le classeur central et sur les classeurs projet, sans rien enlever ni envoyer d'e-mail.\n- **Mod\xE8le des classeurs** : apr\xE8s une mise \xE0 jour de l'application, **V\xE9rifier les classeurs** liste ceux qui ont du retard et **Tout mettre \xE0 jour** ajoute les colonnes et onglets manquants. Rien n'est jamais supprim\xE9. Un classeur est aussi mis \xE0 jour \xE0 son ouverture.\n- **Sauvegardes** : coche **Sauvegarder chaque nuit** pour qu'une copie du classeur central et de chaque classeur projet soit faite vers 2 h du matin, dans un dossier dat\xE9. Choisis combien en garder (14 par d\xE9faut) : les plus anciennes vont \xE0 la corbeille de Drive, r\xE9cup\xE9rables 30 jours ; une sauvegarde incompl\xE8te ne chasse jamais les bonnes. La sauvegarde tourne avec le compte de l'administrateur qui l'a activ\xE9e (un administrateur de l'application est \xE9diteur de tous les classeurs) ; en cas d'\xE9chec, Google lui envoie un e-mail. **Sauvegarder maintenant** en fait une tout de suite, par exemple avant une grosse modification.\n  - **Dossier** : par d\xE9faut \xAB MyAssistant_Sauvegardes \xBB, cr\xE9\xE9 \xE0 c\xF4t\xE9 du classeur central. Mieux vaut coller le lien d'un dossier hors du Drive partag\xE9 des classeurs : une sauvegarde rang\xE9e au m\xEAme endroit dispara\xEEt avec lui. Le dossier peut \xEAtre d\xE9plac\xE9 dans Drive, l'application le retrouve. Il contient les donn\xE9es de tous les projets : ne le partage qu'aux administrateurs.\n  - **Restaurer un projet** : choisis la sauvegarde, puis le projet. Ses t\xE2ches, tags, activit\xE9, versions, champs et r\xE9glages redeviennent ce qu'ils \xE9taient, dans le m\xEAme classeur : les liens envoy\xE9s, les partages et les membres ne changent pas. Tout ce qui a \xE9t\xE9 fait depuis dans ce projet est remplac\xE9 ; l'\xE9tat d'avant est d'abord copi\xE9 dans le dossier des sauvegardes. Des Google Tasks li\xE9es \xE0 des cartes cr\xE9\xE9es apr\xE8s la sauvegarde peuvent revenir dans \xAB \xC0 trier \xBB. Le classeur central se restaure \xE0 la main, depuis sa copie dans le dossier dat\xE9.\n\n### Premi\xE8re installation\n\nAu tout premier lancement, la personne qui a d\xE9ploy\xE9 l'application choisit le **classeur central** (liste des utilisateurs et registre des projets) : en cr\xE9er un nouveau, ou reprendre un Google Sheet existant, par exemple dans le Drive partag\xE9. Elle devient administratrice de l'application. Les autres personnes y acc\xE8dent une fois ajout\xE9es comme utilisateurs ; rien n'est partag\xE9 avant.\n\n## Astuces et d\xE9pannage\n\n- **Je ne vois aucun projet** : demande \xE0 un administrateur de t'inscrire comme membre d'un projet.\n- **Une modification n'appara\xEEt pas** : attends la fin de la pastille \xAB Enregistrement\u2026 \xBB, puis recharge la page.\n- **Apr\xE8s une mise \xE0 jour de l'application**, si l'\xE9cran semble ancien : patiente une \xE0 deux minutes, puis recharge avec **Ctrl+F5**. Le num\xE9ro de build (commit et date) est affich\xE9 en bas du menu de ton avatar, et \xE0 c\xF4t\xE9 du titre de l'administration : compare-le au dernier commit de la branche principale pour savoir si la bonne version est d\xE9ploy\xE9e.\n- **Ce qui a chang\xE9** : l'entr\xE9e \xAB Nouveaut\xE9s \xBB du menu de ton avatar liste les \xE9volutions r\xE9centes, jour par jour. Un point bleu sur l'avatar signale qu'il y en a depuis ta derni\xE8re visite ; les lignes concern\xE9es sont surlign\xE9es.\n- **Le Gantt ou le graphe ne s'affiche pas** : ces vues chargent une biblioth\xE8que depuis Internet ; un bloqueur de publicit\xE9 ou le r\xE9seau peut l'emp\xEAcher.\n- **Les donn\xE9es sont dans Google Sheets** : chaque projet a son classeur (onglets Tasks, Members, Tags, Activity, Versions, Fields). \xC9vite de le modifier \xE0 la main pendant que l'application travaille.\n- Les pr\xE9f\xE9rences d'affichage (vue, tri, sous-t\xE2ches, zoom, couleur, niveaux) sont propres \xE0 chaque navigateur.\n";

  var help_en_default = '# User guide\n\nMyAssistant Projects brings a project\'s action tracking and its planning together in a single task list. The same cards show as a **Kanban**, a **Gantt** and a **dependency graph**, with a **dashboard** to prepare your reports, and your tasks sync with **Google Tasks**.\n\n> This guide opens from the **Help** entry of your avatar menu, at the top right, or with the **?** key (outside text fields). It ships with the application: it describes the version you are using.\n\n## Getting started\n\n### Opening a project\n\n- **First launch**: Google asks you to let the app access your account (Drive and Sheets, Google Tasks, directory, sending e-mails), even if you are only a reader. This is expected: the app runs as your own account and only uses it for the project workbooks, your Google Tasks and its own e-mails. If opening fails right after you accept, the app retries by itself for a few seconds, then offers **Reload the application**.\n- The drop-down next to the logo switches project. You only see the projects you are a member of (an application administrator sees them all).\n- The browser address follows the open project (`?projet=CODE`): copy it to send a direct link to a project.\n- Add `&vue=gantt` (or `kanban`, `graphe`) to the address to open straight on that view. All link parameters are described in **Sharing the Gantt with a link**.\n- `&carte=ID` opens a card directly: this is the link in the e-mail sent to a new owner.\n- The badge next to the project shows your role: **Admin**, **Editor** or **Reader**. A reader sees everything but cannot change anything.\n\n### The header\n\n| Item | Purpose |\n|---|---|\n| Search | Filters cards on their title and description as you type. |\n| Magnifier | Opens the advanced search (conditions combined with AND / OR). |\n| Google Tasks | Syncs your Google Tasks, then shows what just arrived. Hidden if you are not an editor of any project. |\n| + New card | Creates a card. |\n| \u{1F4E5} To sort | Google Tasks that have no project yet. |\n| \u2699 Admin | Projects, members, tags, fields, users (depending on your rights). |\n| Your avatar | Language (FR / EN), automatic Google Tasks sync, **Help** (this guide, also with the **?** key) and **What\'s new**. |\n\nBelow the header, the **Kanban / Gantt / Graph / Dashboard tabs** switch view; the chosen view is remembered in your browser. To the right of the tabs, in the Kanban only: the **subtask display** (collapsed, expanded or as separate cards) and the **sort** (by priority, by due date or in manual order).\n\n### Loading and saving\n\nThe Google Sheets workbook sometimes takes a few seconds to answer. A badge at the bottom of the screen shows "Loading\u2026" or "Saving\u2026" while a call is running. Changes show up immediately and the server follows in the background; if it fails, a message appears and the screen rolls back.\n\n## Cards\n\nA card is a task of the project. Cards nest up to **six levels** (for example lot \u203A task \u203A subtask \u203A action, with two levels to spare). Beyond that, it is better to split the work into a separate project.\n\n### Creating a card\n\n- **+ New card** in the header creates a top-level card, or one under another card if you pick a parent card.\n- In a saved card, the **+ New subtask** field (then Enter) creates a subtask.\n- The same field also offers the project\'s **existing tasks**: picking one from the list moves it under this card, with its own subtasks. Only tasks that create no loop and fit within six levels are offered.\n- In the Gantt, the **+** on a row adds a subtask that is already in the plan.\n- **\u22EF \u203A Start from a template\u2026**, at the top of a new card, pre-fills it from a project template and creates its subtasks with it (see [Task templates](#task-templates)).\n\n### A card\'s details\n\nClicking a card opens its details: the fields on the left, the **Activity** on the right. The properties (status, dates, planning, tags, owners, priority, type, progress) are laid out in two columns. An empty section (custom fields, subtasks, dependencies, recurrence, links) stays folded: an **Add\u2026** action under the description opens it.\n\n| Field | Use |\n|---|---|\n| Title | Enter saves the card. |\n| Status | To do, In progress, Waiting, Blocked, Done: the Kanban columns. |\n| Priority | P0 critical, P1 high, P2 normal (default), P3 low. |\n| Dates | **Start \u2192 Due date**, picked in a calendar: click the start then the due date, or use a shortcut (Today, Tomorrow, End of week, Next week, In 2 weeks, End of month). The start is optional. The project\'s non-working days are greyed out and the duration shows in working days. In the plan, the range becomes the Gantt bar; a milestone has a single date. **Repeat\u2026** leads to the recurrence. |\n| Owners | One or more people, looked up in the Google directory (name or e-mail). An unknown name can be added as free text with Enter. A person you add receives an e-mail (see below). |\n| Tags | Project tags. A tag you type that does not exist yet is added to the project. |\n| Parent card | **Move\u2026** link next to the card\'s path, at the top of the card: moves the card (and its subtasks) under another one. Only parents that keep the branch within six levels are offered. |\n| Recurrence | **Repeat the task**, or **Repeat\u2026** in the dates calendar: repeats the task (see [Recurring tasks](#recurring-tasks)). |\n| Type | One or more types to qualify the card. |\n| Planning | **In the plan** chip: shows the card in the Gantt and the graph (see [Planning](#planning)). A planned card also has the **Milestone** and **\u{1F512}** (locked in the Gantt) chips, and the **Progress** row. |\n| Dependencies | Collapsible section of a planned card, opened by **Add dependencies** (on an unplanned card, the action first puts it on the schedule): its **Predecessors** and **Successors**, to add, edit or delete (see [Dependencies](#dependencies)). |\n| Custom fields | The project\'s own fields, one per row: name on the left, value on the right. The section collapses, "Hide empty" hides fields with no value (remembered by the browser), and the **+** lets a project admin create a field without leaving the card. The **\xD7** shown on hover removes that field from the card (its value is cleared); **Show a field\u2026** brings it back. A card created from a template only shows the template\'s fields. |\n| Description | Context, goal, done criteria. |\n| Links | Documents, e-mails or web pages linked to the card, shown as tiles. A link can be renamed or removed. |\n| Subtasks | The direct subtasks, with a box to mark them done. |\n\nEsc closes the card; **Save** saves it. A card that came from Google Tasks shows an **Origin** link at the top to the e-mail or document that created it.\n\n### Assigning a card to someone\n\nGoogle Tasks cannot assign a task to another person, so the application tells them by e-mail. When you save (or create) a card with a **new owner** picked from the directory, they receive a short message from your account, "*Your name* assigned you the card \u2026", with the project, the due date and an **Open the card** button.\n\n- Only **added** owners are told: saving the card again, or changing something else, sends nothing.\n- You are never told about yourself, nor is an owner typed as free text (with no e-mail).\n- If the person is not a member of the project, the e-mail says so: add them from the Admin page so they can open the card.\n- The occurrences of a recurring task take the series\' owners without an e-mail: only the series\' one is sent.\n- The "e-mail sent to \u2026" message confirms the sending. A failed sending does not prevent the save.\n- The first time, Google may ask for your consent for the application to send e-mails from your account. A yellow banner then shows an **Allow sending e-mails** button: it opens Google\'s screen in a new tab. Accept, then save the card again (remove the owner and add them back) so the e-mail goes out. You do not need to be an editor of the script.\n\n### Activity\n\nThe right-hand panel keeps the card\'s history, in three tabs: **Comments** (the default), **Activity** (the automatic changes) and **All**. The browser remembers the chosen tab.\n\n- **comments** (Ctrl+Enter to send), which their author can edit and delete; http(s) links in them are clickable;\n- **automatic changes**: creation, status, priority, owners, dates, parent, "in the plan"\u2026 with the before and after.\n\n### Finishing, deleting or removing\n\n- Drag the card to the **Done** column, or tick its box in its parent\'s subtask list.\n- When the last subtask of a card is done, the application offers to finish the parent card too.\n- **Delete** removes the card and all its subtasks from the project. Linked Google Tasks are deleted too, except those of another account: their owner has to delete them.\n- **Remove from project** (cards that came from Google Tasks) takes the card out without touching the task in Google Tasks; it will not be imported again.\n\n## The Kanban\n\nOne column per status. **Drag a card** from one column to another to change its status.\n\n### Subtasks\n\nThe display selector sets where subtasks go:\n\n- **Subtasks collapsed**: one card per top-level task; the \u2610 2/5 counter expands its subtasks on click.\n- **Subtasks expanded**: each card shows the list of its subtasks.\n- **Subtasks as cards**: every task, at every level, has its own card, with the path of its parents above the title.\n\nTo **step into a task** (see its direct children as cards, like a list), filter on that single task with the "Parent task is under" condition of the advanced search.\n\n### Card badges\n\n| Badge | Meaning |\n|---|---|\n| Date | Due date: red when overdue, orange within two days, green when the card is done. |\n| P0 \u2026 P3 | Priority. |\n| \u2610 2/5 | Subtasks done out of the total. |\n| \u25A4 | In the plan; \u25C6 for a milestone. |\n| \u26A0 2 | Late subtasks outside the plan. |\n| \u21BB | Recurring task. |\n| \u2261 | The card has a description. |\n| Fields | Values of the custom fields shown "on the card". |\n| Avatars | The card\'s owners. |\n\n### Sorting\n\n- **Priority**: P0 at the top.\n- **Due date**: the nearest at the top.\n- **Manual order**: the order of the tasks in the project, the same as in the Gantt grid, where you change it by dragging rows.\n\n## Searching and filtering\n\n- The **search bar** filters on the cards\' text.\n- The **advanced search** (magnifier) combines "field, operator, value" conditions: title, description, parent task, tag, priority, owner, status, dates, in the plan, milestone and custom fields. The number of tasks found shows under the conditions.\n- Conditions are joined with **AND** or **OR**. AND binds before OR: `A AND B OR C` reads `(A AND B) OR C`.\n- A matching subtask keeps its parent card visible. In the Gantt, the ancestors of the matching tasks stay shown to place the branch.\n- **Clear all** resets the filters. The number on the magnifier recalls how many conditions are active.\n\nFilters also apply to the Gantt and the graph, critical path included.\n\n## Planning\n\nA card enters the Gantt when you tick **In the plan (shown in the Gantt)**. The others remain plain Kanban actions.\n\n### Rules\n\n- Ticking "In the plan" also brings in the parent tasks; unticking it takes out the subtasks. The application asks for confirmation and lists the cards concerned.\n- A planned card has a **Start**, a **Duration** and an **End**, set in the calendar of the **Dates** row, where the end is the due date. Changing the duration recomputes the end, and the other way round; a duration alone, with no start, dates the task when it is saved.\n- Durations count the project\'s **working days**, start and end included (set by a project administrator, Monday to Friday by default).\n- A parent task is not dated by hand: its dates and progress are **computed from its planned subtasks**. The card flags open subtasks outside the plan.\n- A **milestone** lasts 0 days: its end is its start. It shows as a diamond.\n- **\u{1F512} Locked in the Gantt** prevents moving or stretching the bar; progress can still be changed. A locked task no longer follows its links.\n- **Progress %**: from 0 to 100, typed in the card or set by dragging the bar\'s handle.\n\n## The Gantt\n\n### Toolbar\n\n| Button | Purpose |\n|---|---|\n| \u25E7 | Hides or shows the left-hand columns (Task, Days, Owner, Start) to give the whole width to the planning. |\n| \u2212 / + | Zoom: day, week, month, quarter, year. |\n| Today | Goes back to today\'s date. |\n| \u{1F553} Versions | Opens the Versions and history panel: freeze, show a version, compare two entries (see [Versions and drift](#versions-and-drift)). |\n| Critical path | Highlights the tasks whose slightest delay pushes back the end of the project. |\n| Levels | Shows only the first N levels: deeper tasks are summarised in their parent\'s bar. Handy for an export to slides. |\n| Colour | Colours the bars by group, tag, owner, status or criticality. |\n| \u2913 Export | Exports a date range as a PNG image or a PDF, full width, as displayed (levels, comparison, critical path). |\n| \u{1F517} Share | Copies a link that reopens this Gantt with your search, filters and settings (see [Sharing the Gantt with a link](#sharing-the-gantt-with-a-link)). |\n\nDisplay settings (zoom, colour, levels, grid) are remembered in your browser.\n\n### Editing by dragging\n\n- **Dragging a bar** changes its dates; **stretching its right edge** changes its duration.\n- **Dragging the progress handle** changes the percentage.\n- **Dragging a row in the left grid** moves it: between two tasks to change the order, or onto another task to change its parent (six levels at most).\n- **Double-clicking a bar** opens the card.\n- The **+** on a row adds a planned subtask.\n\n### Dependencies\n\nTo link two tasks, **draw a line from the dot at the end of a bar** to the start or end of another one. **Double-click an arrow** to choose its type and lag, or to delete it.\n\nYou can also do it all **from the card**, which helps when the bars are too small to aim at: under the dates, the collapsible **Dependencies** section groups the task\'s **Predecessors** and **Successors**, like the MS Project tabs.\n\n- Each link shows on one line: the task, then its type and lag. **\u270E** opens the type and lag to edit them, **\u{1F5D1}** deletes that link alone.\n- **+** at the end of "Predecessors" or "Successors" adds a link: choose its type, then type part of the task\'s name and pick it in the list (or Enter). The lag is then set with \u270E.\n- Changes go out with **Save**, and the planning is rescheduled as from the Gantt.\n- A link set on a **parent task** also applies to its subtasks: it shows in their card under "Links set on a parent task", read-only. To remove it, click "via \u2026" and delete it in the parent\'s card.\n- Only planned tasks are offered: not the task itself, nor its parent task or subtasks, nor a task that would create a loop.\n\n| Type | The next task\u2026 |\n|---|---|\n| Finish \u2192 start (FS) | starts after the previous one finishes (the usual case). |\n| Start \u2192 start (SS) | starts at the earliest with the previous one. |\n| Finish \u2192 finish (FF) | finishes at the earliest with the previous one. |\n| Start \u2192 finish (SF) | finishes at the earliest when the previous one starts. |\n\n- The **lag** counts working days: positive for a wait, negative for an overlap.\n- As in MS Project, a linked task starts **as soon as possible**: when a previous task moves, the following ones are rescheduled by the same amount, with the same duration. A message says how many tasks were pushed back.\n- A link that would create a loop is refused, as is a link between a task and its parent task or subtasks.\n- A locked task does not move: if it starts before the end of a task it depends on, it shows as a **conflict** \u26A0. Move it or unlock it.\n\n### Versions and drift\n\n**\u{1F553} Versions** opens the **Versions and history** panel, to the right of the Gantt. A vertical graph shows the **current planning** at the top (hollow dot, in italics), then the frozen versions (solid dots), from newest to oldest. The **Modified** column says who froze the version and when. The entry shown in the Gantt is highlighted in blue.\n\n- **\uFF0B Create a version**: give a name (for example "Steering baseline") and an optional description. The dates, progress, links and order of the planned tasks are saved in the workbook\'s "Versions" tab.\n- **Clicking an entry**: the Gantt shows that version as it was when frozen, read-only, with a purple banner. Clicking **Current planning** (or **Back to the current planning** in the banner) brings back the editable planning. A version frozen before 29 October 2026 shows without the link arrows.\n- **\u203A Show changes** under an entry: what changed since the previous entry (project end, tasks moved, added, removed), with a **Compare in detail** link.\n- **\u21C4 Compare**: click the **Base** (outlined in blue), then the **Target** (outlined in red), any two of them, current planning included. You can also **right-click** an entry, then **Compare**: the Base is then what is shown, and the Target the entry you clicked.\n- During a comparison, the Gantt shows the Target. The Base dates appear as blue bars, the tasks that differ are outlined in red, and the **Drift** column gives the end shift. At the bottom of the panel, the **Compare** section lists the differences: **\u2260** different dates, **<** only in the Base, **>** only in the Target, **\u21C5** moved elsewhere in the tree. Clicking a line takes the Gantt to the task. **List all tasks** adds the identical tasks, and **Reverse** swaps the Base and the Target.\n- The **Slips** tab of the Compare section (when the Base is a frozen version) answers "why did this take so long?". It lists the tasks finishing later than in the Base, the ones late on their own first. The bar splits the **own** part (solid) from the **knock-on** part (hatched), that is the delay coming from a predecessor, named under the task. The Activity since the Base was frozen adds the number of due-date postponements, the days spent "Blocked" or "Waiting", and the last comment. Those days are only right if tasks are really moved to these statuses. A click locates the task in the Gantt, a double-click opens its card.\n- **Stop comparing** (in the banner or with the section\'s \xD7) removes the blue bars and the drift, without leaving the entry shown.\n\n### Sharing the Gantt with a link\n\nA link to the app can open a project directly, on the view and with the Gantt settings of your choice. Use it to send a planning by e-mail or in a chat, or to embed it in a Google Site.\n\n**The easy way: the \u{1F517} Share button** in the Gantt toolbar. It shows the link to what you are looking at and copies it: the search, the advanced search, the zoom, the levels, the colour, the critical path and the grid. Tick **For embedding in a site** to get the version to paste into a Google Site (read-only, no header). If the browser refuses to copy, select the link shown and copy it with Ctrl+C.\n\nThe link grants no rights: the recipient must already have access to the project (see **Who sees the planning?** below). A version being viewed or compared is not part of it.\n\nTo write a link by hand:\n\n**1. Get the base address.** Open the project in the app and copy the browser address: it ends with `/exec?projet=CODE`. The project code is also shown in the project drop-down.\n\n**2. Add the parameters** after it, each one preceded by `&`:\n\n| Parameter | Values | Effect |\n|---|---|---|\n| `projet` | project code, for example `MIGR` | Project opened. Already in the copied address. |\n| `vue` | `gantt`, `graphe` or `kanban` | View shown on opening. |\n| `embed` | `1` | Shows the view alone, read-only: no header, no dragging, no creating. For a Google Site. |\n| `niveaux` | `1` to `6`, or `tous` | Levels expanded in the Gantt: `1` = lots only. |\n| `zoom` | `jour`, `semaine`, `mois`, `trimestre` or `annee` | Gantt time scale (day, week, month, quarter, year). |\n| `couleur` | `lot`, `tag`, `porteur`, `statut` or `criticite` | Gantt bar colour (group, tag, owner, status, criticality). |\n| `critique` | `1` or `0` | Shows the critical path or not. |\n| `grille` | `1` or `0` | Shows or hides the Gantt\'s left-hand columns. |\n| `recherche` | text | Search in the cards\' title and description. |\n| `filtres` | advanced search | Rows of the advanced search. Easier to get with \u{1F517} Share than to write. |\n| `carte` | a card\'s identifier | Opens that card directly. This is the link in the "card assigned" e-mail. |\n\n`niveaux`, `zoom`, `couleur`, `critique` and `grille` only apply on opening: anyone can then change them, and their own settings are left untouched. `recherche` and `filtres` apply to the link\'s project, in all its views. The order of the parameters does not matter. Examples:\n\n- lots over the year, to send by e-mail: `\u2026/exec?projet=MIGR&vue=gantt&niveaux=1&zoom=annee`;\n- Gantt to embed in a Google Site: `\u2026/exec?projet=MIGR&vue=gantt&embed=1&niveaux=2&zoom=trimestre`;\n- embedded dependency graph: `\u2026/exec?projet=MIGR&vue=graphe&embed=1`.\n\n**3. Embedding it in a Google Site**\n\n1. In Google Sites, **Insert \u203A Embed \u203A By URL**, paste the link with `&embed=1`, then **Insert**.\n2. Enlarge the frame with its handles: the Gantt takes all the available space.\n3. For a full-screen button, **Insert \u203A Button**, with the same link **without** `&embed=1` (the full app, on the Gantt) or with it (the Gantt alone, large). It opens in a new tab.\n\nIn the frame, clicking a bar opens the card read-only, and the **Open in MyAssistant \u2197** link opens the full app in a tab.\n\n**Who sees the planning?**\n\n- The planning is up to date each time it is shown: the app reads the project workbook with the account of the person looking at it. They must therefore be signed in to their work Google account.\n- By default, only **project members** see it. Others see a frame saying they have no access to any project.\n- For the whole domain to see it, including people who are not registered, an application administrator ticks **Read access for the whole domain** in the project\'s admin page (see **Projects** below). The link then only ever opens read-only: `embed=1` or not, a non-member cannot change anything.\n- The first time, Google asks everyone to authorise the app. In a frame, that screen may not show: open the app once in a tab (**Open in MyAssistant \u2197** link or full-screen button), accept, then reload the Site page.\n- If the frame stays empty or asks for a sign-in, there are often several Google accounts signed in to the browser: open the Site in a window where only the work account is signed in.\n\n## The dependency graph\n\nThe **Graph** view shows the planned tasks and their links, like the MS Project network diagram. You can draw a link there; you change or remove it in the card or the Gantt.\n\n- Each node shows the title, the dates, the duration, the owner and the progress. Milestones have their own shape. Parent tasks are hidden; a link set on a parent task is drawn separately.\n- The **critical path** is in red, with the number of critical tasks.\n- **Open ends** circles the tasks with no predecessor or no successor: it is the tool to check the planning\'s logic. The counters show the tasks with no predecessor, no successor and no link at all.\n- **Layout**: *Ranks* aligns the tasks in columns in dependency order; *Free* lets the nodes settle by themselves, and you can drag them with the mouse.\n- **Group** (*Ranks* layout): puts the tasks of each parent task in a frame with its name, tinted with the lot\'s colour. *Level 1* makes one band per lot; *Levels 1 and 2* (or *1 to 3*) nests the sub-lots inside their lot. Columns still follow dependency order, and clicking a frame\'s name opens the parent task\'s card. Your browser remembers the setting.\n- **Fit** shows the whole graph; the mouse wheel zooms, dragging moves the view.\n- With a filter, a predecessor or successor outside the filter stays visible, greyed out.\n- **PNG image** saves the graph as shown.\n- Clicking a node opens the card.\n- **Draw a link** (if you edit the project): drag from a task to its successor, then choose the type and lag, as in the Gantt. Duplicate links, loops and links between a task and its parent are refused. You can draw several links in a row; **Esc** or clicking the button again stops drawing.\n- Clicking an **arrow** opens the card of the following task with its **Dependencies** section expanded: that is where you change the type or lag, or remove the link. For a dotted link, it is the card of the task that holds the link, sometimes the parent task.\n\n## The dashboard\n\nThe **Dashboard** view sums up the project\'s progress, to prepare a report. It is read-only and follows the search and the advanced search: filter on a lot or a tag to get the dashboard of that part of the project.\n\n- It counts tasks **without subtasks** (a parent task is only the sum of its children), excluding occurrences of recurring tasks. With a filter, a task counts if it or one of its parent tasks matches.\n- The **counters** give the open, done, late, and blocked or waiting tasks. A task is **late** when it is not done and its due date, or failing that its planned end, has passed.\n- **Progress by\u2026** shows one bar per group, split by state, with the share of tasks done (not weighted by duration) and the number of late tasks.\n- **Group by** picks the groups: *Tag*, *Parent task (top level)*, *Owner*, *Priority*, or a list-type custom field. Tags and fields also apply to the subtasks of the card that holds them. A task with several tags or owners counts in each. Your browser remembers the setting, for each project.\n\n## Recurring tasks\n\nA card\'s **Recurrence** field creates a series, as in MS Project: each occurrence becomes a **dated subtask** ("Title 1", "Title 2"\u2026).\n\n- Pattern: **daily** (every N working days), **weekly** (every N weeks, on the ticked days) or **monthly** (every N months).\n- **Starting on**: date of the first occurrence; **Duration of each occurrence** in days.\n- An end is required: **after N occurrences** or **by** a given date; 100 occurrences at most.\n- Editing the series regenerates the occurrences not started yet; those started or done are kept.\n- Google Tasks only gets the occurrences of the next 7 days.\n- A task on the sixth and last level cannot carry a recurrence (its occurrences would be a seventh level).\n\n## Task templates\n\nA template is a card, or a branch of tasks, reusable in the same project: a decision, a risk, a go-live checklist\u2026\n\n- **Creating a template**: open a card, click **\u22EF** at the top right of its details, then **Save as template\u2026**, and choose **+ New template**: the card and all its subtasks become a template. For a template with no card in the project, fill in **+ New card** and tick **Save only as a template** at the bottom.\n- **Using a template**: in **+ New card**, click **\u22EF \u203A Start from a template\u2026** at the top right and search for it by name. The form is pre-filled (title, tags, owners, custom fields, description) and you can adjust everything before **Create**. The template\'s subtasks are created with the card, under the chosen parent card. The chosen template is shown at the top of the form, where **No template** cancels the choice.\n- **Applying a template to an existing card**: **\u22EF \u203A Apply a template\u2026** adds the template\'s subtasks under the open card, dated from its start (or due date), otherwise from today. The card itself does not change.\n- A template also keeps its **shown fields**: remove with **\xD7** those that are not needed (for example, for a decision, keep only Type, Decision status and Decided by). Cards created from it only show those, and **Show a field\u2026** brings one back if needed.\n- The copy is reset to "To do" and keeps neither the recurrence nor the Google Tasks link. If the template has dates, they are shifted in working days to start on the **start** (or **due date**) you entered, otherwise today.\n- **Editing a template**: in the template list (**\u22EF \u203A Project templates\u2026**), **Edit** opens the Templates space on that template: the Kanban, the Gantt and the graph show the project\'s templates, under an amber banner. You work there as in the project: open a card, add or move subtasks over several levels, set dates and dependencies, delete a branch; **+ New template** creates an empty template to fill in. These tasks stay out of the project and of Google Tasks, notify nobody by e-mail and cannot be recurring; versions are not offered there. **Back to the project**, in the banner, leaves it.\n- **Replacing a template**, the ClickUp way: adjust a card in the project, then **\u22EF \u203A Save as template\u2026** and click the template to replace. It keeps its name and place; its content becomes the card\'s. The **\xD7** on a row removes a template. Cards already created from a template never change.\n\n## Google Tasks\n\nEveryone syncs **their own** Google Tasks lists with the projects where they are an editor or admin. Someone who is only a reader of their projects has neither the **Google Tasks** button, nor "To sort", nor the automatic sync: they could not write anything to a project. If they lose their last editor rights, their automatic sync turns itself off.\n\n### Syncing\n\n- The **Google Tasks** button in the header runs a sync, then shows what arrived.\n- In your avatar menu, **Automatic Google Tasks sync** runs it again every 30 minutes, Monday to Friday from 7 am to 8 pm, even with the browser closed. The button works at any time.\n\n### What is synced\n\n- **A Google list named after a project** (its name or its code, ignoring case and accents) is filed into that project: each open task in it becomes a card. A list that matches several projects is ignored.\n- **Your open cards with no subtask** are sent to a single Google list, **"MyAssistant"**, with the project code before the title (`[MIGR] Follow up with Fran\xE7ois`). The application stays master of the title and the due date.\n- **Done / not done** syncs both ways: the side changed last wins.\n- A card that came from a Gmail e-mail keeps the link to that e-mail (**Origin**).\n- A card deleted in the application is never imported again.\n\n### \u{1F4E5} To sort\n\nThe open tasks of your other Google lists wait in **To sort** (the counter shows in the header). For each one:\n\n- **File**: choose a project and, if you like, a lot; the task becomes a card linked to Google Tasks.\n- **Attach\u2026**: links the Google task to a card that already exists. The application keeps its title and due date; the Google task\'s notes become a comment.\n- **Ignore**: stop offering it (it stays in Google Tasks).\n\nAfter a sync, the **Imported into a project** section lists the tasks filed automatically. **Ignore** takes them out of the project without touching them in Google; they then move to "To sort" to be filed elsewhere.\n\n## Administration\n\nThe **\u2699 Admin** button shows for an application administrator or the admin of at least one project. The left-hand menu lists your projects, then the application settings.\n\n### Roles\n\n| Role | Can\u2026 |\n|---|---|\n| Application administrator | Manage everything: create and rename projects, register users, update the workbooks. Sees all projects. |\n| Project admin | Manage the project\'s members, tags, custom fields and working days, and edit its cards. |\n| Editor | Create and edit the project\'s cards, file their Google Tasks into it. |\n| Reader | View the project without changing anything. On a project open to the whole domain, anyone in the domain is a reader, even unregistered. |\n\nThe real rights are **Drive shares**: each project is a Google Sheets workbook, shared for editing with its admins and editors, and read-only with its readers.\n\n### Projects\n\n- **Create project** (application administrator): a short code (for example `MIGR`) and a name. The project workbook is created in the same folder as the central workbook.\n- **Name and colour** (application administrator): rename the project or change its colour. The code does not change: it appears in links already sent, before task titles in Google Tasks and in the workbook\'s name, which therefore stays the same.\n- **Description**: goal, scope, key milestones, stakeholders, acronyms. The text opens the **README** tab, the first one of the workbook, followed by a description of each tab and column, and of the project\'s custom fields and tags. The app rewrites this tab on every change: do not edit it by hand. To have Gemini analyse the project, give it the workbook with @: it reads this tab first. The tab is in the app language of whoever saves the description. Every member sees it, viewers included.\n- **Members**: register an active user with their role. The role is also applied to the workbook\'s Drive share; removing a member removes the share. Google no longer sends its sharing e-mail: tick **Send an invitation** for the new member to receive, from you, an e-mail with the project, their role and the direct link to the app (in French and English). The first time, it also lists the three first-opening steps (including Google\'s authorization screen) and their first steps; once they have opened the app, later invitations are short. They can reply to the e-mail directly: the reply reaches you. Unticked, no e-mail is sent; a role change sends none. If your account has not yet allowed sending e-mails, the member is not registered: a banner offers **Allow sending e-mails**; accept Google\'s screen, then click **Add** again.\n- **Tags**: the tags offered on cards, with their colour. A removed tag stays on the cards that already have it.\n- **Custom fields**: text, number, date, list or checkbox. Choose whether they show **on the card** and in which order. The type no longer changes once the field is created; a removed field keeps its values in the workbook but is no longer shown.\n- **Working days**: the days of the week that count in durations and lags. Dates already set do not move; the change applies at the next planning change.\n- **Read access for the whole domain** (application administrator): anyone in the domain can view the project read-only without being registered, for example in a Gantt embedded in a Google Site. The project workbook and the central workbook switch to "Anyone in the domain with the link", read-only: nobody gets an e-mail, but whoever has the link can also open the raw workbook. A deactivated user stays excluded. Unticking sets the share back to "Restricted".\n- **Open the workbook** and **Open the board** lead to the project\'s Google Sheet and Kanban.\n\n### Application\n\n- **Users**: the people who can use the application, with their role (Administrator or Member) and their state (active or not). A member only sees the projects they are registered in. Adding a user shares the central workbook with them read-only (editable for an administrator); if someone still gets the message "You don\'t have access to the central workbook" (added by hand in the workbook, share removed in Drive), **Repair access** puts back the missing shares, on the central workbook and on project workbooks, without removing anything or sending any e-mail.\n- **Workbook model**: after an application update, **Check workbooks** lists those that are behind and **Update all** adds the missing columns and tabs. Nothing is ever deleted. A workbook is also updated when it is opened.\n- **Backups**: tick **Back up every night** to get a copy of the central workbook and of every project workbook around 2 a.m., in a dated folder. Choose how many to keep (14 by default): the oldest go to the Drive trash, recoverable for 30 days; an incomplete backup never pushes out the good ones. The backup runs with the account of the admin who turned it on (an application admin is an editor of every workbook); if it fails, Google e-mails them. **Back up now** makes one right away, for instance before a big change.\n  - **Folder**: by default "MyAssistant_Sauvegardes", created next to the central workbook. Pasting the link of a folder outside the workbooks\' shared drive is safer: a backup stored in the same place disappears with it. The folder can be moved in Drive, the application finds it again. It holds every project\'s data: share it with admins only.\n  - **Restore a project**: pick the backup, then the project. Its tasks, tags, activity, versions, fields and settings go back to what they were, in the same workbook: links already sent, sharing and members do not change. Everything done in this project since then is replaced; the current state is first copied into the backup folder. Google Tasks linked to cards created after the backup may come back in "To sort". The central workbook is restored by hand, from its copy in the dated folder.\n\n### First installation\n\nOn the very first launch, the person who deployed the application chooses the **central workbook** (list of users and project registry): create a new one, or reuse an existing Google Sheet, for example in the shared Drive. They become the application administrator. Others get access once added as users; nothing is shared before.\n\n## Tips and troubleshooting\n\n- **I see no project**: ask an administrator to register you as a member of a project.\n- **A change does not show**: wait for the "Saving\u2026" badge to finish, then reload the page.\n- **After an application update**, if the screen looks old: wait one or two minutes, then reload with **Ctrl+F5**. The build number (commit and date) shows at the bottom of your avatar menu and next to the admin page title: compare it with the latest commit of the main branch to know whether the right version is deployed.\n- **What changed**: the "What\'s new" entry in your avatar menu lists recent changes, day by day. A blue dot on the avatar signals new ones since your last visit; the lines concerned are highlighted.\n- **The Gantt or the graph does not show**: these views load a library from the Internet; an ad blocker or the network may prevent it.\n- **The data lives in Google Sheets**: each project has its workbook (tabs Tasks, Members, Tags, Activity, Versions, Fields). Avoid editing it by hand while the application is working.\n- Display preferences (view, sort, subtasks, zoom, colour, levels) are specific to each browser.\n';

  var help_default2 = "/* Guide d'utilisation (help.md) : panneau dans l'appli et page ?page=aide. */\n.help-button { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border-radius: 50%; font-size: 16px; font-weight: 700; text-decoration: none; }\n.modal.modal-help { max-width: 1060px; width: 96vw; height: 90vh; display: flex; flex-direction: column; }\n.modal-help .modal-header h2 { font-size: 18px; margin: 0; }\n.help-head-actions { display: flex; align-items: center; gap: 14px; }\n.help-head-actions a { color: #0c66e4; font-size: 13px; text-decoration: none; }\n.help-head-actions a:hover { text-decoration: underline; }\n.help-layout { flex: 1; min-height: 0; display: flex; gap: 24px; }\n.help-toc { flex: 0 0 210px; overflow-y: auto; border-right: 1px solid #dcdfe4; padding-right: 12px; display: flex; flex-direction: column; gap: 2px; }\n/* Une langue par bloc (main.ts, helpParts) : le bloc ne compte pas dans la mise en page. */\n.help-toc > [data-help-lang], .help-doc > [data-help-lang] { display: contents; }\n.help-toc > [data-help-lang][hidden], .help-doc > [data-help-lang][hidden] { display: none; }\n.help-toc a { display: block; padding: 5px 8px; border-radius: 6px; color: #44546f; font-size: 13px; text-decoration: none; }\n.help-toc a:hover { background: #f1f2f4; color: #172b4d; }\n.help-toc a.active { background: #e9f2ff; color: #0c66e4; font-weight: 600; }\n.help-doc { flex: 1; min-width: 0; overflow-y: auto; padding-right: 8px; color: #172b4d; font-size: 14px; line-height: 1.55; }\n.help-doc h1 { font-size: 22px; margin: 0 0 10px; }\n.help-doc h2 { font-size: 18px; margin: 28px 0 8px; padding-top: 12px; border-top: 1px solid #dcdfe4; }\n.help-doc h3 { font-size: 15px; margin: 18px 0 6px; }\n.help-doc h4 { font-size: 14px; margin: 14px 0 4px; }\n.help-doc p { margin: 0 0 10px; }\n.help-doc ul, .help-doc ol { margin: 0 0 10px; padding-left: 22px; }\n.help-doc li { margin: 3px 0; }\n.help-doc li > ul, .help-doc li > ol { margin: 3px 0 0; }\n.help-doc code { background: #f1f2f4; border-radius: 4px; padding: 1px 5px; font-size: 12.5px; }\n.help-doc a { color: #0c66e4; }\n.help-doc table { border-collapse: collapse; width: 100%; margin: 4px 0 14px; font-size: 13px; }\n.help-doc th, .help-doc td { border: 1px solid #dcdfe4; padding: 6px 10px; text-align: left; vertical-align: top; }\n.help-doc th { background: #f7f8f9; font-weight: 600; }\n.help-doc td:first-child { white-space: nowrap; font-weight: 500; }\n.help-tip { background: #e9f2ff; border-left: 3px solid #0c66e4; border-radius: 4px; padding: 8px 12px; margin: 0 0 12px; }\n@media (max-width: 760px) {\n  .help-toc { display: none; }\n  .help-doc td:first-child { white-space: normal; }\n}\n\n/* Page autonome (?page=aide), ouverte dans un onglet. */\n.help-page { height: 100vh; display: flex; flex-direction: column; }\n.help-page header { display: flex; align-items: center; justify-content: space-between; }\n.help-page .help-layout { flex: 1; min-height: 0; max-width: 1100px; width: calc(100% - 32px); margin: 16px auto; padding: 20px; box-sizing: border-box; background: #fff; border-radius: 12px; }\n/* Nouveaut\xE9s (ui/releases.md) : une colonne, lignes arriv\xE9es depuis la derni\xE8re visite marqu\xE9es. */\n.modal.modal-releases { max-width: 760px; }\n.modal-releases .help-doc h2:first-of-type { border-top: none; margin-top: 12px; }\n.help-doc li.release-new { background: #e9f2ff; border-radius: 4px; padding: 2px 6px; margin-left: -6px; }\n.releases-dot { display: none; width: 8px; height: 8px; border-radius: 50%; background: #0c66e4; }\n.user-menu-releases.has-news .releases-dot { display: inline-block; }\n.user-anchor.has-news::after { content: ''; position: absolute; top: -1px; right: -1px; width: 10px; height: 10px; border-radius: 50%; background: #0c66e4; box-shadow: 0 0 0 2px #fff; pointer-events: none; }\n";

  var help_default3 = `<!DOCTYPE html>
<html>
<head>
<base target="_top">
<style>/*__CSS__*/</style>
<style>/*__HELP_CSS__*/</style>
</head>
<body class="help-page">
<header>
  <div class="logo-area">
    <h1><svg class="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M8 7v7"></path><path d="M12 7v4"></path><path d="M16 7v9"></path></svg><span>MyAssistant</span></h1>
  </div>
</header>
<div class="help-layout">
  <nav class="help-toc" id="helpToc">/*__HELP_TOC__*/</nav>
  <article class="help-doc" id="helpDoc">/*__HELP__*/</article>
</div>
<script>
  // Langue de l'appli (m\xEAme r\xE9glage que client.js), sinon celle du navigateur.
  var lang = 'fr';
  try { lang = localStorage.getItem('myassistant_lang') || ''; } catch (e) { lang = ''; }
  if (lang !== 'fr' && lang !== 'en') lang = navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en';
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-help-lang]').forEach(function (el) { el.hidden = el.getAttribute('data-help-lang') !== lang; });
  document.title = lang === 'fr' ? 'MyAssistant-Projects \xB7 Aide' : 'MyAssistant-Projects \xB7 Help';
  // Ancres du guide : d\xE9filement dans la page (la base target=_top quitterait l'appli).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-help-anchor]');
    if (!a) return;
    var target = document.querySelector('.help-doc > [data-help-lang]:not([hidden]) [id="' + a.getAttribute('data-help-anchor') + '"]');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
<\/script>
</body>
</html>
`;

  var releases_default = "Ce qui a chang\xE9 dans l'application, du plus r\xE9cent au plus ancien, avec entre parenth\xE8ses le num\xE9ro de chaque modification. Les lignes surlign\xE9es sont arriv\xE9es depuis ta derni\xE8re visite.\n\n## 3 novembre 2026\n\n- **Onglets de vues** : Kanban, Gantt, Graphe et Tableau de bord passent dans une barre d'onglets sous l'en-t\xEAte, qui tient de nouveau sur une ligne. L'affichage des sous-t\xE2ches et le tri du Kanban sont \xE0 droite de ces onglets. (#285)\n- **Tableau de bord** : une nouvelle vue, \xE0 c\xF4t\xE9 du Kanban, du Gantt et du graphe, r\xE9sume l'avancement du projet pour pr\xE9parer un rapport. Elle affiche les t\xE2ches ouvertes, termin\xE9es, en retard et bloqu\xE9es, puis une barre d'avancement par groupe. **Regrouper par** choisit les groupes (tag, t\xE2che parente, responsable, priorit\xE9 ou champ personnalis\xE9). La vue suit la recherche. (#284)\n- **Rattacher une t\xE2che existante comme sous-t\xE2che** : dans la fiche d'une carte, le champ des sous-t\xE2ches propose aussi les t\xE2ches existantes du projet ; en choisir une la range sous cette carte, avec ses sous-t\xE2ches. Entr\xE9e cr\xE9e toujours une nouvelle sous-t\xE2che. (#283)\n\n## 2 novembre 2026\n\n- **D\xE9pendances sur toute carte** : l'action **Ajouter des d\xE9pendances** appara\xEEt aussi sur une carte hors planning (par exemple une sous-t\xE2che cr\xE9\xE9e depuis le Kanban) ; elle met la carte au planning, puisque les d\xE9pendances ne valent qu'au Gantt. (#282)\n- **Description du projet pour Gemini** : dans l'Administration, un administrateur du projet \xE9crit sa **Description** (objectif, p\xE9rim\xE8tre, jalons, acteurs, acronymes). Elle s'affiche en t\xEAte d'un nouvel onglet **README**, le premier du classeur, qui explique aussi chaque onglet et chaque colonne, les champs personnalis\xE9s et les tags du projet. Donne le classeur \xE0 Gemini avec @ : il lit cet onglet pour comprendre le projet. (#278)\n- **Mail d'invitation plus clair** : la premi\xE8re fois, il guide le nouveau membre en trois \xE9tapes num\xE9rot\xE9es (ouvrir et mettre en favori, accepter l'\xE9cran Google, recharger si la page reste blanche), puis ses premiers pas selon son r\xF4le ; il peut r\xE9pondre au mail en cas de souci. Quelqu'un qui utilise d\xE9j\xE0 l'appli re\xE7oit une version courte. (#277)\n- **Acc\xE8s au classeur central r\xE9par\xE9** : ajouter quelqu'un \xE0 un projet lui partage aussi le classeur central s'il ne l'avait pas, et un bouton **R\xE9parer les acc\xE8s** (Administration \u203A Utilisateurs) remet tous les partages qui manquent, pour ceux qui voyaient \xAB Tu n'as pas acc\xE8s au classeur central \xBB. (#276)\n\n## 1 novembre 2026\n\n- **Administration plus rapide** : la liste des utilisateurs se charge en m\xEAme temps que la page au lieu d'attendre, et vient du cache de deux minutes au lieu de relire le classeur central. (#275)\n\n## 30 octobre 2026\n\n- **Sauvegarde automatique** : dans l'Administration, page **Sauvegardes**, un administrateur de l'application active une copie chaque nuit du classeur central et de tous les classeurs projet, garde les N derni\xE8res, peut en faire une tout de suite et choisir le dossier. **Restaurer** remet un projet tel qu'il \xE9tait dans une sauvegarde, sans changer ses liens ni ses membres ; l'\xE9tat d'avant est gard\xE9 en copie. (#274)\n- **Glissements** : quand le Gantt est compar\xE9 \xE0 une version fig\xE9e, l'onglet **Glissements** de la section Comparer liste les t\xE2ches qui finissent plus tard, la plus en retard par elle-m\xEAme en t\xEAte. Il s\xE9pare le retard propre du retard subi (pouss\xE9e par une pr\xE9c\xE9dente, nomm\xE9e), et ajoute depuis l'Activit\xE9 les reports d'\xE9ch\xE9ance, les jours \xAB Bloqu\xE9 \xBB ou \xAB En attente \xBB et le dernier commentaire. (#273)\n- **Partager le Gantt** : le bouton **\u{1F517} Partager** de la barre d'outils du Gantt copie un lien qui rouvre le projet sur ce Gantt, avec ta recherche, ta recherche avanc\xE9e, le zoom, les niveaux, la couleur, le chemin critique et la grille. Une case donne la version \xE0 int\xE9grer dans un Google Site. Le destinataire doit d\xE9j\xE0 avoir acc\xE8s au projet. (#272)\n- **Fiche plus claire** : les propri\xE9t\xE9s de la carte tiennent sur deux colonnes, chacune avec une ic\xF4ne. \xAB Au planning \xBB, \xAB Jalon \xBB et \xAB \u{1F512} \xBB sont des pastilles. Les sections vides (champs, sous-t\xE2ches, d\xE9pendances, r\xE9currence, liens) restent repli\xE9es : une action **Ajouter\u2026** sous la description les ouvre. La carte parente se change avec **D\xE9placer\u2026**, en haut de la fiche. (#270)\n- **Graphe regroup\xE9 par t\xE2che parente** : le r\xE9glage **Regrouper** de la vue Graphe (disposition Rangs) range les t\xE2ches de chaque lot dans un cadre \xE0 son nom, teint\xE9 de sa couleur ; \xAB Niveaux 1 et 2 \xBB embo\xEEte les sous-lots dans leur lot. Les colonnes suivent toujours l'ordre des d\xE9pendances, et un clic sur le nom d'un cadre ouvre la fiche de la t\xE2che parente. (#269)\n- **Dates en un clic** : la fiche n'a plus qu'une ligne **Dates, D\xE9but \u2192 \xC9ch\xE9ance**, qui ouvre un calendrier : clic sur le d\xE9but puis sur l'\xE9ch\xE9ance, ou un raccourci (Demain, Semaine prochaine, Fin du mois\u2026). Les jours non travaill\xE9s sont gris\xE9s et la dur\xE9e s'affiche en jours travaill\xE9s. Le panneau de droite s\xE9pare aussi les **Commentaires** de l'**Activit\xE9** automatique, avec un onglet **Tout**. (#268)\n- **Recherche avanc\xE9e** : le s\xE9lecteur ET/OU n'est plus rogn\xE9. (#267)\n- **Aide dans le menu de l'avatar** : le bouton \xAB ? \xBB quitte la barre d'outils ; le guide s'ouvre depuis l'entr\xE9e **Aide** du menu de ton avatar, ou avec la touche **?** du clavier. Le menu affiche ton nom et une petite ic\xF4ne devant chaque entr\xE9e. (#266)\n- **Renommer un projet** : un administrateur de l'application change le nom et la couleur d'un projet dans l'Administration, section \xAB Nom et couleur \xBB. Le code du projet, lui, ne change pas. (#265)\n- **Nouveaut\xE9s en anglais** : cette page s'affiche dans la langue choisie dans le menu de ton avatar, en fran\xE7ais ou en anglais. (#264)\n- **Nouvelle carte plus simple** : on part d'un mod\xE8le seulement par le menu **\u22EF** ; le bandeau \xAB Mod\xE8le \xBB n'appara\xEEt qu'une fois un mod\xE8le choisi, avec \xAB Sans mod\xE8le \xBB pour l'enlever. (#262)\n- **Menu \u22EF sur une nouvelle carte** : il propose \xAB Partir d'un mod\xE8le\u2026 \xBB et \xAB Mod\xE8les du projet\u2026 \xBB. (#261)\n\n## 29 octobre 2026\n\n- **Mod\xE8les dans le menu \u22EF de la carte** : le bouton \xAB Mod\xE8les \xBB quitte la barre d'outils. Le menu **\u22EF** d'une carte permet de l'enregistrer comme nouveau mod\xE8le ou de remplacer un mod\xE8le existant, d'appliquer les sous-t\xE2ches d'un mod\xE8le sous elle, et d'ouvrir la liste des mod\xE8les, avec une recherche ; \xAB Modifier \xBB y ouvre le mod\xE8le. \xAB Choisir un mod\xE8le\u2026 \xBB remplace la liste d\xE9roulante des nouvelles cartes. (#260)\n- **Modifier les mod\xE8les de t\xE2ches** : le bouton \xAB Mod\xE8les \xBB de la barre d'outils ouvre le Kanban et le Gantt sur les mod\xE8les du projet. On y ajoute des sous-t\xE2ches sur plusieurs niveaux, on r\xE8gle les dates et les liens, comme dans le projet ; \xAB + Nouveau mod\xE8le \xBB cr\xE9e un mod\xE8le vide \xE0 compl\xE9ter. (#259)\n- **Aide en anglais** : le guide d'utilisation (bouton \xAB ? \xBB) s'affiche dans la langue choisie dans le menu de ton avatar, en fran\xE7ais ou en anglais. (#258)\n- **Panneau Versions et historique** : le bouton \xAB Versions \xBB ouvre un panneau \xE0 c\xF4t\xE9 du Gantt, avec le graphe des versions. Un clic ouvre une version, \xAB Comparer \xBB (ou le clic droit) compare une Base en bleu \xE0 une Cible en rouge, avec la liste des diff\xE9rences, et \xAB Voir les changements \xBB r\xE9sume chaque version. (#256)\n- **Consulter et comparer les versions du planning** : \xAB Afficher \xBB ouvre une version fig\xE9e dans le Gantt, en lecture seule, et le bas de la fen\xEAtre Versions compare deux versions quelconques (ou une version et le planning actuel). Les liens entre t\xE2ches sont d\xE9sormais fig\xE9s eux aussi. (#255)\n\n## 28 octobre 2026\n\n- **Premi\xE8re ouverture plus simple** : l'e-mail d'invitation pr\xE9vient que Google demandera des autorisations et explique pourquoi ; juste apr\xE8s les avoir accept\xE9es, l'appli r\xE9essaie seule au lieu d'obliger \xE0 recharger la page. (#254)\n- **Aide : partager le Gantt par un lien** : tous les param\xE8tres du lien (projet, vue, niveaux, zoom, carte, int\xE9gration), l'int\xE9gration dans un Google Site avec un bouton plein \xE9cran, et qui peut voir le planning. (#253)\n- **Autoriser l'envoi d'e-mails** : si ton compte n'a pas encore autoris\xE9 l'appli \xE0 envoyer des e-mails (invitation, carte confi\xE9e), un bandeau te propose de le faire en un clic au lieu d'une erreur de Google. (#252)\n- **Nouveaut\xE9s** : cette page, ouverte depuis le menu de ton avatar. Un point bleu signale ce qui est arriv\xE9 depuis ta derni\xE8re visite. (#251)\n- **E-mails mis en forme** : l'invitation et le message \xAB carte confi\xE9e \xBB ont une pr\xE9sentation soign\xE9e (couleur du projet, \xE9ch\xE9ance, bouton vers l'application) ; l'invitation nomme qui t'invite. (#250)\n- **Carte confi\xE9e \xE0 quelqu'un** : quand tu d\xE9signes un nouveau responsable depuis l'annuaire, il re\xE7oit un e-mail (qui lui confie quelle carte, dans quel projet, pour quand) avec un lien qui ouvre directement la carte. (#249)\n- **Num\xE9ro de build** affich\xE9 en bas du menu de ton avatar et \xE0 c\xF4t\xE9 du titre de l'administration, pour v\xE9rifier que la bonne version est d\xE9ploy\xE9e. (#248)\n- **Partage sans e-mail de Google** : ajouter un membre ne d\xE9clenche plus le message de partage de Google ; l'administrateur peut \xE0 la place envoyer une invitation avec le lien direct vers l'application. (#247)\n- **Projet ouvert en lecture \xE0 tout le domaine** : un administrateur peut rendre un projet consultable par tous, par exemple pour un Gantt int\xE9gr\xE9 dans un Google Site. (#246)\n- **Gantt int\xE9gr\xE9** : `&niveaux=` et `&zoom=` dans le lien fixent les niveaux d\xE9pli\xE9s et le zoom \xE0 l'ouverture. (#245)\n- **Int\xE9gration dans Google Sites** : `?vue=gantt&embed=1` affiche le Gantt seul, en lecture, avec un lien vers l'application compl\xE8te. (#244)\n- **Synchro Google Tasks plus l\xE9g\xE8re** : automatique toutes les 30 minutes, en semaine de 7 h \xE0 20 h ; deux projets ne s'attendent plus l'un l'autre pendant un enregistrement. (#243)\n- **Correctif** : le tableau restait bloqu\xE9 sur \xAB Chargement\u2026 \xBB apr\xE8s la version pr\xE9c\xE9dente. (#241)\n\n## 27 octobre 2026\n\n- **Champs affich\xE9s par carte** : un \xD7 retire un champ personnalis\xE9 d'une carte, \xAB Afficher un champ\u2026 \xBB le remet ; un mod\xE8le garde sa liste et la transmet aux cartes cr\xE9\xE9es depuis lui. (#240)\n- **Mod\xE8le dans le formulaire de nouvelle carte** : la liste \xAB Mod\xE8le \xBB pr\xE9remplit la carte, et \xAB Enregistrer seulement comme mod\xE8le \xBB cr\xE9e un mod\xE8le sans carte. (#239)\n- **Six niveaux** de sous-t\xE2ches au lieu de quatre. (#238)\n- **Graphe** : \xAB Tracer un lien \xBB relie deux t\xE2ches \xE0 la souris ; un clic sur une fl\xE8che ouvre la carte qui porte le lien. (#237)\n- **Champs personnalis\xE9s dans la carte** : section repliable, compteur de champs remplis, \xAB Masquer les vides \xBB. (#236)\n- **D\xE9pendances dans la carte** : une section avec les pr\xE9d\xE9cesseurs et les successeurs, chacun modifiable (\u270E) ou supprimable (\u{1F5D1}). (#233, #235)\n- **Liens h\xE9rit\xE9s d'une t\xE2che parente** affich\xE9s dans la carte, avec un lien vers la carte parente pour les retirer. (#234)\n- **Graphe** : au survol, un lien indique la t\xE2che parente dont il vient. (#232)\n- **Google Tasks** masqu\xE9 pour qui ne modifie aucun projet (bouton, synchro automatique et \xAB \xC0 trier \xBB). (#231)\n- **Aide** : guide d'utilisation derri\xE8re le bouton \xAB ? \xBB. (#230)\n\n## 26 octobre 2026\n\n- **Vue Graphe** des d\xE9pendances, \xE0 c\xF4t\xE9 du Kanban et du Gantt : chemin critique en rouge, disposition en rangs ou libre, filtres appliqu\xE9s comme dans le Gantt. (#226, #227, #229)\n- **Mod\xE8les de t\xE2ches** : enregistrer une carte et ses sous-t\xE2ches comme mod\xE8le, puis en cr\xE9er des copies avec les dates d\xE9cal\xE9es. (#225)\n- **Champs personnalis\xE9s** par projet (texte, nombre, date, liste, case \xE0 cocher), d\xE9finis dans l'administration et utilisables dans la recherche avanc\xE9e. (#223)\n- **Gantt** : bouton pour masquer les colonnes de gauche. (#222)\n- **Correctif** : Ctrl + molette zoome le Gantt tout de suite. (#221)\n- **\xAB \xC0 trier \xBB** d\xE9file et affiche les titres en entier. (#220)\n- **\xAB \xC0 trier \xBB** : \xAB Rattacher\u2026 \xBB lie une t\xE2che Google \xE0 une t\xE2che existante du projet ; \xAB Ignorer \xBB sur une t\xE2che import\xE9e la renvoie dans \xAB \xC0 trier \xBB. (#219)\n";

  var releases_en_default = `What changed in the app, newest first, with each change's number in parentheses. Highlighted lines arrived since your last visit.

## 3 November 2026

- **View tabs**: Kanban, Gantt, Graph and Dashboard move to a tab bar below the header, which fits on one line again. The Kanban's subtask display and sort sit to the right of these tabs. (#285)
- **Dashboard**: a new view, next to the Kanban, the Gantt and the graph, sums up the project's progress to prepare a report. It shows the open, done, late and blocked tasks, then one progress bar per group. **Group by** picks the groups (tag, parent task, owner, priority or custom field). The view follows the search. (#284)
- **Attach an existing task as a subtask**: in a card, the subtask field also offers the project's existing tasks; picking one moves it under this card, with its subtasks. Enter still creates a new subtask. (#283)

## 2 November 2026

- **Dependencies on any card**: the **Add dependencies** action also shows on a card not on the schedule (a subtask created from the Kanban, say); it puts the card on the schedule, since dependencies only apply in the Gantt. (#282)
- **Project description for Gemini**: in Administration, a project admin writes its **Description** (goal, scope, milestones, stakeholders, acronyms). It opens a new **README** tab, the first of the workbook, which also explains each tab and column, and the project's custom fields and tags. Give the workbook to Gemini with @: it reads this tab to understand the project. (#278)
- **Clearer invitation e-mail**: the first time, it walks the new member through three numbered steps (open and bookmark, accept Google's screen, reload if the page stays blank), then their first steps for their role; they can reply to the e-mail if something goes wrong. Someone who already uses the app gets a short version. (#277)
- **Central workbook access fixed**: adding someone to a project also shares the central workbook with them if they lacked it, and a **Repair access** button (Administration \u203A Users) puts back every missing share, for people who saw "no access to the central workbook". (#276)

## 1 November 2026

- **Faster Administration**: the user list loads together with the page instead of waiting, and comes from the two-minute cache instead of re-reading the central workbook. (#275)

## 30 October 2026

- **Automatic backup**: in Administration, **Backups** page, an application admin turns on a nightly copy of the central workbook and every project workbook, keeps the last N, can make one right away and pick the folder. **Restore** puts a project back as it was in a backup, without changing its links or members; the previous state is kept as a copy. (#274)
- **Slips**: when the Gantt is compared to a frozen version, the **Slips** tab of the Compare section lists the tasks finishing later, the ones late on their own first. It separates own delay from knock-on delay (pushed by a predecessor, named), and adds from the Activity the due-date postponements, the days "Blocked" or "Waiting" and the last comment. (#273)
- **Share the Gantt**: the **\u{1F517} Share** button in the Gantt toolbar copies a link that reopens the project on this Gantt, with your search, advanced search, zoom, levels, colour, critical path and grid. A checkbox gives the version to embed in a Google Site. The recipient must already have access to the project. (#272)
- **Clearer card**: the card's properties fit in two columns, each with an icon. "In the plan", "Milestone" and "\u{1F512}" are chips. Empty sections (fields, subtasks, dependencies, recurrence, links) stay folded: an **Add\u2026** action under the description opens them. The parent card is changed with **Move\u2026**, at the top of the card. (#270)
- **Graph grouped by parent task**: the **Group** setting of the Graph view (Ranks layout) puts each lot's tasks in a frame with its name, tinted with its colour; "Levels 1 and 2" nests the sub-lots inside their lot. Columns still follow dependency order, and clicking a frame's name opens the parent task's card. (#269)
- **Dates in one click**: the card now has a single **Dates, Start \u2192 Due date** row that opens a calendar: click the start then the due date, or use a shortcut (Tomorrow, Next week, End of month\u2026). Non-working days are greyed out and the duration shows in working days. The right-hand panel also separates **Comments** from the automatic **Activity**, with an **All** tab. (#268)
- **Advanced search**: the AND/OR selector is no longer cut off. (#267)
- **Help in the avatar menu**: the \xAB ? \xBB button leaves the toolbar; the guide opens from the **Help** entry of your avatar menu, or with the **?** key. The menu shows your name and a small icon before each entry. (#266)
- **Rename a project**: an application administrator changes a project's name and colour in Administration, "Name and colour" section. The project code stays the same. (#265)
- **What's new in English**: this page shows in the language chosen in your avatar menu, French or English. (#264)
- **Simpler new card**: you start from a template only through the **\u22EF** menu; the "Template" banner only appears once a template is chosen, with "No template" to remove it. (#262)
- **\u22EF menu on a new card**: it offers "Start from a template\u2026" and "Project templates\u2026". (#261)

## 29 October 2026

- **Templates in the card's \u22EF menu**: the "Templates" button leaves the toolbar. A card's **\u22EF** menu saves it as a new template or replaces an existing one, applies a template's subtasks under it, and opens the template list, with a search; "Edit" opens the template there. "Choose a template\u2026" replaces the drop-down list on new cards. (#260)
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
- **Embedded Gantt**: \`&niveaux=\` and \`&zoom=\` in the link set the expanded levels and the zoom on opening. (#245)
- **Embedding in Google Sites**: \`?vue=gantt&embed=1\` shows the Gantt alone, read-only, with a link to the full app. (#244)
- **Lighter Google Tasks sync**: automatic every 30 minutes, on weekdays from 7 am to 8 pm; two projects no longer wait for each other while saving. (#243)
- **Fix**: the board stayed stuck on "Loading\u2026" after the previous version. (#241)

## 27 October 2026

- **Fields shown per card**: a \xD7 removes a custom field from a card, "Show a field\u2026" puts it back; a template keeps its list and passes it on to the cards created from it. (#240)
- **Template in the new card form**: the "Template" list prefills the card, and "Save only as a template" creates a template without a card. (#239)
- **Six levels** of subtasks instead of four. (#238)
- **Graph**: "Draw a link" connects two tasks with the mouse; clicking an arrow opens the card that holds the link. (#237)
- **Custom fields in the card**: a collapsible section, a count of filled fields, "Hide empty ones". (#236)
- **Dependencies in the card**: one section with predecessors and successors, each editable (\u270E) or removable (\u{1F5D1}). (#233, #235)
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
- **"To sort"**: "Attach\u2026" links a Google task to an existing project task; "Ignore" on an imported task sends it back to "To sort". (#219)
`;

  function escapeHtml(s3) {
    return s3.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slugify(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function inline(text) {
    const codes = [];
    let s3 = text.replace(/`([^`]+)`/g, (_m, code) => {
      codes.push("<code>" + escapeHtml(code) + "</code>");
      return "\0" + (codes.length - 1) + "\0";
    });
    s3 = escapeHtml(s3);
    s3 = s3.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => {
      if (url.charAt(0) === "#") return '<a href="' + url + '" data-help-anchor="' + url.slice(1) + '">' + label + "</a>";
      if (!/^https?:\/\//i.test(url)) return label;
      return '<a href="' + url + '" target="_blank" rel="noopener">' + label + "</a>";
    });
    s3 = s3.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s3 = s3.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>");
    return s3.replace(/\u0000(\d+)\u0000/g, (_m, i) => codes[Number(i)]);
  }
  function tableCells(line) {
    return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  }
  var LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
  function renderMarkdown(source) {
    const lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    const sections = [];
    const used = {};
    let para = [];
    const flushPara = () => {
      if (para.length) out.push("<p>" + inline(para.join(" ")) + "</p>");
      para = [];
    };
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        flushPara();
        i++;
        continue;
      }
      const heading2 = /^(#{1,4})\s+(.*)$/.exec(trimmed);
      if (heading2) {
        flushPara();
        const level = heading2[1].length;
        const title = heading2[2].trim();
        let id = slugify(title) || "section";
        used[id] = (used[id] || 0) + 1;
        if (used[id] > 1) id += "-" + used[id];
        if (level === 2) sections.push({ id, title });
        out.push("<h" + level + ' id="' + id + '">' + inline(title) + "</h" + level + ">");
        i++;
        continue;
      }
      if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
        flushPara();
        out.push("<hr>");
        i++;
        continue;
      }
      if (trimmed.charAt(0) === ">") {
        flushPara();
        const quote = [];
        while (i < lines.length && lines[i].trim().charAt(0) === ">") {
          quote.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        out.push('<div class="help-tip">' + inline(quote.join(" ")) + "</div>");
        continue;
      }
      if (trimmed.charAt(0) === "|" && i + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[i + 1].trim())) {
        flushPara();
        const head = tableCells(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().charAt(0) === "|") {
          rows.push(tableCells(lines[i]));
          i++;
        }
        out.push("<table><thead><tr>" + head.map((c) => "<th>" + inline(c) + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + head.map((_h, k) => "<td>" + inline(r[k] || "") + "</td>").join("") + "</tr>").join("") + "</tbody></table>");
        continue;
      }
      if (LIST_ITEM.test(line)) {
        flushPara();
        out.push(renderList(lines, i, (next) => {
          i = next;
        }));
        continue;
      }
      para.push(trimmed);
      i++;
    }
    flushPara();
    return { html: out.join("\n"), sections };
  }
  function renderList(lines, start, done) {
    const first = LIST_ITEM.exec(lines[start]);
    const indent = first[1].length;
    const tag = /\d/.test(first[2]) ? "ol" : "ul";
    const items = [];
    let i = start;
    while (i < lines.length) {
      const m = LIST_ITEM.exec(lines[i]);
      if (!m) {
        const text = lines[i].trim();
        if (!text || !items.length) break;
        items[items.length - 1] += " " + inline(text);
        i++;
        continue;
      }
      if (m[1].length < indent) break;
      if (m[1].length > indent) {
        if (!items.length) break;
        let next = i;
        items[items.length - 1] += renderList(lines, i, (n) => {
          next = n;
        });
        i = next;
        continue;
      }
      if ((/\d/.test(m[2]) ? "ol" : "ul") !== tag) break;
      items.push(inline(m[3]));
      i++;
    }
    done(i);
    return "<" + tag + ">" + items.map((x) => "<li>" + x + "</li>").join("") + "</" + tag + ">";
  }

  function releaseNumbers(line) {
    const tail = /\(((?:#\d+(?:,\s*)?)+)\)\s*$/.exec(line);
    return tail ? (tail[1].match(/\d+/g) || []).map(Number) : [];
  }
  function latestRelease(source) {
    return String(source || "").split("\n").reduce((max, line) => Math.max(max, ...releaseNumbers(line)), 0);
  }

  var cached = null;
  function readProperty_(props2, bareKey) {
    const value = props2.getProperty(bareKey);
    return value !== null ? value : props2.getProperty(`DEV_${bareKey}`);
  }
  function getConfig(forceRefresh = false) {
    if (cached && !forceRefresh) return cached;
    const props2 = PropertiesService.getScriptProperties();
    cached = { dataSpreadsheetId: readProperty_(props2, "DATA_SPREADSHEET_ID") || "" };
    return cached;
  }
  function invalidateConfigCache() {
    cached = null;
  }
  function setConfigValue(bareKey, value) {
    PropertiesService.getScriptProperties().setProperty(bareKey, value);
    invalidateConfigCache();
  }

  var AppError = class extends Error {
    constructor(message) {
      super(message);
      this.name = this.constructor.name;
    }
  };
  var SchemaError = class extends AppError {
  };

  function schemaColumns(schema) {
    return Object.values(schema).filter((f) => !f.optional).map((f) => f.column);
  }
  function serializeValue(value, type) {
    if (value === void 0 || value === null) return "";
    switch (type) {
      case "stringArray":
        return Array.isArray(value) ? value.join(", ") : String(value);
      case "json":
        return JSON.stringify(value);
      case "boolean":
        return !!value;
      case "number":
        return Number(value);
      case "date":
      case "string":
      default:
        return String(value);
    }
  }
  function deserializeValue(raw, type) {
    switch (type) {
      case "stringArray":
        return String(raw != null ? raw : "").split(",").map((s3) => s3.trim()).filter(Boolean);
      case "json":
        try {
          return raw ? JSON.parse(String(raw)) : null;
        } catch {
          return null;
        }
      case "boolean":
        return raw === true || String(raw).trim().toLowerCase() === "true";
      case "number":
        return raw === "" || raw === null || raw === void 0 ? null : Number(raw);
      case "date":
      case "string":
      default:
        return raw === null || raw === void 0 ? "" : String(raw);
    }
  }
  var SheetRepository = class {
    constructor(spreadsheetId, sheetName, schema, idGenerator) {
      this.spreadsheetId = spreadsheetId;
      this.sheetName = sheetName;
      this.schema = schema;
      this.idGenerator = idGenerator;
      this.columnMapCache = null;
      /** Une instance vit le temps d'un appel : l'onglet n'est ouvert qu'une fois (chaque openById coûte un aller-retour). */
      this.sheetCache = null;
    }
    getSheet() {
      if (this.sheetCache) return this.sheetCache;
      if (!this.spreadsheetId) throw new SchemaError(`No workbook configured for sheet "${this.sheetName}" \u2014 check this module's Settings.`);
      const ss = SpreadsheetApp.openById(this.spreadsheetId);
      const sheet = ss.getSheetByName(this.sheetName);
      if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in workbook "${ss.getName()}" (${this.spreadsheetId}).`);
      this.sheetCache = sheet;
      return sheet;
    }
    getColumnMap(sheet) {
      if (this.columnMapCache) return this.columnMapCache;
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0) throw new SchemaError(`Sheet "${this.sheetName}" has no header row.`);
      const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => String(h || "").trim());
      const lowerHeaders = headers.map((h) => h.toLowerCase());
      const claimed = /* @__PURE__ */ new Set();
      const created = [];
      const map = {};
      Object.keys(this.schema).forEach((field) => {
        const fieldSchema = this.schema[field];
        let index = headers.indexOf(fieldSchema.column);
        if (index === -1 && fieldSchema.aliases) {
          index = lowerHeaders.findIndex((h, i) => !claimed.has(i) && fieldSchema.aliases.some((a) => a.toLowerCase() === h));
        }
        if (index === -1 && fieldSchema.autoCreate) {
          index = lastCol + created.length;
          created.push(fieldSchema.column);
        }
        if (index === -1 && fieldSchema.optional) return;
        if (index === -1) {
          throw new SchemaError(
            `Column "${fieldSchema.column}" (field "${field}") not found in sheet "${this.sheetName}". Headers: ${headers.join(", ")}`
          );
        }
        claimed.add(index);
        map[field] = { column: fieldSchema.column, index, type: fieldSchema.type };
      });
      if (created.length) sheet.getRange(1, lastCol + 1, 1, created.length).setValues([created]);
      this.columnMapCache = map;
      return map;
    }
    rowToEntity(row, map) {
      const entity = {};
      for (const field in map) {
        entity[field] = deserializeValue(row[map[field].index], map[field].type);
      }
      return entity;
    }
    entityToRow(entity, map, columnCount, existingRow) {
      const row = existingRow ? existingRow.slice() : new Array(columnCount).fill("");
      for (const field in map) {
        if (Object.prototype.hasOwnProperty.call(entity, field)) {
          row[map[field].index] = serializeValue(entity[field], map[field].type);
        }
      }
      return row;
    }
    /** Un seul getValues(). Exclut par défaut les entités à `status: 'deleted'` (voir softDelete). */
    findAll(includeDeleted = false) {
      var _a, _b;
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) return [];
      const idIndex = (_b = (_a = map["id"]) == null ? void 0 : _a.index) != null ? _b : 0;
      const values = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
      const entities = values.filter((row) => row[idIndex] !== "" && row[idIndex] !== null).map((row) => this.rowToEntity(row, map));
      if (includeDeleted) return entities;
      return entities.filter((e) => e.status !== "deleted");
    }
    /**
     * Attribue un id (et createdAt/updatedAt/status s'ils sont vides) aux lignes
     * saisies à la main dans la feuille, qui comportent des données mais pas
     * d'id — `findAll` les ignore sinon, silencieusement. Une seule écriture ;
     * retourne le nombre de lignes complétées.
     */
    backfillMissingIds() {
      return this.readBackfilled().filled;
    }
    /** `findAll` après `backfillMissingIds`, en une seule lecture. */
    findAllBackfilled(includeDeleted = false) {
      const { values, map } = this.readBackfilled();
      if (!map) return [];
      const idIndex = map["id"].index;
      const entities = values.filter((row) => row[idIndex] !== "" && row[idIndex] !== null).map((row) => this.rowToEntity(row, map));
      return includeDeleted ? entities : entities.filter((e) => e.status !== "deleted");
    }
    readBackfilled() {
      if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) return { values: [], map, filled: 0 };
      const columnCount = sheet.getLastColumn();
      const idIndex = map["id"].index;
      const values = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      let filled = 0;
      values.forEach((row) => {
        var _a;
        const hasId = row[idIndex] !== "" && row[idIndex] !== null;
        const hasContent = row.some((cell) => String(cell != null ? cell : "").trim() !== "");
        if (hasId || !hasContent) return;
        const patch = { id: this.idGenerator() };
        ["createdAt", "updatedAt"].forEach((f) => {
          var _a2;
          if (map[f] && String((_a2 = row[map[f].index]) != null ? _a2 : "") === "") patch[f] = now;
        });
        if (map["status"] && String((_a = row[map["status"].index]) != null ? _a : "") === "") patch["status"] = "active";
        Object.keys(patch).forEach((f) => {
          row[map[f].index] = serializeValue(patch[f], map[f].type);
        });
        filled++;
      });
      if (filled > 0) sheet.getRange(2, 1, values.length, columnCount).setValues(values);
      return { values, map, filled };
    }
    findById(id) {
      return this.findAll(true).find((e) => e.id === id) || null;
    }
    findBy(predicate) {
      return this.findAll().filter(predicate);
    }
    insert(entity) {
      return this.insertMany([entity])[0];
    }
    /**
     * Insertion à identifiant déjà connu (ex: `LNK-{hash}` dérivé du contenu,
     * voir core/links) — n'appelle jamais l'idGenerator. Toujours mappé par
     * en-tête comme le reste de la classe, jamais par ordre de colonnes.
     */
    insertWithId(entity) {
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntity = { ...entity, createdAt: now, updatedAt: now, status: "active" };
      const row = this.entityToRow(fullEntity, map, columnCount);
      sheet.getRange(sheet.getLastRow() + 1, 1, 1, columnCount).setValues([row]);
      return fullEntity;
    }
    /** Une seule écriture (bloc de lignes en fin de feuille) même pour plusieurs entités. */
    insertMany(entities) {
      if (entities.length === 0) return [];
      if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntities = entities.map(
        (e) => ({
          ...e,
          id: this.idGenerator(),
          createdAt: now,
          updatedAt: now,
          status: "active"
        })
      );
      const rows = fullEntities.map((e) => this.entityToRow(e, map, columnCount));
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rows.length, columnCount).setValues(rows);
      return fullEntities;
    }
    /**
     * Insertion en lot à identifiants déjà connus (ex: `CHK` alloués par
     * `Ids.nextBatch` avant l'appel, `CRV` dérivés d'un hash) — n'appelle
     * jamais l'idGenerator, une seule écriture pour tout le lot comme
     * `insertMany`. Pendant `insertWithId` (une ligne à la fois) pour un lot :
     * évite N allers-retours Sheets quand une seule source produit plusieurs
     * nouvelles entités d'un coup (ex: un chunk par onglet d'un classeur).
     */
    insertManyWithId(entities) {
      if (entities.length === 0) return [];
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const fullEntities = entities.map(
        (e) => ({ ...e, createdAt: now, updatedAt: now, status: "active" })
      );
      const rows = fullEntities.map((e) => this.entityToRow(e, map, columnCount));
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rows.length, columnCount).setValues(rows);
      return fullEntities;
    }
    update(id, patch) {
      const [updated] = this.updateMany([{ id, ...patch }]);
      if (!updated) throw new SchemaError(`Entity "${id}" not found after update in sheet "${this.sheetName}".`);
      return updated;
    }
    /** Calcule la plage minimale englobante des lignes touchées, une seule lecture + une seule écriture. */
    updateMany(patches) {
      var _a;
      if (patches.length === 0) return [];
      const sheet = this.getSheet();
      const map = this.getColumnMap(sheet);
      const columnCount = sheet.getLastColumn();
      const lastRow = sheet.getLastRow();
      if (lastRow < 2) throw new SchemaError(`Sheet "${this.sheetName}" has no data rows to update.`);
      const idIndex = (_a = map["id"]) == null ? void 0 : _a.index;
      if (idIndex === void 0) throw new SchemaError(`Schema for "${this.sheetName}" has no "id" field mapped.`);
      const allValues = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
      const localIndexById = {};
      allValues.forEach((row, i) => {
        localIndexById[String(row[idIndex])] = i;
      });
      const now = (/* @__PURE__ */ new Date()).toISOString();
      let minRow = Infinity;
      let maxRow = -Infinity;
      patches.forEach((patch) => {
        const localIndex = localIndexById[patch.id];
        if (localIndex === void 0) throw new SchemaError(`Entity "${patch.id}" not found in sheet "${this.sheetName}".`);
        const patchWithTimestamp = { ...patch, updatedAt: now };
        allValues[localIndex] = this.entityToRow(patchWithTimestamp, map, columnCount, allValues[localIndex]);
        minRow = Math.min(minRow, localIndex);
        maxRow = Math.max(maxRow, localIndex);
      });
      const slice = allValues.slice(minRow, maxRow + 1);
      sheet.getRange(2 + minRow, 1, slice.length, columnCount).setValues(slice);
      return patches.map((patch) => this.rowToEntity(allValues[localIndexById[patch.id]], map));
    }
    /** Suppression logique uniquement — jamais de suppression physique (règle d'or #13). */
    softDelete(id) {
      this.updateMany([{ id, status: "deleted" }]);
    }
    /** À appeler si le schéma de colonnes a pu changer sous nos pieds (réordonnancement manuel de la feuille). */
    invalidateColumnMap() {
      this.columnMapCache = null;
    }
  };

  var Logger_ = class _Logger_ {
    static info(module, message, detail = "") {
      _Logger_.write("INFO", module, message, detail);
    }
    static warn(module, message, detail = "") {
      _Logger_.write("WARN", module, message, detail);
    }
    static error(module, message, detail = "") {
      _Logger_.write("ERROR", module, message, detail);
    }
    static write(level, module, message, detail) {
      Logger.log(`[${level}] ${module}: ${message}${detail ? " \u2014 " + detail : ""}`);
    }
  };

  var GLOBAL_ROLES = ["admin", "member"];
  var PROJECT_ROLES = ["admin", "editor", "viewer"];
  var blank = (v) => String(v === void 0 || v === null ? "" : v).trim() === "";
  var isEmptyRow = (row) => row.every(blank);
  function normalizeEmail(value) {
    const email = String(value || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Adresse email invalide.");
    return email;
  }
  function oneOf(value, allowed, what) {
    const v = String(value || "").trim().toLowerCase();
    if (allowed.indexOf(v) === -1) throw new Error(`${what} inconnu : \xAB ${String(value || "")} \xBB.`);
    return v;
  }
  function isActive(value) {
    if (typeof value === "boolean") return value;
    if (blank(value)) return true;
    return !/^(false|faux|non|no|0|inactif|inactive)$/i.test(String(value).trim());
  }
  function normalizeCode(value) {
    const code = String(value || "").trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)) {
      throw new Error("Code projet invalide : lettres, chiffres, - ou _, 32 caract\xE8res au plus.");
    }
    return code;
  }
  function parseUsers(rows) {
    const seen = {};
    return rows.filter((r) => !isEmptyRow(r)).map((row, i) => {
      let email;
      try {
        email = normalizeEmail(row[0]);
      } catch {
        throw new Error(`Users, ligne ${i + 2} : adresse invalide.`);
      }
      if (seen[email]) throw new Error(`Users : \xAB ${email} \xBB appara\xEEt deux fois.`);
      seen[email] = true;
      return {
        email,
        name: String(row[1] || "").trim(),
        role: oneOf(row[2] || "member", GLOBAL_ROLES, "R\xF4le"),
        active: isActive(row[3]),
        updatedAt: String(row[4] || ""),
        updatedBy: String(row[5] || "").trim().toLowerCase()
      };
    });
  }
  function parseMembers(rows) {
    const seen = {};
    return rows.filter((r) => !isEmptyRow(r)).map((row, i) => {
      let email;
      try {
        email = normalizeEmail(row[0]);
      } catch {
        throw new Error(`Members, ligne ${i + 2} : adresse invalide.`);
      }
      if (seen[email]) throw new Error(`Members : \xAB ${email} \xBB appara\xEEt deux fois.`);
      seen[email] = true;
      return {
        email,
        role: oneOf(row[1], PROJECT_ROLES, "R\xF4le projet"),
        updatedAt: String(row[2] || ""),
        updatedBy: String(row[3] || "").trim().toLowerCase()
      };
    });
  }
  function parseRegistry(rows) {
    const seen = {};
    return rows.filter((r) => !isEmptyRow(r)).map((row, i) => {
      let code;
      try {
        code = normalizeCode(row[0]);
      } catch {
        throw new Error(`ProjectRegistry, ligne ${i + 2} : code invalide.`);
      }
      if (seen[code]) throw new Error(`ProjectRegistry : le code \xAB ${code} \xBB appara\xEEt deux fois.`);
      seen[code] = true;
      const workbookId = String(row[4] || "").trim();
      if (!workbookId) throw new Error(`ProjectRegistry, ligne ${i + 2} : classeur du projet manquant.`);
      return {
        code,
        name: String(row[1] || "").trim() || code,
        color: String(row[2] || "").trim(),
        status: String(row[3] || "").trim().toLowerCase() === "archived" ? "archived" : "active",
        workbookId,
        gmailLabelId: String(row[5] || "").trim(),
        createdAt: String(row[6] || ""),
        createdBy: String(row[7] || "").trim().toLowerCase()
      };
    });
  }
  var userRow = (u) => [u.email, u.name, u.role, u.active, u.updatedAt, u.updatedBy];
  var memberRow = (m) => [m.email, m.role, m.updatedAt, m.updatedBy];
  var registryRow = (r) => [r.code, r.name, r.color, r.status, r.workbookId, r.gmailLabelId, r.createdAt, r.createdBy];
  function globalRoleOf(email, users) {
    const e = String(email || "").trim().toLowerCase();
    const user = users.find((u) => u.email === e);
    return user && user.active ? user.role : "none";
  }
  function projectRoleOf(email, users, members, domainRead = false) {
    const e = String(email || "").trim().toLowerCase();
    const global = globalRoleOf(e, users);
    if (global === "admin") return "admin";
    const reader = domainRead && e ? "viewer" : "none";
    if (global === "none") return users.some((u) => u.email === e) ? "none" : reader;
    const m = members.find((x) => x.email === e);
    return m ? m.role : reader;
  }
  var canEdit = (role) => role === "admin" || role === "editor";
  var canManage = (role) => role === "admin";
  var driveRoleFor = (role) => role === "viewer" ? "viewer" : "editor";
  function bootstrapUsers(users, email, now) {
    if (users.length) return users;
    const e = normalizeEmail(email);
    return [{ email: e, name: "", role: "admin", active: true, updatedAt: now, updatedBy: e }];
  }
  function upsertUser(users, input, now, by) {
    const email = normalizeEmail(input.email);
    const value = {
      email,
      name: String(input.name || "").trim(),
      role: oneOf(input.role, GLOBAL_ROLES, "R\xF4le"),
      active: input.active === void 0 ? true : isActive(input.active),
      updatedAt: now,
      updatedBy: String(by || "").trim().toLowerCase()
    };
    const next = users.map((u) => ({ ...u }));
    const i = next.findIndex((u) => u.email === email);
    if (i >= 0) next[i] = { ...value, name: value.name || next[i].name };
    else next.push(value);
    if (!next.some((u) => u.role === "admin" && u.active)) throw new Error("L'application doit garder au moins un administrateur actif.");
    return next;
  }
  function upsertMember(members, users, input, now, by) {
    const email = normalizeEmail(input.email);
    if (globalRoleOf(email, users) === "none") {
      throw new Error(`\xAB ${email} \xBB n'est pas un utilisateur actif : un administrateur de l'application doit d'abord l'ajouter.`);
    }
    const value = { email, role: oneOf(input.role, PROJECT_ROLES, "R\xF4le projet"), updatedAt: now, updatedBy: String(by || "").trim().toLowerCase() };
    const next = members.map((m) => ({ ...m }));
    const i = next.findIndex((m) => m.email === email);
    if (i >= 0) next[i] = value;
    else next.push(value);
    assertHasAdmin(next);
    return next;
  }
  function removeMember(members, emailValue) {
    const email = normalizeEmail(emailValue);
    if (!members.some((m) => m.email === email)) throw new Error(`\xAB ${email} \xBB n'est pas membre de ce projet.`);
    const next = members.filter((m) => m.email !== email);
    assertHasAdmin(next);
    return next;
  }
  function assertHasAdmin(members) {
    if (!members.some((m) => m.role === "admin")) throw new Error("Le projet doit garder au moins un administrateur.");
  }
  function sharingChanges(before, after) {
    const changes = [];
    for (const m of after) {
      const prev = before.find((b) => b.email === m.email);
      if (!prev || driveRoleFor(prev.role) !== driveRoleFor(m.role)) changes.push({ email: m.email, to: driveRoleFor(m.role) });
    }
    for (const b of before) {
      if (!after.some((m) => m.email === b.email)) changes.push({ email: b.email, to: null });
    }
    return changes;
  }

  var SEPARATOR = " | ";
  function isUrl(value) {
    return /^https?:\/\/\S+$/i.test(value);
  }
  function parseLinks(cell) {
    return String(cell != null ? cell : "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      if (isUrl(line)) return { title: "", url: line };
      const at = line.lastIndexOf(SEPARATOR.trim());
      if (at > 0) {
        const url = line.slice(at + 1).trim();
        if (isUrl(url)) return { title: line.slice(0, at).trim(), url };
      }
      return { title: line, url: "" };
    });
  }
  function formatLinks(links) {
    const seen = {};
    return (links || []).map((l) => ({ title: String(l.title || "").replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim(), url: String(l.url || "").trim() })).filter((l) => {
      if (l.url && !isUrl(l.url)) {
        l.title = l.title || l.url;
        l.url = "";
      }
      if (!l.title && !l.url) return false;
      if (!l.url) return true;
      if (seen[l.url]) return false;
      seen[l.url] = true;
      return true;
    }).map((l) => !l.url ? l.title : l.title ? l.title + SEPARATOR + l.url : l.url).join("\n");
  }

  var CHOICE_VALUES = {
    frequency: ["One-off", "Daily", "Weekly", "Monthly"],
    type: ["Email", "Meeting", "Presentation", "Files update"],
    priority: ["P0", "P1", "P2", "P3"]
  };
  var DEFAULT_PRIORITY = "P2";
  var SYNONYMS = {
    frequency: {
      "One-off": ["one off", "once", "ponctuelle", "ponctuel", "unique"],
      Daily: ["quotidienne", "quotidien", "journaliere", "journalier"],
      Weekly: ["hebdo", "hebdomadaire"],
      Monthly: ["mensuelle", "mensuel"]
    },
    type: {
      Email: ["e-mail", "mail", "courriel"],
      Meeting: ["reunion", "point"],
      Presentation: ["pres", "slides"],
      "Files update": ["file update", "files", "mise a jour fichiers", "mise a jour des fichiers"]
    },
    priority: {
      P0: ["critical", "critique", "urgent", "urgente", "bloquant", "blocker"],
      P1: ["high", "haute", "elevee", "eleve", "important"],
      P2: ["medium", "moyenne", "moyen", "normal", "normale"],
      P3: ["low", "basse", "bas", "faible"]
    }
  };
  var NOT_A_TYPE = ["google tasks"];
  var DROPPED_FREQUENCIES = ["recurring", "recurrente", "recurrent"];
  var fold = (value) => value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function normalizeOne(field, value) {
    const text = value.trim();
    if (!text) return "";
    const key = fold(text);
    for (const canonical of CHOICE_VALUES[field]) {
      if (fold(canonical) === key || SYNONYMS[field][canonical].includes(key)) return canonical;
    }
    return text;
  }
  function normalizeChoice(field, value) {
    const text = String(value || "");
    if (field === "frequency" && DROPPED_FREQUENCIES.includes(fold(text))) return "";
    if (field !== "type") return normalizeOne(field, text);
    const seen = /* @__PURE__ */ new Set();
    return text.split(",").map((v) => normalizeOne(field, v)).filter((v) => {
      const key = v.toLowerCase();
      if (!v || seen.has(key) || NOT_A_TYPE.includes(key)) return false;
      seen.add(key);
      return true;
    }).join(", ");
  }

  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  var pad = (n) => String(n).padStart(2, "0");
  function isoDate(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return "";
    return `${year}-${pad(month)}-${pad(day)}`;
  }
  function normalizeDueDate(value) {
    const text = String(value != null ? value : "").trim();
    if (!text) return "";
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
    if (m) return isoDate(+m[1], +m[2], +m[3]) || text;
    m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(text);
    if (m) return isoDate(+m[3], +m[2], +m[1]) || text;
    m = /^[A-Za-z]{3} ([A-Za-z]{3}) (\d{1,2}) (\d{4})/.exec(text);
    if (m) {
      const month = MONTHS.indexOf(m[1].toLowerCase()) + 1;
      if (month) return isoDate(+m[3], month, +m[2]) || text;
    }
    return text;
  }

  function cleanOwners(people) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    (people || []).forEach((p) => {
      const name = String(p && p.name || "").trim();
      const email = String(p && p.email || "").trim();
      const key = (email || name).toLowerCase();
      if (!name && !email) return;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ name: name || email, email });
    });
    return out;
  }
  function ownersFromText(text) {
    return String(text || "").split(/[,;]/).map((v) => v.trim()).filter(Boolean).map((name) => ({ name, email: "" }));
  }
  function addedOwners(before, after, self) {
    const key = (e) => String(e || "").trim().toLowerCase();
    const had = new Set(before.map((p) => key(p.email)).filter(Boolean));
    const seen = /* @__PURE__ */ new Set();
    return after.filter((p) => {
      const e = key(p.email);
      if (!e || e === key(self) || had.has(e) || seen.has(e)) return false;
      seen.add(e);
      return true;
    });
  }
  function ownerText(people) {
    return people.map((p) => p.name).join(", ");
  }

  var TOKEN = /^(.+?)(?::(FS|SS|FF|SF)([+-]\d+)?)?$/;
  function parseDep(token) {
    const text = String(token != null ? token : "").trim();
    const m = TOKEN.exec(text);
    if (!m || !m[1].trim()) return null;
    return { id: m[1].trim(), type: m[2] || "FS", lag: m[3] ? parseInt(m[3], 10) : 0 };
  }
  function formatDep(d) {
    const lag = Math.round(Number(d.lag) || 0);
    if (d.type === "FS" && !lag) return d.id;
    return d.id + ":" + d.type + (lag ? (lag > 0 ? "+" : "") + lag : "");
  }
  function parseDeps(tokens, selfId = "") {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    (tokens || []).forEach((t) => {
      const d = parseDep(t);
      if (!d || d.id === selfId || seen.has(d.id)) return;
      seen.add(d.id);
      out.push(d);
    });
    return out;
  }
  function normalizeDeps(tokens, selfId = "") {
    return parseDeps(tokens, selfId).map(formatDep);
  }
  function depIds(tokens) {
    return parseDeps(tokens).map((d) => d.id);
  }
  function isRelative(tasks, a, b) {
    const parent = new Map(tasks.map((t) => [t.id, String(t.parentId || "")]));
    const isAncestor = (anc, of) => {
      let cur = parent.get(of) || "";
      for (let i = 0; cur && i < 20; i++, cur = parent.get(cur) || "") if (cur === anc) return true;
      return false;
    };
    return isAncestor(a, b) || isAncestor(b, a);
  }

  var PATTERNS = ["Daily", "Weekly", "Monthly"];
  var MAX_OCCURRENCES = 100;
  var PUSH_HORIZON_DAYS = 7;
  var DAY_MS = 864e5;
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  function parse(iso) {
    return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
  }
  function format(d) {
    return d.toISOString().slice(0, 10);
  }
  function addDaysIso(iso, days2) {
    return format(new Date(parse(iso).getTime() + days2 * DAY_MS));
  }
  function weekday(iso) {
    return (parse(iso).getUTCDay() + 6) % 7 + 1;
  }
  function isSeriesRule(r) {
    return !!r && typeof r === "object" && PATTERNS.indexOf(r.pattern) >= 0;
  }
  function isOccurrenceMark(r) {
    return !!r && typeof r === "object" && !!String(r.series || "").trim();
  }
  var int = (v) => {
    const n = Math.round(Number(v));
    return isFinite(n) ? n : 0;
  };
  function normalizeRule(input, cal) {
    const value = input || {};
    const pattern = PATTERNS.find((p) => p === value.pattern);
    if (!pattern) throw new Error("Choisis un rythme : quotidien, hebdomadaire ou mensuel.");
    const start = String(value.start || "").trim();
    if (!ISO.test(start)) throw new Error("Donne une date de d\xE9but \xE0 la r\xE9currence.");
    const every = Math.max(1, int(value.every) || 1);
    const days2 = pattern === "Weekly" ? (value.days || []).map(int).filter((d, i, all) => d >= 1 && d <= 7 && all.indexOf(d) === i).sort() : [];
    if (pattern === "Weekly" && !days2.length) days2.push(weekday(start));
    const until = String(value.until || "").trim();
    const count = int(value.count);
    const rule = { pattern, every, days: days2, start, count: 0, until: "", duration: Math.max(1, int(value.duration) || 1) };
    if (ISO.test(until) && !(count > 0)) {
      if (until < start) throw new Error("La fin de la r\xE9currence pr\xE9c\xE8de son d\xE9but.");
      rule.until = until;
    } else {
      if (!(count >= 1)) throw new Error("Indique quand la r\xE9currence s'arr\xEAte : un nombre d'occurrences ou une date.");
      if (count > MAX_OCCURRENCES) throw new Error(`${MAX_OCCURRENCES} occurrences au plus par s\xE9rie.`);
      rule.count = count;
    }
    const dates = occurrenceDates(rule, cal);
    if (!dates.length) throw new Error("Ce rythme ne donne aucune occurrence entre le d\xE9but et la fin.");
    if (rule.until && dates.length > MAX_OCCURRENCES) {
      throw new Error(`Cette plage donne plus de ${MAX_OCCURRENCES} occurrences : rapproche la date de fin.`);
    }
    return rule;
  }
  function occurrenceDates(rule, cal) {
    const limit = rule.count > 0 ? Math.min(rule.count, MAX_OCCURRENCES) : MAX_OCCURRENCES + 1;
    const inRange = (iso) => !rule.until || iso <= rule.until;
    const out = [];
    const push = (iso) => {
      const i = cal.startIdx(iso);
      const day = i === null ? iso : cal.fromIdx(i);
      if (out[out.length - 1] !== day) out.push(day);
    };
    if (rule.pattern === "Daily") {
      const first = cal.startIdx(rule.start);
      for (let i = first === null ? 0 : first; out.length < limit; i += rule.every) {
        const iso = cal.fromIdx(i);
        if (!inRange(iso)) break;
        push(iso);
      }
    } else if (rule.pattern === "Weekly") {
      const monday = addDaysIso(rule.start, 1 - weekday(rule.start));
      for (let w = 0; out.length < limit; w += rule.every) {
        const base = addDaysIso(monday, 7 * w);
        if (!inRange(base)) break;
        for (const d of rule.days) {
          const iso = addDaysIso(base, d - 1);
          if (iso < rule.start) continue;
          if (!inRange(iso) || out.length >= limit) break;
          push(iso);
        }
      }
    } else {
      const s3 = parse(rule.start);
      for (let k = 0; out.length < limit; k += rule.every) {
        const month = s3.getUTCMonth() + k;
        const last = new Date(Date.UTC(s3.getUTCFullYear(), month + 1, 0)).getUTCDate();
        const iso = format(new Date(Date.UTC(s3.getUTCFullYear(), month, Math.min(s3.getUTCDate(), last))));
        if (!inRange(iso)) break;
        push(iso);
      }
    }
    return out;
  }
  function occurrenceEnd(start, duration, cal) {
    const s3 = cal.startIdx(start);
    return s3 === null ? start : cal.fromIdx(s3 + Math.max(1, duration) - 1);
  }
  function occurrenceTitle(seriesTitle, n) {
    return `${String(seriesTitle || "").trim()} ${n}`;
  }
  function planSeries(seriesId, title, rule, children, cal) {
    const mine = children.filter((c) => c.mark && c.mark.series === seriesId);
    const started = mine.filter((c) => !c.untouched);
    const free = mine.filter((c) => c.untouched);
    const plan = { create: [], remove: [], refresh: [] };
    const kept = /* @__PURE__ */ new Set();
    occurrenceDates(rule, cal).slice(0, MAX_OCCURRENCES).forEach((start, i) => {
      const n = i + 1;
      const end = occurrenceEnd(start, rule.duration, cal);
      const name = occurrenceTitle(title, n);
      const done = started.find((c) => c.start === start);
      const same = done || free.find((c) => !kept.has(c.id) && c.start === start && c.end === end);
      if (same) {
        kept.add(same.id);
        if (!done) plan.refresh.push({ id: same.id, title: name, n });
        return;
      }
      plan.create.push({ n, title: name, start, end });
    });
    plan.remove = free.filter((c) => !kept.has(c.id)).map((c) => c.id);
    return plan;
  }
  function beyondPushHorizon(due, today2) {
    return ISO.test(due || "") && ISO.test(today2 || "") && due > addDaysIso(today2, PUSH_HORIZON_DAYS);
  }

  var FIELD_TYPES = ["text", "number", "date", "select", "checkbox"];
  var OPTION_SEPARATOR = ", ";
  var truthy = (v) => v === true || /^(true|yes|oui|1|x)$/i.test(String(v === void 0 || v === null ? "" : v).trim());
  function parseOptions(value) {
    const list3 = Array.isArray(value) ? value : String(value === void 0 || value === null ? "" : value).split(/[,\n]/);
    const seen = /* @__PURE__ */ new Set();
    return list3.map((o) => String(o).trim()).filter((o) => {
      if (!o || seen.has(o.toLowerCase())) return false;
      seen.add(o.toLowerCase());
      return true;
    });
  }
  function parseFields(rows) {
    return rows.map((r) => ({ id: String(r[0] || "").trim(), name: String(r[1] || "").trim(), type: String(r[2] || "").trim().toLowerCase(), options: r[3], onCard: r[4] })).filter((r) => r.id && r.name && FIELD_TYPES.indexOf(r.type) >= 0).map((r) => ({ id: r.id, name: r.name, type: r.type, options: r.type === "select" ? parseOptions(r.options) : [], onCard: truthy(r.onCard) }));
  }
  function fieldRow(f) {
    return [f.id, f.name, f.type, f.options.join(OPTION_SEPARATOR), f.onCard];
  }
  function upsertField(fields, input, newId) {
    const name = String(input.name || "").trim();
    if (!name) throw new Error("Donne un nom au champ.");
    const i = input.id ? fields.findIndex((f) => f.id === input.id) : -1;
    if (input.id && i < 0) throw new Error("Champ introuvable.");
    if (fields.some((f, j) => j !== i && f.name.toLowerCase() === name.toLowerCase())) throw new Error(`Le champ \xAB ${name} \xBB existe d\xE9j\xE0.`);
    const current = i >= 0 ? fields[i] : null;
    const type = current ? current.type : String(input.type || "").trim().toLowerCase();
    if (FIELD_TYPES.indexOf(type) < 0) throw new Error("Type de champ inconnu.");
    if (current && input.type !== void 0 && String(input.type).trim().toLowerCase() !== current.type) {
      throw new Error("Le type d'un champ ne change pas une fois cr\xE9\xE9 : cr\xE9e plut\xF4t un autre champ.");
    }
    const options = type === "select" ? parseOptions(input.options !== void 0 ? input.options : current ? current.options : []) : [];
    if (type === "select" && !options.length) throw new Error("Une liste a besoin d'au moins une valeur.");
    const value = {
      id: current ? current.id : newId(),
      name,
      type,
      options,
      onCard: input.onCard !== void 0 ? !!input.onCard : current ? current.onCard : false
    };
    const next = fields.slice();
    if (current) next[i] = value;
    else next.push(value);
    return next;
  }
  function moveField(fields, id, delta) {
    const i = fields.findIndex((f) => f.id === id);
    const j = i + (delta < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= fields.length) return fields;
    const next = fields.slice();
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  }
  function normalizeFieldValue(f, raw) {
    if (f.type === "checkbox") return truthy(raw) ? true : null;
    const text = String(raw === void 0 || raw === null ? "" : raw).trim();
    if (!text) return null;
    if (f.type === "number") {
      const n = Number(text.replace(/\s/g, "").replace(",", "."));
      if (!isFinite(n)) throw new Error(`\xAB ${f.name} \xBB attend un nombre.`);
      return n;
    }
    if (f.type === "date") {
      const d = normalizeDueDate(text);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`\xAB ${f.name} \xBB attend une date.`);
      return d;
    }
    if (f.type === "select") {
      const hit = f.options.find((o) => o.toLowerCase() === text.toLowerCase());
      if (!hit) throw new Error(`\xAB ${text} \xBB n'est pas une valeur de \xAB ${f.name} \xBB.`);
      return hit;
    }
    return text;
  }
  function readValues(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return { ...raw };
  }
  function mergeValues(fields, before, input) {
    const out = readValues(before);
    Object.keys(input || {}).forEach((id) => {
      const f = fields.find((x) => x.id === id);
      if (!f) return;
      if (out[id] !== void 0 && String(out[id]) === String(input[id] === void 0 || input[id] === null ? "" : input[id]).trim()) return;
      const v = normalizeFieldValue(f, input[id]);
      if (v === null) delete out[id];
      else out[id] = v;
    });
    return out;
  }
  function displayValue(v) {
    if (v === void 0 || v === null) return "";
    if (typeof v === "boolean") return v ? "oui" : "";
    return String(v);
  }
  function valueChanges(fields, before, after) {
    return fields.map((f) => ({ field: "cf:" + f.name, before: displayValue(before[f.id]), after: displayValue(after[f.id]) })).filter((c) => c.before !== c.after);
  }

  var TASK_STATES = ["Not started", "In progress", "Waiting", "Blocked", "Done"];
  var DONE = "Done";
  var s = (column) => ({ column, type: "string", autoCreate: true });
  var TASKS_SCHEMA = {
    id: s("id"),
    parentId: s("parentId"),
    title: s("title"),
    description: s("description"),
    state: s("state"),
    priority: s("priority"),
    owner: s("owner"),
    ownerPeople: { column: "ownerPeople", type: "json", autoCreate: true },
    tags: { column: "tags", type: "stringArray", autoCreate: true },
    inPlanning: { column: "inPlanning", type: "boolean", autoCreate: true },
    start: s("start"),
    end: s("end"),
    due: s("due"),
    progress: { column: "progress", type: "number", autoCreate: true },
    order: { column: "order", type: "number", autoCreate: true },
    dependencies: { column: "dependencies", type: "stringArray", autoCreate: true },
    milestone: { column: "milestone", type: "boolean", autoCreate: true },
    locked: s("locked"),
    type: s("type"),
    frequency: s("frequency"),
    recurrence: { column: "recurrence", type: "json", autoCreate: true },
    source: s("source"),
    sourceId: s("sourceId"),
    sourceUrl: s("sourceUrl"),
    tasksAccount: s("tasksAccount"),
    links: s("links"),
    customFields: { column: "customFields", type: "json", autoCreate: true },
    template: { column: "template", type: "boolean", autoCreate: true },
    activeFields: { column: "activeFields", type: "stringArray", autoCreate: true },
    createdBy: s("createdBy"),
    updatedBy: s("updatedBy"),
    createdAt: { column: "createdAt", type: "date", autoCreate: true },
    updatedAt: { column: "updatedAt", type: "date", autoCreate: true },
    status: s("status")
  };
  function isDone(state) {
    return String(state || "").trim().toLowerCase() === "done";
  }
  function normalizeState(value) {
    const v = String(value || "").trim().toLowerCase();
    const hit = TASK_STATES.find((st) => st.toLowerCase() === v);
    return hit || "Not started";
  }
  function ownersOf(e) {
    const people = cleanOwners(e.ownerPeople || []);
    return people.length ? people : ownersFromText(e.owner);
  }
  function isLocked(e) {
    return String(e.locked || "").trim().toLowerCase() === "yes";
  }
  var num = (v, fallback = 0) => v === null || v === void 0 || String(v) === "" || isNaN(Number(v)) ? fallback : Number(v);
  function toPayload(e) {
    return {
      id: e.id,
      parentId: e.parentId || "",
      title: e.title || "",
      description: e.description || "",
      state: normalizeState(e.state),
      priority: e.priority || DEFAULT_PRIORITY,
      owners: ownersOf(e),
      tags: e.tags || [],
      inPlanning: !!e.inPlanning,
      start: normalizeDueDate(e.start),
      end: normalizeDueDate(e.end),
      due: normalizeDueDate(e.due),
      progress: num(e.progress),
      order: num(e.order),
      dependencies: e.dependencies || [],
      milestone: !!e.milestone,
      locked: isLocked(e),
      type: e.type || "",
      frequency: e.frequency || "",
      series: isSeriesRule(e.recurrence) ? e.recurrence : null,
      occurrence: isOccurrenceMark(e.recurrence) ? e.recurrence : null,
      source: e.source || "",
      sourceUrl: e.sourceUrl || "",
      googleTaskLinked: /^GTASK:/.test(e.sourceId || ""),
      tasksAccount: /^GTASK:/.test(e.sourceId || "") ? e.tasksAccount || "" : "",
      links: parseLinks(e.links),
      fields: readValues(e.customFields),
      activeFields: (e.activeFields || []).slice(),
      createdAt: e.createdAt || "",
      createdBy: e.createdBy || "",
      updatedAt: e.updatedAt || "",
      updatedBy: e.updatedBy || ""
    };
  }
  function toNode(p) {
    return {
      id: p.id,
      parentId: p.parentId,
      title: p.title,
      done: isDone(p.state),
      inPlanning: p.inPlanning,
      start: p.start,
      end: p.end,
      progress: p.progress
    };
  }
  function isoOrEmpty(value) {
    const d = normalizeDueDate(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
  }
  function inputToPatch(input) {
    const patch = {};
    const has = (k) => Object.prototype.hasOwnProperty.call(input, k);
    if (has("title")) {
      const title = String(input.title || "").trim();
      if (!title) throw new Error("Le titre est obligatoire.");
      patch.title = title;
    }
    if (has("description")) patch.description = String(input.description || "");
    if (has("state")) patch.state = normalizeState(input.state);
    if (has("priority")) patch.priority = normalizeChoice("priority", String(input.priority || "")) || DEFAULT_PRIORITY;
    if (has("owners")) {
      const people = cleanOwners(input.owners || []);
      patch.ownerPeople = people;
      patch.owner = ownerText(people);
    }
    if (has("tags")) patch.tags = (input.tags || []).map((t) => String(t).trim()).filter(Boolean);
    if (has("start")) patch.start = isoOrEmpty(input.start);
    if (has("end")) patch.end = isoOrEmpty(input.end);
    if (has("due")) patch.due = isoOrEmpty(input.due);
    if (has("progress")) patch.progress = Math.min(100, Math.max(0, Math.round(num(input.progress))));
    if (has("order")) patch.order = num(input.order);
    if (has("dependencies")) patch.dependencies = normalizeDeps(input.dependencies || []);
    if (has("milestone")) patch.milestone = !!input.milestone;
    if (has("locked")) patch.locked = input.locked ? "yes" : "no";
    if (has("type")) patch.type = normalizeChoice("type", String(input.type || ""));
    if (has("links")) patch.links = formatLinks(input.links || []);
    if (has("activeFields")) patch.activeFields = Array.from(new Set((input.activeFields || []).map((f) => String(f).trim()).filter(Boolean)));
    if (patch.start && patch.end && patch.end < patch.start) throw new Error("La fin ne peut pas pr\xE9c\xE9der le d\xE9but.");
    return patch;
  }
  function withPlannedDeadline(patch, planned) {
    return planned && patch.end ? { ...patch, due: patch.end } : patch;
  }
  var TRACKED_FIELDS = ["title", "state", "priority", "owner", "due", "start", "end", "parentId", "inPlanning", "milestone", "locked"];
  var show = (v) => v === void 0 || v === null ? "" : typeof v === "boolean" ? v ? "oui" : "non" : String(v);
  function trackedChanges(before, patch) {
    const value = (f, e) => f === "locked" ? show(isLocked({ locked: e.locked || "", milestone: !!e.milestone })) : show(e[f]);
    const after = Object.assign({}, before, patch);
    return TRACKED_FIELDS.filter((f) => Object.prototype.hasOwnProperty.call(patch, f)).map((f) => ({ field: String(f), before: value(f, before), after: value(f, after) })).filter((c) => c.before !== c.after);
  }

  var s2 = (column) => ({ column, type: "string", autoCreate: true });
  var ACTIVITY_SCHEMA = {
    id: s2("id"),
    taskId: s2("taskId"),
    at: s2("at"),
    by: s2("by"),
    kind: s2("kind"),
    field: s2("field"),
    before: s2("before"),
    after: s2("after"),
    text: s2("text"),
    createdAt: { column: "createdAt", type: "date", autoCreate: true },
    updatedAt: { column: "updatedAt", type: "date", autoCreate: true },
    status: s2("status")
  };
  var DATE_FIELDS = ["start", "end", "due"];
  function toItem(e) {
    const value = (v) => (DATE_FIELDS.indexOf(e.field || "") >= 0 ? normalizeDueDate(v) : v) || "";
    return {
      id: e.id,
      taskId: e.taskId,
      at: String(e.at || e.createdAt || ""),
      by: String(e.by || ""),
      kind: e.kind === "change" ? "change" : "comment",
      field: e.field || "",
      before: value(e.before || ""),
      after: value(e.after || ""),
      text: e.text || "",
      edited: !!e.updatedAt && !!e.createdAt && String(e.updatedAt) !== String(e.createdAt)
    };
  }
  function sortActivity(items) {
    return items.map((it, i) => ({ it, i })).sort((a, b) => a.it.at < b.it.at ? 1 : a.it.at > b.it.at ? -1 : b.i - a.i).map((x) => x.it);
  }

  var MAX_DEPTH = 6;
  function buildTree(tasks) {
    const byId = /* @__PURE__ */ new Map();
    for (const t of tasks) byId.set(t.id, t);
    const parentOf = (t) => {
      if (!t.parentId || !byId.has(t.parentId)) return "";
      const seen = /* @__PURE__ */ new Set([t.id]);
      let cur = t.parentId;
      while (cur) {
        if (seen.has(cur)) return "";
        seen.add(cur);
        const p = byId.get(cur);
        cur = p && p.parentId && byId.has(p.parentId) ? p.parentId : "";
      }
      return t.parentId;
    };
    const parent = /* @__PURE__ */ new Map();
    const children = /* @__PURE__ */ new Map();
    const roots = [];
    for (const t of tasks) {
      const p = parentOf(t);
      parent.set(t.id, p);
      if (!p) roots.push(t);
      else {
        const list3 = children.get(p) || [];
        list3.push(t);
        children.set(p, list3);
      }
    }
    return { byId, parent, children, roots };
  }
  function parentIn(tree, id) {
    const p = tree.parent.get(id);
    return p ? tree.byId.get(p) : void 0;
  }
  function ancestors(tree, id) {
    const out = [];
    let p = parentIn(tree, id);
    while (p) {
      out.push(p);
      p = parentIn(tree, p.id);
    }
    return out;
  }
  function descendants(tree, id) {
    const out = [];
    const walk = (pid) => {
      for (const c of tree.children.get(pid) || []) {
        out.push(c);
        walk(c.id);
      }
    };
    walk(id);
    return out;
  }
  function depthOf(tree, id) {
    return ancestors(tree, id).length + 1;
  }
  function heightOf(tree, id) {
    const kids = tree.children.get(id) || [];
    return 1 + kids.reduce((m, c) => Math.max(m, heightOf(tree, c.id)), 0);
  }
  function canMove(tree, id, newParentId) {
    if (!tree.byId.has(id)) return { ok: false, reason: "unknown" };
    if (!newParentId) return heightOf(tree, id) <= MAX_DEPTH ? { ok: true } : { ok: false, reason: "depth" };
    if (!tree.byId.has(newParentId)) return { ok: false, reason: "unknown" };
    if (newParentId === id) return { ok: false, reason: "self" };
    if (descendants(tree, id).some((d) => d.id === newParentId)) return { ok: false, reason: "descendant" };
    return depthOf(tree, newParentId) + heightOf(tree, id) <= MAX_DEPTH ? { ok: true } : { ok: false, reason: "depth" };
  }
  function defaultInPlanning(origin, parent) {
    if (parent) return parent.inPlanning;
    return origin === "gantt";
  }
  function planningChanges(tree, id, value) {
    const t = tree.byId.get(id);
    if (!t) return [];
    const related = value ? ancestors(tree, id) : descendants(tree, id);
    return [t, ...related].filter((n) => n.inPlanning !== value).map((n) => ({ id: n.id, inPlanning: value }));
  }
  function days(from, to) {
    const a = Date.parse(from + "T00:00:00Z");
    const b = Date.parse(to + "T00:00:00Z");
    return isNaN(a) || isNaN(b) ? 0 : Math.max(1, Math.round((b - a) / 864e5) + 1);
  }
  function rollup(tree, id, today2) {
    const t = tree.byId.get(id);
    if (!t) return { start: "", end: "", progress: 0, openOutside: 0, lateOutside: 0 };
    let openOutside = 0;
    let lateOutside = 0;
    for (const d of descendants(tree, id)) {
      if (d.inPlanning || d.done) continue;
      openOutside++;
      if (d.end && d.end < today2) lateOutside++;
    }
    const planned = (tree.children.get(id) || []).filter((c) => c.inPlanning);
    if (!planned.length) {
      return { start: t.start, end: t.end, progress: t.done ? 100 : clamp(t.progress), openOutside, lateOutside };
    }
    let start = "";
    let end = "";
    let weight = 0;
    let weighted = 0;
    for (const c of planned) {
      const r = rollup(tree, c.id, today2);
      if (r.start && (!start || r.start < start)) start = r.start;
      if (r.end && (!end || r.end > end)) end = r.end;
      const w = r.start && r.end ? days(r.start, r.end) : 1;
      weight += w;
      weighted += w * r.progress;
    }
    return { start, end, progress: weight ? Math.round(weighted / weight) : 0, openOutside, lateOutside };
  }
  function clamp(n) {
    return Math.min(100, Math.max(0, Math.round(Number(n) || 0)));
  }

  var VERSIONS_HEADERS = [
    "versionId",
    "versionName",
    "parentId",
    "frozenAt",
    "frozenBy",
    "note",
    "taskId",
    "taskTitle",
    "taskParent",
    "start",
    "end",
    "progress",
    "milestone",
    // Ajoutées au modèle v9 : vides dans les versions figées avant.
    "dependencies",
    "order"
  ];
  function nextVersionId(existing) {
    const max = existing.reduce((acc, id) => {
      const m = /^V(\d+)$/.exec(id || "");
      return m ? Math.max(acc, +m[1]) : acc;
    }, 0);
    return "V" + (max + 1);
  }
  function plannedSnapshot(tasks, tree, today2) {
    return tasks.filter((t) => t.inPlanning).map((t) => {
      const r = rollup(tree, t.id, today2);
      const hasPlannedKids = (tree.children.get(t.id) || []).some((c) => c.inPlanning);
      const milestone = !hasPlannedKids && t.milestone;
      let start = r.start;
      let end = r.end;
      if (start && !end) end = start;
      if (end && !start) start = end;
      if (milestone && end) start = end;
      return {
        id: t.id,
        title: t.title,
        parentId: t.parentId,
        start,
        end,
        progress: r.progress,
        milestone,
        dependencies: (t.dependencies || []).slice(),
        order: t.order
      };
    });
  }
  function buildVersionRows(version, tasks) {
    return tasks.map((t) => [
      version.id,
      version.name,
      version.parentId,
      version.frozenAt,
      version.frozenBy,
      version.note,
      t.id,
      t.title,
      t.parentId || "",
      t.start || "",
      t.end || "",
      String(t.progress || 0),
      t.milestone ? "yes" : "",
      (t.dependencies || []).join(", "),
      t.order === null || t.order === void 0 ? "" : String(t.order)
    ]);
  }
  function parseVersions(rows) {
    const versions = [];
    const tasksByVersion = {};
    const byId = {};
    const col = (name) => VERSIONS_HEADERS.indexOf(name);
    const cell = (row, name) => {
      var _a;
      return String((_a = row[col(name)]) != null ? _a : "").trim();
    };
    rows.forEach((row) => {
      const id = cell(row, "versionId");
      if (!id) return;
      if (!byId[id]) {
        byId[id] = {
          id,
          name: cell(row, "versionName") || id,
          parentId: cell(row, "parentId"),
          frozenAt: cell(row, "frozenAt"),
          frozenBy: cell(row, "frozenBy"),
          note: cell(row, "note"),
          taskCount: 0
        };
        versions.push(byId[id]);
        tasksByVersion[id] = [];
      }
      const taskId = cell(row, "taskId");
      if (!taskId) return;
      byId[id].taskCount++;
      tasksByVersion[id].push({
        id: taskId,
        title: cell(row, "taskTitle"),
        parentId: cell(row, "taskParent"),
        start: cell(row, "start").slice(0, 10),
        end: cell(row, "end").slice(0, 10),
        progress: Number(cell(row, "progress")) || 0,
        milestone: cell(row, "milestone") === "yes",
        dependencies: cell(row, "dependencies").split(",").map((d) => d.trim()).filter(Boolean),
        order: cell(row, "order") === "" || isNaN(Number(cell(row, "order"))) ? null : Number(cell(row, "order"))
      });
    });
    return { versions, tasksByVersion };
  }

  var USERS_SHEET = "Users";
  var USERS_HEADERS = ["Email", "Name", "Role", "Active", "Updated At", "Updated By"];
  var REGISTRY_SHEET = "ProjectRegistry";
  var REGISTRY_HEADERS = ["Code", "Name", "Color", "Status", "Workbook ID", "Gmail Label ID", "Created At", "Created By"];
  var MEMBERS_SHEET = "Members";
  var MEMBERS_HEADERS = ["Email", "Role", "Updated At", "Updated By"];
  var TASKS_SHEET = "Tasks";
  var TASKS_HEADERS = schemaColumns(TASKS_SCHEMA);
  var TAGS_SHEET = "Tags";
  var TAGS_HEADERS = ["ID", "Name", "Color", "Gmail Label ID"];
  var ACTIVITY_SHEET = "Activity";
  var ACTIVITY_HEADERS = schemaColumns(ACTIVITY_SCHEMA);
  var VERSIONS_SHEET = "Versions";
  var SETTINGS_SHEET = "Settings";
  var SETTINGS_HEADERS = ["Key", "Value"];
  var FIELDS_SHEET = "Fields";
  var FIELDS_HEADERS = ["ID", "Name", "Type", "Options", "On Card"];
  var PROJECT_SHEETS = [
    [TASKS_SHEET, TASKS_HEADERS],
    [MEMBERS_SHEET, MEMBERS_HEADERS],
    [TAGS_SHEET, TAGS_HEADERS],
    [ACTIVITY_SHEET, ACTIVITY_HEADERS],
    [VERSIONS_SHEET, VERSIONS_HEADERS],
    [SETTINGS_SHEET, SETTINGS_HEADERS],
    [FIELDS_SHEET, FIELDS_HEADERS]
  ];
  var PROJECT_WORKBOOK_PREFIX = "MyAssistant_Project_";
  var CENTRAL_WORKBOOK_NAME = "MyAssistant_Projects_Central";

  var WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
  var DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];
  function parseWorkingDays(value) {
    const raw = Array.isArray(value) ? value : String(value === void 0 || value === null ? "" : value).split(/[,;\s]+/);
    const days2 = WEEKDAYS.filter((d) => raw.some((v) => String(v).trim() !== "" && Number(v) === d));
    return days2.length ? days2 : DEFAULT_WORKING_DAYS.slice();
  }
  var formatWorkingDays = (days2) => parseWorkingDays(days2).join(",");
  var DAY_MS2 = 864e5;
  function dayNum(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS2 : null;
  }
  function workCalendar(workingDays) {
    const days2 = workingDays ? parseWorkingDays(workingDays) : WEEKDAYS.slice();
    const works = WEEKDAYS.map((d) => days2.indexOf(d) >= 0);
    const perWeek = days2.length;
    const prefix = [0];
    works.forEach((w, r) => prefix.push(prefix[r] + (w ? 1 : 0)));
    const before = (n) => {
      const m = n + 3;
      const weeks = Math.floor(m / 7);
      return weeks * perWeek + prefix[m - weeks * 7];
    };
    return {
      startIdx(iso) {
        const n = dayNum(iso);
        return n === null ? null : before(n);
      },
      endIdx(iso) {
        const n = dayNum(iso);
        return n === null ? null : before(n + 1) - 1;
      },
      fromIdx(i) {
        const weeks = Math.floor(i / perWeek);
        const rem = i - weeks * perWeek;
        let r = 0;
        while (!(works[r] && prefix[r] === rem)) r++;
        return new Date((weeks * 7 + r - 3) * DAY_MS2).toISOString().slice(0, 10);
      }
    };
  }
  var ALL_DAYS = workCalendar();

  function readRows(ss, name, headers) {
    const sheet = ss.getSheetByName(name);
    if (!sheet || sheet.getLastRow() < 2) return [];
    const actual = readHeaders(ss, name) || [];
    const idx = headers.map((h) => actual.indexOf(h));
    const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, actual.length).getValues();
    return values.map((r) => idx.map((i) => i >= 0 ? r[i] : ""));
  }
  function ensureSheet(ss, name, headers) {
    const existing = ss.getSheetByName(name);
    const sheet = existing || ss.insertSheet(name);
    const width = sheet.getLastColumn();
    const have = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map((h) => String(h || "").trim()) : [];
    const missing = headers.filter((h) => have.indexOf(h) === -1);
    if (missing.length) sheet.getRange(1, have.length + 1, 1, missing.length).setValues([missing]).setFontWeight("bold");
    if (!existing) sheet.setFrozenRows(1);
    return sheet;
  }
  function readHeaders(ss, name) {
    const sheet = ss.getSheetByName(name);
    if (!sheet) return null;
    const width = sheet.getLastColumn();
    return width ? sheet.getRange(1, 1, 1, width).getValues()[0].map((h) => String(h || "").trim()) : [];
  }
  function writeRows(ss, name, headers, rows) {
    const sheet = ensureSheet(ss, name, headers);
    const actual = readHeaders(ss, name) || [];
    const last = sheet.getLastRow();
    headers.forEach((h, k) => {
      const col = actual.indexOf(h) + 1;
      if (last > 1) sheet.getRange(2, col, last - 1, 1).clearContent();
      if (rows.length) sheet.getRange(2, col, rows.length, 1).setValues(rows.map((r) => [r[k]]));
    });
  }
  var CENTRAL_LOCK = "central";
  var LEASE_SECONDS = 360;
  var WAIT_MS = 3e4;
  var held = /* @__PURE__ */ new Set();
  var leaseKey = (key) => "projects:lock:" + key;
  function tryLease(key, token) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5e3)) return false;
    try {
      const cache = CacheService.getScriptCache();
      const current = cache.get(leaseKey(key));
      if (current && Number(current.split("|")[1]) > Date.now()) return false;
      cache.put(leaseKey(key), token + "|" + (Date.now() + LEASE_SECONDS * 1e3), LEASE_SECONDS);
      return true;
    } finally {
      lock.releaseLock();
    }
  }
  function releaseLease(key, token) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5e3)) return;
    try {
      const cache = CacheService.getScriptCache();
      const current = cache.get(leaseKey(key));
      if (current && current.split("|")[0] === token) cache.remove(leaseKey(key));
    } finally {
      lock.releaseLock();
    }
  }
  function withLock(key, fn) {
    if (held.has(key)) return fn();
    const token = Utilities.getUuid();
    let waited = 0;
    while (!tryLease(key, token)) {
      if (waited >= WAIT_MS) throw new Error("Ce projet est en cours de modification par quelqu'un d'autre : r\xE9essaie dans un instant.");
      const pause = 200 + Math.floor(Math.random() * 300);
      Utilities.sleep(pause);
      waited += pause;
    }
    held.add(key);
    try {
      return fn();
    } finally {
      held.delete(key);
      releaseLease(key, token);
    }
  }

  var UPGRADES = [
    {
      version: 1,
      summary: "Mod\xE8le initial : Tasks, Members, Tags, Activity.",
      apply: (ops) => PROJECT_SHEETS.forEach(([sheet, headers]) => ops.ensureColumns(sheet, headers))
    },
    {
      version: 2,
      summary: "Tasks : colonne \xAB locked \xBB (verrou du Gantt).",
      apply: (ops) => ops.ensureColumns(TASKS_SHEET, ["locked"])
    },
    {
      version: 3,
      summary: "Onglet \xAB Versions \xBB (versions fig\xE9es du planning).",
      apply: (ops) => ops.ensureColumns(VERSIONS_SHEET, VERSIONS_HEADERS)
    },
    {
      version: 4,
      summary: "Onglet \xAB Settings \xBB (r\xE9glages du projet : jours travaill\xE9s).",
      apply: (ops) => ops.ensureColumns(SETTINGS_SHEET, SETTINGS_HEADERS)
    },
    {
      version: 5,
      summary: "Tasks : colonne \xAB recurrence \xBB (s\xE9ries de t\xE2ches r\xE9currentes).",
      apply: (ops) => ops.ensureColumns(TASKS_SHEET, ["recurrence"])
    },
    {
      version: 6,
      summary: "Champs personnalis\xE9s : onglet \xAB Fields \xBB et colonne Tasks \xAB customFields \xBB.",
      apply: (ops) => {
        ops.ensureColumns(FIELDS_SHEET, FIELDS_HEADERS);
        ops.ensureColumns(TASKS_SHEET, ["customFields"]);
      }
    },
    {
      version: 7,
      summary: "Tasks : colonne \xAB template \xBB (t\xE2ches mod\xE8les).",
      apply: (ops) => ops.ensureColumns(TASKS_SHEET, ["template"])
    },
    {
      version: 8,
      summary: "Tasks : colonne \xAB activeFields \xBB (champs affich\xE9s sur la carte, repris des mod\xE8les).",
      apply: (ops) => ops.ensureColumns(TASKS_SHEET, ["activeFields"])
    },
    {
      version: 9,
      summary: "Versions : colonnes \xAB dependencies \xBB et \xAB order \xBB (liens et ordre du Gantt fig\xE9s).",
      apply: (ops) => ops.ensureColumns(VERSIONS_SHEET, ["dependencies", "order"])
    },
    {
      version: 10,
      // Aucune colonne : l'onglet est écrit par le service à la fin de chaque mise à niveau (service/readme.ts).
      summary: "Onglet \xAB README \xBB (description du projet et dictionnaire des onglets, pour la lecture par l'IA).",
      apply: () => void 0
    }
  ];
  var SCHEMA_VERSION = UPGRADES[UPGRADES.length - 1].version;
  function pendingUpgrades(current) {
    return UPGRADES.filter((u) => u.version > (Number(current) || 0));
  }
  function missingColumns(ops) {
    const out = {};
    PROJECT_SHEETS.forEach(([sheet, expected]) => {
      const have = ops.headers(sheet);
      const missing = have ? expected.filter((h) => have.indexOf(h) === -1) : expected.slice();
      if (missing.length) out[sheet] = missing;
    });
    return out;
  }

  var README_SHEET = "README";
  var DESCRIPTION_KEY = "description";
  var README_LANG_KEY = "readmeLang";
  var DESCRIPTION_MAX = 2e4;
  var readmeLang = (value) => String(value || "").trim().toLowerCase() === "en" ? "en" : "fr";
  function cleanDescription(value) {
    const text = String(value === void 0 || value === null ? "" : value).replace(/\r\n?/g, "\n").trim();
    if (text.length > DESCRIPTION_MAX) throw new Error(`Description trop longue (${text.length} caract\xE8res, ${DESCRIPTION_MAX} au plus).`);
    return text;
  }
  var asText = (value) => /^[=+\-@]/.test(value) ? "'" + value : value;
  var DAYS = {
    fr: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
    en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  };
  var TYPES = {
    fr: { text: "texte", number: "nombre", date: "date (AAAA-MM-JJ)", select: "liste", checkbox: "case \xE0 cocher (TRUE/FALSE)" },
    en: { text: "text", number: "number", date: "date (YYYY-MM-DD)", select: "list", checkbox: "checkbox (TRUE/FALSE)" }
  };
  var list = (values) => values.join(", ");
  function texts(lang, input) {
    const states = list(TASK_STATES);
    const natures = list(CHOICE_VALUES.type);
    if (lang === "en") {
      return {
        title: `MyAssistant project ${input.code}: ${input.name}`,
        about: `This tab is rewritten by MyAssistant (${input.generatedOn}, model v${input.schemaVersion}): do not edit it, changes would be lost. Project admins edit the description in the app, Administration \u203A ${input.code} \u203A Description. Read this tab first: it explains how the other tabs fit together.`,
        descriptionSection: "Project description",
        noDescription: "(No description yet.)",
        tabsSection: "Tabs",
        tabs: [
          ["Tasks", 'One row per task (card of the board). Ignore rows whose status is "deleted" (deleted tasks) and rows whose template is TRUE (task templates, not project work).'],
          ["Activity", `History of the tasks, one row per event, in chronological order. taskId = id of the task in Tasks; at = date; by = author's e-mail; kind = "comment" (text in text) or "change" (field, before and after values).`],
          ["Members", "Who has access to the project: e-mail and role (admin, editor, viewer)."],
          ["Tags", "Tags of the project. Tasks.tags lists the tag names of a task."],
          ["Fields", "Custom fields of the project (list below). Their values are in Tasks.customFields."],
          ["Versions", "Frozen copies of the planning (baselines): one row per task and per version (versionId, versionName, frozenAt, then the task's taskId, start, end, progress). Compare them with Tasks to measure slips."],
          ["Settings, _Meta", "Technical settings, no project content."]
        ],
        columnsSection: "Tasks columns",
        columns: [
          ["id", "Unique id of the task (T-\u2026). Referenced by parentId, dependencies, Activity.taskId and Versions.taskId."],
          ["parentId", "id of the parent task; empty = top-level task. Rebuild the task tree (up to 6 levels) from this column; row order means nothing."],
          ["title, description", "Title and free description of the task."],
          ["state", `Status: ${states}.`],
          ["priority", "P0 (critical), P1 (high), P2 (normal), P3 (low)."],
          ["owner, ownerPeople", "Owners' names, separated by commas. ownerPeople holds the same people as JSON, with their e-mails."],
          ["tags", "Tag names, separated by commas."],
          ["inPlanning", "TRUE = the task is in the planning (Gantt). FALSE = follow-up action only, without planned dates."],
          ["start, end", "Planned dates (YYYY-MM-DD) of a task in the planning. A parent's dates and progress roll up from its children in the planning."],
          ["due", "Due date (YYYY-MM-DD) of an action."],
          ["progress", "Progress, 0 to 100 %."],
          ["milestone", "TRUE = milestone (zero duration, its date is end)."],
          ["dependencies", 'Predecessors, separated by commas. "T-12" = T-12 must finish before this task starts. A suffix gives another link type: ":SS" start-to-start, ":FF" finish-to-finish, ":SF" start-to-finish, then an optional lag in working days, e.g. "T-12:FS+2" or "T-12:SS-1".'],
          ["locked", '"yes" = dates fixed in the Gantt; "no" or empty = free (milestones are locked by default).'],
          ["order", "Rank among siblings (Gantt) or in its board column."],
          ["type", `Nature of the work, several values possible: ${natures}.`],
          ["frequency, recurrence", "Recurring tasks: rhythm (Daily, Weekly, Monthly) and series rule as JSON."],
          ["links", 'Links of the card, one per line: "Title | URL".'],
          ["customFields", "Values of the custom fields as JSON, { field id: value }. Field ids are listed below."],
          ["source, sourceId, sourceUrl, tasksAccount", "Link to a Google Tasks task (technical)."],
          ["template, activeFields", "Task templates and custom fields shown on the card (technical)."],
          ["createdBy, createdAt, updatedBy, updatedAt, status", 'Author and dates of creation and last change; status "deleted" = deleted task.']
        ],
        fieldsSection: "Custom fields of this project",
        noFields: "None.",
        options: "values",
        onCard: "shown on the card",
        tagsSection: "Tags of this project",
        noTags: "None.",
        calendarSection: "Calendar",
        workingDays: "Working days",
        calendarText: (days2) => `${days2}. Durations and dependency lags count working days.`
      };
    }
    return {
      title: `Projet MyAssistant ${input.code} : ${input.name}`,
      about: `Cet onglet est r\xE9\xE9crit par MyAssistant (${input.generatedOn}, mod\xE8le v${input.schemaVersion}) : ne le modifie pas, tes changements seraient perdus. Les admins du projet \xE9crivent la description dans l'appli, Administration \u203A ${input.code} \u203A Description. Lis cet onglet en premier : il explique comment les autres onglets s'articulent.`,
      descriptionSection: "Description du projet",
      noDescription: "(Pas encore de description.)",
      tabsSection: "Onglets",
      tabs: [
        ["Tasks", "Une ligne par t\xE2che (carte du tableau). Ignore les lignes dont status vaut \xAB deleted \xBB (t\xE2ches supprim\xE9es) et celles dont template vaut TRUE (mod\xE8les de t\xE2ches, pas du travail du projet)."],
        ["Activity", "Historique des t\xE2ches, une ligne par \xE9v\xE8nement, dans l'ordre chronologique. taskId = id de la t\xE2che dans Tasks ; at = date ; by = e-mail de l'auteur ; kind = \xAB comment \xBB (texte dans text) ou \xAB change \xBB (field, valeurs before et after)."],
        ["Members", "Qui a acc\xE8s au projet : e-mail et r\xF4le (admin, editor, viewer)."],
        ["Tags", "Tags du projet. Tasks.tags liste les noms des tags d'une t\xE2che."],
        ["Fields", "Champs personnalis\xE9s du projet (liste plus bas). Leurs valeurs sont dans Tasks.customFields."],
        ["Versions", "Copies fig\xE9es du planning (versions de r\xE9f\xE9rence) : une ligne par t\xE2che et par version (versionId, versionName, frozenAt, puis taskId, start, end, progress de la t\xE2che). \xC0 comparer avec Tasks pour mesurer les glissements."],
        ["Settings, _Meta", "R\xE9glages techniques, pas de contenu de projet."]
      ],
      columnsSection: "Colonnes de Tasks",
      columns: [
        ["id", "Identifiant unique de la t\xE2che (T-\u2026). Repris par parentId, dependencies, Activity.taskId et Versions.taskId."],
        ["parentId", "id de la t\xE2che parente ; vide = t\xE2che de premier niveau. Reconstruis l'arbre des t\xE2ches (jusqu'\xE0 6 niveaux) \xE0 partir de cette colonne ; l'ordre des lignes ne veut rien dire."],
        ["title, description", "Titre et description libre de la t\xE2che."],
        ["state", `Statut : ${states}.`],
        ["priority", "P0 (critique), P1 (haute), P2 (normale), P3 (basse)."],
        ["owner, ownerPeople", "Noms des responsables, s\xE9par\xE9s par des virgules. ownerPeople contient les m\xEAmes personnes en JSON, avec leurs e-mails."],
        ["tags", "Noms des tags, s\xE9par\xE9s par des virgules."],
        ["inPlanning", "TRUE = la t\xE2che est au planning (Gantt). FALSE = simple action de suivi, sans dates planifi\xE9es."],
        ["start, end", "Dates planifi\xE9es (AAAA-MM-JJ) d'une t\xE2che au planning. Les dates et l'avancement d'une t\xE2che parente sont calcul\xE9s \xE0 partir de ses enfants au planning."],
        ["due", "\xC9ch\xE9ance (AAAA-MM-JJ) d'une action."],
        ["progress", "Avancement, de 0 \xE0 100 %."],
        ["milestone", "TRUE = jalon (dur\xE9e nulle, sa date est end)."],
        ["dependencies", "T\xE2ches pr\xE9c\xE9dentes, s\xE9par\xE9es par des virgules. \xAB T-12 \xBB = T-12 doit finir avant que cette t\xE2che commence. Un suffixe donne un autre type de lien : \xAB :SS \xBB d\xE9but-d\xE9but, \xAB :FF \xBB fin-fin, \xAB :SF \xBB d\xE9but-fin, puis un d\xE9calage \xE9ventuel en jours travaill\xE9s, par exemple \xAB T-12:FS+2 \xBB ou \xAB T-12:SS-1 \xBB."],
        ["locked", "\xAB yes \xBB = dates fig\xE9es dans le Gantt ; \xAB no \xBB ou vide = libres (un jalon est fig\xE9 par d\xE9faut)."],
        ["order", "Rang parmi les t\xE2ches s\u0153urs (Gantt) ou dans sa colonne du tableau."],
        ["type", `Nature du travail, plusieurs valeurs possibles : ${natures}.`],
        ["frequency, recurrence", "T\xE2ches r\xE9currentes : rythme (Daily, Weekly, Monthly) et r\xE8gle de la s\xE9rie en JSON."],
        ["links", "Liens de la carte, un par ligne : \xAB Titre | URL \xBB."],
        ["customFields", "Valeurs des champs personnalis\xE9s en JSON, { id du champ: valeur }. Les id des champs sont list\xE9s plus bas."],
        ["source, sourceId, sourceUrl, tasksAccount", "Lien avec une t\xE2che Google Tasks (technique)."],
        ["template, activeFields", "Mod\xE8les de t\xE2ches et champs personnalis\xE9s affich\xE9s sur la carte (technique)."],
        ["createdBy, createdAt, updatedBy, updatedAt, status", "Auteur et dates de cr\xE9ation et de derni\xE8re modification ; status \xAB deleted \xBB = t\xE2che supprim\xE9e."]
      ],
      fieldsSection: "Champs personnalis\xE9s de ce projet",
      noFields: "Aucun.",
      options: "valeurs",
      onCard: "affich\xE9 sur la carte",
      tagsSection: "Tags de ce projet",
      noTags: "Aucun.",
      calendarSection: "Calendrier",
      workingDays: "Jours travaill\xE9s",
      calendarText: (days2) => `${days2}. Les dur\xE9es et les d\xE9calages des liens se comptent en jours travaill\xE9s.`
    };
  }
  function buildReadme(input) {
    const lang = input.lang;
    const tx = texts(lang, input);
    const rows = [
      { label: tx.title, text: "", section: true },
      { label: "", text: tx.about },
      { label: tx.descriptionSection, text: "", section: true },
      { label: "", text: input.description.trim() || tx.noDescription },
      { label: tx.tabsSection, text: "", section: true }
    ];
    tx.tabs.forEach(([label, text]) => rows.push({ label, text }));
    rows.push({ label: tx.columnsSection, text: "", section: true });
    tx.columns.forEach(([label, text]) => rows.push({ label, text }));
    rows.push({ label: tx.fieldsSection, text: "", section: true });
    if (!input.fields.length) rows.push({ label: "", text: tx.noFields });
    input.fields.forEach((f) => {
      const parts = [f.name, TYPES[lang][f.type] || f.type];
      if (f.type === "select" && f.options.length) parts.push(tx.options + (lang === "en" ? ": " : " : ") + list(f.options));
      if (f.onCard) parts.push(tx.onCard);
      rows.push({ label: f.id, text: parts.join(lang === "en" ? "; " : " ; ") });
    });
    rows.push({ label: tx.tagsSection, text: "", section: true });
    rows.push({ label: "", text: input.tags.length ? list(input.tags) : tx.noTags });
    rows.push({ label: tx.calendarSection, text: "", section: true });
    const days2 = DAYS[lang].filter((_d, i) => input.workingDays.indexOf(i + 1) >= 0);
    rows.push({ label: tx.workingDays, text: tx.calendarText(list(days2)) });
    return rows;
  }

  var WORKING_DAYS_KEY = "workingDays";
  function setting(ss, key) {
    const row = readRows(ss, SETTINGS_SHEET, SETTINGS_HEADERS).find((r) => String(r[0] || "").trim() === key);
    return row ? String(row[1] === void 0 || row[1] === null ? "" : row[1]) : "";
  }
  function readDescription(ss) {
    return { description: setting(ss, DESCRIPTION_KEY), lang: readmeLang(setting(ss, README_LANG_KEY)) };
  }
  function refreshReadme(ss, project) {
    const fileName = ss.getName();
    const code = project ? project.code : fileName.indexOf(PROJECT_WORKBOOK_PREFIX) === 0 ? fileName.slice(PROJECT_WORKBOOK_PREFIX.length) : fileName;
    const { description, lang } = readDescription(ss);
    const rows = buildReadme({
      code,
      name: project ? project.name : "",
      description,
      lang,
      generatedOn: Utilities.formatDate(/* @__PURE__ */ new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
      schemaVersion: SCHEMA_VERSION,
      workingDays: parseWorkingDays(setting(ss, WORKING_DAYS_KEY)),
      fields: parseFields(readRows(ss, FIELDS_SHEET, FIELDS_HEADERS)),
      tags: readRows(ss, TAGS_SHEET, TAGS_HEADERS).map((r) => String(r[1] || "").trim()).filter(Boolean)
    });
    let sheet = ss.getSheetByName(README_SHEET);
    if (!sheet) sheet = ss.insertSheet(README_SHEET, 0);
    else if (sheet.getIndex() !== 1) {
      ss.setActiveSheet(sheet);
      ss.moveActiveSheet(1);
    }
    sheet.clearContents();
    sheet.getRange(1, 1, rows.length, 2).setValues(rows.map((r) => [asText(r.label), asText(r.text)]));
    sheet.getRange(1, 1, rows.length, 2).setWrap(true).setVerticalAlignment("top").setFontWeight("normal");
    rows.forEach((r, i) => {
      if (r.section) sheet.getRange(i + 1, 1).setFontWeight("bold");
    });
    sheet.setColumnWidth(1, 220);
    sheet.setColumnWidth(2, 720);
  }

  var META_SHEET = "_Meta";
  var META_HEADERS = ["Key", "Value"];
  var VERSION_KEY = "schemaVersion";
  function opsFor(ss) {
    return {
      headers: (sheet) => readHeaders(ss, sheet),
      ensureColumns: (sheet, headers) => {
        ensureSheet(ss, sheet, headers);
      },
      renameColumn: (sheet, from, to) => {
        const have = readHeaders(ss, sheet);
        if (!have || have.indexOf(to) >= 0) return;
        const i = have.indexOf(from);
        if (i >= 0) ss.getSheetByName(sheet).getRange(1, i + 1).setValues([[to]]);
      }
    };
  }
  function readSchemaVersion(ss) {
    const row = readRows(ss, META_SHEET, META_HEADERS).find((r) => String(r[0]) === VERSION_KEY);
    return row ? Number(row[1]) || 0 : 0;
  }
  function writeSchemaVersion(ss, version) {
    const rows = readRows(ss, META_SHEET, META_HEADERS).filter((r) => String(r[0]) !== VERSION_KEY);
    const existed = !!ss.getSheetByName(META_SHEET);
    writeRows(ss, META_SHEET, META_HEADERS, rows.concat([[VERSION_KEY, version]]));
    if (!existed) ss.getSheetByName(META_SHEET).hideSheet();
  }
  function upgradeWorkbook(ss, project) {
    const current = readSchemaVersion(ss);
    const steps = pendingUpgrades(current);
    if (!steps.length) return [];
    const ops = opsFor(ss);
    steps.forEach((step) => step.apply(ops));
    writeSchemaVersion(ss, SCHEMA_VERSION);
    refreshReadme(ss, project);
    return steps.map((s3) => `v${s3.version} : ${s3.summary}`);
  }
  function checkWorkbook(ss) {
    const version = readSchemaVersion(ss);
    const missing = missingColumns(opsFor(ss));
    return { version, upToDate: version >= SCHEMA_VERSION && !Object.keys(missing).length, missing };
  }

  function driveService() {
    const d = globalThis.Drive;
    return d && d.Permissions && typeof d.Permissions.create === "function" ? d : null;
  }
  function shareSilently(fileId, email, access) {
    const drive = driveService();
    if (drive) {
      drive.Permissions.create(
        { type: "user", role: access, emailAddress: email },
        fileId,
        { sendNotificationEmail: false, supportsAllDrives: true }
      );
      return;
    }
    const file = DriveApp.getFileById(fileId);
    if (access === "writer") file.addEditor(email);
    else file.addViewer(email);
  }
  var ROLE_FR = {
    admin: "Administrateur : g\xE9rer les membres et r\xE9glages du projet, et modifier ses cartes.",
    editor: "\xC9diteur : cr\xE9er et modifier les cartes du projet.",
    viewer: "Lecteur : consulter le projet (Kanban, Gantt, graphe), sans rien modifier."
  };
  var ROLE_EN = {
    admin: "Admin: manage the project's members and settings, and edit its cards.",
    editor: "Editor: create and edit the project's cards.",
    viewer: "Viewer: browse the project (Kanban, Gantt, graph) without changing anything."
  };
  var esc = (s3) => s3.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var DEFAULT_COLOR = "#0c66e4";
  var safeColor = (c) => /^#[0-9a-f]{6}$/i.test(String(c || "").trim()) ? String(c).trim() : DEFAULT_COLOR;
  function projectChip(name, code, color) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:4px 0 16px"><tr><td style="background:#f1f2f4;border-radius:16px;padding:6px 12px;font-size:13px;color:#172b4d"><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${safeColor(color)};margin-right:6px;vertical-align:middle"></span><b style="vertical-align:middle">${esc(name)}</b> <span style="color:#626f86;vertical-align:middle">\xB7 ${esc(code)}</span></td></tr></table>`;
  }
  function pill(text, color) {
    return `<span style="display:inline-block;padding:3px 10px;border-radius:12px;background:${color}1f;color:${color};font-size:12px;font-weight:bold">${esc(text)}</span>`;
  }
  function button(label, href) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 6px"><tr><td style="border-radius:8px;background:#0c66e4"><a href="${esc(href)}" style="display:inline-block;padding:11px 22px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;border-radius:8px">${esc(label)}</a></td></tr></table>`;
  }
  function layout(m) {
    return `<div style="margin:0;padding:24px 12px;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;border-collapse:separate;font-family:Arial,Helvetica,sans-serif;color:#172b4d"><tr><td style="background:#0c66e4;background-image:linear-gradient(135deg,#0c66e4 0%,#5e4db2 100%);border-radius:12px 12px 0 0;padding:16px 24px;color:#ffffff;font-size:16px;font-weight:bold"><span style="display:inline-block;width:18px;height:18px;border:2px solid #ffffff;border-radius:4px;vertical-align:middle;margin-right:8px"></span><span style="vertical-align:middle">MyAssistant</span> <span style="vertical-align:middle;font-weight:normal;opacity:0.8">\xB7 Projects</span></td></tr><tr><td style="background:#ffffff;padding:24px;font-size:14px;line-height:1.5"><div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold">${esc(m.eyebrow)}</div><div style="font-size:20px;font-weight:bold;margin:4px 0 12px">${esc(m.title)}</div>` + m.body + `</td></tr><tr><td style="background:#ffffff;border-top:1px solid #ebecf0;border-radius:0 0 12px 12px;padding:14px 24px;font-size:12px;color:#626f86;line-height:1.5">` + m.footer.map((l) => esc(l)).concat(m.help ? [`<a href="${esc(m.help)}" style="color:#626f86">Guide d'utilisation \xB7 User guide</a>`] : []).join("<br>") + `</td></tr></table></div>`;
  }
  var ROLE_COLORS = { admin: "#ae2e24", editor: "#0c66e4", viewer: "#216e4e" };
  var ROLE_NAME_FR = { admin: "Administrateur", editor: "\xC9diteur", viewer: "Lecteur" };
  var ROLE_NAME_EN = { admin: "Admin", editor: "Editor", viewer: "Viewer" };
  var helpLink = (appUrl2) => appUrl2 ? appUrl2 + (appUrl2.indexOf("?") >= 0 ? "&" : "?") + "page=aide" : "";
  var AUTH_FR = "Google vous demande d'autoriser MyAssistant-Projects \xE0 acc\xE9der \xE0 votre compte (Drive et Sheets, Google Tasks, annuaire, envoi d'e-mails). C'est normal : l'application s'ex\xE9cute avec votre propre compte et ne s'en sert que pour les classeurs des projets, vos Google Tasks et ses propres e-mails. Acceptez.";
  var AUTH_EN = "Google asks you to allow MyAssistant-Projects to access your account (Drive and Sheets, Google Tasks, directory, sending e-mail). This is expected: the app runs as you and only uses this for the project workbooks, your Google Tasks and its own e-mails. Accept.";
  var STEPS_FR = [
    "Cliquez sur \xAB Ouvrir le projet \xBB, puis ajoutez la page \xE0 vos favoris : c'est la m\xEAme adresse pour tous vos projets.",
    AUTH_FR,
    "Si la page reste blanche ensuite, rechargez-la une fois."
  ];
  var STEPS_EN = [
    'Click "Open the project", then bookmark the page: it is the same address for all your projects.',
    AUTH_EN,
    "If the page stays blank afterwards, reload it once."
  ];
  var firstStepsFr = (role) => [
    "Le bouton \xAB ? \xBB en haut \xE0 droite ouvre le guide d'utilisation.",
    ...role === "viewer" ? [] : ["Le bouton \xAB Google Tasks \xBB envoie les cartes qu'on vous confie dans vos Google Tasks, et ram\xE8ne ce que vous y cochez."]
  ];
  var firstStepsEn = (role) => [
    'The "?" button at the top right opens the user guide; your avatar menu switches the language (FR / EN).',
    ...role === "viewer" ? [] : ['The "Google Tasks" button sends the cards handed to you to your Google Tasks, and brings back what you tick there.']
  ];
  var SHEET_FR = "Le classeur Google Sheets du projet vous est aussi partag\xE9. Ne le modifiez pas \xE0 la main, cela peut casser le projet : passez par l'application.";
  var SHEET_EN = "The project's Google Sheets workbook is shared with you too. Don't edit it by hand, that can break the project: use the app.";
  var REPLY_FR = "Un message d'erreur ou une question ? R\xE9pondez simplement \xE0 ce mail.";
  var REPLY_EN = "An error message or a question? Just reply to this e-mail.";
  function list2(items, numbered) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 0;border-collapse:collapse">` + items.map((t, i) => `<tr><td style="vertical-align:top;padding:5px 10px 4px 0;font-size:14px">` + (numbered ? `<span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:10px;background:#0c66e4;color:#ffffff;font-size:12px;font-weight:bold;text-align:center">${i + 1}</span>` : `<span style="color:#626f86">\u2022</span>`) + `</td><td style="padding:4px 0;color:#172b4d;font-size:14px;line-height:1.5">${esc(t)}</td></tr>`).join("") + `</table>`;
  }
  var heading = (text, top = 18) => `<div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold;margin:${top}px 0 2px">${esc(text)}</div>`;
  var note = (text, top = 12) => `<p style="margin:${top}px 0 0;color:#626f86;font-size:13px">${esc(text)}</p>`;
  function invitationMessage(inv) {
    const link = inv.appUrl ? inv.appUrl + (inv.appUrl.indexOf("?") >= 0 ? "&" : "?") + "projet=" + encodeURIComponent(inv.projectCode) : "";
    const who = inv.byName || inv.by;
    const first = !inv.returning;
    const subject = `[MyAssistant] Acc\xE8s au projet \xAB ${inv.projectName} \xBB / Access to project "${inv.projectName}"`;
    const numbered = (items) => items.map((t, i) => `${i + 1}. ${t}`).join("\n");
    const bullets = (items) => items.map((t) => "- " + t).join("\n");
    const fr = [
      "Bonjour,",
      `${who} vous donne acc\xE8s au projet \xAB ${inv.projectName} \xBB (${inv.projectCode}) dans MyAssistant-Projects.`,
      "Votre r\xF4le : " + ROLE_FR[inv.role],
      link ? "Ouvrir le projet : " + link : "",
      first ? "Pour la premi\xE8re ouverture :\n" + numbered(STEPS_FR) : "",
      first ? "Ensuite :\n" + bullets(firstStepsFr(inv.role)) : "",
      first ? SHEET_FR : "",
      REPLY_FR
    ].filter(Boolean);
    const en = [
      "Hello,",
      `${who} added you to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`,
      "Your role: " + ROLE_EN[inv.role],
      link ? "Open the project: " + link : "",
      first ? "The first time you open it:\n" + numbered(STEPS_EN) : "",
      first ? "Then:\n" + bullets(firstStepsEn(inv.role)) : "",
      first ? SHEET_EN : "",
      REPLY_EN
    ].filter(Boolean);
    const text = fr.join("\n\n") + "\n\n\u2014\n\n" + en.join("\n\n");
    const color = ROLE_COLORS[inv.role];
    const roleLine = (name, detail) => `<p style="margin:0 0 4px">${pill(name, color)} <span style="color:#44546f">${esc(detail.slice(detail.indexOf(":") + 1).trim())}</span></p>`;
    const body = `<p style="margin:0 0 12px">${esc(`${who} vous donne acc\xE8s \xE0 ce projet dans MyAssistant-Projects :`)}</p>` + projectChip(inv.projectName, inv.projectCode, inv.projectColor || "") + roleLine(ROLE_NAME_FR[inv.role], ROLE_FR[inv.role]) + (first ? heading("Premi\xE8re ouverture") + list2(STEPS_FR, true) : "") + (link ? button("Ouvrir le projet", link) : "") + (first ? heading("Ensuite", 14) + list2(firstStepsFr(inv.role), false) + note(SHEET_FR) : "") + note(REPLY_FR, first ? 8 : 12) + `<div style="border-top:1px solid #ebecf0;margin:22px 0 16px"></div><div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold;margin-bottom:6px">English</div><p style="margin:0 0 8px">${esc(`${who} gave you access to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`)}</p>` + roleLine(ROLE_NAME_EN[inv.role], ROLE_EN[inv.role]) + (link ? `<p style="margin:10px 0 0"><a href="${esc(link)}" style="color:#0c66e4;font-weight:bold">Open the project \u2192</a></p>` : "") + (first ? heading("First time") + list2(STEPS_EN, true) + heading("Then", 14) + list2(firstStepsEn(inv.role), false) + note(SHEET_EN) : "") + note(REPLY_EN, first ? 8 : 12);
    const help = helpLink(inv.appUrl);
    const html = layout({
      eyebrow: first ? "Invitation" : "Nouveau projet \xB7 New project",
      title: inv.projectName,
      body,
      footer: [`Envoy\xE9 depuis MyAssistant-Projects par ${who}.`],
      help
    });
    return { subject, text, html };
  }
  var OPENED_PREFIX = "opened:";
  function markAppOpened(email) {
    try {
      const props2 = PropertiesService.getScriptProperties();
      const key = OPENED_PREFIX + String(email || "").trim().toLowerCase();
      if (key !== OPENED_PREFIX && !props2.getProperty(key)) props2.setProperty(key, (/* @__PURE__ */ new Date()).toISOString());
    } catch {
    }
  }
  function hasOpenedApp(email) {
    try {
      return !!PropertiesService.getScriptProperties().getProperty(OPENED_PREFIX + String(email || "").trim().toLowerCase());
    } catch {
      return false;
    }
  }
  var MAIL_SCOPE = "https://www.googleapis.com/auth/script.send_mail";
  var MAIL_AUTH_TAG = "mail-auth";
  var MAIL_AUTH_MESSAGE = "Ton compte n'a pas encore autoris\xE9 MyAssistant \xE0 envoyer des e-mails. Clique sur \xAB Autoriser l'envoi d'e-mails \xBB, accepte l'\xE9cran Google, puis recommence.";
  function mailAuthorizationUrl() {
    try {
      const app = ScriptApp;
      const info2 = app.getAuthorizationInfo(app.AuthMode.FULL, [MAIL_SCOPE]);
      if (info2.getAuthorizationStatus() !== app.AuthorizationStatus.REQUIRED) return "";
      return info2.getAuthorizationUrl() || "";
    } catch {
      return "";
    }
  }
  function isMailAuthError(e) {
    const msg = String(e && e.message || e || "");
    return msg.indexOf("script.send_mail") >= 0;
  }
  function authLink(fallback) {
    let url = mailAuthorizationUrl();
    if (!url) {
      try {
        const app = ScriptApp;
        url = app.getAuthorizationInfo(app.AuthMode.FULL).getAuthorizationUrl() || "";
      } catch {
        url = "";
      }
    }
    return url || fallback;
  }
  function mailAuthError(fallbackUrl) {
    return new Error(`${MAIL_AUTH_MESSAGE} [${MAIL_AUTH_TAG}:${authLink(fallbackUrl)}]`);
  }
  function requireMailAuthorization() {
    const url = mailAuthorizationUrl();
    if (url) throw new Error(`${MAIL_AUTH_MESSAGE} [${MAIL_AUTH_TAG}:${url}]`);
  }
  function sendInvitation(inv) {
    const m = invitationMessage(inv);
    MailApp.sendEmail({ to: inv.to, subject: m.subject, body: m.text, htmlBody: m.html, name: "MyAssistant-Projects" });
  }
  function cardLink(appUrl2, projectCode, taskId) {
    if (!appUrl2) return "";
    return appUrl2 + (appUrl2.indexOf("?") >= 0 ? "&" : "?") + "projet=" + encodeURIComponent(projectCode) + "&carte=" + encodeURIComponent(taskId);
  }
  var frDate = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
  };
  function assignmentMessage(a) {
    const link = cardLink(a.appUrl, a.projectCode, a.taskId);
    const due = frDate(a.due);
    const subject = `[MyAssistant] ${a.byName} vous a confi\xE9 \xAB ${a.title} \xBB`;
    const lines = [
      "Bonjour,",
      `${a.byName} vous a confi\xE9 la carte \xAB ${a.title} \xBB du projet \xAB ${a.projectName} \xBB (${a.projectCode}).`,
      due ? "\xC9ch\xE9ance : " + due : "Pas d'\xE9ch\xE9ance pour l'instant.",
      a.hasAccess ? "" : `Vous n'\xEAtes pas encore membre de ce projet : demandez l'acc\xE8s \xE0 ${a.byName} ou \xE0 un administrateur.`
    ].filter(Boolean);
    const text = lines.join("\n\n") + (link ? "\n\nOuvrir la carte : " + link : "");
    const body = `<p style="margin:0 0 12px">${esc(`${a.byName} vous a confi\xE9 cette carte du projet :`)}</p>` + projectChip(a.projectName, a.projectCode, a.projectColor || "") + `<p style="margin:0">${due ? pill("\xC9ch\xE9ance " + due, "#a54800") : pill("Pas d'\xE9ch\xE9ance", "#626f86")}</p>` + (a.hasAccess ? "" : `<p style="margin:14px 0 0;padding:10px 12px;background:#fff7d6;border-radius:6px;color:#7f5f01">${esc(`Vous n'\xEAtes pas encore membre de ce projet : demandez l'acc\xE8s \xE0 ${a.byName} ou \xE0 un administrateur.`)}</p>`) + (link ? button("Ouvrir la carte", link) : "");
    const help = helpLink(a.appUrl);
    const html = layout({
      eyebrow: "Carte confi\xE9e",
      title: a.title,
      body,
      footer: [`Envoy\xE9 depuis MyAssistant-Projects par ${a.byName}.` + (a.hasAccess ? " La carte appara\xEEtra aussi dans votre Google Tasks quand vous synchroniserez." : "")],
      help
    });
    return { subject, text, html };
  }
  function sendAssignment(a) {
    const m = assignmentMessage(a);
    MailApp.sendEmail({ to: a.to, subject: m.subject, body: m.text, htmlBody: m.html, name: "MyAssistant-Projects" });
  }

  function me() {
    return String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
  }
  var NO_CENTRAL_ACCESS = "Tu n'as pas acc\xE8s au classeur central (liste des utilisateurs et des projets). Demande \xE0 un administrateur de l'application de t'ajouter comme utilisateur ; si c'est d\xE9j\xE0 fait, qu'il clique \xAB R\xE9parer les acc\xE8s \xBB dans Administration \u203A Utilisateurs.";
  var NO_CENTRAL = "Application pas encore install\xE9e : il lui faut un classeur central (utilisateurs et liste des projets).";
  function central() {
    const id = getConfig().dataSpreadsheetId;
    if (!id) throw new Error(NO_CENTRAL);
    try {
      return SpreadsheetApp.openById(id);
    } catch {
      throw new Error(NO_CENTRAL_ACCESS);
    }
  }
  var readUsers = (ss) => parseUsers(readRows(ss, USERS_SHEET, USERS_HEADERS));
  var readRegistry = (ss) => parseRegistry(readRows(ss, REGISTRY_SHEET, REGISTRY_HEADERS));
  var readMembers = (ss) => parseMembers(readRows(ss, MEMBERS_SHEET, MEMBERS_HEADERS));
  var CACHE_SECONDS = 120;
  var centralKey = () => "projects:central:v1:" + getConfig().dataSpreadsheetId;
  var workbookKey = (id) => "projects:wb:v1:" + id;
  function cacheGet(key) {
    try {
      const hit = CacheService.getScriptCache().get(key);
      return hit ? JSON.parse(hit) : null;
    } catch {
      return null;
    }
  }
  function cachePut(key, value) {
    try {
      CacheService.getScriptCache().put(key, JSON.stringify(value), CACHE_SECONDS);
    } catch {
    }
  }
  function cacheRemove(key) {
    try {
      CacheService.getScriptCache().remove(key);
    } catch {
    }
  }
  function centralData(fresh) {
    if (!fresh) {
      const hit = cacheGet(centralKey());
      if (hit) return hit;
    }
    const c = central();
    const data = { users: readUsers(c), registry: readRegistry(c) };
    cachePut(centralKey(), data);
    return data;
  }
  function forgetCentral() {
    cacheRemove(centralKey());
  }
  var WORKING_DAYS_KEY2 = "workingDays";
  var DOMAIN_READ_KEY = "domainRead";
  function readSettings(ss) {
    return readRows(ss, SETTINGS_SHEET, SETTINGS_HEADERS).filter((r) => String(r[0] || "").trim());
  }
  function readWorkingDays(ss) {
    const row = readSettings(ss).find((r) => String(r[0]).trim() === WORKING_DAYS_KEY2);
    return parseWorkingDays(row ? row[1] : "");
  }
  function readDomainRead(ss) {
    const row = readSettings(ss).find((r) => String(r[0]).trim() === DOMAIN_READ_KEY);
    return !!row && String(row[1]).trim() === "1";
  }
  function workbookData(ss, fresh) {
    const key = workbookKey(ss.getId());
    if (!fresh) {
      const hit = cacheGet(key);
      if (hit) return hit;
    }
    const data = { members: readMembers(ss), version: readSchemaVersion(ss), workingDays: readWorkingDays(ss), domainRead: readDomainRead(ss) };
    cachePut(key, data);
    return data;
  }
  function forgetWorkbook(id) {
    cacheRemove(workbookKey(id));
  }
  function assertGlobalAdmin(users) {
    if (globalRoleOf(me(), users) !== "admin") throw new Error("R\xE9serv\xE9 aux administrateurs de l'application.");
  }
  var NOT_INSTALLER = "Seul l'administrateur qui a d\xE9ploy\xE9 l'application peut l'installer.";
  function canInstall() {
    try {
      const access = String(DriveApp.getFileById(ScriptApp.getScriptId()).getAccess(me()));
      return ["OWNER", "ORGANIZER", "FILE_ORGANIZER", "EDIT"].indexOf(access) >= 0;
    } catch {
      return false;
    }
  }
  function spreadsheetIdFrom(value) {
    const text = String(value || "").trim();
    const m = text.match(/\/d\/([\w-]{20,})/) || text.match(/^([\w-]{20,})$/);
    if (!m) throw new Error("Colle le lien d'un Google Sheet (https://docs.google.com/spreadsheets/d/\u2026).");
    return m[1];
  }
  function centralForInstall(source) {
    if (getConfig(true).dataSpreadsheetId) return { ss: central(), created: false };
    if (!canInstall()) throw new Error(NOT_INSTALLER);
    if (String(source || "").trim()) {
      const id = spreadsheetIdFrom(source);
      try {
        return { ss: SpreadsheetApp.openById(id), created: false };
      } catch {
        throw new Error("Ce classeur ne s'ouvre pas avec ton compte : v\xE9rifie le lien, ou qu'il t'est partag\xE9 en \xE9criture.");
      }
    }
    return { ss: SpreadsheetApp.create(CENTRAL_WORKBOOK_NAME), created: true };
  }
  function install(source) {
    withLock(CENTRAL_LOCK, () => {
      const { ss, created } = centralForInstall(source);
      const users = readUsers(ss);
      if (users.length) assertGlobalAdmin(users);
      else if (!canInstall()) throw new Error(NOT_INSTALLER);
      ensureSheet(ss, USERS_SHEET, USERS_HEADERS);
      ensureSheet(ss, REGISTRY_SHEET, REGISTRY_HEADERS);
      if (created) ss.getSheets().filter((sh) => sh.getName() !== USERS_SHEET && sh.getName() !== REGISTRY_SHEET).forEach((sh) => ss.deleteSheet(sh));
      const next = bootstrapUsers(users, me(), (/* @__PURE__ */ new Date()).toISOString());
      if (next !== users) writeRows(ss, USERS_SHEET, USERS_HEADERS, next.map(userRow));
      if (getConfig().dataSpreadsheetId !== ss.getId()) setConfigValue("DATA_SPREADSHEET_ID", ss.getId());
    });
    forgetCentral();
    forgetProjects();
    return session();
  }
  function session() {
    const email = me();
    let users;
    let registry;
    if (!getConfig().dataSpreadsheetId) return { email, globalRole: "none", setupError: NO_CENTRAL, setupStep: "workbook", canInstall: canInstall(), projects: [] };
    try {
      let data = centralData(false);
      if (globalRoleOf(email, data.users) === "none") data = centralData(true);
      users = data.users;
      registry = data.registry;
    } catch (e) {
      return { email, globalRole: "none", setupError: e.message, setupStep: "", canInstall: false, projects: [] };
    }
    if (!users.length) return { email, globalRole: "none", setupError: "Application pas encore install\xE9e.", setupStep: "users", canInstall: canInstall(), projects: [] };
    const globalRole = globalRoleOf(email, users);
    const notUser = { email, globalRole, setupError: "Ton compte n'est pas (ou plus) un utilisateur actif de l'application.", setupStep: "", canInstall: false, projects: [] };
    if (globalRole === "none" && users.some((u) => u.email === email)) return notUser;
    const projects = myProjects(users, registry);
    if (globalRole === "none" && !projects.length) return notUser;
    markAppOpened(email);
    return { email, globalRole, setupError: "", setupStep: "", canInstall: false, projects };
  }
  var CACHE_KEY = "projects:mine:v2";
  var GENERATION_KEY = "projects:generation:v1";
  function generation() {
    try {
      return CacheService.getScriptCache().get(GENERATION_KEY) || "";
    } catch {
      return "";
    }
  }
  function forgetProjects() {
    try {
      CacheService.getScriptCache().put(GENERATION_KEY, String(Date.now()) + Math.random().toString(36).slice(2, 6), 21600);
    } catch {
    }
    CacheService.getUserCache().remove(CACHE_KEY);
  }
  function myProjects(users, registry) {
    const cache = CacheService.getUserCache();
    const gen = generation();
    const hit = cache.get(CACHE_KEY);
    if (hit) {
      const cached2 = JSON.parse(hit);
      if (cached2 && cached2.gen === gen && Array.isArray(cached2.projects)) return cached2.projects;
    }
    const email = me();
    const out = [];
    for (const entry of registry) {
      if (entry.status !== "active") continue;
      let wb;
      try {
        wb = workbookData(SpreadsheetApp.openById(entry.workbookId), false);
      } catch {
        continue;
      }
      const role = projectRoleOf(email, users, wb.members, !!wb.domainRead);
      if (role !== "none") out.push({ code: entry.code, name: entry.name, color: entry.color, role });
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    cache.put(CACHE_KEY, JSON.stringify({ gen, projects: out }), 300);
    return out;
  }
  var calendarOf = (p) => workCalendar(p.workingDays);
  function openProject(codeValue, fresh = false) {
    const code = normalizeCode(codeValue);
    let { users, registry } = centralData(fresh);
    let entry = registry.find((r) => r.code === code);
    if (!entry && !fresh) {
      ({ users, registry } = centralData(true));
      entry = registry.find((r) => r.code === code);
    }
    if (!entry) throw new Error(`Projet \xAB ${code} \xBB inconnu.`);
    let ss;
    try {
      ss = SpreadsheetApp.openById(entry.workbookId);
    } catch {
      throw new Error(`Tu n'as pas acc\xE8s au projet \xAB ${entry.name} \xBB.`);
    }
    let wb = workbookData(ss, fresh);
    let role = projectRoleOf(me(), users, wb.members, !!wb.domainRead);
    if (role === "none" && !fresh) {
      users = centralData(true).users;
      wb = workbookData(ss, true);
      role = projectRoleOf(me(), users, wb.members, !!wb.domainRead);
    }
    if (role === "none") throw new Error(`Tu n'es pas membre du projet \xAB ${entry.name} \xBB.`);
    if (canEdit(role) && wb.version < SCHEMA_VERSION) {
      withLock(entry.workbookId, () => upgradeWorkbook(ss, entry));
      forgetWorkbook(entry.workbookId);
    }
    return { entry, ss, users, members: wb.members, role, workingDays: parseWorkingDays(wb.workingDays), domainRead: !!wb.domainRead };
  }
  function info(p) {
    return {
      code: p.entry.code,
      name: p.entry.name,
      color: p.entry.color,
      role: p.role,
      workbookUrl: p.ss.getUrl(),
      workingDays: p.workingDays,
      domainRead: p.domainRead,
      members: canManage(p.role) ? p.members : []
    };
  }
  function getProject(code) {
    return info(openProject(code));
  }
  function createProject(input) {
    const code = normalizeCode(input.code);
    const name = String(input.name || "").trim();
    if (!name) throw new Error("Donne un nom au projet.");
    const result = withLock(CENTRAL_LOCK, () => {
      const c = central();
      const users = readUsers(c);
      assertGlobalAdmin(users);
      const registry = readRegistry(c);
      if (registry.some((r) => r.code === code)) throw new Error(`Le code \xAB ${code} \xBB est d\xE9j\xE0 pris.`);
      const ss = SpreadsheetApp.create(PROJECT_WORKBOOK_PREFIX + code);
      const parents = DriveApp.getFileById(c.getId()).getParents();
      if (parents.hasNext()) DriveApp.getFileById(ss.getId()).moveTo(parents.next());
      upgradeWorkbook(ss, { code, name });
      const blankFirst = ss.getSheets().find((s3) => s3.getName() !== "_Meta" && s3.getName() !== README_SHEET && PROJECT_SHEETS.every(([n]) => n !== s3.getName()));
      if (blankFirst) ss.deleteSheet(blankFirst);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const by = me();
      writeRows(ss, MEMBERS_SHEET, MEMBERS_HEADERS, [memberRow({ email: by, role: "admin", updatedAt: now, updatedBy: by })]);
      const entry = {
        code,
        name,
        color: String(input.color || "").trim(),
        status: "active",
        workbookId: ss.getId(),
        gmailLabelId: "",
        createdAt: now,
        createdBy: by
      };
      writeRows(c, REGISTRY_SHEET, REGISTRY_HEADERS, registry.concat([entry]).map(registryRow));
      forgetCentral();
      users.filter((u) => u.active && u.role === "admin" && u.email !== by).forEach((u) => shareSilently(ss.getId(), u.email, "writer"));
      return { entry, ss, users, members: readMembers(ss), role: "admin", workingDays: parseWorkingDays(""), domainRead: false };
    });
    forgetProjects();
    return info(result);
  }
  function saveProjectIdentity(codeValue, input) {
    const code = normalizeCode(codeValue);
    withLock(CENTRAL_LOCK, () => {
      const c = central();
      assertGlobalAdmin(readUsers(c));
      const registry = readRegistry(c);
      const entry = registry.find((r) => r.code === code);
      if (!entry) throw new Error(`Projet \xAB ${code} \xBB inconnu.`);
      if (input.name !== void 0) {
        const name = String(input.name || "").trim();
        if (!name) throw new Error("Donne un nom au projet.");
        entry.name = name;
      }
      if (input.color !== void 0) entry.color = String(input.color || "").trim();
      writeRows(c, REGISTRY_SHEET, REGISTRY_HEADERS, registry.map(registryRow));
      forgetCentral();
    });
    forgetProjects();
    refreshReadmeOf(code);
    return getProject(code);
  }
  function refreshReadmeOf(code) {
    try {
      const p = openProject(code);
      if (!canEdit(p.role)) return;
      withLock(p.entry.workbookId, () => refreshReadme(p.ss, p.entry));
    } catch (e) {
      console.warn(`README du projet ${String(code)} non mis \xE0 jour : ${e.message}`);
    }
  }
  function getProjectDescription(code) {
    return readDescription(openProject(code).ss);
  }
  function applySharing(fileId, changes) {
    if (!changes.length) return;
    const file = DriveApp.getFileById(fileId);
    for (const ch of changes) {
      if (ch.to === "editor") {
        try {
          file.removeViewer(ch.email);
        } catch {
        }
        shareSilently(fileId, ch.email, "writer");
      } else {
        try {
          file.removeEditor(ch.email);
        } catch {
        }
        if (ch.to === "viewer") shareSilently(fileId, ch.email, "reader");
        else {
          try {
            file.removeViewer(ch.email);
          } catch {
          }
        }
      }
    }
  }
  var DOMAIN_READ_ADMIN = "Ouvrir un projet \xE0 tout le domaine est r\xE9serv\xE9 aux administrateurs de l'application.";
  function setDomainSharing(fileId, on, what) {
    try {
      const file = DriveApp.getFileById(fileId);
      if (on) file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
      else file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    } catch (e) {
      throw new Error(`Google refuse de changer le partage ${what} : ${e.message} (un compte hors domaine d'entreprise, ou un Drive partag\xE9 qui interdit l'acc\xE8s aux non-membres ?).`);
    }
  }
  function syncCentralDomainSharing(registry, exceptCode, on) {
    const needed = on || registry.some((r) => {
      if (r.code === exceptCode || r.status !== "active") return false;
      try {
        return !!workbookData(SpreadsheetApp.openById(r.workbookId), true).domainRead;
      } catch {
        return false;
      }
    });
    setDomainSharing(getConfig().dataSpreadsheetId, needed, "du classeur central");
  }
  function saveProjectSettings(code, input) {
    return withLock(openProject(code).entry.workbookId, () => {
      const p = openProject(code, true);
      if (!canManage(p.role)) throw new Error("R\xE9serv\xE9 aux administrateurs de ce projet.");
      const rows = readSettings(p.ss);
      if (input.workingDays !== void 0) {
        const days2 = (input.workingDays || []).map(Number).filter((d) => d >= 1 && d <= 7);
        if (!days2.length) throw new Error("Choisis au moins un jour travaill\xE9.");
        const kept = rows.filter((r) => String(r[0]).trim() !== WORKING_DAYS_KEY2);
        writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat([[WORKING_DAYS_KEY2, formatWorkingDays(days2)]]));
      }
      if (input.domainRead !== void 0 && !!input.domainRead !== p.domainRead) {
        if (globalRoleOf(me(), p.users) !== "admin") throw new Error(DOMAIN_READ_ADMIN);
        const on = !!input.domainRead;
        setDomainSharing(p.entry.workbookId, on, "du classeur du projet");
        try {
          syncCentralDomainSharing(centralData(true).registry, p.entry.code, on);
        } catch (e) {
          try {
            setDomainSharing(p.entry.workbookId, !on, "du classeur du projet");
          } catch {
          }
          throw e;
        }
        const kept = readSettings(p.ss).filter((r) => String(r[0]).trim() !== DOMAIN_READ_KEY);
        writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat(on ? [[DOMAIN_READ_KEY, "1"]] : []));
        forgetProjects();
      }
      if (input.description !== void 0) {
        const text = cleanDescription(input.description);
        const kept = readSettings(p.ss).filter((r) => [DESCRIPTION_KEY, README_LANG_KEY].indexOf(String(r[0]).trim()) < 0);
        writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat(text ? [[DESCRIPTION_KEY, text]] : [], [[README_LANG_KEY, readmeLang(input.lang)]]));
      }
      refreshReadme(p.ss, p.entry);
      forgetWorkbook(p.entry.workbookId);
      return info(openProject(code, true));
    });
  }
  function changeMembers(code, change) {
    return withLock(openProject(code).entry.workbookId, () => {
      const p = openProject(code, true);
      if (!canManage(p.role)) throw new Error("R\xE9serv\xE9 aux administrateurs de ce projet.");
      const next = change(p, (/* @__PURE__ */ new Date()).toISOString());
      applySharing(p.entry.workbookId, sharingChanges(p.members, next));
      writeRows(p.ss, MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
      forgetWorkbook(p.entry.workbookId);
      forgetProjects();
      return next;
    });
  }
  var INVITATION_FAILED = "Membre inscrit, mais l'e-mail d'invitation n'est pas parti : ";
  function saveMember(code, input) {
    let invite = null;
    const next = changeMembers(code, (p, now) => {
      const email = normalizeEmail(input.email);
      if (input.notify && !p.members.some((m) => m.email === email)) {
        requireMailAuthorization();
        const byUser = p.users.find((u) => u.email === me());
        invite = { name: p.entry.name, code: p.entry.code, color: p.entry.color, byName: byUser && byUser.name || "" };
      }
      return upsertMember(p.members, p.users, input, now, me());
    });
    ensureCentralAccess(normalizeEmail(input.email));
    const project = invite;
    if (project) {
      const added = next.find((m) => m.email === normalizeEmail(input.email));
      try {
        sendInvitation({
          to: added.email,
          projectCode: project.code,
          projectName: project.name,
          role: added.role,
          by: me(),
          byName: project.byName,
          projectColor: project.color,
          appUrl: appUrl(),
          returning: hasOpenedApp(added.email)
        });
      } catch (e) {
        throw new Error(INVITATION_FAILED + (isMailAuthError(e) ? mailAuthError(appUrl()) : e).message);
      }
    }
    return next;
  }
  function appUrl() {
    try {
      return ScriptApp.getService().getUrl() || "";
    } catch {
      return "";
    }
  }
  function deleteMember(code, email) {
    return changeMembers(code, (p) => removeMember(p.members, email));
  }
  function listUsers() {
    let users = centralData(false).users;
    if (globalRoleOf(me(), users) === "none") users = centralData(true).users;
    if (globalRoleOf(me(), users) === "none") throw new Error("R\xE9serv\xE9 aux utilisateurs de l'application.");
    return users;
  }
  function saveUser(input) {
    return withLock(CENTRAL_LOCK, () => {
      const c = central();
      const users = readUsers(c);
      assertGlobalAdmin(users);
      const next = upsertUser(users, input, (/* @__PURE__ */ new Date()).toISOString(), me());
      const saved = next.find((u) => u.email === normalizeEmail(input.email));
      const file = DriveApp.getFileById(c.getId());
      if (saved.role === "admin") {
        try {
          file.removeViewer(saved.email);
        } catch {
        }
      } else {
        try {
          file.removeEditor(saved.email);
        } catch {
        }
      }
      shareSilently(c.getId(), saved.email, centralAccessFor(saved));
      writeRows(c, USERS_SHEET, USERS_HEADERS, next.map(userRow));
      forgetCentral();
      const before = users.find((u) => u.email === saved.email);
      const wasAdmin = !!(before && before.active && before.role === "admin");
      const isAdmin = saved.active && saved.role === "admin";
      if (wasAdmin !== isAdmin) syncAdminAccess(c, saved.email, isAdmin);
      forgetProjects();
      return next;
    });
  }
  var centralAccessFor = (u) => u.role === "admin" ? "writer" : "reader";
  function hasAccess(fileId, email, access) {
    try {
      const p = String(DriveApp.getFileById(fileId).getAccess(email));
      if (p === "OWNER" || p === "ORGANIZER" || p === "FILE_ORGANIZER" || p === "EDIT") return true;
      return access === "reader" && (p === "VIEW" || p === "COMMENT");
    } catch {
      return false;
    }
  }
  function ensureCentralAccess(email) {
    try {
      const id = getConfig().dataSpreadsheetId;
      const user = centralData(false).users.find((u) => u.email === email && u.active);
      if (!user || hasAccess(id, email, centralAccessFor(user))) return;
      shareSilently(id, email, centralAccessFor(user));
    } catch (e) {
      Logger.log(`Classeur central non partag\xE9 \xE0 ${email} : ${e.message}`);
    }
  }
  function repairAccess() {
    return withLock(CENTRAL_LOCK, () => {
      const c = central();
      const users = readUsers(c);
      assertGlobalAdmin(users);
      const out = { fixed: [], errors: [] };
      const active = users.filter((u) => u.active);
      const ensure = (fileId, label, email, access) => {
        if (email === me() || hasAccess(fileId, email, access)) return;
        try {
          shareSilently(fileId, email, access);
          out.fixed.push(`${email} \u2192 ${label} (${access === "writer" ? "\xE9diteur" : "lecteur"})`);
        } catch (e) {
          out.errors.push(`${email} \u2192 ${label} : ${e.message}`);
        }
      };
      for (const u of active) ensure(c.getId(), c.getName(), u.email, centralAccessFor(u));
      for (const entry of readRegistry(c)) {
        if (entry.status !== "active") continue;
        let members;
        try {
          members = readMembers(SpreadsheetApp.openById(entry.workbookId));
        } catch (e) {
          out.errors.push(`${entry.code} : ${e.message}`);
          continue;
        }
        for (const u of active) {
          const m = members.find((x) => x.email === u.email);
          const role = u.role === "admin" ? "editor" : m ? driveRoleFor(m.role) : null;
          if (role) ensure(entry.workbookId, entry.code, u.email, role === "editor" ? "writer" : "reader");
        }
      }
      forgetCentral();
      forgetProjects();
      return out;
    });
  }
  function syncAdminAccess(c, email, isAdmin) {
    for (const entry of readRegistry(c)) {
      try {
        const member = readMembers(SpreadsheetApp.openById(entry.workbookId)).find((m) => m.email === email);
        const to = isAdmin ? "editor" : member ? driveRoleFor(member.role) : null;
        applySharing(entry.workbookId, [{ email, to }]);
      } catch (e) {
        Logger.log(`Partage de ${entry.code} pour ${email} non modifi\xE9 : ${e.message}`);
      }
    }
  }
  function adminRegistry() {
    const c = central();
    assertGlobalAdmin(readUsers(c));
    return { centralId: c.getId(), centralName: c.getName(), registry: readRegistry(c) };
  }
  function forgetProjectWorkbook(workbookId) {
    forgetWorkbook(workbookId);
    forgetProjects();
  }
  function checkWorkbooks(apply) {
    const c = central();
    assertGlobalAdmin(readUsers(c));
    const projects = readRegistry(c).map((entry) => {
      const base = { code: entry.code, name: entry.name };
      let ss;
      try {
        ss = SpreadsheetApp.openById(entry.workbookId);
      } catch {
        return { ...base, error: "Classeur inaccessible avec ton compte." };
      }
      try {
        const applied = apply ? withLock(ss.getId(), () => upgradeWorkbook(ss, entry)) : void 0;
        if (apply) forgetWorkbook(entry.workbookId);
        return { ...base, error: "", ...checkWorkbook(ss), applied };
      } catch (e) {
        return { ...base, error: e.message };
      }
    });
    return { schemaVersion: SCHEMA_VERSION, projects };
  }

  var MAX_RESULTS = 10;
  function primary(items) {
    return (items || []).find((i) => i.metadata && i.metadata.primary) || (items || [])[0];
  }
  function toDirectoryPeople(raw) {
    const seen = /* @__PURE__ */ new Set();
    const people = [];
    (raw || []).forEach((p) => {
      var _a, _b;
      const email = String(((_a = primary(p.emailAddresses)) == null ? void 0 : _a.value) || "").trim();
      const name = String(((_b = primary(p.names)) == null ? void 0 : _b.displayName) || "").trim() || email;
      const key = (email || name).toLowerCase();
      if (!name || seen.has(key)) return;
      seen.add(key);
      people.push({ name, email });
    });
    return people.slice(0, MAX_RESULTS);
  }
  function directoryErrorHint(message) {
    if (/permission|insufficient|scope|autoris/i.test(message)) {
      return "L'autorisation de lire l'annuaire manque : recopie appsscript.json, puis lance une fonction depuis l'\xE9diteur pour accepter la nouvelle autorisation.";
    }
    if (/has not been used|is disabled|not enabled/i.test(message)) {
      return "L'API People n'est pas activ\xE9e pour ce projet : ajoute le service People API dans l'\xE9diteur Apps Script. " + message;
    }
    return "Annuaire illisible : " + message;
  }
  function searchDirectory(query) {
    const q = String(query || "").trim();
    if (q.length < 2) return { people: [], error: "" };
    try {
      const response = People.People.searchDirectoryPeople({
        query: q,
        readMask: "names,emailAddresses",
        sources: ["DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE", "DIRECTORY_SOURCE_TYPE_DOMAIN_CONTACT"],
        pageSize: MAX_RESULTS
      });
      return { people: toDirectoryPeople(response.people), error: "" };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      Logger_.warn("backlog.people", "Annuaire illisible", message);
      return { people: [], error: directoryErrorHint(message) };
    }
  }
  function toCurrentUser(email, raw) {
    var _a;
    const wanted = String(email || "").trim().toLowerCase();
    const person = (raw || []).find((p) => (p.emailAddresses || []).some((e) => String(e.value || "").trim().toLowerCase() === wanted));
    const name = String(((_a = primary(person == null ? void 0 : person.names)) == null ? void 0 : _a.displayName) || "").trim() || wanted;
    const photo = primary(person == null ? void 0 : person.photos);
    return { email: wanted, name, photoUrl: photo && !photo.default ? String(photo.url || "") : "" };
  }
  var CURRENT_USER_CACHE_SECONDS = 6 * 60 * 60;
  function currentUser() {
    const email = String(Session.getActiveUser().getEmail() || "").trim().toLowerCase();
    if (!email) return { email: "", name: "", photoUrl: "" };
    const cache = CacheService.getUserCache();
    const key = "currentUser:" + email;
    const cached2 = cache ? cache.get(key) : null;
    if (cached2) return JSON.parse(cached2);
    let user = { email, name: email, photoUrl: "" };
    try {
      const response = People.People.searchDirectoryPeople({
        query: email,
        readMask: "names,emailAddresses,photos",
        sources: ["DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE"],
        pageSize: 5
      });
      user = toCurrentUser(email, response.people);
    } catch (e) {
      Logger_.warn("backlog.people", "Photo de l'utilisateur illisible", e instanceof Error ? e.message : String(e));
    }
    if (cache) cache.put(key, JSON.stringify(user), CURRENT_USER_CACHE_SECONDS);
    return user;
  }

  var DAY = 864e5;
  function time(iso) {
    const t = Date.parse(iso || "");
    return isNaN(t) ? null : t;
  }
  function slipFacts(items, since, until, now) {
    var _a, _b;
    const from = time(since);
    const to = (_b = (_a = time(until)) != null ? _a : time(now)) != null ? _b : Date.now();
    const byTask = {};
    items.forEach((it) => {
      (byTask[it.taskId] = byTask[it.taskId] || []).push(it);
    });
    const out = {};
    Object.keys(byTask).forEach((id) => {
      const list3 = byTask[id].map((it, i) => ({ it, i, t: time(it.at) })).filter((x) => x.t !== null).sort((a, b) => a.t - b.t || a.i - b.i);
      const inWindow = (t) => (from === null || t >= from) && t <= to;
      let postponed = 0;
      let lastComment = null;
      const stretches = { Blocked: 0, Waiting: 0 };
      let state = "";
      let mark = from === null ? null : from;
      list3.forEach(({ it, t }) => {
        const at = t;
        if (it.kind === "comment") {
          if (inWindow(at) && it.text) lastComment = { at: it.at, by: it.by, text: it.text };
          return;
        }
        if ((it.field === "end" || it.field === "due") && inWindow(at) && it.before && it.after && it.after > it.before) postponed++;
        if (it.field !== "state") return;
        if (at > to) return;
        if (from !== null && at < from) {
          state = it.after;
          return;
        }
        if (mark === null) mark = at;
        if (!state) state = it.before;
        if (state in stretches) stretches[state] += at - mark;
        state = it.after;
        mark = at;
      });
      if (mark !== null && state in stretches) stretches[state] += Math.max(0, to - mark);
      const days2 = (ms) => Math.round(ms / DAY);
      out[id] = { postponed, blockedDays: days2(stretches.Blocked), waitingDays: days2(stretches.Waiting), lastComment };
    });
    return out;
  }

  function graph(tasks, cal) {
    const byId = /* @__PURE__ */ new Map();
    tasks.filter((t) => t.inPlanning).forEach((t) => {
      let start = t.start || "";
      let end = t.end || "";
      if (start && !end) end = start;
      if (end && !start) start = end;
      if (t.milestone && end) start = end;
      byId.set(t.id, { start, end, task: t, deps: parseDeps(t.dependencies, t.id) });
    });
    const kids = /* @__PURE__ */ new Map();
    const dependents = /* @__PURE__ */ new Map();
    byId.forEach(({ task, deps }) => {
      if (task.parentId && byId.has(task.parentId)) kids.set(task.parentId, (kids.get(task.parentId) || []).concat(task.id));
      deps.forEach((d) => {
        if (byId.has(d.id)) dependents.set(d.id, (dependents.get(d.id) || []).concat(task.id));
      });
    });
    return { cal, byId, kids, dependents };
  }
  function span(g, id, seen = /* @__PURE__ */ new Set()) {
    const none = { start: "", end: "" };
    if (seen.has(id)) return none;
    seen.add(id);
    const children = g.kids.get(id);
    const node = g.byId.get(id);
    if (!children || !children.length) return node ? { start: node.start, end: node.end } : none;
    return children.reduce((acc, c) => {
      const s3 = span(g, c, seen);
      return {
        start: s3.start && (!acc.start || s3.start < acc.start) ? s3.start : acc.start,
        end: s3.end > acc.end ? s3.end : acc.end
      };
    }, none);
  }
  function earliest(g, deps, len, selfId, milestone = false) {
    let best = null;
    deps.forEach((d) => {
      if (d.id === selfId || !g.byId.has(d.id)) return;
      const s3 = span(g, d.id);
      const ps = g.cal.startIdx(s3.start);
      const pe = g.cal.endIdx(s3.end);
      if (ps === null || pe === null) return;
      const day = d.type === "FS" ? pe + (milestone ? 0 : 1) + d.lag : d.type === "SS" ? ps + d.lag : d.type === "FF" ? pe + d.lag - len : ps - 1 + d.lag - len;
      if (!best || day > best.day) best = { day, by: d };
    });
    return best;
  }
  function lengthOf(cal, start, end) {
    const s3 = cal.startIdx(start);
    const e = cal.endIdx(end);
    return s3 === null || e === null ? 0 : Math.max(0, e - s3);
  }
  function cascade(tasks, seedIds, includeSeed, cal = ALL_DAYS) {
    const g = graph(tasks, cal);
    const parentOf = (id) => {
      const n = g.byId.get(id);
      return n && n.task.parentId && g.byId.has(n.task.parentId) ? n.task.parentId : "";
    };
    const affected = /* @__PURE__ */ new Set();
    const queue = [];
    const reach = (id) => {
      for (let p = id; p; p = parentOf(p)) (g.dependents.get(p) || []).forEach((d) => queue.push(d));
    };
    seedIds.forEach((id) => {
      if (includeSeed) queue.push(id);
      else reach(id);
    });
    while (queue.length) {
      const id = queue.shift();
      if (affected.has(id)) continue;
      affected.add(id);
      reach(id);
      (g.kids.get(id) || []).forEach((k) => queue.push(k));
    }
    const moved = /* @__PURE__ */ new Map();
    for (let pass = 0; pass <= affected.size; pass++) {
      let changed = false;
      affected.forEach((id) => {
        const node = g.byId.get(id);
        if (!node || !node.start || node.task.locked || (g.kids.get(id) || []).length) return;
        const len = node.task.milestone ? 0 : lengthOf(cal, node.start, node.end);
        const e = earliest(g, node.deps, len, id, !!node.task.milestone);
        if (!e || e.day === cal.startIdx(node.start)) return;
        node.start = cal.fromIdx(e.day);
        node.end = cal.fromIdx(e.day + len);
        moved.set(id, { id, start: node.start, end: node.end });
        changed = true;
      });
      if (!changed) break;
    }
    return Array.from(moved.values());
  }
  function placeByDuration(tasks, dependencies, days2, fallback, milestone = false, cal = ALL_DAYS) {
    const g = graph(tasks, cal);
    const len = milestone ? 0 : Math.max(1, Math.round(days2)) - 1;
    const e = earliest(g, parseDeps(dependencies), len, "", milestone);
    const s3 = e ? e.day : cal.startIdx(fallback);
    return s3 === null ? { start: fallback, end: "" } : { start: cal.fromIdx(s3), end: cal.fromIdx(s3 + len) };
  }
  function absorbMove(tasks, id, start, end, dependencies, milestone = false, cal = ALL_DAYS) {
    const g = graph(tasks.filter((t) => t.id !== id), cal);
    const deps = parseDeps(dependencies, id);
    const s3 = cal.startIdx(start);
    if (s3 === null) return null;
    const e = earliest(g, deps, milestone ? 0 : lengthOf(cal, start, end), id, milestone);
    if (!e || e.day === s3) return null;
    const delta = s3 - e.day;
    return deps.map((d) => formatDep(d === e.by ? { ...d, lag: d.lag + delta } : d));
  }
  function wouldCycle(tasks, source, target) {
    if (source === target) return true;
    const deps = new Map(tasks.map((t) => [t.id, parseDeps(t.dependencies, t.id).map((d) => d.id)]));
    const seen = /* @__PURE__ */ new Set();
    const stack = [source];
    while (stack.length) {
      const cur = stack.pop();
      if (cur === target) return true;
      if (seen.has(cur)) continue;
      seen.add(cur);
      (deps.get(cur) || []).forEach((d) => stack.push(d));
    }
    return false;
  }

  var GTASK_PREFIX = "GTASK:";
  var GOOGLE_TASKS_SOURCE = "Google Tasks";
  function gtaskSourceUrl(task) {
    const email = (task.links || []).find((l) => l.type === "email" && l.link);
    if (email) return email.link;
    const assigned = task.assignmentInfo && task.assignmentInfo.linkToTask;
    return assigned || task.webViewLink || "";
  }
  function gtaskSourceId(listId, taskId) {
    return `${GTASK_PREFIX}${listId}:${taskId}`;
  }
  function parseGtaskSourceId(sourceId) {
    const m = /^GTASK:([^:]+):(.+)$/.exec(String(sourceId || ""));
    return m ? { listId: m[1], taskId: m[2] } : null;
  }
  function gtaskDueDate(due) {
    return /^\d{4}-\d{2}-\d{2}/.test(due || "") ? due.slice(0, 10) : "";
  }
  function gtaskDue(date) {
    return /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? `${date}T00:00:00.000Z` : void 0;
  }
  function ownsLinkedTask(tasksAccount2, currentAccount) {
    const owner = String(tasksAccount2 || "").trim().toLowerCase();
    return !owner || owner === String(currentAccount || "").trim().toLowerCase();
  }
  function matchKey(value) {
    return String(value || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  }
  function matchLists(lists, projects) {
    const out = { byList: {}, matched: [], ignored: [], ambiguous: [] };
    lists.forEach((list3) => {
      const key = matchKey(list3.title);
      const hits = key ? projects.filter((p) => matchKey(p.name) === key || matchKey(p.code) === key) : [];
      const codes = hits.map((h) => h.code).filter((c, i, all) => all.indexOf(c) === i);
      if (codes.length === 1) {
        out.byList[list3.id] = codes[0];
        out.matched.push({ listId: list3.id, listTitle: list3.title, code: codes[0] });
      } else if (codes.length > 1) out.ambiguous.push(list3.title);
      else out.ignored.push(list3.title);
    });
    return out;
  }
  function timeOf(value) {
    const time2 = value instanceof Date ? value.getTime() : new Date(value || 0).getTime();
    return isNaN(time2) ? 0 : time2;
  }
  function planProjectSync(input) {
    const mine = {};
    const known = {};
    input.rows.forEach((row) => {
      if (!row.sourceId) return;
      known[row.sourceId] = true;
      if (row.deleted || row.sourceId.indexOf(GTASK_PREFIX) !== 0) return;
      if (!ownsLinkedTask(row.tasksAccount, input.account)) return;
      mine[row.sourceId] = row;
    });
    const plan = { toCreate: [], appUpdates: [], googleUpdates: [], urlUpdates: [], accountUpdates: [] };
    input.tasks.forEach((task) => {
      if (!task.title || !task.title.trim()) return;
      const sourceId = gtaskSourceId(task.listId, task.id);
      const row = mine[sourceId];
      if (!row) {
        if (task.completed || known[sourceId] || input.elsewhere.has(sourceId)) return;
        if (input.byList[task.listId] === input.projectCode) plan.toCreate.push(task);
        return;
      }
      if (!String(row.tasksAccount || "").trim()) plan.accountUpdates.push(row.id);
      if (task.listId !== input.outListId && task.sourceUrl && task.sourceUrl !== row.sourceUrl) plan.urlUpdates.push({ id: row.id, sourceUrl: task.sourceUrl });
      if (row.done === task.completed) return;
      if (timeOf(task.updated) >= timeOf(row.updatedAt)) plan.appUpdates.push({ id: row.id, done: task.completed });
      else plan.googleUpdates.push({ listId: task.listId, taskId: task.id, done: row.done });
    });
    return plan;
  }
  function importedTask(task, owner, order, parentId = "") {
    return {
      parentId,
      title: task.title.trim(),
      description: task.notes || "",
      state: "Not started",
      priority: DEFAULT_PRIORITY,
      owner: owner.name,
      ownerPeople: [owner],
      tags: [],
      inPlanning: false,
      start: "",
      end: "",
      due: gtaskDueDate(task.due),
      progress: null,
      order,
      dependencies: [],
      milestone: false,
      locked: "",
      type: "",
      frequency: "",
      recurrence: null,
      source: GOOGLE_TASKS_SOURCE,
      sourceId: gtaskSourceId(task.listId, task.id),
      sourceUrl: task.sourceUrl,
      tasksAccount: String(owner.email || "").trim().toLowerCase(),
      links: "",
      customFields: null,
      template: false,
      activeFields: [],
      createdBy: owner.email,
      updatedBy: owner.email,
      status: "active"
    };
  }
  function inboxTasks(tasks, byList, known, dismissed, removed = /* @__PURE__ */ new Set()) {
    return tasks.filter((t) => {
      if (t.completed || !t.title || !t.title.trim()) return false;
      const sourceId = gtaskSourceId(t.listId, t.id);
      if (byList[t.listId] && !removed.has(sourceId)) return false;
      return !known.has(sourceId) && !dismissed.has(sourceId);
    });
  }
  function pushTitle(code, title) {
    return `[${code}] ${String(title || "").trim()}`;
  }
  function planPush(input) {
    const plan = { toInsert: [], toPatch: [] };
    const google = {};
    input.tasks.forEach((t) => {
      google[gtaskSourceId(t.listId, t.id)] = t;
    });
    input.rows.forEach((row) => {
      if (row.deleted || row.done || !row.title.trim()) return;
      const title = pushTitle(input.code, row.title);
      if (!row.sourceId) {
        if (row.mine && !row.hasChildren && !row.later) plan.toInsert.push({ id: row.id, title, notes: row.description || "", due: row.due || "" });
        return;
      }
      const link = parseGtaskSourceId(row.sourceId);
      if (!link || link.listId !== input.outListId || !ownsLinkedTask(row.tasksAccount, input.account)) return;
      const task = google[row.sourceId];
      if (task && (task.title !== title || gtaskDueDate(task.due) !== (row.due || ""))) {
        plan.toPatch.push({ listId: link.listId, taskId: link.taskId, title, due: row.due || "" });
      }
    });
    return plan;
  }
  function attachableLink(row, account, outListId) {
    if (!row.sourceId) return "free";
    const link = parseGtaskSourceId(row.sourceId);
    return link && outListId && link.listId === outListId && ownsLinkedTask(row.tasksAccount, account) ? "replace" : "taken";
  }

  function tasksAccount() {
    const user = Session.getEffectiveUser() || Session.getActiveUser();
    return String(user.getEmail() || "").trim().toLowerCase();
  }
  function readTaskLists() {
    const out = [];
    let token;
    do {
      const page = Tasks.Tasklists.list({ maxResults: 100, pageToken: token });
      (page.items || []).forEach((l) => out.push({ id: l.id, title: l.title || "" }));
      token = page.nextPageToken;
    } while (token);
    return out;
  }
  function readListTasks(list3, openOnly = false) {
    const out = [];
    let token;
    do {
      const options = { maxResults: 100, pageToken: token, showCompleted: !openOnly, showHidden: !openOnly, showAssigned: true };
      const page = Tasks.Tasks.list(list3.id, options);
      (page.items || []).forEach((item) => {
        if (item.deleted) return;
        out.push({
          listId: list3.id,
          listTitle: list3.title,
          id: item.id,
          title: item.title || "",
          notes: item.notes || "",
          due: item.due || "",
          completed: item.status === "completed",
          updated: item.updated || "",
          // `webViewLink` et `assignmentInfo` ne sont pas encore dans les types Apps Script.
          sourceUrl: gtaskSourceUrl(item)
        });
      });
      token = page.nextPageToken;
    } while (token);
    return out;
  }
  function setGoogleDone(listId, taskId, done) {
    const patch = done ? { status: "completed" } : { status: "needsAction", completed: null };
    Tasks.Tasks.patch(patch, listId, taskId);
  }
  function insertGoogleTask(listId, input) {
    const task = Tasks.Tasks.insert({ title: input.title, notes: input.notes, due: gtaskDue(input.due) }, listId);
    return { id: task.id, sourceUrl: gtaskSourceUrl(task) };
  }
  function removeGoogleTask(listId, taskId) {
    Tasks.Tasks.remove(listId, taskId);
  }
  function createTaskList(title) {
    const list3 = Tasks.Tasklists.insert({ title });
    return { id: list3.id, title: list3.title || title };
  }
  function patchGoogleTask(listId, taskId, input) {
    const patch = { title: input.title, due: gtaskDue(input.due) || null };
    Tasks.Tasks.patch(patch, listId, taskId);
  }

  function pushLinkedDone(task, done) {
    const link = parseGtaskSourceId(task.sourceId);
    if (!link) return "not-linked";
    if (!ownsLinkedTask(task.tasksAccount, tasksAccount())) return "other-account";
    try {
      setGoogleDone(link.listId, link.taskId, done);
      return "pushed";
    } catch (e) {
      console.warn(`Google Task non mise \xE0 jour pour ${task.id} : ${e}`);
      return "failed";
    }
  }
  function removeLinkedTasks(tasks) {
    const account = tasksAccount();
    const out = { deleted: 0, left: [] };
    tasks.forEach((t) => {
      const link = parseGtaskSourceId(t.sourceId);
      if (!link) return;
      const left = (reason) => out.left.push({ id: t.id, title: t.title, tasksAccount: t.tasksAccount || "", reason });
      if (!ownsLinkedTask(t.tasksAccount, account)) return left("other-account");
      try {
        removeGoogleTask(link.listId, link.taskId);
        out.deleted++;
      } catch (e) {
        console.warn(`Google Task non supprim\xE9e pour ${t.id} : ${e}`);
        left("failed");
      }
    });
    return out;
  }

  function occurrenceLite(t) {
    const untouched = String(t.state || "").trim().toLowerCase() === "not started" && !(Number(t.progress) > 0);
    return { id: t.id, title: t.title, start: t.start || "", end: t.end || "", untouched, mark: isOccurrenceMark(t.recurrence) ? t.recurrence : null };
  }
  function occurrenceOf(series, occ, order, by) {
    return {
      parentId: series.id,
      title: occ.title,
      description: series.description || "",
      state: "Not started",
      priority: series.priority,
      owner: series.owner,
      ownerPeople: series.ownerPeople,
      tags: (series.tags || []).slice(),
      inPlanning: !!series.inPlanning,
      start: occ.start,
      end: occ.end,
      due: occ.end,
      progress: null,
      order,
      dependencies: [],
      milestone: false,
      locked: "",
      type: series.type || "",
      frequency: "",
      recurrence: { series: series.id, n: occ.n },
      source: "",
      sourceId: "",
      sourceUrl: "",
      tasksAccount: "",
      links: series.links || "",
      customFields: series.customFields ? { ...series.customFields } : null,
      template: false,
      activeFields: (series.activeFields || []).slice(),
      createdBy: by,
      updatedBy: by,
      status: "active"
    };
  }

  var fieldId = () => "F-" + Utilities.getUuid().replace(/-/g, "").slice(0, 10);
  function readFields(ss) {
    return parseFields(readRows(ss, FIELDS_SHEET, FIELDS_HEADERS));
  }
  function listFields(code) {
    return readFields(openProject(code).ss);
  }
  function changeFields(code, change) {
    const p = openProject(code);
    if (!canManage(p.role)) throw new Error("R\xE9serv\xE9 aux administrateurs de ce projet.");
    return withLock(p.entry.workbookId, () => {
      const next = change(readFields(p.ss));
      writeRows(p.ss, FIELDS_SHEET, FIELDS_HEADERS, next.map(fieldRow));
      refreshReadme(p.ss, p.entry);
      return next;
    });
  }
  function saveField(code, input) {
    return changeFields(code, (fields) => upsertField(fields, input || { name: "" }, fieldId));
  }
  function moveField2(code, id, delta) {
    return changeFields(code, (fields) => moveField(fields, String(id || ""), Number(delta) || 0));
  }
  function deleteField(code, id) {
    return changeFields(code, (fields) => fields.filter((f) => f.id !== id));
  }

  function branchOf(rows, rootId) {
    const live = rows.filter((r) => r.status !== "deleted");
    const root = live.find((r) => r.id === rootId);
    if (!root) return [];
    const out = [];
    const walk = (t) => {
      out.push(t);
      live.filter((k) => k.parentId === t.id && !isOccurrenceMark(k.recurrence)).sort((a, b) => Number(a.order || 0) - Number(b.order || 0)).forEach(walk);
    };
    walk(root);
    return out;
  }
  function branchHeight(branch) {
    if (!branch.length) return 0;
    const depth = { [branch[0].id]: 1 };
    branch.slice(1).forEach((t) => {
      depth[t.id] = (depth[t.parentId] || 1) + 1;
    });
    return Math.max(...branch.map((t) => depth[t.id]));
  }
  function branchStart(branch) {
    const days2 = branch.map((t) => t.start || t.due || "").filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
    return days2[0] || "";
  }
  function fitsUnder(branch, parentDepth) {
    return parentDepth + branchHeight(branch) <= MAX_DEPTH;
  }
  function copyChildren(branch, opts) {
    const copy = copyBranch(branch, opts);
    if (copy.length < 2) return [];
    const rootId = copy[0].id;
    let rank = opts.order;
    return copy.slice(1).map((t) => t.parentId === rootId ? { ...t, parentId: opts.parentId, order: rank++ } : t);
  }
  function childrenHeight(branch) {
    return Math.max(0, branchHeight(branch) - 1);
  }
  function copyBranch(branch, opts) {
    if (!branch.length) return [];
    const ids = {};
    branch.forEach((t) => {
      ids[t.id] = opts.newId();
    });
    const anchor = branchStart(branch);
    const cal = opts.cal;
    const delta = opts.start && anchor ? cal.startIdx(opts.start) - cal.startIdx(anchor) : 0;
    const asStart = (d) => d && delta ? cal.fromIdx(cal.startIdx(d) + delta) : d || "";
    const asEnd = (d) => d && delta ? cal.fromIdx(cal.endIdx(d) + delta) : d || "";
    return branch.map((t, i) => ({
      id: ids[t.id],
      parentId: i === 0 ? opts.parentId : ids[t.parentId],
      title: t.title,
      description: t.description || "",
      state: "Not started",
      priority: t.priority,
      owner: t.owner,
      ownerPeople: t.ownerPeople,
      tags: (t.tags || []).slice(),
      inPlanning: !!t.inPlanning,
      start: asStart(t.start),
      end: asEnd(t.end),
      due: asEnd(t.due),
      progress: null,
      order: i === 0 ? opts.order : t.order,
      dependencies: parseDeps(t.dependencies).filter((d) => ids[d.id]).map((d) => formatDep({ ...d, id: ids[d.id] })),
      milestone: !!t.milestone,
      locked: t.locked || "",
      type: t.type || "",
      frequency: "",
      recurrence: null,
      source: "",
      sourceId: "",
      sourceUrl: "",
      tasksAccount: "",
      links: t.links || "",
      customFields: t.customFields ? { ...t.customFields } : null,
      activeFields: (t.activeFields || []).slice(),
      template: opts.template,
      createdBy: opts.by,
      updatedBy: opts.by,
      status: "active"
    }));
  }

  var shortId = (prefix) => prefix + "-" + Utilities.getUuid().replace(/-/g, "").slice(0, 10);
  function inTemplates(space) {
    return space === "templates";
  }
  var TaskRepository = class extends SheetRepository {
    constructor(workbookId, templates = false) {
      super(workbookId, TASKS_SHEET, TASKS_SCHEMA, () => shortId("T"));
      this.templates = templates;
    }
    /**
     * Tâches du projet, sans les modèles : aucune vue, synchro ni calcul ne les
     * voit (model/templates.ts). Ouvert sur l'espace des modèles, l'inverse.
     */
    findAll(includeDeleted = false) {
      return super.findAll(includeDeleted).filter((t) => !!t.template === this.templates).map(withIsoDates);
    }
    findAllBackfilled(includeDeleted = false) {
      return super.findAllBackfilled(includeDeleted).filter((t) => !!t.template === this.templates);
    }
    /** Lignes des modèles seulement, quel que soit l'espace ouvert. */
    findTemplates() {
      return super.findAll(false).filter((t) => !!t.template).map(withIsoDates);
    }
    updateMany(patches) {
      return super.updateMany(patches).map(withIsoDates);
    }
  };
  function withIsoDates(t) {
    return { ...t, start: normalizeDueDate(t.start), end: normalizeDueDate(t.end), due: normalizeDueDate(t.due) };
  }
  function tasksRepo(workbookId, templates = false) {
    return new TaskRepository(workbookId, templates);
  }
  function activityRepo(workbookId) {
    return new SheetRepository(workbookId, ACTIVITY_SHEET, ACTIVITY_SCHEMA, () => shortId("A"));
  }
  function fieldsPatch(input, current, fields) {
    if (!input.fields) return {};
    const merged = mergeValues(fields(), readValues(current && current.customFields), input.fields);
    return { customFields: Object.keys(merged).length ? merged : null };
  }
  function editable(code) {
    const p = openProject(code);
    if (!canEdit(p.role)) throw new Error("Lecture seule : tu es lecteur de ce projet.");
    return { p, workbookId: p.entry.workbookId, ss: p.ss, cal: calendarOf(p) };
  }
  function notifyNewOwners(p, before, task) {
    const self = me();
    const added = addedOwners(before, ownersOf(task), self);
    const out = { sent: [], unsent: [] };
    if (!added.length) return out;
    const url = appUrl();
    const names = (list3) => list3.map((person) => person.name || person.email);
    if (mailAuthorizationUrl()) return { sent: [], unsent: names(added), authError: mailAuthError(url).message };
    const byUser = p.users.find((u) => u.email === self);
    const byName = byUser && byUser.name || self;
    added.forEach((person, i) => {
      if (out.authError) return;
      try {
        sendAssignment({
          to: person.email,
          byName,
          projectCode: p.entry.code,
          projectName: p.entry.name,
          taskId: task.id,
          title: task.title,
          due: task.due || task.end || "",
          appUrl: url,
          hasAccess: projectRoleOf(person.email, p.users, p.members, p.domainRead) !== "none",
          projectColor: p.entry.color
        });
        out.sent.push(person.name || person.email);
      } catch (e) {
        if (isMailAuthError(e)) {
          out.authError = mailAuthError(url).message;
          out.unsent = names(added.slice(i));
        } else {
          console.warn(`E-mail \xE0 ${person.email} non envoy\xE9 : ${e.message}`);
        }
      }
    });
    return out;
  }
  function reportMails(res, mails) {
    if (mails.sent.length) res.notified = mails.sent;
    if (mails.authError) {
      res.unnotified = mails.unsent;
      res.mailAuthError = mails.authError;
    }
  }
  function readTags(ss) {
    return readRows(ss, TAGS_SHEET, TAGS_HEADERS).filter((r) => String(r[0] || "").trim()).map((r) => ({ id: String(r[0]).trim(), name: String(r[1] || "").trim(), color: String(r[2] || "").trim(), gmailLabelId: String(r[3] || "").trim() }));
  }
  function today() {
    return Utilities.formatDate(/* @__PURE__ */ new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  function getBoard(code, space) {
    const p = openProject(code);
    const project = info(p);
    const repo = tasksRepo(p.entry.workbookId, inTemplates(space));
    const tasks = repo.findAllBackfilled().map(toPayload);
    const tree = buildTree(tasks.map(toNode));
    const day = today();
    const rollups = {};
    tree.children.forEach((_kids, id) => {
      rollups[id] = rollup(tree, id, day);
    });
    return { project, tasks, tags: readTags(p.ss), templates: templateInfos(repo.findTemplates()), fields: readFields(p.ss), rollups, maxDepth: MAX_DEPTH, today: day };
  }
  function loadTree(repo) {
    const tasks = repo.findAll();
    return { tasks, tree: buildTree(tasks.map((t) => toNode(toPayload(t)))) };
  }
  function logChanges(workbookId, entries) {
    if (!entries.length) return;
    const at = (/* @__PURE__ */ new Date()).toISOString();
    const by = me();
    activityRepo(workbookId).insertMany(entries.map((e) => ({
      taskId: e.taskId,
      at,
      by,
      kind: "change",
      field: e.change.field,
      before: e.change.before,
      after: e.change.after,
      text: "",
      status: "active"
    })));
  }
  function applyPlanning(repo, tasks, changes, by) {
    if (!changes.length) return [];
    repo.updateMany(changes.map((c) => ({ id: c.id, inPlanning: c.inPlanning, updatedBy: by })));
    return changes.map((c) => {
      const before = tasks.find((t) => t.id === c.id);
      return { taskId: c.id, change: { field: "inPlanning", before: before && before.inPlanning ? "oui" : "non", after: c.inPlanning ? "oui" : "non" } };
    });
  }
  function createTask(code, input, space) {
    const { p, workbookId, ss, cal } = editable(code);
    const template = inTemplates(space);
    if (template && input.recurrence) throw new Error(NO_TEMPLATE_RECURRENCE);
    const saved = withLock(workbookId, () => {
      const repo = tasksRepo(workbookId, template);
      const { tasks, tree } = loadTree(repo);
      const parentId = String(input.parentId || "").trim();
      const parent = parentId ? tree.byId.get(parentId) : void 0;
      if (parentId && !parent) throw new Error("T\xE2che parente introuvable.");
      if (parent && depthOf(tree, parent.id) >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : \xAB ${parent.title} \xBB ne peut plus avoir de sous-t\xE2ches.`);
      const inPlanning = input.inPlanning !== void 0 ? !!input.inPlanning : defaultInPlanning(input.origin || "kanban", parent);
      const rule = input.recurrence ? seriesRule(input.recurrence, parent ? depthOf(tree, parent.id) + 1 : 1, !!input.milestone, cal) : null;
      const patch = withPlannedDeadline(withDurationDates(inputToPatch({ state: "Not started", priority: "", ...input, title: input.title }), input, void 0, tasks, inPlanning, cal), inPlanning);
      if (rule) Object.assign(patch, seriesPatch(rule, cal));
      Object.assign(patch, fieldsPatch(input, void 0, () => readFields(ss)));
      const parentEntity = parent ? tasks.find((t) => t.id === parent.id) : void 0;
      const siblings = parentId ? tree.children.get(parentId) || [] : tree.roots;
      const by = me();
      const created2 = repo.insert({
        ...patch,
        parentId,
        inPlanning,
        tags: patch.tags || (parentEntity ? parentEntity.tags || [] : []),
        order: patch.order !== void 0 ? patch.order : siblings.length,
        template,
        createdBy: by,
        updatedBy: by,
        status: "active"
      });
      const log = [{ taskId: created2.id, change: { field: "created", before: "", after: created2.title } }];
      if (parent && inPlanning) log.push(...applyPlanning(repo, tasks, planningChanges(tree, parent.id, true), by));
      if (rule) log.push(...applySeries(repo, created2, by, cal));
      const placed = created2.dependencies && created2.dependencies.length ? reschedule(repo, created2, true, by, cal) : { log: [], count: 0, self: void 0 };
      log.push(...placed.log);
      logChanges(workbookId, log);
      return placed.self ? { ...created2, start: placed.self.start, end: placed.self.end, due: placed.self.end } : created2;
    });
    const created = toPayload(saved);
    if (!template) reportMails(created, notifyNewOwners(p, [], saved));
    return created;
  }
  function updateTask(code, id, input, space) {
    const { p, workbookId, ss, cal } = editable(code);
    const template = inTemplates(space);
    if (template && input.recurrence) throw new Error(NO_TEMPLATE_RECURRENCE);
    let ownersBefore = [];
    let saved = null;
    const res = withLock(workbookId, () => {
      const repo = tasksRepo(workbookId, template);
      const current = repo.findById(id);
      if (!current || current.status === "deleted") throw new Error("T\xE2che introuvable.");
      ownersBefore = ownersOf(current);
      const { parentId: _p, inPlanning: _i, ...rest } = input;
      const planned = input.inPlanning !== void 0 ? !!input.inPlanning : !!current.inPlanning;
      const all = repo.findAll();
      const hasRecurrence = Object.prototype.hasOwnProperty.call(input, "recurrence");
      const rule = hasRecurrence && input.recurrence ? seriesRule(input.recurrence, depthFor(all, id), false, cal, current, all) : null;
      const patch = withPlannedDeadline(withDurationDates(inputToPatch(rest), input, current, all, planned, cal), planned);
      if (rule) Object.assign(patch, seriesPatch(rule, cal));
      else if (hasRecurrence && isSeriesRule(current.recurrence)) Object.assign(patch, { recurrence: null, frequency: "" });
      let fieldDefs = [];
      Object.assign(patch, fieldsPatch(input, current, () => fieldDefs = readFields(ss)));
      const start = patch.start !== void 0 ? patch.start : current.start;
      const end = patch.end !== void 0 ? patch.end : current.end;
      if (start && end && end < start) throw new Error("La fin ne peut pas pr\xE9c\xE9der le d\xE9but.");
      if (patch.dependencies) {
        patch.dependencies = normalizeDeps(patch.dependencies, id);
        const payloads = all.map(toPayload);
        const loop = patch.dependencies.map((t) => t.split(":")[0]).find((d) => wouldCycle(payloads, d, id));
        if (loop) throw new Error("Ce lien cr\xE9erait une boucle entre les t\xE2ches.");
        const before = new Set(depIds(current.dependencies));
        const family = depIds(patch.dependencies).find((d) => !before.has(d) && isRelative(all, d, id));
        if (family) throw new Error("Une t\xE2che ne peut pas d\xE9pendre de sa t\xE2che parente ni de ses sous-t\xE2ches.");
      }
      const linksBefore = (current.dependencies || []).join(",");
      const deps = patch.dependencies || current.dependencies || [];
      const moved = patch.start !== void 0 && !!patch.start && patch.start !== current.start;
      if (planned && moved && !isLocked({ ...current, ...patch }) && !all.some((t) => t.parentId === id && t.inPlanning)) {
        const kept = absorbMove(all.map(toPayload), id, start, end, deps, !!(patch.milestone !== void 0 ? patch.milestone : current.milestone), cal);
        if (kept) patch.dependencies = kept;
      }
      const by = me();
      const updated = repo.update(id, { ...patch, updatedBy: by });
      const log = trackedChanges(current, patch).map((change) => ({ taskId: id, change }));
      if (patch.customFields !== void 0) {
        valueChanges(fieldDefs, readValues(current.customFields), readValues(patch.customFields)).forEach((change) => log.push({ taskId: id, change }));
      }
      const datesChanged = updated.start !== current.start || updated.end !== current.end;
      const linksChanged = (updated.dependencies || []).join(",") !== linksBefore;
      const lockChanged = isLocked(current) !== isLocked(updated) || !!current.milestone !== !!updated.milestone;
      const pushed = datesChanged || linksChanged || lockChanged ? reschedule(repo, updated, true, by, cal) : { log: [], count: 0, self: void 0 };
      log.push(...pushed.log);
      if (pushed.self) Object.assign(updated, { start: pushed.self.start, end: pushed.self.end, due: pushed.self.end });
      const done = isDone(updated.state);
      if (done !== isDone(current.state)) pushLinkedDone(updated, done);
      if (rule) log.push(...applySeries(repo, updated, by, cal));
      logChanges(workbookId, log);
      const res2 = { task: toPayload(updated) };
      if (rule) res2.occurrences = repo.findAll().filter((t) => isOccurrenceMark(t.recurrence) && t.recurrence.series === id).length;
      if (pushed.count) res2.rescheduled = pushed.count;
      if (!template && Object.prototype.hasOwnProperty.call(input, "owners")) saved = updated;
      return res2;
    });
    if (saved) reportMails(res, notifyNewOwners(p, ownersBefore, saved));
    return res;
  }
  var NO_TEMPLATE_RECURRENCE = "Un mod\xE8le ne peut pas \xEAtre r\xE9current : rends r\xE9currente la carte cr\xE9\xE9e depuis lui.";
  function depthFor(all, id) {
    return depthOf(buildTree(all.map((t) => toNode(toPayload(t)))), id);
  }
  function seriesRule(input, depth, milestone, cal, current, all = []) {
    if (depth >= MAX_DEPTH) throw new Error(`Une t\xE2che r\xE9currente porte ses occurrences en sous-t\xE2ches : elle ne peut pas \xEAtre au dernier niveau (${MAX_DEPTH}e).`);
    if (milestone || current && current.milestone) throw new Error("Un jalon ne peut pas \xEAtre r\xE9current.");
    if (current && isOccurrenceMark(current.recurrence)) throw new Error("Une occurrence ne peut pas porter elle-m\xEAme une r\xE9currence.");
    if (current && !isSeriesRule(current.recurrence) && all.some((t) => t.parentId === current.id && t.status !== "deleted")) {
      throw new Error("Cette t\xE2che a d\xE9j\xE0 des sous-t\xE2ches : cr\xE9e plut\xF4t la t\xE2che r\xE9currente \xE0 c\xF4t\xE9.");
    }
    return normalizeRule(input, cal);
  }
  function seriesPatch(rule, cal) {
    const dates = occurrenceDates(rule, cal);
    const end = occurrenceEnd(dates[dates.length - 1], rule.duration, cal);
    return { recurrence: rule, frequency: rule.pattern, milestone: false, start: dates[0], end, due: end };
  }
  function applySeries(repo, series, by, cal) {
    const rule = series.recurrence;
    const kids = repo.findAll().filter((t) => t.parentId === series.id);
    const plan = planSeries(series.id, series.title, rule, kids.map(occurrenceLite), cal);
    const log = [];
    if (plan.remove.length) {
      repo.updateMany(plan.remove.map((id) => ({ id, status: "deleted", updatedBy: by })));
      removeLinkedTasks(kids.filter((k) => plan.remove.indexOf(k.id) >= 0));
      plan.remove.forEach((id) => log.push({ taskId: id, change: { field: "deleted", before: "", after: "1" } }));
    }
    if (plan.refresh.length) {
      repo.updateMany(plan.refresh.map((r) => ({
        id: r.id,
        title: r.title,
        recurrence: { series: series.id, n: r.n },
        owner: series.owner,
        ownerPeople: series.ownerPeople,
        tags: (series.tags || []).slice(),
        priority: series.priority,
        type: series.type || "",
        inPlanning: !!series.inPlanning,
        updatedBy: by
      })));
    }
    if (plan.create.length) {
      repo.insertMany(plan.create.map((c) => occurrenceOf(series, c, c.n - 1, by))).forEach((t) => log.push({ taskId: t.id, change: { field: "created", before: "", after: t.title } }));
    }
    return log;
  }
  function withDurationDates(patch, input, current, all, planned, cal) {
    const merged = { ...current || {}, ...patch };
    const days2 = merged.milestone ? 1 : Math.round(Number(input.duration));
    if (!planned || !(days2 >= 1) || merged.start) return patch;
    if (current && all.some((t) => t.parentId === current.id && t.inPlanning && t.status !== "deleted")) return patch;
    const others = all.filter((t) => t.status !== "deleted" && (!current || t.id !== current.id)).map(toPayload);
    return { ...patch, ...placeByDuration(others, merged.dependencies || [], days2, today(), !!merged.milestone, cal) };
  }
  function reschedule(repo, task, includeSelf, by, cal) {
    if (!task.inPlanning) return { log: [], count: 0 };
    const all = repo.findAll();
    const moves = cascade(all.map(toPayload), [task.id], includeSelf, cal);
    if (!moves.length) return { log: [], count: 0 };
    const byId = new Map(all.map((t) => [t.id, t]));
    repo.updateMany(moves.map((m) => ({ id: m.id, start: m.start, end: m.end, due: m.end, updatedBy: by })));
    const log = [];
    moves.forEach((m) => {
      const old = byId.get(m.id);
      trackedChanges(old, { start: m.start, end: m.end }).forEach((change) => log.push({ taskId: m.id, change }));
    });
    return { log, count: moves.filter((m) => m.id !== task.id).length, self: moves.find((m) => m.id === task.id) };
  }
  function moveTask(code, id, newParentId, order, space) {
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId, inTemplates(space));
      const { tasks, tree } = loadTree(repo);
      const target = String(newParentId || "").trim();
      const check = canMove(tree, id, target);
      if (!check.ok) {
        throw new Error({
          self: "Une t\xE2che ne peut pas \xEAtre son propre parent.",
          descendant: "Impossible de d\xE9placer une t\xE2che sous l'une de ses sous-t\xE2ches.",
          depth: `${MAX_DEPTH} niveaux au plus : ce d\xE9placement en ferait un de trop.`,
          unknown: "T\xE2che introuvable."
        }[check.reason]);
      }
      const by = me();
      const current = tasks.find((t) => t.id === id);
      const patch = { parentId: target, updatedBy: by };
      if (order !== void 0 && order !== null) patch.order = Number(order);
      repo.update(id, patch);
      const log = [{ taskId: id, change: { field: "parentId", before: current.parentId || "", after: target } }].filter((l) => l.change.before !== l.change.after);
      if (target && current.inPlanning) {
        const moved = buildTree(tasks.map((t) => toNode(toPayload(t.id === id ? { ...t, parentId: target } : t))));
        log.push(...applyPlanning(repo, tasks, planningChanges(moved, target, true), by));
      }
      logChanges(workbookId, log);
      return repo.findAll().map(toPayload);
    });
  }
  function setInPlanning(code, id, value, space) {
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId, inTemplates(space));
      const { tasks, tree } = loadTree(repo);
      const changes = planningChanges(tree, id, !!value);
      const series = tasks.find((t) => t.id === id);
      if (value && series && isSeriesRule(series.recurrence)) {
        tasks.filter((t) => t.parentId === id && !t.inPlanning && isOccurrenceMark(t.recurrence)).forEach((t) => changes.push({ id: t.id, inPlanning: true }));
      }
      logChanges(workbookId, applyPlanning(repo, tasks, changes, me()));
      const ids = changes.map((c) => c.id);
      return repo.findAll().filter((t) => ids.indexOf(t.id) >= 0).map(toPayload);
    });
  }
  function deleteTask(code, id, keepGoogle = false, space) {
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId, inTemplates(space));
      const { tasks, tree } = loadTree(repo);
      if (!tree.byId.has(id)) throw new Error("T\xE2che introuvable.");
      const ids = [id].concat(descendants(tree, id).map((d) => d.id));
      const by = me();
      repo.updateMany(ids.map((x) => ({ id: x, status: "deleted", updatedBy: by })));
      logChanges(workbookId, [{ taskId: id, change: { field: "deleted", before: "", after: String(ids.length) } }]);
      if (keepGoogle) return { ids, googleTasksDeleted: 0, googleTasksLeft: [] };
      const google = removeLinkedTasks(tasks.filter((t) => ids.indexOf(t.id) >= 0));
      return { ids, googleTasksDeleted: google.deleted, googleTasksLeft: google.left };
    });
  }
  function listActivity(code, taskId) {
    const p = openProject(code);
    return sortActivity(activityRepo(p.entry.workbookId).findBy((a) => a.taskId === taskId).map(toItem));
  }
  function listSlipFacts(code, since, until) {
    const p = openProject(code);
    return slipFacts(activityRepo(p.entry.workbookId).findAll().map(toItem), String(since || ""), String(until || ""), (/* @__PURE__ */ new Date()).toISOString());
  }
  function addComment(code, taskId, text, space) {
    const body = String(text || "").trim();
    if (!body) throw new Error("Le commentaire est vide.");
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      if (!tasksRepo(workbookId, inTemplates(space)).findById(taskId)) throw new Error("T\xE2che introuvable.");
      const entry = activityRepo(workbookId).insert({
        taskId,
        at: (/* @__PURE__ */ new Date()).toISOString(),
        by: me(),
        kind: "comment",
        field: "",
        before: "",
        after: "",
        text: body,
        status: "active"
      });
      return toItem(entry);
    });
  }
  function ownComment(repo, id) {
    const entry = repo.findById(id);
    if (!entry || entry.status === "deleted" || entry.kind !== "comment") throw new Error("Commentaire introuvable.");
    if (String(entry.by || "").toLowerCase() !== me()) throw new Error("Seul l'auteur peut modifier ou supprimer ce commentaire.");
    return entry;
  }
  function editComment(code, id, text) {
    const body = String(text || "").trim();
    if (!body) throw new Error("Le commentaire est vide.");
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = activityRepo(workbookId);
      ownComment(repo, id);
      return toItem(repo.update(id, { text: body }));
    });
  }
  function deleteComment(code, id) {
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = activityRepo(workbookId);
      ownComment(repo, id);
      repo.softDelete(id);
      return id;
    });
  }
  function listTags(code) {
    return readTags(openProject(code).ss);
  }
  function saveTag(code, input) {
    const name = String(input.name || "").trim();
    if (!name) throw new Error("Donne un nom au tag.");
    const { p, ss } = editable(code);
    return withLock(ss.getId(), () => {
      const tags = readTags(ss);
      if (tags.some((t) => t.name.toLowerCase() === name.toLowerCase() && t.id !== input.id)) throw new Error(`Le tag \xAB ${name} \xBB existe d\xE9j\xE0.`);
      const i = input.id ? tags.findIndex((t) => t.id === input.id) : -1;
      const value = { id: i >= 0 ? tags[i].id : shortId("G"), name, color: String(input.color || "").trim(), gmailLabelId: i >= 0 ? tags[i].gmailLabelId : "" };
      if (i >= 0) tags[i] = value;
      else tags.push(value);
      writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map((t) => [t.id, t.name, t.color, t.gmailLabelId]));
      refreshReadme(ss, p.entry);
      return tags;
    });
  }
  function deleteTag(code, id) {
    const { p, ss } = editable(code);
    return withLock(ss.getId(), () => {
      const tags = readTags(ss).filter((t) => t.id !== id);
      writeRows(ss, TAGS_SHEET, TAGS_HEADERS, tags.map((t) => [t.id, t.name, t.color, t.gmailLabelId]));
      refreshReadme(ss, p.entry);
      return tags;
    });
  }
  function templateInfos(rows) {
    return rows.filter((t) => !t.parentId).sort((a, b) => Number(a.order || 0) - Number(b.order || 0)).map((t) => {
      const branch = branchOf(rows, t.id);
      return { id: t.id, title: t.title, count: branch.length, start: branchStart(branch), task: toPayload(t) };
    });
  }
  function listTemplates(code) {
    return templateInfos(tasksRepo(openProject(code).entry.workbookId).findTemplates());
  }
  function saveAsTemplate(code, taskId) {
    const { workbookId, cal } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const branch = branchOf(repo.findAll(), String(taskId || ""));
      if (!branch.length) throw new Error("T\xE2che introuvable.");
      const templates = repo.findTemplates();
      const by = me();
      repo.insertManyWithId(copyBranch(branch, {
        parentId: "",
        template: true,
        order: templates.filter((t) => !t.parentId).length,
        by,
        newId: () => shortId("T"),
        cal
      }));
      return templateInfos(repo.findTemplates());
    });
  }
  function replaceTemplate(code, templateId, taskId) {
    const { workbookId, cal } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const old = branchOf(repo.findTemplates(), String(templateId || ""));
      if (!old.length || old[0].parentId) throw new Error("Mod\xE8le introuvable.");
      const branch = branchOf(repo.findAll(), String(taskId || ""));
      if (!branch.length) throw new Error("T\xE2che introuvable.");
      const by = me();
      repo.updateMany(old.map((t) => ({ id: t.id, status: "deleted", updatedBy: by })));
      const rows = copyBranch(branch, { parentId: "", template: true, order: Number(old[0].order || 0), by, newId: () => shortId("T"), cal });
      rows[0].title = old[0].title;
      repo.insertManyWithId(rows);
      return templateInfos(repo.findTemplates());
    });
  }
  function applyTemplate(code, templateId, taskId) {
    const { workbookId, cal } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const branch = branchOf(repo.findTemplates(), String(templateId || ""));
      if (!branch.length || branch[0].parentId) throw new Error("Mod\xE8le introuvable.");
      if (branch.length < 2) throw new Error("Ce mod\xE8le n'a pas de sous-t\xE2ches \xE0 ajouter.");
      const { tasks, tree } = loadTree(repo);
      const target = tree.byId.get(String(taskId || ""));
      if (!target) throw new Error("T\xE2che introuvable.");
      if (depthOf(tree, target.id) + childrenHeight(branch) > MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : les sous-t\xE2ches de ce mod\xE8le ne tiennent pas sous cette carte.`);
      const host = tasks.find((t) => t.id === target.id);
      const start = branchStart(branch) ? host.start || host.due || today() : "";
      const by = me();
      const created = repo.insertManyWithId(copyChildren(branch, {
        parentId: target.id,
        template: false,
        order: (tree.children.get(target.id) || []).length,
        by,
        newId: () => shortId("T"),
        cal,
        start
      }));
      const log = created.map((t) => ({ taskId: t.id, change: { field: "created", before: "", after: t.title } }));
      if (created.some((t) => t.parentId === target.id && t.inPlanning)) {
        const after = buildTree(tasks.concat(created).map((t) => toNode(toPayload(t))));
        log.push(...applyPlanning(repo, tasks, planningChanges(after, target.id, true), by));
      }
      logChanges(workbookId, log);
      const ids = new Set(created.map((t) => t.id).concat(log.filter((l) => l.change.field === "inPlanning").map((l) => l.taskId)));
      return repo.findAll().filter((t) => ids.has(t.id)).map(toPayload);
    });
  }
  function createTemplate(code, input) {
    const { workbookId, ss } = editable(code);
    const title = String(input && input.title || "").trim();
    if (!title) throw new Error("Titre obligatoire.");
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const templates = repo.findTemplates();
      const patch = inputToPatch({ state: "Not started", priority: "", ...input, title });
      Object.assign(patch, fieldsPatch(input, void 0, () => readFields(ss)));
      const by = me();
      repo.insertManyWithId([{
        ...patch,
        id: shortId("T"),
        parentId: "",
        state: "Not started",
        progress: null,
        inPlanning: !!input.inPlanning,
        tags: patch.tags || [],
        order: templates.filter((t) => !t.parentId).length,
        dependencies: [],
        recurrence: null,
        template: true,
        createdBy: by,
        updatedBy: by,
        status: "active"
      }]);
      return templateInfos(repo.findTemplates());
    });
  }
  function createFromTemplate(code, templateId, input) {
    const { workbookId, cal } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const branch = branchOf(repo.findTemplates(), String(templateId || ""));
      if (!branch.length || branch[0].parentId) throw new Error("Mod\xE8le introuvable.");
      const { tasks, tree } = loadTree(repo);
      const parentId = String(input && input.parentId || "").trim();
      if (parentId && !tree.byId.get(parentId)) throw new Error("T\xE2che parente introuvable.");
      if (!fitsUnder(branch, parentId ? depthOf(tree, parentId) : 0)) throw new Error(`${MAX_DEPTH} niveaux au plus : ce mod\xE8le ne tient pas sous cette t\xE2che.`);
      const start = normalizeDueDate(input && input.start || "");
      const by = me();
      const siblings = parentId ? tree.children.get(parentId) || [] : tree.roots;
      const created = repo.insertManyWithId(copyBranch(branch, {
        parentId,
        template: false,
        order: siblings.length,
        by,
        newId: () => shortId("T"),
        cal,
        start: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : ""
      }));
      const log = created.map((t) => ({ taskId: t.id, change: { field: "created", before: "", after: t.title } }));
      if (parentId && created[0].inPlanning) {
        const after = buildTree(tasks.concat(created).map((t) => toNode(toPayload(t))));
        log.push(...applyPlanning(repo, tasks, planningChanges(after, parentId, true), by));
      }
      logChanges(workbookId, log);
      const ids = new Set(created.map((t) => t.id).concat(log.filter((l) => l.change.field === "inPlanning").map((l) => l.taskId)));
      const rootId = created[0].id;
      return repo.findAll().filter((t) => ids.has(t.id)).sort((a, b) => Number(b.id === rootId) - Number(a.id === rootId)).map(toPayload);
    });
  }
  function deleteTemplate(code, templateId) {
    const { workbookId } = editable(code);
    return withLock(workbookId, () => {
      const repo = tasksRepo(workbookId);
      const branch = branchOf(repo.findTemplates(), String(templateId || ""));
      if (!branch.length) throw new Error("Mod\xE8le introuvable.");
      repo.updateMany(branch.map((t) => ({ id: t.id, status: "deleted", updatedBy: me() })));
      return templateInfos(repo.findTemplates());
    });
  }

  function readVersions(ss) {
    const tz = Session.getScriptTimeZone();
    const rows = readRows(ss, VERSIONS_SHEET, VERSIONS_HEADERS).map((r) => r.map((v) => v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss") : v));
    return parseVersions(rows);
  }
  function listVersions(code) {
    return readVersions(openProject(code).ss).versions;
  }
  function getVersion(code, versionId) {
    const { versions, tasksByVersion } = readVersions(openProject(code).ss);
    const version = versions.find((v) => v.id === versionId);
    if (!version) throw new Error(`Version ${versionId} introuvable.`);
    return { version, tasks: tasksByVersion[version.id] || [] };
  }
  function freezeVersion(code, input) {
    const p = openProject(code);
    if (!canEdit(p.role)) throw new Error("Lecture seule : tu es lecteur de ce projet.");
    return withLock(p.entry.workbookId, () => {
      const tasks = tasksRepo(p.entry.workbookId).findAll().map(toPayload);
      const day = today();
      const snapshot = plannedSnapshot(tasks, buildTree(tasks.map(toNode)), day);
      if (!snapshot.length) throw new Error("Rien \xE0 figer : aucune t\xE2che au planning.");
      const { versions } = readVersions(p.ss);
      const id = nextVersionId(versions.map((v) => v.id));
      const last = versions[versions.length - 1];
      const now = /* @__PURE__ */ new Date();
      const tz = Session.getScriptTimeZone();
      const version = {
        id,
        name: String(input && input.name || "").trim() || id + " \u2014 " + day,
        parentId: input && input.parentId !== void 0 ? String(input.parentId) : last ? last.id : "",
        frozenAt: Utilities.formatDate(now, tz, "yyyy-MM-dd'T'HH:mm:ss"),
        frozenBy: me(),
        note: String(input && input.note || "").trim()
      };
      const rows = buildVersionRows(version, snapshot);
      const sheet = ensureSheet(p.ss, VERSIONS_SHEET, VERSIONS_HEADERS);
      const actual = readHeaders(p.ss, VERSIONS_SHEET) || VERSIONS_HEADERS;
      const idx = VERSIONS_HEADERS.map((h) => actual.indexOf(h));
      const width = actual.length;
      const aligned = rows.map((r) => {
        const out = new Array(width).fill("");
        idx.forEach((i, k) => {
          if (i >= 0) out[i] = r[k];
        });
        return out;
      });
      const range = sheet.getRange(sheet.getLastRow() + 1, 1, aligned.length, width);
      range.setNumberFormat("@");
      range.setValues(aligned);
      return Object.assign(version, { taskCount: rows.length });
    });
  }

  function normalizeView(value) {
    const v = String(value || "").trim().toLowerCase();
    if (v === "gantt") return "gantt";
    if (v === "kanban") return "kanban";
    if (v === "graphe" || v === "network" || v === "graph") return "network";
    if (v === "tableau" || v === "dashboard" || v === "tableau-de-bord") return "dashboard";
    return "";
  }
  var ZOOMS = {
    jour: "day",
    day: "day",
    semaine: "week",
    week: "week",
    mois: "month",
    month: "month",
    trimestre: "quarter",
    quarter: "quarter",
    annee: "year",
    "ann\xE9e": "year",
    an: "year",
    year: "year"
  };
  function normalizeZoom(value) {
    return ZOOMS[String(value || "").trim().toLowerCase()] || "";
  }
  function normalizeLevel(value) {
    const v = String(value === void 0 || value === null ? "" : value).trim().toLowerCase();
    if (v === "tous" || v === "all") return 0;
    if (!/^\d+$/.test(v)) return null;
    return Math.min(Number(v), 6);
  }
  var COLORS = {
    lot: "lot",
    tag: "tag",
    tags: "tag",
    porteur: "owner",
    owner: "owner",
    statut: "state",
    state: "state",
    status: "state",
    criticite: "priority",
    "criticit\xE9": "priority",
    priorite: "priority",
    "priorit\xE9": "priority",
    priority: "priority"
  };
  function normalizeColorBy(value) {
    return COLORS[String(value || "").trim().toLowerCase()] || "";
  }
  function normalizeFlag(value) {
    const v = String(value === void 0 || value === null ? "" : value).trim().toLowerCase();
    if (v === "1" || v === "true" || v === "oui" || v === "yes") return true;
    if (v === "0" || v === "false" || v === "non" || v === "no") return false;
    return null;
  }
  var MAX_ROWS = 20;
  var MAX_TEXT = 500;
  function shortText(v) {
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return typeof v === "string" ? v.slice(0, MAX_TEXT) : null;
  }
  function parseQueryRows(value) {
    let raw;
    try {
      raw = JSON.parse(String(value || "[]"));
    } catch (e) {
      return [];
    }
    if (!Array.isArray(raw)) return [];
    const rows = [];
    raw.slice(0, MAX_ROWS).forEach((r) => {
      if (!Array.isArray(r)) return;
      const [join, field, op, v, v2] = r;
      if (typeof field !== "string" || !/^(cf:)?[\w.-]{1,60}$/.test(field)) return;
      if (typeof op !== "string" || !/^\w{1,20}$/.test(op)) return;
      const val = Array.isArray(v) ? v.slice(0, 50).map(shortText).filter((x) => x !== null) : shortText(v === void 0 || v === null ? "" : v);
      if (val === null) return;
      rows.push({ join: join === "or" ? "or" : "and", field, op, value: val, value2: shortText(v2) || "" });
    });
    return rows;
  }

  var TASKS_TRIGGER_HANDLER = "onGoogleTasksTimer";
  var AUTO_SYNC_MINUTES = 30;
  var TRIGGER_MINUTES_KEY = "GTASKS_TRIGGER_MINUTES";
  function inSyncHours(weekday2, hour) {
    return weekday2 >= 1 && weekday2 <= 5 && hour >= 7 && hour < 20;
  }
  var OUT_LIST_TITLE = "MyAssistant";
  var OUT_LIST_KEY = "GTASKS_OUT_LIST";
  var DISMISSED_KEY = "GTASKS_DISMISSED";
  var MAX_DISMISSED = 500;
  var MAX_PUSH_PER_RUN = 100;
  var lite = (t) => ({
    id: t.id,
    sourceId: t.sourceId || "",
    done: isDone(t.state),
    updatedAt: t.updatedAt,
    sourceUrl: t.sourceUrl || "",
    deleted: t.status === "deleted",
    tasksAccount: t.tasksAccount || ""
  });
  var STATE_OPEN = "Not started";
  var NO_EDITABLE_PROJECT = "Google Tasks est r\xE9serv\xE9 aux \xE9diteurs : tu n'es \xE9diteur d'aucun projet.";
  function hasEditableProject(s3) {
    return s3.projects.some((p) => canEdit(p.role));
  }
  function editorSession() {
    const s3 = session();
    if (s3.setupError) throw new Error(s3.setupError);
    if (!hasEditableProject(s3)) throw new Error(NO_EDITABLE_PROJECT);
    return s3;
  }
  function loadContext(openOnly = false) {
    const account = tasksAccount();
    const s3 = editorSession();
    const errors = [];
    const opened = [];
    s3.projects.filter((p) => canEdit(p.role)).forEach((p) => {
      try {
        const project = openProject(p.code);
        if (canEdit(project.role)) opened.push(project);
      } catch (e) {
        errors.push(`${p.name} : ${e.message}`);
      }
    });
    const lists = readTaskLists();
    const matches = matchLists(lists, opened.map((p) => ({ code: p.entry.code, name: p.entry.name })));
    const rowsByCode = {};
    const full = {};
    Object.keys(matches.byList).forEach((id) => {
      full[id] = true;
    });
    opened.forEach((p) => {
      const rows = tasksRepo(p.entry.workbookId).findAll(true);
      rowsByCode[p.entry.code] = rows;
      rows.forEach((r) => {
        const link = parseGtaskSourceId(r.sourceId);
        if (link && r.status !== "deleted" && ownsLinkedTask(r.tasksAccount, account)) full[link.listId] = true;
      });
    });
    const google = [];
    lists.forEach((l) => {
      try {
        google.push(...readListTasks(l, openOnly || !full[l.id]));
      } catch (e) {
        errors.push(`Liste \xAB ${l.title} \xBB : ${e.message}`);
      }
    });
    return { account, opened, lists, matches, google, rowsByCode, errors };
  }
  function knownSourceIds(rowsByCode, except = "", which = "all") {
    const out = /* @__PURE__ */ new Set();
    Object.keys(rowsByCode).filter((c) => c !== except).forEach((c) => rowsByCode[c].forEach((r) => {
      if (!r.sourceId) return;
      if (which === "active" && r.status === "deleted") return;
      if (which === "deleted" && r.status !== "deleted") return;
      out.add(r.sourceId);
    }));
    return out;
  }
  function userProps() {
    return PropertiesService.getUserProperties();
  }
  function dismissedIds() {
    try {
      return new Set(JSON.parse(userProps().getProperty(DISMISSED_KEY) || "[]"));
    } catch {
      return /* @__PURE__ */ new Set();
    }
  }
  function outList(lists, create) {
    const saved = userProps().getProperty(OUT_LIST_KEY) || "";
    let list3 = lists.find((l) => l.id === saved) || lists.find((l) => l.title.trim().toLowerCase() === OUT_LIST_TITLE.toLowerCase()) || null;
    if (!list3 && create) {
      list3 = createTaskList(OUT_LIST_TITLE);
      lists.push(list3);
    }
    if (list3 && list3.id !== saved) userProps().setProperty(OUT_LIST_KEY, list3.id);
    return list3;
  }
  function pushRows(rows, account, day) {
    const parents = /* @__PURE__ */ new Set();
    rows.forEach((r) => {
      if (r.status !== "deleted" && r.parentId) parents.add(r.parentId);
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title || "",
      description: r.description || "",
      due: toPayload(r).due,
      done: isDone(r.state),
      deleted: r.status === "deleted",
      sourceId: r.sourceId || "",
      tasksAccount: r.tasksAccount || "",
      mine: ownersOf(r).some((o) => String(o.email || "").trim().toLowerCase() === account),
      hasChildren: parents.has(r.id),
      later: isOccurrenceMark(r.recurrence) && beyondPushHorizon(toPayload(r).due, day)
    }));
  }
  var writesRows = (plan) => plan.toCreate.length + plan.appUpdates.length + plan.urlUpdates.length + plan.accountUpdates.length > 0;
  function syncGoogleTasks() {
    const { account, opened, lists, matches, google, rowsByCode, errors } = loadContext();
    let out = outList(lists, false);
    const outListId = () => out ? out.id : "";
    let pushBudget = MAX_PUSH_PER_RUN;
    const taken = (except) => knownSourceIds(rowsByCode, except);
    const results = [];
    const imported = [];
    opened.forEach((p) => {
      const code = p.entry.code;
      const result = {
        code,
        name: p.entry.name,
        lists: matches.matched.filter((m) => m.code === code).map((m) => m.listTitle),
        created: 0,
        closedInApp: 0,
        reopenedInApp: 0,
        closedInGoogle: 0,
        reopenedInGoogle: 0,
        pushed: 0,
        updatedInGoogle: 0
      };
      const user = p.users.find((u) => u.email === account);
      const owner = { name: user && user.name || account, email: account };
      let googleUpdates = [];
      const planFor = (rows) => planProjectSync({ projectCode: code, account, tasks: google, byList: matches.byList, rows: rows.map(lite), elsewhere: taken(code), outListId: outListId() });
      try {
        const preview = planFor(rowsByCode[code] || []);
        if (!writesRows(preview)) googleUpdates = preview.googleUpdates;
        else withLock(p.entry.workbookId, () => {
          const repo = tasksRepo(p.entry.workbookId);
          const rows = repo.findAll(true);
          const plan = planFor(rows);
          const log = [];
          const roots = rows.filter((r) => r.status !== "deleted" && !r.parentId).length;
          const created = repo.insertMany(plan.toCreate.map((t, i) => importedTask(t, owner, roots + i)));
          created.forEach((t) => log.push({ taskId: t.id, change: { field: "created", before: "", after: t.title } }));
          const patches = {};
          const patchOf = (id) => patches[id] = patches[id] || { id, updatedBy: account };
          plan.appUpdates.forEach((u) => {
            const before = rows.find((r) => r.id === u.id);
            const state = u.done ? DONE : STATE_OPEN;
            patchOf(u.id).state = state;
            log.push({ taskId: u.id, change: { field: "state", before: before.state || "", after: state } });
          });
          plan.urlUpdates.forEach((u) => {
            patchOf(u.id).sourceUrl = u.sourceUrl;
          });
          plan.accountUpdates.forEach((id) => {
            patchOf(id).tasksAccount = account;
          });
          const list3 = Object.keys(patches).map((id) => patches[id]);
          if (list3.length) repo.updateMany(list3);
          const closed = plan.appUpdates.filter((u) => u.done).map((u) => u.id);
          logChanges(p.entry.workbookId, log);
          rowsByCode[code] = rows.concat(created);
          googleUpdates = plan.googleUpdates;
          result.created = created.length;
          created.forEach((t) => imported.push({ code, projectName: p.entry.name, id: t.id, title: t.title }));
          result.closedInApp = closed.length;
          result.reopenedInApp = plan.appUpdates.length - closed.length;
        });
      } catch (e) {
        errors.push(`${p.entry.name} : ${e.message}`);
      }
      googleUpdates.forEach((u) => {
        try {
          setGoogleDone(u.listId, u.taskId, u.done);
          if (u.done) result.closedInGoogle++;
          else result.reopenedInGoogle++;
        } catch (e) {
          errors.push(`${p.entry.name} : t\xE2che Google non mise \xE0 jour (${e.message})`);
        }
      });
      pushProject(p, result);
      results.push(result);
    });
    function pushProject(p, result) {
      const code = p.entry.code;
      const rows = rowsByCode[code] || [];
      const plan = planPush({ code, account, outListId: outListId(), rows: pushRows(rows, account, today()), tasks: google });
      if (!plan.toInsert.length && !plan.toPatch.length) return;
      if (!out && plan.toInsert.length) {
        try {
          out = outList(lists, true);
        } catch (e) {
          errors.push(`Liste \xAB ${OUT_LIST_TITLE} \xBB non cr\xE9\xE9e (${e.message})`);
          return;
        }
      }
      const listId = outListId();
      plan.toPatch.forEach((u) => {
        try {
          patchGoogleTask(u.listId, u.taskId, u);
          result.updatedInGoogle++;
        } catch (e) {
          errors.push(`${p.entry.name} : t\xE2che Google non mise \xE0 jour (${e.message})`);
        }
      });
      const linked = [];
      plan.toInsert.slice(0, Math.max(pushBudget, 0)).forEach((t) => {
        try {
          const created = insertGoogleTask(listId, t);
          linked.push({ id: t.id, sourceId: gtaskSourceId(listId, created.id) });
        } catch (e) {
          errors.push(`${p.entry.name} : \xAB ${t.title} \xBB non envoy\xE9e dans Google Tasks (${e.message})`);
        }
      });
      pushBudget -= linked.length;
      if (!linked.length) return;
      try {
        withLock(p.entry.workbookId, () => {
          const repo = tasksRepo(p.entry.workbookId);
          const fresh = repo.findAll(true);
          const free = linked.filter((l) => {
            const row = fresh.find((r) => r.id === l.id);
            return row && !row.sourceId;
          });
          if (free.length) repo.updateMany(free.map((l) => ({ id: l.id, sourceId: l.sourceId, tasksAccount: account })));
          rowsByCode[code] = repo.findAll(true);
        });
        result.pushed += linked.length;
      } catch (e) {
        errors.push(`${p.entry.name} : ${e.message}`);
      }
    }
    const inbox = buildInbox(opened, google, matches, rowsByCode, []);
    const sum = (k) => results.reduce((n, r) => n + r[k], 0);
    return {
      account,
      projects: results,
      ignoredLists: matches.ignored,
      ambiguousLists: matches.ambiguous,
      created: sum("created"),
      closedInApp: sum("closedInApp"),
      reopenedInApp: sum("reopenedInApp"),
      closedInGoogle: sum("closedInGoogle"),
      reopenedInGoogle: sum("reopenedInGoogle"),
      pushed: sum("pushed"),
      updatedInGoogle: sum("updatedInGoogle"),
      inbox: inbox.tasks.length,
      inboxDetail: inbox,
      imported,
      errors
    };
  }
  function listInbox() {
    const { opened, google, matches, rowsByCode, errors } = loadContext(true);
    return buildInbox(opened, google, matches, rowsByCode, errors);
  }
  function buildInbox(opened, google, matches, rowsByCode, errors) {
    const account = tasksAccount();
    const outListId = userProps().getProperty(OUT_LIST_KEY) || "";
    const active = knownSourceIds(rowsByCode, "", "active");
    const removed = knownSourceIds(rowsByCode, "", "deleted");
    const tasks = inboxTasks(google, matches.byList, active, dismissedIds(), removed).map((t) => ({
      listId: t.listId,
      id: t.id,
      listTitle: t.listTitle,
      title: t.title,
      notes: t.notes,
      due: gtaskDueDate(t.due),
      sourceUrl: t.sourceUrl
    }));
    const projects = opened.map((p) => ({
      code: p.entry.code,
      name: p.entry.name,
      color: p.entry.color,
      lots: (rowsByCode[p.entry.code] || []).filter((r) => r.status !== "deleted" && !r.parentId && !isDone(r.state)).sort((a, b) => Number(a.order || 0) - Number(b.order || 0)).map((r) => ({ id: r.id, title: r.title })),
      targets: attachTargets(rowsByCode[p.entry.code] || [], account, outListId)
    }));
    return { tasks, projects, errors };
  }
  function attachTargets(rows, account, outListId) {
    const live = rows.filter((r) => r.status !== "deleted").sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    const byId = {};
    live.forEach((r) => {
      byId[r.id] = r;
    });
    const tree = buildTree(live.map((r) => ({ id: r.id, parentId: r.parentId || "", title: r.title, done: isDone(r.state) })));
    const out = [];
    const walk = (nodes, path) => nodes.forEach((n) => {
      const row = byId[n.id];
      if (n.done) return;
      if (attachableLink(row, account, outListId) !== "taken") out.push({ id: n.id, title: n.title, path: path.join(" \u203A ") });
      walk(tree.children.get(n.id) || [], path.concat(n.title));
    });
    walk(tree.roots, []);
    return out;
  }
  function inboxSource(listId, taskId, code) {
    const p = openProject(code);
    if (!canEdit(p.role)) throw new Error("Lecture seule : tu es lecteur de ce projet.");
    const list3 = readTaskLists().find((l) => l.id === listId);
    const task = list3 ? readListTasks(list3).find((t) => t.id === taskId) : void 0;
    if (!task) throw new Error("T\xE2che Google introuvable : elle a peut-\xEAtre \xE9t\xE9 supprim\xE9e.");
    if (task.completed) throw new Error("Cette t\xE2che est d\xE9j\xE0 termin\xE9e dans Google Tasks.");
    return { p, task };
  }
  function fileInboxTask(listId, taskId, code, parentId) {
    const account = tasksAccount();
    const { p, task } = inboxSource(listId, taskId, code);
    const user = p.users.find((u) => u.email === account);
    const owner = { name: user && user.name || account, email: account };
    return withLock(p.entry.workbookId, () => {
      const repo = tasksRepo(p.entry.workbookId);
      const sourceId = gtaskSourceId(listId, taskId);
      if (repo.findAll(true).some((r) => r.sourceId === sourceId && r.status !== "deleted")) throw new Error("Cette t\xE2che est d\xE9j\xE0 rang\xE9e dans ce projet.");
      const { tree } = loadTree(repo);
      const parent = String(parentId || "").trim();
      if (parent && !tree.byId.get(parent)) throw new Error("T\xE2che parente introuvable.");
      if (parent && depthOf(tree, parent) >= MAX_DEPTH) throw new Error(`${MAX_DEPTH} niveaux au plus : choisis une t\xE2che moins profonde.`);
      const siblings = parent ? tree.children.get(parent) || [] : tree.roots;
      const [created] = repo.insertMany([importedTask(task, owner, siblings.length, parent)]);
      logChanges(p.entry.workbookId, [{ taskId: created.id, change: { field: "created", before: "", after: created.title } }]);
      return toPayload(created);
    });
  }
  function attachInboxTask(listId, taskId, code, targetId) {
    const account = tasksAccount();
    const { p, task } = inboxSource(listId, taskId, code);
    const outListId = userProps().getProperty(OUT_LIST_KEY) || "";
    const sourceId = gtaskSourceId(listId, taskId);
    let replaced = null;
    const result = withLock(p.entry.workbookId, () => {
      const repo = tasksRepo(p.entry.workbookId);
      const rows = repo.findAll(true);
      if (rows.some((r) => r.sourceId === sourceId && r.status !== "deleted")) throw new Error("Cette t\xE2che est d\xE9j\xE0 rang\xE9e dans ce projet.");
      const target = rows.find((r) => r.id === targetId && r.status !== "deleted");
      if (!target) throw new Error("T\xE2che introuvable : elle a peut-\xEAtre \xE9t\xE9 supprim\xE9e.");
      if (isDone(target.state)) throw new Error("Cette t\xE2che est termin\xE9e : rouvre-la d'abord, ou range la t\xE2che Google comme nouvelle t\xE2che.");
      const how = attachableLink(target, account, outListId);
      if (how === "taken") throw new Error("Cette t\xE2che est d\xE9j\xE0 li\xE9e \xE0 une autre t\xE2che Google : range plut\xF4t celle-ci comme sous-t\xE2che.");
      if (how === "replace") replaced = parseGtaskSourceId(target.sourceId);
      const patch = { id: target.id, sourceId, tasksAccount: account, updatedBy: account };
      const log = [
        { taskId: target.id, change: { field: "gtaskLinked", before: "", after: task.title.trim() } }
      ];
      if (task.sourceUrl) patch.sourceUrl = task.sourceUrl;
      const due = gtaskDueDate(task.due);
      if (due && !target.inPlanning && !target.due) {
        patch.due = due;
        log.push({ taskId: target.id, change: { field: "due", before: "", after: due } });
      }
      const [updated] = repo.updateMany([patch]);
      logChanges(p.entry.workbookId, log);
      const notes = String(task.notes || "").trim();
      if (notes && String(target.description || "").indexOf(notes) < 0) addComment(p.entry.code, target.id, notes);
      return toPayload(updated || { ...target, ...patch });
    });
    const out = { task: result, replacedCopy: false, warnings: [] };
    const copy = replaced;
    if (copy) {
      try {
        removeGoogleTask(copy.listId, copy.taskId);
        out.replacedCopy = true;
      } catch (e) {
        out.warnings.push(`Copie dans \xAB ${OUT_LIST_TITLE} \xBB non supprim\xE9e (${e.message}) : supprime-la \xE0 la main.`);
      }
    }
    return out;
  }
  function dismissInboxTask(listId, taskId) {
    editorSession();
    const ids = Array.from(dismissedIds());
    const id = gtaskSourceId(listId, taskId);
    if (ids.indexOf(id) >= 0) return;
    ids.push(id);
    userProps().setProperty(DISMISSED_KEY, JSON.stringify(ids.slice(-MAX_DISMISSED)));
  }
  function syncGoogleTasksTrigger() {
    try {
      upgradeTrigger();
      const now = /* @__PURE__ */ new Date();
      const tz = Session.getScriptTimeZone();
      if (!inSyncHours(Number(Utilities.formatDate(now, tz, "u")), Number(Utilities.formatDate(now, tz, "H")))) return;
      const s3 = session();
      if (!s3.setupError && !hasEditableProject(s3)) {
        ownTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
        console.warn(`Synchro Google Tasks de ${s3.email} coup\xE9e : ${NO_EDITABLE_PROJECT}`);
        return;
      }
      const r = syncGoogleTasks();
      if (r.errors.length) console.warn(`Synchro Google Tasks de ${r.account} : ${r.errors.join(" ; ")}`);
    } catch (e) {
      console.error(`Synchro Google Tasks : ${e.message}`);
      throw e;
    }
  }
  function upgradeTrigger() {
    if (!ownTriggers().length || userProps().getProperty(TRIGGER_MINUTES_KEY) === String(AUTO_SYNC_MINUTES)) return;
    try {
      setTasksAutoSync(true);
    } catch {
    }
  }
  function ownTriggers() {
    return ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === TASKS_TRIGGER_HANDLER);
  }
  function getTasksAutoSync() {
    return ownTriggers().length > 0;
  }
  function setTasksAutoSync(enabled) {
    if (enabled) editorSession();
    ownTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
    if (enabled) {
      ScriptApp.newTrigger(TASKS_TRIGGER_HANDLER).timeBased().everyMinutes(AUTO_SYNC_MINUTES).create();
      userProps().setProperty(TRIGGER_MINUTES_KEY, String(AUTO_SYNC_MINUTES));
    }
    return getTasksAutoSync();
  }

  var BACKUP_TRIGGER_HANDLER = "onBackupTimer";
  var BACKUP_FOLDER_NAME = "MyAssistant_Sauvegardes";
  var MANIFEST_NAME = "backup.json";
  var DEFAULT_KEEP = 14;
  var MAX_KEEP = 90;
  var BACKUP_HOUR = 2;
  var TIME_BUDGET_MS = 4.5 * 60 * 1e3;
  var FOLDER_KEY = "BACKUP_FOLDER_ID";
  var KEEP_KEY = "BACKUP_KEEP";
  var OWNER_KEY = "BACKUP_OWNER";
  var LAST_KEY = "BACKUP_LAST";
  var RESTORED_SHEETS = PROJECT_SHEETS.map(([name]) => name).filter((n) => n !== MEMBERS_SHEET).concat(["_Meta"]);
  var props = () => PropertiesService.getScriptProperties();
  function normalizeKeep(value) {
    const n = Math.round(Number(value));
    return isFinite(n) && n >= 1 ? Math.min(n, MAX_KEEP) : DEFAULT_KEEP;
  }
  function keepCount() {
    return normalizeKeep(props().getProperty(KEEP_KEY) || DEFAULT_KEEP);
  }
  function ownTriggers2() {
    return ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === BACKUP_TRIGGER_HANDLER);
  }
  function backupFolder(centralId, create) {
    const id = props().getProperty(FOLDER_KEY);
    if (id) {
      try {
        const folder2 = DriveApp.getFolderById(id);
        if (!folder2.isTrashed()) return folder2;
      } catch {
      }
    }
    if (!create) return null;
    const parents = DriveApp.getFileById(centralId).getParents();
    const parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
    const same = parent.getFoldersByName(BACKUP_FOLDER_NAME);
    let folder = null;
    while (same.hasNext() && !folder) {
      const f = same.next();
      if (!f.isTrashed()) folder = f;
    }
    if (!folder) folder = parent.createFolder(BACKUP_FOLDER_NAME);
    props().setProperty(FOLDER_KEY, folder.getId());
    return folder;
  }
  function folderIdFrom(value) {
    const text = String(value || "").trim();
    const m = text.match(/\/folders\/([\w-]{10,})/) || text.match(/[?&]id=([\w-]{10,})/) || text.match(/^([\w-]{10,})$/);
    if (!m) throw new Error("Colle le lien d'un dossier Google Drive (https://drive.google.com/drive/folders/\u2026).");
    return m[1];
  }
  function setBackupFolder(link) {
    adminRegistry();
    if (!String(link || "").trim()) {
      props().setProperty(FOLDER_KEY, "");
      return getBackupStatus();
    }
    const id = folderIdFrom(link);
    let folder;
    try {
      folder = DriveApp.getFolderById(id);
      if (folder.isTrashed()) throw new Error("dans la corbeille");
    } catch {
      throw new Error("Ce dossier ne s'ouvre pas avec ton compte : v\xE9rifie le lien, ou qu'il t'est partag\xE9 en modification.");
    }
    props().setProperty(FOLDER_KEY, folder.getId());
    return getBackupStatus();
  }
  function setInfo(folder) {
    try {
      const d = JSON.parse(folder.getDescription() || "");
      return d && typeof d.at === "string" ? { at: d.at, complete: !!d.complete } : null;
    } catch {
      return null;
    }
  }
  function listSets(root) {
    const out = [];
    const it = root.getFolders();
    while (it.hasNext()) {
      const folder = it.next();
      if (folder.isTrashed()) continue;
      const info2 = setInfo(folder);
      if (info2) out.push({ folder, ...info2, i: out.length });
    }
    return out.sort((a, b) => a.at === b.at ? b.i - a.i : a.at < b.at ? 1 : -1);
  }
  function setsToPrune(sets, keep) {
    let complete = 0;
    const out = [];
    for (const s3 of sets) {
      if (complete >= keep) out.push(s3);
      else if (s3.complete) complete++;
    }
    return out;
  }
  function readManifest(folder) {
    const files = folder.getFilesByName(MANIFEST_NAME);
    if (!files.hasNext()) return null;
    try {
      return JSON.parse(files.next().getBlob().getDataAsString());
    } catch {
      return null;
    }
  }
  function stamp(d) {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
  }
  function runBackup() {
    const started = Date.now();
    const { centralId, centralName, registry } = adminRegistry();
    const root = backupFolder(centralId, true);
    const now = /* @__PURE__ */ new Date();
    const set = root.createFolder(stamp(now));
    const manifest = {
      at: now.toISOString(),
      by: me(),
      schemaVersion: SCHEMA_VERSION,
      complete: false,
      central: null,
      projects: [],
      errors: []
    };
    const copy = (id, name) => DriveApp.getFileById(id).makeCopy(name, set).getId();
    try {
      manifest.central = { id: centralId, name: centralName, copyId: copy(centralId, centralName) };
    } catch (e) {
      manifest.errors.push(`Classeur central : ${e.message}`);
    }
    registry.forEach((entry) => {
      if (Date.now() - started > TIME_BUDGET_MS) {
        manifest.errors.push(`${entry.code} : pas sauvegard\xE9, temps d'ex\xE9cution \xE9coul\xE9.`);
        return;
      }
      try {
        const name = DriveApp.getFileById(entry.workbookId).getName();
        manifest.projects.push({ code: entry.code, name: entry.name, workbookId: entry.workbookId, copyId: copy(entry.workbookId, name) });
      } catch (e) {
        manifest.errors.push(`${entry.code} : ${e.message}`);
      }
    });
    manifest.complete = !manifest.errors.length;
    set.createFile(MANIFEST_NAME, JSON.stringify(manifest, null, 1), "application/json");
    set.setDescription(JSON.stringify({ at: manifest.at, complete: manifest.complete }));
    setsToPrune(listSets(root), keepCount()).forEach((s3) => {
      try {
        s3.folder.setTrashed(true);
      } catch (e) {
        manifest.errors.push(`Ancienne sauvegarde non supprim\xE9e : ${e.message}`);
      }
    });
    const run = {
      at: manifest.at,
      by: manifest.by,
      complete: manifest.complete,
      copied: manifest.projects.length + (manifest.central ? 1 : 0),
      errors: manifest.errors,
      folderUrl: set.getUrl()
    };
    props().setProperty(LAST_KEY, JSON.stringify(run));
    return run;
  }
  function getBackupStatus() {
    const { centralId } = adminRegistry();
    const root = backupFolder(centralId, false);
    let last = null;
    try {
      last = JSON.parse(props().getProperty(LAST_KEY) || "null");
    } catch {
    }
    const sets = root ? listSets(root).map((s3) => {
      const m = readManifest(s3.folder);
      return {
        id: s3.folder.getId(),
        at: s3.at,
        url: s3.folder.getUrl(),
        complete: s3.complete,
        projects: m ? m.projects.map((p) => ({ code: p.code, name: p.name })) : []
      };
    }) : [];
    const owner = props().getProperty(OWNER_KEY) || "";
    return {
      owner,
      mine: !!owner && owner === me() && ownTriggers2().length > 0,
      keep: keepCount(),
      hour: BACKUP_HOUR,
      folderUrl: root ? root.getUrl() : "",
      folderName: root ? root.getName() : "",
      last,
      sets
    };
  }
  function setBackupSchedule(enabled, keep) {
    adminRegistry();
    if (keep !== void 0 && keep !== null && keep !== "") props().setProperty(KEEP_KEY, String(normalizeKeep(keep)));
    ownTriggers2().forEach((t) => ScriptApp.deleteTrigger(t));
    if (enabled) {
      ScriptApp.newTrigger(BACKUP_TRIGGER_HANDLER).timeBased().everyDays(1).atHour(BACKUP_HOUR).create();
      props().setProperty(OWNER_KEY, me());
    } else {
      props().setProperty(OWNER_KEY, "");
    }
    return getBackupStatus();
  }
  function backupTrigger() {
    if (props().getProperty(OWNER_KEY) !== me()) {
      ownTriggers2().forEach((t) => ScriptApp.deleteTrigger(t));
      return;
    }
    const run = runBackup();
    if (run.errors.length) throw new Error(`Sauvegarde incompl\xE8te : ${run.errors.join(" ; ")}`);
  }
  function copySheetContent(from, to, name) {
    const source = from.getSheetByName(name);
    let target = to.getSheetByName(name);
    if (!source) {
      if (target) target.clearContents();
      return;
    }
    if (!target) {
      target = to.insertSheet(name);
      if (source.isSheetHidden()) target.hideSheet();
    }
    target.clearContents();
    const rows = source.getLastRow();
    const cols = source.getLastColumn();
    if (!rows || !cols) return;
    const range = source.getRange(1, 1, rows, cols);
    target.getRange(1, 1, rows, cols).setNumberFormats(range.getNumberFormats()).setValues(range.getValues());
  }
  function restoreProject(codeValue, setId) {
    const code = String(codeValue || "").trim().toUpperCase();
    const { centralId, registry } = adminRegistry();
    const entry = registry.find((r) => r.code === code);
    if (!entry) throw new Error(`Projet \xAB ${code} \xBB inconnu.`);
    const root = backupFolder(centralId, false);
    let set = null;
    if (root) {
      try {
        set = DriveApp.getFolderById(String(setId || ""));
      } catch {
        set = null;
      }
    }
    const manifest = set ? readManifest(set) : null;
    if (!set || !manifest) throw new Error("Sauvegarde introuvable : recharge la liste des sauvegardes.");
    const saved = manifest.projects.find((p) => p.code === code);
    if (!saved) throw new Error(`Le projet \xAB ${code} \xBB n'est pas dans la sauvegarde du ${stamp(new Date(manifest.at))}.`);
    if (saved.workbookId !== entry.workbookId) throw new Error(`Cette sauvegarde vient d'un autre classeur que celui du projet \xAB ${code} \xBB aujourd'hui.`);
    return withLock(entry.workbookId, () => {
      const live = SpreadsheetApp.openById(entry.workbookId);
      const copy = SpreadsheetApp.openById(saved.copyId);
      const file = DriveApp.getFileById(entry.workbookId);
      const before = file.makeCopy(`${file.getName()} (avant restauration ${stamp(/* @__PURE__ */ new Date())})`, root);
      RESTORED_SHEETS.forEach((name) => copySheetContent(copy, live, name));
      const upgraded = readSchemaVersion(live) < SCHEMA_VERSION ? upgradeWorkbook(live, entry) : [];
      if (!upgraded.length) refreshReadme(live, entry);
      forgetProjectWorkbook(entry.workbookId);
      return { code, at: manifest.at, beforeUrl: before.getUrl(), upgraded };
    });
  }

  var helpCache = null;
  function helpParts() {
    if (!helpCache) {
      const langs = [["fr", String(help_default)], ["en", String(help_en_default)]];
      let doc = "";
      let toc = "";
      langs.forEach(([lang, md], i) => {
        const { html, sections } = renderMarkdown(md);
        const hidden = i ? " hidden" : "";
        doc += '<div data-help-lang="' + lang + '" lang="' + lang + '"' + hidden + ">" + html + "</div>";
        toc += '<div data-help-lang="' + lang + '"' + hidden + ">" + sections.map((s3) => '<a href="#' + s3.id + '" data-help-anchor="' + s3.id + '">' + s3.title.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</a>").join("") + "</div>";
      });
      helpCache = { doc, toc };
    }
    return helpCache;
  }
  var releasesCache = null;
  function releaseNotes() {
    if (!releasesCache) {
      const langs = [["fr", String(releases_default)], ["en", String(releases_en_default)]];
      const html = langs.map(([lang, md], i) => '<div data-help-lang="' + lang + '" lang="' + lang + '"' + (i ? " hidden" : "") + ">" + renderMarkdown(md).html + "</div>").join("");
      releasesCache = { html, latest: latestRelease(String(releases_default)) };
    }
    return releasesCache;
  }
  function withHelp(page) {
    const help = helpParts();
    return page.replace("/*__HELP_CSS__*/", () => String(help_default2)).replace("/*__HELP_TOC__*/", () => help.toc).replace("/*__HELP__*/", () => help.doc);
  }
  function doGet(e) {
    const params = e && e.parameter || {};
    const boot = {
      build: BUILD_INFO.sha,
      buildDate: BUILD_INFO.date,
      // Repère de la pastille « Nouveautés » : comparé à ce que le navigateur a déjà vu.
      releasesLatest: releaseNotes().latest,
      appUrl: ScriptApp.getService().getUrl(),
      project: String(params.projet || params.project || ""),
      // `&carte=<id>` ouvre cette carte (lien de l'e-mail envoyé à son nouveau responsable).
      card: String(params.carte || params.card || ""),
      // `?vue=gantt` ouvre sur cette vue ; `&embed=1` n'affiche qu'elle, en lecture, pour l'intégrer (Google Sites).
      view: normalizeView(params.vue || params.view),
      embed: params.embed === "1" || params.embed === "true",
      // Présentation du Gantt à l'ouverture (`&niveaux=2&zoom=mois`) ; ensuite, chacun règle la sienne.
      level: normalizeLevel(params.niveaux || params.levels),
      zoom: normalizeZoom(params.zoom),
      colorBy: normalizeColorBy(params.couleur || params.color),
      critical: normalizeFlag(params.critique || params.critical),
      grid: normalizeFlag(params.grille || params.grid),
      // Lien « Partager » : recherche et recherche avancée du projet ouvert par `?projet=`.
      search: String(params.recherche || params.search || "").slice(0, 200),
      query: parseQueryRows(params.filtres || params.filters)
    };
    const bootJs = () => "var BOOT = " + JSON.stringify(boot).replace(/</g, "\\u003c") + ";";
    if (params.page === "admin") {
      const admin = String(admin_default).replace("/*__CSS__*/", () => String(styles_default)).replace("/*__ADMIN_CSS__*/", () => String(admin_default2)).replace("/*__ADMIN_JS__*/", () => String(admin_default3)).replace("/*__BOOT__*/", bootJs);
      return HtmlService.createHtmlOutput(admin).setTitle("MyAssistant-Projects \xB7 Administration").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    if (params.page === "aide") {
      const help = withHelp(String(help_default3).replace("/*__CSS__*/", () => String(styles_default)));
      return HtmlService.createHtmlOutput(help).setTitle("MyAssistant-Projects \xB7 Aide").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }
    const page = withHelp(String(ui_default)).replace("/*__RELEASES__*/", () => releaseNotes().html).replace("/*__CSS__*/", () => String(styles_default)).replace("/*__GANTT_CSS__*/", () => String(gantt_default)).replace("/*__NETWORK_CSS__*/", () => String(network_default)).replace("/*__DASHBOARD_CSS__*/", () => String(dashboard_default)).replace("/*__GANTT_JS__*/", () => String(gantt_default2)).replace("/*__NETWORK_JS__*/", () => String(network_default2)).replace("/*__DASHBOARD_JS__*/", () => String(dashboard_default2)).replace("/*__JS__*/", () => String(client_default)).replace("/*__BOOT__*/", bootJs);
    return HtmlService.createHtmlOutput(page).setTitle("MyAssistant-Projects").addMetaTag("viewport", "width=device-width, initial-scale=1").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  var api = {
    getSession() {
      return session();
    },
    getCurrentUser() {
      return currentUser();
    },
    searchPeople(query) {
      return searchDirectory(query);
    },
    install(source) {
      return install(source);
    },
    getProject(code) {
      return getProject(code);
    },
    createProject(input) {
      return createProject(input);
    },
    saveProjectIdentity(code, input) {
      return saveProjectIdentity(code, input || {});
    },
    saveProjectSettings(code, input) {
      return saveProjectSettings(code, input || {});
    },
    getProjectDescription(code) {
      return getProjectDescription(code);
    },
    saveMember(code, input) {
      return saveMember(code, input);
    },
    deleteMember(code, email) {
      return deleteMember(code, email);
    },
    listUsers() {
      return listUsers();
    },
    saveUser(input) {
      return saveUser(input);
    },
    repairAccess() {
      return repairAccess();
    },
    checkWorkbooks(apply) {
      return checkWorkbooks(!!apply);
    },
    getBoard(code, space) {
      return getBoard(code, space);
    },
    createTask(code, input, space) {
      return createTask(code, input, space);
    },
    updateTask(code, id, input, space) {
      return updateTask(code, id, input, space);
    },
    moveTask(code, id, parentId, order, space) {
      return moveTask(code, id, parentId, order, space);
    },
    setInPlanning(code, id, value, space) {
      return setInPlanning(code, id, value, space);
    },
    deleteTask(code, id, keepGoogle, space) {
      return deleteTask(code, id, !!keepGoogle, space);
    },
    listActivity(code, taskId) {
      return listActivity(code, taskId);
    },
    listSlipFacts(code, since, until) {
      return listSlipFacts(code, since, until);
    },
    addComment(code, taskId, text, space) {
      return addComment(code, taskId, text, space);
    },
    editComment(code, id, text) {
      return editComment(code, id, text);
    },
    deleteComment(code, id) {
      return deleteComment(code, id);
    },
    listTags(code) {
      return listTags(code);
    },
    saveTag(code, input) {
      return saveTag(code, input);
    },
    deleteTag(code, id) {
      return deleteTag(code, id);
    },
    listTemplates(code) {
      return listTemplates(code);
    },
    saveAsTemplate(code, taskId) {
      return saveAsTemplate(code, taskId);
    },
    createTemplate(code, input) {
      return createTemplate(code, input || {});
    },
    createFromTemplate(code, templateId, input) {
      return createFromTemplate(code, templateId, input || {});
    },
    deleteTemplate(code, templateId) {
      return deleteTemplate(code, templateId);
    },
    replaceTemplate(code, templateId, taskId) {
      return replaceTemplate(code, templateId, taskId);
    },
    applyTemplate(code, templateId, taskId) {
      return applyTemplate(code, templateId, taskId);
    },
    listFields(code) {
      return listFields(code);
    },
    saveField(code, input) {
      return saveField(code, input);
    },
    moveField(code, id, delta) {
      return moveField2(code, id, delta);
    },
    deleteField(code, id) {
      return deleteField(code, id);
    },
    listVersions(code) {
      return listVersions(code);
    },
    getVersion(code, id) {
      return getVersion(code, id);
    },
    freezeVersion(code, input) {
      return freezeVersion(code, input || {});
    },
    syncGoogleTasks() {
      return syncGoogleTasks();
    },
    getTasksAutoSync() {
      return getTasksAutoSync();
    },
    setTasksAutoSync(enabled) {
      return setTasksAutoSync(!!enabled);
    },
    listInbox() {
      return listInbox();
    },
    fileInboxTask(listId, taskId, code, parentId) {
      return fileInboxTask(listId, taskId, code, parentId);
    },
    attachInboxTask(listId, taskId, code, targetId) {
      return attachInboxTask(listId, taskId, code, targetId);
    },
    dismissInboxTask(listId, taskId) {
      dismissInboxTask(listId, taskId);
    },
    getBackupStatus() {
      return getBackupStatus();
    },
    setBackupSchedule(enabled, keep) {
      return setBackupSchedule(!!enabled, keep);
    },
    setBackupFolder(link) {
      return setBackupFolder(link);
    },
    runBackup() {
      return runBackup();
    },
    restoreProject(code, setId) {
      return restoreProject(code, setId);
    }
  };
  function onGoogleTasksTimer() {
    syncGoogleTasksTrigger();
  }
  function onBackupTimer() {
    backupTrigger();
  }
  return __toCommonJS(main_exports);
})();
function doGet(e) { return App.doGet(e); }
function api_getSession() { return App.api.getSession(); }
function api_getCurrentUser() { return App.api.getCurrentUser(); }
function api_searchPeople(q) { return App.api.searchPeople(q); }
function api_install(source) { return App.api.install(source); }
function api_getProject(code) { return App.api.getProject(code); }
function api_createProject(input) { return App.api.createProject(input); }
function api_saveMember(code, input) { return App.api.saveMember(code, input); }
function api_deleteMember(code, email) { return App.api.deleteMember(code, email); }
function api_listUsers() { return App.api.listUsers(); }
function api_saveUser(input) { return App.api.saveUser(input); }
function api_saveProjectIdentity(code, input) { return App.api.saveProjectIdentity(code, input); }
function api_saveProjectSettings(code, input) { return App.api.saveProjectSettings(code, input); }
function api_getProjectDescription(code) { return App.api.getProjectDescription(code); }
function api_repairAccess() { return App.api.repairAccess(); }
function api_checkWorkbooks(apply) { return App.api.checkWorkbooks(apply); }
function api_getBoard(code, space) { return App.api.getBoard(code, space); }
function api_createTask(code, input, space) { return App.api.createTask(code, input, space); }
function api_updateTask(code, id, input, space) { return App.api.updateTask(code, id, input, space); }
function api_moveTask(code, id, parentId, order, space) { return App.api.moveTask(code, id, parentId, order, space); }
function api_setInPlanning(code, id, value, space) { return App.api.setInPlanning(code, id, value, space); }
function api_deleteTask(code, id, keepGoogle, space) { return App.api.deleteTask(code, id, keepGoogle, space); }
function api_listActivity(code, taskId) { return App.api.listActivity(code, taskId); }
function api_listSlipFacts(code, since, until) { return App.api.listSlipFacts(code, since, until); }
function api_addComment(code, taskId, text, space) { return App.api.addComment(code, taskId, text, space); }
function api_editComment(code, id, text) { return App.api.editComment(code, id, text); }
function api_deleteComment(code, id) { return App.api.deleteComment(code, id); }
function api_listTags(code) { return App.api.listTags(code); }
function api_saveTag(code, input) { return App.api.saveTag(code, input); }
function api_deleteTag(code, id) { return App.api.deleteTag(code, id); }
function api_listTemplates(code) { return App.api.listTemplates(code); }
function api_saveAsTemplate(code, taskId) { return App.api.saveAsTemplate(code, taskId); }
function api_createTemplate(code, input) { return App.api.createTemplate(code, input); }
function api_createFromTemplate(code, templateId, input) { return App.api.createFromTemplate(code, templateId, input); }
function api_deleteTemplate(code, templateId) { return App.api.deleteTemplate(code, templateId); }
function api_replaceTemplate(code, templateId, taskId) { return App.api.replaceTemplate(code, templateId, taskId); }
function api_applyTemplate(code, templateId, taskId) { return App.api.applyTemplate(code, templateId, taskId); }
function api_listFields(code) { return App.api.listFields(code); }
function api_saveField(code, input) { return App.api.saveField(code, input); }
function api_moveField(code, id, delta) { return App.api.moveField(code, id, delta); }
function api_deleteField(code, id) { return App.api.deleteField(code, id); }
function api_listVersions(code) { return App.api.listVersions(code); }
function api_getVersion(code, id) { return App.api.getVersion(code, id); }
function api_freezeVersion(code, input) { return App.api.freezeVersion(code, input); }
function api_syncGoogleTasks() { return App.api.syncGoogleTasks(); }
function api_getTasksAutoSync() { return App.api.getTasksAutoSync(); }
function api_setTasksAutoSync(enabled) { return App.api.setTasksAutoSync(enabled); }
function api_listInbox() { return App.api.listInbox(); }
function api_attachInboxTask(listId, taskId, code, targetId) { return App.api.attachInboxTask(listId, taskId, code, targetId); }
function api_fileInboxTask(listId, taskId, code, parentId) { return App.api.fileInboxTask(listId, taskId, code, parentId); }
function api_dismissInboxTask(listId, taskId) { return App.api.dismissInboxTask(listId, taskId); }
function onGoogleTasksTimer() { return App.onGoogleTasksTimer(); }
function onBackupTimer() { return App.onBackupTimer(); }
function api_getBackupStatus() { return App.api.getBackupStatus(); }
function api_setBackupSchedule(enabled, keep) { return App.api.setBackupSchedule(enabled, keep); }
function api_setBackupFolder(link) { return App.api.setBackupFolder(link); }
function api_runBackup() { return App.api.runBackup(); }
function api_restoreProject(code, setId) { return App.api.restoreProject(code, setId); }
function version() { return BUILD_INFO; }
