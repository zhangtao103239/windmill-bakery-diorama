// ============================================================================
//  Windmill Bakery — PRINT KIT model (JSCAD v2 CSG, single colour FDM)
//  Target: Bambu Lab A1 mini (180 x 180 x 180 mm), 0.4 mm nozzle
//  Units: mm.  Print axes: X = diorama X, Y = diorama Z (depth), Z = up.
//  1 three.js unit = 10 mm  (base 162 x 162 mm)
//  Real boolean CSG: recessed windows/doors, pond basin, watertight unions.
// ============================================================================
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const J = require('@jscad/modeling');
const { primitives, booleans, transforms, extrusions, hulls, measurements } = J;
const {
  cuboid, cylinder, cylinderElliptic, sphere, polygon, rectangle, circle, roundedRectangle,
} = primitives;
const { union, subtract } = booleans;
const { translate, rotateX, rotateY, rotateZ, scale } = transforms;
const { extrudeLinear } = extrusions;
const { hull } = hulls;

const PI = Math.PI;
const cos22 = Math.cos(PI / 8);

/* ------------------------------------------------------------------ */
/* layout (mm) — mirrors the web diorama                               */
/* ------------------------------------------------------------------ */
export const L = {
  topZ: 19.6,
  windmill: [-34, -10.5],
  pond: { x: 45.5, y: 38, r: 13 },
  cafe: { x: 19, y: 0.75 },
  oven: { x: -3.3, y: -1.0 },
  table: { x: 20.5, y: 35 },
  trees: [
    { kind: 'round', x: -53, y: 31.5, s: 1.08, rot: 0.4 },
    { kind: 'round', x: -53.5, y: -39.5, s: 0.94, rot: 1.7 },
    { kind: 'round', x: 55.5, y: -12.5, s: 0.9, rot: 2.9 },
    { kind: 'pine', x: 49.5, y: -33.5, s: 1.04, rot: 0.8 },
    { kind: 'pine', x: 22, y: -47, s: 0.86, rot: 2.2 },
  ],
};

const PLAZA = [
  [-24, 66.6], [-10, 66.8], [8, 66.8], [28.5, 66.6],
  [33, 53], [30.5, 43.5], [31.8, 34], [30.5, 26], [24.5, 21.2], [13, 20.2],
  [1, 23], [-7.2, 21], [-9, 15], [-11, 9.5], [-14.5, 5.5],
  [-19.5, 5.0], [-23.5, 9.5], [-25, 15.5], [-24.5, 23], [-24.5, 31.5],
  [-26, 40], [-29.5, 49.5], [-29.5, 60],
];

/* ------------------------------------------------------------------ */
/* generic helpers                                                     */
/* ------------------------------------------------------------------ */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/* closed Catmull-Rom sampling for smooth plaza outline */
function catmullClosed(pts, n = 6) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}
/* U(geoms...) — union that tolerates 1 / null entries */
function U(...gs) {
  const list = gs.flat().filter(Boolean);
  if (list.length === 0) throw new Error('union of nothing');
  if (list.length === 1) return list[0];
  return union(...list);
}
function SUB(a, ...cutters) {
  const list = cutters.flat().filter(Boolean);
  if (!list.length) return a;
  return subtract(a, ...list);
}
/* 2D polygon, forced CCW so extrude normals / volumes are positive */
function poly2D(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  const p = area < 0 ? pts.slice().reverse() : pts;
  return polygon({ points: p });
}
function oct2D(R, cx = 0, cy = 0, rot = PI / 8) {
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4 + rot;
    pts.push([cx + Math.sin(a) * R, cy + Math.cos(a) * R]);
  }
  return poly2D(pts);
}
function rr2D(w, h, r) { return roundedRectangle({ size: [w, h], roundRadius: r, segments: 10 }); }
function arch2D(w, h) {
  const r = w / 2, bh = Math.max(0.05, h - r);
  const rect = rectangle({ size: [w, bh], center: [0, bh / 2] });
  const top = circle({ radius: r, segments: 22, center: [0, bh] });
  return union(rect, top);
}
function archFrame2D(w, h, t) {
  return subtract(arch2D(w + 2 * t, h + 2 * t), translate([0, t], arch2D(w, h)));
}

/* 3D primitive helpers -------------------------------------------------- */
/* axis-aligned box; optional single-axis rotations applied in order X, Y, Z */
function box(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  let g = cuboid({ size: [w, h, d] });
  if (rx) g = rotateX(rx, g);
  if (ry) g = rotateY(ry, g);
  if (rz) g = rotateZ(rz, g);
  return translate([x, y, z], g);
}
/* cylinder / frustum along Z: rBot at z0 → rTop at z1 */
function cylZ(rBot, rTop, z0, z1, seg = 24, x = 0, y = 0, rotZ = 0) {
  let g = cylinderElliptic({ startRadius: [rBot, rBot], endRadius: [rTop, rTop], height: z1 - z0, segments: seg });
  if (rotZ) g = rotateZ(rotZ, g);
  return translate([x, y, z0 + (z1 - z0) / 2], g);
}
/* cylinder along Y (axis up in café print frame) */
function cylY(rBot, rTop, y0, y1, seg = 16, x = 0, z = 0) {
  let g = cylinderElliptic({ startRadius: [rBot, rBot], endRadius: [rTop, rTop], height: y1 - y0, segments: seg });
  g = rotateX(-PI / 2, g); // +Z axis -> +Y
  return translate([x, y0, z], g);
}
function ball(r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) {
  let g = sphere({ radius: r, segments: seg });
  if (sx !== 1 || sy !== 1 || sz !== 1) g = scale([sx, sy, sz], g);
  return translate([x, y, z], g);
}
/* extrude a geom2 (drawn in XY) along +Z from z0..z1 with optional x/y shift */
function prismZ(g2, z0, z1, dx = 0, dy = 0) {
  return translate([dx, dy, z0], extrudeLinear({ height: z1 - z0 }, g2));
}
/* extrude a geom2 drawn in (x, z) along Y from y0..y1 (for upright walls facing +Y) */
function prismY(g2, y0, y1, dx = 0, dz = 0) {
  let g = extrudeLinear({ height: y1 - y0 }, g2);
  g = rotateX(PI / 2, g); // (sx, sz, t) -> (sx, -t, sz)
  return translate([dx, y1, dz], g);
}
/* convex hull frustum between two 2D outlines at z0 / z1 */
function frustumOutlines(gBot2, gTop2, z0, z1) {
  const a = translate([0, 0, z0], extrudeLinear({ height: 0.02 }, gBot2));
  const b = translate([0, 0, z1 - 0.02], extrudeLinear({ height: 0.02 }, gTop2));
  return hull(a, b);
}
/* triangular wedge (gusset) between three points, built with tiny hull corners */
function wedge(pA, pB, pC, t = 0.06) {
  return hull(
    translate(pA, cuboid({ size: [t, t, t] })),
    translate(pB, cuboid({ size: [t, t, t] })),
    translate(pC, cuboid({ size: [t, t, t] })),
  );
}

/* ================================================================== */
/* 01 BASE                                                              */
/* ================================================================== */
function fenceGeom(x1, y1, x2, y2) {
  const topZ = L.topZ;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const parts = [];
  for (const zc of [topZ + 2.6, topZ + 5.6]) parts.push(box(len, 1.0, 1.3, len / 2, 0, zc));
  const posts = Math.max(2, Math.round(len / 11) + 1);
  for (let i = 0; i < posts; i++) {
    const t = (i / (posts - 1)) * len;
    parts.push(box(2.2, 2.2, 8.0, t, 0, topZ + 3.8));
    parts.push(cylZ(1.75, 0.15, topZ + 7.6, topZ + 9.0, 4, t, 0, PI / 4));
  }
  const n = Math.floor(len / 2.45);
  for (let i = 0; i <= n; i++) {
    const t = 0.8 + (i / n) * (len - 1.6);
    parts.push(box(1.3, 1.25, 7.0, t, 0, topZ + 3.2));
    parts.push(cylZ(1.02, 0.15, topZ + 6.6, topZ + 7.75, 4, t, 0, PI / 4));
  }
  return translate([x1, y1, 0], rotateZ(ang, U(parts)));
}

function buildBase() {
  const topZ = L.topZ, rng = mulberry32(99);
  const core = [];
  core.push(prismZ(rr2D(162, 162, 9), 0, 2.2));
  core.push(prismZ(rr2D(154, 154, 3.2), 2.2, 11.2));
  // terrain slab with a real cut-out for the pond
  const terr = SUB(rr2D(134, 134, 7), translate([L.pond.x, L.pond.y], circle({ radius: L.pond.r, segments: 52 })));
  core.push(prismZ(terr, 11.2, topZ));
  // pond floor sealing the basin (4 mm below the grass)
  core.push(cylZ(L.pond.r + 0.8, L.pond.r + 0.8, 14.4, 15.8, 52, L.pond.x, L.pond.y));
  // plaza (smooth outline, raised 0.5 mm)
  core.push(prismZ(poly2D(catmullClosed(PLAZA, 6)), topZ - 0.3, topZ + 0.5));
  // foundation curbs
  core.push(prismZ(SUB(oct2D(23.4, L.windmill[0], L.windmill[1]), oct2D(20.9, L.windmill[0], L.windmill[1])), topZ - 0.4, topZ + 1.8));
  const cz = topZ + 0.75, ch = 2.3;
  core.push(box(39.6, 1.5, ch, 19.0, 17.05, cz));     // café front curb
  core.push(box(1.5, 33.6, ch, 38.05, 0.75, cz));    // right
  core.push(box(39.6, 1.5, ch, 19.0, -15.55, cz));   // back
  core.push(box(1.5, 7.6, ch, 0.0, 12.5, cz));       // left-front stub (oven slot between)
  core.push(box(1.5, 4.1, ch, 0.0, -12.75, cz));     // left-back stub

  /* decorations unioned into the base */
  const deco = [];
  // lily pads + lotus on pond floor
  const pads = [[2.4, -1.8, 3.6], [-1.9, 1.8, 2.9], [-1.6, -2.2, 2.3], [3.0, 1.6, 2.0]];
  for (const [dx, dy, r] of pads) deco.push(cylZ(r, r, 15.8, 16.5, 20, L.pond.x + dx, L.pond.y + dy));
  deco.push(ball(1.5, L.pond.x - 1.9, L.pond.y + 1.8, 16.8, 1, 1, 0.55, 10));
  deco.push(ball(0.75, L.pond.x - 1.9, L.pond.y + 1.8, 17.3, 1, 1, 0.8, 8));
  // pebbles on plaza
  let cnt = 0, guard = 0;
  while (cnt < 34 && guard++ < 400) {
    const x = -28 + rng() * 60, y = 6 + rng() * 60;
    if (!pointInPoly(x, y, PLAZA)) continue;
    if (Math.hypot(x - L.pond.x, y - L.pond.y) < L.pond.r + 2) continue;
    const r = 1.9 + rng() * 1.0;
    deco.push(ball(r, x, y, topZ + 0.42, 1, 1, 0.3, 10));
    cnt++;
  }
  // pond rim stones (skip jetty gap)
  const jettyA = Math.atan2(50.4 - L.pond.y, 34.6 - L.pond.x);
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * PI * 2 + rng() * 0.08;
    const da = Math.atan2(Math.sin(a - jettyA), Math.cos(a - jettyA));
    if (Math.abs(da) < 0.5) continue;
    const R = L.pond.r + 0.2 + rng() * 0.9, r = 1.7 + rng() * 0.8;
    deco.push(ball(r, L.pond.x + Math.cos(a) * R, L.pond.y + Math.sin(a) * R, topZ + 0.25, 1.2, 0.95, 0.62, 8));
  }
  // bushes
  const bushes = [[-59, 3, 5.4], [-58, -11, 4.6], [60, 3, 4.8], [43, -44, 5.0], [6, -52, 4.8], [-23, -49, 5.0], [58, 22, 4.0]];
  bushes.forEach(([x, y, r], i) => {
    deco.push(ball(r, x, y, topZ + r * 0.42, 1.05, 1.0, 0.82, 10));
    deco.push(ball(r * 0.72, x + r * 0.78, y + r * 0.25, topZ + r * 0.3, 1.05, 1.0, 0.82, 10));
    deco.push(ball(r * 0.62, x - r * 0.72, y - r * 0.22, topZ + r * 0.26, 1.05, 1.0, 0.82, 10));
  });
  // scattered rocks
  for (const [x, y, r] of [[-58, 26, 2.6], [54, -27, 2.4], [-38, 55, 2.8], [20, -57, 2.2], [58, -46, 2.0]]) {
    deco.push(ball(r, x, y, topZ + r * 0.3, 1.25, 1.0, 0.72, 8));
  }

  const fences = [
    fenceGeom(-62.8, 19.5, -62.8, -50),
    fenceGeom(-50, -62.8, -12, -62.8),
    fenceGeom(14, -62.8, 50, -62.8),
    fenceGeom(62.8, -17, 62.8, -50),
  ];

  let base = U(core);
  base = U(base, ...deco);
  base = U(base, ...fences);
  return base;
}

/* ================================================================== */
/* 02 WINDMILL TOWER (all 8 faces, recessed windows + doors)            */
/* ================================================================== */
const TOWER_SECTIONS = [
  [0.0, 1.4, 20.4, 20.0],
  [1.4, 6.2, 20.0, 18.86],
  [6.2, 7.2, 18.86, 18.76],
  [7.2, 24.8, 18.76, 17.0],
  [24.8, 26.4, 18.0, 18.0],
  [26.4, 43.0, 16.8, 13.4],
  [43.0, 44.8, 13.4, 13.4],
];
function towerR(z) {
  for (const [z0, z1, r0, r1] of TOWER_SECTIONS) {
    if (z <= z1) return r0 + (r1 - r0) * Math.max(0, (z - z0) / (z1 - z0));
  }
  return 13.4;
}
/* place a geometry authored in face-local coords (X along wall, Y up, Z outward)
   onto octagon face `a` (rad from +Y toward +X) at height zc, following wall taper */
function onFace(g, a, ap, zc, tilt = 0) {
  let out = g;
  if (tilt) out = rotateX(-tilt, out);
  out = rotateX(PI / 2, out);          // local Y(up) -> +Z ; local Z(normal) -> -Y
  out = rotateZ(PI - a, out);          // normal -> (sin a, cos a) ; X -> along wall
  return translate([Math.sin(a) * ap, Math.cos(a) * ap, zc], out);
}

function buildTower() {
  /* body from stacked octagonal frustums */
  let body;
  for (const [z0, z1, r0, r1] of TOWER_SECTIONS) {
    const sec = frustumOutlines(oct2D(r0), oct2D(r1), z0, z1);
    body = body ? U(body, sec) : sec;
  }

  const cutters = [];
  const adds = [];

  /* generic arched window: pocket + recessed pane + frame + mullions + shutters + sill (+ flower box) */
  const addWindow = (a, zc, w, h, opts = {}) => {
    const { shutters = true, flowerBox = false, frameT = 1.1, shutterScale = 0.46, shutterGap = 0.45 } = opts;
    const r0 = towerR(zc), r1 = towerR(zc + 0.5);
    const tilt = Math.atan2(r0 - r1, 0.5);
    const ap = r0 * cos22;
    const place = (g) => onFace(g, a, ap, zc, tilt);
    const yb = -h / 2;
    const T = frameT;
    const grp = [];
    // cutter pocket (1.7 mm deep, out through the wall)
    cutters.push(place(translate([0, yb, 0], prismZ(arch2D(w, h), -1.7, 45))));
    // recessed pane (fills pocket up to 0.55 mm below the wall)
    grp.push(translate([0, yb, 0], prismZ(arch2D(w, h), -1.7, -0.55)));
    // frame (proud 0.55)
    grp.push(translate([0, yb - T, 0], prismZ(archFrame2D(w, h, T), -1.2, 0.55)));
    // mullions
    grp.push(box(0.55, h, 0.9, 0, yb + h / 2, -0.3));
    grp.push(box(w, 0.55, 0.9, 0, yb + h - w / 2, -0.3));
    if (shutters) {
      const sw = w * shutterScale, sh = h + T * 0.8;
      const sx = w / 2 + T + sw / 2 + shutterGap;
      for (const s of [-1, 1]) {
        grp.push(box(sw, sh, 1.5, s * sx, yb + h / 2, 0.0));
        for (const dy of [-sh * 0.25, 0, sh * 0.25]) {
          grp.push(box(sw * 0.82, 0.5, 0.8, s * sx, yb + h / 2 + dy, 0.55));
        }
      }
    }
    // sill
    grp.push(box(w + 2 * T + 1.8, 0.95, 2.6, 0, yb - T - 0.45, 0.1));
    if (flowerBox) {
      grp.push(box(w + 2 * T + 0.6, 2.4, 2.8, 0, yb - T - 2.45, 0.0));
      for (let i = 0; i < 4; i++) {
        grp.push(ball(1.05, (i - 1.5) * w * 0.25, yb - T - 1.1, 0.9, 1.1, 0.9, 1.0, 8));
      }
    }
    adds.push(place(U(grp)));
  };

  /* lower windows on all 8 faces */
  for (let k = 0; k < 8; k++) {
    addWindow(k * PI / 4, 18.6, 5.0, 8.0, { flowerBox: [0, 1, 2, 6, 7].includes(k) });
  }
  /* upper windows on all 8 faces */
  for (let k = 0; k < 8; k++) addWindow(k * PI / 4, 38.4, 4.4, 7.0, { shutterScale: 0.36, shutterGap: 0.28 });

  /* ground door on the 45° face */
  {
    const a = PI / 4, zc = 6.8, w = 6.2, h = 12.0, T = 1.15;
    const r0 = towerR(zc), r1 = towerR(zc + 0.5);
    const tilt = Math.atan2(r0 - r1, 0.5);
    const ap = r0 * cos22;
    const place = (g) => onFace(g, a, ap, zc, tilt);
    const yb = -h / 2;
    const grp = [];
    cutters.push(place(translate([0, yb, 0], prismZ(arch2D(w, h), -1.7, 45))));
    grp.push(translate([0, yb, 0], prismZ(arch2D(w, h), -1.7, -0.5)));
    grp.push(translate([0, yb - T, 0], prismZ(archFrame2D(w, h, T), -1.2, 0.7)));
    for (const dx of [-1.55, 0, 1.55]) grp.push(box(0.5, h - 1.2, 0.35, dx, yb + (h - 1.2) / 2, -0.33));
    // round window ring + glass
    grp.push(prismZ(SUB(circle({ radius: 1.4, segments: 20 }), circle({ radius: 0.85, segments: 20 })), -0.6, 0.15, 0, yb + h * 0.64));
    grp.push(prismZ(circle({ radius: 0.9, segments: 20 }), -1.2, -0.3, 0, yb + h * 0.64));
    // handle + hinges
    grp.push(ball(0.8, w * 0.27, yb + h * 0.42, 0.55, 0.9, 1.1, 0.6, 10));
    for (const hy of [0.24, 0.72]) grp.push(box(1.4, 0.5, 0.7, -w * 0.32, yb + h * hy, 0.3));
    adds.push(place(U(grp)));
    // step stone at the door foot
    const n = [Math.sin(a), Math.cos(a)];
    const rr = towerR(1.0) * cos22 + 1.6;
    adds.push(box(10.2, 5.0, 1.15, n[0] * rr, n[1] * rr, 0.55, 0, 0, a));
  }

  /* gallery door on the 0° face */
  {
    const a = 0, zc = 32.0, w = 4.7, h = 6.4, T = 0.9;
    const r0 = towerR(zc), r1 = towerR(zc + 0.5);
    const tilt = Math.atan2(r0 - r1, 0.5);
    const ap = r0 * cos22;
    const place = (g) => onFace(g, a, ap, zc, tilt);
    const yb = -h / 2;
    const grp = [];
    cutters.push(place(translate([0, yb, 0], prismZ(arch2D(w, h), -1.6, 45))));
    grp.push(translate([0, yb, 0], prismZ(arch2D(w, h), -1.6, -0.5)));
    grp.push(translate([0, yb - T, 0], prismZ(archFrame2D(w, h, T), -1.1, 0.6)));
    grp.push(box(0.45, h - 0.6, 0.4, 0, yb + h / 2, -0.3));
    grp.push(prismZ(circle({ radius: 0.75, segments: 16 }), -1.0, -0.2, 0, yb + h * 0.66));
    adds.push(place(U(grp)));
  }

  let out = SUB(body, ...cutters);
  for (const g of adds) out = union(out, g);
  return out;
}

/* ================================================================== */
/* 03 WINDMILL GALLERY (flat print, slides over the tower)              */
/* ================================================================== */
function buildGallery() {
  const ring = SUB(oct2D(26.3), oct2D(17.05));
  const parts = [prismZ(ring, 0, 2.0)];
  const R = 25.2, corner = (k) => k * PI / 4 + PI / 8;
  const P = (k) => [Math.sin(corner(k)) * R, Math.cos(corner(k)) * R];
  for (let k = 0; k < 8; k++) {
    const [x, y] = P(k);
    parts.push(box(1.55, 1.55, 6.4, x, y, 3.8));
    parts.push(ball(1.05, x, y, 7.3, 1, 1, 0.9, 10));
  }
  for (let k = 0; k < 8; k++) {
    if (k === 7) continue; // open front face
    const [x1, y1] = P(k), [x2, y2] = P((k + 1) % 8);
    const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
    parts.push(box(len + 0.4, 1.5, 1.25, (x1 + x2) / 2, (y1 + y2) / 2, 7.15, 0, 0, ang));
    parts.push(box(len + 0.2, 1.05, 0.85, (x1 + x2) / 2, (y1 + y2) / 2, 4.35, 0, 0, ang));
  }
  return U(parts);
}

/* ================================================================== */
/* 04 WINDMILL CAP                                                      */
/* ================================================================== */
function buildCap() {
  const parts = [];
  parts.push(prismZ(oct2D(16.9), 0, 1.4));
  parts.push(frustumOutlines(oct2D(16.2), oct2D(1.0), 0.6, 20.4));
  // finial
  parts.push(cylZ(1.5, 1.2, 19.8, 21.8, 12));
  parts.push(ball(2.25, 0, 0, 22.4, 1, 1, 1, 18));
  parts.push(cylZ(0.85, 0.85, 24.4, 25.4, 10));
  parts.push(cylZ(0.95, 0.1, 25.4, 27.8, 10));
  // front axle pad (vertical flat face at y = 11.7)
  parts.push(box(12.4, 9.2, 12.4, 0, 7.1, 9.5));
  return U(parts);
}

/* ================================================================== */
/* 05 AXLE (flange Ø12 glues to cap, 12×12 tip plate glues to sails)    */
/* ================================================================== */
function buildAxle() {
  const parts = [];
  parts.push(box(12, 12, 2, 0, 0, 1));          // tip plate (bed)
  parts.push(box(5, 5, 10.5, 0, 0, 7.25));       // shaft
  const flare = cylZ(3.535, 8.485, 12.5, 16.0, 4, 0, 0, PI / 4); // 5→12 square, 45°
  parts.push(flare);
  return U(parts);
}

/* ================================================================== */
/* 06 SAILS (flat printed lattice wheel)                                */
/* ================================================================== */
function buildSails() {
  const armParts = [];
  armParts.push(box(2.6, 27.8, 1.6, 0, 15.9, 0.8));      // spar
  armParts.push(box(9.6, 20.4, 0.9, 5.8, 18.4, 0.45));   // cloth panel
  armParts.push(box(1.2, 20.8, 2.0, 5.4, 18.4, 1.0));    // inner rail
  armParts.push(box(1.5, 21.4, 2.0, 9.9, 18.3, 1.0));    // outer rail
  armParts.push(box(1.4, 21.8, 2.2, 11.15, 18.5, 1.1));  // leading strip
  for (const v of [10.0, 14.4, 18.8, 23.2, 27.6]) armParts.push(box(9.6, 1.25, 2.0, 5.9, v, 1.0));
  armParts.push(cylZ(2.0, 2.0, 0, 2.0, 14, 0, 30.1));     // tip knob
  armParts.push(box(11.0, 1.25, 1.5, 5.6, 7.4, 0.75));    // hub strut
  const arm = U(armParts);
  const parts = [];
  parts.push(cylZ(6.2, 6.2, 0, 2.0, 28));                // hub disc
  parts.push(cylZ(5.3, 4.9, 2.0, 4.3, 22));               // hub boss
  for (let k = 0; k < 4; k++) parts.push(rotateZ(k * PI / 2, arm));
  return U(parts);
}

/* ================================================================== */
/* 07 LADDER (flat)                                                     */
/* ================================================================== */
function buildLadder() {
  const parts = [];
  for (const s of [-1, 1]) parts.push(box(1.65, 30.5, 1.65, s * 2.85, 0, 0.825));
  for (let i = 0; i < 6; i++) parts.push(box(7.3, 1.3, 1.3, 0, -11 + i * 4.4, 0.65));
  return U(parts);
}

/* ================================================================== */
/* 08 CAFÉ BODY (printed lying on its back; X mirrored vs. diorama)     */
/*    local: X = width, Y = elevation, Z = depth (back wall at z = 0)    */
/* ================================================================== */
function buildCafe() {
  const D = 30.5, ZF = D;
  const body2d = poly2D([[-18, 0], [18, 0], [18, 25.5], [0, 38.5], [-18, 25.5]]);
  let body = prismZ(body2d, 0, D);

  /* ---- pocket cutters ---- */
  const cutters = [];
  // shop window pocket (x -1.4..14 , y 7.2..21.2)
  cutters.push(prismZ(rectangle({ size: [15.4, 14.0], center: [6.3, 14.2] }), ZF - 1.5, ZF + 12));
  // door pocket with fanlight
  cutters.push(prismZ(arch2D(8.0, 22.0), ZF - 1.5, ZF + 12, -10.2, 0));
  // gable round window pocket
  cutters.push(prismZ(circle({ radius: 3.35, segments: 28 }), ZF - 1.5, ZF + 12, 0, 31.2));
  // side window pocket (right wall in diorama = +X = print X -18)
  cutters.push(box(3.4, 9.0, 8.2, -18 - 2 + 1.5, 14.5, 15.25)); // x -20..-16.5 (pocket floor at -16.5)
  body = SUB(body, ...cutters);

  const adds = [];

  /* ---- recessed panes ---- */
  adds.push(prismZ(rectangle({ size: [15.4, 14.0], center: [6.3, 14.2] }), ZF - 1.6, ZF - 0.55));
  adds.push(prismZ(arch2D(8.0, 22.0), ZF - 1.6, ZF - 0.55, -10.2, 0));
  adds.push(prismZ(circle({ radius: 3.35, segments: 28 }), ZF - 1.6, ZF - 0.55, 0, 31.2));
  adds.push(box(0.95, 9.0, 8.2, -17.0, 14.5, 15.25)); // side pane, outer face at x = -17.45 (0.55 recessed)

  /* ---- half-timber relief (proud 1.0) ---- */
  const ZT = ZF + 0.2; // z-centre for 1.6 thick beams → spans ZF-0.6 .. ZF+1.0
  for (const s of [-1, 1]) adds.push(box(1.7, 25.6, 1.6, s * 17.0, 12.8, ZT));
  adds.push(box(36, 1.55, 1.6, 0, 24.75, ZT));
  adds.push(box(36, 1.35, 1.6, 0, 26.1, ZT));
  adds.push(box(2.9, 1.25, 1.6, -16.55, 0.65, ZT));
  adds.push(box(23.9, 1.25, 1.6, 5.95, 0.65, ZT));
  adds.push(box(1.1, 17.0, 1.6, 16.0, 15.5, ZT));
  adds.push(box(1.4, 17.0, 1.6, -2.9, 15.5, ZT));
  // gable king post + braces
  adds.push(box(1.3, 3.0, 1.6, 0, 36.8, ZT));
  for (const s of [-1, 1]) {
    const x1 = -16 * s, x2 = -5.6 * s;
    const len = Math.hypot(x2 - x1, 31.2 - 26.9) + 0.4;
    adds.push(box(len, 1.15, 1.6, (x1 + x2) / 2, (26.9 + 31.2) / 2, ZT, 0, 0, Math.atan2(31.2 - 26.9, x2 - x1)));
  }

  /* ---- shop window frame + mullions + sill + breads ---- */
  adds.push(box(1.15, 15.6, 1.6, -1.95, 14.2, ZF + 0.2));
  adds.push(box(1.15, 15.6, 1.6, 14.55, 14.2, ZF + 0.2));
  adds.push(box(17.65, 1.15, 1.6, 6.3, 21.75, ZF + 0.2));
  adds.push(box(17.65, 1.0, 1.6, 6.3, 6.7, ZF + 0.2));
  // mullions (proud 0.35 above pane, from pane surface outward)
  adds.push(box(0.62, 14.0, 1.0, 8.9, 14.2, ZF - 0.2));
  adds.push(box(0.62, 14.0, 1.0, 3.3, 14.2, ZF - 0.2));
  adds.push(box(15.4, 0.6, 1.0, 6.3, 17.4, ZF - 0.2));
  // sill shelf (protrudes 3.2 mm) + gusset brackets
  adds.push(box(19.0, 0.85, 4.0, 6.3, 6.75, ZF + 1.2));
  for (const bx of [-1.2, 1.2, 12.6, 15.0]) {
    adds.push(wedge([bx, ZF, 6.32], [bx, ZF + 3.1, 6.32], [bx, ZF, 3.3], 0.06));
  }
  // breads resting on the shelf (top elevation 7.18)
  const sh = 7.2;
  adds.push(cylY(1.7, 2.0, sh, sh + 1.7, 18, 12.3, ZF + 1.45));              // basket
  adds.push(ball(1.25, 11.6, sh + 2.2, ZF + 1.5, 1.05, 0.85, 1, 10));
  adds.push(ball(1.2, 13.0, sh + 2.1, ZF + 1.55, 1.05, 0.85, 1, 10));
  adds.push(ball(1.85, 8.3, sh + 1.35, ZF + 1.45, 1.15, 0.72, 1, 14));        // round loaf
  // baguettes leaning out of the bag (along depth, tilted)
  {
    const b1 = rotateZ(0.42, rotateX(0.26, cylinderElliptic({ startRadius: [0.9, 0.9], endRadius: [1.05, 1.05], height: 5.8, segments: 12 })));
    adds.push(translate([5.2, sh + 1.2, ZF + 1.3], b1));
    const b2 = rotateZ(-0.3, rotateX(0.08, cylinderElliptic({ startRadius: [0.85, 0.85], endRadius: [1.0, 1.0], height: 5.4, segments: 12 })));
    adds.push(translate([4.3, sh + 1.05, ZF + 1.45], b2));
  }
  // croissant: three overlapping flattened balls in an arc
  adds.push(ball(1.15, 0.15, sh + 0.85, ZF + 1.55, 1.0, 0.85, 1.2, 10));
  adds.push(ball(1.05, 1.5, sh + 0.9, ZF + 1.5, 1.15, 0.8, 1.0, 10));
  adds.push(ball(1.05, -1.15, sh + 0.9, ZF + 1.5, 1.15, 0.8, 1.0, 10));

  /* ---- door + fanlight ---- */
  {
    const dcx = -10.2;
    adds.push(prismZ(archFrame2D(8.0, 22.0, 1.15), ZF - 0.6, ZF + 1.15, dcx, 0));
    adds.push(box(8.0, 0.9, 2.1, dcx, 18.0, ZF + 0.05));      // transom bar
    for (const a of [PI / 4, PI / 2, PI * 3 / 4]) {
      adds.push(box(3.6, 0.62, 0.85, dcx + Math.cos(a) * 1.8, 18.0 + Math.sin(a) * 1.8, ZF - 0.05, 0, 0, a));
    }
    for (const px of [dcx - 1.9, dcx + 1.9]) {
      adds.push(box(2.6, 5.6, 0.8, px, 4.4, ZF - 0.15));
      adds.push(box(2.6, 4.4, 0.8, px, 10.9, ZF - 0.15));
    }
    adds.push(ball(0.95, dcx + 2.15, 9.4, ZF + 0.55, 0.9, 1.1, 0.6, 10));
    adds.push(box(2.2, 0.55, 0.8, dcx, 8.0, ZF - 0.1));
    for (const hy of [3.0, 16.4]) adds.push(box(1.25, 0.6, 0.8, dcx - 3.0, hy, ZF - 0.05));
  }

  /* ---- gable round window frame ---- */
  adds.push(prismZ(SUB(circle({ radius: 4.35, segments: 32 }), circle({ radius: 3.35, segments: 32 })), ZF - 0.6, ZF + 1.0, 0, 31.2));
  adds.push(box(0.7, 6.6, 1.2, 0, 31.2, ZF - 0.15));
  adds.push(box(6.6, 0.7, 1.2, 0, 31.2, ZF - 0.15));

  /* ---- side window frame / shutters / sill / flower box (X = -18 wall) ---- */
  {
    const zc = 15.25;
    adds.push(box(1.5, 11.0, 1.0, -18.5, 14.5, zc - 4.85));
    adds.push(box(1.5, 11.0, 1.0, -18.5, 14.5, zc + 4.85));
    adds.push(box(1.5, 1.0, 8.7, -18.5, 19.5, zc));
    adds.push(box(1.5, 1.0, 8.7, -18.5, 9.5, zc));
    adds.push(box(1.3, 9.0, 0.65, -18.05, 14.5, zc));
    adds.push(box(1.3, 0.65, 8.2, -18.05, 14.5, zc));
    adds.push(box(1.6, 10.1, 4.0, -18.35, 14.5, zc - 7.45));
    adds.push(box(1.6, 10.1, 4.0, -18.35, 14.5, zc + 7.45));
    adds.push(box(3.2, 0.85, 12.8, -18.7, 8.55, zc));      // sill
    adds.push(box(3.2, 2.5, 9.4, -18.8, 6.85, zc));        // flower box
    for (let i = 0; i < 4; i++) adds.push(ball(1.0, -19.35, 8.45, zc - 3.5 + i * 2.35, 1.0, 0.85, 1.1, 8));
  }

  for (const g of adds) body = union(body, g);
  return body;
}

/* ================================================================== */
/* 09 ROOF SLAB (print 2×)                                              */
/* ================================================================== */
function buildRoofSlab() {
  const LEN = 26.6, DEP = 36.5, T0 = 2.4;
  const parts = [];
  for (const [x0, x1, up] of [[0, 9.0, 0], [9.0, 18.0, 0.6], [18.0, LEN, 1.2]]) {
    parts.push(box(x1 - x0, DEP, T0 + up, (x0 + x1) / 2, 0, (T0 + up) / 2));
  }
  for (const xr of [4.5, 13.5, 22.3]) {
    const up = xr < 9 ? 0 : (xr < 18 ? 0.6 : 1.2);
    parts.push(box(1.3, DEP - 1.2, 0.65, xr, 0, T0 + up + 0.325));
  }
  parts.push(box(1.2, DEP, 0.7, LEN - 0.4, 0, T0 + 1.2 + 0.35));
  return U(parts);
}

/* ================================================================== */
/* 10 ROOF RIDGE (semicircular cap)                                     */
/* ================================================================== */
function buildRidge() {
  const R = 2.1, pts = [];
  const N = 18;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * PI;
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  return prismZ(poly2D(pts), 0, 37.0);
}

/* ================================================================== */
/* 11 CHIMNEY                                                           */
/* ================================================================== */
function buildChimney() {
  const parts = [];
  parts.push(box(6.0, 6.0, 1.0, 0, 0, 0.5));
  parts.push(box(4.8, 4.8, 15.2, 0, 0, 8.4));
  for (const z of [4.6, 8.6, 12.6]) parts.push(box(5.35, 5.35, 0.65, 0, 0, z));
  parts.push(box(6.3, 6.3, 1.15, 0, 0, 16.5));
  for (const dx of [-1.3, 1.3]) {
    parts.push(cylZ(1.4, 1.25, 17.0, 20.4, 14, dx, 0));
    parts.push(cylZ(1.65, 1.65, 20.0, 20.7, 14, dx, 0));
  }
  return U(parts);
}

/* ================================================================== */
/* 12 OVEN LEAN-TO (upright)                                            */
/* ================================================================== */
function buildOven() {
  const parts = [];
  // brick block + stone base
  parts.push(box(9.1, 19.5, 2.2, 0, 0, 1.1));
  parts.push(box(8.6, 19.0, 22.4, 0, 0, 11.2));       // block top at 22.4
  // sloped shed roof (tilted box along X)
  const slope = 0.1132, th = 0.1125;
  parts.push(box(9.4, 20.5, 1.6, -0.3, 0, 22.58, 0, -th, 0));
  // oven mouth: pocket + recessed pane + frame (front face at y = +9.5)
  parts.push(prismY(arch2D(5.0, 5.8), 7.8, 40, 0.2, 9.4));        // cutter (removed below)
  const cutter = parts.pop();
  let block = SUB(U(parts), cutter);
  const adds = [];
  adds.push(prismY(arch2D(5.0, 5.8), 7.6, 8.95, 0.2, 9.4));       // recessed glowing mouth
  adds.push(prismY(archFrame2D(5.0, 5.8, 1.1), 9.0, 10.5, 0.2, 8.3)); // arch frame, proud 1.0
  // shelf + brackets
  adds.push(box(8.0, 2.8, 1.3, 0.2, 10.2, 8.65));
  adds.push(wedge([-2.4, 9.5, 6.0], [-2.4, 11.4, 8.0], [-2.4, 9.5, 8.0], 0.06));
  adds.push(wedge([3.0, 9.5, 6.0], [3.0, 11.4, 8.0], [3.0, 9.5, 8.0], 0.06));
  // loaves on the shelf (top 9.3)
  for (const lx of [-1.9, 0.3, 2.5]) {
    adds.push(ball(1.32, lx, 10.35, 9.3 + 1.05, 1.2, 1.0, 0.82, 12));
    adds.push(ball(0.55, lx, 10.3, 9.3 + 1.85, 1.25, 0.85, 0.45, 8));
  }
  // stove pipe on the roof
  adds.push(cylZ(1.75, 1.55, 23.0, 29.2, 14, -2.6, -4.8));
  adds.push(cylZ(2.6, 1.2, 29.2, 30.6, 14, -2.6, -4.8));
  return U(block, ...adds);
}

/* ================================================================== */
/* 13 PINE TREE                                                         */
/* ================================================================== */
function buildPine() {
  const parts = [];
  parts.push(cylZ(2.9, 1.9, 0, 9.0, 14));                 // trunk with root flare
  parts.push(cylZ(7.6, 0.35, 5.5, 17.0, 18));             // 4 cone layers (~34° overhang)
  parts.push(cylZ(6.2, 0.3, 13.0, 22.8, 18));
  parts.push(cylZ(4.8, 0.25, 19.0, 27.6, 18));
  parts.push(cylZ(3.2, 0.08, 24.5, 32.0, 18));
  return U(parts);
}

/* ================================================================== */
/* 14 ROUND TREE (support-free teardrop crown)                          */
/* ================================================================== */
function buildRoundTree() {
  const parts = [];
  parts.push(cylZ(2.9, 1.9, 0, 9.5, 14));
  // continuous crown profile [z, r] — max overhang ~37° from vertical
  const st = [[7.6, 2.6], [8.2, 2.6], [11.3, 5.2], [14.8, 7.3], [18.3, 8.3], [22.3, 7.4], [25.8, 5.3], [28.6, 2.5], [30.2, 0.35]];
  for (let i = 0; i < st.length - 1; i++) {
    parts.push(cylZ(st[i][1], st[i + 1][1], st[i][0], st[i + 1][0], 20));
  }
  return U(parts);
}

/* ================================================================== */
/* 15 TABLE (printed upside-down: table top on the bed)                 */
/* ================================================================== */
function buildTable() {
  const parts = [];
  parts.push(cylZ(4.5, 4.7, 0, 0.95, 32));     // table top
  parts.push(cylZ(1.55, 1.45, 0.95, 6.4, 16)); // pedestal
  parts.push(cylZ(1.55, 3.1, 6.4, 8.6, 24));   // flared foot
  parts.push(cylZ(3.1, 3.1, 8.6, 9.3, 24));    // base disc
  return U(parts);
}

/* ================================================================== */
/* 16 PARASOL (canopy top on the bed, pole pointing up)                 */
/* ================================================================== */
function buildParasol() {
  const parts = [];
  parts.push(prismZ(oct2D(10.6), 0, 1.6));
  for (let k = 0; k < 8; k++) {
    const a = k * PI / 4 + PI / 8;
    // radial rib along +Y rotated to angle a
    parts.push(rotateZ(-a, box(0.85, 8.6, 0.6, 0, 5.7, 1.9)));
  }
  parts.push(cylZ(1.6, 1.45, 1.6, 12.6, 14));
  parts.push(cylZ(3.535, 1.838, 12.6, 14.0, 4, 0, 0, PI / 4)); // 5→2.6 square flare
  parts.push(cylZ(3.3, 3.3, 14.0, 14.6, 20));
  return U(parts);
}

/* ================================================================== */
/* PART TABLE                                                           */
/* ================================================================== */
export const PARTS = [
  { key: 'base', title: '底座（木台 + 地形 + 池塘凹槽 + 围栏 + 灌木）', qty: 1, paint: '#e9e2d2', build: buildBase, plate: 1, note: '平放，无需支撑（围栏/灌木/石岸均为垂直壁或 45° 内斜坡）。' },
  { key: 'tower', title: '风车塔身（八面凹窗 + 地面拱门 + 观景门）', qty: 1, paint: '#e9dcc4', build: buildTower, plate: 2, note: '竖直站立打印，无需支撑（锥度约 6°；窗框浮雕 <45°）。' },
  { key: 'gallery', title: '风车观景台环（甲板 + 栏杆，套在塔身上）', qty: 1, paint: '#a9743f', build: buildGallery, plate: 2, note: '平放（甲板贴床），围栏朝上打印，无需支撑。' },
  { key: 'cap', title: '风车顶帽（尖顶 + 宝顶 + 轴座）', qty: 1, paint: '#3d5266', build: buildCap, plate: 2, note: '尖顶朝上打印，锥面约 38° 悬垂，无需支撑。' },
  { key: 'axle', title: '轴销（顶帽 ↔ 叶片）', qty: 1, paint: '#cfa158', build: buildAxle, plate: 2, note: '按导出姿态竖直打印（大方片贴床 + 45° 过渡），无需支撑。' },
  { key: 'sails', title: '风车叶片（平放四叶格栅轮）', qty: 1, paint: '#f0e3c8', build: buildSails, plate: 2, note: '整片平放打印，无需支撑（帆布 0.9 mm，格栅凸起至 2.0 mm）。' },
  { key: 'ladder', title: '木梯（平放，斜靠观景台）', qty: 1, paint: '#a9743f', build: buildLadder, plate: 3, note: '平放打印，无需支撑。' },
  { key: 'cafe', title: '面包坊主体（半木墙 + 凹入橱窗/拱门/圆窗 + 面包）', qty: 1, paint: '#f2e6cf', build: buildCafe, plate: 2, note: '背墙贴床平躺打印（山墙轮廓朝上），凹窗与浮雕在顶层，无需支撑。' },
  { key: 'roofSlab', title: '屋面瓦片（两片对接，含瓦楞台阶）', qty: 2, paint: '#c56a45', build: buildRoofSlab, plate: 2, note: '平放打印（底面贴床、瓦面朝上）—— 打印 2 片。' },
  { key: 'ridge', title: '屋脊瓦（半圆盖）', qty: 1, paint: '#a64f30', build: buildRidge, plate: 2, note: '平放打印（平底贴床），无需支撑。' },
  { key: 'chimney', title: '烟囱（砖带 + 双烟囱帽）', qty: 1, paint: '#b55c44', build: buildChimney, plate: 2, note: '竖直打印，无需支撑。' },
  { key: 'oven', title: '砖砌烤炉耳房（凹入拱形炉口 + 面包 + 烟管）', qty: 1, paint: '#b55c44', build: buildOven, plate: 2, note: '竖直打印，无需支撑（搁板带 45° 斜撑，炉口带凹腔）。' },
  { key: 'pine', title: '松树（免支撑叠锥）', qty: 2, paint: '#3f6e55', build: buildPine, plate: 3, note: '竖直打印，无需支撑（锥层约 34° 悬垂）—— 打印 2 棵。' },
  { key: 'round', title: '圆冠树（免支撑水滴形）', qty: 3, paint: '#6f9d54', build: buildRoundTree, plate: 3, note: '竖直打印，无需支撑（最大悬垂约 37°）—— 打印 3 棵。' },
  { key: 'table', title: '咖啡圆桌（倒扣打印）', qty: 1, paint: '#b98452', build: buildTable, plate: 3, note: '倒扣打印（桌面贴床，底座朝上），无需支撑。' },
  { key: 'parasol', title: '遮阳伞（伞面贴床，伞杆朝上）', qty: 1, paint: '#d9534a', build: buildParasol, plate: 3, note: '伞顶面朝下平放打印（伞面贴床），伞杆末端带 45° 喇叭脚，无需支撑。' },
];

/* ================================================================== */
/* tiny 4x4 matrix helpers (column-major, like THREE.Matrix4)          */
/* ================================================================== */
const mul4 = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
};
const T4 = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const Rx4 = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const Ry4 = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const Rz4 = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const S4 = (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const B4 = (ex, ey, ez, p) => [
  ex[0], ex[1], ex[2], 0, ey[0], ey[1], ey[2], 0, ez[0], ez[1], ez[2], 0, p[0], p[1], p[2], 1,
];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vscale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vnorm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* assembly transforms (Z-up diorama mm) for preview + docs */
export function assemblyFor() {
  const top = L.topZ;
  const wx = L.windmill[0], wy = L.windmill[1];
  const ridgeZ = top + 38.5, ridgeX = L.cafe.x, ridgeY = L.cafe.y;
  const th = Math.atan2(13.0, 18.0);
  const cs = Math.cos(th), sn = Math.sin(th);
  const capFrontY = wy + 11.7;
  const hubZ = top + 44.8 + 9.5;
  const wheelY = capFrontY + 16.0;

  const ladder = (() => {
    const topP = [wx - 17.7, wy + 17.7, top + 28.5];
    const botP = [wx - 25.4, wy + 25.4, top + 0.6];
    const mid = vscale(vadd(topP, botP), 0.5);
    const eY = vnorm(vsub(topP, botP));
    const eZ = [-Math.SQRT1_2, Math.SQRT1_2, 0];
    const eX = vnorm(vcross(eY, eZ));
    return B4(eX, eY, eZ, vadd(mid, vscale(eZ, -0.9)));
  })();

  const A = {
    base: [[...Array(16)].map((_, i) => (i % 5 === 0 ? 1 : 0))],
    tower: [T4(wx, wy, top)],
    gallery: [T4(wx, wy, top + 26.4)],
    cap: [T4(wx, wy, top + 44.8)],
    axle: [mul4(T4(wx, capFrontY + 16.0, hubZ), Rx4(PI / 2))],
    sails: [mul4(mul4(T4(wx, wheelY, hubZ), Ry4(0.42)), Rx4(-PI / 2))],
    ladder: [ladder],
    cafe: [B4([-1, 0, 0], [0, 0, 1], [0, 1, 0], [L.cafe.x, L.cafe.y - 15.25, top])],
    roofSlab: [
      B4([cs, 0, -sn], [0, 1, 0], [sn, 0, cs], [ridgeX, ridgeY, ridgeZ]),
      B4([-cs, 0, -sn], [0, -1, 0], [-sn, 0, cs], [ridgeX, ridgeY, ridgeZ]),
    ],
    ridge: [B4([-1, 0, 0], [0, 0, 1], [0, 1, 0], [ridgeX, ridgeY - 18.5, ridgeZ + 1.7])],
    chimney: [T4(L.cafe.x + 10.2, L.cafe.y - 6.2, ridgeZ - 5.35)],
    oven: [T4(L.oven.x, L.oven.y, top)],
    pine: [],
    round: [],
    table: [mul4(T4(L.table.x, L.table.y, top + 9.3), Rx4(PI))],
    parasol: [mul4(T4(L.table.x, L.table.y, top + 9.3 + 14.6), Rx4(PI))],
  };
  for (const t of L.trees) {
    const m = mul4(mul4(T4(t.x, t.y, top), Rz4(t.rot)), S4(t.s));
    (t.kind === 'pine' ? A.pine : A.round).push(m);
  }
  return A;
}
