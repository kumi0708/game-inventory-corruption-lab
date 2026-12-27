// 進行と操作
import { create, step, count, reach, nameOf } from './core.mjs'; import { LEVELS, FREE, TITLE } from './levels.mjs'; import { letter, code, SLOTS } from './mem.mjs'; import { bot } from './bot.mjs'; import { View } from './view.mjs'; import * as audio from './audio.mjs'; import { L } from './i18n.mjs';
const $ = q => document.querySelector(q), KEY = 'po67-best', best = () => JSON.parse(localStorage.getItem(KEY) ?? '{}'), touch = () => matchMedia('(pointer:coarse)').matches; export const debug = { hold: false };
let view, s, mode = 'title', live = false, last = 0, acc = 0, keys = {}, edge = {}, resultAt = 0, myName = localStorage.getItem('po67-name') ?? 'ポスト';
const NAMES = () => [L('みかんは1個', 'One mandarin'), L('家ごと、空へ', 'Lift the house'), L('なまえを、とりもどす', 'Get your name back')];
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyX: 'press', Enter: 'press', KeyZ: 'pick', KeyC: 'put', KeyV: 'get' };
export const codes = str => [...str.normalize('NFC')].map(code).filter(v => v !== null).slice(0, SLOTS);
const read = v => letter(v) ?? '▒';

export function begin(i, m = 'play') {
  s = create(i, i === FREE ? codes(myName) : undefined); mode = m; edge = {}; acc = 0; resultAt = 0; view.set(s); $('#title').hidden = m !== 'title'; $('#result').hidden = true; $('#touch').hidden = $('#back').hidden = m === 'title'; $('#tools').hidden = !s.l.free;
  document.querySelectorAll('.pm').forEach(b => { b.hidden = !s.l.carry; }); if (m === 'title') for (let k = 0; k < 170; k++) once(); else for (let k = 0; k < 40; k++) view.tick(s, false); paint();
}
function input() { if (mode === 'title') return bot(s); const i = { ...edge, x: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), jump: edge.j, hold: keys.j }; edge = {}; return i; }
function once(inp = input()) {
  step(s, inp); const quiet = mode === 'title'; for (const e of [...s.ev]) { view.event(e, s); if (!quiet) { audio.play(e.type, e); if (e.type === 'clear') resultAt = s.t + (s.i === 2 ? 400 : 100); } }
  view.tick(s, quiet); if (resultAt && s.t === resultAt) result(); if (!quiet && !debug.hold) { hint(); let n = 0; s.l.boxes.forEach((b, k) => { if (b.kind !== 3) n += count(s, k) > 1 ? count(s, k) : 0; }); audio.music(s.l.theme, Math.min(1, n / 200), s.state === 'clear'); }
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(100, t - last); last = t; if (!live || debug.hold) return; acc += dt; let k = 0; while (acc >= 1000 / 60 && k++ < 5) { once(); acc -= 1000 / 60; } if (k > 5) acc = 0; view.draw(s); }

let shown = null;
function hint() {
  const T = touch(), X = T ? L('「入れ替え」', 'Swap') : 'X', Z = T ? L('「文字」', 'Letter') : 'Z', near = reach(s), n0 = count(s, 0), v = s.mem[s.sel]; let t = '';
  if (s.state !== 'run' || s.cast) t = '';
  else if (s.i === 0) {
    if (s.x < 330 && s.y > -150) t = n0 > 1 ? (s.x < 190 && s.t < 700 ? L(`「${read(s.l.boxes && n0)}」は${n0}。みかんをわたろう`, `That letter is ${n0}. Walk across the mandarins`) : '') : near === 0 ? L(`${X} で、名前の「${read(v)}」と個数を入れ替える`, `${X}: swap the letter ${read(v)} with the count`) : L('穴の手前の箱へ。みかんは、まだ1個', 'Go to the box by the pit. Only 1 mandarin so far');
    else if (s.y > -170) t = count(s, 1) > 100 ? L('みかんに乗って、上へ', 'Ride the mandarins up') : count(s, 1) > 1 ? L(`${count(s, 1)}個では足りない。もっと大きい文字は?`, `${count(s, 1)} is not enough. Try a bigger letter`) : near === 1 ? (v > 100 ? L(`${X} で入れ替える`, `${X} to swap`) : L(`${Z} で、ほかの文字を選ぶ`, `${Z}: choose another letter`)) : L('がけの下の箱へ', 'Go to the box below the cliff');
  } else if (s.i === 1) {
    const x = s.h.x; if (x < 200 && n0 < 12) t = L(`風船は1個。${X} で「${read(v)}」と入れ替える`, `One balloon. ${X}: swap it with ${read(v)}`); else if (x < 330) t = T ? L('「ジャンプ」長押しで、ふわっと上がる', 'Hold Jump to float higher') : L('スペース長押しで、ふわっと上がる', 'Hold Space to float higher'); else if (s.pops && s.pops < 4 && x < 900) t = L(`1個われるたび、文字も1つ前へ。いま「${read(n0)}」`, `Each pop moves the letter back by one. Now: ${read(n0)}`);
    else if (x > 900 && x < 1400 && n0 < 115) t = L(`次の山は高い。${Z} で大きい文字を選んで ${X}`, `A higher peak ahead. ${Z}: pick a bigger letter, then ${X}`); else if (x > s.l.goal - 130) t = v < 12 ? L(`${X} で「1」にもどして着陸`, `${X}: swap the 1 back and land`) : L(`${Z} で、化けた文字（1）を選ぶ`, `${Z}: choose the broken letter (1)`);
  } else if (s.i === 2) {
    const [a, b, c] = s.mem; if (a === 64 && s.t < 420) t = L('「パ」は64。「ポ」は67。3つ足りない', 'パ is 64, ポ is 67: three short'); else if (s.carry && near === 0 && n0 < 67 && n0 > 12) t = L(`${T ? '「＋1」' : 'C'} で1個ずつ足す。いま ${n0} ＝「${read(n0)}」`, `${T ? '+1' : 'C'}: add one. ${n0} = ${read(n0)}`); else if (n0 === 67) t = L(`67個! 1つめの枠を選んで ${X}`, `67! Choose the first slot and press ${X}`);
    else if (near === 1 && c !== 147) t = L(`星は147個。147は「ト」。3つめの枠と ${X}`, `147 stars, and 147 is ト. Swap with slot 3`); else if (a === 67 && b === 140) t = L('「ト」は、空の上にある。みかんで昇ろう', 'ト is up in the sky. Ride the mandarins'); else if (a === 67 && c === 147 && n0 === 140) t = L('みかんにふれて、「ス」をもどそう', 'Touch the mandarins and take ス back'); else if (s.y < -80 && s.y > -120 && s.carry < 3 && s.l.loose.length) t = L('みかんを3個ひろう', 'Pick up three mandarins'); else if (n0 === 1) t = L('柵の奥の箱で、みかんを増やして昇ろう', 'Multiply the mandarins behind the fence and rise');
  } else if (s.l.free && s.t < 420) t = L('上の欄に自分の名前を入れて、箱で入れ替える', 'Type kana above, then swap at a box');
  if (t === shown) return; shown = t; $('#hint').hidden = !t; $('#hint').textContent = t;
}
function result() {
  const i = s.i, b = best(), sec = s.clearAt / 60, C = s.got.size, n = s.l.cards.length; if (!b[i] || C > b[i].c || C === b[i].c && sec < b[i].t) { b[i] = { t: sec, c: C }; localStorage.setItem(KEY, JSON.stringify(b)); }
  const now = nameOf(s).map(read).join(''), T = [
    [L('1個も、作っていない', 'Nothing was created'), L(`みかんを作る計算は、どこにもない。文字だった数を、個数として読んだだけ。その代わり、きみの名前は「${now}」になった。`, `No code ever makes mandarins. A number that was a letter got read as a count. In exchange, your name is now ${now}.`)],
    [L('家が、着いた', 'The house has landed'), L(`風船は${s.pops}個われた。「ポ」から1を引くと「プ」、もう1つ引くと「ピ」。数がへると、文字も変わる。いまの名前は「${now}」。`, `${s.pops} balloons popped. ポ minus 1 is プ, minus 2 is ピ: when the count drops, the letter changes. Your name is now ${now}.`)],
    [L('ポストに、もどった', 'Your name is back'), L('64に3を足して「ポ」。147個の星から「ト」。数と文字は、同じ8つの0と1でできている。どちらになるかは、読む場所が決めている。', '64 plus 3 made ポ, and 147 stars made ト. Numbers and letters are the same eight bits. Where you read them decides which.')]][i];
  const el = $('#result'); el.innerHTML = `<h2 id="rt">${T[0]}</h2><dl><div><dt>${L('はがき', 'postcards')}</dt><dd>${C}/${n}</dd></div><div><dt>${L('入れ替え', 'swaps')}</dt><dd>${s.swaps}</dd></div><div><dt>${L('秒', 'seconds')}</dt><dd>${sec.toFixed(1)}</dd></div></dl><p>${T[1]}</p><div class="row"><button class="go" data-n="${i < 2 ? i + 1 : FREE}">${i < 2 ? NAMES()[i + 1] : L('自分の名前で遊ぶ', 'Play with your name')}</button><button data-n="${i}">${L('もう一度', 'Again')}</button></div>`;
  el.hidden = false; $('#hint').hidden = true; shown = null; el.querySelectorAll('[data-n]').forEach(q => { q.onclick = () => begin(+q.dataset.n); }); if (!debug.hold) el.querySelector('.go').focus({ preventScroll: true });
}
export function paint() {
  if (!s) return; const b = best(); $('#tag').textContent = L('名前の1文字で、\nみかんが67個。', 'One letter of your name\nis 67 mandarins.'); $('#lead').textContent = L('「ポ」は、メモリの中では67という数。箱の個数と入れ替えれば、みかんは噴き出し、家は風船で飛ぶ。', 'In memory, the kana ポ is the number 67. Swap it with a box’s count: mandarins erupt and balloons lift the house.');
  $('#go').textContent = L('はじめる', 'Start'); $('#keys').innerHTML = L('<b>← →</b> 歩く　<b>スペース</b> ジャンプ　<b>X</b> 入れ替え　<b>Z</b> 文字を選ぶ', '<b>← →</b> walk　<b>Space</b> jump　<b>X</b> swap　<b>Z</b> choose a letter');
  $('#stages').innerHTML = NAMES().map((q, i) => `<button data-i="${i}"><b>${i + 1}</b><span>${q}</span><small>${b[i] ? `${L('はがき', 'cards')} ${b[i].c}/${LEVELS[i].cards.length}` : ''}</small></button>`).join('') + `<button data-i="${FREE}"><b>∞</b><span>${L('自分の名前で', 'Your own name')}</span></button>`; $('#stages').querySelectorAll('button').forEach(q => { q.onclick = () => { audio.unlock(); begin(+q.dataset.i); }; });
  $('[data-k=j]').textContent = L('ジャンプ', 'Jump'); $('[data-k=press]').textContent = L('入れ替え', 'Swap'); $('[data-k=pick]').textContent = L('文字', 'Letter'); $('#back').textContent = L('タイトルへ', 'Title'); $('#nl').textContent = L('名前', 'Name (kana)'); $('#check').textContent = L('範囲チェック ', 'Range check ') + (s.check ? L('オン', 'on') : L('オフ', 'off')); $('#check').setAttribute('aria-pressed', s.check); $('#name').value = myName; shown = null; if (mode === 'title') $('#hint').hidden = true;
}
export function show(v) { live = v; $('#game').hidden = !v; if (v) size(); }
const size = () => { const r = $('#game').getBoundingClientRect(); if (!r.width || !r.height) return; view.resize(r.width, r.height); view.lift = touch() ? 106 * view.h / r.height : 0; if (s) { view.tick(s, mode === 'title'); view.draw(s); } };
export function init() {
  view = new View($('#screen')); s = null; begin(TITLE, 'title'); addEventListener('resize', size); $('#go').onclick = () => { audio.unlock(); begin(0); }; $('#back').onclick = () => begin(TITLE, 'title');
  $('#check').onclick = e => { s.check = !s.check; e.currentTarget.blur(); paint(); };
  $('#name').oninput = e => { if (e.isComposing) return; rename(e.target.value); }; $('#name').addEventListener('compositionend', e => rename(e.target.value)); const rename = v => { const c = codes(v); if (!c.length) return; myName = v; localStorage.setItem('po67-name', v); for (let i = 0; i < SLOTS; i++) s.mem[i] = c[i] ?? 0; s.sel = 0; };
  addEventListener('keydown', e => { if (!live || mode === 'title' || e.target.id === 'name') { if (e.target.id === 'name' && e.key === 'Enter' && !e.isComposing) e.target.blur(); return; } if (e.code === 'Escape') return begin(TITLE, 'title'); if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) return begin(s.i); const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey || !$('#result').hidden) return; if (e.code === 'Enter' && e.target.tagName === 'BUTTON') return; e.preventDefault(); audio.unlock(); if (!e.repeat || k === 'put' || k === 'get') edge[k] = true; keys[k] = true; });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { keys = {}; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k, up = () => { keys[k] = false; b.classList.remove('on'); }; b.onpointerdown = e => { e.preventDefault(); audio.unlock(); b.setPointerCapture(e.pointerId); keys[k] = edge[k] = true; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = up; }); $('#screen').onpointerdown = () => { audio.unlock(); $('#name').blur(); };
  Object.assign(debug, { begin, bot, LEVELS, count, reach, tick: once, draw: o => view.draw(s, o), hint }); Object.defineProperties(debug, { s: { get: () => s }, view: { get: () => view } }); requestAnimationFrame(loop);
}
