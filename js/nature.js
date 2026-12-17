// Trees, meadow (instanced flowers & grass), pond life, smoke, clouds, birds, butterflies, fireflies.
import * as THREE from 'three';
import {
  LAYOUT, Kit, mat4, jitterGeo, mulberry32, rand, makeCanvas, canvasTex, pointInPoly, TAU,
} from './util.js';
import { PLAZA_POINTS } from './ground.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FLOWER_COLORS = [0xff7fa8, 0xffd84d, 0xe8504a, 0xfff7ea, 0xb07fe0, 0xff9f4a, 0x7fc8f0, 0xffa6c9];

export const TREES = [
  { x: -5.3, z: 3.15, s: 1.1, kind: 'round', seed: 11 },
  { x: -5.35, z: -3.95, s: 0.95, kind: 'round', seed: 23 },
  { x: -0.55, z: -4.55, s: 0.8, kind: 'round', seed: 37 },
  { x: 4.95, z: -3.35, s: 1.05, kind: 'pine', seed: 41 },
  { x: 2.2, z: -4.7, s: 0.85, kind: 'pine', seed: 53 },
  { x: 5.55, z: -1.25, s: 0.92, kind: 'round', seed: 67 },
];

function blob(kit, key, r, x, y, z, seed, seg = 10) {
  const g = jitterGeo(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), r * 0.16, seed);
  kit.add(key, g, mat4(x, y, z, 0, 0, 0, 1, 0.88, 1));
}

function addRoundTree(ctx, kit, crowns, swayList, x, z, s, seed) {
  const keys = ['leafA', 'leafB', 'leafC', 'leafD'];
  // trunk + root flare
  kit.cyl('trunk', 0.1 * s, 0.19 * s, 1.42 * s, 9, x, 0.71 * s, z, 0, 0, rand(ctx.rng, -0.03, 0.03));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + seed;
    kit.cone('trunk', 0.11 * s, 0.34 * s, 6, x + Math.sin(a) * 0.13 * s, 0.1 * s, z + Math.cos(a) * 0.13 * s, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
  }
  // a couple of branches
  const by = 1.05 * s;
  kit.beam('trunk', V(x, by, z), V(x + 0.46 * s, by + 0.72 * s, z + 0.16 * s), 0.095 * s);
  kit.beam('trunk', V(x, by + 0.08 * s, z), V(x - 0.42 * s, by + 0.78 * s, z - 0.14 * s), 0.085 * s);
  kit.beam('trunk', V(x, by + 0.16 * s, z), V(x - 0.05 * s, by + 0.85 * s, z - 0.45 * s), 0.075 * s);

  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ck = new Kit();
  const blobs = [
    [0, 2.3, 0, 0.9], [0.6, 2.04, 0.2, 0.64], [-0.62, 2.06, -0.12, 0.68],
    [0.24, 2.04, -0.6, 0.62], [-0.22, 2.1, 0.62, 0.62], [0.12, 2.84, 0.05, 0.64],
    [-0.52, 2.5, 0.4, 0.52], [0.54, 2.46, -0.34, 0.54], [0.35, 2.62, 0.5, 0.46],
  ];
  blobs.forEach((b, i) => {
    blob(ck, keys[(i + seed) % 4], b[3] * s, b[0] * s, b[1] * s, b[2] * s, seed * 3.1 + i * 1.7);
  });
  ck.build(g, ctx.mats, { noReceive: ['leafA', 'leafB', 'leafC', 'leafD'] });
  crowns.add(g);
  swayList.push({ g, phase: seed * 1.7, amp: 0.013 });
}

function addPine(ctx, kit, crowns, swayList, x, z, s, seed) {
  kit.cyl('trunk', 0.075 * s, 0.16 * s, 1.15 * s, 8, x, 0.575 * s, z);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const ck = new Kit();
  const layers = [
    [1.45, 1.2, 1.05], [1.16, 1.08, 1.82], [0.88, 0.98, 2.5], [0.56, 0.88, 3.12],
  ];
  layers.forEach((L, i) => {
    const geo = jitterGeo(new THREE.ConeGeometry(L[0] * s, L[1] * s, 8, 2), 0.05 * s, seed + i * 2.3);
    ck.add(i % 2 ? 'pineB' : 'pineA', geo, mat4(0, L[2] * s, 0));
  });
  ck.build(g, ctx.mats, {});
  crowns.add(g);
  swayList.push({ g, phase: seed * 1.3, amp: 0.009 });
}

/* snow-white puffy clouds built from jittered spheres */
function makeCloudMesh(ctx, seed, scale) {
  const ck = new Kit();
  const blobs = [
    [0, 0, 0, 1.0], [0.92, -0.06, 0.1, 0.72], [-0.95, -0.08, -0.05, 0.78],
    [0.45, 0.36, -0.16, 0.68], [-0.42, 0.4, 0.15, 0.64], [1.52, -0.16, 0, 0.5],
    [-1.56, -0.12, 0, 0.55], [0.18, -0.28, 0.38, 0.7], [-0.35, -0.24, -0.36, 0.66],
  ];
  blobs.forEach((b, i) => {
    const g = jitterGeo(new THREE.SphereGeometry(b[3], 12, 9), b[3] * 0.12, seed + i * 1.9);
    ck.add('cloud', g, mat4(b[0], b[1], b[2]));
  });
  const holder = new THREE.Group();
  ck.build(holder, ctx.mats, { noCastAll: true, noReceive: ['cloud'] });
  holder.scale.set(scale, scale * 0.76, scale);
  return holder;
}

/* ------------------------------------------------------------------ */
export function buildNature(ctx) {
  const { mats, rng } = ctx;
  const group = new THREE.Group();
  group.name = 'nature';
  const kit = new Kit();
  const crowns = new THREE.Group();
  const swayList = [];

  /* ---------------- trees ---------------- */
  for (const t of TREES) {
    if (t.kind === 'pine') addPine(ctx, kit, crowns, swayList, t.x, t.z, t.s, t.seed);
    else addRoundTree(ctx, kit, crowns, swayList, t.x, t.z, t.s, t.seed);
  }
  group.add(crowns);
  ctx.updaters.push((t) => {
    for (const sw of swayList) {
      sw.g.rotation.z = Math.sin(t * 0.72 + sw.phase) * sw.amp;
      sw.g.rotation.x = Math.sin(t * 0.53 + sw.phase * 1.3) * sw.amp * 0.8;
    }
  });

  /* ---------------- bushes ---------------- */
  const bushes = [
    [-6.0, 0.3, 0.48], [-5.75, -1.0, 0.42], [5.98, 0.35, 0.46], [4.3, -4.45, 0.52],
    [0.65, -5.25, 0.46], [-2.35, -4.92, 0.5], [6.02, 1.1, 0.42], [-6.0, -2.1, 0.4],
    [3.45, -2.5, 0.38], [-2.4, 5.95, 0.44], [1.85, 6.15, 0.36],
  ];
  bushes.forEach(([x, z, r], i) => {
    const bkeys = ['leafD', 'leafB', 'leafA', 'leafC'];
    blob(kit, bkeys[i % 4], r, x, r * 0.55, z, i * 3.3 + 1, 9);
    blob(kit, bkeys[(i + 1) % 4], r * 0.78, x + r * 0.72, r * 0.45, z + r * 0.22, i * 2.7 + 4, 8);
    blob(kit, bkeys[(i + 2) % 4], r * 0.72, x - r * 0.68, r * 0.4, z - r * 0.2, i * 4.1 + 7, 8);
    blob(kit, bkeys[(i + 1) % 4], r * 0.62, x + r * 0.1, r * 0.42, z - r * 0.68, i * 1.9 + 9, 8);
    // a few flowers tucked into the bush
    for (let k = 0; k < 3; k++) {
      ctx.addFlower(x + rand(rng, -r * 0.75, r * 0.75), r * rand(rng, 0.55, 0.95), z + rand(rng, -r * 0.75, r * 0.75), ctx.randColor(), rand(rng, 0.8, 1.05));
    }
  });

  /* ---------------- scattered rocks ---------------- */
  const rocks = [
    [-6.05, -1.85, 0.24], [-3.0, 5.95, 0.18], [1.45, 6.2, 0.16], [5.95, -0.45, 0.2],
    [-3.3, -5.6, 0.26], [3.65, -5.75, 0.2], [0.95, -2.95, 0.17], [5.9, 6.0 - 0.7, 0.16],
    [-4.15, 5.4, 0.2], [4.05, 5.95, 0.22], [-1.2, -5.9, 0.18],
  ];
  rocks.forEach(([x, z, r], i) => {
    const g = jitterGeo(new THREE.IcosahedronGeometry(r, 1), r * 0.2, i * 2.3 + 0.7);
    kit.add(i % 3 === 0 ? 'rockDark' : 'rock', g, mat4(x, r * 0.42, z, rng() * 3, rng() * 3, rng() * 3, rand(rng, 1.0, 1.3), rand(rng, 0.62, 0.82), rand(rng, 0.9, 1.2)));
  });

  /* ---------------- pond life: reeds, lily pads, lotus ---------------- */
  const pond = LAYOUT.pond;
  const reedAngles = [0.35, 0.95, 1.65, 2.35, 3.05, 4.2, 5.0];
  reedAngles.forEach((a, ci) => {
    const n = 4 + (ci % 3);
    for (let i = 0; i < n; i++) {
      const ang = a + rand(rng, -0.16, 0.16);
      const rr = pond.r + rand(rng, -0.16, 0.03);
      const x = pond.x + Math.sin(ang) * rr, z = pond.z + Math.cos(ang) * rr;
      const h = rand(rng, 0.5, 0.92);
      const baseY = -0.3;
      const tilt = rand(rng, -0.09, 0.09);
      kit.cyl('reeds', 0.012, 0.017, h, 5, x + Math.sin(ang) * 0.05, baseY + h / 2, z + Math.cos(ang) * 0.05, tilt, 0, tilt);
      if (i % 2 === 0) kit.sphere('cattail', 0.04, x + Math.sin(ang) * 0.07 + tilt * 0.6, baseY + h - 0.04, z + Math.cos(ang) * 0.07, 1, 2.8, 1, 7, 5);
    }
  });
  // extra reeds on the back-left bank (outside water, on soil)
  for (let i = 0; i < 10; i++) {
    const a = rand(rng, 2.6, 4.5), rr = pond.r + rand(rng, 0.1, 0.3);
    const x = pond.x + Math.sin(a) * rr, z = pond.z + Math.cos(a) * rr;
    const h = rand(rng, 0.4, 0.7);
    kit.cyl('reeds', 0.012, 0.017, h, 5, x, 0.02 + h / 2, z, rand(rng, -0.25, 0.25), 0, rand(rng, -0.25, 0.25));
  }
  const pads = [
    [4.86, 3.5, 0.2], [5.16, 3.96, 0.17], [4.36, 4.26, 0.16], [4.76, 4.45, 0.22],
    [5.31, 3.55, 0.14], [4.14, 3.56, 0.19], [5.0, 4.56, 0.15], [4.55, 3.35, 0.13],
  ];
  pads.forEach(([x, z, r], i) => {
    kit.cyl('lily', r, r, 0.016, 14, x, pond.waterY + 0.014, z, 0, rng() * 3, 0);
    if (i === 3 || i === 5) {
      // lotus flower
      for (let p = 0; p < 7; p++) {
        const a = (p / 7) * TAU;
        kit.add('lotus', new THREE.SphereGeometry(0.055, 7, 5),
          mat4(x + Math.sin(a) * 0.05, pond.waterY + 0.075, z + Math.cos(a) * 0.05, Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55, 0.55, 1.25, 0.85));
      }
      kit.sphere('lotusCore', 0.04, x, pond.waterY + 0.075, z, 1, 0.8, 1, 8, 6);
    }
  });

  /* ---------------- mushrooms ---------------- */
  const shrooms = [
    [-4.55, 1.95, 1.0], [-4.42, 1.78, 0.7], [-5.55, 2.0, 0.85], [-0.95, -4.05, 0.9],
    [4.92, -2.72, 1.0], [5.5, -2.88, 0.7], [-2.4, 2.25, 0.8],
  ];
  shrooms.forEach(([x, z, s], i) => {
    kit.cyl('clothWhite', 0.028 * s, 0.038 * s, 0.12 * s, 7, x, 0.06 * s, z);
    kit.add('buntingA', new THREE.SphereGeometry(0.085 * s, 10, 6), mat4(x, 0.135 * s, z, 0, 0, 0, 1, 0.62, 1));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + i;
      kit.add('clothWhite', new THREE.SphereGeometry(0.016 * s, 5, 4), mat4(x + Math.sin(a) * 0.05 * s, 0.175 * s, z + Math.cos(a) * 0.05 * s));
    }
  });

  kit.build(group, mats, {
    noShadow: ['reeds', 'cattail', 'lily', 'lotus', 'lotusCore', 'clothWhite', 'buntingA', 'rock', 'rockDark'],
  });

  /* ---------------- instanced meadow: grass tufts + flowers ---------------- */
  const wm = LAYOUT.windmill, cf = LAYOUT.cafe;
  const discs = [
    { x: pond.x, z: pond.z, r: pond.r + 0.32 },
    { x: wm[0], z: wm[2], r: 2.55 },
    { x: -4.32, z: 3.72, r: 0.9 }, { x: -5.3, z: 3.15, r: 0.62 },
    { x: -1.95, z: 5.32, r: 0.26 }, { x: 5.9, z: 0.78, r: 0.26 }, { x: 5.55, z: 5.32, r: 0.28 },
    { x: -5.35, z: -3.95, r: 0.55 }, { x: -0.55, z: -4.55, r: 0.45 }, { x: 4.95, z: -3.35, r: 0.55 },
    { x: 2.2, z: -4.7, r: 0.45 }, { x: 5.55, z: -1.25, r: 0.5 }, { x: 4.05, z: 0.5, r: 0.62 },
    { x: 5.6, z: 5.8, r: 0.6 },
  ];
  const rects = [
    { x0: 0.05, x1: 3.8, z0: -1.5, z1: 1.68 },     // café
    { x0: 0.05, x1: 2.4, z0: 1.6, z1: 2.62 },      // awning footprint
    { x0: -0.9, x1: 0.45, z0: -1.15, z1: 1.15 },   // oven lean-to
  ];
  const isFree = (x, z) => {
    if (Math.abs(x) > 6.42 || Math.abs(z) > 6.42) return false;
    const cdx = Math.max(0, Math.abs(x) - 6.0), cdz = Math.max(0, Math.abs(z) - 6.0);
    if (cdx * cdx + cdz * cdz > 0.5 * 0.5) return false;
    if (x < 0) { // fence A at x=-6.28
      if (Math.abs(x + 6.28) < 0.17 && z > -5.1 && z < 2.05) return false;
    }
    if (z < 0 && Math.abs(z + 6.28) < 0.17 && ((x > -5.1 && x < -1.1) || (x > 1.3 && x < 5.1))) return false;
    if (Math.abs(x - 6.28) < 0.17 && z > -5.1 && z < -1.6) return false;
    if (pointInPoly(x, z, PLAZA_POINTS)) return false;
    for (const d of discs) { const dx = x - d.x, dz = z - d.z; if (dx * dx + dz * dz < d.r * d.r) return false; }
    for (const r of rects) { if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return false; }
    return true;
  };

  // --- grass tufts ---
  const tufts = [];
  let guard = 0;
  while (tufts.length < 900 && guard++ < 7000) {
    const x = rand(rng, -6.4, 6.4), z = rand(rng, -6.4, 6.4);
    if (!isFree(x, z)) continue;
    tufts.push({ x, z, s: rand(rng, 0.7, 1.3), c: Math.floor(rng() * 4), ry: rng() * TAU, tilt: rand(rng, -0.22, 0.22) });
    // occasional mini-clump
    if (rng() < 0.35 && tufts.length < 900) {
      const x2 = x + rand(rng, -0.12, 0.12), z2 = z + rand(rng, -0.12, 0.12);
      if (isFree(x2, z2)) tufts.push({ x: x2, z: z2, s: rand(rng, 0.55, 1.05), c: Math.floor(rng() * 4), ry: rng() * TAU, tilt: rand(rng, -0.28, 0.28) });
    }
  }
  const tuftGeo = new THREE.ConeGeometry(0.046, 0.17, 4);
  tuftGeo.translate(0, 0.085, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0 });
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, tufts.length);
  const tuftCols = [0x628f49, 0x74a155, 0x86b161, 0x578343].map((h) => new THREE.Color(h));
  const dummy = new THREE.Object3D();
  tufts.forEach((tt, i) => {
    dummy.position.set(tt.x, 0.01, tt.z);
    dummy.rotation.set(tt.tilt, tt.ry, tt.tilt * 0.6);
    dummy.scale.set(tt.s, tt.s * rand(rng, 0.85, 1.25), tt.s);
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(i, dummy.matrix);
    tuftMesh.setColorAt(i, tuftCols[tt.c]);
  });
  tuftMesh.instanceMatrix.needsUpdate = true;
  if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
  tuftMesh.frustumCulled = false;
  group.add(tuftMesh);

  // --- flowers: clusters added on top of building / prop registrations ---
  for (let c = 0; c < 40; c++) {
    let cx = 0, cz = 0, ok = false;
    for (let k = 0; k < 30 && !ok; k++) {
      cx = rand(rng, -6.2, 6.2); cz = rand(rng, -6.2, 6.2);
      if (isFree(cx, cz)) ok = true;
    }
    if (!ok) continue;
    const n = 4 + Math.floor(rng() * 4);
    const color = Math.floor(rng() * FLOWER_COLORS.length);
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 0.26;
      const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (!isFree(x, z)) continue;
      ctx.addFlower(x, rand(rng, 0.09, 0.16), z, rng() < 0.72 ? color : ctx.randColor(), rand(rng, 0.8, 1.2));
    }
  }
  // wildflowers scattered in the grass
  for (let i = 0; i < 130; i++) {
    const x = rand(rng, -6.3, 6.3), z = rand(rng, -6.3, 6.3);
    if (!isFree(x, z)) continue;
    ctx.addFlower(x, rand(rng, 0.07, 0.14), z, ctx.randColor(), rand(rng, 0.7, 1.05));
  }

  const flowerGeo = new THREE.SphereGeometry(0.062, 8, 6);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, ctx.flowers.length);
  const fcol = new THREE.Color();
  ctx.flowers.forEach((f, i) => {
    const s = f.s ?? 1;
    dummy.position.set(f.x, f.y, f.z);
    dummy.rotation.set(0, i * 1.31, 0);
    dummy.scale.set(s, s * 0.82, s);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(i, dummy.matrix);
    fcol.setHex(FLOWER_COLORS[f.c % FLOWER_COLORS.length]);
    flowerMesh.setColorAt(i, fcol);
  });
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.frustumCulled = false;
  group.add(flowerMesh);
  ctx.stats = { ...(ctx.stats || {}), flowers: ctx.flowers.length, tufts: tufts.length };

  /* ---------------- duck swimming in circles ---------------- */
  {
    const duck = new THREE.Group();
    const dk = new Kit();
    dk.sphere('duckBody', 0.16, 0, 0.08, 0, 1, 0.78, 1.32);
    dk.sphere('duckBody', 0.095, 0, 0.25, 0.13);
    dk.sphere('duckBody', 0.06, 0, 0.14, 0.19);
    dk.add('duckBeak', new THREE.SphereGeometry(0.045, 8, 6), mat4(0, 0.245, 0.245, 0, 0, 0, 0.85, 0.45, 1.55));
    dk.cone('duckBody', 0.075, 0.18, 7, 0, 0.17, -0.2, 1.0, 0, 0);
    for (const sx of [-1, 1]) {
      dk.sphere('duckBody', 0.08, sx * 0.14, 0.1, -0.02, 0.45, 0.72, 1.5);
      dk.sphere('dark', 0.019, sx * 0.052, 0.29, 0.185);
    }
    dk.build(duck, mats, {});
    duck.scale.setScalar(0.92);
    group.add(duck);
    ctx.updaters.push((t) => {
      const a = t * 0.26 + 1.2;
      const r = 0.62 + Math.sin(t * 0.31) * 0.1;
      const x = pond.x + Math.cos(a) * r, z = pond.z + Math.sin(a) * r;
      duck.position.set(x, pond.waterY + 0.04 + Math.sin(t * 1.8) * 0.015, z);
      // velocity direction = (-sin a, cos a)
      duck.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
      duck.rotation.z = Math.sin(t * 1.5) * 0.045;
      duck.rotation.x = Math.sin(t * 1.1 + 0.7) * 0.025;
    });
  }

  /* ---------------- smoke from chimney & oven pipe ---------------- */
  {
    const sc = makeCanvas(128, 128), sx = sc.getContext('2d');
    const sg = sx.createRadialGradient(64, 64, 2, 64, 64, 64);
    sg.addColorStop(0, 'rgba(255,255,255,0.92)'); sg.addColorStop(0.45, 'rgba(255,255,255,0.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    sx.fillStyle = sg;
    for (const [ox, oy, r] of [[0, 0, 34], [16, -10, 26], [-14, 8, 28], [8, 16, 24]]) {
      sx.beginPath(); sx.arc(64 + ox, 64 + oy, r, 0, 7); sx.fill();
    }
    const smokeTex = canvasTex(sc, { wrap: false });
    const puffs = [];
    for (const src of ctx.smokeSources) {
      const n = Math.max(5, Math.round(13 * src.rate));
      for (let i = 0; i < n; i++) {
        const m = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0, color: 0xefe9df });
        const sp = new THREE.Sprite(m);
        sp.renderOrder = 5;
        group.add(sp);
        puffs.push({
          sp, src, age: (i / n) * 6.2, life: rand(rng, 5.2, 7.2),
          drift: rand(rng, 0.55, 1.0), wob: rand(rng, 0, 6), wobAmp: rand(rng, 0.08, 0.2), rise: rand(rng, 1.7, 2.4),
        });
      }
    }
    ctx.updaters.push((t, dt) => {
      for (const p of puffs) {
        p.age += dt;
        if (p.age > p.life) p.age -= p.life;
        const u = p.age / p.life;
        const s = p.src.scale;
        const sway = Math.sin(t * 0.9 + p.wob) * p.wobAmp * u;
        p.sp.position.set(
          p.src.x + u * u * 0.7 * p.drift + u * 0.1 + sway * 0.5,
          p.src.y + u * p.rise * s,
          p.src.z - u * u * 0.25 * p.drift + sway * 0.55,
        );
        const sc2 = (0.17 + 0.88 * u) * s;
        p.sp.scale.set(sc2, sc2, 1);
        p.sp.material.opacity = Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.8) * 0.34;
        p.sp.material.rotation = p.wob + t * 0.15;
      }
    });
  }

  /* ---------------- clouds drifting around the diorama ---------------- */
  {
    const defs = [
      // angle0, radius, y, scale, speed, seed  (most sit in the sky band visible behind the island)
      [-2.55, 28.0, 2.4, 2.4, 0.008, 7], [-2.05, 30.0, -0.6, 2.8, -0.007, 13],
      [-1.25, 29.0, 3.4, 2.0, 0.009, 19], [2.5, 29.0, 2.6, 2.3, -0.008, 29],
      [1.95, 27.5, -1.0, 1.8, 0.010, 31], [-2.95, 26.5, -2.6, 1.8, 0.011, 43],
      [3.05, 30.5, 5.4, 2.1, -0.006, 97], [-2.95, 30.5, 6.2, 2.2, 0.006, 103],
      // low "cloud floor" around the floating plinth
      [0.9, 19.5, -4.2, 1.8, -0.010, 51], [-1.9, 18.5, -4.6, 1.5, 0.012, 59],
      [2.6, 19.5, -5.0, 1.9, 0.008, 61], [-0.3, 20.5, -4.4, 1.4, -0.008, 71],
      [1.5, 17.0, -3.5, 1.25, 0.013, 83],
    ];
    const clouds = [];
    for (const [a0, rad, y, sc, spd, seed] of defs) {
      const mesh = makeCloudMesh(ctx, seed, sc);
      group.add(mesh);
      clouds.push({ mesh, a0, rad, y, spd, ph: seed });
    }
    ctx.updaters.push((t) => {
      for (const c of clouds) {
        const a = c.a0 + t * c.spd;
        c.mesh.position.set(Math.cos(a) * c.rad, c.y + Math.sin(t * 0.25 + c.ph) * 0.22, Math.sin(a) * c.rad);
        c.mesh.rotation.y = -a + 0.5;
      }
    });
  }

  /* ---------------- birds circling overhead ---------------- */
  {
    const birds = [];
    const wingGeoR = new THREE.PlaneGeometry(0.44, 0.15); wingGeoR.translate(0.22, 0, 0);
    const wingGeoL = new THREE.PlaneGeometry(0.44, 0.15); wingGeoL.translate(-0.22, 0, 0);
    const bodyGeo = new THREE.SphereGeometry(0.09, 8, 6);
    const tailGeo = new THREE.ConeGeometry(0.06, 0.2, 4);
    const defs = [
      { r: 7.2, y: 10.2, spd: 0.30, ph: 0.2, mat: 'bird' },
      { r: 8.6, y: 11.2, spd: -0.24, ph: 2.1, mat: 'bird' },
      { r: 6.2, y: 9.4, spd: 0.36, ph: 4.0, mat: 'birdDark' },
      { r: 9.2, y: 12.0, spd: -0.20, ph: 5.2, mat: 'bird' },
    ];
    for (const d of defs) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, mats[d.mat]); body.scale.set(0.85, 0.7, 2.1);
      const tail = new THREE.Mesh(tailGeo, mats[d.mat]); tail.position.set(0, 0.01, -0.24); tail.rotation.x = -Math.PI / 2;
      const wr = new THREE.Mesh(wingGeoR, mats[d.mat]); wr.position.y = 0.02;
      const wl = new THREE.Mesh(wingGeoL, mats[d.mat]); wl.position.y = 0.02;
      g.add(body, tail, wr, wl);
      g.scale.setScalar(1.25);
      group.add(g);
      birds.push({ g, wr, wl, ...d });
    }
    ctx.updaters.push((t) => {
      const night = ctx.fireflies ? ctx.fireflies.opacity : 0;
      for (const b of birds) {
        b.g.visible = night < 0.85;
        const a = b.ph + t * b.spd;
        const dir = Math.sign(b.spd);
        b.g.position.set(Math.cos(a) * b.r, b.y + Math.sin(t * 0.6 + b.ph) * 0.55, Math.sin(a) * b.r);
        b.g.rotation.y = -a + (dir < 0 ? Math.PI : 0);
        b.g.rotation.z = 0.22 * dir;
        const flap = Math.sin(t * 7.5 + b.ph) * 0.62 + 0.1;
        b.wr.rotation.z = flap;
        b.wl.rotation.z = -flap;
      }
    });
  }

  /* ---------------- butterflies ---------------- */
  {
    const defs = [
      { cx: -4.2, cz: 1.35, mat: 'butterflyA', ph: 0.3, y: 0.85 },
      { cx: 5.25, cz: 0.15, mat: 'butterflyB', ph: 2.2, y: 0.95 },
      { cx: 1.1, cz: 5.6, mat: 'butterflyA', ph: 4.1, y: 0.8 },
    ];
    const wrGeo = new THREE.PlaneGeometry(0.2, 0.15); wrGeo.translate(0.1, 0, 0); wrGeo.rotateX(-Math.PI / 2);
    const wlGeo = new THREE.PlaneGeometry(0.2, 0.15); wlGeo.translate(-0.1, 0, 0); wlGeo.rotateX(-Math.PI / 2);
    const bodyGeo2 = new THREE.CylinderGeometry(0.014, 0.01, 0.14, 5); bodyGeo2.rotateX(Math.PI / 2);
    for (const d of defs) {
      const g = new THREE.Group();
      const wr = new THREE.Mesh(wrGeo, mats[d.mat]);
      const wl = new THREE.Mesh(wlGeo, mats[d.mat]);
      const body = new THREE.Mesh(bodyGeo2, mats.dark);
      g.add(wr, wl, body);
      group.add(g);
      const posAt = (t) => {
        const x = d.cx + Math.sin(t * 0.55 + d.ph) * 1.1 + Math.sin(t * 1.4 + d.ph) * 0.22;
        const z = d.cz + Math.cos(t * 0.43 + d.ph) * 0.95 + Math.cos(t * 1.1 + d.ph) * 0.2;
        const y = d.y + Math.sin(t * 1.25 + d.ph) * 0.34;
        return new THREE.Vector3(x, y, z);
      };
      ctx.updaters.push((t) => {
        const night = ctx.fireflies ? ctx.fireflies.opacity : 0;
        g.visible = night < 0.5;
        const p = posAt(t), q = posAt(t + 0.05);
        g.position.copy(p);
        g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
        const flap = 0.15 + Math.sin(t * 21 + d.ph) * 0.85;
        wr.rotation.z = flap; wl.rotation.z = -flap;
      });
    }
  }

  /* ---------------- fireflies (visible at dusk & night) ---------------- */
  {
    const gc = makeCanvas(64, 64), gx = gc.getContext('2d');
    const gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,255,235,1)'); gg.addColorStop(0.3, 'rgba(255,230,140,0.75)'); gg.addColorStop(1, 'rgba(255,210,100,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const glowTex = canvasTex(gc, { wrap: false });
    const N = 52;
    const positions = new Float32Array(N * 3);
    const flies = [];
    for (let i = 0; i < N; i++) {
      // keep them over the gardens, away from deep water
      let x = rand(rng, -5.6, 6.0), z = rand(rng, -5.6, 6.0);
      if (rng() < 0.5) { x = rand(rng, -6.0, 1.5); z = rand(rng, 0.0, 6.2); }
      flies.push({
        x, z, y: rand(rng, 0.45, 1.9), r: rand(rng, 0.25, 0.75), spd: rand(rng, 0.25, 0.7),
        ph: rand(rng, 0, TAU), amp: rand(rng, 0.2, 0.55),
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const fm = new THREE.PointsMaterial({
      size: 0.34, map: glowTex, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, color: 0xffe391, sizeAttenuation: true, fog: false,
    });
    const pts = new THREE.Points(geo, fm);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    group.add(pts);
    ctx.fireflies = fm;
    ctx.updaters.push((t) => {
      if (fm.opacity < 0.01) return;
      for (let i = 0; i < N; i++) {
        const f = flies[i];
        positions[i * 3] = f.x + Math.sin(t * f.spd + f.ph) * f.r + Math.sin(t * f.spd * 2.3 + f.ph) * 0.12;
        positions[i * 3 + 1] = f.y + Math.sin(t * f.spd * 1.7 + f.ph * 2.0) * f.amp * 0.55;
        positions[i * 3 + 2] = f.z + Math.cos(t * f.spd * 0.8 + f.ph) * f.r * 0.8;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  /* ---------------- hot-air balloon drifting in the distance ---------------- */
  {
    const bc = makeCanvas(256, 64), bx = bc.getContext('2d');
    const cols = ['#d9534a', '#f7ead2', '#f0b24c', '#f7ead2', '#4f8fa6', '#f7ead2'];
    for (let i = 0; i < 12; i++) { bx.fillStyle = cols[i % cols.length]; bx.fillRect((i * 256) / 12, 0, 256 / 12 + 1, 64); }
    const bg = bx.createLinearGradient(0, 0, 0, 64);
    bg.addColorStop(0, 'rgba(20,10,0,0.22)'); bg.addColorStop(0.45, 'rgba(255,255,255,0.08)'); bg.addColorStop(1, 'rgba(20,10,0,0.30)');
    bx.fillStyle = bg; bx.fillRect(0, 0, 256, 64);
    const skin = new THREE.MeshStandardMaterial({ map: canvasTex(bc), roughness: 0.85 });

    const balloon = new THREE.Group();
    // envelope
    const env = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 14), skin);
    env.scale.set(1, 1.1, 1); env.position.y = 0.25;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.52, 1.0, 20, 1, true), skin);
    skirt.position.y = -1.1;
    const bands = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.055, 6, 24), mats.buntingB);
    bands.rotation.x = Math.PI / 2; bands.position.y = 0.32;
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.52, 14), mats.dark);
    mouth.rotation.x = Math.PI / 2; mouth.position.y = -1.6;
    const bk = new Kit();
    for (const [rx, rz] of [[0.36, 0.36], [-0.36, 0.36], [0.36, -0.36], [-0.36, -0.36]]) {
      bk.beam('ironDark', V(rx, -1.57, rz), V(rx * 0.45, -2.42, rz * 0.45), 0.022);
    }
    bk.box('woodCrate', 0.52, 0.42, 0.52, 0, -2.66, 0);
    bk.box('woodTrim', 0.58, 0.07, 0.58, 0, -2.46, 0);
    bk.box('woodTrim', 0.56, 0.07, 0.56, 0, -2.86, 0);
    bk.sphere('lampGlass', 0.14, 0, -2.16, 0);
    bk.build(balloon, mats, { noShadow: ['lampGlass'] });
    env.castShadow = false; skirt.castShadow = false;
    balloon.add(env, skirt, bands, mouth);
    balloon.scale.setScalar(0.74);
    group.add(balloon);
    ctx.updaters.push((t) => {
      const a = 3.12 - t * 0.016;
      const R = 20.0 + Math.sin(t * 0.11) * 0.6;
      balloon.position.set(Math.sin(a) * R, 2.0 + Math.sin(t * 0.42) * 0.35, Math.cos(a) * R);
      balloon.rotation.y = t * 0.06;
      balloon.rotation.z = Math.sin(t * 0.33) * 0.035;
    });
  }

  return group;
}
