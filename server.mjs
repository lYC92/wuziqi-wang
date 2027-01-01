import http from 'node:http';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('./dist/index.html', import.meta.url));
http
  .createServer((req, res) => {
    if (req.url.split('?')[0] !== '/') {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(html);
  })
  .listen(3000, '0.0.0.0');
