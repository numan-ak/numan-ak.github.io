// Canlılar: tohum, sinek, ağ, karınca ve deve. Her birinin tek kuralı vardır ve kural hep aynı kalır.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

export function canliBas(s) {
  const L = s.L;
  // tohumlar: st 0 yerde, 1 elde, 2 toprakta. soy: 'incir' yukarı büyür, 'zeytin' yana
  s.tohum = L.tohumlar.map((q) => ({ ...q, x0: q.x, st: 0, k: 0, yer: -1 })); s.elde = null;
  s.sinek = L.sinek ? { x: L.sinek.hx, y: L.sinek.hy - 40, vx: 0, vy: 0, st: 'uzak', t: 0, muhur: { x: L.sinek.hx, y: L.sinek.hy, st: 0, vy: 0 }, ag: 1 } : null;
  s.karinca = L.karinca ? { sak: 0, gor: 0 } : null;
  s.deve = L.deve ? { x: L.deve.x0 + 90, y: L.deve.y, k: 0, st: 'bekler', t: 0, i: 0, v: 0, yol: 0, fir: 0, ik: 0, bin: 0 } : null; s.kum = 0;
  s.kpr = s.kprT = 0; s.gul = { a: 0, w: 0, v: 0, c: 0, gec: 0, itv: 0, tut: 0, zor: 0, yor: 0, hasar: 0 }; s.tb = { y: 0, k: 0, d: 0, tas: false, var: false };
}
// Ağaca bağlı dal ve gövde yalnız ağaç büyümüşse, yalnız bugün vardır
export const agacVar = (s, o) => { const q = s.tohum[o.agac]; return q.st === 2 && q.yer === o.yer && q.k >= 1 && !s.past; };

export function canliEl(s, e) { // el: tohumu alır, diker, söker
  const p = s.p, d = s.deve; if (!p.ground || s.load) return false;
  if (d && d.st === 'bekler' && d.k > 0.96 && Math.abs(p.x - d.x) < 58 && d.x < s.L.deve.x1 - 120) { s.near = 'bin'; if (e) { d.st = 'biner'; d.t = 0; d.ax = p.x; d.ay = p.y; p.state = 'deve'; p.low = false; p.vx = p.vy = 0; s.near = null; s.emit('bindi', { x: d.x }); } return true; }
  if (s.elde !== null) {
    const q = s.tohum[s.elde], t = s.L.toprak.findIndex((o) => Math.abs(o.x - p.x) < 26 && Math.abs(o.y - p.y) < 8), dolu = t >= 0 && s.tohum.some((o) => o.st === 2 && o.yer === t);
    if (t >= 0 && !dolu) { s.near = 'dik'; if (e) { p.eg = 0.5; s.elde = null; q.x = s.L.toprak[t].x; q.y = s.L.toprak[t].y; if (s.past) { q.st = 2; q.yer = t; q.k = 0; s.emit('dikti', { x: q.x, soy: q.soy }); } else { q.st = 0; s.emit('filiz', { x: q.x }); } } return true; }
    s.near = 'birak'; if (e) { s.elde = null; q.st = 0; q.x = p.x + p.face * 9; q.y = p.y; s.emit('put', { x: q.x }); } return true;
  }
  const i = s.tohum.findIndex((q) => (q.st === 0 || (q.st === 2 && s.past)) && Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 12); if (i < 0) return false;
  s.near = 'al'; if (e) { const q = s.tohum[i]; if (q.st === 2) s.emit('soktu', { x: q.x }); q.st = 1; q.yer = -1; q.k = 0; s.elde = i; p.eg = 0.42; s.emit('pick', { x: q.x, kucuk: true, soy: q.soy }); } return true;
}

export function canliAdim(s, inp, dt) {
  const L = s.L, p = s.p;
  for (const q of s.tohum) { if (q.st === 1) { q.x = p.x + p.face * 6; q.y = p.y - 14; } else if (q.st === 2 && !s.past && q.k < 1) { if (!q.k) s.emit('buyur', { x: q.x, soy: q.soy }); q.k = Math.min(1, q.k + dt / 3.4); } }
  kopru(s, dt); kule(s, inp, dt);
  if (s.sinek) sinek(s, dt); if (s.karinca) karinca(s, dt); if (s.deve) deve(s, inp, dt);
}
// Köprü: her taş, geleceği adımdan az önce yerine konur. Koşan boşluğa basar
function kopru(s, dt) {
  const D = s.L.kopru, p = s.p; if (!s.past || p.x < D.x0 - 90 || p.x > D.x1 + 40) { s.kpr = s.kprT = 0; return; }
  s.kprT += dt; const k = Math.min(D.n, Math.max(0, (s.kprT - 0.25) * 3.1)); if ((k | 0) > (s.kpr | 0)) s.emit('taskondu', { i: k | 0, x: D.x0 + 48 + (k | 0) * 31 - 15 }); s.kpr = k;
}
// Gülle: gerçek sarkaç. Kız onun yanında hafiftir; kuvveti sınırlıdır, gülle bıraktığı yerden öteye kendiliğinden gelmez
// Ağırlık (G/len)·sin a ile geri çeker. En çok g·0,215 karşılayabilir: çekişin sınırı buradan doğar
const CEK = 0.215, ITME = 0.13;
export const gulleYer = (s) => { const G = s.L.gulle, a = s.gul.a; return { x: G.x + Math.sin(a) * G.len, y: G.y + Math.cos(a) * G.len, a }; };
export function gulleEl(s) { // el ulaşıyor mu: yanında, yavaşken, kol boyunda
  const G = s.L.gulle, p = s.p; if (!p.ground || p.low || Math.abs(p.x - G.x) > 260 || Math.abs(p.y - G.zemin) > 3) return false;
  const q = gulleYer(s), d = Math.abs(q.x - p.x) - G.r; return d > 2 && d < 19 && Math.abs(s.gul.w * G.len) < 80 && q.y + G.r * 0.7 > p.y - 38;
}
export function gulle(s, inp, dt) {
  const G = s.L.gulle, g = s.gul, p = s.p, L = G.len; if (Math.abs(p.x - G.x) > 760) return;
  const g0 = 980, su = s.waterAt(G.x, G.zemin - 30), tut = p.pull === g; g.gec = Math.max(0, g.gec - dt); g.itv = Math.max(0, g.itv - dt * 5);
  if (tut) { // eller güllede: ikisi tek kütle gibi yürür
    const q = gulleYer(s), dir = Math.sign(q.x - p.x) || 1, ax = clamp(inp.x || 0, -1, 1); if (!g.tut) { g.tut = 1; g.tt = 0; g.v = g.w * L * Math.cos(g.a) * 0.9; g.yan = dir; }
    const yuk = -g0 * Math.sin(g.a) * Math.cos(g.a); g.tt += dt; g.zor = Math.min(1, Math.abs(yuk) / (g0 * CEK)); if (g.zor > 0.8) g.yor = Math.min(1, g.yor + dt * 0.13); else g.yor = Math.max(0, g.yor - dt * 0.3);
    const F = g0 * CEK * (1 - 0.45 * Math.max(0, g.yor - 0.35)), ist = ax * 56 * (ax * yuk < 0 ? Math.sqrt(clamp(1.04 - Math.abs(yuk) / (g0 * CEK), 0, 1)) : 1), el = clamp((ist - g.v) * 9 - yuk, -F, F); // durana karşı ayağını direr
    g.v += (yuk + el) * dt; if (s.past && su) g.v *= 1 - 0.8 * dt;
    let nx = q.x + g.v * dt; const ara = G.r + 7 - 15 * g.zor, px = nx - g.yan * ara; if (!s.free(px, p.y) || Math.abs(s.floorUnder(px, p.y - 6) - p.y) > 3) { nx = q.x; g.v = 0; }
    g.a = Math.asin(clamp((nx - G.x) / L, -0.6, 0.6)); g.w = g.v / (L * Math.cos(g.a)); const hedef = nx - g.yan * ara; p.x += clamp(hedef - p.x, -130 * dt, 130 * dt); p.vx = g.v; p.face = g.yan; p.fall = p.y; p.push = false;
    g.cek = Math.max(g.cek || 0, Math.abs(nx - G.x)); if (g.zor > 0.9 && !g.son) { g.son = true; s.emit('sonuna', { x: nx }); } if (g.zor < 0.7) g.son = false; return;
  }
  if (g.tut) { g.tut = 0; g.son = false; const k = Math.min(1, Math.abs(g.a) / CEK); if (k > 0.15) { p.vx = -g.yan * 95 * k; } g.zor = 0; g.yor = 0; s.emit('birakti', { k, x: p.x }); }
  if (Math.abs(g.a) < 0.0004 && Math.abs(g.w) < 0.0004) g.w = g.a = 0; // durgunluk
  g.w += (-(g0 / L) * Math.sin(g.a)) * dt; g.w *= 1 - (0.035 + (s.past && su ? 0.9 : 0)) * dt; g.a += g.w * dt;
  let x = G.x + Math.sin(g.a) * L; const y = G.y + Math.cos(g.a) * L, v = g.w * L * Math.cos(g.a);
  if (!s.flags.duvar && x + G.r > G.duvar && v > 0) { // çarpma: enerji duvarda kalır, çatlak birikir
    g.a = Math.asin((G.duvar - G.r - G.x) / L); x = G.duvar - G.r; const h = v / 90; if (v > 48) g.hasar += h * h * 0.8;
    if (g.hasar >= 1) { s.flags.duvar = true; g.w *= 0.42; s.emit('yikildi', { x: G.duvar + 14, y, z: G.zemin }); } else { g.w *= -0.24; g.c++; s.emit('degdi', { x: G.duvar, y, k: Math.min(1.2, h), son: g.hasar > 0.5 }); }
  }
  if (p.state !== 'free' || s.dead || p.y < G.zemin - 60) return;
  const hh = s.h, cx = clamp(x, p.x - 6, p.x + 6), cy = clamp(y, p.y - hh, p.y), d = Math.hypot(cx - x, cy - y) - G.r, dir = Math.sign(x - p.x) || 1, uz = v * dir; // uz > 0: kızdan uzaklaşıyor
  if (p.low || !p.ground) { if (d < -2 && Math.abs(v) > 120) vur(); return; }
  const bas = (inp.x || 0) * dir > 0.2, ulas = y + G.r * 0.7 > p.y - 38;
  if (bas && d < 7 && ulas && uz > -40) { // iki eliyle yaslanır: kuvvet dokunduğu sürece işler, gülle hızlandıkça azalır
    const f = g0 * ITME * clamp(1 - uz / 170, 0, 1); g.w += (dir * f * dt) / L; p.push = true; if (g.itv <= 0) { s.emit('itti', { x: x - dir * G.r }); } g.itv = 1; const en = Math.max(uz + 14, 0); if (p.vx * dir > en) p.vx = dir * en;
  }
  if (d < 0) {
    if (uz < -112) vur();
    else if (uz < -48 && g.gec <= 0) { g.gec = 1; p.stun = 0.8; p.vx = Math.sign(v) * 130; g.w *= 0.86; s.breath = Math.max(0.3, s.breath - 1); s.emit('graze', { x: cx, y: cy, d: Math.sign(v) }); }
    const nx = p.x + dir * d; if (s.free(nx, p.y)) p.x = nx; else { g.w = 0; } if (p.vx * dir > Math.max(0, uz)) p.vx = dir * Math.max(0, uz);
  } else if (d < 26 && Math.abs(v) > 80 && !(g.yel > s.time)) { g.yel = s.time + 1; s.emit('whoosh', { x, d: Math.sign(v), k: 1 - d / 30 }); }
  function vur() { p.vx = clamp(v * 1.25, -240, 240); p.vy = -60 - Math.abs(v) * 0.4; s.hitAt = { x: cx, y: cy }; s.die('ball'); }
}
// Kulede balık: çırpınandan uzak durur, kendini bırakanı yukarı taşır
function kule(s, inp, dt) {
  const D = s.L.kule, q = s.tb, p = s.p, ic = s.past && p.swim && p.x > D.x0 - 4 && p.x < D.x1 + 4 && p.y < D.alt && p.y > D.ust + 34;
  if (!ic) { q.k = Math.max(0, q.k - dt * 1.4); q.d = 0; q.tas = false; if (q.k > 0) q.y += 60 * dt; return; }
  if (q.k <= 0) { q.y = p.y + 260; s.emit('balikgel', {}); } q.k = Math.min(1, q.k + dt * 1.6);
  const cirp = !!inp.jump; // yalnız çırpınan kaçırır; nefesini tutup kendini bırakanı balık taşır
  q.d = cirp ? 0 : q.d + dt; if (cirp && q.tas) s.emit('balikkac', {});
  const hedef = q.d > 0.2 ? p.y + 30 : p.y + 170; q.y += clamp(hedef - q.y, -430 * dt, 210 * dt); q.tas = q.d > 0.2 && q.y - p.y < 38;
  if (q.tas) { if (!q.var) { q.var = true; s.emit('baliktasi', {}); } p.vy = -205; p.vx += (clamp((D.x0 + D.x1) / 2 - p.x, -40, 40) * 2 - p.vx) * Math.min(1, dt * 4); }
}
// Sinek: yaklaşandan kaçar, ekmeğe konar. Ağa takılınca kaptığını düşürür
function sinek(s, dt) {
  const D = L0(s).sinek, f = s.sinek, m = f.muhur, p = s.p; f.t += dt; if (p.x < D.x0 - 400 || p.x > D.x1 + 300) return;
  const ek = s.stones.find((q) => q.ek), uz = Math.hypot(p.x - f.x, p.y - 24 - f.y); let tx = D.hx + Math.sin(f.t * 0.7) * 60, ty = D.y - 96 + Math.sin(f.t * 1.7) * 14, hiz = 90;
  if (f.st === 'uzak') { if (p.x > D.hx - 150) { f.st = 'kap'; f.t = 0; s.emit('sinekgel', { x: f.x }); } }
  else if (f.st === 'kap') { tx = D.hx; ty = D.hy; hiz = 150; if (Math.hypot(f.x - tx, f.y - ty) < 6) { f.st = 'ucar'; f.t = 0; m.st = 1; s.emit('kapti', { x: f.x }); } }
  else if (f.st === 'ucar') {
    const ac = ek && !ek.held && ek.x > D.x0 && ek.x < D.x1 && Math.abs(p.x - ek.x) > 84 && s.sinek.ag > 0;
    if (ac) { tx = ek.x + Math.sin(f.t * 2.3) * 5; ty = ek.y - 40 + Math.sin(f.t * 3.1) * 4; hiz = 120; if (Math.abs(ek.x - D.ag) < 30 && Math.abs(f.x - D.ag) < 13 && f.y > D.y - 78) { f.st = 'ag'; f.t = 0; f.vx = f.vy = 0; s.emit('takildi', { x: f.x }); } }
    else if (ek && ek.held) { const yan = f.x < p.x ? -1 : 1; tx = clamp(p.x + yan * 104, D.x0, D.x1); if (Math.abs(tx - p.x) < 80) tx = clamp(p.x - yan * 104, D.x0, D.x1); ty = D.y - 74; hiz = 130; }
    if (uz < 78) { const a = Math.atan2(f.y - (p.y - 24), f.x - p.x); tx = clamp(f.x + Math.cos(a) * 130, D.x0, D.x1); ty = clamp(f.y + Math.sin(a) * 90 - 40, D.y - 190, D.y - 60); hiz = 270; if (!f.kac) { f.kac = 1; f.nk = (f.nk || 0) + 1; s.emit('kacti', { x: f.x, n: f.nk }); } } else if (uz > 130) f.kac = 0;
  } else if (f.st === 'ag') { f.x = D.ag + Math.sin(f.t * 41) * 1.6; f.y = D.y - 62 + Math.sin(f.t * 33) * 1.2; if (f.t > 1.3 && m.st === 1) { m.st = 2; m.vy = 0; s.emit('dustu', { x: f.x }); } if (f.t > 3.4) { f.st = 'gider'; f.t = 0; s.sinek.ag = 0; s.emit('yirtildi', { x: f.x }); } return drop(); }
  else if (f.st === 'gider') { tx = D.x1 + 300; ty = D.y - 420; hiz = 130; }
  { const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1, v = Math.min(hiz, d * 5); f.vx += ((dx / d) * v - f.vx) * Math.min(1, dt * 7) + Math.sin(f.t * 23) * 60 * dt; f.vy += ((dy / d) * v - f.vy) * Math.min(1, dt * 7) + Math.cos(f.t * 19) * 60 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
  drop();
  function drop() { if (m.st === 1) { m.x = f.x; m.y = f.y + 5; } else if (m.st === 2) { m.vy += 980 * dt; m.y += m.vy * dt; if (m.y >= D.y - 2) { m.y = D.y - 2; m.st = 3; s.flags.sinek = true; s.emit('oturdu', { x: m.x }); } } }
}
const L0 = (s) => s.L;
// Karıncalar: sağlam yolu bilirler. Ağır adım duyunca yuvaya kaçarlar
function karinca(s, dt) {
  const D = s.L.karinca, k = s.karinca, p = s.p; if (p.x < D.x0 - 200 || p.x > D.x1 + 100) { k.sak = Math.max(0, k.sak - dt); return; }
  const agir = p.x > D.x0 - 60 && p.ground && Math.abs(p.vx) > 100; k.hz = agir ? (k.hz || 0) + dt : 0; if (k.hz > 0.12) { if (k.sak <= 0) s.emit('kacis', { x: p.x }); k.sak = 3.2; } else k.sak = Math.max(0, k.sak - dt);
  k.gor = toward(k.gor, k.sak > 0 ? 0 : 1, dt * (k.sak > 0 ? 4 : 0.9));
}
// Deve: eğilene çöker, kumda batmadan yürür. Fırtınada gözünü ve burnunu kapar; taşıdığı da nefesini tutmalıdır. Alçak yerde boynunu indirir; taşıdığı da eğilmelidir
export const DEVE_Y = 66;
function deve(s, inp, dt) {
  const D = s.L.deve, d = s.deve, p = s.p; d.t += dt; if (p.x < D.x0 - 300 || p.x > D.x1 + 400) return;
  if (d.st === 'bekler') {
    const yakin = Math.abs(p.x - d.x) < 62 && p.ground; d.k = toward(d.k, yakin && p.low ? 1 : d.k > 0.98 && Math.abs(p.x - d.x) < 74 ? 1 : 0, dt * (yakin && p.low ? 1.5 : 0.7)); if (d.k > 0.05 && !d.ses) { d.ses = 1; s.emit('devecok', { x: d.x }); } if (d.k === 0) d.ses = 0;
  } else if (d.st === 'biner') { const u = clamp(d.t / 0.7, 0, 1), e = u * u * (3 - 2 * u); p.x = d.ax + (d.x - 4 - d.ax) * e; p.y = d.ay + (d.y - 26 - d.ay) * e - Math.sin(u * Math.PI) * 10; p.face = 1; if (u >= 1) { d.st = 'kalkar'; d.t = 0; } }
  else if (d.st === 'kalkar') { d.k = Math.max(0, 1 - d.t / 1.5); otur(); if (d.k <= 0) { d.st = 'yurur'; d.t = 0; } }
  else if (d.st === 'yurur') {
    const son = d.x > D.x1 - 60; d.v = toward(d.v, son ? 0 : D.v * (1 - 0.14 * d.fir), 60 * dt); d.x += d.v * dt; const e = D.olay[d.i];
    // olay başlamadan önce deve haber verir
    if (e && d.x > e.x - D.v * 1.7 && !d.haber) { d.haber = 1; s.emit('haber', { tur: e.tur, x: d.x }); }
    if (e && d.haber) { const f = e.tur !== 'alcak', a = e.tur !== 'firtina'; if (f) d.fir = toward(d.fir, d.x > e.x && d.x < e.x1 ? 1 : 0, dt * 1.6); d.kapa = toward(d.kapa || 0, f && d.x < e.x1 ? 1 : 0, dt * 3); d.ind = toward(d.ind || 0, a && d.x < e.x1 ? 1 : 0, dt * 2);
      if (d.x > e.x + 12 && d.x < e.x1) { const kotu = (f && !s.past) || (a && !p.low); d.ik = kotu ? d.ik + dt : Math.max(0, d.ik - dt * 2); if (d.ik > (f ? 0.75 : 0.16)) { at(); return; } }
      if (d.x > e.x1) { d.i++; d.haber = 0; d.ik = 0; } } else { d.fir = toward(d.fir, 0, dt); d.kapa = toward(d.kapa || 0, 0, dt * 3); d.ind = toward(d.ind || 0, 0, dt * 2); }
    p.low = inp.y > 0.35; p.kn = p.low ? (p.kn || 0) + dt : 0; if (son && d.v < 1) { d.st = 'iner'; d.t = 0; s.emit('devecok', { x: d.x }); } if (d.st === 'yurur' || d.st === 'iner') otur();
  } else if (d.st === 'iner') { d.k = clamp(d.t / 1.5, 0, 1); otur(); if (d.k >= 1) { d.st = 'bitti'; p.state = 'free'; p.low = false; p.x = d.x + 34; p.y = p.fall = s.floorUnder(p.x, d.y - 30); p.vy = 0; s.emit('indi', { x: d.x }); } }
  else if (d.st === 'bitti') d.k = toward(d.k, p.x > d.x + 160 ? 0 : 1, dt * 0.6);
  // kum: durana da yürüyene de acımaz
  const kum = p.state === 'free' && p.x > D.k0 && p.x < D.k1; s.kum = kum ? s.kum + dt * (p.ground ? 1 : 0.4) : Math.max(0, s.kum - dt * 2); if (kum && p.ground) { p.vx *= 1 - Math.min(0.9, dt * 2.6 * s.kum); if (s.kum > 3.1) s.die('buried'); }
  function otur() { p.state = 'deve'; p.x = d.x - 4; p.y = p.fall = d.y - DEVE_Y + d.k * 40 + (d.v > 5 ? Math.sin(s.time * 3.4) * 1.2 : 0); p.vx = d.v; p.vy = 0; p.ground = false; p.face = 1; }
  function at() { p.state = 'free'; p.low = false; p.vx = -90; p.vy = -120; p.ground = false; p.fall = p.y; d.st = 'bekler'; d.v = 0; d.ik = 0; d.haber = 0; d.kapa = d.ind = 0; s.emit('atti', { x: d.x }); }
}
