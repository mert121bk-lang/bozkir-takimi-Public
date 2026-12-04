// Bozkır Takımı · 3D çizim katmanı (deneme)
// Oyunun mantığı (sim.js) aynen çalışır; burada yalnızca dünyayı three.js ile 3D çizeriz.
// Koordinat: oyundaki x -> X, oyundaki y (güney aşağı) -> Z. Yükseklik yalnız görüntüdür.
(() => {
'use strict';
const Q = new URLSearchParams(location.search);
const MOBILE = matchMedia('(pointer:coarse)').matches || Q.has('mobil');
const ROLE = ROLES[Q.get('sinif')] ? Q.get('sinif') : 'savasci';
const game = createGame(Math.random, ROLE, Q.get('cins') === 'k' ? 'f' : 'm');
window.testGame = game;
const decor = buildDecor();
const col = c => new THREE.Color(c).convertSRGBToLinear();
const rgbCol = s => col(`rgb(${s})`);
const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- gürültü ve yükseklik ----------
const vn = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.03, y * 2.03) * 0.28 + vn(x * 4.1, y * 4.1) * 0.17;
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function flatness(x, y) {
  let f = sstep(TOWN.r + 120, TOWN.r + 520, Math.hypot(x - TOWN.x, y - TOWN.y));
  f = Math.min(f, sstep(90, 260, Math.min(Math.abs(x - TOWN.x), Math.abs(y - TOWN.y))));
  for (const a of ARENAS) f = Math.min(f, sstep(a.r + 60, a.r + 320, Math.hypot(x - a.x, y - a.y)));
  f = Math.min(f, sstep(WAR_PLAZA.r + 60, WAR_PLAZA.r + 300, Math.hypot(x - WAR_PLAZA.x, y - WAR_PLAZA.y)));
  return f;
}
function H(x, y) {
  const f = flatness(x, y);
  if (f <= 0) return 0;
  const big = fbm(x / 1500, y / 1500), small = fbm(x / 300 + 40, y / 300 - 17);
  return f * ((big - 0.45) * 150 + (small - 0.5) * 22);
}

// ---------- çizici ----------
const renderer = new THREE.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('sahne').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 8, 7000);
const FOG_NEAR = 1100, FOG_FAR = 3300;
scene.fog = new THREE.Fog(0xb9c7cf, FOG_NEAR, FOG_FAR);

// gökyüzü: tepeden ufka renk geçişi, ufuk rengi sis rengine eşit
const skyU = { top: { value: col('#4f7fb5') }, hor: { value: new THREE.Color(0xb9c7cf) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 p; void main(){ float h = clamp(normalize(p).y*1.6+.05,0.,1.); gl_FragColor = vec4(mix(hor, top, pow(h,.7)),1.); }'
}));
sky.renderOrder = -1; scene.add(sky);

const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x4a4030, 0.62); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 1.75);
sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -650, right: 650, top: 650, bottom: -650, near: 50, far: 3000 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.55, 1, -0.38).normalize();

// ---------- zemin ----------
// Biyom renkleri yumuşak geçişlerle tepe noktalarına boyanır; üstüne dünyaya sabit ince bir doku döşenir.
const MEADOW = '104,136,64';
const FLOOR_COL = {};
const tmpC = new THREE.Color();
function biomeRgb(x, y) {
  const b = biomeAt(x, y, 0.92);
  if (b === 'meadow') return MEADOW;
  if (b === 'snow') return '206,219,232';
  if (b === 'forest') return '58,86,48';
  return BIOMES[b].rgb;
}
function groundColor(x, y, out) {
  let r = 0, g = 0, b = 0;
  for (const [dx, dy] of [[0, 0], [150, 40], [-140, -60], [50, -150], [-60, 140]]) {
    const c = FLOOR_COL[biomeRgb(x + dx, y + dy)] ||= rgbCol(biomeRgb(x + dx, y + dy));
    r += c.r; g += c.g; b += c.b;
  }
  out.setRGB(r / 5, g / 5, b / 5);
  const n = 0.86 + fbm(x / 210, y / 210) * 0.3;
  out.multiplyScalar(n);
  const dt = Math.hypot(x - TOWN.x, y - TOWN.y);
  if (dt < TOWN.r + 10) out.lerp(PAVE, sstep(TOWN.r + 10, TOWN.r - 30, dt) * 0.92);
  else {
    const road = Math.min(Math.abs(x - TOWN.x), Math.abs(y - TOWN.y));
    out.lerp(ROAD, sstep(95, 55, road) * 0.85);
  }
  for (let i = 0; i < ARENAS.length; i++) {
    const a = ARENAS[i], d = Math.hypot(x - a.x, y - a.y);
    if (d < a.r + 40) out.lerp(ARENA_COL[i] ||= col(ARENA_THEMES[i]?.floor || '#6a5a58'), sstep(a.r + 40, a.r - 20, d) * 0.9);
  }
  const dw = Math.hypot(x - WAR_PLAZA.x, y - WAR_PLAZA.y);
  if (dw < WAR_PLAZA.r + 40) out.lerp(WAR_COL, sstep(WAR_PLAZA.r + 40, WAR_PLAZA.r - 20, dw) * 0.9);
  return out;
}
const PAVE = col('#a39785'), ROAD = col('#9c8463'), WAR_COL = col('#6d5a50'), ARENA_COL = [];
function noiseTexture(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = fn(i % size, Math.floor(i / size)); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4; return t;
}
// döşemeye yakın, tekrar ettiği belli olmayan çimen/toprak dokusu
const DETAIL = noiseTexture(256, (x, y) => {
  const p = (u, v, s) => vn(u / s + 3, v / s + 7);
  const w = (u, v, s, k) => (p(u, v, s) + p((u + 256 / k) % 256, v, s) * 0) ;
  const v = p(x, y, 32) * 0.4 + p(x, y, 8) * 0.35 + p(x, y, 2.2) * 0.25 + w(x, y, 64, 1) * 0;
  return 190 + (v - 0.5) * 120;
});
const PATCH = 5600, SEG = MOBILE ? 120 : 170;
const groundGeo = new THREE.PlaneGeometry(PATCH, PATCH, SEG, SEG);
groundGeo.rotateX(-Math.PI / 2);
groundGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(groundGeo.attributes.position.count * 3), 3));
const BASE_XZ = Float32Array.from(groundGeo.attributes.position.array);
const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ vertexColors: true, map: DETAIL }));
ground.receiveShadow = true; scene.add(ground);
let patchAt = null;
function buildGround(cx, cy) {
  patchAt = { x: cx, y: cy };
  const pos = groundGeo.attributes.position, colA = groundGeo.attributes.color, uv = groundGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = cx + BASE_XZ[i * 3], y = cy + BASE_XZ[i * 3 + 2];
    pos.setXYZ(i, x, H(x, y), y);
    groundColor(x, y, tmpC); colA.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    uv.setXY(i, x / 230, y / 230);
  }
  pos.needsUpdate = colA.needsUpdate = uv.needsUpdate = true;
  groundGeo.computeVertexNormals(); groundGeo.computeBoundingSphere();
}

// ---------- süsler (ağaç, kaya, çalı ...) ----------
// Her tür, renkleri tepe noktalarına işlenmiş tek bir düşük poligonlu modeldir ve InstancedMesh ile çoğaltılır.
const BGU = THREE.BufferGeometryUtils;
function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const c = col(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const shade = 0.9 + hash(i * 0.37, n) * 0.2;   // yüzlere hafif renk oynaması
    a[i * 3] = c.r * shade; a[i * 3 + 1] = c.g * shade; a[i * 3 + 2] = c.b * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.computeVertexNormals();
  return g;
}
const merge = list => { const g = BGU.mergeBufferGeometries(list); g.computeBoundingSphere(); return g; };
const Cyl = (rt, rb, h, s = 7) => new THREE.CylinderGeometry(rt, rb, h, s, 1);
const Cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s, 1);
const Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const Dode = r => new THREE.DodecahedronGeometry(r, 0);
const Box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const Sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const BARK = '#5c4330';
const ARCH = {
  pine: () => merge([part(Cyl(3, 5, 26), BARK, { y: 13 }), part(Cone(30, 46), '#2f5a36', { y: 44 }), part(Cone(24, 40), '#356640', { y: 66 }), part(Cone(15, 32), '#3c7046', { y: 88 })]),
  snowpine: () => merge([part(Cyl(3, 5, 26), BARK, { y: 13 }), part(Cone(30, 46), '#3d5e52', { y: 44 }), part(Cone(24, 40), '#dfe9ef', { y: 66 }), part(Cone(15, 32), '#f2f6f8', { y: 88 })]),
  tree: () => merge([part(Cyl(4, 6, 40), BARK, { y: 20 }), part(Ico(30, 1), '#4e8a3c', { y: 58, sy: 0.85 }), part(Ico(22, 1), '#5b9a44', { x: 16, y: 70, z: 6, sy: 0.85 }), part(Ico(20, 1), '#467e36', { x: -14, y: 66, z: -8, sy: 0.85 })]),
  darktree: () => merge([part(Cyl(5, 8, 52), '#3e3024', { y: 26 }), part(Ico(38, 1), '#24402a', { y: 78, sy: 0.9 }), part(Ico(28, 1), '#2c4c30', { x: 20, y: 92, z: 6 }), part(Ico(26, 1), '#203a26', { x: -20, y: 88, z: -8 })]),
  curtree: () => merge([part(Cyl(4, 7, 40), '#3a2c30', { y: 20, rz: 0.15 }), part(Ico(32, 1), '#4c3a5c', { x: 6, y: 56, sy: 0.6 })]),
  acacia: () => merge([part(Cyl(3, 5, 46), BARK, { y: 23, rz: 0.12 }), part(Cyl(38, 30, 10, 9), '#7b8a3e', { x: 5, y: 50 })]),
  dead: () => merge([part(Cyl(3, 5, 48), '#6b5a4a', { y: 24 }), part(Cyl(1.5, 2.5, 26), '#6b5a4a', { x: 8, y: 38, rz: -0.8 }), part(Cyl(1.5, 2.5, 22), '#6b5a4a', { x: -7, y: 44, rz: 0.9 })]),
  charred: () => merge([part(Cyl(3, 6, 44), '#2b2224', { y: 22 }), part(Cyl(1.5, 2.5, 22), '#2b2224', { x: 7, y: 34, rz: -0.9 }), part(Cyl(1.5, 2.5, 18), '#3a2a24', { x: -6, y: 40, rz: 1 })]),
  palm: () => merge([part(Cyl(3, 5, 30), '#8a6a44', { y: 15, rz: 0.12 }), part(Cyl(3, 3.5, 30), '#8a6a44', { x: 5, y: 43, rz: 0.25 }),
    ...[0, 1, 2, 3, 4, 5].map(i => part(Box(40, 2, 9), '#5d8f3a', { x: 9 + Math.cos(i) * 16, y: 58, z: Math.sin(i) * 16, ry: -i, rz: -0.35 }))]),
  cactus: () => merge([part(Cyl(6, 7, 46), '#5f8a48', { y: 23 }), part(Cyl(4, 4, 18), '#5f8a48', { x: 12, y: 30 }), part(Cyl(4, 4, 8), '#5f8a48', { x: 7, y: 22, rz: 1.57 }), part(Cyl(3.5, 3.5, 14), '#5f8a48', { x: -11, y: 26 }), part(Cyl(3.5, 3.5, 7), '#5f8a48', { x: -7, y: 20, rz: 1.57 })]),
  rock: () => merge([part(Dode(20), '#8a8580', { y: 8, sy: 0.65 }), part(Dode(11), '#7d7873', { x: 18, y: 4, z: 6, sy: 0.7 })]),
  stone: () => part(Dode(8), '#8e8a84', { y: 3, sy: 0.6 }),
  bush: () => merge([part(Ico(13, 0), '#3f7032', { y: 8, sy: 0.75 }), part(Ico(10, 0), '#4b7e38', { x: 10, y: 6, z: 3, sy: 0.75 })]),
  drybush: () => merge([part(Ico(11, 0), '#8a7a4a', { y: 7, sy: 0.7 }), part(Ico(8, 0), '#7a6a40', { x: 9, y: 5, sy: 0.7 })]),
  reeds: () => merge([0, 1, 2, 3, 4].map(i => part(Cone(1.6, 26 + i * 3, 4), '#6f7a44', { x: (i - 2) * 3.4, y: 13, z: (i % 2) * 3, rz: (i - 2) * 0.08 }))),
  grass: () => merge([0, 1, 2, 3, 4, 5].map(i => part(Cone(1.4, 10 + (i % 3) * 3, 3), '#c1a865', { x: (i - 2.5) * 2.6, y: 5, z: ((i * 7) % 5) - 2, rz: (i - 2.5) * 0.12 }))),
  mushroom: () => merge([part(Cyl(2.2, 3, 10), '#e6dcc8', { y: 5 }), part(Sph(9, 8, 4), '#b8423a', { y: 10, sy: 0.6 })]),
  giantshroom: () => merge([part(Cyl(6, 9, 60), '#d8cfc0', { y: 30 }), part(Sph(40, 10, 5), '#8a4a9a', { y: 60, sy: 0.45 })]),
  pillar: () => merge([part(Box(18, 6, 18), '#9a948a', { y: 3 }), part(Cyl(7, 7.5, 64, 8), '#b0aa9e', { y: 38 }), part(Box(19, 6, 19), '#9a948a', { y: 72 })]),
  grave: () => merge([part(Box(14, 20, 4), '#7f7a76', { y: 10 }), part(Box(16, 2, 26), '#5a4f44', { y: 1, z: 13 })]),
  crypt: () => merge([part(Box(26, 30, 18), '#6e6870', { y: 15 }), part(Cone(20, 16, 4), '#4e4850', { y: 38, ry: 0.785 })]),
  bones: () => merge([part(Cyl(1.3, 1.3, 16, 5), '#e8e0cc', { y: 1.5, rz: 1.57, ry: 0.6 }), part(Cyl(1.3, 1.3, 12, 5), '#e8e0cc', { y: 1.5, z: 4, rz: 1.57, ry: -0.5 }), part(Sph(4, 6, 4), '#efe7d4', { x: 7, y: 3, z: -3 })]),
  totem: () => merge([part(Cyl(3, 3.5, 50), '#6a4630', { y: 25 }), part(Box(13, 13, 11), '#a0623a', { y: 50 }), part(Box(20, 3, 4), '#c6863e', { y: 42 })]),
  torch: () => merge([part(Cyl(1.8, 2.4, 34), '#4a3426', { y: 17 }), part(Cyl(4, 2, 5), '#3a2a20', { y: 35 })]),
  ice: () => merge([part(new THREE.OctahedronGeometry(10), '#a9d8ee', { y: 18, sy: 2.2 }), part(new THREE.OctahedronGeometry(6), '#c6e8f6', { x: 10, y: 10, sy: 2, rz: -0.4 })]),
  redspire: () => merge([part(Cone(14, 70, 6), '#9a4a34', { y: 35 }), part(Cone(8, 40, 6), '#8a3e2c', { x: 14, y: 20, rz: -0.2 })]),
  vent: () => part(Cyl(14, 18, 6, 9), '#3a2a26', { y: 2 }),
  tent: () => merge([part(Cone(40, 46, 4), '#9a5a3a', { y: 23, ry: 0.785 }), part(Cyl(1.5, 1.5, 54, 4), '#4a3426', { y: 27 })]),
  crate: () => part(Box(18, 18, 18), '#8a6a42', { y: 9 }),
  barrel: () => merge([part(Cyl(8, 8, 20, 9), '#7a5634', { y: 10 }), part(Cyl(8.6, 8.6, 2, 9), '#4a4a4a', { y: 15 }), part(Cyl(8.6, 8.6, 2, 9), '#4a4a4a', { y: 5 })]),
  log: () => part(Cyl(5, 5, 44, 7), '#6a4a30', { y: 5, rz: 1.57 }),
  nest: () => merge([part(new THREE.TorusGeometry(18, 6, 5, 9), '#6a5236', { y: 4, rx: 1.57 }), part(Sph(5, 6, 4), '#e8dcc0', { y: 6, x: 4 }), part(Sph(5, 6, 4), '#e0d4b0', { y: 6, x: -5, z: 3 })]),
  signpost: () => merge([part(Cyl(1.8, 2.2, 40), '#5a4030', { y: 20 }), part(Box(30, 10, 2), '#8a6a44', { y: 34, x: 8 })]),
  standard: () => merge([part(Cyl(2, 2.4, 90), '#3a2a26', { y: 45 }), part(Box(2, 36, 30), '#8a2e32', { y: 68, z: 16 })]),
  campfire: () => merge([part(Cyl(2.5, 2.5, 22, 5), '#5a3a24', { y: 3, rz: 1.57 }), part(Cyl(2.5, 2.5, 22, 5), '#5a3a24', { y: 3, rz: 1.57, ry: 1.57 }), ...[0, 1, 2, 3, 4, 5].map(i => part(Dode(3), '#6e6a64', { x: Math.cos(i) * 13, y: 1.5, z: Math.sin(i) * 13 }))]),
  lamp: () => merge([part(Cyl(1.6, 2.4, 52, 6), '#2e2a2a', { y: 26 }), part(Box(8, 10, 8), '#3a3434', { y: 55 })]),
  flowerbed: () => merge([part(Box(40, 6, 18), '#6a4a34', { y: 3 }), ...[0, 1, 2, 3, 4, 5, 6].map(i => part(Ico(4, 0), ['#e26a6a', '#f0d060', '#e890c8', '#ffffff'][i % 4], { x: -16 + i * 5.3, y: 8, z: (i % 2) * 5 - 2.5 }))]),
  small: () => part(Box(16, 14, 12), '#7a6044', { y: 7 })
};
// parlayan parçalar (alev, kor, büyülü bitki) ayrı, ışık almayan malzemeyle çizilir
const GLOW = {
  flame: () => merge([part(Cone(4.5, 12, 6), '#ffb040', { y: 6 }), part(Cone(2.5, 8, 5), '#fff0a0', { y: 5 })]),
  ember: () => part(Cyl(11, 13, 2, 9), '#ff6a20', { y: 5 }),
  glowplant: () => merge([part(Cyl(1, 1.5, 14, 4), '#7affc8', { y: 7 }), part(Sph(5, 6, 4), '#8affd6', { y: 15 }), part(Sph(3.5, 6, 4), '#b8a0ff', { x: 6, y: 10 })]),
  wisp: () => part(Sph(5, 8, 6), '#a8d0ff', { y: 30 }),
  lampglow: () => part(Box(6, 7, 6), '#ffd98a', { y: 55 })
};
const KIND_ARCH = {
  pine: 'pine', snowpine: 'snowpine', tree: 'tree', darktree: 'darktree', curtree: 'curtree', acacia: 'acacia', dead: 'dead', charred: 'charred', palm: 'palm', cactus: 'cactus',
  rock: 'rock', basalt: 'rock', snowrock: 'rock', sandrock: 'rock', redrock: 'rock', stone: 'stone', snowstone: 'stone', sandstone: 'stone', redstone: 'stone', cinder: 'stone',
  bush: 'bush', drybush: 'drybush', reeds: 'reeds', drygrass: 'grass', herbs: 'bush', mushroom: 'mushroom', giantshroom: 'giantshroom', glowplant: null,
  pillar: 'pillar', grave: 'grave', crypt: 'crypt', bones: 'bones', totem: 'totem', torch: 'torch', ice: 'ice', redspire: 'redspire', firevent: 'vent',
  tent: 'tent', crate: 'crate', barrel: 'barrel', log: 'log', nest: 'nest', signpost: 'signpost', warStandard: 'standard', campfire: 'campfire',
  lamp: 'lamp', flowerbed: 'flowerbed', bench: 'small', board: 'small', well: 'small', cauldron: 'barrel', woodpile: 'small', coalpile: 'stone', pole: 'torch'
};
const KIND_GLOW = { torch: ['flame', 36], campfire: ['flame', 2], firevent: ['ember', 0], glowplant: ['glowplant', 0], wisp: ['wisp', 0], lamp: ['lampglow', 0] };
const KIND_TINT = { basalt: '#4e4a50', snowrock: '#d8e2ea', sandrock: '#c8a878', redrock: '#a86048', snowstone: '#dce6ee', sandstone: '#c4a474', redstone: '#a05a44', cinder: '#4a3e3c', herbs: '#5aa048' };
const KIND_SCALE = { stone: 1, rock: 1.35, pine: 1.25, tree: 1.2, darktree: 1.3, giantshroom: 1.2, pillar: 1.15, torch: 1.1 };
const lit = new THREE.MeshLambertMaterial({ vertexColors: true }), litI = new THREE.MeshLambertMaterial({ vertexColors: true });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
const glowMatI = glowMat;
const pools = {};
const CAP = MOBILE ? 1600 : 2600;
function pool(name, geoFn, mat, shadow) {
  const m = new THREE.InstancedMesh(geoFn(), mat, CAP);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = shadow; m.receiveShadow = !shadow || name === 'rock';
  m.frustumCulled = false;
  m.setColorAt(0, new THREE.Color(1, 1, 1));   // renk tamponu count'a göre açılır: count sıfırlanmadan önce
  m.count = 0;
  scene.add(m); return pools[name] = m;
}
for (const [k, fn] of Object.entries(ARCH)) pool(k, fn, litI, !['stone', 'grass', 'bones', 'vent', 'small'].includes(k));
for (const [k, fn] of Object.entries(GLOW)) pool('g:' + k, fn, glowMat, false);

// Süsleri 600 birimlik ızgaraya böl: kamera çevresindekiler hızlı bulunsun
const CELL = 600, cells = new Map();
const special = [];
for (const d of decor) {
  if (d.landmark || ['wall', 'tower', 'house', 'inn', 'fountain'].includes(d.kind) || d.kind.endsWith('-shop')) { special.push(d); continue; }
  const key = Math.floor(d.x / CELL) + ',' + Math.floor(d.y / CELL);
  (cells.get(key) || cells.set(key, []).get(key)).push(d);
}
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), WHITE = new THREE.Color(1, 1, 1);
const tintCache = {};
const decorTime = [];
function fillDecor(cx, cy, R) {
  for (const m of Object.values(pools)) m.count = 0;
  decorTime.length = 0;
  const c0x = Math.floor((cx - R) / CELL), c1x = Math.floor((cx + R) / CELL), c0y = Math.floor((cy - R) / CELL), c1y = Math.floor((cy + R) / CELL);
  for (let i = c0x; i <= c1x; i++) for (let j = c0y; j <= c1y; j++) {
    const list = cells.get(i + ',' + j); if (!list) continue;
    for (const d of list) {
      if ((d.x - cx) ** 2 + (d.y - cy) ** 2 > R * R) continue;
      const arch = KIND_ARCH[d.kind], gl = KIND_GLOW[d.kind];
      const s = (d.s || 1) * (KIND_SCALE[arch] || 1) * (0.9 + hash(d.x, d.y) * 0.25), y = H(d.x, d.y) - 1;
      QT.setFromAxisAngle(UP, hash(d.y, d.x) * 6.283);
      if (arch) {
        const m = pools[arch]; if (m.count >= CAP) continue;
        M4.compose(V3.set(d.x, y, d.y), QT, S3.set(s, s, s));
        m.setMatrixAt(m.count, M4);
        const t = d.tint || KIND_TINT[d.kind];
        m.setColorAt(m.count, t ? (tintCache[t] ||= col(t).multiplyScalar(1.6)) : WHITE);
        m.count++;
      }
      if (gl) {
        const m = pools['g:' + gl[0]]; if (m.count >= CAP) continue;
        M4.compose(V3.set(d.x, y + gl[1] * s, d.y), QT, S3.set(s, s, s));
        m.setMatrixAt(m.count, M4); m.setColorAt(m.count, WHITE); m.count++;
      }
    }
  }
  for (const m of Object.values(pools)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

// ---------- şehir, binalar ve simge yapılar (bir kez kurulur) ----------
const stoneCol = '#a59b8c', stoneDark = '#857b6e';
function buildTown() {
  const parts = [], glows = [];
  for (const d of special) {
    const y = H(d.x, d.y);
    if (d.kind === 'wall') {
      const len = Math.hypot(d.hx, d.hy) * 2 + 3, ang = Math.atan2(d.hy, d.hx);
      // duvar: dışa doğru yönelir; üstünde mazgal dişleri
      parts.push(part(Box(len, 78, 30), stoneCol, { x: d.x, y: y + 36, z: d.y, ry: -ang }));
      parts.push(part(Box(len + 1, 6, 34), stoneDark, { x: d.x, y: y + 76, z: d.y, ry: -ang }));
      if (Math.round(d.x + d.y) % 2 === 0) parts.push(part(Box(len * 0.45, 10, 30), stoneCol, { x: d.x, y: y + 84, z: d.y, ry: -ang }));
    } else if (d.kind === 'tower') {
      const r = (d.w || 46) * 0.55, h = (d.h || 125) * 1.05;
      parts.push(part(Cyl(r, r * 1.08, h, 10), stoneCol, { x: d.x, y: y + h / 2, z: d.y }));
      parts.push(part(Cyl(r * 1.15, r * 1.15, 8, 10), stoneDark, { x: d.x, y: y + h, z: d.y }));
      parts.push(part(Cone(r * 1.25, r * 1.6, 10), '#6a3a34', { x: d.x, y: y + h + r * 0.8 + 4, z: d.y }));
      parts.push(part(Cyl(0.8, 0.8, 26, 4), '#3a3030', { x: d.x, y: y + h + r * 1.6 + 14, z: d.y }));
      parts.push(part(Box(1, 10, 16), '#b03a34', { x: d.x, y: y + h + r * 1.6 + 20, z: d.y + 8 }));
    } else if (['house', 'inn'].includes(d.kind) || d.kind.endsWith('-shop')) {
      const w = (d.w || 124) * 0.92, dep = w * 0.72, hh = (d.h || 104) * 0.55;
      const roof = d.roof || { potion: '#5a6a9a', smith: '#5a4a44', merchant: '#8a6a34', depot: '#4a6a5a' }[d.shop] || '#7a3f32';
      parts.push(part(Box(w, hh * 0.35, dep), '#8a7a66', { x: d.x, y: y + hh * 0.175, z: d.y }));
      parts.push(part(Box(w - 4, hh * 0.65, dep - 4), '#d8ccb4', { x: d.x, y: y + hh * 0.35 + hh * 0.325, z: d.y }));
      for (const sx of [-1, 1]) parts.push(part(Box(5, hh, 5), '#5a4030', { x: d.x + sx * (w / 2 - 2), y: y + hh / 2, z: d.y + dep / 2 - 2 }));
      const prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
      parts.push(part(prism, roof, { x: d.x, y: y + hh + dep * 0.2, z: d.y, rx: 0, rz: Math.PI / 2, ry: 0, sx: dep * 0.42, sy: w + 10, sz: dep * 0.62 }));
      parts.push(part(Box(w * 0.18, hh * 0.45, 2), '#5a3a26', { x: d.x, y: y + hh * 0.22, z: d.y + dep / 2 + 0.5 }));
      parts.push(part(Box(w * 0.14, hh * 0.18, 2), '#e8c070', { x: d.x - w * 0.28, y: y + hh * 0.55, z: d.y + dep / 2 + 0.5 }));
      parts.push(part(Box(w * 0.14, hh * 0.18, 2), '#e8c070', { x: d.x + w * 0.28, y: y + hh * 0.55, z: d.y + dep / 2 + 0.5 }));
      parts.push(part(Box(8, 14, 8), '#6a5a50', { x: d.x + w * 0.3, y: y + hh + dep * 0.35, z: d.y - dep * 0.1 }));
      if (d.shop) parts.push(part(Box(34, 14, 2), { potion: '#5a7ac8', smith: '#c86a3a', merchant: '#d8a83a', depot: '#4aa08a' }[d.shop], { x: d.x, y: y + hh * 0.78, z: d.y + dep / 2 + 3 }));
    } else if (d.kind === 'fountain') {
      parts.push(part(Cyl(46, 50, 12, 14), stoneCol, { x: d.x, y: y + 6, z: d.y }));
      parts.push(part(Cyl(8, 10, 36, 8), stoneDark, { x: d.x, y: y + 18, z: d.y }));
      parts.push(part(Cyl(20, 16, 6, 12), stoneCol, { x: d.x, y: y + 34, z: d.y }));
      glows.push(part(Cyl(42, 42, 1, 14), '#5a9ac8', { x: d.x, y: y + 11, z: d.y }));
    } else if (d.landmark) parts.push(...landmark(d, y));
  }
  const m = new THREE.Mesh(merge(parts), lit); m.castShadow = m.receiveShadow = true; scene.add(m);
  if (glows.length) scene.add(new THREE.Mesh(merge(glows), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col('#123048'), transparent: true, opacity: 0.85 })));
}
function landmark(d, y) {
  const { x, y: z } = d, w = d.w, h = d.h;
  switch (d.kind) {
    case 'volcano': return [part(Cone(w * 0.75, h * 1.3, 12), '#4a3432', { x, y: y + h * 0.65, z }), part(Cyl(w * 0.16, w * 0.2, 10, 10), '#ff6a2a', { x, y: y + h * 1.25, z })];
    case 'pyramid': return [part(Cone(w * 0.68, h * 1.2, 4), '#cfae6a', { x, y: y + h * 0.6, z, ry: 0.785 })];
    case 'mothershroom': return [part(Cyl(18, 26, h, 9), '#d8cfc0', { x, y: y + h / 2, z }), part(Sph(w * 0.55, 12, 6), '#7a3e8a', { x, y: y + h, z, sy: 0.42 })];
    case 'shrine': return [part(Box(w, 10, w), '#b8b0a4', { x, y: y + 5, z }), ...[-1, 1].flatMap(s => [part(Cyl(7, 8, h * 0.8, 8), '#d8d0c4', { x: x + s * w * 0.35, y: y + h * 0.4, z })]), part(Box(w * 0.95, 12, 26), '#8a3a34', { x, y: y + h * 0.82, z })];
    case 'fort': return [part(Box(w, h * 0.55, w * 0.6), '#7a6a58', { x, y: y + h * 0.27, z }), ...[-1, 1].map(s => part(Cyl(26, 28, h * 0.85, 9), '#6a5a4a', { x: x + s * w / 2, y: y + h * 0.42, z }))];
    case 'chapel': return [part(Box(w * 0.6, h * 0.45, w * 0.8), '#8a8494', { x, y: y + h * 0.22, z }), part(Cyl(20, 22, h * 0.8, 8), '#7a7484', { x, y: y + h * 0.4, z: z - w * 0.3 }), part(Cone(26, h * 0.4, 8), '#4a4054', { x, y: y + h, z: z - w * 0.3 })];
    case 'dragonskull': return [part(Sph(w * 0.3, 10, 7), '#e0d6c0', { x, y: y + h * 0.3, z, sz: 1.4 }), part(Cone(14, h * 0.6, 6), '#d6ccb4', { x: x - w * 0.25, y: y + h * 0.6, z, rz: 0.5 }), part(Cone(14, h * 0.6, 6), '#d6ccb4', { x: x + w * 0.25, y: y + h * 0.6, z, rz: -0.5 })];
    case 'temple': return [part(Box(w, 16, w * 0.6), '#6a7a64', { x, y: y + 8, z }), ...[-0.4, -0.13, 0.13, 0.4].map(s => part(Cyl(8, 9, h * 0.75, 8), '#8a9a80', { x: x + s * w, y: y + h * 0.4, z: z + w * 0.22 })), part(Box(w, 14, w * 0.6), '#5a6a54', { x, y: y + h * 0.8, z })];
  }
  return [];
}

// ---------- karakter modeli ----------
// base.glb: 1,9 birim boyunda, +z'ye bakan, dokusuz insan modeli. Kemikler rig3d.js'deki eklem yerlerinden kurulur.
const CHAR_H = 60, CHAR_K = CHAR_H / 1.9;
let BASE_GEO = null, BASE_TEX = null;
// Her sınıf ve cinsiyetin modeli. Olmayanlar erkek savaşçı modeliyle görünür.
const MODEL_FILES = { 'savasci-m': 'savasci-e.glb', 'savasci-f': 'savasci-k.glb' };
const MODELS = {};
function loadModel(key) {
  return MODELS[key] ||= new Promise((ok, no) => new THREE.GLTFLoader().load(MODEL_FILES[key], gltf => {
    let mesh = null; gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    const Jm = { ...J, ...(mesh.userData.joints || {}) };
    if (key === 'savasci-m') Object.assign(Jm, J);          // erkek savaşçının eklemleri elle ayarlı
    buildRig(mesh.geometry, Jm);
    if (mesh.material.map) mesh.material.map.anisotropy = 4;
    // kol dinlenme açısı: kolları açık modellerde koşarken kollar aşağı indirilir
    const ang = s => Math.atan2(Math.abs(Jm['wr' + s][0] - Jm['sh' + s][0]), Jm['sh' + s][1] - Jm['wr' + s][1]);
    ok({ geo: mesh.geometry, tex: mesh.material, J: Jm, arm: [-(ang('L') - 0.22), ang('R') - 0.22].map(v => Math.abs(v) < 0.08 ? 0 : v) });
  }, undefined, no));
}
const modelKey = m => MODEL_FILES[m.role + '-' + m.gender] ? m.role + '-' + m.gender : 'savasci-m';
function makeBones(Jm = J) {
  const bones = {}, list = [];
  for (const [name, parent, from] of BONES) {
    const b = new THREE.Bone(); b.name = name; const w = Jm[from];
    if (parent) { const pw = Jm[BONES.find(x => x[0] === parent)[2]]; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); bones[parent].add(b); }
    else b.position.set(w[0], w[1], w[2]);
    bones[name] = b; list.push(b);
  }
  bones.root.userData.hy = Jm.hips[1];
  return { bones, skeleton: new THREE.Skeleton(list) };
}
function weaponFor(role) {
  const m = new THREE.MeshStandardMaterial({ color: col('#c8ccd4'), metalness: 0.8, roughness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ color: col('#6a4a2e'), roughness: 0.8 });
  const g = new THREE.Group();
  const add = (geo, mat, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; g.add(o); return o; };
  if (role === 'savasci') { add(Box(0.05, 0.85, 0.015), m, [0, -0.5, 0]); add(Box(0.22, 0.04, 0.05), m, [0, -0.06, 0]); add(Cyl(0.02, 0.02, 0.14, 5), wood, [0, 0.03, 0]); }
  else if (role === 'suikastci') { add(Box(0.035, 0.38, 0.012), m, [0, -0.25, 0]); add(Box(0.11, 0.03, 0.04), m, [0, -0.05, 0]); }
  else if (role === 'okcu') { const bow = add(new THREE.TorusGeometry(0.42, 0.018, 4, 16, Math.PI * 0.9), wood, [0, 0, 0.05], [0, Math.PI / 2, Math.PI / 2 + 0.15]); bow.position.set(0, 0, 0); }
  else if (role === 'mizrakli') { add(Cyl(0.018, 0.018, 1.9, 5), wood, [0, -0.2, 0]); add(Cone(0.045, 0.24, 5), m, [0, -1.25, 0], [Math.PI, 0, 0]); }
  else { // büyücü, şifacı, kam: asa ve ucunda parlayan taş
    add(Cyl(0.022, 0.028, 1.5, 5), wood, [0, -0.35, 0]);
    const gem = add(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: col(ROLES[role].fx) }), [0, 0.44, 0]);
    g.userData.gem = gem;
  }
  return g;
}
function makeCharacter(color, role, opts = {}) {
  const md = opts.model;
  const { bones, skeleton } = makeBones(md ? md.J : J);
  const tex = md ? md.tex : opts.tex && BASE_TEX;
  const mat = new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : col(color), map: tex ? tex.map : null, normalMap: tex ? tex.normalMap : null, roughness: opts.rough ?? (tex ? 0.8 : 0.72), metalness: opts.metal ?? 0.05, skinning: true,
    transparent: !!opts.ghost, opacity: opts.ghost ? 0.55 : 1, emissive: opts.emissive ? col(opts.emissive) : new THREE.Color(0) });
  const mesh = new THREE.SkinnedMesh(md ? md.geo : BASE_GEO, mat);
  bones.root.userData.arm = md ? md.arm : [0, 0];
  mesh.add(bones.root); mesh.bind(skeleton);
  mesh.castShadow = true; mesh.frustumCulled = false;
  const g = new THREE.Group(); g.add(mesh);
  const k = CHAR_K * (opts.scale || 1); mesh.scale.set(k, k, k);
  if (role) bones.handR.add(weaponFor(role));
  if (role === 'savasci') {   // kalkan sol kolda
    const sh = new THREE.Mesh(Cyl(0.2, 0.2, 0.04, 10), new THREE.MeshStandardMaterial({ color: col('#7a3a2a'), metalness: 0.4, roughness: 0.5 }));
    sh.rotation.z = Math.PI / 2; sh.position.set(0.05, 0.08, 0); sh.castShadow = true; bones.foreArmL.add(sh);
  }
  g.userData = { bones, mesh, phase: 0, atk: 9, color };
  return g;
}
const HY = B => B.root.userData.hy ?? J.hips[1];
function resetPose(B) { for (const b of Object.values(B)) b.rotation.set(0, 0, 0); B.root.position.set(0, HY(B), 0); }
function restArms(B) { const a = B.root.userData.arm; if (a) { B.upperArmL.rotation.z += a[0]; B.upperArmR.rotation.z += a[1]; } }
// Koşu: adım evresi yürünen mesafeye bağlı, böylece ayaklar yerde kaymaz
function poseRun(B, p, k = 1) {
  const s = Math.sin(p * Math.PI * 2), c = Math.cos(p * Math.PI * 2);
  const leg = q => { const a = Math.sin(q * Math.PI * 2); const knee = Math.max(0, Math.sin(q * Math.PI * 2 - 1.1)); return [-a * 0.62 * k, (0.25 + knee * 1.35) * k]; };
  const [hl, kl] = leg(p), [hr, kr] = leg(p + 0.5);
  B.thighL.rotation.x = hl; B.shinL.rotation.x = kl; B.footL.rotation.x = -0.2 * k;
  B.thighR.rotation.x = hr; B.shinR.rotation.x = kr; B.footR.rotation.x = -0.2 * k;
  B.root.position.y = HY(B) - 0.03 * k + 0.035 * k * Math.abs(Math.cos(p * Math.PI * 2));
  B.spine.rotation.x = 0.16 * k; B.root.rotation.y = 0.1 * s * k; B.chest.rotation.y = -0.2 * s * k;
  B.upperArmL.rotation.x = 0.75 * s * k; B.upperArmR.rotation.x = -0.75 * s * k;
  B.upperArmL.rotation.z = 0.12; B.upperArmR.rotation.z = -0.12;
  B.foreArmL.rotation.x = -1.1 * k; B.foreArmR.rotation.x = -1.1 * k;
  B.head.rotation.x = -0.12 * k; B.neck.rotation.y = 0.08 * s * k;
  return c;
}
function poseIdle(B, t) {
  const b = Math.sin(t * 2.2);
  B.chest.rotation.x = -0.03 * b; B.spine.rotation.x = 0.03;
  B.upperArmL.rotation.z = 0.1 + 0.03 * b; B.upperArmR.rotation.z = -0.1 - 0.03 * b;
  B.foreArmL.rotation.x = -0.25; B.foreArmR.rotation.x = -0.35;
  B.head.rotation.y = Math.sin(t * 0.45) * 0.25; B.head.rotation.x = 0.03 * b;
  B.root.position.y = HY(B) - 0.006 * b;
  B.thighL.rotation.x = 0.04; B.thighR.rotation.x = -0.04; B.thighL.rotation.z = 0.04; B.thighR.rotation.z = -0.04;
}
function poseCast(B, q) {    // iki kol öne açılır, gövde geriye esner
  const e = Math.sin(Math.min(1, q) * Math.PI);
  B.upperArmL.rotation.x = -1.4 * e; B.upperArmR.rotation.x = -1.6 * e; B.upperArmL.rotation.z = 0.35 * e; B.upperArmR.rotation.z = -0.35 * e;
  B.foreArmL.rotation.x = -0.3 * e; B.foreArmR.rotation.x = -0.3 * e; B.spine.rotation.x = -0.15 * e; B.head.rotation.x = -0.15 * e;
}
function poseDown(B, q) { B.root.rotation.x = -Math.PI / 2 * Math.min(1, q * 2.5); B.root.position.y = HY(B) * (1 - Math.min(1, q * 2.5)) + 0.15; B.upperArmL.rotation.z = 0.9; B.upperArmR.rotation.z = -0.9; }

// ---------- canavarlar ----------
// Dört ayaklılar, örümcek, akrep, kuş ve insan biçimliler için basit eklemli modeller.
const MOB_LOOK = {
  kurt: { body: 'quad', c: '#8a8a90', c2: '#5a5a62', s: 0.8 }, domuz: { body: 'quad', c: '#6a4a34', c2: '#3e2a20', s: 0.95, tusk: true, stocky: true },
  ayi: { body: 'quad', c: '#4e3626', c2: '#2e2018', s: 1.6, stocky: true }, drake: { body: 'quad', c: '#9a3a2a', c2: '#5a1e18', s: 1.7, wings: true, tail: true },
  orumcek: { body: 'spider', c: '#2e2a30', c2: '#8a2a2a', s: 1 }, akrep: { body: 'scorp', c: '#8a6a3a', c2: '#4e3a20', s: 1.1 },
  harpi: { body: 'bird', c: '#7a6a8a', c2: '#4a3e5a', s: 1.1 },
  iskelet: { body: 'man', c: '#e8e0cc', s: 1, role: 'savasci' }, haydut: { body: 'man', c: '#7a5a3e', s: 1, role: 'suikastci' },
  hayalet: { body: 'man', c: '#a8c8ff', s: 1.05, ghost: true, emissive: '#3a5a9a' }, yeti: { body: 'man', c: '#e8eef4', s: 1.55 },
  golem: { body: 'man', c: '#7a7268', s: 1.8, rough: 1 }, ifrit: { body: 'man', c: '#ff7a3a', s: 1.25, emissive: '#a02a00' },
  kristal: { body: 'man', c: '#8ad0e8', s: 1.3, metal: 0.6, rough: 0.2, emissive: '#1a4a6a' },
  mantar: { body: 'shroom', c: '#c84a4a', c2: '#efe4cc', s: 1 }, kaktus: { body: 'shroom', c: '#5f8a48', c2: '#4a7038', s: 1, cactus: true }
};
const stdMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.8, flatShading: true, ...o });
function limb(len, r, mat) {
  const p = new THREE.Group(), m = new THREE.Mesh(Cyl(r * 0.7, r, len, 5), mat);
  m.position.y = -len / 2; m.castShadow = true; p.add(m); return p;
}
function makeQuad(L) {
  const g = new THREE.Group(), m1 = stdMat(L.c), m2 = stdMat(L.c2);
  const body = new THREE.Group(); g.add(body);
  const w = L.stocky ? 13 : 10;
  const torso = new THREE.Mesh(Sph(1, 8, 6), m1); torso.scale.set(w, w * 0.9, 22); torso.castShadow = true; body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 6, 22); body.add(head);
  const skull = new THREE.Mesh(Sph(1, 7, 5), m1); skull.scale.set(7, 6.5, 9); skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(Box(6, 5, 9), m2); snout.position.set(0, -1.5, 9); head.add(snout);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(Cone(2.4, 6, 4), m2); ear.position.set(s * 4, 6, 0); head.add(ear);
    const eye = new THREE.Mesh(Sph(1.1, 5, 4), new THREE.MeshBasicMaterial({ color: col('#ffd86a') })); eye.position.set(s * 3.2, 1.5, 7); head.add(eye);
    if (L.tusk) { const t = new THREE.Mesh(Cone(1, 6, 4), stdMat('#efe6d0')); t.position.set(s * 3, -3, 11); t.rotation.x = -2.4; head.add(t); }
  }
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = limb(L.stocky ? 15 : 17, 3.2, m2); l.position.set(x * w * 0.6, -3, z * 13); body.add(l); legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, 4, -21); body.add(tail);
  const tm = new THREE.Mesh(Cone(L.tail ? 5 : 2.5, L.tail ? 32 : 14, 5), m2); tm.rotation.x = -1.9; tm.position.z = -6; tail.add(tm);
  const wings = [];
  if (L.wings) for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * 8, 8, 4); body.add(wg);
    const sail = new THREE.Mesh(Box(34, 1, 22), stdMat(L.c2, { side: THREE.DoubleSide })); sail.position.x = s * 17; wg.add(sail); wings.push([wg, s]);
  }
  body.position.y = 19;
  g.scale.setScalar(L.s);
  g.userData = { kind: 'quad', body, head, legs, tail, wings, phase: 0, atk: 9 };
  return g;
}
function makeSpider(L, scorp) {
  const g = new THREE.Group(), m1 = stdMat(L.c), m2 = stdMat(L.c2);
  const body = new THREE.Group(); body.position.y = scorp ? 7 : 12; g.add(body);
  const abd = new THREE.Mesh(Sph(1, 8, 6), scorp ? m1 : m2); abd.scale.set(scorp ? 10 : 13, scorp ? 5 : 11, scorp ? 16 : 15); abd.position.z = scorp ? -4 : -12; abd.castShadow = true; body.add(abd);
  const th = new THREE.Mesh(Sph(1, 7, 5), m1); th.scale.set(8, 6, 8); th.position.z = scorp ? 12 : 4; th.castShadow = true; body.add(th);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(Sph(1.3, 5, 4), new THREE.MeshBasicMaterial({ color: col('#ff3a3a') })); e.position.set(s * 2.6, 3, scorp ? 19 : 11); body.add(e); }
  const legs = [], n = scorp ? 3 : 4;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 6, 0, (scorp ? 8 : 6) - i * 5); hip.rotation.z = s * 1.0; hip.rotation.y = s * (i - 1.5) * 0.35; body.add(hip);
    const up = new THREE.Mesh(Cyl(1, 1.4, 15, 4), m1); up.position.y = -7.5; hip.add(up);
    const knee = new THREE.Group(); knee.position.y = -15; knee.rotation.z = -s * 1.9; hip.add(knee);
    const lo = new THREE.Mesh(Cyl(0.5, 1, 17, 4), m1); lo.position.y = -8.5; knee.add(lo);
    legs.push([hip, s, i]);
  }
  const tail = new THREE.Group();
  if (scorp) {
    let at = tail; tail.position.set(0, 3, -18); body.add(tail);
    for (let i = 0; i < 5; i++) { const seg = new THREE.Group(); seg.position.z = i ? -5.5 : 0; seg.rotation.x = 0.55; at.add(seg); const sm = new THREE.Mesh(Sph(2.8 - i * 0.25, 6, 4), m1); sm.scale.z = 1.5; sm.position.z = -2.5; seg.add(sm); at = seg; }
    const st = new THREE.Mesh(Cone(1.8, 6, 5), stdMat('#3a2a1a')); st.position.z = -6; st.rotation.x = 1.6; at.add(st);
    for (const s of [-1, 1]) { const cl = new THREE.Mesh(Box(4, 3, 9), m2); cl.position.set(s * 8, 0, 21); body.add(cl); }
  }
  g.scale.setScalar(L.s);
  g.userData = { kind: 'spider', body, legs, tail, phase: 0, atk: 9 };
  return g;
}
function makeBird(L) {
  const g = new THREE.Group(), m1 = stdMat(L.c), m2 = stdMat(L.c2);
  const body = new THREE.Group(); body.position.y = 38; g.add(body);
  const t = new THREE.Mesh(Sph(1, 8, 6), m1); t.scale.set(8, 12, 7); t.castShadow = true; body.add(t);
  const head = new THREE.Mesh(Sph(5.5, 7, 5), stdMat('#d8c0a8')); head.position.set(0, 15, 2); body.add(head);
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * 6, 6, -1); body.add(wg);
    const f = new THREE.Mesh(Box(38, 1, 16), stdMat(L.c2, { side: THREE.DoubleSide })); f.position.x = s * 19; f.castShadow = true; wg.add(f); wings.push([wg, s]);
  }
  const legs = [];
  for (const s of [-1, 1]) { const l = limb(14, 1.4, stdMat('#c8a040')); l.position.set(s * 3, -10, 0); body.add(l); legs.push(l); }
  g.scale.setScalar(L.s);
  g.userData = { kind: 'bird', body, wings, legs, phase: 0, atk: 9 };
  return g;
}
function makeShroom(L) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const stem = new THREE.Mesh(Cyl(7, 9, 20, 8), stdMat(L.c2)); stem.position.y = 10; stem.castShadow = true; body.add(stem);
  const cap = new THREE.Mesh(L.cactus ? Cyl(9, 9, 22, 8) : Sph(17, 10, 5), stdMat(L.c)); cap.position.y = L.cactus ? 30 : 22; if (!L.cactus) cap.scale.y = 0.6; cap.castShadow = true; body.add(cap);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(Sph(1.6, 5, 4), new THREE.MeshBasicMaterial({ color: col('#20141a') })); e.position.set(s * 3.5, 14, 8.2); body.add(e); }
  if (L.cactus) for (const s of [-1, 1]) { const a = new THREE.Mesh(Cyl(3.4, 3.4, 12, 6), stdMat(L.c)); a.position.set(s * 12, 26, 0); body.add(a); }
  g.scale.setScalar(L.s);
  g.userData = { kind: 'shroom', body, phase: 0, atk: 9 };
  return g;
}
function makeMob(kind) {
  const L = MOB_LOOK[kind] || MOB_LOOK.kurt;
  if (L.body === 'man') { const g = makeCharacter(L.c, L.role, L); g.userData.kind = 'man'; return g; }
  if (L.body === 'spider') return makeSpider(L, false);
  if (L.body === 'scorp') return makeSpider(L, true);
  if (L.body === 'bird') return makeBird(L);
  if (L.body === 'shroom') return makeShroom(L);
  return makeQuad(L);
}
function animMob(o, t, moving, atkQ) {
  const u = o.userData, p = u.phase * Math.PI * 2, a = atkQ < 1 ? Math.sin(atkQ * Math.PI) : 0;
  if (u.kind === 'man') {
    const B = u.bones; resetPose(B);
    if (moving) poseRun(B, u.phase, 0.85); else poseIdle(B, t + (u.seed || 0) * 0.7);
    if (atkQ < 1) poseAttack(B, atkQ);
    return;
  }
  if (u.kind === 'quad') {
    const sw = moving ? 0.7 : 0;
    u.legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : Math.PI)) * sw; });
    u.body.position.y = 19 + (moving ? Math.abs(Math.sin(p)) * 2 : Math.sin(t * 2) * 0.4);
    u.head.rotation.x = -0.15 + (moving ? Math.sin(p * 2) * 0.06 : Math.sin(t * 1.3) * 0.05) - a * 0.5;
    u.head.position.z = 22 + a * 7;
    u.tail.rotation.y = Math.sin(t * 6) * 0.35;
    u.wings.forEach(([w, s]) => { w.rotation.z = s * (0.3 + Math.sin(t * (moving ? 7 : 2.5)) * 0.35); });
  } else if (u.kind === 'spider') {
    u.legs.forEach(([hip, s, i]) => { hip.rotation.x = moving ? Math.sin(p * 1.5 + i * 1.4 + (s > 0 ? Math.PI : 0)) * 0.45 : 0; });
    u.body.position.y = (u.tail.children.length ? 7 : 12) + (moving ? Math.abs(Math.sin(p * 3)) * 1 : 0);
    if (u.tail.children.length) u.tail.rotation.x = 0.2 + Math.sin(t * 2) * 0.1 - a * 0.9;
    u.body.rotation.x = -a * 0.25;
  } else if (u.kind === 'bird') {
    u.wings.forEach(([w, s]) => { w.rotation.z = s * Math.sin(t * 9) * 0.7; });
    u.body.position.y = 38 + Math.sin(t * 4.5) * 4 - a * 10;
    u.body.rotation.x = moving ? 0.35 : 0.1;
  } else if (u.kind === 'shroom') {
    const hop = moving ? Math.abs(Math.sin(p * 1.4)) : Math.abs(Math.sin(t * 1.6)) * 0.15;
    u.body.position.y = hop * 9; u.body.scale.set(1 + (1 - hop) * 0.08, 1 - (1 - hop) * 0.08 + a * 0.2, 1 + (1 - hop) * 0.08);
    u.body.rotation.x = a * 0.5;
  }
}

// ---------- efektler ----------
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const GLOWTEX = glowTexture();
const sparks = [], rings = [], beams = [];
const SPARK_N = MOBILE ? 260 : 520;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARK_N * 3), sparkCol = new Float32Array(SPARK_N * 3), sparkSize = new Float32Array(SPARK_N);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
sparkGeo.setAttribute('size', new THREE.BufferAttribute(sparkSize, 1));
const sparkMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: GLOWTEX }, scale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
  vertexShader: 'attribute float size; varying vec3 vC; uniform float scale; void main(){ vC = color; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = size*scale/-mv.z; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC*t.a, t.a); }'
});
const sparkPts = new THREE.Points(sparkGeo, sparkMat); sparkPts.frustumCulled = false; scene.add(sparkPts);
function spark(x, y, z, vx, vy, vz, color, size, life, grav = -60) {
  if (sparks.length >= SPARK_N) sparks.shift();
  sparks.push({ x, y, z, vx, vy, vz, c: color, size, life, t: life, grav });
}
function burst(x, z, color, n = 18, power = 120, up = 40) {
  const y = H(x, z) + up, c = col(color || '#ffd080');
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = power * (0.3 + Math.random()), v = Math.random() * power; spark(x, y, z, Math.cos(a) * s, v * 0.8, Math.sin(a) * s, c, 10 + Math.random() * 14, 0.4 + Math.random() * 0.4, -180); }
}
function column(x, z, color, n = 24, r = 60) {
  const y = H(x, z), c = col(color || '#fff0b0');
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.random() * r; spark(x + Math.cos(a) * d, y + 4, z + Math.sin(a) * d, 0, 60 + Math.random() * 120, 0, c, 12 + Math.random() * 12, 0.7 + Math.random() * 0.6, 20); }
}
const ringGeo = new THREE.RingGeometry(0.82, 1, 48, 1); ringGeo.rotateX(-Math.PI / 2);
function groundRing(x, z, r, color, life = 0.6) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col(color || '#ffe0a0'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, H(x, z) + 3, z); scene.add(m); rings.push({ m, r, t: life, life });
}
function beam(x, z, x2, z2, color, life = 0.3) {
  const a = new THREE.Vector3(x, H(x, z) + 34, z), b = new THREE.Vector3(x2, H(x2, z2) + 30, z2), len = a.distanceTo(b);
  const m = new THREE.Mesh(Cyl(2.5, 2.5, len, 6), new THREE.MeshBasicMaterial({ color: col(color || '#bfe6ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  scene.add(m); beams.push({ m, t: life, life });
  const c = col(color || '#bfe6ff');
  for (let i = 0; i < 12; i++) { const k = i / 11; spark(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, (Math.random() - 0.5) * 40, Math.random() * 40, (Math.random() - 0.5) * 40, c, 14, 0.35, 0); }
}
const seenFx = new WeakSet();
function scanFx() {
  for (const f of game.fx) {
    if (seenFx.has(f)) continue; seenFx.add(f);
    if (f.type === 'text' || f.type === 'banner' || !Number.isFinite(f.x)) continue;
    const x = f.x, z = f.y, c = f.color || '#ffd890';
    switch (f.type) {
      case 'ring': case 'nova': case 'quake': case 'storm': case 'shout': groundRing(x, z, f.r || 130, c, 0.7); burst(x, z, c, 26, 160, 10); break;
      case 'heal': case 'groupheal': case 'revive': case 'levelup': case 'potion': column(x, z, f.type === 'levelup' ? '#ffe070' : '#9bf5a8', 30, 26); groundRing(x, z, 40, '#9bf5a8', 0.6); break;
      case 'bolt': case 'beam': case 'chain': case 'arrow': if (Number.isFinite(f.x2)) beam(x, z, f.x2, f.y2, c); else burst(x, z, c); break;
      case 'meteor': case 'smite': case 'shatter': case 'blast': groundRing(x, z, f.r || 110, c, 0.8); burst(x, z, c, 40, 220, 30); column(x, z, c, 20, 50); break;
      case 'sig': groundRing(f.cx ?? x, f.cy ?? z, 46, c, 0.5); burst(x, z, c, 22, 130, 36); break;
      case 'mobhit': case 'impact': case 'slash': case 'slashes': case 'crescent': case 'dash': case 'burst': burst(x, z, c, 14, 110, 34); break;
      case 'loot': column(x, z, '#ffe08a', 14, 10); break;
      default: burst(x, z, c, 8, 80, 30);
    }
  }
}
function stepFx(dt) {
  let n = 0;
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; if ((s.t -= dt) <= 0) { sparks.splice(i, 1); continue; } s.vy += s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vx *= 0.96; s.vz *= 0.96; }
  for (const s of sparks) { const k = s.t / s.life; sparkPos[n * 3] = s.x; sparkPos[n * 3 + 1] = s.y; sparkPos[n * 3 + 2] = s.z; sparkCol[n * 3] = s.c.r * k * 1.6; sparkCol[n * 3 + 1] = s.c.g * k * 1.6; sparkCol[n * 3 + 2] = s.c.b * k * 1.6; sparkSize[n] = s.size * (0.5 + k * 0.5); n++; }
  sparkGeo.setDrawRange(0, n); sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = sparkGeo.attributes.size.needsUpdate = true;
  for (const list of [rings, beams]) for (let i = list.length - 1; i >= 0; i--) {
    const r = list[i]; r.t -= dt; const k = Math.max(0, r.t / r.life);
    if (r.r) { const s = r.r * (1.15 - k * 0.85); r.m.scale.set(s, 1, s); }
    r.m.material.opacity = k;
    if (r.t <= 0) { scene.remove(r.m); r.m.material.dispose(); list.splice(i, 1); }
  }
}

// ---------- yazılar ve arayüz ----------
const ui = document.getElementById('ui');
const textPool = [];
function textEl() { const e = document.createElement('div'); e.className = 'yazi'; ui.appendChild(e); return e; }
const fxBirth = new WeakMap();
const P = new THREE.Vector3();
function toScreen(x, y, z) { P.set(x, y, z).project(camera); return P.z < 1 ? [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight] : null; }
function drawTexts() {
  let n = 0;
  for (const f of game.fx) {
    if (f.type !== 'text' || !f.text) continue;
    if (!fxBirth.has(f)) fxBirth.set(f, f.t);
    const t0 = fxBirth.get(f), age = t0 - f.t, wy = f.y + 62;
    const s = toScreen(f.x, H(f.x, wy) + 70 + age * 34, wy); if (!s) continue;
    const e = textPool[n] ||= textEl(); n++;
    e.textContent = f.text; e.style.color = f.color || '#fff'; e.style.fontSize = (f.size || 14) * 1.05 + 'px';
    e.style.opacity = Math.min(1, f.t * 2.5); e.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-50%)`; e.hidden = false;
  }
  for (let i = n; i < textPool.length; i++) textPool[i].hidden = true;
}
const $ = id => document.getElementById(id);
function bar(el, v, max) { el.style.width = Math.max(0, Math.min(100, v / max * 100)) + '%'; }
const MOB_NAMES = { kurt: 'Kurt', domuz: 'Yaban Domuzu', orumcek: 'Örümcek', iskelet: 'İskelet', akrep: 'Akrep', golem: 'Golem', yeti: 'Yeti', haydut: 'Haydut', mantar: 'Mantar', hayalet: 'Hayalet', ifrit: 'İfrit', drake: 'Ejder Yavrusu', ayi: 'Ayı', harpi: 'Harpi', kaktus: 'Kaktüs', kristal: 'Kristal' };
function drawHud() {
  const h = game.members[0];
  bar($('can'), h.hp, maxHp(game, h)); bar($('mp'), h.mp, maxMp(game, h));
  $('can-y').textContent = `${Math.ceil(h.hp)} / ${maxHp(game, h)}`;
  $('lv').textContent = `${ROLES[h.role].name} · Sv ${game.level}`;
  $('bolge').textContent = regionAt(h.x, h.y);
  const t = game.mobs.find(m => m.id === h.targetId && !m.dead);
  $('hedef').hidden = !t;
  if (t) { $('hedef-ad').textContent = `${t.name || MOB_NAMES[t.kind] || t.kind} · Sv ${t.lv}`; bar($('hedef-can'), t.hp, mobMax(t)); }
  for (let i = 0; i < 4; i++) {
    const { skill, rank } = skillAt(game, h, i), b = $('sk' + i);
    if (!b) continue;
    b.textContent = skill ? skill.name : '—'; b.disabled = !skill || !rank;
    const w = skill ? skillWait(h, i) / (skill.cd || 1) : 0;
    b.style.setProperty('--cd', Math.max(0, Math.min(1, w)) * 100 + '%');
  }
}
for (let i = 0; i < 4; i++) $('sk' + i).addEventListener('click', e => { e.stopPropagation(); game.manualSkill = true; castSkillNow(game, game.members[0], i); });
$('vur').addEventListener('click', e => { e.stopPropagation(); attackNearest(game); });

// ---------- kamera ve giriş ----------
const camS = { yaw: 0, pitch: 0.55, dist: MOBILE ? 300 : 340, tYaw: 0, tPitch: 0.55, tDist: MOBILE ? 300 : 340 };
const pts = new Map(); let drag = null, pinch0 = 0, dist0 = 0;
const cvs = renderer.domElement;
cvs.addEventListener('pointerdown', e => { cvs.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; else { drag = null; const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); dist0 = camS.tDist; } });
cvs.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); camS.tDist = Math.max(170, Math.min(900, dist0 * pinch0 / Math.max(1, d))); return; }
  if (!drag) return;
  const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved > 8) { camS.tYaw -= dx * 0.006; camS.tPitch = Math.max(0.22, Math.min(1.35, camS.tPitch + dy * 0.004)); }
});
const end = e => {
  pts.delete(e.pointerId);
  if (drag && drag.moved <= 8 && performance.now() - drag.t < 450) tap(e.clientX, e.clientY);
  drag = null;
};
cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; });
cvs.addEventListener('wheel', e => { e.preventDefault(); camS.tDist = Math.max(170, Math.min(900, camS.tDist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
const ray = new THREE.Raycaster(), NDC = new THREE.Vector2();
function tap(cx, cy) {
  // önce ekranda dokunulan yere en yakın canavar
  let best = null, bd = MOBILE ? 46 : 34;
  for (const [id, v] of views) {
    const m = v.mob; if (m.dead) continue;
    const s = toScreen(v.obj.position.x, v.obj.position.y + 22 * (v.obj.userData.size || 1), v.obj.position.z); if (!s) continue;
    const d = Math.hypot(s[0] - cx, s[1] - cy); if (d < bd) { bd = d; best = m; }
  }
  if (best) { attack(game, best.id); return; }
  NDC.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(NDC, camera);
  const hit = ray.intersectObject(ground)[0];
  if (hit) { moveTo(game, hit.point.x, hit.point.z); groundRing(hit.point.x, hit.point.z, 16, '#ffe9a8', 0.5); }
}
const keys = new Set();
addEventListener('keydown', e => { keys.add(e.key.toLowerCase()); const n = +e.key; if (n >= 1 && n <= 4) { game.manualSkill = true; castSkillNow(game, game.members[0], n - 1); } if (e.key === ' ') attackNearest(game); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function input() {
  let f = 0, s = 0;
  if (keys.has('w') || keys.has('arrowup')) f++; if (keys.has('s') || keys.has('arrowdown')) f--;
  if (keys.has('d') || keys.has('arrowright')) s++; if (keys.has('a') || keys.has('arrowleft')) s--;
  if (!f && !s) return { dx: 0, dy: 0 };
  const sy = Math.sin(camS.yaw), cy = Math.cos(camS.yaw);
  const dx = -sy * f + cy * s, dy = -cy * f - sy * s, l = Math.hypot(dx, dy);
  return { dx: dx / l, dy: dy / l };
}

// ---------- karakter ve canavar görünümleri ----------
const views = new Map(), heroViews = [];
const pool2 = {};
function syncChar(o, ent, dt, t, isHero) {
  const u = o.userData, y = H(ent.x, ent.y);
  const last = u.last || { x: ent.x, y: ent.y };
  const mv = Math.hypot(ent.x - last.x, ent.y - last.y);
  u.last = { x: ent.x, y: ent.y };
  u.speed = (u.speed || 0) * 0.8 + (dt > 0 ? mv / dt : 0) * 0.2;
  const moving = u.speed > 20 && mv > 0.01;
  if (mv > 0.3) u.face = Math.atan2(ent.y - last.y, ent.x - last.x);
  else if (ent.targetId != null || ent.engagedId != null) {
    const tm = game.mobs.find(m => m.id === (ent.engagedId ?? ent.targetId));
    if (tm) u.face = Math.atan2(tm.y - ent.y, tm.x - ent.x);
  }
  if (u.face == null) u.face = ent.heading ?? Math.PI / 2;
  const want = Math.PI / 2 - u.face;
  let d = want - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
  o.rotation.y += d * Math.min(1, dt * 12);
  o.position.set(ent.x, y, ent.y);
  u.phase = (u.phase + mv / (isHero ? 66 : 48 * (o.scale.x || 1))) % 1;
  // saldırı: bekleme sayacı birden dolunca yeni bir vuruş başlamıştır
  const cd = ent.cd ?? 0;
  if (u.prevCd != null && cd > u.prevCd + 0.05) u.atk = 0;
  u.prevCd = cd; u.atk = Math.min(9, u.atk + dt / 0.5);
  return moving;
}
function heroView(i) {
  const m = game.members[i], key = modelKey(m), have = heroViews[i];
  if (have && have.userData.key === key) return have;
  const md = MODEL_DATA[key];
  if (!md) { loadModel(key).then(d => { MODEL_DATA[key] = d; }); if (have) return have; }
  const o = makeCharacter(shade(ROLES[m.role].color), m.role, md ? { model: md } : { tex: true });
  o.userData.key = md ? key : null;
  if (have) { scene.remove(have); o.position.copy(have.position); o.rotation.copy(have.rotation); }
  scene.add(o); return heroViews[i] = o;
}
const MODEL_DATA = {};
function shade(hex) { const c = new THREE.Color(hex); c.lerp(new THREE.Color('#6a5a4a'), 0.45); return '#' + c.getHexString(); }
function updateHeroes(dt, t) {
  game.members.forEach((m, i) => {
    const o = heroView(i), u = o.userData, B = u.bones;
    const moving = syncChar(o, m, dt, t, true);
    resetPose(B);
    const sig = game.fx.find(f => f.type === 'sig' && f.memberId === m.id);
    if (m.down) { u.downT = (u.downT || 0) + dt; poseIdle(B, t); poseDown(B, u.downT); restArms(B); return; }
    u.downT = 0;
    if (moving) poseRun(B, u.phase); else poseIdle(B, t);
    if (sig && ['buyucu', 'sifaci', 'kam'].includes(m.role)) poseCast(B, 1 - sig.t / (sig.life || 0.7));
    else if (u.atk < 1) poseAttack(B, u.atk);
    restArms(B);
    const gem = B.handR.children[0]?.userData.gem; if (gem) gem.rotation.y += dt * 3;
  });
}
const VIEW_R = MOBILE ? 1700 : 2300, MOB_MAX = MOBILE ? 32 : 70;
function updateMobs(dt, t) {
  const h = game.members[0], live = new Set();
  // telefonda yalnız en yakın canavarlar çizilir; uzaktakiler zaten sisin içinde kalır
  const near = [];
  for (const m of game.mobs) {
    if (m.dead) continue;
    const d = (m.x - h.x) ** 2 + (m.y - h.y) ** 2;
    if (d < VIEW_R * VIEW_R) near.push([d, m]);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, m] of near.slice(0, MOB_MAX)) {
    live.add(m.id);
    let v = views.get(m.id);
    if (!v) {
      const list = pool2[m.kind] ||= [];
      const obj = list.pop() || makeMob(m.kind);
      const k = m.world ? 3 : m.boss ? 2.1 : 1;
      obj.userData.size = (MOB_LOOK[m.kind]?.s || 1) * k;
      obj.scale.setScalar((MOB_LOOK[m.kind]?.s || 1) * k); obj.userData.last = null; obj.userData.prevCd = null; obj.userData.seed = m.id % 97;
      scene.add(obj); v = { obj, mob: m }; views.set(m.id, v);
    }
    v.mob = m;
    const moving = syncChar(v.obj, m, dt, t, false);
    animMob(v.obj, t, moving, v.obj.userData.atk);
  }
  for (const [id, v] of views) if (!live.has(id)) {
    // ölen canavar: kısa bir parıltı, sonra havuza döner
    if (v.mob.dead) burst(v.obj.position.x, v.obj.position.z, '#ffe2b0', 10, 70, 12);
    scene.remove(v.obj); (pool2[v.mob.kind] ||= []).push(v.obj); views.delete(id);
  }
  // seçili hedefin altında dönen halka
  const tm = views.get(h.targetId);
  selRing.visible = !!tm;
  if (tm) { const s = 26 * (tm.obj.userData.size || 1); selRing.position.set(tm.obj.position.x, tm.obj.position.y + 2, tm.obj.position.z); selRing.scale.set(s, 1, s); selRing.rotation.y += dt * 2; selRing.material.color.set(h.engagedId === h.targetId ? 0xff5f4d : 0xffd15c); }
  destMark.visible = !!h.dest;
  if (h.dest) { const s = 12 + Math.sin(t * 8) * 2; destMark.position.set(h.dest.x, H(h.dest.x, h.dest.y) + 2, h.dest.y); destMark.scale.set(s, 1, s); }
}
const dashRing = new THREE.RingGeometry(0.8, 1, 40, 1, 0, Math.PI * 1.7); dashRing.rotateX(-Math.PI / 2);
const selRing = new THREE.Mesh(dashRing, new THREE.MeshBasicMaterial({ color: 0xffd15c, transparent: true, opacity: 0.9, depthWrite: false })); scene.add(selRing);
const destMark = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.8, depthWrite: false })); scene.add(destMark);

// ---------- ortam: biyoma göre sis ve ışık rengi ----------
const MOOD = {
  meadow: ['#b9cdd6', '#4f84bf', '#fff0d8', 1.75], snow: ['#d6e2ec', '#7aa2c8', '#f4f8ff', 1.6], desert: ['#e4cfa4', '#6a9acb', '#ffe8c0', 1.95],
  lava: ['#6a3a30', '#2a1a20', '#ff9a6a', 1.3], cursed: ['#5a5068', '#2a2438', '#c8b8ff', 1.0], swamp: ['#7a8270', '#3a4a48', '#e0e8c8', 1.1],
  mushroom: ['#6a5a84', '#2e2448', '#e8d0ff', 1.1], forest: ['#8aa088', '#3a5a6a', '#f0f0d0', 1.4], war: ['#6a4a48', '#2a1a24', '#ffb88a', 1.25],
  canyon: ['#c89a78', '#5a7aa8', '#ffd8b0', 1.8], steppe: ['#d8c8a0', '#5a8ac0', '#fff0d0', 1.85], rock: ['#a8a090', '#5a80b0', '#fff0d8', 1.7]
};
const fogC = new THREE.Color(), topC = new THREE.Color(), sunC = new THREE.Color();
function mood(dt) {
  const h = game.members[0], b = biomeAt(h.x, h.y), m = MOOD[b] || MOOD.meadow, k = Math.min(1, dt * 0.8);
  fogC.lerp(col(m[0]), k); topC.lerp(col(m[1]), k); sunC.lerp(col(m[2]), k);
  scene.fog.color.copy(fogC); skyU.hor.value.copy(fogC); skyU.top.value.copy(topC);
  sun.color.copy(sunC); sun.intensity += (m[3] - sun.intensity) * k;
  hemi.groundColor.copy(fogC).multiplyScalar(0.45);
}

// ---------- döngü ----------
let last = performance.now(), clock = 0, fpsT = 0, fpsN = 0;
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sparkMat.uniforms.scale.value = innerHeight * renderer.getPixelRatio() * 0.9; }
addEventListener('resize', resize);
function frame(now, fixedDt) {
  const dt = fixedDt ?? Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  step(game, dt, input());
  const h = game.members[0];
  if (!patchAt || Math.abs(h.x - patchAt.x) > 650 || Math.abs(h.y - patchAt.y) > 650) {
    const cx = Math.round(h.x / 50) * 50, cy = Math.round(h.y / 50) * 50;
    buildGround(cx, cy); fillDecor(cx, cy, 2700);
  }
  scanFx(); stepFx(dt);
  updateHeroes(dt, clock); updateMobs(dt, clock); mood(dt);
  // kamera: karakterin arkasında ve yukarısında, yumuşak takip
  const kk = Math.min(1, dt * 8);
  camS.yaw += (camS.tYaw - camS.yaw) * kk; camS.pitch += (camS.tPitch - camS.pitch) * kk; camS.dist += (camS.tDist - camS.dist) * kk;
  const hv = heroViews[0].position, tx = hv.x, ty = hv.y + 34, tz = hv.z;
  let cx = tx + Math.sin(camS.yaw) * Math.cos(camS.pitch) * camS.dist, cz = tz + Math.cos(camS.yaw) * Math.cos(camS.pitch) * camS.dist;
  let cy = ty + Math.sin(camS.pitch) * camS.dist;
  cy = Math.max(cy, H(cx, cz) + 24);
  camera.position.set(cx, cy, cz); camera.lookAt(tx, ty, tz);
  sky.position.copy(camera.position);
  sun.position.set(tx + SUN_DIR.x * 1400, ty + SUN_DIR.y * 1400, tz + SUN_DIR.z * 1400); sun.target.position.set(tx, ty, tz);
  renderer.render(scene, camera);
  drawTexts(); drawHud();
  fpsN++; fpsT += dt; if (fpsT > 1) { $('fps').textContent = Math.round(fpsN / fpsT) + ' fps'; fpsN = 0; fpsT = 0; }
}
window.frame3d = frame; window.cam3d = camS; window.r3dInfo = () => renderer.info.render;
new THREE.GLTFLoader().load('savasci-e.glb', gltf => {
  gltf.scene.traverse(o => { if (o.isMesh && !BASE_GEO) { BASE_GEO = o.geometry; BASE_TEX = o.material; } });
  if (BASE_TEX.map) BASE_TEX.map.anisotropy = 4;
  buildRig(BASE_GEO);       // ağırlıklar bir kez hesaplanır, tüm karakterler paylaşır
  buildTown(); resize();
  $('yukleniyor').hidden = true;
  window.ready3d = true;
  if (!Q.has('elle')) { const loop = t => { frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}, undefined, e => { $('yukleniyor').textContent = 'Model yüklenemedi: ' + e.message; });
})();
