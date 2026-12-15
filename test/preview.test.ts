import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { startPreview } from '../src/preview.js';

test('preview revision follows atomic saves and recovers after the file reappears', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rookmargin-preview-'));
  try {
    const input = join(dir, 'notes.md');
    const replacement = join(dir, 'replacement.md');
    await writeFile(input, '# First version\n\n{{2.Nf3}}');
    const { server, url } = await startPreview(input, { figurine: 'unicode' });
    try {
      const first = await fetch(url);
      assert.equal(first.status, 200);
      assert.match(await first.text(), /<h1>First version<\/h1>[\s\S]*♘/);
      const initialRevision = first.headers.get('etag');
      assert.ok(initialRevision);
      assert.equal((await fetch(url, { method: 'HEAD' })).headers.get('etag'), initialRevision);

      await rename(input, replacement);
      assert.equal((await fetch(url, { method: 'HEAD' })).status, 503);
      await writeFile(replacement, '# Saved version\n\n{{2.Nc3}}');
      await rename(replacement, input);
      const saved = await fetch(url, { method: 'HEAD' });
      assert.equal(saved.status, 200);
      assert.notEqual(saved.headers.get('etag'), initialRevision);
      const current = await fetch(url);
      assert.equal(current.headers.get('etag'), saved.headers.get('etag'));
      assert.match(await current.text(), /<h1>Saved version<\/h1>[\s\S]*♘/);
    } finally {
      const closed = once(server, 'close');
      server.close();
      await closed;
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('preview serves only the selected document at its loopback origin', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'rookmargin-preview-'));
  try {
    const input = join(dir, 'notes.md');
    await writeFile(input, '# Notes');
    await writeFile(join(dir, 'neighbor.md'), '# Neighbor');
    const { server, url } = await startPreview(input, {});
    try {
      assert.equal(new URL(url).hostname, '127.0.0.1');
      assert.equal((await fetch(new URL('neighbor.md', url))).status, 404);
      assert.equal((await fetch(url, { method: 'POST' })).status, 405);
      const req = request(url, { headers: { Host: 'example.test' } });
      const response = once(req, 'response');
      req.end();
      const [res] = await response;
      res.resume();
      assert.equal(res.statusCode, 403);
    } finally {
      const closed = once(server, 'close');
      server.close();
      await closed;
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
