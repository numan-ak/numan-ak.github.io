// Bölümler: su çekildikçe ortaya çıkan batık yamaç. Ulaşılmamış bölümler hâlâ su altındadır.
import { rng, person, lantern, wreck, house, minaret, hoard, catfish, arches, crowd, frame, head, poplar, line, disc } from './art.js';
import { dil, t } from './dil.js';
const TAU = Math.PI * 2, HUE = [['#9db0ae', '#dfe9e4'], ['#8d9d9c', '#ffd29b'], ['#a89a78', '#ffe9a8'], ['#667b7f', '#a9c0c0'], ['#8890a8', '#e6ecff'], ['#83857f', '#ffb87a'], ['#6f7d6c', '#dfe8c4'], ['#ccd3d2', '#ffffff'], ['#6d5659', '#ffb79a'], ['#d8cfb8', '#fffaf0']];
const ART = [
  (c, w, y) => { wreck(c, w * 0.62, y); poplar(c, w * 0.88, y, 96, rng(4), true); },
  (c, w, y) => { house(c, w * 0.52, y, 92, 66, rng(8), { half: true, win: () => 'rgba(255,214,140,.9)' }); minaret(c, w * 0.86, y, 128, 8); },
  (c, w, y) => { hoard(c, w * 0.68, y, rng(3)); lantern(c, w * 0.68, y - 88, 46, '255,206,110'); },
  (c, w, y) => { catfish(c, w * 0.72, y - 50, 1.2, { scale: 0.72, dir: -1, mouth: 0.5 }); },
  (c, w, y) => { arches(c, w * 0.42, y, w * 0.56, 112, 3); },
  (c, w, y) => { for (const [x, r] of [[0.6, 42], [0.79, 27], [0.91, 17]]) { const X = w * x, Y = y - r * 0.8; c.lineWidth = r * 0.24; c.beginPath(); c.arc(X, Y, r * 0.8, 0, TAU); c.stroke(); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; line(c, r * 0.17, X + Math.cos(a) * r * 0.8, Y + Math.sin(a) * r * 0.8, X + Math.cos(a) * r * 1.08, Y + Math.sin(a) * r * 1.08); line(c, r * 0.07, X, Y, X + Math.cos(a) * r * 0.8, Y + Math.sin(a) * r * 0.8); } } },
  (c, w, y) => { head(c, w * 0.58, y, 104); c.save(); c.translate(w * 0.58 + 128, y); c.scale(-1, 1); head(c, 0, 0, 96); c.restore(); },
  (c, w, y) => { frame(c, w * 0.58, y, 1); c.fillRect(w * 0.73, y - 38, 40, 38); c.setLineDash([4, 4]); c.lineWidth = 1.5; c.strokeRect(w * 0.87, y - 38, 40, 38); c.setLineDash([]); },
  (c, w, y) => { head(c, w * 0.72, y, 122); },
  (c, w, y) => { c.fillRect(w * 0.62, y - 136, 62, 140); c.beginPath(); c.moveTo(w * 0.62 - 6, y - 134); c.lineTo(w * 0.62 + 31, y - 172); c.lineTo(w * 0.62 + 68, y - 134); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; disc(c, w * 0.62 + 31, y - 106, 19); c.restore(); line(c, 3, w * 0.62 + 31, y - 106, w * 0.62 + 31, y - 120); line(c, 3, w * 0.62 + 31, y - 106, w * 0.62 + 41, y - 101); },
];
export function depths(root, o) {
  const H = 172, el = (tag, p = {}, ...k) => { const n = Object.assign(document.createElement(tag), p); if (p.textContent) n.textContent = t(p.textContent); n.append(...k); return n; };
  const open = o.cps.map((cp) => o.done || cp <= o.best), reach = Math.max(1, open.filter(Boolean).length), box = el('div', { className: 'depth' });
  root.append(el('h2', { textContent: 'Su çekildikçe' }), el('p', { className: 'lead', textContent: dil.ad === 'en' ? `${o.mem.size} / 5 memories found.` : `${o.mem.size} / 5 anı bulundu.` }), box);
  o.names.forEach((name, i) => {
    const cv = el('canvas'), b = el('button', { className: 'floor' + (open[i] ? '' : ' under') + (i === o.now ? ' here' : ''), disabled: !open[i], onclick: () => o.go(o.cps[i]) }, cv, el('span', { className: 'nm' }, el('b', { textContent: open[i] ? name : 'Su altında' }), el('small', { textContent: open[i] ? o.asks[i] : '' }), el('small', { className: 'cv', textContent: open[i] ? o.conf[i] : '' })));
    b.style.setProperty('--h', `${H}px`); b.setAttribute('aria-label', dil.ad === 'en' ? open[i] ? `Chapter ${i + 1}, ${t(name)}` : `Chapter ${i + 1} is still under water` : open[i] ? `${i + 1}. bölüm, ${name}` : `${i + 1}. bölüm henüz su altında`); box.append(b);
    requestAnimationFrame(() => paint(cv, i));
  });
  const wave = 'M0 9' + Array.from({ length: 24 }, (_, i) => `q12.5 ${i % 2 ? 9 : -9} 25 0`).join('') + 'V20H0z';
  const water = el('div', { className: 'sea', innerHTML: `<svg viewBox="0 0 600 20" preserveAspectRatio="none" aria-hidden="true"><path d="${wave}"/></svg>` }); box.append(water);
  water.style.top = o.calm ? `${reach * H}px` : '0px'; if (!o.calm) setTimeout(() => { water.style.top = `${reach * H}px`; }, 260);
  if (reach >= o.names.length) water.classList.add('gone');
  setTimeout(() => box.children[o.now]?.scrollIntoView?.({ block: 'center', behavior: o.calm ? 'auto' : 'smooth' }), 500);
  function paint(cv, i) {
    const w = cv.clientWidth || 600, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = H * d; const c = cv.getContext('2d'), r = rng(i * 7 + 2), y = H - 24, g = c.createLinearGradient(0, 0, 0, H), [a, l] = HUE[i];
    c.scale(d, d); g.addColorStop(0, i ? HUE[i - 1][0] : '#2b3a40'); g.addColorStop(1, a); c.fillStyle = g; c.fillRect(0, 0, w, H);
    const q = c.createRadialGradient(w * 0.7, H * 0.4, 0, w * 0.7, H * 0.4, w * 0.4); q.addColorStop(0, l); q.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = 0.62; c.fillStyle = q; c.fillRect(0, 0, w, H); c.globalAlpha = 1;
    // önce siluet ayrı katmanda çizilir ki oyuklar arka planı göstersin
    const o2 = document.createElement('canvas'); o2.width = cv.width; o2.height = cv.height; const k = o2.getContext('2d'); k.scale(d, d); k.fillStyle = k.strokeStyle = '#070b0d'; k.lineCap = 'round'; ART[i](k, w, y); k.fillStyle = k.strokeStyle = '#070b0d';
    k.beginPath(); k.moveTo(0, H); k.lineTo(0, y - 3); for (let x = 0; x <= w; x += 16) k.lineTo(x, y + Math.sin(x * 0.03 + i) * 2 + r() * 2); k.lineTo(w, H); k.fill(); for (let x = 0; x < w; x += 7) line(k, 1, x, y + 2, x + (r() - 0.5) * 5, y - 2 - r() * 9);
    c.drawImage(o2, 0, 0, w, H);
    if (i === o.now) { c.fillStyle = c.strokeStyle = '#070b0d'; lantern(c, w * 0.4 + 9, y - 16, 40); person(c, w * 0.4, y + 2, 34, { skirt: true, a1: [0.6, 0.6] }); c.strokeStyle = '#c02a26'; line(c, 3, w * 0.4 - 1, y - 22, w * 0.4 - 12, y - 19, w * 0.4 - 21, y - 21); }
  }
}
