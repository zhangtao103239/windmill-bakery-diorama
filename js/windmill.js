// The hero: an octagonal Dutch gallery windmill with 4 lattice sails.
// Local space: tower centred at origin, ground at y = 0. Caller positions group at LAYOUT.windmill.
import * as THREE from 'three';
import { LAYOUT, Kit, mat4, archShape, rand, TAU } from './util.js';

const AP = Math.cos(Math.PI / 8);
const OCT = Math.PI / 8;

/* tower radius at height y (octagon circumradius) */
function towerR(y) {
  if (y < 0.55) return 1.9 + (1.88 - 1.9) * (y / 0.55);
  if (y < 2.62) return 1.88 + (1.68 - 1.88) * ((y - 0.55) / 2.07);
  return 1.68 + (1.24 - 1.68) * Math.min(1, (y - 2.62) / 1.8);
}

function shapeGeoNormalized(shape, w, h, yOff = 0) {
  const g = new THREE.ShapeGeometry(shape, 14);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) - yOff) / h);
  }
  return g;
}

/* arched frame (outer arch minus inner arch) */
function archFrameGeo(w, h, f) {
  const outer = archShape(w + 2 * f, h + f + 0.07);
  const hole = new THREE.Path();
  const r = w / 2, bh = h - r, y0 = 0.07;
  hole.moveTo(-r, y0);
  hole.lineTo(r, y0);
  hole.lineTo(r, y0 + bh);
  hole.absarc(0, y0 + bh, r, 0, Math.PI, false);
  hole.lineTo(-r, y0);
  outer.holes.push(hole);
  return new THREE.ShapeGeometry(outer, 14);
}

function circleGeo(r, seg = 20) {
  return new THREE.CircleGeometry(r, seg);
}

/* ------------------------------------------------------------------ */
function addTowerWindow(ctx, kit, angleDeg, yBase, w, h, opts = {}) {
  const { shutters = true, flowerBox = false, frameKey = 'woodTrim', origin = LAYOUT.windmill } = opts;
  const a = THREE.MathUtils.degToRad(angleDeg);
  const R = towerR(yBase + h * 0.5);
  const ap = R * AP;
  const base = mat4(Math.sin(a) * (ap + 0.03), yBase, Math.cos(a) * (ap + 0.03), 0, a, 0);
  const mul = (m) => base.clone().multiply(m);

  kit.add(frameKey, archFrameGeo(w, h, 0.075), mul(mat4(0, -0.07, 0.012)));
  kit.add('glassWarm', shapeGeoNormalized(archShape(w, h), w, h), mul(mat4(0, 0, 0.03)));
  // mullions
  kit.add(frameKey, new THREE.BoxGeometry(0.034, h - 0.01, 0.04), mul(mat4(0, h / 2, 0.042)));
  kit.add(frameKey, new THREE.BoxGeometry(w, 0.034, 0.04), mul(mat4(0, h - w / 2, 0.042)));
  // sill
  kit.add('stone', new THREE.BoxGeometry(w + 0.24, 0.07, 0.18), mul(mat4(0, -0.035, 0.065)));

  if (shutters) {
    const sw = w * 0.44, sh = h * 0.94;
    const sx = w / 2 + 0.075 + sw / 2 + 0.025;
    for (const side of [-1, 1]) {
      kit.add('shutterGreen', new THREE.BoxGeometry(sw, sh, 0.045), mul(mat4(side * sx, h * 0.5, 0.02)));
      for (const fy of [-0.24, 0.24]) {
        kit.add('woodTrim', new THREE.BoxGeometry(sw * 0.78, 0.026, 0.055), mul(mat4(side * sx, h * (0.5 + fy), 0.022)));
      }
    }
  }

  if (flowerBox) {
    const fbY = -0.16, fbZ = 0.14;
    kit.add('woodMid', new THREE.BoxGeometry(w + 0.14, 0.15, 0.2), mul(mat4(0, fbY, fbZ)));
    kit.add('soilDark', new THREE.BoxGeometry(w + 0.06, 0.04, 0.15), mul(mat4(0, fbY + 0.065, fbZ)));
    const blobs = Math.max(3, Math.round((w + 0.1) / 0.14));
    for (let i = 0; i < blobs; i++) {
      const off = ((i + 0.5) / blobs - 0.5) * (w + 0.06);
      const key = i % 2 === 0 ? 'leafB' : 'leafA';
      kit.add(key, new THREE.SphereGeometry(0.085, 8, 6),
        mul(mat4(off, fbY + 0.12 + rand(ctx.rng, -0.01, 0.03), fbZ + rand(ctx.rng, -0.02, 0.02), 0, 0, 0, 1.25, 0.72, 0.9)));
    }
    // world-space flowers for the instanced meadow
    const wx = origin[0] + Math.sin(a) * (ap + 0.03 + fbZ);
    const wz = origin[2] + Math.cos(a) * (ap + 0.03 + fbZ);
    const rx = Math.cos(a), rz = -Math.sin(a);
    const n = Math.max(3, Math.round((w + 0.08) / 0.115));
    for (let i = 0; i < n; i++) {
      const off = ((i + 0.5) / n - 0.5) * (w + 0.06);
      ctx.addFlower(wx + rx * off + rand(ctx.rng, -0.02, 0.02), yBase + fbY + 0.17 + rand(ctx.rng, 0, 0.07), wz + rz * off + rand(ctx.rng, -0.02, 0.02), ctx.randColor(), rand(ctx.rng, 0.85, 1.15));
    }
  }
}

/* arched wooden door with fanlight circle and brass handle */
function addArchDoor(kit, m, w, h, doorKey, frame = 'woodTrim', frameF = 0.075) {
  kit.add(frame, archFrameGeo(w, h, frameF), m.clone().multiply(mat4(0, -frameF - 0.02, 0.015)));
  kit.add(doorKey, shapeGeoNormalized(archShape(w - 0.062, h - 0.05), w - 0.062, h - 0.05), m.clone().multiply(mat4(0, 0.012, 0.022)));
  // round window
  kit.add('glassWarm', circleGeo(0.105), m.clone().multiply(mat4(0, h * 0.66, 0.034)));
  kit.add('brass', new THREE.TorusGeometry(0.108, 0.017, 6, 18), m.clone().multiply(mat4(0, h * 0.66, 0.036)));
  // handle
  kit.add('brass', new THREE.SphereGeometry(0.034, 8, 6), m.clone().multiply(mat4(w * 0.26, h * 0.42, 0.055)));
  // hinges
  for (const hy of [0.25, 0.8]) {
    kit.add('iron', new THREE.BoxGeometry(0.13, 0.035, 0.02), m.clone().multiply(mat4(-w * 0.3, h * hy, 0.042)));
  }
}

/* lantern hanging on a wall bracket (local: wall at z=0, faces +Z) */
function addWallLantern(kit, m) {
  kit.add('iron', new THREE.BoxGeometry(0.035, 0.035, 0.32), m.clone().multiply(mat4(0, 0.16, 0.15)));
  kit.add('iron', new THREE.BoxGeometry(0.03, 0.2, 0.03), m.clone().multiply(mat4(0, 0.23, 0.02)));
  // diagonal brace
  kit.add('iron', new THREE.BoxGeometry(0.022, 0.26, 0.022), m.clone().multiply(mat4(0, 0.08, 0.08, Math.PI / 4, 0, 0)));
  // hook + lantern
  const lm = m.clone().multiply(mat4(0, 0.15, 0.28));
  kit.add('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.08, 5), lm.clone().multiply(mat4(0, 0.0, 0)));
  kit.add('iron', new THREE.ConeGeometry(0.135, 0.11, 6), lm.clone().multiply(mat4(0, -0.075, 0)));
  kit.add('lampGlass', new THREE.CylinderGeometry(0.095, 0.08, 0.2, 6), lm.clone().multiply(mat4(0, -0.225, 0)));
  kit.add('iron', new THREE.CylinderGeometry(0.085, 0.06, 0.035, 6), lm.clone().multiply(mat4(0, -0.34, 0)));
  kit.add('iron', new THREE.ConeGeometry(0.05, 0.06, 6), lm.clone().multiply(mat4(0, -0.38, 0)));
}

/* ------------------------------------------------------------------ */
export function buildWindmill(ctx) {
  const { mats } = ctx;
  const group = new THREE.Group();
  group.name = 'windmill';
  const kit = new Kit();

  /* -- stone plinth + brick base ring -- */
  kit.cyl('stoneDark', 2.02, 2.08, 0.14, 8, 0, 0.07, 0, 0, OCT, 0);
  kit.cyl('brickBase', 1.88, 2.0, 0.46, 8, 0, 0.35, 0, 0, OCT, 0);
  kit.cyl('stone', 1.94, 1.94, 0.1, 8, 0, 0.61, 0, 0, OCT, 0);

  /* -- body: brick lower / plaster upper -- */
  kit.cyl('brickTower', 1.68, 1.88, 2.1, 8, 0, 1.57, 0, 0, OCT, 0);
  kit.cyl('plaster', 1.24, 1.68, 1.8, 8, 0, 3.52, 0, 0, OCT, 0);
  // timber cornice under cap
  kit.cyl('woodTrim', 1.32, 1.32, 0.12, 8, 0, 4.4, 0, 0, OCT, 0);

  /* -- gallery deck (stelling) -- */
  kit.cyl('woodDeck', 2.62, 2.62, 0.15, 8, 0, 2.685, 0, 0, OCT, 0);
  kit.cyl('woodTrim', 2.67, 2.67, 0.075, 8, 0, 2.625, 0, 0, OCT, 0);
  // radial joists
  for (let k = 0; k < 8; k++) {
    const a = (k % 8) * (Math.PI / 4);
    const dx = Math.sin(a), dz = Math.cos(a);
    kit.beam('woodTrim', new THREE.Vector3(dx * 1.66, 2.59, dz * 1.66), new THREE.Vector3(dx * 2.56, 2.59, dz * 2.56), 0.075, 0.11);
  }
  // diagonal struts from tower to deck edge (at the octagon corners)
  for (let k = 0; k < 8; k++) {
    const a = k * (Math.PI / 4) + OCT;
    const p1 = new THREE.Vector3(Math.sin(a) * 2.52, 2.6, Math.cos(a) * 2.52);
    const p2 = new THREE.Vector3(Math.sin(a) * 1.77, 1.62, Math.cos(a) * 1.77);
    kit.beam('woodTrim', p1, p2, 0.085, 0.085);
  }
  // railing (gap on the front face 0°)
  const cornerR = 2.56;
  const corners = [];
  for (let k = 0; k < 8; k++) {
    const a = k * (Math.PI / 4) + OCT;
    corners.push({ x: Math.sin(a) * cornerR, z: Math.cos(a) * cornerR, a });
  }
  for (const c of corners) {
    kit.box('woodTrim', 0.078, 0.72, 0.078, c.x, 3.12, c.z, 0, c.a, 0);
    kit.sphere('woodDark', 0.06, c.x, 3.5, c.z, 1, 1, 1, 8, 6);
  }
  for (let k = 0; k < 8; k++) {
    if (k === 7) continue; // front face (between 337.5° and 22.5°) left open
    const c1 = corners[k], c2 = corners[(k + 1) % 8];
    const p1 = new THREE.Vector3(c1.x, 3.44, c1.z), p2 = new THREE.Vector3(c2.x, 3.44, c2.z);
    kit.beam('woodDark', p1, p2, 0.07, 0.065);
    const q1 = new THREE.Vector3(c1.x, 3.1, c1.z), q2 = new THREE.Vector3(c2.x, 3.1, c2.z);
    kit.beam('woodTrim', q1, q2, 0.045, 0.04);
  }

  /* -- cap (slate shingled octagonal cone) -- */
  kit.cyl('slate', 0.07, 1.56, 1.72, 8, 0, 5.28, 0, 0, OCT, 0);
  kit.cyl('woodTrim', 1.63, 1.63, 0.11, 8, 0, 4.46, 0, 0, OCT, 0);
  // eave shadow ring under cap
  kit.cyl('woodDark', 1.5, 1.56, 0.06, 8, 0, 4.4, 0, 0, OCT, 0);
  // finial
  kit.cyl('copper', 0.035, 0.07, 0.42, 8, 0, 6.3, 0, 0, 0);
  kit.sphere('copper', 0.115, 0, 6.56, 0, 1, 1, 1, 12, 8);
  kit.sphere('brass', 0.05, 0, 6.69, 0, 1, 1, 1, 8, 6);
  // weather vane rod
  kit.cyl('iron', 0.018, 0.018, 0.62, 6, 0, 7.02, 0, 0, 0);

  /* -- axle housing -- */
  kit.cyl('woodDark', 0.27, 0.27, 0.5, 12, 0, 5.02, 1.3, Math.PI / 2, 0, 0);
  kit.cyl('woodTrim', 0.17, 0.27, 0.42, 12, 0, 5.02, 1.72, Math.PI / 2, 0, 0);
  kit.cyl('iron', 0.135, 0.135, 1.05, 10, 0, 5.02, 2.2, Math.PI / 2, 0, 0);
  // little cap window / hatch above the axle
  kit.box('woodTrim', 0.42, 0.5, 0.06, 0, 4.95, 0.99, -0.18, 0, 0);

  /* -- windows / doors -- */
  // lower row (flowers on the visible faces)
  addTowerWindow(ctx, kit, 0, 1.46, 0.5, 0.8, { flowerBox: true });
  addTowerWindow(ctx, kit, 45, 1.46, 0.5, 0.8, { flowerBox: true });
  addTowerWindow(ctx, kit, 90, 1.46, 0.5, 0.8, { flowerBox: true });
  addTowerWindow(ctx, kit, 135, 1.46, 0.5, 0.8, { flowerBox: false });
  addTowerWindow(ctx, kit, 180, 1.46, 0.5, 0.8, { flowerBox: false });
  addTowerWindow(ctx, kit, 225, 1.46, 0.5, 0.8, { flowerBox: false });
  addTowerWindow(ctx, kit, 270, 1.46, 0.5, 0.8, { flowerBox: true });
  addTowerWindow(ctx, kit, 315, 1.46, 0.5, 0.8, { flowerBox: true });
  // upper row
  for (let k = 0; k < 8; k++) {
    addTowerWindow(ctx, kit, k * 45, 3.52, 0.44, 0.72, { flowerBox: false });
  }

  // ground door on the 45° face
  {
    const a = Math.PI / 4;
    const yB = 0.1;
    const ap = towerR(yB + 0.6) * AP;
    const base = mat4(Math.sin(a) * (ap + 0.035), yB, Math.cos(a) * (ap + 0.035), 0, a, 0);
    addArchDoor(kit, base, 0.62, 1.2, 'doorRed', 'stoneDark', 0.085);
    // step
    const sd = ap + 0.26;
    kit.box('stone', 1.0, 0.11, 0.48, Math.sin(a) * sd, 0.055, Math.cos(a) * sd, 0, a, 0);
    // lantern beside the door (tangent offset)
    const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const lx = Math.sin(a) * (ap + 0.035) + right.x * 0.62, lz = Math.cos(a) * (ap + 0.035) + right.z * 0.62;
    addWallLantern(kit, mat4(lx, 1.95, lz, 0, a, 0));
    ctx.addLocalLight(lx + LAYOUT.windmill[0], 1.9, lz + LAYOUT.windmill[2], 0xffb060, 3.4, 5.5);
  }

  // gallery door on the 0° face
  {
    const a = 0, yB = 2.78;
    const ap = towerR(yB + 0.3) * AP;
    const base = mat4(Math.sin(a) * (ap + 0.035), yB, Math.cos(a) * (ap + 0.035), 0, a, 0);
    addArchDoor(kit, base, 0.46, 0.62, 'doorGreen', 'woodTrim', 0.065);
    // tiny lantern by the door
    addWallLantern(kit, mat4(0.6, 3.28, ap + 0.03, 0, 0, 0));
  }

  /* -- ladder leaning on the gallery (front-left face) -- */
  {
    const a = -Math.PI / 4;
    const dx = Math.sin(a), dz = Math.cos(a);      // outward normal of the -45° face
    const px = Math.cos(a), pz = -Math.sin(a);     // along the face
    const T = new THREE.Vector3(dx * 2.5, 2.86, dz * 2.5);
    const B = new THREE.Vector3(dx * 3.62, 0.05, dz * 3.62);
    const halfW = 0.27;
    const side = (p, s) => new THREE.Vector3(p.x + px * halfW * s, p.y, p.z + pz * halfW * s);
    for (const s of [-1, 1]) kit.beam('woodMid', side(T, s), side(B, s), 0.06, 0.065);
    for (let i = 0; i < 6; i++) {
      const t = 0.12 + i * 0.145;
      const c = T.clone().lerp(B, t);
      kit.beam('woodMid', side(c, -1), side(c, 1), 0.05, 0.05);
    }
  }

  const meshes = kit.build(group, mats, { noShadow: ['glassWarm', 'lampGlass', 'clothCream', 'clothWhite'] });

  /* -- rotating sails -- */
  const TILT = 0.09;
  const pivot = new THREE.Group();
  pivot.position.set(0, 5.02, 2.58);
  pivot.rotation.x = -TILT;
  group.add(pivot);

  const sailKit = new Kit();
  // hub
  sailKit.cyl('woodTrim', 0.27, 0.3, 0.34, 12, 0, 0, -0.02, Math.PI / 2, 0, 0);
  sailKit.cyl('woodDark', 0.2, 0.27, 0.14, 12, 0, 0, -0.24, Math.PI / 2, 0, 0);
  sailKit.sphere('copper', 0.165, 0, 0, 0.2, 1, 1, 0.75, 14, 10);
  sailKit.cyl('brass', 0.03, 0.05, 0.12, 8, 0, 0, 0.3, Math.PI / 2, 0, 0);

  const SAIL_R = 2.86;
  for (let k = 0; k < 4; k++) {
    const rz = k * Math.PI / 2;
    const R = new THREE.Matrix4().makeRotationZ(rz);
    const M = (x, y, z, rx = 0, ry = 0, rzz = 0) => R.clone().multiply(mat4(x, y, z, rx, ry, rzz));

    // main spar
    sailKit.add('woodDark', new THREE.BoxGeometry(0.115, SAIL_R + 0.1, 0.09), M(0, 0.1 + (SAIL_R + 0.1) / 2, 0.03));
    // spar tip
    sailKit.add('woodDark', new THREE.SphereGeometry(0.075, 8, 6), M(0, SAIL_R + 0.22, 0.03));
    // lattice rails
    sailKit.add('woodMid', new THREE.BoxGeometry(0.055, 2.16, 0.055), M(0.965, 1.86, 0.085));
    sailKit.add('woodMid', new THREE.BoxGeometry(0.042, 2.16, 0.045), M(0.5, 1.86, 0.085));
    // bars
    for (let i = 0; i < 11; i++) {
      const y = 0.84 + i * 0.208;
      sailKit.add('woodMid', new THREE.BoxGeometry(0.95, 0.037, 0.045), M(0.525, y, 0.082));
    }
    // canvas sail
    sailKit.add('clothCream', new THREE.BoxGeometry(0.93, 2.1, 0.02), M(0.52, 1.86, 0.035));
    // leading strip + hem strip
    sailKit.add('clothWhite', new THREE.BoxGeometry(0.11, 2.2, 0.028), M(0.955, 1.86, 0.105));
    // strut from hub to sail leading edge
    sailKit.add('woodDark', new THREE.BoxGeometry(0.05, 0.9, 0.05), M(0.5, 0.45, 0.03, 0, 0, -Math.PI / 4));
  }
  const sails = new THREE.Group();
  pivot.add(sails);
  sailKit.build(sails, mats, { noShadow: ['clothCream', 'clothWhite'], noReceive: ['clothCream', 'clothWhite'] });

  // weather vane arrow (separate mesh so it can turn with the wind)
  const vane = new THREE.Group();
  const vk = new Kit();
  vk.box('iron', 0.62, 0.035, 0.035, 0.08, 0, 0);
  vk.cyl('iron', 0.0001, 0.07, 0.16, 4, 0.46, 0, 0, 0, 0, -Math.PI / 2);
  vk.box('iron', 0.16, 0.14, 0.03, -0.24, 0.05, 0);
  vk.sphere('brass', 0.04, 0, 0, 0, 1, 1, 1, 8, 6);
  vk.build(vane, mats, { noShadow: ['iron', 'brass'] });
  vane.position.set(0, 7.24, 0);
  group.add(vane);

  /* -- animation -- */
  ctx.updaters.push((t, dt) => {
    sails.rotation.z -= dt * (0.52 + Math.sin(t * 0.23) * 0.07);
    vane.rotation.y = Math.sin(t * 0.27) * 0.9 + Math.sin(t * 0.11) * 0.4;
  });

  // a soft warm light behind the gallery door / lantern for night
  return group;
}
