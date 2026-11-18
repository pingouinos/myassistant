/**
 * Journal minimal : chaque entrée part dans le journal d'exécution Apps Script
 * (Logger.log), visible dans l'éditeur. Pas de feuille LOGS : `projects`
 * n'en a jamais écrit.
 */

export class Logger_ {
  static info(module: string, message: string, detail = ''): void {
    Logger_.write('INFO', module, message, detail);
  }

  static warn(module: string, message: string, detail = ''): void {
    Logger_.write('WARN', module, message, detail);
  }

  static error(module: string, message: string, detail = ''): void {
    Logger_.write('ERROR', module, message, detail);
  }

  private static write(level: string, module: string, message: string, detail: string): void {
    Logger.log(`[${level}] ${module}: ${message}${detail ? ' — ' + detail : ''}`);
  }
}
