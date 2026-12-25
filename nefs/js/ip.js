// Halat: boğumlardan kurulu gerçek zincirleme. Üst ucu sabittir, tutulan yeri gerilir, altı ağırlığıyla geriden gelir
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, ARA = 8;
export function ipAdim(R, dt) {
  const s = R.s, p = s.p; if (dt <= 0) return; dt = Math.min(dt, 0.034);
  for (const r of s.ropes) {
    if (r.kind !== 'rope' || r.wall || Math.abs(r.x - p.x) > 760) { r.B = null; continue; }
    const n = Math.max(4, Math.round(r.len / ARA)), seg = r.len / n, gx = Math.sin(r.th), gy = Math.cos(r.th), mine = p.rope === r && p.state === 'climb', el = mine ? clamp(Math.round((p.rr + 1) / seg), 1, n) : 0;
    if (!r.B || r.B.length !== n + 1) { r.B = Array.from({ length: n + 1 }, (_, i) => { const x = r.x + gx * seg * i, y = r.y0 + gy * seg * i; return { x, y, px: x, py: y }; }); r.oy = r.y0; r.ox = r.x; }
    const B = r.B; const kx = r.x - r.ox; if (Math.abs(kx) > 60) { r.B = null; continue; } r.ox = r.x;
    const N = 3, h = dt / N, ruz = R.ruzgar ? R.ruzgar(r.x) : 0;
    for (let q = 0; q < N; q++) {
      for (let i = 1; i <= n; i++) { const o = B[i], k = i / n, vx = (o.x - o.px) * 0.988, vy = (o.y - o.py) * 0.988; o.px = o.x; o.py = o.y; o.x += vx + (ruz * 95 * k + (mine ? 0 : Math.sin(R.T * 0.8 + r.x) * 12)) * h * h; o.y += vy + 980 * h * h;
        // sarkaçla birlikte gider: üst boğumlar hemen, alt boğumlar gecikerek
        const tx = r.x + gx * seg * i, ty = r.y0 + gy * seg * i; if (mine && i <= el) { o.x = lerp(o.x, tx, 0.75); o.y = lerp(o.y, ty, 0.75); } else if (!mine) { const c = 0.05 * (1 - k * 0.7); o.x += (tx - o.x) * c; o.y += (ty - o.y) * c * 0.4; } }
      if (!mine && p.state === 'free' && !s.dead) for (let i = 2; i <= n; i++) { const o = B[i]; if (o.y > p.y - 34 && o.y < p.y && Math.abs(o.x - p.x) < 7) o.x += Math.sign(o.x - p.x || p.vx || 1) * (7 - Math.abs(o.x - p.x)) * 0.35; } // yanından geçen omzuyla iter
      for (let it = 0; it < 9; it++) { B[0].x = r.x; B[0].y = r.y0; for (let i = 1; i <= n; i++) { const a = B[i - 1], b = B[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, f = (d - seg) / d; if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; } }
        if (mine) for (let i = 1; i <= el; i++) { const o = B[i]; o.x = lerp(o.x, r.x + gx * seg * i, 0.6); o.y = lerp(o.y, r.y0 + gy * seg * i, 0.6); } }
    }
    if (mine) { const g = 1 + clamp(Math.abs(r.om) * 0.6, 0, 0.8); r.ger = lerp(r.ger || 0, g, 0.2); } else r.ger = lerp(r.ger || 0, 0, 0.06);
  }
}
export function ipCiz(R, c, r, ink, hi) {
  const B = r.B, n = B.length - 1, tit = (r.ger || 0) > 0.05 ? r.ger * 0.45 : 0, P = B.map((o, i) => [o.x + Math.sin(R.T * 46 + i * 1.3) * tit * Math.sin((i / n) * Math.PI), o.y]);
  const yol = (d) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = P[i][0] - ((b[1] - a[1]) / l) * d, y = P[i][1] + ((b[0] - a[0]) / l) * d; if (!i) c.moveTo(x, y); else { const q = P[i - 1]; c.quadraticCurveTo(q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d, (q[0] + P[i][0]) / 2 - ((b[1] - a[1]) / l) * d, (q[1] + P[i][1]) / 2 + ((b[0] - a[0]) / l) * d); } } c.lineTo(...P[n]); c.stroke(); };
  c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.7 - 0.5 * Math.min(1, r.ger || 0); yol(0);
  c.strokeStyle = hi; c.lineWidth = 0.5; c.beginPath(); for (let i = 0; i < n; i++) for (const u of [0.2, 0.55, 0.9]) { const x = lerp(P[i][0], P[i + 1][0], u), y = lerp(P[i][1], P[i + 1][1], u), a = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]) + 0.75; c.moveTo(x - Math.cos(a) * 1.3, y - Math.sin(a) * 1.3); c.lineTo(x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3); } c.stroke(); // büküm
  c.strokeStyle = ink; c.beginPath(); c.ellipse(r.x, r.y0, 4, 2.6, 0, 0, TAU); c.fill(); const e = P[n], q = P[n - 1], a = Math.atan2(e[1] - q[1], e[0] - q[0]); c.save(); c.translate(e[0], e[1]); c.rotate(a - Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 2.7, 3.3, 0, 0, TAU); c.fill(); c.lineWidth = 0.7; c.beginPath(); for (const f of [-1, -0.4, 0.3, 1]) { c.moveTo(f, 2); c.quadraticCurveTo(f * 1.6, 5, f * 2.6 + Math.sin(R.T * 3 + f * 4) * 0.5, 8.6); } c.stroke(); c.restore();
}
