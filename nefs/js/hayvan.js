// Dört ayaklılar: gerçek eklemler, yere basan ayaklar, bükülen omurga.
// Her hayvan aynı iskeletten çıkar; boy, duruş, baş ve tüy türe göre değişir. +x yönüne bakar, yer y = 0.
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (k) => k * k * (3 - 2 * k);
const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// hip/wi: sağrı ve omuz yüksekliği, len: ikisi arası, bel: karın çekikliği, boyun: [uzunluk, açı]
export const TUR = {
  aslan: { hip: 60, wi: 66, len: 66, gogus: 31, bel: 22, but: 13.5, omuz: 12.5, kemik: 4.5, pati: 7.6, boyun: [27, -0.3], bk: [17, 12], bas: 'kedi', bb: 1, yele: 1, kuyruk: 'puskul' },
  at: { hip: 72, wi: 74, len: 60, gogus: 28, bel: 23, but: 13, omuz: 11, kemik: 3.5, pati: 4.2, boyun: [38, -0.82], bk: [14.5, 7.4], bas: 'ot', bb: 1.05, kuyruk: 'at', sirt: 2, kulak: 5 },
  deve: { hip: 80, wi: 84, len: 62, gogus: 29, bel: 23, but: 11, omuz: 10.4, kemik: 3.7, pati: 5.6, boyun: [50, -0.62], bk: [12, 5.6], bas: 'ot', bb: 0.88, kuyruk: 'kisa', horguc: 1, kulak: 3 },
  koyun: { hip: 36, wi: 37, len: 34, gogus: 24, bel: 22, but: 9, omuz: 8.4, kemik: 2.3, pati: 2.8, boyun: [15, -0.5], bk: [9, 6], bas: 'ot', bb: 0.62, kuyruk: 'kisa', yun: 1, kulak: 5 },
  sirtlan: { hip: 48, wi: 63, len: 56, gogus: 28, bel: 19, but: 11, omuz: 12, kemik: 3.7, pati: 5.6, boyun: [31, -0.55], bk: [15.5, 10], bas: 'kopek', bb: 0.9, sirt: 1, kuyruk: 'kisa' },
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
      c.fillStyle = col; kemik(c, [ax - 1, ay - 2], kn, t.but * k, t.kemik * 1.75 * k); kemik(c, [lerp(ax, kn[0], 0.35) - 4, lerp(ay, kn[1], 0.3)], [lerp(kn[0], tk[0], 0.35), lerp(kn[1], tk[1], 0.35)], t.but * 0.72 * k, t.kemik * 1.35 * k); kemik(c, kn, tk, t.kemik * 1.7 * k, t.kemik * 0.92 * k); kemik(c, tk, [px, py - 2.6], t.kemik * 0.95 * k, t.kemik * 0.86 * k); this.pati(c, px, py, dn, an, k); };
    const on = (of, og, dx, col, k) => {
      let [fx, fy, dn, an] = this.ayak(of, og, 0, 10); const ax = W[0] + 2, ay = W[1] + t.gogus * 0.62; let px = ax + 1 + fx * 0.94 + dx, py = fy; if (sic) { px = lerp(px, W[0] + 38 + dx * 0.5, sic); py = lerp(py, W[1] + 24 + dx * 0.7, sic); an = lerp(an, -0.5, sic); } if (yat) { px = lerp(px, ax + 27 + dx, yat); py *= 1 - yat; }
      const ba = lerp(-1.5 - an * 0.85 * (dn ? 0.4 : -1), -2.7, Math.max(yat, sic * 0.5)), bl = [px + Math.cos(ba) * F3, py - 2.4 + Math.sin(ba) * F3], ds = ik(ax, ay, bl[0], bl[1], F1, F2, 1);
      c.fillStyle = col; kemik(c, [W[0] + 1, W[1] + 8], [ax, ay], t.omuz * k, t.omuz * 0.86 * k); kemik(c, [ax, ay], ds, t.omuz * 0.84 * k, t.kemik * 1.6 * k); kemik(c, ds, bl, t.kemik * 1.55 * k, t.kemik * 0.95 * k); kemik(c, bl, [px, py - 2.4], t.kemik * 0.95 * k, t.kemik * 0.95 * k); this.pati(c, px, py, dn, an, k); };
    arka(0.5, 0.12, 5, uzak, 0.94); on(0.75, 0.62, 6, uzak, 0.94);
    // kuyruk: kökünden ucuna gecikerek
    c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round'; { const n = 9, l = t.kuyruk === 'kisa' ? 2.9 : 6.4, P = [[H[0] - 9, H[1] + 2]]; let a = lerp(lerp(2.25, 2.95, g), 1.9, yat) + (sic ? 0.75 * sic : 0); for (let i = 0; i < n; i++) { a += (t.kuyruk === 'kisa' ? 0.02 : 0.06) * (1 - g * 0.7) * (i < 6 ? -1 : 2.6) + Math.sin(T * (g > 0.3 ? 7 : 1.6) - i * 0.6) * 0.075; P.push([P[i][0] + Math.cos(a) * l, Math.min(-1.5, P[i][1] + Math.sin(a) * l)]); } for (let i = 0; i < n; i++) { c.lineWidth = t.kuyruk === 'kisa' ? 5.6 - i * 0.35 : 4.6 - i * 0.3; c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[i + 1]); c.stroke(); } if (t.kuyruk === 'puskul' || t.kuyruk === 'at') for (let i = 0; i < 9; i++) { const e = P[n], an = a + (hash(i) - 0.5) * 0.9; c.lineWidth = 1.7; c.beginPath(); c.moveTo(e[0] - Math.cos(a) * 3, e[1] - Math.sin(a) * 3); c.lineTo(e[0] + Math.cos(an) * (6 + hash(i + 9) * 6), e[1] + Math.sin(an) * (6 + hash(i + 9) * 6)); c.stroke(); } }
    // gövde: sırt çizgisi, göğüs derinliği, çekik karın
    const G = t.gogus + br * 0.6, B = t.bel + br * 0.5 - flex * 1.6; egri(c, [[H[0] - 11, H[1] + 5], [H[0] - 2, H[1] - 3.2], [H[0] + 13, H[1] - 3 + bend * 0.3], [orta[0], orta[1] - 1.5], [W[0] - 13, W[1] + 0.6 + bend * 0.3], [W[0] + 1, W[1] - 4], [W[0] + 12, W[1] + 3], [W[0] + 16, W[1] + G * 0.55], [W[0] + 6, W[1] + G * 0.98], [W[0] - 13, W[1] + G], [orta[0] - 2, orta[1] + (G + B) / 2 - 1], [H[0] + 16, H[1] + B], [H[0] - 1, H[1] + t.but * 1.4], [H[0] - 12, H[1] + t.but]]);
    // boyun ve baş
    kemik(c, [nb[0] - 3, nb[1] + 5], N, t.bk[0], t.bk[1]);
    if (t.yele) this.yele(c, W, nb, N, na, g, T, ink); if (t.sirt) this.dik(c, H, W, orta, N, g, T, t.sirt === 2 ? 0.72 : 0);
    if (t.horguc) { c.beginPath(); c.moveTo(H[0] + 4, H[1] - 1); c.quadraticCurveTo(orta[0] - 12, orta[1] - 8, orta[0] - 5, orta[1] - 25); c.quadraticCurveTo(orta[0] + 3, orta[1] - 33, orta[0] + 11, orta[1] - 24); c.quadraticCurveTo(orta[0] + 17, orta[1] - 7, W[0] + 2, W[1] + 1); c.lineTo(W[0], W[1] + 12); c.lineTo(H[0], H[1] + 12); c.fill(); }
    if (t.yun) for (let i = 0; i < 22; i++) { const u = i / 21, x = lerp(H[0] - 9, W[0] + 12, u), top = lerp(H[1], W[1], u) - 2 - Math.sin(u * Math.PI) * 3; c.beginPath(); c.arc(x, top + 2, 5.6 + hash(i) * 1.6, 0, TAU); c.arc(x, top + 13, 6.4, 0, TAU); c.arc(x + 1, top + 21 + hash(i + 5) * 3, 4.6 + hash(i + 3), 0, TAU); c.fill(); }
    on(0.25, 0.5, 0, ink, 1); arka(0, 0, 0, ink, 1);
    this.kafa(c, N, ha, o.cene || 0, goz, ink, t.bb);
    if (t.yele) this.yele2(c, N, na, T, g, ink);
  }
  pati(c, x, y, dn, an, k) { const r = this.t.pati * k; c.save(); c.translate(x, y - r * 0.42); c.rotate(dn ? 0 : clamp(an, -0.4, 1.3) * 0.8); c.beginPath(); c.ellipse(r * 0.42, 0, r, r * 0.52, 0, 0, TAU); c.fill(); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(r * (0.72 + i * 0.26), r * (0.02 + i * 0.05), r * 0.34, r * 0.36, 0, 0, TAU); c.fill(); } c.restore(); }
  tel(c, x, y, a, l, w) { c.lineWidth = w; c.beginPath(); c.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); c.quadraticCurveTo(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, x + Math.cos(a + 0.28) * l, y + Math.sin(a + 0.28) * l); c.stroke(); }
  yele(c, W, nb, N, na, g, T) { // omuzdan başa kabaran kütle, kenarı tel tel
    const m = [lerp(nb[0], N[0], 0.42), lerp(nb[1], N[1], 0.42) + 3], ux = Math.cos(na), uy = Math.sin(na), R = 24; c.beginPath(); c.ellipse(m[0] - 1, m[1] + 2, R * 1.12, R * 0.98, na + 0.35, 0, TAU); c.fill();
    for (let i = 0; i < 84; i++) { const u = i / 84 * TAU, h = hash(i), ex = Math.cos(u) * R * 1.05, ey = Math.sin(u) * R * 0.92, x = m[0] + ex * ux - ey * uy, y = m[1] + 2 + ex * uy + ey * ux, a = lerp(u + na, 2.75, 0.34 + g * 0.3) + Math.sin(T * (2 + g * 5) + i * 0.7) * 0.1 + (hash(i + 200) - 0.5) * 0.5; if (Math.cos(u) > 0.86) continue; this.tel(c, x, y, a, 5 + h * 8 + g * 3, 3.4 - h); }
  }
  yele2(c, N, na, T, g) { for (let i = 0; i < 15; i++) { const u = -2.1 - i * 0.2, h = hash(i + 60), x = N[0] - 3 + Math.cos(u) * 11, y = N[1] + Math.sin(u) * 11.5; this.tel(c, x, y, lerp(u, 2.9, 0.42) + Math.sin(T * 3 + i) * 0.08, 7 + h * 6, 2.2); } for (let i = 0; i < 9; i++) this.tel(c, N[0] - 5 + i * 1.3, N[1] + 9, 1.75 + (hash(i + 90) - 0.5) * 0.5 + g * 0.4, 7 + hash(i + 30) * 8, 2.2); }
  dik(c, H, W, O, N, g, T, k0 = 0) { for (let i = 0; i < 40; i++) { const k = k0 + (1 - k0) * i / 39, a = k < 0.42 ? [lerp(H[0] + 8, O[0], k / 0.42), lerp(H[1] - 1, O[1], k / 0.42)] : k < 0.72 ? [lerp(O[0], W[0] + 2, (k - 0.42) / 0.3), lerp(O[1], W[1] - 3, (k - 0.42) / 0.3)] : [lerp(W[0] + 2, N[0] - 6, (k - 0.72) / 0.28), lerp(W[1] - 3, N[1] - 8, (k - 0.72) / 0.28)]; this.tel(c, a[0], a[1], lerp(-2.45, -2.9, g) + (hash(i) - 0.5) * 0.4 + Math.sin(T * 4 + i * 0.5) * 0.05, (k0 ? 9 : 3) + Math.sin(k * Math.PI) * 4 + hash(i + 7) * 3, k0 ? 2.4 : 1.7); } }
  kafa(c, N, a, cene, goz, ink, s) {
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
export function hayvanCiz(c, h, x, y, f, r) {
  const k = r.olcek || 1; c.save(); c.translate(x, y); c.scale(f * k, k); if (r.isik) { c.save(); c.translate((r.yon || 0) * f * 0.6, -0.8); h.ciz(c, r.isik, r.isik, null); c.restore(); } h.ciz(c, r.ink, r.uzak || r.ink, r.goz); c.restore();
}
