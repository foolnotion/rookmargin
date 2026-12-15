# Rookmargin: Markdown for chess

Write chess notes and annotated games in ordinary Markdown. Rookmargin adds figurine notation, PGN variations, board diagrams, and opening tables. Use it as an ESM markdown-it plugin or export HTML and PDF from the CLI. HTML bundles Rookmargin’s styles, pieces, and playback; linked Markdown assets such as images are not embedded.

- [Play through Morphy’s Opera Game](https://foolnotion.github.io/rookmargin/): an annotated game with playable variations. [Markdown source](examples/opera-game.md).
- [Feature demo](https://foolnotion.github.io/rookmargin/features.html): opening tables, theory tables, diagrams, and more. [Markdown source](examples/demo.md).
- [Syntax reference](SYNTAX.md): inline notation, PGN annotations, diagrams, and opening tables.

The live demos are built from `main` and may be newer than the latest release.

![Opera Game playback board with a variation move selected and its squares highlighted](docs/screenshots/game-playback.png)

[The Opera Game demo](examples/demo.md#a-full-game-with-variations), with `3...exd4` selected in a variation.

## Quick start

Use Node.js 22.12.0 or later. Download a `.tgz` from [GitHub Releases](https://github.com/foolnotion/rookmargin/releases) when available, or [pack a local build](#development-and-license). Install the tarball in the directory where you plan to use Rookmargin:

```sh
npm install /path/to/rookmargin-0.1.0.tgz
```

```sh
npx rookmargin notes.md -o notes.html
```

Open `notes.html` in a browser. Each PGN game has a playback board: click a move (including one in a variation) to jump to it, or step through the current line with the controls. Hover over a game or use one of its controls to make it the target for <kbd>←</kbd>, <kbd>→</kbd>, <kbd>Home</kbd>, <kbd>End</kbd>, and <kbd>f</kbd> (flip).

### Live preview while writing

```sh
npx rookmargin preview notes.md
```

Open the printed URL in a browser. The preview reloads when you save and keeps your scroll position, including in editors that replace the file on save. It has the same playback as HTML export. Add `--unicode` for text figurines, or press Ctrl+C to stop the server.

The server listens only on `127.0.0.1` and serves only the chosen document, not neighboring files or relative image assets. Use trusted Markdown only: raw HTML and scripts can run in the preview.

### Static HTML and PDF

```sh
npx rookmargin notes.md -o static.html --static
npx rookmargin notes.md -o notes.pdf
```

Export accepts `.html` or `.pdf` output paths and refuses to overwrite the source file, including through a symlink or hard link. Without `-o`, it writes `<input-basename>.html` in the current directory.

PDF export needs `puppeteer-core` (installed by default as an optional dependency) and local Chrome or Chromium with its sandbox working. Set `CHROME_PATH` if the executable isn't at `/usr/bin/google-chrome`. PDF export disables page JavaScript and prints tooltip notes as a legend. Use trusted Markdown for every output format: raw HTML can still load external resources. Add `--unicode` to either output format to use Unicode move figurines instead of SVG. Board pieces remain SVG.

## Write a chess document

````markdown
The Ruy Lopez begins {{1.e4 e5 2.Nf3 Nc6 3.Bb5}}.

```pgn
1.e4 e5 2.Nf3 Nc6 3.Bb5 {[%diagram][%cal Gb5c6]}
```
````

Use `{{…}}` when you just need formatted notation. Use a `pgn` fence to validate moves, show variations, or enable playback. Use a `fen` fence when you want a position diagram without replaying a game. The [syntax reference](SYNTAX.md) lists the supported options and their defaults.

## Opening study examples

**[Grouped opening table](examples/demo.md#grouped-opening-table).** Compare deep Sicilian lines without repeating their shared moves. Branch `1.1` shows the Poisoned Pawn continuation within the Najdorf.

![Grouped Sicilian table showing shared moves and nested Najdorf and Dragon continuations](docs/screenshots/grouped-opening.png)

**[Theory table](examples/demo.md#theory-table).** Study one position at a time. The letters on the Najdorf board match the three plans below it; expand **Why?** to read the idea behind each move.

![Najdorf board with three lettered bishop destinations and the first plan’s Why note expanded](docs/screenshots/theory-table.png)

## Use it in JavaScript

The package is ESM-only and includes TypeScript declarations.

```js
import { renderFragment } from 'rookmargin';

const html = renderFragment('The Ruy Lopez begins {{1.e4 e5 2.Nf3 Nc6 3.Bb5}}.');
```

- **Embed a fragment:** Add the exported `CSS` to your page. `renderFragment` returns the rendered markup and, when needed, the SVG piece sprite.
- **Use your markdown-it instance:** Import the named export `rookmargin` and call `md.use(rookmargin, { figurine: 'svg' })`. Use `'unicode'` for text figurines or `false` for SAN letters.
- **Render a complete page:** Use `renderDocument(markdown)` to include the stylesheet. For playback, load the browser bundle from `rookmargin/viewer.js` on your page, or pass its text to `renderDocument` as `viewerScript`. In Node.js, read it with `readFileSync(new URL(import.meta.resolve('rookmargin/viewer.js')), 'utf8')` from `node:fs`.
- **Render a standalone board:** `renderBoard(fen)` uses Cburnett pieces. Pass `{ pieces: myPieceSet }` to supply custom monochrome SVG shapes, one per piece type.

Render trusted Markdown only. The built-in renderer allows raw HTML and does not sanitise output.

## Development and license

From a checkout, run `npm ci`, then `npm run demo` to build the project and render the [demo source](examples/demo.md) to `examples/demo.html`. Run `npm test` after making changes.

To build a release tarball from a checkout, run `npm ci` and then `npm pack`. Packing builds the library, declarations, CLI, and viewer automatically. Run `npm run test:package` to verify the tarball in an isolated install before publishing.

Rookmargin is [MIT-licensed](LICENSE). Boards and inline SVG figurines use [Colin M. L. Burnett’s chess pieces](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces) under the BSD 3-Clause license. See [THIRD_PARTY.md](THIRD_PARTY.md).
