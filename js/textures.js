// Procedural canvas textures + shared PBR materials (no external asset needed).
import * as THREE from 'three';
import { makeCanvas, canvasTex, mulberry32, pick, clamp, LAYOUT } from './util.js';

/* ------------------------------------------------------------------ */
/* small 2D helpers                                                     */
/* ------------------------------------------------------------------ */
function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function tint(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + f * 255), 0, 255);
  g = clamp(Math.round(g + f * 255), 0, 255);
  b = clamp(Math.round(b + f * 255), 0, 255);
  return `rgb(${r},${g},${b})`;
}
function speckle(ctx, w, h, rng, n, colors, alpha = 0.25, size = 1.5) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.8);
    ctx.fillStyle = pick(rng, colors);
    const s = 0.5 + rng() * size;
    ctx.fillRect(rng() * w, rng() * h, s, s);
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* Textures                                                             */
/* ------------------------------------------------------------------ */
function texPlaster(seed = 3) {
  const rng = mulberry32(seed);
  const c = makeCanvas(256, 256), ctx = c.getContext('2d');
  ctx.fillStyle = '#f1e5cd'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = rng() * 256, y = rng() * 256, r = 20 + rng() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rng() > 0.5;
    g.addColorStop(0, dark ? 'rgba(196,176,146,0.14)' : 'rgba(255,250,235,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(ctx, 256, 256, rng, 2200, ['#c9b697', '#fff8e8', '#d8c7aa', '#bfa988'], 0.18, 1.4);
  return c;
}

function texSoil(seed = 5) {
  const rng = mulberry32(seed);
  const c = makeCanvas(256, 256), ctx = c.getContext('2d');
  ctx.fillStyle = '#6a4a33'; ctx.fillRect(0, 0, 256, 256);
  // strata
  for (let b = 0; b < 9; b++) {
    const y = rng() * 256;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(48,30,18,0.35)' : 'rgba(140,100,70,0.28)';
    ctx.lineWidth = 1 + rng() * 4;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const yy = y + Math.sin(x * 0.05 + b) * 5 + (rng() - 0.5) * 3;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // pebbles
  for (let i = 0; i < 46; i++) {
    const x = rng() * 256, y = rng() * 256, r = 2 + rng() * 5;
    ctx.fillStyle = pick(rng, ['#8d7a66', '#7a6a58', '#96826c', '#5b4433', '#a08a70']);
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, rng() * 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = 'rgba(255,235,210,0.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  speckle(ctx, 256, 256, rng, 1400, ['#3c2717', '#856347', '#553a27', '#9a7858'], 0.3, 1.6);
  return c;
}

function texBrick(seed = 11) {
  const rng = mulberry32(seed);
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#d8c8b0'; ctx.fillRect(0, 0, W, H);
  speckle(ctx, W, H, rng, 1800, ['#bfae95', '#efe2cc', '#a89680'], 0.3, 2);
  const rows = 14, cols = 6, bh = H / rows, bw = W / cols;
  const palette = ['#b0563e', '#a54c36', '#bb6449', '#9b4531', '#b9684c', '#8f3d2c', '#c26e50', '#a95238'];
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + off + 2, y = r * bh + 2, w = bw - 4, h = bh - 4;
      const base = pick(rng, palette);
      ctx.fillStyle = tint(base, (rng() - 0.5) * 0.09);
      rrect(ctx, x, y, w, h, 5); ctx.fill();
      // mortar shadow + highlight
      ctx.fillStyle = 'rgba(45,18,10,0.30)'; ctx.fillRect(x + 2, y + h - 3, w - 4, 3);
      ctx.fillStyle = 'rgba(255,215,180,0.20)'; ctx.fillRect(x + 3, y + 2, w - 6, 2.5);
      // little worn blotches
      if (rng() > 0.5) {
        ctx.fillStyle = 'rgba(70,30,18,0.12)';
        ctx.beginPath(); ctx.ellipse(x + rng() * w, y + rng() * h, 6 + rng() * 10, 4 + rng() * 6, rng() * 3, 0, 7); ctx.fill();
      }
    }
  }
  speckle(ctx, W, H, rng, 2500, ['#5d2a1c', '#e2a585', '#733626'], 0.16, 1.5);
  return c;
}

function texRoofTiles(seed = 21) {
  const rng = mulberry32(seed);
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#74351f'; ctx.fillRect(0, 0, W, H);
  const rows = 7, cols = 8, rh = H / rows, cw = W / cols;
  const palette = ['#c96a43', '#bd5e3a', '#d27a4d', '#b3532f', '#c4633c', '#d98657', '#ae5636'];
  for (let r = 0; r < rows; r++) {
    const yTop = r * rh - 8, off = (r % 2) * cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off;
      const base = pick(rng, palette);
      const g = ctx.createLinearGradient(0, yTop, 0, yTop + rh + 14);
      g.addColorStop(0, tint(base, -0.12));
      g.addColorStop(0.45, tint(base, 0.03));
      g.addColorStop(0.8, tint(base, -0.05));
      g.addColorStop(1, tint(base, -0.22));
      ctx.fillStyle = g;
      rrect(ctx, x + 1.5, yTop, cw - 3, rh + 15, 13); ctx.fill();
      // rim light at the rounded bottom
      ctx.strokeStyle = 'rgba(255,205,160,0.42)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x + 6, yTop + rh + 5); ctx.quadraticCurveTo(x + cw / 2, yTop + rh + 18, x + cw - 6, yTop + rh + 5); ctx.stroke();
      // side groove shadow
      ctx.fillStyle = 'rgba(55,18,8,0.35)'; ctx.fillRect(x + cw - 4, yTop + 8, 3, rh + 2);
    }
    // shadow cast by the row below
    const sg = ctx.createLinearGradient(0, r * rh - 2, 0, r * rh + 16);
    sg.addColorStop(0, 'rgba(50,15,5,0)'); sg.addColorStop(1, 'rgba(50,15,5,0.30)');
    ctx.fillStyle = sg; ctx.fillRect(0, r * rh - 2, W, 18);
  }
  speckle(ctx, W, H, rng, 2600, ['#7a351d', '#f0b48c', '#5f2814'], 0.15, 1.8);
  return c;
}

function texShingles(seed = 31) {
  const rng = mulberry32(seed);
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#202b36'; ctx.fillRect(0, 0, W, H);
  const rows = 12, cols = 8, rh = H / rows, cw = W / cols;
  const palette = ['#364654', '#2f3d4a', '#3d4f5e', '#2a3843', '#43566a', '#33434f'];
  for (let r = 0; r < rows; r++) {
    const yTop = r * rh - 6, off = (r % 2) * cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off, base = pick(rng, palette);
      const g = ctx.createLinearGradient(0, yTop, 0, yTop + rh + 12);
      g.addColorStop(0, tint(base, -0.1));
      g.addColorStop(0.5, tint(base, 0.04));
      g.addColorStop(1, tint(base, -0.2));
      ctx.fillStyle = g;
      rrect(ctx, x + 1.5, yTop, cw - 3, rh + 13, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(150,185,215,0.30)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 6, yTop + rh + 4); ctx.quadraticCurveTo(x + cw / 2, yTop + rh + 15, x + cw - 6, yTop + rh + 4); ctx.stroke();
    }
    const sg = ctx.createLinearGradient(0, r * rh - 2, 0, r * rh + 12);
    sg.addColorStop(0, 'rgba(5,10,18,0)'); sg.addColorStop(1, 'rgba(5,10,18,0.4)');
    ctx.fillStyle = sg; ctx.fillRect(0, r * rh - 2, W, 14);
  }
  speckle(ctx, W, H, rng, 1800, ['#1c252f', '#7d95ab'], 0.16, 1.5);
  return c;
}

function texCobble(seed = 41) {
  const rng = mulberry32(seed);
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#57514a'; ctx.fillRect(0, 0, W, H);
  const rows = 6, cols = 5, rh = H / rows, cw = W / cols;
  const palette = ['#9c968c', '#8b857d', '#a69f94', '#807a72', '#948c7e', '#a39c8f', '#7c766e', '#8f8a82'];
  for (let r = 0; r < rows; r++) {
    for (let col = -1; col <= cols; col++) {
      const cx = (col + 0.5 + (r % 2 ? 0.28 : 0) + (rng() - 0.5) * 0.16) * cw;
      const cy = (r + 0.5 + (rng() - 0.5) * 0.14) * rh;
      const w = cw * (0.8 + rng() * 0.1), h = rh * (0.72 + rng() * 0.12);
      const base = pick(rng, palette);
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate((rng() - 0.5) * 0.22);
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      g.addColorStop(0, tint(base, 0.13)); g.addColorStop(0.55, base); g.addColorStop(1, tint(base, -0.14));
      ctx.fillStyle = g;
      rrect(ctx, -w / 2, -h / 2, w, h, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(45,40,34,0.6)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,245,225,0.28)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 10, -h / 2 + 8); ctx.quadraticCurveTo(0, -h / 2 + 2, w / 2 - 12, -h / 2 + 9); ctx.stroke();
      ctx.restore();
    }
  }
  // moss in the cracks
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(${86 + rng() * 30 | 0},${112 + rng() * 30 | 0},${64 + rng() * 20 | 0},${0.25 + rng() * 0.3})`;
    ctx.beginPath(); ctx.arc(rng() * W, rng() * H, 1.5 + rng() * 3.5, 0, 7); ctx.fill();
  }
  speckle(ctx, W, H, rng, 2600, ['#5b554d', '#d8d2c4', '#6a645b'], 0.2, 1.8);
  return c;
}

function texGrass(seed = 51) {
  const rng = mulberry32(seed);
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#6f9c50'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const x = rng() * W, y = rng() * H, r = 35 + rng() * 95;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rng() > 0.48;
    g.addColorStop(0, dark ? 'rgba(58,102,48,0.22)' : 'rgba(170,205,110,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
      if (x + ox + r < 0 || x + ox - r > W || y + oy + r < 0 || y + oy - r > H) continue;
      ctx.fillStyle = g; ctx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  const blades = ['#4f7b3a', '#5e8f45', '#7aa958', '#89b566', '#44702f', '#93c06e', '#6c9a4f'];
  for (let i = 0; i < 9500; i++) {
    const x = rng() * W, y = rng() * H, len = 3 + rng() * 5;
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.0;
    ctx.strokeStyle = pick(rng, blades);
    ctx.globalAlpha = 0.35 + rng() * 0.4;
    ctx.lineWidth = 1 + rng() * 0.9;
    const xs = [x], ys = [y];
    if (x < 12) xs.push(x + W);
    if (x > W - 12) xs.push(x - W);
    if (y < 12) ys.push(y + H);
    if (y > H - 12) ys.push(y - H);
    for (const px of xs) for (const py of ys) {
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  return c;
}

function texPlanks(seed, palette, planks = 4, vertical = true) {
  const rng = mulberry32(seed);
  const S = 256, c = makeCanvas(S, S), ctx = c.getContext('2d');
  const p = S / planks;
  for (let i = 0; i < planks; i++) {
    const base = tint(pick(rng, palette), (rng() - 0.5) * 0.05);
    ctx.fillStyle = base;
    if (vertical) ctx.fillRect(i * p, 0, p, S); else ctx.fillRect(0, i * p, S, p);
    // grain streaks
    for (let k = 0; k < 22; k++) {
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(30,16,6,0.16)' : 'rgba(255,225,180,0.10)';
      ctx.lineWidth = 0.8 + rng() * 1.6;
      ctx.beginPath();
      const u = i * p + 4 + rng() * (p - 8);
      if (vertical) {
        ctx.moveTo(u, 0);
        for (let y = 0; y <= S; y += 16) ctx.lineTo(u + Math.sin(y * 0.05 + k) * 2.2 + (rng() - 0.5) * 1.2, y);
      } else {
        ctx.moveTo(0, u);
        for (let x = 0; x <= S; x += 16) ctx.lineTo(x, u + Math.sin(x * 0.05 + k) * 2.2 + (rng() - 0.5) * 1.2);
      }
      ctx.stroke();
    }
    // knot
    if (rng() > 0.45) {
      const kx = i * p + p * (0.25 + rng() * 0.5), ky = 30 + rng() * (S - 60);
      ctx.strokeStyle = 'rgba(35,18,8,0.28)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(kx, ky, 5 + rng() * 4, 3 + rng() * 2.5, 0.3, 0, 7); ctx.stroke();
    }
    // gap
    ctx.fillStyle = 'rgba(22,12,5,0.55)';
    if (vertical) ctx.fillRect(i * p - 1, 0, 2.4, S); else ctx.fillRect(0, i * p - 1, S, 2.4);
    ctx.fillStyle = 'rgba(255,230,190,0.10)';
    if (vertical) ctx.fillRect(i * p + 2, 0, 1.6, S); else ctx.fillRect(0, i * p + 2, S, 1.6);
  }
  return c;
}

function texGrain(seed, base, dark, light) {
  const rng = mulberry32(seed);
  const S = 256, c = makeCanvas(S, S), ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 70; k++) {
    ctx.strokeStyle = rng() > 0.35 ? dark : light;
    ctx.globalAlpha = 0.12 + rng() * 0.18;
    ctx.lineWidth = 0.8 + rng() * 2.6;
    const y = rng() * S;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= S; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.04 + k * 1.7) * 3 + (rng() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  speckle(ctx, S, S, rng, 500, [dark, light], 0.15, 2);
  return c;
}

function texStripes(colA, colB, n = 12) {
  const W = 256, H = 64, c = makeCanvas(W, H), ctx = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect((i * W) / n, 0, W / n + 1, H);
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  return c;
}

function texWindowWarm() {
  const W = 128, H = 192, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#b96a2d'); g.addColorStop(0.45, '#efa955'); g.addColorStop(1, '#ffe3a6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // lamp glow
  const rg = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.55);
  rg.addColorStop(0, 'rgba(255,248,220,0.95)'); rg.addColorStop(0.35, 'rgba(255,224,160,0.5)'); rg.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  // curtains
  ctx.fillStyle = 'rgba(253,238,212,0.62)';
  for (const side of [0, 1]) {
    const x0 = side ? W - 26 : 0;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 26, 0);
    ctx.lineTo(x0 + 26, H * 0.72);
    ctx.quadraticCurveTo(x0 + 13, H * 0.8, x0, H * 0.68);
    ctx.closePath(); ctx.fill();
  }
  // little silhouette (plant pot on the sill)
  ctx.fillStyle = 'rgba(96,48,18,0.55)';
  ctx.fillRect(W / 2 - 12, H - 42, 24, 24);
  ctx.beginPath(); ctx.ellipse(W / 2, H - 50, 20, 15, 0, 0, 7); ctx.fill();
  // interior vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.72);
  vg.addColorStop(0, 'rgba(90,35,8,0)'); vg.addColorStop(1, 'rgba(90,35,8,0.45)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  return c;
}

function texShopWindow() {
  const W = 512, H = 384, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#a85724'); g.addColorStop(0.42, '#e0913f'); g.addColorStop(0.85, '#ffd387'); g.addColorStop(1, '#f6b866');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // big warm bloom from the ceiling lamps
  for (const lx of [110, 300, 430]) {
    const rg = ctx.createRadialGradient(lx, 30, 0, lx, 30, 150);
    rg.addColorStop(0, 'rgba(255,250,228,0.95)'); rg.addColorStop(0.3, 'rgba(255,226,160,0.55)'); rg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = rg; ctx.fillRect(lx - 160, 0, 320, 190);
    // pendant lamp
    ctx.strokeStyle = '#5d2d12'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 26); ctx.stroke();
    ctx.fillStyle = '#6e3a19';
    ctx.beginPath(); ctx.moveTo(lx - 26, 48); ctx.lineTo(lx + 26, 48); ctx.lineTo(lx + 11, 26); ctx.lineTo(lx - 11, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.ellipse(lx, 49, 22, 6, 0, 0, 7); ctx.fill();
  }

  // counter
  ctx.fillStyle = '#5c2f15'; ctx.fillRect(0, H - 30, W, 30);
  ctx.fillStyle = '#7c4520'; ctx.fillRect(0, H - 34, W, 6);

  // shelves + bread silhouettes
  const shelves = [
    { y: 232, items: 8 },
    { y: 304, items: 7 },
  ];
  shelves.forEach((sh, si) => {
    ctx.fillStyle = '#5a2d13'; ctx.fillRect(14, sh.y, W - 28, 9);
    ctx.fillStyle = 'rgba(255,214,150,0.35)'; ctx.fillRect(14, sh.y, W - 28, 2);
    const gap = (W - 60) / sh.items;
    for (let i = 0; i < sh.items; i++) {
      const cx = 44 + gap * (i + 0.5) + (Math.sin(i * 7.3 + si) * 5);
      const kind = (i + si * 2) % 3;
      const base = sh.y;
      // shadow on shelf
      ctx.fillStyle = 'rgba(60,25,8,0.35)';
      ctx.beginPath(); ctx.ellipse(cx, base, 22, 4, 0, 0, 7); ctx.fill();
      if (kind === 0) { // boule
        const rg = ctx.createRadialGradient(cx - 7, base - 26, 2, cx, base - 18, 28);
        rg.addColorStop(0, '#f0b871'); rg.addColorStop(0.55, '#c07a38'); rg.addColorStop(1, '#7a441d');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.ellipse(cx, base - 17, 23, 18, 0, Math.PI, 0); ctx.ellipse(cx, base - 3, 23, 4, 0, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(80,40,14,0.6)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx - 8, base - 30); ctx.lineTo(cx + 2, base - 18); ctx.stroke();
      } else if (kind === 1) { // baguette leaning
        ctx.save(); ctx.translate(cx, base); ctx.rotate(-0.35 + (i % 2) * 0.12);
        const rg = ctx.createLinearGradient(-8, 0, 8, 0);
        rg.addColorStop(0, '#e8ad65'); rg.addColorStop(0.5, '#c98443'); rg.addColorStop(1, '#8a5025');
        ctx.fillStyle = rg;
        rrect(ctx, -8, -74, 16, 74, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(90,45,16,0.55)'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-6, -58 + k * 14); ctx.lineTo(5, -64 + k * 14); ctx.stroke(); }
        ctx.restore();
      } else { // croissant
        ctx.save(); ctx.translate(cx, base - 6);
        for (let k = -2; k <= 2; k++) {
          const a = k * 0.42;
          ctx.fillStyle = k % 2 === 0 ? '#d69550' : '#ba7736';
          ctx.beginPath();
          ctx.ellipse(Math.sin(a) * 30, -Math.cos(a) * 20 + 12, 10, 8, a, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(90,45,16,0.5)'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 16, 30, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
        ctx.restore();
      }
    }
  });

  // bottles / jars on the right
  for (let i = 0; i < 3; i++) {
    const bx = 452 + i * 18, by = 232;
    ctx.fillStyle = ['#6d8f7f', '#b8863f', '#8a5a2c'][i];
    rrect(ctx, bx - 6, by - 34, 12, 34, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.45)'; ctx.fillRect(bx - 4, by - 32, 2.5, 26);
  }

  // soft dark vignette + warm wash
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.2, W / 2, H * 0.55, W * 0.72);
  vg.addColorStop(0, 'rgba(70,25,5,0)'); vg.addColorStop(1, 'rgba(70,25,5,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  return c;
}

const CJK = '"FZKai-Z03","KaiTi","STKaiti","AR PL UKai CN","Noto Serif CJK SC","Source Han Serif SC",serif';

function texChalkMenu() {
  const W = 256, H = 384, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#2c3733'; ctx.fillRect(0, 0, W, H);
  // chalk dust
  const rng = mulberry32(77);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(240,238,225,${rng() * 0.05})`;
    ctx.fillRect(rng() * W, rng() * H, 4 + rng() * 14, 2 + rng() * 5);
  }
  ctx.strokeStyle = 'rgba(242,238,224,0.5)'; ctx.lineWidth = 2.5;
  rrect(ctx, 12, 12, W - 24, H - 24, 10); ctx.stroke();
  ctx.fillStyle = '#f3eedd';
  ctx.textAlign = 'center';
  ctx.font = `bold 48px ${CJK}`;
  ctx.fillText('菜单', W / 2, 76);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = 'rgba(243,238,221,0.8)';
  ctx.fillText('— MENU —', W / 2, 104);
  ctx.strokeStyle = 'rgba(243,238,221,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(46, 122); ctx.quadraticCurveTo(W / 2, 130, W - 46, 122); ctx.stroke();
  ctx.textAlign = 'left';
  const lines = [
    ['咖啡', 'Coffee', '3'],
    ['可颂', 'Croissant', '4'],
    ['面包', 'Bread', '5'],
    ['蛋糕', 'Cake', '6'],
    ['热可可', 'Cocoa', '4'],
  ];
  lines.forEach((ln, i) => {
    const y = 164 + i * 40;
    ctx.fillStyle = '#f3eedd';
    ctx.font = `bold 25px ${CJK}`;
    ctx.fillText(ln[0], 34, y);
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = 'rgba(243,238,221,0.72)';
    ctx.fillText(ln[1], 104, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = '#f3eedd';
    ctx.fillText(ln[2], W - 36, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(243,238,221,0.25)'; ctx.setLineDash([2, 5]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(104, y + 6); ctx.lineTo(W - 52, y + 6); ctx.stroke();
    ctx.setLineDash([]);
  });
  // little chalk croissant doodle
  ctx.save(); ctx.translate(W / 2, 330); ctx.strokeStyle = '#f3eedd'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 8, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 13, -10 + Math.abs(k) * 5); ctx.lineTo(k * 9, 2 + Math.abs(k) * 3); ctx.stroke(); }
  ctx.restore();
  return c;
}

function texHangSign() {
  const W = 256, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#f6ead2'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#9a6636'; ctx.fillRect(0, 0, W, 12); ctx.fillRect(0, H - 12, W, 12); ctx.fillRect(0, 0, 12, H); ctx.fillRect(W - 12, 0, 12, H);
  ctx.strokeStyle = 'rgba(122,74,34,0.55)'; ctx.lineWidth = 3;
  rrect(ctx, 20, 20, W - 40, H - 40, 10); ctx.stroke();
  // croissant icon
  ctx.save(); ctx.translate(W / 2, 102);
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.46;
    const cx = Math.sin(a) * 40, cy = -Math.cos(a) * 26 + 16;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillStyle = ['#c5843f', '#d99955', '#e2a765', '#d99955', '#c5843f'][k + 2];
    ctx.strokeStyle = '#8a5526'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, k === 0 ? 20 : 17, k === 0 ? 17 : 14, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  ctx.textAlign = 'center'; ctx.fillStyle = '#7a4a22';
  ctx.font = 'bold 36px Georgia, "Times New Roman", serif';
  ctx.fillText('BAKERY', W / 2, 202);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = 'rgba(122,74,34,0.85)';
  ctx.fillText('· FRESH DAILY ·', W / 2, 226);
  return c;
}

function texPlaque() {
  const W = 512, H = 96, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e9c581'); g.addColorStop(0.35, '#cfa25b'); g.addColorStop(0.6, '#b98a48'); g.addColorStop(1, '#d9b26c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(70,45,15,0.65)'; ctx.lineWidth = 4; ctx.strokeRect(7, 7, W - 14, H - 14);
  // rivets
  for (const [x, y] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) {
    ctx.fillStyle = '#8a6229'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.7)'; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 1.8, 0, 7); ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = `bold 40px ${CJK}`;
  ctx.fillStyle = 'rgba(255,240,205,0.55)'; ctx.fillText('风车面包坊', W / 2 + 1.5, 50);
  ctx.fillStyle = '#4a3113'; ctx.fillText('风车面包坊', W / 2, 48);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = 'rgba(60,40,15,0.85)';
  ctx.fillText('W I N D M I L L   B A K E R Y  ·  M I N I A T U R E  D I O R A M A', W / 2, 76);
  return c;
}

function texRadial(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)', size = 128) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, mid); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return c;
}

function texSmoke() {
  const S = 128, c = makeCanvas(S, S), ctx = c.getContext('2d');
  const rng = mulberry32(9);
  const g = ctx.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  for (let i = 0; i < 9; i++) {
    const a = rng() * 7, r = rng() * 18;
    ctx.beginPath(); ctx.arc(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, 22 + rng() * 16, 0, 7); ctx.fill();
  }
  return c;
}

/* ------------------------------------------------------------------ */
/* Materials                                                            */
/* ------------------------------------------------------------------ */
export function createMaterials() {
  const M = {};
  const T = (canvas, opts) => canvasTex(canvas, opts);
  const std = (o) => new THREE.MeshStandardMaterial(o);

  const plasterCanvas = texPlaster();
  M.plaster = std({ map: T(plasterCanvas, { repeat: [2.4, 2.0] }), roughness: 0.95, metalness: 0 });
  M.plasterPlain = std({ color: 0xf1e5cd, roughness: 0.95, metalness: 0 });
  M.stone = std({ map: T(plasterCanvas, { repeat: [1.6, 1.6] }), color: 0xbfb6a6, roughness: 0.95 });
  M.stoneDark = std({ map: T(plasterCanvas, { repeat: [1.4, 1.4] }), color: 0x8e877c, roughness: 0.95 });

  const brickCanvas = texBrick();
  M.brick = std({ map: T(brickCanvas, { repeat: [2.0, 1.5] }), roughness: 0.93 });
  M.brickDark = std({ map: T(brickCanvas, { repeat: [2.0, 1.5] }), color: 0xb0978c, roughness: 0.93 });
  M.brickTower = std({ map: T(brickCanvas, { repeat: [5.0, 1.6] }), roughness: 0.93 });
  M.brickBase = std({ map: T(brickCanvas, { repeat: [5.0, 0.5] }), roughness: 0.93 });
  M.chimneyBrick = std({ map: T(brickCanvas, { repeat: [0.7, 1.1] }), roughness: 0.93 });

  M.roofTile = std({ map: T(texRoofTiles(), { repeat: [3.2, 2.2] }), roughness: 0.88 });
  M.roofRidge = std({ color: 0xa44f30, roughness: 0.88 });
  M.slate = std({ map: T(texShingles(), { repeat: [3, 2] }), roughness: 0.86 });
  M.cobble = std({ map: T(texCobble(), { repeat: [0.42, 0.42] }), roughness: 0.95 });
  M.cobbleSide = std({ color: 0x6f685e, roughness: 0.95 });
  M.grass = std({ map: T(texGrass(), { repeat: [0.25, 0.25] }), roughness: 1.0 });
  M.soil = std({ map: T(texSoil(), { repeat: [0.3, 0.6] }), roughness: 1.0 });
  M.soilDark = std({ color: 0x3c2f24, roughness: 1.0 });

  // wood family
  M.plinth = std({ map: T(texPlanks(101, ['#4c3120', '#412918', '#553825', '#3c2515'], 5, false), { repeat: [2, 1] }), roughness: 0.72 });
  M.plinthEdge = std({ color: 0x2c1b10, roughness: 0.8 });
  M.woodDark = std({ map: T(texGrain(111, '#5d3d25', '#2c1a0c', '#8a6038'), { repeat: [1.5, 1.5] }), roughness: 0.85 });
  M.woodTrim = std({ map: T(texGrain(112, '#412a18', '#1f1208', '#6b4a2c'), { repeat: [1.5, 1.5] }), roughness: 0.85 });
  M.woodMid = std({ map: T(texGrain(113, '#8c5c33', '#4a2c14', '#c08a52'), { repeat: [1.5, 1.5] }), roughness: 0.82 });
  M.woodWarm = std({ map: T(texPlanks(114, ['#a97643', '#9c6a3a', '#b5814d'], 4, true), { repeat: [1, 1] }), roughness: 0.8 });
  M.woodDeck = std({ map: T(texPlanks(115, ['#b07c48', '#a4713f', '#bd8953', '#9a6839'], 6, true), { repeat: [2, 2] }), roughness: 0.85 });
  M.woodCrate = std({ map: T(texPlanks(116, ['#b98a55', '#ad7d49', '#c49560'], 4, false), { repeat: [1, 1] }), roughness: 0.85 });
  M.doorGreen = std({ map: T(texPlanks(117, ['#4f7a63', '#45705a', '#58846c'], 4, true), { repeat: [1, 1] }), roughness: 0.78 });
  M.shutterGreen = std({ color: 0x5e8568, roughness: 0.8 });
  M.doorRed = std({ map: T(texPlanks(118, ['#8f3c2e', '#833427', '#9a4435'], 4, true), { repeat: [1, 1] }), roughness: 0.8 });

  // metal / misc
  M.iron = std({ color: 0x2c3036, roughness: 0.5, metalness: 0.55 });
  M.ironDark = std({ color: 0x3a3d42, roughness: 0.6, metalness: 0.4 });
  M.brass = std({ color: 0xcfa158, roughness: 0.32, metalness: 0.8 });
  M.copper = std({ color: 0xc27c4c, roughness: 0.4, metalness: 0.7 });
  M.silver = std({ color: 0xd7d2c6, roughness: 0.35, metalness: 0.65 });
  M.terracotta = std({ color: 0xc06a45, roughness: 0.9 });
  M.plateWhite = std({ color: 0xf8f2e6, roughness: 0.55 });
  M.coffee = std({ color: 0x3a2114, roughness: 0.4 });
  M.glassClear = std({ color: 0xbfe2e6, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.45 });
  M.paperBag = std({ color: 0xd9b98a, roughness: 0.95 });
  M.grassLine = std({ color: 0x2f4724, roughness: 1 });

  // breads
  M.breadCrust = std({ color: 0xa9632a, roughness: 0.75 });
  M.breadMid = std({ color: 0xd08f4a, roughness: 0.72 });
  M.breadLight = std({ color: 0xecc07f, roughness: 0.78 });
  M.breadDark = std({ color: 0x7a4420, roughness: 0.8 });

  M.fenceWhite = std({ color: 0xf3eee0, roughness: 0.88 });
  M.bird = std({ color: 0xf7f3ea, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x8d97a8, emissiveIntensity: 0.7 });
  M.birdDark = std({ color: 0x556274, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x303a4a, emissiveIntensity: 0.7 });
  M.clothCream = std({ color: 0xf4e8cf, roughness: 0.95, side: THREE.DoubleSide });
  M.clothWhite = std({ color: 0xfdf8ee, roughness: 0.95, side: THREE.DoubleSide });
  M.cushion = std({ color: 0xe7d2ae, roughness: 0.95 });
  M.awning = std({ map: T(texStripes('#c2463b', '#f6ecd8', 12), { repeat: [1, 1] }), roughness: 0.9, side: THREE.DoubleSide });
  M.awningValanceA = std({ color: 0xc2463b, roughness: 0.9, side: THREE.DoubleSide });
  M.awningValanceB = std({ color: 0xf6ecd8, roughness: 0.9, side: THREE.DoubleSide });
  M.parasol = std({ map: T(texStripes('#c2463b', '#f6ecd8', 8), { repeat: [1, 1] }), roughness: 0.9, side: THREE.DoubleSide });
  M.buntingA = std({ color: 0xd8554a, roughness: 0.9, side: THREE.DoubleSide });
  M.buntingB = std({ color: 0xf3c24f, roughness: 0.9, side: THREE.DoubleSide });
  M.buntingC = std({ color: 0x4f8f9e, roughness: 0.9, side: THREE.DoubleSide });
  M.buntingD = std({ color: 0xf5ead6, roughness: 0.9, side: THREE.DoubleSide });

  // foliage
  M.leafA = std({ color: 0x5c8a47, roughness: 0.95 });
  M.leafB = std({ color: 0x6f9d54, roughness: 0.95 });
  M.leafC = std({ color: 0x86b062, roughness: 0.95 });
  M.leafD = std({ color: 0x4d7a3e, roughness: 0.95 });
  M.pineA = std({ color: 0x3f6e55, roughness: 0.95 });
  M.pineB = std({ color: 0x355f4a, roughness: 0.95 });
  M.trunk = std({ map: T(texGrain(120, '#7a5638', '#3d2713', '#a67e56'), { repeat: [1, 2] }), roughness: 0.95 });
  M.rock = std({ map: T(plasterCanvas, { repeat: [1.2, 1.2] }), color: 0x8f8b84, roughness: 0.97 });
  M.rockDark = std({ map: T(plasterCanvas, { repeat: [1.2, 1.2] }), color: 0x716d66, roughness: 0.97 });
  M.bushGreen = std({ color: 0x527f42, roughness: 0.97 });
  M.reeds = std({ color: 0x6f8f45, roughness: 0.95 });
  M.cattail = std({ color: 0x5a3a22, roughness: 0.95 });
  M.lily = std({ color: 0x4f8a4b, roughness: 0.8, side: THREE.DoubleSide });
  M.lotus = std({ color: 0xf4a7c0, roughness: 0.7 });
  M.lotusCore = std({ color: 0xffd75e, roughness: 0.7 });

  // animals
  M.catFur = std({ color: 0xe08a3c, roughness: 0.92 });
  M.catCream = std({ color: 0xf6e2c3, roughness: 0.92 });
  M.catDark = std({ color: 0x3b2a1f, roughness: 0.8 });
  M.duckBody = std({ color: 0xfbf4e2, roughness: 0.85 });
  M.duckBeak = std({ color: 0xf29a34, roughness: 0.7 });
  M.dark = std({ color: 0x1d1c20, roughness: 0.6 });
  M.butterflyA = std({ color: 0xf08a3a, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x3a1a04, emissiveIntensity: 0.3 });
  M.butterflyB = std({ color: 0x6fb7e8, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x061a30, emissiveIntensity: 0.3 });

  /* ---- glowing materials (emissive intensity driven by time of day) ---- */
  const winCanvas = texWindowWarm();
  const winTex = T(winCanvas, { wrap: false });
  M.glassWarm = std({
    map: winTex, emissiveMap: winTex, emissive: 0xffffff, emissiveIntensity: 0.5,
    color: 0x9c9c9c, roughness: 0.55,
  });
  M.glassWarm.userData.glowK = 0.9;

  const shopCanvas = texShopWindow();
  const shopTex = T(shopCanvas, { wrap: false });
  M.shopGlass = std({
    map: shopTex, emissiveMap: shopTex, emissive: 0xffffff, emissiveIntensity: 0.5,
    color: 0x9c9c9c, roughness: 0.5,
  });
  M.shopGlass.userData.glowK = 0.82;

  M.lampGlass = std({ color: 0xffe9c2, emissive: 0xffb35c, emissiveIntensity: 0.5, roughness: 0.35 });
  M.lampGlass.userData.glowK = 1.5;
  M.bulb = std({ color: 0xfff0d2, emissive: 0xffc271, emissiveIntensity: 0.5, roughness: 0.4 });
  M.bulb.userData.glowK = 1.8;
  M.ovenGlow = std({ color: 0x552200, emissive: 0xff7a1e, emissiveIntensity: 0.8, roughness: 0.6 });
  M.ovenGlow.userData.glowK = 1.25;

  // emissive intensity = preset.emissive * glowK, resolved at runtime
  M._glowList = [M.glassWarm, M.shopGlass, M.lampGlass, M.bulb, M.ovenGlow];

  /* ---- textured sign faces ---- */
  M.signFace = std({
    map: T(texHangSign(), { wrap: false }), roughness: 0.8, side: THREE.DoubleSide,
    emissive: 0xffffff, emissiveMap: T(texHangSign(), { wrap: false }), emissiveIntensity: 0.12,
  });
  M.chalkFace = std({ map: T(texChalkMenu(), { wrap: false }), roughness: 0.95 });
  M.plaque = std({
    map: T(texPlaque(), { wrap: false }), roughness: 0.35, metalness: 0.55,
    emissive: 0xffffff, emissiveMap: T(texPlaque(), { wrap: false }), emissiveIntensity: 0.06,
  });

  /* ---- clouds ---- */
  M.cloud = std({ color: 0xffffff, roughness: 1.0, emissive: 0x3f5470, emissiveIntensity: 1.0 });

  return M;
}
