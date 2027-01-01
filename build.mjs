import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const bundle = (entry, define = {}) =>
  build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.svg': 'dataurl', '.webp': 'dataurl' },
    minify: true,
    legalComments: 'inline',
    target: 'chrome90',
    define,
  });
const worker = (await bundle('src/worker.js')).outputFiles[0].text;
const app = await bundle('src/app.jsx', { WORKER_CODE: JSON.stringify(worker) });
const css = await readFile('src/style.css', 'utf8');
const bg = (await readFile('assets/room.webp')).toString('base64');
const notices = await readFile('THIRD_PARTY_NOTICES.txt', 'utf8');
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#fff5dc"><title>五子棋汪 · 跟汪教练学五子棋</title>
<style>body::before{background-image:url(data:image/webp;base64,${bg})}${css}</style></head>
<body><template id="licenses">${notices}</template><div id="root"></div><script>${app.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
