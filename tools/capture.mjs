// README 用の画像とGIFを書き出す（playwright-core と Chrome、GIFの組み立てに Pillow を使う）
// 引数 pages / stills / burst / rise / fly / name / stars / lab / mobile で分けて実行できる。省略するとすべて
import { mkdtempSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { open } from './browser.mjs';
const out = join(import.meta.dirname, '..', 'docs', 'images'), file = n => join(out, n), raw = b => Buffer.from(b.split(',')[1], 'base64'), want = n => !process.argv[2] || process.argv.slice(2).includes(n), o = await open(), p = o.page;
const gif = (name, frames, ms, scale = 2, colors = 96) => {
  const d = mkdtempSync(join(tmpdir(), 'po67-')); frames.forEach((f, i) => writeFileSync(join(d, String(i).padStart(4, '0') + '.png'), raw(f)));
  execFileSync('python3', ['-c', `
import sys,glob
from PIL import Image
d,out,ms,k,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
f=[Image.open(x).convert('RGB') for x in sorted(glob.glob(d+'/*.png'))]
s=Image.new('RGB',(f[0].width,f[0].height*8))
for i in range(8): s.paste(f[i*(len(f)-1)//7],(0,i*f[0].height))
p=s.quantize(n,dither=0); f=[x.quantize(palette=p,dither=0).resize((x.width*k,x.height*k),0) for x in f]
f[0].save(out,save_all=True,append_images=f[1:],duration=[ms]*(len(f)-1)+[1200],loop=0,optimize=False,disposal=1)`, d, file(name), ms, scale, colors]);
};
const ready = async (lang = 'ja') => {
  await p.goto(`${o.url}&lang=${lang}`); await p.waitForSelector('html[data-ready]');
  await p.evaluate(() => {
    const d = po; d.hold = true; document.querySelector('#title').hidden = true;
    window.until = (i, f, inp = d.bot) => { d.begin(i); let k = 0; while (!f(d.s) && k++ < 9000) d.tick(inp(d.s)); d.draw(); d.hint(); };
    window.film = (n, every, inp = d.bot) => { const c = document.querySelector('#screen'), r = []; for (let k = 0; k < n; k++) { d.tick(inp(d.s)); if (k % every === 0) { d.draw(); r.push(c.toDataURL()); } } return r; };
    window.big = (k = 3) => { const s = document.querySelector('#screen'), c = document.createElement('canvas'); c.width = s.width * k; c.height = s.height * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); return c.toDataURL(); };
    window.F = s => new Function('s', 'return ' + s);
  });
};
const at = (i, f) => p.evaluate(([i, f]) => until(i, F(f)), [i, f]), save = async (n, f = () => big()) => writeFileSync(file(n), raw(await p.evaluate(f)));

if (want('pages')) for (const l of ['ja', 'en']) {
  const e = l === 'ja' ? '' : '-en'; await p.goto(`${o.url}&lang=${l}`); await p.waitForSelector('html[data-ready]'); await p.evaluate(() => { po.hold = true; for (let k = 0; k < 40; k++) po.tick(); po.draw(); }); await p.screenshot({ path: file(`hero${e}.png`) });
  await ready(l); await at(2, 's.clearAt&&s.t-s.clearAt>405'); await p.screenshot({ path: file(`clear${e}.png`) });
}
if (want('stills')) for (const l of ['ja', 'en']) {
  const e = l === 'ja' ? '' : '-en'; await ready(l); await at(0, 's.cast&&s.cast.t>26'); await save(`read-letter${e}.png`, () => big(2)); await at(0, 's.cast&&s.cast.t>50'); await save(`read-count${e}.png`, () => big(2)); if (l === 'en') continue;
  await at(0, 's.swaps&&s.t>158'); await save('stage1.png'); await at(1, 's.h.x>1330'); await save('stage2.png'); await at(2, 's.t>60'); await save('stage3.png');
  await p.evaluate(() => { po.begin(3); for (const [x, sel] of [[260, 0], [390, 1], [130, 2]]) { po.s.x = x; po.s.y = -.1; po.s.sel = sel; po.tick({}); po.tick({ press: true }); for (let i = 0; i < 90; i++) po.tick({}); } for (let i = 0; i < 160; i++) po.tick({ x: i < 60 ? 1 : 0 }); po.draw(); }); await save('free.png');
  await save('layers.png', () => { until(0, s => s.swaps && s.t > 230); const s = document.querySelector('#screen'), w = s.width, h = s.height, c = document.createElement('canvas'); c.width = w * 4 + 8; c.height = h * 4 + 8; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#fff6e2'; g.fillRect(0, 0, c.width, c.height); [0, 1, 2, 9].forEach((layer, i) => { po.draw({ layer, hud: i === 3 }); g.drawImage(s, i % 2 * (w * 2 + 8), (i >> 1) * (h * 2 + 8), w * 2, h * 2); }); return c.toDataURL(); });
  await save('sprites.png', async () => { const a = await import('./js/art.mjs'), K = 5, [c, g] = a.canvas(274 * K, 40 * K); g.setTransform(K, 0, 0, K, 0, 0); g.fillStyle = '#7cc4f0'; g.fillRect(0, 0, 274, 40); let x = 6; const put = (q, y) => { g.drawImage(q, x, y); x += q.width + 5; }; for (const f of [0, 1, 2, 3]) put(a.post(f), 9); put(a.post(0, true), 9); put(a.post(0, false, 1, true), 9); for (const i of [0, 2]) put(a.thing(1, i, i * 1.6), 15); put(a.thing(4, 0, .8), 11); put(a.thing(5, 0, 0), 14); for (const i of [0, 3]) put(a.balloon(i), 13); put(a.crow(0), 16); return c.toDataURL(); });
}
if (want('burst')) { await ready(); await at(0, 's.cast&&s.cast.t>4'); gif('burst.gif', await p.evaluate(() => film(330, 3)), 50, 2, 112); }
if (want('rise')) { await ready(); await at(0, 's.swaps===2'); gif('rise.gif', await p.evaluate(() => film(200, 3)), 50, 2, 112); }
if (want('fly')) { await ready(); await at(1, 's.cast'); gif('fly.gif', await p.evaluate(() => film(520, 4)), 66, 2, 112); }
if (want('name')) { await ready(); await at(2, 's.bot&&s.bot.step===3&&s.x<290'); gif('name.gif', await p.evaluate(() => film(210, 3)), 60, 2, 96); }
if (want('stars')) { await ready(); await at(2, 's.bot&&s.bot.step===7'); gif('stars.gif', await p.evaluate(() => film(230, 4)), 66, 2, 96); await at(2, "s.state==='clear'"); gif('dawn.gif', await p.evaluate(() => film(330, 5)), 80, 2, 112); }
if (want('lab')) {
  await p.goto(o.url + '#/lab'); await p.reload(); await p.waitForSelector('html[data-ready]'); const grab = q => p.evaluate(q => new Promise(k => requestAnimationFrame(() => k(document.querySelector(q).toDataURL()))), q), wait = ms => p.waitForTimeout(ms);
  await wait(1200); let r = []; for (const v of [67, 66, 140, 147, 5, 222]) { await p.evaluate(v => po.lab.set(v, false), v); for (let i = 0; i < 16; i++) { r.push(await grab('#c1')); await wait(45); } } gif('lab-lamps.gif', r, 70, 2, 96);
  r = []; for (let s = -1; s < 3; s++) { if (s >= 0) await p.evaluate(s => po.lab.go(s), s); for (let i = 0; i < 17; i++) { r.push(await grab('#c2')); await wait(i < 12 ? 35 : 5); } for (let i = 0; i < 9; i++) r.push(r.at(-1)); } gif('lab-twice.gif', r, 70, 2, 96);
  for (const m of ['right', 'wrong', 'bytes', 'text']) { await p.evaluate(m => po.lab.read(m), m); await wait(900); writeFileSync(file(`galaxy-${m}.png`), raw(await grab('#c3'))); }
}
if (want('mobile')) {
  const q = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), m = q.page, shots = [await m.screenshot()];
  for (const [i, f] of [[0, 's.swaps&&s.t>158'], [1, 's.h.x>1330']]) { await m.evaluate(([i, f]) => { const g = new Function('s', 'return ' + f); po.hold = true; po.begin(i); while (!g(po.s)) po.tick(po.bot(po.s)); po.draw(); po.hint(); }, [i, f]); shots.push(await m.screenshot()); } await q.close();
  const d = mkdtempSync(join(tmpdir(), 'po67-')); shots.forEach((b, i) => writeFileSync(join(d, i + '.png'), b)); execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=[Image.open(sys.argv[1]+'/%d.png'%i).convert('RGB') for i in range(3)]
s=Image.new('RGB',(780*3+40,1688),(255,255,255))
for i,x in enumerate(f): s.paste(x,(i*800,0))
s.resize((1190,844),1).save(sys.argv[2],optimize=True)`, d, file('mobile.png')]);
}
if (o.errors.length) { console.log(o.errors.slice(0, 3)); process.exitCode = 1; } await o.close();
