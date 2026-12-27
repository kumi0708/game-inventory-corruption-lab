// メモリ。文字も個数も、1本の Uint8Array に入っているただの数
export const SLOTS = 6, SIZE = 20, END = 80, NAME = [67, 140, 147];     // 名前の枠は6つ。ポ・ス・ト
export const countAt = i => 14 + i * 2, kindAt = i => 13 + i * 2;        // 箱は「種類・個数」の2バイトずつ。最初の個数が14番目

// 1996年の携帯機RPGと同じ文字の並び。番号がそのまま文字になる
const TABLE = {};
const put = (from, s) => [...s].forEach((c, i) => { if (c !== '.') TABLE[from + i] = c; });
put(0x05, 'ガギグゲゴザジズゼゾダヂヅデド'); put(0x19, 'バビブボ'); put(0x26, 'がぎぐげござじずぜぞだぢづでど'); put(0x3a, 'ばびぶべぼ'); put(0x40, 'パピプポぱぴぷぺぽ');
put(0x80, 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフホマミムメモヤユヨラルレロワヲンッャュョィ'); put(0xb1, 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんっゃゅょー'); put(0xf6, '0123456789');
const CODE = Object.fromEntries(Object.entries(TABLE).map(([k, v]) => [v, +k]));
Object.assign(CODE, { ヘ: CODE.へ, リ: CODE.り, ベ: CODE.べ, ペ: CODE.ぺ });   // この4文字は、ひらがなとカタカナが同じ番号
/** 番号を文字として読む。表にない番号は null（化けた文字） */
export const letter = v => TABLE[v] ?? null;
export const code = c => CODE[c] ?? null;
export const bits = v => v.toString(2).padStart(8, '0');

export function create(kinds, name = NAME, counts = []) {
  const m = new Uint8Array(SIZE); name.slice(0, SLOTS).forEach((v, i) => { m[i] = v; }); m[SLOTS] = END;
  kinds.forEach((k, i) => { m[kindAt(i) - 1] = k; m[countAt(i) - 1] = counts[i] ?? 1; }); return m;
}
/** 裏技の本体。名前の a 番目と b 番目を入れ替える。b が6以下かどうかは、確かめない */
export function swapLetters(mem, a, b, check = false) {
  if (check && (a > SLOTS || b > SLOTS)) return false;                  // 本当は、この1行が要る
  const t = mem[a - 1]; mem[a - 1] = mem[b - 1]; mem[b - 1] = t; return true;
}

// ── 名前をまるごと入れ替える場合（ラボ用）。3文字ぶんの塊が、となりの種類や個数まで巻きこむ
export const BLOCK = 3;
export function swapBlocks(mem, a, b, n = BLOCK) { for (let i = 0; i < n; i++) swapLetters(mem, a + i, b + i); }
export function swapItems(mem, i, j) { swapLetters(mem, kindAt(i), kindAt(j)); swapLetters(mem, countAt(i), countAt(j)); }
export const total = mem => mem.reduce((a, b) => a + b, 0);
