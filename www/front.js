/* Savage Front — Modern Cephe
 * Gerçek dünya haritasında hücre tabanlı cephe savaşı.
 * Performans: arazi bir kez çizilir; ülke katmanı hücre bazında yalnızca değişen yerlerde güncellenir;
 * ülke adları önceden çizilmiş kıvrımlı metin önbelleğidir; birlikler nesne havuzundadır.
 */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  const WD = window.WORLD;
  const W = WD.w, H = WD.h;
  const CS = 2, GW = (W / CS) | 0, GH = (H / CS) | 0, GN = GW * GH;
  const PEACE = 0, WAR = 1, ALLY = 2;
  const SAVE_KEY = 'modernfront_save_v1', SET_KEY = 'modernfront_settings_v1';
  const NF = new Intl.NumberFormat('tr-TR');
  const num = (n) => NF.format(Math.max(0, Math.round(n)));
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const RECRUIT = [[10000, 500], [50000, 2300]];
  const MISSILE_COST = 800;

  // Yaklaşık aktif asker sayıları (bin) — kamuya açık genel tahminlerden yuvarlanmıştır
  const ARMY = {
    US: 1330, CN: 2035, IN: 1455, RU: 1320, KP: 1280, PK: 654, KR: 500, IR: 610, VN: 482, EG: 438, TR: 355, MM: 406, ID: 395, CO: 293, TH: 361, BR: 366,
    FR: 203, JP: 247, SA: 257, MX: 277, DZ: 130, UA: 800, IL: 170, IQ: 193, PL: 202, DE: 181, GB: 150, IT: 165, ES: 133, GR: 142, AZ: 67, AM: 43, GE: 20,
    SY: 170, MA: 196, ET: 162, NG: 143, AF: 150, ER: 200, BY: 63, KZ: 39, UZ: 48, VE: 123, AR: 72, PE: 81, CL: 77, CA: 68, AU: 58, PH: 145, MY: 113,
    BD: 163, LK: 255, SD: 104, CU: 49, JO: 100, YE: 40, AE: 63, OM: 43, KW: 17, LY: 32, TN: 36, RO: 81, BG: 37, RS: 28, HU: 33, CZ: 26, SE: 24, NO: 23,
    FI: 24, DK: 15, NL: 33, BE: 23, AT: 16, CH: 21, PT: 27, IE: 9, TW: 169, NP: 96, KH: 124, LA: 29, MN: 10, TM: 36, KG: 11, TJ: 9, ZA: 73, AO: 107,
    CD: 134, KE: 24, TZ: 27, UG: 45, SS: 185, SO: 20, ZW: 29, MZ: 11, CM: 25, ML: 21, NE: 33, TD: 35, BF: 11, SN: 13, GH: 16, CI: 27, LB: 60, QA: 17,
    EC: 41, BO: 34, PY: 14, UY: 22, NZ: 9, PG: 4, HR: 15, BA: 10, AL: 7, MK: 8, SI: 7, SK: 16, LT: 23, LV: 7, EE: 7, MD: 5, IS: 1, GL: 1,
  };
  // Ordu kalitesi (teçhizat, teknoloji, eğitim) — genel güç sıralamalarından yuvarlanmış çarpanlar
  const QUALITY = {
    US: 2.3, RU: 1.75, CN: 1.75, IN: 1.4, GB: 1.6, FR: 1.6, JP: 1.55, KR: 1.5, TR: 1.6, DE: 1.45, IT: 1.4, IL: 1.7, PK: 1.15, BR: 1.15, IR: 1.0,
    EG: 1.1, UA: 1.25, SA: 1.3, AU: 1.45, ES: 1.35, PL: 1.35, GR: 1.25, CA: 1.4, TW: 1.35, SE: 1.45, NO: 1.4, NL: 1.4, FI: 1.4, DK: 1.35, CH: 1.35,
    AT: 1.25, BE: 1.3, PT: 1.2, CZ: 1.2, HU: 1.15, RO: 1.1, AE: 1.35, QA: 1.25, KW: 1.15, SG: 1.4, NZ: 1.3, AZ: 1.05, KZ: 1.0, MX: 1.0, AR: 1.0,
    ID: 1.0, VN: 1.0, TH: 1.05, DZ: 1.0, KP: 0.9, IQ: 0.9, SY: 0.85, AF: 0.7, SO: 0.6, SS: 0.6, CD: 0.65, ER: 0.7, YE: 0.7,
  };
  const qual = (nat) => QUALITY[nat.a2] || 0.9; // hava gücü, teknoloji, teçhizat
  // Yedek asker + milis (bin) — kamuya açık yaklaşık değerler; savaşta yavaş yavaş orduya katılır
  const RESERVE = {
    US: 800, RU: 2000, CN: 510, IN: 1155, KR: 3100, KP: 600, PK: 550, IR: 350, TR: 380, VN: 5000, EG: 480, IL: 465, UA: 900, GR: 220, BR: 1340,
    TW: 1660, JP: 56, FR: 41, GB: 75, DE: 34, IT: 18, PL: 30, SA: 0, SY: 50, IQ: 0, AZ: 300, AM: 210, GE: 20, FI: 238, SE: 10, NO: 40, CH: 123,
    ES: 15, RO: 55, BG: 3, RS: 50, HU: 20, CU: 1000, VE: 220, CO: 35, MX: 82, AR: 0, CL: 40, TH: 200, ID: 400, MY: 51, PH: 131, MM: 0, BD: 0,
    AF: 0, KZ: 0, UZ: 0, BY: 290, SG: 312, AU: 30, CA: 34, ZA: 15, NG: 0, ET: 0, DZ: 150, MA: 150, LB: 0, JO: 65, YE: 0, OM: 0, AE: 130, QA: 0,
  };
  // Füze gücü: savaşta günlük füze atma olasılığı (stok ve menzile göre kabaca)
  const MISSILE = { IR: 0.45, RU: 0.4, US: 0.35, CN: 0.35, KP: 0.3, IL: 0.25, IN: 0.18, PK: 0.18, TR: 0.15, SA: 0.1, FR: 0.12, GB: 0.12, UA: 0.12, YE: 0.15, SY: 0.08, KR: 0.15, TW: 0.1, EG: 0.06, DE: 0.06 };
  const NATO = new Set(['US', 'CA', 'GB', 'FR', 'DE', 'IT', 'ES', 'PT', 'NL', 'BE', 'LU', 'DK', 'NO', 'IS', 'TR', 'GR', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'HR', 'SI', 'AL', 'ME', 'MK', 'EE', 'LV', 'LT', 'FI', 'SE']);
  // Gerçek dağ sıraları [enlem, boylam, enlem yarıçapı, boylam yarıçapı, şiddet]
  const MOUNTAINS = [
    [46.4, 10, 1.1, 4, 1], [42.8, 44, 1.1, 4.5, 1], [39, 41.5, 1.8, 4.5, 0.9], [37.3, 33, 0.9, 4, 0.7], [40.7, 38, 0.8, 5, 0.6], [37.5, 44, 1.3, 2, 0.9],
    [34.5, 47, 1.6, 2, 0.95], [31.5, 50.5, 1.8, 2, 0.9], [28.8, 53.5, 1.5, 2.2, 0.75], [36.3, 52, 0.8, 3.5, 0.85], [32, 59, 3, 3, 0.45], [34.5, 67, 2, 4.5, 0.85],
    [29, 84, 2.3, 10, 1], [33, 88, 4.5, 11, 0.8], [35.7, 73, 2, 5, 1], [40.5, 75, 2, 8, 0.9], [42.5, 80, 1.5, 6, 0.8], [49, 88, 2, 4, 0.7], [47, 96, 3, 6, 0.55],
    [-5, -78, 4, 2, 0.9], [-17, -69, 6, 2.6, 1], [-31, -70, 6, 1.4, 1], [-45, -72, 6, 1.5, 0.7], [6, -74, 4, 2, 0.7],
    [46, -113, 7, 5, 0.85], [38, -107, 4, 4, 0.85], [24, -105, 5, 2.5, 0.65], [57, -127, 5, 4, 0.7], [62, -145, 3, 9, 0.7],
    [47.8, 24.5, 1.5, 3.5, 0.6], [43.5, 18.5, 2.2, 3, 0.65], [41.5, 23, 1.3, 2.5, 0.5], [42.7, 0.5, 0.6, 3, 0.8], [63.5, 13, 5, 3, 0.55], [31.8, -6, 2, 5, 0.75],
    [10, 39, 4, 3, 0.75], [58, 59.5, 6, 1.2, 0.45], [37.5, -80.5, 5, 3, 0.4], [15, 44, 2.3, 1.3, 0.6], [39.5, 127, 2, 1.5, 0.5], [36, 138, 3, 3, 0.55],
    [-5.5, 142, 2, 6, 0.75], [-29, 29.5, 2, 2, 0.5], [23.5, 121, 1, 0.6, 0.6], [27.5, 98, 4, 3, 0.7], [-36, 148.5, 3, 2, 0.35], [43.5, 3, 1, 1.5, 0.3],
  ];
  function mountainAt(lat, lon) {
    let m = 0;
    for (const [la, lo, rl, ro, k] of MOUNTAINS) {
      const dl = (lat - la) / rl; if (dl > 2.2 || dl < -2.2) continue;
      let dn = lon - lo; if (dn > 180) dn -= 360; if (dn < -180) dn += 360; dn /= ro; if (dn > 2.2 || dn < -2.2) continue;
      const v = Math.exp(-(dl * dl + dn * dn) * 1.3) * k; if (v > m) m = v;
    }
    return m;
  }
  // Büyük şehirler [ad, enlem, boylam] (başkentler veriden otomatik eklenir)
  const CITIES = [
    ['İstanbul', 41.01, 28.98], ['İzmir', 38.42, 27.14], ['Bursa', 40.19, 29.06], ['Antalya', 36.9, 30.7], ['Adana', 37.0, 35.32], ['Konya', 37.87, 32.48], ['Samsun', 41.29, 36.33],
    ['Trabzon', 41.0, 39.72], ['Erzurum', 39.9, 41.27], ['Diyarbakır', 37.91, 40.24], ['Van', 38.5, 43.38], ['Gaziantep', 37.07, 37.38], ['Batum', 41.64, 41.63], ['Kutaisi', 42.27, 42.7],
    ['Gence', 40.68, 46.36], ['Tebriz', 38.08, 46.29], ['Meşhed', 36.3, 59.6], ['İsfahan', 32.65, 51.67], ['Şiraz', 29.6, 52.53], ['Ahvaz', 31.32, 48.67], ['Musul', 36.34, 43.13],
    ['Basra', 30.5, 47.8], ['Kerkük', 35.47, 44.39], ['Erbil', 36.19, 44.01], ['Halep', 36.2, 37.16], ['Humus', 34.73, 36.72], ['Lazkiye', 35.52, 35.78], ['St. Petersburg', 59.93, 30.36],
    ['Novosibirsk', 55.03, 82.92], ['Yekaterinburg', 56.84, 60.6], ['Kazan', 55.79, 49.12], ['Soçi', 43.6, 39.73], ['Rostov', 47.23, 39.7], ['Volgograd', 48.7, 44.5], ['Murmansk', 68.97, 33.08],
    ['Vladivostok', 43.12, 131.9], ['Irkutsk', 52.29, 104.3], ['Omsk', 54.99, 73.37], ['Krasnoyarsk', 56.01, 92.85], ['Yakutsk', 62.03, 129.73], ['Grozni', 43.32, 45.69], ['Kaliningrad', 54.71, 20.51],
    ['Harkov', 49.99, 36.23], ['Odessa', 46.48, 30.72], ['Lviv', 49.84, 24.03], ['Dnipro', 48.46, 35.05], ['Sivastopol', 44.6, 33.52], ['New York', 40.71, -74.0], ['Los Angeles', 34.05, -118.24],
    ['Chicago', 41.88, -87.63], ['Houston', 29.76, -95.37], ['Miami', 25.76, -80.19], ['Seattle', 47.6, -122.33], ['San Francisco', 37.77, -122.42], ['Denver', 39.74, -104.99], ['Dallas', 32.78, -96.8],
    ['Atlanta', 33.75, -84.39], ['Anchorage', 61.22, -149.9], ['Boston', 42.36, -71.06], ['Toronto', 43.65, -79.38], ['Montreal', 45.5, -73.57], ['Vancouver', 49.28, -123.12], ['Calgary', 51.05, -114.07],
    ['Winnipeg', 49.9, -97.14], ['Guadalajara', 20.67, -103.35], ['Monterrey', 25.69, -100.32], ['Tijuana', 32.51, -117.04], ['São Paulo', -23.55, -46.63], ['Rio de Janeiro', -22.91, -43.17],
    ['Manaus', -3.12, -60.02], ['Salvador', -12.97, -38.5], ['Fortaleza', -3.73, -38.52], ['Porto Alegre', -30.03, -51.23], ['Córdoba', -31.42, -64.18], ['Mendoza', -32.89, -68.84],
    ['Antofagasta', -23.65, -70.4], ['Medellín', 6.24, -75.58], ['Maracaibo', 10.65, -71.64], ['Manchester', 53.48, -2.24], ['Glasgow', 55.86, -4.25], ['Marsilya', 43.3, 5.37], ['Lyon', 45.76, 4.84],
    ['Bordeaux', 44.84, -0.58], ['Hamburg', 53.55, 9.99], ['Münih', 48.14, 11.58], ['Köln', 50.94, 6.96], ['Frankfurt', 50.11, 8.68], ['Milano', 45.46, 9.19], ['Napoli', 40.85, 14.27],
    ['Palermo', 38.12, 13.36], ['Barselona', 41.39, 2.17], ['Sevilla', 37.39, -5.98], ['Valensiya', 39.47, -0.38], ['Krakov', 50.06, 19.94], ['Gdansk', 54.35, 18.65], ['Selanik', 40.64, 22.94],
    ['Varna', 43.21, 27.91], ['Köstence', 44.17, 28.63], ['Kluj', 46.77, 23.6], ['İskenderiye', 31.2, 29.92], ['Asvan', 24.09, 32.9], ['Cidde', 21.49, 39.19], ['Mekke', 21.39, 39.86],
    ['Dammam', 26.43, 50.1], ['Mumbai', 19.08, 72.88], ['Kalküta', 22.57, 88.36], ['Chennai', 13.08, 80.27], ['Bangalore', 12.97, 77.59], ['Haydarabad', 17.39, 78.49], ['Şanghay', 31.23, 121.47],
    ['Guangzhou', 23.13, 113.26], ['Chengdu', 30.57, 104.07], ['Wuhan', 30.59, 114.31], ['Urumçi', 43.83, 87.62], ['Kaşgar', 39.47, 75.99], ['Harbin', 45.8, 126.53], ['Lhasa', 29.65, 91.12],
    ["Xi'an", 34.34, 108.94], ['Osaka', 34.69, 135.5], ['Sapporo', 43.06, 141.35], ['Fukuoka', 33.59, 130.4], ['Busan', 35.18, 129.08], ['Karaçi', 24.86, 67.0], ['Lahor', 31.55, 74.34],
    ['Kandahar', 31.61, 65.71], ['Herat', 34.35, 62.2], ['Almatı', 43.24, 76.89], ['Semerkant', 39.65, 66.96], ['Surabaya', -7.25, 112.75], ['Medan', 3.6, 98.67], ['Sidney', -33.87, 151.21],
    ['Melbourne', -37.81, 144.96], ['Perth', -31.95, 115.86], ['Brisbane', -27.47, 153.03], ['Darwin', -12.46, 130.84], ['Lagos', 6.52, 3.38], ['Johannesburg', -26.2, 28.05], ['Cape Town', -33.92, 18.42],
    ['Durban', -29.86, 31.02], ['Oran', 35.7, -0.63], ['Kazablanka', 33.57, -7.59], ['Bingazi', 32.12, 20.07], ['Mombasa', -4.04, 39.67], ['Lubumbashi', -11.66, 27.48], ['Tel Aviv', 32.09, 34.78],
    ['Dubai', 25.2, 55.27], ['Novorossiysk', 44.72, 37.77], ['Arhangelsk', 64.54, 40.54], ['Norilsk', 69.35, 88.2], ['Habarovsk', 48.48, 135.08],
  ];

  // ---------- yardımcılar ----------
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  function hsl(h, s, l) {
    h = (((h % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 0.5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
  }
  const css = (c, a) => (a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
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
    return (x, y, oct) => { let s = 0, amp = 1, f = 1, nrm = 0; for (let i = 0; i < oct; i++) { s += n2(x * f + i * 17.3, y * f + i * 9.1) * amp; nrm += amp; amp *= 0.5; f *= 2.03; } return s / nrm; };
  }
  // Miller projeksiyonu (tools/build-world.js ile aynı)
  const LON0 = -170, LAT_TOP = 83, LAT_BOT = -56;
  const millerY = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * (lat * Math.PI) / 180));
  const MY0 = millerY(LAT_TOP), MY1 = millerY(LAT_BOT);
  const projX = (lon) => ((((lon - LON0) % 360) + 360) % 360) / 360 * W;
  const projY = (lat) => ((MY0 - millerY(lat)) / (MY0 - MY1)) * H;
  const latOf = (y) => { const m = MY0 - (y / H) * (MY0 - MY1); return ((Math.atan(Math.exp(m / 1.25)) - Math.PI / 4) / 0.4) * 180 / Math.PI; };
  const lonOf = (x) => { let l = LON0 + (x / W) * 360; if (l > 180) l -= 360; return l; };

  // ---------- ayarlar ----------
  const STYLES = { uydu: 'Uydu', siyasi: 'Siyasi', gece: 'Gece' };
  const settings = Object.assign({ style: 'uydu', sound: true, fps: false, density: 'normal', warSpeed: 'yavas', aiWars: false, nato: true, missiles: 'az', natFlags: 'ulke', gfx: 'auto' }, (() => { try { return JSON.parse(store.get(SET_KEY) || '{}'); } catch (e) { return {}; } })());
  if (!STYLES[settings.style]) settings.style = 'uydu';
  const WSPD = { cokyavas: 0.2, yavas: 0.45, normal: 1, hizli: 2 };
  if (!WSPD[settings.warSpeed]) settings.warSpeed = 'yavas';
  const saveSettings = () => store.set(SET_KEY, JSON.stringify(settings));

  // ---------- statik harita ----------
  const pixC = new Uint8Array(W * H); // ülke indeksi + 1
  { let i = 0; const r = WD.rle; for (let k = 0; k < r.length; k += 2) { pixC.fill(r[k], i, i + r[k + 1]); i += r[k + 1]; } }
  const cellC = new Int16Array(GN).fill(-1); // hücrenin orijinal ülkesi (WD.c indeksi)
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
    const i0 = cy * CS * W + cx * CS, a = pixC[i0], b = pixC[i0 + 1], c = pixC[i0 + W], d = pixC[i0 + W + 1];
    const cnt = (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0) + (d ? 1 : 0);
    if (cnt < 2) continue;
    let v = a || b || c || d;
    if (a && (a === b || a === c || a === d)) v = a; else if (b && (b === c || b === d)) v = b; else if (c && c === d) v = c;
    cellC[cy * GW + cx] = v - 1;
  }
  const mtnCell = new Float32Array(GN);
  for (let c = 0; c < GN; c++) if (cellC[c] >= 0) mtnCell[c] = mountainAt(latOf(((c / GW) | 0) * CS + 1), lonOf((c % GW) * CS + 1));
  const coastCell = new Uint8Array(GN);
  for (let i = 0; i < GN; i++) {
    if (cellC[i] < 0) continue;
    const x = i % GW;
    if ((x > 0 && cellC[i - 1] < 0) || (x < GW - 1 && cellC[i + 1] < 0) || (i >= GW && cellC[i - GW] < 0) || (i < GN - GW && cellC[i + GW] < 0)) coastCell[i] = 1;
  }
  const cellX = (c) => (c % GW) * CS + CS / 2, cellY = (c) => ((c / GW) | 0) * CS + CS / 2;
  const cellAt = (wx, wy) => { const cx = Math.floor(wx / CS), cy = Math.floor(wy / CS); if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return -1; return cy * GW + cx; };

  // arazi (uydu benzeri) — bir kez üretilir
  let terrainCv = null;
  function buildTerrain() {
    const rand = mulberry32(20260101), nz = makeNoise(rand), nm = makeNoise(rand);
    const N = W * H;
    // kıyıdan uzaklık (su için derinlik)
    const dist = new Uint16Array(N);
    for (let i = 0; i < N; i++) dist[i] = pixC[i] ? 0 : 9999;
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], dist[i - 1] + 3, dist[i - W] + 3, dist[i - W - 1] + 4, dist[i - W + 1] + 4); }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], dist[i + 1] + 3, dist[i + W] + 3, dist[i + W + 1] + 4, dist[i + W - 1] + 4); }
    // yükselti
    const h = new Float32Array(N);
    const mtnPix = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { const la = latOf(y + 0.5); for (let x = 0; x < W; x++) { const i = y * W + x; if (dist[i] < 6) { const mm = mountainAt(la, lonOf(x + 0.5)); mtnPix[i] = mm; h[i] = 0.5 + (nz(x / 48, y / 48, 5) - 0.5) * (0.35 + 1.8 * mm) + mm * 0.12; } } }
    const DRY = [[23, 10, 9, 25, 1], [23, 47, 8, 12, 1], [32, 60, 6, 12, 0.85], [27, 71, 4, 5, 0.7], [41, 95, 5, 18, 0.9], [46, 62, 6, 16, 0.55], [33, -112, 6, 8, 0.8], [28, -105, 5, 6, 0.6],
      [-23, -69, 7, 3, 0.9], [-45, -69, 6, 4, 0.5], [-24, 20, 6, 7, 0.75], [-25, 133, 9, 17, 0.9], [8, 46, 5, 6, 0.6], [17, 0, 5, 25, 0.6]];
    const greenIdx = WD.c.findIndex((c) => c[1] === 'GL') + 1;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'); const img = cx.createImageData(W, H); const d = img.data;
    const latRow = new Float32Array(H); for (let y = 0; y < H; y++) latRow[y] = latOf(y + 0.5);
    for (let y = 0; y < H; y++) {
      const lat = latRow[y], alat = Math.abs(lat);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, o = i * 4;
        let r, g, b;
        if (!pixC[i]) {
          const t = clamp(Math.sqrt(dist[i] / 90), 0, 1), wv = (nz(x / 9, y / 9, 2) - 0.5) * 5;
          r = lerp(30, 10, t) + wv; g = lerp(78, 36, t) + wv; b = lerp(108, 70, t) + wv;
        } else {
          const lon = lonOf(x);
          let dry = 0;
          for (const [la, lo, rl, ro, s] of DRY) { const dl = (lat - la) / rl, dn = (lon - lo) / ro; const v = Math.exp(-(dl * dl + dn * dn)) * s; if (v > dry) dry = v; }
          const m = nm(x / 120, y / 120, 3);
          dry = clamp(dry * 1.35 - 0.12 + (m - 0.5) * 0.7, 0, 1);
          let gr;
          if (alat < 15) gr = [36, 92, 40]; else if (alat < 42) gr = [78, 112, 52]; else if (alat < 58) gr = [52, 92, 44]; else gr = [96, 108, 80];
          r = lerp(gr[0], 206, dry); g = lerp(gr[1], 176, dry); b = lerp(gr[2], 124, dry);
          if (alat > 60) { const t = clamp((alat - 60) / 14, 0, 1); r = lerp(r, 170, t); g = lerp(g, 172, t); b = lerp(b, 160, t); }
          if (alat > 72 || pixC[i] === greenIdx) { r = 228; g = 234; b = 240; }
          const hh = h[i], mm = mtnPix[i], mt = clamp(mm * 1.1 - 0.1 + (hh - 0.5) * 0.8 * mm, 0, 1);
          r = lerp(r, 132, mt * 0.65); g = lerp(g, 114, mt * 0.65); b = lerp(b, 92, mt * 0.65);
          if (mm > 0.55 && hh > 0.62 && alat > 22) { const t = clamp((hh - 0.7) * 8, 0, 1); r = lerp(r, 235, t); g = lerp(g, 235, t); b = lerp(b, 238, t); }
          const sh = x > 0 && y > 0 && x < W - 1 && y < H - 1 ? (h[i - W - 1] - h[i + W + 1]) * 7 : 0;
          const k = 1 + clamp(sh * (0.6 + mtnPix[i] * 1.2), -0.45, 0.45);
          r *= k; g *= k; b *= k;
        }
        d[o] = clamp(r, 0, 255); d[o + 1] = clamp(g, 0, 255); d[o + 2] = clamp(b, 0, 255); d[o + 3] = 255;
      }
    }
    if (GL_ON) { glTerrain(d); terrainCv = cv; return; }
    // 2 kat çözünürlük: renkler çift doğrusal büyütülür, kıyı çizgisi yumuşatılmış maskeyle keskin tutulur
    const W2 = W * 2, H2 = H * 2, cv2 = document.createElement('canvas'); cv2.width = W2; cv2.height = H2;
    const c2 = cv2.getContext('2d'), img2 = c2.createImageData(W2, H2), d2 = img2.data;
    for (let y = 0; y < H2; y++) {
      const v = y / 2 - 0.25, j0 = Math.max(0, Math.floor(v)), j1 = Math.min(H - 1, j0 + 1), fy = clamp(v - j0, 0, 1);
      for (let x = 0; x < W2; x++) {
        const u = x / 2 - 0.25, i0 = Math.max(0, Math.floor(u)), i1 = Math.min(W - 1, i0 + 1), fx = clamp(u - i0, 0, 1);
        const p00 = j0 * W + i0, p10 = j0 * W + i1, p01 = j1 * W + i0, p11 = j1 * W + i1;
        let w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        const l00 = pixC[p00] ? 1 : 0, l10 = pixC[p10] ? 1 : 0, l01 = pixC[p01] ? 1 : 0, l11 = pixC[p11] ? 1 : 0;
        const land = l00 * w00 + l10 * w10 + l01 * w01 + l11 * w11 >= 0.5 ? 1 : 0;
        if (l00 + l10 + l01 + l11 !== 0 && l00 + l10 + l01 + l11 !== 4) {
          if (l00 !== land) w00 = 0; if (l10 !== land) w10 = 0; if (l01 !== land) w01 = 0; if (l11 !== land) w11 = 0;
          const sw = w00 + w10 + w01 + w11 || 1; w00 /= sw; w10 /= sw; w01 /= sw; w11 /= sw;
        }
        const o = (y * W2 + x) * 4;
        for (let k = 0; k < 3; k++) d2[o + k] = d[p00 * 4 + k] * w00 + d[p10 * 4 + k] * w10 + d[p01 * 4 + k] * w01 + d[p11 * 4 + k] * w11;
        d2[o + 3] = 255;
      }
    }
    c2.putImageData(img2, 0, 0);
    terrainCv = cv2;
  }

  // ---------- oyun durumu ----------
  let G = null, N = [];
  let owner = new Int16Array(GN);
  let warOf = null; // [a*n+b] -> war index + 1
  const UI = { lastTap: -1, sel: -1, mode: 'none', modal: false, panelHTML: '', dirtyPanel: true, dirtyTop: true, panelT: 0, topT: 0, offers: [], toastOffer: null, focusWar: -1 };
  const cam = { x: 0, y: 0, z: 1, min: 0.5, max: 12 };
  let needRender = true, shake = 0;

  const relOf = (a, b) => G.rel[a * G.n + b];
  function setRel(a, b, v) { G.rel[a * G.n + b] = v; G.rel[b * G.n + a] = v; }
  const isP = (i) => i >= 0 && G && i === G.player;
  const actor = () => (G.god ? UI.sel : G.observer ? -1 : G.player);
  const nm = (i) => (i >= 0 ? N[i].name : '—');

  function newState(o) {
    const rand = mulberry32((o.seed ^ 0x2545f491) >>> 0);
    const present = new Map();
    for (let i = 0; i < GN; i++) { const c = cellC[i]; if (c >= 0 && !present.has(c)) present.set(c, 0); }
    const list = Array.from(present.keys()).sort((a, b) => a - b);
    N = list.map((ci, id) => {
      present.set(ci, id);
      const info = WD.c[ci];
      return { id, ci, a2: info[1], name: info[0], cap: info[4] || info[0], hue: (id * 137.508 + 10) % 360, alive: true, troops: 0, base: 0, money: 1500, cells: 0, startCells: 0,
        cities: 0, cas: 0, morale: 1, capLost: false, aggr: 0.6 + rand() * 0.8, mslCd: 10, bbox: [GW, GH, 0, 0], tokens: [], label: null, labelCells: 0, capCell: -1, frontLen: 0, nbrs: [] };
    });
    const n = N.length;
    for (let i = 0; i < GN; i++) {
      const c = cellC[i];
      if (c < 0) { owner[i] = -1; continue; }
      const id = present.get(c); owner[i] = id;
      const nat = N[id]; nat.cells++;
      const x = i % GW, y = (i / GW) | 0, b = nat.bbox;
      if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
    }
    for (const nat of N) {
      nat.startCells = nat.cells;
      const k = ARMY[nat.a2] != null ? ARMY[nat.a2] : clamp(Math.round(Math.sqrt(nat.cells) * 1.3), 3, 60);
      nat.base = nat.troops = Math.max(1000, k * 1000);
      nat.reserve = nat.reserve0 = (RESERVE[nat.a2] != null ? RESERVE[nat.a2] : k * 0.3) * 1000;
      nat.money = 1000 + Math.round(nat.cells * 0.3);
    }
    G = {
      seed: o.seed, difficulty: o.difficulty || 'normal', observer: !!o.observer, sandbox: !!o.sandbox, demo: !!o.demo, god: !!o.god,
      day: 0, dayFrac: 0, speed: o.demo ? 2 : 1, player: -1, phase: (o.observer || o.demo) ? 'play' : 'pick', over: false,
      n, rel: new Int8Array(n * n), truce: new Int16Array(n * n), op: new Float32Array(n * n), nbr: new Uint8Array(n * n),
      wars: [], frontT: 0, landCells: 0,
    };
    for (let i = 0; i < GN; i++) if (owner[i] >= 0) G.landCells++;
    warOf = new Int32Array(n * n);
    initCities();
    computeNbrs();
  }

  // şehirler
  let cities = [];
  function initCities() {
    cities = [];
    const seen = new Set();
    const add = (name, x, y, capital) => {
      let c = cellAt(x, y);
      if (c < 0 || owner[c] < 0) { // en yakın kara hücresi
        let best = -1, bd = 1e9; const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue; const k = yy * GW + xx; if (owner[k] >= 0 && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = k; } }
        c = best;
      }
      if (c < 0 || seen.has(c)) return null;
      seen.add(c);
      const city = { name, x, y, cell: c, orig: owner[c], capital, lost: false };
      cities.push(city); return city;
    };
    for (const nat of N) {
      const info = WD.c[nat.ci];
      const city = add(nat.cap, info[2], info[3], true);
      if (city) { city.orig = nat.id; nat.capCell = city.cell; }
      else { // başkent hücresi bulunamadı: ülkenin herhangi bir hücresi
        for (let i = 0; i < GN; i++) if (owner[i] === nat.id) { nat.capCell = i; break; }
      }
    }
    for (const [name, lat, lon] of CITIES) add(name, projX(lon), projY(lat), false);
    cityAt = new Map(cities.map((c) => [c.cell, c]));
    for (const nat of N) nat.cities = 0;
    for (const c of cities) if (owner[c.cell] >= 0) N[owner[c.cell]].cities++;
  }
  let cityAt = new Map();

  function computeNbrs() {
    const n = G.n; G.nbr.fill(0);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, o = owner[i]; if (o < 0) continue;
      if (x < GW - 1) { const p = owner[i + 1]; if (p >= 0 && p !== o) { G.nbr[o * n + p] = 1; G.nbr[p * n + o] = 1; } }
      if (y < GH - 1) { const p = owner[i + GW]; if (p >= 0 && p !== o) { G.nbr[o * n + p] = 1; G.nbr[p * n + o] = 1; } }
    }
  }

  // ---------- savaşlar ----------
  function findWar(a, b) { const k = warOf[a * G.n + b]; return k ? G.wars[k - 1] : null; }
  function reindexWars() {
    warOf.fill(0);
    G.wars.forEach((w, i) => { warOf[w.a * G.n + w.b] = i + 1; warOf[w.b * G.n + w.a] = i + 1; });
  }
  function declareWar(a, b, chain) {
    if (a === b || !N[a].alive || !N[b].alive || findWar(a, b)) return null;
    setRel(a, b, WAR);
    const w = { a, b, tgtA: -1, tgtB: -1, fa: [], fb: [], progA: 0, progB: 0, casA: 0, casB: 0, start: G.day, landT: 1 + Math.random() * 2, shipsA: [], shipsB: [], stA: 'off', stB: 'off' };
    G.wars.push(w); reindexWars();
    G.op[b * G.n + a] = -80;
    G.frontT = 0;
    addLog(`⚔️ ${nm(a)}, ${nm(b)} ülkesine savaş ilan etti!`, isP(a) || isP(b) ? 'war' : 'dim', a, b);
    if (isP(a) || isP(b)) { sfx('alert'); focusWar(w); }
    // NATO 5. madde: üyeye saldırılırsa diğer üyeler savunmaya katılır
    if (settings.nato && NATO.has(N[b].a2) && !NATO.has(N[a].a2)) {
      const joined = [];
      for (const nat of N) if (nat.alive && nat.id !== b && NATO.has(nat.a2) && !findWar(nat.id, a)) { if (declareWar(nat.id, a, true)) joined.push(nat.name); }
      if (joined.length) addLog(`🛡️ NATO 5. madde! ${N[b].name} için ${joined.length} ülke ${N[a].name}'e karşı savaşa girdi.`, 'war', b, a);
    }
    if (!chain) {
      for (let c = 0; c < G.n; c++) {
        if (c === a || c === b || !N[c].alive) continue;
        if (relOf(c, b) === ALLY && relOf(c, a) !== ALLY) { declareWar(c, a, true); }
        else if (relOf(c, a) === ALLY && relOf(c, b) === PEACE && !isP(c) && Math.random() < 0.5) declareWar(c, b, true);
      }
    }
    return w;
  }
  function endWar(w, msg) {
    const i = G.wars.indexOf(w); if (i < 0) return;
    G.wars.splice(i, 1); reindexWars();
    if (N[w.a].alive && N[w.b].alive) { setRel(w.a, w.b, PEACE); G.truce[w.a * G.n + w.b] = G.truce[w.b * G.n + w.a] = 40; }
    else setRel(w.a, w.b, PEACE);
    if (msg) addLog(msg, isP(w.a) || isP(w.b) ? 'good' : 'dim');
    UI.dirtyPanel = true;
  }
  function makePeace(a, b) { const w = findWar(a, b); if (w) endWar(w, `🕊️ ${nm(a)} ile ${nm(b)} barış imzaladı.`); }
  function aiAcceptsPeace(ai, other) {
    const w = findWar(ai, other); if (!w) return false;
    const me = N[ai], o = N[other], dur = G.day - w.start;
    if (me.troops < o.troops * 0.7) return true;
    if (dur > 60 && Math.random() < 0.5) return true;
    return dur > 25 && me.troops < o.troops * 1.2 && Math.random() < 0.35;
  }

  // cephe listeleri: (kendi hücre, düşman hücre) çiftleri
  const sumF = [];
  function rebuildFronts() {
    if (!G.wars.length) { for (const nat of N) nat.frontLen = 0; return; }
    let x0 = GW, y0 = GH, x1 = 0, y1 = 0;
    for (const w of G.wars) { w.fa.length = 0; w.fb.length = 0; for (const id of [w.a, w.b]) { const b = N[id].bbox; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } }
    const n = G.n;
    for (let y = Math.max(0, y0 - 1); y <= Math.min(GH - 1, y1 + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x <= Math.min(GW - 1, x1 + 1); x++) {
        const i = y * GW + x, o = owner[i]; if (o < 0) continue;
        if (x < GW - 1) { const p = owner[i + 1]; if (p >= 0 && p !== o) { const k = warOf[o * n + p]; if (k) { const w = G.wars[k - 1]; if (o === w.a) { w.fa.push(i, i + 1); w.fb.push(i + 1, i); } else { w.fb.push(i, i + 1); w.fa.push(i + 1, i); } } } }
        if (y < GH - 1) { const p = owner[i + GW]; if (p >= 0 && p !== o) { const k = warOf[o * n + p]; if (k) { const w = G.wars[k - 1]; if (o === w.a) { w.fa.push(i, i + GW); w.fb.push(i + GW, i); } else { w.fb.push(i, i + GW); w.fa.push(i + GW, i); } } } }
      }
    }
    for (const nat of N) nat.frontLen = 0;
    for (const w of G.wars) {
      const F = w.fa.length / 2; N[w.a].frontLen += F; N[w.b].frontLen += F; w.shipsA = shipsFor(w.fa); w.shipsB = shipsFor(w.fb);
      // cephedeki ortalama dağlık: A'nın saldırdığı (B'nin) hücreler ve tersi
      let ma = 0, mb = 0; const st = Math.max(2, ((w.fa.length / 80) | 0) * 2);
      let n = 0; for (let k = 0; k < w.fa.length; k += st) { ma += mtnCell[w.fa[k + 1]]; mb += mtnCell[w.fa[k]]; n++; }
      w.mtA = n ? ma / n : 0; w.mtB = n ? mb / n : 0;
    }
  }
  function shipsFor(list) {
    const out = [];
    if (!list.length) return out;
    for (let t = 0; t < 40 && out.length < 3; t++) {
      const k = ((Math.random() * list.length) / 2 | 0) * 2, c = list[k];
      if (!coastCell[c]) continue;
      const cx = c % GW, cy = (c / GW) | 0;
      for (let r = 1; r <= 3 && out.length < 3; r++) {
        const dx = [r, -r, 0, 0][(Math.random() * 4) | 0], dy = dx === 0 ? (Math.random() < 0.5 ? r : -r) : 0;
        const xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
        const k2 = yy * GW + xx;
        if (owner[k2] < 0 && !out.some((s) => Math.abs(s[0] - xx * CS) < 8 && Math.abs(s[1] - yy * CS) < 8)) { out.push([xx * CS + 1, yy * CS + 1]); break; }
      }
    }
    return out;
  }
  const KILL = 0.0025;
  function warTick(w, dd) {
    dd *= WSPD[settings.warSpeed];
    const A = N[w.a], B = N[w.b];
    const F = w.fa.length / 2;
    if (F === 0) { w.landT -= dd; if (w.landT <= 0) { w.landT = 3 + Math.random() * 4; tryLanding(w); } return; }
    const shA = F / Math.max(F, A.frontLen), shB = F / Math.max(F, B.frontLen);
    const SA = A.troops * qual(A) * shA * A.morale * (w.shipsA.length ? 1.1 : 1) * (w.stA === 'def' ? 0.8 : 1);
    const SB = B.troops * qual(B) * shB * B.morale * (w.shipsB.length ? 1.1 : 1) * (w.stB === 'def' ? 0.8 : 1);
    const rnd = 0.8 + Math.random() * 0.4;
    const gm = Math.sqrt((SA + 1) * (SB + 1)), rq = Math.pow((SA + 1) / (SB + 1), 0.35);
    const mA = w.mtA || 0, mB = w.mtB || 0; // dağda saldıran çok kayıp verir, savunan korunur
    let lossA = KILL * gm / rq * dd * rnd * (w.stA === 'def' ? 0.65 : 1) * (w.stB === 'def' ? 0.85 : 1) * (1 + mA * 0.9) / (1 + mB * 0.6);
    let lossB = KILL * gm * rq * dd * rnd * (w.stB === 'def' ? 0.65 : 1) * (w.stA === 'def' ? 0.85 : 1) * (1 + mB * 0.9) / (1 + mA * 0.6);
    lossA = Math.min(lossA, A.troops * shA); lossB = Math.min(lossB, B.troops * shB);
    A.troops -= lossA; B.troops -= lossB; A.cas += lossA; B.cas += lossB; w.casA += lossA; w.casB += lossB;
    // ordusu biten ülke teslim olur: tüm toprakları ona son savaşan tarafa geçer
    const deadA = A.troops < Math.max(300, A.base * 0.005), deadB = B.troops < Math.max(300, B.base * 0.005);
    if (deadA || deadB) {
      const lose = deadB && (!deadA || B.troops <= A.troops) ? B : A, win = lose === A ? B : A;
      addLog(`🏳️ ${lose.name} ordusu tükendi! Tüm toprakları ${win.name} ülkesine geçti.`, isP(win.id) ? 'good' : isP(lose.id) ? 'bad' : 'war', win.id, lose.id);
      annex(lose.id, win.id); G.frontT = 0; mapDirty = true; UI.dirtyPanel = true;
      return;
    }
    const ratio = (SA + 1) / (SB + 1);
    const sF = Math.sqrt(F) * 0.7 + F * 0.02;
    if (w.tgtA >= 0 && owner[w.tgtA] !== w.b) targetDone(w, 'A');
    if (w.tgtB >= 0 && owner[w.tgtB] !== w.a) targetDone(w, 'B');
    const rateA = w.stA === 'def' ? 0 : sF * clamp((ratio - 0.9 - mA * 0.5) * 0.25, 0, 0.5) * (w.tgtA >= 0 ? 1.3 : 1) / (1 + mA * 1.5);
    const rateB = w.stB === 'def' ? 0 : sF * clamp((1 / ratio - 0.9 - mB * 0.5) * 0.25, 0, 0.5) * (w.tgtB >= 0 ? 1.3 : 1) / (1 + mB * 1.5);
    w.progA += rateA * dd; w.progB += rateB * dd;
    let guard = 0;
    if (!w.nTokA) while (w.progA >= 1 && guard++ < 60) { w.progA -= 1; takeFrom(w.fa, w.a, w.b, w.tgtA); }
    guard = 0;
    if (!w.nTokB) while (w.progB >= 1 && guard++ < 60) { w.progB -= 1; takeFrom(w.fb, w.b, w.a, w.tgtB); }
    const cap = Math.max(6, F * 0.15);
    if (w.progA > cap) w.progA = cap; if (w.progB > cap) w.progB = cap;
  }
  function targetDone(w, side) {
    const key = side === 'A' ? 'tgtA' : 'tgtB', me = side === 'A' ? w.a : w.b, c = w[key];
    w[key] = -1;
    if (isP(me) && owner[c] === me) { addLog('🎯 Hedef ele geçirildi! Yeni hedef için düşman toprağına dokun.', 'good'); sfx('buy'); }
  }
  function takeFrom(list, me, en, tgt) {
    // hedef varsa: cephedeki birkaç noktadan hedefe en yakın olanı seç (öncü kol)
    let k = -1;
    if (tgt >= 0 && Math.random() < 0.8) {
      const tx = cellX(tgt), ty = cellY(tgt); let bd = 1e12;
      for (let t = 0; t < 14 && list.length; t++) {
        const j = ((Math.random() * list.length) / 2 | 0) * 2;
        if (owner[list[j]] !== me || owner[list[j + 1]] !== en) { list[j] = list[list.length - 2]; list[j + 1] = list[list.length - 1]; list.length -= 2; continue; }
        const e = list[j + 1], d = (cellX(e) - tx) ** 2 + (cellY(e) - ty) ** 2;
        if (d < bd) { bd = d; k = j; }
      }
    }
    for (let t = 0; k < 0 && t < 8; t++) {
      if (!list.length) return;
      const j = ((Math.random() * list.length) / 2 | 0) * 2;
      if (owner[list[j]] !== me || owner[list[j + 1]] !== en) { list[j] = list[list.length - 2]; list[j + 1] = list[list.length - 1]; list.length -= 2; continue; }
      k = j;
    }
    if (k < 0) return;
    const e = list[k + 1];
    capture(e, me);
    list[k + 1] = list[list.length - 1]; list[k] = list[list.length - 2]; list.length -= 2;
    // ilerleme: yeni hücrenin komşularını listeye ekle
    const x = e % GW;
    const ns = [x > 0 ? e - 1 : -1, x < GW - 1 ? e + 1 : -1, e >= GW ? e - GW : -1, e < GN - GW ? e + GW : -1];
    for (const q of ns) if (q >= 0 && owner[q] === en) list.push(e, q);
  }
  function tryLanding(w) {
    const A = N[w.a], B = N[w.b];
    const [att, def] = A.troops >= B.troops * 0.8 ? [A, B] : [B, A];
    if (att.troops < 5000 || def.cells === 0) return;
    const b = def.bbox, cands = [];
    const step = Math.max(1, Math.floor(Math.sqrt(((b[2] - b[0] + 1) * (b[3] - b[1] + 1)) / 3000)));
    for (let y = b[1]; y <= b[3]; y += step) for (let x = b[0]; x <= b[2]; x += step) { const i = y * GW + x; if (owner[i] === def.id && coastCell[i]) cands.push(i); }
    if (!cands.length) return;
    const tg = att.id === w.a ? w.tgtA : w.tgtB;
    const ref = tg >= 0 ? tg : att.capCell >= 0 ? att.capCell : 0;
    const ax = cellX(ref), ay = cellY(ref);
    let best = cands[0], bd = 1e12;
    for (const c of cands) { const d = (cellX(c) - ax) ** 2 + (cellY(c) - ay) ** 2 + Math.random() * 400; if (d < bd) { bd = d; best = c; } }
    const cost = Math.min(att.troops * 0.03, 15000);
    att.troops -= cost; att.cas += cost * 0.3;
    capture(best, att.id);
    const x = best % GW;
    for (const q of [x > 0 ? best - 1 : -1, x < GW - 1 ? best + 1 : -1, best - GW, best + GW]) if (q >= 0 && q < GN && owner[q] === def.id) capture(q, att.id);
    G.frontT = 0;
    if (isP(att.id) || isP(def.id)) addLog(`⚓ ${att.name}, ${def.name} kıyısına çıkarma yaptı!`, isP(att.id) ? 'good' : 'bad');
  }
  function capture(c, nw, noAnim) {
    const old = owner[c];
    owner[c] = nw;
    if (!noAnim) startAnim(c, old);
    const A = N[nw]; A.cells++;
    const x = c % GW, y = (c / GW) | 0, b = A.bbox;
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
    if (old >= 0) N[old].cells--;
    paintCell(c);
    const city = cityAt.get(c);
    if (city) {
      if (old >= 0) N[old].cities--; A.cities++;
      city.lost = nw !== city.orig;
      city.flash = 3;
      if (city.lost) {
        const big = isP(nw) || isP(old);
        addLog(`🏙️ ${city.name} ${nw >= 0 ? nm(nw) + ' tarafından' : ''} ele geçirildi!`, big ? (isP(nw) ? 'good' : 'bad') : 'dim', nw, old);
        if (big) sfx('boom');
        if (city.capital && old === city.orig) { N[old].capLost = true; N[old].morale = 0.7; addLog(`🏛️ ${nm(old)} başkenti ${city.name} düştü!`, isP(old) ? 'bad' : isP(nw) ? 'good' : 'war'); }
      } else if (city.capital) { N[nw].capLost = false; N[nw].morale = 1; addLog(`🏛️ ${nm(nw)} başkenti ${city.name} geri alındı!`, isP(nw) ? 'good' : 'dim'); }
    }
    if (old >= 0 && N[old].cells <= 0) eliminate(old, nw);
  }
  function eliminate(id, by) {
    const nat = N[id]; if (!nat.alive) return;
    // yenilen ülkenin kalan askerleri ve yedekleri kazanana katılır
    if (by >= 0 && N[by].alive) {
      const t = Math.round(nat.troops), r = Math.round(nat.reserve || 0);
      N[by].troops += t; N[by].reserve = (N[by].reserve || 0) + r;
      if (t + r > 0) addLog(`🪖 ${nat.name} ordusundan kalan ${num(t)} asker${r ? ' ve ' + num(r) + ' yedek' : ''} ${N[by].name} ordusuna katıldı!`, isP(by) ? 'good' : 'dim', by, id);
    }
    nat.alive = false; nat.troops = 0; nat.reserve = 0; nat.tokens.length = 0; nat.label = null;
    for (const w of G.wars.slice()) if (w.a === id || w.b === id) endWar(w);
    addLog(`☠️ ${nat.name} haritadan silindi! (${nm(by)})`, isP(id) ? 'bad' : isP(by) ? 'good' : 'war', by, id);
    if (isP(by)) sfx('win');
  }
  function annex(id, by) {
    const nat = N[id], b = nat.bbox;
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) { const i = y * GW + x; if (owner[i] === id) capture(i, by, true); }
    if (nat.alive) eliminate(id, by);
    queueLabel(by);
  }

  // ---------- günlük döngü ----------
  function daily() {
    G.day++;
    const n = G.n;
    for (const nat of N) {
      if (!nat.alive) continue;
      const atWar = G.wars.some((w) => w.a === nat.id || w.b === nat.id);
      const inc = 5 + nat.cells * 0.05 + nat.cities * 4;
      const up = nat.troops / 1000 * 0.12;
      nat.net = inc * (isP(nat.id) ? 1 : { easy: 0.8, normal: 1, hard: 1.3 }[G.difficulty]) - up;
      nat.money += nat.net;
      if (nat.money < 0) { nat.money = 0; nat.troops *= 0.995; }
      if (G.sandbox && isP(nat.id)) { nat.money = 999999; nat.mslCd = 0; }
      if (nat.mslCd > 0) nat.mslCd--;
      // seferberlik: savaşta yedekler katılır
      if (G.god) { if (atWar && nat.reserve > 0) { const m = Math.min(nat.reserve, Math.max(200, nat.reserve0 * 0.012)); nat.reserve -= m; nat.troops += m; } }
      else if (atWar && nat.troops < nat.base * 1.6) nat.troops += nat.base * 0.004;
      if (!atWar && nat.morale < 1) nat.morale = Math.min(1, nat.morale + 0.01);
      if (Math.abs(nat.cells - nat.labelCells) > Math.max(2, nat.labelCells * 0.03)) queueLabel(nat.id);
    }
    for (let i = 0; i < n * n; i++) if (G.truce[i] > 0) G.truce[i]--;
    if (G.day % 2 === 0) computeNbrs();
    // teslim/ilhak yok: ülke ancak son toprağını kaybedince yok olur
    for (const nat of N) if (nat.alive && !isP(nat.id) && (G.day + nat.id) % 2 === 0) ai(nat);
    updateTokenTargets();
    checkEnd();
    if (G.day % 30 === 0 && !G.demo) autosave();
    UI.dirtyTop = true; UI.dirtyPanel = true;
  }
  function ai(nat) {
    const n = G.n, myWars = G.wars.filter((w) => w.a === nat.id || w.b === nat.id);
    const aggr = nat.aggr * { easy: 0.6, normal: 1, hard: 1.4 }[G.difficulty];
    // asker alımı
    const spend = myWars.length ? nat.money * 0.6 : (nat.troops < nat.base ? nat.money * 0.3 : 0);
    const sp = G.god ? 0 : Math.min(spend, Math.max(0, (nat.base * 1.8 - nat.troops) / 20));
    if (sp > 200) { nat.money -= sp; nat.troops += sp * 20; }
    // savaş kararı
    const grace = { easy: 60, normal: 30, hard: 15 }[G.difficulty];
    if ((!G.god || settings.aiWars) && !myWars.length && G.day > grace && Math.random() < 0.006 * aggr) {
      const cands = [];
      for (let j = 0; j < n; j++) {
        if (j === nat.id || !N[j].alive || !G.nbr[nat.id * n + j] || relOf(nat.id, j) !== PEACE || G.truce[nat.id * n + j] > 0) continue;
        if (N[j].troops * 2.2 < nat.troops && G.op[nat.id * n + j] < 15) cands.push(j);
      }
      if (cands.length) declareWar(nat.id, cands[(Math.random() * cands.length) | 0]);
    }
    for (const w of myWars) {
      const other = w.a === nat.id ? w.b : w.a, dur = G.day - w.start;
      // savunma/saldırı duruşu
      const mine = w.a === nat.id ? 'stA' : 'stB', tk = w.a === nat.id ? 'tgtA' : 'tgtB';
      if (w[tk] < 0) { const cc = N[other].capCell; w[tk] = cc >= 0 && owner[cc] === other ? cc : randomOwnCell(N[other]); }
      w[mine] = nat.troops < N[other].troops * 0.5 ? 'def' : 'off';
      if (nat.mslCd === 0 && (G.god ? Math.random() < { kapali: 0, az: 0.12, normal: 0.5, cok: 1.5 }[settings.missiles || 'az'] * (MISSILE[nat.a2] || 0.02) : nat.money > 1500 && Math.random() < 0.06)) {
        const list = w.a === nat.id ? w.fa : w.fb;
        if (list.length) { const k = ((Math.random() * list.length) / 2 | 0) * 2; launchMissile(nat.id, list[k + 1]); }
      }
    }
  }
  function checkEnd() {
    if (G.over) return;
    if (G.sandbox) {
      if (G.player >= 0 && !N[G.player].alive && G.phase === 'play') { G.phase = 'pick'; G.player = -1; UI.sel = -1; addLog('☠️ Ülken yok oldu. Yeni bir ülke seç.', 'bad'); pickHint(); }
      return;
    }
    if (G.player >= 0 && !G.observer) {
      const me = N[G.player];
      if (!me.alive) { G.over = true; endModal(false); }
      else if (me.cells >= G.landCells * 0.35) { G.over = true; endModal(true); }
    }
  }

  // ---------- füzeler ----------
  const missiles = []; let missileCount = 0;
  function launchMissile(o, targetCell) {
    const nat = N[o];
    if (nat.capCell < 0) return false;
    if (G.god) nat.mslCd = 6;
    if (!G.god && !(G.sandbox && isP(o))) { if (nat.money < MISSILE_COST || nat.mslCd > 0) return false; nat.money -= MISSILE_COST; nat.mslCd = 25; }
    missileCount++;
    let m = missiles.find((x) => !x.on); if (!m) { m = {}; missiles.push(m); }
    const sx = cellX(nat.capCell), sy = cellY(nat.capCell), tx = cellX(targetCell), ty = cellY(targetCell);
    Object.assign(m, { on: true, owner: o, sx, sy, tx, ty, t: 0, len: Math.max(1, Math.hypot(tx - sx, ty - sy)), cell: targetCell, x: sx, y: sy });
    if (isP(o) || isP(owner[targetCell])) { addLog(`🚀 ${nm(o)} füze fırlattı!`, isP(o) ? 'good' : 'bad'); if (isP(owner[targetCell])) sfx('alert'); }
    return true;
  }
  function updateMissiles(dd) {
    for (const m of missiles) {
      if (!m.on) continue;
      m.t += 260 * dd;
      const f = Math.min(1, m.t / m.len);
      m.x = m.sx + (m.tx - m.sx) * f; m.y = m.sy + (m.ty - m.sy) * f - Math.sin(Math.PI * f) * Math.min(80, m.len * 0.25);
      if (f >= 1) {
        m.on = false;
        const t = owner[m.cell];
        explode(m.tx, m.ty, 1.3);
        if (t >= 0 && t !== m.owner) { const k = G.god ? Math.min(N[t].troops * 0.002, 1500) : Math.min(N[t].troops * 0.04, 25000); if (G.god) N[t].morale = Math.max(0.7, N[t].morale - 0.002); N[t].troops -= k; N[t].cas += k; const w = findWar(m.owner, t); if (w) { if (w.a === t) w.casA += k; else w.casB += k; } }
        if (isP(t) || isP(m.owner)) { sfx('bigboom'); shake = 10; vibrate(80); }
      }
    }
  }

  // ---------- efektler ----------
  const fx = [];
  function explode(x, y, size) {
    const n = Math.round(12 * size);
    for (let i = 0; i < n; i++) {
      let p = fx.find((f) => !f.on); if (!p) { if (fx.length > 300) return; p = {}; fx.push(p); }
      const a = Math.random() * 6.283, sp = (4 + Math.random() * 14) * size;
      Object.assign(p, { on: true, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.5 * size, r: (0.6 + Math.random() * 1.2) * size, c: i % 3 === 0 ? '#fff3b0' : i % 3 === 1 ? '#ff8c2a' : '#d6402a' });
      p.max = p.life;
    }
  }
  function updateFx(dt) {
    let any = false;
    for (const f of fx) { if (!f.on) continue; any = true; f.life -= dt; if (f.life <= 0) { f.on = false; continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
    if (shake > 0) { shake = Math.max(0, shake - dt * 25); any = true; }
    return any;
  }

  // ---------- bayrak birlikleri ----------
  function tokenCount(nat, atWar) {
    const dens = settings.density === 'high' ? 1.5 : settings.density === 'low' ? 0.5 : 1;
    if (atWar) return Math.max(4, Math.round(clamp(nat.troops / 30000, 4, 16) * dens));
    return Math.max(1, Math.round(clamp(Math.min(nat.troops / 200000, nat.cells / 80), 1, 4) * dens));
  }
  function randomOwnCell(nat) {
    const b = nat.bbox;
    for (let t = 0; t < 40; t++) { const x = b[0] + ((Math.random() * (b[2] - b[0] + 1)) | 0), y = b[1] + ((Math.random() * (b[3] - b[1] + 1)) | 0), i = y * GW + x; if (owner[i] === nat.id) return i; }
    return nat.capCell >= 0 && owner[nat.capCell] === nat.id ? nat.capCell : -1;
  }
  // Asker hedefi: saldıran asker düşman toprağının içine yürür, diğerleri cephenin arkasında bekler
  function tokenTarget(nat, fr, tk) {
    if (fr.length) {
      const f = fr[(Math.random() * fr.length) | 0], list = f.list;
      let k = ((Math.random() * list.length) / 2 | 0) * 2;
      if (f.sp && Math.random() < 0.7) {
        let bd = 1e12;
        for (let t = 0; t < 10; t++) { const j = ((Math.random() * list.length) / 2 | 0) * 2, d = (cellX(list[j + 1]) - f.sp[0]) ** 2 + (cellY(list[j + 1]) - f.sp[1]) ** 2; if (d < bd) { bd = d; k = j; } }
      }
      const c = list[k], e = list[k + 1];
      tk.w = f.w; tk.en = f.en;
      if (tk.att) {
        let dx, dy;
        if (f.sp) { dx = f.sp[0] - cellX(e); dy = f.sp[1] - cellY(e); } else { dx = cellX(e) - cellX(c); dy = cellY(e) - cellY(c); }
        const d = Math.hypot(dx, dy) || 1; tk.dx = dx / d; tk.dy = dy / d;
        tk.tx = cellX(c) + (Math.random() - 0.5) * 1.5; tk.ty = cellY(c) + (Math.random() - 0.5) * 1.5;
        return true;
      }
      const back = 1.5 + Math.random() * 4, dx = cellX(c) - cellX(e), dy = cellY(c) - cellY(e);
      tk.tx = cellX(c) + dx * back + (Math.random() - 0.5) * 3; tk.ty = cellY(c) + dy * back + (Math.random() - 0.5) * 3;
      return true;
    }
    tk.w = null;
    const c = randomOwnCell(nat); if (c < 0) return false;
    tk.tx = cellX(c) + (Math.random() - 0.5) * 2; tk.ty = cellY(c) + (Math.random() - 0.5) * 2;
    return true;
  }
  function updateTokenTargets() {
    for (const w of G.wars) { w.nTokA = 0; w.nTokB = 0; }
    for (const nat of N) {
      if (!nat.alive) continue;
      const fr = [];
      for (const w of G.wars) {
        if (w.a === nat.id && w.fa.length) fr.push({ w, list: w.fa, en: w.b, sp: w.tgtA >= 0 ? [cellX(w.tgtA), cellY(w.tgtA)] : null });
        else if (w.b === nat.id && w.fb.length) fr.push({ w, list: w.fb, en: w.a, sp: w.tgtB >= 0 ? [cellX(w.tgtB), cellY(w.tgtB)] : null });
      }
      const want = tokenCount(nat, fr.length > 0);
      while (nat.tokens.length > want) nat.tokens.pop();
      while (nat.tokens.length < want) {
        const tk = { x: 0, y: 0, tx: 0, ty: 0, att: Math.random() < 0.7, w: null, en: -1, dx: 0, dy: 0 };
        if (!tokenTarget(nat, fr, tk)) break;
        const bk = tk.att && tk.w ? 4 + Math.random() * 6 : 0;
        tk.x = tk.tx - tk.dx * bk + (Math.random() - 0.5) * 2; tk.y = tk.ty - tk.dy * bk + (Math.random() - 0.5) * 2;
        if (owner[cellAt(tk.x, tk.y)] !== nat.id) { tk.x = tk.tx; tk.ty = tk.ty; tk.y = tk.ty; }
        nat.tokens.push(tk);
      }
      for (const tk of nat.tokens) {
        const oc = owner[cellAt(tk.tx, tk.ty)];
        const lost = tk.w ? !G.wars.includes(tk.w) || (tk.att ? oc !== nat.id && oc !== tk.en : oc !== nat.id) : (fr.length > 0 || oc !== nat.id);
        if (lost || (nat.forceRe && tk.att) || Math.random() < (tk.att ? 0.05 : 0.1)) tokenTarget(nat, fr, tk);
        if (tk.w && tk.att) { if (tk.w.a === nat.id) tk.w.nTokA++; else tk.w.nTokB++; }
      }
      nat.forceRe = false;
    }
  }
  // askerin çevresindeki düşman hücrelerini daire şeklinde ele geçir (yakından uzağa)
  const capBuf = [];
  function captureAround(x, y, me, en, w, side) {
    const key = side === 'A' ? 'progA' : 'progB';
    if (w[key] < 1) return false;
    const R = 1.7, cx = x / CS - 0.5, cy = y / CS - 0.5;
    capBuf.length = 0;
    for (let yy = Math.floor(cy - R); yy <= Math.ceil(cy + R); yy++) {
      if (yy < 0 || yy >= GH) continue;
      for (let xx = Math.floor(cx - R); xx <= Math.ceil(cx + R); xx++) {
        if (xx < 0 || xx >= GW) continue;
        const d = (xx - cx) ** 2 + (yy - cy) ** 2; if (d > R * R) continue;
        const c = yy * GW + xx; if (owner[c] === en) capBuf.push(d, c);
      }
    }
    if (!capBuf.length) return true;
    const idx = []; for (let i = 0; i < capBuf.length; i += 2) idx.push(i);
    idx.sort((p, q) => capBuf[p] - capBuf[q]);
    let got = 0;
    for (const i of idx) { const cost = 1 + mtnCell[capBuf[i + 1]] * 1.5; if (w[key] < cost || got >= 2) break; if (owner[capBuf[i + 1]] !== en) continue; w[key] -= cost; got++; capture(capBuf[i + 1], me); if (!N[en].alive) break; }
    return w[key] >= 0;
  }
  function moveTokens(dt, running) {
    const sp = dt * Math.pow(Math.max(1, Math.min(G.speed, 8)), 0.6);
    for (const nat of N) for (const t of nat.tokens) {
      if (running && t.att && t.w && G.wars.includes(t.w)) {
        const w = t.w, side = w.a === nat.id ? 'A' : 'B';
        if ((side === 'A' ? w.stA : w.stB) === 'def') continue;
        // hedefe varınca ileri yürümeye devam et
        if (Math.hypot(t.tx - t.x, t.ty - t.y) < 0.4) {
          const nx = t.x + t.dx * 3, ny = t.y + t.dy * 3, oc = owner[cellAt(nx, ny)];
          if (oc === t.en || oc === nat.id) { t.tx = nx; t.ty = ny; } else continue;
        }
        const dx = t.tx - t.x, dy = t.ty - t.y, d = Math.hypot(dx, dy) || 1;
        const cur = cellAt(t.x, t.y), home = cur >= 0 && owner[cur] === nat.id;
        const step = Math.min(d, sp * (home ? 1.2 + d * 0.08 : 1.1));
        const nx = t.x + (dx / d) * step, ny = t.y + (dy / d) * step;
        const c = cellAt(nx, ny), oc = c >= 0 ? owner[c] : -1;
        if (oc === t.en) { captureAround(nx, ny, nat.id, t.en, w, side); if (owner[c] !== nat.id) continue; }
        t.x = nx; t.y = ny;
        continue;
      }
      const dx = t.tx - t.x, dy = t.ty - t.y, d = Math.hypot(dx, dy); if (d < 0.01) continue;
      const step = Math.min(d, sp * (0.9 + d * 0.1));
      t.x += (dx / d) * step; t.y += (dy / d) * step;
    }
  }

  // ---------- bayraklar ----------
  let flagCv = [], flagURL = [], flagReady = false;
  const flagImg = new Image();
  flagImg.onload = () => { flagReady = true; if (G) buildFlags(); };
  flagImg.src = window.FLAGS_PNG || '';
  let flagPix = [], flagPalDirty = false;
  // yüksek çözünürlüklü bayrak atlası (16 sütun, 256x186 hücre, 4096x2048)
  const FHW = 256, FHH = 186, FPW = 96, FPH = 70;
  const flagHi = new Image(); let flagHiReady = false;
  flagHi.onload = () => { flagHiReady = true; if (G) buildFlags(); };
  flagHi.src = window.FLAGS_HI || '';
  function flagRecolor(nat) {
    if (GL_ON || !ovOwn || settings.natFlags !== 'ulke') return;
    const b = nat.bbox; colorRect(b[0] * OR - 2, b[1] * OR - 2, (b[2] + 1) * OR + 2, (b[3] + 1) * OR + 2);
  }
  function buildFlags() {
    flagPix = GL_ON ? [] : N.map((nat) => {
      if (!flagHiReady) return null;
      const c = document.createElement('canvas'); c.width = FPW; c.height = FPH; const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(flagHi, (nat.ci % 16) * FHW, Math.floor(nat.ci / 16) * FHH, FHW, FHH, 0, 0, FPW, FPH);
      try { return new Uint32Array(x.getImageData(0, 0, FPW, FPH).data.buffer.slice(0)); } catch (e) { return null; }
    });
    if (GL_ON) glFlagTex(); else if (G && settings.natFlags === 'ulke') paintAll();
    flagCv = N.map((nat) => {
      const c = document.createElement('canvas'); c.width = 48; c.height = 32;
      const x = c.getContext('2d');
      if (flagReady) x.drawImage(flagImg, (nat.ci % 16) * 48, Math.floor(nat.ci / 16) * 32, 48, 32, 0, 0, 48, 32);
      else { x.fillStyle = css(natRGB[nat.id] || [128, 128, 128]); x.fillRect(0, 0, 48, 32); }
      x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; x.strokeRect(0, 0, 48, 32);
      return c;
    });
    flagURL = flagCv.map((c) => { try { return c.toDataURL(); } catch (e) { return ''; } });
    UI.panelHTML = ''; UI.dirtyPanel = true; UI.dirtyTop = true; needRender = true;
  }
  const flagTag = (o, cls) => (o >= 0 && flagURL[o] ? `<img class="${cls || 'flag'}" src="${flagURL[o]}" alt="">` : '');

  // ---------- ülke katmanı ----------
  const OR = 4, OW = GW * OR, OH = GH * OR, TW = Math.ceil(OW / 128), tileDirty = new Uint8Array(TW * Math.ceil(OH / 128)), dirtyList = [];
  let ovCv, ovCtx, ovImg, ovBuf, natRGB = [], natCSS = [], dirty = null;
  const pack = (r, g, b, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  function computeColors() {
    natRGB = N.map((nat) => {
      const s = settings.style === 'gece' ? 0.55 : 0.55, l = settings.style === 'gece' ? 0.42 : settings.style === 'siyasi' ? 0.5 : 0.52;
      return hsl(nat.hue, s, l);
    });
    natCSS = natRGB.map((c) => css(c));
    const st = settings.style, a0 = st === 'siyasi' ? 255 : st === 'gece' ? 150 : 112, a1 = st === 'siyasi' ? 255 : a0 + 30;
    const lift = (c, k) => [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k].map((v) => v | 0);
    colBase = natRGB.map((c) => pack(c[0], c[1], c[2], a0)); colOcc = natRGB.map((c) => pack(c[0], c[1], c[2], a1));
    colSel = natRGB.map((c) => { const l = lift(c, 0.25); return pack(l[0], l[1], l[2], Math.min(255, a0 + 40)); });
    colSelOcc = natRGB.map((c) => { const l = lift(c, 0.25); return pack(l[0], l[1], l[2], Math.min(255, a1 + 40)); });
  }
  // Yumuşak sınırlar: her katman pikseli, çevresindeki hücrelerin ağırlıklı oylamasıyla sahibini seçer
  let landMask = null, ovOwn = null, ovOrg = null, KER = null, colBase = [], colOcc = [], colSel = [], colSelOcc = [];
  const vCand = new Int32Array(32), vSum = new Float32Array(32);
  function buildKernel() {
    KER = []; const R = 1.85;
    for (let sy = 0; sy < OR; sy++) for (let sx = 0; sx < OR; sx++) {
      const u = (sx + 0.5) / OR - 0.5, v = (sy + 0.5) / OR - 0.5, l = [];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.hypot(u - dx, v - dy); if (d < R) l.push(dx, dy, (R - d) * (R - d)); }
      KER.push(l);
    }
  }
  function voteRect(src, dst, x0, y0, x1, y1) {
    const anim = src === owner;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(OW - 1, x1); y1 = Math.min(OH - 1, y1);
    for (let y = y0; y <= y1; y++) {
      const cy = (y / OR) | 0, sy = y - cy * OR;
      for (let x = x0; x <= x1; x++) {
        const i = y * OW + x;
        if (!landMask[i]) { dst[i] = -1; continue; }
        const cx = (x / OR) | 0, ker = KER[sy * OR + (x - cx * OR)];
        let n = 0;
        for (let k = 0; k < ker.length; k += 3) {
          const xx = cx + ker[k], yy = cy + ker[k + 1];
          if (xx < 0 || yy < 0 || xx >= GW || yy >= GH) continue;
          const ci = yy * GW + xx, o = src[ci]; if (o < 0) continue;
          let wgt = ker[k + 2];
          if (anim && animA[ci] < 1) {
            const po = prevO[ci], a = animA[ci];
            if (po >= 0) { let j = 0; while (j < n && vCand[j] !== po) j++; if (j === n) { vCand[n] = po; vSum[n] = 0; n++; } vSum[j] += wgt * (1 - a); }
            wgt *= a;
          }
          let j = 0; while (j < n && vCand[j] !== o) j++;
          if (j === n) { vCand[n] = o; vSum[n] = 0; n++; }
          vSum[j] += wgt;
        }
        if (!n) { dst[i] = -1; continue; }
        let best = 0; for (let j = 1; j < n; j++) if (vSum[j] > vSum[best]) best = j;
        dst[i] = vCand[best];
      }
    }
  }
  function colorRect(x0, y0, x1, y1) {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(OW - 1, x1); y1 = Math.min(OH - 1, y1);
    const pol = settings.style === 'siyasi';
    const lineStrong = pol ? pack(30, 30, 30, 210) : pack(255, 255, 255, 235);
    const lineWeak = pol ? pack(30, 30, 30, 90) : pack(255, 255, 255, 115);
    const sel = UI.sel, flagOn = settings.natFlags === 'ulke';
    for (let y = y0; y <= y1; y++) {
      let i = y * OW + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const o = ovOwn[i];
        if (o < 0) { ovBuf[i] = 0; continue; }
        const r = x < OW - 1 ? ovOwn[i + 1] : -1, b = y < OH - 1 ? ovOwn[i + OW] : -1;
        if ((r >= 0 && r !== o) || (b >= 0 && b !== o)) { ovBuf[i] = lineStrong; continue; }
        const g = ovOrg[i], gr = x < OW - 1 ? ovOrg[i + 1] : -1, gb = y < OH - 1 ? ovOrg[i + OW] : -1;
        if ((gr >= 0 && gr !== g) || (gb >= 0 && gb !== g)) { ovBuf[i] = lineWeak; continue; }
        const occ = g !== N[o].ci;
        if (flagOn) { const fr = N[o].fr, fp = flagPix[o]; if (fr && fp) {
          let fx = ((x + 0.5) * CS / OR - fr[0]) / fr[2], fy = ((y + 0.5) * CS / OR - fr[1]) / fr[3];
          if (fx < -0.2 || fx > 1.2 || fy < -0.2 || fy > 1.2) { fx -= Math.floor(fx); fy -= Math.floor(fy); }
          fx = clamp(fx, 0, 0.999); fy = clamp(fy, 0, 0.999);
          ovBuf[i] = (fp[((fy * 0.98 + 0.01) * FPH | 0) * FPW + ((fx * 0.98 + 0.01) * FPW | 0)] & 0xffffff | (o === sel ? 0xf5000000 : 0xd6000000)) >>> 0; continue; } }
        ovBuf[i] = o === sel ? (occ ? colSelOcc[o] : colSel[o]) : (occ ? colOcc[o] : colBase[o]);
      }
    }
    for (let ty = y0 >> 7; ty <= y1 >> 7; ty++) for (let tx = x0 >> 7; tx <= x1 >> 7; tx++) { const t = ty * TW + tx; if (!tileDirty[t]) { tileDirty[t] = 1; dirtyList.push(t); } }
  }
  // değişen hücreleri 4x4 hücrelik bloklar halinde topla; her kare bir kez yeniden hesaplanır
  const BS = 4, BW = Math.ceil(GW / BS), BH = Math.ceil(GH / BS), blockDirty = new Uint8Array(BW * BH), blockList = [];
  function paintCell(c) {
    if (GL_ON) { glCell(c); return; }
    if (!ovOwn) return;
    const cx = c % GW, cy = (c / GW) | 0;
    const bx0 = Math.max(0, Math.floor((cx - 2) / BS)), bx1 = Math.min(BW - 1, Math.floor((cx + 2) / BS));
    const by0 = Math.max(0, Math.floor((cy - 2) / BS)), by1 = Math.min(BH - 1, Math.floor((cy + 2) / BS));
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) { const b = by * BW + bx; if (!blockDirty[b]) { blockDirty[b] = 1; blockList.push(b); } }
  }
  function flushBlocks() {
    const P = BS * OR;
    for (const b of blockList) {
      blockDirty[b] = 0;
      const x0 = (b % BW) * P, y0 = ((b / BW) | 0) * P;
      voteRect(owner, ovOwn, x0, y0, x0 + P - 1, y0 + P - 1);
      colorRect(x0 - 1, y0 - 1, x0 + P - 1, y0 + P - 1);
    }
    blockList.length = 0;
  }
  // ele geçirilen hücrenin rengi kum gibi akarak yayılır
  const animA = new Float32Array(GN).fill(1), prevO = new Int16Array(GN).fill(-1), animList = [];
  function startAnim(c, old) {
    if (animA[c] >= 1) animList.push(c);
    prevO[c] = old; animA[c] = 0;
  }
  function stepAnim(dt) {
    if (!animList.length) return;
    const inc = dt / 0.7 * Math.sqrt(Math.max(1, Math.min(G.speed, 8)));
    let j = 0;
    for (let i = 0; i < animList.length; i++) {
      const c = animList[i]; animA[c] = Math.min(1, animA[c] + inc); paintCell(c);
      if (animA[c] < 1) animList[j++] = c; else prevO[c] = -1;
    }
    animList.length = j;
  }
  function paintNation(id) { if (GL_ON) { needRender = true; return; } if (!ovOwn) return; const b = N[id].bbox; colorRect(b[0] * OR - OR, b[1] * OR - OR, (b[2] + 2) * OR, (b[3] + 2) * OR); }
  function paintAll() {
    if (GL_ON) {
      for (const c of animList) { animA[c] = 1; prevO[c] = -1; } animList.length = 0;
      computeColors(); glPalette(); glAllCells(); mapDirty = true; needRender = true; return;
    }
    if (!ovCv) { ovCv = document.createElement('canvas'); ovCv.width = OW; ovCv.height = OH; ovCtx = ovCv.getContext('2d'); ovImg = ovCtx.createImageData(OW, OH); ovBuf = new Uint32Array(ovImg.data.buffer); }
    if (!KER) buildKernel();
    if (!ovOrg) {
      landMask = new Uint8Array(OW * OH);
      for (let y = 0; y < OH; y++) {
        const v = (y + 0.5) * CS / OR - 0.5, j0 = Math.max(0, Math.floor(v)), j1 = Math.min(H - 1, j0 + 1), fy = clamp(v - j0, 0, 1);
        for (let x = 0; x < OW; x++) {
          const u = (x + 0.5) * CS / OR - 0.5, i0 = Math.max(0, Math.floor(u)), i1 = Math.min(W - 1, i0 + 1), fx = clamp(u - i0, 0, 1);
          const l = (pixC[j0 * W + i0] ? (1 - fx) * (1 - fy) : 0) + (pixC[j0 * W + i1] ? fx * (1 - fy) : 0) + (pixC[j1 * W + i0] ? (1 - fx) * fy : 0) + (pixC[j1 * W + i1] ? fx * fy : 0);
          landMask[y * OW + x] = l >= 0.5 ? 1 : 0;
        }
      }
      ovOrg = new Int16Array(OW * OH); voteRect(cellC, ovOrg, 0, 0, OW - 1, OH - 1); ovOwn = new Int16Array(OW * OH);
    }
    for (const c of animList) { animA[c] = 1; prevO[c] = -1; } animList.length = 0;
    for (const b of blockList) blockDirty[b] = 0; blockList.length = 0;
    computeColors();
    voteRect(owner, ovOwn, 0, 0, OW - 1, OH - 1);
    colorRect(0, 0, OW - 1, OH - 1);
    for (const t of dirtyList) tileDirty[t] = 0; dirtyList.length = 0; ovCtx.putImageData(ovImg, 0, 0); mapDirty = true; needRender = true;
  }
  function flushOverlay() {
    if (GL_ON) { if (cellRow1 >= cellRow0) { glFlush(); mapDirty = true; } return; }
    if (blockList.length || dirtyList.length) mapDirty = true;
    if (blockList.length) flushBlocks();
    if (!dirtyList.length) return;
    for (const t of dirtyList) { tileDirty[t] = 0; const x = (t % TW) * 128, y = ((t / TW) | 0) * 128; ovCtx.putImageData(ovImg, 0, 0, x, y, Math.min(128, OW - x), Math.min(128, OH - y)); }
    dirtyList.length = 0; needRender = true;
  }



  // ---------- WebGL harita: her yakınlıkta pürüzsüz sınırlar ve kıyılar ----------
  const glc = $('#gl');
  let gl = null, glProg = null, glU = {}, glT = {}, glDPR = 1, glExtD = null;
  const cellTex = new Uint8Array(GN * 4);
  let cellRow0 = 1e9, cellRow1 = -1;
  try { if (glc && settings.gfx !== '2d' && !/[?&]nogl/.test(location.search)) gl = glc.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false }); } catch (e) { gl = null; }
  let GL_ON = !!gl && initGL();
  if (!GL_ON && glc) glc.style.display = 'none';
  function initGL() {
    try {
      glExtD = gl.getExtension('OES_standard_derivatives');
      const vs = `attribute vec2 aP; uniform vec2 uView; varying vec2 vS; void main(){ vS = vec2((aP.x+1.0)*0.5*uView.x, (1.0-aP.y)*0.5*uView.y); gl_Position = vec4(aP,0.0,1.0); }`;
      const score = (cand, cond) => `for (int i=0;i<9;i++){ float cand=${cand}[i]; if (${cond}) { float s=0.0; for (int j=0;j<9;j++){ s += (oid[j]==cand?wo[j]:0.0) + (pid[j]==cand?wp[j]:0.0); }
          if (s>best){ if (cand!=bid){ sec=best; sid=bid; } best=s; bid=cand; } else if (s>sec && cand!=bid){ sec=s; sid=cand; } } }`;
      const fs = `${glExtD ? '#extension GL_OES_standard_derivatives : enable\n' : ''}
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vS;
uniform vec3 uCam; uniform vec2 uOff; uniform vec2 uWorld; uniform vec2 uGrid;
uniform sampler2D tLand; uniform sampler2D tWater; uniform sampler2D tCell; uniform sampler2D tPal; uniform sampler2D tFlag; uniform sampler2D tNoise; uniform float uFlags, uLod; uniform vec2 uFlagGrid; uniform vec2 uFlagTex;
uniform float uAlpha, uAlphaOcc, uSel, uStyle, uPxW, uLineA, uWeakA; uniform vec3 uLine;
${glExtD ? '#define FW(x) fwidth(x)' : '#define FW(x) (uPxW*0.7)'}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec4 nz(vec2 p){ return texture2D(tNoise, p / 256.0); } // hazır gürültü dokusu (sin hesaplarından çok daha ucuz)
void main(){
  vec2 w = uCam.xy + (vS + uOff) / uCam.z;
  vec3 bg = uStyle > 1.5 ? vec3(0.012,0.027,0.06) : vec3(0.043,0.137,0.259);
  if (w.x < 0.0 || w.y < 0.0 || w.x > uWorld.x || w.y > uWorld.y) { gl_FragColor = vec4(bg,1.0); return; }
  vec2 uv = w / uWorld;
  vec4 wt = texture2D(tWater, uv);
  vec3 lc = texture2D(tLand, uv).rgb;
  float m = wt.a, fm = FW(m) * 0.75 + 0.0001;
  float land = smoothstep(0.5 - fm, 0.5 + fm, m);
  float dz = clamp(uCam.z * 0.15, 0.0, 1.0);
  float dz2 = clamp(uCam.z * 0.06, 0.0, 1.0);
  float dz3 = clamp(uCam.z * 0.025, 0.0, 1.0);
  float det = nz(w * 7.0).r * 0.4 + nz(w * 23.0).g * 0.3;
  if (dz2 > 0.0) det += nz(w * 71.0).b * 0.2 * dz2 + nz(w * 190.0 + 17.0).a * 0.1 * dz3;
  vec4 nr = nz(w * 11.0 + 3.1); float rel = nr.g - nr.b;
  lc *= 1.0 + (det - 0.5) * 0.22 * dz + rel * 0.12 * dz2;
  vec3 wc = wt.rgb * (1.0 + (nz(w * 2.5).a - 0.5) * 0.08);
  vec3 col = uStyle > 0.5 && uStyle < 1.5 ? mix(vec3(0.051,0.169,0.29), vec3(0.22,0.24,0.27), land) : mix(wc, lc, land);
  if (uStyle > 1.5) col = mix(bg, col, 0.45);
  vec2 p = w / ${CS.toFixed(1)} - 0.5, c0 = floor(p + 0.5);
  float bid = 0.0, gbid = 0.0, tot = 0.0, eS = 0.0, eW = 0.0;
  if (uLod > 0.5) {
    // uzaktan bakış: hücre ekranda çok küçük, yumuşatma oylamasına gerek yok (çok daha hızlı)
    vec4 t = texture2D(tCell, (c0 + 0.5) / uGrid), tr = texture2D(tCell, (c0 + vec2(1.5, 0.5)) / uGrid), td = texture2D(tCell, (c0 + vec2(0.5, 1.5)) / uGrid);
    float own = floor(t.r*255.0+0.5), prv = floor(t.g*255.0+0.5), org = floor(t.a*255.0+0.5);
    bid = (t.b < 0.5 && prv > 0.5) ? prv : own; gbid = org; tot = 1.0;
    float oR = floor(tr.r*255.0+0.5), oD = floor(td.r*255.0+0.5), gR = floor(tr.a*255.0+0.5), gD = floor(td.a*255.0+0.5);
    if ((oR > 0.5 && oR != own) || (oD > 0.5 && oD != own)) eS = 0.8;
    else if ((gR > 0.5 && gR != org) || (gD > 0.5 && gD != org)) eW = 0.7;
  } else {
  float oid[9]; float pid[9]; float wo[9]; float wp[9]; float gid[9]; float wg[9];
  float gtot = 0.0;
  for (int j=0;j<9;j++){
    float fj = float(j);
    vec2 cc = c0 + vec2(mod(fj,3.0)-1.0, floor(fj/3.0)-1.0), d = cc - p;
    float ww = max(0.0, 1.0 - dot(d,d) / 2.25); ww *= ww;
    if (cc.x < 0.0 || cc.y < 0.0 || cc.x >= uGrid.x || cc.y >= uGrid.y) ww = 0.0;
    vec4 t = texture2D(tCell, (cc + 0.5) / uGrid);
    float own = floor(t.r*255.0+0.5), prv = floor(t.g*255.0+0.5), a = t.b, org = floor(t.a*255.0+0.5);
    oid[j] = own; pid[j] = prv; wo[j] = own > 0.5 ? ww*a : 0.0; wp[j] = prv > 0.5 ? ww*(1.0-a) : 0.0;
    gid[j] = org; wg[j] = org > 0.5 ? ww : 0.0;
    tot += wo[j] + wp[j]; gtot += wg[j];
  }
  float best=0.0, sec=0.0, sid=0.0, gb=0.0, gs=0.0, gsid=0.0;
  bool same = true;
  for (int j=0;j<9;j++){ if (oid[j] != oid[4] || (wp[j] > 0.0 && pid[j] != oid[4]) || gid[j] != gid[4]) same = false; }
  if (same) { bid = oid[4]; best = tot; gbid = gid[4]; gb = gtot; }
  else {
  ${score('oid', 'cand > 0.5 && wo[i] > 0.0')}
  ${score('pid', 'cand > 0.5 && wp[i] > 0.0')}
  for (int i=0;i<9;i++){ float cand=gid[i]; if (cand > 0.5 && wg[i] > 0.0) { float s=0.0; for (int j=0;j<9;j++){ s += gid[j]==cand?wg[j]:0.0; }
    if (s>gb){ if (cand!=gbid){ gs=gb; gsid=gbid; } gb=s; gbid=cand; } else if (s>gs && cand!=gbid){ gs=s; gsid=cand; } } }
  }
  if (gsid > 0.5 && gtot > 0.0) { float gm = (gb - gs) / gtot, f = FW(gm) + 0.0001; eW = 1.0 - smoothstep(f*0.5, f*1.5, gm); }
  if (sid > 0.5) { float mr = (best - sec) / tot, f = FW(mr) + 0.0001; eS = 1.0 - smoothstep(f*0.7, f*1.9, mr); }
  }
  if (bid > 0.5 && tot > 0.0) {
    vec4 pc = texture2D(tPal, vec2((bid+0.5)/256.0, 0.125));
    float home = floor(texture2D(tPal, vec2((bid+0.5)/256.0, 0.375)).r*255.0+0.5);
    float al = abs(gbid - home) > 0.5 ? uAlphaOcc : uAlpha;
    vec3 tc = pc.rgb;
    if (uFlags > 0.5) {
      vec4 r0 = texture2D(tPal, vec2((bid+0.5)/256.0, 0.625)), r1 = texture2D(tPal, vec2((bid+0.5)/256.0, 0.875));
      vec2 ro = vec2(r0.r*65280.0 + r0.g*255.0, r0.b*65280.0 + r0.a*255.0) / 16.0;
      vec2 rs = vec2(r1.r*65280.0 + r1.g*255.0, r1.b*65280.0 + r1.a*255.0) / 16.0;
      if (rs.x > 0.5 && home > 0.5) {
        vec2 fq = (w - ro) / rs; vec2 fp = (fq.x < -0.2 || fq.x > 1.2 || fq.y < -0.2 || fq.y > 1.2) ? fract(fq) : clamp(fq, 0.0, 1.0);
        float ci = home - 1.0; vec2 fc = vec2(mod(ci, uFlagGrid.x), floor(ci / uFlagGrid.x));
        vec2 ft = (fc + 0.012 + fp * 0.976) / uFlagGrid * uFlagTex - 0.5;
        vec2 fi = floor(ft), ff = ft - fi;
        ${glExtD ? 'vec2 fw = clamp(fwidth(ft) * 0.7, 0.02, 0.5);' : 'vec2 fw = vec2(0.2);'}
        ff = smoothstep(0.5 - fw, 0.5 + fw, ff); // yakınlaşınca keskin kenarlı bayrak
        tc = texture2D(tFlag, (fi + 0.5 + ff) / uFlagTex).rgb; al = 0.86;
      }
    }
    if (abs(bid - uSel) < 0.5) { tc = mix(tc, vec3(1.0), 0.25); al = min(1.0, al + 0.16); }
    col = mix(col, tc, al * land);
    col = mix(col, uLine, eW * uWeakA * land);
    col = mix(col, uLine, eS * uLineA * land);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
      const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      glProg = gl.createProgram(); gl.attachShader(glProg, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(glProg, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(glProg));
      gl.useProgram(glProg);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(glProg, 'aP'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const u of ['uView', 'uCam', 'uOff', 'uWorld', 'uGrid', 'tLand', 'tWater', 'tCell', 'tPal', 'uAlpha', 'uAlphaOcc', 'uSel', 'uStyle', 'uPxW', 'uLineA', 'uWeakA', 'uLine', 'tFlag', 'tNoise', 'uFlags', 'uLod', 'uFlagGrid', 'uFlagTex']) glU[u] = gl.getUniformLocation(glProg, u);
      ['tLand', 'tWater', 'tCell', 'tPal', 'tFlag', 'tNoise'].forEach((n, i) => { glT[n] = gl.createTexture(); gl.uniform1i(glU[n], i); });
      { const nd = new Uint8Array(256 * 256 * 4), rr = mulberry32(777); for (let i = 0; i < nd.length; i++) nd[i] = (rr() * 256) | 0;
        gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, glT.tNoise); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, nd);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      return true;
    } catch (e) { console.warn('WebGL kapalı:', e.message); gl = null; return false; }
  }
  function glTexture(name, w, h, data, linear) {
    const unit = ['tLand', 'tWater', 'tCell', 'tPal', 'tFlag'].indexOf(name);
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, glT[name]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function glTerrain(d) {
    const NN = W * H, land = new Uint8Array(d), water = new Uint8Array(d), has = new Uint8Array(NN);
    for (let i = 0; i < NN; i++) {
      if (pixC[i]) { has[i] = 1; water[i * 4] = 30; water[i * 4 + 1] = 78; water[i * 4 + 2] = 108; water[i * 4 + 3] = 255; }
      else water[i * 4 + 3] = 0;
    }
    // kara renklerini denize doğru genişlet (kıyıda mavi sızmasın)
    for (let pass = 0; pass < 4; pass++) {
      const nh = has.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (has[i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const q of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (q >= 0 && has[q]) { r += land[q * 4]; g += land[q * 4 + 1]; b += land[q * 4 + 2]; n++; }
        if (n) { land[i * 4] = r / n; land[i * 4 + 1] = g / n; land[i * 4 + 2] = b / n; nh[i] = 1; }
      }
      has.set(nh);
    }
    // kıyı maskesini yumuşat: basamaklar kaybolur, eşikte düzgün eğriler oluşur
    let mk = new Float32Array(NN); for (let i = 0; i < NN; i++) mk[i] = pixC[i] ? 1 : 0;
    const tmp = new Float32Array(NN);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; tmp[i] = (mk[x > 0 ? i - 1 : i] + 2 * mk[i] + mk[x < W - 1 ? i + 1 : i]) * 0.25; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; mk[i] = (tmp[y > 0 ? i - W : i] + 2 * tmp[i] + tmp[y < H - 1 ? i + W : i]) * 0.25; }
    }
    for (let i = 0; i < NN; i++) water[i * 4 + 3] = Math.round(mk[i] * 255);
    glTexture('tLand', W, H, land, true); glTexture('tWater', W, H, water, true);
  }
  function glCell(c) {
    const o = owner[c], a = animA[c], k = c * 4;
    cellTex[k] = o + 1; cellTex[k + 1] = (a < 1 ? prevO[c] : o) + 1; cellTex[k + 2] = Math.round(a * 255); cellTex[k + 3] = cellC[c] + 1;
    const r = (c / GW) | 0; if (r < cellRow0) cellRow0 = r; if (r > cellRow1) cellRow1 = r;
  }
  function glAllCells() { for (let c = 0; c < GN; c++) glCell(c); glTexture('tCell', GW, GH, cellTex, false); cellRow0 = 1e9; cellRow1 = -1; }
  function glFlush() {
    if (cellRow1 < cellRow0) return;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, glT.tCell);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, cellRow0, GW, cellRow1 - cellRow0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, cellTex.subarray(cellRow0 * GW * 4, (cellRow1 + 1) * GW * 4));
    cellRow0 = 1e9; cellRow1 = -1; needRender = true;
  }
  function glPalette() {
    const pal = new Uint8Array(256 * 4 * 4);
    N.forEach((nat, i) => {
      const c = natRGB[i], k = (i + 1) * 4; pal[k] = c[0]; pal[k + 1] = c[1]; pal[k + 2] = c[2]; pal[k + 3] = 255; pal[1024 + k] = nat.ci + 1;
      const r = nat.fr; if (!r) return;
      const e = (v) => clamp(Math.round(v * 16), 0, 65535), put = (o, a, b) => { const A = e(a), B = e(b); pal[o] = A >> 8; pal[o + 1] = A & 255; pal[o + 2] = B >> 8; pal[o + 3] = B & 255; };
      put(2048 + k, r[0], r[1]); put(3072 + k, r[2], r[3]);
    });
    glTexture('tPal', 256, 4, pal, false);
  }
  let flagTexOK = false, flagTexW = 4096, flagAnimAcc = 0;
  function glFlagTex() {
    if (!GL_ON || !flagHiReady || !flagHi.width || flagTexOK) return;
    try {
      let src = flagHi;
      if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(flagHi, 0, 0, 2048, 1024); src = c; flagTexW = 2048; }
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, glT.tFlag);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      flagTexOK = true; mapDirty = true;
    } catch (e) { flagTexOK = false; }
  }
  // bayrak dikdörtgenleri toprakla birlikte yumuşakça büyür/küçülür
  function animFlagRects(dt) {
    if (!GL_ON || settings.natFlags !== 'ulke') return;
    flagAnimAcc += dt; if (flagAnimAcc < 0.2 && !flagPalDirty) return; dt = flagAnimAcc; flagAnimAcc = 0;
    let ch = flagPalDirty; flagPalDirty = false; const f = 1 - Math.exp(-dt * 3);
    for (const nat of N) { const a = nat.fr, b = nat.frT; if (!a || !b) continue;
      for (let j = 0; j < 4; j++) { const d = b[j] - a[j]; if (Math.abs(d) > 0.4) { a[j] += d * f; ch = true; } else if (d) { a[j] = b[j]; ch = true; } } }
    if (ch) { glPalette(); mapDirty = true; needRender = true; }
  }
  let glScale = 1, glBench = 0, glLastT = 0, dynAcc = 0, dynN = 0, dynT = 0; const glBenchT = [];
  function disableGL() {
    console.warn('WebGL yavaş, 2B çizime geçildi');
    GL_ON = false; glc.style.display = 'none'; bcv.style.display = 'block'; resize();
    terrainCv = null; ensureTerrain(); buildFlags(); paintAll(); needRender = true;
  }
  function glRender(ox, oy) {
    gl.viewport(0, 0, glc.width, glc.height);
    const st = settings.style, sty = st === 'siyasi' ? 1 : st === 'gece' ? 2 : 0;
    gl.uniform2f(glU.uView, VW, VH); gl.uniform3f(glU.uCam, cam.x, cam.y, cam.z); gl.uniform2f(glU.uOff, ox, oy);
    gl.uniform2f(glU.uWorld, W, H); gl.uniform2f(glU.uGrid, GW, GH);
    gl.uniform1f(glU.uAlpha, sty === 1 ? 1 : sty === 2 ? 0.59 : 0.44); gl.uniform1f(glU.uAlphaOcc, sty === 1 ? 1 : sty === 2 ? 0.7 : 0.56);
    gl.uniform1f(glU.uFlags, flagTexOK && settings.natFlags === 'ulke' ? 1 : 0); gl.uniform2f(glU.uFlagGrid, 16, 2048 / 186); gl.uniform1f(glU.uLod, CS * cam.z < 1.6 ? 1 : 0); gl.uniform2f(glU.uFlagTex, flagTexW, flagTexW / 2);
    gl.uniform1f(glU.uSel, UI.sel + 1); gl.uniform1f(glU.uStyle, sty); gl.uniform1f(glU.uPxW, 1 / (cam.z * glDPR));
    gl.uniform1f(glU.uLineA, sty === 1 ? 0.8 : 0.93); gl.uniform1f(glU.uWeakA, sty === 1 ? 0.3 : 0.42);
    if (sty === 1) gl.uniform3f(glU.uLine, 0.12, 0.12, 0.12); else gl.uniform3f(glU.uLine, 1, 1, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---------- kıvrımlı ülke adları ----------
  const labelQ = [];
  function queueLabel(id) { if (!labelQ.includes(id)) labelQ.push(id); }
  const compMark = new Uint32Array(GN); let compGen = 0;
  function buildLabel(id) {
    const nat = N[id];
    nat.labelCells = nat.cells;
    if (!nat.alive || nat.cells < 3) { nat.label = null; return; }
    // ad ve bayrak yalnızca en büyük bitişik toprak parçasına yerleşir (dağınık topraklar yazıyı uzatmasın)
    const b = nat.bbox; compGen++;
    let best = null, cur = [];
    for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
      const c0 = y * GW + x; if (owner[c0] !== id || compMark[c0] === compGen) continue;
      cur = [c0]; compMark[c0] = compGen;
      for (let h = 0; h < cur.length; h++) {
        const c = cur[h], cx = c % GW;
        if (cx > 0 && owner[c - 1] === id && compMark[c - 1] !== compGen) { compMark[c - 1] = compGen; cur.push(c - 1); }
        if (cx < GW - 1 && owner[c + 1] === id && compMark[c + 1] !== compGen) { compMark[c + 1] = compGen; cur.push(c + 1); }
        if (c >= GW && owner[c - GW] === id && compMark[c - GW] !== compGen) { compMark[c - GW] = compGen; cur.push(c - GW); }
        if (c < GN - GW && owner[c + GW] === id && compMark[c + GW] !== compGen) { compMark[c + GW] = compGen; cur.push(c + GW); }
      }
      if (!best || cur.length > best.length) best = cur;
    }
    if (!best || best.length < 3) { nat.label = null; return; }
    const step = Math.max(1, Math.floor(best.length / 2500));
    const xs = [], ys = [];
    for (let k = 0; k < best.length; k += step) { const c = best[k]; xs.push((c % GW) * CS + 1); ys.push(((c / GW) | 0) * CS + 1); }
    if (xs.length < 2) { nat.label = null; return; }
    const n = xs.length;
    { const sx = xs.slice().sort((a, b) => a - b), sy = ys.slice().sort((a, b) => a - b), q = (A, f) => A[Math.min(A.length - 1, Math.floor(A.length * f))];
      const fx0 = q(sx, 0.01) - CS, fx1 = q(sx, 0.99) + CS, fy0 = q(sy, 0.01) - CS, fy1 = q(sy, 0.99) + CS;
      // bayrak oranı en fazla 1,6 kat esnetilir, kalan kısım taşar (amblemler bozulmasın)
      const bw0 = Math.max(2, fx1 - fx0), bh0 = Math.max(2, fy1 - fy0), FA = FHW / FHH;
      const fa = FA * clamp(bw0 / bh0 / FA, 1 / 1.6, 1.6);
      let rw = bw0, rh = bw0 / fa; if (rh < bh0) { rh = bh0; rw = bh0 * fa; }
      nat.frT = [(fx0 + fx1) / 2 - rw / 2, (fy0 + fy1) / 2 - rh / 2, rw, rh];
      if (!nat.fr) { nat.fr = nat.frT.slice(); flagPalDirty = true; }
      if (!GL_ON) { nat.fr = nat.frT.slice(); flagRecolor(nat); } }
    let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; } mx /= n; my /= n;
    let sxx = 0, syy = 0, sxy = 0; for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    let th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    if (Math.cos(th) < 0) th += Math.PI;
    th = clamp(((th + Math.PI) % (2 * Math.PI)) - Math.PI, -0.75, 0.75);
    const ct = Math.cos(th), st = Math.sin(th);
    const us = new Float32Array(n), vs = new Float32Array(n);
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; us[i] = dx * ct + dy * st; vs[i] = -dx * st + dy * ct; }
    const su = Array.from(us).sort((a, b) => a - b);
    const u0 = su[Math.floor(n * 0.06)], u1 = su[Math.floor(n * 0.94)];
    const L = Math.max(4, u1 - u0), uc = (u0 + u1) / 2;
    let vm = 0; for (let i = 0; i < n; i++) vm += vs[i]; vm /= n;
    let vv = 0; for (let i = 0; i < n; i++) vv += (vs[i] - vm) ** 2;
    const thick = Math.max(3, Math.sqrt(vv / n) * 2.2);
    let wm = 0; for (let i = 0; i < n; i++) wm += (us[i] - uc) ** 2; wm /= n;
    let cov = 0, vw = 0; for (let i = 0; i < n; i++) { const w = (us[i] - uc) ** 2 - wm; cov += w * (vs[i] - vm); vw += w * w; }
    let a = vw > 0 ? cov / vw : 0;
    const maxBend = thick * 0.45 / Math.max(1, (L / 2) ** 2); a = clamp(a, -maxBend, maxBend);
    const c0 = vm - a * wm;
    const name = nat.name.toLocaleUpperCase('tr-TR');
    const len = name.length;
    let fs = Math.min((L * 0.85) / (len * 0.8), thick * 0.7);
    fs = clamp(fs, 1.5, 34);
    const span = Math.min(L * 0.95, len * fs * 0.9);
    const pts = [];
    for (let i = 0; i < len; i++) {
      const u = -span / 2 + ((i + 0.5) * span) / len;
      const v = a * u * u + c0 + (a === 0 ? 0 : 0);
      const du = 2 * a * u, ang = th + Math.atan(du);
      const U = u + uc;
      pts.push([mx + U * ct - v * st, my + U * st + v * ct, ang]);
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
    x0 -= fs; y0 -= fs; x1 += fs; y1 += fs;
    const bw = x1 - x0, bh = y1 - y0;
    const S = Math.max(0.5, Math.min(clamp(170 / fs, 1, 10), 1600 / Math.max(bw, bh)));
    const cv = document.createElement('canvas'); cv.width = Math.ceil(bw * S); cv.height = Math.ceil(bh * S);
    const x = cv.getContext('2d');
    x.font = `900 ${fs * S}px Georgia, "Times New Roman", "Noto Serif", serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = fs * S * 0.2; x.strokeStyle = 'rgba(0,0,0,.92)'; x.fillStyle = '#fff';
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < len; i++) {
      const [px, py, ang] = pts[i];
      x.save(); x.translate((px - x0) * S, (py - y0) * S); x.rotate(ang);
      if (pass === 0) x.strokeText(name[i], 0, 0); else x.fillText(name[i], 0, 0);
      x.restore();
    }
    nat.label = { cv, x: x0, y: y0, w: bw, h: bh, fs };
    // ülke bayrağının yeri: adın ortasının hemen üstü
    const pm = pts[Math.floor(len / 2)], ua = pm[2];
    nat.flagAt = { x: mx + uc * ct - c0 * st, y: my + uc * st + c0 * ct, ux: Math.sin(ua), uy: -Math.cos(ua), fs };
  }

  // ---------- çizim ----------
  const cv = $('#map');
  const ctx = cv.getContext('2d', { alpha: true }); // üst katman saydam olmalı (altında harita var)
  let DPR = 1, VW = 0, VH = 0;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1); VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    if (typeof bcv !== 'undefined' && !GL_ON) { bcv.width = Math.round(VW * DPR); bcv.height = Math.round(VH * DPR); bcv.style.width = VW + 'px'; bcv.style.height = VH + 'px'; }
    mapDirty = true;
    if (GL_ON) { glDPR = Math.max(0.6, DPR * glScale); glc.width = Math.round(VW * glDPR); glc.height = Math.round(VH * glDPR); glc.style.width = VW + 'px'; glc.style.height = VH + 'px'; }
    const keep = cam.z; fitCamera(true); cam.z = clamp(keep, cam.min, cam.max); clampCam(); needRender = true;
  }
  function fitCamera(limitsOnly) {
    const z = Math.max(VW / W, (VH - 48) / H) * 1.0;
    cam.min = Math.min(VW / W, VH / H) * 0.95; cam.max = z * 16;
    if (limitsOnly) return;
    cam.z = z; cam.x = W / 2 - VW / 2 / z; cam.y = H / 2 - (VH + 48) / 2 / z; clampCam(); needRender = true;
  }
  function clampCam() { const vw = VW / cam.z, vh = VH / cam.z; cam.x = clamp(cam.x, -vw * 0.3, W - vw * 0.7); cam.y = clamp(cam.y, -vh * 0.3, H - vh * 0.7); }
  const camAnim = { on: false };
  function flyTo(x, y, z) { Object.assign(camAnim, { on: true, x0: cam.x + VW / 2 / cam.z, y0: cam.y + VH / 2 / cam.z, z0: cam.z, x1: x, y1: y, z1: clamp(z, cam.min, cam.max), t: 0 }); }
  function focusWar(w) {
    const list = w.fa.length ? w.fa : null;
    let x, y;
    if (list) { const k = ((list.length / 4) | 0) * 2; x = cellX(list[k]); y = cellY(list[k]); }
    else { const a = N[w.a].capCell, b = N[w.b].capCell; x = (cellX(a) + cellX(b)) / 2; y = (cellY(a) + cellY(b)) / 2; }
    flyTo(x, y, cam.min * 10);
  }

  function render(time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!G || !terrainCv) return;
    const z = cam.z * DPR;
    let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - 0.5) * shake * DPR; sy = (Math.random() - 0.5) * shake * DPR; }
    // harita katmanı yalnızca kamera ya da toprak değişince yeniden çizilir
    const key = cam.x + ',' + cam.y + ',' + cam.z + ',' + sx + ',' + sy + ',' + VW + ',' + VH + ',' + UI.sel + ',' + settings.style;
    if (key !== mapKey || mapDirty) { mapKey = key; mapDirty = false; drawMap(sx, sy, z, time); if (!G) return; }
    ctx.setTransform(z, 0, 0, z, -cam.x * z + sx, -cam.y * z + sy);
    ctx.imageSmoothingEnabled = true;
    labelsEtc(time, sx, sy);
  }
  let mapKey = '', mapDirty = true, lastFlush = 0;
  const bcv = document.createElement('canvas'); bcv.id = 'base';
  cv.parentNode.insertBefore(bcv, cv);
  const bctx = bcv.getContext('2d', { alpha: false });
  if (GL_ON) bcv.style.display = 'none';
  function drawMap(sx, sy, z, time) {
    if (GL_ON) {
      glRender(-sx / DPR, -sy / DPR);
      // hız testi: gerçek kare aralıklarını ölçer (GPU'yu durduran piksel okuma yok)
      if (glBench >= 0 && G && !/[?&]gl=force/.test(location.search) && settings.gfx !== 'webgl') {
        const now = performance.now();
        if (glBench > 12) glBenchT.push(now - glLastT);
        glLastT = now; glBench++; mapDirty = true; needRender = true;
        if (glBenchT.length >= 40) {
          glBenchT.sort((a, b) => a - b); const med = glBenchT[20]; window.__glMs = med; glBench = 0; glBenchT.length = 0;
          if (med > 30) { if (DPR * glScale > 0.75) { glScale *= 0.7; resize(); } else { glBench = -1; disableGL(); drawMap(sx, sy, z, time); } }
          else glBench = -1; // yeterince hızlı: WebGL kalır
        }
      }
      return;
    }
    const c = bctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = settings.style === 'gece' ? '#03070f' : '#0b2342'; c.fillRect(0, 0, bcv.width, bcv.height);
    c.setTransform(z, 0, 0, z, -cam.x * z + sx, -cam.y * z + sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low';
    if (settings.style === 'gece') { c.globalAlpha = 0.45; c.drawImage(terrainCv, 0, 0, W, H); c.globalAlpha = 1; }
    else if (settings.style === 'siyasi') { c.fillStyle = '#0d2b4a'; c.fillRect(0, 0, W, H); }
    else c.drawImage(terrainCv, 0, 0, W, H);
    c.imageSmoothingEnabled = cam.z * DPR * CS / OR > 1.05;
    const k = OR / CS, x0 = clamp(Math.floor(cam.x), 0, W), y0 = clamp(Math.floor(cam.y), 0, GH * CS);
    const x1 = clamp(Math.ceil(cam.x + VW / cam.z) + 1, 0, GW * CS), y1 = clamp(Math.ceil(cam.y + VH / cam.z) + 1, 0, GH * CS);
    if (x1 > x0 && y1 > y0) c.drawImage(ovCv, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
  }
  function labelsEtc(time, sx, sy) {
    const cz = cam.z, cx = cam.x, cy = cam.y;
    const vx0 = cx, vy0 = cy, vx1 = cx + VW / cz, vy1 = cy + VH / cz;
    // ülke adları
    const warSet = new Uint8Array(G.n); for (const w of G.wars) { warSet[w.a] = 1; warSet[w.b] = 1; }
    for (const nat of N) {
      const L = nat.label; if (!L || !nat.alive) continue;
      const pxSize = L.fs * cz;
      if (pxSize < 7 || pxSize > 64 || L.x > vx1 || L.y > vy1 || L.x + L.w < vx0 || L.y + L.h < vy0) continue;
      // ekranda büyüdükçe solar ve kaybolur; savaştaki ülkelerin adı daha soluk (savaş görünsün)
      let al = pxSize > 34 ? 1 - (pxSize - 34) / 30 : 1;
      if (warSet[nat.id]) al *= 0.45;
      if (al <= 0.03) continue;
      ctx.globalAlpha = al;
      ctx.drawImage(L.cv, L.x, L.y, L.w, L.h);
    }
    ctx.globalAlpha = 1;
    // ekran koordinatları
    ctx.setTransform(DPR, 0, 0, DPR, sx, sy);
    const SX = (x) => (x - cx) * cz, SY = (y) => (y - cy) * cz;
    // ülke bayrakları: toprak büyüdükçe/küçüldükçe bayrak da büyür/küçülür
    const fk = settings.natFlags === 'simge' ? 1 : 0;
    if (fk > 0 && flagCv) {
      for (const nat of N) {
        const F = nat.flagAt; if (!F || !nat.alive || !nat.label) continue;
        const target = clamp(Math.sqrt(nat.cells) * 0.55, 3, 46) * fk; // dünya birimi
        nat.flagW = nat.flagW ? nat.flagW + (target - nat.flagW) * 0.08 : target;
        let w = nat.flagW * cz; const pxMax = 120 * fk;
        if (w > pxMax) w = pxMax; if (w < 9) continue;
        const h = w * 0.66, off = F.fs * cz * 0.55 + h * 0.55;
        const x = SX(F.x) + F.ux * off, y = SY(F.y) + F.uy * off;
        if (x < -w || y < -h || x > VW + w || y > VH + h) continue;
        const fc = flagCv[nat.id]; if (!fc) continue;
        ctx.globalAlpha = warSet[nat.id] ? 0.95 : 0.85;
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - w / 2 + 2, y - h / 2 + 2, w, h);
        ctx.drawImage(fc, x - w / 2, y - h / 2, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
      }
      ctx.globalAlpha = 1;
    }
    // şehirler
    if (cz > cam.min * 1.6) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const showNames = cz > cam.min * 3.2;
      for (const c of cities) {
        if (c.x < vx0 || c.x > vx1 || c.y < vy0 || c.y > vy1) continue;
        if (!c.capital && cz < cam.min * 2.6) continue;
        const x = SX(c.x), y = SY(c.y), r = c.capital ? 3.6 : 2.6;
        if (c.lost) {
          ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.283); ctx.stroke();
          ctx.fillStyle = '#b3202a'; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, 6.283); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
          if (showNames) { ctx.font = 'bold 11px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; const t = c.name.toLocaleUpperCase('tr-TR') + ' ele geçirildi'; ctx.strokeText(t, x - 4, y - 14); ctx.fillStyle = '#fff'; ctx.fillText(t, x - 4, y - 14); }
        } else {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
          if (c.capital) { ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke(); }
        }
        if (showNames) { ctx.font = (c.capital ? 'bold ' : '') + '9px system-ui,sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(c.name, x + r + 3, y); ctx.fillStyle = '#fff'; ctx.fillText(c.name, x + r + 3, y); }
        if (c.flash > 0) { ctx.strokeStyle = `rgba(255,255,255,${c.flash / 3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 9 + (3 - c.flash) * 8, 0, 6.283); ctx.stroke(); }
      }
    }
    // donanma
    const sc = clamp(0.6 + cz * 0.35, 0.7, 1.6);
    for (const w of G.wars) {
      for (const [ships, o] of [[w.shipsA, w.a], [w.shipsB, w.b]]) for (const s of ships) {
        const x = SX(s[0]), y = SY(s[1]); if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue;
        ctx.fillStyle = 'rgba(46,120,220,.75)'; ctx.beginPath(); ctx.arc(x, y, 10 * sc, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#2b2f36'; ctx.beginPath(); ctx.moveTo(x - 9 * sc, y); ctx.lineTo(x + 9 * sc, y); ctx.lineTo(x + 6 * sc, y + 3 * sc); ctx.lineTo(x - 7 * sc, y + 3 * sc); ctx.closePath(); ctx.fill();
        ctx.fillRect(x - 3 * sc, y - 3 * sc, 5 * sc, 3 * sc);
        const fc = flagCv[o]; if (fc) ctx.drawImage(fc, x + 4 * sc, y - 9 * sc, 8 * sc, 5.3 * sc);
      }
    }
    // bayrak birlikleri
    const atWar = new Uint8Array(G.n); for (const w of G.wars) { atWar[w.a] = 1; atWar[w.b] = 1; }
    const fw = clamp(5 + cz * 3.2, 8, 22), fh = fw * 0.66;
    const showPeace = cz > cam.min * 2.2;
    for (const nat of N) {
      if (!nat.alive || !nat.tokens.length) continue;
      if (!atWar[nat.id] && !showPeace) continue;
      const fc = flagCv[nat.id]; if (!fc) continue;
      for (const t of nat.tokens) {
        const x = SX(t.x), y = SY(t.y);
        if (x < -fw || y < -fh || x > VW + fw || y > VH + fh) continue;
        ctx.drawImage(fc, x - fw / 2, y - fh / 2, fw, fh);
      }
    }
    // ordu sayıları
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lp = new Map();
    const meP = actor(), farOut = cz < cam.min * 2;
    for (const nat of N) {
      if (!nat.alive || !atWar[nat.id] || !nat.tokens.length) continue;
      if (farOut && (meP < 0 || (nat.id !== meP && relOf(nat.id, meP) !== WAR))) continue;
      let mx = 0, my = 0; for (const t of nat.tokens) { mx += t.x; my += t.y; } mx /= nat.tokens.length; my /= nat.tokens.length;
      lp.set(nat.id, [SX(mx), SY(my) - 12]);
    }
    for (const w of G.wars) {
      const a = lp.get(w.a), b = lp.get(w.b); if (!a || !b) continue;
      let dx = a[0] - b[0], dy = a[1] - b[1]; const d = Math.hypot(dx, dy) || 1; if (d > 90) continue;
      if (d < 2) { dx = 0; dy = 1; } else { dx /= d; dy /= d; }
      const push = (90 - d) / 2; a[0] += dx * push; a[1] += dy * push * 0.6; b[0] -= dx * push; b[1] -= dy * push * 0.6;
    }
    for (const [id, pos] of lp) {
      const nat = N[id];
      const x = pos[0], y = pos[1]; if (x < -80 || y < -30 || x > VW + 80 || y > VH + 30) continue;
      const fsz = clamp(11 + cz * 2.2, 13, 24);
      ctx.font = `900 ${fsz}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
      ctx.lineWidth = fsz * 0.28; ctx.strokeStyle = '#fff'; ctx.strokeText(num(nat.troops), x, y);
      ctx.fillStyle = sideColor(nat.id); ctx.fillText(num(nat.troops), x, y);
    }
    // füzeler
    for (const m of missiles) {
      if (!m.on) continue;
      const f = Math.min(1, m.t / m.len);
      for (let k = 1; k <= 14; k++) {
        const ff = f - k * 0.025; if (ff < 0) break;
        const px = m.sx + (m.tx - m.sx) * ff, py = m.sy + (m.ty - m.sy) * ff - Math.sin(Math.PI * ff) * Math.min(80, m.len * 0.25);
        ctx.fillStyle = `rgba(255,${150 + k * 5},60,${0.9 - k * 0.06})`; ctx.beginPath(); ctx.arc(SX(px), SY(py), 2.6 - k * 0.12, 0, 6.283); ctx.fill();
      }
      const ang = Math.atan2(m.ty - m.sy - Math.cos(Math.PI * f) * Math.PI * Math.min(80, m.len * 0.25) / m.len * (m.len), m.tx - m.sx);
      ctx.save(); ctx.translate(SX(m.x), SY(m.y)); ctx.rotate(ang);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e33'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // patlamalar
    for (const f of fx) { if (!f.on) continue; ctx.globalAlpha = f.life / f.max; ctx.fillStyle = f.c; const r = f.r * Math.max(2, cz * 1.5); ctx.fillRect(SX(f.x) - r / 2, SY(f.y) - r / 2, r, r); }
    ctx.globalAlpha = 1;
    // saldırı hedefleri
    if (actor() >= 0) {
      const me = actor(), pulse = (time / 400) % 1;
      for (const w of G.wars) {
        const tg = w.a === me ? w.tgtA : w.b === me ? w.tgtB : -1; if (tg < 0) continue;
        const x = SX(cellX(tg)), y = SY(cellY(tg));
        ctx.strokeStyle = 'rgba(255,60,50,.95)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y, 10, 0, 6.283); ctx.moveTo(x - 16, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + 16, y); ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 16); ctx.stroke();
        ctx.strokeStyle = `rgba(255,60,50,${1 - pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 10 + pulse * 18, 0, 6.283); ctx.stroke();
        ctx.font = 'bold 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('HEDEF', x, y - 22); ctx.fillStyle = '#fff'; ctx.fillText('HEDEF', x, y - 22);
      }
    }
    // füze hedefleme
    if (UI.mode === 'missile' && UI.aim) { ctx.strokeStyle = '#ff4d3d'; ctx.lineWidth = 2; const x = UI.aim[0], y = UI.aim[1]; ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.283); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 20); ctx.stroke(); }
  }
  function sideColor(id) {
    if (G.god && UI.sel >= 0) { if (id === UI.sel) return '#e8323c'; if (relOf(id, UI.sel) === WAR) return '#2f7cf6'; }
    if (G.player >= 0 && !G.observer) {
      if (id === G.player || relOf(id, G.player) === ALLY) return '#e8323c';
      if (relOf(id, G.player) === WAR) return '#2f7cf6';
      return '#f2a531';
    }
    const w = G.wars.find((w) => w.a === id || w.b === id);
    return w && w.b === id ? '#2f7cf6' : '#e8323c';
  }

  // ---------- ana döngü ----------
  let last = performance.now(), fpsN = 0, fpsAcc = 0, fpsT = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (G && terrainCv) {
      const running = G.phase === 'play' && !G.over && !(UI.modal && !G.demo) && G.speed > 0;
      if (running) {
        const dd = dt * G.speed;
        G.dayFrac += dd;
        if (G.dayFrac >= 1) { G.dayFrac -= 1; daily(); if (G.dayFrac > 1) G.dayFrac = 0; }
        G.frontT -= dd;
        if (G.frontT <= 0) { G.frontT = 0.5; rebuildFronts(); }
        for (const w of G.wars.slice()) warTick(w, dd);
        updateMissiles(dd);
        for (const c of cities) if (c.flash > 0) c.flash = Math.max(0, c.flash - dt * 2);
        needRender = true;
      }
      if (running) { moveTokens(dt, true); if (G.wars.length) needRender = true; }
      if (updateFx(dt)) needRender = true;
      if (labelQ.length) { buildLabel(labelQ.shift()); needRender = true; }
      animFlagRects(dt);
      if (camAnim.on) {
        camAnim.t = Math.min(1, camAnim.t + dt / 1.4); const e = camAnim.t < 0.5 ? 2 * camAnim.t * camAnim.t : 1 - Math.pow(-2 * camAnim.t + 2, 2) / 2;
        cam.z = camAnim.z0 * Math.pow(camAnim.z1 / camAnim.z0, e);
        const x = lerp(camAnim.x0, camAnim.x1, e), y = lerp(camAnim.y0, camAnim.y1, e);
        cam.x = x - VW / 2 / cam.z; cam.y = y - VH / 2 / cam.z; clampCam();
        if (camAnim.t >= 1) camAnim.on = false; needRender = true;
      }
      if (G.phase === 'play') stepAnim(dt);
      if (now - lastFlush > 70 || camAnim.on || pointers.size) { lastFlush = now; flushOverlay(); }
      if (needRender) { render(now); needRender = false; }
      if (UI.dirtyTop && now - UI.topT > 250) { UI.topT = now; renderTop(); renderCas(); }
      if (UI.dirtyPanel && now - UI.panelT > 400) { UI.panelT = now; renderPanel(); }
    }
    // dinamik çözünürlük: kasarsa haritanın çizim çözünürlüğü düşer, akıcıysa geri yükselir
    if (GL_ON && G && (glBench < 0 || settings.gfx === 'webgl')) {
      dynAcc += dt; dynN++;
      if (dynAcc > 1.5) {
        const avg = dynAcc / dynN; dynAcc = 0; dynN = 0;
        if (avg > 0.028 && DPR * glScale > 0.7 && now - dynT > 2500) { glScale *= 0.8; dynT = now; resize(); }
        else if (avg < 0.0175 && glScale < 1 && now - dynT > 8000) { glScale = Math.min(1, glScale * 1.15); dynT = now; resize(); }
      }
    }
    if (settings.fps) { fpsAcc += dt; fpsN++; if (now - fpsT > 500) { $('#fps').textContent = Math.round(fpsN / fpsAcc) + ' FPS'; fpsAcc = 0; fpsN = 0; fpsT = now; } }
    requestAnimationFrame(frame);
  }

  // ---------- arayüz ----------
  function dateStr() { const d = new Date(Date.UTC(2030, 0, 1 + G.day)); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
  function renderTop() {
    UI.dirtyTop = false; if (!G) return;
    const me = G.player >= 0 && !G.observer ? N[G.player] : null;
    const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
    const nf = $('#natFlag');
    if (me) {
      set('#natName', me.name); const fu = flagURL[G.player] || ''; if (nf.getAttribute('src') !== fu) nf.setAttribute('src', fu); nf.classList.toggle('hidden', !fu);
      set('#stMoney', G.sandbox ? '∞' : num(me.money)); set('#stIncome', G.sandbox ? '' : (me.net >= 0 ? '+' : '−') + num(Math.abs(me.net || 0)) + '/gün');
      $('#stIncome').className = (me.net || 0) >= 0 ? 'pos' : 'neg';
      set('#stPower', num(me.troops)); set('#stProv', ((me.cells / G.landCells) * 100).toFixed(1) + '%');
      $('#topbar').classList.remove('observer');
    } else {
      set('#natName', G.phase === 'pick' ? 'Ülke seç' : G.god ? '⚔️ Savaştır' : 'Gözlemci'); nf.classList.add('hidden');
      set('#stMoney', '—'); set('#stIncome', ''); set('#stPower', '—'); set('#stProv', G.god ? G.wars.length + ' savaş · ' + N.filter((x) => x.alive).length + ' ülke' : N.filter((x) => x.alive).length + ' ülke');
      $('#topbar').classList.add('observer');
    }
    set('#stDate', dateStr());
    document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', +b.dataset.speed === G.speed));
  }
  function renderCas() {
    const el = $('#cas');
    if (!G || G.demo) { el.innerHTML = ''; return; }
    let ws = [];
    const me = actor();
    if (me >= 0) ws = G.wars.filter((w) => w.a === me || w.b === me);
    if (!ws.length && G.god && G.wars.length) ws = [G.wars[G.wars.length - 1]];
    else if (me >= 0) { }
    else if (G.wars.length) ws = [G.wars.slice().sort((x, y) => (N[y.a].troops + N[y.b].troops) - (N[x.a].troops + N[x.b].troops))[0]];
    if (!ws.length) { if (el.innerHTML) el.innerHTML = ''; return; }
    const side1 = new Map(), side2 = new Map();
    for (const w of ws) {
      let [s1, s2, c1, c2] = [w.a, w.b, w.casA, w.casB];
      if (me >= 0 && w.b === me) [s1, s2, c1, c2] = [w.b, w.a, w.casB, w.casA];
      side1.set(s1, (side1.get(s1) || 0) + c1); side2.set(s2, (side2.get(s2) || 0) + c2);
    }
    const box = (m, cls) => `<div class="cbox"><div class="ct">KAYIPLAR</div>${[...m].map(([id, v]) => `<div class="cr ${cls}">${flagTag(id, 'flag sm')}<b>${num(v)}</b></div>`).join('')}</div>`;
    const h = box(side1, 'r') + box(side2, 'b');
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  function relTag(o) {
    if (o < 0 || G.observer || G.player < 0 || o === G.player) return '';
    const r = relOf(G.player, o);
    return r === WAR ? ' <i class="tag war">SAVAŞ</i>' : r === ALLY ? ' <i class="tag ally">MÜTTEFİK</i>' : ' <i class="tag peace">BARIŞ</i>';
  }
  function renderPanel() {
    UI.dirtyPanel = false;
    const el = $('#panel'), o = UI.sel;
    if (o < 0 || !G || G.phase === 'pick' || !N[o] || !N[o].alive) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); UI.panelHTML = ''; return; }
    const nat = N[o], mine = o === G.player && !G.observer;
    const pct = ((nat.cells / G.landCells) * 100).toFixed(2);
    let h = `<div class="ph">${flagTag(o, 'flag big')}<div class="pt"><b>${esc(nat.name)}</b><small>Başkent: ${esc(nat.cap)}${nat.capLost ? ' (düştü)' : ''}${relTag(o)}</small></div><button class="x" data-act="close">✕</button></div>`;
    h += `<div class="units"><div><span>🪖</span><b>${num(nat.troops)}</b><small>Asker</small></div><div><span>🗺️</span><b>%${pct}</b><small>Toprak</small></div><div><span>🏙️</span><b>${nat.cities}</b><small>Şehir</small></div></div>`;
    h += `<div class="pw">💀 Kayıp <b>${num(nat.cas)}</b>${G.god ? '' : ` · 💰 <b>${G.sandbox && mine ? '∞' : num(nat.money)}</b>`} · Moral <b>%${Math.round(nat.morale * 100)}</b></div>`;
    const wars = G.wars.filter((w) => w.a === o || w.b === o);
    if (wars.length) {
      h += '<div class="sec">Savaşlar</div>';
      for (const w of wars) {
        const en = w.a === o ? w.b : w.a, st = w.a === o ? w.stA : w.stB, wi = G.wars.indexOf(w);
        h += `<div class="wrow">${flagTag(en, 'flag sm')}<span>${esc(N[en].name)}</span>`;
        if (mine) h += `<button class="chip ${st === 'off' ? 'on' : ''}" data-act="stance" data-w="${wi}" data-v="off">⚔️ Saldırı</button><button class="chip ${st === 'def' ? 'on' : ''}" data-act="stance" data-w="${wi}" data-v="def">🛡️ Savunma</button>`;
        h += `<button class="chip" data-act="focus" data-w="${wi}">🎯</button></div>`;
      }
    }
    if (G.god) {
      h = h.replace(/<div class="sec">Savaşlar<\/div>[\s\S]*$/, '');
      const ms = MISSILE[nat.a2] || 0.02;
      h += `<div class="pw">🪖 Yedek/milis <b>${num(nat.reserve)}</b> · ✈️ Hava gücü & teknoloji <b>×${qual(nat).toFixed(2)}</b></div>`;
      h += `<div class="pw">🚀 Füze gücü <b>${ms >= 0.3 ? 'Çok yüksek' : ms >= 0.15 ? 'Yüksek' : ms >= 0.08 ? 'Orta' : 'Düşük'}</b>${NATO.has(nat.a2) ? ' · 🛡️ <b>NATO üyesi</b>' : ''} · ⚔️ Savaş gücü <b>${num(nat.troops * qual(nat) * nat.morale)}</b></div>`;
      if (wars.length) {
        h += '<div class="sec">Savaşlar</div>';
        for (const w of wars) {
          const en = w.a === o ? w.b : w.a, st = w.a === o ? w.stA : w.stB, wi = G.wars.indexOf(w);
          h += `<div class="wrow">${flagTag(en, 'flag sm')}<span>${esc(N[en].name)}</span><button class="chip ${st === 'off' ? 'on' : ''}" data-act="stance" data-w="${wi}" data-v="off">⚔️</button><button class="chip ${st === 'def' ? 'on' : ''}" data-act="stance" data-w="${wi}" data-v="def">🛡️</button><button class="chip" data-act="focus" data-w="${wi}">🎯</button></div>`;
        }
      }
      h += `<div class="grid2"><button data-act="gwar" class="bad ${UI.mode === 'pickEnemy' ? 'on' : ''}">⚔️ Savaş Başlat<small>sonra rakibe dokun</small></button><button data-act="missile" class="${UI.mode === 'missile' ? 'on' : ''}" ${wars.length ? '' : 'disabled'}>🚀 Füze<small>düşmana dokun</small></button></div>`;
      h += '<p class="tip">Asker sayıları gerçektir ve değiştirilemez. Savaş sırasında düşman toprağında bir yere dokun: bu ülkenin askerleri oraya yürür ve orayı alır 🎯</p>';
    } else if (mine) {
      h += '<div class="sec">Ordu</div><div class="grid2">' + RECRUIT.map(([t, c], i) => `<button data-act="rec" data-i="${i}" ${!G.sandbox && nat.money < c ? 'disabled' : ''}>+${num(t)} 🪖<small>${G.sandbox ? 'ücretsiz' : num(c) + ' 💰'}</small></button>`).join('') + '</div>';
      h += `<div class="grid2"><button data-act="missile" class="${UI.mode === 'missile' ? 'on' : ''}" ${!G.sandbox && (nat.money < MISSILE_COST || nat.mslCd > 0) ? 'disabled' : ''}>🚀 Füze<small>${nat.mslCd > 0 && !G.sandbox ? nat.mslCd + ' gün' : G.sandbox ? 'sınırsız' : num(MISSILE_COST) + ' 💰'}</small></button><button data-act="diplo">🤝 Diplomasi</button></div>`;
      h += '<p class="tip">Saldırmak için bir ülkeye dokun ve "Savaş İlan Et"e bas. Savaştayken düşman toprağında bir yere dokun: askerlerin oraya ilerler ve orayı alır 🎯</p>';
    } else if (!G.observer && G.player >= 0 && N[G.player].alive) {
      const r = relOf(G.player, o), tr = G.truce[G.player * G.n + o];
      h += '<div class="grid2">';
      if (r === WAR) h += '<button data-act="dip" data-d="peace" class="good">🕊️ Barış Teklif Et</button>';
      if (r === PEACE) h += `<button data-act="dip" data-d="war" class="bad" ${tr > 0 && !G.sandbox ? 'disabled' : ''}>⚔️ Savaş İlan Et${tr > 0 && !G.sandbox ? `<small>Ateşkes ${tr} gün</small>` : ''}</button><button data-act="dip" data-d="ally" class="good">🤝 İttifak Öner</button>`;
      if (r === ALLY) h += '<button data-act="dip" data-d="break" class="bad">💔 İttifakı Boz</button>';
      h += '</div>';
    }
    if (G.sandbox && G.player >= 0 && !G.god) {
      h += `<div class="sec">🏖️ Kum Havuzu</div><div class="grid3"><button data-act="sb" data-d="t50">+50.000 🪖</button><button data-act="sb" data-d="t250">+250.000 🪖</button><button data-act="sb" data-d="half">½ Asker</button></div><div class="grid2"><button data-act="sb" data-d="annex" ${mine ? 'disabled' : ''}>🏳️ İlhak Et</button><button data-act="sb" data-d="control" ${mine ? 'disabled' : ''}>🎖️ Bu Ülkeyi Yönet</button></div>`;
    }
    if (h !== UI.panelHTML) { el.innerHTML = h; UI.panelHTML = h; }
    el.classList.remove('hidden');
  }
  $('#panel').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled || !G) return;
    const act = b.dataset.act, o = UI.sel;
    sfx('click');
    if (act === 'close') select(-1);
    else if (act === 'rec') { const [t, c] = RECRUIT[+b.dataset.i], me = N[G.player]; if (G.sandbox || me.money >= c) { if (!G.sandbox) me.money -= c; me.troops += t; sfx('buy'); } }
    else if (act === 'missile') { UI.mode = UI.mode === 'missile' ? 'none' : 'missile'; hint(UI.mode === 'missile' ? '🚀 Savaşta olduğun bir ülkenin üzerine dokun' : null); }
    else if (act === 'stance') { const w = G.wars[+b.dataset.w], me = G.god ? o : G.player; if (w) { if (w.a === me) w.stA = b.dataset.v; else w.stB = b.dataset.v; } }
    else if (act === 'gwar') { UI.mode = UI.mode === 'pickEnemy' ? 'none' : 'pickEnemy'; hint(UI.mode === 'pickEnemy' ? `⚔️ ${nm(o)} kime saldırsın? Rakip ülkeye dokun` : null); }
    else if (act === 'gpeace') { const w = G.wars[+b.dataset.w]; if (w) makePeace(w.a, w.b); }
    else if (act === 'focus') { const w = G.wars[+b.dataset.w]; if (w) focusWar(w); }
    else if (act === 'diplo') menuDiplo();
    else if (act === 'dip') playerDiplo(b.dataset.d, o);
    else if (act === 'sb') sandboxAct(b.dataset.d, o);
    UI.dirtyPanel = true; UI.dirtyTop = true; UI.panelT = 0; renderPanel();
  });
  function playerDiplo(act, o) {
    const me = G.player;
    if (act === 'war') {
      if (G.truce[me * G.n + o] > 0 && !G.sandbox) { toast('Ateşkes sürüyor.'); return; }
      if (relOf(me, o) === ALLY) setRel(me, o, PEACE);
      const w = declareWar(me, o);
      if (w && UI.lastTap >= 0 && owner[UI.lastTap] === o) { if (w.a === me) w.tgtA = UI.lastTap; else w.tgtB = UI.lastTap; }
    } else if (act === 'peace') { if (G.sandbox || aiAcceptsPeace(o, me)) makePeace(me, o); else toast(`${nm(o)} barış teklifini reddetti.`); }
    else if (act === 'ally') { if (relOf(me, o) === PEACE && (G.sandbox || G.op[o * G.n + me] > -5 && N[o].troops < N[me].troops * 3 && Math.random() < 0.6)) { setRel(me, o, ALLY); addLog(`🤝 ${nm(me)} ve ${nm(o)} ittifak kurdu.`, 'good'); } else toast(`${nm(o)} ittifakı reddetti.`); }
    else if (act === 'break') { setRel(me, o, PEACE); G.op[o * G.n + me] -= 40; addLog(`💔 ${nm(o)} ile ittifak bozuldu.`, 'war'); }
    UI.dirtyPanel = true;
  }
  function sandboxAct(d, o) {
    const nat = N[o];
    if (d === 't50') nat.troops += 50000;
    else if (d === 't250') nat.troops += 250000;
    else if (d === 'half') nat.troops *= 0.5;
    else if (d === 'annex' && o !== G.player) { addLog(`🏳️ ${nat.name} ilhak edildi.`, 'good'); annex(o, G.player); select(G.player); }
    else if (d === 'control' && o !== G.player) { G.player = o; nat.money = 999999; addLog(`🎖️ Artık ${nat.name} ülkesini yönetiyorsun.`, 'good'); }
    sfx('buy'); UI.dirtyPanel = true; UI.dirtyTop = true; needRender = true;
  }
  function select(o) {
    const old = UI.sel; UI.sel = o;
    if (old >= 0 && old !== o && N[old]) paintNation(old);
    if (o >= 0) paintNation(o);
    UI.panelHTML = ''; UI.dirtyPanel = true; needRender = true;
  }
  function addLog(msg, cls, a, b) {
    if (!G || G.demo) return;
    if (cls === 'dim' && !G.observer && Math.random() < 0.6) return;
    const el = $('#log'), d = document.createElement('div');
    d.className = 'li ' + (cls || ''); d.textContent = msg;
    el.appendChild(d); while (el.children.length > 5) el.removeChild(el.firstChild);
    setTimeout(() => { d.classList.add('fade'); setTimeout(() => d.remove(), 600); }, 9000);
  }
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'hidden'; }, 2600); }
  function hint(msg, html) { const h = $('#hint'); if (!msg) { h.className = 'hidden'; return; } h.innerHTML = esc(msg) + (html || ''); h.className = ''; }
  function pickHint() {
    const tr = N.find((n) => n.alive && n.a2 === 'TR');
    hint('👆 Yönetmek istediğin ülkeye dokun', (tr ? ` <button id="trPick">${flagTag(tr.id, 'flag sm')} Türkiye</button>` : '') + ' <button id="rndPick">🎲 Rastgele</button>');
  }
  $('#hint').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !G || G.phase !== 'pick') return;
    if (b.id === 'rndPick') { const a = N.filter((n) => n.alive && n.cells > 20); choosePlayer(a[(Math.random() * a.length) | 0].id); }
    if (b.id === 'trPick') { const tr = N.find((n) => n.a2 === 'TR' && n.alive); if (tr) choosePlayer(tr.id); }
  });
  function queueOffer(of) { if (UI.offers.some((x) => x.from === of.from)) return; UI.offers.push(of); showOffer(); }
  function showOffer() {
    if (UI.toastOffer || !UI.offers.length) return;
    const of = UI.offers.shift(); UI.toastOffer = of;
    $('#offer').innerHTML = `${flagTag(of.from, 'flag sm')}<span>${esc(nm(of.from))} barış teklif ediyor.</span><button data-a="yes" class="good">Kabul</button><button data-a="no" class="bad">Reddet</button>`;
    $('#offer').className = 'show'; sfx('alert');
    of.timer = setTimeout(() => resolveOffer(false), 20000);
  }
  function resolveOffer(yes) {
    const of = UI.toastOffer; if (!of) return;
    clearTimeout(of.timer); UI.toastOffer = null; $('#offer').className = 'hidden';
    if (yes && G) makePeace(G.player, of.from);
    setTimeout(showOffer, 400);
  }
  $('#offer').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) resolveOffer(b.dataset.a === 'yes'); });

  // ---------- modallar ----------
  const newOpts = { mode: 'commander', difficulty: 'normal', seed: (Math.random() * 1e6) | 0 };
  function showModal(html, cls) { $('#modalBox').innerHTML = html; $('#modalBox').className = 'box ' + (cls || ''); $('#modal').className = ''; UI.modal = true; }
  function closeModal() { $('#modal').className = 'hidden'; UI.modal = false; needRender = true; }
  function optRow(label, key, items) { return `<div class="orow"><label>${label}</label><div class="opts">${items.map(([v, t]) => `<button class="opt ${String(newOpts[key]) === String(v) ? 'on' : ''}" data-act="opt" data-k="${key}" data-v="${v}">${t}</button>`).join('')}</div></div>`; }
  function menuMain() {
    const has = !!store.get(SAVE_KEY);
    showModal(`<div class="title"><div class="logo">SAVAGE<span>FRONT</span></div><p>Modern Cephe · İstediğin ülkeyi istediğinle savaştır</p></div><div class="menu">
      ${has ? '<button data-act="load" class="primary">▶ Devam Et</button>' : ''}
      <button data-act="new" class="${has ? '' : 'primary'}">⚔️ Yeni Oyun</button>
      <button data-act="settings">⚙️ Ayarlar</button>
      <button data-act="help">❓ Nasıl Oynanır</button>
      <a class="btnlink" href="classic.html">🗺️ Klasik Mod (bölgeler)</a>
      </div><p class="ver">v2.0 · Gerçek dünya · Çevrimdışı oynanır</p>`, 'main');
  }
  function menuNew() {
    showModal(`<h2>Yeni Oyun</h2>
      ${optRow('Mod', 'mode', [['commander', '🎖️ Komutan'], ['sandbox', '🏖️ Kum Havuzu'], ['observer', '👁️ Gözlemci']])}
      <p class="tip">${newOpts.mode === 'sandbox' ? 'Kum Havuzu: sınırsız para ve füze, her ülkeye savaş açabilir, asker ekleyebilir, ilhak edebilir, istediğin ülkeye geçebilirsin.' : newOpts.mode === 'observer' ? 'Gözlemci: ülkeler kendi kendine savaşır, sen izlersin.' : 'Komutan: bir ülke seç ve dünyanın %35’ini fethet.'}</p>
      ${optRow('Zorluk', 'difficulty', [['easy', 'Kolay'], ['normal', 'Normal'], ['hard', 'Zor']])}
      <div class="menu row"><button data-act="back">← Geri</button><button data-act="start" class="primary">Başla</button></div>`);
  }
  function menuGame() {
    showModal(`<h2>Menü</h2><div class="menu">
      <button data-act="resume" class="primary">▶ Devam</button>
      ${G && !G.demo && !G.over ? '<button data-act="save">💾 Kaydet</button>' : ''}
      ${store.get(SAVE_KEY) ? '<button data-act="load">📂 Kayıtlı Oyunu Yükle</button>' : ''}
      <button data-act="diplo">🤝 Diplomasi & Sıralama</button>
      <button data-act="settings">⚙️ Ayarlar (savaş hızı, bayraklar)</button><button data-act="help">❓ Nasıl Oynanır</button>
      <button data-act="new">⚔️ Yeni Oyun</button><button data-act="home">🏠 Ana Menü</button></div>`);
  }
  let backTo = 'main';
  function menuSettings() {
    const row = (label, k, items) => `<div class="orow"><label>${label}</label><div class="opts">${items.map(([v, t]) => `<button class="opt ${String(settings[k]) === String(v) ? 'on' : ''}" data-act="set" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
    showModal(`<h2>Ayarlar</h2>
      ${row('Harita stili', 'style', Object.entries(STYLES))}
      ${row('Savaş hızı', 'warSpeed', [['cokyavas', 'Çok yavaş'], ['yavas', 'Yavaş'], ['normal', 'Normal'], ['hizli', 'Hızlı']])}
      ${row('Ülkeler kendi savaş açsın', 'aiWars', [[false, 'Hayır'], [true, 'Evet']])}
      ${row('NATO 5. madde (üyeler yardıma gelsin)', 'nato', [[true, 'Açık'], [false, 'Kapalı']])}
      ${row('Ülke bayrakları', 'natFlags', [['ulke', 'Ülke boyunda'], ['simge', 'Küçük simge'], ['kapali', 'Kapalı']])}
      ${row('Ülkelerin füze atması', 'missiles', [['kapali', 'Kapalı'], ['az', 'Az'], ['normal', 'Normal'], ['cok', 'Çok']])}
      ${row('Bayrak yoğunluğu', 'density', [['low', 'Az'], ['normal', 'Normal'], ['high', 'Çok']])}
      ${row('Harita çizimi', 'gfx', [['auto', 'Otomatik'], ['webgl', 'Pürüzsüz (WebGL)'], ['2d', 'Hızlı (eski)']])}
      <div class="orow"><label>Şu an kullanılan</label><div class="opts"><b>${GL_ON ? 'Pürüzsüz (WebGL) · çözünürlük %' + Math.round(glScale * 100) : 'Hızlı (eski, kareli)'}</b></div></div>
      ${row('Ses', 'sound', [[true, 'Açık'], [false, 'Kapalı']])}
      ${row('FPS göstergesi', 'fps', [[true, 'Açık'], [false, 'Kapalı']])}
      <div class="menu row"><button data-act="sback" class="primary">Tamam</button></div>`);
  }
  function menuHelp() {
    showModal(`<h2>Nasıl Oynanır</h2><div class="help">
      <p><b>Harita:</b> Gerçek dünya haritası küçük kare hücrelerden oluşur. Savaşta cephe hücre hücre ilerler; ele geçirilen topraklar saldıranın rengine boyanır ve beyaz çizgiyle ayrılır.</p>
      <p><b>Ordular:</b> Her ülkenin gerçeğe yakın bir asker sayısı vardır. Askerler cephede ülkenin bayraklarıyla gösterilir, ordu büyüklüğü haritada büyük sayılarla yazar (kırmızı: senin tarafın, mavi: düşman).</p>
      <p><b>Savaştır:</b> İstediğin ülkeye dokun, "⚔️ Savaş Başlat"a bas, sonra saldırılacak ülkeye dokun. Dilediğin kadar savaş başlatabilirsin. Barış ve ilhak yok: savaş, bir taraf son toprağını kaybedip haritadan silinene kadar sürer. Savaş sırasında düşman toprağına dokunarak seçili ülkenin askerlerine hedef ver. Kara sınırı yoksa ordu denizden çıkarma yapar.</p><p><b>Gerçek güç:</b> Her ülke gerçek asker sayısıyla başlar. Savaş gücü = asker × hava gücü/teknoloji çarpanı × moral. Savaşta gerçek yedek ve milis askerleri yavaş yavaş orduya katılır. Füze stoğu büyük ülkeler (İran, Rusya, ABD, Çin…) sık füze atar. NATO üyesine saldırılırsa diğer üyeler savaşa girer. Gerçek dağlarda (Kafkaslar, Zagros, Doğu Anadolu, Himalaya, Alpler…) saldırmak çok zordur; savunan az, saldıran çok kayıp verir.</p>
      <p><b>Şehirler:</b> Şehirler düşünce haritada "ele geçirildi" yazar. Başkent düşerse moral %30 düşer. Askeri biten ya da toprağının çoğunu kaybeden ülke teslim olur ve ilhak edilir.</p>
      <p><b>Ekonomi:</b> Topraklar ve şehirler gelir getirir, askerlerin bakım masrafı vardır. Parayla asker toplayabilir ve 🚀 füze atabilirsin.</p>
      <p><b>Kontroller:</b> Sürükle: kaydır · İki parmak / tekerlek: yakınlaştır · Masaüstünde Boşluk: duraklat, 1-4: hız.</p></div>
      <div class="menu row"><button data-act="sback" class="primary">Tamam</button></div>`);
  }
  function menuDiplo() {
    const me = G.player, obs = G.observer || me < 0;
    const rows = N.filter((x) => x.alive).sort((a, b) => b.troops - a.troops).slice(0, 80);
    let h = '<h2>Diplomasi & Sıralama</h2><div class="dlist">';
    rows.forEach((nat, idx) => {
      const i = nat.id; let rel = '', acts = '';
      if (i === me && !obs) rel = '<i class="tag you">SEN</i>';
      else if (!obs) {
        const r = relOf(me, i);
        rel = r === WAR ? '<i class="tag war">SAVAŞ</i>' : r === ALLY ? '<i class="tag ally">MÜTTEFİK</i>' : '<i class="tag peace">BARIŞ</i>';
        if (r === WAR) acts = `<button data-act="dp" data-d="peace" data-o="${i}" class="good">🕊️</button>`;
        if (r === PEACE) acts = `<button data-act="dp" data-d="war" data-o="${i}" class="bad">⚔️</button><button data-act="dp" data-d="ally" data-o="${i}" class="good">🤝</button>`;
        if (r === ALLY) acts = `<button data-act="dp" data-d="break" data-o="${i}" class="bad">💔</button>`;
        acts += `<button data-act="goto" data-o="${i}">🎯</button>`;
      } else acts = `<button data-act="goto" data-o="${i}">🎯</button>`;
      h += `<div class="drow"><span class="rk">${idx + 1}</span>${flagTag(i)}<div class="dn"><b>${esc(nat.name)}</b><small>🪖 ${num(nat.troops)} · 🗺️ %${((nat.cells / G.landCells) * 100).toFixed(1)} · 💀 ${num(nat.cas)}</small> ${rel}</div><div class="da">${acts}</div></div>`;
    });
    h += '</div><div class="menu row"><button data-act="resume" class="primary">Kapat</button></div>';
    showModal(h, 'wide');
  }
  function endModal(win) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
    const h = win ? `<h2>🏆 ZAFER!</h2><p class="big">${esc(N[G.player].name)} dünyanın %35'ine hükmediyor.</p><p>${G.day} gün sürdü.</p>` : '<h2>☠️ YENİLGİ</h2><p class="big">Ülken haritadan silindi.</p>';
    sfx(win ? 'win' : 'alert');
    setTimeout(() => showModal(h + '<div class="menu row"><button data-act="viewmap">🗺️ Haritaya Bak</button><button data-act="new" class="primary">⚔️ Yeni Oyun</button></div>'), 400);
  }
  $('#modal').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act; sfx('click');
    switch (act) {
      case 'new': closeModal(); startGame({ mode: 'god', difficulty: 'normal', seed: (Math.random() * 1e6) | 0 }); break;
      case 'opt': newOpts[b.dataset.k] = b.dataset.v; menuNew(); break;
      case 'back': G && !G.demo ? menuGame() : menuMain(); break;
      case 'start': closeModal(); startGame(Object.assign({}, newOpts, { seed: (Math.random() * 1e6) | 0 })); break;
      case 'load': closeModal(); loadGame(); break;
      case 'save': autosave(true); menuGame(); break;
      case 'resume': closeModal(); break;
      case 'diplo': menuDiplo(); break;
      case 'dp': playerDiplo(b.dataset.d, +b.dataset.o); menuDiplo(); break;
      case 'goto': { closeModal(); const nat = N[+b.dataset.o]; flyTo(cellX(nat.capCell), cellY(nat.capCell), cam.min * 5); select(nat.id); break; }
      case 'settings': backTo = $('#modalBox').classList.contains('main') ? 'main' : 'game'; menuSettings(); break;
      case 'help': backTo = $('#modalBox').classList.contains('main') ? 'main' : 'game'; menuHelp(); break;
      case 'sback': (backTo === 'main' || !G || G.demo) ? menuMain() : menuGame(); break;
      case 'set': {
        const k = b.dataset.k; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
        settings[k] = v; saveSettings(); $('#fps').className = settings.fps ? '' : 'hidden';
        if (k === 'style') { document.body.dataset.theme = v === 'gece' ? 'gece' : 'klasik'; if (G) paintAll(); }
        if (k === 'natFlags' && G) paintAll();
        if (k === 'density' && G) updateTokenTargets();
        if (k === 'gfx') { autosave(); setTimeout(() => location.reload(), 150); }
        menuSettings(); break;
      }
      case 'home': closeModal(); startDemo(); break;
      case 'viewmap': closeModal(); G.speed = 0; UI.dirtyTop = true; break;
    }
  });

  // ---------- ses ----------
  let actx = null, lastBoom = 0; const noiseCache = {};
  function sfx(type) {
    if (!settings.sound || (G && G.demo && type !== 'click')) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime;
      if (type === 'boom' || type === 'bigboom') {
        if (type === 'boom' && t - lastBoom < 0.15) return; lastBoom = t;
        const dur = type === 'bigboom' ? 1.4 : 0.35;
        if (!noiseCache[dur]) { const b = actx.createBuffer(1, Math.floor(actx.sampleRate * dur), actx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); noiseCache[dur] = b; }
        const src = actx.createBufferSource(); src.buffer = noiseCache[dur];
        const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(type === 'bigboom' ? 900 : 1500, t); f.frequency.exponentialRampToValueAtTime(70, t + dur);
        const g = actx.createGain(); g.gain.setValueAtTime(type === 'bigboom' ? 0.9 : 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(f).connect(g).connect(actx.destination); src.start(t);
      } else {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type === 'click' ? 'square' : 'triangle';
        o.frequency.setValueAtTime({ click: 700, buy: 880, alert: 330, win: 523 }[type] || 600, t);
        if (type === 'buy') o.frequency.exponentialRampToValueAtTime(1400, t + 0.08);
        if (type === 'win') o.frequency.exponentialRampToValueAtTime(1046, t + 0.3);
        const dur = type === 'win' ? 0.45 : type === 'alert' ? 0.28 : 0.1;
        g.gain.setValueAtTime(type === 'click' ? 0.03 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
      }
    } catch (e) { }
  }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }

  // ---------- kayıt ----------
  function serialize() {
    const rle = []; let cur = owner[0], run = 0;
    for (let i = 0; i < GN; i++) { if (owner[i] === cur) run++; else { rle.push(cur, run); cur = owner[i]; run = 1; } } rle.push(cur, run);
    return JSON.stringify({
      v: 2, god: G.god, seed: G.seed, difficulty: G.difficulty, observer: G.observer, sandbox: G.sandbox, day: G.day, speed: G.speed, player: G.player, phase: G.phase, rle,
      rel: Array.from(G.rel), truce: Array.from(G.truce), op: Array.from(G.op, (x) => Math.round(x)),
      nations: N.map((x) => [Math.round(x.troops), Math.round(x.money), x.alive ? 1 : 0, Math.round(x.cas), x.morale, x.capLost ? 1 : 0, x.mslCd]),
      wars: G.wars.map((w) => [w.a, w.b, Math.round(w.casA), Math.round(w.casB), w.start, w.stA, w.stB]),
    });
  }
  function autosave(manual) { if (!G || G.demo || G.over) return; if (store.set(SAVE_KEY, serialize())) { if (manual) toast('Oyun kaydedildi.'); } else if (manual) toast('Kaydedilemedi.'); }
  function loadGame() {
    let d; try { d = JSON.parse(store.get(SAVE_KEY)); } catch (e) { d = null; }
    if (!d || d.v !== 2) { toast('Kayıt bulunamadı.'); menuMain(); return; }
    showLoading(true);
    setTimeout(() => {
      ensureTerrain();
      newState({ seed: d.seed, difficulty: d.difficulty, observer: d.observer, sandbox: d.sandbox, god: d.god });
      let i = 0; for (let k = 0; k < d.rle.length; k += 2) { owner.fill(d.rle[k], i, i + d.rle[k + 1]); i += d.rle[k + 1]; }
      for (const nat of N) { nat.cells = 0; nat.bbox = [GW, GH, 0, 0]; }
      for (let c = 0; c < GN; c++) { const o = owner[c]; if (o < 0) continue; const nat = N[o]; nat.cells++; const x = c % GW, y = (c / GW) | 0, b = nat.bbox; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
      d.nations.forEach((a, k) => Object.assign(N[k], { troops: a[0], money: a[1], alive: !!a[2], cas: a[3], morale: a[4], capLost: !!a[5], mslCd: a[6] }));
      Object.assign(G, { day: d.day, speed: d.speed || 1, player: d.player, phase: d.phase });
      G.rel = Int8Array.from(d.rel); G.truce = Int16Array.from(d.truce); G.op = Float32Array.from(d.op);
      G.wars = d.wars.map(([a, b, ca, cb, st, sa, sb]) => ({ a, b, tgtA: -1, tgtB: -1, fa: [], fb: [], progA: 0, progB: 0, casA: ca, casB: cb, start: st, landT: 2, shipsA: [], shipsB: [], stA: sa, stB: sb }));
      reindexWars();
      for (const nat of N) nat.cities = 0;
      for (const c of cities) { const o = owner[c.cell]; if (o >= 0) N[o].cities++; c.lost = o !== c.orig; }
      afterStart();
      if (G.player >= 0) { const nat = N[G.player]; cam.z = cam.min * 4; cam.x = cellX(nat.capCell) - VW / 2 / cam.z; cam.y = cellY(nat.capCell) - VH / 2 / cam.z; clampCam(); }
      addLog(`📂 Kayıt yüklendi: ${dateStr()}`, 'good');
    }, 30);
  }

  // ---------- başlatma ----------
  function showLoading(on) { $('#loading').className = on ? '' : 'hidden'; }
  function ensureTerrain() { if (!terrainCv) { const t0 = performance.now(); buildTerrain(); window.__terrainMs = performance.now() - t0; } }
  function afterStart() {
    UI.sel = -1; UI.mode = 'none'; UI.panelHTML = ''; hint(null); $('#log').innerHTML = '';
    for (const m of missiles) m.on = false; for (const f of fx) f.on = false;
    paintAll(); buildFlags(); fitCamera();
    labelQ.length = 0; for (const nat of N) { nat.label = null; nat.tokens = []; nat.labelCells = 0; }
    N.slice().sort((a, b) => b.cells - a.cells).forEach((n) => queueLabel(n.id));
    G.frontT = 0; rebuildFronts(); updateTokenTargets();
    $('#topbar').classList.toggle('hidden', !!G.demo);
    document.body.classList.toggle('demo', !!G.demo);
    UI.dirtyTop = true; UI.dirtyPanel = true; renderTop(); renderPanel(); renderCas();
    showLoading(false);
  }
  function startGame(o) {
    o.god = o.mode === 'god' || !!o.god; o.observer = o.god || o.mode === 'observer' || !!o.observer; o.sandbox = o.mode === 'sandbox' || !!o.sandbox;
    showLoading(true);
    setTimeout(() => {
      const t0 = performance.now();
      ensureTerrain();
      newState(o);
      afterStart();
      window.__genMs = performance.now() - t0;
      if (G.phase === 'pick') pickHint();
      else if (G.god) { addLog('⚔️ Bir ülkeye dokun → "Savaş Başlat" → rakip ülkeye dokun.', 'good'); hint('👆 Savaştırmak istediğin ülkeye dokun'); setTimeout(() => { if (UI.sel < 0 && UI.mode === 'none') hint(null); }, 6000); }
      else if (!G.demo) addLog('👁️ Gözlemci modu: ülkeler kendi kendine savaşıyor.', 'good');
      if (G.demo) seedDemoWars();
    }, 30);
  }
  function seedDemoWars() {
    const byA2 = (a) => N.find((n) => n.a2 === a);
    const pairs = [['TR', 'GE'], ['IR', 'AZ'], ['RU', 'KZ'], ['SA', 'YE'], ['CN', 'MN'], ['US', 'MX'], ['BR', 'BO'], ['IN', 'PK']];
    for (const [a, b] of pairs.sort(() => Math.random() - 0.5).slice(0, 3)) { const A = byA2(a), B = byA2(b); if (A && B) declareWar(A.id, B.id, true); }
  }
  function choosePlayer(id) {
    G.player = id; G.phase = 'play'; hint(null);
    if (G.sandbox) N[id].money = 999999;
    const nat = N[id];
    flyTo(cellX(nat.capCell), cellY(nat.capCell), cam.min * 4);
    addLog(G.sandbox ? `🏖️ Kum Havuzu: ${nat.name} senin. Sınırsız para, istediğin ülkeye savaş aç!` : `🎖️ ${nat.name} komutanı oldun. Komşuna dokunup savaş ilan ederek başla!`, 'good');
    sfx('win'); UI.dirtyTop = true; select(id);
  }
  function startDemo() { startGame({ seed: (Math.random() * 1e6) | 0, demo: true, difficulty: 'normal' }); setTimeout(menuMain, 60); }

  // ---------- giriş ----------
  const pointers = new Map(); let drag = null, pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); camAnim.on = false;
    if (pointers.size === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, wx: mx / cam.z + cam.x, wy: my / cam.z + cam.y }; if (drag) drag.moved = true; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (UI.mode === 'missile') { UI.aim = [e.clientX, e.clientY]; needRender = true; }
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2 && pinch) { const [a, b] = [...pointers.values()]; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cam.z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, cam.min, cam.max); cam.x = pinch.wx - mx / cam.z; cam.y = pinch.wy - my / cam.z; clampCam(); needRender = true; }
    else if (drag) { const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (!drag.moved && dx * dx + dy * dy > 64) drag.moved = true; if (drag.moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); needRender = true; } }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return; pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0) { if (drag && !drag.moved && e.type === 'pointerup') onTap(e.clientX, e.clientY); drag = null; }
    else if (pointers.size === 1) { const [a] = [...pointers.values()]; drag = { sx: a.x, sy: a.y, cx: cam.x, cy: cam.y, moved: true }; }
  }
  cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); camAnim.on = false; const wx = e.clientX / cam.z + cam.x, wy = e.clientY / cam.z + cam.y; cam.z = clamp(cam.z * Math.exp(-e.deltaY * 0.0015), cam.min, cam.max); cam.x = wx - e.clientX / cam.z; cam.y = wy - e.clientY / cam.z; clampCam(); needRender = true; }, { passive: false });
  function onTap(sx, sy) {
    if (!G || UI.modal || G.demo) return;
    const c = cellAt(sx / cam.z + cam.x, sy / cam.z + cam.y), o = c >= 0 ? owner[c] : -1;
    if (G.phase === 'pick') { if (o >= 0) choosePlayer(o); return; }
    if (G.god) {
      const me = UI.sel;
      if (UI.mode === 'pickEnemy') {
        UI.mode = 'none'; hint(null); UI.dirtyPanel = true;
        if (me < 0 || o < 0 || o === me) { toast('Başka bir ülkeye dokun.'); return; }
        if (relOf(me, o) === WAR) { toast('Zaten savaştalar.'); return; }
        setRel(me, o, PEACE); G.truce[me * G.n + o] = G.truce[o * G.n + me] = 0;
        const w = declareWar(me, o, true);
        if (w) { w.tgtA = c; sfx('alert'); rebuildFronts(); G.frontT = 0.25; N[me].forceRe = true; updateTokenTargets(); toast(`⚔️ ${nm(me)} → ${nm(o)} saldırısı başladı!`); }
        return;
      }
      if (UI.mode === 'missile') {
        UI.mode = 'none'; UI.aim = null; hint(null); UI.dirtyPanel = true;
        if (me < 0 || o < 0 || relOf(me, o) !== WAR) { toast('Füze için savaşta olduğu bir ülkeye dokun.'); return; }
        launchMissile(me, c); return;
      }
      if (me >= 0 && o >= 0 && relOf(me, o) === WAR) {
        const w = findWar(me, o);
        if (w) { if (w.a === me) { w.tgtA = c; w.stA = 'off'; } else { w.tgtB = c; w.stB = 'off'; } rebuildFronts(); G.frontT = 0.25; N[me].forceRe = true; updateTokenTargets(); toast(`🎯 ${nm(me)} askerleri oraya ilerliyor`); sfx('click'); }
        needRender = true; return;
      }
      select(o === me ? -1 : o); return;
    }
    if (UI.mode === 'missile') {
      UI.mode = 'none'; UI.aim = null; hint(null);
      if (o < 0 || o === G.player) { toast('Geçerli bir hedef seç.'); return; }
      if (relOf(G.player, o) !== WAR) { toast(`${nm(o)} ile savaşta değilsin.`); return; }
      if (!launchMissile(G.player, c)) toast('Füze hazır değil.');
      UI.dirtyPanel = true; return;
    }
    if (o >= 0 && G.player >= 0 && !G.observer && relOf(G.player, o) === WAR) {
      const w = findWar(G.player, o);
      if (w) { if (w.a === G.player) { w.tgtA = c; w.stA = 'off'; } else { w.tgtB = c; w.stB = 'off'; } UI.tgtFx = 1; rebuildFronts(); G.frontT = 0.25; N[G.player].forceRe = true; updateTokenTargets(); toast(`🎯 Hedef: ${nm(o)} — askerler oraya ilerliyor`); sfx('click'); }
      if (UI.sel !== o) select(o);
      needRender = true; return;
    }
    UI.lastTap = c;
    select(o === UI.sel ? -1 : o);
  }
  window.addEventListener('keydown', (e) => {
    if (!G || G.demo) return;
    if (e.code === 'Space') { e.preventDefault(); G.speed = G.speed ? 0 : 1; UI.dirtyTop = true; }
    else if (e.key >= '1' && e.key <= '4') { G.speed = [1, 2, 4, 8][+e.key - 1]; UI.dirtyTop = true; }
    else if (e.key === 'Escape') { if (UI.modal) closeModal(); else select(-1); }
  });
  $('#speeds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && G) { G.speed = +b.dataset.speed; UI.dirtyTop = true; sfx('click'); } });
  $('#btnMenu').addEventListener('click', () => { sfx('click'); menuGame(); });
  $('#btnDiplo').addEventListener('click', () => { if (G && G.phase === 'play') { sfx('click'); menuDiplo(); } });
  $('#btnFit').addEventListener('click', () => { camAnim.on = false; fitCamera(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); last = performance.now(); });
  window.addEventListener('pagehide', () => autosave());

  window.SF = { get G() { return G; }, get N() { return N; }, startGame, choosePlayer, closeModal, declareWar, select, get cam() { return cam; }, owner: () => owner, cellX, cellY, setSpeed: (s) => { G.speed = s; }, settings, capture, queueLabel, get mslN() { return missileCount; }, glTime: (n) => { const px = new Uint8Array(4); const t0 = performance.now(); for (let i = 0; i < n; i++) { glRender(0, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / n; } };

  document.body.dataset.theme = settings.style === 'gece' ? 'gece' : 'klasik';
  $('#fps').className = settings.fps ? '' : 'hidden';
  resize();
  requestAnimationFrame(frame);
  startDemo();
})();
