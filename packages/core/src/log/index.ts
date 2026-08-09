/**
 * Journal bufferisé (ARCHITECTURE.md §4.8) : accumulé en mémoire pendant
 * l'exécution, vidé en une seule écriture (`setValues`) dans la feuille
 * LOGS du classeur passé à `flush`/`runTrigger` — jamais un `appendRow`
 * par entrée, qui serait aussi coûteux qu'une boucle getValue/setValue
 * (règle d'or #5).
 */

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  module: string;
  message: string;
  detail: string;
}

/** Exportés pour le bootstrap (packages/rag/src/bootstrap) — mêmes noms que `flush` utilise pour créer l'onglet à la volée, jamais dupliqués. */
export const LOG_SHEET_NAME = 'LOGS';
export const LOG_HEADERS = ['Timestamp', 'Level', 'Module', 'Message', 'Detail'];
const MAX_LOG_ROWS = 10000;

export class Logger_ {
  private static buffer: LogEntry[] = [];

  static info(module: string, message: string, detail = ''): void {
    Logger_.push('INFO', module, message, detail);
  }

  static warn(module: string, message: string, detail = ''): void {
    Logger_.push('WARN', module, message, detail);
  }

  static error(module: string, message: string, detail = ''): void {
    Logger_.push('ERROR', module, message, detail);
  }

  private static push(level: LogEntry['level'], module: string, message: string, detail: string): void {
    const entry: LogEntry = { timestamp: new Date().toISOString(), level, module, message, detail };
    Logger_.buffer.push(entry);
    // Toujours dupliqué vers Stackdriver (Logger.log) : reste visible même
    // si flush() n'est jamais atteint (crash avant la fin de l'exécution).
    Logger.log(`[${level}] ${module}: ${message}${detail ? ' — ' + detail : ''}`);
  }

  /** Vide le buffer en une seule écriture dans la feuille LOGS du classeur donné. À appeler en fin d'exécution. */
  static flush(spreadsheetId: string): void {
    if (Logger_.buffer.length === 0) return;
    const entries = Logger_.buffer;
    Logger_.buffer = [];

    try {
      const ss = SpreadsheetApp.openById(spreadsheetId);
      let sheet = ss.getSheetByName(LOG_SHEET_NAME);
      if (!sheet) {
        sheet = ss.insertSheet(LOG_SHEET_NAME);
        sheet.getRange(1, 1, 1, LOG_HEADERS.length).setValues([LOG_HEADERS]).setFontWeight('bold');
        sheet.setFrozenRows(1);
      }

      const rows = entries.map(e => [e.timestamp, e.level, e.module, e.message, e.detail]);
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, LOG_HEADERS.length).setValues(rows);

      const lastRow = sheet.getLastRow();
      if (lastRow > MAX_LOG_ROWS + 1) {
        sheet.deleteRows(2, lastRow - MAX_LOG_ROWS - 1);
      }
    } catch (e) {
      Logger.log('LOG FLUSH FAILED: ' + (e instanceof Error ? e.message : String(e)));
    }
  }

  /**
   * Enveloppe un déclencheur (trigger temporel) : capture toute exception
   * non gérée, la journalise, envoie un mail récapitulatif à `notifyEmail`,
   * puis vide le journal — pour ne jamais laisser un scan planifié échouer
   * en silence pendant des semaines (ARCHITECTURE.md §4.8).
   */
  static runTrigger(spreadsheetId: string, module: string, notifyEmail: string, fn: () => void): void {
    try {
      fn();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      const stack = e instanceof Error && e.stack ? e.stack : '';
      Logger_.error(module, 'Exception non capturée dans un trigger', message);
      try {
        MailApp.sendEmail({
          to: notifyEmail,
          subject: `[plm-toolkit] Échec du trigger "${module}"`,
          body: `Le trigger "${module}" a levé une exception non capturée :\n\n${message}\n\n${stack}`
        });
      } catch (mailError) {
        Logger.log('Échec envoi mail récapitulatif : ' + (mailError instanceof Error ? mailError.message : String(mailError)));
      }
    } finally {
      Logger_.flush(spreadsheetId);
    }
  }
}
