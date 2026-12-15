// Piece sets as SVG path data. A set is mono (one shape per piece type, coloured by fill/stroke),
// with an optional outline variant used for figurines in running text.
export type PieceKey = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export const PIECE_KEYS: PieceKey[] = ['k', 'q', 'r', 'b', 'n', 'p'];

export interface PieceSet {
  name: string;
  credit?: string;
  /** Filled silhouettes. Path data in a 1000-unit em box: origin = horizontal centre / baseline, y points down. */
  solid: Record<PieceKey, string>;
  /** Optional outline glyphs (white-piece style) used for figurines. */
  outline?: Record<PieceKey, string>;
}

export { DEJAVU } from './piece-data.js';

export type Kind = 's' | 'o';
export const pieceId = (set: string, kind: Kind, k: PieceKey): string => `rookmargin-${set}-${kind}-${k}`;

export function pieceDefs(set: PieceSet, kinds: Kind[] = ['s', 'o']): string {
  let out = '';
  for (const kind of kinds) {
    const src = kind === 's' ? set.solid : set.outline;
    if (!src) continue;
    for (const k of PIECE_KEYS) out += `<path id="${pieceId(set.name, kind, k)}" d="${src[k]}"/>`;
  }
  return out;
}

/** Hidden sprite referenced by <use href="#rookmargin-…">. Emitted once per document. */
export function spriteHtml(set: PieceSet): string {
  return `<svg id="rookmargin-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${pieceDefs(set)}</defs></svg>`;
}
