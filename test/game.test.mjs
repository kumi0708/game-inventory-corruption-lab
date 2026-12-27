import test from 'node:test'; import assert from 'node:assert/strict'; import { create, step, count } from '../docs/js/core.mjs'; import { bot } from '../docs/js/bot.mjs'; import { FREE, STAR } from '../docs/js/levels.mjs'; import { NAME, total } from '../docs/js/mem.mjs';
const play = (i, f) => { const s = create(i); while (s.state === 'run' && s.t < 6000) { step(s, bot(s)); f?.(s); } return s; };
for (const i of [0, 1, 2]) test(`自動操縦で${i + 1}面をクリアできる`, () => assert.equal(play(i).state, 'clear'));
test('1面ではバイトの合計が一度も変わらない', () => { let t = null; play(0, s => { t ??= total(s.mem); assert.equal(total(s.mem), t); }); });
test('2面で風船が割れるたび、個数も合計も1ずつ減る', () => { const s0 = total(create(1).mem), s = play(1); assert.ok(s.pops > 0); assert.equal(total(s.mem), s0 - s.pops); });
test('3面の終わりには、名前がポストに戻っている', () => { const s = play(2); assert.deepEqual([...s.mem.slice(0, 3)], NAME); assert.equal(count(s, 1), 1); });
test('世界にある物の数は、メモリの個数と同じになる', () => play(2, s => s.l.boxes.forEach((b, k) => { if (b.kind === STAR) return; const n = s.items.filter(q => q.box === k && !q.back).length + s.queue[k], c = count(s, k); assert.equal(n, c > 1 ? c : 0); })));
test('自由: 0個から1を引くと255個になる', () => { const s = create(FREE); s.x = 130; step(s, { get: true }); assert.equal(count(s, 0), 0); step(s, { get: true }); assert.equal(count(s, 0), 255); });
test('自由: 範囲チェックを入れると、入れ替わらない', () => { const s = create(FREE); s.x = 130; s.check = true; step(s, { press: true }); for (let i = 0; i < 99; i++) step(s, {}); assert.equal(count(s, 0), 1); });
