// Alkış: boş bir tiyatro, bir ışık ve alkışlayan bir salon. Salondakilerin hepsi kendisidir; alkış uzadıkça gölgesi büyür
import { lantern, line, disc, rng } from './art.js';
import { golgeBeden } from './golge.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const sahneBas = (s) => { s.sh = s.L.sahne ? { st: s.sandi.has(1) ? 'sustu' : 'bos', t: 0, g: s.sandi.has(1) ? 0.6 : 0, x: 0 } : null; };
export function sahneAdim(s, dt) {
  const D = s.L.sahne, q = s.sh, p = s.p; if (!D || p.x < D.x0 - 900 || p.x > D.son + 700) return; const go = (st) => { q.st = st; q.t = 0; }; q.t += dt;
  if (q.st === 'bos') { if (p.x > D.x0 + 60 && p.x < D.x1 && p.ground) { go('isik'); s.emit('isikvur', { x: p.x }); } }
  else if (q.st === 'isik') { if (q.t > 1.2) { go('alkis'); s.emit('alkisbas'); } }
  else if (q.st === 'alkis') {
    q.g = Math.min(1, q.g + (dt / 8) * (p.low ? 2 : 1)); if ((q.a = (q.a || 0) - dt) < 0) { q.a = 0.05; s.emit('alkis', { v: clamp(q.t / 2, 0, 1) }); } if (q.t > 2.4 && !q.soz) { q.soz = 1; s.emit('sansoz', { n: 0 }); }
    if (q.t > 9 || p.x > D.x1 - 8 || p.x < D.x0 - 10) { q.x = p.x; q.f = p.face; go('dur'); s.emit('dondu', { x: p.x }); }
  } else if (q.st === 'dur') { if (q.t > 1.5 && !q.bak) { q.bak = 1; s.emit('baktilar'); } if (q.t > 2.9 || (q.t > 1.7 && p.x > D.x1 + 70)) { s.sandi.add(1); basla(s, q.x); } }
  else if (q.st === 'sustu' && !s.kacti && !s.sur && p.x > D.x && p.x < D.son) basla(s, D.x - 60);
  const w = s.sur; if (w) { w.t += dt; w.x += Math.min(111 + 12 * q.g, 30 + w.t * 80) * dt; w.x = Math.max(w.x, p.x - 165); if (w.x > p.x - 9) return s.die('shade'); if (p.x > D.son) { s.sur = null; s.kacti = true; s.emit('dagildi', { x: w.x }); } }
}
function basla(s, x) { s.sh.st = 'kos'; s.sh.t = 0; s.sur = { x: Math.min(x, s.p.x - 120), t: 0 }; s.emit('kos'); }
export const golgeBoy = (s) => { const D = s.L.sahne, k = clamp((s.p.x - D.x1) / (D.son - D.x1), 0, 1); return lerp(2.1 + 1.5 * s.sh.g, 1.15, k ** 0.8); };

const KIR = (a) => [Math.round(38 + 74 * a), Math.round(9 + 16 * a), Math.round(11 + 15 * a)], rk = (q, a = 1) => `rgba(${q.join()},${a})`;
function perde(c, x, w, y0, y1, a, T, d) { // ağır kadife: kıvrımlar, dipte hafif salınım
  const n = Math.round(w / 9); for (let i = 0; i < n; i++) { const u = i / n, X = x + u * w, s = Math.sin(T * 0.6 + i * 0.7) * 1.4, k = KIR(a); const g = c.createLinearGradient(X, 0, X + w / n, 0); g.addColorStop(0, rk(k.map((v) => v * 0.28 | 0))); g.addColorStop(0.45, rk(k)); g.addColorStop(1, rk(k.map((v) => v * 0.34 | 0))); c.fillStyle = g; c.beginPath(); c.moveTo(X, y0); c.lineTo(X + w / n + 0.6, y0); c.quadraticCurveTo(X + w / n + 0.6 + d * 5, (y0 + y1) / 2, X + w / n + 0.6 + s, y1); c.lineTo(X + s, y1); c.quadraticCurveTo(X + d * 5, (y0 + y1) / 2, X, y0); c.fill(); }
}
export function sahneArka(R, c, x0, x1, ink, T, past) {
  const s = R.s, D = s.L.sahne, q = s.sh; if (!D || x1 < D.x0 - 200 || x0 > D.son + 500) return; const xa = D.x0 - 34, xb = D.x1 + 34, y = D.y, H = 214, dt = clamp(T - (R.shT ?? T), 0, 0.05); if (!past) R.shT = T;
  const yan = q.st === 'isik' ? (q.t > 0.1 ? 1 : 0) * (q.t < 0.5 ? 0.55 + 0.45 * Math.sin(q.t * 60) : 1) : q.st === 'alkis' ? 1 : q.st === 'dur' ? 0.62 : 0, al = past ? 0 : (R.shL = lerp(R.shL || 0, yan, 1 - Math.exp(-dt * (yan ? 14 : 3)))), am = 0.12 + 0.88 * al;
  c.save(); if (x1 > xa - 80 && x0 < xb + 80) {
    // sahne kutusu
    let g = c.createLinearGradient(0, y - H, 0, y); g.addColorStop(0, '#080607'); g.addColorStop(1, `rgb(${20 + 62 * al | 0},${15 + 42 * al | 0},${14 + 27 * al | 0})`); c.fillStyle = g; c.fillRect(xa, y - H, xb - xa, H);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.beginPath(); for (let x = xa + 26; x < xb; x += 26) { c.moveTo(x, y - H); c.lineTo(x, y); } c.stroke();
    R.shX = lerp(R.shX ?? s.p.x, q.st === 'dur' ? q.x : clamp(s.p.x, D.x0, D.x1), 1 - Math.exp(-dt * 3.4)); const sx = R.shX;
    if (al > 0.02) { g = c.createRadialGradient(sx, y - 62, 8, sx, y - 62, 150); g.addColorStop(0, `rgba(255,222,164,${0.42 * al})`); g.addColorStop(0.55, `rgba(240,176,104,${0.2 * al})`); g.addColorStop(1, 'rgba(240,170,100,0)'); c.fillStyle = g; c.fillRect(xa, y - H, xb - xa, H); }
    // perdeye düşen gölgesi: alkış uzadıkça büyür. Alkış kesilince artık onunla kıpırdamaz
    if (!past && (q.st === 'alkis' || q.st === 'dur') && R.girl.q) { const k = lerp(1.25, 2.1 + 1.5 * q.g, q.st === 'dur' ? 1 : ez(q.t / 3)), W = 190, Hh = 96; c.save(); c.beginPath(); c.rect(xa, y - H, xb - xa, H); c.clip();
      if (q.st === 'alkis') { golgeBeden(c, R.girl, { x: s.p.x, y, low: s.p.low, v: 0 }, k, T, { al: 0.62 * ez(q.t / 1.6), yirt: 0 }); R.shD = null; }
      else { if (!R.shD) { R.shD = Object.assign(document.createElement('canvas'), { width: 1140, height: 576 }); const o = R.shD.getContext('2d'); o.setTransform(6, 0, 0, 6, (110 - s.p.x) * 6, (80 - s.p.y) * 6); R.girl.draw(o, s, '#000', '#000'); R.shK = k; } const n = ez((q.t - 1.6) / 1.2), bas = 1 + 0.05 * n * Math.sin(T * 5); c.globalAlpha = 0.62 + 0.34 * n; c.translate(q.x, y); c.scale(k * (1 + 0.1 * n) * bas, k * (1 + 0.1 * n)); c.drawImage(R.shD, -110, -80, W, Hh); if (n > 0.05) { c.fillStyle = `rgba(230,236,232,${n})`; const f = q.f || 1; disc(c, f * 3.3, -30.6, 0.5, 0.26); } }
      c.restore(); }
    // ışık hüzmesi
    if (al > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; g = c.createLinearGradient(0, y - 330, 0, y); g.addColorStop(0, `rgba(255,236,196,${0.3 * al})`); g.addColorStop(1, `rgba(255,214,150,${0.09 * al})`); c.fillStyle = g; c.beginPath(); c.moveTo(sx - 40, y - 330); c.lineTo(sx - 28, y - 330); c.lineTo(sx + 58, y); c.lineTo(sx - 58, y); c.fill(); c.fillStyle = `rgba(255,232,186,${0.3 * al})`; c.beginPath(); c.ellipse(sx, y - 0.5, 60, 3, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,240,210,${0.5 * al})`; for (let i = 0; i < 26; i++) { const u = (i * 0.618 + T * 0.02) % 1, yy = y - 320 + u * 316, w = 10 + u * 46; disc(c, sx - 34 * (1 - u) + Math.sin(i * 7.3 + T * 0.3) * w, yy, 0.4 + (i % 3) * 0.25); } c.restore(); }
    // yan perdeler, üst perde, sütunlar
    perde(c, xa, 62, y - H, y, am * 0.9, T, 1); perde(c, xb - 62, 62, y - H, y, am * 0.9, T + 2, -1);
    { const n = 6, w = (xb - xa) / n; for (let i = 0; i < n; i++) { const X = xa + i * w, k = KIR(am * 0.8); g = c.createLinearGradient(0, y - H, 0, y - H + 44); g.addColorStop(0, rk(k.map((v) => v * 0.35 | 0))); g.addColorStop(1, rk(k)); c.fillStyle = g; c.beginPath(); c.moveTo(X, y - H - 2); c.lineTo(X + w + 0.5, y - H - 2); c.lineTo(X + w + 0.5, y - H + 16); c.quadraticCurveTo(X + w / 2, y - H + 60, X, y - H + 16); c.fill(); c.strokeStyle = `rgba(214,170,92,${0.12 + 0.4 * al})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X, y - H + 16); c.quadraticCurveTo(X + w / 2, y - H + 60, X + w, y - H + 16); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; for (const u of [0.25, 0.5, 0.75]) { c.beginPath(); c.moveTo(X + w * u, y - H); c.quadraticCurveTo(X + w * (0.5 + (u - 0.5) * 0.7), y - H + 22, X + w * u, y - H + 32 - Math.abs(u - 0.5) * 16); c.stroke(); } } }
    c.fillStyle = ink; for (const X of [xa - 20, xb + 2]) { c.fillRect(X, y - H - 20, 18, H + 20); c.fillRect(X - 4, y - H - 26, 26, 8); c.fillRect(X - 4, y - 12, 26, 32); c.strokeStyle = `rgba(236,204,150,${0.1 + 0.16 * al})`; c.lineWidth = 0.8; c.beginPath(); for (const u of [5, 9, 13]) { c.moveTo(X + u, y - H - 14); c.lineTo(X + u, y - 14); } c.stroke(); } c.fillRect(xa - 26, y - H - 40, xb - xa + 52, 42); c.fillRect(xa - 34, y - H - 46, xb - xa + 68, 8);
    // tahta zemin ve sahne önü
    c.fillStyle = `rgb(${24 + 52 * al | 0},${17 + 33 * al | 0},${12 + 18 * al | 0})`; c.fillRect(D.x0, y, D.x1 - D.x0, 5); c.strokeStyle = 'rgba(0,0,0,.6)'; c.beginPath(); for (let x = D.x0 + 14; x < D.x1; x += 22) { c.moveTo(x, y); c.lineTo(x - 3, y + 5); } c.stroke(); c.fillStyle = '#0d0908'; c.fillRect(D.x0, y + 5, D.x1 - D.x0, 22); c.strokeStyle = `rgba(214,170,92,${0.1 + 0.24 * al})`; c.lineWidth = 0.8; for (let x = D.x0 + 8; x < D.x1 - 30; x += 43) c.strokeRect(x, y + 9, 34, 14);
    for (let x = D.x0 + 30; x < D.x1; x += 54) { c.fillStyle = '#080606'; c.beginPath(); c.arc(x, y + 3, 5, Math.PI, 0); c.fill(); if (al > 0.05) { c.save(); c.globalAlpha = al; lantern(c, x, y - 3, 22, '255,206,130'); c.restore(); } }
  } c.restore(); c.fillStyle = c.strokeStyle = ink;
  // kaçış: perdeden inen gölge. Alkıştan uzaklaştıkça küçülür
  if (s.sur && !past && R.devG?.q) { const w = s.sur, k = golgeBoy(s), yk = clamp(1 - (s.p.x - w.x) / 220, 0, 1), g = c.createLinearGradient(w.x - 460, 0, w.x + 10, 0); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.6, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.fillStyle = g; c.fillRect(w.x - 900, s.p.y - 700, 910, 1400); golgeBeden(c, R.devG, { x: w.x - 14 * k, y: R.devY, v: 140 }, k, T, { al: ez(w.t / 0.5), goz: s.dead ? 0 : 0.7 + 0.3 * yk, cok: s.dead ? ez(s.dead / 0.45) : 0 }); c.restore(); if (Math.random() < 0.5) R.burst('smoke', w.x - 20 * k, R.devY - Math.random() * 34 * k, 1, { v: 16, r: 1.8 * k, life: 1.1, w: 14 * k }); }
}
export function devAdim(R, dt, T, gy) { const s = R.s, w = s.sur; if (!w) { if (R.devG) R.devG.q = null; R.devY = undefined; return; } const k = golgeBoy(s), G = R.devG, y = Math.min(gy(w.x), gy(w.x - 34), gy(w.x + 30), s.p.y + 60); R.devY = R.devY === undefined ? y : lerp(R.devY, y, 1 - Math.exp(-dt * 9)); G.update({ p: { x: w.x - 14 * k, y: R.devY, vx: 140, vy: 0, face: 1, ground: true, state: 'free', swim: false, push: false }, past: false, dead: 0, cause: '' }, dt / k ** 0.62, T + 9); }

// Salon: sırtı bize dönük sıralar. Alkış kesilince hepsinin örgüsü ve kırmızı atkısı görünür
export function sahneOn(R, c, x0, x1, T, past) {
  const s = R.s, D = s.L.sahne, q = s.sh; if (!D || x1 < D.x0 - 260 || x0 > D.x1 + 260) return; const y = D.y, al = past ? 0 : R.shL || 0, xa = D.x0 - 60, xb = D.x1 + 60, var2 = past || q.st === 'bos' || q.st === 'sustu' ? 0 : q.st === 'isik' ? ez((q.t - 0.5) / 0.6) : q.st === 'kos' ? 1 - ez(q.t / 0.7) : 1, dur = q.st === 'dur' ? q.t : q.st === 'kos' ? 3 : 0;
  c.save(); let g = c.createLinearGradient(0, y + 24, 0, y + 150); g.addColorStop(0, `rgba(196,132,76,${0.1 + 0.42 * al})`); g.addColorStop(1, 'rgba(60,34,20,0)'); c.fillStyle = g; c.fillRect(xa, y + 27, xb - xa, 124);
  for (let r = 0; r < 3; r++) { const z = [0.82, 1.05, 1.4][r], ar = 30 * z, by = y + [58, 88, 130][r], n = Math.ceil((xb - xa) / ar); 
    for (let i = 0; i < n; i++) { const x = xa + (i + 0.5 + (r % 2) * 0.5) * ar, id = i * 7 + r * 31, h = Math.abs(Math.sin(id * 12.9) * 43758) % 1, m = Math.abs(x - D.x) / (D.x1 - D.x0); c.save(); c.translate(x, by); c.scale(z, z);
      // koltuk sırtı
      c.fillStyle = ['#120b0a', '#0d0808', '#080505'][r]; c.beginPath(); c.roundRect(-12, -8, 24, 70, 7); c.fill(); c.strokeStyle = `rgba(214,150,96,${(0.1 + 0.3 * al) * [1, 0.7, 0.45][r]})`; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-12, -8, -5, -8); c.lineTo(5, -8); c.quadraticCurveTo(12, -8, 12, 0); c.stroke();
      if (var2 > 0.01) { const iner = ez(dur / 0.5), cl = Math.abs(Math.sin(T * (11.5 + h * 3) + h * 9)), hy = -21 - h * 3 + Math.sin(T * 2 + id) * 0.5 * (1 - iner), tan = ez((dur - 0.35 - m * 0.7) / 0.45); c.globalAlpha = var2; c.fillStyle = '#050304'; c.strokeStyle = '#050304'; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-10.5, 6); c.quadraticCurveTo(-10, -9, -3, -11.5); c.lineTo(3, -11.5); c.quadraticCurveTo(10, -9, 10.5, 6); c.fill(); c.fillRect(-2, hy + 4, 4, 8); c.beginPath(); c.ellipse(0, hy, 5.8, 6.6, 0, 0, TAU); c.fill();
        if (iner < 0.98) { const o = 1.4 + cl * 5.4, ey = lerp(hy - 9 - h * 4, 0, iner), k = 1 - iner; c.lineWidth = 2.7; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 9, -5); c.quadraticCurveTo(d * (13 - 2 * iner), lerp(hy, -2, iner), d * lerp(o, 9, iner), ey); c.stroke(); c.save(); c.globalAlpha = var2 * k; c.translate(d * o, ey); c.rotate(d * (0.12 + cl * 0.3)); c.beginPath(); c.ellipse(0, -2.6, 1.7, 3.8, 0, 0, TAU); c.fill(); c.restore(); } }
        c.strokeStyle = `rgba(255,206,146,${0.55 * al * [1, 0.7, 0.45][r]})`; c.lineWidth = 0.7; c.beginPath(); c.arc(0, hy, 6.1, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); c.beginPath(); c.moveTo(-9.6, -5); c.quadraticCurveTo(-8, -10.4, -3, -11.7); c.moveTo(9.6, -5); c.quadraticCurveTo(8, -10.4, 3, -11.7); c.stroke();
        if (tan > 0.01) { c.globalAlpha = var2 * tan; c.strokeStyle = '#a3262b'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-4.6, -11.6); c.quadraticCurveTo(0, -9.4, 4.6, -11.6); c.stroke(); c.lineWidth = 2.6; c.beginPath(); c.moveTo(3.4, -11); c.quadraticCurveTo(6.6, -5, 5 + Math.sin(T * 1.4 + id) * 0.6, 3); c.stroke(); c.fillStyle = '#0b0606'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(-0.6 + Math.sin(k + T) * 0.2, hy + 4.4 + k * 3.5, 2 - k * 0.16, 2.2, 0, 0, TAU); c.fill(); } c.strokeStyle = `rgba(255,220,180,.3)`; c.lineWidth = 0.4; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-2.2, hy + 3.6 + k * 3.5); c.lineTo(-0.6, hy + 5.4 + k * 3.5); c.lineTo(1.2, hy + 3.6 + k * 3.5); c.stroke(); } }
      } c.restore(); } }
  if (q.st === 'kos' && q.t < 0.5 && !past) for (let i = 0; i < 3; i++) R.burst('smoke', lerp(xa, xb, Math.random()), y + 30 + Math.random() * 60, 1, { v: 60, r: 3.4, life: 1.2, w: 20 });
  g = c.createLinearGradient(0, y + 110, 0, y + 190); g.addColorStop(0, 'rgba(4,3,3,0)'); g.addColorStop(1, 'rgba(4,3,3,1)'); c.fillStyle = g; c.fillRect(xa - 20, y + 110, xb - xa + 40, 220); c.restore();
}
