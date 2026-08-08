function wireButton(buttonId, resultId, serverFn) {
  var button = document.getElementById(buttonId);
  var result = document.getElementById(resultId);
  button.addEventListener('click', function () {
    button.disabled = true;
    result.textContent = 'En cours...';
    google.script.run
      .withSuccessHandler(function (payload) {
        button.disabled = false;
        result.textContent = JSON.stringify(payload, null, 2);
      })
      .withFailureHandler(function (error) {
        button.disabled = false;
        result.textContent = 'Erreur : ' + (error && error.message ? error.message : error);
      })
      [serverFn]();
  });
}

wireButton('btn-drive-scan', 'drive-result', 'api_triggerDriveScan');
wireButton('btn-mail-scan', 'mail-result', 'api_triggerMailScan');
wireButton('btn-render', 'render-result', 'api_triggerRenderMarkdown');
wireButton('btn-status', 'status-result', 'api_getStatus');

document.getElementById('btn-clear-quarantine').addEventListener('click', function () {
  google.script.run
    .withSuccessHandler(function () {
      document.getElementById('status-result').textContent = 'Quarantaine Drive vidée.';
    })
    .withFailureHandler(function (error) {
      document.getElementById('status-result').textContent = 'Erreur : ' + (error && error.message ? error.message : error);
    })
    .api_clearDriveQuarantine();
});

// Réglages : formulaire construit dynamiquement à partir de getConfigFields()
// (description des champs, voir core/config CONFIG_FIELDS) plutôt que codé
// en dur ici.
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadConfigForm() {
  var container = document.getElementById('config-fields');
  var result = document.getElementById('config-result');
  result.textContent = 'Chargement...';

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
          result.textContent = '';
        })
        .withFailureHandler(function (error) {
          result.textContent = 'Erreur : ' + (error && error.message ? error.message : error);
        })
        .api_getConfigValues();
    })
    .withFailureHandler(function (error) {
      result.textContent = 'Erreur : ' + (error && error.message ? error.message : error);
    })
    .api_getConfigFields();
}

document.getElementById('btn-save-config').addEventListener('click', function () {
  var values = {};
  document.querySelectorAll('.config-field').forEach(function (el) {
    values[el.dataset.key] = el.value;
  });
  var result = document.getElementById('config-result');
  result.textContent = 'Enregistrement...';

  google.script.run
    .withSuccessHandler(function () {
      result.textContent = 'Réglages enregistrés.';
    })
    .withFailureHandler(function (error) {
      result.textContent = 'Erreur : ' + (error && error.message ? error.message : error);
    })
    .api_setConfigValues(values);
});

loadConfigForm();
