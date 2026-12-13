/*
 * Gerçek dünya haritası verisini üretir.
 * Çıktı: www/world-data.js, www/flags-data.js
 * Kaynaklar: world-atlas (Natural Earth, kamu malı), world-countries (ODbL), flag-icons (MIT)
 * Kullanım:  npm install --no-save world-atlas@2 topojson-client world-countries flag-icons && node tools/build-world.js
 * (bayrak verisi için Playwright + Chromium gerekir)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const topo = require('topojson-client');
const atlas = require('world-atlas/countries-110m.json');
const WC = require('world-countries');

const W = 1600, LON0 = -170, LAT_TOP = 83, LAT_BOT = -56;
const millerY = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (lat * Math.PI) / 180));
const Y0 = millerY(LAT_TOP), Y1 = millerY(LAT_BOT);
const H = Math.round((W * (Y0 - Y1)) / (2 * Math.PI));
const projX = (lon) => ((((lon - LON0) % 360) + 360) % 360) / 360 * W;
const projY = (lat) => ((Y0 - millerY(Math.max(LAT_BOT - 5, Math.min(LAT_TOP + 5, lat)))) / (Y0 - Y1)) * H;

// Başkent koordinatları [enlem, boylam]
const CAPS = {
  TR: [39.93, 32.86], US: [38.9, -77.04], CA: [45.42, -75.7], MX: [19.43, -99.13], BR: [-15.79, -47.88], AR: [-34.6, -58.38], CL: [-33.45, -70.67], PE: [-12.05, -77.04], CO: [4.71, -74.07], VE: [10.48, -66.9],
  EC: [-0.18, -78.47], BO: [-16.5, -68.15], PY: [-25.26, -57.58], UY: [-34.9, -56.16], CU: [23.11, -82.37], GB: [51.5, -0.12], FR: [48.86, 2.35], DE: [52.52, 13.4], ES: [40.42, -3.7], PT: [38.72, -9.14],
  IT: [41.9, 12.5], NL: [52.37, 4.9], BE: [50.85, 4.35], CH: [46.95, 7.45], AT: [48.21, 16.37], PL: [52.23, 21.01], CZ: [50.08, 14.44], SK: [48.15, 17.11], HU: [47.5, 19.04], RO: [44.43, 26.1],
  BG: [42.7, 23.32], GR: [37.98, 23.73], RS: [44.79, 20.45], HR: [45.81, 15.98], BA: [43.86, 18.41], AL: [41.33, 19.82], MK: [42.0, 21.43], UA: [50.45, 30.52], BY: [53.9, 27.56], RU: [55.75, 37.62],
  SE: [59.33, 18.07], NO: [59.91, 10.75], FI: [60.17, 24.94], DK: [55.68, 12.57], IE: [53.35, -6.26], IS: [64.15, -21.94], EE: [59.44, 24.75], LV: [56.95, 24.11], LT: [54.69, 25.28], MD: [47.01, 28.86],
  GE: [41.72, 44.79], AM: [40.18, 44.51], AZ: [40.41, 49.87], KZ: [51.17, 71.45], UZ: [41.3, 69.24], TM: [37.95, 58.38], KG: [42.87, 74.59], TJ: [38.56, 68.79], AF: [34.53, 69.17], PK: [33.69, 73.06],
  IN: [28.61, 77.21], CN: [39.9, 116.4], MN: [47.92, 106.92], JP: [35.68, 139.69], KR: [37.57, 126.98], KP: [39.04, 125.76], TW: [25.03, 121.57], VN: [21.03, 105.85], TH: [13.75, 100.5], MM: [19.76, 96.08],
  ID: [-6.21, 106.85], MY: [3.14, 101.69], PH: [14.6, 120.98], BD: [23.81, 90.41], NP: [27.72, 85.32], LK: [6.93, 79.86], IR: [35.69, 51.39], IQ: [33.31, 44.36], SY: [33.51, 36.28], SA: [24.71, 46.68],
  YE: [15.37, 44.19], OM: [23.59, 58.41], AE: [24.45, 54.38], JO: [31.95, 35.93], IL: [31.77, 35.21], LB: [33.89, 35.5], EG: [30.04, 31.24], LY: [32.89, 13.19], TN: [36.81, 10.18], DZ: [36.75, 3.06],
  MA: [34.02, -6.83], SD: [15.5, 32.56], SS: [4.85, 31.58], ET: [9.03, 38.74], SO: [2.05, 45.32], KE: [-1.29, 36.82], TZ: [-6.16, 35.75], UG: [0.35, 32.58], NG: [9.08, 7.4], GH: [5.6, -0.19],
  CI: [6.83, -5.29], SN: [14.72, -17.47], ML: [12.64, -8.0], NE: [13.51, 2.11], TD: [12.13, 15.06], CM: [3.85, 11.5], CD: [-4.32, 15.31], CG: [-4.27, 15.28], AO: [-8.84, 13.23], ZA: [-25.75, 28.19],
  NA: [-22.56, 17.08], BW: [-24.65, 25.91], ZW: [-17.83, 31.05], ZM: [-15.39, 28.32], MZ: [-25.97, 32.57], MG: [-18.88, 47.51], AU: [-35.28, 149.13], NZ: [-41.29, 174.78], PG: [-9.44, 147.18], MR: [18.07, -15.96],
};
const MERGE = { 'N. Cyprus': 'CY', 'Somaliland': 'SO' };
const SPECIAL = { 'Kosovo': { a2: 'XK', name: 'Kosova' } };
const DROP = new Set(['010', '260']); // Antarktika, Fr. Güney Toprakları

const byNum = new Map(WC.map((c) => [String(c.ccn3).padStart(3, '0'), c]));
const byA2 = new Map(WC.map((c) => [c.cca2, c]));
const feats = topo.feature(atlas, atlas.objects.countries).features;
const countries = []; const idxOf = new Map();
const polysOf = [];
for (const f of feats) {
  if (DROP.has(f.id)) continue;
  const nm = f.properties.name;
  let a2, name;
  if (MERGE[nm]) { a2 = MERGE[nm]; }
  else if (SPECIAL[nm]) { a2 = SPECIAL[nm].a2; name = SPECIAL[nm].name; }
  else { const c = byNum.get(f.id); if (!c) { console.warn('eşleşmedi:', f.id, nm); continue; } a2 = c.cca2; }
  if (!idxOf.has(a2)) {
    const c = byA2.get(a2);
    name = name || (c && c.translations.tur && c.translations.tur.common) || (c && c.name.common) || nm;
    name = name.charAt(0).toLocaleUpperCase('tr-TR') + name.slice(1);
    if (a2 === 'TR') name = 'Türkiye';
    const cap = CAPS[a2] || (c ? c.latlng : [0, 0]);
    idxOf.set(a2, countries.length);
    countries.push({ a2, name, capName: (c && c.capital && c.capital[0]) || name, cap: [Math.round(projX(cap[1])), Math.round(projY(cap[0]))] });
    polysOf.push([]);
  }
  const g = f.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const poly of polys) polysOf[idxOf.get(a2)].push(poly);
}

// tarama çizgisiyle doldurma (dikiş yerini aşan halkalar için kaydırmalı)
const grid = new Uint8Array(W * H);
function fillPoly(rings, val) {
  const pr = rings.map((ring) => {
    const out = []; let prev = null;
    for (const [lon, lat] of ring) {
      let x = projX(lon); const y = projY(lat);
      if (prev != null) { while (x - prev > W / 2) x -= W; while (prev - x > W / 2) x += W; }
      out.push([x, y]); prev = x;
    }
    return out;
  });
  let minY = Infinity, maxY = -Infinity, minX = Infinity;
  for (const r of pr) for (const [x, y] of r) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); }
  for (const shift of [-W, 0, W]) {
    for (let row = Math.max(0, Math.floor(minY)); row <= Math.min(H - 1, Math.ceil(maxY)); row++) {
      const yc = row + 0.5, xs = [];
      for (const r of pr) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [x1, y1] = r[i], [x2, y2] = r[j];
        if ((y1 > yc) !== (y2 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1) + shift);
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.round(xs[k])), b = Math.min(W - 1, Math.round(xs[k + 1]) - 1);
        for (let x = a; x <= b; x++) grid[row * W + x] = val;
      }
    }
  }
}
// büyükten küçüğe çiz: küçük ülkeler (ör. Lesotho) üste gelsin
const order = countries.map((_, i) => i).sort((a, b) => polysOf[b].length - polysOf[a].length);
for (const i of order) for (const poly of polysOf[i]) fillPoly(poly, i + 1);

// görünmeyecek kadar küçük ülkeleri ele (ör. 1-2 hücre)
const cnt = new Int32Array(countries.length + 1);
for (let i = 0; i < grid.length; i++) cnt[grid[i]]++;
const keep = countries.map((c, i) => cnt[i + 1] >= 6);
const remap = new Int32Array(countries.length + 1); let k2 = 0;
const finalC = [];
countries.forEach((c, i) => { if (keep[i]) { remap[i + 1] = ++k2; finalC.push(c); } });
for (let i = 0; i < grid.length; i++) grid[i] = remap[grid[i]];

// RLE
const rle = []; let cur = grid[0], run = 0;
for (let i = 0; i < grid.length; i++) { if (grid[i] === cur) run++; else { rle.push(cur, run); cur = grid[i]; run = 1; } }
rle.push(cur, run);

const out = {
  w: W, h: H,
  c: finalC.map((c) => [c.name, c.a2, c.cap[0], c.cap[1], c.capName]),
  rle,
};
const dst = path.join(__dirname, '..', 'www', 'world-data.js');
fs.writeFileSync(dst, '/* Natural Earth 1:110m (kamu malı) verisinden üretildi — tools/build-world.js */\nwindow.WORLD=' + JSON.stringify(out) + ';\n');
console.log('ülke:', finalC.length, 'ızgara:', W + 'x' + H, 'rle:', rle.length, 'boyut:', fs.statSync(dst).size);

// bayrak sprite'ı
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.warn('playwright yok, bayraklar atlandı'); return; }
  const FW = 48, FH = 32, COLS = 16;
  const dir = path.dirname(require.resolve('flag-icons/package.json')) + '/flags/4x3/';
  const svgs = finalC.map((c) => { const f = dir + c.a2.toLowerCase() + '.svg'; return fs.existsSync(f) ? 'data:image/svg+xml;base64,' + fs.readFileSync(f).toString('base64') : null; });
  const b = await chromium.launch(); const pg = await b.newPage();
  const data = await pg.evaluate(async ({ svgs, FW, FH, COLS }) => {
    const rows = Math.ceil(svgs.length / COLS);
    const cv = document.createElement('canvas'); cv.width = FW * COLS; cv.height = FH * rows;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < svgs.length; i++) {
      if (!svgs[i]) continue;
      const im = new Image(); im.src = svgs[i]; await im.decode().catch(() => { });
      ctx.drawImage(im, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH);
    }
    return cv.toDataURL('image/png');
  }, { svgs, FW, FH, COLS });
  fs.writeFileSync(path.join(__dirname, '..', 'www', 'flags-data.js'), '/* flag-icons (MIT) bayraklarından üretildi — tools/build-world.js */\nwindow.FLAGS_PNG=' + JSON.stringify(data) + ';\n');
  // yüksek çözünürlüklü atlas (harita boyaması için): 4096x2048, 16 sütun, 256x186 hücre
  const hi = await pg.evaluate(async ({ svgs }) => {
    const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 2048;
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 4096, 2048);
    for (let i = 0; i < svgs.length; i++) {
      if (!svgs[i]) continue;
      const im = new Image(); im.src = svgs[i]; await im.decode().catch(() => { });
      ctx.drawImage(im, (i % 16) * 256, Math.floor(i / 16) * 186, 256, 186);
    }
    return cv.toDataURL('image/webp', 0.9);
  }, { svgs });
  fs.writeFileSync(path.join(__dirname, '..', 'www', 'flags-hi.js'), '/* flag-icons (MIT) bayraklarından üretildi — yüksek çözünürlük (4096x2048, 256x186 hücre) */\nwindow.FLAGS_HI=' + JSON.stringify(hi) + ';\n');
  console.log('flags-data.js yazıldı, eksik bayrak:', finalC.filter((c, i) => !svgs[i]).map((c) => c.a2).join(',') || 'yok');
  await b.close();
})();
