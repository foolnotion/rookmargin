// markdown-it plugin: chess syntax on top of ordinary Markdown.
//
//   {{ 1.e4 e5 2.Nf3!? Nc6 +/= }}      inline moves (figurines, !/? glyphs, evals)
//   {{fen: <FEN> }}                      inline mini-board
//   [text]{red}  [text]{white/crimson}   coloured text (foreground / background)
//   ```pgn  or  ```chess                 game with variations, comments, diagrams
//   ```fen                               standalone board (+ arrows/highlight/tip options)
//   ```opening                           opening table
import { Chess } from 'chess.js';
import type MarkdownIt from 'markdown-it';

type MD = InstanceType<typeof MarkdownIt>;
import { START_FEN, parseMarks, parseTip, renderBoard, tipsLegend, type Tip } from './board.js';
import {
  esc, sanHtml, numHtml, evalHtml, evalSymbol, EVAL_TOKEN_RE, nagToMoveGlyph, nagToEval, type FigurineMode, type MoveStyle,
} from './notation.js';
import { parseGame, playSan, renderGame, tokenize } from './pgn.js';
import { DEJAVU, spriteHtml } from './pieces.js';
import { renderTheory } from './theory.js';

const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/;
const FEN_LIKE = /^[rnbqkpRNBQKP1-8]+(\/[rnbqkpRNBQKP1-8]+){7}(\s|$)/;

export interface RookmarginOptions {
  /** 'svg' (default): font-independent vector figurines. 'unicode': text glyphs. false: letters (Nf3). */
  figurine?: FigurineMode;
}

/** Render a run of moves (no board state needed) as figurine HTML. */
export function renderMoveRun(text: string, style: MoveStyle = {}): string {
  const src = text.replace(/([()])/g, ' $1 ').replace(/(\d+)(\.+)(?=\S)/g, '$1$2 ');
  const out: string[] = [];
  for (const tok of src.split(/\s+/).filter(Boolean)) {
    let m: RegExpExecArray | null;
    if (/^\d+\.+$/.test(tok)) out.push(numHtml(tok.replace(/\.{3}$/, '…')));
    else if (tok === '(' || tok === ')') out.push(`<span class="paren">${tok}</span>`);
    else if (/^\$\d+$/.test(tok)) {
      const n = +tok.slice(1);
      const g = nagToMoveGlyph(n);
      const e = nagToEval(n);
      if (g) out.push(`<span class="g">${g}</span>`);
      else if (e) out.push(evalHtml(e));
    } else if ((m = EVAL_TOKEN_RE.exec(tok)) && m[0] === tok) out.push(evalHtml(evalSymbol(tok)));
    else if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) out.push(`<span class="result">${tok === '1/2-1/2' ? '½–½' : tok.replace('-', '–')}</span>`);
    else out.push(sanHtml(tok, style));
  }
  return `<span class="moves">${out.join(' ')}</span>`;
}

function parseOptions(content: string, known: string[]) {
  const opts: Record<string, string> & { tips?: Tip[] } = {};
  const rest: string[] = [];
  for (const line of content.split('\n')) {
    const m = /^\s*(\w+)\s*:\s*(.*)$/.exec(line);
    if (m && m[1].toLowerCase() === 'tip') (opts.tips ||= []).push(parseTip(m[2]));
    else if (m && known.includes(m[1].toLowerCase())) opts[m[1].toLowerCase()] = m[2].trim();
    else rest.push(line);
  }
  return { opts, rest: rest.join('\n').trim() };
}

function fenBlock(content: string): string {
  const { opts, rest } = parseOptions(content, ['fen', 'orientation', 'arrows', 'highlight', 'caption', 'size', 'coords', 'theme', 'light', 'dark']);
  let fen = opts.fen || rest.split('\n')[0] || 'start';
  if (fen.trim() === 'start') fen = START_FEN;
  const svg = renderBoard(fen, {
    orientation: (opts.orientation || 'white').toLowerCase(),
    arrows: parseMarks(opts.arrows),
    highlights: parseMarks(opts.highlight),
    size: opts.size ? Math.max(80, Math.min(600, +opts.size)) : 280,
    coords: opts.coords !== 'no',
    theme: opts.theme, light: opts.light, dark: opts.dark,
    tips: opts.tips || [],
    sprite: true,
  });
  const cap = opts.caption ? `<figcaption>${esc(opts.caption)}</figcaption>` : '';
  return `<figure class="diag">${svg}${cap}${tipsLegend(opts.tips)}</figure>\n`;
}

interface OpeningLine {
  cells: string[];
  plies: string[];
  fen?: string;
}

function parseOpeningLine(cells: string[], moveColumn: number, board: boolean): OpeningLine {
  const text = cells[moveColumn] || '';
  const name = cells[1] || cells[0];
  const chess = new Chess();
  const plies: string[] = [];
  let ended = false;
  for (const t of tokenize(text)) {
    if (ended) throw new Error(`Nothing may follow the result in opening "${name}"`);
    if (t.t === 'num') continue;
    if (t.t === 'm') {
      try {
        const { move, glyph } = playSan(chess, t.v);
        plies.push(move.san + (glyph ?? ''));
      } catch {
        throw new Error(`Illegal move "${t.v}" in opening "${name}"`);
      }
    } else if (plies.length && (t.t === 'nag' || t.t === 'glyph' || t.t === 'ev' || t.t === 'res')) {
      plies[plies.length - 1] += ` ${t.t === 'nag' ? '$' : ''}${t.v}`;
      ended = t.t === 'res';
    } else {
      throw new Error(`Expected a single line of moves in opening "${name}" (no comments or variations)`);
    }
  }
  if (!plies.length) throw new Error(`Missing moves in opening "${name}"`);
  return { cells, plies, fen: board ? chess.fen() : undefined };
}

function sharedOpeningEnd(lines: OpeningLine[], start = 0): number {
  if (lines.length < 2) return start;
  const first = lines[0].plies;
  let end = first.length;
  for (let i = 1; i < lines.length && end > start; i++) {
    const { plies } = lines[i];
    let j = start;
    while (j < end && j < plies.length && first[j] === plies[j]) j++;
    end = j;
  }
  return end;
}

function renderOpeningTurns(plies: string[], start: number, end: number, style: MoveStyle): string {
  let html = '';
  for (let i = start; i < end;) {
    const black = i % 2 === 1;
    const number = numHtml(`${Math.floor(i / 2) + 1}${black ? '…' : '.'}`);
    let turn = plies[i++];
    if (!black && i < end) turn += ` ${plies[i++]}`;
    if (html) html += ' ';
    html += `<span class="opening-turn">${number} ${renderMoveRun(turn, style)}</span>`;
  }
  return html;
}

function openingBlock(content: string, style: MoveStyle): string {
  const { opts, rest } = parseOptions(content, ['title', 'boards', 'caption', 'layout']);
  const layout = opts.layout?.toLowerCase() || 'list';
  if (layout !== 'list' && layout !== 'compact' && layout !== 'grouped') {
    throw new Error(`Unknown opening layout "${opts.layout}" (expected list, compact, or grouped)`);
  }
  const compact = layout !== 'list';
  const rows = rest
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^[-|:\s]+$/.test(l))
    .map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  let head = ['ECO', 'Opening', 'Moves', 'Eval'];
  if (/^eco$/i.test(rows[0]?.[0] ?? '')) head = rows.shift()!;
  if (!rows.length) throw new Error('Empty opening table');
  const moveColumn = head.findIndex((h) => /^moves?$/i.test(h));
  const boards = /^(yes|true|on)$/i.test(opts.boards || '');
  if ((compact || boards) && moveColumn < 0) throw new Error('Validated opening tables need a Move or Moves column');
  const iMoves = Math.max(0, moveColumn);
  const iEval = head.findIndex((h) => /^eval/i.test(h));
  const lines = compact || boards ? rows.map((r) => parseOpeningLine(r, iMoves, boards)) : [];
  const shared = compact ? sharedOpeningEnd(lines) : 0;
  const grouped = layout === 'grouped';

  let html = grouped ? '<div class="openings-wrap openings-compact openings-grouped">'
    : compact ? '<div class="openings-wrap openings-compact">' : '<div class="openings-wrap">';
  if (opts.title) html += `<div class="table-title">${esc(opts.title)}</div>`;
  html += '<table class="openings">';
  const columns = head.length + Number(boards);
  html += '<thead>';
  if (shared) {
    html += `<tr><td class="opening-prefix" colspan="${columns}"><strong>Shared line</strong> ${renderOpeningTurns(lines[0].plies, 0, shared, style)}</td></tr>`;
  }
  html += '<tr>';
  if (boards) html += compact ? '<th>Position</th>' : '<th></th>';
  html += head.map((h, i) => `<th>${(shared || grouped) && i === iMoves ? 'Continuation' : esc(h)}</th>`).join('') + '</tr></thead><tbody>';

  function renderRow(r: string[], start: number, line?: OpeningLine, branch = '') {
    html += '<tr>';
    if (line?.fen) html += `<td class="ob">${renderBoard(line.fen, { size: 96, coords: false, sprite: true })}</td>`;
    head.forEach((_, i) => {
      const cell = r[i] ?? '';
      if (i === iMoves) {
        const moves = !line ? renderMoveRun(cell, style)
          : start && start === line.plies.length ? '<span class="opening-end">Ends here</span>'
          : renderOpeningTurns(line.plies, start, line.plies.length, style);
        const badge = branch ? `<span class="opening-branch-id" title="Branch ${branch}">${branch}</span> ` : '';
        html += `<td class="moves-cell">${badge}${moves}</td>`;
      } else if (i === iEval) html += `<td class="eval-cell">${cell ? evalHtml(evalSymbol(cell)) : ''}</td>`;
      else html += `<td>${esc(cell)}</td>`;
    });
    html += '</tr>';
  }

  function renderBranches(branch: OpeningLine[], start: number, parent: string) {
    const groups = new Map<string | undefined, OpeningLine[]>();
    for (const line of branch) {
      const next = line.plies[start];
      const group = groups.get(next);
      if (group) group.push(line);
      else groups.set(next, [line]);
    }
    let number = 0;
    for (const [move, group] of groups) {
      if (move === undefined || group.length === 1) {
        for (const line of group) renderRow(line.cells, start, line, parent);
        continue;
      }
      const end = sharedOpeningEnd(group, start);
      number++;
      const label = parent ? `${parent}.${number}` : String(number);
      html += `<tr class="opening-branch"><td colspan="${columns}">` +
        `<strong>Branch ${label}</strong> ${renderOpeningTurns(group[0].plies, start, end, style)}</td></tr>`;
      renderBranches(group, end, label);
    }
  }

  if (grouped) renderBranches(lines, shared, '');
  else rows.forEach((row, i) => renderRow(row, shared, lines[i]));
  return html + '</tbody></table></div>\n';
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function rookmargin(md: MD, options: RookmarginOptions = {}): void {
  const style: MoveStyle = { figurine: options.figurine ?? 'svg' };
  const markUsed = (env: unknown) => {
    if (env && typeof env === 'object') Object.assign(env, { rookmarginUsed: true });
  };

  // ---- {{ inline moves }} and {{fen: ...}} ----
  md.inline.ruler.before('emphasis', 'chess_inline', (state: any, silent: boolean) => {
    const { src, pos } = state;
    if (src.charCodeAt(pos) !== 0x7b || src.charCodeAt(pos + 1) !== 0x7b) return false;
    const end = src.indexOf('}}', pos + 2);
    if (end < 0) return false;
    if (!silent) state.push('chess_inline', '', 0).content = src.slice(pos + 2, end).trim();
    state.pos = end + 2;
    return true;
  });
  md.renderer.rules.chess_inline = (tokens, i, _o, env) => {
    markUsed(env);
    const c = tokens[i].content;
    try {
      const f = /^fen\s*:\s*(.*)$/is.exec(c);
      if (f) {
        const v = f[1].trim();
        return `<span class="mini">${renderBoard(v === 'start' ? START_FEN : v, { size: 130, coords: false, sprite: true })}</span>`;
      }
      return renderMoveRun(c, style);
    } catch (e) {
      return `<span class="chess-error">${esc((e as Error).message)}</span>`;
    }
  };

  // ---- [text]{colour} / [text]{fg/bg} ----
  md.inline.ruler.before('link', 'chess_color', (state: any, silent: boolean) => {
    const { src, pos } = state;
    if (src[pos] !== '[') return false;
    let i = pos + 1;
    let depth = 1;
    while (i < src.length) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '[') depth++;
      else if (src[i] === ']' && --depth === 0) break;
      i++;
    }
    if (depth !== 0 || src[i + 1] !== '{') return false;
    const m = /^\{([#\w]+)(?:\/([#\w]+))?\}/.exec(src.slice(i + 1));
    if (!m || !COLOR_RE.test(m[1]) || (m[2] && !COLOR_RE.test(m[2]))) return false;
    if (!silent) {
      const open = state.push('chess_color_open', 'span', 1);
      open.attrSet('class', 'ctext');
      open.attrSet('style', `color:${m[1]};${m[2] ? `background:${m[2]};padding:0 .25em;border-radius:3px` : ''}`);
      const oldPos = state.pos;
      const oldMax = state.posMax;
      state.pos = pos + 1;
      state.posMax = i;
      state.md.inline.tokenize(state);
      state.pos = oldPos;
      state.posMax = oldMax;
      state.push('chess_color_close', 'span', -1);
    }
    state.pos = i + 1 + m[0].length;
    return true;
  });

  // ---- fenced blocks ----
  const defaultFence = md.renderer.rules.fence || ((t, i, o, _e, s) => s.renderToken(t, i, o));
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const tok = tokens[idx];
    const lang = tok.info.trim().split(/\s+/)[0].toLowerCase();
    try {
      if (lang === 'chess' || lang === 'pgn') {
        markUsed(env);
        if (FEN_LIKE.test(tok.content.trim()) && !/\[%|\d\./.test(tok.content)) return fenBlock(tok.content);
        return renderGame(parseGame(tok.content), { ...style, sprite: true });
      }
      if (lang === 'fen') { markUsed(env); return fenBlock(tok.content); }
      if (lang === 'opening' || lang === 'openings') { markUsed(env); return openingBlock(tok.content, style); }
      if (lang === 'theory') { markUsed(env); return renderTheory(tok.content, style); }
    } catch (e) {
      return `<div class="chess-error">rookmargin: ${esc((e as Error).message)}</div>\n`;
    }
    return defaultFence(tokens, idx, options, env, self);
  };

  // Append the shared piece sprite once, only if the document used any chess feature.
  const render = md.renderer.render.bind(md.renderer);
  md.renderer.render = (tokens, opts, env) => {
    const html = render(tokens, opts, env);
    return env?.rookmarginUsed ? html + spriteHtml(DEJAVU) : html;
  };
}
