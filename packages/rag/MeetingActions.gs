/**
 * MeetingActions.gs
 * -----------------------------------------------------------------------
 * rag est seul responsable de repérer les actions dans les comptes-rendus
 * de réunion (colonne "Sous-thème" = "Minutes of Meeting" dans l'onglet
 * Documents — voir le hook dans processDocuments, Code.gs) et de les
 * envoyer au module backlog, qui les crée avec sa propre déduplication
 * (voir doPost dans src/backlog/Code.gs). Aucun bouton de secours côté
 * backlog : si l'URL/le jeton ci-dessous ne sont pas configurés, on se
 * contente de journaliser et de laisser le pipeline rag continuer.
 *
 * Configuration (une fois, depuis l'éditeur Apps Script) :
 *   setBacklogApiUrl('https://script.google.com/macros/s/AKfycb.../exec')
 *   setBacklogApiToken('...')  // valeur produite par generateApiToken() dans backlog
 * -----------------------------------------------------------------------
 */

function setBacklogApiUrl(url) {
  PropertiesService.getScriptProperties().setProperty('BACKLOG_API_URL', String(url).trim());
}

function setBacklogApiToken(token) {
  PropertiesService.getScriptProperties().setProperty('BACKLOG_API_TOKEN', String(token).trim());
}

/**
 * Repère la section "Tâches" / "Action items" / "Next steps" d'un Google
 * Doc et en extrait les puces sous forme de {description, porteur} — logique
 * portée depuis l'ancien extractGoogleMeetingNotesActions de backlog/Code.gs
 * (désormais retiré, rag étant seul à porter cette intelligence).
 */
function extractMeetingActionItems_(doc) {
  const body = doc.getBody();
  const numChildren = body.getNumChildren();
  const items = [];
  let inTasksSection = false;

  for (let i = 0; i < numChildren; i++) {
    const element = body.getChild(i);
    const type = element.getType();

    if (type === DocumentApp.ElementType.PARAGRAPH || type === DocumentApp.ElementType.HEADING) {
      const text = element.getText().trim().toLowerCase();
      if (text.includes('tâches') || text.includes('action items') || text.includes('next steps')) {
        inTasksSection = true;
        continue;
      } else if (inTasksSection && text.length > 0 && !text.startsWith('-') && type === DocumentApp.ElementType.HEADING) {
        inTasksSection = false;
      }
    }

    if (inTasksSection && (type === DocumentApp.ElementType.LIST_ITEM || type === DocumentApp.ElementType.PARAGRAPH)) {
      const lineText = element.getText().trim();
      if (!lineText || lineText.toLowerCase() === 'tâches') continue;

      const cleanDescription = lineText.replace(/^\[\s*\]\s*/, '').replace(/^-\s*/, '').trim();
      if (cleanDescription.length <= 3) continue;

      let owner = 'Non assigné';
      const nameBracketMatch = cleanDescription.match(/\[(.*?)\]/);
      if (nameBracketMatch && !nameBracketMatch[1].includes('http')) {
        owner = nameBracketMatch[1].replace('mailto:', '').trim();
      } else if (cleanDescription.toLowerCase().includes('par ')) {
        owner = cleanDescription.split(/par /i)[1].split(':')[0].split('(')[0].trim();
      } else if (cleanDescription.toLowerCase().includes('avec ')) {
        owner = cleanDescription.split(/avec /i)[1].split(':')[0].split('(')[0].trim();
      }

      items.push({ description: cleanDescription, porteur: owner });
    }
  }

  return items;
}

/**
 * Envoie les actions extraites vers l'API du module backlog (doPost). Le
 * nom de projet brut est transmis tel quel : c'est createAction, côté
 * backlog, qui le résout via le référentiel partagé (Registry.gs) — pas
 * besoin de dupliquer cette résolution ici.
 */
function postMeetingActionsToBacklog_(candidates, docTitle) {
  if (!candidates.length) return;

  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('BACKLOG_API_URL');
  const token = props.getProperty('BACKLOG_API_TOKEN');
  if (!url || !token) {
    Logger.log('Extraction d\'actions ignorée pour "' + docTitle + '" : configurez setBacklogApiUrl(url) et setBacklogApiToken(jeton) depuis l\'éditeur Apps Script (jeton généré par generateApiToken() côté backlog).');
    return;
  }

  const payload = {
    token: token,
    actions: candidates.map(function (c) {
      return { projet: c.projet, description: c.description, porteur: c.porteur, sourceDocTitle: docTitle };
    })
  };

  try {
    const response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    Logger.log('Backlog API (' + docTitle + ') : ' + response.getContentText());
  } catch (e) {
    Logger.log('Erreur envoi actions vers backlog pour "' + docTitle + '" : ' + e.message);
  }
}
