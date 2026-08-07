/**
 * Authentification Google pour les scripts Node de outillage (scripts/*.mjs)
 * — PAS pour le runtime déployé, qui reste 100% Apps Script (ARCHITECTURE.md
 * §1 : "pas de GCP" est une contrainte d'exécution, pas de tooling local).
 *
 * Un script Node qui parle aux API Sheets/Drive/Gmail a besoin d'un Client
 * ID OAuth "Application de bureau" — c'est le minimum incompressible, même
 * `clasp` en a un. Aucun service account, aucune donnée hébergée ailleurs
 * que sur le poste de l'utilisateur.
 *
 * Prérequis unique (une fois) :
 *   1. console.cloud.google.com > API et services > Identifiants
 *      > Créer des identifiants > ID client OAuth > Application de bureau.
 *   2. Exporter GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET, ou les
 *      écrire dans ~/.plm-toolkit/oauth-client.json : {"clientId":"...","clientSecret":"..."}.
 *   3. Premier lancement d'un script : une page Google s'ouvre (URL affichée
 *      dans le terminal si le navigateur ne s'ouvre pas automatiquement),
 *      le jeton obtenu est mis en cache dans ~/.plm-toolkit/token.json —
 *      les lancements suivants sont silencieux.
 */

import { google } from 'googleapis';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';

const CONFIG_DIR = path.join(os.homedir(), '.plm-toolkit');
const TOKEN_PATH = path.join(CONFIG_DIR, 'token.json');
const CLIENT_PATH = path.join(CONFIG_DIR, 'oauth-client.json');

function loadClientCredentials() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (clientId && clientSecret) return { clientId, clientSecret };

  if (fs.existsSync(CLIENT_PATH)) {
    const parsed = JSON.parse(fs.readFileSync(CLIENT_PATH, 'utf8'));
    if (parsed.clientId && parsed.clientSecret) return parsed;
  }

  throw new Error(
    `Identifiants OAuth introuvables. Définissez GOOGLE_OAUTH_CLIENT_ID/GOOGLE_OAUTH_CLIENT_SECRET, ` +
    `ou créez ${CLIENT_PATH} avec {"clientId":"...","clientSecret":"..."} — voir l'en-tête de ce fichier.`
  );
}

function loadCachedToken() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function saveCachedToken(token) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(token, null, 2), { mode: 0o600 });
}

function openInBrowser(url) {
  try {
    const platform = process.platform;
    const cmd = platform === 'darwin' ? 'open' : platform === 'win32' ? 'start' : 'xdg-open';
    execSync(`${cmd} "${url}"`, { stdio: 'ignore' });
  } catch {
    // pas grave : l'URL est affichée dans le terminal de toute façon.
  }
}

/** Flux "loopback" (RFC 8252) : port local éphémère, aucune préinscription d'URI de redirection nécessaire pour un client "Application de bureau". */
function runLocalConsentFlow(oAuth2Client, scopes) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname !== '/oauth2callback') {
          res.writeHead(404).end();
          return;
        }
        const code = url.searchParams.get('code');
        const error = url.searchParams.get('error');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(error ? `<h1>Échec : ${error}</h1>` : '<h1>Authentification réussie, vous pouvez fermer cet onglet.</h1>');
        server.close();

        if (error) {
          reject(new Error(`OAuth consent denied or failed: ${error}`));
          return;
        }
        const { tokens } = await oAuth2Client.getToken({
          code,
          redirect_uri: oAuth2Client.redirectUri
        });
        resolve(tokens);
      } catch (e) {
        reject(e);
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      oAuth2Client.redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
      const authUrl = oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
        redirect_uri: oAuth2Client.redirectUri,
        prompt: 'consent'
      });
      console.log('\nOuvrez ce lien pour autoriser plm-toolkit (ou attendez l\'ouverture automatique du navigateur) :\n');
      console.log(authUrl + '\n');
      openInBrowser(authUrl);
    });
  });
}

/**
 * Retourne un client OAuth2 authentifié pour les scopes demandés — depuis
 * le cache disque si présent, sinon via un flux de consentement local.
 * @param {string[]} scopes
 */
export async function getAuthorizedClient(scopes) {
  const { clientId, clientSecret } = loadClientCredentials();
  const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret);

  const cachedToken = loadCachedToken();
  if (cachedToken) {
    oAuth2Client.setCredentials(cachedToken);
    return oAuth2Client;
  }

  const token = await runLocalConsentFlow(oAuth2Client, scopes);
  oAuth2Client.setCredentials(token);
  saveCachedToken(token);
  return oAuth2Client;
}

export const SCOPES = {
  SHEETS: ['https://www.googleapis.com/auth/spreadsheets'],
  DRIVE: ['https://www.googleapis.com/auth/drive'],
  GMAIL_LABELS: ['https://www.googleapis.com/auth/gmail.labels'],
  DOCS_READONLY: ['https://www.googleapis.com/auth/documents.readonly']
};
