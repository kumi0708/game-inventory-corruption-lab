// 画面。規則（core）の状態を読んで描くだけで、書きかえない
import * as A from './art.mjs'; import { L } from './i18n.mjs';
import { letter, bits, countAt, SLOTS } from './mem.mjs'; import { STAR } from './levels.mjs'; import { count, reach, bunch, width } from './core.mjs';
const { INK, text, rect } = A, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - t) ** 3, back = t => 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2;
const FUN = ['#ff9a1f', '#ffe27a', '#ffffff', '#ff5a4a', '#3ac8b0'];

export class View {
  constructor(el) { this.el = el; this.g = el.getContext('2d'); this.w = 400; this.h = 225; this.maps = new Map(); this.art = new Map(); }
  lift = 0;    // タッチ操作のボタンに隠れないよう、下の帯を持ち上げる量
  resize(W, H) {
    const k = Math.min(H / 208, W / 250), w = Math.ceil(W / k), h = Math.ceil(H / k); Object.assign(this.el.style, { width: w * k + 'px', height: h * k + 'px' }); if (w === this.w && h === this.h && this.sky) return;
    this.w = this.el.width = w; this.h = this.el.height = h; this.g.imageSmoothingEnabled = false; this.scene();
  }
  get(k, f) { if (!this.art.has(k)) this.art.set(k, f()); return this.art.get(k); }
  scene() { if (!this.l) return; const k = this.l.theme; this.sky = A.sky(k, this.w, this.h); this.dawn = k === 2 ? A.sky(k, this.w, this.h, true) : null; this.far = this.get('far' + k, () => A.mountains(k)); this.near = this.get('near' + k, () => A.town(k)); if (k === 1) this.sea = [['#b4589c', '#e88aa4', '#ffc4a8', '#ffe8c8'], ['#d0709c', '#ffa898', '#ffd8b4', '#fff6e2']].map((c, i) => this.get('sea' + i, () => A.clouds(c, 512, 90, i + 1))); }
  set(s) {
    const same = this.l === s.l; this.l = s.l; if (!this.maps.has(s.l)) this.maps.set(s.l, A.terrain(s.l)); this.map = this.maps.get(s.l); if (!same || !this.sky) this.scene();
    Object.assign(this, { n: 0, parts: [], pops: [], cx: s.x, cy: s.y, foot: s.y, ax: .42, shake: 0, flash: 0, zoom: 0, dawnT: 0, mouth: 0, bump: [0, 0, 0], tag: 0, balls: [], sway: 0, squash: 0, stars: s.l.theme === 2 ? count(s, 1) : 0, fall: 0, mail: [], shut: 0 });
  }
  X(x) { return Math.round(x - this.cx + this.w * this.ax); }
  Y(y) { return Math.round(y - this.cy + this.h * this.ay); }

  tick(s, title) {
    const n = ++this.n; this.title = title; const f = s.l.fly, tall = this.w < 300, N = f ? count(s, 0) : 0;
    const gx = title ? 164 : s.cast && !f ? (s.x + s.l.boxes[s.cast.k].x) / 2 : f ? s.x + 30 : s.x + s.face * 14; const gax = title ? (this.w > 330 ? .73 : .5) : s.state === 'clear' && this.w > 330 && !f ? .36 : f ? (tall ? .4 : .38) : .46;
    this.ay = title ? (tall ? .84 : .82) : f ? .66 : .59; this.cx += (gx - this.cx) * .1; this.ax += (gax - this.ax) * .08;
    const gy = title ? 0 : f ? s.y - (N > 12 ? 2 + bunch(N) * .66 : 4) : this.footY(s); this.cy += (gy - this.cy) * (f ? .08 : .1); if (!title && !f) this.cx = clamp(this.cx, s.l.bounds[0] - 60 + this.w * this.ax, Math.max(s.l.bounds[0] - 60 + this.w * this.ax, s.l.bounds[1] + 60 - this.w * (1 - this.ax)));
    this.shake *= .87; this.flash *= .86; this.mouth = Math.max(0, this.mouth - 1); this.tag *= .9; this.squash *= .84; this.bump = this.bump.map(v => v * .88); this.shut = Math.max(0, this.shut - 1);
    if (f) this.fleet(s, N); if (s.l.theme === 2) { this.fall = clamp(this.fall + (count(s, 1) < 100 ? .012 : -.03)); if (s.state === 'clear') { this.dawnT = clamp(this.dawnT + .006); const e = s.t - s.clearAt; if (e > 40 && e < 380 && e % 4 === 0) this.mail.push({ x: s.x, y: s.y - 16, a: hashA(e) * .9 - 1.95, v: 2.2 + hashA(e + 9), t: 0 }); if (e % 4 === 0 && e < 380) this.mouth = 6; } }
    for (const m of this.mail) { m.t++; m.x += Math.cos(m.a) * m.v; m.y += Math.sin(m.a) * m.v; m.a += Math.sin(m.t * .08 + m.v * 9) * .03; } this.mail = this.mail.filter(m => m.t < 200);
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.n--; } this.parts = this.parts.filter(p => p.n > 0); for (const p of this.pops) p.t++; this.pops = this.pops.filter(p => p.t < p.life);
    if (s.ground && Math.abs(s.vx) > 1 && n % 7 === 0 && !s.on) this.burst(s.x - s.face * 5, s.y - 1, 2, ['#ffffff'], .7, .03, 16);
  }
  /** 視点の高さ。ふつうのジャンプでは動かさない */
  footY(s) { if (s.ground || s.y > this.foot || s.y < this.foot - 46) this.foot = s.y; return this.foot; }
  /** 風船の束。中心から外へ、ひまわりの種の並びで広げ、1つずつ遅れてついてくる */
  fleet(s, N) {
    const want = N > 11 ? N : 1, B = this.balls, h = s.h; while (B.length > want) { const b = B.pop(); if (want < 12) this.burst(b.x, b.y, 2, [FUN[B.length % 5]], 1.6); } for (let k = 0; k < 3 && B.length < want; k++) B.push({ x: s.x + 30, y: s.y - 66, vx: 0, vy: 0 });
    this.sway += (h.vx * 9 - this.sway) * .05; const R = bunch(want), top = s.y - 80 - R; B.forEach((b, i) => { const a = i * 2.39996, r = want < 12 ? 0 : 4.7 * Math.sqrt(i + .5), tx = s.x + Math.cos(a) * r + 30 - this.sway * (.6 + r / 80) + Math.sin(this.n * .03 + i) * 1.4, ty = (want < 12 ? s.y - 88 : top) + Math.sin(a) * r * .94 + Math.sin(this.n * .04 + i * 1.7) * 1.2; b.vx = (b.vx + (tx - b.x) * .05) * .78; b.vy = (b.vy + (ty - b.y) * .05) * .78; b.x += b.vx; b.y += b.vy; });
  }
  burst(x, y, n, col, sp = 2, g = .07, life = 32) { for (let i = 0; i < n && this.parts.length < 600; i++) { const a = Math.random() * 6.3, r = Math.random() * sp; this.parts.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r - sp * .3, g, col: col[i % col.length], n: life * (.5 + Math.random() * .5), z: 1 + (Math.random() > .6) }); } }
  say(x, y, str, col = '#ffe27a', big = 1, life = 70, st = null) { this.pops.push({ x, y, str, col, big, life, t: 0, st }); }
  event(e, s) {
    const { type: t } = e, q = this.title;
    if (t === 'swap') {
      const b = s.l.boxes[e.k], up = e.to > e.from, X = s.l.fly ? s.x + 32 : b.x, Y = s.l.fly ? s.y - 52 : b.y - 14; this.shake = up ? Math.min(11, 3 + e.to / 18) : 2; this.flash = up ? .8 : .3; this.bump[e.k] = 1; this.tag = 1; this.squash = 1;
      if (up) this.burst(X, Y, 46, FUN, 4.2); if (!q) this.say(X, Y - 26, (b.kind === STAR ? '' : '×') + e.to, up ? '#ffe27a' : '#ffffff', up ? 3 : 2, 70);
    }
    if (t === 'cast') this.mouth = 60; if (t === 'pop' && this.n % 2) this.burst(e.x, e.y, 1, ['#ffe27a', '#ffffff'], 1.5);
    if (t === 'land') this.burst(s.x, s.y, 5, ['#ffffff'], 1.2, .04, 18); if (t === 'jump') this.squash = -.6;
    if (t === 'card') { this.burst(e.x, e.y, 14, ['#ffffff', '#ffe27a'], 2, .02); this.mouth = 14; } if (t === 'take') this.burst(e.x, e.y, 10, ['#ff9a1f', '#ffe27a'], 2);
    if (t === 'change') { const b = s.l.boxes[e.k], c = letter(e.to); this.bump[e.k] = 1; this.pops = this.pops.filter(p => !p.st); this.say(s.x, s.y - 74, String(e.to), '#ffe27a', 2, 90, [e.to, c]); this.burst(b.x, b.y - 16, 8, FUN, 2); }
    if (t === 'crow') { this.burst(e.x, e.y, 26, FUN, 3); this.shake = 4; this.pops = this.pops.filter(p => !p.st); this.say(s.x + 118, s.y - 34, String(e.to), '#ffffff', 2, 90, [e.to, letter(e.to)]); }
    if (t === 'cold') { this.burst(e.x, e.y - 8, 34, ['#ffffff', '#a8e0f4', '#5aa8ec'], 3.4); this.say(s.x, s.y - 46, L('つめたい!', 'Cold!'), '#ffffff'); } if (t === 'bump') this.shake = Math.max(this.shake, 2); if (t === 'thud') { this.shake = 7; this.burst(s.x, s.y, 40, ['#ffffff', '#ffe4c8'], 3); }
    if (t === 'blocked') { this.shut = 50; this.shake = 4; } if (t === 'clear') { this.flash = .7; for (let i = 0; i < 3; i++) this.burst(s.x + (i - 1) * 40, s.y - 50, 34, FUN, 4, .05, 60); }
  }

  draw(s, o = {}) {
    const { g, w, h } = this, all = o.layer ?? 9, f = s.l.fly; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(this.sky, 0, 0); if (this.dawnT > 0) { g.globalAlpha = this.dawnT; g.drawImage(this.dawn, 0, 0); g.globalAlpha = 1; } if (s.l.theme === 2) this.night(g, s);
    const wrap = (c, k, y, ox = 0) => { const x = -((this.cx * k + ox) % c.width + c.width) % c.width; for (let X = Math.round(x); X < w; X += c.width) g.drawImage(c, X, Math.round(y)); };
    if (all >= 1) { const fy = h * (f ? .74 : .61) - 130 - this.cy * .06; wrap(this.far, .1, fy + (f ? 24 : 10), 40); if (f) wrap(this.sea[0], .22, h * .66 - this.cy * .1, 90); else { const y = Math.min(h * .59 - 84, h * .7) - this.cy * .1; wrap(this.near, .32, y); rect(g, 0, y + 110, w, h, A.THEMES[s.l.theme].mid[0]); } if (this.dawnT) { g.globalAlpha = this.dawnT * .3; rect(g, 0, h * .3, w, h, '#ff9a6a'); g.globalAlpha = 1; } }
    if (all < 2) return;
    const sh = this.shake > .4 ? this.shake : 0; g.save(); g.translate(Math.round((Math.random() - .5) * sh), Math.round((Math.random() - .5) * sh));
    if (!f) this.props(g, s); if (f) wrap(this.sea[1], .8, this.Y(4)); g.drawImage(this.map.c, this.X(this.map.x), this.Y(this.map.y)); if (f) this.flags(g, s); this.water(g, s);
    s.l.cards.forEach(([x, y], k) => { if (s.got.has(k)) return; const Y = this.Y(f ? -y : y) + Math.round(Math.sin(this.n * .07 + k) * 2), X = this.X(x); if (X < -20 || X > w + 20) return; const c = A.light('#fff2b8', 13); g.drawImage(c, X - 13, Y - 13); g.drawImage(A.card(), X - 6, Y - 4); });
    if (all >= 3) { if (f) this.flight(g, s); else { this.boxes(g, s); this.hero(g, s); this.things(g, s); this.fences(g, s); } }
    if (f) { const y = this.Y(0) + 34; wrap(this.sea[1], 1.25, y, 200); rect(g, 0, y + 88, w, h, '#d0709c'); }
    for (const m of this.mail) { const sq = Math.abs(Math.cos(m.t * .16)); g.drawImage(A.card(), this.X(m.x) - 6, this.Y(m.y) - 4 * sq, 13, Math.max(2, 9 * sq)); }
    for (const p of this.parts) rect(g, this.X(p.x), this.Y(p.y), p.z, p.z, p.col); if (all >= 3 && !f) this.name(g, s); this.words(g); g.restore();
    if (this.shut) { g.globalAlpha = Math.min(1, this.shut / 14); const c = text(L('範囲外! 6より大きい番号は使えません', 'Out of range! Only 1 to 6 allowed'), '#ffffff', RED_); g.drawImage(c, w / 2 - c.width / 2 | 0, h * .3 | 0); g.globalAlpha = 1; }
    if (this.flash > .05) { g.globalAlpha = this.flash * .7; rect(g, 0, 0, w, h, '#fffbe8'); g.globalAlpha = 1; } if (o.hud !== false && !this.title) this.tape(g, s); if (s.cast) this.magic(g, s);
  }
  /** 3面の夜空。星の数は、メモリの16番目の数そのもの */
  night(g, s) {
    const { w, h } = this, N = 147, tx = w * .42, ty = h * .3, e = this.fall; if (this.dawnT > .5) return;
    for (let i = N - 1; i >= 0; i--) { const x = A.hash(i, 61) * w, y = A.hash(i, 62) ** 1.25 * h * .56 + 4, d = clamp(e * 2.2 - A.hash(i, 63) * 1.1), k = d * d; if (k >= 1 && i) continue; const X = lerp(x, tx, k) + Math.sin(k * 3.14) * 30 * (A.hash(i, 64) - .5), Y = lerp(y, ty, k), tw = Math.sin(this.n * .05 + i * 2.1) > .4 ? 1 : 0, big = i === 0 && e > .5 || i % 11 === 0; if (big) g.drawImage(A.light('#ffe08a', 16), X - 16 | 0, Y - 16 | 0); const c = A.star(tw, big); g.drawImage(c, X - (c.width >> 1) | 0, Y - (c.height >> 1) | 0); if (k > 0 && k < 1) rect(g, lerp(X, x, .1), lerp(Y, y, .1), 2, 1, '#ffe27a'); }
  }
  props(g, s) {
    const T = A.THEMES[s.l.theme], P = [[[24, 34], [122, 28], [336, 40], [398, 26], [452, 34], [606, 30], [664, 44], [826, 38]], [], [[36, 40], [150, 30], [300, 24, -205], [610, 40, -205], [408, 30, -205]], [[6, 40, -46], [500, 46, -46], [80, 26], [440, 30]], [[40, 40], [290, 34], [330, 46], [10, 30]]][s.i];
    for (const [x, d, y] of P) { const Y = y ?? (s.i === 0 && x > 580 ? -186 : 0), c = this.get(`tree${s.l.theme}${d}`, () => { const [c, q] = A.canvas(d + 6, d + 4); A.tree(q, d / 2 + 3, d, d, T); return c; }); g.drawImage(c, this.X(x) - (d / 2 + 3) | 0, this.Y(Y) - d); }
    const home = s.i === 0 ? [760, -186] : s.i === 2 ? [100, 0] : null; if (home) { const X = this.X(home[0]), Y = this.Y(home[1]); if (s.i === 2) { g.drawImage(A.light('#ffb84a', 60), X - 60, Y - 78); } g.drawImage(A.office(s.i === 2 ? 2 : 0), X - 46, Y - 70); if (s.i === 2 && X > -60) { rect(g, X - 26, Y - 88, 52, 19, INK); rect(g, X - 25, Y - 87, 50, 17, s.state === 'clear' ? '#ffe27a' : '#fff6e2'); s.l.need.forEach((v, i) => { const c = text(letter(v), s.mem[i] === v ? '#d8281f' : '#b8b0a4'); g.drawImage(c, X - 26 + i * 17, Y - 88); }); } }
    if (s.i === 2) { const X = this.X(560), Y = this.Y(-205); g.drawImage(A.light('#ffe08a', 34), X - 34, Y - 90); rect(g, X - 2, Y - 60, 5, 60, INK); rect(g, X - 1, Y - 60, 3, 60, '#8aa6dc'); g.save(); g.translate(X, Y - 62); g.rotate(-.7); rect(g, -20, -6, 40, 12, INK); rect(g, -19, -5, 38, 10, '#ffd04a'); rect(g, 12, -5, 4, 10, '#d8281f'); rect(g, -19, -5, 38, 2, '#fff2b8'); g.restore(); }
  }
  water(g, s) { for (const [a, b, d] of s.l.pits ?? []) { const y = this.Y(d - 8), x = this.X(a); for (let i = 0; i < 24; i++) { g.globalAlpha = i < 2 ? .95 : .72; rect(g, x, y + i, b - a, 1, i < 1 ? '#ffffff' : i < 5 ? '#6cc8f0' : '#2a78cc'); } g.globalAlpha = 1; for (let i = 0; i < 6; i++) rect(g, x + (i * 17 + this.n * .2) % (b - a - 8), y + 4 + i * 2, 7, 1, '#c8f0ff'); } }
  boxes(g, s) { const near = s.state === 'run' && !this.title ? reach(s) : -1; s.l.boxes.forEach((b, k) => { const n = count(s, k), X = this.X(b.x), Y = this.Y(b.y), p = Math.round(this.bump[k] * 5); if (X < -50 || X > this.w + 50) return; const c = A.crate(n, near === k); g.drawImage(c, X - 20 - p, Y - 28 - p, 40 + p * 2, 28 + p); if (n === 1 && !s.cast && b.kind !== STAR) g.drawImage(A.thing(b.kind, 2, 0), X - (b.kind === 1 ? 6 : 10), Y - 39 - (b.kind === 1 ? 0 : 6) + Math.round(Math.sin(this.n * .08))); if (b.kind === STAR) g.drawImage(A.star(0, true), X - 5, Y - 42); if (near === k && !s.cast) { const y = Y - 58 + Math.round(Math.sin(this.n * .15) * 2); for (let i = 0; i < 5; i++) rect(g, X - 4 + i, y + i, 9 - i * 2, 1, '#ffe27a'); } }); }
  things(g, s) { const w = this.w + 12, h = this.h + 12; for (const b of s.items) { const X = this.X(b.x), Y = this.Y(b.y); if (X < -12 || X > w || Y < -12 || Y > h) continue; if (b.box < 0) g.drawImage(A.light('#ffd060', 14), X - 14, Y - 14); const c = A.thing(b.kind, b.v ?? 0, b.a ?? 0); g.drawImage(c, X - (c.width >> 1), Y - (c.height >> 1)); } }
  fences(g, s) { for (const q of s.l.solids) if (q.only) { const y0 = Math.max(this.Y(q.y), -12 + (this.Y(q.y) % 12)), H = Math.min(240, this.Y(q.y + q.h) - y0); if (H > 0) g.drawImage(A.lattice(Math.ceil(H / 12) * 12), 0, 0, 6, H, this.X(q.x), y0, 6, H); } }
  hero(g, s) {
    const m = Math.abs(s.vx) > .4 && s.ground, f = !s.ground ? 3 : m ? 1 + (s.walk / 7 & 1) : 0, c = A.post(f, this.n % 150 < 6, s.face, this.mouth > 0), q = this.squash, W = Math.round(16 * (1 + q * .3)), H = Math.round(24 * (1 - q * .24)), X = this.X(s.x), Y = this.Y(s.y); g.drawImage(c, X - (W >> 1), Y - H + 1, W, H);
    // マフラー
    for (let i = 0; i < 9; i++) { const a = i / 9, x = X - s.face * (5 + i * 1.4), y = Y - 9 + a * 5 * (1 - Math.min(1, Math.abs(s.vx) / 2)) + Math.sin(this.n * .25 - i * .7) * a * 2.4 - s.vy * a * 1.2; rect(g, x, y, 2, 3 - (i > 6), i > 6 ? '#8cf0d0' : '#23b8a4'); }
    for (let i = 0; i < Math.min(5, s.carry); i++) g.drawImage(A.thing(1, i, 0), X - 6, Y - 36 - i * 9);
  }
  flags(g, s) { const x = this.X(s.l.goal - 90), y = this.Y(-62); for (let i = 0; i < 2; i++) { const X = x + i * 150; rect(g, X, y - 46, 3, 46, INK); rect(g, X + 1, y - 46, 1, 46, '#ffffff'); for (let k = 0; k < 20; k++) rect(g, X + 3 + k, y - 45 + Math.sin(this.n * .12 - k * .4) * 2 * k / 20, 1, 13, k % 8 < 4 ? '#ec3b2f' : '#fff6e2'); } }
  flight(g, s) {
    const X = this.X(s.x), Y = this.Y(s.y), rock = Math.round(Math.sin(this.n * .04) * 1.4), n = count(s, 0), cx = X + 31, cy = Y - 64 + rock;
    g.fillStyle = '#fff2d8'; for (const [i, b] of this.balls.entries()) if (i % Math.ceil(this.balls.length / 44) === 0) { const bx = this.X(b.x), by = this.Y(b.y) + 7, d = Math.max(Math.abs(bx - cx), Math.abs(by - cy)); for (let k = 0; k < d; k += 1) g.fillRect(lerp(cx, bx, k / d) | 0, lerp(cy, by, k / d) | 0, 1, 1); }
    for (let i = this.balls.length - 1; i >= 0; i--) { const b = this.balls[i]; g.drawImage(A.balloon(i), this.X(b.x) - 6, this.Y(b.y) - 6); }
    rect(g, X + 23, Y - 66 + rock, 17, 20, INK); rect(g, X + 24, Y - 65 + rock, 15, 18, '#c87c44'); rect(g, X + 22, Y - 67 + rock, 19, 4, '#ffffff'); g.drawImage(A.office(1), X - 46, Y - 70 + rock); const p = Math.round(this.bump[0] * 5); g.drawImage(A.crate(n, !s.cast && s.state === 'run' && n < 2), X + 12 - p, Y - 61 + rock - p, 40 + p * 2, 28 + p);
    g.drawImage(A.post(0, this.n % 150 < 6, s.face, this.mouth > 0), X - 30, Y - 72 + rock + Math.round(this.squash * 3)); for (let i = 0; i < 12; i++) rect(g, X - 27 - i * 1.6, Y - 57 + rock + Math.sin(this.n * .3 - i * .6) * i * .3, 2, 3, i > 8 ? '#8cf0d0' : '#23b8a4');
    for (const c of s.crows) if (c.on && this.X(c.x) > -20) g.drawImage(A.crow(this.n / 7 & 1, !!c.dead), this.X(c.x) - 7, this.Y(-c.alt) - 4);
  }
  headX(s) { return this.X(s.x) + (s.l.fly ? -22 : 0); }
  headY(s) { return this.Y(s.y) - (s.l.fly ? 104 : 58) - Math.min(5, s.carry) * 9; }
  /** 頭の上の名前 */
  name(g, s) {
    const n = width(s), W = n * 23, x0 = Math.round(clamp(this.headX(s) - W / 2, 2, this.w - W - 4)), y0 = Math.round(clamp(this.headY(s) + Math.sin(this.n * .05) * 1.5, 26, this.h - 66)); this.nameAt = [x0, y0];
    for (let i = 0; i < n; i++) { const v = s.mem[i]; if (s.cast && s.cast.slot === i + 1) { g.globalAlpha = .35; } g.drawImage(A.stamp(v, letter(v), i === s.sel && !this.title ? 'sel' : 'on'), x0 + i * 23, y0 - (i === s.sel && !this.title ? 4 : 0) - Math.round(i === s.sel ? this.tag * 7 : 0)); g.globalAlpha = 1; }
  }
  words(g) { for (const p of this.pops) { const c = text(p.str, p.col, INK), k = p.big * (p.t < 8 ? back(p.t / 8) : 1), a = p.life - p.t; if (a < 8 && a & 1) continue; const X = this.X(p.x), Y = this.Y(p.y) - ease(Math.min(1, p.t / 40)) * 16; if (p.st) { const st = A.stamp(p.st[0], p.st[1], 'sel'), W = Math.round(24 * k * .8), H = Math.round(26 * k * .8); g.drawImage(c, X - c.width * k - 2 | 0, Y - 9 * k | 0, c.width * k, c.height * k); g.drawImage(st, X + 3, Y - H / 2 | 0, W, H); } else g.drawImage(c, X - c.width * k / 2 | 0, Y - 9 * k | 0, c.width * k, c.height * k); } }

  /** 下の帯。名前の枠と箱の個数が、同じ1本のメモリに並んでいる */
  tape(g, s) {
    const nb = s.l.boxes.length, cw = 21, bw = 44, W = SLOTS * cw + 17 + nb * bw + 3, x0 = Math.round(this.w / 2 - W / 2), y0 = this.h - 33 - Math.round(this.lift); rect(g, x0 - 2, y0 - 2, W + 4, 37, INK); rect(g, x0, y0, W, 33, '#22367a'); this.cells = [];
    const cell = (x, w, addr, hot) => {
      const v = s.mem[addr - 1], c = letter(v), slot = addr <= SLOTS; A.tiny(g, addr, x + (w - 1 - String(addr).length * 4) / 2, y0 + 2, hot ? '#ffe27a' : '#a8b8ec'); rect(g, x, y0 + 8, w - 2, 24, hot ? '#ffe27a' : slot ? (v ? '#ffffff' : '#3a52a0') : '#ffdcb0'); this.cells[addr] = [x + (w - 2) / 2, y0 + 20]; if (slot && !v) return;
      if (slot) { if (c) { const q = text(c, INK); g.drawImage(q, x + (w - 2 - q.width) / 2 | 0, y0 + 8); } else g.drawImage(A.stamp(v, null), 5, 5, 14, 14, x + 3, y0 + 11, 13, 13); A.tiny(g, v, x + (w - 1 - String(v).length * 4) / 2, y0 + 26, '#d8281f'); }
      else { const q = text(String(v), '#d8281f'), e = c && text(c, INK), W = q.width - 2 + (e ? e.width - 3 : 0); g.drawImage(q, x + (w - 2 - W) / 2 | 0, y0 + 11); if (e) g.drawImage(e, x + (w - 2 - W) / 2 + q.width - 3 | 0, y0 + 11); }
    };
    const near = s.state === 'run' ? reach(s) : -1; for (let i = 0; i < SLOTS; i++) cell(x0 + 2 + i * cw, cw, i + 1, i === s.sel && i < width(s)); const mx = x0 + 2 + SLOTS * cw; for (let i = 0; i < 3; i++) rect(g, mx + 3 + i * 4, y0 + 20, 2, 2, '#8a9cdc'); for (let k = 0; k < nb; k++) cell(mx + 17 + k * bw, bw, countAt(k), near === k);
    rect(g, mx - 1, y0 - 2, 1, 37, '#ff6a5a');
  }
  /** 入れ替えの演出。文字が8つの明かりになり、同じ明かりが数字として読まれる */
  magic(g, s) {
    const c = s.cast, { w, h } = this, p = c.t / c.T, slow = c.T > 50, K = 3, mx = w / 2, my = h * .36, b = s.l.boxes[c.k], f = s.l.fly, bx = f ? this.X(s.x) + 32 : this.X(b.x), by = f ? this.Y(s.y) - 47 : this.Y(b.y) - 14, [nx, ny] = this.nameAt ?? [mx, my], [sx, sy] = f ? this.cells?.[c.slot] ?? [mx, h] : [nx + (c.slot - 1) * 23 + 11, ny + 8];
    if (this.title) return this.flyover(g, c, p, sx, sy, bx, by);
    g.globalAlpha = Math.min(1, p * 6, (1 - p) * 7 + .1) * .78; rect(g, 0, 0, w, h, '#0a1238'); g.globalAlpha = 1;
    const a = slow ? .2 : .26, z = slow ? .76 : .68, inn = back(clamp(p / a)), out = ease(clamp((p - z) / (1 - z))) ** 1.6, k = K * (p < a ? .3 + inn * .7 : 1) * (1 - out * .55), x = lerp(lerp(sx, mx, Math.min(1, inn)), bx, out), y = lerp(lerp(sy, my, Math.min(1, inn)), by, out) - Math.sin(out * 3.14) * 26;
    for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283 + c.t * .03, r0 = 34 + (c.t * 2 + i * 13) % 60; if (p > a && p < z) rect(g, mx + Math.cos(t) * r0 * 1.7, my + Math.sin(t) * r0, 3, 1, '#ffe27a'); }
    const flip = clamp((p - (slow ? .48 : .4)) / .1), wide = Math.abs(Math.cos(flip * Math.PI)), num = flip > .5; let card; if (!num) card = A.stamp(c.a, letter(c.a), 'sel'); else card = this.get('num' + c.a, () => { const [m, q] = A.canvas(36, 26); q.drawImage(A.crate(c.a, true), 2, 3, 36, 23, 0, 1, 36, 24); return m; });
    const W = card.width * k * (num && !out ? .95 : 1) * Math.max(.08, wide), H = card.height * k; g.drawImage(card, x - W / 2 | 0, y - H / 2 | 0, W | 0, H | 0);
    if (p > a * .8 && p < z) { const B = bits(c.a), on = clamp((p - a * .8) / (slow ? .2 : .1)) * 8; [...B].forEach((q, i) => { const X = mx - 8 * 15 / 2 + i * 15 | 0, Y = my + 46 | 0; if (i > on) return; if (q === '1') g.drawImage(A.light('#ffb02e', 13), X - 7, Y - 7); rect(g, X, Y, 13, 13, INK); rect(g, X + 1, Y + 1, 11, 11, q === '1' ? '#ffd04a' : '#33488c'); if (q === '1') rect(g, X + 2, Y + 2, 5, 3, '#fffbe0'); A.tiny(g, q, X + 5, Y + 16, '#ffffff'); }); if (slow) { const t = text(num ? L('個数として読む', 'read as a count') : L('文字として読む', 'read as a letter'), '#ffffff', INK); g.drawImage(t, mx - t.width / 2 | 0, my + 70 | 0); } }
    if (p > z) { const q = ease(clamp((p - z) / (1 - z))), e = text(String(c.b), '#ffffff', INK); g.drawImage(e, lerp(bx, sx, q) - e.width / 2 | 0, lerp(by, sy, q) - 9 + Math.sin(q * 3.14) * 18 | 0); }
  }
  flyover(g, c, p, sx, sy, bx, by) { const q = ease(p), st = A.stamp(c.a, letter(c.a), 'sel'); g.drawImage(st, lerp(sx, bx, q) - 12 | 0, lerp(sy, by, q) - 13 - Math.sin(q * 3.14) * 24 | 0); }
}
const RED_ = '#b41f38', hashA = n => A.hash(n, 77);

