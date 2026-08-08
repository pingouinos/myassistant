// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + sélecteur persistant (localStorage, par
// navigateur — pas une ScriptProperty, ça n'a rien à voir avec la config
// partagée du déploiement). data-i18n="clé" sur un élément statique fixe
// son textContent ; le reste (contenu généré dynamiquement) appelle t()
// directement dans le code qui construit le HTML.
// ----------------------------------------------------------------------
var LANG_STORAGE_KEY = 'myassistant_lang';

var STRINGS = {
  fr: {
    'app.subtitle': 'Découverte Drive & Gmail, génération Markdown pour le GEM',
    'nav.dashboard': 'Tableau de bord',
    'nav.documents': 'Documents',
    'nav.settings': 'Réglages',
    'drive.title': 'Découverte Drive',
    'drive.desc': 'Balaie les dossiers configurés, extrait, classe, met à jour DOCUMENTS.',
    'mail.title': 'Ingestion Gmail',
    'mail.desc': 'Fils de discussion, fenêtre glissante + promotion (§5.2). Aucune pièce jointe automatique.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Régénère INDEX_*.md et les fichiers par thème sur Drive.',
    'status.title': 'État & quarantaine',
    'settings.title': 'Réglages',
    'settings.desc': "Propriétés de script de ce projet Apps Script — n'affecte que rag (voir ARCHITECTURE.md §4.4 : cloisonné, pas partagé avec backlog/planner).",
    'action.runScan': 'Lancer le scan',
    'action.generate': 'Générer',
    'action.refresh': 'Rafraîchir',
    'action.save': 'Enregistrer',
    'action.cancel': 'Annuler',
    'common.close': 'Fermer',
    'common.running': 'En cours…',
    'common.loading': 'Chargement…',
    'common.saving': 'Enregistrement…',
    'common.saved': 'Réglages enregistrés',
    'stat.processed': 'Traités',
    'stat.failed': 'Échecs',
    'stat.remaining': 'Restants',
    'stat.duration': 'Durée',
    'stat.threadsUpdated': 'Fils mis à jour',
    'stat.messagesIngested': 'Messages ingérés',
    'stat.promoted': 'Promus en permanent',
    'stat.windowExits': 'Sortis de la fenêtre',
    'stat.skippedWhitelist': 'Ignorés (liste blanche)',
    'stat.filesWritten': 'Fichiers écrits',
    'stat.tokensEstimated': 'Tokens estimés',
    'stat.budget': 'Budget GEM',
    'stat.driveCursor': 'Curseur du scan Drive',
    'stat.quarantineCount': 'En quarantaine',
    'quarantine.empty': 'Aucun élément en quarantaine.',
    'quarantine.clear': 'Vider la quarantaine',
    'quarantine.badge': 'en quarantaine',
    'unit.seconds': 's',
    'settings.section.general': 'Général',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'folderPicker.title': 'Choisir un dossier Google Drive',
    'folderPicker.choose': 'Choisir un dossier',
    'folderPicker.add': 'Ajouter un dossier',
    'folderPicker.searchPlaceholder': 'Filtrer les dossiers affichés…',
    'folderPicker.selectCurrent': 'Sélectionner ce dossier',
    'folderPicker.up': 'Dossier parent',
    'folderPicker.empty': 'Aucun sous-dossier.',
    'folderPicker.loading': 'Chargement des dossiers…',
    'folderPicker.remove': 'Supprimer ce dossier',
    'curated.title': 'Source individuelle',
    'curated.desc': "Documents individuels ajoutés au dossier GDrive configuré ci-dessus. Ils sont balayés et classés comme les autres sources.",
    'curated.addPlaceholder': 'URL ou ID Google Drive…',
    'curated.addButton': 'Ajouter',
    'curated.empty': 'Aucune source curée pour le moment.',
    'curated.brokenBadge': 'cible introuvable',
    'curated.removeConfirm': 'Retirer cette source curée ?',
    'curated.addError': "Erreur d'ajout : ",
    'curated.removeError': 'Erreur de suppression : ',
    'documents.title': 'Documents parsés',
    'documents.desc': "Vue en lecture seule de tout ce qui a été découvert et classé automatiquement (§5.1) — rien n'est modifiable ici.",
    'documents.searchPlaceholder': 'Rechercher un titre…',
    'documents.empty': 'Aucun document.',
    'documents.loadError': 'Erreur de chargement : ',
    'documents.restrictedBadge': 'restreint',
    'documents.curatedBadge': 'curé',
    'documents.countSuffix': ' document(s)',
    'documents.filter.all': 'Tous',
    'documents.filter.curatedOnly': 'Curées seulement',
    'documents.table.title': 'Titre',
    'documents.table.type': 'Type',
    'documents.table.project': 'Projet',
    'documents.table.themes': 'Thèmes',
    'documents.table.status': 'Statut',
    'documents.table.date': 'Scanné le'
  },
  en: {
    'app.subtitle': 'Drive & Gmail discovery, Markdown generation for the GEM',
    'nav.dashboard': 'Dashboard',
    'nav.documents': 'Documents',
    'nav.settings': 'Settings',
    'drive.title': 'Drive discovery',
    'drive.desc': 'Scans the configured folders, extracts, classifies, updates DOCUMENTS.',
    'mail.title': 'Gmail ingestion',
    'mail.desc': 'Thread-based, sliding window + promotion (§5.2). No attachment is ever ingested automatically.',
    'markdown.title': 'Markdown (GEM)',
    'markdown.desc': 'Regenerates INDEX_*.md and the per-theme files on Drive.',
    'status.title': 'Status & quarantine',
    'settings.title': 'Settings',
    'settings.desc': 'Script properties for this Apps Script project — only affects rag (see ARCHITECTURE.md §4.4: siloed, not shared with backlog/planner).',
    'action.runScan': 'Run scan',
    'action.generate': 'Generate',
    'action.refresh': 'Refresh',
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'common.close': 'Close',
    'common.running': 'Running…',
    'common.loading': 'Loading…',
    'common.saving': 'Saving…',
    'common.saved': 'Settings saved',
    'stat.processed': 'Processed',
    'stat.failed': 'Failed',
    'stat.remaining': 'Remaining',
    'stat.duration': 'Duration',
    'stat.threadsUpdated': 'Threads updated',
    'stat.messagesIngested': 'Messages ingested',
    'stat.promoted': 'Promoted to permanent',
    'stat.windowExits': 'Dropped out of window',
    'stat.skippedWhitelist': 'Skipped (whitelist)',
    'stat.filesWritten': 'Files written',
    'stat.tokensEstimated': 'Estimated tokens',
    'stat.budget': 'GEM budget',
    'stat.driveCursor': 'Drive scan cursor',
    'stat.quarantineCount': 'Quarantined',
    'quarantine.empty': 'Nothing in quarantine.',
    'quarantine.clear': 'Clear quarantine',
    'quarantine.badge': 'quarantined',
    'unit.seconds': 's',
    'settings.section.general': 'General',
    'settings.section.sources': 'Sources',
    'settings.section.emails': 'Emails',
    'folderPicker.title': 'Choose a Google Drive folder',
    'folderPicker.choose': 'Choose a folder',
    'folderPicker.add': 'Add a folder',
    'folderPicker.searchPlaceholder': 'Filter displayed folders…',
    'folderPicker.selectCurrent': 'Select this folder',
    'folderPicker.up': 'Parent folder',
    'folderPicker.empty': 'No subfolder.',
    'folderPicker.loading': 'Loading folders…',
    'folderPicker.remove': 'Remove this folder',
    'curated.title': 'Individual source',
    'curated.desc': 'Individual documents added to the GDrive folder configured above. They are scanned and classified like the other sources.',
    'curated.addPlaceholder': 'Google Drive URL or ID…',
    'curated.addButton': 'Add',
    'curated.empty': 'No curated source yet.',
    'curated.brokenBadge': 'target not found',
    'curated.removeConfirm': 'Remove this curated source?',
    'curated.addError': 'Add error: ',
    'curated.removeError': 'Remove error: ',
    'documents.title': 'Parsed documents',
    'documents.desc': 'Read-only view of everything discovered and automatically classified (§5.1) — nothing can be edited here.',
    'documents.searchPlaceholder': 'Search a title…',
    'documents.empty': 'No documents.',
    'documents.loadError': 'Load error: ',
    'documents.restrictedBadge': 'restricted',
    'documents.curatedBadge': 'curated',
    'documents.countSuffix': ' document(s)',
    'documents.filter.all': 'All',
    'documents.filter.curatedOnly': 'Curated only',
    'documents.table.title': 'Title',
    'documents.table.type': 'Type',
    'documents.table.project': 'Project',
    'documents.table.themes': 'Themes',
    'documents.table.status': 'Status',
    'documents.table.date': 'Scanned on'
  }
};

var currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key) {
  return (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  });
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  // Les zones de résultat déjà affichées contiennent du texte figé dans
  // l'ancienne langue : on les revide plutôt que de les traduire en place,
  // plus simple et sans risque d'incohérence partielle.
  ['drive-result', 'mail-result', 'render-result', 'curated-result'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  refreshStatus();
  if (configFormLoaded) { configFormLoaded = false; loadConfigForm(); }
  loadCuratedSources(); // rafraîchit aussi le badge "cible introuvable", texte figé dans l'ancienne langue
  if (documentsLoaded) {
    // Les données ne changent pas avec la langue, seuls les libellés
    // ("Tous", badges de statut) — un nouveau rendu suffit, pas un nouvel appel serveur.
    populateDocumentFilters(allDocuments);
    applyDocumentFilters();
  }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
  });
}

// ----------------------------------------------------------------------
// Icônes Feather (MIT, https://feathericons.com), en SVG inline — même
// principe que packages/planner/src/ui/gantt-adapter.js.
// ----------------------------------------------------------------------
var ICON_PATHS = {
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  hardDrive: '<line x1="22" y1="12" x2="2" y2="12"></line><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path><line x1="6" y1="16" x2="6.01" y2="16"></line><line x1="10" y1="16" x2="10.01" y2="16"></line>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22 6 12 13 2 6"></polyline>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline>',
  alertTriangle: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  refreshCw: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
  trash2: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  link: '<path d="M15 7h3a5 5 0 0 1 5 5 5 5 0 0 1-5 5h-3m-6 0H6a5 5 0 0 1-5-5 5 5 0 0 1 5-5h3"></path><line x1="8" y1="12" x2="16" y2="12"></line>'
};

function iconSvg(name) {
  var inner = ICON_PATHS[name];
  if (!inner) return '';
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

function applyStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    el.insertAdjacentHTML('afterbegin', iconSvg(el.dataset.icon));
  });
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}

function statRow(labelKey, value, tone) {
  var valueHtml = tone
    ? '<span class="pill pill-' + tone + '">' + escapeHtml(value) + '</span>'
    : '<span class="stat-value">' + escapeHtml(value) + '</span>';
  return '<div class="stat-row"><span class="stat-label">' + escapeHtml(t(labelKey)) + '</span>' + valueHtml + '</div>';
}

// ----------------------------------------------------------------------
// Onglets
// ----------------------------------------------------------------------
function wireTabs() {
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t2) { t2.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'settings') { loadConfigForm(); loadCuratedSources(); }
      if (tab.dataset.tab === 'documents') loadDocuments();
    });
  });
}

// ----------------------------------------------------------------------
// Actions du tableau de bord
// ----------------------------------------------------------------------
function runAction(buttonId, serverFn, onSuccess) {
  var button = document.getElementById(buttonId);
  button.addEventListener('click', function () {
    button.disabled = true;
    var originalKey = button.dataset.i18n;
    button.textContent = t('common.running');
    google.script.run
      .withSuccessHandler(function (payload) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(payload);
      })
      .withFailureHandler(function (err) {
        button.disabled = false;
        button.textContent = t(originalKey);
        onSuccess(null, err);
      })
      [serverFn]();
  });
}

function renderDriveResult(r, err) {
  var el = document.getElementById('drive-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.processed', r.processed) +
    statRow('stat.failed', r.failed, r.failed > 0 ? 'warning' : null) +
    statRow('stat.remaining', r.remaining) +
    statRow('stat.duration', Math.round(r.durationMs / 1000) + t('unit.seconds'));
  if (r.quarantined.length) {
    html += '<div class="pill pill-danger" style="margin-top:4px;">' + iconSvg('alertTriangle') + ' ' + r.quarantined.length + ' ' + escapeHtml(t('quarantine.badge')) + '</div>';
  }
  el.innerHTML = html;
}

function renderMailResult(r, err) {
  var el = document.getElementById('mail-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.threadsUpdated', r.threadsUpdated) +
    statRow('stat.messagesIngested', r.messagesIngested) +
    statRow('stat.promoted', r.promoted) +
    statRow('stat.windowExits', r.windowExits.length, r.windowExits.length ? 'warning' : null);
  if (r.skippedNotWhitelisted) html += statRow('stat.skippedWhitelist', r.skippedNotWhitelisted, 'muted');
  el.innerHTML = html;
}

function renderMarkdownResult(r, err) {
  var el = document.getElementById('render-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var pct = Math.min(r.budgetUsedPercent, 100);
  var tone = r.budgetUsedPercent >= 90 ? 'danger' : r.budgetUsedPercent >= 70 ? 'warn' : 'ok';
  var html = statRow('stat.filesWritten', r.filesWritten.length) +
    statRow('stat.tokensEstimated', r.estimatedTokens.toLocaleString(currentLang === 'fr' ? 'fr-FR' : 'en-US')) +
    '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.budget')) + '</span><span class="stat-value">' + r.budgetUsedPercent + '%</span></div>' +
    '<div class="progress-track"><div class="progress-fill ' + tone + '" style="width:' + pct + '%;"></div></div>';
  el.innerHTML = html;
}

function renderStatusResult(r, err) {
  var el = document.getElementById('status-result');
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  var html = statRow('stat.driveCursor', r.driveCursor);
  if (r.driveQuarantine.length) {
    html += '<div class="stat-row"><span class="stat-label">' + escapeHtml(t('stat.quarantineCount')) + '</span><span class="pill pill-danger">' + r.driveQuarantine.length + '</span></div>';
    html += '<ul class="quarantine-list">' + r.driveQuarantine.map(function (id) { return '<li>' + escapeHtml(id) + '</li>'; }).join('') + '</ul>';
    html += '<button type="button" class="btn-ghost btn-small" id="btn-clear-quarantine" style="margin-top:8px;">' + iconSvg('refreshCw') + ' ' + escapeHtml(t('quarantine.clear')) + '</button>';
  } else {
    html += '<div class="empty-hint">' + escapeHtml(t('quarantine.empty')) + '</div>';
  }
  el.innerHTML = html;

  var clearBtn = document.getElementById('btn-clear-quarantine');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      clearBtn.disabled = true;
      google.script.run
        .withSuccessHandler(function () { refreshStatus(); })
        .withFailureHandler(function (err2) { renderStatusResult(null, err2); })
        .api_clearDriveQuarantine();
    });
  }
}

function refreshStatus() {
  google.script.run
    .withSuccessHandler(function (r) { renderStatusResult(r); })
    .withFailureHandler(function (err) { renderStatusResult(null, err); })
    .api_getStatus();
}

// ----------------------------------------------------------------------
// Réglages : formulaire construit dynamiquement à partir de api_getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) — chaque champ
// porte déjà ses deux libellés (label/labelEn, description/descriptionEn),
// choisis selon currentLang dans renderConfigFieldHtml (voir aussi les
// valeurs déjà saisies par l'utilisateur, jamais traduites, elles). Le
// regroupement par section (f.section) est décidé côté serveur
// (core/config), pas ici — cette fonction ne fait qu'ordonner/afficher.
// ----------------------------------------------------------------------
var configFormLoaded = false;
var SETTINGS_SECTION_ORDER = ['general', 'sources', 'emails'];
var FOLDER_CONFIG_KEYS = ['MARKDOWN_FOLDER_ID', 'CONTENT_FOLDER_ID', 'SCAN_FOLDER_IDS', 'MEETING_NOTES_FOLDER_ID', 'CURATED_FOLDER_ID'];
var folderSelections = {};
var activeSettingsSection = 'general';
var folderPickerState = { targetKey: null, multiple: false, listing: null };

function isFolderConfigField(f) {
  return FOLDER_CONFIG_KEYS.indexOf(f.key) !== -1;
}

function splitConfigList(value) {
  return String(value || '').split(',').map(function (id) { return id.trim(); }).filter(Boolean);
}

function renderConfigFieldHtml(f, value) {
  var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
  var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
  if (isFolderConfigField(f)) {
    folderSelections[f.key] = splitConfigList(value).map(function (id) { return { id: id, name: id, url: '' }; });
    return '<div class="form-field folder-config-field" data-folder-key="' + escapeHtml(f.key) + '">' +
      '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
      '<input type="hidden" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
      '<div class="folder-selection-list" data-folder-list="' + escapeHtml(f.key) + '"></div>' +
      '<button type="button" class="btn-ghost folder-picker-open" data-folder-key="' + escapeHtml(f.key) + '">' +
        iconSvg('hardDrive') + ' ' + escapeHtml(t(f.key === 'SCAN_FOLDER_IDS' ? 'folderPicker.add' : 'folderPicker.choose')) +
      '</button>' +
      '<div class="field-hint">' + escapeHtml(description) + '</div>' +
      '</div>';
  }
  var inputType = f.type === 'number' ? 'number' : 'text';
  return '<div class="form-field">' +
    '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
    '<input type="' + inputType + '" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
    '<div class="field-hint">' + escapeHtml(description) + '</div>' +
    '</div>';
}

function curatedSettingsHtml() {
  return '<div class="settings-subcard">' +
    '<div class="card-head"><span class="card-icon">' + iconSvg('link') + '</span><h2>' + escapeHtml(t('curated.title')) + '</h2></div>' +
    '<p>' + escapeHtml(t('curated.desc')) + '</p>' +
    '<div class="curated-add-row"><input type="text" id="curated-input" placeholder="' + escapeHtml(t('curated.addPlaceholder')) + '">' +
    '<button id="btn-curated-add" type="button" class="btn-primary">' + escapeHtml(t('curated.addButton')) + '</button></div>' +
    '<div id="curated-result" class="stat-list"></div><div id="curated-list"></div></div>';
}

function setSettingsSection(section) {
  activeSettingsSection = section;
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.settingsTarget === section);
  });
  document.querySelectorAll('.settings-section').forEach(function (panel) {
    panel.classList.toggle('active', panel.dataset.settingsSection === section);
  });
}

function wireSettingsNav() {
  document.querySelectorAll('.settings-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { setSettingsSection(btn.dataset.settingsTarget); });
  });
}

function renderFolderSelection(key) {
  var listEl = document.querySelector('[data-folder-list="' + key + '"]');
  var input = document.querySelector('.config-field[data-key="' + key + '"]');
  if (!listEl || !input) return;
  var selected = folderSelections[key] || [];
  input.value = selected.map(function (folder) { return folder.id; }).join(',');
  listEl.innerHTML = selected.map(function (folder) {
    var name = folder.url
      ? '<a href="' + escapeHtml(folder.url) + '" target="_blank" rel="noopener">' + escapeHtml(folder.name) + '</a>'
      : '<span>' + escapeHtml(folder.name) + '</span>';
    return '<div class="folder-selection-row"><span class="folder-selection-name">' + iconSvg('hardDrive') + name + '</span>' +
      '<button type="button" class="btn-ghost btn-icon folder-selection-remove" data-folder-key="' + escapeHtml(key) +
      '" data-folder-id="' + escapeHtml(folder.id) + '" title="' + escapeHtml(t('folderPicker.remove')) + '">' + iconSvg('trash2') + '</button></div>';
  }).join('');
  listEl.querySelectorAll('.folder-selection-remove').forEach(function (button) {
    button.addEventListener('click', function () {
      folderSelections[key] = selected.filter(function (folder) { return folder.id !== button.dataset.folderId; });
      renderFolderSelection(key);
    });
  });
}

function wireFolderFields() {
  document.querySelectorAll('.folder-picker-open').forEach(function (button) {
    button.addEventListener('click', function () { openFolderPicker(button.dataset.folderKey); });
  });
  FOLDER_CONFIG_KEYS.forEach(renderFolderSelection);
  var ids = [];
  FOLDER_CONFIG_KEYS.forEach(function (key) {
    (folderSelections[key] || []).forEach(function (folder) {
      if (ids.indexOf(folder.id) === -1) ids.push(folder.id);
    });
  });
  if (!ids.length) return;
  google.script.run.withSuccessHandler(function (folders) {
    var resolved = {};
    folders.forEach(function (folder) { resolved[folder.id] = folder; });
    FOLDER_CONFIG_KEYS.forEach(function (key) {
      folderSelections[key] = (folderSelections[key] || []).map(function (folder) { return resolved[folder.id] || folder; });
      renderFolderSelection(key);
    });
  }).api_resolveDriveFolders(ids);
}

function loadConfigForm() {
  if (configFormLoaded) return;
  configFormLoaded = true;

  var container = document.getElementById('config-sections');
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          var bySection = {};
          fields.forEach(function (f) {
            var section = f.section || 'general';
            if (!bySection[section]) bySection[section] = [];
            bySection[section].push(f);
          });
          container.innerHTML = SETTINGS_SECTION_ORDER
            .filter(function (section) { return bySection[section] && bySection[section].length; })
            .map(function (section) {
              var fieldsHtml = bySection[section].map(function (f) { return renderConfigFieldHtml(f, values[f.key] || ''); }).join('');
              var extra = section === 'sources' ? curatedSettingsHtml() : '';
              return '<div class="settings-section" data-settings-section="' + section + '">' + fieldsHtml + extra + '</div>';
            }).join('');
          wireFolderFields();
          wireCuratedAdd();
          setSettingsSection(activeSettingsSection);
          loadCuratedSources();
          result.innerHTML = '';
        })
        .withFailureHandler(function (err) {
          result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_getConfigFields();
}

function openFolderPicker(key) {
  folderPickerState.targetKey = key;
  folderPickerState.multiple = key === 'SCAN_FOLDER_IDS';
  document.getElementById('folder-picker').hidden = false;
  document.getElementById('folder-picker-search').value = '';
  loadFolderPickerLocation();
}

function closeFolderPicker() {
  document.getElementById('folder-picker').hidden = true;
  folderPickerState = { targetKey: null, multiple: false, listing: null };
}

function loadFolderPickerLocation(folderId) {
  var result = document.getElementById('folder-picker-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('folderPicker.loading')) + '</div>';
  google.script.run
    .withSuccessHandler(function (listing) {
      folderPickerState.listing = listing;
      document.getElementById('folder-picker-path').textContent = listing.current.name;
      document.getElementById('folder-picker-up').disabled = !listing.parentId;
      renderFolderPickerFolders();
    })
    .withFailureHandler(function (err) { result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; })
    .api_listDriveFolders(folderId || null);
}

function renderFolderPickerFolders() {
  var result = document.getElementById('folder-picker-result');
  var listing = folderPickerState.listing;
  if (!listing) return;
  var query = document.getElementById('folder-picker-search').value.trim().toLowerCase();
  var folders = listing.folders.filter(function (folder) { return !query || folder.name.toLowerCase().indexOf(query) !== -1; });
  result.innerHTML = folders.length ? folders.map(function (folder) {
    return '<button type="button" class="folder-picker-row" data-folder-id="' + escapeHtml(folder.id) + '">' +
      iconSvg('hardDrive') + '<span>' + escapeHtml(folder.name) + '</span><span class="folder-picker-chevron">›</span></button>';
  }).join('') : '<div class="empty-hint">' + escapeHtml(t('folderPicker.empty')) + '</div>';
  result.querySelectorAll('.folder-picker-row').forEach(function (row) {
    row.addEventListener('click', function () {
      document.getElementById('folder-picker-search').value = '';
      loadFolderPickerLocation(row.dataset.folderId);
    });
  });
}

function selectCurrentPickerFolder() {
  var key = folderPickerState.targetKey;
  var listing = folderPickerState.listing;
  if (!key || !listing) return;
  var selected = folderSelections[key] || [];
  if (folderPickerState.multiple) {
    if (!selected.some(function (folder) { return folder.id === listing.current.id; })) selected.push(listing.current);
  } else {
    selected = [listing.current];
  }
  folderSelections[key] = selected;
  renderFolderSelection(key);
  closeFolderPicker();
}

// ----------------------------------------------------------------------
// Sources curées : raccourcis Drive gérés depuis les réglages (§5.1).
// ----------------------------------------------------------------------
function renderCuratedList(list, err) {
  var el = document.getElementById('curated-list');
  if (!el) return;
  if (err) { el.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>'; return; }
  if (!list.length) { el.innerHTML = '<div class="empty-hint">' + escapeHtml(t('curated.empty')) + '</div>'; return; }

  el.innerHTML = list.map(function (s) {
    var badge = s.broken ? ' <span class="pill pill-danger">' + escapeHtml(t('curated.brokenBadge')) + '</span>' : '';
    var nameHtml = s.broken
      ? escapeHtml(s.targetName || s.targetId)
      : '<a href="' + escapeHtml(s.targetUrl) + '" target="_blank" rel="noopener">' + escapeHtml(s.targetName) + '</a>';
    return '<div class="curated-row stat-row">' +
      '<span class="curated-row-main">' + nameHtml + badge + '</span>' +
      '<button type="button" class="btn-ghost btn-small curated-remove" data-shortcut-id="' + escapeHtml(s.shortcutId) + '">' + iconSvg('trash2') + '</button>' +
      '</div>';
  }).join('');

  el.querySelectorAll('.curated-remove').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!confirm(t('curated.removeConfirm'))) return;
      btn.disabled = true;
      google.script.run
        .withSuccessHandler(function () { loadCuratedSources(); })
        .withFailureHandler(function (err2) {
          document.getElementById('curated-result').innerHTML = '<div class="error-text">' + escapeHtml(t('curated.removeError') + errorMessage(err2)) + '</div>';
          btn.disabled = false;
        })
        .api_removeCuratedSource(btn.dataset.shortcutId);
    });
  });
}

function loadCuratedSources() {
  if (!document.getElementById('curated-list')) return;
  google.script.run
    .withSuccessHandler(function (list) { renderCuratedList(list); })
    .withFailureHandler(function (err) { renderCuratedList([], err); })
    .api_listCuratedSources();
}

// ----------------------------------------------------------------------
// Documents : vue lecture seule de DOCUMENTS avec classification
// automatique affichée en tags (§5.1) — un seul appel serveur, filtrage
// entièrement côté client (volumétrie attendue : centaines de lignes, §6.1).
// ----------------------------------------------------------------------
var documentsLoaded = false;
var allDocuments = [];

function uniqueSorted(values) {
  return Array.from(new Set(values)).sort();
}

function populateSelectOptions(selectEl, values) {
  var current = selectEl.value;
  var options = ['<option value="">' + escapeHtml(t('documents.filter.all')) + '</option>']
    .concat(uniqueSorted(values).map(function (v) { return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + '</option>'; }));
  selectEl.innerHTML = options.join('');
  selectEl.value = current;
}

function populateDocumentFilters(docs) {
  populateSelectOptions(document.getElementById('documents-filter-project'), docs.map(function (d) { return d.projectLabel; }).filter(Boolean));
  populateSelectOptions(document.getElementById('documents-filter-type'), docs.map(function (d) { return d.typeLabel; }).filter(Boolean));
  populateSelectOptions(document.getElementById('documents-filter-status'), docs.map(function (d) { return d.documentStatus; }).filter(Boolean));
}

function documentStatusBadgesHtml(doc) {
  var badges = [];
  if (doc.confidentiality === 'restricted') badges.push('<span class="pill pill-danger">' + escapeHtml(t('documents.restrictedBadge')) + '</span>');
  if (doc.documentStatus !== 'active') badges.push('<span class="pill pill-muted">' + escapeHtml(doc.documentStatus) + '</span>');
  if (doc.curated) badges.push('<span class="pill pill-success">' + escapeHtml(t('documents.curatedBadge')) + '</span>');
  return badges.join(' ');
}

function documentTagsHtml(doc) {
  var labels = doc.themeLabels.concat(doc.subThemeLabels, doc.softwareLabels);
  return labels.map(function (label) { return '<span class="pill pill-muted">' + escapeHtml(label) + '</span>'; }).join(' ');
}

function renderDocumentsTable(docs) {
  document.getElementById('documents-count').textContent = docs.length + t('documents.countSuffix');
  var tbody = document.getElementById('documents-tbody');
  var result = document.getElementById('documents-result');

  if (!docs.length) {
    tbody.innerHTML = '';
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('documents.empty')) + '</div>';
    return;
  }
  result.innerHTML = '';
  tbody.innerHTML = docs.map(function (doc) {
    return '<tr>' +
      '<td><a href="' + escapeHtml(doc.url) + '" target="_blank" rel="noopener">' + escapeHtml(doc.title) + '</a></td>' +
      '<td>' + escapeHtml(doc.typeLabel) + '</td>' +
      '<td>' + escapeHtml(doc.projectLabel) + '</td>' +
      '<td>' + documentTagsHtml(doc) + '</td>' +
      '<td>' + documentStatusBadgesHtml(doc) + '</td>' +
      '<td>' + escapeHtml((doc.scanDate || '').slice(0, 10)) + '</td>' +
      '</tr>';
  }).join('');
}

function applyDocumentFilters() {
  var search = document.getElementById('documents-search').value.trim().toLowerCase();
  var project = document.getElementById('documents-filter-project').value;
  var type = document.getElementById('documents-filter-type').value;
  var status = document.getElementById('documents-filter-status').value;
  var curatedOnly = document.getElementById('documents-filter-curated').checked;

  var filtered = allDocuments.filter(function (doc) {
    if (search && doc.title.toLowerCase().indexOf(search) === -1) return false;
    if (project && doc.projectLabel !== project) return false;
    if (type && doc.typeLabel !== type) return false;
    if (status && doc.documentStatus !== status) return false;
    if (curatedOnly && !doc.curated) return false;
    return true;
  });
  renderDocumentsTable(filtered);
}

function loadDocuments() {
  if (documentsLoaded) return;
  documentsLoaded = true;
  document.getElementById('documents-result').innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (docs) {
      allDocuments = docs;
      populateDocumentFilters(docs);
      applyDocumentFilters();
    })
    .withFailureHandler(function (err) {
      documentsLoaded = false;
      document.getElementById('documents-result').innerHTML = '<div class="error-text">' + escapeHtml(t('documents.loadError') + errorMessage(err)) + '</div>';
    })
    .api_getDocuments();
}

function wireCuratedAdd() {
  var button = document.getElementById('btn-curated-add');
  if (!button) return;
  button.addEventListener('click', function () {
    var input = document.getElementById('curated-input');
    var value = input.value.trim();
    if (!value) return;
    var result = document.getElementById('curated-result');
    result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

    google.script.run
      .withSuccessHandler(function () {
        input.value = '';
        result.innerHTML = '';
        loadCuratedSources();
      })
      .withFailureHandler(function (err) {
        result.innerHTML = '<div class="error-text">' + escapeHtml(t('curated.addError') + errorMessage(err)) + '</div>';
      })
      .api_addCuratedSource(value);
  });
}

document.getElementById('documents-search').addEventListener('input', applyDocumentFilters);
document.getElementById('documents-filter-project').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-type').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-status').addEventListener('change', applyDocumentFilters);
document.getElementById('documents-filter-curated').addEventListener('change', applyDocumentFilters);
document.getElementById('btn-documents-refresh').addEventListener('click', function () {
  documentsLoaded = false;
  loadDocuments();
});

document.getElementById('btn-save-config').addEventListener('click', function () {
  var values = {};
  document.querySelectorAll('.config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.saving')) + '</div>';

  google.script.run
    .withSuccessHandler(function () {
      result.innerHTML = '<div class="pill pill-success">' + iconSvg('checkCircle') + ' ' + escapeHtml(t('common.saved')) + '</div>';
    })
    .withFailureHandler(function (err) {
      result.innerHTML = '<div class="error-text">' + escapeHtml(errorMessage(err)) + '</div>';
    })
    .api_setConfigValues(values);
});

// ----------------------------------------------------------------------
// Initialisation
// ----------------------------------------------------------------------
applyStaticIcons();
applyTranslations();
wireTabs();
wireLangSwitch();
wireSettingsNav();

document.getElementById('folder-picker-close').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-cancel').addEventListener('click', closeFolderPicker);
document.getElementById('folder-picker-select').addEventListener('click', selectCurrentPickerFolder);
document.getElementById('folder-picker-up').addEventListener('click', function () {
  if (folderPickerState.listing && folderPickerState.listing.parentId) loadFolderPickerLocation(folderPickerState.listing.parentId);
});
document.getElementById('folder-picker-search').addEventListener('input', renderFolderPickerFolders);
document.getElementById('folder-picker').addEventListener('click', function (event) {
  if (event.target.id === 'folder-picker') closeFolderPicker();
});

runAction('btn-drive-scan', 'api_triggerDriveScan', function (r, err) { renderDriveResult(r, err); refreshStatus(); });
runAction('btn-mail-scan', 'api_triggerMailScan', renderMailResult);
runAction('btn-render', 'api_triggerRenderMarkdown', renderMarkdownResult);
document.getElementById('btn-status').addEventListener('click', refreshStatus);

refreshStatus();

google.script.run
  .withSuccessHandler(function (info) {
    document.getElementById('build-badge').textContent = info && info.sha ? info.sha : '—';
  })
  .withFailureHandler(function () {
    document.getElementById('build-badge').textContent = '—';
  })
  .version();
