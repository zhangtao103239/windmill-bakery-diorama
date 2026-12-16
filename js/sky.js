// Sky dome, sun/moon, stars, fog, lighting & smooth day / sunset / night transitions.
import * as THREE from 'three';
import { makeCanvas, canvasTex, lerp, clamp } from './util.js';

/* All tunables for the three lighting moods. Colours are sRGB hex. */
export const PRESETS = {
  day: {
    skyTop: '#2c7ad0', skyMid: '#a6d4f4', skyBottom: '#5d97d0',
    sunDir: [-0.5, 0.66, 0.46],
    discDir: [-0.817, -0.238, -0.535],
    sunColor: '#fff2da', sunIntensity: 3.15,
    sunGlowColor: '#fff0c8', sunGlow: 0.32,
    discColor: '#fff6d8',
    hemiSky: '#d6ebff', hemiGround: '#8f7f62', hemiIntensity: 0.95,
    fogColor: '#b9d9f2', fogNear: 46, fogFar: 170,
    glow: 0.26, localLight: 0.0,
    bloomStrength: 0.13, bloomThreshold: 0.86, bloomRadius: 0.55,
    exposure: 1.0,
    stars: 0.0, fireflies: 0.0,
    waterTint: '#ffffff', waterSparkle: 1.0, waterHighlight: '#fff4d8',
    cloudTint: '#ffffff',
  },
  sunset: {
    skyTop: '#26347a', skyMid: '#ff9a66', skyBottom: '#5f3f7e',
    sunDir: [-0.86, 0.22, 0.34],
    discDir: [-0.834, -0.33, -0.451],
    sunColor: '#ffa85c', sunIntensity: 2.9,
    sunGlowColor: '#ffb066', sunGlow: 0.9,
    discColor: '#ffcf8a',
    hemiSky: '#ffc9ad', hemiGround: '#5f4f55', hemiIntensity: 0.62,
    fogColor: '#e8a888', fogNear: 40, fogFar: 155,
    glow: 0.85, localLight: 0.5,
    bloomStrength: 0.42, bloomThreshold: 0.74, bloomRadius: 0.58,
    exposure: 1.02,
    stars: 0.14, fireflies: 0.4,
    waterTint: '#ffd7bd', waterSparkle: 1.35, waterHighlight: '#ffe0b0',
    cloudTint: '#ffcdb4',
  },
  night: {
    skyTop: '#03061a', skyMid: '#152547', skyBottom: '#060c1e',
    sunDir: [0.52, 0.36, 0.42],
    discDir: [-0.418, -0.220, -0.882],
    sunColor: '#9db7ff', sunIntensity: 0.92,
    sunGlowColor: '#7a9cff', sunGlow: 0.38,
    discColor: '#b9ccff',
    hemiSky: '#3a4f86', hemiGround: '#191a28', hemiIntensity: 0.52,
    fogColor: '#0b1428', fogNear: 38, fogFar: 145,
    glow: 1.75, localLight: 1.0,
    bloomStrength: 0.6, bloomThreshold: 0.62, bloomRadius: 0.58,
    exposure: 1.0,
    stars: 1.0, fireflies: 1.0,
    waterTint: '#7e93d6', waterSparkle: 0.5, waterHighlight: '#bcd0ff',
    cloudTint: '#7a8fbe',
  },
};

const COLOR_KEYS = [
  'skyTop', 'skyMid', 'skyBottom', 'sunColor', 'sunGlowColor', 'discColor',
  'hemiSky', 'hemiGround', 'fogColor', 'waterTint', 'waterHighlight', 'cloudTint',
];
const DIR_KEYS = ['sunDir', 'discDir'];
const NUM_KEYS = [
  'sunIntensity', 'sunGlow', 'hemiIntensity', 'fogNear', 'fogFar', 'glow', 'localLight',
  'bloomStrength', 'bloomThreshold', 'bloomRadius', 'exposure', 'stars', 'fireflies', 'waterSparkle',
];

function presetToState(p) {
  const s = {};
  for (const k of DIR_KEYS) s[k] = new THREE.Vector3().fromArray(p[k]).normalize();
  for (const k of COLOR_KEYS) s[k] = new THREE.Color(p[k]);
  for (const k of NUM_KEYS) s[k] = p[k];
  return s;
}

/* ------------------------------------------------------------------ */
export function buildSky(ctx, scene) {
  const { mats, renderer } = ctx;

  /* ---- sky dome ---- */
  const skyUniforms = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uGlowColor: { value: new THREE.Color() }, uGlow: { value: 0.3 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uMid, uBottom, uGlowColor;
      uniform vec3 uSunDir;
      uniform float uGlow;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) col = mix(uMid, uTop, smoothstep(0.0, 0.62, h));
        else col = mix(uMid, uBottom, smoothstep(0.0, -0.5, h));
        col += uGlowColor * exp(-abs(h) * 8.0) * uGlow * 0.14;
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uGlowColor * (pow(sd, 5.0) * 0.3 + pow(sd, 30.0) * 0.45) * uGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 40, 20), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);

  /* ---- sun / moon disc + halo sprite ---- */
  const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const disc = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 16), discMat);
  disc.renderOrder = -900;
  scene.add(disc);

  const haloCanvas = makeCanvas(256, 256), hx = haloCanvas.getContext('2d');
  {
    const g = hx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    hx.fillStyle = g; hx.fillRect(0, 0, 256, 256);
  }
  const haloTex = canvasTex(haloCanvas, { wrap: false });
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(40, 40, 1);
  halo.renderOrder = -950;
  scene.add(halo);

  /* ---- stars ---- */
  let stars;
  {
    const N = 900, pos = new Float32Array(N * 3);
    let seed = 12345;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const z = -0.8 + rnd() * 1.8;            // from below the horizon up to the zenith
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      const R = 112;
      pos[i * 3] = Math.cos(a) * r * R;
      pos[i * 3 + 1] = z * R;
      pos[i * 3 + 2] = Math.sin(a) * r * R;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sc = makeCanvas(32, 32), sx = sc.getContext('2d');
    const sg = sx.createRadialGradient(16, 16, 0, 16, 16, 16);
    sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(0.35, 'rgba(255,255,255,0.7)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    sx.fillStyle = sg; sx.fillRect(0, 0, 32, 32);
    const starMat = new THREE.PointsMaterial({
      size: 2.7, map: canvasTex(sc, { wrap: false }), sizeAttenuation: false, transparent: true,
      opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xdfe8ff, fog: false,
    });
    stars = new THREE.Points(geo, starMat);
    stars.frustumCulled = false;
    stars.renderOrder = -980;
    scene.add(stars);
  }

  /* ---- lights ---- */
  const sunLight = new THREE.DirectionalLight(0xffffff, 3);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  const sc = sunLight.shadow.camera;
  sc.left = -12.5; sc.right = 12.5; sc.top = 13.5; sc.bottom = -11.5; sc.near = 6; sc.far = 72;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.035;
  sunLight.target.position.set(0, 1.2, 0);
  scene.add(sunLight, sunLight.target);

  const hemi = new THREE.HemisphereLight(0xcfe7ff, 0x8f7f62, 0.95);
  scene.add(hemi);

  scene.fog = new THREE.Fog(0xc9e3f6, 42, 160);

  /* ---- state ---- */
  let target = presetToState(PRESETS.day);
  let cur = presetToState(PRESETS.day);
  let currentName = 'day';

  function apply(st) {
    skyUniforms.uTop.value.copy(st.skyTop);
    skyUniforms.uMid.value.copy(st.skyMid);
    skyUniforms.uBottom.value.copy(st.skyBottom);
    skyUniforms.uSunDir.value.copy(st.discDir);
    skyUniforms.uGlowColor.value.copy(st.sunGlowColor);
    skyUniforms.uGlow.value = st.sunGlow;

    sunLight.color.copy(st.sunColor);
    sunLight.intensity = st.sunIntensity;
    sunLight.position.copy(sunLight.target.position).addScaledVector(st.sunDir, 36);

    hemi.color.copy(st.hemiSky);
    hemi.groundColor.copy(st.hemiGround);
    hemi.intensity = st.hemiIntensity;

    scene.fog.color.copy(st.fogColor);
    scene.fog.near = st.fogNear;
    scene.fog.far = st.fogFar;

    // celestial disc & halo
    disc.position.copy(st.discDir).multiplyScalar(95);
    discMat.color.copy(st.discColor).multiplyScalar(1.55);
    halo.position.copy(disc.position);
    haloMat.color.copy(st.sunGlowColor);
    haloMat.opacity = clamp(0.28 + st.sunGlow * 0.75, 0, 1);

    stars.material.opacity = st.stars;

    // emissive windows / lamps / bulbs
    const glowList = mats._glowList;
    for (const m of glowList) m.emissiveIntensity = st.glow * (m.userData.glowK || 1);

    // local point lights
    for (const L of ctx.localLights) L.intensity = L.userData.base * st.localLight;

    // water
    if (ctx.water) {
      const u = ctx.water.uniforms;
      u.uTint.value.copy(st.waterTint);
      u.uSparkle.value = st.waterSparkle;
      u.uHighlight.value.copy(st.waterHighlight);
    }

    // clouds (stylised, softly self-lit so undersides never go muddy)
    mats.cloud.color.copy(st.cloudTint).multiplyScalar(0.55);
    mats.cloud.emissive.copy(st.cloudTint).multiplyScalar(0.5);

    // fireflies
    if (ctx.fireflies) ctx.fireflies.opacity = st.fireflies;

    // post-processing + exposure
    renderer.toneMappingExposure = st.exposure;
    if (ctx.post) {
      ctx.post.bloom.strength = st.bloomStrength;
      ctx.post.bloom.threshold = st.bloomThreshold;
      ctx.post.bloom.radius = st.bloomRadius;
      ctx.post.setNightLook(st.glow);
    }
  }

  function setTarget(name) {
    if (!PRESETS[name]) return;
    target = presetToState(PRESETS[name]);
    currentName = name;
  }

  function update(dt) {
    const k = 1 - Math.exp(-dt * 2.2);
    for (const key of COLOR_KEYS) cur[key].lerp(target[key], k);
    for (const key of NUM_KEYS) cur[key] = lerp(cur[key], target[key], k);
    for (const key of DIR_KEYS) cur[key].lerp(target[key], k).normalize();
    apply(cur);
  }

  function snap() {
    cur = presetToState(PRESETS[currentName]);
    target = presetToState(PRESETS[currentName]);
    apply(cur);
  }

  // snap to initial state
  cur = presetToState(PRESETS.day);
  target = presetToState(PRESETS.day);
  apply(cur);

  return { setTarget, update, snap, get name() { return currentName; }, get state() { return cur; } };
}
