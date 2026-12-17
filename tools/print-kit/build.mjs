// Build the printable kit from the JSCAD model.
//   - boolean CSG solids (model.mjs) → per-part binary STL in print/stl/
//   - assembly.json for the preview page
//   - kit.json manifest
//   - windmill-bakery-kit.3mf (all parts laid out on one plate, separate objects)
// usage: node tools/print-kit/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { PARTS, assemblyFor, L } from './model.mjs';

const require = createRequire(import.meta.url);
const J = require('@jscad/modeling');
const stlSerializer = require('@jscad/stl-serializer');
const threeMF = require('@jscad/3mf-serializer');
const { measurements, transforms, colors } = J;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'print');
const STL_DIR = path.join(OUT, 'stl');
fs.mkdirSync(STL_DIR, { recursive: true });

const t0 = Date.now();
const asm = assemblyFor();
const rows = [];
const built = []; // { key, geom, row }

let totalTris = 0;
let bad = 0;

PARTS.forEach((p, i) => {
  const t = Date.now();
  let geom = p.build();
  const bb0 = measurements.measureBoundingBox(geom);
  geom = transforms.translate([0, 0, -bb0[0][2]], geom); // sit exactly on the bed
  const bb = measurements.measureBoundingBox(geom);
  const sx = bb[1][0] - bb[0][0], sy = bb[1][1] - bb[0][1], sz = bb[1][2] - bb[0][2];
  let vol = 0;
  try { vol = measurements.measureVolume(geom); } catch (e) { vol = NaN; }
  const buffers = stlSerializer.serialize({ binary: true }, [geom]);
  const buf = Buffer.concat(buffers.map((b) => Buffer.from(b)));
  const tris = buf.readUInt32LE(80);
  const idx = String(i + 1).padStart(2, '0');
  const file = `${idx}_${p.key}.stl`;
  fs.writeFileSync(path.join(STL_DIR, file), buf);
  totalTris += tris * p.qty;
  const fits = sx <= 180 && sy <= 180 && sz <= 180;
  if (!fits || !(vol > 0) || !Number.isFinite(vol)) bad++;
  const row = {
    index: idx, key: p.key, file, title: p.title, qty: p.qty, paint: p.paint, plate: p.plate, note: p.note,
    size: [+sx.toFixed(1), +sy.toFixed(1), +sz.toFixed(1)],
    volumeCm3: +(vol / 1000).toFixed(1),
    triangles: tris,
    fits,
  };
  rows.push(row);
  built.push({ geom, row, p });
  console.log(
    `${file.padEnd(18)} ×${p.qty}  ${sx.toFixed(1).padStart(5)}×${sy.toFixed(1).padStart(5)}×${sz.toFixed(1).padStart(5)} mm` +
    `  ${(vol / 1000).toFixed(1).padStart(6)} cm³  ${String(tris).padStart(6)} tris  ${String(Date.now() - t).padStart(5)} ms` +
    `${fits && vol > 0 ? '' : '   !!! CHECK !!!'}`,
  );
});

/* ---- assembly.json for print/preview.html ---- */
const asmOut = {
  units: 'mm',
  note: 'matrices are column-major 4x4 in Z-up diorama coordinates; STL files are in print orientation',
  parts: rows.map((r) => ({
    key: r.key, file: r.file, title: r.title, qty: r.qty, paint: r.paint, plate: r.plate,
    matrices: asm[r.key] || [],
  })),
};
fs.writeFileSync(path.join(OUT, 'assembly.json'), JSON.stringify(asmOut, null, 1));

/* ---- kit.json manifest ---- */
const manifest = {
  title: '风车面包坊 · 3D 打印套件（单色 / Bambu Lab A1 mini）',
  generator: 'JSCAD v2 CSG (@jscad/modeling) — real boolean solids, watertight STL',
  scale: '1 three.js unit = 10 mm',
  buildVolume: '180 × 180 × 180 mm',
  baseSize: '162 × 162 mm',
  nozzle: '0.4 mm',
  layer: '0.16 – 0.20 mm',
  filament: 'PLA / PETG（单色，后续涂装）；建议 3 圈壁 + 15% 螺旋或闪电填充',
  partsTotal: rows.reduce((a, r) => a + r.qty, 0),
  files: rows.length,
  trianglesTotal: totalTris,
  warnings: bad,
  parts: rows,
};
fs.writeFileSync(path.join(OUT, 'kit.json'), JSON.stringify(manifest, null, 2));

/* ---- 3MF files: one per suggested A1 mini plate (180×180), separate objects ---- */
const PLATE_NAMES = { 1: 'plate1_base', 2: 'plate2_windmill_cafe', 3: 'plate3_garden' };
try {
  for (const plate of [1, 2, 3]) {
    const GAP = 4.5, LIMIT = 172;
    let x = 4, y = 4, shelfH = 0;
    const queue = [];
    const items = built.filter((b) => b.p.row === undefined && b.row.plate === plate)
      .sort((a, b) => (b.row.size[1] * b.row.size[0]) - (a.row.size[1] * a.row.size[0]));
    for (const b of items) for (let q = 0; q < b.row.qty; q++) queue.push(b);
    const geoms = [];
    for (const b of queue) {
      const [sx, sy] = b.row.size;
      if (x + sx > 4 + LIMIT) { x = 4; y += shelfH + GAP; shelfH = 0; }
      const bb = measurements.measureBoundingBox(b.geom);
      const placed = transforms.translate([x - bb[0][0], y - bb[0][1], 0], b.geom);
      const col = hexToRgb(b.row.paint);
      geoms.push(colors.colorize([col[0] / 255, col[1] / 255, col[2] / 255, 1], placed));
      x += sx + GAP;
      shelfH = Math.max(shelfH, sy);
    }
    const height = y + shelfH + 4;
    const name = `${PLATE_NAMES[plate]}.3mf`;
    const buffers = threeMF.serialize({ unit: 'millimeter' }, geoms);
    const zbuf = Buffer.concat((Array.isArray(buffers) ? buffers : [buffers]).map((b) => Buffer.from(b)));
    fs.writeFileSync(path.join(OUT, name), zbuf);
    console.log(`${name}: ${geoms.length} objects, ${(4 + LIMIT + 4)} × ${height.toFixed(0)} mm, ${(zbuf.length / 1024).toFixed(0)} KB ${height <= 181 ? 'OK' : '!!! TOO TALL !!!'}`);
    if (height > 181) bad++;
  }
} catch (e) {
  console.log('3MF export skipped:', e.stack || e.message);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

console.log(`\nSTL → ${STL_DIR}`);
console.log(`${rows.length} files, ${manifest.partsTotal} pcs, ${totalTris} triangles (incl. copies), warnings: ${bad}, time ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (bad) process.exit(1);
