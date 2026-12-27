// ドット絵。すべてコードで描く。画像ファイルは使わない
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
// 色の境目は、4×4の点の模様でぼかす
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = (p, q, t) => p + (q - p) * t; return m(m(hash(i, j), hash(i + 1, j), a), m(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
// 色の列は中身の文字列で覚える。配列そのものをキーにすると、その場で書いた配列の数だけ増え続ける
const cache = new Map(), pal = r => { const k = r.join(); let p = cache.get(k); if (!p) cache.set(k, p = r.map(rgb)); return p; };
/** 0〜1の明るさを色の列へ。境目は4×4の点の模様でつなぐ */
export const pick = (ramp, t, x, y, d = .9) => { const p = pal(ramp); return p[Math.max(0, Math.min(p.length - 1, Math.floor(t * (p.length - 1) + (bayer(x, y) - .5) * d + .5)))]; };
export function paint(w, h, f) {
  const [c, g] = canvas(w, h), im = g.createImageData(c.width, c.height), d = im.data;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const p = f(x, y); if (p) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] ?? 255; } }
  g.putImageData(im, 0, 0); return c;
}
export const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
/** 光の当たった球。葉、月、実などに使う */
export function ball(g, cx, cy, r, ramp, rough = 0, seed = 0) {
  const c = paint(r * 2 + 4, r * 2 + 4, (x, y) => { const dx = x - r - 2, dy = y - r - 2, d = Math.hypot(dx, dy), e = r - (rough ? noise(x / 3 + seed, y / 3) * rough : 0); if (d > e) return; return pick(ramp, .5 - (dx * .5 + dy) / r * .42 + (rough ? (noise(x / 3.2 + seed * 7, y / 2.6) - .5) * .5 : 0), x, y); });
  g.drawImage(c, cx - r - 2 | 0, cy - r - 2 | 0);
}

// 文字と光 ───────────────────────
const words = new Map(); export const forget = () => { words.clear(); glyphs.clear(); };
const glyphs = new Map(), GK = 8;
/** DotGothic16 の1文字を8倍で描き、輪郭の集まる位置から格子のずれを求めて、マスの中心だけを読む */
function glyph(ch) {
  if (glyphs.has(ch)) return glyphs.get(ch);
  const K = GK, font = `${16 * K}px DotGothic16, monospace`, [m, q] = canvas(24 * K, 20 * K); q.font = font; const w = Math.round(q.measureText(ch).width / K); q.fillStyle = '#fff'; q.fillText(ch, 2 * K, 15 * K);
  const W = m.width, H = m.height, d = q.getImageData(0, 0, W, H).data, on = (x, y) => d[(y * W + x) * 4 + 3] > 127, ex = new Array(K).fill(0), ey = new Array(K).fill(0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const v = on(x, y); if (v !== on(x - 1, y)) ex[x % K]++; if (v !== on(x, y - 1)) ey[y % K]++; }
  const far = e => { let b = 0, s = Infinity; for (let c = 0; c < K; c++) { let v = 0; e.forEach((n, i) => { const k = Math.abs(i - c), z = Math.min(k, K - k); v += n * (K / 2 - z) ** 2; }); if (v < s) { s = v; b = c; } } return b; }, cx = far(ex), cy = far(ey), bits = [];
  for (let y = 0; y < 18; y++) for (let x = 0; x < w + 1; x++) if (on(Math.min(W - 1, (x + 2) * K + cx - (cx > 4 ? K : 0)), Math.min(H - 1, (y + 1) * K + cy))) bits.push([x, y]);
  const r = { w, bits }; glyphs.set(ch, r); return r;
}
/** ドット絵の文字。数字は読みやすいように太くする */
export function text(str, col = '#ffffff', shadow = null) {
  const key = str + col + shadow; if (words.has(key)) return words.get(key);
  const fat = /^[\d×/＋+→ ?X-]+$/.test(str), set = new Set(); let w = 1; for (const ch of str) { const q = glyph(ch); for (const [x, y] of q.bits) { set.add((x + w) * 32 + y); if (fat) set.add((x + w + 1) * 32 + y); } w += q.w + (fat ? 1 : 0); }
  const C = rgb(col), S = shadow && rgb(shadow), on = (x, y) => y >= 0 && set.has(x * 32 + y), c = paint(w + 2, 19, (x, y) => on(x, y) ? C : S && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1)) ? S : null); words.set(key, c); return c;
}
const lights = new Map();
export function light(col, r) { const k = col + r; if (!lights.has(k)) { const p = rgb(col); lights.set(k, paint(r * 2, r * 2, (x, y) => { const v = 1 - Math.hypot(x - r + .5, y - r + .5) / r; return v > bayer(x, y) * .55 ? [...p, Math.min(1, v * v * 1.1) * 150] : null; })); } return lights.get(k); }

export const INK = '#14204a', PAPER = '#fff6e2', RED = '#ec3b2f', ORANGE = '#ff9a1f';
export const THEMES = [
  { sky: ['#2a78cc', '#4a9de2', '#7cc4f0', '#b4e2f4', '#e6f5ee', '#fff0d0'], far: ['#7fa6dc', '#9cc0ea', '#c4def4', '#ffffff'], mid: ['#2c6a8c', '#3f8a9c', '#79b8bc'], soil: ['#1a2a62', '#26408a', '#3a62b4', '#5f8fd6'], snow: ['#8fb6ea', '#cfe4fa', '#ffffff'], light: '#fff2b8', tree: ['#123c4c', '#1d6458', '#3a9468'] },
  { sky: ['#33237a', '#6a3598', '#b8489c', '#f0687c', '#ff9c62', '#ffd27a', '#fff2b8'], far: ['#7a4a9e', '#a05aa4', '#d878a0', '#ffd8c8'], mid: ['#54307c', '#7a3f8c', '#b45a94'], soil: ['#2c1a58', '#48287a', '#70409a', '#a864b4'], snow: ['#e08ab0', '#ffc8c0', '#fff4e4'], light: '#ffe08a', tree: ['#2a1a54', '#4c2f74', '#7a4c90'] },
  { sky: ['#060a26', '#0c1540', '#16265e', '#233c80', '#38589c', '#5c80b8'], far: ['#1c2f6c', '#2a4584', '#456aa8', '#a4c0e8'], mid: ['#0f1b48', '#18285c', '#2a427c'], soil: ['#0c1236', '#141f50', '#213370', '#365098'], snow: ['#4a66ac', '#8aa6dc', '#dce8ff'], light: '#ffd060', tree: ['#0a1838', '#12304c', '#1e4c5c'] },
];
export const DAWN = ['#4560b4', '#8c78c4', '#e484a4', '#ffa87c', '#ffd88a', '#fff6cc'];

// 小さな数字（3×5）。番号や0と1の刻印に使う
const TROW = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '/': [1, 1, 2, 4, 4], '-': [0, 0, 7, 0, 0], '…': [0, 0, 0, 0, 5] };
export function tiny(g, str, x, y, col) { g.fillStyle = col; [...String(str)].forEach((c, i) => (TROW[c] ?? []).forEach((r, j) => { for (let b = 0; b < 3; b++) if (r >> 2 - b & 1) g.fillRect((x | 0) + i * 4 + b, (y | 0) + j, 1, 1); })); }
const tinyOn = (d, x, y) => TROW[d][y] >> 2 - x & 1;

const store = new Map(); const keep = (k, f) => { if (!store.has(k)) store.set(k, f()); return store.get(k); };
const grid = (rows, C) => { const P = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rgb(v)])); return paint(rows[0].length, rows.length, (x, y) => P[rows[y][x]]); };

// 主人公「ポスト」─────────────────
const POST = [
  '......wwww......',
  '....kkwwwwkk....',
  '..kkwwwwwwwwkk..',
  '.kwwwrrrrwwrrdk.',
  'krrrrrrrrrrrrddk',
  'kdddddddddddddDk',
  '.kkkkkkkkkkkkkk.',
  '..khrrrrrrrrdk..',
  '..khrkkrrkkrdk..',
  '..khrkkrrkkrdk..',
  '..khrkkrrkkrdk..',
  '..kprrrrrrrrpk..',
  '..khkkkkkkkkdk..',
  '..khkkkkkkkkdk..',
  '..khrrrrrrrrdk..',
  '..kttttttttttk..',
  '..khwwwwwwwwdk..',
  '..khwwrrrrwwdk..',
  '..khwwwrrwwwdk..',
  '..khrrrrrrrrdk..',
  '.kdddddddddddDk.',
  '.kkkkkkkkkkkkkk.',
];
const LEGS = [['....kk....kk....', '....kkk...kkk...'], ['...kk......kk...', '...kkk.....kk...'], ['.....kk..kk.....', '.....kkk.kkk....'], ['................', '....kk....kk....']];
/** f: 足、blink: まばたき、open: 口を開ける */
export function post(f = 0, blink = false, dir = 1, open = false) {
  return keep(`post${f}${blink}${dir}${open}`, () => {
    let rows = [...POST, ...LEGS[f]]; if (blink) rows = rows.map((r, y) => y === 8 || y === 10 ? r.replace('kkrrkk', 'rrrrrr') : r); else rows[8] = '..khrwkrrwkrdk..'; if (open) { rows[11] = '..kpkkkkkkkkpk..'; rows[12] = '..khkooooookdk..'; rows[13] = '..khkooooookdk..'; rows[14] = '..khkkkkkkkkdk..'; }
    const c = grid(rows, { k: INK, r: RED, d: '#b41f38', D: '#8a1238', h: '#ff8468', w: '#ffffff', p: '#ff9a86', t: '#23b8a4', o: '#7a1030' }); if (dir > 0) return c; const [q, g] = canvas(16, 24); g.translate(16, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return q;
  });
}

// みかん、だるま、まり、風船 ─────────────
export function thing(kind, v = 0, a = 0) {
  const n = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  if (kind === 1) { const face = v % 5 === 2, shade = v % 3; return keep(`m${n}${face}${shade}`, () => { const [c, g] = canvas(13, 13); ball(g, 6, 6, 5, [INK, INK]); const R = [['#d8560f', '#f57f10', '#ff9f22', '#ffc850'], ['#c84a12', '#ee7212', '#ff9320', '#ffba44'], ['#e0640a', '#ff8c14', '#ffaa2c', '#ffd868']][shade]; ball(g, 6, 6, 4.6, [...R, '#fff0a8']); const t = n * Math.PI / 4 - Math.PI / 2, lx = 6 + Math.round(Math.cos(t) * 4), ly = 6 + Math.round(Math.sin(t) * 4); rect(g, lx - 1, ly, 3, 1, '#2f9a4c'); rect(g, lx, ly - 1, 1, 2, '#1c6a48'); if (face) { rect(g, 4, 6, 1, 2, INK); rect(g, 8, 6, 1, 2, INK); rect(g, 6, 8, 1, 1, INK); } return c; }); }
  if (kind === 4) return keep(`d${n}`, () => { const [c, g] = canvas(21, 21); ball(g, 10, 10, 9, [INK, INK]); ball(g, 10, 10, 8, ['#8a1238', '#c42436', '#ec3b2f', '#ff7a5c']); const [q, h] = canvas(21, 21); h.fillStyle = '#fff0d8'; h.fillRect(5, 5, 11, 7); h.fillRect(6, 4, 9, 9); h.fillStyle = INK; h.fillRect(6, 7, 3, 3); h.fillRect(12, 7, 3, 3); h.fillRect(6, 5, 3, 1); h.fillRect(12, 5, 3, 1); h.fillRect(9, 11, 3, 1); h.fillStyle = '#ffd04a'; h.fillRect(8, 15, 5, 1); h.fillRect(7, 16, 1, 1); h.fillRect(13, 16, 1, 1); g.translate(10.5, 10.5); g.rotate(n * Math.PI / 4); g.drawImage(q, -10.5, -10.5); return c; });
  if (kind === 5) return keep(`t${n}${v % 3}`, () => { const P = [['#ff5a8a', '#23b8a4'], ['#5a6af0', '#ffd04a'], ['#23b8a4', '#ec3b2f']][v % 3], t0 = n * Math.PI / 4; return paint(15, 15, (x, y) => { const dx = x - 7, dy = y - 7, d = Math.hypot(dx, dy); if (d > 6.6) return; if (d > 5.6) return rgb(INK); const a = Math.atan2(dy, dx) - t0, z = Math.abs(((a / (Math.PI / 3) % 1) + 1) % 1 - .5) * d; return rgb(d < 1.6 ? '#ffffff' : z < .55 ? '#fff6e2' : (Math.floor(a / (Math.PI / 3) + 12) & 1) ? P[0] : P[1]); }); });
  return balloon(v);
}
const BALL = [['#b41f38', '#ec3b2f', '#ff8468'], ['#c86a10', '#ff9a1f', '#ffd868'], ['#c89a20', '#ffd64a', '#fff6b8'], ['#127a78', '#23b8a4', '#8cf0d0'], ['#2a4ab4', '#4a82ee', '#a8d8ff'], ['#a02c80', '#f0609c', '#ffb8cc']];
export const balloon = v => keep('b' + v % 6, () => { const [c, g] = canvas(13, 16); ball(g, 6, 6, 6, [INK, INK]); ball(g, 6, 6, 5, BALL[v % 6]); rect(g, 3, 3, 2, 2, '#ffffff'); rect(g, 5, 12, 3, 2, BALL[v % 6][0]); return c; });
export function crow(f, dead) { return keep(`crow${f}${dead}`, () => grid(f ? ['..kk..........', '..kkkk........', '...kkkkk......', 'yykkkkkkkkkkk.', '.kwkkkkkkkkkkk', '..kkkkkkkkk...', '....kkkk......'] : ['..............', '..............', '...kkk........', 'yykkkkkkkkkkk.', '.kwkkkkkkkkkkk', '..kkkkkkkkk...', '...kkkkkkk....', '....kkkkk.....', '......kk......'], { k: dead ? '#6a5a9a' : '#241a48', w: '#ffffff', y: '#ffb02e' })); }
export const card = () => keep('card', () => grid(['kkkkkkkkkkkkk', 'kwwwwwwwwwrrk', 'kwbbbbwwwwrrk', 'kwwwwwwwwwwwk', 'kwbbbbbbwwwwk', 'kwwwwwwwwwwwk', 'kwbbbbwwwwwwk', 'kwwwwwwwwwwwk', 'kkkkkkkkkkkkk'], { k: INK, w: '#ffffff', r: RED, b: '#9cb4e0' }));

// 切手。名前の1文字が1枚の切手になる ──────────
export const SW = 22, SH = 24;
export function stamp(v, ch, mode = 'on') {
  return keep(`s${v}${ch}${mode}`, () => {
    const [bg, line, ink] = { on: ['#ffffff', '#f7b9a4', INK], sel: ['#ffe27a', RED, '#c01c30'], dim: ['#c8d2ec', '#9caad4', '#3a4a80'] }[mode], [c, g] = canvas(SW + 2, SH + 2), notch = (x, y) => (x === 0 || x === SW - 1) && y % 4 === 1 || (y === 0 || y === SH - 1) && x % 4 === 1;
    g.drawImage(paint(SW + 2, SH + 2, (x, y) => { const f = (a, b) => a >= 0 && b >= 0 && a < SW && b < SH && !notch(a, b); if (f(x - 1, y - 1)) return rgb(x === 3 && y > 2 && y < SH - 1 || y === 3 && x > 2 && x < SW - 1 || x === SW - 2 && y > 2 && y < SH - 1 || y === SH - 2 && x > 2 && x < SW - 1 ? line : bg); if (f(x, y - 1) || f(x - 1, y) || f(x - 2, y - 1) || f(x - 1, y - 2)) return rgb(INK); }), 0, 0);
    if (ch) { const w = text(ch, ink); g.drawImage(w, Math.round((SW + 2 - w.width) / 2), 4); } else if (v) for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) { const h = hash(x + v * 13, y + v * 7); if (h > .42) rect(g, 5 + x * 2.4, 5 + y * 2.2, 2, 2, h > .85 ? '#ff3f8e' : h > .7 ? '#18b8c8' : ink); }
    return c;
  });
}
/** 木箱。札に個数が出る */
export function crate(n, hot) { return keep(`c${n}${hot}`, () => { const [c, g] = canvas(40, 28); g.drawImage(paint(40, 28, (x, y) => { if (!x || !y || x === 39 || y === 27) return rgb(INK); if (y < 4) return rgb(y < 2 ? '#ffdca0' : '#e8a860'); if (x < 4 || x > 35) return pick(['#8a4a2c', '#c87c44', '#e8a860'], .8 - y / 40, x, y); return y % 8 === 4 ? rgb('#7a3c28') : pick(['#8a4a2c', '#b86a38', '#d08a4c'], .75 - y / 44 + (noise(x / 9, y * 2) - .5) * .5, x, y); }), 0, 0); rect(g, 3, 5, 34, 20, INK); rect(g, 4, 6, 32, 18, hot ? '#ffe27a' : '#fff6e2'); const w = text(String(n), n > 1 ? '#d8281f' : INK); g.drawImage(w, Math.round(20 - w.width / 2), 6); return c; }); }

// 背景 ─────────────────────────
export function sky(k, w, h, dawn = false) {
  const T = dawn ? DAWN : THEMES[k].sky, hz = h * (k === 1 ? .9 : .76), sx = w * (k === 1 ? .7 : k === 2 ? .42 : .9), sy = k === 1 ? h * .56 : dawn ? h * .3 : h * .15, S = k === 1 ? 46 : dawn ? 34 : 14, sun = k !== 2 || dawn;
  return paint(w, h, (x, y) => {
    const dx = x - sx, dy = y - sy, r = Math.hypot(dx, dy); let v = Math.min(1, y / hz) * .96;
    if (sun && r < S) return pick(k === 1 ? ['#ff6a5c', '#ff9c4e', '#ffdc6a', '#fff8cc'] : ['#ffcf6a', '#fff0b0', '#ffffff'], .85 - dy / S * .4, x, y);
    if (sun) { const a = Math.atan2(dy, dx), ray = Math.sin(a * (dawn ? 22 : 15)) > .3 ? dawn ? .13 : .07 : 0; v += Math.max(0, 1 - r / (S * 5)) * .32 + ray * Math.max(0, 1 - r / (h * 1.1)); }
    const m = fbm(x / (k === 1 ? 70 : 52) + 9, y / (k === 1 ? 9 : 15) + k * 5), band = k === 2 && !dawn ? .5 : k === 0 ? .53 + Math.max(0, y / h - .22) * .7 : .52 + Math.abs(y / h - .36) * .5;
    if (m > band) { if (k === 0 && !dawn) return pick(['#a8d8f0', '#e2f4f8', '#ffffff'], (m - band) * 6 + .2, x, y); v += (m - band) * (k === 2 ? .5 : 1.3); }
    if (k === 2 && !dawn) { const milky = Math.max(0, 1 - Math.abs(y - (h * .1 + x * .28)) / 44) * noise(x / 9, y / 9); v += milky * .16; if (hash(x, y) > .9985 - milky * .004) return [150, 176, 228]; }
    return pick(T, v, x, y, 1.05);
  });
}
/** 富士に似た山と、遠くの峰。横につながる */
export function mountains(k, w = 520, h = 130) {
  const T = THEMES[k].far, peak = x => { const d = Math.abs(((x - 330 + w * 1.5) % w) - w / 2), main = 112 - (d < 11 ? 2 + (hash(x) > .6) : (d - 9) * (1.18 - Math.min(.72, d / 260))), low = 24 + Math.sin(x / w * 6.283 * 3) * 9 + Math.sin(x / w * 6.283 * 7 + 1) * 5; return [Math.max(main, low), main > low]; };
  return paint(w, h, (x, y) => { const [p, main] = peak(x), d = y - (h - p); if (d < 0) return; const side = ((x - 330 + w * 1.5) % w) - w / 2; if (main && h - y > 70 + Math.abs(((x + 400) % 14) - 7) * 1.6 + Math.sin(x * .21) * 5) return pick([T[2], T[3], T[3]], side < 0 ? .95 : .3, x, y); if (main && d < 1) return rgb(T[2]); return pick([T[0], T[1], T[2]], (side < 0 && main ? .5 : .2) + d / 170, x, y); });
}
/** 雪をかぶった町と木 */
export function town(k, w = 640, h = 110) {
  const T = THEMES[k], [c, g] = canvas(w, h), hill = x => 34 + Math.sin(x / w * 6.283 * 2) * 12 + Math.sin(x / w * 6.283 * 5 + 2) * 6; g.drawImage(paint(w, h, (x, y) => { const d = y - (h - hill(x)); if (d < 0) return; return d < 5 ? pick(T.snow, .75 - d / 10, x, y) : pick(T.mid, .85 - d / 46, x, y); }), 0, 0);
  for (let i = 0; i < 34; i++) { const x = hash(i, 5) * w | 0, y = h - hill(x) + 5, s = 12 + hash(i, 6) * 16 | 0; if (hash(i, 7) > .52) tree(g, x, y, s, T); else { const W = 16 + s * .7 | 0, H = 8 + s * .5 | 0, X = Math.min(w - W - 2, x); rect(g, X, y - H, W, H + 3, T.mid[0]); for (let r = 0; r < 8; r++) rect(g, X - 3 + r, y - H - r, W + 6 - r * 2, 1, r < 3 ? T.snow[1] : T.snow[2]); for (let q = 3; q < W - 4; q += 6) rect(g, X + q, y - H + 4, 3, 4, hash(i, q) > (k ? .25 : .6) ? '#ffe08a' : T.mid[1]); } }
  return c;
}
export function tree(g, x, y, s, T) { for (let r = 0; r < s; r++) { const t = r / s, e = (t * s * .42) * (.72 + (r % 7) / 7 * .4) | 0, Y = y - s + r | 0; rect(g, x - e, Y, e * 2 + 1, 1, T.tree[r % 7 > 4 ? 0 : 1]); rect(g, x - e, Y, Math.max(1, e), 1, r % 7 < 2 ? T.snow[2] : T.tree[r % 7 > 4 ? 1 : 2]); if (r % 7 < 2) rect(g, x, Y, e * .6, 1, T.snow[1]); } rect(g, x - 1, y, 3, 3, T.tree[0]); }

/** 地面。雪、岩、そして奥に刻まれた 0 と 1 */
export function terrain(l) {
  const T = THEMES[l.theme], x0 = l.bounds[0] - 260, x1 = l.bounds[1] + 260, y0 = l.fly ? -170 : Math.min(-60, ...l.solids.filter(q => !q.only && q.x > -10 && q.x < l.bounds[1] - 1).map(q => q.y)) - 12, y1 = 330, w = x1 - x0, h = y1 - y0, m = new Uint8Array(w * h);
  const H = l.hills, ridge = x => { for (let i = 1; i < H.length; i++) if (x < H[i][0]) { const [a, p] = H[i - 1], [b, q] = H[i]; return p + (q - p) * Math.max(0, (x - a) / (b - a)); } return H.at(-1)[1]; };
  if (l.fly) for (let x = 0; x < w; x++) { const X = x + x0, r = ridge(X), t = -r - y0 + ((H.some(([a, p], i) => H[i + 1] && X >= a && X <= H[i + 1][0] && p === H[i + 1][1])) ? 0 : (noise(X / 7, 2) - .5) * 9) | 0; for (let y = Math.max(0, t); y < h; y++) m[y * w + x] = 1; }
  else for (const q of l.solids) if (!q.only) { const wall = q.y < -480; if (wall || q.w === 6) continue; for (let y = Math.max(0, q.y - y0); y < Math.min(h, q.y + q.h - y0); y++) for (let x = Math.max(0, q.x < 0 ? 0 : q.x - x0); x < Math.min(w, q.x + q.w >= l.bounds[1] ? w : q.x + q.w - x0); x++) m[y * w + x] = 1; }
  const top = new Int16Array(w * h), side = new Uint8Array(w * h).fill(99), bot = new Uint8Array(w * h).fill(99);
  for (let x = 0; x < w; x++) for (let y = 0, d = 99; y < h; y++) { const i = y * w + x; if (m[i]) { d = y && !m[i - w] ? 0 : d + 1; top[i] = Math.min(999, d); } else d = -1; }
  for (let y = 0; y < h; y++) { for (let x = 0, d = 99; x < w; x++) { const i = y * w + x; d = m[i] ? Math.min(99, d + 1) : -1; side[i] = Math.max(0, d); } for (let x = w - 1, d = 99; x >= 0; x--) { const i = y * w + x; d = m[i] ? Math.min(99, d + 1) : -1; side[i] = Math.min(side[i], Math.max(0, d)); } }
  for (let x = 0; x < w; x++) for (let y = h - 1, d = 99; y >= 0; y--) { const i = y * w + x; d = m[i] ? Math.min(99, d + 1) : -1; bot[i] = Math.max(0, d); }
  const c = paint(w, h, (x, y) => {
    const i = y * w + x; if (!m[i]) return; const X = x + x0, Y = y + y0, t = top[i], s = side[i], b = bot[i], cap = 5 + noise(X / 6, 9) * 5 + (s < 3 ? 2 : 0) | 0;
    if (t < cap) { if (t === 0 && s > 0) return rgb(T.snow[2]); return pick(T.snow, 1 - t / cap * .75, X, Y); } if (t === cap) return rgb(T.soil[0]);
    if (s === 0 || b === 0) return rgb(INK); if (s < 3) return rgb(T.soil[3]); if (b < 3) return rgb(T.soil[0]);
    const gx = Math.floor(X / 11), gy = Math.floor(Y / 13), lx = ((X % 11) + 11) % 11 - 3, ly = ((Y % 13) + 13) % 13 - 4, dug = hash(gx, gy + 40); if (dug > .74 && lx >= 0 && lx < 3 && ly >= 0 && ly < 5 && tinyOn(dug > .87 ? 1 : 0, lx, ly)) return rgb(T.soil[dug > .95 ? 3 : 2]);
    return pick([T.soil[0], T.soil[0], T.soil[1], T.soil[2]], .62 - Math.min(1, t / 130) * .5 + (fbm(X / 15, Y / 9) - .5) * .8, X, Y);
  });
  return { c, x: x0, y: y0 };
}
/** 木の柵。物だけを止めて、人は通す */
export function lattice(h) { return keep('lat' + h, () => paint(6, h, (x, y) => { const q = y % 12; if (q > 9) return rgb(q === 10 ? '#ffb05c' : '#8a3c34'); if (x === 1 || x === 4) return rgb(x === 1 ? '#ff7458' : '#c42c38'); if (x === 2 || x === 5) return [...rgb('#6c1238'), 150]; })); }

/** 郵便局。2面ではこれが飛ぶ */
export function office(k) {
  return keep('office' + k, () => {
    const [c, g] = canvas(92, 72), T = THEMES[k], wall = ['#e8c8a4', '#fff0d2', '#ffffff'];
    rect(g, 9, 30, 74, 42, INK); g.drawImage(paint(72, 41, (x, y) => y % 9 === 8 ? rgb('#d8b490') : pick(wall, .85 - x / 120 - y / 100, x, y)), 10, 31);
    for (let r = 0; r < 24; r++) { const a = 24 - r, e = Math.round(3 + a * .1) + (23 - r) * .55 | 0; rect(g, e, 9 + r, 92 - e * 2, 1, INK); g.drawImage(paint(92 - e * 2 - 2, 1, x => r < 7 + noise(x / 5, 3) * 5 ? rgb(r < 5 ? '#ffffff' : '#cfe4fa') : pick(['#8a1238', '#c42436', '#ec3b2f'], (r % 6 > 3 ? .3 : .9) - x / 190, x + e, r)), e + 1, 9 + r); }
    rect(g, 0, 32, 92, 3, INK); rect(g, 1, 32, 90, 1, '#ff8468');
    rect(g, 36, 44, 20, 28, INK); g.drawImage(paint(18, 27, (x, y) => pick(['#0e6a70', '#1c9a90', '#4cd0b4'], .8 - x / 26, x, y)), 37, 45); rect(g, 51, 58, 2, 2, '#ffe27a'); rect(g, 40, 48, 12, 7, '#ffe8a0');
    for (const x of [15, 63]) { rect(g, x, 44, 15, 15, INK); rect(g, x + 1, 45, 13, 13, k ? '#ffd45a' : '#a8e0f4'); rect(g, x + 7, 45, 1, 13, INK); rect(g, x + 1, 51, 13, 1, INK); rect(g, x + 2, 46, 3, 2, '#ffffff'); rect(g, x - 1, 59, 17, 3, '#ffffff'); }
    rect(g, 33, 18, 26, 17, INK); rect(g, 34, 19, 24, 15, '#ffffff'); for (const [x, y, w, h] of [[39, 21, 14, 2], [39, 25, 14, 2], [45, 25, 2, 8]]) rect(g, x, y, w, h, RED); return c;
  });
}
/** 雲。海のように並ぶ */
export function clouds(cols, w = 512, h = 70, seed = 1) { const f = x => { let v = 0; for (let i = 0; i < 26; i++) { const cx = i * w / 26 + hash(i, seed) * 14, r = 11 + hash(i, seed + 3) * 20; let d = Math.abs(x - cx); d = Math.min(d, w - d); if (d < r) v = Math.max(v, Math.sqrt(r * r - d * d)); } return v; }; return paint(w, h, (x, y) => { const e = 36 - f(x), d = y - e; if (d < 0) return; return pick(cols, .98 - d / 46 + (fbm(x / 12, y / 6) - .5) * .35, x, y); }); }
export const star = (f, big) => keep(`star${f}${big}`, () => { const n = big ? 11 : 7, m = n >> 1; return paint(n, n, (x, y) => { const a = Math.abs(x - m), b = Math.abs(y - m), l = a + b; if (a && b) return l <= (big ? 2 : 1) + (f ? 1 : 0) ? rgb('#ffe9a0') : null; return l <= m - (f ? 0 : 1) ? rgb(l < 2 ? '#ffffff' : '#ffe27a') : null; }); });

/** 題字。「ポ」は切手、「67」はみかん67個でできている */
export function logo() {
  const [c, g] = canvas(222, 72), st = stamp(67, 'ポ', 'sel'); g.save(); g.translate(2, 2); g.drawImage(st, 0, 0, (SW + 2) * 2.8, (SH + 2) * 2.6); g.restore();
  const ha = [[[4, 3], [3, 14], [4, 25], [6, 21]], [[11, 9], [26, 8]], [[19, 2], [20, 14], [19, 23], [13, 25], [11, 21], [15, 18], [21, 20], [27, 25]]];
  for (const [ox, oy, col, T] of [[1, 1, INK, 7], [0, 0, '#3a8cf0', 4]]) { g.fillStyle = col; for (const L of ha) for (let p = 1; p < L.length; p++) { const [a, b] = [L[p - 1], L[p]], n = 40; for (let i = 0; i <= n; i++) g.fillRect(Math.round(76 + ox + a[0] + (b[0] - a[0]) * i / n - T / 2), Math.round(26 + oy + a[1] + (b[1] - a[1]) * i / n - T / 2), T, T); } }
  // 6 は35個、7 は32個。あわせて67個
  const pts = [], line = (P, n) => { const seg = []; let L = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push([L, d, P[i - 1], P[i]]); L += d; } for (let k = 0; k < n; k++) { const t = L * k / (n - 1), s = seg.find(q => t <= q[0] + q[1] + .01), u = (t - s[0]) / s[1]; pts.push([s[2][0] + (s[3][0] - s[2][0]) * u, s[2][1] + (s[3][1] - s[2][1]) * u]); } };
  line([[150, 9], [134, 11], [123, 24], [120, 42], [125, 56], [137, 61], [150, 57], [154, 46], [147, 36], [135, 35], [125, 42]], 35); line([[171, 10], [213, 10], [208, 24], [199, 42], [195, 61]], 16); line([[173, 17], [203, 17], [197, 30], [189, 45], [186, 61]], 16);
  pts.forEach(([x, y], i) => g.drawImage(thing(1, i, i * .9), Math.round(x - 6), Math.round(y - 6))); return c;
}
