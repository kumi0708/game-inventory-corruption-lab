// 表紙と、noteに貼れない SVG を PNG にする
import { readFileSync, copyFileSync } from 'node:fs'; import { join } from 'node:path'; import { open } from '../tools/browser.mjs';
const D = join(import.meta.dirname, '../docs/images/'), O = join(import.meta.dirname, 'images/');
for (const a of ['burst.gif', 'lab-lamps.gif', 'fly.gif', 'name.gif', 'stars.gif', 'lab-twice.gif', 'rise.gif', 'layers.png', 'sprites.png']) copyFileSync(D + a, O + a);
const cover = async () => {
  const o = await open({ viewport: { width: 1280, height: 670 } }), p = o.page, ring = [[6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, 5], [5, -5], [-5, -5], [10, 10]].map(([x, y]) => `${x}px ${y}px #14204a`).join();
  await p.evaluate(async () => {
    const a = await import('./js/art.mjs'), K = 4, [c, g] = a.canvas(320, 168); po.hold = true;
    // 冬の空と山。手前は、67個のみかんの山と主人公
    g.drawImage(a.sky(0, 320, 168), 0, 0); const m = a.mountains(0); g.drawImage(m, -100, 34);
    a.rect(g, 0, 156, 320, 12, '#ffffff'); a.rect(g, 0, 156, 320, 1, a.INK);
    // 山に55個、切手から飛び出す途中が12個。合計はちょうど67個
    const rows = [17, 14, 11, 8, 5], fly = [...Array(12)].map((_, i) => { const x = 103 + i * 8.9; return [x, 47 + (x - 152) ** 2 * .0165 + (i % 2) * 3]; }); let n = 0; rows.forEach((k, r) => { for (let i = 0; i < k; i++, n++) g.drawImage(a.thing(1, n, n * .9), Math.round(222 + (i - k / 2) * 10.4 + (r % 2) * 2), 145 - r * 9); }); if (n + fly.length !== 67) throw new Error('みかんが' + (n + fly.length) + '個');
    const q = a.post(0, false, 1, true); g.drawImage(q, 210, 146 - rows.length * 9 - q.height + 12);
    // 左は「ポ」の切手
    const s = a.stamp(67, 'ポ', 'sel'); g.drawImage(s, 18, 62, s.width * 3.5 | 0, s.height * 3.5 | 0);
    fly.forEach(([x, y], i) => g.drawImage(a.thing(1, i * 2, i * 1.3), Math.round(x - 6), Math.round(y - 6)));
    c.className = 'cv scene'; document.body.append(c);
    const el = (t, cls, h) => { const e = document.createElement(t); e.className = 'cv ' + cls; e.innerHTML = h; document.body.append(e); return e.textContent; };
    const w = el('h1', '', 'なぜ<b>「ポ」</b>で<b>67個</b>に増える？') + el('p', 'a', '01000011＝67'); await document.fonts.load('88px DotGothic16', w);
  });
  await p.addStyleTag({ content: `body>*:not(.cv){visibility:hidden!important}.cv{position:fixed;z-index:9;white-space:nowrap;margin:0;font-family:DotGothic16;font-weight:400;image-rendering:pixelated}
.scene{left:0;top:0;width:1280px;height:672px}h1.cv{left:0;width:1280px;text-align:center;top:34px;font-size:88px;line-height:1.3;color:#fff;text-shadow:${ring}}h1.cv b{font-weight:400;color:#ffe27a}
p.cv{border:4px solid #14204a;padding:4px 18px;font-size:40px;line-height:1.4}p.a{left:440px;top:348px;background:#fff6e2;color:#d8281f;box-shadow:7px 7px 0 #14204a}` });
  await p.waitForTimeout(300); await p.screenshot({ path: O + 'cover.png' }); if (o.errors.length) console.log(o.errors); await o.close();
};
const figs = async () => {
  const o = await open(), p = o.page, W = 1260;
  for (const n of ['bits', 'memory', 'ladder', 'twice', 'endian', 'pbd']) { const s = readFileSync(`${D}fig-${n}-ja.svg`, 'utf8'), [, w, h] = s.match(/viewBox="0 0 (\d+) (\d+)"/); await p.setViewportSize({ width: W, height: Math.round(h * W / w) }); await p.setContent(`<style>body{margin:0}body>svg{display:block;width:${W}px;height:auto}</style>${s}`); await p.waitForTimeout(100); await p.screenshot({ path: `${O}${n}.png` }); }
  // 同じバイト列の4通りの読み方を、1枚に並べる
  const names = { right: '正しい順', wrong: '逆の順', bytes: '8ビットずつ', text: '文字として' };
  await p.setViewportSize({ width: W, height: 300 }); await p.setContent(`<style>body{margin:0;background:#14204a;color:#ffe27a;font-family:"Hiragino Kaku Gothic ProN",sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:24px;box-sizing:border-box;text-align:center}b{display:block;font-size:28px;margin-bottom:10px}img{width:100%;image-rendering:pixelated;display:block}</style>${Object.entries(names).map(([k, n]) => `<div><b>${n}</b><img src="data:image/png;base64,${readFileSync(`${D}galaxy-${k}.png`).toString('base64')}"></div>`).join('')}`); await p.waitForTimeout(150); await p.screenshot({ path: `${O}galaxy.png`, fullPage: true });
  await o.close();
};
await Promise.all(process.argv[2] === 'cover' ? [cover()] : [cover(), figs()]);
