import { CBURNETT, CBURNETT_NOTICE } from './piece-data.js';

export type PieceKey = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type BoardPiece = PieceKey | Uppercase<PieceKey>;
const PIECE_KEYS: readonly PieceKey[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const BOARD_PIECES = [...PIECE_KEYS, ...PIECE_KEYS.map(key => key.toUpperCase() as Uppercase<PieceKey>)];

export interface PieceSet {
  name: string;
  credit?: string;
  /** Filled silhouettes. Path data in a 1000-unit em box: origin = horizontal centre / baseline, y points down. */
  solid: Record<PieceKey, string>;
  /** Optional separate glyphs for figurines in running text. */
  outline?: Record<PieceKey, string>;
}

export const pieceId = (set: string, kind: 's' | 'o', key: PieceKey): string => `rookmargin-${set}-${kind}-${key}`;

export function burnettId(piece: BoardPiece): string {
  const key = piece.toLowerCase();
  return `rookmargin-cburnett-${piece === key ? 'b' : 'w'}-${key}`;
}

export function burnettDefs(pieces: Iterable<BoardPiece> = BOARD_PIECES): string {
  let out = `<metadata>${CBURNETT_NOTICE}</metadata>`;
  for (const piece of pieces) {
    const key = piece.toLowerCase() as PieceKey;
    const side = piece === key ? 'b' : 'w';
    out += `<g id="${burnettId(piece)}">${CBURNETT[side][key]}</g>`;
  }
  return out;
}

export function pieceDefs(set: PieceSet, keys: Iterable<PieceKey> = PIECE_KEYS, outlines = false): string {
  let out = '';
  for (const key of keys) {
    out += `<path id="${pieceId(set.name, 's', key)}" d="${set.solid[key]}"/>`;
    if (outlines && set.outline) out += `<path id="${pieceId(set.name, 'o', key)}" d="${set.outline[key]}"/>`;
  }
  return out;
}

/** Hidden sprite referenced by <use href="#rookmargin-…">. Emitted once per document. */
export function spriteHtml(set?: PieceSet): string {
  const defs = set ? pieceDefs(set, PIECE_KEYS, true) : burnettDefs();
  return `<svg id="rookmargin-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${defs}</defs></svg>`;
}
