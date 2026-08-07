  // ============================================================================
  // 🤖 ASSISTANT PMO & GÉNÉRATEUR DE CONTEXTE GEMINI (Version Unifiée)
  // ============================================================================

  const CONFIG = {
    ONGLET_DOCS: 'Documents',
    ONGLET_EMAILS: 'Emails',
    ONGLET_AGENDA: 'Agenda',

    // Fenêtre d'anticipation de l'agenda (en jours)
    DAYS_AHEAD_CALENDAR: 14,

    MAX_EXECUTION_TIME: 4.5 * 60 * 1000 // Limite de 4.5 min avant pause
  };

  // ============================================================================
  // 🔧 FONCTIONS UTILITAIRES & NETTOYAGE DE TEXTE
  // ============================================================================

  function getHeaderMap(sheet) {
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const map = {};

    headers.forEach((header, index) => {
      if (header) {
        const cleanHeader = header.toString().toLowerCase().trim();
        map[cleanHeader] = index;
      }
    });

    return map;
  }

  /**
  * Nettoie le texte brut extrait des documents (Slides, PDF, Docs)
  * Élimine les pictogrammes parasites (ex: �), les espaces multiples et les sauts de ligne excessifs.
  */
  function cleanExtractedText(rawText) {
    if (!rawText) return '';

    let cleaned = rawText
      // 1. Supprime les caractères spéciaux/pictogrammes Unicode parasites (Private Use Area E000-F8FF)
      .replace(/[\uE000-\uF8FF]/g, '')
      // 2. Remplace les espaces insécables (\u00a0) par des espaces classiques
      .replace(/\u00a0/g, ' ')
      // 3. Réduit les espaces multiples ou tabulations sur une même ligne
      .replace(/[ \t]{2,}/g, ' ')
      // 4. Supprime les lignes ne contenant que des espaces
      .replace(/^\s*[\r\n]/gm, '')
      // 5. Limite les sauts de ligne consécutifs à 2 maximum
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return cleaned;
  }

  // ============================================================================
  // 1. MENUS ET DÉCLENCHEURS (UI & CRON)
  // ============================================================================

  function onOpen() {
    SpreadsheetApp.getUi()
      .createMenu('🤖 Parsing PMO')
      .addItem('⬇️ Lancer l\'extraction manuelle (Docs + Emails)', 'processAllSheets')
      .addItem('💾 Générer les fichiers Markdown (.md)', 'generateMarkdownFileUI')
      .addSeparator()
      .addItem('⏱️ Activer la mise à jour auto (Toutes les 15 min)', 'setup15MinCron')
      .addItem('🚫 Désactiver la mise à jour auto', 'stopCron')
      .addSeparator()
      .addItem('🗂️ Créer les onglets manquants (Documents/Emails/Agenda)', 'setupRagSheetsUI')
      .addItem('🔽 Mettre à jour les listes déroulantes (Projet/Thème/Sous-thème)', 'refreshRegistryValidationUI')
      .addToUi();
  }

  function setup15MinCron() {
    stopCron();
    ScriptApp.newTrigger('runFullPipeline')
      .timeBased()
      .everyMinutes(15)
      .create();
    SpreadsheetApp.getUi().alert(
      '✅ Cron Activé !',
      'Le script mettra à jour les fichiers Markdown en arrière-plan toutes les 15 minutes.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  }

  function stopCron() {
    const triggers = ScriptApp.getProjectTriggers();
    triggers.forEach(trigger => {
      if (
        trigger.getHandlerFunction() === 'runFullPipeline' ||
        trigger.getHandlerFunction() === 'processAllSheets'
      ) {
        ScriptApp.deleteTrigger(trigger);
      }
    });
    SpreadsheetApp.getUi().alert(
      '🔴 Cron Désactivé',
      'Les mises à jour automatiques sont arrêtées.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  }

  function runFullPipeline() {
    const startTime = Date.now();
    processDocuments(startTime, true);
    processEmails(startTime, true);
    generateMarkdownFile(true);
  }

  // ============================================================================
  // 2. MOTEURS D'EXTRACTION (DOCS & EMAILS)
  // ============================================================================

  function processAllSheets() {
    const startTime = Date.now();
    const statusDocs = processDocuments(startTime, false);
    if (statusDocs === 'TIMEOUT') return;

    const statusEmails = processEmails(startTime, false);
    if (statusEmails === 'TIMEOUT') return;

    SpreadsheetApp.getUi().alert(
      '✅ Extraction terminée !',
      'Les documents et flux Gmail sont à jour.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  }

  function processDocuments(startTime, isBackground = false) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.ONGLET_DOCS);
    if (!sheet) return 'OK';

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return 'OK';

    const headers = getHeaderMap(sheet);

    const colProjet = headers['project name'] ?? headers['project'] ?? headers['projet'];
    const colParsing = headers['parsing mod'] ?? headers['parsing mode'] ?? headers['parsing'];
    const colFichier = headers['file url'] ?? headers['url fichier'] ?? headers['fichier'] ?? headers['url'] ?? headers['link'];
    const colNom = headers['file name'] ?? headers['nom du fichier'] ?? headers['filename'] ?? headers['name'];
    const colContenu = headers['content'] ?? headers['extracted content'] ?? headers['contenu'] ?? headers['contenu extrait'];
    const colStatut = headers['status'] ?? headers['statut'];
    const colSousTheme = headers['sub theme'] ?? headers['subtheme'] ?? headers['sous-thème'] ?? headers['sous theme'];

    if (colFichier === undefined || colStatut === undefined) return 'OK';

    const dataRange = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn());
    const data = dataRange.getValues();
    const richData = dataRange.getRichTextValues();

    for (let i = 0; i < data.length; i++) {
      if (Date.now() - startTime > CONFIG.MAX_EXECUTION_TIME) {
        sheet.getRange(2 + i, colStatut + 1).setValue('En pause (limite de temps)...');
        if (!isBackground) setupTrigger();
        return 'TIMEOUT';
      }

      const row = data[i];
      const richRow = richData[i];
      const currentRowNumber = 2 + i;
      const statut = row[colStatut];
      const modeParsing = (colParsing !== undefined && row[colParsing])
        ? row[colParsing].toString().toLowerCase().trim()
        : 'auto';

      let rawInput = richRow[colFichier].getLinkUrl();
      if (!rawInput) {
        const runs = richRow[colFichier].getRuns();
        for (let r = 0; r < runs.length; r++) {
          if (runs[r].getLinkUrl()) {
            rawInput = runs[r].getLinkUrl();
            break;
          }
        }
      }
      if (!rawInput) rawInput = row[colFichier].toString();

      if (
        !rawInput ||
        rawInput.trim() === '' ||
        (statut && statut.toString().startsWith('Erreur'))
      ) continue;

      const fileId = extractId(rawInput);
      if (!fileId || fileId.length < 20) {
        sheet.getRange(currentRowNumber, colStatut + 1).setValue('Erreur lien : ' + rawInput);
        continue;
      }

      try {
        const file = DriveApp.getFileById(fileId);
        const fileLastUpdated = file.getLastUpdated().getTime();
        let needsUpdate = true;
        let isAlreadyTreated = false;

        const dateMatch = statut
          ? statut.toString().match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/)
          : null;
        if (dateMatch) {
          isAlreadyTreated = true;
          const dateExtracted = new Date(dateMatch[0]).getTime();
          if (fileLastUpdated <= dateExtracted) needsUpdate = false;
        }

        if (!needsUpdate) continue;

        if (colNom !== undefined) {
          sheet.getRange(currentRowNumber, colNom + 1).setValue(file.getName());
        }

        if (modeParsing === 'manuel') {
          if (isAlreadyTreated) {
            sheet.getRange(currentRowNumber, colStatut + 1).setValue(
              '⚠️ Modifié sur Drive (Résumé à vérifier) - ' + new Date().toISOString()
            );
          } else {
            sheet.getRange(currentRowNumber, colStatut + 1).setValue(
              'Traité (Manuel) - ' + new Date().toISOString()
            );
          }
        } else {
          sheet.getRange(currentRowNumber, colStatut + 1).setValue('Extraction en cours...');
          SpreadsheetApp.flush();

          const rawContent = parseFileContent(fileId, file.getMimeType());
          // 🧹 APPLICATION DU NETTOYAGE AUTOMATIQUE
          const cleanedContent = cleanExtractedText(rawContent);
          const safeContent = cleanedContent
            ? cleanedContent.substring(0, 49000)
            : 'Aucun texte trouvé.';

          if (colContenu !== undefined) {
            sheet.getRange(currentRowNumber, colContenu + 1).setValue(safeContent);
          }
          sheet.getRange(currentRowNumber, colStatut + 1).setValue(
            'Traité (Auto) - ' + new Date().toISOString()
          );

          // Notes de réunion (Sous-thème = "Minutes of Meeting") : seul rag
          // porte cette intelligence, voir MeetingActions.gs. Limité aux
          // Google Docs natifs car l'extraction s'appuie sur la structure
          // du document (titres/listes), pas sur le texte brut déjà nettoyé.
          if (colSousTheme !== undefined && file.getMimeType() === MimeType.GOOGLE_DOCS) {
            const sousTheme = row[colSousTheme] ? row[colSousTheme].toString().trim().toLowerCase() : '';
            if (sousTheme === 'minutes of meeting') {
              try {
                const doc = DocumentApp.openById(fileId);
                const items = extractMeetingActionItems_(doc);
                if (items.length > 0) {
                  const projetLabel = (colProjet !== undefined && row[colProjet]) ? row[colProjet].toString().trim() : 'Non classé';
                  const candidates = items.map(function (it) {
                    return { projet: projetLabel, description: it.description, porteur: it.porteur };
                  });
                  postMeetingActionsToBacklog_(candidates, file.getName());
                }
              } catch (actionError) {
                Logger.log('Erreur extraction actions de réunion pour "' + file.getName() + '" : ' + actionError.message);
              }
            }
          }
        }
      } catch (error) {
        sheet.getRange(currentRowNumber, colStatut + 1).setValue('Erreur Drive : ' + error.message);
      }
    }
    return 'OK';
  }

  /**
   * Construit le contenu texte d'un thread Gmail à partir de ses 3 derniers
   * messages (un seul thread à la fois — c'est ce qui permet de garder un
   * email/fil identifiable plutôt que de tout fondre dans un seul bloc).
   */
  function buildThreadSummary_(thread) {
    const messages = thread.getMessages();
    const recentMessages = messages.slice(-3);
    let fullText = '';

    recentMessages.forEach(msg => {
      const date = msg.getDate().toISOString().slice(0, 10);
      const from = msg.getFrom().replace(/<.*>/, '').trim();
      const subject = msg.getSubject();
      let body = msg.getPlainBody();

      body = body.split(/On .* wrote:|Le .* a écrit :|De : .*<.*@.*>/)[0];
      body = cleanExtractedText(body);

      if (body.length > 0) {
        fullText += `📌 [${date}] De : ${from} | Objet : ${subject}\n${body}\n\n`;
      }
    });

    const lastMessage = messages[messages.length - 1];
    return {
      content: fullText.length > 0 ? fullText.substring(0, 49000) : 'Aucun contenu.',
      lastMessageDate: lastMessage.getDate(),
      from: lastMessage.getFrom().replace(/<.*>/, '').trim(),
      subject: lastMessage.getSubject()
    };
  }

  /**
   * Recherche, pour chaque projet actif du référentiel (Registry.gs) ayant
   * des "Labels Gmail" configurés, les threads correspondants, et écrit
   * une ligne PAR THREAD dans l'onglet Emails (au lieu de concaténer tous
   * les threads d'un label dans une seule cellule) — c'est ce qui permet
   * ensuite de relier un email précis à une action du backlog. Les threads
   * déjà connus (par Thread ID) ne sont réécrits que si un nouveau message
   * est arrivé depuis le dernier passage.
   */
  function processEmails(startTime, isBackground = false) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.ONGLET_EMAILS);
    if (!sheet) return 'OK';

    const headers = getHeaderMap(sheet);
    const colThreadId = headers['thread id'] ?? headers['id thread'] ?? headers['threadid'];
    const colProjet = headers['project name'] ?? headers['project'] ?? headers['projet'];
    const colDate = headers['dernier message'] ?? headers['date dernier message'] ?? headers['date'];
    const colFrom = headers['expediteur'] ?? headers['expéditeur'] ?? headers['from'] ?? headers['de'];
    const colSubject = headers['objet'] ?? headers['subject'] ?? headers['sujet'];
    const colContenu = headers['content'] ?? headers['extracted content'] ?? headers['contenu'] ?? headers['contenu extrait'];
    const colLien = headers['lien'] ?? headers['lien gmail'] ?? headers['url'] ?? headers['link'];
    const colStatut = headers['status'] ?? headers['statut'];

    if (colThreadId === undefined || colContenu === undefined || colStatut === undefined) return 'OK';

    const lastCol = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();

    // Index des threads déjà présents dans la feuille : Thread ID -> {row, lastMessageDate}.
    const knownThreads = {};
    if (lastRow >= 2) {
      sheet.getRange(2, 1, lastRow - 1, lastCol).getValues().forEach((row, index) => {
        const threadId = String(row[colThreadId] || '').trim();
        if (!threadId) return;
        const storedDate = colDate !== undefined ? new Date(row[colDate]) : null;
        knownThreads[threadId] = {
          row: index + 2,
          lastMessageDate: storedDate && !isNaN(storedDate.getTime()) ? storedDate.getTime() : 0
        };
      });
    }

    let projects;
    try {
      projects = getProjectsRegistry_().filter(p => p.actif && p.labelsGmail.length > 0);
    } catch (e) {
      return 'OK'; // référentiel non configuré : rien à chercher
    }

    for (let p = 0; p < projects.length; p++) {
      if (Date.now() - startTime > CONFIG.MAX_EXECUTION_TIME) {
        if (!isBackground) setupTrigger();
        return 'TIMEOUT';
      }

      const project = projects[p];
      const query = project.labelsGmail.map(label => `label:"${label}"`).join(' OR ');

      try {
        const threads = GmailApp.search(query, 0, 10);

        threads.forEach(thread => {
          const threadId = thread.getId();
          const lastMessageDate = thread.getLastMessageDate();
          const known = knownThreads[threadId];

          if (known && known.lastMessageDate >= lastMessageDate.getTime()) return; // rien de neuf sur ce thread

          const summary = buildThreadSummary_(thread);
          const fullRow = new Array(lastCol).fill('');
          fullRow[colThreadId] = threadId;
          if (colProjet !== undefined) fullRow[colProjet] = project.nom;
          if (colDate !== undefined) fullRow[colDate] = lastMessageDate;
          if (colFrom !== undefined) fullRow[colFrom] = summary.from;
          if (colSubject !== undefined) fullRow[colSubject] = summary.subject;
          fullRow[colContenu] = summary.content;
          if (colLien !== undefined) fullRow[colLien] = 'https://mail.google.com/mail/u/0/#all/' + threadId;
          fullRow[colStatut] = 'Traité le ' + new Date().toISOString();

          if (known) {
            sheet.getRange(known.row, 1, 1, lastCol).setValues([fullRow]);
          } else {
            sheet.appendRow(fullRow);
            knownThreads[threadId] = { row: sheet.getLastRow(), lastMessageDate: lastMessageDate.getTime() };
          }
        });
      } catch (error) {
        Logger.log('Erreur Gmail pour le projet "' + project.nom + '" (' + query + ') : ' + error.message);
      }
    }
    return 'OK';
  }

  // ============================================================================
  // 3. MODULE AGENDA / ANTICIPATION
  // ============================================================================

  function fetchUpcomingEventsForProject(projetNameClean) {
    const now = new Date();
    const future = new Date();
    future.setDate(now.getDate() + CONFIG.DAYS_AHEAD_CALENDAR);

    const calendar = CalendarApp.getDefaultCalendar();
    const events = calendar.getEvents(now, future);

    let eventsText = '';
    let count = 0;

    // Si le projet est référencé (Registry.gs), on enrichit le matching avec
    // ses alias plutôt que de se limiter aux mots du nom brut.
    let resolvedProject;
    try {
      resolvedProject = resolveProject_(projetNameClean);
    } catch (e) {
      resolvedProject = null; // référentiel non configuré
    }

    let keywords = resolvedProject
      ? [resolvedProject.nom].concat(resolvedProject.alias).join(' ').replace(/-/g, ' ').toLowerCase().split(' ').filter(w => w.length > 2)
      : projetNameClean.replace(/-/g, ' ').toLowerCase().split(' ').filter(w => w.length > 2);
    let isProjectActive = true;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheetAgenda = ss.getSheetByName(CONFIG.ONGLET_AGENDA);

    if (sheetAgenda && sheetAgenda.getLastRow() >= 2) {
      const headersAgenda = getHeaderMap(sheetAgenda);
      const colProjet = headersAgenda['project name'] ?? headersAgenda['project'] ?? headersAgenda['projet'];
      const colActif = headersAgenda['active'] ?? headersAgenda['actif'] ?? headersAgenda['status'] ?? headersAgenda['statut'];

      if (colProjet !== undefined) {
        const agendaData = sheetAgenda
          .getRange(2, 1, sheetAgenda.getLastRow() - 1, sheetAgenda.getLastColumn())
          .getValues();
        const matchingRow = agendaData.find(row => {
          const project = row[colProjet] ? row[colProjet].toString().trim().toLowerCase() : '';
          return project === projetNameClean.toString().trim().toLowerCase();
        });

        if (matchingRow && colActif !== undefined) {
          const activeValue = matchingRow[colActif];
          isProjectActive = !['non', 'false', 'inactif', 'inactive', '0'].includes(
            activeValue.toString().trim().toLowerCase()
          );
        }
      }
    }

    if (!isProjectActive) return { text: '', count: 0 };

    events.forEach(event => {
      const title = event.getTitle() || '';
      const description = event.getDescription() || '';
      const location = event.getLocation() || '';
      const searchableText = `${title} ${description} ${location}`.toLowerCase();
      const matchesProject = keywords.length === 0 || keywords.some(keyword => searchableText.includes(keyword));

      if (matchesProject) {
        const start = event.getStartTime();
        const end = event.getEndTime();
        eventsText += `- **${start.toLocaleString('fr-FR')} → ${end.toLocaleTimeString('fr-FR')}** — ${title}`;
        if (location) eventsText += ` (${location})`;
        eventsText += '\n';
        count++;
      }
    });

    return { text: eventsText, count: count };
  }

  // ============================================================================
  // 4. GÉNÉRATION DES FICHIERS MARKDOWN
  // ============================================================================

  /**
   * Résout un nom de projet en texte libre vers {key, label} : key = code
   * référentiel stable (utilisé pour regrouper les lignes et nommer le
   * fichier .md, insensible aux variantes d'orthographe), label = nom
   * affiché (utilisé dans les titres et pour le matching Agenda). Sans
   * référentiel configuré ou sans correspondance, key = label = le nom
   * brut (comportement historique).
   */
  function resolveProjectGroup_(rawProjet) {
    const raw = (rawProjet || '').toString().trim() || 'Projet_Non_Defini';
    let match;
    try {
      match = resolveProject_(raw);
    } catch (e) {
      match = null; // référentiel non configuré
    }
    return match ? { key: match.code, label: match.nom } : { key: raw, label: raw };
  }

  function generateMarkdownFileUI() {
    generateMarkdownFile(false);
  }

  function generateMarkdownFile(isBackground = false) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheetDocs = ss.getSheetByName(CONFIG.ONGLET_DOCS);
    const sheetEmails = ss.getSheetByName(CONFIG.ONGLET_EMAILS);
    const projetsMap = {};

    if (sheetDocs && sheetDocs.getLastRow() >= 2) {
      const headersDocs = getHeaderMap(sheetDocs);
      const colProjet = headersDocs['project name'] ?? headersDocs['project'] ?? headersDocs['projet'];
      const dataDocs = sheetDocs
        .getRange(2, 1, sheetDocs.getLastRow() - 1, sheetDocs.getLastColumn())
        .getValues();

      dataDocs.forEach(row => {
        const rawProjet = (colProjet !== undefined && row[colProjet]) ? row[colProjet].toString().trim() : '';
        const { key, label } = resolveProjectGroup_(rawProjet);
        const safeProjetName = key.replace(/[^a-zA-Z0-9À-ÿ]/g, '_');
        if (!projetsMap[safeProjetName]) {
          projetsMap[safeProjetName] = { docs: [], emails: [], label: label, headersDocs: headersDocs };
        }
        if (!projetsMap[safeProjetName].headersDocs) {
          projetsMap[safeProjetName].headersDocs = headersDocs;
        }
        projetsMap[safeProjetName].docs.push(row);
      });
    }

    if (sheetEmails && sheetEmails.getLastRow() >= 2) {
      const headersEmails = getHeaderMap(sheetEmails);
      const colProjet = headersEmails['project name'] ?? headersEmails['project'] ?? headersEmails['projet'];
      const dataEmails = sheetEmails
        .getRange(2, 1, sheetEmails.getLastRow() - 1, sheetEmails.getLastColumn())
        .getValues();

      dataEmails.forEach(row => {
        const rawProjet = (colProjet !== undefined && row[colProjet]) ? row[colProjet].toString().trim() : '';
        const { key, label } = resolveProjectGroup_(rawProjet);
        const safeProjetName = key.replace(/[^a-zA-Z0-9À-ÿ]/g, '_');
        if (!projetsMap[safeProjetName]) {
          projetsMap[safeProjetName] = { docs: [], emails: [], label: label, headersEmails: headersEmails };
        }
        if (!projetsMap[safeProjetName].label) {
          projetsMap[safeProjetName].label = label;
        }
        if (!projetsMap[safeProjetName].headersEmails) {
          projetsMap[safeProjetName].headersEmails = headersEmails;
        }
        projetsMap[safeProjetName].emails.push(row);
      });
    }

    let filesProcessed = 0;
    let globalTokenCount = 0;

    for (const [nomProjet, contenus] of Object.entries(projetsMap)) {
      const displayLabel = contenus.label || nomProjet.replace(/_/g, ' ');
      let mdContent = `# 🧠 Base de Connaissances PMO - Projet : ${displayLabel}\n\n`;
      mdContent += `*Dernière synchro : ${new Date().toLocaleString('fr-FR')}*\n\n`;
      mdContent += `*{TOKEN_PLACEHOLDER}*\n\n`;
      mdContent += `---\n\n`;

      let itemCount = 0;

      // 1. Agenda
      const calendarData = fetchUpcomingEventsForProject(displayLabel);
      if (calendarData.count > 0) {
        mdContent += `## 📅 ANTICIPATION : Réunions prévues (J+${CONFIG.DAYS_AHEAD_CALENDAR})\n\n`;
        mdContent += calendarData.text;
        mdContent += `---\n\n`;
        itemCount += calendarData.count;
      }

      // 2. Documents (Avec URL cliquable)
      if (contenus.docs.length > 0) {
        const h = contenus.headersDocs;
        const colTheme = h['theme'] ?? h['thème'];
        const colSubTheme = h['sub theme'] ?? h['subtheme'] ?? h['sous-thème'] ?? h['sous theme'];
        const colSoft = h['softwares'] ?? h['software'] ?? h['outils'] ?? h['logiciel'];
        const colFichier = h['file url'] ?? h['url fichier'] ?? h['fichier'] ?? h['url'] ?? h['link'];
        const colNom = h['file name'] ?? h['filename'] ?? h['nom du fichier'];
        const colContenu = h['content'] ?? h['extracted content'] ?? h['contenu'] ?? h['contenu extrait'];
        const colStatut = h['status'] ?? h['statut'];

        mdContent += `## 📚 Fichiers Documentaires (Contexte Froid)\n\n`;
        contenus.docs.forEach(row => {
          const theme = (colTheme !== undefined && row[colTheme]) ? row[colTheme] : 'Général';
          const subTheme = (colSubTheme !== undefined && row[colSubTheme])
            ? ` | Sous-thème : ${row[colSubTheme]}`
            : '';
          const softwares = (colSoft !== undefined && row[colSoft]) ? ` | Outil : ${row[colSoft]}` : '';
          const urlFichier = (colFichier !== undefined && row[colFichier])
            ? row[colFichier].toString().trim()
            : '';

          const nomFichier = (colNom !== undefined && row[colNom]) ? row[colNom] : 'Document';
          const contenu = (colContenu !== undefined && row[colContenu]) ? row[colContenu] : '';
          const statut = (colStatut !== undefined && row[colStatut]) ? row[colStatut] : '';

          if (
            statut &&
            (statut.toString().includes('Traité') || statut.toString().includes('⚠️')) &&
            contenu
          ) {
            mdContent += `### 📎 ${nomFichier}\n`;
            if (urlFichier) mdContent += `🔗 **Lien Drive :** [Ouvrir le document](${urlFichier})\n`;
            mdContent += `*🏷️ Thème : ${theme}${subTheme}${softwares} | 📅 Date : ${statut.toString().substring(0, 25)}*\n`;
            mdContent += `${contenu.toString().replace(/\n{3,}/g, '\n\n').replace(/ {3,}/g, ' ').trim()}\n\n`;
            itemCount++;
          }
        });
        mdContent += `---\n\n`;
      }

      // 3. Emails (une entrée par thread, voir processEmails)
      if (contenus.emails.length > 0) {
        const h = contenus.headersEmails;
        const colSubject = h['objet'] ?? h['subject'] ?? h['sujet'];
        const colFrom = h['expediteur'] ?? h['expéditeur'] ?? h['from'] ?? h['de'];
        const colLien = h['lien'] ?? h['lien gmail'] ?? h['url'] ?? h['link'];
        const colContenu = h['content'] ?? h['extracted content'] ?? h['contenu'] ?? h['contenu extrait'];
        const colStatut = h['status'] ?? h['statut'];

        mdContent += `## 🔵 Contexte Opérationnel (Flux Gmail)\n\n`;
        contenus.emails.forEach(row => {
          const subject = (colSubject !== undefined && row[colSubject]) ? row[colSubject] : 'Sans objet';
          const from = (colFrom !== undefined && row[colFrom]) ? row[colFrom] : '';
          const lien = (colLien !== undefined && row[colLien]) ? row[colLien] : '';
          const contenu = (colContenu !== undefined && row[colContenu]) ? row[colContenu] : '';
          const statut = (colStatut !== undefined && row[colStatut]) ? row[colStatut] : '';

          if (statut && statut.toString().includes('Traité') && contenu) {
            mdContent += `### 🔎 ${subject}\n`;
            const meta = [from ? `De : ${from}` : '', lien ? `[Ouvrir le fil](${lien})` : ''].filter(Boolean).join(' — ');
            if (meta) mdContent += `*${meta}*\n`;
            mdContent += `\n${contenu.toString()}\n\n`;
            itemCount++;
          }
        });
      }

      // Sauvegarde Drive
      if (itemCount > 0) {
        let estimatedTokens = Math.ceil(mdContent.length / 4);
        globalTokenCount += estimatedTokens;
        mdContent = mdContent.replace(
          '{TOKEN_PLACEHOLDER}',
          `*Volume estimé : ~${estimatedTokens.toLocaleString('fr-FR')} tokens*`
        );

        const fileName = `Connaissances_${nomProjet}.md`;
        const existingFiles = DriveApp.getFilesByName(fileName);

        if (existingFiles.hasNext()) {
          existingFiles.next().setContent(mdContent);
        } else {
          DriveApp.createFile(fileName, mdContent, MimeType.PLAIN_TEXT);
        }
        filesProcessed++;
      }
    }

    if (!isBackground) {
      let percentUsed = ((globalTokenCount / 1000000) * 100).toFixed(2);
      SpreadsheetApp.getUi().alert(
        'Mise à jour GEM terminée !',
        `${filesProcessed} fichiers synchro.\n\n` +
          '📊 BILAN IA :\n' +
          `- Total estimé : ${globalTokenCount.toLocaleString('fr-FR')} tokens\n` +
          `- Capacité utilisée : ${percentUsed}%\n`,
        SpreadsheetApp.getUi().ButtonSet.OK
      );
    }
  }

  // ============================================================================
  // 5. UTILITAIRES DE PARSING ET DE LIMITES
  // ============================================================================

  function extractId(input) {
    const match = input.match(/[-\w]{25,}/);
    return match ? match[0] : input;
  }

  function parseFileContent(fileId, mimeType) {
    if (mimeType === MimeType.GOOGLE_DOCS) {
      return DocumentApp.openById(fileId).getBody().getText();
    } else if (mimeType === MimeType.GOOGLE_SHEETS) {
      let text = '';
      SpreadsheetApp.openById(fileId).getSheets().forEach(sheet => {
        sheet.getDataRange().getDisplayValues().forEach(row => {
          text += row.filter(String).join(' | ') + '\n';
        });
      });
      return text;
    } else if (mimeType === MimeType.GOOGLE_SLIDES) {
      let text = '';
      SlidesApp.openById(fileId).getSlides().forEach(slide => {
        slide.getShapes().forEach(shape => {
          try {
            if (shape.getText) text += shape.getText().asString() + '\n';
          } catch (e) {}
        });
      });
      return text;
    } else if (mimeType === MimeType.PDF) {
      const blob = DriveApp.getFileById(fileId).getBlob();
      const tempFile = Drive.Files.create(
        { name: 'Temp OCR', mimeType: MimeType.GOOGLE_DOCS },
        blob
      );
      const text = DocumentApp.openById(tempFile.id).getBody().getText();
      Drive.Files.remove(tempFile.id);
      return text;
    }
    return 'Format non supporté.';
  }

  function setupTrigger() {
    removeTrigger();
    ScriptApp.newTrigger('processAllSheets').timeBased().after(60 * 1000).create();
  }

  function removeTrigger() {
    ScriptApp.getProjectTriggers().forEach(t => {
      if (t.getHandlerFunction() === 'processAllSheets') ScriptApp.deleteTrigger(t);
    });
  }
