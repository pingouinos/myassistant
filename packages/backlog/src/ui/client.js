// Porté depuis l'ancien packages/backlog/index.html — logique inchangée,
// seuls les noms de fonctions serveur (api_*) et l'ajout de l'i18n ont changé.

// ----------------------------------------------------------------------
// i18n : dictionnaire FR/EN + sélecteur persistant (localStorage, par
// navigateur). Les VALEURS métier (statut/priorité stockées dans la
// feuille, ex. "Done") ne sont jamais traduites — seul leur LIBELLÉ
// affiché l'est (voir STATUS_LABELS/PRIORITY_LABELS), pour ne jamais
// désynchroniser l'UI de ce qui est réellement écrit dans le Sheet.
// ----------------------------------------------------------------------
const LANG_STORAGE_KEY = 'myassistant_lang';

const STRINGS = {
  fr: {
    'filter.projects': 'Projets',
    'filter.statuses': 'Statuts',
    'filter.frequency': 'Fréquence',
    'filter.nature': 'Nature',
    'filter.labels': 'Labels',
    'filter.priority': 'Priorité',
    'sort.title': 'Ordre des cartes',
    'sort.priority': '↕ Priorité, puis échéance',
    'sort.due': '↕ Échéance, puis priorité',
    'sort.sheet': '↕ Ordre du Sheet',
    'filter.search': 'Recherche',
    'filter.button': 'Filtres',
    'filter.clear': 'Tout effacer',
    'filter.searchPlaceholder': 'Rechercher des cartes…',
    'filter.all': 'Tous',
    'filter.allFem': 'Toutes',
    'filter.selected': '{n} sél.',
    'view.table': 'Tableau',
    'action.newAction': '+ Nouvelle Action',
    'action.cancel': 'Annuler',
    'action.save': 'Enregistrer',
    'action.createAction': "Créer l'action",
    'action.updateAction': 'Mettre à jour',
    'settings.tooltip': 'Réglages',
    'admin.tooltip': 'Administration : utilisateurs et membres des projets',
    'settings.title': 'Réglages',
    'install.title': 'Installation',
    'install.desc': 'Crée MyAssistant_Data, le seul classeur de backlog (onglets PROJECTS, ACTIONS, DECISIONS). Relançable sans risque : seuls les onglets manquants sont ajoutés.',
    'install.run': 'Installer / mettre à jour',
    'install.done': 'MyAssistant_Data prêt et enregistré.',
    'install.alreadyDone': 'MyAssistant_Data déjà configuré.',
    'gtasks.title': 'Google Tasks',
    'gtasks.desc': 'Importe tes tâches Google ouvertes comme actions, puis garde leur état aligné : terminer d\'un côté termine de l\'autre. Une liste qui porte le nom d\'un label Gmail range ses tâches dans ce projet.',
    'gtasks.run': 'Synchroniser maintenant',
    'owners.title': 'Porteurs sans email',
    'owners.desc': 'Cherche dans l\'annuaire les porteurs saisis à la main (nom seul) et enregistre leur email quand une seule personne correspond, pour les relances et notifications. Les noms ambigus restent tels quels.',
    'owners.run': 'Retrouver les emails',
    'owners.done': '{found} nom(s) retrouvé(s) sur {names}, {actions} action(s) mise(s) à jour.',
    'owners.unresolved': ' Non trouvés : {list}.',
    'form.file': 'Fichier',
    'form.links': 'Liens',
    'links.add': 'Ajouter un lien',
    'links.urlPlaceholder': 'Colle une URL (Drive, Docs, SharePoint, web…)',
    'links.titlePlaceholder': 'Titre (optionnel)',
    'links.addButton': 'Ajouter',
    'links.rename': 'Renommer',
    'links.remove': 'Retirer',
    'links.invalid': 'Colle une adresse qui commence par http:// ou https://',
    'links.more': '{n} autre(s) lien(s)',
    'links.noUrl': 'Nom de fichier, sans lien',
    'form.planningTask': 'Tâche planning',
    'planning.none': '— Aucune —',
    'planning.loading': 'Chargement des plannings…',
    'planning.unreadable': '(illisible)',
    'tooltip.planningTask': 'Tâche planning reliée',
    'gtasks.auto': 'Synchroniser automatiquement toutes les 15 minutes',
    'gtasks.done': '{created} tâche(s) importée(s), {closedInBacklog} action(s) terminée(s) et {reopenedInBacklog} rouverte(s) ici, {closedInGoogle} tâche(s) terminée(s) et {reopenedInGoogle} rouverte(s) dans Google ({lists} liste(s) lue(s)).',
    'gtasks.linked': ' {linked} action(s) reconnue(s) par leur « Task ID », {duplicatesRemoved} doublon(s) supprimé(s).',
    'gtasks.next': ' {nextOccurrences} occurrence(s) suivante(s) créée(s) pour des actions récurrentes.',
    'toast.nextOccurrence': 'Prochaine occurrence créée pour le {date}',
    'gtasks.autoOn': 'Synchro automatique activée.',
    'gtasks.autoOff': 'Synchro automatique désactivée.',
    'check.run': 'Vérifier l\'installation',
    'check.noData': 'MyAssistant_Data n\'est pas configuré : clique sur « Installer / mettre à jour ».',
    'check.allOk': 'Tout est en place.',
    'check.ok': '{sheet} : OK ({rows} lignes)',
    'check.missing': '{sheet} : onglet manquant',
    'check.columns': '{sheet} : colonnes manquantes ({list})',
    'table.project': 'Projet',
    'table.description': 'Description',
    'table.owner': 'Porteur',
    'table.frequency': 'Fréquence',
    'table.nature': 'Nature',
    'table.dueDate': 'Échéance',
    'table.priority': 'Priorité',
    'table.status': 'Statut',
    'table.actions': 'Actions',
    'modal.newActionTitle': 'Nouvelle Action PMO',
    'modal.editActionTitle': "Éditer l'action {id}",
    'form.project': 'Projet',
    'form.labels': 'Autres labels Gmail',
    'labels.none': 'Aucun label Gmail disponible.',
    'source.open': 'Ouvrir l\'origine (mail, document ou tâche Google)',
    'source.link': '🔗 Ouvrir l\'origine de cette tâche',
    'source.tasksOf': 'Tasks de {name}',
    'source.account': 'Tâche Google de {email}',
    'form.owner': 'Porteur',
    'form.description': 'Description',
    'form.frequency': 'Fréquence',
    'form.nature': 'Nature',
    'form.dueDate': 'Date Échéance',
    'form.priority': 'Priorité',
    'form.status': 'Statut',
    'form.notes': 'Notes / Commentaires',
    'picker.search': 'Tape le nom d\'un label Gmail…',
    'picker.account': 'Labels du compte Gmail {email}',
    'picker.noMatch': 'Aucun label ne correspond.',
    'project.outsideGmail': '{name} (hors Gmail)',
    'placeholder.owner': 'Tape un nom : recherche dans l\'annuaire',
    'owner.noEmail': 'Saisi en texte libre, pas dans l\'annuaire',
    'owner.searching': 'Recherche dans l\'annuaire…',
    'owner.noMatch': 'Personne ne correspond.',
    'placeholder.description': "Description détaillée de l'action...",
    'picker.searchType': 'Email, Meeting… (Entrée ajoute une nouvelle valeur)',
    'placeholder.notes': 'Notes additionnelles ou détails techniques...',
    'priority.p0': 'P0 · Critique',
    'priority.p1': 'P1 · Haute',
    'priority.p2': 'P2 · Moyenne',
    'priority.p3': 'P3 · Basse',
    'status.notStarted': 'Non commencé',
    'status.inProgress': 'En cours',
    'status.waiting': 'En attente',
    'status.blocked': 'Bloqué',
    'status.done': 'Terminé',
    'tooltip.editAction': "Éditer l'action",
    'action.delete': 'Supprimer',
    'confirm.deleteAction': 'Supprimer l\'action {id} « {title} » ?',
    'confirm.deleteActionGtask': '\nSa tâche Google Tasks sera supprimée aussi.',
    'toast.actionDeleted': 'Action {id} supprimée.',
    'toast.gtaskNotDeleted': 'Action {id} supprimée, mais pas sa tâche Google Tasks.',
    'tooltip.hasNotes': 'Contient des notes',
    'note.prefix': '📝 Note : ',
    'na': 'N/C',
    'toast.loadingData': 'Chargement des données...',
    'toast.dataUpToDate': 'Données à jour',
    'toast.loadError': 'Erreur de chargement : ',
    'toast.actionModified': 'Action {id} modifiée : {status}',
    'toast.syncError': 'Erreur de synchronisation !',
    'toast.updating': "Mise à jour de l'action...",
    'toast.actionUpdated': 'Action {id} mise à jour !',
    'toast.updateError': 'Erreur de modification : ',
    'toast.creating': "Création de l'action...",
    'toast.actionCreated': 'Action {id} créée avec succès.',
    'toast.createError': 'Erreur de création : ',
    'toast.settingsSaved': 'Réglages enregistrés.',
    'validation.required': 'Porteur et description sont obligatoires.',
    'common.loading': 'Chargement...',
    'common.saving': 'Enregistrement...',
    'common.error': 'Erreur : ',
    'mode.actions': 'Actions',
    'mode.decisions': 'Décisions',
    'filter.decSearchPlaceholder': 'Objet / décision / motif...',
    'table.objet': 'Objet',
    'table.decision': 'Décision',
    'table.dateEffet': "Date d'effet",
    'decision.new': '+ Décision',
    'decision.newTitle': 'Nouvelle décision (candidate)',
    'decision.editTitle': 'Décision {id}',
    'decision.confirm': 'Confirmer',
    'decision.revoke': 'Révoquer',
    'decision.supersede': 'Remplacer',
    'decision.frozenBanner': 'Décision confirmée : son contenu est figé. Pour la corriger, créez une décision qui la remplace.',
    'decision.confirmed': 'Décision {id} confirmée.',
    'decision.revoked': 'Décision {id} révoquée.',
    'decision.saved': 'Décision {id} enregistrée.',
    'decision.supersedePrompt': 'La nouvelle décision remplacera {id} une fois confirmée.',
    'decision.replaces': 'Remplace la décision {id}.',
    'status.candidate': 'Candidate',
    'status.confirmed': 'Confirmée',
    'status.superseded': 'Remplacée',
    'status.revoked': 'Révoquée',
    'form.objet': 'Objet',
    'form.decision': 'Décision retenue',
    'form.motif': 'Motif',
    'form.alternatives': 'Alternatives écartées',
    'form.projetPrincipal': 'Projet principal',
    'form.decideurs': 'Décideurs',
    'form.dateDecision': 'Date de décision',
    'form.dateEffet': "Date d'effet",
    'form.dateRevue': 'Date de revue',
    'form.confidentiality': 'Confidentialité',
    'placeholder.objet': "Ex. Format d'échange CATIA vers Capital",
    'placeholder.decision': 'Ex. Passer par STEP AP242',
    'placeholder.motif': 'Pourquoi cet arbitrage a été rendu',
    'placeholder.alternatives': 'Ex. IGES, export natif',
    'placeholder.decideurs': 'Codes séparés par des virgules',
    'placeholder.date': 'AAAA-MM-JJ',
  },
  en: {
    'filter.projects': 'Projects',
    'filter.statuses': 'Statuses',
    'filter.frequency': 'Frequency',
    'filter.nature': 'Type',
    'filter.labels': 'Labels',
    'filter.priority': 'Priority',
    'sort.title': 'Card order',
    'sort.priority': '↕ Priority, then due date',
    'sort.due': '↕ Due date, then priority',
    'sort.sheet': '↕ Sheet order',
    'filter.search': 'Search',
    'filter.button': 'Filters',
    'filter.clear': 'Clear all',
    'filter.searchPlaceholder': 'Search cards…',
    'filter.all': 'All',
    'filter.allFem': 'All',
    'filter.selected': '{n} selected',
    'view.table': 'Table',
    'action.newAction': '+ New Action',
    'action.cancel': 'Cancel',
    'action.save': 'Save',
    'action.createAction': 'Create action',
    'action.updateAction': 'Update',
    'settings.tooltip': 'Settings',
    'admin.tooltip': 'Administration: users and project members',
    'settings.title': 'Settings',
    'install.title': 'Installation',
    'install.desc': 'Creates MyAssistant_Data, backlog\'s only workbook (tabs PROJECTS, ACTIONS, DECISIONS). Safe to run again: only missing tabs are added.',
    'install.run': 'Install / update',
    'install.done': 'MyAssistant_Data ready and saved.',
    'install.alreadyDone': 'MyAssistant_Data already configured.',
    'gtasks.title': 'Google Tasks',
    'gtasks.desc': 'Imports your open Google tasks as actions, then keeps their state aligned: completing on one side completes on the other. A list named after a Gmail label files its tasks under that project.',
    'gtasks.run': 'Sync now',
    'owners.title': 'Owners without email',
    'owners.desc': 'Looks up hand-typed owners (name only) in the directory and stores their email when exactly one person matches, for reminders and notifications. Ambiguous names are left as they are.',
    'owners.run': 'Find emails',
    'owners.done': '{found} of {names} name(s) found, {actions} action(s) updated.',
    'owners.unresolved': ' Not found: {list}.',
    'form.file': 'File',
    'form.links': 'Links',
    'links.add': 'Add a link',
    'links.urlPlaceholder': 'Paste a URL (Drive, Docs, SharePoint, web…)',
    'links.titlePlaceholder': 'Title (optional)',
    'links.addButton': 'Add',
    'links.rename': 'Rename',
    'links.remove': 'Remove',
    'links.invalid': 'Paste an address starting with http:// or https://',
    'links.more': '{n} more link(s)',
    'links.noUrl': 'File name, no link',
    'form.planningTask': 'Planning task',
    'planning.none': '— None —',
    'planning.loading': 'Loading plannings…',
    'planning.unreadable': '(unreadable)',
    'tooltip.planningTask': 'Linked planning task',
    'gtasks.auto': 'Sync automatically every 15 minutes',
    'gtasks.done': '{created} task(s) imported, {closedInBacklog} action(s) completed and {reopenedInBacklog} reopened here, {closedInGoogle} task(s) completed and {reopenedInGoogle} reopened in Google ({lists} list(s) read).',
    'gtasks.linked': ' {linked} action(s) matched by their "Task ID", {duplicatesRemoved} duplicate(s) removed.',
    'gtasks.next': ' {nextOccurrences} next occurrence(s) created for recurring actions.',
    'toast.nextOccurrence': 'Next occurrence created for {date}',
    'gtasks.autoOn': 'Automatic sync on.',
    'gtasks.autoOff': 'Automatic sync off.',
    'check.run': 'Check installation',
    'check.noData': 'MyAssistant_Data is not configured: click "Install / update".',
    'check.allOk': 'Everything is in place.',
    'check.ok': '{sheet}: OK ({rows} rows)',
    'check.missing': '{sheet}: tab missing',
    'check.columns': '{sheet}: missing columns ({list})',
    'table.project': 'Project',
    'table.description': 'Description',
    'table.owner': 'Owner',
    'table.frequency': 'Frequency',
    'table.nature': 'Type',
    'table.dueDate': 'Due date',
    'table.priority': 'Priority',
    'table.status': 'Status',
    'table.actions': 'Actions',
    'modal.newActionTitle': 'New PMO Action',
    'modal.editActionTitle': 'Edit action {id}',
    'form.project': 'Project',
    'form.labels': 'Other Gmail labels',
    'labels.none': 'No Gmail label available.',
    'source.open': 'Open the origin (email, document or Google task)',
    'source.link': '🔗 Open where this task came from',
    'source.tasksOf': '{name}\'s Tasks',
    'source.account': 'Google task of {email}',
    'form.owner': 'Owner',
    'form.description': 'Description',
    'form.frequency': 'Frequency',
    'form.nature': 'Type',
    'form.dueDate': 'Due date',
    'form.priority': 'Priority',
    'form.status': 'Status',
    'form.notes': 'Notes / Comments',
    'picker.search': 'Type a Gmail label name…',
    'picker.account': 'Labels of Gmail account {email}',
    'picker.noMatch': 'No label matches.',
    'project.outsideGmail': '{name} (not in Gmail)',
    'placeholder.owner': 'Type a name to search the directory',
    'owner.noEmail': 'Typed as free text, not from the directory',
    'owner.searching': 'Searching the directory…',
    'owner.noMatch': 'Nobody matches.',
    'placeholder.description': 'Detailed description of the action...',
    'picker.searchType': 'Email, Meeting… (Enter adds a new value)',
    'placeholder.notes': 'Additional notes or technical details...',
    'priority.p0': 'P0 · Critical',
    'priority.p1': 'P1 · High',
    'priority.p2': 'P2 · Medium',
    'priority.p3': 'P3 · Low',
    'status.notStarted': 'Not started',
    'status.inProgress': 'In progress',
    'status.waiting': 'Waiting',
    'status.blocked': 'Blocked',
    'status.done': 'Done',
    'tooltip.editAction': 'Edit action',
    'action.delete': 'Delete',
    'confirm.deleteAction': 'Delete action {id} "{title}"?',
    'confirm.deleteActionGtask': '\nIts Google Tasks task will be deleted too.',
    'toast.actionDeleted': 'Action {id} deleted.',
    'toast.gtaskNotDeleted': 'Action {id} deleted, but not its Google Tasks task.',
    'tooltip.hasNotes': 'Has notes',
    'note.prefix': '📝 Note: ',
    'na': 'N/A',
    'toast.loadingData': 'Loading data...',
    'toast.dataUpToDate': 'Data up to date',
    'toast.loadError': 'Load error: ',
    'toast.actionModified': 'Action {id} changed: {status}',
    'toast.syncError': 'Sync error!',
    'toast.updating': 'Updating action...',
    'toast.actionUpdated': 'Action {id} updated!',
    'toast.updateError': 'Update error: ',
    'toast.creating': 'Creating action...',
    'toast.actionCreated': 'Action {id} created successfully.',
    'toast.createError': 'Create error: ',
    'toast.settingsSaved': 'Settings saved.',
    'validation.required': 'Owner and description are required.',
    'common.loading': 'Loading...',
    'common.saving': 'Saving...',
    'common.error': 'Error: ',
    'mode.actions': 'Actions',
    'mode.decisions': 'Decisions',
    'filter.decSearchPlaceholder': 'Subject / decision / rationale...',
    'table.objet': 'Subject',
    'table.decision': 'Decision',
    'table.dateEffet': 'Effective date',
    'decision.new': '+ Decision',
    'decision.newTitle': 'New decision (candidate)',
    'decision.editTitle': 'Decision {id}',
    'decision.confirm': 'Confirm',
    'decision.revoke': 'Revoke',
    'decision.supersede': 'Supersede',
    'decision.frozenBanner': 'Confirmed decision: its content is frozen. To correct it, create a decision that supersedes it.',
    'decision.confirmed': 'Decision {id} confirmed.',
    'decision.revoked': 'Decision {id} revoked.',
    'decision.saved': 'Decision {id} saved.',
    'decision.supersedePrompt': 'The new decision will supersede {id} once confirmed.',
    'decision.replaces': 'Supersedes decision {id}.',
    'status.candidate': 'Candidate',
    'status.confirmed': 'Confirmed',
    'status.superseded': 'Superseded',
    'status.revoked': 'Revoked',
    'form.objet': 'Subject',
    'form.decision': 'Decision made',
    'form.motif': 'Rationale',
    'form.alternatives': 'Alternatives rejected',
    'form.projetPrincipal': 'Main project',
    'form.decideurs': 'Deciders',
    'form.dateDecision': 'Decision date',
    'form.dateEffet': 'Effective date',
    'form.dateRevue': 'Review date',
    'form.confidentiality': 'Confidentiality',
    'placeholder.objet': 'e.g. CATIA to Capital exchange format',
    'placeholder.decision': 'e.g. Use STEP AP242',
    'placeholder.motif': 'Why this call was made',
    'placeholder.alternatives': 'e.g. IGES, native export',
    'placeholder.decideurs': 'Comma-separated codes',
    'placeholder.date': 'YYYY-MM-DD',
  }
};

// Valeur métier (stockée dans la feuille, jamais traduite) -> clé de libellé affiché.
const STATUS_LABEL_KEYS = {
  'Not started': 'status.notStarted',
  'In progress': 'status.inProgress',
  'Waiting': 'status.waiting',
  'Blocked': 'status.blocked',
  'Done': 'status.done'
};
const PRIORITY_LABEL_KEYS = {
  'P0': 'priority.p0',
  'P1': 'priority.p1',
  'P2': 'priority.p2',
  'P3': 'priority.p3'
};

let currentLang = localStorage.getItem(LANG_STORAGE_KEY) || (navigator.language && navigator.language.indexOf('fr') === 0 ? 'fr' : 'en');

function t(key, vars) {
  let str = (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.fr[key] || key;
  if (vars) {
    Object.keys(vars).forEach(k => { str = str.replace('{' + k + '}', vars[k]); });
  }
  return str;
}

function statusLabel(value) {
  return STATUS_LABEL_KEYS[value] ? t(STATUS_LABEL_KEYS[value]) : value;
}
function priorityLabel(value) {
  return PRIORITY_LABEL_KEYS[value] ? t(PRIORITY_LABEL_KEYS[value]) : value;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  // <option> : le texte affiché change, la value (donnée métier) ne change jamais.
  document.querySelectorAll('#inputPriority option').forEach(opt => { opt.textContent = priorityLabel(opt.value); });
  document.querySelectorAll('#inputStatus option').forEach(opt => { opt.textContent = statusLabel(opt.value); });
  document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === currentLang));
  document.documentElement.lang = currentLang;
}

function setLang(lang) {
  currentLang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyTranslations();
  initPriorityDropdown();
  populateDynamicDropdowns();
  render();
  if (rawDecisionsData.length || decisionRefData.projects.length) {
    populateDecisionDropdowns();
    renderDecisions();
  }
}

function wireLangSwitch() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
}

// ----------------------------------------------------------------------

const STATUSES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'];
let rawActionsData = [];
let filteredActionsData = [];
let currentView = 'kanban';
let draggedActionId = null;

let selectedProjects = [];
let selectedStatuses = [];
let selectedFrequencies = [];
let selectedTypes = [];
let selectedLabels = [];
let selectedPriorities = [];

// Ordre des cartes (Kanban et Table), retenu dans le navigateur ; le Sheet n'est jamais réordonné.
const SORT_STORAGE_KEY = 'myassistant.backlog.sort';
let currentSort = 'priority';
try { currentSort = localStorage.getItem(SORT_STORAGE_KEY) || 'priority'; } catch (e) { /* stockage indisponible */ }

function onSortChange() {
  currentSort = document.getElementById('sortSelect').value;
  try { localStorage.setItem(SORT_STORAGE_KEY, currentSort); } catch (e) { /* stockage indisponible */ }
  applyFilters();
}

const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };

/** Rang de priorité (inconnue ou vide en dernier) et échéance AAAA-MM-JJ (vide en dernier). */
function priorityRank(a) {
  return a.priority in PRIORITY_RANK ? PRIORITY_RANK[a.priority] : 9;
}
function dueKey(a) {
  return /^\d{4}-\d{2}-\d{2}/.test(a.dueDate || '') ? a.dueDate.slice(0, 10) : '9999-99-99';
}

function sortActions(list) {
  if (currentSort === 'sheet') return list;
  const byPriority = (a, b) => priorityRank(a) - priorityRank(b);
  const byDue = (a, b) => dueKey(a).localeCompare(dueKey(b));
  const first = currentSort === 'due' ? byDue : byPriority;
  const second = currentSort === 'due' ? byPriority : byDue;
  // Tri stable : à égalité, l'ordre du Sheet est conservé.
  return list.slice().sort((a, b) => first(a, b) || second(a, b));
}

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  wireLangSwitch();
  initStatusDropdown();
  initPriorityDropdown();
  document.getElementById('sortSelect').value = currentSort;
  const cached = readCachedActions();
  if (cached) showActions(cached);
  else setLoading(true);
  fetchServerData();
  google.script.run
    .withSuccessHandler(onLabelsLoaded)
    .withFailureHandler(() => {})
    .api_getDecisionRefData();
  google.script.run
    .withSuccessHandler(showUserBadge)
    .withFailureHandler(() => {})
    .api_getCurrentUser();
  google.script.run
    .withSuccessHandler(showAdminLink)
    .withFailureHandler(() => {})
    .api_getAdminAccess();

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
      document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
    }
    if (!e.target.closest('.filter-anchor')) {
      document.querySelectorAll('.filter-panel').forEach(m => m.classList.remove('show'));
    }
  });
});

function toggleDropdown(id, event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById(id);
  const isShow = menu.classList.contains('show');
  document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
  if (!isShow) menu.classList.add('show');
}

// Un seul bouton « Filtres » (comme Trello) : toutes les listes à cocher dans un panneau.
function toggleFilterPanel(id, event) {
  if (event) event.stopPropagation();
  document.getElementById(id).classList.toggle('show');
}

function clearFilters(mode) {
  const panel = document.getElementById(mode === 'actions' ? 'actionsFilterPanel' : 'decisionsFilterPanel');
  panel.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => { cb.checked = false; });
  if (mode === 'actions') {
    onProjectCheckChange(); onStatusCheckChange(); onLabelCheckChange(); onPriorityCheckChange(); onFrequencyCheckChange(); onTypeCheckChange();
  } else {
    onDecProjectChange(); onDecStatusChange();
  }
}

function setFilterCount(id, n) {
  const badge = document.getElementById(id);
  badge.textContent = n ? String(n) : '';
  badge.style.display = n ? 'inline-flex' : 'none';
  badge.closest('.btn-filter').classList.toggle('active', !!n);
}

function initStatusDropdown() {
  const container = document.getElementById('statusMenu');
  container.innerHTML = '';
  STATUSES.forEach(s => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${s}"> <span>${escapeHtml(statusLabel(s))}</span>`;
    item.querySelector('input').addEventListener('change', onStatusCheckChange);
    container.appendChild(item);
  });
}

function initPriorityDropdown() {
  const container = document.getElementById('priorityMenu');
  container.innerHTML = '';
  Object.keys(PRIORITY_LABEL_KEYS).forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    const checked = selectedPriorities.includes(p.toLowerCase()) ? ' checked' : '';
    item.innerHTML = `<input type="checkbox" value="${p}"${checked}> <span>${escapeHtml(priorityLabel(p))}</span>`;
    item.querySelector('input').addEventListener('change', onPriorityCheckChange);
    container.appendChild(item);
  });
}

function renderLabelMenu() {
  // Labels : ceux portés par au moins une action, cases déjà cochées conservées.
  const labelContainer = document.getElementById('labelMenu');
  labelContainer.innerHTML = '';
  const labels = [...new Set(rawActionsData.flatMap(a => a.labels || []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  labels.forEach(l => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    const checked = selectedLabels.includes(l.toLowerCase()) ? ' checked' : '';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(l)}"${checked}> ${labelChip(l)}`;
    item.querySelector('input').addEventListener('change', onLabelCheckChange);
    labelContainer.appendChild(item);
  });
}

function populateDynamicDropdowns() {
  const projContainer = document.getElementById('projectMenu');
  projContainer.innerHTML = '';
  const projects = [...new Set(rawActionsData.map(a => a.project).filter(Boolean))].sort();
  projects.forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(p)}"> <span>${escapeHtml(p)}</span>`;
    item.querySelector('input').addEventListener('change', onProjectCheckChange);
    projContainer.appendChild(item);
  });

  renderLabelMenu();

  const freqContainer = document.getElementById('frequencyMenu');
  freqContainer.innerHTML = '';
  const frequencies = [...new Set(rawActionsData.map(a => a.frequency).filter(Boolean))].sort();
  frequencies.forEach(f => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(f)}"> <span>${escapeHtml(f)}</span>`;
    item.querySelector('input').addEventListener('change', onFrequencyCheckChange);
    freqContainer.appendChild(item);
  });

  const typeContainer = document.getElementById('typeMenu');
  typeContainer.innerHTML = '';
  const types = typeOptions().sort((a, b) => a.localeCompare(b));
  types.forEach(n => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(n)}"> <span>${escapeHtml(n)}</span>`;
    item.querySelector('input').addEventListener('change', onTypeCheckChange);
    typeContainer.appendChild(item);
  });
}

function onProjectCheckChange() {
  const checkboxes = document.querySelectorAll('#projectMenu input[type="checkbox"]:checked');
  selectedProjects = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('projectBtnLabel', selectedProjects, checkboxes, t('filter.all'));
  applyFilters();
}

function onStatusCheckChange() {
  const checkboxes = document.querySelectorAll('#statusMenu input[type="checkbox"]:checked');
  selectedStatuses = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('statusBtnLabel', selectedStatuses, checkboxes, t('filter.all'), statusLabel);
  applyFilters();
}

function onLabelCheckChange() {
  const checkboxes = document.querySelectorAll('#labelMenu input[type="checkbox"]:checked');
  selectedLabels = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('labelBtnLabel', selectedLabels, checkboxes, t('filter.all'));
  applyFilters();
}

function onPriorityCheckChange() {
  const checkboxes = document.querySelectorAll('#priorityMenu input[type="checkbox"]:checked');
  selectedPriorities = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('priorityBtnLabel', selectedPriorities, checkboxes, t('filter.allFem'), priorityLabel);
  applyFilters();
}

function onFrequencyCheckChange() {
  const checkboxes = document.querySelectorAll('#frequencyMenu input[type="checkbox"]:checked');
  selectedFrequencies = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('frequencyBtnLabel', selectedFrequencies, checkboxes, t('filter.allFem'));
  applyFilters();
}

function onTypeCheckChange() {
  const checkboxes = document.querySelectorAll('#typeMenu input[type="checkbox"]:checked');
  selectedTypes = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('typeBtnLabel', selectedTypes, checkboxes, t('filter.allFem'));
  applyFilters();
}

function updateLabel(elementId, selectedArray, checkboxes, defaultText, labelFn) {
  const label = document.getElementById(elementId);
  if (selectedArray.length === 0) label.textContent = '';
  else if (selectedArray.length === 1) label.textContent = labelFn ? labelFn(checkboxes[0].value) : checkboxes[0].value;
  else label.textContent = t('filter.selected', { n: selectedArray.length });
}

// Dernière liste reçue, gardée dans le navigateur : à l'ouverture, le tableau
// s'affiche tout de suite avec elle pendant que le serveur renvoie la version à jour.
const ACTIONS_CACHE_KEY = 'myassistant.backlog.actions.v1';

function readCachedActions() {
  try {
    const data = JSON.parse(localStorage.getItem(ACTIONS_CACHE_KEY) || 'null');
    return Array.isArray(data) ? data : null;
  } catch (e) {
    return null;
  }
}

function writeCachedActions(data) {
  try { localStorage.setItem(ACTIONS_CACHE_KEY, JSON.stringify(data)); } catch (e) { /* stockage plein ou indisponible */ }
}

function setLoading(visible) {
  document.getElementById('loadingOverlay').classList.toggle('visible', visible);
}

function showActions(data) {
  rawActionsData = data;
  populateDynamicDropdowns();
  applyFilters();
}

function fetchServerData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      showActions(data);
      writeCachedActions(data);
      setLoading(false);
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => {
      setLoading(false);
      showToast(t('toast.loadError') + err.message, true);
    })
    .api_getActionsData();
}

/** Labels Gmail arrivés : les pastilles déjà affichées prennent leurs couleurs, un sélecteur ouvert sa liste. */
function onLabelsLoaded(data) {
  decisionRefData = data;
  renderLabelMenu();
  render();
  Object.keys(pickers).forEach(id => {
    if (document.getElementById(pickers[id].containerId).querySelector('.tag-input')) renderPicker(id);
  });
}

function applyFilters() {
  setFilterCount('actionsFilterCount', selectedProjects.length + selectedStatuses.length + selectedLabels.length + selectedPriorities.length + selectedFrequencies.length + selectedTypes.length);
  const searchFilter = document.getElementById('filterSearch').value.toLowerCase();

  filteredActionsData = rawActionsData.filter(item => {
    const matchProject = selectedProjects.length === 0 ||
      (item.project && selectedProjects.includes(item.project.toLowerCase()));
    const matchStatus = selectedStatuses.length === 0 ||
      (item.status && selectedStatuses.includes(item.status.toLowerCase()));
    const matchLabel = selectedLabels.length === 0 ||
      (item.labels || []).some(l => selectedLabels.includes(String(l).toLowerCase()));
    const matchPriority = selectedPriorities.length === 0 ||
      (item.priority && selectedPriorities.includes(item.priority.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchType = selectedTypes.length === 0 ||
      splitTypes(item.type).some(v => selectedTypes.includes(v.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.owner && item.owner.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.comments && item.comments.toLowerCase().includes(searchFilter));

    return matchProject && matchStatus && matchLabel && matchPriority && matchFrequency && matchType && matchSearch;
  });
  filteredActionsData = sortActions(filteredActionsData);

  render();
}

function render() {
  if (currentView === 'kanban') renderKanban();
  else renderTable();
}

function renderKanban() {
  const board = document.getElementById('kanbanView');
  board.innerHTML = '';

  STATUSES.forEach(status => {
    const actionsForStatus = filteredActionsData.filter(a => a.status === status);

    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.status = status;

    col.innerHTML = `
      <div class="kanban-col-header">
        <span>${escapeHtml(statusLabel(status))}</span>
        <span class="kanban-col-count">${actionsForStatus.length}</span>
      </div>
      <div class="kanban-cards"></div>
    `;

    col.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      col.classList.add('drag-over');
    });

    col.addEventListener('dragleave', () => col.classList.remove('drag-over'));

    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('drag-over');
      if (draggedActionId) {
        updateStatusOptimistic(draggedActionId, status);
        draggedActionId = null;
      }
    });

    const cardsContainer = col.querySelector('.kanban-cards');

    actionsForStatus.forEach(action => {
      const card = document.createElement('div');
      card.className = `card prio-${action.priority}`;
      card.setAttribute('draggable', 'true');

      if (action.comments && action.comments.trim() !== '') {
        card.setAttribute('data-tooltip', t('note.prefix') + action.comments);
      }

      card.title = action.id;
      card.innerHTML = `
        <button class="btn-edit-card" title="${escapeHtml(t('tooltip.editAction'))}">✎</button>
        ${(action.project || (action.labels || []).length) ? `<div class="card-labels">
          ${action.project ? labelChip(action.project, 'chip-sm chip-project') : ''}${labelTags(action)}
        </div>` : ''}
        <div class="card-title">${escapeHtml(action.description)}</div>
        <div class="card-footer">
          <div class="card-badges">
            ${dueBadge(action)}
            ${priorityBadge(action)}
            ${action.frequency ? `<span class="badge-item" title="${escapeHtml(t('form.frequency'))}">↻ ${escapeHtml(action.frequency)}</span>` : ''}
            ${splitTypes(action.type).map(v => `<span class="badge-item" title="${escapeHtml(t('form.nature'))}">${escapeHtml(v)}</span>`).join('')}
            ${action.comments ? `<span class="badge-item" title="${escapeHtml(t('tooltip.hasNotes'))}">≡</span>` : ''}
            ${planningBadge(action)}
            ${sourceLink(action)}
          </div>
          <div class="card-members">${ownerAvatars(action)}</div>
        </div>
        ${cardLinksHtml(action)}
      `;

      const editBtn = card.querySelector('.btn-edit-card');
      editBtn.addEventListener('click', e => {
        e.stopPropagation();
        openModalForEdit(action.id);
      });

      card.addEventListener('dragstart', e => {
        draggedActionId = action.id;
        e.dataTransfer.setData('text/plain', action.id);
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });

      card.addEventListener('dragend', () => card.classList.remove('dragging'));

      cardsContainer.appendChild(card);
    });

    board.appendChild(col);
  });
}

function renderTable() {
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';

  filteredActionsData.forEach(action => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(action.id)}</strong></td>
      <td>${action.project ? labelChip(action.project, 'chip-sm') : ''}</td>
      <td>
        ${escapeHtml(action.description)}
        ${action.comments ? `<span class="tooltip-icon" data-tooltip="${escapeHtml(action.comments)}">📝</span>` : ''}
        ${(action.labels || []).length ? `<div class="card-tags">${labelTags(action)}</div>` : ''}
        ${sourceLink(action)}
      </td>
      <td>${ownerTags(action)}</td>
      <td><span class="tag tag-freq">${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">${escapeHtml(action.type || '-')}</span></td>
      <td>${escapeHtml(formatDueDate(action.dueDate))}</td>
      <td><span class="badge" style="background:#f3f4f6;">${escapeHtml(priorityLabel(action.priority))}</span></td>
      <td>
        <select class="status-select" style="padding:4px 8px;">
          ${STATUSES.map(s => `<option value="${s}" ${s === action.status ? 'selected' : ''}>${escapeHtml(statusLabel(s))}</option>`).join('')}
        </select>
      </td>
      <td>
        <button class="btn-edit-row" style="cursor:pointer; border:none; background:none;">🖊️</button>
      </td>
    `;

    tr.querySelector('.status-select').addEventListener(
      'change',
      e => updateStatusOptimistic(action.id, e.target.value)
    );
    tr.querySelector('.btn-edit-row').addEventListener('click', () => openModalForEdit(action.id));

    tbody.appendChild(tr);
  });
}

function switchView(view) {
  currentView = view;
  document.getElementById('btnKanbanView').classList.toggle('active', view === 'kanban');
  document.getElementById('btnTableView').classList.toggle('active', view === 'table');
  document.getElementById('kanbanView').style.display = view === 'kanban' ? 'grid' : 'none';
  document.getElementById('tableView').style.display = view === 'table' ? 'block' : 'none';
  render();
}

function updateStatusOptimistic(id, newStatus) {
  const targetAction = rawActionsData.find(a => String(a.id) === String(id));
  if (!targetAction || targetAction.status === newStatus) return;

  const oldStatus = targetAction.status;
  targetAction.status = newStatus;

  applyFilters();
  showToast(t('toast.actionModified', { id, status: statusLabel(newStatus) }));

  google.script.run
    .withSuccessHandler(result => {
      // Action récurrente terminée : le serveur a créé l'occurrence suivante.
      if (result && result.next) {
        rawActionsData.push(result.next);
        applyFilters();
        showToast(t('toast.nextOccurrence', { date: result.next.dueDate }));
      }
    })
    .withFailureHandler(err => {
      targetAction.status = oldStatus;
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_updateActionStatus(id, newStatus);
}

/**
 * Suppression après confirmation : la carte disparaît tout de suite, le serveur
 * la passe en `deleted` (réversible depuis la feuille). Retourne false si annulée.
 */
function deleteActionConfirmed(id) {
  const index = rawActionsData.findIndex(a => String(a.id) === String(id));
  if (index < 0) return false;
  const action = rawActionsData[index];
  const linked = !!action.googleTaskLinked;
  const message = t('confirm.deleteAction', { id, title: action.description || '' }) + (linked ? t('confirm.deleteActionGtask') : '');
  if (!confirm(message)) return false;

  rawActionsData.splice(index, 1);
  writeCachedActions(rawActionsData);
  applyFilters();
  google.script.run
    .withSuccessHandler(result => {
      showToast(t(result && result.googleTask === 'failed' ? 'toast.gtaskNotDeleted' : 'toast.actionDeleted', { id }));
    })
    .withFailureHandler(() => {
      rawActionsData.splice(index, 0, action);
      writeCachedActions(rawActionsData);
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_deleteAction(id);
  return true;
}

function handleDeleteFromModal() {
  const id = document.getElementById('editActionId').value;
  if (id && deleteActionConfirmed(id)) closeModal();
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  // Texte tapé sans Entrée dans un champ à pastilles : on le garde quand même.
  ['inputOwner', 'inputType'].forEach(id => {
    const typed = document.getElementById(pickers[id].containerId).querySelector('.tag-typed');
    if (typed && typed.value.trim()) choosePickerValue(id, typed.value);
  });
  const formData = {
    id: editId,
    project: document.getElementById('inputProject').value,
    labels: pickers.inputLabels.selected.slice(),
    description: document.getElementById('inputDescription').value,
    owners: selectedOwners(),
    owner: selectedOwners().map(p => p.name).join(', '),
    frequency: document.getElementById('inputFrequency').value,
    type: pickers.inputType.selected.join(', '),
    dueDate: dueDateValue(),
    priority: document.getElementById('inputPriority').value,
    status: document.getElementById('inputStatus').value,
    comments: document.getElementById('inputComments').value,
    links: formLinks.map(l => ({ title: l.title, url: l.url })),
    ...planningTaskValue()
  };

  if (!formData.owner || !formData.description) {
    showToast(t('validation.required'), true);
    return;
  }

  closeModal();

  if (editId) {
    const index = rawActionsData.findIndex(a => String(a.id) === String(editId));
    if (index !== -1) {
      rawActionsData[index] = { ...rawActionsData[index], ...formData };
      applyFilters();
    }
    showToast(t('toast.updating'));

    google.script.run
      .withSuccessHandler(updatedAction => {
        fetchServerData();
        showToast(t('toast.actionUpdated', { id: updatedAction.id }));
      })
      .withFailureHandler(err => showToast(t('toast.updateError') + err.message, true))
      .api_updateAction(formData);
  } else {
    showToast(t('toast.creating'));
    google.script.run
      .withSuccessHandler(createdAction => {
        rawActionsData.push(createdAction);
        populateDynamicDropdowns();
        applyFilters();
        showToast(t('toast.actionCreated', { id: createdAction.id }));
      })
      .withFailureHandler(err => showToast(t('toast.createError') + err.message, true))
      .api_createAction(formData);
  }
}

// ----------------------------------------------------------------------
// Sélecteur de labels Gmail (D-024) : projet (un seul) et autres labels
// (plusieurs), pour les actions comme pour les décisions. Jamais de texte
// libre, Gmail est maître des noms ; chaque label garde sa couleur Gmail.
// Un label historique hors Gmail reste affiché pour qu'on puisse
// réenregistrer l'élément sans le perdre.
// ----------------------------------------------------------------------
const pickers = {
  inputProject: { containerId: 'inputProjectPicker', multiple: false, showAccount: true },
  inputLabels: { containerId: 'inputLabelsPicker', multiple: true },
  // Nature : plusieurs valeurs libres (pas des labels Gmail), Entrée en crée une nouvelle.
  // Porteurs : chips « personne » ; la saisie cherche dans l'annuaire Google Workspace.
  inputOwner: { containerId: 'inputOwnerPicker', multiple: true, plain: true, allowNew: true, options: ownerOptions, placeholder: 'placeholder.owner',
    onQuery: searchOwners, suggest: ownerSuggestionNames, renderOption: ownerOptionHtml, chipHtml: ownerChipHtml, status: ownerStatusHtml },
  inputType: { containerId: 'inputTypePicker', multiple: true, plain: true, allowNew: true, options: typeOptions, placeholder: 'picker.searchType' },
  inputProjetPrincipal: { containerId: 'inputProjetPrincipalPicker', multiple: false, showAccount: true }
};

function gmailLabelNames() {
  return decisionRefData.projects.map(p => p.code).filter(Boolean);
}

/** Style inline d'une pastille : la couleur du label dans Gmail, sinon le gris neutre. */
function labelChipStyle(name) {
  const label = decisionRefData.projects.find(p => p.code === name);
  if (!label || !label.backgroundColor) return '';
  return `background:${label.backgroundColor};color:${label.textColor || '#000'};border-color:${label.backgroundColor};`;
}

function labelChip(name, extraClass) {
  return `<span class="chip ${extraClass || ''}" style="${escapeHtml(labelChipStyle(name))}">${escapeHtml(name)}</span>`;
}

// Champ à saisie : on tape quelques lettres, les labels correspondants
// s'affichent dessous (flèches + Entrée, ou clic). Les labels choisis
// apparaissent en pastilles dans le champ, × pour les retirer.
const PICKER_MAX_SUGGESTIONS = 12;

function setPicker(id, values) {
  const state = pickers[id];
  state.selected = (values || []).filter(Boolean);
  state.query = '';
  state.active = 0;
  state.open = false;
  state.disabled = false;
  const box = document.getElementById(state.containerId);
  box.innerHTML = `
    <div class="tag-input">
      <span class="tag-selected"></span>
      <input type="text" class="tag-typed" autocomplete="off" placeholder="${escapeHtml(pickerPlaceholder(id))}">
    </div>
    <div class="tag-suggest" role="listbox"></div>
    <div class="chip-notice"></div>`;
  const input = box.querySelector('.tag-typed');
  input.addEventListener('input', () => {
    state.query = input.value;
    state.active = 0;
    state.open = true;
    if (state.onQuery) state.onQuery(id);
    renderPicker(id);
  });
  input.addEventListener('focus', () => { state.open = true; renderPicker(id); });
  // Un clic dans la liste (mousedown) passe avant la perte de focus : on referme après.
  input.addEventListener('blur', () => setTimeout(() => { state.open = false; renderPicker(id); }, 150));
  input.addEventListener('keydown', e => onPickerKey(id, e));
  box.querySelector('.tag-input').addEventListener('click', e => {
    const remove = e.target.closest('.chip-remove');
    if (remove && !state.disabled) {
      togglePickerValue(id, remove.getAttribute('data-name'));
      return;
    }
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

function pickerOptions(id) {
  return pickers[id].options ? pickers[id].options() : gmailLabelNames();
}

function pickerPlaceholder(id) {
  return t(pickers[id].placeholder || 'picker.search');
}

function pickerSuggestions(id) {
  const state = pickers[id];
  if (state.suggest) return state.suggest(id).filter(n => state.selected.indexOf(n) === -1).slice(0, PICKER_MAX_SUGGESTIONS);
  const needle = (state.query || '').trim().toLowerCase();
  return pickerOptions(id)
    .filter(n => state.selected.indexOf(n) === -1)
    .filter(n => !needle || n.toLowerCase().indexOf(needle) !== -1)
    // Les noms qui commencent par la saisie d'abord, puis ceux qui la contiennent.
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
  const known = pickerOptions(id).find(n => n.toLowerCase() === name.toLowerCase());
  if (known) name = known;
  if (state.multiple) {
    if (state.selected.indexOf(name) === -1) state.selected.push(name);
  } else {
    state.selected = [name];
  }
  state.query = '';
  state.active = 0;
  state.open = state.multiple;
  const input = document.getElementById(state.containerId).querySelector('.tag-typed');
  input.value = '';
  if (!state.multiple) input.blur();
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
  if (!state.multiple) document.getElementById(id).value = state.selected[0] || '';
  const names = pickerOptions(id);

  // Pastilles choisies, dans le champ.
  box.querySelector('.tag-selected').innerHTML = state.selected.map(n => {
    if (state.chipHtml) return state.chipHtml(n, state.disabled);
    const outside = !state.plain && names.indexOf(n) === -1;
    const text = outside ? t('project.outsideGmail', { name: n }) : n;
    return `<span class="chip${outside ? ' outside' : ''}" style="${escapeHtml(outside ? '' : labelChipStyle(n))}">${escapeHtml(text)}` +
      (state.disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(n)}" aria-label="×">×</button>`) + '</span>';
  }).join('');
  const input = box.querySelector('.tag-typed');
  input.placeholder = state.selected.length && !state.multiple ? '' : pickerPlaceholder(id);

  // Suggestions sous le champ, seulement pendant la saisie.
  const suggest = box.querySelector('.tag-suggest');
  const suggestions = pickerSuggestions(id);
  const status = state.status ? state.status(id) : '';
  if (state.open && !state.disabled && (status || (names.length && (suggestions.length || !state.allowNew)))) {
    suggest.innerHTML = (suggestions.length
      ? suggestions.map((n, i) => `<div class="tag-option${i === state.active ? ' active' : ''}" role="option" data-name="${escapeHtml(n)}">` +
          (state.renderOption ? state.renderOption(n) : `<span class="chip chip-sm" style="${escapeHtml(labelChipStyle(n))}">${escapeHtml(n)}</span>`) + '</div>').join('')
      : (status ? '' : `<div class="tag-empty">${escapeHtml(t('picker.noMatch'))}</div>`)) + status;
    suggest.style.display = 'block';
  } else {
    suggest.innerHTML = '';
    suggest.style.display = 'none';
  }

  // Sous le champ : pourquoi la liste est vide, et de quel compte viennent les labels.
  const notice = [];
  if (state.plain) { box.querySelector('.chip-notice').innerHTML = ''; return; }
  if (decisionRefData.gmailError) notice.push(`<div class="chip-empty error">${escapeHtml(decisionRefData.gmailError)}</div>`);
  else if (!names.length) notice.push(`<div class="chip-empty">${escapeHtml(t('labels.none'))}</div>`);
  if (state.showAccount && decisionRefData.gmailAccount) {
    notice.push(`<div class="chip-account">${escapeHtml(t('picker.account', { email: decisionRefData.gmailAccount }))}</div>`);
  }
  box.querySelector('.chip-notice').innerHTML = notice.join('');
}

/**
 * Sélectionne `value` dans un <select> fixe (priorité, statut). Une valeur
 * importée d'un ancien fichier (« high », « Haute »...) est rapprochée sans
 * tenir compte de la casse ; sinon elle est ajoutée telle quelle plutôt
 * que de laisser un champ vide qui l'effacerait à l'enregistrement.
 */
// Fréquence/Nature : valeurs anglaises (même liste que CHOICE_VALUES dans service/choices.ts,
// le serveur y ramène les anciennes saisies) plus toute autre valeur déjà utilisée dans le Sheet.
const CHOICE_DEFAULTS = {
  frequency: ['One-off', 'Daily', 'Weekly', 'Monthly'],
  type: ['Email', 'Meeting', 'Presentation', 'Files update'],
};

/** « Email, Meeting » → ['Email', 'Meeting']. */
function splitTypes(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

/** Natures proposées : la liste de base plus chaque valeur déjà utilisée (une par une, pas les combinaisons). */
function typeOptions() {
  const seen = new Map();
  [...CHOICE_DEFAULTS.type, ...rawActionsData.flatMap(a => splitTypes(a.type))].forEach(v => {
    if (!seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  });
  return [...seen.values()];
}

// Échéance : sélecteur de date (AAAA-MM-JJ). Une ancienne saisie illisible
// n'y apparaît pas ; on la renvoie telle quelle si le champ n'a pas été rempli.
function setDueDate(value) {
  const input = document.getElementById('inputDueDate');
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value || '');
  input.value = iso ? value : '';
  input.dataset.original = iso ? '' : (value || '');
}

function dueDateValue() {
  const input = document.getElementById('inputDueDate');
  return input.value || input.dataset.original || '';
}

/** `2026-10-27` → « 27 oct. 2026 » (ou « Oct 27, 2026 ») ; autre texte affiché tel quel. */
function formatDueDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return value || '';
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fillChoiceSelect(id, field, value) {
  const seen = new Map();
  [...CHOICE_DEFAULTS[field], ...rawActionsData.map(a => a[field])].forEach(v => {
    const text = String(v || '').trim();
    if (text && !seen.has(text.toLowerCase())) seen.set(text.toLowerCase(), text);
  });
  const select = document.getElementById(id);
  select.innerHTML = '<option value="">—</option>' + [...seen.values()]
    .map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
  setSelectValue(id, value, '');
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

// Porteurs : nom affiché → email (annuaire, ou chips déjà enregistrés).
// Un nom sans email reste un porteur en texte libre.
const ownerEmails = new Map();
const ownerSearch = { query: '', people: [], error: '', loading: false, timer: null, seq: 0 };

function splitOwners(value) {
  return String(value || '').split(/[,;]/).map(v => v.trim()).filter(Boolean);
}

function actionOwners(action) {
  const people = (action.owners && action.owners.length) ? action.owners : splitOwners(action.owner).map(name => ({ name, email: '' }));
  people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
  return people;
}

function ownerOptions() {
  const seen = new Set();
  const names = [];
  rawActionsData.forEach(a => actionOwners(a).forEach(p => {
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
    google.script.run
      .withSuccessHandler(res => {
        if (seq !== ownerSearch.seq) return;
        ownerSearch.loading = false;
        ownerSearch.people = (res && res.people) || [];
        ownerSearch.error = (res && res.error) || '';
        ownerSearch.people.forEach(p => { if (p.email) ownerEmails.set(p.name, p.email); });
        renderPicker(id);
      })
      .withFailureHandler(err => {
        if (seq !== ownerSearch.seq) return;
        ownerSearch.loading = false;
        ownerSearch.error = err.message;
        renderPicker(id);
      })
      .api_searchPeople(query);
  }, 250);
}

function ownerOptionHtml(name) {
  const email = ownerEmails.get(name);
  return `<span class="owner-name">${escapeHtml(name)}</span>${email ? `<span class="owner-email">${escapeHtml(email)}</span>` : ''}`;
}

function ownerChipHtml(name, disabled) {
  const email = ownerEmails.get(name);
  return `<span class="chip person-chip${email ? '' : ' no-email'}" title="${escapeHtml(email || t('owner.noEmail'))}">` +
    `<span class="person-avatar">${escapeHtml(name.charAt(0).toUpperCase())}</span>${escapeHtml(name)}` +
    (disabled ? '' : `<button type="button" class="chip-remove" data-name="${escapeHtml(name)}" aria-label="×">×</button>`) + '</span>';
}

function ownerStatusHtml(id) {
  const query = String(pickers[id].query || '').replace(/^@+/, '').trim();
  if (query.length < 2) return '';
  if (ownerSearch.loading) return `<div class="tag-empty">${escapeHtml(t('owner.searching'))}</div>`;
  if (ownerSearch.error) return `<div class="tag-empty error">${escapeHtml(ownerSearch.error)}</div>`;
  if (!ownerSuggestionNames(id).length) return `<div class="tag-empty">${escapeHtml(t('owner.noMatch'))}</div>`;
  return '';
}

function selectedOwners() {
  return pickers.inputOwner.selected.map(name => ({ name, email: ownerEmails.get(name) || '' }));
}

/** Échéance façon Trello : rouge si dépassée, orange sous 2 jours, vert si terminée. */
function dueBadge(action) {
  if (!action.dueDate) return '';
  const label = formatDueDate(action.dueDate);
  let cls = '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(action.dueDate);
  if (action.status === 'Done') cls = ' due-done';
  else if (m) {
    const days = (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(new Date().toDateString())) / 86400000;
    if (days < 0) cls = ' due-late';
    else if (days <= 2) cls = ' due-soon';
  }
  return `<span class="badge-item due${cls}" title="${escapeHtml(t('form.dueDate'))}">◷ ${escapeHtml(label)}</span>`;
}

function priorityBadge(action) {
  const p = String(action.priority || '').toLowerCase();
  if (['p0', 'p1'].indexOf(p) === -1) return '';
  // Sur la carte, le code seul (P0/P1) suffit : le libellé complet est dans l'infobulle.
  return `<span class="badge-item prio-high" title="${escapeHtml(t('form.priority') + ' : ' + priorityLabel(action.priority))}">▲ ${escapeHtml(action.priority)}</span>`;
}

/** Porteurs d'une carte : pastilles rondes à initiales (survol = nom et email). */
function ownerAvatars(action) {
  return actionOwners(action).map(p => `<span class="member${p.email ? '' : ' no-email'}" title="${escapeHtml(p.name + (p.email ? ' · ' + p.email : ''))}">${escapeHtml(initials(p.name))}</span>`).join('');
}

/** Bouton Administration : seulement pour un administrateur de l'app ou d'un projet. */
function showAdminLink(access) {
  const link = document.getElementById('adminLink');
  if (!link || !access || !access.managesProjects || typeof APP_URL !== 'string' || !APP_URL) return;
  link.href = APP_URL + (APP_URL.indexOf('?') >= 0 ? '&' : '?') + 'page=admin';
  link.hidden = false;
}

/** Pastille de l'utilisateur connecté : photo Google, sinon initiales (survol = nom et email). */
function showUserBadge(user) {
  const badge = document.getElementById('userBadge');
  if (!badge || !user || !user.email) return;
  badge.title = user.name && user.name !== user.email ? user.name + ' · ' + user.email : user.email;
  badge.textContent = initials(user.name && user.name !== user.email ? user.name : user.email.split('@')[0].replace(/[._-]+/g, ' '));
  if (user.photoUrl) {
    const img = document.createElement('img');
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { badge.textContent = ''; badge.appendChild(img); };
    img.src = user.photoUrl;
  }
  badge.hidden = false;
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
}

/** Porteurs d'une carte : chips personne (survol = email). */
function ownerTags(action) {
  return actionOwners(action).map(p => `<span class="person-inline" title="${escapeHtml(p.email || '')}">👤 ${escapeHtml(p.name)}</span>`).join(' ');
}

// Compatibilité avec les appels existants : un seul projet.
function fillProjectSelect(id, current) {
  setPicker(id, current ? [current] : []);
}

function fillLabelPicker(current) {
  setPicker('inputLabels', current || []);
}

function labelTags(action) {
  return (action.labels || []).map(l => labelChip(l, 'chip-sm')).join('');
}

// Traçabilité (D-023) : lien vers le mail, le document ou la tâche Google
// d'où vient l'action. Seuls les liens http(s) sont rendus cliquables.
function safeUrl(url) {
  return /^https?:\/\//i.test(url || '') ? url : '';
}

// Tâches planning (D-026) : chargées une fois, à la première ouverture du
// formulaire ; null tant que la liste n'est pas arrivée.
let planningWorkbooks = null;
let planningLoading = false;

function planningTaskByRef(ref) {
  if (!ref || !planningWorkbooks) return null;
  for (const wb of planningWorkbooks) {
    const task = wb.tasks.find(t => t.ref === ref);
    if (task) return task;
  }
  return null;
}

/** Badge de la tâche planning : nom à jour si le planning est chargé, sinon celui enregistré. */
function planningBadge(action) {
  if (!action.planningTaskRef) return '';
  const task = planningTaskByRef(action.planningTaskRef);
  const name = task ? task.name : (action.planningTask || action.planningTaskRef);
  const title = t('tooltip.planningTask') + ' : ' + (task ? task.path : name);
  return `<span class="badge-item planning-link" title="${escapeHtml(title)}">📅 ${escapeHtml(name.length > 28 ? name.slice(0, 28) + '…' : name)}</span>`;
}

/** Liste « Tâche planning » du formulaire, groupée par classeur ; la tâche déjà reliée reste choisie même hors liste. */
function fillPlanningSelect(currentRef, currentName) {
  const group = document.getElementById('planningTaskGroup');
  const select = document.getElementById('inputPlanningTask');
  const hasWorkbooks = planningWorkbooks && planningWorkbooks.length;
  group.style.display = hasWorkbooks || currentRef ? '' : 'none';
  let html = `<option value="">${escapeHtml(t('planning.none'))}</option>`;
  let found = false;
  (planningWorkbooks || []).forEach(wb => {
    const label = wb.error ? wb.name + ' ' + t('planning.unreadable') : wb.name;
    html += `<optgroup label="${escapeHtml(label)}">` + wb.tasks.map(task => {
      if (task.ref === currentRef) found = true;
      return `<option value="${escapeHtml(task.ref)}">${escapeHtml(task.path)}</option>`;
    }).join('') + '</optgroup>';
  });
  if (currentRef && !found) html += `<option value="${escapeHtml(currentRef)}">${escapeHtml(currentName || currentRef)}</option>`;
  if (planningWorkbooks === null) html += `<option value="" disabled>${escapeHtml(t('planning.loading'))}</option>`;
  select.innerHTML = html;
  select.value = currentRef || '';
}

function loadPlanningTasks(onLoaded) {
  if (planningWorkbooks !== null || planningLoading) return;
  planningLoading = true;
  google.script.run
    .withSuccessHandler(data => {
      planningWorkbooks = data || [];
      planningLoading = false;
      onLoaded();
      render();
    })
    .withFailureHandler(() => { planningWorkbooks = []; planningLoading = false; onLoaded(); })
    .api_getPlanningTasks();
}

/** Ref et nom de la tâche choisie, pour l'enregistrement. */
function planningTaskValue() {
  const ref = document.getElementById('inputPlanningTask').value;
  const task = planningTaskByRef(ref);
  const select = document.getElementById('inputPlanningTask');
  const name = task ? task.name : (ref && select.selectedOptions[0] ? select.selectedOptions[0].textContent : '');
  return { planningTaskRef: ref, planningTask: name };
}

/** Le formulaire s'ouvre tout de suite ; la liste des tâches s'y ajoute dès qu'elle arrive. */
function preparePlanningField(currentRef, currentName) {
  fillPlanningSelect(currentRef, currentName);
  loadPlanningTasks(() => {
    const select = document.getElementById('inputPlanningTask');
    const editId = document.getElementById('editActionId').value;
    const action = editId && rawActionsData.find(a => String(a.id) === String(editId));
    fillPlanningSelect(select.value || (action ? action.planningTaskRef : '') || '', action ? action.planningTask : '');
  });
}

// ----------------------------------------------------------------------
// Liens de la carte (colonne `file`, un par ligne) : vignettes cliquables.
// ----------------------------------------------------------------------

/** Type d'un lien, pour son icône et sa couleur. */
function linkKind(url) {
  const u = String(url || '').toLowerCase();
  if (!u) return 'text';
  if (u.indexOf('docs.google.com/document') !== -1) return 'docs';
  if (u.indexOf('docs.google.com/spreadsheets') !== -1) return 'sheets';
  if (u.indexOf('docs.google.com/presentation') !== -1) return 'slides';
  if (u.indexOf('docs.google.com/forms') !== -1) return 'forms';
  if (/drive\.google\.com\/drive\/.*folders/.test(u)) return 'folder';
  if (/\.pdf($|[?#])/.test(u)) return 'pdf';
  if (u.indexOf('drive.google.com') !== -1) return 'drive';
  if (/sharepoint\.com|onedrive|office\.com|\.(docx?|xlsx?|pptx?)($|[?#])/.test(u)) return 'office';
  return 'web';
}

const LINK_KINDS = {
  docs: { icon: '📄', label: 'Docs', bg: '#e8f0fe', tag: '#4285f4' },
  sheets: { icon: '📊', label: 'Sheets', bg: '#e6f4ea', tag: '#0f9d58' },
  slides: { icon: '📽️', label: 'Slides', bg: '#fef7e0', tag: '#e8a600' },
  forms: { icon: '📝', label: 'Forms', bg: '#f3e8fd', tag: '#7248b9' },
  folder: { icon: '📁', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  drive: { icon: '🗂️', label: 'Drive', bg: '#f1f3f4', tag: '#5f6368' },
  pdf: { icon: '📕', label: 'PDF', bg: '#fce8e6', tag: '#db4437' },
  office: { icon: '📘', label: 'Office', bg: '#e7effa', tag: '#185abd' },
  web: { icon: '🌐', label: 'Web', bg: '#eef2ff', tag: '#6366f1' },
  text: { icon: '📎', label: '', bg: '#f3f4f6', tag: '#6b7280' }
};

function linkHost(url) {
  const m = /^https?:\/\/([^/?#]+)/i.exec(url || '');
  return m ? m[1].replace(/^www\./, '') : '';
}

/** Titre affiché : celui saisi, sinon déduit de l'URL. */
function linkLabel(link) {
  if (link.title) return link.title;
  const kind = linkKind(link.url);
  if (kind !== 'web' && kind !== 'office' && kind !== 'pdf' && LINK_KINDS[kind].label) return LINK_KINDS[kind].label;
  const path = String(link.url || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
  const last = path.length > 2 ? decodeURIComponent(path[path.length - 1]) : '';
  return last || linkHost(link.url) || link.url;
}

function actionLinks(action) {
  if (Array.isArray(action.links)) return action.links;
  return String(action.file || '').split(/\r?\n/).map(v => v.trim()).filter(Boolean)
    .map(v => (safeUrl(v) ? { title: '', url: v } : { title: v, url: '' }));
}

/** Carte : les 3 premiers liens en mini-vignettes, puis « +N ». */
function cardLinksHtml(action) {
  const links = actionLinks(action);
  if (!links.length) return '';
  const minis = links.slice(0, 3).map(l => {
    const k = LINK_KINDS[linkKind(l.url)];
    const tip = escapeHtml(linkLabel(l) + (l.url ? '' : ' — ' + t('links.noUrl')));
    const url = safeUrl(l.url);
    return url
      ? `<a class="mini-link" style="background:${k.bg}" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${tip}" onclick="event.stopPropagation()" draggable="false">${k.icon}</a>`
      : `<span class="mini-link" style="background:${k.bg}" title="${tip}">${k.icon}</span>`;
  }).join('');
  const more = links.length > 3 ? `<span class="mini-more" title="${escapeHtml(t('links.more', { n: links.length - 3 }))}">+${links.length - 3}</span>` : '';
  return `<div class="card-links">${minis}${more}</div>`;
}

// Fiche : liste de travail, enregistrée avec le reste du formulaire.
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
  document.getElementById('linksCount').textContent = formLinks.length ? `(${formLinks.length})` : '';
  const readonly = typeof CAN_EDIT !== 'undefined' && !CAN_EDIT;
  grid.innerHTML = formLinks.map((l, i) => {
    const k = LINK_KINDS[linkKind(l.url)];
    const url = safeUrl(l.url);
    const caption = renamingLink === i
      ? `<input type="text" class="link-rename" id="linkRename${i}" value="${escapeHtml(l.title || linkLabel(l))}">`
      : `<b title="${escapeHtml(linkLabel(l))}">${escapeHtml(linkLabel(l))}</b>`;
    const tag = k.label ? `<span class="link-tag" style="background:${k.tag}">${k.label}</span>` : '';
    const acts = readonly ? '' : `<span class="link-acts">
        <button type="button" title="${escapeHtml(t('links.rename'))}" onclick="startRenameLink(${i}, event)">✎</button>
        <button type="button" title="${escapeHtml(t('links.remove'))}" onclick="removeLink(${i}, event)">✕</button>
      </span>`;
    const thumb = `<span class="link-thumb" style="background:${k.bg}">${k.icon}${tag}</span>`;
    const body = `${thumb}<span class="link-cap">${caption}<span>${escapeHtml(url ? linkHost(url) : t('links.noUrl'))}</span></span>`;
    return url && renamingLink !== i
      ? `<div class="link-tile">${acts}<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${body}</a></div>`
      : `<div class="link-tile">${acts}${body}</div>`;
  }).join('') + (readonly ? '' : `<button type="button" class="link-add-tile" onclick="showLinkAddForm()"><span>＋</span>${escapeHtml(t('links.add'))}</button>`);
  if (renamingLink >= 0) {
    const input = document.getElementById('linkRename' + renamingLink);
    input.focus();
    input.select();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); renamingLink = -1; renderLinkTiles(); }
    });
    input.addEventListener('blur', () => {
      if (renamingLink < 0) return;
      formLinks[renamingLink].title = input.value.trim();
      renamingLink = -1;
      renderLinkTiles();
    });
  }
}

function startRenameLink(i, e) {
  e.stopPropagation();
  renamingLink = i;
  renderLinkTiles();
}

function removeLink(i, e) {
  e.stopPropagation();
  formLinks.splice(i, 1);
  renamingLink = -1;
  renderLinkTiles();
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
  if (!safeUrl(url)) {
    showToast(t('links.invalid'), true);
    return;
  }
  formLinks.push({ title, url });
  hideLinkAddForm();
  renderLinkTiles();
}

function onLinkAddKey(e) {
  if (e.key === 'Enter') { e.preventDefault(); addLinkFromForm(); }
  if (e.key === 'Escape') { e.preventDefault(); hideLinkAddForm(); }
}

/** Provenance de la carte (« Google Tasks »), cliquable vers l'élément d'origine quand le lien est connu. */
function sourceLink(action) {
  const url = safeUrl(action.sourceUrl);
  const text = sourceText(action);
  const label = text ? `🔗 ${escapeHtml(text)}` : '🔗';
  const title = [action.tasksAccount ? t('source.account', { email: action.tasksAccount }) : '', url ? t('source.open') : ''].filter(Boolean).join(' · ');
  if (url) return `<a class="source-link" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="${escapeHtml(title)}" onclick="event.stopPropagation()">${label}</a>`;
  return text ? `<span class="badge-item source-link" title="${escapeHtml(title)}">${escapeHtml(text)}</span>` : '';
}

/** « Tasks de Paul » quand le compte Google de la tâche liée est connu, sinon la provenance brute. */
function sourceText(action) {
  if (!action.tasksAccount) return action.source || '';
  const first = String(action.tasksAccount).split('@')[0].split(/[._-]+/)[0] || action.tasksAccount;
  return t('source.tasksOf', { name: first.charAt(0).toUpperCase() + first.slice(1) });
}

function showActionSource(action) {
  const link = document.getElementById('actionSourceLink');
  const url = safeUrl(action && action.sourceUrl);
  link.style.display = url ? '' : 'none';
  link.href = url || '#';
  link.textContent = t('source.link') + (action && action.tasksAccount ? ' · ' + sourceText(action) : '');
  link.title = action && action.tasksAccount ? t('source.account', { email: action.tasksAccount }) : '';
}

function openModalForCreate() {
  fillProjectSelect('inputProject', '');
  fillLabelPicker([]);
  document.getElementById('editActionId').value = '';
  showActionSource(null);
  setPicker('inputOwner', []);
  document.getElementById('inputDescription').value = '';
  fillChoiceSelect('inputFrequency', 'frequency', '');
  setPicker('inputType', []);
  setDueDate('');
  setSelectValue('inputPriority', '', 'P2');
  setSelectValue('inputStatus', '', 'Not started');
  document.getElementById('inputComments').value = '';
  setFormLinks([]);
  preparePlanningField('', '');
  document.getElementById('modalTitle').textContent = t('modal.newActionTitle');
  document.getElementById('btnSubmitForm').textContent = t('action.createAction');
  document.getElementById('btnDeleteAction').style.display = 'none';
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  fillProjectSelect('inputProject', action.project || '');
  fillLabelPicker(action.labels || []);
  document.getElementById('editActionId').value = action.id;
  showActionSource(action);
  setPicker('inputOwner', actionOwners(action).map(p => p.name));
  document.getElementById('inputDescription').value = action.description || '';
  fillChoiceSelect('inputFrequency', 'frequency', action.frequency);
  setPicker('inputType', splitTypes(action.type));
  setDueDate(action.dueDate);
  setSelectValue('inputPriority', action.priority, 'P2');
  setSelectValue('inputStatus', action.status, 'Not started');
  document.getElementById('inputComments').value = action.comments || '';
  setFormLinks(actionLinks(action));
  preparePlanningField(action.planningTaskRef || '', action.planningTask || '');

  document.getElementById('modalTitle').textContent = t('modal.editActionTitle', { id: action.id });
  document.getElementById('btnSubmitForm').textContent = t('action.updateAction');
  document.getElementById('btnDeleteAction').style.display = '';
  document.getElementById('actionModal').classList.add('active');
}

function closeModal() {
  document.getElementById('actionModal').classList.remove('active');
}

function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.background = isError ? '#dc2626' : '#1f2937';
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Réglages : formulaire construit dynamiquement à partir de api_getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) plutôt que codé en dur ici.
// Chaque champ porte déjà ses deux libellés (label/labelEn, description/descriptionEn),
// choisis selon currentLang au rendu — la valeur déjà saisie par l'utilisateur, elle,
// n'est jamais traduite.
function openSettingsModal() {
  var container = document.getElementById('settingsFields');
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');
  container.innerHTML = '';
  document.getElementById('setupReport').innerHTML = '';
  document.getElementById('gtasksReport').innerHTML = '';
  document.getElementById('settingsModal').classList.add('active');

  google.script.run
    .withSuccessHandler(function (enabled) { document.getElementById('gtasksAuto').checked = !!enabled; })
    .withFailureHandler(function () {})
    .api_getTasksAutoSync();

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            var label = (currentLang === 'en' && f.labelEn) ? f.labelEn : f.label;
            var description = (currentLang === 'en' && f.descriptionEn) ? f.descriptionEn : f.description;
            return '<div class="form-group">' +
              '<label>' + escapeHtml(label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="settings-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<small style="color:var(--text-muted);">' + escapeHtml(description) + '</small>' +
              '</div>';
          }).join('');
          status.textContent = '';
        })
        .withFailureHandler(function (err) {
          status.textContent = t('common.error') + err.message;
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_getConfigFields();
}

function closeSettingsModal() {
  document.getElementById('settingsModal').classList.remove('active');
}

/**
 * Crée MyAssistant_Data (une fois, jamais destructif — voir
 * packages/backlog/src/install/index.ts) et enregistre directement son ID :
 * pas besoin de cliquer "Enregistrer" après.
 */
function handleInstall() {
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      // openSettingsModal() efface settingsStatus à la fin de son chargement :
      // le compte rendu d'installation passe donc en tête du rapport de vérification.
      openSettingsModal();
      handleCheckSetup(r.alreadyConfigured ? t('install.alreadyDone') : t('install.done'));
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_installBacklog();
}

/** Affiche, onglet par onglet, ce qui est présent, manquant ou incomplet dans MyAssistant_Data. */
function handleCheckSetup(prefix) {
  var report = document.getElementById('setupReport');
  var head = typeof prefix === 'string' && prefix ? '<div>' + escapeHtml(prefix) + '</div>' : '';
  report.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      if (!r.dataSpreadsheetId) {
        report.innerHTML = head + '<div class="ko">' + escapeHtml(t('check.noData')) + '</div>';
        return;
      }
      var problems = r.sheets.filter(function (s) { return s.status !== 'ok'; });
      var items = r.sheets.map(function (s) {
        var text = s.status === 'ok'
          ? t('check.ok', { sheet: s.sheet, rows: s.rows })
          : s.status === 'missing'
            ? t('check.missing', { sheet: s.sheet })
            : t('check.columns', { sheet: s.sheet, list: s.missingColumns.join(', ') });
        return '<li class="' + (s.status === 'ok' ? 'ok' : 'ko') + '">' + escapeHtml(text) + '</li>';
      }).join('');
      var summary = problems.length ? '' : '<div class="ok">' + escapeHtml(t('check.allOk')) + '</div>';
      report.innerHTML = head + summary + '<ul>' + items + '</ul>';
    })
    .withFailureHandler(function (err) {
      report.textContent = t('common.error') + err.message;
    })
    .api_checkSetup();
}

/** Synchro Google Tasks ↔ actions (voir packages/backlog/src/gtasks/). */
function handleSyncGoogleTasks() {
  var report = document.getElementById('gtasksReport');
  report.textContent = t('common.loading');
  google.script.run
    .withSuccessHandler(function (r) {
      report.innerHTML = '<div class="ok">' + escapeHtml(t('gtasks.done', r) + (r.linked || r.duplicatesRemoved ? t('gtasks.linked', r) : '') + (r.nextOccurrences ? t('gtasks.next', r) : '')) + '</div>';
      fetchServerData();
    })
    .withFailureHandler(function (err) {
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_syncGoogleTasks();
}

function handleResolveOwnerEmails() {
  var report = document.getElementById('ownersReport');
  report.textContent = t('common.loading');
  google.script.run
    .withSuccessHandler(function (r) {
      var text = t('owners.done', r) + (r.unresolved.length ? t('owners.unresolved', { list: r.unresolved.join(', ') }) : '');
      report.innerHTML = '<div class="ok">' + escapeHtml(text) + '</div>';
      fetchServerData();
    })
    .withFailureHandler(function (err) {
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_resolveOwnerEmails();
}

function handleToggleTasksAutoSync() {
  var box = document.getElementById('gtasksAuto');
  var report = document.getElementById('gtasksReport');
  report.textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(function (enabled) {
      box.checked = !!enabled;
      report.textContent = t(enabled ? 'gtasks.autoOn' : 'gtasks.autoOff');
    })
    .withFailureHandler(function (err) {
      box.checked = !box.checked;
      report.innerHTML = '<div class="ko">' + escapeHtml(t('common.error') + err.message) + '</div>';
    })
    .api_setTasksAutoSync(box.checked);
}

function handleSaveSettings() {
  var values = {};
  document.querySelectorAll('.settings-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.saving');

  google.script.run
    .withSuccessHandler(function () {
      status.textContent = t('toast.settingsSaved');
      showToast(t('toast.settingsSaved'));
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_setConfigValues(values);
}

// ======================================================================
// Décisions (ARCHITECTURE.md §7, DECISIONS.md D-014)
//
// Même parti pris que les actions : on charge une fois, on filtre côté
// client. `api_searchDecisions` existe côté serveur mais n'est pas appelé
// à chaque frappe — une table curatée de quelques centaines de lignes tient
// en mémoire, et un aller-retour par caractère serait un gâchis de quota.
// ======================================================================

const DECISION_STATUSES = ['candidate', 'confirmed', 'superseded', 'revoked'];
const DECISION_STATUS_LABEL_KEYS = {
  candidate: 'status.candidate',
  confirmed: 'status.confirmed',
  superseded: 'status.superseded',
  revoked: 'status.revoked'
};

let currentMode = 'actions';
let rawDecisionsData = [];
let filteredDecisionsData = [];
let decisionRefData = { projects: [] };

let selectedDecProjects = [];
let selectedDecStatuses = [];

function decisionStatusLabel(value) {
  return DECISION_STATUS_LABEL_KEYS[value] ? t(DECISION_STATUS_LABEL_KEYS[value]) : value;
}

function switchMode(mode) {
  currentMode = mode;
  document.getElementById('btnModeActions').classList.toggle('active', mode === 'actions');
  document.getElementById('btnModeDecisions').classList.toggle('active', mode === 'decisions');
  document.getElementById('actionsFilters').style.display = mode === 'actions' ? '' : 'none';
  document.getElementById('decisionsFilters').style.display = mode === 'decisions' ? '' : 'none';
  document.getElementById('decisionsView').style.display = mode === 'decisions' ? 'block' : 'none';

  // Les deux vues d'actions sont pilotées par switchView : en mode
  // décisions, on les masque toutes les deux sans toucher à currentView,
  // pour retrouver la vue choisie en revenant.
  document.getElementById('kanbanView').style.display = mode === 'actions' && currentView === 'kanban' ? 'grid' : 'none';
  document.getElementById('tableView').style.display = mode === 'actions' && currentView === 'table' ? 'block' : 'none';

  if (mode === 'decisions' && !rawDecisionsData.length) fetchDecisionsData();
}

function fetchDecisionsData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      rawDecisionsData = data;
      populateDecisionDropdowns();
      applyDecisionFilters();
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => showToast(t('toast.loadError') + err.message, true))
    .api_getDecisionsData();

  google.script.run
    .withSuccessHandler(data => { onLabelsLoaded(data); populateDecisionDropdowns(); })
    .withFailureHandler(() => {})
    .api_getDecisionRefData();
}

function populateDecisionDropdowns() {
  // Les projets viennent des labels Gmail, pas des décisions existantes : on
  // doit pouvoir filtrer sur un projet qu'aucune décision ne porte encore.
  fillCheckboxMenu('decProjectMenu', decisionRefData.projects.map(p => p.code), onDecProjectChange);
  fillCheckboxMenu('decStatusMenu', DECISION_STATUSES, onDecStatusChange, decisionStatusLabel);
}

function fillCheckboxMenu(menuId, values, onChange, labelFn) {
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const previously = Array.prototype.slice
    .call(menu.querySelectorAll('input:checked'))
    .map(cb => cb.value);
  menu.innerHTML = '';
  values.forEach(value => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(value)}" ${previously.indexOf(value) !== -1 ? 'checked' : ''}> ${escapeHtml(labelFn ? labelFn(value) : value)}`;
    item.querySelector('input').addEventListener('change', onChange);
    menu.appendChild(item);
  });
  onChange();
}

function onDecProjectChange() {
  const boxes = document.querySelectorAll('#decProjectMenu input:checked');
  selectedDecProjects = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decProjectBtnLabel', selectedDecProjects, boxes, t('filter.all'));
  applyDecisionFilters();
}

function onDecStatusChange() {
  const boxes = document.querySelectorAll('#decStatusMenu input:checked');
  selectedDecStatuses = Array.prototype.slice.call(boxes).map(cb => cb.value);
  updateLabel('decStatusBtnLabel', selectedDecStatuses, boxes, t('filter.all'), decisionStatusLabel);
  applyDecisionFilters();
}

/**
 * Miroir de `normalize()` dans service/decisions.ts. Le filtrage se faisant
 * ici et pas sur le serveur, sans cette table la recherche de l'écran serait
 * sensible aux accents alors que celle de l'API ne l'est pas — « geometrique »
 * ne trouverait pas « géométrique ».
 */
const ACCENTED = 'àâäçéèêëîïôöùûüÿ';
const UNACCENTED = 'aaaceeeeiioouuuy';

function foldAccents(value) {
  const lower = String(value || '').toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const index = ACCENTED.indexOf(lower.charAt(i));
    out += index === -1 ? lower.charAt(i) : UNACCENTED.charAt(index);
  }
  return out;
}

function applyDecisionFilters() {
  setFilterCount('decisionsFilterCount', selectedDecProjects.length + selectedDecStatuses.length);
  const search = foldAccents(document.getElementById('decFilterSearch').value);

  filteredDecisionsData = rawDecisionsData.filter(d => {
    const matchProject = selectedDecProjects.length === 0 ||
      selectedDecProjects.indexOf(d.projetPrincipal) !== -1;
    const matchStatus = selectedDecStatuses.length === 0 || selectedDecStatuses.indexOf(d.statut) !== -1;
    const matchSearch = !search ||
      [d.id, d.objet, d.decision, d.motif, d.alternativesEcartees]
        .some(field => field && foldAccents(field).indexOf(search) !== -1);

    return matchProject && matchStatus && matchSearch;
  });

  renderDecisions();
}

function renderDecisions() {
  const tbody = document.getElementById('decisionsTableBody');
  tbody.innerHTML = '';

  filteredDecisionsData.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(d.id)}</strong></td>
      <td>${escapeHtml(d.objet)}</td>
      <td>${escapeHtml(d.decision)}</td>
      <td>${escapeHtml(d.projetPrincipal || '-')}</td>
      <td>${escapeHtml(d.dateEffet || '-')}</td>
      <td><span class="badge dec-${escapeHtml(d.statut)}">${escapeHtml(decisionStatusLabel(d.statut))}</span></td>
      <td><button class="btn-edit-row" style="cursor:pointer; border:none; background:none;">🔍</button></td>
    `;
    tr.querySelector('.btn-edit-row').addEventListener('click', () => openDecisionModalForEdit(d.id));
    tbody.appendChild(tr);
  });
}

// ----------------------------------------------------------------------
// Modal décision. Les gardes serveur (immuabilité, transitions) restent
// la seule autorité — l'UI se contente
// de ne pas proposer ce qui sera refusé, et d'afficher le motif quand ça
// l'est quand même.
// ----------------------------------------------------------------------

const DECISION_FIELD_IDS = [
  'inputObjet', 'inputDecision', 'inputMotif', 'inputAlternatives',
  'inputProjetPrincipal', 'inputDecideurs', 'inputDateDecision',
  'inputDateEffet', 'inputDateRevue', 'inputConfidentiality'
];

function setDecisionFormReadonly(readonly) {
  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = readonly;
  });
  setPickerDisabled('inputProjetPrincipal', readonly);
  document.getElementById('decisionFrozenBanner').style.display = readonly ? 'block' : 'none';
  document.getElementById('btnSaveDecision').style.display = readonly ? 'none' : '';
}

function openDecisionModalForCreate(source) {
  document.getElementById('decisionModalTitle').textContent = t('decision.newTitle');
  document.getElementById('editDecisionId').value = '';
  document.getElementById('supersedesId').value = '';
  document.getElementById('decisionStatus').textContent = '';

  DECISION_FIELD_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = id === 'inputConfidentiality' ? 'restricted' : '';
  });
  fillProjectSelect('inputProjetPrincipal', '');

  // Pré-remplissage depuis la décision remplacée (handleSupersedeDecision).
  if (source) {
    document.getElementById('inputObjet').value = source.subject || '';
    fillProjectSelect('inputProjetPrincipal', source.projectCode || '');
  }

  setDecisionFormReadonly(false);
  ['btnConfirmDecision', 'btnRevokeDecision', 'btnSupersedeDecision'].forEach(id => {
    document.getElementById(id).style.display = 'none';
  });
  document.getElementById('decisionModal').classList.add('active');
}

function openDecisionModalForEdit(id) {
  const d = rawDecisionsData.find(x => x.id === id);
  if (!d) return;

  document.getElementById('decisionModalTitle').textContent = t('decision.editTitle', { id: d.id });
  document.getElementById('editDecisionId').value = d.id;
  document.getElementById('decisionStatus').textContent = d.supersedes ? t('decision.replaces', { id: d.supersedes }) : '';

  document.getElementById('inputObjet').value = d.objet || '';
  document.getElementById('inputDecision').value = d.decision || '';
  document.getElementById('inputMotif').value = d.motif || '';
  document.getElementById('inputAlternatives').value = d.alternativesEcartees || '';
  fillProjectSelect('inputProjetPrincipal', d.projetPrincipal || '');
  document.getElementById('inputDecideurs').value = (d.decideurs || []).join(', ');
  document.getElementById('inputDateDecision').value = d.dateDecision || '';
  document.getElementById('inputDateEffet').value = d.dateEffet || '';
  document.getElementById('inputDateRevue').value = d.dateRevue || '';
  document.getElementById('inputConfidentiality').value = d.confidentiality || 'restricted';


  const frozen = d.statut !== 'candidate';
  setDecisionFormReadonly(frozen);
  document.getElementById('btnConfirmDecision').style.display = d.statut === 'candidate' ? '' : 'none';
  document.getElementById('btnRevokeDecision').style.display = d.statut === 'candidate' || d.statut === 'confirmed' ? '' : 'none';
  document.getElementById('btnSupersedeDecision').style.display = d.statut === 'confirmed' ? '' : 'none';

  document.getElementById('decisionModal').classList.add('active');
}

function closeDecisionModal() {
  // `.active`, pas `style.display` : l'overlay est déjà `display:flex` en
  // permanence et ne se révèle que par opacity/pointer-events (styles.css).
  // Le piloter par display le laisse transparent et incliquable.
  document.getElementById('decisionModal').classList.remove('active');
}

function decisionInputFromForm() {
  return {
    objet: document.getElementById('inputObjet').value.trim(),
    decision: document.getElementById('inputDecision').value.trim(),
    motif: document.getElementById('inputMotif').value.trim(),
    alternativesEcartees: document.getElementById('inputAlternatives').value.trim(),
    projetPrincipal: document.getElementById('inputProjetPrincipal').value.trim(),
    decideurs: document.getElementById('inputDecideurs').value.split(',').map(v => v.trim()).filter(Boolean),
    dateDecision: document.getElementById('inputDateDecision').value.trim(),
    dateEffet: document.getElementById('inputDateEffet').value.trim(),
    dateRevue: document.getElementById('inputDateRevue').value.trim(),
    confidentiality: document.getElementById('inputConfidentiality').value
  };
}

function decisionFailure(err) {
  document.getElementById('decisionStatus').textContent = t('common.error') + err.message;
  showToast(err.message, true);
}

function handleDecisionSubmit() {
  const id = document.getElementById('editDecisionId').value;
  const input = decisionInputFromForm();

  if (!input.objet || !input.decision) {
    showToast(t('common.error') + t('form.objet') + ' / ' + t('form.decision'), true);
    return;
  }
  document.getElementById('decisionStatus').textContent = t('common.saving');

  if (!id) {
    // Remplacement : `supersedeDecision` crée le candidat ET pose l'arête
    // `supersedes`. Passer par `createDecisionCandidate` produirait une
    // décision orpheline, sans lien vers celle qu'elle corrige.
    const supersedes = document.getElementById('supersedesId').value;
    const runner = google.script.run
      .withSuccessHandler(created => afterDecisionWrite(t('decision.saved', { id: created.id })))
      .withFailureHandler(decisionFailure);

    if (supersedes) runner.api_supersedeDecision(supersedes, input);
    else runner.api_createDecisionCandidate(input);
    return;
  }

  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.saved', { id })))
    .withFailureHandler(decisionFailure)
    .api_updateDecision(id, input);
}

function handleConfirmDecision() {
  const id = document.getElementById('editDecisionId').value;
  if (!id) return;
  document.getElementById('decisionStatus').textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.confirmed', { id })))
    .withFailureHandler(decisionFailure)
    .api_confirmDecision(id);
}

function handleRevokeDecision() {
  const id = document.getElementById('editDecisionId').value;
  if (!id) return;
  document.getElementById('decisionStatus').textContent = t('common.saving');
  google.script.run
    .withSuccessHandler(() => afterDecisionWrite(t('decision.revoked', { id })))
    .withFailureHandler(decisionFailure)
    .api_revokeDecision(id);
}

/**
 * Remplacer = ouvrir un formulaire vierge pré-rempli depuis l'ancienne, que
 * l'utilisateur corrige. L'ancienne ne bascule en `superseded` qu'à la
 * confirmation de la nouvelle : tant que la remplaçante est candidate,
 * c'est l'ancienne qui fait foi.
 */
function handleSupersedeDecision() {
  const id = document.getElementById('editDecisionId').value;
  const previous = rawDecisionsData.find(x => x.id === id);
  if (!previous) return;

  closeDecisionModal();
  openDecisionModalForCreate({
    subject: previous.objet,
    projectCode: previous.projetPrincipal
  });
  document.getElementById('inputDecision').value = previous.decision || '';
  document.getElementById('inputMotif').value = previous.motif || '';
  document.getElementById('supersedesId').value = id;
  document.getElementById('decisionStatus').textContent = t('decision.supersedePrompt', { id });
}

function afterDecisionWrite(message) {
  document.getElementById('supersedesId').value = '';
  closeDecisionModal();
  showToast(message);
  rawDecisionsData = [];
  fetchDecisionsData();
}
