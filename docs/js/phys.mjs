// 物の山。位置を直接直していく方式（PBD）で、丸い物どうしの重なりをほどく
export const G = .22, VMAX = 5.5, CELL = 17;
const clampV = v => v > VMAX ? VMAX : v < -VMAX ? -VMAX : v;
/** 丸と四角。中に入りこんだら、いちばん近い面へ押し出す */
export function outOf(b, r, q) {
  const cx = b.x < q.x ? q.x : b.x > q.x + q.w ? q.x + q.w : b.x, cy = b.y < q.y ? q.y : b.y > q.y + q.h ? q.y + q.h : b.y; let dx = b.x - cx, dy = b.y - cy; const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return 0;
  if (d2 > 0) { const d = Math.sqrt(d2), k = (r - d) / d; b.x += dx * k; b.y += dy * k; return Math.abs(dy) > Math.abs(dx) ? 2 : 1; }
  const l = b.x - q.x, R = q.x + q.w - b.x, t = b.y - q.y, B = q.y + q.h - b.y, m = Math.min(l, R, t, B);
  if (m === t) { b.y = q.y - r; return 2; } if (m === l) b.x = q.x - r; else if (m === R) b.x = q.x + q.w + r; else { b.y = q.y + q.h + r; return 2; } return 1;
}
/** すべての物を1コマ進める。each は、重なりをほどく途中で毎回呼ばれる（主人公との押し合い） */
export function advance(list, solids, each, iters = 6) {
  const live = list.filter(b => !b.back);
  for (const b of live) {
    const k = b.soft ?? .99, vx = clampV((b.x - b.px) * k), vy = clampV((b.y - b.py) * k); b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + (b.g ?? G); b.touch = 0; b.floor = 0;
  }
  const grid = new Map();
  const fill = () => { grid.clear(); for (const b of live) { const k = Math.floor(b.x / CELL) * 4096 + Math.floor(b.y / CELL); const c = grid.get(k); c ? c.push(b) : grid.set(k, [b]); } };
  const near = (a, B) => { for (const b of B) { const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || .01, m = a.r * a.r / (a.r * a.r + b.r * b.r), k = (r - d) / d * .92, ux = d2 ? dx : .01, uy = dy; a.x -= ux * k * (1 - m); a.y -= uy * k * (1 - m); b.x += ux * k * m; b.y += uy * k * m; a.touch++; b.touch++; } };
  for (let n = 0; n < iters; n++) {
    if (n % 3 === 0) fill();
    for (const [k, c] of grid) {
      for (let i = 0; i < c.length; i++) near(c[i], c.slice(i + 1));
      for (const o of [1, 4095, 4096, 4097]) { const e = grid.get(k + o); if (e) for (const a of c) near(a, e); }
    }
    each?.(live, n);
    for (const b of live) for (const q of solids) if (b.x + b.r > q.x && b.x - b.r < q.x + q.w && b.y + b.r > q.y && b.y - b.r < q.y + q.h) { const s = outOf(b, b.r, q); if (s === 2) b.floor = 1; if (s) b.touch++; }
  }
  // 触れあっている物は速さを失う。はね返りやすい物（まり）は bounce を持つ
  for (const b of live) { if (!b.touch) continue; const vx = b.x - b.px, vy = b.y - b.py, k = b.bounce ?? (b.touch > 8 ? .72 : .86); let f = Math.hypot(vx, vy) * k; f = f < .05 && !b.g ? 0 : k; b.px = b.x - vx * f * (b.floor ? .93 : 1); b.py = b.y - vy * f; }
  for (const b of live) b.a = (b.a ?? 0) + (b.x - b.px) / b.r;
}
