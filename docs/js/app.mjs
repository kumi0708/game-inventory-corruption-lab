// 画面の切り替え
import * as game from './game.mjs'; import * as lab from './lab.mjs'; import * as audio from './audio.mjs'; import { logo, forget } from './art.mjs'; import { L, lang, toggle } from './i18n.mjs';
const $ = q => document.querySelector(q);
function words() { document.documentElement.lang = lang; document.title = L('ポは67 — 名前の1文字で、みかんが67個', 'PO IS 67 — One letter, 67 mandarins'); $('#nplay').textContent = L('遊ぶ', 'Play'); $('#nlab').textContent = L('ラボ', 'Lab'); $('#lang').textContent = L('English', '日本語'); $('#sound').textContent = L('音 ', 'Sound ') + (audio.enabled() ? L('オン', 'on') : L('オフ', 'off')); $('#sub').hidden = lang === 'ja'; game.paint(); }
function route() { const l = location.hash.startsWith('#/lab'); for (const [q, on] of [['#nplay', !l], ['#nlab', l]]) on ? $(q).setAttribute('aria-current', 'page') : $(q).removeAttribute('aria-current'); $('#lab').hidden = !l; game.show(!l); l ? lab.show($('#lab')) : lab.hide(); scrollTo(0, 0); }
// 画面の中の文字もドット絵で描くので、字形が届いてから始める。届かないときは手持ちの字形で進む
await Promise.race([document.fonts.load('16px DotGothic16', 'ポスト0123456789×').catch(() => {}), new Promise(r => setTimeout(r, 2500))]); document.fonts.addEventListener?.('loadingdone', forget);
$('#logo').append(logo()); game.init(); words(); route(); addEventListener('hashchange', route);
$('#lang').onclick = () => { toggle(); words(); if (!$('#lab').hidden) lab.show($('#lab')); }; $('#sound').onclick = () => { audio.unlock(); audio.setSound(!audio.enabled()); words(); };
if (new URLSearchParams(location.search).has('debug')) window.po = Object.assign(game.debug, { lab: lab.debug });
document.documentElement.dataset.ready = '1';
