// Ekran: oyun hep yataydır. Telefon dik tutulursa sahnenin kendisi yan döner, telefon çevrilince yerine oturur.
// Oynamaya başlayınca tam ekrana geçer. Ana ekrana ekleme sorusu da burada.
export const VIEW = { w: innerWidth, h: innerHeight, yan: false };
const root = document.documentElement, coarse = matchMedia('(pointer: coarse)');
export const kurulu = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const icinde = window.top !== window; // başka bir sayfanın içinde çalışıyorsa ekrana ve kuruluma karışma
export function olc() {
  const W = innerWidth, H = innerHeight, yan = coarse.matches && H > W * 1.02; VIEW.yan = yan; VIEW.w = yan ? H : W; VIEW.h = yan ? W : H;
  root.classList.toggle('yan', yan); root.classList.toggle('kisa', VIEW.h <= 460); root.classList.toggle('dik', !yan && H > W); root.style.setProperty('--W', `${W}px`); root.style.setProperty('--H', `${H}px`);
}
// Dokunuşun sahnedeki yeri
export const yer = (e) => (VIEW.yan ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });
olc(); coarse.addEventListener?.('change', olc);

let iste = false, girdi = false;
export const tamEkran = {
  destek: !icinde && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), acik: () => !!(document.fullscreenElement || document.webkitFullscreenElement), onCikis: null,
  iste(v) { iste = v; if (v) this.dene(); },
  async dene() {
    if (!iste || kurulu || icinde || this.acik()) { if (this.acik() || kurulu) kilit(); return; }
    const f = root.requestFullscreen || root.webkitRequestFullscreen; if (!f) return; try { await f.call(root, { navigationUI: 'hide' }); kilit(); } catch { /* bir sonraki dokunuşta yeniden denenir */ }
  },
};
const kilit = () => { if (coarse.matches) try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch { /* desteklenmiyor */ } };
for (const t of ['pointerup', 'keydown']) addEventListener(t, (e) => { if (e.code !== 'Escape' && iste) tamEkran.dene(); }, true);
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { const a = tamEkran.acik(); if (girdi && !a) { iste = false; tamEkran.onCikis?.(); } girdi = a; });

// ── Ana ekrana ekleme
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), GUN = 864e5;
let olay = null; const HATIRLA = 'nefs-kur';
const sonra = () => { try { return +localStorage.getItem(HATIRLA) || 0; } catch { return 0; } }, yaz = (v) => { try { localStorage.setItem(HATIRLA, v); } catch { /* saklanamadı */ } };
export const kur = {
  onHazir: null, ios, mobil: coarse.matches,
  var: () => !kurulu && !icinde && !!(olay || ios), sorulur() { return this.var() && Date.now() > sonra(); },
  ertele() { yaz(Date.now() + 3 * GUN); },
  async ekle() { if (!olay) return false; const o = olay; olay = null; o.prompt(); const { outcome } = await o.userChoice; if (outcome === 'accepted') yaz(Date.now() + 3650 * GUN); else this.ertele(); return outcome === 'accepted'; },
};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); olay = e; kur.onHazir?.(); });
addEventListener('appinstalled', () => { olay = null; yaz(Date.now() + 3650 * GUN); kur.onHazir?.(); });
