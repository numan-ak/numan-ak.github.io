// Nefsin bedeni: kendi silüetin, ama kenarları duman, parmakları uzun. Işık değince değil, bakılınca belirginleşir
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const W = 190, H = 96, X = 110, Y = 80; let A = null, B = null, D = null;
// e: { x, y, low, v }, k: boy, o: { al, goz, yirt }
export function golgeBeden(c, G, e, k, T, o = {}) {
  if (!G.q) return; const S = k > 1.7 ? 6 : 4; if (!A) { A = tuval(W * 6, H * 6); B = tuval(48, 24); D = tuval(32, 32); const g = D.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.5, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }
  const a = A.getContext('2d'), d = Math.sign(G.face) || 1, hz = clamp(Math.abs(e.v || 0) / 140, 0, 1), y = o.yirt ?? 1;
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, W * 6, H * 6); a.setTransform(S, 0, 0, S, (X - e.x) * S, (Y - e.y) * S);
  const P = { p: { x: e.x, y: e.y, low: e.low }, dead: 0 }; G.draw(a, P, '#000', '#060102');
  a.strokeStyle = a.fillStyle = '#000'; a.lineCap = 'round';
  // parmaklar: insan elinden biraz uzun, boşluğu yoklar
  for (const [h, u] of [[G.q.h1, 0], [G.q.h2, 1]]) { const [hx, hy] = G.toWorld(e, h[0], h[1], u ? -3 : 3); for (let i = 0; i < 4; i++) { const an = (hz > 0.3 ? 0.15 : 1.1) + (i - 1.5) * 0.26 + Math.sin(T * 3.1 + i * 1.3 + u) * 0.12, l = 3.6 + (i === 1 || i === 2 ? 1.6 : 0); a.lineWidth = 0.85; a.beginPath(); a.moveTo(hx, hy); a.quadraticCurveTo(hx + d * Math.cos(an) * l * 0.6, hy + Math.sin(an) * l * 0.6 - 0.8, hx + d * Math.cos(an + 0.35) * l, hy + Math.sin(an + 0.35) * l); a.stroke(); } }
  // sırtından kopan duman şeritleri: hızlandıkça uzar, durunca yukarı süzülür
  if (y > 0) for (let i = 0; i < 15; i++) { const u = i / 14, sx = e.x - d * (1.5 + 2.6 * Math.sin(u * 3)), sy = e.y - 3 - u * 29 * (e.low ? 0.6 : 1), l = (7 + 13 * hz) * (0.55 + 0.45 * Math.sin(T * 1.7 + i * 2.1)) * y, dx = -d * (0.3 + hz * 1.2), dy = -0.75 + hz * 0.5, w = Math.sin(T * 2.6 + i * 1.4) * 3; a.lineWidth = 2.6 - u * 0.9; a.globalAlpha = 0.75; a.beginPath(); a.moveTo(sx, sy); a.bezierCurveTo(sx + dx * l * 0.4, sy + dy * l * 0.2 + w * 0.3, sx + dx * l * 0.8, sy + dy * l * 0.8 - w * 0.5, sx + dx * l * 1.25, sy + dy * l * 1.2 + w); a.stroke(); a.lineWidth = 1; a.beginPath(); a.moveTo(sx + dx * l, sy + dy * l); a.lineTo(sx + dx * l * 1.7 + w * 0.4, sy + dy * l * 1.6 + w); a.stroke(); } a.globalAlpha = 1;
  // kenarları yenir: delikler dolaşır, beden hiç tam değildir
  if (y > 0) { a.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { const u = (i * 0.618 + T * 0.13) % 1, r = (1.6 + (i % 4) * 0.8) * y, x = e.x - d * (3.6 + Math.sin(i * 3.3 + T) * 2.4), yy = e.y - u * 32 * (e.low ? 0.6 : 1); a.globalAlpha = 0.85 * Math.sin(u * Math.PI); a.drawImage(D, x - r, yy - r, r * 2, r * 2); } a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; }
  const b = B.getContext('2d'); b.clearRect(0, 0, 48, 24); b.drawImage(A, 0, 0, W * S, H * S, 0, 0, 48, 24);
  c.save(); c.globalAlpha *= o.al ?? 0.96; c.translate(e.x, e.y); c.scale(k * (1 + (o.cok || 0) * 0.5), k * (1 - 0.94 * (o.cok || 0))); const g0 = c.globalAlpha; c.globalAlpha = g0 * 0.5; c.imageSmoothingEnabled = true; c.drawImage(B, -X - 2 - d * hz * 4, -Y - 2, W + 4, H + 4); c.globalAlpha = g0; c.drawImage(A, 0, 0, W * S, H * S, -X, -Y, W, H);
  if (o.goz) { const [hx, hy] = G.toWorld({ ...e, x: 0, y: 0 }, Math.sin(G.q.lean) * 13 + 3.1, G.q.hip - Math.cos(G.q.lean) * 15.2); c.fillStyle = `rgba(226,232,228,${o.goz})`; c.beginPath(); c.ellipse(hx, hy, 0.95, 0.5, 0.1 * d, 0, TAU); c.fill(); }
  c.restore();
}
