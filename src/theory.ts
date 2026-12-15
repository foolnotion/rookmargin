import { START_FEN, renderBoard, tipsLegend } from './board.js';
import { esc, type MoveStyle } from './notation.js';
import { parseMovetext, renderStaticLine, type MoveNode } from './pgn.js';

const METADATA = /\[%(stats|plan|tag)(?:\s+([^\]]*))?\]/g;
const TAGS = /^(forced|typical|optional)$/;

function formatStats(value: string): string {
  if (!/^\d+\s+\d+\s+\d+$/.test(value)) throw new Error('[%stats] needs White wins, draws, and Black wins as three nonnegative integers');
  const [wins, draws, losses] = value.split(/\s+/).map(value => BigInt(value));
  const total = wins + draws + losses;
  const score = total ? ` (${((2n * wins + draws) * 100n + total) / (2n * total)}%)` : '';
  return `+${wins} =${draws} −${losses}${score}`;
}

function branchLetter(index: number): string {
  let letter = '';
  for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + (n - 1) % 26) + letter;
  }
  return letter;
}

function parseTheory(source: string) {
  let stats = '';
  let start = 0;
  let prefix: string | undefined;
  const branches: { letter: string; plan: string; tag: string; why: string; text: string }[] = [];
  // Match whole PGN comments, including semicolon comments, so text inside one cannot start a branch.
  for (const comment of source.matchAll(/\{[^}]*\}|;[^\n]*/g)) {
    const raw = comment[0];
    if (raw[0] !== '{') continue;
    const fields = new Map<string, string>();
    let duplicate: string | undefined;
    const why = raw.slice(1, -1).replace(METADATA, (_, key: string, value?: string) => {
      if (fields.has(key)) duplicate = key;
      fields.set(key, value?.trim() ?? '');
      return '';
    }).replace(/\s+/g, ' ').trim();
    if (!fields.size) continue;

    const i = comment.index;
    const end = i + raw.length;
    const lineEnd = source.indexOf('\n', end);
    const standalone = !raw.includes('\n') && !source.slice(source.lastIndexOf('\n', i - 1) + 1, i).trim() &&
      !source.slice(end, lineEnd < 0 ? source.length : lineEnd).trim();
    const letter = branchLetter(branches.length);
    const context = fields.has('stats') ? 'Theory stats' : `Theory branch ${letter}`;
    if (!standalone) throw new Error(`${context}: put metadata in a standalone one-line comment`);
    if (duplicate) throw new Error(`${context}: duplicate [%${duplicate}]`);
    if (fields.has('stats')) {
      if (stats || branches.length || source.slice(0, i).trim() || fields.size !== 1 || why) {
        throw new Error('Theory stats: put a single [%stats] comment before the shared moves');
      }
      stats = formatStats(fields.get('stats')!);
    } else {
      const plan = fields.get('plan');
      const tag = fields.get('tag');
      if (!plan) throw new Error(`${context}: missing [%plan] label`);
      if (!tag || !TAGS.test(tag)) throw new Error(`${context}: [%tag] must be forced, typical, or optional`);
      if (!why) throw new Error(`${context}: add a why-note after the directives`);
      if (branches.length) branches[branches.length - 1].text = source.slice(start, i);
      else prefix = source.slice(start, i);
      branches.push({ letter, plan, tag, why, text: '' });
    }
    start = end;
  }
  if (prefix === undefined) throw new Error('Theory table needs at least one [%plan] branch');
  branches[branches.length - 1].text = source.slice(start);
  return { stats, prefix, branches };
}

function parseLine(text: string, fen: string, context: string) {
  try {
    const { nodes, result } = parseMovetext(text, fen);
    if (result !== undefined || nodes.some(node => node.type === 'var')) {
      throw new Error('expected one line of moves without variations or a game result');
    }
    return nodes;
  } catch (error) {
    throw new Error(`${context}: ${(error as Error).message}`);
  }
}

export function renderTheory(source: string, style: MoveStyle): string {
  const { stats, prefix, branches } = parseTheory(source);
  const shared = parseLine(prefix, START_FEN, 'Theory shared line');
  let fen = START_FEN;
  let mainDiagram = -1;
  for (const [i, node] of shared.entries()) {
    if (node.type === 'move') { fen = node.fen; mainDiagram = -1; }
    else if (node.type === 'diagram') mainDiagram = i;
  }

  const renderOptions = { ...style, sprite: true };
  const labels = new Map<string, string[]>();
  let cards = '';
  for (const { letter, plan, tag, why, text } of branches) {
    const context = `Theory branch ${letter} (${plan})`;
    const nodes = parseLine(text, fen, context);
    const first = nodes.find((node): node is MoveNode => node.type === 'move');
    if (!first) throw new Error(`${context}: missing continuation moves`);
    const onSquare = labels.get(first.to);
    if (onSquare) onSquare.push(letter);
    else labels.set(first.to, [letter]);
    const note = esc(why);
    cards += `<li><div class="theory-plan"><strong class="theory-letter">${letter}</strong> <strong>${esc(plan)}</strong> ` +
      `<span class="theory-tag">${tag}</span></div><div class="theory-moves">${renderStaticLine(nodes, renderOptions)}</div>` +
      `<details class="theory-why"><summary>Why?</summary><p>${note}</p></details>` +
      `<p class="theory-print-why"><strong>Why:</strong> ${note}</p></li>`;
  }

  const diagram = mainDiagram < 0 ? undefined : shared.splice(mainDiagram, 1)[0];
  const marks = diagram?.type === 'diagram' ? diagram : undefined;
  const locations = [...labels].map(([sq, letters]) => `${letters.join(', ')} on ${sq}`).join('; ');
  const board = renderBoard(fen, {
    sprite: true, squareLabels: labels, arrows: marks?.arrows, highlights: marks?.highlights, tips: marks?.tips,
    label: `Opening decision, ${fen.split(' ')[1] === 'w' ? 'White' : 'Black'} to move. Branches: ${locations}.`,
  });
  const moves = renderStaticLine(shared, renderOptions);
  return `<section class="theory" aria-label="Opening theory"><div class="theory-position">` +
    `<header><div><strong>Moves so far:</strong> ${moves || 'Starting position'}</div>` +
    `${stats ? `<div class="theory-stats" aria-label="Results from White’s perspective">${stats}</div>` : ''}</header>` +
    `<figure class="theory-board">${board}${tipsLegend(marks?.tips)}</figure></div>` +
    `<ol class="theory-branches" role="list">${cards}</ol></section>\n`;
}
