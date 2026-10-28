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

export interface Invitation {
  to: string;
  projectCode: string;
  projectName: string;
  role: ProjectRole;
  /** Adresse de l'admin qui ajoute le membre ; l'e-mail part de son compte. */
  by: string;
  /** Adresse de l'appli (`…/exec`), vide hors webapp. */
  appUrl: string;
}

/** Sujet et corps (texte et HTML), en français puis en anglais. */
export function invitationMessage(inv: Invitation): { subject: string; text: string; html: string } {
  const link = inv.appUrl ? inv.appUrl + (inv.appUrl.indexOf('?') >= 0 ? '&' : '?') + 'projet=' + encodeURIComponent(inv.projectCode) : '';
  const subject = `[MyAssistant] Accès au projet « ${inv.projectName} » / Access to project "${inv.projectName}"`;
  const fr = [
    'Bonjour,',
    `${inv.by} vous donne accès au projet « ${inv.projectName} » (${inv.projectCode}) dans MyAssistant-Projects.`,
    'Votre rôle : ' + ROLE_FR[inv.role],
    link ? 'Ouvrir le projet : ' + link : '',
    'Le classeur Google Sheets du projet vous est partagé en même temps : passez de préférence par l\'application.'
  ].filter(Boolean);
  const en = [
    'Hello,',
    `${inv.by} added you to the project "${inv.projectName}" (${inv.projectCode}) in MyAssistant-Projects.`,
    'Your role: ' + ROLE_EN[inv.role],
    link ? 'Open the project: ' + link : '',
    'The project\'s Google Sheets workbook is shared with you too; please use the app rather than the sheet.'
  ].filter(Boolean);
  const text = fr.join('\n\n') + '\n\n—\n\n' + en.join('\n\n');
  const para = (lines: string[]) => lines.map(l => {
    if (link && l.endsWith(link)) {
      const label = l.slice(0, l.length - link.length).replace(/ : $|: $/, '');
      return `<p><a href="${esc(link)}" style="display:inline-block;padding:8px 14px;background:#0c66e4;color:#fff;border-radius:6px;text-decoration:none">${esc(label)}</a></p>`;
    }
    return `<p>${esc(l)}</p>`;
  }).join('');
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#172b4d">${para(fr)}<hr style="border:0;border-top:1px solid #dfe1e6;margin:18px 0">${para(en)}</div>`;
  return { subject, text, html };
}

/** Envoie l'invitation depuis le compte de l'admin connecté. */
export function sendInvitation(inv: Invitation): void {
  const m = invitationMessage(inv);
  MailApp.sendEmail({ to: inv.to, subject: m.subject, body: m.text, htmlBody: m.html, name: 'MyAssistant-Projects' });
}
