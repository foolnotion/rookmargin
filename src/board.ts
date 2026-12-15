// SVG chessboard renderer: vector pieces, no fonts or images needed, styleable with CSS variables.
//
// CSS custom properties (set on .board, a parent, or via theme classes):
//   --sq-light --sq-dark                 square colours
//   --mark-G --mark-R --mark-B --mark-Y  palette colours for G/R/B/Y marks
//   --arrow-opacity --arrow-width
//   --tip-bg --tip-fg --tip-dot          tooltip box / text / badge colours
import { esc } from './notation.js';
import { burnettDefs, burnettId, pieceDefs, pieceId, type BoardPiece, type PieceKey, type PieceSet } from './pieces.js';

const PALETTE: Record<string, string> = { G: '#15781b', R: '#bb2020', B: '#1a4fb0', Y: '#e0a000' };
const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/;
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface Mark {
  color: string;
  from?: string;
  to?: string;
  sq?: string;
}
export interface Tip {
  sq: string;
  text: string;
}
export interface BoardOptions {
  orientation?: 'white' | 'black' | string;
  arrows?: Mark[];
  highlights?: Mark[];
  tips?: Tip[];
  /** Text badges by algebraic square, grouped on a single badge per square. */
  squareLabels?: ReadonlyMap<string, readonly string[]>;
  size?: number;
  coords?: boolean;
  label?: string;
  theme?: string;
  light?: string;
  dark?: string;
  /** Use a custom piece set (its shapes are inlined into the SVG). */
  pieces?: PieceSet;
  /** true: reference the document-level sprite (smaller output). false: make the SVG self-contained. */
  sprite?: boolean;
}

export function parseFen(fen: string): (string | null)[][] {
  const rows = String(fen).trim().split(/\s+/)[0].split('/');
  if (rows.length !== 8) throw new Error(`Bad FEN: "${fen}"`);
  return rows.map((r) => {
    const row: (string | null)[] = [];
    for (const ch of r) {
      if (/[1-8]/.test(ch)) for (let i = 0; i < +ch; i++) row.push(null);
      else if (/[kqrbnpKQRBNP]/.test(ch)) row.push(ch);
      else throw new Error(`Bad FEN: "${fen}"`);
    }
    if (row.length !== 8) throw new Error(`Bad FEN: "${fen}"`);
    return row;
  });
}

/**
 * Board marks. Accepted forms, separated by spaces/commas:
 *   Ge2e4  Rd5            palette colour (G R B Y) + square(s)   [Lichess %cal/%csl]
 *   orange:e2e4  #09f:d5  any CSS colour name / hex + square(s)
 */
export function parseMarks(str: string | undefined): Mark[] {
  const out: Mark[] = [];
  for (const part of String(str || '').split(/[\s,]+/).filter(Boolean)) {
    let m = /^([GRBY])([a-h][1-8])([a-h][1-8])?$/.exec(part);
    let color: string;
    let a: string;
    let b: string | undefined;
    if (m) {
      color = `var(--mark-${m[1]},${PALETTE[m[1]]})`;
      [a, b] = [m[2], m[3]];
    } else if ((m = /^([#\w]+):([a-h][1-8])([a-h][1-8])?$/.exec(part)) && COLOR_RE.test(m[1])) {
      color = m[1];
      [a, b] = [m[2], m[3]];
    } else {
      throw new Error(`Bad board mark "${part}" (expected e.g. Ge2e4, Rd5, orange:e2e4)`);
    }
    out.push(b ? { color, from: a, to: b } : { color, sq: a });
  }
  return out;
}

/** "e4 | Controls the centre" -> {sq, text} */
export function parseTip(line: string): Tip {
  const m = /^\s*(?:[KQRBNP])?([a-h][1-8])\s*[|:]?\s*(.+)$/.exec(line);
  if (!m) throw new Error(`Bad tooltip "${line}" (expected e.g. e4 | text)`);
  return { sq: m[1], text: m[2].trim() };
}

function wrap(text: string, max = 26): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    if (cur && (cur + ' ' + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

const TIP_STYLE =
  '<style>.tip .tip-box{opacity:0;pointer-events:none;transition:opacity .12s}' +
  '.tip:hover .tip-box,.tip:focus .tip-box{opacity:1}.tip{outline:none;cursor:help}</style>';

/** Print-friendly legend for tooltips (hidden on screen by default CSS, shown when printing). */
export function tipsLegend(tips: Tip[] = []): string {
  if (!tips.length) return '';
  return `<ul class="tips-legend">${tips.map((t) => `<li><b>${esc(t.sq)}</b> ${esc(t.text)}</li>`).join('')}</ul>`;
}

export function renderBoard(fen: string, opts: BoardOptions = {}): string {
  const {
    orientation = 'white', arrows = [], highlights = [], tips = [], squareLabels, size = 260, coords = true,
    label, theme, light, dark, pieces, sprite = false,
  } = opts;
  const board = parseFen(fen);
  const S = 40;
  const M = coords ? 14 : 2;
  const W = 8 * S + 2 * M;
  const white = orientation !== 'black';

  const xy = (sq: string) => {
    const f = sq.charCodeAt(0) - 97;
    const r = +sq[1];
    return { col: white ? f : 7 - f, row: white ? 8 - r : r - 1 };
  };
  const centre = (sq: string): [number, number] => {
    const { col, row } = xy(sq);
    return [M + col * S + S / 2, M + row * S + S / 2];
  };

  let svg = '';
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const dk = (row + col) % 2 === 1;
      svg += `<rect x="${M + col * S}" y="${M + row * S}" width="${S}" height="${S}" style="fill:var(${dk ? '--sq-dark,#b58863' : '--sq-light,#f0d9b5'})"/>`;
    }

  for (const h of highlights) {
    if (!h.sq) throw new Error('highlight needs a single square, e.g. Yd4');
    const { col, row } = xy(h.sq);
    svg += `<rect class="hl" x="${M + col * S}" y="${M + row * S}" width="${S}" height="${S}" style="fill:${h.color};fill-opacity:.55"/>`;
  }

  if (coords) {
    for (let i = 0; i < 8; i++) {
      const file = String.fromCharCode(97 + (white ? i : 7 - i));
      const rank = white ? 8 - i : i + 1;
      svg += `<text x="${M + i * S + S / 2}" y="${W - 3}" font-size="10" text-anchor="middle" class="coord">${file}</text>`;
      svg += `<text x="${M / 2}" y="${M + i * S + S / 2 + 3.5}" font-size="10" text-anchor="middle" class="coord">${rank}</text>`;
    }
  }

  const customUsed = pieces ? new Set<PieceKey>() : undefined;
  const builtinUsed = !pieces && !sprite ? new Set<BoardPiece>() : undefined;
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const p = board[i][j] as BoardPiece | null;
      if (!p) continue;
      const [cx, cy] = centre(String.fromCharCode(97 + j) + (8 - i));
      if (pieces) {
        const key = p.toLowerCase() as PieceKey;
        customUsed?.add(key);
        const style = p !== key ? 'fill="#fff" stroke="#1a1a1a" stroke-width="38"' : 'fill="#1a1a1a" stroke="#f5f5f5" stroke-width="14"';
        svg += `<use class="piece" href="#${pieceId(pieces.name, 's', key)}" transform="translate(${cx} ${cy + 13}) scale(.037)" ${style} paint-order="stroke"/>`;
      } else {
        builtinUsed?.add(p);
        svg += `<use class="piece" href="#${burnettId(p)}" transform="translate(${cx - S / 2} ${cy - S / 2}) scale(${S / 45})"/>`;
      }
    }
  // A standalone board embeds only the shapes this position uses.
  const defs = pieces ? `<defs>${pieceDefs(pieces, customUsed)}</defs>` : builtinUsed ? `<defs>${burnettDefs(builtinUsed)}</defs>` : '';

  for (const a of arrows) {
    if (!a.from || !a.to) throw new Error('arrow needs two squares, e.g. Ge2e4');
    const col = a.color;
    if (a.from === a.to) {
      const [cx, cy] = centre(a.from);
      svg += `<circle class="ring" cx="${cx}" cy="${cy}" r="${S / 2 - 3}" fill="none" style="stroke:${col};stroke-width:3.5;opacity:var(--arrow-opacity,.85)"/>`;
      continue;
    }
    const [x1, y1] = centre(a.from);
    const [x2, y2] = centre(a.to);
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const head = 13;
    const bx = x2 - ux * head;
    const by = y2 - uy * head;
    svg += `<g class="arrow" style="opacity:var(--arrow-opacity,.8);fill:${col};stroke:${col}">`;
    svg += `<line x1="${x1 + ux * 8}" y1="${y1 + uy * 8}" x2="${bx}" y2="${by}" style="stroke-width:var(--arrow-width,6)" stroke-linecap="round"/>`;
    svg += `<polygon stroke="none" points="${x2},${y2} ${bx - uy * 8},${by + ux * 8} ${bx + uy * 8},${by - ux * 8}"/>`;
    svg += `</g>`;
  }

  if (squareLabels) for (const [sq, labels] of squareLabels) {
    const { col, row } = xy(sq);
    const x = M + col * S + 2;
    const y = M + row * S + 2;
    const text = labels.join('·');
    const width = Math.min(S - 4, Math.max(12, text.length * 6 + 5));
    const fit = text.length * 6 + 5 > width ? ` textLength="${width - 5}" lengthAdjust="spacingAndGlyphs"` : '';
    svg += `<g class="board-square-label" font-family="Arial,sans-serif" font-size="10" font-weight="bold">` +
      `<rect x="${x}" y="${y}" width="${width}" height="13" rx="3" fill="#fff" stroke="#222"/>` +
      `<text x="${x + width / 2}" y="${y + 10}" text-anchor="middle" fill="#111"${fit}>${esc(text)}</text></g>`;
  }

  // Tooltips: drawn last so they sit on top. Pure CSS (hover / keyboard focus / tap); no JavaScript.
  for (const t of tips) {
    const { col, row } = xy(t.sq);
    const x = M + col * S;
    const y = M + row * S;
    const lines = wrap(t.text);
    const w = Math.max(...lines.map((l) => l.length)) * 5.2 + 12;
    const h = lines.length * 11.5 + 8;
    const bxp = Math.max(0, Math.min(W - w, x + S / 2 - w / 2));
    const byp = y - h - 5 >= 0 ? y - h - 5 : y + S + 5;
    svg += `<g class="tip" tabindex="0" role="note" aria-label="${esc(t.sq + ': ' + t.text)}">`;
    svg += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#000" fill-opacity="0"/>`;
    svg += `<circle class="tip-dot" cx="${x + S - 7}" cy="${y + 7}" r="3.6" style="fill:var(--tip-dot,#2d7ff9);stroke:#fff;stroke-width:1"/>`;
    svg += `<g class="tip-box"><rect x="${bxp}" y="${byp}" width="${w}" height="${h}" rx="4" style="fill:var(--tip-bg,#222)"/>`;
    svg += `<text font-size="9" style="fill:var(--tip-fg,#fff);font-family:Arial,sans-serif">`;
    lines.forEach((l, i) => {
      svg += `<tspan x="${bxp + 6}" y="${byp + 12 + i * 11.5}">${esc(l)}</tspan>`;
    });
    svg += `</text></g></g>`;
  }

  const alt = label || `Chess position ${fen}`;
  const vars = [light && `--sq-light:${light}`, dark && `--sq-dark:${dark}`].filter(Boolean).join(';');
  const cls = ['board', theme && /^[\w-]+$/.test(theme) ? `theme-${theme}` : ''].filter(Boolean).join(' ');
  return (
    `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${size}" height="${size}" ` +
    `${vars ? `style="${esc(vars)}" ` : ''}${tips.length ? 'overflow="visible" ' : ''}role="img" aria-label="${esc(alt)}">` +
    `${defs}${tips.length ? TIP_STYLE : ''}${svg}</svg>`
  );
}
