// Half-timbered bakery / café annex + brick bread-oven connector.
// Built in world space (local coords + LAYOUT.cafe offset applied through OC matrix).
import * as THREE from 'three';
import { LAYOUT, Kit, mat4, archShape, rand } from './util.js';

const OX = LAYOUT.cafe[0], OZ = LAYOUT.cafe[2];
const OC = new THREE.Matrix4().makeTranslation(OX, 0, OZ);

function shapeGeoNormalized(shape, w, h, seg = 14) {
  const g = new THREE.ShapeGeometry(shape, seg);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  return g;
}
function archFrameGeo(w, h, f) {
  const outer = archShape(w + 2 * f, h + f + 0.07);
  const hole = new THREE.Path();
  const r = w / 2, bh = h - r, y0 = 0.07;
  hole.moveTo(-r, y0); hole.lineTo(r, y0); hole.lineTo(r, y0 + bh);
  hole.absarc(0, y0 + bh, r, 0, Math.PI, false);
  hole.lineTo(-r, y0);
  outer.holes.push(hole);
  return new THREE.ShapeGeometry(outer, 14);
}

/* register flowers for a window box described in a window-local matrix (facing +Z) */
function emitBoxFlowers(ctx, baseWorld, w, fbY, fbZ) {
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const n = Math.max(3, Math.round((w + 0.06) / 0.115));
  for (let i = 0; i < n; i++) {
    const off = ((i + 0.5) / n - 0.5) * (w + 0.04);
    v.set(off, fbY + 0.17 + rand(ctx.rng, 0, 0.07), fbZ + rand(ctx.rng, -0.03, 0.03)).applyMatrix4(baseWorld);
    ctx.addFlower(v.x, v.y, v.z, ctx.randColor(), rand(ctx.rng, 0.85, 1.15));
  }
}

/* rectangular window: local frame facing +Z, bottom edge at y=0 */
function rectWindow(ctx, kit, baseLocal, w, h, opts = {}) {
  const {
    frame = 'woodTrim', shutters = true, flowerBox = false, mullionV = true, mullionH = true,
  } = opts;
  const mul = (m) => baseLocal.clone().multiply(m);
  const baseWorld = OC.clone().multiply(baseLocal);

  // glass + frame
  kit.add('glassWarm', new THREE.PlaneGeometry(w, h), mul(mat4(0, h / 2, 0.02)));
  kit.add(frame, new THREE.BoxGeometry(0.075, h + 0.15, 0.075), mul(mat4(-(w / 2 + 0.0375), h / 2, 0.03)));
  kit.add(frame, new THREE.BoxGeometry(0.075, h + 0.15, 0.075), mul(mat4(w / 2 + 0.0375, h / 2, 0.03)));
  kit.add(frame, new THREE.BoxGeometry(w + 0.15, 0.075, 0.075), mul(mat4(0, h + 0.0375, 0.03)));
  kit.add(frame, new THREE.BoxGeometry(w + 0.15, 0.075, 0.075), mul(mat4(0, -0.0375, 0.03)));
  if (mullionV) kit.add(frame, new THREE.BoxGeometry(0.036, h, 0.04), mul(mat4(0, h / 2, 0.045)));
  if (mullionH) kit.add(frame, new THREE.BoxGeometry(w, 0.036, 0.04), mul(mat4(0, h / 2, 0.045)));
  kit.add('stone', new THREE.BoxGeometry(w + 0.24, 0.07, 0.2), mul(mat4(0, -0.075, 0.065)));

  if (shutters) {
    const sw = w * 0.45, sh = h + 0.06;
    const sx = w / 2 + 0.075 + sw / 2 + 0.02;
    for (const side of [-1, 1]) {
      kit.add('shutterGreen', new THREE.BoxGeometry(sw, sh, 0.045), mul(mat4(side * sx, h / 2, 0.02)));
      for (const fy of [-0.24, 0.24]) {
        kit.add('woodTrim', new THREE.BoxGeometry(sw * 0.78, 0.026, 0.055), mul(mat4(side * sx, h * (0.5 + fy), 0.022)));
      }
    }
  }

  if (flowerBox) {
    const fbY = -0.2, fbZ = 0.13;
    kit.add('woodMid', new THREE.BoxGeometry(w + 0.12, 0.15, 0.2), mul(mat4(0, fbY, fbZ)));
    kit.add('soilDark', new THREE.BoxGeometry(w + 0.05, 0.04, 0.15), mul(mat4(0, fbY + 0.065, fbZ)));
    const blobs = Math.max(3, Math.round((w + 0.08) / 0.14));
    for (let i = 0; i < blobs; i++) {
      const off = ((i + 0.5) / blobs - 0.5) * (w + 0.03);
      kit.add(i % 2 ? 'leafA' : 'leafB', new THREE.SphereGeometry(0.085, 8, 6),
        mul(mat4(off, fbY + 0.12 + rand(ctx.rng, -0.01, 0.03), fbZ, 0, 0, 0, 1.25, 0.72, 0.9)));
    }
    emitBoxFlowers(ctx, baseWorld, w, fbY, fbZ);
  }
}

/* wall lantern hanging from a bracket (local: wall at z=0, faces +Z) */
function addWallLantern(kit, m) {
  kit.add('iron', new THREE.BoxGeometry(0.035, 0.035, 0.3), m.clone().multiply(mat4(0, 0.16, 0.14)));
  kit.add('iron', new THREE.BoxGeometry(0.03, 0.2, 0.03), m.clone().multiply(mat4(0, 0.23, 0.02)));
  kit.add('iron', new THREE.BoxGeometry(0.022, 0.24, 0.022), m.clone().multiply(mat4(0, 0.085, 0.075, Math.PI / 4, 0, 0)));
  const lm = m.clone().multiply(mat4(0, 0.15, 0.27));
  kit.add('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.07, 5), lm.clone().multiply(mat4(0, 0, 0)));
  kit.add('iron', new THREE.ConeGeometry(0.13, 0.1, 6), lm.clone().multiply(mat4(0, -0.07, 0)));
  kit.add('lampGlass', new THREE.CylinderGeometry(0.09, 0.075, 0.2, 6), lm.clone().multiply(mat4(0, -0.215, 0)));
  kit.add('iron', new THREE.CylinderGeometry(0.08, 0.055, 0.035, 6), lm.clone().multiply(mat4(0, -0.325, 0)));
  kit.add('iron', new THREE.ConeGeometry(0.045, 0.055, 6), lm.clone().multiply(mat4(0, -0.365, 0)));
}

/* terracotta pot with a bush; returns world position of the plant top for flowers */
function addPot(ctx, kit, O, lx, ly, lz, scale = 1) {
  const m = mat4(lx, ly, lz, 0, 0, 0, scale, scale, scale);
  kit.add('terracotta', new THREE.CylinderGeometry(0.14, 0.1, 0.24, 12), m.clone().multiply(mat4(0, 0.12, 0)));
  kit.add('terracotta', new THREE.CylinderGeometry(0.155, 0.155, 0.045, 12), m.clone().multiply(mat4(0, 0.235, 0)));
  kit.add('soilDark', new THREE.CylinderGeometry(0.13, 0.13, 0.02, 12), m.clone().multiply(mat4(0, 0.258, 0)));
  kit.add('leafB', new THREE.SphereGeometry(0.16, 10, 8), m.clone().multiply(mat4(0, 0.4, 0, 0, 0, 0, 1.1, 0.9, 1.1)));
  kit.add('leafA', new THREE.SphereGeometry(0.11, 8, 6), m.clone().multiply(mat4(0.1, 0.5, 0.05, 0, 0, 0, 1, 0.8, 1)));
  kit.add('leafC', new THREE.SphereGeometry(0.09, 8, 6), m.clone().multiply(mat4(-0.1, 0.48, -0.04, 0, 0, 0, 1, 0.8, 1)));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    ctx.addFlower(O[0] + lx + Math.sin(a) * 0.13 * scale, ly + (0.46 + (i % 2) * 0.06) * scale, O[2] + lz + Math.cos(a) * 0.13 * scale, ctx.randColor(), 1.0);
  }
}

/* ------------------------------------------------------------------ */
export function buildCafe(ctx) {
  const { mats } = ctx;
  const group = new THREE.Group();
  group.name = 'cafe';
  const kit = new Kit();
  const O = LAYOUT.cafe;

  /* ---------------- walls (extruded pentagon: box + gable) ---------------- */
  {
    const s = new THREE.Shape();
    s.moveTo(-1.8, 0); s.lineTo(1.8, 0); s.lineTo(1.8, 2.55); s.lineTo(0, 3.85); s.lineTo(-1.8, 2.55); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 3.05, bevelEnabled: false });
    g.translate(0, 0, -1.525);
    const body = new THREE.Mesh(g, mats.plaster);
    body.castShadow = true; body.receiveShadow = true;
    group.add(body);
  }

  /* ---------------- timber framing ---------------- */
  const T = 'woodTrim';
  // front wall (z = 1.555)
  kit.box(T, 0.16, 2.56, 0.075, -1.73, 1.275, 1.555);
  kit.box(T, 0.16, 2.56, 0.075, 1.73, 1.275, 1.555);
  kit.box(T, 3.62, 0.14, 0.075, 0, 2.485, 1.555);
  kit.box(T, 3.62, 0.13, 0.08, 0, 2.62, 1.555);
  kit.box(T, 2.42, 0.13, 0.075, -0.61, 0.065, 1.555);
  kit.box(T, 0.42, 0.13, 0.075, 1.63, 0.065, 1.555);
  kit.box(T, 0.1, 1.68, 0.075, -1.47, 1.6, 1.555);
  kit.box(T, 0.1, 1.68, 0.075, 0.226, 1.6, 1.555);
  kit.box(T, 0.1, 1.9, 0.075, 0.46, 1.5, 1.555);
  // gable king post + braces
  kit.box(T, 0.11, 0.34, 0.075, 0, 3.66, 1.555);
  kit.beam(T, new THREE.Vector3(-1.6, 2.66, 1.555), new THREE.Vector3(-0.52, 3.17, 1.555), 0.1, 0.072);
  kit.beam(T, new THREE.Vector3(1.6, 2.66, 1.555), new THREE.Vector3(0.52, 3.17, 1.555), 0.1, 0.072);
  // side walls
  for (const sx of [-1, 1]) {
    kit.box(T, 0.075, 2.56, 0.16, sx * 1.83, 1.275, 1.455);
    kit.box(T, 0.075, 2.56, 0.16, sx * 1.83, 1.275, -1.455);
    kit.box(T, 0.075, 0.14, 3.05, sx * 1.835, 2.485, 0);
    kit.box(T, 0.075, 0.13, 3.05, sx * 1.835, 0.065, 0);
  }
  // right wall studs + braces
  for (const sz of [-1.22, 1.22]) kit.box(T, 0.075, 2.56, 0.1, 1.835, 1.275, sz);
  kit.beam(T, new THREE.Vector3(1.835, 2.39, 1.17), new THREE.Vector3(1.835, 1.98, 0.88), 0.075, 0.1);
  kit.beam(T, new THREE.Vector3(1.835, 2.39, -1.17), new THREE.Vector3(1.835, 1.98, -0.88), 0.075, 0.1);
  // back wall studs
  kit.box(T, 0.1, 2.56, 0.075, 0, 1.275, -1.555);
  kit.box(T, 3.62, 0.14, 0.075, 0, 2.485, -1.545);
  kit.box(T, 3.62, 0.13, 0.075, 0, 0.065, -1.545);

  /* ---------------- roof ---------------- */
  {
    const th = Math.atan2(1.5167, 2.1); // ~35.85°
    const L = Math.sqrt(2.1 * 2.1 + 1.5167 * 1.5167);
    const depth = 3.72;
    for (const sx of [-1, 1]) {
      kit.box('roofTile', L, 0.11, depth, sx * 1.082, 3.136, 0.03, 0, 0, -sx * th);
      // bargeboards front & back
      for (const ez of [1.88, -1.83]) {
        kit.beam('woodDark', new THREE.Vector3(0, 3.79, ez), new THREE.Vector3(sx * 2.14, 2.26, ez), 0.18, 0.07);
      }
      // eave fascia
      kit.box('woodDark', 0.075, 0.15, depth + 0.02, sx * 2.125, 2.31, 0.03);
    }
    // ridge
    kit.cyl('roofRidge', 0.105, 0.105, depth + 0.06, 10, 0, 3.885, 0.03, Math.PI / 2, 0, 0);
    kit.sphere('roofRidge', 0.105, 0, 3.885, 1.88 + 0.03, 1, 1, 0.7, 10, 6);
    kit.sphere('roofRidge', 0.105, 0, 3.885, -1.85, 1, 1, 0.7, 10, 6);
    // purlin ends peeking under the gable
    for (const sx of [-1, 1]) {
      kit.box('woodDark', 0.12, 0.12, 0.32, sx * 1.55, 2.745, 1.79, 0, 0, -sx * th);
    }
  }

  /* ---------------- chimney ---------------- */
  {
    const cx = 1.02, cz = -0.62;
    kit.box('chimneyBrick', 0.46, 1.56, 0.46, cx, 3.52, cz);
    kit.box('stone', 0.6, 0.08, 0.6, cx, 4.34, cz);
    for (const dx of [-0.11, 0.11]) {
      kit.cyl('terracotta', 0.07, 0.085, 0.24, 10, cx + dx, 4.5, cz);
      kit.cyl('dark', 0.055, 0.055, 0.02, 10, cx + dx, 4.62, cz);
    }
    ctx.smokeSources.push({ x: O[0] + cx, y: 4.78, z: O[2] + cz, scale: 1.0, rate: 1.0 });
  }

  /* ---------------- shop window ---------------- */
  {
    const wx = -0.63, ww = 1.54, wy0 = 0.8, wh = 1.32;
    // glowing interior plane (normalised UV baked in textures.js)
    kit.add('shopGlass', new THREE.PlaneGeometry(ww, wh), mat4(wx, wy0 + wh / 2, 1.545));
    // frame
    kit.box('woodTrim', 0.09, wh + 0.16, 0.11, wx - ww / 2 - 0.045, wy0 + wh / 2, 1.57);
    kit.box('woodTrim', 0.09, wh + 0.16, 0.11, wx + ww / 2 + 0.045, wy0 + wh / 2, 1.57);
    kit.box('woodTrim', ww + 0.18, 0.09, 0.11, wx, wy0 + wh + 0.045, 1.57);
    kit.box('woodTrim', ww + 0.18, 0.09, 0.11, wx, wy0 - 0.045, 1.57);
    // mullions
    kit.box('woodTrim', 0.05, wh, 0.085, wx - 0.26, wy0 + wh / 2, 1.59);
    kit.box('woodTrim', 0.05, wh, 0.085, wx + 0.3, wy0 + wh / 2, 1.59);
    kit.box('woodTrim', ww, 0.046, 0.085, wx, 1.74, 1.59);
    // sill shelf
    kit.box('woodTrim', ww + 0.3, 0.08, 0.3, wx, wy0 - 0.085, 1.66);
    // warm inner reveal glow strip under the awning? (kept simple)

    // --- breads on the sill ---
    const sy = wy0 - 0.045 + 0.02; // top of sill ≈ 0.775
    // paper bag with baguettes (left)
    kit.box('paperBag', 0.2, 0.24, 0.11, wx - 0.5, sy + 0.13, 1.68, 0.06, 0.12, 0.04);
    kit.cyl('breadMid', 0.034, 0.024, 0.46, 8, wx - 0.56, sy + 0.36, 1.67, 0.12, 0, 0.2);
    kit.cyl('breadLight', 0.032, 0.022, 0.42, 8, wx - 0.46, sy + 0.34, 1.69, -0.06, 0, -0.12);
    kit.cyl('breadMid', 0.03, 0.022, 0.4, 8, wx - 0.51, sy + 0.33, 1.72, 0.2, 0, 0.06);
    // round loaf
    kit.sphere('breadCrust', 0.105, wx - 0.12, sy + 0.08, 1.68, 1.18, 0.78, 1.0, 12, 8);
    kit.sphere('breadLight', 0.06, wx - 0.02, sy + 0.07, 1.71, 1.1, 0.7, 1.0, 10, 6);
    // croissants on a little board
    kit.box('woodWarm', 0.36, 0.03, 0.2, wx + 0.3, sy + 0.015, 1.69);
    kit.add('breadMid', new THREE.TorusGeometry(0.052, 0.03, 6, 12, 4.3), mat4(wx + 0.22, sy + 0.06, 1.69, Math.PI / 2, 0, 0.9));
    kit.add('breadLight', new THREE.TorusGeometry(0.048, 0.028, 6, 12, 4.3), mat4(wx + 0.4, sy + 0.06, 1.67, Math.PI / 2, 0, -0.5));
    // basket of buns (right edge of window)
    kit.cyl('woodMid', 0.155, 0.12, 0.15, 12, wx + 0.62, sy + 0.075, 1.7);
    for (let i = 0; i < 3; i++) kit.sphere('breadLight', 0.07, wx + 0.57 + i * 0.06, sy + 0.15 + (i % 2) * 0.03, 1.7 + (i - 1) * 0.03, 1.1, 0.8, 1.0, 8, 6);
  }

  /* ---------------- door + fanlight ---------------- */
  {
    const dx = 1.02;
    const base = mat4(dx, 0, 1.555);
    const mul = (m) => base.clone().multiply(m);
    // frame
    kit.add('woodTrim', archFrameGeo(0.8, 2.2, 0.085), mul(mat4(0, -0.09, 0.03)));
    // leaf
    kit.add('doorGreen', new THREE.BoxGeometry(0.78, 1.78, 0.07), mul(mat4(0, 0.9, 0.0)));
    // glass pane
    kit.add('glassWarm', new THREE.PlaneGeometry(0.56, 0.62), mul(mat4(0, 1.45, 0.041)));
    kit.add('woodTrim', new THREE.BoxGeometry(0.05, 0.64, 0.035), mul(mat4(0, 1.45, 0.048)));
    kit.add('woodTrim', new THREE.BoxGeometry(0.58, 0.05, 0.035), mul(mat4(0, 1.45, 0.048)));
    kit.add('woodTrim', new THREE.BoxGeometry(0.6, 0.05, 0.05), mul(mat4(0, 1.11, 0.03)));
    kit.add('woodTrim', new THREE.BoxGeometry(0.6, 0.05, 0.05), mul(mat4(0, 1.79, 0.03)));
    // fanlight (semicircle)
    kit.add('glassWarm', new THREE.CircleGeometry(0.345, 18, 0, Math.PI), mul(mat4(0, 1.84, 0.03)));
    kit.add('woodTrim', new THREE.BoxGeometry(0.8, 0.07, 0.085), mul(mat4(0, 1.82, 0.04)));
    for (const a of [Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4]) {
      kit.add('woodTrim', new THREE.BoxGeometry(0.024, 0.34, 0.03),
        mul(mat4(Math.cos(a) * 0.17, 1.84 + Math.sin(a) * 0.17, 0.046, 0, 0, a - Math.PI / 2)));
    }
    // brass details
    kit.add('brass', new THREE.SphereGeometry(0.038, 10, 8), mul(mat4(0.3, 0.95, 0.065)));
    kit.add('brass', new THREE.BoxGeometry(0.035, 0.14, 0.02), mul(mat4(0.3, 0.88, 0.045)));
    kit.add('brass', new THREE.BoxGeometry(0.22, 0.04, 0.025), mul(mat4(0, 0.86, 0.042)));
    kit.add('brass', new THREE.BoxGeometry(0.68, 0.1, 0.02), mul(mat4(0, 0.1, 0.042)));
    for (const hy of [0.32, 1.62]) kit.add('iron', new THREE.BoxGeometry(0.13, 0.035, 0.022), mul(mat4(-0.3, hy, 0.04)));
    // step + doormat
    kit.box('stone', 1.08, 0.12, 0.46, dx, 0.04, 1.75);
    kit.box('cushion', 0.62, 0.028, 0.36, dx, 0.115, 2.02);
  }

  /* ---------------- striped awning ---------------- */
  {
    const x0 = -1.74, x1 = 0.44, w = x1 - x0, cx = (x0 + x1) / 2;
    const topY = 2.35, topZ = 1.57, outY = 2.04, outZ = 2.43;
    const dy = topY - outY, dz = outZ - topZ;
    const L = Math.sqrt(dy * dy + dz * dz), ang = Math.atan2(dy, dz);
    kit.box('awning', w, 0.028, L, cx, (topY + outY) / 2, (topZ + outZ) / 2, ang, 0, 0);
    // front bar
    kit.box('woodTrim', w + 0.04, 0.04, 0.04, cx, outY - 0.015, outZ);
    // scalloped valance
    const n = 12, sw = w / n;
    for (let i = 0; i < n; i++) {
      const key = i % 2 === 0 ? 'awningValanceA' : 'awningValanceB';
      kit.add(key, new THREE.CircleGeometry(sw / 2, 10, Math.PI, Math.PI), mat4(x0 + (i + 0.5) * sw, outY - 0.03, outZ + 0.005));
    }
    // support posts
    for (const px of [x0 + 0.06, x1 - 0.06]) {
      kit.cyl('woodTrim', 0.026, 0.03, outY - 0.02, 8, px, (outY - 0.02) / 2, outZ - 0.03);
      kit.cyl('iron', 0.05, 0.06, 0.05, 8, px, 0.025, outZ - 0.03);
    }
    // little side curtains (triangles) - skip
  }

  /* ---------------- gable round window + flower box ---------------- */
  {
    const cy = 3.12, cz = 1.548;
    // frame: ring made of torus (facing +Z) + outer wood ring
    kit.add('woodTrim', new THREE.TorusGeometry(0.355, 0.055, 8, 28), mat4(0, cy, cz + 0.02));
    kit.add('glassWarm', new THREE.CircleGeometry(0.33, 24), mat4(0, cy, cz + 0.012));
    kit.add('woodTrim', new THREE.BoxGeometry(0.045, 0.66, 0.035), mat4(0, cy, cz + 0.045));
    kit.add('woodTrim', new THREE.BoxGeometry(0.66, 0.045, 0.035), mat4(0, cy, cz + 0.045));
    kit.box('stone', 0.86, 0.065, 0.16, 0, cy - 0.39, cz + 0.06);
    // flower box under it
    const fbY = cy - 0.56, fbZ = 0.16;
    kit.box('woodMid', 0.78, 0.15, 0.2, 0, fbY, cz + fbZ - 0.13);
    kit.box('soilDark', 0.7, 0.04, 0.15, 0, fbY + 0.065, cz + fbZ - 0.13);
    for (let i = 0; i < 5; i++) {
      const off = (i / 4 - 0.5) * 0.66;
      kit.add(i % 2 ? 'leafA' : 'leafB', new THREE.SphereGeometry(0.09, 8, 6),
        mat4(off, fbY + 0.12, cz + fbZ - 0.13, 0, 0, 0, 1.25, 0.72, 0.9));
      ctx.addFlower(O[0] + off + rand(ctx.rng, -0.02, 0.02), cy - 0.39 + rand(ctx.rng, 0, 0.06), O[2] + cz + fbZ - 0.13, ctx.randColor(), rand(ctx.rng, 0.85, 1.1));
    }
  }

  /* ---------------- side window (+X) & back windows ---------------- */
  rectWindow(ctx, kit, mat4(1.825, 0.98, 0.0, 0, Math.PI / 2, 0), 0.82, 0.92, { flowerBox: true });
  rectWindow(ctx, kit, mat4(-0.8, 1.05, -1.555, 0, Math.PI, 0), 0.66, 0.84, { shutters: true });
  rectWindow(ctx, kit, mat4(0.86, 1.05, -1.555, 0, Math.PI, 0), 0.66, 0.84, { shutters: true });

  /* ---------------- wall lantern by the door ---------------- */
  addWallLantern(kit, mat4(1.62, 2.08, 1.555, 0, 0, 0));
  ctx.addLocalLight(O[0] + 1.62, 2.02, O[2] + 1.85, 0xffb060, 4.2, 6.0);

  /* ---------------- potted plants ---------------- */
  addPot(ctx, kit, O, 1.68, 0.035, 2.08, 1.0);
  addPot(ctx, kit, O, 0.28, 0.035, 1.86, 0.85);

  /* ---------------- ivy on the front-right corner ---------------- */
  for (let i = 0; i < 9; i++) {
    const y = 0.5 + i * 0.24;
    const t = i * 0.9;
    kit.add(i % 3 === 0 ? 'leafD' : (i % 3 === 1 ? 'leafA' : 'leafB'), new THREE.SphereGeometry(0.13 + (i % 3) * 0.025, 8, 6),
      mat4(1.82 + Math.sin(t) * 0.1, y, 1.5 + Math.cos(t * 1.3) * 0.1, 0, 0, 0, 1.0, 0.8, 1.0));
  }

  /* ---------------- hanging sign (animated pivot) ---------------- */
  {
    // bracket (static)
    kit.box('iron', 0.045, 0.045, 0.86, 1.72, 2.52, 1.95);
    kit.beam('iron', new THREE.Vector3(1.72, 2.2, 1.57), new THREE.Vector3(1.72, 2.49, 2.19), 0.035, 0.035);
    kit.sphere('brass', 0.055, 1.72, 2.52, 2.39, 1, 1, 1, 8, 6);
    // swinging board
    const pivot = new THREE.Group();
    pivot.position.set(O[0] + 1.72, 2.5, O[2] + 2.1);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.045), mats.woodDark);
    board.position.set(0, -0.56, 0);
    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.48), mats.signFace);
    faceF.position.set(0, -0.56, 0.024);
    const faceB = faceF.clone();
    faceB.position.z = -0.024; faceB.rotation.y = Math.PI;
    const chainGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.3, 5);
    for (const sx of [-0.2, 0.2]) {
      const ch = new THREE.Mesh(chainGeo, mats.iron);
      ch.position.set(sx, -0.15, 0);
      pivot.add(ch);
    }
    board.castShadow = true;
    pivot.add(board, faceF, faceB);
    group.add(pivot);
    ctx.updaters.push((t) => {
      pivot.rotation.z = Math.sin(t * 1.25) * 0.06 + Math.sin(t * 0.63 + 1.0) * 0.025;
    });
  }

  /* ---------------- brick bread-oven lean-to (on the café's left wall) ---------------- */
  {
    const ax = -2.04, az = -0.175;
    const W = 1.16, D = 1.9;
    // brick block + stone base course
    kit.box('brick', W, 2.12, D, ax, 1.06, az);
    kit.box('stone', W + 0.04, 0.22, D + 0.04, ax, 0.11, az);
    // shed roof, sloping up toward the café
    const ang = 0.168;
    kit.box('roofTile', W + 0.16, 0.1, D + 0.26, ax, 2.41, az, 0, 0, ang);
    kit.box('woodTrim', W + 0.14, 0.09, D + 0.24, ax, 2.33, az, 0, 0, ang);
    kit.box('woodDark', 0.08, 0.16, D + 0.28, ax - W / 2 - 0.1, 2.2, az);
    // brick oven mouth on the front face
    const fz = az + D / 2 + 0.012;
    const ob = mat4(ax + 0.02, 0.86, fz);
    kit.add('stone', archFrameGeo(0.48, 0.54, 0.1), ob.clone().multiply(mat4(0, -0.1, 0.02)));
    kit.add('ovenGlow', shapeGeoNormalized(archShape(0.48, 0.54), 0.48, 0.54), ob.clone().multiply(mat4(0, 0, 0.032)));
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + 0.84 * (i / 6));
      kit.add('brickDark', new THREE.BoxGeometry(0.1, 0.09, 0.06),
        ob.clone().multiply(mat4(Math.cos(a) * 0.34, 0.3 + Math.sin(a) * 0.34, 0.025, 0, 0, a - Math.PI / 2)));
    }
    // oven shelf with loaves
    kit.box('stone', 0.86, 0.08, 0.3, ax + 0.02, 0.78, fz + 0.09);
    for (let i = 0; i < 3; i++) {
      const lx = ax + 0.02 + (i - 1) * 0.23;
      kit.sphere(i === 1 ? 'breadMid' : 'breadCrust', 0.105, lx, 0.9, fz + 0.09, 1.2, 0.78, 1.0, 10, 8);
      kit.sphere('breadLight', 0.05, lx, 0.94, fz + 0.11, 1.2, 0.6, 1.0, 8, 6);
    }
    // firewood stacked at the left front corner (3 rows)
    const fx0 = ax - 0.5;
    for (let row = 0; row < 3; row++) {
      const n = row === 2 ? 1 : 2;
      for (let i = 0; i < n; i++) {
        kit.cyl(row === 1 ? 'woodMid' : 'trunk', 0.055, 0.06, 0.42, 8,
          fx0 + i * 0.112 + (row === 1 ? 0.056 : 0), 0.3 + row * 0.095, fz + 0.07, Math.PI / 2, 0, 0);
      }
    }
    // stove pipe
    kit.cyl('iron', 0.07, 0.07, 0.56, 8, ax - 0.26, 2.66, az - 0.5);
    kit.cone('iron', 0.14, 0.12, 8, ax - 0.26, 2.99, az - 0.5);
    ctx.smokeSources.push({ x: O[0] + ax - 0.26, y: 3.08, z: O[2] + az - 0.5, scale: 0.55, rate: 0.7 });
  }

  const meshList = kit.build(group, mats, {
    noShadow: ['glassWarm', 'shopGlass', 'lampGlass', 'ovenGlow', 'awning', 'awningValanceA', 'awningValanceB', 'paperBag'],
    noReceive: ['glassWarm', 'shopGlass', 'lampGlass', 'ovenGlow', 'awning', 'awningValanceA', 'awningValanceB'],
  });
  // allow glow registry to include café-specific materials (already in mats._glowList)
  return group;
}
