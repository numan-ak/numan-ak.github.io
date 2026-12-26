// Siluet çizimleri: insanlar, yapılar, makineler, balık. Hepsi tek mürekkep rengiyle boyanır.
const TAU = Math.PI * 2;
export function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const line = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const disc = (c, x, y, r, r2 = r) => { c.beginPath(); c.ellipse(x, y, r, r2, 0, 0, TAU); c.fill(); };

export function person(c, x, y, h, o = {}) {
  const { skirt, hat, lean = 0, a1 = [0.3, 0.9], a2 = [-0.25, 0.9], dir = 1, walk = 0, sit } = o;
  c.save(); c.translate(x, y); c.scale(dir * h / 40, h / 40); c.lineCap = c.lineJoin = 'round';
  const drop = sit ? 14 : 0; c.translate(0, drop);
  const nx = Math.sin(lean) * 14, ny = -18 - Math.cos(lean) * 14;
  if (!sit) { for (const k of [0, Math.PI]) { const s1 = Math.sin(walk + k), sw = walk ? Math.max(0, Math.cos(walk + k)) : 0, fx = s1 * 5.5 + (k ? -1.6 : 1.6), fy = -1 - sw * 3.2, kx = fx * 0.5 + 1.2 + sw * 2.6, ky = -9.6 - sw * 1.1; line(c, 3.6, 0, -18, kx, ky); line(c, 3, kx, ky, fx, fy); line(c, 2, fx - 0.8, fy + 0.6, fx + 3, fy + 0.6 + sw * 0.8); } } else { line(c, 4, 0, -17, 9, -20, 9, -14.5); }
  c.beginPath(); c.moveTo(nx - 4.6, ny + 1); c.lineTo(nx + 4.6, ny + 1); c.lineTo(skirt ? 7.5 : 4, skirt ? -5 : -14); c.lineTo(skirt ? -7.5 : -4, skirt ? -5 : -14); c.fill();
  for (const a of [a1, a2]) line(c, 2.6, nx + a[0] * 2, ny + 2, nx + a[0] * 14, ny + 2 + a[1] * 14);
  disc(c, nx + 0.6, ny - 4.6, 4, 4.6);
  if (hat) { c.fillRect(nx - 6, ny - 8.4, 13, 1.7); c.fillRect(nx - 3.6, ny - 12, 8, 4.4); } else if (skirt) { c.beginPath(); c.moveTo(nx - 5.6, ny + 3); c.quadraticCurveTo(nx - 6, ny - 11, nx + 1.5, ny - 10); c.lineTo(nx + 1, ny + 3); c.fill(); }
  c.restore();
}

export function lantern(c, x, y, r, col = '255,196,110') {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},.95)`); g.addColorStop(0.12, `rgba(${col},.42)`); g.addColorStop(1, `rgba(${col},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

export function goat(c, x, y, t, dir = -1) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.lineCap = 'round';
  const b = Math.sin(t * 2) * 0.5;
  disc(c, 0, -10 + b, 7.5, 4);
  for (const [k, d] of [[-5, 0], [-3.5, 1], [4, 0], [5.5, 1]]) line(c, 1.6, k, -8, k + d * 0.6, 0);
  line(c, 3.4, 6, -11 + b, 9.5, -16 + b); disc(c, 11, -17 + b, 3.4, 2.2);
  line(c, 1.1, 9.5, -18.5 + b, 7.5, -22.5 + b); line(c, 1.1, 10.5, -19 + b, 9.3, -23 + b);
  line(c, 1.5, 8.6, -17 + b, 6.4, -15.6 + b); line(c, 1.2, -7, -12 + b, -9.5, -14 + b);
  c.restore();
}

export function house(c, x, y, w, h, r, o = {}) {
  c.beginPath(); c.rect(x, y - h, w, h);
  c.rect(x - 4, y - h - 5, w + 8, 7);
  if (r() > 0.4) c.rect(x + w * r() * 0.6 + 6, y - h - 20, 10, 18);
  if (o.half) { c.rect(x + w * 0.45, y - h - 34, w * 0.55, 36); }
  c.fill();
  if (o.win) {
    const n = Math.max(1, Math.floor(w / 46));
    for (let i = 0; i < n; i++) for (let j = 0; j < Math.max(1, Math.floor(h / 70)); j++) {
      const wx = x + (w / n) * (i + 0.5) - 6, wy = y - h + 22 + j * 58;
      c.save(); c.fillStyle = o.win(i, j); c.beginPath(); c.moveTo(wx, wy + 22); c.lineTo(wx, wy + 5); c.arc(wx + 6, wy + 6, 6, Math.PI, 0); c.lineTo(wx + 12, wy + 22); c.fill(); c.restore();
    }
  }
}

export function minaret(c, x, y, h, w = 13) {
  c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.62, y - h * 0.12); c.lineTo(x - w * 0.55, y - h * 0.68); c.lineTo(x - w * 1.05, y - h * 0.71); c.lineTo(x - w * 1.05, y - h * 0.75); c.lineTo(x - w * 0.45, y - h * 0.75); c.lineTo(x - w * 0.42, y - h * 0.86);
  c.quadraticCurveTo(x - w * 0.3, y - h * 0.93, x, y - h); c.quadraticCurveTo(x + w * 0.3, y - h * 0.93, x + w * 0.42, y - h * 0.86);
  c.lineTo(x + w * 0.45, y - h * 0.75); c.lineTo(x + w * 1.05, y - h * 0.75); c.lineTo(x + w * 1.05, y - h * 0.71); c.lineTo(x + w * 0.55, y - h * 0.68); c.lineTo(x + w * 0.62, y - h * 0.12); c.lineTo(x + w, y); c.fill();
}

export function poplar(c, x, y, h, r, bare) {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  if (bare) { // çıplak, rüzgârla eğilmiş ağaç
    const grow = (px, py, a, l, w, n) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; line(c, w, px, py, ex, ey); if (n) { grow(ex, ey, a + (r() - 0.5) * 0.35, l * (0.74 + r() * 0.14), w * 0.72, n - 1); if (r() > 0.18) grow(ex, ey, a + (r() > 0.5 ? 1 : -1) * (0.4 + r() * 0.5), l * (0.45 + r() * 0.3), w * 0.5, n - 1); } };
    grow(0, 2, -Math.PI / 2 + (r() - 0.5) * 0.18, h * 0.25, h * 0.034, 6);
  } else { // kavak: ince alev biçimi
    line(c, h * 0.022, 0, 0, 0, -h * 0.4); const n = 30, L = [], R = [];
    for (let i = 0; i <= n; i++) { const k = i / n, w = h * 0.085 * Math.sin(Math.PI * k ** 0.62) ** 0.8; L.push([-w * (0.82 + r() * 0.36), -h * (0.13 + k * 0.87)]); R.push([w * (0.82 + r() * 0.36), -h * (0.13 + k * 0.87)]); }
    c.beginPath(); L.concat(R.reverse()).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
  }
  c.restore();
}

export function crane(c, x, y, h) {
  c.save(); c.translate(x, y); const w = h * 0.05;
  line(c, 2.4, -w, 0, -w, -h); line(c, 2.4, w, 0, w, -h);
  for (let i = 0; i < 14; i++) { const a = (-h * i) / 14, b = (-h * (i + 1)) / 14; line(c, 1.2, -w, a, w, b, -w, b); }
  line(c, 2.4, -h * 0.35, -h, h * 0.85, -h); line(c, 1.5, 0, -h * 1.16, h * 0.8, -h); line(c, 1.5, 0, -h * 1.16, -h * 0.33, -h); line(c, 2, 0, -h * 1.16, 0, -h);
  c.fillRect(-h * 0.35, -h, h * 0.09, h * 0.07); line(c, 1, h * 0.55, -h, h * 0.55, -h * 0.6);
  c.restore();
}

export function pylon(c, x, y, h) {
  c.save(); c.translate(x, y); const w = h * 0.13;
  line(c, 2.2, -w, 0, -w * 0.2, -h * 0.7, 0, -h, w * 0.2, -h * 0.7, w, 0);
  for (let i = 0; i < 6; i++) { const k = i / 6, k2 = (i + 1) / 6, a = w * (1 - k * 0.8), b = w * (1 - k2 * 0.8); line(c, 1.1, -a, -h * 0.7 * k, b, -h * 0.7 * k2); line(c, 1.1, a, -h * 0.7 * k, -b, -h * 0.7 * k2); }
  for (const k of [0.68, 0.8]) line(c, 2, -w * 1.5, -h * k, w * 1.5, -h * k);
  c.restore();
}

export function excavator(c, x, y, t, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.roundRect(-44, -18, 88, 18, 9); c.fill(); c.fillRect(-34, -48, 60, 32); c.fillRect(-4, -70, 28, 26);
  const a = Math.sin(t * 0.7) * 0.12;
  line(c, 9, 20, -44, 66, -96 + a * 60, 112, -52 + a * 90); c.beginPath(); c.moveTo(104, -58 + a * 90); c.lineTo(124, -50 + a * 90); c.lineTo(116, -28 + a * 90); c.lineTo(98, -34 + a * 90); c.fill();
  c.restore();
}

export function cart(c, x, y, t) {
  c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round';
  for (const k of [-24, 22]) { c.lineWidth = 2.6; c.beginPath(); c.arc(k, -11, 11, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; line(c, 1.2, k - Math.cos(a) * 10, -11 - Math.sin(a) * 10, k + Math.cos(a) * 10, -11 + Math.sin(a) * 10); } }
  c.fillRect(-42, -26, 84, 7); c.fillRect(-36, -44, 26, 19); c.fillRect(-12, -39, 20, 14);
  disc(c, 20, -33, 14, 9); disc(c, -20, -49, 13, 7); line(c, 2, -4, -39, -4, -62, 14, -62, 14, -40);
  line(c, 3, 42, -22, 78, -24);
  // eşek
  c.translate(92, 0); const n = Math.sin(t * 1.3) * 1.5; disc(c, 0, -24, 16, 8); for (const k of [-11, -8, 9, 12]) line(c, 2.8, k, -20, k, 0); line(c, 6.5, 12, -27, 22, -37 + n); disc(c, 27, -36 + n, 7, 3.8); line(c, 2, 22, -40 + n, 20, -48 + n); line(c, 2, 24, -40 + n, 24, -48 + n);
  c.restore();
}

export function wreck(c, x, y) {
  c.save(); c.translate(x, y); c.rotate(-0.16);
  c.beginPath(); c.moveTo(-62, -30); c.quadraticCurveTo(-40, 6, 10, 6); c.quadraticCurveTo(50, 4, 66, -26); c.quadraticCurveTo(10, -12, -62, -30); c.fill();
  c.lineCap = 'round'; for (let i = 0; i < 5; i++) line(c, 2.2, -36 + i * 18, -6, -42 + i * 20, -30 - (i % 2) * 8); line(c, 2.6, 10, -8, 20, -66); c.restore();
}

// Yayın balığı: baş +x yönünde
export function catfish(c, x, y, t, o = {}) {
  const { scale = 1, mouth = 0, dir = 1, rot = 0, eye } = o;
  c.save(); c.translate(x, y); c.scale(dir * scale, scale); c.rotate(rot); c.lineCap = 'round';
  const N = 18, up = [], dn = [];
  for (let i = 0; i <= N; i++) { const k = i / N, bx = 20 - k * 250, wv = Math.sin(t * 4 - k * 4.4) * k * 22, w = (k < 0.14 ? 20 + k * 90 : 32.6 * (1 - ((k - 0.14) / 0.86) ** 1.25)) + 2; up.push([bx, wv - w * 0.9]); dn.push([bx, wv + w]); }
  c.beginPath(); c.moveTo(44, -4 - mouth * 9); up.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(-262, up[N][1] - 22); c.lineTo(-250, up[N][1] + 4); c.lineTo(-264, dn[N][1] + 26); dn.reverse().forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(40, 8 + mouth * 20); c.lineTo(8, 2 + mouth * 4); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-28, -22); c.lineTo(-48, -50); c.lineTo(-58, -22); c.fill(); c.beginPath(); c.moveTo(-10, 22); c.lineTo(-46, 46); c.lineTo(-44, 20); c.fill();
  for (const [sx, sy, l, s] of [[40, -6 - mouth * 9, 86, -1], [38, 8 + mouth * 18, 62, 1], [30, 12 + mouth * 14, 46, 1.4]]) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + l * 0.4, sy + s * 16, sx + l * 0.6, sy + s * 34 + Math.sin(t * 3) * 10, sx + l, sy + s * 20 + Math.sin(t * 3 + 1) * 16); c.stroke(); }
  if (eye) { c.fillStyle = eye; disc(c, 18, -13, 2.6); }
  c.restore();
}

// ── Yeni bölümlerin eşyaları
export function hoard(c, x, y, r) { // yığılmış eşya: sandalye, bavul, saat, çerçeve
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const k = i / 26, px = (r() - 0.5) * 190 * (1 - k * 0.75), py = Math.min(-2, -82 * Math.max(0, 1 - Math.abs(px) / 116) + 5 - r() * (i > 20 ? 9 : 2)); c.save(); c.translate(px, py); c.rotate((r() - 0.5) * 0.9); const q = r(); if (q < 0.3) c.fillRect(-15, -20, 30, 20); else if (q < 0.5) { line(c, 2.4, -8, 0, -8, -26); line(c, 2.4, -8, -11, 8, -11, 8, 0); } else if (q < 0.65) { c.lineWidth = 3; c.strokeRect(-11, -28, 22, 28); } else if (q < 0.8) disc(c, 0, -10, 11); else c.fillRect(-20, -9, 40, 9); c.restore(); }
  c.beginPath(); c.moveTo(-112, 1); c.quadraticCurveTo(-60, -46, 0, -76); c.quadraticCurveTo(60, -46, 112, 1); c.fill(); c.restore();
}
export function crowd(c, x, y, t, n = 9) { for (let i = 0; i < n; i++) { const px = x + ((i * 41 + t * 13) % (n * 41)) - 120; person(c, px, y, 40 + (i % 3) * 3, { hat: i % 2 === 0, skirt: i % 3 === 1, lean: 0.24, walk: t * 2.6 + i * 1.7, a1: [0.1, 0.95], a2: [-0.1, 0.95] }); } }
export function arches(c, x, y, w, h, n) { c.beginPath(); c.rect(x, y - h, w, h + 40); for (let i = 0; i < n; i++) { const a = w / n, cx = x + a * (i + 0.5), rw = a * 0.33, t = y - h * 0.62; c.moveTo(cx + rw, y + 40); c.lineTo(cx + rw, t); c.arc(cx, t, rw, 0, Math.PI, true); c.lineTo(cx - rw, y + 40); c.closePath(); } c.fill('evenodd'); }
export function frame(c, x, y, t) { line(c, 6, x - 24, y, x - 24, y - 88, x + 24, y - 88, x + 24, y); const o = 0.35 + 0.12 * Math.sin(t * 0.6); c.beginPath(); c.moveTo(x - 21, y); c.lineTo(x - 21, y - 85); c.lineTo(x - 21 + 40 * o, y - 78); c.lineTo(x - 21 + 40 * o, y + 5); c.fill(); }
export function head(c, x, y, h) { // dev profil: kızın kendisi
  c.save(); c.translate(x, y); c.scale(h / 100, h / 100); c.beginPath(); c.moveTo(-60, 40); c.quadraticCurveTo(-44, 2, -22, -6); c.quadraticCurveTo(-56, -30, -44, -66); c.quadraticCurveTo(-28, -98, 8, -90); c.quadraticCurveTo(34, -82, 34, -58); c.lineTo(45, -42); c.lineTo(35, -38); c.quadraticCurveTo(38, -26, 28, -20); c.quadraticCurveTo(10, -14, 12, -4); c.quadraticCurveTo(40, 4, 54, 40); c.fill(); c.restore();
}
export { line, disc };
