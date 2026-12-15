import test from 'node:test';
import assert from 'node:assert/strict';
import { renderFragment, renderBoard } from '../src/index.js';
import { parseGame, renderGame } from '../src/pgn.js';

test('inline moves get figurines and coloured glyphs', () => {
  const h = renderFragment('{{12.Nxf7!! Qh5?}}');
  assert.match(h, /<use href="#rookmargin-cburnett-w-n"\/><\/svg><span class="sr">N<\/span><\/span>xf7<span class="g g-brilliant">!!/);
  assert.match(renderFragment('{{Nf3}}', { figurine: 'unicode' }), /♘/);
  assert.match(renderFragment('{{Nf3}}', { figurine: false }), /<span class="mv">Nf3<\/span>/);
  assert.match(h, /g-mistake/);
});

test('promotion and castling', () => {
  const h = renderFragment('{{e8=Q+ O-O-O}}');
  assert.match(h, /e8=<span class="fig">.*rookmargin-cburnett-w-q/);
  assert.match(h, /O-O-O/);
});

test('nested variations parse and attach to the right position', () => {
  const g = parseGame('1. e4 e5 2. Nf3 (2. Bc4 Nf6 (2... Bc5)) 2... Nc6 *');
  const v = g.nodes.find((n) => n.type === 'var');
  assert.equal(v.nodes[0].san, 'Bc4');
  assert.ok(v.nodes.some((n) => n.type === 'var'));
});

test('PGN results terminate the main line and cannot appear in variations', () => {
  assert.throws(() => parseGame('[Result "1-0"]\n1.e4 (1.d4 0-1)'), /only allowed in the main line/);
  assert.throws(() => parseGame('1.e4 1-0 e5'), /Only comments may follow/);
  assert.throws(() => parseGame('1.e4 1-0 0-1'), /Only comments may follow/);
  assert.throws(() => parseGame('1.e4 1-0 {Done} 2...'), /Only comments may follow/);
  assert.equal(parseGame('[Result "1-0"]\n1.e4 1/2-1/2{Agreed draw}').result, '1/2-1/2');
  assert.equal(parseGame('[Result "0-1"]\n1.e4 e5').result, '0-1');
});

test('validated PGN displays canonical SAN with the original annotation and rejects null moves', () => {
  const game = parseGame('1.e2e4 e7e5 2.Ng1f3!?');
  assert.deepEqual(game.nodes.map(n => n.type === 'move' && [n.san, n.glyph]), [
    ['e4', undefined], ['e5', undefined], ['Nf3', '!?'],
  ]);
  assert.throws(() => parseGame('1.e4 --'), /Illegal or unreadable move/);
  for (const token of ['e2e4mistake', 'Ke2e4extra', 'e2e4=']) {
    assert.throws(() => parseGame(`1.${token}`), /Illegal or unreadable move/);
  }
  const theory = '```theory\n1.e4\n{[%plan Wait][%tag optional] Wait a turn.}\n1...--\n```';
  assert.match(renderFragment(theory), /branch A \(Wait\): Illegal or unreadable move/);
});

test('tag-shaped prose in a PGN comment does not affect game headers', () => {
  const game = parseGame('\n[Event "Study"]\n\n[White "Ada"]\n{A quoted tag:\n[FEN "not a starting position"]\n[White "Not a player"]\n}\n1.e4');
  assert.equal(game.headers.Event, 'Study');
  assert.equal(game.headers.White, 'Ada');
  assert.equal(game.headers.FEN, undefined);
  assert.deepEqual(game.nodes[0], { type: 'comment', text: 'A quoted tag: [FEN "not a starting position"] [White "Not a player"]' });
  assert.equal(game.nodes[1].type, 'move');
});

test('diagram marker produces a board with arrows', () => {
  const h = renderFragment('```pgn\n1. e4 {[%diagram][%cal Ge2e4]} e5\n```');
  assert.match(h, /<svg class="board"/);
  assert.match(h, /<polygon/);
});

test('illegal move is reported, not thrown', () => {
  const h = renderFragment('```pgn\n1. e4 e4\n```');
  assert.match(h, /chess-error/);
});

test('coloured text and normal links coexist', () => {
  const h = renderFragment('[hot]{red} and [link](http://x.y)');
  assert.match(h, /style="color:red;"/);
  assert.match(h, /<a href="http:\/\/x.y">link<\/a>/);
});

test('opening table with boards', () => {
  const h = renderFragment('```opening\nboards: yes\nECO | Opening | Moves | Eval\nB90 | Najdorf | 1.e4 c5 2.Nf3 d6 | +/=\n```');
  assert.match(h, /table class="openings"/);
  assert.match(h, /class="ob"/);
});

test('compact opening tables share a prefix through White’s move and keep full final positions', () => {
  const h = renderFragment(`\`\`\`opening
layout: compact
boards: yes
B90 | Najdorf | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 | +/=
B70 | Dragon | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 | =
B50 | Early stop | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 | =
\`\`\``, { figurine: false });
  const [prefix, body] = h.split('</thead>');
  assert.match(prefix, /Shared line.*>5\.<\/span> <span class="moves"><span class="mv">Nc3/);
  assert.doesNotMatch(body, /<span class="mv">Nc3/);
  assert.match(body, /class="num">5…<\/span> <span class="moves"><span class="mv">a6/);
  assert.match(body, /class="num">5…<\/span> <span class="moves"><span class="mv">g6/);
  assert.match(body, />Ends here</);
  assert.match(body, /aria-label="Chess position rnbqkb1r\/1p2pppp\/p2p1n2\//);
  assert.match(body, /aria-label="Chess position rnbqkb1r\/pp2pp1p\/3p1np1\//);
});

test('compact tables do not hide differing annotations or drop turns without a common prefix', () => {
  const h = renderFragment(`\`\`\`opening
layout: compact
ECO | Eval | Move | Note
C20 | +/= | e4! e5 $14 | Open game
B20 | = | e4? c5 $6 | Sicilian
\`\`\``);
  assert.doesNotMatch(h, /Shared line/);
  assert.match(h, /class="num">1\.<\/span> <span class="moves"><span class="mv">e4<span class="g g-good">!.*e5<\/span> <span class="eval">⩲/);
  assert.match(h, /class="num">1\.<\/span> <span class="moves"><span class="mv">e4<span class="g g-mistake">\?.*c5<\/span> <span class="g">\?!/);
  assert.match(h, /class="eval">⩲<\/span><\/td><td class="moves-cell">.*<td>Open game<\/td>/);
});

test('opening lists with boards and compact or grouped layouts require one legal line per row', () => {
  for (const layout of ['boards: yes', 'layout: compact', 'layout: grouped']) {
    for (const [moves, message] of [
      ['1.e5', /Illegal move &quot;e5&quot;/],
      ['1.e4 (1.d4) e5', /Expected a single line of moves/],
      ['1.', /Missing moves in opening &quot;Study&quot;/],
      ['', /Missing moves in opening &quot;Study&quot;/],
      ['1.e4 --', /Illegal move &quot;--&quot;/],
      ['1.e2e4mistake', /Illegal move &quot;e2e4mistake&quot;/],
      ['1.e4 * 1...', /Nothing may follow the result/],
    ] as const) {
      const h = renderFragment(`\`\`\`opening\n${layout}\nC20 | Study | ${moves} | =\n\`\`\``);
      assert.match(h, /class="chess-error"/);
      assert.match(h, message);
    }
  }
  const h = renderFragment('```opening\nboards: yes\nC20 | Study | 1.e2e4 e7e5 | =\n```');
  assert.match(h, /class="ob".*class="mv">e4<\/span>.*class="mv">e5<\/span>/);
  assert.doesNotMatch(h, />e2e4</);
  assert.match(renderFragment('```opening\nC20 | Study | 1.e5 | =\n```'), /class="mv">e5/);
});

test('grouped openings share nested prefixes, keep early stops, and order groups by first appearance', () => {
  const h = renderFragment(`\`\`\`opening
layout: grouped
ECO | Opening | Moves | Eval | Note
C60 | Early stop | e4 e5 Nf3 Nc6 Bb5 | = | Stops at the branch
C20 | Centre Game | e4 e5 d4 exd4 | = | Other branch
C68 | Exchange | e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 | +/=
C70 | Retreat | e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 | =
\`\`\``, { figurine: false });
  assert.match(h, /<thead>.*Shared line.*class="mv">e4.*class="mv">e5.*<\/thead>/);
  assert.equal(h.match(/class="mv">Bb5</g)?.length, 1);
  assert.equal(h.match(/class="mv">a6</g)?.length, 1);
  assert.match(h, /Branch 1<\/strong>.*<td>Early stop<\/td>.*title="Branch 1">1<\/span>.*Ends here.*Stops at the branch.*Branch 1\.1<\/strong>.*>3…<\/span>.*class="mv">a6.*<td>Exchange<\/td>.*title="Branch 1\.1">1\.1<\/span>.*>4\.<\/span>.*class="mv">Bxc6.*<td>Retreat<\/td>.*<td>Centre Game<\/td>/);
});

test('grouped openings work without a common root and retain each identical line’s metadata and board', () => {
  const h = renderFragment(`\`\`\`opening
layout: grouped
boards: yes
C20 | First study | 1.e4 e5 | +/=
D00 | Queen pawn | 1.d4 d5 | =
C20 | Second study | 1.e4 e5 | =
\`\`\``);
  assert.doesNotMatch(h, /Shared line/);
  assert.match(h, /Branch 1<\/strong>.*class="mv">e4.*class="mv">e5/);
  assert.match(h, /<td>First study<\/td>.*Ends here.*class="eval">⩲.*<td>Second study<\/td>.*Ends here.*class="eval">=.*<td>Queen pawn<\/td>.*class="mv">d4/);
  assert.equal(h.match(/aria-label="Chess position rnbqkbnr\/pppp1ppp\/8\/4p3\/4P3\//g)?.length, 2);
});

test('theory continuations start from the same Black-to-move position and share destination labels', () => {
  const html = renderFragment(`\`\`\`theory
{[%stats 61 44 68]}
1.e4 {[%diagram][%csl Yd5]}
{[%plan Challenge the centre][%tag typical] Develop the queen after the exchange.}
1...d5 $1 2.exd5 Qxd5 {[%eval 0.35]}
{[%plan Recapture with a knight][%tag optional] Develop instead of recapturing at once.}
1...d5 2.exd5 Nf6
\`\`\``, { figurine: 'unicode' });
  assert.match(html, /\+61 =44 −68 \(48%\)/);
  assert.match(html, /Black to move\. Branches: A, B on d5/);
  assert.match(html, /class="hl".*class="board-square-label"[^>]*>.*>A·B<\/text>/);
  assert.match(html, /class="num">1…<\/span>.*d5<span class="g g-good">!/);
  assert.match(html, /class="eval">\+0\.35<\/span>/);
  assert.match(html, /♘.*f6/);
  assert.doesNotMatch(html, /data-rookmargin|class="chess-error"/);
});

test('theory errors name the affected branch', () => {
  const first = '{[%plan Occupy the centre][%tag typical] Support development.}\n1.e4';
  for (const [branch, message] of [
    ['{[%plan Push immediately][%tag forced] Claim space.}\n1.e5', /branch B \(Push immediately\): Illegal/],
    ['{[%plan Push immediately][%tag rare] Claim space.}\n1.e4', /branch B: \[%tag\]/],
    ['{[%plan Push immediately][%tag forced]}\n1.e4', /branch B: add a why-note/],
    ['{[%plan Push immediately][%tag forced] Claim space.}', /branch B \(Push immediately\): missing continuation/],
  ] as const) {
    assert.match(renderFragment(`\`\`\`theory\n${first}\n${branch}\n\`\`\``), message);
  }
});

test('tooltips from fen block and from PGN comments', () => {
  const a = renderFragment('```fen\nstart\ntip: e4 | centre pawn\n```');
  assert.match(a, /class="tip"/);
  assert.match(a, /tips-legend/);
  const b = renderFragment('```pgn\n1. e4 {[%diagram][%tip e4 hello there]} e5\n```');
  assert.match(b, /hello there/);
  const c = renderFragment('```pgn\n1. e4 {[%tip e4 oops]} e5\n```');
  assert.match(c, /chess-error/);
});

test('custom colour marks, theme and square colours', () => {
  const h = renderFragment('```fen\nstart\narrows: orange:e2e4\nhighlight: #0af:d4\ntheme: green\nlight: #fff\n```');
  assert.match(h, /stroke:orange/);
  assert.match(h, /fill:#0af/);
  assert.match(h, /theme-green/);
  assert.match(h, /--sq-light:#fff/);
  assert.match(renderFragment('```fen\nstart\narrows: Qxx\n```'), /chess-error/);
});

test('pieces are vector: sprite emitted once, boards reference it', () => {
  const h = renderFragment('```fen\nstart\n```\n\n```fen\nstart\n```');
  assert.equal(h.match(/id="rookmargin-sprite"/g)?.length, 1);
  assert.doesNotMatch(h, /♟|♙/);
  assert.match(h, /<use class="piece" href="#rookmargin-cburnett-b-k"/);
  assert.match(h, /<use class="piece" href="#rookmargin-cburnett-w-k"/);
  assert.equal(renderFragment('plain *markdown*').includes('rookmargin-sprite'), false);
});

test('standalone renderBoard is self-contained (inline defs only for used pieces)', () => {
  const svg = renderBoard('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  assert.match(svg, /<g id="rookmargin-cburnett-b-k">/);
  assert.match(svg, /<g id="rookmargin-cburnett-w-k">/);
  assert.doesNotMatch(svg, /rookmargin-cburnett-[wb]-q/);
});

test('PGN board headers override only the styling options they specify', () => {
  const game = parseGame('[DarkSquare "#475569"]\n1.e4 {[%diagram]}');
  const html = renderGame(game, { theme: 'blue', light: '#fff', dark: '#000' });
  assert.match(html, /data-theme="blue"/);
  assert.match(html, /class="board theme-blue"[^>]*style="--sq-light:#fff;--sq-dark:#475569"/);
});

test('game rendering escapes attribute values and resolves orientation to a side', () => {
  const game = parseGame('[Orientation "BLACK"]\n1.e4');
  assert.match(renderGame(game), /data-orientation="black"/);
  game.headers.Orientation = 'unknown';
  game.startFen += ' "&"';
  const move = game.nodes.find(node => node.type === 'move')!;
  move.fen += ' "&"';
  const html = renderGame(game);
  assert.match(html, /data-start="[^"\n]* &quot;&amp;&quot;" data-orientation="white"/);
  assert.match(html, /data-fen="[^"\n]* &quot;&amp;&quot;" data-from="e2" data-to="e4"/);
});

test('moves carry playback data attributes', () => {
  const h = renderFragment('```pgn\n1. e4 e5 (1... c5)\n```');
  assert.match(h, /data-rookmargin data-start=/);
  assert.match(h, /class="mvp" data-fen="[^"]+" data-from="e2" data-to="e4"/);
  assert.equal(h.match(/class="mvp"/g)?.length, 3);
});
