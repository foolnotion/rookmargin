import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { linkSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this check with npm run test:package');
const consumer = mkdtempSync(join(tmpdir(), 'rookmargin-package-'));

function run(args, cwd = consumer) {
  return execFileSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 60_000 });
}

try {
  const [pack] = JSON.parse(run([npm, 'pack', '--json', '--pack-destination', consumer], root));
  const files = new Set(pack.files.map(file => file.path));
  for (const file of ['package.json', 'LICENSE', 'README.md', 'SYNTAX.md', 'THIRD_PARTY.md', 'examples/demo.md', 'examples/opera-game.md',
    'dist/index.js', 'dist/index.d.ts', 'dist/cli.js', 'dist/preview.js', 'dist/viewer.js',
    'docs/screenshots/game-playback.png', 'docs/screenshots/grouped-opening.png', 'docs/screenshots/theory-table.png']) {
    assert(files.has(file), `Tarball is missing ${file}`);
  }
  for (const file of files) {
    assert(/^(?:dist\/[^/]+\.(?:js|d\.ts)|docs\/screenshots\/[^/]+\.png|examples\/(?:demo|opera-game)\.md|package\.json|LICENSE|README\.md|SYNTAX\.md|THIRD_PARTY\.md)$/.test(file),
      `Unexpected file in tarball: ${file}`);
  }

  writeFileSync(join(consumer, 'package.json'), '{"private":true}');
  run([npm, 'install', '--omit=dev', '--omit=optional', '--ignore-scripts', '--no-audit', '--no-fund', join(consumer, pack.filename)]);
  writeFileSync(join(consumer, 'consumer.mts'), `
import { rookmargin, createRenderer, parseGame, renderGame, renderMoveRun,
  type RookmarginOptions, type FigurineMode, type GameRenderOptions, type MoveStyle } from 'rookmargin';
const figurine: FigurineMode = 'unicode';
const options: RookmarginOptions = { figurine };
const style: MoveStyle = { figurine };
const gameOptions: GameRenderOptions = { ...style, theme: 'blue' };
createRenderer(options).use(rookmargin).render('{{Nf3}}');
renderMoveRun('Nf3', style);
renderGame(parseGame('1.e4'), gameOptions);
`);
  run([join(root, 'node_modules/typescript/bin/tsc'), '--module', 'nodenext', '--strict', '--noEmit', 'consumer.mts']);
  run(['--input-type=module', '--eval', `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderDocument, renderFragment } from 'rookmargin';
assert.match(renderFragment('{{Nf3}}', { figurine: 'unicode' }), /♘/);
const viewer = readFileSync(new URL(import.meta.resolve('rookmargin/viewer.js')), 'utf8');
assert.match(renderDocument('# Demo', { viewerScript: viewer }), /<script>[\\s\\S]*DOMContentLoaded/);
`]);

  const source = '# Package smoke test\n\n```pgn\n1.e4 e5\n```\n';
  const note = join(consumer, 'note.md');
  writeFileSync(note, source);
  run([npm, 'exec', '--offline', '--', 'rookmargin', 'note.md']);
  const html = readFileSync(join(consumer, 'note.html'), 'utf8');
  assert.match(html, /<h1>Package smoke test<\/h1>[\s\S]*data-from="e2"[\s\S]*<script>[\s\S]*DOMContentLoaded/);

  const cli = join(consumer, 'node_modules/rookmargin/dist/cli.js');
  linkSync(note, join(consumer, 'hard.pdf'));
  // Windows symlink creation requires developer mode or elevated privileges.
  if (process.platform !== 'win32') symlinkSync(note, join(consumer, 'symbolic.html'));
  const invalid = [
    [[], /Expected exactly one input file/],
    [['note.md', 'extra.md'], /Expected exactly one input file/],
    [['note.md', '--unknown'], /Unknown option/],
    [['note.md', '-o'], /argument missing/],
    [['note.md', '-o', 'output.txt'], /Output must end/],
    [['note.md', '-o', 'x.html', '-o', 'y.html'], /only once/],
    [['note.html'], /overwrite the input/],
    [['note.md', '-o', 'hard.pdf'], /overwrite the input/],
    [['note.md', '-o', 'note.pdf'], /PDF export requires puppeteer-core/],
    [['preview', 'note.md', '--static'], /Unknown option/],
  ];
  if (process.platform !== 'win32') invalid.push([['note.md', '-o', 'symbolic.html'], /overwrite the input/]);
  for (const [args, diagnostic] of invalid) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: consumer, encoding: 'utf8', timeout: 5_000 });
    if (result.error) throw result.error;
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /^rookmargin: /);
    assert.match(result.stderr, diagnostic);
    assert.doesNotMatch(result.stderr, /\n\s+at /);
  }
  assert.equal(readFileSync(note, 'utf8'), source);
  assert.equal(readFileSync(join(consumer, 'note.html'), 'utf8'), html);
  console.log('Tarball contents, installed ESM and types, viewer, CLI, and overwrite protection passed.');
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
