// Yüz: annesinin yüzü. Yolu onun ışığı kurar; ama baktıkça silinir. Bütünüyle silindiğinde bile saklandığı bir yer vardır
import { disc, rng } from './art.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ESIK = 0.1;

export const yuzBas = (s) => { const Y = s.L.yuz; if (!Y) { s.yz = null; return; } const y = s.p.x > Y.ada[1][0] - 4; s.yz = { st: y ? 'yitik' : 'yok', k: 0, cap: 1, bak: 0, t: 0, gel: false }; };
export const yuzVar = (s, o) => (o.yuz === 2 ? s.past && s.yz.st === 'yitik' : !s.past && s.yz.st === 'var' && s.yz.k > ESIK);
export const yuzBolge = (s) => { const Y = s.L.yuz; return !!Y && s.p.x > Y.x0 - 220 && s.p.x < Y.x1 + 60; };
export function yuzAdim(s, dt) {
  const Y = s.L.yuz, z = s.yz, p = s.p; if (!Y || !yuzBolge(s)) return; const de = (n) => { if (!s.said.has('yz' + n)) { s.said.add('yz' + n); s.emit('yuz', { n }); } }; z.t += dt;
  if (z.st === 'yok') { z.st = 'var'; de(0); }
  if (z.st === 'var') {
    if (s.past) return; const son = p.x > Y.ada[1][0] - 2, ilk = p.x < Y.x0 - 26, bakar = p.face > 0;
    if (son) { z.k = Math.max(0, z.k - dt / 2.4); if (z.k <= 0) { z.st = 'yitik'; z.t = 0; de(4); } return; }
    if (bakar && !ilk) { const o = z.k; z.k = Math.max(0, z.k - dt / 1.6); z.bak += dt; z.cap = Math.max(0.56, 1 - 0.05 * z.bak); if (o > 0.4 && z.k <= 0.4) de(1); if (o > ESIK && z.k <= ESIK) s.emit('yuzson'); }
    else { const o = z.k; z.k = Math.min(z.cap, z.k + dt / 1.05); if (!ilk && o < z.cap && z.k >= z.cap && z.cap < 1) { s.emit('yuzgel'); de(2); } }
    if (p.x > Y.ada[0][0] + 20) de(3);
  } else { if (s.past && p.x < Y.x1) de(5); if (p.x > Y.x1 + 24 && p.ground) de(6); }
}

// Yüz sisten ve ay ışığından yapılmıştır: örtü, ten, burun, gözler, ağız ayrı katmanlardır; ağız önce gider, örtü en son
const N = 460, SC = 2.6; let KAT = null, TUV = null;
const kat = (f) => { const o = document.createElement('canvas'); o.width = o.height = N; const c = o.getContext('2d'); c.translate(N / 2, N / 2 - 6); c.scale(SC, SC); c.lineCap = c.lineJoin = 'round'; f(c); return o; };
// Bulanıklık: küçültüp geri büyütür; her tarayıcıda çalışır
const bulan = (o, m) => { for (const k of m) { const n = Math.round(N / k), a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = n; b.width = b.height = N; const x = a.getContext('2d'), y = b.getContext('2d'); x.imageSmoothingQuality = y.imageSmoothingQuality = 'high'; x.drawImage(o, 0, 0, n, n); y.drawImage(a, 0, 0, N, N); o = b; } return o; };
// Yumuşak fırça: aynı yolu daralan kalınlıklarla, hafif hafif üst üste sürer
const firca = (c, renk, w, a, yol, n = 7) => { for (let i = 0; i < n; i++) { c.strokeStyle = `rgba(${renk},${a / n * 1.7})`; c.lineWidth = w * (1 - (i / n) * 0.86); c.beginPath(); yol(c); c.stroke(); } };
const leke = (c, renk, x, y, rx, ry, a, d = 0) => { c.save(); c.translate(x, y); c.rotate(d); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${renk},${a})`); g.addColorStop(0.45, `rgba(${renk},${a * 0.62})`); g.addColorStop(1, `rgba(${renk},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
const yuzYol = (c) => { c.moveTo(0, -45); c.bezierCurveTo(-22, -45, -30, -25, -28, -4); c.bezierCurveTo(-27, 14, -17, 31, -5, 36.5); c.quadraticCurveTo(0, 38.4, 5, 36.5); c.bezierCurveTo(17, 31, 27, 14, 28, -4); c.bezierCurveTo(30, -25, 22, -45, 0, -45); };
const ortuYol = (c) => { c.moveTo(0, -61); c.bezierCurveTo(-34, -61, -45, -34, -42, -4); c.bezierCurveTo(-40, 24, -48, 44, -76, 64); c.lineTo(76, 64); c.bezierCurveTo(48, 44, 40, 24, 42, -4); c.bezierCurveTo(45, -34, 34, -61, 0, -61); };
const KOYU = '18,22,38', ACIK = '236,240,255';
function kur() {
  const ortu = kat((c) => {
    let g = c.createLinearGradient(-40, -50, 46, 50); g.addColorStop(0, 'rgba(206,216,246,.92)'); g.addColorStop(0.45, 'rgba(120,132,172,.8)'); g.addColorStop(1, 'rgba(46,54,86,.62)'); c.fillStyle = g; c.beginPath(); ortuYol(c); c.fill();
    // kıvrımlar: çenenin altında toplanır, omuza dökülür; kumaş gibi yumuşak geçer
    const kv = bulan(kat((q2) => { const K = (p, w, a) => { firca(q2, KOYU, w, a, (q) => { q.moveTo(p[0], p[1]); q.bezierCurveTo(...p.slice(2)); }); firca(q2, ACIK, w * 0.6, a * 0.55, (q) => { q.moveTo(p[0] - 5, p[1] + 2); q.bezierCurveTo(p[2] - 5, p[3], p[4] - 5, p[5] - 2, p[6] - 5, p[7] - 4); }); };
      K([-31, -40, -42, 4, -32, 34, 0, 50], 8, 0.55); K([32, -38, 42, 8, 30, 38, -20, 60], 9, 0.7); K([-43, -6, -41, 32, -54, 48, -78, 66], 9, 0.5); K([-33, 26, -26, 46, -34, 58, -46, 74], 8, 0.5); K([27, 24, 34, 44, 50, 56, 72, 70], 10, 0.55); K([2, 44, 10, 52, 4, 62, -4, 76], 8, 0.5); K([-18, 44, -16, 54, -22, 62, -28, 76], 6, 0.35); K([40, -14, 43, 20, 50, 42, 78, 62], 6, 0.4); K([-6, -60, -28, -54, -38, -34, -39, -10], 5, 0.25);
      firca(q2, KOYU, 7, 0.9, (q) => yuzYol(q)); }), [5, 7]);
    c.save(); c.beginPath(); ortuYol(c); c.clip(); c.drawImage(kv, -N / 2 / SC, (-N / 2 + 6) / SC, N / SC, N / SC); c.restore();
    c.globalCompositeOperation = 'destination-out'; g = c.createLinearGradient(0, 34, 0, 66); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(-90, 34, 180, 40);
  });
  const ten = bulan(kat((c) => {
    let g = c.createRadialGradient(-9, -18, 3, 3, -4, 47); g.addColorStop(0, '#f6f7ff'); g.addColorStop(0.42, '#cfd6ee'); g.addColorStop(0.78, '#8a94b8'); g.addColorStop(1, '#4a5478'); c.fillStyle = g; c.beginPath(); yuzYol(c); c.fill(); c.save(); c.beginPath(); yuzYol(c); c.clip();
    firca(c, KOYU, 17, 0.62, (q) => { q.moveTo(0, -48); q.bezierCurveTo(-24, -48, -33, -25, -31, -4); }); firca(c, KOYU, 22, 0.8, (q) => { q.moveTo(0, -48); q.bezierCurveTo(26, -48, 34, -25, 32, -2); q.bezierCurveTo(31, 18, 18, 34, 6, 40); }); // örtünün alna ve yanağa düşen gölgesi
    leke(c, KOYU, 17, 14, 12, 20, 0.34, 0.4); leke(c, KOYU, -20, 17, 7, 14, 0.26, -0.4); leke(c, ACIK, -13, 7, 9, 8, 0.5); leke(c, ACIK, 11, 6, 7, 7, 0.24); leke(c, ACIK, -1, 31, 6, 4, 0.36); leke(c, KOYU, 0, 27, 7, 2.4, 0.3); c.restore();
  }), [3]);
  const burun = kat((c) => { firca(c, KOYU, 5, 0.42, (q) => { q.moveTo(4, -13); q.bezierCurveTo(3, -4, 4.6, 3, 5.4, 8); }); firca(c, ACIK, 3.4, 0.75, (q) => { q.moveTo(-0.6, -14); q.bezierCurveTo(-0.8, -4, -1, 2, -0.8, 7); }); leke(c, ACIK, -0.8, 7.6, 3, 2.6, 0.7); leke(c, KOYU, 0.4, 11.4, 6.6, 2, 0.62); leke(c, KOYU, -3, 11, 1.7, 1, 0.7); leke(c, KOYU, 3.2, 11, 1.8, 1, 0.75); leke(c, KOYU, 0, 14.6, 1.8, 3, 0.22); });
  const goz = kat((c) => { for (const d of [-1, 1]) { c.save(); c.scale(d, 1); leke(c, KOYU, 12, -7, 9.6, 6.4, 0.46); leke(c, ACIK, 12.4, -5.6, 6.6, 3, d < 0 ? 0.6 : 0.4); firca(c, KOYU, 2.1, 1.1, (q) => { q.moveTo(5.8, -3.6); q.bezierCurveTo(8.6, -0.7, 15.4, -0.5, 19, -3.9); }, 4); firca(c, KOYU, 1.2, 0.5, (q) => { q.moveTo(6.6, -8.6); q.bezierCurveTo(9.6, -11, 15.6, -10.8, 18.6, -7.4); }, 4); c.strokeStyle = `rgba(${KOYU},.62)`; c.lineWidth = 0.55; c.beginPath(); for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(7.4, 18.6, u), y = -3.4 + Math.sin(u * Math.PI) * 2.1; c.moveTo(x, y); c.quadraticCurveTo(x + 0.4 + u * 0.8, y + 1.6, x + 0.6 + u * 2.2, y + 2.1 - u * 0.5); } c.stroke();
    firca(c, KOYU, 2.7, 0.8, (q) => { q.moveTo(4.6, -14.6); q.bezierCurveTo(8.6, -18, 15.4, -18.4, 21.4, -13.4); }, 4); leke(c, KOYU, 12, 3.4, 7, 2, 0.16); c.restore(); } });
  const agiz = kat((c) => { leke(c, KOYU, 0, 24.4, 7, 1.9, 0.4); c.fillStyle = 'rgba(112,78,104,.72)'; c.beginPath(); c.moveTo(-8.8, 20.4); c.bezierCurveTo(-5, 17.8, -2.4, 16.8, 0, 18); c.bezierCurveTo(2.4, 16.8, 5, 17.8, 8.8, 20.4); c.bezierCurveTo(4.6, 24.6, -4.6, 24.6, -8.8, 20.4); c.fill(); leke(c, ACIK, -1.4, 22, 4.6, 1.3, 0.5); firca(c, KOYU, 1.1, 1, (q) => { q.moveTo(-9.4, 19.9); q.bezierCurveTo(-4.6, 20.9, -2, 20.2, 0, 20.7); q.bezierCurveTo(2, 20.2, 4.6, 20.9, 9.4, 19.9); }, 3); leke(c, KOYU, -10, 19.8, 1.9, 1.5, 0.42); leke(c, KOYU, 10, 19.8, 1.9, 1.5, 0.42); });
  const r = rng(61), del = Array.from({ length: 58 }, () => { const a = r() * TAU, d = Math.sqrt(r()); return { x: Math.cos(a) * d * 46, y: Math.sin(a) * d * 56 - 4, r: 9 + r() * 13, e: clamp(0.95 - d * 0.62 + (r() - 0.5) * 0.3, 0.12, 0.92), f: r() * TAU }; }); // önce yüzün ortası açılır, kenar en son
  const toz = Array.from({ length: 90 }, () => { const a = r() * TAU, d = Math.sqrt(r()); return { x: Math.cos(a) * d * 40, y: Math.sin(a) * d * 54 - 4, e: 0.15 + r() * 0.75, v: 26 + r() * 50, f: r() * TAU, r: 0.35 + r() * 0.7 }; });
  return { L: [[bulan(ortu, [1.8]), 0.1], [ten, 0.2], [bulan(burun, [2.4]), 0.38], [bulan(goz, [1.5]), 0.52], [bulan(agiz, [1.7]), 0.7]], del, toz };
}
function yuz(c, x, y, b, k, T, sicak) {
  KAT ||= kur(); TUV ||= document.createElement('canvas'); if (TUV.width !== N) TUV.width = TUV.height = N; const o = TUV.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, N, N);
  for (const [im, th] of KAT.L) { const a = ez((k - th + 0.1) / 0.2); if (a > 0.01) { o.globalAlpha = a; o.drawImage(im, 0, 0); } }
  o.globalAlpha = 1; o.setTransform(SC, 0, 0, SC, N / 2, N / 2 - 6); o.globalCompositeOperation = 'destination-out'; if (k < 0.99) for (const q of KAT.del) { const u = ez((q.e - k + 0.12) / 0.3); if (u > 0.01) leke(o, '0,0,0', q.x + Math.sin(T * 0.6 + q.f) * 2, q.y + Math.cos(T * 0.5 + q.f) * 2, q.r * (0.5 + u), q.r * (0.5 + u), u); }
  if (sicak) { o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(255,196,112,.36)'; o.fillRect(-90, -90, 180, 180); }
  const t = sicak ? '255,214,150' : '190,206,255'; c.save(); c.globalCompositeOperation = 'lighter'; leke(c, t, x, y, 170 * b, 160 * b, 0.26 * clamp(k * 1.6, 0, 1)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = clamp(k * 3, 0, 1) * 0.9; const w = (N / SC) * b; c.drawImage(TUV, x - w / 2, y - w / 2 + (6 / SC) * b, w, w); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
  for (const q of KAT.toz) { const u = (q.e - k + 0.05) / 0.4; if (u <= 0 || u >= 1) continue; c.fillStyle = `rgba(${t},${Math.sin(u * Math.PI) * 0.8})`; disc(c, x + (q.x + Math.sin(T + q.f) * 4 + u * 26) * b, y + (q.y - u * q.v) * b, q.r); } c.restore();
}
export function yuzCiz(R, c, x0, x1, T, past) {
  const s = R.s, Y = s.L.yuz, z = s.yz, p = s.p; if (!Y || x1 < Y.x0 - 400 || x0 > Y.x1 + 500) { R.yzx = undefined; return; }
  const v = R.view(), sakli = z.st === 'yitik', bit = 1 - ez((p.x - Y.x1 - 40) / 300), k = (past ? (sakli ? 1 : 0) : sakli ? 0 : z.k), hx = R.vx + v.w * 0.72 - clamp((p.x - Y.x0) * 0.03, -10, 60), hy = Y.y - 172 + Math.sin(T * 0.5) * 3; R.yzk = lerp(R.yzk ?? 0, k, past && sakli ? 0.05 : 0.5); const kk = R.yzk * bit;
  if (kk > 0.01) yuz(c, hx, hy, 1.12, kk, T, past);
  // ışığından yol: yüz silinirken titrer
  c.save(); c.globalCompositeOperation = 'lighter'; const yol = (x, w, a, t) => { if (a < 0.01) return; const g = c.createLinearGradient(0, Y.y - 2, 0, Y.y + 40); g.addColorStop(0, `rgba(${t},${0.44 * a})`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g; c.fillRect(x, Y.y, w, 40); c.fillStyle = `rgba(${t},${a})`; c.fillRect(x, Y.y, w, 1.9); };
  if (!past && z.st === 'var') { const a = z.k <= ESIK ? 0 : clamp(0.3 + z.k, 0, 1) * (z.k < 0.42 ? 0.6 + 0.4 * Math.sin(T * 38) : 1); for (const o of Y.yol) yol(o[0], o[1], a, '214,224,255'); }
  if (past && sakli) yol(Y.son[0], Y.son[1], R.yzk, '255,228,170'); c.restore();
}
