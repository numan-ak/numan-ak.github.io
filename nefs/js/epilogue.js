// Son sahne: göl, kayık, yaşlı kadın ve suya bırakılan fenerler.
import { rng, lantern, minaret, line, disc } from './art.js';
import { keepsake } from './render.js';
import { t as cev } from './dil.js';
export const WORDS = ['Eve', 'Anneme', 'Dedeme', 'Toprağa', 'Kaybolana', 'Yarına'];
const lerp = (a, b, t) => a + (b - a) * t, cl = (v) => Math.max(0, Math.min(1, v)), TAU = Math.PI * 2;

export class Epilogue {
  constructor(R, mem, recent, o = {}) {
    this.o = { cared: new Set(), called: new Set(), ...o }; this.lit = 0; this.bow = 0; this.R = R; this.mem = mem; this.t = 0; this.placed = 0; const r = rng(9);
    const src = recent.slice(-48); this.others = src.map((w) => ({ w, x: r() * 1.3 - 0.15, z: r() ** 1.4, s: r() * TAU, d: r() * 9 }));
  }
  add(w) { this.others.push({ w, x: Math.random(), z: Math.random() * 0.7, s: Math.random() * TAU, d: this.t - 14 }); }
  place() { if (!this.placed) this.placed = this.t; }
  draw(dt, T) {
    this.t += dt; const R = this.R, c = R.a.getContext('2d', { alpha: false }), v = { h: 345 }; let s = R.H / 345; if (R.W / s < 300) s = R.W / 300; v.h = R.H / s; v.w = R.W / s;
    const t = this.t, dawn = cl(t / 40), y0 = v.h * 0.56; c.setTransform(s, 0, 0, s, 0, 0); c.globalAlpha = 1;
    const m = (a, b) => `rgb(${a.map((q, i) => lerp(q, b[i], dawn) | 0)})`; let g = c.createLinearGradient(0, 0, 0, y0); g.addColorStop(0, m([42, 58, 66], [118, 142, 150])); g.addColorStop(1, m([124, 142, 142], [246, 224, 196])); c.fillStyle = g; c.fillRect(0, 0, v.w, y0 + 1);
    const sx = v.w * 0.68; g = c.createRadialGradient(sx, y0 - 8, 0, sx, y0 - 8, v.h * 0.9); g.addColorStop(0, `rgba(255,238,206,${0.36 + dawn * 0.34})`); g.addColorStop(1, 'rgba(255,238,206,0)'); c.fillStyle = g; c.fillRect(0, 0, v.w, y0);
    // dağlar ve sudan çıkan minare
    for (const [a, h, o] of [[0.013, 58, 0.2], [0.021, 34, 0.34]]) { c.fillStyle = `rgba(38,50,54,${o})`; c.beginPath(); c.moveTo(0, y0); for (let x = 0; x <= v.w + 12; x += 12) c.lineTo(x, y0 - h * (0.55 + 0.45 * Math.sin(x * a + h) * Math.cos(x * a * 0.4 + 2))); c.lineTo(v.w + 12, y0); c.fill(); }
    c.fillStyle = 'rgba(28,38,42,.72)'; minaret(c, v.w * 0.24, y0 + 26, 96, 7.5);
    for (let i = 0; i < 5; i++) { const a = cl((this.lit - i) * 1) * (this.o.called.has(i) ? 1 : 0.42 + 0.3 * Math.sin(T * 2 + i)); if (a > 0) { c.globalAlpha = a * 0.7; lantern(c, v.w * 0.24, y0 - 62 + i * 15, 9, '255,226,170'); c.globalAlpha = a; c.fillStyle = '#ffeec4'; c.fillRect(v.w * 0.24 - 1.2, y0 - 65 + i * 15, 2.4, 4); c.globalAlpha = 1; } } // duyulan beş çağrı; cevap verilenler sönmez
    if (this.o.freed) { c.save(); c.translate(v.w * 0.88, y0 + 12); c.scale(-0.42, 0.42); c.globalAlpha = 0.8; this.R.beast(c, 0, 0, T * 0.4, '#1a2529', '#e9e2c8', 0, 0.03, -0.1); c.restore(); } // çözülen avcı kıyıda bekler
    this.kus = Math.max(0, Math.min(1, (this.kus ?? 1) + (this.sessiz ? -dt * 0.5 : 0))); if (this.o.cared.has(0) && this.kus > 0) { c.globalAlpha = this.kus; const a = T * 0.42, x = v.w * 0.5 + Math.cos(a) * 90, y = y0 - 54 + Math.sin(a * 1.7) * 16, f = Math.sin(T * 9) * 5; c.strokeStyle = 'rgba(20,28,32,.85)'; line(c, 1.7, x - 8, y - f, x - 2, y - 1.4, x, y, x + 2, y - 1.4, x + 8, y - f); c.globalAlpha = 1; }
    // su: yansıma
    c.save(); c.beginPath(); c.rect(0, y0, v.w, v.h); c.clip(); c.translate(0, 2 * y0); c.scale(1, -1); c.drawImage(R.a, 0, 0, R.W, y0 * s, 0, 0, v.w, y0); c.restore();
    g = c.createLinearGradient(0, y0, 0, v.h); g.addColorStop(0, 'rgba(40,58,64,.25)'); g.addColorStop(1, 'rgba(8,16,20,.9)'); c.fillStyle = g; c.fillRect(0, y0, v.w, v.h - y0);
    c.lineWidth = 0.8; for (let i = 0; i < 46; i++) { const k = (i / 46) ** 1.8, y = y0 + 2 + k * (v.h - y0), x = (((i * 137.5 + Math.sin(T * 0.3 + i) * 12) % v.w) + v.w) % v.w, l = 14 + k * 90; c.strokeStyle = `rgba(255,240,214,${0.1 + 0.12 * Math.sin(T * 0.9 + i * 1.7)})`; c.beginPath(); c.moveTo(x - l, y); c.lineTo(x + l, y); c.stroke(); }
    // başkalarının fenerleri
    const on = this.placed ? t - this.placed : 0; c.textAlign = 'center';
    for (const o of this.others) { const a = cl((on - 1.5 - o.d * 0.6) / 3); if (a <= 0) continue; const y = y0 + 5 + o.z * (v.h - y0) * 0.62 + Math.sin(T + o.s), x = ((o.x + T * 0.0016 * (1 + o.z)) % 1.3) * v.w - v.w * 0.1, k = 0.35 + o.z; c.globalAlpha = a; c.globalAlpha = a * 0.6; lantern(c, x, y, 21 * k, '255,190,104'); c.globalAlpha = a; c.fillStyle = '#ffe9bd'; c.fillRect(x - 1.8 * k, y - 4 * k, 3.6 * k, 5 * k); if (o.z > 0.6) { c.fillStyle = 'rgba(255,246,226,.85)'; c.font = `400 ${7 + o.z * 3}px "Alumni Sans",sans-serif`; c.fillText(cev(WORDS[o.w] || ''), x, y + 13 * k); } c.globalAlpha = 1; }
    // kayık
    const bx = v.w * 0.5, by = y0 + (v.h - y0) * 0.36 + Math.sin(T * 0.8) * 1.6; c.save(); c.translate(bx, by); c.rotate(Math.sin(T * 0.7) * 0.014); c.scale(1.15, 1.15); const ink = '#0c1215'; c.fillStyle = c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round';
    const out = cl(on / 2.2), ha = lerp(0, 1, out);
    // yaşlı kadın: aynı kırmızı atkı bu kez başında. Eğilir, bir daha doğrulmaz
    this.bow += ((this.bowed ? 1 : 0) - this.bow) * (1 - Math.exp(-dt * 0.75)); const br = this.last ? Math.max(0, 1 - (t - this.last) / 3.4) : 1; c.save(); c.beginPath(); c.rect(-90, -110, 200, 116); c.clip(); c.translate(0, 2); c.rotate(this.bow * 1.02); c.scale(1, (1 + Math.sin(t * 1.15) * 0.014 * br) * (1 - this.bow * 0.16)); c.translate(0, -2);
    c.beginPath(); c.moveTo(-15, 2); c.quadraticCurveTo(-17, -20, -9, -33); c.quadraticCurveTo(-3, -38, 3, -33); c.quadraticCurveTo(9, -18, 17, -10); c.lineTo(17, 2); c.fill();
    c.lineWidth = 5; c.beginPath(); c.moveTo(-1, -30); c.quadraticCurveTo(6, -17, lerp(16, 27, ha), lerp(-19, -7, ha)); c.stroke();
    disc(c, 1.5, -41, 6, 6.8); c.beginPath(); c.moveTo(6, -42); c.lineTo(9.3, -40); c.lineTo(6, -38.4); c.fill();
    c.fillStyle = '#a92a27'; c.beginPath(); c.moveTo(4.4, -48); c.quadraticCurveTo(-3, -52, -7, -45); c.quadraticCurveTo(-10, -35, -13, -28 + Math.sin(T * 1.6) * 1.5); c.quadraticCurveTo(-5, -26, 3, -32.5); c.quadraticCurveTo(-0.5, -38, 1.5, -43); c.closePath(); c.fill(); c.restore();
    if (this.o.cared.has(1)) { c.fillStyle = ink; c.beginPath(); c.moveTo(-34, 3); c.quadraticCurveTo(-36, -12, -29, -17); c.quadraticCurveTo(-22, -12, -21, 3); c.fill(); disc(c, -28.4, -21, 4.2, 4.6); }
    c.fillStyle = c.strokeStyle = ink; c.beginPath(); c.moveTo(-68, -13); c.quadraticCurveTo(-52, 11, -14, 11); c.lineTo(24, 11); c.quadraticCurveTo(58, 10, 72, -15); c.quadraticCurveTo(6, -1, -68, -13); c.fill(); line(c, 2, -34, -14, -76, 14);
    [...this.mem].forEach((id, i) => { c.fillStyle = c.strokeStyle = ink; c.globalAlpha = 0.55; lantern(c, -52 + i * 9, -16, 7, '255,232,190'); c.globalAlpha = 1; c.fillStyle = c.strokeStyle = ink; keepsake(c, -52 + i * 9, -16, id, 0.62); });
    c.restore();
    // kendi feneri
    const fx = bx + this.bow * 13 + lerp(21, 38, ha) * 1.15 + Math.max(0, on - 2) * 3.4, fy = by + lerp(-14, 12, ha) * 1.15 + Math.sin(T) * (0.5 + ha); lantern(c, fx, fy, 74 + Math.sin(T * 3) * 4, '255,196,110'); c.fillStyle = '#ffeec4'; c.fillRect(fx - 3, fy - 6, 6, 9); c.strokeStyle = '#1a1512'; c.lineWidth = 1; c.strokeRect(fx - 3.4, fy - 6.5, 6.8, 10);
    g = c.createLinearGradient(0, y0 - 26, 0, y0 + 36); g.addColorStop(0, 'rgba(236,226,206,0)'); g.addColorStop(0.5, `rgba(236,226,206,${0.16 + 0.2 * dawn})`); g.addColorStop(1, 'rgba(236,226,206,0)'); c.fillStyle = g; c.fillRect(0, y0 - 26, v.w, 62);
    R.flash = Math.max(0, R.flash - dt * 0.35); R.fade += (R.fadeT - R.fade) * (1 - Math.exp(-dt * 2));
    R.post.draw(R.a, null, { cx: 0.5, cy: 0.5, rad: 0, T, iris: 0, grain: 0.07, under: 0, calm: R.calm, fade: R.fade, flash: R.flash });
  }
}
