// Post-processing chain: MSAA HDR render -> bloom -> tilt-shift / grading -> ACES output.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp } from './util.js';

const TiltShiftShader = {
  name: 'MiniatureTiltShift',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uAspect: { value: 1.6 },
    uBlur: { value: 0.0072 },
    uFocusY: { value: 0.5 },
    uBand: { value: 0.16 },
    uSoft: { value: 0.34 },
    uSaturation: { value: 1.1 },
    uVignette: { value: 0.85 },
    uTint: { value: new THREE.Vector3(1.025, 1.0, 0.965) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uAspect;
    uniform float uBlur;
    uniform float uFocusY;
    uniform float uBand;
    uniform float uSoft;
    uniform float uSaturation;
    uniform float uVignette;
    uniform vec3 uTint;
    varying vec2 vUv;

    void main() {
      vec3 sharp = texture2D(tDiffuse, vUv).rgb;
      vec3 c = sharp;

      if (uBlur > 0.00005) {
        float d = abs(vUv.y - uFocusY);
        float mask = smoothstep(uBand, uBand + uSoft, d);
        float edgeX = smoothstep(0.27, 0.6, abs(vUv.x - 0.5));
        mask = max(mask, edgeX * 0.5);
        float r = uBlur * mask;
        const int TAPS = 14;
        vec3 acc = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i);
          float ang = fi * 2.39996323 + 0.6;
          float rr = sqrt((fi + 0.5) / float(TAPS));
          vec2 off = vec2(cos(ang), sin(ang) * uAspect) * rr * r;
          acc += texture2D(tDiffuse, vUv + off).rgb;
          wsum += 1.0;
        }
        acc /= wsum;
        c = mix(sharp, acc, smoothstep(0.0, 1.0, mask));
      }

      // gentle saturation boost
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSaturation);
      // warm tint
      c *= uTint;
      // soft vignette
      vec2 q = (vUv - 0.5) * vec2(1.0, uAspect * 0.8);
      float vig = 1.0 - smoothstep(0.32, 0.86, length(q)) * uVignette;
      c *= vig;

      gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
    }
  `,
};

export function createPost(ctx, scene, camera) {
  const { renderer } = ctx;

  // tiny placeholder RT; sizes are fixed right after passes are added
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  rt.texture.name = 'MiniatureSceneRT';
  const composer = new EffectComposer(renderer, rt);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.3, 0.6, 0.8);
  composer.addPass(bloom);

  const tiltPass = new ShaderPass(TiltShiftShader);
  composer.addPass(tiltPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const tilt = {
    enabled: true,
    baseBlur: 0.0072,
    uniforms: tiltPass.uniforms,
  };

  function setSize(w, h) {
    composer.setSize(w, h);
    const pr = renderer.getPixelRatio();
    tiltPass.uniforms.uResolution.value.set(w * pr, h * pr);
    tiltPass.uniforms.uAspect.value = w / h;
    // focus band a little wider on portrait screens
    tiltPass.uniforms.uBand.value = w < h ? 0.22 : 0.16;
  }

  function setPixelRatio(pr) {
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    const size = renderer.getSize(new THREE.Vector2());
    tiltPass.uniforms.uResolution.value.set(size.x * pr, size.y * pr);
  }

  function applyTilt() {
    tiltPass.uniforms.uBlur.value = tilt.enabled ? tilt.baseBlur : 0;
  }

  function setNightLook(glow) {
    const g = clamp(glow / 2.3, 0, 1);
    tiltPass.uniforms.uSaturation.value = lerp(1.1, 1.2, g);
    tiltPass.uniforms.uTint.value.set(lerp(1.025, 1.02, g), lerp(1.0, 1.0, g), lerp(0.965, 0.99, g));
  }

  return {
    composer, bloom, tiltPass, tilt, renderPass, outputPass,
    setSize, setPixelRatio, applyTilt, setNightLook,
    render(dt) { composer.render(dt); },
  };
}
