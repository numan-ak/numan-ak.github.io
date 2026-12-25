// Canlılar: tohum, sinek, ağ, karınca ve deve. Her birinin tek kuralı vardır ve kural hep aynı kalır.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

export function canliBas(s) {
  const L = s.L;
  // tohumlar: st 0 yerde, 1 elde, 2 toprakta. soy: 'incir' yukarı büyür, 'zeytin' yana
  s.tohum = L.tohumlar.map((q) => ({ ...q, x0: q.x, st: 0, k: 0, yer: -1 })); s.elde = null;
  s.sinek = L.sinek ? { x: L.sinek.hx, y: L.sinek.hy - 40, vx: 0, vy: 0, st: 'uzak', t: 0, muhur: { x: L.sinek.hx, y: L.sinek.hy, st: 0, vy: 0 }, ag: 1 } : null;
  s.karinca = L.karinca ? { sak: 0, gor: 0 } : null;
  s.deve = L.deve ? { x: L.deve.x0 + 90, y: L.deve.y, k: 0, st: 'bekler', t: 0, i: 0, v: 0, yol: 0, fir: 0, ik: 0, bin: 0 } : null; s.kum = 0;
  s.kpr = s.kprT = 0; s.gul = { a: 0, w: 0, it: 0, n: 0 }; s.tb = { y: 0, k: 0, d: 0, tas: false, var: false };
}
// Ağaca bağlı dal ve gövde yalnız ağaç büyümüşse, yalnız bugün vardır
export const agacVar = (s, o) => { const q = s.tohum[o.agac]; return q.st === 2 && q.yer === o.yer && q.k >= 1 && !s.past; };

export function canliEl(s, e) { // el: tohumu alır, diker, söker
  const p = s.p; if (!p.ground || s.load) return false;
  if (s.elde !== null) {
    const q = s.tohum[s.elde], t = s.L.toprak.findIndex((o) => Math.abs(o.x - p.x) < 26 && Math.abs(o.y - p.y) < 8), dolu = t >= 0 && s.tohum.some((o) => o.st === 2 && o.yer === t);
    if (t >= 0 && !dolu) { s.near = 'dik'; if (e) { p.lev = 0.5; s.elde = null; q.x = s.L.toprak[t].x; q.y = s.L.toprak[t].y; if (s.past) { q.st = 2; q.yer = t; q.k = 0; s.emit('dikti', { x: q.x, soy: q.soy }); } else { q.st = 0; s.emit('filiz', { x: q.x }); } } return true; }
    s.near = 'birak'; if (e) { s.elde = null; q.st = 0; q.x = p.x + p.face * 9; q.y = p.y; s.emit('put', { x: q.x }); } return true;
  }
  const i = s.tohum.findIndex((q) => (q.st === 0 || (q.st === 2 && s.past)) && Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 12); if (i < 0) return false;
  s.near = 'al'; if (e) { const q = s.tohum[i]; if (q.st === 2) s.emit('soktu', { x: q.x }); q.st = 1; q.yer = -1; q.k = 0; s.elde = i; p.lev = 0.4; s.emit('pick', { x: q.x, kucuk: true }); } return true;
}

export function canliAdim(s, inp, dt) {
  const L = s.L, p = s.p;
  for (const q of s.tohum) { if (q.st === 1) { q.x = p.x + p.face * 6; q.y = p.y - 14; } else if (q.st === 2 && !s.past && q.k < 1) { if (!q.k) s.emit('buyur', { x: q.x, soy: q.soy }); q.k = Math.min(1, q.k + dt / 1.7); } }
  kopru(s, dt); gulle(s, inp, dt); kule(s, inp, dt);
  if (s.sinek) sinek(s, dt); if (s.karinca) karinca(s, dt); if (s.deve) deve(s, inp, dt);
}
// Köprü: her taş, geleceği adımdan az önce yerine konur. Koşan boşluğa basar
function kopru(s, dt) {
  const D = s.L.kopru, p = s.p; if (!s.past || p.x < D.x0 - 90 || p.x > D.x1 + 40) { s.kpr = s.kprT = 0; return; }
  s.kprT += dt; const k = Math.min(D.n, Math.max(0, (s.kprT - 0.25) * 3.1)); if ((k | 0) > (s.kpr | 0)) s.emit('taskondu', { i: k | 0, x: D.x0 + 48 + (k | 0) * 31 - 15 }); s.kpr = k;
}
// Serbest gülle: giderken itilir, gelirken ezer, eğilenin üstünden geçer. Yeterince büyüyünce duvarı yıkar
function gulle(s, inp, dt) {
  const G = s.L.gulle, g = s.gul, p = s.p; if (Math.abs(p.x - G.x) > 700) return;
  g.w += -2.73 * Math.sin(g.a) * dt; g.w *= 1 - 0.018 * dt; g.a += g.w * dt; g.it = Math.max(0, g.it - dt); g.gec = Math.max(0, (g.gec || 0) - dt);
  const x = G.x + Math.sin(g.a) * G.len, y = G.y + Math.cos(g.a) * G.len, v = g.w * G.len * Math.cos(g.a);
  if (!s.flags.duvar && x + G.r > G.duvar && g.w > 0) { if (g.w * G.len > 45) { s.flags.duvar = true; g.w *= 0.35; s.emit('yikildi', { x: G.duvar + 14, y, z: G.zemin }); } else { g.w *= -0.4; g.c = (g.c || 0) + 1; s.emit('degdi', { x: G.duvar, y }); } }
  if (p.state !== 'free' || s.dead || p.y < G.zemin - 60) return;
  if (g.it > 0.62 && !p.low && Math.abs(p.x - x) < 70) p.push = true;
  const h = s.h, cx = clamp(x, p.x - 6, p.x + 6), cy = clamp(y, p.y - h, p.y), d = Math.hypot(cx - x, cy - y) - G.r, dir = Math.sign(x - p.x) || 1, uz = v * dir; // uz > 0: kızdan uzaklaşıyor
  if (p.low || !p.ground) { if (d < -2 && Math.abs(v) > 150) vur(); return; }
  const bas = (inp.x || 0) * dir > 0.2;
  if (bas && uz > -40 && d < (uz > 40 ? 32 : 5) && y + G.r > p.y - 34) { p.push = true; if (g.it <= 0) { g.w += dir * 0.54; g.it = 1.1; g.n++; s.emit('itti', { x: x - dir * G.r, n: g.n }); } }
  if (d < -1) { if (uz < -150) vur(); else if (uz < -45 && g.gec <= 0) { g.gec = 1; p.stun = 0.8; p.vx = Math.sign(v) * 150; g.w *= 0.75; s.breath = Math.max(0.3, s.breath - 1); s.emit('graze', { x: cx, y: cy, d: Math.sign(v) }); } else { p.x -= dir * Math.min(60 * dt, -d); if (p.vx * dir > 0) p.vx *= 0.5; } }
  else if (d < 26 && Math.abs(v) > 90 && !(g.yel > s.time)) { g.yel = s.time + 1; s.emit('whoosh', { x, d: Math.sign(v), k: 1 - d / 30 }); }
  function vur() { p.vx = clamp(v * 0.9, -240, 240); p.vy = -70 - Math.abs(v) * 0.25; s.hitAt = { x: cx, y: cy }; s.die('ball'); }
}
// Kulede balık: çırpınandan uzak durur, kendini bırakanı yukarı taşır
function kule(s, inp, dt) {
  const D = s.L.kule, q = s.tb, p = s.p, ic = s.past && p.swim && p.x > D.x0 - 4 && p.x < D.x1 + 4 && p.y < D.alt && p.y > D.ust + 34;
  if (!ic) { q.k = Math.max(0, q.k - dt * 1.4); q.d = 0; q.tas = false; if (q.k > 0) q.y += 60 * dt; return; }
  if (q.k <= 0) { q.y = p.y + 260; s.emit('balikgel', {}); } q.k = Math.min(1, q.k + dt * 1.6);
  const cirp = Math.abs(inp.x || 0) > 0.2 || inp.jump; q.d = cirp ? 0 : q.d + dt; if (cirp && q.tas) s.emit('balikkac', {});
  const hedef = q.d > 0.3 ? p.y + 30 : p.y + 170; q.y += clamp(hedef - q.y, -330 * dt, 210 * dt); q.tas = q.d > 0.3 && q.y - p.y < 38;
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
    if (d.k > 0.96 && yakin && !p.low && Math.abs(p.x - d.x) < 40 + (inp.x ? 14 : 0) && d.x < D.x1 - 120) { d.st = 'biner'; d.t = 0; d.ax = p.x; d.ay = p.y; p.state = 'deve'; p.vx = p.vy = 0; s.emit('bindi', { x: d.x }); }
  } else if (d.st === 'biner') { const u = clamp(d.t / 0.7, 0, 1), e = u * u * (3 - 2 * u); p.x = d.ax + (d.x - 4 - d.ax) * e; p.y = d.ay + (d.y - 26 - d.ay) * e - Math.sin(u * Math.PI) * 10; p.face = 1; if (u >= 1) { d.st = 'kalkar'; d.t = 0; } }
  else if (d.st === 'kalkar') { d.k = Math.max(0, 1 - d.t / 1.5); otur(); if (d.k <= 0) { d.st = 'yurur'; d.t = 0; } }
  else if (d.st === 'yurur') {
    const son = d.x > D.x1 - 60; d.v = toward(d.v, son ? 0 : D.v, 60 * dt); d.x += d.v * dt; const e = D.olay[d.i];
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
