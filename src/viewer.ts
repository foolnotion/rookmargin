// Optional browser script: turns every .game[data-rookmargin] into a playable viewer.
// Plain DOM, no dependencies. Without it the page stays a readable static document.
import { renderBoard } from './board.js';
import { DEJAVU, spriteHtml } from './pieces.js';

const LAST = '#e0c030';

function lineMoves(container: Element): HTMLElement[] {
  return Array.from(container.children).filter((c): c is HTMLElement => c.classList.contains('mvp'));
}

/** Position to show when stepping back from `el`: previous move in its line, else (variations) the move before the branch point. */
function prevOf(el: HTMLElement): HTMLElement | null {
  const c = el.parentElement!;
  const ms = lineMoves(c);
  const i = ms.indexOf(el);
  if (i > 0) return ms[i - 1];
  if (c.classList.contains('var')) {
    let m: Element | null = c.previousElementSibling;
    while (m && !m.classList.contains('mvp')) m = m.previousElementSibling;
    return m ? prevOf(m as HTMLElement) : null;
  }
  return null;
}

let active: { prev(): void; next(): void; first(): void; last(): void; flip(): void } | null = null;

function setup(root: HTMLElement): void {
  const start = root.dataset.start!;
  let flipped = root.dataset.orientation === 'black';
  const main = root.querySelector<HTMLElement>('.movetext');
  if (!main) return;

  const viewer = document.createElement('div');
  viewer.className = 'viewer';
  const boardBox = document.createElement('div');
  boardBox.className = 'vb';
  const controls = document.createElement('div');
  controls.className = 'vc';
  viewer.append(boardBox, controls);
  root.insertBefore(viewer, main);
  root.classList.add('live');

  let cur: HTMLElement | null = null;
  const theme = root.dataset.theme || undefined;

  function show(el: HTMLElement | null): void {
    cur?.classList.remove('active');
    cur = el;
    el?.classList.add('active');
    const fen = el ? el.dataset.fen! : start;
    const hl = el ? [el.dataset.from!, el.dataset.to!].map((sq) => ({ color: LAST, sq })) : [];
    boardBox.innerHTML = renderBoard(fen, { orientation: flipped ? 'black' : 'white', highlights: hl, size: 300, theme, sprite: true });
  }
  const api = {
    prev: () => show(cur ? prevOf(cur) : null),
    next: () => {
      if (!cur) return show(main.querySelector<HTMLElement>(':scope > .mvp'));
      const ms = lineMoves(cur.parentElement!);
      show(ms[ms.indexOf(cur) + 1] ?? cur);
    },
    first: () => show(null),
    last: () => {
      const ms = lineMoves(cur ? cur.parentElement! : main);
      show(ms[ms.length - 1] ?? null);
    },
    flip: () => { flipped = !flipped; show(cur); },
  };
  const btn = (label: string, aria: string, fn: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => { active = api; fn(); });
    controls.append(b);
  };
  btn('⏮', 'Start position', api.first);
  btn('◀', 'Previous move', api.prev);
  btn('▶', 'Next move', api.next);
  btn('⏭', 'End of line', api.last);
  btn('⇅', 'Flip board', api.flip);

  root.addEventListener('click', (e) => {
    const m = (e.target as Element).closest<HTMLElement>('.mvp');
    if (m && root.contains(m)) { active = api; show(m); }
  });
  root.addEventListener('mouseenter', () => { active = api; });
  show(null);
}

function init(): void {
  const games = document.querySelectorAll<HTMLElement>('.game[data-rookmargin]');
  if (!games.length) return;
  if (!document.getElementById('rookmargin-sprite')) document.body.insertAdjacentHTML('beforeend', spriteHtml(DEJAVU));
  games.forEach(setup);
  document.addEventListener('keydown', (e) => {
    if (!active || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const map: Record<string, () => void> = {
      ArrowLeft: active.prev, ArrowRight: active.next, Home: active.first, End: active.last, f: active.flip,
    };
    const fn = map[e.key];
    if (fn) { e.preventDefault(); fn(); }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
