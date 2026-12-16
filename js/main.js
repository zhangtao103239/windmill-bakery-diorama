// Entry point: renderer, world assembly, camera choreography, UI and adaptive quality.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials } from './textures.js';
import {
  LAYOUT, mulberry32, lerp, easeInOutCubic, clamp,
} from './util.js';
import { buildGround } from './ground.js';
import { buildWindmill } from './windmill.js';
import { buildCafe } from './cafe.js';
import { buildProps } from './props.js';
import { buildNature } from './nature.js';
import { buildSky, PRESETS } from './sky.js';
import { createPost } from './post.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const loading = $('#loading');
const statsEl = $('#stats');
const FIXED_Q = /[?&]fixed\b/.test(location.search); // ?fixed disables adaptive resolution (for screenshots)

/* ------------------------------------------------------------------ */
/* renderer                                                            */
/* ------------------------------------------------------------------ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: false, stencil: false, depth: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  loading.innerHTML = '<div class="load-inner"><div class="load-title">无法启动 WebGL</div><div class="load-sub">请使用支持 WebGL2 的浏览器，并确认已开启硬件加速。</div></div>';
  throw err;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const maxDpr = Math.min(window.devicePixelRatio || 1, 1.75);
let qualityDpr = maxDpr;
renderer.setPixelRatio(qualityDpr);
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(33, window.innerWidth / window.innerHeight, 0.1, 400);

/* ------------------------------------------------------------------ */
/* context + world                                                     */
/* ------------------------------------------------------------------ */
const ctx = {
  renderer,
  mats: createMaterials(),
  rng: mulberry32(20261216),
  flowers: [],
  localLights: [],
  smokeSources: [],
  updaters: [],
};
ctx.randColor = () => Math.floor(ctx.rng() * 8);
ctx.addFlower = (x, y, z, c, s) => { ctx.flowers.push({ x, y, z, c: c ?? ctx.randColor(), s: s ?? 1 }); };
ctx.addLocalLight = (x, y, z, color, base, range) => {
  const l = new THREE.PointLight(color, 0, range, 1.8);
  l.position.set(x, y, z);
  l.userData.base = base;
  world.add(l);
  ctx.localLights.push(l);
};

const world = new THREE.Group();
world.name = 'diorama';
scene.add(world);

world.add(buildGround(ctx));

const windmill = buildWindmill(ctx);
windmill.position.set(...LAYOUT.windmill);
world.add(windmill);

world.add(buildCafe(ctx));
world.add(buildProps(ctx));
world.add(buildNature(ctx));

/* ------------------------------------------------------------------ */
/* post + sky                                                          */
/* ------------------------------------------------------------------ */
const post = createPost(ctx, scene, camera);
ctx.post = post;

const sky = buildSky(ctx, scene);

/* ------------------------------------------------------------------ */
/* camera + controls                                                   */
/* ------------------------------------------------------------------ */
const TARGET = new THREE.Vector3(0.35, 2.5, 0.15);
const HOME = { phi: 1.16, theta: 0.70 };

function fitRadius() {
  // pick a distance that fits the diorama for the current aspect ratio
  const a = window.innerWidth / Math.max(1, window.innerHeight);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanH = tanV * a;
  const rV = 6.5 / tanV;          // vertical fit (≈22 on 16:9)
  const rH = (8.9 / tanH) * 0.88; // horizontal fit (wider on portrait)
  return THREE.MathUtils.clamp(Math.max(rV, rH), 20.5, 64);
}

const controls = new OrbitControls(camera, canvas);
controls.target.copy(TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 9;
controls.maxDistance = 70;
controls.minPolarAngle = 0.32;
controls.maxPolarAngle = 1.53;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.75;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;

const _sp = new THREE.Spherical();
function setCameraFromSpherical(radius, phi, theta) {
  _sp.set(radius, phi, theta);
  camera.position.setFromSpherical(_sp).add(controls.target);
  camera.lookAt(controls.target);
}

const INTRO = { radius: 38, phi: 0.78, theta: 1.28 };
const camAnim = { active: false, t: 0, dur: 1, from: null, to: null, mode: 'intro' };

function startIntro() {
  camAnim.active = true; camAnim.t = 0; camAnim.dur = 3.6; camAnim.mode = 'intro';
  camAnim.from = { radius: INTRO.radius, phi: INTRO.phi, theta: INTRO.theta };
  camAnim.to = { radius: fitRadius(), phi: HOME.phi, theta: HOME.theta };
  controls.enabled = false;
  setCameraFromSpherical(camAnim.from.radius, camAnim.from.phi, camAnim.from.theta);
}

function resetView() {
  // current spherical relative to home target
  const off = new THREE.Vector3().subVectors(camera.position, TARGET);
  const s = new THREE.Spherical().setFromVector3(off);
  // shortest theta path
  let dTheta = HOME.theta - s.theta;
  dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
  camAnim.active = true; camAnim.t = 0; camAnim.dur = 1.1; camAnim.mode = 'reset';
  camAnim.from = { radius: s.radius, phi: s.phi, theta: s.theta };
  camAnim.to = { radius: fitRadius(), phi: HOME.phi, theta: s.theta + dTheta };
  controls.enabled = false;
}

canvas.addEventListener('pointerdown', () => {
  if (camAnim.active) {
    if (camAnim.mode === 'intro' || camAnim.mode === 'reset') { camAnim.active = false; controls.enabled = true; controls.update(); }
  }
});
canvas.addEventListener('wheel', () => {
  if (camAnim.active) { camAnim.active = false; controls.enabled = true; controls.update(); }
}, { passive: true });

// initial camera pose (behind the loading screen)
setCameraFromSpherical(INTRO.radius, INTRO.phi, INTRO.theta);

/* ------------------------------------------------------------------ */
/* UI                                                                  */
/* ------------------------------------------------------------------ */
const btnRotate = $('#btn-rotate');
const btnTilt = $('#btn-tilt');
const btnReset = $('#btn-reset');
const btnShot = $('#btn-shot');

function setPreset(name) {
  if (!PRESETS[name]) return;
  sky.setTarget(name);
  document.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === name));
}
document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => setPreset(btn.dataset.preset));
});
function setAutoRotate(on) {
  controls.autoRotate = on;
  btnRotate.classList.toggle('active', on);
  btnRotate.setAttribute('aria-pressed', String(on));
}
btnRotate.addEventListener('click', () => setAutoRotate(!controls.autoRotate));
setAutoRotate(true);

function setTilt(on) {
  post.tilt.enabled = on;
  post.applyTilt();
  btnTilt.classList.toggle('active', on);
  btnTilt.setAttribute('aria-pressed', String(on));
}
btnTilt.addEventListener('click', () => setTilt(!post.tilt.enabled));
post.applyTilt();
setTilt(true);

btnReset.addEventListener('click', resetView);

function takeShot() {
  // render one fresh frame, then export the canvas in the same task
  post.render(0);
  const name = `windmill-bakery-${sky.name}.png`;
  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  }
}
btnShot.addEventListener('click', takeShot);

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === '1') setPreset('day');
  else if (k === '2') setPreset('sunset');
  else if (k === '3') setPreset('night');
  else if (k === ' ') { e.preventDefault(); setAutoRotate(!controls.autoRotate); }
  else if (k === 'r') resetView();
  else if (k === 't') setTilt(!post.tilt.enabled);
  else if (k === 'h') document.body.classList.toggle('ui-hidden');
});

/* ------------------------------------------------------------------ */
/* GPU info + stats                                                    */
/* ------------------------------------------------------------------ */
let gpuName = 'WebGL';
try {
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  let raw = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  raw = String(raw || '');
  const mali = raw.match(/Mali[^,)]*/i);
  if (mali) gpuName = mali[0].trim();
  else if (/swiftshader|software/i.test(raw)) gpuName = 'SwiftShader (software)';
  else gpuName = raw.replace(/^ANGLE\s*\(|\)$/g, '').split(',')[0].slice(0, 34) || 'WebGL';
} catch (e) { /* ignore */ }
console.info(`[diorama] WebGL renderer: ${gpuName} | WebGL2: ${renderer.capabilities.isWebGL2}`);

/* ------------------------------------------------------------------ */
/* resize                                                              */
/* ------------------------------------------------------------------ */
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  post.setSize(w, h);
}
window.addEventListener('resize', onResize);
onResize();

/* ------------------------------------------------------------------ */
/* main loop                                                           */
/* ------------------------------------------------------------------ */
const clock = new THREE.Clock();
let time = 0;
let ready = false;
let frames = 0, statsTimer = 0, fps = 0;
let adaptTimer = 0, adaptSum = 0, adaptCount = 0, adaptCooldown = 0;

function updateCameraAnim(dt) {
  if (!camAnim.active) return;
  camAnim.t += dt;
  const u = clamp(camAnim.t / camAnim.dur, 0, 1);
  const e = easeInOutCubic(u);
  const r = lerp(camAnim.from.radius, camAnim.to.radius, e);
  const phi = lerp(camAnim.from.phi, camAnim.to.phi, e);
  const theta = lerp(camAnim.from.theta, camAnim.to.theta, e);
  setCameraFromSpherical(r, phi, theta);
  if (u >= 1) {
    camAnim.active = false;
    controls.enabled = true;
    if (camAnim.mode === 'reset') controls.update();
  }
}

function adaptQuality(dt) {
  if (FIXED_Q) return;
  if (adaptCooldown > 0) { adaptCooldown -= dt; return; }
  adaptTimer += dt; adaptSum += dt; adaptCount++;
  if (adaptTimer < 1.6) return;
  const avg = adaptSum / adaptCount;
  adaptTimer = 0; adaptSum = 0; adaptCount = 0;
  if (avg > 0.0235 && qualityDpr > 0.7) {
    qualityDpr = Math.max(0.7, qualityDpr - 0.2);
    post.setPixelRatio(qualityDpr);
    adaptCooldown = 2.5;
    console.info(`[diorama] frame time ${(avg * 1000).toFixed(1)}ms -> lowering render scale to ${qualityDpr.toFixed(2)}`);
  } else if (avg < 0.0172 && qualityDpr < maxDpr) {
    qualityDpr = Math.min(maxDpr, qualityDpr + 0.1);
    post.setPixelRatio(qualityDpr);
    adaptCooldown = 3.5;
  }
}

function frame() {
  requestAnimationFrame(frame);
  const raw = clock.getDelta();
  const dt = Math.min(raw, 0.05);
  time += dt;

  updateCameraAnim(dt);
  if (!camAnim.active) controls.update(dt);

  sky.update(dt);
  for (let i = 0; i < ctx.updaters.length; i++) ctx.updaters[i](time, dt);
  if (ctx.water) ctx.water.uniforms.uTime.value = time;

  post.render(dt);

  if (!ready) {
    ready = true;
    console.info(`[diorama] first frame rendered | world meshes: ${countMeshes()} | WebGL2: ${renderer.capabilities.isWebGL2}`);
    requestAnimationFrame(() => {
      loading.classList.add('done');
      setTimeout(() => { loading.style.display = 'none'; }, 950);
      startIntro();
    });
  }

  frames++; statsTimer += raw;
  if (statsTimer >= 0.5) {
    fps = Math.round(frames / statsTimer);
    frames = 0; statsTimer = 0;
    if (statsEl) statsEl.textContent = `${gpuName} · ${fps} FPS · ${qualityDpr.toFixed(2)}×`;
  }
  if (ready && !camAnim.active) adaptQuality(Math.min(raw, 0.25));
}

function countMeshes() {
  let n = 0, inst = 0;
  world.traverse((o) => { if (o.isInstancedMesh) inst += o.count; else if (o.isMesh) n++; });
  return `${n} (+${inst} instanced)`;
}

post.setSize(window.innerWidth, window.innerHeight);
frame();

/* expose a tiny debug handle (handy for console tinkering) */
window.__diorama = {
  scene, camera, controls, renderer, sky, post, ctx,
  setPreset,
  setPresetNow: (name) => { setPreset(name); sky.snap(); },
  setTime: (name) => { sky.setTarget(name); },
  snap: () => {
    const s = sky.state;
    const info = renderer.info;
    return { preset: sky.name, glow: +s.glow.toFixed(2), programs: info.programs ? info.programs.length : 0, geometries: info.memory.geometries, textures: info.memory.textures };
  },
  // debug helpers (used for automated screenshots / console tinkering)
  skipIntro: () => {
    camAnim.active = false; controls.enabled = true;
    controls.autoRotate = false; // keeps UI untouched (debug only)
    controls.target.copy(TARGET);
    setCameraFromSpherical(fitRadius(), HOME.phi, HOME.theta);
    controls.update();
  },
  setView: (radius, phi, theta, tx, ty, tz) => {
    camAnim.active = false; controls.enabled = true; controls.autoRotate = false;
    if (tx !== undefined) TARGET.set(tx, ty, tz);
    controls.target.copy(TARGET);
    setCameraFromSpherical(radius, phi, theta);
    controls.update();
  },
  freezeTime: () => { controls.autoRotate = false; setAutoRotate(false); },
  renderOnce: () => { post.render(0); },
};
