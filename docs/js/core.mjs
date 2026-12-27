// ゲームの規則。画面も音も知らない。step() を1秒に60回呼ぶ
import * as M from './mem.mjs'; import { advance, outOf } from './phys.mjs'; import { LEVELS, R, BALLOON, STAR, MARI, DARUMA } from './levels.mjs';
export const CAST = 72, QUICK = 34, REACH = 26, PR = 7, CARRY = 9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function create(i, name) {
  const l = LEVELS[i], s = { i, l, t: 0, state: 'run', ev: [], mem: M.create(l.boxes.map(b => b.kind), name ?? l.name, l.counts), sel: 0, x: l.start[0], y: l.start[1], vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, items: [], queue: l.boxes.map(() => 0), touch: -1, swaps: 0, cast: null, got: new Set(), carry: 0, check: false, seed: 7, walk: 0, pops: 0, safe: [...l.start] };
  s.shown = l.boxes.map((_, k) => count(s, k)); (l.loose ?? []).forEach(([x, y]) => s.items.push({ x, y: y - 5, px: x, py: y - 5, r: 5, box: -1, kind: 1 }));
  if (l.fly) { s.h = { x: l.start[0], alt: l.start[1], vx: 0, vy: 0, lift: 0 }; s.crows = l.crows.map(([x, alt]) => ({ x, alt, on: false, dead: 0 })); s.y = -s.h.alt; s.x = s.h.x; }
  l.boxes.forEach((_, k) => { if (count(s, k) > 1 && l.boxes[k].kind !== STAR) emit(s, k); }); return s;
}
export const count = (s, k) => s.mem[M.countAt(k) - 1];
export const nameOf = (s, n = 3) => [...s.mem.slice(0, n)];
const rand = s => (s.seed = Math.imul(s.seed, 48271) % 2147483647 >>> 0) / 2147483647;
export const ridge = (l, x) => { const h = l.hills; for (let i = 1; i < h.length; i++) if (x < h[i][0]) { const [a, p] = h[i - 1], [b, q] = h[i], t = clamp((x - a) / (b - a), 0, 1); return p + (q - p) * t; } return h.at(-1)[1]; };
/** 手が届く箱。箱そのものか、箱から出た物に触れていればよい */
export function reach(s) { if (s.l.fly) return 0; let best = -1, d = REACH; s.l.boxes.forEach((b, k) => { const e = Math.abs(b.x - s.x); if (e < d && Math.abs(b.y - s.y) < 26) { d = e; best = k; } }); return best >= 0 ? best : s.touch; }

// 世界にある物の数は、いつもメモリの数に合わせる。1個のときは箱の上にのっている
function emit(s, k) {
  const b = s.l.boxes[k], n = count(s, k); s.shown[k] = n; if (b.kind === STAR || b.kind === BALLOON) return;
  const want = n > 1 ? n : 0, mine = s.items.filter(q => q.box === k && !q.back), have = mine.length + s.queue[k];
  if (want > have) s.queue[k] += want - have;
  else { let cut = have - want; const q = Math.min(cut, s.queue[k]); s.queue[k] -= q; cut -= q; mine.sort((p, q) => p.y - q.y).slice(0, cut).forEach((p, i) => { p.back = 1 + Math.min(24, i / 6 | 0); }); }
}
function pour(s) {
  s.l.boxes.forEach((b, k) => { for (let n = 0; n < 3 && s.queue[k] > 0; n++) {
    s.queue[k]--; const r = R[b.kind], x = b.well ? b.well[0] + 6 + rand(s) * (b.well[1] - b.well[0] - 12) : b.x + (b.mouth ?? 0) + (rand(s) - .5) * 6, y = b.y - (b.well ? r + rand(s) * 10 : 14), vx = b.aim[0] * (.35 + rand(s) * .95) + (rand(s) - .5) * (b.well ? .4 : 1.6), vy = b.aim[1] * (.75 + rand(s) * .4);
    s.items.push({ x, y, px: x - vx, py: y - vy, r: r - (s.items.length % 3) * .25, box: k, kind: b.kind, v: s.items.length, bounce: b.kind === MARI ? .97 : undefined }); s.ev.push({ type: 'pop', x, y });
  } });
  for (const p of s.items) if (p.back) { const b = s.l.boxes[p.box], t = p.back++; if (t < 24) continue; const k = .1 + (t - 24) * .025; p.px = p.x; p.py = p.y; p.x += (b.x - p.x) * k; p.y += (b.y - 12 - p.y) * k; if (Math.hypot(b.x - p.x, b.y - 12 - p.y) < 6 || t > 70) p.gone = true; }
  if (s.items.some(p => p.gone)) s.items = s.items.filter(p => !p.gone);
}

function act(s) {
  const k = reach(s); if (k < 0) { s.ev.push({ type: 'no' }); return; }
  const slot = s.sel + 1, addr = M.countAt(k);
  if (s.check) { s.ev.push({ type: 'blocked', k }); return; }
  s.cast = { t: 0, T: s.swaps < 1 && !s.l.title ? CAST : QUICK, k, slot, addr, a: s.mem[slot - 1], b: s.mem[addr - 1] }; s.ev.push({ type: 'cast', k });
}
function casting(s) {
  const c = s.cast; if (++c.t < c.T) return; s.cast = null; s.swaps++;
  M.swapLetters(s.mem, c.slot, c.addr);                                   // ここだけが裏技。特別な計算はしていない
  emit(s, c.k); s.ev.push({ type: 'swap', k: c.k, from: c.b, to: c.a, slot: c.slot });
}
/** 選べる枠。空の枠はとばす */
export const width = s => { let n = 3; for (let i = 3; i < M.SLOTS; i++) if (s.mem[i]) n = i + 1; return n; };
function pick(s) { s.sel = (s.sel + 1) % width(s); s.ev.push({ type: 'pick' }); }
function change(s, d) {
  const k = reach(s); if (k < 0 || !s.l.carry || s.l.boxes[k].kind === STAR) return s.ev.push({ type: 'no' }); const at = M.countAt(k) - 1;
  if (!s.l.free && (d > 0 ? !s.carry : !s.mem[at] || s.carry >= CARRY)) return s.ev.push({ type: 'no' });
  s.mem[at] += d; if (!s.l.free) s.carry -= d; emit(s, k); s.ev.push({ type: 'change', d, k, to: s.mem[at] });     // 0 から1を引くと 255 になる
}

const hit = (q, x, y) => x + 6 > q.x && x - 6 < q.x + q.w && y > q.y && y - 20 < q.y + q.h;
function move(s, dx, dy) {
  const S = s.l.solids; if (dx) { s.x += dx; for (const q of S) if (!q.only && hit(q, s.x, s.y)) { s.x = dx > 0 ? q.x - 6 : q.x + q.w + 6; s.vx = 0; } }
  if (dy) { s.y += dy; for (const q of S) if (!q.only && hit(q, s.x, s.y)) { if (dy > 0) { s.y = q.y; s.floor = true; if (s.vy > 0) s.vy = 0; } else { s.y = q.y + q.h + 20; s.vy = Math.max(0, s.vy); } } }
}
/** 主人公と物の押し合い。足もとの物には乗り、頭より上の物は左右へよける */
function push(s, live, n) {
  if (n > 4) return; let under = 0, over = 0, all = 0, touch = -1;
  for (const b of live) {
    if (Math.abs(b.x - s.x) > 20 || b.y < s.y - 34 || b.y > s.y + 14) continue; const cy = clamp(b.y, s.y - 14, s.y - PR), dx = b.x - s.x, dy = b.y - cy, d = Math.hypot(dx, dy) || .01, pen = PR + b.r - d; if (pen <= -4) continue; if (b.box >= 0) touch = b.box; if (pen > -.6) all++; if (pen <= 0) continue; const nx = dx / d, ny = dy / d;
    if (dy > 0) { if (ny > .3) under++; move(s, -nx * pen * .12, -pen * ny * .55); b.x += nx * pen * .4; b.y += ny * pen * .25; }
    else { if (b.y < s.y - 15) over++; b.x += (Math.sign(dx) || 1) * pen * .85; b.y += ny * pen * .4; move(s, -nx * pen * .1, 0); }
  }
  if (touch >= 0) s.touch = touch; if (under) s.on = 6; if (over && all > 2) s.buried = 8;
}
function run(s, inp) {
  s.touch = -1; s.floor = false; const slow = s.buried > 0 ? .62 : 1, vx = (inp.x || 0) * 1.75 * slow; s.vx += (vx - s.vx) * (s.ground ? .3 : .16); if (inp.x) s.face = inp.x; s.walk += Math.abs(s.vx);
  s.vy = Math.min(5, s.vy + .235); if (s.buried > 0) { s.buried--; s.vy = Math.max(-1.5, s.vy - .6); }
  if (inp.jump) s.buffer = 8; if (s.buffer > 0 && (s.coyote > 0)) { s.vy = -4.15; s.buffer = s.coyote = s.on = 0; s.air = 1; s.ev.push({ type: 'jump' }); } s.buffer--; if (s.vy < -1.6 && !inp.hold && s.air) s.vy *= .84;
  move(s, s.vx, 0); move(s, 0, s.vy); s.on = Math.max(0, (s.on ?? 0) - 1);
  advance(s.items, s.l.solids, (live, n) => push(s, live, n), s.items.length > 420 ? 4 : 6);
  if (s.on > 4 && s.vy > 0) s.vy = 0; const was = s.ground; s.ground = s.floor || s.on > 0 || s.buried > 0; if (s.ground) { s.coyote = 7; if (s.vy >= 0) s.air = 0; if (!was && s.t > 5) s.ev.push({ type: 'land' }); } else s.coyote--;
  s.x = clamp(s.x, s.l.bounds[0] + 8, s.l.bounds[1] - 8);
  if (s.floor && !(s.l.pits ?? []).some(([a, b, d]) => s.x > a - 12 && s.x < b + 12 && s.y > d)) { if (!(s.l.pits ?? []).some(([a, b]) => s.x > a - 22 && s.x < b + 22)) s.safe = [s.x, s.y]; } else if (s.floor && !s.on && !s.buried) { s.ev.push({ type: 'cold', x: s.x, y: s.y }); [s.x, s.y] = s.safe; s.vx = s.vy = 0; }
  if (s.l.carry && !s.l.free) for (const b of s.items) if (b.box < 0 && Math.hypot(b.x - s.x, b.y - s.y + 10) < 16) { b.gone = true; s.carry++; s.ev.push({ type: 'take', x: b.x, y: b.y, n: s.carry }); }
  pour(s);
}

/** 風船の数で決まる高さ。0は地面 */
export const base = n => n < 12 ? -30 : 12 + n * 1.1;
export const bunch = n => 4.7 * Math.sqrt(n);
function fly(s, inp) {
  const h = s.h, l = s.l, n = count(s, 0), g = ridge(l, h.x); h.lift += ((inp.hold ? 38 : 0) - h.lift) * .05;
  const goal = base(n) + (n > 11 ? h.lift : 0); h.vy += clamp((goal - h.alt) * .0035, -.09, .07); h.vy *= .95; h.alt += h.vy;
  const up = h.alt > g + 3 && n > 11; h.vx += ((up ? .85 + (inp.x || 0) * .75 : 0) - h.vx) * .04; h.x += h.vx; if (inp.x) s.face = inp.x;
  const ahead = ridge(l, h.x + 26); if (ahead > h.alt + 1 && h.x < l.goal - 60) { h.x -= Math.abs(h.vx) + .4; if (h.vx > .3) s.ev.push({ type: 'bump', x: h.x + 26, alt: h.alt }); h.vx = -.5; }
  const floor = Math.max(ridge(l, h.x), 0); h.down = h.alt <= floor + .5; if (h.alt < floor) { if (h.vy < -1) s.ev.push({ type: 'thud' }); h.alt = floor; h.vy = Math.max(0, h.vy); }
  h.x = clamp(h.x, 60, l.bounds[1] - 40); s.x = h.x; s.y = -h.alt;
  const R0 = bunch(n), cy = h.alt + 80 + R0;
  for (const c of s.crows) {
    if (c.dead) { c.dead++; c.alt -= c.dead * .06; c.x += .6; continue; } if (!c.on && c.x - h.x < 260) c.on = true; if (!c.on) continue;
    c.x -= .75; c.alt += Math.sin(s.t * .06 + c.x * .02) * .5 + clamp((cy - c.alt) * .012, -.42, .42); if (n > 1 && Math.hypot(c.x - h.x, c.alt - cy) < R0 + 4) { s.mem[M.countAt(0) - 1]--; s.pops++; c.dead = 1; s.shown[0] = count(s, 0); s.ev.push({ type: 'crow', x: c.x, y: -c.alt, to: count(s, 0) }); }
  }
  if (h.down && h.x > l.goal - 90 && n < 12 && s.t > 60) clear(s);
}
function clear(s) { s.state = 'clear'; s.clearAt = s.t; s.ev.push({ type: 'clear' }); }

export function step(s, inp = {}) {
  s.ev.length = 0; s.t++;
  if (s.cast) { casting(s); return s; }
  const run_ = s.state === 'run', i = run_ ? inp : {};
  if (i.pick) pick(s); if (i.press) act(s); else if (i.put) change(s, 1); else if (i.get) change(s, -1);
  if (s.l.fly) { if (run_) fly(s, i); } else run(s, i);
  s.l.cards.forEach(([x, y], k) => { if (!s.got.has(k) && (s.l.fly ? Math.abs(x - s.x) < 34 && y > s.h.alt - 6 && y < s.h.alt + 84 : Math.hypot(x - s.x, y - s.y + 12) < 17)) { s.got.add(k); s.ev.push({ type: 'card', x, y: s.l.fly ? -y : y, n: s.got.size }); } });
  if (run_) { if (s.i === 0 && s.x > s.l.goal - 14 && s.y < -180) clear(s); if (s.l.need && s.l.need.every((v, k) => s.mem[k] === v)) clear(s); }
  return s;
}
export { DARUMA };
