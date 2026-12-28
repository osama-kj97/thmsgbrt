// --from 0 --to 268: only these frames, keeping the rest from the last render
// node render.mjs                 -> out/frames (all frames, 3 browser pages in parallel)
// node render.mjs --still 1,3.5   -> out/still_*.png
// --draft: quarter-size frames in out/draft, for checking movement quickly
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = import.meta.dirname, type = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(root, path.normalize(decodeURI(q.url.split('?')[0]))); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
const has = f => process.argv.includes(f), draft = has('--draft'), calm = has('--calm'), dir = `out/${draft ? 'draft' : 'frames'}${calm ? '-calm' : ''}`, query = '?' + [draft && 'q=.5', calm && 'look=calm'].filter(Boolean).join('&'); // --calm: the quieter look
// a Mac draws on its graphics chip; a server without one draws on the processor. --cpu forces the second way
const gpu = process.platform === 'darwin' && !process.argv.includes('--cpu');
const b = await chromium.launch(gpu ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open() {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => { console.error('PAGE', e.message); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.error('LOG', m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/src/index.html${query}`); await p.waitForFunction('window.ready', null, { timeout: 30000 }); return p;
}
const grab = (p, t) => p.evaluate(t => { seek(t); return document.querySelector('body > canvas').toDataURL('image/jpeg', .96).split(',')[1]; }, t);
fs.mkdirSync(dir, { recursive: true });
const i = process.argv.indexOf('--still'), at = process.argv.indexOf('--shots');
if (at > 0) { // one still from every shot, at this fraction of it: --shots .6
  const k = +process.argv[at + 1], pages = await Promise.all([open(), open(), open()]), cuts = await pages[0].evaluate('cuts'); let next = 0; fs.mkdirSync('out/shots', { recursive: true });
  await Promise.all(pages.map(async p => { while (next < cuts.length) { const n = next++, c = cuts[n]; fs.writeFileSync(`out/shots/${String(n + 1).padStart(2, '0')}.jpg`, Buffer.from(await grab(p, c.start + c.dur * k), 'base64')); } }));
} else if (process.argv.includes('--peek')) { // --peek cast:0.5,ate:0.3 -> out/peek_cast.jpg
  const p = await open(); for (const a of process.argv[process.argv.indexOf('--peek') + 1].split(',')) { const [id, u] = a.split(':'); fs.writeFileSync(`out/peek_${id}.jpg`, Buffer.from(await p.evaluate(([id, u]) => { peek(id, u); return document.querySelector('body > canvas').toDataURL('image/jpeg', .95).split(',')[1]; }, [id, +u]), 'base64')); }
} else if (i > 0) { const p = await open(); for (const t of process.argv[i + 1].split(',')) fs.writeFileSync(`out/still_${t}.jpg`, Buffer.from(await grab(p, +t), 'base64')); }
else {
  const began = Date.now(), pages = await Promise.all([open(), open(), open()]), [d, fps] = await pages[0].evaluate('[duration,fps]'), arg = (k, v) => process.argv.includes(k) ? +process.argv[process.argv.indexOf(k) + 1] : v, n = arg('--to', Math.round(d * fps)); const step = arg('--step', 1); let next = arg('--from', 0);
  await Promise.all(pages.map(async p => { while (next < n) { const f = next; next += step; fs.writeFileSync(`${dir}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(await grab(p, f / fps), 'base64')); } }));
  console.log(n - arg('--from', 0), 'frames in', Math.round((Date.now() - began) / 1000), 's on', await pages[0].evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; }));
}
await b.close(); srv.close();
