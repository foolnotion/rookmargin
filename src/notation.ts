// Notation helpers: figurines, move glyphs (!, ?, !? ...), evaluation symbols.
import { DEJAVU, pieceId, type PieceKey } from './pieces.js';

export const esc = (s: unknown): string =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Outline glyphs are the usual choice for figurine algebraic notation.
const FIGURINE: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' };

export type FigurineMode = 'svg' | 'unicode' | false;
export interface MoveStyle {
  figurine?: FigurineMode;
}

export const GLYPH_CLASS: Record<string, string> = {
  '!!': 'brilliant',
  '!': 'good',
  '!?': 'interesting',
  '?!': 'dubious',
  '?': 'mistake',
  '??': 'blunder',
};

// PGN Numeric Annotation Glyphs
const NAG_MOVE: Record<number, string> = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!' };
const NAG_EVAL: Record<number, string> = { 10: '=', 11: '=', 13: '∞', 14: '⩲', 15: '⩱', 16: '±', 17: '∓', 18: '+−', 19: '−+' };
export const nagToMoveGlyph = (n: number): string | undefined => NAG_MOVE[n];
export const nagToEval = (n: number): string | undefined => NAG_EVAL[n];

// ASCII evaluation shorthand -> typographic symbol
const EVAL_TEXT: Record<string, string> = {
  '+-': '+−', '-+': '−+', '+/-': '±', '-/+': '∓', '+/=': '⩲', '=/+': '⩱', '=': '=', '~': '∞',
};
export const EVAL_TOKEN_RE = /^(\+\/-|-\/\+|\+\/=|=\/\+|\+-|-\+|~|=)(?![\w])/;

export function evalSymbol(raw: string): string {
  const s = String(raw).trim();
  if (EVAL_TEXT[s]) return EVAL_TEXT[s];
  if (/^#-?\d+$/.test(s)) return s; // mate scores
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    const n = parseFloat(s);
    return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2);
  }
  return s;
}

export const evalHtml = (sym: string): string => `<span class="eval">${esc(sym)}</span>`;

function fig(p: string, mode: FigurineMode): string {
  if (mode === 'unicode') return `<span class="fig">${FIGURINE[p]}</span>`;
  // Inline SVG figurine: font-independent. The hidden letter keeps copy/paste and screen readers working.
  const id = pieceId(DEJAVU.name, 'o', p.toLowerCase() as PieceKey);
  return `<span class="fig"><svg viewBox="-470 -860 940 900" aria-hidden="true" focusable="false"><use href="#${id}"/></svg><span class="sr">${p}</span></span>`;
}

/** Render one SAN move (optionally with trailing !/? glyphs) as HTML. */
export function sanHtml(san: string, { figurine = 'unicode' }: MoveStyle = {}): string {
  const m = /^(.*?)([!?]{1,2})?$/.exec(san)!;
  const glyph = m[2];
  let out = esc(m[1].replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O'));
  if (figurine) {
    out = out.replace(/^([KQRBN])/, (_, p: string) => fig(p, figurine)).replace(/=([QRBN])/, (_, p: string) => '=' + fig(p, figurine));
  }
  const g = glyph ? `<span class="g g-${GLYPH_CLASS[glyph] || 'good'}">${glyph}</span>` : '';
  return `<span class="mv">${out}${g}</span>`;
}

export const numHtml = (text: string): string => `<span class="num">${esc(text)}</span>`;
