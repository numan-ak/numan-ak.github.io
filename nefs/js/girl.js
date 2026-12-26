import { yukPoz } from './yuk.js';
import { an } from './hareket.js';
// Kızın prosedürel animasyonu. İskelet üç boyutludur (x ileri, y aşağı, z yana), gövde gerçekten döner;
// ışık, siluetin kendisinden çıkarılan kenar ve biçim gölgesiyle verilir.
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (k) => k * k * (3 - 2 * k);
// İki kemikli uzuv: dirsek ya da diz noktasını bulur (yandan görünüş düzleminde)
function joint(x0, y0, x1, y1, len, bend) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.min(len * 0.999, Math.hypot(dx, dy) || 0.01), a = Math.atan2(dy, dx), h = Math.sqrt(Math.max(0, (len / 2) ** 2 - (d / 2) ** 2)) * bend;
  return [x0 + Math.cos(a) * (d / 2) - Math.sin(a) * h, y0 + Math.sin(a) * (d / 2) + Math.cos(a) * h, x0 + Math.cos(a) * d, y0 + Math.sin(a) * d];
}
// Bir ucu kalın, bir ucu ince kemik
function bone(c, ax, ay, bx, by, ra, rb) {
  const a = Math.atan2(by - ay, bx - ax), s = Math.sin(a), k = Math.cos(a);
  c.beginPath(); c.moveTo(ax + s * ra, ay - k * ra); c.lineTo(bx + s * rb, by - k * rb); c.arc(bx, by, rb, a - Math.PI / 2, a + Math.PI / 2); c.lineTo(ax - s * ra, ay + k * ra); c.arc(ax, ay, ra, a + Math.PI / 2, a - Math.PI / 2); c.fill();
}
const REST = 0.34; // dururken bile hafifçe bize dönük

class Chain {
  constructor(n, seg) { this.seg = seg; this.p = Array.from({ length: n }, () => ({ x: 0, y: 0, px: 0, py: 0 })); this.init = false; }
  step(ax, ay, wind, grav, dt, t, floor = 1e9) {
    const P = this.p;
    if (!this.init || Math.hypot(P[0].x - ax, P[0].y - ay) > 60) { P.forEach((q, i) => { q.x = q.px = ax - i * this.seg; q.y = q.py = ay + i; }); this.init = true; }
    for (let i = 1; i < P.length; i++) {
      const q = P[i], vx = (q.x - q.px) * 0.93, vy = (q.y - q.py) * 0.93;
      q.px = q.x; q.py = q.y;
      q.x += vx + (wind + Math.sin(t * 5 + i * 0.9) * 26) * dt * dt * 8;
      q.y += vy + (grav + Math.cos(t * 6.3 + i * 1.1) * 30) * dt * dt * 8;
    }
    P[0].x = ax; P[0].y = ay;
    for (let k = 0; k < 4; k++) for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, f = (d - this.seg) / d;
      if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; }
    }
    for (let i = 1; i < P.length; i++) if (P[i].y > floor) { P[i].y = floor; P[i].px = P[i].x; }
  }
}

export class Girl {
  constructor() {
    this.scarf = new Chain(8, 3.3); this.braid = new Chain(5, 2.6);
    this.ph = 0; this.face = 1; this.q = null; this.steps = 0; this.land = 0;
    this.yaw = REST; this.bz = { ch: 0, sh: 0, hd: 0, cheek: 0, lean: 0, dy: 0, j: 0 }; this.ht = 0; this.rt = 9; this.exert = 0; this.bph = 0; this.cph = 0; this.sk = 0; this.skv = 0;
  }
  // Hedef pozu hesapla: yerel uzay, ayak (0,0), yukarı negatif, +x yüz yönü
  pose(s, t) {
    const p = s.p, v = Math.abs(p.vx), run = clamp((v - 24) / 150, 0, 1), ph = this.ph, past = s.past;
    const o = { lean: 0, hip: -15.5, f1: [2, 0], f2: [-2.4, 0], h1: [3, -14], h2: [-2.5, -14], head: 0, rot: 0, k: 14 };
    const br = Math.sin(t * 1.9);
    if (p.state === 'dead') {
      const u = s.dead, k = Math.min(1, u * 2.2);
      if (s.cause === 'shade' && this.q) return { ...structuredClone(this.q), head: 0.25, k: 2 };
      if (s.cause === 'drown') { const w = Math.sin(u * 13), e = 1 - clamp(u - 0.5, 0, 1); return { ...o, rot: -0.16 + Math.sin(u * 7) * 0.2 * e, hip: -15, lean: -0.12, h1: [5 + w * 5, -31 + Math.cos(u * 13) * 8 * e], h2: [-5 + w * 4, -30 - Math.cos(u * 13) * 8 * e], z1: 4, z2: -4, f1: [3 + Math.sin(u * 17) * 5, -1], f2: [-2 - Math.sin(u * 17) * 5, 0], head: -0.55, k: 22 }; }
      if (s.cause === 'vex') return { ...o, hip: lerp(-15, -6.4, k), lean: 0.95 * k, f1: [4, 0], f2: [-6, 0], h1: [9 * k, -19], h2: [7 * k, -18], z1: 3.4, z2: -3.4, head: 0.7 * k + Math.sin(u * 22) * 0.05, k: 9 }; // kulaklarını kapayıp diz çöker
      return { ...o, rot: 1.45 * k, hip: lerp(-15.5, -5, k), h1: [6, -22 - 5 * k], h2: [-6, -20 - 6 * k], f1: [4, -1], f2: [-5, -3], head: -0.5 * k, k: 8 };
    }
    if (s.sleep) return { ...o, rot: 0, hip: -4.6, lean: 1.28, f1: [6, 0], f2: [9, 0], h1: [10, -2], h2: [13, -1], z1: 2.4, z2: -2.4, head: 0.5, k: 2.6 }; // uyuyakalır
    if (p.bound) { const w = Math.sin(t * 19) * 0.35; if (!(p.kn > 0.1)) return { ...o, hip: -12.4, lean: 0.5, f1: [3, 0], f2: [-3.4, 0], h1: [6.4, -25.5 + w], h2: [4.4, -26 - w], z1: 3.4, z2: -3.4, head: 0.42 + w * 0.05, k: 12 }; } // kulaklarını kapar, kımıldayamaz
    if (p.caught) return { ...o, lean: -0.3, h1: [8, -34], h2: [5, -36], f1: [2, 2], f2: [-3, 1], head: -0.5, k: 7 };
    const ev = s.pro; if (ev) {
      if (ev.st === 'uyku') { const q = ev.t, W = Math.PI / 2;
        if (q < 2.1) return { ...o, rot: -1.5, hip: -15.6, lean: 0.03 + br * 0.012, f1: [1.6, 0], f2: [-0.6, 0.6], h1: [4.4, -17.5 + br * 0.35], h2: [3.8, -15.6 + br * 0.35], z1: 1, z2: -1, head: 0.16, yaw: 0.5, k: q < 0.2 ? 60 : 9, flat: true }; // sırtüstü, elleri göğsünde
        if (q < 2.75) return { ...o, rot: 0, hip: -6.5, lean: -0.16, f1: [13, -4.5], f2: [12, -4], h1: [5, -9], h2: [-6, -6.5], z1: 3, z2: -3, head: 0.3, yaw: 0.42, k: 7, flat: true }; // dirseğine dayanıp doğrulur
        if (q < 3.35) return { ...o, rot: 0, hip: -6.5, lean: 0.42, f1: [12, -4], f2: [11, -3.6], h1: [lerp(8, 14.5, clamp((q - 2.75) / 0.4, 0, 1)), -8.5], h2: [lerp(7, 13.5, clamp((q - 2.75) / 0.4, 0, 1)), -7.5], z1: 3, z2: -2, head: 0.34, yaw: 0.5, k: 13, flat: true }; // örtüyü iki eliyle iter
        if (q < 4) return { ...o, rot: 0, hip: -6.2, lean: 0.12, f1: [4.4, 14.4], f2: [1.6, 13.8], h1: [5.4, -5.4], h2: [-4.6, -5.4], z1: 4.4, z2: -4.4, fz: 2.6, head: 0.36, yaw: 0.95, k: 8, flat: true }; // ayakları yere değer
        return { ...o, lean: lerp(0.5, 0.05, clamp((q - 4) / 0.45, 0, 1)), hip: lerp(-11, -15.5, clamp((q - 4) / 0.45, 0, 1)), f1: [3, 0], f2: [-2.4, 0], h1: [6, -11], h2: [2, -11], head: 0.2, yaw: 0.8, k: 10 };
      }
      if (ev.al) { const u = ev.al, E = s.L.pro, hx = E.fener - p.x, a = ease(clamp(u / 0.36, 0, 1)), kal = ease(clamp((u - 0.44) / 0.24, 0, 1)), in2 = ease(clamp((u - 0.68) / 0.55, 0, 1)); // gözü fenerde, topuğunu kaldırır
        return { ...o, lean: lerp(0.02 + 0.16 * a, 0.04, in2), hip: -15.6 - 1.5 * a * (1 - in2), f1: [3 + 1.5 * a, 0], f2: [-3, 0, 0.5 * a * (1 - in2)], h2: [lerp(lerp(-2.4, hx, a), 5.2, in2), lerp(lerp(-14, -36.4 - 2 * kal, a), -16.4, in2)], h1: [lerp(3, 5.5, a), lerp(-14, -19, a * (1 - in2))], z1: 3, z2: -1.5, head: lerp(0, -0.42, a * (1 - in2)), k: 19 }; }
      if (ev.gec > 0) { const st = p.vx > 5; return { ...o, yaw: -Math.PI / 2, lean: 0.06, hip: -15.6 - Math.abs(Math.sin(ph * TAU)) * 0.7, f1: st ? this.foot(ph, 0.1) : [0, 0], f2: st ? this.foot(ph + 0.5, 0.1) : [0, 0], h1: [1, -14], h2: ev.fener ? [2.5, -15.5] : [1, -14], z1: 4.6, z2: -4.6, fz: 2.2, head: 0, k: 13 }; }
      if (ev.dene > 0) { const w = Math.sin(ev.dene * 34) * clamp(ev.dene * 4, 0, 1); return { ...o, lean: 0.2 + w * 0.05, hip: -15, f1: [4.5, 0], f2: [-4, 0], h1: [11.6 + w * 1.1, -22], h2: ev.fener ? [4.5, -15] : [8, -24], z1: 2, z2: -2.4, head: 0.12, k: 24 }; } // mandalı yoklar
    }
    if (p.low && p.ground) {
      if (p.hide) return { ...o, hip: -5.4 + br * 0.1, lean: 0.5, f1: [7.4, 0], f2: [-6.5, 0], h1: past ? [6.6, -14.4] : [7.5, -6], h2: [4.5, -8], z1: 0.5, head: 0.2 + Math.sin(t * 0.7) * 0.06, k: 8 };
      if (v > 6) return { ...o, hip: -8.8 + Math.sin(ph * 2 * TAU) * 0.4, lean: 1.02, f1: this.foot(ph, 0).map((q, i) => (i ? q * 0.7 : q + 1)), f2: this.foot(ph + 0.5, 0).map((q, i) => (i ? q * 0.7 : q + 1)), h1: [11 - Math.sin(ph * TAU) * 2.4, -4.5], h2: [9 + Math.sin(ph * TAU) * 2.4, -4], head: -0.1, k: 16 };
      const w = ease(clamp(((p.kn || 0) - 0.08) / 0.5, 0, 1)); return { ...o, hip: lerp(-7.2, -6.6, w), lean: lerp(0.35, 1.5, w), f1: [lerp(6.5, -11.5, w), 0], f2: [lerp(-8, -13, w), 0], h1: [lerp(5, 13.5, w), lerp(-7, -0.6, w)], h2: [lerp(4, 13, w), lerp(-7, -0.6, w)], z1: 3, z2: -3, head: lerp(0.35, 1.55, w), k: 13 }; // diz çöker, alnını yere yaklaştırır
    }
    if (p.state === 'deve') { const w = Math.sin(t * 3.4), d = s.deve || {}, e = p.low ? 1 : 0; return { ...o, hip: -5.2 + w * 0.5, lean: lerp(0.06 - w * 0.06 + (d.fir || 0) * (0.34 + 0.1 * Math.sin(t * 5.3)), 1.12, e), f1: [8.5, 4.5 + w * 0.4], f2: [7, 5.4 - w * 0.4], h1: past && !e ? this.nose : [lerp(8.4, 14, e), lerp(-10, -7, e)], h2: [lerp(7.6, 12.6, e), lerp(-9, -6, e)], z1: 2.4, z2: -2.4, fz: 3, head: lerp(w * 0.05 + (d.fir > 0.3 ? 0.5 : 0), 0.3, e), k: 12 }; } // hörgücün üstünde: deveyle birlikte sallanır, eğilince boynuna yatar
    if (p.lured) return { ...o, lean: -0.1 + run * 0.1, hip: -15.4, f1: this.foot(ph, run), f2: this.foot(ph + 0.5, run), h1: [9, -21 + Math.sin(t * 3) * 0.6], h2: [6, -19], head: -0.2, k: 16 }; // eli ışığa uzanır
    if (s.belly) { const k = Math.min(1, s.belly.still / 3), w = 1 - k; return { ...o, rot: 0.25 * w + Math.sin(t * 0.8) * 0.08, hip: -14, lean: 0.5 * k, h1: [5 + w * Math.sin(t * 7) * 5, -18 - w * 9], h2: [4 - w * 9, -17 - w * Math.cos(t * 6) * 7], f1: [4 + w * Math.sin(t * 8) * 4, -5], f2: [1 - w * 5, -5], head: 0.4 * k, k: 7 }; }
    if (p.state === 'mantle') return this.ledge(p, o, t);
    if (p.state === 'climb' && p.rope) return this.onRope(p, o, t);
    if (p.state === 'cling') return { ...o, h1: [1.5, -42 + Math.sin(t * 2) * 0.6], h2: [-0.5, -37], f1: [2.5 + Math.sin(t * 1.7) * 2, 0], f2: [-1.5 + Math.sin(t * 1.7 + 0.6) * 2, 1], rot: Math.sin(t * 1.4) * 0.07, head: 0.35, k: 14 };
    if (p.state === 'hang') return { ...o, h1: [1, -45], h2: [-1, -43], f1: [2 + Math.sin(t * 5) * 3, 1], f2: [-2 + Math.sin(t * 5 + 1) * 3, 0], rot: Math.sin(t * 4) * 0.12, k: 18 };
    if (p.swim) {
      const kx = Math.sin(t * 9), m = Math.min(1, v / 60);
      return { ...o, rot: 0.25 + m * 0.75, h1: [6 + 3 * Math.cos(t * 4.5), -27 + 6 * Math.sin(t * 4.5)], h2: [4 - 3 * Math.cos(t * 4.5), -18 - 5 * Math.sin(t * 4.5)], f1: [2 + kx * 3.5, 0], f2: [-2 - kx * 3.5, 1], head: -0.35 * m, k: 10 };
    }
    if (!p.ground && s.doom) { const u = t * 11; return { ...o, rot: 1.42, lean: 0.12, hip: -15, h1: [9 + Math.cos(u) * 6, -27 + Math.sin(u) * 6], h2: [-4 + Math.cos(u + 2.2) * 6, -27 + Math.sin(u + 2.2) * 7], f1: [6 + Math.sin(u * 0.8) * 5, -4], f2: [-6 - Math.sin(u * 0.8) * 5, -2], head: -0.45, k: 7.5 }; } // kurtuluşu olmayan düşüş: çırpınır, yüzükoyun döner
    if (!p.ground) {
      const up = p.vy < 0, w = clamp((p.vy + 60) / 300, 0, 1); if (s.load) return { ...o, lean: 0.05, hip: -15, f1: [5, -4], f2: [-3, -1], h1: [8.4, -14], h2: [7.6, -12.6], z1: 1.6, z2: -1.6, k: 18 };
      return { ...o, lean: 0.12 * run, hip: -16, f1: up ? [lerp(2, 6.5, clamp(1 + p.vy / 300, 0, 1)), lerp(-1, -8, clamp(1 + p.vy / 300, 0, 1))] : [lerp(6.5, 5, w), lerp(-8, 0.6, w)], f2: up ? [-7, 1.5] : [lerp(-7, -1.5, w), lerp(1.5, -1.6, w)], h1: up ? [6, -20] : [lerp(6, 9.5, w), lerp(-20, -30, w)], h2: up ? [-6, -17] : [lerp(-6, -9, w), lerp(-17, -28, w)], head: lerp(-0.18, 0.3, w), k: 16 };
    }
    if (p.eg > 0) { const w = Math.sin(clamp(p.eg / 0.44, 0, 1) * Math.PI) ** 0.7; return { ...o, hip: lerp(-15.4, -8.4, w), lean: lerp(0.08, 0.98, w), f1: [4.4, 0], f2: [-5.6, 0, 0.35 * w], h1: [lerp(8.2, 12.4, w), lerp(-14, -3.2, w)], h2: [lerp(7.4, 10.6, w), lerp(-12.6, -2.4, w)], z1: 1.8, z2: -1.8, head: lerp(0.1, 0.3, w), k: 26 }; } // çömelir, iki eliyle yerden alır ya da yere koyar
    if (p.lev > 0) { const u = clamp(p.lev / 0.5, 0, 1), w = Math.sin(u * Math.PI); return { ...o, lean: 0.12 + 0.36 * w, hip: -14.8, h1: [9 - w * 1.5, lerp(-13, -25, u)], h2: [7.6 - w * 1.5, lerp(-12, -23, u)], f1: [4, 0], f2: [-4.5, 0], z1: 0.8, z2: -0.8, head: 0.1, k: 24 }; }
    if (s.gul && (p.pull === s.gul || (p.push && s.gul.itv > 0.5))) { // gülle: eller demirin yüzünde, ağırlık topuklarda
      const G = s.L.gulle, g = s.gul, cek = p.pull === g, dn = p.face, bx = (G.x + Math.sin(g.a) * G.len - p.x) * dn, by = G.y + Math.cos(g.a) * G.len - p.y, z = g.zor || 0, st = Math.abs(p.vx) > 3, tt = z > 0.8 ? Math.sin(t * 31) * 0.35 * (z - 0.6) : 0, ox = cek ? -2 * z : -6.5, el = (a) => [bx - Math.cos(a) * G.r - ox + tt, by + Math.sin(a) * G.r], top = Math.asin(clamp((-24 - by) / G.r, -0.35, 0.87));
      const f = (u) => { const q = this.foot(u, 0.22); return [q[0] * 0.9 + (cek ? 2 + 6.5 * z : -4.5), q[1] * (1 - 0.4 * z)]; }, y = cek ? 0.06 - 0.6 * z : 0.52;
      return { ...o, ox, lean: y + (st ? Math.sin(ph * 2 * TAU) * 0.03 : 0), hip: (cek ? -14.4 + 3.4 * z : -12.8), f1: st ? f(ph) : [cek ? 5 + 8 * z : 4, 0, cek ? -0.35 * z : 0], f2: st ? f(ph + 0.5) : [cek ? -2 + 5.5 * z : -9.5, 0], h1: el(top - 0.16), h2: el(top + 0.24), z1: 3, z2: -3, head: cek ? 0.1 + 0.35 * z : 0.3, k: 20 };
    }
    if (p.pull) { // kulptan tutar; çekerken topuklarına yüklenir, iterken omuzunu verir
      const c = p.pull, gx = (p.face > 0 ? c.x - p.x : p.x - c.x - c.w) + 1.6, mv = clamp((p.vx * p.face) / 50, -1, 1), back = Math.max(0, -mv), fw = Math.max(0, mv), st = Math.abs(p.vx) > 4, f = (u) => { const q = this.foot(u, 0.3); return [q[0] * 1.2 + (back ? 3.6 * back : -4 * fw), q[1]]; };
      return { ...o, lean: 0.1 - 0.62 * back + 0.42 * fw + (st ? Math.sin(ph * 2 * TAU) * 0.03 : 0), hip: -14.6 + back * 1.6 + fw * 1.2, f1: st ? f(ph) : [3.4, 0], f2: st ? f(ph + 0.5) : [-3.6, 0], h1: [gx, -20], h2: [gx, -17.4], z1: 1.4, z2: -1.4, head: 0.1 + back * 0.32, k: 20 };
    }
    if (p.push) {
      return { ...o, ox: -7.5, lean: 0.56, hip: -13.2 + Math.sin(ph * 2 * TAU) * 0.5, f1: this.foot(ph, 0.25).map((q, i) => (i ? q : q * 1.3 - 1)), f2: this.foot(ph + 0.5, 0.25).map((q, i) => (i ? q : q * 1.3 - 1)), h1: [12.6, -22], h2: [12.6, -17], head: 0.25, k: 18 };
    }
    if (p.stun > 0) return { ...o, hip: -9 - (0.42 - p.stun) * 9, lean: 0.62, f1: [5, 0], f2: [-5.5, 0], h1: [8, -3], h2: [3, -8], head: 0.35, k: 26 };
    if (p.slide) { // yan döner, arkaya yaslanır, ön ayağıyla frenler, bir eli toprakta
      const w = Math.sin(t * 23) * 0.4, sd = Math.sin(p.x * 0.045) > 0, j = Math.max(0, Math.sin(p.x * 0.13) + 0.4 * Math.sin(p.x * 0.31)) ** 2, a = Math.atan(this.slope || 0); return { ...o, yaw: p.face > 0 ? 0.75 : Math.PI - 0.75, rot: a * 0.9, lean: -a * 0.9 - 0.3 + Math.sin(t * 5) * 0.05, hip: -9 - 3.4 * j, f1: sd ? [12.5 - 5 * j, -0.4 - 5 * j] : [4, -0.4 - 2 * j], f2: sd ? [3.4, -0.4] : [12 - 4 * j, -0.4 - 4 * j], h1: [3 + 5 * j, -24 - 8 * j], h2: [-13, -4 + w], z1: 5, z2: -4.4, fz: 1.8, head: 0.32, k: 19, flat: true };
    }
    const acc = Math.max(-0.22, Math.min(0.22, (this.ac || 0) * 0.00032));
    if (v > 10) {
      // yürüyüş ve koşu gerçek kayıttan gelir: topukla basar, parmak ucuyla iter, kol karşı bacağı geriden izler
      const w = ease(clamp((v - 66) / 62, 0, 1)), load = p.load || s.load ? 1 : 0, A = (k, u) => an(k, u, w), G = clamp(v / 58, 0.35, 1), up = ph + 0.5;
      const lean = 0.05 + 0.2 * w + acc - load * 0.17 + (A('l', ph) + A('l', up)) * 0.5, hip = -15.75 + 0.5 * w - (A('b', ph) + A('b', up)) * 0.62 * G + load * 1.1, nx = Math.sin(lean) * 10.5, ny = hip - Math.cos(lean) * 10.5 + 1.7;
      const ft = (u) => [A('x', u) * G + 0.4, -A('y', u) * G, A('a', u) * G], hn = (u) => [nx + A('hx', u) * (0.55 + 0.45 * G), ny + A('hy', u)];
      const f1 = ft(ph), f2 = ft(up);
      const r = { ...o, lean, hip, f1, f2, h1: hn(ph), h2: hn(up), z1: 3.4 - 1.5 * w, z2: -3.4 + 1.5 * w, head: -lean * 0.5 + 0.06 + load * 0.12 + 0.03 * Math.sin(ph * 2 * TAU), k: 52 };
      if ((this.slope || 0) < -0.55) { const u = Math.min(1, (-this.slope - 0.55) / 0.5), s2 = Math.sin(ph * TAU); r.lean += 0.52 * u; r.hip += 2.2 * u; r.h1 = [lerp(r.h1[0], 11 + s2 * 3, u), lerp(r.h1[1], -9 - Math.max(0, s2) * 6, u)]; r.h2 = [lerp(r.h2[0], 9 - s2 * 3, u), lerp(r.h2[1], -7 - Math.max(0, -s2) * 6, u)]; r.head -= 0.35 * u; } else if ((this.slope || 0) > 0.2) { r.lean -= 0.16 * Math.min(1, this.slope); r.hip += 1.1 * Math.min(1, this.slope); } // yokuşta ellerinden destek alır, inişte geriye yaslanır
      if (p.limp > 0) { const w = Math.min(1, p.limp / 1.2), c = Math.max(0, Math.cos(ph * TAU)); r.hip += c * 2.1 * w; r.lean += 0.1 * w + c * 0.07 * w; r.f1 = [r.f1[0] * (1 - 0.3 * w), r.f1[1] * (1 - 0.45 * w)]; r.h2 = [lerp(r.h2[0], 2.6, w), lerp(r.h2[1], -12, w)]; r.head += 0.08 * w; } // sert düşüşün ardından topallar
      if (this.land > 0) { const w = (this.land / (this.land0 || 0.2)) * clamp((this.land0 || 0.2) / 0.2, 0.7, 1.7); r.hip += 3.6 * w; r.lean += 0.2 * w; r.head += 0.12 * w; }
      if (load) { const jg = Math.cos(ph * 2 * TAU) * 0.5; r.h1 = [8.6, -14 + jg]; r.h2 = [7.8, -12.6 + jg]; r.z1 = 1.8; r.z2 = -1.8; r.k = 26; if (past) r.head += 0.1; return r; }
      if (past && (this.ht < 0.95 || this.low > 0.72)) { r.h1 = this.nose; r.z1 = 0.5; } // önce ağzını kapar, sonra dudaklarını sıkıp koşar
      else if (!past && this.exert > 0.5) { r.lean += 0.1; r.head -= 0.06; }
      return r;
    }
    if (s.dam && s.dam.bak > 0.05 && !past) { const u = ease(clamp(s.dam.bak / 0.8, 0, 1)); return { ...o, hip: -16, lean: -0.13 * u, h1: [lerp(3.2, 5.6, u), lerp(-13.6, -19, u)], h2: [lerp(-2.6, 3.6, u), lerp(-13.6, -17, u)], head: -0.72 * u, k: 5 }; } // başını kaldırır, elleri göğsünde
    if (p.duvT > 0 && !s.load && !past) { const w = Math.sin(t * 2.2) * 0.5; return { ...o, ox: -5.6, lean: 0.3, hip: -15, f1: [3.6, 0], f2: [-4.4, 0], h1: [12.4, -28.5 + w], h2: [12.2, -20 - w], z1: 3, z2: -2.6, head: -0.26, k: 13 }; } // önü kapalı: avuçlarını duvara dayar, yukarı bakar
    if (Math.abs(this.uc || 0) > 0.25 && !s.load && !past) { // uçurum dibinde ayak uçları boşta: kollarıyla denge arar
      const e = this.uc, w = Math.sin(t * 7.3) * 0.6 + Math.sin(t * 11.9) * 0.4, u = Math.sin(t * 5.1); return { ...o, lean: -0.2 * e + 0.05 * w, hip: -14.6 + 0.35 * u, f1: [1.8, 0], f2: [-3.2, 0], h1: [7.4 + u * 1.4, -21.5 - w * 4.6], h2: [-8.2 - u * 1.2, -21 + w * 4.8], z1: 5.4, z2: -5.4, head: 0.34 * e, k: 10 };
    }
    const usu = (this.wet || 0) > 0.3 && !past ? Math.sin(t * 41) * 0.32 * this.wet : 0;
    const idle = this.idle || 0, look = idle > 5 && idle % 11 > 7 ? -0.42 : 0;
    const r = { ...o, hip: -16.15 + br * 0.12, h1: usu ? [lerp(3.2, 4.8, this.wet), lerp(-13.6, -20, this.wet) + usu] : [3.2, -13.6 + br * 0.4], h2: usu ? [lerp(-2.6, 3.4, this.wet), lerp(-13.6, -18.4, this.wet) - usu] : [-2.6, -13.6 + br * 0.4], head: Math.sin(t * 0.37) * 0.1 + look + (usu ? 0.16 * this.wet : 0), lean: acc + (usu ? 0.12 * this.wet : 0) };
    if (s.gok && s.L.sky && p.x > s.L.sky.x0 && p.x < s.L.sky.x1 && !past) { // ışığa bakar, eli ona uzanır; batınca eli boş iner
      const g = s.gok, u = g.st === 'dogdu' ? ease(clamp(g.k * 7, 0, 1)) * (1 - ease(clamp((g.k - 0.72) / 0.28, 0, 1))) : 0, b = g.st === 'gece' || (g.st === 'bekle' && g.i >= 0) ? ease(clamp(g.t / 1.4, 0, 1)) : 0;
      if (g.st === 'gece' && g.t > 1.6 && g.t < 5.6) return { ...o, hip: -6.8, lean: 0.62, f1: [6.5, 0], f2: [-8, 0], h1: [7, -5], h2: [5, -5], head: 0.75, k: 4 }; // güneş de batınca dizlerinin üstüne çöker
      return { ...r, lean: -0.08 * u + 0.12 * b, h1: [lerp(3.2, 9.5, u), lerp(-13.6, -27 + Math.sin(t * 2.3) * 0.7, u)], head: lerp(lerp(0, -0.42, u), 0.48, b), k: 7 };
    }
    if (s.load) return { ...r, lean: -0.13, hip: -15 + br * 0.15, h1: [8.6, -14 + br * 0.25], h2: [7.8, -12.6 + br * 0.25], f1: [3.2, 0], f2: [-3.4, 0], z1: 1.8, z2: -1.8, head: 0.14 };
    if (idle > 16 && !past) return { ...r, hip: -6.4 + br * 0.15, lean: 0.34, f1: [10.5, 0], f2: [8, 0], h1: [9, -9], h2: [7.5, -9], head: 0.34 + Math.sin(t * 0.5) * 0.08, k: 3.2 }; // oturup bekler
    if (this.land > 0) { const w = Math.sin(clamp(this.land / (this.land0 || 0.2), 0, 1) * Math.PI * 0.75 + 0.5), g = clamp((this.land0 || 0.2) / 0.2, 0.7, 1.8); r.hip = -16 + 4 * w * g; r.lean = 0.26 * w * g; r.h1 = [6 + 2 * g, -14 + 2 * g]; r.h2 = [-7 - g, -17 - 2 * g]; r.z1 = 4; r.z2 = -4; }
    if (past) { // burnunu kapar, öteki eli göğsünde; hava bittikçe içine kapanır
      const w = ease(clamp((this.low - 0.45) / 0.5, 0, 1)); r.h1 = this.nose; r.z1 = 0.5; r.h2 = this.ht < 0.4 ? [-1, -15] : [lerp(4.4, 5, w), lerp(-20.5, -18, w)]; r.z2 = -0.4; r.lean = lerp(-0.03, 0.34, w); r.hip = lerp(-16.1, -12.8, w); r.head = lerp(0.02, 0.34, w); r.f1 = [lerp(2, 3.4, w), 0]; r.f2 = [lerp(-2.4, -3.6, w), 0];
    } else if (this.exert > 0.55) { // eller dizde, soluk soluğa
      const w = ease(clamp((this.exert - 0.55) / 0.3, 0, 1)); r.lean = lerp(r.lean, 0.72, w); r.hip = lerp(r.hip, -13.4, w); r.h1 = [lerp(r.h1[0], 5.2, w), lerp(r.h1[1], -8.6, w)]; r.h2 = [lerp(r.h2[0], 3.4, w), lerp(r.h2[1], -8.8, w)]; r.f1 = [3.4, 0]; r.f2 = [-3, 0]; r.head = lerp(r.head, -0.34, w); r.k = 9;
    }
    return r;
  }
  // Ayak basış evresinde yere göre sabit kalır, salınımda dizden kırılarak öne gelir
  foot(u, run) {
    u -= Math.floor(u); const st = 0.6 - 0.22 * run, L = 4.2 + 6.4 * run;
    if (u < st) return [L - (2 * L * u) / st + 0.5, 0];
    const k = (u - st) / (1 - st), e = k * k * (3 - 2 * k); return [-L + 2 * L * e + 0.5 - Math.sin(k * Math.PI) * 2 * run, -Math.sin(Math.PI * k ** 0.8) * (2.2 + 6.2 * run) - (k < 0.5 ? Math.sin(k * TAU) * 2.6 * run : 0)];
  }
  // Kenar: eller dünyada sabit kalır, beden altlarında sallanır, çekilir, göğsünü yaslar, dizini atar
  ledge(p, o, t) {
    const m = p.m || {}, k = p.t, h = m.h || m.y0 - m.y1, top = (m.top ?? m.y1) - p.y, ex = ((m.edge ?? p.x + p.face * 6) - p.x) * p.face, e = (a, b) => ease(clamp((k - a) / (b - a), 0, 1));
    if (h < 20) return { ...o, lean: 0.34 - 0.3 * e(0.5, 1), hip: -13.4 - 2.4 * e(0.4, 1), h1: [ex + 3, lerp(-13, -15, k)], h2: [-2, -15], f1: [ex + 3.5, Math.min(0, top)], f2: [lerp(-3, ex - 1, e(0.45, 0.9)), lerp(0, Math.min(0, top), e(0.45, 0.9))], head: 0.1, k: 40 };
    const sw = Math.sin(k * 26) * (1 - e(0, 0.3)), pull = e(0.24, 0.6), over = e(0.6, 0.86), up = e(0.82, 1);
    const hx = ex + 2.6, hand = (d) => [lerp(hx + d, 4 + d, up), lerp(top + 0.4, -11, up)];
    return { ...o, lean: lerp(lerp(-0.08, 0.3, pull), 0.95, over) * (1 - up) + 0.12 * up, hip: lerp(lerp(-16.4, -14, pull), -9.2, over) * (1 - up) - 15.6 * up, h1: hand(0.8), h2: hand(-1.4), z1: 2.2, z2: -2.4,
      f1: over > 0 ? [lerp(ex - 1.2, ex + 5, over), lerp(-7, Math.min(0, top + 0.2), over)] : [lerp(1.5 + sw * 4, ex - 1.2, pull), lerp(0.5, -7, pull) + Math.sin(k * 30) * pull * 1.2], f2: [lerp(lerp(-1.5 + sw * 5, ex - 1.6, pull), ex - 4 + up * 3, over), lerp(lerp(1, 0.5, pull), up ? Math.min(0, top) : 5, over)],
      head: lerp(-0.5 + 0.5 * pull, 0.1, over), k: 46 };
  }
  // Tutunma: her el ve ayak bir noktayı kavrar, beden geçip gidince bırakıp yenisine uzanır
  onRope(p, o, t) {
    const r = p.rope, D = p.rr + p.rlen, kind = r.kind, lad = kind === 'ladder', dt = this.dt || 0.016, dir = p.cl < 0 ? -1 : p.cl > 0 ? 1 : 0;
    const snap = (d, off = 0) => { d = clamp(d, 1, r.len + 34); return lad ? Math.round((r.y0 + d - off) / 11) * 11 + off - r.y0 : d; };
    if (this.gr?.r !== r) this.gr = { r, h1: { d: snap(D - 40) }, h2: { d: snap(D - 33) }, f1: { d: snap(D - 3) }, f2: { d: snap(D - (lad ? 13 : 0)) } }; const g = this.gr;
    const step = (a, b, hi, lo, far, near, T) => { // a ve b sırayla yer değiştirir
      for (const q of [a, b]) if (q.k !== undefined) { q.k += dt / T; if (q.k >= 1) { q.d = q.to; delete q.k; } }
      if (a.k !== undefined || b.k !== undefined || !dir) return; const q = dir < 0 ? (a.d > b.d ? a : b) : a.d < b.d ? a : b, y = q.d - D;
      if (dir < 0 ? y > lo : y < hi) { const to = snap(D + (dir < 0 ? far : near)); if (Math.abs(to - q.d) > 3) { q.from = q.d; q.to = to; q.k = 0; if (a === g.h1) this.onReach?.(kind); } } };
    step(g.h1, g.h2, -43, lad ? -33 : -31, lad ? -47 : -45, lad ? -31 : -30, 0.13);
    if (kind === 'rope') { if (dir < 0 && g.f1.d - D > 1.5 && g.f1.k === undefined) for (const q of [g.f1, g.f2]) { q.from = q.d; q.to = D - (q === g.f1 ? 10 : 7.5); q.k = 0; } for (const q of [g.f1, g.f2]) { if (q.k !== undefined) { q.k += dt / 0.3; if (q.k >= 1) { q.d = q.to; delete q.k; } } if (dir > 0 || q.d - D < -14) q.d = D - 3; } } else step(g.f1, g.f2, -14, 1.5, lad ? -12 : -9.5, 0, 0.14);
    const at = (q) => { const u = q.k === undefined ? 0 : ease(clamp(q.k, 0, 1)); return [(q.k === undefined ? q.d : lerp(q.from, q.to, u)) - D, q.k === undefined ? 0 : Math.sin(u * Math.PI)]; };
    const [a, la] = at(g.h1), [b, lb] = at(g.h2), [c, lc] = at(g.f1), [d, ld] = at(g.f2), reach = la - lb;
    if (lad) return { ...o, yaw: r.wall > 0 ? -1.32 : Math.PI + 1.32, hip: -16.2 - Math.max(lc, ld) * 0.8, lean: 0.02, h1: [3.4 - la * 1.6, a], h2: [3.4 - lb * 1.6, b], z1: 4 - la * 0.6, z2: -4 + lb * 0.6, f1: [3.4 - lc * 2, c], f2: [3.4 - ld * 2, d], fz: 2.7, roll: reach * 0.13 + (lc - ld) * 0.05, ox: Math.max(la, lb) * -1.2, head: dir < 0 ? -0.2 : dir > 0 ? 0.2 : -0.05, k: 60 };
    if (kind === 'root') return { ...o, ox: -4.4, lean: -0.2 - Math.max(lc, ld) * 0.06, hip: -15.4, h1: [4.6 - la * 2.4, a], h2: [4.6 - lb * 2.4, b], z1: 0.7 + la * 1.6, z2: -0.7 - lb * 1.6, f1: [10.6 - lc * 3, c], f2: [10.6 - ld * 3, d], fz: 1.7, head: dir < 0 ? -0.34 : 0.05, roll: reach * 0.09 - (lc - ld) * 0.04, k: 60 };
    const lag = clamp((this.bt - r.th) * -p.face, -0.9, 0.9), kick = dir ? 0 : 1, pm = (p.px || 0) * p.face * Math.cos(r.th); // sallanırken bacaklar gidişe öncülük eder
    const g1 = kick * (3 + lag * 9 + pm * 5.5), g2 = kick * (0.5 + lag * 7 + pm * 3);
    return { ...o, ox: -3.6, lean: -0.05 - lag * 0.12 - pm * 0.12 * kick, hip: -16.3 + pm * 0.5 * kick, h1: [3.8 - la * 2, a], h2: [3.6 - lb * 2, b], z1: 0.5 + la * 1.8, z2: -0.5 - lb * 1.8, f1: kick ? [g1 + 2, -1.5 - Math.abs(pm) * 3 - Math.sin(t * 1.7) * 0.5] : [3.8, c], f2: kick ? [g2, 0.6 - Math.abs(pm) * 1.2] : [3.2, d], fz: kick ? 1.5 : 0.9, head: dir < 0 ? -0.36 : 0.08 - lag * 0.3, roll: reach * 0.05, k: 60 };
  }
  // Nefes: derin alır, tutar, zorlanır; bırakınca verir, tükendiyse soluk soluğa kalır
  breathe(s, dt, t) {
    const b = this.bz, held = !!s.past && !s.dead, low = this.low; let ch, sh, hd = 0, lean = 0, ck = 0, dy = 0;
    if (held) {
      if (!this.was) { this.ht = 0; this.sp = 0; } this.ht += dt; const u = clamp(this.ht / 0.42, 0, 1), up = Math.sin(u * Math.PI / 2), set = ease(clamp((this.ht - 0.42) / 0.5, 0, 1));
      ch = 1.9 * up - 0.3 * set; sh = 2 * up - 1.1 * set; hd = -0.24 * Math.sin(u * Math.PI); ck = ease(clamp((this.ht - 0.3) / 0.25, 0, 1));
      // hava azaldıkça diyafram kasılmaları sıklaşır
      if (low > 0.42) { this.sp += dt * (0.9 + low * 2.4); const f = this.sp % 1, j = Math.exp(-f * 9) * Math.sin(Math.min(1, f * 12) * Math.PI / 2) * (low - 0.3) * 1.7; ch += j * 1.1; sh += j * 1.5; lean += j * 0.09; dy = j * 0.8; hd += j * 0.1; }
      const tr = Math.max(0, low - 0.62) * 2.4; b.j = tr ? (Math.sin(t * 47) + Math.sin(t * 31.7)) * 0.16 * tr : 0; sh += tr * 0.7;
    } else {
      if (this.was) { this.rt = 0; this.exert = Math.max(this.exert, clamp(this.wl * 1.15 - 0.08, 0, 1)); this.bph = this.wl > 0.9 ? 0 : 0.42; this.puff = 0.35 + this.wl * 0.65; }
      this.rt += dt; const mv = Math.min(1, Math.abs(s.p.vx) / 140) * 0.24 + (s.p.state === 'climb' && s.p.cl ? 0.3 : 0); this.exert = Math.max(mv, this.exert - dt * (this.exert > 0.55 ? 0.13 : 0.19));
      const e = this.exert, o = this.bph; this.bph += dt * (0.24 + e * 1.05); if (o < 0.42 && this.bph >= 0.42 && (e > 0.22 || this.soguk)) this.puff = Math.max(e, this.soguk ? 0.24 : 0); if (o < 1 && this.bph >= 1) { this.bph -= 1; this.inh = e > 0.3 ? e : 0; }
      const f = this.bph, w = f < 0.42 ? ease(f / 0.42) : (1 - ease((f - 0.42) / 0.58)); ch = (0.4 + 1.5 * e) * w - 0.2; sh = (0.15 + 1.3 * e) * w; lean = -0.05 * e * w; hd = -0.12 * e * w; b.j = 0;
    }
    this.was = held; this.wl = low; const a = 1 - Math.exp(-dt * 24); b.ch = lerp(b.ch, ch, a); b.sh = lerp(b.sh, sh, a); b.hd = lerp(b.hd, hd, a); b.lean = lerp(b.lean, lean, a); b.cheek = lerp(b.cheek, ck, a); b.dy = lerp(b.dy, dy, a);
  }
  // Zincire asılan da ipte sallanan gibi sarkar: aynı beden, aynı fizik
  asili(s) {
    const p = s.p; if (p.state !== 'hang' || !p.chain) return s; const c = p.chain, L = c.y1 - c.y0, r = (c.vr ||= { kind: 'rope', x: c.x, y0: c.y0, len: L + 8 }); r.th = c.th; r.om = c.om;
    return Object.create(s, { p: { value: { ...p, state: 'climb', rope: r, rr: L + 2 + (c.yk || 0), rlen: 36, cl: 0, px: 0, vx: 0 } } });
  }
  update(s, dt, t) { s = this.asili(s);
    const p = s.p; this.low = s.breath === undefined ? 0 : 1 - s.breath / s.maxBreath; this.sg = p.face; this.breathe(s, dt, t);
    { let tx = null, ty = 0, fear = 0; const see = (x, y, r, f) => { const d = Math.hypot(x - p.x, y - p.y); if (d < r) { tx = x; ty = y; fear = Math.max(fear, f * (1 - d / r)); } };
      if (s.L) { if (s.pro) see(s.L.pro.masa, p.y - 40, 150, 0); for (const q of s.L.lures) see(q.x, q.y, 260, 0); for (const q of s.L.sofralar) see(q.x, q.y - 4, 160, 0); if (s.shade) see(s.shade.x, s.shade.y - 20, 300, 1); if (s.nefs) see(s.nefs.x, s.nefs.y - 22, 460, 1); if (s.hunters) for (const h of s.hunters) if (h.st !== 'uyku' && h.st !== 'ozgur') see(h.x, h.y - 40, 420, 1); if (s.well?.on && !s.well.st) see(s.well.x, p.y - 30, 420, 1); if (s.fish?.on) see(s.fish.x, p.y, 420, 1); if (s.sur && t % 2.6 < 0.7) see(s.sur.x, p.y - 34, 460, 1); if (s.san?.bak) see(p.x + (Math.sin(t * 2.2) > 0 ? 90 : -90), p.y - 30, 300, 1); if (s.yv?.st === 'ic') see(s.L.yuva.x + 44, s.L.yuva.y - 40, 260, 0); if (s.L.gece && !s.sabah) for (const q of s.L.gece.sonen) if (!s.said.has('s' + q.k)) see(q.x, q.y, 330, 0); }
      this.tx0 = tx; const dx = tx === null ? 0 : tx - p.x, front = dx * p.face > 0, up = tx === null ? 0 : clamp(Math.atan2(ty - (p.y - 28), Math.abs(dx) + 6), -0.6, 0.5); this.lk = lerp(this.lk || 0, front ? up * 0.8 : tx !== null ? -0.16 : 0, 1 - Math.exp(-dt * 5)); this.fear = lerp(this.fear || 0, fear, 1 - Math.exp(-dt * 4)); this.blink = (t % 4.3 < 0.13 || (t % 9.7 > 9.5)) && this.fear < 0.5; }
    { // ıslaklık, uçurum, omuzdan bakış
      const w = s.waterAt ? s.waterAt(p.x, p.y) : null, de = w ? p.y - w.cur : 0; this.wet = clamp((this.wet || 0) + (p.swim || de > 16 ? 4 : de > 5 ? 0.5 : (this.yagis ? 0.05 : -0.06)) * dt, 0, p.swim || de > 5 ? 1 : this.yagis ? Math.max(0.35, this.wet || 0) : 1);
      const du = p.ground && p.state === 'free' && Math.abs(p.vx) < 5 && !p.ride && s.floorUnder ? (s.floorUnder(p.x + 9, p.y - 3) - p.y > 44 ? 1 : s.floorUnder(p.x - 9, p.y - 3) - p.y > 44 ? -1 : 0) : 0; this.uc = lerp(this.uc || 0, du * p.face, 1 - Math.exp(-dt * 6));
      const ar = this.tx0 !== null && this.tx0 !== undefined && (this.tx0 - p.x) * p.face < 0 && this.fear > 0.12 && !p.low && p.state === 'free' && !s.dead, bak = ar && (Math.abs(p.vx) < 12 || (t + 0.4) % 2 < 0.72) ? 1 : 0; this.om = lerp(this.om || 0, bak, 1 - Math.exp(-dt * 13)); this.hy = this.om * 2.4 * (Math.cos(this.yaw) >= 0 ? 1 : -1);
    }
    this.nose = [5 + Math.sin(this.q ? this.q.lean : 0) * 13, -29.2 + (this.q ? (1 - Math.cos(this.q.lean)) * 12 + (this.q.hip + 15.5) : 0)];
    this.dt = dt; if (p.state === 'climb' && p.rope) this.dangle(p, dt); else this.hr = null;
    this.ac = lerp(this.ac || 0, dt > 0 ? (p.vx - (this.ov || 0)) / dt * p.face : 0, 0.25); this.ov = p.vx;
    this.idle = p.ground && Math.abs(p.vx) < 5 && p.state === 'free' && !s.past && !s.dead ? (this.idle || 0) + dt : 0;
    this.land = Math.max(0, this.land - dt);
    const old = this.ph;
    const rn = clamp((Math.abs(p.vx) - 24) / 150, 0, 1); this.slope = lerp(this.slope || 0, p.ground ? clamp((p.sl || 0) * p.face, -1.6, 1.6) : 0, 1 - Math.exp(-dt * 14)); if (p.ground) this.ph += ((p.pull ? p.vx * p.face : Math.abs(p.vx)) * dt) / (p.pull && p.pull === s.gul ? 13 : p.push ? 25 : p.low ? 14 : lerp(26.5, 46, ease(clamp((Math.abs(p.vx) - 66) / 62, 0, 1))) * clamp(Math.abs(p.vx) / 58, 0.35, 1));
    if (Math.floor(old * 2) !== Math.floor(this.ph * 2) && p.ground && p.state === 'free') this.steps++;
    const g = yukPoz(s, this.pose(s, t), t); if (s.pro && s.pro.fener && !s.pro.al && !s.pro.gec && s.pro.dene <= 0 && !p.low) { g.h2 = [5.4 + (p.ground && Math.abs(p.vx) > 10 ? Math.sin(this.ph * TAU) * 0.8 : 0), -16 + Math.sin(this.ph * 2 * TAU) * 0.35]; g.z2 = -2.6; } g.z1 ??= 3; g.z2 ??= -3; g.fz ??= 1.5; g.roll ??= 0; g.ox ??= 0; if (p.ground && p.state === 'free' && !g.flat && Math.abs(this.slope || 0) > 0.03) for (const f of ['f1', 'f2', 'h1', 'h2']) if (g[f][1] > -11) g[f] = [g[f][0], g[f][1] + g[f][0] * this.slope]; if (p.state !== 'climb') this.gr = null;
    // gövde yarım turu omuzdan döner: önden geçerek
    const skid = p.ground && p.state === 'free' && !p.swim && !p.pull && p.vx * p.face < -25; const tw = p.ground && p.state === 'free' && !p.pull && !p.push && !p.low ? Math.sin(this.ph * TAU) * 0.2 * rn : 0; const ty = (g.yaw === undefined ? tw : 0) + (g.yaw ?? (skid ? (p.vx > 0 ? REST : Math.PI - REST) : p.face > 0 ? REST : Math.PI - REST)); this.yaw += (ty - this.yaw) * (1 - Math.exp(-dt * (g.yaw === undefined ? 11 : 9))); this.face = Math.cos(this.yaw);
    this.skv += ((-Math.abs(p.vx) * 0.026 - this.sk) * 90 - this.skv * 9 - (this.ac || 0) * 0.05) * dt; this.sk = clamp(this.sk + this.skv * dt, -6 + 4 * (this.wet || 0), 5 - 3 * (this.wet || 0));
    if (!this.q || !this.qb) { this.qb = structuredClone(g); this.so = this.sv = this.tl = this.tv = 0; }
    const a = 1 - Math.exp(-dt * g.k), q = this.qb;
    for (const k of ['lean', 'hip', 'head', 'rot', 'z1', 'z2', 'fz', 'roll', 'ox']) q[k] = lerp(q[k], g[k], a);
    for (const k of ['f1', 'f2']) q[k][2] = lerp(q[k][2] || 0, g[k][2] || 0, a); for (const k of ['f1', 'f2', 'h1', 'h2']) { q[k][0] = lerp(q[k][0], g[k][0], a); q[k][1] = lerp(q[k][1], g[k][1], a); }
    this.weight(p, g, dt, rn, q);
    // boyun noktasını dünya uzayında bul
    const n = this.toWorld(p, Math.sin(this.q.lean) * 11, this.q.hip - Math.cos(this.q.lean) * 10.5);
    const h = this.toWorld(p, Math.sin(this.q.lean) * 13 - 3.8, this.q.hip - Math.cos(this.q.lean) * 15.5 + this.bz.dy);
    const still = p.swim ? 0.25 : 1, agir = this.wet || 0, wd = (-p.vx * 1.6 - 40 * this.face) * still * (1 - 0.45 * agir) + (this.ruz || 0) * 170 * still * (1 - 0.6 * agir);
    if (s.dead && this.rd) { this.stepRag(s, dt); n[0] = this.rd[1].x; n[1] = this.rd[1].y; h[0] = this.rd[0].x; h[1] = this.rd[0].y; } else if (!s.dead) { this.rd = null; this.rside = undefined; this.pin = null; this.nofloor = false; }
    this.scarf.step(n[0], n[1], wd, p.swim ? -10 : 95 + 190 * agir, Math.min(dt, 0.03), t, s.dead && this.rd && !this.nofloor ? s.floorUnder(n[0], n[1] - 5) - 1 : p.ground ? p.y - 1.4 : 1e9);
    this.braid.step(h[0], h[1], wd * 0.5, p.swim ? 5 : 260, Math.min(dt, 0.03), t + 4, s.dead && this.rd && !this.nofloor ? s.floorUnder(h[0], h[1] - 5) - 1 : 1e9);
  }
  // Ağırlık: gövde pozun peşinden yay gibi gelir. Yere basınca çöker, hızlanınca geride kalır, durunca öne taşar
  weight(p, g, dt, rn, q) {
    const free = p.state === 'free' && !p.swim && !g.flat && !p.pull; if (!p.ground) this.lvy = p.vy; else if (this.air) this.sv += clamp((this.lvy || 0) * 0.34, 0, 150); if (this.air === false && !p.ground && p.vy < -100) this.sv -= 46; this.air = !p.ground;
    if (this.steps !== this.st0) { if (this.steps) this.sv += 9 + 17 * rn + (p.load ? 14 : 0); this.st0 = this.steps; }
    const lag = free && p.ground ? clamp(-(this.ac || 0) * 0.00046, -0.3, 0.3) : 0, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.sv += (-this.so * 300 - this.sv * 19) * h; this.so += this.sv * h; this.tv += ((lag - this.tl) * 150 - this.tv * 13) * h; this.tl += this.tv * h; }
    this.so = clamp(this.so, -1.6, 6.5); const k = (this.fk = lerp(this.fk ?? 1, free ? 1 : 0, 1 - Math.exp(-dt * 16))), y = this.so * k, l = this.tl * k;
    this.q = { ...q, hip: Math.min(-5, q.hip + y), lean: q.lean + l + y * 0.028, head: q.head - l * 0.75 + y * 0.03, f1: q.f1, f2: q.f2, h1: [q.h1[0] + l * 9, q.h1[1] + y * 0.8], h2: [q.h2[0] + l * 9, q.h2[1] + y * 0.8] };
  }
  gust(d, k) { for (const ch of [this.scarf, this.braid]) ch.p.forEach((q, i) => { q.px -= d * k * i * 0.9; q.py += k * i * 0.25; }); }
  // Asılı beden ellerinden sarkar: ipin peşinden gecikerek gelir, varınca biraz geçer
  dangle(p, dt) { const r = p.rope; if (this.hr !== r) { this.hr = r; this.bt = r.th + p.face * -0.5; this.btv = p.face * 3.4 + (r.om || 0); } const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.btv += ((r.th - this.bt) * 58 - (this.btv - r.om) * 3.4 + (p.px || 0) * 5) * h; this.bt += this.btv * h; } }
  free(p) { return p.state === 'climb' && p.rope && p.rope.kind === 'rope' && !p.rope.wall && this.bt !== undefined; }
  tilt(p) { if (this.free(p)) return -this.bt; return p.state === 'climb' && p.rope ? -p.rope.th : this.q.rot * Math.sign(this.face || 1); }
  toWorld(p, x, y, z = 0) {
    const r = this.tilt(p), c = Math.cos(r), s = Math.sin(r), fr = this.free(p), py = fr ? -p.rlen : p.state === 'climb' ? 0 : -13; if (fr) p = { ...p, x: p.rope.x + Math.sin(p.rope.th) * p.rr, y: p.rope.y0 + Math.cos(p.rope.th) * p.rr + p.rlen }; x += this.q.ox || 0; const X = x * Math.cos(this.yaw) - z * Math.sin(this.yaw), Y = y - py;
    return [p.x + X * c - Y * s, p.y + py + X * s + Y * c];
  }
  // ── Bez bebek: ölüm anında poz gevşer, gövde fiziğe bırakılır
  ragdoll(s, kx = 0, ky = 0) {
    const p = s.p, q = this.q, L = Math.sin(q.lean), C = Math.cos(q.lean), W = (x, y) => { const [X, Y] = this.toWorld(p, x, y); return X && { x: X, y: Y }; };
    const hip = [0, q.hip], neck = [L * 10.5, q.hip - C * 10.5], mid = (a, b2, k) => [(a[0] + b2[0]) / 2 + k, (a[1] + b2[1]) / 2];
    const pts = [[neck[0] + L * 4, neck[1] - 6.6], neck, hip, mid(neck, q.h1, -1), q.h1, mid(neck, q.h2, -1), q.h2, mid(hip, q.f1, 2), q.f1, mid(hip, q.f2, 2), q.f2].map(([x, y]) => W(x, y));
    const H = 1 / 120; this.rd = pts.map((o, i) => { const j = (Math.random() - 0.5) * 16, v = p.vx + kx * (i < 7 ? 1 : 0.45) + j, w = clamp(p.vy, -300, 520) + ky; return { ...o, px: o.x - v * H, py: o.y - w * H }; });
    this.bones = [[0, 1, 6.6], [1, 2, 10.5], [1, 3, 6.6], [3, 4, 6.6], [1, 5, 6.6], [5, 6, 6.6], [2, 7, 7.2], [7, 8, 7.2], [2, 9, 7.2], [9, 10, 7.2]]; this.rside = Math.sign(this.face) || 1; this.rt0 = 0; this.ra = 0;
    // kas belleği: ilk anda beden duruşunu korumaya çalışır, sonra bırakır
    const n = this.rd[1], h = this.rd[2], ax = (h.x - n.x) / 10.5, ay = (h.y - n.y) / 10.5; this.shape = this.rd.map((o) => [(o.x - n.x) * ax + (o.y - n.y) * ay, (o.y - n.y) * ax - (o.x - n.x) * ay]);
  }
  stepRag(s, dt) { this.ra += Math.min(dt, 0.05); const H = 1 / 120; while (this.ra >= H) { this.ra -= H; this.rt0 += H; this.ragH(s, H); } }
  ragH(s, H) {
    const P = this.rd, sd = this.rside, wat = s.waterAt, tone = Math.max(0, 1 - this.rt0 / 0.45) ** 2 * 0.09;
    for (const o of P) { const w = wat ? s.waterAt(o.x, o.y) : null, d = w ? 0.965 : 0.9965, vx = clamp((o.x - o.px) * d, -7, 7), vy = clamp((o.y - o.py) * d, -7, 7); o.px = o.x; o.py = o.y; o.x += vx; o.y += vy + (w ? 40 : 860) * H * H; }
    // eklem sürtünmesi: komşu parçalar birbirinin hızına yaklaşır
    for (const [a, b] of this.bones) { const A = P[a], B = P[b], dx = (B.x - B.px - A.x + A.px) * 0.025, dy = (B.y - B.py - A.y + A.py) * 0.025; A.px -= dx; A.py -= dy; B.px += dx; B.py += dy; }
    if (tone > 0.001) { const n = P[1], h = P[2], l = Math.hypot(h.x - n.x, h.y - n.y) || 1, ax = (h.x - n.x) / l, ay = (h.y - n.y) / l; P.forEach((o, i) => { if (i === 1 || i === 2) return; const [u, v] = this.shape[i]; o.x += (n.x + u * ax - v * ay - o.x) * tone; o.y += (n.y + u * ay + v * ax - o.y) * tone; }); }
    const far = (a, b, m) => { const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01; if (d >= m) return; const c = ((d - m) / d) * 0.35; A.x += dx * c; A.y += dy * c; B.x -= dx * c; B.y -= dy * c; };
    const hinge = (a, b, c, g) => { const A = P[a], B = P[b], C = P[c], ux = B.x - A.x, uy = B.y - A.y, l = Math.hypot(ux, uy) || 1, nx = -uy / l, ny = ux / l, off = (C.x - B.x) * nx + (C.y - B.y) * ny; if (off * g < 0) { C.x -= nx * off * 0.5; C.y -= ny * off * 0.5; B.x += nx * off * 0.25; B.y += ny * off * 0.25; } }; // diz ve dirsek ters bükülmez
    for (let k = 0; k < 8; k++) {
      for (const [a, b, l] of this.bones) { const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01, c = ((d - l) / d) * 0.5; A.x += dx * c; A.y += dy * c; B.x -= dx * c; B.y -= dy * c; }
      far(0, 2, 14.6); far(1, 7, 10); far(1, 9, 10); far(2, 8, 7.5); far(2, 10, 7.5); far(1, 4, 5.5); far(1, 6, 5.5); hinge(2, 7, 8, sd); hinge(2, 9, 10, sd); hinge(1, 3, 4, -sd); hinge(1, 5, 6, -sd);
      this.pin?.(P, H, k);
      if (this.nofloor) continue; for (let i = 0; i < 11; i++) { const o = P[i], g = s.floorUnder(o.x, o.y - 5) - (i === 0 ? 4.6 : i < 3 ? 2.8 : 1.5); if (o.y - g > 30) o.x = o.px; else if (o.y > g) { o.y = g; o.hit = 1; } }
    }
    for (const o of P) if (o.hit) { o.hit = 0; o.px = o.x - (o.x - o.px) * 0.86; o.py = Math.max(o.py, o.y - 0.4); }
  }
  drawRag(ctx, ink, red, fade = 1, light = null) {
    const P = this.rd, st = (w, ...i) => { ctx.lineWidth = w; ctx.beginPath(); i.forEach((k, n) => (n ? ctx.lineTo(P[k].x, P[k].y) : ctx.moveTo(P[k].x, P[k].y))); ctx.stroke(); };
    ctx.save(); ctx.globalAlpha *= fade; ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineCap = ctx.lineJoin = 'round';
    const lt = light || {}, B = (i, j, ra, rb, col) => { ctx.fillStyle = col; bone(ctx, P[i].x, P[i].y, P[j].x, P[j].y, ra, rb); };
    const arm = (e, h, col) => { B(1, e, 1.5, 1.12, col); B(e, h, 1.12, 0.78, col); ctx.fillStyle = lt.skin || ink; const a = Math.atan2(P[h].y - P[e].y, P[h].x - P[e].x); ctx.beginPath(); ctx.ellipse(P[h].x, P[h].y, 1.5, 1.05, a, 0, TAU); ctx.fill(); };
    const n = P[1], h = P[2], a = Math.atan2(h.y - n.y, h.x - n.x), sd = this.rside ??= Math.sign(this.face) || 1;
    const leg = (k, f, col) => { B(2, k, 2.1, 1.5, col); B(k, f, 1.5, 1.2, col); const q = Math.atan2(P[f].y - P[k].y, P[f].x - P[k].x) - (Math.PI / 2) * sd * 0.85; ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(P[f].x + Math.cos(q) * 1.5, P[f].y + Math.sin(q) * 1.5, 2.9, 1.4, q, 0, TAU); ctx.fill(); };
    arm(5, 6, lt.far || ink); leg(9, 10, lt.far || ink); leg(7, 8, ink);
    // etek: iki dizin ortasına doğru uzanır, kenarı dalgalı
    const mx = (P[7].x + P[9].x) / 2, my = (P[7].y + P[9].y) / 2, b = Math.atan2(my - h.y, mx - h.x), cx = Math.cos(b), cy = Math.sin(b), sp = 4.6 + Math.min(2.4, Math.hypot(P[7].x - P[9].x, P[7].y - P[9].y) * 0.25), ex = h.x + cx * 8, ey = h.y + cy * 8, tx = -Math.sin(a), ty = Math.cos(a);
    const g = ctx.createLinearGradient(n.x, n.y, ex, ey); g.addColorStop(0, lt.cloth || ink); g.addColorStop(1, ink); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(n.x + tx * 2.4, n.y + ty * 2.4); ctx.quadraticCurveTo((n.x + h.x) / 2 + tx * 2.9, (n.y + h.y) / 2 + ty * 2.9, h.x + tx * 2.5, h.y + ty * 2.5); ctx.quadraticCurveTo(h.x - cy * 4.4 + cx * 3, h.y + cx * 4.4 + cy * 3, ex - cy * sp, ey + cx * sp); ctx.quadraticCurveTo(ex + cx * 1.8, ey + cy * 1.8, ex + cy * sp, ey - cx * sp); ctx.quadraticCurveTo(h.x + cy * 4.4 + cx * 3, h.y - cx * 4.4 + cy * 3, h.x - tx * 2.5, h.y - ty * 2.5); ctx.quadraticCurveTo((n.x + h.x) / 2 - tx * 2.9, (n.y + h.y) / 2 - ty * 2.9, n.x - tx * 2.4, n.y - ty * 2.4); ctx.fill();
    // baş: yüz yaşarken baktığı yanda, saç arkada
    const u = Math.atan2(P[0].y - n.y, P[0].x - n.x) + Math.PI / 2; ctx.save(); ctx.translate(P[0].x, P[0].y); ctx.rotate(u); ctx.scale(sd, 1); ctx.fillStyle = lt.skin || ink; ctx.beginPath(); ctx.ellipse(1, 0.9, 3.75, 4.35, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -0.4); ctx.lineTo(5.6, 1.4); ctx.lineTo(4.2, 2.2); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(-1.35, 0, 4.35, 4.85, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(4.2, -1); ctx.quadraticCurveTo(3.4, -5.2, -1.5, -5); ctx.lineTo(-1, -1.6); ctx.closePath(); ctx.fill(); ctx.restore();
    arm(3, 4, ink); ctx.fillStyle = red; ctx.beginPath(); ctx.ellipse(n.x, n.y, 1.9, 3.1, a, 0, TAU); ctx.fill(); ctx.restore();
  }
  tail(c, red, ink, lit) {
    // atkı: kıvrıldıkça genişliği değişen, altı gölgeli kumaş
    const P = this.scarf.p, L = [], R = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d, w = (1.75 - i * 0.05) * (0.72 + 0.28 * Math.cos(i * 1.25 + P[i].x * 0.09 + P[P.length - 1].y * 0.12)); L.push([P[i].x + nx * w, P[i].y + ny * w]); R.push([P[i].x - nx * w, P[i].y - ny * w]); }
    const strip = (A, B) => { c.beginPath(); c.moveTo(A[0][0], A[0][1]); for (let i = 1; i < A.length; i++) c.lineTo(A[i][0], A[i][1]); for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill(); };
    c.save(); c.lineJoin = c.lineCap = 'round'; c.fillStyle = red; strip(L, R); const mid = P.map((q) => [q.x, q.y]); const under = L[4][1] > R[4][1] ? L : R; c.globalAlpha *= 0.42; c.fillStyle = '#000'; strip(under, mid);
    if (lit) { c.globalAlpha = 0.34; c.strokeStyle = lit; c.lineWidth = 0.4; const up = under === L ? R : L; c.beginPath(); up.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); }
    c.restore(); c.fillStyle = red; const e = P[P.length - 1], f = P[P.length - 2], a = Math.atan2(e.y - f.y, e.x - f.x); c.strokeStyle = red; c.lineWidth = 0.45; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(e.x, e.y + i * 0.9); c.lineTo(e.x + Math.cos(a + i * 0.3) * 2.4, e.y + i * 0.9 + Math.sin(a + i * 0.3) * 2.4); } c.stroke();
    // örgü: birbirine geçen boğumlar
    const B = this.braid.p; c.fillStyle = ink; for (let i = 0; i < B.length - 1; i++) for (const u of [0.25, 0.75]) { const x = lerp(B[i].x, B[i + 1].x, u), y = lerp(B[i].y, B[i + 1].y, u), an = Math.atan2(B[i + 1].y - B[i].y, B[i + 1].x - B[i].x) + ((i * 2 + (u > 0.5 ? 1 : 0)) % 2 ? 0.5 : -0.5); c.beginPath(); c.ellipse(x, y, 1.6, 1.3 - i * 0.13, an, 0, TAU); c.fill(); }
  }
  // Her katman küçük bir tuvalde çizilir; ışığa bakan kenar kendi biçiminden çıkarılır
  lit(ctx, cx, cy, light, k, paint) {
    const m = ctx.getTransform(), S = Math.min(6, Math.max(1, m.a)), N = Math.ceil(116 * S); this.A ||= document.createElement('canvas'); this.B ||= document.createElement('canvas');
    for (const o of [this.A, this.B]) if (o.width !== N) o.width = o.height = N; const a = this.A.getContext('2d'), b = this.B.getContext('2d');
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1; a.clearRect(0, 0, N, N); a.setTransform(S, 0, 0, S, (58 - cx) * S, (58 - cy) * S); a.lineCap = a.lineJoin = 'round'; paint(a);
    ctx.drawImage(this.A, cx - 58, cy - 58, 116, 116); if (!light) return;
    const [lx, ly] = light.d; for (const [w, al] of [[0.55, 0.5], [1.3, 0.2], [2.6, 0.13]]) {
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.clearRect(0, 0, N, N); b.drawImage(this.A, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = light.c; b.fillRect(0, 0, N, N); b.globalCompositeOperation = 'destination-out'; b.drawImage(this.A, -lx * w * S, -ly * w * S);
      ctx.save(); ctx.globalAlpha *= al * k; ctx.drawImage(this.B, cx - 58, cy - 58, 116, 116); ctx.restore();
    }
  }
  draw(ctx, s, ink, red, light) { s = this.asili(s);
    const p = s.p, q = this.q; if (!q) return;
    if (s.dead && this.rd) { this.tail(ctx, red, ink); this.lit(ctx, this.rd[1].x, this.rd[1].y, light, 0.8, (c) => this.drawRag(c, ink, red, 1, light)); return; }
    const back = Math.sin(this.yaw) < -0.4; if (!back) this.tail(ctx, red, ink, light?.c);
    const b = this.bz, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), P = (x, y, z = 0) => [x * cy - z * sy, y], near = (z) => z * cy, lean = q.lean + b.lean, L = Math.sin(lean), C = Math.cos(lean), hy = q.hip + b.dy, nx = L * 10.5, ny = hy - C * 10.5, wide = (fx, z) => Math.hypot(fx * cy, z * sy), skin = light?.skin || ink, cloth = light?.cloth || ink, far = light?.far || ink;
    const at = (c) => { const fr = this.free(p), pv = fr ? p.rlen : p.state === 'climb' ? 0 : 13; if (fr) c.translate(p.rope.x + Math.sin(p.rope.th) * p.rr + b.j, p.rope.y0 + Math.cos(p.rope.th) * p.rr); else c.translate(p.x + b.j, p.y - pv); c.rotate(this.tilt(p) + q.roll); c.translate((q.ox || 0) * cy, pv); };
    const arm = (h, z0, zh, col) => (c) => { at(c); const sx = nx - 0.2, sy2 = ny + 1.7 - b.sh, hx = h[0], [mx, my, ex, ey] = joint(sx, sy2, hx, h[1], 13.6, 1), S1 = P(sx, sy2, z0), M = P(mx, my, (z0 + zh) / 2 + Math.sign(z0) * 0.9), E = P(ex, ey, zh); c.fillStyle = col; bone(c, S1[0], S1[1], M[0], M[1], 1.5, 1.12); bone(c, M[0], M[1], E[0], E[1], 1.12, 0.78); c.fillStyle = light ? skin : col; const a = Math.atan2(E[1] - M[1], E[0] - M[0]); c.beginPath(); c.ellipse(E[0] + Math.cos(a) * 0.6, E[1] + Math.sin(a) * 0.6, 1.5, 1.05, a, 0, TAU); c.fill(); };
    const leg = (f, z, col) => (c) => { at(c); const [kx, ky, ex, ey] = joint(0, hy + 1, f[0], f[1] - 1.7, 14.7, -1), H = P(0, hy + 1, z * 0.8), K = P(kx, ky, z), E = P(ex, ey, z); c.fillStyle = col; bone(c, H[0], H[1], K[0], K[1], 2.1, 1.5); bone(c, K[0], K[1], E[0], E[1], 1.5, 0.95); // çizme
      c.fillStyle = ink; bone(c, lerp(K[0], E[0], 0.62), lerp(K[1], E[1], 0.62), E[0], E[1], 1.35, 1.3); const fa = f[2] || 0, T = P(ex + 2.7 * Math.cos(fa) - 0.5 * Math.sin(fa), ey + 2.7 * Math.sin(fa) + 0.45 * Math.cos(fa), z), H0 = P(ex - 0.9 * Math.cos(fa) - 0.5 * Math.sin(fa), ey - 0.9 * Math.sin(fa) + 0.45 * Math.cos(fa), z); bone(c, H0[0], H0[1], T[0], T[1], 1.42, 1.12); };
    const body = (c) => {
      at(c); const ch = b.ch, sho = wide(2.35 + ch * 0.35, 3.5 + ch * 0.18), bust = wide(2.7 + ch * 0.62, 3.1 + ch * 0.25), wst = wide(2.15, 2.7), N1 = nx * cy, bx = lerp(0, nx, 0.62) * cy + (0.35 + ch * 0.28) * cy, by = lerp(hy, ny, 0.6), Y0 = ny + 0.6 - b.sh * 0.8;
      const sw = (q.f1[0] + q.f2[0]) * 0.2, sp = Math.min(3.4, Math.abs(q.f1[0] - q.f2[0]) * 0.21), hem = wide(5.3 + sp, 6), hx = (sw + this.sk) * cy, hb = p.ground && p.low ? Math.min(hy + 7.5, -0.6) : hy + 7.5;
      if (lean > 0.55) { c.fillStyle = cloth; bone(c, 0.6 * cy, hy - 1.6, N1, ny + 1.4, 3.3, 2.7); }
      const g = light ? c.createLinearGradient(0, ny, 0, hb) : null; if (g) { g.addColorStop(0, cloth); g.addColorStop(1, ink); } c.fillStyle = g || ink;
      c.beginPath(); c.moveTo(N1 - sho * 0.55, Y0 - 0.7); c.quadraticCurveTo(N1 - sho, Y0, N1 - sho * 0.98, Y0 + 1.8); c.quadraticCurveTo(bx - bust, by, -wst + L * 3 * cy, hy - 3); c.bezierCurveTo(-wst - 1.6, hy + 1, hx - hem * 0.9, hy + 4, hx - hem, hb - 0.7); c.bezierCurveTo(hx - hem * 0.45, hb + 1.5, hx + hem * 0.4, hb + 1.3, hx + hem, hb - 0.2); c.bezierCurveTo(hx + hem * 0.8, hy + 4, wst + 1.7, hy + 1, wst + L * 3 * cy, hy - 3); c.quadraticCurveTo(bx + bust, by, N1 + sho * 0.98, Y0 + 1.8); c.quadraticCurveTo(N1 + sho, Y0, N1 + sho * 0.55, Y0 - 0.7); c.closePath(); c.fill();
      if (light) { // kumaş kıvrımları ve kuşak
        c.strokeStyle = light.c; c.lineWidth = 0.5; for (const [u, v2, a] of [[-0.45, -0.62, 0.1], [0.05, 0.02, 0.13], [0.5, 0.58, 0.1]]) { c.globalAlpha = a; c.beginPath(); c.moveTo(u * wst * 1.1 + 0.4, hy - 1.6); c.quadraticCurveTo(hx * 0.4 + u * hem * 0.8, hy + 4, hx + v2 * hem, hb - 0.4); c.stroke(); } c.globalAlpha = 0.5; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.moveTo(-wst + L * 3 * cy, hy - 2.8); c.lineTo(wst + L * 3 * cy, hy - 2.8); c.stroke(); c.globalAlpha = 1;
      }
    };
    const headY = ny - 0.9 - b.sh * 0.25, face = ((P0, cy, sy, P) => (c) => {
      at(c); c.translate(P0(nx + L * 1.6, 0)[0], headY); c.rotate((lean * 0.45 + q.head + b.hd + (p.ground && !p.low ? this.lk || 0 : 0)) * (Math.abs(cy) > 0.2 ? Math.sign(cy) : 0.3)); const f = cy, front = Math.max(0, sy);
      c.fillStyle = skin; c.fillRect(-1.15, -2.8, 2.3, 4.6); // boyun
      if (sy > -0.55) { const cw = 3.75 + b.cheek * 0.42; c.beginPath(); c.ellipse(f * 1.05, -5.35, cw, 4.35, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(f * 1.9, -2.9 + (this.exert > 0.4 && !this.was ? 0.35 : 0), 2.1 + b.cheek * 0.4, 1.7, 0, 0, TAU); c.fill(); // yanak ve çene
        const nz = f * 4.55; if (Math.abs(f) > 0.35) { c.beginPath(); c.moveTo(nz * 0.86, -6.7); c.quadraticCurveTo(nz * 1.02, -5.6, nz + f * 1.05, -4.95); c.lineTo(nz * 0.96, -4.2); c.lineTo(nz * 0.7, -4.2); c.fill(); c.beginPath(); c.arc(nz * 0.88, -3.45, 0.62 + b.cheek * 0.2, 0, TAU); c.fill(); }
        if (light) { c.fillStyle = ink; c.globalAlpha = 0.75; for (const z of [1.6, -1.6]) { const e = P(3.3, 0, z); if (3.3 * sy + z * cy > 0.5) { c.beginPath(); const fe = this.fear || 0, sq = this.was && this.low > 0.6; c.ellipse(e[0], -5.5, 0.62 + fe * 0.24, sq || this.blink || s.sleep || (p.kn > 0.9 && !p.hide) ? 0.12 : 0.56 + fe * 0.42, 0, 0, TAU); c.fill(); c.lineWidth = 0.34; c.strokeStyle = ink; c.beginPath(); c.moveTo(e[0] - 0.85, -6.7 - fe * 0.55 + (sq ? 0.45 : 0)); c.lineTo(e[0] + 0.85, -6.85 - fe * 0.2 + (sq ? 0.7 : 0)); c.stroke(); } } c.globalAlpha = 1; } }
      c.fillStyle = ink; c.beginPath(); c.ellipse(-f * 1.35, -6.3, 4.35 + front * 0.3, 4.85, 0, 0, TAU); if (sy < 0.2 || Math.abs(f) > 0.5) c.fill(); // saç
      c.beginPath(); c.moveTo(f * 4.2 - front * 3.6, -7.2); c.quadraticCurveTo(f * 3.4, -11.4, -f * 1.5, -11.2); c.quadraticCurveTo(-f * 6.4 - front * 2.4, -10.2, -f * 5.4 - front * 3.6, -4.4); c.quadraticCurveTo(-f * 3.4 - front * 3.2, -2, -f * 1.9 - front * 2.6, -3); c.quadraticCurveTo(-f * 0.6 - front * 3, -7.2, f * 1.6, -8.3); c.quadraticCurveTo(f * 3.2, -8.4, f * 4.2 + front * 3.6, -7); c.closePath(); c.fill();
      if (front > 0.6) { c.beginPath(); c.arc(0, -6.4, 4.7, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(1, -8.6, -4.6, -6); c.fill(); }
      if (light) { c.strokeStyle = light.c; c.lineWidth = 0.4; for (const u of [0.2, 0.9, 1.6]) { c.globalAlpha = 0.16; c.beginPath(); c.arc(-f * 1.2, -6.3, 4.2 - u, light.d[0] > 0 ? -1.3 : -2.6, light.d[0] > 0 ? -0.5 : -1.8); c.stroke(); } c.globalAlpha = 1; }
    })(P, Math.cos(this.yaw + (this.hy || 0)), Math.sin(this.yaw + (this.hy || 0)), (x, y, z = 0) => [x * Math.cos(this.yaw + (this.hy || 0)) - z * Math.sin(this.yaw + (this.hy || 0)), y]);
    const wrap = (c) => { at(c); const w = wide(3.1, 3.4), X = P(nx + 0.3, 0)[0]; c.rotate(0); c.fillStyle = red; c.beginPath(); c.ellipse(X, ny - 0.5 - b.sh * 0.5, w, 1.9, lean * cy, 0, TAU); c.fill(); c.globalAlpha = 0.34; c.fillStyle = '#000'; c.beginPath(); c.ellipse(X - 0.2, ny + 0.35 - b.sh * 0.5, w * 0.92, 1, lean * cy, 0, TAU); c.fill(); c.globalAlpha = 0.5; c.strokeStyle = '#000'; c.lineWidth = 0.35; c.beginPath(); c.ellipse(X, ny - 0.6 - b.sh * 0.5, w * 0.8, 0.9, lean * cy, 0.2, 2.8); c.stroke(); c.globalAlpha = 1; };
    const A = [[q.h1, 3, q.z1], [q.h2, -3, q.z2]].sort((u, v) => near(u[1]) + u[2] * 0.01 - near(v[1])), F = [[q.f1, q.fz], [q.f2, -q.fz]].sort((u, v) => near(u[1]) - near(v[1])), X = p.x, Y = p.y - 20, run = (k, ...fs) => this.lit(ctx, X, Y, light, k, (c) => fs.forEach((f) => { c.save(); f(c); c.restore(); }));
    // eli yüzündeyken o kol öndedir
    const up = q.h1[1] < -24 && q.h1[0] > 3 && p.state === 'free' && !p.swim, fr = [A[0]], nr = [A[1]]; if (up && A[0][0] === q.h1) { nr.unshift(fr.pop()); }
    run(0.45, ...fr.map((a) => arm(a[0], a[1], a[2], far)), leg(F[0][0], F[0][1], far)); run(0.9, leg(F[1][0], F[1][1], ink)); run(1, body);
    if (back) { run(0.8, ...nr.map((a) => arm(a[0], a[1], a[2], ink))); run(1, wrap, face); this.tail(ctx, red, ink, light?.c); } else { run(1, face); run(0.8, wrap); light?.carry?.(ctx); run(1, ...nr.map((a) => arm(a[0], a[1], a[2], ink))); }
  }
}
