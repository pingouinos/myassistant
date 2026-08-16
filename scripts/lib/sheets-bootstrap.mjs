/**
 * Création/mise à jour idempotente d'un classeur Google Sheets via l'API
 * Sheets — logique utilisée par `scripts/seed-referentiel.mjs` (référentiel/
 * index, isolément). La création de dossiers/classeurs des trois modules
 * (arborescence Drive complète) vit désormais dans Apps Script même : un
 * bouton "Installation" par module (`packages/<module>/src/install/`), voir
 * ARCHITECTURE.md §3.8 — plus de script Node centralisé.
 */

function columnLetter(count) {
  let letter = '';
  let n = count;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

/**
 * Crée le classeur si `targetId` est vide (et le déplace dans
 * `parentFolderId`, le cas échéant — jamais pour un classeur déjà
 * existant, seulement à sa création : `spreadsheets.create` le pose
 * toujours à la racine de "Mon Drive"). Pose ensuite les onglets/en-têtes
 * manquants — idempotent, un onglet déjà présent n'est jamais vidé ni
 * recréé. `seeds` (optionnel) : tableau de `{ sheetName, rows,
 * valueInputOption }`, chacun inséré seulement si cet onglet est encore
 * vide (pas de ré-écriture destructive à chaque relance).
 */
export async function ensureWorkbook(sheets, drive, { targetId, title, sheetsSpec, parentFolderId, seeds = [] }) {
  let spreadsheetId = targetId;
  const isNew = !spreadsheetId;

  if (isNew) {
    const created = await sheets.spreadsheets.create({ requestBody: { properties: { title } } });
    spreadsheetId = created.data.spreadsheetId;
    console.log(`Classeur créé : ${title} (${spreadsheetId})`);

    if (parentFolderId) {
      const file = await drive.files.get({ fileId: spreadsheetId, fields: 'parents' });
      const previousParents = (file.data.parents || []).join(',');
      await drive.files.update({ fileId: spreadsheetId, addParents: parentFolderId, removeParents: previousParents, fields: 'id, parents' });
    }
  }

  const current = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(current.data.sheets.map(s => s.properties.title));

  const missing = sheetsSpec.filter(([t]) => !existingTitles.has(t));
  if (missing.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: missing.map(([t]) => ({ addSheet: { properties: { title: t } } })) }
    });
    console.log(`[${title}] Onglets créés : ${missing.map(([t]) => t).join(', ')}`);
  } else {
    console.log(`[${title}] Tous les onglets existent déjà — aucune création.`);
  }

  const headerUpdates = sheetsSpec.map(([t, headers]) => ({
    range: `${t}!A1:${columnLetter(headers.length)}1`,
    values: [headers]
  }));
  await sheets.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: 'RAW', data: headerUpdates } });
  console.log(`[${title}] En-têtes posés sur tous les onglets.`);

  for (const seed of seeds) {
    const existingValues = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${seed.sheetName}!A2:A` });
    if (!existingValues.data.values || existingValues.data.values.length === 0) {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${seed.sheetName}!A1`,
        valueInputOption: seed.valueInputOption || 'RAW',
        requestBody: { values: seed.rows }
      });
      console.log(`[${title}] Jeu initial inséré dans ${seed.sheetName} (${seed.rows.length} lignes).`);
    }
  }

  // Onglet par défaut ("Feuille 1"/"Sheet1") : présent uniquement sur un
  // classeur fraîchement créé, retiré une fois les vrais onglets posés —
  // re-vérifié après coup (pas sur l'état capturé avant les créations
  // ci-dessus) pour ne jamais le supprimer par erreur s'il restait le seul
  // onglet du classeur.
  if (isNew) {
    const refreshed = await sheets.spreadsheets.get({ spreadsheetId });
    const stillDefault = refreshed.data.sheets.find(s => /^(Feuille ?1|Sheet1)$/i.test(s.properties.title));
    if (stillDefault && refreshed.data.sheets.length > 1) {
      try {
        await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: [{ deleteSheet: { sheetId: stillDefault.properties.sheetId } }] } });
        console.log(`[${title}] Onglet par défaut supprimé.`);
      } catch {
        // pas bloquant : l'onglet par défaut vide ne gêne rien s'il reste.
      }
    }
  }

  return spreadsheetId;
}

/**
 * Pose une validation de données fermée sur toute une colonne (hors
 * en-tête). L'absence de endRowIndex fait aussi couvrir les futures lignes.
 */
export async function ensureColumnListValidation(
  sheets,
  { spreadsheetId, sheetName, columnIndex, allowedValues }
) {
  if (!allowedValues.length) throw new Error(`Aucune valeur autorisée pour ${sheetName}.`);
  if (!Number.isInteger(columnIndex) || columnIndex < 0) {
    throw new Error(`Index de colonne invalide pour ${sheetName} : ${columnIndex}.`);
  }

  const metadata = await sheets.spreadsheets.get({ spreadsheetId });
  const sheet = metadata.data.sheets.find(entry => entry.properties.title === sheetName);
  if (!sheet) throw new Error(`Onglet introuvable : ${sheetName}.`);

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{
        setDataValidation: {
          range: {
            sheetId: sheet.properties.sheetId,
            startRowIndex: 1,
            startColumnIndex: columnIndex,
            endColumnIndex: columnIndex + 1
          },
          rule: {
            condition: {
              type: 'ONE_OF_LIST',
              values: allowedValues.map(value => ({ userEnteredValue: value }))
            },
            strict: true,
            showCustomUi: true
          }
        }
      }]
    }
  });
}
