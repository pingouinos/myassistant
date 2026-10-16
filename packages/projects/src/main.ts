/**
 * Point d'entrée du module `projects` : backlog et planning fusionnés en une
 * seule liste de tâches par projet (DECISIONS.md D-030). Il remplacera
 * `backlog` et `planner` une fois les données migrées.
 * Toute fonction exportée ici doit être répercutée dans le `footer` de build.mjs.
 */

// @ts-ignore -- loader "text" (esbuild), voir build.mjs
import pageHtml from './ui/index.html';
// @ts-ignore
import pageJs from './ui/client.js';
import {
  ProjectInfo, ProjectInput, SessionInfo,
  createProject, deleteMember, getProject, install, listUsers, saveMember, saveUser, session
} from './service/workspace';
import { AppUser, Member, MemberInput, UserInput } from './model/access';

declare const BUILD_INFO: { sha: string; date: string };

/** `?projet=<code>` ouvre directement ce projet ; les droits sont vérifiés au premier appel. */
export function doGet(e?: GoogleAppsScript.Events.DoGet): GoogleAppsScript.HTML.HtmlOutput {
  const params = (e && e.parameter) || {};
  const boot = {
    build: BUILD_INFO.sha,
    appUrl: ScriptApp.getService().getUrl(),
    project: String(params.projet || params.project || '')
  };
  // `<` échappé : la valeur vient de l'URL et finit dans un <script>.
  const page = String(pageHtml)
    .replace('/*__BOOT__*/', () => 'var BOOT = ' + JSON.stringify(boot).replace(/</g, '\\u003c') + ';')
    .replace('/*__JS__*/', () => String(pageJs));
  return HtmlService.createHtmlOutput(page)
    .setTitle('MyAssistant-Projects')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

export const api = {
  getSession(): SessionInfo {
    return session();
  },
  install(): SessionInfo {
    return install();
  },
  getProject(code: string): ProjectInfo {
    return getProject(code);
  },
  createProject(input: ProjectInput): ProjectInfo {
    return createProject(input);
  },
  saveMember(code: string, input: MemberInput): Member[] {
    return saveMember(code, input);
  },
  deleteMember(code: string, email: string): Member[] {
    return deleteMember(code, email);
  },
  listUsers(): AppUser[] {
    return listUsers();
  },
  saveUser(input: UserInput): AppUser[] {
    return saveUser(input);
  }
};
