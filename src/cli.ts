#!/usr/bin/env node
import { closeSync, constants, existsSync, fstatSync, ftruncateSync, openSync, readFileSync, statSync, writeFileSync, type BigIntStats } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, extname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type puppeteer from 'puppeteer-core';
import { renderDocument } from './index.js';
import { startPreview } from './preview.js';

const usage = `Usage: rookmargin <input.md> [-o output.html|output.pdf] [--static] [--unicode]
       rookmargin preview <input.md> [--unicode]
  preview    serve the selected document locally and reload on save
  --static   no interactive playback script in HTML export
  --unicode  use text figurines instead of vector ones`;

const viewerUrl = new URL('./viewer.js', import.meta.url);
function loadViewer() {
  if (existsSync(viewerUrl)) return readFileSync(viewerUrl, 'utf8');
  console.warn('note: viewer.js not found (run `npm run build`); playback is unavailable');
}

function checkOutput(input: BigIntStats, output: BigIntStats, path: string) {
  if (input.dev === output.dev && input.ino === output.ino) throw new Error('Output would overwrite the input file');
  if (!output.isFile()) throw new Error(`Output is not a regular file: ${path}`);
}

function writeOutput(path: string, input: BigIntStats, contents: string | Uint8Array) {
  // Check the opened file before truncating it, including if the path was swapped after the first check.
  const fd = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_NONBLOCK);
  try {
    checkOutput(input, fstatSync(fd, { bigint: true }), path);
    ftruncateSync(fd);
    writeFileSync(fd, contents);
  } finally {
    closeSync(fd);
  }
}

async function renderPdf(html: string) {
  // Optional at install time: HTML export and preview do not need Chromium support.
  const require = createRequire(import.meta.url);
  try {
    require.resolve('puppeteer-core');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
    throw new Error('PDF export requires puppeteer-core. Reinstall rookmargin with optional dependencies enabled.');
  }
  const { default: pdf }: { default: typeof puppeteer } = require('puppeteer-core');
  const browser = await pdf.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    // Puppeteer can add this default based on the environment. PDF always requires a sandbox.
    ignoreDefaultArgs: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setContent(html, { waitUntil: 'load' });
    return await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  } finally {
    await browser.close();
  }
}

async function main(args: string[]) {
  const preview = args[0] === 'preview';
  const { positionals, values } = parseArgs({
    args: preview ? args.slice(1) : args,
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      unicode: { type: 'boolean' },
      ...(!preview && { output: { type: 'string', short: 'o', multiple: true }, static: { type: 'boolean' } }),
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (positionals.length !== 1) throw new Error(`Expected exactly one input file.\n${usage}`);
  const [input] = positionals;
  const figurine = values.unicode ? 'unicode' : 'svg';
  if (preview) {
    const { url } = await startPreview(input, { figurine, viewerScript: loadViewer() });
    console.log(`Preview: ${url} (Ctrl+C to stop)`);
    return;
  }

  const outputs = values.output as string[] | undefined;
  if (outputs && outputs.length !== 1) throw new Error('Specify the output path only once');
  const output = outputs?.[0] ?? basename(input, extname(input)) + '.html';
  const extension = extname(output).toLowerCase();
  if (extension !== '.html' && extension !== '.pdf') throw new Error('Output must end in .html or .pdf');
  if (resolve(input) === resolve(output)) throw new Error('Output would overwrite the input file');

  const fd = openSync(input, constants.O_RDONLY | constants.O_NONBLOCK);
  let source: string;
  let info: BigIntStats;
  try {
    info = fstatSync(fd, { bigint: true });
    if (!info.isFile()) throw new Error(`Input is not a regular file: ${input}`);
    const existing = statSync(output, { bigint: true, throwIfNoEntry: false });
    if (existing) checkOutput(info, existing, output);
    source = readFileSync(fd, 'utf8');
  } finally {
    closeSync(fd);
  }

  const isPdf = extension === '.pdf';
  const html = renderDocument(source, {
    viewerScript: !values.static && !isPdf ? loadViewer() : undefined,
    figurine,
  });
  writeOutput(output, info, isPdf ? await renderPdf(html) : html);
  console.log(`wrote ${output}`);
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(`rookmargin: ${(error as Error).message}`);
  process.exitCode = 1;
}
