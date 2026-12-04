// Basit otomatik iskelet: OBJ'deki duran karaktere kemik yerleştirir, her köşeye en yakın kemiklerden ağırlık verir.
// Model +z'ye bakar, y yukarı, boy ~1.9 birim. Eklem yerleri modelin ölçülerinden tahmin edilir.
var J = {
  hips: [0, 0.95, 0], spine: [0, 1.18, 0], chest: [0, 1.38, 0], neck: [0, 1.6, 0.0], head: [0, 1.7, 0.02], headTop: [0, 1.9, 0.02],
  shL: [0.21, 1.48, -0.02], elL: [0.33, 1.17, -0.03], wrL: [0.37, 0.93, -0.01], haL: [0.38, 0.8, 0.0],
  shR: [-0.21, 1.48, -0.02], elR: [-0.33, 1.17, -0.03], wrR: [-0.37, 0.93, -0.01], haR: [-0.38, 0.8, 0.0],
  upL: [0.13, 0.93, 0], knL: [0.15, 0.5, 0.0], anL: [0.15, 0.12, -0.02], toL: [0.15, 0.03, 0.26],
  upR: [-0.13, 0.93, 0], knR: [-0.15, 0.5, 0.0], anR: [-0.15, 0.12, -0.02], toR: [-0.15, 0.03, 0.26]
};
// kemik: ad, ebeveyn, baş eklemi, uç eklemi, hangi köşeleri etkileyebilir
const BONES = [
  ['root', null, 'hips', 'spine', () => 1],
  ['spine', 'root', 'spine', 'chest', (p, J) => p.y > J.hips[1]],
  ['chest', 'spine', 'chest', 'neck', (p, J) => p.y > J.spine[1] - 0.08],
  ['neck', 'chest', 'neck', 'head', (p, J) => p.y > J.neck[1] - 0.1 && Math.abs(p.x) < J.shL[0] * 0.75],
  ['head', 'neck', 'head', 'headTop', (p, J) => p.y > J.neck[1] - 0.02 && Math.abs(p.x) < J.shL[0] * 0.75],
  ['upperArmL', 'chest', 'shL', 'elL', (p, J) => p.x > J.shL[0] * 0.8 && p.y > J.wrL[1] - 0.1],
  ['foreArmL', 'upperArmL', 'elL', 'wrL', (p, J) => p.x > (J.shL[0] + J.elL[0]) / 2 && p.y < (J.shL[1] + J.elL[1]) / 2 + 0.02],
  ['handL', 'foreArmL', 'wrL', 'haL', (p, J) => p.x > (J.elL[0] + J.wrL[0]) / 2 && p.y < (J.elL[1] + J.wrL[1]) / 2 + 0.02],
  ['upperArmR', 'chest', 'shR', 'elR', (p, J) => p.x < J.shR[0] * 0.8 && p.y > J.wrR[1] - 0.1],
  ['foreArmR', 'upperArmR', 'elR', 'wrR', (p, J) => p.x < (J.shR[0] + J.elR[0]) / 2 && p.y < (J.shR[1] + J.elR[1]) / 2 + 0.02],
  ['handR', 'foreArmR', 'wrR', 'haR', (p, J) => p.x < (J.elR[0] + J.wrR[0]) / 2 && p.y < (J.elR[1] + J.wrR[1]) / 2 + 0.02],
  ['thighL', 'root', 'upL', 'knL', (p, J) => p.x > -0.03 && p.y < J.hips[1] + 0.05 && p.x < J.shL[0] * 1.6],
  ['shinL', 'thighL', 'knL', 'anL', (p, J) => p.x > 0.0 && p.y < J.knL[1] + 0.1 && p.x < J.shL[0] * 1.6],
  ['footL', 'shinL', 'anL', 'toL', (p, J) => p.x > 0.0 && p.y < J.anL[1] + 0.08],
  ['thighR', 'root', 'upR', 'knR', (p, J) => p.x < 0.03 && p.y < J.hips[1] + 0.05 && p.x > J.shR[0] * 1.6],
  ['shinR', 'thighR', 'knR', 'anR', (p, J) => p.x < 0.0 && p.y < J.knR[1] + 0.1 && p.x > J.shR[0] * 1.6],
  ['footR', 'shinR', 'anR', 'toR', (p, J) => p.x < 0.0 && p.y < J.anR[1] + 0.08]
];
function segDist(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p.x - a[0], p.y - a[1], p.z - a[2]];
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}
function buildRig(geometry, J = window.J) {
  const bones = {}, list = [];
  for (const [name, parent, from] of BONES) {
    const b = new THREE.Bone(); b.name = name; const w = J[from];
    if (parent) { const pw = J[BONES.find(x => x[0] === parent)[2]]; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); bones[parent].add(b); }
    else b.position.set(w[0], w[1], w[2]);
    bones[name] = b; list.push(b);
  }
  const pos = geometry.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const cand = [];
    BONES.forEach(([name, , a, b, ok], k) => {
      if (!ok(p, J)) return;
      const d = segDist(p, J[a], J[b]);
      cand.push([k, Math.exp(-(d * d) / (2 * 0.055 * 0.055)) + 1e-6]);
    });
    if (!cand.length) cand.push([0, 1]);
    // Ceket eteği: bacak ekseninden uzaktaki etek köşeleri bacakla birlikte yırtılmasın diye çoğunlukla gövdeye (kök) bağlanır
    if (p.y > J.knL[1] - 0.2 && p.y < J.hips[1] + 0.05) {
      const legD = Math.min(segDist(p, J.upL, J.knL), segDist(p, J.upR, J.knR), segDist(p, J.knL, J.anL), segDist(p, J.knR, J.anR));
      const skirt = Math.max(0, Math.min(1, (legD - 0.06) / 0.07)) * Math.max(0, Math.min(1, (p.y - (J.knL[1] - 0.2)) / 0.25));
      if (skirt > 0) {
        for (const c of cand) if (/thigh|shin/.test(BONES[c[0]][0])) c[1] *= (1 - skirt);
        const root = cand.find(c => c[0] === 0); if (root) root[1] += skirt; else cand.push([0, skirt + 1e-6]);
      }
    }
    cand.sort((x, y) => y[1] - x[1]);
    const top = cand.slice(0, 4), s = top.reduce((q, x) => q + x[1], 0);
    top.forEach(([k, w], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = w / s; });
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return { bones, list, skeleton: new THREE.Skeleton(list) };
}
// Yürüme: kalça +x ekseninde (öne adım = negatif açı değil; +z ileri olduğu için x ekseninde negatif açı bacağı öne alır)
function poseWalk(B, t) {
  const f = 1.05, p = (t * f) % 1, ease = x => x * x * (3 - 2 * x), A = 0.34;
  const leg = q => {
    if (q < 0.5) { const s = q / 0.5; return [-A + 2 * A * s, 0.05 + Math.max(0, s - 0.7) * 1.0, -0.1 + 0.6 * Math.max(0, s - 0.75)]; }
    const s = (q - 0.5) / 0.5, e = ease(s);
    return [A - 2 * A * e - 0.25 * Math.sin(s * Math.PI), 1.25 * Math.sin(Math.min(1, s * 1.15) * Math.PI) + 0.1 * (1 - s), 0.2 * Math.sin(s * Math.PI) - 0.1];
  };
  const [hl, kl, al] = leg(p), [hr, kr, ar] = leg((p + 0.5) % 1), st = (p % 0.5) / 0.5;
  B.thighL.rotation.x = hl; B.shinL.rotation.x = kl; B.footL.rotation.x = -al;
  B.thighR.rotation.x = hr; B.shinR.rotation.x = kr; B.footR.rotation.x = -ar;
  B.root.position.y = (B.root.userData.hy ?? J.hips[1]) - 0.035 * Math.sin(st * Math.PI) * -1 - 0.02;
  B.root.rotation.y = 0.08 * Math.sin(p * 2 * Math.PI);
  B.chest.rotation.y = -0.14 * Math.sin(p * 2 * Math.PI); B.spine.rotation.x = 0.06;
  const arm = q => Math.sin((q - 0.1) * 2 * Math.PI);
  B.upperArmL.rotation.x = 0.45 * arm(p + 0.5) ; B.upperArmR.rotation.x = 0.45 * arm(p);
  B.upperArmL.rotation.z = 0.08; B.upperArmR.rotation.z = -0.08;
  B.foreArmL.rotation.x = -0.25 - 0.3 * Math.max(0, -arm(p + 0.5)); B.foreArmR.rotation.x = -0.25 - 0.3 * Math.max(0, -arm(p));
  B.head.rotation.x = -0.04; B.head.rotation.y = 0.06 * Math.sin(p * 2 * Math.PI);
}
function poseAttack(B, q) {   // 0..1 kılıç inişi (sağ kol)
  const up = Math.min(1, q / 0.35), down = Math.max(0, Math.min(1, (q - 0.35) / 0.2)), back = Math.max(0, (q - 0.55) / 0.45), e = x => 1 - Math.pow(1 - x, 3);
  const a = q < 0.35 ? -2.7 * e(up) : q < 0.55 ? -2.7 + 3.6 * e(down) : 0.9 * (1 - e(back));
  B.upperArmR.rotation.x = a; B.foreArmR.rotation.x = q < 0.35 ? -0.8 * e(up) : -0.2;
  B.spine.rotation.x = q < 0.35 ? -0.1 * e(up) : q < 0.55 ? -0.1 + 0.4 * e(down) : 0.3 * (1 - e(back));
  B.chest.rotation.y = q < 0.35 ? 0.35 * e(up) : 0.35 - 0.6 * Math.min(1, (q - 0.35) / 0.25);
  B.thighR.rotation.x = -0.35 * Math.sin(Math.min(1, q * 1.6) * Math.PI); B.shinR.rotation.x = 0.3 * Math.sin(Math.min(1, q * 1.6) * Math.PI);
  B.thighL.rotation.x = 0.25 * Math.sin(Math.min(1, q * 1.6) * Math.PI);
  B.root.position.y = (B.root.userData.hy ?? J.hips[1]) - 0.05 * Math.sin(Math.min(1, q * 1.4) * Math.PI);
  B.upperArmL.rotation.x = -0.3 * Math.sin(q * Math.PI); B.upperArmL.rotation.z = 0.25;
}
