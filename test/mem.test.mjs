import test from 'node:test'; import assert from 'node:assert/strict'; import * as M from '../docs/js/mem.mjs';
test('ポは67、2進数で01000011', () => { assert.equal(M.code('ポ'), 67); assert.equal(M.letter(67), 'ポ'); assert.equal(M.bits(67), '01000011'); assert.deepEqual([...'パピプポスト'].map(M.code), [64, 65, 66, 67, 140, 147]); });
test('ひらがなと同じ番号を使うカタカナ', () => { for (const [a, b] of ['ヘへ', 'リり', 'ベべ', 'ペぺ']) assert.equal(M.code(a), M.code(b)); });
test('14番目は、1つめの箱の個数', () => assert.equal(M.countAt(0), 14));
test('範囲を確かめないと、文字と個数が入れ替わる。合計は変わらない', () => { const m = M.create([1, 1]), t = M.total(m); assert.ok(M.swapLetters(m, 1, 14)); assert.equal(m[0], 1); assert.equal(m[13], 67); assert.equal(M.total(m), t); M.swapLetters(m, 1, 14); assert.deepEqual(m, M.create([1, 1])); });
test('範囲チェックがあれば、7以上の番号では何も変わらない', () => { for (let b = 7; b <= M.SIZE; b++) { const m = M.create([1, 1]); assert.equal(M.swapLetters(m, 1, b, true), false); assert.deepEqual(m, M.create([1, 1])); } });
test('2回目の入れ替えで、巻きこまれた道具だけが元に戻る', () => {
  const m = M.create([1, 2, 4, 5], M.NAME, [1, 5, 2, 1]), t = M.total(m); M.swapBlocks(m, 1, 14); assert.deepEqual([...m.slice(12, 16)], [1, 67, 140, 147]);
  M.swapItems(m, 0, 3); M.swapBlocks(m, 1, 14); assert.deepEqual([...m.slice(12)], [5, 1, 2, 5, 4, 2, 1, 67]); assert.deepEqual([...m.slice(0, 3)], [1, 140, 147]); assert.equal(M.total(m), t);
});
