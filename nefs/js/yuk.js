// Sal: evinden kalanı sırtında taşır. Sala bindiğinde de indirmez; oysa sal onu da yükünü de zaten taşıyordur
import { lantern, line, disc, rng } from './art.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
export const SALW = 156;

export const yukBas = (s) => { const Y = s.L.yuk; if (!Y) { s.yk = s.sal = null; return; } const son = s.p.x > Y.e + Y.w - 20; s.yk = { st: son ? 'gitti' : 'yok', n: son ? 3 : 0, agir: 0, ind: 0, x: 60, t: 0, ah: true }; s.sal = { x: son ? Y.e + 240 : Y.e + 2, y: Y.y + 2, w: SALW, h: 11, vx: 0, yol: 0, look: 'sal' }; };
export const salda = (s) => { const q = s.sal, p = s.p; return !!q && p.ground && Math.abs(p.y - q.y) < 3 && p.x > q.x - 4 && p.x < q.x + q.w + 4; };
export const yukHiz = (s) => (s.yk?.st === 'sirt' ? Math.max(0.3, 1 - 0.09 * s.yk.n - 0.42 * s.yk.agir) : 1);
// Yük sırttayken zıplanmaz, nefes de tutulamaz: göğsüne basar
export const yukGirdi = (s, inp) => (s.yk?.st === 'sirt' && (inp.jump || inp.hold) ? { ...inp, jump: false, hold: false } : inp);
export function yukAdim(s, inp, dt) {
  const Y = s.L.yuk, k = s.yk, q = s.sal, p = s.p; if (!Y || (k.st !== 'sirt' && (p.x < Y.par[0] - 900 || p.x > Y.e + Y.w + 1200))) return;
  const on = salda(s), e = !!inp.act && !k.ah, L0 = Y.e + 2, L1 = Y.e + Y.w - SALW - 2; k.ah = !!inp.act; k.t += dt;
  if (k.st === 'yok') { if (p.ground && p.x > Y.par[0] - 4 && p.x < Y.e) { k.st = 'sirt'; k.n = 1; k.t = 0; p.eg = 0.46; s.emit('yukal', { n: 0 }); } }
  else if (k.st === 'sirt') {
    if (k.n < 3 && p.ground && p.x > Y.par[k.n] - 4) { p.eg = 0.46; k.t = 0; s.emit('yukal', { n: k.n }); k.n++; }
    k.agir = on ? k.agir + dt * 0.082 : Math.min(0.42, k.agir + (Math.abs(p.vx) * dt) / 1500); if (on && k.agir > 0.62 && !k.zor) { k.zor = true; s.emit('yukzor'); }
    k.ind = p.ground && Math.abs(p.vx) < 14 && (inp.y || 0) > 0.45 ? k.ind + dt : 0;
    if (k.ind > 0.6) { k.ind = 0; k.t = 0; k.st = on ? 'sal' : 'yer'; const x = p.x - p.face * 21; k.x = on ? clamp(x - q.x, 26, SALW - 26) : x; k.y = p.y; s.emit('yukin', { on, x }); return; }
    if (k.agir >= 1) { s.emit('yukcok', { x: p.x, y: q.y }); k.st = 'batti'; k.t = 0; s.die('drown'); return; }
  } else if (k.st === 'yer') {
    k.agir = Math.max(0, k.agir - dt * 0.8); if (on && !k.sor) { k.sor = true; s.emit('yuksor'); } if (!on) k.sor = false;
    if (p.ground && p.state === 'free' && !p.low && Math.abs(p.x - k.x) < 26) { s.near = 'al'; if (e) { k.st = 'sirt'; k.t = 0; p.eg = 0.46; s.emit('yukal', { n: -1 }); } }
  } else if (k.st === 'sal') { k.agir = Math.max(0, k.agir - dt * 0.8); if (k.t > 2.6 && !k.haf) { k.haf = true; s.emit('yukhafif'); } }
  // İpi çeken görünmez. Yükü geride bırakanı da, yalnız yükü de götürmez
  const git = on && p.x > q.x + 22 && (k.st === 'sirt' || k.st === 'sal'), don = k.st === 'gitti', ox = q.x; if (k.st === 'sal' && q.x >= L1 && p.ground && !on && p.x > Y.e + Y.w + 12) { k.st = 'gitti'; k.t = 0; s.emit('salgit'); }
  q.vx = toward(q.vx, git && q.x < L1 ? (k.st === 'sal' ? 88 : 44) : don && k.t > 1.4 && q.x > Y.e + 240 ? -52 : 0, 46 * dt); q.x = clamp(q.x + q.vx * dt, L0, L1); if (q.x !== ox + q.vx * dt) { if (q.x === L1 && q.vx > 5) s.emit('salvar', { x: q.x + SALW }); q.vx = 0; }
  q.yol += Math.abs(q.x - ox); if (on) p.x += q.x - ox;
}
// Yükün altındaki beden: belden bükülür, elleri bağa yapışır, ağırlaştıkça dizleri çözülür
export function yukPoz(s, r, t) {
  const k = s.yk; if (k?.st !== 'sirt' || s.dead || s.p.eg > 0) return r; const a = k.agir, w = 0.34 + 0.09 * k.n + 0.44 * a, ti = a > 0.55 ? Math.sin(t * 37) * (a - 0.55) * 1.4 : 0, hip = Math.min(-8, (r.hip ?? -16) + 0.7 * k.n + 5.2 * a) + ti * 0.4, nx = Math.sin(w) * 10.5, ny = hip - Math.cos(w) * 10.5, i = ez(k.ind / 0.5);
  return { ...r, lean: w + 0.3 * i, hip: hip + 3.5 * i, h1: [nx + 1.6, ny + 3 + ti], h2: [nx + 0.4, ny + 4.2 - ti], z1: 2.4, z2: -2.4, head: -0.36 - 0.12 * a + ti * 0.05, k: 24 };
}

// Üç parça: örtüye sarılı yatak, pencere, kapı. Üst üste, birbirine bağlı
function yuk(c, n, ink, isik, T, a) {
  c.lineCap = c.lineJoin = 'round'; const s = Math.sin(T * 2.1) * 0.6 * (0.4 + a);
  if (n > 2) { c.save(); c.translate(-9 + s * 0.6, -25); c.rotate(-0.2 + s * 0.012); c.fillStyle = '#1c120c'; c.fillRect(-12, -36, 24, 62); c.fillStyle = '#2a1b11'; c.fillRect(-9, -32, 18, 22); c.fillRect(-9, -5, 18, 26); c.strokeStyle = isik; c.lineWidth = 0.7; c.strokeRect(-12, -36, 24, 62); c.strokeRect(-9, -32, 18, 22); c.strokeRect(-9, -5, 18, 26); c.fillStyle = '#c89a4e'; disc(c, 8.4, -7, 1.3); c.restore(); }
  if (n > 1) { c.save(); c.translate(-3 + s * 0.35, -30); c.rotate(0.24 + s * 0.02); c.fillStyle = 'rgba(255,196,120,.2)'; c.fillRect(-13, -14, 26, 28); c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(-13, -14, 26, 28); line(c, 1.8, 0, -14, 0, 14); line(c, 1.8, -13, 0, 13, 0); c.strokeStyle = isik; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-14.4, 15); c.lineTo(-14.4, -15.4); c.lineTo(14.4, -15.4); c.stroke(); c.strokeStyle = 'rgba(255,240,214,.5)'; line(c, 0.6, -10, -4, -4, -11); c.restore(); }
  const g = c.createRadialGradient(-4, -14, 2, 0, -8, 20); g.addColorStop(0, '#8d3c31'); g.addColorStop(1, '#3a1614'); c.fillStyle = g; c.beginPath(); c.moveTo(-15, -3); c.bezierCurveTo(-19, -13, -11, -20, -2, -19); c.bezierCurveTo(9, -20, 17, -14, 15, -4); c.bezierCurveTo(14, 2, -13, 2, -15, -3); c.fill(); c.strokeStyle = isik; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-15.5, -6); c.bezierCurveTo(-17, -14, -10, -19.4, -2, -18.6); c.stroke();
  c.strokeStyle = 'rgba(20,6,5,.55)'; c.lineWidth = 0.7; for (const u of [-9, -3, 4, 10]) { c.beginPath(); c.moveTo(u * 0.3, -18); c.quadraticCurveTo(u, -12, u * 1.1, -2); c.stroke(); } c.fillStyle = '#a34a3c'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(d * 6, -25, d * 9, -20); c.quadraticCurveTo(d * 5, -18.6, 0, -18); c.fill(); }
  c.strokeStyle = '#b9a27c'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(0, -11, 14, -7); if (n > 1) { c.moveTo(-10, -4); c.quadraticCurveTo(-18, -34, -4, -45); c.moveTo(11, -5); c.quadraticCurveTo(14, -30, 4, -46); } c.stroke();
}
// Yalnız duran parçalar: yıkılan evden yola saçılmış
function parca(c, i, x, y, ink, isik, T) { c.save(); c.translate(x, y); if (i === 0) yuk(c, 1, ink, isik, 0, 0); else if (i === 1) { c.translate(0, -14); c.rotate(-0.32); c.fillStyle = 'rgba(255,196,120,.16)'; c.fillRect(-13, -14, 26, 28); c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(-13, -14, 26, 28); line(c, 1.8, 0, -14, 0, 14); line(c, 1.8, -13, 0, 13, 0); c.strokeStyle = isik; c.lineWidth = 0.6; c.strokeRect(-14.5, -15.5, 29, 31); } else { c.rotate(-1.42); c.translate(4, -8); c.fillStyle = '#1c120c'; c.fillRect(-4, -14, 9, 62); c.strokeStyle = isik; c.lineWidth = 0.7; c.strokeRect(-4, -14, 9, 62); c.fillStyle = '#c89a4e'; disc(c, 0, 14, 1.4); } c.restore(); }

export function yukCiz(R, c, x0, x1, ink, sun, T, past, on) {
  const s = R.s, Y = s.L.yuk, k = s.yk, q = s.sal, p = s.p; if (!Y || x1 < Y.par[0] - 200 || x0 > Y.e + Y.w + 300) return; const isik = `rgba(${sun.map((v) => v | 0).join()},.34)`; c.save(); c.lineCap = 'round';
  const bob = Math.sin(T * 1.1) * 1.1, egim = clamp(salda(s) ? (p.x - q.x - SALW / 2) / 5200 : 0, -0.02, 0.02) + Math.sin(T * 0.8) * 0.004, W = (f) => { c.save(); c.translate(q.x + SALW / 2, q.y + bob * 0.5); c.rotate(egim); f(); c.restore(); };
  if (on) { // sırttaki yük kızın arkasında, eğilişiyle birlikte
    if (k.st === 'sirt' && R.girl.q && !s.dead) { const h = R.girl.toWorld(p, Math.sin(R.girl.q.lean) * 8 - 4.4, R.girl.q.hip - Math.cos(R.girl.q.lean) * 7), b = ez(k.t / 0.45), i = ez(k.ind / 0.6); c.translate(lerp(p.x + p.face * 10, h[0], b) - p.face * 9 * i, lerp(p.y, h[1] + 1, b) + 9 * i); c.scale(p.face, 1); c.rotate((-0.5 + R.girl.q.lean * 0.62) * b - 0.3 * i); yuk(c, k.n, ink, isik, T, k.agir); } c.restore(); return;
  }
  for (let i = k.n; i < 3; i++) parca(c, i, Y.par[i] + 8, Y.y, ink, isik, T);
  // iki kıyının direkleri ve aradaki ip: sal onun boyunca gider
  const ip = Y.y - 47, dx = [Y.e - 16, Y.e + Y.w + 16], mx = q.x + SALW - 20; c.strokeStyle = c.fillStyle = ink; for (const x of dx) { line(c, 6, x, Y.y + 4, x, ip - 9); line(c, 3, x - 8, ip - 2, x + 8, ip - 2); } c.lineWidth = 1.7; const kav = (a, b, d) => { c.moveTo(a, ip); c.quadraticCurveTo((a + b) / 2, ip + d, b, ip); }; c.beginPath(); kav(dx[0], mx, clamp((mx - dx[0]) * 0.05, 1, 26)); kav(mx, dx[1], clamp((dx[1] - mx) * (Math.abs(q.vx) > 4 ? 0.012 : 0.05), 1, 26)); c.stroke();
  c.strokeStyle = isik; c.lineWidth = 0.5; c.setLineDash([3, 5]); c.lineDashOffset = -q.yol; c.beginPath(); kav(mx, dx[1], clamp((dx[1] - mx) * (Math.abs(q.vx) > 4 ? 0.012 : 0.05), 1, 26)); c.stroke(); c.setLineDash([]);
  if (k.st === 'batti') { const u = k.t += 1 / 60; c.save(); c.globalAlpha = clamp(1.6 - u * 0.6, 0, 1); c.translate(p.x - 6, q.y + 14 + u * 30); c.rotate(u * 0.3); yuk(c, 3, ink, isik, T, 0); c.restore(); }
  W(() => { const h = SALW / 2; c.fillStyle = ink; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(-h + 9 + i * 17.2, 8, 8.8, 7.4, 0, 0, TAU); c.fill(); } c.fillRect(-h, -0.6, SALW, 5.4); c.strokeStyle = isik; c.lineWidth = 0.8; line(c, 0.8, -h + 1, -0.4, h - 1, -0.4); const r = rng(9); c.strokeStyle = 'rgba(0,0,0,.6)'; for (let i = 1; i < 13; i++) line(c, 0.8, -h + i * 12 + r() * 3, 0, -h + i * 12 + r() * 3, 4.6); c.strokeStyle = ink; line(c, 4.4, h - 20, 2, h - 20, -46); line(c, 3, h - 34, 2, h - 20, -20); disc(c, h - 20, -48, 4.6); c.strokeStyle = isik; line(c, 0.6, h - 21.6, 0, h - 21.6, -44); lantern(c, h - 20, -36, 40, '255,196,110'); c.fillStyle = '#ffe2a4'; disc(c, h - 20, -36, 1.8);
    if (k.st === 'sal' || k.st === 'gitti') { c.translate(k.x - h, 0); c.scale(1, 1 - 0.1 * Math.exp(-k.t * 5) * Math.cos(k.t * 22)); yuk(c, 3, ink, isik, T, 0); } });
  if (k.st === 'yer') { c.save(); c.translate(k.x, k.y); yuk(c, k.n, ink, isik, T, 0); c.restore(); }
  // suda ardında kalan iz
  if (Math.abs(q.vx) > 6) { c.strokeStyle = isik; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i < 5; i++) { const u = ((T * 0.5 + i / 5) % 1), x = (q.vx > 0 ? q.x : q.x + SALW) - Math.sign(q.vx) * u * 70; c.moveTo(x - 9, q.y + 9 + u * 3); c.lineTo(x + 9, q.y + 9 + u * 3); } c.stroke(); }
  c.restore();
}
