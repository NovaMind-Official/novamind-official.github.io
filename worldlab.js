/* Phraortes · World Lab — a procedural, physically-flavoured 3D world engine (own WebGL2 renderer).
   Terrain with erosion-style shading, analytic atmosphere + volumetric-look clouds, stars/moon, wave-lit water with depth colour and foam,
   instanced forests with wind, rocks, rain/snow, MSAA + HDR bloom + god-rays + grading.
   Public: window.PHR_WORLD = { create(wrap, cfg, opts) → world, BIOMES }  ·  PHX kind "world" (see bottom). */
(function () {
"use strict";
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t) };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function rng(s) { let a = s >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function strSeed(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/* ───────── noise ───────── */
function mkNoise(seed) {
  const r = rng(seed), P = new Uint8Array(512), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]] }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const G = new Float32Array(256); for (let i = 0; i < 256; i++) G[i] = r();
  const h = (x, z) => G[P[(P[x & 255] + z) & 255]], sm = t => t * t * t * (t * (t * 6 - 15) + 10);
  function n2(x, z) { const xi = Math.floor(x), zi = Math.floor(z), u = sm(x - xi), v = sm(z - zi), a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
  function fbm(x, z, o, l, g) { l = l || 2; g = g || .5; let s = 0, a = .5, f = 1, m = 0; for (let i = 0; i < o; i++) { s += a * n2(x * f, z * f); m += a; a *= g; f *= l } return s / m }
  function ridge(x, z, o) { let s = 0, a = .5, f = 1, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(n2(x * f, z * f) * 2 - 1); v *= v; v *= w; w = Math.min(1, v * 2); s += v * a; f *= 2.03; a *= .5 } return s }
  return { n2, fbm, ridge, rnd: r }
}
/* tileable RGBA noise texture: R,G,B = three independent fbm octave mixes, A = cellular-ish */
function noiseTexData(S) {
  const out = new Uint8Array(S * S * 4), r = rng(1234567);
  function lat(cells) { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r(); return g }
  function samp(g, cells, x, y) { x *= cells; y *= cells; const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), X0 = ((xi % cells) + cells) % cells, X1 = (X0 + 1) % cells, Y0 = ((yi % cells) + cells) % cells, Y1 = (Y0 + 1) % cells; const a = g[Y0 * cells + X0], b = g[Y0 * cells + X1], c = g[Y1 * cells + X0], d = g[Y1 * cells + X1]; return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv }
  const ch = [0, 1, 2].map(c => [[4, .5], [8, .25], [16, .125], [32, .0625], [64, .0312]].map(o => ({ g: lat(o[0]), c: o[0], a: o[1] })));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fx = x / S, fy = y / S, o = (y * S + x) * 4;
    for (let c = 0; c < 3; c++) { let v = 0, m = 0; ch[c].forEach((L, i) => { if (c === 2 && i < 2) return; if (c === 1 && i === 4) return; v += samp(L.g, L.c, fx, fy) * L.a; m += L.a }); out[o + c] = clamp(v / m * 255 * 1.0 + 0, 0, 255) | 0 }
    /* A: worley-like via min distance in 16x16 cells */
    const cs = 12, cx = fx * cs, cy = fy * cs, ix = Math.floor(cx), iy = Math.floor(cy); let md = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = (ix + i + cs) % cs, Y = (iy + j + cs) % cs, hh = Math.sin(X * 127.1 + Y * 311.7) * 43758.5453, hx = hh - Math.floor(hh), h2 = Math.sin(X * 269.5 + Y * 183.3) * 43758.5453, hy = h2 - Math.floor(h2), dx = ix + i + hx - cx, dy = iy + j + hy - cy; md = Math.min(md, dx * dx + dy * dy) }
    out[o + 3] = clamp(Math.sqrt(md) * 255, 0, 255) | 0
  }
  /* stretch contrast of the 3 fbm channels around 0.5 so thresholds behave */
  for (let i = 0; i < out.length; i += 4) for (let c = 0; c < 3; c++) out[i + c] = clamp((out[i + c] - 128) * 1.9 + 128, 0, 255)
  return out
}

/* ───────── mat4 (column-major) ───────── */
const M4 = {
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (fa + n) / (n - fa); o[11] = -1; o[14] = 2 * fa * n / (n - fa); return o },
  look(e, c, up) { let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx; return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]) },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
};

/* ───────── biomes ───────── */
const SIZE = 600;
const rimOf = (x, z, N) => { const rn = Math.hypot(x, z) / (SIZE * .5); return sstep(.72, 1.05, rn) * (60 + 70 * N.ridge(x * .008 + 9, z * .008, 4)) };
function islandMask(x, z, N, rad) { const r = Math.hypot(x, z) / (SIZE * .5), w = N.fbm(x * .0042 + 7, z * .0042, 3); return 1 - sstep(.34, .98, r / rad + (w - .5) * .55) }
function terrace(h, st, sharp) { const k = h / st, f = Math.floor(k), t = k - f; return (f + sstep(1 - sharp, 1, t)) * st }
const BIOMES = {
  island: {
    name: "Tropical island", tb: .6, waterY: 0, snowLine: 9e3, snowAmt: 0, trees: { palm: .55, broad: .35, bush: .5 }, rocks: .35, fogD: .00085, fogK: .01, bump: 1,
    pal: { low: [.06, .15, .03], mid: [.11, .22, .045], high: [.08, .16, .04], rock: [.36, .32, .27], sand: [.78, .69, .5], snow: [.72, .74, .78] }, hiS: 34, hiE: 70, treeMax: 36, water: { deep: [.01, .12, .17], shallow: [.07, .45, .5], k: .38 },
    H(x, z, N) { const m = islandMask(x, z, N, .8), mount = N.ridge(x * .0047, z * .0047, 5) * .9 + N.fbm(x * .012, z * .012, 4) * .45; return -34 + m * 38 + 58 * mount * m * m + 3 * (N.fbm(x * .05, z * .05, 3) - .5) * m }
  },
  alpine: {
    name: "Alpine valley", tb: .8, waterPct: .085, snowLine: 112, snowAmt: 0, trees: { pine: .8, bush: .2 }, rocks: .5, fogD: .0011, fogK: .014, bump: 1,
    pal: { low: [.05, .12, .03], mid: [.09, .17, .045], high: [.22, .2, .14], rock: [.34, .32, .3], sand: [.5, .46, .38], snow: [.96, .97, 1] }, hiS: 70, hiE: 120, treeMax: 55, water: { deep: [.02, .1, .13], shallow: [.07, .33, .33], k: .3 },
    H(x, z, N) { return 8 + 128 * N.ridge(x * .0042, z * .0042, 6) * (.5 + .95 * N.fbm(x * .0021 + 3, z * .0021, 2)) - 18 + rimOf(x, z, N) }
  },
  desert: {
    name: "Desert", tb: .05, waterY: -999, snowLine: 9e3, snowAmt: 0, trees: { cactus: .1, dead: .03 }, rocks: .6, fogD: .0009, fogK: .02, bump: 1.3, strata: 1,
    pal: { low: [.46, .30, .15], mid: [.52, .35, .18], high: [.4, .25, .13], rock: [.38, .21, .12], sand: [.6, .44, .25], snow: [.72, .74, .78] }, hiS: 20, hiE: 60, treeMax: 40, water: { deep: [.02, .15, .15], shallow: [.1, .4, .35], k: .4 },
    H(x, z, N) { const w = N.fbm(x * .006 + 4, z * .006, 3), ph = x * .011 + z * .006 + w * 7, dune = 11 * Math.pow(1 - Math.abs(Math.sin(ph)), 1.7) * (.35 + N.fbm(x * .005, z * .005, 2) * 1.1), base = 10 * N.fbm(x * .0035, z * .0035, 4), mesa = sstep(.6, .64, N.fbm(x * .0032 + 11, z * .0032 + 3, 3)) * 46 * (.85 + .3 * N.fbm(x * .03, z * .03, 2)); return 6 + base + dune + mesa + rimOf(x, z, N) * .8 }
  },
  forest: {
    name: "Temperate forest", waterPct: .16, snowLine: 9e3, snowAmt: 0, trees: { broad: .75, pine: .35, bush: .6 }, rocks: .2, fogD: .0012, fogK: .016, bump: 1,
    pal: { low: [.05, .12, .03], mid: [.09, .18, .04], high: [.1, .15, .05], rock: [.36, .33, .29], sand: [.52, .46, .32], snow: [.72, .74, .78] }, hiS: 60, hiE: 110, treeMax: 80, water: { deep: [.02, .09, .08], shallow: [.07, .28, .22], k: .5 },
    H(x, z, N) { return 10 + 46 * Math.pow(N.fbm(x * .0033, z * .0033, 5), 1.25) + 9 * N.fbm(x * .013, z * .013, 3) + rimOf(x, z, N) }
  },
  jungle: {
    name: "Jungle", waterPct: .2, snowLine: 9e3, snowAmt: 0, trees: { broad: .8, palm: .5, bush: 1 }, rocks: .25, fogD: .0018, fogK: .018, bump: 1,
    pal: { low: [.03, .13, .025], mid: [.06, .2, .035], high: [.06, .15, .04], rock: [.3, .27, .22], sand: [.44, .38, .26], snow: [.72, .74, .78] }, hiS: 60, hiE: 110, treeMax: 80, water: { deep: [.02, .1, .07], shallow: [.07, .3, .2], k: .6 },
    H(x, z, N) { return 8 + 36 * N.fbm(x * .0036, z * .0036, 5) + 40 * N.ridge(x * .0055 + 5, z * .0055, 4) * N.fbm(x * .002, z * .002 + 8, 2) + rimOf(x, z, N) }
  },
  tundra: {
    name: "Arctic tundra", tb: .25, waterPct: .1, snowLine: -9e3, snowAmt: .93, trees: { pine: .12, bush: .08 }, rocks: .5, fogD: .0014, fogK: .012, bump: 1, ice: 1,
    pal: { low: [.3, .33, .2], mid: [.4, .4, .26], high: [.5, .5, .45], rock: [.28, .27, .26], sand: [.5, .5, .46], snow: [.7, .74, .8] }, hiS: 40, hiE: 90, treeMax: 40, water: { deep: [.04, .11, .16], shallow: [.2, .4, .45], k: .3 },
    H(x, z, N) { return 10 + 46 * N.fbm(x * .003, z * .003, 5) + 26 * N.ridge(x * .007, z * .007, 4) * .6 + rimOf(x, z, N) }
  },
  canyon: {
    name: "Red canyon", tb: .04, waterY: -999, snowLine: 9e3, snowAmt: 0, trees: { dead: .02, cactus: .03 }, rocks: .8, fogD: .0009, fogK: .02, bump: 1.3, strata: 1.6,
    pal: { low: [.55, .26, .13], mid: [.62, .31, .15], high: [.5, .22, .11], rock: [.52, .24, .12], sand: [.76, .55, .34], snow: [.72, .74, .78] }, hiS: 30, hiE: 80, treeMax: 30, water: { deep: [.03, .1, .1], shallow: [.12, .3, .25], k: .5 },
    H(x, z, N) { const w = N.fbm(x * .0042 + 2, z * .0042, 3), v = N.ridge(x * .0033 + w * .8, z * .0033, 5) * 1.0 + N.fbm(x * .008, z * .008, 3) * .35, rv = Math.abs(N.fbm(x * .0035 + 40, z * .0035, 3) - .5), carve = sstep(.0, .06, rv); return terrace(clamp(v, 0, 2) * 80 * (.25 + .75 * carve), 13, .28) + 4 + rimOf(x, z, N) * .8 }
  },
  volcano: {
    name: "Volcanic island", tb: .1, waterY: 0, snowLine: 9e3, snowAmt: 0, trees: { palm: .15, bush: .15, dead: .02 }, rocks: .9, fogD: .0012, fogK: .012, bump: 1.3, lava: 1,
    pal: { low: [.07, .075, .07], mid: [.11, .105, .095], high: [.07, .065, .06], rock: [.1, .09, .085], sand: [.15, .14, .13], snow: [.9, .9, .92] }, hiS: 60, hiE: 130, treeMax: 22, water: { deep: [.005, .06, .09], shallow: [.04, .28, .32], k: .35 },
    H(x, z, N) { const r = Math.hypot(x, z), m = islandMask(x, z, N, .72), cone = 165 * Math.exp(-Math.pow(r / (SIZE * .165), 1.55)), crater = 46 * Math.exp(-Math.pow(r / (SIZE * .038), 2.4)); return -34 + m * 40 + cone * (.88 + .2 * N.ridge(x * .01, z * .01, 4)) - crater + 6 * N.fbm(x * .03, z * .03, 4) }
  },
  alien: {
    name: "Alien world", tb: .6, waterPct: .12, snowLine: 9e3, snowAmt: 0, trees: { mushroom: .5, bush: .4 }, rocks: .5, fogD: .0014, fogK: .013, bump: 1, alien: 1,
    pal: { low: [.14, .06, .25], mid: [.07, .22, .26], high: [.34, .16, .4], rock: [.2, .14, .3], sand: [.42, .3, .45], snow: [.8, .95, 1] }, hiS: 40, hiE: 100, treeMax: 70, water: { deep: [.05, .02, .15], shallow: [.1, .5, .55], k: .35 }, tint: { zen: [1.5, .45, 1.4], hor: [1.2, .75, 1.1], glow: [1, .6, 1.4] },
    H(x, z, N) { const wx = x + 90 * (N.fbm(x * .004, z * .004 + 3, 3) - .5), wz = z + 90 * (N.fbm(x * .004 + 9, z * .004, 3) - .5); return 10 + 120 * N.ridge(wx * .0048, wz * .0048, 5) * (.4 + .9 * N.fbm(x * .002, z * .002 + 5, 2)) - 14 + rimOf(x, z, N) }
  },
  farmland: {
    name: "Farmland", tb: .45, waterPct: .1, snowLine: 9e3, snowAmt: 0, trees: { broad: .18, bush: .2 }, rocks: .1, fogD: .001, fogK: .016, bump: .8, fields: 1,
    pal: { low: [.1, .2, .04], mid: [.2, .24, .05], high: [.12, .18, .05], rock: [.4, .36, .3], sand: [.55, .48, .33], snow: [.72, .74, .78] }, hiS: 60, hiE: 110, treeMax: 40, water: { deep: [.02, .1, .1], shallow: [.08, .32, .28], k: .5 },
    H(x, z, N) { return 8 + 24 * N.fbm(x * .0027, z * .0027, 4) + 5 * N.fbm(x * .011, z * .011, 3) + rimOf(x, z, N) * .9 }
  }
};
const BIOME_ALIAS = { tropical: "island", beach: "island", ocean: "island", sea: "island", mountain: "alpine", mountains: "alpine", alps: "alpine", sand: "desert", dune: "desert", dunes: "desert", woods: "forest", woodland: "forest", rainforest: "jungle", arctic: "tundra", snow: "tundra", ice: "tundra", polar: "tundra", mesa: "canyon", gorge: "canyon", lava: "volcano", volcanic: "volcano", planet: "alien", exoplanet: "alien", farm: "farmland", countryside: "farmland", fields: "farmland", meadow: "farmland" };

/* ───────── sky / light state from hour + weather ───────── */
const KEYS = [
  { e: -.30, zen: [.006, .010, .030], hor: [.016, .024, .055], glow: [0, 0, 0], sun: [.10, .14, .26], amb: [.030, .042, .085], gnd: [.006, .008, .014] },
  { e: -.10, zen: [.012, .020, .055], hor: [.050, .050, .105], glow: [.04, .02, .03], sun: [.08, .11, .20], amb: [.04, .05, .10], gnd: [.008, .009, .016] },
  { e: -.02, zen: [.05, .09, .22], hor: [.70, .30, .22], glow: [1.0, .35, .15], sun: [.35, .15, .07], amb: [.12, .13, .22], gnd: [.06, .045, .045] },
  { e: .03, zen: [.10, .18, .42], hor: [1.1, .52, .30], glow: [1.6, .65, .22], sun: [2.4, 1.05, .45], amb: [.22, .24, .38], gnd: [.10, .07, .06] },
  { e: .12, zen: [.14, .27, .60], hor: [.95, .70, .55], glow: [1.0, .6, .3], sun: [3.0, 2.1, 1.4], amb: [.31, .37, .54], gnd: [.16, .13, .10] },
  { e: .35, zen: [.15, .31, .72], hor: [.68, .78, .92], glow: [.55, .5, .4], sun: [3.3, 3.0, 2.6], amb: [.37, .47, .70], gnd: [.20, .19, .17] },
  { e: .80, zen: [.12, .28, .72], hor: [.60, .74, .94], glow: [.4, .38, .32], sun: [3.5, 3.3, 3.0], amb: [.39, .51, .76], gnd: [.22, .22, .20] }
];
function keyAt(e) {
  let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((e - a.e) / (b.e - a.e), 0, 1), o = {};
  ["zen", "hor", "glow", "sun", "amb", "gnd"].forEach(k => o[k] = mix3(a[k], b[k], t)); return o
}
const WEATHER = {
  clear: { cover: .36, ovc: 0, fog: 1, rain: 0, snow: 0, wind: .6, wave: .55, wet: 0, snowAmt: 0 },
  sunny: { cover: .12, ovc: 0, fog: .8, rain: 0, snow: 0, wind: .4, wave: .4, wet: 0, snowAmt: 0 },
  cloudy: { cover: .7, ovc: .5, fog: 1.4, rain: 0, snow: 0, wind: 1, wave: .8, wet: 0, snowAmt: 0 },
  fog: { cover: .65, ovc: .65, fog: 7, rain: 0, snow: 0, wind: .2, wave: .25, wet: .2, snowAmt: 0 },
  rain: { cover: .93, ovc: .85, fog: 2.6, rain: 1, snow: 0, wind: 1.3, wave: 1.1, wet: 1, snowAmt: 0 },
  storm: { cover: 1, ovc: 1, fog: 3.2, rain: 1.6, snow: 0, wind: 2.2, wave: 1.7, wet: 1, snowAmt: 0 },
  snow: { cover: .85, ovc: .62, fog: 2.8, rain: 0, snow: 1, wind: .7, wave: .4, wet: .1, snowAmt: .85 }
};
const WALIAS = { sunny: "sunny", clear: "clear", cloud: "cloudy", cloudy: "cloudy", overcast: "cloudy", fog: "fog", foggy: "fog", mist: "fog", misty: "fog", rain: "rain", rainy: "rain", storm: "storm", thunder: "storm", snow: "snow", snowy: "snow", blizzard: "snow" };

/* ───────── mesh builder ───────── */
class MB {
  constructor() { this.P = []; this.C = []; this.A = []; this.I = []; this.N = null }
  get n() { return this.P.length / 3 }
  vert(p, c, ao, wind, fol, em) { this.P.push(p[0], p[1], p[2]); this.C.push(c[0], c[1], c[2]); this.A.push(ao == null ? 1 : ao, wind || 0, fol || 0, em || 0); return this.n - 1 }
  tri(a, b, c) { this.I.push(a, b, c) }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d) }
  finish() { /* area-weighted smooth normals */
    const n = this.n, N = new Float32Array(n * 3), P = this.P, I = this.I;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;[a, b, c].forEach(k => { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz }) }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l } this.N = N; return this
  }
  /* interleaved: pos3 nrm3 col3 aux4 = 13 floats */
  pack() { const n = this.n, f = new Float32Array(n * 13); for (let i = 0; i < n; i++) { f.set([this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2], this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2], this.C[i * 3], this.C[i * 3 + 1], this.C[i * 3 + 2], this.A[i * 4], this.A[i * 4 + 1], this.A[i * 4 + 2], this.A[i * 4 + 3]], i * 13) } return { v: f, i: new Uint32Array(this.I) } }
}
const jit = (r, a) => (r() - .5) * 2 * a;
/* generalized tube along points[] with radii[]; returns ring start indices */
function tube(mb, pts, rad, seg, col0, col1, wind, r, ribs) {
  const rings = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let ux = Math.abs(ty) > .9 ? 1 : 0, uy = Math.abs(ty) > .9 ? 0 : 1, uz = 0, sx = ty * uz - tz * uy, sy = tz * ux - tx * uz, sz = tx * uy - ty * ux, sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const qx = ty * sz - tz * sy, qy = tz * sx - tx * sz, qz = tx * sy - ty * sx, t = k / (pts.length - 1), c = mix3(col0, col1, t), ring = [];
    for (let j = 0; j <= seg; j++) { const th = j / seg * TAU, rr = rad[k] * (1 + (ribs ? ribs * Math.cos(th * 8) : 0) + (r ? jit(r, .05) : 0)), cx = Math.cos(th) * rr, cy = Math.sin(th) * rr; ring.push(mb.vert([p[0] + sx * cx + qx * cy, p[1] + sy * cx + qy * cy, p[2] + sz * cx + qz * cy], c.map(v => v * (.85 + .3 * (j % 2 ? 1 : 0) * .3)), .8, (wind || 0) * t, 0)) }
    rings.push(ring)
  }
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < seg; j++) mb.quad(rings[k][j], rings[k + 1][j], rings[k + 1][j + 1], rings[k][j + 1]);
  return rings
}
function icoData(level) {
  const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l) });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let l = 0; l < level; l++) { const cache = new Map(), nf = []; const mid = (a, b) => { const k = a < b ? a + "_" + b : b + "_" + a; if (cache.has(k)) return cache.get(k); const m = V[a].map((x, i) => (x + V[b][i]) / 2), ll = Math.hypot(...m); V.push(m.map(x => x / ll)); cache.set(k, V.length - 1); return V.length - 1 }; F.forEach(f => { const a = mid(f[0], f[1]), b = mid(f[1], f[2]), c = mid(f[2], f[0]); nf.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]) }); F = nf }
  return { V, F }
}
const ICO = [0, 1, 2, 3].map(icoData);
/* lumpy blob: displaced icosphere. fn(dirx,diry,dirz)→radius multiplier */
function blob(mb, c, rx, ry, rz, level, col, colTop, r, lump, fol, wind, aoBase, N) {
  const D = ICO[level], base = mb.n, seed = r() * 100;
  D.V.forEach(d => { const nz = N ? N.fbm(d[0] * 2 + seed, d[2] * 2 + d[1] * 2, 3) : .5, k = 1 + (nz - .5) * lump * 2 + jit(r, lump * .12), t = (d[1] + 1) / 2, cc = mix3(col, colTop, Math.pow(t, 1.3)), ao = clamp((aoBase == null ? .45 : aoBase) + .55 * t, 0, 1); mb.vert([c[0] + d[0] * rx * k, c[1] + d[1] * ry * k, c[2] + d[2] * rz * k], cc.map(v => v * (.82 + .36 * nz)), ao, wind, fol, 0) });
  D.F.forEach(f => mb.tri(base + f[0], base + f[1], base + f[2])); return mb
}
function leafStrip(mb, o, dir, len, wid, bend, col0, col1, r, wind, segs) { /* palm frond: arching zig-zag blade; dir = unit horizontal */
  const rows = []; segs = segs || 9;
  for (let k = 0; k <= segs; k++) { const t = k / segs, x = dir[0] * len * t, z = dir[2] * len * t, y = len * (.55 * t - bend * t * t) , w = wid * Math.sin(Math.PI * Math.pow(t, .7)) * (k % 2 ? 1 : .62) * (1 - .35 * t), px = -dir[2], pz = dir[0], c = mix3(col0, col1, t);
    rows.push([mb.vert([o[0] + x - px * w, o[1] + y, o[2] + z - pz * w], c, .85, wind * (.4 + .6 * t), 1, 0), mb.vert([o[0] + x + px * w, o[1] + y, o[2] + z + pz * w], c, .85, wind * (.4 + .6 * t), 1, 0)]) }
  for (let k = 0; k < segs; k++) { mb.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]) }
}

/* ── tree / rock mesh library (object space, +Y up, metres) ── */
function buildTreeMeshes(seed, N) {
  const r = rng(seed), L = {};
  /* PINE */
  (function () {
    for (let lod = 0; lod < 2; lod++) {
      const mb = new MB(), H = 13 + 3 * r(), tiers = lod ? 4 : 9, trunkC = [.07, .045, .03];
      if (!lod) tube(mb, [[0, 0, 0], [.1, H * .35, .05], [0, H * .7, 0], [0, H, 0]], [.45, .32, .16, .04], 7, trunkC, [.05, .035, .025], .2, r);
      for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1), y = H * (lod ? .16 + .6 * t : .2 + .62 * t), rad = (3.3 * Math.pow(1 - t, .85) + .55) * (lod ? 1.05 : 1), hgt = H * (lod ? .34 : .17) * (1 - .25 * t), seg = lod ? 8 : 14, col = [.025 + .02 * r(), .085 + .03 * r(), .035], col2 = [.05, .15 + .05 * r(), .06];
        const apex = mb.vert([0, y + hgt, 0], col2, 1, .55 + .4 * t, 1, 0), ringO = [], ringM = [];
        for (let j = 0; j < seg; j++) { const a = j / seg * TAU, jag = 1 + jit(r, lod ? .1 : .28), dr = rad * jag; ringO.push(mb.vert([Math.cos(a) * dr, y - hgt * .22 * (jag - .8), Math.sin(a) * dr], col, .5, .6 + .4 * t, 1, 0)); ringM.push(mb.vert([Math.cos(a + .2) * dr * .52, y + hgt * .42, Math.sin(a + .2) * dr * .52], mix3(col, col2, .6), .75, .6 + .4 * t, 1, 0)) }
        const ctr = mb.vert([0, y - hgt * .15, 0], [.02, .06, .03], .25, .3, 1, 0);
        for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; mb.tri(apex, ringM[k], ringM[j]); mb.quad(ringM[j], ringM[k], ringO[k], ringO[j]); mb.tri(ctr, ringO[j], ringO[k]) }
      }
      L["pine" + lod] = mb.finish()
    }
  })();
  /* BROADLEAF */
  (function () {
    for (let lod = 0; lod < 2; lod++) {
      const mb = new MB(), H = 8 + 3 * r(), lvH = lod ? 1 : 2, tc = [.07, .05, .032];
      tube(mb, [[0, 0, 0], [.2, H * .3, .1], [-.1, H * .55, 0], [0, H * .7, .1]], [.55, .42, .28, .16], lod ? 5 : 8, tc, [.05, .037, .026], .1, r);
      if (!lod) for (let b = 0; b < 4; b++) { const a = b / 4 * TAU + r(), L = 2.4 + r() * 1.4; tube(mb, [[0, H * .52, 0], [Math.cos(a) * L * .5, H * .66, Math.sin(a) * L * .5], [Math.cos(a) * L, H * .82, Math.sin(a) * L]], [.22, .15, .07], 5, tc, [.14, .1, .07], .4, r) }
      const gr = [[.025, .09, .018], [.035, .11, .02], [.055, .14, .025], [.08, .16, .03]][r() * 4 | 0], gt = mix3(gr, [.15, .22, .04], .5 + .3 * r()), cr = 3.8 + r() * 1.4, nb = lod ? 3 : 7;
      for (let b = 0; b < nb; b++) { const a = b / nb * TAU + r(), d = b ? cr * (.45 + .3 * r()) : 0, cy = H * .8 + (b ? jit(r, .9) + 1 : 1.8), rr = cr * (b ? .62 + .22 * r() : .95); blob(mb, [Math.cos(a) * d, cy, Math.sin(a) * d], rr, rr * .82, rr, lod ? 1 : (b < 4 ? 2 : 1), gr, gt, r, .36, 1, .9, .38, N) }
      L["broad" + lod] = mb.finish()
    }
  })();
  /* PALM */
  (function () {
    for (let lod = 0; lod < 2; lod++) {
      const mb = new MB(), H = 8 + 3 * r(), lean = .9 + r() * 1.3, pts = [], rad = [];
      for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push([lean * t * t * 1.9, H * t, lean * t * t * .5]); rad.push(.3 - .12 * t + .06 * (k === 0 ? 1 : 0)) }
      tube(mb, pts, rad, lod ? 5 : 8, [.33, .26, .18], [.28, .22, .14], .25, r, lod ? 0 : .04);
      const top = pts[7], nf = lod ? 7 : 12;
      for (let f = 0; f < nf; f++) { const a = f / nf * TAU + jit(r, .25), dir = [Math.cos(a), 0, Math.sin(a)]; leafStrip(mb, top, dir, 3.3 + r() * 1.3, .5, .55 + r() * .5, [.06, .2, .03], [.2, .38, .06], r, 1, lod ? 5 : 9) }
      if (!lod) for (let c = 0; c < 3; c++) blob(mb, [top[0] + jit(r, .35), top[1] - .35, top[2] + jit(r, .35)], .17, .17, .17, 1, [.2, .13, .05], [.28, .2, .08], r, .08, 0, .3, .8, null);
      L["palm" + lod] = mb.finish()
    }
  })();
  /* BUSH */
  (function () { const mb = new MB(); const gr = [.03, .09, .02], gt = [.07, .15, .03]; for (let b = 0; b < 4; b++) blob(mb, [jit(r, .7), .5 + r() * .3, jit(r, .7)], .9 + r() * .4, .65, .9 + r() * .4, 1, gr, gt, r, .3, 1, .8, .4, N); L.bush0 = L.bush1 = mb.finish() })();
  /* CACTUS */
  (function () {
    const mb = new MB(), g0 = [.12, .26, .12], g1 = [.17, .34, .15], H = 4.5 + 2 * r();
    tube(mb, [[0, 0, 0], [0, H * .5, 0], [0, H * .96, 0], [0, H, 0]], [.4, .42, .38, .1], 12, g0, g1, 0, null, .07);
    for (let a = 0; a < 2; a++) { const s = a ? -1 : 1, y0 = H * (.38 + .2 * a); tube(mb, [[s * .35, y0, 0], [s * 1.1, y0 + .05, 0], [s * 1.5, y0 + .9, 0], [s * 1.5, y0 + 2 + r(), 0], [s * 1.5, y0 + 2.4 + r(), 0]], [.26, .26, .24, .22, .08], 10, g0, g1, 0, null, .07) }
    L.cactus0 = L.cactus1 = mb.finish()
  })();
  /* DEAD TREE */
  (function () {
    const mb = new MB(), c0 = [.2, .17, .14], c1 = [.12, .1, .09], H = 6 + 2 * r();
    tube(mb, [[0, 0, 0], [.2, H * .4, 0], [-.1, H * .75, .1], [0, H, 0]], [.4, .28, .16, .04], 7, c0, c1, .1, r);
    for (let b = 0; b < 7; b++) { const a = r() * TAU, y = H * (.35 + .55 * r()), L = 1.2 + 2 * r(), e = [Math.cos(a) * L, y + L * .7, Math.sin(a) * L]; tube(mb, [[0, y, 0], [e[0] * .5, y + L * .3, e[2] * .5], e], [.12, .08, .02], 5, c0, c1, .4, r) }
    L.dead0 = L.dead1 = mb.finish()
  })();
  /* ALIEN MUSHROOM */
  (function () {
    const mb = new MB(), H = 9 + 5 * r(), pts = [], rad = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([Math.sin(t * 2) * .8, H * t, 0]); rad.push(.55 - .22 * t) }
    tube(mb, pts, rad, 8, [.55, .35, .65], [.4, .6, .75], .2, r);
    const top = pts[6], prof = [[0, -.3], [1.6, -.55], [3.2, -.2], [4, .45], [3.4, 1.2], [1.8, 1.9], [0, 2.1]], seg = 18, rows = [];
    prof.forEach((p, k) => { const ring = []; for (let j = 0; j < seg; j++) { const a = j / seg * TAU, em = k <= 2 ? 1 : 0; ring.push(mb.vert([top[0] + Math.cos(a) * p[0], top[1] + p[1], top[2] + Math.sin(a) * p[0]], k <= 2 ? [.3, .9, .85] : mix3([.55, .15, .7], [.9, .35, .9], k / 6), k <= 2 ? 1 : .85, .3, 0, em)) } rows.push(ring) });
    for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < seg; j++) { const q = (j + 1) % seg; mb.quad(rows[k][j], rows[k][q], rows[k + 1][q], rows[k + 1][j]) }
    L.mushroom0 = L.mushroom1 = mb.finish()
  })();
  /* ROCKS */
  for (let v = 0; v < 3; v++) {
    const mb = new MB(), D = ICO[3], base = mb.n, seed = r() * 50, sx = .8 + .5 * r(), sz = .8 + .5 * r(), sy = .5 + .35 * r();
    D.V.forEach(d => { const n1 = N.ridge(d[0] * 1.6 + seed, d[2] * 1.6 + d[1] * 1.6, 3), n2 = N.fbm(d[0] * 5 + seed, d[2] * 5 + d[1] * 5, 3), k = .75 + .45 * n1 + .15 * n2, y = d[1] * sy * k, flat = d[1] < -.2 ? -.2 * sy : y; mb.vert([d[0] * sx * k, flat + .12, d[2] * sz * k], [1, 1, 1].map(x => x * (.75 + .5 * n2)), .55 + .45 * (d[1] * .5 + .5), 0, 0, 0) });
    D.F.forEach(f => mb.tri(base + f[0], base + f[1], base + f[2])); L["rock" + v] = mb.finish()
  }
  return L
}


/* ───────── world generation ───────── */
const STRUCT = {}; /* filled below: {r: footprint radius, build(mb-like api, rnd, N) → parts, ...} */
const GN = 257, CELL = SIZE / (GN - 1);
function genWorld(cfg) {
  const B = BIOMES[cfg.biome], N = mkNoise(cfg.seed), R = rng(cfg.seed * 7 + 1), hf = new Float32Array(GN * GN);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) hf[j * GN + i] = B.H(-SIZE / 2 + i * CELL, -SIZE / 2 + j * CELL, N);
  const hAt = (x, z) => { let fx = (x + SIZE / 2) / CELL, fz = (z + SIZE / 2) / CELL; fx = clamp(fx, 0, GN - 1.001); fz = clamp(fz, 0, GN - 1.001); const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = hf[j * GN + i], b = hf[j * GN + i + 1], c = hf[(j + 1) * GN + i], d = hf[(j + 1) * GN + i + 1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v };
  let waterY = B.waterY;
  if (waterY == null) { const s = []; for (let k = 0; k < hf.length; k += 5) s.push(hf[k]); s.sort((a, b) => a - b); waterY = s[Math.floor(s.length * (B.waterPct || .1))] + .01 }
  const slopeAt = (x, z) => { const e = 3; return Math.hypot(hAt(x + e, z) - hAt(x - e, z), hAt(x, z + e) - hAt(x, z - e)) / (2 * e) };
  /* structures: choose spots + flatten */
  const structs = []; (cfg.structures || []).forEach((st, idx) => {
    const T = STRUCT[st.type]; if (!T) return; const rad = T.r * (st.scale || 1); let x = st.x, z = st.z;
    if (x == null || z == null) {
      let best = null, bs = 1e9;
      for (let k = 0; k < 700; k++) {
        const a = R() * TAU, d = Math.sqrt(R()) * SIZE * .3, cx = Math.cos(a) * d, cz = Math.sin(a) * d, h = hAt(cx, cz); let sc;
        if (T.water) { sc = (h < waterY - 8 ? 0 : 50) + Math.hypot(cx, cz) * .02 } else { sc = slopeAt(cx, cz) * 120 + (h < waterY + 3.2 ? 80 : 0) + Math.abs(h - (waterY + 14)) * .06 + Math.hypot(cx, cz) * .03 + R() * 2; if (T.hill) sc -= h * .12 }
        structs.forEach(o => { const dd = Math.hypot(cx - o.x, cz - o.z); if (dd < (rad + o.r) * 1.25) sc += 200 }); if (sc < bs) { bs = sc; best = [cx, cz] }
      }
      x = best[0]; z = best[1]
    }
    const y0 = T.water ? waterY : Math.max(hAt(x, z), waterY + 1.6);
    structs.push({ type: st.type, x, z, r: rad, y: y0, rot: st.rot != null ? st.rot : R() * TAU, scale: st.scale || 1, seed: (R() * 1e6) | 0, opts: st });
    if (!T.water && !T.noflat) for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const gx = -SIZE / 2 + i * CELL, gz = -SIZE / 2 + j * CELL, d = Math.hypot(gx - x, gz - z); if (d < rad * 2.1) { const t = sstep(rad * 2.1, rad * 1.05, d); hf[j * GN + i] = lerp(hf[j * GN + i], y0 - (T.sink || 0), t) } }
  });
  /* vegetation + rocks */
  const trees = {}, rocks = []; let budget = 3300 * (cfg.trees == null ? 1 : cfg.trees) * (B.tb || 1); const tw = B.trees || {}, sumW = Object.keys(tw).reduce((a, k) => a + tw[k], 0) || 1;
  const nearStruct = (x, z, k) => structs.some(o => Math.hypot(x - o.x, z - o.z) < o.r * (k || 1.35));
  Object.keys(tw).forEach(type => {
    const want = Math.round(budget * tw[type] / sumW), list = trees[type] = [], big = type === "pine" || type === "broad" || type === "mushroom";
    let att = 0; while (list.length < want && att++ < want * 7) {
      const x = (R() - .5) * SIZE * .95, z = (R() - .5) * SIZE * .95, h = hAt(x, z); if (h < waterY + (type === "palm" ? .9 : 1.4) || h > B.treeMax + N.fbm(x * .02, z * .02, 2) * 14) continue;
      if (type === "palm" && h > waterY + 15) continue; const sl = slopeAt(x, z); if (sl > (type === "bush" ? .8 : .52)) continue; if (nearStruct(x, z)) continue;
      const dens = N.fbm(x * .017 + 31, z * .017, 3), th = (cfg.biome === "forest" || cfg.biome === "jungle") ? .34 : big ? .46 : .38; if (R() > sstep(th, th + .2, dens) * (type === "bush" ? 1 : .95)) continue;
      const s = (type === "pine" ? .7 + .75 * R() : type === "bush" ? .6 + .9 * R() : .75 + .6 * R()) * (type === "mushroom" ? .8 + .9 * R() : 1), g = .9 + .2 * R();
      list.push({ x, y: h - .12, z, s, rot: R() * TAU, t: [g * (1 + jit(R, .1)), g, g * (1 + jit(R, .1))] })
    }
  });
  const rc = Math.round(300 * (B.rocks || 0) * (cfg.rocks == null ? 1 : cfg.rocks)), pal = B.pal; let att = 0;
  while (rocks.length < rc && att++ < rc * 9) { const x = (R() - .5) * SIZE * .96, z = (R() - .5) * SIZE * .96, h = hAt(x, z), sl = slopeAt(x, z); if (h < waterY - 2 || nearStruct(x, z, 1.1)) continue; if (R() > .25 + sl * 2.4) continue; const g = .78 + .45 * R(), s = (R() < .12 ? 3.5 : .7) + 2.8 * R() * (.5 + sl); rocks.push({ x, y: h, z, s, rot: R() * TAU, v: R() * 3 | 0, t: pal.rock.map(c => Math.min(1, c * g * 1.05) * (1 + jit(R, .06))) }) }
  /* interest points */
  let peak = [0, 0, -1e9]; for (let k = 0; k < 900; k++) { const x = (R() - .5) * SIZE * .6, z = (R() - .5) * SIZE * .6, h = hAt(x, z); if (h > peak[2]) peak = [x, z, h] }
  let hmin = 1e9, hmax = -1e9; for (let k = 0; k < hf.length; k += 3) { hmin = Math.min(hmin, hf[k]); hmax = Math.max(hmax, hf[k]) }
  return { B, N, hf, hAt, slopeAt, waterY, structs, trees, rocks, peak, hmin, hmax, R }
}

/* ───────── shaders ───────── */
const COMMON = hdr => `#version 300 es
precision highp float;precision highp sampler2D;
${hdr ? "#define HDR 1" : ""}
uniform vec3 uCam,uSun,uSunCol,uZen,uHor,uGlow,uGnd,uAmb,uFogC,uMoonD;
uniform float uTime,uFogD,uFogK,uNight,uCover,uOvc,uWet,uSize,uWaterY,uWind,uFlash,uSnowAmt,uStar;
uniform sampler2D uNoise,uSh,uHt;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 outc(vec3 c){
#ifdef HDR
 return vec4(c,1.);
#else
 return vec4(aces(c),1.);
#endif
}
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 skyCol(vec3 d){
 float h=clamp(d.y,0.,1.);
 vec3 c=mix(uHor,uZen,pow(h,.42));
 float mu=max(dot(d,uSun),0.);
 c+=uGlow*(pow(mu,5.)*.3+pow(mu,32.)*.7+pow(mu,400.)*1.5);
 c=mix(c,uGnd*.6+uHor*.2,smoothstep(0.,-.15,d.y));
 return c+vec3(uFlash*.5);
}
float cloudN(vec2 uv){return texture(uNoise,uv).r*.5+texture(uNoise,uv*2.3+.31).g*.27+texture(uNoise,uv*5.1+.77).b*.15+texture(uNoise,uv*11.).r*.08;}
vec4 clouds(vec3 d){
 if(d.y<.012)return vec4(0.);
 float t=(1700.-uCam.y)/d.y;vec2 p=uCam.xz+d.xz*t;
 vec2 uv=p*.00021+vec2(uTime*.0032,uTime*.0011)*(.5+uWind*.5);
 float cov=1.-uCover,n=cloudN(uv),dens=smoothstep(cov,cov+.24,n);
 vec2 sd=normalize(uSun.xz+vec2(1e-4))*.0055;
 float n2=cloudN(uv+sd),d2=smoothstep(cov,cov+.24,n2);
 float shade=clamp(.5+(dens-d2)*-1.6+(1.-dens)*.5,0.,1.);
 float thick=clamp(dens*1.2,0.,1.);
 vec3 lit=uSunCol*.36*(.5+.5*shade)+uAmb*.95;
 vec3 dark=uAmb*.5*mix(1.,.55,uOvc)+uSunCol*.04;
 vec3 col=mix(lit,dark,clamp(thick*(.55+.45*(1.-shade))+uOvc*.45,0.,1.));
 col+=uGlow*pow(max(dot(d,uSun),0.),7.)*.3*(1.-thick*.5);
 col*=mix(vec3(1.),vec3(.62,.66,.72),uOvc*.7);
 float fade=smoothstep(.012,.17,d.y);
 return vec4(col,dens*fade*mix(.94,1.,uOvc));
}
vec3 fogApply(vec3 col,vec3 wp){
 vec3 v=wp-uCam;float dist=length(v);vec3 d=v/max(dist,1e-3);
 float hA=max((uCam.y+wp.y)*.5-uWaterY,0.);
 float f=1.-exp(-uFogD*dist*exp(-uFogK*hA));
 vec3 fc=uFogC+uGlow*pow(max(dot(d,uSun),0.),6.)*.35+vec3(uFlash*.4);
 return mix(col,fc,clamp(f,0.,1.));
}
`;
const SKY_VS = `#version 300 es
precision highp float;uniform vec3 uRight,uUp,uFwd;uniform float uTanF,uAsp;out vec3 vR;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vec2 q=p*2.-1.;gl_Position=vec4(q,.9999,1.);vR=uFwd+uRight*q.x*uTanF*uAsp+uUp*q.y*uTanF;}`;
const SKY_FS = `
in vec3 vR;out vec4 o;uniform vec3 uPlanet;
void main(){
 vec3 d=normalize(vR);vec3 c=skyCol(d);
 float mu=dot(d,uSun);
 // stars + milky way
 if(uNight>.02){
  vec3 q=d*650.;vec3 ip=floor(q);vec3 fq=fract(q)-.5;float h=hash21(ip.xy+ip.z*17.3);float sr=length(fq);float s=step(.9955,h)*smoothstep(.42,.0,sr)*(.35+.65*hash21(ip.yz+3.1));
  vec3 q2=d*240.;vec3 ip2=floor(q2);vec3 f2=fract(q2)-.5;float h2=hash21(ip2.xz*1.7+ip2.y*9.1);s+=step(.9975,h2)*smoothstep(.4,.0,length(f2))*1.6;
  float band=exp(-pow(dot(d,normalize(vec3(.35,.75,.55))),2.)*16.);
  float mw=texture(uNoise,d.xz/(d.y+1.3)*.35+.2).g;
  vec3 st=vec3(s)*vec3(.9,.95,1.2)*2.2+vec3(.55,.6,.9)*band*(.05+.12*mw)*(.3+mw);
  c+=st*uNight*uNight*smoothstep(.0,.15,d.y)*(1.-uOvc);
 }
 // moon
 float mm=dot(d,uMoonD);
 if(mm>.9990){float k=smoothstep(.9990,.9994,mm);vec2 mp=vec2(dot(d-uMoonD*mm,normalize(cross(uMoonD,vec3(0,1,0)))),dot(d-uMoonD*mm,normalize(cross(normalize(cross(uMoonD,vec3(0,1,0))),uMoonD))))*600.;
  float cr=texture(uNoise,mp*.4+.5).g;vec3 mc=vec3(.9,.92,1.)*(.65+.35*cr)*1.6;c=mix(c,mc,k*(1.-uOvc*.9)*smoothstep(-.02,.05,d.y));}
 if(mm>.985)c+=vec3(.12,.16,.28)*pow(max(mm,0.),600.)*uNight;
 // planet (alien)
 if(uPlanet.z>0.){vec3 pd=normalize(vec3(uPlanet.x,.38,uPlanet.y));float pc=dot(d,pd);float rr=uPlanet.z;if(pc>cos(rr)){float k=smoothstep(cos(rr),cos(rr*.985),pc);vec3 ax=normalize(cross(pd,vec3(0,1,0)));vec3 ay=cross(ax,pd);vec2 pp=vec2(dot(d,ax),dot(d,ay))/sin(rr);float zz=sqrt(max(1.-dot(pp,pp),0.));vec3 nn=vec3(pp,zz);float lat=nn.y;float band=sin(lat*14.+texture(uNoise,pp*.4+.5).g*4.)*.5+.5;vec3 pcol=mix(vec3(.55,.3,.2),vec3(.9,.75,.55),band);float lit=clamp(dot(nn,normalize(vec3(.6,.4,.7)))*.9+.15,0.,1.);c=mix(c,pcol*lit*1.4,k);}
  // ring
  vec3 ax=normalize(cross(pd,vec3(0,1,0)));vec3 ay=cross(ax,pd);vec2 pp=vec2(dot(d,ax),dot(d,ay))/sin(rr);vec2 rp=vec2(pp.x,pp.y*3.2);float rd=length(rp);float ring=smoothstep(1.35,1.4,rd)*(1.-smoothstep(2.1,2.2,rd))*(.5+.5*sin(rd*60.))*step(0.,pc);if(!(pc>cos(rr)&&pp.y<0.))c=mix(c,vec3(.8,.7,.55)*1.2,ring*.45);}
 // sun disc
 float sd=smoothstep(.99968,.99985,mu);
 vec4 cl=clouds(d);
 vec3 sunc=uSunCol*sd*(14.)*step(0.,d.y+.02);
 c+=sunc*(1.-cl.a*.9);
 c=mix(c,cl.rgb,cl.a);
 // high thin cirrus
 if(d.y>.03){float tt=(7000.-uCam.y)/d.y;vec2 cp=uCam.xz+d.xz*tt;float ci=texture(uNoise,cp*vec2(.00006,.00022)+uTime*.0008).r;ci=smoothstep(.55,.9,ci)*.28*smoothstep(.03,.2,d.y)*(1.-uOvc);c=mix(c,uSunCol*.18+uAmb*.8,ci);}
 o=outc(c);
}`;
const TER_VS = `#version 300 es
precision highp float;in vec3 aP;in vec3 aN;uniform mat4 uVP;out vec3 vW;out vec3 vN;
void main(){vW=aP;vN=aN;gl_Position=uVP*vec4(aP,1.);}`;
const TER_FS = `
in vec3 vW;in vec3 vN;out vec4 o;
uniform vec3 uCLow,uCMid,uCHigh,uCRock,uCSand,uCSnow;uniform vec4 uCrater;uniform float uSnowLine,uHiS,uHiE,uStrata,uFields,uBump,uLava;
void main(){
 vec3 Ng=normalize(vN);vec2 xz=vW.xz;float dist=length(vW-uCam);
 float nL=texture(uNoise,xz*.0017).r,nM=texture(uNoise,xz*.0093).g,nF=texture(uNoise,xz*.071).b,nU=texture(uNoise,xz*.53).r,nV=texture(uNoise,xz*.37+.5).g;
 float slope=1.-Ng.y;
 float fade=1.-smoothstep(30.,170.,dist);
 vec3 bp=vec3(0.);
 {float e=.012;vec2 q=xz*.17;float a=texture(uNoise,q+vec2(e,0.)).b,b=texture(uNoise,q-vec2(e,0.)).b,c=texture(uNoise,q+vec2(0.,e)).b,d=texture(uNoise,q-vec2(0.,e)).b;bp+=vec3(b-a,0.,d-c)*1.5;}
 {float e=.012;vec2 q=xz*.95;float a=texture(uNoise,q+vec2(e,0.)).b,b=texture(uNoise,q-vec2(e,0.)).b,c=texture(uNoise,q+vec2(0.,e)).b,d=texture(uNoise,q-vec2(0.,e)).b;bp+=vec3(b-a,0.,d-c)*.7*fade;}
 vec3 N=normalize(Ng+bp*uBump*(.35+.65*fade));
 float h=vW.y;
 vec3 grass=mix(uCLow,uCMid,smoothstep(.3,.72,nM*.65+nL*.45));
 grass*=.9+.2*nF;grass*=.95+.1*nU;
 grass=mix(grass,grass*vec3(1.15,1.1,.7),smoothstep(.62,.8,nV)*.5);
 float st=sin(h*1.6+nM*6.+nF*1.2)*.5+.5;
 vec3 rock=uCRock*(.68+.6*nM)*(.9+.2*nU);
 rock=mix(rock,rock*vec3(1.22,.86,.74),st*clamp(uStrata,0.,1.)*.8)*(1.-.25*st*uStrata*.5);
 float rockAmt=smoothstep(.26+.08*uStrata,.52+.08*uStrata,slope+(nM-.5)*.14+(nF-.5)*.03);
 vec3 col=mix(grass,rock,rockAmt);
 // farmland patches
 if(uFields>0.){vec2 fc=floor(xz/58.+vec2(nL,nM)*1.3);float fh=hash21(fc);vec3 fcol=fh<.2?vec3(.62,.5,.14):fh<.4?vec3(.17,.34,.06):fh<.6?vec3(.34,.22,.1):fh<.8?vec3(.28,.42,.09):vec3(.5,.45,.12);vec2 dir=vec2(cos(fh*6.28),sin(fh*6.28));float rows=sin(dot(xz,dir)*(1.7+fh)+fh*10.)*.5+.5;fcol*=.8+.28*rows*(1.-smoothstep(40.,120.,dist));float fm=(1.-smoothstep(.03,.1,slope))*smoothstep(uWaterY+2.5,uWaterY+5.,h);col=mix(col,fcol*(.9+.2*nF),fm*.9);}
 col=mix(col,uCHigh*(.8+.4*nM),smoothstep(uHiS,uHiE,h+nM*22.)*(1.-rockAmt*.5));
 float sand=smoothstep(uWaterY+1.7+nM*1.3,uWaterY+.25,h)*(1.-rockAmt*.5);col=mix(col,uCSand*(.9+.2*nF),sand);
 float wetS=smoothstep(uWaterY+.9,uWaterY-.3,h);col*=mix(1.,.5,wetS);
 float sn=smoothstep(uSnowLine,uSnowLine+22.,h+nM*20.+(nF-.5)*8.);sn=max(sn,uSnowAmt);sn*=1.-smoothstep(.3,.62,slope+(nF-.5)*.1)*(1.-uSnowAmt*.45);
 col=mix(col,uCSnow*(.9+.12*nF),clamp(sn,0.,1.));
 col*=1.-uWet*.26*(1.-sn);
 // lighting
 vec4 sh4=texture(uSh,xz/uSize+.5);float shw=sh4.r,ao=sh4.g;
 float nl=max(dot(N,uSun),0.);
 vec3 sunL=uSunCol*nl*shw;
 vec3 hemi=mix(uGnd,uAmb,N.y*.5+.5)*(.35+.65*ao);
 vec3 V=normalize(uCam-vW);
 vec3 lit=col*(sunL+hemi);
 // snow / wet sheen
 vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);
 float sheen=clamp(uWet*.9+sn*.35,0.,1.);
 lit+=skyCol(vec3(R.x,max(R.y,.02),R.z))*(.03+.22*fr)*sheen*(.4+.6*shw);
 lit+=uSunCol*pow(max(dot(R,uSun),0.),24.)*sheen*.25*shw*nl;
 lit+=col*uSunCol*sn*.1*pow(1.-nl,2.)*shw;
 // lava
 if(uLava>0.){float rc=length(xz-uCrater.xy);float lv=smoothstep(uCrater.z,uCrater.z*.3,rc)*smoothstep(uCrater.w+8.,uCrater.w,h);float fl=texture(uNoise,xz*.05+uTime*.004).g;float crack=smoothstep(.035,.0,abs(nM-.5))*smoothstep(uCrater.w+55.,uCrater.w+5.,h)*.8;lit+=vec3(3.2,.85,.12)*(lv*(.7+fl)+crack*.6)*(.8+.4*sin(uTime*2.+fl*9.));}
 o=outc(fogApply(lit,vW));
}`;
const WAT_VS = `#version 300 es
precision highp float;in vec2 aP;uniform mat4 uVP;uniform vec3 uCam;uniform float uWaterY;out vec3 vW;
void main(){vec3 p=vec3(aP.x*5000.+uCam.x,uWaterY,aP.y*5000.+uCam.z);vW=p;gl_Position=uVP*vec4(p,1.);}`;
const WAT_FS = `
in vec3 vW;out vec4 o;uniform vec3 uWDeep,uWShal;uniform float uWK,uWave,uIce;
vec3 waveN(vec2 p,float t,float amp){
 vec2 g=vec2(0.);
 const vec4 W1=vec4(.8,.6,.19,1.1),W2=vec4(-.5,.86,.31,1.3),W3=vec4(.95,-.3,.52,1.7),W4=vec4(-.2,-.98,.83,2.1);
 vec2 d;float f;
 d=W1.xy;f=dot(d,p)*W1.z+t*W1.w;g+=d*W1.z*cos(f)*.55;
 d=W2.xy;f=dot(d,p)*W2.z+t*W2.w;g+=d*W2.z*cos(f)*.38;
 d=W3.xy;f=dot(d,p)*W3.z+t*W3.w;g+=d*W3.z*cos(f)*.2;
 d=W4.xy;f=dot(d,p)*W4.z+t*W4.w;g+=d*W4.z*cos(f)*.12;
 vec2 q=p*.09+t*vec2(.013,.007);float a=texture(uNoise,q+vec2(.01,0.)).b-texture(uNoise,q-vec2(.01,0.)).b,b=texture(uNoise,q+vec2(0.,.01)).b-texture(uNoise,q-vec2(0.,.01)).b;g+=vec2(a,b)*3.2*(.4+amp);
 vec2 q2=p*.37-t*vec2(.02,.011);float a2=texture(uNoise,q2+vec2(.01,0.)).b-texture(uNoise,q2-vec2(.01,0.)).b,b2=texture(uNoise,q2+vec2(0.,.01)).b-texture(uNoise,q2-vec2(0.,.01)).b;g+=vec2(a2,b2)*1.4*(.3+amp);
 g*=amp;return normalize(vec3(-g.x,1.,-g.y));
}
void main(){
 vec3 V=uCam-vW;float dist=length(V);V/=dist;
 float amp=uWave*(1.-uIce);
 float dd=dist;vec3 n=waveN(vW.xz,uTime,amp*(1.-smoothstep(150.,900.,dd)*.8));
 n=normalize(mix(n,vec3(0,1,0),smoothstep(220.,1400.,dd)*.85));
 float hb=texture(uHt,vW.xz/uSize+.5).r;
 vec2 uvb=vW.xz/uSize+.5;if(uvb.x<0.||uvb.x>1.||uvb.y<0.||uvb.y>1.)hb=uWaterY-60.;
 float dpt=max(uWaterY-hb,0.);
 vec3 R=reflect(-V,n);R.y=abs(R.y)+.01;
 vec3 refl=skyCol(R);vec4 cl=clouds(normalize(R));refl=mix(refl,cl.rgb,cl.a*.85);
 float F=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);F=mix(F,.04+.5*pow(1.-clamp(V.y,0.,1.),4.),uIce*.6);
 vec3 ab=exp(-dpt*vec3(.5,.14,.09)*uWK*2.2);
 vec3 bed=mix(uWShal*.85,uWDeep,1.-ab.g);
 float lightK=(.25+.75*clamp(uSun.y*2.5,0.,1.));
 vec3 body=mix(uWDeep*(uAmb*1.2+uSunCol*.05)*1.8,uWShal*(uAmb*1.1+uSunCol*.18*lightK)*1.6,ab.g)*.9;
 body=mix(body,bed*(uAmb+uSunCol*.25*lightK)*1.2,ab.r*.45);
 float nA=texture(uNoise,vW.xz*.4+uTime*.02).b;
 // sss at wave crests
 body+=uWShal*uSunCol*.12*pow(max(dot(normalize(V+uSun*.6),n),0.)*0.,1.);
 vec3 col=mix(body,refl,F);
 float gl=pow(max(dot(reflect(-uSun,n),V),0.),700.)*1.;float gl2=pow(max(dot(reflect(-uSun,n),V),0.),90.)*.07;
 col+=uSunCol*(gl*60.+gl2)*(1.-uOvc*.9)*smoothstep(-.02,.06,uSun.y);
 // foam
 float fs=sin(dpt*5.-uTime*1.3+nA*5.)*.5+.5;
 float foam=smoothstep(1.7,0.05,dpt+(nA-.5)*.9)*(.45+.55*fs);
 float crest=smoothstep(.62,.95,texture(uNoise,vW.xz*.12+uTime*vec2(.02,.012)).g+amp*.12)*clamp(uWave-.55,0.,1.)*(1.-uIce);
 float fa=clamp(foam+crest*.55,0.,1.);
 vec3 foamC=vec3(.92,.95,.98)*(uAmb*.9+uSunCol*.35*lightK);
 col=mix(col,foamC,fa*(1.-uIce));
 if(uIce>0.){vec3 ic=mix(vec3(.55,.7,.8),vec3(.85,.93,1.),texture(uNoise,vW.xz*.08).g)*(uAmb*1.2+uSunCol*.35*lightK);col=mix(ic,refl,F*.7+.05);}
 float alpha=smoothstep(0.,.55,dpt)*(1.-fa*.3)+fa*.8;alpha=clamp(alpha,0.,1.);
 vec3 fogc=fogApply(col,vW);
 o=outc(fogc);o.a=alpha;
}`;
const VEG_VS = `#version 300 es
precision highp float;in vec3 aP;in vec3 aN;in vec3 aC;in vec4 aA;in vec4 iA;in vec4 iB;
uniform mat4 uVP;uniform float uTime,uWind;out vec3 vW;out vec3 vN;out vec3 vC;out vec4 vA;
void main(){
 float s=iA.w,c=cos(iB.x),sn=sin(iB.x);vec3 p=aP*s;
 float ph=uTime*1.7+iA.x*.11+iA.z*.13;
 float sw=aA.y*(sin(ph)+.5*sin(ph*2.3+1.7))*uWind*.15*s;
 p.x+=sw;p.z+=sw*.6*cos(ph*.8);
 vec3 pr=vec3(c*p.x+sn*p.z,p.y,-sn*p.x+c*p.z);
 vec3 nr=vec3(c*aN.x+sn*aN.z,aN.y,-sn*aN.x+c*aN.z);
 vec3 w=pr+iA.xyz;vW=w;vN=nr;vC=aC*iB.yzw;vA=aA;gl_Position=uVP*vec4(w,1.);
}`;
const VEG_FS = `
in vec3 vW;in vec3 vN;in vec3 vC;in vec4 vA;out vec4 o;
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 vec3 V=normalize(uCam-vW);
 float lv=texture(uNoise,vW.xz*1.9+vW.y*.9).r;
 if(vA.z>.5){float rim=1.-abs(dot(N,V));float nz=texture(uNoise,vW.xz*2.7+vW.y*2.3).g*.6+texture(uNoise,vW.xz*9.+vW.y*7.).b*.4;if(nz<rim*rim*.95-.02)discard;}
 float lv2=texture(uNoise,vW.xz*5.3+vW.y*3.1).b;vec3 alb=vC*(.62+.7*lv)*(.75+.5*lv2);alb*=1.-uWet*.18;
 float sh=texture(uSh,vW.xz/uSize+.5).b;
 float fol=vA.z;float wr=fol*.45;
 float nl=clamp((dot(N,uSun)+wr)/(1.+wr),0.,1.);
 vec3 sun=uSunCol*nl*sh;
 float tr=fol*pow(clamp(dot(-V,uSun),0.,1.),2.5)*sh*.6;
 sun+=uSunCol*tr*vec3(.85,1.,.35);
 vec3 amb=mix(uGnd,uAmb,N.y*.5+.5)*vA.x;
 vec3 col=alb*(sun+amb);
 col+=alb*vA.w*(1.6+uNight*3.5);
 col+=fol*uSunCol*pow(max(dot(reflect(-uSun,N),V),0.),14.)*.04*sh;
 float sn=uSnowAmt*smoothstep(.1,.7,N.y)*(.6+.4*lv);
 col=mix(col,vec3(.9,.93,1.)*(uAmb*1.1+uSunCol*(.25+.5*nl)*sh),clamp(sn,0.,.9));
 o=outc(fogApply(col,vW));
}`;
const PART_VS = `#version 300 es
precision highp float;in vec2 aQ;in vec3 iP;uniform mat4 uVP;uniform vec3 uCam;uniform float uTime,uKind,uBox,uWind;out vec2 vU;out float vA;out float vD;
void main(){
 float B=uBox;vec3 p=iP*2.*B;
 float spd=uKind<.5?22.:1.25;
 vec3 drift=uKind<.5?vec3(uWind*3.,0.,uWind*1.2):vec3(uWind*1.6+sin(uTime*.7+iP.x*40.)*.6,0.,uWind*.5+cos(uTime*.6+iP.z*40.)*.6);
 vec3 off=vec3(0.,-uTime*spd,0.)+drift*uTime;
 vec3 q=mod(p-uCam-off,2.*B)-B;
 vec3 wp=uCam+q;
 vec3 V=normalize(uCam-wp);float dist=length(uCam-wp);
 vec3 vel=normalize(vec3(drift.x*.1,-spd,drift.z*.1)+vec3(0.,0.,0.));
 vec3 pos;
 if(uKind<.5){
  vec3 side=normalize(cross(vel,V));float w=.009*max(1.,dist*.05);
  float len=.55+.5*iP.x;
  pos=wp+side*aQ.x*w+vel*aQ.y*len;
 } else {
  vec3 rt=normalize(cross(V,vec3(0,1,0)));vec3 up=cross(rt,V);float sz=.028+.03*iP.y;
  pos=wp+rt*aQ.x*sz+up*aQ.y*sz;
 }
 vU=aQ;vA=smoothstep(B,B*.7,length(q))*smoothstep(.5,3.,dist);vD=dist;
 gl_Position=uVP*vec4(pos,1.);
}`;
const PART_FS = `
in vec2 vU;in float vA;in float vD;out vec4 o;uniform float uKind;
void main(){
 float a=uKind<.5?(1.-abs(vU.x))*.2:smoothstep(1.,.2,length(vU))*.9;
 a*=vA;if(a<.003)discard;
 vec3 c=uKind<.5?uAmb*1.1+uSunCol*.12+vec3(.25):(uAmb*1.5+uSunCol*.4+vec3(.15));
 o=outc(c);o.a=a;
}`;
const STR_VS = `#version 300 es
precision highp float;in vec3 aP;in vec3 aN;in vec3 aC;in vec4 aA;uniform mat4 uVP;uniform mat4 uMod;out vec3 vW;out vec3 vN;out vec3 vC;out vec4 vA;out vec3 vL;
void main(){vec4 w=uMod*vec4(aP,1.);vW=w.xyz;vN=mat3(uMod)*aN;vC=aC;vA=aA;vL=aP;gl_Position=uVP*w;}`;
const STR_FS = `
in vec3 vW;in vec3 vN;in vec3 vC;in vec4 vA;in vec3 vL;out vec4 o;uniform float uFlick;
vec2 tuv(vec3 p,vec3 n){vec3 a=abs(n);if(a.y>.7)return p.xz;if(a.x>a.z)return vec2(p.z,p.y);return vec2(p.x,p.y);}
void main(){
 vec3 Ng=normalize(vN);if(!gl_FrontFacing)Ng=-Ng;
 vec3 V=normalize(uCam-vW);
 float mat=floor(vA.y+.5);vec3 alb=vC;vec3 N=Ng;float rough=.8;float emis=0.;vec3 ecol=vec3(0.);
 vec2 uv=tuv(vL,Ng);
 float n1=texture(uNoise,uv*.11+vL.y*.03).r,n2=texture(uNoise,uv*.9).b,n3=texture(uNoise,uv*.045).g;
 if(mat==1.){ // stone blocks
  float bh=.55+.25*vA.z;vec2 g=vec2(uv.x/(bh*2.1),uv.y/bh);float row=floor(g.y);g.x+=row*.5*1.37;vec2 cell=floor(g);vec2 f=fract(g);
  float hh=hash21(cell+vec2(row*.7,3.));float mort=smoothstep(.0,.06,f.x)*smoothstep(.0,.08,f.y)*smoothstep(1.,.94,f.x)*smoothstep(1.,.9,f.y);
  alb*=(.78+.4*hh)*(.82+.3*n1)*mix(.55,1.,mort);alb*=.9+.2*n2;
  float bmp=(mort-.5)*.5+(n2-.5)*.4;N=normalize(Ng+(vec3(-dFdx(bmp),0.,-dFdy(bmp)))*0.);
  rough=.9;
 } else if(mat==2.){ // wood planks
  float pl=floor(uv.x*2.2+uv.y*.0);float gr=texture(uNoise,vec2(uv.x*3.,uv.y*.13)).b;float ln=smoothstep(.02,.07,fract(uv.x*2.2))*smoothstep(1.,.95,fract(uv.x*2.2));
  alb*=(.65+.55*gr)*(.85+.3*hash11(pl))*mix(.5,1.,ln);
 } else if(mat==3.){ // windows / facade glass
  vec2 wc=vec2(uv.x/3.1,uv.y/3.6);vec2 cf=fract(wc),ci=floor(wc);float inWin=step(.18,cf.x)*step(cf.x,.82)*step(.2,cf.y)*step(cf.y,.84);
  float lit=step(.62,hash21(ci+floor(vL.xz*.1)))*uNight*1.;float flick=1.;
  vec3 gl=mix(vec3(.06,.1,.14),skyCol(reflect(-V,Ng))*.55,.55);
  vec3 wcol=mix(vec3(1.,.72,.36),vec3(.7,.85,1.),hash21(ci+7.));
  alb=mix(alb*(.8+.3*n1),gl,inWin);ecol=wcol*lit*inWin*2.2;rough=mix(.85,.12,inWin);
 } else if(mat==4.){ // plaster / sandstone
  alb*=(.82+.32*n1)*(.9+.2*n2);
 } else if(mat==5.){ // roof tiles
  vec2 g=vec2(uv.x*1.6,uv.y*1.5);float row=floor(g.y);g.x+=row*.5;vec2 f=fract(g);float tl=hash21(floor(g));alb*=(.78+.4*tl)*mix(.55,1.,smoothstep(0.,.18,f.y))*(.9+.2*n2);
 } else if(mat==6.){ // metal
  rough=.35;alb*=.85+.3*n2;
 } else if(mat==7.){ // fire / emissive
  float fl=.7+.3*sin(uTime*11.+vL.x*5.)*sin(uTime*7.3+vL.z*3.);ecol=vec3(3.,1.1,.25)*fl;alb*=.2;
 } else if(mat==8.){ // cloth sail
  alb*=.85+.2*n1;
 } else if(mat==9.){ // grass / earth platform
  alb*=(.8+.4*n1)*(.9+.2*n2);
 }
 float sh=texture(uSh,vW.xz/uSize+.5).b;
 float nl=max(dot(N,uSun),0.);
 vec3 sun=uSunCol*nl*sh;
 vec3 amb=mix(uGnd,uAmb,N.y*.5+.5)*(.35+.65*vA.x);
 vec3 col=alb*(sun+amb);
 vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);
 col+=skyCol(vec3(R.x,max(R.y,.02),R.z))*(.02+.2*fr)*(1.-rough);
 col+=uSunCol*pow(max(dot(R,uSun),0.),mix(8.,120.,1.-rough))*(1.-rough)*.35*sh;
 col+=ecol+alb*vA.w*(1.5+uNight*3.);
 float sn=uSnowAmt*smoothstep(.35,.85,N.y);col=mix(col,vec3(.9,.93,1.)*(uAmb+uSunCol*.4*nl*sh),clamp(sn,0.,.9));
 o=outc(fogApply(col,vW));
}`;
const FS_VS = `#version 300 es
precision highp float;out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const BRIGHT_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform float uThr;
void main(){vec3 c=texture(uTex,vU).rgb;float l=max(max(c.r,c.g),c.b);float k=max(l-uThr,0.)/max(l,1e-4);o=vec4(min(c*k,vec3(30.)),1.);}`;
const BLUR_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;
void main(){vec3 c=texture(uTex,vU).rgb*.2270270270;
 c+=(texture(uTex,vU+uDir*1.3846153846).rgb+texture(uTex,vU-uDir*1.3846153846).rgb)*.3162162162;
 c+=(texture(uTex,vU+uDir*3.2307692308).rgb+texture(uTex,vU-uDir*3.2307692308).rgb)*.0702702703;o=vec4(c,1.);}`;
const RAYS_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uSunUV;uniform float uAmt;
void main(){vec2 d=(uSunUV-vU)/28.*.92;vec2 p=vU;float w=1.;vec3 acc=vec3(0.);for(int i=0;i<28;i++){p+=d;acc+=texture(uTex,p).rgb*w;w*=.935;}o=vec4(acc/28.*uAmt,1.);}`;
const COMP_FS = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;
uniform sampler2D uScene,uB1,uB2,uRay;uniform float uExp,uB1k,uB2k,uVig,uGrain,uTime,uFade,uHdr,uSat;uniform vec3 uTint,uLift;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 vec2 uv=vU;vec2 cc=uv-.5;float ca=dot(cc,cc)*.0045;
 vec3 c;c.r=texture(uScene,uv+cc*ca).r;c.g=texture(uScene,uv).g;c.b=texture(uScene,uv-cc*ca).b;
 c+=texture(uB1,uv).rgb*uB1k+texture(uB2,uv).rgb*uB2k+texture(uRay,uv).rgb;
 c*=uExp;
 if(uHdr>.5)c=aces(c);
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);c*=uTint;c+=uLift*(1.-c);
 c*=1.-uVig*pow(dot(cc,cc)*2.2,1.2);
 c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*uGrain;
 c*=1.-uFade;
 o=vec4(c,1.);}`;

/* ───────── structures (procedural architecture) ───────── */
const hex = h => { const n = parseInt(h.replace("#", ""), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => Math.pow(v, 2.2)) };
const rot2 = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c] };
function fq(mb, a, b, c, d, col, mat, bv, em, ao) { const i = [a, b, c, d].map(p => mb.vert(p, col, ao == null ? 1 : ao, mat, bv || 0, em || 0)); mb.quad(i[0], i[1], i[2], i[3]) }
function frustum(mb, cx, y, cz, hb, ht, h, rotY, col, mat, bv, hbz, htz) { /* square (or rectangular) frustum */
  hbz = hbz == null ? hb : hbz; htz = htz == null ? ht : htz;
  const P = (sx, sz, top) => { const hx = top ? ht : hb, hz = top ? htz : hbz, r = rot2(sx * hx, sz * hz, rotY); return [cx + r[0], y + (top ? h : 0), cz + r[1]] };
  const b = [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)], t = [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
  for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; fq(mb, b[k], b[k2], t[k2], t[k], col, mat, bv, 0, .85) } fq(mb, t[0], t[1], t[2], t[3], col, mat, bv, 0, 1); fq(mb, b[3], b[2], b[1], b[0], col, mat, bv, 0, .6)
}
const box = (mb, cx, y, cz, w, h, d, rotY, col, mat, bv, em) => frustum(mb, cx, y, cz, w / 2, w / 2, h, rotY || 0, col, mat, bv, d / 2, d / 2);
function cyl(mb, cx, y, cz, r0, r1, h, seg, col, mat, bv, cap, em, ribs) { /* tapered cylinder, smooth sides + flat cap */
  const rg = [[], []]; for (let k = 0; k < 2; k++) for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, r = (k ? r1 : r0) * (1 + (ribs ? ribs * Math.cos(a * 16) : 0)); rg[k].push(mb.vert([cx + Math.cos(a) * r, y + k * h, cz + Math.sin(a) * r], col, k ? 1 : .8, mat, bv || 0, em || 0)) }
  for (let j = 0; j < seg; j++) mb.quad(rg[0][j], rg[0][j + 1], rg[1][j + 1], rg[1][j]);
  if (cap !== false && r1 > .01) { const c = mb.vert([cx, y + h, cz], col, 1, mat, bv || 0, em || 0), ring = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; ring.push(mb.vert([cx + Math.cos(a) * r1, y + h, cz + Math.sin(a) * r1], col, 1, mat, bv || 0, em || 0)) } for (let j = 0; j < seg; j++) mb.tri(c, ring[j + 1], ring[j]) }
}
function cone(mb, cx, y, cz, r, h, seg, col, mat, bv, col2) { const ap = mb.vert([cx, y + h, cz], col2 || col, 1, mat, bv || 0, 0), ring = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; ring.push(mb.vert([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], col, .8, mat, bv || 0, 0)) } for (let j = 0; j < seg; j++) mb.tri(ring[j], ring[j + 1], ap) }
function gable(mb, cx, y, cz, w, d, h, rise, rotY, wall, roof, wmat) { /* house: box + pitched roof (ridge along d) */
  box(mb, cx, y, cz, w, h, d, rotY, wall, wmat == null ? 4 : wmat, 0); const P = (x, yy, z) => { const r = rot2(x, z, rotY); return [cx + r[0], y + yy, cz + r[1]] }, ov = .5;
  const a = P(-w / 2 - ov, h, -d / 2 - ov), b = P(-w / 2 - ov, h, d / 2 + ov), c = P(0, h + rise, d / 2 + ov), e = P(0, h + rise, -d / 2 - ov), f = P(w / 2 + ov, h, -d / 2 - ov), g = P(w / 2 + ov, h, d / 2 + ov);
  fq(mb, a, b, c, e, roof, 5, 0, 0, 1); fq(mb, e, c, g, f, roof, 5, 0, 0, 1);
  mb.tri(mb.vert(P(-w / 2, h, -d / 2), wall, .9, 4, 0, 0), mb.vert(P(0, h + rise, -d / 2), wall, .9, 4, 0, 0), mb.vert(P(w / 2, h, -d / 2), wall, .9, 4, 0, 0)); mb.tri(mb.vert(P(-w / 2, h, d / 2), wall, .9, 4, 0, 0), mb.vert(P(w / 2, h, d / 2), wall, .9, 4, 0, 0), mb.vert(P(0, h + rise, d / 2), wall, .9, 4, 0, 0));
}
function lathe(mb, cx, y, cz, prof, seg, col, mat, bv, em) { const rows = prof.map(p => { const r = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; r.push(mb.vert([cx + Math.cos(a) * p[0], y + p[1], cz + Math.sin(a) * p[0]], col, .9, mat, bv || 0, em || 0)) } return r }); for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < seg; j++) mb.quad(rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]) }
function crenel(mb, x0, z0, x1, z1, y, n, col, w) { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(dz, dx); for (let i = 0; i < n; i += 2) { const t = (i + .5) / n; box(mb, x0 + dx * t, y, z0 + dz * t, L / n * .95, 1.6, w || 1.1, -a, col, 1, 0) } }
const stone = hex("#a39d92"), sand = hex("#c7a977"), marble = hex("#e5ddcc"), wood = hex("#6a4a2e"), roofR = hex("#8b3a2a"), roofB = hex("#3b4a63"), plaster = hex("#e6d9bf"), whiteW = hex("#eeeae0"), redS = hex("#b53a2c"), darkS = hex("#4c4741"), cloth = hex("#e9e0c8"), tan = hex("#b99a6b");

STRUCT.pyramid = {
  r: 78, h: 50, sh: .75, build(r, s) {
    const mb = new MB(), n = 36, H = 47, B = 34, col = sand.map(v => v * 1.05), dH = H / n;
    for (let i = 0; i < n; i++) { const hb = B * (1 - i / n) + .35, ht = B * (1 - (i + 1) / n) + .35; frustum(mb, 0, i * dH, 0, hb, ht + .38, dH + .02, 0, col.map(v => v * (.92 + .14 * r())), 1, r()) }
    for (let k = 0; k < 3; k++) { const sx = 52 + k * 17, sz = -48 + k * 24, b = 12 - k * 1.4; for (let i = 0; i < 9; i++) frustum(mb, sx, i * 1.35, sz, b * (1 - i / 9), b * (1 - (i + 1) / 9) + .1, 1.38, 0, col.map(v => v * .96), 1, r()) }
    for (let k = 0; k < 6; k++) box(mb, -50 + k * 3, 0, -56 + (k % 2) * 8, 9, 3.2, 14, .1, col.map(v => v * .9), 1, r());
    box(mb, 0, 0, B + 14, 5, 4, 18, 0, col, 1, .3); /* causeway */ for (let k = 0; k < 8; k++) box(mb, -20 + k * 5.4, 0, B + 44, 1.4, 5, 1.4, 0, col, 1, 0);
    return mb
  }
};
STRUCT.temple = {
  r: 38, h: 17, sh: .6, build(r, s) {
    const mb = new MB(), m = marble, W = 26, D = 15; for (let i = 0; i < 3; i++) box(mb, 0, i * .45, 0, W + 4 - i * 1.2, .46, D + 4 - i * 1.2, 0, m, 1, r());
    for (let i = 0; i < 7; i++)for (const sz of [-1, 1]) { cyl(mb, -W / 2 + .8 + i * (W - 1.6) / 6, 1.4, sz * (D / 2 - .5), .62, .5, 8.3, 14, m, 1, .5, true, 0, .04); box(mb, -W / 2 + .8 + i * (W - 1.6) / 6, 9.5, sz * (D / 2 - .5), 1.5, .5, 1.5, 0, m, 1, 0) }
    for (let i = 1; i < 4; i++)for (const sx of [-1, 1]) { cyl(mb, sx * (W / 2 - .8), 1.4, -D / 2 + .5 + i * (D - 1) / 4, .62, .5, 8.3, 14, m, 1, .5, true, 0, .04) }
    box(mb, 0, 1.4, 0, W - 4, 8.2, D - 4, 0, hex("#d8cfba"), 1, .2); box(mb, 0, 9.9, 0, W + .8, 1.4, D + .8, 0, m, 1, .4);
    const P = (x, y, z) => [x, y, z], hh = 3.6, y0 = 11.3; fq(mb, P(-W / 2 - .6, y0, -D / 2 - .6), P(W / 2 + .6, y0, -D / 2 - .6), P(W / 2 + .6, y0 + .01, -D / 2 - .6), P(-W / 2 - .6, y0 + .01, -D / 2 - .6), m, 1, 0, 0, 1);
    for (const sz of [-1, 1]) { const z = sz * (D / 2 + .6); const a = mb.vert([-W / 2 - .6, y0, z], m, 1, 1, .5, 0), b = mb.vert([W / 2 + .6, y0, z], m, 1, 1, .5, 0), c = mb.vert([0, y0 + hh, z], m, 1, 1, .5, 0); mb.tri(a, b, c); mb.tri(a, c, b) }
    fq(mb, [-W / 2 - .6, y0, -D / 2 - .6], [-W / 2 - .6, y0, D / 2 + .6], [0, y0 + hh, D / 2 + .6], [0, y0 + hh, -D / 2 - .6], hex("#b3623f"), 5, 0, 0, 1); fq(mb, [0, y0 + hh, -D / 2 - .6], [0, y0 + hh, D / 2 + .6], [W / 2 + .6, y0, D / 2 + .6], [W / 2 + .6, y0, -D / 2 - .6], hex("#b3623f"), 5, 0, 0, 1);
    return mb
  }
};
STRUCT.castle = {
  r: 52, h: 32, sh: .7, build(r, s) {
    const mb = new MB(), S = 34, hw = 11, wc = stone, tw = (x, z, R, H) => { cyl(mb, x, 0, z, R, R * .95, H, 18, wc.map(v => v * (.92 + .1 * r())), 1, 0, true); cyl(mb, x, H, z, R * 1.12, R * 1.12, 1.6, 18, wc, 1, 0, true); cone(mb, x, H + 1.6, z, R * 1.2, R * 2.1, 16, roofB, 5, 0) };
    const walls = [[-S, -S, S, -S], [S, -S, S, S], [S, S, -S, S], [-S, S, -S, -S]];
    walls.forEach((w, i) => { const dx = w[2] - w[0], dz = w[3] - w[1], L = Math.hypot(dx, dz), a = Math.atan2(dz, dx), mx = (w[0] + w[2]) / 2, mz = (w[1] + w[3]) / 2; box(mb, mx, 0, mz, L, hw, 3.2, -a, wc, 1, .2); crenel(mb, w[0], w[1], w[2], w[3], hw, 18, wc, 1.4) });
    tw(-S, -S, 6, 21); tw(S, -S, 6, 21); tw(S, S, 6, 21); tw(-S, S, 6, 21);
    box(mb, -8, 0, S, 10, 18, 9, 0, wc, 1, .1); box(mb, 8, 0, S, 10, 18, 9, 0, wc, 1, .1); box(mb, 0, 11, S, 8, 7, 9, 0, wc, 1, 0); fq(mb, [-4, 0, S + 4.6], [4, 0, S + 4.6], [4, 8, S + 4.6], [-4, 8, S + 4.6], hex("#2d2218"), 2, 0, 0, .6); crenel(mb, -13, S + 4.6, 13, S + 4.6, 18, 12, wc, 1.2);
    box(mb, 0, 0, -8, 20, 30, 20, .1, wc.map(v => v * 1.05), 1, .3); crenel(mb, -10, -8 + 10, 10, -8 + 10, 30, 10, wc, 1.3); crenel(mb, -10, -8 - 10, 10, -8 - 10, 30, 10, wc, 1.3); tw(-10, -18, 3.4, 33); tw(10, -18, 3.4, 33); tw(-10, 2, 3.4, 33); tw(10, 2, 3.4, 33);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; gable(mb, Math.cos(a) * 19 + 0, 0, 14 + Math.sin(a) * 6, 7, 10, 5.5, 3, r() * .3, plaster, roofR) }
    box(mb, 0, 33, -8, .35, 8, .35, 0, wood, 2, 0); fq(mb, [0, 40, -8], [5, 38.5, -8], [5, 36, -8], [0, 36.5, -8], redS, 8, 0, 0, 1);
    for (let k = 0; k < 4; k++) { const sx = k < 2 ? -1 : 1, z = k % 2 ? -1 : 1; for (let i = 0; i < 3; i++) box(mb, sx * 12 + i * .2, 0, z * 22 + i * .2, 3 - i * .5, .5 + i * .5, 3 - i * .5, 0, hex("#5a6a40"), 9, 0) }
    return mb
  }
};
function houseLot(mb, r, x, z, rot, big) { const w = (big ? 9 : 5.5) + r() * 2.5, d = (big ? 11 : 7) + r() * 3, h = (big ? 5.5 : 3.4) + r() * 1.2; gable(mb, x, 0, z, w, d, h, w * .42 + 1, rot, [plaster, hex("#d9c3a0"), hex("#cdbb94"), whiteW][r() * 4 | 0], r() < .6 ? roofR : roofB); const c = rot2(w * .28, d * .22, rot); box(mb, x + c[0], h, z + c[1], .9, 2.8, .9, rot, darkS, 1, 0); const dr = rot2(0, d / 2 + .06, rot); fq(mb, [x + dr[0] - .6, .02, z + dr[1]], [x + dr[0] + .6, .02, z + dr[1]], [x + dr[0] + .6, 2.1, z + dr[1]], [x + dr[0] - .6, 2.1, z + dr[1]], wood, 2, 0, 0, .8) }
STRUCT.village = {
  r: 46, h: 14, sh: .5, build(r, s) {
    const mb = new MB(); cyl(mb, 0, 0, 0, 2.2, 2.2, .9, 14, stone, 1, 0, true); cyl(mb, 0, .9, 0, 1.9, 1.9, .2, 14, hex("#1a3a4a"), 6, 0, true);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * .2, rr = 17 + r() * 10; houseLot(mb, r, Math.cos(a) * rr, Math.sin(a) * rr, a + PI / 2 + jit(r, .2), r() < .25) }
    box(mb, 0, 0, -26, 10, 7, 14, 0, whiteW, 4, 0); gable(mb, 0, 0, -26, 10, 14, 7, 3.5, 0, whiteW, roofR); box(mb, 0, 0, -37, 5, 15, 5, 0, whiteW, 4, 0); cone(mb, 0, 15, -37, 4, 7, 4, roofB, 5, 0); box(mb, 0, 22, -37, .3, 2.6, .3, 0, hex("#d4b24a"), 6, 0); box(mb, 0, 23.2, -37, 1.4, .3, .3, 0, hex("#d4b24a"), 6, 0);
    for (let k = 0; k < 14; k++) { const a = r() * TAU, rr = 36 + r() * 8; box(mb, Math.cos(a) * rr, 0, Math.sin(a) * rr, 8 + r() * 4, 1.1, .25, a, wood, 2, 0) }
    for (let k = 0; k < 4; k++) { const a = 1 + k * .5, rr = 29 + k * 2; box(mb, Math.cos(a) * rr, 0, Math.sin(a) * rr, 6, .6, 4, a, hex("#d9b64a"), 9, 0) }
    return mb
  }
};
STRUCT.windmill = {
  r: 14, h: 22, sh: .35, build(r, s) {
    const mb = new MB(); cyl(mb, 0, 0, 0, 4.6, 3.1, 14, 16, hex("#d9cfb8"), 4, 0, true); cone(mb, 0, 14, 0, 3.9, 4.2, 16, hex("#6a4a2e"), 5, 0);
    box(mb, 0, 0, 4.1, 1.5, 2.6, .3, 0, wood, 2, 0); const bl = new MB(); for (let k = 0; k < 4; k++) { const a = k * PI / 2; const P = (x, y) => { const rr = rot2(x, y, a); return [rr[0], rr[1], 0] }; fq(bl, P(.5, 1), P(.5, 9.8), P(-.1, 9.8), P(-.1, 1), wood, 2, 0, 0, 1); for (let q = 0; q < 4; q++) fq(bl, P(.45, 2.4 + q * 1.9), P(2.7, 2.4 + q * 1.9), P(2.7, 3.9 + q * 1.9), P(.45, 3.9 + q * 1.9), cloth, 8, 0, 0, 1) }
    mb.extras = [{ mb: bl, pivot: [0, 13.4, 5.2], axis: "z", speed: .5 }]; return mb
  }
};
STRUCT.lighthouse = {
  r: 16, h: 38, sh: .3, hill: true, build(r, s) {
    const mb = new MB(); box(mb, 0, 0, 0, 11, 4, 11, 0, stone, 1, .2); cyl(mb, 0, 0, 0, 5, 3.6, 4, 20, stone, 1, 0, true);
    for (let i = 0; i < 6; i++) cyl(mb, 0, 4 + i * 4.2, 0, 3.6 - i * .26, 3.6 - (i + 1) * .26, 4.2, 20, i % 2 ? redS : whiteW, 4, 0, i === 5 ? true : false);
    cyl(mb, 0, 29.2, 0, 4.6, 4.6, .6, 20, darkS, 6, 0, true); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; box(mb, Math.cos(a) * 4.4, 29.8, Math.sin(a) * 4.4, .15, 1.1, .15, 0, darkS, 6, 0) }
    cyl(mb, 0, 29.8, 0, 2.5, 2.5, 3.8, 16, hex("#fff1c0"), 7, 0, true, 1); cone(mb, 0, 33.7, 0, 3.2, 2.7, 16, redS, 5, 0); box(mb, 0, 36.4, 0, .2, 2.2, .2, 0, darkS, 6, 0); return mb
  }
};
STRUCT.ruins = {
  r: 28, h: 12, sh: .4, build(r, s) {
    const mb = new MB(), m = tan.map(v => v * 1.1); for (let i = 0; i < 3; i++) box(mb, 0, i * .4, 0, 34 - i * 2, .42, 22 - i * 2, 0, m, 1, r());
    for (let i = 0; i < 12; i++) { const x = -14 + (i % 6) * 5.6, z = i < 6 ? -7 : 7, h = r() < .3 ? 1 + r() * 2 : 4 + r() * 5; cyl(mb, x, 1.2, z, .62, .52, h, 12, m, 1, .5, true, 0, .04); if (r() < .4) cyl(mb, x + 1.5 + r() * 2, 1.2, z + jit(r, 2), .6, .6, .9, 10, m, 1, .5, true) }
    for (let k = 0; k < 7; k++) box(mb, jit(r, 14), 1.2, jit(r, 8), 2 + r() * 3, .8 + r() * 2.2, 1.2 + r() * 2, r() * 3, m.map(v => v * (.8 + .3 * r())), 1, r());
    box(mb, -4, 1.2, -10.4, 10, 5, 1.1, 0, m, 1, .3); box(mb, 9, 1.2, -10.4, 5, 3, 1.1, 0, m, 1, .3);
    cyl(mb, 12, 1.2, 4, .6, .6, 5, 10, m, 1, .5, true); box(mb, 12, 6, 4, 3.2, .7, 1.5, .2, m, 1, .5); return mb
  }
};
STRUCT.city = {
  r: 96, h: 150, sh: .8, build(r, s) {
    const mb = new MB(), nB = 7, pitch = 25; const glass = [hex("#5b6f82"), hex("#7e8b97"), hex("#4d5c6b"), hex("#8a8f93"), hex("#a39b8d")];
    box(mb, 0, -.05, 0, nB * pitch + 14, .3, nB * pitch + 14, 0, hex("#2b2c2f"), 6, 0);
    for (let i = 0; i < nB; i++)for (let j = 0; j < nB; j++) { const x = (i - (nB - 1) / 2) * pitch, z = (j - (nB - 1) / 2) * pitch, dc = Math.hypot(i - 3, j - 3); if (r() < .06) { cyl(mb, x, 0, z, 7, 7, .6, 14, hex("#35552a"), 9, 0, true); continue }
      const H = Math.max(14, (150 - dc * 30) * (.35 + .75 * r()) + 10 * r()), w = 14 + r() * 4, d = 14 + r() * 4, c = glass[r() * glass.length | 0], tiers = H > 80 ? 3 : H > 40 ? 2 : 1; let y = 0, ww = w, dd = d;
      for (let t = 0; t < tiers; t++) { const hh = t === tiers - 1 ? H - y : H * (.5 - t * .12); box(mb, x, y, z, ww, hh, dd, 0, c, 3, 0); y += hh; ww *= .72; dd *= .72 }
      box(mb, x, y, z, 3, 1.2, 3, 0, darkS, 6, 0); if (H > 70) box(mb, x, y + 1.2, z, .35, H * .08, .35, 0, darkS, 6, 0) }
    return mb
  }
};
STRUCT.ship = {
  r: 22, h: 30, sh: .3, water: true, noflat: true, build(r, s) {
    const mb = new MB(), L = 26, rows = []; const hullC = hex("#4a3320"), deck = hex("#8d6a41");
    const sec = (x) => { const t = x / (L / 2), w = 4.6 * Math.pow(Math.max(0, 1 - t * t), .55) + .25, bow = x > 0 ? 1 + 2.6 * Math.pow(t, 3) : 1; return { w, y: bow } };
    const N = 16; for (let i = 0; i <= N; i++) { const x = -L / 2 + L * i / N, s2 = sec(x), ring = []; for (let k = 0; k <= 6; k++) { const a = k / 6 * PI, yy = -2.2 * Math.sin(a) * (1 - Math.pow(Math.abs(x) / (L / 2), 4) * .5), xx = s2.w * Math.cos(a); ring.push(mb.vert([x, yy + 1.6 * s2.y * 0 + (x > 0 ? 3.4 * Math.pow(x / (L / 2), 2.5) : 2.2 * Math.pow(-x / (L / 2), 3)), xx], hullC, .75, 2, 0, 0)) } rows.push(ring) }
    for (let i = 0; i < N; i++)for (let k = 0; k < 6; k++) mb.quad(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]);
    box(mb, 0, 0, 0, L * .82, .25, 7.6, 0, deck, 2, 0); box(mb, -L * .36, 0, 0, 7, 3.2, 7.4, 0, hullC, 2, 0); box(mb, -L * .36, 3.2, 0, 7.4, .3, 7.8, 0, deck, 2, 0);
    for (const mx of [-8, 0, 7.5]) { cyl(mb, mx, 0, 0, .36, .26, 24 - Math.abs(mx) * .3, 10, wood, 2, 0, true); for (let q = 0; q < 2; q++) { const yy = 5 + q * 9, wd = 8.5 - q * 2.4; box(mb, mx, yy, 0, .3, .3, wd + 2, 0, wood, 2, 0); fq(mb, [mx + .15, yy, -wd / 2], [mx + .15 + .9, yy - .1, wd / 2 * 0 - 0 + 0], [mx + .15 + .9, yy - 6.2 + q * 1.2, 0], [mx + .15, yy - 6.4 + q * 1.2, -wd / 2], cloth, 8, 0, 0, 1); fq(mb, [mx + .15, yy, wd / 2], [mx + .15 + .9, yy - .1, 0], [mx + .15 + .9, yy - 6.2 + q * 1.2, 0], [mx + .15, yy - 6.4 + q * 1.2, wd / 2], cloth, 8, 0, 0, 1) } }
    box(mb, L / 2 + 1, 2.2, 0, 8, .22, .22, 0, wood, 2, 0); return mb
  }
};
STRUCT.hut = {
  r: 10, h: 7, sh: .4, build(r, s) { const mb = new MB(); cyl(mb, 0, 0, 0, 3.4, 3.4, 2.5, 16, hex("#a98b66"), 4, 0, false); cone(mb, 0, 2.5, 0, 4.6, 3.6, 16, hex("#b79b57"), 8, 0); box(mb, 0, 0, 3.35, 1.3, 2, .2, 0, wood, 2, 0); cone(mb, 7, 0, 3, 1.1, .6, 8, hex("#2a1d12"), 2, 0); cone(mb, 7, .2, 3, .55, 1.1, 8, hex("#ff9a2a"), 7, 0); return mb }
};
STRUCT.camp = {
  r: 12, h: 5, sh: .4, build(r, s) { const mb = new MB(); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .4, x = Math.cos(a) * 6, z = Math.sin(a) * 6; cone(mb, x, 0, z, 2.6, 3, 4, [hex("#a5472f"), hex("#d3b67a"), hex("#4a6a52")][k], 8, 0) } cone(mb, 0, 0, 0, 1.1, .55, 8, hex("#2a1d12"), 2, 0); cone(mb, 0, .1, 0, .55, 1.3, 7, hex("#ff9a2a"), 7, 0); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; cyl(mb, Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7, .35, .35, .6, 6, stone, 1, 0, true) } return mb }
};
STRUCT.obelisk = {
  r: 14, h: 26, sh: .25, build(r, s) { const mb = new MB(); box(mb, 0, 0, 0, 9, 1.2, 9, 0, sand, 1, 0); box(mb, 0, 1.2, 0, 7, 1, 7, 0, sand, 1, 0); frustum(mb, 0, 2.2, 0, 2.2, 1.35, 19, 0, hex("#c7b08a"), 1, .2); cone(mb, 0, 21.2, 0, 1.45, 2.3, 4, hex("#e8c46a"), 6, 0); return mb }
};
STRUCT.tower = {
  r: 14, h: 30, sh: .3, build(r, s) { const mb = new MB(); cyl(mb, 0, 0, 0, 5.4, 4.2, 22, 16, stone, 1, 0, true); cyl(mb, 0, 22, 0, 5.8, 5.8, 1.4, 16, stone, 1, 0, true); cone(mb, 0, 23.4, 0, 6.2, 8, 16, roofB, 5, 0); box(mb, 0, 0, 5, 2, 3, .4, 0, wood, 2, 0); return mb }
};
STRUCT.dock = {
  r: 26, h: 8, sh: .3, noflat: false, build(r, s) { const mb = new MB(); box(mb, 0, 1.2, 0, 4, .4, 34, 0, wood, 2, 0); for (let i = 0; i < 9; i++)for (const sx of [-1.8, 1.8]) box(mb, sx, -2, -15 + i * 3.8, .4, 3.6, .4, 0, wood, 2, 0); for (let k = 0; k < 3; k++) box(mb, 4.5, 1.2, -8 + k * 8, 5, .3, 1.6, 0, wood, 2, 0); gable(mb, -8, 0, 0, 6, 8, 3, 2, .3, hex("#8a6a45"), roofB); return mb }
};
for (const k in STRUCT) STRUCT[k].build0 = STRUCT[k].build;
const STRUCT_ALIAS = { pyramids: "pyramid", egypt: "pyramid", greek: "temple", parthenon: "temple", acropolis: "temple", fort: "castle", palace: "castle", medieval: "castle", town: "village", houses: "village", farm: "village", mill: "windmill", beacon: "lighthouse", columns: "ruins", ruin: "ruins", skyscrapers: "city", downtown: "city", metropolis: "city", skyline: "city", manhattan: "city", boat: "ship", galleon: "ship", sailboat: "ship", ships: "ship", cabin: "hut", tent: "camp", campfire: "camp", bonfire: "camp", watchtower: "tower", pier: "dock", harbor: "dock", harbour: "dock" };
const normType = t => { t = String(t || "").toLowerCase().trim(); return STRUCT[t] ? t : (STRUCT_ALIAS[t] || null) };

/* ───────── renderer ───────── */
function create(wrap, cfg0, opts) {
  opts = opts || {};
  const cfg = Object.assign({ biome: "island", seed: 7, time: 16.8, weather: "clear", trees: 1, structures: [], mode: "explore" }, cfg0 || {});
  cfg.biome = BIOMES[cfg.biome] ? cfg.biome : (BIOME_ALIAS[String(cfg.biome).toLowerCase()] || "island");
  const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none"; cv.tabIndex = 0; wrap.appendChild(cv);
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.keep, depth: false, stencil: false });
  if (!gl) { cv.remove(); return null }
  const extF = gl.getExtension("EXT_color_buffer_float"), extH = gl.getExtension("EXT_color_buffer_half_float");
  let HDR = !!(extF || extH);
  const W = { cfg, destroyed: false, onframe: null, cam: { x: 0, y: 40, z: 120, yaw: 0, pitch: -.1, fov: 1.0 }, mode: cfg.mode, walk: false, time: cfg.time, weather: cfg.weather, fade: 1, ready: false };
  /* ---- gl helpers ---- */
  function sh(t, src) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const m = gl.getShaderInfoLog(s) + "\n" + src.split("\n").map((l, i) => (i + 1) + ": " + l).join("\n"); throw new Error(m) } return s }
  function prog(vs, fs, attrs, hdr) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    (attrs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return { p, u }
  }
  const mk = (vs, body, attrs) => prog(vs, COMMON(HDR) + body, attrs);
  let P = null;
  function build() {
    P = {
      sky: prog(SKY_VS, COMMON(HDR) + SKY_FS, []),
      ter: prog(TER_VS, COMMON(HDR) + TER_FS, ["aP", "aN"]),
      wat: prog(WAT_VS, COMMON(HDR) + WAT_FS, ["aP"]),
      veg: prog(VEG_VS, COMMON(HDR) + VEG_FS, ["aP", "aN", "aC", "aA", "iA", "iB"]),
      str: prog(STR_VS, COMMON(HDR) + STR_FS, ["aP", "aN", "aC", "aA"]),
      par: prog(PART_VS, COMMON(HDR) + PART_FS, ["aQ", "iP"]),
      bright: prog(FS_VS, BRIGHT_FS, []), blur: prog(FS_VS, BLUR_FS, []), rays: prog(FS_VS, RAYS_FS, []), comp: prog(FS_VS, COMP_FS, [])
    }
  }
  build();
  function tex2d(w, h, ifmt, fmt, type, data, filt, wrapm, mip) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : (filt || gl.LINEAR)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapm || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapm || gl.CLAMP_TO_EDGE); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t
  }
  const NS = 256, noiseTex = tex2d(NS, NS, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, noiseTexData(NS), gl.LINEAR, gl.REPEAT, true);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic"); if (aniso) { gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4) }
  let shTex = null, htTex = null; const SHN = 320, shData = new Uint8Array(SHN * SHN * 4);
  /* ---- world data + GPU buffers ---- */
  let WD = null, terVAO = null, terN = 0, watVAO = null, vegSets = [], strSets = [], parVAO = null, parBuf = null, quadBuf = null;
  const U = {}; /* uniform bag */
  function setU(pr) { const u = pr.u; for (const k in U) { const l = u[k]; if (l == null) continue; const v = U[k]; if (typeof v === "number") gl.uniform1f(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v) } if (u.uNoise) gl.uniform1i(u.uNoise, 0); if (u.uSh) gl.uniform1i(u.uSh, 1); if (u.uHt) gl.uniform1i(u.uHt, 2) }
  function bindTex() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, htTex); gl.activeTexture(gl.TEXTURE0) }

  let GPU = [];
  const cb = () => { const b = gl.createBuffer(); GPU.push(b); return b }, cva = () => { const v = gl.createVertexArray(); GPU.push(v); return v };
  function freeScene() { GPU.forEach(o => { try { if (o instanceof WebGLBuffer) gl.deleteBuffer(o); else gl.deleteVertexArray(o) } catch (e) { } }); GPU = []; if (htTex) { gl.deleteTexture(htTex); htTex = null } }
  function vaoFromMB(mb, kind) {
    const pk = mb.pack(), vao = cva(); gl.bindVertexArray(vao);
    const vb = cb(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, pk.v, gl.STATIC_DRAW);
    const ib = cb(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pk.i, gl.STATIC_DRAW);
    const st = 13 * 4; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, st, 24); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, st, 36);
    let ib2 = null; if (kind === "inst") { ib2 = cb(); gl.bindBuffer(gl.ARRAY_BUFFER, ib2); gl.bufferData(gl.ARRAY_BUFFER, 8 * 4 * 3000, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(4, 1); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(5, 1) }
    gl.bindVertexArray(null); return { vao, n: pk.i.length, inst: ib2, cap: 3000 }
  }
  function freeSets() { }

  /* ---- shadow / AO bake ---- */
  function bakeShadow(fast) {
    if (!WD) return; const hAt = WD.hAt, L = U.uSun, hl = Math.hypot(L[0], L[2]) || 1e-4, dx = L[0] / hl, dz = L[2] / hl, tanE = Math.max(L[1] / hl, .02), out = shData, aoR = [5, 13, 30], st = fast ? 2 : 1;
    const calc = (i, j) => {
      const x = -SIZE / 2 + (i + .5) * SIZE / SHN, z = -SIZE / 2 + (j + .5) * SIZE / SHN, H = hAt(x, z); let mo = 0;
      for (let d = 2.5; d < 190; d *= 1.085) { const o = hAt(x + dx * d, z + dz * d) - (H + d * tanE); if (o > mo) mo = o }
      const k = (j * SHN + i) * 4; out[k] = out[k + 2] = (1 - sstep(0, 3.2, mo)) * 255; out[k + 3] = 255;
      if (!fast || !W.aoDone) { let ao = 0; for (let a = 0; a < 6; a++) { const an = a / 6 * TAU, cx = Math.cos(an), sz = Math.sin(an); for (let q = 0; q < 3; q++) { const r = aoR[q]; ao += Math.max(0, hAt(x + cx * r, z + sz * r) - H - r * .3) / (r * .9) } } out[k + 1] = clamp(1 - ao / 14, 0, 1) * 255 }
    };
    for (let j = 0; j < SHN; j += st) for (let i = 0; i < SHN; i += st) calc(i, j);
    if (st > 1) for (let j = 0; j < SHN; j++) for (let i = 0; i < SHN; i++) if ((i % st) || (j % st)) { const a = (j * SHN + i) * 4, b = ((j - j % st) * SHN + (i - i % st)) * 4; out[a] = out[b]; out[a + 2] = out[b + 2]; if (!W.aoDone) out[a + 1] = out[b + 1]; out[a + 3] = 255 }
    if (!fast) W.aoDone = true;
    /* stamp tree + structure shadows into R (not B) */
    if (L[1] > .04) {
      const stamp = (x, z, rad, dark) => { const cx = ((x / SIZE + .5) * SHN) | 0, cz = ((z / SIZE + .5) * SHN) | 0, rr = Math.max(1, Math.ceil(rad / (SIZE / SHN))); for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) { const X = cx + i, Z = cz + j; if (X < 0 || Z < 0 || X >= SHN || Z >= SHN) continue; const d = Math.hypot(i, j) / rr; if (d > 1) continue; const k = (Z * SHN + X) * 4, v = 255 * (1 - dark * (1 - d * d)); if (out[k] > v) out[k] = v } };
      Object.keys(WD.trees).forEach(t => { if (t === "bush") return; const ht = t === "pine" ? 14 : t === "palm" ? 9 : t === "cactus" ? 5 : 10, cr = t === "pine" ? 2.6 : t === "palm" ? 3 : 4; WD.trees[t].forEach(tr => { const len = Math.min(ht * tr.s / tanE, ht * tr.s * 5); for (let q = .25; q <= 1; q += .25) stamp(tr.x - dx * len * q, tr.z - dz * len * q, cr * tr.s * (1 - .25 * q), .62 * (1 - .35 * q)) }) });
      WD.structs.forEach(s => { const T = STRUCT[s.type], ht = (T.h || 10) * s.scale, len = Math.min(ht / tanE, ht * 5); for (let q = 0; q <= 1; q += .125) stamp(s.x - dx * len * q, s.z - dz * len * q, s.r * (T.sh || .5) * (1 - .2 * q), .7) })
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SHN, SHN, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.activeTexture(gl.TEXTURE0)
  }

  /* ---- build terrain & scene objects ---- */
  function buildWorld() {
    freeScene(); WD = genWorld(cfg); const hf = WD.hf, B = WD.B;
    /* terrain mesh */
    const V = new Float32Array(GN * GN * 6), cell = CELL;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
      const k = j * GN + i, h = hf[k], hl = hf[j * GN + Math.max(i - 1, 0)], hr = hf[j * GN + Math.min(i + 1, GN - 1)], hd = hf[Math.max(j - 1, 0) * GN + i], hu = hf[Math.min(j + 1, GN - 1) * GN + i];
      let nx = hl - hr, nz = hd - hu, ny = 2 * cell, l = Math.hypot(nx, ny, nz); V.set([-SIZE / 2 + i * cell, h, -SIZE / 2 + j * cell, nx / l, ny / l, nz / l], k * 6)
    }
    const I = new Uint32Array((GN - 1) * (GN - 1) * 6); let q = 0; for (let j = 0; j < GN - 1; j++) for (let i = 0; i < GN - 1; i++) { const a = j * GN + i, b = a + 1, c = a + GN, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d }
    terVAO = cva(); gl.bindVertexArray(terVAO); const vb = cb(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); const ib = cb(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindVertexArray(null); terN = I.length;
    /* height texture (R16F / R32F) */
    htTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, htTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GN, GN, 0, gl.RED, gl.FLOAT, hf);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (!shTex) { shTex = tex2d(SHN, SHN, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, shData, gl.LINEAR, gl.CLAMP_TO_EDGE) }
    /* water quad */
    if (!watVAO) { watVAO = gl.createVertexArray(); gl.bindVertexArray(watVAO); const wb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null) }
    /* vegetation */
    const lib = buildTreeMeshes(cfg.seed * 3 + 5, WD.N); vegSets = [];
    const mkSet = (key, list, maxFar) => { if (!list.length) return; const m0 = lib[key + "0"], m1 = lib[key + "1"]; vegSets.push({ key, list, hi: vaoFromMB(m0, "inst"), lo: m1 === m0 ? null : vaoFromMB(m1, "inst"), far: maxFar, hiR: key === "pine" ? 62 : key === "broad" ? 52 : key === "bush" ? 40 : 70, cnt: [0, 0], ext: key === "pine" ? 16 : key === "broad" ? 14 : key === "palm" ? 12 : key === "bush" ? 2 : key === "mushroom" ? 22 : 8 }) };
    Object.keys(WD.trees).forEach(t => mkSet(t, WD.trees[t].map(o => ({ x: o.x, y: o.y, z: o.z, s: o.s, rot: o.rot, t: o.t })), t === "bush" ? 220 : 900));
    for (let v = 0; v < 3; v++) { const l = WD.rocks.filter(r => r.v === v); if (l.length) { vegSets.push({ key: "rock" + v, list: l.map(o => ({ x: o.x, y: o.y - o.s * .12, z: o.z, s: o.s, rot: o.rot, t: o.t })), hi: vaoFromMB(lib["rock" + v], "inst"), lo: null, far: 700, hiR: 9999, cnt: [0, 0], ext: 4 }) } }
    /* structures */
    strSets = []; WD.structs.forEach(s => { const T = STRUCT[s.type], mb = T.build(rng(s.seed), s, WD); const g = vaoFromMB(mb.finish(), "static"); strSets.push({ s, vao: g, extras: (mb.extras || []).map(E => ({ vao: vaoFromMB(E.mb.finish(), "static"), pivot: E.pivot, axis: E.axis, speed: E.speed })) }) });
    /* particles */
    if (!parVAO) { parVAO = gl.createVertexArray(); gl.bindVertexArray(parVAO); quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); parBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, parBuf); const r = rng(99), a = new Float32Array(9000 * 3); for (let i = 0; i < a.length; i++) a[i] = r(); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null) }
    /* camera start */
    const st = WD.structs[0], a0 = cfg.seed % 6;
    if (st) { W.cam.x = st.x + Math.cos(a0) * st.r * 2.6; W.cam.z = st.z + Math.sin(a0) * st.r * 2.6; W.cam.y = Math.max(WD.hAt(W.cam.x, W.cam.z), WD.waterY) + 18 + st.r * .25; look(st.x, st.y + (STRUCT[st.type].h || 8) * .4, st.z) } else { W.cam.x = -120; W.cam.z = 160; W.cam.y = Math.max(WD.hAt(W.cam.x, W.cam.z), WD.waterY) + 26; look(0, WD.waterY + 20, 0) }
    W.info = { biome: cfg.biome, name: B.name, waterY: WD.waterY, structs: WD.structs, peak: WD.peak, hmax: WD.hmax }
  }
  function look(x, y, z) { const c = W.cam, dx = x - c.x, dy = y - c.y, dz = z - c.z; c.yaw = Math.atan2(dx, -dz); c.pitch = Math.atan2(dy, Math.hypot(dx, dz)) }

  /* ---- environment state (time, weather → uniforms) ---- */
  const env = { cover: .36, ovc: 0, fog: 1, rain: 0, snow: 0, wind: .6, wave: .55, wet: 0, snowAmt: 0 };
  let bakedFor = "", lastBake = 0, flash = 0, nextFlash = 5;
  function sunDirAt(h) { const a = (h - 6) / 12 * PI, d = [Math.cos(a) * .86, Math.sin(a) * .88 + .02, .46]; const l = Math.hypot(...d); return d.map(x => x / l) }
  function updateEnv(dt) {
    const wt = WEATHER[WALIAS[String(W.weather).toLowerCase()] || W.weather] || WEATHER.clear, B = WD.B, k = W.snapEnv ? 1 : 1 - Math.exp(-dt * 1.6); W.snapEnv = false;
    for (const key in env) env[key] += (((key === "snowAmt") ? Math.max(wt.snowAmt, B.snowAmt || 0) : wt[key]) - env[key]) * k;
    const sd = sunDirAt(W.time), e = sd[1], K = keyAt(e), alien = B.tint;
    let zen = K.zen, hor = K.hor, glow = K.glow, sunc = K.sun, amb = K.amb, gnd = K.gnd;
    if (alien) { zen = zen.map((v, i) => v * alien.zen[i]); hor = hor.map((v, i) => v * alien.hor[i]); glow = glow.map((v, i) => v * alien.glow[i]); amb = amb.map((v, i) => v * (alien.zen[i] * .5 + .5)) }
    const ov = env.ovc, gray = c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return [lerp(c[0], l * .92, ov * .8), lerp(c[1], l * .95, ov * .8), lerp(c[2], l, ov * .8)] };
    zen = gray(zen).map(v => v * (1 - ov * .28)); hor = gray(hor).map(v => v * (1 - ov * .12)); glow = glow.map(v => v * (1 - ov * .9)); amb = gray(amb).map(v => v * (1 + ov * .1)); const sunVis = 1 - ov * .88; sunc = sunc.map(v => v * sunVis);
    const moon = [-sd[0] * .8, .55, -sd[2] * .5], ml = Math.hypot(...moon), md = moon.map(v => v / ml), wSun = sstep(-.07, -.005, e);
    let ld = [lerp(md[0], sd[0], wSun), lerp(md[1], sd[1], wSun), lerp(md[2], sd[2], wSun)]; const ll = Math.hypot(...ld); ld = ld.map(v => v / ll);
    const moonCol = [.10, .14, .26].map(v => v * (1 - ov * .6)), lc = [lerp(moonCol[0], sunc[0], wSun), lerp(moonCol[1], sunc[1], wSun), lerp(moonCol[2], sunc[2], wSun)];
    U.uSun = ld; U.uSunCol = lc; U.uZen = zen; U.uHor = hor; U.uGlow = glow; U.uGnd = gnd; U.uAmb = amb; U.uMoonD = md;
    const fc = [hor[0] * .92 + .02, hor[1] * .92 + .025, hor[2] * .95 + .03]; U.uFogC = fc.map((v, i) => lerp(v, [.5, .55, .62][i] * (zen[1] * 2.2 + .05), ov * .5));
    U.uFogD = B.fogD * env.fog; U.uFogK = B.fogK; U.uNight = clamp(1 - sstep(-.16, -.02, e), 0, 1); U.uCover = clamp(env.cover, 0, 1); U.uOvc = env.ovc; U.uWet = env.wet; U.uSize = SIZE; U.uWaterY = WD.waterY < -500 ? -1e4 : WD.waterY; U.uWind = env.wind; U.uSnowAmt = env.snowAmt; U.uStar = 1;
    if (env.rain > .6 && wt.rain > 1.2) { nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = 3 + Math.random() * 7 } } flash = Math.max(0, flash - dt * 2.6); U.uFlash = flash * (.6 + .4 * Math.sin(W.t * 60));
    W.lightDir = ld;
    const key = W.time.toFixed(2) + "|" + (e > -.01 ? 1 : 0);
    if (key !== bakedFor && performance.now() - lastBake > (W.dragTime ? 120 : 0)) { bakeShadow(!!W.dragTime); bakedFor = key; lastBake = performance.now(); W.bakeFull = !W.dragTime }
    else if (!W.dragTime && W.bakeFull === false) { bakeShadow(false); W.bakeFull = true }
    /* grade by sun height */
    const dusk = 1 - sstep(.02, .3, e) * 1; W.grade = { tint: [1 + .06 * dusk * (1 - U.uNight), 1 + .0 * dusk, 1 - .08 * dusk * (1 - U.uNight)], sat: 1.06 - ov * .18 + U.uNight * -.1, vig: .42 + U.uNight * .1 + ov * .1, exp: lerp(1.0, 1.9, U.uNight) * (1 + ov * .15) };
  }
  function setBiomeUniforms() {
    const B = WD.B, p = B.pal; U.uCLow = p.low; U.uCMid = p.mid; U.uCHigh = p.high; U.uCRock = p.rock; U.uCSand = p.sand; U.uCSnow = p.snow; U.uSnowLine = B.snowLine; U.uHiS = B.hiS; U.uHiE = B.hiE; U.uStrata = B.strata || 0; U.uFields = B.fields ? 1 : 0; U.uBump = B.bump || 1; U.uLava = B.lava ? 1 : 0;
    const w = B.water; U.uWDeep = w.deep; U.uWShal = w.shallow; U.uWK = w.k; U.uIce = B.ice ? 1 : 0; U.uCrater = [0, 0, SIZE * .045, WD.hAt(0, 0) + 3]; U.uPlanet = B.alien ? [.6, -.8, .12] : [0, 0, 0]
    if (B.lava) { let lo = 1e9; for (let r = 0; r < 40; r += 2) lo = Math.min(lo, WD.hAt(r, 0)); U.uCrater[3] = lo + 3 }
  }
  W.setBiomeU = setBiomeUniforms;

  /* ---- render targets ---- */
  let T = null, curW = 0, curH = 0;
  function rt(w, h, fmt) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const hdr = fmt !== false && HDR; gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h } }
  function freeTargets() { if (!T) return;[T.scene, T.b0, T.b1, T.q0, T.q1, T.ry].forEach(r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.fb) }); gl.deleteFramebuffer(T.ms); gl.deleteRenderbuffer(T.mc); gl.deleteRenderbuffer(T.md); T = null }
  function makeTargets(w, h) {
    freeTargets(); const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    for (let attempt = 0; attempt < 2; attempt++) {
      const mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, HDR ? gl.RGBA16F : gl.RGBA8, w, h);
      const md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, mc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md);
      const scene = rt(w, h), ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb); const ok2 = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (!(ok && ok2) && HDR) { HDR = false; gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(mc); gl.deleteRenderbuffer(md); gl.deleteTexture(scene.t); gl.deleteFramebuffer(scene.fb); build(); continue }
      const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1), qw = Math.max(2, w >> 2), qh = Math.max(2, h >> 2);
      T = { ms, mc, md, scene, b0: rt(bw, bh), b1: rt(bw, bh), q0: rt(qw, qh), q1: rt(qw, qh), ry: rt(qw, qh), w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); break
    }
  }
  W.scale = 1; let dpr = 1;
  function resize() {
    const cw = Math.max(2, wrap.clientWidth), ch = Math.max(2, wrap.clientHeight || cw * .62); dpr = opts.dpr || Math.min(window.devicePixelRatio || 1, 2); const k = dpr * W.scale * (opts.quality || 1);
    const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (w === curW && h === curH) return; curW = w; curH = h; cv.width = w; cv.height = h; makeTargets(w, h)
  }
  W.resize = resize;
  const fsq = gl.createVertexArray();
  function pass(pr, tgt, setters) { gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fb : null); gl.viewport(0, 0, tgt ? tgt.w : curW, tgt ? tgt.h : curH); gl.useProgram(pr.p); setters && setters(pr.u); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  const tx = (u, loc, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit) };

  /* ---- camera ---- */
  const ground = (x, z) => Math.max(WD.hAt(x, z), WD.waterY < -500 ? -1e9 : WD.waterY);
  let VPm = null, planes = [];
  function camBasis() { const c = W.cam, cp = Math.cos(c.pitch), f = [Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp], r = [Math.cos(c.yaw), 0, Math.sin(c.yaw)], up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return { f, r, up } }
  function frustum(m) { planes = []; for (let i = 0; i < 6; i++) { const s = i < 2 ? 0 : i < 4 ? 1 : 2, sg = i % 2 ? -1 : 1; const a = m[3] + sg * m[s], b = m[7] + sg * m[4 + s], c = m[11] + sg * m[8 + s], d = m[15] + sg * m[12 + s], l = Math.hypot(a, b, c) || 1; planes.push([a / l, b / l, c / l, d / l]) } }
  const vis = (x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = planes[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false } return true };
  const scratch = new Float32Array(3000 * 8);
  function drawVeg(set) {
    const c = W.cam, L = set.list, hiL = [], loL = []; const hiR2 = set.hiR * set.hiR, far2 = set.far * set.far; let nh = 0, nl = 0; const hiA = scratch; let hiBuf = hiA, loBuf = null;
    const loArr = set.lo ? new Float32Array(set.lo.cap * 8) : null, hiArr = new Float32Array(set.hi.cap * 8);
    for (let i = 0; i < L.length; i++) { const o = L[i], dx = o.x - c.x, dz = o.z - c.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue; if (!vis(o.x, o.y + set.ext * o.s * .5, o.z, set.ext * o.s)) continue;
      if (d2 < hiR2 || !set.lo) { if (nh < set.hi.cap) { hiArr.set([o.x, o.y, o.z, o.s, o.rot, o.t[0], o.t[1], o.t[2]], nh * 8); nh++ } } else if (nl < set.lo.cap) { loArr.set([o.x, o.y, o.z, o.s, o.rot, o.t[0], o.t[1], o.t[2]], nl * 8); nl++ } }
    if (nh) { gl.bindBuffer(gl.ARRAY_BUFFER, set.hi.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, hiArr, 0, nh * 8); gl.bindVertexArray(set.hi.vao); gl.drawElementsInstanced(gl.TRIANGLES, set.hi.n, gl.UNSIGNED_INT, 0, nh) }
    if (nl) { gl.bindBuffer(gl.ARRAY_BUFFER, set.lo.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, loArr, 0, nl * 8); gl.bindVertexArray(set.lo.vao); gl.drawElementsInstanced(gl.TRIANGLES, set.lo.n, gl.UNSIGNED_INT, 0, nl) }
    set.cnt = [nh, nl]
  }
  function modelMat(s, extra) { const c = Math.cos(s.rot), sn = Math.sin(s.rot), k = s.scale, m = new Float32Array([c * k, 0, -sn * k, 0, 0, k, 0, 0, sn * k, 0, c * k, 0, s.x, s.y, s.z, 1]); return extra ? M4.mul(m, extra) : m }

  function renderFrame() {
    if (!T) return; const c = W.cam, B = camBasis(), asp = curW / curH, proj = M4.persp(c.fov, asp, .25, 7000), eye = [c.x, c.y, c.z], view = M4.look(eye, [eye[0] + B.f[0], eye[1] + B.f[1], eye[2] + B.f[2]], [0, 1, 0]); VPm = M4.mul(proj, view); frustum(VPm);
    U.uVP = VPm; U.uCam = eye; U.uTime = W.t; U.uRight = B.r; U.uUp = B.up; U.uFwd = B.f; U.uTanF = Math.tan(c.fov / 2); U.uAsp = asp; U.uBox = 42; U.uHDR = HDR ? 1 : 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, curW, curH); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bindTex(); gl.disable(gl.CULL_FACE);
    /* sky */ gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(P.sky.p); setU(P.sky); gl.bindVertexArray(fsq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    /* terrain */ gl.useProgram(P.ter.p); setU(P.ter); gl.bindVertexArray(terVAO); gl.drawElements(gl.TRIANGLES, terN, gl.UNSIGNED_INT, 0);
    /* structures */ gl.useProgram(P.str.p); setU(P.str); strSets.forEach(S => { const T = STRUCT[S.s.type]; if (!vis(S.s.x, S.s.y + 10, S.s.z, S.s.r * 2.2 + 30)) return; gl.uniformMatrix4fv(P.str.u.uMod, false, modelMat(S.s)); gl.bindVertexArray(S.vao.vao); gl.drawElements(gl.TRIANGLES, S.vao.n, gl.UNSIGNED_INT, 0); (S.extras || []).forEach(E => { const a = W.t * E.speed, cs = Math.cos(a), sn = Math.sin(a), pv = E.pivot; const r = E.axis === "y" ? [cs, 0, -sn, 0, 0, 1, 0, 0, sn, 0, cs, 0, 0, 0, 0, 1] : [cs, sn, 0, 0, -sn, cs, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; let m = M4.mul(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, pv[0], pv[1], pv[2], 1]), new Float32Array(r)); gl.uniformMatrix4fv(P.str.u.uMod, false, modelMat(S.s, m)); gl.bindVertexArray(E.vao.vao); gl.drawElements(gl.TRIANGLES, E.vao.n, gl.UNSIGNED_INT, 0) }) });
    /* vegetation + rocks */ gl.useProgram(P.veg.p); setU(P.veg); vegSets.forEach(drawVeg);
    /* water */ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (WD.waterY > -500) { gl.useProgram(P.wat.p); setU(P.wat); gl.bindVertexArray(watVAO); gl.drawArrays(gl.TRIANGLES, 0, 6) }
    /* precipitation */
    const pc = env.rain > .05 ? Math.min(9000, 5200 * env.rain) | 0 : 0, sc = env.snow > .05 ? Math.min(9000, 4600 * env.snow) | 0 : 0;
    if (pc || sc) { gl.useProgram(P.par.p); const wuy = (k, v) => { U[k] = v }; gl.bindVertexArray(parVAO); if (pc) { U.uKind = 0; setU(P.par); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, pc) } if (sc) { U.uKind = 1; setU(P.par); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, sc) } }
    gl.depthMask(true); gl.disable(gl.BLEND);
    /* resolve + post */
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.scene.fb); gl.blitFramebuffer(0, 0, curW, curH, 0, 0, curW, curH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const G = W.grade || { tint: [1, 1, 1], sat: 1, vig: .4, exp: 1 };
    pass(P.bright, T.b0, u => { tx(u, u.uTex, 0, T.scene.t); gl.uniform1f(u.uThr, HDR ? 2.0 : .8) });
    /* god rays */
    const sv = [U.uSun[0] * 1000 + c.x, U.uSun[1] * 1000 + c.y, U.uSun[2] * 1000 + c.z], cl = [VPm[0] * sv[0] + VPm[4] * sv[1] + VPm[8] * sv[2] + VPm[12], VPm[1] * sv[0] + VPm[5] * sv[1] + VPm[9] * sv[2] + VPm[13], VPm[3] * sv[0] + VPm[7] * sv[1] + VPm[11] * sv[2] + VPm[15]];
    const sunUp = sstep(-.02, .08, U.uSun[1]) * (1 - env.ovc * .8) * (cl[2] > 0 ? 1 : 0), suv = [cl[0] / (cl[2] || 1) * .5 + .5, cl[1] / (cl[2] || 1) * .5 + .5];
    pass(P.rays, T.ry, u => { tx(u, u.uTex, 0, T.b0.t); gl.uniform2f(u.uSunUV, suv[0], suv[1]); gl.uniform1f(u.uAmt, .35 * sunUp) });
    pass(P.blur, T.b1, u => { tx(u, u.uTex, 0, T.b0.t); gl.uniform2f(u.uDir, 1 / T.b0.w, 0) }); pass(P.blur, T.b0, u => { tx(u, u.uTex, 0, T.b1.t); gl.uniform2f(u.uDir, 0, 1 / T.b0.h) });
    pass(P.bright, T.q0, u => { tx(u, u.uTex, 0, T.b0.t); gl.uniform1f(u.uThr, 0) });
    pass(P.blur, T.q1, u => { tx(u, u.uTex, 0, T.q0.t); gl.uniform2f(u.uDir, 1.6 / T.q0.w, 0) }); pass(P.blur, T.q0, u => { tx(u, u.uTex, 0, T.q1.t); gl.uniform2f(u.uDir, 0, 1.6 / T.q0.h) });
    pass(P.comp, null, u => { tx(u, u.uScene, 0, T.scene.t); tx(u, u.uB1, 1, T.b0.t); tx(u, u.uB2, 2, T.q0.t); tx(u, u.uRay, 3, T.ry.t); gl.uniform1f(u.uExp, G.exp); gl.uniform1f(u.uB1k, .3 + U.uNight * .2); gl.uniform1f(u.uB2k, .38 + U.uNight * .25); gl.uniform1f(u.uVig, G.vig); gl.uniform1f(u.uGrain, opts.fixed ? .008 : .028); gl.uniform1f(u.uTime, W.t); gl.uniform1f(u.uFade, W.fade); gl.uniform1f(u.uHdr, HDR ? 1 : 0); gl.uniform1f(u.uSat, G.sat); gl.uniform3fv(u.uTint, G.tint); gl.uniform3f(u.uLift, .004, .006, .012 + U.uNight * .01); gl.uniform2f(u.uRes, curW, curH) });
    gl.activeTexture(gl.TEXTURE0)
  }

  /* ---- shots (camera paths) — used by the cinematic mode, the video studio and the story engine ---- */
  function pointOf(spec) {
    if (!spec) return [0, 0]; if (Array.isArray(spec)) return spec; const I = W.info || {}; const s = String(spec);
    if (s === "peak") return [WD.peak[0], WD.peak[1]]; if (s === "coast") return I.coast || [0, 0]; if (/^struct(\d*)/.test(s)) { const k = +(s.match(/\d+/) || [0])[0], st = WD.structs[k % Math.max(1, WD.structs.length)]; return st ? [st.x, st.z] : [0, 0] } if (s === "water" || s === "lake") return I.water || [0, 0]; return [0, 0]
  }
  function camAt(spec, t01) {
    if (spec.reverse) t01 = 1 - t01;
    const e = x => x * x * (3 - 2 * x), u = spec.ease === false ? t01 : e(clamp(t01, 0, 1)), c = pointOf(spec.center), cx = c[0], cz = c[1], gy = ground(cx, cz), kind = spec.kind || "orbit";
    let p, l; const lh = (spec.lookH == null ? 6 : spec.lookH);
    if (kind === "orbit") { const a = lerp(spec.a0 == null ? 0 : spec.a0, spec.a1 == null ? 1.6 : spec.a1, u), r = lerp(spec.r0 || spec.r || 140, spec.r1 || spec.r || 140, u), h = lerp(spec.h0 == null ? 40 : spec.h0, spec.h1 == null ? (spec.h0 == null ? 40 : spec.h0) : spec.h1, u); p = [cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]; p[1] = Math.max(ground(p[0], p[2]) + 3.5, gy + h); l = [cx, gy + lh, cz] }
    else if (kind === "fly") { const to = pointOf(spec.to), a = [cx, cz], x = lerp(a[0], to[0], u), z = lerp(a[1], to[1], u), ah = Math.min(1, u + .08), lx = lerp(a[0], to[0], ah) + (to[0] - a[0]) * .1, lz = lerp(a[1], to[1], ah) + (to[1] - a[1]) * .1, h = lerp(spec.h0 == null ? 30 : spec.h0, spec.h1 == null ? (spec.h0 == null ? 30 : spec.h0) : spec.h1, u); p = [x, ground(x, z) + h, z]; l = [lx, ground(lx, lz) + lh + h * .25, lz] }
    else if (kind === "push") { const a = spec.a0 == null ? .8 : spec.a0, r = lerp(spec.r0 || 160, spec.r1 || 60, u), h = lerp(spec.h0 == null ? 24 : spec.h0, spec.h1 == null ? 12 : spec.h1, u); p = [cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]; p[1] = Math.max(ground(p[0], p[2]) + 2.5, gy + h); l = [cx, gy + lh, cz] }
    else if (kind === "crane") { const a = spec.a0 == null ? 1 : spec.a0 + u * (spec.sweep || .5), r = lerp(spec.r0 || 90, spec.r1 || 130, u), h = lerp(spec.h0 == null ? 3 : spec.h0, spec.h1 == null ? 110 : spec.h1, u); p = [cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]; p[1] = Math.max(ground(p[0], p[2]) + 2, gy + h); l = [cx, gy + lh + u * 10, cz] }
    else if (spec.target) { const tg = pointOf(spec.target); p = [cx, 0, cz]; p[1] = ground(cx, cz) + (spec.h0 == null ? 2.5 : lerp(spec.h0, spec.h1 == null ? spec.h0 : spec.h1, u)); l = [tg[0], ground(tg[0], tg[1]) + lh, tg[1]] }
    else { /* static */ p = [cx, 0, cz]; p[1] = ground(cx, cz) + (spec.h0 == null ? 2 : spec.h0); const ya = spec.yaw == null ? 0 : spec.yaw; l = [cx + Math.sin(ya) * 100, p[1] + (spec.pitch || 0) * 60 + (spec.pan || 0) * u, cz - Math.cos(ya) * 100] }
    if (spec.shake) { const k = spec.shake; p[0] += Math.sin(W.t * 1.7) * k; p[1] += Math.sin(W.t * 2.3 + 1) * k * .6; p[2] += Math.cos(W.t * 1.3) * k }
    return { p, l, fov: spec.fov || 1.0 }
  }
  function applyShot(spec, t01) { const k = camAt(spec, t01), c = W.cam; c.x = clamp(k.p[0], -SIZE * .48, SIZE * .48); c.y = k.p[1]; c.z = clamp(k.p[2], -SIZE * .48, SIZE * .48); look(k.l[0], k.l[1], k.l[2]); c.fov = k.fov }
  W.camAt = camAt; W.applyShot = applyShot; W.pointOf = pointOf;
  function autoShots() {
    const S = WD.structs, shots = [], pk = WD.peak, I = W.info, hv = WD.waterY < -500 ? 0 : WD.waterY;
    const hub = S[0] ? [S[0].x, S[0].z] : [pk[0], pk[1]], hr = S[0] ? S[0].r : 60;
    shots.push({ kind: "orbit", center: hub, r: hr * 3 + 70, h0: 60 + hr * .6, h1: 32, a0: .3, a1: 1.7, lookH: (STRUCT[S[0] && S[0].type] ? STRUCT[S[0].type].h : 8) * .4, dur: 14 });
    shots.push({ kind: "fly", center: [-SIZE * .38, -SIZE * .1], to: [SIZE * .3, SIZE * .15], h0: 26, h1: 46, lookH: 8, dur: 14 });
    if (pk[2] > hv + 35) shots.push({ kind: "crane", center: [pk[0], pk[1]], a0: .4, sweep: .7, r0: 190, r1: 260, h0: 20, h1: pk[2] * .5 + 110, lookH: Math.max(10, pk[2] - ground(pk[0], pk[1]) + 6), dur: 14 });
    if (I.coast) shots.push({ kind: "orbit", center: I.coast, r: 70, h0: 9, h1: 22, a0: 3.1, a1: 4.1, lookH: 2, dur: 12 });
    shots.push({ kind: "push", center: hub, a0: 2.6, r0: hr * 3.2 + 110, r1: hr * 1.8 + 22, h0: 28, h1: 7, lookH: 10, dur: 12 });
    if (S[1]) shots.push({ kind: "orbit", center: [S[1].x, S[1].z], r: S[1].r * 3 + 50, h0: 34, h1: 26, a0: 1.2, a1: 2.4, lookH: 8, dur: 12 });
    return shots
  }
  const D = { on: false, i: 0, t: 0, list: [], fadeT: 0 };
  function directorStart() { D.list = autoShots(); D.i = 0; D.t = 0; D.on = true; D.fadeT = 0; W.mode = "cinematic"; W.fade = 1 }
  function directorStep(dt) { const sh = D.list[D.i % D.list.length]; D.t += dt; const f = D.t / sh.dur; applyShot(sh, f); const inF = clamp(D.t / .9, 0, 1), outF = clamp((sh.dur - D.t) / .9, 0, 1); W.fade = 1 - Math.min(inF, outF); if (D.t >= sh.dur) { D.i++; D.t = 0 } }

  /* ---- input ---- */
  const inp = { jx: 0, jy: 0, keys: {}, vx: 0, vy: 0, vz: 0 }, ptr = new Map(); let lastD = 0, dragMoved = 0;
  cv.addEventListener("pointerdown", e => { if (opts.noInput) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); dragMoved = 0; if (D.on) { D.on = false; W.mode = "explore"; W.fade = 0; W.onmode && W.onmode("explore") } });
  cv.addEventListener("pointermove", e => { if (!ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); dragMoved += Math.abs(dx) + Math.abs(dy); if (ptr.size >= 2) { const a = [...ptr.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (lastD) { const m = (d - lastD) * (W.walk ? .06 : .35), B = camBasis(); W.cam.x += B.f[0] * m; W.cam.y += W.walk ? 0 : B.f[1] * m; W.cam.z += B.f[2] * m } lastD = d; return } W.cam.yaw += dx * .0052; W.cam.pitch = clamp(W.cam.pitch - dy * .0042, -1.45, 1.45) });
  const up = e => { ptr.delete(e.pointerId); lastD = 0 }; cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { if (opts.noInput) return; e.preventDefault(); const B = camBasis(), m = -e.deltaY * .15; W.cam.x += B.f[0] * m; W.cam.y += B.f[1] * m; W.cam.z += B.f[2] * m }, { passive: false });
  cv.addEventListener("keydown", e => { inp.keys[e.key.toLowerCase()] = 1 }); cv.addEventListener("keyup", e => { inp.keys[e.key.toLowerCase()] = 0 });
  W.joy = (x, y) => { inp.jx = x; inp.jy = y };
  function moveStep(dt) {
    const c = W.cam, B = camBasis(), k = inp.keys; let mx = inp.jx + ((k.d || k.arrowright) ? 1 : 0) - ((k.a || k.arrowleft) ? 1 : 0), mz = inp.jy + ((k.w || k.arrowup) ? 1 : 0) - ((k.s || k.arrowdown) ? 1 : 0); const mag = Math.min(1, Math.hypot(mx, mz)); if (mag > 1) { mx /= mag; mz /= mag }
    const sp = (W.walk ? 4.4 * (mag > .92 ? 2.1 : 1) : 46 * (1 + Math.max(0, c.y - ground(c.x, c.z)) * .012));
    let tx = (B.r[0] * mx + (W.walk ? Math.sin(c.yaw) : B.f[0]) * mz) * sp, ty = (W.walk ? 0 : B.f[1] * mz * sp), tz = (B.r[2] * mx + (W.walk ? -Math.cos(c.yaw) : B.f[2]) * mz) * sp;
    const kk = 1 - Math.exp(-dt * 5); inp.vx += (tx - inp.vx) * kk; inp.vy += (ty - inp.vy) * kk; inp.vz += (tz - inp.vz) * kk; c.x = clamp(c.x + inp.vx * dt, -SIZE * .47, SIZE * .47); c.z = clamp(c.z + inp.vz * dt, -SIZE * .47, SIZE * .47); c.y += inp.vy * dt;
    const g = ground(c.x, c.z); if (W.walk) c.y += (g + 1.75 - c.y) * (1 - Math.exp(-dt * 8)); else c.y = Math.max(c.y, g + 1.8)
  }
  /* ---- main loop ---- */
  W.t = 0; let last = performance.now(), run = true, vis2 = true, fpsE = 16, bad = 0, good = 0;
  function step(dt) {
    W.t += dt; if (W.timeSpeed) { W.time = (W.time + dt * W.timeSpeed + 24) % 24 }
    if (D.on) directorStep(dt); else if (W.mode === "explore" && !opts.noInput) { moveStep(dt); W.fade = Math.max(0, W.fade - dt * 1.5) } else W.fade = Math.max(0, W.fade - dt * 1.5);
    updateEnv(dt); W.onframe && W.onframe(dt, W)
  }
  function tick(now) {
    if (W.destroyed) return; if (!run || !vis2 || document.hidden) { last = now; if (!W.destroyed && !opts.manual) requestAnimationFrame(tick); return }
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!opts.manual) { resize(); step(dt); renderFrame(); fpsE += (dt * 1000 - fpsE) * .06; if (!opts.fixed) { if (fpsE > 38) { if (++bad > 30 && W.scale > .55) { W.scale *= .86; bad = 0; curW = 0 } } else bad = 0; if (fpsE < 19 && W.scale < 1) { if (++good > 240) { W.scale = Math.min(1, W.scale * 1.12); good = 0; curW = 0 } } else good = 0 } requestAnimationFrame(tick) }
  }
  if (window.IntersectionObserver) { new IntersectionObserver(e => { vis2 = e[0].isIntersecting }, { rootMargin: "80px" }).observe(wrap) }
  /* ---- public API ---- */
  W.setTime = h => { W.time = ((h % 24) + 24) % 24 }; W.setWeather = (w, instant) => { if (w !== W.weather) { W.weather = w; if (instant) W.snapEnv = true } };
  W.renderAt = (t, spec, dtv) => { /* deterministic frame for video: advances time by dtv, optional shot spec at t01 */ resize(); if (spec) applyShot(spec, t); step(dtv == null ? 1 / 30 : dtv); renderFrame() };
  W.shot = spec => { W.curShot = spec; D.on = false; W.mode = "shot" };
  W.cinematic = on => { if (on) directorStart(); else { D.on = false; W.mode = "explore"; W.fade = 0 } };
  W.walkMode = on => { W.walk = on; if (on) { W.cam.pitch = clamp(W.cam.pitch, -.4, .4) } };
  W.look = look; W.hAt = (x, z) => WD.hAt(x, z); W.ground = ground; W.canvas = cv; W.gl = gl; W.get = () => WD;
  W.rebuild = (ncfg, done) => { Object.assign(cfg, ncfg || {}); cfg.biome = BIOMES[cfg.biome] ? cfg.biome : (BIOME_ALIAS[String(cfg.biome).toLowerCase()] || "island"); W.aoDone = false; bakedFor = ""; W.snapEnv = true; buildWorld(); setBiomeUniforms(); finishInfo(); done && done() };
  W.snapshot = () => { renderFrame(); return cv.toDataURL("image/jpeg", .9) };
  W.destroy = () => { W.destroyed = true; run = false; try { freeTargets(); const ext = gl.getExtension("WEBGL_lose_context"); ext && ext.loseContext() } catch (e) { } cv.remove() };
  function finishInfo() {
    /* coast + lake spots for shots */
    const I = W.info; I.coast = null; I.water = null; if (WD.waterY > -500) { let best = null, bs = 1e9; for (let k = 0; k < 360; k++) { const a = k / 360 * TAU; for (let r = 30; r < SIZE * .42; r += 6) { const h0 = WD.hAt(Math.cos(a) * r, Math.sin(a) * r), h1 = WD.hAt(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)); if (h0 >= WD.waterY && h1 < WD.waterY) { const sl = Math.abs(h0 - h1), sc = sl + r * .002; if (sc < bs) { bs = sc; best = [Math.cos(a) * r, Math.sin(a) * r] } break } } } I.coast = best; if (best) I.water = [best[0] * 1.25, best[1] * 1.25] }
    if (cfg.camera) { const cm = cfg.camera; if (cm.x != null) { W.cam.x = cm.x; W.cam.z = cm.z; W.cam.y = cm.y != null ? cm.y : ground(cm.x, cm.z) + 20 } if (cm.look) look(cm.look[0], cm.look[1], cm.look[2]) }
  }
  try {
    W.snapEnv = true; buildWorld(); setBiomeUniforms(); finishInfo(); resize(); W.ready = true
    if (cfg.mode === "cinematic") directorStart(); else W.fade = 0;
    if (!opts.manual) requestAnimationFrame(tick)
  } catch (e) { console.warn("[World Lab]", e); cv.remove(); throw e }
  return W
}
window.PHR_WORLD = { create, BIOMES, BIOME_ALIAS, STRUCT, STRUCT_ALIAS, normType, WEATHER, WALIAS, SIZE, rng, strSeed };
})();
