// Dört ayaklılar: gerçek eklemler, yere basan ayaklar, bükülen omurga.
// Her hayvan aynı iskeletten çıkar; boy, duruş, baş ve tüy türe göre değişir. +x yönüne bakar, yer y = 0.
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (k) => k * k * (3 - 2 * k);
const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// hip/wi: sağrı ve omuz yüksekliği, len: ikisi arası, bel: karın çekikliği, boyun: [uzunluk, açı]
export const TUR = {
  aslan: { hip: 60, wi: 66, len: 66, gogus: 31, bel: 22, but: 13.5, omuz: 12.5, kemik: 4.5, pati: 7.6, boyun: [27, -0.3], kav: -2, bk: [17, 12], bas: 'kedi', bb: 1, yele: 1, kuyruk: 'puskul' },
  at: { hip: 72, wi: 74, len: 60, gogus: 28, bel: 23, but: 13, omuz: 11, kemik: 3.5, pati: 4.2, boyun: [38, -0.82], kav: -3.4, ayak: 'toynak', bk: [15.5, 7.2], bas: 'ot', bb: 1.05, kuyruk: 'at', sirt: 2, kulak: 5 },
  deve: { hip: 80, wi: 84, len: 62, gogus: 33, bel: 24, but: 12, omuz: 10.6, kemik: 3.2, pati: 6, boyun: [54, -0.66], kav: 11, sakal: 1, ayak: 'taban', bk: [13, 5.2], bas: 'ot', bb: 0.88, kuyruk: 'kisa', horguc: 1, kulak: 3 },
  koyun: { hip: 36, wi: 37, len: 34, gogus: 24, bel: 22, but: 9, omuz: 8.4, kemik: 2.3, pati: 2.8, boyun: [15, -0.5], ayak: 'toynak', bk: [9, 6], bas: 'ot', bb: 0.62, kuyruk: 'kisa', yun: 1, kulak: 5 },
  sirtlan: { hip: 48, wi: 63, len: 56, gogus: 28, bel: 19, but: 11, omuz: 12, kemik: 3.7, pati: 5.6, boyun: [31, -0.55], kav: 2, bk: [15.5, 10], bas: 'kopek', bb: 0.9, sirt: 1, kuyruk: 'kisa' },
};

function ik(ax, ay, bx, by, l1, l2, dir) {
  const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.15), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir;
  return [ax + Math.cos(a + k) * l1, ay + Math.sin(a + k) * l1];
}
function kemik(c, a, b, ra, rb) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = Math.sin(t), k = Math.cos(t);
  c.beginPath(); c.moveTo(a[0] + s * ra, a[1] - k * ra); c.lineTo(b[0] + s * rb, b[1] - k * rb); c.arc(b[0], b[1], rb, t - Math.PI / 2, t + Math.PI / 2); c.lineTo(a[0] - s * ra, a[1] + k * ra); c.arc(a[0], a[1], ra, t + Math.PI / 2, t - Math.PI / 2); c.fill();
}
function egri(c, P) { // kapalı yumuşak çizgi
  c.beginPath(); const n = P.length, at = (i) => P[(i + n) % n]; c.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } c.fill();
}

// Uzuv: eklemden ekleme kesintisiz tek kontur. G: her durakta ön ve arka kalınlık; kas şişer, eklem incelir
function uzuv(c, P, G) {
  const n = P.length, A = [], B = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, [f, g] = G[i]; A.push([P[i][0] + (dy / d) * f, P[i][1] - (dx / d) * f]); B.push([P[i][0] - (dy / d) * g, P[i][1] + (dx / d) * g]); }
  egri(c, A.concat(B.reverse()));
}
const ara = (a, b, t, x = 0, y = 0) => [lerp(a[0], b[0], t) + x, lerp(a[1], b[1], t) + y];

export class Hayvan {
  constructor(tur) { this.t = TUR[tur]; this.tur = tur; this.ph = 0; this.v = 0; this.x = null; this.kv = 0; this.ka = 0; }
  // o: { v: hız (öne artı), cok: çöküp sokulma, sic: sıçrama 0..1, yat: yatma, bas: başın eğimi, cene: ağız açıklığı, sar: silkeleme, dt }
  adim(x, f, o) {
    const dt = o.dt; if (this.x === null) this.x = x; const dx = (x - this.x) * f; this.x = x; const v = o.v ?? (dt > 0 ? dx / dt : 0); this.v = lerp(this.v, v, 1 - Math.exp(-dt * 9));
    const g = this.gal = clamp((Math.abs(this.v) - 70) / 60, 0, 1), S = this.S = lerp(this.t.hip * 1.35, this.t.hip * 2.9, g); this.ph += (o.v !== undefined ? v * dt : dx) / S; this.o = o; this.T = (this.T || 0) + dt;
    // baş ve kuyruk gövdeden gecikir
    this.kv += ((o.bas || 0) - this.ka) * 160 * dt - this.kv * 17 * dt; this.ka += this.kv * dt;
  }
  ayak(ofW, ofG, L, lift) { // [x, y, basıyor mu, bilek açısı]
    const g = this.gal, du = lerp(0.64, 0.3, g), amp = lerp(this.S * du / 2, this.S * du / 2, g), u0 = this.ph + lerp(ofW, ofG, g), u = u0 - Math.floor(u0), mv = clamp(Math.abs(this.v) / 14, 0, 1);
    if (u < du) { const k = u / du; return [lerp(L * 0, amp * (1 - 2 * k), mv), 0, 1, lerp(0, (k - 0.5) * 0.7, mv)]; }
    const k = (u - du) / (1 - du), e = ease(k); return [lerp(0, -amp + 2 * amp * e, mv), -Math.sin(Math.PI * Math.pow(k, 0.8)) * lift * lerp(0.7, 1.5, g) * mv, 0, Math.sin(Math.PI * k) * 1.25 * mv * (k < 0.6 ? 1 : 0.4)];
  }
  iskelet() {
    const t = this.t, o = this.o, T = this.T, g = this.gal, w = this.ph * TAU, sic = o.sic || 0, yat = o.yat || 0, cok = o.cok || 0, br = Math.sin(T * (g > 0.3 ? 9 : 1.7)) * (g > 0.3 ? 0.6 : 0.9);
    const mv = clamp(Math.abs(this.v) / 14, 0, 1), flex = g * Math.sin(w + 0.4) * mv, dal = Math.sin(w * 2) * 1.1 * mv * (1 - g); // omurga: dörtnalda toplanıp açılır
    const dus = cok * 13 + yat * (t.hip - 17), hy0 = -t.hip + dus * (cok ? 0.8 : 1) + g * Math.sin(w - 0.6) * 4.4 - dal, wy0 = -t.wi + dus + yat * (t.wi - t.hip) * -0.4 + g * Math.sin(w + 1.4) * 4 + dal - sic * 10 + (o.egik || 0) * 15, uz = 1 + flex * 0.075 + sic * 0.1;
    const H = [-t.len / 2 * uz - 4, hy0 + sic * 7], W = [t.len / 2 * uz - 4, wy0], bend = flex * 5 - sic * 3.4 + cok * 1.5, orta = [(H[0] + W[0]) / 2, (H[1] + W[1]) / 2 + bend + 2.2];
    const na = t.boyun[1] + this.ka + cok * 0.42 + g * (0.2 + Math.sin(w + 0.9) * 0.07 * mv) + dal * 0.02 + yat * 0.45 + sic * 0.16 + br * 0.006, nb = [W[0] + 6, W[1] + 6], N = [nb[0] + Math.cos(na) * t.boyun[0], Math.min(nb[1] + Math.sin(na) * t.boyun[0], -12)], ha = clamp(0.18 + this.ka * 0.7 + cok * 0.1 + g * 0.1 + yat * 0.1, -1.1, 1.2) + (o.sar || 0);
    return { w, sic, yat, cok, br, mv, flex, dal, hy0, wy0, uz, H, W, bend, orta, na, nb, N, ha };
  }
  // Ağzın içi: tuttuğu şey buradan sarkar
  agiz(x, y, f, k = 1) { const { N, ha } = this.iskelet(), s = this.t.bb, a = ha + (this.o.cene || 0) * 0.3, X = N[0] + 1 + (Math.cos(a) * 18.5 - Math.sin(a) * 3.6) * s, Y = N[1] - 1 + (Math.sin(a) * 18.5 + Math.cos(a) * 3.6) * s; return [x + f * k * X, y + k * Y]; }
  ciz(c, ink, uzak, goz) {
    const t = this.t, o = this.o, T = this.T, g = this.gal, { w, sic, yat, cok, br, mv, flex, dal, hy0, wy0, uz, H, W, bend, orta, na, nb, N, ha } = this.iskelet();
    const ot = t.bas === 'ot', L1 = t.hip * (ot ? 0.35 : 0.41), L2 = t.hip * (ot ? 0.36 : 0.42), L3 = t.hip * 0.27, F1 = t.wi * (ot ? 0.29 : 0.33), F2 = t.wi * (ot ? 0.35 : 0.4), F3 = t.wi * 0.13, eklem = [];
    const arka = (of, og, dx, col, k) => {
      let [fx, fy, dn, an] = this.ayak(of, og, 0, 11); const ax = H[0] + 6, ay = H[1] + t.but * 0.55; let px = ax - 3 + fx * 0.94 + dx, py = fy; if (sic) { px = lerp(px, H[0] - 34 - dx, sic); py = lerp(py, -13 + dx * 0.6, sic); an = lerp(an, 1.5, sic); } if (yat) { px = lerp(px, ax + 15 + dx, yat); py *= 1 - yat; }
      const ta = lerp(lerp(-1.95 - an * 0.55, -1.72, cok), -2.98, yat), tk = [px + Math.cos(ta) * L3 + (sic ? -4 * sic : 0), py - 2.6 + Math.sin(ta) * L3], kn = ik(ax, ay, tk[0], tk[1], L1, L2, -1);
      const q = t.kemik * k, m = t.but * k, F = [px, py - 2.6]; c.fillStyle = col;
      uzuv(c, [[ax - 3, ay - t.but * 0.75], ara([ax, ay], kn, 0.12, -1), ara([ax, ay], kn, 0.55, -1), kn, ara(kn, tk, 0.28), ara(kn, tk, 0.7), tk, ara(tk, F, 0.45), ara(tk, F, 0.85), F], [[m * 0.7, m * 0.85], [m * 0.98, m * 1.12], [m * 0.8, m * 0.86], [q * 1.75, q * 1.5], [q * 1.35, q * 2.1], [q * 0.95, q * 1.15], [q * 1.05, q * 1.45], [q * 0.74, q * 0.82], [q * 0.82, q * 0.95], [q * 0.95, q * 0.95]]); this.pati(c, px, py, dn, an, k); };
    const on = (of, og, dx, col, k) => {
      let [fx, fy, dn, an] = this.ayak(of, og, 0, 10); const ax = W[0] + 2, ay = W[1] + t.gogus * 0.62; let px = ax + 1 + fx * 0.94 + dx, py = fy; if (sic) { px = lerp(px, W[0] + 38 + dx * 0.5, sic); py = lerp(py, W[1] + 24 + dx * 0.7, sic); an = lerp(an, -0.5, sic); } if (yat) { px = lerp(px, ax + 27 + dx, yat); py *= 1 - yat; }
      const ba = lerp(-1.5 - an * 0.85 * (dn ? 0.4 : -1), -2.7, Math.max(yat, sic * 0.5)), bl = [px + Math.cos(ba) * F3, py - 2.4 + Math.sin(ba) * F3], ds = ik(ax, ay, bl[0], bl[1], F1, F2, 1);
      const q = t.kemik * k, m = t.omuz * k, F = [px, py - 2.4]; c.fillStyle = col;
      uzuv(c, [[W[0] - 1, W[1] + (t.horguc ? 14 : 6)], ara([W[0], W[1] + 6], [ax, ay], 0.55, 1), [ax, ay], ara([ax, ay], ds, 0.55), ds, ara(ds, bl, 0.3), ara(ds, bl, 0.75), bl, ara(bl, F, 0.5), F], [[m * 0.8, m * 0.95], [m * 1.08, m * 1.1], [m * 0.98, m * 0.92], [q * 1.9, q * 2.1], [q * 1.45, q * 1.75], [q * 1.35, q * 1.4], [q * 0.92, q * 0.92], [q * 1.12, q * 1.02], [q * 0.82, q * 0.86], [q * 0.95, q * 0.95]]); this.pati(c, px, py, dn, an, k); };
    if (yat < 0.5) { arka(0.5, 0.12, 5, uzak, 0.94); on(0.75, 0.62, 6, uzak, 0.94); }
    // kuyruk: kökünden ucuna gecikerek
    c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round'; { const n = 9, l = t.kuyruk === 'kisa' ? 2.9 : 6.4, P = [[H[0] - 9, H[1] + 2]]; let a = lerp(lerp(2.25, 2.95, g), 1.9, yat) + (sic ? 0.75 * sic : 0); for (let i = 0; i < n; i++) { a += (t.kuyruk === 'kisa' ? 0.02 : 0.06) * (1 - g * 0.7) * (i < 6 ? -1 : 2.6) + Math.sin(T * (g > 0.3 ? 7 : 1.6) - i * 0.6) * 0.075; P.push([P[i][0] + Math.cos(a) * l, Math.min(-1.5, P[i][1] + Math.sin(a) * l)]); } for (let i = 0; i < n; i++) { c.lineWidth = t.kuyruk === 'kisa' ? 5.6 - i * 0.35 : 4.6 - i * 0.3; c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[i + 1]); c.stroke(); } if (t.kuyruk === 'puskul' || t.kuyruk === 'at') for (let i = 0; i < 9; i++) { const e = P[n], an = a + (hash(i) - 0.5) * 0.9; c.lineWidth = 1.7; c.beginPath(); c.moveTo(e[0] - Math.cos(a) * 3, e[1] - Math.sin(a) * 3); c.lineTo(e[0] + Math.cos(an) * (6 + hash(i + 9) * 6), e[1] + Math.sin(an) * (6 + hash(i + 9) * 6)); c.stroke(); } }
    // gövde: sırt çizgisi, göğüs derinliği, çekik karın
    const G = t.gogus + br * 0.6, B = t.bel + br * 0.5 - flex * 1.6; egri(c, [[H[0] - 11, H[1] + 5], [H[0] - 2, H[1] - 3.2], [H[0] + 13, H[1] - 3 + bend * 0.3], [orta[0], orta[1] - 1.5], [W[0] - 13, W[1] + 0.6 + bend * 0.3], [W[0] + 1, W[1] - 4], [W[0] + 12, W[1] + 3], [W[0] + 16, W[1] + G * 0.55], [W[0] + 6, W[1] + G * 0.98], [W[0] - 13, W[1] + G], [orta[0] - 2, orta[1] + (G + B) / 2 - 1], [H[0] + 16, H[1] + B], [H[0] - 1, H[1] + t.but * 1.4], [H[0] - 12, H[1] + t.but]]);
    // boyun ve baş
    { const e = t.kav || 0, ux = Math.cos(na), uy = Math.sin(na), [a0, a1] = t.bk, O = (u, w2) => [lerp(nb[0] - 3, N[0], u) - uy * e * w2, lerp(nb[1] + 5, N[1], u) + ux * e * w2];
      uzuv(c, [[W[0] - 8, W[1] + a0 * 0.75], O(0.05, 0.3), O(0.3, 1), O(0.58, 0.75), O(0.85, 0.15), [N[0] + ux * 3, N[1] + uy * 3]], [[a0 * 0.8, a0 * 0.95], [a0 * 0.92, a0 * 1.08], [lerp(a0, a1, 0.4), lerp(a0, a1, 0.36)], [lerp(a0, a1, 0.72), lerp(a0, a1, 0.66)], [a1 * 1.02, a1 * 1.02], [a1 * 0.85, a1 * 0.85]]);
      c.strokeStyle = ink; if (t.sakal) for (let i = 0; i < 26; i++) { const u = 0.08 + i * 0.032, p = O(u, u < 0.6 ? 1 : 0.4), w2 = lerp(a0, a1, u) * 0.8; this.tel(c, p[0] - uy * w2, p[1] + ux * w2, 1.75 + (hash(i + 4) - 0.5) * 0.5 + Math.sin(T * 1.6 + i * 0.4) * 0.07, 4 + hash(i) * 6 * (1 - Math.abs(u - 0.4)), 1.3); } }
    if (t.yele) this.yele(c, W, nb, N, na, g, T, ink); if (t.sirt) this.dik(c, H, W, orta, N, g, T, t.sirt === 2 ? 0.72 : 0);
    if (t.horguc) { const ox = orta[0] + 1, oy = orta[1]; egri(c, [[H[0] - 2, H[1] - 1], [H[0] + 12, H[1] - 5], [ox - 13, oy - 15], [ox - 5, oy - 27], [ox + 4, oy - 28], [ox + 13, oy - 17], [ox + 20, oy - 5], [W[0] + 2, W[1] - 2], [W[0] - 6, W[1] + 14], [H[0] + 6, H[1] + 14]]); for (let i = 0; i < 14; i++) this.tel(c, ox - 7 + i * 1.1, oy - 26 + Math.abs(i - 6) * 0.7, -2.3 + i * 0.07 + (hash(i) - 0.5) * 0.4, 3 + hash(i + 2) * 4, 1.3); }
    if (t.yun) for (let i = 0; i < 22; i++) { const u = i / 21, x = lerp(H[0] - 9, W[0] + 12, u), top = lerp(H[1], W[1], u) - 2 - Math.sin(u * Math.PI) * 3; c.beginPath(); c.arc(x, top + 2, 5.6 + hash(i) * 1.6, 0, TAU); c.arc(x, top + 13, 6.4, 0, TAU); c.arc(x + 1, top + 21 + hash(i + 5) * 3, 4.6 + hash(i + 3), 0, TAU); c.fill(); }
    on(0.25, 0.5, 0, ink, 1); arka(0, 0, 0, ink, 1);
    this.kafa(c, N, ha, o.cene || 0, goz, ink, t.bb);
    if (t.yele) this.yele2(c, N, na, T, g, ink);
  }
  // Işık ve tüy: yalnız bedenin üstüne düşer
  tuy(c, isik) {
    const t = this.t, { H, W, orta, nb, N, na } = this.iskelet(), T = this.T, g = this.gal; c.globalCompositeOperation = 'source-atop'; const nur = (x, y, r, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, isik(a)); q.addColorStop(1, isik(0)); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const top = Math.min(H[1], W[1]) - 6, q = c.createLinearGradient(0, top, 0, top + t.gogus * 0.9); q.addColorStop(0, isik(0.17)); q.addColorStop(1, isik(0)); c.fillStyle = q; c.fillRect(-160, -200, 340, 220);
    nur(W[0] + 3, W[1] + t.gogus * 0.36, t.omuz * 1.5, 0.2); nur(H[0] + 5, H[1] + t.but * 0.8, t.but * 1.4, 0.2); nur(lerp(nb[0], N[0], 0.5), lerp(nb[1], N[1], 0.5) - 5, t.bk[0], 0.16); nur(N[0] + 6, N[1] - 4, 13, 0.18); if (t.horguc) nur(orta[0] + 2, orta[1] - 20, 20, 0.16);
    c.lineCap = 'round'; for (let i = 0; i < 120; i++) { const u = hash(i), v = hash(i + 300), x = lerp(H[0] - 8, W[0] + 12, u), y0 = lerp(H[1], W[1], u), y = y0 + v * v * t.gogus * 0.9; c.strokeStyle = isik(0.2 * (1 - v)); this.tel(c, x, y, 2.75 - v * 0.7 + (hash(i + 90) - 0.5) * 0.5, 3 + hash(i + 7) * 4, 0.6); }
    for (let i = 0; i < 40; i++) { const u = hash(i + 500), x = lerp(nb[0], N[0], u), y = lerp(nb[1], N[1], u) + (hash(i + 610) - 0.6) * t.bk[1] * 1.6; c.strokeStyle = isik(0.16); this.tel(c, x, y, na + Math.PI + 0.5 + (hash(i + 30) - 0.5) * 0.6, 3 + hash(i) * 4, 0.6); }
    if (t.yele) for (let i = 0; i < 90; i++) { const u = hash(i + 700) * TAU, R2 = 5 + hash(i + 800) * 20, mx = lerp(nb[0], N[0], 0.42), my = lerp(nb[1], N[1], 0.42) + 5; c.strokeStyle = isik(0.12 + 0.2 * Math.max(0, -Math.sin(u))); this.tel(c, mx + Math.cos(u) * R2, my + Math.sin(u) * R2, lerp(u, 2.7, 0.5) + Math.sin(T * (2 + g * 5) + i) * 0.08, 6 + hash(i + 900) * 7, 0.8); }
    c.globalCompositeOperation = 'source-over';
  }
  goz(c, N, a, renk, ink) { const s = this.t.bb, ot = this.t.bas === 'ot', dv = this.t.horguc; c.save(); c.translate(N[0] + (ot ? 0 : 1), N[1] - (ot ? 0 : 1)); c.rotate(ot ? a + (dv ? 0.36 : 0.42) : a - (this.o.cene || 0) * 0.22); c.scale(s, s); const [x, y, rx, ry, e] = dv ? [5.4, -4.2, 1.6, 0.95, 0.1] : ot ? [5, -3.6, 1.5, 1.1, 0.3] : [7, -4.9, 1.5, 0.68, 0.42]; c.fillStyle = renk; c.beginPath(); c.ellipse(x, y, rx, ry, e, 0, TAU); c.fill(); c.fillStyle = ink; c.beginPath(); c.ellipse(x + 0.2, y, ry * 0.5, ry * 0.85, e, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - rx * 1.3, y - ry * 0.7); c.quadraticCurveTo(x, y - ry * 1.7, x + rx * 1.4, y - ry * 0.2); c.stroke(); c.restore(); }
  pati(c, x, y, dn, an, k) { const r = this.t.pati * k; if (this.t.ayak) { c.save(); c.translate(x, y); c.rotate(dn ? 0 : clamp(an, -0.4, 1.3) * 0.8); c.beginPath(); if (this.t.ayak === 'toynak') { c.moveTo(-r * 0.62, -r * 1.15); c.lineTo(r * 0.72, -r * 1.05); c.lineTo(r * 1.25, 0); c.lineTo(-r * 0.72, 0); } else { c.moveTo(-r * 0.6, -r * 0.75); c.quadraticCurveTo(r * 0.5, -r * 0.95, r * 1.2, -r * 0.34); c.quadraticCurveTo(r * 1.5, 0, r * 1.05, 0); c.lineTo(-r * 0.72, 0); c.quadraticCurveTo(-r, -r * 0.3, -r * 0.6, -r * 0.75); } c.fill(); c.restore(); return; } c.save(); c.translate(x, y - r * 0.42); c.rotate(dn ? 0 : clamp(an, -0.4, 1.3) * 0.8); c.beginPath(); c.ellipse(r * 0.42, 0, r, r * 0.52, 0, 0, TAU); c.fill(); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(r * (0.72 + i * 0.26), r * (0.02 + i * 0.05), r * 0.34, r * 0.36, 0, 0, TAU); c.fill(); } c.restore(); }
  tel(c, x, y, a, l, w) { c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); c.quadraticCurveTo(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, x + Math.cos(a + 0.28) * l, y + Math.sin(a + 0.28) * l); c.stroke(); }
  yele(c, W, nb, N, na, g, T) { // omuzdan başa kabaran kütle, kenarı tel tel
    const m = [lerp(nb[0], N[0], 0.42), lerp(nb[1], N[1], 0.42) + 3], ux = Math.cos(na), uy = Math.sin(na), R = 24; c.beginPath(); c.ellipse(m[0] - 1, m[1] + 2, R * 1.12, R * 0.98, na + 0.35, 0, TAU); c.fill();
    for (let i = 0; i < 84; i++) { const u = i / 84 * TAU, h = hash(i), ex = Math.cos(u) * R * 1.05, ey = Math.sin(u) * R * 0.92, x = m[0] + ex * ux - ey * uy, y = m[1] + 2 + ex * uy + ey * ux, a = lerp(u + na, 2.75, 0.34 + g * 0.3) + Math.sin(T * (2 + g * 5) + i * 0.7) * 0.1 + (hash(i + 200) - 0.5) * 0.5; if (Math.cos(u) > 0.86) continue; this.tel(c, x, y, a, 5 + h * 8 + g * 3, 3.4 - h); }
  }
  yele2(c, N, na, T, g) { for (let i = 0; i < 15; i++) { const u = -2.1 - i * 0.2, h = hash(i + 60), x = N[0] - 3 + Math.cos(u) * 11, y = N[1] + Math.sin(u) * 11.5; this.tel(c, x, y, lerp(u, 2.9, 0.42) + Math.sin(T * 3 + i) * 0.08, 7 + h * 6, 2.2); } for (let i = 0; i < 9; i++) this.tel(c, N[0] - 5 + i * 1.3, N[1] + 9, 1.75 + (hash(i + 90) - 0.5) * 0.5 + g * 0.4, 7 + hash(i + 30) * 8, 2.2); }
  dik(c, H, W, O, N, g, T, k0 = 0) { for (let i = 0; i < 40; i++) { const k = k0 + (1 - k0) * i / 39, a = k < 0.42 ? [lerp(H[0] + 8, O[0], k / 0.42), lerp(H[1] - 1, O[1], k / 0.42)] : k < 0.72 ? [lerp(O[0], W[0] + 2, (k - 0.42) / 0.3), lerp(O[1], W[1] - 3, (k - 0.42) / 0.3)] : [lerp(W[0] + 2, N[0] - 6, (k - 0.72) / 0.28), lerp(W[1] - 3, N[1] - 8, (k - 0.72) / 0.28)]; this.tel(c, a[0], a[1], lerp(-2.45, -2.9, g) + (hash(i) - 0.5) * 0.4 + Math.sin(T * 4 + i * 0.5) * 0.05, (k0 ? 9 : 3) + Math.sin(k * Math.PI) * 4 + hash(i + 7) * 3, k0 ? 2.4 : 1.7); } }
  kafa(c, N, a, cene, goz, ink, s) {
    if (this.t.horguc) { // deve: sarkık yarık dudak, ağır göz kapağı, küçük kulak
      c.save(); c.translate(N[0], N[1]); c.rotate(a + 0.36); c.scale(s, s); c.fillStyle = ink; c.save(); c.translate(3, 5); c.rotate(cene * 0.5 + 0.06); c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(10, 0, 20, 0.4); c.quadraticCurveTo(24.4, 2, 22, 5); c.quadraticCurveTo(18, 7.2, 12, 5.4); c.quadraticCurveTo(2, 6.4, -6, 3); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(-11.5, -6, -4, -8.6); c.quadraticCurveTo(1, -10.6, 6, -8.4); c.quadraticCurveTo(11, -5.6, 17, -5.6); c.quadraticCurveTo(24.4, -6, 28, -2); c.quadraticCurveTo(30.4, 1.6, 28.6, 5.6); c.quadraticCurveTo(26.6, 8.4, 24, 6); c.quadraticCurveTo(18, 4.6, 11, 6.2); c.quadraticCurveTo(4, 9.4, -4, 8.6); c.quadraticCurveTo(-9, 8, -10, 4); c.fill();
      const oy = Math.sin(this.T * 0.9) > 0.86 ? Math.sin(this.T * 21) * 0.3 : 0; for (const [x, d] of [[-7, -0.5], [-4, -0.24]]) { c.save(); c.translate(x, -7); c.rotate(d + oy); c.beginPath(); c.moveTo(-1.7, 1.4); c.quadraticCurveTo(-2.4, -4, 0, -5.6); c.quadraticCurveTo(2.2, -3.4, 1.7, 1.4); c.fill(); c.restore(); } for (let i = 0; i < 9; i++) this.tel(c, -8 + i * 1.3, -7.6, -2.2 + i * 0.1, 2.6 + hash(i + 40) * 2.4, 1); 
      if (goz) { c.fillStyle = goz; c.beginPath(); c.ellipse(5.4, -4.4, 1.5, 0.8, 0.1, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath(); c.moveTo(3.4, -5.4); c.quadraticCurveTo(5.4, -6, 7.8, -4.4); c.stroke(); } c.restore(); return;
    }
    if (this.t.bas === 'ot') { // otçul başı: uzun yüz, yanda göz, oynak kulak
      c.save(); c.translate(N[0], N[1]); c.rotate(a + 0.42); c.scale(s, s); c.fillStyle = ink; c.save(); c.translate(4, 5); c.rotate(cene * 0.5); c.beginPath(); c.moveTo(-6, -4); c.lineTo(21, 0); c.quadraticCurveTo(24, 3, 20, 4.6); c.quadraticCurveTo(8, 6, -6, 3); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-10, 3); c.quadraticCurveTo(-10, -8, -1, -9); c.quadraticCurveTo(9, -8, 17, -4.4); c.quadraticCurveTo(26, -3, 27.4, 1); c.quadraticCurveTo(28, 5.6, 23, 6.4); c.quadraticCurveTo(12, 6.4, 5, 8.4); c.quadraticCurveTo(-4, 10, -10, 3); c.fill();
      const ku = this.t.kulak, oy = Math.sin(this.T * 0.9) > 0.86 ? Math.sin(this.T * 21) * 0.3 : 0; for (const [x, d] of [[-5, 0], [-1.4, 0.24]]) { c.save(); c.translate(x, -7.4); c.rotate((this.t.yun ? -1.5 : -0.42) + d + oy); c.beginPath(); c.moveTo(-ku * 0.36, 1); c.quadraticCurveTo(-ku * 0.5, -ku, 0, -ku * 1.6); c.quadraticCurveTo(ku * 0.56, -ku * 0.8, ku * 0.4, 1); c.fill(); c.restore(); }
      if (goz) { c.fillStyle = goz; c.beginPath(); c.ellipse(5, -3.6, 1.3, 0.9, 0.3, 0, TAU); c.fill(); } c.restore(); return;
    }
    const kedi = this.t.bas === 'kedi', ust = -cene * 0.22, alt = cene * 0.62; c.save(); c.translate(N[0] + 1, N[1] - 1); c.rotate(a); c.scale(s, s); c.fillStyle = c.strokeStyle = ink; c.lineJoin = 'round';
    // alt çene üsttekinin arkasından çıkar
    c.save(); c.translate(3, 4.5); c.rotate(alt); c.beginPath(); if (kedi) { c.moveTo(-8, -3); c.lineTo(17, -0.6); c.lineTo(19.4, 0.4); c.quadraticCurveTo(20.6, 4.4, 16.6, 6.2); c.quadraticCurveTo(6, 8.6, -7, 5.4); } else { c.moveTo(-8, -3); c.lineTo(20, -0.8); c.quadraticCurveTo(22, 1.2, 19, 3.4); c.quadraticCurveTo(8, 7, -7, 5); } c.fill(); if (cene > 0.12) { c.lineWidth = 0.1; for (const [x, h, w] of kedi ? [[15.6, 4.6, 1.2], [11, 2, 1.3], [8, 2.2, 1.4]] : [[17, 4.2, 1.1], [13, 2, 1.2], [9.6, 2.4, 1.3]]) { c.beginPath(); c.moveTo(x - w, 0); c.quadraticCurveTo(x - w * 0.2, -h * 0.6, x + 0.5, -h); c.quadraticCurveTo(x + w * 0.9, -h * 0.4, x + w, 0); c.fill(); } } c.restore();
    c.rotate(ust); c.beginPath(); if (kedi) { c.moveTo(-11, 1); c.quadraticCurveTo(-11.5, -9.5, -2, -11.4); c.quadraticCurveTo(5.4, -11.8, 9.4, -7.4); c.quadraticCurveTo(14.4, -5.9, 19.6, -5.1); c.quadraticCurveTo(22.6, -4.6, 22.6, -2.2); c.quadraticCurveTo(23, 2.2, 20.4, 4.1); c.quadraticCurveTo(15, 5.6, 8.6, 4.4); c.quadraticCurveTo(0, 8.8, -9, 7.4); } else { c.moveTo(-10, 2); c.quadraticCurveTo(-10.5, -8.5, -2, -9.8); c.quadraticCurveTo(4.4, -10.4, 8.4, -6.4); c.quadraticCurveTo(15, -4.7, 21.4, -4.3); c.quadraticCurveTo(24.4, -4, 24.4, -1.9); c.quadraticCurveTo(24.4, 1.5, 21.4, 2.8); c.quadraticCurveTo(14, 4.2, 7, 4); c.quadraticCurveTo(-1, 7.6, -8, 6.6); } c.fill();
    if (cene > 0.12) for (const [x, h, w] of kedi ? [[18, 6.6, 1.7], [12.4, 2.4, 1.6], [8.8, 2.8, 1.7]] : [[19.6, 5.6, 1.5], [14.6, 2.2, 1.4], [10.6, 2.8, 1.6]]) { c.beginPath(); c.moveTo(x - w, 3); c.quadraticCurveTo(x - w * 0.7, 3 + h * 0.6, x - 0.6, 3 + h); c.quadraticCurveTo(x + w * 0.7, 3 + h * 0.5, x + w, 3); c.fill(); }
    // kulak
    const ku = -0.2 - (this.gal || 0) * 0.55 - (cene > 0.4 ? 0.4 : 0); for (const [x, y, r] of kedi ? [[-5.4, -9.4, 5], [-1.2, -10.4, 4.2]] : [[-5.6, -8, 6.6], [-0.8, -8.8, 5.6]]) { c.save(); c.translate(x, y); c.rotate(ku); c.beginPath(); c.moveTo(-r * 0.62, r * 0.4); c.bezierCurveTo(-r * 0.86, -r * 0.7, -r * 0.3, -r * 1.24, r * 0.06, -r * 1.2); c.bezierCurveTo(r * 0.6, -r * 1.05, r * 0.72, -r * 0.2, r * 0.62, r * 0.5); c.fill(); c.restore(); }
    if (goz) { c.fillStyle = goz; c.beginPath(); c.ellipse(7, -4.9, 1.5, 0.62, 0.42, 0, TAU); c.fill(); } c.restore();
  }
}
// Hayvanı dünyaya çizer: kenar ışığı bedenin üst kıyısında kalır
let TV = null, TV2 = null;
export function hayvanCiz(c, h, x, y, f, r) {
  const k = r.olcek || 1, S = 3, W = 320, Hh = 210, X = 150, Y = 184; TV ||= Object.assign(document.createElement('canvas'), { width: W * S, height: Hh * S }); TV2 ||= Object.assign(document.createElement('canvas'), { width: W * S, height: Hh * S });
  const o = TV.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, W * S, Hh * S); o.setTransform(S, 0, 0, S, X * S, Y * S); o.save(); o.beginPath(); o.rect(-X, -Y, W, Y + 0.8); o.clip(); h.ciz(o, r.ink, r.uzak || r.ink, null);
  const m = /[\d.]+/g, ren = (r.isik || r.tuy || r.ink).startsWith('#') ? [90, 90, 90] : (r.isik || r.tuy || r.ink).match(m).slice(0, 3); if (r.isik || r.tuy) h.tuy(o, (a) => `rgba(${ren.join()},${a})`); o.restore(); if (r.goz) { const { N, ha } = h.iskelet(); h.goz(o, N, ha, r.goz, r.ink); }
  c.save(); c.translate(x, y); c.scale(f * k, k); if (r.isik) { const q = TV2.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(TV, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = r.isik; q.fillRect(0, 0, W * S, Hh * S); c.drawImage(TV2, -X + (r.yon || 0) * f * 0.6, -Y - 0.8, W, Hh); } c.drawImage(TV, -X, -Y, W, Hh); c.restore();
}
