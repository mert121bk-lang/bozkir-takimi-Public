
// ---- Oyun mantığı (ekrandan bağımsız) ----
// Eski harita ilk haritanın 2,25 katı genişlikte ve yüksekliktedir (OLD_W x OLD_H). Bölgeler, av alanları ve simgeler bu çarpanla uzaklaşır.
// Savaş Diyarı: eski haritanın doğusuna ve güneyine eklenen L biçimli yeni bölge (yüzölçümü toplam 2 kat). Eski koordinatlar değişmez.
const MAPK = 2.25, AREAK = 4.5;
const OLD_W = 11200 * MAPK, OLD_H = 8000 * MAPK;
const WORLD = { w: Math.round(OLD_W * Math.SQRT2), h: Math.round(OLD_H * Math.SQRT2) };
const WORLDK = AREAK * WORLD.w * WORLD.h / (OLD_W * OLD_H);   // bütün haritaya serpilen süslerin sayısı alanla büyür
const inWar = (x, y) => x > OLD_W || y > OLD_H;
// Şehir merkezi güvenli bölgedir: canavar giremez, içeride savaş olmaz
const TK = 1.35;                      // şehir büyüklüğü çarpanı
const TOWN = { x: 5600 * MAPK, y: 4000 * MAPK, r: Math.round(640 * TK) };
const TOWN_GATE_HALF = 105, TOWN_WALL_HALF = 17, TOWN_WALL_HEIGHT = 49;
const SPAWN = { x: TOWN.x, y: TOWN.y + 70 };
const WAR_PLAZA = { x: OLD_W + 3000, y: TOWN.y, r: 560 };
const RAID_GATE = { x: TOWN.x + 30, y: TOWN.y + TOWN.r + 235, r: 255 };
const WAR_BANNER = { x: WAR_PLAZA.x + 315, y: WAR_PLAZA.y - 45, r: 126 };       // Savaş Meydanı: düello yapacak oyuncular burada toplanır
// ---- Gök Yarığı: Savaş Diyarı'nın güneydoğu köşesinde, yalnız anahtarla girilen ve 110. seviyede Destan kasmak için meydan okuma haritası ----
const RIFT = { x0: 30000, y0: 20400, x1: 35580, y1: 25400 };
const RIFT_IN = { x: 30500, y: 22900 };
const inRift = (x, y, m = 0) => x > RIFT.x0 - m && x < RIFT.x1 + m && y > RIFT.y0 - m && y < RIFT.y1 + m;
const pvpWar = (x, y) => inWar(x, y) && !inRift(x, y);   // düello yalnız Yarık dışındaki Savaş Diyarı'nda olur
const SHOPS = {
  potion:   { name: 'İksirci', x: TOWN.x - 300 * TK, y: TOWN.y - 170 * TK },
  smith:    { name: 'Demirci', x: TOWN.x + 300 * TK, y: TOWN.y - 170 * TK },
  merchant: { name: 'Tüccar', x: TOWN.x - 300 * TK, y: TOWN.y + 230 * TK },
  depot:    { name: 'Depocu', x: TOWN.x, y: TOWN.y - 330 * TK }
};
const NPC_SERVICES = ['smith', 'merchant', 'depot', 'potion', 'inn'];
const SHOP_REACH = 90;                // dükkanı kullanmak için en fazla uzaklık
const MARKET = { x: TOWN.x + 295 * TK, y: TOWN.y + 225 * TK, r: Math.round(185 * TK) }; // oyuncuların tezgah kurduğu meydan
const ARENA = { x: TOWN.x + 1080 * MAPK, y: TOWN.y - 1080 * MAPK, r: 330 }; // bütün oyuncuların ortak bossu burada durur
// Dünya bossları sırayla, her biri kendi meydanında çıkar (bkz. WBOSSES). Meydanlar şehre göre uzaklaşır.
const ARENAS = [ARENA,
  { x: TOWN.x - 700 * MAPK,  y: TOWN.y - 2500 * MAPK, r: 330 },
  { x: TOWN.x + 2900 * MAPK, y: TOWN.y + 1250 * MAPK, r: 330 },
  { x: TOWN.x - 1800 * MAPK, y: TOWN.y + 3600 * MAPK, r: 330 },
  // Savaş Diyarı'ndaki üç dünya bossu meydanı (yalnız 91. seviyeden sonra girilir)
  { x: 32000, y: 4300, r: 360 }, { x: 32300, y: 14200, r: 360 }, { x: 29200, y: 22200, r: 420 },
  { x: 5250, y: 21800, r: 360 }, { x: 10400, y: 24100, r: 380 }];
const WAR_ARENA_GUARDS = {
  4: { title:'Kül Tahtı', kinds:['ifrit','drake','kristal'], glow:'#e89a64', rgb:'235,144,86', shade:'#694040' },
  5: { title:'Karanlık Kürsü', kinds:['hayalet','harpi','haydut'], glow:'#aaa3ed', rgb:'147,132,220', shade:'#433657' },
  6: { title:'Cehennem Çukuru', kinds:['ifrit','drake','hayalet'], glow:'#fd8974', rgb:'255,103,86', shade:'#72313c' },
  7: { title:'Kırık Mızrak Kalesi', kinds:['haydut','yeti','harpi'], glow:'#e3bc79', rgb:'220,173,101', shade:'#624f42' },
  8: { title:'Zümrüt Mahzen', kinds:['kristal','mantar','hayalet'], glow:'#8ed3ad', rgb:'116,207,161', shade:'#35534c' }
};
const WAR_SITE_BOSSES = [
  { arena:7, level:96, name:'Mızrak Mareşali', color:'#cf9564', art:5, skills:['alan','zirh'] },
  { arena:8, level:104, name:'Zümrüt Muhafızı', color:'#75bb93', art:1, skills:['alan','yenile'] }
];
const WAR_GUARD_RESPAWN = 6, WAR_SITE_RESPAWN = 120;
const MOB_LIMIT = TOWN.r + 60;        // canavarlar şehre bundan fazla yaklaşamaz
const TOWN_REGEN = 0.12;              // şehirde saniyede dolan can ve MP oranı
const RECALL_TIME = 6;                // Şehre dönüş süresi
const TRAVEL_TIME = 3;                // Savaş Diyarı ve zindan giriş süresi
const recallDuration = destination => destination ? TRAVEL_TIME : RECALL_TIME;
// Av bölgeleri, şehre uzaklığına göre güçlenir. Yakında kurt ve yaban domuzu; batıda orman ve haydut ovası,
// doğuda çöl, güneyde bataklık harabeleri, kuzeyde karlar; dört uçta Mantar Vadisi, Lanetli Topraklar,
// Lav Toprakları ve Ejder Vadisi vardır. Koordinatlar şehir merkezine göredir.
const zone = list => list.map(([x, y]) => [TOWN.x + x * MAPK, TOWN.y + y * MAPK]);
const GROUNDS = {
  kurt:    zone([[0, -1060], [0, 1060], [-1060, 0], [1060, 0], [-760, -760], [480, -960], [-760, 760], [760, 760]]),
  domuz:   zone([[-520, -1230], [1270, -400], [-1270, 470], [520, 1210], [-1270, -450]]),
  orumcek: zone([[-1750, -260], [-1750, 330], [-1500, -920], [-1500, 960], [-1000, 2200], [1000, 2300], [-1100, 2750], [1100, 2900]]),
  iskelet: zone([[-550, 1650], [550, 1650], [0, 1930], [1470, 1400], [0, 2640], [0, 3260]]),
  akrep:   zone([[1800, -300], [1800, 420], [2400, 40], [1880, -920], [3300, -420], [4200, 220], [3500, 860]]),
  golem:   zone([[-2500, -1650], [2500, -1650], [-2500, 1650], [2500, 1650]]),
  yeti:    zone([[-520, -1720], [520, -1720], [0, -1920], [-1330, -1660], [-1400, -3150], [0, -3050], [1500, -3220]]),
  haydut:  zone([[-3150, -640], [-3900, 0], [-3080, 520], [-4550, -520], [-4450, 720], [-3650, 1120]]),
  mantar:  zone([[-4600, -3000], [-3600, -2650], [-4350, -1950], [-2950, -3250], [-5000, -2480]]),
  hayalet: zone([[-4650, 2250], [-3550, 2250], [-4250, 3050], [-3000, 3250], [-2500, 2550]]),
  ifrit:   zone([[3350, -3050], [4500, -2850], [3800, -2250], [2850, -2450], [4750, -1950]]),
  drake:   zone([[3450, 2300], [4650, 2450], [3900, 3180], [2950, 2900], [4900, 3250]]),
  // Harita büyüyünce açılan boşluklara yeni türler yerleşti
  ayi:     zone([[1300,-2300],[3100,300],[2100,2600],[-2200,-2800],[2100,-2700],[-1800,2300],[-2500,0],[-2400,700]]),
  harpi:   zone([[4100,-1100],[4900,-700],[4700,1200],[-600,-3400],[-3400,-1700],[-4600,1500],[5000,500],[-4800,-1200]]),
  kaktus:  zone([[2400,900],[3300,-1500],[4400,1800],[3700,1500],[3000,-900],[2800,2200],[4700,-1400],[1700,2100],[1600,-1500]]),
  kristal: zone([[3000,3700],[5200,-3700],[-3700,-3700],[-1200,3700],[-5200,-3700],[-5200,3400],[1500,3700],[-2100,-3600]])
};
// Harita büyüyünce av alanları da seyrelir; komşu iki alanın ortasına yeni bir alan eklenir (golem kayalıkları hariç)
for (const key of Object.keys(GROUNDS)) {
  if (key === 'golem') continue;
  const list = GROUNDS[key], extra = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const [ax, ay] = list[i], [bx, by] = list[i + 1];
    if (Math.hypot(bx - ax, by - ay) > 2100 * MAPK / 1.5) continue;
    const x = (ax + bx) / 2, y = (ay + by) / 2;
    if (Math.hypot(x - TOWN.x, y - TOWN.y) < TOWN.r + 420 * MAPK / 1.5) continue;
    if (ARENAS.some(a => Math.hypot(a.x - x, a.y - y) < a.r + 500)) continue;
    if (list.some(([gx, gy]) => Math.hypot(gx - x, gy - y) < 330 * MAPK / 1.5)) continue;
    extra.push([x, y]);
  }
  list.push(...extra);
}
const GROUND_RADIUS = 220;
const WAR_KINDS = ['drake', 'kristal', 'ifrit', 'hayalet', 'harpi', 'mantar', 'haydut', 'yeti'];   // Savaş Diyarı'nın 8 türü
// Savaş Diyarı'na da güçlü türlerin av alanları yerleşir; Savaş Meydanı'nın çevresi boş kalır
{
  const kinds = WAR_KINDS;
  let n = 0;
  for (let y = 1700; y < WORLD.h - 900; y += 3300) for (let x = 1700; x < WORLD.w - 900; x += 3300) {
    if (!inWar(x, y) || inRift(x, y, 700) || Math.hypot(x - WAR_PLAZA.x, y - WAR_PLAZA.y) < WAR_PLAZA.r + 1100) continue;
    const gx = x + ((x / 3300) % 2 ? 380 : -380), gy = y + ((y / 3300) % 2 ? 260 : -260);
    if (ARENAS.some(a => Math.hypot(a.x - gx, a.y - gy) < a.r + 700)) continue;
    GROUNDS[kinds[n++ % kinds.length]].push([x + ((x / 3300) % 2 ? 380 : -380), y + ((y / 3300) % 2 ? 260 : -260)]);
  }
}
// Kadim Harabeler: Savaş Diyarı'nın güney şeridi (Yarık'ın batısı); sekiz türün av alanları burada sıralanır
const RUINS = { x0: 1800, x1: 28800, y0: 22100, y1: 25100 };
const inRuins = (x, y) => x > RUINS.x0 - 600 && x < RUINS.x1 + 600 && y > RUINS.y0 - 300 && y < RUINS.y1 + 300;
{
  let n = 0;
  for (let x = RUINS.x0; x <= RUINS.x1; x += 2700) for (const y of n % 2 ? [22900, 24500] : [23700]) {
    if (inRift(x, y, 700) || ARENAS.some(a => Math.hypot(a.x - x, a.y - y) < a.r + 700)) continue;
    GROUNDS[WAR_KINDS[n++ % WAR_KINDS.length]].push([x + (n % 3) * 90, y + (n % 2 ? 120 : -120)]);
  }
}
// ---- Seviye bölgeleri: 10 bölge (1-10, 11-20 ... 91-100). Eski harita şehirden uzaklığa göre 1-90 arası bölünür;
// bütün Savaş Diyarı 91-100 bölgesidir ve 91. seviyeden önce girilemez. Oradaki canavarlar o seviyededir, güçleri seviyeye göre ayarlanır.
const LEVEL_CAP = 110;                              // en yüksek seviye
const ZONE_SIZE = 10, ZONE_COUNT = 10, ZONE_MAX = ZONE_SIZE * ZONE_COUNT;
const WAR_LEVEL = 91;                               // Savaş Diyarı'na girmek için en düşük seviye
const ZONE_NEAR = 1500, ZONE_FAR = 15500;           // eski haritada şehre bu uzaklıkta seviye 1, bunda 90
const WAR_NEAR = 9000, WAR_FAR = 27500;             // Savaş Diyarı'nda 91 ile 110 arası
const ZONE_NAMES = ['Çayır Eteği', 'Bozkır İçi', 'Kervan Yolu', 'Kızıl Ovalar', 'Vahşi Topraklar', 'Yıkık Diyar', 'Kara Çorak', 'Kül Ovası', 'Kadim Vadiler', 'Dünyanın Ucu'];
const zoneLevel = (x, y) => {
  const d = Math.hypot(x - TOWN.x, y - TOWN.y);
  if (inWar(x, y)) return Math.min(LEVEL_CAP, WAR_LEVEL + Math.max(0, Math.floor((LEVEL_CAP - WAR_LEVEL + 1) * (d - WAR_NEAR) / (WAR_FAR - WAR_NEAR))));
  return Math.max(1, Math.min(WAR_LEVEL - 1, 1 + Math.floor(89 * (d - ZONE_NEAR) / (ZONE_FAR - ZONE_NEAR))));
};
const zoneOf = level => Math.max(0, Math.min(ZONE_COUNT - 1, Math.floor((level - 1) / ZONE_SIZE)));
const zoneRange = z => z === ZONE_COUNT - 1 ? [WAR_LEVEL, LEVEL_CAP] : [z * ZONE_SIZE + 1, (z + 1) * ZONE_SIZE];
const zoneEdge = z => ZONE_NEAR + (ZONE_FAR - ZONE_NEAR) * (z * ZONE_SIZE) / (WAR_LEVEL - 2);   // bölgenin başladığı uzaklık
const zoneText = z => `Bölge ${z + 1} · ${ZONE_NAMES[z]} (${zoneRange(z).join('-')})`;
// Her bölgede en az ZONE_SPOTS av alanı olsun: uzak bölgelerde boşluk kalmasın, uzaklaştıkça daha güçlü türler yerleşsin
const ZONE_SPOTS = 16;
const KIND_RANK = ['kurt', 'orumcek', 'domuz', 'iskelet', 'akrep', 'kaktus', 'golem', 'ayi', 'yeti', 'haydut', 'harpi', 'mantar', 'hayalet', 'ifrit', 'kristal', 'drake'];
{
  let seed = 20251;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const all = () => Object.values(GROUNDS).flat();
  for (let z = 1; z < ZONE_COUNT; z++) {
    const war = z === ZONE_COUNT - 1, lo = zoneEdge(z) + 250, hi = z + 1 < ZONE_COUNT - 1 ? zoneEdge(z + 1) - 250 : ZONE_FAR - 100, want = war ? 3 * ZONE_SPOTS : ZONE_SPOTS;
    const have = () => all().filter(([x, y]) => zoneOf(zoneLevel(x, y)) === z).length;
    const centre = Math.round(z * (KIND_RANK.length - 1) / (ZONE_COUNT - 1));
    for (let tries = 0; tries < 9000 && have() < want; tries++) {
      const a = rnd() * Math.PI * 2, d = lo + rnd() * (hi - lo);
      const x = war ? 300 + rnd() * (WORLD.w - 600) : TOWN.x + Math.cos(a) * d, y = war ? 300 + rnd() * (WORLD.h - 600) : TOWN.y + Math.sin(a) * d;
      if (inWar(x, y) !== war) continue;
      if (x < 300 || y < 300 || x > WORLD.w - 300 || y > WORLD.h - 300) continue;
      if (inRift(x, y, 700) || ARENAS.some(r => Math.hypot(r.x - x, r.y - y) < r.r + 700) || Math.hypot(x - WAR_PLAZA.x, y - WAR_PLAZA.y) < WAR_PLAZA.r + 1100) continue;
      if (all().some(([gx, gy]) => Math.hypot(gx - x, gy - y) < 700)) continue;
      const kind = war ? WAR_KINDS[Math.floor(rnd() * WAR_KINDS.length)] : KIND_RANK[Math.max(0, Math.min(KIND_RANK.length - 1, centre + Math.round((rnd() - 0.5) * 6)))];
      GROUNDS[kind].push([x, y]);
    }
  }
}
const CALM_SPEED = 1.25;              // kimse savaşmıyorken takım bu kadar hızlı yürür
const MAX_PARTY = 1;
// Canavar sayısı: 1. seviyede 2000, her seviyede 40 fazlası, en fazla 3600
const MOB_BASE = 2000, MOB_PER_LEVEL = 40, MOB_MAX = 3600;
const MOB_WANDER = 130, MOB_TOUCH = 62;   // gezinti yarıçapı; yanından geçene vurma menzili
// Haritaya canavar eklenirken izlenen sıra: her turda her bölgeden birer av alanı, böylece 10 bölge de dengeli dolar
const SPOT_SEQ = (() => {
  const zones = Array.from({ length: ZONE_COUNT }, () => []);
  for (const [kind, list] of Object.entries(GROUNDS)) for (const [x, y] of list) zones[zoneOf(zoneLevel(x, y))].push({ kind, x, y });
  const rounds = Math.max(...zones.map(l => l.length));
  return Array.from({ length: rounds }, (_, r) => zones.filter(l => l.length).map(l => l[r % l.length])).flat();
})();
const MOB_CYCLE = SPOT_SEQ.map(spot => spot.kind);   // yalnızca testler için
// Savaş Diyarı'nın 10 bossu: 91. seviyeden 100'e her seviyenin kendi bossu sahada durur, ölünce bir süre sonra yeniden doğar
const WAR_BOSS_RESPAWN = 300, WAR_XP = 1.3;      // Savaş Diyarı'nda deneyim %30 fazla
const WAR_BOSS_SPOTS = (() => {
  const grounds = Object.values(GROUNDS).flat(), picks = [];
  const edge = (x, y) => x > OLD_W && y > OLD_H ? Math.hypot(x - OLD_W, y - OLD_H) : x > OLD_W ? x - OLD_W : y - OLD_H;   // eski haritanın sınırına uzaklık
  const ok = (x, y) => inWar(x, y) && !inRift(x, y, 700) && edge(x, y) > 900 && x > 300 && y > 300 && x < WORLD.w - 300 && y < WORLD.h - 300 && Math.hypot(x - WAR_PLAZA.x, y - WAR_PLAZA.y) > WAR_PLAZA.r + 1300
    && ARENAS.every(a => Math.hypot(a.x - x, a.y - y) > a.r + 900) && grounds.every(([gx, gy]) => Math.hypot(gx - x, gy - y) > 650);
  const cand = [];
  for (let y = 600; y < WORLD.h - 500; y += 450) for (let x = OLD_W - 300; x < WORLD.w - 500; x += 450) if (ok(x, y)) cand.push([x, y]);
  picks.push(cand[Math.floor(cand.length / 2)]);
  while (picks.length < 10) {
    let best = null, bd = -1;
    for (const c of cand) { const d = Math.min(...picks.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))); if (d > bd) { bd = d; best = c; } }
    picks.push(best);
  }
  return picks;
})();
const mobCount = level => Math.min(MOB_MAX, MOB_BASE + MOB_PER_LEVEL * (level - 1));
const ROLES = {
  savasci:  { name: 'Savaşçı',   color: '#d9765b', hp: 300, mp: 70,  dmg: 14, range: 48,  rate: 0.85, speed: 175, skill: 'Ağır Darbe', fx: '#ff9d7a',
    info: 'Çok canlı yakın dövüşçü. Kalkanıyla savunur, sersemletir, alanı temizler.' },
  suikastci: { name: 'Suikastçı', color: '#8f7ae0', hp: 200, mp: 80,  dmg: 11, range: 44,  rate: 0.5,  speed: 200, skill: 'Gölge Darbesi', fx: '#c7b3ff',
    info: 'Çok hızlı ve ölümcül, ama kırılgan. Kritik vuruşlar, zehir ve ani darbeler.' },
  okcu:     { name: 'Okçu',      color: '#6bb5d8', hp: 190, mp: 90,  dmg: 13, range: 190, rate: 0.9,  speed: 180, skill: 'Delici Ok', fx: '#beebff',
    info: 'Uzaktan vurur. Keskin atışlar, tuzaklar ve ok yağmuru.' },
  buyucu:   { name: 'Büyücü',    color: '#6f8cff', hp: 200, mp: 160, dmg: 16, range: 175, rate: 1.1,  speed: 175, skill: 'Büyü Okları', fx: '#9fb8ff',
    info: 'Çok MP’si var. Ateş, buz ve yıldırımla alan hasarı verir.' },
  sifaci:   { name: 'Şifacı',    color: '#c9a0e8', hp: 240, mp: 150, dmg: 14, heal: 34, range: 165, rate: 1.0, speed: 175, skill: 'Kutsal Ok', fx: '#fff0b0',
    info: 'Kendini iyileştirir, kalkan kurar, kutsal ışıkla vurur. Zor ölür.' },
  mizrakli: { name: 'Mızraklı',  color: '#d4a24a', hp: 260, mp: 80,  dmg: 15, range: 74,  rate: 0.8,  speed: 180, skill: 'Delici Hamle', fx: '#ffe0a0',
    info: 'Uzun menzilli yakın dövüşçü. Hızlı atılır, mızrağıyla kalabalığı deler, takıma sancak nara atar.' },
  kam:      { name: 'Kam',       color: '#a8d86a', hp: 220, mp: 130, dmg: 13, range: 160, rate: 0.95, speed: 175, skill: 'Ruh Oku', fx: '#c8f08a',
    info: 'Bozkırın şamanı. Zehirli ruhlar salar, totem diker, davuluyla takımı hızlandırır ve iyileştirir.' }
};
const CLASS_ORDER = ['savasci', 'suikastci', 'okcu', 'buyucu', 'sifaci', 'mizrakli', 'kam'];
const GENDERS = { m: 'Erkek', f: 'Kadın' };

// Stat sistemi: her seviyede karakter başına 3 puan
const POINTS_PER_LEVEL = 3, SKILL_COST = 20, SKILL_COOLDOWN = 5, HEAL_COST = 8;
const STATS = [
  { key: 'str', name: 'Güç (STR)',  info: 'Fiziksel hasar +%3' },
  { key: 'dex', name: 'Çeviklik (DEX)', info: 'Kritik şansı +%0,6, saldırı hızı +%0,5, fiziksel hasar +%2' },
  { key: 'int', name: 'Zeka (INT)', info: 'MP yenilenmesi +%8, büyü hasarı +%3' },
  { key: 'mag', name: 'Büyü (MAG)', info: 'Yetenek ve iyileştirme gücü +%5' },
  { key: 'hp',  name: 'Can (HP)',   info: 'En yüksek can +%4' },
  { key: 'mp',  name: 'Mana (MP)',  info: 'En yüksek MP +10' }
];
// "Önerilen dağıt" bu sırayı tekrar ederek puan verir
const PLAN = {
  savasci:   ['hp', 'str', 'hp', 'str', 'mag', 'hp'],
  suikastci: ['dex', 'dex', 'mag', 'dex', 'hp', 'mag'],
  okcu:      ['dex', 'dex', 'mag', 'dex', 'mag', 'hp'],
  buyucu:    ['int', 'mag', 'int', 'mp', 'mag', 'hp'],
  sifaci:    ['mag', 'hp', 'int', 'mag', 'mp', 'hp'],
  mizrakli:  ['str', 'hp', 'dex', 'str', 'hp', 'mag'],
  kam:       ['mag', 'int', 'mag', 'hp', 'mp', 'mag']
};
// color: vuruşta saçılan parçaların ve küçük haritadaki noktanın rengi
const KINDS = {
  kurt:    { name: 'Bozkır Kurdu',   hp: 150, dmg: 7,  speed: 105, xp: 25, size: 15, color: '#b3a9bb' },
  orumcek: { name: 'Zehirli Örümcek', hp: 170, dmg: 7,  speed: 115, xp: 28, size: 16, color: '#b6f05a', rate: 1.1 },
  iskelet: { name: 'İskelet Savaşçı', hp: 240, dmg: 10, speed: 85,  xp: 40, size: 17, color: '#ece4cb' },
  akrep:   { name: 'Çöl Akrebi',     hp: 260, dmg: 11, speed: 95,  xp: 44, size: 19, color: '#ffa94d' },
  golem:   { name: 'Taş Golem',      hp: 320, dmg: 12, speed: 70,  xp: 55, size: 21, color: '#b5a690' },
  yeti:    { name: 'Buz Devi',       hp: 400, dmg: 14, speed: 75,  xp: 68, size: 24, color: '#bfe9ff' },
  domuz:   { name: 'Yaban Domuzu',   hp: 190, dmg: 8,  speed: 125, xp: 31, size: 18, color: '#b98a62' },
  haydut:  { name: 'Bozkır Haydutu', hp: 480, dmg: 15, speed: 115, xp: 84, size: 17, color: '#e0ad66', rate: 1.1 },
  mantar:  { name: 'Zehir Mantarı',  hp: 580, dmg: 16, speed: 70,  xp: 98, size: 21, color: '#d49aff' },
  hayalet: { name: 'Gezgin Hayalet', hp: 600, dmg: 17, speed: 100, xp: 106, size: 18, color: '#a8f0ff', rate: 1.5, reach: 150 },
  ifrit:   { name: 'Lav İfriti',     hp: 760, dmg: 20, speed: 95,  xp: 132, size: 20, color: '#ff8a33', rate: 1.5, reach: 130 },
  drake:   { name: 'Vadi Ejderi',    hp: 980, dmg: 24, speed: 90,  xp: 172, size: 26, color: '#ee6a46' },
  kaktus:  { name: 'Dikenli Kaktüs', hp: 300, dmg: 12, speed: 60,  xp: 50,  size: 20, color: '#7fd16a' },
  ayi:     { name: 'Kara Ayı',       hp: 380, dmg: 14, speed: 85,  xp: 62,  size: 23, color: '#8a6a52' },
  harpi:   { name: 'Kaya Harpisi',   hp: 540, dmg: 16, speed: 125, xp: 94,  size: 19, color: '#d6b88a', rate: 1.2 },
  kristal: { name: 'Kristal Nöbetçi', hp: 900, dmg: 22, speed: 80, xp: 150, size: 24, color: '#7fe0ff', rate: 1.4, reach: 120 }
};

// Her seviyenin kendi bossu. 10. seviyeden sonra liste daha güçlü "Kadim" halleriyle devam eder.
const BOSSES = [
  { name: 'Alfa Kurt',        color: '#8d8a99', spikes: 5,  skills: ['ofke'],    info: 'Canı azalınca daha sık vurur' },
  { name: 'Taş Dev',          color: '#a89a85', spikes: 4,  skills: ['alan'],    info: 'Çevresindeki herkese darbe indirir' },
  { name: 'Bataklık Cadısı',  color: '#4f9a72', spikes: 7,  skills: [],          info: 'Uzaktan vurur', reach: 170 },
  { name: 'Kan Yarasası',     color: '#a8354a', spikes: 3,  skills: ['emme'],    info: 'Vurdukça can kazanır' },
  { name: 'Demir Kabuk',      color: '#56788c', spikes: 8,  skills: ['zirh'],    info: 'Zırhı aldığı hasarı azaltır' },
  { name: 'Rüzgar Parsı',     color: '#d8cfae', spikes: 6,  skills: [],          info: 'Çok hızlı koşar ve sık vurur', speed: 175, rate: 0.75, dmgK: 0.65 },
  { name: 'Kök Ana',          color: '#7a5a34', spikes: 11, skills: ['yenile'],  info: 'Savaşırken canı yenilenir' },
  { name: 'Gölge Avcı',       color: '#3b3157', spikes: 9,  skills: ['avci'],    info: 'Yakındaki en yaralı üyeyi hedefler', dmgK: 0.8 },
  { name: 'Kor Ejderi',       color: '#d95a2b', spikes: 10, skills: ['alan'],    info: 'Uzaktan ateş patlaması atar', reach: 160 },
  { name: 'Bozkır Hanı',      color: '#5b1f2a', spikes: 12, skills: ['alan', 'ofke', 'zirh'], info: 'Zırhlıdır, alan darbesi vurur ve öfkelenir', dmgK: 0.85 }
];

function bossStats(level) {
  const base = BOSSES[(level - 1) % BOSSES.length];
  const tier = Math.floor((level - 1) / BOSSES.length);
  return {
    ...base,
    name: (tier ? 'Kadim ' : '') + base.name + (tier > 1 ? ' ' + tier : ''),
    // 10. seviyeden sonra takım skill kazandığı için bosslar da ek güç alır
    hp: Math.round((600 + 220 * (level - 1)) * (1 + 0.07 * Math.max(0, level - 9))),
    dmg: Math.round((27 + 2.4 * (level - 1)) * (1 + 0.015 * Math.max(0, level - 9)) * (base.dmgK || 1)),
    speed: base.speed || 95,
    xp: Math.round((100 + 60 * (level - 1)) * 0.2),
    size: 28
  };
}

// Seviye başına canavar gücü: can +%10, vuruş +%8; deneyim, o seviyenin deneyim çubuğuna oranlanır
const scaledKinds = new Map();
function scaledKind(kind, lv) {
  const key = kind + ':' + lv;
  let s = scaledKinds.get(key);
  if (!s) {
    const k = KINDS[kind], f = lv - 1;
    s = { ...k, lv, hp: Math.round(k.hp * (1 + 0.1 * f)), dmg: Math.max(k.dmg, Math.round(k.dmg * (1 + 0.08 * f))),
      xp: Math.max(k.xp, Math.round((100 + 60 * f) * (0.12 + 0.2 * k.xp / 172))) };
    scaledKinds.set(key, s);
  }
  return s;
}
const kindOf = mob => mob.boss ? mob.stats : mob.k || KINDS[mob.kind];
const ALPHA_WIND = 1.45, ALPHA_RADIUS = 78, ALPHA_GOLD = 150, ALPHA_ORE = 4;
const isFirstAlpha = mob => mob.boss === 1 && !mob.world && !mob.war && !mob.rift && !mob.uniq && !mob.raid;
const SLAM_WIND = 0.9;   // boss alan vuruşunun uyarı süresi
const hasSkill = (mob, skill) => !!mob.boss && mob.stats.skills.includes(skill);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Seviyenin kendiliğinden verdiği güç küçüktür, asıl gelişim stat puanlarından gelir
const power = g => 1 + 0.04 * (g.level - 1);
const total = (m, key) => m.stats[key] + gear(m, key); // dağıtılan puan + eşya
const SPIRIT_NAME = 'Gölge Uyanışı', SPIRIT_MAX = 10;
const SPIRIT_RENT = { 7:250, 15:500, 30:1000 };
const SPIRIT_DAY = 86400000, SPIRIT_MAX_LIFE = 30 * SPIRIT_DAY;
const SPIRIT_ACTIVE = 60000, SPIRIT_COOLDOWN = 60000;
const spiritOwned = (g, now = Date.now()) => (g.spirit?.expiresAt || 0) > now;
const spiritEquipped = (g, now = Date.now()) => spiritOwned(g, now) && g.spirit.equipped === true;
const spiritActive = (g, now = Date.now()) => spiritEquipped(g, now) && (g.spirit?.activeUntil || 0) > now;
const spiritPlus = g => g.spirit?.plus || 0;
const spiritUpgradeCost = g => 100 * (spiritPlus(g) + 1);
function buySpirit(g, days, now = Date.now()) {
  if (!Object.hasOwn(SPIRIT_RENT, days) || spiritOwned(g, now) || g.gems < SPIRIT_RENT[days]) return false;
  changeStats(g, g.members[0], () => {
    g.gems -= SPIRIT_RENT[days];
    g.spirit = { expiresAt:now + days * SPIRIT_DAY, activeUntil:0, readyAt:g.spirit?.readyAt || 0, plus:0, equipped:false, quick:false };
  });
  return true;
}
function setSpiritEquipped(g, equipped, now = Date.now()) {
  const h = g.members[0];
  if (h.down || !spiritOwned(g, now) || g.spirit.equipped === equipped) return false;
  changeStats(g, h, () => {
    g.spirit.equipped = equipped;
    if (!equipped) g.spirit.activeUntil = 0;
  });
  return true;
}
function upgradeSpirit(g, now = Date.now()) {
  if (serviceAt(g) !== 'smith' || !spiritOwned(g, now) || spiritPlus(g) >= SPIRIT_MAX || g.gold < spiritUpgradeCost(g)) return false;
  changeStats(g, g.members[0], () => { g.gold -= spiritUpgradeCost(g); g.spirit.plus++; });
  return true;
}
function awakenSpirit(g, now = Date.now()) {
  const h = g.members[0];
  if (h.down || !spiritEquipped(g, now) || spiritActive(g, now) || g.spirit.readyAt > now) return false;
  g.spirit.activeUntil = Math.min(g.spirit.expiresAt, now + SPIRIT_ACTIVE);
  g.spirit.readyAt = g.spirit.activeUntil + SPIRIT_COOLDOWN;
  g.mounted = false;
  g.fx.push({type:'shadow-awaken',x:h.x,y:h.y,t:1.35},{type:'banner',text:SPIRIT_NAME,size:24,color:'#c3b8ff',t:2});
  return true;
}
const spiritVital = (g,m) => m === g.members[0] && spiritEquipped(g) ? 1 + (15 + spiritPlus(g)) / 100 : 1;
const spiritPower = (g,m) => m === g.members[0] && spiritActive(g) ? (35 + 2 * spiritPlus(g)) / 100 : 0;
const spiritAbsorb = (g,m) => m === g.members[0] && spiritActive(g) ? (35 + spiritPlus(g)) / 100 : 0;
function bindSpirit(g) {
  if (!spiritEquipped(g) || g.spirit.quick) return false;
  g.spirit.quick = true;
  return true;
}
const maxHp = (g, m) => m.remote ? 1 : Math.round((ROLES[m.role].hp * power(g) * (1 + 0.04 * m.stats.hp) * (1 + attr(m, 'hp') / 100) + gear(m, 'hp')) * spiritVital(g,m));
const maxMp = (g, m) => Math.round(((ROLES[m.role].mp + 4 * (g.level - 1) + 10 * m.stats.mp) * (1 + attr(m, 'mp') / 100) + gear(m, 'mp')) * spiritVital(g,m));
const weaponPower = (g, m) => ROLES[m.role].dmg * power(g) + gear(m, 'atk');
const attackPower = (g, m) => weaponPower(g, m) * (1 + 0.03 * total(m, 'str') + 0.02 * total(m, 'dex')) * (1 + perk(g, m, 'atkp')) * (1 + spiritPower(g,m)) * (zerkOn(g) ? ZERK_POWER : 1);
const skillBonus = (g, m) => weaponPower(g, m) * 1.2 * (1 + 0.05 * total(m, 'mag') + 0.03 * total(m, 'int')) * (1 + perk(g, m, 'magp')) * (1 + spiritPower(g,m));
const healPower = (g, m) => (ROLES[m.role].heal * power(g) + gear(m, 'heal')) * (1 + 0.05 * total(m, 'mag')) * (1 + perk(g, m, 'magp'));
const mpRegen = (g, m) => (4 + 0.25 * (g.level - 1)) * (1 + 0.08 * total(m, 'int'));
const spentPoints = m => STATS.reduce((sum, s) => sum + m.stats[s.key], 0);
// 91'den sonra her seviye bir öncekinden belirgin biçimde pahalı; 110'da deneyim dolmaz
// ---- Başarımlar: bir kez kazanılır, küçük elmas ödülü verir ----
// ---- Destan seviyesi: 110'dan sonra kazanılan deneyim Destan puanına döner; her Destan seviyesi kalıcı güç verir ----
const PAR_MAX = 100;
const parNeed = p => Math.round(xpNeedAt(LEVEL_CAP) * 4 * (1 + 0.1 * p));
const parPerk = (g, key) => (key === 'atkp' || key === 'magp') ? g.par * 0.4 : key === 'def' ? g.par * 0.3 : 0;
// Son seviyeden sonra her Destan seviyesi stat puanı verir (Destan 100'e kadar); sonrasında ne seviye ne puan birikir
function rewardPar(g) {
  let n = 0;
  while ((g.parGiven || 0) < g.par) { g.parGiven = (g.parGiven || 0) + 1; n++; }
  if (!n) return 0;
  g.members.forEach(m => { m.points += POINTS_PER_LEVEL * n; if (g.autoPoints) spendRecommended(g, m); });
  return n;
}
function capXp(g) {
  if (g.level < LEVEL_CAP) return;
  g.parXp += g.xp; g.xp = 0;
  while (g.par < PAR_MAX && g.parXp >= parNeed(g.par)) {
    g.parXp -= parNeed(g.par); g.par++;
    rewardPar(g);
    g.fx.push({ type: 'levelup', t: 1.5 }, { type: 'banner', text: `Destan seviyesi ${g.par} · +${POINTS_PER_LEVEL} stat puanı`, color: '#ffd873', size: 28, t: 2.4 });
  }
  if (g.par >= PAR_MAX) g.parXp = 0;
}
// ---- Evcil bağı: takılı yoldaşla kesilen her 100 canavar bağ seviyesini (en çok 10) artırır; binek bonusu seviye başına %10 büyür ----
let BOND = {};
const bondLv = n => Math.min(10, Math.floor((n || 0) / 100));
// ---- Şenlikler: belirli tarihlerde deneyim ve altın artar ----
const EVENTS = [
  { name: 'Kış Şenliği', from: [11, 15], to: [0, 5], xp: 1.25, gold: 1.25 },
  { name: 'Bahar Şenliği', from: [2, 18], to: [2, 25], xp: 1.25, gold: 1.25 },
  { name: 'Hasat Şenliği', from: [8, 20], to: [9, 5], xp: 1.25, gold: 1.25 }
];
// Tarihli şenlik yoksa her hafta dönüşümlü bir etkinlik vardır (pazartesi başlar)
const WEEK_EVENTS = [
  { name: 'Altın Haftası', gold: 1.5, info: 'altın +%50' },
  { name: 'Tecrübe Haftası', xp: 1.4, info: 'deneyim +%40' },
  { name: 'Av Haftası', xp: 1.2, gold: 1.2, info: 'deneyim ve altın +%20' },
  { name: 'Bereket Haftası', xp: 1.15, gold: 1.35, info: 'altın +%35, deneyim +%15' }
];
const eventInfo = e => e.info || 'deneyim ve altın +%25';
function eventNow(d = new Date()) {
  const v = d.getMonth() * 100 + d.getDate();
  for (const e of EVENTS) { const a = e.from[0] * 100 + e.from[1], b = e.to[0] * 100 + e.to[1]; if (a <= b ? v >= a && v <= b : v >= a || v <= b) return e; }
  return WEEK_EVENTS[dayHash('E' + weekKey(d)) % WEEK_EVENTS.length];
}
const eventMult = (key, d) => eventNow(d)?.[key] || 1;
const colCount = (g, slot) => { const it = COSMETICS[slot].items; return Object.keys(it).filter(k => g.wardrobe.includes(slot + ':' + k)).length >= Object.keys(it).length ? 1 : 0; };
const ACH = [
  { key: 'wkb1', name: 'Efendi Avcısı', info: 'Haftanın Efendisini yen', need: 1, gems: 5, val: g => g.stat.wkBoss || 0 },
  { key: 'rush10', name: 'Boss Rush Ustası', info: 'Boss Rush’ta 10. bossa ulaş', need: 10, gems: 4, val: g => g.stat.rushBest || 0 },
  { key: 'hiz10', name: 'Hız Kâşifi', info: 'Hız Kulesi’nde 10. kata ulaş', need: 10, gems: 4, val: g => g.stat.hizBest || 0 },
  { key: 'col_outfit', name: 'Kıyafet Koleksiyoncusu', info: 'Mağazadaki bütün kıyafetlere aynı anda sahip ol', need: 1, gems: 25, val: g => colCount(g, 'outfit') },
  { key: 'col_wings', name: 'Kanat Koleksiyoncusu', info: 'Bütün kanatlara aynı anda sahip ol', need: 1, gems: 25, val: g => colCount(g, 'wings') },
  { key: 'col_pet', name: 'Yoldaş Koleksiyoncusu', info: 'Bütün yoldaşlara aynı anda sahip ol', need: 1, gems: 25, val: g => colCount(g, 'pet') },
  { key: 'col_aura', name: 'Hale Koleksiyoncusu', info: 'Bütün haleler aynı anda sahip ol', need: 1, gems: 25, val: g => colCount(g, 'aura') },
  { key: 'k100', name: 'Çırak Avcı', info: '100 canavar kes', need: 100, gems: 1, val: g => g.kills },
  { key: 'k1000', name: 'Deneyimli Avcı', info: '1.000 canavar kes', need: 1000, gems: 1, val: g => g.kills },
  { key: 'k10000', name: 'Bozkırın Kâbusu', info: '10.000 canavar kes', need: 10000, gems: 4, val: g => g.kills },
  { key: 'l30', name: 'Yola Çıktın', info: '30. seviyeye ulaş', need: 30, gems: 1, val: g => g.level },
  { key: 'l60', name: 'Yolun Yarısı', info: '60. seviyeye ulaş', need: 60, gems: 2, val: g => g.level },
  { key: 'l90', name: 'Savaş Diyarı’na Hazır', info: '90. seviyeye ulaş', need: 90, gems: 3, val: g => g.level },
  { key: 'b25', name: 'Kurt Dostu', info: '25 boss kes (ödül: Gri Kurt bineği)', need: 25, gems: 2, pet: 'kurt', val: g => g.stat.bosses },
  { key: 'p10', name: 'Destan Yolcusu', info: 'Destan seviyesi 10 (ödül: Tulpar bineği)', need: 10, gems: 5, pet: 'tulpar', val: g => g.par },
  { key: 'r1', name: 'Yarık Gezgini', info: 'Gök Yarığı’nın bir bossunu yen', need: 1, gems: 4, val: g => g.stat.rift },
  { key: 'r10', name: 'Yarık Efendisi', info: 'Gök Yarığı’nın bossunu 10 kez yen', need: 10, gems: 12, val: g => g.stat.rift },
  { key: 'rs10', name: 'Yarık Kuşatıcı', info: '10 Yarık seti parçası kazan (ödül: Yarık Tulparı bineği)', need: 10, gems: 25, pet: 'yarikat', val: g => g.stat.riftSet },
  { key: 'tw10', name: 'Kule Tırmanıcı', info: 'Sonsuz Kule’de 10. kata çık', need: 10, gems: 5, val: g => g.stat.towerBest },
  { key: 'tw30', name: 'Kule Hâkimi', info: 'Sonsuz Kule’de 30. kata çık', need: 30, gems: 15, val: g => g.stat.towerBest },
  { key: 'l110', name: 'Zirve', info: '110. seviyeye ulaş', need: 110, gems: 7, val: g => g.level },
  { key: 'b1', name: 'İlk Boss', info: 'Bir boss kes', need: 1, gems: 1, val: g => g.stat.bosses },
  { key: 'b25', name: 'Boss Avcısı', info: '25 boss kes', need: 25, gems: 2, val: g => g.stat.bosses },
  { key: 'war1', name: 'Savaş Diyarı Avcısı', info: 'Savaş Diyarı’nda bir boss kes', need: 1, gems: 2, val: g => g.stat.war },
  { key: 'wb1', name: 'Dünya Bossu Avcısı', info: 'Bir dünya bossunu kes', need: 1, gems: 3, val: g => g.stat.world },
  { key: 'q1', name: 'Çalışkan', info: 'Bir günün tüm görevlerini tamamla', need: 1, gems: 1, val: g => g.stat.questAll },
  { key: 'q7', name: 'Kararlı', info: '7 günün tüm görevlerini tamamla', need: 7, gems: 4, val: g => g.stat.questAll },
  { key: 'h100', name: 'Onurlu', info: '100 onur biriktir', need: 100, gems: 1, val: g => g.pvp.honor },
  { key: 'h1000', name: 'Onur Sahibi', info: '1.000 onur biriktir', need: 1000, gems: 3, val: g => g.pvp.honor },
  { key: 'g1m', name: 'Zengin', info: '1.000.000 altına ulaş', need: 1e6, gems: 1, val: g => g.gold },
  { key: 'dforge1', name: 'Kor Yüreği Avcısı', info: 'Kızıl Ocak’ta Kor Yüreği’ni yen', need: 1, gems: 3, val: g => g.stat.forgeClears || 0 },
  { key: 'dfrost1', name: 'Ayazın Sonu', info: 'Ayaz Mabedi’nde Kadim Muhafız’ı yen', need: 1, gems: 5, val: g => g.stat.frostClears || 0 },
  { key: 'dboth1', name: 'İki Zindanın Fatihi', info: 'İki yeni zindanı da tamamla', need: 1, gems: 8, val: g => Math.min(g.stat.forgeClears || 0, g.stat.frostClears || 0) },
  { key: 'dforge5', name: 'Kızıl Ocak Ustası', info: 'Kızıl Ocak’ı 5 kez tamamla', need: 5, gems: 8, val: g => g.stat.forgeClears || 0 },
  { key: 'dfrost5', name: 'Ayaz Mabedi Ustası', info: 'Ayaz Mabedi’ni 5 kez tamamla', need: 5, gems: 10, val: g => g.stat.frostClears || 0 }
];
function checkAch(g) {
  for (const a of ACH) {
    if (g.ach[a.key] || a.val(g) < a.need) continue;
    g.ach[a.key] = true; g.gems += a.gems;
    if (a.pet && !g.wardrobe.includes('pet:' + a.pet)) { g.wardrobe.push('pet:' + a.pet); g.wardExp['pet:' + a.pet] = 0; }
    g.fx.push({ type: 'banner', text: `Başarım: ${a.name} (+${a.gems} elmas)`, color: '#e9c8ff', size: 22, t: 3 });
  }
}
// ---- Günlük görevler: her gün (yerel saate göre) yenilenen 3 görev ve hepsi bitince ek ödül ----
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const QUESTS = [
  { key: 'kes', name: 'Canavar avı', need: 30, on: 'kill', info: 'Canavar kes', reward: g => ({ gold: 120 * (g.level + 5) }) },
  { key: 'boss', name: 'Boss avcısı', need: 1, on: 'boss', info: 'Bir boss kes', reward: () => ({ gems: 1, ores: 3 }) },
  { key: 'buyuk', name: 'Büyük av', need: 100, on: 'kill', info: 'Canavar kes', reward: () => ({ xpPct: 0.2, ores: 2 }) },
  { key: 'takim', name: 'Takımla av', need: 40, on: 'party', info: 'Takım arkadaşının yanında canavar kes', optional: true, reward: () => ({ gems: 1, ores: 2 }) }
];
const QUEST_BONUS = { gems: 2, talismans: 1 };
const rewardText = r => [r.gold && `${r.gold} altın`, r.gems && `${r.gems} elmas`, r.ores && `${r.ores} Güç Cevheri`, r.talismans && `${r.talismans} Koruma Tılsımı`, r.xpPct && `seviye ilerlemesinin %${Math.round(r.xpPct * 100)}'i`].filter(Boolean).join(', ');
function ensureQuest(g, today = dayKey()) {
  if (!g.quest || g.quest.day !== today) g.quest = { day: today, prog: QUESTS.map(() => 0), claimed: QUESTS.map(() => false), bonus: false };
  return g.quest;
}
const questDone = (g, i) => ensureQuest(g).prog[i] >= QUESTS[i].need;
function questKill(g, boss) {
  const q = ensureQuest(g);
  QUESTS.forEach((d, i) => {
    if (q.prog[i] >= d.need || (d.on === 'boss' && !boss) || (d.on === 'party' && !(g.partyNear > 0))) return;
    q.prog[i]++;
    if (q.prog[i] >= d.need) g.fx.push({ type: 'banner', text: `Görev tamamlandı: ${d.name}`, color: '#a8e6a1', size: 22, t: 2.6 });
  });
}
function claimQuest(g, i) {
  const q = ensureQuest(g), d = QUESTS[i];
  if (!d || q.claimed[i] || q.prog[i] < d.need) return false;
  const r = d.reward(g);
  q.claimed[i] = true;
  g.gold += r.gold || 0; g.gems += r.gems || 0; g.ores = Math.min(ORE_MAX, g.ores + (r.ores || 0));
  if (r.xpPct && g.level < LEVEL_CAP) { g.xp += Math.round(xpNeed(g) * r.xpPct); while (g.xp >= xpNeed(g)) { g.xp -= xpNeed(g); levelUp(g); } if (g.level >= LEVEL_CAP) g.xp = 0; }
  g.fx.push({ type: 'banner', text: `Görev ödülü: ${rewardText(r)}`, color: '#ffe08a', size: 20, t: 2.6 });
  if (!q.bonus && QUESTS.every((d, j) => d.optional || q.claimed[j])) {
    q.bonus = true; g.stat.questAll++; addRiftKey(g, 1); g.gems += QUEST_BONUS.gems; g.talismans = Math.min(TALISMAN_MAX, g.talismans + QUEST_BONUS.talismans);
    g.fx.push({ type: 'banner', text: `Bugünün tüm görevleri bitti: ${rewardText(QUEST_BONUS)}`, color: '#ffe08a', size: 22, t: 3.4 });
  }
  return true;
}
// Seviye farkı cezası: kendinden 4'ten fazla düşük seviyeli canavar her fark için %12 daha az deneyim verir (en az %3)
const GAP_FREE = 4, GAP_STEP = 0.12, GAP_MIN = 0.03;
const gapXp = (heroLv, mobLv) => { const gap = heroLv - mobLv; return gap <= GAP_FREE ? 1 : Math.max(GAP_MIN, 1 - GAP_STEP * (gap - GAP_FREE)); };
// Gereken deneyim: temel eğri x seviye çarpanı (ilk 30 seviyede 1'den 5'e çıkar), 91'den sonra seviye başına %130 daha fazla
const xpNeedAt = L => { const l = Math.min(L, WAR_LEVEL - 1), v = (100 + 60 * (L - 1)) * (1 + 0.012 * (l - 1)) * (1 + 4 * Math.min(1, (l - 1) / 30)); return Math.round(L >= WAR_LEVEL ? v * (1 + 2 * (L - (WAR_LEVEL - 1))) : v); };
const xpNeed = g => g.level >= LEVEL_CAP ? 1e12 : xpNeedAt(g.level);

// ---- Alev eldivenleri: ellerde yanar, 5 renk; her renk bir özelliği +%3 artırır (tüm sınıflar giyer) ----
const GLOVES = {
  eldkizil: { name: 'Kor El Parıltısı',     key: 'atkp',  rgb: '255,110,40',  core: '#ffe08a', color: '#ff7a3a' },
  eldmavi:  { name: 'Buz El Parıltısı', key: 'magp', rgb: '80,170,255',  core: '#dff3ff', color: '#5aa9ff' },
  eldyesil: { name: 'Orman El Parıltısı', key: 'hp', rgb: '80,230,130',  core: '#e2ffe9', color: '#4fd884' },
  eldmor:   { name: 'Gölge El Parıltısı', key: 'haste', rgb: '190,110,255', core: '#f4e6ff', color: '#b86cff' },
  eldaltin: { name: 'Güneş El Parıltısı', key: 'crit', rgb: '255,205,60', core: '#fff6c4', color: '#ffc83c' },
  eldinci: { name:'İnci El Parıltısı', key:'def', rgb:'183,224,237', core:'#f2ffff', color:'#a8d4e8' }
};
// ---- Eşya özellikleri ----
// Her eşyanın yuvaları vardır; bir yuvaya bir özellik girer. Derece: 1 Küçük, 2 Parlak, 3 Kusursuz.
const GRADES = [
  { name: 'Küçük', color: '#8fe394' },
  { name: 'Parlak', color: '#6cb6ff' },
  { name: 'Kusursuz', color: '#ffa14a' }
];
// Bütün özellikler yüzdedir
const ATTRS = {
  hp:    { name: 'Can',           stone: 'Can taşı',          values: [4, 8, 12] },
  mp:    { name: 'MP',            stone: 'MP taşı',           values: [6, 12, 18] },
  crit:  { name: 'Kritik şansı',  stone: 'Kritik taşı',       values: [3, 5, 8] },
  cdmg:  { name: 'Kritik hasarı', stone: 'Yıkım taşı',        values: [8, 15, 25] },
  atkp:  { name: 'Saldırı',       stone: 'Saldırı taşı',      values: [3, 6, 10] },
  magp:  { name: 'Büyü gücü',     stone: 'Büyü taşı',         values: [4, 8, 12] },
  def:   { name: 'Savunma',       stone: 'Savunma taşı',      values: [2, 4, 6] },
  haste: { name: 'Saldırı hızı',  stone: 'Hız taşı',          values: [3, 5, 8] },
  blok:  { name: 'Blok şansı',    stone: 'Blok taşı',         values: [2, 4, 6] },
  ganim: { name: 'Altın bulma',   stone: 'Servet taşı',       values: [5, 10, 18] }
};
// Hangi eşyaya hangi özellik girebilir
const POOLS = {
  ...Object.fromEntries(Object.keys(GLOVES).map(k => [k, []])),
  kilic:  ['atkp', 'crit', 'cdmg', 'haste', 'magp'],
  hancer: ['atkp', 'crit', 'cdmg', 'haste', 'magp'],
  yay:    ['atkp', 'crit', 'cdmg', 'haste', 'magp'],
  asa:    ['magp', 'mp', 'haste', 'crit', 'cdmg', 'atkp'],
  sifaasa: ['magp', 'mp', 'haste', 'crit', 'cdmg', 'atkp'],
  mizrak: ['atkp', 'crit', 'cdmg', 'haste', 'magp'],
  totem:  ['magp', 'mp', 'haste', 'crit', 'cdmg', 'atkp'],
  mzirh:  ['hp', 'def', 'crit', 'haste', 'blok'],
  kamkurk: ['hp', 'magp', 'mp', 'def'],
  zirh:   ['hp', 'def', 'mp', 'blok'],
  deri:   ['hp', 'def', 'crit', 'haste', 'blok'],
  avci:   ['hp', 'def', 'crit', 'haste', 'blok'],
  cubbe:  ['mp', 'magp', 'hp', 'def'],
  ayin:   ['hp', 'magp', 'mp', 'def'],
  baslik: ['hp', 'mp', 'def', 'magp', 'blok'],
  kurtbaslik: ['hp', 'mp', 'def', 'magp', 'blok'],
  pantolon: ['hp', 'def', 'haste', 'mp', 'blok'],
  bot:    ['hp', 'def', 'haste', 'crit', 'blok'],
  kolluk: ['atkp', 'magp', 'crit', 'hp', 'blok'],
  yuzuk:  ['crit', 'cdmg', 'atkp', 'magp', 'hp', 'mp', 'ganim'],
  kupe:   ['crit', 'cdmg', 'magp', 'mp', 'haste', 'ganim'],
  kolye:  ['hp', 'def', 'atkp', 'magp', 'mp', 'blok', 'ganim']
};
const CAPS = { crit: 60, def: 40, haste: 40, blok: 25 };
const CRIT_BASE = 1.5; // kritik vuruş ve iyileştirme çarpanı, "kritik hasarı" bunu artırır
const socketsOf = it => it.starter ? 1 : GLOVES[it.type] ? 0 : it.rarity + 1;
const linesOf = it => it.lines || [];
const lineValue = line => ATTRS[line.key].values[line.grade - 1];
const lineText = line => `${ATTRS[line.key].name} +%${lineValue(line)}`;
const lineWorth = (line, level) => Math.round([25, 70, 180][line.grade - 1] * (1 + 0.15 * (level - 1)));
const linesWorth = it => linesOf(it).reduce((sum, l) => sum + lineWorth(l, it.level), 0);
// Giysilerin Fiz. ve Büyü defansı: toplam arttıkça getirisi azalır (yüzde olarak savunmaya eklenir)
function armorDefPct(m) {
  let tot = 0, lv = 1;
  for (const slot in m.gear) { const it = m.gear[slot]; if (it && !isBroken(it) && (it.bonus.pdef || it.bonus.mdef)) { tot += bonusOf(it, 'pdef') + bonusOf(it, 'mdef'); lv = Math.max(lv, it.level); } }
  return tot ? Math.round(1000 * tot / (tot + 40 * lv + 200)) / 10 : 0;
}
// Kuşanılan eşyalardaki özelliğin toplamı; kırık silah sayılmaz
function attr(m, key) {
  let sum = 0;
  for (const slot in m.gear) {
    const it = m.gear[slot];
    if (it && !isBroken(it)) { for (const l of linesOf(it)) if (l.key === key) sum += lineValue(l); for (const x of skOf(it)) if (x?.key === key) sum += SOCK_VALUES[x.lv - 1]; }
  }
  if (key === 'def') sum += armorDefPct(m);
  return sum;
}
// İksir ayrıca kısa süreli bir güç verir; aynısını yine içmek süreyi baştan başlatır, güç üst üste binmez
const TONIC_TIME = 12;
const TONICS = {
  hp: { buff: 'kan',   name: 'Kan Coşkusu',   color: '#ff8a80', perks: { atkp: 15, def: 8 },    info: 'saldırı +%15, savunma +%8' },
  mp: { buff: 'zihin', name: 'Zihin Coşkusu', color: '#8ccaff', perks: { magp: 15, haste: 10 }, info: 'büyü gücü +%15, saldırı hızı +%10' }
};
const tonicPerk = (m, key) => Object.values(TONICS).reduce((sum, t) => sum + (m.buffs?.[t.buff] ? t.perks[key] || 0 : 0), 0);
// Eşya, parşömen ve iksir gücünün toplamı, üst sınırla birlikte (oran olarak)
const dexPerk = (m, key) => key === 'crit' ? 0.6 * total(m, 'dex') : key === 'haste' ? 0.5 * total(m, 'dex') : 0;
// Yarık setleri: her sınıfın 6 parçası (silah, zırh, başlık, kolye, yüzük, kolluk); yalnızca Gök Yarığı'ndan düşer
const RIFT_SETS = {
  savasci:   { name: 'Yarık Zırhlısı',  color: '#ff8ab8' },
  suikastci: { name: 'Boşluk Gölgesi',  color: '#9aa8ff' },
  okcu:      { name: 'Yıldız Avcısı',   color: '#8ff0ff' },
  buyucu:    { name: 'Kozmos Bilgesi',  color: '#c58bff' },
  sifaci:    { name: 'Uçurum Dualısı',  color: '#8dffc8' },
  mizrakli:  { name: 'Fırtına Süvarisi', color: '#ffd873' },
  kam:       { name: 'Ruhlar Kâhini',   color: '#ff9ae0' }
};
const RIFT_PIECES = ['weapon', 'armor', 'helmet', 'necklace', 'ring', 'hands'];
const RIFT_PIECE_TYPE = (role, i) => [WEAPON_OF[role], ARMOR_OF[role], 'baslik', 'kolye', 'yuzuk', 'kolluk'][i];
const RIFT_PIECE_NAME = { mizrak: 'Mızrağı', totem: 'Totemi', mzirh: 'Zırhı', kamkurk: 'Kürkü', kilic: 'Kılıcı', hancer: 'Hançeri', yay: 'Yayı', asa: 'Asası', sifaasa: 'Şifa Asası', zirh: 'Zırhı', deri: 'Zırhı', avci: 'Zırhı', cubbe: 'Cübbesi', ayin: 'Cübbesi', baslik: 'Miğferi', kolye: 'Kolyesi', yuzuk: 'Yüzüğü', kolluk: 'Kolluğu' };
const RIFT_SET_TIERS = [
  { need: 2, perks: { atkp: 6, magp: 6 }, text: 'saldırı ve büyü gücü +%6' },
  { need: 3, perks: { def: 6, crit: 5 }, text: 'savunma +%6, kritik şansı +%5' },
  { need: 6, perks: { atkp: 14, magp: 14, cdmg: 30, haste: 8 }, text: 'saldırı ve büyü gücü +%14, kritik hasarı +%30, saldırı hızı +%8, Yarık halesi' }
];
function riftSetCount(m) { let n = 0; for (const slot in m.gear) { const it = m.gear[slot]; if (it && it.rs === m.role && !isBroken(it)) n++; } return n; }
const riftSetPerk = (m, key) => { const n = riftSetCount(m); return RIFT_SET_TIERS.reduce((sum, t) => sum + (n >= t.need ? t.perks[key] || 0 : 0), 0); };
function makeRiftItem(g, role, idx, random = Math.random) {
  const type = RIFT_PIECE_TYPE(role, idx);
  const it = makeItem(g, type, 5, LEVEL_CAP, random);
  const stat = TYPE_STAT[WEAPON_OF[role]];
  it.bonus = baseBonus(type, 5, LEVEL_CAP, stat);
  it.rs = role;
  return rollLines(it, random, 3);
}
// Yarık parçası birleştirme: aynı sınıf ve türden bir parçayı feda edip seçili parçanın seviyesini artırır (en fazla 5, her seviye +%10 değer)
const RIFT_MERGE_MAX = 5;
function mergeRift(g, m, id) {
  const worn = Object.values(m.gear).find(it => it && it.id === id), it = worn || m.bag.find(x => x.id === id);
  if (!it || !it.rs || (it.rl || 0) >= RIFT_MERGE_MAX) return false;
  const fodder = m.bag.find(x => x.id !== id && x.rs === it.rs && x.type === it.type);
  if (!fodder) return false;
  m.bag.splice(m.bag.indexOf(fodder), 1);
  it.rl = (it.rl || 0) + 1;
  g.fx.push({ type: 'banner', text: `${itemName(it)} güçlendi: Yarık ${it.rl}/${RIFT_MERGE_MAX}`, color: '#c58bff', size: 22, t: 3 });
  return true;
}
// Takım bonusu: kuşanılan, kırık olmayan Epik ve üstü eşya sayısına göre büyür (8 eşya yuvası)
const SET_TIERS = [
  { need: 3, perks: { atkp: 5, magp: 5 }, text: 'saldırı ve büyü gücü +%5' },
  { need: 5, perks: { def: 8, crit: 4 }, text: 'savunma +%8, kritik şansı +%4' },
  { need: 8, perks: { atkp: 10, magp: 10, cdmg: 20 }, text: 'saldırı ve büyü gücü +%10, kritik hasarı +%20' }
];
function setCount(m) { let n = 0; for (const slot in m.gear) { const it = m.gear[slot]; if (slot !== 'gloves' && it && !isBroken(it) && it.rarity >= 2) n++; } return n; }
const setPerk = (m, key) => { const n = setCount(m); return SET_TIERS.reduce((sum, t) => sum + (n >= t.need ? t.perks[key] || 0 : 0), 0); };
const perk = (g, m, key) => Math.min(CAPS[key] ?? Infinity, attr(m, key) + scrollPerk(g, key) + tonicPerk(m, key) + dexPerk(m, key) + setPerk(m, key) + riftSetPerk(m, key) + specPerk(m, key) + parPerk(g, key) + bookPerk(g, key) + storeTitlePerk(g, key) + leaderPerk(g, key) + chosenAppearancePerk(g, m, key) + apetPerk(g, key) + medalPerk(g, key)) / 100;
const critMultiplier = (g, m) => CRIT_BASE + perk(g, m, 'cdmg');
// Kritik şansı yoksa zar atılmaz
function rollCrit(g, m, random = Math.random) {
  const chance = perk(g, m, 'crit');
  return chance > 0 && random() < chance;
}

// ---- Parşömenler ve görünüm kıyafetleri (Mağaza) ----
const SCROLLS = {
  guc:     { name: 'Güç parşömeni',     color: '#ff9d7a', info: 'Saldırı ve büyü gücün +%15', minutes: 10, perks: { atkp: 15, magp: 15 } },
  keskin:  { name: 'Keskinlik parşömeni', color: '#ff8fd6', info: 'Kritik şansın +%10, kritik hasarın +%20', minutes: 10, perks: { crit: 10, cdmg: 20 } },
  koruma:  { name: 'Koruma parşömeni',  color: '#b9d4ee', info: 'Savunman +%10', minutes: 10, perks: { def: 10 } },
  ruzgar:  { name: 'Rüzgar parşömeni',  color: '#93f2df', info: 'Saldırı hızın +%10, yürüme hızın +%25', minutes: 10, perks: { haste: 10 }, speed: 25 },
  tecrube: { name: 'Tecrübe parşömeni', color: '#c792ff', info: 'Kazanılan deneyim +%50', minutes: 10 },
  servet:  { name: 'Servet parşömeni',  color: '#ffd45a', info: 'Altın +%50, eşya ve taş düşme ihtimali +%50', minutes: 10 },
  onurkazan: { name: 'Onur parşömeni', color: '#ffb06a', info: 'Düellodan kazanılan onur +%50 (haftalık ve aylık sıralamaya da işler)', minutes: 30, gems: 10 },
  sans:    { name: 'Şans parşömeni',    color: '#8fe394', info: 'Bir sonraki taş basmada başarı ihtimali +20 puan' },
  direnc: { name:'Direnç parşömeni', color:'#94dcab', info:'Canın +%8, savunman +%6', minutes:10, gems:8, perks:{hp:8,def:6} }
};
// Onur bufları: düello onuruyla şehirde alınır, süreli; etkileri parşömenlerle aynı yolla işler (honor: onur bedeli)
Object.assign(SCROLLS, {
  onurguc:    { name: 'Onur Gücü',        color: '#ffb06a', info: 'Saldırı ve büyü gücün +%12', minutes: 30, honor: 40, perks: { atkp: 12, magp: 12 } },
  onurkalkan: { name: 'Onur Kalkanı',     color: '#9fd0ff', info: 'Savunman +%12', minutes: 30, honor: 30, perks: { def: 12 } },
  onurkeskin: { name: 'Zafer Keskinliği', color: '#ff8fd6', info: 'Kritik şansın +%8, kritik hasarın +%15', minutes: 30, honor: 40, perks: { crit: 8, cdmg: 15 } },
  onurhiz:    { name: 'Savaş Çevikliği',  color: '#93f2df', info: 'Saldırı hızın +%12', minutes: 30, honor: 30, perks: { haste: 12 } }
});
const HONOR_KEYS = Object.keys(SCROLLS).filter(k => SCROLLS[k].honor);
const honorLeft = g => Math.max(0, g.pvp.honor - (g.pvp.spent || 0));
// ---- Haftalık onur: her pazartesi sıfırlanır; geçen haftanın ilk 3'ü ödül alır ----
const WEEK_REWARDS = [{ gems: 10, talismans: 3 }, { gems: 5, talismans: 2 }, { gems: 3, talismans: 1 }], WEEK_MIN = 10;
const pad2 = n => String(n).padStart(2, '0');
function weekKey(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`; }
function prevWeekKey(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7); return weekKey(x); }
const isWeekKey = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
function rollWeek(g, now = new Date()) {
  const w = g.pvp.wk, cur = weekKey(now);
  if (w.key === cur) return;
  if (w.key === prevWeekKey(now)) { w.pk = w.key; w.pn = w.n; } else { w.pk = ''; w.pn = 0; }
  w.key = cur; w.n = 0;
}
function weekRank(docs, key) {
  return docs.map(d => ({ pid: d.pid, name: d.name, n: d.wk === key ? d.wkn : d.pwk === key ? d.pwn : 0 })).filter(r => r.n > 0)
    .sort((a, b) => b.n - a.n || (a.pid < b.pid ? -1 : 1));
}
// Geçen haftanın ödülü: sıralama listesi yüklenince bir kez bakılır
function claimWeek(g, docs, now = new Date()) {
  rollWeek(g, now);
  const prev = prevWeekKey(now);
  if (g.wkClaim === prev) return null;
  g.wkClaim = prev;
  const rank = weekRank(docs, prev), at = rank.findIndex(r => r.pid === g.pid);
  if (at < 0 || at > 2 || rank[at].n < WEEK_MIN) return null;
  const r = WEEK_REWARDS[at];
  g.gems = Math.min(1e9, g.gems + r.gems); g.talismans = Math.min(TALISMAN_MAX, g.talismans + r.talismans);
  return { place: at + 1, n: rank[at].n, ...r };
}
// ---- Aylık Onur Lideri: ay boyunca en çok onur toplayan, sonraki ay boyunca lider olur (etiket + altın pelerin); sayaç her ay başı sıfırlanır ----
const MONTH_MIN = 30, HONOR_BOOST = 1.5;
const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
const prevMonthKey = (d = new Date()) => monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 1));
const isMonthKey = v => typeof v === 'string' && /^\d{4}-\d\d$/.test(v);
const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const monthLabel = k => `${MONTHS_TR[(+k.slice(5, 7) || 1) - 1]} ${k.slice(0, 4)}`;
function rollMonth(g, now = new Date()) {
  const m = g.pvp.mo, cur = monthKey(now);
  if (m.key === cur) return;
  if (m.key === prevMonthKey(now)) { m.pk = m.key; m.pn = m.n; } else { m.pk = ''; m.pn = 0; }
  m.key = cur; m.n = 0;
}
function monthRank(docs, key) {
  return docs.map(d => ({ pid: d.pid, name: d.name, n: d.mk === key ? d.mn : d.pmk === key ? d.pmn : 0 })).filter(r => r.n > 0)
    .sort((a, b) => b.n - a.n || (a.pid < b.pid ? -1 : 1));
}
function monthLeader(docs, now = new Date()) {
  const top = monthRank(docs, prevMonthKey(now))[0];
  return top && top.n >= MONTH_MIN ? { pid: top.pid, name: top.name, n: top.n, key: monthKey(now), from: prevMonthKey(now) } : null;
}
const honorGain = (g, n) => n > 0 && active(g, 'onurkazan') ? Math.ceil(n * HONOR_BOOST) : n;
function addDuelHonor(g, n, now = new Date()) { rollWeek(g, now); rollMonth(g, now); n = honorGain(g, n); g.pvp.honor += n; g.pvp.wk.n += n; g.pvp.mo.n += n; return n; }
// Yalnız dünya bossları onur verir (düello onuruyla aynı sayaçlara işler: toplam, haftalık, aylık); diğer boss ve canavarlar vermez.
const BOSS_HONOR = { world: 15, uniq: 25 };
function bossHonor(g, kind, x, y) {
  const n = addDuelHonor(g, BOSS_HONOR[kind] || 0);
  if (n > 0 && x != null) g.fx.push({ type: 'text', x, y: y - 70, text: `+${n} onur`, color: '#ffb06a', size: 16, t: 2.4 });
  return n;
}
function buyHonorBuff(g, key) {
  const b = SCROLLS[key];
  if (!b || !b.honor || !inTown(g.members[0]) || honorLeft(g) < b.honor || (g.effects[key] || 0) > SCROLL_TIME_CAP - 60) return false;
  g.pvp.spent = (g.pvp.spent || 0) + b.honor;
  g.effects[key] = Math.min(SCROLL_TIME_CAP, (g.effects[key] || 0) + b.minutes * 60);
  g.fx.push({ type: 'revive', x: g.members[0].x, y: g.members[0].y, t: 0.9 });
  return true;
}
// Mağaza (parşömen, kıyafet, kanat, yoldaş, hale, ışıltı) oyun altınıyla değil Elmas ile alınır
const START_GEMS = 100, SCROLL_GEMS = 4;
const gemCost = it => Math.max(1, Math.round(it.price / 50));
const SCROLL_MAX = 99, SCROLL_TIME_CAP = 3600, FORTUNE = 1.5;
const scrollPrice = (g, key) => SCROLLS[key]?.gems || SCROLL_GEMS;
const active = (g, key) => g.effects[key] > 0;
function scrollPerk(g, key) {
  let sum = 0;
  for (const name in g.effects) if (g.effects[name] > 0) sum += SCROLLS[name].perks?.[key] || 0;
  return sum;
}
const fortune = (g, key) => active(g, key) ? FORTUNE : 1;

function buyScroll(g, key, count) {
  if (!Object.hasOwn(SCROLLS, key)) return 0;
  const price = scrollPrice(g, key);
  const n = Math.min(count, SCROLL_MAX - g.scrolls[key], Math.floor(g.gems / price));
  if (n <= 0) return 0;
  g.gems -= n * price; g.scrolls[key] += n;
  return n;
}

// Şans parşömeni tek haklıdır; diğerleri süreli, tekrar kullanınca süre eklenir
function scrollBlock(g, key) {
  if (!(g.scrolls[key] > 0)) return 'Elinde yok';
  if (!SCROLLS[key].minutes) return g.lucky ? 'Zaten hazır' : '';
  return (g.effects[key] || 0) > SCROLL_TIME_CAP - 60 ? 'Süre en üst sınırda' : '';
}

function useScroll(g, key) {
  if (!Object.hasOwn(SCROLLS, key) || scrollBlock(g, key)) return false;
  g.scrolls[key]--;
  const minutes = SCROLLS[key].minutes;
  if (minutes) g.effects[key] = Math.min(SCROLL_TIME_CAP, (g.effects[key] || 0) + minutes * 60);
  else g.lucky = true;
  g.fx.push({ type: 'revive', x: g.members[0].x, y: g.members[0].y, t: 0.9 });
  return true;
}

// Süre yalnızca şehir dışındayken işler
function tickScrolls(g, dt) {
  if (inTown(g.members[0])) return;
  for (const key in g.effects) {
    if ((g.effects[key] -= dt) > 0) continue;
    delete g.effects[key];
    g.fx.push({ type: 'banner', text: SCROLLS[key].name + ' bitti', color: '#cfd8e8', size: 20, t: 3 });
  }
}

// ---- Görünüm eşyaları: görünümü değiştirir ve takılınca bir özelliği +%3 artırır. Bir kez alınır, takımda herkes kullanabilir. ----
const OUTFITS = {
  orman:   { name: 'Orman Bekçisi',   price: 800,  info: 'Yosun yeşili giysi, yapraklı başlık' },
  kis:     { name: 'Kış Ruhu',        price: 1500, info: 'Buz mavisi giysi, kürk yaka, kar taneleri' },
  gece:    { name: 'Gece Muhafızı',   price: 2000, info: 'Gece moru giysi, kukuleta, parlayan gözler' },
  sakura:  { name: 'Kiraz Çiçeği',    price: 2500, info: 'Pembe giysi, çiçek taç, uçuşan yapraklar' },
  alev:    { name: 'Alev Savaşçısı',  price: 3000, info: 'Kor kızılı giysi, alev sorgucu, kıvılcımlar' },
  okyanus: { name: 'Derin Deniz',     price: 3500, info: 'Turkuaz giysi, mercan başlık, kabarcıklar' },
  altin:   { name: 'Altın Bozkır',    price: 5000, info: 'Altın işlemeli giysi, taç ve ışıltı' },
  ejder:   { name: 'Ejderha Zırhı',   price: 8000, info: 'Pullu zırh, boynuzlu miğfer, yeşil ateş' },
  seher: { name: 'Seher Muhafızı', price: 2800, info: 'Fildişi işlemeli zırh, bakır omuzluklar ve güneş arması' },
  ayisi: { name: 'Ay İzi', price: 3200, info: 'Gece mavisi kumaş, gümüş sorguç ve hilal kuşak' },
  ruzgarizcisi: { name:'Rüzgâr İzcisi', price:3600, info:'Tüylü başlık, turkuaz boncuklar ve dokuma deri kuşak' },
  gumusnobet: { name:'Gümüş Nöbetçi', price:3900, info:'Kapalı çelik miğfer, fildişi kaftan ve kızıl arma' }
};
// Kıyafetler cinsiyete göre ayrı tasarlanır: erkekte pelerinli tunik, kadında etekli elbise ve saç süsü
const OUTFIT_TEXT = {
  m: { orman: ['Orman Bekçisi', 'Yosun yeşili tunik, yapraklı başlık'], kis: ['Kış Ruhu', 'Buz mavisi tunik, kürk yaka, kar taneleri'], gece: ['Gece Muhafızı', 'Gece moru tunik, kukuleta, parlayan gözler'],
    sakura: ['Kiraz Şövalyesi', 'Pembe pelerin, uçuşan çiçek yaprakları'], alev: ['Alev Savaşçısı', 'Kor kızılı tunik, alev sorgucu, kıvılcımlar'], okyanus: ['Derin Deniz Kaptanı', 'Turkuaz tunik, mercan başlık, kabarcıklar'],
    altin: ['Altın Bozkır Hanı', 'Altın işlemeli tunik, taç ve ışıltı'], ejder: ['Ejderha Zırhı', 'Pullu zırh, boynuzlu miğfer, yeşil ateş'] },
  f: { orman: ['Orman Perisi', 'Yosun yeşili elbise, yapraklı taç, saç tokası'], kis: ['Kış Kraliçesi', 'Buz mavisi elbise, kürk yaka, kar taneleri'], gece: ['Gece Sihirbazı', 'Gece moru elbise, kukuleta, parlayan gözler'],
    sakura: ['Kiraz Çiçeği', 'Pembe elbise, çiçek taç, uçuşan yapraklar'], alev: ['Alev Prensesi', 'Kor kızılı elbise, alev sorgucu, kıvılcımlar'], okyanus: ['Deniz Kızı', 'Turkuaz elbise, mercan taç, kabarcıklar'],
    altin: ['Altın Prenses', 'Altın işlemeli elbise, taç ve ışıltı'], ejder: ['Ejderha Kraliçesi', 'Pullu zırh elbise, boynuzlu taç, yeşil ateş'] }
};
const cosText = (slot, key, item, gender) => slot === 'outfit' && OUTFIT_TEXT[gender]?.[key] ? { name: OUTFIT_TEXT[gender][key][0], info: OUTFIT_TEXT[gender][key][1] } : item;
const WINGS = {
  melek:   { name: 'Melek Kanadı',    price: 1500,  info: 'Bembeyaz tüylü kanatlar' },
  kelebek: { name: 'Kelebek Kanadı',  price: 2000,  info: 'Renkli, desenli kelebek kanatları' },
  yarasa:  { name: 'Gece Kanadı',     price: 3000,  info: 'Koyu kızıl yarasa kanatları' },
  buz:     { name: 'Buz Kanadı',      price: 4000,  info: 'Kristalden kanatlar, buz pırıltıları' },
  alev:    { name: 'Anka Kanadı',     price: 5000,  info: 'Alevden anka kanatları, uçuşan közler' },
  ejder:   { name: 'Ejder Kanadı',    price: 6500,  info: 'Pençeli, damarlı ejderha kanatları' },
  altin:   { name: 'Altın Kanat',     price: 10000, info: 'Altı parçalı ışıldayan altın kanatlar' },
  kehribar: { name: 'Kehribar Kanatları', price: 2900, info: 'Altın damarlı, kat kat kehribar kristalleri' },
  sisyeli: { name: 'Sis Yeli Kanatları', price: 3400, info: 'Gümüş kenarlı, mavi ve lavanta tüyler' }
};
const PETS = {
  tilki:   { name: 'Kızıl Tilki',     price: 1200, info: 'Peşinden koşan minik tilki; ganimet kutularını senin yerine açar' },
  kedi:    { name: 'Gece Kedisi',     price: 1500, info: 'Yeşil gözlü kara kedi; ganimet kutularını senin yerine açar' },
  baykus:  { name: 'Bilge Baykuş',    price: 2000, info: 'Omzunun yanında süzülen baykuş; ganimet kutularını senin yerine açar' },
  peri:    { name: 'Işık Perisi',     price: 3000, info: 'Işık saçarak uçan peri; ganimet kutularını senin yerine açar' },
  ejderha: { name: 'Yavru Ejderha',   price: 4500, info: 'Kanat çırpan yeşil ejder yavrusu; ganimet kutularını senin yerine açar' },
  at:      { name: 'Bozkır Atı',      price: 3500, speed: 0.5, info: 'Çevik bozkır atı; binince (B) savaş dışında yolculuk %50 hızlanır. Ganimet kutularını da açar' },
  grifon:  { name: 'Gök Grifonu',     price: 6500, speed: 1.0, info: 'Kartal başlı kanatlı grifon; binince (B) savaş dışında yolculuk 2 kat hızlanır. Ganimet kutularını da açar' },
  kurt:    { name: 'Gri Kurt',        price: 5000, speed: 0.75, info: 'Gri tüylü bozkır kurdu; binince (B) savaş dışında yolculuk %75 hızlanır. Ganimet kutularını da açar' },
  yarikat: { name: 'Yarık Tulparı',  price: 30000, speed: 1.8, info: 'Mor kozmik kanatlı Yarık atı; binince (B) savaş dışında yolculuk 2,8 kat hızlanır. Ganimet kutularını da açar' },
  tulpar:  { name: 'Tulpar',          price: 9000, speed: 1.4, info: 'Kanatlı beyaz efsane at; binince (B) savaş dışında yolculuk 2,4 kat hızlanır. Ganimet kutularını da açar' },
  laleperi: { name:'Lale Perisi', price:3200, info:'Yaprak kanatlı yoldaş, ganimet kutularını açar' },
  bakirat: { name:'Bakır Yeleli At', price:5800, speed:0.85, bonus:{def:4}, info:'Ganimet kutularını açar, binek hızı +%85' }
};
const mountKind = g => { const k = g.members[0]?.look?.pet; return PETS[k]?.speed ? k : null; }; // kahramanın taktığı binek
const petSpeed = g => g.mounted && mountKind(g) ? PETS[mountKind(g)].speed : 0; // binildiyse yolculuk hız bonusu
// ---- Savaş Petleri: elmasla alınır, çağrılınca sahibiyle savaşır, 110. seviyeye kadar gelişir, her 10 seviyede sahibine kalıcı özellik verir, Demircide işlenir ----
const APET_MAX = 110, APET_FORGE_MAX = 10;
const APETS = {
  kaplan: { name: 'Savaş Kaplanı',    gems: 300,  atk: 1.0, u: 1.0, perks: { atkp: 0.6, crit: 0.2 },                       info: 'Çizgili, çevik bir av kaplanı; saldırı ve kritik şansı verir.' },
  ayi:    { name: 'Zırhlı Ayı',       gems: 300,  atk: 0.9, u: 1.0, perks: { def: 0.5, hp: 0.5 },                           info: 'Zırh kuşanmış koca ayı; savunma ve can verir.' },
  akrep:  { name: 'Zehir Akrebi',     gems: 450,  atk: 1.1, u: 1.2, perks: { crit: 0.25, cdmg: 0.8 },                       info: 'Kuyruğundaki iğneyle vurur; kritik şansı ve hasarı verir.' },
  yilan:  { name: 'Gölge Kobrası',    gems: 450,  atk: 1.0, u: 1.2, perks: { magp: 0.6, haste: 0.2 },                       info: 'Sessiz ve hızlı kobra; büyü gücü ve saldırı hızı verir.' },
  golem:  { name: 'Taş Golem',        gems: 800,  atk: 1.3, u: 1.6, perks: { atkp: 0.5, def: 0.4, hp: 0.4 },                info: 'Çekirdeği ışıldayan taş devi; saldırı, savunma ve can verir.' },
  anka:   { name: 'Ateş Ankası',      gems: 1000, atk: 1.6, u: 2.0, perks: { atkp: 0.5, magp: 0.5, hp: 0.3, haste: 0.15 },  info: 'Küllerinden doğan ateş kuşu; her alanda en güçlü bonusu verir.' },
  kristalgolem: { name:'Kristal Muhafız', gems:850, atk:1.25, u:1.55, perks:{def:.4,magp:.5,hp:.3}, info:'Kristal zırhlı savaş peti, savunma, büyü gücü ve can verir.' }
};
const APET_OLD = { kurt: 'kaplan', tilki: 'akrep', baykus: 'yilan', peri: 'ayi', grifon: 'golem', ejderha: 'anka' };   // eski kayıtlar yeni türlere taşınır
const APET_FLY = ['anka'];
const APET_PERK_NAMES = { atkp: 'Saldırı', magp: 'Büyü', def: 'Savunma', hp: 'Can', crit: 'Kritik', cdmg: 'Kritik hasar', haste: 'Hız' };
const APET_ORDER = Object.keys(APETS), isAPet = k => typeof k === 'string' && Object.hasOwn(APETS, k);
const apetNeed = lv => Math.round(xpNeedAt(lv) * 0.9);
// Evrim: 40. seviyede 1., 90. seviyede 2. aşama; her aşama bonusu %20 artırır ve pete bir yetenek verir
const APET_EVO = [{ lv: 40, gems: 40, name: 'Yetişkin' }, { lv: 90, gems: 120, name: 'Efsane' }];
const apetEvoMul = p => 1 + 0.2 * (p?.evo || 0);
const apetFeedCost = p => 400 * p.lv;
const apetForgeMul = p => (1 + 0.08 * (p?.forge || 0)) * apetEvoMul(p);
const apetActive = g => g.apet && g.apets[g.apet] && !apetExpired(g.apets[g.apet]) ? g.apets[g.apet] : null;
const apetPerkOf = (kind, p, key) => (APETS[kind].perks[key] || 0) * APETS[kind].u * Math.floor(p.lv / 10) * apetForgeMul(p);
const apetPerk = (g, key) => { const p = apetActive(g); return p ? apetPerkOf(g.apet, p, key) : 0; };
const apetForgeCost = p => ({ gold: 4000 * (p.forge + 1) ** 2, ores: 2 * (p.forge + 1) });
function apetXp(g, gain) {
  const p = apetActive(g); if (!p || !(gain > 0) || p.lv >= APET_MAX) return;
  p.xp += Math.max(1, Math.round(gain * 0.6));
  while (p.lv < APET_MAX && p.xp >= apetNeed(p.lv)) {
    p.xp -= apetNeed(p.lv); p.lv++;
    g.fx.push({ type: 'levelup', t: 1.2 }, { type: 'banner', text: `${APETS[g.apet].name} ${p.lv}. seviye${p.lv % 10 === 0 ? ' · yeni özellik!' : ''}`, color: '#bff5c4', size: 22, t: 2.4 });
  }
  if (p.lv >= APET_MAX) p.xp = 0;
}
function buyAPet(g, kind, days = 30) {
  if (!isAPet(kind) || !RENT_DAYS.includes(days) || g.apets[kind] || g.gems < apetCost(kind, days)) return false;
  g.gems -= apetCost(kind, days); g.apets[kind] = { lv: 1, xp: 0, forge: 0, evo: 0, exp: Date.now() + days * 864e5 }; g.apet = kind; g.ap = null; return true;
}
// Süresi dolan pet seviyesini korur; yenilenince geri döner
function renewAPet(g, kind, days = 30) {
  const p = g.apets[kind];
  if (!p || !RENT_DAYS.includes(days) || !apetExpired(p) || g.gems < apetCost(kind, days)) return false;
  g.gems -= apetCost(kind, days); p.exp = Date.now() + days * 864e5; return true;
}
function apetGainXp(g, kind, gain) {
  const p = g.apets[kind]; if (!p || !(gain > 0) || p.lv >= APET_MAX) return;
  p.xp += Math.round(gain);
  while (p.lv < APET_MAX && p.xp >= apetNeed(p.lv)) { p.xp -= apetNeed(p.lv); p.lv++; g.fx.push({ type: 'levelup', t: 1.2 }, { type: 'banner', text: `${APETS[kind].name} ${p.lv}. seviye${p.lv % 10 === 0 ? ' · yeni özellik!' : ''}`, color: '#bff5c4', size: 22, t: 2.4 }); }
  if (p.lv >= APET_MAX) p.xp = 0;
}
// Besleme: altınla pete deneyim (her yemek sonraki seviyenin %25'i)
function feedAPet(g, kind) {
  const p = g.apets[kind]; if (!p) return 'Petin yok';
  if (p.lv >= APET_MAX) return 'Pet en üst seviyede';
  const c = apetFeedCost(p); if (g.gold < c) return 'Altın yetmiyor';
  g.gold -= c; apetGainXp(g, kind, apetNeed(p.lv) * 0.25);
  g.fx.push({ type: 'text', x: g.members[0].x, y: g.members[0].y - 56, text: 'Afiyet olsun', color: '#bff5c4', size: 14, t: 1 }); return '';
}
function evolveAPet(g, kind) {
  const p = g.apets[kind]; if (!p) return 'Petin yok';
  const e = APET_EVO[p.evo || 0]; if (!e) return 'En üst aşamada';
  if (p.lv < e.lv) return `Pet ${e.lv}. seviye olmalı`;
  if (g.gems < e.gems) return 'Elmas yetmiyor';
  g.gems -= e.gems; p.evo = (p.evo || 0) + 1;
  g.fx.push({ type: 'revive', x: g.members[0].x, y: g.members[0].y, t: 1 }, { type: 'banner', text: `${APETS[kind].name} evrimleşti: ${e.name}!`, color: '#bff5c4', size: 24, t: 3 });
  return '';
}
// ---- Pet Arenası: aktif petin günde 3 hakla 5 kademeli rakibe karşı döğüşür; kazandıkça ödül büyür ----
const PARENA_STAGES = 5, PARENA_TRIES = 3;
const apetPower = p => p.lv * apetForgeMul(p);
const parenaState = g => { if (g.parena.day !== dayKey()) g.parena = { day: dayKey(), stage: 0, tries: 0 }; return g.parena; };
const parenaChance = (p, stage) => Math.max(0.1, Math.min(0.92, 0.5 + (1 - (0.7 + 0.12 * stage)) * 1.2 + Math.min(0.15, p.lv / 1100)));
function parenaFight(g, random = Math.random) {
  const kind = g.apet, p = apetActive(g); if (!p) return 'Önce bir yoldaş çağır';
  const st = parenaState(g);
  if (st.stage >= PARENA_STAGES) return 'Bugünkü arenayı bitirdin';
  if (st.tries >= PARENA_TRIES) return 'Bugünkü hakların bitti';
  if (g.members[0].down || inDuel(g)) return 'Şu an girilemez';
  st.tries++;
  const stage = st.stage, win = random() < parenaChance(p, stage), s = stage + 1;
  if (!win) { g.fx.push({ type: 'banner', text: `${APETS[kind].name} kaybetti (${PARENA_TRIES - st.tries} hakkın kaldı)`, color: '#ffb4a8', size: 22, t: 3 }); return ''; }
  st.stage++;
  g.gold += 300 * s * Math.max(1, g.level / 10 | 0);
  apetGainXp(g, kind, Math.round(apetNeed(p.lv) * 0.1 * s));
  let txt = `${APETS[kind].name} ${s}. rakibi yendi`;
  if (st.stage >= PARENA_STAGES) { g.gems = Math.min(1e9, g.gems + 2); seasonAdd(g, 3); txt += ' · Arena bitti: +2 elmas'; }
  g.fx.push({ type: 'banner', text: txt, color: '#bff5c4', size: 22, t: 3 });
  return '';
}
function summonAPet(g, kind) { if (kind && (!g.apets[kind] || apetExpired(g.apets[kind]))) return false; g.apet = kind || null; g.ap = null; return true; }
function forgeAPet(g, kind) {
  const p = g.apets[kind]; if (!p) return 'Petin yok';
  if (serviceAt(g) !== 'smith') return 'Demirciye git';
  if (p.forge >= APET_FORGE_MAX) return 'En üst seviyede';
  if (p.lv < (p.forge + 1) * 10) return `Pet ${(p.forge + 1) * 10}. seviye olmalı`;
  const c = apetForgeCost(p);
  if (g.gold < c.gold) return 'Altın yetmiyor';
  if (g.ores < c.ores) return 'Güç Cevheri yetmiyor';
  g.gold -= c.gold; g.ores -= c.ores; p.forge++;
  g.fx.push({ type: 'revive', x: g.members[0].x, y: g.members[0].y, t: 0.9 });
  return '';
}
function tickApet(g, dt) {
  const p = apetActive(g); if (!p) { g.ap = null; return; }
  const h = g.members[0], A = APETS[g.apet];
  const ap = g.ap && g.ap.kind === g.apet ? g.ap : (g.ap = { kind: g.apet, x: h.x + 34, y: h.y + 16, face: 1, walk: 0, moving: 0, cd: 1.2 });
  const ready = g.apetAttack && !h.down && !inTown(h) && !inDuel(g);
  if (ap.strike) {
    const hit = ap.strike;
    hit.left -= dt;
    const target = liveMob(g, hit.id);
    if (!ready || (!hit.done && (!target || dist(h,target)>450))) ap.strike = null;
    else {
      if (target && !hit.done) { hit.x = target.x; hit.y = target.y; }
      if (!hit.done && hit.left <= .22) {
        hit.done = true;
        g.fx.push({type:'pet-impact', x:target.x, y:target.y, x0:hit.fromX, y0:hit.fromY, kind:ap.kind, t:.42});
        damageMob(g,h,target,attackPower(g,h) * (0.12 + 0.0045 * p.lv) * A.atk * apetForgeMul(p),'#c4f7e7',15);
      }
      if (hit.left > 0) return;
      ap.strike = null;
    }
  }
  const tx = h.x + 38, ty = h.y + 16, dx = tx - ap.x, dy = ty - ap.y, d = Math.hypot(dx, dy);
  if (d > 700) { ap.x = tx; ap.y = ty; }
  else if (d > 6) { const st = Math.min(d, (150 + d * 2.4) * dt); ap.x += dx / d * st; ap.y += dy / d * st; ap.walk += st * 0.17; ap.moving = 0.15; if (Math.abs(dx) > 2) ap.face = Math.sign(dx); }
  else ap.moving -= dt;
  if (!g.apetAttack) return;
  // Pet yeteneği (evrimle açılır): yakındaki canavarlara toplu vuruş, 2. aşamada sahibini de iyileştirir
  if ((p.evo || 0) >= 1 && !h.down && !inTown(h) && !inDuel(g)) {
    ap.skill = (ap.skill ?? 6) - dt;
    if (ap.skill <= 0) {
      const near = mobsNear(g, h, 170).filter(x => !x.pvp && x.aggro != null);
      if (near.length) {
        ap.skill = p.evo >= 2 ? 16 : 24;
        g.fx.push({type:'pet-impact', x:ap.x, y:ap.y, x0:h.x, y0:h.y, kind:ap.kind, t:.55});
        near.slice(0, 8).forEach(x => damageMob(g, h, x, attackPower(g, h) * (0.9 + 0.3 * p.evo) * A.atk * apetForgeMul(p), '#bff5c4', 16));
        if (p.evo >= 2) healMember(g, h, Math.round(maxHp(g, h) * 0.08));
        g.fx.push({ type: 'ring', x: h.x, y: h.y, r: 120, color: '#bff5c4', t: 0.6 }, { type: 'text', x: ap.x, y: ap.y - 40, text: 'Pet yeteneği', color: '#bff5c4', size: 14, t: 1 });
      } else ap.skill = 3;
    }
  }
  if (h.down || inTown(h) || inDuel(g) || (ap.cd -= dt) > 0) return;
  // Yalnızca sahibinin dövüştüğü / ona saldıran canavara vurur; çevredekileri üstüne çekmez
  let t = liveMob(g, h.engagedId) || liveMob(g, h.targetId);
  if (!t || dist(h, t) > 420) t = g.mobs.filter(x => !x.dead && x.hp > 0 && x.aggro && !x.pvp && dist(h, x) <= 380).sort((a, b) => dist(h, a) - dist(h, b))[0];
  if (!t) return;
  ap.cd = .94;
  ap.strike = {id:t.id,x:t.x,y:t.y,fromX:ap.x,fromY:ap.y,left:.74,total:.74,done:false};
  if (Math.abs(t.x-ap.x)>2) ap.face = Math.sign(t.x-ap.x);
}
// ---- Zerk: canavar kestikçe dolan bar; dolunca Tab ile açılır, kısa süre saldırı gücü verir ----
const PARTY_MAX = 4, PARTY_XP = 0.1, PARTY_NEAR = 3000; // parti: en çok 4 kişi, yakındaki her üye için +%10 deneyim
const ZERK_MAX = 100, ZERK_TIME = 25, ZERK_POWER = 1.6, ZERK_KILL = 10, ZERK_BOSS = 100, ZERK_POTION_FILL = 50, ZERK_POTION_PRICE = 150;
const zerkOn = g => g.zerkT > 0;
const zerkReady = g => g.zerk >= ZERK_MAX && !(g.zerkT > 0);
const zerkPotionPrice = g => Math.round(ZERK_POTION_PRICE * (1 + 0.06 * (g.level - 1)));
function zerkFill(g, n) { if (!(g.zerkT > 0)) g.zerk = Math.min(ZERK_MAX, g.zerk + n); }
function activateZerk(g) {
  const h = g.members[0];
  if (!zerkReady(g) || h.down) return false;
  g.zerk = 0; g.zerkT = ZERK_TIME;
  g.fx.push({ type: 'banner', text: 'ZERK! Saldırı gücü +%' + Math.round((ZERK_POWER - 1) * 100), color: '#ff8a7a', size: 22, t: 2 });
  return true;
}
function drinkZerkPotion(g) {
  if (g.zerkPots <= 0 || g.zerkT > 0 || g.zerk >= ZERK_MAX || g.members[0].down) return false;
  g.zerkPots--; zerkFill(g, ZERK_POTION_FILL);
  g.fx.push({ type: 'text', x: g.members[0].x, y: g.members[0].y - 62, text: 'Zerk dolduruldu', color: '#ff9a8a', size: 14, t: 1.1 });
  return true;
}
function buyZerkPotion(g, count) {
  if (serviceAt(g) !== 'potion') return 0;
  const price = zerkPotionPrice(g);
  const n = Math.min(count, POTION_MAX - g.zerkPots, Math.floor(g.gold / price));
  if (n <= 0) return 0;
  g.gold -= n * price; g.zerkPots += n; return n;
}
function toggleMount(g) {
  if (g.mounted) { g.mounted = false; return true; }
  const h = g.members[0];
  if (spiritActive(g) || !mountKind(g) || h.down || g.mobs.some(m => m.aggro !== null) || g.duel) return false;
  g.mounted = true; h.targetId = h.engagedId = null; return true;
}
const AURAS = {
  rune:     { name: 'Rün Halesi',     price: 1200, info: 'Ayak altında dönen mavi rünler' },
  cicek:    { name: 'Çiçek Halesi',   price: 1500, info: 'Ayak altında açan çiçekler' },
  yildiz:   { name: 'Yıldız Halesi',  price: 2000, info: 'Çevrende dönen yıldızlar' },
  yildirim: { name: 'Fırtına Halesi', price: 2500, info: 'Çıtırdayan mor şimşekler' },
  kor:      { name: 'Kor Halesi',     price: 3000, info: 'Yanan halka ve yükselen kıvılcımlar' },
  samanyolu: { name: 'Samanyolu Halesi', price: 2100, info: 'Yörüngede dolanan mor ve mavi yıldızlar' },
  seherhalkasi: { name: 'Seher Halkası', price: 2400, info: 'İnce bakır halka ve yükselen güneş kıvılcımları' }
};
const GLOWS = {
  mavi:   { name: 'Buz Işıltısı',     price: 600,  info: 'Silah mavi ışık saçar', rgb: '90,190,255',  core: '#d8f2ff' },
  zumrut: { name: 'Zümrüt Işıltısı',  price: 800,  info: 'Silah yeşil ışık saçar', rgb: '80,240,140', core: '#dcffe6' },
  kizil:  { name: 'Kor Işıltısı',     price: 1000, info: 'Silah kızıl alevle parlar', rgb: '255,90,50', core: '#ffe0c8' },
  mor:    { name: 'Gölge Işıltısı',   price: 1200, info: 'Silah mor enerji saçar', rgb: '180,100,255', core: '#efdcff' },
  altin:  { name: 'Güneş Işıltısı',   price: 2000, info: 'Silah altın gibi parlar', rgb: '255,205,60',  core: '#fff6c4' }
};
const COSMETICS = {
  outfit: { tab: 'Kıyafetler',     items: OUTFITS },
  wings:  { tab: 'Kanatlar',       items: WINGS },
  pet:    { tab: 'Yoldaşlar',      items: PETS },
  aura:   { tab: 'Haleler',        items: AURAS }
};
const noLook = () => ({ ...Object.fromEntries(Object.keys(COSMETICS).map(slot => [slot, null])), dye: null, skin: null, hair: null });
const HIDE_KEYS = ['outfit', 'wings', 'aura', 'pet', 'gloves', 'cape'];
function ownedLook(g, m) {
  const look = { ...m?.look };
  for (const slot of Object.keys(COSMETICS)) {
    if (look[slot] && (!isCosmetic(slot, look[slot]) || !owns(g, slot, look[slot]))) look[slot] = null;
  }
  return look;
}
function shownLook(g, m) {
  const look = ownedLook(g, m);
  for (const slot of Object.keys(COSMETICS)) if (g.hide?.[slot] || g.hideLook === true) look[slot] = null;
  return look;
}   // görünmez: özellikler sürer, yalnızca çizim gizlenir
const isCosmetic = (slot, key) => Object.hasOwn(COSMETICS, slot) && Object.hasOwn(COSMETICS[slot].items, key);
const owns = (g, slot, key) => g.wardrobe.includes(slot + ':' + key);
const LOOK_PERK_MAX = 4, LOOK_PERK_PCT = 3, LOOK_PERK_COST = 50;
function appearanceItem(slot, key) {
  if (!key) return null;
  if (Object.hasOwn(COSMETICS, slot)) return COSMETICS[slot].items[key] || null;
  const tables = { gloves:GLOVES, cape:CAPES, banner:BANNERS, title:STORE_TITLES };
  const table = Object.hasOwn(tables, slot) ? tables[slot] : null;
  return table && Object.hasOwn(table, key) && !table[key].special ? table[key] : null;
}
const appearancePerks = (g, slot, key) => g.appearancePerks?.[slot + ':' + key] || [];
function appearancePerkText(g, slot, key) {
  const counts = {};
  for (const attr of appearancePerks(g, slot, key)) counts[attr] = (counts[attr] || 0) + 1;
  return Object.entries(counts).map(([attr, count]) => `${ATTRS[attr].name} +%${count * LOOK_PERK_PCT}`).join(' · ') || 'Hazır özellik yok';
}
function activeAppearanceItems(g, m) {
  const expired = (end, now) => !!end && end <= now;
  const now = Date.now(), items = [];
  for (const slot of Object.keys(COSMETICS)) {
    const key = m.look?.[slot];
    if (key && owns(g, slot, key) && !expired(g.wardExp[slot + ':' + key], now)) items.push([slot, key]);
  }
  const glove = m.gear?.gloves;
  if (glove && !expired(glove.exp, now) && !isBroken(glove)) items.push(['gloves', glove.type]);
  const cape = capeWorn(g);
  if (cape && !g.honorLead && !expired(g.capeExp[cape], now)) items.push(['cape', cape]);
  if (g.banner && g.banners.includes(g.banner) && !expired(g.itemExp['banner:' + g.banner], now)) items.push(['banner', g.banner]);
  if (g.sTitle && g.sTitles.includes(g.sTitle) && !expired(g.itemExp['title:' + g.sTitle], now)) items.push(['title', g.sTitle]);
  return items;
}
function chosenAppearancePerk(g, m, attr) {
  if (!g.appearancePerks || !Object.keys(g.appearancePerks).length) return 0;
  return activeAppearanceItems(g, m).reduce((total, [slot, key]) =>
    total + appearancePerks(g, slot, key).filter(key => key === attr).length * LOOK_PERK_PCT, 0);
}
function addAppearancePerk(g, m, id, attr) {
  if (!g.members.includes(m) || serviceAt(g) !== 'smith' || !Object.hasOwn(ATTRS, attr) || g.gems < LOOK_PERK_COST) return false;
  const entry = activeAppearanceItems(g, m).find(([slot, key]) => slot + ':' + key === id && appearanceItem(slot, key));
  if (!entry) return false;
  const current = appearancePerks(g, ...entry);
  if (current.length >= LOOK_PERK_MAX) return false;
  g.gems -= LOOK_PERK_COST;
  g.appearancePerks[id] = [...current, attr];
  return true;
}

function removeAppearancePerk(g, m, id, attr) {
  if (!g.members.includes(m) || serviceAt(g) !== 'smith' || g.gems < LOOK_PERK_COST) return false;
  const entry = activeAppearanceItems(g, m).find(([slot, key]) => slot + ':' + key === id && appearanceItem(slot, key));
  if (!entry) return false;
  const current = appearancePerks(g, ...entry);
  const index = current.indexOf(attr);
  if (index < 0) return false;
  g.gems -= LOOK_PERK_COST;
  const next = current.filter((_, i) => i !== index);
  if (next.length) g.appearancePerks[id] = next;
  else delete g.appearancePerks[id];
  return true;
}

// Süre seçenekleri: 7 gün %35, 15 gün %65, 30 gün tam fiyat
const RENT_DAYS = [7, 15, 30], RENT_SHARE = { 7: 0.35, 15: 0.65, 30: 1 };
const rentCost = (item, days) => Math.max(1, Math.round(gemCost(item) * RENT_SHARE[days]));
function buyCosmetic(g, slot, key, days = 30) {
  if (!isCosmetic(slot, key) || !RENT_DAYS.includes(days) || owns(g, slot, key) || g.gems < rentCost(COSMETICS[slot].items[key], days)) return false;
  g.gems -= rentCost(COSMETICS[slot].items[key], days);
  g.wardrobe.push(slot + ':' + key);
  g.wardExp[slot + ':' + key] = Date.now() + days * 864e5;
  return true;
}
// Mağaza eldivenleri (süreli eşya): satın alınca çantaya ya da boş eldiven yuvasına girer, süre bitince silinir
const GLOVE_GEMS = 120; // 30 günlük fiyat; 15 gün %65, 7 gün %35
const gloveCost = days => Math.max(1, Math.round(GLOVE_GEMS * RENT_SHARE[days]));
function buyGlove(g, m, key, days) {
  if (!Object.hasOwn(GLOVES, key) || !RENT_DAYS.includes(days) || !g.members.includes(m) || g.gems < gloveCost(days)) return false;
  if (m.bag.length >= BAG_SIZE && m.gear.gloves) return false;
  const it = makeItem(g, key, 2, Math.max(1, g.level));
  it.exp = Date.now() + days * 864e5;
  g.gems -= gloveCost(days);
  if (!m.gear.gloves) m.gear.gloves = it; else m.bag.push(it);
  return true;
}
function expireRented(g, now = Date.now()) {
  const gone = [], dead = it => it && it.exp && it.exp <= now;
  for (const m of g.members) {
    for (const slot in m.gear) if (dead(m.gear[slot])) { gone.push(m.gear[slot]); m.gear[slot] = null; }
    m.bag = m.bag.filter(it => { if (dead(it)) { gone.push(it); return false; } return true; });
  }
  g.mail = g.mail.filter(it => { if (dead(it)) { gone.push(it); return false; } return true; });
  g.stock = g.stock.filter(it => !dead(it));
  return gone;
}
// Mağaza görünümleri süreli satılır (30 gün); süre bitince silinir ve yeniden elmasla alınır. 0 = süresiz (GM)
const COSMETIC_DAYS = 30, COSMETIC_MS = COSMETIC_DAYS * 864e5;
const cosmeticLeft = (g, slot, key, now = Date.now()) => g.wardExp[slot + ':' + key] === 0 ? Infinity : (g.wardExp[slot + ':' + key] || 0) - now;
function expireCosmetics(g, now = Date.now()) {
  const gone = g.wardrobe.filter(id => g.wardExp[id] !== 0 && !((g.wardExp[id] || 0) > now));
  if (!gone.length) return gone;
  g.wardrobe = g.wardrobe.filter(id => !gone.includes(id));
  for (const id of gone) delete g.wardExp[id];
  for (const m of g.members) for (const slot in COSMETICS) if (m.look[slot] && gone.includes(slot + ':' + m.look[slot])) m.look[slot] = null;
  return gone;
}

// key boşsa o yuva çıkarılır
function wearCosmetic(g, m, slot, key) {
  if (!Object.hasOwn(COSMETICS, slot) || (key && !owns(g, slot, key))) return false;
  m.look[slot] = key || null;
  return true;
}

// ---- Mağaza eklentileri: günlük fırsat, boya, lonca sancağı, sandık, geri alım ----
const DEAL_OFF = 0.3, DEAL_COUNT = 3, NOT_FOR_SALE = ['pet:yarikat'];
const dayHash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const allCosmeticIds = () => Object.entries(COSMETICS).flatMap(([slot, c]) => Object.keys(c.items).map(k => slot + ':' + k)).filter(id => !NOT_FOR_SALE.includes(id));
const dealsOf = (day = dayKey()) => allCosmeticIds().sort((a, b) => dayHash(day + a) - dayHash(day + b)).slice(0, DEAL_COUNT);
const dealCost = id => { const [sl, k] = id.split(':'); return Math.max(1, Math.round(rentCost(COSMETICS[sl].items[k], 30) * (1 - DEAL_OFF))); };
function buyDeal(g, id, day = dayKey()) {
  if (!dealsOf(day).includes(id) || owns(g, ...id.split(':'))) return false;
  if (g.deals.day !== day) g.deals = { day, bought: [] };
  const cost = dealCost(id); if (g.gems < cost || g.deals.bought.includes(id)) return false;
  g.gems -= cost; g.deals.bought.push(id); g.wardrobe.push(id); g.wardExp[id] = Date.now() + 30 * 864e5;
  return true;
}
// Boya: kanat ve halenin rengini değiştirir (bir kere alınır, süresizdir)
const DYES = { kizil: { name: 'Kızıl', deg: -50, c: '#ff6a4a' }, altin: { name: 'Altın', deg: 30, c: '#ffd25a' }, zumrut: { name: 'Zümrüt', deg: 95, c: '#5be08a' }, turkuaz: { name: 'Turkuaz', deg: 150, c: '#4fe0e0' }, gece: { name: 'Gece Mavisi', deg: 200, c: '#5a7aff' }, mor: { name: 'Mor', deg: 255, c: '#a86bff' }, gul: { name: 'Gül', deg: 315, c: '#ff7ab8' },
  inci: { name:'İnci Mavisi', deg:158, c:'#bfdcf8' } };
// Boya, sancak, unvan ve savaş peti süreli satılır (7, 15 ya da 30 gün); eski kayıttakiler süresiz kalır
const timedCost = (base30, days) => Math.max(1, Math.round(base30 * RENT_SHARE[days]));
const itemLeft = (g, id) => g.itemExp[id] ? g.itemExp[id] - Date.now() : Infinity;
const bannerCost = days => timedCost(BANNER_GEMS, days);
const titleCost = (t, days) => timedCost(Math.round(t.gems * 0.25), days), apetCost = (kind, days) => timedCost(Math.round(APETS[kind].gems * 0.25), days);
const apetExpired = p => !!(p && p.exp && p.exp <= Date.now());
function wearDye(g, m, key) {
  if (key && !g.dyes.includes(key)) return false;
  m.look.dye = key || null; return true;
}
// Lonca sancağı: loncadaki karakterin yanında dalgalanır
const BANNER_GEMS = 5;   // 30 günlük fiyat
// Sancak özellikleri: sancak takılıyken ve bir loncadaysan (sancak lonca ile dalgalanır) kalıcı küçük bonus
const BANNERS = { kurt: { name: 'Kurt Sancağı', c1: '#3b5a8c', c2: '#dfe8ff', emb: 'kurt' }, alev: { name: 'Alev Sancağı', c1: '#a3361f', c2: '#ffd25a', emb: 'alev' }, yildiz: { name: 'Yıldız Sancağı', c1: '#2d2a5e', c2: '#ffe9a8', emb: 'yildiz' }, ay: { name: 'Hilal Sancağı', c1: '#1f6a55', c2: '#f2fff8', emb: 'ay' }, kilic: { name: 'Kılıç Sancağı', c1: '#4a4a52', c2: '#ff9a7a', emb: 'kilic' }, kartal: { name: 'Kartal Sancağı', c1: '#6b3a8c', c2: '#ffe27a', emb: 'kartal' }, kar: { name: 'Kar Sancağı', c1: '#2f7aa8', c2: '#ffffff', emb: 'yildiz' }, lonca: { name: 'Lonca Sancağı', c1: '#7a1f3d', c2: '#ffe9a8', emb: 'kilic', special: true }, altin: { name: 'Altın Sancak', c1: '#c79a2a', c2: '#3b2a10', emb: 'kartal' },
  turna: { name:'Turna Sancağı', c1:'#2b716c', c2:'#effbcf', emb:'turna' } };
function buyBanner(g, key, days = 30) {
  if (!Object.hasOwn(BANNERS, key) || BANNERS[key].special || !RENT_DAYS.includes(days) || g.banners.includes(key) || g.gems < bannerCost(days)) return false;
  g.gems -= bannerCost(days); g.banners.push(key); g.banner = key; g.itemExp['banner:' + key] = Date.now() + days * 864e5; return true;
}
function wearBanner(g, key) { if (key && !g.banners.includes(key)) return false; g.banner = key || null; return true; }
// Sandık: 25 elmas; her 10. açılış kesin görünüm verir
const CHEST_GEMS = 25, CHEST_PITY = 10;
function openStoreChest(g, rnd = Math.random) {
  if (g.gems < CHEST_GEMS) return null;
  g.gems -= CHEST_GEMS; g.sandik.n++;
  const pity = g.sandik.n % CHEST_PITY === 0, r = pity ? 0 : rnd();
  const addTal = n => { g.talismans = Math.min(TALISMAN_MAX, g.talismans + n); return { kind: 'tal', text: `${n} Koruma Tılsımı` }; };
  let res;
  if (r < 0.3) {
    const free = allCosmeticIds().filter(id => !owns(g, ...id.split(':')));
    if (!free.length) res = addTal(4);
    else { const id = free[Math.floor(rnd() * free.length)], days = pity ? 30 : 7, [sl, k] = id.split(':'); g.wardrobe.push(id); g.wardExp[id] = Date.now() + days * 864e5; res = { kind: 'look', text: `${COSMETICS[sl].items[k].name} (${days} gün)`, id }; }
  } else if (r < 0.55) res = addTal(3 + Math.floor(rnd() * 4));
  else if (r < 0.75) { const keys = Object.keys(SCROLLS).filter(k => !SCROLLS[k].honor), k = keys[Math.floor(rnd() * keys.length)]; g.scrolls[k] = Math.min(SCROLL_MAX, g.scrolls[k] + 1); res = { kind: 'scroll', text: SCROLLS[k].name }; }
  else if (r < 0.8) {
    const count = Math.min(3, ORE_MAX - g.fineOres);
    if (count > 0) { g.fineOres += count; res = { kind:'ore', text:`${count} Parlak Güç Cevheri` }; }
    else res = addTal(2);
  } else if (r < 0.9) { const n = 5 + Math.floor(rnd() * 6); g.ores = Math.min(ORE_MAX, g.ores + n); res = { kind: 'ore', text: `${n} Güç Cevheri` }; }
  else if (r < 0.97) { const free = Object.keys(DYES).filter(k => !g.dyes.includes(k)); if (free.length) { const k = free[Math.floor(rnd() * free.length)]; g.dyes.push(k); res = { kind: 'dye', text: `${DYES[k].name} boya` }; } else { g.gems += 20; res = { kind: 'gems', text: '20 elmas' }; } }
  else { g.gems += 60; res = { kind: 'gems', text: '60 elmas (büyük ikramiye)' }; }
  g.sandik.last = res.text; return res;
}
// İstek listesi, mağaza serisi, hafta sonu paketi, hediye
const WISH_MAX = 12;
function toggleWish(g, id) {
  if (!allCosmeticIds().includes(id)) return false;
  const i = g.wish.indexOf(id);
  if (i >= 0) g.wish.splice(i, 1); else if (g.wish.length < WISH_MAX) g.wish.push(id); else return false;
  return true;
}
function wishAlerts(g, day = dayKey()) {
  if (g.wishNote === day) return [];
  g.wishNote = day;
  return dealsOf(day).filter(id => g.wish.includes(id) && !owns(g, ...id.split(':')));
}
const dayKeyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function storeVisit(g, now = new Date()) {
  const today = dayKeyOf(now), y = new Date(now); y.setDate(y.getDate() - 1);
  if (g.visit.day === today) return null;
  g.visit.n = g.visit.day === dayKeyOf(y) ? Math.min(9999, g.visit.n + 1) : 1; g.visit.day = today;
  if (g.visit.n % 7 === 0) { g.gems += 5; g.talismans = Math.min(TALISMAN_MAX, g.talismans + 1); return { n: g.visit.n, text: '7. gün ödülü: 5 elmas + 1 Koruma Tılsımı' }; }
  g.gems += 1; return { n: g.visit.n, text: '+1 elmas' };
}
const WEEKEND_OFF = 0.4;
const weekendOn = (d = new Date()) => d.getDay() === 0 || d.getDay() === 6;
const weekendIds = (d = new Date()) => { const k = weekKey(d); return allCosmeticIds().sort((a, b) => dayHash('W' + k + a) - dayHash('W' + k + b)).slice(0, 3); };
const weekendCost = (g, d = new Date()) => Math.max(1, Math.round(weekendIds(d).filter(id => !owns(g, ...id.split(':'))).reduce((a, id) => { const [sl, k] = id.split(':'); return a + rentCost(COSMETICS[sl].items[k], 30); }, 0) * (1 - WEEKEND_OFF)));
function buyWeekend(g, d = new Date()) {
  if (!weekendOn(d)) return false;
  const k = weekKey(d); if (g.wk.key !== k) g.wk = { key: k, bought: false };
  const ids = weekendIds(d).filter(id => !owns(g, ...id.split(':')));
  if (g.wk.bought || !ids.length) return false;
  const cost = weekendCost(g, d); if (g.gems < cost) return false;
  g.gems -= cost; g.wk.bought = true;
  for (const id of ids) { g.wardrobe.push(id); g.wardExp[id] = Date.now() + 30 * 864e5; }
  return true;
}
function giftSend(S, g, toPid, id) {
  if (!allCosmeticIds().includes(id)) return 'Hediye geçersiz';
  if (typeof toPid !== 'string' || !/^[a-z0-9]{6,20}$/i.test(toPid) || toPid === g.pid) return 'Alıcı seç';
  const [sl, k] = id.split(':'), cost = rentCost(COSMETICS[sl].items[k], 30);
  if (g.gems < cost) return `${cost} elmas gerekir`;
  g.gems -= cost; (S.inbox[toPid] = S.inbox[toPid] || []).push({ gift: id, from: String(g.heroName || '').slice(0, 16) });
  return '';
}
// Geri alım: satılan son 10 eşya, satış fiyatının 1,25 katına geri alınabilir
const BUYBACK_MAX = 10, BUYBACK_MUL = 1.25;
const buybackCost = e => Math.ceil(e.gold * BUYBACK_MUL);
function buybackBuy(g, m, idx) {
  const e = g.buyback[idx];
  if (serviceAt(g) !== 'merchant' || !e || g.gold < buybackCost(e) || m.bag.length >= BAG_SIZE) return false;
  g.gold -= buybackCost(e); m.bag.push(e.it); g.buyback.splice(idx, 1);
  return true;
}

// ---- İkinci uzmanlık (60. seviyeden sonra, sınıf başına 2 yol) ve görünüm seçenekleri ----
const SPEC_LEVEL = 60, SPEC_RESET_GEMS = 50;
const SPECS = {
  savasci:   [{ key: 'kale', name: 'Kale Muhafızı', info: 'Dayanıklılık: savunma +10, can +12', perks: { def: 10, hp: 12 } }, { key: 'yikici', name: 'Yıkıcı', info: 'Hasar: saldırı +10, kritik +6, kritik hasarı +15', perks: { atkp: 10, crit: 6, cdmg: 15 } }],
  suikastci: [{ key: 'golge', name: 'Gölge', info: 'Kritik odaklı: kritik +10, kritik hasarı +25', perks: { crit: 10, cdmg: 25 } }, { key: 'zehirci', name: 'Zehirci', info: 'Sürekli hasar: saldırı +10, hız +8, can +6', perks: { atkp: 10, haste: 8, hp: 6 } }],
  okcu:      [{ key: 'nisanci', name: 'Nişancı', info: 'Tek vuruş: kritik +8, kritik hasarı +20, saldırı +5', perks: { crit: 8, cdmg: 20, atkp: 5 } }, { key: 'yagmur', name: 'Ok Yağmuru', info: 'Hız: saldırı hızı +12, saldırı +8', perks: { haste: 12, atkp: 8 } }],
  buyucu:    [{ key: 'alev', name: 'Alev Ustası', info: 'Patlama: büyü gücü +14, kritik +5', perks: { magp: 14, crit: 5 } }, { key: 'bilge', name: 'Bilge', info: 'Akıl: büyü gücü +8, MP +25, hız +6', perks: { magp: 8, mp: 25, haste: 6 } }],
  sifaci:    [{ key: 'sifa', name: 'Şifa Ustası', info: 'Koruma: büyü gücü +8, can +12, savunma +6', perks: { magp: 8, hp: 12, def: 6 } }, { key: 'isik', name: 'Işık Rahibi', info: 'Işık: büyü gücü +14, hız +8', perks: { magp: 14, haste: 8 } }],
  mizrakli:  [{ key: 'sancak', name: 'Sancaktar', info: 'Önder: savunma +8, can +10, saldırı +6', perks: { def: 8, hp: 10, atkp: 6 } }, { key: 'ejder', name: 'Ejder Mızrağı', info: 'Hız ve hasar: saldırı +12, hız +8, kritik +4', perks: { atkp: 12, haste: 8, crit: 4 } }],
  kam:       [{ key: 'ruh', name: 'Ruh Çağırıcı', info: 'Ruhlar: büyü gücü +12, MP +20, can +6', perks: { magp: 12, mp: 20, hp: 6 } }, { key: 'dogal', name: 'Doğa Kâhini', info: 'Doğa: büyü gücü +8, savunma +8, can +12', perks: { magp: 8, def: 8, hp: 12 } }]
};
const specOf = m => (SPECS[m.role] || []).find(s => s.key === m.spec) || null;
const specPerk = (m, key) => specOf(m)?.perks[key] || 0;
function pickSpec(g, m, key) {
  if (g.level < SPEC_LEVEL) return `${SPEC_LEVEL}. seviyeden sonra seçilir`;
  if (m.spec) return 'Zaten bir uzmanlığın var';
  if (!(SPECS[m.role] || []).some(s => s.key === key)) return 'Geçersiz uzmanlık';
  changeStats(g, m, () => { m.spec = key; });
  return '';
}
function resetSpec(g, m) {
  if (!m.spec) return 'Uzmanlık yok';
  if (g.gems < SPEC_RESET_GEMS) return `${SPEC_RESET_GEMS} elmas gerekir`;
  g.gems -= SPEC_RESET_GEMS; changeStats(g, m, () => { m.spec = null; });
  return '';
}
const SKIN_TONES = [['#ffe2c2', '#e8ae82'], ['#f6cfa4', '#d99a6c'], ['#e0ac80', '#b87a50'], ['#c58b62', '#94603c'], ['#8d5a3a', '#5e3a22'], ['#f4d6d0', '#d9a8a6']];
const HAIR_TONES = ['#1d1620', '#3b2a1c', '#6a4426', '#a8662c', '#d9a441', '#e8e2f8', '#c4562a', '#7b4cc8', '#2f7dd0', '#2fb386'];
function setLook(m, field, i) {
  const arr = field === 'skin' ? SKIN_TONES : HAIR_TONES;
  if (i === null) { m.look[field] = null; return true; }
  if (!Number.isInteger(i) || i < 0 || i >= arr.length) return false;
  m.look[field] = i; return true;
}

// ---- Altın, iksir ve dükkanlar ----
const START_GOLD = 150, START_POTIONS = 10;
const GOLD = { kurt: [3, 6], orumcek: [3, 7], iskelet: [5, 9], akrep: [6, 10], golem: [7, 12], yeti: [9, 15],
  domuz: [4, 7], haydut: [10, 15], mantar: [11, 17], hayalet: [12, 18], ifrit: [15, 22], drake: [19, 28],
  kaktus: [5, 8], ayi: [7, 11], harpi: [10, 15], kristal: [16, 24] };
const POTIONS = {
  hp: { name: 'HP iksiri', price: 12, auto: 0.45, restore: 0.4 }, // auto: bu oranın altında kendiliğinden içilir
  mp: { name: 'MP iksiri', price: 8, auto: 0.2, restore: 0.35 }
};
const POTION_COOLDOWN = 6, POTION_MAX = 200;
const XL_POTION = { pack: 10000, price: 100, limit: 1000000 };
const POTION_VARIANTS = {
  smallHp: { kind: 'hp', size: 'Ufak', restore: .20, factor: .5 },
  smallMp: { kind: 'mp', size: 'Ufak', restore: .15, factor: .5 },
  mediumHp: { kind: 'hp', size: 'Orta', restore: .30, factor: .75 },
  mediumMp: { kind: 'mp', size: 'Orta', restore: .25, factor: .75 },
  hp: { kind: 'hp', size: 'Büyük', restore: POTIONS.hp.restore, factor: 1 },
  mp: { kind: 'mp', size: 'Büyük', restore: POTIONS.mp.restore, factor: 1 },
  strongHp: { kind: 'hp', size: 'XL', restore: .45 },
  strongMp: { kind: 'mp', size: 'XL', restore: .40 }
};
const potionName = key => {
  const p = POTION_VARIANTS[key];
  return `${p.size} ${p.kind === 'hp' ? 'Can' : 'Mana'} İksiri`;
};
const potionCount = (g, key) => g.potions[key] || 0;
function potionKey(g, kind) {
  if (g.potionSlots?.[kind]) return g.potionSlots[kind];
  const suffix = kind === 'hp' ? 'Hp' : 'Mp';
  return ['strong' + suffix, kind, 'medium' + suffix, 'small' + suffix].find(key => potionCount(g, key) > 0) || kind;
}
const potionStock = (g, kind) => potionCount(g, potionKey(g, kind));
function bindPotion(g, key, kind) {
  if (!Object.hasOwn(POTION_VARIANTS, key) || POTION_VARIANTS[key].kind !== kind || !potionCount(g, key)) return false;
  (g.potionSlots ||= {})[kind] = key;
  return true;
}
const canBuyXlPotion = (g, key) => Object.hasOwn(POTION_VARIANTS, key) && POTION_VARIANTS[key].size === 'XL'
  && g.gems >= XL_POTION.price && potionCount(g, key) + XL_POTION.pack <= XL_POTION.limit;
function buyXlPotion(g, key) {
  if (!canBuyXlPotion(g, key)) return false;
  g.gems -= XL_POTION.price;
  g.potions[key] = potionCount(g, key) + XL_POTION.pack;
  return true;
}
const mixedPotionKeys = ['strongHp', 'strongMp'];
const canBuyMixedPotion = g => g.gems >= XL_POTION.price &&
  mixedPotionKeys.every(key => potionCount(g, key) + XL_POTION.pack / 2 <= XL_POTION.limit);
function buyMixedPotion(g) {
  if (!canBuyMixedPotion(g)) return false;
  g.gems -= XL_POTION.price;
  for (const key of mixedPotionKeys) g.potions[key] = potionCount(g, key) + XL_POTION.pack / 2;
  return true;
}
const DURABILITY = [60, 80, 100, 130, 180, 240]; // nadirliğe göre silah dayanıklılığı
const ARMOR_SLOTS = ['armor', 'helmet', 'legs', 'boots', 'hands'];   // zırh parçaları da yıpranır (hasar alınca)
const ARMOR_WEAR = 0.05;               // alınan her vuruşta rastgele bir zırh parçasından düşer
const hasDur = it => !!it && (it.slot === 'weapon' || ARMOR_SLOTS.includes(it.slot));
const WEAR = 0.06;                      // her vuruşta (şifacıda her iyileştirmede) azalan miktar

const inTown = e => dist(e, TOWN) < TOWN.r;
const serviceAt = g => {
  const h = g.members[0];
  return h.down ? null : dist(h, INN_NPC) <= SHOP_REACH ? 'inn' : Object.keys(SHOPS).find(key => dist(h, SHOPS[key]) <= SHOP_REACH) || null;
};
const isWeapon = it => it.slot === 'weapon';
const isBroken = it => !!it && hasDur(it) && !it.starter && it.dur <= 0; // acemi silah hiç kırılmaz
const itemValue = it => Math.round([10, 30, 90, 250, 900, 2400][it.rarity] * (1 + 0.15 * (it.level - 1)));
// Yıpranmış silah daha ucuza satılır. Acemi silahı da satılır ama neredeyse para etmez.
const STARTER_VALUE = 3;
const plusWorth = it => { const n = it.plus || 0; return 1 + 0.35 * n + 0.1 * n * n; };   // her + değeri belirgin artırır: +1 ×1,45 · +3 ×2,95 · +5 ×5,25 · +8 ×10,2
const sellPrice = it => it.exp ? 0 : Math.max(1, Math.round(((it.starter ? STARTER_VALUE * plusWorth(it) : itemValue(it) * plusWorth(it)) + linesWorth(it) * 0.5) * (hasDur(it) && it.maxDur ? 0.5 + 0.5 * it.dur / it.maxDur : 1)));
// Tüccarın satış fiyatı alış fiyatının hep çok üstündedir; epik ve üstü belirgin biçimde pahalıdır
const buyPrice = it => (itemValue(it) + linesWorth(it)) * (it.rarity >= 2 ? 10 : 4);
// Satarken ya da bırakırken onay istenen eşyalar
const isPrecious = it => it.rarity >= 2 || (it.plus || 0) >= 3 || linesOf(it).some(l => l.grade >= 2);
const repairCost = it => hasDur(it) && it.dur < it.maxDur ? Math.max(1, Math.ceil(itemValue(it) * 0.5 * (1 - it.dur / it.maxDur))) : 0;
const potionPrice = (g, key) => {
  const p = POTION_VARIANTS[key];
  return Math.round(POTIONS[p.kind].price * p.factor * (1 + 0.06 * (g.level - 1)));
};

function goldDrop(g, mob, random = Math.random) {
  if (mob.boss) return 110 + 35 * (mob.boss - 1);
  const [low, high] = GOLD[mob.kind];
  return Math.round((low + random() * (high - low)) * (1 + 0.1 * (Math.max(g.level, mob.lv || 1) - 1)));
}

function buyPotion(g, kind, count) {
  const p = Object.hasOwn(POTION_VARIANTS, kind) && POTION_VARIANTS[kind];
  if (serviceAt(g) !== 'potion' || !p?.factor || !Number.isSafeInteger(count) || count < 1) return 0;
  const price = potionPrice(g, kind);
  const n = Math.min(count, POTION_MAX - potionCount(g, kind), Math.floor(g.gold / price));
  if (n <= 0) return 0;
  g.gold -= n * price; g.potions[kind] = potionCount(g, kind) + n;
  return n;
}

function drinkPotion(g, m, kind) {
  // Can ya da MP doluyken de içilebilir: iksirin verdiği güç için
  if (m.down || potionStock(g, kind) <= 0 || m.potionCd[kind] > 0) return false;
  const key = potionKey(g, kind), potion = POTION_VARIANTS[key];
  const max = kind === 'hp' ? maxHp(g, m) : maxMp(g, m), tonic = TONICS[kind];
  g.potions[key]--; m.potionCd[kind] = POTION_COOLDOWN;
  if (kind === 'hp' && DEBUFFS.some(k => m.buffs[k])) { DEBUFFS.forEach(k => delete m.buffs[k]); g.fx.push({ type: 'text', x: m.x, y: m.y - 80, text: 'Arındın', color: '#9be8a0', size: 14, t: 1.1 }); g.fx.push({ type: 'heal', x: m.x, y: m.y, x2: m.x, y2: m.y, t: 0.4 }); }
  const before = m[kind];
  const restore = max * potion.restore;
  m[kind] = Math.min(max, before + (kind === 'hp' ? Math.max(1, Math.round(restore)) : restore));
  const amount = m[kind] - before;
  if (kind === 'hp' && amount > 0) g.fx.push({ type: 'text', x: m.x, y: m.y - 42, text: '+' + Math.max(1, Math.round(amount)) + ' Can', color: '#9be8a0', size: 14, t: 1.1 });
  if (!m.buffs[tonic.buff]) g.fx.push({ type: 'text', x: m.x, y: m.y - 62, text: tonic.name, color: tonic.color, size: 14, t: 1.1 });
  addBuff(m, tonic.buff, TONIC_TIME, 0);
  g.fx.push({ type: 'potion', x: m.x, y: m.y, color: potion.size === 'XL' ? '#ffc36b' : kind === 'hp' ? '#ff7676' : '#74bcff', t: 0.7 });
  return true;
}

function wearArmor(g, m) {
  const worn = ARMOR_SLOTS.map(k => m.gear[k]).filter(it => it && !it.starter && it.dur > 0);
  if (!worn.length) return;
  const it = worn[Math.floor(Math.random() * worn.length)];
  it.dur = Math.max(0, Math.round((it.dur - ARMOR_WEAR) * 100) / 100);
  if (!it.dur) g.fx.push({ type: 'banner', text: ROLES[m.role].name + ' ' + ITEM_TYPES[it.type].name + ' kırıldı, demirciye git', color: '#ffb4a8', size: 18, t: 3 });
}

function wearWeapon(g, m) {
  const w = m.gear.weapon;
  if (!w || w.starter || w.dur <= 0) return;
  w.dur = Math.max(0, Math.round((w.dur - WEAR) * 100) / 100);
  if (!w.dur) {
    g.fx.push({ type: 'banner', text: ROLES[m.role].name + ' silahı kırıldı, demirciye git', color: '#ffb4a8', size: 20, t: 3.5 });
  }
}

// Tamir edilebilecek silahlar: önce kuşanılanlar
function repairList(g) {
  const list = [];
  g.members.forEach(m => { for (const slot in m.gear) { const it = m.gear[slot]; if (it && repairCost(it)) list.push({ m, it, worn: true }); } });
  g.members.forEach(m => m.bag.forEach(it => { if (repairCost(it)) list.push({ m, it, worn: false }); }));
  return list;
}

function repairItem(g, it) {
  const cost = repairCost(it);
  if (serviceAt(g) !== 'smith' || !cost || g.gold < cost) return false;
  g.gold -= cost; it.dur = it.maxDur;
  return true;
}

// Altın yettiği kadarını tamir eder
function repairAll(g) {
  return repairList(g).filter(entry => repairItem(g, entry.it)).length;
}

// Depo: şehirdeki Depocu'da eşya saklanır (en fazla DEPOT_SIZE); giyilen eşya depoya konmaz
const DEPOT_BASE = 60;
const DEPOT_BAGS = { d1: { name: 'Depo Rafı', plus: 20, gems: 40 }, d2: { name: 'Ambar Dolabı', plus: 30, gems: 90 }, d3: { name: 'Kervan Ambarı', plus: 40, gems: 160 }, d4: { name: 'Kadim Hazine Odası', plus: 60, gems: 300 },
  d5: { name:'Kale Arşivi', plus:45, gems:420 } };
const DEPOT_ORDER = Object.keys(DEPOT_BAGS);
const depotSize = g => DEPOT_BASE + g.dbags.reduce((a, k) => a + (DEPOT_BAGS[k]?.plus || 0), 0);
const depotNext = g => DEPOT_ORDER.find(k => !g.dbags.includes(k)) || null;
function buyDepotBag(g, key) {
  if (key !== depotNext(g) || g.gems < DEPOT_BAGS[key].gems) return false;
  g.gems -= DEPOT_BAGS[key].gems; g.dbags.push(key); return true;
}
function vaultMove(g, amount, out) {
  amount = Math.floor(amount);
  if (serviceAt(g) !== 'depot' || !(amount > 0)) return false;
  if (out) { amount = Math.min(amount, g.vault); g.vault -= amount; g.gold += amount; }
  else { amount = Math.min(amount, g.gold); g.gold -= amount; g.vault += amount; }
  return amount > 0;
}
function depositItem(g, m, id) {
  const it = m.bag.find(x => x.id === id);
  if (serviceAt(g) !== 'depot' || !it || it.exp || g.depot.length >= depotSize(g)) return false;   // süreli eşya depoda süresini boşa harcar, konmaz
  m.bag = m.bag.filter(x => x !== it); g.depot.push(it);
  return true;
}
function withdrawItem(g, m, id) {
  const it = g.depot.find(x => x.id === id);
  if (serviceAt(g) !== 'depot' || !it || m.bag.length >= BAG_SIZE) return false;
  g.depot = g.depot.filter(x => x !== it); m.bag.push(it);
  return true;
}

const canSellAt = service => service === 'merchant' || service === 'smith';
const VENDOR_TRAY_SIZE = 16;
function vendorItem(m, id, slot = null) {
  const it = slot ? m.gear[slot] : m.bag.find(x => x.id === id);
  return it?.id === id && sellPrice(it) > 0 ? it : null;
}
function sellItem(g, m, id, slot = null) {
  const it = vendorItem(m, id, slot);
  if (!canSellAt(serviceAt(g)) || !it) return false;
  g.gold += sellPrice(it);
  g.buyback.unshift({ it: JSON.parse(JSON.stringify(it)), gold: sellPrice(it) }); g.buyback.length = Math.min(g.buyback.length, BUYBACK_MAX);
  if (slot) changeStats(g, m, () => { m.gear[slot] = null; });
  else discardItem(m, id);
  return true;
}

function sellVendorTray(g, entries) {
  const sold = { count: 0, gold: 0 };
  if (!entries.length || entries.length > VENDOR_TRAY_SIZE || !canSellAt(serviceAt(g))) return sold;
  const ids = new Set();
  const valid = entries.every(({ m, id, slot, price }) => {
    if (ids.has(id) || !g.members.includes(m)) return false;
    ids.add(id);
    const it = vendorItem(m, id, slot);
    return it && sellPrice(it) === price;
  });
  if (!valid) return sold;
  for (const { m, id, slot, price } of entries) {
    if (sellItem(g, m, id, slot)) { sold.count++; sold.gold += price; }
  }
  return sold;
}

// Toplu satış: oyuncu hangi grupların satılacağını ve iyi eşyaların saklanıp saklanmayacağını seçer
const SELL_GROUPS = [['acemi', 'Acemi'], ['0', 'Sıradan'], ['1', 'Nadir'], ['2', 'Epik'], ['3', 'Efsane']];
const SELL_DEFAULT = { acemi: true, 0: true, 1: true, 2: false, 3: false };
const sellGroup = it => it.starter ? 'acemi' : String(it.rarity);
// İyi eşya: birine takılınca onu güçlendirir ya da üzerinde Parlak veya Kusursuz özellik vardır
const isKeeper = (g, it) => linesOf(it).some(l => l.grade >= 2) || g.members.some(a => isUpgrade(a, it));
// Yalnızca çantadakiler satılır; üstte giyilen eşyalar listeye girmez
const bulkList = (g, pick = SELL_DEFAULT, keep = true) => g.members.flatMap(m => m.bag
  .filter(it => !it.exp && pick[sellGroup(it)] && !(keep && isKeeper(g, it)))
  .map(it => ({ m, it })));

function sellBulk(g, pick = SELL_DEFAULT, keep = true) {
  if (serviceAt(g) !== 'merchant') return { count: 0, gold: 0 };
  const list = bulkList(g, pick, keep), before = g.gold;
  list.forEach(({ m, it }) => sellItem(g, m, it.id));
  return { count: list.length, gold: g.gold - before };
}

// ---- Eşyalar ----
// Çanta genişletme: elmasla sırayla alınan çantalar envanter yuvası ekler (en çok +60)
const BAG_BASE = 40;
let BAG_SIZE = BAG_BASE;
const BAGS = { c1: { name: 'Deri Torba', plus: 8, gems: 40 }, c2: { name: 'Gezgin Çantası', plus: 12, gems: 90 }, c3: { name: 'Kervan Sırt Çantası', plus: 16, gems: 160 }, c4: { name: 'Kadim Çanta', plus: 24, gems: 300 },
  c5: { name:'Ufuk Yolcusu Çantası', plus:30, gems:420 } };
const BAG_ORDER = Object.keys(BAGS);
const bagPlusOf = g => g.bags.reduce((a, k) => a + (BAGS[k]?.plus || 0), 0);
const bagNext = g => BAG_ORDER.find(k => !g.bags.includes(k)) || null;
function buyBag(g, key) {
  if (key !== bagNext(g) || g.gems < BAGS[key].gems) return false;
  g.gems -= BAGS[key].gems; g.bags.push(key); BAG_SIZE = BAG_BASE + bagPlusOf(g); return true;
}
// Giyim yuvaları. İki yüzük yuvası aynı tür eşyayı alır.
const SLOTS = { weapon: 'Silah', helmet: 'Başlık', armor: 'Göğüslük', legs: 'Donluk', hands: 'Kolluk', gloves: 'El parıltısı', boots: 'Ayakkabı', necklace: 'Kolye', earring: 'Küpe', ring1: 'Yüzük 1', ring2: 'Yüzük 2' };
const SLOT_KIND = { weapon: 'weapon', helmet: 'helmet', armor: 'armor', necklace: 'necklace', earring: 'earring', ring1: 'ring', ring2: 'ring', gloves: 'gloves', legs: 'legs', boots: 'boots', hands: 'hands' };
const slotsFor = it => Object.keys(SLOTS).filter(s => SLOT_KIND[s] === it.slot);
// wear: eşyayı giyebilen roller (boşsa herkes giyer)
const ITEM_TYPES = {
  kilic:  { name: 'Kılıç',  slot: 'weapon', wear: ['savasci'] },
  hancer: { name: 'Hançer', slot: 'weapon', wear: ['suikastci'] },
  yay:    { name: 'Yay',    slot: 'weapon', wear: ['okcu'] },
  asa:    { name: 'Büyücü Asası', slot: 'weapon', wear: ['buyucu'] },
  sifaasa: { name: 'Şifa Asası', slot: 'weapon', wear: ['sifaci'] },
  mizrak: { name: 'Mızrak', slot: 'weapon', wear: ['mizrakli'] },
  totem:  { name: 'Ruh Totemi', slot: 'weapon', wear: ['kam'] },
  mzirh:  { name: 'Süvari Zırhı', slot: 'armor', wear: ['mizrakli'] },
  kamkurk: { name: 'Kam Kürkü', slot: 'armor', wear: ['kam'] },
  zirh:   { name: 'Plaka Zırh', slot: 'armor', wear: ['savasci'] },
  deri:   { name: 'Deri Zırh', slot: 'armor', wear: ['suikastci'] },
  avci:   { name: 'Avcı Zırhı', slot: 'armor', wear: ['okcu'] },
  cubbe:  { name: 'Büyücü Cübbesi', slot: 'armor', wear: ['buyucu'] },
  ayin:   { name: 'Ayin Cübbesi', slot: 'armor', wear: ['sifaci'] },
  baslik: { name: 'Başlık', slot: 'helmet' },
  kurtbaslik: { name: 'Kurt Muhafızı Miğferi', slot: 'helmet' },
  pantolon: { name: 'Donluk', slot: 'legs' },
  bot:    { name: 'Ayakkabı', slot: 'boots' },
  kolluk: { name: 'Kolluk', slot: 'hands' },
  yuzuk:  { name: 'Yüzük',  slot: 'ring' },
  kupe:   { name: 'Küpe',   slot: 'earring' },
  kolye:  { name: 'Kolye',  slot: 'necklace' },
  ...Object.fromEntries(Object.entries(GLOVES).map(([k, d]) => [k, { name: d.name, slot: 'gloves' }]))
};
const RARITIES = [
  { name: 'Sıradan', color: '#d5dbe6', mult: 1,   ring: 1 },
  { name: 'Nadir',   color: '#6cb6ff', mult: 1.4, ring: 2 },
  { name: 'Epik',    color: '#c792ff', mult: 1.9, ring: 3 },
  { name: 'Efsane',  color: '#ffa14a', mult: 2.7, ring: 5 },
  { name: 'Destan',  color: '#ff5d94', mult: 3.9, ring: 7 }, // yalnızca dünya bosslarından, çok düşük ihtimalle düşer
  { name: 'Yarık',   color: '#c58bff', mult: 4.8, ring: 8 }  // yalnızca Gök Yarığı setleri
];
// Düşme oranları: canavar türüne göre eşya düşme ihtimali, ardından nadirlik dağılımı
const DROP_CHANCE = { kurt: 0.17, orumcek: 0.18, iskelet: 0.21, akrep: 0.22, golem: 0.27, yeti: 0.3,
  domuz: 0.18, haydut: 0.26, mantar: 0.27, hayalet: 0.28, ifrit: 0.3, drake: 0.32, kaktus: 0.23, ayi: 0.27, harpi: 0.27, kristal: 0.31 };
const RARITY_ODDS = [0.86, 0.135, 0.005, 0];
const BOSS_ODDS = [0.5, 0.47, 0.028, 0.002];
const BOSS_DROPS = 2;
const BONUS_NAMES = { atk: 'Saldırı', heal: 'İyileştirme', hp: 'Can', mp: 'MP', str: 'STR', dex: 'DEX', int: 'INT', mag: 'MAG', pdef: 'Fiz. defans', mdef: 'Büyü defans' };
// "En iyisini giy" her rol için bu ağırlıklara bakar
const WEIGHTS = {
  savasci:   { atk: 4, heal: 0, hp: 0.8, mp: 0.2, str: 5, dex: 0.5, int: 0.3, mag: 1.5, pdef: 0.6, mdef: 0.6 },
  suikastci: { atk: 6, heal: 0, hp: 0.5, mp: 0.2, str: 0.5, dex: 5.5, int: 0.3, mag: 2, pdef: 0.6, mdef: 0.6 },
  okcu:      { atk: 6, heal: 0, hp: 0.4, mp: 0.2, str: 0.5, dex: 5.5, int: 0.5, mag: 2, pdef: 0.6, mdef: 0.6 },
  buyucu:    { atk: 6, heal: 0, hp: 0.4, mp: 0.5, str: 0, dex: 0, int: 6, mag: 4, pdef: 0.6, mdef: 0.6 },
  sifaci:    { atk: 2, heal: 4, hp: 0.6, mp: 0.4, str: 0, dex: 0, int: 2, mag: 6, pdef: 0.6, mdef: 0.6 },
  mizrakli:  { atk: 5, heal: 0, hp: 0.8, mp: 0.2, str: 4.5, dex: 2.5, int: 0.3, mag: 1.5, pdef: 0.6, mdef: 0.6 },
  kam:       { atk: 3, heal: 1.5, hp: 0.6, mp: 0.5, str: 0, dex: 0, int: 3, mag: 5.5, pdef: 0.6, mdef: 0.6 }
};

function rollRarity(odds, random) {
  let roll = random();
  for (let i = 0; i < odds.length; i++) { if (roll < odds[i]) return i; roll -= odds[i]; }
  return odds.length - 1;
}

// Eşyanın taban değerleri. Takılar ayrıca STR, INT ya da MAG'den birini verir.
const JEWELS = ['yuzuk', 'kupe', 'kolye'], CORE_STATS = ['str', 'dex', 'int', 'mag'];
function baseBonus(type, rarity, level, stat) {
  const mult = RARITIES[rarity].mult, up = level - 1;
  const val = (base, perLevel) => Math.round((base + perLevel * up) * mult);
  const main = Math.ceil(RARITIES[rarity].ring / 2) + Math.floor(up / 7); // sınıf eşyasının ana statı
  const ms = TYPE_STAT[type];
  if (type === 'kilic' || type === 'yay') return { atk: val(2, 0.5), [ms]: main };
  if (type === 'hancer') return { atk: val(1.6, 0.45), [ms]: main };
  if (type === 'asa') return { atk: val(1.8, 0.45), [ms]: main };
  if (type === 'sifaasa') return { atk: val(1.2, 0.3), heal: val(3, 0.8), [ms]: main };
  if (type === 'zirh') return { hp: val(20, 5), [ms]: main, pdef: val(2.4, 0.7), mdef: val(2.4, 0.7) };
  if (type === 'mzirh') return { hp: val(17, 4.2), [ms]: main, pdef: val(2.4, 0.7), mdef: val(2.4, 0.7) };
  if (type === 'kamkurk') return { hp: val(11, 2.8), mp: val(7, 1.3), [ms]: main, pdef: val(1.4, 0.4), mdef: val(2.6, 0.75) };
  if (type === 'mizrak') return { atk: val(1.9, 0.48), [ms]: main };
  if (type === 'totem') return { atk: val(1.4, 0.36), heal: val(1.5, 0.4), [ms]: main };
  if (type === 'deri' || type === 'avci') return { hp: val(14, 3.5), [ms]: main, pdef: val(2, 0.6), mdef: val(1.8, 0.55) };
  if (type === 'cubbe') return { hp: val(10, 2.5), mp: val(8, 1.5), [ms]: main, pdef: val(1.4, 0.4), mdef: val(2.6, 0.75) };
  if (type === 'ayin') return { hp: val(13, 3.2), mp: val(6, 1.2), [ms]: main, pdef: val(1.4, 0.4), mdef: val(2.6, 0.75) };
  if (GLOVES[type]) return {};
  if (type === 'baslik' || type === 'kurtbaslik') return { hp: val(10, 2.5), mp: val(8, 1.5), pdef: val(1.2, 0.35), mdef: val(1.2, 0.35) };
  if (type === 'pantolon') return { hp: val(12, 3), pdef: val(1.5, 0.45), mdef: val(1.5, 0.45) };
  if (type === 'bot') return { hp: val(7, 1.8), mp: val(4, 1), pdef: val(1, 0.3), mdef: val(1, 0.3) };
  if (type === 'kolluk') return { atk: val(0.8, 0.2), hp: val(5, 1.2), pdef: val(0.8, 0.25), mdef: val(0.8, 0.25) };
  const ring = RARITIES[rarity].ring + Math.floor(up / 4);
  // Küpe ve kolye yüzükten az stat, yanında MP ya da can verir
  if (type === 'kupe') return { [stat]: Math.ceil(RARITIES[rarity].ring / 2) + Math.floor(up / 7), mp: val(5, 1) };
  if (type === 'kolye') return { [stat]: Math.ceil(RARITIES[rarity].ring / 2) + Math.floor(up / 7), hp: val(9, 2) };
  return { [stat]: ring };
}

function makeItem(g, type, rarity, level, random = Math.random) {
  const stat = JEWELS.includes(type) ? CORE_STATS[Math.floor(random() * CORE_STATS.length)] : null;
  const item = { id: g.nextId++, type, slot: ITEM_TYPES[type].slot, rarity, level, plus: 0, bonus: baseBonus(type, rarity, level, stat), lines: [] };
  if (hasDur(item)) item.dur = item.maxDur = DURABILITY[rarity];
  return item;
}

const WEAPON_OF = { savasci: 'kilic', suikastci: 'hancer', okcu: 'yay', buyucu: 'asa', sifaci: 'sifaasa', mizrakli: 'mizrak', kam: 'totem' };
const ARMOR_OF = { savasci: 'zirh', suikastci: 'deri', okcu: 'avci', buyucu: 'cubbe', sifaci: 'ayin', mizrakli: 'mzirh', kam: 'kamkurk' };
// Sınıf eşyalarının ana statı: savaşçı STR, suikastçı ve okçu DEX, büyücü INT, şifacı MAG
const TYPE_STAT = { kilic: 'str', zirh: 'str', hancer: 'dex', deri: 'dex', yay: 'dex', avci: 'dex', asa: 'int', cubbe: 'int', sifaasa: 'mag', ayin: 'mag', mizrak: 'str', mzirh: 'str', totem: 'mag', kamkurk: 'mag' };
// Türü oyuncunun sınıfına çevirir (dünya bossu ödülleri için)
const forRole = (type, role) => ITEM_TYPES[type].slot === 'weapon' ? WEAPON_OF[role] : ITEM_TYPES[type].slot === 'armor' ? ARMOR_OF[role] : type;
const starterWeapon = (g, role) => ({ ...makeItem(g, WEAPON_OF[role], 0, 1), starter: true });

const NOTICE_PLUS = 6;
const warKillText = (who, lv) => `${who} Savaş Diyarı'nda Sv ${lv} bossunu kesti!`;
const wbKillText =(who, i) => `${who} ${WBOSSES[i].name} bossunu kesti!`;
const legendNoticeText = (who, type) => `${who} dünya bossundan ${itemName({ type, rarity: LEGEND_RARITY, level: 1, plus: 0, id: 0 })} kazandı!`;
const plusNoticeText = (who, it) => `${who} ${itemName(it)} basmayı başardı!`;
// Her 10 seviyede (1-10, 11-20, ...) her sınıfın silahı 3 ayrı isim alır; hangisi olduğu eşya numarasından gelir
const WEAPON_NOUNS = { mizrak: ['Mızrak', 'Kargı', 'Süngü'], totem: ['Totem', 'Davul Asası', 'Ruh Direği'], kilic: ['Kılıç', 'Pala', 'Yatağan'], hancer: ['Hançer', 'Kama', 'Bıçak'], yay: ['Yay', 'Kısa Yay', 'Uzun Yay'], asa: ['Asa', 'Değnek', 'Tılsım Asası'], sifaasa: ['Şifa Asası', 'Dua Asası', 'Işık Asası'] };
const WEAPON_BANDS = ['Çırak', 'Bozkır', 'Demir', 'Gümüş', 'Fırtına', 'Kızıl', 'Gece', 'Alev', 'Buz', 'Şimşek', 'Gölge', 'Kartal', 'Kurt', 'Yıldız', 'Ejder', 'Kader', 'Tan', 'Ay', 'Güneş', 'Efsane'];
const weaponBand = it => Math.max(0, Math.floor(((it.level | 0) - 1) / 10)), weaponVar = it => Math.abs(it.id | 0) % 3;
const lookCode = it => it && !it.starter && ITEM_TYPES[it.type]?.slot === 'weapon' ? 1 + weaponBand(it) * 3 + weaponVar(it) : 0;
function weaponTitle(it) {
  const nouns = WEAPON_NOUNS[it.type];
  if (!nouns) return ITEM_TYPES[it.type].name;
  const band = weaponBand(it), lap = Math.floor(band / WEAPON_BANDS.length);
  return `${WEAPON_BANDS[band % WEAPON_BANDS.length]} ${nouns[weaponVar(it)]}${lap ? ' ' + (lap + 1) : ''}`;
}
const itemName = it => it.rs && RIFT_SETS[it.rs] ? `${it.plus ? '+' + it.plus + ' ' : ''}${RIFT_SETS[it.rs].name} ${RIFT_PIECE_NAME[it.type]}` : `${it.plus ? '+' + it.plus + ' ' : ''}${it.starter ? 'Acemi ' + ITEM_TYPES[it.type].name : RARITIES[it.rarity].name + ' ' + weaponTitle(it)}`;
// + basmak taban değerlerin her basamakta yaklaşık %12'sini ekler (en az 3 basamakta 1)
const plusExtra = (base, plus) => plus && base ? Math.max(Math.ceil(plus / 3), Math.round(base * 0.12 * plus)) : 0;
// ---- Takviye: eşyanın temel değerleri (saldırı, defans, can...) %0-%100 arası takviye ile o oranda artar. 5'er puan basılır ----
const TK_MAX = 100, TK_STEP = 5;
const tkOf = it => Math.min(TK_MAX, Math.max(0, it.tk | 0));
const tkCost = it => { const n = tkOf(it) / TK_STEP; return n >= TK_MAX / TK_STEP ? null : { gold: Math.max(30, Math.round(itemValue(it) * (0.4 + 0.3 * n))), ore: 1 + Math.floor(n / 3) }; };
function tkBlock(g, it) {
  if (!it || it.starter || GLOVES[it.type] || !Object.keys(it.bonus).some(k => k !== 'str' && k !== 'dex' && k !== 'int' && k !== 'mag') ) return 'Bu eşyaya basılmaz';
  const c = tkCost(it); if (!c) return 'En yüksek takviyede';
  if (g.gold < c.gold) return `${c.gold.toLocaleString('tr-TR')} altın gerekli`;
  if (g.ores < c.ore) return `${c.ore} Güç Cevheri gerekli`;
  return '';
}
function pressTk(g, m, id) {
  const it = findItem(m, id);
  if (!it || tkBlock(g, it)) return null;
  const c = tkCost(it);
  g.gold -= c.gold; g.ores -= c.ore;
  changeStats(g, m, () => { it.tk = tkOf(it) + TK_STEP; });
  return tkOf(it);
}
const bonusOf = (it, key) => GLOVES[it.type] ? 0 : Math.round(((it.bonus[key] || 0) + plusExtra(it.bonus[key], it.plus)) * (1 + 0.1 * (it.rl || 0)) * (1 + tkOf(it) / 100));
const bonusText = it => (it.exp ? `Süreli (${it.exp - Date.now() > 864e5 ? Math.ceil((it.exp - Date.now()) / 864e5) + ' gün' : Math.max(1, Math.ceil((it.exp - Date.now()) / 36e5)) + ' saat'} kaldı), ` : '') + (GLOVES[it.type] ? 'El parıltısı' : Object.keys(it.bonus).map(k => `${BONUS_NAMES[k]} +${bonusOf(it, k)}`).join(', '));
const canWear = (m, it) => !ITEM_TYPES[it.type].wear || ITEM_TYPES[it.type].wear.includes(m.role);
// Özellik satırlarının ağırlıkları; yüzdeler seviye yükseldikçe daha çok işe yarar
const LINE_WEIGHTS = {
  savasci:   { hp: 1.8, mp: 0.2, crit: 0.8, cdmg: 0.2,  atkp: 1.2, magp: 0.4, def: 2.4, haste: 1, blok: 1.6, ganim: 1 },
  suikastci: { hp: 0.8, mp: 0.3, crit: 1.8, cdmg: 1.0,  atkp: 1.6, magp: 0.6, def: 1,   haste: 1.6, blok: 0.8, ganim: 1 },
  okcu:      { hp: 0.8, mp: 0.3, crit: 1.3, cdmg: 0.4,  atkp: 1.7, magp: 0.7, def: 1.2, haste: 1.5, blok: 0.8, ganim: 1 },
  buyucu:    { hp: 0.7, mp: 1.0, crit: 1.0, cdmg: 0.4,  atkp: 0.8, magp: 1.8, def: 1,   haste: 1.4, blok: 0.7, ganim: 1 },
  sifaci:    { hp: 1,   mp: 0.8, crit: 0.8, cdmg: 0.25, atkp: 0.8, magp: 1.8, def: 1.2, haste: 1.4, blok: 0.9, ganim: 1 },
  mizrakli:  { hp: 1.2, mp: 0.2, crit: 1.4, cdmg: 0.6,  atkp: 1.5, magp: 0.4, def: 1.7, haste: 1.2, blok: 1.4, ganim: 1 },
  kam:       { hp: 0.9, mp: 0.8, crit: 0.9, cdmg: 0.3,  atkp: 0.9, magp: 1.8, def: 1.1, haste: 1.4, blok: 0.8, ganim: 1 }
};
const score = (m, it) => it ? Object.keys(it.bonus).reduce((sum, k) => sum + bonusOf(it, k) * WEIGHTS[m.role][k], 0)
  + linesOf(it).reduce((sum, l) => sum + lineValue(l) * LINE_WEIGHTS[m.role][l.key] * (1 + 0.06 * (it.level - 1)), 0) : 0;
const gear = (m, key) => Object.values(m.gear).reduce((sum, it) => sum + (it && !isBroken(it) ? bonusOf(it, key) : 0), 0);
// Eşya takılacaksa gideceği yuva: önce boş olan, yoksa en zayıf eşyanın olduğu yuva
const targetSlot = (m, it) => slotsFor(it).reduce((best, s) => !m.gear[best] ? best : !m.gear[s] || score(m, m.gear[s]) < score(m, m.gear[best]) ? s : best);
function previewGearSwap(g, m, item, slot = targetSlot(m, item)) {
  const next = { ...m, gear: { ...m.gear, [slot]: item } };
  return [
    ['Saldırı', Math.round(attackPower(g, next)) - Math.round(attackPower(g, m)), ''],
    ['Savunma', Math.round((perk(g, next, 'def') - perk(g, m, 'def')) * 1000) / 10, ' puan'],
    ['Azami can', maxHp(g, next) - maxHp(g, m), ''],
    ['Dayanıklılık', hasDur(item) ? Math.ceil(item.dur) - Math.ceil(m.gear[slot]?.dur || 0) : null, '']
  ];
}
const isUpgrade = (m, it) => canWear(m, it) && score(m, it) > score(m, m.gear[targetSlot(m, it)]);

// Eşyayı en çok işine yarayacak üyeye verir; kimseye yaramıyorsa çantası en boş olana
function giveLoot(g, item) {
  const room = g.members.filter(m => m.bag.length < BAG_SIZE);
  if (!room.length) return null;
  const emptiest = list => list.reduce((a, b) => b.bag.length < a.bag.length ? b : a);
  const wearers = room.filter(m => canWear(m, item));
  let owner = null, best = 0;
  for (const m of wearers) {
    // Kaç tanesi birden giyilebiliyorsa, elindekilerin o sıradaki en iyisinden güçlü olmalı
    const slots = slotsFor(item);
    const owned = [...slots.map(s => score(m, m.gear[s])), ...m.bag.filter(it => it.slot === item.slot && canWear(m, it)).map(it => score(m, it))]
      .sort((a, b) => b - a)[slots.length - 1];
    const gain = score(m, item) - owned;
    if (gain > best) { best = gain; owner = m; }
  }
  owner = owner || emptiest(wearers.length ? wearers : room);
  owner.bag.push(item);
  return owner;
}

// Nadirliğe göre kaç yuvanın dolu geleceği (0, 1, 2...) ve özelliklerin derecesi
const LINE_COUNT_ODDS = [[0.7, 0.3], [0.15, 0.6, 0.25], [0, 0.25, 0.55, 0.2], [0, 0, 0.25, 0.5, 0.25], [0, 0, 0, 0.35, 0.65], [0, 0, 0, 0, 0.35, 0.65]];
const LINE_GRADE_ODDS = [[0.7, 0.24, 0.06], [0.7, 0.24, 0.06], [0.45, 0.4, 0.15], [0.2, 0.5, 0.3], [0, 0.35, 0.65], [0, 0.2, 0.8]];
function rollLines(it, random = Math.random, least = 0) {
  const pool = [...POOLS[it.type]];
  const count = Math.min(socketsOf(it), pool.length, Math.max(least, rollRarity(LINE_COUNT_ODDS[it.rarity], random)));
  it.lines = [];
  for (let i = 0; i < count; i++) {
    const key = pool.splice(Math.floor(random() * pool.length), 1)[0];
    it.lines.push({ key, grade: 1 + rollRarity(LINE_GRADE_ODDS[it.rarity], random) });
  }
  return it;
}

// ---- Yeniden zarlama: Demircide bir özellik satırı rastgele yeni bir özellik ve derece alır (altın + cevher sink'i) ----
const REROLL_MAX = 8;
const rerollCost = it => ({ gold: Math.max(50, Math.round(itemValue(it) * 4 * Math.pow(1.5, it.rr || 0))), ore: 2 + Math.min(REROLL_MAX, it.rr || 0) });
function rerollBlock(g, it, idx) {
  if (!it || !linesOf(it)[idx]) return 'Yuva boş';
  if ((it.rr || 0) >= REROLL_MAX) return `En çok ${REROLL_MAX} kez zarlanır`;
  const c = rerollCost(it);
  if (g.gold < c.gold) return 'Altın yetmiyor';
  if (g.ores < c.ore) return 'Güç Cevheri yetmiyor';
  return '';
}
function rerollLine(g, m, id, idx, random = Math.random) {
  const it = m.bag.find(x => x.id === id) || Object.values(m.gear).find(x => x && x.id === id);
  const why = rerollBlock(g, it, idx); if (why) return null;
  const c = rerollCost(it), old = { ...it.lines[idx] };
  const pool = POOLS[it.type].filter(k => !it.lines.some((l, i) => i !== idx && l.key === k));
  const key = pool[Math.floor(random() * pool.length)], grade = 1 + rollRarity(LINE_GRADE_ODDS[it.rarity], random);
  g.gold -= c.gold; g.ores -= c.ore; it.lines[idx] = { key, grade }; it.rr = (it.rr || 0) + 1;
  return { from: old, to: it.lines[idx] };
}
const GLOVE_DROP = 0.04; // her eşya düşüşünün %4'ü bir alev eldiveni (boss'ta 3 kat)
function dropLoot(g, mob, random = Math.random, box = null) {
  if (!mob.boss && random() >= DROP_CHANCE[mob.kind] * fortune(g, 'servet')) return;
  for (let i = 0; i < (mob.boss ? BOSS_DROPS : 1); i++) {
    const types = Object.keys(ITEM_TYPES).filter(t => !GLOVES[t] && t !== 'kurtbaslik');
    // Her sınıfın silahı ve zırhı herkese düşer; yalnızca kendi sınıfınınkini giyebilirsin
    const type = types[Math.floor(random() * types.length)];   // eldivenler yalnızca Mağazadan alınır
    const rarity = rollRarity(mob.boss ? BOSS_ODDS : RARITY_ODDS, random);
    // Donanım seviyesi, oyuncunun seviyesine değil eşyayı düşüren canavarın seviyesine bağlıdır.
    const lootLevel = Math.max(1, Math.min(LEVEL_CAP,
      Math.floor(Number.isFinite(mob.lv) ? mob.lv : Number.isFinite(mob.boss) ? mob.boss : mob.world ? g.level : 1)));
    const item = rollLines(makeItem(g, type, rarity, lootLevel, random), random);
    if (box) { box.items.push(item); continue; }
    const owner = giveLoot(g, item);
    g.lootNote = owner ? `Son düşen eşya: ${itemName(item)}, ${ROLES[owner.role].name} çantasına girdi.` : `Tüm çantalar dolu, ${itemName(item)} kayboldu. Şehirdeki Tüccara satış yap.`;
    g.fx.push({ type: 'loot', x: mob.x + i * 22, y: mob.y + 12, color: RARITIES[item.rarity].color, t: 1.6 },
      { type: 'text', x: mob.x, y: mob.y + 34 + i * 18, text: owner ? itemName(item) : 'Çantalar dolu', color: RARITIES[item.rarity].color, t: 1.6 });
  }
}

// ---- Taşlar: canavarlardan düşer, takımın ortak kesesinde durur, Demircide eşyaya basılır ----
const STONE_CHANCE = { kurt: 0.05, orumcek: 0.055, iskelet: 0.065, akrep: 0.07, golem: 0.09, yeti: 0.1,
  domuz: 0.055, haydut: 0.095, mantar: 0.1, hayalet: 0.1, ifrit: 0.11, drake: 0.12, kaktus: 0.075, ayi: 0.09, harpi: 0.1, kristal: 0.115 };
const BOSS_STONES = 2, STONE_MAX = 999;
const NEAR_STONES = [0.78, 0.18, 0.04], FAR_STONES = [0.65, 0.28, 0.07], DEEP_STONES = [0.52, 0.37, 0.11];
const STONE_GRADE_ODDS = { kurt: NEAR_STONES, domuz: NEAR_STONES, orumcek: NEAR_STONES, iskelet: FAR_STONES, akrep: FAR_STONES, golem: FAR_STONES, yeti: FAR_STONES,
  haydut: FAR_STONES, mantar: FAR_STONES, hayalet: FAR_STONES, ifrit: DEEP_STONES, drake: DEEP_STONES, kaktus: NEAR_STONES, ayi: FAR_STONES, harpi: FAR_STONES, kristal: DEEP_STONES, boss: [0.2, 0.55, 0.25] };
const STONE_SUCCESS = [0.9, 0.7, 0.5], LUCK_BONUS = 0.2;
const stoneId = (key, grade) => key + ':' + grade;
const stoneName = (key, grade) => `${GRADES[grade - 1].name} ${ATTRS[key].stone}`;
const stoneCount = (g, key, grade) => g.stones[stoneId(key, grade)] || 0;
const stoneList = g => Object.keys(ATTRS).flatMap(key => [3, 2, 1].map(grade => ({ key, grade, count: stoneCount(g, key, grade) }))).filter(s => s.count > 0);
const stoneChance = (g, grade) => Math.min(1, STONE_SUCCESS[grade - 1] + (g.lucky ? LUCK_BONUS : 0));

function addStone(g, key, grade, count = 1) {
  g.stones[stoneId(key, grade)] = Math.min(STONE_MAX, stoneCount(g, key, grade) + count);
}


// ---- Soketler: silah, zırh, başlık, pantolon, bot ve kolluklarda nadirliğe göre 0-3 soket vardır.
// Soket taşı Demircide "Soket" sekmesinde satılır, canavarlardan da düşer; taktığın taş her zaman tutar.
// Yeni taş eskisinin yerine geçer (eski taş yok olur). Değerler küçük özellik yüzdesidir.
const SOCK_N = [0, 1, 1, 2, 3, 3];
const SOCK_SLOTS = new Set(['weapon', 'armor', 'helmet', 'legs', 'boots', 'hands']);
const SOCK_LV = ['Sv 1', 'Sv 2', 'Sv 3'];
const SOCK_VALUES = [2, 4, 6];
const SOCK_NAMES = { hp: 'Şifa', mp: 'Ruh', crit: 'Odak', cdmg: 'Öfke', atkp: 'Güç', magp: 'Bilgelik', def: 'Dayanç', haste: 'Çeviklik', blok: 'Kalkan', ganim: 'Servet' };
const SOCK_MAX = 99, SOCK_CHANCE = 0.03;
const socksOf = it => it.starter || !SOCK_SLOTS.has(it.slot) ? 0 : SOCK_N[it.rarity] || 0;
const skOf = it => Array.from({ length: socksOf(it) }, (_, i) => it.sk?.[i] || null);
const sockId = (key, lv) => key + ':' + lv;
const sockName = (key, lv) => `${SOCK_NAMES[key]} Soket Taşı ${SOCK_LV[lv - 1]}`;
const sockText = (key, lv) => `${ATTRS[key].name} +%${SOCK_VALUES[lv - 1]}`;
const sockCount = (g, key, lv) => g.sstones[sockId(key, lv)] || 0;
const sockPrice = (g, lv) => Math.round([100, 400, 1500][lv - 1] * (1 + 0.12 * (g.level - 1)));
const sockList = g => Object.keys(ATTRS).flatMap(key => [3, 2, 1].map(lv => ({ key, lv, count: sockCount(g, key, lv) }))).filter(x => x.count > 0);
function addSock(g, key, lv, count = 1) { g.sstones[sockId(key, lv)] = Math.min(SOCK_MAX, sockCount(g, key, lv) + count); }
function buySock(g, key, lv, count = 1) {
  if (serviceAt(g) !== 'smith' || !ATTRS[key] || ![1, 2, 3].includes(lv)) return 0;
  const price = sockPrice(g, lv), n = Math.min(count, SOCK_MAX - sockCount(g, key, lv), Math.floor(g.gold / price));
  if (n <= 0) return 0;
  g.gold -= n * price; addSock(g, key, lv, n);
  return n;
}
function sockBlock(g, it, idx, key, lv) {
  if (!it || idx < 0 || idx >= socksOf(it)) return 'Soket yok';
  if (!POOLS[it.type].includes(key)) return 'Bu eşyaya uymaz';
  if (!sockCount(g, key, lv)) return 'Taşın yok';
  const cur = skOf(it)[idx];
  if (cur && cur.key === key && cur.lv === lv) return 'Zaten takılı';
  return '';
}
// Takılamıyorsa null; eski taş varsa yok olur
function insertSock(g, m, id, idx, key, lv) {
  const it = findItem(m, id);
  if (!it || sockBlock(g, it, idx, key, lv)) return null;
  if (!--g.sstones[sockId(key, lv)]) delete g.sstones[sockId(key, lv)];
  changeStats(g, m, () => { const a = skOf(it); a[idx] = { key, lv }; it.sk = a; });
  return skOf(it)[idx];
}
function dropSocks(g, mob, random = Math.random) {
  if (!mob.boss && random() >= SOCK_CHANCE * fortune(g, 'servet')) return;
  const keys = Object.keys(ATTRS), key = keys[Math.floor(random() * keys.length)];
  const lv = 1 + rollRarity(mob.boss ? [0.35, 0.5, 0.15] : [0.8, 0.17, 0.03], random);
  addSock(g, key, lv);
  g.fx.push({ type: 'text', x: mob.x, y: mob.y - 64, text: sockName(key, lv), color: GRADES[lv - 1].color, t: 1.8 });
}
function dropStones(g, mob, random = Math.random, box = null) {
  if (!mob.boss && random() >= STONE_CHANCE[mob.kind] * fortune(g, 'servet')) return;
  const keys = Object.keys(ATTRS), found = [];
  for (let i = 0; i < (mob.boss ? BOSS_STONES : 1); i++) {
    const key = keys[Math.floor(random() * keys.length)];
    const grade = 1 + rollRarity(STONE_GRADE_ODDS[mob.boss ? 'boss' : mob.kind], random);
    if (box) { box.stones.push([key, grade]); continue; }
    addStone(g, key, grade);
    found.push(stoneName(key, grade));
    g.fx.push({ type: 'loot', x: mob.x - 22 - i * 22, y: mob.y + 12, color: GRADES[grade - 1].color, t: 1.6 },
      { type: 'text', x: mob.x, y: mob.y - 44 - i * 18, text: stoneName(key, grade), color: GRADES[grade - 1].color, t: 1.8 });
  }
  if (!box) g.stoneNote = `Son düşen taş: ${found.join(' ve ')}.`;
}

// Üyenin üstündeki ya da çantasındaki eşya
const findItem = (m, id) => Object.values(m.gear).find(it => it?.id === id) || m.bag.find(it => it.id === id) || null;

// Taş basılamıyorsa nedenini, basılabiliyorsa boş metin döner
function stoneBlock(it, key, grade) {
  if (!POOLS[it.type].includes(key)) return 'Bu eşyaya uymaz';
  const line = linesOf(it).find(l => l.key === key);
  if (line) return line.grade >= grade ? 'Bu özellik zaten aynı ya da daha güçlü' : '';
  return linesOf(it).length >= socketsOf(it) ? 'Boş yuva yok' : '';
}

// Başarısız olursa yalnızca taş harcanır, eşyaya bir şey olmaz. Yapılamıyorsa null döner.
function applyStone(g, m, id, key, grade, random = Math.random) {
  const it = findItem(m, id);
  if (!it || !stoneCount(g, key, grade) || stoneBlock(it, key, grade)) return null;
  const ok = random() < stoneChance(g, grade);
  if (!--g.stones[stoneId(key, grade)]) delete g.stones[stoneId(key, grade)];
  g.lucky = false;
  if (ok) changeStats(g, m, () => {
    const line = linesOf(it).find(l => l.key === key);
    if (line) line.grade = grade; else it.lines = [...linesOf(it), { key, grade }];
  });
  return { ok };
}

const removeCost = (it, line) => Math.max(1, Math.round(lineWorth(line, it.level) * 0.5));

// Yuvayı boşaltır; özellik geri alınamaz
function removeLine(g, m, id, key) {
  const it = findItem(m, id), line = it && linesOf(it).find(l => l.key === key);
  if (!line || g.gold < removeCost(it, line)) return false;
  g.gold -= removeCost(it, line);
  changeStats(g, m, () => { it.lines = it.lines.filter(l => l !== line); });
  return true;
}

// ---- + basma: her yerde (Ocak, K), altın ve Güç Cevheri ile +8'e kadar ----
// Cevher yalnızca canavarlardan düşer. +5 ve üstünü denerken başarısız olunursa eşya bir basamak geri düşer;
// Koruma Tılsımı kullanılırsa düşmez (her denemede bir tane harcanır). +5 ve üstü eşya tılsımsız tutmazsa yanar (yok olur).
const PLUS_MAX = 8, PLUS_RISK = 5;
const PLUS_CHANCE = [0.95, 0.8, 0.65, 0.5, 0.4, 0.15, 0.07, 0.03];   // +5'ten sonra şans çok düşer
const PLUS_BURN = 5;   // +5 ve üstündeki eşya, Koruma Tılsımı olmadan tutmazsa yanar
const PLUS_ORES = [1, 1, 2, 2, 3, 5, 8, 12];
const PLUS_GOLD = [0.6, 0.8, 1.2, 1.6, 2.2, 3.5, 5, 7.5];
const ORE_MAX = 999, TALISMAN_MAX = 99, BOSS_ORES = 3;
const ORE_CHANCE = { kurt: 0.025, domuz: 0.03, orumcek: 0.03, iskelet: 0.035, akrep: 0.04, golem: 0.06, yeti: 0.06,
  haydut: 0.06, mantar: 0.065, hayalet: 0.065, ifrit: 0.075, drake: 0.085, kaktus: 0.045, ayi: 0.055, harpi: 0.065, kristal: 0.08 };
const plusCost = it => {
  const next = it.plus || 0;
  return next >= PLUS_MAX ? null : { gold: Math.max(20, Math.round(itemValue(it) * PLUS_GOLD[next])), ore: PLUS_ORES[next], chance: PLUS_CHANCE[next], risk: next + 1 >= PLUS_RISK, burn: next >= PLUS_BURN };
};
const talismanPrice = g => Math.round(150 * (1 + 0.15 * (g.level - 1)));

// Güç Cevheri Demircide altınla da satılır (canavarlardan düşmesine ek olarak)
const orePrice = g => Math.round(60 * (1 + 0.15 * (g.level - 1)));
function buyOre(g, count) {
  if (serviceAt(g) !== 'smith' || !Number.isInteger(count) || count < 1) return 0;
  const price = orePrice(g);
  const n = Math.min(count, ORE_MAX - g.ores, Math.floor(g.gold / price));
  if (n <= 0) return 0;
  g.gold -= n * price; g.ores += n;
  return n;
}

function buyTalisman(g, count) {
  if (serviceAt(g) !== 'smith') return 0;
  const price = talismanPrice(g);
  const n = Math.min(count, TALISMAN_MAX - g.talismans, Math.floor(g.gold / price));
  if (n <= 0) return 0;
  g.gold -= n * price; g.talismans += n;
  return n;
}

// Parlak Güç Cevheri: mağazadan elmasla alınır; normal cevherin yerine geçer ve başarı şansını biraz artırır
const FINE_BONUS = 0.05, FINE_GEMS = 6, FINE_PACKS = [[1, 6], [5, 28], [10, 54], [25, 128]];
const fineChance = (cost, fine) => Math.min(0.99, cost.chance + (fine ? FINE_BONUS : 0));
function buyFineOre(g, count) {
  const pack = FINE_PACKS.find(([n]) => n === count);
  if (!pack || g.gems < pack[1] || g.fineOres + count > ORE_MAX) return false;
  g.gems -= pack[1]; g.fineOres += count;
  return true;
}
function plusBlock(g, it, protect, fine = false) {
  const cost = plusCost(it);
  if (!cost) return 'En yüksek basamakta';
  if (fine ? g.fineOres < cost.ore : g.ores < cost.ore) return `${cost.ore} ${fine ? 'Parlak ' : ''}Güç Cevheri gerekli`;
  if (g.gold < cost.gold) return `${cost.gold} altın gerekli`;
  if (protect && cost.risk && !g.talismans) return 'Koruma Tılsımın yok';
  return '';
}

// Yapılamıyorsa null döner
function upgradeItem(g, m, id, protect = false, random = Math.random, fine = false) {
  const it = findItem(m, id);
  if (!it || plusBlock(g, it, protect, fine)) return null;
  const cost = plusCost(it), guarded = protect && cost.risk;
  g.gold -= cost.gold; if (fine) g.fineOres -= cost.ore; else g.ores -= cost.ore;
  if (guarded) g.talismans--;
  const ok = random() < fineChance(cost, fine), from = it.plus || 0;
  const burned = !ok && cost.burn && !guarded;
  if (burned) {
    changeStats(g, m, () => { for (const k of Object.keys(m.gear)) if (m.gear[k]?.id === it.id) m.gear[k] = null; discardItem(m, it.id); });
    return { ok, from, plus: from, guarded, burned };
  }
  const to = ok ? from + 1 : cost.risk && !guarded ? from - 1 : from;
  if (to !== from) changeStats(g, m, () => { it.plus = to; });
  return { ok, from, plus: to, guarded, burned: false };
}

function dropOre(g, mob, random = Math.random, box = null) {
  if (!mob.boss && random() >= ORE_CHANCE[mob.kind] * fortune(g, 'servet')) return;
  const n = mob.boss ? BOSS_ORES + Math.floor(mob.boss / 5) : 1;
  if (box) { box.ores += n; return; }
  g.ores = Math.min(ORE_MAX, g.ores + n);
  g.fx.push({ type: 'text', x: mob.x, y: mob.y - 62, text: `+${n} Güç Cevheri`, color: '#7fe9ff', t: 1.8 });
}

// ---- Ganimet kutusu: canavar altını, eşyayı, taşı ve cevheri bir kutuda bırakır; kutu açılınca çantalara girer ----
// Kutuyu oyuncu yürüyüp açar. Işık Perisi takılıysa kutuları kendisi açar.
const CHEST_MAX = 30, CHEST_TTL = 240, CHEST_TTL_BOSS = 600, CHEST_REACH = 64, FAIRY_DELAY = 0.9;
const lootCompanion = g => g.members.find(m => !m.down && m.look?.pet && Object.hasOwn(PETS, m.look.pet));
const hasFairy = g => !!lootCompanion(g);
const chestTier = c => c.boss ? 3 : Math.max(0, ...c.items.map(it => it.rarity), c.stones.length || c.ores ? 1 : 0);

function dropChest(g, mob, box) {
  if (g.instantLoot) { openBox(g, box, mob.x, mob.y); return; }
  const c = { id: g.chestId++, x: mob.x + (mob.id % 5 - 2) * 4, y: mob.y + 8, gold: box.gold, items: box.items, stones: box.stones, ores: box.ores, boss: !!mob.boss, age: 0 };
  g.chests.push(c);
  g.fx.push({ type: 'loot', x: c.x, y: c.y, color: ['#e8e0c8', '#6fb6ff', '#c27bff', '#ffb347'][chestTier(c)], t: 1.2 });
  while (g.chests.length > CHEST_MAX) { const old = g.chests.shift(); openBox(g, old, old.x, old.y); }
}

// Kutunun içindekini verir. Çantada yer yoksa eşya kutuda kalır; kalan varsa true döner.
function openBox(g, c, x, y) {
  const lines = [];
  if (c.gold) { g.gold += c.gold; lines.push([`+${c.gold} altın`, '#ffd45a']); c.gold = 0; }
  if (c.ores) { g.ores = Math.min(ORE_MAX, g.ores + c.ores); lines.push([`+${c.ores} Güç Cevheri`, '#7fe9ff']); c.ores = 0; }
  for (const [key, grade] of c.stones) { addStone(g, key, grade); lines.push([stoneName(key, grade), GRADES[grade - 1].color]); }
  if (c.stones.length) g.stoneNote = `Son düşen taş: ${c.stones.map(([k, gr]) => stoneName(k, gr)).join(' ve ')}.`;
  c.stones = [];
  const left = [];
  for (const item of c.items) {
    const owner = giveLoot(g, item);
    if (owner) { lines.push([itemName(item), RARITIES[item.rarity].color]); g.lootNote = `Son düşen eşya: ${itemName(item)}, ${ROLES[owner.role].name} çantasına girdi.`; }
    else left.push(item);
  }
  c.items = left;
  if (left.length) g.lootNote = `Çantalar dolu: ${left.length} eşya kutuda kaldı. Çantada yer açıp kutuyu yeniden aç.`;
  lines.slice(0, 5).forEach(([text, color], i) => g.fx.push({ type: 'text', x, y: y - 14 - i * 16, text, color, size: 13, t: 1.8 }));
  g.fx.push({ type: 'burst', x, y: y - 6, t: 0.35 });
  return left.length > 0;
}

function openChest(g, id, byFairy = false) {
  const c = g.chests.find(k => k.id === id);
  if (!c) return false;
  if (byFairy) g.fx.push({ type: 'text', x: c.x, y: c.y - 44, text: `${PETS[g.lootPet?.kind]?.name || 'Yoldaş'} açtı`, color: '#ffe9a8', size: 12, t: 1.2 });
  const stuck = openBox(g, c, c.x, c.y);
  if (!stuck) g.chests = g.chests.filter(k => k !== c);
  return !stuck;
}

// Ana karakter tıklanan kutuya yürür, varınca açar
function goToChest(g, id) {
  const c = g.chests.find(k => k.id === id);
  if (!c) return;
  moveTo(g, c.x, c.y);
  g.openId = id;
}

const CHEST_STEP = 34;   // üstüne basma mesafesi (peti olmayanlar için otomatik açma)
function tickChests(g, dt) {
  if (!g.chests.length && g.openId == null && !g.lootPet) return;
  const h = g.members[0], owner = lootCompanion(g), room = g.members.some(m => m.bag.length < BAG_SIZE);
  for (const c of [...g.chests]) {
    c.age += dt;
    if (c.age > (c.boss ? CHEST_TTL_BOSS : CHEST_TTL)) { g.chests = g.chests.filter(k => k !== c); g.fx.push({ type: 'text', x: c.x, y: c.y - 20, text: 'Kutu kayboldu', color: '#cfd8e8', size: 12, t: 1.4 }); if (g.openId === c.id) g.openId = null; continue; }
  }
  if (g.openId != null) {
    const c = g.chests.find(k => k.id === g.openId);
    if (!c) g.openId = null;
    else if (!h.down && dist(h, c) <= CHEST_REACH) { g.openId = null; if (h.dest && dist(h.dest, c) < 2) h.dest = null; openChest(g, c.id); }
  }
  // Peti (yoldaşı) olmayan kahraman, kutunun üstünden geçince kutuyu kendiliğinden açar
  if (!owner && !h.down) for (const c of [...g.chests]) if (c.age >= 0.3 && dist(h, c) <= CHEST_STEP && (room || !c.items.length)) openChest(g, c.id);
  if (h.down || !owner) { g.lootPet = null; return; }
  let run = g.lootPet;
  if (run && (run.owner !== owner.id || run.kind !== owner.look.pet)) run = g.lootPet = null;
  if (!run) {
    const chest = g.chests.filter(c => c.age >= FAIRY_DELAY && (room || !c.items.length))
      .sort((a,b) => dist(owner,a)-dist(owner,b))[0];
    if (!chest) return;
    const side = owner.heading == null || Math.cos(owner.heading) >= 0 ? -1 : 1;
    const x = owner.x + side * 33, y = owner.y + 12;
    run = g.lootPet = {owner:owner.id,kind:owner.look.pet,chest:chest.id,visited:[],
      x,y,sx:x,sy:y,tx:chest.x,ty:chest.y,elapsed:0,duration:Math.max(.28,Math.min(1.15,dist({x,y},chest)/300)),returning:false};
  }
  const side = owner.heading == null || Math.cos(owner.heading) >= 0 ? -1 : 1;
  const target = run.returning ? {x:owner.x + side * 33,y:owner.y + 12} : g.chests.find(c => c.id === run.chest);
  run.elapsed += dt;
  const p = Math.min(1,run.elapsed/run.duration), smooth = p*p*(3-2*p);
  if (target) {
    run.tx=target.x; run.ty=target.y;
    run.x=run.sx+(run.tx-run.sx)*smooth; run.y=run.sy+(run.ty-run.sy)*smooth;
  }
  if (run.returning) { if (p===1) g.lootPet=null; return; }
  if (!target || p===1) {
    if (target && (g.members.some(m => m.bag.length < BAG_SIZE) || !target.items.length)) {
      if (g.openId===target.id) { g.openId=null; if (h.dest && dist(h.dest,target)<2) h.dest=null; }
      openChest(g,target.id,true);
      g.fx.push({type:'pet-loot',x:run.x,y:run.y,t:.55});
      (run.visited ||= []).push(target.id);
    }
    const next = g.chests.filter(c => c.age >= FAIRY_DELAY && !run.visited?.includes(c.id)
        && (g.members.some(m => m.bag.length < BAG_SIZE) || !c.items.length))
      .sort((a,b) => dist({x:run.x,y:run.y},a)-dist({x:run.x,y:run.y},b))[0];
    if (next) Object.assign(run,{chest:next.id,sx:run.x,sy:run.y,elapsed:0,
      duration:Math.max(.22,Math.min(.8,dist(run,next)/320)),returning:false});
    else Object.assign(run,{returning:true,sx:run.x,sy:run.y,elapsed:0,duration:.45});
  }
}

// ---- Tüccarın satılık eşyaları: her seviyede yenilenir ----
const STOCK_SIZE = 8;
const STOCK_EPIC = 0.05; // tezgahtaki her eşyanın epik gelme ihtimali
const refreshPrice = g => Math.round(80 * (1 + 0.15 * (g.level - 1)));

function makeStock(g, random = Math.random) {
  const types = [...new Set(g.members.map(m => WEAPON_OF[m.role])), ...new Set(g.members.map(m => ARMOR_OF[m.role])), 'baslik', 'yuzuk', 'kupe', 'kolye'];
  const extra = ['pantolon', 'bot', 'kolluk', 'yuzuk', ...new Set(g.members.map(m => ARMOR_OF[m.role])), 'baslik', 'kupe', 'kolye'];
  for (let i = 0; types.length < STOCK_SIZE; i++) types.push(extra[i % extra.length]);
  g.stock = types.slice(0, STOCK_SIZE).map(type => rollLines(makeItem(g, type, random() < 1 - STOCK_EPIC ? 1 : 2, g.level, random), random, 1));
  g.stockLevel = g.level;
}

const ensureStock = (g, random = Math.random) => { if (g.stockLevel !== g.level) makeStock(g, random); };

function refreshStock(g, random = Math.random) {
  if (serviceAt(g) !== 'merchant' || g.gold < refreshPrice(g)) return false;
  g.gold -= refreshPrice(g);
  makeStock(g, random);
  return true;
}

// Alınan eşya, en çok işine yarayacak üyenin çantasına girer
function buyItem(g, id) {
  const it = g.stock.find(x => x.id === id);
  if (serviceAt(g) !== 'merchant' || !it || g.gold < buyPrice(it)) return null;
  const owner = giveLoot(g, it);
  if (!owner) return null;
  g.gold -= buyPrice(it);
  g.stock = g.stock.filter(x => x !== it);
  return owner;
}

// slot verilmezse boş ya da en zayıf uygun yuvaya takılır
function equipItem(g, m, id, slot) {
  const at = m.bag.findIndex(it => it.id === id);
  if (at < 0 || !canWear(m, m.bag[at])) return false;
  const item = m.bag[at], to = slot && slotsFor(item).includes(slot) ? slot : targetSlot(m, item), old = m.gear[to];
  changeStats(g, m, () => {
    m.gear[to] = item;
    if (old) m.bag[at] = old; else m.bag.splice(at, 1);
  });
  return true;
}

// Sürükle-bırak: çantada yer değiştirme ve iki aynı türde yuva (yüzükler) arasında takas
function moveBagItem(m, id, to) {
  const at = m.bag.findIndex(it => it.id === id);
  if (at < 0 || !m.bag.length) return false;
  to = Math.max(0, Math.min(m.bag.length - 1, to));
  if (to === at) return false;
  const [it] = m.bag.splice(at, 1); m.bag.splice(to, 0, it);
  return true;
}
function swapGear(g, m, a, b) {
  if (a === b || !(a in SLOTS) || !(b in SLOTS) || SLOT_KIND[a] !== SLOT_KIND[b] || !m.gear[a]) return false;
  changeStats(g, m, () => { [m.gear[a], m.gear[b]] = [m.gear[b], m.gear[a]]; });
  return true;
}

function unequipItem(g, m, slot) {
  const item = m.gear[slot];
  if (!item || m.bag.length >= BAG_SIZE) return false;
  changeStats(g, m, () => { m.gear[slot] = null; m.bag.push(item); });
  return true;
}

function equipBest(g, m) {
  // En güçlüden başlanır; her eşya o an en zayıf olan uygun yuvaya girer
  const options = m.bag.filter(it => canWear(m, it) && !isBroken(it)).sort((a, b) => score(m, b) - score(m, a));
  for (const it of options) if (isUpgrade(m, it)) equipItem(g, m, it.id);
}

function transferItem(from, to, id) {
  const at = from.bag.findIndex(it => it.id === id);
  if (at < 0 || from === to || to.bag.length >= BAG_SIZE) return false;
  to.bag.push(...from.bag.splice(at, 1));
  return true;
}

function discardItem(m, id) {
  m.bag = m.bag.filter(it => it.id !== id);
}

// En yüksek can/MP değişirken doluluk oranını korur (puanı geri alıp vererek can kazanılamaz)
function changeStats(g, m, change) {
  const hpBefore = maxHp(g, m), mpBefore = maxMp(g, m);
  change();
  m.hp *= maxHp(g, m) / hpBefore;
  m.mp *= maxMp(g, m) / mpBefore;
}

function spendPoint(g, m, key) {
  if (m.points <= 0 || !(key in m.stats)) return false;
  changeStats(g, m, () => { m.stats[key]++; m.points--; });
  return true;
}

function spendRecommended(g, m) {
  const plan = PLAN[m.role];
  while (spendPoint(g, m, plan[spentPoints(m) % plan.length]));
}

function refundPoints(g, m) {
  changeStats(g, m, () => {
    m.points += spentPoints(m);
    STATS.forEach(s => { m.stats[s.key] = 0; });
  });
}

function moveToward(e, to, step) {
  const d = dist(e, to);
  if (d <= step) { e.x = to.x; e.y = to.y; return; }
  e.x += (to.x - e.x) / d * step;
  e.y += (to.y - e.y) / d * step;
}

// The four roads meet gaps in the same ring used to draw the walls.
function stopAtTownWall(member, from) {
  const dx = member.x - from.x, dy = member.y - from.y;
  const length = Math.hypot(dx, dy), radius = Math.hypot(from.x - TOWN.x, from.y - TOWN.y);
  const clearance = TOWN_WALL_HALF + 7;
  if (!length || Math.abs(radius - TOWN.r) > length + clearance) return false;
  const steps = Math.ceil(length / 4);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + dx * i / steps - TOWN.x, y = from.y + dy * i / steps - TOWN.y;
    const r = Math.hypot(x, y);
    if (Math.abs(r - TOWN.r) >= clearance || Math.min(Math.abs(x), Math.abs(y)) < TOWN_GATE_HALF - 5) continue;
    // Older saves may already be within the wall. Allow them to move out on their own side.
    if (Math.abs(radius - TOWN.r) < clearance && (r - radius) * (radius - TOWN.r || 1) > 0) continue;
    member.x = from.x + dx * (i - 1) / steps;
    member.y = from.y + dy * (i - 1) / steps;
    return true;
  }
  return false;
}

function makeMember(g, role, x, y, gender = 'm') {
  const m = { id: g.nextId++, role, gender, x, y, cd: 0, cdMax: ROLES[role].rate, skillCd: 0, down: 0, state: 'Takipte',
    spec: null, skillUps: noSkills(), skillCds: noSkills(), castGap: 0, buffs: {}, shield: null,
    stats: { str: 0, dex: 0, int: 0, mag: 0, hp: 0, mp: 0 }, points: POINTS_PER_LEVEL * (g.level - 1),
    potionCd: { hp: 0, mp: 0 }, gear: Object.fromEntries(Object.keys(SLOTS).map(slot => [slot, null])), bag: [], look: { ...noLook(), gender } };
  m.gear.weapon = starterWeapon(g, role);
  m.hp = maxHp(g, m); m.mp = maxMp(g, m);
  if (g.autoPoints) { spendRecommended(g, m); spendSkillsRecommended(g, m); }
  return m;
}

// Karakter adı: harf, rakam, boşluk ve . _ - ; 2 ile 16 karakter arası
const NAME_MIN = 2, NAME_MAX = 16;
const cleanName = v => typeof v === 'string' ? [...v.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim() : '';
// Uygunsuz söz filtresi: rakam/simge ile yazılmış (s1k, 0rospu) ve uzatılmış (siiik) biçimler de yakalanır
const trFold = s => String(s).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
  .replace(/[0134578@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' })[c])
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
  .replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
const BAD_IN = ['orospu', 'yarak', 'amcik', 'amina', 'aminak', 'pezevenk', 'kahpe', 'ibne', 'serefsiz', 'yavsak', 'pust', 'surtuk', 'kaltak', 'gavat', 'siktir', 'sikerim', 'sikeyim', 'sikis', 'siktig', 'anasini', 'ananisik', 'gotver', 'fuck', 'bitch', 'cunt'];
const BAD_EQ = new Set(['amk', 'aq', 'amq', 'mk', 'sik', 'sikim', 'got', 'oc', 'pic', 'ami', 'am', 'skm', 'sg', 'siker', 'shit', 'dick']);
const badWord = w => { const f = trFold(w); return !!f && (BAD_EQ.has(f) || BAD_IN.some(r => f.includes(r))); };
// Ad kontrolü: ayraçlar yok sayılarak tüm ad ve her parça bakılır
const badName = v => { const s = String(v || ''); return BAD_IN.some(r => trFold(s).includes(r)) || s.split(/[\s._-]+/).some(badWord); };
const maskChat = t => String(t).split(/(\s+)/).map(w => /\S/.test(w) && badWord(w) ? '*'.repeat([...w].length) : w).join('');

function setHeroName(g, name) {
  const clean = cleanName(name);
  if ([...clean].length < NAME_MIN || badName(clean)) return false;
  g.heroName = clean;
  return true;
}

const emptyGame = () => ({
  heroName: '',
  level: 1, xp: 0, kills: 0, gold: START_GOLD, gems: START_GEMS, potions: { hp: START_POTIONS, mp: START_POTIONS, strongHp: 0 }, autoPotion: true, recall: 0, zerk: 0, zerkT: 0, zerkPots: 0, party: null, partyNear: 0,
  waiting: false, auto: false, autoPoints: false, alphaReward: 0, nextBoss: 1, nextId: 1, members: [], mobs: [], fx: [],
  ores: 0, fineOres: 0, talismans: 0, stones: {}, sstones: {}, scrolls: Object.fromEntries(Object.keys(SCROLLS).map(key => [key, 0])), effects: {}, lucky: false,
  bags: [], wardrobe: [], wardExp: {}, appearancePerks: {}, spirit:null, deals: { day: '', bought: [] }, wish: [], wishNote: '', visit: { day: '', n: 0 }, wk: { key: '', bought: false }, dyes: [], banners: [], banner: null, sandik: { n: 0, last: '' }, buyback: [], gq: { k: 0, b: 0 }, modeTry: { day: '', hiz: 0, rush: 0 }, wkb: { wk: '', hp: 1, tries: 0, done: false }, stock: [], stockLevel: 0, fxSeq: 0, pace: 1,
  pid: newPid(), wb: null, wbClaimed: -1, uq: null, medal: null, gifts: [], escrow: {}, pending: {}, mail: [],
  chests: [], chestId: 1, openId: null, instantLoot: false,
  par: 0, parXp: 0, han: [], petKills: {}, riftKeys: 1, rift: null, towerTry: { day: '', n: 0 }, guild: null, dailyDay: '', parena: { day: '', stage: 0, tries: 0 }, sn: { id: -1, pts: 0, claimed: 0 }, story: 0, streak: { day: '', n: 0 }, seenAt: 0, away: null, book: {}, bossBook: {}, title: '', lg: { key: weekKey(), n: 0, pk: '', pn: 0 }, lgClaim: prevWeekKey(), pvp: { w: 0, l: 0, honor: 0, spent: 0, wk: { key: weekKey(), n: 0, pk: '', pn: 0 }, mo: { key: monthKey(), n: 0, pk: '', pn: 0 } }, wkClaim: prevWeekKey(), quest: null, dungeonQ: [false,false,false,false], ach: {}, stat: { bosses: 0, war: 0, world: 0, questAll: 0, rift: 0, riftBest: 0, riftSet: 0, towerBest: 0, hizBest: 0, rushBest: 0, wkBoss: 0, rare: 0, uniq: 0, daily: 0 }, honorKing: false, flag: false, duel: null, challenge: null, out: [], duelSeen: {}, recallTo: null, parGiven: 0, depot: [], vault: 0, friends: [], capes: [], capeExp: {}, itemExp: {}, capeKey: null, apets: {}, apet: null, hide: {}, dbags: [], sTitles: [], sTitle: '', contact: new Map(), clk: DAY_LEN * 0.2, hid: { day: '', got: [] }, mats: { ot: 0, cevher: 0, kristal: 0 }, nodeT: {}
});
const heroState = () => ({ targetId: null, engagedId: null, dest: null, heading: -Math.PI / 2, state: 'Hazır' });

function createGame(random = Math.random, role = 'savasci', gender = 'm') {
  const g = emptyGame();
  const hero = makeMember(g, Object.hasOwn(ROLES, role) ? role : 'savasci', SPAWN.x, SPAWN.y, gender === 'f' ? 'f' : 'm');
  Object.assign(hero, heroState());
  g.members.push(hero);
  fillMobs(g, random);
  return g;
}

// Oyun başında seçilen sınıf ve cinsiyetle yeni, 1. seviye karakter kurar
function chooseHero(g, role, gender) {
  if (!Object.hasOwn(ROLES, role) || g.level > 1 || g.kills > 0) return false;
  const old = g.members[0];
  const m = makeMember(g, role, old.x, old.y, gender === 'f' ? 'f' : 'm');
  Object.assign(m, heroState());
  m.look = { ...old.look, gender: m.gender };
  g.members = [m];
  return true;
}

const normalCount = g => g.mobs.filter(m => !m.boss && !m.rift).length;
const baseMobCount = g => g.mobs.filter(m => !m.boss && !m.rift && !m.warGuard).length;

const firstAlpha = g => g.mobs.find(m => isFirstAlpha(m) && !m.dead);
const alphaDefeated = g => !!(g.bossBook['Alfa Kurt'] || g.alphaReward);
function guideHunt(g) {
  const h = g.members[0];
  let best = null, range = Infinity;
  for (const mob of g.mobs) {
    if (mob.dead || mob.boss || mob.raid || mob.rift || mob.war || mob.kind !== 'kurt' || mob.lv > 3) continue;
    const d = dist(h, mob);
    if (d < range) { best = mob; range = d; }
  }
  return best;
}
function guideGate(h, target) {
  if (!inTown(h) || inTown(target)) return null;
  const dx = target.x - TOWN.x, dy = target.y - TOWN.y;
  const x = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
  const y = x ? 0 : Math.sign(dy);
  const inside = { x:TOWN.x + x * (TOWN.r - 58), y:TOWN.y + y * (TOWN.r - 58) };
  return dist(h,inside) > 14 ? inside :
    { x:TOWN.x + x * (TOWN.r + 56), y:TOWN.y + y * (TOWN.r + 56) };
}

function firstAdventure(g) {
  const h = g.members[0];
  if (g.stat.denClears || g.duel || g.level > 12) return null;
  if (g.rift) {
    if (!g.rift.den) return null;
    const details = {
      pack:'İn kurtlarını yen. Kırmızı alandan çık.',
      howl:'Uluyan Kurdu hedef al ve ulumasını kes.',
      second:'İkinci sürüyü temizle.',
      choice:'Güvenli yol can yeniler. Karanlık yol tuzaklıdır.',
      trap:'Süre dolmadan kırmızı alanın dışına çık.',
      boss:'İnin Bekçisi’ni yen. Canın azalınca kırmızı iksire bas.'
    };
    return {step:4,title:`Kurt İni · Kat ${g.rift.floor}`,detail:details[g.rift.stage] || 'İlerlemek için odadaki kurtları yen.'};
  }
  if (alphaDefeated(g)) {
    if (g.alphaReward === 1) return {step:3,title:'Alfa Kurt ödülünü seç',detail:'Altın ya da Güç Cevheri'};
    return {step:4,title:'İlk zindanın açıldı',detail:'Kurt İni ücretsiz. Üç katı geç ve İnin Bekçisi’ni yen.',action:'den',cta:'Kurt İni’ne gir'};
  }
  const boss = firstAlpha(g), wolf = boss || guideHunt(g);
  if (!wolf) return {step:1,title:'İlk Bozkır Kurdu’nu bul',detail:'Haritada Bozkır Çayırları’na yönel.'};
  const gate = guideGate(h,wolf);
  if (gate) return {step:boss ? 3 : 1,title:'Şehir kapısından çık',detail:'İşaretli kapıyı kullan, sonra av alanına ilerle.',action:'walk',cta:'Kapıya yürü',target:gate};
  if (boss) return {step:3,title:'Alfa Kurt’u yen',detail:'Kırmızı saldırı alanından çık. Canın azalırsa iksir iç.',action:'target',cta:'Alfa Kurt’u hedefle',target:boss};
  const loot = g.chests.find(c => dist(h,c)<240 && (c.gold || c.ores || c.stones.length ||
    c.items.length && g.members.some(m => m.bag.length < BAG_SIZE)));
  if (g.kills > 0 && loot) return {step:2,title:'Ganimetini topla',detail:'Kutunun yanına gidince içindekiler çantana girer.',action:'loot',cta:'Kutuyu aç',target:loot};
  const item = h.bag.find(it => canWear(h,it) && !isBroken(it) && isUpgrade(h,it));
  if (g.kills > 0 && item && !Object.values(h.gear).some(it => it && !it.starter)) {
    return {step:2,title:'Yeni eşyanı tak',detail:'İşlemler sekmesinden Giy’e bas. Çift tıkla da takabilirsin.',action:'equip',cta:'Eşyayı göster',item:item.id};
  }
  const progress = g.level === 1 ? ` · Alfa Kurt hazırlığı %${Math.min(100,Math.floor(200*g.xp/xpNeed(g)))}` : '';
  return {step:1,title:g.kills ? 'Kurt avına devam et' : 'İlk Bozkır Kurdu’nu yen',
    detail:'Hedefi seç, ardından yetenek çubuğundaki ilk yeteneğe bas.'+progress,action:'target',cta:'Kurdu hedefle',target:wolf};
}

function spawnBoss(g, level, random = Math.random) {
  const stats = bossStats(level);
  // Boss, kendi seviyesinin bölgesindeki bir av alanında belirir (100 üstü seviyeler en uzak bölgede)
  const z = zoneOf(level);
  const spots = Object.values(GROUNDS).flat().map(([x, y]) => ({ x, y, d: Math.abs(zoneOf(zoneLevel(x, y)) - z) }));
  const best = Math.min(...spots.map(s => s.d)), pool = spots.filter(s => s.d === best);
  const fallback = pool[Math.floor(random() * pool.length)];
  const wolf = level === 1 ? guideHunt(g) : null;
  const at = wolf ? { x: wolf.homeX, y: wolf.homeY } : fallback;
  const x = at.x + random() * 80 - 40, y = at.y + random() * 80 - 40;
  g.mobs.push({ id: g.nextId++, boss: level, stats, x, y, homeX: x, homeY: y, hp: stats.hp, cd: 0, slam: 4, dead: 0, aggro: null });
  g.fx.push({ type: 'banner', text: 'Boss geldi: ' + stats.name + ' · Bölge ' + (z + 1), color: '#ffa896', size: 26, t: 3 });
}

// Her seviyenin bossu, deneyim çubuğu yarıya gelince sırayla çıkar. Haritada aynı anda tek boss olur.
function checkBoss(g) {
  if (g.mobs.some(m => m.boss && !m.world && !m.war && !m.rift && !m.raid && !m.uniq)) return;
  if (!alphaDefeated(g) && g.level <= 12 && (g.level > 1 || g.xp >= xpNeed(g) / 2)) {
    g.nextBoss = Math.max(2, g.nextBoss);
    spawnBoss(g, 1);
    return;
  }
  if (g.level > g.nextBoss || (g.level === g.nextBoss && g.xp >= xpNeed(g) / 2)) spawnBoss(g, g.nextBoss++);
}

// Haritadaki canavar sayısını seviyeye uygun hale getirir
function spawnWarBosses(g) {
  if (g.mobs.some(m => m.war)) return;
  WAR_BOSS_SPOTS.forEach(([x, y], i) => {
    const level = WAR_LEVEL + 2 * i + 1, stats = bossStats(level);   // 92, 94 ... 110
    g.mobs.push({ id: g.nextId++, boss: level, war: true, stats, x, y, homeX: x, homeY: y, hp: stats.hp, cd: 0, slam: 4, dead: 0, aggro: null });
  });
}

// Eski sürümden kalan (seviyesiz ya da bölgesine uymayan) canavarları temizler: Savaş Diyarı'nda yalnız 91+ seviyeli 8 tür kalır
function fixMobs(g) {
  const bad = m => {
    if (m.boss || m.rift) return false;
    if (!Number.isInteger(m.lv) || !m.k || !KINDS[m.kind] || m.lv !== zoneLevel(m.homeX, m.homeY)) return true;
    return inWar(m.homeX, m.homeY) && !WAR_KINDS.includes(m.kind);
  };
  if (g.mobs.some(bad)) {
    const hid = g.members[0].targetId;
    g.mobs = g.mobs.filter(m => !bad(m));
    if (hid && !g.mobs.some(m => m.id === hid)) g.members[0].targetId = g.members[0].engagedId = null;
  }
}

function spawnWarArenaResidents(g) {
  for (const spec of WAR_SITE_BOSSES) {
    if (g.mobs.some(m => m.warSite === spec.arena)) continue;
    const { x, y } = ARENAS[spec.arena];
    const stats = { ...bossStats(spec.level), name:spec.name, color:spec.color, art:spec.art, skills:spec.skills };
    g.mobs.push({ id:g.nextId++, boss:spec.level, war:true, warSite:spec.arena, stats,
      x, y, homeX:x, homeY:y, hp:stats.hp, cd:0, slam:4, dead:0, aggro:null });
  }
  for (const [key, theme] of Object.entries(WAR_ARENA_GUARDS)) {
    const arena = Number(key), { x, y, r } = ARENAS[arena];
    const count = 6;
    for (let i = 0; i < count; i++) {
      const id = arena * 10 + i;
      if (g.mobs.some(m => m.warGuard === id)) continue;
      const a = Math.PI * .18 + Math.floor(i / 2) * TAU / 3 + (i % 2 ? .18 : -.16);
      const px = x + Math.cos(a) * (r + 113 + i % 2 * 16);
      const py = y + Math.sin(a) * (r + 132 + i % 2 * 18);
      const kind = theme.kinds[Math.floor(i / 2)], lv = zoneLevel(px, py), k = scaledKind(kind, lv);
      g.mobs.push({ id:g.nextId++, warGuard:id, warArena:arena, kind, lv, k,
        x:px, y:py, homeX:px, homeY:py, hp:k.hp, cd:0, dead:0, aggro:null });
    }
  }
}

function fillMobs(g, random = Math.random) {
  fixMobs(g);
  spawnWarBosses(g);
  for (let count = baseMobCount(g); count < mobCount(g.level); count++) {
    const { kind, x: cx, y: cy } = SPOT_SEQ[count % SPOT_SEQ.length];
    const angle = random() * Math.PI * 2, reach = Math.sqrt(random()) * GROUND_RADIUS;
    const x = cx + Math.cos(angle) * reach, y = cy + Math.sin(angle) * reach;
    const lv = zoneLevel(x, y), k = scaledKind(kind, lv);
    g.mobs.push({ id: g.nextId++, kind, lv, k, x, y, homeX: x, homeY: y, hp: k.hp, cd: 0, dead: 0, aggro: null });
  }
  spawnWarArenaResidents(g);
}


const liveMob = (g, id) => id === DUEL_FOE ? (g.duel?.phase === 'fight' ? g.duel.foe : null) : g.mobs.find(m => m.id === id && !m.dead) || null;

// Şehir suru: hedefe giden düz çizgi suru kapı dışından kesiyorsa en uygun kapıdan dolaşan ara noktalar
const TOWN_GATES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function crossesTownWall(a, b) {
  const L = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.ceil(L / 8), clear = TOWN_WALL_HALF + 10;
  for (let i = 1; i < steps; i++) {
    const x = a.x + (b.x - a.x) * i / steps - TOWN.x, y = a.y + (b.y - a.y) * i / steps - TOWN.y;
    if (Math.abs(Math.hypot(x, y) - TOWN.r) < clear && Math.min(Math.abs(x), Math.abs(y)) >= TOWN_GATE_HALF - 12) return true;
  }
  return false;
}
function townRoute(from, to) {
  if (!crossesTownWall(from, to)) return [];
  const inside = Math.hypot(from.x - TOWN.x, from.y - TOWN.y) < TOWN.r;
  let best = null;
  for (const [dx, dy] of TOWN_GATES) {
    const pin = { x: TOWN.x + dx * (TOWN.r - 70), y: TOWN.y + dy * (TOWN.r - 70) }, pout = { x: TOWN.x + dx * (TOWN.r + 70), y: TOWN.y + dy * (TOWN.r + 70) };
    const path = inside ? [pin, pout] : [pout, pin];
    const cost = Math.hypot(path[0].x - from.x, path[0].y - from.y) + Math.hypot(to.x - path[1].x, to.y - path[1].y) + (crossesTownWall(from, path[0]) ? 1e6 : 0);
    if (!best || cost < best.cost) best = { cost, path };
  }
  return best.path;
}
function moveTo(g, x, y) {
  const h = g.members[0];
  const goal = { x: Math.max(20, Math.min(WORLD.w - 20, x)), y: Math.max(20, Math.min(WORLD.h - 20, y)) };
  const via = g.rift ? [] : townRoute(h, goal);
  h.route = via.length ? [...via.slice(1), goal] : [];
  h.dest = via.length ? via[0] : goal;
  h.targetId = h.engagedId = null;
  cancelRecall(g, 'Hareket ettin · Dönüş iptal');
  g.openId = null;
}

function attack(g, id, selectOnly = false) {
  const h = g.members[0];
  g.openId = null;
  if (h.down || !liveMob(g, id) || (h.targetId === id && !!h.targetOnly === selectOnly)) return;
  if (g.mounted) { if (!g.fx.some(f => f.type === 'text' && f.mountNote)) g.fx.push({ type: 'text', x: h.x, y: h.y - 62, text: 'Önce in (B)', color: '#ffd9a0', size: 14, t: 1.1, mountNote: true }); return; }
  h.targetId = id; h.targetOnly = selectOnly; h.basicAttackId = null; h.engagedId = null; h.dest = null;
  cancelRecall(g);
}

function attackNearest(g) {
  const h = g.members[0];
  const selected = liveMob(g, h.targetId);
  if (selected && h.targetOnly) { attack(g, selected.id); return; }
  let best = null;
  for (const m of g.mobs) {
    if (!m.dead && dist(h, m) < 800 && (!best || dist(h, m) < dist(h, best))) best = m;
  }
  if (best) attack(g, best.id);
}

// Z: en yakın düşmanı işaretler; tekrar basınca sıradaki yakın düşmana geçer
function targetNext(g) {
  const h = g.members[0];
  if (h.down) return false;
  const list = g.mobs.filter(m => !m.dead && dist(h, m) < 800).sort((a, b) => dist(h, a) - dist(h, b));
  if (!list.length) return false;
  const i = list.findIndex(m => m.id === h.targetId);
  attack(g, list[(i + 1) % list.length].id, true);
  return true;
}

function stopAttack(g) {
  const h = g.members[0];
  h.targetId = h.engagedId = h.dest = null;
  h.targetOnly = false;
}

// Savaş Diyarı 91. seviyeden önce kapalıdır: içeri girenler sınırın hemen dışına geri itilir
const warBlocked = g => g.level < WAR_LEVEL && !g.gmGod;
function warGate(g) {
  if (!warBlocked(g)) return;
  const h = g.members[0];
  const x = Math.min(h.x, OLD_W - 40), y = Math.min(h.y, OLD_H - 40), dx = x - h.x, dy = y - h.y;
  g.members.forEach(m => { m.x += dx; m.y += dy; m.holdX = m.x; m.holdY = m.y; });
  h.dest = null; h.targetId = h.engagedId = null;
  if (!g.fx.some(f => f.type === 'banner' && f.war)) g.fx.push({ type: 'banner', war: true, text: `Savaş Diyarı'na ${WAR_LEVEL}. seviyeden sonra girilir`, color: '#ffb4a8', size: 22, t: 2.4 });
}
// to: 'war' ise takım Savaş Meydanı'na ışınlanır, yoksa şehre döner. Düello sürerken ışınlanılmaz.
function startRecall(g, to = null) {
  const h = g.members[0];
  if (h.down || g.recall > 0 || inDuel(g)) return false;
  if (to === 'war' && warBlocked(g)) { g.fx.push({ type: 'banner', war: true, text: `Savaş Diyarı'na ${WAR_LEVEL}. seviyeden sonra girilir`, color: '#ffb4a8', size: 22, t: 2.4 }); return false; }
  if (to === 'rift') { if (g.rift || riftBlockAny(g, g.riftPick)) return false; }
  else if (to === 'war' ? Math.hypot(h.x - WAR_PLAZA.x, h.y - WAR_PLAZA.y) < WAR_PLAZA.r + 200 : inTown(h) && !g.rift) return false;
  stopAttack(g);
  g.recallTo = to === 'war' || to === 'rift' ? to : null;
  g.recall = recallDuration(g.recallTo);
  return true;
}

function cancelRecall(g, message) {
  if (g.recall <= 0) return;
  const city = !g.recallTo;
  g.recall = 0;
  g.recallTo = null;
  if (!city || !message) return;
  const h = g.members[0];
  g.fx.push(
    { type: 'recall-break', x: h.x, y: h.y, t: 0.55, life: 0.55 },
    { type: 'text', x: h.x, y: h.y - 99, text: message, color: '#ffb5a4', size: 15, t: 1.5 }
  );
}

function interruptRecallOnDamage(g, member) {
  if (member === g.members[0] && !g.recallTo) cancelRecall(g, 'Hasar aldın · Dönüş iptal');
}

function arriveTown(g) {
  const city = !g.recallTo;
  const h = g.members[0], from = { x: h.x, y: h.y }, rgb = g.recallTo === 'war' ? '255,150,110' : g.recallTo === 'rift' ? '200,150,255' : '150,205,255', rift = g.recallTo === 'rift' && !riftBlockAny(g, g.riftPick), war = g.recallTo === 'war', at = rift ? RIFT_IN : war ? { x: WAR_PLAZA.x - WAR_PLAZA.r + 112, y: WAR_PLAZA.y } : SPAWN;
  if (!rift && g.rift) endRift(g, '', false);
  g.recall = 0; g.recallTo = null; g.waiting = false;
  stopAttack(g);
  Object.assign(h, { x: at.x, y: at.y, heading: war || rift ? 0 : -Math.PI / 2 });
  if (rift) { beginRift(g); if (g.rift) g.rift.zi = g.coopZi || null; }
  g.coopZi = null;
  g.members.slice(1).forEach((m, i) => { Object.assign(m, formationSlot(h, i)); m.holdX = m.x; m.holdY = m.y; });
  g.mobs.forEach(mob => { mob.aggro = null; });
  const type = city ? 'recall-portal' : 'portal';
  g.fx.push({ type, x: from.x, y: from.y, rgb, t: 1.1, life: 1.1 }, { type, x: h.x, y: h.y, rgb, arrive: true, t: 1.5, life: 1.5 });
  if (!city) g.fx.push({ type: 'revive', x: h.x, y: h.y, t: 0.9 });
}

// ---- Gök Yarığı mantığı ----
const RIFT_TIERS = [
  { hp: 1.6, dmg: 1.3, xp: 1.5 }, { hp: 2.4, dmg: 1.7, xp: 2 }, { hp: 3.6, dmg: 2.2, xp: 3 },
  { hp: 5.4, dmg: 2.9, xp: 4 }, { hp: 8, dmg: 3.8, xp: 5 }];
const RIFT_TIME = 1800, RIFT_KEY_MAX = 20;
function addRiftKey(g, n = 1) { g.riftKeys = Math.min(RIFT_KEY_MAX, g.riftKeys + n); }
// Girişin neden olmadığını söyler; '' ise girilebilir
function riftBlock(g, tier, continuing = false) {
  const t = RIFT_TIERS[tier - 1], h = g.members[0];
  if (!t) return 'Kademe seç';
  if (g.level < LEVEL_CAP) return `Yalnız ${LEVEL_CAP}. seviyede girilir`;
  if (g.rift && !(continuing && g.rift.done && !g.rift.tower && g.rift.tier + 1 === tier)) return 'Zaten Yarık’tasın';
  if (h.down || inDuel(g)) return 'Şu an girilemez';
  if (tier > (g.stat.riftBest || 0) + 1) return `Önce Kademe ${tier - 1} tamamlanmalı`;
  if (g.riftKeys < 1) return 'Yarık Anahtarın yok';
  return '';
}
function startRift(g, tier) {
  const why = riftBlock(g, tier);
  if (why) { g.fx.push({ type: 'banner', text: why, color: '#ffb4a8', size: 22, t: 2.4 }); return false; }
  g.riftPick = tier;
  return startRecall(g, 'rift');
}
function continueRift(g) {
  const tier = (g.rift?.tier || 0) + 1;
  if (!g.rift?.done || g.recall > 0 || riftBlock(g, tier, true)) return false;
  endRift(g, '', true);
  return startRift(g, tier);
}
const RIFT_STAGE = { x: RIFT_IN.x + 525, y: RIFT_IN.y, left: -610, right: 640, top: -385, bottom: 385 };
const RIFT_WAVES = [
  { name: 'Kırık Geçit', count: 10, offset: -230, spread: 140 },
  { name: 'Yıldız Köprüsü', count: 14, offset: 30, spread: 240 },
  { name: 'Tutulma Tahtı', count: 16, offset: 300, spread: 275 }
];
function riftStyle(r) {
  return r.daily ? 'daily' : r.weekly ? 'weekly' : r.mode || (r.tower ? 'tower' : 'final');
}
function riftSpawn(i, count, offset, spread, random) {
  const angle = i * Math.PI * 2 / count;
  return { x: RIFT_STAGE.x + offset + Math.cos(angle) * spread * 0.7 + random() * 20,
    y: RIFT_STAGE.y + Math.sin(angle) * spread * 0.86 + random() * 20 - 10 };
}
function spawnRiftWave(g, wave, random = Math.random) {
  const r = g.rift, spec = RIFT_WAVES[wave], tier = RIFT_TIERS[r.tier - 1];
  g.mobs = g.mobs.filter(m => !m.rift);
  r.wave = wave; r.kills = 0; r.need = spec.count;
  for (let i = 0; i < spec.count; i++) {
    const kind = WAR_KINDS[(i + wave * 2) % WAR_KINDS.length], base = scaledKind(kind, LEVEL_CAP);
    const k = { ...base, hp: Math.round(base.hp * tier.hp), dmg: Math.round(base.dmg * tier.dmg), xp: Math.round(base.xp * tier.xp) };
    const { x, y } = riftSpawn(i, spec.count, spec.offset, spec.spread, random);
    g.mobs.push({ id: g.nextId++, kind, lv: LEVEL_CAP, k, x, y, homeX: x, homeY: y, hp: k.hp, cd: 0, dead: 0, aggro: null, rift: true });
  }
  g.fx.push({ type: 'banner', text: (wave + 1) + '/3 · ' + spec.name, color: '#e5ceff', size: 25, t: 3 });
}
function beginRift(g) {
  if (g.riftPick === DEN_PICK || g.riftPick === DEN_MASTER_PICK) return beginDen(g, g.riftPick === DEN_MASTER_PICK);
  if (g.riftPick === DUNGEON_PICK.forge) return beginThemeDungeon(g, 'forge');
  if (g.riftPick === DUNGEON_PICK.frost) return beginThemeDungeon(g, 'frost');
  if (g.riftPick === 0) return beginTower(g);
  if (g.riftPick === -1) return beginDaily(g);
  if (g.riftPick <= -2) return beginMode(g, g.riftPick);
  const tier = g.riftPick;
  g.riftKeys--; g.rift = { tier, t: RIFT_TIME, kills: 0, boss: false };
  spawnRiftWave(g, 0);
}
function spawnRiftBoss(g) {
  const t = RIFT_TIERS[g.rift.tier - 1], base = bossStats(LEVEL_CAP);
  const stats = { ...base, name: `Göğün Son Muhafızı (K${g.rift.tier})`, hp: Math.round(base.hp * t.hp * 2.5), dmg: Math.round(base.dmg * t.dmg), xp: Math.round(base.xp * t.xp * 3) };
  g.mobs = g.mobs.filter(m => !m.rift);
  const x = RIFT_STAGE.x + 355, y = RIFT_STAGE.y;
  g.mobs.push({ id: g.nextId++, boss: LEVEL_CAP, rift: true, stats, x, y, homeX: x, homeY: y, hp: stats.hp, cd: 0, slam: 4, dead: 0, aggro: null });
  g.rift.boss = true; g.rift.phase = 1; g.rift.hazardIn = 4;
  g.fx.push({ type: 'banner', text: stats.name + ' ortaya çıktı!', color: '#ff9ac8', size: 28, t: 3.2 });
}
// Yarık seti düşmesi: sıradan canavardan küçük, bossdan büyük şansla; parça takımdan rastgele bir üyenin setinden gelir
function riftDrop(g, chance, announce = true) {
  if (Math.random() >= chance) return null;
  const m = g.members[Math.floor(Math.random() * g.members.length)];
  const it = makeRiftItem(g, m.role, Math.floor(Math.random() * RIFT_PIECES.length));
  const owner = giveLoot(g, it);
  if (!owner) { if (g.mail.length < MAIL_MAX) g.mail.push(it); else return null; }
  g.stat.riftSet = (g.stat.riftSet || 0) + 1;
  if (announce) g.fx.push({ type: 'banner', text: `YARIK SETİ: ${itemName(it)}`, color: RIFT_SETS[m.role].color, size: 26, t: 5 }, { type: 'levelup', t: 1.2 });
  g.lootNote = `Yarık seti düştü: ${itemName(it)}.`;
  return it;
}
function riftBossKilled(g) {
  if (g.rift.done) return;
  const tier = g.rift.tier;
  const keyReward = tier >= 4 || (tier < RIFT_TIERS.length && tier > (g.stat.riftBest || 0));
  g.rift.mark = null; g.rift.t = Math.max(g.rift.t, 8);
  riftDrop(g, Math.min(1, 0.3 + 0.2 * tier));
  if (tier >= 3) riftDrop(g, 0.1 * tier);
  seasonAdd(g, 15);
  g.stat.rift++; g.rift.done = true; g.stat.riftBest = Math.max(g.stat.riftBest || 0, tier); leagueScore(g, 20 * tier);
  const gems = 4 * tier, talis = tier >= 3 ? tier - 2 : 0;
  g.gems = Math.min(1e9, g.gems + gems); g.talismans = Math.min(TALISMAN_MAX, g.talismans + talis);
  g.ores = Math.min(ORE_MAX, g.ores + 4 * tier);
  if (keyReward) addRiftKey(g, 1);
  g.xp += Math.round(parNeed(g.par) * 0.12 * tier); capXp(g);
  if (tier < RIFT_TIERS.length) g.fx.push({ type: 'banner', text: `Kademe ${tier} tamamlandı · Yarık menüsünden devam et`, color: '#e5c5ff', size: 21, t: 5 });
  g.fx.push({ type: 'banner', text: `GÖK YARIĞI TAMAMLANDI · +${gems} elmas${talis ? `, +${talis} tılsım` : ''}, +${4 * tier} maden${keyReward ? ', +1 anahtar' : ''}`, color: '#ffd873', size: 22, t: 4 });
}
// ---- Sonsuz Kule: Yarık arenasında kat kat yükselen canavarlar; her 10. katta boss; günde 3 hak, anahtar gerekmez ----
const TOWER_TRIES = 3, TOWER_TIME = 600, TOWER_TIME_ADD = 45, TOWER_TIME_MAX = 900, TOWER_NEED = 14;
const towerMul = f => ({ hp: 1.4 * Math.pow(1.1, f - 1), dmg: 1.2 * Math.pow(1.06, f - 1), xp: 1 + 0.12 * f });
const towerTriesLeft = g => TOWER_TRIES - (g.towerTry.day === dayKey() ? g.towerTry.n : 0);
function towerBlock(g) {
  const h = g.members[0];
  if (g.level < LEVEL_CAP) return `Yalnız ${LEVEL_CAP}. seviyede girilir`;
  if (g.rift) return 'Zaten Yarık’tasın';
  if (h.down || inDuel(g)) return 'Şu an girilemez';
  if (towerTriesLeft(g) < 1) return `Bugünkü ${TOWER_TRIES} hakkını kullandın`;
  return '';
}
const riftBlockAny = (g, pick) => pick === DUNGEON_PICK.forge || pick === DUNGEON_PICK.frost ? dungeonBlock(g, pick === DUNGEON_PICK.forge ? 'forge' : 'frost') : pick === DEN_PICK || pick === DEN_MASTER_PICK ? denBlock(g, pick === DEN_MASTER_PICK) : pick <= -2 ? modeBlock(g, pick) : pick === 0 ? towerBlock(g) : pick === -1 ? dailyBlock(g) : riftBlock(g, pick);
function startTower(g) {
  const why = towerBlock(g);
  if (why) { g.fx.push({ type: 'banner', text: why, color: '#ffb4a8', size: 22, t: 2.4 }); return false; }
  g.riftPick = 0;
  return startRecall(g, 'rift');
}
// ---- Kule modları (Hız Kulesi, Boss Rush) ve Haftanın Efendisi ----
const MODE_TRIES = 2, HIZ_TIME = 300, HIZ_ADD = 20, HIZ_MAX = 420, RUSH_TIME = 600, RUSH_ADD = 60, RUSH_MAX = 1200, WK_TRIES = 5, WK_HP_MUL = 40, WK_TIME = 600;
const WK_NAMES = ['Fırtına Hükümdarı', 'Kemik Kral', 'Alev Efendisi', 'Buz Hâkimi', 'Gölge Sultan', 'Taş Dev', 'Kum Kâhini'];
const wkBossName = (wk = weekKey()) => WK_NAMES[dayHash(wk) % WK_NAMES.length];
const modeTriesLeft = (g, m) => MODE_TRIES - (g.modeTry.day === dayKey() ? g.modeTry[m] : 0);
function wkState(g, wk = weekKey()) { if (g.wkb.wk !== wk) g.wkb = { wk, hp: 1, tries: 0, done: false }; return g.wkb; }
function modeBlock(g, pick) {
  const h = g.members[0];
  if (g.level < LEVEL_CAP) return `Yalnız ${LEVEL_CAP}. seviyede girilir`;
  if (g.rift) return 'Zaten bir koşudasın';
  if (h.down || inDuel(g)) return 'Şu an girilemez';
  if (pick === -2 && modeTriesLeft(g, 'hiz') < 1) return `Bugünkü ${MODE_TRIES} hakkını kullandın`;
  if (pick === -3 && modeTriesLeft(g, 'rush') < 1) return `Bugünkü ${MODE_TRIES} hakkını kullandın`;
  if (pick === -4) { const w = wkState(g); if (w.done) return 'Bu haftanın Efendisini yendin'; if (w.tries >= WK_TRIES) return `Bu hafta ${WK_TRIES} hakkını kullandın`; }
  return '';
}
function startMode(g, pick) {
  const why = modeBlock(g, pick);
  if (why) { g.fx.push({ type: 'banner', text: why, color: '#ffb4a8', size: 22, t: 2.4 }); return false; }
  g.riftPick = pick;
  return startRecall(g, 'rift');
}
function beginMode(g, pick) {
  const base = { tier: 0, tower: true, floor: 1, kills: 0, need: TOWER_NEED, boss: false };
  if (pick === -2) { g.modeTry = { ...g.modeTry, day: dayKey(), hiz: (g.modeTry.day === dayKey() ? g.modeTry.hiz : 0) + 1, rush: g.modeTry.day === dayKey() ? g.modeTry.rush : 0 }; g.rift = { ...base, mode: 'hiz', label: 'Hız Kulesi', t: HIZ_TIME }; }
  else if (pick === -3) { g.modeTry = { ...g.modeTry, day: dayKey(), rush: (g.modeTry.day === dayKey() ? g.modeTry.rush : 0) + 1, hiz: g.modeTry.day === dayKey() ? g.modeTry.hiz : 0 }; g.rift = { ...base, mode: 'rush', label: 'Boss Rush', t: RUSH_TIME }; }
  else { const w = wkState(g); w.tries++; g.rift = { ...base, weekly: true, label: wkBossName(), t: WK_TIME }; }
  spawnTowerFloor(g, 1);
}
const RUSH_OPPONENTS = [
  { name: 'Demir Cellat', art: 4, skills: ['zirh'] },
  { name: 'Kül Hükümdarı', art: 8, skills: ['alan'], reach: 160 },
  { name: 'Buz Kehaneti', art: 3, skills: ['emme'] },
  { name: 'Son Gardiyan', art: 9, skills: ['avci', 'ofke'] }
];
function spawnModeBoss(g, f) {
  const r = g.rift, lv = LEVEL_CAP, base = bossStats(lv);
  let stats, hp;
  if (r.weekly) { stats = { ...base, name: wkBossName(), hp: Math.round(base.hp * WK_HP_MUL), dmg: Math.round(base.dmg * 1.6), xp: Math.round(base.xp * 20) }; hp = Math.max(1, Math.round(stats.hp * g.wkb.hp)); }
  else { const m = towerMul(f), opponent = RUSH_OPPONENTS[(f - 1) % RUSH_OPPONENTS.length]; stats = { ...base, ...opponent, hp: Math.round(base.hp * m.hp * 2.2), dmg: Math.round(base.dmg * m.dmg * 1.1), xp: Math.round(base.xp * m.xp * 3) }; hp = stats.hp; }
  r.floor = f; r.kills = 0; r.need = 0; r.boss = true; r.bossDead = false; r.mark = null; r.hazardIn = 5;
  const x = RIFT_STAGE.x + 300, y = RIFT_STAGE.y;
  g.mobs.push({ id: g.nextId++, boss: lv, rift: true, stats, x, y, homeX: x, homeY: y, hp, cd: 0, slam: 4, dead: 0, aggro: null });
  g.mobs.forEach(m => { m.aggro = null; });
  g.fx.push({ type: 'banner', text: r.weekly ? `${stats.name}!` : `Boss Rush · ${f}. Boss`, color: '#ff9ac8', size: 28, t: 2.4 });
}
function rushClear(g) {
  const r = g.rift, f = r.floor, gold = 300 * f * Math.max(1, g.level / 10 | 0);
  g.gold += gold; g.stat.rushBest = Math.max(g.stat.rushBest || 0, f); seasonAdd(g, 3);
  g.gems = Math.min(1e9, g.gems + 1); if (f % 5 === 0) g.talismans = Math.min(TALISMAN_MAX, g.talismans + 1);
  riftDrop(g, f % 5 === 0 ? 0.25 : 0.05, true);
  r.t = Math.min(RUSH_MAX, r.t + RUSH_ADD);
  g.fx.push({ type: 'banner', text: `${f}. boss yenildi: +${gold} altın, +1 elmas`, color: '#ffd873', size: 22, t: 3 });
  spawnTowerFloor(g, f + 1);
}
function weeklyFinish(g) {
  const w = wkState(g); w.done = true; w.hp = 0; g.stat.wkBoss = (g.stat.wkBoss || 0) + 1; seasonAdd(g, 40);
  g.gems = Math.min(1e9, g.gems + 10); g.talismans = Math.min(TALISMAN_MAX, g.talismans + 5); g.ores = Math.min(ORE_MAX, g.ores + 20); addRiftKey(g, 2);
  riftDrop(g, 1, true); riftDrop(g, 0.5, true);
  g.fx.push({ type: 'banner', text: `${wkBossName()} yenildi: +10 elmas, +5 tılsım, +20 maden, +2 anahtar`, color: '#ffd873', size: 24, t: 4.5 });
  endRift(g, '', true);
}
function hizFinish(g) {
  const f = Math.max(0, g.rift.floor - 1), gems = Math.floor(f / 2);
  g.gems = Math.min(1e9, g.gems + gems); seasonAdd(g, f);
  g.fx.push({ type: 'banner', text: `Hız Kulesi bitti: ${f} kat · +${gems} elmas`, color: '#ffd873', size: 24, t: 4 });
  endRift(g, '', true);
}
function spawnTowerFloor(g, f, random = Math.random) {
  g.mobs = g.mobs.filter(m => !m.rift);
  const r = g.rift, rule = r.daily ? DAILY_RULES[r.rule] : null, lv = r.daily ? Math.max(30, g.level) : LEVEL_CAP;
  if (r.weekly || r.mode === 'rush') { spawnModeBoss(g, f); return; }
  const mul = rule ? { hp: rule.hp * (1 + 0.15 * (f - 1)), dmg: rule.dmg * (1 + 0.1 * (f - 1)), xp: rule.xp } : towerMul(f);
  const bossFloor = r.daily ? f === DAILY_FLOORS : f % 10 === 0;
  const count = bossFloor ? 0 : rule ? Math.max(3, Math.round((10 + f * 3) * rule.cnt * 0.75)) : TOWER_NEED + Math.min(10, f >> 1);
  r.floor = f; r.kills = 0; r.need = count; r.boss = bossFloor; r.bossDead = false;
  r.mark = null; r.hazardIn = 5;
  for (let i = 0; i < count; i++) {
    const kind = WAR_KINDS[(i + f) % WAR_KINDS.length], base = scaledKind(kind, lv);
    const k = { ...base, hp: Math.round(base.hp * mul.hp), dmg: Math.round(base.dmg * mul.dmg), xp: Math.round(base.xp * mul.xp) };
    const { x, y } = riftSpawn(i, count, r.mode === "hiz" ? (f % 2 ? -110 : 180) : 40, r.mode === "hiz" ? 150 : 280, random);
    g.mobs.push({ id: g.nextId++, kind, lv, k, x, y, homeX: x, homeY: y, hp: k.hp, cd: 0, dead: 0, aggro: null, rift: true });
  }
  if (bossFloor) {
    const base = bossStats(lv), stats = { ...base, skills: rule?.boss ? [...rule.boss] : base.skills, name: r.daily ? `Zindan Efendisi` : `Kule Muhafızı (Kat ${f})`, hp: Math.round(base.hp * mul.hp * 3), dmg: Math.round(base.dmg * mul.dmg), xp: Math.round(base.xp * mul.xp * 3) };
    const x = RIFT_STAGE.x + 300, y = RIFT_STAGE.y;
    g.mobs.push({ id: g.nextId++, boss: lv, rift: true, stats, x, y, homeX: x, homeY: y, hp: stats.hp, cd: 0, slam: 4, dead: 0, aggro: null });
  }
  g.mobs.forEach(m => { m.aggro = null; });
  g.fx.push({ type: 'banner', text: r.daily ? `${rule.name} · Kat ${f}/${DAILY_FLOORS}` : bossFloor ? `Kat ${f} · Kule Muhafızı!` : `Kat ${f}`, color: bossFloor ? '#ff9ac8' : '#d9b8ff', size: 28, t: 2.4 });
}
function beginTower(g) {
  g.towerTry = { day: dayKey(), n: (g.towerTry.day === dayKey() ? g.towerTry.n : 0) + 1 };
  g.rift = { tier: 0, tower: true, floor: 1, t: TOWER_TIME, kills: 0, need: TOWER_NEED, boss: false };
  spawnTowerFloor(g, 1);
}
function towerClear(g) {
  const r = g.rift, f = r.floor;
  if (r.weekly) { weeklyFinish(g); return; }
  if (r.mode === 'rush') { rushClear(g); return; }
  if (r.daily) {
    const rule = DAILY_RULES[r.rule], gold = Math.round(200 * f * Math.max(1, g.level / 10 | 0) * rule.rew);
    g.gold += gold; seasonAdd(g, 2);
    if (f >= DAILY_FLOORS) { dailyFinish(g, rule); return; }
    r.t += 40; g.fx.push({ type: 'banner', text: `Kat ${f} geçildi: +${gold} altın`, color: '#ffd873', size: 22, t: 2.5 });
    spawnTowerFloor(g, f + 1); return;
  }
  if (r.mode === 'hiz') g.stat.hizBest = Math.max(g.stat.hizBest || 0, f); else g.stat.towerBest = Math.max(g.stat.towerBest || 0, f);
  seasonAdd(g, 3);
  const gold = 300 * f * Math.max(1, g.level / 10 | 0);
  g.gold += gold;
  const gems = f % 5 === 0 ? Math.ceil(f / 3) : 0, talis = f % 10 === 0 ? 1 : 0;
  g.gems = Math.min(1e9, g.gems + gems); if (talis) g.talismans = Math.min(TALISMAN_MAX, g.talismans + talis);
  if (f % 10 === 0) g.ores = Math.min(ORE_MAX, g.ores + f / 2);
  g.xp += Math.round(parNeed(g.par) * 0.01 * (1 + f / 10)); capXp(g);
  riftDrop(g, f % 10 === 0 ? 0.4 : f % 5 === 0 ? 0.08 : 0.01, true);
  if (f % 10 === 0 && f >= 20) addRiftKey(g, 1);
  r.t = r.mode === 'hiz' ? Math.min(HIZ_MAX, r.t + HIZ_ADD) : Math.min(TOWER_TIME_MAX, r.t + TOWER_TIME_ADD);
  g.fx.push({ type: 'banner', text: `Kat ${f} geçildi: +${gold} altın${gems ? `, +${gems} elmas` : ''}${talis ? ', +1 tılsım' : ''}`, color: '#ffd873', size: 22, t: 3 });
  spawnTowerFloor(g, f + 1);
}
function towerBossKilled(g) { if (g.rift?.tower) towerClear(g); }
// ---- Lonca ve takas ----
// Bu işlevler S ("sunucu deposu": { guilds, trades, inbox }) üzerinde çalışır. Şimdilik S tarayıcıda yerel olarak tutulur;
// sunucu geldiğinde yalnızca S'nin okunup yazıldığı yer (arayüzdeki backend) değişir, kurallar aynı kalır.
const GUILD_COST = 5000, GUILD_MAX = 30, GUILD_MIN_LEVEL = 10, TRADE_FEE = 0.05, TRADE_MAX_OPEN = 5;
const GUILD_STEP = 1500, UNION_MAX = 3, UNION_XP = 0.03;   // lv n için n²·1500 puan (100 altın = 1 puan): lv1 = 150 bin altın, lv10 = 15 milyon altın
const guildLevelOf = pts => Math.min(10, Math.floor(Math.sqrt(Math.max(0, pts) / GUILD_STEP)));
const guildNeedFor = lv => lv >= 10 ? Infinity : (lv + 1) * (lv + 1) * GUILD_STEP;
const newStore = () => ({ guilds: {}, trades: {}, inbox: {}, unions: {} });
const cleanStore = S => { const o = newStore(); if (S && typeof S === 'object') for (const k of Object.keys(o)) if (S[k] && typeof S[k] === 'object') o[k] = S[k]; return o; };
const guildNameOk = n => typeof n === 'string' && /^[0-9A-Za-zÇĞİÖŞÜçğıöşü ]{3,16}$/.test(n.trim());
const guildTagOk = t => typeof t === 'string' && /^[0-9A-Z]{2,4}$/.test(t);
function guildSync(S, g) {
  if (!g.guild) return null;
  const gd = S.guilds[g.guild.id];
  if (!gd || !gd.members[g.pid]) { g.guild = null; return null; }
  g.guild = { id: gd.id, tag: gd.tag, name: gd.name, lv: guildLevelOf(gd.pts), pts: gd.pts, al: unionAllies(S, gd.id).length };
  gd.members[g.pid].n = g.heroName;
  return gd;
}
function guildCreate(S, g, name, tag) {
  name = String(name || '').trim(); tag = String(tag || '').toUpperCase();
  if (g.guild) return 'Zaten bir loncadasın';
  if (g.level < GUILD_MIN_LEVEL) return `Lonca kurmak için ${GUILD_MIN_LEVEL}. seviye gerekir`;
  if (!guildNameOk(name)) return 'Lonca adı 3-16 harf/rakam olmalı';
  if (!guildTagOk(tag)) return 'Etiket 2-4 harf/rakam (BÜYÜK) olmalı';
  if (Object.values(S.guilds).some(x => x.name.toLowerCase() === name.toLowerCase() || x.tag === tag)) return 'Bu ad ya da etiket alınmış';
  if (g.gold < GUILD_COST) return `${GUILD_COST} altın gerekir`;
  g.gold -= GUILD_COST;
  const id = 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  S.guilds[id] = { id, name, tag, leader: g.pid, pts: 0, members: { [g.pid]: { n: g.heroName, p: 0 } } };
  g.guild = { id, tag, name, lv: 0, pts: 0 };
  return '';
}
function guildJoin(S, g, id) {
  const gd = S.guilds[id];
  if (g.guild) return 'Zaten bir loncadasın';
  if (!gd) return 'Lonca bulunamadı';
  if (Object.keys(gd.members).length >= GUILD_MAX) return 'Lonca dolu';
  gd.members[g.pid] = { n: g.heroName, p: 0 };
  g.guild = { id, tag: gd.tag, name: gd.name, lv: guildLevelOf(gd.pts), pts: gd.pts };
  return '';
}
function guildLeave(S, g) {
  const gd = g.guild && S.guilds[g.guild.id];
  g.guild = null;
  if (!gd) return;
  delete gd.members[g.pid];
  const rest = Object.keys(gd.members);
  if (!rest.length) { delete S.guilds[gd.id]; unionClean(S); }
  else if (gd.leader === g.pid) gd.leader = rest.sort((a, b) => gd.members[b].p - gd.members[a].p)[0];
}
function guildDonate(S, g, gold) {
  const gd = guildSync(S, g);
  gold = Math.floor(gold);
  if (!gd) return 'Bir loncada değilsin';
  if (!(gold >= 100) || gold > g.gold) return 'Yeterli altının yok';
  g.gold -= gold;
  const pts = Math.floor(gold / 100);
  gd.pts += pts; gd.members[g.pid].p += pts;
  guildSync(S, g);
  return '';
}
const guildXpMult = g => 1 + 0.01 * (g.guild?.lv || 0) + UNION_XP * Math.min(UNION_MAX - 1, g.guild?.al || 0);
// Birlik: en çok 3 lonca; yalnız lonca liderleri kurar/davet eder/kabul eder. u = { id, leader: loncaId, guilds: [loncaId], inv: [loncaId] }
const unionOf = (S, gid) => Object.values(S.unions || {}).find(u => u.guilds.includes(gid)) || null;
const unionAllies = (S, gid) => { const u = unionOf(S, gid); return u ? u.guilds.filter(x => x !== gid && S.guilds[x]) : []; };
function unionClean(S) {
  S.unions = S.unions || {};
  for (const u of Object.values(S.unions)) {
    u.guilds = u.guilds.filter(x => S.guilds[x]); u.inv = (u.inv || []).filter(x => S.guilds[x] && !unionOf(S, x));
    if (u.guilds.length < 2 && !u.inv.length || !u.guilds.length) delete S.unions[u.id];
    else if (!u.guilds.includes(u.leader)) u.leader = u.guilds[0];
  }
}
const isGuildLeader = (S, g) => !!(g.guild && S.guilds[g.guild.id] && S.guilds[g.guild.id].leader === g.pid);
function unionInvite(S, g, targetId) {
  if (!isGuildLeader(S, g)) return 'Yalnız lonca lideri birlik işlemi yapabilir';
  const me = g.guild.id, t = S.guilds[targetId];
  if (!t || targetId === me) return 'Lonca bulunamadı';
  if (unionOf(S, targetId)) return 'O lonca zaten bir birlikte';
  let u = unionOf(S, me);
  if (u && u.leader !== me) return 'Yalnız birliğin lideri lonca davet edebilir';
  if (u && u.guilds.length + u.inv.length >= UNION_MAX) return `Birlik en fazla ${UNION_MAX} lonca olur`;
  if (u && u.inv.includes(targetId)) return 'Zaten davet edildi';
  if (!u) { const id = 'U' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); u = S.unions[id] = { id, leader: me, guilds: [me], inv: [] }; }
  u.inv.push(targetId);
  return '';
}
function unionAccept(S, g, uid) {
  if (!isGuildLeader(S, g)) return 'Yalnız lonca lideri birlik işlemi yapabilir';
  const u = S.unions[uid], me = g.guild.id;
  if (!u || !u.inv.includes(me)) return 'Davet geçersiz';
  if (unionOf(S, me)) return 'Zaten bir birliktesin';
  if (u.guilds.length >= UNION_MAX) return 'Birlik dolu';
  u.inv = u.inv.filter(x => x !== me); u.guilds.push(me);
  for (const o of Object.values(S.unions)) if (o !== u) o.inv = o.inv.filter(x => x !== me);
  unionClean(S); guildSync(S, g);
  return '';
}
function unionDecline(S, g, uid) {
  if (!isGuildLeader(S, g)) return 'Yalnız lonca lideri birlik işlemi yapabilir';
  const u = S.unions[uid]; if (!u) return 'Davet geçersiz';
  u.inv = u.inv.filter(x => x !== g.guild.id); unionClean(S);
  return '';
}
function unionLeave(S, g) {
  if (!isGuildLeader(S, g)) return 'Yalnız lonca lideri birlikten ayırabilir';
  const u = unionOf(S, g.guild.id); if (!u) return 'Bir birlikte değilsin';
  u.guilds = u.guilds.filter(x => x !== g.guild.id); unionClean(S); guildSync(S, g);
  return '';
}
// ---- Lonca görevleri, ligi ve dükkanı (haftalık) ----
// Oyuncu canavar/boss keserken g.gq sayaçları artar; panel açıkken ya da 20 sn'de bir loncanın kaydına eklenir.
const GQ_MIN = 30, GQ_REWARD = { gems: 2, talismans: 2, pts: 150 }, LEAGUE_REWARDS = [{ gems: 8, talismans: 3 }, { gems: 5, talismans: 2 }, { gems: 2, talismans: 1 }];
function guildRoll(S, gd, wk = weekKey()) {
  const n = Object.keys(gd.members).length;
  if (!gd.q || gd.q.wk !== wk) gd.q = { wk, kill: { goal: 1500 + 400 * n, prog: 0 }, boss: { goal: 10 + 2 * n, prog: 0 }, claimed: {} };
  if (!gd.ls || gd.ls.wk !== wk) { gd.prev = gd.ls || null; gd.ls = { wk, n: 0 }; }
  for (const mm of Object.values(gd.members)) if (!mm.w || mm.w.wk !== wk) { mm.pw = mm.w || null; mm.w = { wk, n: 0 }; }
  return gd;
}
function guildFlush(S, g, wk = weekKey()) {
  const gd = guildSync(S, g); if (!gd) return null;
  guildRoll(S, gd, wk);
  const k = g.gq.k, b = g.gq.b; g.gq.k = 0; g.gq.b = 0;
  if (k || b) {
    gd.q.kill.prog += k; gd.q.boss.prog += b;
    const sc = k + b * 10; gd.ls.n += sc; gd.members[g.pid].w.n += sc;
  }
  return gd;
}
const guildQuestDone = gd => !!gd.q && gd.q.kill.prog >= gd.q.kill.goal && gd.q.boss.prog >= gd.q.boss.goal;
function guildQuestClaim(S, g, wk = weekKey()) {
  const gd = guildFlush(S, g, wk); if (!gd) return 'Bir loncada değilsin';
  if (!guildQuestDone(gd)) return 'Görev henüz bitmedi';
  if (gd.q.claimed[g.pid]) return 'Ödülü zaten aldın';
  if (gd.members[g.pid].w.n < GQ_MIN) return `Ödül için en az ${GQ_MIN} katkı puanı gerekir`;
  gd.q.claimed[g.pid] = true;
  g.gems += GQ_REWARD.gems; g.talismans = Math.min(TALISMAN_MAX, g.talismans + GQ_REWARD.talismans);
  gd.pts += GQ_REWARD.pts; gd.members[g.pid].p += GQ_REWARD.pts; guildSync(S, g);
  return '';
}
// Lig: geçen haftanın puanına göre loncalar sıralanır; ilk 3 lonca üyelerine ödül verir
function leagueRanking(S, wk = prevWeekKey()) {
  return Object.values(S.guilds).filter(x => x.prev && x.prev.wk === wk && x.prev.n > 0).sort((a, b) => b.prev.n - a.prev.n);
}
function guildLeagueClaim(S, g, wk = prevWeekKey(), now = weekKey()) {
  const gd = guildFlush(S, g, now); if (!gd) return 'Bir loncada değilsin';
  const mm = gd.members[g.pid];
  if (mm.lc === wk) return 'Lig ödülünü zaten aldın';
  const rank = leagueRanking(S, wk).findIndex(x => x.id === gd.id);
  if (rank < 0 || rank > 2) return 'Loncan geçen hafta ilk 3’e girmedi';
  if (!mm.pw || mm.pw.wk !== wk || mm.pw.n < GQ_MIN) return `Ödül için geçen hafta en az ${GQ_MIN} katkı puanı gerekir`;
  const r = LEAGUE_REWARDS[rank]; mm.lc = wk;
  g.gems += r.gems; g.talismans = Math.min(TALISMAN_MAX, g.talismans + r.talismans);
  return '';
}
const unionScore = (S, gid) => { const u = unionOf(S, gid); return (u ? u.guilds : [gid]).reduce((a, id) => a + (S.guilds[id]?.ls?.n || 0), 0); };
// Dükkan: harcanabilir katkı = bağış puanı - harcanan
const GSHOP = {
  tecrube: { name: 'Tecrübe parşömeni', pts: 10, lv: 0, give: g => { g.scrolls.tecrube = Math.min(SCROLL_MAX, g.scrolls.tecrube + 1); } },
  servet: { name: 'Servet parşömeni', pts: 10, lv: 0, give: g => { g.scrolls.servet = Math.min(SCROLL_MAX, g.scrolls.servet + 1); } },
  tilsim: { name: '3 Koruma Tılsımı', pts: 15, lv: 1, give: g => { g.talismans = Math.min(TALISMAN_MAX, g.talismans + 3); } },
  anahtar: { name: 'Yarık Anahtarı', pts: 30, lv: 1, give: g => addRiftKey(g, 1) },
  cevher: { name: '10 Güç Cevheri', pts: 25, lv: 2, give: g => { g.ores = Math.min(ORE_MAX, g.ores + 10); } },
  elmas: { name: '8 Elmas', pts: 40, lv: 3, give: g => { g.gems += 8; } },
  sancak: { name: 'Lonca Sancağı (özel)', pts: 120, lv: 5, give: g => { if (!g.banners.includes('lonca')) g.banners.push('lonca'); } }
};
const guildSpare = (gd, pid) => { const mm = gd.members[pid]; return mm ? Math.max(0, mm.p - (mm.s || 0)) : 0; };
function guildShopBuy(S, g, key) {
  const it = GSHOP[key], gd = guildSync(S, g);
  if (!it || !gd) return 'Bir loncada değilsin';
  if (g.guild.lv < it.lv) return `Lonca seviyesi ${it.lv} gerekir`;
  if (key === 'sancak' && g.banners.includes('lonca')) return 'Zaten var';
  if (guildSpare(gd, g.pid) < it.pts) return `${it.pts} katkı puanı gerekir`;
  gd.members[g.pid].s = (gd.members[g.pid].s || 0) + it.pts; it.give(g);
  return '';
}
// Takas: eşya emanete alınır (teklifi veren kaybeder, iptalde geri gelir); alıcı kabul edince altın öder, satıcıya %5 kesintiyle posta bırakılır
function tradeOffer(S, g, m, itemId, toPid, price) {
  const it = m.bag.find(x => x.id === itemId);
  price = Math.floor(Number(price) || 0);
  if (!it) return 'Eşya çantanda yok';
  if (it.starter || it.exp) return 'Bu eşya takas edilemez';
  if (typeof toPid !== 'string' || !/^[a-z0-9]{6,20}$/i.test(toPid) || toPid === g.pid) return 'Geçerli bir takas kodu gir';
  if (price < 0 || price > 1e7) return 'Fiyat 0 ile 10.000.000 arasında olmalı';
  if (Object.values(S.trades).filter(t => t.from === g.pid && t.st === 'open').length >= TRADE_MAX_OPEN) return `En fazla ${TRADE_MAX_OPEN} açık teklifin olabilir`;
  m.bag.splice(m.bag.indexOf(it), 1);
  const id = 'T' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  S.trades[id] = { id, from: g.pid, fromName: g.heroName, to: toPid, item: JSON.parse(JSON.stringify(it)), price, st: 'open', at: Date.now() };
  return '';
}
const inboxOf = (S, pid) => (S.inbox[pid] = S.inbox[pid] || []);
function tradeAccept(S, g, m, id) {
  const t = S.trades[id];
  if (!t || t.st !== 'open' || t.to !== g.pid) return 'Teklif geçersiz';
  if (g.gold < t.price) return 'Altının yetmiyor';
  const it = cleanItem(t.item);
  if (!it) { delete S.trades[id]; return 'Eşya bozuk, teklif silindi'; }
  if (m.bag.length >= BAG_SIZE) return 'Çantan dolu';
  g.gold -= t.price;
  it.id = g.nextId++;
  m.bag.push(it);
  if (t.price > 0) inboxOf(S, t.from).push({ gold: Math.floor(t.price * (1 - TRADE_FEE)), note: `${g.heroName} ${itemName(it)} için ödedi` });
  delete S.trades[id];
  return '';
}
function tradeDecline(S, g, id) {   // alıcı reddeder ya da satıcı iptal eder: eşya satıcıya posta olarak döner
  const t = S.trades[id];
  if (!t || t.st !== 'open' || (t.to !== g.pid && t.from !== g.pid)) return 'Teklif geçersiz';
  inboxOf(S, t.from).push({ item: t.item, note: 'Takas teklifi geri döndü' });
  delete S.trades[id];
  return '';
}
function tradeCollect(S, g, m) {
  const box = S.inbox[g.pid];
  if (!box || !box.length) return 0;
  let n = 0;
  const keep = [];
  for (const e of box) {
    if (e.item) {
      const it = cleanItem(e.item);
      if (it && m.bag.length < BAG_SIZE) { it.id = g.nextId++; m.bag.push(it); n++; } else if (it) keep.push(e);
    } else if (typeof e.gift === 'string' && allCosmeticIds().includes(e.gift)) {
      g.wardrobe.includes(e.gift) || g.wardrobe.push(e.gift);
      if (g.wardExp[e.gift] !== 0) g.wardExp[e.gift] = Math.max(Date.now(), g.wardExp[e.gift] || 0) + 30 * 864e5;
      n++;
    } else if (e.gold > 0) { g.gold += Math.floor(e.gold); n++; }
  }
  S.inbox[g.pid] = keep;
  return n;
}
// ---- Günlük zindan: her gün farklı kural, 5 katlık kısa koşu (günde 1 hak, 30. seviyeden itibaren) ----
const DAILY_FLOORS = 5, DAILY_TIME = 420;
const DAILY_RULES = [
  { name: 'Kalabalık Gün', info: 'İki kat canavar, daha az canlı; Efendi alan darbesi vurur', cnt: 2, hp: 0.6, dmg: 0.9, xp: 0.6, rew: 1, boss: ['alan'] },
  { name: 'Devler Günü', info: 'Az ama çok dayanıklı canavarlar; Efendi canını yeniler', cnt: 0.4, hp: 2.6, dmg: 1.2, xp: 2, rew: 1, boss: ['yenile'] },
  { name: 'Cam Top Günü', info: 'Canavarlar kırılgan ama çok sert vurur; Efendi canı azalınca öfkelenir', cnt: 1, hp: 0.5, dmg: 2, xp: 1, rew: 1, boss: ['ofke'] },
  { name: 'Zırhlı Gün', info: 'Çok canlı, az vuran canavarlar; Efendi zırhlıdır', cnt: 1, hp: 1.9, dmg: 0.7, xp: 1.3, rew: 1, boss: ['zirh'] },
  { name: 'Kanlı Ay', info: 'Çok tehlikeli; ödül %50 fazla; Efendi alan vurur ve öfkelenir', cnt: 1, hp: 1.2, dmg: 2.3, xp: 1.5, rew: 1.5, boss: ['alan', 'ofke'] },
  { name: 'Fırtına Günü', info: 'Süre 5 dakika; çok canavar, hızlı ol; Efendi alan vurur', cnt: 1.5, hp: 0.8, dmg: 1.3, xp: 1, rew: 1.2, time: 300, boss: ['alan'] },
  { name: 'Uzun Gün', info: 'Süre 10 dakika; sağlam canavarlar, Efendi canını yeniler ve öfkelenir', cnt: 0.8, hp: 1.5, dmg: 1.1, xp: 1.2, rew: 1.2, time: 600, boss: ['yenile', 'ofke'] }
];
const dailyRuleOf = (key = dayKey()) => { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % DAILY_RULES.length; };
function dailyBlock(g) {
  const h = g.members[0];
  if (g.level < 30) return 'Günlük zindan 30. seviyeden sonra açılır';
  if (g.rift) return 'Zaten bir koşudasın';
  if (h.down || inDuel(g)) return 'Şu an girilemez';
  if (g.dailyDay === dayKey()) return 'Bugünkü hakkını kullandın';
  return '';
}
function startDaily(g) {
  const why = dailyBlock(g);
  if (why) { g.fx.push({ type: 'banner', text: why, color: '#ffb4a8', size: 22, t: 2.4 }); return false; }
  g.riftPick = -1;
  return startRecall(g, 'rift');
}
function beginDaily(g) {
  g.dailyDay = dayKey();
  g.rift = { tier: 0, tower: true, daily: true, rule: dailyRuleOf(), floor: 1, t: DAILY_RULES[dailyRuleOf()].time || DAILY_TIME, kills: 0, need: 0, boss: false };
  spawnTowerFloor(g, 1);
}
function dailyFinish(g, rule) {
  const k = rule.rew, gems = Math.round(6 * k), talis = k > 1 ? 3 : 2;
  g.gems = Math.min(1e9, g.gems + gems); g.talismans = Math.min(TALISMAN_MAX, g.talismans + talis);
  g.ores = Math.min(ORE_MAX, g.ores + Math.round(4 * k));
  seasonAdd(g, 25); g.stat.daily = (g.stat.daily || 0) + 1;
  if (g.level >= LEVEL_CAP) riftDrop(g, 0.3 * k, true);
  g.fx.push({ type: 'banner', text: `Günlük zindan tamamlandı: +${gems} elmas, +${talis} tılsım`, color: '#ffd873', size: 24, t: 4 });
  endRift(g, '', true);
}
// ---- Sezonlar: 6 haftalık; sezon puanı canavar, boss, Yarık, Kule ve zindandan gelir; ödül yolu 10 basamak ----
const SEASON_DAYS = 42, SEASON_START = Date.UTC(2026, 11, 1);
const SEASON_STEPS = [
  { need: 30, gold: 1500 }, { need: 70, gems: 3 }, { need: 120, tal: 1 }, { need: 180, gems: 5 }, { need: 250, key: 1 },
  { need: 330, gems: 6, tal: 1 }, { need: 420, ores: 8 }, { need: 520, gems: 8 }, { need: 640, tal: 2, key: 1 }, { need: 800, gems: 20, tal: 3, champ: 1 }];
const SEASON_NAMES = ['Kış', 'Bahar', 'Yaz', 'Güz'];
function seasonIdAt(d = new Date()) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - SEASON_START) / (SEASON_DAYS * 864e5)); }
const seasonName = id => `${SEASON_NAMES[((id % 4) + 4) % 4]} Sezonu ${id + 1}`;
function seasonEnd(id) { const d = new Date(SEASON_START + (id + 1) * SEASON_DAYS * 864e5); return d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
function seasonGive(g, st) {
  g.gold += (st.gold || 0) * Math.max(1, g.level / 10 | 0); g.gems = Math.min(1e9, g.gems + (st.gems || 0));
  if (st.tal) g.talismans = Math.min(TALISMAN_MAX, g.talismans + st.tal);
  if (st.ores) g.ores = Math.min(ORE_MAX, g.ores + st.ores);
  if (st.key) addRiftKey(g, st.key);
  if (st.champ) grantChampion(g);
}
// Sezonun son ödülü: 30 günlük Şampiyon Pelerini ve unvanı (tekrar alırsan süre yenilenir)
function grantChampion(g) {
  const until = Date.now() + 30 * 864e5;
  if (!g.capes.includes('sampiyon')) g.capes.push('sampiyon');
  g.capeExp.sampiyon = until; g.capeKey = 'sampiyon';
  if (!g.sTitles.includes('sampiyon')) g.sTitles.push('sampiyon');
  g.itemExp['title:sampiyon'] = until; g.sTitle = 'sampiyon';
  g.fx.push({ type: 'banner', text: 'Sezon Şampiyonu! Özel pelerin ve unvan 30 gün senin', color: '#7fe8ff', size: 26, t: 5 });
}
function rollSeason(g, now = new Date()) {
  const cur = seasonIdAt(now);
  if (g.sn.id === cur) return null;
  let auto = 0;
  if (g.sn.id >= 0) for (let i = g.sn.claimed; i < SEASON_STEPS.length; i++) if (g.sn.pts >= SEASON_STEPS[i].need) { seasonGive(g, SEASON_STEPS[i]); auto++; }
  g.sn = { id: cur, pts: 0, claimed: 0 };
  g.fx.push({ type: 'banner', text: `Yeni sezon: ${seasonName(cur)}${auto ? ` (eski sezondan ${auto} ödül otomatik alındı)` : ''}`, color: '#a8e6ff', size: 24, t: 4 });
  return cur;
}
const seasonAdd = (g, n) => { if (n) g.sn.pts = Math.min(1e7, g.sn.pts + n); };
function claimSeason(g) {
  const i = g.sn.claimed, st = SEASON_STEPS[i];
  if (!st || g.sn.pts < st.need) return false;
  seasonGive(g, st); g.sn.claimed++;
  g.fx.push({ type: 'banner', text: `Sezon ödülü ${i + 1}/${SEASON_STEPS.length} alındı`, color: '#a8e6ff', size: 22, t: 3 });
  return true;
}
// ---- Hikâye: bölüm bölüm açılan kısa anlatı, her bölümün ödülü var ----
const STORY_PRE = 5;   // başa eklenen ilk adım bölümleri; eski kayıtlar bu kadar ileri alınır
const STORY = [
  { name: 'İlk Adım', text: 'Kam, elindeki asayla yeri gösteriyor: “Önce çevreni tanı. Şehrin dışında canavarlar dolaşıyor; birkaçını kes.”', need: 5, info: '5 canavar kes', val: g => g.kills, rew: { gold: 250 } },
  { name: 'Çırak Savaşçı', text: '“İyi, eli yatkınmış,” diyor kam. “Şimdi sağlam bir seviye topla; bozkır acemilere acımaz.”', need: 5, info: '5. seviyeye ulaş', val: g => g.level, rew: { gold: 400, gems: 1 } },
  { name: 'Silahını Kuşan', text: 'Canavarlardan düşen eşyaları çantana al ve kuşan. Kam: “Çıplak elle kurt avlanmaz.”', need: 2, info: '2 parça eşya kuşan', val: g => Object.values(g.members[0].gear).filter(Boolean).length, rew: { gold: 600, gems: 1 } },
  { name: 'Bozkırın Yolcusu', text: 'Yeni bir güç hissediyorsun. Biraz daha ilerle, bölgenin ötesine bak.', need: 10, info: '10. seviyeye ulaş', val: g => g.level, rew: { gold: 1000, gems: 1 } },
  { name: 'Yolun Başı', text: 'Kam gülümsüyor: “Artık bozkırın türküsünü duyabilirsin. Devam et.”', need: 25, info: '25 canavar kes', val: g => g.kills, rew: { gold: 1500, gems: 1 } },
  { name: 'Bozkırın Fısıltısı', text: 'Yel, otların arasından eski bir türkü taşıyor. Yaşlı kam “Bozkır uyanıyor,” diyor, “ama önce ellerini kana bulaman gerek.”', need: 50, info: '50 canavar kes', val: g => g.kills, rew: { gold: 600 } },
  { name: 'İlk Yürüyüş', text: 'Kam, yıldızların yer değiştirdiğini söylüyor. Kuzeyde bir şey kıpırdıyor; sen güçlenmeden oraya gidemezsin.', need: 30, info: '30. seviyeye ulaş', val: g => g.level, rew: { gems: 2 } },
  { name: 'Boz Kurdun İzi', text: 'Sürü başı kurtlar eski yeminini bozdu. Onları dize getirmeden bozkırın kuzeyi açılmayacak.', need: 5, info: '5 boss kes', val: g => g.stat.bosses, rew: { gems: 3, tal: 1 } },
  { name: 'Demir Kapılar', text: 'Savaş Diyarı’nın kapıları açılıyor. Orada yalnız güçlüler konuşuyor; kılıçların dili hiç yalan söylemez.', need: 60, info: '60. seviyeye ulaş', val: g => g.level, rew: { gems: 4 } },
  { name: 'Savaşın Tadı', text: 'Diyarın meydanında bir meydan okuma dalgası var. Kam: “Bir kez galip gelmeden yıldız gökte durmaz.”', need: 1, info: 'Bir düello kazan', val: g => g.pvp.w, rew: { gems: 4, tal: 1 } },
  { name: 'Zirveye Yürüyüş', text: 'Gök yarılıyor gibi. Seviye 110’a ulaşan, göğün çatlağını görebilecek.', need: 110, info: '110. seviyeye ulaş', val: g => g.level, rew: { gems: 8, key: 1 } },
  { name: 'Gök Yarığı', text: 'Kırık Geçit’i aş ve Tutulma Tahtı’na ulaş. Göğün Son Muhafızı seni bekliyor.', need: 1, info: 'Göğün Son Muhafızı’nı yen', val: g => g.stat.rift, rew: { gems: 10, tal: 2 } },
  { name: 'Sonsuz Merdiven', text: 'Yarığın içinden bir kule yükseliyor; katları ve muhafızları var. Tırmanan, göğün sırrını duyacak.', need: 10, info: 'Sonsuz Kule’de 10. kata çık', val: g => g.stat.towerBest, rew: { gems: 12, tal: 2 } },
  { name: 'Yıldızların Efendisi', text: 'Kam gülümsüyor: “Bozkır uyandı; artık sen onun türküsüsün.” Destanın başlıyor.', need: 10, info: 'Destan seviyesi 10', val: g => g.par, rew: { gems: 20, tal: 3, key: 2 } }
];
function claimStory(g) {
  const ch = STORY[g.story];
  if (!ch || ch.val(g) < ch.need) return false;
  seasonGive(g, ch.rew); g.story++; seasonAdd(g, 5);
  g.fx.push({ type: 'banner', text: `Hikâye: ${ch.name} tamamlandı`, color: '#ffe9a8', size: 24, t: 4 });
  return true;
}
// ---- Hancı: Bozkır Hanı'nın görev defteri. Önce 110. seviyeye kadar işler, sonra Destan işleri ----
const INN_NPC = { name: 'Hancı', x: TOWN.x - 158 * TK, y: TOWN.y - 452 * TK + 46 };
// Günlük görevlerden (kes, boss, takımla av) farklıdır: nadir ve eşsiz av, eşya, + basma, düello, başarım, zindan, kule ve Destan işleri
const gearCount = (g, rar) => g.members.reduce((n, m) => n + Object.values(m.gear).filter(it => it && it.rarity >= rar).length, 0);
const maxPlusOf = g => g.members.reduce((best, m) => Math.max(best, ...Object.values(m.gear).filter(Boolean).map(it => it.plus || 0), ...m.bag.map(it => it.plus || 0)), 0);
const HAN_QUESTS = (() => {
  const lv = (n, name, rew) => ({ name, info: `${n}. seviyeye ulaş`, need: n, val: g => g.level, rew });
  const par = (n, name, rew) => ({ name, info: `Destan seviyesi ${n}`, need: n, val: g => g.par, rew, par: true });
  const q = (val, n, name, info, rew, isPar = false) => ({ name, info, need: n, val, rew, par: isPar });
  const st = key => g => g.stat[key] || 0;
  const rareN = st('rare'), uniqN = st('uniq'), worldN = st('world'), warN = st('war'), dailyN = st('daily'), towerN = st('towerBest');
  const achN = g => Object.keys(g.ach).length, duelN = g => g.pvp.w;
  return [
    lv(5, 'Hana Hoş Geldin', { gold: 300 }),
    q(rareN, 1, 'Nadir Av', 'Adında “Nadir” yazan bir canavar kes', { gold: 400, ores: 2 }),
    lv(10, 'Yola Çıkan', { gold: 500, tal: 1 }),
    q(g => gearCount(g, 1), 3, 'Kuşanmış Yolcu', '3 parça nadir ya da üstü eşya kuşan', { gold: 600, ores: 3 }),
    lv(15, 'Çırağın Sınavı', { gold: 700, gems: 1 }),
    q(maxPlusOf, 3, 'Demirci Çırağı', 'Bir eşyayı +3 bas', { gold: 800, ores: 3 }),
    lv(20, 'Hanın Dostu', { gold: 900, tal: 1 }),
    q(rareN, 5, 'Nadirlerin Avcısı', '5 nadir canavar kes', { gold: 1000, ores: 4 }),
    lv(25, 'Kervan Muhafızı', { gold: 1100, gems: 1 }),
    q(g => gearCount(g, 2), 3, 'Epik Kuşanış', '3 parça epik ya da üstü eşya kuşan', { gold: 1200, tal: 1, ores: 4 }),
    lv(30, 'Yolların Hâkimi', { gold: 1300, gems: 1, tal: 1 }),
    q(dailyN, 1, 'Zindan Fatihi', 'Günlük zindanı tamamla', { gold: 1400, ores: 5 }),
    lv(35, 'Gözü Pek', { gold: 1500 }),
    q(duelN, 1, 'Meydanın Galibi', 'Bir düello kazan', { gold: 1600, tal: 1 }),
    lv(40, 'Kırk Yılın Savaşçısı', { gold: 1700 }),
    q(achN, 10, 'Başarım Avcısı', '10 başarım kazan', { gold: 1800, ores: 6 }),
    lv(45, 'Bozkırın Gölgesi', { gold: 1900, gems: 1 }),
    q(maxPlusOf, 5, 'Ateşte Dövülen', 'Bir eşyayı +5 bas', { gold: 2000, tal: 2, ores: 6 }),
    lv(50, 'Yarım Yüzyıl', { gold: 2100, tal: 1, gems: 1 }),
    q(uniqN, 1, 'Eşsiz Av', 'Bir Eşsiz boss kes (haritada ★ ile işaretlidir)', { gold: 2200, ores: 8 }),
    lv(55, 'Savaş Çağrısı', { gold: 2300 }),
    q(towerN, 5, 'Kule Yolcusu', 'Sonsuz Kule’de 5. kata çık', { gold: 2400, tal: 2 }),
    lv(60, 'Demir İrade', { gold: 2500, gems: 2 }),
    q(rareN, 15, 'Nadir Koleksiyoncusu', '15 nadir canavar kes', { gold: 2600, ores: 8 }),
    lv(65, 'Yürek Dolusu', { gold: 2700 }),
    q(g => gearCount(g, 3), 2, 'Efsane Zırhlı', '2 parça efsane eşya kuşan', { gold: 2800, tal: 2, ores: 8 }),
    lv(70, 'Han Kahramanı', { gold: 2900, tal: 2, gems: 2 }),
    q(maxPlusOf, 7, 'Usta Demirci', 'Bir eşyayı +7 bas', { gold: 3000, tal: 2, ores: 10 }),
    lv(75, 'Ateşte Yoğrulan', { gold: 3100 }),
    q(duelN, 5, 'Düello Ustası', '5 düello kazan', { gold: 3200, tal: 2 }),
    lv(80, 'Kadim Kılıç', { gold: 3300, key: 1, gems: 2 }),
    q(worldN, 1, 'Dev Avcısı', 'Bir dünya bossunu kes', { gold: 3500, tal: 2, ores: 10 }),
    lv(85, 'Zirveye Yakın', { gold: 3600 }),
    q(achN, 25, 'Şanlı Ad', '25 başarım kazan', { gold: 3700, ores: 12 }),
    lv(90, 'Savaş Diyarı’nın Eşiği', { gold: 3800, tal: 2, gems: 3 }),
    q(warN, 3, 'Diyarın Kasabı', 'Savaş Diyarı’nda 3 boss kes', { gold: 4000, ores: 12, key: 1 }),
    lv(95, 'Sonsuz Yol', { gold: 4100 }),
    q(uniqN, 5, 'Eşsiz Düşmanı', '5 Eşsiz boss kes', { gold: 4300, tal: 3, ores: 14 }),
    lv(100, 'Yüzüncü Adım', { gold: 4500, tal: 3, gems: 4 }),
    q(towerN, 15, 'Kule Muhafızı', 'Sonsuz Kule’de 15. kata çık', { gold: 4700, ores: 15, key: 1 }),
    q(st('wkBoss'), 1, 'Efendi Avcısı', 'Haftanın Efendisini yen', { gold: 4900, tal: 3 }),
    lv(105, 'Göğe Yaklaşan', { gold: 5100 }),
    q(maxPlusOf, 10, 'Efsanevi Dövme', 'Bir eşyayı +10 bas', { gold: 5400, tal: 3, ores: 18 }),
    lv(110, 'Zirve', { gold: 6000, tal: 3, key: 2, gems: 8 }),
    // Destan işleri: yalnız 110. seviyeden sonra anlam kazanır
    par(1, 'Destanın İlk Satırı', { gold: 3000, tal: 2, ores: 10 }),
    q(st('rift'), 5, 'Yarık Bozucu', 'Gök Yarığı bossunu 5 kez yen', { gold: 3500, ores: 12 }, true),
    par(3, 'Ün Yayılıyor', { gold: 3800, ores: 12 }),
    q(st('riftSet'), 3, 'Yarık Zırhlısı', '3 Yarık seti parçası kazan', { gold: 4000, tal: 2, key: 1 }, true),
    par(5, 'Destan Yolcusu', { gold: 4300, tal: 2, key: 1, gems: 3 }),
    q(dailyN, 10, 'Zindan Ustası', 'Günlük zindanı 10 kez tamamla', { gold: 4600, ores: 15 }, true),
    par(10, 'Destan Ustası', { gold: 5000, key: 2, gems: 5 }),
    q(towerN, 25, 'Kule Hâkimi', 'Sonsuz Kule’de 25. kata çık', { gold: 5400, tal: 3, ores: 18 }, true),
    par(15, 'Kalıcı İz', { gold: 5800, ores: 20 }),
    q(worldN, 10, 'Dev Kıran', 'Dünya bossunu 10 kez kes', { gold: 6200, tal: 4, key: 2 }, true),
    par(20, 'Hanın Efsanesi', { gold: 6600, gems: 6, ores: 20 }),
    q(maxPlusOf, 12, 'Kusursuz Dövme', 'Bir eşyayı +12 bas', { gold: 7000, tal: 4, ores: 22 }, true),
    par(25, 'Çeyrek Yol', { gold: 7400, tal: 4 }),
    q(st('rift'), 30, 'Yarığın Kâbusu', 'Gök Yarığı bossunu 30 kez yen', { gold: 7800, key: 3, ores: 25 }, true),
    par(30, 'Yıldız Yürüyen', { gold: 8200, tal: 5, gems: 8 }),
    q(st('hizBest'), 15, 'Hız Kâşifi', 'Hız Kulesi’nde 15. kata çık', { gold: 8600, ores: 28 }, true),
    par(40, 'Kırk Destan', { gold: 9500, tal: 5 }),
    q(uniqN, 20, 'Eşsizlerin Kâbusu', '20 Eşsiz boss kes', { gold: 10000, key: 3, ores: 30 }, true),
    par(50, 'Yarı Tanrı', { gold: 12000, key: 3, ores: 35, gems: 10 }),
    q(duelN, 25, 'Onur Kürsüsü', '25 düello kazan', { gold: 13000, tal: 5 }, true),
    par(60, 'Gök Çağrısı', { gold: 14000, tal: 6 }),
    q(st('wkBoss'), 10, 'Efendilerin Efendisi', 'Haftanın Efendisini 10 kez yen', { gold: 15000, key: 3, ores: 40 }, true),
    par(75, 'Efsane Üstü', { gold: 16000, ores: 40, key: 3 }),
    q(achN, 40, 'Destanın Tamamı', '40 başarım kazan', { gold: 18000, tal: 6 }, true),
    par(90, 'Ölümsüz Ün', { gold: 20000, tal: 8, gems: 12 }),
    par(100, 'Bozkırın Destanı', { gold: 30000, tal: 10, key: 5, ores: 60, gems: 20 })
  ];
})();
// Bir seferde üç iş açıktır; takılırsan sıradakine geçebilirsin
const hanOpen = g => { const out = []; for (let i = 0; i < HAN_QUESTS.length && out.length < 3; i++) if (!g.han.includes(i)) out.push(i); return out; };
const hanReady = g => hanOpen(g).some(i => HAN_QUESTS[i].val(g) >= HAN_QUESTS[i].need);
function claimHan(g, i) {
  const q = HAN_QUESTS[i];
  if (!q || !hanOpen(g).includes(i) || q.val(g) < q.need) return false;
  seasonGive(g, q.rew); g.han.push(i); g.han.sort((a, b) => a - b); seasonAdd(g, 3);
  g.fx.push({ type: 'banner', text: `Han işi tamamlandı: ${q.name}`, color: '#ffe9a8', size: 24, t: 3.5 });
  return true;
}
const RAID_PERIOD = 20 * 60 * 1000, RAID_LENGTH = 7 * 60 * 1000, RAID_OFFSET = 100000000;
const RAID_GOALS = [2400, 6200, 12000];
const RAID_NAMES = ['Öncü Sürü', 'Gece Sürüsü', 'Baskın Ulu Kurdu'];
const FLAG_PERIOD = 10 * 60 * 1000, FLAG_HOLD = 20;
const raidCycle = now => Math.floor(now / RAID_PERIOD) + RAID_OFFSET;
const raidWave = total => RAID_GOALS.findIndex(goal => total < goal);

function syncRaidMob(g, raid, remaining, active) {
  const close = dist(g.members[0], RAID_GATE) < RAID_GATE.r + 450 && !g.rift;
  const wave = raidWave(raid.total);
  let mobs = g.mobs.filter(m => m.raid);
  if (mobs.length && (!active || !close || mobs[0].raid !== raid.id || mobs[0].raidWave !== wave)) {
    g.mobs = g.mobs.filter(m => !m.raid);
    mobs = [];
  }
  if (!active || !close || wave < 0) return;
  if (!mobs.length) {
    const hp = RAID_GOALS[wave] - (RAID_GOALS[wave - 1] || 0);
    const offsets = wave === 0 ? [[-60, 0], [60, 0]] : wave === 1 ? [[-83, 0], [0, -42], [83, 0]] : [[0, 0]];
    for (const [dx, dy] of offsets) {
      const x = RAID_GATE.x + dx, y = RAID_GATE.y + dy;
      const common = { id: g.nextId++, raid: raid.id, raidWave: wave, x, y, homeX: x, homeY: y, hp: remaining,
        cd: 0.9, slam: 3, dead: 0, aggro: null };
      if (wave === 2) {
        const stats = { ...bossStats(1), name: RAID_NAMES[wave], hp, dmg: 26, reach: 185, skills: ['alan', 'ofke'], xp: 0 };
        mobs.push({ ...common, boss: 1, stats });
      } else mobs.push({ ...common, kind: 'kurt', lv: wave + 1,
        k: { ...KINDS.kurt, name: RAID_NAMES[wave], hp, dmg: 5 + wave * 3, xp: 0 } });
    }
    g.mobs.push(...mobs);
    g.fx.push({ type: 'banner', text: `Kurt Baskını · ${wave + 1}/3 · ${RAID_NAMES[wave]}`, color: '#f2b181', size: 21, t: 3.2 });
  }
  for (const mob of mobs) mob.hp = remaining;
}

function claimRaid(g, raid) {
  if (raid.total < RAID_GOALS[2] || raid.confirmed < 150 || (g.stat.raidClaim || 0) >= raid.id) return false;
  g.stat.raidClaim = raid.id;
  g.gold += 250;
  g.ores = Math.min(ORE_MAX, g.ores + 5);
  g.fx.push({ type: 'banner', text: 'Kurt Baskını püskürtüldü · Altın ve cevher kazandın', color: '#ffe08a', size: 21, t: 4 });
  return true;
}

function flagPressure(g, peers, now) {
  const h = g.members[0], eligible = g.party?.id && !h.down && pvpWar(h.x, h.y) && dist(h, WAR_BANNER) <= WAR_BANNER.r;
  if (!eligible) return 'away';
  const contested = peers.some(p => p.pid !== g.pid && !p.down && p.pt !== g.party.id && now - p.updatedAt < 24000 &&
    pvpWar(p.x, p.y) && dist(p, WAR_BANNER) <= WAR_BANNER.r);
  return contested ? 'contested' : 'holding';
}

function claimWarBanner(g, cycle) {
  if ((g.stat.flagClaim ?? -1) >= cycle) return false;
  g.stat.flagClaim = cycle;
  const honor = addDuelHonor(g, 8);
  g.fx.push({ type: 'banner', text: `Sancak tutuldu · +${honor} Onur`, color: '#ffd88d', size: 22, t: 3 });
  return true;
}

const DEN_PICK = -5, DEN_MASTER_PICK = -6, DEN_TIME = 420;
const DUNGEON_PICK = { forge: -7, frost: -8 };
const DUNGEONS = {
  forge: { name:'Kızıl Ocak', boss:'Kor Yüreği', level:35, accent:'#ff9a52' },
  frost: { name:'Ayaz Mabedi', boss:'Ayazın Kadim Muhafızı', level:55, accent:'#9be8ff' }
};
const DUNGEON_QUESTS = [
  { key:'forge1', name:'Korun Kalbini Söndür', info:'Kızıl Ocak’ı tamamla', need:1, val:g=>g.stat.forgeClears||0, reward:{gold:1800,ores:5} },
  { key:'forge5', name:'Köz Avcısı', info:'Kızıl Ocak’ı 5 kez tamamla', need:5, val:g=>g.stat.forgeClears||0, reward:{gems:3,ores:10} },
  { key:'frost1', name:'Ayaz Mührünü Kır', info:'Ayaz Mabedi’ni tamamla', need:1, val:g=>g.stat.frostClears||0, reward:{gold:3200,gems:2,ores:8} },
  { key:'both1', name:'İki Mabedin Sırrı', info:'Her iki zindanı da en az bir kez tamamla', need:1, val:g=>Math.min(g.stat.forgeClears||0,g.stat.frostClears||0), reward:{gems:6,ores:12} }
];
function dungeonQuestReady(g,i){const q=DUNGEON_QUESTS[i];return !!q&&(q.val(g)>=q.need)&&!g.dungeonQ[i];}
function claimDungeonQuest(g,i){const q=DUNGEON_QUESTS[i];if(!q||g.dungeonQ[i]||q.val(g)<q.need)return false;g.dungeonQ[i]=true;g.gold+=q.reward.gold||0;g.gems+=q.reward.gems||0;g.ores=Math.min(ORE_MAX,g.ores+(q.reward.ores||0));g.fx.push({type:'banner',text:`Zindan görevi ödülü: ${q.name} · ${rewardText(q.reward)}`,color:'#ffe08a',size:20,t:3});return true;}
function announceDungeonQuestProgress(g){DUNGEON_QUESTS.forEach((q,i)=>{if(!g.dungeonQ[i]&&q.val(g)===q.need)g.fx.push({type:'banner',text:`Zindan görevi hazır: ${q.name}`,color:'#a8e6a1',size:20,t:3});});}
function denBlock(g, master = false) {
  if (master && !g.stat.denClears) return 'Önce normal Kurt İni’ni bitir';
  if (!g.bossBook['Alfa Kurt'] && !g.alphaReward) return 'Önce Alfa Kurt’u yen';
  if (g.rift || g.members[0].down || inDuel(g)) return 'Şu an girilemez';
  return '';
}

function dungeonBlock(g, key) {
  const d = DUNGEONS[key];
  if (!d) return 'Zindan bulunamadı';
  if (g.level < d.level) return 'En az ' + d.level + '. seviye gerekli';
  if (g.rift || g.members[0].down || inDuel(g)) return 'Şu an girilemez';
  return '';
}
function spawnThemeEnemy(g, key, i) {
  const h = g.members[0], r = g.rift, isFrost = key === 'frost';
  const names = isFrost ? ['Mühür Nöbetçisi','Ayaz Sureti','Buzul Yargıcı'] : ['Köz Muhafızı','Kül Sureti','Magma Nöbetçisi'];
  const kinds = isFrost ? ['ayi','kristal','harpi'] : ['ifrit','hayalet','kristal'];
  const kind = kinds[(i + r.floor - 1) % kinds.length], base = scaledKind(kind, r.lv);
  const k = { ...base, name:names[(i + r.floor - 1) % names.length], hp:Math.round(base.hp * (1.55 + r.floor * .24)), dmg:Math.round(base.dmg * 1.1) };
  const a = [0, TAU/3, TAU*2/3][i % 3], radius = 112 + (i % 2) * 25;
  const x = h.x + Math.cos(a)*radius, y = h.y + Math.sin(a)*radius;
  g.mobs.push({ id:g.nextId++, kind, lv:r.lv, k, x,y,homeX:x,homeY:y,hp:k.hp,cd:.9,dead:0,aggro:h.id,rift:true,den:true,dungeon:key,dungeonMob:(i+r.floor)%3 });
}
function startThemeRoom(g, floor) {
  const h=g.members[0], r=g.rift;
  stopAttack(g);
  Object.assign(h,{x:RIFT_IN.x+(floor-1)*1300,y:RIFT_IN.y});
  g.members.slice(1).forEach((m,i)=>{Object.assign(m,formationSlot(h,i));m.holdX=m.x;m.holdY=m.y;});
  r.floor=floor;r.stage=floor<3?'pack':'boss';r.kills=0;
  if(floor<3) for(let i=0;i<3+floor;i++) spawnThemeEnemy(g,r.dungeon,i);
  else spawnThemeBoss(g);
}
function spawnThemeBoss(g) {
  const r=g.rift,h=g.members[0],d=DUNGEONS[r.dungeon],isFrost=r.dungeon==='frost';
  const base=bossStats(r.lv),stats={...base,name:d.boss,skills:['ofke'],hp:Math.round(base.hp*2.7),dmg:Math.round(base.dmg*1.35),reach:0};
  const x=h.x+182,y=h.y;
  g.mobs.push({id:g.nextId++,boss:r.lv,rift:true,den:true,dungeon:r.dungeon,dungeonBoss:true,stats,x,y,homeX:x,homeY:y,hp:stats.hp,cd:1,slam:1.4,dead:0,aggro:h.id});
}
function beginThemeDungeon(g,key) {
  const why=dungeonBlock(g,key); if(why){g.fx.push({type:'banner',text:why,color:'#ffb4a8',size:22,t:2.4});return;}
  g.rift={den:true,dungeon:key,master:false,tier:0,t:480,lv:g.level,floor:1,stage:'pack'};
  g.mobs=g.mobs.filter(m=>!m.rift);
  startThemeRoom(g,1);
  const d=DUNGEONS[key];g.fx.push({type:'banner',text:d.name+' · 1 / 3',color:d.accent,size:25,t:3});
}
function tickThemeDungeon(g) {
  const r=g.rift;
  if(!r || r.stage==='victory') return;
  const living=g.mobs.some(m=>m.dungeon===r.dungeon&&!m.dead);
  if(living) return;
  if(r.floor<2){startThemeRoom(g,2);g.fx.push({type:'banner',text:'2 / 3 · Muhafızları aş',color:DUNGEONS[r.dungeon].accent,size:22,t:2.4});}
  else if(r.floor<3){startThemeRoom(g,3);g.fx.push({type:'banner',text:'SON ODA · Boss ortaya çıktı',color:DUNGEONS[r.dungeon].accent,size:25,t:3});}
}
function spawnDenWolf(g, dx, dy, name = 'İn Kurdu', health = 1) {
  const h = g.members[0], lv = g.rift.lv, base = scaledKind('kurt', lv);
  const k = { ...base, name, hp: Math.round(base.hp * health * (g.rift.master ? 1.45 : 1)), dmg: Math.round(base.dmg * (g.rift.master ? 1.25 : 1)) };
  const x = h.x + dx, y = h.y + dy;
  const mob = { id: g.nextId++, kind: 'kurt', lv, k, x, y, homeX: x, homeY: y, hp: k.hp, cd: 0.9, dead: 0, aggro: h.id, rift: true, den: true };
  g.mobs.push(mob);
  return mob;
}

function denRoom(g, floor) {
  const h = g.members[0];
  stopAttack(g);
  Object.assign(h, { x: RIFT_IN.x + (floor - 1) * 1300, y: RIFT_IN.y });
  g.members.slice(1).forEach((m, i) => {
    Object.assign(m, formationSlot(h, i));
    m.holdX = m.x; m.holdY = m.y;
  });
  g.rift.floor = floor;
}

function beginDen(g, master = false) {
  g.rift = { den: true, master, tier: 0, t: DEN_TIME, lv: g.level, stage: 'pack', floor: 1 };
  g.mobs = g.mobs.filter(m => !m.rift);
  denRoom(g, 1);
  spawnDenWolf(g, 112, -35, 'İn Kurdu', 0.8);
  spawnDenWolf(g, 130, 33, 'İn Kurdu', 0.8);
}

function startDenBoss(g) {
  denRoom(g, 3);
  const h = g.members[0], r = g.rift, base = bossStats(r.lv);
  const stats = { ...base, name: r.master ? 'Kurt Muhafızı' : 'İnin Bekçisi', skills: ['ofke'], hp: Math.round(base.hp * (r.master ? 1.55 : 0.9)), dmg: Math.round(base.dmg * (r.master ? 1.05 : 0.75)), reach: 0 };
  const x = h.x + 145, y = h.y;
  g.mobs.push({ id: g.nextId++, boss: r.lv, rift: true, den: true, masterDen: r.master, stats, x, y, homeX: x, homeY: y, hp: stats.hp, cd: 1, slam: 1.8, dead: 0, aggro: h.id });
  r.stage = 'boss';
}

function chooseDenPath(g, path) {
  const r = g.rift;
  if (!r?.den || r.stage !== 'choice' || g.members[0].down || !['safe', 'dark'].includes(path)) return false;
  if (path === 'safe') {
    for (const m of g.members) {
      if (m.down) revive(g, m, 0.5);
      else healMember(g, m, maxHp(g, m) * 0.35);
    }
    startDenBoss(g);
  } else {
    const h = g.members[0];
    r.stage = 'trap';
    r.trap = { x: h.x, y: h.y - 10, r: ALPHA_RADIUS, left: ALPHA_WIND };
    g.fx.push({ type: 'warn', ...r.trap, t: ALPHA_WIND });
  }
  return true;
}

function finishDen(g) {
  const r = g.rift;
  if (r?.dungeon) {
    const d=DUNGEONS[r.dungeon], rewardGold=320+g.level*8, rewardOre=5;
    const statKey=r.dungeon==='forge'?'forgeClears':'frostClears';
    g.stat[statKey]=Math.min(1e6,(g.stat[statKey]||0)+1);
    announceDungeonQuestProgress(g);
    g.gold+=rewardGold;g.ores=Math.min(ORE_MAX,g.ores+rewardOre);
    endRift(g);
    g.fx.push({type:'banner',text:d.name+' tamamlandı · '+d.boss+' yenildi · +'+rewardGold+' altın · +'+rewardOre+' cevher',color:d.accent,size:21,t:5});
    return;
  }
  const elapsed = Math.max(1, Math.ceil(DEN_TIME - r.t));
  const first = r.master ? !g.stat.denMaster : !g.stat.denClears;
  if (r.master) {
    g.stat.denMaster = Math.min(1e6, (g.stat.denMaster || 0) + 1);
    g.stat.denMasterBest = Math.min(g.stat.denMasterBest || elapsed, elapsed);
    if (first) g.stat.denHelmLevel = r.lv;
  } else {
    g.stat.denClears = Math.min(1e6, (g.stat.denClears || 0) + 1);
    g.stat.denBest = Math.min(g.stat.denBest || elapsed, elapsed);
  }
  const gold = (r.master ? (r.bonus ? 420 : 280) : (r.bonus ? 210 : 150)) + 5 * r.lv;
  const ores = r.master ? (r.bonus ? 9 : 6) : (r.bonus ? 5 : 3);
  g.gold += gold;
  const addedOres = Math.min(ores, ORE_MAX - g.ores);
  g.ores += addedOres;
  endRift(g);
  g.fx.push({ type: 'banner', text: `${r.master ? 'Usta Kurt İni' : 'Kurt İni'} tamamlandı · +${gold} altın · +${addedOres} cevher${first ? (r.master ? ' · Miğfer Macera’da' : ' · Kurt İni Arması') : ''}`, color: '#ffd873', size: 20, t: 5 });
}

function claimDenHelm(g) {
  if (!g.stat.denMaster || g.stat.denHelmClaimed || !g.members.some(m => m.bag.length < BAG_SIZE)) return false;
  const item = makeItem(g, 'kurtbaslik', 3, g.stat.denHelmLevel || g.level);
  if (!giveLoot(g, item)) return false;
  g.stat.denHelmClaimed = true;
  g.fx.push({ type: 'banner', text: 'Kurt Muhafızı Miğferi çantaya eklendi', color: '#ffd873', size: 21, t: 3 });
  return true;
}

function tickDen(g, dt) {
  const r = g.rift, h = g.members[0];
  const enemies = g.mobs.filter(m => m.den && !m.dead);
  for (const mob of enemies) if (!mob.aggro) mob.aggro = h.id;
  if (r.stage === 'pack' && !enemies.length) {
    const wolf = spawnDenWolf(g, 130, 0, 'Uluyan Kurt', 1.25);
    r.stage = 'howl'; r.howler = wolf.id; r.howl = 5;
  } else if (r.stage === 'howl') {
    if (!enemies.some(m => m.id === r.howler)) {
      spawnDenWolf(g, 110, -30, 'İn Kurdu', 0.85);
      r.stage = 'second';
    } else if ((r.howl -= dt) <= 0) {
      spawnDenWolf(g, 110, -45);
      spawnDenWolf(g, 135, 44);
      r.stage = 'second';
    }
  } else if (r.stage === 'second' && !enemies.length) {
    denRoom(g, 2); r.stage = 'choice';
  } else if (r.stage === 'trap' && (r.trap.left -= dt) <= 0) {
    const trap = r.trap;
    for (const m of g.members) {
      if (!m.down && insideWarnedArea(m, trap)) hurtMember(g, m, Math.round(maxHp(g, m) * (r.master ? 0.36 : 0.28)));
    }
    g.fx.push({ type: 'ring', x: trap.x, y: trap.y, r: trap.r, color: '#ff8a5c', t: 0.5 });
    spawnDenWolf(g, 130, 0, 'Geçit Muhafızı', 2.2);
    r.stage = 'guard';
  } else if (r.stage === 'guard' && !enemies.length) {
    r.bonus = true;
    startDenBoss(g);
  } else if (r.stage === 'boss' && !r.summoned && enemies.some(m => m.boss && m.hp <= m.stats.hp / 2)) {
    r.summoned = true;
    spawnDenWolf(g, 100, -40, 'Yavru Kurt', 0.55);
    spawnDenWolf(g, 120, 40, 'Yavru Kurt', 0.55);
    g.fx.push({ type: 'banner', text: 'İnin Bekçisi yavru kurtları çağırdı', color: '#ffc1aa', size: 19, t: 2 });
  }
}

function endRift(g, text = '', teleport = true) {
  if (g.rift?.weekly && !g.wkb.done) { const b = g.mobs.find(m => m.rift && m.boss); if (b && b.hp > 0) g.wkb.hp = Math.max(0.001, Math.min(1, b.hp / b.stats.hp)); }
  g.mobs = g.mobs.filter(m => !m.rift);
  g.rift = null;
  const h = g.members[0];
  if (teleport || inRift(h.x, h.y)) {
    g.recall = 0; g.recallTo = null; stopAttack(g);
    Object.assign(h, { x: SPAWN.x, y: SPAWN.y, heading: -Math.PI / 2 });
    g.members.slice(1).forEach((m, i) => { Object.assign(m, formationSlot(h, i)); m.holdX = m.x; m.holdY = m.y; });
    for (const m of g.members) if (m.down) revive(g, m, 0.5);
    g.fx.push({ type: 'revive', x: h.x, y: h.y, t: 0.9 });
  }
  if (text) g.fx.push({ type: 'banner', text, color: '#ffb4a8', size: 24, t: 3 });
}
function tickRiftArena(g, dt) {
  const r = g.rift, style = riftStyle(r), h = g.members[0];
  if (r.done || (!r.boss && style !== 'hiz')) return;
  const boss = r.boss ? g.mobs.find(m => m.rift && m.boss && !m.dead) : null;
  if (r.boss && !boss) return;
  if (style === 'final') {
    const ratio = boss.hp / boss.stats.hp, phase = ratio <= 0.33 ? 3 : ratio <= 0.66 ? 2 : 1;
    if (phase !== r.phase) {
      r.phase = phase; r.hazardIn = 0.7; r.mark = null;
      g.fx.push({ type: 'banner', text: phase === 3 ? 'III · Son Tutulma' : 'II · Yıldız Yağmuru', color: '#f6d69b', size: 25, t: 3 });
    }
  }
  if (r.mark) {
    r.mark.t -= dt;
    if (r.mark.t > 0) return;
    const { x, y, rad, line } = r.mark;
    for (const m of g.members) {
      if (m.down || (line ? Math.abs(m.y - y) > rad : Math.hypot(m.x - x, m.y - y) > rad)) continue;
      hurtMember(g, m, Math.max(1, Math.round((boss?.stats.dmg || 50) * 0.65)));
    }
    r.mark = null;
    return;
  }
  r.hazardIn -= dt;
  if (r.hazardIn > 0) return;
  const line = style === 'hiz' || (style === 'final' && r.phase === 3) || (style === 'rush' && r.floor % 2 === 0);
  const rad = line ? 58 : style === 'final' && r.phase === 2 ? 145 : 112;
  r.mark = { x: h.x, y: h.y, rad, line, t: line ? 1.35 : 1.6 };
  r.hazardIn = style === 'final' && r.phase >= 2 ? 3.1 : style === 'weekly' ? 4.2 : 5.5;
}
function riftTick(g, dt) {
  const h = g.members[0], r = g.rift;
  if (!r) { if (inRift(h.x, h.y)) endRift(g, '', true); return; }   // anahtarsız ya da bozuk kayıtla içeride kalanlar şehre döner
  if (r.den && r.stage === 'victory') { finishDen(g); return; }
  if (h.down) { endRift(g, r.den ? 'Kurt İni’nde düştün. Tekrar girebilirsin.' : 'Yarık’ta düştün, şehre döndün'); return; }
  r.t -= dt;
  if (r.t <= 0) { if (r.den) endRift(g, 'Kurt İni’nin süresi doldu'); else if (r.mode === 'hiz') hizFinish(g); else endRift(g, 'Yarık’ın süresi doldu'); return; }
  if (r.den) { if(r.dungeon) tickThemeDungeon(g); else tickDen(g, dt); }
  else if (r.tower) { if (!r.boss && r.kills >= r.need) towerClear(g); }
  else if (!r.boss && r.kills >= r.need) {
    if (r.wave + 1 < RIFT_WAVES.length) spawnRiftWave(g, r.wave + 1);
    else spawnRiftBoss(g);
  }
  if (g.rift !== r) return;
  if (!r.den) {
    tickRiftArena(g, dt);
    const { x, y, left, right, top, bottom } = RIFT_STAGE;
    const dx = Math.min(x + right, Math.max(x + left, h.x)) - h.x;
    const dy = Math.min(y + bottom, Math.max(y + top, h.y)) - h.y;
    if (dx || dy) {
      g.members.forEach(m => { m.x += dx; m.y += dy; m.holdX = m.x; m.holdY = m.y; });
      h.dest = null;
    }
  }
  if (!inRift(h.x, h.y, -40)) {   // Yarık'tan çıkılamaz
    const x = Math.max(RIFT.x0 + 60, Math.min(RIFT.x1 - 60, h.x)), y = Math.max(RIFT.y0 + 60, Math.min(RIFT.y1 - 60, h.y)), dx = x - h.x, dy = y - h.y;
    g.members.forEach(m => { m.x += dx; m.y += dy; m.holdX = m.x; m.holdY = m.y; });
    h.dest = null;
  }
}

// ---- Oyuncuyu geri çağıranlar: giriş serisi, çevrimdışı ilerleme, koleksiyon defteri, unvanlar, Yarık ligi ----
const dayBefore = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
// Seri: her gün ilk girişte otomatik ödül; 1-2 gün kaçırırsan seri yarıya iner, daha fazlasında 1'e döner; 7. gün büyük ödül
const STREAK_REWARD = n => n % 30 === 0 ? { gold: 3000, gems: 15, talismans: 3, keys: 2 } : n % 14 === 0 ? { gold: 1500, gems: 6, talismans: 2, keys: 1 } : (() => { const day = ((n - 1) % 7) + 1; return day === 7 ? { gems: 3, talismans: 1, keys: 1 } : { gold: 150 * day, gems: day >= 4 ? 1 : 0 }; })();
function claimStreak(g, today = dayKey()) {
  const s = g.streak;
  if (s.day === today) return null;
  const gap = s.day ? daysBetween(s.day, today) : 99;
  s.n = gap === 1 ? Math.min(999, s.n + 1) : gap <= 3 && gap > 0 ? Math.max(1, Math.floor(s.n / 2)) : 1;
  s.day = today;
  const r = STREAK_REWARD(s.n);
  g.gold += (r.gold || 0) * Math.max(1, g.level / 10 | 0); g.gems += r.gems || 0;
  if (r.talismans) g.talismans = Math.min(TALISMAN_MAX, g.talismans + r.talismans);
  if (r.keys) addRiftKey(g, r.keys);
  g.fx.push({ type: 'banner', text: `${s.n}. gün girişi: ${rewardText({ ...r, gold: (r.gold || 0) * Math.max(1, g.level / 10 | 0) })}${r.keys ? `, +${r.keys} Yarık Anahtarı` : ''}`, color: '#ffe08a', size: 22, t: 3.6 });
  return { n: s.n, ...r };
}
// Çevrimdışı ilerleme: en çok 8 saat, dakika başına altın ve deneyim (oyuncu gelince bir kez verilir)
const AWAY_MAX = 480, AWAY_MIN = 5;
function offlineReward(g, nowMs = Date.now()) {
  const seen = g.seenAt;
  g.seenAt = nowMs;
  if (!(seen > 0) || seen > nowMs) return null;
  const min = Math.min(AWAY_MAX, (nowMs - seen) / 60000);
  if (min < AWAY_MIN) return null;
  const gold = Math.round(min * 3 * (g.level + 10));
  g.gold += gold;
  let xp = 0;
  if (g.level < LEVEL_CAP) { xp = Math.round(xpNeed(g) * Math.min(0.3, min * 0.0006)); g.xp += xp; while (g.xp >= xpNeed(g)) { g.xp -= xpNeed(g); levelUp(g); } capXp(g); }
  else { xp = Math.round(parNeed(g.par) * Math.min(0.08, min * 0.00016)); g.xp += xp; capXp(g); }
  g.away = { min: Math.round(min), gold, xp };
  g.fx.push({ type: 'banner', text: `Sen yokken (${Math.round(min)} dk): +${gold} altın, +${xp} deneyim`, color: '#a8e6ff', size: 22, t: 4 });
  return g.away;
}
// Koleksiyon defteri: her canavar türünden 200 kesim tamamlanır; her tamamlanan tür ve her yenilen farklı boss kalıcı bonus verir
const BOOK_NEED = 200;
const bookDone = g => Object.keys(KINDS).filter(k => (g.book[k] || 0) >= BOOK_NEED).length;
const bookPerk = (g, key) => { const k = bookDone(g), b = Object.keys(g.bossBook).length; return key === 'atkp' || key === 'magp' ? k * 0.25 + b * 0.1 : key === 'def' ? k * 0.2 : key === 'hp' ? k * 0.3 : 0; };
// Unvanlar: bir başarıma bağlı; seçilen unvan adının üstünde görünür
const TITLES = [
  { key: 'k100', name: 'Avcı', ach: 'k100' }, { key: 'k10000', name: 'Bozkırın Kâbusu', ach: 'k10000' }, { key: 'b25', name: 'Kurt Dostu', ach: 'b25' },
  { key: 'l90', name: 'Savaş Yolcusu', ach: 'l90' }, { key: 'l110', name: 'Zirvenin Sahibi', ach: 'l110' }, { key: 'p10', name: 'Destan Yolcusu', ach: 'p10' },
  { key: 'r1', name: 'Yarık Gezgini', ach: 'r1' }, { key: 'r10', name: 'Yarık Efendisi', ach: 'r10' },
  { key: 'rs10', name: 'Yarık Kuşatıcı', ach: 'rs10' }, { key: 'tw10', name: 'Kule Tırmanıcı', ach: 'tw10' }, { key: 'tw30', name: 'Kule Hâkimi', ach: 'tw30' },
  { key: 'wkb1', name: 'Efendi Avcısı', ach: 'wkb1' }, { key: 'rush10', name: 'Yıkılmaz', ach: 'rush10' }, { key: 'hiz10', name: 'Rüzgâr Adımı', ach: 'hiz10' },
  { key: 'col_outfit', name: 'Kıyafet Ustası', ach: 'col_outfit' }, { key: 'col_wings', name: 'Kanat Ustası', ach: 'col_wings' }, { key: 'col_pet', name: 'Yoldaş Ustası', ach: 'col_pet' }, { key: 'col_aura', name: 'Hale Ustası', ach: 'col_aura' }];
// Mağaza unvanları: elmasla alınır, giyilince kalıcı özellik verir (aynı anda yalnız biri giyilir) ve adın üstünde görünür
const STORE_TITLES = {
  bey:    { name: 'Bozkır Beyi',      gems: 600,  perks: { atkp: 3, magp: 3 }, info: 'Saldırı ve büyü gücü +%3' },
  yurek:  { name: 'Demir Yürek',      gems: 600,  perks: { def: 4 }, info: 'Savunma +%4' },
  bakis:  { name: 'Keskin Bakış',     gems: 900,  perks: { crit: 3, cdmg: 10 }, info: 'Kritik şansı +%3, kritik hasarı +%10' },
  ruh:    { name: 'Fırtına Ruhu',     gems: 900,  perks: { haste: 4, atkp: 1.5 }, info: 'Saldırı hızı +%4, saldırı gücü +%1,5' },
  aga:    { name: 'Savaş Ağası',      gems: 1500, perks: { atkp: 5, magp: 5, def: 2 }, info: 'Saldırı ve büyü +%5, savunma +%2' },
  sampiyon: { name: 'Sezon Şampiyonu', gems: 0, special: true, perks: { atkp: 3, magp: 3, def: 2, crit: 1 }, info: 'Sezonun bütün ödüllerini alanlara verilir; saldırı ve büyü +%3, savunma +%2, kritik +%1' },
  kral:   { name: 'Bozkırın Kralı',   gems: 2500, perks: { atkp: 7, magp: 7, def: 4, crit: 3 }, info: 'Saldırı ve büyü +%7, savunma +%4, kritik şansı +%3' },
  ufuk: { name:'Ufuk Nöbetçisi', gems:850, perks:{hp:3,magp:2}, info:'Can +%3, büyü gücü +%2' }
};
const STORE_TITLE_ORDER = Object.keys(STORE_TITLES);
// Aylık Onur Lideri ödülleri: etiketi ve pelerini taşıdığı ay boyunca kalıcı bonuslar
const LEADER_PERKS = { atkp: 8, magp: 8, def: 6, crit: 4, cdmg: 15, haste: 5, hp: 8 }, LEADER_XP = 1.15;
const RENAME_GEMS = 50;
// Mağaza pelerinleri: bir kere alınır, süresiz; aynı anda biri giyilir. Hepsi Onur Lideri pelerininden çok daha zayıftır (o: saldırı/büyü +%8, savunma +%6, can +%8 ...)
const CAPES = {
  altin: { name: 'Altın Pelerin',          color: '#f2b51c', trim: '#fff1a0', emblem: 'crown', gems: 500, perks: { atkp: 3, magp: 3, def: 2, hp: 3 } },
  kizil: { name: 'Kızıl Pelerin',          color: '#e5282a', trim: '#ffb347', emblem: 'flame', gems: 350, perks: { atkp: 3, crit: 1 } },
  gok:   { name: 'Gökyüzü Pelerini',       color: '#2f8cff', trim: '#d6ecff', emblem: 'cloud', gems: 350, perks: { magp: 3, haste: 1 } },
  orman: { name: 'Orman Pelerini',         color: '#2fae4a', trim: '#d8ffb0', emblem: 'leaf',  gems: 350, perks: { def: 2, hp: 3 } },
  mor:   { name: 'Alacakaranlık Pelerini', color: '#9a4cff', trim: '#f1d8ff', emblem: 'moon',  gems: 450, perks: { atkp: 2, magp: 2, crit: 1 } },
  gece:  { name: 'Gece Pelerini',          color: '#232a5c', trim: '#8fa4ff', emblem: 'star',  gems: 450, perks: { def: 3, hp: 2 } },
  sampiyon: { name: 'Şampiyon Pelerini',   color: '#5fe3ff', trim: '#ffffff', emblem: 'star', gems: 0, special: true, perks: { atkp: 3, magp: 3, def: 2, hp: 3 } },
  kar:   { name: 'Kar Pelerini',           color: '#f4f8ff', trim: '#6cc4ff', emblem: 'snow',  gems: 450, perks: { haste: 2, hp: 2 } },
  kehribar: { name:'Kehribar Pelerin', color:'#b86a38', trim:'#ffe0a8', emblem:'star', gems:420, perks:{def:2,magp:2} }
};
// Pelerin amblemi: her pelerini simgede ve sırtta ayrı gösterir
function capeEmblem(c, kind, x, y, r, col) {
  if (kind === 'crown') shape(c, [[x - r, y + r * 0.6], [x - r, y - r * 0.4], [x - r * 0.5, y + r * 0.05], [x, y - r * 0.85], [x + r * 0.5, y + r * 0.05], [x + r, y - r * 0.4], [x + r, y + r * 0.6]], '#fff6c0', '#7a4f08', 1);
  else if (kind === 'flame') { shape(c, [[x, y - r], [x + r * 0.75, y + r * 0.05], [x + r * 0.45, y + r * 0.85], [x - r * 0.45, y + r * 0.85], [x - r * 0.75, y + r * 0.05]], '#ffd24a', '#7a1a08', 1); shape(c, [[x, y - r * 0.3], [x + r * 0.35, y + r * 0.2], [x + r * 0.2, y + r * 0.7], [x - r * 0.2, y + r * 0.7], [x - r * 0.35, y + r * 0.2]], '#ff6a1f', null); }
  else if (kind === 'cloud') { for (const [dx, dy, rr] of [[-0.55, 0.2, 0.55], [0.1, -0.2, 0.7], [0.65, 0.25, 0.5]]) oval(c, x + dx * r, y + dy * r, rr * r, rr * r, '#ffffff'); }
  else if (kind === 'leaf') { shape(c, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]], '#e4ffc2', '#1f5f2a', 1); stroke(c, [[x, y - r * 0.8], [x, y + r * 0.9]], '#2f8a3c', 1); }
  else if (kind === 'moon') { oval(c, x, y, r, r, '#fbf0ff'); oval(c, x + r * 0.5, y - r * 0.15, r * 0.85, r * 0.85, col); }
  else if (kind === 'star') star(c, x, y, 5, r * 0.45, r, '#e6ecff', '#0d1230');
  else if (kind === 'snow') { for (const a of [0, Math.PI / 3, 2 * Math.PI / 3]) stroke(c, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x - Math.cos(a) * r, y - Math.sin(a) * r]], '#3aa6ff', 1.6); oval(c, x, y, r * 0.3, r * 0.3, '#ffffff'); }
}
const CAPE_ORDER = Object.keys(CAPES), isCape = k => typeof k === 'string' && Object.hasOwn(CAPES, k);
const capeWorn = g => isCape(g.capeKey) && g.capes.includes(g.capeKey) ? g.capeKey : null;
const leaderPerk = (g, key) => g.honorLead ? LEADER_PERKS[key] || 0 : (CAPES[capeWorn(g)]?.special ? CAPES[capeWorn(g)].perks[key] || 0 : 0);
// Pelerinler süreli satılır (7, 15 ya da 30 gün); eski kayıttaki pelerinler süresiz kalır
const CAPE_RENT = 0.25;   // 30 günlük fiyat = süresiz fiyatın dörtte biri
const capeCost = (key, days) => Math.max(1, Math.round(CAPES[key].gems * CAPE_RENT * RENT_SHARE[days]));
function buyCape(g, key, days = 30) {
  if (!isCape(key) || CAPES[key].special || !RENT_DAYS.includes(days) || g.capes.includes(key) || g.gems < capeCost(key, days)) return false;
  g.gems -= capeCost(key, days); g.capes.push(key); g.capeExp[key] = Date.now() + days * 864e5; g.capeKey = key; return true;
}
function expireCapes(g, now = Date.now()) {
  const gone = g.capes.filter(k => g.capeExp[k] && g.capeExp[k] <= now);
  if (!gone.length) return gone;
  g.capes = g.capes.filter(k => !gone.includes(k)); gone.forEach(k => delete g.capeExp[k]);
  if (gone.includes(g.capeKey)) g.capeKey = null;
  return gone;
}
const capeLeft = (g, k) => g.capeExp[k] ? g.capeExp[k] - Date.now() : Infinity;
function wearCape(g, key) { if (key && !g.capes.includes(key)) return false; g.capeKey = key || null; return true; }
function renameHero(g, name) {
  const clean = cleanName(name);
  if ([...clean].length < NAME_MIN) return 'short';
  if (badName(clean)) return 'bad';
  if (clean === g.heroName) return 'same';
  if (g.gems < RENAME_GEMS) return 'gems';
  g.gems -= RENAME_GEMS; g.heroName = clean; return 'ok';
}
const storeTitlePerk = (g, key) => g.sTitle && g.sTitles.includes(g.sTitle) ? (STORE_TITLES[g.sTitle]?.special ? STORE_TITLES[g.sTitle].perks[key] || 0 : 0) : 0;
function buyStoreTitle(g, key, days = 30) {
  const t = STORE_TITLES[key];
  if (!t || t.special || !RENT_DAYS.includes(days) || g.sTitles.includes(key) || g.gems < titleCost(t, days)) return false;
  g.gems -= titleCost(t, days); g.sTitles.push(key); g.sTitle = key; g.itemExp['title:' + key] = Date.now() + days * 864e5;   // alınca giyilir
  return true;
}
// Süresi dolan boya, sancak ve unvan silinir; takılıysa çıkarılır. Süresi dolan savaş peti silinmez, yenilenene kadar uyur
function expireItems(g, now = Date.now()) {
  const gone = [];
  for (const id of Object.keys(g.itemExp)) {
    if (g.itemExp[id] > now) continue;
    const [t, k] = id.split(':'); delete g.itemExp[id];
    if (t === 'dye') { g.dyes = g.dyes.filter(x => x !== k); g.members.forEach(m => { if (m.look.dye === k) m.look.dye = null; }); gone.push(DYES[k]?.name + ' boya'); }
    else if (t === 'banner') { g.banners = g.banners.filter(x => x !== k); if (g.banner === k) g.banner = null; gone.push(BANNERS[k]?.name); }
    else if (t === 'title') { g.sTitles = g.sTitles.filter(x => x !== k); if (g.sTitle === k) g.sTitle = ''; gone.push(STORE_TITLES[k]?.name); }
  }
  return gone.filter(Boolean);
}
function wearStoreTitle(g, key) {
  if (key && !g.sTitles.includes(key)) return false;
  g.sTitle = key || ''; return true;
}
const titleHow = t => { const a = ACH.find(x => x.key === t.ach); return a ? `${t.name}: ${a.info}` : t.name; };
const titleOf = g => (g.sTitle && g.sTitles.includes(g.sTitle) && STORE_TITLES[g.sTitle]?.name) || TITLES.find(t => t.key === g.title && g.ach[t.ach])?.name || '';
// Yarık ligi: her pazartesi sıfırlanan haftalık Yarık puanı; geçen haftanın ilk 3'ü ödül alır
const LG_REWARDS = [{ gems: 10, keys: 2 }, { gems: 5, keys: 1 }, { gems: 2, keys: 1 }], LG_MIN = 30;
function rollLeague(g, now = new Date()) {
  const w = g.lg, cur = weekKey(now);
  if (w.key === cur) return;
  if (w.key === prevWeekKey(now)) { w.pk = w.key; w.pn = w.n; } else { w.pk = ''; w.pn = 0; }
  w.key = cur; w.n = 0;
}
const leagueScore = (g, pts) => { rollLeague(g); g.lg.n = Math.min(1e6, g.lg.n + pts); };
function leagueRank(docs, key) {
  return docs.map(d => ({ pid: d.pid, name: d.name, n: d.lk === key ? d.ln : d.lpk === key ? d.lpn : 0 })).filter(r => r.n > 0).sort((a, b) => b.n - a.n || (a.pid < b.pid ? -1 : 1));
}
function claimLeague(g, docs, now = new Date()) {
  rollLeague(g, now);
  const prev = prevWeekKey(now);
  if (g.lgClaim === prev) return null;
  g.lgClaim = prev;
  const rank = leagueRank(docs, prev), at = rank.findIndex(r => r.pid === g.pid);
  if (at < 0 || at > 2 || rank[at].n < LG_MIN) return null;
  const r = LG_REWARDS[at];
  g.gems = Math.min(1e9, g.gems + r.gems); addRiftKey(g, r.keys);
  return { place: at + 1, n: rank[at].n, ...r };
}

function setWaiting(g, on) {
  g.waiting = on;
  g.members.slice(1).forEach(m => { m.holdX = m.x; m.holdY = m.y; });
}

// Takipçinin ana karakterin arkasında duracağı yer (3'lü sıralar)
function formationSlot(hero, i) {
  const back = 58 + Math.floor(i / 3) * 52;
  const side = [0, -60, 60][i % 3];
  const c = Math.cos(hero.heading), s = Math.sin(hero.heading);
  return { x: hero.x - c * back - s * side, y: hero.y - s * back + c * side };
}

// ---- Sınıf skilleri ----
// 7, 10, 15, 20 ve 30. seviyede açılır. Açılınca 1. derecededir, sonrası skill puanıyla yükselir.
const SKILL_UNLOCKS = [7, 10, 15, 20, 30];
const SKILL_MAX_RANK = 10;
const CAST_GAP = 1.2; // aynı karakterin iki skilli arasındaki en kısa süre
const grow = rank => 1 + 0.12 * (rank - 1); // hasar ve iyileştirme her derecede %12 artar
const pct = v => '%' + Math.round(v * 100);
const secs = v => String(Math.round(v * 100) / 100).replace('.', ',') + ' sn';

const skillRank = (g, m, i) => g.level >= SKILL_UNLOCKS[i] ? 1 + m.skillUps[i] : 0;
// 7. seviyeden itibaren her seviyede karakter başına 1 skill puanı
const skillPointsLeft = (g, m) => Math.max(0, g.level - SKILL_UNLOCKS[0] + 1) - m.skillUps.reduce((a, b) => a + b, 0);

function upgradeSkill(g, m, i) {
  const rank = skillRank(g, m, i);
  if (!rank || rank >= SKILL_MAX_RANK || skillPointsLeft(g, m) <= 0) return false;
  m.skillUps[i]++;
  return true;
}

// Önerilen: açık skiller arasında derecesi en düşük olan önce yükselir
function spendSkillsRecommended(g, m) {
  while (skillPointsLeft(g, m) > 0) {
    let pick = -1;
    for (let i = 0; i < SKILL_UNLOCKS.length; i++) {
      const rank = skillRank(g, m, i);
      if (rank && rank < SKILL_MAX_RANK && (pick < 0 || rank < skillRank(g, m, pick))) pick = i;
    }
    if (pick < 0) return;
    upgradeSkill(g, m, pick);
  }
}

const noSkills = () => SKILL_UNLOCKS.map(() => 0);
const refundSkills = m => { m.skillUps = noSkills(); };

const living = g => g.members.filter(m => !m.down);
const mobsNear = (g, at, radius) => g.mobs.filter(x => !x.dead && dist(at, x) <= radius);
const skillTargetAllowed = (g, mob) => !mob.dead && (!g.rift || (g.rift.den ? mob.den : mob.rift));
function skillTargets(g) {
  const foe = liveMob(g, DUEL_FOE);
  return foe ? (foe.dead ? [] : [foe]) : g.mobs.filter(mob => skillTargetAllowed(g, mob));
}
const skillTargetsNear = (g, at, radius) => skillTargets(g).filter(mob => dist(at, mob) <= radius);
// Elle kullanım gerekirse menzildeki en yakın hedefi seçer. Oto kullanım mevcut hedefi izler.
function focus(g, m, reach) {
  if (inTown(m)) return null;
  const h = g.members[0], foe = liveMob(g, DUEL_FOE);
  if (foe) return !foe.dead && dist(m, foe) <= reach ? foe : null;
  const target = [h.engagedId, h.targetId].map(id => liveMob(g, id)).find(mob =>
    mob && skillTargetAllowed(g, mob) && dist(m, mob) <= reach);
  if (target) return target;
  if (!g.castManual || g.mounted) return null;
  let best = null, limit = reach;
  for (const mob of skillTargets(g)) {
    const distance = dist(m, mob);
    if (distance <= limit && (!best || distance < limit)) {
      best = mob;
      limit = distance;
    }
  }
  return best;
}
// Atılış türü skiller hedefsiz de basılır: elle basınca bakılan yöne atılır (oto modda hedef şart)
function dashFree(g, m, len, color) {
  const a = Number.isFinite(m.heading) ? m.heading : 0, from = { x: m.x, y: m.y };
  m.x = Math.max(20, Math.min(WORLD.w - 20, m.x + Math.cos(a) * len)); m.y = Math.max(20, Math.min(WORLD.h - 20, m.y + Math.sin(a) * len));
  g.fx.push({ type: 'dash', x: from.x, y: from.y, x2: m.x, y2: m.y, color, t: 0.45 });
  m.holdX = m.x; m.holdY = m.y;
}
const abilityDamage = (g, m, ratio, rank) => attackPower(g, m) * ratio * grow(rank) * (1 + 0.05 * total(m, 'mag') + 0.03 * total(m, 'int')) * (1 + perk(g, m, 'magp'));
const addBuff = (m, key, t, v, extra) => { m.buffs[key] = { t, max: t, v, ...extra }; };
const damageBoost = m => (1 + (m.buffs.rally?.v || 0)) * (1 + (m.buffs.eagle?.v || 0));
// Savunma güçlendirmeleri çarpılarak birleşir, hasar en fazla %80 azalır
const damageTaken = m => Math.max(0.2, ['stance', 'wall', 'taunt'].reduce((k, key) => k * (1 - (m.buffs[key]?.v || 0)), 1));

const HIT_FLASH = 0.18, HURT_FLASH = 0.22; // vurulanın parladığı süre
// Yakın dövüşte bırakılan ek aralık; boss büyük çizildiği için daha uzakta durulur
const standOff = mob => mob.boss ? 24 : 10;
// Çizimde canavarın türü ve parçalarının rengi
const lookOf = mob => mob.boss ? { look: 'boss', tint: mob.stats.color } : { look: mob.kind, tint: KINDS[mob.kind].color };
// Parçacıkların dağılımı sıra numarasından gelir; oyunun zar sırasını değiştirmez
const nextSeed = g => (g.fxSeq = (g.fxSeq || 0) + 1);

// Tüm hasar buradan geçer: güçlendirme, zırh, can çalma ve ölüm
function damageMob(g, member, mob, raw, color = '#fff', size = 14) {
  if (member && isBroken(member.gear?.weapon)) return; // kırık silahla hiç hasar verilmez
  if (mob.pvp) return pvpHit(g, member, mob, raw, color, size);
  if (mob.dead) return;
  const crit = rollCrit(g, member);
  let dmg = Math.max(1, Math.round(raw * damageBoost(member) * (hasSkill(mob, 'zirh') ? 0.75 : 1) * (crit ? critMultiplier(g, member) : 1)));
  if (g.gmOne && isGM(g) && g.members.includes(member)) dmg = Math.max(dmg, 1e9);
  if (mob.raid) {
    const raid = g.raid;
    if (!raid?.active || mob.raid !== raid.id || !g.members.includes(member)) return;
    const wave = raidWave(raid.total);
    if (wave !== mob.raidWave) return;
    const available = RAID_GOALS[wave] - raid.total - Math.max(0, raid.mine - raid.confirmed);
    dmg = Math.min(dmg, 360, Math.max(0, available), Math.max(0, mob.hp));
    if (!dmg) return;
    raid.mine += dmg;
  } else if (mob.world) g.wb.dmg += Math.min(dmg, Math.max(0, mob.hp));
  if (mob.rift && mob.rs && g.rift?.zi && !g.coopApplying) (g.coopOut ||= []).push([mob.rs, Math.min(dmg, Math.max(0, mob.hp))]);
  mob.hp -= dmg;
  mob.flash = HIT_FLASH; mob.hitAng = Math.atan2(mob.y - member.y, mob.x - member.x);
  g.fx.push({ type: 'impact', x: mob.x, y: mob.y - (mob.boss ? 14 : 6), ang: mob.hitAng, ...lookOf(mob), crit, big: !!mob.boss, seed: nextSeed(g), t: crit ? 0.46 : 0.34 });
  if (g.skillCtx && g.skillCtx.hits.length < 8) g.skillCtx.hits.push([mob.x, mob.y]);
  if (mob.aggro === null || member.role === 'savasci') mob.aggro = member.id;
  const steal = member.buffs.frenzy?.steal;
  if (steal && !member.down) member.hp = Math.min(maxHp(g, member), member.hp + dmg * steal);
  // Hasar sayısı: vuruş canavarın canına oranla büyür; kritik ve çok güçlü vuruşlar daha uzun ve belirgin kalır
  const ratio = Math.min(1, dmg / Math.max(1, mob.stats?.hp || mob.hp + dmg)), power = Math.min(14, Math.round(Math.sqrt(ratio) * 18));
  const txt = dmg >= 1e6 ? (dmg / 1e6).toFixed(1).replace('.', ',') + ' Mn' : dmg >= 1e4 ? (dmg / 1e3).toFixed(1).replace('.', ',') + ' B' : String(dmg);
  g.fx.push({ type: 'text', x: mob.x + ((dmg % 7) - 3) * 2.4, y: mob.y - 24, text: crit ? txt + '!' : txt, color: crit ? '#ffcf3d' : power >= 8 ? '#ffe9a8' : color, size: (crit ? size + 6 : size) + power, t: crit ? 1.15 : power >= 8 ? 1.0 : 0.7, pow: crit ? 2 : power >= 8 ? 1 : 0 });
  if (mob.hp <= 0 && !mob.raid) kill(g, mob);
}

// by: iyileştiren üye; onun kritik özellikleri iyileştirmede de işler
function healMember(g, member, amount, by) {
  const crit = !!by && rollCrit(g, by);
  const add = Math.round(amount * (crit ? critMultiplier(g, by) : 1));
  member.hp = Math.min(maxHp(g, member), member.hp + add);
  g.fx.push({ type: 'text', x: member.x, y: member.y - 24, text: '+' + add + (crit ? '!' : ''), color: crit ? '#d6ff7a' : '#8fe394', size: crit ? 19 : 14, t: 0.7 });
}

function revive(g, member, share) {
  member.down = 0; member.state = 'Takipte';
  member.hp = Math.round(maxHp(g, member) * share);
  member.mp = Math.round(maxMp(g, member) * 0.4);
  member.holdX = member.x; member.holdY = member.y;
}

const arrowFx = (g, from, to, color) => g.fx.push({ type: 'arrow', x: from.x, y: from.y - 2, x2: to.x, y2: to.y - 4, color, t: 0.2 });

// plan(g, m): şartlar uygunsa skilli uygulayan fonksiyonu, değilse boş değer döndürür
const mobMax = x => x.pvp ? x.max : kindOf(x).hp;
const stunMob = (x, secs) => { x.stun = Math.max(x.stun || 0, secs * (x.boss ? 0.5 : 1)); };
const engaged = (g, m) => !inTown(m) && skillTargets(g).some(x => x.pvp ? dist(m, x) <= 200 : x.aggro === m.id);
// Tek karakterli oyun: her sınıfın 5 skilli var (7, 10, 15, 20 ve 30. seviyede açılır)
const MAGE_SKILL_RANGE = 450;
function mageTarget(g, m) {
  if (inTown(m) || g.mounted) return null;
  if (g.castAimPoint) return g.castAimPoint;
  const h = g.members[0], foe = liveMob(g, DUEL_FOE);
  const target = foe || liveMob(g, h.targetId ?? h.engagedId);
  return target && skillTargetAllowed(g, target) && dist(m, target) <= MAGE_SKILL_RANGE ? target : null;
}
const BLADE_RAIN_RANGE = 170;
const CLASS_SKILLS = {
  savasci: [
    { icon: 'crescent', name: 'Yarma Darbesi', color: '#ffc48f', mp: 16, cd: 7,
      info: r => `Önündeki canavarlara geniş bir kılıç darbesi indirir. Hasar ${pct(1.7 * grow(r))}.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.savasci.range + 50);
        return t && (rank => {
          const ang = Math.atan2(t.y - m.y, t.x - m.x);
          const inCone = x => Math.abs(Math.atan2(Math.sin(Math.atan2(x.y - m.y, x.x - m.x) - ang), Math.cos(Math.atan2(x.y - m.y, x.x - m.x) - ang))) < 0.8;
          g.fx.push({ type: 'crescent', x: m.x, y: m.y, ang, r: 150, t: 0.5 });
          skillTargetsNear(g, m, 150).filter(x => x === t || inCone(x)).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 1.7, rank), '#ffc48f', 17));
        });
      } },
    { icon: 'wall', name: 'Çelik Deri', color: '#b9d4ee', mp: 22, cd: 20,
      info: r => `Canın %80 altındayken 8 sn boyunca ${pct(0.35 + 0.03 * (r - 1))} daha az hasar alırsın ve her saniye canın biraz dolar.`,
      plan: (g, m) => engaged(g, m) && m.hp < maxHp(g, m) * 0.8 && !m.buffs.wall && (rank => {
        addBuff(m, 'wall', 8, 0.35 + 0.03 * (rank - 1));
        addBuff(m, 'bloom', 8, maxHp(g, m) * 0.012 * grow(rank), { next: 1 });
        g.fx.push({ type: 'nova', x: m.x, y: m.y, r: 60, color: '#b9d4ee', rgb: '185,212,238', t: 0.7 });
      }) },
    { icon: 'shout', name: 'Savaş Narası', color: '#ff8f6b', mp: 28, cd: 22,
      info: r => `Çevrendeki canavarları ${secs(1.2 + 0.1 * (r - 1))} sersemletir (bossta yarısı). Sonraki 10 sn saldırı gücün ${pct(0.25 + 0.02 * (r - 1))} artar.`,
      plan: (g, m) => focus(g, m, 140) && (rank => {
        skillTargetsNear(g, m, 140).forEach(x => stunMob(x, 1.2 + 0.1 * (rank - 1)));
        addBuff(m, 'rally', 10, 0.25 + 0.02 * (rank - 1));
        g.fx.push({ type: 'shout', x: m.x, y: m.y, color: '#ff8f6b', t: 0.7 });
      }) },
    { icon: 'storm', name: 'Kılıç Girdabı', color: '#ffd873', mp: 32, cd: 12,
      info: r => `Çevresindeki tüm canavarlara vurur. Hasar ${pct(2 * grow(r))}.`,
      plan: (g, m) => focus(g, m, 100) && (rank => {
        g.fx.push({ type: 'storm', x: m.x, y: m.y, r: 100, t: 0.55 });
        skillTargetsNear(g, m, 100).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 2, rank), '#ffd873', 18));
      }) },
    { icon: 'quake', name: 'Titan Darbesi', color: '#d9a066', mp: 48, cd: 26, aimAtCursor: true, aimRadius: 90, aimRange: ROLES.savasci.range + 44,
      info: r => `Hedefe yıkıcı bir darbe: hasar ${pct(4.5 * grow(r))}, ${secs(2 + 0.12 * (r - 1))} sersemletir. Yanındakiler de sarsılır (hasar ${pct(1 * grow(r))}).`,
      plan: (g, m) => {
        if (inTown(m) || g.mounted) return null;
        const aim = g.castAimPoint, t = aim || focus(g, m, ROLES.savasci.range + 44);
        return t && (rank => {
          const targets = skillTargetsNear(g, t, 90);
          const main = aim ? targets.slice().sort((a, b) => dist(a, t) - dist(b, t))[0] : t;
          g.fx.push({ type: 'quake', x: t.x, y: t.y, r: 90, t: 0.6 });
          g.fx.push({ type: 'bash', x: t.x, y: t.y, ang: Math.atan2(t.y - m.y, t.x - m.x), t: 0.45 });
          if (!main) return;
          targets.filter(x => x !== main).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 1, rank), '#e8b778', 16));
          stunMob(main, 2 + 0.12 * (rank - 1));
          damageMob(g, m, main, abilityDamage(g, m, 4.5, rank), '#ffd9a8', 24);
        });
      } }
  ],
  suikastci: [
    { icon: 'dash', name: 'Gölge Adımı', color: '#c7b3ff', mp: 14, cd: 8,
      info: r => `Hedefin yanına atlayıp vurur (hedef yoksa elle basınca bakılan yöne atılır). Hasar ${pct(1.8 * grow(r))}, sonraki 4 sn saldırı hızın ${pct(0.25 + 0.02 * (r - 1))} artar.`,
      plan: (g, m) => {
        const t = focus(g, m, 180);
        if (!t) return g.castManual && !inTown(m) && (rank => { dashFree(g, m, 170, '#c7b3ff'); addBuff(m, 'frenzy', 4, 0.25 + 0.02 * (rank - 1)); });
        return t && (rank => {
          const a = Math.atan2(t.y - m.y, t.x - m.x), from = { x: m.x, y: m.y }, gap = 30 + standOff(t);
          m.x = t.x - Math.cos(a) * gap; m.y = t.y - Math.sin(a) * gap;
          g.fx.push({ type: 'dash', x: from.x, y: from.y, x2: m.x, y2: m.y, color: '#c7b3ff', t: 0.45 });
          g.fx.push({ type: 'slashes', x: t.x, y: t.y, color: '#d8c8ff', t: 0.4 });
          addBuff(m, 'frenzy', 4, 0.25 + 0.02 * (rank - 1));
          damageMob(g, m, t, abilityDamage(g, m, 1.8, rank), '#d8c8ff', 18);
        });
      } },
    { icon: 'poison', name: 'Zehirli Bıçak', color: '#9be86a', mp: 20, cd: 12,
      info: r => `Hedefi hemen keser ve 8 sn zehirler. Zehir her saniye ${pct(0.6 * grow(r))} hasar verir.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.suikastci.range + 44);
        return t && !t.poison && (rank => {
          g.fx.push({ type: 'slashes', x: t.x, y: t.y, color: '#9be86a', t: 0.4 });
          if (!t.pvp) t.poison = { by: m.id, dmg: abilityDamage(g, m, 0.6, rank), ticks: 8, next: 1 };
          damageMob(g, m, t, abilityDamage(g, m, 1, rank), '#9be86a', 16);
        });
      } },
    { icon: 'smoke', name: 'Duman Bombası', color: '#b8b2cc', mp: 24, cd: 20,
      info: r => `Canın %70 altındayken çevrene duman bırakır: canavarlar ${secs(1.8 + 0.12 * (r - 1))} sersemler (bossta yarısı), 5 sn ${pct(0.35 + 0.03 * (r - 1))} daha az hasar alırsın.`,
      plan: (g, m) => engaged(g, m) && m.hp < maxHp(g, m) * 0.7 && (rank => {
        skillTargetsNear(g, m, 120).forEach(x => stunMob(x, 1.8 + 0.12 * (rank - 1)));
        addBuff(m, 'taunt', 5, 0.35 + 0.03 * (rank - 1));
        g.fx.push({ type: 'nova', x: m.x, y: m.y, r: 120, color: '#b8b2cc', rgb: '170,165,195', t: 0.8 });
      }) },
    { icon: 'rain', name: 'Bıçak Yağmuru', color: '#e0d6ff', mp: 30, cd: 11,
      info: r => `Yakındaki en çok 5 canavara bıçak fırlatır. Her biri ${pct(1.3 * grow(r))} hasar verir.`,
      plan: (g, m) => {
        const t = focus(g, m, BLADE_RAIN_RANGE);
        return t && (rank => {
          const list = skillTargetsNear(g, m, BLADE_RAIN_RANGE).sort((a, b) => dist(m, a) - dist(m, b)).slice(0, 5);
          list.forEach(x => { arrowFx(g, m, x, '#e0d6ff'); damageMob(g, m, x, abilityDamage(g, m, 1.3, rank), '#e0d6ff', 17); });
        });
      } },
    { icon: 'execute', name: 'İnfaz', color: '#ff6b8f', mp: 40, cd: 24,
      info: r => `Hedefe ölümcül darbe: hasar ${pct(3.5 * grow(r))}. Hedefin canı %40 altındaysa hasar ${pct(7 * grow(r))}.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.suikastci.range + 44);
        return t && (rank => {
          const weak = t.hp < mobMax(t) * 0.4;
          g.fx.push({ type: 'slashes', x: t.x, y: t.y, color: '#ff6b8f', t: 0.5 });
          damageMob(g, m, t, abilityDamage(g, m, weak ? 7 : 3.5, rank), '#ff9fb4', 24);
        });
      } }
  ],
  okcu: [
    { icon: 'snipe', name: 'Keskin Atış', color: '#ffe27a', mp: 16, cd: 8,
      info: r => `Nişan alıp tek bir güçlü ok atar. Hasar ${pct(2.6 * grow(r))}.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.okcu.range + 10);
        return t && (rank => { arrowFx(g, m, t, '#ffe27a'); g.fx.push({ type: 'burst', x: t.x, y: t.y - 6, t: 0.35 }); damageMob(g, m, t, abilityDamage(g, m, 2.6, rank), '#ffe27a', 20); });
      } },
    { icon: 'multi', name: 'Ok Fırtınası', color: '#9fe0ff', mp: 24, cd: 10,
      info: r => `Hedefe art arda 5 ok yağdırır. Her ok ${pct(0.75 * grow(r))} hasar verir.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.okcu.range + 10);
        return t && (rank => { for (let k = 0; k < 5; k++) { arrowFx(g, m, { x: t.x + (k - 2) * 7, y: t.y + (k % 2) * 6 }, '#9fe0ff'); damageMob(g, m, t, abilityDamage(g, m, 0.75, rank), '#9fe0ff', 15); } });
      } },
    { icon: 'trap', name: 'Tuzak', color: '#ffb36b', mp: 22, cd: 16, aimAtCursor: true, aimRadius: 95, aimRange: ROLES.okcu.range + 10,
      info: r => `Hedefin altına tuzak kurar: çevresindekiler ${secs(2.2 + 0.15 * (r - 1))} sersemler (bossta yarısı) ve ${pct(1.2 * grow(r))} hasar alır.`,
      plan: (g, m) => {
        if (inTown(m) || g.mounted) return null;
        const t = g.castAimPoint || focus(g, m, ROLES.okcu.range + 10);
        return t && (rank => {
          g.fx.push({ type: 'nova', x: t.x, y: t.y, r: 95, color: '#ffb36b', rgb: '255,179,107', t: 0.7 });
          skillTargetsNear(g, t, 95).forEach(x => { stunMob(x, 2.2 + 0.15 * (rank - 1)); damageMob(g, m, x, abilityDamage(g, m, 1.2, rank), '#ffb36b', 16); });
        });
      } },
    { icon: 'eagle', name: 'Rüzgâr Ruhu', color: '#93f2df', mp: 28, cd: 24,
      info: r => `9 sn boyunca saldırı hızın ${pct(0.4 + 0.03 * (r - 1))}, hasarın %15 artar.`,
      plan: (g, m) => focus(g, m, ROLES.okcu.range + 10) && !m.buffs.frenzy && (rank => {
        addBuff(m, 'frenzy', 9, 0.4 + 0.03 * (rank - 1));
        addBuff(m, 'eagle', 9, 0.15);
        g.fx.push({ type: 'shout', x: m.x, y: m.y, color: '#93f2df', t: 0.7 });
      }) },
    { icon: 'pierce', name: 'Delici Işın', color: '#cfe8ff', mp: 45, cd: 20,
      info: r => `Hedefe doğru uzun bir ok ışını yollar; yoldaki bütün canavarlara ${pct(3.4 * grow(r))} hasar verir.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.okcu.range + 10);
        return t && (rank => {
          const a = Math.atan2(t.y - m.y, t.x - m.x), len = 380, ex = m.x + Math.cos(a) * len, ey = m.y + Math.sin(a) * len;
          g.fx.push({ type: 'beam', x: m.x, y: m.y, x2: ex, y2: ey, color: '#cfe8ff', t: 0.5 });
          skillTargets(g).filter(x => distToSeg(x, m, { x: ex, y: ey }) <= 34).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 3.4, rank), '#cfe8ff', 19));
        });
      } }
  ],
  buyucu: [
    { icon: 'blast', name: 'Ateş Topu', mageArt: 'fireball', color: '#ffa14a', mp: 20, cd: 6, aimAtCursor: true, aimRadius: 75, aimRange: MAGE_SKILL_RANGE,
      info: r => `Hedefe ateş topu atar: hasar ${pct(2 * grow(r))}. Çevresindekiler ${pct(1 * grow(r))} alır.`,
      plan: (g, m) => {
        const t = mageTarget(g, m);
        return t && (rank => {
          const at = { x: t.x, y: t.y }, hits = skillTargetsNear(g, t, 75);
          if (!hits.length) return;
          const main = hits.slice().sort((a, b) => dist(a, t) - dist(b, t))[0];
          arrowFx(g, m, at, '#ffa14a');
          g.fx.push({ type: 'blast', x: at.x, y: at.y, r: 75, t: 0.55 });
          hits.forEach(x => damageMob(g, m, x, abilityDamage(g, m, x === main ? 2 : 1, rank), '#ffa14a', x === main ? 19 : 15));
        });
      } },
    { icon: 'frost', name: 'Buz Halkası', mageArt: 'frost', color: '#9fdcff', mp: 26, cd: 14, aimAtCursor: true, aimRadius: 130, aimRange: MAGE_SKILL_RANGE,
      info: r => `Hedefin çevresine buz dalgası yayar: canavarlar ${secs(1.6 + 0.12 * (r - 1))} donar (bossta yarısı) ve ${pct(1.3 * grow(r))} hasar alır.`,
      plan: (g, m) => {
        const t = mageTarget(g, m);
        return t && (rank => {
          g.fx.push({ type: 'nova', x: t.x, y: t.y, r: 130, color: '#9fdcff', rgb: '150,215,255', t: 0.7 });
          skillTargetsNear(g, t, 130).forEach(x => { stunMob(x, 1.6 + 0.12 * (rank - 1)); damageMob(g, m, x, abilityDamage(g, m, 1.3, rank), '#9fdcff', 16); });
        });
      } },
    { icon: 'blast', name: 'Mana Patlaması', mageArt: 'manaBurst', color: '#ab8bff', mp: 30, cd: 14, aimAtCursor: true, aimRadius: 105, aimRange: MAGE_SKILL_RANGE,
      info: r => `Hedefin çevresindeki 105 birimlik alana ${pct(2.2 * grow(r))} büyü hasarı verir.`,
      plan: (g, m) => {
        const t = mageTarget(g, m);
        return t && (rank => {
          g.fx.push({ type: 'nova', x: t.x, y: t.y, r: 105, t: 0.75 });
          skillTargetsNear(g, t, 105).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 2.2, rank), '#ab8bff', 19));
        });
      } },
    { icon: 'lightning', name: 'Zincirleme Yıldırım', mageArt: 'chain', color: '#8fd0ff', mp: 38, cd: 12,
      info: r => `Hedefe yıldırım düşürür, yakındaki 3 canavara sıçrar. Her biri ${pct(1.8 * grow(r))} hasar alır.`,
      plan: (g, m) => {
        const t = mageTarget(g, m);
        return t && (rank => {
          const hit = [t];
          for (let k = 0; k < 3; k++) { const last = hit[hit.length - 1], nxt = skillTargetsNear(g, last, 170).filter(x => !hit.includes(x)).sort((a, b) => dist(last, a) - dist(last, b))[0]; if (!nxt) break; hit.push(nxt); }
          g.fx.push({ type: 'chain', x: t.x, y: t.y, pts: [[m.x, m.y - 16], ...hit.map(x => [x.x, x.y - 6])], color: '#8fd0ff', t: 0.5 });
          hit.forEach(x => damageMob(g, m, x, abilityDamage(g, m, 1.8, rank), '#8fd0ff', 18));
        });
      } },
    { icon: 'meteor', name: 'Meteor', mageArt: 'meteor', color: '#de596f', mp: 60, cd: 26, aimAtCursor: true, aimRadius: 130, aimRange: MAGE_SKILL_RANGE,
      info: r => `Gökten dev bir meteor düşürür: merkezde hasar ${pct(4.5 * grow(r))}, çevresinde ${pct(3 * grow(r))}.`,
      plan: (g, m) => {
        const t = mageTarget(g, m);
        return t && (rank => {
          const at = { x: t.x, y: t.y };
          g.fx.push({ type: 'meteor', x: at.x, y: at.y, r: 130, t: 0.9 });
          const hits = skillTargetsNear(g, t, 130), main = hits.slice().sort((a, b) => dist(a, t) - dist(b, t))[0];
          hits.forEach(x => damageMob(g, m, x, abilityDamage(g, m, x === main ? 4.5 : 3, rank), '#ffb36b', x === main ? 24 : 19));
        });
      } }
  ],
  sifaci: [
    { icon: 'groupheal', name: 'Şifa Dalgası', color: '#8fe394', mp: 20, cd: 8,
      info: r => `Canın %70 altındayken kendini iyileştirir. Güç: normal iyileştirmenin ${pct(2.4 * grow(r))} kadarı.`,
      plan: (g, m) => !inTown(m) && m.hp < maxHp(g, m) * 0.7 && (rank => {
        g.fx.push({ type: 'groupheal', x: m.x, y: m.y, r: 90, t: 0.7 });
        healMember(g, m, healPower(g, m) * 2.4 * grow(rank), m);
      }) },
    { icon: 'smite', name: 'Kutsal Işık', color: '#fff0b0', mp: 22, cd: 8,
      info: r => `Hedefe gökten kutsal ışık indirir. Hasar ${pct(2 * grow(r))}; verdiğin hasarın %30’u canına döner.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.sifaci.range + 10);
        return t && (rank => {
          const dmg = abilityDamage(g, m, 2, rank);
          g.fx.push({ type: 'smite', x: t.x, y: t.y, t: 0.7 });
          damageMob(g, m, t, dmg, '#fff0b0', 19);
          healMember(g, m, dmg * 0.3, m);
        });
      } },
    { icon: 'bloom', name: 'Doğa Nefesi', color: '#b8f59a', mp: 26, cd: 20,
      info: r => `Canın %85 altındayken 10 sn boyunca her saniye canını yeniler. Saniyede normal iyileştirmenin ${pct(0.35 * grow(r))} kadarı.`,
      plan: (g, m) => !inTown(m) && m.hp < maxHp(g, m) * 0.85 && !m.buffs.bloom && (rank => {
        addBuff(m, 'bloom', 10, healPower(g, m) * 0.35 * grow(rank), { next: 1 });
        g.fx.push({ type: 'bloom', x: m.x, y: m.y, r: 110, t: 0.9 });
      }) },
    { icon: 'shield', name: 'Işık Zırhı', color: '#ffe9a8', mp: 30, cd: 22,
      info: r => `Canın %65 altındayken 10 sn dayanan kalkan. Güç: normal iyileştirmenin ${pct(3 * grow(r))} kadarı.`,
      plan: (g, m) => engaged(g, m) && m.hp < maxHp(g, m) * 0.65 && !m.shield && (rank => {
        m.shield = { hp: healPower(g, m) * 3 * grow(rank), t: 10 };
        g.fx.push({ type: 'nova', x: m.x, y: m.y, r: 60, color: '#ffe9a8', rgb: '255,233,168', t: 0.7 });
      }) },
    { icon: 'revive', name: 'Son Umut', color: '#fff0b0', mp: 50, cd: 45,
      info: r => `Canın %30 altına düşünce hemen ${pct(0.5 + 0.04 * (r - 1))} can verir ve 5 sn ${pct(0.3)} daha az hasar alırsın.`,
      plan: (g, m) => engaged(g, m) && m.hp < maxHp(g, m) * 0.3 && (rank => {
        healMember(g, m, maxHp(g, m) * (0.5 + 0.04 * (rank - 1)), m);
        addBuff(m, 'wall', 5, 0.3);
        g.fx.push({ type: 'revive', x: m.x, y: m.y, t: 0.9 });
      }) }
  ],
  mizrakli: [
    { icon: 'pierce', name: 'Delici Hamle', color: '#ffe0a0', mp: 14, cd: 7,
      info: r => `Hedefe doğru mızrağını uzatır; yoldaki bütün canavarlara ${pct(2.1 * grow(r))} hasar verir.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.mizrakli.range + 90);
        return t && (rank => {
          const a = Math.atan2(t.y - m.y, t.x - m.x), len = 210, ex = m.x + Math.cos(a) * len, ey = m.y + Math.sin(a) * len;
          g.fx.push({ type: 'beam', x: m.x, y: m.y, x2: ex, y2: ey, color: '#ffe0a0', t: 0.4 });
          skillTargets(g).filter(x => distToSeg(x, m, { x: ex, y: ey }) <= 30).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 2.1, rank), '#ffe0a0', 17));
        });
      } },
    { icon: 'dash', name: 'Atılış', color: '#ffd873', mp: 16, cd: 9,
      info: r => `Hedefe atılıp saplar (hedef yoksa elle basınca bakılan yöne atılıp çevrendekilere vurur): hasar ${pct(1.7 * grow(r))}, ${secs(0.8 + 0.06 * (r - 1))} sersemletir.`,
      plan: (g, m) => {
        const t = focus(g, m, 200);
        if (!t) return g.castManual && !inTown(m) && (rank => {
          dashFree(g, m, 190, '#ffd873');
          skillTargetsNear(g, m, 70).forEach(x => { stunMob(x, 0.8 + 0.06 * (rank - 1)); damageMob(g, m, x, abilityDamage(g, m, 1.7, rank), '#ffd873', 18); });
        });
        return t && (rank => {
          const a = Math.atan2(t.y - m.y, t.x - m.x), from = { x: m.x, y: m.y }, gap = 38 + standOff(t);
          m.x = t.x - Math.cos(a) * gap; m.y = t.y - Math.sin(a) * gap;
          g.fx.push({ type: 'dash', x: from.x, y: from.y, x2: m.x, y2: m.y, color: '#ffd873', t: 0.45 });
          stunMob(t, 0.8 + 0.06 * (rank - 1));
          damageMob(g, m, t, abilityDamage(g, m, 1.7, rank), '#ffd873', 18);
        });
      } },
    { icon: 'wall', name: 'Mızrak Duvarı', color: '#e0c890', mp: 24, cd: 15,
      info: r => `Çevrene mızraklarını diker: canavarlar ${secs(1.8 + 0.12 * (r - 1))} sersemler (bossta yarısı) ve ${pct(1.2 * grow(r))} hasar alır.`,
      plan: (g, m) => focus(g, m, 110) && (rank => {
        g.fx.push({ type: 'nova', x: m.x, y: m.y, r: 110, color: '#e0c890', rgb: '224,200,144', t: 0.7 });
        skillTargetsNear(g, m, 110).forEach(x => { stunMob(x, 1.8 + 0.12 * (rank - 1)); damageMob(g, m, x, abilityDamage(g, m, 1.2, rank), '#e0c890', 16); });
      }) },
    { icon: 'shout', name: 'Sancak Narası', color: '#ff9f5a', mp: 30, cd: 24,
      info: r => `Takımının saldırı gücü 10 sn ${pct(0.22 + 0.02 * (r - 1))} artar, aldıkları hasar %12 azalır.`,
      plan: (g, m) => focus(g, m, 200) && (rank => {
        g.members.filter(a => !a.down).forEach(a => { addBuff(a, 'rally', 10, 0.22 + 0.02 * (rank - 1)); addBuff(a, 'wall', 10, 0.12); });
        g.fx.push({ type: 'shout', x: m.x, y: m.y, color: '#ff9f5a', t: 0.7 });
      }) },
    { icon: 'storm', name: 'Fırtına Mızrağı', color: '#fff0a8', mp: 46, cd: 22,
      info: r => `Hedefe fırtına gibi bir mızrak hamlesi: yoldakilere ${pct(3.6 * grow(r))}, hedefin çevresine ${pct(1.5 * grow(r))} hasar; hedef ${secs(1.5 + 0.1 * (r - 1))} sersemler.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.mizrakli.range + 140);
        return t && (rank => {
          const a = Math.atan2(t.y - m.y, t.x - m.x), len = 320, ex = m.x + Math.cos(a) * len, ey = m.y + Math.sin(a) * len;
          g.fx.push({ type: 'beam', x: m.x, y: m.y, x2: ex, y2: ey, color: '#fff0a8', t: 0.5 });
          g.fx.push({ type: 'storm', x: t.x, y: t.y, r: 90, t: 0.55 });
          skillTargets(g).filter(x => distToSeg(x, m, { x: ex, y: ey }) <= 36).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 3.6, rank), '#fff0a8', 20));
          skillTargetsNear(g, t, 90).filter(x => x !== t).forEach(x => damageMob(g, m, x, abilityDamage(g, m, 1.5, rank), '#ffe9a8', 16));
          stunMob(t, 1.5 + 0.1 * (rank - 1));
        });
      } }
  ],
  kam: [
    { icon: 'poison', name: 'Zehirli Ruh', color: '#9be86a', mp: 18, cd: 10,
      info: r => `Hedefe zehirli bir ruh salar: hemen ${pct(1.2 * grow(r))} hasar, 8 sn boyunca saniyede ${pct(0.7 * grow(r))} zehir hasarı.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.kam.range + 10);
        return t && !t.poison && (rank => {
          arrowFx(g, m, t, '#9be86a'); g.fx.push({ type: 'burst', x: t.x, y: t.y - 6, t: 0.35 });
          if (!t.pvp) t.poison = { by: m.id, dmg: abilityDamage(g, m, 0.7, rank), ticks: 8, next: 1 };
          damageMob(g, m, t, abilityDamage(g, m, 1.2, rank), '#9be86a', 16);
        });
      } },
    { icon: 'shout', name: 'Kutlu Davul', color: '#ffc86b', mp: 26, cd: 22,
      info: r => `Davulunu çalar: takımın saldırı hızı 10 sn ${pct(0.2 + 0.02 * (r - 1))}, hasarı ${pct(0.12)} artar.`,
      plan: (g, m) => focus(g, m, 200) && (rank => {
        g.members.filter(a => !a.down).forEach(a => { addBuff(a, 'frenzy', 10, 0.2 + 0.02 * (rank - 1)); addBuff(a, 'rally', 10, 0.12); });
        g.fx.push({ type: 'shout', x: m.x, y: m.y, color: '#ffc86b', t: 0.7 });
      }) },
    { icon: 'trap', name: 'Toprak Totemi', color: '#b0d06a', mp: 24, cd: 15,
      info: r => `Hedefin altına totem diker: çevresindekiler ${secs(1.8 + 0.12 * (r - 1))} sersemler (bossta yarısı) ve ${pct(1.1 * grow(r))} hasar alır.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.kam.range + 10);
        return t && (rank => {
          g.fx.push({ type: 'nova', x: t.x, y: t.y, r: 100, color: '#b0d06a', rgb: '176,208,106', t: 0.7 });
          skillTargetsNear(g, t, 100).forEach(x => { stunMob(x, 1.8 + 0.12 * (rank - 1)); damageMob(g, m, x, abilityDamage(g, m, 1.1, rank), '#b0d06a', 16); });
        });
      } },
    { icon: 'groupheal', name: 'Ata Ruhları', color: '#8fe394', mp: 34, cd: 18,
      info: r => `Biri canının %75’inin altındaysa bütün takımı iyileştirir. Güç: normal iyileştirmenin ${pct(1.6 * grow(r))} kadarı.`,
      plan: (g, m) => !inTown(m) && g.members.some(a => !a.down && a.hp < maxHp(g, a) * 0.75) && (rank => {
        g.fx.push({ type: 'groupheal', x: m.x, y: m.y, r: 120, t: 0.8 });
        g.members.filter(a => !a.down).forEach(a => healMember(g, m, healPower(g, m) * 1.6 * grow(rank), a));
      }) },
    { icon: 'storm', name: 'Ruh Fırtınası', color: '#d8a0ff', mp: 48, cd: 24,
      info: r => `Hedefin çevresinde ruhlar döner: ${pct(2.4 * grow(r))} hasar verir ve hepsini zehirler.`,
      plan: (g, m) => {
        const t = focus(g, m, ROLES.kam.range + 10);
        return t && (rank => {
          g.fx.push({ type: 'storm', x: t.x, y: t.y, r: 130, t: 0.6 });
          skillTargetsNear(g, t, 130).forEach(x => { if (!x.pvp) x.poison = { by: m.id, dmg: abilityDamage(g, m, 0.5, rank), ticks: 6, next: 1 }; damageMob(g, m, x, abilityDamage(g, m, 2.4, rank), '#d8a0ff', 19); });
        });
      } }
  ]
};
function distToSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

// Açık skilleri kendiliğinden kullanır, en son açılana öncelik verir
// ---- Uzmanlık skilleri: uzmanlık seçilince (60. seviye) 6. tuş, 90'da 7. tuş açılır; 110'da ikisi de güçlenir ----
const SPEC_SKILL_LEVELS = [60, 90, 110];
const specRank = (g, i) => i === 0 ? (g.level >= 110 ? 4 : g.level >= 90 ? 2 : g.level >= 60 ? 1 : 0) : (g.level >= 110 ? 3 : g.level >= 90 ? 1 : 0);
const SPEC_DEFS = {
  kale: [
    { icon: 'wall', name: 'Demir Yemin', color: '#b9d4ee', mp: 30, cd: 24, kind: 'buff', buffs: [['wall', 0.45, 9]], regen: 0.02, text: '9 sn boyunca aldığın hasar %45 azalır ve canın yenilenir.' },
    { icon: 'quake', name: 'Kale Sarsıntısı', color: '#d9a066', mp: 44, cd: 26, kind: 'aoe', r: 140, ratio: 2.4, stun: 2, text: 'Çevrene yer sarsıntısı: hasar verir ve 2 sn sersemletir.' }],
  yikici: [
    { icon: 'shout', name: 'Kan Öfkesi', color: '#ff6b5a', mp: 32, cd: 26, kind: 'buff', buffs: [['rally', 0.4, 10], ['frenzy', 0.3, 10, { steal: 0.08 }]], text: '10 sn hasarın %40, saldırı hızın %30 artar; vurdukça can çalarsın.' },
    { icon: 'quake', name: 'Yıkım Çağrısı', color: '#ff9f5a', mp: 52, cd: 28, kind: 'nuke', ratio: 6.5, splash: 90, stun: 1, text: 'Hedefe yıkıcı tek darbe; yanındakiler de hasar alır.' }],
  golge: [
    { icon: 'execute', name: 'Gölge Kesiği', color: '#c7b3ff', mp: 28, cd: 14, kind: 'nuke', ratio: 4.8, reach: 150, text: 'Hedefi gölgeden çıkıp keser: büyük tek hedef hasarı.' },
    { icon: 'smoke', name: 'Karanlık Perde', color: '#9a8cff', mp: 30, cd: 24, kind: 'buff', buffs: [['eagle', 0.35, 8], ['frenzy', 0.35, 8]], text: '8 sn hasarın %35, saldırı hızın %35 artar.' }],
  zehirci: [
    { icon: 'poison', name: 'Zehir Bulutu', color: '#9be86a', mp: 30, cd: 18, kind: 'aoe', r: 130, ratio: 1.2, poison: 0.6, text: 'Çevredekileri zehirler (8 sn) ve hasar verir.' },
    { icon: 'poison', name: 'Ölümcül Doz', color: '#b6ff6a', mp: 40, cd: 22, kind: 'nuke', ratio: 3.2, poison: 1.4, reach: 150, text: 'Hedefe ağır hasar ve çok güçlü zehir.' }],
  nisanci: [
    { icon: 'snipe', name: 'Ölümcül Nişan', color: '#ffe27a', mp: 30, cd: 16, kind: 'nuke', ratio: 5.5, reach: 330, text: 'Uzaktan tek hedefe devasa atış.' },
    { icon: 'eagle', name: 'Kartal Gözü', color: '#93f2df', mp: 30, cd: 26, kind: 'buff', buffs: [['eagle', 0.4, 10], ['rally', 0.25, 10]], text: '10 sn hasarın %60’a kadar artar.' }],
  yagmur: [
    { icon: 'rain', name: 'Ok Sağanağı', color: '#9fe0ff', mp: 36, cd: 18, kind: 'aoe', atTarget: true, r: 140, ratio: 2.6, reach: 330, text: 'Hedef bölgeye ok yağdırır.' },
    { icon: 'multi', name: 'Çılgın Çekiş', color: '#ff9fd0', mp: 30, cd: 24, kind: 'buff', buffs: [['frenzy', 0.65, 8]], text: '8 sn saldırı hızın %65 artar.' }],
  alev: [
    { icon: 'blast', name: 'Alev Dalgası', mageArt: 'wave', color: '#ffa14a', mp: 40, cd: 14, kind: 'aoe', atTarget: true, r: 150, ratio: 2.8, reach: MAGE_SKILL_RANGE, text: 'Hedef çevresinde alev patlaması.' },
    { icon: 'meteor', name: 'Cehennem Yağmuru', mageArt: 'inferno', color: '#ff6b3a', mp: 64, cd: 30, kind: 'aoe', atTarget: true, r: 170, ratio: 4.6, reach: MAGE_SKILL_RANGE, text: 'Gökten ateş yağar: geniş alanda büyük hasar.' }],
  bilge: [
    { icon: 'mana', name: 'Zihin Burgusu', mageArt: 'mind', color: '#6cb6ff', mp: 24, cd: 16, kind: 'nuke', ratio: 3.6, stun: 1.6, mana: 0.15, reach: MAGE_SKILL_RANGE, text: 'Hedefi sersemletir, hasar verir ve MP’nin %15’ini geri verir.' },
    { icon: 'lightning', name: 'Zaman Bükümü', mageArt: 'time', color: '#c7e0ff', mp: 20, cd: 26, kind: 'buff', buffs: [['frenzy', 0.5, 9]], mana: 0.25, text: '9 sn saldırı hızın %50 artar, MP’nin %25’i dolar.' }],
  sifa: [
    { icon: 'groupheal', name: 'Hayat Pınarı', color: '#8fe394', mp: 40, cd: 20, kind: 'heal', heal: 3.2, text: 'Tüm takımı güçlü iyileştirir.' },
    { icon: 'shield', name: 'Kutsal Kalkan', color: '#ffe9a8', mp: 44, cd: 26, kind: 'heal', heal: 0, shield: 3.5, text: 'Tüm takıma 10 sn dayanan kalkan verir.' }],
  isik: [
    { icon: 'smite', name: 'Kutsal Ok', color: '#fff0b0', mp: 30, cd: 12, kind: 'nuke', ratio: 4.4, reach: 320, text: 'Hedefe kutsal ışık indirir.' },
    { icon: 'revive', name: 'Güneş Patlaması', color: '#ffe08a', mp: 52, cd: 28, kind: 'aoe', atTarget: true, r: 160, ratio: 3.4, heal: 0.8, reach: 320, text: 'Işık patlaması: düşmanlara hasar, takıma iyileştirme.' }],
  sancak: [
    { icon: 'shout', name: 'Sancak Dikme', color: '#ff9f5a', mp: 34, cd: 26, kind: 'buff', buffs: [['rally', 0.35, 10], ['wall', 0.25, 10]], text: '10 sn hasarın %35 artar, aldığın hasar %25 azalır.' },
    { icon: 'groupheal', name: 'Birlik Narası', color: '#ffd873', mp: 40, cd: 24, kind: 'aoe', r: 130, ratio: 1.6, stun: 1.5, heal: 1.2, text: 'Çevreni sersemletir ve takımı iyileştirir.' }],
  ejder: [
    { icon: 'pierce', name: 'Ejder Dişi', color: '#ffd873', mp: 30, cd: 14, kind: 'nuke', ratio: 4.8, splash: 70, reach: 190, text: 'Delici hamle: hedefe ve arkasındakilere hasar.' },
    { icon: 'blast', name: 'Ejder Nefesi', color: '#ff7a3a', mp: 48, cd: 26, kind: 'aoe', r: 150, ratio: 3.4, poison: 0.5, text: 'Ateş nefesi: geniş alanda hasar ve yanma.' }],
  ruh: [
    { icon: 'trap', name: 'Ruh Mühürü', color: '#d8a0ff', mp: 28, cd: 16, kind: 'nuke', ratio: 3.8, poison: 0.9, reach: 300, text: 'Hedefi mühürler: hasar ve ruh zehri.' },
    { icon: 'storm', name: 'Ruh Ordusu', color: '#c58bff', mp: 52, cd: 28, kind: 'aoe', atTarget: true, r: 150, ratio: 3.2, heal: 0.8, reach: 300, text: 'Ruhlar saldırır: hasar verir, seni iyileştirir.' }],
  dogal: [
    { icon: 'trap', name: 'Diken Ağı', color: '#b0d06a', mp: 28, cd: 20, kind: 'aoe', atTarget: true, r: 130, ratio: 1.8, stun: 2.2, reach: 300, text: 'Hedef bölgeyi dikenlerle sarar: hasar ve sersemletme.' },
    { icon: 'bloom', name: 'Doğa Öfkesi', color: '#8fe394', mp: 50, cd: 28, kind: 'aoe', atTarget: true, r: 170, ratio: 3.8, heal: 0.6, reach: 300, text: 'Doğa saldırır: geniş hasar, canın yenilenir.' }]
};
function specAct(g, m, d, t, rank) {
  const fxAt = (x, y, r) => g.fx.push({ type: 'specfx', x, y, r, role: m.role, color: d.color, kind: d.kind, t: 0.8 });
  const dmg = (x, ratio, color = d.color, size = 18) => damageMob(g, m, x, abilityDamage(g, m, ratio, rank), color, size);
  const poison = x => { if (d.poison && !x.dead && !x.pvp) x.poison = { by: m.id, dmg: abilityDamage(g, m, d.poison, rank), ticks: 8, next: 1 }; };
  if (d.kind === 'nuke') {
    fxAt(t.x, t.y, d.splash || 50);
    if (d.splash) skillTargetsNear(g, t, d.splash).filter(x => x !== t).forEach(x => dmg(x, d.ratio * 0.4, d.color, 15));
    if (d.stun) stunMob(t, d.stun);
    poison(t); dmg(t, d.ratio, '#fff', 24);
  } else if (d.kind === 'aoe') {
    const c = d.atTarget ? t : m;
    fxAt(c.x, c.y, d.r);
    const targets = skillTargetsNear(g, c, d.r);
    targets.forEach(x => { if (d.stun) stunMob(x, d.stun); poison(x); dmg(x, d.ratio); });
    if (d.heal) g.members.forEach(x => { if (!x.down && (d.atTarget ? x === m : true)) healMember(g, x, healPower(g, m) * d.heal * grow(rank), m); });
  } else if (d.kind === 'buff') {
    fxAt(m.x, m.y, 70);
    const k = 1 + 0.08 * (grow(rank) - 1) * 10;
    for (const [key, v, secs, extra] of d.buffs) addBuff(m, key, secs * Math.min(1.6, k), v, extra);
    if (d.regen) addBuff(m, 'bloom', 9, maxHp(g, m) * d.regen * grow(rank), { next: 1 });
  } else if (d.kind === 'heal') {
    fxAt(m.x, m.y, 110);
    g.members.forEach(x => {
      if (x.down) return;
      if (d.heal) healMember(g, x, healPower(g, m) * d.heal * grow(rank), m);
      if (d.shield) x.shield = { hp: healPower(g, m) * d.shield * grow(rank), t: 10 };
    });
  }
  if (d.mana) m.mp = Math.min(maxMp(g, m), m.mp + maxMp(g, m) * d.mana);
}
for (const skill of CLASS_SKILLS.buyucu) {
  const describe = skill.info;
  skill.info = rank => `${describe(rank)} Menzil ${MAGE_SKILL_RANGE}.`;
}
const SPEC_SKILLS = Object.fromEntries(Object.entries(SPEC_DEFS).map(([key, list]) => [key, list.map((d, i) => ({
  icon: d.icon, name: d.name, color: d.color, mp: d.mp, cd: d.cd, spec: true, slot: i, kind: d.kind, mageArt: d.mageArt,
  atTarget: !!d.atTarget, aimAtCursor: !!d.atTarget, aimRadius: d.r || 0, aimRange: d.reach || MAGE_SKILL_RANGE,
  info: r => `${d.text}${d.mageArt && d.reach ? ' Menzil ' + d.reach + '.' : ''} Güç ${pct(grow(r))}${i === 0 ? ' (90. ve 110. seviyede güçlenir)' : ' (110. seviyede güçlenir)'}.`,
  plan: (g, m) => {
    if (d.atTarget && (inTown(m) || g.mounted)) return null;
    const t = d.atTarget && g.castAimPoint ? g.castAimPoint : d.mageArt && d.reach ? mageTarget(g, m) : focus(g, m, d.reach || 180);
    if (d.kind === 'buff' || d.kind === 'heal') { if (inTown(m) || !skillTargets(g).some(x => dist(m, x) < 420)) return null; }
    else if (!t) return null;
    return rank => specAct(g, m, d, t, rank);
  } }))]));
const specSkillOf = (m, i) => { const sp = specOf(m); return sp ? SPEC_SKILLS[sp.key]?.[i] || null : null; };
// Tuş sırası: 0-4 sınıf skilleri, 5-6 uzmanlık skilleri
const SKILL_SLOTS = SKILL_UNLOCKS.length + 2;
function skillAt(g, m, i) {
  if (i < SKILL_UNLOCKS.length) return { skill: CLASS_SKILLS[m.role][i], rank: skillRank(g, m, i) };
  const skill = specSkillOf(m, i - SKILL_UNLOCKS.length);
  return { skill, rank: skill ? specRank(g, i - SKILL_UNLOCKS.length) : 0 };
}
const skillWait = (m, i) => i < SKILL_UNLOCKS.length ? m.skillCds[i] : (m.spCd?.[i - SKILL_UNLOCKS.length] || 0);
const setSkillWait = (m, i, v) => { if (i < SKILL_UNLOCKS.length) m.skillCds[i] = v; else (m.spCd ||= [0, 0])[i - SKILL_UNLOCKS.length] = v; };
// Skilli oynatır: eski basit efektler atılır, yerine skilin kendi büyük animasyonu (sig) konur; damageMob vuruş noktalarını toplar
const LEGACY_SKILL_FX = new Set(['nova', 'slashes', 'dash', 'meteor', 'chain', 'smite', 'beam', 'crescent', 'bash', 'blast', 'bloom', 'storm', 'shout', 'quake', 'groupheal', 'revive', 'burst', 'specfx']);
const SIG_TIME = { meteor: 1.1, blast: 1, revive: 1, trap: 0.9, rain: 0.9, eagle: 0.9, crescent: 0.6, execute: 0.65, snipe: 0.5, pierce: 0.55, dash: 0.55, lightning: 0.55, smite: 0.75 };
const SKILL_GUARDS = new Set(['wall', 'shield', 'smoke', 'mana', 'eagle', 'shout']);
const SKILL_SUPPORT = new Set(['bloom', 'groupheal', 'revive']);
const SKILL_SHOTS = new Set(['snipe', 'pierce', 'multi', 'lightning', 'blast']);
function skillMotion(skill) {
  if (skill.kind === 'buff') return 'guard';
  if (skill.kind === 'heal') return skill.icon === 'shield' ? 'guard' : 'support';
  if (skill.kind !== 'nuke' && skill.kind !== 'aoe') {
    if (SKILL_GUARDS.has(skill.icon)) return 'guard';
    if (SKILL_SUPPORT.has(skill.icon)) return 'support';
  }
  if (SKILL_SHOTS.has(skill.icon) || (skill.kind === 'nuke' && skill.icon === 'poison')) return 'shot';
  return 'strike';
}
function runSkill(g, m, skill, act, rank) {
  g.fx.push({ type: 'text', x: m.x, y: m.y - 66, text: skill.name + '!', color: skill.color, size: 16, t: 1.2 });
  const n0 = g.fx.length, ctx = g.skillCtx = { role: m.role, color: skill.color, hits: [] };
  try { act(rank); } finally { g.skillCtx = null; }
  const added = g.fx.splice(n0), lg = added.find(f => LEGACY_SKILL_FX.has(f.type));
  const origin = Number.isFinite(lg?.x) && Number.isFinite(lg?.y) ? [lg.x, lg.y] : null;
  const at = (skill.mageArt && origin) || ctx.hits[0] || origin || [m.x, m.y];
  g.fx.push(...added.filter(f => !LEGACY_SKILL_FX.has(f.type) && !(skill.mageArt === 'fireball' && (f.type === 'arrow' || f.type === 'bolt'))));
  const motion = skillMotion(skill);
  const duration = SIG_TIME[skill.icon] || 0.72;
  g.fx.push({ type: 'sig', name: skill.name, memberId: m.id, motion, spec: !!skill.spec, life: duration, mageArt: skill.mageArt, icon: skill.icon, role: m.role, color: skill.color, cx: m.x, cy: m.y, x: lg ? lg.x : at[0], y: lg ? lg.y : at[1], tx: at[0], ty: at[1], x2: lg?.x2, y2: lg?.y2, r: lg?.r, ang: lg?.ang, pts: lg?.pts, hits: ctx.hits.slice(0, 6), t: duration });
}

// Skilleri oyuncu kendisi basar (castSkillNow, tuşlar 1-7); elle modu kapalıyken kahraman skilleri kendiliğinden kullanır
function castSkillNow(g, m, i, targetPoint = null) {
  if (m.down || m.castGap > 0 || isBroken(m.gear.weapon)) return false;
  const { skill, rank } = skillAt(g, m, i);
  const why = text => { if (!g.fx.some(f => f.type === 'text' && f.skillNote)) g.fx.push({ type: 'text', x: m.x, y: m.y - 66, text, color: '#ffb4a8', size: 14, t: 0.9, skillNote: true }); return false; };
  if (!skill || !rank) return why('Skill kilitli');
  if (skillWait(m, i) > 0) return why('Bekliyor');
  if (m.mp < skill.mp) return why('MP yetmiyor');
  if (skill.aimAtCursor) {
    if (!targetPoint || !Number.isFinite(targetPoint.x) || !Number.isFinite(targetPoint.y)) return why('Hedef alanını seç');
    const reach = skill.aimRange || skill.reach || MAGE_SKILL_RANGE;
    if (dist(m, targetPoint) > reach) return why(`Menzil dışı (${reach})`);
  }
  const previousAim = g.castAimPoint;
  g.castAimPoint = skill.aimAtCursor ? targetPoint : null;
  g.castManual = true;
  let act; try { act = skill.plan(g, m); } finally { g.castManual = false; g.castAimPoint = previousAim; }
  if (!act) return why(skill.mageArt && skill.mageArt !== 'time'
    ? `Menzilde bir hedef seç (${MAGE_SKILL_RANGE})` : 'Hedef yok ya da uygun değil');
  m.mp -= skill.mp; setSkillWait(m, i, skill.cd); m.castGap = CAST_GAP;
  runSkill(g, m, skill, act, rank);
  return true;
}
function castSkills(g, m) {
  if (g.members[0].targetOnly && liveMob(g, g.members[0].targetId)) return;
  if (m.castGap > 0 || g.duel?.phase === 'fight' || isBroken(m.gear.weapon) || (g.manualSkill && m === g.members[0])) return;   // elle modda kahraman skillerini kendisi basar
  for (let i = SKILL_SLOTS - 1; i >= 0; i--) {
    const { skill, rank } = skillAt(g, m, i);
    if (!skill || !rank || skillWait(m, i) > 0 || m.mp < skill.mp) continue;
    const act = skill.plan(g, m);
    if (!act) continue;
    m.mp -= skill.mp; setSkillWait(m, i, skill.cd); m.castGap = CAST_GAP;
    runSkill(g, m, skill, act, rank);
    return;
  }
}

function strike(g, member, mob) {
  if (isBroken(member.gear.weapon)) return;
  const r = ROLES[member.role];
  let raw = attackPower(g, member);
  const useSkill = member.skillCd <= 0 && member.mp >= SKILL_COST;
  if (useSkill) {
    raw += skillBonus(g, member);
    member.mp -= SKILL_COST; member.skillCd = SKILL_COOLDOWN;
    // Sınıf skilleri açılınca isimler üst üste binmesin diye temel yeteneğin adı yazılmaz
    if (g.level < SKILL_UNLOCKS[0]) g.fx.push({ type: 'text', x: member.x, y: member.y - 54, text: r.skill, color: '#9fd4ff', t: 0.9 });
    g.fx.push({ type: 'burst', x: mob.x, y: mob.y - 6, t: 0.35 });
  }
  member.cd = member.cdMax = r.rate / (1 + (member.buffs.frenzy?.v || 0)) / (1 + perk(g, member, 'haste'));
  wearWeapon(g, member);
  if (r.range > 100) arrowFx(g, member, mob, r.fx);
  else g.fx.push({ type: 'slash', x: mob.x, y: mob.y - 4, angle: Math.atan2(mob.y - member.y, mob.x - member.x), color: r.fx, t: 0.22 });
  damageMob(g, member, mob, raw, useSkill ? '#9fd4ff' : '#fff', useSkill ? 19 : 14);
}

// ---- Tur 4: gece-gündüz, hava, nadir canavarlar, gizli sandıklar, toplayıcılık ve zanaat
const DAY_LEN = 720;                                   // bir oyun günü 12 gerçek dakika
const NIGHT_FROM = 0.62, NIGHT_BONUS = 1.1;            // günün son %38'i gecedir: deneyim ve altın +%10
const dayPhase = g => ((g.clk || 0) % DAY_LEN) / DAY_LEN;
const isNight = g => dayPhase(g) >= NIGHT_FROM;
const nightMult = g => isNight(g) ? NIGHT_BONUS : 1;
const rainOn = g => { const d = Math.floor((g.clk || 0) / DAY_LEN), p = dayPhase(g); return (Math.imul(d + 7, 2654435761) >>> 0) % 100 < 35 && p > 0.18 && p < 0.5; };
const RARE_CHANCE = 0.015, RARE_HP = 4, RARE_RESPAWN = 120;
function rollRare(mob, random = Math.random) {
  if (mob.k0) { mob.k = mob.k0; mob.k0 = null; mob.rare = false; }
  if (mob.boss || mob.rift || mob.world || mob.war || !mob.k || random() >= RARE_CHANCE) return false;
  mob.k0 = mob.k; mob.rare = true;
  mob.k = { ...mob.k, name: 'Nadir ' + mob.k.name, hp: mob.k.hp * RARE_HP, dmg: Math.round(mob.k.dmg * 1.3), xp: mob.k.xp * 5 };
  return true;
}
const seededSpots = (seed, n, test) => {
  let sd = seed; const rnd = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296, out = [];
  for (let t = 0; t < 20000 && out.length < n; t++) {
    const x = 700 + rnd() * (OLD_W - 1400), y = 700 + rnd() * (OLD_H - 1400);
    if (Math.hypot(x - TOWN.x, y - TOWN.y) < 2400 || ARENAS.some(a => Math.hypot(a.x - x, a.y - y) < a.r + 500) || out.some(q => Math.hypot(q.x - x, q.y - y) < 1400)) continue;
    out.push({ x, y });
  }
  return out;
};
const HIDDEN_SPOTS = [...seededSpots(4401, 12), { x: 6200, y: 23500 }, { x: 15200, y: 23300 }, { x: 24600, y: 23700 }];
const MAT_KEYS = ['ot', 'cevher', 'kristal'], MAT_NAMES = { ot: 'Şifa otu', cevher: 'Ham cevher', kristal: 'Kadim kristal' };
const NODE_SPOTS = [...seededSpots(8802, 42).map((p, i) => ({ ...p, mat: MAT_KEYS[i % 2] })), ...Array.from({ length: 12 }, (_, i) => ({ x: 2600 + i * 2200, y: i % 2 ? 24300 : 22700, mat: i % 3 ? 'kristal' : 'cevher' }))];
const GATHER_CD = 150, NODE_REACH = 75;
const CRAFTS = [
  { key: 'ozu', name: 'Şifa özü', cost: { ot: 4 }, info: '4 can ve 4 mana iksiri' },
  { key: 'zerk', name: 'Öfke özü', cost: { cevher: 6 }, info: '1 Zerk iksiri' },
  { key: 'bereket', name: 'Bereket tozu', cost: { ot: 3, cevher: 3, kristal: 3 }, info: '1 Tecrübe parşömeni' },
  { key: 'elmas', name: 'Kristal kesimi', cost: { kristal: 8 }, info: '5 elmas' }
];
const canCraft = (g, c) => Object.entries(c.cost).every(([k, n]) => (g.mats[k] || 0) >= n);
function craft(g, key) {
  const c = CRAFTS.find(q => q.key === key);
  if (!c || !canCraft(g, c)) return false;
  for (const [k, n] of Object.entries(c.cost)) g.mats[k] -= n;
  if (key === 'ozu') { g.potions.hp = Math.min(POTION_MAX, g.potions.hp + 4); g.potions.mp = Math.min(POTION_MAX, g.potions.mp + 4); }
  else if (key === 'zerk') g.zerkPots = Math.min(99, g.zerkPots + 1);
  else if (key === 'bereket') g.scrolls.tecrube = Math.min(99, (g.scrolls.tecrube || 0) + 1);
  else if (key === 'elmas') g.gems += 5;
  return true;
}
function wildTick(g, dt) {
  const h = g.members[0];
  g.clk = (g.clk || 0) + dt;
  const night = isNight(g);
  if (g.nightOn !== night) { if (g.nightOn !== undefined) g.fx.push({ type: 'banner', text: night ? 'Gece bastı: deneyim ve altın +%10' : 'Gün doğdu', color: night ? '#9fb4ff' : '#ffe08a', size: 22, t: 3 }); g.nightOn = night; }
  const rain = rainOn(g);
  if (g.rainOn !== rain) { if (g.rainOn !== undefined && rain) g.fx.push({ type: 'banner', text: 'Yağmur başladı', color: '#a8d4ff', size: 20, t: 2.4 }); g.rainOn = rain; }
  for (const k in g.nodeT) if ((g.nodeT[k] -= dt) <= 0) delete g.nodeT[k];
  if (h.down || inTown(h) || g.duel || g.rift || g.mounted) return;
  const today = dayKey();
  if (g.hid.day !== today) g.hid = { day: today, got: [] };
  HIDDEN_SPOTS.forEach((sp, i) => {
    if (g.hid.got.includes(i) || Math.hypot(h.x - sp.x, h.y - sp.y) > 70) return;
    g.hid.got.push(i);
    const gold = Math.round((400 + g.level * 80) * nightMult(g)), gems = 1 + (g.level >= 60 ? 1 : 0);
    g.gold += gold; g.gems += gems;
    const mat = MAT_KEYS[i % 3]; g.mats[mat] = Math.min(999, (g.mats[mat] || 0) + 3);
    g.fx.push({ type: 'banner', text: `Gizli sandık: ${gold} altın, ${gems} elmas, 3 ${MAT_NAMES[mat]}`, color: '#ffd873', size: 22, t: 3 });
  });
  if (g.mobs.some(m => m.aggro !== null && !m.dead)) return;
  NODE_SPOTS.forEach((sp, i) => {
    if (g.nodeT[i] > 0 || Math.hypot(h.x - sp.x, h.y - sp.y) > NODE_REACH) return;
    g.nodeT[i] = GATHER_CD;
    const n = 1 + (Math.random() < 0.4 ? 1 : 0);
    g.mats[sp.mat] = Math.min(999, (g.mats[sp.mat] || 0) + n);
    g.fx.push({ type: 'text', x: sp.x, y: sp.y - 30, text: `+${n} ${MAT_NAMES[sp.mat]}`, color: '#a8f0b0', size: 15, t: 1.6 });
  });
}

// ---- Temas hasarı: kahraman bir canavarın üstünde durursa sayaç işler, dolunca canavar hasar alır ----
// ticks: 20 tick = 1 sn · damage: tek vuruşta verilen ham hasar · repeat: hasardan sonra hâlâ üstündeyse tekrar sayar
// exclude: temas hasarından muaf canavar türleri · radius: yalnızca bu mesafedeki canavarlar kontrol edilir
const CONTACT = { enabled: true, ticks: 15, damage: 4, repeat: true, radius: 120, hero: 15, exclude: [] };
const contactReach = mob => { const k = kindOf(mob); return CONTACT.hero + (k.size || 16) * (mob.boss ? 1.6 : 1); };
function contactTick(g, dt) {
  if (!g.contact) g.contact = new Map();
  const seenNow = new Set(), r = CONTACT.radius;
  if (CONTACT.enabled && !g.duel && !g.mounted) {
    for (const m of g.members) {
      if (m.down || inTown(m)) continue;
      for (const mob of g.mobs) {
        if (mob.dead || mob.pvp || Math.abs(mob.x - m.x) > r || Math.abs(mob.y - m.y) > r) continue;   // dünyayı değil yakını tara
        if (CONTACT.exclude.includes(mob.kind) || dist(mob, m) > contactReach(mob)) continue;
        if (seenNow.has(mob.id)) continue;   // birden çok üye olsa da sayaç tick başına bir kez artar
        seenNow.add(mob.id);
        let n = (g.contact.get(mob.id) || 0) + dt * 20;
        if (n >= CONTACT.ticks) {
          damageMob(g, m, mob, CONTACT.damage, '#ffd873', 15);
          g.fx.push({ type: 'impact', x: mob.x, y: mob.y - 8, ang: Math.atan2(mob.y - m.y, mob.x - m.x), ...lookOf(mob), crit: true, big: !!mob.boss, seed: nextSeed(g), t: 0.46 }, { type: 'contact', t: 0.1 });
          if (mob.dead || mob.hp <= 0) { g.contact.delete(mob.id); continue; }
          n = CONTACT.repeat ? 0 : -1e9;   // repeat kapalıysa üstündeyken bir daha dolmaz; çıkınca kayıt silinir
        }
        g.contact.set(mob.id, n);
      }
    }
  }
  // Temas bitenleri, ölenleri ve geçersizleri temizle (sızıntı olmasın)
  for (const id of g.contact.keys()) {
    if (!seenNow.has(id)) g.contact.delete(id);
  }
}
const contactProgress = (g, mob) => g.contact && !mob.dead ? Math.max(0, Math.min(1, (g.contact.get(mob.id) || 0) / CONTACT.ticks)) : 0;

// Ortak zindan: partideki oyuncunun aynı canavara verdiği hasar buradaki kopyaya da işlenir; ölen canavar
// herkeste ölür ve herkes kendi ödülünü alır. Canavar bu kopyada henüz doğmadıysa vuruş birkaç saniye bekletilir.
function applyCoopHits(g, list, dt = 0) {
  if (!g.rift?.zi || !Array.isArray(list)) return;
  const keep = [];
  for (const e of list) {
    const [rs, dmg, age = 0, by = null] = e;
    if (!Number.isInteger(rs) || !Number.isFinite(dmg) || dmg <= 0) continue;
    const mob = g.mobs.find(m => m.rift && m.rs === rs);
    if (!mob) { if (age + dt < 6) keep.push([rs, dmg, age + dt, by]); continue; }
    if (mob.dead || mob.hp <= 0) continue;
    g.coopApplying = true;
    try {
      mob.hp -= Math.min(dmg, 1e12); mob.flash = HIT_FLASH;
      if (by != null && mob.aggro == null) mob.aggro = by;
      g.fx.push({ type: 'text', x: mob.x + 10, y: mob.y - 34, text: String(Math.round(dmg)), color: '#9fd8ff', size: 11, t: 0.7 });
      if (mob.hp <= 0) kill(g, mob);
    } finally { g.coopApplying = false; }
  }
  if (keep.length) (g.coopPend ||= []).push(...keep);
}
// Liderden gelen canavar konumları: [sıra no, x, y, bu oyuncuyu mu kovalıyor]
function applyCoopPos(g, list) {
  if (!g.rift?.zi || g.coopHost || !Array.isArray(list)) return;
  const by = new Map(); for (const m of g.mobs) if (m.rift && m.rs) by.set(m.rs, m);
  for (const e of list) {
    if (!Array.isArray(e)) continue;
    const mob = by.get(e[0]);
    if (!mob || mob.dead || !Number.isFinite(e[1]) || !Number.isFinite(e[2])) continue;
    mob.netX = e[1]; mob.netY = e[2]; mob.netMe = !!e[3]; mob.netT = 1.2;
  }
}
function kill(g, mob) {
  if (mob.raid) return;
  if (mob.den) {
    mob.dead = 9; mob.hp = 0;
    g.mobs = g.mobs.filter(m => m !== mob);
    g.fx.push({ type: 'shatter', x: mob.x, y: mob.y, ...lookOf(mob), big: !!mob.boss, seed: nextSeed(g), t: 0.8 });
    if (mob.boss && g.rift?.den) g.rift.stage = 'victory';
    return;
  }
  if (mob.world) { g.mobs = g.mobs.filter(m => m !== mob); g.kills++; g.stat.bosses++; g.stat.world++; addRiftKey(g, 1); questKill(g, true); zerkFill(g, ZERK_BOSS); g.wbKiller = wbIndex(mob.world); bossHonor(g, 'world', mob.x, mob.y); worldBossFalls(g, mob); return; }
  mob.dead = mob.rift && !mob.den ? Infinity : mob.rare ? RARE_RESPAWN : mob.warGuard ? WAR_GUARD_RESPAWN : 9; mob.aggro = null; mob.hp = 0; mob.stun = 0; mob.poison = null;
  g.fx.push({ type: 'shatter', x: mob.x, y: mob.y, ...lookOf(mob), big: !!mob.boss, seed: nextSeed(g), t: mob.boss ? 1.1 : 0.7 });
  seasonAdd(g, mob.boss ? 4 : 0.04);
  if (g.guild) { if (mob.boss) g.gq.b = Math.min(1e5, g.gq.b + 1); else g.gq.k = Math.min(1e6, g.gq.k + 1); }
  if (mob.uniq) uniqFalls(g, mob);
  g.kills++; if (mob.rift && g.rift && !mob.boss) { g.rift.kills++; if (!g.rift.tower) { leagueScore(g, 1); riftDrop(g, 0.004 * g.rift.tier); } }
  if (!mob.boss && mob.kind) g.book[mob.kind] = Math.min(1e6, (g.book[mob.kind] || 0) + 1);
  else if (mob.boss && mob.stats?.name && Object.keys(g.bossBook).length < 400) g.bossBook[mob.stats.name] = true;
  if (mob.boss) { g.stat.bosses++; if (mob.war) { g.stat.war++; if (Math.random() < 0.25) { addRiftKey(g, 1); g.fx.push({ type: 'text', x: mob.x, y: mob.y - 50, text: '+1 Yarık Anahtarı', color: '#d9b8ff', size: 16, t: 2 }); } } if (mob.rift && g.rift) { if (g.rift.tower) towerBossKilled(g); else riftBossKilled(g); } } questKill(g, !!mob.boss); zerkFill(g, mob.boss ? ZERK_BOSS : ZERK_KILL); const xpB = g.xp; g.xp += Math.round(kindOf(mob).xp * gapXp(g.level, typeof mob.boss === 'number' ? mob.boss : mob.lv || 1) * (inWar(mob.homeX, mob.homeY) ? WAR_XP : 1) * (g.honorKing ? 1.1 : 1) * (g.honorLead ? LEADER_XP : 1) * eventMult('xp') * nightMult(g) * guildXpMult(g) * fortune(g, 'tecrube') * (1 + PARTY_XP * Math.min(3, g.partyNear || 0))); apetXp(g, g.xp - xpB);
  for (const k of new Set(g.members.map(m => m.look?.pet).filter(Boolean))) g.petKills[k] = Math.min(1e6, (g.petKills[k] || 0) + 1);
  const gold = Math.round(goldDrop(g, mob) * fortune(g, 'servet') * eventMult('gold') * nightMult(g) * (mob.rare ? 6 : 1) * (1 + Math.min(60, attr(g.members[0], 'ganim')) / 100));
  if (mob.rare) { g.gems += 1; g.stat.rare = (g.stat.rare || 0) + 1; g.fx.push({ type: 'banner', text: kindOf(mob).name + ' yenildi: +1 elmas', color: '#ffe08a', size: 22, t: 2.6 }); }
  const drops = { gold, items: [], stones: [], ores: 0 };
  dropLoot(g, mob, Math.random, drops);
  dropStones(g, mob, Math.random, drops);
  dropSocks(g, mob);
  dropOre(g, mob, Math.random, drops);
  dropChest(g, mob, drops);
  if (isFirstAlpha(mob) && g.alphaReward === 0) g.alphaReward = 1;
  if (mob.boss) {
    if (mob.war) g.warKill = { lv: Math.max(WAR_LEVEL, Math.min(LEVEL_CAP, mob.lv || mob.boss)), name: mob.stats?.name || 'Boss' };
    if (mob.war) mob.dead = mob.warSite ? WAR_SITE_RESPAWN : WAR_BOSS_RESPAWN;   // Savaş Diyarı bossları bir süre sonra yeniden doğar
    else g.mobs = g.mobs.filter(m => m !== mob); // diğer bosslar yeniden doğmaz
    g.fx.push({ type: 'banner', text: mob.stats.name + ' yenildi', color: '#ffd873', size: 26, t: 2.8 });
  }
  while (g.xp >= xpNeed(g)) { g.xp -= xpNeed(g); levelUp(g); }
  capXp(g);
  const h = g.members[0];
  if (h.targetId === mob.id) h.targetId = h.engagedId = null;
  checkBoss(g);
}

function levelUp(g) {
  if (g.level >= LEVEL_CAP) { g.xp = 0; return; }   // 110'dan sonra seviye yükselmez
  g.level++;
  g.members.forEach(m => {
    m.points += POINTS_PER_LEVEL;
    if (g.autoPoints) { spendRecommended(g, m); spendSkillsRecommended(g, m); }
    if (!m.down) { m.hp = maxHp(g, m); m.mp = maxMp(g, m); }
  });
  const added = mobCount(g.level) - baseMobCount(g);
  fillMobs(g);
  const note = added > 0 ? `, ${added} yeni canavar` : '';
  g.fx.push({ type: 'levelup', t: 1.5 }, { type: 'banner', text: 'Seviye ' + g.level + note, color: '#ffe08a', size: 30, t: 2.2 });
  if (SKILL_UNLOCKS.includes(g.level)) g.fx.push({ type: 'banner', text: 'Yeni skiller açıldı', color: '#9fd4ff', size: 22, t: 3 });
}

// Skilleri hemen denemek için birkaç seviye birden atlatır (atlanan bosslar gelmez)
function skipLevels(g, n) {
  for (let i = 0; i < n; i++) levelUp(g);
  g.xp = 0;
  g.nextBoss = Math.max(g.nextBoss, g.level);
  const unlocked = SKILL_UNLOCKS.some(l => l > g.level - n && l <= g.level);
  g.fx = g.fx.filter(f => f.type !== 'banner');
  g.fx.push({ type: 'banner', text: 'Seviye ' + g.level, color: '#ffe08a', size: 30, t: 2.2 });
  if (unlocked) g.fx.push({ type: 'banner', text: 'Yeni skiller açıldı', color: '#9fd4ff', size: 22, t: 3 });
}

function stepHero(g, dt, input) {
  const h = g.members[0], r = ROLES[h.role];
  const before = { x: h.x, y: h.y };
  // Oto saldırı: yürümüyorsa ve hedefi yoksa en yakın canavarı seç
  if (g.auto && !g.recall && !inTown(h) && !input.dx && !input.dy && !h.dest && !liveMob(g, h.targetId)) attackNearest(g);
  if (g.mounted) h.targetId = h.engagedId = null;
  const target = liveMob(g, h.targetId);
  h.state = 'Hazır';
  if (input.dx || input.dy) {
    const len = Math.hypot(input.dx, input.dy);
    h.targetId = h.engagedId = h.dest = null;
    h.x = Math.max(20, Math.min(WORLD.w - 20, h.x + input.dx / len * r.speed * g.pace * dt));
    h.y = Math.max(20, Math.min(WORLD.h - 20, h.y + input.dy / len * r.speed * g.pace * dt));
    h.state = 'Yürüyor';
  } else if (target && (!h.targetOnly || target.pvp)) {
    if (dist(h, target) > r.range + standOff(target) || inTown(h)) { moveToward(h, target, r.speed * g.pace * dt); h.state = 'Hedefe gidiyor'; }
    else {
      h.state = 'Saldırıyor';
      h.engagedId = target.id;
      if (h.cd <= 0 && (!g.manualSkill || g.auto || h.basicAttackId === target.id || g.duel?.phase === 'fight')) strike(g, h, target);   // elle modda oto saldırı kapalıysa skile basmadan vurmaz
    }
  } else if (h.dest) {
    moveToward(h, h.dest, r.speed * g.pace * dt); h.state = 'Yürüyor';
    if (dist(h, h.dest) < 1) h.dest = h.route?.length ? h.route.shift() : null;
  }
  if (!g.rift && stopAtTownWall(h, before)) {
    // Yürüme hedefi varken sura takılırsa kapıdan dolaşılır
    const goal = h.route?.length ? h.route[h.route.length - 1] : h.dest;
    const via = goal && !h.targetId ? townRoute(h, goal) : [];
    if (via.length) { h.route = [...via.slice(1), goal]; h.dest = via[0]; }
    else { h.dest = h.targetId = h.engagedId = null; h.route = []; h.state = 'Sur önünde'; }
  }
  if (g.recall > 0) h.state = g.recallTo === 'war' ? 'Savaş Diyarı’na gidiyor' : g.recallTo === 'rift' ? 'Zindana gidiyor' : 'Şehre dönüyor';
  else if (h.state === 'Hazır' && inTown(h)) h.state = 'Şehirde';
  if (dist(before, h) > 0.5) h.heading = Math.atan2(h.y - before.y, h.x - before.x);
}

function stepAlly(g, dt, m, i) {
  const h = g.members[0], r = ROLES[m.role];
  const go = (to, stopAt) => {
    if (dist(m, to) <= stopAt) return false;
    const before = { x: m.x, y: m.y };
    moveToward(m, to, r.speed * g.pace * (dist(m, h) > 260 ? 1.35 : 1) * dt);
    return g.rift || !stopAtTownWall(m, before);
  };

  if (m.role === 'sifaci') {
    // En az canı kalan üyeyi iyileştir
    let hurt = null;
    for (const a of g.members) {
      const ratio = a.hp / maxHp(g, a);
      if (!a.down && ratio < 0.85 && (!hurt || ratio < hurt.hp / maxHp(g, hurt))) hurt = a;
    }
    if (hurt && (!g.waiting || dist(m, hurt) <= r.range)) {
      const hasMana = m.mp >= HEAL_COST;
      m.state = hasMana ? 'İyileştiriyor' : 'MP az, zayıf iyileştiriyor';
      if (!go(hurt, r.range) && m.cd <= 0) {
        // MP bitince iyileştirme %40 güçle sürer
        const amount = Math.round(healPower(g, m) * (hasMana ? 1 : 0.4));
        if (hasMana) m.mp -= HEAL_COST;
        m.cd = m.cdMax = r.rate / (1 + perk(g, m, 'haste'));
        g.fx.push({ type: 'heal', x: m.x, y: m.y, x2: hurt.x, y2: hurt.y, t: 0.45 });
        healMember(g, hurt, amount, m);
        wearWeapon(g, m);
      }
      return;
    }
  } else {
    // Destek: yalnızca ana karakterin vurduğu hedefe saldır
    const target = liveMob(g, h.engagedId);
    const reach = target && r.range < 100 ? r.range + standOff(target) : r.range;
    if (target && (g.waiting ? dist(m, target) <= reach : dist(m, h) < 450)) {
      m.state = 'Hedefe saldırıyor';
      let moving = false;
      if (r.range < 100 && !g.waiting && !inTown(m)) {
        // Yakın dövüşçü, ana karakterin üstüne binmemek için hedefin yanına geçer
        const turn = (i % 2 ? -1 : 1) * (1.7 + Math.floor(i / 2) * 0.4);
        const a = Math.atan2(h.y - target.y, h.x - target.x) + turn;
        const gap = 40 + standOff(target);
        moving = go({ x: target.x + Math.cos(a) * gap, y: target.y + Math.sin(a) * gap }, 4);
      } else moving = go(target, inTown(m) ? 0 : reach);
      if (!moving && m.cd <= 0 && !inTown(m)) strike(g, m, target);
      return;
    }
  }

  if (g.waiting) {
    m.state = 'Bekliyor';
    go({ x: m.holdX, y: m.holdY }, 2);
  } else {
    m.state = 'Takipte';
    go(formationSlot(h, i), 6);
  }
}

// Debuflar (yalnız oyuncu tarafında): düşman türüne göre şansla uygulanır; m.buffs içinde bad:true ile durur
const DEBUFFS = ['zehir', 'yavas', 'sersem'];
function applyDebuff(g, victim, mob) {
  if (victim.remote) return;
  if (!victim || victim.down || !g.members.includes(victim)) return;
  const nm = String(mob.stats?.name || mob.kind || ''); let hsh = 0; for (let i = 0; i < nm.length; i++) hsh = (hsh * 31 + nm.charCodeAt(i)) >>> 0;
  const type = ['zehir', 'yavas', 'sersem', null, null][hsh % 5]; if (!type) return;
  const resist = victim === g.members[0] && (active(g, 'koruma') || active(g, 'onurkalkan')) ? 0.5 : 1;   // savunma parşömenleri direnç verir
  const chance = (mob.boss ? 0.22 : 0.1) * (type === 'sersem' ? 0.6 : 1) * resist;
  if (Math.random() >= chance) return;
  if (type === 'sersem' && victim.buffs.sersem) return;
  const t = type === 'zehir' ? 6 : type === 'yavas' ? 5 : 1; victim.buffs[type] = { t, max: t, v: type === 'zehir' ? 0.015 : 0.4, bad: true, next: 1 };
  g.fx.push({ type: 'debuff', x: victim.x, y: victim.y, t: 0.2 });
  g.fx.push({ type: 'text', x: victim.x, y: victim.y - 56, text: { zehir: 'Zehirlendin', yavas: 'Yavaşladın', sersem: 'Sersemledin' }[type], color: '#c98cff', size: 14, t: 1.1 });
}
function hurtMember(g, member, dmg) {
  if (member.remote) return;   // ortak zindandaki diğer oyuncu: hasarı kendi ekranındaki kopya verir
  if (g.gmGod && isGM(g) && g.members.includes(member)) return;
  let left = Math.round(dmg * damageTaken(member) * (1 - perk(g, member, 'def')) * (1 - spiritAbsorb(g,member)));
  if (member.shield) {
    const soaked = Math.min(member.shield.hp, left);
    member.shield.hp -= soaked; left -= soaked;
    if (member.shield.hp < 1) member.shield = null;
    g.fx.push({ type: 'text', x: member.x, y: member.y - 40, text: 'Kalkan ' + Math.round(soaked), color: '#ffe9a8', t: 0.6 });
  }
  if (left <= 0) return;
  if (attr(member, 'blok') > 0 && Math.random() < Math.min(CAPS.blok, attr(member, 'blok')) / 100) { g.fx.push({ type: 'text', x: member.x, y: member.y - 40, text: 'Blok', color: '#9fe6ff', t: 0.6 }); return; }
  member.hp -= left;
  interruptRecallOnDamage(g, member);
  member.flash = HURT_FLASH;
  if (member.gear) wearArmor(g, member);
  g.fx.push({ type: 'text', x: member.x, y: member.y - 24, text: '-' + Math.round(left), color: '#ff9a8f', t: 0.6 });
}

// Hediye (v58): GM'in bıraktığı kayıt (hediye/<id>) alıcının kendi oyununda bir kez uygulanır; alınan kimlikler kayıtta tutulur
function claimGift(g, id, d) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(id) || !d || typeof d !== 'object' || d.to !== g.pid || g.gifts.includes(id)) return null;
  const gems = Number.isInteger(d.gems) ? Math.min(1e8, Math.max(0, d.gems)) : 0, gold = Number.isInteger(d.gold) ? Math.min(1e10, Math.max(0, d.gold)) : 0;
  const w = d.item, wantItem = w && typeof w === 'object' && Object.hasOwn(ITEM_TYPES, w.ty) && Number.isInteger(w.ra) && w.ra >= 0 && w.ra < RARITIES.length && Number.isInteger(w.lv) && w.lv >= 1 && w.lv <= 999;
  const honor = Number.isInteger(d.honor) ? Math.min(1e6, Math.max(0, d.honor)) : 0;
  if (!gems && !gold && !honor && !wantItem) return null;
  let item = null;
  if (wantItem) {
    item = rollLines(makeItem(g, w.ty, w.ra, w.lv), Math.random, 3);
    item.plus = Number.isInteger(w.pl) ? Math.min(12, Math.max(0, w.pl)) : 0;
    if (!giveLoot(g, item)) { if (g.mail.length >= MAIL_MAX) return null; g.mail.push(item); }
  }
  g.gifts.push(id); if (g.gifts.length > 1000) g.gifts.shift();
  g.gems = Math.min(1e9, g.gems + gems); g.gold = Math.min(1e12, g.gold + gold); g.pvp.honor = Math.min(1e9, g.pvp.honor + honor);
  return { gems, gold, honor, item };
}
// ---- GM: yalnız listedeki oyuncu kimliği için; sadece kendi kaydını etkiler
const GM_PIDS = ['if9oa87oiz5cf5'];
const GM_UIDS = ['z8B6jUoKNLOPlskSyC9VY0De5gp1'];
const isGM = g => !!g && (GM_PIDS.includes(g.pid) || (typeof window !== 'undefined' && GM_UIDS.includes(window.FB?.auth?.currentUser?.uid)));
function gmGrant(g, what) {
  if (!isGM(g)) return false;
  const h = g.members[0];
  if (what === 'gems') g.gems = Math.min(1e9, g.gems + 100000);
  else if (what === 'gold') g.gold = Math.min(1e12, g.gold + 10000000);
  else if (what === 'levels') skipLevels(g, 10);
  else if (what === 'honor') g.pvp.honor = Math.min(1e9, g.pvp.honor + 1000);
  else if (what === 'heal') g.members.forEach(m => { m.down = false; m.hp = maxHp(g, m); m.mp = maxMp(g, m); });
  else if (what === 'supplies') {
    for (const k in POTIONS) g.potions[k] = POTION_MAX;
    for (const k in g.scrolls) g.scrolls[k] = SCROLL_MAX;
    for (const key of Object.keys(ATTRS)) for (const gr of [1, 2, 3]) addStone(g, key, gr, STONE_MAX);
  } else if (what === 'cosmetics') {
    const keep = g.gems; g.gems = 1e9;
    for (const [slot, c] of Object.entries(COSMETICS)) for (const key of Object.keys(c.items)) { buyCosmetic(g, slot, key); g.wardExp[slot + ':' + key] = 0; }
    g.gems = Math.max(keep, 1e8);
  } else if (what === 'gear') {
    for (const type of [WEAPON_OF[h.role], ARMOR_OF[h.role]]) {
      const it = makeItem(g, type, 3, g.level); if (it) { if (type === WEAPON_OF[h.role]) it.plus = 8; giveLoot(g, it); }
    }
    equipBest(g, h);
  } else if (what === 'god') g.gmGod = !g.gmGod;
  else if (what === 'one') g.gmOne = !g.gmOne;
  else return false;
  return true;
}

function keepOutside(e, center, limit) {
  const d = dist(e, center);
  if (d >= limit || !d) return;
  e.x = center.x + (e.x - center.x) * limit / d;
  e.y = center.y + (e.y - center.y) * limit / d;
}
// Sıradan canavarlar şehre de ortak boss meydanına da giremez
function keepOutOfTown(e) {
  keepOutside(e, TOWN, MOB_LIMIT);
  for (const [i, a] of ARENAS.entries()) if (i !== e.warSite) keepOutside(e, a, a.r);
  keepOutside(e, WAR_PLAZA, WAR_PLAZA.r);
}

function claimAlphaReward(g, choice) {
  if (g.alphaReward !== 1) return false;
  let label;
  if (choice === 'gold') {
    g.gold += ALPHA_GOLD;
    label = ALPHA_GOLD + ' altın';
  } else if (choice === 'ore' && g.ores <= ORE_MAX - ALPHA_ORE) {
    g.ores += ALPHA_ORE;
    label = ALPHA_ORE + ' Güç Cevheri';
  } else return false;
  g.alphaReward = 2;
  g.fx.push({ type: 'banner', text: 'Alfa Kurt ödülü · ' + label, color: '#ffd873', size: 22, t: 2.5 });
  return true;
}

const insideWarnedArea = (member, strike) =>
  Math.hypot(member.x - strike.x, (member.y - strike.y - 10) / 0.72) <= strike.r;

function stepMob(g, dt, mob) {
  const k = kindOf(mob);
  if (mob.flash > 0) mob.flash -= dt;
  const home = { x: mob.homeX, y: mob.homeY };
  if (mob.dead) {
    mob.dead = Math.max(0, mob.dead - dt);
    if (!mob.dead) { rollRare(mob); mob.hp = kindOf(mob).hp; mob.x = home.x; mob.y = home.y; }
    return;
  }
  if (mob.poison && (mob.poison.next -= dt) <= 0) {
    const p = mob.poison, by = g.members.find(m => m.id === p.by);
    p.next += 1; p.ticks--;
    if (p.ticks <= 0 || !by) mob.poison = null;
    if (by) damageMob(g, by, mob, p.dmg, '#9be86a', 13);
    if (mob.dead) return;
  }
  if (mob.alphaStrike) {
    const strike = mob.alphaStrike;
    strike.left -= dt;
    if (strike.left <= 0) {
      mob.alphaStrike = null;
      mob.cd = mob.cdMax = 1.25;
      for (const m of g.members) {
        if (!m.down && !inTown(m) && insideWarnedArea(m, strike)) hurtMember(g, m, Math.round(k.dmg * 1.5));
      }
      g.fx.push({ type: 'ring', x: strike.x, y: strike.y, r: strike.r, heavy: true, color: '#ff8a5c', t: 0.5 });
      if (mob.masterDen && !strike.echo && mob.hp <= k.hp * 0.5 && !g.members[0].down) {
        const h = g.members[0];
        mob.alphaStrike = { x: h.x, y: h.y - 10, r: 65, left: 1.15, echo: true };
        g.fx.push({ type: 'warn', ...mob.alphaStrike, t: 1.15 });
      }
    }
    return;
  }
  if (mob.stun > 0) { mob.stun -= dt; return; }
  // Ortak zindanda lider olmayan oyuncu: canavar liderin ekranındaki konumuna kayar, yalnız bu oyuncuyu kovalıyorsa ona vurur
  if (mob.rift && mob.netT > 0 && g.rift?.zi && !g.coopHost) {
    mob.netT -= dt; mob.cd -= dt;
    const to = { x: mob.netX, y: mob.netY }, d = dist(mob, to);
    if (d > 320) { mob.x = to.x; mob.y = to.y; } else moveToward(mob, to, Math.max(k.speed * 1.4, d * 8) * dt);
    const me = g.members[0];
    if (mob.netMe && !me.down && dist(mob, me) <= (k.reach || 40 + standOff(mob)) + 14 && mob.cd <= 0) {
      mob.cd = mob.cdMax = k.rate || 1.3;
      hurtMember(g, me, k.dmg); applyDebuff(g, me, mob);
      if (k.reach) g.fx.push({ type: 'bolt', x: mob.x, y: mob.y - 20, x2: me.x, y2: me.y - 4, color: k.color, t: 0.24 });
      g.fx.push({ type: 'mobhit', x: me.x, y: me.y - 4, ang: Math.atan2(me.y - mob.y, me.x - mob.x), ...lookOf(mob), big: !!mob.boss, seed: nextSeed(g), t: 0.36 });
    }
    return;
  }
  mob.cd -= dt;
  const prey = g.members.find(m => m.id === mob.aggro && !m.down && !inTown(m));
  if (prey && dist(mob, home) < 480) {
    const reach = k.reach || 40 + standOff(mob);
    let victim = prey;
    if (hasSkill(mob, 'avci')) {
      for (const m of g.members) {
        if (!m.down && !inTown(m) && dist(mob, m) < 220 && m.hp / maxHp(g, m) < victim.hp / maxHp(g, victim)) victim = m;
      }
    }
    if ((isFirstAlpha(mob) || (mob.den && mob.boss)) && (mob.slam -= dt) <= 0) {
      mob.slam = mob.masterDen ? 5.5 : 7;
      mob.alphaStrike = { x: victim.x, y: victim.y - 10, r: ALPHA_RADIUS, left: ALPHA_WIND };
      g.fx.push({ type: 'warn', ...mob.alphaStrike, t: ALPHA_WIND },
        { type: 'banner', text: k.name + ' sıçrayacak · Kırmızı alandan çık!', color: '#ffb49d', size: 18, t: ALPHA_WIND });
      return;
    }
    if (hasSkill(mob, 'yenile')) mob.hp = Math.min(k.hp, mob.hp + k.hp * 0.005 * dt);
    if (dist(mob, victim) > reach) { moveToward(mob, victim, k.speed * dt); keepOutOfTown(mob); }
    else {
      if (mob.cd <= 0) {
        const angry = hasSkill(mob, 'ofke') && mob.hp < k.hp * 0.4;
        mob.cd = (k.rate || 1.3) * (angry ? 0.65 : 1);
        mob.cdMax = mob.cd;
        hurtMember(g, victim, k.dmg); applyDebuff(g, victim, mob);
        if (k.reach) g.fx.push({ type: 'bolt', x: mob.x, y: mob.y - 20, x2: victim.x, y2: victim.y - 4, color: k.color, t: 0.24 });
        g.fx.push({ type: 'mobhit', x: victim.x, y: victim.y - 4, ang: Math.atan2(victim.y - mob.y, victim.x - mob.x), ...lookOf(mob), big: !!mob.boss, seed: nextSeed(g), t: 0.36 });
        if (hasSkill(mob, 'emme')) mob.hp = Math.min(k.hp, mob.hp + Math.round(k.dmg * 0.5));
      }
      // Alan vuruşu önceden haber verilir: kırmızı daire belirir, 0,9 saniye sonra içindekiler hasar alır (dışına çıkan kaçar)
      if (hasSkill(mob, 'alan')) {
        if (mob.slamWind > 0) {
          if ((mob.slamWind -= dt) <= 0) {
            const c = mob.slamC;
            g.members.forEach(m => { if (!m.down && !inTown(m) && dist(c, m) <= c.r) hurtMember(g, m, Math.round(k.dmg * 0.7)); });
            g.fx.push({ type: 'ring', x: c.x, y: c.y, r: c.r, color: '#ff8a5c', t: 0.5 });
          }
        } else if ((mob.slam -= dt) <= 0) {
          mob.slam = 6; mob.slamWind = SLAM_WIND;
          const center = k.reach ? victim : mob, radius = k.reach ? 70 : 100;
          mob.slamC = { x: center.x, y: center.y, r: radius };
          g.fx.push({ type: 'warn', x: center.x, y: center.y, r: radius, t: SLAM_WIND });
        }
      }
    }
  } else {
    mob.aggro = null;
    if (mob.world || mob.warSite) {
      if (dist(mob, home) > 2) moveToward(mob, home, k.speed * dt);
      return;
    }
    // Yanından geçene vurur ama kovalamaz: menzildekine saldırır, olduğu yerde kalır
    const touch = k.reach ? Math.min(k.reach, 120) : MOB_TOUCH + (mob.boss ? 30 : 0);
    let near = null;
    for (const m of g.members) if (!m.down && !inTown(m) && dist(mob, m) < touch && (!near || dist(mob, m) < dist(mob, near))) near = m;
    mob.strike = near ? near.id : null;
    if (near) {
      if (mob.cd <= 0) {
        mob.cd = mob.cdMax = k.rate || 1.3;
        hurtMember(g, near, k.dmg); applyDebuff(g, near, mob);
        if (k.reach) g.fx.push({ type: 'bolt', x: mob.x, y: mob.y - 20, x2: near.x, y2: near.y - 4, color: k.color, t: 0.24 });
        g.fx.push({ type: 'mobhit', x: near.x, y: near.y - 4, ang: Math.atan2(near.y - mob.y, near.x - mob.x), ...lookOf(mob), big: !!mob.boss, seed: nextSeed(g), t: 0.36 });
      }
      return;
    }
    mob.hp = Math.min(k.hp, mob.hp + k.hp * 0.08 * dt);
    if (dist(mob, home) > MOB_WANDER * 1.6) { moveToward(mob, home, k.speed * dt); keepOutOfTown(mob); return; }
    // Gezinti: evinin çevresinde rastgele noktalara yürür, arada durur
    if (mob.wt === undefined || (mob.wt -= dt) <= 0) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * MOB_WANDER;
      mob.wx = home.x + Math.cos(a) * r; mob.wy = home.y + Math.sin(a) * r;
      mob.wt = 3 + Math.random() * 6; mob.wpause = Math.random() < 0.4;
    }
    if (!mob.wpause && dist(mob, { x: mob.wx, y: mob.wy }) > 4) { moveToward(mob, { x: mob.wx, y: mob.wy }, k.speed * 0.4 * dt); keepOutOfTown(mob); }
  }
}

function step(g, dt, input = { dx: 0, dy: 0 }) {
  const h = g.members[0];
  if (g.rift) {
    // Ortak zindan: aynı anda girilen kopyalarda canavarlar aynı sırayla doğar; sıra numarası (rs) herkeste aynıdır
    let n = g.rift.seqN || 0; for (const m of g.mobs) if (m.rift && !m.rs) m.rs = ++n; g.rift.seqN = n;
    if (g.coopPend?.length) applyCoopHits(g, g.coopPend.splice(0), dt);
  }
  if (g.spirit && g.spirit.expiresAt && !spiritOwned(g)) {
    g.spirit.expiresAt = 0;
    g.spirit.activeUntil = 0;
    h.hp = Math.min(h.hp, maxHp(g,h));
    h.mp = Math.min(h.mp, maxMp(g,h));
  }
  BOND = g.petKills; BAG_SIZE = BAG_BASE + bagPlusOf(g);
  riftTick(g, dt);
  wildTick(g, dt);
  contactTick(g, dt);
  if (!g.startDone) { g.startDone = true; offlineReward(g); claimStreak(g); }
  if ((g.seenT = (g.seenT || 0) - dt) <= 0) { g.seenT = 20; g.seenAt = Date.now(); rollLeague(g); rollSeason(g); }
  if (!g.evShown) { g.evShown = true; const ev = eventNow(); if (ev) g.fx.push({ type: 'banner', text: `${ev.name}: ${eventInfo(ev)}`, color: '#ffd873', size: 24, t: 4 }); }
  if ((g.achT = (g.achT || 0) - dt) <= 0) { g.achT = 1; checkAch(g); rollWeek(g); rollMonth(g); }
  if (input.dx || input.dy) cancelRecall(g, 'Hareket ettin · Dönüş iptal');
  const calm = !g.mobs.some(m => m.aggro !== null) && g.duel?.phase !== 'fight';
  if (g.zerkT > 0) { g.zerkT = Math.max(0, g.zerkT - dt); if (!g.zerkT) g.fx.push({ type: 'text', x: h.x, y: h.y - 62, text: 'Zerk bitti', color: '#c9b0aa', size: 14, t: 1.1 }); }
  if (g.mounted && (!calm || !mountKind(g) || h.down || g.duel)) g.mounted = false; // savaş başlayınca ya da binek çıkarılınca iner
  g.pace = (spiritActive(g) ? 1 + (25 + spiritPlus(g)) / 100 : 1) * (calm ? CALM_SPEED * (1 + petSpeed(g)) : 1) * (active(g, 'ruzgar') ? 1 + SCROLLS.ruzgar.speed / 100 : 1) * (h.buffs.sersem ? 0 : h.buffs.yavas ? 0.6 : 1);
  for (let i = 0; i < g.members.length; i++) {
    const m = g.members[i];
    if (m.down) {
      m.down = Math.max(0, m.down - dt);
      if (!m.down) {
        const at = i === 0 ? SPAWN : h;
        m.x = at.x; m.y = at.y;
        m.hp = Math.round(maxHp(g, m) * (i === 0 ? 1 : 0.6));
        m.mp = Math.round(maxMp(g, m) * (i === 0 ? 1 : 0.6));
        m.holdX = m.x; m.holdY = m.y;
      }
      continue;
    }
    m.cd -= dt; m.skillCd -= dt; m.castGap -= dt;
    if (m.flash > 0) m.flash -= dt;
    m.skillCds = m.skillCds.map(t => Math.max(0, t - dt));
    if (m.spCd) m.spCd = m.spCd.map(t => Math.max(0, t - dt));
    for (const key in m.buffs) if ((m.buffs[key].t -= dt) <= 0) delete m.buffs[key];
    if (m.buffs.sersem) { m.cd += dt; m.castGap += dt; }
    const zeh = m.buffs.zehir;
    if (zeh && (zeh.next -= dt) <= 0) {
      zeh.next += 1;
      const d = Math.max(1, Math.round(maxHp(g, m) * zeh.v)), before = m.hp;
      m.hp = Math.max(1, m.hp - d);
      if (m.hp < before) interruptRecallOnDamage(g, m);
      g.fx.push({ type: 'text', x: m.x, y: m.y - 24, text: '-' + d, color: '#b98cff', t: 0.6 });
    }
    const bloom = m.buffs.bloom;
    if (bloom && (bloom.next -= dt) <= 0) { bloom.next += 1; if (m.hp < maxHp(g, m)) healMember(g, m, bloom.v); }
    if (m.shield && (m.shield.t -= dt) <= 0) m.shield = null;
    if (calm) m.hp = Math.min(maxHp(g, m), m.hp + maxHp(g, m) * 0.04 * dt);
    m.mp = Math.min(maxMp(g, m), m.mp + mpRegen(g, m) * (calm ? 2 : 1) * dt);
    for (const kind in m.potionCd) m.potionCd[kind] = Math.max(0, m.potionCd[kind] - dt);
    if (inTown(m)) {
      m.hp = Math.min(maxHp(g, m), m.hp + maxHp(g, m) * TOWN_REGEN * dt);
      m.mp = Math.min(maxMp(g, m), m.mp + maxMp(g, m) * TOWN_REGEN * dt);
    } else if (g.autoPotion && !calm && m.hp > 0) {
      if (m.hp < maxHp(g, m) * POTIONS.hp.auto) drinkPotion(g, m, 'hp');
      if (m.mp < maxMp(g, m) * POTIONS.mp.auto) drinkPotion(g, m, 'mp');
    }
    castSkills(g, m);
    if (i === 0) stepHero(g, dt, input); else stepAlly(g, dt, m, i - 1);
  }
  // Ortak zindanın lideri: diğer oyuncular canavar yapay zekâsına "uzak üye" olarak katılır; canavarlar onları da kovalar
  const prox = g.rift?.zi && g.coopHost && g.coopProxies?.length ? g.coopProxies : null, own = g.members;
  if (prox) g.members = own.concat(prox);
  try { g.mobs.forEach(mob => stepMob(g, dt, mob)); } finally { g.members = own; }
  if (g.level < WAR_LEVEL && inWar(h.x, h.y) && !(g.rift?.den && inRift(h.x, h.y, 40))) warGate(g);
  if (g.pvpPending && ((g.pvpPending.t -= dt) <= 0 || h.down || !pvpWar(h.x, h.y))) g.pvpPending = null;
  for (const pid in g.duelSeen) if ((g.duelSeen[pid] -= dt) <= 0) delete g.duelSeen[pid];
  stepDuel(g, dt, input);
  g.members.forEach((m, i) => {
    if (!m.down && m.hp <= 0) {
      m.hp = 0; m.down = i === 0 ? 4 : 8; m.state = 'Yerde';
      m.buffs = {}; m.shield = null;
      if (i === 0) {
        stopAttack(g); cancelRecall(g);
        g.mobs.forEach(mob => { mob.aggro = null; });
      }
    }
  });
  if (g.recall > 0 && (g.recall -= dt) <= 1e-8) arriveTown(g);
  tickScrolls(g, dt);
  tickApet(g, dt);
  tickChests(g, dt);
  if (serviceAt(g) === 'merchant') ensureStock(g);
  g.fx.forEach(f => { f.t -= dt; });
  g.fx = g.fx.filter(f => f.t > 0);
}

// ---- Savaş Diyarı: otomatik PvP ----
// Ağ paketi iki tarafta savaş durumunu başlatır. Oyuncu onayı gerekmez.
const DUEL_FOE = -77, DUEL_MAX = 120, DUEL_RANGE = 2400, PVP_CONNECT_TIMEOUT = 8, DUEL_END = 5, DUEL_SILENT = 12;
const PVP_DMG = 1, DUEL_WIN = 10, DUEL_PLAY = 2, DUEL_REPEAT = 900;
const inDuel = g => !!g.duel && g.duel.phase !== 'over';
const teamHp = g => { let hp = 0, max = 0; for (const m of g.members) { max += maxHp(g, m); if (!m.down) hp += Math.max(0, m.hp); } return { hp, max }; };
const duelBanner = (g, text, color = '#ffb39c', size = 26, t = 2.6) => g.fx.push({ type: 'banner', text, color, size, t });

const samePvpParty = (g, peer) => !!g.party?.id && g.party.id === peer?.pt;

function attackPeer(g, peer) {
  const h = g.members[0];
  if (inDuel(g) || h.down || !pvpWar(h.x, h.y)) return 'Saldırmak için Savaş Diyarı’nda ayakta ve boşta olmalısın.';
  if (g.pvpPending) return 'Çatışma bağlantısı kuruluyor…';
  if (!peer || peer.pid === g.pid || !pvpWar(peer.x, peer.y) || peer.down) return 'Bu oyuncuya şu an saldırılamıyor.';
  if (samePvpParty(g, peer)) return 'Parti arkadaşına saldıramazsın.';
  if (peer.du) return 'Bu oyuncu şu an savaşıyor.';
  if (dist(peer, h) > DUEL_RANGE) return 'Biraz yaklaş, bu oyuncu çok uzakta.';
  g.pvpPending = { pid: peer.pid, t: PVP_CONNECT_TIMEOUT };
  g.out.push({ t: 'ch', to: peer.pid });
  return '';
}

function beginDuel(g, from) {
  stopAttack(g); cancelRecall(g); g.auto = false; g.pvpPending = null;
  const t = teamHp(g);
  g.duel = { pid: from.pid, name: from.name, lv: from.lv, phase: 'fight', time: 0, dealt: 0, taken: 0, out: 0, outT: 0, hpT: 0, seen: 0, budget: 4, left: 0, result: null,
    foe: { id: DUEL_FOE, pvp: true, x: from.x, y: from.y, hp: 1, max: 1, dead: 0, flash: 0, boss: 0 } };
  g.out.push({ t: 'hp', to: from.pid, hp: Math.round(t.hp), max: Math.round(t.max) });
  duelBanner(g, 'Savaş başladı · ' + from.name);
}

// Ağdan gelen düello mesajı. from: gönderenin oyuncu bilgisi (ağ katmanı kimliği bağlantıdan alır, mesajdan değil)
function pvpMessage(g, from, d) {
  if (!d || typeof d !== 'object' || d.to !== g.pid || !from || from.pid === g.pid) return;
  const h = g.members[0], du = g.duel, live = du && du.pid === from.pid && du.phase !== 'over';
  if (samePvpParty(g, from)) {
    if (live) endDuel(g, 'draw', true, false);
    if (g.pvpPending?.pid === from.pid) g.pvpPending = null;
    if (d.t === 'ch') g.out.push({ t: 'no', to: from.pid });
    return;
  }
  if (d.t === 'ch') {
    const canStart = !h.down && !inDuel(g) && (!g.pvpPending || g.pvpPending.pid === from.pid)
      && pvpWar(h.x, h.y) && pvpWar(from.x, from.y) && dist(from, h) <= DUEL_RANGE * 1.3;
    if (live || canStart) {
      if (!live) beginDuel(g, from);
      g.out.push({ t: 'ok', to: from.pid });
    } else g.out.push({ t: 'no', to: from.pid });
  } else if (d.t === 'ok') {
    if (live) return;
    if (g.pvpPending?.pid === from.pid && !inDuel(g) && !h.down && pvpWar(h.x, h.y) && pvpWar(from.x, from.y)) beginDuel(g, from);
    else g.out.push({ t: 'end', to: from.pid, r: 'draw' });
  } else if (d.t === 'no') {
    if (g.pvpPending?.pid === from.pid) { g.pvpPending = null; duelBanner(g, from.name + ' ile çatışma başlatılamadı', '#ffd9a0', 20); }
  } else if (d.t === 'hp') {
    if (live && Number.isFinite(d.hp) && Number.isFinite(d.max) && d.max > 0) { du.foe.max = Math.min(1e9, d.max); du.foe.hp = Math.max(0, Math.min(du.foe.max, d.hp)); du.seen = 0; }
  } else if (d.t === 'hit') {
    if (live && du.phase === 'fight' && !h.down && pvpWar(h.x, h.y) && pvpWar(from.x, from.y) && du.budget >= 1) { du.budget -= 1; duelHurt(g, d.d); }
  } else if (d.t === 'end') {
    if (live) endDuel(g, ['lose', 'flee', 'quit'].includes(d.r) && du.phase === 'fight' ? 'win' : 'draw', false);
  }
}

// Rakibin bildirdiği hasar kendi takımıma uygulanır: zırh ve savunma bende hesaplanır, tek mesajın tavanı toplam canın %40'ı
function duelHurt(g, amount) {
  const d = g.duel;
  if (!d || d.phase !== 'fight' || !Number.isFinite(amount) || amount <= 0) return;
  const dmg = Math.min(amount, teamHp(g).max * 0.4), alive = g.members.filter(m => !m.down);
  if (!alive.length) return;
  d.seen = 0;
  const victim = alive[0];
  hurtMember(g, victim, dmg);
  d.taken += dmg;
  g.fx.push({ type: 'burst', x: victim.x, y: victim.y - 6, t: 0.3 });
}

// Takımımın rakibe vuruşu (damageMob buraya yönlenir): hasar rakibe iletilir, ekranda tahmini can düşer
function pvpHit(g, member, foe, raw, color, size) {
  const d = g.duel;
  if (!d || d.phase !== 'fight') return;
  const crit = rollCrit(g, member);
  const dmg = Math.max(1, Math.round(raw * damageBoost(member) * PVP_DMG * (crit ? critMultiplier(g, member) : 1)));
  d.out += dmg; d.dealt += dmg;
  foe.hp = Math.max(0, foe.hp - dmg); foe.flash = HIT_FLASH;
  g.fx.push({ type: 'burst', x: foe.x, y: foe.y - 6, t: 0.3 });
  g.fx.push({ type: 'text', x: foe.x, y: foe.y - 24, text: crit ? dmg + '!' : String(dmg), color: crit ? '#ffcf3d' : color, size: crit ? size + 6 : size, t: crit ? 0.9 : 0.7 });
}

function endDuel(g, result, send, restore = true) {
  const d = g.duel;
  if (!d || d.phase === 'over') return;
  if (send) g.out.push({ t: 'end', to: d.pid, r: result === 'lose' ? 'lose' : result === 'flee' ? 'flee' : result === 'draw' ? 'draw' : 'quit' });
  d.phase = 'over'; d.result = result; d.left = DUEL_END; d.out = 0;
  g.pvpPending = null;
  stopAttack(g); g.mobs.forEach(m => { m.aggro = null; });
  const win = result === 'win' || result === 'left', lose = result === 'lose' || result === 'flee';
  let honor = 0;
  if (win) { g.pvp.w++; honor = g.duelSeen[d.pid] > 0 ? 0 : DUEL_WIN; g.duelSeen[d.pid] = DUEL_REPEAT; }
  else if (lose) { g.pvp.l++; honor = DUEL_PLAY; }
  honor = addDuelHonor(g, honor);
  d.honor = honor;
  if (restore) for (const m of g.members) {
    if (m.down) revive(g, m, 0.4);
    else m.hp = Math.max(m.hp, Math.round(maxHp(g, m) * (win ? 0.4 : 0.25)));
  }
  const text = result === 'win' ? 'Düelloyu kazandın!' : result === 'left' ? 'Rakip ayrıldı, düelloyu kazandın' : lose ? 'Düelloyu kaybettin' : 'Düello berabere bitti';
  duelBanner(g, text + (honor ? ` +${honor} onur` : ''), win ? '#ffe08a' : '#ffb39c', 28, 3.2);
}

function stepDuel(g, dt, input) {
  const d = g.duel;
  if (!d) return;
  const h = g.members[0];
  if (d.phase === 'over') { if ((d.left -= dt) <= 0) g.duel = null; return; }
  if (!pvpWar(h.x, h.y)) return endDuel(g, 'flee', true);
  d.seen += dt; d.budget = Math.min(12, d.budget + dt * 8);
  if ((d.hpT -= dt) <= 0) { d.hpT = 0.5; const t = teamHp(g); g.out.push({ t: 'hp', to: d.pid, hp: Math.round(t.hp), max: Math.round(t.max) }); }
  d.time += dt;
  if (d.out > 0 && (d.outT -= dt) <= 0) { g.out.push({ t: 'hit', to: d.pid, d: Math.round(d.out) }); d.out = 0; d.outT = 0.25; }
  if (d.time >= DUEL_MAX) return endDuel(g, 'draw', true);
  if (d.seen > DUEL_SILENT) return endDuel(g, 'left', false);
  if (h.hp <= 0 || teamHp(g).hp <= 0) return endDuel(g, 'lose', true);
  if (!(input.dx || input.dy) && !h.dest && !h.down) h.targetId = DUEL_FOE;
}

// ---- Dev: Dev Meydanı'nda bütün oyuncuların birlikte kestiği ortak boss ----
// Her turda sıradaki Dev doğar. Herkesin vurduğu hasar toplanır; toplam canı geçince Dev ölür.
// Bu tur Dev'e canının en az %0,5'i kadar vuran herkes ödül alır (tur başına bir kez).
const WB_SCHEDULE_OFFSET = 10000000, WB_HP = 600000, WB_SHARE = 0.005;
const WB_TYPES = ['kilic', 'hancer', 'yay', 'asa', 'sifaasa', 'zirh', 'deri', 'avci', 'cubbe', 'ayin', 'baslik', 'pantolon', 'bot', 'kolluk', 'yuzuk', 'kupe', 'kolye'];
const LEGEND_RARITY = 4, LEGEND_BASE = 0.01, LEGEND_SHARE = 0.02; // katılım payına göre %1 ile %3 arası

// Dünya bossları her turda sırayla çıkar (tur numarası % 7); üçü Savaş Diyarı'nda, biri çok güçlü; her biri kendi meydanında bekler.
// legends: yalnızca bu bosslardan çok düşük ihtimalle düşen Destan eşyaların türleri.
const WBOSSES = [
  { key: 'tasdev', name: 'Kadim Taş Dev', color: '#8a7a68', art: 1, arena: 0, region: 'Dev Meydanı', spikes: 6, skills: ['alan'], dmgK: 1.7, speed: 70, rate: 1.6,
    info: 'Bütün oyuncuların ortak bossu; herkesin vuruşu birleşir', legends: ['zirh', 'baslik'] },
  { key: 'kul', name: 'Kül Hakanı', color: '#c4521e', art: 8, arena: 4, region: 'Kül Tahtı', war: true, hpK: 1.3, spikes: 9, skills: ['alan', 'ofke'], dmgK: 2.1, speed: 90, rate: 1.3, reach: 170,
    info: 'Savaş Diyarı bossu: alev dalgaları yollar, öfkelenir', legends: ['kilic', 'zirh', 'yuzuk'] },
  { key: 'buz', name: 'Buz Kraliçesi', color: '#9fdcff', art: 10, arena: 1, region: 'Buz Tahtı', spikes: 7, skills: ['alan'], dmgK: 1.55, speed: 80, rate: 1.45, reach: 170,
    info: 'Uzaktan buz fırlatır, çevresine don patlaması yapar', legends: ['asa', 'kolye', 'kupe'] },
  { key: 'gece', name: 'Gece Mütevellisi', color: '#3a3a8a', art: 7, arena: 5, region: 'Karanlık Kürsü', war: true, hpK: 1.5, spikes: 10, skills: ['emme', 'alan'], dmgK: 2.3, speed: 105, rate: 1.2,
    info: 'Savaş Diyarı bossu: çok hızlıdır, vurdukça can emer', legends: ['hancer', 'yay', 'kolye'] },
  { key: 'kum', name: 'Kum Hükümdarı', color: '#d6a24a', art: 11, arena: 2, region: 'Kum Çukuru', spikes: 6, skills: ['ofke', 'alan'], dmgK: 1.6, speed: 95, rate: 1.3,
    info: 'Canı azaldıkça öfkelenir, kuyruğuyla alana vurur', legends: ['kilic', 'hancer', 'yay'] },
  { key: 'cehennem', name: 'Cehennem Efendisi', color: '#8a0f1c', art: 9, arena: 6, region: 'Cehennem Çukuru', war: true, hpK: 4, spikes: 14, skills: ['alan', 'ofke', 'zirh', 'emme'], dmgK: 4.2, speed: 100, rate: 1.0, reach: 190,
    info: 'Savaş Diyarı’nın en güçlü bossu: zırhlıdır, alana vurur, can emer ve öfkelenir', legends: ['asa', 'sifaasa', 'kupe', 'baslik'] },
  { key: 'kral', name: 'Lanetli Kral', color: '#8a52c8', art: 12, arena: 3, region: 'Lanet Salonu', spikes: 7, skills: ['emme', 'alan'], dmgK: 1.65, speed: 85, rate: 1.4,
    info: 'Vurdukça can emer, çevresine lanet dalgası yayar', legends: ['kilic', 'yuzuk', 'baslik'] }
];
const wbHp = cycle => Math.round(WB_HP * (wbDef(cycle).hpK || 1));
const WB_WINDOWS = WBOSSES.map(b => (b.war ? 12 : 30) * 60 * 1000);
const WB_ROTATION = WB_WINDOWS.reduce((sum, span) => sum + span, 0);
const WB_WINDOW_ENDS = WB_WINDOWS.map((_, i) => WB_WINDOWS.slice(0, i + 1).reduce((sum, span) => sum + span, 0));
const wbSlotAt = now => WB_WINDOW_ENDS.findIndex(end => now % WB_ROTATION < end);
const wbCycle = now => WB_SCHEDULE_OFFSET + Math.floor(now / WB_ROTATION) * WBOSSES.length + wbSlotAt(now);
const wbLeftMs = now => WB_WINDOW_ENDS[wbSlotAt(now)] - now % WB_ROTATION;
const wbIndex = cycle => {
  const slot = cycle >= WB_SCHEDULE_OFFSET ? cycle - WB_SCHEDULE_OFFSET : cycle;
  return ((slot % WBOSSES.length) + WBOSSES.length) % WBOSSES.length;
};
const wbDef = cycle => WBOSSES[wbIndex(cycle)];
const wbArena = cycle => ARENAS[wbDef(cycle).arena];
function wbStats(g, cycle) {
  const def = wbDef(cycle), b = bossStats(Math.max(5, g.level));
  return { name: def.name, color: def.color, spikes: def.spikes, skills: [...def.skills], info: def.info, art: def.art, reach: def.reach,
    hp: wbHp(cycle), dmg: Math.round(b.dmg * def.dmgK), speed: def.speed, rate: def.rate, xp: 0, size: 40 };
}
const worldMob = g => g.mobs.find(m => m.world) || null;

// ---- Eşsiz Bosslar: haritada 10 sabit yerde, her 15 dakikada sırayla biri doğar; kesene onur ve ödül verir ----
const UQ_PERIOD = 15 * 60 * 1000;
const uqCycle = now => Math.floor(now / UQ_PERIOD), uqLeftMs = now => UQ_PERIOD - (now % UQ_PERIOD);
const UNIQS = [
  { name: 'Kızıl Gözlü Börü',      region: 'Batı Ormanı',        at: [-4200, -2800], color: '#c0453a', art: 1,  skills: ['ofke'],          hpK: 2.2, dmgK: 1.6, spikes: 6,  info: 'Kızıl gözlü kadim kurt; öfkelenince çok sık vurur' },
  { name: 'Bataklık Anası',        region: 'Güney Bataklığı',    at: [-2600, 3200],  color: '#4f9a72', art: 3,  skills: ['emme'],          hpK: 2.4, dmgK: 1.5, spikes: 8,  info: 'Uzaktan vurur, can emer', reach: 170 },
  { name: 'Çığ Muhafızı',          region: 'Kuzey Karları',      at: [1800, -3300],  color: '#a9e0ff', art: 10, skills: ['alan'],          hpK: 2.6, dmgK: 1.6, spikes: 7,  info: 'Çevresine don dalgası yayar', reach: 170 },
  { name: 'Çöl Akrebi Hanı',       region: 'Doğu Çölü',          at: [4300, -1200],  color: '#d6a24a', art: 11, skills: ['ofke', 'alan'],  hpK: 2.5, dmgK: 1.7, spikes: 6,  info: 'Kuyruğuyla alana vurur' },
  { name: 'Lav Sürüngeni',        region: 'Lav Toprakları',     at: [3800, 2900],   color: '#ff6a2a', art: 8,  skills: ['alan', 'ofke'],  hpK: 2.8, dmgK: 1.9, spikes: 9,  info: 'Alev dalgaları yollar' },
  { name: 'Mantar Kralı',          region: 'Mantar Vadisi',      at: [-4800, 400],   color: '#b06ad0', art: 5,  skills: ['emme'],          hpK: 2.3, dmgK: 1.5, spikes: 10, info: 'Zehirli sporlarla can emer' },
  { name: 'Gece Gölgesi',          region: 'Lanetli Topraklar',  at: [-800, -3700],  color: '#4a4aa0', art: 7,  skills: ['emme', 'alan'],  hpK: 2.7, dmgK: 1.8, spikes: 10, info: 'Hızlıdır, vurdukça can emer', speed: 110 },
  { name: 'Kadim Taş Muhafız',     region: 'Güney Harabeleri',   at: [900, 3500],    color: '#9a8a76', art: 2,  skills: ['alan', 'zirh'],  hpK: 3.2, dmgK: 1.5, spikes: 5,  info: 'Zırhlıdır; alana ağır darbe indirir', speed: 75 },
  { name: 'Ejder Yavrusu Vahşi',   region: 'Ejder Vadisi',       at: [-3300, -600],  color: '#e0623a', art: 9,  skills: ['alan', 'ofke'],  hpK: 3.0, dmgK: 2.0, spikes: 12, info: 'Ateş soluyan genç ejder' },
  { name: 'Çağlayan Hükümdarı',    region: 'Kuzeydoğu Kayalıkları', at: [5000, -3000], color: '#4aa0d0', art: 12, skills: ['emme', 'alan'], hpK: 2.9, dmgK: 1.7, spikes: 8,  info: 'Suyla vurur ve can emer', reach: 170 }
].map(d => ({ ...d, x: TOWN.x + d.at[0] * MAPK, y: TOWN.y + d.at[1] * MAPK, r: 330 }));
const uqIndex = cycle => ((cycle % UNIQS.length) + UNIQS.length) % UNIQS.length;
const uqDef = cycle => UNIQS[uqIndex(cycle)];
function uqStats(g, def) {
  const b = bossStats(Math.max(5, g.level));
  return { name: def.name, color: def.color, spikes: def.spikes, skills: [...def.skills], info: def.info, art: def.art, reach: def.reach,
    hp: Math.round(b.hp * def.hpK), dmg: Math.round(b.dmg * def.dmgK), speed: def.speed || 90, rate: 1.3, xp: Math.round(b.xp * 6), size: 36 };
}
const uniqMob = g => g.mobs.find(m => m.uniq) || null;
// Her karede çağrılır; döngü değişince önceki eşsiz boss kaybolur, yenisi oyuncu yaklaşınca doğar (döngü başına bir kez kesilebilir).
function syncUniq(g, now) {
  const cycle = uqCycle(now), def = uqDef(cycle);
  if (!g.uq || g.uq.cycle !== cycle) { g.uq = { cycle, done: false }; g.uqNew = true; }
  let mob = uniqMob(g);
  if (mob && mob.uniq !== cycle) { g.mobs = g.mobs.filter(m => m !== mob); mob = null; }
  if (g.uq.done) { if (mob) g.mobs = g.mobs.filter(m => m !== mob); return def; }
  const d = dist(g.members[0], def);
  if (!mob && d < def.r + 900) {
    const stats = uqStats(g, def);
    g.mobs.push({ id: g.nextId++, boss: 2, uniq: cycle, lv: Math.max(5, g.level), stats, x: def.x, y: def.y, homeX: def.x, homeY: def.y, hp: stats.hp, cd: 0, slam: 5, dead: 0, aggro: null });
  } else if (mob && d > def.r + 1600) g.mobs = g.mobs.filter(m => m !== mob);
  return def;
}
function uniqFalls(g, mob) {
  g.uq = { cycle: mob.uniq, done: true };
  bossHonor(g, 'uniq', mob.x, mob.y); g.stat.uniq = (g.stat.uniq || 0) + 1;
  const gold = Math.round((400 + 60 * g.level)), gems = 1 + Math.floor(Math.random() * 2);
  g.gold += gold; g.gems += gems; g.talismans = Math.min(TALISMAN_MAX, g.talismans + 1);
  g.fx.push({ type: 'banner', text: `${mob.stats.name} yenildi: +${BOSS_HONOR.uniq} onur, +${gold} altın, +${gems} elmas`, color: '#ffd873', size: 24, t: 4 });
}

// ---- Şeref Sıralaması madalyaları: genel onur sıralamasındaki yere göre (ilk 50); her gece 00:00'da yeniden hesaplanır ----
const MEDALS = [
  { key: 'bronz', name: 'Bronz Onur Madalyası', icon: '🥉', top: 50, perks: { atkp: 1, hp: 1 } },
  { key: 'gumus', name: 'Gümüş Onur Madalyası', icon: '🥈', top: 30, perks: { def: 1.5, magp: 1 } },
  { key: 'altin', name: 'Altın Onur Madalyası', icon: '🥇', top: 15, perks: { atkp: 1.5, crit: 1 } },
  { key: 'kral',  name: 'Kral Onur Madalyası',  icon: '👑', top: 5,  perks: { atkp: 2, hp: 2, cdmg: 4, haste: 1 } }
];
const medalCount = rank => rank > 0 ? MEDALS.filter(m => rank <= m.top).length : 0;
const medalPerk = (g, key) => MEDALS.slice(0, g.medal?.n || 0).reduce((a, m) => a + (m.perks[key] || 0), 0);
const medalDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// docs: onur belgeleri; gün değişmişse sırayı yeniden hesaplar (aynı gün içinde madalya sabit kalır)
function rollMedals(g, docs, now = new Date()) {
  const day = medalDay(now);
  if (isGM(g)) return false;   // GM hesabı tüm Şeref madalyalarına sahiptir (oyun döngüsü verir)
  if (g.medal && g.medal.day === day) return false;
  const list = docs.filter(d => d.pid !== g.pid).map(d => d.honor || 0).concat([g.pvp.honor]).filter(n => n > 0).sort((a, b) => b - a);
  const rank = g.pvp.honor > 0 ? list.indexOf(g.pvp.honor) + 1 : 0;
  const n = medalCount(rank);
  const gained = n > (g.medal?.n || 0);
  g.medal = { day, n, rank };
  if (gained) g.fx.push({ type: 'banner', text: `Şeref Sıralaması: ${MEDALS[n - 1].name} kazandın!`, color: '#ffe08a', size: 24, t: 4 });
  return true;
}

// others: diğer oyuncuların bu turdaki toplam hasarı. Her karede çağrılır.
function syncWorldBoss(g, now, others = 0) {
  const cycle = wbCycle(now);
  if (!g.wb || g.wb.cycle !== cycle) g.wb = { cycle, dmg: 0 };
  let mob = worldMob(g);
  if (mob && mob.world !== cycle) { g.mobs = g.mobs.filter(m => m !== mob); mob = null; }
  const left = Math.max(0, wbHp(cycle) - others - g.wb.dmg);
  if (!left) {
    if (mob) { g.mobs = g.mobs.filter(m => m !== mob); worldBossFalls(g, mob); }
    else if (g.wb.dmg > 0 && g.wbClaimed !== cycle) claimWorldBoss(g);
    return { cycle, left: 0, dead: true };
  }
  const arena = wbArena(cycle), d = dist(g.members[0], arena);
  if (!mob && d < arena.r + 900) {
    mob = { id: g.nextId++, boss: 2, world: cycle, stats: wbStats(g, cycle), x: arena.x, y: arena.y, homeX: arena.x, homeY: arena.y, hp: left, cd: 0, slam: 5, dead: 0, aggro: null };
    g.mobs.push(mob);
  } else if (mob && d > arena.r + 1500) { g.mobs = g.mobs.filter(m => m !== mob); mob = null; }
  if (mob) { mob.hp = left; mob.stats.dmg = wbStats(g, cycle).dmg; }
  return { cycle, left, dead: false };
}

function worldBossFalls(g, mob) {
  const h = g.members[0];
  g.fx.push({ type: 'shatter', x: mob.x, y: mob.y, look: 'boss', tint: mob.stats.color, big: true, seed: nextSeed(g), t: 1.3 },
    { type: 'banner', text: mob.stats.name + ' yenildi!', color: '#ffd873', size: 28, t: 3 });
  if (h.targetId === mob.id) h.targetId = h.engagedId = null;
  claimWorldBoss(g);
}

function claimWorldBoss(g, random = Math.random) {
  if (!g.wb || g.wbClaimed === g.wb.cycle || g.wb.dmg <= 0) return null;
  g.wbClaimed = g.wb.cycle;
  const share = g.wb.dmg / wbHp(g.wb.cycle);
  if (share < WB_SHARE) {
    g.fx.push({ type: 'banner', text: `Ödül için ${wbDef(g.wb.cycle).name}’a daha çok vurmalıydın (%0,5)`, color: '#cfd8e8', size: 19, t: 3.5 });
    return { share, reward: null };
  }
  const def = wbDef(g.wb.cycle), k = 1 + Math.min(1, share * 4);
  const gold = Math.round((300 + 40 * g.level) * k), ores = 4 + Math.round(Math.min(1, share * 4) * 6);
  g.gold += gold; g.ores = Math.min(ORE_MAX, g.ores + ores); g.talismans = Math.min(TALISMAN_MAX, g.talismans + 1);
  const type = WB_TYPES[Math.floor(random() * WB_TYPES.length)];
  const item = rollLines(makeItem(g, type, rollRarity([0, 0.5, 0.42, 0.08], random), Math.max(g.level, 5), random), random);
  if (!giveLoot(g, item)) g.mail.push(item);
  g.xp += Math.round(xpNeed(g) * (g.level >= WAR_LEVEL ? 0.03 : 0.15));
  while (g.xp >= xpNeed(g)) { g.xp -= xpNeed(g); levelUp(g); }
  capXp(g);
  g.lootNote = `${def.name} ödülü: ${gold} altın, ${ores} Güç Cevheri, 1 Koruma Tılsımı ve ${itemName(item)}.`;
  g.fx.push({ type: 'banner', text: `${def.name} ödülü: +${gold} altın, ${itemName(item)}`, color: RARITIES[item.rarity].color, size: 22, t: 4 });
  // Destan eşya: yalnızca dünya bosslarından, çok düşük ihtimalle (pay büyüdükçe biraz artar)
  let legend = null;
  if (random() < LEGEND_BASE + LEGEND_SHARE * Math.min(1, share * 4)) {
    legend = rollLines(makeItem(g, def.legends[Math.floor(random() * def.legends.length)], LEGEND_RARITY, Math.max(g.level, 10), random), random, 3);
    if (!giveLoot(g, legend) && g.mail.length < MAIL_MAX) g.mail.push(legend);
    g.lootNote += ` DESTAN EŞYA DÜŞTÜ: ${itemName(legend)}!`;
    g.wbLegend = legend.type;
    g.fx.push({ type: 'banner', text: `DESTAN: ${itemName(legend)}`, color: RARITIES[LEGEND_RARITY].color, size: 30, t: 6 });
    g.fx.push({ type: 'levelup', t: 1.5 });
  }
  return { share, reward: { gold, ores, item, legend } };
}

// ---- Pazar ve takas ----
// Satışa konan eşya oyuncunun kaydında emanette durur (escrow); satılınca parası alınır, iptal edilince geri döner.
// Alırken para önce ayrılır (pending); eşya gelmezse geri verilir. Gelen eşya değerleri sınırlar içine çekilir.
const MARKET_MAX = 10, PRICE_MAX = 999999, MAIL_MAX = 20;
const inMarket = e => dist(e, MARKET) < MARKET.r;
const newPid = (random = Math.random) => Array.from({ length: 14 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)]).join('');
const isPid = v => typeof v === 'string' && /^[a-z0-9]{8,24}$/.test(v);
const isLid = v => typeof v === 'string' && /^[a-z0-9]{8,40}$/.test(v);

function listBlock(g, m, it, price) {
  if (!inMarket(g.members[0])) return 'Pazar meydanına git';
  if (!it || !m.bag.includes(it)) return 'Eşya çantada değil';
  if (it.starter) return 'Acemi eşyası satılamaz';
  if (it.exp) return 'Süreli eşya satılamaz';
  if (Object.keys(g.escrow).length >= MARKET_MAX) return `En fazla ${MARKET_MAX} eşya satışa konabilir`;
  if (!Number.isInteger(price) || price < 1 || price > PRICE_MAX) return 'Fiyat 1 ile 999.999 arasında olmalı';
  return '';
}
// Eşyayı çantadan alıp emanete koyar; listeleme kaydı (dışarıya yazılacak veri) döner
function listItem(g, m, id, price, to = null, random = Math.random) {
  const it = m.bag.find(x => x.id === id);
  if (listBlock(g, m, it, price)) return null;
  const lid = newPid(random) + Date.now().toString(36);
  m.bag = m.bag.filter(x => x !== it);
  g.escrow[lid] = { item: it, price, to: isPid(to) ? to : null };
  return { lid, item: it, price };
}
// Emanetteki eşyayı geri verir (iptal ya da yazılamadı)
function unlistItem(g, lid) {
  const e = g.escrow[lid];
  if (!e) return false;
  const owner = g.members.find(m => m.bag.length < BAG_SIZE);
  if (owner) owner.bag.push(e.item); else if (g.mail.length < MAIL_MAX) g.mail.push(e.item); else return false;
  delete g.escrow[lid];
  return true;
}
function collectSale(g, lid) {
  const e = g.escrow[lid];
  if (!e) return 0;
  g.gold += e.price; delete g.escrow[lid];
  return e.price;
}
const buyBlock = (g, price) => g.gold < price ? 'Altının yetmiyor' : Object.keys(g.pending).length >= MARKET_MAX ? 'Önce süren alışverişler bitsin' : '';
function holdPurchase(g, lid, price) {
  if (!isLid(lid) || g.pending[lid] || buyBlock(g, price)) return false;
  g.gold -= price; g.pending[lid] = price;
  return true;
}
function refundPurchase(g, lid) {
  if (!g.pending[lid]) return 0;
  const back = g.pending[lid];
  g.gold += back; delete g.pending[lid];
  return back;
}
// Başka oyuncudan gelen eşya: türü, nadirliği ve seviyesi için mümkün olan en yüksek değerlere çekilir
function netItem(g, raw) {
  const it = cleanItem(raw);
  if (!it || it.starter) return null;
  const jewel = JEWELS.includes(it.type), stats = CORE_STATS.filter(s => Object.hasOwn(raw.bonus || {}, s));
  if (jewel && stats.length !== 1) return null;
  const top = baseBonus(it.type, it.rarity, it.level, jewel ? stats[0] : null);
  it.bonus = Object.fromEntries(Object.entries(top).map(([key, v]) => [key, Math.max(0, Math.min(v, Number(it.bonus[key]) || 0))]));
  it.id = g.nextId++;
  return it;
}
function receivePurchase(g, lid, raw) {
  const paid = g.pending[lid];
  if (!paid) return null;
  const it = netItem(g, raw);
  delete g.pending[lid];
  if (!it) { g.gold += paid; return null; } // bozuk eşya: para geri
  if (!giveLoot(g, it) && g.mail.length < MAIL_MAX) g.mail.push(it);
  return it;
}
// Çantalar dolu olduğu için bekleyen eşyalar yer açılınca verilir
function deliverMail(g) {
  while (g.mail.length && g.members.some(m => m.bag.length < BAG_SIZE)) giveLoot(g, g.mail.shift());
}

// ---- Kayıt ----
// 4: çok daha büyük harita, yeni takı yuvaları, + basma, 5 skill ve karakter adı. 1, 2 ve 3 numaralı eski kayıtlar da yüklenir.
const SAVE_VERSION = 9; // 8: tek karakter, 5 sınıf ve cinsiyet; 9: sınıfa özel silah ve zırh (8 okunur, eşyalar sınıfa çevrilir)
const READABLE_SAVES = [8, 9];
const round1 = v => Math.round(v * 10) / 10;

function serialize(g) {
  const boss = g.mobs.find(m => m.boss && !m.world && !m.war && !m.uniq && !m.raid && !m.rift);
  return {
    v: SAVE_VERSION, riftProgressV: 1, heroName: g.heroName, ores: g.ores, fineOres: g.fineOres, talismans: g.talismans, level: g.level, xp: g.xp, kills: g.kills, gold: g.gold, gems: g.gems, potions: { ...g.potions }, apetAttack: !!g.apetAttack, potionSlots: { ...g.potionSlots }, zerk: Math.round(g.zerk), zerkPots: g.zerkPots,
    autoPotion: g.autoPotion, autoPoints: g.autoPoints, alphaReward: g.alphaReward, nextBoss: g.nextBoss, nextId: g.nextId, lootNote: g.lootNote || '',
    stones: { ...g.stones }, sstones: { ...g.sstones }, scrolls: { ...g.scrolls }, effects: Object.fromEntries(Object.entries(g.effects).map(([k, v]) => [k, round1(v)])),
    lucky: g.lucky, bags: [...g.bags], wardrobe: [...g.wardrobe], wardExp: { ...g.wardExp }, appearancePerks: { ...g.appearancePerks }, spirit:g.spirit ? { ...g.spirit } : null, deals: { day: g.deals.day, bought: [...g.deals.bought] }, wish: [...g.wish], wishNote: g.wishNote, visit: { ...g.visit }, wk: { ...g.wk }, dyes: [...g.dyes], banners: [...g.banners], banner: g.banner, sandik: { ...g.sandik }, buyback: g.buyback.map(e => ({ it: e.it, gold: e.gold })), gq: { ...g.gq }, modeTry: { ...g.modeTry }, wkb: { ...g.wkb }, stock: g.stock, stockLevel: g.stockLevel,
    pid: g.pid, wb: g.wb ? { cycle: g.wb.cycle, dmg: Math.round(g.wb.dmg) } : null, wbClaimed: g.wbClaimed, uq: g.uq ? { cycle: g.uq.cycle, done: g.uq.done } : null, medal: g.medal ? { day: g.medal.day, n: g.medal.n, rank: g.medal.rank } : null, gifts: g.gifts, escrow: g.escrow, pending: g.pending, mail: g.mail,
    pvp: { w: g.pvp.w, l: g.pvp.l, honor: g.pvp.honor, spent: Math.min(g.pvp.honor, g.pvp.spent || 0), wk: { ...g.pvp.wk }, mo: { ...g.pvp.mo } }, wkClaim: g.wkClaim,
    han: [...g.han], ach: { ...g.ach }, stat: { ...g.stat }, par: g.par, parGiven: g.parGiven || 0, parXp: g.parXp, petKills: { ...g.petKills }, riftKeys: g.riftKeys, towerTry: { ...g.towerTry }, guild: g.guild && { ...g.guild }, dailyDay: g.dailyDay, parena: { ...g.parena }, sn: { ...g.sn }, story: g.story, storyV: 2, streak: { ...g.streak }, seenAt: g.seenAt, book: { ...g.book }, bossBook: { ...g.bossBook }, title: g.title, lg: { ...g.lg }, lgClaim: g.lgClaim,
    quest: g.quest ? { day: g.quest.day, prog: [...g.quest.prog], claimed: [...g.quest.claimed], bonus: !!g.quest.bonus } : null, dungeonQ: [...g.dungeonQ],
    depot: g.depot, vault: g.vault, capes: [...g.capes], capeExp: { ...g.capeExp }, itemExp: { ...g.itemExp }, capeKey: g.capeKey, apets: Object.fromEntries(Object.entries(g.apets).map(([k, p]) => [k, { lv: p.lv, xp: p.xp, forge: p.forge, evo: p.evo || 0, exp: p.exp || 0 }])), apet: g.apet, friends: g.friends.map(f => ({ pid: f.pid, name: f.name })), hide: { ...g.hide }, dbags: [...g.dbags], sTitles: [...g.sTitles], sTitle: g.sTitle, clk: round1(g.clk || 0), hid: { day: g.hid.day, got: [...g.hid.got] }, mats: { ...g.mats },
    chests: g.chests.map(c => ({ x: round1(c.x), y: round1(c.y), gold: c.gold, items: c.items, stones: c.stones, ores: c.ores, boss: c.boss, age: round1(c.age) })),
    members: g.members.map(m => ({
      id: m.id, role: m.role, gender: m.gender, x: round1(m.x), y: round1(m.y), hp: round1(m.hp), mp: round1(m.mp), down: m.down > 0,
      stats: { ...m.stats }, points: m.points, spec: m.spec || null, skillUps: [...m.skillUps], gear: m.gear, bag: m.bag, look: ownedLook(g, m)
    })),
    boss: boss ? { level: boss.boss, hp: Math.ceil(boss.hp), x: round1(boss.x), y: round1(boss.y), homeX: round1(boss.homeX), homeY: round1(boss.homeY) } : null
  };
}

// Bozuk ya da elle değiştirilmiş değerler sınırlar içine çekilir
const num = (v, low, high, fallback) => Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : fallback;
const int = (v, low, high, fallback) => Math.floor(num(v, low, high, fallback));

function cleanItem(d) {
  if (!d || !Object.hasOwn(ITEM_TYPES, d.type)) return null;
  const it = { id: int(d.id, 1, 1e12, 1), type: d.type, slot: ITEM_TYPES[d.type].slot, rarity: int(d.rarity, 0, RARITIES.length - 1, 0), level: int(d.level, 1, 999, 1), plus: int(d.plus, 0, PLUS_MAX, 0), bonus: {}, lines: [] };
  for (const key of Object.keys(d.bonus || {})) if (Object.hasOwn(BONUS_NAMES, key) && Number.isFinite(d.bonus[key])) it.bonus[key] = d.bonus[key];
  if (hasDur(it)) { it.maxDur = DURABILITY[it.rarity]; it.dur = num(d.dur, 0, it.maxDur, it.maxDur); }
  if (d.starter) { it.starter = true; it.dur = it.maxDur; }
  if (d.rr > 0) it.rr = int(d.rr, 0, REROLL_MAX, 0);
  if (d.tk > 0) it.tk = Math.min(TK_MAX, Math.floor(int(d.tk, 0, TK_MAX, 0) / TK_STEP) * TK_STEP) || undefined;
  if (Array.isArray(d.sk)) { const a = skOf(it).map((_, i) => { const x = d.sk[i]; return x && POOLS[it.type].includes(x.key) && [1, 2, 3].includes(x.lv) ? { key: x.key, lv: x.lv } : null; }); if (a.some(Boolean)) it.sk = a; }
  if (typeof d.rs === 'string' && Object.hasOwn(RIFT_SETS, d.rs) && it.rarity === 5) it.rs = d.rs, it.rl = int(d.rl, 0, RIFT_MERGE_MAX, 0);
  if (Number.isFinite(d.exp) && d.exp > 0 && GLOVES[it.type]) it.exp = Math.floor(d.exp);
  for (const l of Array.isArray(d.lines) ? d.lines : []) {
    if (it.lines.length < socketsOf(it) && POOLS[it.type].includes(l?.key) && [1, 2, 3].includes(l.grade) && !it.lines.some(x => x.key === l.key)) it.lines.push({ key: l.key, grade: l.grade });
  }
  // Sınıf eşyaları ana statını taşır; eski kayıttaki eşyalara eklenir
  if (TYPE_STAT[it.type] && !(TYPE_STAT[it.type] in it.bonus)) it.bonus = baseBonus(it.type, it.rarity, it.level, null);
  { const nb = baseBonus(it.type, it.rarity, it.level, null); for (const k of ['pdef', 'mdef']) if (k in nb && !(k in it.bonus)) it.bonus[k] = nb[k]; }
  return it;
}
// Eski kayıtlarda silah ve zırh sınıfa bağlı değildi: başka sınıfın eşyası oyuncunun sınıfına çevrilir
function classItem(role, it, v = 9) {
  if (v >= 9 || !it || (it.slot !== 'weapon' && it.slot !== 'armor') || canWear({ role }, it)) return it;
  const type = forRole(it.type, role);
  it.type = type; it.bonus = baseBonus(type, it.rarity, it.level, null);
  it.lines = it.lines.filter(l => POOLS[type].includes(l.key));
  return it;
}

// Kayıt okunamazsa null döner
function restore(data, random = Math.random) {
  if (!data || !READABLE_SAVES.includes(data.v) || !Array.isArray(data.members) || !Object.hasOwn(ROLES, data.members[0]?.role)) return null;
  const g = emptyGame();
  // 4'ten önceki kayıtlar eski, küçük haritadandır: takım şehre alınır, boss yeni haritada yeniden belirir.
  // 3'ten öncekilerde görünüm eşyaları farklı biçimde tutuluyordu.
  const oldMap = data.v < 4, oldLooks = data.v < 3;
  for (const [id, attrs] of Object.entries(data.appearancePerks || {})) {
    const [slot, key, extra] = id.split(':');
    if (extra !== undefined || !appearanceItem(slot, key) || !Array.isArray(attrs)) continue;
    g.appearancePerks[id] = attrs.filter(attr => typeof attr === 'string' && Object.hasOwn(ATTRS, attr)).slice(0, LOOK_PERK_MAX);
  }
  // 5'ten önceki kayıtlar eski, 1,5 kat küçük haritadandır; 6'dan önceki kayıtlar ise 1,5 kat daha küçüktür:
  // konumlar aynı bölgede kalacak şekilde büyütülür
  const mv = data.v < 5 ? MAPK : data.v < 6 ? MAPK / 1.5 : 1;
  if (data.spirit && Number.isFinite(data.spirit.expiresAt)) {
    const now = Date.now(), expiresAt = int(data.spirit.expiresAt, 0, now + SPIRIT_MAX_LIFE, 0);
    const activeUntil = int(data.spirit.activeUntil, 0, Math.min(expiresAt, now + SPIRIT_ACTIVE), 0);
    const cooldownEnd = Math.max(now, activeUntil) + SPIRIT_COOLDOWN;
    const readyAt = int(data.spirit.readyAt, 0, cooldownEnd, 0);
    g.spirit = { expiresAt, activeUntil, readyAt:activeUntil > now ? cooldownEnd : readyAt, plus:int(data.spirit.plus,0,SPIRIT_MAX,0), equipped:data.spirit.equipped !== false, quick:data.spirit.quick === true };
  }
  g.heroName = cleanName(data.heroName);
  g.ores = int(data.ores, 0, ORE_MAX, 0);
  g.talismans = int(data.talismans, 0, TALISMAN_MAX, 0);
  g.fineOres = int(data.fineOres, 0, ORE_MAX, 0);
  g.level = int(data.level, 1, LEVEL_CAP, 1);
  g.xp = int(data.xp, 0, xpNeed(g) - 1, 0);
  g.kills = int(data.kills, 0, 1e9, 0);
  g.gold = int(data.gold, 0, 1e12, 0);
  g.gems = Number.isFinite(data.gems) ? int(data.gems, 0, 1e9, 0) : START_GEMS; // elmas alanı olmayan eski kayıtlara başlangıç elması verilir
  for (const [key, p] of Object.entries(POTION_VARIANTS)) {
    g.potions[key] = int(data.potions?.[key], 0, p.size === 'XL' ? XL_POTION.limit : POTION_MAX, 0);
  }
  g.potionSlots = {};
  for (const kind of ['hp', 'mp']) {
    const key = data.potionSlots?.[kind];
    if (Object.hasOwn(POTION_VARIANTS, key) && POTION_VARIANTS[key].kind === kind) g.potionSlots[kind] = key;
  }
  g.autoPotion = data.autoPotion !== false;
  g.zerk = int(data.zerk, 0, ZERK_MAX, 0); g.zerkPots = int(data.zerkPots, 0, POTION_MAX, 0); g.zerkT = 0;
  g.alphaReward = int(data.alphaReward, 0, 2, 0);
  g.nextBoss = int(data.nextBoss, 1, 1000, g.level);
  g.lootNote = typeof data.lootNote === 'string' ? data.lootNote.slice(0, 200) : '';
  for (const key in ATTRS) for (const grade of [1, 2, 3]) {
    const count = int(data.stones?.[stoneId(key, grade)], 0, STONE_MAX, 0);
    if (count) g.stones[stoneId(key, grade)] = count;
  }
  for (const key in ATTRS) for (const lv of [1, 2, 3]) { const n = int(data.sstones?.[sockId(key, lv)], 0, SOCK_MAX, 0); if (n) g.sstones[sockId(key, lv)] = n; }
  for (const key in SCROLLS) {
    g.scrolls[key] = int(data.scrolls?.[key], 0, SCROLL_MAX, 0);
    const left = SCROLLS[key].minutes ? num(data.effects?.[key], 0, SCROLL_TIME_CAP, 0) : 0;
    if (left) g.effects[key] = left;
  }
  g.lucky = data.lucky === true;
  if (isPid(data.pid)) g.pid = data.pid;
  if (data.wb && Number.isInteger(data.wb.cycle)) g.wb = { cycle: data.wb.cycle, dmg: num(data.wb.dmg, 0, wbHp(data.wb.cycle), 0) };
  g.wbClaimed = Number.isInteger(data.wbClaimed) ? data.wbClaimed : -1;
  g.uq = data.uq && Number.isInteger(data.uq.cycle) ? { cycle: data.uq.cycle, done: data.uq.done === true } : null;
  g.medal = data.medal && typeof data.medal.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(data.medal.day) ? { day: data.medal.day, n: int(data.medal.n, 0, MEDALS.length, 0), rank: int(data.medal.rank, 0, 1e6, 0) } : null;
  g.gifts = (Array.isArray(data.gifts) ? data.gifts : []).filter(x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(x)).slice(-1000);
  g.pvp = { w: int(data.pvp?.w, 0, 1e6, 0), l: int(data.pvp?.l, 0, 1e6, 0), honor: int(data.pvp?.honor, 0, 1e9, 0), spent: 0 };
  g.pvp.spent = Math.min(g.pvp.honor, int(data.pvp?.spent, 0, 1e9, 0));
  { const w = data.pvp?.wk || {}; g.pvp.wk = { key: isWeekKey(w.key) ? w.key : weekKey(), n: int(w.n, 0, 1e6, 0), pk: isWeekKey(w.pk) ? w.pk : '', pn: int(w.pn, 0, 1e6, 0) }; rollWeek(g); }
  { const w = data.pvp?.mo || {}; g.pvp.mo = { key: isMonthKey(w.key) ? w.key : monthKey(), n: int(w.n, 0, 1e6, 0), pk: isMonthKey(w.pk) ? w.pk : '', pn: int(w.pn, 0, 1e6, 0) }; rollMonth(g); }
  g.wkClaim = isWeekKey(data.wkClaim) ? data.wkClaim : prevWeekKey();
  g.ach = Object.fromEntries(ACH.filter(a => data.ach?.[a.key] === true).map(a => [a.key, true]));
  g.dungeonQ = DUNGEON_QUESTS.map((_,i)=>data.dungeonQ?.[i]===true);
  g.par = int(data.par, 0, PAR_MAX, 0); g.parXp = g.par >= PAR_MAX ? 0 : int(data.parXp, 0, parNeed(g.par) - 1, 0);
  g.petKills = {}; for (const k of Object.keys(PETS)) if (Number.isFinite(data.petKills?.[k])) g.petKills[k] = Math.max(0, Math.min(1e6, Math.floor(data.petKills[k])));
  BOND = g.petKills;
  g.clk = num(data.clk, 0, 1e9, DAY_LEN * 0.2);
  g.hid = { day: typeof data.hid?.day === 'string' ? data.hid.day.slice(0, 10) : '', got: Array.isArray(data.hid?.got) ? data.hid.got.filter(i => Number.isInteger(i) && i >= 0 && i < HIDDEN_SPOTS.length).slice(0, 64) : [] };
  g.mats = { ot: int(data.mats?.ot, 0, 999, 0), cevher: int(data.mats?.cevher, 0, 999, 0), kristal: int(data.mats?.kristal, 0, 999, 0) }; g.nodeT = {};
  g.bags = BAG_ORDER.filter((k, i) => Array.isArray(data.bags) && data.bags.includes(k) && BAG_ORDER.slice(0, i).every(q => data.bags.includes(q)));
  BAG_SIZE = BAG_BASE + bagPlusOf(g);
  g.stat = { bosses: int(data.stat?.bosses, 0, 1e9, 0), war: int(data.stat?.war, 0, 1e9, 0), world: int(data.stat?.world, 0, 1e9, 0), questAll: int(data.stat?.questAll, 0, 1e6, 0), rift: int(data.stat?.rift, 0, 1e6, 0) };
  g.riftKeys = int(data.riftKeys, 0, RIFT_KEY_MAX, 1); g.rift = null;
  { const gd = data.guild; g.guild = gd && typeof gd.id === 'string' && guildNameOk(gd.name) ? { id: gd.id.slice(0, 30), tag: guildTagOk(gd.tag) ? gd.tag : '??', name: String(gd.name).trim(), lv: int(gd.lv, 0, 10, 0), pts: int(gd.pts, 0, 1e9, 0), al: int(gd.al, 0, 2, 0) } : null; }
  g.dailyDay = typeof data.dailyDay === 'string' ? data.dailyDay.slice(0, 10) : '';
  { const q = data.parena || {}; g.parena = { day: typeof q.day === 'string' ? q.day.slice(0, 10) : '', stage: int(q.stage, 0, PARENA_STAGES, 0), tries: int(q.tries, 0, PARENA_TRIES, 0) }; }
  g.sn = { id: int(data.sn?.id, -1, 9999, -1), pts: num(data.sn?.pts, 0, 1e7, 0), claimed: int(data.sn?.claimed, 0, SEASON_STEPS.length, 0) };
  g.story = int((Number(data.story) || 0) + (data.storyV === 2 ? 0 : STORY_PRE), 0, STORY.length, 0);
  g.han = Array.isArray(data.han) ? [...new Set(data.han.filter(i => Number.isInteger(i) && i >= 0 && i < HAN_QUESTS.length))].sort((a, b) => a - b) : Array.from({ length: int(data.han, 0, HAN_QUESTS.length, 0) }, (_, i) => i);
  g.towerTry = { day: typeof data.towerTry?.day === 'string' ? data.towerTry.day.slice(0, 10) : '', n: int(data.towerTry?.n, 0, 99, 0) };
  g.stat.forgeClears = int(data.stat?.forgeClears, 0, 1e6, 0); g.stat.frostClears = int(data.stat?.frostClears, 0, 1e6, 0);
  g.stat.denClears = int(data.stat?.denClears, 0, 1e6, 0);
  g.stat.denBest = g.stat.denClears ? int(data.stat?.denBest, 1, DEN_TIME, DEN_TIME) : 0;
  g.stat.denMaster = int(data.stat?.denMaster, 0, 1e6, 0);
  g.stat.denMasterBest = g.stat.denMaster ? int(data.stat?.denMasterBest, 1, DEN_TIME, DEN_TIME) : 0;
  g.stat.denHelmLevel = g.stat.denMaster ? int(data.stat?.denHelmLevel, 1, 999, g.level) : 0;
  g.stat.denHelmClaimed = !!g.stat.denMaster && data.stat?.denHelmClaimed === true;
  g.stat.raidClaim = int(data.stat?.raidClaim, 0, 1e9, 0);
  g.stat.flagClaim = int(data.stat?.flagClaim, -1, 1e9, -1);
  g.stat.riftBest = int(data.stat?.riftBest, 0, 5, 0); g.stat.riftSet = int(data.stat?.riftSet, 0, 1e6, 0); g.stat.towerBest = int(data.stat?.towerBest, 0, 9999, 0); g.stat.hizBest = int(data.stat?.hizBest, 0, 9999, 0); g.stat.rushBest = int(data.stat?.rushBest, 0, 9999, 0); g.stat.wkBoss = int(data.stat?.wkBoss, 0, 9999, 0); g.stat.rare = int(data.stat?.rare, 0, 1e6, 0); g.stat.uniq = int(data.stat?.uniq, 0, 1e6, 0); g.stat.daily = int(data.stat?.daily, 0, 1e6, 0);
  if (data.riftProgressV !== 1 && g.stat.riftBest > 0 && g.stat.riftBest < RIFT_TIERS.length && g.riftKeys === 0) {
    addRiftKey(g, 1);
  }
  { const sk = data.streak || {}; g.streak = { day: /^\d{4}-\d\d-\d\d$/.test(sk.day) ? sk.day : '', n: int(sk.n, 0, 999, 0) }; }
  g.seenAt = Number.isFinite(data.seenAt) && data.seenAt > 0 ? Math.floor(data.seenAt) : 0;
  g.book = {}; for (const k of Object.keys(KINDS)) if (Number.isFinite(data.book?.[k])) g.book[k] = Math.max(0, Math.min(1e6, Math.floor(data.book[k])));
  g.bossBook = {}; if (data.bossBook && typeof data.bossBook === 'object') for (const k of Object.keys(data.bossBook).slice(0, 400)) if (data.bossBook[k] === true && k.length <= 60) g.bossBook[k] = true;
  g.title = typeof data.title === 'string' && TITLES.some(t => t.key === data.title) ? data.title : '';
  { const w = data.lg || {}; g.lg = { key: isWeekKey(w.key) ? w.key : weekKey(), n: int(w.n, 0, 1e6, 0), pk: isWeekKey(w.pk) ? w.pk : '', pn: int(w.pn, 0, 1e6, 0) }; rollLeague(g); }
  g.lgClaim = isWeekKey(data.lgClaim) ? data.lgClaim : prevWeekKey();
  { const q = data.quest;
    g.quest = q && typeof q.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.day) && Array.isArray(q.prog) && Array.isArray(q.claimed)
      ? { day: q.day, prog: QUESTS.map((d, i) => int(q.prog[i], 0, d.need, 0)), claimed: QUESTS.map((d, i) => q.claimed[i] === true), bonus: q.bonus === true } : null; }
  const pairs = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).slice(0, MARKET_MAX * 2) : [];
  for (const [lid, e] of pairs(data.escrow)) { const it = cleanItem(e?.item); if (isLid(lid) && it) g.escrow[lid] = { item: it, price: int(e.price, 1, PRICE_MAX, 1), to: isPid(e.to) ? e.to : null }; }
  for (const [lid, price] of pairs(data.pending)) if (isLid(lid)) g.pending[lid] = int(price, 1, PRICE_MAX, 1);
  const list = v => Array.isArray(v) ? v : [];
  const owned = oldLooks ? list(data.outfits).map(key => 'outfit:' + key) : list(data.wardrobe);
  g.wardrobe = Object.entries(COSMETICS).flatMap(([slot, c]) => Object.keys(c.items).map(key => slot + ':' + key)).filter(id => owned.includes(id));
  // Süre kaydı olmayan (eski) görünümlere 30 gün verilir; süresi dolanlar atılır
  const exps = data.wardExp && typeof data.wardExp === 'object' && !Array.isArray(data.wardExp) ? data.wardExp : {}, t0 = Date.now();
  for (const id of g.wardrobe) g.wardExp[id] = Object.hasOwn(exps, id) && Number.isFinite(exps[id]) ? Math.max(0, Math.min(t0 + COSMETIC_MS * 2, Math.floor(exps[id]))) : t0 + COSMETIC_MS;
  g.wardrobe = g.wardrobe.filter(id => g.wardExp[id] === 0 || g.wardExp[id] > t0);
  for (const id of Object.keys(g.wardExp)) if (!g.wardrobe.includes(id)) delete g.wardExp[id];
  { const dl = data.deals; g.deals = dl && typeof dl.day === 'string' && Array.isArray(dl.bought) ? { day: dl.day.slice(0, 10), bought: dl.bought.filter(x => typeof x === 'string').slice(0, 10) } : { day: '', bought: [] };
    { const q = data.gq; g.gq = { k: q && Number.isFinite(q.k) ? Math.max(0, Math.min(1e6, Math.floor(q.k))) : 0, b: q && Number.isFinite(q.b) ? Math.max(0, Math.min(1e5, Math.floor(q.b))) : 0 }; }
    { const mt = data.modeTry; g.modeTry = { day: mt && typeof mt.day === 'string' ? mt.day.slice(0, 10) : '', hiz: mt ? int(mt.hiz, 0, 99, 0) : 0, rush: mt ? int(mt.rush, 0, 99, 0) : 0 };
      const wb = data.wkb; g.wkb = { wk: wb && typeof wb.wk === 'string' ? wb.wk.slice(0, 10) : '', hp: wb && Number.isFinite(wb.hp) ? Math.max(0, Math.min(1, wb.hp)) : 1, tries: wb ? int(wb.tries, 0, 99, 0) : 0, done: !!(wb && wb.done) }; }
    g.wish = (Array.isArray(data.wish) ? data.wish : []).filter((x, i, a) => typeof x === 'string' && allCosmeticIds().includes(x) && a.indexOf(x) === i).slice(0, WISH_MAX);
    g.wishNote = typeof data.wishNote === 'string' ? data.wishNote.slice(0, 10) : '';
    const vs = data.visit; g.visit = { day: vs && typeof vs.day === 'string' ? vs.day.slice(0, 10) : '', n: vs && Number.isFinite(vs.n) ? Math.max(0, Math.min(9999, Math.floor(vs.n))) : 0 };
    const wk = data.wk; g.wk = { key: wk && typeof wk.key === 'string' ? wk.key.slice(0, 10) : '', bought: !!(wk && wk.bought) };
    g.dyes = (Array.isArray(data.dyes) ? data.dyes : []).filter((k, i, a) => Object.hasOwn(DYES, k) && a.indexOf(k) === i);
    g.banners = (Array.isArray(data.banners) ? data.banners : []).filter((k, i, a) => Object.hasOwn(BANNERS, k) && a.indexOf(k) === i);
    g.banner = typeof data.banner === 'string' && g.banners.includes(data.banner) ? data.banner : null;
    const sk = data.sandik; g.sandik = { n: sk && Number.isFinite(sk.n) ? Math.max(0, Math.min(1e6, Math.floor(sk.n))) : 0, last: sk && typeof sk.last === 'string' ? sk.last.slice(0, 60) : '' };
    g.buyback = (Array.isArray(data.buyback) ? data.buyback : []).map(e => { const it = e && cleanItem(e.it); return it && Number.isFinite(e.gold) ? { it, gold: Math.max(1, Math.min(1e9, Math.floor(e.gold))) } : null; }).filter(Boolean).slice(0, BUYBACK_MAX); }
  // Eski tezgah eski oranlarla dolduğu için yenilenir
  g.stock = oldMap ? [] : list(data.stock).map(cleanItem).filter(Boolean).slice(0, STOCK_SIZE);
  g.stockLevel = oldMap ? 0 : int(data.stockLevel, 0, 999, 0);
  let highest = Math.max(0, ...g.stock.map(it => it.id));
  for (const d of data.members.slice(0, MAX_PARTY)) {
    const isHero = !g.members.length;
    if (!d || !Object.hasOwn(ROLES, d.role)) continue;
    const m = makeMember(g, d.role, SPAWN.x, SPAWN.y, d.gender === 'f' ? 'f' : 'm');
    if (isHero) Object.assign(m, heroState());
    m.id = int(d.id, 1, 1e12, m.id);
    STATS.forEach(s => { m.stats[s.key] = int(d.stats?.[s.key], 0, 9999, 0); });
    m.points = int(d.points, 0, 9999, 0);
    // Eski kayıtlarda 4 skill vardı; yeni 7. seviye skilli listenin başına eklendi
    const ups = data.v < 4 ? [0, ...list(d.skillUps).slice(0, 4)] : list(d.skillUps);
    m.spec = typeof d.spec === 'string' && (SPECS[m.role] || []).some(x => x.key === d.spec) ? d.spec : null;
    m.skillUps = SKILL_UNLOCKS.map((_, i) => int(ups[i], 0, SKILL_MAX_RANK - 1, 0));
    if (skillPointsLeft(g, m) < 0) refundSkills(m);
    // Eskiden tek yüzük yuvası vardı
    const wore = data.v < 4 ? { ...d.gear, ring1: d.gear?.ring } : d.gear;
    for (const slot in SLOTS) {
      const it = classItem(m.role, cleanItem(wore?.[slot]), data.v);
      m.gear[slot] = it && it.slot === SLOT_KIND[slot] && canWear(m, it) ? it : null;
    }
    m.bag = (Array.isArray(d.bag) ? d.bag : []).map(cleanItem).map(it => classItem(m.role, it, data.v)).filter(Boolean).slice(0, BAG_SIZE);
    const worn = oldLooks ? { outfit: d.outfit } : d.look;
    for (const slot in COSMETICS) m.look[slot] = typeof worn?.[slot] === 'string' && owns(g, slot, worn[slot]) ? worn[slot] : null;
    m.look.dye = typeof worn?.dye === 'string' && g.dyes.includes(worn.dye) ? worn.dye : null;
    m.look.skin = Number.isInteger(worn?.skin) && worn.skin >= 0 && worn.skin < SKIN_TONES.length ? worn.skin : null;
    m.look.hair = Number.isInteger(worn?.hair) && worn.hair >= 0 && worn.hair < HAIR_TONES.length ? worn.hair : null;
    // Yerdeyken kaydedilen üye tam canla ayağa kalkar
    const fallen = d.down || !(d.hp > 0);
    if (oldMap) { if (!isHero) Object.assign(m, formationSlot(g.members[0], g.members.length - 1)); }
    else if (!fallen) { m.x = num(d.x * mv, 20, WORLD.w - 20, SPAWN.x); m.y = num(d.y * mv, 20, WORLD.h - 20, SPAWN.y); }
    else if (!isHero) { m.x = g.members[0].x; m.y = g.members[0].y; }
    m.hp = fallen ? maxHp(g, m) : num(d.hp, 1, maxHp(g, m), maxHp(g, m));
    m.mp = num(d.mp, 0, maxMp(g, m), maxMp(g, m));
    m.holdX = m.x; m.holdY = m.y;
    highest = Math.max(highest, m.id, ...[...Object.values(m.gear), ...m.bag].filter(Boolean).map(it => it.id));
    g.members.push(m);
  }
  if (!g.members.length) return null;
  g.parGiven = int(data.parGiven, 0, PAR_MAX, 0);
  rewardPar(g);   // eski kayıtlarda geçmiş Destan seviyelerinin puanları bir kez verilir
  g.sTitles = STORE_TITLE_ORDER.filter(k => Array.isArray(data.sTitles) && data.sTitles.includes(k));
  g.sTitle = g.sTitles.includes(data.sTitle) ? data.sTitle : '';
  g.itemExp = {};
  if (data.itemExp && typeof data.itemExp === 'object') for (const id of Object.keys(data.itemExp)) { const [t, k] = id.split(':'), n = Number(data.itemExp[id]); if (Number.isFinite(n) && n > 0 && (t === 'dye' && g.dyes.includes(k) || t === 'banner' && g.banners.includes(k) || t === 'title' && g.sTitles.includes(k))) g.itemExp[id] = n; }
  g.dbags = DEPOT_ORDER.filter((k, i) => Array.isArray(data.dbags) && data.dbags.includes(k) && DEPOT_ORDER.slice(0, i).every(q => data.dbags.includes(q)));
  g.apets = {};
  if (data.apets && typeof data.apets === 'object') for (const k of APET_ORDER) { const old = Object.keys(APET_OLD).find(o => APET_OLD[o] === k), v = data.apets[k] || (old && data.apets[old]); if (v && typeof v === 'object') { const lv = int(v.lv, 1, APET_MAX, 1); g.apets[k] = { lv, xp: lv >= APET_MAX ? 0 : int(v.xp, 0, apetNeed(lv) - 1, 0), forge: Math.min(Math.floor(lv / 10), int(v.forge, 0, APET_FORGE_MAX, 0)), evo: Math.min(APET_EVO.filter(e => lv >= e.lv).length, int(v.evo, 0, APET_EVO.length, 0)) }; if (Number.isFinite(Number(v.exp)) && Number(v.exp) > 0) g.apets[k].exp = Number(v.exp); } }
  const wantA = APET_OLD[data.apet] || data.apet; g.apet = isAPet(wantA) && g.apets[wantA] ? wantA : null; g.ap = null; g.apetAttack = data.apetAttack === true;
  g.capes = Array.isArray(data.capes) ? [...new Set(data.capes.filter(isCape))] : [];
  g.capeExp = {}; if (data.capeExp && typeof data.capeExp === 'object') for (const k of g.capes) { const t = Number(data.capeExp[k]); if (Number.isFinite(t) && t > 0) g.capeExp[k] = t; }
  g.capeKey = isCape(data.capeKey) && g.capes.includes(data.capeKey) ? data.capeKey : null;
  if (data.cape === true && !g.capes.includes('altin')) { g.capes.push('altin'); if (data.capeOn !== false) g.capeKey = 'altin'; }   // eski kayıt: tek Altın Pelerin
  g.friends = [];
  if (Array.isArray(data.friends)) for (const f of data.friends) { if (g.friends.length < 50 && f && isPid(f.pid) && typeof f.name === 'string' && !g.friends.some(x => x.pid === f.pid)) g.friends.push({ pid: f.pid, name: f.name.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 24) || 'Oyuncu' }); }
  g.hide = {};
  if (data.hideLook === true) for (const k of HIDE_KEYS) g.hide[k] = true;
  else if (data.hide && typeof data.hide === 'object') for (const k of HIDE_KEYS) if (data.hide[k] === true) g.hide[k] = true;
  g.vault = Number.isFinite(data.vault) && data.vault > 0 ? Math.floor(data.vault) : 0;
  g.depot = (Array.isArray(data.depot) ? data.depot : []).map(cleanItem).map(it => classItem(g.members[0].role, it, data.v)).filter(Boolean).slice(0, depotSize(g));
  highest = Math.max(highest, ...g.depot.map(it => it.id));
  g.mail = (Array.isArray(data.mail) ? data.mail : []).map(cleanItem).map(it => classItem(g.members[0].role, it, data.v)).filter(Boolean).slice(0, MAIL_MAX);
  if (g.stock.some(it => (it.slot === 'weapon' || it.slot === 'armor') && !canWear(g.members[0], it))) { g.stock = []; g.stockLevel = 0; }
  for (const d of (Array.isArray(data.chests) ? data.chests : []).slice(0, CHEST_MAX)) {
    if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) continue;
    const stones = (Array.isArray(d.stones) ? d.stones : []).filter(t => Array.isArray(t) && Object.hasOwn(ATTRS, t[0]) && [1, 2, 3].includes(t[1])).slice(0, 8).map(t => [t[0], t[1]]);
    const items = (Array.isArray(d.items) ? d.items : []).map(cleanItem).filter(Boolean).slice(0, 8);
    g.chests.push({ id: g.chestId++, x: num(d.x * (data.v < 6 ? mv : 1), 0, WORLD.w, 0), y: num(d.y * (data.v < 6 ? mv : 1), 0, WORLD.h, 0), gold: int(d.gold, 0, 1e9, 0), items, stones, ores: int(d.ores, 0, 999, 0), boss: d.boss === true, age: num(d.age, 0, CHEST_TTL_BOSS, 0) });
  }
  highest = Math.max(highest, ...g.mail.map(it => it.id), ...Object.values(g.escrow).map(e => e.item.id));
  g.nextId = Math.max(int(data.nextId, 1, 1e12, 1), highest + 1, g.nextId);
  g.autoPoints = data.autoPoints === true;
  fillMobs(g, random);
  const b = data.boss;
  if (b && Number.isInteger(b.level) && b.level >= 1 && b.level <= 1000) {
    spawnBoss(g, b.level, random);
    const boss = g.mobs[g.mobs.length - 1];
    boss.hp = num(b.hp, 1, boss.stats.hp, boss.stats.hp);
    if (!oldMap) for (const [key, size] of [['x', WORLD.w], ['y', WORLD.h], ['homeX', WORLD.w], ['homeY', WORLD.h]]) boss[key] = num(b[key] * mv, 20, size - 20, boss[key]);
  }
  expireRented(g);
  g.fx = [];
  if (oldMap) g.movedHome = true; // ekranda bir kez bildirmek için
  return g;
}

// İki kayıttan hangisi alınmalı? a bu cihazdaki, b buluttaki
function newerSave(a, b) {
  if (!a || !b) return a || b || null;
  if (a.saveId === b.saveId) {
    // Aynı oyunun iki kopyası: daha çok ilerlemiş olan, eşitse daha yeni olan
    if (a.game.kills !== b.game.kills) return a.game.kills > b.game.kills ? a : b;
  } else if (a.orphan) return b; // buluta ulaşılamadan açılan boş oyun, eski kaydı ezmesin
  return b.savedAt > a.savedAt ? b : a;
}
