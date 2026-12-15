import { constants } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { renderDocument, type DocumentOptions } from './index.js';

const HOST = '127.0.0.1';

function reloadScript(revision: string): string {
  return `(() => {
  const revision = ${JSON.stringify(revision)};
  const scrollKey = 'rookmargin-preview-scroll';
  if (revision) {
    try {
      const savedScroll = sessionStorage.getItem(scrollKey);
      if (savedScroll) {
        sessionStorage.removeItem(scrollKey);
        addEventListener('load', () => {
          const [x, y] = savedScroll.split(',').map(Number);
          scrollTo(x, y);
          history.scrollRestoration = 'auto';
        }, { once: true });
      }
    } catch { /* Storage is optional; keep the browser's normal restoration. */ }
  }
  async function check() {
    const response = await fetch(location.origin + '/', { method: 'HEAD', cache: 'no-store' }).catch(() => undefined);
    if (response?.ok && response.headers.get('etag') !== revision) {
      if (revision) {
        try {
          sessionStorage.setItem(scrollKey, [scrollX, scrollY].join(','));
          history.scrollRestoration = 'manual';
        } catch { /* Reload even when storage is blocked or full. */ }
      }
      location.reload();
      return;
    }
    setTimeout(check, 500);
  }
  setTimeout(check, 500);
})();`;
}

export async function startPreview(input: string, options: DocumentOptions): Promise<{ server: Server; url: string }> {
  if (!(await stat(input)).isFile()) throw new Error(`Not a regular file: ${input}`);

  let authority: string;
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    // Loopback binding alone doesn't prevent requests using a DNS name that points at loopback.
    if (req.headers.host !== authority) {
      res.writeHead(403).end();
      return;
    }
    if (req.url !== '/') {
      res.writeHead(404).end();
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    try {
      // Open by name for each request so atomic saves are picked up as well as in-place writes.
      // Nonblocking open lets us reject a non-regular replacement without waiting on it.
      const file = await open(input, constants.O_RDONLY | constants.O_NONBLOCK);
      let revision: string;
      let source: string | undefined;
      try {
        const info = await file.stat({ bigint: true });
        if (!info.isFile()) throw new Error('Not a regular file');
        revision = `"${info.dev}-${info.ino}-${info.size}-${info.mtimeNs}-${info.ctimeNs}"`;
        if (req.method === 'GET') source = await file.readFile('utf8');
      } finally {
        await file.close();
      }

      const html = source === undefined ? undefined : renderDocument(source, {
        ...options,
        viewerScript: options.viewerScript ? `${options.viewerScript}\n;${reloadScript(revision)}` : reloadScript(revision),
      });
      res.writeHead(200, { ETag: revision }).end(html);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      const message = code === 'ENOENT' || code === 'ENOTDIR' || code === 'EACCES'
        ? 'The Markdown file is unavailable. The preview will retry automatically.'
        : 'The Markdown file could not be previewed. The preview will retry automatically.';
      const html = req.method === 'GET'
        ? renderDocument(`# Preview unavailable\n\n${message}`, { viewerScript: reloadScript('') })
        : undefined;
      res.writeHead(503).end(html);
    }
  });

  server.listen(0, HOST);
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP listener');
  authority = `${HOST}:${address.port}`;
  return { server, url: `http://${authority}/` };
}
