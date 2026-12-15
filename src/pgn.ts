// PGN movetext parser (with nested variations) and game renderer.
import { Chess } from 'chess.js';
import { START_FEN, parseMarks, parseTip, renderBoard, tipsLegend, type Mark, type Tip } from './board.js';
import {
  esc, sanHtml, numHtml, evalHtml, evalSymbol, nagToMoveGlyph, nagToEval, EVAL_TOKEN_RE, type MoveStyle,
} from './notation.js';

const HEADER_RE = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/;
const RESULT_RE = /^(1-0|0-1|1\/2-1\/2|\*)(?=\s|$|[);{])/;
// Match the entire SAN or alternate move token before chess.js's permissive position check.
const MOVE_RE = /^(?:(?:O-O(?:-O)?|0-0(?:-0)?)|[KQRBNPkqrbnp]?[a-h]?[1-8]?x?-?[a-h][1-8](?:=?[QRBNqrbn])?)[+#]?$/;

export type Token =
  | { t: 'c'; v: string } | { t: '(' } | { t: ')' } | { t: 'num' } | { t: 'res'; v: string }
  | { t: 'nag'; v: number } | { t: 'ev'; v: string } | { t: 'glyph'; v: string } | { t: 'm'; v: string };

export function tokenize(s: string): Token[] {
  const toks: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '{') {
      const j = s.indexOf('}', i);
      if (j < 0) throw new Error('Unclosed "{" comment');
      toks.push({ t: 'c', v: s.slice(i + 1, j).trim() });
      i = j + 1;
      continue;
    }
    if (c === ';') {
      const j = s.indexOf('\n', i);
      toks.push({ t: 'c', v: s.slice(i + 1, j < 0 ? s.length : j).trim() });
      i = j < 0 ? s.length : j + 1;
      continue;
    }
    if (c === '(') { toks.push({ t: '(' }); i++; continue; }
    if (c === ')') { toks.push({ t: ')' }); i++; continue; }
    const rest = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = RESULT_RE.exec(rest))) { toks.push({ t: 'res', v: m[1] }); i += m[0].length; continue; }
    if ((m = /^\d+\.+/.exec(rest))) { toks.push({ t: 'num' }); i += m[0].length; continue; }
    if ((m = /^\$(\d+)/.exec(rest))) { toks.push({ t: 'nag', v: +m[1] }); i += m[0].length; continue; }
    if ((m = EVAL_TOKEN_RE.exec(rest))) { toks.push({ t: 'ev', v: m[1] }); i += m[0].length; continue; }
    if ((m = /^[!?]{1,2}/.exec(rest))) { toks.push({ t: 'glyph', v: m[0] }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z0-9=+#-]+[!?]{0,2}/.exec(rest))) { toks.push({ t: 'm', v: m[0] }); i += m[0].length; continue; }
    throw new Error(`Unexpected character "${c}" in move text`);
  }
  return toks;
}

function parseComment(text: string) {
  const cmds: Record<string, string> = {};
  const tips: Tip[] = [];
  const plain = text
    .replace(/\[%tip\s+([^\]]*)\]/g, (_, v: string) => { tips.push(parseTip(v)); return ''; })
    .replace(/\[%(\w+)\s*([^\]]*)\]/g, (_, k: string, v: string) => { cmds[k] = v.trim(); return ''; })
    .replace(/\s+/g, ' ')
    .trim();
  return { text: plain, cmds, tips };
}

export interface MoveNode {
  type: 'move'; san: string; glyph?: string; color: 'w' | 'b'; number: number;
  from: string; to: string; fen: string;
}
export type GameNode =
  | MoveNode
  | { type: 'eval'; sym: string }
  | { type: 'comment'; text: string }
  | { type: 'var'; nodes: GameNode[] }
  | { type: 'diagram'; fen: string; arrows: Mark[]; highlights: Mark[]; tips: Tip[]; caption: string };

export interface Game {
  headers: Record<string, string>;
  nodes: GameNode[];
  result?: string;
  startFen: string;
}

export function parseGame(src: string): Game {
  const headers: Record<string, string> = {};
  const lines = src.split('\n');
  let bodyStart = 0;
  for (; bodyStart < lines.length; bodyStart++) {
    const line = lines[bodyStart];
    if (!line.trim()) continue;
    const m = HEADER_RE.exec(line);
    if (!m) break;
    headers[m[1]] = m[2].replace(/\\(.)/g, '$1');
  }
  const startFen = headers.FEN || START_FEN;
  const { nodes, result } = parseMovetext(lines.slice(bodyStart).join('\n'), startFen);
  return { headers, nodes, result: result ?? headers.Result, startFen };
}

export function playSan(chess: Chess, text: string) {
  const glyph = /[!?]{1,2}$/.exec(text)?.[0];
  const san = glyph ? text.slice(0, -glyph.length) : text;
  if (!MOVE_RE.test(san)) throw new Error(`Invalid move notation: ${text}`);
  const move = chess.move(san, { strict: false });
  return { move, glyph };
}

export function parseMovetext(src: string, startFen: string): { nodes: GameNode[]; result?: string } {
  let root: Chess;
  try {
    root = new Chess(startFen);
  } catch {
    throw new Error(`Invalid FEN header: "${startFen}"`);
  }
  const toks = tokenize(src);
  let pos = 0;
  let result: string | undefined;

  function parseLine(chess: Chess, depth: number): GameNode[] {
    const nodes: GameNode[] = [];
    let prevFen: string | null = null;
    let lastMove: MoveNode | null = null;
    while (pos < toks.length) {
      const t = toks[pos];
      if (t.t === ')') {
        if (depth === 0) throw new Error('Unmatched ")"');
        return nodes;
      }
      if (result !== undefined && t.t !== 'c') throw new Error('Only comments may follow the game result');
      pos++;
      if (t.t === 'num') continue; // Displayed move numbers come from the position.
      if (t.t === 'm') {
        try {
          const { move, glyph } = playSan(chess, t.v);
          prevFen = move.before;
          lastMove = {
            type: 'move', san: move.san, glyph, color: move.color, number: +prevFen.split(' ')[5],
            from: move.from, to: move.to, fen: move.after,
          };
          nodes.push(lastMove);
        } catch {
          throw new Error(`Illegal or unreadable move "${t.v}" in position ${chess.fen()}`);
        }
      } else if (t.t === 'glyph') {
        if (!lastMove) throw new Error(`Stray annotation "${t.v}"`);
        lastMove.glyph = t.v;
      } else if (t.t === 'nag') {
        const g = nagToMoveGlyph(t.v);
        const e = nagToEval(t.v);
        if (g) { if (lastMove) lastMove.glyph = g; }
        else if (e) nodes.push({ type: 'eval', sym: e });
      } else if (t.t === 'ev') {
        nodes.push({ type: 'eval', sym: evalSymbol(t.v) });
      } else if (t.t === 'c') {
        const { text, cmds, tips } = parseComment(t.v);
        const wantsDiagram = 'diagram' in cmds || 'D' in cmds;
        if (tips.length && !wantsDiagram) throw new Error('[%tip ...] needs [%diagram] in the same comment');
        if (cmds.eval) nodes.push({ type: 'eval', sym: evalSymbol(cmds.eval) });
        if (text) nodes.push({ type: 'comment', text });
        if (wantsDiagram) {
          nodes.push({
            type: 'diagram', fen: chess.fen(),
            arrows: cmds.cal ? parseMarks(cmds.cal) : [],
            highlights: cmds.csl ? parseMarks(cmds.csl) : [],
            tips, caption: text,
          });
        }
      } else if (t.t === '(') {
        if (!lastMove || !prevFen) throw new Error('A variation must follow a move');
        const sNodes = parseLine(new Chess(prevFen), depth + 1);
        if (toks[pos]?.t !== ')') throw new Error('Unclosed "(" variation');
        pos++;
        nodes.push({ type: 'var', nodes: sNodes });
      } else if (t.t === 'res') {
        if (depth > 0) throw new Error('A game result is only allowed in the main line');
        result = t.v;
      }
    }
    if (depth > 0) throw new Error('Unclosed "(" variation');
    return nodes;
  }

  const nodes = parseLine(root, 0);
  return { nodes, result };
}

const RESULT_TXT: Record<string, string> = { '1-0': '1–0', '0-1': '0–1', '1/2-1/2': '½–½', '*': '*' };

export interface GameRenderOptions extends MoveStyle {
  orientation?: string;
  theme?: string;
  light?: string;
  dark?: string;
  diagramSize?: number;
  /** Reference the document-level piece sprite instead of inlining shapes in every board. */
  sprite?: boolean;
}

export function renderStaticLine(nodes: GameNode[], options: GameRenderOptions): string {
  return renderLine(nodes, 0, options, false);
}

function renderLine(nodes: GameNode[], depth: number, o: GameRenderOptions, playback = true): string {
  let html = '';
  let needNum = true;
  for (const n of nodes) {
    if (n.type === 'move') {
      let num = '';
      if (n.color === 'w') num = numHtml(`${n.number}.`);
      else if (needNum) num = numHtml(`${n.number}…`);
      const move = sanHtml(n.san + (n.glyph || ''), o);
      html += playback
        ? `<span class="mvp" data-fen="${esc(n.fen)}" data-from="${esc(n.from)}" data-to="${esc(n.to)}">${num}${move}</span> `
        : `<span class="theory-ply">${num}${move}</span> `;
      needNum = false;
    } else if (n.type === 'eval') {
      html += evalHtml(n.sym) + ' ';
    } else if (n.type === 'comment') {
      html += `<span class="comment">${esc(n.text)}</span> `;
      needNum = true;
    } else if (n.type === 'var') {
      html += `<span class="var d${Math.min(depth + 1, 3)}">(${renderLine(n.nodes, depth + 1, o, playback)})</span> `;
      needNum = true;
    } else if (n.type === 'diagram') {
      html += `<figure class="diag">${renderBoard(n.fen, {
        orientation: o.orientation, theme: o.theme, light: o.light, dark: o.dark,
        arrows: n.arrows, highlights: n.highlights, tips: n.tips, size: o.diagramSize || 260, sprite: o.sprite,
      })}${tipsLegend(n.tips)}</figure>`;
      needNum = true;
    }
  }
  return html.trim();
}

export function renderGame(game: Game, opts: GameRenderOptions = {}): string {
  const h = game.headers;
  const o: GameRenderOptions = {
    ...opts,
    orientation: (h.Orientation || opts.orientation)?.toLowerCase() === 'black' ? 'black' : 'white',
    theme: h.Theme ?? opts.theme, light: h.LightSquare ?? opts.light, dark: h.DarkSquare ?? opts.dark,
  };
  let head = '';
  if (h.White || h.Black || h.Event) {
    const players = h.White || h.Black ? `${esc(h.White || '?')} – ${esc(h.Black || '?')}` : '';
    const meta = [h.Event, h.Site, h.Date && h.Date.replace(/\.\?\?/g, '')]
      .filter((x): x is string => !!x && x !== '?')
      .map(esc)
      .join(' · ');
    head = `<header class="game-head">${players ? `<strong>${players}</strong>` : ''}${meta ? `<span>${meta}</span>` : ''}</header>`;
  }
  const res = game.result && game.result !== '*' ? ` <span class="result">${RESULT_TXT[game.result] || esc(game.result)}</span>` : '';
  return (
    `<div class="game" data-rookmargin data-start="${esc(game.startFen)}" data-orientation="${o.orientation}" data-theme="${esc(o.theme || '')}">` +
    `${head}<div class="movetext">${renderLine(game.nodes, 0, o)}${res}</div></div>\n`
  );
}
