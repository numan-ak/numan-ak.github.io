// Sunucu bağlantısı. Sunucu yoksa oyun sessizce çevrimdışı sürer.
const J = { 'Content-Type': 'application/json' };
async function call(path, opt = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(`api/${path}`, { ...opt, signal: c.signal }); if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) { const e = new Error('http'); e.status = r.status; throw e; } return await r.json(); } finally { clearTimeout(t); } }
export const net = {
  online: false, world: { traces: [], lights: 0, recent: [] }, onLive: null,
  async init() { try { this.world = await call('world'); this.online = true; this.live(); } catch { this.online = false; } return this.online; },
  live() { try { const es = new EventSource('api/events'); es.onmessage = (e) => { try { this.onLive?.(JSON.parse(e.data)); } catch { /* bozuk ileti */ } }; } catch { /* desteklenmiyor */ } },
  trace(x, y) { if (this.online) call('trace', { method: 'POST', headers: J, body: JSON.stringify({ x: Math.round(x), y: Math.round(y) }) }).catch(() => {}); },
  async light(word) { if (!this.online) return null; try { return await call('light', { method: 'POST', headers: J, body: JSON.stringify({ word }) }); } catch { return null; } },
  async save(state, code) { return call('save', { method: 'POST', headers: J, body: JSON.stringify({ ...state, code }) }); },
  async load(code) { return call('save/' + encodeURIComponent(code)); },
};
