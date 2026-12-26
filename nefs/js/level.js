// Her kazığın yeri bellidir: çizen de saplayan da aynı kazığı görür
export function kaziklar(z) {
  if (z.k) return z.k; const K = [], R = (n) => { const v = Math.sin((z.x0 + n * 37.7) * 12.9898) * 43758.5453; return v - Math.floor(v); }; let x = z.x0 + 7, n = 0;
  while (x < z.x1 - 6) { K.push({ x, h: 52 + R(n) * 28, b: (R(n + 1) - 0.5) * 9, b0: 0, w: 2.9 + R(n + 2) * 1.3 }); K.at(-1).b0 = K.at(-1).b; x += 15 + R(n + 3) * 12; n += 4; } return (z.k = K);
}
// Dünya tanımı. y ekseni aşağı doğru artar, bir birim yaklaşık 4 cm.
// t: 'now' yalnız bugünde, 'past' yalnız geçmişte var olan nesne; boşsa ikisinde de vardır.

class Builder {
  constructor(x, y) { this.x = x; this.y = y; this.pts = [[x, y]]; }
  flat(n) { this.x += n; this.pts.push([this.x, this.y]); return this; }
  slope(dx, dy) { this.x += dx; this.y += dy; this.pts.push([this.x, this.y]); return this; }
  step(dy) { this.y += dy; this.pts.push([this.x, this.y]); return this; }
}

export function buildLevel() {
  const L = {
    pts: null, solids: [], crates: [], waters: [], chains: [], balls: [], hammers: [],
    spikes: [], checkpoints: [], chase: null, lurker: null, memories: [], decor: [],
    chapters: [], bells: [], hints: [], start: { x: -60, y: 0 }, finale: null, marks: {}, thoughts: [], sky: null, damla: null, yuva: null, yuk: null, yuz: null, sahne: null, loop: null,
    plates: [], gates: [], stones: [], scales: [], belts: [], drives: [], echoes: [], shades: [], rooms: [],
    well: null, lamp: null, ropes: [], levers: [], views: [], lifts: [], hunters: [], cares: [], quiet: [], lures: [], drowse: [], calls: [], pro: null, kursu: null, whispers: [], fakes: [], stalks: [], tohumlar: [], toprak: [], sinek: null, karinca: null, deve: null, uzakAslan: [], izler: [], sanma: [], vexes: [], slabs: [], dooms: [],
  };
  // İlk ve son sahnenin yeri: köy, ağaç ve saman arabası
  const b = new Builder(-5600, 0); b.flat(1500).step(-420).flat(3200);
  L.pro = { x0: -5080, x1: -4460, yatak: -5010, ocak: -4900, masa: -4760, fener: -4556, y: 0 };
  const cp = (dx = 0) => L.checkpoints.push({ x: b.x + dx, y: b.y });
  const solid = (x, y, w, h, o = {}) => { const s = { x, y, w, h, ...o }; L.solids.push(s); return s; };
  const crate = (x, y, w = 42, h = 36) => L.crates.push({ x, y: y - h, w, h });
  const water = (x0, x1, top, o = {}) => { const w = { x0, x1, top, ...o }; L.waters.push(w); return w; };
  const decor = (kind, x, y, o = {}) => L.decor.push({ kind, x, y, ...o });
  const goat = (x, y) => L.bells.push({ x, y });
  const think = (dx, text) => L.thoughts.push({ x: b.x + dx, text });
  const plate = (x, w, id, o = {}) => L.plates.push({ x, y: b.y, w, id, need: 1, ...o });
  const stone = (x, y = b.y) => L.stones.push({ x, y });
  const door = (x, ids, o = {}) => { solid(x - 7, b.y - 338, 40, 260, { look: 'lintel' }); L.gates.push({ x, y: b.y - 78, w: 26, h: 78, ids, look: 'gate', ...o }); };
  // Terazi: iki çukurda iki kefe, arada basamak, sağda tek başına tırmanılamayan duvar
  const pan = (range, wall) => {
    L.scales.push({ y: b.y, a: { x: b.x + 2, w: 78 }, b: { x: b.x + 142, w: 78 }, range });
    for (let i = 0; i < 2; i++) { b.step(range + 8).flat(82).step(-range - 8); if (!i) b.flat(58); }
    b.step(-wall);
  };
  // İp: x, asıldığı yer, boy; wall: dayandığı duvarın yönü
  const rope = (x, y0, len, o = {}) => L.ropes.push({ x, y0, len, kind: 'rope', ...o });
  // Fısıltı: her zaman yalan söyler
  const whisper = (dx, text, w = 150) => L.whispers.push({ x: b.x + dx, w, text });
  // Vicdan: emretmez, sorar. Yalnız durunca duyulur
  const quiet = (dx, w, text) => L.quiet.push({ x0: b.x + dx, x1: b.x + dx + w, text });
  const care = (dx, kind) => L.cares.push({ x: b.x + dx, y: b.y, kind });
  // Oda: kayıt noktası, ipuçları ve bir iç ses
  const room = (n, name, text, h) => { mark(n); L.rooms.push({ x0: b.x - 200, id: n, name, h }); if (text) think(-90, text); };
  const mark = (n) => { L.marks[n] = b.x; };

  // ───────── I. KIYI ─────────
  L.chapters.push({ id: 1, th: 0, x: -9000 });
  decor('house', -5420, 0, { w: 170, h: 140, t: 'past' }); decor('tree', -5075, 0, { t: 'past' }); decor('house', -4860, 0, { w: 190, h: 150, t: 'past' }); decor('house', -4400, 0, { w: 160, h: 130, t: 'past' });
  b.flat(600).step(420);
  decor('wreck', -130, 0);
  think(345, 'Bir evden çıktım. Başka bir eve girdim sanki.');
  b.flat(420);
  solid(b.x, -18, 40, 18, { look: 'log' });
  b.flat(240).step(-42).flat(170).step(-60).flat(150).slope(240, 90).flat(150);
  cp(-60);
  decor('kids', b.x + 150, b.y + 112, { t: 'past' });
  // İlk su: başlık burada, öğretici olarak belirir
  mark('pool1');
  let e = b.x, ey = b.y;
  L.hints.push({ x0: e - 170, x1: e + 30, kind: 'hold' });
  b.slope(90, 112).flat(150).slope(70, -36).step(-76);
  water(e, b.x, ey + 9);
  goat(b.x + 130, ey);
 
  b.flat(230); cp(-150);
  // İkili havuz, ortada soluklanma adası
  mark('pool2');
  e = b.x;
  decor('washers', b.x + 190, b.y + 118, { t: 'past' });
  b.slope(80, 118).flat(210).slope(50, -40).step(-70);
  const isl = b.x; b.flat(84);
  b.step(64).slope(40, 54).flat(230); L.memories.push({ x: b.x - 60, y: b.y - 14, id: 0 });
  b.slope(60, -44).step(-74);
  water(e, b.x, ey + 9, { shadow: true });
  L.marks.isle = isl + 40;
  goat(b.x + 160, ey);

  // ───────── II. KÖY ─────────
  b.flat(170); cp(-90);
  L.chapters.push({ id: 2, th: 1, x: b.x - 60 });
 
  decor('house', b.x + 60, b.y, { w: 150, h: 130 });
  decor('surveyor', b.x + 270, b.y, { t: 'past' });
  b.flat(420); cp(-110);
  // Köprü
  mark('bridge1');
  e = b.x;
  solid(e, b.y, 48, 12, { look: 'stub', dir: 1 });
  for (let i = 0; i < 12; i++) solid(e + 48 + i * 31, b.y, 31, 12, { t: 'past', look: 'tas', sira: i }); // taşlar adım attıkça yerine konur
  L.kopru = { x0: e, x1: e + 466, y: b.y, n: 12 };
  solid(e + 420, b.y, 46, 12, { look: 'stub', dir: -1 });
  L.spikes.push({ x0: e, x1: e + 466, y: b.y + 250 });
  b.step(250).flat(466).step(-250);
  b.flat(150); cp(-80);
  // İki zamanlı köprü: önce geçmiş, sonra bugün
  mark('bridge2');
  e = b.x;
  solid(e, b.y, 34, 12, { look: 'stub', dir: 1 });
  solid(e + 34, b.y, 330, 12, { t: 'past', look: 'bridge' });
  solid(e + 364, b.y, 74, 260, { look: 'pier' });
  solid(e + 438, b.y + 2, 252, 9, { t: 'now', look: 'pole' });
  L.memories.push({ x: e + 401, y: b.y - 62, id: 1 });
  L.spikes.push({ x0: e, x1: e + 690, y: b.y + 250 });
  b.step(250).flat(690).step(-250);
  L.marks.pier = e + 400;
  b.flat(120);
  decor('house', b.x + 10, b.y, { w: 190, h: 170, door: true });
  decor('packers', b.x + 280, b.y, { t: 'past' });
  goat(b.x + 330, b.y);
  b.flat(440); cp(-110);
  // Avlu: suyu asansör gibi kullan
  mark('yard');
  e = b.x;
  crate(e + 130, b.y + 150);
  b.step(150).flat(310).step(-150);
  water(e, b.x, b.y + 12);
  L.marks.yardR = b.x;
  b.flat(260); cp(-150);
  // İlk tırmanış: duvardan sarkan kök
  room('climb1', 'Kökler', '', ['Duvardan bir şey sarkıyor.', 'Zıplayınca ellerin kendiliğinden tutar.', 'Köke zıpla, yukarı yönüyle tırman. Boşluk bırakır.']);
  b.flat(150); L.hints.push({ x0: b.x - 130, x1: b.x, kind: 'climb' }); rope(b.x - 7, b.y - 232, 206, { kind: 'root', wall: 1 }); b.step(-232); L.marks.climb1R = b.x; decor('kids', b.x + 120, b.y, { t: 'past' });
  b.flat(230).slope(300, 232).flat(200); cp(-150);
  // Alçak geçit: eğilmeyen geçemez
  room('alcak', 'Alçak kapı', '', ['Taş, senin boyundan alçak.', 'Kapı büyümeyecek.', 'Aşağı yönünü basılı tut, eğil ve öyle yürü.']);
  L.hints.push({ x0: b.x + 40, x1: b.x + 190, kind: 'egil' }); solid(b.x + 170, b.y - 422, 210, 399, { look: 'block' }); L.marks.alcakR = b.x + 400; b.flat(480); cp(-60);
  // Batık ağırlık: sandık yalnız geçmişte dibe iner
  room('drop', 'Yukarıdan gelen', '', ['Ses çıkaran şeyin altında durma.', 'Düşen şey artık senin basamağın.', 'Gıcırtıyı duyunca geri çekil. Düşen sandığı duvara it ve tırman.']);
  e = b.x; crate(e + 170, b.y - 190); Object.assign(L.crates.at(-1), { hung: true, trip: e + 158 }); L.marks.dropC = L.crates.length - 1; solid(e + 60, b.y - 262, 300, 14, { look: 'beam' });
  b.flat(430).step(-122); L.marks.dropR = b.x; b.flat(170).slope(170, 122);
  care(96, 'kus'); quiet(20, 170, 'Onu gördün, değil mi?'); b.flat(320); cp(-150);
  room('esik', 'Eşik', '', ['Kulbu olan sandık yalnız itilmez.', 'Kapı ağır ağır iniyor. İnerken altında ne olduğuna bakmıyor.', 'Sandığı çekip levhaya getir, kapı açılsın. Sonra kapı inerken sandığı altına yetiştir ve öteki tarafa geçir. Duvarda basamağın o.']);
  L.hints.push({ x0: b.x + 200, x1: b.x + 320, kind: 'grab' });
  e = b.x; plate(e + 170, 54, 'esik', { need: 2 }); crate(e + 288, b.y); L.crates.at(-1).grip = true; L.marks.esikC = L.crates.length - 1; b.flat(420); door(b.x - 14, ['esik'], { slow: 6.6 }); b.flat(230).step(-122); L.marks.esikR = b.x;
  b.flat(170).slope(170, 122).flat(240); cp(-150);
  room('sink', 'Dipteki kapı', '', ['Sandık bugün yüzüyor. Ağırlığı yalnız su çekilince işe yarar.', 'Sandığı geçmişte dipteki levhanın üstüne it, sonra karşı yamaçtan çık.', 'Karşı kıyıda soluklan, nefesini yeniden tut ve sandık levhaya otururken kapıdan geç.']);
  e = b.x;
  crate(e + 118, b.y + 110); L.marks.sinkC = L.crates.length - 1;
  b.step(110); plate(e + 220, 66, 'sink', { t: 'past' }); b.flat(330).slope(150, -110);
  water(e, b.x, b.y + 10);
  b.flat(70); door(b.x, ['sink']); L.marks.sinkR = b.x + 60;
  b.flat(260); cp(-130);
  decor('excavator', b.x + 470, b.y, { t: 'past' });
  // Yıkım gülleleri
  mark('ball');
  e = b.x;
  b.slope(90, 122).flat(385).slope(50, -40).step(-82);
  water(e, b.x, b.y + 9);
  L.balls.push({ x: e + 265, y: b.y + 122 - 298, len: 260, r: 23, amp: 0.9, period: 3.41, phase: 0 });
  L.memories.push({ x: e + 370, y: b.y + 60, id: 2 });
  b.flat(180); cp(-100);
  mark('ball2');
  e = b.x;
  b.slope(90, 122).flat(385).slope(40, -40).step(-78); L.marks.mound = b.x + 36;
  water(e, b.x, b.y + 9); b.flat(72); cp(-36); b.step(78).slope(40, 40).flat(405).slope(50, -40).step(-82);
  L.balls.push({ x: e + 272, y: b.y + 122 - 283, len: 245, r: 22, amp: 0.92, period: 3.32, phase: 0 });
  // Serbest gülle: tutulur, geri çekilir, bırakılır. Çıkışı kapatan duvarı yalnız onun ağırlığı yıkar
  solid(e + 989, b.y - 74, 28, 196, { look: 'orme', duvar: true }); L.gulle = { x: e + 902, y: b.y + 122 - 438, len: 400, r: 22, duvar: e + 989, zemin: b.y + 122 }; L.marks.gulle = e + 566; L.marks.gulleR = b.x;
  goat(b.x + 220, b.y);

  // Batan ışıklar: yıldız, ay ve güneş köprü kurar, sonra batar
  b.flat(230); cp(-120);
  mark('sky');
  e = b.x;
  // Üç ışık, iki ada. Her ışık bir öncekinden büyük, her yol bir öncekinden uzun; üçü de batar
  { const G = [250, 300, 330], A = 78; L.sky = { x0: e - 60, x1: e + G[0] + G[1] + G[2] + A * 2, y: b.y, ada: [[e + G[0], e + G[0] + A], [e + G[0] + A + G[1], e + G[0] + G[1] + A * 2]] };
    whisper(-90, 'Koş! Batmadan yetişirsin!', 90);
    G.forEach((w, i) => { solid(b.x, b.y, w, 8, { light: i, look: 'light' }); if (i === 2) solid(b.x, b.y, w, 8, { light: 3, look: 'light' }); L.spikes.push({ x0: b.x, x1: b.x + w, y: b.y + 330 }); b.step(330).flat(w).step(-330); if (i < 2) { b.flat(A); if (i === 1) { cp(-A / 2); L.marks.ada2 = b.x - A / 2; } else L.marks.ada1 = b.x - A / 2; } }); }
  L.marks.skyR = b.x;

  // ───────── III. YÜK ─────────
  // Taş iki elle taşınır: ağırlaştırır, zıplatmaz, tırmandırmaz. Alıp bırakmak oyuncunun elindedir.
  b.flat(260); cp(-120);
  L.chapters.push({ id: 3, th: 5, x: b.x - 120 });
  room('load1', 'İlk taş', '', ['Taş yalnız yük değil, ağırlıktır da.', 'Elin doluyken tırmanamazsın.', 'Taşı al, levhanın üstüne bırak, boş ellerle geç.']);
  L.hints.push({ x0: b.x + 60, x1: b.x + 170, kind: 'grab' });
  quiet(90, 180, 'Bu senin mi?'); e = b.x; stone(e + 120); plate(e + 250, 56, 'load1'); decor('hoard', e + 120, b.y); b.flat(480); door(b.x, ['load1']);
  b.flat(230); cp(-140);
  room('load2', 'Terazi', '', ['Tek taşın var. Terazinin öteki yanında sen varsın. Bu bir eşitlik.', 'Eşitlik hemen kurulmuyor. Kefe bir süre yolda.', 'Taşı sol kefeye bırak, sağ kefe yükselsin. Ortadaki basamaktan ona tırman ve o inmeye başlamadan duvara atla.']);
  e = b.x; stone(e + 90); b.flat(260); pan(76, 138); L.marks.load2R = b.x;
  b.flat(260); cp(-150);
  room('load3', 'Hepsi benim olsun', '', ['Bu levha ağırlık istemiyor.', 'Yokuşa bırakılan taş geri yuvarlanır. Düz bir yer bul.', 'Taşlardan birini yukarıya, düzlüğe taşı. Ötekini eline al. Elindeyken levhada değildir, ama sen de levhanın üstünde durma.']);
  whisper(20, 'Bir tane daha. Ne olacak ki?', 160);
  e = b.x; b.slope(130, 40); plate(b.x + 4, 92, 'load3', { inv: true }); stone(b.x + 32); stone(b.x + 68); b.flat(100).slope(130, -40); decor('hoard', e + 180, b.y + 40); b.flat(110); door(b.x, ['load3']); L.marks.load3R = b.x;
  b.flat(260); cp(-150);
  // Hırs: koydukça bir fazlasını isteyen levha
  room('hirs', 'Daha', '', ['Levha kaç istediğini söylüyor. Bir koyunca kaç istedi?', 'Bu hesap koyarak kapanmayacak.', 'Koyduklarını geri al, levhadan uzağa bırak. Ellerin de boş kalsın. Biraz bekle.']);
  e = b.x; for (const x of [40, 80, 430]) stone(e + x); plate(e + 210, 92, 'hirs', { greed: true }); decor('hoard', e + 120, b.y); b.flat(640); door(b.x, ['hirs']); L.marks.hirsR = b.x + 40;
  b.flat(260); cp(-150);
  // Arzu: açık çiçek yüzünü dönene çeker
  room('arzu', 'Çiçek', '', ['Yaklaştıkça adımların senin olmuyor.', 'Ona bakmadığında ne oluyor?', 'Eğilip gözünü indirince çekemez. Kenara eğilerek yanaş, kapandığı anda atla.']);
  { const pit = (ph) => { L.lures.push({ x: b.x + 29, y: b.y - 58, r: 215, period: 4, on: 2.6, ph }); L.spikes.push({ x0: b.x, x1: b.x + 58, y: b.y + 220 }); b.step(220).flat(58).step(-220); }; b.flat(260); pit(0); b.flat(250); pit(1.3); b.flat(120); pit(2.5); L.marks.arzuR = b.x; }
  b.flat(260);
  // Salıncak: ağırlığını vermeden karşıya geçilmez
  cp(-110);
  room('swing1', 'Salıncak', '', ['Ellerin doluysa tutunamazsın.', 'İp kendi kendine sallanmaz. Gittiği yöne doğru yaslan.', 'İpin gidişine uyarak sağa sola bas, en hızlı anda sağa doğru atla.']);
  e = b.x; solid(e + 20, b.y - 262, 130, 14, { look: 'beam' }); rope(e + 80, b.y - 248, 214); L.spikes.push({ x0: e, x1: e + 290, y: b.y + 250 }); b.step(250).flat(290).step(-250); L.marks.swing1R = b.x;
  b.flat(560); cp(-230);
  // Gölge: arkanı dönünce gelir ve büyür. Yüzüne bakınca durur, üstüne yürüyünce geriler
  room('golge1', 'Arkandaki', '', ['Sırtın dönükken yaklaşıyor. Dönüp bakınca ne yapıyor?', 'Durdurmak yetmez. Üstüne yürüdüğünde geri çekilen odur.', 'Önce geri dön ve onu iyice uzağa sür. Sonra sandığı duvara it ve tırman.']);
  e = b.x; crate(e + 290, b.y); L.marks.golge1C = L.crates.length - 1; b.flat(600).step(-116); L.marks.golge1R = b.x; L.stalks.push({ x0: e, x1: b.x + 8, from: -190, lim: -480 }); b.flat(220).slope(240, 116).flat(160);
  // Buldum sandığı ilk yer: sıcak bir ev. Oyun burada biter gibi yapar
  cp(-40); mark('ev'); e = b.x; b.flat(760); L.sanma.push({ x0: e, x: e + 400, x1: b.x, y: b.y }); L.yuva = { x: e + 400, y: b.y };

  // ───────── IV. GÖL ─────────
  b.flat(260); cp(-120);
  L.chapters.push({ id: 4, th: 2, x: b.x - 120 });
  decor('cart', b.x + 60, b.y, { t: 'past' });
 
  b.flat(200);
  // Sal: indirilmeyen yük. Onu da yükünü de taşıyan zaten vardır
  L.checkpoints.push({ x: b.x - 60, y: b.y, yeni: true });
  room('sal', 'Sal', '', ['Yükü sırtında tuttukça ağırlaşıyor. Saldayken onu kim taşıyor?', 'Yükü kıyıda bırakırsan sal gitmez. Sal onu da istiyor.', 'Sala bin, dur ve aşağı yönünü basılı tut. Yükü güverteye bırak.']);
  { const x = b.x; b.flat(560); const e = b.x, w = 1180; L.yuk = { par: [x + 90, x + 235, x + 385], e, w, y: b.y }; L.whispers.push({ x: e + 60, w: 260, text: 'Sakın indirme! Batarsınız!' }); b.step(300).flat(w).step(-300); water(e, b.x, b.y + 9, { deep: true, her: true }); L.marks.salR = b.x; b.flat(330); L.checkpoints.push({ x: b.x - 210, y: b.y, yeni: true }); }
  // Yayın balığı kovalaması
  mark('chase');
  e = b.x; ey = b.y;
  b.step(300).flat(1660).step(-300);
  const roofs = [[60, 90], [212, 80], [352, 74], [488, 90], [640, 70], [772, 84], [1050, 90], [1200, 72], [1332, 72], [1466, 86], [1600, 60]];
  for (const [rx, rw] of roofs) solid(e + rx, ey - 6, rw, 306, { look: 'roof' });
  solid(e + 856, ey - 6, 194, 9, { t: 'past', look: 'plank' });
  water(e, b.x, ey + 14, { deep: true });
  L.chase = { x0: e + 180, from: e - 60, x1: b.x - 20, y: ey + 14 };
  L.memories.push({ x: e + 950, y: ey - 58, id: 3 });
  // Rıhtım duvarı aşılmaz: bu kovalamadan kaçış yoktur
  solid(b.x, ey - 190, 34, 192, { look: 'quay' });
  L.chase.last = e + 1600; L.chase.out = { x: b.x + 90, y: b.y };
  b.flat(320); cp(-230);
  decor('packers', b.x - 290, b.y, { t: 'past' });
  // Çan: balık sese gider
  mark('lure');
  L.chains.push({ x: b.x - 60, y0: b.y - 190, y1: b.y - 66, act: 'lure', look: 'bell' });
  e = b.x; ey = b.y;
  b.slope(110, 122).flat(340).slope(110, -92);
  L.marks.hump = b.x + 60;
  b.flat(120).slope(110, 92).flat(330).slope(60, -44).step(-78);
  water(e, b.x, ey + 9, { shadow: false });
  L.lurker = { x0: e, x1: b.x, y: ey + 9, bell: e - 40 };
  goat(b.x + 160, b.y);

  // Gaflet: ılık bir ova, uyutan ışık. Nefesi tükenmeyen uyanmaz
  b.flat(260); cp(-150);
  room('gaflet', 'Ilık ova', '', ['Durmak iyi geliyor. Yürümek de zor değil. Tehlike nerede?', 'Uykuyu hiçbir şey bölmüyor. Seni en çok ne sarsar?', 'Adacıkta dur, nefesini sonuna kadar tut. Tükenince soluk soluğa uyanırsın. Köprüler geçmişte yok, nefesini kara üstünde tüket.']);
  e = b.x; b.flat(150); for (let i = 0; i < 3; i++) { solid(b.x, b.y, 270, 12, { t: 'now', look: 'bridge' }); L.spikes.push({ x0: b.x, x1: b.x + 270, y: b.y + 240 }); b.step(240).flat(270).step(-240).flat(150); } L.drowse.push({ x0: e + 60, x1: b.x - 60, rate: 0.17 }); L.marks.gafletR = b.x;
  // Kuyu: arkada canavar, altta ağız, zincirde iki fare, dallarda meyve
  b.flat(300); cp(-150);
  room('well', 'Kuyu', '', ['Zincir seni sonsuza kadar tutmayacak. Biri siyah, biri beyaz, durmadan kemiriyorlar.', 'Aşağıda seni bekleyen şeye bir de nefesini tutarak bak.', 'Nefesini tut ve zinciri kendin bırak.']);
  b.flat(430); e = b.x;
  L.well = { x: e + 80, w: 72, y: b.y, grab: b.y + 92, floor: b.y + 280, time: 15 };

  b.step(280).flat(470); solid(e + 160, b.y - 340, 60, 250, { look: 'block' });
  b.slope(150, -110).flat(70).slope(230, -170); L.marks.wellR = b.x;
  // ───────── V. YANKI ─────────
  // Nefes tutarken yaptığın her şey, bıraktığında senden ayrı bir gölge olarak yeniden yaşanır.
  b.flat(260); cp(-170);
  L.chapters.push({ id: 5, th: 6, x: b.x - 150 });
  const ez = b.x - 160;
  room('echo1', 'Yankı', '', ['Nefesini bıraktığın yerde bir sen kalıyor.', 'Levhanın üstünde senin yerine o durabilir.', 'Levhanın üstünde kısacık nefes tut ve bırak. Silüetin orada kalır, kapı açık durur.']);
  e = b.x; plate(e + 130, 50, 'echo1'); decor('arch', e + 330, b.y); b.flat(560); door(b.x, ['echo1']);
  b.flat(230); cp(-140);
  room('echo5', 'Arkada kalan', '', ['İlk kapıyı açık tutan şey, ikinciyi kapalı tutuyor.', 'Geri dönemezsin. Ama onu oradan alabilirsin.', 'İkinci kapının önünde yeniden nefes tut. Eski silüetin silinir, ağırlığı levhadan kalkar.']);
  e = b.x; plate(e + 110, 50, 'echo5a'); plate(e + 110, 50, 'echo5b', { inv: true }); b.flat(330); door(b.x, ['echo5a']); b.flat(230); door(b.x, ['echo5b']); L.marks.echo5R = b.x + 60;
  b.flat(230); cp(-140);
  room('echo2', 'Eldeki kadar', '', ['Kapı iki levhayı aynı anda istiyor. Soldaki daha ağır.', 'Silüetin, o sırada elinde ne varsa onu da taşır.', 'Taşı al, soldaki levhada nefesini tutup bırak. Orada taşıyla bekler, sen sağdaki levhaya geç.']);
  e = b.x; stone(e + 40); plate(e + 130, 54, 'echo2a', { need: 2 }); plate(e + 430, 50, 'echo2b'); b.flat(520); door(b.x, ['echo2a', 'echo2b']);
  b.flat(230); cp(-140);
  room('echo3', 'Sırayla', '', ['İki kapı var, tek nefesin var.', 'Silüetin yaptıklarını sırasıyla yineler ve son durduğun yerde kalır.', 'Tek nefeste önce soldaki levhada kısa bir süre oyalan, sonra sağdakine geçip bırak. O ilk levhada oyalanırken sen birinci kapıdan geç.']);
  e = b.x; b.step(-84); plate(e + 50, 54, 'echo3a'); plate(e + 240, 54, 'echo3b'); b.flat(320).step(84); b.flat(150); door(b.x, ['echo3a']); b.flat(200); door(b.x, ['echo3b']); L.marks.echo3R = b.x + 60;
  b.flat(230); cp(-140);
  room('echo4', 'Kendini kaldırmak', '', ['Tek taş var. Terazi için yetmez.', 'Silüetin de terazide bir ağırlıktır.', 'Taşı sol kefeye bırak, aynı kefede nefesini tutup bırak. Solda taş ve silüetin kalır. Sen sağ kefeye geç.']);
  e = b.x; stone(e + 50); b.flat(210); pan(76, 165); L.marks.echo4R = b.x;
  // Kol, levha ve asansör: üç iş, tek nefes. Silüet kolu da çeker
  b.flat(60).slope(260, 165).flat(200); cp(-150);
  room('asans', 'Beni kaldıran', '', ['Asansör yukarıda. Aşağı çağıran kol, onu yukarı da gönderir. Ama sen üstündeyken kolu kim çekecek?', 'Silüetin yalnız durmaz. Nefes tutarken çektiğin kolu, o da aynı anda çeker.', 'Nefesini tut, kola ağır ağır yürü, çek, sonra levhaya geçip bırak. O senin adımlarını yinelerken koş, asansöre bin. Kolu geç çekersen yetişirsin.']);

  e = b.x; plate(e + 30, 54, 'asans'); L.levers.push({ x: e + 116, y: b.y, id: 'asans', on: true }); b.flat(448).step(14); L.lifts.push({ x: e + 450, w: 90, y0: b.y - 14, y1: b.y - 164, id: 'asans' }); b.flat(94).step(-14).step(-150); L.marks.asansR = b.x; b.flat(150); door(b.x, ['asans']); b.flat(140).slope(230, 150).flat(60);
  L.echoes.push({ x0: ez, x1: b.x + 40 });
  b.flat(200);

  // ───────── VI. ÇARK ─────────
  b.flat(260); cp(-170);
  L.chapters.push({ id: 6, th: 3, x: b.x - 150 });
  decor('pylon', b.x + 120, b.y);
  decor('crane', b.x + 210, b.y, { t: 'past' });
  b.flat(340); cp(-120);
  // Savak: iki su seviyesi
  mark('lock');
  e = b.x;
  crate(e + 160, b.y + 244, 46, 36); L.marks.lockC = L.crates.length - 1;
  b.step(244).flat(330).step(-244);
  water(e, b.x, b.y + 132, { alt: b.y + 12, key: 'lock' });
  L.chains.push({ x: b.x - 28, y0: b.y - 210, y1: b.y + 32, act: 'lock', look: 'chain' });
  solid(e, b.y + 118, 46, 12, { look: 'ledge2' }); L.marks.lockR = b.x;
  b.flat(300); cp(-190);
  // Şahmerdanlar: bugün çamur dolu, geçmişte açık
  mark('press');
  e = b.x;
  const H = 78, roofY = b.y - 330;
  solid(e, roofY, 960, 330 - H, { look: 'plant' });
  const silt = (x, w) => solid(e + x, b.y - H, w, H, { t: 'now', look: 'silt' });
  const ham = (x, ph) => L.hammers.push({ x: e + x, w: 44, y0: b.y - H - 2, y1: b.y - 1, period: 2.15, phase: ph * 1.13 });
  silt(50, 230); ham(100, 0); ham(196, 0.95);
  silt(360, 230); ham(384, 0.3); ham(464, 0.95); ham(544, 1.6);
  silt(670, 240); ham(690, 0); ham(770, 0.95); ham(850, 0.2);
  L.checkpoints.push({ x: e + 320, y: b.y }, { x: e + 630, y: b.y });
  L.marks.pocket1 = e + 320; L.marks.pocket2 = e + 630; L.marks.pressR = e + 960;
  b.flat(960).flat(160); cp(-60);
  decor('siren', b.x + 40, b.y);
 
  // İki ip, iki zaman: ötekine varmak için önce elindekini, sonra nefesini bırakırsın
  b.flat(120); cp(-100);
  room('swing2', 'İki el arası', '', ['İplerden biri bugünün, öteki geçmişin.', 'İkisi hiçbir zaman aynı anda orada değil.', 'İlk ipte sallan, atladıktan sonra havada nefesini tut. İkinci ip o zaman belirir. Nefesin bitmeden sallan ve karşıya atla.']);
  e = b.x; solid(e + 10, b.y - 262, 420, 14, { look: 'beam' }); rope(e + 80, b.y - 248, 212, { t: 'now' }); rope(e + 276, b.y - 248, 212, { t: 'past' }); L.spikes.push({ x0: e, x1: e + 430, y: b.y + 250 }); b.step(250).flat(430).step(-250); L.marks.swing2R = b.x;
  b.flat(120);
  // Bant: bugün koştukça yerinde sayarsın
  b.flat(200); cp(-120);
  room('belt', 'Koşturmaca', '', ['Bant yalnız bugün dönüyor.', 'Geçmişte bant durur ama tokmaklar iner.', 'Ortadaki beton adada soluklan.']);
  e = b.x;
  solid(e, b.y - 330, 760, 252, { look: 'plant' });
  L.belts.push({ x: e + 30, y: b.y, w: 320, v: -172, t: 'now' }, { x: e + 400, y: b.y, w: 320, v: -172, t: 'now' });
  ham(110, 0); ham(190, 0.95); ham(270, 0.3); ham(470, 0.95); ham(550, 0.2); ham(630, 1.3);
  L.checkpoints.push({ x: e + 375, y: b.y, r: 22 }); L.marks.beltM = e + 375; L.marks.beltR = e + 780;
  b.flat(760).flat(200); cp(-120);
  // Gecikme: bandı durduramıyorsan zamana çevir
  // Sinek: koca makinenin sahip çıktığını küçücük bir şey kapar. Kovalayan alamaz
  room('sinek', 'Koca makine', '', ['Bunca çark, bir sinekten mührünü geri alamıyor.', 'Kovaladıkça uzaklaşıyor. Onu çağıran sen değilsin, sofradaki ekmek.', 'Ekmeği al, iki direğin arasındaki ağın altına bırak ve geri çekil. Sinek gelince ağ gerisini halleder.']);
  e = b.x; stone(e + 70); L.stones.at(-1).ek = true; L.sinek = { x0: e + 20, x1: e + 790, y: b.y, hx: e + 270, hy: b.y - 86, ag: e + 590 }; b.flat(800); L.gates.push({ x: b.x, y: b.y - 78, w: 26, h: 78, ids: ['sinek'], look: 'gate' }); solid(b.x - 7, b.y - 338, 40, 260, { look: 'lintel' }); L.marks.sinekR = b.x;
  b.flat(260); cp(-160);
  room('late', 'Gecikmiş', '', ['Levhaya koyduğun taş orada kalmıyor.', 'Taşın levhaya varması ne kadar sürsün istersin?', 'Bant geçmişte durur. Nefesini tutup taşı bandın sağ ucuna taşı ve bırak. O levhaya doğru giderken sen kapıya koş.']);
  e = b.x; stone(e + 30); L.belts.push({ x: e + 60, y: b.y, w: 320, v: -70, t: 'now' }); plate(e + 150, 50, 'late', { t: 'now', strict: true }); b.flat(640); door(b.x, ['late']); L.marks.lateR = b.x + 60;
  b.flat(260); cp(-130);
  // Makara: ip kolun gösterdiği yöne gider. Makine yalnız bugün çalışır, geçmişte zaman onun için durur
  room('winch', 'Makara', '', ['Kol iki yöne de çalışıyor. İpi önce kendi yanına çağır.', 'Kolu öteki yöne çevirince ip hemen yola çıkıyor. Bu makine geçmişte var mıydı?', 'Kolu sağa çevir, hemen nefesini tut. Makara durur. Kenara koş, nefesini bırak ve ipe atla.']);
  e = b.x; L.levers.push({ x: e + 50, y: b.y, id: 'winch', on: true }); const gx = e + 330; solid(gx + 20, b.y - 262, 560, 14, { look: 'beam' }); L.ropes.push({ x: gx + 520, y0: b.y - 246, len: 206, kind: 'rope', t: 'now', rail: 'winch', a: gx + 72, b: gx + 520, sp: 58 }); L.spikes.push({ x0: gx, x1: gx + 600, y: b.y + 250 }); b.flat(330).step(250).flat(600).step(-250); L.marks.winchR = b.x; b.flat(260); cp(-120);
  // Gölgenin de ağırlığı vardır
  b.flat(300); cp(-60);
  room('golge2', 'Onun ağırlığı', '', ['Bu kapı çok ağır açılıyor ve yavaş kapanıyor. Levhada uzun durmak gerek.', 'Seninle gelen birinin de ağırlığı var. Onu nasıl durduruyordun?', 'Levhayı geç, bekle. O levhaya basınca dönüp yüzüne bak. Kapı tamamen açılınca koş.']);
  e = b.x; plate(e + 150, 60, 'golge2'); b.flat(560); door(b.x, ['golge2'], { rise: 2.5, slow: 4 }); L.marks.golge2R = b.x + 60; L.stalks.push({ x0: e, x1: b.x + 50, from: -190, lim: -400 });
  b.flat(320);
  // Buldum sandığı ikinci yer: alkış. Alkışlayanlar da kendisidir
  mark('alkis'); e = b.x; b.flat(300); cp(-90); b.slope(40, -20).flat(430); L.sahne = { x0: e + 340, x1: e + 770, x: e + 555, y: b.y, son: 0 }; b.step(20).flat(120);
  L.sanma.push({ x0: e, x: e + 555, x1: 0, y: b.y });
  b.step(260).flat(50).step(-260).flat(170).step(-32).flat(150).step(260).flat(54).step(-260).flat(160).step(-32).flat(170).step(290).flat(52).step(-226).flat(330);
  L.sanma[1].x1 = L.sahne.son = b.x - 60; L.marks.alkisR = b.x; b.flat(200); cp(-120);

  // ───────── VII. FISILTI ─────────
  // Baştan beri konuşan ses. İlgi gördükçe büyür, yürünüp geçilince söner. Ve hep yalan söyler.
  b.flat(260); cp(-170);
  L.chapters.push({ id: 7, th: 9, x: b.x - 150 });
  L.vexes.push({ x0: b.x + 60, x1: b.x + 520, rise: 0.4, jump: 0.1, stop: 0, back: 0, ilk: true }); b.flat(600); // ilk karşılaşma zararsızdır: ne olduğu burada anlaşılır
  room('doubt1', 'Boşluğun kenarı', '', ['Boşluğun üstünde duran kuşlara bak.', 'Durdukça, zıpladıkça, geri döndükçe kalabalıklaşıyorlar.', 'Uçurumlar gerçek değil. Hiç durmadan, zıplamadan yürü.']);
  e = b.x;
  for (const [x, w, m] of [[250, 86, 'Dur! Önün uçurum!'], [500, 96, 'Zıpla! Düşeceksin!'], [760, 120, 'Geri dön. Yol bitti.']]) { L.fakes.push({ x0: e + x, x1: e + x + w, y: b.y, kind: 'pit' }); whisper(x - 150, m); }
  L.vexes.push({ x0: e + 40, x1: e + 960, stop: 0.62, jump: 0.42, back: 0.9 }); b.flat(1000); L.marks.doubt1R = b.x;
  b.flat(240); cp(-150);
  // Nimet: el uzatmadan geçebilmek
  room('gift', 'Hepsi senin', '', ['Karşıda bir levha görüyorsun ve bir taş arıyorsun. Sana taşı kim düşündürdü?', 'Köprü seni taşır. Elindekini taşımaz.', 'Taşlara dokunma. Köprüde durma. Karşıdaki levhaya kendin bas ve kapı inmeden geç.']);
  e = b.x; for (const x of [90, 180, 270]) stone(e + x); decor('hoard', e + 180, b.y); b.flat(400);
  for (let i = 0; i < 6; i++) L.slabs.push({ x: b.x + i * 62, y: b.y, w: 60, h: 12, hold: 0.62 }); L.spikes.push({ x0: b.x, x1: b.x + 372, y: b.y + 250 }); b.step(250).flat(372).step(-250); L.marks.giftB = b.x; plate(b.x + 110, 46, 'gift'); b.flat(196); door(b.x, ['gift']); L.marks.giftR = b.x + 40;
  b.flat(260); cp(-150);
  // Karınca: sağlam yeri bilen küçük yol gösterenler. Koşanın ayak sesinden kaçarlar
  room('karinca', 'Küçük yol', '', ['Kum her yerde aynı görünüyor. Ama birileri nereye basacağını biliyor.', 'Ayak sesinden ürküyorlar. Kaçınca yol da gidiyor.', 'Koşma, ağır ağır yürü. Karıncaların yükselip dolandığı yerin altı boştur, üstünden zıpla.']);
  { e = b.x; let q = 0; const bos = [[300, 44], [520, 54], [700, 44], [900, 58]]; for (const [x, w] of bos) { b.flat(x - q); L.fakes.push({ x0: b.x, x1: b.x + w, y: b.y, kind: 'floor', her: true }); L.spikes.push({ x0: b.x, x1: b.x + w, y: b.y + 210 }); b.step(210).flat(w).step(-210); q = x + w; } b.flat(1080 - q); L.karinca = { x0: e + 60, x1: e + 1050, y: b.y, bos: bos.map(([x, w]) => [e + x, e + x + w]) }; L.marks.karincaR = b.x; b.flat(220); cp(-150); }
  // Musibet: altından kayan zemin
  room('mercy', 'Çöken zemin', '', ['İlerideki taş temiz değil. Üstüne bir şey inmiş, defalarca.', 'Kaçmanı isteyen kim?', 'Zemin çatlayınca kaçma. Bırak seni aşağı indirsin.']);
  e = b.x; 
  L.slabs.push({ x: e, y: b.y, w: 150, h: 16, hold: 1.6, kok: 122 }); solid(e + 150, b.y, 330, 18, { look: 'slate' }); L.dooms.push({ x0: e + 150, x1: e + 480, y: b.y });
  b.step(126).flat(560); b.slope(230, -126); L.marks.mercyR = b.x;
  b.flat(280); cp(-170);
  // Sığınak: vesvese burada hiç dinmez, ancak diz çöken kurtulur
  room('sigin', 'Kımıldayamamak', '', ['Kaçtıkça da durdukça da çoğalıyorlar. Kilitlendiğinde hangi tuş hâlâ çalışıyor?', 'Ona cevap vermek zorunda değilsin.', 'Aşağı yönünü basılı tut, diz çök, dağılmalarını bekle. Çatlayan taşa çıkmadan önce hep böyle yap.']);
  e = b.x; for (const n of [4, 6]) { b.flat(210); for (let i = 0; i < n; i++) L.slabs.push({ x: b.x + i * 62, y: b.y, w: 60, h: 12, hold: 0.7 }); const w = n * 62; L.spikes.push({ x0: b.x, x1: b.x + w, y: b.y + 250 }); b.step(250).flat(w).step(-250); }
  L.vexes.push({ x0: e + 40, x1: b.x + 60, rise: 0.23, jump: 0.12, stop: 0, back: 0 }); L.marks.siginR = b.x + 60; b.flat(320); cp(-170);
  room('doubt2', 'Yalancının haritası', '', ['Hep yalan söyleyen birine kanmazsın. O yüzden arada bir doğru söyler.', 'Gözün de aldanabilir. Nefesini tutunca zemin olduğu gibi görünür.', 'Kısa kısa nefes tutarak ilerle. Boşluğu görünce yerini aklında tut, üstünden zıpla.']);
  e = b.x; let q0 = 0;
  for (const [x, w, kind, m] of [[250, 66, 'floor', 'Düz yol. Yürü.'], [500, 96, 'pit', 'Uçurum! Zıpla!'], [760, 66, 'floor', 'Güvenli. Koş.'], [930, 66, 'floor', 'Burası da güvenli.'], [1160, 66, 'dogru', 'Zıplamazsan ölürsün!'], [1420, 66, 'floor', 'Bitti. Rahatla, yürü.']]) {
    whisper(x - q0 - 165, m, 130); if (kind !== 'dogru') L.fakes.push({ x0: e + x, x1: e + x + w, y: b.y, kind }); b.flat(x - q0);
    if (kind !== 'pit') { L.spikes.push({ x0: b.x, x1: b.x + w, y: b.y + 200 }); b.step(200).flat(w).step(-200); } else b.flat(w); q0 = x + w;
  }
  L.vexes.push({ x0: e + 100, x1: e + 1500, stop: 0.2, jump: 0, back: 0.3 }); b.flat(120); L.marks.doubt2R = b.x;
 
  b.flat(300); cp(-60);

  // ───────── VIII. KEŞKE ─────────
  // Soluk sandık geçmişte ve bugünde ayrı ayrı durabilir. Geçmişte oynatırsan bugündeki yeri de silinir.
  b.flat(200); cp(-170);
  L.chapters.push({ id: 8, th: 7, x: b.x - 150 });
  const mem = (x) => { crate(x, b.y); L.crates.at(-1).mem = true; return L.crates.length - 1; };
  room('wish1', 'O gün başka yapsaydım', '', ['Bugün yolu kapayan şey o gün yoktu.', 'Geçmişte taşıdığın, bugün de orada olur.', 'Sandığın hemen arkasında nefesini tut, onu duvara kadar it, üstünden tırman.']);
  e = b.x; L.marks.wish1C = mem(e + 160); solid(e + 250, b.y - 110, 60, 112, { t: 'now', look: 'silt' }); decor('frame', e + 60, b.y); b.flat(470).step(-122); L.marks.wish1R = b.x;
  care(150, 'cocuk'); whisper(70, 'Seninle ilgisi yok.', 120); quiet(70, 190, 'Ağlayan kim?'); b.flat(400); cp(-180);
  // Tohum: geçmişte dikilen bugün ağaçtır. İncir yukarı çıkarır, yaşlanan zeytin eğilip köprü olur
  room('tohum', 'O gün dikseydim', '', ['Çekirdek elindeyken nefesini tut. Ağaç, dikilmeden önce de orada.', 'İncir yukarı uzar, zeytin yaşlandıkça yana eğilir. Bugün dikersen yarın filiz olur. Yarına vaktin yok.', 'İnciri duvarın önündeki toprağa nefesini tutarken dik, bırakınca gövdesine tırman. Zeytini de yanına al, uçurumun başına aynı şekilde dik ve gövdesinin üstünden geç.']);
  { e = b.x; L.tohumlar.push({ x: e + 60, y: b.y, soy: 'incir' }, { x: e + 116, y: b.y, soy: 'zeytin' }); b.flat(400); L.toprak.push({ x: b.x - 66, y: b.y }); const yy = b.y; b.step(-190); L.marks.tohumK = b.x - 66; rope(b.x - 66, b.y + 4, 176, { kind: 'root', wall: 1, agac: 0, yer: 0, top: b.y, look: 'agac' }); solid(b.x - 59, b.y, 62, 8, { agac: 0, yer: 0, look: 'dal' }); L.marks.tohumU = b.x; b.flat(290); L.toprak.push({ x: b.x - 44, y: b.y }); L.spikes.push({ x0: b.x, x1: b.x + 240, y: b.y + 260 }); solid(b.x - 30, b.y, 300, 9, { agac: 1, yer: 1, look: 'dal' }); L.marks.tohumG = b.x; b.step(260).flat(240).step(-260).flat(170); think(-60, 'O yazıyı ben yazmadım.'); L.marks.tohumR = b.x; b.slope(330, yy - b.y).flat(260); cp(-170); }
  // Yarım merdiven: basamakların bir kısmı o günden, bir kısmı bugünden
  room('ladder', 'Yarım merdiven', '', ['Merdiven eksik değil. Yalnızca hepsi aynı günde değil.', 'İki parçanın üst üste geldiği yerde zaman değiştir. Elin boşta kalmaz.', 'Nefesini tutup alt parçayı tırman. Bugünkü basamaklar başlayınca bırak, orada soluklan. Üst parça için yeniden tut.']);
  b.flat(120); e = b.x; rope(e - 7, b.y - 178, 156, { kind: 'ladder', wall: 1, t: 'past', top: b.y - 430 }); rope(e - 7, b.y - 318, 178, { kind: 'ladder', wall: 1, t: 'now', top: b.y - 430 }); rope(e - 7, b.y - 428, 150, { kind: 'ladder', wall: 1, t: 'past', top: b.y - 430 });
  b.step(-430); L.marks.ladderR = b.x; b.flat(260).slope(430, 330).flat(60).slope(150, 100).flat(260); cp(-180);

  room('wish2', 'İki yerde birden', '', ['Bir sandık, iki zaman, iki levha.', 'Geçmişi değiştirmek bugünkü yerini siler. Tersi olmaz.', 'Önce geçmişte sağdaki levhaya it. Sonra bugün, dokunmadan geçmişe, soldaki levhaya geri it.']);
  e = b.x; L.marks.wish2C = mem(e + 60); plate(e + 180, 54, 'wish2a', { t: 'now' }); plate(e + 330, 54, 'wish2b', { t: 'past' }); b.flat(480); door(b.x, ['wish2a', 'wish2b']);
  b.flat(260); cp(-160);
  room('wish3', 'Üçüncü el', '', ['Sandık iki levhaya yetiyor. Üçüncüsüne kim basacak?', 'Burada da silüetin kalıyor. Ama nefes tutarken sandığa sakın dokunma.', 'Önce iki sandık yerini kur. Sonra en soldaki levhada nefesini tutup bırak ve kapıya geç.']);
  e = b.x; plate(e + 30, 54, 'wish3c'); L.marks.wish3C = mem(e + 130); plate(e + 230, 54, 'wish3a', { t: 'now' }); plate(e + 370, 54, 'wish3b', { t: 'past' }); b.flat(500); door(b.x, ['wish3a', 'wish3b', 'wish3c']);
  L.echoes.push({ x0: e - 160, x1: b.x + 40 });
  // Yüz: baktıkça silinen. Silinen, yok olan değildir
  b.flat(420); L.checkpoints.push({ x: b.x - 230, y: b.y, yeni: true });
  room('yuz', 'Yüz', '', ['Yol onun ışığından. Baktıkça ikisi de siliniyor.', 'Sırtını dönünce ne oluyor?', 'Birkaç adım koş, geri dön, yüz yerine gelene kadar bekle, yeniden koş. Bütünüyle silindiğinde nefesini tut.']);
  whisper(-60, 'Bak ona! Gözünü ayırma!', 60);
  { const x0 = b.x, G = [290, 300, 330], A = 92, yol = [], ada = []; G.forEach((w, i) => { solid(b.x, b.y, w, 8, { yuz: i, look: 'yuz' }); yol.push([b.x, w]); L.spikes.push({ x0: b.x, x1: b.x + w, y: b.y + 330 }); b.step(330).flat(w).step(-330); if (i < 2) { ada.push([b.x, b.x + A]); b.flat(A); if (i) L.checkpoints.push({ x: b.x - A / 2, y: b.y, yeni: true }); } }); L.yuz = { x0, x1: b.x, y: b.y, ada, yol: yol.slice(0, 2), son: yol[2] }; L.marks.yuzR = b.x; b.flat(340); L.checkpoints.push({ x: b.x - 150, y: b.y, yeni: true }); }

  // ───────── IX. NEFS ─────────
  // Peşinden gelen, birkaç saniye önceki sendir.
  b.flat(300); cp(-190);
  L.chapters.push({ id: 9, th: 8, x: b.x - 170 });
  const D = 2.6;
  room('self1', 'Peşimdeki', '', ['Gelen, birkaç saniye önceki sensin. Nereye bastıysan oraya basacak.', 'Bu kapı ağır. Aralanması yetmiyor. Orada ne kadar durduysan o da o kadar duracak.', 'Levhanın üstünde iki nefeslik bekle, o yetişmeden kapıya koş. O senin yerinde beklerken kapı açılır.']);
  e = b.x; plate(e + 330, 60, 'self1'); b.flat(620); door(b.x, ['self1'], { rise: 2.2, slow: 0.4 }); L.shades.push({ x0: e, x1: b.x + 120, delay: D });
  b.flat(330); cp(-170);
  room('self0', 'Aynı anda ikimiz', '', ['Kapı iki levhayı aynı anda istiyor. Burada iki kişisiniz.', 'Sen bir yerde ne kadar durursan, o da orada o kadar duracak.', 'İlk levhada kısa bir süre bekle, sonra ikinciye koş ve orada dur. O ilkine bastığında kapı açılır.']);
  e = b.x; plate(e + 190, 60, 'self0a'); plate(e + 430, 56, 'self0b'); b.flat(540); door(b.x, ['self0a', 'self0b']); L.shades.push({ x0: e, x1: b.x + 120, delay: D });
  b.flat(330); cp(-170);

  // Yem: avcı bir silüetin peşine takılır. Onu nerede bekleteceğin senin elinde
  room('yem', 'Yem', '', ['O senin kokuna geliyor. Bıraktığın silüet de sen kokuyor.', 'Yerdeki silüeti kapar. Yetişemeyeceği yerdekinin altında bekler.', 'Kalasın sağ ucunda bir silüet bırak, o orada beklerken taşı boşluktan aşağıdaki levhaya indir. Sonra yukarı çık, bu kez silüetini solda bırak. O sola gelince kalastan geç, kapıya koş.']);

  { const z0 = b.x - 160; stone(b.x + 60); b.flat(190).step(64); const kx = b.x; plate(kx + 6, 46, 'yem'); solid(kx + 60, b.y - 64, 402, 10, { look: 'ledge2' }); b.flat(800); L.hunters.push({ x: kx + 270, y: b.y, x0: kx + 40, x1: kx + 740, bait: true }); door(b.x, ['yem']); b.flat(60); L.echoes.push({ x0: z0, x1: b.x }); L.marks.yemR = b.x; b.slope(180, -64); }
  b.flat(330); cp(-190);
  // Avcı: korktuğun şey de bir gün yakalanır
  room('kapan', 'Kapan', '', ['Ondan hızlı değilsin. Burada ikinizden biri yakalanacak.', 'Seni sesinden bulur. Atlamadan önce çöker, o an eğilirsen üstünden geçer. Kapan ise kimin geçtiğine bakmaz.', 'Kapanı basamaktan aşağı it. Uyandır onu, basamağa dön ve bekle. Sana ulaşmak için kapandan geçecek.']);
  e = b.x; crate(e + 40, b.y, 34, 7); Object.assign(L.crates.at(-1), { grip: true, trap: true, open: true }); L.marks.kapanC = L.crates.length - 1; b.flat(190).step(64); const kx = b.x; solid(kx - 2, b.y - 64, 66, 10, { look: 'ledge2' }); b.flat(980); L.hunters.push({ x: kx + 590, y: b.y, x0: kx + 74, x1: kx + 960 }); L.marks.kapanR = b.x; b.slope(180, -64);
  b.flat(260); cp(-170);
  room('self3', 'Kendini tartmak', '', ['Terazide ondan başka kimse sana yardım edemez.', 'Sen nerede durduysan o da orada duracak. Ama senden sonra.', 'Taşı sol kefeye bırak, üstünde kısa bir süre oyalan, sonra sağ kefeye geç. O sol kefeye gelince yükselirsin.']);
  e = b.x; stone(e + 60); L.marks.self3S = e; b.flat(330); pan(64, 151); L.marks.self3R = b.x; L.shades.push({ x0: e - 40, x1: b.x + 10, delay: 3.8 });
  b.flat(300); cp(-160);
  // Kibir: kendine baktıranı batıran, eğileni yükselten kürsü
  room('kursu', 'Kürsü', '', ['Sana baktıkça yükseldiğini sanıyorsun. Ayağının altına bak.', 'Kürsü senin duruşuna bakıyor.', 'Üstüne çık ve secde eder gibi eğil, kıpırdama. Yukarı varınca sağa yürü.']);
  e = b.x; b.flat(260); L.kursu = { x: b.x, w: 100, y: b.y, up: 190, dn: 90 }; whisper(-60, 'Yüksel. Hepsi sana bakıyor.', 180); b.step(100).flat(100).step(-290).flat(230).slope(270, 190); L.marks.kursuR = b.x; b.flat(260); cp(-160);
  // Kendi ışığı: küçük fener canavar gösterir, bırakınca gün doğar
  room('lamp', 'Kendi ışığım', '', ['Fener yalnız kendi çevreni gösteriyor. Gösterdiği şey ne kadar doğru?', 'Elinde olanı bırakabilirsin. Taşı bıraktığın gibi.', 'Feneri yere bırak. Bekle.']);
  e = b.x; L.lamp = { x: e + 60, x1: e + 1080, y: b.y, beasts: [{ x: e + 330, k: 0 }, { x: e + 560, k: 1 }, { x: e + 800, k: 2 }] };
  quiet(80, 960, 'Bu ışık kimin?'); b.flat(1080); L.marks.lampR = b.x;
  b.flat(300); cp(-160);
  // Yüzleşme: ne yaparsan onu yapar. Dik giden çarpışır, alçalan birleşir
  room('golge3', 'Karşı karşıya', '', ['Artık arkanda değil. Sen ne yapıyorsan onu yapıyor.', 'İkiniz de dik durdukça bu yol geçilmez.', 'Eğil ve eğilmeyi bırakmadan ona doğru yürü.']);
  e = b.x; b.flat(720); L.marks.golge3R = b.x; L.stalks.push({ x0: e, x1: b.x, son: true, c: e + 330 });
  b.flat(260); cp(-120);
  // Damlalar: batanlardan sonra kalan soru. Işık onu taşıyanın mıdır?
  room('damla', 'Damlalar', '', ['Damlanın altında duranın damlası düşer. Son damladan öteye ışık yok.', 'Hepsinin içinde aynı güneş var. O güneş nerede?', 'Uçurumun başında dur. Başını kaldır ve bak.']);
  whisper(-70, 'Birini tut! Güneş senin olur!', 80);
  { const w = 640, x0 = b.x, yer = [60, 150, 242, 332, 424].map((d, i) => ({ x: x0 + d, y: b.y - 94 - (i % 2) * 5 })); L.damla = { x0, x1: x0 + w, y: b.y, yer }; yer.forEach((q, i) => solid(q.x - 23, b.y, 46, 8, { damla: i, look: 'damla' })); solid(x0, b.y, w, 8, { damla: 'yol', look: 'damla' }); L.spikes.push({ x0, x1: x0 + w, y: b.y + 330 }); b.step(330).flat(w).step(-330); L.marks.damlaR = b.x; }
  b.flat(300); cp(-160); L.marks.damlaCp = b.x - 160;
  mark('stairs');
  for (let i = 0; i < 4; i++) b.flat(120).step(-62);
  b.flat(200);

  // ───────── X. NEFES ─────────
  // Artık bugün kuraktır; nefes tutunca su gelir ve kız yüzer.
  L.chapters.push({ id: 10, th: 4, x: b.x - 120 });
  cp(-60);
  b.flat(160);
  // Deve: eğilene çöker, kumu o geçer. Taşıdığı da onun yaptığını yapmalıdır
  room('deve', 'Kum denizi', '', ['Kum duranı da yürüyeni de yutuyor. Batmadan yürüyebilen biri var.', 'Eğilene eğiliyor. Yolda ne yapacağını ondan öğren.', 'Yanında eğil, çökünce sırtına bin. Başını kapatınca nefesini tut, boynunu indirince eğil.']);
  { const x0 = b.x, k0 = x0 + 200, y = b.y; b.flat(1900); L.deve = { x0, x1: x0 + 1800, y, k0, k1: k0 + 1500, v: 74, olay: [[420, 640, 'firtina'], [830, 960, 'alcak'], [1110, 1330, 'firtina'], [1440, 1580, 'ikisi']].map(([p, q, tur]) => ({ x: k0 + p - 200, x1: k0 + q - 200, tur })) }; L.marks.deveR = b.x; cp(-60); b.flat(200); }
  L.hints.push({ x0: b.x + 150, x1: b.x + 400, kind: 'swim' });
  mark('swim1');
  e = b.x;
  b.slope(210, 205).flat(230).step(-205);
  water(e, b.x, b.y + 5, { inv: true });
  L.marks.swim1R = b.x;
  b.flat(240); cp(-130);
  decor('searchers', b.x - 60, b.y, { t: 'past' });
  room('deep', 'Derinde kalan', '', ['Kapının levhası dipte ve iki taş istiyor. Taşlardan biri yalnız yüzerek alınır.', 'Taşla yüzmek zordur. Rafa eli boş çık, taşı alıp aşağı bırak kendini.', 'İki taşı da levhaya taşı, dipte soluklan, sonra boş ellerle yüz.']);
  e = b.x; b.slope(180, 160); L.marks.deepF = b.x; stone(b.x + 30); solid(b.x + 60, b.y - 104, 70, 12, { look: 'ledge2' }); stone(b.x + 95, b.y - 104); plate(b.x + 230, 90, 'deep', { need: 2 }); b.flat(380).step(-160);
  water(e, b.x, b.y + 5, { inv: true }); L.marks.deepR = b.x; b.flat(90); door(b.x, ['deep']);
  b.flat(260); cp(-130);
  // Derin yamaç
  mark('swim2');
  e = b.x; ey = b.y;
  decor('house', e + 300, ey + 257, { w: 130, h: 110 });
  b.slope(700, 600).flat(320); cp(-260);
  const wx = b.x;
  b.step(-600);
  solid(wx - 78, ey + 296, 78, 14, { look: 'ledge' });
  solid(wx - 150, ey + 150, 150, 16, { look: 'ledge' });
  L.checkpoints.push({ x: wx - 30, y: ey + 296, r: 34 });
  L.memories.push({ x: wx - 24, y: ey + 276, id: 4 });
  water(e, b.x, ey + 5, { inv: true });
  L.marks.wall2 = wx; L.marks.wall2y = ey;
  b.flat(260); cp(-150);
  think(-60, 'Doğru yoldaysam neden hiç bitmiyor?');
 quiet(420, 1000, 'Arkana baktın mı?');
  // Dönen yol: ileri giden başladığı yere varır, geri dönen yolu bulur
  mark('loop');
  L.loop = { x0: b.x + 360, len: 960 };
  decor('tree', L.loop.x0 + 480, b.y);
  b.flat(1740); cp(-60);
  goat(b.x + 660, b.y - 940);
  b.flat(280);
  // Gece: ışıklar yaklaşınca söner. Yolu gösteren, eğilince her şeyin içinden gelen ışıktır
  mark('gece'); e = b.x; b.flat(60); cp(); b.flat(230);
  const cukur = (w, dy = 0) => b.step(260).flat(w).step(dy - 260);
  L.gece = { x0: e, y: b.y, sonen: [], son: 0, x1: 0 };
  const sonen = (dx, dy, k) => L.gece.sonen.push({ x: b.x + dx, y: b.y - dy, k });
  sonen(29, 74, 0); cukur(58); b.flat(74); cukur(60, -30).flat(96); cp(-60);
  sonen(66, 66, 1); cukur(46, 14).flat(44); cukur(46, -28).flat(70); cukur(56, 44).flat(230); cp(-150);
  L.marks.geceK = b.x; solid(b.x, b.y, 300, 8, { nur: true, look: 'nur' }); sonen(330, 52, 2); cukur(300); L.gece.son = b.x + 40; b.flat(700); L.marks.geceR = L.gece.x1 = b.x;
  // Saat kulesi: son tırmanış
  mark('tower');
  e = b.x; ey = b.y;
  solid(e, ey - 960, 22, 890, { look: 'tower' });
  solid(e + 192, ey - 960, 22, 960, { look: 'tower' });
  solid(e + 128, ey - 270, 64, 12, { look: 'ledge' });
  L.checkpoints.push({ x: e + 70, y: ey }, { x: e + 164, y: ey - 270, r: 30 }, { x: e + 164, y: ey - 270, r: 30 }, { x: e + 164, y: ey - 270, r: 30 }); L.kule = { x0: e + 22, x1: e + 192, alt: ey - 292, ust: ey - 966 };
  water(e - 260, e + 760, ey - 966, { inv: true, tower: true });
  b.flat(214).step(-960).flat(520);
  L.finale = { x: e + 430, y: ey - 960 };
  L.checkpoints.push({ x: e + 280, y: ey - 960, r: 40 });
  decor('goat', e + 470, ey - 960);
  b.flat(60).step(-10).flat(1400);
  L.end = b.x - 1300;
  L.pts = b.pts;
  // Günde beş kere gelen çağrı: yolun beş yerinde duyulur
  L.calls = [[L.marks.bridge2 + 760, 320], [L.marks.load1 - 250, 210], [L.marks.echo1 - 420, 300], [L.marks.wish1 - 460, 300], [L.marks.stairs - 240, 230]].map(([x, w]) => ({ x0: x, x1: x + w }));

  // Eski odaların ipuçları
  for (const [id, name, ...h] of [
    ['pool1', 'İlk su', 'Yüzmeyi bilmiyorsun. Suyu değil, nefesini tut.'], ['pool2', 'Ada', 'Karşıya tek nefeste varamazsan ortada soluklan.'],
    ['bridge1', 'Köprü', 'Köprü artık yok. Ama bir zamanlar vardı.', 'Taşlar bir bir yerine konuyor. Koşana yetişemezler.'], ['bridge2', 'Yarım köprü', 'Yarısı dünde, yarısı bugünde.', 'Ortadaki ayağın üstünde nefesini bırak.'],
    ['yard', 'Avlu', 'Su bir duvar olduğu kadar bir merdivendir.', 'Sandığı kuru avluda sağ duvara it, üstüne çık, sonra nefesini bırak.'],
    ['ball', 'Gülle', 'Ritmi nefesini tutmadan da duyabilirsin.', 'Gülle sana doğru yükselirken altından geç.'], ['ball2', 'Duvar', 'Kaçtığın ağırlık, tuttuğunda senin olabilir.', 'Gülleyi tut, ayağın dayanana kadar geri çek, bırak. Bıraktığın yerden öteye gelmez. Kıpırdama.'],
    ['sky', 'Işıklar', 'Her ışık seni bir yere kadar götürür. En büyüğü ne kadar götürür?', 'Güneşin yoluna çıkma. O da batsın. Karanlıkta kalan çizgi kimsenin ışığı değil.'],
    ['chase', 'Göl', 'Durma. Uzun boşlukta eskiden bir kalas vardı.', 'Sonunda kaçacak yer kalmayacak. Belki de kaçmak gerekmiyordur.'], ['lure', 'Çan', 'Sudaki, sese gider.', 'Çanı çal, tümseğe kadar tek nefeste koş, soluklan, devam et.'],
    ['lock', 'Savak', 'Su iki seviyede durabilir.', 'Sandığı kuru dipte sağ duvara it, üstüne çık, bırak, yükselince zincire zıpla.'], ['press', 'Tokmaklar', 'Bugün çamur var, geçmişte tokmak. Aradaki boşluklar güvenli.'],
    ['swim1', 'Kuru göl', 'Artık su geçmişte. Nefesini tutunca yüzersin.'], ['swim2', 'Derin yamaç', 'Tek nefes yetmez. Duvardaki rafta soluklan.'],
    ['loop', 'Dönen yol', 'Kaç kere aynı ağacın yanından geçtin?', 'Aradığın ileride değilse nerede olabilir?'], ['gece', 'Gece', 'Gördüğün her ışık, sen varınca sönüyor.', 'Karanlıkta koşma. Dur, eğil, bekle. Sonra gördüğünü unutmadan yürü.', 'Son boşlukta ayağa kalkarsan yol da söner.'], ['tower', 'Saat kulesi', 'Buradan yukarısı tek nefese sığmıyor. Suda yalnız değilsin.', 'Çırpınırsan uzaklaşır. Raftan suya gir, bütün tuşları bırak, yalnız nefesini tut.'],
    ['ev', 'Sıcak ev', 'Nefesini tutup duvarlara bak.', 'Gıcırdayan kirişin altında durma. Sağdaki kapıdan çık.'], ['alkis', 'Alkış', 'Alkış ne kadar uzarsa gölgen o kadar büyür.', 'Alkış kesilince sahneden sağa in ve koş. Uzaklaştıkça küçülür.'],
  ]) L.rooms.push({ x0: L.marks[id] - 200, id, name, h });
  // Bulmacanın bütün parçaları aynı karede görünsün diye kameranın geri çekildiği yerler
  const M = L.marks; L.views.push({ x0: M.ev + 150, x1: M.ev + 640, z: 0.92, dy: -34 }, { x0: M.sal + 420, x1: M.salR + 40, z: 0.84, dy: -10 }, { x0: M.yuz - 170, x1: M.yuzR + 120, z: 0.86, dy: -24 }, { x0: M.sinek + 60, x1: M.sinekR - 40, z: 0.7, dy: -34 }, { x0: M.tohum + 40, x1: M.tohumR, z: 0.74, dy: -52 }, { x0: M.alkis + 200, x1: M.alkis + 800, z: 0.86, dy: -6 }, { x0: M.mercy - 60, x1: M.mercy + 560, z: 0.82, dy: 26 }, { x0: M.deve + 220, x1: M.deveR - 60, z: 0.86, dy: -16 }, { x0: M.kursu + 120, x1: M.kursuR, z: 0.66, dy: -30 }, { x0: M.arzu + 100, x1: M.arzuR, z: 0.9, dy: 0 }, { x0: -5600, x1: -4000, z: 0.98, dy: 8 }, { x0: M.asans - 40, x1: M.asansR + 160, z: 0.74, dy: -36 }, { x0: M.yem - 20, x1: M.yemR, z: 0.76, dy: 0 }, { x0: M.winch - 60, x1: M.winchR + 40, z: 0.74, dy: -10 }, { x0: M.golge1 - 420, x1: M.golge1R + 20, z: 0.8, dy: -14 }, { x0: M.golge2 - 100, x1: M.golge2R, z: 0.74, dy: 0 }, { x0: M.golge3 - 60, x1: M.golge3R, z: 0.86, dy: 0 }, { x0: M.damla - 150, x1: M.damlaR + 60, z: 0.82, dy: -42 }, { x0: M.kapan - 20, x1: M.kapanR, z: 0.84, dy: 0 }, { x0: M.ladder - 20, x1: M.ladderR + 40, z: 0.76, dy: -60 }, { x0: M.climb1 + 20, x1: M.climb1R + 40, z: 0.86, dy: -34 }, { x0: M.swing1 - 60, x1: M.swing1R + 30, z: 0.84, dy: -6 }, { x0: M.swing2 - 60, x1: M.swing2R + 30, z: 0.78, dy: -6 }, { x0: M.esik - 40, x1: M.esikR + 20, z: 0.86, dy: 0 }, { x0: M.late - 40, x1: M.lateR + 10, z: 0.8, dy: 0 }, { x0: M.load2 + 120, x1: M.load2R + 20, z: 0.9, dy: 0 });
  // Yol boyunca kurulmuş sofralar: nereye varsa biri ondan önce hazırlamıştır
  L.sofralar = [[M.isle + 520, 'Burada da ekmek sıcak.'], [M.bridge2 + 800, 0], [M.gulleR + 105, 0], [M.lure + 1300, 'Yine benden önce kurulmuş.'], [M.echo1 + 250, 0], [M.echo2 + 330, 0], [M.swing2R + 70, 0], [M.wish1 + 60, 0], [M.ladderR + 170, 'Aç kaldığım hiçbir yer olmamış.'], [M.wish2 + 420, 0], [M.swim1R + 90, 0], [M.deepR + 210, 'Beni bekliyormuş.']].map(([x, text]) => ({ x, y: groundY(b.pts, x), text }));
  // Aslan: kuyuya gelmeden çok önce uzakta görünür, sen durunca o da durur
  L.uzakAslan = [M.bridge2 + 760, M.load2 - 200, M.golge1 - 230, M.gaflet + 60].map((x) => ({ x, y: groundY(b.pts, x) }));
  // Gölgenin uzaktan göründüğü yerler. Her bölümde biraz daha geç kaybolur
  L.izler = [[M.pool2 + 760, 260], [M.bridge2 + 900, 230], [M.load1 - 130, 200], [M.gaflet - 170, 170], [M.echo5 - 150, 140], [M.doubt1 - 150, 110], [M.ladderR + 100, 85], [M.self1 - 130, 60]].map(([x, near]) => ({ x, y: groundY(b.pts, x), near }));
  L.iklim = L.chapters.filter((q) => q.id < 10).map((q) => ({ x: q.x, th: q.th })).concat([{ x: L.deve.x0 - 200, th: 10 }, { x: L.marks.swim1 + 160, th: 4 }]);
  L.thoughts.push({ x: L.chapters.find((q) => q.id === 7).x - 520, text: 'Kendi kendine dönen hiçbir şey görmedim.' });
  L.rooms.sort((a, c) => a.x0 - c.x0);
  L.bells.sort((a, c) => a.x - c.x);
  L.checkpoints.sort((a, c) => a.x - c.x || c.y - a.y);
  // Kule içindeki kayıt noktaları tırmanış sırasıyla ilerler
  L.checkpoints.forEach((c, i) => { c.i = i; c.ch = L.chapters.filter((k) => k.x <= c.x + 1).length; });
  const tw = L.checkpoints.filter((c) => c.x >= e && c.x <= e + 300).sort((a, c) => c.y - a.y);
  const base = Math.min(...tw.map((c) => c.i));
  tw.forEach((c, i) => { c.i = base + i; });
  L.checkpoints.sort((a, c) => a.i - c.i);
  return L;
}

export function groundY(pts, x) {
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m][0] <= x) lo = m; else hi = m; }
  const [ax, ay] = pts[lo], [bx, by] = pts[hi];
  if (bx === ax) return by;
  return ay + (by - ay) * Math.max(0, Math.min(1, (x - ax) / (bx - ax)));
}
