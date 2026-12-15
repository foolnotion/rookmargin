export const CSS = `
:root { --fg:#222; --muted:#6b6b6b; --accent:#7a4b1e; }
* { box-sizing: border-box; }
body { font: 17px/1.6 Georgia, "Times New Roman", serif; color: var(--fg); max-width: 46em; margin: 2.5em auto; padding: 0 1.2em; }
h1,h2,h3 { line-height: 1.25; font-family: "Helvetica Neue", Arial, sans-serif; break-after: avoid; page-break-after: avoid; }
h1 { font-size: 2em; border-bottom: 2px solid #e5d9c5; padding-bottom: .25em; }
code, pre { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: .9em; }
pre { background: #f6f3ee; padding: .8em 1em; border-radius: 6px; overflow-x: auto; }
blockquote { border-left: 4px solid #e5d9c5; margin-left: 0; padding-left: 1em; color: #444; }

/* moves */
.fig { font-family: "DejaVu Sans", "Noto Sans Symbols 2", "Segoe UI Symbol", "Apple Symbols", sans-serif; font-size: 1.05em; line-height: 1; }
.fig svg { width: 1.02em; height: 1em; vertical-align: -.17em; fill: currentColor; overflow: visible; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.mv, .mvp { white-space: nowrap; }
.num { color: var(--muted); margin-right: .12em; font-size: .92em; }
.g { font-weight: 700; margin-left: .04em; }
.g-brilliant { color: #129a94; } .g-good { color: #2e8b3d; } .g-interesting { color: #3d6fcf; }
.g-dubious { color: #c58700; } .g-mistake { color: #e0701b; } .g-blunder { color: #c62828; }
.eval { display: inline-block; background: #eceff6; color: #2b3a67; border-radius: 4px; padding: 0 .35em; font-size: .88em; font-family: "DejaVu Sans", sans-serif; }
.moves { white-space: normal; }
.result { font-weight: 700; }

/* games */
.game { margin: 1.2em 0; padding: .6em .9em; background: #fbf9f5; border: 1px solid #ece4d6; border-radius: 8px; }
.game-head { display: flex; gap: .8em; align-items: baseline; flex-wrap: wrap; font-family: "Helvetica Neue", Arial, sans-serif; font-size: .9em; margin-bottom: .4em; }
.game-head span { color: var(--muted); }
.movetext > .mvp { font-weight: 600; }
.var { font-weight: 400; color: #555; }
.var.d2 { color: #777; } .var.d3 { color: #888; }
.comment { font-style: italic; color: #333; }
.paren { color: var(--muted); }

/* interactive playback (only active when the viewer script is present) */
.viewer { display: flex; flex-direction: column; align-items: center; gap: .5em; margin: .2em 0 .8em; }
.viewer .vb { line-height: 0; }
.viewer .vb svg { border-radius: 3px; box-shadow: 0 1px 4px rgba(0,0,0,.25); max-width: 100%; height: auto; }
.viewer .vc { display: flex; gap: .35em; }
.viewer button { font: inherit; font-size: .95em; min-width: 2.6em; padding: .25em .6em; border: 1px solid #d8ccb6; background: #fff; border-radius: 6px; cursor: pointer; color: #333; }
.viewer button:hover { background: #f3ebdc; }
.viewer button:focus-visible { outline: 2px solid #2d7ff9; outline-offset: 1px; }
.game.live .mvp { cursor: pointer; border-radius: 3px; }
.game.live .mvp:hover { background: #f0e6d2; }
.game.live .mvp.active { background: #ffe9a8; outline: 1px solid #e3c25a; }

/* diagrams */
figure.diag { display: block; margin: .8em auto; text-align: center; break-inside: avoid; page-break-inside: avoid; }
figure.diag svg { max-width: 100%; height: auto; border-radius: 3px; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
figcaption { font-size: .85em; color: var(--muted); margin-top: .3em; }
.mini { display: inline-block; vertical-align: middle; margin: 0 .2em; line-height: 0; }
.mini svg { border-radius: 2px; box-shadow: 0 1px 3px rgba(0,0,0,.25); }
svg.board text.coord { fill: #6b5a45; font-family: Arial, sans-serif; }

/* board themes + tooltip styling (override these variables to restyle) */
svg.board { --tip-bg: #1f2430; --tip-fg: #fff; --tip-dot: #2d7ff9; }
svg.board.theme-green { --sq-light: #eeeed2; --sq-dark: #769656; }
svg.board.theme-blue  { --sq-light: #dee3e6; --sq-dark: #8ca2ad; }
svg.board.theme-gray  { --sq-light: #e8e8e8; --sq-dark: #9a9a9a; }
svg.board.theme-print { --sq-light: #ffffff; --sq-dark: #c9c9c9; }
.tips-legend { display: none; list-style: none; margin: .4em auto 0; padding: 0; max-width: 20em; text-align: left; font-size: .8em; color: #444; }
.tips-legend b { color: #2d7ff9; font-family: ui-monospace, monospace; }

/* opening tables */
.openings-wrap { margin: 1.2em 0; }
.table-title { font-family: "Helvetica Neue", Arial, sans-serif; font-weight: 700; margin-bottom: .3em; }
table.openings { border-collapse: collapse; width: 100%; font-size: .95em; }
table.openings th { text-align: left; background: #efe6d4; font-family: "Helvetica Neue", Arial, sans-serif; font-size: .85em; text-transform: uppercase; letter-spacing: .04em; padding: .4em .6em; }
table.openings td { padding: .4em .6em; border-bottom: 1px solid #ece4d6; vertical-align: middle; }
table.openings tr:nth-child(even) td { background: #fbf9f5; }
td.ob { width: 100px; line-height: 0; }
td.eval-cell { text-align: center; white-space: nowrap; }
.openings-compact { overflow-x: auto; }
.openings-compact .openings td.opening-prefix { text-align: left; padding: .35em .55em; background: #fbf9f5; border: 1px solid #ece4d6; }
.opening-prefix strong { margin-right: .4em; font: 700 .85em "Helvetica Neue", Arial, sans-serif; }
.openings-compact .openings th, .openings-compact .openings td { padding: .2em .3em; }
.openings-compact .openings th { letter-spacing: 0; }
.openings-compact .ob svg { max-width: 100%; height: auto; }
.opening-turn { display: inline-block; white-space: nowrap; }
.opening-end { color: var(--muted); font-style: italic; }
.openings-compact .opening-branch td { background: #f2ede3; padding: .3em .45em; }
.opening-branch strong { margin-right: .4em; font: 700 .85em "Helvetica Neue", Arial, sans-serif; overflow-wrap: anywhere; }
.opening-branch-id { color: var(--muted); border: 1px solid #e5d9c5; border-radius: .25em; padding: 0 .3em; font: .8em "Helvetica Neue", Arial, sans-serif; }

/* theory tables */
.theory { margin: 1.2em 0; }
.theory-stats { color: var(--muted); font-variant-numeric: tabular-nums; }
.theory-board { text-align: center; margin: .6em auto; }
.theory-board svg { max-width: 100%; height: auto; }
.theory-branches { list-style: none; margin: 0; padding: 0; }
.theory-branches > li { margin: .5em 0; padding: .5em .7em; background: #fbf9f5; border: 1px solid #ece4d6; border-radius: .4em; }
.theory-plan { font-family: "Helvetica Neue", Arial, sans-serif; }
.theory-letter { display: inline-block; min-width: 1.35em; text-align: center; border: 1px solid currentColor; border-radius: .25em; }
.theory-tag { font-size: .82em; color: var(--muted); }
.theory-ply { white-space: nowrap; }
.theory-why summary { width: fit-content; cursor: pointer; }
.theory-why p, .theory-print-why { margin: .15em 0 0; }
.theory-print-why { display: none; }

.chess-error { color: #b00020; background: #fdecee; border: 1px solid #f3b8c0; padding: .4em .7em; border-radius: 6px; font-family: ui-monospace, monospace; font-size: .85em; }

@page { size: A4; margin: 18mm 16mm; }
@media print {
  body { font-size: 11pt; margin: 0; max-width: none; padding: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .game { break-inside: auto; }
  .openings-wrap { overflow: visible; }
  .openings thead, .openings tr { break-inside: avoid; }
  .openings-wrap .table-title, .openings thead, .opening-branch { break-after: avoid; }
  .tips-legend { display: block; }
  .theory-position { break-inside: avoid; break-after: avoid; }
  .theory svg.board { --sq-light: #f5f5f5; --sq-dark: #bbb; --tip-dot: #333; }
  .theory .board .arrow line { stroke: #333; }
  .theory .board .arrow polygon, .theory .board .hl { fill: #333 !important; }
  .theory .board .ring { stroke: #333 !important; }
  .theory .board .coord, .theory .tips-legend b { fill: #333; color: #333; }
  .theory .g, .theory .eval { color: inherit; }
  .theory .eval { background: #eee; }
  .theory-branches { padding-inline-start: 1.2em; }
  .theory-branches > li { break-inside: avoid; margin: .25em 0; padding: 0; border: 0; background: none; }
  .theory-moves, .theory-print-why { margin-inline-start: 1.5em; }
  .theory-why { display: none; }
  .theory-print-why { display: block; }
  .viewer { display: none; }
}
`;
