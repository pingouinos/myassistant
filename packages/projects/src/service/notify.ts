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
    + m.footer.map(l => esc(l)).concat(m.help ? [`<a href="${esc(m.help)}" style="color:#626f86">Guide d'utilisation</a>`] : []).join('<br>')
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
}

/** Sujet et corps (texte et HTML), en français puis en anglais. */
// L'appli tourne avec le compte de chacun : Google demande, à la première
// ouverture, toutes les autorisations du manifeste, lecteurs compris.
const AUTH_FR = 'À la première ouverture, Google vous demande d\'autoriser MyAssistant-Projects à accéder à votre compte '
  + '(Drive et Sheets, Google Tasks, annuaire, envoi d\'e-mails). C\'est normal : l\'application s\'exécute avec votre propre compte '
  + 'et ne s\'en sert que pour les classeurs des projets, vos Google Tasks et ses propres e-mails. '
  + 'Acceptez ; si la page reste vide ensuite, rechargez-la une fois.';
const AUTH_EN = 'The first time you open it, Google asks you to allow MyAssistant-Projects to access your account '
  + '(Drive and Sheets, Google Tasks, directory, sending e-mail). This is expected: the app runs as you '
  + 'and only uses this for the project workbooks, your Google Tasks and its own e-mails. '
  + 'Accept; if the page stays blank afterwards, reload it once.';

export function invitationMessage(inv: Invitation): { subject: string; text: string; html: string } {
  const link = inv.appUrl ? inv.appUrl + (inv.appUrl.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(inv.projectCode) : '';
  const who = inv.byName || inv.by;
  const subject = `[MyAssistant] Accès au projet « ${inv.projectName} » / Access to project "${inv.projectName}"`;
  const fr = [
    'Bonjour,',
    `${who} vous donne accès au projet « ${inv.projectName} » (${inv.projectCode}) dans MyAssistant-Projects.`,
    'Votre rôle : ' + ROLE_FR[inv.role],
    link ? 'Ouvrir le projet : ' + link : '',
    'Le classeur Google Sheets du projet vous est partagé en même temps : passez de préférence par l\'application.',
    AUTH_FR
  ].filter(Boolean);
  const en = [
    'Hello,',
    `${who} added you to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`,
    'Your role: ' + ROLE_EN[inv.role],
    link ? 'Open the project: ' + link : '',
    'The project\'s Google Sheets workbook is shared with you too; please use the app rather than the sheet.',
    AUTH_EN
  ].filter(Boolean);
  const text = fr.join('\n\n') + '\n\n—\n\n' + en.join('\n\n');

  const color = ROLE_COLORS[inv.role];
  const roleLine = (name: string, detail: string) =>
    `<p style="margin:0 0 4px">${pill(name, color)} <span style="color:#44546f">${esc(detail.slice(detail.indexOf(':') + 1).trim())}</span></p>`;
  const body = `<p style="margin:0 0 12px">${esc(`${who} vous donne accès à ce projet dans MyAssistant-Projects :`)}</p>`
    + projectChip(inv.projectName, inv.projectCode, inv.projectColor || '')
    + roleLine(ROLE_NAME_FR[inv.role], ROLE_FR[inv.role])
    + (link ? button('Ouvrir le projet', link) : '')
    + `<p style="margin:12px 0 0;color:#626f86;font-size:13px">${esc('Le classeur Google Sheets du projet vous est partagé en même temps : passez de préférence par l\'application.')}</p>`
    + `<p style="margin:8px 0 0;color:#626f86;font-size:13px">${esc(AUTH_FR)}</p>`
    + `<div style="border-top:1px solid #ebecf0;margin:22px 0 16px"></div>`
    + `<div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#626f86;font-weight:bold;margin-bottom:6px">English</div>`
    + `<p style="margin:0 0 8px">${esc(`${who} gave you access to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`)}</p>`
    + roleLine(ROLE_NAME_EN[inv.role], ROLE_EN[inv.role])
    + (link ? `<p style="margin:10px 0 0"><a href="${esc(link)}" style="color:#0c66e4;font-weight:bold">Open the project →</a></p>` : '')
    + `<p style="margin:8px 0 0;color:#626f86;font-size:13px">${esc(AUTH_EN)}</p>`;
  const help = helpLink(inv.appUrl);
  const html = layout({
    eyebrow: 'Invitation',
    title: inv.projectName,
    body,
    footer: [`Envoyé depuis MyAssistant-Projects par ${who}.`],
    help
  });
  return { subject, text, html };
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
  try {
    const app = ScriptApp as unknown as {
      AuthMode: { FULL: unknown };
      AuthorizationStatus: { REQUIRED: unknown };
      getAuthorizationInfo(mode: unknown, scopes?: string[]): AuthInfoLike;
    };
    const info = app.getAuthorizationInfo(app.AuthMode.FULL, [MAIL_SCOPE]);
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
