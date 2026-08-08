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
    'unit.seconds': 's'
  },
  en: {
    'app.subtitle': 'Drive & Gmail discovery, Markdown generation for the GEM',
    'nav.dashboard': 'Dashboard',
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
    'unit.seconds': 's'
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
  ['drive-result', 'mail-result', 'render-result'].forEach(function (id) {
    document.getElementById(id).innerHTML = '';
  });
  refreshStatus();
  if (configFormLoaded) { configFormLoaded = false; loadConfigForm(); }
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
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>'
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
      if (tab.dataset.tab === 'settings') loadConfigForm();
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
// (description des champs, voir core/config CONFIG_FIELDS) — les libellés
// viennent du serveur (en français, données de config) donc pas traduits
// ici, seuls "Chargement"/"Enregistrement"/messages de statut le sont.
// ----------------------------------------------------------------------
var configFormLoaded = false;

function loadConfigForm() {
  if (configFormLoaded) return;
  configFormLoaded = true;

  var container = document.getElementById('config-fields');
  var result = document.getElementById('config-result');
  result.innerHTML = '<div class="empty-hint">' + escapeHtml(t('common.loading')) + '</div>';

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            return '<div class="form-field">' +
              '<label>' + escapeHtml(f.label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="config-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<div class="field-hint">' + escapeHtml(f.description) + '</div>' +
              '</div>';
          }).join('');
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
