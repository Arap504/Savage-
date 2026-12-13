/* Savage Front — Modern Savaş Stratejisi
 * Tek dosyalık, bağımlılıksız HTML5 canvas oyunu.
 * Performans: harita bir kez ofscreen canvas'a çizilir, yalnızca değişen bölgeler
 * yeniden boyanır; birlikler/efektler nesne havuzlarında tutulur; oyun durunca çizim de durur.
 */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  let MW = 900, MH = 560, NC = MW * MH;
  const PEACE = 0, WAR = 1, ALLY = 2;
  const ARMY_SPEED = 36, AIR_RANGE = 240, AIR_SPEED = 150, MISSILE_SPEED = 280;
  const MISSILE_COST = 600, MISSILE_CD = 45;
  const SAVE_KEY = 'savagefront_save_v1', SET_KEY = 'savagefront_settings_v1';
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const UNITS = [
    { key: 'inf', name: 'Piyade', icon: '🪖', cost: 10, atk: 1, def: 1.6, up: 0.04 },
    { key: 'tank', name: 'Tank', icon: '🛡️', cost: 40, atk: 3.5, def: 2.5, up: 0.15 },
    { key: 'plane', name: 'Uçak', icon: '✈️', cost: 60, atk: 2.5, def: 1, up: 0.25 },
  ];
  const DIFF = {
    easy: { ai: 0.8, aggr: 0.75, name: 'Kolay' },
    normal: { ai: 1, aggr: 1, name: 'Normal' },
    hard: { ai: 1.3, aggr: 1.3, name: 'Zor' },
  };
  const SIZES = { small: { n: 70, name: 'Küçük' }, medium: { n: 110, name: 'Orta' }, large: { n: 160, name: 'Büyük' } };

  const THEMES = {
    klasik: { name: 'Klasik Harita', deep: [18, 52, 96], shallow: [52, 118, 176], coast: [20, 30, 40], neutral: [176, 170, 152], s: 0.55, l: 0.56, natBorder: [22, 22, 28], provDark: 0.8, badge: 'rgba(10,15,25,.75)', text: '#ffffff', link: 'rgba(255,255,255,.35)', tex: 0.22 },
    gece: { name: 'Gece Operasyonu', deep: [3, 7, 16], shallow: [12, 26, 48], coast: [90, 140, 210], neutral: [58, 62, 72], s: 0.6, l: 0.36, natBorder: [150, 200, 255], provDark: 0.72, badge: 'rgba(0,0,0,.82)', text: '#cfe3ff', link: 'rgba(120,170,255,.45)', tex: 0.18 },
    col: { name: 'Çöl Fırtınası', deep: [62, 104, 116], shallow: [108, 160, 160], coast: [92, 60, 28], neutral: [216, 192, 142], s: 0.45, l: 0.55, natBorder: [72, 42, 18], provDark: 0.82, badge: 'rgba(60,35,15,.8)', text: '#fff4df', link: 'rgba(90,60,30,.55)', tex: 0.3 },
    kutup: { name: 'Kutup Cephesi', deep: [112, 152, 196], shallow: [176, 208, 234], coast: [62, 84, 108], neutral: [236, 240, 246], s: 0.45, l: 0.7, natBorder: [36, 56, 88], provDark: 0.85, badge: 'rgba(30,50,80,.78)', text: '#ffffff', link: 'rgba(40,60,90,.5)', tex: 0.15 },
    kamuflaj: { name: 'Kamuflaj', deep: [32, 46, 38], shallow: [58, 76, 62], coast: [18, 24, 16], neutral: [122, 120, 92], s: 0.34, l: 0.42, natBorder: [14, 18, 10], provDark: 0.8, badge: 'rgba(20,26,16,.82)', text: '#e6e9c8', link: 'rgba(230,233,200,.35)', tex: 0.38 },
    radar: { name: 'Radar', deep: [0, 12, 5], shallow: [0, 30, 12], coast: [60, 255, 120], neutral: [8, 44, 20], s: 0.85, l: 0.28, hue: 135, natBorder: [120, 255, 160], provDark: 0.7, badge: 'rgba(0,20,8,.86)', text: '#7dffa8', link: 'rgba(80,255,140,.45)', tex: 0.1, grid: true, sweep: true },
  };

  // ---------- yardımcılar ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function hsl(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 0.5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  const css = (c, a) => (a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  function fmt(n) {
    n = Math.floor(n); const s = n < 0 ? '-' : ''; n = Math.abs(n);
    if (n >= 1e6) return s + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e4) return s + (n / 1e3).toFixed(1) + 'K';
    return s + n;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function shuffle(a, r = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  };

  function makeNoise(rand) {
    const perm = new Uint8Array(512), val = new Float32Array(256);
    for (let i = 0; i < 256; i++) { perm[i] = i; val[i] = rand(); }
    for (let i = 255; i > 0; i--) { const j = (rand() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
    function n2(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const a = val[perm[perm[X] + Y]], b = val[perm[perm[X + 1] + Y]], c = val[perm[perm[X] + Y + 1]], d = val[perm[perm[X + 1] + Y + 1]];
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    return function (x, y, oct) {
      let s = 0, amp = 1, f = 1, nrm = 0;
      for (let i = 0; i < oct; i++) { s += n2(x * f + i * 17.3, y * f + i * 9.1) * amp; nrm += amp; amp *= 0.5; f *= 2.03; }
      return s / nrm;
    };
  }

  // ---------- isimler ----------
  const SYL = ['val', 'dor', 'kre', 'sto', 'mar', 'zen', 'tar', 'bel', 'gor', 'ost', 'lun', 'dra', 'vik', 'sar', 'nov', 'ka', 'tel', 'men', 'ar', 'is', 'um', 'or', 'ven', 'bra', 'kal', 'ze', 'ri', 'to', 'fen', 'gal', 'mir', 'pa', 'ru', 'sel', 'ta', 'ur', 'yel', 'ha', 'do', 'ne', 'ser', 'kor', 'lin', 'av', 'em', 'tro'];
  const NSUF = ['ia', 'ya', 'stan', 'land', 'ova', 'eria', 'or', 'is', 'ar', 'ent', 'ana'];
  const GOV = ['Cumhuriyeti', 'Federasyonu', 'Krallığı', 'Birliği', 'İmparatorluğu', 'Konfederasyonu', 'Devleti', 'Halk Cumhuriyeti', 'Sultanlığı'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function mkName(r, used, suf) {
    for (let k = 0; k < 50; k++) {
      let s = SYL[(r() * SYL.length) | 0] + SYL[(r() * SYL.length) | 0];
      if (r() < 0.35) s += SYL[(r() * SYL.length) | 0];
      if (suf) s += NSUF[(r() * NSUF.length) | 0];
      s = cap(s);
      if (!used.has(s) && s.length <= 12) { used.add(s); return s; }
    }
    return 'Bölge' + used.size;
  }

  // ---------- harita üretimi ----------
  function labelComps(arr) {
    const lab = new Int32Array(NC).fill(-1), comps = [], q = new Int32Array(NC);
    for (let s = 0; s < NC; s++) {
      const v = arr[s]; if (!v || lab[s] !== -1) continue;
      const id = comps.length; let h = 0, t = 0; q[t++] = s; lab[s] = id;
      while (h < t) {
        const c = q[h++], x = c % MW;
        if (x > 0 && arr[c - 1] === v && lab[c - 1] === -1) { lab[c - 1] = id; q[t++] = c - 1; }
        if (x < MW - 1 && arr[c + 1] === v && lab[c + 1] === -1) { lab[c + 1] = id; q[t++] = c + 1; }
        if (c >= MW && arr[c - MW] === v && lab[c - MW] === -1) { lab[c - MW] = id; q[t++] = c - MW; }
        if (c < NC - MW && arr[c + MW] === v && lab[c + MW] === -1) { lab[c + MW] = id; q[t++] = c + MW; }
      }
      comps.push(q.slice(0, t));
    }
    return { lab, comps };
  }
  const DIRS8 = ['Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı', 'Kuzey', 'Kuzeydoğu'];
  const ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];

  function genMap(seed, sizeKey, world) {
    const WD = window.WORLD;
    if (!WD) world = false;
    MW = world ? WD.w : 900; MH = world ? WD.h : 560; NC = MW * MH;
    const rand = mulberry32(((seed * 2654435761) >>> 0) ^ 0x9e3779b9);
    const nz = makeNoise(rand), nzW = makeNoise(rand), nzC = makeNoise(rand);
    const target = world ? ({ small: 170, medium: 260, large: 380 }[sizeKey] || 260) : (SIZES[sizeKey] || SIZES.medium).n;
    const elev = new Float32Array(NC);
    const region = new Uint8Array(NC);
    const ox = rand() * 500, oy = rand() * 500;
    if (world) {
      let i = 0; const r = WD.rle;
      for (let k = 0; k < r.length; k += 2) { region.fill(r[k], i, i + r[k + 1]); i += r[k + 1]; }
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) elev[y * MW + x] = nz(x / 160 + ox, y / 160 + oy, 4);
    } else {
      for (let y = 0; y < MH; y++) {
        for (let x = 0; x < MW; x++) {
          const wx = x + (nzW(x / 140 + ox, y / 140, 2) - 0.5) * 110;
          const wy = y + (nzW(x / 140, y / 140 + oy, 2) - 0.5) * 110;
          let e = nz(wx / 250 + ox, wy / 250 + oy, 6);
          const dx = (x - MW / 2) / (MW / 2), dy = (y - MH / 2) / (MH / 2);
          e -= (dx * dx + dy * dy) * 0.14;
          const edge = Math.min(x, MW - 1 - x, y, MH - 1 - y);
          if (edge < 46) e -= (1 - edge / 46) * 0.4;
          elev[y * MW + x] = e;
        }
      }
    }
    const sample = [];
    for (let i = 0; i < NC; i += 31) sample.push(elev[i]);
    sample.sort((a, b) => a - b);
    const minE = sample[0], maxE = sample[sample.length - 1];
    const th = world ? 0 : sample[Math.floor(sample.length * 0.54)];
    const land = new Uint8Array(NC);
    if (world) { for (let i = 0; i < NC; i++) land[i] = region[i] ? 1 : 0; }
    else {
      for (let i = 0; i < NC; i++) land[i] = elev[i] > th ? 1 : 0;
      const wat = new Uint8Array(NC); for (let i = 0; i < NC; i++) wat[i] = land[i] ? 0 : 1;
      for (const c of labelComps(wat).comps) if (c.length < 260) for (const i of c) land[i] = 1;
      for (const c of labelComps(land).comps) if (c.length < 140) for (const i of c) land[i] = 0;
      for (let i = 0; i < NC; i++) region[i] = land[i];
    }
    const lc = labelComps(land);
    const massLab = lc.lab, massCount = lc.comps.length;
    let L = 0; for (const c of lc.comps) L += c.length;
    const avg = L / target;

    // tohumlar: her bölge (ülke) parçası için alanına göre
    const rc = world ? labelComps(region) : lc;
    const biggest = new Int32Array(256);
    for (const cells of rc.comps) { const v = region[cells[0]]; if (cells.length > biggest[v]) biggest[v] = cells.length; }
    const seeds = [];
    for (const cells of rc.comps) {
      const v = region[cells[0]];
      if (world && cells.length < Math.max(10, avg * 0.1) && cells.length < biggest[v]) { for (const i of cells) { land[i] = 0; region[i] = 0; } continue; }
      const k = Math.max(1, Math.round(cells.length / avg));
      const dmin = Math.sqrt(cells.length / k) * 0.78;
      const mine = [];
      for (let tries = 0; tries < k * 60 && mine.length < k; tries++) {
        const c = cells[(rand() * cells.length) | 0], x = c % MW, y = (c / MW) | 0;
        let ok = true;
        for (const s of mine) { const sx = s % MW, sy = (s / MW) | 0; if ((sx - x) * (sx - x) + (sy - y) * (sy - y) < dmin * dmin) { ok = false; break; } }
        if (ok) mine.push(c);
      }
      if (!mine.length) mine.push(cells[(cells.length / 2) | 0]);
      for (const s of mine) seeds.push(s);
    }
    const P = seeds.length;

    // gürültülü maliyetle Dijkstra (Dial) taşma -> organik sınırlar (ülke sınırını aşmaz)
    const cost = new Uint8Array(NC);
    for (let i = 0; i < NC; i++) { if (land[i]) { const x = i % MW, y = (i / MW) | 0; cost[i] = 5 + ((nzC(x / 38, y / 38, 3) * 13) | 0); } }
    const prov = new Int16Array(NC).fill(-1);
    const dist = new Int32Array(NC).fill(0x7fffffff);
    const C = 32, buckets = []; for (let i = 0; i < C; i++) buckets.push([]);
    let remaining = 0;
    seeds.forEach((s, i) => { prov[s] = i; dist[s] = 0; buckets[0].push(s); remaining++; });
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
    let cur = 0;
    while (remaining > 0) {
      const b = buckets[cur % C];
      while (b.length) {
        const c = b.pop(); remaining--;
        if (dist[c] !== cur) continue;
        const x = c % MW, y = (c / MW) | 0, pc = prov[c], rg = region[c];
        for (let k = 0; k < 8; k++) {
          const nx = x + DX[k], ny = y + DY[k];
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const n = ny * MW + nx; if (!land[n] || region[n] !== rg) continue;
          const nd = cur + (k < 4 ? cost[n] : (cost[n] * 1.41) | 0);
          if (nd < dist[n]) { dist[n] = nd; prov[n] = pc; buckets[nd % C].push(n); remaining++; }
        }
      }
      cur++;
    }
    for (let i = 0; i < NC; i++) if (land[i] && prov[i] < 0) { land[i] = 0; region[i] = 0; }

    // komşuluk / sınır pikselleri
    const nbr = new Int16Array(NC).fill(-1);
    const nearLand = new Uint8Array(NC);
    const adjSet = []; for (let p = 0; p < P; p++) adjSet.push(new Set());
    const coastal = new Uint8Array(P);
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const i = y * MW + x;
        if (!land[i]) {
          if ((x > 0 && land[i - 1]) || (x < MW - 1 && land[i + 1]) || (y > 0 && land[i - MW]) || (y < MH - 1 && land[i + MW])) nearLand[i] = 1;
          continue;
        }
        const p = prov[i]; let diff = -1, water = false;
        const ns = [x > 0 ? i - 1 : -1, x < MW - 1 ? i + 1 : -1, y > 0 ? i - MW : -1, y < MH - 1 ? i + MW : -1];
        for (const n of ns) {
          if (n < 0 || !land[n]) { water = true; continue; }
          if (prov[n] !== p) { diff = prov[n]; adjSet[p].add(diff); adjSet[diff].add(p); }
        }
        if (diff >= 0) nbr[i] = diff; else if (water) nbr[i] = -2;
        if (water) coastal[p] = 1;
      }
    }
    // piksel listeleri (sayma sıralaması) + bbox
    const cnt = new Int32Array(P + 1);
    for (let i = 0; i < NC; i++) if (prov[i] >= 0) cnt[prov[i] + 1]++;
    const pStart = new Int32Array(P + 1);
    for (let p = 0; p < P; p++) pStart[p + 1] = pStart[p] + cnt[p + 1];
    const fill = pStart.slice(0, P), pix = new Int32Array(pStart[P]);
    const bbox = new Int16Array(P * 4);
    for (let p = 0; p < P; p++) { bbox[p * 4] = MW; bbox[p * 4 + 1] = MH; bbox[p * 4 + 2] = 0; bbox[p * 4 + 3] = 0; }
    for (let i = 0; i < NC; i++) {
      const p = prov[i]; if (p < 0) continue;
      pix[fill[p]++] = i;
      const x = i % MW, y = (i / MW) | 0, o = p * 4;
      if (x < bbox[o]) bbox[o] = x; if (y < bbox[o + 1]) bbox[o + 1] = y;
      if (x > bbox[o + 2]) bbox[o + 2] = x; if (y > bbox[o + 3]) bbox[o + 3] = y;
    }
    // etiket konumu: sınırdan en uzak nokta (chamfer uzaklık dönüşümü)
    const dt = new Uint16Array(NC);
    for (let i = 0; i < NC; i++) dt[i] = (!land[i] || nbr[i] !== -1) ? 0 : 60000;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const i = y * MW + x; if (!dt[i]) continue;
      dt[i] = Math.min(dt[i], dt[i - 1] + 3, dt[i - MW] + 3, dt[i - MW - 1] + 4, dt[i - MW + 1] + 4);
    }
    for (let y = MH - 2; y > 0; y--) for (let x = MW - 2; x > 0; x--) {
      const i = y * MW + x; if (!dt[i]) continue;
      dt[i] = Math.min(dt[i], dt[i + 1] + 3, dt[i + MW] + 3, dt[i + MW + 1] + 4, dt[i + MW - 1] + 4);
    }
    const lx = new Float32Array(P), ly = new Float32Array(P), psize = new Int32Array(P), mass = new Int16Array(P), pcountry = new Int16Array(P);
    for (let p = 0; p < P; p++) {
      let best = pix[pStart[p]], bv = -1;
      for (let k = pStart[p]; k < pStart[p + 1]; k++) { const i = pix[k]; if (dt[i] > bv) { bv = dt[i]; best = i; } }
      lx[p] = best % MW; ly[p] = (best / MW) | 0;
      psize[p] = pStart[p + 1] - pStart[p];
      mass[p] = massLab[seeds[p]];
      pcountry[p] = region[seeds[p]] - 1;
    }
    // deniz bağlantıları (dünya haritasında doğu-batı kenarı birbirine bağlıdır)
    const sea = [];
    const hasLink = (a, b) => adjSet[a].has(b);
    const addLink = (a, b) => { if (a === b || hasLink(a, b)) return; adjSet[a].add(b); adjSet[b].add(a); sea.push([a, b]); };
    const d2 = (a, b) => { let dx = Math.abs(lx[a] - lx[b]); if (world) dx = Math.min(dx, MW - dx); return dx * dx + (ly[a] - ly[b]) ** 2; };
    const linkD = world ? 70 : 150;
    const cand = [];
    for (let a = 0; a < P; a++) {
      if (!coastal[a]) continue;
      let best = -1, bd = 1e12;
      for (let b = 0; b < P; b++) { if (!coastal[b] || mass[b] === mass[a]) continue; const d = d2(a, b); if (d < bd) { bd = d; best = b; } }
      if (best >= 0 && bd < linkD * linkD) cand.push([bd, a, best]);
    }
    cand.sort((x, y) => x[0] - y[0]);
    const pairUse = new Map(), provUse = new Int8Array(P);
    for (const [, a, b] of cand) {
      const key = Math.min(mass[a], mass[b]) * 100000 + Math.max(mass[a], mass[b]);
      const u = pairUse.get(key) || 0;
      if (u >= 2 || provUse[a] >= 2 || provUse[b] >= 2 || hasLink(a, b)) continue;
      pairUse.set(key, u + 1); provUse[a]++; provUse[b]++; addLink(a, b);
    }
    const uf = new Int32Array(massCount).map((_, i) => i);
    const find = (x) => { while (uf[x] !== x) { uf[x] = uf[uf[x]]; x = uf[x]; } return x; };
    for (const [a, b] of sea) uf[find(mass[a])] = find(mass[b]);
    const usedMass = new Set(Array.from(mass));
    for (let guard = 0; guard < 80; guard++) {
      const roots = new Set(); for (const m of usedMass) roots.add(find(m));
      if (roots.size <= 1) break;
      const r0 = find(mass[0]);
      let best = null, bd = 1e12;
      for (let a = 0; a < P; a++) {
        if (find(mass[a]) !== r0 || !coastal[a]) continue;
        for (let b = 0; b < P; b++) { if (find(mass[b]) === r0 || !coastal[b]) continue; const d = d2(a, b); if (d < bd) { bd = d; best = [a, b]; } }
      }
      if (!best) break;
      addLink(best[0], best[1]); uf[find(mass[best[1]])] = r0;
    }
    const adj = adjSet.map((s) => Array.from(s));
    const edges = [];
    for (let a = 0; a < P; a++) for (const b of adj[a]) if (a < b) edges.push(a, b);
    // gölgelendirme
    const shade = new Uint8Array(NC);
    for (let i = 0; i < NC; i++) {
      const e = elev[i];
      if (world) shade[i] = clamp(((e - minE) / (maxE - minE)) * 255, 0, 255);
      else shade[i] = land[i] ? clamp(((e - th) / (maxE - th)) * 255 * 1.6, 0, 255) : clamp(((e - minE) / (th - minE)) * 255, 0, 255);
    }
    // isimler
    const names = [];
    let capProv = null;
    if (world) {
      const byC = new Map();
      for (let p = 0; p < P; p++) { const c = pcountry[p]; if (!byC.has(c)) byC.set(c, []); byC.get(c).push(p); }
      capProv = new Int16Array(WD.c.length).fill(-1);
      for (const [c, ps] of byC) {
        const info = WD.c[c];
        const cx = info[2], cy = info[3];
        let cp = -1;
        const ci = clamp(cy, 0, MH - 1) * MW + clamp(cx, 0, MW - 1);
        if (prov[ci] >= 0 && pcountry[prov[ci]] === c) cp = prov[ci];
        if (cp < 0) { let bd = 1e12; for (const p of ps) { const d = (lx[p] - cx) ** 2 + (ly[p] - cy) ** 2; if (d < bd) { bd = d; cp = p; } } }
        capProv[c] = cp;
        let mx = 0, my = 0, tot = 0;
        for (const p of ps) { mx += lx[p] * psize[p]; my += ly[p] * psize[p]; tot += psize[p]; }
        mx /= tot; my /= tot;
        let spread = 0; for (const p of ps) spread = Math.max(spread, Math.hypot(lx[p] - mx, ly[p] - my));
        const seen = {};
        for (const p of ps) {
          let nm;
          if (p === cp) nm = info[4] || info[0];
          else if (ps.length <= 1) nm = info[0];
          else {
            const dx = lx[p] - mx, dy = ly[p] - my;
            const dir = Math.hypot(dx, dy) < spread * 0.22 ? 'Merkez' : DIRS8[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
            nm = info[0] + ' ' + dir;
          }
          seen[nm] = (seen[nm] || 0) + 1;
          names[p] = nm + (seen[nm] < ROMAN.length ? ROMAN[seen[nm]] : ' ' + seen[nm]);
        }
      }
    } else {
      const nrand = mulberry32(seed + 1234567);
      const used = new Set();
      for (let p = 0; p < P; p++) names.push(mkName(nrand, used, false));
    }
    return { seed, size: sizeKey, world: !!world, P, prov, land, nbr, nearLand, shade, pix, pStart, bbox, lx, ly, psize, adj, sea, edges: Int16Array.from(edges), coastal, names, pcountry, capProv };
  }

  // ---------- oyun durumu ----------
  let map = null, G = null;
  const armies = [], strikes = [], fx = [];
  const UI = { sel: -1, order: true, pct: 0.75, mode: 'none', modal: false, panelHTML: '', topHTML: '', panelT: 0, topT: 0, offers: [], toastOffer: null };
  const cam = { x: 0, y: 0, z: 1, min: 0.5, max: 6 };
  let shake = 0, needRender = true;
  let scratch = null;

  const settings = Object.assign({ theme: 'klasik', sound: true, fx: 'high', fps: false }, (() => { try { return JSON.parse(store.get(SET_KEY) || '{}'); } catch (e) { return {}; } })());
  if (!THEMES[settings.theme]) settings.theme = 'klasik';
  let theme = THEMES[settings.theme];
  const saveSettings = () => store.set(SET_KEY, JSON.stringify(settings));

  function createState(o) {
    const P = map.P;
    const r = mulberry32((o.seed ^ 0x5f3759df) >>> 0);
    const g = {
      seed: o.seed, size: o.size, world: !!map.world, difficulty: o.difficulty, observer: !!o.observer, sandbox: !!o.sandbox, demo: !!o.demo,
      day: 0, dayFrac: 0, speed: o.demo ? 3 : 1, player: -1, phase: (o.observer || o.demo) ? 'play' : 'pick', over: false,
      owner: new Int16Array(P).fill(-1), inf: new Int32Array(P), tank: new Int32Array(P), plane: new Int32Array(P),
      fort: new Uint8Array(P), fac: new Uint8Array(P), oil: new Uint8Array(P),
      nations: [],
    };
    const mkNat = (i, short, name, hue, capital, flag) => ({
      id: i, short, name, hue, capital, flag, alive: true,
      money: 300, aggr: 0.75 + r() * 0.6, mix: [0.5 + r() * 0.15, 0.3, 0.15], missileCd: 20, pc: 0, power: 0, inc: 0, up: 0, net: 0,
    });
    if (map.world) {
      // gerçek dünya: her ülke bir devlet
      const present = new Map();
      for (let p = 0; p < P; p++) { const c = map.pcountry[p]; if (!present.has(c)) present.set(c, 0); }
      const list = Array.from(present.keys()).sort((a, b) => a - b);
      list.forEach((c, i) => {
        present.set(c, i);
        const nm = window.WORLD.c[c][0];
        g.nations.push(mkNat(i, nm, nm, (i * 137.508) % 360, map.capProv[c], c));
      });
      for (let p = 0; p < P; p++) g.owner[p] = present.get(map.pcountry[p]);
    } else {
      const n = o.nations;
      const lx = map.lx, ly = map.ly;
      const avg = map.psize.reduce((a, b) => a + b, 0) / P;
      const caps = [];
      let first = -1;
      for (let k = 0; k < 200; k++) { const p = (r() * P) | 0; if (map.psize[p] > avg * 0.6) { first = p; break; } }
      if (first < 0) first = 0;
      caps.push(first);
      while (caps.length < n) {
        let best = -1, bd = -1;
        for (let p = 0; p < P; p++) {
          if (caps.includes(p) || map.psize[p] < avg * 0.4) continue;
          let md = 1e12; for (const c of caps) md = Math.min(md, (lx[p] - lx[c]) ** 2 + (ly[p] - ly[c]) ** 2);
          md *= 0.75 + r() * 0.5;
          if (md > bd) { bd = md; best = p; }
        }
        if (best < 0) break;
        caps.push(best);
      }
      const nn = caps.length;
      const hues = []; const off = r() * 360;
      for (let i = 0; i < nn; i++) hues.push((off + (i * 360) / nn) % 360);
      shuffle(hues, r);
      const used = new Set();
      for (let i = 0; i < nn; i++) {
        const short = mkName(r, used, true);
        g.nations.push(mkNat(i, short, short + ' ' + GOV[(r() * GOV.length) | 0], hues[i], caps[i], null));
        g.owner[caps[i]] = i;
      }
      const K = Math.max(3, Math.round((P * 0.33) / nn));
      const counts = new Array(nn).fill(1);
      for (let round = 0; round < K * 2; round++) {
        let grew = false;
        for (let i = 0; i < nn; i++) {
          if (counts[i] >= K) continue;
          const cands = [];
          for (let p = 0; p < P; p++) if (g.owner[p] === i) for (const q of map.adj[p]) if (g.owner[q] === -1) cands.push(q);
          if (!cands.length) continue;
          const p = cands[(r() * cands.length) | 0];
          g.owner[p] = i; counts[i]++; grew = true;
        }
        if (!grew) break;
      }
    }
    const nn = g.nations.length;
    g.nCount = nn;
    g.rel = new Int8Array(nn * nn); g.op = new Float32Array(nn * nn); g.truce = new Int16Array(nn * nn); g.warDays = new Int16Array(nn * nn); g.nbrNat = new Uint8Array(nn * nn);
    for (let p = 0; p < P; p++) {
      if (r() < 0.15) g.oil[p] = 1;
      const o2 = g.owner[p];
      if (o2 < 0) { g.inf[p] = 3 + ((r() * 7) | 0); if (r() < 0.2) g.fort[p] = 1; }
      else { g.inf[p] = map.world ? 5 : 6; if (r() < 0.2) g.fac[p] = 1; }
    }
    for (const nat of g.nations) { const c = nat.capital; g.inf[c] = map.world ? 12 : 16; g.tank[c] = map.world ? 3 : 4; g.plane[c] = map.world ? 1 : 2; g.fort[c] = 1; g.fac[c] = Math.max(1, g.fac[c]); }
    return g;
  }

  // ---------- ilişkiler ----------
  const relOf = (a, b) => G.rel[a * G.nCount + b];
  function setRel(a, b, v) { const n = G.nCount; G.rel[a * n + b] = v; G.rel[b * n + a] = v; }
  function canAttack(a, o) { if (o === a) return false; if (o < 0) return true; return relOf(a, o) === WAR; }
  const natName = (i) => (i < 0 ? 'Bağımsızlar' : G.nations[i].short);
  const isP = (i) => i >= 0 && i === G.player;

  function declareWar(a, b, silentChain) {
    const n = G.nCount;
    if (a === b || relOf(a, b) === WAR) return;
    setRel(a, b, WAR); G.warDays[a * n + b] = G.warDays[b * n + a] = 0;
    G.op[b * n + a] = -80; G.op[a * n + b] = Math.min(G.op[a * n + b], -30);
    for (let c = 0; c < n; c++) if (c !== a && c !== b) G.op[c * n + a] -= 6;
    addLog(`⚔️ ${natName(a)}, ${natName(b)} ülkesine savaş ilan etti!`, isP(a) || isP(b) ? 'war' : 'dim');
    if (isP(b)) sfx('alert');
    if (silentChain) return;
    for (let c = 0; c < n; c++) {
      if (c === a || c === b || !G.nations[c].alive) continue;
      if (relOf(c, b) === ALLY && relOf(c, a) !== ALLY && relOf(c, a) !== WAR) { declareWar(c, a, true); addLog(`🤝 ${natName(c)} müttefiki ${natName(b)} için savaşa girdi.`, isP(c) || isP(a) ? 'war' : 'dim'); }
      else if (relOf(c, a) === ALLY && relOf(c, b) === PEACE && c !== G.player && Math.random() < 0.6) { declareWar(c, b, true); addLog(`🤝 ${natName(c)}, müttefiki ${natName(a)} yanında savaşa katıldı.`, isP(b) ? 'war' : 'dim'); }
    }
  }
  function makePeace(a, b) {
    const n = G.nCount; setRel(a, b, PEACE); G.truce[a * n + b] = G.truce[b * n + a] = 30;
    G.op[a * n + b] = Math.max(G.op[a * n + b], -10); G.op[b * n + a] = Math.max(G.op[b * n + a], -10);
    addLog(`🕊️ ${natName(a)} ile ${natName(b)} barış imzaladı.`, isP(a) || isP(b) ? 'good' : 'dim');
  }
  function makeAlliance(a, b) { setRel(a, b, ALLY); addLog(`🤝 ${natName(a)} ve ${natName(b)} ittifak kurdu.`, isP(a) || isP(b) ? 'good' : 'dim'); }
  function aiAcceptsPeace(ai, other) {
    const n = G.nCount, me = G.nations[ai], o = G.nations[other];
    const wd = G.warDays[ai * n + other];
    if (me.power < o.power * 0.9) return true;
    if (wd > 60 && Math.random() < 0.5) return true;
    return me.power < o.power * 1.3 && wd > 25 && Math.random() < 0.4;
  }
  function proposePeace(a, b) {
    if (isP(b) && !G.observer) { queueOffer({ kind: 'peace', from: a }); return; }
    if (aiAcceptsPeace(b, a)) makePeace(a, b);
  }
  function proposeAlliance(a, b) {
    const n = G.nCount;
    if (relOf(a, b) !== PEACE) return;
    if (isP(b) && !G.observer) { queueOffer({ kind: 'ally', from: a }); return; }
    if (G.op[b * n + a] > 30) makeAlliance(a, b);
  }

  // ---------- güç hesapları ----------
  const atkPow = (p) => G.inf[p] * 1 + G.tank[p] * 3.5 + G.plane[p] * 2.5;
  function defPow(p) {
    const o = G.owner[p];
    const cap = o >= 0 && G.nations[o].capital === p ? 1.25 : 1;
    return (G.inf[p] * 1.6 + G.tank[p] * 2.5 + G.plane[p] + 2) * (1 + 0.35 * G.fort[p]) * cap;
  }
  const facCost = (l) => 150 * (l + 1);
  const fortCost = (l) => 100 * (l + 1);

  // ---------- birlik havuzu ----------
  function allocArmy() { for (const a of armies) if (!a.on) return a; const a = { on: false, path: [] }; armies.push(a); return a; }
  function wdx(a, b) { let dx = map.lx[b] - map.lx[a]; if (map.world) { if (dx > MW / 2) dx -= MW; else if (dx < -MW / 2) dx += MW; } return dx; }
  function segLen(a, b) { return Math.max(1, Math.hypot(wdx(a, b), map.ly[b] - map.ly[a])); }
  function sendArmy(o, path, pct) {
    const s = path[0];
    let a, b, c;
    if (pct >= 1) { a = G.inf[s]; b = G.tank[s]; c = G.plane[s]; }
    else { a = Math.floor(G.inf[s] * pct); b = Math.floor(G.tank[s] * pct); c = Math.floor(G.plane[s] * pct); }
    if (a + b + c <= 0) { if (G.inf[s] > 0) a = 1; else if (G.tank[s] > 0) b = 1; else if (G.plane[s] > 0) c = 1; else return false; }
    G.inf[s] -= a; G.tank[s] -= b; G.plane[s] -= c;
    const ar = allocArmy();
    ar.on = true; ar.owner = o; ar.inf = a; ar.tank = b; ar.plane = c; ar.path = path; ar.i = 0; ar.t = 0;
    ar.len = segLen(path[0], path[1]); ar.x = map.lx[s]; ar.y = map.ly[s]; ar.fight = 0; ar.dir = 1;
    needRender = true;
    return true;
  }
  function mergeInto(a, p) { G.inf[p] += a.inf; G.tank[p] += a.tank; G.plane[p] += a.plane; a.on = false; }
  function arriveNode(a, node) {
    const o = G.owner[node], last = a.i >= a.path.length - 1;
    if (o === a.owner) { if (last) mergeInto(a, node); return; }
    if (canAttack(a.owner, o)) { battle(a, node); a.on = false; return; }
    const prev = a.path[a.i - 1];
    if (prev != null && G.owner[prev] === a.owner) mergeInto(a, prev); else a.on = false;
  }
  function battle(a, p) {
    const def = G.owner[p];
    const A = (a.inf * 1 + a.tank * 3.5 + a.plane * 2.5) * (0.85 + Math.random() * 0.3);
    const D = defPow(p);
    const big = isP(a.owner) || isP(def);
    explode(map.lx[p], map.ly[p], big ? 1 : 0.7, a.owner);
    if (big) sfx('boom');
    if (A > D) {
      const f = Math.sqrt(1 - (D / A) ** 2);
      const ri = Math.round(a.inf * f), rt = Math.round(a.tank * f), rp = Math.round(a.plane * f);
      G.inf[p] = ri; G.tank[p] = rt; G.plane[p] = rp;
      if (ri + rt + rp === 0) G.inf[p] = 1;
      capture(p, a.owner, def);
    } else {
      const f = Math.sqrt(Math.max(0, 1 - (A / D) ** 2));
      G.inf[p] = Math.floor(G.inf[p] * f); G.tank[p] = Math.floor(G.tank[p] * f); G.plane[p] = Math.floor(G.plane[p] * f);
      if (isP(a.owner)) addLog(`❌ ${map.names[p]} saldırısı püskürtüldü.`, 'bad');
    }
    UI.dirtyPanel = true;
  }
  function capture(p, nw, old) {
    G.owner[p] = nw;
    if (G.fac[p] && Math.random() < 0.5) G.fac[p]--;
    if (G.fort[p]) G.fort[p]--;
    if (UI.sel === p && UI.mode !== 'none') UI.mode = 'none';
    if (old >= 0) {
      const on = G.nations[old];
      let left = 0, best = -1, bv = -1;
      for (let q = 0; q < map.P; q++) if (G.owner[q] === old) { left++; const v = G.inf[q] + G.tank[q] * 3; if (v > bv) { bv = v; best = q; } }
      if (on.capital === p) {
        on.money *= 0.7;
        on.capital = best;
        addLog(`🏛️ ${on.short} başkenti ${map.names[p]} düştü!`, isP(old) ? 'bad' : isP(nw) ? 'good' : 'dim');
      } else if (isP(old)) addLog(`⚠️ ${map.names[p]} bölgesini ${natName(nw)} ele geçirdi.`, 'bad');
      if (left === 0) eliminate(old, nw);
    }
    if (isP(nw)) { addLog(`✅ ${map.names[p]} ele geçirildi.`, 'good'); vibrate(30); }
    repaintAround(p);
    UI.dirtyTop = true;
  }
  function eliminate(id, by) {
    const nat = G.nations[id], n = G.nCount;
    nat.alive = false; nat.capital = -1;
    for (let j = 0; j < n; j++) if (j !== id) { G.rel[id * n + j] = G.rel[j * n + id] = PEACE; }
    addLog(`☠️ ${nat.name} haritadan silindi! (${natName(by)})`, isP(id) ? 'bad' : 'war');
    if (isP(by)) sfx('win');
  }

  // ---------- hava / füze ----------
  function allocStrike() { for (const s of strikes) if (!s.on) return s; const s = { on: false }; strikes.push(s); return s; }
  function setLeg(s, x0, y0, x1, y1) { s.sx = x0; s.sy = y0; s.tx = x1; s.ty = y1; s.len = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); s.t = 0; s.x = x0; s.y = y0; }
  function launchAir(o, src, dst) {
    const n = G.plane[src]; if (n <= 0) return false;
    G.plane[src] = 0;
    const s = allocStrike(); s.on = true; s.type = 'air'; s.owner = o; s.src = src; s.dst = dst; s.planes = n; s.ret = false;
    setLeg(s, map.lx[src], map.ly[src], map.lx[dst], map.ly[dst]);
    needRender = true; return true;
  }
  function launchMissile(o, dst) {
    const nat = G.nations[o]; if (nat.capital < 0) return false;
    nat.money -= MISSILE_COST; nat.missileCd = G.sandbox && isP(o) ? 0 : MISSILE_CD;
    const s = allocStrike(); s.on = true; s.type = 'missile'; s.owner = o; s.src = nat.capital; s.dst = dst;
    setLeg(s, map.lx[nat.capital], map.ly[nat.capital], map.lx[dst], map.ly[dst]);
    const n = G.nCount; for (let c = 0; c < n; c++) if (c !== o) G.op[c * n + o] -= 8;
    addLog(`🚀 ${natName(o)} ${map.names[dst]} hedefine füze fırlattı!`, isP(o) || isP(G.owner[dst]) ? 'war' : 'dim');
    if (isP(G.owner[dst])) sfx('alert');
    return true;
  }
  function airImpact(s) {
    const t = s.dst, o = G.owner[t];
    if (!canAttack(s.owner, o)) return;
    const power = s.planes * 5;
    const frac = Math.min(0.65, (power / (defPow(t) + 5)) * 0.6);
    const kill = (v) => Math.max(0, v - Math.max(v > 0 ? 1 : 0, Math.round(v * frac)));
    G.inf[t] = kill(G.inf[t]); G.tank[t] = kill(G.tank[t]); G.plane[t] = kill(G.plane[t]);
    const aa = Math.min(0.4, 0.05 + G.plane[t] * 0.02 + G.fort[t] * 0.05);
    s.planes -= Math.round(s.planes * aa * (0.6 + Math.random() * 0.8));
    if (s.planes < 0) s.planes = 0;
    explode(map.lx[t], map.ly[t], 0.9, s.owner);
    if (isP(s.owner) || isP(o)) sfx('boom');
    UI.dirtyPanel = true;
  }
  function airReturn(s) {
    if (G.owner[s.src] === s.owner) G.plane[s.src] += s.planes;
    else { const c = G.nations[s.owner].capital; if (c >= 0) G.plane[c] += s.planes; }
  }
  function missileImpact(s) {
    const t = s.dst;
    G.inf[t] = Math.floor(G.inf[t] * 0.35); G.tank[t] = Math.floor(G.tank[t] * 0.35); G.plane[t] = Math.floor(G.plane[t] * 0.35);
    if (G.fac[t]) G.fac[t]--; if (G.fort[t]) G.fort[t]--;
    explode(map.lx[t], map.ly[t], 2.6, -2);
    shake = 14; sfx('bigboom'); vibrate(120);
    UI.dirtyPanel = true;
  }
  function updateStrikes(dd) {
    for (const s of strikes) {
      if (!s.on) continue;
      s.t += (s.type === 'air' ? AIR_SPEED : MISSILE_SPEED) * dd;
      if (s.t >= s.len) {
        if (s.type === 'missile') { missileImpact(s); s.on = false; }
        else if (!s.ret) { airImpact(s); if (s.planes > 0) { s.ret = true; setLeg(s, s.tx, s.ty, map.lx[s.src], map.ly[s.src]); } else s.on = false; }
        else { airReturn(s); s.on = false; }
        continue;
      }
      const f = s.t / s.len;
      s.x = s.sx + (s.tx - s.sx) * f; s.y = s.sy + (s.ty - s.sy) * f;
      if (s.type === 'missile') s.y -= Math.sin(Math.PI * f) * s.len * 0.22;
    }
  }

  // ---------- efektler ----------
  function explode(x, y, size, owner) {
    const n = Math.round((settings.fx === 'high' ? 14 : 5) * size);
    for (let i = 0; i < n; i++) {
      let pt = null; for (const f of fx) if (!f.on) { pt = f; break; }
      if (!pt) { if (fx.length > 400) return; pt = {}; fx.push(pt); }
      const a = Math.random() * 6.283, sp = (10 + Math.random() * 30) * size;
      pt.on = true; pt.x = x; pt.y = y; pt.vx = Math.cos(a) * sp; pt.vy = Math.sin(a) * sp;
      pt.life = pt.max = 0.5 + Math.random() * 0.6 * size; pt.r = (1.5 + Math.random() * 2.5) * size;
      pt.c = i % 3 === 0 ? '#fff3b0' : i % 3 === 1 ? '#ff8c2a' : '#d6402a';
    }
    needRender = true;
  }
  function updateFx(dt) {
    let any = false;
    for (const f of fx) {
      if (!f.on) continue; any = true;
      f.life -= dt; if (f.life <= 0) { f.on = false; continue; }
      f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92;
    }
    if (shake > 0) { shake = Math.max(0, shake - dt * 30); any = true; }
    if (any) needRender = true;
  }

  // ---------- günlük döngü ----------
  function dailyTick() {
    G.day++;
    const n = G.nCount, P = map.P, own = G.owner;
    for (const nat of G.nations) { nat.inc = 0; nat.up = 0; nat.pc = 0; nat.power = 0; }
    for (let p = 0; p < P; p++) {
      const o = own[p]; if (o < 0) continue;
      const nat = G.nations[o];
      nat.pc++; nat.inc += 3 + G.fac[p] * 4 + G.oil[p] * 6;
      nat.up += G.inf[p] * 0.04 + G.tank[p] * 0.15 + G.plane[p] * 0.25;
      nat.power += G.inf[p] + G.tank[p] * 3 + G.plane[p] * 2.5;
    }
    for (const a of armies) if (a.on) { const nat = G.nations[a.owner]; nat.up += a.inf * 0.04 + a.tank * 0.15 + a.plane * 0.25; nat.power += a.inf + a.tank * 3 + a.plane * 2.5; }
    for (const nat of G.nations) {
      if (!nat.alive) continue;
      if (nat.capital >= 0) nat.inc += 12;
      if (!isP(nat.id)) nat.inc *= DIFF[G.difficulty].ai;
      nat.net = nat.inc - nat.up; nat.money += nat.net;
      if (G.sandbox && isP(nat.id)) { nat.money = 999999; nat.missileCd = 0; }
      if (nat.money < 0) { nat.money = 0; desert(nat.id); }
      if (nat.missileCd > 0) nat.missileCd--;
    }
    // ülke komşulukları
    G.nbrNat.fill(0);
    const E = map.edges;
    for (let k = 0; k < E.length; k += 2) { const a = own[E[k]], b = own[E[k + 1]]; if (a >= 0 && b >= 0 && a !== b) { G.nbrNat[a * n + b] = 1; G.nbrNat[b * n + a] = 1; } }
    // ilişkiler
    const wc = new Int16Array(n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (G.rel[a * n + b] === WAR) wc[a]++;
    for (let a = 0; a < n; a++) {
      if (!G.nations[a].alive) continue;
      for (let b = 0; b < n; b++) {
        if (a === b || !G.nations[b].alive) continue;
        const k = a * n + b, r = G.rel[k];
        if (G.truce[k] > 0) G.truce[k]--;
        if (r === WAR) { G.warDays[k]++; G.op[k] -= 0.3; }
        else if (r === ALLY) G.op[k] += 0.25;
        else if (G.nbrNat[k]) G.op[k] -= 0.04;
        else G.op[k] += 0.03;
        if (wc[a] && wc[b] && (G.day + a + b) % 5 === 0) {
          for (let c = 0; c < n; c++) if (c !== a && c !== b && G.rel[a * n + c] === WAR && G.rel[b * n + c] === WAR) { G.op[k] += 2; break; }
        }
        G.op[k] = clamp(G.op[k], -100, 100);
      }
    }
    const t0 = performance.now();
    const stride = G.nCount > 40 ? 2 : 1;
    for (const nat of G.nations) if (nat.alive && !isP(nat.id) && (G.day + nat.id) % stride === 0) aiTurn(nat.id);
    window.__aiMs = performance.now() - t0;
    if (Math.random() < 0.035) randomEvent();
    checkEnd();
    if (G.day % 30 === 0 && !G.demo) autosave();
    UI.dirtyTop = true; UI.dirtyPanel = true;
  }
  function desert(id) {
    for (let p = 0; p < map.P; p++) if (G.owner[p] === id) {
      G.inf[p] -= Math.ceil(G.inf[p] * 0.03); G.tank[p] -= Math.ceil(G.tank[p] * 0.03); G.plane[p] -= Math.ceil(G.plane[p] * 0.03);
    }
    if (isP(id) && G.day % 5 === 0) addLog('💸 Hazine boş! Askerler firar ediyor. Ordu bakımını azalt.', 'bad');
  }

  // ---------- yapay zeka ----------
  function aiTurn(id) {
    const nat = G.nations[id], P = map.P, own = G.owner, adj = map.adj, n = G.nCount;
    const aggr = nat.aggr * DIFF[G.difficulty].aggr;
    const list = [];
    for (let p = 0; p < P; p++) if (own[p] === id) list.push(p);
    if (!list.length) return;
    const dist = scratch.dist, q = scratch.queue;
    let h = 0, t = 0;
    const fronts = [], borders = [];
    let neutralNbr = false;
    for (const p of list) {
      dist[p] = -1;
      let hostile = false, border = false;
      for (const r of adj[p]) {
        const o = own[r]; if (o === id) continue;
        border = true;
        if (o < 0) { hostile = true; neutralNbr = true; } else if (G.rel[id * n + o] === WAR) hostile = true;
      }
      if (hostile) { fronts.push(p); dist[p] = 0; q[t++] = p; }
      if (border) borders.push(p);
    }
    while (h < t) { const c = q[h++]; for (const r of adj[c]) if (own[r] === id && dist[r] === -1) { dist[r] = dist[c] + 1; q[t++] = r; } }
    // 1) takviye: iç bölgelerden cepheye
    if (fronts.length) {
      for (const p of list) {
        const d = dist[p]; if (d <= 0) continue;
        if (G.inf[p] + G.tank[p] + G.plane[p] < 3) continue;
        for (const r of adj[p]) if (own[r] === id && dist[r] >= 0 && dist[r] < d) { sendArmy(id, [p, r], p === nat.capital ? 0.6 : 1); break; }
      }
    }
    // 2) ekonomi
    let budget = nat.money - 25;
    if (budget > 0 && Math.random() < 0.22) {
      let bp = -1, bl = 99;
      for (const p of list) { if (G.fac[p] >= 3) continue; const l = G.fac[p] - (G.oil[p] ? 0.5 : 0) + (dist[p] === 0 ? 0.8 : 0) + Math.random() * 0.3; if (l < bl) { bl = l; bp = p; } }
      if (bp >= 0) { const c = facCost(G.fac[bp]); if (c < budget * 0.7) { nat.money -= c; budget -= c; G.fac[bp]++; } }
    }
    // 3) asker alımı
    const area = fronts.length ? fronts : borders;
    if (area.length && budget > 10) {
      const scored = area.map((p) => {
        let thr = 0;
        for (const r of adj[p]) { const o = own[r]; if (o >= 0 && o !== id && G.rel[id * n + o] !== ALLY) thr = Math.max(thr, atkPow(r) * (G.rel[id * n + o] === WAR ? 1 : 0.5)); }
        return [p, thr - defPow(p) + Math.random() * 6];
      }).sort((a, b) => b[1] - a[1]);
      const top = scored.slice(0, Math.min(3, scored.length));
      let spend = budget * (fronts.length ? 0.75 : 0.4), k = 0, guard = 0;
      if (fronts.length && Math.random() < 0.1 && top[0] && G.fort[top[0][0]] < 2 && top[0][1] > 0) {
        const p = top[0][0], c = fortCost(G.fort[p]);
        if (c < spend) { nat.money -= c; spend -= c; G.fort[p]++; }
      }
      while (spend >= 10 && guard++ < 80) {
        const p = top[k++ % top.length][0], r = Math.random();
        let u = r < nat.mix[0] ? 0 : r < nat.mix[0] + nat.mix[1] ? 1 : 2;
        if (UNITS[u].cost > spend) u = 0;
        spend -= UNITS[u].cost; nat.money -= UNITS[u].cost;
        G[UNITS[u].key][p]++;
      }
    }
    // 4) saldırı
    let attacks = 0;
    const maxAtt = 1 + Math.floor(fronts.length / 3);
    shuffle(fronts);
    for (const p of fronts) {
      if (attacks >= maxAtt) break;
      const A = atkPow(p) * 0.8; if (A < 3) continue;
      let best = -1, bs = 0;
      for (const r of adj[p]) {
        const o = own[r]; if (o === id) continue;
        if (o >= 0 && G.rel[id * n + o] !== WAR) continue;
        let s = A / (defPow(r) + 0.1);
        if (o < 0) s *= 1.1; else if (G.nations[o].capital === r) s *= 1.15;
        if (G.oil[r]) s *= 1.1; if (G.fac[r]) s *= 1.05;
        if (s > bs) { bs = s; best = r; }
      }
      if (best >= 0 && bs > 1.35 / aggr) { sendArmy(id, [p, best], 0.8); attacks++; }
    }
    // 5) hava saldırısı
    if (Math.random() < 0.3) {
      for (const p of fronts) {
        if (G.plane[p] < 5) continue;
        let best = -1, bv = 15;
        for (let r = 0; r < P; r++) {
          const o = own[r]; if (o < 0 || o === id || G.rel[id * n + o] !== WAR) continue;
          if ((map.lx[r] - map.lx[p]) ** 2 + (map.ly[r] - map.ly[p]) ** 2 > AIR_RANGE * AIR_RANGE) continue;
          const v = defPow(r); if (v > bv) { bv = v; best = r; }
        }
        if (best >= 0) { launchAir(id, p, best); break; }
      }
    }
    // 6) füze
    if (nat.missileCd === 0 && nat.money > 1300 && nat.capital >= 0 && Math.random() < 0.15) {
      let best = -1, bv = 40;
      for (let r = 0; r < P; r++) { const o = own[r]; if (o < 0 || o === id || G.rel[id * n + o] !== WAR) continue; const v = atkPow(r); if (v > bv) { bv = v; best = r; } }
      if (best >= 0) launchMissile(id, best);
    }
    // 7) diplomasi
    if ((G.day + id) % 4 === 0) aiDiplomacy(id, neutralNbr);
  }
  function aiDiplomacy(id, neutralNbr) {
    const n = G.nCount, me = G.nations[id];
    let wars = 0;
    for (let j = 0; j < n; j++) if (j !== id && G.nations[j].alive && G.rel[id * n + j] === WAR) wars++;
    const aggr = me.aggr * DIFF[G.difficulty].aggr;
    for (let j = 0; j < n; j++) {
      if (j === id || !G.nations[j].alive) continue;
      const o = G.nations[j], k = id * n + j, r = G.rel[k];
      if (r === WAR) {
        const ratio = me.power / (o.power + 1);
        if ((ratio < 0.6 && G.warDays[k] > 15 && Math.random() < 0.25) || (G.warDays[k] > 90 && Math.random() < 0.1)) proposePeace(id, j);
      } else if (r === PEACE) {
        if (G.truce[k] > 0) continue;
        const grace = isP(j) ? { easy: 90, normal: 45, hard: 20 }[G.difficulty] : 20;
        if (G.day > grace && G.nbrNat[k] && wars === 0 && (!neutralNbr || Math.random() < 0.2)) {
          const ratio = me.power / (o.power + 1);
          if (ratio > 1.5 / aggr && G.op[k] < 25 && Math.random() < 0.12 * aggr) { declareWar(id, j); wars++; continue; }
        }
        if (G.op[k] > 45 && Math.random() < 0.08) proposeAlliance(id, j);
      }
    }
  }

  // ---------- olaylar ----------
  function randomEvent() {
    const alive = G.nations.filter((x) => x.alive);
    if (!alive.length) return;
    const r = Math.random(), nat = alive[(Math.random() * alive.length) | 0];
    const provsOf = (id) => { const a = []; for (let p = 0; p < map.P; p++) if (G.owner[p] === id) a.push(p); return a; };
    if (r < 0.25) {
      const big = alive.filter((x) => x.pc >= 8);
      if (!big.length) return;
      const v = big[(Math.random() * big.length) | 0];
      const ps = provsOf(v.id).filter((p) => p !== v.capital).sort((a, b) => atkPow(a) - atkPow(b));
      if (!ps.length) return;
      const p = ps[0];
      G.owner[p] = -1; G.inf[p] = 6 + ((Math.random() * 8) | 0); G.tank[p] = 0; G.plane[p] = 0;
      repaintAround(p);
      addLog(`🔥 ${map.names[p]} bölgesinde ayaklanma! ${v.short} kontrolü kaybetti.`, isP(v.id) ? 'bad' : 'dim');
    } else if (r < 0.45) {
      const g = 150 + ((Math.random() * 200) | 0); nat.money += g;
      addLog(`📈 ${nat.short} ekonomik patlama yaşıyor (+${g}💰).`, isP(nat.id) ? 'good' : 'dim');
    } else if (r < 0.6) {
      if (nat.capital < 0) return;
      G.inf[nat.capital] += 8;
      addLog(`🙋 ${nat.short} başkentine gönüllüler katıldı (+8 🪖).`, isP(nat.id) ? 'good' : 'dim');
    } else if (r < 0.72) {
      const p = (Math.random() * map.P) | 0;
      G.inf[p] = Math.floor(G.inf[p] * 0.6);
      addLog(`🦠 ${map.names[p]} bölgesinde salgın: piyadeler kayıp verdi.`, isP(G.owner[p]) ? 'bad' : 'dim');
    } else if (r < 0.86) {
      const n = G.nCount;
      const cands = []; for (let j = 0; j < n; j++) if (j !== nat.id && G.nbrNat[nat.id * n + j] && G.nations[j].alive) cands.push(j);
      if (!cands.length) return;
      const j = cands[(Math.random() * cands.length) | 0];
      G.op[nat.id * n + j] -= 35; G.op[j * n + nat.id] -= 35;
      addLog(`💢 ${nat.short} ile ${natName(j)} arasında sınır olayı! Gerginlik arttı.`, isP(nat.id) || isP(j) ? 'war' : 'dim');
    } else {
      const ps = provsOf(nat.id).filter((p) => !G.oil[p]);
      if (!ps.length) return;
      const p = ps[(Math.random() * ps.length) | 0]; G.oil[p] = 1;
      addLog(`🛢️ ${map.names[p]} bölgesinde petrol bulundu!`, isP(nat.id) ? 'good' : 'dim');
    }
  }
  function checkEnd() {
    if (G.over) return;
    if (G.sandbox) {
      if (G.player >= 0 && !G.nations[G.player].alive && G.phase === 'play') {
        G.phase = 'pick'; G.player = -1; select(-1); computeNationColors(); paintAll();
        addLog('☠️ Ülken yok oldu. Kum Havuzu: yönetmek için yeni bir ülke seç.', 'bad'); pickHint();
      }
      return;
    }
    const P = map.P;
    if (G.player >= 0 && !G.observer) {
      const me = G.nations[G.player];
      if (!me.alive || me.pc === 0) { G.over = true; endModal(false); }
      else if (me.pc >= P * 0.75) { G.over = true; endModal(true); }
      return;
    }
    for (const nat of G.nations) if (nat.alive && nat.pc >= P * 0.75) {
      G.over = true;
      if (G.demo) setTimeout(() => startDemo(), 2500);
      else endModal(null, nat.id);
      return;
    }
  }

  // ---------- oyuncu eylemleri ----------
  function findPath(o, src, dst) {
    const prev = scratch.prev, q = scratch.queue;
    prev.fill(-2); prev[src] = -1;
    let h = 0, t = 0; q[t++] = src;
    while (h < t) {
      const c = q[h++];
      for (const r of map.adj[c]) {
        if (prev[r] !== -2) continue;
        prev[r] = c;
        if (r === dst) { const path = []; let x = r; while (x !== -1) { path.push(x); x = prev[x]; } return path.reverse(); }
        if (G.owner[r] === o) q[t++] = r;
      }
    }
    return null;
  }
  function playerOrder(src, dst) {
    const me = G.player, o = G.owner[dst];
    if (G.inf[src] + G.tank[src] + G.plane[src] === 0) return 'none';
    if (o !== me && !canAttack(me, o)) {
      if (!G.sandbox) return 'war';
      if (relOf(me, o) === ALLY) setRel(me, o, PEACE);
      G.truce[me * G.nCount + o] = G.truce[o * G.nCount + me] = 0;
      declareWar(me, o, true);
    }
    const path = findPath(me, src, dst);
    if (!path) { toast('Bu bölgeye ulaşılamıyor.'); return 'none'; }
    if (sendArmy(me, path, UI.pct)) { sfx('click'); UI.dirtyPanel = true; return 'ok'; }
    return 'none';
  }
  function playerBuy(p, u, k) {
    const nat = G.nations[G.player], c = UNITS[u].cost;
    k = Math.min(k, Math.floor(nat.money / c));
    if (k <= 0) { toast('Yeterli para yok.'); return; }
    nat.money -= c * k; G[UNITS[u].key][p] += k;
    sfx('buy'); UI.dirtyPanel = true; UI.dirtyTop = true;
  }
  function playerBuild(p, kind) {
    const nat = G.nations[G.player], arr = kind === 'fac' ? G.fac : G.fort, c = kind === 'fac' ? facCost(arr[p]) : fortCost(arr[p]);
    if (arr[p] >= 3) return;
    if (nat.money < c) { toast('Yeterli para yok.'); return; }
    nat.money -= c; arr[p]++;
    sfx('buy'); UI.dirtyPanel = true; UI.dirtyTop = true;
  }
  function playerAir(src, dst) {
    UI.mode = 'none'; hint(null);
    if (dst < 0) return;
    const o = G.owner[dst];
    if (o === G.player) { toast('Kendi bölgeni bombalayamazsın.'); return; }
    if (!canAttack(G.player, o)) { toast(`${natName(o)} ile savaşta değilsin.`); return; }
    if ((map.lx[dst] - map.lx[src]) ** 2 + (map.ly[dst] - map.ly[src]) ** 2 > AIR_RANGE * AIR_RANGE) { toast('Hedef menzil dışında.'); return; }
    if (launchAir(G.player, src, dst)) { sfx('click'); addLog(`✈️ ${map.names[dst]} hedefine hava saldırısı başladı.`, 'good'); }
    UI.dirtyPanel = true;
  }
  function playerMissile(dst) {
    UI.mode = 'none'; hint(null);
    if (dst < 0) return;
    const o = G.owner[dst], nat = G.nations[G.player];
    if (o === G.player) { toast('Kendi bölgeni vuramazsın.'); return; }
    if (!canAttack(G.player, o)) { toast(`${natName(o)} ile savaşta değilsin.`); return; }
    if (G.sandbox) nat.missileCd = 0;
    if (nat.money < MISSILE_COST || nat.missileCd > 0) { toast('Füze hazır değil.'); return; }
    launchMissile(G.player, dst); UI.dirtyPanel = true; UI.dirtyTop = true;
  }
  function sandboxAct(d, p) {
    const o = G.owner[p];
    if (d === 'inf') G.inf[p] += 10;
    else if (d === 'tank') G.tank[p] += 5;
    else if (d === 'plane') G.plane[p] += 5;
    else if (d === 'clear') { G.inf[p] = 0; G.tank[p] = 0; G.plane[p] = 0; }
    else if (d === 'take' && o !== G.player) { capture(p, G.player, o); }
    else if (d === 'control' && o >= 0 && o !== G.player) {
      G.nations[G.player].money = Math.min(G.nations[G.player].money, 500);
      G.player = o; G.nations[o].money = 999999;
      computeNationColors(); paintAll(); buildFlags();
      addLog(`🎖️ Artık ${G.nations[o].name} ülkesini yönetiyorsun.`, 'good');
    }
    sfx('buy'); UI.dirtyPanel = true; UI.dirtyTop = true; needRender = true;
  }
  function playerDiplo(act, o) {
    const me = G.player, n = G.nCount, k = me * n + o;
    if (act === 'war') {
      if (G.truce[k] > 0) { toast(`Ateşkes sürüyor: ${G.truce[k]} gün.`); return; }
      if (relOf(me, o) === ALLY) { toast('Önce ittifakı boz.'); return; }
      declareWar(me, o);
    } else if (act === 'peace') {
      if (aiAcceptsPeace(o, me)) makePeace(me, o);
      else { toast(`${natName(o)} barış teklifini reddetti.`); G.op[o * n + me] -= 2; }
    } else if (act === 'ally') {
      if (G.op[o * n + me] > 20 && relOf(me, o) === PEACE) makeAlliance(me, o);
      else toast(`${natName(o)} ittifakı reddetti. (Görüş: ${Math.round(G.op[o * n + me])})`);
    } else if (act === 'break') {
      setRel(me, o, PEACE); G.op[o * n + me] -= 40; G.truce[k] = G.truce[o * n + me] = 10;
      addLog(`💔 ${natName(o)} ile ittifak bozuldu.`, 'war');
    } else if (act === 'gift') {
      const nat = G.nations[me];
      if (nat.money < 100) { toast('Hediye için 100💰 gerekli.'); return; }
      nat.money -= 100; G.op[o * n + me] = Math.min(100, G.op[o * n + me] + 15);
      toast(`${natName(o)} hediyeni aldı. Görüşü iyileşti.`);
    }
    sfx('click'); UI.dirtyPanel = true; UI.dirtyTop = true;
  }

  // ---------- harita boyama ----------
  let mapCv, mapCtx, img, buf, natRGB = [], natCSS = [], dirtyRect = null;
  const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
  function computeNationColors() {
    natRGB = G.nations.map((nat, i) => {
      if (theme.hue != null) return hsl(theme.hue, theme.s, 0.16 + ((i * 3) % 7) * 0.035 + (isP(i) ? 0.16 : 0));
      return hsl(nat.hue, theme.s, theme.l);
    });
    natCSS = natRGB.map((c) => css(c));
    spriteCache.clear();
  }
  function paintWater() {
    const d = theme.deep, s = theme.shallow, land = map.land, sh = map.shade, nl = map.nearLand, grid = theme.grid;
    for (let i = 0; i < NC; i++) {
      if (land[i]) continue;
      let t = sh[i] / 255; t = t * t; if (nl[i]) t = Math.min(1, t + 0.45);
      let r = d[0] + (s[0] - d[0]) * t, g = d[1] + (s[1] - d[1]) * t, b = d[2] + (s[2] - d[2]) * t;
      if (grid) { const x = i % MW, y = (i / MW) | 0; if (x % 30 === 0 || y % 30 === 0) { r += 10; g += 45; b += 20; } }
      buf[i] = pack(r | 0, g | 0, b | 0);
    }
  }
  function paintProvince(p) {
    const o = G.owner[p], base = o >= 0 ? natRGB[o] : theme.neutral, sel = p === UI.sel;
    const tex = theme.tex, nb = map.nbr, sh = map.shade, px = map.pix, own = G.owner;
    const bd = theme.natBorder, cs = theme.coast, pd = theme.provDark;
    for (let k = map.pStart[p], e = map.pStart[p + 1]; k < e; k++) {
      const i = px[k], nn = nb[i];
      let r, g, b;
      if (nn === -1) { const m = 1 - tex * 0.5 + (tex * sh[i]) / 255; r = base[0] * m; g = base[1] * m; b = base[2] * m; }
      else if (nn === -2) { r = cs[0]; g = cs[1]; b = cs[2]; }
      else if (own[nn] !== o) { r = bd[0]; g = bd[1]; b = bd[2]; }
      else { r = base[0] * pd; g = base[1] * pd; b = base[2] * pd; }
      if (sel) { r += (255 - r) * 0.38; g += (255 - g) * 0.38; b += (255 - b) * 0.38; }
      buf[i] = pack(r > 255 ? 255 : r | 0, g > 255 ? 255 : g | 0, b > 255 ? 255 : b | 0);
    }
    const bb = map.bbox, o4 = p * 4;
    if (!dirtyRect) dirtyRect = [bb[o4], bb[o4 + 1], bb[o4 + 2], bb[o4 + 3]];
    else { dirtyRect[0] = Math.min(dirtyRect[0], bb[o4]); dirtyRect[1] = Math.min(dirtyRect[1], bb[o4 + 1]); dirtyRect[2] = Math.max(dirtyRect[2], bb[o4 + 2]); dirtyRect[3] = Math.max(dirtyRect[3], bb[o4 + 3]); }
  }
  function repaintAround(p) { paintProvince(p); for (const q of map.adj[p]) paintProvince(q); }
  function flushMap() {
    if (!dirtyRect) return;
    const [x0, y0, x1, y1] = dirtyRect;
    mapCtx.putImageData(img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    dirtyRect = null; needRender = true;
  }
  function paintAll() {
    if (!mapCv || mapCv.width !== MW || mapCv.height !== MH) { mapCv = document.createElement('canvas'); mapCv.width = MW; mapCv.height = MH; mapCtx = mapCv.getContext('2d'); img = mapCtx.createImageData(MW, MH); buf = new Uint32Array(img.data.buffer); }
    computeNationColors();
    paintWater();
    for (let p = 0; p < map.P; p++) paintProvince(p);
    dirtyRect = null;
    mapCtx.putImageData(img, 0, 0);
    needRender = true;
  }
  function select(p) {
    const old = UI.sel; UI.sel = p; UI.mode = 'none'; hint(null);
    if (old >= 0) paintProvince(old);
    if (p >= 0) paintProvince(p);
    flushMap(); UI.dirtyPanel = true; UI.panelHTML = ''; needRender = true;
  }

  // ---------- çizim ----------
  const cv = $('#map');
  const ctx = cv.getContext('2d', { alpha: false, desynchronized: true });
  let DPR = 1, VW = 0, VH = 0;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    if (map) { const keep = cam.z; fitCamera(true); cam.z = clamp(keep, cam.min, cam.max); clampCam(); }
    needRender = true;
  }
  function fitCamera(limitsOnly) {
    const top = 48;
    const z = Math.min(VW / MW, (VH - top) / MH) * 1.02;
    cam.min = z * 0.8; cam.max = z * 7;
    if (limitsOnly) return;
    cam.z = z; cam.x = MW / 2 - VW / 2 / z; cam.y = MH / 2 - (VH + top) / 2 / z;
    clampCam(); needRender = true;
  }
  function clampCam() {
    const vw = VW / cam.z, vh = VH / cam.z;
    cam.x = clamp(cam.x, -vw * 0.6, MW - vw * 0.4);
    cam.y = clamp(cam.y, -vh * 0.6, MH - vh * 0.4);
  }
  function focusOn(p, z) {
    cam.z = clamp(z || cam.z, cam.min, cam.max);
    const fy = VH > VW ? 0.3 : 0.5, fx2 = VH > VW ? 0.5 : 0.4;
    cam.x = map.lx[p] - VW * fx2 / cam.z; cam.y = map.ly[p] - VH * fy / cam.z; clampCam(); needRender = true;
  }

  // ---------- bayraklar ve asker sprite'ları ----------
  let flagCv = [], flagURL = [], neutralFlag = null, flagImg = null, flagImgReady = false;
  const spriteCache = new Map();
  if (window.FLAGS_PNG) {
    flagImg = new Image();
    flagImg.onload = () => { flagImgReady = true; if (G && map && map.world) { buildFlags(); UI.panelHTML = ''; UI.dirtyPanel = true; UI.dirtyTop = true; needRender = true; } };
    flagImg.src = window.FLAGS_PNG;
  }
  function drawProcFlag(x, nat) {
    const r = mulberry32(((G.seed * 31) ^ (nat.id * 7919 + 17)) >>> 0);
    const main = css(hsl(nat.hue, 0.75, 0.45));
    const pal = ['#ffffff', '#111111', '#c8102e', '#ffcd00', '#0033a0', '#009a44'];
    let c2 = pal[(r() * pal.length) | 0], c3 = pal[(r() * pal.length) | 0];
    if (c3 === c2) c3 = c2 === '#ffffff' ? '#111111' : '#ffffff';
    const t = (r() * 6) | 0;
    x.fillStyle = main; x.fillRect(0, 0, 48, 32);
    if (t === 0) { x.fillStyle = c2; x.fillRect(0, 11, 48, 10); x.fillStyle = c3; x.fillRect(0, 21, 48, 11); }
    else if (t === 1) { x.fillStyle = c2; x.fillRect(16, 0, 16, 32); x.fillStyle = c3; x.fillRect(32, 0, 16, 32); }
    else if (t === 2) { x.fillStyle = c2; x.fillRect(13, 0, 7, 32); x.fillRect(0, 12, 48, 7); }
    else if (t === 3) { x.fillStyle = c2; x.beginPath(); x.arc(24, 16, 9, 0, 6.283); x.fill(); }
    else if (t === 4) { x.fillStyle = c2; x.beginPath(); x.moveTo(48, 0); x.lineTo(48, 32); x.lineTo(0, 32); x.closePath(); x.fill(); }
    else {
      x.fillStyle = c2; x.fillRect(0, 16, 48, 16);
      x.fillStyle = c3; x.beginPath();
      for (let k = 0; k < 10; k++) { const ang = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 2.6 : 6; x.lineTo(12 + Math.cos(ang) * rr, 8 + Math.sin(ang) * rr); }
      x.closePath(); x.fill();
    }
  }
  function buildFlags() {
    flagCv = G.nations.map((nat) => {
      const c = document.createElement('canvas'); c.width = 48; c.height = 32;
      const x = c.getContext('2d');
      if (map.world && flagImgReady && nat.flag != null) x.drawImage(flagImg, (nat.flag % 16) * 48, Math.floor(nat.flag / 16) * 32, 48, 32, 0, 0, 48, 32);
      else drawProcFlag(x, nat);
      return c;
    });
    flagURL = flagCv.map((c) => { try { return c.toDataURL(); } catch (e) { return ''; } });
    neutralFlag = document.createElement('canvas'); neutralFlag.width = 48; neutralFlag.height = 32;
    const x = neutralFlag.getContext('2d'); x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 48, 32); x.strokeStyle = '#999'; x.lineWidth = 3; x.strokeRect(1, 1, 46, 30);
  }
  const flagFor = (o) => (o >= 0 ? flagCv[o] : neutralFlag) || neutralFlag;
  const flagTag = (o, cls) => (o >= 0 && flagURL[o] ? `<img class="${cls || 'flag'}" src="${flagURL[o]}" alt="">` : '');
  const uniform = (o) => (o >= 0 ? natRGB[o] : [150, 150, 150]);
  function soldierSprite(o, frame, flip) {
    const key = 's' + o + '_' + frame + '_' + flip;
    let c = spriteCache.get(key); if (c) return c;
    const S = 3; c = document.createElement('canvas'); c.width = 10 * S; c.height = 16 * S;
    const x = c.getContext('2d'); x.scale(S, S);
    if (flip) { x.translate(10, 0); x.scale(-1, 1); }
    const col = uniform(o);
    x.lineCap = 'round';
    x.strokeStyle = '#2b2f22'; x.lineWidth = 1.6; x.beginPath();
    if (frame) { x.moveTo(4.2, 11); x.lineTo(3, 15.3); x.moveTo(5.8, 11); x.lineTo(7, 15.3); }
    else { x.moveTo(4.4, 11); x.lineTo(4.5, 15.3); x.moveTo(5.6, 11); x.lineTo(5.6, 15.3); }
    x.stroke();
    x.fillStyle = '#5b6340'; x.fillRect(3, 6, 4, 5.4);
    x.fillStyle = css(col); x.fillRect(3, 9, 4, 1.2);
    x.strokeStyle = '#1d1d1d'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(2.4, 9.6); x.lineTo(9.7, 6.2); x.stroke();
    x.strokeStyle = '#4a5234'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(5, 7); x.lineTo(7.6, 8); x.stroke();
    x.fillStyle = '#e2b48c'; x.beginPath(); x.arc(5, 4.7, 1.7, 0, 6.283); x.fill();
    x.fillStyle = css(col); x.beginPath(); x.arc(5, 4.2, 2.2, Math.PI, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 0.5; x.stroke();
    spriteCache.set(key, c); return c;
  }
  function tankSprite(o, flip) {
    const key = 't' + o + '_' + flip;
    let c = spriteCache.get(key); if (c) return c;
    const S = 3; c = document.createElement('canvas'); c.width = 22 * S; c.height = 12 * S;
    const x = c.getContext('2d'); x.scale(S, S);
    if (flip) { x.translate(22, 0); x.scale(-1, 1); }
    const col = uniform(o), dk = col.map((v) => (v * 0.7) | 0);
    x.fillStyle = '#262626'; x.beginPath(); x.moveTo(1.5, 7); x.lineTo(20.5, 7); x.lineTo(19, 11.5); x.lineTo(3, 11.5); x.closePath(); x.fill();
    x.fillStyle = '#5a5a5a'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(4.5 + k * 3.25, 9.4, 1.1, 0, 6.283); x.fill(); }
    x.fillStyle = css(col); x.fillRect(2, 4.4, 18, 3);
    x.fillStyle = css(dk); x.fillRect(7, 1.6, 7.5, 3.2);
    x.strokeStyle = '#333'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(14, 2.9); x.lineTo(21.6, 2.9); x.stroke();
    spriteCache.set(key, c); return c;
  }
  function drawSquad(o, x, y, dir, inf, tank, plane, t, fighting, sc) {
    const total = inf + tank + plane;
    const flip = dir < 0 ? 1 : 0;
    const nS = inf > 0 ? Math.min(6, 1 + Math.floor(Math.log2(1 + inf))) : 0;
    const nT = tank > 0 ? (tank >= 8 ? 2 : 1) : 0;
    const sw = 10 * sc, sh = 16 * sc;
    for (let k = 0; k < nT; k++) {
      ctx.drawImage(tankSprite(o, flip), x - dir * (16 + k * 15) * sc - 11 * sc, y - 9 * sc + k * 6 * sc, 22 * sc, 12 * sc);
    }
    for (let k = 0; k < nS; k++) {
      const col = k >> 1, row = k & 1;
      const fx = x - dir * (3 + col * 7 + row * 3) * sc - sw / 2, fy = y - sh + (row ? 3 : -2) * sc;
      const frame = fighting ? 0 : ((t * 6 + k * 0.7) | 0) & 1;
      const bob = fighting ? 0 : Math.abs(Math.sin(t * 9 + k)) * 1.2 * sc;
      ctx.drawImage(soldierSprite(o, frame, flip), fx, fy - bob, sw, sh);
      if (fighting && ((t * 9 + k * 1.7) % 2) < 0.35) {
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(fx + sw / 2 + dir * 5.5 * sc, fy + 6 * sc, 2.2 * sc, 0, 6.283); ctx.fill();
      }
    }
    if (plane > 0) {
      const px = x - dir * 6 * sc, py = y - 30 * sc;
      ctx.save(); ctx.translate(px, py); ctx.scale(dir * sc, sc);
      ctx.fillStyle = o >= 0 ? natCSS[o] : '#999'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // bayraktar
    const px = x + dir * 5 * sc, top = y - 27 * sc;
    ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 1.5 * sc;
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, top); ctx.stroke();
    const fw = 16 * sc, fh = 11 * sc, fx = dir > 0 ? px - fw : px, wave = Math.sin(t * 7 + x * 0.05) * 1.1 * sc;
    ctx.drawImage(flagFor(o), fx, top + wave, fw, fh);
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 0.8; ctx.strokeRect(fx, top + wave, fw, fh);
    if (total > 0) {
      const label = fmt(total), w = label.length * 6 + 6, ly2 = top - 9 * sc;
      ctx.fillStyle = theme.badge; ctx.fillRect(px - w / 2, ly2 - 6, w, 12);
      ctx.fillStyle = theme.text; ctx.fillText(label, px, ly2 + 0.5);
    }
  }

  let sweepA = 0;
  function render(time) {
    const z = cam.z * DPR;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = css(theme.deep); ctx.fillRect(0, 0, cv.width, cv.height);
    if (!map || !G) return;
    let sx = 0, sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * shake * DPR; sy = (Math.random() - 0.5) * shake * DPR; }
    ctx.setTransform(z, 0, 0, z, -cam.x * z + sx, -cam.y * z + sy);
    ctx.imageSmoothingEnabled = cam.z < 2.2;
    ctx.drawImage(mapCv, 0, 0);
    const lx = map.lx, ly = map.ly;
    // deniz yolları
    ctx.strokeStyle = theme.link; ctx.lineWidth = 1.4 / cam.z; ctx.setLineDash([5 / cam.z, 4 / cam.z]);
    ctx.beginPath();
    for (const [a, b] of map.sea) {
      const dx = wdx(a, b);
      ctx.moveTo(lx[a], ly[a]); ctx.lineTo(lx[a] + dx, ly[b]);
      if (Math.abs(lx[b] - lx[a]) > MW / 2) { ctx.moveTo(lx[b], ly[b]); ctx.lineTo(lx[b] - dx, ly[a]); }
    }
    ctx.stroke();
    ctx.setLineDash([]);
    const sel = UI.sel;
    if (sel >= 0 && UI.mode === 'air') {
      ctx.strokeStyle = 'rgba(255,90,60,.9)'; ctx.fillStyle = 'rgba(255,90,60,.08)'; ctx.lineWidth = 2 / cam.z;
      ctx.beginPath(); ctx.arc(lx[sel], ly[sel], AIR_RANGE, 0, 6.283); ctx.fill(); ctx.stroke();
    }
    // ekran koordinatları
    ctx.setTransform(DPR, 0, 0, DPR, sx * 0, sy * 0);
    const cz = cam.z, cx = cam.x, cy = cam.y;
    const pulse = 0.5 + 0.5 * Math.sin(time / 180);
    const own = G.owner, me = G.player;
    if (sel >= 0 && UI.order && own[sel] === me && !G.observer && UI.mode === 'none') {
      ctx.lineWidth = 2.5;
      for (const q of map.adj[sel]) {
        const o = own[q];
        const ok = o === me ? 'rgba(90,220,120,' : canAttack(me, o) ? 'rgba(255,80,60,' : null;
        if (!ok) continue;
        ctx.strokeStyle = ok + (0.45 + pulse * 0.5) + ')';
        ctx.beginPath(); ctx.arc((lx[q] - cx) * cz, (ly[q] - cy) * cz, 14 + pulse * 3, 0, 6.283); ctx.stroke();
      }
    }
    // rozetler
    ctx.font = 'bold 10px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const neutralCss = css(theme.neutral);
    const P = map.P, inf = G.inf, tank = G.tank, plane = G.plane;
    for (let p = 0; p < P; p++) {
      const x = (lx[p] - cx) * cz, y = (ly[p] - cy) * cz;
      if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue;
      const tot = inf[p] + tank[p] + plane[p], o = own[p];
      const isCap = o >= 0 && G.nations[o].capital === p;
      if (map.world && p !== sel && map.psize[p] * cz * cz < (isCap ? 50 : 110)) {
        ctx.fillStyle = o >= 0 ? natCSS[o] : neutralCss; ctx.fillRect(x - 2, y - 2, 4, 4); continue;
      }
      const r = tot >= 1000 ? 13 : tot >= 100 ? 11 : 9;
      ctx.fillStyle = theme.badge; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = o >= 0 ? natCSS[o] : neutralCss; ctx.stroke();
      ctx.fillStyle = theme.text; ctx.fillText(fmt(tot), x, y + 0.5);
      if (isCap) {
        const fc = flagCv[o];
        if (fc && cz > 0.55) { ctx.drawImage(fc, x - 8, y - r - 13, 16, 11); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.strokeRect(x - 8, y - r - 13, 16, 11); }
        else { ctx.fillStyle = '#ffd34d'; ctx.fillText('★', x, y - r - 5); }
      }
      if (G.fort[p]) { ctx.fillStyle = '#c9d3dd'; ctx.fillRect(x - r - 5, y - 3, 4, 6); }
      if (G.oil[p] && cz > 1.2) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + r + 3, y, 2.4, 0, 6.283); ctx.fill(); }
    }
    // birlikler: bayraklı mangalar
    ctx.font = 'bold 9px system-ui,sans-serif';
    const sc = clamp(0.75 + cz * 0.22, 0.85, 1.6), tsec = time / 1000;
    for (const a of armies) {
      if (!a.on) continue;
      const x = (a.x - cx) * cz, y = (a.y - cy) * cz;
      if (x < -60 || y < -60 || x > VW + 60 || y > VH + 60) continue;
      const nxp = a.path[a.i + 1];
      let dxw = lx[nxp] - a.x;
      if (map.world) { if (dxw > MW / 2) dxw -= MW; else if (dxw < -MW / 2) dxw += MW; }
      const tx = x + dxw * cz, ty = (ly[nxp] - cy) * cz, dir = dxw >= 0 ? 1 : -1;
      const fighting = a.fight > 0;
      if (!fighting) {
        ctx.strokeStyle = natCSS[a.owner]; ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      } else {
        const d = own[nxp];
        drawSquad(d, tx - dir * 10 * sc, ty + 4 * sc, -dir, G.inf[nxp], G.tank[nxp], 0, tsec, true, sc * 0.9);
      }
      drawSquad(a.owner, x, y, dir, a.inf, a.tank, a.plane, tsec, fighting, sc);
      if (fighting) {
        ctx.fillStyle = '#ff4d3d'; ctx.font = 'bold 12px system-ui,sans-serif';
        ctx.fillText('⚔', (x + tx) / 2, (y + ty) / 2 - 18 * sc + Math.sin(tsec * 8) * 2);
        ctx.font = 'bold 9px system-ui,sans-serif';
      }
    }
    // uçak / füze
    for (const s of strikes) {
      if (!s.on) continue;
      const x = (s.x - cx) * cz, y = (s.y - cy) * cz;
      if (s.type === 'air') {
        const ang = Math.atan2(s.ty - s.sy, s.tx - s.sx);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = natCSS[s.owner]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = '#fff'; ctx.shadowColor = '#ff5a1f'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,160,80,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo((s.sx - cx) * cz, (s.sy - cy) * cz); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    // patlamalar
    for (const f of fx) {
      if (!f.on) continue;
      ctx.globalAlpha = f.life / f.max; ctx.fillStyle = f.c;
      const r = f.r * Math.max(1, cz * 0.8);
      ctx.fillRect((f.x - cx) * cz - r / 2, (f.y - cy) * cz - r / 2, r, r);
    }
    ctx.globalAlpha = 1;
    // radar taraması
    if (theme.sweep) {
      sweepA = (time / 1400) % 6.283;
      const rx = VW / 2, ry = VH / 2, R = Math.hypot(VW, VH) / 2;
      ctx.strokeStyle = 'rgba(80,255,140,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(sweepA) * R, ry + Math.sin(sweepA) * R); ctx.stroke();
      ctx.fillStyle = 'rgba(80,255,140,.06)';
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.arc(rx, ry, R, sweepA - 0.5, sweepA); ctx.closePath(); ctx.fill();
    }
  }

  // ---------- ana döngü ----------
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsT = 0;
  function frame(now) {
    const dtReal = Math.min(0.1, (now - last) / 1000); last = now;
    if (G && map) {
      const running = G.phase === 'play' && !G.over && !(UI.modal && !G.demo) && G.speed > 0;
      if (running) {
        const dd = dtReal * G.speed;
        G.dayFrac += dd;
        if (G.dayFrac >= 1) { G.dayFrac -= 1; dailyTick(); if (G.dayFrac > 1) G.dayFrac = 0; }
        updateArmies(dd); updateStrikes(dd);
        needRender = true;
      }
      updateFx(dtReal);
      flushMap();
      if (UI.sel >= 0 && UI.order) needRender = true;
      if (theme.sweep) needRender = true;
      if (needRender) { render(now); needRender = false; }
      if (now - UI.topT > 250 && UI.dirtyTop) { UI.topT = now; renderTop(); }
      if (now - UI.panelT > 400 && UI.dirtyPanel) { UI.panelT = now; renderPanel(); }
    }
    if (settings.fps) {
      fpsAcc += dtReal; fpsN++;
      if (now - fpsT > 500) { $('#fps').textContent = Math.round(fpsN / fpsAcc) + ' FPS'; fpsAcc = 0; fpsN = 0; fpsT = now; }
    }
    requestAnimationFrame(frame);
  }
  const FIGHT_TIME = 0.8;
  function updateArmies(dd) {
    const mv = ARMY_SPEED * dd, lx = map.lx, ly = map.ly;
    for (const a of armies) {
      if (!a.on) continue;
      let nx = a.path[a.i + 1];
      let hostile = G.owner[nx] !== a.owner && canAttack(a.owner, G.owner[nx]);
      if (a.fight > 0) {
        if (hostile) {
          a.fight -= dd;
          if (a.fight > 0) {
            if (Math.random() < dd * 5) explode(lx[nx] - a.dir * 6 + (Math.random() - 0.5) * 10, ly[nx] + (Math.random() - 0.5) * 10, 0.3, a.owner);
            continue;
          }
          a.fight = 0; a.i++; arriveNode(a, nx); continue;
        }
        a.fight = 0;
      }
      a.t += mv;
      while (a.on) {
        nx = a.path[a.i + 1];
        hostile = G.owner[nx] !== a.owner && canAttack(a.owner, G.owner[nx]);
        const stop = hostile ? a.len * 0.72 : a.len;
        if (a.t < stop) break;
        if (hostile) { a.t = stop; a.fight = FIGHT_TIME; break; }
        a.t -= a.len; a.i++;
        arriveNode(a, nx);
        if (!a.on) break;
        if (a.i >= a.path.length - 1) { a.on = false; break; }
        a.len = segLen(a.path[a.i], a.path[a.i + 1]);
      }
      if (!a.on) continue;
      const p0 = a.path[a.i], p1 = a.path[a.i + 1], f = a.t / a.len, dx = wdx(p0, p1);
      let x = lx[p0] + dx * f;
      if (x < 0) x += MW; else if (x >= MW) x -= MW;
      a.x = x; a.y = ly[p0] + (ly[p1] - ly[p0]) * f; a.dir = dx >= 0 ? 1 : -1;
    }
  }

  // ---------- arayüz ----------
  function dateStr() { const d = new Date(Date.UTC(2030, 0, 1 + G.day)); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
  function renderTop() {
    UI.dirtyTop = false;
    if (!G) return;
    const me = G.player >= 0 && !G.observer ? G.nations[G.player] : null;
    const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
    if (me) {
      set('#natName', me.short); $('#natSwatch').style.background = natCSS[G.player];
      const nf = $('#natFlag'), fu = flagURL[G.player] || '';
      if (nf.getAttribute('src') !== fu) nf.setAttribute('src', fu);
      nf.classList.toggle('hidden', !fu);
      set('#stMoney', G.sandbox ? '∞' : fmt(me.money)); set('#stIncome', (me.net >= 0 ? '+' : '') + fmt(me.net) + '/gün');
      $('#stIncome').className = me.net >= 0 ? 'pos' : 'neg';
      set('#stProv', me.pc + '/' + map.P); set('#stPower', fmt(me.power));
      $('#topbar').classList.remove('observer');
    } else {
      set('#natName', G.phase === 'pick' ? 'Ülke seç' : 'Gözlemci'); $('#natSwatch').style.background = '#888'; $('#natFlag').classList.add('hidden');
      $('#topbar').classList.add('observer');
      const alive = G.nations.filter((x) => x.alive).length;
      set('#stMoney', '—'); set('#stIncome', ''); set('#stProv', alive + ' ülke'); set('#stPower', '—');
    }
    set('#stDate', dateStr());
    document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', +b.dataset.speed === G.speed));
  }
  function relTag(o) {
    if (o < 0 || G.observer || G.player < 0 || o === G.player) return '';
    const r = relOf(G.player, o);
    return r === WAR ? ' <i class="tag war">SAVAŞ</i>' : r === ALLY ? ' <i class="tag ally">MÜTTEFİK</i>' : ' <i class="tag peace">BARIŞ</i>';
  }
  function renderPanel() {
    UI.dirtyPanel = false;
    const el = $('#panel'), p = UI.sel;
    if (p < 0 || !G || G.phase === 'pick') { if (!el.classList.contains('hidden')) el.classList.add('hidden'); UI.panelHTML = ''; return; }
    const o = G.owner[p], nat = o >= 0 ? G.nations[o] : null, mine = o === G.player && !G.observer;
    const isCap = nat && nat.capital === p;
    let h = `<div class="ph">${o >= 0 && flagURL[o] ? flagTag(o, 'flag big') : `<span class="sw" style="background:${o >= 0 ? natCSS[o] : css(theme.neutral)}"></span>`}<div class="pt"><b>${esc(map.names[p])}${isCap ? ' ★' : ''}</b><small>${nat ? esc(nat.name) : 'Bağımsız Bölge'}${relTag(o)}</small></div><button class="x" data-act="close" aria-label="Kapat">✕</button></div>`;
    h += '<div class="units">' + UNITS.map((u) => `<div><span>${u.icon}</span><b>${fmt(G[u.key][p])}</b><small>${u.name}</small></div>`).join('') + '</div>';
    h += `<div class="pw">⚔️ Saldırı <b>${fmt(atkPow(p))}</b> · 🛡️ Savunma <b>${fmt(defPow(p))}</b></div>`;
    h += `<div class="bld">🏭 Fabrika ${G.fac[p]}/3 · 🏰 Sığınak ${G.fort[p]}/3${G.oil[p] ? ' · 🛢️ Petrol' : ''}</div>`;
    if (mine) {
      const money = G.nations[G.player].money;
      h += '<div class="sec">Asker Al</div><div class="grid3">' + UNITS.map((u, i) => `<button data-act="buy" data-u="${i}" data-n="1" ${money < u.cost ? 'disabled' : ''}>+1 ${u.icon}<small>${u.cost}💰</small></button>`).join('') + '</div>';
      h += '<div class="grid3">' + UNITS.map((u, i) => `<button data-act="buy" data-u="${i}" data-n="5" ${money < u.cost * 5 ? 'disabled' : ''}>+5 ${u.icon}<small>${u.cost * 5}💰</small></button>`).join('') + '</div>';
      const fc = facCost(G.fac[p]), tc = fortCost(G.fort[p]);
      h += `<div class="sec">İnşa Et</div><div class="grid2"><button data-act="fac" ${G.fac[p] >= 3 || money < fc ? 'disabled' : ''}>🏭 Fabrika<small>${G.fac[p] >= 3 ? 'MAKS' : fc + '💰'}</small></button><button data-act="fort" ${G.fort[p] >= 3 || money < tc ? 'disabled' : ''}>🏰 Sığınak<small>${G.fort[p] >= 3 ? 'MAKS' : tc + '💰'}</small></button></div>`;
      h += `<div class="sec">Ordu Gönder</div><div class="sendrow">${[0.25, 0.5, 0.75, 1].map((v) => `<button class="chip ${UI.pct === v ? 'on' : ''}" data-act="pct" data-v="${v}">%${v * 100}</button>`).join('')}<button class="chip ${UI.order ? 'on' : ''}" data-act="order" title="Emir modu">🎯</button></div>`;
      const cd = G.nations[G.player].missileCd;
      h += `<div class="grid2"><button data-act="air" class="${UI.mode === 'air' ? 'on' : ''}" ${G.plane[p] ? '' : 'disabled'}>✈️ Hava Saldırısı<small>${G.plane[p]} uçak</small></button><button data-act="missile" class="${UI.mode === 'missile' ? 'on' : ''}" ${money < MISSILE_COST || cd > 0 || G.nations[G.player].capital < 0 ? 'disabled' : ''}>🚀 Füze<small>${cd > 0 ? cd + ' gün' : MISSILE_COST + '💰'}</small></button></div>`;
      h += '<p class="tip">Hedef bölgeye dokunarak asker gönder. Yeşil: kendi bölgen, kırmızı: saldırılabilir.</p>';
    } else if (!G.observer && G.player >= 0 && o >= 0 && G.nations[G.player].alive) {
      const r = relOf(G.player, o), n = G.nCount, tr = G.truce[G.player * n + o];
      h += `<div class="pw">Görüşü: <b>${Math.round(G.op[o * n + G.player])}</b> · Güç: <b>${fmt(nat.power)}</b> · Bölge: <b>${nat.pc}</b></div><div class="grid2">`;
      if (r === WAR) h += '<button data-act="dip" data-d="peace" class="good">🕊️ Barış Teklif Et</button>';
      if (r === PEACE) h += `<button data-act="dip" data-d="war" class="bad" ${tr > 0 ? 'disabled' : ''}>⚔️ Savaş İlan Et${tr > 0 ? `<small>Ateşkes ${tr} gün</small>` : ''}</button><button data-act="dip" data-d="ally" class="good">🤝 İttifak Öner</button>`;
      if (r === ALLY) h += '<button data-act="dip" data-d="break" class="bad">💔 İttifakı Boz</button>';
      h += '<button data-act="dip" data-d="gift">🎁 Hediye<small>100💰</small></button></div>';
    } else if (o < 0 && !G.observer) {
      h += '<p class="tip">Bağımsız bölgelere savaş ilan etmeden saldırabilirsin.</p>';
    }
    if (G.sandbox && G.player >= 0) {
      h += '<div class="sec">🏖️ Kum Havuzu</div><div class="grid3"><button data-act="sb" data-d="inf">+10 🪖</button><button data-act="sb" data-d="tank">+5 🛡️</button><button data-act="sb" data-d="plane">+5 ✈️</button></div><div class="grid3">';
      h += `<button data-act="sb" data-d="clear">🧹 Boşalt</button><button data-act="sb" data-d="take" ${mine ? 'disabled' : ''}>🏳️ Bana ver</button><button data-act="sb" data-d="control" ${o < 0 || mine ? 'disabled' : ''}>🎖️ Yönet</button></div>`;
    }
    if (h !== UI.panelHTML) { el.innerHTML = h; UI.panelHTML = h; }
    el.classList.remove('hidden');
  }
  $('#panel').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled || !G) return;
    const act = b.dataset.act, p = UI.sel;
    if (act === 'close') { select(-1); return; }
    if (p < 0) return;
    if (act === 'buy') playerBuy(p, +b.dataset.u, +b.dataset.n);
    else if (act === 'fac' || act === 'fort') playerBuild(p, act);
    else if (act === 'pct') { UI.pct = +b.dataset.v; UI.dirtyPanel = true; }
    else if (act === 'order') { UI.order = !UI.order; UI.dirtyPanel = true; needRender = true; }
    else if (act === 'air') { UI.mode = UI.mode === 'air' ? 'none' : 'air'; hint(UI.mode === 'air' ? '✈️ Menzil içindeki düşman bölgesine dokun' : null); needRender = true; UI.dirtyPanel = true; }
    else if (act === 'missile') { UI.mode = UI.mode === 'missile' ? 'none' : 'missile'; hint(UI.mode === 'missile' ? '🚀 Füze hedefini seç (savaşta olduğun herhangi bir bölge)' : null); UI.dirtyPanel = true; }
    else if (act === 'dip') playerDiplo(b.dataset.d, G.owner[p]);
    else if (act === 'sb' && G.sandbox) sandboxAct(b.dataset.d, p);
    UI.panelT = 0; renderPanel();
  });

  // log
  function addLog(msg, cls) {
    if (!G || G.demo) return;
    if (cls === 'dim' && !G.observer && Math.random() < 0.5) return;
    const el = $('#log'), d = document.createElement('div');
    d.className = 'li ' + (cls || ''); d.textContent = msg;
    el.appendChild(d);
    while (el.children.length > 5) el.removeChild(el.firstChild);
    setTimeout(() => { d.classList.add('fade'); setTimeout(() => d.remove(), 600); }, 9000);
  }
  let toastT = 0;
  function toast(msg) {
    const t = $('#toast'); t.innerHTML = esc(msg); t.className = 'show';
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'hidden'; }, 2600);
  }
  function hint(msg, html) {
    const h = $('#hint');
    if (!msg) { h.className = 'hidden'; return; }
    h.innerHTML = esc(msg) + (html || ''); h.className = '';
  }
  // teklifler
  function queueOffer(of) { if (UI.offers.some((x) => x.kind === of.kind && x.from === of.from)) return; UI.offers.push(of); showOffer(); }
  function showOffer() {
    if (UI.toastOffer || !UI.offers.length) return;
    const of = UI.offers.shift(); UI.toastOffer = of;
    const el = $('#offer');
    const txt = of.kind === 'peace' ? `🕊️ ${natName(of.from)} barış teklif ediyor.` : `🤝 ${natName(of.from)} ittifak teklif ediyor.`;
    el.innerHTML = `<span>${esc(txt)}</span><button data-a="yes" class="good">Kabul</button><button data-a="no" class="bad">Reddet</button>`;
    el.className = 'show'; sfx('alert');
    of.timer = setTimeout(() => resolveOffer(false), 20000);
  }
  function resolveOffer(yes) {
    const of = UI.toastOffer; if (!of) return;
    clearTimeout(of.timer); UI.toastOffer = null; $('#offer').className = 'hidden';
    if (yes && G && G.nations[of.from].alive) {
      if (of.kind === 'peace' && relOf(G.player, of.from) === WAR) makePeace(G.player, of.from);
      if (of.kind === 'ally' && relOf(G.player, of.from) === PEACE) makeAlliance(G.player, of.from);
    } else if (G) G.op[of.from * G.nCount + G.player] -= 10;
    UI.dirtyPanel = true;
    setTimeout(showOffer, 400);
  }
  $('#offer').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) resolveOffer(b.dataset.a === 'yes'); });

  // ---------- modallar ----------
  const newOpts = { mapType: 'world', size: 'medium', nations: 8, difficulty: 'normal', mode: 'commander', seed: (Math.random() * 1e6) | 0 };
  function showModal(html, cls) { const m = $('#modal'); $('#modalBox').innerHTML = html; $('#modalBox').className = 'box ' + (cls || ''); m.className = ''; UI.modal = true; }
  function closeModal() { $('#modal').className = 'hidden'; UI.modal = false; needRender = true; }
  function menuMain() {
    const has = !!store.get(SAVE_KEY);
    showModal(`<div class="title"><div class="logo">SAVAGE<span>FRONT</span></div><p>Modern Savaş Stratejisi</p></div>
      <div class="menu">
        ${has ? '<button data-act="load" class="primary">▶ Devam Et</button>' : ''}
        <button data-act="new" class="${has ? '' : 'primary'}">⚔️ Yeni Oyun</button>
        <button data-act="newobs">👁️ Gözlemci Modu</button>
        <button data-act="settings">⚙️ Ayarlar</button>
        <button data-act="help">❓ Nasıl Oynanır</button>
        <a class="btnlink" href="index.html">🎯 Modern Cephe Moduna Dön</a>
      </div><p class="ver">v1.1 · Gerçek dünya haritası · Çevrimdışı oynanır</p>`, 'main');
  }
  function optRow(label, key, items) {
    return `<div class="orow"><label>${label}</label><div class="opts">${items.map(([v, t]) => `<button class="opt ${String(newOpts[key]) === String(v) ? 'on' : ''}" data-act="opt" data-k="${key}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
  }
  function menuNew() {
    showModal(`<h2>Yeni Oyun</h2>
      ${optRow('Harita', 'mapType', [['world', '🌍 Gerçek Dünya'], ['random', '🎲 Rastgele']])}
      ${optRow('Mod', 'mode', [['commander', '🎖️ Komutan'], ['sandbox', '🏖️ Kum Havuzu'], ['observer', '👁️ Gözlemci']])}
      <p class="tip">${newOpts.mode === 'sandbox' ? 'Kum Havuzu: sınırsız para, savaş ilanı gerekmeden her ülkeye saldır, her bölgeye asker ekle, istediğin ülkeye geç. Oyun bitmez.' : newOpts.mode === 'observer' ? 'Gözlemci: ülkeler kendi kendine savaşır, sen izlersin.' : 'Komutan: bir ülke seç, haritanın %75\'ini fethet.'}</p>
      ${optRow(newOpts.mapType === 'world' ? 'Bölge yoğunluğu' : 'Harita boyutu', 'size', Object.entries(SIZES).map(([k, v]) => [k, v.name]))}
      ${newOpts.mapType === 'world' ? '' : optRow('Ülke sayısı', 'nations', [[6, '6'], [8, '8'], [10, '10'], [12, '12']])}
      ${optRow('Zorluk', 'difficulty', Object.entries(DIFF).map(([k, v]) => [k, v.name]))}
      <div class="orow"><label>Harita kodu</label><div class="opts"><input id="seedIn" type="number" value="${newOpts.seed}" inputmode="numeric"><button class="opt" data-act="dice">🎲</button></div></div>
      <div class="menu row"><button data-act="back">← Geri</button><button data-act="start" class="primary">Başla</button></div>`);
  }
  function menuGame() {
    showModal(`<h2>Menü</h2><div class="menu">
      <button data-act="resume" class="primary">▶ Devam</button>
      ${G && !G.demo && !G.over ? '<button data-act="save">💾 Kaydet</button>' : ''}
      ${store.get(SAVE_KEY) ? '<button data-act="load">📂 Kayıtlı Oyunu Yükle</button>' : ''}
      <button data-act="diplo">🤝 Diplomasi & Sıralama</button>
      <button data-act="settings">⚙️ Ayarlar</button>
      <button data-act="help">❓ Nasıl Oynanır</button>
      <button data-act="new">⚔️ Yeni Oyun</button>
      <button data-act="home">🏠 Ana Menü</button></div>`);
  }
  let settingsBack = 'main';
  function menuSettings() {
    showModal(`<h2>Ayarlar</h2>
      <div class="orow"><label>Tema</label><div class="opts themes">${Object.entries(THEMES).map(([k, t]) => `<button class="opt th-${k} ${settings.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}"><i style="background:${css(t.shallow)};border-color:${css(t.natBorder)}"></i>${t.name}</button>`).join('')}</div></div>
      <div class="orow"><label>Ses</label><div class="opts"><button class="opt ${settings.sound ? 'on' : ''}" data-act="set" data-k="sound" data-v="1">Açık</button><button class="opt ${!settings.sound ? 'on' : ''}" data-act="set" data-k="sound" data-v="0">Kapalı</button></div></div>
      <div class="orow"><label>Efektler</label><div class="opts"><button class="opt ${settings.fx === 'high' ? 'on' : ''}" data-act="set" data-k="fx" data-v="high">Yüksek</button><button class="opt ${settings.fx === 'low' ? 'on' : ''}" data-act="set" data-k="fx" data-v="low">Düşük (hızlı)</button></div></div>
      <div class="orow"><label>FPS göstergesi</label><div class="opts"><button class="opt ${settings.fps ? 'on' : ''}" data-act="set" data-k="fps" data-v="1">Açık</button><button class="opt ${!settings.fps ? 'on' : ''}" data-act="set" data-k="fps" data-v="0">Kapalı</button></div></div>
      <div class="menu row"><button data-act="sback" class="primary">Tamam</button></div>`);
  }
  function menuHelp() {
    showModal(`<h2>Nasıl Oynanır</h2><div class="help">
      <p><b>Haritalar:</b> 🌍 Gerçek Dünya haritasında 170'ten fazla gerçek ülke kendi bayrağıyla yer alır. 🎲 Rastgele haritada her oyunda yeni kıtalar ve ülkeler oluşur.</p>
      <p><b>Modlar:</b> 🎖️ Komutan normal oyundur. 🏖️ Kum Havuzu'nda para sınırsızdır, savaş ilanı gerekmeden her ülkeye saldırabilir, her bölgeye asker ekleyebilir ve istediğin ülkeye geçebilirsin. 👁️ Gözlemci modunda ülkeler kendi aralarında savaşır.</p>
      <p><b>Saldırılar:</b> Ordular bayraklarını taşıyan asker mangaları ve tanklar olarak yürür. Hedefe varınca iki taraf bayraklarıyla karşı karşıya çatışır, sonra savaşın sonucu belirlenir.</p>
      <p><b>Amaç:</b> Haritadaki bölgelerin <b>%75</b>'ini ele geçir. Tüm bölgelerini kaybedersen oyun biter.</p>
      <p><b>Bölge seçimi:</b> Kendi bölgene dokun. Yeşil halkalı bölgeler asker taşıyabileceğin, kırmızı halkalılar saldırabileceğin hedeflerdir. Hedefe dokunduğunda seçili yüzde kadar ordu yola çıkar. Kendi topraklarının içinden uzak bölgelere de ordu gönderebilirsin.</p>
      <p><b>Birlikler:</b> 🪖 Piyade ucuz ve iyi savunur. 🛡️ Tank güçlü saldırır. ✈️ Uçak orduya katılır, ayrıca menzildeki hedeflere hava saldırısı yapar.</p>
      <p><b>Ekonomi:</b> Her bölge gelir getirir. 🏭 Fabrika geliri, 🛢️ petrol ek geliri artırır. Birliklerin günlük bakım masrafı vardır. Hazine sıfırlanırsa askerler firar eder.</p>
      <p><b>Savunma:</b> 🏰 Sığınaklar savunmayı her seviyede %35 artırır. Başkentler (★) ekstra savunma ve gelir sağlar. Başkent düşerse hazinenin %30'u kaybedilir.</p>
      <p><b>Diplomasi:</b> Gri bölgeler bağımsızdır ve serbestçe saldırılabilir. Diğer ülkelere saldırmak için savaş ilan et. Barış, ittifak ve hediye ile ilişkileri yönet. Müttefikler savaşa birlikte girer.</p>
      <p><b>🚀 Füze:</b> ${MISSILE_COST}💰 karşılığında savaşta olduğun herhangi bir bölgedeki birliklerin %65'ini yok eder.</p>
      <p><b>Kontroller:</b> Sürükleyerek kaydır, iki parmakla ya da tekerlekle yakınlaştır. Masaüstünde Boşluk duraklatır, 1-4 hız, Esc seçimi kaldırır.</p>
      </div><div class="menu row"><button data-act="sback" class="primary">Tamam</button></div>`);
  }
  function menuDiplo() {
    const n = G.nCount, me = G.player, obs = G.observer || me < 0;
    const rows = G.nations.slice().sort((a, b) => (b.alive - a.alive) || b.pc - a.pc || b.power - a.power);
    const maxP = Math.max(1, ...rows.map((r) => r.power));
    let h = '<h2>Diplomasi & Sıralama</h2><div class="dlist">';
    rows.forEach((nat, idx) => {
      const i = nat.id;
      let rel = '', acts = '';
      if (!nat.alive) rel = '<i class="tag dead">YOK OLDU</i>';
      else if (i === me && !obs) rel = '<i class="tag you">SEN</i>';
      else if (!obs) {
        const r = relOf(me, i), tr = G.truce[me * n + i];
        rel = (r === WAR ? '<i class="tag war">SAVAŞ</i>' : r === ALLY ? '<i class="tag ally">MÜTTEFİK</i>' : '<i class="tag peace">BARIŞ</i>') + ` <small>Görüş ${Math.round(G.op[i * n + me])}</small>`;
        if (G.nations[me].alive) {
          if (r === WAR) acts = `<button data-act="dp" data-d="peace" data-o="${i}" class="good">🕊️ Barış</button>`;
          if (r === PEACE) acts = `<button data-act="dp" data-d="war" data-o="${i}" class="bad" ${tr > 0 ? 'disabled' : ''}>⚔️ ${tr > 0 ? tr + 'g' : 'Savaş'}</button><button data-act="dp" data-d="ally" data-o="${i}" class="good">🤝</button>`;
          if (r === ALLY) acts = `<button data-act="dp" data-d="break" data-o="${i}" class="bad">💔</button>`;
          acts += `<button data-act="dp" data-d="gift" data-o="${i}">🎁</button>`;
        }
      } else {
        const wars = []; for (let j = 0; j < n; j++) if (j !== i && G.nations[j].alive && relOf(i, j) === WAR) wars.push(G.nations[j].short);
        rel = wars.length ? `<small>Savaşta: ${esc(wars.join(', '))}</small>` : '<small>Barışta</small>';
      }
      h += `<div class="drow ${nat.alive ? '' : 'dead'}"><span class="rk">${idx + 1}</span>${flagURL[i] ? flagTag(i) : `<span class="sw" style="background:${natCSS[i]}"></span>`}
        <div class="dn"><b>${esc(nat.name)}</b><div class="bar"><i style="width:${(nat.power / maxP) * 100}%;background:${natCSS[i]}"></i></div><small>🗺️ ${nat.pc} · ⚔️ ${fmt(nat.power)} · 💰 ${fmt(nat.money)}</small> ${rel}</div>
        <div class="da">${acts}</div></div>`;
    });
    h += '</div><div class="menu row"><button data-act="resume" class="primary">Kapat</button></div>';
    showModal(h, 'wide');
  }
  function endModal(win, winner) {
    autosaveClear();
    let h;
    if (win === true) { sfx('win'); h = `<h2>🏆 ZAFER!</h2><p class="big">${esc(G.nations[G.player].name)} haritaya hükmediyor.</p><p>${G.day} günde dünyanın %75'ini ele geçirdin.</p>`; }
    else if (win === false) { sfx('alert'); h = '<h2>☠️ YENİLGİ</h2><p class="big">Ülken haritadan silindi.</p>'; }
    else h = `<h2>🏁 Simülasyon Bitti</h2><p class="big">Kazanan: ${esc(G.nations[winner].name)}</p><p>${G.day} gün sürdü.</p>`;
    h += '<div class="menu row"><button data-act="viewmap">🗺️ Haritaya Bak</button><button data-act="new" class="primary">⚔️ Yeni Oyun</button></div>';
    setTimeout(() => showModal(h), 400);
  }
  $('#modal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    sfx('click');
    switch (act) {
      case 'new': settingsBack = 'main'; menuNew(); break;
      case 'newobs': newOpts.mode = 'observer'; menuNew(); break;
      case 'opt': { const k = b.dataset.k; let v = b.dataset.v; if (k === 'nations') v = +v; newOpts[k] = v; readSeed(); menuNew(); break; }
      case 'dice': newOpts.seed = (Math.random() * 1e6) | 0; menuNew(); break;
      case 'back': G && !G.demo ? menuGame() : menuMain(); break;
      case 'start': readSeed(); closeModal(); startGame(Object.assign({}, newOpts)); break;
      case 'load': closeModal(); loadGame(); break;
      case 'save': autosave(true); menuGame(); break;
      case 'resume': closeModal(); break;
      case 'diplo': menuDiplo(); break;
      case 'dp': playerDiplo(b.dataset.d, +b.dataset.o); menuDiplo(); break;
      case 'settings': settingsBack = $('#modalBox').classList.contains('main') ? 'main' : 'game'; menuSettings(); break;
      case 'help': settingsBack = $('#modalBox').classList.contains('main') ? 'main' : 'game'; menuHelp(); break;
      case 'sback': (settingsBack === 'main' || !G || G.demo) ? menuMain() : menuGame(); break;
      case 'theme': applyTheme(b.dataset.v); menuSettings(); break;
      case 'set': { const k = b.dataset.k, v = b.dataset.v; settings[k] = k === 'fx' ? v : v === '1'; saveSettings(); $('#fps').className = settings.fps ? '' : 'hidden'; menuSettings(); break; }
      case 'home': closeModal(); startDemo(); break;
      case 'viewmap': closeModal(); G.speed = 0; UI.dirtyTop = true; break;
    }
  });
  function readSeed() { const s = $('#seedIn'); if (s) { const v = parseInt(s.value, 10); if (!isNaN(v)) newOpts.seed = Math.abs(v) % 100000000; } }
  function applyTheme(k) {
    if (!THEMES[k]) return;
    settings.theme = k; theme = THEMES[k]; saveSettings();
    document.body.dataset.theme = k;
    document.querySelector('meta[name=theme-color]').setAttribute('content', css(theme.deep));
    if (G) { paintAll(); UI.panelHTML = ''; UI.dirtyPanel = true; UI.dirtyTop = true; }
  }

  // ---------- ses ----------
  let actx = null, lastBoom = 0; const noiseCache = {};
  function sfx(type) {
    if (!settings.sound || (G && G.demo && type !== 'click')) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime;
      if (type === 'boom' || type === 'bigboom') {
        if (type === 'boom' && t - lastBoom < 0.12) return; lastBoom = t;
        const dur = type === 'bigboom' ? 1.4 : 0.35;
        if (!noiseCache[dur]) { const b = actx.createBuffer(1, Math.floor(actx.sampleRate * dur), actx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); noiseCache[dur] = b; }
        const src = actx.createBufferSource(); src.buffer = noiseCache[dur];
        const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(type === 'bigboom' ? 900 : 1500, t); f.frequency.exponentialRampToValueAtTime(70, t + dur);
        const g = actx.createGain(); g.gain.setValueAtTime(type === 'bigboom' ? 0.9 : 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(f).connect(g).connect(actx.destination); src.start(t);
      } else {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type === 'click' ? 'square' : 'triangle';
        const fr = { click: 700, buy: 880, alert: 330, win: 523 }[type] || 600;
        o.frequency.setValueAtTime(fr, t);
        if (type === 'buy') o.frequency.exponentialRampToValueAtTime(1400, t + 0.08);
        if (type === 'win') o.frequency.exponentialRampToValueAtTime(1046, t + 0.3);
        if (type === 'alert') o.frequency.setValueAtTime(260, t + 0.12);
        const dur = type === 'win' ? 0.45 : type === 'alert' ? 0.28 : 0.1;
        g.gain.setValueAtTime(type === 'click' ? 0.03 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
      }
    } catch (e) { /* ses yoksa sessiz devam */ }
  }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }

  // ---------- kayıt ----------
  function serialize() {
    return JSON.stringify({
      v: 1, world: G.world, sandbox: G.sandbox, seed: G.seed, size: G.size, nCount: G.nCount, difficulty: G.difficulty, observer: G.observer, day: G.day, dayFrac: G.dayFrac, speed: G.speed, player: G.player, phase: G.phase,
      owner: Array.from(G.owner), inf: Array.from(G.inf), tank: Array.from(G.tank), plane: Array.from(G.plane), fort: Array.from(G.fort), fac: Array.from(G.fac), oil: Array.from(G.oil),
      rel: Array.from(G.rel), op: Array.from(G.op, (x) => Math.round(x)), truce: Array.from(G.truce), warDays: Array.from(G.warDays),
      nations: G.nations.map((x) => ({ short: x.short, name: x.name, hue: x.hue, flag: x.flag, capital: x.capital, alive: x.alive, money: Math.round(x.money), aggr: x.aggr, mix: x.mix, missileCd: x.missileCd })),
      armies: armies.filter((a) => a.on).map((a) => [a.owner, a.inf, a.tank, a.plane, a.path, a.i, a.t]),
    });
  }
  function autosave(manual) {
    if (!G || G.demo || G.over) return;
    if (store.set(SAVE_KEY, serialize())) { if (manual) toast('Oyun kaydedildi.'); }
    else if (manual) toast('Kaydedilemedi.');
  }
  function autosaveClear() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function loadGame() {
    let d; try { d = JSON.parse(store.get(SAVE_KEY)); } catch (e) { d = null; }
    if (!d || d.v !== 1) { toast('Kayıt bulunamadı.'); menuMain(); return; }
    showLoading(true);
    setTimeout(() => {
      if (!map || map.seed !== d.seed || map.size !== d.size || map.world !== !!d.world) map = genMap(d.seed, d.size, !!d.world);
      initScratch();
      G = createState({ seed: d.seed, size: d.size, nations: d.nCount, difficulty: d.difficulty, observer: d.observer, sandbox: d.sandbox });
      Object.assign(G, { day: d.day, dayFrac: d.dayFrac, speed: d.speed || 1, player: d.player, phase: d.phase, over: false, nCount: d.nCount });
      G.owner.set(d.owner); G.inf.set(d.inf); G.tank.set(d.tank); G.plane.set(d.plane); G.fort.set(d.fort); G.fac.set(d.fac); G.oil.set(d.oil);
      G.rel = Int8Array.from(d.rel); G.op = Float32Array.from(d.op); G.truce = Int16Array.from(d.truce); G.warDays = Int16Array.from(d.warDays); G.nbrNat = new Uint8Array(d.nCount * d.nCount);
      G.nations = d.nations.map((x, i) => Object.assign({ id: i, pc: 0, power: 0, inc: 0, up: 0, net: 0 }, x));
      resetPools();
      for (const [o, a, b, c, path, i, t] of d.armies || []) { const ar = allocArmy(); Object.assign(ar, { on: true, owner: o, inf: a, tank: b, plane: c, path, i, t, len: segLen(path[i], path[i + 1]), x: map.lx[path[i]], y: map.ly[path[i]], fight: 0, dir: 1 }); }
      afterStart();
      if (G.player >= 0 && G.nations[G.player].capital >= 0) focusOn(G.nations[G.player].capital, cam.min / 0.8 * 1.8);
      addLog(`📂 Kayıt yüklendi: ${dateStr()}`, 'good');
    }, 30);
  }

  // ---------- başlatma ----------
  function showLoading(on) { $('#loading').className = on ? '' : 'hidden'; }
  function initScratch() { const P = map.P; scratch = { dist: new Int16Array(P), queue: new Int32Array(P * 2 + 8), prev: new Int32Array(P) }; }
  function resetPools() { for (const a of armies) a.on = false; for (const s of strikes) s.on = false; for (const f of fx) f.on = false; UI.offers = []; if (UI.toastOffer) { clearTimeout(UI.toastOffer.timer); UI.toastOffer = null; $('#offer').className = 'hidden'; } }
  function afterStart() {
    UI.sel = -1; UI.mode = 'none'; UI.panelHTML = ''; hint(null);
    $('#log').innerHTML = '';
    paintAll(); fitCamera(); buildFlags();
    for (const nat of G.nations) nat.pc = 0;
    for (let p = 0; p < map.P; p++) if (G.owner[p] >= 0) G.nations[G.owner[p]].pc++;
    $('#topbar').classList.toggle('hidden', !!G.demo);
    document.body.classList.toggle('demo', !!G.demo);
    UI.dirtyTop = true; UI.dirtyPanel = true; renderTop(); renderPanel();
    showLoading(false);
  }
  function startGame(o) {
    showLoading(true);
    setTimeout(() => {
      const t0 = performance.now();
      o.world = o.mapType ? o.mapType === 'world' : !!o.world;
      o.observer = o.mode ? o.mode === 'observer' : !!o.observer;
      o.sandbox = o.mode === 'sandbox' || !!o.sandbox;
      if (!map || map.seed !== o.seed || map.size !== o.size || map.world !== (o.world && !!window.WORLD)) map = genMap(o.seed, o.size, o.world);
      initScratch();
      G = createState(o);
      resetPools();
      afterStart();
      window.__genMs = performance.now() - t0;
      if (G.phase === 'pick') pickHint();
      else addLog('👁️ Gözlemci modu: ülkeler kendi kendine savaşıyor.', 'good');
    }, 30);
  }
  function choosePlayer(id) {
    G.player = id; G.phase = 'play'; hint(null);
    if (G.sandbox) G.nations[id].money = 999999;
    computeNationColors(); paintAll();
    const nat = G.nations[id];
    focusOn(nat.capital, cam.min / 0.8 * 1.8);
    if (G.sandbox) addLog(`🏖️ Kum Havuzu: ${nat.name} senin. Sınırsız para, istediğin ülkeye doğrudan saldır!`, 'good');
    else addLog(`🎖️ ${nat.name} komutanı oldun. ${map.world ? 'Komşularını fethederek' : 'Bağımsız bölgeleri ele geçirerek'} başla!`, 'good');
    sfx('win');
    UI.dirtyTop = true; select(nat.capital);
  }
  function pickHint() {
    let extra = ' <button id="rndPick">🎲 Rastgele</button>';
    if (map.world) {
      const tr = G.nations.find((n) => n.alive && window.WORLD.c[n.flag][1] === 'TR');
      if (tr) extra = ` <button id="trPick">${flagTag(tr.id, 'flag sm')} Türkiye</button>` + extra;
    }
    hint('👆 Yönetmek istediğin ülkeye dokun', extra);
  }
  $('#hint').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !G || G.phase !== 'pick') return;
    if (b.id === 'rndPick') { const alive = G.nations.filter((n) => n.alive); choosePlayer(alive[(Math.random() * alive.length) | 0].id); }
    if (b.id === 'trPick') { const tr = G.nations.find((n) => n.alive && window.WORLD.c[n.flag][1] === 'TR'); if (tr) choosePlayer(tr.id); }
  });
  function startDemo() {
    startGame({ seed: (Math.random() * 1e6) | 0, size: 'medium', nations: 10, difficulty: 'normal', demo: true, world: !!window.WORLD });
    setTimeout(menuMain, 60);
  }

  // ---------- giriş ----------
  const pointers = new Map();
  let drag = null, pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, wx: mx / cam.z + cam.x, wy: my / cam.z + cam.y };
      if (drag) drag.moved = true;
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, cam.min, cam.max);
      cam.x = pinch.wx - mx / cam.z; cam.y = pinch.wy - my / cam.z; clampCam(); needRender = true;
    } else if (drag) {
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && dx * dx + dy * dy > 64) drag.moved = true;
      if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); needRender = true; }
    }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) {
      if (drag && !drag.moved && e.type === 'pointerup') onTap(e.clientX, e.clientY);
      drag = null;
    } else if (pointers.size === 1) { const [a] = [...pointers.values()]; drag = { sx: a.x, sy: a.y, cx: cam.x, cy: cam.y, moved: true }; }
  }
  cv.addEventListener('pointerup', endPointer);
  cv.addEventListener('pointercancel', endPointer);
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const wx = e.clientX / cam.z + cam.x, wy = e.clientY / cam.z + cam.y;
    cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), cam.min, cam.max);
    cam.x = wx - e.clientX / cam.z; cam.y = wy - e.clientY / cam.z; clampCam(); needRender = true;
  }, { passive: false });
  function provAt(sx, sy) {
    const x = Math.floor(sx / cam.z + cam.x), y = Math.floor(sy / cam.z + cam.y);
    if (x < 0 || y < 0 || x >= MW || y >= MH) return -1;
    return map.prov[y * MW + x];
  }
  function onTap(sx, sy) {
    if (!G || !map || UI.modal || G.demo) return;
    const p = provAt(sx, sy);
    if (G.phase === 'pick') { if (p >= 0 && G.owner[p] >= 0) choosePlayer(G.owner[p]); else if (p >= 0) toast('Bu bölge bağımsız. Renkli bir ülke seç.'); return; }
    if (UI.mode === 'air' && UI.sel >= 0) { playerAir(UI.sel, p); needRender = true; return; }
    if (UI.mode === 'missile') { playerMissile(p); return; }
    if (p < 0) { select(-1); return; }
    const me = G.player;
    if (UI.sel >= 0 && UI.sel !== p && UI.order && !G.observer && G.owner[UI.sel] === me && G.nations[me].alive) {
      const res = playerOrder(UI.sel, p);
      if (res === 'ok') return;
      if (res === 'war') {
        const o = G.owner[p];
        toast(relOf(me, o) === ALLY ? `${natName(o)} müttefikin. Saldırmak için ittifakı bozmalısın.` : `${natName(o)} ile barıştasın. Saldırmak için savaş ilan et.`);
      }
    }
    select(p === UI.sel ? -1 : p);
  }
  window.addEventListener('keydown', (e) => {
    if (!G || G.demo || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); G.speed = G.speed ? 0 : 1; UI.dirtyTop = true; }
    else if (e.key >= '1' && e.key <= '4') { G.speed = [1, 2, 4, 8][+e.key - 1]; UI.dirtyTop = true; }
    else if (e.key === 'Escape') { if (UI.modal) closeModal(); else select(-1); }
  });
  $('#speeds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && G) { G.speed = +b.dataset.speed; UI.dirtyTop = true; sfx('click'); } });
  $('#btnMenu').addEventListener('click', () => { sfx('click'); menuGame(); });
  $('#btnDiplo').addEventListener('click', () => { if (G && G.phase === 'play') { sfx('click'); menuDiplo(); } });
  $('#btnFit').addEventListener('click', () => { fitCamera(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); last = performance.now(); });
  window.addEventListener('pagehide', () => autosave());

  // test / hata ayıklama kancası
  window.SF = { get G() { return G; }, get map() { return map; }, startGame, setSpeed: (s) => { G.speed = s; }, choosePlayer, closeModal, applyTheme, select, onTap, get cam() { return cam; }, armies: () => armies, focus: (p) => focusOn(p) };

  document.body.dataset.theme = settings.theme;
  $('#fps').className = settings.fps ? '' : 'hidden';
  resize();
  requestAnimationFrame(frame);
  startDemo();
})();
