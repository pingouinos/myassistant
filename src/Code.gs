/**
 * Code.gs
 * -----------------------------------------------------------------------
 * Point d'entrée de la web app Apps Script.
 * -----------------------------------------------------------------------
 */

/** Sert la page principale lorsqu'on accède à l'URL de la web app. */
function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Planning de projet')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Permet d'assembler la page à partir de plusieurs fichiers HTML
 * (CSS.html, JavaScript.html) via des balises <?!= include('...'); ?>.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
