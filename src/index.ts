import MarkdownIt from 'markdown-it';
import rookmargin, { renderMoveRun, type RookmarginOptions } from './plugin.js';
import { CSS } from './style.js';

export { rookmargin, CSS, renderMoveRun };
export type { RookmarginOptions };
export { renderBoard, parseFen, parseMarks, parseTip, START_FEN } from './board.js';
export type { BoardOptions, Mark, Tip } from './board.js';
export { parseGame, renderGame } from './pgn.js';
export type { Game, GameNode, GameRenderOptions, MoveNode } from './pgn.js';
export type { FigurineMode, MoveStyle } from './notation.js';
export { DEJAVU, spriteHtml } from './pieces.js';
export type { PieceSet, PieceKey } from './pieces.js';

export function createRenderer(options: RookmarginOptions = {}): InstanceType<typeof MarkdownIt> {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  md.use(rookmargin, options);
  return md;
}

/** Markdown -> HTML fragment (includes the shared piece sprite when chess content is present). */
export function renderFragment(src: string, options: RookmarginOptions = {}): string {
  return createRenderer(options).render(src, {});
}

export interface DocumentOptions extends RookmarginOptions {
  title?: string;
  /** Contents of dist/viewer.js. When given, games become playable (inlined, works offline). */
  viewerScript?: string;
}

/** Markdown -> complete HTML document with embedded rookmargin styles and optional playback. */
export function renderDocument(src: string, { title, viewerScript, ...opts }: DocumentOptions = {}): string {
  const body = renderFragment(src, opts);
  const t = title || /^#\s+(.+)$/m.exec(src)?.[1] || 'Chess document';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.replace(/</g, '&lt;')}</title>
<style>${CSS}</style></head>
<body>
${body}${viewerScript ? `<script>${viewerScript.replace(/<\/script/gi, '<\\/script')}</script>\n` : ''}</body></html>
`;
}
