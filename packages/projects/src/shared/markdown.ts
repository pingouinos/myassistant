/**
 * Markdown → HTML pour le guide d'utilisation (ui/help.md), rendu une fois au
 * doGet. Juste ce que le guide emploie : titres (avec ancre), paragraphes,
 * listes à puces ou numérotées (un niveau d'imbrication), tableaux, citation
 * (rendue en encadré d'astuce), règle horizontale, et en ligne **gras**,
 * *italique*, `code` et [liens](url). Le texte est échappé : le source peut
 * contenir < ou & sans risque.
 */

export interface HelpSection {
  id: string;
  title: string;
}

export interface RenderedMarkdown {
  html: string;
  /** Titres de niveau 2, dans l'ordre : le sommaire. */
  sections: HelpSection[];
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** « Modèles de tâches » → « modeles-de-taches ». */
export function slugify(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Mise en forme en ligne ; le code est mis de côté avant le reste pour garder ses * et _ intacts. */
export function inline(text: string): string {
  const codes: string[] = [];
  let s = text.replace(/`([^`]+)`/g, (_m, code: string) => {
    codes.push('<code>' + escapeHtml(code) + '</code>');
    return '\u0000' + (codes.length - 1) + '\u0000';
  });
  s = escapeHtml(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
    if (url.charAt(0) === '#') return '<a href="' + url + '" data-help-anchor="' + url.slice(1) + '">' + label + '</a>';
    if (!/^https?:\/\//i.test(url)) return label;
    return '<a href="' + url + '" target="_blank" rel="noopener">' + label + '</a>';
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => codes[Number(i)]);
}

function tableCells(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
}

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

export function renderMarkdown(source: string): RenderedMarkdown {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  const sections: HelpSection[] = [];
  const used: Record<string, number> = {};
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) out.push('<p>' + inline(para.join(' ')) + '</p>');
    para = [];
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { flushPara(); i++; continue; }

    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushPara();
      const level = heading[1].length;
      const title = heading[2].trim();
      let id = slugify(title) || 'section';
      used[id] = (used[id] || 0) + 1;
      if (used[id] > 1) id += '-' + used[id];
      if (level === 2) sections.push({ id, title });
      out.push('<h' + level + ' id="' + id + '">' + inline(title) + '</h' + level + '>');
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) { flushPara(); out.push('<hr>'); i++; continue; }

    if (trimmed.charAt(0) === '>') {
      flushPara();
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().charAt(0) === '>') {
        quote.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push('<div class="help-tip">' + inline(quote.join(' ')) + '</div>');
      continue;
    }

    // Tableau : une ligne d'en-tête, puis |---|---|.
    if (trimmed.charAt(0) === '|' && i + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[i + 1].trim())) {
      flushPara();
      const head = tableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().charAt(0) === '|') {
        rows.push(tableCells(lines[i]));
        i++;
      }
      out.push('<table><thead><tr>' + head.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + head.map((_h, k) => '<td>' + inline(r[k] || '') + '</td>').join('') + '</tr>').join('') +
        '</tbody></table>');
      continue;
    }

    if (LIST_ITEM.test(line)) {
      flushPara();
      out.push(renderList(lines, i, (next) => { i = next; }));
      continue;
    }

    para.push(trimmed);
    i++;
  }
  flushPara();
  return { html: out.join('\n'), sections };
}

/**
 * Une liste et ses sous-listes (plus indentées) ; une ligne non vide qui
 * n'est pas un élément prolonge l'élément précédent.
 */
function renderList(lines: string[], start: number, done: (next: number) => void): string {
  const first = LIST_ITEM.exec(lines[start]) as RegExpExecArray;
  const indent = first[1].length;
  const tag = /\d/.test(first[2]) ? 'ol' : 'ul';
  const items: string[] = [];
  let i = start;
  while (i < lines.length) {
    const m = LIST_ITEM.exec(lines[i]);
    if (!m) {
      const text = lines[i].trim();
      if (!text || !items.length) break;
      items[items.length - 1] += ' ' + inline(text);
      i++;
      continue;
    }
    if (m[1].length < indent) break;
    if (m[1].length > indent) {
      if (!items.length) break;
      let next = i;
      items[items.length - 1] += renderList(lines, i, n => { next = n; });
      i = next;
      continue;
    }
    if ((/\d/.test(m[2]) ? 'ol' : 'ul') !== tag) break;
    items.push(inline(m[3]));
    i++;
  }
  done(i);
  return '<' + tag + '>' + items.map(x => '<li>' + x + '</li>').join('') + '</' + tag + '>';
}
