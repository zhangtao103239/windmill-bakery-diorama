// Display plinth, terrain slab (with pond cut-out), cobbled plaza, pond water & rim stones.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  LAYOUT, Kit, mat4, roundedRectShapeXY, shapeFromXZ, shade, jitterGeo, rand, TAU,
} from './util.js';

/* cobbled plaza outline in world XZ (clockwise seen from above) */
export const PLAZA_POINTS = [
  [-2.4, 6.66], [-1.0, 6.68], [0.8, 6.68], [2.85, 6.66],
  [3.3, 5.3], [3.05, 4.35], [3.18, 3.4], [3.05, 2.6], [2.45, 2.12], [1.3, 2.02],
  [0.1, 2.28], [-0.5, 2.45], [-0.45, 1.55], [-0.6, 0.72], [-1.05, 0.38],
  [-1.62, 0.62], [-1.9, 1.15], [-1.95, 2.15], [-2.1, 3.1], [-2.5, 3.95], [-2.95, 4.9], [-2.95, 6.0],
];

export function buildGround(ctx) {
  const group = new THREE.Group();
  group.name = 'ground';
  const { mats, rng } = ctx;
  const pond = LAYOUT.pond;
  const TH = LAYOUT.terrainHalf;

  /* ---------------- wooden display plinth ---------------- */
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(15.4, 0.9, 15.4, 3, 0.28), mats.plinth);
  plinth.position.y = -1.29; // spans [-1.74, -0.84]
  group.add(shade(plinth));

  const lip = new THREE.Mesh(new RoundedBoxGeometry(16.1, 0.22, 16.1, 2, 0.1), mats.plinthEdge);
  lip.position.y = -1.85; // spans [-1.96, -1.74]
  group.add(shade(lip));

  // brass plaque on the front face
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.47), mats.plaque);
  plaque.position.set(0, -1.27, 7.71);
  group.add(plaque);

  /* ---------------- terrain (grass cap + soil layer, with pond hole) ---------------- */
  const outline = roundedRectShapeXY(LAYOUT.terrainHalf * 2, LAYOUT.terrainHalf * 2, LAYOUT.cornerR);
  const hole = new THREE.Path();
  hole.absarc(pond.x, -pond.z, pond.r, 0, TAU, true);
  outline.holes.push(hole);

  const grassGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.22, bevelEnabled: false, curveSegments: 20 });
  grassGeo.rotateX(-Math.PI / 2);
  grassGeo.translate(0, -0.22, 0); // top surface at y = 0
  const grass = new THREE.Mesh(grassGeo, [mats.grass, mats.soil]);
  grass.receiveShadow = true;
  group.add(grass);

  const soilShape = roundedRectShapeXY(LAYOUT.terrainHalf * 2, LAYOUT.terrainHalf * 2, LAYOUT.cornerR);
  const hole2 = new THREE.Path();
  hole2.absarc(pond.x, -pond.z, pond.r, 0, TAU, true);
  soilShape.holes.push(hole2);
  const soilGeo = new THREE.ExtrudeGeometry(soilShape, { depth: 0.62, bevelEnabled: false, curveSegments: 20 });
  soilGeo.rotateX(-Math.PI / 2);
  soilGeo.translate(0, -0.84, 0); // spans [-0.84, -0.22]
  const soil = new THREE.Mesh(soilGeo, [mats.soil, mats.soil]);
  soil.receiveShadow = true;
  soil.castShadow = true;
  group.add(soil);

  // tiny rocks / roots poking out of the soil sides for a hand-made feel
  const soilBits = new Kit();
  for (let i = 0; i < 26; i++) {
    const side = i % 4;
    const along = rand(rng, -TH + 0.9, TH - 0.9);
    const yy = rand(rng, -0.78, -0.3);
    const rr = rand(rng, 0.06, 0.14);
    let x, z;
    if (side === 0) { x = along; z = TH + 0.02; }
    else if (side === 1) { x = along; z = -TH - 0.02; }
    else if (side === 2) { x = TH + 0.02; z = along; }
    else { x = -TH - 0.02; z = along; }
    const g = jitterGeo(new THREE.IcosahedronGeometry(rr, 0), rr * 0.2, i + 1.3);
    soilBits.add(i % 3 === 0 ? 'rockDark' : 'rock', g, mat4(x, yy, z, rng() * 3, rng() * 3, 0, 1.2, 0.8, 1.0));
  }
  soilBits.build(group, mats, { noShadow: ['rock', 'rockDark'] });

  // pond bottom
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(pond.r + 0.08, 36), mats.soilDark);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.set(pond.x, -0.8, pond.z);
  group.add(bottom);

  /* ---------------- animated water ---------------- */
  const waterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x26687a) },
    uShallow: { value: new THREE.Color(0x4f9fa0) },
    uHighlight: { value: new THREE.Color(0xfff2d2) },
    uTint: { value: new THREE.Color(0xffffff) },
    uSparkle: { value: 1.0 },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uHighlight;
      uniform vec3 uTint;
      uniform float uSparkle;
      varying vec2 vUv;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = vWorld.xz;
        float t = uTime;
        float w1 = sin(p.x * 5.0 + t * 1.15 + sin(p.y * 3.0 + t * 0.6) * 1.4);
        float w2 = sin(p.y * 7.0 - t * 0.95 + sin(p.x * 4.0 - t * 0.5) * 1.2);
        float ripple = w1 * 0.5 + w2 * 0.5;
        float n = noise(p * 3.6 + vec2(t * 0.33, -t * 0.22)) * 0.62
                + noise(p * 7.5 - vec2(t * 0.2, t * 0.28)) * 0.38;
        float d = clamp(length(vUv - 0.5) * 2.0, 0.0, 1.0);
        vec3 col = mix(uDeep, uShallow, smoothstep(0.1, 1.0, d) * 0.72 + ripple * 0.07);
        float vein = smoothstep(0.6, 0.9, n + ripple * 0.14);
        col = mix(col, uShallow * 1.3, vein * 0.5);
        float streak = smoothstep(0.7, 0.98, sin(p.x * 11.0 + p.y * 3.0 + t * 1.5) * 0.5 + 0.5)
                     * smoothstep(0.45, 0.95, n) * 0.4;
        col += uHighlight * streak * uSparkle;
        float sp = pow(max(0.0, sin(p.x * 31.0 + t * 2.6) * sin(p.y * 27.0 - t * 2.1)), 26.0);
        col += uHighlight * sp * uSparkle * 0.9;
        col *= uTint;
        float rim = smoothstep(0.9, 0.985, d) * (0.4 + 0.3 * sin(p.x * 9.0 + p.y * 8.0 + t * 1.3));
        col = mix(col, vec3(0.8, 0.9, 0.9), rim * 0.35);
        gl_FragColor = vec4(col, 0.94);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(pond.r + 0.05, 48), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(pond.x, pond.waterY, pond.z);
  water.renderOrder = 2;
  group.add(water);
  ctx.water = { uniforms: waterUniforms, mesh: water };

  /* ---------------- pond rim stones ---------------- */
  const rim = new Kit();
  const rimCount = 24;
  const jettyAngle = Math.atan2(5.04 - pond.z, 3.46 - pond.x); // rim gap where the jetty enters the water
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * TAU + rand(rng, -0.07, 0.07);
    let da = Math.atan2(Math.sin(a - jettyAngle), Math.cos(a - jettyAngle));
    if (Math.abs(da) < 0.42) continue;
    const rr = rand(rng, 0.2, 0.32);
    const dist = pond.r + rand(rng, 0.0, 0.1);
    const x = pond.x + Math.cos(a) * dist, z = pond.z + Math.sin(a) * dist;
    const g = jitterGeo(new THREE.IcosahedronGeometry(rr, 1), rr * 0.2, i * 1.7 + 2.1);
    rim.add(i % 4 === 0 ? 'rockDark' : 'rock', g,
      mat4(x, rand(rng, -0.02, 0.06), z, rng() * 3, rng() * 3, rng() * 3, rand(rng, 0.95, 1.35), rand(rng, 0.5, 0.72), rand(rng, 0.85, 1.2)));
  }
  rim.build(group, mats, { noShadow: ['rock', 'rockDark'] });

  /* ---------------- cobbled plaza ---------------- */
  const plazaShape = shapeFromXZ(PLAZA_POINTS, true);
  const plazaGeo = new THREE.ExtrudeGeometry(plazaShape, { depth: 0.06, bevelEnabled: false, curveSegments: 10 });
  plazaGeo.rotateX(-Math.PI / 2);
  plazaGeo.translate(0, -0.025, 0); // top surface at y = 0.035
  const plaza = new THREE.Mesh(plazaGeo, [mats.cobble, mats.cobbleSide]);
  plaza.receiveShadow = true;
  group.add(plaza);

  // stepping stones up to the windmill door
  const stones = new Kit();
  for (const [sx, sz, sr] of [[-1.02, 0.42, 0.23], [-0.72, 0.86, 0.19], [-1.25, 0.02, 0.26]]) {
    stones.cyl('cobbleSide', sr, sr * 1.04, 0.07, 14, sx, 0.02, sz, 0, rng() * 3, 0);
  }
  stones.build(group, mats, { noShadow: ['cobbleSide'] });

  return group;
}
