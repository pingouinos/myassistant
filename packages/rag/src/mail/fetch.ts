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
 * Détection de changement par `nbMessages` + `dernierHistoryId` (§4.7),
 * jamais par contenu. Fenêtre glissante + promotion + liste blanche
 * (§5.2.1/§5.2.2). Aucune pièce jointe ingérée automatiquement (règle
 * d'or #10) — `hasAttachments` n'est qu'un signal enregistré.
 */

import { getConfig, Referentiel, threadsRepo, mailsRepo, ThreadEntry, DriveIndex } from '@myassistant/core';
import { listActiveProjectLabels, resolvePermanentLabelId } from './labels';
import { cleanMailBody, extractPlainTextBody } from './clean';

export interface MailFetchResult {
  threadsUpdated: number;
  messagesIngested: number;
  promoted: number;
  windowExits: string[];
  skippedNotWhitelisted: number;
}

const MAX_THREADS_PER_PROJECT_PER_RUN = 25;

export function fetchAndIngestMailThreads(): MailFetchResult {
  const config = getConfig();
  const projectLabels = listActiveProjectLabels();
  const permanentLabelId = resolvePermanentLabelId(config.mailPermanentLabel);
  const windowStartMs = Date.now() - config.mailWindowDays * 86400000;

  const existingThreads = threadsRepo().findAll();
  const existingByGmailId = new Map(existingThreads.map(t => [t.gmailThreadId, t]));

  const result: MailFetchResult = { threadsUpdated: 0, messagesIngested: 0, promoted: 0, windowExits: [], skippedNotWhitelisted: 0 };

  // Fils déjà connus, non permanents, désormais hors fenêtre : journalisés (perte observable), pas re-scannés.
  existingThreads.forEach(t => {
    if (t.regime === 'permanent') return;
    const lastMs = new Date(t.dateDernierMessage).getTime();
    if (!isNaN(lastMs) && lastMs < windowStartMs) result.windowExits.push(t.id);
  });

  projectLabels.forEach(({ projet, labelId }) => {
    // Non-null assertions : le service avancé Gmail est déclaré dans appsscript.json
    // (voir §3.6), @types/google-apps-script type juste ces sous-espaces en optionnels.
    const page = Gmail.Users!.Threads!.list('me', { labelIds: [labelId], maxResults: MAX_THREADS_PER_PROJECT_PER_RUN });
    (page.threads || []).forEach(stub => {
      processThread(stub.id!, projet.code, permanentLabelId, windowStartMs, existingByGmailId, config.mailSenderWhitelist, config.contentFolderId, result);
    });
  });

  return result;
}

function processThread(
  gmailThreadId: string,
  projetCode: string,
  permanentLabelId: string | null,
  windowStartMs: number,
  existingByGmailId: Map<string, ThreadEntry>,
  senderWhitelist: string[],
  contentFolderId: string,
  result: MailFetchResult
): void {
  const full = Gmail.Users!.Threads!.get('me', gmailThreadId, { format: 'full' });
  const messages = full.messages || [];
  if (messages.length === 0) return;

  const existing = existingByGmailId.get(gmailThreadId) || null;
  const lastMessage = messages[messages.length - 1];
  const dateDernierMessage = new Date(Number(lastMessage.internalDate)).toISOString();

  const isPermanentNow = !!permanentLabelId && messages.some(m => (m.labelIds || []).includes(permanentLabelId));
  const regime: ThreadEntry['regime'] = existing?.regime === 'permanent' || isPermanentNow ? 'permanent' : 'fenetre';

  const withinWindow = regime === 'permanent' || new Date(dateDernierMessage).getTime() >= windowStartMs;
  if (!withinWindow) return; // filtre de volume : rien à faire pour un fil déjà hors fenêtre (§5.2.1)

  const dernierHistoryId = String(full.historyId || '');
  const unchanged = !!existing && existing.nbMessages === messages.length && existing.dernierHistoryId === dernierHistoryId;
  if (unchanged) return;

  // Liste blanche d'expéditeurs/domaines (§5.2.2) : un fil hors périmètre n'entre pas, même labellisé.
  const senders = messages.map(m => headerValue(m, 'From').toLowerCase());
  const isWhitelisted =
    senderWhitelist.length === 0 || senders.some(from => senderWhitelist.some(rule => (rule.startsWith('@') ? from.includes(rule) : from.includes(rule))));
  if (!isWhitelisted) {
    result.skippedNotWhitelisted++;
    return;
  }

  if (existing?.regime === 'fenetre' && regime === 'permanent') result.promoted++;

  const cleanedBody = messages
    .slice(-3)
    .map(m => cleanMailBody(extractPlainTextBody(m.payload)))
    .filter(Boolean)
    .join('\n\n---\n\n');
  const contentFileId = DriveIndex.writeContent(contentFolderId, `thread-${gmailThreadId}.md`, cleanedBody || 'Aucun contenu.');

  const threadPatch: Omit<ThreadEntry, 'id' | 'createdAt' | 'updatedAt'> = {
    gmailThreadId,
    sujet: headerValue(lastMessage, 'Subject') || existing?.sujet || '',
    // Une phrase de résumé (§4.3.4) : jamais générée automatiquement ici (§1, aucun appel modèle) — laissée à compléter à la main dans la feuille THREADS.
    resume: existing?.resume || '',
    projetCode,
    themes: existing?.themes || [],
    sousThemes: existing?.sousThemes || [],
    logiciels: existing?.logiciels || [],
    participants: existing?.participants || resolveParticipants(messages),
    dateDebut: existing?.dateDebut || new Date(Number(messages[0].internalDate)).toISOString(),
    dateDernierMessage,
    nbMessages: messages.length,
    dernierHistoryId,
    contentFileId,
    regime,
    // Défaut 'restreint', l'inverse du régime documents (§5.2.2) — un passage à 'normal' reste un geste explicite, jamais automatique ici.
    confidentialite: existing?.confidentialite || 'restreint',
    statutScan: 'scanne',
    dateScan: new Date().toISOString()
  };

  let threadId: string;
  if (existing) {
    threadsRepo().update(existing.id, threadPatch);
    threadId = existing.id;
  } else {
    const created = threadsRepo().insert(threadPatch);
    threadId = created.id;
    existingByGmailId.set(gmailThreadId, created);
  }
  result.threadsUpdated++;

  result.messagesIngested += ingestNewMails(threadId, messages);
}

/** N'ingère que les gmailMessageId absents de MAILS (§5.2.5) — aucun corps de message en cellule (règle d'or #15), le contenu nettoyé du fil part déjà sur Drive au niveau du fil. */
function ingestNewMails(threadId: string, messages: GoogleAppsScript.Gmail.Schema.Message[]): number {
  const repo = mailsRepo();
  const known = new Set(repo.findAll().filter(m => m.threadId === threadId).map(m => m.gmailMessageId));

  const toInsert = messages
    .filter(m => !known.has(m.id!))
    .map(m => ({
      threadId,
      gmailMessageId: m.id!,
      expediteur: headerValue(m, 'From'),
      date: new Date(Number(m.internalDate)).toISOString(),
      hasAttachments: hasAttachments(m.payload),
      dateExtraction: new Date().toISOString()
    }));

  if (toInsert.length > 0) repo.insertMany(toInsert);
  return toInsert.length;
}

function headerValue(message: GoogleAppsScript.Gmail.Schema.Message, name: string): string {
  return (message.payload?.headers || []).find(h => h.name === name)?.value || '';
}

function hasAttachments(payload: GoogleAppsScript.Gmail.Schema.MessagePart | undefined): boolean {
  if (!payload) return false;
  if (payload.filename) return true;
  return (payload.parts || []).some(hasAttachments);
}

/**
 * Résout les expéditeurs/destinataires connus contre PERSONNES ; les non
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
    const personne = Referentiel.personneByEmail(email);
    return personne ? personne.code : `?${email}`;
  });
}
