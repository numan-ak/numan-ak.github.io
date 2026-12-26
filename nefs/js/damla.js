// Damlalar: her damlanın içinde bir güneş vardır. Damlayı tutmak isteyen onunla düşer; başını kaldıran ışığın nereden geldiğini görür
import { lantern, line, disc } from './art.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ez = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const damlaBas = (s) => { const D = s.L.damla; s.dam = D ? { bak: 0, ac: 0, acik: false, dur: 0, say: 0, d: D.yer.map((q) => ({ ...q, y0: q.y, vy: 0, t: 0, st: 0 })) } : null; };
export const damlaVar = (s, o) => (o.damla === 'yol' ? s.dam.acik : !s.dam.acik && s.dam.d[o.damla].st < 2);
export const damlaBolge = (s) => { const D = s.L.damla; return D && s.p.x > D.x0 - 170 && s.p.x < D.x1 + 40; };
export function damlaAdim(s, inp, dt) {
  const D = s.L.damla, m = s.dam, p = s.p; if (!D || !damlaBolge(s)) return;
  const de = (n) => { if (!s.said.has('dm' + n)) { s.said.add('dm' + n); s.emit('damla', { n }); } };
  if (p.x > D.x0 - 90) de(0);
  if (!m.acik) {
    const dur = p.ground && Math.abs(p.vx) < 6 && !p.low && p.x < D.x0 + 4, yuk = (inp.y || 0) < -0.4; m.dur = dur ? m.dur + dt : 0; m.bak = clamp(m.bak + (dur && yuk ? dt : -dt * 1.2), 0, 2);
    if (m.bak > 1.7) { m.acik = true; s.emit('damlaAc', { x: p.x }); de(2); }
  } else { m.ac = Math.min(1, m.ac + dt * 0.42); if (p.x > D.x0 + 230) de(3); if (p.x > D.x1 - 90) de(4); }
  m.d.forEach((q, i) => {
    if (q.st === 2) return; const dx = p.x - q.x, alt = p.ground && Math.abs(dx) < 27 && Math.abs(p.y - D.y) < 3;
    if (!m.acik && q.st === 0) { q.t = alt ? q.t + dt : Math.max(0, q.t - dt * 0.4); if (q.t > 0.55) { q.st = 1; q.vy = 0; s.emit('damlaKop', { x: q.x, y: q.y }); } }
    if (q.st === 1 || (!m.acik && Math.abs(dx) < 11 && p.y - 36 < q.y + 7 && p.y > q.y)) { if (q.st === 1) { q.vy += 980 * dt; q.y += q.vy * dt; } const bas = Math.abs(dx) < 9 && q.y > p.y - s.h - 2 && q.y < p.y; if (q.st === 0 || bas || q.y > D.y - 2) { q.st = 2; m.say++; s.emit('damlaKir', { x: q.x, y: Math.min(q.y, D.y), i, bas }); de(1); } }
  });
}

export function damlaCiz(R, c, ink, T) {
  const s = R.s, D = s.L.damla, m = s.dam; if (!D || Math.abs(s.p.x - (D.x0 + D.x1) / 2) > 1100) return; const ac = ez(m.ac), ip = m.dur > 7 ? 0.5 + 0.5 * Math.sin((m.dur - 7) * 1.4 - 1.57) : 0, gz = Math.max(ac, ez(m.bak / 1.7) * 0.5, ip * 0.22), kx = (D.x0 + D.x1) / 2, ky = D.y - 620;
  c.save(); c.lineCap = 'round';
  if (gz > 0.01) { // ışığın geldiği yer damlaların üstündedir; her damlaya aynı ışık iner
    c.save(); c.globalCompositeOperation = 'lighter'; for (const q of m.d) { const g = c.createLinearGradient(kx, ky, q.x, q.y0); g.addColorStop(0, `rgba(255,236,196,${0.34 * gz})`); g.addColorStop(1, `rgba(255,236,196,${0.05 * gz})`); c.fillStyle = g; const w = 7 + Math.sin(T * 0.7 + q.x) * 1.4; c.beginPath(); c.moveTo(kx - 20, ky); c.lineTo(kx + 20, ky); c.lineTo(q.x + w, q.y0); c.lineTo(q.x + w * 1.5, D.y); c.lineTo(q.x - w * 1.5, D.y); c.lineTo(q.x - w, q.y0); c.fill(); } c.restore();
    lantern(c, kx, ky + 60, 420 * gz, '255,238,204');
  }
  // eski bir dal: damlalar ucunda birikir
  c.strokeStyle = c.fillStyle = ink; const by = D.y - 176; c.lineWidth = 9; c.beginPath(); c.moveTo(D.x0 - 210, D.y - 250); c.bezierCurveTo(D.x0 - 60, by - 6, D.x0 + 120, by - 22, D.x0 + 260, by); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(D.x0 + 250, by - 1); c.bezierCurveTo(D.x0 + 360, by + 14, D.x0 + 430, by - 4, D.x0 + 520, by + 8); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(D.x0 + 500, by + 6); c.quadraticCurveTo(D.x0 + 560, by + 4, D.x0 + 596, by - 14); c.stroke();
  m.d.forEach((q, i) => {
    const sal = R.ruzgar(q.x) * 1.6 + Math.sin(T * 0.9 + i) * 0.7, top = by + (i < 3 ? -19 + Math.abs(i - 1.6) * 4 : 1), u = q.y0 - 6; c.strokeStyle = ink; c.lineWidth = 1.7; c.beginPath(); c.moveTo(q.x - 16, top); c.quadraticCurveTo(q.x - 3 + sal * 0.4, lerp(top, u, 0.4), q.x + sal, u); c.stroke(); c.lineWidth = 0.9; c.beginPath(); c.moveTo(q.x - 6, lerp(top, u, 0.42)); c.lineTo(q.x - 15 + sal, lerp(top, u, 0.66)); c.stroke();
    if (q.st === 2) { if (m.acik) return; q.yn = Math.min(1, (q.yn || 0) + 0.002); lantern(c, q.x + sal, u + 2, 5 * q.yn, '200,220,255'); return; }
    const as = q.st === 0, tit = as && q.t > 0 ? Math.sin(T * 47) * q.t * 1.2 : 0, x = q.x + (as ? sal + tit : 0), y = q.y, b = 6.4 + (as ? q.t * 1.6 + Math.sin(T * 1.3 + i * 2) * 0.25 : 0), uz = as ? 1.3 + q.t * 0.35 : 1.12, g2 = 0.75 + 0.25 * ac;
    lantern(c, x, y, (46 + Math.sin(T * 2.1 + i) * 3) * g2 + 26 * ac, '255,226,170');
    c.beginPath(); c.moveTo(x, y - b * uz * 1.35); c.bezierCurveTo(x + b * 0.35, y - b * 0.7, x + b, y - b * 0.25, x + b, y + b * 0.25); c.arc(x, y + b * 0.25, b, 0, Math.PI); c.bezierCurveTo(x - b, y - b * 0.25, x - b * 0.35, y - b * 0.7, x, y - b * uz * 1.35); c.closePath();
    const gr = c.createRadialGradient(x - 1, y + 1.6, 0.4, x, y, b * 1.4); gr.addColorStop(0, 'rgba(255,252,236,.98)'); gr.addColorStop(0.24, 'rgba(255,224,160,.9)'); gr.addColorStop(0.62, 'rgba(120,140,168,.5)'); gr.addColorStop(1, 'rgba(226,238,255,.75)'); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(240,248,255,.6)'; c.lineWidth = 0.5; c.stroke();
    c.fillStyle = '#fffdf2'; disc(c, x - 0.6, y + 1.8, 1.7); c.strokeStyle = 'rgba(255,244,214,.8)'; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + T * 0.15; line(c, 0.4, x - 0.6 + Math.cos(a) * 2.4, y + 1.8 + Math.sin(a) * 2.4, x - 0.6 + Math.cos(a) * 4.2, y + 1.8 + Math.sin(a) * 4.2); } c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - b * 0.42, y - b * 0.28, 1, 1.9, 0.5, 0, TAU); c.fill();
  });
  // damlanın yere düşürdüğü ışık: üstünde durulur
  c.save(); c.globalCompositeOperation = 'lighter'; const yama = (x, w, a, i) => { const g = c.createLinearGradient(0, D.y - 2, 0, D.y + 34); g.addColorStop(0, `rgba(255,226,170,${0.42 * a})`); g.addColorStop(1, 'rgba(255,226,170,0)'); c.fillStyle = g; c.fillRect(x, D.y, w, 34); c.fillStyle = `rgba(255,240,208,${a})`; c.fillRect(x, D.y, w, 1.8); c.strokeStyle = `rgba(255,246,222,${0.2 * a})`; c.lineWidth = 0.6; c.beginPath(); for (let k = 0; k < (w - 14) / 9; k++) { const u = x + 4 + k * 9 + Math.sin(T * 1.1 + k + i) * 3; c.moveTo(u, D.y + 3 + (k % 3) * 2); c.quadraticCurveTo(u + 4, D.y + 6 + (k % 3) * 2 + Math.sin(T * 1.7 + k) * 1.5, u + 8, D.y + 3 + (k % 3) * 2); } c.stroke(); };
  if (m.acik) yama(D.x0, D.x1 - D.x0, 0.35 + 0.65 * ac, 0); else m.d.forEach((q, i) => { if (q.st < 2) yama(q.x - 23, 46, (q.st ? 1 - clamp(q.vy / 420, 0, 0.6) : 1) * (q.t > 0.2 ? 0.75 + 0.25 * Math.sin(T * 40) : 1), i); }); c.restore();
  c.restore();
}
// Işık kızın göğsüne de düşer: o da bir damladır
export function damlaGogus(R, c, T) { const s = R.s, D = s.L.damla; if (!D || !s.dam?.acik || s.p.x < D.x0 - 60 || s.p.x > D.x1 + 420 || !R.girl.q || s.dead) return; const k = ez((s.p.x - D.x0) / (D.x1 - D.x0)) * (1 - ez((s.p.x - D.x1 - 180) / 240)), h = R.girl.toWorld(s.p, 2.6, R.girl.q.hip - 7); lantern(c, h[0], h[1], 8 + 40 * k + Math.sin(T * 1.9) * 2 * k, '255,226,170'); c.fillStyle = `rgba(255,250,232,${0.9 * k})`; disc(c, h[0], h[1], 1.5 * k); }
