// Ses üç katmandır: dünyanın kendisi (snd/foley.mp3), bölümün havası (b0..b9 ve gerilimi g0..g9) ve ney (snd/ney.mp3).
// Ney her bölümde ezginin bir parçasını daha hatırlar, bütünü yalnız sonda duyulur. Kızın bütün solukları tek sestir.
import { ONE, LOOP, NEY, BED, AIR, GEC, EK, MUZ, PARCA, GER, PAD, CAN } from './foley.js';
import { SOZ } from './soz.js';
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SURF = { log: 'tahta', bridge: 'tas', pole: 'tahta', plank: 'tahta', crate: 'tahta', roof: 'tas', pier: 'tas', ledge: 'tas', ledge2: 'tas', slate: 'tas', slab: 'tas', pan: 'demir', block: 'tas', quay: 'tas', beam: 'tahta', light: 'cam' };
// Bölümün mekânı: yankının uzunluğu, koyuluğu ve miktarı; rüzgâr; zemin
const ROOM = [[2.2, 5200, 0.16], [2.8, 4200, 0.2], [2.4, 2600, 0.26], [5.5, 1100, 0.42], [4.6, 3600, 0.4], [2, 3200, 0.3], [3.2, 5600, 0.38], [3.6, 3000, 0.28], [4, 1500, 0.4], [5.2, 4600, 0.34]];
const WIND = [0.34, 0.36, 0.26, 0.14, 0.4, 0.2, 0.24, 0.5, 0.16, 0.34], KEY = [0, 5, -4, -1, 3, 2, 7, 5, 0, 0];

export class Audio {
  constructor() { this.on = false; this.vol = 0.9; this.ch = 0; this.buf = new Map(); this.last = {}; this.ground = ''; this.gT = 0; this.ten = 0; this.busyB = 0; this.nextBeat = this.nextBell = 0; this.nB = 6; }
  start() {
    if (this.on) { this.c.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.c = new AC({ latencyHint: 'interactive' })), G = (v = 1) => { const g = c.createGain(); g.gain.value = v; return g; }, F = (t, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }; this.G = G; this.F = F; this.on = true;
    // ana yol: dip temizliği, yumuşak birleştirme, tepe sınırı
    this.master = G(this.vol); const hp = F('highpass', 28), glue = c.createDynamicsCompressor(), lim = c.createDynamicsCompressor(); glue.threshold.value = -20; glue.ratio.value = 2.6; glue.knee.value = 12; glue.attack.value = 0.018; glue.release.value = 0.28; lim.threshold.value = -4; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.002; lim.release.value = 0.12;
    this.master.connect(hp); hp.connect(glue); glue.connect(lim); lim.connect(c.destination);
    this.send = G(1); this.wet = G(0.9); this.wet.connect(this.master); this.room(0);
    // bugün ve geçmiş ayrı yollardır: nefes tutunca bugün suyun üstünde kalır, geçmiş açılır
    this.now = this.bus(16000, 1, 0.1); this.past = this.bus(400, 0, 0.25); this.fx = this.bus(16000, 1, 0.3); this.air = this.bus(16000, 1, 0.1); this.mus = this.bus(16000, 1, 0);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); { const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.load(); if (this.want !== undefined) this.world(this.want, 0.5);
  }
  bus(f0, g0, s0) { const f = this.F('lowpass', f0), g = this.G(g0), s = this.G(s0); f.connect(g); g.connect(this.master); g.connect(s); s.connect(this.send); return { in: f, f: f.frequency, g: g.gain, s: s.gain }; }
  room(k) { // mekân değişince eski yankı sönerken yenisi açılır
    if (this.rk === k) return; this.rk = k; const c = this.c, [sec, damp] = ROOM[k], n = (c.sampleRate * sec) | 0, b = c.createBuffer(2, n, c.sampleRate); for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); let l = 0, m = 0; for (let i = 0; i < n; i++) { const u = i / n, a = Math.min(0.9, (damp / 9000) * (1 - u * 0.75) + 0.02); l += a * (Math.random() * 2 - 1 - l); m += 0.004 * (l - m); d[i] = (l - m) * Math.exp(-6.2 * u) * Math.min(1, i / 300) / Math.sqrt(a); } for (let q = 0; q < 7; q++) { const i = (c.sampleRate * (0.011 + q * 0.009 * (1 + Math.random()))) | 0; d[i] += (0.5 - q * 0.06) * (q % 2 ? -1 : 1); } }
    const v = c.createConvolver(), g = this.G(0), t = c.currentTime; v.buffer = b; this.send.connect(v); v.connect(g); g.connect(this.wet); g.gain.setTargetAtTime(1, t, 0.8); const o = this.vb; this.vb = { v, g }; if (o) { o.g.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => { try { this.send.disconnect(o.v); } catch { /* kapandı */ } o.v.disconnect(); o.g.disconnect(); }, 5000); }
  }
  get(name) { let q = this.buf.get(name); if (!q) { q = fetch(`snd/${name}.mp3?v=26`).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => this.c.decodeAudioData(b, ok, no))); q.catch(() => this.buf.delete(name)); this.buf.set(name, q); } return q; }
  // Konuşmalar önce iner: ilk cümle sessiz kalmasın. ms kadar bekler, sonra yine de sürer
  bekle(ms) { return this.sozB || !this.on ? Promise.resolve() : Promise.race([this.sozP, new Promise((r) => setTimeout(r, ms))]); }
  async load() { this.sozP = this.get('soz').then((b) => { this.sozB = b; }).catch(() => {}); try { this.foley = await this.get('foley'); this.bW = this.bed('ruzgar', this.now, 3000); this.bS = this.bed('su', this.air, 3000); this.bC = this.bed('cagil', this.air, 1400); const g = await this.get('gecmis'); this.spin(g, GEC, this.past, 0.9, 0.1); this.neyB = await this.get('ney'); this.ekB = await this.get('ek'); this.canB = await this.get('can'); } catch { /* ses inmezse oyun sessiz sürer */ } }
  setVol(v) { this.vol = v; if (this.on) this.master.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  bed(name, bus, f) { const [st, du] = LOOP[name], s = this.c.createBufferSource(), b = this.F('lowpass', f), g = this.G(0); s.buffer = this.foley; s.loop = true; s.loopStart = st; s.loopEnd = st + du; s.connect(b); b.connect(g); g.connect(bus.in); s.start(0, st + Math.random() * du); return { g: g.gain, f: b.frequency }; }
  spin(buffer, len, bus, gain, fade) { const c = this.c, s = c.createBufferSource(), g = this.G(0); s.buffer = buffer; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + len; s.connect(g); g.connect(bus.in || bus); s.start(0, PAD + (fade > 1 ? 0 : Math.random() * len)); g.gain.setTargetAtTime(gain, c.currentTime, fade); return { s, g: g.gain, stop: (t) => { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, t / 3); s.stop(c.currentTime + t * 1.6); } }; }
  // Bölümün havasına geçiş
  async world(k, fade = 2) {
    this.want = k; if (!this.on || this.cur?.k === k || this.busyW === k) return; this.busyW = k;
    try { const [b, t, a] = await Promise.all([this.get('b' + k), this.get('g' + k), this.get('a' + k)]); if (this.want !== k) return; const o = this.cur; this.cur = { k, b: this.spin(b, BED, this.now, 0.3, fade), a: this.spin(a, AIR[k], this.now, 1, fade), t: this.spin(t, GER, this.mus, 0, 0.1) }; o?.b.stop(6); o?.a.stop(6); o?.t.stop(3); this.room(k); for (const n of this.buf.keys()) if (/^[abg]\d/.test(n) && Math.abs(+n.slice(1) - k) > 1) this.buf.delete(n); if (k < 9) { this.get('b' + (k + 1)).catch(() => {}); this.get('g' + (k + 1)).catch(() => {}); this.get('a' + (k + 1)).catch(() => {}); } } catch { /* bir sonraki karede yeniden denenir */ } finally { if (this.busyW === k) this.busyW = undefined; }
  }

  // ── tek vuruşluk sesler. Aynı örnek art arda gelmez, perde ve kazanç hafifçe oynar
  smp(name, gain = 0.3, o = {}) {
    if (!this.on || !this.foley) return false; const c = this.c, L = ONE[name], i = L.length > 1 ? (this.last[name] = ((this.last[name] ?? -1) + 1 + (Math.random() * (L.length - 1) | 0)) % L.length) : 0, [st, du] = L[o.i ?? i], t = c.currentTime + (o.at || 0), s = c.createBufferSource(), g = this.G(gain), r = (o.rate || 1) * (o.tune ? 1 : rand(0.96, 1.04)); s.buffer = this.foley; s.playbackRate.value = r;
    const len = Math.min(o.len || 9, du) / r; if (o.a) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + o.a); } if (o.len) { g.gain.setValueAtTime(gain, t + Math.max(o.a || 0, len * 0.6)); g.gain.linearRampToValueAtTime(0.0001, t + len); }
    let n = s; for (const [ty, f] of [['lowpass', o.lp], ['highpass', o.hp]]) if (f) { const b = this.F(ty, f); n.connect(b); n = b; } n.connect(g); let e = g; if (c.createStereoPanner && o.pan) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); e = p; } e.connect((o.bus || this.fx).in); s.start(t, st, du); return true;
  }
  hit(type, f, q, peak, a, d, o = {}) { if (!this.on) return; const c = this.c, s = c.createBufferSource(), b = this.F(type, f, q), g = this.G(0), t = c.currentTime + (o.at || 0); s.buffer = this.noise; if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + a + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * 0.6, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); s.connect(b); b.connect(g); g.connect((o.bus || this.fx).in); s.start(t, Math.random(), a + d + 0.05); }
  tone(f, peak, a, d, o = {}) { if (!this.on) return; const c = this.c, s = c.createOscillator(), g = this.G(0), t = c.currentTime + (o.at || 0); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + a + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); s.connect(g); let e = g; if (o.pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = clamp(o.pan, -1, 1); g.connect(e); } e.connect((o.bus || this.fx).in); s.start(t); s.stop(t + a + d + 0.05); }
  // bölümün perdesine oturan yumuşak kâse vuruşu
  bowl(semi, v, o = {}) { this.smp('kase', v, { ...o, tune: true, rate: 2 ** ((semi + KEY[this.ch] - (KEY[this.ch] > 4 ? 12 : 0)) / 12) }); }
  // Ayrı kaydedilmiş büyük sesler: canavar, sel, yaşlı soluk
  ek(name, gain, o = {}) { const L = EK[name]; if (!this.on || !this.ekB || !L) return 0; const c = this.c, [st, du] = L[(o.i || 0) % L.length], t = c.currentTime + (o.at || 0), b = c.createBufferSource(), f = this.F('lowpass', o.lp || 14000), g = this.G(gain), w = this.G(o.send ?? 0.2); b.buffer = this.ekB; b.playbackRate.value = o.rate || 1; b.connect(f); f.connect(g); g.connect(this.master); g.connect(w); w.connect(this.send); b.start(t, st, du); return du / (o.rate || 1); }
  // Canlıların sesi: sinek, karınca, deve, ağaç, aslan. Kayıt inmediyse false döner, çağıran eski sesi çalar
  can(name, gain, o = {}) { const L = CAN[name]; if (!this.on || !this.canB || !L) return false; const c = this.c, [st, du] = L[o.i ?? (Math.random() * L.length | 0)], t = c.currentTime + (o.at || 0), b = c.createBufferSource(), f = this.F('lowpass', o.lp || 15000), g = this.G(gain); b.buffer = this.canB; b.playbackRate.value = o.rate || 1; b.connect(f); f.connect(g); let e = g; if (o.pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = clamp(o.pan, -1, 1); g.connect(e); } e.connect((o.bus || this.fx).in); b.start(t, st, du); return true; }
  varMi(n) { return !!CAN[n]; }
  // Süren sesler yakınlığa göre açılıp kısılır
  dongu(name, gain, pan = 0, rate = 1) {
    const L = CAN[name]; if (!this.canB || !L) return; const c = this.c, D = (this.dg ||= {}), t = c.currentTime; let q = D[name]; if (!q) { if (gain < 0.004) return; const [st, du] = L[0], b = c.createBufferSource(), g = this.G(0), pn = c.createStereoPanner ? c.createStereoPanner() : null; b.buffer = this.canB; b.loop = true; b.loopStart = st; b.loopEnd = st + du; b.connect(g); if (pn) { g.connect(pn); pn.connect(this.fx.in); } else g.connect(this.fx.in); b.start(t, st); q = D[name] = { b, g, pn }; }
    q.g.gain.setTargetAtTime(gain, t, 0.12); q.pn?.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.08); q.b.playbackRate.setTargetAtTime(rate, t, 0.05); if (gain < 0.004) { if ((q.sus = (q.sus || 0) + 1) > 240) { q.b.stop(); delete D[name]; } } else q.sus = 0;
  }
  canlilar(s) {
    const p = s.p, L = s.L, bak = s.past ? 0.25 : 1, yak = (x, r) => Math.max(0, 1 - Math.abs(x - p.x) / r) ** 1.6, yan = (x) => (x - p.x) / 320, f = s.sinek, d = s.deve;
    if (f) { const u = f.st === 'uzak' || (f.st === 'gider' && f.t > 4) ? 0 : yak(f.x, 420); this.dongu('sinek', 0.34 * u * bak, yan(f.x), f.st === 'ag' ? 1.22 : 0.96 + Math.min(0.2, Math.hypot(f.vx, f.vy) / 1600)); this.dongu('cark', f.muhur.st === 0 ? 0.5 * yak(L.sinek.hx, 900) * bak : 0, yan(L.sinek.hx)); }
    if (s.karinca) { const K = L.karinca, x = clamp(p.x, K.x0, K.x1); this.dongu('karinca', 0.3 * s.karinca.gor * yak(x, 260) * bak); }
    if (d) this.dongu('firtina', 0.85 * (d.fir || 0) * (s.past ? 0.35 : 1));
    // düzenekler: kapı, asansör, terazi, bant ve sürüklenen sandık, hareket ettikleri sürece duyulur
    { let hz = 0, gx = p.x; for (const g of s.gates) { const v = Math.abs(g.k - (g.sk ?? g.k)); if (Math.abs(g.x - p.x) < 640) { if (v > 1e-5 && v < 0.2) { const y = Math.max(0.15, 1 - Math.abs(g.x - p.x) / 700); if (y > hz) { hz = y; gx = g.x; } } if (g.k === 1 && g.sk < 1) this.can('kilit', 0.75 * Math.max(0.2, 1 - Math.abs(g.x - p.x) / 700), { pan: yan(g.x) }); } g.sk = g.k; }
      this.kh = hz > 0 ? 0.16 : Math.max(0, (this.kh || 0) - 1 / 60); this.dongu('kaldir', this.kh > 0 ? 0.62 * Math.max(hz, 0.3) : 0, yan(gx));
      let as = 0, ax = p.x; for (const q of [...s.lifts, ...(s.kur ? [s.kur] : []), ...s.ropes.filter((r) => r.rail)]) if (q.mv) { const y = yak(q.x, 760); if (y > as) { as = y; ax = q.x; } } this.dongu('asansor', 0.6 * as, yan(ax));
      for (const q of s.scales) { const m = Math.abs(q.d - (q.sd ?? q.d)) > 1e-4; if (m && !q.sm && !(q.st > s.time) && Math.abs(q.A.x - p.x) < 600) { q.st = s.time + 1.6; this.can('terazi', 0.7, { pan: yan(q.A.x) }); } q.sm = m; q.sd = q.d; }
      let bt = 0, bx = p.x; for (const q of L.belts) if (s.active(q)) { const x = clamp(p.x, q.x, q.x + q.w), y = yak(x, 520); if (y > bt) { bt = y; bx = x; } } this.dongu('bant', 0.4 * bt, yan(bx));
      this.dongu('surt', (p.pull || p.push) && Math.abs(p.vx) > 6 ? 0.55 : 0, 0, 0.85 + Math.min(0.3, Math.abs(p.vx) / 260)); }
    { const g = s.gul, z = p.pull === g ? g.zor : 0; this.dongu('gerilme', z > 0.12 ? 0.25 + 0.7 * z : 0, 0, 0.8 + 0.3 * z); }
    if (CAN.alkis) this.dongu('alkis', s.sh?.st === 'alkis' ? 0.9 * Math.min(1, s.sh.t / 1.6) : 0);
    { const G = L.gulle, g = s.gul; if (Math.abs(p.x - G.x) < 560) { const q = Math.abs(g.a) < 0.14 && Math.abs(g.w) > 0.3; if (q && !this.gq) { const k = Math.min(1, Math.abs(g.w) / 1.4), pan = (G.x - p.x) / 320; this.can('gecis', 0.7 * k, { pan }) || this.hit('lowpass', 260, 1, 0.5 * k, 0.14, 0.3, { to: 120, pan }); } this.gq = q; } }
    if (s.kum > 0.35) { if (!this.kms) { this.kms = 1; this.can('kum', 0.8); } } else if (!s.kum) this.kms = 0;
    for (const q of L.uzakAslan) if (!q.ses && !s.past && Math.abs(q.x - p.x) < 260) { q.ses = 1; this.can('aslan', 0.42, { pan: -0.5, lp: 2600 }); }
    if (p.swim && p.x > L.marks.swim1 && (this.bal = (this.bal ?? 3) - 1 / 60) < 0) { this.bal = 13; this.can('balik', 0.55, { rate: 0.85, lp: 1400, bus: this.air }); }
  }
  // Müzik sürekli çalmaz: bölüme girince bir kez gelir, sonra uzun bir sessizlik bırakır
  async score(s, ch, t) {
    const n = PARCA[ch], u = this.mu; if (u && u.n !== n && t < u.end && u.n !== 4 && !(u.n === 0 && s.pro)) { u.g.cancelScheduledValues(t); u.g.setTargetAtTime(0, t, 1.6); u.s.stop(t + 8); this.mu = null; this.mT = t + 9; }
    if (this.mu) { const q = s.past ? 0.25 : 1 - 0.75 * this.ten; this.mu.v.setTargetAtTime(q, t, 0.8); this.cur?.b.g.setTargetAtTime(t < this.mu.end ? 0 : 0.3, t, 2); if (t > this.mu.end) { this.mu = null; this.mT = t + rand(45, 80); } return; }
    if (s.pro || s.belly || this.mB || t < (this.mT ??= t + 7)) return; this.mB = true;
    try { const b = await this.get('m' + n); for (const k of this.buf.keys()) if (/^m\d/.test(k) && k !== 'm' + n) this.buf.delete(k); this.play1(b, n, 0.62, 3); } catch { this.mT = t + 30; } finally { this.mB = false; }
  }
  play1(b, n, gain, fade) { const c = this.c, x = c.createBufferSource(), g = this.G(0), v = this.G(1), t = c.currentTime, d = MUZ[n]; x.buffer = b; x.connect(g); g.connect(v); v.connect(this.master); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + fade); g.gain.setValueAtTime(gain, t + d - 6); g.gain.linearRampToValueAtTime(0, t + d); x.start(t); x.stop(t + d + 0.1); this.mu = { n, s: x, g: g.gain, v: v.gain, end: t + d }; return d; }
  // Çocukluk ezgisi: ilk ve son saklambaç
  async child(gain = 0.5) { if (!this.on) return; try { this.play1(await this.get('m0'), 0, gain, 2); } catch { /* sessiz sürer */ } }
  // yüksek bir vuruşta hava bir an çekilir
  duck(k = 0.4, t = 0.5) { if (!this.on) return; const g = this.now.g, n = this.c.currentTime; this.dk = n + t; this.dv = k; g.cancelScheduledValues(n); g.setTargetAtTime(k, n, 0.03); }

  step(look, wet) { // aynı zeminde yürüdükçe adımlar geri çekilir; zemin değişince ya da durunca geri gelir
    const G = SURF[look] || (this.dry ? 'cakil' : 'cim'); if (G !== this.ground) { this.ground = G; this.gT = -0.8; } const k = Math.max(0.26, 1 - Math.max(0, this.gT) * 0.085) * (this.heavy ? 1.45 : 1) * rand(0.82, 1.08);
    if (wet > 4) { this.smp('sicra', 0.18 * k, { rate: rand(0.8, 1.1), len: 0.4, lp: 3800 }); return; }
    this.foot = !this.foot; const pan = this.foot ? 0.05 : -0.05; this.smp(G, { cim: 0.27, cakil: 0.21, tahta: 0.2, tas: 0.2, demir: 0.06, cam: 0.05 }[G] * k, { rate: this.heavy ? 0.84 : 1, pan, lp: 6200, len: 0.3 }); if (G === 'cim') this.smp('cakil', 0.05 * k, { pan, len: 0.2 }); if (Math.random() < 0.3) this.smp('kumas', 0.03 * k, { lp: 4600 });
  }
  jump() { this.step(this.lastLook, 0); this.smp('kumas', 0.09); this.smp('caba', 0.1, { lp: 6000 }); }
  landing(v, look) { this.gT = 0; this.step(look, 0); if (v > 150) { this.smp('yumusak', Math.min(0.42, v / 1000), { lp: 1600 }); this.smp('kumas', 0.09); } if (v > 330) this.breath(false, Math.min(1, v / 600)); }
  // ── nefes: hepsi aynı ses yolundan
  quietFor(t) { this.busyB = this.c.currentTime + t; }
  breath(inn, e) { if (!this.on || e < 0.12 || this.c.currentTime < this.busyB) return; const s = e > 0.55; this.smp(inn ? (s ? 'solal' : 'alis') : s ? 'solver' : 'veris', (inn ? 0.05 : 0.06) + (inn ? 0.17 : 0.22) * e, { a: s ? 0 : 0.03 }); }
  hold() { if (!this.on) return; this.smp('derin', 0.4); this.smp('dalis', 0.42, { at: 0.42, tune: true }); this.quietFor(0.8); }
  release(left) { if (!this.on) return; this.smp('cikis', 0.26, { tune: true }); if (left > 0.02) this.smp('birak', 0.2 + (1 - left) * 0.26, { at: 0.02 }); this.quietFor(1.1); }
  gasp() { if (!this.on) return; this.smp('tukenis', 0.52); this.quietFor(1.15); }
  strainBreath(k) { this.smp('zor', 0.1 + 0.2 * k); }
  beat(k) { this.smp('kalp', 0.55 * k, { rate: 0.96 + k * 0.3, lp: 240 }); }

  rope(kind, v) { const f = { ladder: ['tahta', 0.22], root: ['kayis', 0.26], rope: ['kayis', 0.3], wood: ['tahta', 0.17], off: ['kumas', 0.18] }[kind] || ['kayis', 0.22]; this.smp(f[0], f[1] * v, { lp: 5000 }); if (kind === 'rope') this.smp('gicirti', 0.1 * v, { rate: 0.8, at: 0.12 }); }
  reach(kind) { this.rope(kind, rand(0.4, 0.65)); if (Math.random() < 0.3) this.smp('caba', 0.06); }
  mantle() { this.rope('off', 1); this.smp('cakil', 0.12); this.smp('caba', 0.22, { at: 0.18 }); this.smp('kumas', 0.12, { at: 0.42 }); }
  strain(v) { this.smp('gicirti', 0.04 + 0.13 * v, { rate: rand(0.55, 0.8), lp: 2600 }); }
  put(v = 1) { if (this.can('tasko', 0.35 + 0.55 * v)) { this.smp('derinvur', 0.16 * v); return; } this.smp('maden', 0.3 * v, { rate: 0.8, lp: 2600 }); this.smp('derinvur', 0.16 * v); }
  lever() { if (this.can('kol', 0.85)) return; this.smp('gicirti', 0.3, { rate: 0.8 }); this.smp('demir', 0.2, { at: 0.24, lp: 3000 }); this.smp('derinvur', 0.2, { at: 0.24 }); }
  winch() { if (this.canB && CAN.asansor) { this.can('kilit', 0.25, { rate: 0.85 }); return; } this.smp('zincir', 0.18); this.strain(0.6); }
  drag() { if (this.canB && CAN.surt) return; this.smp('cakil', 0.1, { rate: rand(0.5, 0.65), lp: 1500 }); if (Math.random() < 0.3) this.smp('gicirti', 0.06, { rate: 0.6, lp: 1800 }); }
  goatBell(dist, pan, past) { const v = Math.max(0.004, 0.06 * Math.exp(-dist / 620)) * (past ? 1.4 : 0.7), n = 2 + (Math.random() * 3 | 0); let at = 0; for (let i = 0; i < n; i++) { const f = rand(1180, 1230); [1, 2.71, 4.3].forEach((h, j) => this.tone(f * h, v / (1 + j * 1.6), 0.002, 0.5 / (1 + j), { pan, at })); at += rand(0.15, 0.29); } }
  bigBell() { this.duck(0.3, 2.4); this.smp('can', 0.62, { rate: 0.5, tune: true }); this.smp('can', 0.24, { rate: 0.752, tune: true, at: 0.02 }); this.smp('derinvur', 0.3); }
  roar(k) { if (!this.ek('canavar', 0.8 * k, { rate: 0.9 + 0.1 * Math.random() })) this.smp('gicirti', 0.6 * k, { rate: 0.2, lp: 900 }); this.smp('derinvur', 0.4 * k, { rate: 0.7 }); }
  strike(k) { // yakalanış: diş, su, sarsma
    if (this.canB && CAN.dusme) { if (k === 'bite2') { if (this.cz === 'spike') this.can('kazik', 1); return; } if (k === 'maul') { this.can('pence', 1); this.smp('yumusak', 0.4); return; } if (k === 'bite') { this.can(this.cz === 'fish' ? 'cene' : 'pence', this.cz === 'fish' ? 1 : 0.55, { rate: this.cz === 'fish' ? 1 : 1.12 }); return; } if (k === 'grab') { this.can('pence', 0.8, { rate: 0.85 }); return; } }
    if (k === 'bite2') { this.smp('demir', 0.6, { rate: 0.9 }); this.smp('zincir', 0.4); this.smp('derinvur', 0.4); } else if (k === 'bite') { this.smp('kalas', 0.4, { rate: 0.7, lp: 2600 }); this.smp('derinvur', 0.5); this.smp('dal', 0.4, { len: 1.2 }); } else if (k === 'dive') { this.smp('dal', 0.46, { rate: 0.8 }); for (let i = 0; i < 4; i++) this.smp('kabar', 0.2, { at: 0.3 + i * 0.2, rate: 0.6, lp: 1200 }); } else if (k === 'maul') { this.roar(0.9); this.smp('kumas', 0.5, { rate: 0.8 }); this.smp('yumusak', 0.5); } else if (k === 'shake') { this.smp('kumas', 0.4, { rate: 0.9 }); this.smp('cakil', 0.3, { rate: 0.7 }); this.roar(0.35); } else { this.smp('kumas', 0.4, { rate: 0.6 }); this.roar(0.5); }
  }
  splash(v = 1) { this.smp(v > 0.9 ? 'dal' : 'sicra', 0.42 * Math.min(1.3, v), { len: 1.6 }); this.smp('kabar', 0.15 * v, { at: 0.18 }); this.smp('derinvur', 0.16 * v); }
  thud(v = 1) { this.smp('sandik', 0.42 * v, { rate: 0.82 }); this.smp('yumusak', 0.4 * v, { rate: 0.7, lp: 900 }); this.smp('derinvur', 0.4 * v); if (v > 0.6) this.duck(0.5, 0.35); }
  death(cause) { // ölünce dünya susar
    if (!this.on) return; this.duck(0.05, 1.7); this.ten = 0; this.cur?.t.g.setTargetAtTime(0, this.c.currentTime, 0.12);
    this.cz = cause; if (this.canB && CAN.dusme) { // her ölümün kendi kaydı; soluğu kesilen hep aynı kız
      const c = (n, g, o) => this.can(n, g, o), sol = (g, at, o = {}) => this.can('soluk', g, { at, ...o });
      if (cause === 'drown') c('bogul', 1); else if (cause === 'fish') sol(0.45, 0); else if (cause === 'fall') { c('dusme', 1); sol(0.6, 0.07); this.smp('cakil', 0.25, { at: 0.12, rate: 0.7 }); }
      else if (cause === 'ball') { c('carpis', 1); sol(0.75, 0.05); c('dusme', 0.6, { at: 0.62, rate: 1.08 }); this.smp('zincir', 0.3, { at: 0.08, rate: 0.6 }); }
      else if (cause === 'crush' || cause === 'press') { sol(0.4, 0); c('blok', 0.9, { at: 0.03, rate: 0.75 }); c('dusme', 0.9, { at: 0.03, rate: 0.72 }); this.smp('dal', 0.3, { at: 0.06, len: 0.6 }); }
      else if (cause === 'spike') sol(0.8, 0.04); else if (cause === 'trap') { c('kapan', 1); sol(0.85, 0.05); c('dusme', 0.4, { at: 0.5 }); } else if (cause === 'beast' || cause === 'maw') { sol(0.8, 0); if (cause === 'maw') c('pence', 0.9, { rate: 0.7, at: 0.1 }); }
      else if (cause === 'buried') { c('kum', 0.9); sol(0.6, 0.1); } else { sol(0.55, 0, { rate: 0.94 }); this.smp('kumas', 0.3, { at: 0.5, rate: 0.7 }); this.smp('yumusak', 0.5, { at: 0.75, rate: 0.7 }); }
      this.smp('derinvur', 0.3, { rate: 0.6, at: 0.1 }); this.quietFor(1.8); return;
    }
    if (cause === 'drown') { this.splash(0.8); for (let i = 0; i < 5; i++) this.smp('kabar', 0.2, { at: 0.2 + i * 0.22, rate: rand(0.6, 0.9), lp: 1400 }); } else if (cause === 'fish') { this.thud(1.1); this.splash(1.2); this.smp('gicirti', 0.4, { rate: 0.22, lp: 700 }); } else { this.thud(0.95); this.smp('kumas', 0.24); this.smp('solver', 0.3); }
    this.smp('derinvur', 0.4, { rate: 0.6, at: 0.1 }); this.quietFor(1.8);
  }
  light(i) { this.bowl([19, 12, 7][i], 0.22); this.bowl([24, 19, 12][i], 0.1, { at: 0.5 }); }
  set(i) { this.bowl([7, 0, -5][i], 0.26); this.smp('derinvur', 0.3, { rate: 0.7, at: 0.1 }); }
  creak() { this.smp('gicirti', 0.44, { rate: 0.8 }); this.smp('gicirti', 0.3, { rate: 0.66, at: 0.2 }); }
  snap() { this.smp('kalas', 0.38, { rate: 1.3 }); this.smp('kayis', 0.26); }
  pick() { if (this.can('tasal', 0.6)) { this.smp('caba', 0.24); this.smp('kumas', 0.1); return; } this.smp('maden', 0.17, { rate: 0.9, lp: 2600 }); this.smp('kumas', 0.14); this.smp('caba', 0.24); this.bowl(12, 0.05); }
  plate(on) { if (this.can(on ? 'bas' : 'kalk', on ? 0.85 : 0.6)) { if (on) { this.smp('derinvur', 0.22, { at: 0.1 }); this.bowl(0, 0.06, { at: 0.25 }); } return; } this.smp('tas', 0.36, { rate: on ? 0.62 : 0.8, lp: 2400 }); this.smp('maden', 0.12, { rate: 0.7, lp: 900 }); this.bowl(on ? 0 : -5, on ? 0.08 : 0.05); }
  gate(open) { if (this.canB && CAN.kaldir) { if (open) { this.can('kilit', 0.3, { rate: 1.25 }); this.bowl(7, 0.07, { at: 0.2 }); this.ten *= 0.3; } else { this.can('carp', 0.9); this.duck(0.6, 0.4); } return; } this.smp('zincir', 0.22, { rate: 0.8 }); this.smp('gicirti', 0.2, { rate: 0.6, at: 0.05 }); this.smp('demir', open ? 0.13 : 0.28, { at: open ? 0.45 : 0.8, rate: 0.7, lp: 2200 }); this.smp('derinvur', 0.22, { at: open ? 0.45 : 0.8 }); if (open) { this.bowl(7, 0.09, { at: 0.2 }); this.ten *= 0.3; } }
  echo() { [0, 0.24, 0.5, 0.78].forEach((at, i) => this.bowl(12, 0.13 * 0.55 ** i, { at, pan: i % 2 ? 0.5 : -0.5, lp: 5000 - i * 1100 })); }
  regret() { this.bowl(3, 0.14); this.bowl(2, 0.12, { at: 0.16 }); }
  flutter(pan) { for (let i = 0; i < 9; i++) this.smp('kumas', 0.09 * (1 - i / 11), { rate: rand(1.6, 2.1), at: i * 0.055 + Math.random() * 0.012, pan, len: 0.12 }); }
  // ── sözler. Fısıltı iki kulak arasında dolaşır, dede uzaktan, iç ses yakından gelir. Uzunluğu döndürür
  speak(text, o = {}) {
    const q = SOZ[text]; if (!q) return 0; const [st, du, who] = q; if (!this.on || !this.sozB || (this.mute && who !== 'fis')) return 0; const c = this.c, t = c.currentTime + (o.at || 0), far = o.far || 0;
    const one = (gain, at, pan0, pan1, lp, send, rate = 1) => { const b = c.createBufferSource(), g = this.G(gain), f2 = this.F('lowpass', lp), w = this.G(send); b.buffer = this.sozB; b.playbackRate.value = rate; b.connect(f2); f2.connect(g); let e = g; if (c.createStereoPanner) { e = c.createStereoPanner(); e.pan.setValueAtTime(clamp(pan0, -1, 1), t + at); e.pan.linearRampToValueAtTime(clamp(pan1, -1, 1), t + at + du); g.connect(e); } e.connect(this.master); e.connect(w); w.connect(this.send); b.start(t + at, st, du); };
    if (who === 'fis') { const d = (this.side = -(this.side || 1)); one(0.95, 0, d * 0.95, -d * 0.5, 9000, 0.3); one(0.4, 0.13, -d * 0.9, d * 0.8, 6000, 0.6, 0.97); one(0.22, 0.31, d * 0.4, -d, 3600, 0.8, 1.04); }
    else if (who === 'ded') one((o.gain ?? 0.8) * (1 - far * 0.45), 0, o.pan || 0, o.pan2 ?? (o.pan || 0), 6500 - far * 5000, 0.12 + far * 0.75);
    else one(who === 'vic' ? 0.5 : who === 'yas' ? 0.72 : 0.6, 0, 0, 0, 7500, who === 'vic' ? 0.4 : 0.14);
    if (!o.at) this.talk = Math.max(this.talk || 0, t + du); return du;
  }
  // Uzaklaşan yankı: her dönüşte biraz daha kısık, biraz daha boğuk, biraz daha geniş bir yerden gelir
  yanki(text, i) {
    const q = SOZ[text]; if (!q || !this.on || !this.sozB || this.mute) return; const c = this.c, [st, du] = q, t = c.currentTime + 0.02, k = 0.62 ** i, yer = (gain, at, pan, lp, send) => { const b = c.createBufferSource(), g = this.G(gain), f = this.F('lowpass', lp), w = this.G(send); b.buffer = this.sozB; b.playbackRate.value = 1 - i * 0.008; b.connect(f); f.connect(g); let e = g; if (c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = pan; g.connect(e); } e.connect(this.master); e.connect(w); w.connect(this.send); b.start(t + at, st, du); };
    const d = i % 2 ? -1 : 1, lp = 7000 * 0.72 ** i + 500; yer(0.62 * k, 0, d * Math.min(0.7, i * 0.14), lp, 0.3 + i * 0.16); yer(0.3 * k, 0.34, -d * 0.6, lp * 0.7, 0.7); yer(0.16 * k, 0.72, d * 0.85, lp * 0.5, 1);
  }
  // Uzak minareden gelen çağrı: sözü yok, yalnız yönü var
  call(k = 0, v = 1) { if (!this.on || !this.neyB) return; const c = this.c, [st, du] = NEY[[1, 2, 4, 6, 8][k % 5]], b = c.createBufferSource(), f = this.F('lowpass', 1500), g = this.G(0.34 * v), w = this.G(1.1); b.buffer = this.neyB; b.playbackRate.value = 0.75; b.connect(f); f.connect(g); g.connect(this.master); g.connect(w); w.connect(this.send); b.start(c.currentTime, st, Math.min(du, 8)); this.bowl(0, 0.12); this.bowl(7, 0.07, { at: 0.8 }); }
  // Yaşlı bir soluk: oyunun başında ve sonunda aynı
  old(inn, v = 1) { this.oi = ((this.oi ?? -1) + (inn ? 1 : 0)) || 0; if (!this.ek(inn ? 'al' : 'ver', 0.75 * v, { i: this.oi, send: 0.1 })) this.smp(inn ? 'alis' : 'birak', 0.36 * v, { rate: 0.68, lp: 3400, i: 1, tune: true }); }
  flood() { this.duck(0.2, 5); if (this.mu) { this.mu.g.cancelScheduledValues(0); this.mu.g.setTargetAtTime(0, this.c.currentTime, 0.15); } this.ek('sel', 1); for (let i = 0; i < 9; i++) this.smp('derinvur', 0.14 + i * 0.04, { at: i * 0.55, rate: 0.5 }); }
  // Son ezgi: aynı ney, bu kez tamamı. Dem tutan ses ve uzaktan bendir
  son() { if (!this.on) return; const c = this.c, n = c.currentTime; this.mT = n + 200; this.get('son').then((b) => { const t = c.currentTime, s = c.createBufferSource(), g = this.G(0); if (this.mu) { this.mu.g.cancelScheduledValues(0); this.mu.g.setTargetAtTime(0, t, 1.2); } this.cur?.b.g.setTargetAtTime(0, t, 3); s.buffer = b; s.connect(g); g.connect(this.master); g.gain.linearRampToValueAtTime(0.95, t + 2); s.start(t); this.sonS = g; }).catch(() => {}); }
  sonKis(k) { this.sonS?.gain.setTargetAtTime(k, this.c.currentTime, 1.2); }
  sonBit() { if (this.sonS) { this.sonS.gain.cancelScheduledValues(0); this.sonS.gain.setTargetAtTime(0, this.c.currentTime, 0.8); this.sonS = null; } this.mT = 0; }
  sus() { if (this.mu) { this.mu.g.cancelScheduledValues(0); this.mu.g.setTargetAtTime(0, this.c.currentTime, 0.04); this.mu.end = 0; } this.duck(0.08, 2.5); }
  cry(k) { this.smp('solal', 0.12 * k, { rate: 1.5, lp: 4200 }); this.smp('veris', 0.1 * k, { rate: 1.55, at: 0.26, lp: 3600 }); }
  whisper() { for (let i = 0; i < 3; i++) this.smp('fis', 0.13, { at: i * 0.28, pan: rand(-1, 1), rate: 0.94 }); }
  lie(n) { for (let i = 0; i < Math.max(2, n / 3); i++) this.smp('fis', 0.24, { at: i * 0.3, pan: Math.sin(i * 1.9) * 0.9, rate: 0.96 }); }
  siren() { if (!this.on) return; for (const [f, v] of [[1, 0.03], [1.006, 0.02]]) { this.tone(120 * f, v, 2.8, 5, { type: 'sawtooth', to: 400 * f, pan: 0.6, bus: this.now }); } }
  // ezginin bu bölümde hatırlanan parçası, sonda bütünü
  song(full, k = this.ch) { if (!this.on) return 0; const n = this.c.currentTime; if (full) { this.mT = n + MUZ[4] + 5; this.get('ms').then((b) => { this.mu?.s.stop(n + 2); this.cur?.b.g.setTargetAtTime(0, n, 2); this.play1(b, 4, 0.85, 0.05); }).catch(() => {}); return MUZ[4]; } if (!this.neyB || n < (this.sT || 0) || (this.mu && n < this.mu.end)) return 0; const [st, du] = NEY[k], s = this.c.createBufferSource(), g = this.G(0.4); s.buffer = this.neyB; s.connect(g); g.connect(this.mus.in); g.connect(this.send); s.start(n, st, du); this.sT = n + du + 4; return du; }
  memory() { this.song(false); [0, 7, 12].forEach((q, i) => this.bowl(q + 12, 0.09, { at: i * 0.16 })); }

  // ── her karede: oyunun durumundan karışım çıkar
  update(s, dt, th, paused) {
    if (!this.on) return; const t = this.c.currentTime, p = s.p, past = s.past, set = (a, v, k = 0.12) => a.setTargetAtTime(v, t, k), low = 1 - s.breath / s.maxBreath, ch = Math.max(0, s.L.chapters.findIndex((q) => q.th === th)); this.ch = ch; this.world(ch, 2.2);
    const T = (v, k = 0.8) => { this.ten += (v - this.ten) * Math.min(1, dt / (v > this.ten ? k : 2.4)); if (this.cur) set(this.cur.t.g, this.ten ** 1.4 * 1.05, 0.15); };
    if (paused) { for (const n in this.dg || {}) this.dg[n].g.gain.setTargetAtTime(0, t, 0.1); if (t > (this.dk || 0)) set(this.now.g, 0.55, 0.4); set(this.now.f, 5200, 0.5); set(this.past.g, 0); if (this.bW) { set(this.bW.g, WIND[ch] * 0.5, 0.6); set(this.bC.g, 0); } T(0); return; }
    if (s.belly) { const k = Math.min(1, s.belly.still / 5); set(this.now.f, 260); set(this.now.g, 0.8 * (1 - k)); set(this.past.g, 0); if (this.bC) { set(this.bC.g, 0.24 * (1 - k)); set(this.bC.f, 420); } T(0.75 * (1 - k)); if ((this.nextBeat -= dt) < 0) { this.beat(0.95 - k * 0.5); this.nextBeat = 0.6 + k * 0.75; } if ((this.nextNote = (this.nextNote || 0) - dt) < 0) { this.inhale = !this.inhale; this.smp(this.inhale ? 'alis' : 'veris', 0.08 + 0.2 * k); this.nextNote = 1.9; } return; }
    this.score(s, ch, t); this.canlilar(s);
    set(this.now.f, past ? 240 : 16000 * (1 - 0.95 * Math.min(1, s.drow || 0)), past ? 0.07 : 0.25); if (t > (this.dk || 0)) set(this.now.g, past ? 0.5 : 1, 0.25);
    set(this.past.g, past ? 0.95 : 0, past ? 0.22 : 0.06); set(this.past.f, past ? 7000 - low * 6100 : 400, 0.2);
    this.dry = ch === 3 || ch === 5 || ch === 8 || ch === 9; this.heavy = !!s.load; this.lastLook = p.look; this.gT = Math.abs(p.vx) > 40 && p.ground ? this.gT + dt : Math.max(-0.5, this.gT - dt * 2);
    const inP = s.L.solids.some((o) => o.look === 'plant' && p.x > o.x - 30 && p.x < o.x + o.w + 30), inW = p.y > s.L.well.y + 60 && Math.abs(p.x - s.L.well.x) < 160; set(this.fx.s, inP ? 0.55 : inW ? 0.8 : ROOM[ch][2], 0.5);
    if (this.bW) {
      const gust = 0.62 + 0.38 * Math.sin(t * 0.23) * Math.sin(t * 0.37 + 1) + (p.vy > 260 ? 0.9 : 0); set(this.bW.g, WIND[ch] * gust * (inP || inW ? 0.35 : 1), 0.5); set(this.bW.f, 700 + 2600 * gust, 0.6);
      let d = 1e9; for (const w of s.L.waters) if (w.cur < w.floor - 2) d = Math.min(d, Math.max(0, w.x0 - p.x, p.x - w.x1)); set(this.bS.g, d < 420 ? 0.26 * (1 - d / 420) ** 2 : 0, 0.4); set(this.bC.g, p.swim ? 0.42 : 0, 0.3); set(this.bC.f, 1400, 0.3);
    }
    if (p.pull || p.push) { if (Math.abs(p.vx) > 6 && (this.dT = (this.dT || 0) - dt) < 0) { this.drag(); this.dT = 0.19; } } if (p.state === 'climb' && p.rope?.kind === 'rope' && Math.sign(p.rope.om) !== this.oS) { this.oS = Math.sign(p.rope.om); if (Math.abs(p.rope.th) > 0.16) this.strain(Math.abs(p.rope.th)); }
    if (past && (this.cT = (this.cT || 0) - dt) < 0) { this.cT = rand(0.9, 1.6); for (const q of s.L.cares) if (q.kind === 'cocuk' && Math.abs(q.x - p.x) < 420) this.cry((1 - Math.abs(q.x - p.x) / 420) * (s.cared.has(s.L.cares.indexOf(q)) ? 0.25 : 1)); }
    // gerilim: tehlike yaklaştıkça, daha görünmeden
    const near2 = s.vex > 0.05 ? s.vex : s.nefs ? Math.max(0, 1 - Math.abs(s.nefs.x - p.x) / 420) * (s.nefs.seen ? 0.55 : 1) : s.shade ? Math.max(0, 1 - Math.hypot(s.shade.x - p.x, s.shade.y - p.y) / 330) : 0, ahead = (x, r) => clamp(1 - Math.abs(x - p.x) / r, 0, 1); let z = Math.max(s.threat, near2 * 0.9, s.fish.on ? 0.45 + clamp(1 - (p.x - s.fish.x) / 420, 0, 1) * 0.6 : 0, s.hunter && s.hunter.st === 'av' ? 0.95 : s.hunter && s.hunter.st === 'uyku' ? ahead(s.hunter.x, 620) * 0.5 : s.well.on && !s.well.st ? 0.8 : s.well.st === 1 ? 0.6 : 0, (past ? 0.25 : 0) + (past ? low * 0.6 : 0));
    for (const b of s.L.balls) z = Math.max(z, ahead(b.x, 520) * 0.55); for (const h of s.L.hammers) z = Math.max(z, ahead(h.x, 420) * 0.5); for (const g of s.L.spikes) if (p.x > g.x0 - 160 && p.x < g.x1 + 40) z = Math.max(z, 0.28); for (const d of s.dooms) z = Math.max(z, d.on ? 0.9 : ahead((d.x0 + d.x1) / 2, 500) * 0.4); if (s.lamp === 1) z = Math.max(z, 0.4); T(clamp(z, 0, 1));
    if (near2 > 0.1 && (this.nextW = (this.nextW || 0) - dt) < 0) { this.smp('fis', 0.2 * near2, { pan: s.nefs || s.shade ? Math.sign((s.nefs || s.shade).x - p.x) * 0.7 : rand(-1, 1), rate: s.nefs ? 0.68 / Math.sqrt(s.nefs.big) : s.shade ? 0.8 : 0.96 }); this.nextW = rand(0.35, 0.9); }
    if (past || low > 0.35) { if ((this.nextBeat -= dt) < 0) { this.beat(past ? 0.28 + low * 0.75 : 0.35 * low); this.nextBeat = past ? 1 - low * 0.55 : 0.8; } }
    if ((this.nextBell -= dt) < 0) { const b = s.L.bells.find((q) => q.x > p.x - 40); if (b) this.goatBell(Math.hypot(b.x - p.x, b.y - p.y), (b.x - p.x) / 500, past); this.nextBell = rand(4, 9); }
    if ((this.nB -= dt) < 0) { this.nB = rand(9, 22); if (!past) this.smp(ch < 2 ? 'kus' : ch === 5 ? 'zincir' : ch === 7 ? 'can' : 'gicirti', ch < 2 ? 0.02 : 0.035, { bus: this.now, pan: rand(-0.9, 0.9), rate: ch < 2 ? 0.9 : rand(0.5, 0.8), lp: ch < 2 ? 2400 : 1500 }); }
    // gülle ve şahmerdan vuruşları konumlarından duyulur
    for (const b of s.L.balls) if (Math.abs(b.x - p.x) < 640) { const v = Math.cos((s.time * 2 * Math.PI) / b.period + b.phase), k = (1 - Math.abs(b.x - p.x) / 640) * (past ? 1 : 0.4), pan = (b.x - p.x) / 400; if (Math.sign(v) !== b.sg) { b.sg = Math.sign(v); this.smp('gicirti', 0.3 * k, { rate: 0.42, pan, lp: 1700 }); } const q = Math.abs(s.ballPos(b).a) < 0.12; if (q && !b.wh) { this.hit('lowpass', 260, 1, 0.5 * k, 0.14, 0.3, { to: 120 }); this.smp('zincir', 0.14 * k, { rate: 0.6, pan }); } b.wh = q; }
    for (const h of s.L.hammers) if (Math.abs(h.x - p.x) < 560) { const q = s.hammerY(h).k > 0.98; if (q && !h.wh) { const k = (1 - Math.abs(h.x - p.x) / 560) * (past ? 1 : 0.35), pan = (h.x - p.x) / 420; this.can('tokmak', 0.8 * k, { pan, lp: past ? 15000 : 900 }) || this.smp('demir', 0.34 * k, { rate: 0.55, lp: 2600, pan }); this.smp('derinvur', 0.5 * k); } h.wh = q; }
  }
}
