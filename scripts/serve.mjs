import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const root = path.resolve('dist/spa');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const port = Number(process.env.PORT || 9001);
const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/basemap/v4.pmtiles') {
    // 固定公共演示源，拒绝整库下载及任意上游转发。
    const match = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range || '');
    if (!match || Number(match[2]) < Number(match[1]) || Number(match[2]) - Number(match[1]) > 16 * 1024 * 1024) {
      response.writeHead(416).end('A bounded byte range up to 16 MiB is required.'); return;
    }
    const controller = new AbortController();
    response.on('close', () => controller.abort());
    try {
      const upstream = await fetch('https://latest.protomaps.com/v4.pmtiles', {
        method: request.method,
        headers: { Range: request.headers.range },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      });
      if (upstream.status !== 206) { await upstream.body?.cancel(); response.writeHead(502).end('Upstream did not return partial content.'); return; }
      for (const key of ['content-type', 'content-range', 'content-length', 'etag', 'last-modified', 'accept-ranges', 'cache-control']) {
        const value = upstream.headers.get(key); if (value) response.setHeader(key, value);
      }
      response.writeHead(206);
      if (request.method === 'HEAD' || !upstream.body) response.end();
      else await pipeline(Readable.fromWeb(upstream.body), response);
    } catch {
      if (!response.headersSent) response.writeHead(502).end('Basemap service unavailable.');
      else response.destroy();
    }
    return;
  }
  try {
    const requestedPath = decodeURIComponent(url.pathname);
    const filename = path.resolve(root, '.' + (requestedPath === '/' ? '/index.html' : requestedPath));
    if (!filename.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    const info = await stat(filename);
    if (!info.isFile()) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
    response.setHeader('Content-Length', info.size);
    if (path.basename(filename) === 'SysConfig.js' || path.basename(filename) === 'index.html') response.setHeader('Cache-Control', 'no-cache');
    if (request.method === 'HEAD') response.end();
    else await pipeline(createReadStream(filename), response);
  } catch { if (!response.headersSent) response.writeHead(404).end('Not found'); else response.destroy(); }
});
server.listen(port, '127.0.0.1', () => console.log(`PMTiles preview: http://localhost:${port}`));
