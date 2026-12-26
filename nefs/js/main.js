import { buildLevel } from './level.js';
import { Sim, K, DUR } from './sim.js';
import { Renderer } from './render.js';
import { Audio } from './audio.js';
import { VIEW, olc, tamEkran, kur, kurulu } from './ekran.js';
import { Input } from './input.js';
import { Epilogue, WORDS } from './epilogue.js';
import { net } from './net.js';
import { depths } from './menu.js';
import { dil, t, sayi, ilkDil, dilSec, topla } from './dil.js';

const $ = (q) => document.querySelector(q), // her bölüm bir soruyla açılır, sonuncusu ilkini de cevaplar
  ASK = ['Bu evin sahibi kim?', 'Hangisi batmaz?', 'Kaç tane yeter?', 'Ne zamandır buradayım?', 'Ardımda ne bıraktım?', 'Bunu kim döndürüyor?', 'Bu ses kimin?', 'Başka türlü olabilir miydi?', 'Sahibi ben miyim?', 'Kim çağırıyor?'], CH = ['Boşluk', 'Batanlar', 'Yük', 'Uyku', 'Yankı', 'Çark', 'Fısıltı', 'Keşke', 'Gölge', 'Çağrı'],
  ITIRAF = ['Kime teşekkür edeceğimi bilmiyordum.', 'Önce gökte parlayanları sandım.', 'Sonra topladıklarımı sandım. Ağırlaştılar.', 'Bir ara sormayı unuttum.', 'Nereye varsam, benden önce hazırlanmıştı.', 'Kendi kendine dönüyor dediler. İnandım.', 'Bir ses, sorma diyordu.', 'Geriye baktım. Orada da hazırlanmıştı.', 'Bir gün, sahibi benim sandım.', 'Elimde yalnız küçük bir fener vardı.'];
const store = { get() { try { return JSON.parse(localStorage.getItem('nefs4') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('nefs4', JSON.stringify(v)); } catch { /* özel pencere */ } } };
// Eski sürümden yalnız ayarları taşı; bölümler değiştiği için ilerleme yeniden başlar
const old = (() => { try { const o = JSON.parse(localStorage.getItem('nefes3') || '{}'); return { vol: o.vol ?? 0.9, long: !!o.long, toggle: !!o.toggle }; } catch { return {}; } })();
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sv = { cp: -1, best: -1, mem: [], cared: [], called: [], ses: true, intro: false, done: false, code: null, vol: 0.9, long: false, toggle: false, calm: rm, told: false, flow: 1, wait: true, btn: false, tam: true, ...old, ...store.get() };
const keep = () => store.set(sv);

dilSec(ilkDil(sv.dil));
const L = buildLevel(), maxCp = L.checkpoints.length - 1;
const okCp = (v) => (Number.isInteger(v) ? Math.max(-1, Math.min(maxCp, v)) : -1);
{ const C0 = L.checkpoints.filter((q) => !q.yeni); // eski kayıtlar: odalar değişti, bölümün başından sürer
  const E = '1112222222222233333344444555555566666666666666777777888889999999991010101010101010101010'; if (sv.v === 2) { const F = [1,1,1,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,4,4,4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,8,8,8,8,9,9,9,9,9,9,9,9,10,10,10,10,10,10,10,10,10,10,10,10], at = (i) => (i >= 0 ? C0.findIndex((q) => q.ch === (F[i] || 10)) : i); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 3; } else if (sv.v !== 3 && sv.v !== 4 && sv.v !== 5 && sv.v !== 6 && sv.v !== 7 && sv.v !== 8) { const at = (i) => { if (!(i >= 0)) return i; const s = i < 65 ? +E[i] : 10, c = C0.findIndex((q) => q.ch === s); return c; }; sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 3; }
  // 25.12: dört yeni oda, dört yeni kayıt noktası
  if (sv.v === 3) { const F = '111222222222223333333344444555555666666666666666777777888899999999000000000000000', at = (i) => (i >= 0 ? C0.findIndex((q) => q.ch === (F[i] ? +F[i] || 10 : 10)) : i); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 4; }
  if (sv.v === 4) { const i = C0.findIndex((q) => q.x > L.marks.mound - 40 && q.x < L.marks.mound + 80), at = (n) => (n >= i ? n + 1 : n); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 5; }
  if (sv.v === 5) { const i = C0.findIndex((q) => Math.abs(q.x - L.marks.ada2) < 4), at = (n) => (n >= i ? n + 1 : n); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 6; }
  if (sv.v === 6) { const i = C0.findIndex((q) => Math.abs(q.x - L.marks.damlaCp) < 4), at = (n) => (n >= i ? n + 1 : n); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 7; }
  if (sv.v === 7) { const at = (n) => (n >= 0 ? C0[Math.min(n, C0.length - 1)].i : n); sv.cp = at(sv.cp); sv.best = at(sv.best); sv.v = 8; } }
sv.cp = okCp(sv.cp); sv.best = Math.max(sv.cp, okCp(sv.best));
let evT = 0, vexT = 0, titleT = 0, stT = 0, hideFade = 0, hold1 = 0, sim, mode = 'title', acc = 0, last = 0, T = 0, epi = null, visit = 0, agir = 0, epiGec = null;
const kare = []; // son karelerin süreleri: ortancaya bakılır, tek takılma çözünürlüğü düşürmez
const newSim = (cp) => { sim = new Sim(buildLevel(), { cp, memories: sv.mem.filter((m) => m >= 0 && m < 5), longBreath: sv.long, cared: sv.cared, called: sv.called }); return sim; };
newSim(sv.cp);
const R = new Renderer($('#c'), sim), au = new Audio(), inp = new Input($('#ui'));
R.q = sv.q ? Math.min(1, sv.q * 1.08) : matchMedia('(pointer: coarse)').matches ? 0.88 : 1; R.resize();
au.vol = sv.vol; au.mute = !sv.ses; inp.toggle = sv.toggle; R.calm = sv.calm ? 0 : 1; R.updateT = 0; R.onBreath = (inn, e) => au.breath(inn, e * 0.8); R.freed = !!sv.freed; R.onHit = (k) => au.strike(k); R.girl.onReach = (k) => au.reach(k); R.yuvaSes = (q) => { if (Math.random() < 0.5) au.smp(q.tur === 'tugla' ? 'tas' : 'tahta', 0.35, { rate: 0.55 + Math.random() * 0.3, pan: (q.x - sim.p.x) / 300 }); }; R.onBird = (b) => au.flutter((b.x - sim.p.x) / 300);

// ── Yardımcılar
let toastT; const toast = (m, ms = 4600) => { const q = $('#toast'); q.textContent = t(m); q.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => q.classList.remove('show'), ms); };
const say = (m) => { const l = $('#line'); if (m) l.textContent = t(m); l.classList.toggle('show', !!m); };
// İç ses sıraya girer ve okunacak kadar kalır. Saat yalnız oyun sürerken işler; fısıltı varken iç ses susar.
const read = (m) => Math.max(3.4, 2 + t(m).length * 0.08); let clk = 0, cur = null, gap = 0, hear = 0, focus = 1; const queue = [];
const think = (m, ms = 0, now = false) => { if (now) { queue.length = 0; if (cur) cur.end = Math.min(cur.end, Math.max(clk, cur.at + 2.8)); } if (queue.length > 2) { const k = queue.findIndex((q) => !q.fn); if (k >= 0) queue.splice(k, 1); } queue.push({ m, d: Math.max(ms / 1000, read(m)) }); };
const hiss = (m) => { const l = au.speak(m), d = Math.max(read(m) + 0.6, l + 0.8); if (!l) au.lie(Math.min(16, 4 + m.length / 3 | 0)); R.whisper(t(m), d); hear = clk + d; if (cur) { if (clk - cur.at < cur.d * 0.7) queue.unshift({ m: cur.m, d: cur.d }); cur = null; say(''); } };
const mute = () => { queue.length = 0; cur = null; gap = hear = 0; say(null); };
function voice(dt) {
  clk += dt; if (cur) { if (clk >= cur.end) { cur = null; gap = clk + 0.8; say(''); } return; }
  if (!queue.length || clk < gap || clk < hear) return; const q = queue.shift(); if (q.fn) { q.fn(); gap = clk + q.d; } else { const l = au.speak(q.m); cur = { ...q, at: clk, end: clk + Math.max(q.d, l + 0.7) }; say(q.m); }
}
// Ekranda okunacak bir şey varken dünya yumuşakça ağırlaşır
const flow = (dt) => { focus += ((sv.wait && (cur || hear > clk + 0.4) ? 0.68 : 1) - focus) * Math.min(1, dt * 3.5); return (sim.pro ? 0.92 : K.PACE) * sv.flow * (sim.pro ? 1 : focus) * hush(); };
// Vuruş anında zaman kısa süre ağırlaşır
const hush = () => (sim.dead ? (sim.dead < 0.3 ? 0.42 : 0.92) : 1);
const seen = new Set(), once = (k, m, ms) => { if (!seen.has(k)) { seen.add(k); think(m, ms); } };
setTimeout(() => fetch('snd/soz.mp3?v=25').catch(() => {}), 600); // ilk cümle hazır olsun
// Nefes tutulunca su çekilir, bırakılınca geri dolar; içinde yüzülen sularda tersi olur
const suSesi = (tut) => { const w = L.waters.find((q) => !q.her && sim.p.x > q.x0 - 260 && sim.p.x < q.x1 + 260 && Math.abs((q.top ?? 0) - sim.p.y) < 420); if (w) au.can(tut !== !!w.inv ? 'cekil' : 'dolar', 0.55, { at: 0.1, bus: au.air }); };
const buzz = (p) => { if (inp.isTouch && !sv.calm) navigator.vibrate?.(p); };
addEventListener('pointerdown', () => { if (epi) epi.press = true; }); addEventListener('pointerup', () => { if (epi) epi.press = false; });
const setTouch = () => { if (inp.isTouch) return; inp.isTouch = true; if (mode === 'play') pads(); hints(); };
// Düğmesiz oyun varsayılandır; isteyen ayarlardan düğmeleri açar
function pads() { const on = inp.isTouch && mode === 'play'; $('#touch').hidden = !on; $('#pad').hidden = !on || sv.btn; $('#touch').classList.toggle('free', !sv.btn); }
addEventListener('pointerdown', (e) => e.pointerType === 'touch' && setTouch(), true); if (matchMedia('(pointer: coarse)').matches) inp.isTouch = true;
function hints() { $('#keys').textContent = t(inp.isTouch ? sv.btn ? 'Solda yürü ve tırman, sağda zıpla, tut ve nefesini tut. Kulaklık önerilir.' : 'Solda sürükle, yürü, aşağı çek, eğil. Sağda yukarı kaydır, zıpla. Dokun, al. Basılı tut, nefesini tut. Kulaklık önerilir.' : 'Yürü ve tırman: ok tuşları ya da W A S D. Zıpla: boşluk. Nefesini tut: Shift. Eğil: aşağı. Al, bırak, çek: E. Kulaklık önerilir.'); }
hints();
const count = () => { $('#count').textContent = net.world.lights > 0 ? dil.ad === 'en' ? `${sayi(net.world.lights)} lanterns are burning on the water.` : `Suda ${sayi(net.world.lights)} fener yanıyor.` : ''; };

const el = (tag, o = {}, ...kids) => { const n = Object.assign(document.createElement(tag), o); for (const k of ['textContent', 'placeholder']) if (o[k]) n[k] = t(o[k]); n.append(...kids.map((k) => (typeof k === 'string' ? t(k) : k))); return n; };
// ── Menü: nefes düğmesi ve tele asılı fenerler
let mh = { on: false, auto: false, k: 0 }; const hintAt = {};
const LAMP = '<svg viewBox="0 0 40 74" aria-hidden="true"><path d="M20 0v13"/><path d="M12 20c0-9 16-9 16 0"/><path class="glass" d="M10 22h20l3 31H7z"/><path d="M8 22h24M5 54h30M14 61h12"/><path class="flame" d="M20 29c6 8 6 11 6 13a6 6 0 0 1-12 0c0-2 0-5 6-13z"/></svg>';
function lamps(list) { const w = $('#wire'); w.replaceChildren(...list.map(([act, label], i) => { const q = el('button', { className: 'lamp', innerHTML: LAMP }); q.dataset.a = act; q.style.setProperty('--i', i); q.append(el('span', { textContent: label })); return q; })); }
function menu() {
  const paused = mode === 'pause'; $('#menu').hidden = false; $('#menu').classList.remove('going'); $('#sub').hidden = true; $('#touch').hidden = $('#pad').hidden = $('#b-pause').hidden = true; mh = { on: false, auto: false, k: 0 }; $('#breath').style.setProperty('--k', 0); $('#ui').classList.add('hush');
  $('#breath-l').textContent = t(paused ? 'Oyuna dön' : sv.cp >= 0 ? 'Devam et' : 'Başla'); $('#breath-s').textContent = t(paused ? CH[chIndex()] : 'basılı tut'); $('#word').hidden = !sv.told; count(); hints();
  lamps(paused ? [['hint', 'İşaret'], ['again', 'Baştan dene'], ['chapters', 'Bölümler'], ['settings', 'Ayarlar'], ['title', 'Kıyıya dön']] : [['chapters', 'Bölümler'], ...(net.online ? [['device', 'Başka cihaz']] : []), ['settings', 'Ayarlar'], ['dil', dil.ad === 'en' ? 'Türkçe' : 'English']]);
}
const chIndex = () => Math.max(0, L.chapters.filter((c) => c.x <= sim.p.x).length - 1);
function play() {
  $('#ui').classList.remove('hush');
  au.start(); $('#menu').hidden = $('#sub').hidden = $('#fin').hidden = $('#end').hidden = true; $('#b-pause').hidden = false; mode = 'play'; pads(); inp.clear(); R.fadeT = 1; document.activeElement?.blur?.();
  sor(false); if (sv.tam) tamEkran.iste(true);
}
// Girişte bir kez sorar: ana ekrana ekleyeyim mi
function sor(on) { const k = $('#kur'); if (!on) { k.classList.remove('show'); return; } if (mode !== 'title' || !kur.sorulur()) return; $('#kur-m').textContent = t(kur.mobil ? 'Nefes’i ana ekranına ekleyeyim mi?' : 'Nefes’i bilgisayarına yükleyeyim mi?'); $('#kur-a').textContent = t('Simgesinden tam ekran açılır, bağlantı olmadan da oynanır.'); $('#kur-e').hidden = false; $('#kur-s').textContent = t('Şimdi değil'); k.classList.add('show'); }
async function ekle() { if (kur.ios) { const pay = `<svg class="pay" viewBox="0 0 24 24" role="img" aria-label="${t('Paylaş')}"><path d="M12 15V3M8 6.5 12 2.6l4 3.9M8 10H5.5v11h13V10H16"/></svg>`; $('#kur-m').innerHTML = dil.ad === 'en' ? `Tap ${pay}` : `${pay} simgesine dokun`; $('#kur-a').innerHTML = t('Aşağı kaydır, <b class="ek">Ana Ekrana Ekle</b> satırını seç. Apple bunu yalnız senin yapmana izin veriyor.'); $('#kur-e').hidden = true; $('#kur-s').textContent = t('Tamam'); $('#kur').classList.add('show'); return; } sor(false); await kur.ekle(); }
$('#kur-e').addEventListener('click', ekle); $('#kur-s').addEventListener('click', () => { kur.ertele(); sor(false); }); kur.onHazir = () => setTimeout(() => sor(true), 1600); if (kur.ios) kur.onHazir();
function prime(cp) { seen.clear(); mute(); const at = cp >= 0 ? L.checkpoints[cp].x : -1e9; L.thoughts.forEach((q, i) => q.x < at - 5 && seen.add('t' + i)); }
// Giriş: karanlıkta iki cümle. Sonra ilk sahne: kandili yanan, sofrası kurulu ev
function prologue() {
  mode = 'intro'; $('#menu').hidden = true; $('#ui').classList.remove('hush'); R.fade = 0; R.fadeT = 0; const id = [], at = (t, f) => id.push(setTimeout(f, t));
  const done = () => { if (mode !== 'intro') return; id.forEach(clearTimeout); removeEventListener('pointerdown', done); removeEventListener('keydown', done); say(''); newSim(-1); R.setSim(sim); prime(-1); sim.startPro(1); play(); };
  at(900, () => { addEventListener('pointerdown', done); addEventListener('keydown', done); });
  au.bekle(5000).then(() => { if (mode !== 'intro') return; at(700, () => au.breath(true, 0.4)); at(1500, () => { say('Uyandığımda bir evdeydim.'); au.speak('Uyandığımda bir evdeydim.'); }); at(5300, () => say('')); at(6000, () => { say('Kimin evi olduğunu bilmiyordum.'); au.speak('Kimin evi olduğunu bilmiyordum.'); }); at(9800, () => say('')); at(10300, done); });
}
// Ad: nefes belirir, ortadaki e söner, geriye nefs kalır. En sonda e yeniden yanar
function title() { titleT = T + 7.4; const d = $('#drop'), h = $('#drop-how'), en = dil.ad === 'en'; h.textContent = ''; d.classList.remove('small'); d.classList.add('show', 'full'); setTimeout(() => { if (en) h.textContent = 'nefes, breath. nefs, the self.'; d.classList.remove('full'); }, 2600); setTimeout(() => { R.fadeT = 1; }, 4300); setTimeout(() => d.classList.remove('show'), 6600); }
// Oyun nefes tutarak başlar: menüde de dünya geçmişe döner
function breathTick(dt) {
  if (mode !== 'title' || $('#menu').hidden) return; const on = mh.on || mh.auto;
  mh.k = Math.max(0, Math.min(1, mh.k + (on ? dt / 1.5 : -dt * 1.6))); $('#breath').style.setProperty('--k', mh.k); $('#menu').classList.toggle('going', on);
  sim.step({ x: 0, hold: on }); for (let i = 1; i < Math.round((dt * K.PACE) / K.DT); i++) sim.step({ x: 0, hold: on }); sim.p.x = sim.p.x; sim.events.splice(0).forEach((e) => (e.type === 'hold' || e.type === 'release') && onEvent(e));
  if (mh.k >= 1) { mh = { on: false, auto: false, k: 0 }; prime(sv.cp); if (sv.tam) tamEkran.iste(true); sor(false); if (sv.cp < 0 && !sv.intro) prologue(); else play(); }
}
{ const q = $('#breath'); const down = (e) => { au.start(); if (mode === 'pause') return; if (e.pointerId !== undefined) q.setPointerCapture?.(e.pointerId); mh.on = true; mh.t0 = performance.now(); };
  const up = () => { if (!mh.on) return; mh.on = false; if (performance.now() - mh.t0 < 260) mh.auto = true; }; // kısa dokunuş da yeter
  q.addEventListener('pointerdown', down); q.addEventListener('pointerup', up); q.addEventListener('pointercancel', up); q.addEventListener('click', (e) => { if (mode === 'pause') play(); else if (e.detail === 0) { au.start(); mh.auto = true; } }); }
function wake() { sv.told = sv.intro = true; keep(); newSim(-1); R.setSim(sim); R.cam.init = false; R.fade = 0; prime(-1); }
function begin(cp) { prime(cp); newSim(cp); R.setSim(sim); R.cam.init = false; R.fade = 0; play(); }
function pause() { if (mode !== 'play' || sim.ended) return; mode = 'pause'; menu(); $('#breath').focus({ preventScroll: true }); }
function sub(kind) {
  const b = $('#sub-body'); b.replaceChildren(); $('#menu').hidden = true; $('#sub').hidden = false; $('#sub').className = 'panel ' + kind; $('#sub').scrollTop = 0;
  if (kind === 'chapters') {
    depths(b, { names: CH, asks: ASK, conf: ITIRAF, cps: CH.map((_, i) => (i ? L.checkpoints.findIndex((c) => c.ch >= i + 1) : -1)), best: sv.best, done: sv.done, now: sim ? chIndex() : 0, mem: sim.memories, calm: sv.calm, go: (cp) => { sv.cp = cp; keep(); au.start(); au.hold(); begin(cp); } });
  } else if (kind === 'hint') {
    const rm2 = [...L.rooms].reverse().find((q) => q.x0 <= sim.p.x), n = Math.min(rm2 ? rm2.h.length : 0, (hintAt[rm2?.id] ||= 1));
    b.append(el('h2', { textContent: rm2 ? rm2.name : 'Yol' }), ...(rm2 ? rm2.h.slice(0, n) : ['Burada bir işaret yok. Yürümen gerekiyor.']).map((t) => el('p', { className: 'sign', textContent: t })));
    if (rm2 && n < rm2.h.length) b.append(el('button', { className: 'solid', textContent: 'Bir işaret daha', onclick: () => { hintAt[rm2.id] = n + 1; sub('hint'); } }));
  } else if (kind === 'settings') {
    b.append(el('h2', { textContent: 'Ayarlar' }));
    const vol = el('input', { type: 'range', id: 's-vol', min: 0, max: 1, step: 0.05, value: sv.vol, oninput: () => { sv.vol = +vol.value; au.setVol(sv.vol); keep(); } }); b.append(el('label', { className: 'row' }, 'Ses', vol));
    const fl = el('input', { type: 'range', id: 's-flow', min: 0.7, max: 1.3, step: 0.05, value: sv.flow, oninput: () => { sv.flow = +fl.value; keep(); } }); b.append(el('label', { className: 'row' }, el('span', {}, 'Oyun hızı', el('small', { textContent: 'Sola çektikçe her şey ağırlaşır.' })), fl));
    b.append(el('div', { className: 'row' }, el('span', {}, 'Yazı dili', el('small', { textContent: 'Ses Türkçe kalır.' })), el('button', { className: 'solid', id: 's-dil', textContent: dil.ad === 'en' ? 'Türkçe' : 'English', onclick: () => { cevir(); sub('settings'); $('#s-dil').focus(); } })));
    const chk = (k, ad, d, f) => { const c = el('input', { type: 'checkbox', id: 's-' + k, checked: sv[k], onchange: () => { sv[k] = c.checked; f(c.checked); keep(); } }); b.append(el('label', { className: 'row' }, el('span', {}, ad, el('small', { textContent: d })), c)); };
    if (kur.var()) b.append(el('div', { className: 'row' }, el('span', {}, kur.mobil ? 'Ana ekrana ekle' : 'Bilgisayara yükle', el('small', { textContent: 'Simgesinden açılır, bağlantı olmadan da oynanır.' })), el('button', { className: 'solid', textContent: 'Ekle', onclick: () => ekle() })));
    if (tamEkran.destek && !kurulu) chk('tam', 'Tam ekran', 'Oynarken bütün ekranı kaplar.', (v) => { if (!v) tamEkran.iste(false); });
    if (inp.isTouch) chk('btn', 'Düğmeler', 'Kapalıyken: solda sürükle, sağda yukarı kaydır zıpla, dokun al, basılı tut nefesini tut.', () => {});
    chk('ses', 'Sesli cümleler', 'Seslenen ve iç ses. Kapatırsan yalnız yazıyla görünür.', (v) => { au.mute = !v; });
    chk('wait', 'Yazıda yavaşla', 'Okunacak bir cümle varken dünya ağırlaşır.', () => {});
    chk('long', 'Uzun nefes', 'Nefes süresi neredeyse iki katına çıkar.', (v) => { sim.opts.longBreath = v; });
    chk('toggle', 'Basılı tutmadan', 'Bir basışta nefes tut, ikinci basışta bırak.', (v) => { inp.toggle = v; inp.tog = false; });
    chk('calm', 'Sakin görüntü', 'Sarsıntı ve dalgalanma kapanır.', (v) => { R.calm = v ? 0 : 1; });
  } else {
    b.append(el('h2', { textContent: 'Başka cihazda sürdür' }));
    if (!net.online) { b.append(el('p', { textContent: 'Bunun için oyunun sunucusuna bağlı olman gerekiyor. İlerlemen yine de bu cihazda saklanıyor.' })); return; }
    const out = el('p', { className: 'code', textContent: sv.code || '' }), mk = el('button', { className: 'solid', textContent: sv.code ? 'Kodu güncelle' : 'Kod al', onclick: async () => { try { const r = await sync(true); out.textContent = r.code; toast('İlerlemen bu koda kaydedildi.'); } catch { toast('Sunucuya ulaşılamadı. Biraz sonra yeniden dene.'); } } });
    b.append(el('p', { textContent: 'Bu kodu telefonunda ya da bilgisayarında gir, kaldığın yerden devam et.' }), out, el('div', {}, mk));
    const inpt = el('input', { type: 'text', id: 'code', maxLength: 6, autocomplete: 'off', placeholder: 'KOD' }); inpt.setAttribute('aria-label', t('Devam kodu'));
    b.append(el('form', { className: 'row', style: 'justify-content:flex-start;flex-wrap:wrap', onsubmit: async (e) => { e.preventDefault(); const code = inpt.value.trim().replace(/[iı]/g, 'I').toUpperCase(); if (code.length !== 6) return toast('Kod altı karakter olmalı.'); try { const r = await net.load(code); Object.assign(sv, { cp: okCp(r.cp), best: okCp(r.best), mem: r.mem, cared: r.cared || [], called: r.called || [], done: r.done, code: r.code, told: true }); keep(); toast('İlerlemen alındı.'); begin(sv.cp); } catch (x) { toast(x.status === 404 ? 'Bu kodla bir kayıt bulunamadı.' : 'Sunucuya ulaşılamadı. Biraz sonra yeniden dene.'); } } }, inpt, el('button', { className: 'solid', textContent: 'Devam et' })));
  }
}
async function sync(force) { if (!net.online || (!sv.code && !force)) return null; const r = await net.save({ cp: sv.cp, best: sv.best, mem: sv.mem, cared: sv.cared, called: sv.called, done: sv.done }, sv.code || undefined); sv.code = r.code; keep(); return r; }
$('#ui').addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'back') menu(); else if (a === 'dil') { cevir(); menu(); $('#wire [data-a=dil]').focus(); } else if (a === 'again') { restart(); play(); } else if (a === 'title') { $('#fin').hidden = $('#ayet').hidden = true; au.sonBit(); mode = 'title'; if (epi) sv.cp = -1; epi = null; mute(); keep(); newSim(sv.cp); R.setSim(sim); R.cam.init = false; R.fade = 0; menu(); } else sub(a); });
// Yazı dili: hazır yazılar yerinde değişir, menü yeniden kurulur
function cevir() { sv.dil = dil.ad === 'en' ? 'tr' : 'en'; keep(); try { const u = new URL(location); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } } catch { /* adres değişmedi */ } dilSec(sv.dil); $('#kur').classList.remove('show'); hints(); count(); act(); }
function restart() { if (sim.finale || sim.belly || sim.pro) return; sim.spawn(); R.setSim(sim); R.cam.init = false; R.fade = 0; R.fadeT = 1; }
$('#b-pause').addEventListener('click', pause);
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (e.target.matches?.('input')) return; if (mode === 'play') pause(); else if (!$('#sub').hidden) menu(); else if (mode === 'pause') play(); }  if (e.code === 'KeyR' && mode === 'play' && !sim.dead) restart();
  if (mode === 'title' && $('#sub').hidden && !e.repeat && !e.target.closest?.('button,input') && ['Enter', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyJ'].includes(e.code)) { e.preventDefault(); au.start(); if (e.code === 'Enter' || e.code === 'Space') mh.auto = true; else mh.on = true; } });
addEventListener('keyup', (e) => { if (['ShiftLeft', 'ShiftRight', 'KeyJ'].includes(e.code)) mh.on = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (au.on) au.c.suspend(); } else { last = 0; if (au.on) au.c.resume(); } });
addEventListener('resize', () => { olc(); R.resize(); }); tamEkran.onCikis = () => pause();

// ── Benzetimden gelen olaylar ses, titreşim ve parçacığa dönüşür
function onEvent(e) {
  const p = sim.p;
  switch (e.type) {
    case 'hold': R.switchTime(true); au.hold(); suSesi(true); buzz(12); break;
    case 'release': R.switchTime(false); au.release(e.left); suSesi(false); break;
    case 'gasp': au.gasp(); buzz([30, 40, 30]); break;
    case 'jump': au.jump(); break;
    case 'land': if (e.v > 60) { if (e.wet > 4) au.step(e.look, e.wet); else au.landing(e.v, e.look); if (e.v > 150) { R.girl.land = R.girl.land0 = Math.max(0.14, Math.min(0.36, e.v * 0.0008 + Math.abs(p.vx) * 0.0004)); if (e.v > 200) if (e.wet < 3) R.burst('dust', p.x, p.y, 6, { v: 34, spread: 2.8, r: 2.4 }); } } break;
    case 'hard': au.thud(0.55); buzz(30); R.shake = 2.5; R.burst('dust', p.x, p.y, 12, { v: 60, spread: 3, r: 2.8 }); break;
    case 'mantle': au.mantle(); break;
    case 'splash': au.splash(0.7); R.poke(p.x, 130, 3); R.burst('drop', p.x, p.y - 30, 14, { v: 130 }); break;
    case 'thud': au.can('sandko', Math.min(1, e.v / 420)); au.thud(Math.min(0.9, e.v / 520)); R.shake = Math.min(5, e.v / 110); R.burst('dust', e.x, p.y, 10, { v: 60, w: 50, r: 3, spread: 3 }); R.burst('chip', e.x, p.y - 3, 5, { v: 90, w: 30, r: 1.2, life: 1.2 }); break;
    case 'whisper': hiss(e.text); break;
    // ilk ve son sahne
    case 'pro': hideFade = 0; mute(); R.cam.init = false; R.fade = e.n === 2 ? 1 : 0; R.fadeT = 1; R.girl.scarf.init = R.girl.braid.init = false; R.girl.q = null; drop(null); break;
    case 'phold': au.hold(); buzz(12); break;
    case 'evdogrul': au.breath(true, 0.5); au.smp('kumas', 0.3); break;
    case 'evortu': au.can('ortu', 0.8) || au.smp('kumas', 0.6); buzz(8); break;
    case 'evdene': au.can('mandal', 0.7) || au.smp('zincir', 0.2, { rate: 1.2 }); buzz([10, 40, 14]); break;
    case 'evac': au.can('kapi', 0.7) || au.gate(true); break;
    case 'evcarp': au.can('carp', 0.35) || au.thud(0.5); break;
    case 'evgec': au.breath(true, 0.4); break;
    case 'prel': au.release(0.6); break;
    case 'evsoz': if (e.k === 'sofra') au.can('kase', 0.5); think(e.n === 1 ? { sofra: 'Sofra kurulmuş. Ekmek hâlâ sıcak.', cagir: 'Kimse var mı?', kapi: 'Kapı kilitli.' }[e.k] : { sofra: 'Sofra yine kurulmuş.', cagir: 'Kapı bu kez açık.' }[e.k] || '', 0, e.k === 'kapi'); break;
    case 'evfener': au.bowl(12, 0.1); au.can('feneral', 0.8) || au.smp('zincir', 0.14, { rate: 1.5 }); buzz(20); R.burst('spark', e.x, p.y - 40, 8, { v: 40, r: 0.9, life: 0.8, spread: 5 }); think('Üstünde adım yazıyor.', 0, true); break;
    case 'evdon': R.fade = 0; R.fadeT = 1; R.cam.init = false; R.girl.scarf.init = R.girl.braid.init = false; think(['Çıktım. Yine içerideyim.', 'Aynı kandil. Aynı sofra.', 'Demek dışarısı yokmuş.'][Math.min(2, e.n - 1)], 0, true); break;
    case 'pst': if (e.st === 'ev') think(e.n === 1 ? 'Üstümü örtmüşler.' : 'Aynı ev. Kandil hâlâ yanıyor.', 0, true); else if (e.st === 'cik') { drop(null); setTimeout(() => { hideFade = 1; }, 1500); setTimeout(() => { think('Dönüp baktım. Ev yoktu.', 0, true); }, 2300); } else if (e.st === 'son') { drop(null); mute(); au.song(false); [0, 7, 12, 19, 24].forEach((q, i) => au.bowl(q, 0.15, { at: 1 + i * 1.1 })); [[2600, 'Ev dediğim, bu değilmiş.'], [6600, 'Kandil güneşmiş. Sofra yeryüzü.'], [11200, 'Bütün yol onun evindeymişim.']].forEach(([at, m]) => setTimeout(() => sim.pro?.st === 'son' && think(m, 3800, true), at)); setTimeout(() => { if (sim.pro?.st === 'son') { R.fadeT = 0; hideFade = 1; } }, 16200); } break;
    case 'basla': hideFade = 0; R.fade = 0; hold1 = 1; wake(); R.fadeT = 0; title(); setTimeout(() => { au.gasp(); }, 4300); setTimeout(() => { card(CH[0], t(ASK[0])); hold1 = 0; }, 7600); break;
    // eğilme, vesvese, gaflet, arzu, kürsü, çağrı
    case 'egil': au.smp('kumas', 0.1); break;
    case 'bound': au.whisper(); au.lie(9); R.shake = 4; buzz([40, 30, 40]); setTimeout(() => { if (sim.p.bound) once('bound' + sim.cp, 'Dursan?'); }, 5200); break;
    case 'sigin': au.bowl(12, 0.16); au.bowl(19, 0.09, { at: 0.2 }); au.flutter(0); R.flash = 0.12; break;
    case 'vexilk': think('Cevap verdikçe çoğalıyorlar.', 0, true); vexT = 6; break;
    case 'dagit': au.flutter(0); au.bowl(12, 0.12); vexT = 0; for (let i = 0; i < 16; i++) R.burst('smoke', p.x + (i % 2 ? 1 : -1) * (10 + i * 3), p.y - 12 - (i % 5) * 7, 1, { v: 70, r: 1.5, life: 0.8, w: 8, spread: 6 }); if (e.ilk) once('vexgit', 'Eğilince sustular.'); break;
    // canlılar
    case 'dikti': au.smp('cim', 0.3, { rate: 0.7 }); au.bowl(7, 0.08); buzz(14); R.burst('dust', e.x, p.y, 8, { v: 34, r: 2, w: 16 }); if (e.soy === 'zeytin') once('dikti', 'Meyvesini görmeyecek biri de dikermiş.'); break;
    case 'filiz': au.smp('cim', 0.2); once('filiz', 'Bugün dikersem yarına yetişmez.'); break;
    case 'soktu': au.smp('cim', 0.3, { rate: 0.8 }); break;
    case 'buyur': if (e.soy === 'incir') setTimeout(() => once('yazili', 'Koca ağaç bu tozun içinde yazılıymış.'), 1500); if (!au.can('agac', 0.8)) { au.creak(); au.smp('kayis', 0.25, { rate: 0.6 }); } [0, 4, 7, 12].forEach((q, i) => au.bowl(q, 0.09, { at: 0.2 + i * 0.3 })); R.shake = 3; buzz([20, 60, 20, 60, 30]); break;
    case 'taskondu': if (!au.can('blok', 0.5, { i: e.i % 3 })) au.smp('tas', 0.34, { rate: 0.55 + (e.i % 3) * 0.06, lp: 2600 }); au.bowl([0, 3, 7, 10, 12][e.i % 5], 0.045); R.burst('dust', e.x, L.kopru.y + 8, 4, { v: 24, r: 1.6, w: 26 }); buzz(6); if (e.i === 12) once('tas', 'Bastığım her yere bir taş konmuş.'); break;
    case 'itti': au.smp('caba', 0.32); au.smp('zincir', 0.16, { rate: 0.6 }); buzz(18); break;
    case 'birakti': au.can('savrul', 0.35 + 0.6 * e.k) || au.hit('lowpass', 300, 1, 0.5 * e.k, 0.2, 0.6, { to: 120 }); au.smp('solver', 0.3 * e.k); buzz([14, 30, 30]); R.burst('dust', p.x + p.face * 6, p.y, 6, { v: 40, r: 1.8, spread: 3 }); R.girl.gust(p.face, 0.8 * e.k); break;
    case 'sonuna': au.creak(); au.smp('zor', 0.4); buzz(40); break;
    case 'degdi': au.can('blok', 0.5 + 0.5 * e.k, { rate: 0.8 }); au.thud(0.5 + 0.7 * e.k); au.smp('zincir', 0.5, { rate: 0.55 }); if (e.k > 0.6) au.smp('cakil', 0.5, { at: 0.15, rate: 0.6 }); R.shake = 2 + 7 * e.k; buzz(30 + 40 * e.k); R.burst('dust', e.x, e.y, 8 + 14 * e.k, { v: 40 + 70 * e.k, w: 20, r: 3 }); if (e.k > 0.6) R.burst('chip', e.x, e.y, 9, { v: 90, w: 14, life: 1.4 }); break;
    case 'yikildi': au.can('yikim', 1); au.thud(1.5); au.duck(0.25, 0.9); for (let i = 0; i < 5; i++) au.smp('tas', 0.6 - i * 0.08, { at: 0.03 + i * 0.09, rate: 0.5 + i * 0.05 }); au.smp('maden', 0.6, { rate: 0.5 }); au.smp('cakil', 0.5, { at: 0.35, rate: 0.6 }); R.shake = 12; buzz([90, 40, 60]); R.burst('dust', e.x, e.y, 34, { v: 130, w: 40, r: 4, spread: 3 }); R.burst('chip', e.x, e.y, 18, { v: 170, w: 30, life: 1.6 }); setTimeout(() => think('Beni ezen, yolumu açtı.', 0, true), 1500); break;
    case 'balikgel': au.can('balik', 0.5, { rate: 0.8, bus: au.air }); break;
    case 'baliktasi': au.can('balik', 0.8, { bus: au.air }); [0, 7, 12, 16].forEach((q, i) => au.bowl(q, 0.1, { at: i * 0.35 })); buzz(30); setTimeout(() => think('Çırpınınca kaçtı. Durunca taşıdı.', 0, true), 5200); break;
    case 'sinekgel': break;
    case 'kapti': R.shake = 4; if (!au.can('dur', 0.9)) { au.lever(); au.creak(); setTimeout(() => au.thud(0.9), 500); } think('Koca makine bir sineğe yenildi.', 0, true); break;
    case 'kacti': if (e.n === 4) once('kacti', 'Kovaladıkça uzaklaşıyor.'); break;
    case 'takildi': au.can('ag', 0.5, { rate: 1.3 }) || au.smp('kayis', 0.3, { rate: 1.5 }); break;
    case 'dustu': au.pick(3); break;
    case 'oturdu': au.plate(true); au.bowl(12, 0.16); buzz(30); R.shake = 2; break;
    case 'yirtildi': au.can('ag', 0.9) || au.smp('kayis', 0.3, { rate: 1.4 }); once('yirtildi', 'En ince ev, en çabuk yırtılanmış.'); break;
    case 'kacis': au.smp('fis', 0.12, { rate: 2 }); once('kacis', 'Ayak sesimden kaçtılar.'); break;
    case 'devecok': if (!au.can('cok', 0.9)) { au.smp('kumas', 0.4, { rate: 0.5 }); au.thud(0.5); } R.burst('dust', e.x, sim.L.deve.y, 16, { v: 40, w: 90, r: 3 }); break;
    case 'bindi': au.smp('kayis', 0.3); au.can('deve', 0.5, { at: 0.7 }); setTimeout(() => think('Ben eğildim, o çöktü.', 0, true), 900); break;
    case 'haber': au.smp('kumas', 0.2, { rate: 0.7 }); au.can('deve', 0.7); if (e.tur !== 'alcak') au.hit('bandpass', 300, 0.7, 0.5, 1.4, 3.2, { to: 900 }); break;
    case 'atti': au.gasp(); au.thud(0.7); buzz(80); R.shake = 5; once('atti', 'O ne yaptıysa ben yapmadım.'); break;
    case 'indi': au.can('deve', 0.45, { rate: 0.92 }); think('Canavar sandığım, beni taşıdı.', 0, true); break;
    case 'uyku': au.duck(0.25, 4); hiss('Uyu. Daha çok vakit var.'); break;
    case 'ayik': au.thud(0.3); R.flash = 0.2; break;
    case 'kapildi': au.bowl(19, 0.14); buzz(40); break;
    case 'yuksek': au.creak(); once('yuksek', 'Eğilince yükseldim.'); break;
    case 'dip': au.thud(0.6); once('dip', 'Baktıkça batıyorum.'); break;
    case 'eaten': au.roar(0.7); au.strike('bite'); R.burst('smoke', e.x, e.y - 16, 14, { v: 60, r: 3, life: 1.2, spread: 6 }); break;
    case 'cared': sv.cared = [...sim.cared]; keep(); if (e.kind === 'kus') { au.smp('kayis', 0.3); setTimeout(() => au.flutter(0.2), 350); R.free = { x: e.x, y: p.y - 6, t: 0 }; } else au.memory(); break;
    case 'cagri': au.call(e.i); R.callT = 0; break;
    case 'cevap': au.call(e.i, 0.6); sv.called = [...sim.called]; keep(); R.flash = 0.1; break;
    case 'beast': au.roar(1); R.shake = 6; buzz(60); break;
    case 'cling': au.hit('bandpass', 1500, 5, 0.4, 0.002, 0.3); for (let i = 0; i < 40; i++) setTimeout(() => sim.p.state === 'cling' && au.hit('bandpass', 2400 + (i % 2) * 900, 8, 0.16, 0.002, 0.05, { pan: i % 2 ? 0.4 : -0.4 }), 700 + i * 640); setTimeout(() => sim.p.state === 'cling' && think('Buranın sahibi! Duyuyor musun?', 0, true), 2200); break;
    case 'letgo': au.snap(); break;
    case 'lamp': au.bowl(24, 0.08); break;
    case 'lampoff': au.hit('highpass', 2600, 1, 0.4, 0.001, 0.25); R.burst('chip', e.x + 8, p.y - 6, 8, { v: 60, r: 1 }); setTimeout(() => { au.song(false); R.flash = 0.25; }, 1500); setTimeout(() => think('Canavar değillermiş. Fenerim küçükmüş.', 5200, true), 3600); break;
    case 'crack': au.smp('maden', 0.3, { rate: 1.3 }); au.hit('bandpass', 1100, 3, 0.3, 0.001, 0.12); au.hit('highpass', 2500, 1, 0.14, 0.001, 0.2); R.burst('dust', e.x, e.y + 10, 5, { v: 24, w: 30 }); break;
    case 'collapse': au.thud(0.7); au.smp('maden', 0.5, { rate: 0.7 }); au.smp('cakil', 0.3, { at: 0.2, rate: 0.7 }); au.hit('lowpass', 700, 0.7, 0.5, 0.01, 0.7, { to: 120 }); R.shake = 4; R.burst('dust', e.x, e.y + 6, 16, { v: 50, w: e.w, r: 3 }); R.burst('chip', e.x, e.y + 6, 10, { v: 60, w: e.w, life: 1.5 }); break;
    case 'doom': au.creak(); R.shake = 2; break;
    case 'doomhit': au.thud(1.5); au.smp('maden', 0.8, { rate: 0.5 }); au.duck(0.2, 1.2); R.shake = 14; R.burst('dust', e.x, p.y, 40, { v: 120, w: 330, r: 4, spread: 3 }); break;
    case 'creak': au.creak(); break;
    case 'snap': au.snap(); R.burst('chip', e.x, e.y, 8, { v: 70, r: 1.4, life: 1.4 }); break;
    case 'crsplash': au.splash(Math.min(1, e.v / 300)); R.poke(e.x, 60 + e.v * 0.4, 4); R.burst('drop', e.x, e.y, 16, { v: 60 + e.v * 0.4, w: 44, r: 1.9 }); break;
    case 'grab': au.rope?.(e.kind, 1); buzz(16); R.shake = 1; break;
    case 'letrope': au.rope?.('off', 0.6); break;
    case 'handsfull': once('dolu', 'İki elim de dolu.'); break;
    case 'put': au.put?.(); buzz(10); break;
    case 'stonehit': au.put?.(Math.min(1, e.v / 260)); R.burst('dust', e.x, p.y, 4, { v: 30, r: 2, spread: 3 }); break;
    case 'grip': if (e.demir) { au.smp('demir', 0.12, { rate: 0.7, lp: 1400 }); au.smp('zincir', 0.2, { rate: 0.7 }); } else au.rope?.('wood', 0.7); buzz(10); break;
    case 'slide': au.smp('cakil', 0.26, { rate: 0.7 }); break;
    case 'sikisti': au.can('carp', 0.55, { rate: 1.2 }); au.creak(); au.smp(e.tas ? 'tas' : 'kalas', 0.5, { at: 0.05, rate: 0.8 }); R.shake = 2.5; buzz(24); R.burst('dust', e.x, e.y - 10, 8, { v: 50, w: 26, r: 2.2 }); if (!e.tas) R.burst('chip', e.x, e.y - 30, 7, { v: 80, w: 22, life: 1.1 }); break;
    case 'kulak': au.can('aslan', 0.12, { rate: 1.25, lp: 900 }); break;
    case 'atla': au.roar(0.75); buzz(26); R.burst('dust', e.x - e.f * 30, sim.hunter.y, 9, { v: 70, w: 24, r: 2.6, spread: 2.6 }); break;
    case 'indi': au.thud(0.7); R.shake = 4; R.burst('dust', e.x, sim.hunter.y, 14, { v: 80, w: 60, r: 3, spread: 3 }); break;
    case 'kaydi': au.smp('cakil', 0.45, { rate: 0.6 }); break;
    case 'damla': think(['Güneş bir damlaya sığmış.', 'Kırılan damlaydı.', 'Işık damlanın değilmiş.', 'Hepsi aynı güneşi gösteriyor.', 'Bendeki ışık da onunmuş.'][e.n], 0, e.n !== 1); break;
    case 'yukal': au.smp('kumas', 0.5); au.smp('tahta', 0.3 + 0.12 * Math.max(0, e.n), { rate: 0.6 }); R.burst('dust', p.x, p.y, 6, { v: 34, w: 20, r: 2 }); buzz(12); if (e.n >= 0) think(['Bunu bırakamam.', 'Bunu da.', 'Evimi sırtımda götürürüm.'][e.n], 0, true); break;
    case 'yukzor': au.creak(); think('Taşıyamıyorum.', 0, true); break;
    case 'yukin': au.thud(0.7); au.smp('tahta', 0.6, { rate: 0.5 }); au.breath(false, 0.9); R.shake = 3; buzz(24); R.burst('dust', e.x, p.y, 10, { v: 40, w: 30, r: 2.2 }); if (e.on) au.bowl(7, 0.1, { at: 0.5 }); break;
    case 'yuksor': think('Gitmiyor. Arkamda bir şey kaldı.', 0, true); break;
    case 'yukhafif': think('Sal ikimizi de taşıyormuş.', 0, true); think('Baştan beri.'); au.bowl(12, 0.12); break;
    case 'yukcok': sv.yukol = (sv.yukol || 0) + 1; keep(); au.can('evcok', 0.8) || au.can('yikim', 0.5); au.smp('kalas', 0.7, { rate: 0.6 }); au.splash(0.9); R.shake = 7; buzz([60, 30, 80]); R.burst('chip', e.x, e.y, 16, { v: 130, w: 40, r: 1.4, life: 1.2 }); R.burst('drop', e.x, e.y + 8, 24, { v: 150, w: 50 }); break;
    case 'salvar': au.thud(0.5); au.smp('tahta', 0.4, { rate: 0.7 }); R.shake = 2.4; break;
    case 'salgit': think('İpi çeken kimdi?', 0, true); break;
    case 'yuz': think(['Annemin yüzü.', 'Baktıkça gidiyor.', 'Bakmayınca geliyor.', 'Gözleri ne renkti?', 'Yüzünü unuttum.', 'Kaybolmamış. Saklanmış.', 'Benim unuttuğumu unutmayan biri var.'][e.n], 0, e.n !== 2); if (e.n === 4) { au.sus(); mute(); think('Yüzünü unuttum.'); } if (e.n === 5) { au.can('nur', 0.8); [0, 7, 12, 19].forEach((q, i) => au.bowl(q, 0.12, { at: 0.2 + i * 0.4 })); buzz([20, 60, 20]); } break;
    case 'yuzgel': au.bowl(12, 0.07); break;
    case 'yuzson': au.bowl(1, 0.1); buzz(16); break;
    case 'damlaKop': au.smp('kabar', 0.2, { rate: 1.5 }); break;
    case 'damlaKir': au.can('damla', 0.8) || (au.bowl(24, 0.12), au.splash(0.3)); R.burst('drop', e.x, e.y, 16, { v: 95, r: 1.4, spread: 4, w: 5 }); R.burst('spark', e.x, e.y, 7, { v: 50, r: 0.9, life: 0.9, spread: 5 }); if (e.bas) { R.girl.wet = Math.max(R.girl.wet || 0, 0.4); buzz(14); } break;
    case 'damlaAc': au.can('nur', 0.9); [0, 7, 12, 16, 19, 24].forEach((q, i) => au.bowl(q, 0.13, { at: 0.2 + i * 0.35 })); R.flash = 0.12; buzz([20, 60, 20]); break;
    case 'snared': au.can('kapan', 1) || au.strike('bite'); au.roar(1); R.shake = 9; buzz(90); R.burst('dust', e.x, sim.hunter.y, 24, { v: 110, w: 60, r: 3, spread: 3 }); break;
    case 'tired': think('Nefes alıyor. Benim gibi.', 0, true); break;
    case 'freed': au.gate(true); au.song(false); sv.freed = R.freed = true; keep(); break;
    case 'liftstop': au.thud(0.35); break;
    case 'lever': au.lever?.(); if (!e.echo) buzz(24); R.shake = 1.2; break;
    case 'winch': au.winch?.(e); break;
    case 'pick': if (e.soy) once('cek' + e.soy, e.soy === 'incir' ? 'İncir çekirdeği. Toz kadar.' : 'Zeytin çekirdeği. Taş kadar katı.'); au.pick(e.n); buzz(14); R.burst('spark', e.x, p.y - 8, 10, { v: 70, r: 1.1, life: 0.7, spread: 5 }); break;
    case 'plate': au.plate(e.on); break;
    case 'gate': au.gate(e.open); if (!e.open) R.shake = 1.5; break;
    case 'echo': au.echo(); break;
    case 'echoyok': au.smp('kumas', 0.16, { rate: 0.7 }); for (let i = 0; i < 5; i++) R.burst('smoke', p.x, p.y - 6 - i * 7, 2, { v: 16, r: 1.9, life: 0.9, w: 9, spread: 3 }); break; // silüet burada tutunamaz, dağılır
    case 'echostay': au.bowl(7, 0.06); break;
    case 'graze': au.thud(0.6); au.breath(false, 1); buzz(80); R.shake = 6; R.burst('dust', e.x, p.y, 10, { v: 80, r: 2.6, spread: 3 }); R.girl.gust(e.d, 1.6); break;
    case 'whoosh': au.hit('bandpass', 420, 0.8, 0.4 * e.k, 0.1, 0.3, { to: 170, pan: e.d * 0.5 }); R.girl.gust(e.d, e.k); break;
    case 'regret': au.regret(); break;
    case 'shade': au.whisper(); break;
    case 'nefs': au.whisper(); au.duck(0.35, 1.6); au.smp('derinvur', 0.4, { rate: 0.55 }); break;
    case 'nefsbak': if (e.look) { au.smp('derinvur', 0.26, { rate: 0.8 }); au.duck(0.55, 0.4); } else au.smp('fis', 0.2, { rate: 0.7, pan: Math.sign(e.x - p.x) * 0.7 }); break;
    case 'butun': R.flash = 0.3; au.duck(0.1, 2.6); au.bowl(0, 0.24); au.bowl(7, 0.16, { at: 0.5 }); au.bowl(12, 0.12, { at: 1 }); for (let i = 0; i < 22; i++) R.burst('smoke', e.x, e.y - 4 - (i % 9) * 3, 1, { v: 20, r: 2.6, life: 1.6, w: 16, spread: 5 }); buzz(60); break;
    case 'drive': if (e.on) au.whisper(); break;
    case 'chain': if (e.act === 'lure') { au.bigBell(); R.shake = 2; } else { au.smp('zincir', 0.34, { rate: 0.75 }); au.thud(0.7); au.hit('lowpass', 300, 0.6, 0.6, 1, 2.4, { to: 900 }); R.shake = 5; } buzz(40); break;
    case 'fish': au.roar(0.6); au.splash(1.3); R.shake = 7; R.burst('drop', e.x, L.chase.y, 40, { v: 260, w: 90, r: 3 }); break;
    case 'fishcrash': au.thud(1.4); au.splash(1.6); R.shake = 9; R.burst('drop', e.x, L.chase.y, 50, { v: 300, w: 90, r: 3 }); break;
    case 'death': { const c = e.cause; if (!['shade', 'drown', 'vex'].includes(c)) R.girl.ragdoll(sim, c === 'ball' ? p.vx * 0.95 : c === 'trap' ? p.face * 150 : 0, c === 'ball' ? -200 : c === 'fish' ? -160 : c === 'crush' || c === 'press' ? 320 : 0); if (c === 'ball') { R.burst('dust', e.x, p.y - 18, 14, { v: 120, r: 2.4, spread: 5 }); } if (c === 'crush' || c === 'press') { R.burst('dust', e.x, p.y, 26, { v: 130, w: 50, r: 3.4, spread: 3 }); R.burst('chip', e.x, p.y - 4, 8, { v: 100, w: 40 }); } au.death(c); buzz(120); R.shake = e.cause === 'drown' ? 0 : 7; if (e.cause === 'drown' || e.cause === 'fish') R.burst('bubble', p.x, p.y - 26, 14, { v: 30, life: 1.8, w: 14 }); R.mine = { x: Math.round(e.x), t: T }; net.trace(e.x, e.y); break; }
    case 'spawn': hideFade = 0; R.fadeT = 1; R.fade = 0; R.cam.init = false; R.girl.scarf.init = R.girl.braid.init = false; break;
    case 'memory': au.memory(); sv.mem = [...sim.memories]; keep(); toast(`${sim.memories.size} / 5`, 2600); think(['Bir kayık. Suya varmadan önce bırakılmış.', 'Bir boncuk. Atkımla aynı renk.', 'Bir anahtar. Kapısına varmadan buldum.', 'Bir fotoğraf. Penceresinde kandil yanan bir ev.', 'Bir çıngırak. Kaybolan duyulsun diye.'][e.id], 0, true); break;
    case 'checkpoint': { const old = sv.cp < 0 ? 0 : L.checkpoints[sv.cp].ch, ch = L.checkpoints[e.i].ch; sv.cp = e.i; sv.best = Math.max(sv.best, e.i); keep(); sync().catch(() => {}); if (ch > old && ch === 6) au.siren(); if (ch > old && ch > 1) { au.song(false, ch - 1); mute(); R.pass(ch - 1); queue.push({ fn: () => { card(CH[ch - 1], t(ASK[ch - 1])); }, d: 5.2 }); think(ITIRAF[ch - 1], 4200); } break; }
    case 'finale': au.bigBell(); break;
    case 'sky': if (e.to >= 0 && e.to < 3) au.light(e.to); if (e.from >= 0 && e.from < 3) au.set(e.from);
      if (e.to >= 0 && e.to < 3) isik(['Bir ışık. Evin sahibi bu olmalı.', 'Bu daha parlak. Aradığım bu.', 'Bu hepsinden büyük. Bu batmaz.'][e.to], 900); else if (e.from === 0) isik('Battı.', 200); else if (e.from === 1) isik('O da battı.', 200); else if (e.from === 2) { au.song(false); R.shake = 0; isik('Batanları sevemedim.', 1500); setTimeout(() => sim.gok.st === 'gece' && think('Aradığım bunlar değilmiş.', 0), 1700); } else if (e.to === 3) { au.bowl(24, 0.08); isik('Batmayan biri olmalı.', 1600); } break;
    case 'belly': au.death('fish'); R.flash = 0; R.fade = 0; buzz(200); seen.delete('b1'); seen.delete('b2'); seen.delete('b3'); setTimeout(() => sim.belly && hiss('Çırpın! Daha hızlı!'), 3600); break;
    case 'tasiniyor': au.bowl(0, 0.1); once('b4', 'Yutan değilmiş. Taşıyanmış.', 3200); break;
    case 'kandil': [0, 7, 12, 16].forEach((q, i) => au.bowl(q, 0.1, { at: i * 0.9 })); break;
    case 'bellyout': R.flash = 1; R.cam.init = false; R.girl.scarf.init = R.girl.braid.init = false; au.release(1); au.song(false); setTimeout(() => think('Kimse yoktu. Yine de biri beni duydu.', 5000, true), 1200); break;
    case 'loop': R.shift(e.dx); if (e.n === 1) think('Yürüdüm, aynı yere vardım.', 4000, true); break;
    // buldum sanmak
    case 'san': drop(null); mute(); think(['', 'Buldum. Sahibi benmişim.', 'Demek sahibi yokmuş.'][e.k], 3400, true); if (e.k === 1) R.flash = 0.35; if (e.k === 2) au.duck(0.12, 40); break;
    case 'sansoz': think('Alkışlanan benmişim.', 0, true); break;
    case 'yuvaGir': drop(null); mute(); au.child(0.62); think('Buldum. Burası kendi evim.', 3000, true); break;
    case 'yuvaIp': au.sus(); au.can('iplik', 0.7) || au.can('ag', 0.6); au.can('ag', 0.5, { at: 0.5, rate: 1.2 }); think('Bu duvarlar ipliktenmiş.', 0, true); R.girl.gust(-1, 0.6); buzz(20); break;
    case 'yuvaGicir': au.creak(); au.smp('gicirti', 0.5, { rate: 0.6, pan: (e.x - p.x) / 300 }); break;
    case 'yuvaKiris': au.thud(1); au.smp('kalas', 0.5, { rate: 0.6 }); if (!e.i) au.can('evcok', 0.9); R.shake = 7; buzz(50); R.burst('dust', e.x, e.y, 16, { v: 90, w: 60, r: 3, spread: 3 }); break;
    case 'yuvaCok': au.can('evcok', 1, { rate: 0.85 }) || au.can('yikim', 0.9); R.shake = 11; buzz([80, 40, 60]); R.burst('dust', e.x, e.y, 40, { v: 120, w: 280, r: 4.4, spread: 3, life: 2.2 }); break;
    case 'yuvaYikik': think('Sığındığım ev beni tutamadı.', 0); break;
    case 'isikvur': au.can('isikvur', 0.9) || au.thud(0.8); R.flash = 0.2; buzz(20); mute(); break;
    case 'alkisbas': au.sus?.(); break;
    case 'cozul': au.can('blok', 0.8, { rate: 0.7 }) || au.thud(1); R.shake = 6; buzz([40, 30, 40]); R.burst('dust', e.x, e.y + 12, 26, { v: 60, w: e.w, r: 2.6, spread: 3 }); break;
    case 'kokler': au.can('kokler', 1) || au.can('agac', 0.9); R.shake = 4; buzz(30); break;
    case 'zeminindi': au.thud(0.4); R.burst('dust', e.x, e.y, 14, { v: 30, w: 150, r: 2.4 }); if (e.on) { think('Düştüm sandım.', 0, true); setTimeout(() => { if (!sim.dead) think('İndirilmişim.', 0, true); }, 3400); } break;
    case 'alkis': if (au.canB && au.varMi?.('alkis')) break; for (let i = 0; i < 2; i++) au.hit('bandpass', 800 + Math.random() * 1100, 1.4, (0.05 + Math.random() * 0.13) * e.v, 0.001, 0.05, { pan: Math.random() * 1.8 - 0.9, at: Math.random() * 0.05 }); break;
    case 'dondu': au.duck(0.03, 3); setTimeout(() => { if (!sim.dead) think('Alkışlayan da benmişim.', 0, true); }, 1300); break;
    case 'baktilar': au.smp('derinvur', 0.6, { rate: 0.5 }); au.whisper(); R.shake = 3; buzz(60); break;
    case 'kos': au.roar(0.8); au.flood(); R.shake = 6; buzz([60, 40, 60]); break;
    case 'dagildi': once('kuculdu', 'Alkıştan uzaklaştıkça küçüldü.'); for (let i = 0; i < 26; i++) R.burst('smoke', e.x + i * 6 - 60, p.y - 6 - (i % 8) * 5, 1, { v: 26, r: 3, life: 1.7, w: 20, spread: 5 }); au.smp('fis', 0.3, { rate: 0.6 }); au.breath(false, 1); break;
    case 'nefesin': au.breath(false, 1); au.bowl(0, 0.08); think('Ben durdum. Nefesim durmadı.', 0, true); break;
    case 'sanbit': R.fadeT = 1; if (e.k === 2) { au.bowl(7, 0.1); setTimeout(() => { if (!sim.dead) think('Demek onu biri veriyor.', 0, true); }, 700); } if (e.k === 2) au.gasp(); break;
    // gece
    case 'sondu': au.set(e.i); if (e.i === 2) setTimeout(() => hiss('Koş! Batmadan yetişirsin!'), 900); break;
    case 'nur': au.breath(true, 0.4); [0, 7, 12, 16].forEach((q, i) => au.bowl(q, 0.1, { at: i * 0.42 })); break;
    case 'sabah': au.song(false); [0, 7, 12, 19].forEach((q, i) => au.bowl(q, 0.16, { at: i * 0.3 })); setTimeout(() => think('Aradığım ışıkla arıyormuşum.', 5200, true), 2600); break;
    case 'loopopen': au.goatBell(60, -0.5, true); au.memory(); break;
    case 'end': finish(); break;
  }
}
const isikS = new Set(), isik = (m, ms) => { if (isikS.has(m)) return; setTimeout(() => { if (sim.dead || sim.p.x < L.sky.x0 - 80 || sim.p.x > L.sky.x1 + 200) return; isikS.add(m); think(m, 0, true); }, ms); };
const EP = 1.12;
function finish() {
  mode = 'end'; hideFade = 0; $('#touch').hidden = $('#pad').hidden = $('#b-pause').hidden = true; drop(null); R.fade = 0; R.fadeT = 0; sv.done = true; sv.intro = false; sv.best = maxCp; keep(); sync().catch(() => {}); mute();
  { R.draw(); const E = L.pro, v = R.view(), k = Object.assign(document.createElement('canvas'), { width: R.a.width, height: R.a.height }); k.getContext('2d').drawImage(R.a, 0, 0); epiGec = { k, x: (E.masa + 60 - R.vx) / v.w, y: (E.y - 270 - R.vy) / v.h }; R.fade = R.fadeT = 1; }
  epi = new Epilogue(R, sim.memories, net.world.recent, { gecis: epiGec, cared: sim.cared, called: sim.called, freed: sv.freed }); const mine = epi, at = (t, f) => setTimeout(() => epi === mine && f(), t * EP * 1000), tell = (t, m, d) => { at(t, () => { say(m); au.speak(m); }); at(t + d, () => say('')); };
  au.get('son').catch(() => {}); at(0.8, () => au.old(true)); at(2, () => au.song(true)); tell(3.4, 'Kapı kapı sahibini aradım.', 5.6); at(11, () => { R.fadeT = 1; }); at(16, () => au.old(false)); tell(20, 'Ekmeği gördüm. Göndereni sormadım.', 4.6); at(26, () => au.old(true));
  for (let i = 0; i < 5; i++) at(29.5 + i * 1.5, () => { epi.lit = i + 1; au.bowl(12 - i, 0.1); }); at(30, () => au.call(4, 1)); tell(29, 'Göl uzundu. Saçlarım ağardı.', 5.4); tell(38, 'Hep misafirmişim.', 4.6);
  at(44, () => { epi.ask = true; }); at(49, () => { if (!epi.bowed) { drop('bow'); } }); at(84, () => bow());
}
// Son hareket oyuncunundur: eğilir, cevap verir, nefesini bırakır
function bow() {
  if (!epi || epi.bowed) return; epi.bowed = true; drop(null); const mine = epi, at = (t, f) => setTimeout(() => epi === mine && f(), t * 1000), tell = (t, m, d) => { at(t, () => { say(m); au.speak(m); }); at(t + d, () => say('')); };
  tell(5, 'Allah’ım, buradayım.', 5.6); at(12, () => { epi.last = epi.t; au.old(false, 1.3); }); at(12.6, () => au.son());
  // Oyunun ilk sorusu bir kez daha sorulur. Bu kez cevabı vardır
  const ay = $('#ayet'), kat = (n) => ay.children[n].classList.add('show'); at(17, () => { ay.hidden = false; void ay.offsetWidth; kat(0); }); at(23.4, () => ay.children[0].classList.remove('show')); at(25, () => { ay.classList.add('on'); epi.sessiz = true; }); at(26.4, () => kat(1)); at(31, () => kat(2)); at(34.5, () => kat(3));
  at(47, () => { for (const q of ay.children) q.classList.remove('show'); ay.classList.remove('on'); }); at(50.5, () => { ay.hidden = true; }); at(52, () => { $('#end').hidden = false; });
}
// Nefesini bırakırken duymak isteyeceği sözler
const AYET = [['Secde, 9', 'Ona kendi ruhundan üfledi.'], ['Kâf, 16', 'Biz ona şah damarından daha yakınız.'], ['Enbiyâ, 87', 'Karanlıklar içinde seslendi: Senden başka ilah yoktur.'], ['Duhâ, 3', 'Rabbin seni bırakmadı, sana darılmadı da.'], ['Hadîd, 4', 'Nerede olursanız olun, O sizinle beraberdir.'], ['Zümer, 53', 'Allah’ın rahmetinden ümidinizi kesmeyin.'], ['Ra’d, 28', 'Kalpler ancak Allah’ı anmakla huzur bulur.'], ['Fecr, 27 ve 28', 'Ey huzura ermiş nefis! Rabbine dön.']];
// Jenerik: kayık uzaklaşırken yazılar bir bir gelir, sonunda ad bütün harfleriyle döner. Dokununca atlanır
function jenerik(word) {
  const mine = epi, d = $('#cred'), id = [], at = (t, f) => id.push(setTimeout(() => epi === mine && f(), t * 1000));
  const end = () => { id.forEach(clearTimeout); au.sonBit(); d.classList.remove('show'); removeEventListener('keydown', skip); setTimeout(() => { d.hidden = true; if (epi !== mine) return; $('#fin').hidden = false; $('#fin-stats').textContent = `${sim.memories.size} / 5 ${dil.ad === 'en' ? 'memories' : 'anı'}. ` + (net.world.lights > 1 ? dil.ad === 'en' ? `With yours, ${sayi(net.world.lights)} lanterns are on the water.` : `Suda seninle birlikte ${sayi(net.world.lights)} fener var.` : t('Suda ilk fener senin.')); }, 1400); };
  let nefTut = false; const skip = (e) => { if (!e.repeat && !nefTut) end(); }, page = (s0, small, big, dur) => { at(s0, () => { d.children[0].textContent = t(small); d.children[1].textContent = t(big); d.classList.add('show'); }); at(s0 + dur, () => d.classList.remove('show')); };
  d.hidden = false; d.style.pointerEvents = d.style.background = ''; au.sonBit(); at(1.4, () => au.son()); at(85.6, () => au.sonKis(0.34));  page(0.6, '', 'Bir Numan AK oyunu', 5); at(1.8, () => au.speak('Bir Numan Ak oyunu.', { gain: 0.95, far: 0.1 }));
  page(7.6, 'Sesler ve müzik', 'ElevenLabs ile üretildi', 4); page(13.4, 'Doğa sesleri', 'Kenney ve OpenGameArt gönüllüleri', 4); page(19.2, 'Bu fener', word, 4.2); AYET.forEach(([k, m], i) => { page(25.6 + i * 7, k, m, 6); at(26.5 + i * 7, () => au.speak(m, { gain: 0.9 })); });
  at(82.4, sonNefes);
  // Son nefes: bu kez sonuna kadar tutulur ve bırakması söylenir. Bırakınca göl aydınlanır, söz uzaklaşarak yinelenir
  function sonNefes() {
    let k = 0, tut = 0, bos = 0, st = 0, bek = 0, kalp = 0; const yaz = (m) => { d.children[0].textContent = ''; d.children[1].textContent = t(m); d.classList.add('show'); }; nefTut = true; yaz('Son bir kez, nefesini tut.'); drop('sonnefes'); au.sonKis(0.5);
    mine.nefes = (dt) => {
      const i = inp.read(), h = !!(i.hold || i.jump || i.act || mine.press);
      if (st === 0) {
        if (h) { if (!tut) { tut = 1; au.breath(true, 1); drop(null); } k = Math.min(1, k + dt / 6.5); if (k > 0.12) d.classList.remove('show'); if ((kalp -= dt) < 0) { kalp = 0.95 - 0.35 * k; au.thud(0.1 + 0.25 * k); if (k > 0.5) buzz(12); } } else { if (tut) { tut = 0; au.breath(false, 0.5); yaz('Son bir kez, nefesini tut.'); drop('sonnefes'); } k = Math.max(0, k - dt * 0.6); bos += dt; }
        mine.nef = k; if (k >= 1 || bos > 28) { st = 1; drop(null); yaz('Artık nefesini bırakabilirsin.'); au.speak('Artık nefesini bırakabilirsin.', { gain: 0.9 }); }
      } else { bek += dt; if ((!h && bek > 0.4) || bek > 15) { mine.nefes = null; mine.ver = mine.t; au.breath(false, 1.4); au.bowl(0, 0.16); au.bowl(7, 0.12, { at: 0.4 }); au.bowl(12, 0.1, { at: 0.9 }); buzz(40); au.sonKis(0.3);
        for (let n = 0; n < 7; n++) at(1.8 + n * 2.3, () => au.yanki('Ey huzura ermiş nefis! Rabbine dön.', n)); at(5, () => d.classList.remove('show')); page(6.4, '', 'Ey huzura ermiş nefis! Rabbine dön.', 8); at(17, () => { R.fadeT = 0; au.sonBit(); }); page(22.6, '', 'Bu sabah sofranı kim kurdu?', 6.4); at(23.4, () => au.speak('Bu sabah sofranı kim kurdu?', { gain: 0.85 })); at(31, end); } }
    };
  }
  d.onclick = () => { if (!nefTut) end(); }; addEventListener('keydown', skip);
}
WORDS.forEach((w, i) => $('#words').append(el('button', { textContent: w, onclick: async () => {
  $('#end').hidden = true; epi.place(); au.bowl(12, 0.2); au.bowl(19, 0.1, { at: 0.3 }); au.splash(0.25); const r = await net.light(i); if (r) net.world.lights = r.lights;
  setTimeout(() => epi && jenerik(w), 6000 * EP);
} })));

topla($('#ui')); dilSec(dil.ad);

// ── Dünyaya yazılan tek öğretici: başlığın kendisi
let shown = null;
function drop(kind) {
  if (kind === shown) return; shown = kind; const d = $('#drop'); d.classList.toggle('show', !!kind); $('#b-hold').classList.toggle('call', kind === 'hold' || kind === 'swim' || kind === 'finale');
  if (!kind) return; d.classList.add('small');
  const key = inp.isTouch ? (sv.btn ? 'Nefes düğmesini' : 'Ekranın sağ yarısını') : 'Shift tuşunu', how =
    kind === 'hold' ? `${key} basılı tut` : kind === 'swim' ? 'Nefesini tut, su gelsin. Yüz.' : kind === 'finale' ? 'Nefesini tut' : kind === 'grab' ? (inp.isTouch ? (sv.btn ? 'El düğmesiyle al, bırak ya da tutup çek.' : 'Sağa dokun: al, bırak. Kulba yakınken basılı tutup sürükle: çek.') : 'E ile al, bırak ya da basılı tutup çek.') : kind === 'climb' ? (inp.isTouch ? (sv.btn ? 'Zıpla ve tutun. Sol kolu yukarı it, tırman.' : 'Yukarı kaydırıp tutun. Solda yukarı sürükle, tırman.') : 'Zıpla ve tutun. Yukarı tuşuyla tırman, boşlukla atla.') : kind === 'bow' ? (inp.isTouch ? 'Dokun ve basılı tut, eğil.' : 'Aşağı tuşunu basılı tut, eğil.') : kind === 'egil' ? (inp.isTouch ? 'Solda aşağı sürükle, eğil.' : 'Aşağı tuşunu basılı tut, eğil.') : kind === 'hide' ? `${key} basılı tut` : kind === 'sonnefes' ? (inp.isTouch ? 'Dokun ve basılı tut.' : 'Shift tuşunu basılı tut.') : kind === 'sofra' ? 'Sofranın yanına git.' : kind === 'sofraegil' ? (inp.isTouch ? 'Solda aşağı sürükle, eğil ve öyle kal.' : 'Aşağı tuşunu basılı tut, eğil ve öyle kal.') : kind === 'bin' ? (inp.isTouch ? (sv.btn ? 'El düğmesiyle bin.' : 'Sağa dokun, bin.') : 'E ile bin.') : kind === 'indir' ? (inp.isTouch ? 'Solda aşağı sürükle ve tut. Yükü indir.' : 'Dur, aşağı tuşunu basılı tut. Yükü indir.') : kind === 'walk' ? (inp.isTouch ? 'Solda sağa sürükle.' : 'Ok tuşlarıyla yürü.') : 'Yürü'; $('#drop-how').textContent = t(how);
}
let cardT; function card(a, b) { const c = $('#card'); c.replaceChildren(el('b', { textContent: a }), el('span', { textContent: b })); c.classList.add('show'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('show'), 6000); }
let slideT = 0, hold0 = 0, near = null;
const NEAR = { al: 'Al', dik: 'Dik', birak: 'Bırak', kol: 'Çek', tut: 'Tut', fener: 'Bırak', coz: 'Çöz', bin: 'Bin' };
function act() { const n = sim.near; if (n === near) return; near = n; inp.near = n; const b = $('#b-act'); b.classList.toggle('off', !n); b.querySelector('span').textContent = t(NEAR[n] || 'El'); }
function guide(dt) {
  if (T < titleT) return;
  if (sim.pro) { const q = sim.pro, E = L.pro, x = sim.p.x; act(); if (q.st !== 'ev') return drop(null); evT = Math.abs(sim.p.vx) < 10 ? evT + dt : 0; return drop(q.n === 1 ? (Math.abs(x - E.yatak) < 40 && q.t > 1.5 ? 'walk' : sim.near === 'al' ? 'grab' : q.fener && !sim.past && x > E.fener - 60 ? 'hold' : null) : (q.loops > 0 || q.t > 16) && !sim.p.low ? (Math.abs(x - E.masa) < 90 ? (evT > 0.5 ? 'sofraegil' : null) : q.loops > 0 ? 'sofra' : null) : null); }
  if (vexT > 0 && !sim.p.low) { vexT -= dt; act(); return drop('egil'); }
  // vicdan: yalnız durana sorar
  stT = sim.p.ground && Math.abs(sim.p.vx) < 5 && !sim.past && !sim.dead && !cur && clk > hear ? stT + dt : 0; if (stT > 1.9) { const z = L.quiet.findIndex((q) => sim.p.x > q.x0 && sim.p.x < q.x1); if (z >= 0) once('v' + z, L.quiet[z].text); }
  const d = $('#drop'); 
  L.sofralar.forEach((q, i) => { if (q.text && Math.abs(sim.p.x - q.x) < 70 && Math.abs(sim.p.y - q.y) < 60) once('sofra' + i, q.text); });
  L.thoughts.forEach((q, i) => { if (q.text && sim.p.x > q.x && sim.p.x < q.x + 260) once('t' + i, q.text); });
  if (sim.belly) { const b = sim.belly; drop(b.t > 4 && b.still < 1.6 ? 'hold' : null); if (b.t > 1.8) once('b1', 'Üç karanlık. Gece, deniz, balığın karnı.', 3600); if (b.strug > 7) once('b2', 'Dursan?', 3000); return; }
  if (sim.finale || sim.san) return drop(null);
  if (sim.yk?.zor && sim.yk.st === 'sirt' && sim.yk.agir > 0.74 && sv.yukol > 0 && !sim.dead) { act(); return drop('indir'); } // ilk seferinde kendi bulsun, bir kez battıysa söyle
  if (sim.near === 'bin' && !sim.dead) { act(); return drop('bin'); }
  act(); const h = L.hints.find((q) => sim.p.x > q.x0 && sim.p.x < q.x1); drop(h && !sim.past && !sim.dead && sim.p.ground ? h.kind : null);
}

// ── Döngü: sabit adımlı benzetim, serbest çizim
function frame(now) {
  requestAnimationFrame(frame);
  const raw = last ? (now - last) / 1000 : 1 / 60; last = now; const dt = Math.min(0.05, raw); T += dt;
  if (epi) { if (epi.ask && !epi.bowed) { const i = inp.read(); epi.k = i.y > 0.45 || i.hold || i.act || epi.press ? (epi.k || 0) + dt : Math.max(0, (epi.k || 0) - dt * 2); if (epi.k > 1.1) bow(); } epi.nefes?.(dt); if (!epi) return; epi.draw(dt / EP, T); au.on && au.update(sim, dt, 4, true); return; }
  if (mode === 'play') {
    const i = inp.read(); const pace = flow(dt); voice(dt); acc += dt * pace;
    if (acc >= K.DT) inp.done(); while (acc >= K.DT) { sim.step(i); acc -= K.DT; if (sim.events.length) { const ev = sim.events.splice(0); ev.forEach(onEvent); } if (sim.ended) break; }
    if (epi) return; guide(dt);
    if (R.girl.steps) { R.girl.steps = 0; au.step(sim.p.look, sim.p.wet); if (sim.p.wet > 3) R.burst('drop', sim.p.x, sim.p.y - sim.p.wet, 4, { v: 55 }); else if (Math.random() < 0.4) R.burst('dust', sim.p.x, sim.p.y, 1, { v: 16, r: 2 }); }
    if (sim.p.slide && !sim.dead) { slideT -= dt; if (slideT < 0) { slideT = 0.07; R.burst('dust', sim.p.x - sim.p.face * 4, sim.p.y, 1, { v: 30, r: 2.3, spread: 3, w: 12 }); if (Math.random() < 0.35) R.burst('chip', sim.p.x, sim.p.y - 2, 1, { v: 60, r: 0.9, life: 0.9 }); if (Math.random() < 0.6) au.smp('cakil', 0.13, { rate: 0.5 + Math.random() * 0.3, lp: 2600 }); } }
    if (inp.isTouch) { const k = sim.breath / sim.maxBreath; $('#gauge').style.strokeDashoffset = 100 - k * 100; $('#b-hold').classList.toggle('low', k < 0.3); $('#gauge2').style.strokeDashoffset = 100 - k * 100; $('#ring').classList.toggle('low', k < 0.3); }
  }
  breathTick(dt); if (mode === 'play' && epi) return;
  R.fadeT = mode === 'intro' || hideFade || (T < titleT - 3.1) ? 0 : sim.sleep > 2.4 ? 0 : sim.san?.k === 2 && sim.san.t > 1.6 ? 0.5 : mode === 'play' && sim.dead ? (sim.dead > DUR[sim.cause] - 0.75 ? 0 : 1) : 1;
  R.update(mode === 'pause' ? 0.0001 : dt * (mode === 'play' ? (sim.pro ? 0.92 : K.PACE * focus) * sv.flow * hush() : 1), T); R.draw();
  au.update(sim, dt, L.chapters[chIndex()].th, mode !== 'play' && !(mode === 'title' && (mh.on || mh.auto)));
  // yavaş cihazlarda çözünürlüğü kendiliğinden düşür
  if (raw < 0.2 && mode === 'play' && !document.hidden && !kare.kilit) {
    kare.push(raw); if (kare.length >= 48) {
      const o = kare.sort((a, b) => a - b)[30]; kare.length = 0; if (kare.once && o > kare.once.o * 0.95) { R.q = kare.once.q; R.resize(); kare.kilit = true; sv.q = +R.q.toFixed(3); keep(); return; } // küçültmek işe yaramadıysa sorun çözünürlük değildir (pil tasarrufu gibi): geri al, bir daha deneme
      kare.once = null; if (o > 0.0205 && R.q > 0.5) { if (++agir > 1) { agir = 0; kare.once = { o, q: R.q }; R.q = Math.max(0.5, R.q * (o > 0.03 ? 0.76 : 0.87)); R.resize(); sv.q = +R.q.toFixed(3); keep(); } } else agir = 0;
    }
  }
}
net.onLive = (m) => { if (m.k === 'trace') { if (Math.abs(m.x - (R.mine?.x ?? 1e9)) < 3 && T - R.mine.t < 6) return; R.traces.push([m.x, m.y]); if (R.traces.length > 700) R.traces.shift(); } if (m.k === 'light') { net.world.lights = m.n; net.world.recent.push(m.w); if (epi) epi.add(m.w); else { count(); if (mode === 'play' && !sim.dead) toast(dil.ad === 'en' ? `Someone set a lantern on the water: ${t(WORDS[m.w])}` : `Biri suya bir fener bıraktı: ${WORDS[m.w]}`); } } };
net.init().then(() => { R.traces = (net.world.traces).filter((q, i, a) => a.findIndex((o) => Math.abs(o[0] - q[0]) < 26) === i); count(); if (mode === 'title' && $('#sub').hidden && !$('#menu').hidden && !mh.on) menu(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 5000);
document.fonts?.load?.('600 19px "Alumni Sans"', 'Aağşıİ'); document.fonts?.load?.('400 19px "Alumni Sans"', 'Aağşıİ');
menu(); requestAnimationFrame(frame);
if (location.hash === '#deneme') window.oyun = { onEvent, get sim() { return sim; }, R, begin, sv, L, finish, jenerik, au, inp, get mode() { return mode; }, get epi() { return epi; } };
