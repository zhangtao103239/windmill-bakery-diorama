// Shared helpers: seeded RNG, math, canvas textures, geometry batching.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Layout constants (world space, ground level y = 0)                  */
/* ------------------------------------------------------------------ */
export const LAYOUT = {
  baseHalf: 7.7,          // wooden plinth half-size
  terrainHalf: 6.7,       // grass slab half-size
  cornerR: 0.7,
  windmill: [-3.4, 0, -1.05],
  cafe: [1.9, 0, 0.075],
  pond: { x: 4.55, z: 3.8, r: 1.3, waterY: -0.1 },
};

/* ------------------------------------------------------------------ */
/* Math                                                                */
/* ------------------------------------------------------------------ */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const rand = (rng, a, b) => a + (b - a) * rng();
export const pick = (rng, arr) => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];

/* deterministic per-position hash, used to jitter shared vertices without cracks */
function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

/* ------------------------------------------------------------------ */
/* Canvas                                                                */
/* ------------------------------------------------------------------ */
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTex(canvas, opts = {}) {
  const { repeat = [1, 1], wrap = true, srgb = true, aniso = 8 } = opts;
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

export function archShape(w, h) {
  // bottom at y=0, total height h, semicircular top of radius w/2
  const s = new THREE.Shape();
  const r = w / 2;
  const bh = Math.max(0.0001, h - r);
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, bh);
  s.absarc(0, bh, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
}

export function roundedRectShapeXY(w, h, r, cx = 0, cy = 0) {
  const s = new THREE.Shape();
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - r);
  s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  s.lineTo(x0 + r, y1);
  s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + r);
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/* Shape in world XZ plane -> Shape in shape space (x, -z), later rotated -90° about X */
export function shapeFromXZ(points, smooth = false) {
  const pts = points.map(([x, z]) => new THREE.Vector2(x, -z));
  const s = new THREE.Shape();
  s.moveTo(pts[0].x, pts[0].y);
  if (smooth) {
    s.splineThru(pts.slice(1).concat([pts[0]]));
    s.closePath();
  } else {
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i].x, pts[i].y);
    s.closePath();
  }
  return s;
}

/* Flat-shaded/noisy sphere used for foliage, rocks, clouds */
export function jitterGeo(geo, amount, seed = 1) {
  const pos = geo.attributes.position;
  const sx = seed * 3.17, sy = seed * 7.31 + 1.7, sz = seed * 5.53 + 4.2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.round(x * 1000) / 1000, ay = Math.round(y * 1000) / 1000, az = Math.round(z * 1000) / 1000;
    const dx = (hash3(ax + sx, ay + sy, az + sz) - 0.5) * 2;
    const dy = (hash3(ax + sy, ay + sz, az + sx) - 0.5) * 2;
    const dz = (hash3(ax + sz, ay + sx, az + sy) - 0.5) * 2;
    pos.setXYZ(i, x + dx * amount, y + dy * amount, z + dz * amount);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/* ------------------------------------------------------------------ */
/* Kit: merge static geometry per material key -> few draw calls       */
/* ------------------------------------------------------------------ */
export class Kit {
  constructor() {
    this.buckets = new Map();
  }
  add(key, geo, m) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    if (m) g.applyMatrix4(m);
    let arr = this.buckets.get(key);
    if (!arr) { arr = []; this.buckets.set(key, arr); }
    arr.push(g);
    return this;
  }
  box(key, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(key, new THREE.BoxGeometry(w, h, d), mat4(x, y, z, rx, ry, rz));
  }
  rbox(key, w, h, d, radius, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 1) {
    return this.add(key, new RoundedBoxGeometry(w, h, d, seg, radius), mat4(x, y, z, rx, ry, rz));
  }
  cyl(key, rTop, rBot, h, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, open = false) {
    return this.add(key, new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open), mat4(x, y, z, rx, ry, rz));
  }
  cone(key, r, h, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.cyl(key, 0.0001, r, h, seg, x, y, z, rx, ry, rz);
  }
  sphere(key, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, wSeg = 12, hSeg = 8) {
    return this.add(key, new THREE.SphereGeometry(r, wSeg, hSeg), mat4(x, y, z, 0, 0, 0, sx, sy, sz));
  }
  torus(key, radius, tube, radSeg, tubSeg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    return this.add(key, new THREE.TorusGeometry(radius, tube, tubSeg, radSeg), mat4(x, y, z, rx, ry, rz));
  }
  /* rectangular beam between two points (cross-section w x d) */
  beam(key, p1, p2, w, d = w) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-5) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return this.add(key, new THREE.BoxGeometry(w, len + 0.002, d), m);
  }
  build(parent, materials, opts = {}) {
    const { noShadow = [], noReceive = [], noCastAll = false } = opts;
    const meshes = {};
    for (const [key, geos] of this.buckets) {
      const mat = materials[key];
      if (!mat) { console.warn('[Kit] missing material:', key); continue; }
      let merged;
      if (geos.length === 1) merged = geos[0];
      else merged = mergeGeometries(geos, false);
      if (!merged) { console.warn('[Kit] merge failed for', key); continue; }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !noCastAll && !noShadow.includes(key);
      mesh.receiveShadow = !noReceive.includes(key);
      mesh.name = key;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
      meshes[key] = mesh;
    }
    this.buckets.clear();
    return meshes;
  }
}

/* small convenience for meshes added directly */
export function shade(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/* Gaussian-ish blur of a THREE.Vector3 list for catenary curves */
export function catenaryPoints(a, b, sag, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= sag * 4 * t * (1 - t);
    pts.push(p);
  }
  return pts;
}
