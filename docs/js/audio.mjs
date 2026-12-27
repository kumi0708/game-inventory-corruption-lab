// 音。すべて波形から作る。箱の個数が増えるほど、重なる音が増えていく
let ac, out, on = localStorage.getItem('po67-sound') !== '0', next = 0, beat = 0, noise;
export const enabled = () => on;
export const setSound = v => { on = v; localStorage.setItem('po67-sound', v ? '1' : '0'); if (out) out.gain.value = v ? .5 : 0; };
export function unlock() {
  if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume();
}
function tone(f, t, d, type = 'square', v = .06, to = f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function hiss(t, d, v, f = 1200, type = 'lowpass') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d); }
const N = n => 440 * 2 ** ((n - 69) / 12), now = () => ac.currentTime;
/** root は和音の根、mel は主旋律（半音の数） */
const SONG = [
  { step: .118, root: [55, 52, 48, 50], mel: [12, , 16, 19, , 16, 14, , 12, 14, 16, , 21, , 19, , 24, , 23, 19, , 16, 19, , 21, , 19, 16, 14, , , ,] },
  { step: .13, root: [53, 55, 52, 57], mel: [19, , , 24, , 23, 19, , 16, , , 19, , , , , 21, , , 26, , 24, 21, , 19, , , 16, , , , ,] },
  { step: .15, root: [45, 41, 48, 43], mel: [24, , , , 19, , 15, , 17, , , , , , , , 22, , , , 19, , 12, , 15, , , , , , , ,] },
];
const ARP = [0, 7, 12, 16, 19, 16, 12, 7];
/** crowd: 物の多さ 0〜1。dawn になると3面が明るい和音に変わる */
export function music(theme, crowd, dawn) {
  if (!ac || !on) return; if (next < now()) next = now() + .03; const S = SONG[theme];
  while (next < now() + .1) {
    const b = beat % 16, r = S.root[beat >> 4 & 3], minor = theme === 2 && !dawn; if (b % 8 === 0 || b % 8 === 3 && crowd > .2) tone(N(r - 12), next, .24, 'triangle', .17); const a = ARP[beat % 8]; tone(N(r + 12 + a - (minor && a === 16 ? 1 : 0)), next, .1, 'square', .015);
    const m = S.mel[beat % 32]; if (m !== undefined) { const f = N(r % 12 + 48 + m + (dawn && m === 15 ? 1 : 0)); tone(f, next, theme === 2 ? .5 : .22, 'triangle', .085); if (crowd > .25) tone(f * 2, next, .14, 'square', .014); if (crowd > .5) tone(f * 1.5, next, .14, 'square', .011); }
    if (crowd > .15 && b % 4 === 2) hiss(next, .035, .045, 7000, 'highpass'); if (crowd > .25 && b % 8 === 4) hiss(next, .1, .11, 2600); if (crowd > .25 && b % 8 === 0) tone(130, next, .1, 'sine', .22, 44); beat++; next += S.step;
  }
}
const seq = (a, d, v, type = 'square', len = 3) => a.forEach((n, i) => tone(N(n), now() + i * d, d * len, type, v)); let last = 0;
export const sfx = {
  jump() { tone(300, now(), .13, 'square', .035, 660); }, land() { tone(120, now(), .06, 'triangle', .09, 60); }, pick() { tone(880, now(), .05, 'square', .035); }, no() { tone(150, now(), .1, 'square', .04, 110); },
  cast() { seq([72, 79, 84, 91], .07, .045); hiss(now(), .5, .06, 5000, 'highpass'); }, swap(e) { const big = e.to > e.from; tone(90, now(), .3, 'sine', .55, 34); hiss(now(), big ? .35 : .1, big ? .35 : .12, 1400); seq(big ? [67, 72, 76, 79, 84] : [79, 76, 72], .055, .06); },
  pop() { if (now() - last < .022) return; last = now(); tone(420 + Math.random() * 700, now(), .05, 'triangle', .09, 240); }, card() { seq([88, 95], .06, .045); }, take() { seq([76, 83], .05, .05); }, change(e) { tone(N(60 + (e.to - 60) % 24), now(), .3, 'square', .07); },
  crow() { hiss(now(), .07, .4, 4000); tone(700, now(), .16, 'sawtooth', .05, 300); }, bump() { tone(80, now(), .12, 'triangle', .12, 50); }, cold() { hiss(now(), .4, .25, 900); }, thud() { tone(70, now(), .3, 'sine', .5, 30); }, blocked() { seq([48, 47], .12, .09); }, clear() { seq([60, 64, 67, 72, 76, 79, 84, 88], .1, .075); },
};
export const play = (n, e) => ac && on && sfx[n]?.(e);
