// Porté depuis l'ancien packages/backlog/index.html — logique inchangée,
// seuls les noms de fonctions serveur ont changé (api_* — voir main.ts et
// build.mjs, §3.4) et le formulaire n'est plus une balise <form> (§4.9,
// voir handleFormSubmit ci-dessous, appelé par un clic plutôt qu'un submit).

const STATUTS = ['Non commencé', 'En cours', 'En attente', 'Bloqué', 'Terminé'];
let rawActionsData = [];
let filteredActionsData = [];
let currentView = 'kanban';
let draggedActionId = null;

let selectedProjects = [];
let selectedStatuts = [];
let selectedFrequencies = [];
let selectedNatures = [];

window.addEventListener('DOMContentLoaded', () => {
  initStatutDropdown();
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

function initStatutDropdown() {
  const container = document.getElementById('statutMenu');
  container.innerHTML = '';
  STATUTS.forEach(s => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${s}"> <span>${s}</span>`;
    item.querySelector('input').addEventListener('change', onStatutCheckChange);
    container.appendChild(item);
  });
}

function populateDynamicDropdowns() {
  const projContainer = document.getElementById('projetMenu');
  projContainer.innerHTML = '';
  const projets = [...new Set(rawActionsData.map(a => a.projet).filter(Boolean))].sort();
  projets.forEach(p => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(p)}"> <span>${escapeHtml(p)}</span>`;
    item.querySelector('input').addEventListener('change', onProjetCheckChange);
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

  const natContainer = document.getElementById('natureMenu');
  natContainer.innerHTML = '';
  const natures = [...new Set(rawActionsData.map(a => a.nature).filter(Boolean))].sort();
  natures.forEach(n => {
    const item = document.createElement('label');
    item.className = 'dropdown-item';
    item.innerHTML = `<input type="checkbox" value="${escapeHtml(n)}"> <span>${escapeHtml(n)}</span>`;
    item.querySelector('input').addEventListener('change', onNatureCheckChange);
    natContainer.appendChild(item);
  });
}

function onProjetCheckChange() {
  const checkboxes = document.querySelectorAll('#projetMenu input[type="checkbox"]:checked');
  selectedProjects = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('projetBtnLabel', selectedProjects, checkboxes, 'Tous');
  applyFilters();
}

function onStatutCheckChange() {
  const checkboxes = document.querySelectorAll('#statutMenu input[type="checkbox"]:checked');
  selectedStatuts = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('statutBtnLabel', selectedStatuts, checkboxes, 'Tous');
  applyFilters();
}

function onFrequencyCheckChange() {
  const checkboxes = document.querySelectorAll('#frequencyMenu input[type="checkbox"]:checked');
  selectedFrequencies = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('frequencyBtnLabel', selectedFrequencies, checkboxes, 'Toutes');
  applyFilters();
}

function onNatureCheckChange() {
  const checkboxes = document.querySelectorAll('#natureMenu input[type="checkbox"]:checked');
  selectedNatures = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  updateLabel('natureBtnLabel', selectedNatures, checkboxes, 'Toutes');
  applyFilters();
}

function updateLabel(elementId, selectedArray, checkboxes, defaultText) {
  const label = document.getElementById(elementId);
  if (selectedArray.length === 0) label.textContent = defaultText;
  else if (selectedArray.length === 1) label.textContent = checkboxes[0].value;
  else label.textContent = `${selectedArray.length} sél.`;
}

function fetchServerData() {
  showToast('Chargement des données...');
  google.script.run
    .withSuccessHandler(data => {
      rawActionsData = data;
      populateDynamicDropdowns();
      applyFilters();
      showToast('Données à jour');
    })
    .withFailureHandler(err => showToast('Erreur de chargement: ' + err.message, true))
    .api_getActionsData();
}

function applyFilters() {
  const searchFilter = document.getElementById('filterSearch').value.toLowerCase();

  filteredActionsData = rawActionsData.filter(item => {
    const matchProjet = selectedProjects.length === 0 ||
      (item.projet && selectedProjects.includes(item.projet.toLowerCase()));
    const matchStatut = selectedStatuts.length === 0 ||
      (item.statut && selectedStatuts.includes(item.statut.toLowerCase()));
    const matchFrequency = selectedFrequencies.length === 0 ||
      (item.frequency && selectedFrequencies.includes(item.frequency.toLowerCase()));
    const matchNature = selectedNatures.length === 0 ||
      (item.nature && selectedNatures.includes(item.nature.toLowerCase()));

    const matchSearch = !searchFilter ||
      (item.description && item.description.toLowerCase().includes(searchFilter)) ||
      (item.porteur && item.porteur.toLowerCase().includes(searchFilter)) ||
      (item.id && item.id.toLowerCase().includes(searchFilter)) ||
      (item.commentaires && item.commentaires.toLowerCase().includes(searchFilter));

    return matchProjet && matchStatut && matchFrequency && matchNature && matchSearch;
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

  STATUTS.forEach(statut => {
    const actionsForStatut = filteredActionsData.filter(a => a.statut === statut);

    const col = document.createElement('div');
    col.className = 'kanban-col';
    col.dataset.statut = statut;

    col.innerHTML = `
      <div class="kanban-col-header">
        <span>${statut}</span>
        <span class="kanban-col-count">${actionsForStatut.length}</span>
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
        updateStatusOptimistic(draggedActionId, statut);
        draggedActionId = null;
      }
    });

    const cardsContainer = col.querySelector('.kanban-cards');

    actionsForStatut.forEach(action => {
      const card = document.createElement('div');
      card.className = `card prio-${action.priorite}`;
      card.setAttribute('draggable', 'true');

      if (action.commentaires && action.commentaires.trim() !== '') {
        card.setAttribute('data-tooltip', '📝 Note: ' + action.commentaires);
      }

      card.innerHTML = `
        <button class="btn-edit-card" title="Éditer l'action">🖊️</button>
        <div class="card-header">
          <span style="font-weight: 700; color: #2563eb; text-transform: uppercase; font-size: 0.72rem;">${escapeHtml(action.projet)}</span>
          <span style="font-size:0.68rem; background:#f3f4f6; padding:2px 5px; border-radius:3px; color:#4b5563;">${escapeHtml(action.id)}</span>
        </div>
        <div class="card-title">
          ${escapeHtml(action.description)}
          ${action.commentaires ? '<span class="tooltip-icon" title="Contient des notes">📝</span>' : ''}
        </div>
        <div class="card-tags">
          ${action.frequency ? `<span class="tag tag-freq">🔄 ${escapeHtml(action.frequency)}</span>` : ''}
          ${action.nature ? `<span class="tag tag-nature">🏷️ ${escapeHtml(action.nature)}</span>` : ''}
        </div>
        <div class="card-meta">
          <span>👤 ${escapeHtml(action.porteur)}</span>
          <span>📅 ${action.dateEcheance || 'N/C'}</span>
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
      <td>${escapeHtml(action.projet)}</td>
      <td>
        ${escapeHtml(action.description)}
        ${action.commentaires ? `<span class="tooltip-icon" data-tooltip="${escapeHtml(action.commentaires)}">📝</span>` : ''}
      </td>
      <td>${escapeHtml(action.porteur)}</td>
      <td><span class="tag tag-freq">${escapeHtml(action.frequency || '-')}</span></td>
      <td><span class="tag tag-nature">${escapeHtml(action.nature || '-')}</span></td>
      <td>${action.dateEcheance}</td>
      <td><span class="badge" style="background:#f3f4f6;">${action.priorite}</span></td>
      <td>
        <select class="status-select" style="padding:4px 8px;">
          ${STATUTS.map(s => `<option value="${s}" ${s === action.statut ? 'selected' : ''}>${s}</option>`).join('')}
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

function updateStatusOptimistic(id, newStatut) {
  const targetAction = rawActionsData.find(a => String(a.id) === String(id));
  if (!targetAction || targetAction.statut === newStatut) return;

  const oldStatut = targetAction.statut;
  targetAction.statut = newStatut;

  applyFilters();
  showToast(`Action ${id} modifiée : ${newStatut}`);

  google.script.run
    .withFailureHandler(err => {
      targetAction.statut = oldStatut;
      applyFilters();
      showToast('Erreur de synchronisation !', true);
    })
    .api_updateActionStatus(id, newStatut);
}

function handleFormSubmit() {
  const editId = document.getElementById('editActionId').value;
  const formData = {
    id: editId,
    projet: document.getElementById('inputProjet').value,
    description: document.getElementById('inputDescription').value,
    porteur: document.getElementById('inputPorteur').value,
    frequency: document.getElementById('inputFrequency').value,
    nature: document.getElementById('inputNature').value,
    dateEcheance: document.getElementById('inputDateEcheance').value,
    priorite: document.getElementById('inputPriorite').value,
    statut: document.getElementById('inputStatut').value,
    commentaires: document.getElementById('inputCommentaires').value
  };

  if (!formData.projet || !formData.porteur || !formData.description) {
    showToast('Projet, porteur et description sont obligatoires.', true);
    return;
  }

  closeModal();

  if (editId) {
    const index = rawActionsData.findIndex(a => String(a.id) === String(editId));
    if (index !== -1) {
      rawActionsData[index] = { ...rawActionsData[index], ...formData };
      applyFilters();
    }
    showToast("Mise à jour de l'action...");

    google.script.run
      .withSuccessHandler(updatedAction => {
        fetchServerData();
        showToast(`Action ${updatedAction.id} mise à jour !`);
      })
      .withFailureHandler(err => showToast('Erreur de modification : ' + err.message, true))
      .api_updateAction(formData);
  } else {
    showToast("Création de l'action...");
    google.script.run
      .withSuccessHandler(createdAction => {
        rawActionsData.push(createdAction);
        populateDynamicDropdowns();
        applyFilters();
        showToast(`Action ${createdAction.id} créée avec succès.`);
      })
      .withFailureHandler(err => showToast('Erreur de création : ' + err.message, true))
      .api_createAction(formData);
  }
}

function openModalForCreate() {
  document.getElementById('editActionId').value = '';
  document.getElementById('inputProjet').value = '';
  document.getElementById('inputPorteur').value = '';
  document.getElementById('inputDescription').value = '';
  document.getElementById('inputFrequency').value = '';
  document.getElementById('inputNature').value = '';
  document.getElementById('inputDateEcheance').value = '';
  document.getElementById('inputPriorite').value = 'Moyenne';
  document.getElementById('inputStatut').value = 'Non commencé';
  document.getElementById('inputCommentaires').value = '';
  document.getElementById('modalTitle').textContent = 'Nouvelle Action PMO';
  document.getElementById('btnSubmitForm').textContent = "Créer l'action";
  document.getElementById('actionModal').classList.add('active');
}

function openModalForEdit(id) {
  const action = rawActionsData.find(a => String(a.id) === String(id));
  if (!action) return;

  document.getElementById('editActionId').value = action.id;
  document.getElementById('inputProjet').value = action.projet || '';
  document.getElementById('inputPorteur').value = action.porteur || '';
  document.getElementById('inputDescription').value = action.description || '';
  document.getElementById('inputFrequency').value = action.frequency || '';
  document.getElementById('inputNature').value = action.nature || '';
  document.getElementById('inputDateEcheance').value = action.dateEcheance || '';
  document.getElementById('inputPriorite').value = action.priorite || 'Moyenne';
  document.getElementById('inputStatut').value = action.statut || 'Non commencé';
  document.getElementById('inputCommentaires').value = action.commentaires || '';

  document.getElementById('modalTitle').textContent = `Éditer l'action ${action.id}`;
  document.getElementById('btnSubmitForm').textContent = 'Mettre à jour';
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
function openSettingsModal() {
  var container = document.getElementById('settingsFields');
  var status = document.getElementById('settingsStatus');
  status.textContent = 'Chargement...';
  container.innerHTML = '';
  document.getElementById('settingsModal').classList.add('active');

  google.script.run
    .withSuccessHandler(function (fields) {
      google.script.run
        .withSuccessHandler(function (values) {
          container.innerHTML = fields.map(function (f) {
            var value = values[f.key] || '';
            var inputType = f.type === 'number' ? 'number' : 'text';
            return '<div class="form-group">' +
              '<label>' + escapeHtml(f.label) + (f.required ? ' *' : '') + '</label>' +
              '<input type="' + inputType + '" class="settings-field" data-key="' + escapeHtml(f.key) + '" value="' + escapeHtml(value) + '">' +
              '<small style="color:var(--text-muted);">' + escapeHtml(f.description) + '</small>' +
              '</div>';
          }).join('');
          status.textContent = '';
        })
        .withFailureHandler(function (err) {
          status.textContent = 'Erreur : ' + err.message;
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (err) {
      status.textContent = 'Erreur : ' + err.message;
    })
    .api_getConfigFields();
}

function closeSettingsModal() {
  document.getElementById('settingsModal').classList.remove('active');
}

function handleSaveSettings() {
  var values = {};
  document.querySelectorAll('.settings-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var status = document.getElementById('settingsStatus');
  status.textContent = 'Enregistrement...';

  google.script.run
    .withSuccessHandler(function () {
      status.textContent = 'Réglages enregistrés.';
      showToast('Réglages enregistrés.');
    })
    .withFailureHandler(function (err) {
      status.textContent = 'Erreur : ' + err.message;
    })
    .api_setConfigValues(values);
}
