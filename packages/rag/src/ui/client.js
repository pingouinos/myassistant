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
