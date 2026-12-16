// Street furniture & set dressing: bistro sets, parasol, lamps, string lights, bench + cat,
// chalkboard, jetty, picket fences, bunting flags, crates, hanging sign bracket helpers.
import * as THREE from 'three';
import {
  LAYOUT, Kit, mat4, catenaryPoints, rand, TAU,
} from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (base, x, y, z, rx = 0, ry = 0, rz = 0) => base.clone().multiply(mat4(x, y, z, rx, ry, rz));

/* ------------------------------------------------------------------ */
/* bistro table                                                        */
/* ------------------------------------------------------------------ */
function addTable(kit, ctx, x, z, yaw, opts = {}) {
  const base = mat4(x, 0, z, 0, yaw, 0);
  const A = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => at(base, lx, ly, lz, rx, ry, rz);

  kit.add('woodWarm', new THREE.CylinderGeometry(0.44, 0.44, 0.055, 22), A(0, 0.74, 0));
  kit.add('woodTrim', new THREE.TorusGeometry(0.435, 0.022, 6, 26), A(0, 0.735, 0, Math.PI / 2, 0, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.19, 0.19, 0.05, 14), A(0, 0.69, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.042, 0.056, 0.68, 10), A(0, 0.36, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.25, 0.3, 0.05, 16), A(0, 0.028, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.075, 0.095, 0.1, 10), A(0, 0.105, 0));

  const top = 0.7675;
  // plate with croissant
  kit.add('plateWhite', new THREE.CylinderGeometry(0.125, 0.105, 0.016, 18), A(0.17, top + 0.009, 0.14));
  kit.add('breadMid', new THREE.TorusGeometry(0.048, 0.028, 6, 12, 4.3), A(0.17, top + 0.046, 0.14, Math.PI / 2, 0, 0.8));
  kit.add('breadLight', new THREE.TorusGeometry(0.036, 0.022, 6, 10, 4.3), A(0.2, top + 0.05, 0.115, Math.PI / 2, 0, 2.2));
  // coffee cup + saucer
  kit.add('plateWhite', new THREE.CylinderGeometry(0.078, 0.06, 0.014, 16), A(-0.19, top + 0.008, 0.13));
  kit.add('plateWhite', new THREE.CylinderGeometry(0.048, 0.038, 0.085, 14), A(-0.19, top + 0.055, 0.13));
  kit.add('coffee', new THREE.CylinderGeometry(0.04, 0.04, 0.008, 14), A(-0.19, top + 0.094, 0.13));
  kit.add('plateWhite', new THREE.TorusGeometry(0.026, 0.009, 5, 12), A(-0.137, top + 0.058, 0.13, 0, Math.PI / 2, 0));
  // little vase
  kit.add('glassClear', new THREE.CylinderGeometry(0.033, 0.05, 0.13, 10), A(-0.05, top + 0.066, -0.17));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    const p = V(-0.05 + Math.sin(a) * 0.035, top + 0.15 + (i % 2) * 0.035, -0.17 + Math.cos(a) * 0.035).applyMatrix4(base);
    ctx.addFlower(p.x, p.y, p.z, ctx.randColor(), 0.9);
  }

  if (opts.parasol) {
    kit.add('woodWarm', new THREE.CylinderGeometry(0.026, 0.032, 2.38, 8), A(0, 1.25, 0));
    kit.add('iron', new THREE.CylinderGeometry(0.2, 0.24, 0.045, 12), A(0, 0.025, 0));
    kit.add('parasol', new THREE.CylinderGeometry(0.045, 1.04, 0.33, 8, 1, true), A(0, 2.21, 0));
    kit.add('brass', new THREE.SphereGeometry(0.055, 8, 6), A(0, 2.4, 0));
    // 8 rib tips
    for (let k = 0; k < 8; k++) {
      const a = k * (Math.PI / 4) + Math.PI / 8;
      kit.add('woodTrim', new THREE.SphereGeometry(0.032, 6, 5), A(Math.sin(a) * 1.04, 2.062, Math.cos(a) * 1.04));
    }
  }
}

function addChair(kit, x, z, yaw) {
  const base = mat4(x, 0, z, 0, yaw, 0);
  const A = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => at(base, lx, ly, lz, rx, ry, rz);
  kit.add('woodWarm', new THREE.BoxGeometry(0.36, 0.045, 0.36), A(0, 0.455, 0));
  kit.add('cushion', new THREE.BoxGeometry(0.31, 0.036, 0.31), A(0, 0.492, 0));
  for (const sx of [-1, 1]) {
    kit.add('iron', new THREE.CylinderGeometry(0.02, 0.024, 0.45, 8), A(sx * 0.155, 0.225, 0.155));
    kit.add('iron', new THREE.CylinderGeometry(0.021, 0.025, 0.94, 8), A(sx * 0.165, 0.47, -0.16, -0.1, 0, 0));
  }
  kit.add('iron', new THREE.CylinderGeometry(0.014, 0.014, 0.31, 6), A(0, 0.2, 0.0, 0, 0, Math.PI / 2));
  kit.add('iron', new THREE.CylinderGeometry(0.014, 0.014, 0.31, 6), A(0, 0.2, -0.12, 0, 0, Math.PI / 2));
  kit.add('woodWarm', new THREE.BoxGeometry(0.37, 0.085, 0.035), A(0, 0.865, -0.205, -0.1, 0, 0));
  kit.add('woodWarm', new THREE.BoxGeometry(0.37, 0.06, 0.03), A(0, 0.7, -0.19, -0.1, 0, 0));
}

/* ------------------------------------------------------------------ */
/* street lamp                                                         */
/* ------------------------------------------------------------------ */
function addLamp(kit, ctx, x, z) {
  const base = mat4(x, 0, z, 0, 0, 0);
  const A = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => at(base, lx, ly, lz, rx, ry, rz);
  kit.add('stoneDark', new THREE.CylinderGeometry(0.13, 0.18, 0.24, 8), A(0, 0.12, 0));
  kit.add('stoneDark', new THREE.CylinderGeometry(0.1, 0.13, 0.1, 8), A(0, 0.29, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.042, 0.062, 2.36, 10), A(0, 1.5, 0));
  kit.add('iron', new THREE.TorusGeometry(0.065, 0.022, 6, 14), A(0, 0.5, 0, Math.PI / 2, 0, 0));
  kit.add('iron', new THREE.TorusGeometry(0.055, 0.018, 6, 14), A(0, 2.05, 0, Math.PI / 2, 0, 0));
  // lantern
  kit.add('iron', new THREE.CylinderGeometry(0.135, 0.07, 0.06, 6), A(0, 2.7, 0));
  kit.add('lampGlass', new THREE.CylinderGeometry(0.085, 0.12, 0.31, 6), A(0, 2.885, 0));
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3;
    kit.add('iron', new THREE.BoxGeometry(0.022, 0.32, 0.022), A(Math.sin(a) * 0.105, 2.885, Math.cos(a) * 0.105, 0, a, 0.07));
  }
  kit.add('iron', new THREE.ConeGeometry(0.2, 0.15, 6), A(0, 3.115, 0));
  kit.add('brass', new THREE.SphereGeometry(0.045, 8, 6), A(0, 3.215, 0));
  kit.add('iron', new THREE.CylinderGeometry(0.012, 0.012, 0.1, 5), A(0, 3.28, 0));
  ctx.addLocalLight(x, 2.9, z, 0xffb060, 5.0, 6.5);
  return V(x, 3.06, z);
}

/* ------------------------------------------------------------------ */
/* string lights (catenary wire + glowing bulbs)                       */
/* ------------------------------------------------------------------ */
function addStringLights(kit, A, B, sag, spacing = 0.31) {
  const pts = catenaryPoints(A, B, sag, 18);
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, 26, 0.012, 5, false);
  kit.add('ironDark', tube, null);
  const len = curve.getLength();
  const n = Math.max(2, Math.floor(len / spacing));
  for (let i = 1; i < n; i++) {
    const p = curve.getPointAt(i / n);
    kit.add('iron', new THREE.CylinderGeometry(0.018, 0.022, 0.05, 6), mat4(p.x, p.y - 0.03, p.z));
    kit.add('bulb', new THREE.SphereGeometry(0.056, 10, 8), mat4(p.x, p.y - 0.092, p.z));
  }
}

/* ------------------------------------------------------------------ */
/* picket fence between two ground points                              */
/* ------------------------------------------------------------------ */
function addFence(kit, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const base = mat4(x1, 0, z1, 0, yaw, 0);
  // local +Z runs along the fence
  const posts = Math.max(2, Math.round(len / 0.85) + 1);
  for (let i = 0; i < posts; i++) {
    const t = (i / (posts - 1)) * len;
    kit.add('fenceWhite', new THREE.BoxGeometry(0.1, 0.86, 0.1), at(base, 0, 0.43, t));
    kit.add('fenceWhite', new THREE.SphereGeometry(0.075, 8, 6), at(base, 0, 0.9, t, 0, 0, 0));
  }
  for (const y of [0.27, 0.6]) {
    kit.add('fenceWhite', new THREE.BoxGeometry(0.045, 0.065, len), at(base, 0.03, y, len / 2));
  }
  const pickets = Math.floor(len / 0.145);
  for (let i = 0; i <= pickets; i++) {
    const t = (i / pickets) * len;
    kit.add('fenceWhite', new THREE.BoxGeometry(0.03, 0.6, 0.078), at(base, 0.045, 0.31, t));
    kit.add('fenceWhite', new THREE.ConeGeometry(0.052, 0.1, 4), at(base, 0.045, 0.66, t, 0, Math.PI / 4, 0));
  }
}

/* ------------------------------------------------------------------ */
/* jetty over the pond                                                 */
/* ------------------------------------------------------------------ */
function addJetty(kit, x, z, yaw, length = 1.28) {
  const base = mat4(x, 0, z, 0, yaw, 0);
  const A = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => at(base, lx, ly, lz, rx, ry, rz);
  for (const sx of [-0.13, 0.13]) {
    kit.add('woodTrim', new THREE.BoxGeometry(0.075, 0.075, length + 0.16), A(sx, 0.04, length / 2));
  }
  const planks = 6;
  for (let i = 0; i < planks; i++) {
    const pz = 0.06 + (i + 0.5) * (length / planks);
    kit.add('woodWarm', new THREE.BoxGeometry(0.42, 0.045, length / planks - 0.035), A(rand(kit._rng || Math.random, -0.015, 0.015), 0.1, pz, 0, rand(kit._rng || Math.random, -0.04, 0.04), 0));
  }
  for (const sx of [-0.2, 0.2]) for (const pz of [0.16, length - 0.08]) {
    kit.add('woodTrim', new THREE.CylinderGeometry(0.036, 0.04, 0.86, 8), A(sx, -0.2, pz));
    kit.add('woodTrim', new THREE.CylinderGeometry(0.048, 0.048, 0.04, 8), A(sx, 0.24, pz));
  }
}

/* ------------------------------------------------------------------ */
/* the café cat                                                        */
/* ------------------------------------------------------------------ */
function buildCat(ctx) {
  const { mats } = ctx;
  const g = new THREE.Group();
  const mk = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    return m;
  };
  mk(new THREE.SphereGeometry(0.16, 14, 10), mats.catFur, 0, 0.2, 0, 0, 0, 0, 1.0, 1.2, 1.12);
  mk(new THREE.SphereGeometry(0.11, 12, 8), mats.catCream, 0, 0.2, 0.075, 0, 0, 0, 0.9, 1.05, 0.8);
  mk(new THREE.SphereGeometry(0.125, 14, 10), mats.catFur, 0, 0.43, 0.06);
  mk(new THREE.SphereGeometry(0.06, 10, 8), mats.catCream, 0, 0.39, 0.155, 0, 0, 0, 1.2, 0.8, 0.85);
  mk(new THREE.SphereGeometry(0.02, 6, 5), mats.lotus, 0, 0.405, 0.212);
  for (const sx of [-1, 1]) {
    mk(new THREE.ConeGeometry(0.052, 0.115, 6), mats.catFur, sx * 0.078, 0.545, 0.045, 0, 0, -sx * 0.2);
    mk(new THREE.ConeGeometry(0.03, 0.07, 6), mats.lotus, sx * 0.078, 0.545, 0.062, 0.15, 0, -sx * 0.2);
    mk(new THREE.SphereGeometry(0.021, 8, 6), mats.dark, sx * 0.05, 0.455, 0.168);
    mk(new THREE.SphereGeometry(0.05, 10, 8), mats.catCream, sx * 0.078, 0.058, 0.15, 0, 0, 0, 0.9, 0.9, 1.35);
    mk(new THREE.SphereGeometry(0.03, 8, 6), mats.lotus, sx * 0.078, 0.062, 0.216, 0, 0, 0, 1, 0.7, 1.1);
  }
  // tail (its own pivot for a lazy sway)
  const tail = new THREE.Group();
  tail.position.set(0, 0.09, -0.14);
  const curve = new THREE.CatmullRomCurve3([
    V(0, 0, 0), V(0.07, 0.015, -0.16), V(0.24, 0.02, -0.2), V(0.38, 0.03, -0.1), V(0.4, 0.1, 0.02),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.038, 7, false), mats.catFur);
  tailMesh.castShadow = true;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.catCream);
  tip.position.set(0.4, 0.1, 0.02);
  tail.add(tailMesh, tip);
  g.add(tail);
  ctx.updaters.push((t) => {
    tail.rotation.y = Math.sin(t * 1.1) * 0.35 + Math.sin(t * 0.37) * 0.2;
    tail.rotation.x = Math.sin(t * 0.8 + 1.0) * 0.08;
  });
  return g;
}

/* ------------------------------------------------------------------ */
export function buildProps(ctx) {
  const { mats, rng } = ctx;
  const group = new THREE.Group();
  group.name = 'props';
  const kit = new Kit();
  kit._rng = rng;

  /* --- bistro sets --- */
  addTable(kit, ctx, 0.45, 3.3, 0.35, {});
  addChair(kit, -0.24, 3.28, 1.62);
  addChair(kit, 0.64, 4.02, 3.36);
  addTable(kit, ctx, 2.05, 3.5, -0.3, { parasol: true });
  addChair(kit, 1.32, 3.42, 1.44);
  addChair(kit, 2.3, 4.2, 3.44);

  /* --- A-frame chalkboard --- */
  {
    const base = mat4(-0.58, 0, 4.62, 0, 0.32, 0);
    const front = at(base, 0, 0.52, 0.135, -0.2, 0, 0);
    const back = at(base, 0, 0.52, -0.135, 0.2, 0, 0);
    kit.add('woodDark', new THREE.BoxGeometry(0.58, 0.8, 0.045), front);
    kit.add('chalkFace', new THREE.PlaneGeometry(0.46, 0.68), front.clone().multiply(mat4(0, 0, 0.026)));
    kit.add('woodDark', new THREE.BoxGeometry(0.58, 0.8, 0.045), back);
    kit.add('chalkFace', new THREE.PlaneGeometry(0.46, 0.68), back.clone().multiply(mat4(0, 0, -0.026, 0, Math.PI, 0)));
    kit.add('woodTrim', new THREE.CylinderGeometry(0.028, 0.028, 0.62, 8), at(base, 0, 0.944, 0, 0, 0, Math.PI / 2));
    for (const sx of [-1, 1]) kit.add('iron', new THREE.BoxGeometry(0.03, 0.05, 0.03), at(base, sx * 0.26, 0.05, 0.17));
  }

  /* --- street lamps --- */
  const lamp1 = addLamp(kit, ctx, -1.95, 5.32);
  const lamp2 = addLamp(kit, ctx, 5.9, 0.78);

  /* --- string light pole near pond + 3 spans --- */
  const polePos = V(5.55, 0, 5.32);
  kit.add('woodTrim', new THREE.CylinderGeometry(0.05, 0.072, 3.05, 8), mat4(polePos.x, 1.525, polePos.z));
  kit.add('woodTrim', new THREE.SphereGeometry(0.085, 8, 6), mat4(polePos.x, 3.07, polePos.z));
  kit.add('stoneDark', new THREE.CylinderGeometry(0.12, 0.15, 0.14, 8), mat4(polePos.x, 0.07, polePos.z));
  const wm = LAYOUT.windmill, cf = LAYOUT.cafe;
  const windCornerL = V(wm[0] - 0.98, 3.5, wm[2] + 2.37);
  const windCornerR = V(wm[0] + 0.98, 3.5, wm[2] + 2.37);
  const cafeCornerL = V(cf[0] - 1.66, 2.62, cf[2] + 1.84);
  const cafeCornerR = V(cf[0] + 1.62, 2.62, cf[2] + 1.84);
  addStringLights(kit, windCornerL, cafeCornerL, 0.42, 0.3);
  addStringLights(kit, windCornerL, lamp1, 0.62, 0.33);
  addStringLights(kit, cafeCornerR, V(polePos.x - 0.02, 2.98, polePos.z - 0.02), 0.5, 0.31);

  /* --- bunting flags above the café --- */
  {
    const A = V(cf[0] - 1.8, 2.76, cf[2] + 1.86);
    const B = V(cf[0] + 1.66, 2.76, cf[2] + 1.86);
    const pts = catenaryPoints(A, B, 0.24, 16);
    const curve = new THREE.CatmullRomCurve3(pts);
    kit.add('ironDark', new THREE.TubeGeometry(curve, 20, 0.009, 4, false), null);
    const tri = new THREE.Shape();
    tri.moveTo(-0.072, 0); tri.lineTo(0.072, 0); tri.lineTo(0, -0.18); tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    const keys = ['buntingA', 'buntingB', 'buntingC', 'buntingD', 'buntingB', 'buntingA', 'buntingC'];
    const n = 19;
    for (let i = 1; i < n; i++) {
      const p = curve.getPointAt(i / n);
      kit.add(keys[i % keys.length], triGeo, mat4(p.x, p.y - 0.005, p.z + (i % 2 ? 0.012 : -0.012)));
    }
  }

  /* --- bench under the big tree + cat --- */
  {
    const bx = -4.32, bz = 3.72, yaw = 0.86;
    const base = mat4(bx, 0, bz, 0, yaw, 0);
    const A = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => at(base, lx, ly, lz, rx, ry, rz);
    for (const z of [-0.145, 0, 0.145]) kit.add('woodWarm', new THREE.BoxGeometry(1.32, 0.055, 0.125), A(0, 0.46, z));
    for (const y of [0.74, 0.9]) kit.add('woodWarm', new THREE.BoxGeometry(1.32, 0.11, 0.05), A(0, y, -0.225 - (y - 0.74) * 0.12, -0.12, 0, 0));
    for (const sx of [-0.56, 0.56]) {
      kit.add('ironDark', new THREE.BoxGeometry(0.065, 0.46, 0.065), A(sx, 0.23, 0.15));
      kit.add('ironDark', new THREE.BoxGeometry(0.065, 0.95, 0.065), A(sx, 0.475, -0.19, -0.12, 0, 0));
      kit.add('ironDark', new THREE.BoxGeometry(0.065, 0.6, 0.065), A(sx, 0.3, -0.02));
      kit.add('ironDark', new THREE.BoxGeometry(0.065, 0.05, 0.4), A(sx, 0.66, 0.02));
    }
    // cat placement (world)
    const cp = V(-0.26, 0.49, 0.0).applyMatrix4(base);
    const cat = buildCat(ctx);
    cat.position.copy(cp);
    cat.rotation.y = yaw + 0.35;
    group.add(cat);
  }

  /* --- jetty into the pond --- */
  {
    const sx = 3.46, sz = 5.04;
    const dx = LAYOUT.pond.x - sx, dz = LAYOUT.pond.z - sz;
    const yaw = Math.atan2(dx, dz);
    addJetty(kit, sx, sz, yaw, 1.25);
  }

  /* --- picket fences --- */
  addFence(kit, -6.28, 1.95, -6.28, -5.0);
  addFence(kit, -5.0, -6.28, -1.2, -6.28);
  addFence(kit, 6.28, -1.7, 6.28, -5.0);
  addFence(kit, 1.4, -6.28, 5.0, -6.28);

  /* --- crates by the café's right wall --- */
  {
    const cr = [
      [4.03, 0.21, 0.72, 0.16], [4.05, 0.21, 0.28, -0.1], [4.06, 0.6, 0.5, 0.38],
    ];
    for (const [x, y, z, yaw] of cr) {
      const m = mat4(x, y, z, 0, yaw, 0);
      kit.add('woodCrate', new THREE.BoxGeometry(0.42, 0.4, 0.42), m);
      for (const by of [-0.13, 0.13]) kit.add('woodTrim', new THREE.BoxGeometry(0.44, 0.045, 0.44), m.clone().multiply(mat4(0, by, 0)));
      for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) kit.add('woodTrim', new THREE.BoxGeometry(0.05, 0.42, 0.05), m.clone().multiply(mat4(sx, 0, sz)));
    }
    // bread basket on the top crate
    kit.add('woodMid', new THREE.CylinderGeometry(0.16, 0.12, 0.1, 12), mat4(4.06, 0.85, 0.5));
    kit.add('breadLight', new THREE.SphereGeometry(0.07, 8, 6), mat4(4.01, 0.92, 0.5, 0, 0, 0, 1.1, 0.8, 1));
    kit.add('breadMid', new THREE.SphereGeometry(0.07, 8, 6), mat4(4.11, 0.92, 0.48, 0, 0, 0, 1.1, 0.8, 1));
  }

  kit.build(group, mats, {
    noShadow: ['bulb', 'ironDark', 'chalkFace', 'glassClear', 'clothCream', 'awning'],
    noReceive: ['bulb', 'chalkFace', 'glassClear'],
  });

  return group;
}
