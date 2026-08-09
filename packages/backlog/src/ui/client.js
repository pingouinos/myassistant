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
    'filter.search': 'Recherche',
    'filter.searchPlaceholder': 'Mot-clé / Porteur...',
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
    'settings.title': 'Réglages',
    'settings.discover': 'Découvrir la config partagée',
    'settings.discoverNone': 'Aucune config partagée trouvée — installe d\'abord rag depuis ses réglages.',
    'settings.discoverApplied': 'Config partagée appliquée aux champs ci-dessous — vérifie puis enregistre.',
    'install.title': 'Installation',
    'install.desc': 'Crée le classeur MyAssistant_Backlog s\'il n\'existe pas encore (installe rag en premier pour qu\'il soit rangé dans le bon dossier).',
    'install.run': 'Créer mon classeur',
    'install.done': 'Classeur créé et enregistré.',
    'install.alreadyDone': 'Classeur déjà configuré — rien à faire.',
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
    'form.owner': 'Porteur',
    'form.description': 'Description',
    'form.frequency': 'Fréquence',
    'form.nature': 'Nature',
    'form.dueDate': 'Date Échéance',
    'form.priority': 'Priorité',
    'form.status': 'Statut',
    'form.notes': 'Notes / Commentaires',
    'placeholder.project': 'ex: FST Transfo Step 2',
    'placeholder.owner': 'Nom / Initiales',
    'placeholder.description': "Description détaillée de l'action...",
    'placeholder.frequency': 'ex: Récurrente, Hebdo, Ponctuelle',
    'placeholder.nature': 'ex: Technique, Risque, Gouvernance',
    'placeholder.dueDate': 'ex: 2026-08-15 ou 15/08/2026',
    'placeholder.notes': 'Notes additionnelles ou détails techniques...',
    'priority.high': 'Haute',
    'priority.medium': 'Moyenne',
    'priority.low': 'Basse',
    'status.notStarted': 'Non commencé',
    'status.inProgress': 'En cours',
    'status.waiting': 'En attente',
    'status.blocked': 'Bloqué',
    'status.done': 'Terminé',
    'tooltip.editAction': "Éditer l'action",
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
    'validation.required': 'Projet, porteur et description sont obligatoires.',
    'common.loading': 'Chargement...',
    'common.saving': 'Enregistrement...',
    'common.error': 'Erreur : '
  },
  en: {
    'filter.projects': 'Projects',
    'filter.statuses': 'Statuses',
    'filter.frequency': 'Frequency',
    'filter.nature': 'Type',
    'filter.search': 'Search',
    'filter.searchPlaceholder': 'Keyword / Owner...',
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
    'settings.title': 'Settings',
    'settings.discover': 'Discover shared config',
    'settings.discoverNone': 'No shared config found — install rag from its own settings first.',
    'settings.discoverApplied': 'Shared config applied to the fields below — check, then save.',
    'install.title': 'Installation',
    'install.desc': 'Creates the MyAssistant_Backlog workbook if it doesn\'t exist yet (install rag first so it lands in the right folder).',
    'install.run': 'Create my workbook',
    'install.done': 'Workbook created and saved.',
    'install.alreadyDone': 'Workbook already configured — nothing to do.',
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
    'form.owner': 'Owner',
    'form.description': 'Description',
    'form.frequency': 'Frequency',
    'form.nature': 'Type',
    'form.dueDate': 'Due date',
    'form.priority': 'Priority',
    'form.status': 'Status',
    'form.notes': 'Notes / Comments',
    'placeholder.project': 'e.g. FST Transfo Step 2',
    'placeholder.owner': 'Name / Initials',
    'placeholder.description': 'Detailed description of the action...',
    'placeholder.frequency': 'e.g. Recurring, Weekly, One-off',
    'placeholder.nature': 'e.g. Technical, Risk, Governance',
    'placeholder.dueDate': 'e.g. 2026-08-15',
    'placeholder.notes': 'Additional notes or technical details...',
    'priority.high': 'High',
    'priority.medium': 'Medium',
    'priority.low': 'Low',
    'status.notStarted': 'Not started',
    'status.inProgress': 'In progress',
    'status.waiting': 'Waiting',
    'status.blocked': 'Blocked',
    'status.done': 'Done',
    'tooltip.editAction': 'Edit action',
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
    'validation.required': 'Project, owner and description are required.',
    'common.loading': 'Loading...',
    'common.saving': 'Saving...',
    'common.error': 'Error: '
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
  'High': 'priority.high',
  'Medium': 'priority.medium',
  'Low': 'priority.low'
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
  populateDynamicDropdowns();
  render();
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

window.addEventListener('DOMContentLoaded', () => {
  applyTranslations();
  wireLangSwitch();
  initStatusDropdown();
  fetchServerData();

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-group')) {
      document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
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
  const types = [...new Set(rawActionsData.map(a => a.type).filter(Boolean))].sort();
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
  if (selectedArray.length === 0) label.textContent = defaultText;
  else if (selectedArray.length === 1) label.textContent = labelFn ? labelFn(checkboxes[0].value) : checkboxes[0].value;
  else label.textContent = t('filter.selected', { n: selectedArray.length });
}

function fetchServerData() {
  showToast(t('toast.loadingData'));
  google.script.run
    .withSuccessHandler(data => {
      rawActionsData = data;
      populateDynamicDropdowns();
      applyFilters();
      showToast(t('toast.dataUpToDate'));
    })
    .withFailureHandler(err => showToast(t('toast.loadError') + err.message, true))
    .api_getActionsData();
}

function applyFilters() {
  const searchFilter = document.getElementById('filterSearch').value.toLowerCase();

  filteredActionsData = rawActionsData.filter(item => {
    const matchProject = selectedProjects.length === 0 ||
      (item.project && selectedProjects.includes(item.project.toLowerCase()));
    const matchStatus = selectedStatuses.length === 0 ||
      (item.status && selectedStatuses.includes(item.status.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchType = selectedTypes.length === 0 ||
      (item.type && selectedTypes.includes(item.type.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.owner && item.owner.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.comments && item.comments.toLowerCase().includes(searchFilter));

    return matchProject && matchStatus && matchFrequency && matchType && matchSearch;
  });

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

      card.innerHTML = `
        <button class="btn-edit-card" title="${escapeHtml(t('tooltip.editAction'))}">🖊️</button>
        <div class="card-header">
          <span style="font-weight: 700; color: #2563eb; text-transform: uppercase; font-size: 0.72rem;">${escapeHtml(action.project)}</span>
          <span style="font-size:0.68rem; background:#f3f4f6; padding:2px 5px; border-radius:3px; color:#4b5563;">${escapeHtml(action.id)}</span>
        </div>
        <div class="card-title">
          ${escapeHtml(action.description)}
          ${action.comments ? `<span class="tooltip-icon" title="${escapeHtml(t('tooltip.hasNotes'))}">📝</span>` : ''}
        </div>
        <div class="card-tags">
          ${action.frequency ? `<span class="tag tag-freq">🔄 ${escapeHtml(action.frequency)}</span>` : ''}
          ${action.type ? `<span class="tag tag-nature">🏷️ ${escapeHtml(action.type)}</span>` : ''}
        </div>
        <div class="card-meta">
          <span>👤 ${escapeHtml(action.owner)}</span>
          <span>📅 ${action.dueDate || t('na')}</span>
        </div>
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
      <td>${escapeHtml(action.project)}</td>
      <td>
        ${escapeHtml(action.description)}
        ${action.comments ? `<span class="tooltip-icon" data-tooltip="${escapeHtml(action.comments)}">📝</span>` : ''}
      </td>
      <td>${escapeHtml(action.owner)}</td>
      <td><span class="tag tag-freq">${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">${escapeHtml(action.type || '-')}</span></td>
      <td>${action.dueDate}</td>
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
    .withFailureHandler(err => {
      targetAction.status = oldStatus;
      applyFilters();
      showToast(t('toast.syncError'), true);
    })
    .api_updateActionStatus(id, newStatus);
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  const formData = {
    id: editId,
    project: document.getElementById('inputProject').value,
    description: document.getElementById('inputDescription').value,
    owner: document.getElementById('inputOwner').value,
    frequency: document.getElementById('inputFrequency').value,
    type: document.getElementById('inputType').value,
    dueDate: document.getElementById('inputDueDate').value,
    priority: document.getElementById('inputPriority').value,
    status: document.getElementById('inputStatus').value,
    comments: document.getElementById('inputComments').value
  };

  if (!formData.project || !formData.owner || !formData.description) {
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

function openModalForCreate() {
  document.getElementById('editActionId').value = '';
  document.getElementById('inputProject').value = '';
  document.getElementById('inputOwner').value = '';
  document.getElementById('inputDescription').value = '';
  document.getElementById('inputFrequency').value = '';
  document.getElementById('inputType').value = '';
  document.getElementById('inputDueDate').value = '';
  document.getElementById('inputPriority').value = 'Medium';
  document.getElementById('inputStatus').value = 'Not started';
  document.getElementById('inputComments').value = '';
  document.getElementById('modalTitle').textContent = t('modal.newActionTitle');
  document.getElementById('btnSubmitForm').textContent = t('action.createAction');
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  document.getElementById('editActionId').value = action.id;
  document.getElementById('inputProject').value = action.project || '';
  document.getElementById('inputOwner').value = action.owner || '';
  document.getElementById('inputDescription').value = action.description || '';
  document.getElementById('inputFrequency').value = action.frequency || '';
  document.getElementById('inputType').value = action.type || '';
  document.getElementById('inputDueDate').value = action.dueDate || '';
  document.getElementById('inputPriority').value = action.priority || 'Medium';
  document.getElementById('inputStatus').value = action.status || 'Not started';
  document.getElementById('inputComments').value = action.comments || '';

  document.getElementById('modalTitle').textContent = t('modal.editActionTitle', { id: action.id });
  document.getElementById('btnSubmitForm').textContent = t('action.updateAction');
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
  document.getElementById('settingsModal').classList.add('active');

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
 * Crée MyAssistant_Backlog (une fois, jamais destructif — voir
 * packages/backlog/src/install/index.ts) et enregistre directement son ID :
 * contrairement à "Découvrir la config partagée" ci-dessous, ce geste est
 * déjà persisté côté serveur, pas besoin de cliquer "Enregistrer" après.
 */
function handleInstall() {
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (r) {
      status.textContent = r.alreadyConfigured ? t('install.alreadyDone') : t('install.done');
      openSettingsModal();
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_installBacklog();
}

/**
 * Retrouve les IDs de classeurs publiés par l'installation de rag (voir
 * DriveIndex.discoverSharedConfig, ARCHITECTURE.md §3.8) et les applique
 * aux champs du formulaire déjà ouvert — ne fait qu'y écrire les valeurs,
 * l'enregistrement reste un geste explicite (bouton "Enregistrer").
 */
function handleDiscoverSharedConfig() {
  var status = document.getElementById('settingsStatus');
  status.textContent = t('common.loading');

  google.script.run
    .withSuccessHandler(function (shared) {
      if (!shared) {
        status.textContent = t('settings.discoverNone');
        return;
      }
      var mapping = { referentielSpreadsheetId: 'REFERENTIEL_SPREADSHEET_ID', indexSpreadsheetId: 'INDEX_SPREADSHEET_ID' };
      Object.keys(mapping).forEach(function (sharedKey) {
        if (!shared[sharedKey]) return;
        var input = document.querySelector('.settings-field[data-key="' + mapping[sharedKey] + '"]');
        if (input) input.value = shared[sharedKey];
      });
      status.textContent = t('settings.discoverApplied');
    })
    .withFailureHandler(function (err) {
      status.textContent = t('common.error') + err.message;
    })
    .api_discoverSharedConfig();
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
