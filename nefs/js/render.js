import { VIEW } from './ekran.js';
import { groundY, kaziklar } from './level.js';
import { Hayvan, hayvanCiz } from './hayvan.js';
import { evArka, evOrtu, yerSofrasi, fener, fenerSalla } from './ev.js';
import { yuvaCiz } from './yuva.js';
import { yukCiz } from './yuk.js';
import { yuzCiz, yuzBolge } from './yuz.js';
import { sahneArka, sahneOn, devAdim } from './sahne.js';
import { golgeBeden } from './golge.js';
import { seyirciler } from './insan.js';
import { COL_PAL, kumul, hurma, kervan, kumZemin, firtinaOn } from './col.js';
import { agaclar, dal } from './agac.js';
import { sinekCiz, pervane, ekmekCiz, kusCiz } from './bocek.js';
import { damlaCiz, damlaGogus, damlaBolge } from './damla.js';
import { ipAdim, ipCiz } from './ip.js';
import { makine, karincalar, deveCiz, uzakAslan, tasCiz, duvarCiz, moloz, gulleCiz, kuleBalik, mekanik, kapiYeri, carkCiz, nabizCiz } from './canliciz.js';
import { rng, person, lantern, goat, house, minaret, poplar, crane, pylon, excavator, cart, wreck, catfish, line, disc, hoard, crowd, arches, frame, head } from './art.js';
import { Girl } from './girl.js';
import { Post } from './post.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ease3 = (k) => k * k * (3 - 2 * k), BOXY = new Set(['block', 'beam', 'ledge', 'ledge2', 'quay', 'pier', 'plank', 'pole', 'roof', 'lintel', 'slate', 'silt', 'bridge']);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// Her bölüm için bugün ve geçmiş paleti: üst gök, alt gök (sis), mürekkep, ışık, su
const PAL = {
  now: [
    ['#26343a', '#a3b4b1', '#070b0d', '#dfe9e4', '#3c5357'],
    ['#121a30', '#66789c', '#04060d', '#f0dfb4', '#22304c'],
    ['#2c2429', '#b39a90', '#0b0709', '#ffe2c8', '#5a4a4c'],
    ['#2a2d2f', '#a09f95', '#070707', '#e2dfd0', '#434a47'],
    ['#a39a86', '#ece5d3', '#1d1915', '#fffaf0', '#8b8876'],
    ['#3f3a2e', '#c4b388', '#0c0a06', '#ffeebc', '#5c5540'],
    ['#1b2030', '#8890a8', '#06070c', '#d5dcf2', '#343c55'],
    ['#4d5558', '#ccd3d2', '#121516', '#f6faf8', '#7d8a8b'],
    ['#151013', '#75646a', '#040304', '#dcbeb8', '#352a2e'],
    ['#121a16', '#6f7d6c', '#040604', '#c4d2b4', '#27332c'],
  ],
  past: [
    ['#c98a5c', '#ffe2b4', '#2f1712', '#fff3d2', '#e0b482'],
    ['#b9704b', '#ffd29b', '#29120f', '#ffe9c0', '#d79c6c'],
    ['#84403a', '#f2ab7c', '#210d0d', '#ffd7a4', '#b9694f'],
    ['#45201f', '#cf7449', '#160808', '#ffb87a', '#7f3e30'],
    ['#06171c', '#3c7a7a', '#02090b', '#bfeee2', '#14474c'],
    ['#a8702c', '#ffd98a', '#261505', '#fff0be', '#c79a4c'],
    ['#6b4a72', '#f3b9a6', '#1c0f1c', '#ffe3cf', '#a87c8e'],
    ['#b98f6a', '#fff0d2', '#33221a', '#fffaea', '#d9bd98'],
    ['#2f1114', '#94504a', '#0f0304', '#e8a892', '#5c2626'],
    ['#4b5430', '#c9c68a', '#141608', '#f3efc0', '#7c8250'],
  ],
};
PAL.now.push(COL_PAL.now); PAL.past.push(COL_PAL.past);
const P = { now: PAL.now.map((r) => r.map(hex)), past: PAL.past.map((r) => r.map(hex)) };
const RED = { now: '#a3262b', past: '#c02a26' };

export class Renderer {
  constructor(canvas, sim) {
    this.cv = canvas; this.post = new Post(canvas);
    this.a = document.createElement('canvas'); this.b = document.createElement('canvas');
    this.girl = new Girl(); this.cam = { x: 0, y: 0, init: false }; this.parts = []; this.motes = [];
    this.cache = new Map(); this.q = 1; this.calm = 1; this.shake = 0; this.flash = 0; this.fade = 0; this.fadeT = 1;
    this.trans = { t: 9, to: false }; this.crack = 0; this.traces = []; this.zoom = 1; this.off = 0; this.dk = 0; this.sh2 = 0; this.lights = [];
    const r = rng(77); for (let i = 0; i < 70; i++) this.motes.push({ x: r(), y: r(), z: 0.3 + r() * 1.1, s: r() * TAU, r: 0.5 + r() * 1.2 });
    this.echoG = new Girl(); this.shadeG = new Girl(); this.nefsG = new Girl(); this.devG = new Girl(); this.izG = new Girl(); this.springs = new Map(); this.birds = []; this.setSim(sim); this.resize();
  }
  // Dönen yolda dünya geri sararken görüntü kesintisiz kalsın
  shift(dx) { this.cam.x += dx; this.off -= dx; for (const ch of [this.girl.scarf, this.girl.braid]) for (const q of ch.p) { q.x += dx; q.px += dx; } for (const q of this.parts) q.x += dx; }
  setSim(sim) { this.off = 0; this.dk = 0; this.sh2 = 0; this.springs.clear(); this.echoG.q = this.shadeG.q = this.nefsG.q = this.izG.q = null; this.izk = 0; this.hs = null; this.swarm = 0; this.ld2 = 0; this.flock(sim); this.s = sim; this.L = sim.L; this.buildTerrain(); }
  resize() {
    const w = VIEW.w, h = VIEW.h, d = Math.min(devicePixelRatio || 1, 2);
    const px = Math.min(1, Math.sqrt((1500 * 850) / (w * h * d * d))) * this.q;
    const W = Math.max(2, Math.round(w * d * px)), H = Math.max(2, Math.round(h * d * px));
    for (const c of [this.cv, this.a, this.b]) { c.width = W; c.height = H; }
    this.W = W; this.H = H;
    this.portrait = h > w;
    const vis = this.portrait ? 400 : 345; // görünür yükseklik ya da dikeyde görünür genişlik
    this.baseS = this.portrait ? W / vis : Math.min(H / vis, W / 480);
  }

  // ── Zemin: parçalara bölünmüş yol, üstünde ot ve taş
  buildTerrain() {
    const pts = this.L.pts, seg = (this.seg = []);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.abs(bx - ax) / 60));
      for (let k = 0; k < n; k++) seg.push([lerp(ax, bx, k / n), lerp(ay, by, k / n), lerp(ax, bx, (k + 1) / n), lerp(ay, by, (k + 1) / n)]);
    }
    const CW = (this.CW = 480); this.tch = new Map();
    for (const s of seg) { const k = Math.floor(((s[0] + s[2]) / 2) / CW); if (!this.tch.has(k)) this.tch.set(k, []); this.tch.get(k).push(s); }
    this.tpath = new Map();
  }
  // Havzanın içini (zemin çizgisinin üstünü) kırpma yolu olarak ver
  basin(w) {
    if (w.clip) return w.clip; const g = new Path2D(), pts = this.L.pts, top = Math.min(w.top, w.alt ?? w.top) - 40;
    g.moveTo(w.x0, top); g.lineTo(w.x0, groundY(pts, w.x0 + 0.01) + 1); for (const q of pts) if (q[0] >= w.x0 && q[0] <= w.x1) g.lineTo(q[0], q[1] + 2); g.lineTo(w.x1, top); g.closePath(); return (w.clip = g);
  }
  wetAt(x) { return this.L.waters.some((w) => !w.inv && x > w.x0 + 4 && x < w.x1 - 4); }
  chapterF(x) { const c = this.L.iklim; let i = 0; while (i < c.length - 1 && x > c[i + 1].x) i++; const nx = c[i + 1]; const k = nx ? ease3(clamp((x - (nx.x - Math.min(900, nx.x - c[i].x))) / Math.min(900, nx.x - c[i].x), 0, 1)) : 0; return { i, k }; }
  pal(t, x) { const { i, k } = this.chapterF(x), C = this.L.iklim, a = P[t][C[i].th], b = P[t][C[Math.min(C.length - 1, i + 1)].th]; return k ? a.map((c, j) => mix(c, b[j], k)) : a; }
  terrainPath(k, t) {
    const key = k + t; if (this.tpath.has(key)) return this.tpath.get(key);
    const g = new Path2D(), top = new Path2D(), S = this.tch.get(k) || [], dv = this.L.deve, col = dv && k * this.CW > dv.x0 - 300 && k * this.CW < dv.x1 + 60, dry = t === 'now' && k * this.CW > this.L.chapters.find((c) => c.th === 4).x - 100;
    for (const [ax, ay, bx, by] of S) {
      const r = rng(Math.round((((ax % 960) + 960) % 960) * 7 + ay * 3 + (by - ay)));
      if (bx > ax) { g.rect(ax - 0.4, Math.max(ay, by), bx - ax + 0.8, 1500); g.moveTo(ax - 0.4, ay); g.lineTo(bx + 0.4, by); g.lineTo(bx + 0.4, Math.max(ay, by) + 1); g.lineTo(ax - 0.4, Math.max(ay, by) + 1); g.closePath(); }
      if (ax === bx) { // taş duvar yüzü
        const d = by < ay ? -1 : 1, y0 = Math.min(ay, by), y1 = Math.max(ay, by);
        for (let y = y0 + 2; y < y1; y += 9 + r() * 12) { const w = 1 + r() * 2.8, h = 6 + r() * 9; g.rect(d < 0 ? ax - w : ax, y, w, Math.min(h, y1 - y)); }
        continue;
      }
      const wet = this.wetAt((ax + bx) / 2), len = bx - ax, sl = (by - ay) / len;
      top.moveTo(ax, ay); top.lineTo(bx, by);
      const n = col ? 0 : Math.floor((len / 60) * (t === 'past' ? 15 : dry ? 4 : wet ? 8 : 13));
      for (let i = 0; i < n; i++) {
        const x = ax + r() * len, y = ay + (x - ax) * sl, hh = (r() ** 2.2) * (t === 'past' ? 13 : wet ? 16 : 11) + 2.5, b = (r() - 0.5) * 7;
        g.moveTo(x - 0.8, y + 1); g.quadraticCurveTo(x + b * 0.2, y - hh * 0.6, x + b, y - hh); g.quadraticCurveTo(x + b * 0.4 + 0.6, y - hh * 0.5, x + 0.9, y + 1); g.closePath();
        if (t === 'past' && r() > 0.86) { g.moveTo(x + b + 1.5, y - hh); g.arc(x + b, y - hh, 1.4, 0, TAU); }
      }
      if (!col) for (let i = 0; i < 2; i++) if (r() > 0.45) { const x = ax + r() * len, y = ay + (x - ax) * sl, q = 1.5 + r() * 4.5; g.moveTo(x + q, y); g.ellipse(x, y + 0.5, q * 1.4, q * 0.8, 0, 0, TAU); }
    }
    const o = { g, top }; this.tpath.set(key, o); return o;
  }

  // ── Paralaks katmanları düşük çözünürlükte bir kez çizilir; büyütülünce doğal bulanıklık olur
  // Boş karelerde bir parça hazırlar: yürürken önündeki, nefes tutunca görünecek olan. Böylece ilk nefeste takılmaz
  isit(ms = 5) {
    const v = this.view(), s = this.s, hor = this.vx + v.w / 2, { i, k: ck } = this.chapterF(hor), C = this.L.iklim, a = C[i].th, b = C[Math.min(C.length - 1, i + 1)].th, chs = ck < 0.02 ? [a] : ck > 0.98 ? [b] : [a, b], simdi = s.past || s.pro ? 'past' : 'now', t0 = performance.now(), yon = s.p.face > 0 ? 1 : -1;
    for (const t of [simdi, simdi === 'now' ? 'past' : 'now']) for (const L of [...LAYERS, FRONT]) { const px = (this.vx + this.off) * L.p, k0 = Math.floor(px / L.w), k1 = Math.floor((px + v.w) / L.w); for (let k = k0 - (yon < 0 ? 1 : 0); k <= k1 + (yon > 0 ? 1 : 0); k++) for (const ch of chs) if (!this.cache.has(`${L.n}|${k}|${t}|${ch}`)) { this.layer(L, k, t, ch); if (performance.now() - t0 > ms) return; } }
  }
  layer(L, k, t, ch) {
    const key = `${L.n}|${k}|${t}|${ch}`; let c = this.cache.get(key); if (c) { this.cache.delete(key); this.cache.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = Math.ceil(L.w * L.res); c.height = Math.ceil(560 * L.res);
    const x = c.getContext('2d'); x.scale(L.res, L.res); x.translate(0, 460);
    const pal = P[t][ch], fog = pal[1], ink = pal[2], r = rng(k * 101 + L.n * 7 + ch * 31 + (t === 'past' ? 3 : 0));
    const g = x.createLinearGradient(0, -260, 0, 60); g.addColorStop(0, css(mix(fog, ink, L.d))); g.addColorStop(0.8, css(mix(fog, ink, L.d * 0.55))); g.addColorStop(1, css(mix(fog, ink, L.d * 0.35)));
    x.fillStyle = x.strokeStyle = g; L.draw(x, r, k, t, ch, pal);
    this.cache.set(key, c); if (this.cache.size > 110) this.cache.delete(this.cache.keys().next().value);
    return c;
  }

  shaft(col) {
    this.sh ||= new Map(); if (this.sh.has(col)) return this.sh.get(col); if (this.sh.size > 40) this.sh.clear();
    const o = document.createElement('canvas'); o.width = 48; o.height = 128; const x = o.getContext('2d'); let g = x.createLinearGradient(0, 0, 48, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 128);
    x.globalCompositeOperation = 'destination-in'; g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 128); this.sh.set(col, o); return o;
  }
  view() { const s = this.baseS * this.zoom * (this.calm ? this.hzoom || 1 : 1); return { s, w: this.W / s, h: this.H / s }; }
  updateCam(dt, snap) {
    const rd = this.s.dead && this.girl.rd, p = rd ? { ...this.s.p, x: rd[2].x, y: Math.max(rd[2].y, this.s.p.y - 160), vx: 0 } : this.s.p, v = this.view();
    let tx = p.x + p.face * 26 + clamp(p.vx, -140, 140) * 0.28, ty = p.y - v.h * (this.portrait ? 0.02 : 0.2);
    const w = this.L.waters.find((q) => p.x > q.x0 - 60 && p.x < q.x1 + 60 && !q.inv && !q.deep);
    if (w && !this.portrait) ty = Math.min(ty + 0, w.top + 8 + Math.max(0, p.y - w.top - 110) * 0.55);
    if (this.s.fish.on) tx -= 38; const vw = this.L.views.find((q) => p.x > q.x0 && p.x < q.x1); if (vw) ty += vw.dy; const yq = this.s.yv; if (yq && ((yq.st === 'ip' && yq.t > 0.5) || (yq.st === 'yikik' && yq.t < 1.2)) && Math.abs(p.x - this.L.yuva.x) < 520) tx = (this.L.yuva.x + p.x) / 2 + 26; const pr = this.s.pro; if (pr) { const E = this.L.pro; tx = clamp(p.x + p.face * 40, E.x0 + v.w / 2 - 40, E.x1 - v.w / 2 + 40); if (v.w > E.x1 - E.x0 + 80) tx = (E.x0 + E.x1) / 2; ty = E.y - (this.portrait ? 50 : 52) - (pr.st === 'son' ? ease3(clamp(pr.t / 9, 0, 1)) * 110 : 0); if (pr.st === 'son') tx = E.masa + 20; } if (pr?.n === 2 && pr.st === 'uyku') { const a = ease3(clamp((pr.t - 1.3) / 3.1, 0, 1)); tx = lerp(this.L.pro.masa, tx, a); ty = lerp(this.L.pro.y - 112, ty, a); } const ff = this.s.finale || 0; if (ff > 3) ty -= 150 * ease3(clamp((ff - 3) / 6, 0, 1)); const zt = pr ? (pr.n === 2 && pr.st === 'uyku' ? lerp(3.4, 1.75, ease3(clamp((pr.t - 0.5) / 3.8, 0, 1))) : pr.st === 'uyku' ? 1.75 : pr.st === 'son' ? 0.66 : 1.5) : vw ? vw.z : 1; this.zoom = !this.cam.init || snap ? zt : lerp(this.zoom, zt, 1 - Math.exp(-dt * 1.3));
    const c = this.cam;
    if (snap || !c.init || Math.abs(c.x - tx) > 900) { c.x = tx; c.y = ty; c.init = true; }
    c.x = lerp(c.x, tx, 1 - Math.exp(-dt * 2.6)); c.y = lerp(c.y, ty, 1 - Math.exp(-dt * (Math.abs(ty - c.y) > 90 ? 4.6 : 2.4)));
    { const g = groundY(this.L.pts, c.x); this.gyS = snap || this.gyS === undefined || Math.abs(this.gyX - c.x) > 300 ? g : lerp(this.gyS, g, 1 - Math.exp(-dt * 1.8)); this.gyX = c.x; const ic = this.L.solids.some((o) => o.look === 'plant' && p.x > o.x - 60 && p.x < o.x + o.w + 60) ? 1 : 0; this.icK = lerp(this.icK ?? ic, ic, 1 - Math.exp(-dt * 2.5)); }
    { const f = this.s.deve?.fir || 0; if (f > 0.02) { const T = this.T, es = 0.6 + 0.4 * Math.sin(T * 2.3) * Math.sin(T * 0.9 + 1); c.x += (-46 * f * es * dt) * 2.6; this.shake = Math.max(this.shake, 1.5 * f * es); } }
    this.shake *= Math.exp(-dt * 5);
    const k = this.shake * this.calm;
    this.vx = c.x - v.w / 2 + Math.sin(this.T * 61) * k; this.vy = c.y - v.h / 2 + Math.cos(this.T * 53) * k;
  }

  burst(kind, x, y, n = 10, o = {}) {
    for (let i = 0; i < n && this.parts.length < 260; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * (o.spread ?? 1.8), v = (o.v ?? 90) * (0.3 + Math.random());
      this.parts.push({ kind, x: x + (Math.random() - 0.5) * (o.w ?? 10), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (o.r ?? 1.6) * (0.5 + Math.random()), rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 3, life: 0, max: (o.life ?? 0.8) * (0.6 + Math.random() * 0.7) });
    }
  }

  update(dt, T) {
    this.T = T; const s = this.s, p = s.p;
    const chN = Math.max(0, this.L.chapters.filter((q) => q.x <= p.x).length - 1), ev = !!s.pro, acik = !ev && !this.L.solids.some((o) => o.look === 'plant' && p.x > o.x - 60 && p.x < o.x + o.w + 60);
    this.girl.ruz = ev ? 0 : this.ruzgar(p.x); this.girl.yagis = acik && !s.past && (chN === 2 || chN === 3 || chN === 8); this.girl.soguk = !ev && !s.past && !p.swim && (this.girl.yagis || chN === 1 || (this.girl.wet || 0) > 0.4); this.es = (this.es || 0) + (ev ? 0 : this.ruzgar(p.x)) * dt;
    this.girl.update(s, dt, T); const G0 = this.girl;
    if (!s.dead && !p.swim && G0.q) { // ıslak elbiseden damlar, bastığı yerde iz kalır
      if (G0.wet > 0.06 && Math.random() < dt * 11 * G0.wet) { const h = G0.toWorld(p, (Math.random() - 0.5) * 9, G0.q.hip + 7); this.burst('drop', h[0], h[1], 1, { v: 7, r: 1, w: 2, life: 0.6 }); }
      const a = Math.floor(G0.ph * 2); if (a !== this.adim0) { this.adim0 = a; if (G0.wet > 0.1 && p.ground && !p.ride && !s.waterAt(p.x, p.y)) { (this.izs ||= []).push({ x: p.x + p.face * 5, y: groundY(this.L.pts, p.x + p.face * 5), t: 0, k: G0.wet, sl: p.sl || 0 }); if (this.izs.length > 26) this.izs.shift(); } }
    } if (this.izs) for (const q of this.izs) q.t += dt;
    if (G0.puff) { const e = G0.puff, f = Math.sign(G0.face || 1), h = G0.q ? G0.toWorld(p, 6.5, G0.q.hip - 13.5) : [p.x, p.y - 28]; G0.puff = 0; if (!p.swim && !s.dead) for (let i = 0; i < 3 + e * 8; i++) this.parts.push({ kind: 'breath', x: h[0] + f * i * 0.7, y: h[1] + (Math.random() - 0.5), vx: f * (16 + e * 44) * (0.6 + Math.random() * 0.6) + p.vx * 0.7, vy: 3 + Math.random() * 7 * e, r: 0.5 + e * 0.6 * Math.random(), rot: Math.random() * TAU, spin: Math.random() - 0.5, life: -i * 0.02, max: 0.9 + e * 0.8 }); this.onBreath?.(false, e); }
    if (G0.inh) { this.onBreath?.(true, G0.inh); G0.inh = 0; }
    const hz = s.dead ? 1.13 : s.past ? 1.035 + 0.05 * ease3((G0.low || 0)) : 1; this.hzoom = lerp(this.hzoom || 1, hz, 1 - Math.exp(-dt * (s.past ? 1.4 : 4)));
    const fake = (G, e, a) => { if (!e) { G.q = null; G.scarf.init = G.braid.init = false; return; } G.update({ p: { x: e.x, y: e.y, vx: e.vx, vy: e.vy, face: e.f, ground: e.g, state: ['mantle', 'hang', 'climb'].includes(e.s) ? 'free' : e.s, swim: false, push: false, low: e.low, kn: e.kn }, past: false, dead: 0, cause: '', load: e.n }, dt, T + a); };
    fake(this.echoG, s.echo && s.echoAt(), 3); fake(this.shadeG, s.shade, 7);
    fake(this.nefsG, s.nefs && { ...s.nefs, s: 'free' }, 11); if (s.nefs && !s.dead && Math.random() < dt * 16 * s.nefs.big) this.burst('smoke', s.nefs.x, s.nefs.y - 14 * s.nefs.big, 1, { v: 12, r: 3 * s.nefs.big, life: 1.2, w: 12 * s.nefs.big });
    devAdim(this, dt, T, (x) => groundY(this.L.pts, x));
    { // uzakta duran gölge: yaklaşınca dağılır, geri dönülse de bir daha görünmez
      const q = !s.pro && !s.belly && this.L.izler.find((o) => Math.abs(o.x - p.x) < 620); if (q !== this.iz) { this.iz = q; this.izk = 0; this.izG.q = null; }
      if (q) { q.gone ||= Math.abs(q.x - p.x) < q.near; const o = this.izk; this.izk = lerp(this.izk, q.gone || s.past ? 0 : 1, 1 - Math.exp(-dt * (q.gone ? 5 : 1.4))); if (q.gone && o > 0.3 && Math.random() < dt * 60) this.burst('smoke', q.x, q.y - 16, 2, { v: 26, r: 3, life: 1.2, w: 12 }); fake(this.izG, { x: q.x, y: q.y, vx: 0, vy: 0, f: Math.sign(p.x - q.x) || 1, g: true, s: 'free', low: p.low, kn: p.kn }, 5); }
    }
    if (s.shade && Math.random() < dt * 26) this.burst('smoke', s.shade.x, s.shade.y - 16, 1, { v: 12, r: 3.4, life: 1.1, w: 12 });
    this.hayvanlar(dt, T); this.deathScene(dt, T); this.life(dt, T); this.updateCam(dt);
    const sk = this.L.sky, ph = s.skyPhase().i; this.skyOn = p.x > sk.x0 - 20 && p.x < sk.x1 + 60;
    this.dk = lerp(this.dk, this.skyOn ? (ph === 3 ? 0.84 : ph < 0 ? (s.gok.st === 'gece' ? 0.9 : 0.74) : lerp([0.6, 0.46, 0.06][ph], 0.74, clamp((s.skyPhase().k - 0.62) / 0.38, 0, 1) ** 1.4)) : damlaBolge(s) ? 0.8 - 0.66 * s.dam.ac : yuzBolge(s) ? (s.past && s.yz.st === 'yitik' ? 0.5 : 0.84 - 0.12 * s.yz.k) : 0, 1 - Math.exp(-dt * 2.2));
    if (s.loopOpen) this.sh2 = Math.min(1, this.sh2 + dt * 0.7);
    this.trans.t += dt; this.flash = Math.max(0, this.flash - dt * 1.5);
    this.fade += (this.fadeT - this.fade) * (1 - Math.exp(-dt * (this.fadeT > this.fade ? 2.6 : 5)));
    for (const q of this.parts) {
      q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 'bubble') { q.vy = lerp(q.vy, -34, dt * 3); q.vx = Math.sin(T * 5 + q.r * 9) * 9; } else if (q.kind === 'breath') { q.vx += ((s.pro ? 0 : this.ruzgar(q.x) * 34) - q.vx * 0.4) * dt; q.vx *= 1 - dt * 2.2; q.vy = lerp(q.vy, -7, dt * 1.6); } else if (q.kind === 'drop' && s.waterAt(q.x, q.y)) { this.poke(q.x, 5 + q.r * 4, 0); q.life = q.max; } else if (q.kind === 'drop' && q.vy > 0 && q.y > groundY(this.L.pts, q.x)) { q.life = q.max; } else if (q.kind === 'smoke') { q.vy = lerp(q.vy, -16, dt * 2); q.vx *= 0.97; } else if (q.kind === 'chip') { q.vy += 620 * dt; const g = groundY(this.L.pts, q.x); if (q.y > g) { q.y = g; q.vy *= -0.3; q.vx *= 0.6; } } else if (q.kind === 'dust') { q.vx = q.vx * 0.94 + (s.pro ? 0 : this.ruzgar(q.x)) * 70 * dt; q.vy = q.vy * 0.94 - 3 * dt; } else q.vy += 420 * dt;
    }
    this.parts = this.parts.filter((q) => q.life < q.max);
    if (s.past && !s.dead && s.p.swim && Math.random() < dt * 7) { const h = this.girl.toWorld(p, 6, -28); this.burst('bubble', h[0], h[1], 1, { v: 14, r: 1.5, life: 1.8, w: 2 }); }
    if (s.fish.on && Math.random() < dt * 60) this.burst('drop', s.fish.x + 30, this.L.chase.y, 3, { v: 210, r: 2.4, w: 70 });
  }
  // ── Canlı ayrıntılar: yay gibi salınan su yüzeyi ve ürkünce kaçan kuşlar
  flock(sim) {
    const r = rng(41), L = sim.L; this.birds = [];
    for (let x = 300; x < L.end; x += 620 + r() * 700) { if (L.waters.some((w) => x > w.x0 - 60 && x < w.x1 + 60) || L.spikes.some((q) => x > q.x0 - 60 && x < q.x1 + 60)) continue; const n = 2 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const bx = x + r() * 70; this.birds.push({ x: bx, hx: bx, y: groundY(L.pts, bx), fly: 0, vx: 0, vy: 0, s: r() * 9, d: r() > 0.5 ? 1 : -1 }); } }
  }
  spring(w) { let q = this.springs.get(w); if (!q) { const n = Math.max(4, Math.ceil((w.x1 - w.x0) / 9)); q = { n, h: new Float32Array(n + 2), v: new Float32Array(n + 2) }; this.springs.set(w, q); } return q; }
  poke(x, power, wide = 2) { for (const w of this.L.waters) if (x > w.x0 && x < w.x1 && w.cur < w.floor - 2) { const q = this.spring(w), i = Math.round((x - w.x0) / 9); for (let k = -wide; k <= wide; k++) if (i + k > 0 && i + k <= q.n) q.v[i + k] += power * (1 - Math.abs(k) / (wide + 1)); } }
  waveAt(w, x) { const q = this.springs.get(w); if (!q) return 0; const u = (x - w.x0) / 9, i = Math.max(0, Math.min(q.n, u | 0)); return lerp(q.h[i], q.h[i + 1], u - i); }
  // Tek rüzgâr: esinti dünyayı soldan sağa tarar; ot, atkı, ip, toz ve sis aynı anda eğilir
  ruzgar(x) { const T = this.T, a = Math.sin(T * 0.23 - x * 0.0011), b = Math.sin(T * 0.61 - x * 0.0034 + 1.7), d = Math.sin(T * 1.9 - x * 0.011); return (0.16 + 0.84 * Math.max(0, a * 0.7 + b * 0.5) ** 1.5) * (1 + 0.22 * d) * (this.s.past ? 0.45 : 1) + (this.s.deve?.fir || 0) * -(2.6 + 0.9 * Math.sin(T * 2.3) * Math.sin(T * 0.9 + 1)); }
  // Basılan tahta esner, çöken taş yaylanır; kızın ayağı da onunla iner
  esneme(dt) {
    const s = this.s, p = s.p; let c = 0; for (const q of s.slabs) { if (Math.abs(q.x - p.x) > 500 || q.gone) continue; const on = p.ground && Math.abs(p.y - q.y) < 3 && p.x > q.x - 5 && p.x < q.x + q.w + 5; q.sg ??= 0; q.sv ??= 0; if (on) q.sx = p.x; const u = on ? 1 - Math.abs((p.x - q.x) / q.w - 0.5) * 1.5 : 0; q.sv += (((on ? (1.6 + 3.4 * (q.age / q.hold || 0)) * Math.max(0.2, u) : 0) - q.sg) * 330 - q.sv * 12) * dt; if (on && !q.on0) q.sv += 26; q.on0 = on; q.sg += q.sv * dt; if (on) c = q.sg; }
    for (const o of this.L.solids) if (o.sira !== undefined && o.bk && p.ground && Math.abs(p.y - o.y) < 3 && Math.abs(p.x - o.x - 15.5) < 16) c = Math.max(c, o.bk);
    this.cokme = lerp(this.cokme || 0, c, 1 - Math.exp(-dt * 26));
    // çekiç inince yer sıçrar, yakındaki taşlar da
    for (const h of this.L.hammers) { if (Math.abs(h.x - p.x) > 700) continue; const k = s.hammerY(h).k; if (k > 0.98 && !(h.k0 > 0.98) && s.past) { this.zip = { x: h.x + h.w / 2, y: h.y1, t: 0 }; const u = 1 - Math.abs(h.x - p.x) / 700; this.shake = Math.max(this.shake, 5 * u * u); this.burst('dust', h.x + h.w / 2, h.y1, 9, { v: 90, w: h.w, r: 2.6, spread: 3 }); this.burst('chip', h.x + h.w / 2, h.y1, 3, { v: 80, w: h.w, r: 1.1, life: 0.7 }); } h.k0 = k; } if (this.zip) { this.zip.t += dt; if (this.zip.t > 0.6) this.zip = null; }
  }
  sicra(x, y) { const z = this.zip; if (!z || Math.abs(x - z.x) > 260 || Math.abs(y - z.y) > 90) return 0; const t = z.t - Math.abs(x - z.x) / 1500, v = 70 * (1 - Math.abs(x - z.x) / 260), h = v * t - 490 * t * t; return t > 0 && h > 0 ? h : 0; }
  life(dt, T) {
    mekanik(this, dt); ipAdim(this, dt); this.esneme(dt);
    const s = this.s, p = s.p, w = s.waterAt(p.x, p.y);
    if (w && Math.abs(p.y - 34 - w.cur) < 60 && p.y > w.cur) this.poke(p.x + p.face * 5, Math.abs(p.vx) * dt * 5 * (Math.random() + 0.4), 1);
    for (const c of s.crates) if (c.vy && Math.abs(c.x - p.x) < 500 && Math.abs(c.vy) > 8) this.poke(c.x + c.w / 2, clamp(c.vy, -60, 60) * dt * 3, 2);
    if (s.fish.on) this.poke(s.fish.x + 40, 900 * dt, 5);
    for (const [w2, q] of this.springs) { if (w2.x1 < p.x - 900 || w2.x0 > p.x + 900) { this.springs.delete(w2); continue; } for (let it = 0; it < 2; it++) { for (let i = 1; i <= q.n; i++) { q.v[i] += ((q.h[i - 1] + q.h[i + 1] - 2 * q.h[i]) * 210 - q.h[i] * 26) * dt * 0.5; q.v[i] *= 0.988; } for (let i = 1; i <= q.n; i++) q.h[i] = clamp(q.h[i] + q.v[i] * dt * 0.5, -13, 13); } }
    for (const b of this.birds) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (!b.fly && d < 105 + b.s * 5 && (Math.abs(p.vx) > 60 || !p.ground)) { b.fly = 0.01; b.vx = Math.sign(b.x - p.x || 1) * (70 + b.s * 8); b.vy = -120 - b.s * 9; this.onBird?.(b); }
      if (b.fly) { b.fly += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (Math.sin(T * 5 + b.s) * 40 - 14) * dt; if (b.fly > 9 && d > 900) { b.fly = 0; b.x = b.hx; b.y = groundY(this.L.pts, b.hx); } }
    }
  }
  drawLife(c, x0, x1, ink, sun, T, dry) {
    const p = this.s.p; c.strokeStyle = c.fillStyle = ink; c.lineCap = 'round';
    const inPlant = this.L.solids.some((o) => o.look === 'plant' && p.x > o.x - 40 && p.x < o.x + o.w + 40);
    const bare = this.L.fakes.concat(this.L.dooms);
    // kızın yanından geçtikçe eğilen uzun otlar
    c.lineWidth = 1.1; c.beginPath();
    for (let k = Math.floor(x0 / 13); k < x1 / 13; k++) {
      const m = ((k % 960) + 960) % 960, r = rng(m + 91), q = r(); if (q < (dry ? 0.9 : 0.66) || inPlant) continue; const x = k * 13 + r() * 9; if (this.L.deve && x > this.L.deve.x0 - 120 && x < this.L.deve.x1 + 60) continue; if (bare.some((f) => x > f.x0 - 4 && x < f.x1 + 4)) continue; const y = groundY(this.L.pts, x); if (Math.abs(groundY(this.L.pts, x + 3) - y) > 8 || this.L.spikes.some((g) => x > g.x0 - 16 && x < g.x1 + 16)) continue;
      const st = (r() - 0.5) * 15, h = 7 + r() ** 1.6 * 17, d = x - p.x, near = Math.abs(d) < 30 && Math.abs(p.y - y) < 40 ? (1 - Math.abs(d) / 30) : 0, b = st + this.ruzgar(x) * (9 + h * 0.35) + Math.sin(T * 3.1 + x * 0.05) * 1.1 + near * (Math.sign(d || 1) * 9 + p.vx * 0.05); c.moveTo(x, y + 1); c.quadraticCurveTo(x + b * 0.25, y - h * 0.6, x + b, y - h * (1 - near * 0.35));
    }
    c.stroke();
    for (const b of this.birds) if (b.x > x0 && b.x < x1) kusCiz(c, b, b.fly ? b.y : groundY(this.L.pts, b.x), T);
  }
  mist(c, v, X, T, col, a, seed) {
    this.pf ||= (() => { const o = document.createElement('canvas'); o.width = 256; o.height = 96; const x = o.getContext('2d'), r = rng(5); for (let i = 0; i < 46; i++) { const px = 40 + r() * 176, py = 34 + r() * 30, q = 14 + r() * 24, g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2); } return o; })();
    const key = col.map((n) => n >> 3).join(); this.pc ||= new Map(); let o = this.pc.get(key); if (!o) { if (this.pc.size > 24) this.pc.clear(); o = document.createElement('canvas'); o.width = 256; o.height = 96; const x = o.getContext('2d'); x.drawImage(this.pf, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = css(col); x.fillRect(0, 0, 256, 96); this.pc.set(key, o); }
    for (let i = 0; i < 4; i++) { const w = 330 + i * 90, sp = v.w + w, x = ((((i * 211 + seed * 97 + T * (3 + i * 1.2) + (this.es || 0) * (16 + i * 6) - X * (0.55 + i * 0.12)) % sp) + sp) % sp) - w; c.globalAlpha = a * (0.65 + 0.35 * Math.sin(T * 0.2 + i * 2 + seed)); c.drawImage(o, x, v.h * (0.44 + ((i * 0.37 + seed * 0.21) % 0.42)), w, 110 + i * 14); }
    c.globalAlpha = 1;
  }
  // Derinlik: her yüzey kaçış noktasına doğru uzanır, böylece kamera kaydıkça yan ve üst yüzler açılıp kapanır
  depth(c, x0, x1, t, pal, v) {
    const s = this.s, past = t === 'past', [, fog, ink, sun] = pal, vx = this.vx + v.w / 2, vy = this.vy + v.h * 0.4, K = 0.075, X = (x) => x + (vx - x) * K, Y = (y) => y + (vy - y) * K;
    const top = css(mix(mix(fog, ink, 0.66), sun, 0.06)), side = css(mix(fog, ink, 0.8)), low = css(mix(fog, ink, 0.9)), quad = (ax, ay, bx, by) => { c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(X(bx), Y(by)); c.lineTo(X(ax), Y(ay)); c.closePath(); };
    const T = [], S = []; for (let k = Math.floor((x0 - 60) / this.CW); k <= Math.floor((x1 + 60) / this.CW); k++) for (const g of this.tch.get(k) || []) { const m = (g[0] + g[2]) / 2, f = this.L.fakes.find((q) => this.ortu(q, t) && m >= q.x0 - 0.5 && m <= q.x1 + 0.5); if (!f) (g[0] === g[2] ? S : T).push(g); } // yalancı uçurum ve yalancı zemin derinlikte de yalan söyler
    for (const f of this.L.fakes) if (this.ortu(f, t) && f.x1 > x0 && f.x0 < x1) { if (f.kind === 'floor') T.push([f.x0, f.y, f.x1, f.y]); else S.push([f.x0, f.y, f.x0, f.y + 120], [f.x1, f.y, f.x1, f.y + 120]); }
    c.fillStyle = side; c.beginPath(); for (const g of S) { const a = Math.min(g[1], g[3]), b = Math.max(g[1], g[3]); quad(g[0], a, g[0], b); } c.fill();
    c.fillStyle = top; c.beginPath(); for (const g of T) quad(g[0] - 0.3, g[1], g[2] + 0.3, g[3]); c.fill();
    c.strokeStyle = css(ink, 0.35); c.lineWidth = 0.6; c.beginPath(); for (const g of T) { const m = ((g[0] % 960) + 960) % 960; if ((m * 7 | 0) % 3) { const x = lerp(g[0], g[2], 0.3 + (m % 5) * 0.1), y = lerp(g[1], g[3], 0.3 + (m % 5) * 0.1); c.moveTo(x, y); c.lineTo(X(x), Y(y)); } } c.stroke();
    c.strokeStyle = top; c.lineWidth = 0.9; c.beginPath(); if (!(t === 'now' && x0 > this.L.chapters.at(-1).x)) for (const g of T) for (let i = 0; i < 5; i++) { const m = (((g[0] * 1.7 + i * 131) % 97) + 97) % 97, x = lerp(g[0], g[2], m / 97), y = lerp(g[1], g[3], m / 97), hh = 3 + (m % 7); c.moveTo(X(x), Y(y) + 0.6); c.quadraticCurveTo(X(x), Y(y) - hh * 0.6, X(x) + (m % 5) - 2, Y(y) - hh); } c.stroke();
    const box = (o) => { const { x, y, w, h } = o; if (h < 1 || x > x1 || x + w < x0) return; c.fillStyle = side; c.beginPath(); if (vx < x) quad(x, y, x, y + h); else if (vx > x + w) quad(x + w, y, x + w, y + h); c.fill(); if (vy > y + h) { c.fillStyle = low; c.beginPath(); quad(x, y + h, x + w, y + h); c.fill(); } if (vy < y) { c.fillStyle = top; c.beginPath(); quad(x, y, x + w, y); c.fill(); } };
    for (const o of this.L.solids) if (BOXY.has(o.look) && (!o.t || (o.t === 'past') === past)) box(o);
    for (const o of s.gates) if (!o.t || (o.t === 'past') === past) box(o); for (const o of s.crates) if (Math.abs(o.ac || 0) < 0.045) box(o); for (const o of s.slabs) if (!o.gone) box(o); for (const q of s.scales) { box(q.A); box(q.B); } for (const q of s.lifts) box(q);
  }
  // İp, kök ve merdiven
  ropes(c, x0, x1, t, inkS, pal, T) {
    const s = this.s, p = s.p, hi = css(pal[3], 0.22);
    for (const r of s.ropes) {
      const on = !r.t || (r.t === 'past') === (t === 'past'); if (r.x < x0 - 240 || r.x > x1 + 240) continue; if (!on) continue;
      const mine = p.rope === r && p.state === 'climb'; c.strokeStyle = c.fillStyle = inkS; c.lineCap = 'round';
      if (r.rail) { c.save(); c.translate(r.x, r.y0 - 5); c.rotate(r.x * 0.12); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) line(c, 1.3, 0, 0, Math.cos(i * TAU / 4) * 8, Math.sin(i * TAU / 4) * 8); c.restore(); }
      if (r.agac !== undefined) continue;
      if (r.kind === 'ladder') { const a = r.x - 6.5, b = r.x + 6.5, y1 = r.y0 + r.len + 14; for (const x of [a, b]) { line(c, 2.4, x, r.y0 - 4, x, y1); c.strokeStyle = hi; line(c, 0.5, x - 0.9, r.y0 - 3, x - 0.9, y1); c.strokeStyle = inkS; } for (let y = Math.ceil(r.y0 / 11) * 11; y < y1; y += 11) { const k = Math.sin(y * 3.7) * 0.9; line(c, 2, a - 1.6, y + k, b + 1.6, y - k); c.strokeStyle = hi; line(c, 0.5, a, y + k - 0.9, b, y - k - 0.9); c.strokeStyle = inkS; } for (const x of [a, b]) { c.beginPath(); c.moveTo(x - 1.4, y1 - 1); c.lineTo(x, y1 + 5); c.lineTo(x + 1.4, y1 - 1); c.fill(); } continue; }
      if (r.kind === 'root') { const q = rng(r.x | 0); for (let i = 0; i < 5; i++) { const o = (i - 2) * 2.6, end = r.y0 + r.len * (i === 2 ? 1 : 0.35 + q() * 0.55), f = q() * 6; c.lineWidth = i === 2 ? 3.4 : 1.2 + q(); c.beginPath(); c.moveTo(r.x + 14 + o, r.y0 - 3); c.quadraticCurveTo(r.x + 3 + o, r.y0 - 6, r.x + o * 0.6, r.y0 + 12); for (let y = r.y0 + 12; y < end; y += 9) c.lineTo(r.x + o * 0.8 + Math.sin(y * 0.09 + f) * 2 + (y - r.y0) / r.len * Math.sin(T * 1.1 + i) * 1.4, y); c.stroke(); } c.strokeStyle = hi; c.lineWidth = 0.6; c.beginPath(); for (let y = r.y0 + 12; y < r.y0 + r.len; y += 9) c.lineTo(r.x - 1.6 + Math.sin(y * 0.09) * 2, y); c.stroke(); for (let y = r.y0 + 22; y < r.y0 + r.len; y += 27) { const d = (y / 27 | 0) % 2 ? 1 : -1; c.save(); c.translate(r.x + d * 4, y); c.rotate(d * 0.7 + Math.sin(T * 1.6 + y) * 0.12); c.beginPath(); c.ellipse(0, 0, 3.6, 1.5, 0, 0, TAU); c.fill(); c.restore(); } continue; }
      if (r.B) { ipCiz(this, c, r, inkS, hi); continue; }
      // ip: tutulan yere kadar gergin, aşağısı geriden gelir
      const g = Math.sin(r.th), k = Math.cos(r.th), h = mine ? Math.min(r.len, p.rr + p.rlen - 4) : r.len * 0.5, hx = r.x + g * h, hy = r.y0 + k * h, lag = clamp(r.om * (mine ? 0.42 : 0.26), -0.8, 0.8), rest = Math.max(mine ? 10 : 0, r.len - h), th2 = r.th - lag, ex = hx + Math.sin(th2) * rest, ey = hy + Math.cos(th2) * rest, mx = hx + g * rest * 0.5, my = hy + k * rest * 0.5, sl = mine ? 0 : Math.sin(T * 0.9 + r.x) * 2;
      const way = (o) => { c.beginPath(); c.moveTo(r.x + o, r.y0); c.lineTo(hx + o + sl * 0.4, hy); c.quadraticCurveTo(mx + o + sl * 0.7, my, ex + o + sl, ey); c.stroke(); };
      c.lineWidth = 2.6; way(0); c.strokeStyle = hi; c.lineWidth = 0.55; c.setLineDash([2.2, 2.4]); way(-0.7); c.setLineDash([]); c.strokeStyle = inkS; c.beginPath(); c.ellipse(r.x, r.y0, 4, 2.6, 0, 0, TAU); c.fill(); disc(c, ex + sl, ey, 2.7, 3.2); for (const f of [-1, 0, 1]) line(c, 0.7, ex + sl, ey + 2, ex + sl + f * 2.4 - lag * 4, ey + 8);
    }
  }
  // Yumuşak kenarlı duman, toz ve buhar için bir kez hazırlanan bulut
  puffImg(col) { this.pz ||= new Map(); let o = this.pz.get(col); if (o) return o; if (this.pz.size > 60) this.pz.clear(); o = document.createElement('canvas'); o.width = o.height = 64; const x = o.getContext('2d'), q = rng(9); for (let i = 0; i < 16; i++) { const a = q() * TAU, d = q() * 14, R = 9 + q() * 10, px = 32 + Math.cos(a) * d, py = 32 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(${col},.2)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } this.pz.set(col, o); return o; }
  particles(c, pal, past, inkS) {
    const [, fog, ink, sun, wat] = pal, q3 = (a) => a.map((n) => (n >> 3) << 3).join(), dust = q3(mix(fog, ink, 0.28)), vap = q3(mix(fog, [255, 255, 255], 0.55));
    for (const q of this.parts) {
      const u = q.life / q.max, a = 1 - u;
      switch (q.kind) {
        case 'bubble': c.strokeStyle = css(past ? [255, 248, 230] : sun, 0.6 * a); c.lineWidth = 0.55; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.stroke(); c.fillStyle = css([255, 255, 255], 0.5 * a); disc(c, q.x - q.r * 0.35, q.y - q.r * 0.35, q.r * 0.22); break;
        case 'dust': case 'smoke': case 'breath': { const R = q.kind === 'breath' ? 2.4 + Math.sqrt(u) * 13 * q.r : q.r * (2.2 + Math.sqrt(u) * 5), al = q.kind === 'breath' ? Math.min(1, u * 9) * a * a * 0.3 : q.kind === 'smoke' ? 0.75 * a : 0.7 * a * Math.min(1, u * 14); c.save(); c.globalAlpha *= al; c.translate(q.x, q.y); c.rotate(q.rot + u * q.spin); c.drawImage(this.puffImg(q.kind === 'smoke' ? '4,2,3' : q.kind === 'breath' ? vap : dust), -R, -R * 0.8, R * 2, R * 1.6); c.restore(); break; }
        case 'chip': { c.save(); c.translate(q.x, q.y); c.rotate(q.rot + q.life * q.spin * 4); c.fillStyle = inkS; c.globalAlpha *= Math.min(1, a * 3); c.beginPath(); c.moveTo(-q.r, -q.r * 0.5); c.lineTo(q.r * 0.3, -q.r); c.lineTo(q.r * 1.2, q.r * 0.2); c.lineTo(-q.r * 0.2, q.r * 0.9); c.fill(); c.strokeStyle = css(sun, 0.3); c.lineWidth = 0.35; c.beginPath(); c.moveTo(-q.r, -q.r * 0.5); c.lineTo(q.r * 0.3, -q.r); c.lineTo(q.r * 1.2, q.r * 0.2); c.stroke(); c.restore(); break; }
        case 'spark': c.fillStyle = `rgba(255,214,120,${a})`; disc(c, q.x, q.y, q.r * 0.8); break;
        default: { const k = 0.02, sp = Math.hypot(q.vx, q.vy) * k; c.strokeStyle = css(mix(wat, sun, 0.7), 0.75 * a); c.lineCap = 'round'; line(c, q.r * 0.95, q.x, q.y, q.x - q.vx * k * 0.8, q.y - q.vy * k * 0.8); if (sp > 1 || q.r > 1.3) { c.fillStyle = css([255, 255, 255], 0.6 * a); disc(c, q.x - q.r * 0.2, q.y - q.r * 0.2, q.r * 0.28); } }
      }
    }
  }
  // Işığın kızdan bakınca geldiği yön
  toLight(sx, sy, v) { const x = sx - (this.s.p.x - this.vx), y = sy - (this.s.p.y - 20 - this.vy), d = Math.hypot(x, y * 1.4) || 1; return [x / d, Math.min(-0.35, (y * 1.4) / d)]; }
  footShade(c, s, f, ink) { // gölge zemini adım adım izler: zeminin bittiği yerde o da biter
    const p = s.p, dv = p.state === 'deve'; if (s.dead || p.swim || p.state === 'climb') return; const X = dv ? s.deve.x : p.x, Y = dv ? s.deve.y - 4 : p.y, fl = (x, y) => (s.floorUnder ? s.floorUnder(x, y - 7) : y), g = fl(X, Y), h = Math.max(0, g - Y); if (!dv && h > 60) return;
    const iz = (d, L, w, a) => { const n = 14, A = [], B = []; let y = g; for (let i = 0; i <= n; i++) { const u = i / n, x = X + d * L * u, q = i ? fl(x, y) : g; if (Math.abs(q - y) > 7) break; y = q; const e = w * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.86)) ** 0.7; A.push([x, y - e * 0.34]); B.push([x, y + e * 0.66]); } if (A.length < 3) return; const G = c.createLinearGradient(X, 0, X + d * L, 0); G.addColorStop(0, css(ink, a)); G.addColorStop(1, css(ink, 0)); c.fillStyle = G; c.beginPath(); A.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); B.reverse().forEach((q) => c.lineTo(...q)); c.fill(); };
    const k = 1 - h / 60, d = -Math.sign(f[0] || 1); if (dv) { iz(1, 54, 5, 0.6); iz(-1, 54, 5, 0.6); return; } iz(d, s.whole && !s.past ? 74 : 17, s.whole && !s.past ? 5 : 3.6, 0.66 * k); iz(-d, 11, 3.2, 0.5 * k); }
  switchTime(to) { this.trans = { t: 0, to }; }

  // ── Bir zamanın bütün sahnesi
  scene(cv, t) {
    const c = cv.getContext('2d', { alpha: false }), v = this.view(), s = this.s, T = this.T, X = this.vx, Y = this.vy, past = t === 'past';
    const mid = X + v.w / 2, pal = this.pal(t, mid), [top, fog, ink, sun, wat] = pal, { i: ci, k: ck } = this.chapterF(mid), chA = this.L.iklim[ci].th, chB = this.L.iklim[Math.min(this.L.iklim.length - 1, ci + 1)].th, ch = ck > 0.5 ? chB : chA, pay = (f) => f(chA) * (1 - ck) + f(chB) * ck; // bölüm değişirken iki dünya üst üste geçer, hiçbir şey bir anda değişmez
    this.pastDraw = past;
    c.setTransform(v.s, 0, 0, v.s, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // gök
    let g = c.createLinearGradient(0, 0, 0, v.h); g.addColorStop(0, css(top)); g.addColorStop(0.68, css(fog)); g.addColorStop(1, css(mix(fog, ink, 0.12))); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h);
    const sx = v.w * (past ? 0.7 : 0.6) - 30 * (1 + Math.sin(X * 0.0004)), sy = v.h * (past ? 0.4 : 0.3) - Y * 0.04, sr = v.h * (past ? 1.0 : 0.8);
    g = c.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, css(sun, past ? 0.95 : 0.72)); g.addColorStop(0.09, css(sun, past ? 0.62 : 0.4)); g.addColorStop(1, css(sun, 0)); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h);
    // paralaks
    const hor = this.portrait ? 0.56 : 0.66;
    for (const L of LAYERS) {
      const px = (X + this.off) * L.p, by = v.h * hor + L.y - clamp((Y + v.h * 0.55) * L.p * 0.55, -300, 220), k0 = Math.floor(px / L.w);
      for (let k = k0; k * L.w < px + v.w; k++) { const X9 = Math.floor((k * L.w - px) * v.s) / v.s, on = clamp(ck * 2 - 0, 0, 1), of = clamp(2 - ck * 2, 0, 1); if (of > 0.004) { c.globalAlpha = of; c.drawImage(this.layer(L, k, t, chA), X9, by - 460, L.w + 0.7, 560); } if (on > 0.004) { c.globalAlpha = on; c.drawImage(this.layer(L, k, t, chB), X9, by - 460, L.w + 0.7, 560); } c.globalAlpha = 1; }
      c.fillStyle = css(mix(fog, ink, L.d * 0.35)); c.fillRect(0, by + 99, v.w, v.h);
      g = c.createLinearGradient(0, by - 170, 0, by + 60); g.addColorStop(0, css(fog, 0)); g.addColorStop(1, css(fog, L.fog)); c.fillStyle = g; c.fillRect(0, by - 170, v.w, v.h);
    }
    this.heavens(c, v, pal, T); this.seeker(c, v, Y, hor, ink, T);
    // ışık hüzmeleri
    c.save(); c.globalAlpha = 1 - this.dk; c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const pk = pay((q) => ([5, 2, 4, 0, 6, 2, 3, 4, 1, 5, 3][q] > i ? 1 : 0)); if (pk < 0.004) continue; c.save(); c.globalAlpha = pk * (1 - this.dk) * (0.13 + 0.09 * Math.sin(T * 0.3 + i * 2.1)) * (past ? 1.5 : 1); c.translate(sx + (i - 1.6) * v.w * 0.17 + Math.sin(T * 0.07 + i) * 16, -20); c.transform(1, 0, -0.45, 1, 0, 0); c.drawImage(this.shaft(css(sun)), -40 - i * 8, 0, 90 + (i % 3) * 46, v.h * 1.05); c.restore(); }
    c.restore();

    { const sis = past ? pay((q) => (q === 4 ? 0 : 1)) : 1; if (sis > 0.01) this.mist(c, v, X + this.off, T, fog, 0.8 * sis, 1); }
    // ── dünya uzayı
    c.setTransform(v.s, 0, 0, v.s, -X * v.s, -Y * v.s);
    const x0 = X - 80, x1 = X + v.w + 80, inkS = css(ink), back = css(mix(fog, ink, 0.72));
    c.fillStyle = c.strokeStyle = back;
    for (const d of this.L.decor) if (d.x > x0 - 260 && d.x < x1 + 160 && (!d.t || (d.t === 'past') === past)) this.decor(c, d, t, T, back, pal);
    // suyun arkası
    for (const w of this.L.waters) if (w.x1 > x0 && w.x0 < x1 && w.cur < w.floor - 1 && (w.her || !past) && !w.inv) {
      const a = Math.max(x0, w.x0 - 1), e = Math.min(x1, w.x1 + 1); g = c.createLinearGradient(0, w.cur, 0, w.cur + 230); g.addColorStop(0, css(mix(wat, fog, 0.3), 0.5)); g.addColorStop(1, css(mix(wat, ink, 0.55), 0.95)); c.fillStyle = g; c.fillRect(a, w.cur, e - a, w.floor - w.cur + 4);
    }
    // çalışan balık ve pusudaki balık
    this.calmFish(c, css(mix(ink, wat, 0.28)), T);
    if (!past) this.fishBack(c, css(mix(ink, wat, 0.28)), T);
    uzakAslan(this, c, x0, x1, pal, T, clamp(T - (this.uaT ?? T), 0, 0.05)); this.uaT = T;
    this.depth(c, x0, x1, t, pal, v);
    // katı nesneler
    c.fillStyle = c.strokeStyle = inkS;
    for (const o of this.L.solids) if (o.agac === undefined && o.x < x1 && o.x + o.w > x0 && (o.light === undefined || o.light === s.skyPhase().i) && (!o.t || (o.t === 'past') === past)) this.solid(c, o, t, inkS, pal);
    this.devices(c, x0, x1, t, inkS, pal, T);
    for (const q of s.crates) if (q.x < x1 && q.x + q.w > x0) this.crate(c, q, inkS, css(fog, 0.16), t);
    // zemin
    for (let k = Math.floor(x0 / this.CW); k <= Math.floor(x1 / this.CW); k++) { const o = this.terrainPath(k, t); c.fillStyle = inkS; c.fill(o.g); c.strokeStyle = css(sun, past ? 0.2 : 0.12); c.lineWidth = 0.9; c.stroke(o.top); }
    if (this.L.deve) kumZemin(this, c, x0, x1, pal, T, (x) => groundY(this.L.pts, x));
    if (this.izs) for (const q of this.izs) if (q.t < 7 && q.x > x0 && q.x < x1) { c.save(); c.globalAlpha = Math.min(1, 1.3 * q.k) * (1 - q.t / 7); c.translate(q.x, q.y + 0.7); c.rotate(Math.atan(q.sl)); c.fillStyle = css(mix(pal[4] || sun, sun, 0.55), 0.75); c.beginPath(); c.ellipse(0, 0, 4.6, 0.75, 0, 0, TAU); c.ellipse(4.8, 0.1, 1.5, 0.55, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = c.strokeStyle = inkS;
    yuvaCiz(this, c, x0, x1, inkS, sun, T, past); this.wellBack(c, x0, x1, t, inkS, pal, T); { const m = this.L.lamp, G = this.girl, sk = s.lamp === 1 && !past ? Math.sin(G.ph * TAU) * 0.035 * Math.min(1, Math.abs(s.p.vx) / 60) + Math.sin(T * 1.3) * 0.008 : 0; c.save(); if (sk) { c.translate(0, m.y); c.transform(1, 0, sk, 1, 0, 0); c.translate(0, -m.y); } this.lampBeasts(c, x0, x1, inkS, pal, T); c.restore(); }
    this.belts(c, x0, x1, t, inkS, pal, T); this.trials(c, x0, x1, inkS, pal, T, t); this.drawLife(c, x0, x1, inkS, sun, T, ch === 4 && !past);
    agaclar(this, c, x0, x1, inkS, pal, T, past); makine(this, c, x0, x1, inkS, pal, T); karincalar(this, c, x0, x1, inkS, pal, T); deveCiz(this, c, x0, x1, inkS, pal, T); c.fillStyle = c.strokeStyle = inkS;
    for (const d of this.L.sofralar) if (d.x > x0 - 60 && d.x < x1 + 60) { yerSofrasi(c, d.x, d.y, T, past, Math.abs(d.x - s.p.x)); if (d.x > this.L.marks.ladderR) { c.fillStyle = 'rgb(74,40,70)'; for (const k of [0, 1, 2]) { c.beginPath(); c.arc(d.x - 13 + k * 3.6, d.y - 7.4 - (k % 2) * 1.6, 2, 0, 7); c.fill(); c.fillRect(d.x - 13.4 + k * 3.6, d.y - 11 - (k % 2) * 1.6, 0.8, 2); } c.fillStyle = 'rgb(92,104,52)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(d.x + 9 + (k % 3) * 2.6, d.y - 7 - (k > 2 ? 1.7 : 0), 1.3, 1, 0.5, 0, 7); c.fill(); } } }
    if (!past && ch === 4) this.cracks(c, x0, x1, css(sun, 0.2));
    c.fillStyle = c.strokeStyle = inkS;
    this.machines(c, x0, x1, t, inkS, pal, T); if (!past) damlaCiz(this, c, inkS, T); yuzCiz(this, c, x0, x1, T, past); yukCiz(this, c, x0, x1, inkS, sun, T, past); c.fillStyle = c.strokeStyle = inkS;
    this.ropes(c, x0, x1, t, inkS, pal, T);
    for (const q of s.lifts) if (q.x > x0 - 120 && q.x < x1) { c.fillStyle = c.strokeStyle = inkS; c.fillRect(q.x - 2, q.y, q.w + 4, 9); line(c, 2, q.x + 3, q.y, q.x + q.w / 2, q.y - 118, q.x + q.w - 3, q.y); line(c, 2.4, q.x + q.w / 2, q.y - 118, q.x + q.w / 2, q.y1 - 210); for (let i = 0; i < 6; i++) line(c, 1, q.x + 8 + i * 15, q.y + 9, q.x + 16 + i * 15, q.y + 2); c.save(); c.translate(q.x + q.w / 2, q.y1 - 200); c.rotate(q.y * 0.05); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) line(c, 1.4, 0, 0, Math.cos(i * TAU / 4) * 13, Math.sin(i * TAU / 4) * 13); c.restore(); }
    if (this.freed && x1 > this.L.marks.tower - 520 && x0 < this.L.marks.tower - 200) { c.save(); c.translate(this.L.marks.tower - 330, groundY(this.L.pts, this.L.marks.tower - 330) + 21); c.beginPath(); c.rect(-200, -200, 400, 179); c.clip(); this.beast(c, 0, 0, T * 0.6, inkS, css(pal[3]), 0, 0.05, -0.1); c.restore(); } // çözdüğün, seni uzaktan izler
    for (const l of s.levers) if (l.x > x0 && l.x < x1) { l.a ??= l.on ? 0.62 : -0.55; c.fillStyle = c.strokeStyle = inkS; c.beginPath(); c.moveTo(l.x - 9, l.y); c.lineTo(l.x - 6, l.y - 8); c.lineTo(l.x + 6, l.y - 8); c.lineTo(l.x + 9, l.y); c.fill(); const hx = l.x + 2 + Math.sin(l.a) * 21, hy = l.y - 6 - Math.cos(l.a) * 21; line(c, 2.4, l.x + 2, l.y - 6, hx, hy); disc(c, hx, hy, 2.9); c.strokeStyle = css(sun, 0.35); line(c, 0.5, l.x + 1, l.y - 7, hx - 1, hy); }
    for (const q of this.L.chains) if (q.x > x0 && q.x < x1) this.chain(c, q, T, inkS);
    if (past) for (const m of this.L.memories) if (!s.memories.has(m.id) && m.x > x0 && m.x < x1) this.memory(c, m, T, ink);
    for (const m of this.traces) if (!past && !s.dead && m[0] > x0 && m[0] < x1) lantern(c, m[0], m[1] - 6 + Math.sin(T * 1.4 + m[0]) * 2, 15 + Math.sin(T * 3 + m[0]) * 1.5, '196,226,220');
    // dönen yolda önden yürüyen gölge
    const lp = this.L.loop, inLoop = s.p.x > lp.x0 - 260 && s.p.x < lp.x0 + lp.len + 80;
    if (inLoop && this.sh2 < 1 && s.p.x < this.L.end) { const k = this.sh2, a = clamp((s.p.x - lp.x0 + 260) / 160, 0, 1); c.save(); if (s.loops) c.globalAlpha = 0.62 * (1 - k * 0.5); else c.globalAlpha = 0.62 * a; c.translate(165 * (1 - k) ** 2, 0); this.girl.draw(c, s, inkS, inkS); c.restore(); }
    this.gems(c, x0, x1, inkS, T); sahneArka(this, c, x0, x1, inkS, T, past);
    // yankı ışıktan, peşten gelen dumandandır
    if (s.echo && this.echoG.q && !past) { const e = s.echoAt(), k = 1; c.save(); c.globalAlpha = 0.34 * k; lantern(c, e.x, e.y - 18, 40, '214,226,255'); c.restore(); c.save(); c.globalAlpha = 0.85 * k; this.echoG.draw(c, { p: { x: e.x, y: e.y }, dead: 0 }, css(mix(sun, [255, 255, 255], 0.4)), css(sun)); c.restore(); }
    if (s.shade && this.shadeG.q) { c.save(); c.globalAlpha = 0.9; this.shadeG.draw(c, { p: { x: s.shade.x, y: s.shade.y }, dead: 0 }, '#000', '#1a0405'); c.restore(); }
    if (this.iz && this.izG.q && this.izk > 0.02 && !past) { c.save(); c.globalAlpha = 0.88 * this.izk; this.izG.draw(c, { p: { x: this.iz.x, y: this.iz.y, low: s.p.low }, dead: 0 }, '#000', '#150305'); c.restore(); }
    if (s.nefs && this.nefsG.q) { const n = s.nefs; golgeBeden(c, this.nefsG, { x: n.x, y: n.y, low: n.low, v: n.vx }, n.big, T, { al: 0.97 * (s.dead && s.cause === 'shade' ? 1 - ease3(clamp(s.dead / 0.5, 0, 1)) : 1), cok: s.dead && s.cause === 'shade' ? ease3(clamp(s.dead / 0.45, 0, 1)) : 0, goz: clamp(1.2 - Math.abs(n.x - s.p.x) / 260, 0, 0.8) }); }
    this.meanings(c, x0, x1, t, inkS, pal, T); for (const h of s.hunters) this.hunterDraw(c, x0, x1, inkS, pal, T, h); this.wellFront(c, x0, x1, t, inkS, pal, T); this.lampFront(c, x0, x1, inkS, pal, T);
    if (s.vex > 0.01 || this.swarm) this.moths(c, s, T);
    this.hiss(c, s, T, sun);
    if (s.driven) this.strings(c, s, T, sun);
    // kız
    if (s.kum > 0.05) { c.save(); c.beginPath(); c.rect(s.p.x - 90, s.p.y - 120, 180, 121); c.clip(); c.translate(0, Math.min(30, s.kum * 7)); }
    const gc = s.pro?.gec || 0; if (gc) { const E = this.L.pro, kx = E.x1 - 21, k = 1 - 0.2 * gc; c.save(); c.beginPath(); c.rect(gc > 0.3 ? E.x1 - 38 : E.x1 - 120, E.y - 88, gc > 0.3 ? 35 : 200, 90); c.clip(); c.translate(kx, E.y - 5 * gc); c.scale(k, k); c.translate(-kx, -E.y); c.globalAlpha = clamp((1 - gc) * 3.2, 0, 1); }
    if (s.pro?.fener && !gc && s.pro.st !== 'son' && this.girl.q) { // elindeki ışık sallandıkça duvardaki gölgesi de sallanır, büyür küçülür
      const E = this.L.pro, a = this.fs?.a || 0, d = Math.sign(this.girl.face) || 1, k = 1.42 + 0.12 * a * d; c.save(); c.beginPath(); c.rect(E.x0, E.y - 196, E.x1 - E.x0, 196); c.clip(); c.globalAlpha = 0.3; c.translate(s.p.x - d * 9, E.y); c.transform(1, 0, d * 0.42 + a * 0.75, 1, 0, 0); c.scale(k, k * 1.08); c.translate(-s.p.x, -E.y); { const o = (this.gol ||= Object.assign(document.createElement('canvas'), { width: 520, height: 260 })), g = o.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 520, 260); g.setTransform(2, 0, 0, 2, (130 - s.p.x) * 2, (120 - s.p.y) * 2); this.girl.draw(g, s, '#0a0402', '#0a0402'); c.globalAlpha = 0.17; for (const [u, v] of [[-0.7, 0], [0.7, 0.4], [0, -0.6]]) c.drawImage(o, s.p.x - 130 + u, s.p.y - 120 + v, 260, 130); } c.restore();
    }
    const bat = s.dead && s.cause === 'shade' && this.ks?.hav !== undefined; if (bat) { this.karanlik(c, 0); c.save(); c.beginPath(); c.rect(s.p.x - 400, this.ks.gy - 500, 800, 500.6); c.clip(); }
    const cok = !gc && this.cokme > 0.05 ? this.cokme : 0; if (cok) { c.save(); c.translate(0, cok); }
    { const f = this.toLight(sx, sy, v), al = past ? 1 : pay((q) => (q === 4 ? 0.55 : 1)); const k = 0.24; this.footShade(c, s, f, ink); yukCiz(this, c, x0, x1, inkS, sun, T, past, true); this.girl.draw(c, s, s.pro ? '#0b0705' : inkS, RED[t], { d: f, c: css(mix(sun, [255, 255, 255], 0.25), al), skin: s.pro ? '#5a3320' : css(mix(ink, sun, k)), cloth: s.pro ? '#23130d' : css(mix(ink, fog, 0.17)), far: s.pro ? '#2a1810' : css(mix(ink, fog, 0.2)), carry: s.load ? (k) => { const n = this.girl.toWorld(s.p, 8.2, -17.4 + (this.girl.q.h1[1] + 14)); if (s.stones.some((q) => q.held && q.ek)) this.ekmek(k, n[0], n[1] - 2, T); else this.rock(k, n[0], n[1], 0.2 * Math.sign(this.girl.face), T); } : null }); }
    if (s.dead && s.cause === 'spike' && this.ks?.d !== undefined && this.girl.rd) this.sapli(c, inkS, sun); if (bat) { c.restore(); this.karanlik(c, 1); } if (cok) c.restore(); if (s.kum > 0.05) c.restore(); if (s.pro) evOrtu(this, c);
    sahneOn(this, c, x0, x1, T, past); damlaGogus(this, c, T); this.front(c, t, inkS, pal, T); if (gc) c.restore(); sinekCiz(this, c, inkS, pal, T); deveCiz(this, c, x0, x1, inkS, pal, T, true);
    // suyun önü
    for (const w of this.L.waters) if (w.x1 > x0 && w.x0 < x1 && w.cur < w.floor - 1) this.waterFront(c, cv, w, x0, x1, t, pal, v, T);
    if (!past) this.fishFront(c, inkS, T, sun);
    // parçacıklar
    this.particles(c, pal, past, inkS);
    this.lampDark(c, x0, x1, T); this.gece(c, x0, x1, T);
    // ── ekran uzayı: toz, yağmur, ön plan
    c.setTransform(v.s, 0, 0, v.s, 0, 0);
    const flood = past && ch === 4;
    for (const m of this.motes) {
      const dr = flood ? -16 : past ? -5 : ch === 4 ? 3 : 8, mx = (((m.x * v.w * 1.3 - (X + this.off) * 0.5 * m.z + Math.sin(T * 0.4 + m.s) * 14 + T * (past ? 3 : 4) + (this.es || 0) * 46 * m.z) % (v.w + 20)) + v.w + 20) % (v.w + 20) - 10, my = (((m.y * v.h * 1.2 - Y * 0.5 * m.z + T * dr * m.z) % (v.h + 20)) + v.h + 20) % (v.h + 20) - 10;
      c.fillStyle = css(sun, (past ? 0.5 : 0.3) * (0.5 + 0.5 * Math.sin(T * 0.8 + m.s))); disc(c, mx, my, m.r * m.z * 0.8);
    }
    const yag = past ? 0 : pay((q) => (q === 2 || q === 3 || q === 8 ? 1 : 0)) * (1 - (this.icK || 0)); if (yag > 0.01) { c.strokeStyle = css(sun, 0.13 * yag); c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i < 80; i++) { const m = this.motes[i % 70], q = i * 0.317, x = (((q * v.w * 1.9 - X * 0.8 * m.z + (this.es || 0) * 180) % (v.w + 60)) + v.w + 60) % (v.w + 60), y = ((m.y + i * 0.13) * v.h + T * (420 + m.z * 160) - Y * 0.6) % (v.h + 40) - 20; c.moveTo(x, y); c.lineTo(x + 1 + 7 * this.ruzgar(this.s.p.x), y + 17); } c.stroke(); }
    if (this.L.deve && s.p.x > this.L.deve.x0 - 200 && s.p.x < this.L.deve.x1 + 300) firtinaOn(this, c, v, T);
    if (!flood) this.mist(c, v, (X + this.off) * 1.3, T * 1.4, fog, 0.5, 5);
    this.passing(c, v, T, sun, ink);
    // Suyun üstünde beliren ışık büyür, dünyayı kaplar; geri çekilince o ışığın, evdeki kandil olduğu görülür
    { const f = s.finale || 0, pr = s.pro?.n === 2 && s.pro.st === 'uyku' ? s.pro.t : -1, k = f > 4.4 ? ease3(clamp((f - 4.4) / 4.9, 0, 1)) : pr >= 0 ? 1 - ease3(clamp((pr - 0.5) / 3.4, 0, 1)) : 0; if (k > 0.004) { const E = this.L.pro, lx = f ? v.w * 0.5 : E.masa - X, ly = f ? lerp(v.h * -0.05, v.h * 0.42, k) : E.y - 114 - Y, D = Math.hypot(v.w, v.h), R = lerp(26, D * 1.5, k ** 1.6), fl = 1 + 0.02 * Math.sin(T * 7); c.save(); let g = c.createRadialGradient(lx, ly, 0, lx, ly, R * fl); g.addColorStop(0, `rgba(255,248,226,${Math.min(1, 0.7 + k)})`); g.addColorStop(clamp(k * 0.92, 0.04, 0.9), `rgba(255,232,178,${Math.min(1, 0.35 + k)})`); g.addColorStop(1, `rgba(255,196,110,${k > 0.9 ? (k - 0.9) * 10 : 0})`); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36 + Math.sin(T * 0.3 + i) * 0.06, l = D * (0.3 + 0.7 * k); g = c.createLinearGradient(lx, ly, lx + Math.cos(a) * l, ly - Math.sin(a) * l); g.addColorStop(0, `rgba(255,226,160,${f ? 0.05 * k * (1 - k) * 4 : 0})`); g.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a - 0.07) * l, ly - Math.sin(a - 0.07) * l); c.lineTo(lx + Math.cos(a + 0.07) * l, ly - Math.sin(a + 0.07) * l); c.fill(); } c.restore(); } }
    this.lid = lerp(this.lid || 0, s.sleep ? 1 : s.drow * (s.past ? 0.2 + 0.8 * s.breath / s.maxBreath : 1), 0.12); if (this.lid > 0.02 || s.sleep) { const k = this.lid, h2 = v.h * (s.sleep ? Math.min(0.52, 0.2 + s.sleep * 0.2) : k * k * 0.2) * (s.sleep ? 1 : 0.8 + 0.2 * Math.sin(T * 1.3)); c.fillStyle = `rgba(255,206,140,${0.16 * k})`; c.fillRect(0, 0, v.w, v.h); c.fillStyle = 'rgba(8,5,4,.94)'; for (const q of [0, 1]) { c.beginPath(); const y = q ? v.h : 0, d = q ? -1 : 1; c.moveTo(-10, y); c.lineTo(-10, y + d * h2 * 0.35); c.quadraticCurveTo(v.w / 2, y + d * h2 * 1.7, v.w + 10, y + d * h2 * 0.35); c.lineTo(v.w + 10, y); c.fill(); } }
    const F = FRONT, fx = (X + this.off) * F.p; const fy = v.h + 40 - clamp((Y + v.h - 90 - (this.gyS ?? groundY(this.L.pts, mid))) * 0.8, -20, 200);
    for (let k = Math.floor(fx / F.w); k * F.w < fx + v.w; k++) for (const [q, a] of [[chA, clamp(2 - ck * 2, 0, 1)], [chB, clamp(ck * 2, 0, 1)]]) if (a > 0.004) { c.globalAlpha = a; c.drawImage(this.layer(F, k, t, q), k * F.w - fx, fy - 420, F.w + 0.7, 560); } c.globalAlpha = 1;
  }

  // Bölüm biterken dünya her seferinde başka türlü geçer
  pass(i) { const r = rng(i * 7 + 3); this.ps = { i, t: 0, q: Array.from({ length: 90 }, () => [r(), r(), r(), r() * TAU]) }; if (i === 9) this.flash = 0.5; if (i === 6) this.shake = 5; }
  passing(c, v, T, sun, ink) {
    const P = this.ps; if (!P) return; P.t += 1 / 60; const t = P.t, a = clamp(t / 1.2, 0, 1) * clamp((7 - t) / 2.4, 0, 1); if (t > 7) { this.ps = null; return; } const W = v.w + 60, H = v.h + 60, at = (x, y) => [((x % W) + W) % W - 30, ((y % H) + H) % H - 30]; c.save(); c.lineCap = 'round';
    for (const [x, y, z, s0] of P.q) { const k = 0.4 + z * 0.9; c.globalAlpha = a * (0.35 + z * 0.5); let X, Y;
      if (P.i === 1) { X = x * W * 1.6 + t * 120 * k - 260; Y = y * v.h * 0.55 + 20 - t * 9 * k + Math.sin(t * 2 + s0) * 8; if (z < 0.45) continue; const f = Math.sin(T * 17 + s0) * 5 * k; c.strokeStyle = css(ink); line(c, 1.5 * k, X - 7 * k, Y - f, X, Y, X + 7 * k, Y - f); } // göçen kuşlar
      else if (P.i === 2) { [X, Y] = at(x * W - t * 260 * k, y * H * 0.7 + t * 130 * k); if (z < 0.6) continue; c.strokeStyle = css(sun, 0.9); line(c, 0.9, X, Y, X + 34 * k, Y - 17 * k); } // kayan yıldızlar
      else if (P.i === 3) { [X, Y] = at(x * W + Math.sin(t + s0) * 12, y * H - t * 46 * k); c.fillStyle = 'rgba(255,206,120,.9)'; disc(c, X, Y, 1.5 * k); } // bırakılanlar yükselir
      else if (P.i === 4) { [X, Y] = at(x * W - t * 90, y * H + t * 620 * k); c.strokeStyle = css(sun, 0.55); line(c, 0.8, X, Y, X - 3, Y + 24 * k); } // sağanak
      else if (P.i === 5) { [X, Y] = at(x * W, y * H); const R = ((t * 40 + s0 * 30) % 90) * k; if (z < 0.75) continue; c.globalAlpha = a * (1 - R / (90 * k)) * 0.6; c.strokeStyle = css(sun, 0.8); c.lineWidth = 0.9; c.beginPath(); c.arc(X, Y, R, 0, TAU); c.stroke(); } // yankı halkaları
      else if (P.i === 6) { [X, Y] = at(x * W * 0.3 + t * 210 * k, y * H * 0.3 + v.h * 0.3 + (t * 70 * k) ** 1.1); c.fillStyle = 'rgba(255,170,70,.95)'; disc(c, X, Y, 1 * k); } // makineden kıvılcım
      else if (P.i === 7) { const d = 30 + t * 150 * k; X = v.w / 2 + Math.cos(s0) * d; Y = v.h * 0.55 + Math.sin(s0) * d * 0.7; const f = Math.abs(Math.sin(T * 17 + s0)) * 4 + 1; c.fillStyle = '#020302'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - f, Y - 4); c.lineTo(X - f, Y + 2); c.lineTo(X, Y + 1); c.lineTo(X + f, Y + 2); c.lineTo(X + f, Y - 4); c.fill(); } // sürü dağılır
      else if (P.i === 8) { [X, Y] = at(x * W - t * 150 * k, y * H - t * 22 + Math.sin(t * 2 + s0) * 20); c.save(); c.translate(X, Y); c.rotate(-t * 2 * k + s0); c.fillStyle = css(ink, 0.9); c.beginPath(); c.ellipse(0, 0, 4.4 * k, 1.7 * k, 0, 0, TAU); c.fill(); c.restore(); } // geriye uçan yapraklar
      else { [X, Y] = at(x * W, y * H - t * 12); c.fillStyle = css(sun, 0.8); disc(c, X, Y, 1.2 * k); } }
    if (P.i === 9) { c.globalAlpha = a * 0.5; const g = c.createLinearGradient(0, v.h, 0, 0); g.addColorStop(0, 'rgba(255,214,150,.8)'); g.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); } c.restore();
  }
  // Çiçek, kürsü, kuş, çocuk, çağrı, ilk ve son sahnedeki ev
  meanings(c, x0, x1, t, ink, pal, T) {
    const s = this.s, past = t === 'past', [, fog, , sun] = pal, see = (x, w = 0) => x < x1 + 120 && x + w > x0 - 120;
    for (const q of this.L.lures) if (see(q.x)) { const u = (s.time + q.ph) % q.period, on = u < q.on, k = (q.k = lerp(q.k ?? 0, on ? clamp(1.25 - 0.25 * (u / q.on), 0, 1) : 0, 0.13)), warn = on && u > q.on - 0.5 ? Math.sin(T * 26) * 0.12 : 0; c.save(); c.translate(q.x, q.y); c.strokeStyle = c.fillStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -260); c.bezierCurveTo(-26, -160, 24, -90, 0, -14); c.stroke();
      if (k > 0.02) { c.globalAlpha = k; lantern(c, 0, 0, 120 + Math.sin(T * 2) * 8, '255,150,130'); lantern(c, 0, 0, 46, '255,232,200'); c.globalAlpha = 1; } for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const a = (i + r * 0.5) / 7 * TAU + Math.sin(T * 0.6) * 0.1, L = (r ? 15 : 24) * (0.5 + 0.5 * k) , w = (r ? 5 : 7) * (0.35 + 0.65 * k + warn); c.save(); c.rotate(a * (0.25 + 0.75 * k) + (1 - k) * Math.PI * 0.4); c.fillStyle = r ? `rgba(255,190,160,${0.25 + 0.65 * k})` : `rgba(${120 + 110 * k | 0},${40 + 50 * k | 0},${50 + 40 * k | 0},.95)`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.5, -w, L, 0); c.quadraticCurveTo(L * 0.5, w, 0, 0); c.fill(); c.restore(); }
      c.restore(); if (k > 0.5 && Math.hypot(q.x - s.p.x, q.y - s.p.y) < 220) { c.save(); c.globalAlpha = 0.5 * k; c.fillStyle = '#ffd9b8'; for (let i = 0; i < 12; i++) { const f = (T * 0.5 + i / 12) % 1; if (s.p.lured) disc(c, lerp(s.p.x, q.x, f) + Math.sin(i * 9 + T * 3) * 9 * (1 - f), lerp(s.p.y - 20, q.y, f) + Math.cos(i * 7 + T * 2) * 8 * (1 - f), 1.2); } c.restore(); } }
    const ku = s.kur; if (ku && see(ku.x - 260, ku.w + 260)) { // taş kürsü: basamaklı başlık, burgulu mil, altında dişli
      const kx = ku.x + ku.w / 2, on = s.p.ground && Math.abs(s.p.y - ku.y) < 4 && s.p.x > ku.x - 6 && s.p.x < ku.x + ku.w + 6, nur = (this.kuN = lerp(this.kuN || 0, on && s.p.low && ku.y < ku.y0 - 8 ? 1 : 0, 0.05)), gz = (this.kuG = lerp(this.kuG || 0, on && !s.p.low ? 1 : 0, 0.05));
      c.fillStyle = c.strokeStyle = ink; c.fillRect(ku.x, ku.y, ku.w, 8); c.beginPath(); c.moveTo(ku.x + 5, ku.y + 8); c.lineTo(ku.x + ku.w - 5, ku.y + 8); c.quadraticCurveTo(ku.x + ku.w - 16, ku.y + 14, kx + 17, ku.y + 24); c.lineTo(kx - 17, ku.y + 24); c.quadraticCurveTo(ku.x + 16, ku.y + 14, ku.x + 5, ku.y + 8); c.fill(); c.fillRect(kx - 11, ku.y + 20, 22, 420);
      c.strokeStyle = css(sun, 0.2); c.lineWidth = 1.1; for (let y = ku.y + 30; y < ku.y0 + 104; y += 11) { c.beginPath(); c.moveTo(kx - 11, y + 4); c.quadraticCurveTo(kx, y + 6, kx + 11, y - 4); c.stroke(); } c.fillStyle = css(sun, 0.4); c.fillRect(ku.x, ku.y, ku.w, 1.2); c.fillStyle = css(sun, 0.14); for (let x = ku.x + 9; x < ku.x + ku.w - 6; x += 14) c.fillRect(x, ku.y + 3.4, 8, 1.1);
      if (nur > 0.02) { const g = c.createLinearGradient(0, ku.y - 260, 0, ku.y); g.addColorStop(0, 'rgba(255,238,196,0)'); g.addColorStop(1, `rgba(255,238,196,${0.34 * nur})`); c.fillStyle = g; c.beginPath(); c.moveTo(s.p.x - 16, ku.y - 270); c.lineTo(s.p.x + 16, ku.y - 270); c.lineTo(s.p.x + 46, ku.y); c.lineTo(s.p.x - 46, ku.y); c.fill(); }
      if (gz > 0.02 && ku.y > ku.y0 - 60) { c.save(); c.globalAlpha = gz * 0.5; c.strokeStyle = css(sun, 0.16); for (const q of this.sy || []) if (q.ilgi > 0.6) { c.lineWidth = 0.6; c.beginPath(); c.moveTo(q.x + 3 * Math.sign(q.yon), q.y - q.h * 0.94); c.lineTo(s.p.x, s.p.y - 26); c.stroke(); } c.restore(); }
      seyirciler(this, c, x0, x1, ink, sun, T, s.past); c.fillStyle = c.strokeStyle = ink; }
    c.fillStyle = c.strokeStyle = ink;
    this.L.cares.forEach((q, i) => { if (!see(q.x)) return; const done = s.cared.has(i);
      if (q.kind === 'kus' && !past) { c.lineWidth = 0.9; c.strokeStyle = ink; line(c, 2.4, q.x - 13, q.y, q.x - 11, q.y - 24); line(c, 2.4, q.x + 14, q.y, q.x + 11, q.y - 22); c.lineWidth = 0.8; c.beginPath(); for (let k = 0; k < 6; k++) { c.moveTo(q.x - 11, q.y - 22 + k * 4); c.quadraticCurveTo(q.x, q.y - (done ? 4 : 14) + k * 2.4, q.x + 11, q.y - 21 + k * 4); c.moveTo(q.x - 10 + k * 4, q.y - 21); c.lineTo(q.x - 9 + k * 3.6, q.y - (done ? 3 : 1)); } c.stroke(); if (!done) { const fl = Math.sin(T * 1.1) > 0.35 ? Math.sin(T * 24) * 5 : 1; c.fillStyle = c.strokeStyle = ink; disc(c, q.x, q.y - 8, 4.6, 3); disc(c, q.x + 4, q.y - 11.4, 2.2); line(c, 1.6, q.x - 1, q.y - 9, q.x - 7, q.y - 13 - fl); line(c, 1.6, q.x + 1, q.y - 9, q.x + 5, q.y - 14 - fl); } }
      if (q.kind === 'cocuk' && past) { const sh = done ? 0 : Math.sin(T * 13) * 0.5 * (Math.sin(T * 2.1) > 0 ? 1 : 0.2); c.fillStyle = c.strokeStyle = ink; c.beginPath(); c.moveTo(q.x - 9, q.y); c.quadraticCurveTo(q.x - 10, q.y - 15 + sh, q.x - 1, q.y - 17 + sh); c.quadraticCurveTo(q.x + 9, q.y - 12, q.x + 11, q.y); c.fill(); disc(c, q.x + (done ? 1.6 : 4), q.y - (done ? 22.5 : 17.5) + sh, 5, 5.4); line(c, 2.4, q.x + 1, q.y - 14, q.x + 9, q.y - (done ? 8 : 13) + sh, q.x + 7, q.y - (done ? 4 : 15) + sh); if (done) lantern(c, q.x + 14, q.y - 6, 30, '255,214,150'); }
    });
    if (this.R0 !== s) { this.R0 = s; if (this.free && this.free.t > 3) this.free = null; } const fb = this.free; if (fb) { fb.t += 1 / 60; const x = fb.x + fb.t * 90, y = fb.y - fb.t * 74 - fb.t ** 2 * 6, f = Math.sin(T * 22) * 7; c.strokeStyle = ink; line(c, 1.9, x - 9, y - f, x - 2, y - 1.4, x, y, x + 2, y - 1.4, x + 9, y - f); if (fb.t > 8) this.free = null; }
    // çağrı: uzaktaki minarede yanan ışık
    this.L.calls.forEach((q, i) => { const m = (q.x0 + q.x1) / 2; if (!see(m, 0) && Math.abs(m - s.p.x) > 700) return; const X = this.vx + this.view().w * 0.76 - (s.p.x - m) * 0.06, Y = groundY(this.L.pts, m) - 6, ans = s.called.has(i), pu = s.p.x > q.x0 && s.p.x < q.x1 ? 1 : 0; q.a = lerp(q.a ?? 0, clamp(1 - Math.abs(m - s.p.x) / 420, 0, 1), 0.05); if (q.a < 0.02) return; c.save(); c.globalAlpha = q.a * 0.75; c.fillStyle = css(mix(fog, pal[2], 0.42)); minaret(c, X, Y, 190, 8); c.globalAlpha = q.a * (ans ? 1 : (0.4 + 0.35 * Math.sin(T * 1.6)) * (0.4 + pu * 0.6)); lantern(c, X, Y - 150, ans ? 90 : 60, '255,226,160'); c.fillStyle = '#fff0c8'; c.fillRect(X - 1.6, Y - 153, 3.2, 6); c.restore(); });
    if (s.pro) evArka(this, c, T);
  }
  // Kuşağına asılı fener: sönük durur, kendi ışığı bölümünde eline alır
  front(c, t, ink, pal, T) {
    const s = this.s, G = this.girl, q = s.pro; if (!G.q || s.belly) return; if (q ? !q.fener : s.lamp || s.p.x > this.L.lamp.x || s.p.swim) return; const h = s.dead && G.rd ? [G.rd[2].x, G.rd[2].y - 2] : G.toWorld(s.p, q ? G.q.h2[0] + (q.gec ? 0 : 1) : -2.6, q ? G.q.h2[1] + 1 : G.q.hip + 1, q?.gec ? G.q.z2 : 0); if (s.p.state === 'hang' || (s.dead && !G.rd)) return;
    if (q) return fenerSalla(this, c, h[0], h[1], T); c.save(); c.translate(h[0], h[1]); c.scale(0.46, 0.46); c.fillStyle = c.strokeStyle = ink; c.lineWidth = 1; c.fillRect(-3.8, 0, 7.6, 1.6); c.fillStyle = 'rgba(255,204,130,0.34)'; c.fillRect(-2.8, 1.6, 5.6, 7); c.strokeRect(-3, 1.4, 6, 7.4); c.fillStyle = ink; c.fillRect(-4, 8.6, 8, 1.8); c.restore();
  }
  seeker(c, v, Y, hor, ink, T) {
    const s = this.s; if (s.p.x < 900 || s.pro) return; const near = clamp((s.finaleHeld || 0) / 6, 0, 1), k = near * near;
    const x = lerp(v.w * (0.86 + 0.05 * Math.sin(T * 0.05)), v.w * 0.66, k), y = lerp(v.h * hor - 4 - clamp((Y + v.h * 0.55) * 0.03, -40, 40), v.h * 0.5, k) + Math.sin(T * 0.7), z = 0.42 + k * 1.7;
    c.save(); c.globalAlpha = 0.85; lantern(c, x, y - 9 * z, 34 * z + 10 * this.dk, '255,214,140'); c.fillStyle = c.strokeStyle = css(ink, 0.75); c.beginPath(); c.moveTo(x - 24 * z, y - 3 * z); c.quadraticCurveTo(x, y + 9 * z, x + 24 * z, y - 4 * z); c.quadraticCurveTo(x, y + z, x - 24 * z, y - 3 * z); c.fill(); person(c, x - 6 * z, y + 2 * z, 24 * z, { sit: true, a1: [0.7, -0.2] }); c.strokeStyle = 'rgba(176,40,34,0.9)'; c.lineWidth = 2 * z; c.beginPath(); c.moveTo(x - 3.4 * z, y - 12.4 * z); c.quadraticCurveTo(x - 11 * z, y - (12 + Math.sin(T * 1.3)) * z, x - 17 * z, y - (8.5 + 1.6 * Math.sin(T * 1.1)) * z); c.stroke(); c.fillStyle = '#ffeec4'; c.fillRect(x - 1.2 * z, y - 11 * z, 2.6 * z, 4 * z); c.restore();
  }
  // Yıldız, ay, güneş: doğar, köprü kurar, batar
  heavens(c, v, pal, T) {
    if (this.dk > 0.004) { c.fillStyle = `rgba(3,6,9,${this.dk})`; c.fillRect(0, 0, v.w, v.h); }
    const { i, k } = this.s.skyPhase(); if (i < 0 || i > 2 || !this.skyOn) return;
    const x = v.w * (0.5 + k * 0.26), y = v.h * (0.7 - [0.42, 0.46, 0.5][i] * Math.sin(Math.PI * Math.min(1, k * 1.01)) ** (k < 0.5 ? 0.75 : 1.15)), a = clamp(k * 6, 0, 1) * clamp((1 - k) * 7, 0, 1), kiz = clamp((k - 0.5) * 2, 0, 1), col = ['220,234,255', '228,234,240', `255,${lerp(212, 128, kiz) | 0},${lerp(140, 66, kiz) | 0}`][i];
    if (i === 2) { const g = c.createLinearGradient(0, 0, 0, v.h); g.addColorStop(0, `rgba(${lerp(255, 120, kiz) | 0},${lerp(196, 50, kiz) | 0},${lerp(120, 60, kiz) | 0},${0.17 * a})`); g.addColorStop(0.7, `rgba(255,${lerp(206, 120, kiz) | 0},${lerp(140, 60, kiz) | 0},${0.27 * a * (1 - 0.5 * clamp((k - 0.8) * 5, 0, 1))})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); c.restore(); }
    c.save(); c.globalAlpha = a; lantern(c, x, y, [70, 150, lerp(210, 330, kiz)][i], col);
    if (i === 0) { c.strokeStyle = '#fff'; line(c, 0.9, x - 11, y, x + 11, y); line(c, 0.9, x, y - 11, x, y + 11); c.fillStyle = '#fff'; disc(c, x, y, 2.4); } else if (i === 1) { c.fillStyle = '#f2f5f4'; c.beginPath(); c.arc(x, y, 17, -1.9, 1.9); c.arc(x - 9, y, 14.5, 1.35, -1.35, true); c.closePath(); c.fill(); } else { c.fillStyle = `rgb(255,${lerp(241, 176, kiz) | 0},${lerp(207, 104, kiz) | 0})`; disc(c, x, y, lerp(38, 46, kiz)); }
    c.restore();
  }
  // Balığın karnı: iç içe üç karanlık
  bellyScene(cv, T) {
    const c = cv.getContext('2d', { alpha: false }), v = this.view(), s = this.s, b = s.belly, calm = clamp(b.still / 5, 0, 1), X = s.p.x - v.w / 2, Y = s.p.y - v.h * 0.55, pul = 1 + 0.03 * Math.sin(T * 1.7);
    c.setTransform(v.s, 0, 0, v.s, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#020304'; c.fillRect(0, 0, v.w, v.h);
    const cx = v.w / 2, cy = v.h * 0.5, lit = clamp(0.34 - b.strug * 0.035, 0.1, 0.34) + calm * 0.75;
    for (let i = 0; i < 3; i++) { const R = (250 - i * 62) * pul * (1 + calm * 0.35) + Math.sin(T * 1.1 + i * 2) * 5, g = c.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, `rgba(${120 + calm * 110},${74 + calm * 140},${66 + calm * 130},${lit * 0.55})`); g.addColorStop(0.8, `rgba(${70 + calm * 90},${30 + calm * 90},${30 + calm * 80},${lit * 0.4})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); }
    { const m = ease3(clamp((b.still - 2.4) / 2.8, 0, 1)), ax = v.w * 1.02, ay = v.h * 0.34; if (m > 0.01) { const h = v.h * 0.34 * m, g = c.createRadialGradient(ax, ay, 4, ax, ay, v.w * (0.3 + 0.62 * m)); g.addColorStop(0, `rgba(236,250,255,${0.95 * m})`); g.addColorStop(0.4, `rgba(150,214,226,${0.5 * m})`); g.addColorStop(1, 'rgba(90,160,180,0)'); c.fillStyle = g; c.fillRect(0, 0, v.w, v.h); c.fillStyle = '#030203'; for (const d of [-1, 1]) { const A = [v.w + 20, ay + d * (h + 10)], B = [v.w * 0.84, ay + d * (h * 0.95 + 10)], C = [v.w * 0.66, ay + d * (h * 0.2 + 26)], ks = d < 0 ? -20 : v.h + 20; c.beginPath(); c.moveTo(...A); c.quadraticCurveTo(...B, ...C); c.bezierCurveTo(v.w * 0.56, ay + d * (h * 0.1 + 60), v.w * 0.5, lerp(C[1], ks, 0.6), v.w * 0.36, ks); c.lineTo(v.w + 20, ks); c.fill(); for (let i = 1; i < 11; i++) { const u = i / 11 * 0.86, q = 1 - u, X9 = q * q * A[0] + 2 * u * q * B[0] + u * u * C[0], Y9 = q * q * A[1] + 2 * u * q * B[1] + u * u * C[1], l = (15 - i * 0.7) * (i % 2 ? 1 : 0.7); c.beginPath(); c.moveTo(X9 - 5, Y9 + d * 5); c.quadraticCurveTo(X9 - 2, Y9 - d * l * 0.5, X9 - 4, Y9 - d * l); c.quadraticCurveTo(X9 + 4, Y9 - d * l * 0.3, X9 + 5, Y9 + d * 5); c.fill(); } } } }
    c.save(); c.translate(cx, cy); c.rotate(-0.2 * calm + Math.sin(T * 0.8) * 0.03); c.translate(-cx, -cy); c.strokeStyle = '#030203'; c.lineCap = 'round';
    for (let i = -7; i <= 7; i++) { const x = cx + i * 58 * pul + Math.sin(T * 0.9 + i) * 3, sq = 1 + Math.abs(i) * 0.05; c.lineWidth = 15; c.beginPath(); c.moveTo(x, -20); c.bezierCurveTo(x - 46, v.h * 0.12 * sq, x - 40, v.h * 0.2, x - 8, v.h * 0.27 * sq); c.stroke(); c.beginPath(); c.moveTo(x, v.h + 20); c.bezierCurveTo(x - 40, v.h * 0.93, x - 34, v.h * 0.86, x - 6, v.h * (0.8 - 0.01 * Math.abs(i))); c.stroke(); } c.restore();
    c.setTransform(v.s, 0, 0, v.s, -X * v.s, -Y * v.s); c.translate(0, Math.sin(T * 0.9) * 5 - calm * 16); this.girl.draw(c, s, '#050405', '#b32a27', { d: [0.3, -0.9], c: `rgba(255,214,190,${0.3 + calm * 0.6})`, skin: '#2a1714', cloth: '#160d0c', far: '#120a0a' });
    this.hiss(c, s, T, [230, 200, 190]);
    if (calm > 0.05) { c.save(); c.globalAlpha = 0.55; lantern(c, s.p.x, s.p.y - 20, 40 + calm * 120, '255,244,222'); c.restore(); }
    for (const m of this.motes) { c.fillStyle = `rgba(255,236,210,${0.1 + calm * 0.5})`; disc(c, X + ((m.x * v.w + T * 4 * m.z) % v.w), Y + ((m.y * v.h + T * (5 + calm * 90) * m.z) % v.h + v.h) % v.h, m.r * 0.7); }
  }
  decor(c, d, t, T, back, pal) {
    const past = t === 'past', walk = T * 5, lit = '255,190,100';
    switch (d.kind) {
      case 'wreck': wreck(c, d.x, d.y); break;
      case 'kids': for (let i = 0; i < 3; i++) { const a = T * 0.9 + (i * TAU) / 3; person(c, d.x + Math.cos(a) * 46, d.y, 25 + i * 2, { skirt: i === 1, dir: -Math.sin(a) > 0 ? 1 : -1, walk: walk * 1.6 + i, a1: [0.7, -0.5 + Math.sin(T * 6 + i) * 0.3], a2: [-0.7, -0.4] }); } break;
      case 'washers': for (let i = 0; i < 3; i++) person(c, d.x + i * 44 - 40, d.y, 38, { skirt: true, sit: true, lean: 0.45 + Math.sin(T * 3 + i * 1.4) * 0.12, a1: [0.8, 0.5 + Math.sin(T * 3 + i * 1.4) * 0.2], a2: [0.6, 0.7], dir: i === 1 ? -1 : 1 }); break;
      case 'surveyor': { const x = d.x; line(c, 1.8, x, d.y - 34, x - 10, d.y); line(c, 1.8, x, d.y - 34, x + 10, d.y); line(c, 1.8, x, d.y - 34, x + 1, d.y); c.fillRect(x - 7, d.y - 41, 15, 7); person(c, x - 19, d.y, 43, { hat: true, lean: 0.24, a1: [0.8, -0.1], a2: [0.4, 0.8] }); person(c, x + 96, d.y, 43, { hat: true, dir: -1, a1: [0.5, -0.5] }); line(c, 2.4, x + 88, d.y, x + 88, d.y - 78); break; }
      case 'packers': person(c, d.x, d.y, 42, { hat: true, a1: [0.9, 0.2], a2: [0.7, 0.3], lean: 0.2 }); c.fillRect(d.x + 13, d.y - 32, 20, 14); person(c, d.x + 58, d.y, 39, { skirt: true, dir: -1, lean: 0.12 + Math.sin(T) * 0.04 }); person(c, d.x + 84, d.y, 24, { skirt: true, dir: -1 }); for (let i = 0; i < 4; i++) c.fillRect(d.x + 110 + i * 17, d.y - 14 - (i % 2) * 9, 15, 14 + (i % 2) * 9); break;
      case 'cart': cart(c, d.x, d.y, T); person(c, d.x + 138, d.y, 43, { hat: true, lean: 0.1 }); person(c, d.x - 66, d.y, 40, { skirt: true, lean: 0.2 }); break;
      case 'searchers': for (let i = 0; i < 3; i++) { const x = d.x - 60 + i * 56 + Math.sin(T * 0.4 + i) * 16, a = Math.sin(T * 1.6 + i) * 0.2; person(c, x, d.y, 42, { hat: i !== 1, skirt: i === 1, a1: [0.8, -0.3 + a], lean: 0.12 }); lantern(c, x + 14, d.y - 30 + a * 12, 60, lit); } break;
      case 'goat': if (this.s.finale || past || this.s.p.x > this.L.finale.x - 300) goat(c, d.x, d.y, T); break;
      case 'hoard': hoard(c, d.x, d.y, rng(d.x | 0)); break;
      case 'crowd': crowd(c, d.x, d.y, T); break;
      case 'arch': arches(c, d.x - 210, d.y, 420, 230, 3); break;
      case 'frame': frame(c, d.x, d.y, T); break;
      case 'tree': poplar(c, d.x, d.y, 230, rng(12), true); break;
      case 'house': house(c, d.x, d.y + 2, d.w, d.h, rng(d.x | 0), { half: true, win: (i, j) => (past ? `rgba(${lit},${0.55 + 0.2 * Math.sin(T * 2 + i + j * 2)})` : css(pal[1], 0.5)) }); if (!past) { c.fillStyle = css(pal[3], 0.4); c.fillRect(d.x + 4, d.y - d.h * 0.62, d.w - 8, 1.6); c.font = '600 11px "Alumni Sans",sans-serif'; c.fillText('525', d.x + 9, d.y - d.h * 0.62 - 4); } else { c.fillStyle = '#b32620'; c.globalAlpha = 0.75; c.font = '700 20px "Alumni Sans",sans-serif'; c.fillText('525', d.x + d.w - 40, d.y - 26); c.globalAlpha = 1; } c.fillStyle = c.strokeStyle = back; break;
      case 'excavator': excavator(c, d.x, d.y, T, 1.1); break;
      case 'crane': crane(c, d.x, d.y, 330); break;
      case 'pylon': pylon(c, d.x, d.y, 250); break;
      case 'siren': line(c, 3, d.x, d.y, d.x, d.y - 120); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(d.x, d.y - 122); c.lineTo(d.x + k * 20, d.y - 134); c.lineTo(d.x + k * 20, d.y - 110); c.fill(); } break;
    }
    c.fillStyle = c.strokeStyle = back;
  }

  solid(c, o, t, inkS, pal) { if (o.nur || o.damla !== undefined || o.yuz !== undefined) return;
    const past = t === 'past', r = rng((o.x | 0) + 7), { x, y, w, h } = o; c.fillStyle = c.strokeStyle = inkS;
    if (o.look === 'light') { // ışıktan köprü; güneşten sonra yalnız ince, sabit bir çizgi
      const { i, k } = this.s.skyPhase(), T = this.T, col = [[214, 230, 255], [226, 232, 240], [255, 214, 140], [255, 250, 236]][i] || [255, 255, 255], a = i === 3 ? 1 : clamp(k * 8, 0, 1) * (k > 0.72 ? 0.55 + 0.45 * Math.sin(T * 34) * (k - 0.6) : 1), hh = i === 3 ? 1.6 : 5 + i * 5;
      const g = c.createLinearGradient(0, y - 3, 0, y + hh * 5); g.addColorStop(0, css(col, 0.55 * a)); g.addColorStop(1, css(col, 0)); c.save(); c.globalCompositeOperation = 'lighter'; if (i < 3) { c.fillStyle = g; c.fillRect(x, y, w, hh * 5); } c.fillStyle = css(col, a); c.fillRect(x, y, w, i === 3 ? 1.5 : 2.2); c.restore(); c.fillStyle = c.strokeStyle = inkS; return;
    }
    if (o.look === 'lintel') { c.fillRect(x, y, w, h); c.fillRect(x - 9, y + h - 12, w + 18, 12); c.fillRect(x - 6, y, w + 12, 10); for (let q = y + 26; q < y + h - 20; q += 31) { c.fillStyle = css(pal[1], 0.07); c.fillRect(x + 2, q, w - 4, 1.4); c.fillStyle = inkS; } return; }
    if (o.look === 'tas') { tasCiz(this, c, o, inkS, pal, this.T); return; }
    if (o.look === 'orme') { duvarCiz(this, c, o, inkS, pal); return; }
    if (o.look === 'slate') { c.fillRect(x, y, w, h); return; }
    if (o.look === 'beam') { c.fillRect(x, y, w, h); for (const q of [x + 6, x + w - 14]) c.fillRect(q, y - 70, 8, 72); c.beginPath(); for (let q = x; q < x + w; q += 40) { c.moveTo(q, y); c.lineTo(q + 20, y - 24); c.lineTo(q + 40, y); } c.lineWidth = 2; c.stroke(); return; }
    if (o.look === 'block') { c.fillRect(x, y, w, h); c.fillRect(x - 3, y, w + 6, 6); return; }
    if (o.look === 'ledge2') { c.fillRect(x, y, w, h); for (let q = x + 20; q < x + w; q += 78) line(c, 2, q, y + h, q + 16, y + h + 20); return; }
    if (o.look === 'quay') { c.fillRect(x, y, w, h); for (let q = y + 14; q < y + h; q += 34) c.fillRect(x - 4, q, 6, 9); c.fillRect(x - 6, y - 5, w + 12, 8); return; }
    if (o.look === 'log') { c.beginPath(); c.roundRect(x, y, w, h + 3, 8); c.fill(); line(c, 3, x + w * 0.6, y + 3, x + w * 0.8, y - 13); c.fillStyle = css(pal[1], 0.13); disc(c, x + 5, y + h / 2, 3.5, 6); } else if (o.look === 'bridge' || o.look === 'plank') {
      c.fillRect(x - 2, y, w + 4, h);
      const n = Math.max(1, Math.round(w / 92)); // taş köprü kemerleri
      if (o.look === 'bridge') { c.beginPath(); c.rect(x - 2, y, w + 4, 90); for (let i = 0; i < n; i++) { const a = w / n, cx = x + a * (i + 0.5), rw = a * 0.42; c.moveTo(cx + rw, y + 90); c.lineTo(cx + rw, y + 52); c.quadraticCurveTo(cx + rw * 0.7, y + 24, cx, y + 13); c.quadraticCurveTo(cx - rw * 0.7, y + 24, cx - rw, y + 52); c.lineTo(cx - rw, y + 90); c.closePath(); } c.fill('evenodd'); c.save(); c.globalCompositeOperation = 'source-over'; c.restore(); for (let i = 1; i < n; i++) c.fillRect(x + (w / n) * i - 8, y, 16, 262); c.fillRect(x - 2, y, w + 4, h); for (let q = x; q < x + w; q += 24) c.fillRect(q, y - 9, 3, 9); c.fillRect(x - 2, y - 11, w + 4, 2.4); } else { for (let q = x + 8; q < x + w; q += 30) line(c, 2, q, y + 8, q + 6, y + 40); line(c, 1.4, x, y - 24, x + w / 2, y - 15, x + w, y - 24); for (const q of [x + 4, x + w - 4]) line(c, 2.4, q, y, q, y - 26); }
    } else if (o.look === 'stub') { c.beginPath(); const e = o.dir > 0; c.moveTo(e ? x : x + w, y); c.lineTo(e ? x + w : x, y); c.lineTo(e ? x + w - 7 : x + 7, y + 9); c.lineTo(e ? x + w * 0.75 : x + w * 0.25, y + 16); c.lineTo(e ? x + w * 0.4 : x + w * 0.6, y + 40); c.lineTo(e ? x : x + w, y + 78); c.fill(); line(c, 1.5, e ? x + w - 4 : x + 4, y + 5, e ? x + w + 13 : x - 13, y + 11); line(c, 1.3, e ? x + w - 6 : x + 6, y + 9, e ? x + w + 9 : x - 9, y + 21); } else if (o.look === 'pier') { c.fillRect(x, y, w, h); c.fillRect(x - 5, y, w + 10, 8); c.fillRect(x - 7, y + h - 40, w + 14, 44); } else if (o.look === 'pole') { c.fillRect(x - 4, y + 1, w + 8, 7); for (let q = x + 26; q < x + w; q += 52) line(c, 1.8, q, y + 7, q + 3, y + 22 + r() * 14); line(c, 2.5, x + w * 0.4, y + 3, x + w * 0.4 + 9, y - 22); line(c, 1.8, x + w * 0.4 - 3, y - 14, x + w * 0.4 + 20, y - 20); } else if (o.look === 'roof') {
      c.fillRect(x + 4, y, w - 8, h + 10); c.fillRect(x, y, w, 7); if (r() > 0.5) c.fillRect(x + w * 0.25, y - 1, 3, 1);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const wx = x + w * (0.27 + i * 0.4) - 5, wy = y + 40 + j * 82; c.fillStyle = past ? `rgba(255,190,100,${r() > 0.35 ? 0.62 : 0.08})` : css(pal[4], 0.55); c.beginPath(); c.moveTo(wx, wy + 24); c.lineTo(wx, wy + 6); c.arc(wx + 6, wy + 6, 6, Math.PI, 0); c.lineTo(wx + 12, wy + 24); c.fill(); } c.fillStyle = inkS;
    } else if (o.look === 'plant') {
      c.fillStyle = css(mix(pal[1], pal[2], 0.45), 0.8); c.fillRect(x, y + h, w, 78); c.fillStyle = css(mix(pal[1], pal[2], 0.7)); for (let q = x + 10; q < x + w; q += 62) c.fillRect(q, y + h, 5, 78);
      for (const q of [x + 25, x + 320, x + 630, x + 935]) lantern(c, q, y + h + 14, 96, past ? '255,170,90' : '205,222,214');
      c.fillStyle = inkS; c.fillRect(x, y, w, h); for (let q = x + 30; q < x + w - 30; q += 74) { c.fillStyle = past ? 'rgba(255,150,80,.5)' : css(pal[1], 0.2); c.fillRect(q, y + 44, 42, 30); c.fillStyle = inkS; line(c, 2, q + 21, y + 44, q + 21, y + 74); line(c, 2, q, y + 59, q + 42, y + 59); }
      c.fillRect(x + 80, y - 120, 30, 122); c.fillRect(x + 150, y - 90, 24, 92); c.beginPath(); for (let q = x + 260; q < x + w - 40; q += 110) { c.moveTo(q, y + 1); c.lineTo(q, y - 34); c.lineTo(q + 110, y + 1); } c.fill();
      if (past) for (let i = 0; i < 6; i++) { const k = (this.T * 0.12 + i / 6) % 1; c.fillStyle = css(mix(pal[1], pal[2], 0.55), 0.4 * (1 - k)); disc(c, x + 95 - k * 130, y - 122 - k * 120, 12 + k * 40); }
    } else if (o.look === 'silt') { c.beginPath(); c.moveTo(x - 9, y + h + 2); for (let q = 0; q <= 14; q++) c.lineTo(x + (w * q) / 14, y - 1 + (q === 0 || q === 14 ? 34 : r() * 5)); c.lineTo(x + w + 9, y + h + 2); c.fill(); } else if (o.look === 'tower') { c.fillRect(x, y, w, h); } else if (o.look === 'ledge') { c.fillRect(x, y, w, h); const m = groundY(this.L.pts, x - 3) < y ? -1 : 1; c.beginPath(); if (m > 0) { c.moveTo(x + w, y + h); c.lineTo(x + w, y + h + 26); c.lineTo(x + w * 0.3, y + h); } else { c.moveTo(x, y + h); c.lineTo(x, y + h + 26); c.lineTo(x + w * 0.7, y + h); } c.fill(); } else c.fillRect(x, y, w, h);
    c.fillStyle = c.strokeStyle = inkS;
  }
  // Levhalar, kapılar, teraziler, bantlar, taşlar
  devices(c, x0, x1, t, ink, pal, T) {
    const s = this.s, past = t === 'past', [, fog, , sun] = pal, see = (o, w = o.w || 0) => o.x < x1 + 60 && o.x + w > x0 - 60;
    for (const q of s.scales) if (see(q.A, 230)) {
      const mx = (q.A.x + q.B.x + q.B.w) / 2, ty = q.y - 236, tilt = q.d / q.range * 17; c.strokeStyle = c.fillStyle = ink; line(c, 6, mx, ty - 60, mx, ty + 6); line(c, 5, q.A.x + 39, ty + tilt, mx, ty, q.B.x + 39, ty - tilt); disc(c, mx, ty, 9); disc(c, mx, ty - 62, 5);
      for (const [o, d] of [[q.A, tilt], [q.B, -tilt]]) { const cx = o.x + o.w / 2; line(c, 1.5, o.x + 5, o.y, cx, ty + d, o.x + o.w - 5, o.y); c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + o.w, o.y); c.quadraticCurveTo(cx, o.y + 24, o.x, o.y); c.fill(); c.fillStyle = css(sun, 0.35); c.fillRect(o.x + 2, o.y, o.w - 4, 1.2); c.fillStyle = ink; }
    }
    for (const g of s.gates) if (see(g)) {
      c.strokeStyle = c.fillStyle = ink; c.save(); c.beginPath(); c.rect(g.x - 4, g.y - 4, g.w + 8, g.full + 6); c.clip(); const kp = kapiYeri(g, T), yy = kp.y; c.translate(kp.dx, 0); const st = [0, 0, 1, 0, 2, 1, 0, 0, 2, 1][Math.max(0, this.L.chapters.filter((q) => q.x <= g.x).length - 1)]; if (st === 2) { c.fillRect(g.x + 2, yy, g.w - 4, g.full); c.strokeStyle = css(sun, 0.2); c.lineWidth = 0.9; c.beginPath(); c.moveTo(g.x + 3, yy + 8); c.lineTo(g.x + 9, yy + 25); c.lineTo(g.x + 6, yy + 38); c.moveTo(g.x + g.w - 4, yy + 44); c.lineTo(g.x + g.w - 11, yy + 58); c.lineTo(g.x + g.w - 8, yy + 70); c.stroke(); } else if (st === 1) { for (let i = 0; i < 3; i++) c.fillRect(g.x + 1.5 + i * 8, yy + (i % 2) * 2, 7.2, g.full - 1 - (i % 2) * 3); c.fillRect(g.x - 2, yy + 16, g.w + 4, 5); c.fillRect(g.x - 2, yy + 54, g.w + 4, 5); c.strokeStyle = css(sun, 0.22); c.lineWidth = 0.8; c.beginPath(); for (const i of [1, 2]) { c.moveTo(g.x + i * 8 + 1, yy + 3); c.lineTo(g.x + i * 8 + 1, yy + g.full - 4); } c.stroke(); } if (!st) {  for (let i = 0; i < 4; i++) c.fillRect(g.x + 1 + i * 7, yy, 3.4, g.full - 3); for (let i = 0; i < 4; i++) c.fillRect(g.x - 1, yy + 8 + i * 19, g.w + 2, 4); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(g.x + i * 7, yy + g.full - 4); c.lineTo(g.x + 2.7 + i * 7, yy + g.full + 1); c.lineTo(g.x + 5.4 + i * 7, yy + g.full - 4); c.fill(); } } c.restore();
      carkCiz(c, g, ink, sun); g.ids.forEach((id, i) => { const on = s.signals[id] || s.flags[id], lx = g.x + g.w / 2 + (i - (g.ids.length - 1) / 2) * 15, ly = g.y - 26; if (on) lantern(c, lx, ly, 26, '255,206,120'); c.fillStyle = on ? '#ffe3a0' : css(fog, 0.28); disc(c, lx, ly, 3.4); c.fillStyle = ink; });
    }
    for (const o of this.L.plates) if (see(o)) {
      const on = s.signals[o.id], here = !o.t || (o.t === 'past') === past; c.save(); if (!here) { c.globalAlpha = 0.45; c.strokeStyle = css(sun, 0.7); c.setLineDash([3, 4]); c.lineWidth = 1; c.strokeRect(o.x, o.y - 3, o.w, 3); c.restore(); continue; }
      const by = o.y - 7 + 5.2 * (o.bs ?? (on ? 1 : 0)), is = o.isi ?? (on ? 1 : 0); c.fillStyle = ink; c.fillRect(o.x - 6, o.y - 2, o.w + 12, 5); c.fillRect(o.x, by, o.w, o.y + 3 - by); c.fillStyle = css(sun, 0.2); c.fillRect(o.x - 0.6, by + 1, 0.8, o.y - by); c.fillRect(o.x + o.w - 0.2, by + 1, 0.8, o.y - by); c.fillStyle = css(sun, 0.55 * (1 - is)); c.fillRect(o.x + 2, by - 0.2, o.w - 4, 1.3); if (is > 0.02) { c.fillStyle = `rgba(255,217,138,${is})`; c.fillRect(o.x + 2, by - 0.2, o.w - 4, 1.4); lantern(c, o.x + o.w / 2, o.y - 3, o.w * 0.7 * is, '255,206,120'); }
      const nd = o.greed ? (s.greed[o.id]?.need ?? 1) : o.need > 1 ? o.need : 0; const wn = s.wt?.[o.id] || 0; for (let i = 0; i < nd; i++) { c.fillStyle = i < wn ? '#ffd98a' : css(sun, 0.42); if (i < wn) lantern(c, o.x + o.w / 2 + (i - (nd - 1) / 2) * 10, o.y + 9, 11, '255,206,120'); c.fillStyle = i < wn ? '#ffd98a' : css(sun, 0.42); disc(c, o.x + o.w / 2 + (i - (nd - 1) / 2) * 10, o.y + 9, o.greed ? 2.8 : 2.1); } c.restore();
    }
    nabizCiz(this, c); c.fillStyle = c.strokeStyle = ink;
  }
  // Yalancı zemin nefes tutunca kalkar, karınca yolundaki kabuk ise ancak basınca çöker
  ortu(f, t) { const p = this.s.p; return (t !== 'past' || f.her) && !(f.kind === 'floor' && p.x > f.x0 - 5 && p.x < f.x1 + 5 && p.y > f.y + 2.5 && p.y < f.y + 260); }
  // Olmayan uçurum, olmayan zemin, çatlayan taş ve üstüne inen kaya
  trials(c, x0, x1, ink, pal, T, t) {
    const s = this.s, [, fog, inkc, sun] = pal, see = (a, b) => a < x1 + 40 && b > x0 - 40;
    for (const f of this.L.fakes) if (this.ortu(f, t) && see(f.x0, f.x1)) { // nefesini tutan, zemini olduğu gibi görür
      if (f.kind === 'floor') { c.fillStyle = ink; c.fillRect(f.x0 - 3, f.y, f.x1 - f.x0 + 6, 900); c.strokeStyle = css(sun, 0.12); c.lineWidth = 0.9; c.beginPath(); c.moveTo(f.x0, f.y); c.lineTo(f.x1, f.y); c.stroke(); } else {
        const g = c.createLinearGradient(0, f.y, 0, f.y + 240); g.addColorStop(0, css(mix(fog, inkc, 0.1))); g.addColorStop(1, css(mix(fog, inkc, 0.62))); c.fillStyle = g; c.fillRect(f.x0, f.y - 1, f.x1 - f.x0, 900); const r = rng(f.x0 | 0); c.fillStyle = ink; for (let y = f.y + 4; y < f.y + 260; y += 9 + r() * 9) { c.fillRect(f.x0, y, 1 + r() * 4, 7); c.fillRect(f.x1 - 1 - r() * 4, y, 5, 7); } c.beginPath(); for (let x = f.x0 + 5; x < f.x1; x += 10 + r() * 6) { c.moveTo(x - 2.4, f.y + 262); c.lineTo(x, f.y + 226 - r() * 18); c.lineTo(x + 2.4, f.y + 262); } c.fill(); c.fillRect(f.x0, f.y + 258, f.x1 - f.x0, 700);
      }
    }
    for (const q of s.slabs) if (see(q.x - 60, q.x + q.w + 60)) { if (q.kok) this.kokler(c, q, ink, sun, T);
      const k = q.age / q.hold, sh = q.age && !q.gone ? Math.sin(T * 60) * k * 1.4 : 0; c.fillStyle = ink;
      if (!q.gone) { const sg = q.sg || 0, m = clamp(((q.sx ?? q.x + q.w / 2) - q.x) / q.w, 0.15, 0.85), eg = (u) => q.y + k * 1.5 + sg * (u < m ? 1 - ((m - u) / m) ** 2 : 1 - ((u - m) / (1 - m)) ** 2); c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(q.x + sh + q.w * i / 12, eg(i / 12)); for (let i = 12; i >= 0; i--) c.lineTo(q.x + sh + q.w * i / 12, eg(i / 12) + q.h); c.fill(); if (q.age) { const r = rng(q.x | 0); c.strokeStyle = css(sun, 0.25 + 0.5 * k); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 5; i++) { let x = q.x + r() * q.w, y = q.y; c.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (r() - 0.5) * 14 * k; y += q.h / 3; c.lineTo(x, y); } } c.stroke(); } } else if (q.gone < 1.6) { const n = Math.max(2, Math.round(q.w / 22)), r = rng(q.x | 0); for (let i = 0; i < n; i++) { const t = q.gone, x = q.x + (i + 0.5) * (q.w / n), y = q.y + 490 * t * t * (0.8 + r() * 0.4); c.save(); c.translate(x, y + 6); c.rotate(t * (r() - 0.5) * 7); c.fillRect(-q.w / n / 2, -6, q.w / n - 2, 12); c.restore(); } }
    }
    for (const d of s.dooms) if (see(d.x0, d.x1)) { // kaya zaten defalarca inmiştir: izleri zeminde durur
      c.fillStyle = ink; const w = d.x1 - d.x0; c.fillRect(d.x0, d.cy - 300, w, 300); c.strokeStyle = ink; for (const k of [0.12, 0.88]) line(c, 5, d.x0 + w * k, d.cy - 300, d.x0 + w * k, d.cy - 900); c.fillStyle = css(sun, 0.16); for (let i = 0; i < 9; i++) c.fillRect(d.x0 + 14 + i * (w / 9), d.cy - 3, w / 9 - 18, 1.3); if (!d.on) { const r = rng(d.x0 | 0); c.strokeStyle = css(sun, 0.3); c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 16; i++) { const x = d.x0 + 20 + r() * (w - 40); c.moveTo(x, d.y + 1); c.lineTo(x + (r() - 0.5) * 24, d.y + 5 + r() * 9); } c.stroke(); }
    }
  }
  // Zemini altından tutan kökler: baştan beri oradadır. Taş çatlayınca gerilir, taşır, indirir
  kokler(c, q, ink, sun, T) {
    const y0 = q.y0 ?? q.y, L = q.x, S = q.x + q.w, y = q.y + q.h, t = q.in || 0, ge = clamp((q.y - y0) / 40, 0, 1), sal = Math.sin(T * 0.9) * (1 - ge) * 2, tit = t > 0.3 && t < 2.6 ? Math.sin(T * 47) * 0.7 * (1 - t / 2.8) : 0; c.save(); c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round';
    const kok = (ax, ay, u, w, d, i) => { const bx = L + q.w * u, sark = (1 - ge) * (16 + i * 3), kv = 5 + (i % 3) * 5; c.fillStyle = ink; const P = [[ax - d * 8, ay - 5], [ax + d * 3, ay + 4], [lerp(ax, bx, 0.3) - d * kv * (1 - ge * 0.5), lerp(ay, y, 0.42) + sark * 0.6], [lerp(ax, bx, 0.66) + d * kv * 0.4, lerp(ay, y, 0.86) + sark + tit], [bx, y + 5 + sark * 0.8 + tit], [bx + d * 24, y + 2.4 + sark * 0.4], [bx + d * 50, y + 0.4 + sark * 0.2]], at = dal(c, P, w, 0.9, 1, i * 2.3, 0.2);
      c.strokeStyle = css(sun, 0.26); c.lineWidth = 0.8; c.beginPath(); for (let k = 2; k < 22; k++) { const a = at(k / 26); c[k > 2 ? 'lineTo' : 'moveTo'](a[0], a[1] - w * 0.55 * (1 - k / 30)); } c.stroke(); for (let k = 0; k < 5; k++) { const a = at(0.2 + k * 0.13), g2 = k % 2 ? 1 : -1; c.fillStyle = ink; dal(c, [a, [a[0] + g2 * 5, a[1] + 8], [a[0] + g2 * 3 + Math.sin(T * 1.1 + k + i) * 2.4, a[1] + 16 + (k * 7) % 11]], 1.4, 0.35, 1, k, 0.1); } };
    [[L - 3, y0 + 20, 0.2, 6.4, 1], [L - 3, y0 + 48, 0.42, 4.6, 1], [L - 3, y0 + 34, 0.62, 3.4, 1], [S + 8, y0 + 17, 0.82, 6, -1], [S + 40, y0 + 17, 0.55, 4.2, -1], [S + 74, y0 + 17, 0.32, 3.2, -1]].forEach(([a, b, u, w, d], i) => kok(a, b, u, w, d, i)); c.restore();
  }
  // Kuyu: ağaç, meyveler, zincir, iki fare; bugün aşağıda ağız, geçmişte kapı
  wellBack(c, x0, x1, t, ink, pal, T) {
    const k = this.L.well, s = this.s, w = s.well; if (k.x < x0 - 300 || k.x > x1 + 300) return; const [, fog, inkc, sun] = pal, past = t === 'past';
    let g = c.createLinearGradient(0, k.y, 0, k.floor); g.addColorStop(0, css(mix(fog, inkc, 0.45))); g.addColorStop(1, css(mix(fog, inkc, past ? 0.15 : 0.93))); c.fillStyle = g; c.fillRect(k.x - 80, k.y, 160, k.floor - k.y + 2);
    if (past) { // bahçeye açılan kapı
      lantern(c, k.x + 84, k.floor - 40, 190, '255,232,170'); c.fillStyle = c.strokeStyle = css(mix(fog, inkc, 0.55)); for (let i = 0; i < 4; i++) poplar(c, k.x + 130 + i * 74, k.floor, 96 + (i * 37) % 60, rng(i + 3)); arches(c, k.x + 20, k.floor, 120, 104, 1);
    } else { // bekleyen ağız
      const op = s.dead && s.cause === 'maw' ? 1.6 : 0.5 + 0.5 * Math.sin(T * 1.1), y = k.floor; g = c.createRadialGradient(k.x, y - 4, 4, k.x, y - 4, 92); g.addColorStop(0, `rgba(176,42,30,${0.62 + op * 0.2})`); g.addColorStop(1, 'rgba(60,10,8,0)'); c.fillStyle = g; c.fillRect(k.x - 80, y - 90, 160, 92); c.fillStyle = '#020202'; c.beginPath(); for (let i = -5; i <= 5; i++) { const x = k.x + i * 14.4, h = 30 + op * 12 - Math.abs(i) * 1.5; c.moveTo(x - 7, y + 1); c.quadraticCurveTo(x - 1, y - h * 0.5, x + (i < 0 ? 4 : -4), y - h); c.quadraticCurveTo(x + 4, y - h * 0.5, x + 7, y + 1); } c.fill();
    }
    c.strokeStyle = c.fillStyle = ink; c.lineCap = 'round'; // duvardan çıkan ağaç ve meyveler
    line(c, 9, k.x + 82, k.y + 40, k.x + 44, k.y + 30, k.x + 4, k.y + 16); line(c, 5, k.x + 44, k.y + 30, k.x + 30, k.y - 6, k.x + 40, k.y - 34); line(c, 4, k.x + 18, k.y + 20, k.x - 22, k.y - 4, k.x - 48, k.y - 6); line(c, 3, k.x - 6, k.y + 6, k.x - 20, k.y + 26);
    for (const [x, y] of [[-48, 3], [-20, 34], [40, -24], [31, 2], [58, 44], [-30, 4]]) { line(c, 1, k.x + x, k.y + y - 8, k.x + x, k.y + y); this.gem(c, k.x + x, k.y + y + 3, x * 3, T, 0.95); }
    c.fillStyle = c.strokeStyle = ink; if (w.st < 2) { const n = Math.round((k.grab - k.y - 16) / 7); c.lineWidth = 1.6; for (let i = 0; i <= n; i++) { c.beginPath(); c.ellipse(k.x + Math.sin(T * 1.4) * i * 0.18, k.y + 18 + i * 7, i % 2 ? 1.1 : 2.4, 4, 0, 0, TAU); c.stroke(); } }
    [[-13, '#050505'], [13, '#e9e6da']].forEach(([dx, col], i) => { // gece ve gündüz
      const on = Math.sin(T * 6 + i * Math.PI) > 0 ? 1 : 0, x = k.x + dx * (0.72 + on * 0.1), y = k.y + 12 - i * 2; c.fillStyle = c.strokeStyle = col; disc(c, x, y, 5.6, 3.5); disc(c, x - Math.sign(dx) * 5.4, y + on, 2.7); disc(c, x - Math.sign(dx) * 4.4, y - 2.6 + on, 1.5); line(c, 1, x + Math.sign(dx) * 5, y, x + Math.sign(dx) * 14, y - 3 + Math.sin(T * 3 + i) * 2); });
  }
  // Avcı: uyur, uyanır, atılır, yakalanır, yorulur
  hunterDraw(c, x0, x1, ink, pal, T, h) {
    if (!h || !h.hv || h.x < x0 - 200 || h.x > x1 + 200) return; const e = this.eks?.h === h ? this.eks : null; this.postu(c, h.hv, e ? e.x : h.x, h.y - (e ? 0 : h.hz || 0), h.f * (h.cev ? Math.max(0.34, Math.abs(1 - 2 * h.cev)) : 1), ink, pal, T, h.yat > 0.6 && !(h.duy > 0.3) ? 0 : 1);
    if (!e && h.hz > 1) { c.save(); c.globalAlpha *= 0.5 * (1 - h.hz / 44); c.fillStyle = ink; c.beginPath(); c.ellipse(h.x, h.y - 0.6, 46 - h.hz * 0.4, 2.4, 0, 0, TAU); c.fill(); c.restore(); }
    if (h.yor > 0.4 && h.st === 'av' && Math.random() < 0.09 * h.yor) this.burst('breath', h.x + h.f * 66, h.y - 52, 2, { v: 22, r: 0.8, life: 0.9 });
    if (h.yat > 0.8 && Math.random() < 0.02) this.burst('breath', h.x + h.f * 62, h.y - 14, 2, { v: 8, r: 0.6, life: 1.4 });
  }
  wellFront(c, x0, x1, t, ink, pal, T) {
    const k = this.L.well, w = this.s.well; if (!w.on || !this.kov || w.x < x0 - 200 || w.x > x1 + 200) return; const e = this.eks?.kov ? this.eks : null; this.postu(c, this.kov, e ? e.x : w.x, k.y, 1, ink, pal, T, 1);
  }
  postu(c, hv, x, y, f, ink, pal, T, goz = 1) { hayvanCiz(c, hv, x, y, f, { ink, uzak: css(mix(pal[2], pal[1], 0.09)), isik: css(mix(pal[2], pal[3], 0.34)), yon: this.sunX !== undefined ? Math.sign(this.sunX - x) : 1, olcek: hv.tur === 'aslan' ? 1.12 : 1, goz: goz && Math.sin(T * 0.9) > -0.96 ? css(pal[3], 0.85) : null }); }
  beast(c, x, y, T, ink, eye, run, jaw = 0, pitch = 0) { const h = (this.serbest ||= new Hayvan('sirtlan')), dt = clamp(T - (this.serT ?? T), 0, 0.05); this.serT = T; h.adim(0, 1, { v: run ? 34 : 0, cene: jaw > 0.2 ? jaw : 0, bas: -pitch, dt }); hayvanCiz(c, h, x, y, 1, { ink, goz: eye }); }
  // Hayvanların bedeni: sokulur, çöker, son adımda sıçrar. Yürüyüş gerçek yoldan hesaplanır, ayak kaymaz
  hayvanlar(dt, T) {
    const s = this.s, p = s.p; if (!s.dead) this.eks = null; const e = this.eks;
    for (const h of s.hunters) {
      const hv = (h.hv ||= new Hayvan('sirtlan')); if (h.yat === undefined) h.yat = h.st === 'uyku' ? 1 : 0; const lie = (h.st === 'uyku' && (h.duy || 0) < 0.75) || (h.st === 'kapan' && h.t > 3) || (h.st === 'ozgur' && h.t < 1.4); h.yat = lerp(h.yat, lie ? 1 - 0.3 * (h.duy || 0) : 0, 1 - Math.exp(-dt * (lie ? 3 : 7))); if (Math.abs(h.x - p.x) > 1600) continue;
      if (e?.h === h) { hv.adim(e.x, h.f, { ...e, yat: 0, dt }); continue; }
      const d = (p.x - h.x) * h.f, near = h.st === 'av' && Math.abs(p.y - h.y) < 40 && d > 0, ger = h.at && h.at < 0.2 ? ease3(h.at / 0.2) : 0, sic = h.at > 0.2 ? Math.sin(clamp((h.at - 0.2) / 0.46, 0, 1) * Math.PI) ** 0.6 : 0, pant = (h.yor || 0) * Math.sin(T * 15), tut = h.st === 'kapan' && h.t < 3 ? 1 - h.t / 3.4 : 0;
      h.sic = lerp(h.sic || 0, sic, 1 - Math.exp(-dt * 22)); hv.adim(h.x, h.f, { dt, yat: h.yat, sic: h.sic, cok: h.st === 'uyan' ? 0.55 : ger ? ger : h.top ? 0.6 * (h.top / 0.42) : h.kay ? 0.42 : near ? clamp((260 - d) / 120, 0, 1) * 0.3 * (1 - h.sic) + 0.06 * pant : 0.05 * pant, bas: h.st === 'uyku' ? -0.75 * (h.duy || 0) + 0.1 : ger ? 0.55 * ger : h.kay ? -0.3 : h.st === 'uyan' ? -0.1 : h.st === 'don' ? 0.55 : tut ? Math.sin(T * 9) * 0.5 : near ? 0.3 : 0.1, sar: tut ? Math.sin(T * 13) * 0.22 * tut : 0, cene: tut ? 0.35 + 0.3 * Math.sin(T * 11) : h.st === 'uyan' ? 0.5 : ger ? 0.3 : 0.12 + h.sic * 0.85 + (h.yor || 0) * (0.22 + 0.08 * Math.sin(T * 15)) });
      if (h.kay && Math.random() < dt * 60) this.burst('dust', h.x + h.f * 34, h.y, 1, { v: 40, r: 2.4, w: 26, spread: 2.6 });
    }
    const w = s.well; if (!w.on) this.kov = null; else { const hv = (this.kov ||= new Hayvan('aslan')); if (e?.kov) hv.adim(e.x, 1, { ...e, dt }); else { const d = p.x - w.x, stop = w.st || p.y > this.L.well.y + 20; hv.adim(w.x, 1, { dt, sic: stop ? 0 : ease3(clamp((112 - d) / 60, 0, 1)), cok: stop ? 0.35 : 0, bas: stop ? 0.75 : 0.12, cene: stop ? 0.3 + 0.25 * Math.max(0, Math.sin(T * 1.3)) : 0.2 + 0.12 * Math.sin(T * 8) }); } }
  }
  // Ölüm anı: tehlike kızı gerçekten yakalar. Beden pinlerle ona bağlanır, gerisi fiziktir.
  deathScene(dt, T) {
    const s = this.s, p = s.p, G = this.girl, u = s.dead; if (!u) { this.ks = null; return; }
    if (!this.ks) { this.ks = { x: p.x, y: p.y, f: Math.sign(G.face || 1), fired: 0 }; const k = this.ks; if (s.cause === 'fish') { k.lur = !s.fish.on; k.dir = k.lur ? (this.ld || 1) : 1; k.wy = k.lur ? this.L.lurker.y : this.L.chase.y; k.sx = k.lur ? s.lurkX : s.fish.x; k.sy = k.lur ? k.wy + 40 : k.wy; } if (s.cause === 'beast') { const h = s.hunter; k.hunt = !!h && p.x > h.x0 - 80 && p.x < h.x1 + 80 && Math.abs(p.y - h.y) < 80; k.lamp = !s.well.on && !k.hunt; k.d = k.hunt ? h.f : 1; k.gy = k.hunt ? h.y : this.L.well.y; } }
    const k = this.ks, at = (t, f) => { if (u > t && k.fired < t) { k.fired = t; f(); } }, mv = (o, x, y, a = 1) => { o.x = lerp(o.x, x, a); o.y = lerp(o.y, y, a); };
    if (!G.rd && G.q && s.cause === 'drown' && u > 1.15) G.ragdoll(s, 0, 10); if (!G.rd && G.q && s.cause === 'vex' && u > 1.7) G.ragdoll(s, 30, 0);
    if (s.cause === 'fish') { // sıçrar, kapar, çırpar, dibe çeker
      const a = ease3(clamp(u / 0.2, 0, 1)), d = Math.max(0, u - 0.52), th = u > 0.2 && u < 1.5 ? Math.sin(u * 30) * 7 * (1 - u / 1.6) : 0; k.mx = lerp(k.sx + k.dir * 40, k.x, a) + k.dir * d * 46 + th; k.my = lerp(k.sy, k.y - 16, a) - Math.sin(clamp((u - 0.12) / 0.5, 0, 1) * Math.PI) * 26 + d ** 1.5 * 150; k.jaw = u < 0.2 ? 0.4 + a * 1.1 : Math.max(0.18, 0.5 - (u - 0.2) * 3); k.rot = u < 0.5 ? -0.5 * a : lerp(-0.5, 0.75, clamp((u - 0.5) / 0.5, 0, 1));
      { const g = groundY(this.L.pts, k.mx) - 20; if (k.lur && k.my > g) { k.my = g; k.rot = Math.min(k.rot, 0.12); k.mx += k.dir * d * 60; } }
      if (u > 0.17) { G.nofloor = !k.lur; G.pin = (P) => { mv(P[2], k.mx, k.my, 0.9); mv(P[1], k.mx - k.dir * 5, k.my - 6, 0.5); }; }
      at(0.14, () => { this.burst('drop', k.x, k.wy, 46, { v: 300, w: 80, r: 2.6 }); this.poke(k.x, 420, 6); this.shake = 9; this.onHit?.('bite'); }); at(0.72, () => { this.burst('drop', k.mx, k.wy, 40, { v: 230, w: 90, r: 2.4 }); this.poke(k.mx, 520, 7); this.shake = 6; this.onHit?.('dive'); }); if (u > 0.9 && u < 2.2 && Math.random() < dt * 30) this.burst('bubble', k.mx + (Math.random() - 0.5) * 50, k.wy + 40, 1, { v: 10, r: 1.8, life: 1.6, w: 30 });
    } else if (s.cause === 'beast' && !k.lamp) { // çarpar, yere serer, gövdesinden kavrar, silkeler, ağzında götürür
      const d = k.d, h = k.hunt ? s.hunter : null, hv = h ? h.hv : this.kov, P = G.rd; if (hv && P) {
        const e = (this.eks ||= { h, kov: !h, x: h ? h.x : s.well.x, vx: Math.max(150, Math.abs(h ? h.v : 190)) * d, sic: h ? h.sic || 0 : 0.9, sar: 0, bas: 0, cene: 0.9, cok: 0 }), S = h ? 1 : 1.12, tx = lerp(P[1].x, P[2].x, 0.42), ty = lerp(P[1].y, P[2].y, 0.42);
        const m = hv.agiz(e.x, k.gy, d, S), lim = h ? [h.x0 - 30, h.x1 + 30] : [-1e9, this.L.well.x - 92];
        if (u < 0.6) { // gövdesinin ağırlığıyla bindirir, birlikte kayarlar
          e.sic = Math.max(0, e.sic - dt * 4.6); e.egik = ease3(clamp((u - 0.1) / 0.3, 0, 1)); e.bas = lerp(0.3, 1.35, ease3(clamp((u - 0.06) / 0.34, 0, 1))); e.cene = u < 0.4 ? 0.95 : lerp(0.95, 0.26, clamp((u - 0.4) / 0.1, 0, 1)); const want = clamp((tx - (m[0] - e.x) - e.x) * 9, -260, 260); e.vx = lerp(e.vx, u < 0.12 ? e.vx : want, 1 - Math.exp(-dt * 12)); e.v = undefined;
        } else if (u < 1.5) { e.vx = lerp(e.vx, 0, 1 - Math.exp(-dt * 10)); const q = ease3(clamp((u - 0.6) / 0.42, 0, 1)), z = clamp((u - 0.78) / 0.1, 0, 1) * clamp((1.45 - u) / 0.3, 0, 1); e.egik = 1 - q; e.bas = lerp(1.35, 0.62, q) + Math.sin((u - 0.78) * 25) * 0.32 * z; e.sar = Math.sin((u - 0.78) * 25 - 0.8) * 0.3 * z; e.cene = 0.24; }
        else { const q = ease3(clamp((u - 1.5) / 0.5, 0, 1)); e.vx = lerp(e.vx, 58 * d, 1 - Math.exp(-dt * 4)); e.bas = lerp(0.62, 0.8, q); e.sar = 0; e.egik = 0; }
        e.x = clamp(e.x + e.vx * dt, ...lim);
        if (u > 0.44) { k.gr ??= 0; k.gr = Math.min(1, k.gr + dt * 9); k.ag = m; G.nofloor = true; G.pin = (P) => { for (const o of P) if (o.y > k.gy - 2) { o.y = k.gy - 2; o.px = lerp(o.px, o.x, 0.2); } const X = lerp(P[1].x, P[2].x, 0.42), Y = lerp(P[1].y, P[2].y, 0.42), M = k.ag, a = k.gr * 0.85, dx = (M[0] - X) * a, dy = (M[1] - Y) * a; for (const i of [1, 2]) { P[i].x += dx; P[i].y += dy; } }; }
        at(0.03, () => { this.shake = 11; for (const [i, o] of P.entries()) { const t = i < 2 ? 1 : i < 7 ? 0.85 : 0.35; o.px = o.x - d * 255 * t / 120; o.py = o.y + (i < 7 ? 40 : -30) / 120; } this.burst('dust', k.x, k.y, 14, { v: 90, w: 30, r: 3, spread: 3 }); this.onHit?.('maul'); });
        at(0.45, () => { this.shake = 7; this.burst('dust', tx, k.y, 16, { v: 80, w: 46, r: 3, spread: 3 }); this.onHit?.('bite'); }); at(0.95, () => { this.shake = 5; this.onHit?.('shake'); }); if (u > 1.7 && Math.random() < dt * 14) this.burst('dust', P[8].x, k.y, 1, { v: 18, r: 2, w: 8 });
      }
    } else if (s.cause === 'beast') { // gölge büyür, kız geri kaçarken düşer, feneri elinden yuvarlanır ve söner
      at(0.03, () => { this.shake = 6; if (G.rd) G.rd.forEach((o, i) => { o.px = o.x + k.f * (i < 7 ? 150 : 40) / 120; o.py = o.y + 60 / 120; }); this.onHit?.('grab'); }); this.sonuk = clamp(u / 1.1, 0, 1);
    } else if (s.cause === 'spike') { // gövde gerçek kazığa oturur, ağırlığıyla aşağı kayar, kollar bacaklar boşa sarkar
      const z = this.L.spikes.find((q) => k.x > q.x0 - 8 && k.x < q.x1 + 8), P = G.rd; if (z && P) {
        // Gövde en yakın kazığın ucuna iner; uç girer, sırttan çıkar. Hız gövdede erir, kazık esner, kollar bacaklar boşta sallanır
        const Z = (k.sq ||= (() => { const mx = (P[1].x + P[2].x) / 2 + s.p.vx * 0.04; return kaziklar(z).reduce((m, o) => (Math.abs(o.x + o.b0 - mx) < Math.abs(m.x + m.b0 - mx) ? o : m)); })()); const F0 = 0.52;
        G.nofloor = false; G.pin = (P, H, n) => {
          const A = P[1], B = P[2], ux = Z.x + Z.b, uy = z.y - Z.h, mx = lerp(A.x, B.x, F0), my = lerp(A.y, B.y, F0);
          if (k.d === undefined) { const g = (ux - mx) * 0.16; A.x += g; B.x += g; const yt = (A.y - B.y) * 0.09; A.y -= yt; B.y += yt; // düşerken ucun üstüne ve yataya gelir
            if (my >= uy - 2) { k.d = clamp(my - uy, 0, 7); k.v = clamp((my - lerp(A.py, B.py, F0)) / H, 160, 460); k.max = Math.min(Z.h * 0.46, 30); k.ev = (s.p.vx >= 0 ? 1 : -1) * 34; this.shake = 9; this.onHit?.('bite2'); this.burst('chip', ux, uy + 5, 6, { v: 70, w: 6, r: 0.9 }); this.burst('dust', ux, uy + 6, 5, { v: 30, w: 10, r: 1.4 }); for (const i of [0, 3, 4, 5, 6, 7, 8, 9, 10]) P[i].py -= 1.1; } return; }
          if (n === 0) { const kal = k.max - k.d; k.v = Math.max(0, k.v * Math.exp(-H * 15) - 0); k.d = Math.min(k.max, k.d + Math.max(k.v, 1.4) * H); k.ev += (-(Z.b - Z.b0) * 520 - k.ev * 5.5) * H; Z.b = clamp(Z.b + k.ev * H, Z.b0 - 7, Z.b0 + 7); if (kal < 1 && !k.otur) k.otur = 1; }
          const u = k.d / Z.h, X = lerp(ux, Z.x, u), Y = uy + k.d, dx = (X - mx) * 0.9, dy = (Y - my) * 0.9; A.x += dx; A.y += dy; B.x += dx; B.y += dy; // iki uç birlikte: beden kazıktan kurtulamaz, yalnız üstünde sarkar
          { const yt = (A.y - B.y) * 0.012; A.y -= yt; B.y += yt; } if (n === 7) for (const i of [1, 2]) { P[i].px = lerp(P[i].px, P[i].x, 0.55); P[i].py = lerp(P[i].py, P[i].y, 0.55); }
        };
      }
    } else if (s.cause === 'trap') { // çeneler bileği tutar, beden hızıyla devrilir
      G.pin = (P) => { P[8].x = k.x; P[8].y = k.y - 5; P[8].px = P[8].x; P[8].py = P[8].y; }; at(0.02, () => { this.shake = 7; this.onHit?.('bite2'); }); } else if (s.cause === 'crush' || s.cause === 'press') {
      const g = s.floorUnder(k.x, k.y - 2); G.pin = (P) => { for (const o of P) if (Math.abs(o.x - k.x) < 30) { o.y = Math.max(o.y, g - 2.6); } }; } else if (s.cause === 'maw') { G.nofloor = true; G.pin = (P) => { mv(P[2], this.L.well.x, this.L.well.floor - 14 + u * 14, 0.5); }; at(0.05, () => { this.shake = 9; this.onHit?.('bite'); }); } else if (s.cause === 'shade') { // kendi gölgesine gömülür: ayağının altındaki kararır, içinden çıkan eller tutar, aşağı çeker
      k.gy ??= Math.min(s.floorUnder(k.x, k.y - 4), k.y + 60); const gy = k.gy, P = G.rd; k.hav = ease3(clamp((u - 0.05) / 0.5, 0, 1)) * (1 - ease3(clamp((u - 2.35) / 0.5, 0, 1))); k.bat = u < 0.75 ? 0 : (u - 0.75) ** 1.35 * 34; if (!P && G.q && u > 0.12) G.ragdoll(s, -k.f * 10, 0);
      if (P) { G.nofloor = true; const top = Math.max(0, 1 - ease3(clamp((u - 0.5) / 0.7, 0, 1))); G.pin = (P, H, n) => { // önce ayakta tutulur ve geriye bükülür, sonra batar; bir el en son kalır
            const b = k.bat, sal = Math.sin(u * 23) * 2.2 * clamp(1.6 - u, 0, 1), X = k.x + sal, tut = (i, x, y, a) => { const o = P[i]; o.x += (x - o.x) * a; o.y += (y - o.y) * a; if (n === 7) { o.px = lerp(o.px, o.x, 0.3); o.py = lerp(o.py, o.y, 0.3); } };
            tut(8, X - 3, gy - 1.5 + b, 0.5); tut(10, X + 3, gy - 1.5 + b, 0.5); tut(2, X, gy - 15 + b, 0.35); tut(1, X - k.f * (3 + 4 * (1 - top)), gy - 25 + b * 0.94 + (1 - top) * 2, 0.24); if (u < 2.05) tut(4, X + k.f * (9 + Math.sin(u * 9) * 2), Math.min(gy - 8 - 9 * Math.max(0, 1.5 - u), gy - 25 + b), 0.3); }; }
      at(0.06, () => { this.shake = 5; this.onHit?.('grab'); }); at(0.78, () => { this.shake = 3; }); if (u < 2.3 && Math.random() < dt * 30) this.burst('smoke', k.x + (Math.random() - 0.5) * 50, gy - 1, 1, { v: 16, r: 1.8, life: 1, w: 10 });
    } else if (s.cause === 'drown' && Math.random() < dt * (u < 1.2 ? 26 : 7)) this.burst('bubble', p.x, p.y - 28, 1, { v: 26, life: 1.7, w: 9, r: 1.8 });
  }
  // Kendi fenerin yakından tutunca duvara dev gölgeler düşürür. Fener bırakılınca gölgelerin sahibi görünür: deve, at, koyun
  lampBeasts(c, x0, x1, ink, pal, T) {
    const m = this.L.lamp, s = this.s; if (m.x1 < x0 || m.x > x1) return; const k = ease3(s.lampT), dt = clamp(T - (this.lbT ?? T), 0, 0.05); this.lbT = T;
    for (const b of m.beasts) if (b.x > x0 - 260 && b.x < x1 + 260) {
      const tur = ['deve', 'at', 'koyun'][b.k]; b.hv ||= [new Hayvan(tur), new Hayvan(tur)]; const f = b.x > s.p.x ? -1 : 1, near = clamp(1 - Math.abs(s.p.x - b.x) / 190, 0, 1), kork = s.dead && s.cause === 'beast' ? clamp(s.dead / 0.7, 0, 1) : 0; b.f = lerp(b.f ?? f, f, 0.03); b.n = lerp(b.n || 0, near, 0.08);
      b.hv[0].adim(0, 1, { v: 0, dt, bas: (1 - k) * (-0.25 * b.n) + k * (0.55 + 0.5 * Math.sin(T * 0.5 + b.k)), cene: (1 - k) * (0.12 + b.n * 0.4) + k * Math.max(0, Math.sin(T * 5)) * 0.1 });
      const sx = Math.sign(b.f) || 1; if (k < 1) { const u = 1.5 + b.n * 0.55 + kork * 0.9, w = Math.sin(T * 7 + b.k) * 0.03; c.save(); c.translate(b.x, m.y + 2); c.transform(1, 0, (w - sx * 0.16) * -1, 1, 0, 0); c.scale(sx * u * lerp(1, 0.67, k), u * 1.42 * lerp(1, 0.5, k)); c.globalAlpha = 1 - k; b.hv[0].ciz(c, '#010101', '#010101', null); c.restore(); }
      if (k > 0) { c.save(); c.globalAlpha = k; hayvanCiz(c, b.hv[0], b.x, m.y, sx, { ink, uzak: css(mix(pal[2], pal[1], 0.12)), isik: css(mix(pal[2], pal[3], 0.4)), yon: 1 }); if (b.k === 2) { b.hv[1].adim(0, 1, { v: 0, dt, bas: 1 }); hayvanCiz(c, b.hv[1], b.x + 52, m.y, -sx, { ink, uzak: css(mix(pal[2], pal[1], 0.12)), isik: css(mix(pal[2], pal[3], 0.4)), yon: 1, olcek: 0.72 }); } c.restore(); }
    }
    if (k > 0) { // kuyuya kadar kovalayan aslan da oradadır, yatar
      const ax = m.x1 - 60, hv = (this.yatan ||= new Hayvan('aslan')); if (ax > x0 - 200 && ax < x1 + 200) { hv.adim(0, 1, { v: 0, dt, yat: 1, bas: -0.5 + Math.sin(T * 0.4) * 0.12, cene: Math.max(0, Math.sin(T * 0.31) - 0.9) * 6 }); c.save(); c.globalAlpha = k; c.beginPath(); c.rect(ax - 200, m.y - 200, 400, 201); c.clip(); hayvanCiz(c, hv, ax, m.y + 1, -1, { ink, uzak: css(mix(pal[2], pal[1], 0.12)), isik: css(mix(pal[2], pal[3], 0.4)), yon: 1, olcek: 0.92, goz: null }); c.restore(); }
    }
    if (!s.lamp && m.x > x0) { lantern(c, m.x, m.y - 9, 40, '255,206,120'); c.fillStyle = '#ffe3a0'; c.fillRect(m.x - 3, m.y - 11, 6, 9); }
  }
  lampFront(c, x0, x1, ink, pal, T) { const s = this.s; if (s.lamp !== 1 || !this.girl.q || s.dead) return; const h = this.girl.toWorld(s.p, this.girl.q.h2[0] + 3, this.girl.q.h2[1] + 6); lantern(c, h[0], h[1], 34 + Math.sin(T * 9) * 2, '255,206,120'); c.fillStyle = '#ffe9b0'; c.fillRect(h[0] - 2.4, h[1] - 3, 4.8, 7); }
  lampDark(c, x0, x1, T) {
    const m = this.L.lamp, s = this.s, tgt = s.p.x > m.x - 40 && s.p.x < m.x1 + 60 ? (s.lamp === 1 ? 1 : s.lamp === 2 ? 1 - s.lampT : 0.35) : 0; this.ld2 = lerp(this.ld2 || 0, tgt, 0.06); const a = this.ld2; if (s.lampT > 0 && s.p.x < m.x1 + 500) { const q = s.lampT * clamp((m.x1 + 500 - s.p.x) / 400, 0, 1), h = c.createLinearGradient(0, m.y - 340, 0, m.y + 60); h.addColorStop(0, `rgba(255,196,120,${0.12 * q})`); h.addColorStop(1, `rgba(255,214,150,${0.42 * q})`); c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = h; c.fillRect(x0 - 200, m.y - 900, x1 - x0 + 400, 1400); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; c.fillRect(x0 - 200, m.y - 900, x1 - x0 + 400, 900); c.restore(); } if (a < 0.01) return;
    const r = s.lamp === 2 ? 40 : (118 + Math.sin(T * 7) * 3) * (s.dead && s.cause === 'beast' ? 1 - 0.93 * (this.sonuk || 0) : 1), g = c.createRadialGradient(s.p.x, s.p.y - 20, r * 0.3, s.p.x, s.p.y - 20, r); g.addColorStop(0, 'rgba(1,2,3,0)'); g.addColorStop(1, `rgba(1,2,3,${0.965 * a})`); c.fillStyle = g; c.fillRect(x0 - 200, s.p.y - 900, x1 - x0 + 400, 1800);
    if (s.lamp !== 2) for (const b of m.beasts) if (Math.abs(b.x - s.p.x) < 420) { c.fillStyle = `rgba(255,208,140,${a * (0.5 + 0.4 * Math.sin(T * 1.7 + b.k * 2))})`; const q = b.f < 0 ? -1 : 1, hh = [150, 126, 78][b.k] * (1 + (b.n || 0) * 0.3), hx = [74, 78, 48][b.k] * (1 + (b.n || 0) * 0.3); disc(c, b.x + q * hx, m.y - hh, 2.2); disc(c, b.x + q * (hx + 9), m.y - hh + 1, 1.8); }
  }
  // Gece: önce her şey söner. Eğilince ışık bir yerden gelmez, her şeyin içinden çıkar
  gece(c, x0, x1, T) {
    const G = this.L.gece, s = this.s, p = s.p; if (x1 < G.x0 - 500 || x0 > G.x1 + 1400 || s.finale) return; const n = s.nur, on = s.sabah ? 0 : clamp((p.x - G.x0 + 240) / 280, 0, 1) * clamp((G.x1 - p.x) / 200, 0, 1);
    const du = Math.min(0.1, Math.max(0, T - (this.gT ?? T))); this.gT = T; this.gd = lerp(this.gd || 0, on, 1 - Math.exp(-du * 3)); const D = this.gd * (0.988 - 0.62 * n); this.gr = lerp(this.gr || 0, n, 1 - Math.exp(-du * 4.5));
    if (D > 0.004) { const r = 46, g = c.createRadialGradient(p.x, p.y - 16, 4, p.x, p.y - 16, r); g.addColorStop(0, `rgba(1,2,4,${D * 0.62})`); g.addColorStop(1, `rgba(1,2,4,${D})`); c.fillStyle = g; c.fillRect(x0 - 300, p.y - 1100, x1 - x0 + 600, 2200); }
    c.save(); c.globalCompositeOperation = 'lighter';
    G.sonen.forEach((q, i) => { this.sk ||= [1, 1, 1]; const lit = !s.said.has('s' + i) && !s.sabah; this.sk[i] = clamp(this.sk[i] + (lit ? 1.2 : -2) * du, 0, 1); const a = this.sk[i] * Math.min(1, this.gd * 1.4); if (a < 0.01) return; const f = 1 + 0.06 * Math.sin(T * 2.1 + i); c.globalAlpha = a;
      if (q.k === 0) { lantern(c, q.x, q.y, 26 * f, '214,232,255'); c.fillStyle = '#f2f8ff'; disc(c, q.x, q.y, 1.9); } else if (q.k === 1) { lantern(c, q.x, q.y, 62 * f, '206,220,236'); c.fillStyle = '#e9eff6'; disc(c, q.x, q.y, 9); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#05080c'; disc(c, q.x + 4.6, q.y - 2.2, 8); c.globalCompositeOperation = 'lighter'; } else { lantern(c, q.x, q.y, 170 * f, '255,178,92'); c.fillStyle = '#ffe2ae'; disc(c, q.x, q.y, 15); } });
    const k = this.gr; if (k > 0.01) { const R = 60 + 560 * k, a0 = Math.max(x0 - 20, p.x - R), a1 = Math.min(x1 + 20, p.x + R); c.lineCap = 'round';
      for (let i = Math.ceil(a0 / 4.6); i * 4.6 < a1; i++) { const h = Math.abs(Math.sin(i * 91.7) * 4375.5) % 1, h2 = Math.abs(Math.sin(i * 37.3) * 9241.3) % 1, x = i * 4.6 + h * 3, y = groundY(this.L.pts, x); if (y > G.y + 120 || Math.abs(groundY(this.L.pts, x + 3) - y) > 20 || Math.abs(groundY(this.L.pts, x - 3) - y) > 20) continue; const d = Math.abs(x - p.x) / R, a = k * (1 - d) ** 0.7 * (0.35 + 0.65 * Math.sin(T * 1.3 + h * 6.3) ** 2), H = (3 + h2 * 9) * (0.4 + 0.6 * k), sw = Math.sin(T * 0.9 + x * 0.02) * 2.2; if (a < 0.02) continue;
        c.strokeStyle = `rgba(${226 + h * 29 | 0},${232 + h2 * 16 | 0},${196 + h * 34 | 0},${a * 0.95})`; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x, y - H * 0.6, x + sw, y - H); c.stroke(); if (h > 0.62) { c.fillStyle = `rgba(255,250,226,${a})`; disc(c, x + sw, y - H, 0.9 + h2 * 0.7); } if (h2 > 0.9) { const up = (T * 9 + h * 200) % 90; c.fillStyle = `rgba(255,246,214,${a * (1 - up / 90) * 0.8})`; disc(c, x + Math.sin(T + h * 9) * 6, y - up, 1); } }
      // kenarlar: düşülecek yer de görünür
      for (const w of s.walls) if (w.x > a0 && w.x < a1 && w.x > G.x0 && w.x < G.x1) { const a = k * (1 - Math.abs(w.x - p.x) / R) * 0.5, g = c.createLinearGradient(0, w.top, 0, w.top + 90); g.addColorStop(0, `rgba(250,244,214,${a})`); g.addColorStop(1, 'rgba(250,244,214,0)'); c.strokeStyle = g; c.lineWidth = 1.3; c.beginPath(); c.moveTo(w.x, w.top); c.lineTo(w.x, w.top + 90); c.stroke(); }
      // eğilene görünen geçit: ışıktan teller
      const b = this.L.solids.find((o) => o.nur), e = clamp((n - 0.12) / 0.4, 0, 1); if (e > 0) for (let i = 0; i <= 75; i++) { const x = b.x + i * 4, fl = n < 0.45 && !s.sabah ? 0.5 + 0.5 * Math.sin(T * 30 + i) : 1, a = e * fl * (0.55 + 0.45 * Math.sin(T * 2 + i * 0.7) ** 2) * (1 - clamp((Math.abs(x - p.x) - R * 0.7) / 200, 0, 1)); c.strokeStyle = `rgba(255,246,216,${a * 0.75})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, b.y); c.lineTo(x + Math.sin(T + i) * 2, b.y + 10 + 14 * Math.abs(Math.sin(i * 1.7 + T * 0.6))); c.stroke(); c.fillStyle = `rgba(255,252,236,${a})`; c.fillRect(x, b.y - 0.6, 4.2, 1.6); }
      c.globalAlpha = 0.16 * k; lantern(c, p.x, p.y - 14, 90 + 90 * k, '255,244,214'); c.globalAlpha = 1; }
    c.restore();
  }
  // Fısıltının sürüsü: ilgi gördükçe çoğalan kara kelebekler
  moths(c, s, T) {
    this.swarm = lerp(this.swarm || 0, s.dead && s.cause === 'vex' ? 1.3 : s.p.bound ? 1.08 : s.vex, s.p.low ? 0.26 : 0.08); if (this.swarm < 0.01) { this.swarm = 0; return; }
    const n = 8 + this.swarm * 80 | 0;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + T * (1.1 + (i % 5) * 0.3), R = (74 - this.swarm * 58) * (0.5 + ((i * 37) % 50) / 60) + 6, x = s.p.x + Math.cos(a) * R + Math.sin(T * 3 + i) * 6, y = Math.min(s.p.y - 20 + Math.sin(a * 1.3) * R * 0.62, s.p.bound ? s.p.y - 17 - (i % 7) * 2.2 : 1e9); // yere yakın yer boş kalır: eğilen kurtulur
      pervane(c, x, y, 0.62 + (i % 4) * 0.16, a + Math.PI / 2 + Math.sin(T * 5 + i) * 0.5, T * 15 + i * 1.7, i); }
  }
  whisper(text, d = 4.2) { this.hs = { text, d, t: this.T }; }
  hiss(c, s, T, sun) { // titreyen harfler: kızın kendi sesi hep aşağıda ve durgundur
    const h = this.hs; if (!h) return; const k = T - h.t; if (k > h.d) { this.hs = null; return; } const a = clamp(k * 3, 0, 1) * clamp((h.d - k) * 1.2, 0, 1), px = s.belly ? 0 : -s.p.face * 26;
    c.save(); c.font = '600 19px "Alumni Sans",sans-serif'; c.textAlign = 'left'; const adv = (q) => (q === ' ' ? 7 : c.measureText(q).width + 1.3), w = [...h.text].reduce((n, q) => n + adv(q), 0); let x = s.p.x + px - w / 2; const y = s.p.y - 62 - Math.min(k, 4) * 3;
    for (let i = 0; i < h.text.length; i++) { const ch = h.text[i], j = i * 1.9; c.globalAlpha = a * clamp(k * 9 - i * 0.28, 0, 1); const X = x + Math.sin(T * 9 + j) * 0.3, Y = y + Math.sin(T * 6 + j * 1.3) * 0.8; c.save(); c.translate(X, Y); c.transform(1, 0, -0.22, 1, 0, 0); c.lineWidth = 2.6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(3,5,5,.7)'; c.strokeText(ch, 0, 0); c.fillStyle = css(mix(sun, [255, 255, 255], 0.35)); c.fillText(ch, 0, 0); c.restore(); x += adv(ch); } c.restore();
  }
  belts(c, x0, x1, t, ink, pal, T) {
    const past = t === 'past', sun = pal[3], see = (o) => o.x < x1 + 60 && o.x + o.w > x0 - 60;
    for (const b of this.L.belts) if (see(b)) { c.fillStyle = ink; c.fillRect(b.x, b.y - 2, b.w, 6); const on = !b.t || (b.t === 'past') === past, m = on ? ((this.s.time * b.v) % 26 + 26) % 26 : 0; c.fillStyle = css(sun, 0.4); for (let q = b.x + m; q < b.x + b.w - 6; q += 26) c.fillRect(q, b.y - 2, 11, 1.6); c.strokeStyle = css(sun, 0.2); c.lineWidth = 1.4; for (let q = b.x + 14; q < b.x + b.w; q += 34) { c.beginPath(); c.arc(q, b.y + 12, 7, 0, TAU); c.stroke(); const a = on ? this.s.time * b.v * 0.12 : 0; line(c, 1.2, q - Math.cos(a) * 6, b.y + 12 - Math.sin(a) * 6, q + Math.cos(a) * 6, b.y + 12 + Math.sin(a) * 6); } }
  }
  gems(c, x0, x1, ink, T) {
    const s = this.s;
    for (const q of s.stones) if (!q.held && q.x > x0 && q.x < x1) q.ek ? this.ekmek(c, q.x, q.y - 5 - this.sicra(q.x, q.y), T) : this.rock(c, q.x, q.y - 5.4 - this.sicra(q.x, q.y), (q.rot || 0) + (q.x % 3) * 0.12, T);
    c.fillStyle = c.strokeStyle = ink;
  }
  gem(c, x, y, sd, T, k = 1) {
    lantern(c, x, y, (15 + Math.sin(T * 2.3 + sd) * 3) * k, '255,206,110'); const g = c.createLinearGradient(x - 5, y - 6, x + 5, y + 6); g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.5, '#c8923a'); g.addColorStop(1, '#5a3a12'); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + sd, r = (4.6 + ((i * 37 + (sd | 0)) % 5) * 0.4) * k; i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill();
  }
  // Taş: ağır, köşeli, içinden ışık sızan bir kaya parçası
  ekmek(c, x, y, T) { ekmekCiz(c, x, y + 4.8, 1, T); }
  rock(c, x, y, rot, T) {
    const f = 0.5 + 0.5 * Math.sin(T * 1.7 + x * 0.01); lantern(c, x, y, 21 + f * 3, '255,196,96'); c.save(); c.translate(x, y); c.rotate(rot);
    const P = [[-6.6, 1.6], [-5.4, -3.4], [-1.8, -5.6], [2.6, -5.1], [6.2, -2], [6.6, 2.4], [3, 5.4], [-2.6, 5.6]], path = () => { c.beginPath(); P.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); };
    const g = c.createLinearGradient(-4, -6, 4, 6); g.addColorStop(0, '#6b5638'); g.addColorStop(0.45, '#33281a'); g.addColorStop(1, '#0e0a06'); c.fillStyle = g; path(); c.fill();
    c.fillStyle = 'rgba(255,222,160,.16)'; c.beginPath(); c.moveTo(-5.4, -3.4); c.lineTo(-1.8, -5.6); c.lineTo(2.6, -5.1); c.lineTo(-0.6, -1.6); c.fill(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(6.2, -2); c.lineTo(6.6, 2.4); c.lineTo(3, 5.4); c.lineTo(1.6, 1); c.fill();
    c.strokeStyle = `rgba(255,201,104,${0.65 + 0.35 * f})`; c.lineWidth = 0.75; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-4.2, 2.8); c.lineTo(-1.6, 0.6); c.lineTo(-0.6, -1.6); c.lineTo(1.6, 1); c.lineTo(4.4, 0.2); c.moveTo(1.6, 1); c.lineTo(0.8, 4); c.stroke(); c.restore();
  }
  strings(c, s, T, sun) { // alışkanlık: yukarıdan oynatılan ipler
    const G = this.girl, q = G.q; if (!q || s.dead) return; const L = Math.sin(q.lean), dir = s.past ? -1 : 1, pts = [[L * 13, q.hip - 17], [q.h1[0], q.h1[1]], [q.h2[0], q.h2[1]], [q.f1[0], q.f1[1] - 8], [q.f2[0], q.f2[1] - 8]];
    c.lineWidth = 0.7; pts.forEach(([x, y], i) => { const w = G.toWorld(s.p, x, y); c.strokeStyle = css(sun, 0.5); c.beginPath(); c.moveTo(w[0], w[1]); c.quadraticCurveTo(w[0] + dir * 14 + Math.sin(T * 3 + i) * 3, w[1] - 130, s.p.x + dir * 46 + (i - 2) * 13, s.p.y - 400); c.stroke(); });
  }
  crate(c, q, ink, hi, t) {
    if (q.trap) { // dişli kapan ve zinciri
      const k = (q.jaw = lerp(q.jaw ?? 1, q.open ? 1 : 0, q.open ? 0.12 : 0.6)); this.kapanCiz(c, q.x + q.w / 2, q.y + q.h, k, ink, t); return;
    }
    if (q.hung) { c.strokeStyle = ink; const sw = q.creak ? Math.sin(this.T * 34) * 1.6 : Math.sin(this.T * 0.9) * 1; line(c, 1.8, q.x + 5, q.y, q.x + q.w / 2 + sw, q.y - 30, q.x + q.w - 5, q.y); line(c, 2, q.x + q.w / 2 + sw, q.y - 30, q.x + q.w / 2, q.y - 72); }
    if (q.mem) { const o = this.s.past ? q.N : q.P, pale = css([238, 234, 220], 0.8); if (Math.abs(o.x - q.x) > 3) { c.save(); c.setLineDash([4, 4]); c.strokeStyle = css([238, 234, 220], 0.42 + 0.14 * Math.sin(this.T * 2)); c.lineWidth = 1.2; c.strokeRect(o.x + 1, o.y + 1, q.w - 2, q.h - 2); c.restore(); } hi = pale; }
    const ac = q.ac || 0, sn = Math.sin(ac) ** 2, W = q.w, H = q.h, dw = lerp(W, H, sn), dh = lerp(H, W, sn), yk = q.inw || q.hung ? 0 : (Math.abs(Math.sin(ac)) * dw + Math.abs(Math.cos(ac)) * dh) / 2 - H / 2, ez = q.ez ? 1 - 0.07 * q.ez * (0.6 + 0.4 * Math.sin(this.T * 60)) : 1; c.save(); c.translate(q.x + W / 2, q.y + H / 2 - yk); c.translate(0, (q.bt || 0) + H * (1 - ez) * 0.5); c.rotate(ac); c.scale(1 + (1 - ez) * 0.6, ez); q = { ...q, w: dw, h: dh };
    if (q.grip) { c.strokeStyle = ink; c.lineWidth = 1.7; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * (q.w / 2 + 0.5), 0.5, 4.2, d > 0 ? -1.4 : Math.PI - 1.4, d > 0 ? 1.4 : Math.PI + 1.4); c.stroke(); } }
    c.fillStyle = ink; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h + 1); c.strokeStyle = hi; c.lineWidth = 1.2; c.strokeRect(-q.w / 2 + 3, -q.h / 2 + 3, q.w - 6, q.h - 6); line(c, 1.2, -q.w / 2 + 3, -q.h / 2 + 3, q.w / 2 - 3, q.h / 2 - 3); c.restore();
  }
  machines(c, x0, x1, t, ink, pal, T) {
    { const G = this.L.gulle; if (G.x > x0 - 400 && G.x < x1 + 300 && (t === 'past') === this.s.past) { gulleCiz(this, c, ink, pal, T); c.fillStyle = ink; moloz(this, c, ink, pal, T); } }
    if (t === 'past') {
      for (const b of this.L.balls) if (b.x > x0 - 240 && b.x < x1 + 240) {
        const q = this.s.ballPos(b); c.strokeStyle = c.fillStyle = ink; line(c, 2, b.x, b.y, q.x, q.y); disc(c, q.x, q.y, b.r); disc(c, q.x - Math.sin(q.a) * b.r, q.y - Math.cos(q.a) * b.r, 5);
        line(c, 8, b.x, b.y, b.x + 230, b.y - 260); line(c, 3, b.x, b.y - 4, b.x + 300, b.y - 280); c.fillStyle = css(pal[3], 0.16); disc(c, q.x - b.r * 0.35, q.y - b.r * 0.4, b.r * 0.35, b.r * 0.25);
      }
      for (const h of this.L.hammers) if (h.x > x0 - 60 && h.x < x1) { const q = this.s.hammerY(h); c.fillStyle = ink; const ti = !q.down && q.k > 0.02 && q.k < 0.98 ? Math.sin(T * 52 + h.x) * 0.55 : 0; c.save(); c.translate(ti, 0); c.fillRect(h.x + 9, h.y0 - 40, h.w - 18, q.y - h.y0 + 24); c.strokeStyle = css(pal[3], 0.2); c.lineWidth = 0.9; c.beginPath(); for (let y = q.y - 26; y > h.y0; y -= 9) { c.moveTo(h.x + 11, y); c.lineTo(h.x + h.w - 11, y - 4); } c.stroke(); c.fillStyle = ink; c.fillRect(h.x, q.y - 18, h.w, 18); c.fillStyle = css(pal[3], 0.28); c.fillRect(h.x + 2, q.y - 3, h.w - 4, 1.4); c.restore(); if (ti && Math.random() < 0.05) this.burst('dust', h.x + 9 + Math.random() * 26, h.y0 + 4, 1, { v: 6, r: 1.1, w: 3 }); }
    }
    for (const z of this.L.spikes) if (z.x1 > x0 && z.x0 < x1) { c.fillStyle = ink; c.beginPath(); for (const q of kaziklar(z)) { const tx = q.x + q.b, ty = z.y - q.h, w = q.w, m = q.x + q.b * 0.62; c.moveTo(q.x - w * 1.25, z.y + 2); c.lineTo(m - w * 0.8, z.y - q.h * 0.66); c.lineTo(tx - 0.4, ty); c.lineTo(tx + 0.4, ty); c.lineTo(m + w * 0.8, z.y - q.h * 0.62); c.lineTo(q.x + w * 1.25, z.y + 2); } c.fill();
      c.strokeStyle = css(pal[3], 0.34); c.lineWidth = 0.8; c.beginPath(); for (const q of kaziklar(z)) { const m = q.x + q.b * 0.62; c.moveTo(q.x + q.b, z.y - q.h); c.lineTo(m + q.w * 0.75, z.y - q.h * 0.62); c.lineTo(q.x + q.w * 1.1, z.y - 8); } c.stroke(); }
  }
  // Ayı kapanı: taban çubuğu, iki yaprak yay, basma tablası, yatay eksende kapanan iki dişli çene
  kapanCiz(c, x, y, k, ink, t) {
    const T = this.T, R = 19, fi = lerp(1.42, 0.1, k), pas = t === 'past' ? '150,112,78' : '132,118,104', is = (a) => `rgba(226,216,196,${a})`; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round';
    const cene = (d) => { const N = 15, P = (u, r) => { const a = Math.PI * u; return [Math.cos(a) * r, -2.6 - Math.sin(a) * r * Math.sin(fi) * 0.98 + d * Math.sin(a) * r * Math.cos(fi) * 0.24]; }; // öne ve arkaya yatık iki yarım çember
      c.strokeStyle = d > 0 ? ink : `rgb(${pas.split(',').map((v) => v * 0.28 | 0).join()})`; c.lineWidth = 2.7; c.beginPath(); for (let i = 0; i <= N; i++) c[i ? 'lineTo' : 'moveTo'](...P(i / N, R)); c.stroke();
      for (let i = 2; i < N - 1; i++) { const [a, b] = P(i / N, R - 0.4), u = Math.PI * i / N, ux = -Math.cos(u) * 0.25 * (1 - k), dy = lerp(-d * 0.6, -5.6, k), dz = lerp(d * -3.8 * Math.sin(u), 0, k), s2 = i % 2 ? 1 : 0.72; c.fillStyle = d > 0 ? ink : '#2a2320'; c.beginPath(); c.moveTo(a - 1.7, b); c.lineTo(a + ux * 5 + dz * 0.4, b + dy * s2 + (k < 0.5 ? 1.5 : 0)); c.lineTo(a + 1.7, b); c.fill(); c.strokeStyle = is(0.42); c.lineWidth = 0.45; c.beginPath(); c.moveTo(a - 1.2, b - 0.3); c.lineTo(a + ux * 5 + dz * 0.4, b + dy * s2 + (k < 0.5 ? 1.5 : 0)); c.stroke(); }
      c.strokeStyle = `rgba(${pas},.6)`; c.lineWidth = 0.7; c.beginPath(); for (let i = 1; i <= N - 1; i++) { const q = P(i / N, R + 0.6); c[i > 1 ? 'lineTo' : 'moveTo'](q[0], q[1] - 0.4); } c.stroke(); };
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, 32, 2.2, 0, 0, TAU); c.fill(); cene(-1);
    // yaylar: sıkışınca yassı, boşalınca kabarır
    for (const d of [-1, 1]) { const h = lerp(8.4, 3, k); c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); c.moveTo(d * 15, -1.2); c.quadraticCurveTo(d * 27, -0.4, d * 34, -1.8); c.quadraticCurveTo(d * 36.6, -h * 0.6, d * 33, -h * 0.72); c.quadraticCurveTo(d * 26, -h, d * (R - 1.6), -2.4 - h * 0.32); c.stroke(); c.strokeStyle = `rgba(${pas},.55)`; c.lineWidth = 0.6; c.beginPath(); c.moveTo(d * 33, -h * 0.72 - 0.9); c.quadraticCurveTo(d * 26, -h - 0.9, d * (R - 1), -3.2 - h * 0.32); c.stroke(); c.fillStyle = ink; disc(c, d * R, -2.4, 2.3); c.fillStyle = `rgba(${pas},.8)`; disc(c, d * R, -2.6, 0.8); }
    c.fillStyle = ink; c.fillRect(-R, -2.2, R * 2, 2.2); c.fillRect(-1.2, -4, 2.4, 3); c.beginPath(); c.ellipse(0, -4 + (1 - k) * 1.6, 6.4, 1.5, 0, 0, TAU); c.fill(); c.strokeStyle = `rgba(${pas},.7)`; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, -4.3 + (1 - k) * 1.6, 5.6, 1, 0, Math.PI, TAU); c.stroke(); cene(1);
    // zincir: yere çakılı kazığa gider
    c.strokeStyle = ink; c.lineWidth = 1.15; for (let i = 0; i < 9; i++) { const u = i * 4.1 + 37; c.beginPath(); c.ellipse(u, -1.3 - Math.abs(Math.sin(i * 1.3)) * 0.8, 2.6, i % 2 ? 0.7 : 1.5, 0.12, 0, TAU); c.stroke(); } c.fillStyle = ink; c.beginPath(); c.moveTo(70, -7); c.lineTo(75, -7.4); c.lineTo(73.4, 1); c.lineTo(71.6, 1); c.fill(); if (k > 0.8) { const p = Math.sin(T * 0.9); if (p > 0.9) { c.fillStyle = is((p - 0.9) * 8); disc(c, 7, -7.4, 0.8); } } c.restore();
  }
  // Ayağının altındaki kuyu ve içinden uzanan kendi elleri. on 0: arkadaki eller, 1: öndekiler
  karanlik(c, on) {
    const k = this.ks, G = this.girl, P = G.rd, u = this.s.dead, T = this.T, h = k.hav; if (h < 0.01) return; const x = k.x, y = k.gy; c.save();
    if (!on) { const g = c.createRadialGradient(0, 0, 4, 0, 0, 58); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,.96)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(h, 0.13 * h); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill(); c.restore(); }
    c.strokeStyle = c.fillStyle = '#000'; c.lineCap = c.lineJoin = 'round'; const E = [[-30, 6, 0, 0.05], [27, 3, 1, 0.12], [-17, 9, 1, 0.2], [18, 1, 0, 0.28], [-38, 0, 0, 0.42], [36, 4, 1, 0.5], [6, 8, 0, 0.62], [-7, 2, 1, 0.75]];
    E.forEach(([dx, i, o, t0], n) => { if (o !== on) return; const a = ease3(clamp((u - t0) / 0.26, 0, 1)) * (1 - ease3(clamp((u - 2.2) / 0.4, 0, 1))); if (a < 0.01) return; const q = P ? P[i] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => ({ x, y: y - 20 }))[0], bx = x + dx * 0.8, hy = Math.min(q.y, y - 1), ex = lerp(bx, q.x, a), ey = lerp(y + 4, hy, a), yan = Math.sign(dx) * (9 + (n % 3) * 4), mx = (bx + ex) / 2 + yan, my = Math.min(y - 4, (y + ey) / 2 - 5) + Math.sin(T * 4 + n) * 1.2;
      const N = 12; c.beginPath(); const L = [], M = []; for (let j = 0; j <= N; j++) { const v = j / N, X = (1 - v) ** 2 * bx + 2 * v * (1 - v) * mx + v * v * ex, Y = (1 - v) ** 2 * (y + 5) + 2 * v * (1 - v) * my + v * v * ey, tx = 2 * (1 - v) * (mx - bx) + 2 * v * (ex - mx), ty = 2 * (1 - v) * (my - y - 5) + 2 * v * (ey - my), d = Math.hypot(tx, ty) || 1, w = lerp(2.5, 1.15, v) * (1 + 0.28 * Math.exp(-(((v - 0.52) * 9) ** 2))); L.push([X - (ty / d) * w, Y + (tx / d) * w]); M.push([X + (ty / d) * w, Y - (tx / d) * w]); } c.moveTo(...L[0]); for (const z of L) c.lineTo(...z); for (const z of M.reverse()) c.lineTo(...z); c.fill();
      const an = Math.atan2(ey - my, ex - mx), sik = clamp((a - 0.8) * 5, 0, 1); for (let f = 0; f < 5; f++) { const b = an + (f - 2) * lerp(0.42, 0.24, sik), l = [3.4, 5.4, 6, 5.4, 4.2][f], kx = ex + Math.cos(b) * l * 0.6, ky = ey + Math.sin(b) * l * 0.6, bb = b + sik * (f < 2 ? 1.5 : -1.5); c.lineWidth = 1.15; c.beginPath(); c.moveTo(ex, ey); c.lineTo(kx, ky); c.lineTo(kx + Math.cos(bb) * l * 0.55, ky + Math.sin(bb) * l * 0.55); c.stroke(); } });
    if (on && u > 2) { const a = clamp((u - 2) * 3, 0, 1); c.globalAlpha = a; c.strokeStyle = '#a3262b'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + 4, y - 0.8); c.quadraticCurveTo(x + 11, y - 3 - Math.sin(T * 2) * 0.6, x + 17, y - 1); c.quadraticCurveTo(x + 21, y - 0.2, x + 25, y - 1.4 - Math.sin(T * 2.3) * 0.7); c.stroke(); } c.restore();
  }
  sapli(c, ink, sun) { // sırttan çıkan uç, gerilen kumaş, koyulaşan iz
    const k = this.ks, q = k.sq, z = this.L.spikes.find((o) => k.x > o.x0 - 8 && k.x < o.x1 + 8), P = this.girl.rd; if (!z) return; const A = P[1], B = P[2], an = Math.atan2(B.y - A.y, B.x - A.x), up = Math.cos(an) >= 0 ? -1 : 1, X = lerp(A.x, B.x, 0.52), Y = lerp(A.y, B.y, 0.52), tx = q.x + q.b, ty = z.y - q.h, w = lerp(0.5, q.w, clamp(k.d / q.h / 0.62, 0, 1)); if (Y - ty < 3) return;
    c.fillStyle = '#1c0c0d'; c.beginPath(); c.moveTo(X - Math.cos(an) * 5.6, Y + up * 2.3 - Math.sin(an) * 5.6); c.quadraticCurveTo(X - w - 0.8, Y - 2.6, X - w * 0.7, Y - 5.4); c.lineTo(X + w * 0.7, Y - 5.4); c.quadraticCurveTo(X + w + 0.8, Y - 2.6, X + Math.cos(an) * 5.6, Y + up * 2.3 + Math.sin(an) * 5.6); c.fill();
    c.fillStyle = ink; c.beginPath(); c.moveTo(X - w, Y - 1.5); c.lineTo(tx - 0.4, ty); c.lineTo(tx + 0.4, ty); c.lineTo(X + w, Y - 1.5); c.fill(); c.strokeStyle = css(sun, 0.4); c.lineWidth = 0.7; c.beginPath(); c.moveTo(tx, ty); c.lineTo(X + w * 0.9, Y - 4); c.stroke();
    const iz = clamp((this.s.dead - 0.3) / 1.6, 0, 1); c.strokeStyle = 'rgba(58,10,12,.85)'; c.lineWidth = 1.1; c.lineCap = 'round'; for (const [u, l] of [[-0.6, 15], [0.5, 9]]) { const x = lerp(X, q.x, 0.2) + u * w; c.beginPath(); c.moveTo(x, Y + 3); c.lineTo(lerp(x, q.x + u * q.w, 0.4), Y + 3 + l * iz); c.stroke(); }
  }
  chain(c, q, T, ink) {
    const s = this.s, on = s.p.state === 'hang' && s.p.chain === q, th = (q.th || 0) + (on ? 0 : Math.sin(T * 0.9 + q.x) * 0.012), L = q.y1 - q.y0 + (q.yk || 0);
    c.strokeStyle = c.fillStyle = ink;
    if (q.look === 'chain2') { line(c, 5, q.x - 16, q.y0, q.x + 16, q.y0); } else if (q.look === 'bell') { line(c, 5, q.x + 34, q.y1 + 66, q.x + 34, q.y0 - 14); line(c, 5, q.x + 38, q.y0 - 12, q.x - 26, q.y0 - 12); line(c, 3, q.x + 34, q.y0 + 26, q.x + 4, q.y0 - 10); c.save(); c.translate(q.x, q.y0 - 10); c.rotate(-th * 0.9 + (q.t > 0 ? Math.sin(T * 7.4) * q.t * 0.07 : 0)); c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-8, 22, -17, 32); c.lineTo(17, 32); c.quadraticCurveTo(8, 22, 6, 4); c.fill(); disc(c, 0, 34, 4); c.restore(); } else { line(c, 6, q.x - 50, q.y0, q.x + 60, q.y0); c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y0, 15, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + (s.flags.lock ? T * 0.6 : 0); line(c, 2, q.x, q.y0, q.x + Math.cos(a) * 15, q.y0 + Math.sin(a) * 15); } line(c, 6, q.x + 56, q.y0, q.x + 56, q.y0 + 210); }
    const n = Math.round((q.y1 - q.y0) / 7), ys = q.look === 'bell' ? 24 : 0, lag = on ? 0 : clamp((q.om || 0) * 0.12, -0.3, 0.3); c.save(); c.translate(q.x, q.y0); c.lineWidth = 1.5; // yük binince gerilir, boşalınca ucu geriden gelir
    const at = (k) => { const a = th - lag * k * k; return [Math.sin(a) * L * k, Math.cos(a) * L * k, a]; };
    for (let i = Math.ceil(ys / 7); i < n; i++) { const [x, y, a] = at((i + 0.4) / n); c.save(); c.translate(x, y); c.rotate(-a); c.beginPath(); c.ellipse(0, 0, i % 2 ? 1.1 : 2.3, 3.9, 0, 0, TAU); c.stroke(); c.restore(); }
    { const [x, y] = at(1 - 3 / L); c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); } c.restore();
  }
  memory(c, m, T, ink) {
    const y = m.y + Math.sin(T * 1.8 + m.id) * 2; lantern(c, m.x, y, 26 + Math.sin(T * 2.4) * 3, '255,236,190'); c.fillStyle = c.strokeStyle = css(ink); keepsake(c, m.x, y, m.id, 1);
  }
  cracks(c, x0, x1, col) { c.strokeStyle = col; c.lineWidth = 0.8; c.beginPath(); for (let k = Math.floor(x0 / 24); k < x1 / 24; k++) { const r = rng(((k % 40) + 40) % 40), x = k * 24 + r() * 10, y = groundY(this.L.pts, x) + 3; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 9, y + 6 + r() * 9); c.lineTo(x + (r() - 0.5) * 16, y + 16 + r() * 12); } c.stroke(); }

  calmFish(c, col, T) {
    kuleBalik(this, c, col, T);
    c.fillStyle = c.strokeStyle = col;
    // Kovalayan balık: son sularda artık peşinde değil, altında yüzer
    { const s = this.s, p = s.p, w = s.past && p.x > this.L.marks.swim1 - 80 && this.L.waters.find((q) => q.inv && !q.tower && q.x0 >= this.L.marks.swim1 - 5 && p.x > q.x0 - 40 && p.x < q.x1 + 40), d = clamp(T - (this.sT ?? T), 0, 0.05); this.sT = T; this.sak = clamp((this.sak || 0) + (w ? d * 0.8 : -d * 2), 0, 1);
      if (w) { if (this.sw !== w) { this.sw = w; this.skx = p.x - 240; this.sky = p.y + 120; } const v = p.x + 26 * Math.sin(T * 0.35) - this.skx; this.skx += v * d * 0.9; this.sky += (Math.min(p.y + 96 + 10 * Math.sin(T * 0.6), groundY(this.L.pts, this.skx) - 34) - this.sky) * d * 1.2; if (Math.abs(v) > 6) this.skd = Math.sign(v); }
      if (this.sak > 0.01 && this.sw) { const w = this.sw; c.save(); c.beginPath(); c.rect(w.x0, w.cur, w.x1 - w.x0, 900); c.clip(); c.globalAlpha = 0.8 * this.sak; catfish(c, this.skx, this.sky, T * 0.55, { scale: 0.8, dir: this.skd || 1 }); c.restore(); } }
  }
  fishBack(c, col, T) {
    const s = this.s, k = this.L.lurker; c.fillStyle = c.strokeStyle = col;
    if (s.p.x > k.x0 - 700 && s.p.x < k.x1 + 500 && !(this.ks && s.cause === 'fish')) {
      const rise = clamp(s.threat / 0.62, 0, 1), dir = (this.lx ?? 0) <= s.lurkX ? 1 : -1; if (Math.abs((this.lx ?? 0) - s.lurkX) > 0.3) this.ld = dir; this.lx = s.lurkX;
      const inX = clamp(s.lurkX, k.x0 + 70, k.x1 - 60), gy = groundY(this.L.pts, inX);
      c.globalAlpha = 0.85; catfish(c, inX, lerp(Math.min(gy - 26, k.y + 92), k.y + 22, rise), T, { scale: 0.72, dir: this.ld || 1, mouth: rise, rot: -rise * 0.35 }); c.globalAlpha = 1;
    }
    for (const w of this.L.waters) if (w.shadow) { const x = lerp(w.x1 + 260, w.x0 - 260, (T * 0.045 + w.x0 * 0.001) % 1); if (x > w.x0 - 200 && x < w.x1 + 200) { c.save(); c.beginPath(); c.rect(w.x0, w.cur, w.x1 - w.x0, 400); c.clip(); c.globalAlpha = 0.45; catfish(c, x, w.cur + 74, T, { scale: 0.62, dir: -1 }); c.restore(); } }
  }
  fishFront(c, col, T, sun) {
    const f = this.s.fish, k = this.ks; if (!f.on && !(this.s.dead && this.s.cause === 'fish')) return; if (k && k.mx !== undefined && this.s.cause === 'fish') { const sc = k.lur ? 0.95 : 1.25; c.fillStyle = c.strokeStyle = col; c.save(); if (k.lur) { c.beginPath(); c.rect(k.mx - 700, k.wy - 400, 1400, 900); c.clip(); } catfish(c, k.mx - k.dir * 30 * sc * Math.cos(k.rot), k.my - 30 * sc * Math.sin(k.rot), T * 3, { scale: sc, dir: k.dir, mouth: k.jaw, rot: k.rot, eye: css(sun, 0.9) }); c.restore(); return; }
    if (f.on) { const y = this.L.chase.y + Math.sin(T * 5) * 8, near = clamp(1 - (this.s.p.x - f.x - 60) / 200, 0, 1); c.fillStyle = c.strokeStyle = col; catfish(c, f.x - 10, y, T * 2, { scale: 1.25, mouth: 0.35 + near * 0.9 + Math.sin(T * 9) * 0.12, rot: -0.12 - near * 0.12, eye: css(sun, 0.9) }); }
  }

  waterFront(c, cv, w, x0, x1, t, pal, v, T) {
    const past = t === 'past'; if (past !== !!w.inv && !w.her) return;
    const [, fog, ink, sun, wat] = pal, a = Math.max(x0, w.x0), e = Math.min(x1, w.x1), y = w.cur; let g;
    if (w.inv) { // sel: bütün kadraj suyun içinde
      c.save(); if (!w.tower) c.clip(this.basin(w));
      g = c.createLinearGradient(0, y, 0, y + 700); g.addColorStop(0, css(mix(wat, sun, 0.25), 0.3)); g.addColorStop(0.5, css(wat, 0.36)); g.addColorStop(1, css(mix(wat, ink, 0.6), 0.6)); c.fillStyle = g;
      if (w.tower) { // kulede su, soldan kabararak gelen bir duvardır
        const h = c.createLinearGradient(w.x0, 0, w.x0 + 240, 0); h.addColorStop(0, css(wat, 0)); h.addColorStop(1, css(wat, 0.36)); c.fillStyle = h; c.fillRect(w.x0, y, Math.max(0, e - w.x0), 1600);
      } else c.fillRect(a, y, e - a, 1600);
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 1.2; const a2 = w.tower ? Math.max(a, w.x0 + 120) : a;
      for (let i = 0; i < 9; i++) { c.strokeStyle = css(sun, 0.055); c.beginPath(); for (let px = a2; px <= e; px += 11) { const py = Math.max(y + 4, this.vy + i * 46 + Math.sin(px * 0.02 + T * 0.8 + i) * 12 + Math.sin(px * 0.047 - T + i * 2) * 7); px === a2 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); } c.restore();
    } else {
      // yansıma
      const sy = (y - this.vy) * v.s, hh = 74 * v.s, sx = (a - this.vx) * v.s, sw = (e - a) * v.s;
      const cx = clamp(sx, 0, this.W), cw = clamp(sx + sw, 0, this.W) - cx;
      c.save(); c.clip(this.basin(w));
      if (sy > hh && cw > 2) { c.save(); c.translate(0, 2 * y); c.scale(1, -1); const N = 7, q = 74 / N; for (let i = 0; i < N; i++) { c.globalAlpha = 0.42 * (1 - i / N) ** 1.4; const rip = Math.sin(T * 1.6 + i * 1.3) * i * 0.5; c.drawImage(cv, cx, sy - (i + 1) * q * v.s, cw, q * v.s, this.vx + cx / v.s + rip, y - (i + 1) * q, cw / v.s, q + 0.3); } c.restore(); }
      g = c.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, css(mix(wat, fog, 0.5), 0.2)); g.addColorStop(1, css(mix(wat, ink, 0.4), 0.66)); c.fillStyle = g; c.fillRect(a, y, e - a, w.floor - y + 3); c.restore();
    }
    // yüzey çizgisi
    for (const [o, al, lw] of [[0, 0.75, 1.3], [2.6, 0.22, 1]]) { if (y < this.vy - 10) break; c.strokeStyle = css(sun, al); c.lineWidth = lw; c.beginPath(); for (let x = a; x <= e; x += 7) { const d = Math.abs(x - this.s.p.x), k = d < 60 && Math.abs(this.s.p.y - y) < 50 ? Math.cos(d * 0.22 - T * 9) * (1 - d / 60) * 1.8 : 0, yy = y + o + Math.sin(x * 0.035 + T * 1.3) * 1.1 + Math.sin(x * 0.09 - T * 1.9) * 0.5 + k + this.waveAt(w, x); x === a ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); }
  }

  draw() {
    if (this.s.belly) { this.bellyScene(this.a, this.T); this.post.draw(this.a, null, { cx: 0.5, cy: 0.5, rad: 0, T: this.T, iris: 0, grain: 0.1, under: 1, calm: this.calm, fade: this.fade, flash: Math.max(this.flash, clamp((this.s.belly.still - 4.3) / 0.7, 0, 1)) }); return; }
    const s = this.s, v = this.view(), tr = this.trans, R = 0.62, busy = tr.t < R && !s.pro;
    const now = s.past || s.pro ? 'past' : 'now', other = s.past ? 'now' : 'past';
    let A = this.a, B = null;
    if (busy) { this.scene(this.a, other); this.scene(this.b, now); B = this.b; } else this.scene(this.a, now);
    const cx = (s.p.x - this.vx) / v.w, cy = (s.p.y - 24 - this.vy) / v.h, k = tr.t / R, low = 1 - s.breath / s.maxBreath;
    const beat = Math.max(0, Math.sin(this.T * lerp(5, 13, low))) ** 6;
    const iris = s.past && !s.finale ? clamp((low - 0.3) / 0.7, 0, 1) * (0.8 + beat * 0.12) : 0;
    this.post.draw(A, B, { cx, cy, rad: (1 - (1 - k) ** 2) * (v.w / v.h + 1), T: this.T, iris, grain: 0.085, under: s.past ? 1 : 0.15, calm: this.calm, fade: this.fade, flash: this.flash }); if (!busy && !s.dead) this.isit();
  }
}

export function keepsake(c, x, y, id, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
  if (id === 0) { c.beginPath(); c.moveTo(-7, 1); c.lineTo(7, 1); c.lineTo(4, 6); c.lineTo(-5, 6); c.fill(); line(c, 1.1, 0, 1, 0, -8); c.beginPath(); c.moveTo(0.8, -8); c.lineTo(6, -1); c.lineTo(0.8, -1); c.fill(); } // oyuncak kayık
  else if (id === 1) { disc(c, 0, 0, 6); c.fillStyle = '#dff1f2'; disc(c, 0, 0, 3.6); c.fillStyle = '#1d5f8c'; disc(c, 0, 0, 2); } // boncuk
  else if (id === 2) { c.lineWidth = 2; c.beginPath(); c.arc(-3.5, 0, 3.2, 0, TAU); c.stroke(); line(c, 2, 0, 0, 8, 0); line(c, 2, 5, 0, 5, 3); line(c, 2, 7.6, 0, 7.6, 3.4); } // anahtar
  else if (id === 3) { c.fillRect(-6, -7, 12, 14); c.fillStyle = 'rgba(255,240,210,.85)'; c.fillRect(-4.6, -5.6, 9.2, 9); c.fillStyle = 'rgba(60,30,24,.9)'; disc(c, -1.5, -1.6, 1.4); c.fillRect(-3, 0, 3, 3.4); disc(c, 2, -0.4, 1.1); c.fillRect(0.9, 0.8, 2.2, 2.6); } // fotoğraf
  else { c.beginPath(); c.moveTo(-3, -5); c.quadraticCurveTo(-4, 1, -6.5, 4); c.lineTo(6.5, 4); c.quadraticCurveTo(4, 1, 3, -5); c.fill(); c.lineWidth = 1.2; c.beginPath(); c.arc(0, -6, 2, 0, TAU); c.stroke(); disc(c, 0, 5.4, 1.6); } // çıngırak
  c.restore();
}

// ── Paralaks içerikleri
const ridge = (x, w, base, amp, r, k, step = 40) => { x.beginPath(); x.moveTo(-2, 100); for (let i = 0; i <= w + step; i += step) { const u = (k * w + i) * 0.004; x.lineTo(i, -base - amp * (0.5 + 0.5 * Math.sin(u * 1.7) * Math.cos(u * 0.63 + 1)) - Math.sin(u * 5.1) * amp * 0.12 - Math.round(2 + 2 * Math.sin(u * 3.3 + 2)) * amp * 0.09 - Math.sin(u * 23) * amp * 0.02); } x.lineTo(w + 2, 100); x.fill(); };
const LAYERS = [
  { n: 0, p: 0.06, w: 620, res: 0.6, d: 0.27, y: -22, fog: 0.75, draw(x, r, k, t, ch) {
    // kaya duvarı ve mağara evler
    if (ch === 10) { kumul(x, this.w, [[118, 1, 0.3], [84, 2, 0.1], [60, 3, 0.62]], r, 0.16); if (k % 2) kervan(x, 150 + r() * 160, -34, 0.62, 6); return; }
    if (k % 2 === 0) minaret(x, 190 + r() * 260, 40, 220, 8); ridge(x, this.w, 44, 74, r, k, 26);
    x.save(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.16})`; const px = r() * this.w, py = -30 - r() * 90; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 7); x.arc(px + 4, py - 7, 4, Math.PI, 0); x.lineTo(px + 8, py); x.fill(); } x.restore();
  } },
  { n: 1, p: 0.17, w: 700, res: 0.75, d: 0.36, y: 0, fog: 0.6, draw(x, r, k, t, ch, pal) {
    const past = t === 'past', w = this.w, ev = (px, y, bw, h, o) => { house(x, px, y, bw, h, r, o); x.fillRect(px, y - 1, bw, 130); };
    if (ch === 10) { kumul(x, w, [[96, 1, 0.55], [58, 2, 0.24], [40, 4, 0.8]], r, 0.22); if (k % 3 === 1) for (let i = 0; i < 4; i++) hurma(x, 300 + i * 34 + r() * 20, 26, 54 + r() * 34, r); return; }
    if (ch === 5) { // sahip olunanlar: üst üste yığılmış yapılar
      for (let i = 0; i < 11; i++) { const bw = 44 + r() * 40, h = 90 + r() * 190, px = r() * (w - bw); x.fillRect(px, 30 - h, bw, h + 80); for (let a = 0; a < h / 17 - 1; a++) for (let q = 0; q < bw / 13 - 1; q++) if (r() > 0.45) { x.save(); x.globalCompositeOperation = past ? 'source-over' : 'destination-out'; x.fillStyle = past ? 'rgba(255,240,190,.55)' : 'rgba(0,0,0,.3)'; x.fillRect(px + 5 + q * 13, 38 - h + a * 17, 6, 8); x.restore(); } } return;
    }
    if (ch === 6) { arches(x, -2, 40, w + 4, 210, 4); x.fillRect(-1, 30, w + 2, 90); return; }
    if (ch === 7) { ridge(x, w, 2, 22, r, k, 40); for (let i = 0; i < 4; i++) { const px = 70 + i * 165 + r() * 50; if (r() > 0.5) poplar(x, px, 6, 100 + r() * 90, r, !past); else frame(x, px, 10, r() * 9); } return; }
    if (ch === 9) { ridge(x, w, 2, 18, r, k, 40); const h = 150 + r() * 70, px = 170 + r() * 180; head(x, px, 26, h); x.save(); x.translate(px + h * 1.12, 26); x.scale(-1, 1); head(x, 0, 0, h * 0.94); x.restore(); return; }
    if (ch === 8) { ridge(x, w, 2, 18, r, k, 40); head(x, 190 + r() * 260, 30, 250 + r() * 60); return; }
    if (ch === 3) { // baraj gövdesi
      x.beginPath(); x.moveTo(-2, 100); x.lineTo(-2, -150); x.lineTo(w + 2, -150); x.lineTo(w + 2, 100); x.fill(); x.fillRect(0, -160, w, 5); for (let i = 0; i < w; i += 16) x.fillRect(i, -166, 2, 8);
      x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 30; i < w; i += 100) x.fillRect(i, -118, 34, 200); x.restore();
      if (past) { crane(x, 160 + r() * 90, -150, 190); crane(x, 480 + r() * 90, -150, 150); } else for (let i = 60; i < w; i += 200) { x.fillRect(i, -196, 3, 40); x.fillRect(i - 7, -197, 17, 3); }
      return;
    }
    if (!past && ch < 3) { // göl: yalnız minare ucu, ölü ağaç ve direkler görünür
      if (k % 2) minaret(x, 200 + r() * 300, 4, 78 + r() * 30, 8); x.fillRect(-1, -6, w + 2, 110);
      for (let i = 0; i < 4; i++) { const px = 40 + r() * (w - 80); if (r() > 0.45) poplar(x, px, 0, 34 + r() * 46, r, true); else { line(x, 2, px, 0, px - 2, -52); line(x, 1.6, px - 9, -44, px + 7, -44); } }
      return;
    }
    if (k % 2 === 0) minaret(x, 160 + r() * 360, 30, 226, 10); ridge(x, w, 8, 46, r, k, 40);
    for (let i = 0; i < 15; i++) { const px = r() * (w - 90) + 6, bw = 30 + r() * 42, lv = r() * 74; const y0 = 14 - lv; ev(px, y0, bw, 34 + r() * 36, { half: r() > 0.5, win: past && ch < 4 ? () => (r() > 0.42 ? 'rgba(255,226,160,.85)' : 'rgba(0,0,0,.12)') : null }); }
    for (let i = 0; i < 5; i++) poplar(x, 60 + r() * (w - 120), 10, 90 + r() * 70, r, !past);
  } },
  { n: 2, p: 0.42, w: 760, res: 0.55, d: 0.6, y: 26, fog: 0.42, draw(x, r, k, t, ch) {
    const past = t === 'past', w = this.w; if (ch === 10) { kumul(x, w, [[104, 1, 0.12], [48, 2, 0.5]], r, 0.3); return; } ridge(x, w, -4, 26, r, k, 30);
    if (ch === 5) { for (let i = 0; i < 3; i++) hoard(x, 120 + i * 240 + r() * 60, 30, r); return; }
    if (ch === 6) { arches(x, 60 + r() * 120, 40, 460, 330, 2); return; }
    if (ch === 7) { poplar(x, 200 + r() * 340, 22, 260 + r() * 90, r, !past); return; }
    if (ch === 9) { for (let i = 0; i < 5; i++) { x.save(); x.translate(80 + i * 150 + r() * 40, 30); x.rotate((r() - 0.5) * 0.34); const bw = 50 + r() * 40; house(x, 0, 0, bw, 90 + r() * 90, r, { half: true }); x.fillRect(0, -1, bw, 120); x.restore(); } return; }
    if (ch === 8) { for (let i = 0; i < 12; i++) { const px = r() * w; line(x, 3 + r() * 9, px, 60, px + (r() - 0.5) * 40, -456); } x.save(); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, -456, 0, -170); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, -460, w + 2, 300); x.restore(); return; }
    if (ch === 3) { for (let i = 0; i < 3; i++) { const px = 60 + i * 250 + r() * 90; if (r() > 0.5) pylon(x, px, 20, 220 + r() * 80); else { x.fillRect(px, -110 - r() * 60, 70, 200); x.fillRect(px + 80, -60, 40, 150); line(x, 5, px + 70, -80, px + 82, -80, px + 82, 0); } } return; }
    for (let i = 0; i < 7; i++) { const px = 120 + r() * (w - 260); if (r() > (ch === 1 || ch === 2 ? 0.55 : 0.25)) poplar(x, px, 16, 130 + r() * 170, r, !past); else { const bw = 60 + r() * 60; x.fillRect(px, 22, bw, 90); house(x, px, 24, bw, 50 + r() * 70, r, { half: true, win: past && ch < 4 ? () => (r() > 0.4 ? 'rgba(255,205,130,.8)' : 'rgba(0,0,0,.2)') : null }); } }
  } },
];
const FRONT = { n: 9, p: 1.45, w: 900, res: 0.22, d: 1, draw(x, r, k, t, ch, pal) {
  if (ch === 10) return; x.fillStyle = x.strokeStyle = css(pal[2], 0.94); x.lineCap = 'round'; const n = r() > 0.4 ? 1 : 2;
  for (let q = 0; q < n; q++) { const bx = r() * 800 + 50; if (ch === 3) { x.lineWidth = 12; x.beginPath(); x.moveTo(bx, 100); x.lineTo(bx + 20, -40 - r() * 60); x.stroke(); line(x, 4, bx - 60, 0, bx + 120, -30); } else for (let i = 0; i < 13; i++) { const h = 60 + r() * 120, b = (r() - 0.5) * 100, px = bx + (r() - 0.5) * 150; x.lineWidth = 3 + r() * 4; x.beginPath(); x.moveTo(px, 100); x.quadraticCurveTo(px + b * 0.2, 60 - h * 0.6, px + b, 60 - h); x.stroke(); if (t !== 'past' && r() > 0.5) disc(x, px + b, 60 - h, 5, 14); } }
} };
export { P as PALETTE, css, mix };
