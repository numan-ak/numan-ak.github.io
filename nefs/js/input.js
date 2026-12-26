import { VIEW, yer } from './ekran.js';
// Klavye, oyun kolu ve dokunmatik girişleri tek duruma indirger: { x, y, jump, leap, hold, act }
export class Input {
  constructor(root) {
    this.keys = new Set(); this.pulse = new Set(); // iki kare arasına sığan kısa basış da sayılır
    this.touch = { x: 0, y: 0, jump: false, hold: false, act: false }; this.toggle = false; this.tog = false; this.root = root; this.isTouch = false;
    addEventListener('keydown', (e) => { if (e.target.closest?.('input,select')) return; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && !e.target.closest?.('.panel')) e.preventDefault(); if (!e.repeat && HOLD.has(e.code)) this.tog = !this.tog; this.keys.add(e.code); if (!e.repeat) this.pulse.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => document.hidden && this.clear());
    this.near = null; this.buttons = false; this.bindTouch(); this.bindPad();
  }
  // Düğmesiz oyun: solda sürükle yürü ve tırman. Sağda yukarı kaydır zıpla, dokun al ya da zıpla, basılı tut nefesini tut.
  bindPad() {
    const pad = this.root.querySelector('#pad'), ring = this.root.querySelector('#ring'), dot = this.root.querySelector('#dot'), t = this.touch; let L = null; const R = new Map();
    const show = (n, x, y) => { n.style.left = `${x}px`; n.style.top = `${y}px`; n.classList.add('live'); }, hide = (n) => n.classList.remove('live');
    const syncR = () => { let h = false, j = false, a = false; for (const f of R.values()) { h ||= f.hold; j ||= f.jump; a ||= f.act; } t.hold = h; t.jump = j || this.tapJ > performance.now(); t.act = a; if (!h) hide(ring); if (!a && this.drag) { t.x = 0; this.drag = false; } };
    this.padTick = () => { const n = performance.now(); for (const f of R.values()) if (!f.hold && !f.act && !f.moved && !f.jumped && n - f.t0 > (f.near && f.near !== 'tut' ? 260 : 125)) { if (f.near === 'tut') f.act = true; else { f.hold = true; if (!f.tog) { f.tog = true; this.tog = !this.tog; } show(ring, f.x, f.y); navigator.vibrate?.(8); } } if (R.size || t.jump) syncR(); };
    this.padReset = () => { L = null; R.clear(); this.tapJ = 0; this.drag = false; t.x = t.y = 0; hide(dot); hide(ring); syncR(); };
    pad.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && !this.isTouch) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* sentetik dokunuş */ } const q = yer(e);
      if (q.x < VIEW.w * 0.46 && !L) { L = { id: e.pointerId, x: q.x, y: q.y, sx: q.x, sy: q.y, uc: q.x, yon: 0, t0: performance.now() }; t.x = t.y = 0; show(dot, q.x, q.y); } else R.set(e.pointerId, { x: q.x, y: q.y, x0: q.x, y0: q.y, t0: performance.now(), near: this.near });
    });
    pad.addEventListener('pointermove', (e) => { const q = yer(e);
      if (L && e.pointerId === L.id) {
        const m = 40; let dx = q.x - L.x, dy = q.y - L.y; if (Math.abs(dx) > m) { L.x = q.x - Math.sign(dx) * m; dx = Math.sign(dx) * m; } if (Math.abs(dy) > m) { L.y = q.y - Math.sign(dy) * m; dy = Math.sign(dy) * m; }
        // Parmak geri dönünce merkez de onunla gelir: durmak için biraz, dönmek için az daha geri çek
        if (L.yon) { L.uc = L.yon > 0 ? Math.max(L.uc, q.x) : Math.min(L.uc, q.x); const g = (L.uc - q.x) * L.yon; if (g > 24) { L.x = q.x + L.yon * 16; L.uc = q.x; L.yon = -L.yon; dx = q.x - L.x; } else if (g > 13 && dx * L.yon > 0) dx = 0; } if (Math.abs(dx) > 8 && Math.sign(dx) !== L.yon) { L.yon = Math.sign(dx); L.uc = q.x; }
        const v = Math.max(-1, Math.min(1, dx / 24)), u = Math.max(-1, Math.min(1, dy / 28)); t.x = Math.abs(v) < 0.3 ? 0 : v; t.y = Math.abs(u) < 0.45 || (Math.abs(dy) < Math.abs(dx) * 0.55 && !t.y) ? 0 : u; dot.style.transform = `translate(${dx * 0.5}px,${dy * 0.5}px)`; return;
      }
      const f = R.get(e.pointerId); if (!f) return; const dy = q.y - f.y0, dx = q.x - f.x0; f.x = q.x; f.y = q.y;
      if (f.act && f.near === 'tut') { this.drag = true; t.x = Math.abs(dx) < 10 ? 0 : Math.max(-1, Math.min(1, dx / 34)); return; } // tuttuğun şeyi aynı parmakla çek
      if (Math.hypot(dx, dy) > 13) f.moved = true; f.low = Math.max(f.low ?? f.y0, q.y); if (!f.jump && f.low - q.y > 20) { f.jump = f.jumped = true; f.top = q.y; this.pulse.add('jump'); } if (f.jump) { f.top = Math.min(f.top, q.y); if (q.y - f.top > 14) { f.jump = false; f.low = q.y; } } if (f.hold) { ring.style.left = `${f.x}px`; ring.style.top = `${f.y}px`; } syncR();
    });
    const end = (e) => {
      if (L && e.pointerId === L.id) { L = null; t.x = t.y = 0; dot.style.transform = ''; hide(dot); return; }
      const f = R.get(e.pointerId); if (!f) return; R.delete(e.pointerId); if (!f.hold && !f.jumped && !f.moved && !(f.act && performance.now() - f.t0 > 260)) { if (f.near && f.near !== 'tut') this.pulse.add('act'); else if (!f.act) { this.pulse.add('jump'); this.tapJ = performance.now() + 230; } } syncR();
    };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  }
  done() { this.pulse.clear(); }
  clear() { this.padReset?.(); this.keys.clear(); this.pulse.clear(); this.touch.x = this.touch.y = 0; this.touch.jump = this.touch.hold = this.touch.act = this.tog = false; this.root.querySelectorAll('.on').forEach((n) => n.classList.remove('on')); if (this.reset) this.reset(); }
  bindTouch() {
    const stick = this.root.querySelector('#stick'), knob = this.root.querySelector('#knob'); let id = null, ox = 0, oy = 0;
    this.reset = () => { id = null; knob.style.transform = ''; stick.classList.remove('live'); };
    stick.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !this.isTouch) return; id = e.pointerId; const q = yer(e); ox = q.x; oy = q.y; stick.setPointerCapture(id); const r = { left: stick.offsetLeft, top: stick.offsetTop }; const base = this.root.querySelector('#base'); base.style.left = `${ox - r.left}px`; base.style.top = `${q.y - r.top}px`; stick.classList.add('live'); this.touch.x = 0; });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const q = yer(e); const d = q.x - ox, m = 46; if (Math.abs(d) > m) ox = q.x - Math.sign(d) * m; const v = Math.max(-1, Math.min(1, d / 30)); this.touch.x = Math.abs(v) < 0.28 ? 0 : v; const dy = q.y - oy; if (Math.abs(dy) > m) oy = q.y - Math.sign(dy) * m; const u = Math.max(-1, Math.min(1, dy / 34)); this.touch.y = Math.abs(u) < 0.45 ? 0 : u; knob.style.transform = `translate(${Math.max(-m, Math.min(m, d))}px,${Math.max(-m, Math.min(m, dy)) * 0.7}px)`; });
    const end = (e) => { if (e.pointerId !== id) return; this.touch.x = this.touch.y = 0; this.reset(); }; stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    for (const k of ['jump', 'hold', 'act']) { const b = this.root.querySelector('#b-' + k); const set = (v) => (e) => { e.preventDefault(); if (v) { b.setPointerCapture(e.pointerId); if (k === 'hold') this.tog = !this.tog; } this.touch[k] = v; if (v) this.pulse.add(k); b.classList.toggle('on', v); }; b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointercancel', set(false)); }
    addEventListener('contextmenu', (e) => e.preventDefault());
  }
  read() {
    this.padTick();
    const k = this.keys, u = this.pulse, any = (...a) => a.some((q) => k.has(q) || u.has(q)); let x = (any('ArrowRight', 'KeyD') ? 1 : 0) - (any('ArrowLeft', 'KeyA') ? 1 : 0) || this.touch.x, y = (any('ArrowDown', 'KeyS') ? 1 : 0) - (any('ArrowUp', 'KeyW') ? 1 : 0) || this.touch.y, leap = any('Space', 'jump') || this.touch.jump, jump = leap || any('ArrowUp', 'KeyW'), act = any(...ACT, 'act') || this.touch.act, hold = [...HOLD].some((q) => k.has(q)) || this.touch.hold;
    for (const g of navigator.getGamepads?.() || []) { if (!g || g.mapping !== 'standard') continue; const b = (i) => g.buttons[i]?.pressed; const a = g.axes[0]; x = x || (Math.abs(a) > 0.3 ? a : 0) || (b(15) ? 1 : 0) - (b(14) ? 1 : 0); const a1 = g.axes[1]; y = y || (Math.abs(a1) > 0.45 ? a1 : 0) || (b(13) ? 1 : 0) - (b(12) ? 1 : 0); leap = leap || b(0); jump = jump || b(0); act = act || b(1) || b(3); const h = b(2) || b(5) || b(7); if (h && !this.gh) this.tog = !this.tog; this.gh = h; hold = hold || h; }
    return { x, y, jump, leap, act, hold: this.toggle ? this.tog : hold };
  }
}
const ACT = new Set(['KeyE', 'KeyF', 'Enter']);
const HOLD = new Set(['ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyX']);
