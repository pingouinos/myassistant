/**
 * Ingestion Gmail par fils (ARCHITECTURE.md §5.2). L'unité est le
 * `THREADS`, jamais le message isolé : un fil a un ID, donc il peut être
 * cité par le GEM et lié dans le graphe.
 *
 * Avertissement de conception — la partie la moins éprouvée de cette
 * réécriture : contrairement à `extractors/` (porté depuis du code qui
 * tourne déjà en production), cette ingestion Gmail est entièrement
 * nouvelle. À tester en priorité contre un vrai compte avant de
 * s'appuyer sur son résultat (voir la Definition of Done §9, section
 * "Gmail").
 *
 * Détection de changement par `messageCount` + `lastHistoryId` (§4.7),
 * jamais par contenu. Fenêtre glissante + promotion + liste blanche
 * (§5.2.1/§5.2.2). Aucune pièce jointe ingérée automatiquement (règle
 * d'or #10) — `hasAttachments` n'est qu'un signal enregistré.
 *
 * Labels de classification (`ThreadEntry.labels`) : Gmail est l'unique
 * référentiel, jamais d'édition manuelle côté MyAssistant. Les labels
 * réellement appliqués au fil sont importés à chaque scan (origin:'gmail',
 * voir core/labels), hors labels de routage (projet, permanent) déjà
 * capturés par projectCode/regime.
 */

import { getConfig, Referentiel, threadsRepo, emailsRepo, ThreadEntry, DriveIndex, Ids, EntityLabels } from '@myassistant/core';
import { listActiveProjectLabels, resolvePermanentLabelId, listUserGmailLabels, sanitizeLabelCode } from './labels';
import { cleanMailBody, extractBodyText } from './clean';

export interface MailFetchResult {
  threadsUpdated: number;
  messagesIngested: number;
  promoted: number;
  windowExits: string[];
}

const MAX_THREADS_PER_PROJECT_PER_RUN = 25;

export function fetchAndIngestMailThreads(): MailFetchResult {
  const config = getConfig();
  const projectLabels = listActiveProjectLabels();
  const result: MailFetchResult = { threadsUpdated: 0, messagesIngested: 0, promoted: 0, windowExits: [] };

  // Important : sortir avant resolvePermanentLabelId(), qui appelle lui-même
  // l'API Gmail. Aucun projet actif signifie réellement zéro lecture Gmail.
  if (projectLabels.length === 0) return result;

  const activeProjectCodes = new Set(projectLabels.map(({ project }) => project.code));
  const permanentLabelId = resolvePermanentLabelId(config.mailPermanentLabel);
  const windowStartMs = Date.now() - config.mailWindowDays * 86400000;

  // Gmail est le référentiel des labels de classification des threads (pas de
  // gestion manuelle côté MyAssistant) : résolus une fois par run, jamais par
  // thread — un appel Gmail de plus par fil serait un gaspillage de quota.
  // Les labels de routage (projet, permanent) sont exclus : déjà capturés par
  // projectCode/regime, les reprendre comme "labels de contenu" ferait doublon.
  const gmailLabelById = new Map(listUserGmailLabels().map(l => [l.id, l.name]));
  const routingLabelIds = new Set([...projectLabels.map(({ labelId }) => labelId), permanentLabelId].filter((id): id is string => !!id));

  const existingThreads = threadsRepo().findAll();
  const existingByGmailId = new Map(existingThreads.map(t => [t.gmailThreadId, t]));

  // Fils déjà connus, non permanents, désormais hors fenêtre : journalisés (perte observable), pas re-scannés.
  existingThreads.forEach(t => {
    if (!activeProjectCodes.has(t.projectCode) || t.regime === 'permanent') return;
    const lastMs = new Date(t.lastMessageDate).getTime();
    if (!isNaN(lastMs) && lastMs < windowStartMs) result.windowExits.push(t.id);
  });

  projectLabels.forEach(({ project, labelId }) => {
    // Non-null assertions : le service avancé Gmail est déclaré dans appsscript.json
    // (voir §3.6), @types/google-apps-script type juste ces sous-espaces en optionnels.
    const page = Gmail.Users!.Threads!.list('me', { labelIds: [labelId], maxResults: MAX_THREADS_PER_PROJECT_PER_RUN });
    (page.threads || []).forEach(stub => {
      processThread(
        stub.id!,
        project.code,
        permanentLabelId,
        windowStartMs,
        existingByGmailId,
        config.contentFolderId,
        config.indexSpreadsheetId,
        gmailLabelById,
        routingLabelIds,
        activeProjectCodes,
        config.mailMessagesPerThread,
        result
      );
    });
  });

  return result;
}

function processThread(
  gmailThreadId: string,
  projectCode: string,
  permanentLabelId: string | null,
  windowStartMs: number,
  existingByGmailId: Map<string, ThreadEntry>,
  contentFolderId: string,
  indexSpreadsheetId: string,
  gmailLabelById: Map<string, string>,
  routingLabelIds: Set<string>,
  activeProjectCodes: Set<string>,
  messagesPerThread: number,
  result: MailFetchResult
): void {
  const full = Gmail.Users!.Threads!.get('me', gmailThreadId, { format: 'full' });
  const messages = full.messages || [];
  if (messages.length === 0) return;

  const existing = existingByGmailId.get(gmailThreadId) || null;
  const lastMessage = messages[messages.length - 1];
  const lastMessageDate = new Date(Number(lastMessage.internalDate)).toISOString();

  const isPermanentNow = !!permanentLabelId && messages.some(m => (m.labelIds || []).includes(permanentLabelId));
  const regime: ThreadEntry['regime'] = existing?.regime === 'permanent' || isPermanentNow ? 'permanent' : 'window';

  const withinWindow = regime === 'permanent' || new Date(lastMessageDate).getTime() >= windowStartMs;
  if (!withinWindow) return; // filtre de volume : rien à faire pour un fil déjà hors fenêtre (§5.2.1)

  const lastHistoryId = String(full.historyId || '');
  const unchanged = !!existing && existing.messageCount === messages.length && existing.lastHistoryId === lastHistoryId;
  if (unchanged) return;

  if (existing?.regime === 'window' && regime === 'permanent') result.promoted++;

  // Les N derniers messages seulement (défaut 3, MAIL_MESSAGES_PER_THREAD) :
  // un fil de 40 messages n'apporte pas 40 fois l'information du dernier
  // échange, et chaque réponse recite déjà l'essentiel de ce qui précède.
  // L'ancien parser mono-fichier retenait 3 ; le 10 posé ici à la réécriture
  // multipliait le volume publié sans gain observé.
  const allBodies = messages.slice(-messagesPerThread).map(m => messageBodyText(m));
  const cleaned = allBodies
    .map(m => cleanMailBody(m))
    .filter(Boolean);

  // Si le nettoyage agressif supprime tout, retourner le texte brut
  let cleanedBody = cleaned.join('\n\n---\n\n');
  if (!cleanedBody.trim()) {
    const rawExtracts = allBodies.filter(Boolean);
    cleanedBody = rawExtracts.join('\n\n---\n\n');
  }

  // Fallback final : si toujours vide, au moins inclure les métadonnées —
  // avec l'arbre complet des parties MIME (taille des données incluse) pour
  // que le fichier lui-même dise où l'extraction a échoué.
  if (!cleanedBody.trim()) {
    const headers = messages
      .slice(-messagesPerThread)
      .map(m => {
        const from = headerValue(m, 'From') || '(expéditeur inconnu)';
        const date = new Date(Number(m.internalDate)).toISOString().slice(0, 10);
        return `${date} — ${from} [${describePayloadStructure(m.payload)}]`;
      })
      .join('\n');
    cleanedBody = headers || `Thread sans contenu: ${lastMessageDate}`;
  }

  const contentFileId = DriveIndex.writeContent(contentFolderId, `thread-${gmailThreadId}.md`, cleanedBody);

  // Alloué avant l'écriture ENTITY_LABELS, qui a besoin de l'entityId — même
  // raison que documentId dans discovery.ts (insertWithId plus bas plutôt
  // qu'un insert() suivi d'un second appel).
  const threadId = existing?.id || Ids.next('THR');

  // Gmail est le référentiel : les labels réellement appliqués au fil
  // deviennent ses labels de classification, hors labels de routage (déjà
  // capturés par projectCode/regime). Réconciliation par origin:'gmail'
  // uniquement — n'affecterait aucun autre mécanisme même s'il existait.
  const appliedGmailLabelIds = new Set<string>();
  messages.forEach(m => (m.labelIds || []).forEach(id => appliedGmailLabelIds.add(id)));
  const contentLabelCodes = Array.from(appliedGmailLabelIds)
    .filter(id => gmailLabelById.has(id) && !routingLabelIds.has(id))
    .map(id => sanitizeLabelCode(gmailLabelById.get(id)!))
    .filter(Boolean);
  const effectiveLabels = EntityLabels.reconcile(indexSpreadsheetId, 'rag', threadId, {
    validated: contentLabelCodes.map(labelCode => ({ labelCode, origin: 'gmail' as const })),
    reconcileOrigins: ['gmail']
  });

  const threadPatch: Omit<ThreadEntry, 'id' | 'createdAt' | 'updatedAt'> = {
    gmailThreadId,
    subject: headerValue(lastMessage, 'Subject') || existing?.subject || '',
    // Une phrase de résumé (§4.3.4) : jamais générée automatiquement ici (§1, aucun appel modèle) — laissée à compléter à la main dans la feuille THREADS.
    summary: existing?.summary || '',
    projectCode,
    labels: effectiveLabels,
    software: existing?.software || [],
    participants: existing?.participants || resolveParticipants(messages),
    startDate: existing?.startDate || new Date(Number(messages[0].internalDate)).toISOString(),
    lastMessageDate,
    messageCount: messages.length,
    lastHistoryId,
    contentFileId,
    regime,
    // Défaut 'restricted' sauf si le fil porte un label de projet reconnu (§5.2.2 : "Passage à `normal` uniquement si le fil porte un label de projet reconnu")
    confidentiality: existing?.confidentiality || (activeProjectCodes.has(projectCode) ? 'normal' : 'restricted'),
    scanStatus: 'scanned',
    scanDate: new Date().toISOString()
  };

  if (existing) {
    threadsRepo().update(existing.id, threadPatch);
  } else {
    const created = threadsRepo().insertWithId({ ...threadPatch, id: threadId });
    existingByGmailId.set(gmailThreadId, created);
  }
  result.threadsUpdated++;

  result.messagesIngested += ingestNewMails(threadId, messages);
}

/** N'ingère que les gmailMessageId absents de EMAILS (§5.2.5) — aucun corps de message en cellule (règle d'or #15), le contenu nettoyé du fil part déjà sur Drive au niveau du fil. */
function ingestNewMails(threadId: string, messages: GoogleAppsScript.Gmail.Schema.Message[]): number {
  const repo = emailsRepo();
  const known = new Set(repo.findAll().filter(m => m.threadId === threadId).map(m => m.gmailMessageId));

  const toInsert = messages
    .filter(m => !known.has(m.id!))
    .map(m => ({
      threadId,
      gmailMessageId: m.id!,
      sender: headerValue(m, 'From'),
      date: new Date(Number(m.internalDate)).toISOString(),
      hasAttachments: hasAttachments(m.payload),
      extractionDate: new Date().toISOString()
    }));

  if (toInsert.length > 0) repo.insertMany(toInsert);
  return toInsert.length;
}

function headerValue(message: GoogleAppsScript.Gmail.Schema.Message, name: string): string {
  return (message.payload?.headers || []).find(h => h.name === name)?.value || '';
}

/**
 * Corps texte d'un message : d'abord le payload REST (gratuit, déjà en
 * mémoire), sinon GmailApp — car l'API Gmail renvoie parfois les parties
 * text/* derrière un `attachmentId` sans aucune donnée inline (vu en
 * production sur des mails Outlook/Exchange : `text/plain:-` sur tout
 * l'arbre). GmailApp.getPlainBody() n'a pas ce problème, au prix d'un
 * appel par message — payé uniquement quand le payload ne livre rien.
 */
function messageBodyText(m: GoogleAppsScript.Gmail.Schema.Message): string {
  const fromPayload = extractBodyText(m.payload);
  if (fromPayload) return fromPayload;
  try {
    const plain = GmailApp.getMessageById(m.id!).getPlainBody();
    return (plain || '').trim();
  } catch {
    return ''; // message introuvable/inaccessible : corps perdu, jamais le scan entier (même principe que decodeBase64Url).
  }
}

/** Arbre MIME compact d'un message, ex. `multipart/alternative:-(text/plain:1234, text/html:att2048)` — longueur de body.data, `attN` si le corps est derrière un attachmentId (N = body.size), '-' si rien. Ne sert qu'au fallback diagnostic ci-dessus. */
function describePayloadStructure(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): string {
  if (!payload) return 'no-payload';
  let dataLen = '-';
  if (typeof payload.body?.data === 'string') dataLen = String(payload.body.data.length);
  else if (payload.body?.attachmentId) dataLen = `att${payload.body.size || ''}`;
  const self = `${payload.mimeType || 'unknown'}:${dataLen}`;
  const parts = Array.isArray(payload.parts) ? payload.parts : [];
  if (parts.length === 0) return self;
  return `${self}(${parts.map(describePayloadStructure).join(', ')})`;
}

function hasAttachments(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): boolean {
  if (!payload) return false;
  if (payload.filename) return true;
  return (payload.parts || []).some(hasAttachments);
}

/**
 * Résout les expéditeurs/destinataires connus contre PEOPLE ; les non
 * résolus sont conservés en champ libre, préfixés "?" pour les signaler
 * (§5.2.4 : "non résolus conservés en champ libre et signalés").
 */
function resolveParticipants(messages: GoogleAppsScript.Gmail.Schema.Message[]): string[] {
  const emails = new Set<string>();
  messages.forEach(m => {
    ['From', 'To', 'Cc'].forEach(headerName => {
      const raw = headerValue(m, headerName);
      raw
        .split(',')
        .map(s => (s.match(/<([^>]+)>/) || [, s])[1]?.trim().toLowerCase())
        .filter((e): e is string => !!e)
        .forEach(e => emails.add(e));
    });
  });

  return Array.from(emails).map(email => {
    const person = Referentiel.personByEmail(email);
    return person ? person.code : `?${email}`;
  });
}
