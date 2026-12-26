// Oyunun saf benzetimi: ekran, ses ve ağdan habersizdir; Node içinde de çalışır.
import { groundY } from './level.js';
import { canliBas, canliAdim, canliEl, agacVar, gulle, gulleEl } from './canli.js';
import { damlaBas, damlaAdim, damlaVar, damlaBolge } from './damla.js';
import { yuvaBas, yuvaAdim } from './yuva.js';
import { sahneBas, sahneAdim } from './sahne.js';
import { yukBas, yukAdim, yukHiz, yukGirdi } from './yuk.js';
import { yuzBas, yuzAdim, yuzVar } from './yuz.js';
import { avcilar, tikirti } from './avci.js';

export const K = {
  DT: 1 / 120, RUN: 140, WALK: 86, PACE: 0.68, ACC: 560, DEC: 860, AIR: 700, G: 980, JUMP: 304, HW: 6, H: 34, LOW: 17, CROUCH: 46,
  REACH: 46, STEP: 8, BREATH: 6, REGEN: 3, FALL: 168, HARD: 124, PUSH: 62, SWIM: 112, RISE: 88, CLIMB: 60, SLIDE: 104, PUMP: 1.5,
  LOADJ: [1, 0.72], LOADV: [1, 0.66], DRAG: 50, // taş taşırken zıplama ve hız; sandık çekme hızı
};
// Her ölümün kendi süresi vardır; bir saniyeden sonra zıplamak beklemeyi keser
export const DUR = { fish: 2.7, beast: 3.5, spike: 2.6, drown: 2.9, ball: 2, press: 2.1, crush: 2.2, shade: 3, vex: 2.8, maw: 2.1, fall: 2, uyku: 4.4, buried: 2, trap: 2.2 };
export const SKY = [9, 10, 13]; // yıldızın, ayın, güneşin gökte kalışı
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));

export class Sim {
  constructor(level, opts = {}) {
    this.L = level;
    this.opts = { longBreath: false, ...opts };
    this.events = [];
    this.time = 0;
    this.cp = 0;
    this.deaths = 0;
    this.memories = new Set(opts.memories || []); this.cared = new Set(opts.cared || []); this.called = new Set(opts.called || []); this.pro = null; this.sandi = new Set(); this.kacti = false;
    this.walls = [];
    for (let i = 1; i < level.pts.length; i++) {
      const [ax, ay] = level.pts[i - 1], [bx, by] = level.pts[i];
      if (ax === bx) this.walls.push({ x: ax, top: Math.min(ay, by), bot: Math.max(ay, by), dir: by < ay ? 1 : -1 });
    }
    for (const w of level.waters) {
      w.floor = Math.max(...level.pts.filter((p) => p[0] >= w.x0 && p[0] <= w.x1).map((p) => p[1]));
      if (w.tower) w.floor = Math.max(w.floor, groundY(level.pts, w.x0 + 5));
    }
    this.ended = false;
    this.spawn(opts.cp ?? -1);
  }

  get maxBreath() { return (K.BREATH + 0.3 * this.called.size) * (this.opts.longBreath ? 1.75 : 1); } // cevap verdikçe nefes genişler
  get h() { return this.p.low ? K.LOW : K.H; }

  spawn(cp = this.cp) {
    this.cp = cp;
    const at = cp >= 0 ? this.L.checkpoints[cp] : this.L.start;
    this.p = {
      x: at.x, y: at.y, vx: 0, vy: 0, face: 1, ground: true, ride: null, coyote: 0, buffer: 0,
      state: 'free', t: 0, fall: at.y, wet: 0, swim: false, push: false, run: 0, stand: 0,
    };
    this.past = false; this.breath = this.maxBreath; this.spent = false; this.sw = 0;
    this.drown = 0; this.dead = 0; this.cause = '';
    this.flags = { lock: false };
    this.lured = 0; this.threat = 0;
    this.fish = { on: false, x: this.L.chase.from, done: false };
    this.lurkX = (this.L.lurker.x0 + this.L.lurker.x1) / 2;
    this.crates = this.L.crates.map((c) => ({ ...c, vy: 0, dx: 0, dy: 0 }));
    for (const w of this.L.waters) w.cur = w.inv ? w.floor : w.top;
    for (const c of this.crates) { // sandıklar bugünde yüzer durumda başlar
      const w = this.waterAt(c.x + c.w / 2, c.y + c.h);
      if (w) c.y = w.cur - c.h * 0.6;
    }
    for (const c of this.L.chains) c.t = 0;
    for (const c of this.crates) if (c.mem) { c.P = { x: c.x, y: c.y }; c.N = { x: c.x, y: c.y }; c.moved = false; }
    this.stones = this.L.stones.map((s) => ({ ...s, vy: 0, held: false, cool: false })); this.load = 0;
    this.levers = this.L.levers.map((q) => ({ ...q, on: !!q.on })); this.lifts = this.L.lifts.map((q) => ({ x: q.x, w: q.w, y: this.levers.find((l) => l.id === q.id).on ? q.y1 : q.y0, y0: q.y0, y1: q.y1, id: q.id, h: 10, dy: 0, look: 'pan', plat: true })); this.hunters = this.L.hunters.map((h) => ({ ...h, home: h.x, st: 'uyku', t: 0, v: 0, f: -1 })); this.cares = this.L.cares.map((q, i) => ({ ...q, i, k: 0 })); this.act = null; this.drow = 0; this.sleep = 0; this.greed = {}; this.kur = this.L.kursu ? { ...this.L.kursu, y0: this.L.kursu.y, h: 10, dy: 0, look: 'pan', plat: true } : null; this.near = null; this.signals = {}; this.gates = this.L.gates.map((g) => ({ ...g, k: 0, full: g.h, h: g.h }));
    this.scales = this.L.scales.map((q) => { const m = (s) => ({ x: s.x, w: s.w, y: q.y, h: 10, dy: 0, look: 'pan', plat: true }); return { ...q, d: 0, A: m(q.a), B: m(q.b) }; });
    this.slabs = this.L.slabs.map((s) => ({ ...s, look: 'slab', t: undefined, age: 0, gone: 0 })); this.dooms = this.L.dooms.map((d) => ({ ...d, on: 0, cy: d.y - 420 })); this.vex = 0; this.said = new Set(); this.lamp = 0; this.lampT = 0; this.well = { st: 0, t: 0, x: this.L.well.x - 640, on: false };
    this.rec = null; this.echo = null; this.driven = false; this.trail = null; this.shade = null; this.nefs = null; this.whole = this.L.stalks.some((q) => q.son && this.p.x > q.c);
    canliBas(this); damlaBas(this); yuvaBas(this); sahneBas(this); yukBas(this); yuzBas(this); this.ropes = this.L.ropes.map((r) => ({ ...r, th: 0, om: 0 }));
    this.finale = 0; this.finaleHeld = 0;
    this.san = null; this.sur = null; this.nur = 0; this.sabah = cp >= 0 && at.x > this.L.gece.son; this.gok = { st: 'bekle', t: 0, i: -1, k: 0 }; this.belly = null; this.loops = 0; this.loopOpen = cp >= 0 && at.x > this.L.loop.x0 + this.L.loop.len; this.far = -1e9;
  }

  // Kıza en yakın avcı
  get hunter() { let m = null; for (const h of this.hunters) if (!m || Math.abs(h.x - this.p.x) < Math.abs(m.x - this.p.x)) m = h; return m; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  // Işıkların sırası: yıldız, ay, güneş, sonra karanlık ve batmayan çizgi
  skyPhase() {
    const g = this.gok; return g.st === 'dogdu' ? { i: g.i, k: g.k } : g.st === 'cizgi' ? { i: 3, k: 1 } : { i: -1, k: 0 };
  }
  // Işık yalnız bakanın önünde doğar, bir yol serer, sonra batar. Güneş, ona yaklaşıldıkça batar
  gokler(dt) {
    const p = this.p, S = this.L.sky, g = this.gok, A = S.ada; if (!(p.x > S.x0 && p.x < S.x1 + 40)) { if (p.x < S.x0 && g.st !== 'cizgi') this.gok = { st: 'bekle', t: 0, i: -1, k: 0 }; return; }
    g.t += dt; const yer = !p.ground || Math.abs(p.y - S.y) > 3 ? -1 : p.x < S.x0 + 66 ? 0 : p.x > A[0][0] - 6 && p.x < A[0][1] + 6 ? 1 : p.x > A[1][0] - 6 && p.x < A[1][1] + 6 ? 2 : -1;
    if (g.st === 'bekle') { if (yer >= 0 && g.t > (g.i < 0 ? 0.9 : 2.8)) { g.st = 'dogdu'; g.i = yer; g.k = 0; g.uz = 0; this.emit('sky', { from: -1, to: yer }); } }
    else if (g.st === 'dogdu') {
      const bas = g.i === 0 ? S.x0 + 60 : A[g.i - 1][1], son = g.i === 2 ? S.x1 : A[g.i][0], ilk = p.x - bas, yolu = clamp(ilk / (son - bas), 0, 1); g.k = Math.max(g.k + dt / SKY[g.i], g.i === 2 ? yolu / 0.5 : yolu * 0.93); g.uz = Math.max(g.uz || 0, ilk); if (yolu >= 1 && yer === g.i + 1) g.k += dt * 0.5; // her adımda biraz daha batar, vardığında söner
      if (g.i < 2) { const o = this.L.solids.find((q) => q.light === g.i); o.x = bas + clamp(g.uz - 34, 0, son - bas - 40); o.w = son - o.x; } // yol, geçilen yerden silinir
      if (g.k >= 1) { const i = g.i; g.st = i === 2 ? 'gece' : 'bekle'; g.t = 0; this.emit('sky', { from: i, to: -1 }); }
    } else if (g.st === 'gece' && g.t > 6.5) { g.st = 'cizgi'; this.emit('sky', { from: -1, to: 3 }); }
  }
  active(o) { if (o.damla !== undefined) return damlaVar(this, o); if (o.yuz !== undefined) return yuzVar(this, o); if (o.sira !== undefined) return this.past && this.kpr > o.sira; if (o.duvar) return !this.flags.duvar; if (o.agac !== undefined) return agacVar(this, o); if (o.nur) return this.nur > 0.3; if (o.light !== undefined) return this.skyPhase().i === o.light; return !o.t || (o.t === 'past') === this.past; }
  waterAt(x, y) {
    for (const w of this.L.waters) if (x > w.x0 && x < w.x1 && w.cur < w.floor - 0.5 && y > w.cur && y <= w.floor + 2) return w;
    return null;
  }
  ballPos(b) { if (b.duvar) { const a = this.gul.a; return { x: b.x + Math.sin(a) * b.len, y: b.y + Math.cos(a) * b.len, a }; }
    const a = Math.sin((this.time * 2 * Math.PI) / b.period + b.phase) * b.amp * (this.dead && this.vuran === b ? 1 - 0.3 * Math.min(1, this.dead * 1.1) : 1); // çarpan gülle hızının bir kısmını bedene bırakır
    return { x: b.x + Math.sin(a) * b.len, y: b.y + Math.cos(a) * b.len, a };
  }
  hammerY(h) {
    const u = ((this.time + h.phase) % h.period) / h.period;
    const k = u < 0.07 ? (u / 0.07) ** 2 : u < 0.22 ? 1 : u < 0.55 ? 1 - (u - 0.22) / 0.33 : 0;
    return { y: h.y0 + (h.y1 - h.y0) * k, k, down: u < 0.07 };
  }

  solidsNear(x0, x1, skip) {
    const out = [];
    for (const s of this.L.solids) if (this.active(s) && s.x < x1 && s.x + s.w > x0) out.push(s);
    for (const c of this.crates) if (c !== skip && c.x < x1 && c.x + c.w > x0) out.push(c);
    for (const s of this.slabs) if (!s.gone && s.x < x1 && s.x + s.w > x0) out.push(s);
    for (const g of this.gates) if (g.h > 1 && this.active(g) && g.x < x1 && g.x + g.w > x0) out.push(g);
    for (const s of this.lifts) if (s !== skip && s.x < x1 && s.x + s.w > x0) out.push(s);
    for (const q of this.scales) for (const s of [q.A, q.B]) if (s !== skip && s.x < x1 && s.x + s.w > x0) out.push(s);
    const sl = this.sal; if (sl && !(this.dead && this.cause === 'drown') && sl.x < x1 && sl.x + sl.w > x0) out.push(sl);
    const ku = this.kur; if (ku && ku !== skip && ku.x < x1 && ku.x + ku.w > x0) out.push(ku);
    return out;
  }
  // Kutunun (merkez x, taban y) boş yerde olup olmadığı
  free(x, y, skip, h = this.h) {
    if (groundY(this.L.pts, x) < y - 0.5) return false;
    for (const s of this.solidsNear(x - K.HW + 1, x + K.HW - 1, skip)) if (s.y < y - 0.5 && s.y + s.h > y - h) return false;
    return true;
  }

  die(cause) {
    if (this.dead || this.finale) return; if (this.p.rope) { this.p.rope = null; } this.p.pull = null;
    this.dead = 0.0001; this.cause = cause; this.deaths++;
    this.p.state = 'dead';
    this.emit('death', { cause, x: this.p.x, y: this.p.y });
  }

  step(inp) {
    const dt = K.DT, p = this.p;
    this.time += dt;
    if (this.dead) {
      this.dead += dt;
      p.vy = this.cause === 'drown' ? 14 : p.vy + K.G * dt;
      p.vx *= 0.98;
      const g = this.floorUnder(p.x, p.y);
      p.x += p.vx * dt; p.y = Math.min(g, p.y + p.vy * dt);
      if (this.past && this.dead > DUR[this.cause] - 0.5) this.setPast(false); // geçmişte ölen geçmişte kalır
      this.waters(dt); this.moveCrates(dt); 
      const sk = inp.jump && !p.jheld; p.jheld = !!inp.jump; if (this.dead > DUR[this.cause] || (sk && this.dead > 1)) { this.spawn(); this.emit('spawn'); }
      return;
    }
    if (this.belly) { this.inBelly(inp, dt); return; }
    if (this.pro) { this.proStep(inp, dt); return; }
    if (this.san) { this.sanStep(inp, dt); return; }
    if (this.sleep) { this.sleep += dt; if (this.past) this.setPast(false); if (this.sleep > DUR.uyku || (inp.jump && this.sleep > 1.6)) { this.spawn(); this.emit('spawn'); } return; }
    if (p.bound) { // vesvese kilitler: ne yürünür ne nefes tutulur. Yalnız sığınılır
      p.bound += dt; inp = { x: 0, y: inp.y, hold: false }; if (p.kn > 0.3) { p.bound = 0; this.vex = 0; this.emit('sigin'); } else if (p.bound > 11) { this.die('vex'); return; }
    }
    if (this.L.damla && (inp.y || 0) < -0.4 && !inp.x && inp.jump && damlaBolge(this)) inp = { ...inp, jump: false }; // burada yukarı bakılır
    inp = yukGirdi(this, inp); this.holding(inp, dt);
    if (this.dead) return;
    this.hands(inp, dt);
    this.waters(dt);
    this.machines(dt);
    this.moveCrates(dt);
    this.moveStones(dt);
    this.shadows(); this.stalk(dt); if (this.dead) return; this.sanma(dt); if (this.dead || this.san) return;
    canliAdim(this, inp, dt); if (this.dead) return; yukAdim(this, inp, dt); if (this.dead) return; yuzAdim(this, dt); this.trials(dt); this.swingRopes(dt); p.offT = 0; p.regrab = Math.max(0, (p.regrab || 0) - dt); if (!this.load) p.full = false;
    if (p.state === 'mantle') this.mantle(dt);
    else if (p.state === 'hang') this.hang(dt);
    else if (p.state === 'cling') this.cling(inp, dt);
    else if (p.state === 'deve') { /* deve taşır */ }
    else if (p.state === 'climb') this.climb(inp, dt);
    else this.move(inp, dt);
    if (!this.dead) gulle(this, inp, dt); if (!this.dead) this.world(dt, inp);
  }

  // ── Saklambaç: oyunun ilk ve son sahnesi aynı yerdir. n 1: başı, n 2: sonu
  startPro(n) { const q = this.L.pro; this.pro = { n, t: 0, st: 'uyku', loops: 0, fener: 0, al: 0, kapi: 0, kv: 0, dene: 0, gec: 0, diz: 0, ah: true }; Object.assign(this.p, { x: q.yatak, y: q.y - 11, vx: 0, vy: 0, face: 1, ground: true, state: 'free', fall: q.y, low: true, yat: true, kn: 1, bound: 0, rope: null, pull: null, hide: true, ride: null }); this.load = 0; this.past = false; this.breath = this.maxBreath; this.dead = 0; this.finale = 0; this.near = null; this.emit('pro', { n }); }
  // Ev. Başta: kapı bugün kilitlidir, nefes tutulunca açık olduğu an görülür. Sonda: çıkan yine içeri girer, ancak eğilen evin ne olduğunu görür
  proStep(inp, dt) {
    const q = this.pro, L = this.L.pro, p = this.p; q.t += dt; const go = (st) => { q.st = st; q.t = 0; this.emit('pst', { st, n: q.n }); }, soz = (k) => { if (!this.said.has('e' + q.n + k)) { this.said.add('e' + q.n + k); this.emit('evsoz', { k, n: q.n }); } };
    const h = (!!inp.hold && q.st === 'ev' && this.breath > 0) || (q.st === 'cik' && q.t < 2.6); if (h !== this.past && this.time - this.sw > 0.14) { this.past = h; this.sw = this.time; this.emit(h ? 'phold' : 'prel', {}); } if (this.past) this.breath = Math.max(0, this.breath - (q.st === 'cik' ? 0 : dt)); else this.breath = Math.min(this.maxBreath, this.breath + K.REGEN * dt);
    const act = !!inp.act, e = act && !q.ah; q.ah = act; this.near = null; const acik = q.n === 2 ? q.st !== 'don' || q.t < 1.6 : (q.fener && this.past); { // kapı menteşesinde döner: ağır kalkar, sonunda duvara değip hafif geri gelir
      const u = acik ? 1 : 0, o = q.kapi; q.kv += ((u - q.kapi) * 26 - q.kv * 6.4) * dt; q.kapi += q.kv * dt; if (q.kapi < 0) { q.kapi = 0; if (q.kv < -0.5) this.emit('evcarp'); q.kv = 0; } if (q.kapi > 1.04) { q.kapi = 1.04; q.kv *= -0.3; } if (acik && o <= 0.02 && q.kapi > 0.02) this.emit('evac');
    } q.dene = Math.max(0, q.dene - dt);
    if (q.st === 'uyku') { // yatakta: uyur, doğrulur, örtüyü iter, ayaklarını sarkıtır, kalkar
      p.vx = 0; const o = q.t - dt, an = (t, e) => o < t && q.t >= t && this.emit(e); an(2.1, 'evdogrul'); an(2.75, 'evortu'); p.y = q.t < 2.1 ? L.y - 11 : q.t < 4 ? L.y - 15 : toward(p.y, L.y, 40 * dt); p.fall = L.y; p.x = q.t < 2.1 ? L.yatak : toward(p.x, L.yatak + 8, 30 * dt);
      if (q.t > 4.5) { p.y = L.y; p.yat = p.hide = p.low = false; p.kn = 0; go('ev'); } return;
    }
    if (q.st === 'ev') {
      if (q.al) { // uzanır, halkayı kavrar, kancadan kaldırır, yanına indirir
        const o = q.al; q.al += dt; p.vx = 0; p.face = 1; p.x += clamp(L.fener - 10 - p.x, -50 * dt, 50 * dt); if (o < 0.42 && q.al >= 0.42) { q.fener = 1; this.emit('evfener', { x: p.x }); } if (q.al > 1.35) q.al = 0; return;
      }
      this.move({ x: p.x < L.x0 + 26 ? Math.max(0, inp.x || 0) : inp.x, y: inp.y, jump: inp.jump }, dt); if (q.kapi < 0.8 && p.x > L.x1 - 46) { p.x = L.x1 - 46; p.vx = Math.min(0, p.vx); if ((inp.x || 0) > 0.2 && !acik && q.dene <= 0 && (q.bekle = (q.bekle || 0) - dt) <= 0) { q.dene = 0.75; q.bekle = 1.6; this.emit('evdene'); } soz('kapi'); }
      if (Math.abs(p.x - L.masa) < 60) soz('sofra'); if (p.x > L.masa + 74) soz('cagir');
      if (q.n === 1 && !q.fener && Math.abs(p.x - L.fener) < 26) { this.near = 'al'; if (e) q.al = 0.001; }
      if (p.x > L.x1 - 28) { if (q.n === 1) go('cik'); else { q.st = 'don'; q.t = 0; this.emit('evgec'); } }
      if (q.n === 2) { q.diz = p.low && Math.abs(p.x - L.masa) < 120 ? q.diz + dt : 0; if (q.diz > 1.7) go('son'); }
    } else if (q.st === 'don') { this.evdenCik(q, L, dt); if (q.t > 1.75) { q.st = 'ev'; q.t = 9; q.gec = 0; q.loops++; p.x = L.x0 + 30; p.vx = 0; p.face = 1; this.emit('evdon', { n: q.loops }); }
    } else if (q.st === 'cik') { this.evdenCik(q, L, dt); if (q.t > 6.4) { this.pro = null; this.past = false; this.spawn(-1); this.emit('basla'); } } else if (q.st === 'son') { p.vx = 0; p.low = true; p.kn += dt; if (q.t > 17) { this.ended = true; this.emit('end'); } }
  }
  // Eşikten geçer: kapının önünde sırtını döner, içeri değil ışığa doğru yürür
  evdenCik(q, L, dt) { const p = this.p; p.x = toward(p.x, L.x1 - 21, 46 * dt); p.vx = q.t < 1.7 ? 40 : 0; p.face = 1; p.y = L.y; q.gec = clamp((q.t - 0.15) / 1.45, 0, 1); }
  // ── Buldum sanmak: oyun üç kez bitmiş gibi yapar. k 0: rahatlık, 1: alkış, 2: vazgeçmek
  sanBas(k) { this.san = { k, t: 0, i: 0, fresh: false }; const p = this.p; if (this.past) this.setPast(false); p.vy = 0; p.face = 1; this.breath = this.maxBreath; this.emit('san', { k }); }
  sanStep(inp, dt) {
    const q = this.san, p = this.p, t = (q.t += dt); p.vx = toward(p.vx, 0, 300 * dt); p.x += p.vx * dt; p.jheld = !!inp.jump;
    if (q.k === 2 && t > 1.2) { p.low = true; p.kn += dt; }
    const any = !!(inp.hold || inp.x || inp.jump || inp.act); if (!any) q.fresh = true; let end = false;
    if (t > 3 && !q.ner) { q.ner = 1; this.emit('nefesin'); } end = t > 6.4 || (t > 3.6 && q.fresh && any); // vazgeçer; ama nefesi vazgeçmez
    if (end) { this.san = null; this.sandi.add(q.k); p.low = false; p.kn = 0; if (q.k === 2) p.face = -1; this.emit('sanbit', { k: q.k }); }
  }
  // Alkışlayan kalabalık, alkış bitince peşine düşer
  sanma(dt) {
    yuvaAdim(this, dt); if (!this.dead) sahneAdim(this, dt);
  }
  // Balığın karnı: çırpındıkça kararır, durunca açılır
  inBelly(inp, dt) {
    const b = this.belly, p = this.p; b.t += dt; b.dx = (b.dx || 0) * 0.985 + (inp.x || 0) * 0.4 * dt;
    const busy = !!(inp.x || inp.jump), o = b.still; // Yunus gibi: çırpınana karanlık, nefesini tutup teslim olana yol
    b.still = busy ? Math.max(0, b.still - dt * 2.5) : b.still + dt * (inp.hold ? 1.5 : 1); if (o < 1.6 && b.still >= 1.6) this.emit('tasiniyor'); b.strug = busy ? b.strug + dt : b.strug;
    p.vx = p.vy = 0; p.ground = false; this.setPast(false); this.breath = this.maxBreath;
    if (b.still > 5.4 && b.t > 6) { const o = this.L.chase.out; Object.assign(p, { x: o.x, y: o.y, fall: o.y, ground: true, state: 'free', face: 1, ride: null }); this.belly = null; this.emit('bellyout'); }
  }

  setPast(v) {
    if (this.past === v) return;
    this.past = v; this.sw = this.time;
    this.emit(v ? 'hold' : 'release', { left: this.breath / this.maxBreath });
    // Keşke sandığı: geçmişte ve bugünde ayrı yerde durur; geçmişte kıpırdarsa bugünü de değişir
    for (const c of this.crates) if (c.mem) {
      if (v) { c.N = { x: c.x, y: c.y }; c.x = c.P.x; c.y = c.P.y; c.moved = false; } else { c.P = { x: c.x, y: c.y }; if (c.moved) { c.N = { ...c.P }; this.emit('regret', { x: c.x }); } else { c.x = c.N.x; c.y = c.N.y; } }
      c.vy = 0; const q = this.p; if (q.ride === c) { q.ride = null; q.ground = false; }
      if (q.x + K.HW > c.x && q.x - K.HW < c.x + c.w && q.y > c.y + 1 && q.y - K.H < c.y + c.h) { q.y = c.y; q.vy = 0; q.fall = q.y; }
    }
    // Tutunulan ip bu zamanda yoksa: aynı yerde bir başkası varsa ona geçilir, yoksa düşülür
    if (this.p.state === 'climb' && !this.active(this.p.rope)) { const q = this.p, o = this.ropes.find((r) => this.active(r) && this.ropeAt(r, q.x, q.y - q.rlen, 9)); if (o) { q.rope = o; q.rr = clamp(q.y - q.rlen - o.y0, 4, o.len - 4); this.emit('grab', { kind: o.kind }); } else this.drop(); }
    // Yankı: nefes tutarken yaptıkların, bırakınca kendiliğinden yinelenir
    // Tekrar nefes tutunca silinir. Beklemek gerekmez: süreyi nefes değil, yaptıkların belirler.
    const zone = this.L.echoes.some((z) => this.p.x > z.x0 && this.p.x < z.x1);
    if (v) { this.echo = null; this.rec = zone ? [] : null; this.hT = this.time; } else if (!this.rec && this.L.echoes.length && this.p.x > this.L.echoes[0].x1 && this.time - (this.hT ?? this.time) > 0.35) this.emit('echoyok'); else if (this.rec) { if (this.rec.length > 8) { this.echo = { rec: this.rec, i: 0 }; this.emit('echo'); } this.rec = null; }
    // Yeni beliren katı kızın üstüne geldiyse küçük taşmaları düzelt
    const p = this.p;
    if (this.dead) return;
    for (const s of this.L.solids) {
      if (!s.t || !this.active(s)) continue;
      const l = p.x + K.HW - s.x, r = s.x + s.w - (p.x - K.HW), u = p.y - s.y, d = s.y + s.h - (p.y - K.H);
      if (l <= 0 || r <= 0 || u <= 0 || d <= 0) continue;
      if (u < 16) { p.y = s.y; p.vy = 0; } else if (l < 13) p.x -= l; else if (r < 13) p.x += r;
      else this.die('buried');
    }
  }

  holding(inp, dt) {
    const p = this.p;
    if (this.finale) { // kulede su yükselir, sonra ilk sahneye dönülür
      this.finale += dt; if (inp.hold !== undefined) this.setPast(!!inp.hold); this.breath = this.maxBreath; { const f = this.finale; if (f - dt < 4.6 && f >= 4.6) this.emit('kandil'); } if (this.finale > 9.6) this.startPro(2); return;
    }
    if (!inp.hold) { if (this.breath > 0.8) this.spent = false; }
    const want = !!inp.hold && !this.spent && this.breath > 0;
    if (want !== this.past && this.time - this.sw > 0.14) this.setPast(want);
    if (this.past) {
      this.breath -= dt;
      if (this.breath <= 0) { this.breath = 0; this.spent = true; if (this.drow > 0.02) { this.drow = 0; this.emit('ayik'); } this.emit('gasp'); this.setPast(false); }
    } else {
      const w = this.waterAt(p.x, p.y - K.H + 6);
      if (!w) this.breath = Math.min(this.maxBreath, this.breath + K.REGEN * dt * (this.opts.longBreath ? 1.5 : 1));
    }
  }

  waters(dt) {
    for (const w of this.L.waters) {
      const on = (w.her || this.past === !!w.inv) && !(w.tower && this.p.x < w.x0 - 200);
      const top = w.key && this.flags[w.key] ? w.alt : w.top;
      const last = w.tower && this.finale; // finalde su yavaşça her şeyi örter
      const tgt = on ? top - (last ? 170 : 0) : w.floor;
      const up = tgt < w.cur;
      if (last && on && w.cur <= top + 1) { w.cur = toward(w.cur, tgt, 42 * dt); continue; }
      w.cur = toward(w.cur, tgt, (up ? (w.inv ? 1500 : on && w.key && w.cur < w.top + 1 ? 95 : 460) : w.inv ? 1700 : 760) * dt);
    }
  }

  // ── Ağırlık, kapı, terazi, bant
  over(o, x, y, tol = 6) { return x > o.x && x < o.x + o.w && Math.abs(y - o.y) < tol; }
  weight(o, live = true, tol = 6) {
    const p = this.p; let n = 0;
    if (live && (p.ground || tol > 6) && p.state !== 'dead' && this.over(o, p.x, p.y, tol)) n += 1 + this.load;
    for (const c of this.crates) {
      const q = c.mem && o.t ? (o.t === 'past' ? (this.past ? c : c.P) : this.past ? c.N : c) : c;
      if (this.over(o, q.x + c.w / 2, q.y + c.h, tol)) n += 2;
    }
    for (const s of this.stones) if (!s.held && this.over(o, s.x, s.y, tol + 2)) n += 1;
    if (this.echo && live) { const e = this.echoAt(); if (this.over(o, e.x, e.y, o.plat ? 110 : tol + 2)) n += 1 + e.n; }
    if (this.shade && this.over(o, this.shade.x, this.shade.y, o.plat ? 110 : tol + 2)) n += 1 + this.shade.n;
    if (this.nefs && this.over(o, this.nefs.x, this.nefs.y, tol)) n += 1;
    return n;
  }
  echoAt() { const e = this.echo, n = e.rec.length, r = e.rec[Math.min(e.i, n - 1)]; if (e.i < n) return r; let y = r.y; for (const q of this.scales) for (const s of [q.A, q.B]) if (r.x > s.x && r.x < s.x + s.w && Math.abs(s.y - y) < 130) y = s.y; return { ...r, y, vx: 0, vy: 0, g: true, s: 'free' }; }
  machines(dt) {
    const p = this.p;
    for (const o of this.L.plates) {
      const w0 = o.strict && !this.active(o) ? -1 : this.weight(o, this.active(o)), was = this.signals[o.id]; let on = o.inv ? w0 === 0 : w0 >= o.need;
      if (o.greed) { // verdikçe bir fazlasını ister; hepsi geri alınınca istemez olur
        const q = (this.greed[o.id] ||= { t: 0, seen: false, need: 1 }), st = this.stones.some((v) => !v.held && this.over(o, v.x, v.y, 8)); q.seen ||= st; q.t = q.seen && !w0 && !this.load ? q.t + dt : 0; q.need = w0 ? w0 + 1 : q.seen ? 0 : 1; q.open ||= q.t > 1.4; on = q.open;
      }
      (this.wt ||= {})[o.id] = Math.max(0, w0); this.signals[o.id] = on; if (on !== !!was && Math.abs(p.x - o.x) < 900) this.emit('plate', { on, x: o.x });
    }
    for (const g of this.gates) {
      const open = g.ids.every((i) => this.signals[i] || this.flags[i]), under = p.x + K.HW + 2 > g.x && p.x - K.HW - 2 < g.x + g.w;
      let prop = 0; if (!open) { for (const c of this.crates) if (c.x + c.w > g.x && c.x < g.x + g.w && Math.abs(c.y + c.h - g.y - g.full) < 8) prop = Math.max(prop, (c.h + 1) / g.full); for (const q of this.stones) if (!q.held && q.x > g.x - 5 && q.x < g.x + g.w + 5 && Math.abs(q.y - g.y - g.full) < 8) prop = Math.max(prop, 13 / g.full); } // altına konan şey kapıyı tutar
      const k0 = g.k; const T = open ? g.rise || 0.75 : g.slow || 0.9, yer = Math.min(prop, g.k); if (open !== g.yon) { g.yon = open; g.v = 0; }
      if (open) { g.v = Math.min(1.12 / T, g.v + (5.2 / T / T) * dt); g.k = Math.min(1, g.k + g.v * dt); } else if (under || g.k <= yer) { g.v = 0; } else { g.v = g.slow > 1.5 ? Math.min(1.03 / T, g.v + (18 / T / T) * dt) : g.v + (2 / T / T) * dt; const kk = g.k - g.v * dt; if (prop && kk <= yer && !g.sik) { g.sik = true; const c = this.crates.find((c) => c.x + c.w > g.x && c.x < g.x + g.w && Math.abs(c.y + c.h - g.y - g.full) < 8); if (c) c.ez = 1; this.emit('sikisti', { x: g.x + g.w / 2, y: g.y + g.full, v: g.v, tas: !c }); } g.k = Math.max(yer, kk); } if (open) g.sik = false; // zincire bağlı kapı makaranın izin verdiği hızda iner
      if ((k0 === 0) !== (g.k === 0) && Math.abs(p.x - g.x) < 700) this.emit('gate', { open: g.k > 0, x: g.x });
      g.h = g.full * (1 - g.k);
    }
    for (const q of this.scales) {
      if (Math.abs(q.A.x - p.x) > 900) continue;
      const a = this.weight(q.A, true, 5), b2 = this.weight(q.B, true, 5), tgt = a === b2 ? 0 : a > b2 ? q.range : -q.range;
      const fark = Math.min(1.35, 0.8 + 0.22 * Math.abs(a - b2)), yol = tgt - q.d; q.v = toward(q.v || 0, Math.sign(yol) * Math.min(62 * fark, Math.sqrt(2 * 260 * Math.abs(yol)) + 4), 260 * dt); const d = Math.abs(yol) < 0.25 && Math.abs(q.v) < 14 ? tgt : clamp(q.d + q.v * dt, -q.range, q.range), step = d - q.d;
      if (!step) { q.A.dy = q.B.dy = 0; q.v = 0; continue; }
      let block = false; // inen kefe altındaki kızı ezmez
      for (const [s, dy] of [[q.A, step], [q.B, -step]]) if (dy > 0 && p.x + K.HW > s.x && p.x - K.HW < s.x + s.w && p.y > s.y + 11 && p.y - K.H < s.y + s.h + dy + 1) block = true;
      if (block) { q.A.dy = q.B.dy = 0; q.v = 0; continue; }
      q.d = d; this.shiftPan(q.A, q.y + d); this.shiftPan(q.B, q.y - d);
    }
    for (const q of this.lifts) { // asansör kolun yönüne gider; altında biri varsa durur
      const on = this.levers.find((l) => l.id === q.id).on, he = on ? q.y1 : q.y0; q.v = Math.min(q.v === undefined ? 0 : q.v + 90 * dt, 46, Math.sqrt(180 * Math.abs(he - q.y)) + 3); const y = toward(q.y, he, q.v * dt); if (y === q.y) { if (q.mv) this.emit('liftstop', { x: q.x }); q.mv = false; q.dy = 0; q.v = 0; continue; }
      if (y > q.y && p.x + K.HW > q.x && p.x - K.HW < q.x + q.w && p.y > q.y + 11 && p.y - K.H < y + 11) { q.dy = 0; continue; } if (!q.mv) this.emit('winch', { x: q.x }); q.mv = true; this.shiftPan(q, y);
    }
    const ku = this.kur; if (ku && Math.abs(ku.x - p.x) < 900) { // kürsü: baktırdıkça batırır, secde edeni yükseltir
      const inn = p.x + K.HW > ku.x && p.x - K.HW < ku.x + ku.w, on = p.ground && inn && Math.abs(p.y - ku.y) < 3, under = !on && p.x > ku.x - 8 && p.y > ku.y0 + 12 && p.x < ku.x + ku.w + 300, ust = p.x > ku.x + ku.w && p.y < ku.y0 - 40, dur = (ku.dur = on && !p.low && Math.abs(p.vx) < 25 ? (ku.dur || 0) + dt : 0), tgt = on ? (!p.low && dur < (ku.y < ku.y0 - 30 ? 1.4 : 0.5) ? ku.y : p.low ? (p.kn > 0.45 ? ku.y0 - ku.up : ku.y) : ku.y0 + ku.dn) : ust ? ku.y0 - ku.up : ku.y0, y = toward(ku.y, tgt, (on ? (p.low ? 62 : ku.y < ku.y0 - 4 ? 34 : 24) : 120) * dt);
      if (y !== ku.y && !(under && y < ku.y && p.y > ku.y + 4)) { if (!ku.mv) this.emit('winch', { x: ku.x }); ku.mv = true; this.shiftPan(ku, y); if (y === ku.y0 - ku.up && on) this.emit('yuksek', { x: ku.x }); if (y === ku.y0 + ku.dn && on) this.emit('dip', { x: ku.x }); } else { ku.mv = false; ku.dy = 0; }
    }
    for (const c of this.L.belts) if (this.active(c)) {
      for (const o of this.crates) if (this.over(c, o.x + o.w / 2, o.y + o.h)) this.pushCrate(o, c.v * dt);
      for (const o of this.stones) if (!o.held && this.over(c, o.x, o.y)) o.x += c.v * dt;
    }
  }
  shiftPan(s, y) {
    const old = s.y, p = this.p; s.dy = y - old; s.y = y;
    if (p.state === 'free' && p.vy >= 0 && p.x + K.HW > s.x + 1 && p.x - K.HW < s.x + s.w - 1 && Math.abs(p.y - old) < 4) { p.y = y; p.vy = 0; p.ground = true; p.fall = y; p.ride = null; }
    for (const c of this.crates) if (c.x + c.w > s.x + 1 && c.x < s.x + s.w - 1 && Math.abs(c.y + c.h - old) < 4) c.y = y - c.h;
    for (const o of this.stones) if (!o.held && o.x > s.x && o.x < s.x + s.w && Math.abs(o.y - old) < 4) o.y = y;
  }
  birakTas() { const p = this.p, s = this.stones.find((q) => q.held); if (!s) return; const dik = p.ground && Math.abs(p.vx) < 30; s.held = false; this.load = 0; const x = p.x + p.face * 11; s.x = this.free(x, p.y) ? x : p.x; s.y = p.y - (dik ? 3 : 14); s.vy = 20; s.vx = dik ? 0 : p.vx * 0.55; this.emit('put', { x: s.x }); tikirti(this, s.x, p.y, 320, 1); }
  // El: taş alıp bırakır, kol çeker, kulplu sandığı tutar
  hands(inp, dt) {
    const p = this.p, e = !!inp.act && !p.aheld; p.aheld = !!inp.act; this.near = null; p.eg = Math.max(0, (p.eg || 0) - dt);
    if (p.state !== 'free') { p.pull = null; p.is = null; return; }
    if (p.is) { // eğilir, kavrar, doğrulur: taş ancak el değince kalkar, yere değince bırakılır
      const q = p.is; q.t += dt; if (q.t >= 0.2) { p.is = null; if (q.al) { if (!q.s.held && Math.abs(q.s.x - p.x) < 24 && Math.abs(q.s.y - p.y) < 15) { q.s.held = true; this.load = 1; this.emit('pick', { x: q.s.x }); } } else this.birakTas(); } return;
    }
    if (this.load) {
      this.near = 'birak'; if (!e) return; if (p.ground && Math.abs(p.vx) < 30) { p.is = { t: 0, al: false }; p.eg = 0.42; } else this.birakTas(); return;
    }
    if (this.lamp === 1) { this.near = 'fener'; if (e) { this.lamp = 2; this.emit('lampoff', { x: p.x }); return; } }
    if (!p.ground && !p.swim) { p.pull = null; return; }
    if (this.tohum.length && canliEl(this, e)) { p.pull = null; return; }
    const st = this.stones.filter((q) => !q.held && Math.abs(q.x - p.x) < 21 && Math.abs(q.y - p.y) < 15).sort((u, v) => Math.abs(u.x - p.x) - Math.abs(v.x - p.x))[0], lv = this.levers.find((q) => Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 8);
    if (st) { this.near = 'al'; if (e) { p.is = { t: 0, al: true, s: st }; p.eg = 0.46; if (Math.abs(st.x - p.x) > 3) p.face = Math.sign(st.x - p.x); return; } } else if (lv) { this.near = 'kol'; if (e) { lv.on = !lv.on; this.act = lv.id; p.face = Math.sign(lv.x - p.x) || 1; p.lev = 0.5; this.emit('lever', { x: lv.x, on: lv.on }); return; } }
    const hu = this.hunter; if (hu && hu.st === 'kapan' && hu.t > 3 && Math.abs(hu.x - p.x) < 44 && Math.abs(p.y - hu.y) < 10 && !st) { this.near = 'coz'; if (e) { hu.st = 'ozgur'; hu.t = 0; p.lev = 0.5; this.emit('freed', { x: hu.x }); return; } }
    const ca = this.cares.find((q) => q.kind === 'kus' && !this.cared.has(q.i) && !this.past && Math.abs(q.x - p.x) < 24 && Math.abs(q.y - p.y) < 8); if (ca && !st) { this.near = 'coz'; if (e) { p.lev = 0.5; this.cared.add(ca.i); this.emit('cared', { kind: ca.kind, x: ca.x, i: ca.i }); return; } }
    const c = this.crates.find((q) => q.grip && Math.abs(q.y + q.h - p.y) < 5 && (Math.abs(q.x - K.HW - p.x) < 11 || Math.abs(q.x + q.w + K.HW - p.x) < 11)); if (c && !st) this.near = 'tut'; const gl = !st && !lv && !c && gulleEl(this); if (gl) this.near = 'tut';
    if (!inp.act || !p.ground || p.ride) p.pull = null; else if (!p.pull && c && !st && !lv) { p.pull = c; this.emit('grip', { x: p.x }); } else if (!p.pull && gl) { p.pull = this.gul; this.emit('grip', { x: p.x, demir: true }); }
  }
  // Tutulan sandıkla birlikte yürüme: yüzü sandıkta, adımı istediği yöne
  dragging(inp, dt) {
    const p = this.p, c = p.pull, side = c.x + c.w / 2 > p.x ? 1 : -1; p.face = side; const ax = clamp(inp.x || 0, -1, 1); p.vx = toward(p.vx, ax * K.DRAG, 260 * dt); p.push = false; p.fall = p.y;
    const gap = side > 0 ? c.x - K.HW - p.x : p.x - K.HW - (c.x + c.w); if (Math.abs(c.y + c.h - p.y) > 5 || gap > 15) { p.pull = null; return false; } if (gap > 0.5) p.x += side * Math.min(gap, 90 * dt); // eli kulpa yetişir
    const m = p.vx * dt; if (!m) return true; const nx = p.x + m; let ok;
    if (m * side > 0) ok = this.pushCrate(c, m); else { const g = this.floorUnder(nx, p.y); ok = Math.abs(g - p.y) < 3 && this.free(nx, Math.min(g, p.y), c); if (ok) ok = this.pushCrate(c, m, true); }
    if (ok) { p.x = nx; p.dragd = (p.dragd || 0) + Math.abs(m); } else p.vx = 0; return true;
  }
  moveStones(dt) {
    const p = this.p;
    for (const s of this.stones) {
      if (s.held) { s.x = p.x + p.face * 8; s.y = p.y - 15; continue; }
      const oy = s.y; s.vy = Math.min(600, s.vy + K.G * dt); const gy = groundY(this.L.pts, s.x); let g = gy;
      for (const o of this.solidsNear(s.x - 1, s.x + 1)) if (o.y >= s.y - 4 && o.y < g) g = o.y;
      s.y += s.vy * dt; if (s.y >= g) { if (s.vy > 90) this.emit('stonehit', { x: s.x, v: s.vy }); s.y = g; s.vy = s.vy > 110 ? -s.vy * 0.24 : 0; }
      // taş yokuşta durmaz
      const sl = g === gy && s.y === g ? groundY(this.L.pts, s.x + 3) - groundY(this.L.pts, s.x - 3) : 0; const eg = Math.abs(sl) < 14 ? Math.atan(sl / 6) : 0, yerde = s.y === g; s.vx = (s.vx || 0) + (yerde && Math.abs(eg) > 0.13 ? (5 / 7) * K.G * Math.sin(eg) * Math.cos(eg) * 0.8 * dt : 0); if (yerde) s.vx = Math.abs(eg) > 0.13 ? s.vx * (1 - 0.9 * dt) : toward(s.vx, 0, 230 * dt); s.vx = clamp(s.vx, -230, 230); if (s.vx) { const nx = s.x + s.vx * dt; if (this.walls.some((q) => s.y > q.top + 3 && s.y - 8 < q.bot && (s.x - q.x) * (nx - q.x) <= 0)) s.vx *= -0.25; else { s.x = nx; s.rot = (s.rot || 0) + (s.vx * dt) / 7; } s.y = Math.min(s.y, groundY(this.L.pts, s.x)); }
    }
  }
  lureOn(q) { return (this.time + q.ph) % q.period < q.on; }
  // Fısıltı, çöken zemin ve üstüne inen kaya
  trials(dt) {
    const p = this.p, L = this.L;
    L.whispers.forEach((w, i) => { if (!this.said.has(i) && p.x > w.x && p.x < w.x + w.w) { this.said.add(i); this.emit('whisper', { text: w.text }); } });
    const z = L.vexes.find((q) => p.x > q.x0 && p.x < q.x1), kneel = p.low && p.ground && p.kn > 0.12;
    if (z && !p.bound) {
      const calm = p.ground && p.vx > 60 && !this.past;
      if (!p.ground && !this.vj && p.vy < -200) { this.vj = true; this.vex += z.jump; } if (p.ground) this.vj = false;
      this.vex += dt * (kneel ? -5 : z.rise || (calm ? -0.24 : p.vx < -30 ? z.back : p.ground || this.past ? z.stop : 0)); if (kneel && this.vex > 0.12 && !this.vk) { this.vk = true; this.emit('dagit', { v: this.vex, ilk: !!z.ilk }); } if (!kneel) this.vk = false; this.vex = clamp(this.vex, 0, z.ilk ? 0.94 : 2); if (z.ilk && this.vex > 0.5 && !this.said.has('vex')) { this.said.add('vex'); this.emit('vexilk'); }
      if (this.vex >= 1) { this.vex = 1; p.bound = dt; p.vx = 0; if (this.past) this.setPast(false); this.emit('bound'); }
    } else if (!z) { this.vex = Math.max(0, this.vex - dt * 2.4); p.bound = 0; }
    // gaflet: ağırlaştırır, uyutur. Ancak nefesi tükenen uyanır
    const dz = L.drowse.find((q) => p.x > q.x0 && p.x < q.x1); if (dz) { if (!this.past) this.drow += dt * dz.rate; if (this.drow >= 1) { this.drow = 1; this.sleep = dt; p.vx = 0; this.emit('uyku'); } } else this.drow = Math.max(0, this.drow - dt);
    // çağrı: duyup duran, eğilip dinleyen cevap vermiş olur
    L.calls.forEach((q, i) => { if (p.x > q.x0 && p.x < q.x1) { if (!this.said.has('c' + i)) { this.said.add('c' + i); this.emit('cagri', { i }); } if (p.kn > 2 && !this.called.has(i)) { this.called.add(i); this.breath = this.maxBreath; this.emit('cevap', { i }); } } });
    // arzu: açıkken yüzünü dönene çeker, çekirdeğine değeni bırakmaz
    for (const q of L.lures) if (this.lureOn(q) && !p.low && Math.hypot(q.x - p.x, q.y - p.y + 17) < 44 && !p.ground) { if (p.vx) this.emit('kapildi', { x: q.x, y: q.y }); p.vx = 0; p.caught = 0.5; } p.caught = Math.max(0, (p.caught || 0) - dt);
    // kuyu
    const k = L.well, wl = this.well;
    if (!wl.on && !wl.st && p.x > k.x - 420 && p.x < k.x) { wl.on = true; wl.x = p.x - 330; this.emit('beast', { x: wl.x }); }
    if (wl.on) { const inWell = p.y > k.y + 20 || wl.st > 0; wl.x = inWell ? toward(wl.x, k.x - 104, 150 * dt) : wl.x + (wl.v = toward(wl.v ?? 60, p.x - wl.x > 300 ? 170 : 126, 150 * dt)) * dt; if (!inWell && p.x - wl.x < 40 && p.x - wl.x > -60) this.die('beast'); }
    if (!wl.st && p.state === 'free' && Math.abs(p.x - k.x) < k.w && p.y > k.grab + 8 && p.y < k.floor - 40) { wl.st = 1; wl.t = 0; p.state = 'cling'; this.emit('cling'); }
    if (Math.abs(p.x - k.x) < k.w && p.y > k.floor - 26 && !this.past) this.die('maw');
    // kendi ışığı
    const lm = L.lamp;
    if (!this.lamp && p.x > lm.x && p.x < lm.x1) { this.lamp = 1; this.emit('lamp', { x: p.x }); }
    if (this.lamp === 2) this.lampT = Math.min(1, this.lampT + dt / 2.4);
    if (this.lamp === 1) for (const q of lm.beasts) if (Math.abs(p.x - q.x) < 24 && p.y > lm.y - 66) this.die('beast');
    for (const s of this.slabs) {
      if (s.gone) { s.gone += dt; continue; } if (s.in) { this.indir(s, dt); continue; }
      if (p.ground && Math.abs(p.y - s.y) < 3 && p.x + K.HW > s.x && p.x - K.HW < s.x + s.w) { if (!s.age) this.emit('crack', { x: p.x, y: s.y }); s.age += dt * (this.load ? 30 : 1); }
      else if (s.age) s.age += dt;
      if (s.age > s.hold && s.kok) { s.in = 0.001; s.y0 = s.y; this.emit('cozul', { x: s.x + s.w / 2, y: s.y, w: s.w }); } else if (s.age > s.hold) { s.gone = 0.001; this.emit('collapse', { x: s.x + s.w / 2, y: s.y, w: s.w }); }
    }
    for (const d of this.dooms) {
      if (!d.on && p.x > d.x0 + 26 && p.x < d.x1 && Math.abs(p.y - d.y) < 60 && p.y <= d.y + 2) { d.on = this.time; this.emit('doom', { x: p.x }); }
      if (d.on && this.time - d.on > 0.35) { const o = d.cy; d.v = (d.v || 1180) + K.G * dt; d.cy = Math.min(d.y, d.cy + d.v * dt); if (d.cy >= d.y && o < d.y) this.emit('doomhit', { x: (d.x0 + d.x1) / 2 }); if (d.cy > p.y - K.H && p.y <= d.y + 2 && p.x + K.HW > d.x0 && p.x - K.HW < d.x1) this.die('crush'); }
    }
  }
  // Çatlayan zemin düşmez: kökler tutar, ağır ağır indirir. O sırada yukarıdaki yola kaya iner
  indir(s, dt) {
    const p = this.p, on = p.state === 'free' && p.vy >= 0 && Math.abs(p.y - s.y) < 6 && p.x + K.HW > s.x && p.x - K.HW < s.x + s.w, o = s.in; if (o > 3.6) return; s.in += dt; const t = s.in, an = (u) => o < u && t >= u, D = s.kok, a = 0.3, u = Math.max(0, t - a), d0 = 490 * a * a;
    s.y = s.y0 + (t < a ? 490 * t * t : D - (D - d0) * Math.exp(-u * 1.5) * (1 - 0.0 * u) + 9 * Math.exp(-u * 2.2) * Math.sin(u * 7)); if (t >= 3.6) s.y = s.y0 + D; if (on) { p.y = s.y; p.vy = 0; p.ground = true; p.fall = p.y; }
    if (an(a)) this.emit('kokler', { x: s.x + s.w / 2, y: s.y }); if (an(0.95)) for (const d of this.dooms) if (!d.on && Math.abs(d.x0 - s.x - s.w) < 5) { d.on = this.time; this.emit('doom', { x: d.x0 }); } if (an(2.9)) this.emit('zeminindi', { x: s.x + s.w / 2, y: s.y0 + D, on });
  }
  // Yankı kaydı, yankı oynatma ve peşten gelen gölge
  shadows() {
    const p = this.p, snap = () => ({ x: p.x, y: p.y, f: p.face, vx: p.vx, vy: p.vy, g: p.ground, s: p.state, n: this.load });
    if (this.rec && this.past) this.rec.push({ ...snap(), a: this.act }); this.act = null;
    if (this.echo) { const ea = this.echo.rec[this.echo.i]?.a; if (ea) { const l = this.levers.find((q) => q.id === ea); l.on = !l.on; this.emit('lever', { x: l.x, on: l.on, echo: true }); } // silüet çektiğin kolu da yeniden çeker
      if (++this.echo.i === this.echo.rec.length) this.emit('echostay'); if (!this.L.echoes.some((z) => p.x > z.x0 && p.x < z.x1)) { this.echo = null; this.emit('echoend'); } }
    const z = this.L.shades.find((q) => p.x > q.x0 && p.x < q.x1);
    if (!z) { this.trail = null; this.shade = null; return; }
    if (!this.trail) { this.trail = []; this.emit('shade'); }
    this.trail.push(snap()); const n = Math.round(z.delay / K.DT);
    if (this.trail.length > n) { this.shade = this.trail[this.trail.length - 1 - n]; if (Math.abs(this.shade.x - p.x) < 13 && Math.abs(this.shade.y - p.y) < 27) this.die('shade'); }
    if (this.trail.length > n + 10) this.trail.shift();
  }

  // Gölge: bakmadığın sürece gelir ve büyür. Bakınca durur, üstüne yürüyünce geriler ve küçülür
  stalk(dt) {
    const p = this.p, L = this.L, z = L.stalks.find((q) => p.x > q.x0 + (this.nefs?.z === q ? q.lim ?? -40 : 0) && p.x < q.x1); if (!z || (z.son && this.whole)) { this.nefs = null; return; }
    let n = this.nefs; if (n?.z !== z) { n = this.nefs = { z, x: z.son ? 2 * z.c - p.x : z.x0 + z.from, y: groundY(L.pts, z.x0), f: 1, vx: 0, vy: 0, big: 1, seen: false, low: false, kn: 0 }; this.emit('nefs', { son: !!z.son }); }
    if (z.son) { // karşısında: ayna gibi
      n.x = 2 * z.c - p.x; n.y = p.y; n.vx = -p.vx; n.vy = p.vy; n.f = -p.face; n.low = p.low; n.kn = p.kn; n.big = 1 + 0.28 * (p.low ? 0 : 1); n.g = p.ground;
      if (Math.abs(n.x - p.x) < 15) { if (p.low) { this.whole = true; this.nefs = null; this.emit('butun', { x: p.x, y: p.y }); } else this.die('shade'); } return;
    }
    const d = n.x - p.x, look = Math.sign(d) === p.face && Math.abs(d) < 480; if (look !== n.seen) { n.seen = look; this.emit('nefsbak', { look, x: n.x }); }
    if (look) { const to = p.vx * p.face > 20 ? Math.abs(p.vx) * 1.18 : 0; n.vx = toward(n.vx, Math.sign(d) * to, 900 * dt); n.big = Math.max(1, n.big - (to ? 0.3 : 0.05) * dt); n.f = -Math.sign(d); } else { n.big = Math.min(1.75, n.big + 0.09 * dt); n.vx = toward(n.vx, -Math.sign(d) * 118 * (0.9 + 0.1 * n.big), 420 * dt); n.f = -Math.sign(d); }
    let x = n.x + n.vx * dt; x = Math.max(z.x0 + z.lim, x); const gy = groundY(L.pts, x); if (Math.abs(gy - n.y) > 6) x = n.x; n.x = x; n.g = true;
    if (Math.abs(n.x - p.x) < 9 + 5 * n.big && Math.abs(n.y - p.y) < 30) this.die('shade');
  }

  moveCrates(dt) {
    const p = this.p;
    for (const c of this.crates) {
      if (c.hung) { // ipte asılı sandık: altına gelince önce gıcırdar, sonra düşer
        c.dy = 0; if (!c.creak && p.x > c.trip && p.x < c.trip + 200) { c.creak = this.time; this.emit('creak', { x: c.x + c.w / 2 }); }
        if (c.creak && this.time - c.creak > 0.34) { c.hung = false; this.emit('snap', { x: c.x + c.w / 2, y: c.y }); } else continue;
      }
      const oy = c.y, bot = c.y + c.h, cx = c.x + c.w / 2;
      const w = this.waterAt(cx, bot);
      if (w) {
        const tgt = w.cur - c.h * 0.6;
        c.vy = clamp((tgt - c.y) * 9, -470, 220);
      } else c.vy = Math.min(620, c.vy + K.G * dt);
      c.y += c.vy * dt;
      let g = Math.min(groundY(this.L.pts, c.x + 1), groundY(this.L.pts, cx), groundY(this.L.pts, c.x + c.w - 1));
      for (const s of this.solidsNear(c.x + 1, c.x + c.w - 1, c)) if (s.y >= bot - 5 && s.y < g) g = s.y;
      if (c.y + c.h > g) { if (c.vy > 160 && Math.abs(cx - p.x) < 600) this.emit('thud', { x: cx, v: c.vy }); c.y = g - c.h; c.vy = 0; }
      // ağırlık merkezi kenarı geçen sandık durmaz, kayar düşer
      if (!w && !c.vy && c.y + c.h === g) { const gl = groundY(this.L.pts, c.x + 1), gc = groundY(this.L.pts, cx), gr = groundY(this.L.pts, c.x + c.w - 1); const on = (x) => this.solidsNear(x - 1, x + 1, c).some((s) => Math.abs(s.y - g) < 4); if (gc > g + 10 && !on(cx)) c.x += (gl <= g + 1 || on(c.x + 1) ? 1 : gr <= g + 1 || on(c.x + c.w - 1) ? -1 : 0) * 80 * dt; }
      c.dy = c.y - oy;
      // düşen sandık altındakini ezer
      if (c.vy > 190 && !w && p.state !== 'mantle' && p.x + K.HW - 2 > c.x && p.x - K.HW + 2 < c.x + c.w && c.y + c.h > p.y - K.H + 3 && oy + c.h < p.y - K.H * 0.4) { this.die('crush'); }
      if (w && !c.inw && oy + c.h < w.cur + 30) this.emit('crsplash', { x: cx, y: w.cur, v: Math.abs(c.vy) }); c.inw = !!w;
      const over = p.x + K.HW > c.x && p.x - K.HW < c.x + c.w;
      if (over && p.state !== 'mantle') {
        const riding = p.ride === c;
        if (riding || (p.y > c.y && p.y - c.y < 24 && p.vy >= -1)) {
          if (c.dy < 0 || (riding && c.vy < 90)) {
            p.y = c.y; p.vy = 0; p.ground = true; p.ride = c; p.fall = p.y;
            if (p.state === 'hang') p.state = 'free';
          }
        }
      }
    }
  }

  tryMantle(top, dir, ref) {
    const p = this.p, h = p.y - top;
    if ((this.load && h > 15) || p.pull) return false;
    if (h < K.STEP - 1 || h > K.REACH || (!p.swim && p.vy < -150)) return false;
    if (p.ground && !p.swim) return false;
    const tx = p.x + dir * (K.HW * 2 + 2);
    if (!this.free(tx, top, ref)) return false;
    p.state = 'mantle'; p.t = 0; p.face = dir;
    p.m = { x0: p.x, y0: p.y, x1: tx, y1: top, ref, rx: ref ? tx - ref.x : 0 };
    p.vx = 0; p.vy = 0;
    this.emit('mantle', { x: p.x });
    return true;
  }
  mantle(dt) {
    const p = this.p, m = p.m; m.h ||= m.y0 - m.y1; m.dur ||= m.h < 20 ? 0.34 : p.swim ? 0.55 : 0.5 + clamp(m.h / 46, 0, 1) * 0.42;
    p.t += dt / m.dur;
    const y1 = m.ref ? m.ref.y : m.y1, x1 = m.ref ? m.ref.x + m.rx : m.x1, k = clamp(p.t, 0, 1), e = (a, b) => { const u = clamp((k - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    if (m.h < 20) { p.y = m.y0 + (y1 - m.y0) * e(0, 0.7); p.x = m.x0 + (x1 - m.x0) * e(0.25, 1); } else {
      const low = y1 + Math.min(m.h + 3, 43), mid = y1 + 15; // asılı duruş, sonra göğüs kenarda
      p.y = k < 0.24 ? m.y0 + (low - m.y0) * e(0, 0.24) : k < 0.62 ? low + (mid - low) * e(0.24, 0.62) : mid + (y1 - mid) * e(0.62, 0.86);
      p.x = m.x0 + (x1 - m.x0) * (0.12 * e(0.4, 0.62) + 0.88 * e(0.6, 0.9));
    }
    p.fall = p.y; m.top = y1; m.edge = m.ref ? (p.face > 0 ? m.ref.x : m.ref.x + m.ref.w) : m.x0 + p.face * K.HW;
    if (p.t >= 1) { p.state = 'free'; p.ground = true; p.ride = m.ref || null; p.x = x1; p.y = y1; p.vy = 0; p.coyote = 0.08; }
  }
  // ── İp, merdiven, sarmaşık
  ropeAt(r, hx, hy, tol) { const dx = hx - r.x, dy = hy - r.y0, d = dx * Math.sin(r.th) + dy * Math.cos(r.th); return d > 2 && d < r.len + 6 && Math.abs(dx * Math.cos(r.th) - dy * Math.sin(r.th)) < tol; }
  tryGrab(inp) {
    const p = this.p, hy = p.y - K.H - 2; if (p.offT > 0 || p.swim || p.stun > 0) return false;
    if (p.ground && (inp.y || 0) > 0.4 && !this.load) { // kenardan aşağı, duvardaki ipe iner
      const d = this.ropes.find((q) => q.wall && this.active(q) && Math.abs((q.top ?? q.y0) - p.y) < 4 && Math.abs(q.x + q.wall * 7 - p.x) < 20); if (d) { p.x = d.x; p.rlen = K.H + 2; p.rr = 5; p.y = d.y0 + p.rr + p.rlen; p.state = 'climb'; p.rope = d; p.t = 0; p.cl = 0; p.face = d.wall; p.vx = p.vy = 0; p.ground = false; p.ride = null; p.jheld = true; this.emit('grab', { kind: d.kind }); return true; }
    }
    const up = (inp.y || 0) < -0.4; if (p.ground && !up) return false;
    const r = this.ropes.find((q) => Math.abs(q.x - p.x) < 200 && this.active(q) && (q !== p.lastRope || !(p.regrab > 0)) && this.ropeAt(q, p.x + p.face * 3, hy, q.wall || q.kind === 'ladder' ? 9 : 11)); if (!r) return false;
    if (this.load) { if (!p.full) { p.full = true; this.emit('handsfull'); } return false; }
    p.rlen = K.H + 2; p.state = 'climb'; p.rope = r; p.t = 0; p.cl = 0; p.slip = p.ground ? 0 : clamp(p.vy * 0.1 + 6, 0, 22); p.rr = clamp((p.x - r.x) * Math.sin(r.th) + (hy - r.y0) * Math.cos(r.th), 4, r.len - 4);
    if (!r.wall && r.kind === 'rope') r.om += (p.vx * Math.cos(r.th)) / (p.rr + 18); if (r.wall) p.face = r.wall;
    p.vx = p.vy = 0; p.ground = false; p.ride = null; p.push = false; p.jheld = true; this.emit('grab', { kind: r.kind }); return true;
  }
  drop(vx = 0, vy = 0) { const p = this.p; p.state = 'free'; p.lastRope = p.rope; p.regrab = 0.45; p.rope = null; p.vx = vx; p.vy = vy; p.fall = p.y; p.ground = false; p.coyote = 0; this.emit('letrope'); }
  climb(inp, dt) {
    const p = this.p, r = p.rope, y = inp.y || 0; p.t += dt; p.fall = p.y; p.wet = 0; p.swim = false; p.px = clamp(inp.x || 0, -1, 1);
    const v = y < -0.35 ? -K.CLIMB : y > 0.35 ? K.SLIDE : 0; if (p.slip > 0.2) { const d = p.slip * Math.min(1, dt * 9); p.rr += d; p.slip -= d; } p.cl = v; if (v < 0) p.reach = ((p.reach || 0) + dt * 1.75) % 1; p.rr = clamp(p.rr + (v < 0 ? v * (0.42 + 1.16 * Math.sin(p.reach * Math.PI) ** 2) : v) * dt, 4, r.len - 4);
    if (r.kind === 'rope' && !r.wall && inp.x) { p.face = Math.sign(inp.x); r.om += inp.x * K.PUMP * Math.cos(r.th) * dt; }
    const x = r.x + Math.sin(r.th) * (p.rr + p.rlen), ny = r.y0 + Math.cos(r.th) * (p.rr + p.rlen), g = this.floorUnder(p.x, p.y);
    if (ny >= g && v >= 0) { p.x = x; p.y = g; p.state = 'free'; p.lastRope = r; p.regrab = 0.3; p.rope = null; p.ground = true; p.vy = 0; p.fall = g; return; }
    if (this.free(x, ny) || r.wall) { p.x = x; p.y = ny; } else { r.om *= -0.35; r.th -= Math.sign(r.th) * 0.01; }
    if (r.wall && v < 0) { const top = r.top ?? r.y0; p.vy = 0; if (p.y - top <= K.REACH && this.tryMantle(top, r.wall)) { p.rope = null; return; } }
    const lp = inp.leap ?? inp.jump, j = lp && !p.jheld; p.jheld = !!lp;
    if (j) { const R = p.rr + 18, tv = r.om * R, ax = clamp(inp.x || 0, -1, 1), dir = r.wall ? (ax * r.wall < 0 ? ax : 0) : ax; if (dir) p.face = Math.sign(dir); this.drop(clamp(tv * Math.cos(r.th) * 0.95 + dir * 62, -255, 255), y > 0.35 ? 20 : -K.JUMP * (r.wall && !dir ? 0 : 0.7) - Math.abs(tv * Math.sin(r.th)) * 0.7); this.emit('jump', { x: p.x }); }
  }
  swingRopes(dt) {
    // raydaki makara kolun yönüne gider; yalnız bugünde vardır, geçmişte yerinde kalır
    for (const r of this.ropes) if (r.rail) { if (this.past) continue; const o = r.x, on = this.levers.find((q) => q.id === r.rail).on; r.v = toward(r.v || 0, Math.abs((on ? r.b : r.a) - r.x) < 1 ? 0 : on ? r.sp : -r.sp, 160 * dt); r.x = clamp(r.x + r.v * dt, r.a, r.b); const mv = r.x !== o; if (mv !== !!r.mv) this.emit(mv ? 'winch' : 'liftstop', { x: r.x }); if (!mv && r.mv) r.om += (r.v || 0) / 210; r.mv = mv; if (!mv) r.v = 0; }
    for (const r of this.ropes) { if (r.kind !== 'rope' || r.wall || Math.abs(r.x - this.p.x) > 900) continue; const on = this.p.rope === r, L = on ? this.p.rr + 18 : r.len * 0.67; r.om += -(K.G / L) * Math.sin(r.th) * dt; r.om *= 1 - (on ? 0.12 : 0.55) * dt; r.th += r.om * dt; if (Math.abs(r.th) > 1.05) { r.th = Math.sign(r.th) * 1.05; r.om *= -0.1; } }
  }
  // Kuyu: zincire tutunur, iki fare zinciri kemirir. Zıpla tuşu bırakır.
  cling(inp, dt) {
    const p = this.p, k = this.L.well, w = this.well; w.t += dt; p.x = toward(p.x, k.x, 90 * dt); p.y = toward(p.y, k.grab + K.H + 4, 160 * dt); p.fall = p.y; p.ground = false; p.vx = p.vy = 0;
    const j = inp.jump && !p.jheld; p.jheld = inp.jump;
    if ((j && w.t > 0.5) || w.t > k.time) { if (w.t > k.time) this.emit('snap', { x: p.x, y: k.grab }); w.st = 2; p.state = 'free'; p.vy = 30; this.emit('letgo'); }
  }
  hang(dt) {
    const p = this.p, c = p.chain;
    const l = c.y1 - c.y0 + 38; p.t += dt; const w = Math.min(1, p.t / 0.16); p.x += (c.x + Math.sin(c.th) * l - p.x) * w; p.y += (c.y0 + Math.cos(c.th) * l + (c.yk || 0) - p.y) * w; p.fall = p.y;
    if (p.t > 1.3) { p.state = 'free'; p.vy = 0; p.vx = c.om * l * 0.5; p.chainOff = 0.6; }
  }

  // Ayağın altındaki en yüksek zemin
  floorUnder(x, y) {
    let g = groundY(this.L.pts, x);
    for (const s of this.solidsNear(x - K.HW + 1, x + K.HW - 1)) if (s.y >= y - 9 && s.y < g) g = s.y;
    return g;
  }

  move(inp, dt) {
    const p = this.p; if (this.ropes.length && !p.low && this.tryGrab(inp)) return; p.lev = Math.max(0, (p.lev || 0) - dt); if (p.pull && p.pull === this.gul) return; if (p.pull && this.dragging(inp, dt)) return;
    // Alışkanlık: bugün hep ileri, geçmişte hep geri yürütür
    let ax = this.driven ? (this.past ? -1 : 1) : p.lev > 0.2 || p.eg > 0.16 ? 0 : clamp(inp.x || 0, -1, 1);
    // eğilme: aşağı basılıyken alçalır, yavaşlar; durursa diz çöker
    const lw = (inp.y || 0) > 0.45 && p.ground && !this.load && !p.swim && !p.pull; if (lw !== !!p.low) { if (lw) { p.low = true; this.emit('egil'); } else if (!p.ground || this.free(p.x, p.y, null, K.H)) p.low = false; }
    p.kn = p.low && !ax && Math.abs(p.vx) < 12 ? (p.kn || 0) + dt : 0;
    const lu = !p.low && this.L.lures.find((q) => Math.abs(q.x - p.x) < q.r && Math.abs(q.y - p.y) < 190 && Math.abs(q.x - p.x) > 5 && Math.sign(q.x - p.x) === p.face && this.lureOn(q)); p.lured = !!lu; if (lu && ax * p.face >= 0) ax = p.face; if (p.caught) ax = 0;
    const w = this.waterAt(p.x, p.y);
    const depth = w ? p.y - w.cur : 0;
    p.wet = depth;
    const wasSwim = p.swim;
    p.swim = !!(w && w.inv && this.past && depth > 20);
    if (p.swim && !wasSwim) this.emit('splash', { x: p.x });
    if (ax) p.face = Math.sign(ax);

    // Eğim: dik yamaçta ayak tutmaz. Yerçekimi iner, sürtünme tutar.
    let sl = 0; if (p.ground && !p.ride && !p.swim && Math.abs(groundY(this.L.pts, p.x) - p.y) < 2) { sl = (groundY(this.L.pts, p.x + 3) - groundY(this.L.pts, p.x - 3)) / 6; if (Math.abs(sl) > 3) sl = 0; } p.sl = sl;
    const dn = Math.sign(sl), th = Math.atan(Math.abs(sl)), dry = depth < 16, was0 = p.slide; p.slide = dry && Math.abs(sl) > 0.5 && ax * dn >= 0 && (ax !== 0 || Math.abs(sl) > 0.72 || Math.abs(p.vx) > 60); if (p.slide && !was0) this.emit('slide');
    // Önce yürür, yön basılı kaldıkça koşuya geçer
    if (p.ground) p.hr = ax && ax * (p.hd || ax) > 0 ? Math.min(2, (p.hr || 0) + dt) : 0; if (ax) p.hd = Math.sign(ax); const gait = clamp(((p.hr || 0) - 0.32) / 0.6, 0, 1), pace = (K.WALK + (K.RUN - K.WALK) * gait * gait * (3 - 2 * gait)) / K.RUN;
    // yatay hız
    let max = p.swim ? K.SWIM : p.low ? K.CROUCH : K.RUN * (1 - 0.5 * this.drow) * (this.driven || this.shade || this.nefs ? 1 : pace) * (depth > 8 ? clamp(1 - depth / 60, 0.45, 1) : 1) * K.LOADV[this.load] * yukHiz(this) * (p.stun > 0 ? 0.3 : 1) * (p.limp > 0 ? 0.84 : 1); p.limp = Math.max(0, (p.limp || 0) - dt); p.stun = Math.max(0, (p.stun || 0) - dt);
    const acc = p.swim ? 520 : p.ground ? (ax * p.vx > 0 ? K.ACC * (this.load ? 0.8 : 1) : K.DEC) : K.AIR;
    // ipten kopan kız hızını havada korur
    if (!p.ground && !p.swim && ax * p.vx > max) p.vx = toward(p.vx, ax * max, 130 * dt); else if (p.slide) { const tgt = dn * (ax ? 92 : 66) * (1 + 0.42 * Math.min(1.4, Math.abs(sl))), a = K.G * (Math.sin(th) - (ax ? 0.34 : 0.5) * Math.cos(th)) * Math.cos(th); p.vx = a > 0 ? toward(p.vx, tgt, (Math.abs(p.vx) > Math.abs(tgt) ? 420 : a * 1.15) * dt) : toward(p.vx, 0, -a * dt); p.hr = 1; } else if (p.ground && Math.abs(p.vx) > max && ax * p.vx > 0) p.vx = toward(p.vx, ax * max, 330 * dt); else p.vx = toward(p.vx, ax * max, acc * dt);

    // zıplama ve dikey hız
    p.buffer = inp.jump && !p.jheld ? 0.15 : Math.max(0, p.buffer - dt);
    p.jheld = inp.jump;
    p.coyote = p.ground ? 0.11 : Math.max(0, p.coyote - dt);
    if (p.swim) {
      p.vy = toward(p.vy, depth < 24 ? 0 : (inp.jump ? -K.RISE * 1.12 : -K.RISE * 0.86) * (1 - 0.3 * this.load), 520 * dt);
      p.fall = p.y; p.ground = false; p.ride = null;
    } else {
      if (p.buffer > 0 && p.coyote > 0 && !p.stun && !(p.low && !this.free(p.x, p.y, null, K.H))) { p.low = false;
        p.vy = -K.JUMP * (depth > 14 ? 0.82 : 1) * K.LOADJ[this.load]; p.buffer = 0; p.coyote = 0; p.ground = false; p.ride = null;
        this.emit('jump', { x: p.x });
      }
      const drag = w && !w.inv ? 0.45 : 1;
      p.vy = Math.min(w && !w.inv ? 120 : 640, p.vy + K.G * drag * dt * (p.vy < 0 && !inp.jump && p.vy > -260 ? 1.5 : 1));
    }

    // ── x ekseni
    p.push = false; p.duvT = Math.max(0, (p.duvT || 0) - dt);
    let belt = 0; for (const c of this.L.belts) if (this.active(c) && p.y <= c.y + 6 && this.over(c, p.x, p.y, p.ground ? 6 : 74)) belt = c.v; // bant üstünde zıplamak da kurtarmaz
    const dx = (p.vx + belt) * dt;
    if (dx) {
      const dir = Math.sign(dx);
      let nx = p.x + dx, hit = null;
      for (const wl of this.walls) {
        // yükselen basamak sağa, inen basamak sola giderken duvardır
        const face = dir > 0 ? wl.dir > 0 && p.x <= wl.x && nx + K.HW > wl.x : wl.dir < 0 && p.x >= wl.x && nx - K.HW < wl.x;
        if (!face) continue;
        if (p.y - wl.top <= K.STEP || p.y - this.h >= wl.bot) continue;
        nx = dir > 0 ? Math.min(nx, wl.x - K.HW) : Math.max(nx, wl.x + K.HW);
        hit = { top: wl.top };
      }
      for (const s of this.solidsNear(Math.min(p.x, nx) - K.HW - 1, Math.max(p.x, nx) + K.HW + 1)) {
        if (s.y >= p.y - 0.5 || s.y + s.h <= p.y - this.h) continue;
        const edge = dir > 0 ? s.x : s.x + s.w;
        if (dir > 0 ? !(p.x + K.HW <= edge + 3 && nx + K.HW > edge) : !(p.x - K.HW >= edge - 3 && nx - K.HW < edge)) continue;
        if (p.y - s.y <= K.STEP && p.ground && this.free(nx, s.y, s)) { p.y = s.y; continue; }
        if (s.vy !== undefined && p.ground && p.ride !== s && ax * dir > 0) {
          s.pv = Math.min(K.PUSH, (this.time - (s.pushed || -1) < 0.05 ? s.pv || 0 : 10) + 190 * dt); const m = Math.min(Math.abs(dx), s.pv * dt) * dir;
          if (this.pushCrate(s, m)) { p.push = true; nx = (dir > 0 ? s.x - K.HW : s.x + s.w + K.HW); p.vx = Math.max(24, s.pv) * dir; continue; }
        }
        nx = dir > 0 ? Math.min(nx, edge - K.HW) : Math.max(nx, edge + K.HW);
        hit = { top: s.y, ref: s.vy !== undefined ? s : null };
      }
      // dik yamaç yerine geçen eğimlerde yavaşla
      if (p.ground && !hit) {
        const rise = groundY(this.L.pts, p.x) - groundY(this.L.pts, nx);
        if (rise > 0 && !p.ride) nx = p.x + (nx - p.x) * clamp(1 - (rise / Math.abs(nx - p.x)) * (rise / Math.abs(nx - p.x) > 0.6 ? 0.42 : 0.24), 0.42, 1);
      }
      p.x = nx;
      if (hit) {
        p.vx = 0; if (ax && Math.sign(ax) === dir && p.ground && hit.top < p.y - 20) p.duvT = 0.12;
        if (ax && Math.sign(ax) === dir && this.tryMantle(hit.top, dir, hit.ref)) return;
      }
    }

    // ── y ekseni
    const was = p.ground, oy = p.y;
    let ny = p.y + p.vy * dt;
    if (p.vy < 0) {
      for (const s of this.solidsNear(p.x - K.HW + 1, p.x + K.HW - 1)) {
        if (s.y + s.h <= oy - this.h + 1 && s.y + s.h > ny - this.h) { ny = s.y + s.h + this.h; p.vy = p.swim ? 0 : 20; }
      }
    }
    let g = groundY(this.L.pts, p.x), ride = null, look = 'earth';
    for (const s of this.solidsNear(p.x - K.HW + 1, p.x + K.HW - 1)) {
      if (s.y >= oy - 1.5 - Math.max(0, -(s.dy || 0)) && s.y < g) { g = s.y; ride = s.vy !== undefined ? s : null; look = s.look || 'crate'; }
    }
    const stick = was && p.vy >= 0 && !p.swim && g - ny < 7;
    if (p.vy >= 0 && (ny >= g || stick)) {
      if (!was) {
        const h = g - p.fall;
        this.emit('land', { x: p.x, v: p.vy, look, wet: depth }); if (p.vy > 190) tikirti(this, p.x, g, 90 + p.vy * 0.5, (p.vy - 120) / 420);
        if (h > K.FALL && !(w && (!w.inv || this.past))) { p.y = g; this.die('fall'); return; }
        if (h > K.HARD && !w) { p.stun = 0.42; p.limp = 3.6; this.emit('hard', { x: p.x }); } // orta yükseklik: diz çöküp sendeler
      }
      p.y = g; p.vy = 0; p.ground = true; p.ride = ride; p.fall = g; p.look = look;
    } else if (g < ny) { // swim sırasında tabana değme
      p.y = g; p.ground = false;
    } else {
      p.y = ny; p.ground = false; p.ride = null;
      if (p.vy <= 0 || was) p.fall = Math.min(p.y, was ? p.y : p.fall);
    }
    if (p.vy < 0) p.fall = p.y;
    p.run = p.ground && Math.abs(p.vx) > 30 ? p.run + dt : 0;
  }

  pushCrate(c, m, pulled) {
    const nx = c.x + m, lead = m > 0 ? nx + c.w : nx;
    if (groundY(this.L.pts, lead) < c.y + c.h - 4) return false;
    for (const wl of this.walls) if (c.y + c.h > wl.top + 4 && c.y < wl.bot && (m > 0 ? c.x + c.w <= wl.x + 0.01 && lead > wl.x : c.x >= wl.x - 0.01 && lead < wl.x)) return false;
    for (const s of this.solidsNear(nx, nx + c.w, c)) if (s.y < c.y + c.h - 1 && s.y + s.h > c.y) return false;
    const ust = this.crates.filter((o) => o !== c && !o.hung && Math.abs(o.y + o.h - c.y) < 3 && o.x + o.w / 2 > c.x && o.x + o.w / 2 < c.x + c.w); c.x = nx; c.pushed = this.time; if (this.past) c.moved = true;
    for (const o of ust) this.pushCrate(o, m * 0.94); // üstteki sürtünmeyle gelir, biraz geride kalır
    return true;
  }

  world(dt, inp = {}) {
    const p = this.p, L = this.L;
    // boğulma
    const w = this.waterAt(p.x, p.y);
    const deep = w ? p.y - w.cur : 0;
    if (w && !w.inv && (!this.past || w.her) && deep > K.H - 4) {
      if (!this.drown) this.emit('splash', { x: p.x });
      this.drown += dt;
      if (this.drown > 0.85) this.die('drown');
    } else this.drown = 0;
    // alışkanlık bölgeleri
    const dz = L.drives.find((z) => p.x > z.x0 && p.x < z.x1);
    if (dz && !this.driven && p.x > dz.on) { this.driven = true; this.emit('drive', { on: true }); } else if (!dz && this.driven) { this.driven = false; this.emit('drive', { on: false }); }
    // ışıklar
    this.gokler(dt); damlaAdim(this, inp, dt);
    // dönen yol
    // gece: nefesini tutmadan eğilene dünya görünür, ayağa kalkınca yavaşça söner
    const G = L.gece; if (p.x > G.x0 && p.x < G.x1 + 60 || this.sabah) {
      if (this.sabah) this.nur = Math.min(1, this.nur + dt * 0.5);
      else if (this.past) this.nur = Math.max(0, this.nur - dt * 2.4);
      else if (p.low && p.ground) { if (p.kn > 0.2) { const o = this.nur; this.nur = Math.min(1, o + dt * 1.1); if (o < 0.02 && this.nur >= 0.02) this.emit('nur'); } }
      else this.nur = Math.max(0, this.nur - dt * (p.x > L.marks.geceK - 6 ? 0.55 : 0.27));
      G.sonen.forEach((q, i) => { if (!this.said.has('s' + i) && p.x > q.x - (q.k === 2 ? 352 : 118)) { this.said.add('s' + i); this.emit('sondu', { i, x: q.x }); } });
      if (!this.sabah && p.x > G.son && p.ground) { this.sabah = true; this.emit('sabah'); }
    } else this.nur = 0;
    const lp = L.loop;
    if (!this.loopOpen && p.x > lp.x0 - 200) {
      this.far = Math.max(this.far, p.x);
      if (p.x > lp.x0 + lp.len) { p.x -= lp.len; this.far = p.x; this.loops++; this.emit('loop', { dx: -lp.len, n: this.loops }); if (this.loops === 2 && !this.sandi.has(2)) this.sanBas(2); }
      else if (this.loops > 0 && p.x < this.far - 70) { this.loopOpen = true; this.emit('loopopen', { x: p.x }); }
    }
    // kapan ve avcı
    for (const c of this.crates) if (c.trap && c.open && p.ride === c && Math.abs(c.x + c.w / 2 - p.x) < 9) { c.open = false; this.die('trap'); }
    avcilar(this, dt); if (this.dead) return;
    // geçmişte ağlayan çocuk: yanında durmak yeter
    for (const q of this.cares) if (q.kind === 'cocuk' && !this.cared.has(q.i)) { q.k = this.past && Math.abs(p.x - q.x) < 46 && Math.abs(p.vx) < 8 && Math.abs(p.y - q.y) < 10 ? q.k + dt : Math.max(0, q.k - dt); if (q.k > 2.4) { this.cared.add(q.i); this.emit('cared', { kind: q.kind, x: q.x, i: q.i }); } }
    this.doom = !p.ground && p.state === 'free' && !p.swim && p.vy > 130 && (L.spikes.some((q) => p.x > q.x0 && p.x < q.x1 && p.y > q.y - 215 && p.y < q.y) || this.floorUnder(p.x, p.y) - p.y + (p.vy * p.vy) / (2 * K.G) > 185) && !this.waterAt?.(p.x, this.floorUnder(p.x, p.y) - 4);
    // dikenler
    for (const s of L.spikes) if (p.x > s.x0 && p.x < s.x1 && p.y > s.y - 66 && !(p.state === 'climb')) this.die('spike');
    // gülleler
    if (this.past) {
      for (const b of L.balls) {
        if (Math.abs(b.x - p.x) > 500) continue;
        const q = this.ballPos(b);
        const cx = clamp(q.x, p.x - K.HW, p.x + K.HW), cy = clamp(q.y, p.y - K.H, p.y);
        if ((cx - q.x) ** 2 + (cy - q.y) ** 2 < (b.r - 3) ** 2) { const sp = Math.cos((this.time * 2 * Math.PI) / b.period + b.phase) * b.amp * ((2 * Math.PI) / b.period) * b.len; p.vx = clamp(sp * 0.9, -240, 240); p.vy = -70 - Math.abs(sp) * 0.25; this.hitAt = { x: cx, y: cy }; this.vuran = b; this.die('ball'); } else {
          // kıl payı: sıyıran gülle nefesini keser, yere savurur; yakından geçen yalnız rüzgârını bırakır
          const d = Math.hypot(cx - q.x, cy - q.y) - b.r, sp = Math.cos((this.time * 2 * Math.PI) / b.period + b.phase) * b.amp * ((2 * Math.PI) / b.period) * b.len; if (!(b.near > 0) && Math.abs(sp) > 90) { if (d < 1.5 && p.ground) { b.near = 1.2; p.stun = 0.8; p.vx = Math.sign(sp) * 150; this.breath = Math.max(0.3, this.breath - 1); this.emit('graze', { x: cx, y: cy, d: Math.sign(sp) }); } else if (d < 30) { b.near = 1; this.emit('whoosh', { x: q.x, d: Math.sign(sp), k: 1 - d / 30 }); } } b.near = Math.max(0, (b.near || 0) - dt);
        }
      }
      for (const h of L.hammers) {
        if (Math.abs(h.x - p.x) > 200) continue;
        const q = this.hammerY(h);
        if (q.y > p.y - K.H + 4 && p.x + K.HW - 2 > h.x && p.x - K.HW + 2 < h.x + h.w) {
          if (q.down || q.k > 0.75) this.die('press');
        }
      }
    }
    // zincirler
    p.chainOff = Math.max(0, (p.chainOff || 0) - dt);
    for (const c of L.chains) {
      c.t = Math.max(0, c.t - dt); { const me = p.chain === c && p.state === 'hang', l = c.y1 - c.y0 + (me ? 24 : 0); c.th ||= 0; c.om ||= 0; c.om += (-(K.G / l) * Math.sin(c.th) - c.om * (me ? 0.5 : 1.1)) * dt; c.th += c.om * dt; c.yk = (c.yk || 0) * Math.exp(-dt * 7); }
      if (p.state === 'free' && !p.ground && !p.chainOff && Math.abs(p.x - c.x) < 17 && p.y - K.H - 12 < c.y1 && p.y - K.H + 20 > c.y1 - 26) {
        c.om = clamp((p.vx * 0.62) / (c.y1 - c.y0 + 24), -1.1, 1.1); c.yk = Math.min(9, Math.abs(p.vy) * 0.03); p.state = 'hang'; p.t = 0; p.chain = c; p.vx = 0; p.vy = 0; c.t = 3;
        if (c.act === 'lure') this.lured = 11.5; else this.flags[c.act] = true;
        this.emit('chain', { act: c.act, x: c.x });
      }
    }
    // kovalayan balık
    const f = this.fish, ch = L.chase;
    if (!f.on && !f.done && p.x > ch.x0 && p.x < ch.x1) { f.on = true; f.x = ch.from; this.emit('fish', { x: f.x }); }
    if (f.on) {
      const gap = p.x - f.x;
      f.v = toward(f.v ?? 50, gap > 330 ? 165 : 116, 120 * dt); f.x += f.v * dt;
      if (f.x > ch.x1) { f.on = false; f.done = true; this.emit('fishcrash', { x: ch.x1 }); }
      else if (gap < 34 && p.x > ch.last - 4) { f.on = false; f.done = true; this.belly = { t: 0, still: 0, strug: 0 }; this.emit('belly'); }
      else if (gap < 34 && p.x < ch.x1 && p.x > ch.x0 - 200) this.die('fish');
    }
    // pusudaki balık
    const k = L.lurker;
    this.lured = Math.max(0, this.lured - dt);
    const inside = p.x > k.x0 && p.x < k.x1;
    const tgt = this.lured ? k.bell + 60 : inside ? p.x : (k.x0 + k.x1) / 2 + Math.sin(this.time * 0.4) * 300;
    this.lurkV = toward(this.lurkV || 0, clamp((tgt - this.lurkX) * 5, -330, 330), 900 * dt); this.lurkX += this.lurkV * dt;
    if (inside && !this.past && deep > 5 && !this.lured) {
      this.threat += dt;
      if (this.threat > 0.62) this.die('fish');
    } else this.threat = Math.max(0, this.threat - dt * 2);
    // anılar
    if (this.past) for (const m of L.memories) if (!this.memories.has(m.id) && Math.abs(m.x - p.x) < 18 && m.y > p.y - K.H - 14 && m.y < p.y + 8) {
      this.memories.add(m.id); this.emit('memory', { id: m.id, x: m.x });
    }
    // kayıt noktaları
    for (let i = this.cp + 1; i < L.checkpoints.length; i++) {
      const c = L.checkpoints[i];
      if (c.r ? Math.abs(p.x - c.x) < c.r && Math.abs(p.y - c.y) < 4 && p.ground : p.x >= c.x && Math.abs(p.x - c.x) < 90 && Math.abs(p.y - c.y) < 60 && p.ground) {
        this.cp = i; this.emit('checkpoint', { i });
      }
    }
    if (p.x > L.finale.x && p.y < L.finale.y + 5 && p.ground && !this.finale) { this.finale = 0.001; p.vx = 0; this.emit('finale'); }
  }
}
