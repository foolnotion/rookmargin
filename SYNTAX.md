# Rookmargin syntax reference

Rookmargin extends ordinary Markdown. Use [inline notation](#inline-notation) in prose, a [PGN fence](#pgn-games) for a game, a [FEN fence](#fen-diagrams) for a standalone board, or an [opening fence](#opening-tables) for a repertoire list. For runnable commands, see the [README](README.md).

Fence names are case-insensitive. `chess` is an alias for `pgn`, and `openings` is an alias for `opening`. Other fences use the normal Markdown renderer. Use inline code or a regular code fence to show rookmargin syntax literally.

## Inline notation

```markdown
The Ruy Lopez starts {{1.e4 e5 2.Nf3!? Nc6 3.Bb5 +/=}}.
Compare the starting position {{fen: start}}.
Try [**the main line**]{navy} or [the alternative]{white/#335}.
```

- `{{…}}` formats a run of moves. Separate moves and annotations with whitespace; the move number can touch the move (`1.e4`, `2...Nc6`), and a glyph can touch its move (`Nf3!?`). Parentheses, [evaluations and NAGs](#move-annotations-and-evaluations), and result tokens `1-0`, `0-1`, `1/2-1/2`, and `*` are also formatted. Inline notation does **not** check move legality or create a playback board. Use a PGN fence for that.
- `{{fen: …}}` draws a 130 px board with White at the bottom and no coordinates. Use `start`, a full FEN, or just its piece-placement field. For arrows, tooltips, or board options, use a FEN fence.
- `[text]{foreground}` and `[text]{foreground/background}` colour text. The bracketed content can include inline Markdown. Use CSS colour names or hex colours without spaces (for example, `navy`, `#335`, `#335577`); do not use functions like `rgb()`. Normal Markdown links still use `[label](url)`.

## PGN games

````markdown
```pgn
[Event "Opening study"]
[White "White"]
[Black "Black"]
[Theme "green"]

1.e4 e5 (1...c5 2.Nf3 (2.c3) 2...d6) 2.Nf3 $1 Nc6
3.Bb5 {The bishop puts pressure on the knight. [%diagram][%cal Gb5c6][%csl Yc6][%tip c6 | The bishop attacks this knight][%eval 0.35]} *
```
````

Write moves in SAN (e.g. `Nf3`, `exd5`, `O-O`, `e8=Q+`, `Qh7#`). Castling with zeros (`0-0`, `0-0-0`) is also accepted. Moves are checked with chess.js, and printed move numbers come from the position, not the numbers in the input.

A variation in parentheses must follow a move and starts from the position **before** that move. In the example, `(1...c5 …)` replaces `1...e5`, and `(2.c3)` replaces `2.Nf3` within that line. After the closing parenthesis, the enclosing line resumes where it left off.

Use `{text}` for comments or `; text` to comment through the end of a line. Comment prose is rendered as plain text, not Markdown. A result (`1-0`, `0-1`, `1/2-1/2`, or `*`) goes at the end of the main line, never inside a variation. Only comments may follow it. `*` denotes an unfinished game and is not printed in a game block.

### PGN headers

Put each `[Tag "value"]` on its own line before the movetext. A tag-shaped line inside a movetext comment is plain comment text. The tags below are case-sensitive.

| Tag | Effect |
| --- | --- |
| `FEN` | Starts the game at a full FEN instead of the initial position. `SetUp` is not required. The side to move and fullmove number come from the FEN. |
| `White`, `Black`, `Event` | Displayed above the moves when at least one is present. |
| `Site`, `Date` | Additional details in that heading. |
| `Result` | Result to display if no result token is supplied in the movetext. |
| `Orientation` | `white` (default) or `black` at the bottom of diagrams and the initial playback view. |
| `Theme` | A built-in theme (`green`, `blue`, `gray`, `print`) for diagrams and playback. |
| `LightSquare`, `DarkSquare` | CSS colours overriding the theme for game diagrams; not applied to the playback board. |

### PGN comment directives

Directives are case-sensitive and can appear together in one comment. A diagram shows the current position in its own line: after the last move, or at the starting position if the directive precedes the first move.

| Directive | Effect |
| --- | --- |
| `[%diagram]` or `[%D]` | Draw the current position. |
| `[%cal Ge2e4,Rd7d5]` | Draw arrows on the diagram in the same comment. |
| `[%csl Yd4]` | Highlight squares on the diagram in the same comment. |
| `[%tip e4 Controls the centre]` | Add a tooltip. Repeat the directive for multiple tips. A diagram in the same comment is required. |
| `[%eval 0.35]` | Show an evaluation without requiring a diagram. Mate scores such as `[%eval #-3]` also work. |

See [board marks and tooltips](#board-marks-and-tooltips) for value syntax. `cal` and `csl` without a diagram in the same comment are not drawn. Unrecognised `[%name …]` directives are omitted from the rendered comment. Playback shows move positions and highlights the last move, but does not copy marks or tooltips from static diagrams.

## Move annotations and evaluations

Use a suffix such as `Nf3!?`, or a numeric annotation glyph (NAG) such as `Nf3 $5`. A move NAG annotates the preceding move in PGN; in an inline run it is displayed as a separate glyph.

| Suffix | NAG | Meaning |
| --- | --- | --- |
| `!` | `$1` | Good move |
| `?` | `$2` | Mistake |
| `!!` | `$3` | Brilliant move |
| `??` | `$4` | Blunder |
| `!?` | `$5` | Interesting move |
| `?!` | `$6` | Dubious move |

Use ASCII shorthand or an evaluation NAG in PGN or inline notation. Other NAGs are ignored.

| ASCII | NAG | Rendered | Meaning |
| --- | --- | --- | --- |
| `=` | `$10`, `$11` | = | Equal |
| `~` | `$13` | ∞ | Unclear |
| `+/=` | `$14` | ⩲ | Slight White advantage |
| `=/+` | `$15` | ⩱ | Slight Black advantage |
| `+/-` | `$16` | ± | White advantage |
| `-/+` | `$17` | ∓ | Black advantage |
| `+-` | `$18` | +− | Decisive White advantage |
| `-+` | `$19` | −+ | Decisive Black advantage |

Use a PGN `[%eval …]` directive or an opening table's `Eval` cell for a numeric score or mate score. Signed or unsigned numbers such as `0.35` and `-1.2` display with two decimal places (`+0.35`, `−1.20`). Mate scores (`#3`, `#-3`) and other text are shown as written. Use a leading zero for fractional scores. Bare numeric or mate scores in movetext or inline runs are not evaluation syntax.

## FEN diagrams

````markdown
```fen
fen: start
orientation: black
theme: blue
size: 240
coords: no
arrows: Ge2e4, orange:g8f6, Bd4d4
highlight: Yd5 #09f:e4
caption: The starting position, viewed from Black's side.
tip: e2 | This pawn can advance two squares.
tip: Ng8 | The knight can develop to f6.
```
````

Write `start`, a FEN as the first non-option line, or `fen: …`. The board only uses the piece-placement field, which must contain eight ranks of eight squares each; the other FEN fields are optional for diagrams. Omit the position to show the starting board. A bare FEN is also recognised in a `pgn` or `chess` fence; prefer `fen` for board options and annotations.

Write one option per line. Option names are case-insensitive; use lowercase for theme names and `coords: no`.

| Option | Values and defaults |
| --- | --- |
| `fen` | A FEN or `start`; takes precedence over a bare position line. |
| `orientation` | `white` (default) or `black` at the bottom. |
| `arrows`, `highlight` | Lists of [board marks](#board-marks-and-tooltips); empty by default. |
| `caption` | Plain text below the board. |
| `size` | Board width in CSS pixels, 280 by default. A number is clamped to 80–600. |
| `coords` | On by default; `no` hides rank and file labels. |
| `theme` | `green`, `blue`, `gray`, or `print`. Without a theme, squares are tan and brown by default. |
| `light`, `dark` | CSS colours that override the theme's light and dark squares. |
| `tip` | A square and tooltip text; repeat the option for multiple tips. |

### Board marks and tooltips

- Separate marks with commas or whitespace. Prefix each with `G` (green), `R` (red), `B` (blue), or `Y` (yellow). Alternatively, use a CSS colour name or hex colour followed by `:`, as in `orange:e2e4` or `#09f:d5`.
- `arrows` and `[%cal …]` need two squares per mark (`Ge2e4`); repeating the same square draws a ring (`Gd4d4`). `highlight` and `[%csl …]` need one square (`Yd4`). Use lowercase coordinates `a1` through `h8`. Marks don't have to describe legal moves.
- Tooltip syntax is `square | text`; `:` or whitespace alone also separates the square and text. An optional piece letter (`K`, `Q`, `R`, `B`, `N`, or `P`), as in `Nf6 | Develops the knight`, is for readability. The tip belongs to the square, not to the piece. Tip text is plain text; in a PGN directive, `]` ends the directive.
- Tooltips appear on hover or keyboard focus without JavaScript. With the bundled stylesheet, a printed diagram shows tooltip text as a legend.

### Board styling

When embedding Rookmargin in a web page, apply CSS custom properties to the board SVG (or to an ancestor for properties that aren't set on the board itself). Set overrides on `svg.board` with enough specificity to override the selected theme.

| Custom property | Controls |
| --- | --- |
| `--sq-light`, `--sq-dark` | Light and dark squares. |
| `--mark-G`, `--mark-R`, `--mark-B`, `--mark-Y` | The four mark palette colours. |
| `--arrow-opacity`, `--arrow-width` | Opacity of arrows and rings, and width of arrow shafts, respectively. |
| `--tip-bg`, `--tip-fg`, `--tip-dot` | Tooltip background, text, and marker colours. |

## Opening tables

````markdown
```opening
title: Open Sicilian
boards: yes
| ECO | Opening | Moves | Eval |
| --- | --- | --- | --- |
| B90 | Najdorf | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 | +/= |
| B70 | Dragon | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 | 0.00 |
```
````

- Separate cells with `|`. Outer pipes and the Markdown-style separator row are optional. A pipe always splits cells; don't use one inside a cell. Empty lines are ignored.
- With no header, the columns are `ECO | Opening | Moves | Eval`. A custom header must begin with `ECO` (case-insensitive). Name its notation column `Move` or `Moves` and start the evaluation column name with `Eval`. The move column uses inline move formatting, the evaluation column shows an evaluation chip if nonempty, and other cells are plain text.
- `title:` adds a heading. `boards: yes` (also `true` or `on`, case-insensitive) adds a final-position board per row. Boards are off by default.
- `layout: list` (default) prints the full move sequence in every row. With boards off, it formats moves without validating them. With boards on, each row needs a nonempty `Move` or `Moves` cell with one legal line from the standard starting position, without comments or variations.

### Compact opening tables

````markdown
```opening
title: Open Sicilian
layout: compact
B90 | Najdorf | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 | +/=
B70 | Dragon | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 | =
B80 | Scheveningen | 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 | +/=
```
````

Write the full line in each row. With `layout: compact`, Rookmargin prints the longest opening sequence common to all rows once above the table. Each row then starts at the first differing move, with its turn number (`5...` in this example). Rows that stop at the shared position say **Ends here**. If there is only one row or no shared sequence, each row shows its full line.

Compact rows need a `Move` or `Moves` column and are validated from the standard starting position even with boards off. Use one line per row, without PGN comments or variations. Move numbers are derived from the position. Suffix glyphs, NAGs, and evaluations stay with their moves; differently annotated moves are not shared. `boards: yes` still draws the final position of each full line.

### Grouped opening tables

Use `layout: grouped` in place of `layout: compact` when continuations branch more than once. Keep writing one complete line per row. Rookmargin prints the moves shared by all rows above the table, then gathers rows that share the same next move, even when they aren't adjacent in the source. Each group prints its shared continuation once. A row marked **1.1** continues from branch **1.1**, which itself continues from branch **1**.

Siblings appear in first-occurrence order. Grouping follows the played move sequence and its annotations, not the resulting position, so transpositions remain separate. A row ending at a shared position still shows its own name and evaluation with **Ends here**. The same move validation and `boards: yes` behavior as `layout: compact` apply. See the [deep Sicilian example](examples/demo.md#grouped-opening-table).

### Printing and PDF

Long opening tables can continue across pages in all three layouts. Continuation pages repeat the column headings and, for compact and grouped tables, the shared line if there is one. Page breaks go between rows where possible, keeping a row's moves, evaluation, and optional board together. A branch heading stays with its first continuation where space permits.

## Theory tables

A `theory` fence teaches one opening decision. Write the moves leading to the position, then a short continuation for each option. Unlike [opening tables](#opening-tables), the branches are organised by plan rather than depth or ECO code.

````markdown
```theory
{[%stats 61 44 68]}
1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6

{[%plan Prepare to castle long][%tag typical] The bishop leaves c1 and White keeps the option of a kingside pawn storm.}
6.Be3 e5 7.Nb3

{[%plan Develop and castle short][%tag optional] Be2 clears f1 without committing the bishop to an early attack.}
6.Be2 e5 7.Nb3
```
````

- Each branch starts with a standalone, one-line `{[%plan …][%tag …] Why-note.}` comment. Supply a plan, a plain-text explanation, and one tag: `forced` (required by the repertoire), `typical` (a main response), or `optional` (a secondary choice).
- Write one legal SAN continuation per branch from the shared position. Omit the shared moves for a decision at the starting position. Neither the shared line nor the continuations take nested PGN variations or game result tokens. NAGs, suffix glyphs, and [PGN comment directives](#pgn-comment-directives) work in the moves as usual. A `[%diagram]` comment at the end of the shared moves adds its marks or tooltips to the branch-point diagram itself.
- An optional first comment, `[%stats <white wins> <draws> <black wins>]`, displays the counts and White's score (wins plus half the draws, divided by the total; rounded to a whole percent). `61 44 68` displays `+61 =44 −68 (48%)`. The counts are supplied by the author; a zero total omits the percentage.
- Letters follow source order and mark the destination squares of the first moves. Branches with the same destination share a badge. **Why?** expands without JavaScript. PDF and print use an indented greyscale outline with all notes visible.

See the [Najdorf example](examples/demo.md#theory-table).

## Errors

Invalid game moves, malformed PGN, invalid diagram positions or marks, and illegal moves in compact or grouped opening tables or tables with boards are rendered as visible error messages rather than aborting the document. Inline move runs are for display and should not be used to validate chess notation.
