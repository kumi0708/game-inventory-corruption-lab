// 自動操縦。人と同じ入力だけを作る。テスト、タイトル画面、撮影で使う
import { count, reach } from './core.mjs';
const sel = s => s.mem[s.sel];
/** 値が ok を満たす文字を選んでから入れ替える */
const cast = (s, ok) => ok(sel(s)) ? { press: true } : { pick: s.t % 6 === 0 };
const go = (s, x, near = 4) => { const d = x - s.x; return { x: Math.abs(d) < near ? 0 : Math.sign(d) }; };
const hop = s => ({ jump: s.t % 9 === 0, hold: true });
export function bot(s) {
  if (s.cast || s.state !== 'run') return {}; const m = s.bot ??= { wait: 0, step: 0 }; if (m.wait > 0) { m.wait--; return m.hold?.(s) ?? {}; } m.hold = null;
  const rest = (n, hold) => { m.wait = n; m.hold = hold; return {}; }, next = (n = 0, hold) => { m.step++; return rest(n, hold); };
  if (s.l.title) { const q = m.step++ % 5; if (q === 4) return { pick: true }; if (q % 2) { m.wait = q === 1 ? 270 : 40; return {}; } return { press: true }; }
  if (s.i === 0) {
    if (m.step === 0) { if (s.x < 160) return go(s, 164); m.step++; return cast(s, () => true); }
    if (m.step === 1) return next(170);
    if (m.step === 2) { if (s.x > 540) return next(); return { x: 1, ...(s.x > 200 && s.x < 312 ? hop(s) : {}) }; }
    if (m.step === 3) { if (count(s, 1) < 100) return cast(s, v => v > 100); return next(20); }
    if (s.y > -186 && s.x < 578) return { ...hop(s), x: s.y < -168 ? 1 : Math.sign(548 - s.x) * (Math.abs(548 - s.x) > 8) }; return { x: 1, ...(s.x < 600 ? hop(s) : {}) };
  }
  if (s.i === 1) {
    const x = s.h.x, n = count(s, 0); if (n < 12 && x < 1700) return s.t > 60 ? cast(s, v => v > 60 && v < 100) : {};
    if (x > 900 && x < 1900 && n < 100) return cast(s, v => v > 100); if (x > s.l.goal - 40 && n > 12) return cast(s, v => v < 12);
    const c = s.l.cards.find(([cx], k) => cx > x - 10 && cx < x + 120); return { x: x < 150 ? 1 : 0, hold: c && c[1] > s.h.alt + 60 };
  }
  if (s.i === 2) {
    const k = m.step, mouth = 228, up = (top, x) => s.y > top && s.x < 268 ? { ...hop(s), x: s.y < top + 16 ? 1 : Math.sign(mouth - s.x) * (Math.abs(mouth - s.x) > 8) } : { x: 1, ...(s.x < 280 ? hop(s) : {}) };
    if (k === 0) { if (s.x < 224) return go(s, 228); m.step++; return cast(s, () => true); }
    if (k === 1) return next(60, hop);
    if (k === 2) { if (s.carry >= 3) return next(); return up(-91); }
    if (k === 3) { if (reach(s) !== 0 || s.x > 262) return s.x > 262 ? { x: -1, ...(s.x < 285 ? hop(s) : {}) } : go(s, mouth); if (s.carry) return s.t % 24 === 0 ? { put: true } : {}; m.step++; return rest(30); }
    if (k === 4) { if (s.mem[0] !== 67) return reach(s) === 0 ? cast(s, v => v < 12 && s.sel === 0) : go(s, mouth); return next(80); }
    if (k === 5) { if (count(s, 0) < 100) return reach(s) === 0 ? cast(s, v => v > 100) : go(s, mouth); return next(60, hop); }
    if (k === 6) { if (s.x > 548) return next(); return up(-204); }
    if (k === 7) { if (s.mem[2] !== 147) return s.sel === 2 ? { press: true } : { pick: s.t % 6 === 0 }; return next(150); }
    if (k === 8) { if (s.mem[1] === 140) return {}; if (s.x > 250 || reach(s) !== 0) return go(s, mouth); return s.sel === 1 ? { press: true } : { pick: s.t % 6 === 0 }; }
  }
  return {};
}
