import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import admin from './api/admin.js';
import inquiries from './api/inquiries.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/admin' || path === '/admin/' || path === '/api/admin') return admin(req, res);
  if (path === '/api/inquiries') return inquiries(req, res);
  const isHome = path === '/' || path === '/index.html';
  const asset = /^\/assets\/[a-z0-9_-]+\.(webp|png)$/i.exec(path);
  if ((req.method !== 'GET' && req.method !== 'HEAD') || (!isHome && !asset)) {
    res.writeHead(404).end('Page not found.');
    return;
  }
  const file = new URL(isHome ? './index.html' : `.${path}`, import.meta.url);
  const stream = createReadStream(file);
  stream.once('error', () => {
    if (!res.headersSent) res.writeHead(404).end('Page not found.');
  });
  stream.once('open', async () => {
    res.setHeader('Content-Type', isHome ? 'text/html; charset=utf-8' : `image/${asset[1]}`);
    if (req.method === 'HEAD') {
      stream.destroy();
      res.end();
      return;
    }
    try {
      await pipeline(stream, res);
    } catch (error) {
      if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error(error.message);
    }
  });
}).listen(port, host, () => console.log(`Tekvio is running at http://localhost:${port}`));
