// Canlıların çizimi: ağaçlar, koca makine, sinek, ağ, karınca kervanı, deve ve kum
import { groundY } from './level.js';
import { lantern, line, disc, rng, catfish } from './art.js';
import { Hayvan, hayvanCiz } from './hayvan.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// Eğri gövde: noktalar boyunca incelen, boğumlu odun
function govde(c, P, w0, w1, u, r) {
  const n = 26, at = (t) => { const k = t * (P.length - 1), i = Math.min(P.length - 2, k | 0), f = k - i, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], q = (d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * f + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * f * f + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * f ** 3); return [q(0), q(1)]; };
  const A = [], B = []; for (let i = 0; i <= n; i++) { const t = (i / n) * u, a = at(t), b = at(Math.min(1, t + 0.02)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = lerp(w0, w1, t) * (0.86 + 0.28 * Math.sin(i * 1.9 + r)) * Math.min(1, (u - t) * 5 + 0.12); const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; A.push([a[0] + nx * w, a[1] + ny * w]); B.push([a[0] - nx * w, a[1] - ny * w]); }
  c.beginPath(); c.moveTo(...A[0]); for (const q of A) c.lineTo(...q); for (const q of B.reverse()) c.lineTo(...q); c.closePath(); c.fill(); return at;
}
function incirYaprak(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-5, 1, -9, -3, -8.4, -7); c.bezierCurveTo(-7.6, -9.4, -4.6, -8, -3.6, -6.4); c.bezierCurveTo(-6.4, -11, -5.4, -17, 0, -18); c.bezierCurveTo(5.4, -17, 6.4, -11, 3.6, -6.4); c.bezierCurveTo(4.6, -8, 7.6, -9.4, 8.4, -7); c.bezierCurveTo(9, -3, 5, 1, 1, 0); c.fill(); c.restore(); }

export function agaclar(R, c, x0, x1, ink, pal, T) {
  const s = R.s, sun = pal[3], fog = pal[1];
  for (const t of s.L.toprak) if (t.x > x0 - 60 && t.x < x1 + 60) { c.fillStyle = ink; c.beginPath(); c.moveTo(t.x - 25, t.y + 1); c.quadraticCurveTo(t.x - 12, t.y - 5.5, t.x, t.y - 5); c.quadraticCurveTo(t.x + 14, t.y - 5.5, t.x + 25, t.y + 1); c.fill(); c.strokeStyle = rgb(sun, 0.4); c.lineWidth = 0.9; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(t.x + i * 6 - 2, t.y - 4.6 + Math.abs(i) * 0.7); c.quadraticCurveTo(t.x + i * 6, t.y - 2.6, t.x + i * 6 + 2.4, t.y - 0.4); c.stroke(); } }
  s.tohum.forEach((q) => {
    if (q.x < x0 - 400 || q.x > x1 + 400) return; const inc = q.soy === 'incir';
    if (q.st < 2 || (q.st === 2 && (s.past || q.k < 0.05))) { const y = q.st === 2 ? q.y - 5 : q.y; if (q.st !== 1) lantern(c, q.x, y - 4, 24 + Math.sin(T * 3 + q.x) * 2, inc ? '236,170,190' : '190,214,140'); c.fillStyle = inc ? '#8d4b63' : '#5d6d33'; c.beginPath(); if (inc) { c.moveTo(q.x, y - 10); c.quadraticCurveTo(q.x + 5, y - 5, q.x + 3.4, y - 1.4); c.quadraticCurveTo(q.x, y + 0.8, q.x - 3.4, y - 1.4); c.quadraticCurveTo(q.x - 5, y - 5, q.x, y - 10); } else c.ellipse(q.x, y - 3.4, 2.9, 4.2, 0.5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,214,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(q.x - 1.4, y - 6); c.lineTo(q.x - 2, y - 2.6); c.stroke(); if (q.st < 2) return; }
    if (q.st !== 2 || s.past) return; const k = ez(q.k), y = q.y, r = rng(inc ? 41 : 77), wind = Math.sin(T * 0.9) * 1.6, dogru = s.L.solids.concat(s.L.ropes).some((o) => o.agac === s.tohum.indexOf(q) && o.yer === q.yer); c.fillStyle = c.strokeStyle = ink; c.lineCap = 'round';
    if (inc) { // incir: duvara yaslanıp tırmanan gövde, geniş yaprak
      const h = dogru ? 214 : 150, w = dogru ? 27 : 8, P = [[q.x, y + 4], [q.x + 5, y - 34], [q.x + w * 0.7, y - 84], [q.x + w - 3, y - 140], [q.x + w + (dogru ? 2 : 0), y - h]], at = govde(c, P, 8.6, 3.6, k, 1);
      for (let i = 0; i < 9; i++) { const t = 0.3 + i * 0.075; if (k < t) continue; const a = at(t), g = ez((k - t) * 4), sd = i % 2 ? 1 : -1, L = (26 + r() * 30) * g * (sd > 0 && dogru ? 0.35 : 1), ex = a[0] + sd * L, ey = a[1] - L * 0.62; c.lineWidth = 2.6 * g; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + sd * L * 0.5, a[1] - L * 0.1, ex, ey); c.stroke(); for (let j = 0; j < 9; j++) { const u = 0.3 + j * 0.1, bx = lerp(a[0], ex, u) + (r() - 0.5) * 12, by = lerp(a[1], ey, u) - 1 + (r() - 0.5) * 9; c.fillStyle = j % 3 ? ink : rgb(mix(pal[2], [70, 96, 60], 0.55)); incirYaprak(c, bx, by, g * (0.7 + r() * 0.5), sd * (0.5 + r()) + wind * 0.03 + (j % 2 ? 0.7 : -0.6)); } if (g > 0.8) { c.fillStyle = '#7d3f58'; c.beginPath(); c.ellipse(ex - sd * 6, ey + 8, 2.7, 3.5, 0, 0, TAU); c.fill(); } c.fillStyle = ink; }
      if (dogru) { c.strokeStyle = rgb(sun, 0.25); c.lineWidth = 0.8; for (let i = 0; i < 12 * k; i++) { const a = at(i / 13); line(c, 0.8, a[0] - 4, a[1] + 1.4, a[0] + 2, a[1] - 0.6); } }
    } else { // zeytin: kalın, burkulmuş, yaşlandıkça yana yatan gövde
      const L = dogru ? 296 : 150, P = dogru ? [[q.x - 6, y + 6], [q.x + 2, y - 5], [q.x + 40, y + 8], [q.x + 120, y + 9], [q.x + 210, y + 9], [q.x + L, y + 7]] : [[q.x, y + 4], [q.x - 7, y - 26], [q.x + 9, y - 50], [q.x + 46, y - 62]], at = govde(c, P, dogru ? 10.5 : 12, dogru ? 7.5 : 4, k, 3);
      for (let i = 0; i < (dogru ? 13 : 7); i++) { const t = (dogru ? 0.16 : 0.45) + i * (dogru ? 0.064 : 0.08); if (k < t) continue; const a = at(t), g = ez((k - t) * 5), up = dogru ? i % 3 !== 1 : true, H = (up ? 34 + r() * 34 : 20 + r() * 16) * g, ex = a[0] + (r() - 0.45) * 66 * g + wind, ey = a[1] + (up ? -H : H); if (dogru && up && a[0] > q.x + 30) { /* üstünden yürünür: yukarı dal geride soluk durur */ c.globalAlpha = 0.5; } c.strokeStyle = c.fillStyle = ink; c.lineWidth = 2.2 * g; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + (ex - a[0]) * 0.2, lerp(a[1], ey, 0.6), ex, ey); c.stroke(); for (let j = 0; j < 54; j++) { const u = 0.25 + (j / 54) * 0.82, yay = 9 + 17 * u * g, bx = lerp(a[0], ex, u) + (r() - 0.5) * yay, by = lerp(a[1], ey, u) + (r() - 0.5) * yay * 0.7, an = r() * TAU + wind * 0.05; c.fillStyle = j % 3 ? ink : rgb(mix(pal[2], [156, 170, 140], 0.55)); c.beginPath(); c.ellipse(bx, by, 5 * g, 1.3 * g, an, 0, TAU); c.fill(); if (j % 7 === 3) { c.fillStyle = '#4d5a2c'; disc(c, bx, by + 3, 1.7 * g, 2.2 * g); } } c.globalAlpha = 1; }
      if (dogru) { c.strokeStyle = rgb(sun, 0.3); c.lineWidth = 1; c.beginPath(); for (let i = 3; i <= 26 * k; i++) { const a = at(i / 26); c[i === 3 ? 'moveTo' : 'lineTo'](a[0], a[1] - 8.4); } c.stroke(); }
    }
    if (q.k < 1 && Math.random() < 0.5) R.burst('dust', q.x + (Math.random() - 0.5) * 20, y, 1, { v: 40, r: 2, w: 20 });
  });
}

const cark = (c, x, y, r, n, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < n * 2; i++) { const u = (i / (n * 2)) * TAU, R = i % 2 ? r : r * 0.84; c.lineTo(Math.cos(u) * R, Math.sin(u) * R); c.lineTo(Math.cos(u + TAU / n / 2.6) * R, Math.sin(u + TAU / n / 2.6) * R); } c.closePath(); c.moveTo(r * 0.5, 0); c.arc(0, 0, r * 0.5, 0, TAU, true); c.fill(); for (let i = 0; i < 4; i++) line(c, r * 0.12, 0, 0, Math.cos((i * TAU) / 4) * r * 0.6, Math.sin((i * TAU) / 4) * r * 0.6); disc(c, 0, 0, r * 0.16); c.restore(); };
const muhurCiz = (c, x, y, T, r = 6) => { lantern(c, x, y, 34, '255,206,110'); c.fillStyle = '#d9a441'; disc(c, x, y, r); c.strokeStyle = '#7a4d12'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r * 0.66, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) line(c, 0.8, x, y, x + Math.cos((i * TAU) / 6) * r * 0.6, y + Math.sin((i * TAU) / 6) * r * 0.6); };

export function makine(R, c, x0, x1, ink, pal, T) { // koca makine: mührü alınınca susar
  const s = R.s, D = s.L.sinek, f = s.sinek; if (!D || D.x1 < x0 - 200 || D.x0 > x1 + 200) return; const y = D.y, X = D.hx + 74, sun = pal[3], tak = f.muhur.st === 0; R.mkv = lerp(R.mkv ?? 1, tak ? 1 : 0, 0.03); R.mka = (R.mka || 0) + 0.016 * R.mkv; const a = R.mka;
  const g2 = rgb(mix(pal[2], pal[1], 0.16)); c.fillStyle = c.strokeStyle = g2; cark(c, X - 58, y - 196, 62, 18, a * 0.7); cark(c, X + 66, y - 232, 78, 22, -a * 0.55); cark(c, X + 6, y - 306, 48, 14, a);
  c.fillStyle = c.strokeStyle = ink; c.beginPath(); c.moveTo(X - 62, y + 2); c.lineTo(X - 46, y - 150); c.lineTo(X - 30, y - 178); c.lineTo(X - 24, y - 262); c.quadraticCurveTo(X + 6, y - 296, X + 36, y - 262); c.lineTo(X + 42, y - 178); c.lineTo(X + 58, y - 150); c.lineTo(X + 74, y + 2); c.fill();
  // yüz: iki gösterge ve ızgara ağız. Mühür gidince ibreler düşer
  for (const d of [-9, 21]) { c.fillStyle = rgb(sun, 0.24 + 0.4 * R.mkv); disc(c, X + d, y - 236, 9); c.strokeStyle = ink; const u = -2.4 + 1.6 * R.mkv + Math.sin(T * 9 + d) * 0.12 * R.mkv; line(c, 1.6, X + d, y - 236, X + d + Math.cos(u) * 7.6, y - 236 + Math.sin(u) * -7.6 * (R.mkv > 0.5 ? 1 : -1)); }
  c.fillStyle = rgb([255, 150, 70], 0.16 + 0.6 * R.mkv * (0.8 + 0.2 * Math.sin(T * 8))); for (let i = 0; i < 6; i++) c.fillRect(X - 11 + i * 6.4, y - 214, 3.4, 13); c.fillStyle = rgb([255, 150, 70], 0.1 + 0.5 * R.mkv); c.beginPath(); c.arc(X + 6, y - 84, 22, 0, TAU); c.fill(); c.fillStyle = ink; cark(c, X + 6, y - 84, 23, 10, -a * 1.6);
  c.strokeStyle = ink; c.lineWidth = 11; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 34, y - 160); c.lineTo(X - 66, y - 122); c.lineTo(D.hx + 6, D.hy + 11); c.stroke(); c.fillRect(D.hx - 15, D.hy + 7, 30, 6); for (const d of [-13, 11]) c.fillRect(D.hx + d, D.hy + 1, 3, 8); c.lineWidth = 9; c.beginPath(); c.moveTo(X + 46, y - 160); c.lineTo(X + 78, y - 110); c.lineTo(X + 66, y - 60); c.stroke();
  c.strokeStyle = rgb(sun, 0.2); c.lineWidth = 1.2; c.beginPath(); c.moveTo(X - 45, y - 150); c.lineTo(X - 29, y - 178); c.lineTo(X - 23, y - 262); c.stroke(); for (let i = 0; i < 8; i++) { c.fillStyle = rgb(sun, 0.2); disc(c, X - 44 + i * 13.4, y - 144, 1.5); }
  if (R.mkv > 0.4 && Math.random() < 0.12) R.burst('smoke', X + 6, y - 290, 1, { v: 40, r: 3, life: 1.6, w: 10 });
  // yuva: mührün aradığı yer
  c.fillStyle = ink; c.beginPath(); c.ellipse(D.ag, y - 1, 17, 4, 0, 0, TAU); c.fill(); c.strokeStyle = s.flags.sinek ? '#ffd98a' : rgb(sun, 0.55); c.lineWidth = 1.2; c.beginPath(); c.ellipse(D.ag, y - 2.4, 9, 2.4, 0, 0, TAU); c.stroke(); if (s.flags.sinek) lantern(c, D.ag, y - 4, 44, '255,206,120');
  // ağ: iki direk arasında, evlerin en çürüğü
  const A = D.ag, w = 40, top = y - 104; c.strokeStyle = c.fillStyle = ink; line(c, 4.4, A - w, y, A - w + 3, top - 8); line(c, 4.4, A + w, y, A + w - 3, top - 2); line(c, 3, A - w - 4, top + 4, A + w + 2, top + 8);
  const tit = f.st === 'ag' ? Math.sin(T * 60) * 1.4 : Math.sin(T * 1.3) * 0.5, cx = A + tit, cy = y - 62, yir = f.ag ? 0 : 1; R.agy = lerp(R.agy || 0, yir, 0.04); c.strokeStyle = rgb(mix(sun, [255, 255, 255], 0.5), 0.5); c.lineWidth = 0.6; const U = [[-w + 3, 34], [-w + 3, 2], [-w + 4, -36], [-14, -34], [14, -33], [w - 4, -32], [w - 3, 0], [w - 2, 36], [16, 40], [-14, 42]];
  U.forEach(([ux, uy], i) => { const s2 = R.agy * (i % 3 ? 1 : 0.2); c.beginPath(); c.moveTo(A + ux, cy + uy); c.quadraticCurveTo(lerp(A + ux, cx, 0.5) + s2 * 5, lerp(cy + uy, cy, 0.5) + s2 * 26, lerp(cx, A + ux + 3, s2), lerp(cy, cy + uy + 34, s2)); c.stroke(); });
  if (R.agy < 0.9) { c.globalAlpha *= 1 - R.agy; for (let k = 1; k <= 7; k++) { c.beginPath(); U.concat([U[0]]).forEach(([ux, uy], i) => { const q = k / 7.6, px = lerp(cx, A + ux, q), py = lerp(cy, cy + uy, q); if (!i) c.moveTo(px, py); else { const [vx, vy] = U[i - 1], mx = (px + lerp(cx, A + vx, q)) / 2, my = (py + lerp(cy, cy + vy, q)) / 2; c.quadraticCurveTo(lerp(mx, cx, 0.12), lerp(my, cy, 0.12) + 0.8, px, py); } }); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { const [ux, uy] = U[i], q = 0.3 + ((i * 37) % 60) / 100; if (Math.sin(T * 1.7 + i * 2) > 0.4) disc(c, lerp(cx, A + ux, q), lerp(cy, cy + uy, q), 0.9); } c.globalAlpha = 1; }
}
export function sinekCiz(R, c, ink, pal, T) {
  const s = R.s, f = s.sinek, D = s.L.sinek; if (!f || Math.abs(D.hx - s.p.x) > 1500) return; const m = f.muhur; if (m.st !== 1) muhurCiz(c, m.x, m.y - (m.st === 0 ? 3 : 1), T); else muhurCiz(c, m.x, m.y + 4, T, 5); if (f.st === 'gider' && f.t > 5) return;
  const v = Math.sign(f.vx) || 1, a = clamp(f.vy * 0.003, -0.5, 0.5); c.save(); c.translate(f.x, f.y); c.scale(v, 1); c.rotate(a); c.fillStyle = c.strokeStyle = '#080605'; for (const d of [-1, 0, 1]) line(c, 0.7, d * 1.8, 1.6, d * 2.6 + 0.6, 5.2 + Math.sin(T * 30 + d) * 0.4); disc(c, -2.6, 0.3, 4.3, 2.9); disc(c, 1.8, -0.4, 2.6, 2.5); disc(c, 4.8, 0, 2, 2); c.fillStyle = '#a5382c'; disc(c, 5.5, -0.4, 1.05); c.fillStyle = 'rgba(240,244,250,.42)'; const w = Math.sin(T * 190) * 0.55; for (const d of [0, 0.35]) { c.save(); c.translate(0.6, -2.2); c.rotate(-0.85 + w - d); c.beginPath(); c.ellipse(-5.4, 0, 6.6, 2.1, 0, 0, TAU); c.fill(); c.restore(); } c.restore();
}

// Karınca kervanı: boş yerin üstünde ot sapından köprüye çıkar
export function karincalar(R, c, x0, x1, ink, pal, T) {
  const s = R.s, D = s.L.karinca, k = s.karinca; if (!D || D.x1 < x0 - 40 || D.x0 > x1 + 40) return; const y = D.y, sun = pal[3], g = k.gor; for (const [a, z] of D.bos) { c.strokeStyle = ink; c.lineWidth = 1.7; c.lineCap = 'round'; const w = z - a, sa = Math.sin(T * 1.1 + a) * 1.2; c.beginPath(); c.moveTo(a - 9, y); c.bezierCurveTo(a + w * 0.12, y - 30, a + w * 0.7 + sa, y - 31, z + 10, y); c.stroke(); c.strokeStyle = rgb(sun, 0.3); c.lineWidth = 0.5; c.beginPath(); c.moveTo(a - 8, y - 1); c.bezierCurveTo(a + w * 0.12, y - 31, a + w * 0.7 + sa, y - 32, z + 9, y - 1); c.stroke(); }
  const yol = (x) => { for (const [a, z] of D.bos) if (x > a - 9 && x < z + 10) { const t = (x - a + 9) / (z - a + 19), w = z - a, u = 1 - t; return [a - 9 + (z - a + 19) * t, y - 3 * u * u * t * 30 - 3 * u * t * t * 31, (3 * u * u * -30 + 60 * 3 * u * t * 0 + 3 * t * t * 31) / (w + 19) * 0.9]; } return [x, y, 0]; };
  for (let q = D.x0; q <= D.x1; q += 260) { c.fillStyle = ink; c.beginPath(); c.moveTo(q - 13, y + 1); c.quadraticCurveTo(q - 4, y - 8, q, y - 8); c.quadraticCurveTo(q + 5, y - 8, q + 13, y + 1); c.fill(); c.fillStyle = rgb(sun, 0.3); disc(c, q, y - 7.6, 2.4, 1); }
  if (g < 0.02) return; const n = Math.floor((D.x1 - D.x0) / 13), of = (T * 15) % 13;
  for (let i = 0; i < n; i++) { let x = D.x0 + i * 13 + of; if (x < x0 - 10 || x > x1 + 10) continue; const id = i - Math.floor((T * 15) / 13), ev = D.x0 + Math.round((x - D.x0) / 260) * 260; if (g < 1 && k.sak > 0) x = lerp(ev, x, ez(g)); const [px, py, a] = yol(x), al = clamp(g * 2.2 - Math.abs(x - ev) * 0.002, 0, 1); c.save(); c.globalAlpha = al; c.translate(px, py - 1.8); c.rotate(clamp(a, -1.2, 1.2)); c.scale(1.35, 1.35); c.fillStyle = c.strokeStyle = ink; const st = T * 22 + id * 1.3; for (const d of [-1.7, 0, 1.7]) line(c, 0.55, d, 0, d + Math.sin(st + d) * 1.3, 2.1); disc(c, -2.5, -0.3, 1.9, 1.35); disc(c, 0, -0.2, 1, 0.9); disc(c, 2.1, -0.5, 1.3, 1.15); line(c, 0.4, 2.8, -1.2, 4.4, -2.4 + Math.sin(st) * 0.3); if (((id % 5) + 5) % 5 === 2) { c.fillStyle = '#e8cf94'; c.beginPath(); c.ellipse(2.8, -4, 2.8, 1.5, -0.4, 0, TAU); c.fill(); } c.restore(); }
}

// Deve ve kum denizi
export function deveCiz(R, c, x0, x1, ink, pal, T, on) {
  const s = R.s, D = s.L.deve, d = s.deve; if (!D || D.x1 < x0 - 300 || D.x0 > x1 + 300) return; const y = D.y, sun = pal[3], hv = (R.dhv ||= new Hayvan('deve')), S = 0.64;
  if (!on) {
    c.strokeStyle = rgb(sun, 0.28); c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = Math.max(D.k0, x0); x <= Math.min(D.k1, x1); x += 9) { const v = y + 3 + i * 5 + Math.sin(x * 0.05 + i * 2 + T * 0.4) * 1.5; c[x <= Math.max(D.k0, x0) ? 'moveTo' : 'lineTo'](x, v); } c.stroke(); }
    for (const e of D.olay) if (e.tur !== 'firtina') { const m = (e.x + e.x1) / 2, w = 52; c.fillStyle = c.strokeStyle = rgb(mix(pal[2], pal[1], 0.06)); c.fillRect(m - w - 18, y - 210, 20, 212); c.fillRect(m + w - 2, y - 190, 20, 192); c.fillRect(m - w - 24, y - 150, w * 2 + 50, 48); c.beginPath(); c.moveTo(m - w - 26, y - 150); c.lineTo(m - w + 6, y - 172); c.lineTo(m + w - 14, y - 163); c.lineTo(m + w + 28, y - 150); c.fill(); const r = rng(m | 0); for (let i = 0; i < 9; i++) { const x = m - w + r() * w * 2, l = 5 + r() * 12; line(c, 1.4, x, y - 103, x + Math.sin(T + i) * 1.5, y - 103 + l * 0.7); } c.fillStyle = rgb(sun, 0.2); c.fillRect(m - w - 22, y - 103, w * 2 + 46, 1.2); }
    const dt = clamp(T - (R.dT ?? T), 0, 0.05); R.dT = T; const kp = d.kapa || 0, id = d.ind || 0; hv.adim(d.x, 1, { dt, v: d.v, yat: d.k, bas: -0.25 + id * 1.15 + kp * 0.42 + Math.sin(T * 0.8) * 0.05, cene: d.st === 'bekler' && Math.sin(T * 0.6) > 0.3 ? Math.max(0, Math.sin(T * 6)) * 0.12 : 0 });
    if (d.x > x0 - 200 && d.x < x1 + 200) { hayvanCiz(c, hv, d.x, y, 1, { ink, uzak: rgb(mix(pal[2], pal[1], 0.12)), isik: rgb(mix(pal[2], sun, 0.42)), yon: 1, olcek: S, goz: kp > 0.4 ? null : rgb(sun, 0.95) });
      const { orta } = hv.iskelet(), hx = d.x + orta[0] * S, hy = y + orta[1] * S; c.fillStyle = '#7a2a25'; c.beginPath(); c.moveTo(hx - 17, hy - 3); c.quadraticCurveTo(hx, hy - 25, hx + 16, hy - 4); c.lineTo(hx + 13, hy + 9); c.lineTo(hx - 13, hy + 9); c.fill(); c.strokeStyle = 'rgba(255,214,150,.6)'; c.lineWidth = 0.8; for (const q of [-9, -3, 3, 9]) line(c, 0.8, hx + q, hy + 9, hx + q, hy + 13); line(c, 0.8, hx - 14, hy + 4, hx + 14, hy + 4); }
    return;
  }
  // fırtına: önce uzaktan uğultu, sonra dünyayı silen kum
  const f = d.fir; if (f > 0.01) { const g = c.createLinearGradient(0, y - 420, 0, y + 40), q = mix(pal[1], [196, 150, 96], 0.6); g.addColorStop(0, rgb(q, 0.35 * f)); g.addColorStop(0.7, rgb(q, 0.74 * f)); g.addColorStop(1, rgb(q, 0.5 * f)); c.fillStyle = g; c.fillRect(x0 - 100, y - 700, x1 - x0 + 200, 900); c.lineCap = 'round'; for (let i = 0; i < 90 * f; i++) { const z = 0.4 + ((i * 53) % 100) / 100, x = x1 + 60 - ((T * (620 + z * 520) + i * 97) % (x1 - x0 + 160)), yy = y - ((i * 71) % 300) + Math.sin(T * 3 + i) * 9; c.strokeStyle = rgb(mix(q, i % 3 ? [255, 236, 200] : [60, 38, 20], 0.5), 0.5 * f * z); line(c, 0.8 + z, x, yy, x + 24 + z * 46, yy - 3); } }
}
// Uzaktaki aslan: sen yürürken yürür, durunca durup bakar
export function uzakAslan(R, c, x0, x1, pal, T, dt) {
  const s = R.s, p = s.p; if (s.past || s.pro) return; for (const q of s.L.uzakAslan) { if (Math.abs(q.x - p.x) > 640) continue; q.hv ||= new Hayvan('aslan'); q.dx ??= -250; const hiz = Math.abs(p.vx) > 20 ? 34 : 0; q.v = lerp(q.v || 0, hiz, 0.04); q.dx += q.v * dt; const a = clamp(1 - Math.abs(q.x - p.x) / 560, 0, 1) * clamp((620 - q.dx) / 200, 0, 1); q.a = lerp(q.a || 0, a, 0.03); if (q.a < 0.02) continue; const bak = q.v < 6 ? 1 : 0; q.hv.adim(0, 1, { v: q.v, dt, bas: bak ? -0.12 : 0.35, cene: 0 }); c.save(); c.globalAlpha = q.a * 0.6; hayvanCiz(c, q.hv, q.x + q.dx, q.y - 12, 1, { ink: rgb(mix(pal[1], pal[2], 0.42)), olcek: 0.82, goz: bak ? rgb(pal[3], 0.9) : null }); c.restore(); }
}
export function evAgi(c, x, y, r, T, sun) { // yıkılan evin çatısında: evlerin en çürüğü
  c.save(); c.strokeStyle = rgb(sun, 0.4); c.lineWidth = 0.7; const n = 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI / 2 + Math.sin(T + i) * 0.006; line(c, 0.7, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r); if (i) for (let k = 1; k < 9; k++) { const b = ((i - 1) / (n - 1)) * Math.PI / 2, q = (k / 9) * r; c.beginPath(); c.moveTo(x + Math.cos(b) * q, y + Math.sin(b) * q); c.quadraticCurveTo(x + Math.cos((a + b) / 2) * q * 0.9, y + Math.sin((a + b) / 2) * q * 0.9, x + Math.cos(a) * q, y + Math.sin(a) * q); c.stroke(); } } c.restore();
}

// ── Güçlenen odalar: yerine konan taşlar, itilen gülle, taşıyan balık
const yaz = (k) => 1 - (1 - k) ** 3;
export function tasCiz(R, c, o, ink, pal, T) { // taş uçurumdan dönerek yükselir, yerine oturunca durur
  const s = R.s, k = s.kpr - o.sira + 1.15; if (k <= 0) { if (s.past) { const y = o.y + 214 + Math.sin(T * 0.9 + o.sira * 2.1) * 5; c.save(); c.globalAlpha *= 0.35; c.translate(o.x + 16, y); c.rotate(Math.sin(T * 0.5 + o.sira) * 0.35 + o.sira); c.fillRect(-15, -8, 30, 16); c.restore(); } return; }
  { const p = s.p, u = p.ground && Math.abs(p.y - o.y) < 3 && Math.abs(p.x - o.x - 15.5) < 18; o.bk ??= 0; o.bv ??= 0; o.br ??= 0; o.bv += (((u ? 1.7 : 0) - o.bk) * 300 - o.bv * 13) / 60; o.bk += o.bv / 60; o.br += ((u ? (p.x - o.x - 15.5) * 0.0035 : 0) - o.br) * 0.16; } // basılan taş ağırlıkla çöker, bastığın yana yatar
  const e = yaz(clamp(k / 1.15, 0, 1)), y = lerp(o.y + 214, o.y, e), a = (1 - e) * (o.sira % 2 ? 2.4 : -2.1), son = clamp((k - 1.15) * 3, 0, 1), vur = Math.sin(son * Math.PI) * 1.6;
  c.save(); c.translate(o.x + 15.5, y + 8 + vur + o.bk); c.rotate(a + o.br); c.beginPath(); c.moveTo(-15.8, -8); c.lineTo(15.8, -8); c.lineTo(13.2 - (o.sira % 3), 9 + (o.sira % 2) * 4); c.lineTo(-12.6 + (o.sira % 2) * 2, 11 - (o.sira % 3) * 2); c.closePath(); c.fill();
  c.strokeStyle = rgb(pal[3], 0.35 + 0.4 * (1 - son)); c.lineWidth = 1; c.beginPath(); c.moveTo(-15, -7.6); c.lineTo(15, -7.6); c.stroke(); c.restore();
}
export function duvarCiz(R, c, o, ink, pal) { // örme duvar ve yıkıldıktan sonra kalan taşlar
  const s = R.s, G = s.L.gulle; if (!s.flags.duvar) {
    c.fillRect(o.x, o.y, o.w, o.h); c.fillRect(o.x - 4, o.y - 5, o.w + 8, 7); c.strokeStyle = rgb(pal[3], 0.16); c.lineWidth = 1; c.beginPath(); for (let i = 0, y = o.y + 13; y < o.y + o.h; y += 14, i++) { c.moveTo(o.x + 1, y); c.lineTo(o.x + o.w - 1, y); const m = o.x + (i % 2 ? 9 : 19); c.moveTo(m, y); c.lineTo(m, y - 14); } c.stroke();
    const k = Math.min(1, s.gul.hasar); if (k > 0.02) { // çatlak vuruş noktasından ağ gibi yayılır, eksilen taşlar dökülür
      const y0 = G.y + Math.cos(0.2) * G.len, r = rng(5); c.strokeStyle = rgb(pal[3], 0.36); c.lineWidth = 0.75; c.beginPath(); for (let i = 0; i < 9; i++) { let x = o.x + 2, y = y0, a = (i / 8 - 0.5) * 2.7; const m = 2 + Math.round(k * 5); for (let q = 0; q < m; q++) { c.moveTo(x, y); a += (r() - 0.5) * 2.1; const l = 3 + r() * 7 * k; x = clamp(x + Math.cos(a) * l * 0.55, o.x + 1, o.x + o.w - 1); y = clamp(y + Math.sin(a) * l * 1.7, o.y + 3, o.y + o.h - 3); c.lineTo(x, y); } } c.stroke();
      if (k > 0.4) { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalCompositeOperation = 'source-over'; c.fillStyle = rgb(pal[1] || pal[3], 0.55); for (const [u, v, w, h] of [[0, -9, 6, 8], [0, 4, 4, 7], [22, -26, 6, 7]]) c.fillRect(o.x + u, y0 + v, w * k, h); c.restore(); } } }
}
export function moloz(R, c, ink, pal, T) { // düşen taşlar: kendi ağırlıklarıyla savrulur, yerde kalır
  const s = R.s, G = s.L.gulle; if (!s.flags.duvar) { R.moloz = null; return; }
  if (!R.moloz) { R.moloz = []; for (let i = 0; i < 26; i++) { const r = Math.random, y = G.zemin - 186 + (i / 26) * 180, d = 1 - Math.abs(y - G.y - 392) / 170; R.moloz.push({ x: G.duvar + 4 + r() * 20, y, vx: 60 + d * 190 * (0.5 + r()), vy: -40 - d * 130 * r(), a: r() * 6, w: (r() - 0.5) * 12, b: 7 + r() * 8, h: 6 + r() * 5, dur: false }); } }
  const dt = clamp(T - (R.moT ?? T), 0, 0.05); R.moT = T;
  for (const q of R.moloz) { if (!q.dur) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; const g = groundY(s.L.pts, q.x) - q.h * 0.4; if (q.y > g && q.vy > 0) { q.y = g; if (q.vy < 70) { q.dur = true; } else { q.vy *= -0.28; q.vx *= 0.45; q.w *= 0.4; } } } c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillRect(-q.b / 2, -q.h / 2, q.b, q.h); c.restore(); }
  c.fillRect(G.duvar + 2, G.zemin - 12, 24, 14);
}
export function gulleCiz(R, c, ink, pal, T) {
  const s = R.s, G = s.L.gulle, g = s.gul, x = G.x + Math.sin(g.a) * G.len, y = G.y + Math.cos(g.a) * G.len; c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 5; c.beginPath(); c.moveTo(G.x - 46, G.y - 6); c.lineTo(G.x + 46, G.y - 6); c.moveTo(G.x - 40, G.y - 6); c.lineTo(G.x - 64, G.y - 330); c.moveTo(G.x + 40, G.y - 6); c.lineTo(G.x + 64, G.y - 330); c.stroke();
  // zincir gergin: gülle hızlıyken ince titrer, bırakınca bir dalga yukarı koşar
  const L = G.len - G.r - 6, n = 34, dx = Math.sin(g.a), dy = Math.cos(g.a), tit = Math.min(1.1, Math.abs(g.w) * 1.6); c.lineWidth = 1.7;
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, q = Math.sin(k * Math.PI) * Math.sin(T * 37 + k * 9) * tit * 0.6; c.save(); c.translate(G.x + dx * L * k + dy * q, G.y + dy * L * k - dx * q); c.rotate(-g.a); c.beginPath(); c.ellipse(0, 0, i % 2 ? 1.1 : 3, 7.2, 0, 0, 7); c.stroke(); c.restore(); }
  // demir: halka, perçinli kuşak, ezikler; ışık hep üstten gelir, gövde zincirle döner
  c.save(); c.translate(x, y); c.rotate(-g.a); c.lineWidth = 3; c.beginPath(); c.ellipse(0, -G.r - 4, 3, 5, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-10, -G.r + 3); c.lineTo(-5, -G.r - 2.4); c.lineTo(5, -G.r - 2.4); c.lineTo(10, -G.r + 3); c.fill(); c.beginPath(); c.arc(0, 0, G.r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, G.r - 0.6, 0, 7); c.clip(); c.rotate(g.a); const gr = c.createRadialGradient(-7, -10, 1, -2, -3, G.r * 1.05); gr.addColorStop(0, rgb(pal[3], 0.34)); gr.addColorStop(0.5, rgb(pal[3], 0.1)); gr.addColorStop(1, rgb(pal[3], 0)); c.fillStyle = gr; c.fillRect(-G.r, -G.r, G.r * 2, G.r * 2); c.rotate(-g.a);
  c.strokeStyle = rgb(pal[3], 0.17); c.lineWidth = 1; c.beginPath(); c.ellipse(0, 1, G.r, 5, 0, 0.1, Math.PI - 0.1); c.stroke(); c.beginPath(); c.ellipse(0, 6, G.r, 5, 0, 0.1, Math.PI - 0.1); c.stroke(); c.fillStyle = rgb(pal[3], 0.24); for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 8, 8.6 - i * i * 0.6, 0.95, 0, 7); c.fill(); } c.restore(); c.restore();
  if (s.p.pull === g && g.zor > 0.6 && Math.random() < 0.3 * g.zor) R.burst('dust', s.p.x + s.p.face * 9, s.p.y, 1, { v: 18, r: 1.5, w: 6, spread: 3 });
}
export function kuleBalik(R, c, col, T) {
  const s = R.s, q = s.tb; if (q.k < 0.01 || !s.past) return; const D = s.L.kule, x = lerp((D.x0 + D.x1) / 2, s.p.x, q.tas ? 0.9 : 0.4); R.kbx = lerp(R.kbx ?? x, x, 0.08);
  c.save(); c.fillStyle = c.strokeStyle = col; c.beginPath(); c.rect(D.x0 - 1, D.ust, D.x1 - D.x0 + 2, 1000); c.clip(); c.globalAlpha = 0.9 * q.k; catfish(c, R.kbx, q.y + 34, T * (q.tas ? 1.5 : 0.7), { scale: 0.86, dir: 1, rot: -Math.PI / 2 + Math.sin(T * 0.8) * 0.05 }); c.restore();
}

// ── Levha, kapı, kol: yük binince çöken, ağırlığıyla kalkan, inince sarsılan düzenek. Benzetimi değiştirmez, yalnız görünüşü yaylandırır
export function mekanik(R, dt) {
  const s = R.s, p = s.p; R.nabiz = (R.nabiz || []).filter((q) => (q.t += dt) < 1);
  for (const o of s.L.plates) {
    if (Math.abs(o.x - p.x) > 900) { o.bs = undefined; continue; } const on = s.signals[o.id], yuk = Math.min(1, (s.wt?.[o.id] || 0) / (o.need || 1)), h = on ? 1 : yuk * 0.42;
    if (o.bs === undefined) { o.bs = h; o.bv = 0; o.on0 = on; o.isi = on ? 1 : 0; } o.bv += ((h - o.bs) * 520 - o.bv * 21) * dt; o.bs += o.bv * dt; o.isi += ((on ? 1 : 0) - o.isi) * Math.min(1, dt * (on ? 9 : 4));
    if (on && !o.on0) { for (const g of s.gates) if (g.ids.includes(o.id)) R.nabiz.push({ a: o.x + o.w / 2, b: g.x + g.w / 2, t: 0 }); R.burst('dust', o.x + 4, o.y, 4, { v: 26, r: 1.7, w: 8, spread: 3 }); R.burst('dust', o.x + o.w - 4, o.y, 4, { v: 26, r: 1.7, w: 8, spread: 3 }); } o.on0 = on;
  }
  for (const g of s.gates) {
    if (Math.abs(g.x - p.x) > 900) { g.vk = undefined; continue; } if (g.vk === undefined) { g.vk = g.k; g.vv = 0; g.hz = 0; g.k0 = g.k; }
    const d = g.k - g.k0; g.hz += (Math.abs(d) / dt - g.hz) * Math.min(1, dt * 14); if (Math.abs(d) < 1e-5 && g.hz < 0.02) g.hz = 0;
    // kapının kütlesi vardır: geç kalkar, üstte vurup oturur, inince zeminden bir kez seker
    g.vv += ((g.k - g.vk) * 420 - g.vv * 25) * dt; g.vk += g.vv * dt; if (g.vk < 0) { g.vk = 0; if (g.vv < -0.35) { g.vv *= -0.22; g.sars = 1; R.burst('dust', g.x + g.w / 2, g.y + g.full, 14, { v: 70, w: 34, r: 2.6, spread: 3 }); } else g.vv = 0; } if (g.vk > 1.02) { g.vk = 1.02; g.vv *= -0.25; g.sars = 0.6; }
    if (g.hz > 0.2 && Math.random() < dt * 9) R.burst('dust', g.x + Math.random() * g.w, g.y - 2, 1, { v: 10, r: 1.3, w: 6, life: 1.1 }); g.sars = Math.max(0, (g.sars || 0) - dt * 3.4); g.k0 = g.k;
  }
  // sandık: kenardan taşınca ağırlık merkezi devirir, havada dönüşünü sürdürür, inince sarsılıp oturur; suda binenin ayağına yatar
  for (const o of s.crates) {
    if (o.trap || Math.abs(o.x - p.x) > 900) continue; o.ac ??= 0; o.av ??= 0; o.bt ??= 0; o.bv ??= 0; const cx = o.x + o.w / 2, bot = o.y + o.h, bin = p.ride === o; let h = 0, k = 240, d = 15;
    const HP = Math.PI / 2, yan = Math.round(o.ac / HP) * HP; if (o.ez) o.ez = Math.max(0, o.ez - dt * 2.2); if (o.inw) { h = Math.sin(R.T * 1.3 + cx * 0.02) * 0.028 + (bin ? clamp((p.x - cx) / o.w, -0.5, 0.5) * 0.24 : 0); k = 26; d = 4.2; const b = bin ? 3.4 : 0; o.bv += ((b - o.bt) * 60 - o.bv * 6) * dt; }
    else { o.bv += (-o.bt * 200 - o.bv * 20) * dt; if (o.hung) h = Math.sin(R.T * 0.9) * 0.03; else if (Math.abs(o.vy) > 40) { k = 0; d = 0.12; if (Math.abs(o.ac - yan) > 0.1 && Math.abs(o.av) < 2.3) o.av += Math.sign(o.ac - yan || 1) * 5 * dt; } else { const L = groundY(s.L.pts, o.x + 2) > bot + 10, Q = groundY(s.L.pts, o.x + o.w - 2) > bot + 10; if (L !== Q) { let n = 0; for (let i = 0; i < 9; i++) if (groundY(s.L.pts, o.x + 2 + (i / 8) * (o.w - 4)) > bot + 10) n++; h = (L ? -1 : 1) * Math.max(0, n / 9 - 0.4) * 1.3; k = 60; d = 6; } else if (R.T - (o.pushed ?? -9) < 0.1 || s.time - (o.pushed ?? -9) < 0.1) h = Math.sin(cx * 0.35) * 0.008; } }
    if (o.vy0 > 160 && Math.abs(o.vy) < 40 && !o.inw) { o.av += (Math.sign(o.ac - yan) || 1) * Math.min(1.6, o.vy0 / 260); R.burst('dust', cx, bot, 8, { v: 50, w: o.w, r: 2.4, spread: 3 }); } h += yan; o.vy0 = o.vy; o.av += ((h - o.ac) * k - o.av * d) * dt; o.ac += o.av * dt; if (yan && Math.abs(o.ac - yan) < 0.012 && Math.abs(o.av) < 0.12) { o.ac -= yan; } // bir yüzünün üstüne oturdu o.bt += o.bv * dt;
  }
  for (const l of s.levers) { const h = l.on ? 0.62 : -0.55; if (l.a === undefined) { l.a = h; l.av = 0; } l.av += ((h - l.a) * 260 - l.av * 17) * dt; l.a += l.av * dt; }
}
export function kapiYeri(g, T) { const k = g.vk ?? g.k, dis = g.hz > 0.15 ? Math.sin((k * g.full) / 5 * Math.PI) * 0.8 : 0, tit = (g.sars || 0) * Math.sin(T * 70) * 1.5; return { y: g.y - g.full * k + dis, dx: tit + (g.hz > 0.15 ? Math.sin(T * 46) * 0.5 : 0) }; }
// Kapının üstündeki çark ve zincirler: kapı kalktıkça döner
export function carkCiz(c, g, ink, sun, y) {
  const k = g.vk ?? g.k, x = g.x + g.w / 2, cy = g.y - 52, a = k * 9; c.save(); c.strokeStyle = rgb(sun, 0.3 + 0.35 * Math.min(1, g.hz || 0)); c.lineWidth = 1.5; c.beginPath(); c.arc(x, cy, 9, 0, TAU); for (let i = 0; i < 8; i++) { const b = a + i * TAU / 8; c.moveTo(x + Math.cos(b) * 9, cy + Math.sin(b) * 9); c.lineTo(x + Math.cos(b) * 12, cy + Math.sin(b) * 12); } for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; c.moveTo(x, cy); c.lineTo(x + Math.cos(b) * 8, cy + Math.sin(b) * 8); } c.stroke();
  c.lineWidth = 1; for (const q of [-9, 9]) { const n = 7, f = ((k * g.full) % 6) / 6; c.beginPath(); for (let i = 0; i < n; i++) { const yy = cy + 6 + (i + (q < 0 ? 1 - f : f)) * 6; if (yy < g.y - 6) { c.moveTo(x + q + 1.3, yy); c.ellipse(x + q, yy, 1.3, 2.6, 0, 0, TAU); } } c.stroke(); } c.restore();
}
// Levhadan kapıya giden iz: basınca toprağın altından bir ışık koşar
export function nabizCiz(R, c) { for (const q of R.nabiz || []) { const u = ez(Math.min(1, q.t / 0.55)), x = lerp(q.a, q.b, u), s = Math.sign(q.b - q.a) || 1, a = q.t < 0.55 ? 1 : 1 - (q.t - 0.55) / 0.45; c.save(); c.lineCap = 'round'; c.globalAlpha = a; lantern(c, x, groundY(R.L.pts, x) - 2, 15, '255,214,132'); c.globalAlpha = 1; for (let i = 0; i < 9; i++) { const xx = x - s * i * 7; if ((xx - q.a) * s < 0) break; const y = groundY(R.L.pts, xx) - 1.2; c.strokeStyle = `rgba(255,214,132,${a * 0.75 * (1 - i / 9)})`; c.lineWidth = 2.6 - i * 0.2; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx - s * 5, groundY(R.L.pts, xx - s * 5) - 1.2); c.stroke(); } c.restore(); } }
