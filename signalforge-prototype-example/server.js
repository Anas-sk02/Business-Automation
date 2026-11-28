import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { 
  '.html': 'text/html; charset=utf-8', 
  '.css': 'text/css; charset=utf-8', 
  '.js': 'text/javascript; charset=utf-8', 
  '.json': 'application/json; charset=utf-8', 
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};
const server = http.createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const relative = pathname === '/' ? 'index.html' : pathname === '/manus-routes.json' ? 'public/manus-routes.json' : pathname.slice(1);
  const file = normalize(join(root, relative));
  if (!file.startsWith(root)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    if (!extname(pathname) || pathname.endsWith('.html')) {
      try { res.writeHead(200, { 'Content-Type': types['.html'], 'Cache-Control': 'no-cache' }); res.end(await readFile(join(root, 'index.html'))); }
      catch { res.writeHead(500).end('Prototype not ready'); }
    } else { res.writeHead(404).end('Not found'); }
  }
});
const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`SignalForge prototype listening on ${port}`));
