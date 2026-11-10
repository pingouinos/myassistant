/**
 * Partages Drive sans l'e-mail générique de Google, et e-mail d'invitation
 * propre à l'app quand un administrateur ajoute un membre (et le veut).
 *
 * Le partage silencieux passe par le service avancé Drive (v3), à ajouter dans
 * l'éditeur Apps Script (Services › Drive API). Sans lui, on retombe sur
 * DriveApp, qui partage aussi mais laisse Google envoyer son e-mail.
 */

import { ProjectRole } from '../model/access';

interface DriveV3 {
  Permissions: {
    create(resource: { type: string; role: string; emailAddress: string }, fileId: string,
      options: { sendNotificationEmail: boolean; supportsAllDrives: boolean }): unknown;
  };
}

function driveService(): DriveV3 | null {
  const d = (globalThis as { Drive?: DriveV3 }).Drive;
  return d && d.Permissions && typeof d.Permissions.create === 'function' ? d : null;
}

/** Partage `fileId` avec `email`, en lecture ou en écriture, sans e-mail de Google. */
export function shareSilently(fileId: string, email: string, access: 'reader' | 'writer'): void {
  const drive = driveService();
  if (drive) {
    drive.Permissions.create({ type: 'user', role: access, emailAddress: email }, fileId,
      { sendNotificationEmail: false, supportsAllDrives: true });
    return;
  }
  const file = DriveApp.getFileById(fileId);
  if (access === 'writer') file.addEditor(email);
  else file.addViewer(email);
}

const ROLE_FR: Record<ProjectRole, string> = {
  admin: 'Administrateur : gérer les membres et réglages du projet, et modifier ses cartes.',
  editor: 'Éditeur : créer et modifier les cartes du projet.',
  viewer: 'Lecteur : consulter le projet (Kanban, Gantt, graphe), sans rien modifier.'
};
const ROLE_EN: Record<ProjectRole, string> = {
  admin: 'Admin: manage the project\'s members and settings, and edit its cards.',
  editor: 'Editor: create and edit the project\'s cards.',
  viewer: 'Viewer: browse the project (Kanban, Gantt, graph) without changing anything.'
};

const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

// --- Mise en page des e-mails ---------------------------------------------------
// Tableaux et styles en ligne : c'est ce que Gmail et Outlook affichent fidèlement
// (pas de <style>, pas de SVG). Mêmes couleurs que l'appli (bleu #0c66e4 → violet #5e4db2).

const DEFAULT_COLOR = '#0c66e4';
const safeColor = (c: string): string => (/^#[0-9a-f]{6}$/i.test(String(c || '').trim()) ? String(c).trim() : DEFAULT_COLOR);

/** Pastille du projet : point de sa couleur, nom, code. */
function projectChip(name: string, code: string, color: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:4px 0 16px"><tr>`
    + `<td style="background:#f1f2f4;border-radius:16px;padding:6px 12px;font-size:13px;color:#172b4d">`
    + `<span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${safeColor(color)};margin-right:6px;vertical-align:middle"></span>`
    + `<b style="vertical-align:middle">${esc(name)}</b> <span style="color:#626f86;vertical-align:middle">· ${esc(code)}</span></td></tr></table>`;
}

function pill(text: string, color: string): string {
  return `<span style="display:inline-block;padding:3px 10px;border-radius:12px;background:${color}1f;color:${color};font-size:12px;font-weight:bold">${esc(text)}</span>`;
}

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 6px"><tr>`
    + `<td style="border-radius:8px;background:#0c66e4"><a href="${esc(href)}" style="display:inline-block;padding:11px 22px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;border-radius:8px">${esc(label)}</a></td></tr></table>`;
}

interface MailLayout {
  /** Petit titre en capitales au-dessus du titre. */
  eyebrow: string;
  title: string;
  /** Corps HTML déjà échappé. */
  body: string;
  /** Bas de page (texte simple), une ligne par entrée. */
  footer: string[];
  /** Lien vers le guide (`?page=aide`), vide hors webapp. */
  help: string;
}

function layout(m: MailLayout): string {
  return `<div style="margin:0;padding:24px 12px;background:#f4f5f7">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;border-collapse:separate;font-family:Arial,Helvetica,sans-serif;color:#172b4d">`
    + `<tr><td style="background:#0c66e4;background-image:linear-gradient(135deg,#0c66e4 0%,#5e4db2 100%);border-radius:12px 12px 0 0;padding:16px 24px;color:#ffffff;font-size:16px;font-weight:bold">`
    + `<span style="display:inline-block;width:18px;height:18px;border:2px solid #ffffff;border-radius:4px;vertical-align:middle;margin-right:8px"></span>`
    + `<span style="vertical-align:middle">MyAssistant</span> <span style="vertical-align:middle;font-weight:normal;opacity:0.8">· Projects</span></td></tr>`
    + `<tr><td style="background:#ffffff;padding:24px;font-size:14px;line-height:1.5">`
    + `<div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold">${esc(m.eyebrow)}</div>`
    + `<div style="font-size:20px;font-weight:bold;margin:4px 0 12px">${esc(m.title)}</div>`
    + m.body
    + `</td></tr>`
    + `<tr><td style="background:#ffffff;border-top:1px solid #ebecf0;border-radius:0 0 12px 12px;padding:14px 24px;font-size:12px;color:#626f86;line-height:1.5">`
    + m.footer.map(l => esc(l)).concat(m.help ? [`<a href="${esc(m.help)}" style="color:#626f86">Guide d'utilisation · User guide</a>`] : []).join('<br>')
    + `</td></tr></table></div>`;
}

const ROLE_COLORS: Record<ProjectRole, string> = { admin: '#ae2e24', editor: '#0c66e4', viewer: '#216e4e' };
const ROLE_NAME_FR: Record<ProjectRole, string> = { admin: 'Administrateur', editor: 'Éditeur', viewer: 'Lecteur' };
const ROLE_NAME_EN: Record<ProjectRole, string> = { admin: 'Admin', editor: 'Editor', viewer: 'Viewer' };

/** `…/exec?page=aide`, vide hors webapp. */
const helpLink = (appUrl: string): string => (appUrl ? appUrl + (appUrl.indexOf('?') >= 0 ? '&' : '?') + 'page=aide' : '');

export interface Invitation {
  to: string;
  projectCode: string;
  projectName: string;
  role: ProjectRole;
  /** Adresse de l'admin qui ajoute le membre ; l'e-mail part de son compte. */
  by: string;
  /** Son nom (onglet Users), à défaut son adresse. */
  byName?: string;
  /** Couleur du projet (#rrggbb), pour la pastille. */
  projectColor?: string;
  /** Adresse de l'appli (`…/exec`), vide hors webapp. */
  appUrl: string;
  /** La personne a déjà ouvert l'appli : mail court, sans les étapes de première ouverture. */
  returning?: boolean;
}

// L'appli tourne avec le compte de chacun : Google demande, à la première
// ouverture, toutes les autorisations du manifeste, lecteurs compris.
const AUTH_FR = 'Google vous demande d\'autoriser MyAssistant-Projects à accéder à votre compte '
  + '(Drive et Sheets, Google Tasks, annuaire, envoi d\'e-mails). C\'est normal : l\'application s\'exécute avec votre propre compte '
  + 'et ne s\'en sert que pour les classeurs des projets, vos Google Tasks et ses propres e-mails. Acceptez.';
const AUTH_EN = 'Google asks you to allow MyAssistant-Projects to access your account '
  + '(Drive and Sheets, Google Tasks, directory, sending e-mail). This is expected: the app runs as you '
  + 'and only uses this for the project workbooks, your Google Tasks and its own e-mails. Accept.';

/** Les trois étapes de la première ouverture. */
const STEPS_FR = [
  'Cliquez sur « Ouvrir le projet », puis ajoutez la page à vos favoris : c\'est la même adresse pour tous vos projets.',
  AUTH_FR,
  'Si la page reste blanche ensuite, rechargez-la une fois.'
];
const STEPS_EN = [
  'Click "Open the project", then bookmark the page: it is the same address for all your projects.',
  AUTH_EN,
  'If the page stays blank afterwards, reload it once.'
];

/** Premiers pas selon le rôle : un lecteur n'a pas la synchro Google Tasks. */
const firstStepsFr = (role: ProjectRole): string[] => [
  'Le bouton « ? » en haut à droite ouvre le guide d\'utilisation.',
  ...(role === 'viewer' ? [] : ['Le bouton « Google Tasks » envoie les cartes qu\'on vous confie dans vos Google Tasks, et ramène ce que vous y cochez.'])
];
const firstStepsEn = (role: ProjectRole): string[] => [
  'The "?" button at the top right opens the user guide; your avatar menu switches the language (FR / EN).',
  ...(role === 'viewer' ? [] : ['The "Google Tasks" button sends the cards handed to you to your Google Tasks, and brings back what you tick there.'])
];

const SHEET_FR = 'Le classeur Google Sheets du projet vous est aussi partagé. Ne le modifiez pas à la main, cela peut casser le projet : passez par l\'application.';
const SHEET_EN = 'The project\'s Google Sheets workbook is shared with you too. Don\'t edit it by hand, that can break the project: use the app.';
const REPLY_FR = 'Un message d\'erreur ou une question ? Répondez simplement à ce mail.';
const REPLY_EN = 'An error message or a question? Just reply to this e-mail.';

/** Liste numérotée (ou à puces) en tableaux : Outlook rend mal les marges des <ol>. */
function list(items: string[], numbered: boolean): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 0;border-collapse:collapse">`
    + items.map((t, i) => `<tr><td style="vertical-align:top;padding:5px 10px 4px 0;font-size:14px">`
      + (numbered
        ? `<span style="display:inline-block;width:20px;height:20px;line-height:20px;border-radius:10px;background:#0c66e4;color:#ffffff;font-size:12px;font-weight:bold;text-align:center">${i + 1}</span>`
        : `<span style="color:#626f86">•</span>`)
      + `</td><td style="padding:4px 0;color:#172b4d;font-size:14px;line-height:1.5">${esc(t)}</td></tr>`).join('')
    + `</table>`;
}

const heading = (text: string, top = 18): string =>
  `<div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold;margin:${top}px 0 2px">${esc(text)}</div>`;
const note = (text: string, top = 12): string => `<p style="margin:${top}px 0 0;color:#626f86;font-size:13px">${esc(text)}</p>`;

/**
 * Sujet et corps (texte et HTML), en français puis en anglais.
 * Première invitation : les étapes de la première ouverture et les premiers pas.
 * Personne qui a déjà ouvert l'appli (`returning`) : seulement le projet, le rôle et le lien.
 */
export function invitationMessage(inv: Invitation): { subject: string; text: string; html: string } {
  const link = inv.appUrl ? inv.appUrl + (inv.appUrl.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(inv.projectCode) : '';
  const who = inv.byName || inv.by;
  const first = !inv.returning;
  const subject = `[MyAssistant] Accès au projet « ${inv.projectName} » / Access to project "${inv.projectName}"`;
  const numbered = (items: string[]) => items.map((t, i) => `${i + 1}. ${t}`).join('\n');
  const bullets = (items: string[]) => items.map(t => '- ' + t).join('\n');
  const fr = [
    'Bonjour,',
    `${who} vous donne accès au projet « ${inv.projectName} » (${inv.projectCode}) dans MyAssistant-Projects.`,
    'Votre rôle : ' + ROLE_FR[inv.role],
    link ? 'Ouvrir le projet : ' + link : '',
    first ? 'Pour la première ouverture :\n' + numbered(STEPS_FR) : '',
    first ? 'Ensuite :\n' + bullets(firstStepsFr(inv.role)) : '',
    first ? SHEET_FR : '',
    REPLY_FR
  ].filter(Boolean);
  const en = [
    'Hello,',
    `${who} added you to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`,
    'Your role: ' + ROLE_EN[inv.role],
    link ? 'Open the project: ' + link : '',
    first ? 'The first time you open it:\n' + numbered(STEPS_EN) : '',
    first ? 'Then:\n' + bullets(firstStepsEn(inv.role)) : '',
    first ? SHEET_EN : '',
    REPLY_EN
  ].filter(Boolean);
  const text = fr.join('\n\n') + '\n\n—\n\n' + en.join('\n\n');

  const color = ROLE_COLORS[inv.role];
  const roleLine = (name: string, detail: string) =>
    `<p style="margin:0 0 4px">${pill(name, color)} <span style="color:#44546f">${esc(detail.slice(detail.indexOf(':') + 1).trim())}</span></p>`;
  const body = `<p style="margin:0 0 12px">${esc(`${who} vous donne accès à ce projet dans MyAssistant-Projects :`)}</p>`
    + projectChip(inv.projectName, inv.projectCode, inv.projectColor || '')
    + roleLine(ROLE_NAME_FR[inv.role], ROLE_FR[inv.role])
    + (first ? heading('Première ouverture') + list(STEPS_FR, true) : '')
    + (link ? button('Ouvrir le projet', link) : '')
    + (first ? heading('Ensuite', 14) + list(firstStepsFr(inv.role), false) + note(SHEET_FR) : '')
    + note(REPLY_FR, first ? 8 : 12)
    + `<div style="border-top:1px solid #ebecf0;margin:22px 0 16px"></div>`
    + `<div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold;margin-bottom:6px">English</div>`
    + `<p style="margin:0 0 8px">${esc(`${who} gave you access to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`)}</p>`
    + roleLine(ROLE_NAME_EN[inv.role], ROLE_EN[inv.role])
    + (link ? `<p style="margin:10px 0 0"><a href="${esc(link)}" style="color:#0c66e4;font-weight:bold">Open the project →</a></p>` : '')
    + (first ? heading('First time') + list(STEPS_EN, true) + heading('Then', 14) + list(firstStepsEn(inv.role), false) + note(SHEET_EN) : '')
    + note(REPLY_EN, first ? 8 : 12);
  const help = helpLink(inv.appUrl);
  const html = layout({
    eyebrow: first ? 'Invitation' : 'Nouveau projet · New project',
    title: inv.projectName,
    body,
    footer: [`Envoyé depuis MyAssistant-Projects par ${who}.`],
    help
  });
  return { subject, text, html };
}

// --- Première ouverture ---------------------------------------------------------
// Retenu dans les propriétés du script (partagées) : l'admin qui ajoute un membre
// sait ainsi s'il lui faut le mail complet ou la version courte.

const OPENED_PREFIX = 'opened:';

/** Note que `email` a ouvert l'appli, une fois pour toutes. Ne lève jamais. */
export function markAppOpened(email: string): void {
  try {
    const props = PropertiesService.getScriptProperties();
    const key = OPENED_PREFIX + String(email || '').trim().toLowerCase();
    if (key !== OPENED_PREFIX && !props.getProperty(key)) props.setProperty(key, new Date().toISOString());
  } catch {
    // Sans propriétés, la personne recevra simplement le mail complet.
  }
}

/** `email` a-t-il déjà ouvert l'appli ? Dans le doute, non (mail complet). */
export function hasOpenedApp(email: string): boolean {
  try {
    return !!PropertiesService.getScriptProperties().getProperty(OPENED_PREFIX + String(email || '').trim().toLowerCase());
  } catch {
    return false;
  }
}

// --- Autorisation d'envoyer des e-mails -----------------------------------------
// L'appli tourne avec le compte de chaque utilisateur : l'envoi d'e-mails
// (scope script.send_mail) demande son accord à lui. L'écran de consentement de
// la webapp peut le laisser de côté (consentement granulaire, scope ajouté
// après coup) : on le détecte et on renvoie le lien qui ouvre l'écran Google,
// valable pour n'importe quel utilisateur, éditeur du script ou non.

export const MAIL_SCOPE = 'https://www.googleapis.com/auth/script.send_mail';
/** Repère, dans le message d'erreur, du lien d'autorisation que l'interface transforme en bouton. */
export const MAIL_AUTH_TAG = 'mail-auth';
export const MAIL_AUTH_MESSAGE = 'Ton compte n\'a pas encore autorisé MyAssistant à envoyer des e-mails. '
  + 'Clique sur « Autoriser l\'envoi d\'e-mails », accepte l\'écran Google, puis recommence.';

interface AuthInfoLike {
  getAuthorizationStatus(): unknown;
  getAuthorizationUrl(): string | null;
}

/** Lien d'autorisation si l'envoi d'e-mails n'est pas encore accordé, '' sinon (ou si on ne sait pas). */
export function mailAuthorizationUrl(): string {
  return authorizationUrl([MAIL_SCOPE]);
}

/** Lire et modifier les classeurs : sans ces deux accès, aucun projet ne s'ouvre. */
export const DATA_SCOPES = ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive'];

/**
 * Lien d'autorisation si l'un de ces accès n'est pas accordé, '' sinon (ou si on ne sait pas).
 * L'écran de Google laisse décocher chaque accès : un compte peut avoir ouvert
 * l'appli sans avoir accordé les classeurs, et Google ne le redemande plus.
 */
export function authorizationUrl(scopes: string[]): string {
  try {
    const app = ScriptApp as unknown as {
      AuthMode: { FULL: unknown };
      AuthorizationStatus: { REQUIRED: unknown };
      getAuthorizationInfo(mode: unknown, scopes?: string[]): AuthInfoLike;
    };
    const info = app.getAuthorizationInfo(app.AuthMode.FULL, scopes);
    if (info.getAuthorizationStatus() !== app.AuthorizationStatus.REQUIRED) return '';
    return info.getAuthorizationUrl() || '';
  } catch {
    return '';
  }
}

/** Erreur de MailApp due au consentement manquant (message de Google, en français ou en anglais). */
export function isMailAuthError(e: unknown): boolean {
  const msg = String((e && (e as Error).message) || e || '');
  return msg.indexOf('script.send_mail') >= 0;
}

/** Lien d'autorisation à joindre à une erreur : celui de Google, sinon l'adresse de l'appli. */
function authLink(fallback: string): string {
  let url = mailAuthorizationUrl();
  if (!url) {
    try {
      const app = ScriptApp as unknown as { AuthMode: { FULL: unknown }; getAuthorizationInfo(mode: unknown): AuthInfoLike };
      url = app.getAuthorizationInfo(app.AuthMode.FULL).getAuthorizationUrl() || '';
    } catch {
      url = '';
    }
  }
  return url || fallback;
}

/** Erreur lisible, avec le lien que l'interface affiche en bouton : `… [mail-auth:URL]`. */
export function mailAuthError(fallbackUrl: string): Error {
  return new Error(`${MAIL_AUTH_MESSAGE} [${MAIL_AUTH_TAG}:${authLink(fallbackUrl)}]`);
}

/** Lève l'erreur lisible si l'envoi d'e-mails n'est pas autorisé, avant de toucher aux données. */
export function requireMailAuthorization(): void {
  const url = mailAuthorizationUrl();
  if (url) throw new Error(`${MAIL_AUTH_MESSAGE} [${MAIL_AUTH_TAG}:${url}]`);
}

/** Envoie l'invitation depuis le compte de l'admin connecté. */
export function sendInvitation(inv: Invitation): void {
  const m = invitationMessage(inv);
  MailApp.sendEmail({ to: inv.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'MyAssistant-Projects' });
}

// --- Carte confiée à quelqu'un ------------------------------------------------
// L'API Google Tasks ne sait pas assigner une tâche à une autre personne : quand
// quelqu'un d'autre que soi devient responsable d'une carte, il reçoit un e-mail.

export interface Assignment {
  to: string;
  /** Nom (ou adresse) de qui confie la carte ; l'e-mail part de son compte. */
  byName: string;
  projectCode: string;
  projectName: string;
  taskId: string;
  title: string;
  /** Échéance ISO (aaaa-mm-jj), vide s'il n'y en a pas. */
  due: string;
  appUrl: string;
  /** Le destinataire peut-il ouvrir le projet ? Sinon l'e-mail le lui dit. */
  hasAccess: boolean;
  /** Couleur du projet (#rrggbb), pour la pastille. */
  projectColor?: string;
}

/** Lien direct vers une carte : `…/exec?projet=CODE&carte=ID`, vide hors webapp. */
export function cardLink(appUrl: string, projectCode: string, taskId: string): string {
  if (!appUrl) return '';
  return appUrl + (appUrl.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(projectCode) + '&carte=' + encodeURIComponent(taskId);
}

const frDate = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

/** Sujet et corps (texte et HTML), en français. */
export function assignmentMessage(a: Assignment): { subject: string; text: string; html: string } {
  const link = cardLink(a.appUrl, a.projectCode, a.taskId);
  const due = frDate(a.due);
  const subject = `[MyAssistant] ${a.byName} vous a confié « ${a.title} »`;
  const lines = [
    'Bonjour,',
    `${a.byName} vous a confié la carte « ${a.title} » du projet « ${a.projectName} » (${a.projectCode}).`,
    due ? 'Échéance : ' + due : 'Pas d\'échéance pour l\'instant.',
    a.hasAccess ? '' : `Vous n'êtes pas encore membre de ce projet : demandez l'accès à ${a.byName} ou à un administrateur.`
  ].filter(Boolean);
  const text = lines.join('\n\n') + (link ? '\n\nOuvrir la carte : ' + link : '');
  const body = `<p style="margin:0 0 12px">${esc(`${a.byName} vous a confié cette carte du projet :`)}</p>`
    + projectChip(a.projectName, a.projectCode, a.projectColor || '')
    + `<p style="margin:0">${due ? pill('Échéance ' + due, '#a54800') : pill('Pas d\'échéance', '#626f86')}</p>`
    + (a.hasAccess ? '' : `<p style="margin:14px 0 0;padding:10px 12px;background:#fff7d6;border-radius:6px;color:#7f5f01">${esc(`Vous n'êtes pas encore membre de ce projet : demandez l'accès à ${a.byName} ou à un administrateur.`)}</p>`)
    + (link ? button('Ouvrir la carte', link) : '');
  const help = helpLink(a.appUrl);
  const html = layout({
    eyebrow: 'Carte confiée',
    title: a.title,
    body,
    footer: [`Envoyé depuis MyAssistant-Projects par ${a.byName}.`
      + (a.hasAccess ? ' La carte apparaîtra aussi dans votre Google Tasks quand vous synchroniserez.' : '')],
    help
  });
  return { subject, text, html };
}

/** Envoie l'e-mail depuis le compte de la personne connectée. */
export function sendAssignment(a: Assignment): void {
  const m = assignmentMessage(a);
  MailApp.sendEmail({ to: a.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'MyAssistant-Projects' });
}

// --- Carte terminée : e-mail aux observateurs -----------------------------------

export interface CompletedCard {
  taskId: string;
  title: string;
  /** Dernier commentaire de la carte, vide s'il n'y en a pas. */
  lastComment: string;
  lastCommentBy: string;
}

export interface Completion {
  to: string;
  /** Nom (ou adresse) de qui a terminé les cartes ; l'e-mail part de son compte. */
  byName: string;
  projectCode: string;
  projectName: string;
  projectColor?: string;
  /** Cartes terminées d'un même geste que suit le destinataire (une seule le plus souvent). */
  cards: CompletedCard[];
  appUrl: string;
  /** Le destinataire peut-il ouvrir le projet ? Sinon l'e-mail le lui dit. */
  hasAccess: boolean;
}

/** Commentaire trop long : coupé, l'e-mail n'est qu'un aperçu. */
const COMMENT_MAX = 400;
const clip = (s: string): string => (s.length > COMMENT_MAX ? s.slice(0, COMMENT_MAX - 1).trimEnd() + '…' : s);

/** Sujet et corps (texte et HTML), en français, comme « Carte confiée ». */
export function completionMessage(c: Completion): { subject: string; text: string; html: string } {
  const one = c.cards.length === 1;
  const subject = one
    ? `[MyAssistant] « ${c.cards[0].title} » est terminée`
    : `[MyAssistant] ${c.cards.length} cartes terminées dans « ${c.projectName} »`;
  const noAccess = `Vous n'êtes pas membre de ce projet : demandez l'accès à ${c.byName} ou à un administrateur pour ouvrir les cartes.`;
  const cardText = (k: CompletedCard): string => {
    const link = cardLink(c.appUrl, c.projectCode, k.taskId);
    return [
      one ? '' : `• ${k.title}`,
      k.lastComment ? `Dernier commentaire${k.lastCommentBy ? ' de ' + k.lastCommentBy : ''} : ${clip(k.lastComment)}` : '',
      link && c.hasAccess ? 'Ouvrir la carte : ' + link : ''
    ].filter(Boolean).join('\n');
  };
  const intro = one
    ? `${c.byName} a terminé la carte « ${c.cards[0].title} » du projet « ${c.projectName} » (${c.projectCode}), que vous suivez.`
    : `${c.byName} a terminé ${c.cards.length} cartes que vous suivez dans le projet « ${c.projectName} » (${c.projectCode}).`;
  const text = ['Bonjour,', intro, ...c.cards.map(cardText), c.hasAccess ? '' : noAccess].filter(Boolean).join('\n\n');
  const cardHtml = (k: CompletedCard): string => {
    const link = cardLink(c.appUrl, c.projectCode, k.taskId);
    const title = one ? '' : `<div style="font-weight:bold;margin:0 0 4px">${pill('Terminée', '#216e4e')} ${esc(k.title)}</div>`;
    const comment = k.lastComment
      ? `<div style="margin:6px 0 0;padding:8px 12px;border-left:3px solid #dcdfe4;color:#44546f;white-space:pre-wrap">${esc(clip(k.lastComment))}`
        + (k.lastCommentBy ? `<div style="margin-top:4px;font-size:12px;color:#626f86">— ${esc(k.lastCommentBy)}</div>` : '') + `</div>`
      : '';
    const open = link && c.hasAccess ? (one ? button('Ouvrir la carte', link) : `<div style="margin:6px 0 0"><a href="${esc(link)}" style="color:#0c66e4">Ouvrir la carte</a></div>`) : '';
    return `<div style="margin:0 0 14px">${title}${comment}${open}</div>`;
  };
  const body = `<p style="margin:0 0 12px">${esc(one ? `${c.byName} a terminé cette carte du projet, que vous suivez :` : intro)}</p>`
    + projectChip(c.projectName, c.projectCode, c.projectColor || '')
    + (one ? `<p style="margin:0 0 8px">${pill('Terminée', '#216e4e')}</p>` : '')
    + c.cards.map(cardHtml).join('')
    + (c.hasAccess ? '' : `<p style="margin:14px 0 0;padding:10px 12px;background:#fff7d6;border-radius:6px;color:#7f5f01">${esc(noAccess)}</p>`);
  const html = layout({
    eyebrow: one ? 'Carte terminée' : 'Cartes terminées',
    title: one ? c.cards[0].title : c.projectName,
    body,
    footer: [`Envoyé depuis MyAssistant-Projects par ${c.byName}, parce que vous êtes observateur de ${one ? 'cette carte' : 'ces cartes'}.`],
    help: helpLink(c.appUrl)
  });
  return { subject, text, html };
}

/** Envoie l'e-mail depuis le compte de la personne connectée (ou de la synchro qui a clos les cartes). */
export function sendCompletion(c: Completion): void {
  const m = completionMessage(c);
  MailApp.sendEmail({ to: c.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'MyAssistant-Projects' });
}
