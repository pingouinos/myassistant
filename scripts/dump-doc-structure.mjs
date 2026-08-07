#!/usr/bin/env node
/**
 * Dumpe la structure JSON brute d'un Google Doc réel via l'API Docs v1 —
 * préalable OBLIGATOIRE avant d'écrire/ajuster le parser de tâches natives
 * de backlog/src/sync (ARCHITECTURE.md §5.3, §8 étape 1) : la
 * représentation des checklists (glyphe, marquage du coché, position du
 * chip personne) a changé plusieurs fois côté Google et ne doit jamais
 * être supposée.
 *
 * Usage :
 *   node scripts/dump-doc-structure.mjs <docIdOuUrl> [--full]
 *
 * Sans --full : n'affiche que les paragraphes qui ressemblent à des
 * éléments de liste/checklist ou qui contiennent un élément `person`, avec
 * leur index dans body.content — le signal utile pour écrire le parser.
 * Avec --full : dumpe aussi le JSON complet dans dump-<docId>.json (gros
 * volume, à ne consulter qu'en dernier recours).
 */

import { google } from 'googleapis';
import fs from 'node:fs';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

function extractDocId(input) {
  const match = input.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : input;
}

async function main() {
  const rawInput = process.argv[2];
  const full = process.argv.includes('--full');
  if (!rawInput) {
    console.error('Usage: node scripts/dump-doc-structure.mjs <docIdOuUrl> [--full]');
    process.exit(1);
  }
  const docId = extractDocId(rawInput);

  const auth = await getAuthorizedClient(SCOPES.DOCS_READONLY);
  const docs = google.docs({ version: 'v1', auth });
  const res = await docs.documents.get({ documentId: docId });
  const doc = res.data;

  console.log(`Document : "${doc.title}" (${docId})`);
  console.log(`Nombre de listes déclarées (doc.lists) : ${Object.keys(doc.lists || {}).length}`);

  const content = doc.body?.content || [];
  console.log(`\n${content.length} éléments dans body.content. Éléments d'intérêt (liste/checklist/personne) :\n`);

  content.forEach((element, index) => {
    const paragraph = element.paragraph;
    if (!paragraph) return;

    const hasBullet = !!paragraph.bullet;
    const personElements = (paragraph.elements || []).filter(e => e.person);
    const richLinkElements = (paragraph.elements || []).filter(e => e.richLink);
    const text = (paragraph.elements || [])
      .map(e => e.textRun?.content || (e.person ? `[person:${e.person.person?.name || e.person.personId}]` : ''))
      .join('')
      .trim();

    if (!hasBullet && personElements.length === 0 && richLinkElements.length === 0 && !text) return;

    console.log(`--- content[${index}] ---`);
    if (hasBullet) {
      console.log(`  bullet.listId: ${paragraph.bullet.listId}`);
      console.log(`  bullet.nestingLevel: ${paragraph.bullet.nestingLevel ?? 0}`);
      const list = doc.lists?.[paragraph.bullet.listId];
      if (list) {
        console.log(`  list.listProperties.nestingLevels[0].glyphType: ${list.listProperties?.nestingLevels?.[0]?.glyphType}`);
        console.log(`  RAW list entry: ${JSON.stringify(list)}`);
      }
    }
    if (personElements.length > 0) {
      console.log(`  person(s): ${JSON.stringify(personElements.map(e => e.person))}`);
    }
    console.log(`  text: ${JSON.stringify(text)}`);
    console.log(`  RAW paragraph.elements: ${JSON.stringify(paragraph.elements)}`);
    console.log('');
  });

  if (full) {
    const outPath = `dump-${docId}.json`;
    fs.writeFileSync(outPath, JSON.stringify(doc, null, 2));
    console.log(`\nJSON complet écrit dans ${outPath}.`);
  }

  console.log(
    '\nÀ vérifier manuellement : le glyphType d\'une checklist cochée vs non cochée diffère-t-il ' +
    '(ex. CHECKBOX vs CHECKBOX_CHECKED) ? Le nom associé au chip [Nom] est-il dans person.person.name ' +
    'ou faut-il un second appel people.get sur person.personId ? Ajuster packages/backlog/src/sync/ ' +
    'en conséquence — ne jamais deviner ces réponses.'
  );
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
