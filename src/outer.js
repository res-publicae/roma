import * as THREE from 'three';
import { GFX } from './device.js';
import { box, gable, limb } from './geobuf.js';
import { facing } from './vestals.js';
import { frieze } from './cella.js';
import { farTrees } from './trees.js';
import { RELIEF } from './relief.js';
import { lerp, clamp, smooth, fbm, polyDist, mulberry32, rotY } from './util.js';

// The rest of the city, from the edge of the closely modelled centre out to where Rome ended in 180,
// and the country just beyond. There was no wall then. About 175 Marcus Aurelius and Commodus marked the
// customs boundary with stones on the main roads, and a century later the Aurelian Walls largely followed it:
// LIMIT is the line of those walls. Everything here is coarser than the centre: the ground is a 12 m
// grid, the houses are painted boxes, and which house stood where is invented.

const both = [-1, 1], TAU = Math.PI * 2;
export const OUTER = { minX: -3300, maxX: 2880, minZ: -3300, maxZ: 3100 };
const WALK = { minX: -2900, maxX: 2600, minZ: -2900, maxZ: 2700 }; // as far as one can go

export const LIMIT = [
  [-1000, -2225], [-611, -2372], [-532, -2103], [-231, -1807], [157, -2007], [314, -2102], [560, -2146], [860, -2142], [1080, -1992], [1281, -1839], [1400, -1950], [1667, -1945], [1822, -1537],
  [1640, -1140], [1863, -637], [1917, -566], [2187, -234], [2250, 0], [2445, 197], [2463, 415], [2212, 434], [1773, 622], [1544, 717], [1250, 921], [881, 1045], [1195, 1660], [1288, 1857], [1130, 1995],
  [712, 2020], [358, 1931], [233, 1758], [-54, 1560], [-135, 1659], [-560, 1660], [-1000, 1990], [-1360, 1990], [-1503, 1565], [-1247, 1079], [-1165, 845], [-1700, 640], [-2200, 345], [-1869, 180], [-1600, -140],
  [-1560, -230], [-1872, -571], [-2027, -883], [-1869, -1143], [-1478, -1202], [-1164, -1442], [-1129, -1700], [-1262, -1946],
];

// The Tiber on from the edges of the centre, along its present course (OpenStreetMap).
const RIVER2 = [
  { w: 40, b: 16, pts: [[-1190, -1850], [-1262, -1946], [-1329, -2135], [-1427, -2556], [-1443, -2767], [-1421, -2962], [-1477, -3195], [-1627, -3365], [-1949, -3458]] },
  { w: 40, b: 16, pts: [[-1639, -1171], [-1780, -1154], [-1869, -1143], [-1976, -1064], [-2023, -974], [-2027, -883], [-1972, -747], [-1872, -571], [-1640, -330]] },
  { w: 46, b: 16, pts: [[-1247, 1079], [-1366, 1193], [-1428, 1280], [-1490, 1423], [-1503, 1565], [-1470, 1727], [-1353, 2091], [-1245, 2402], [-1157, 2616], [-966, 2843], [-887, 3078], [-961, 3241]] },
];

// The great roads. They keep to surviving paving or the present street on their line where there is one (OpenStreetMap).
export const ROADS2 = [
  { name: 'Via Flaminia', w: 8, pts: [[-843, -1750], [-995, -2222], [-1026, -2340], [-1089, -2557], [-1172, -2810], [-1262, -3079], [-1338, -3300]] },
  { name: 'Vicus Longus', w: 7, pts: [[998, -1600], [1060, -1800], [1102, -1966]] },
  { name: 'Via Nomentana', w: 7, pts: [[1102, -1966], [1162, -2043], [1341, -2187], [1548, -2386], [1830, -2633], [2226, -3002], [2450, -3290]] },
  { name: 'Via Salaria', w: 7, pts: [[1036, -1722], [930, -1960], [834, -2188], [790, -2458], [726, -2827], [818, -3052], [986, -3243]] },
  { name: 'Street to the Castra Praetoria', w: 7, pts: [[1015, -1655], [1200, -1645], [1392, -1628]] },
  { name: 'Clivus Suburanus', w: 6.3, pts: [[996.5, -488], [1072, -481], [1127, -471], [1150, -470]] },
  { name: 'Vicus Sabuci', w: 4.8, pts: [[998, -407.3], [1018, -430], [1075, -470], [1090, -477.7]] },
  { name: 'Via Tiburtina', w: 7, pts: [[1150, -470], [1480, -540], [1850, -660], [2111, -716], [2601, -1206], [2751, -1455], [2870, -1620]] },
  { name: 'Via Praenestina', w: 7, pts: [[1150, -470], [1500, -330], [1900, -140], [2130, -44], [2192, -22], [2239, -5], [2286, 12], [2455, -5], [2753, 31], [2870, 38]] },
  { name: 'Via Labicana', w: 7, pts: [[2130, -44], [2188, -12], [2235, 5], [2282, 22], [2333, 62], [2535, 195], [2704, 321], [2870, 430]] },
  { name: 'Via Tusculana', w: 7, pts: [[998, 226], [1180, 400], [1286, 473], [1560, 560], [1766, 640], [1900, 830], [2100, 949], [2312, 985], [2664, 1185], [2870, 1390]] },
  { name: 'Via Appia', w: 8, pts: [[303, 998], [480, 1150], [682, 1340], [860, 1514], [987, 1681], [1090, 1887], [1122, 2014], [1164, 2164], [1156, 2326], [1223, 2643], [1482, 2919], [1640, 3080]] },
  { name: 'Via Latina', w: 7, pts: [[682, 1340], [839, 1430], [1123, 1618], [1212, 1669], [1500, 1900], [1900, 2250], [2400, 2750]] },
  { name: 'Via Ostiensis', w: 7, pts: [[-95, 998], [-150, 1028], [-288, 1173], [-420, 1380], [-540, 1590], [-552, 1675], [-600, 1755], [-635, 2009], [-693, 2391], [-706, 2684], [-785, 3090]] },
  { name: 'Street to the river port', w: 7, pts: [[-540, 1590], [-731, 1447], [-800, 1249], [-880, 1090], [-925, 998]] },
  { name: 'Via Portuensis', w: 7, pts: [[-1265, 998], [-1480, 1180], [-1640, 1480], [-1700, 1900], [-1858, 2266], [-1959, 2692], [-2253, 2833], [-2693, 3068]] },
  { name: 'Via Aurelia', w: 7, pts: [[-1501, 192], [-1780, 250], [-2015, 228], [-2200, 345], [-2388, 424], [-2560, 455], [-2849, 300], [-3280, 275]] },
  { name: 'Street along the Janiculum', w: 6, pts: [[-1780, 250], [-1740, -110], [-1808, -322], [-1917, -506], [-2064, -752], [-2130, -900], [-2110, -1060], [-1965, -1205], [-1860, -1215]] },
  { name: 'Via Cornelia', w: 6, pts: [[-1965, -1205], [-2300, -1190], [-2700, -1215], [-3280, -1250]] },
  { name: 'Via Triumphalis', w: 6, pts: [[-1965, -1205], [-2060, -1500], [-2400, -1900], [-2788, -2127], [-3280, -2700]] },
  { name: 'Way to the Mausoleum of Hadrian', w: 9, pts: [[-1797, -1222], [-1792.4, -1238]] },
  { name: 'Via Recta', w: 7, pts: [[-1501, -960], [-1640, -1020], [-1750, -1072], [-1783, -1090]] },
];

// Pleasure gardens and open ground inside the boundary: x, z, half sizes, bearing of the long side.
const GARDENS = [
  [1420, -215, 250, 105, 115], [1180, -640, 60, 190, 90], [-480, -1960, 330, 130, 80], [420, -1880, 420, 130, 85], [1360, 690, 190, 90, 60], [-1630, 490, 150, 150, 90], [2050, 120, 90, 170, 90], [-1065, 1725, 175, 170, 90],
];
const MOUND = [-1065, 1725, 120, 150]; // the hill of broken oil jars, still growing in 180

// Quarters with their own turn of the street grid.
const DISTRICTS2 = [
  [1300, -1000, 15], [1250, -1450, 340], [1600, -700, 20], [1700, -330, 25], [1900, -50, 20], [1250, 120, 12], [1500, 330, 30], [2000, 300, 20], [700, -1850, 330], [1150, -200, 25],
  [450, 1300, 135], [950, 1350, 150], [700, 1700, 145], [150, 1350, 125], [-200, 1450, 140], [-650, 1150, 120], [-800, 1500, 145], [-1250, 1450, 110],
  [-1750, 60, 80], [-1950, 330, 70], [-1600, -900, 25], [-1700, -650, 20], [-1100, -2000, 340], [-1700, 900, 120], [1600, 950, 60], [-700, 1800, 175],
];

const axisOf = (min, lo, hi, max) => { // grid lines every 12 m or so that meet the edges of the centre exactly
  const S = GFX.lean ? 16 : 12, n = [Math.round((lo - min) / S), Math.round((hi - lo) / S), Math.round((max - hi) / S)], v = [];
  for (let i = 0; i < n[0]; i++) v.push(min + ((lo - min) * i) / n[0]);
  for (let i = 0; i < n[1]; i++) v.push(lo + ((hi - lo) * i) / n[1]);
  for (let i = 0; i <= n[2]; i++) v.push(hi + ((max - hi) * i) / n[2]);
  const at = (p) => (p < lo ? ((p - min) / (lo - min)) * n[0] : p < hi ? n[0] + ((p - lo) / (hi - lo)) * n[1] : n[0] + n[1] + ((p - hi) / (max - hi)) * n[2]);
  return { v, n: v.length, at: (p) => clamp(at(p), 0, v.length - 1.001), i0: n[0], i1: n[0] + n[1] };
};
const B3 = (t) => [((1 - t) ** 3) / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
const edge = (pts, x, z) => { // metres inside a closed line (negative outside)
  let inside = false, d = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return inside ? d : -d;
};

export class Outskirts {
  constructor(terrain, river) {
    this.t = terrain; this.river = [...river, ...RIVER2];
    const b = terrain.b; this.in = { x0: b.minX, x1: b.minX + (terrain.nx - 1) * terrain.step, z0: b.minZ, z1: b.minZ + (terrain.nz - 1) * terrain.step };
    this.X = axisOf(OUTER.minX, this.in.x0, this.in.x1, OUTER.maxX); this.Z = axisOf(OUTER.minZ, this.in.z0, this.in.z1, OUTER.maxZ);
    this.roads = ROADS2.map((r) => ({ ...r, x0: Math.min(...r.pts.map((p) => p[0])) - 80, x1: Math.max(...r.pts.map((p) => p[0])) + 80, z0: Math.min(...r.pts.map((p) => p[1])) - 80, z1: Math.max(...r.pts.map((p) => p[1])) + 80 }));
    this.keep = []; // lines nothing may be built on: [points, half the width]
    this.gardens = GARDENS.map(([x, z, a, c, brg]) => ({ x, z, a, c, s: Math.sin((brg * Math.PI) / 180), k: Math.cos((brg * Math.PI) / 180) }));
    terrain.outer = this; terrain.walk = WALK;
  }
  inner(x, z) { const { x0, x1, z0, z1 } = this.in; return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
  riverEdge(x, z) { let e = Infinity, b = 16; for (const r of this.river) { const d = polyDist(x, z, r.pts) - r.w; if (d < e) { e = d; b = r.b; } } return [e, b]; }
  roadDist(x, z) { let best = 60; for (const r of this.roads) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) best = Math.min(best, polyDist(x, z, r.pts) - r.w / 2); return best; }
  garden(x, z) { let m = -Infinity; for (const g of this.gardens) { const dx = x - g.x, dz = z - g.z, u = dx * g.s - dz * g.k, v = dx * g.k + dz * g.s; m = Math.max(m, (1 - Math.hypot(u / g.a, v / g.c)) * Math.min(g.a, g.c)); } return m; } // metres inside one

  // The great roads were graded: heights along each, evened out over some 130 m, and cut or banked until no stretch
  // climbs more than CLIMB. A road that starts from another one starts at that one's level.
  grade() {
    const CLIMB = 0.105; this.graded = [];
    for (const r of this.roads) {
      const st = []; for (let i = 0; i < r.pts.length - 1; i++) { const [a, b] = [r.pts[i], r.pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); for (let k = i ? 1 : 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), on = this.inner(x, z); st.push([x, z, on ? this.t.mesh(x, z) : this.natural(x, z), on]); } }
      const N = st.length, y = st.map((_, i) => { const m = Math.min(6, i, N - 1 - i); let v = 0; for (let q = -m; q <= m; q++) v += st[i + q][2]; return v / (2 * m + 1); }), held = st.map((p) => p[3]);
      for (const e of [0, N - 1]) if (!held[e]) { const at = this.levelAt(st[e][0], st[e][1], 3); if (at !== null) { y[e] = at; held[e] = true; } }
      st.forEach((p, i) => { if (p[3]) y[i] = p[2]; });
      for (let pass = 0; pass < 600; pass++) {
        let worst = 0;
        for (let i = 0; i < N - 1; i++) {
          const most = CLIMB * Math.hypot(st[i + 1][0] - st[i][0], st[i + 1][1] - st[i][1]), d = y[i + 1] - y[i], over = Math.abs(d) - most; if (over <= 0.01 || (held[i] && held[i + 1])) continue;
          const g = Math.sign(d) * over; if (held[i]) y[i + 1] -= g; else if (held[i + 1]) y[i] += g; else { y[i] += g / 2; y[i + 1] -= g / 2; } worst = Math.max(worst, over);
        }
        if (worst < 0.02) break;
      }
      this.graded.push({ r, st: st.map(([x, z], i) => [x, z, y[i]]) });
    }
  }
  nearRoad(x, z, reach = 70) { // [metres from the kerb, level of the road there] of the nearest graded road
    let best = reach, y = null;
    for (const { r, st } of this.graded) { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; for (let i = 0; i < st.length - 1; i++) { const [ax, az, ay] = st[i], [bx, bz, by] = st[i + 1]; if (Math.abs(x - ax) > reach + 15 || Math.abs(z - az) > reach + 15) continue; const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w / 2; if (d < best) { best = d; y = lerp(ay, by, t); } } }
    return [best, y];
  }
  levelAt(x, z, reach) { return this.nearRoad(x, z, reach)[1]; }
  onRoad(x, z, h) { // the ground beside a road leans to its level, further out where the cutting is deep
    const [d, y] = this.nearRoad(x, z); return y === null ? h : lerp(y, h, smooth(9, Math.min(68, 30 + 3 * Math.abs(y - h)), d));
  }

  // The lie of the land without buildings: today's heights, smoothed and lowered to the ancient level.
  natural(x, z) {
    const R = RELIEF, H = R.rows, fx = (x - R.x) / R.dx, fz = (z - R.z) / R.dz, i = Math.floor(fx), j = Math.floor(fz), a = B3(fx - i), c = B3(fz - j);
    let e = 0; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) e += c[q] * a[p] * H[clamp(j - 1 + q, 0, H.length - 1)][clamp(i - 1 + p, 0, H[0].length - 1)];
    let h = 10.5 + 2 * Math.log(1 + Math.exp((e - 18.5) / 2));
    const [re] = this.riverEdge(x, z); h = lerp(Math.min(h, 11.6), h, smooth(40, 380, re)); // the flood plain
    const q = Math.hypot((x - MOUND[0]) / MOUND[2], (z - MOUND[1]) / MOUND[3]); h += 27 * (1 - smooth(0.28, 1, q));
    h += (fbm(x / 90, z / 90) - 0.5) * 2.2;
    const { x0, x1, z0, z1 } = this.in, cx = clamp(x, x0, x1), cz = clamp(z, z0, z1), d = Math.hypot(x - cx, z - cz);
    return d < 330 ? lerp(Math.max(this.t.H[0] === undefined ? 9 : this.t.mesh(cx, cz), 9), h, smooth(0, 330, d)) : h;
  }

  build(material) {
    const { X, Z } = this, nx = X.n, nz = Z.n, H = (this.H = new Float32Array(nx * nz)), col = new Uint8Array(nx * nz * 4), { x0, x1, z0, z1 } = this.in;
    this.grade();
    const pads = this.t.pads.filter((p) => p.cx - p.R < x0 || p.cx + p.R > x1 || p.cz - p.R < z0 || p.cz + p.R > z1);
    const C = {}; for (const [k, v] of Object.entries({ city: '#958a76', paved: '#d2cab8', garden: '#6b7a48', scrub: '#77704a', mud: '#5d5a42', sand: '#cdb68c', grass: '#7c8450', shard: '#a0684a' })) { const c = new THREE.Color(v); C[k] = [c.r, c.g, c.b]; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = X.v[i], z = Z.v[j], k = j * nx + i, inX = i >= X.i0 && i <= X.i1, inZ = j >= Z.i0 && j <= Z.i1;
      if (inX && inZ) { const rim = i === X.i0 || i === X.i1 || j === Z.i0 || j === Z.i1; H[k] = this.t.mesh(x, z) - (rim ? 0 : 1.2); if (!rim && i > X.i0 + 2 && i < X.i1 - 2 && j > Z.i0 + 2 && j < Z.i1 - 2) continue; }
      let h = H[k] || this.onRoad(x, z, this.natural(x, z)), on = null, deep = 0;
      for (const p of pads) { const d = this.t.padDist(p, x, z); if (d === Infinity) continue; if (p.flatten && d < p.blend && !(inX && inZ)) h = lerp(h, p.ground, 1 - smooth(0, p.blend, d)); if (d < 4) { on = p; deep = 1 - smooth(-3, 4, d); } }
      const [re, rb] = this.riverEdge(x, z);
      if (!(inX && inZ)) {
        if (re < rb) h = lerp(4.5, h, smooth(0, rb, re));
        const rim = Math.min(x - OUTER.minX, OUTER.maxX - x, z - OUTER.minZ, OUTER.maxZ - z); h = lerp(Math.min(h, 6.9), h, smooth(0, 420, rim)); // down to the painted plain
      }
      H[k] = h;
      // colour, and in the fourth part how far this is town rather than country
      const gd = this.garden(x, z), li = edge(LIMIT, x, z), n = fbm(x / 26, z / 26);
      let town = smooth(-50, 30, li), c = C.city.slice(); const mix = (to, t) => { for (let m = 0; m < 3; m++) c[m] = lerp(c[m], to[m], t); };
      const g = smooth(-6, 14, gd); mix(C.garden, g); const up = Math.hypot((x - MOUND[0]) / MOUND[2], (z - MOUND[1]) / MOUND[3]); if (up < 1.1) { mix(C.shard, 1 - smooth(0.85, 1.1, up)); town = 1; }
      if (on?.color) { mix(C[on.color] ?? C.paved, deep); town = Math.max(town, deep); }
      if (re < rb + 6) { mix(C.mud, 1 - smooth(rb - 8, rb + 6, re)); town = Math.max(town, 1 - smooth(rb - 4, rb + 6, re)); }
      if (inX && inZ) town = Math.max(town, 0.8);
      const s = 0.84 + n * 0.32; for (let m = 0; m < 3; m++) col[k * 4 + m] = Math.round(clamp(c[m] * s, 0, 1) * 255); col[k * 4 + 3] = Math.round(town * 255);
    }
    // tiles of 48 x 48 squares, leaving out those the centre covers
    const group = new THREE.Group(), T = 48; group.name = 'outskirts';
    for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
      const w = Math.min(T, nx - 1 - ti), d = Math.min(T, nz - 1 - tj), idx = []; let used = false;
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
        const I = ti + i, J = tj + j; if (I > X.i0 && I < X.i1 - 1 && J > Z.i0 && J < Z.i1 - 1) continue;
        const a = j * (w + 1) + i, c = a + w + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); used = true;
      }
      if (!used) continue;
      const n = (w + 1) * (d + 1), pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), tc = new Uint8Array(n * 4); let v = 0;
      for (let j = tj; j <= tj + d; j++) for (let i = ti; i <= ti + w; i++, v++) {
        const k = j * nx + i, i0 = Math.max(i - 1, 0), i2 = Math.min(i + 1, nx - 1), j0 = Math.max(j - 1, 0), j2 = Math.min(j + 1, nz - 1), y = (a, b) => H[b * nx + a] || H[k];
        const gx = (y(i2, j) - y(i0, j)) / (X.v[i2] - X.v[i0]), gz = (y(i, j2) - y(i, j0)) / (Z.v[j2] - Z.v[j0]), l = 127 / Math.hypot(gx, 1, gz);
        pos.set([X.v[i], H[k], Z.v[j]], v * 3); nrm.set([-gx * l, l, -gz * l, 0], v * 4); tc.set(col.subarray(k * 4, k * 4 + 4), v * 4);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(tc, 4, true)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, material); m.receiveShadow = true; group.add(m);
    }
    return group;
  }

  h(x, z) {
    const { X, Z, H } = this; if (!H) return this.natural(x, z);
    const fx = X.at(x), fz = Z.at(z), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * X.n + i;
    return lerp(lerp(H[k], H[k + 1], u), lerp(H[k + X.n], H[k + X.n + 1], u), v);
  }
}

// ---------- what stands on it ----------
export function buildOuter(ctx, terrain, solids, rng) {
  const O = terrain.outer, B = ctx.bufs, h = (x, z) => terrain.h(x, z), trees = [], stat = { houses: 0, tombs: 0, villas: 0, trees: 0 };
  const kept = (x, z, m) => O.keep.some(([p, w]) => polyDist(x, z, p) < w + m);
  const clear = (x, z, m = 2) => !O.apart?.(x, z) && !terrain.padAt(x, z, m + 4) && O.roadDist(x, z) > m && terrain.roadDist(x, z) > m && O.riverEdge(x, z)[0] > 26 && !kept(x, z, m) && !solids.inside(x, z);

  // ---------- paving of the great roads, with a kerb ----------
  ctx.begin(0, 0, 0, 0);
  for (const r of O.roads) {
    const st = []; for (let i = 0; i < r.pts.length - 1; i++) { const [a, b] = [r.pts[i], r.pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = i ? 1 : 0; k <= n; k++) st.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
    const N = st.length, side = (i, o) => { const a = st[Math.max(i - 1, 0)], b = st[Math.min(i + 1, N - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = st[i][0] - ((b[1] - a[1]) / l) * o, z = st[i][1] + ((b[0] - a[0]) / l) * o; return [x, h(x, z) + 0.1, z]; }, W = r.w / 2;
    for (let i = 0; i < N - 1; i++) {
      if (O.inner(...st[i]) && O.inner(...st[i + 1])) continue;
      for (const [a, b, up, buf] of [[-W, 0, 0, B.via], [0, W, 0, B.via], ...(GFX.lean ? [] : [[-W - 0.45, -W, 0.14, B.travertine], [W, W + 0.45, 0.14, B.travertine]])]) { const p = side(i, a), q = side(i, b), s = side(i + 1, b), t = side(i + 1, a); for (const v of [p, q, s, t]) v[1] += up; facing(buf, [0, 1, 0], p, q, s, t); }
    }
  }

  // ---------- houses ----------
  const nearest = (x, z) => { let b = 0, bd = Infinity; DISTRICTS2.forEach((d, i) => { const q = (x - d[0]) ** 2 + (z - d[1]) ** 2; if (q < bd) { bd = q; b = i; } }); return b; };
  const density = (x, z) => {
    if (O.garden(x, z) > -14) return 0;
    const li = edge(LIMIT, x, z); if (li < -340) return 0;
    if (li < 0) return O.roadDist(x, z) < 45 ? 0.4 * (1 + li / 340) : 0; // a straggle of houses along the roads outside
    return (0.76 + 0.22 * smooth(0, 200, li)) * (GFX.lean ? 0.72 : 0.94);
  };
  const house = (x0, x1, z0, z1, lo, centre, tall) => {
    const storeys = 2 + Math.floor(rng() * rng() * tall), gy = centre + 3.6, yb = lo - 1, yt = gy + (storeys - 1) * 3.1, wall = B['plaster' + Math.floor(rng() * ctx.plasterCount)], uo = rng() < 0.5 ? 0 : 0.5, n = stat.houses;
    [[[x0, z1], [x1, z1]], [[x1, z0], [x0, z0]], [[x1, z1], [x1, z0]], [[x0, z0], [x0, z1]]].forEach(([[ax, az], [bx, bz]], si) => {
      const nb = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3.2)) / 2, u4 = ((n * 7 + si * 3) % 4) / 4, v4 = ((n * 5) % 4) / 4;
      B.shop.quad([ax, yb, az], [bx, yb, bz], [bx, gy, bz], [ax, gy, az], [uo, 0, uo + nb, 1]);
      wall.quad([ax, gy, az], [bx, gy, bz], [bx, yt, bz], [ax, yt, az], [u4, v4, u4 + nb / 2, v4 + (storeys - 1) / 4]);
    });
    const w = x1 - x0, d = z1 - z0, band = (y0, y1, o) => box(B.stucco, x0 - o, x1 + o, y0, y1, z0 - o, z1 + o, { bottom: true });
    if (!GFX.lean) { band(gy - 0.12, gy + 0.12, 0.17); band(yt - 0.3, yt, 0.24); } // string course and eaves
    if (rng() < 0.8) gable(B.roof, B.stucco, x0, x1, yt, z0, z1, { rise: Math.min(w, d) * 0.19, over: 0.5, alongX: w > d });
    else { // a flat roof to sit on, with a room built up there
      B.stucco.quad([x0, yt + 0.02, z1], [x1, yt + 0.02, z1], [x1, yt + 0.02, z0], [x0, yt + 0.02, z0]);
      if (!GFX.lean) for (const [a, b, c, e] of [[x0, x1, z1 - 0.25, z1], [x0, x1, z0, z0 + 0.25], [x0, x0 + 0.25, z0, z1], [x1 - 0.25, x1, z0, z1]]) box(B.stucco, a, b, yt, yt + 0.9, c, e);
      if (w > 7 && d > 7) { const px = x0 + 1 + rng() * (w - 7), pz = z0 + 1 + rng() * (d - 7); box(B.stucco, px, px + 5, yt, yt + 2.5, pz, pz + 5, { top: false }); gable(B.roof, B.stucco, px, px + 5, yt + 2.5, pz, pz + 5, { rise: 0.9, over: 0.35 }); }
    }
    for (const [s, z] of [[1, z1], [-1, z0]]) { // what stands out over the street
      if (Math.abs(z) < BD / 2 - 0.1) continue; const pick = rng();
      if (pick < 0.12 && w > 7 && !GFX.lean) { // a covered pavement on piers
        const np = Math.max(2, Math.round(w / 3.4)), a = z + s * 1.7, b = z + s * 2.2; for (let k = 0; k <= np; k++) { const x = x0 + 0.3 + ((w - 0.6) * k) / np; box(B.stucco, x - 0.27, x + 0.27, yb, gy - 0.1, Math.min(a, b), Math.max(a, b), { top: false }); }
        B.roof.quad([x0, gy + 0.35, z], [x1, gy + 0.35, z], [x1, gy - 0.15, z + s * 2.45], [x0, gy - 0.15, z + s * 2.45]);
      } else if (pick < 0.62) B.roof.quad([x0 + 0.2, gy + 0.15, z], [x1 - 0.2, gy + 0.15, z], [x1 - 0.2, gy - 0.45, z + s * 1.5], [x0 + 0.2, gy - 0.45, z + s * 1.5]);
      if (storeys >= 3 && w > 6 && rng() < 0.35) { const v = gy + 3.05, q = [z, z + s].sort((p, r) => p - r), e = [z + s * 0.92, z + s].sort((p, r) => p - r); box(B.wood, x0 + 1, x1 - 1, v - 0.18, v, ...q, { bottom: true }); box(B.wood, x0 + 1, x1 - 1, v, v + 0.95, ...e); }
    }
    ctx.solid(x0, x1, z0, z1, yt); stat.houses++;
  };
  const BW = 44, BD = 27, ST = 5;
  // Lanes between the blocks, laid over the lie of the land.
  const LT = GFX.lean ? 14 : 7, lane = (x0, x1, z0, z1) => {
    const n = Math.max(1, Math.round((x1 - x0) / LT)), m = Math.max(1, Math.round((z1 - z0) / LT));
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const X = [lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n)], Z = [lerp(z0, z1, k / m), lerp(z0, z1, (k + 1) / m)], c = ctx.toWorld((X[0] + X[1]) / 2, 0, (Z[0] + Z[1]) / 2);
      if (terrain.padAt(c[0], c[2], 1) || O.roadDist(c[0], c[2]) < 1 || terrain.roadDist(c[0], c[2]) < 1 || O.inner(c[0], c[2]) || O.riverEdge(c[0], c[2])[0] < 26 || kept(c[0], c[2], 1) || O.garden(c[0], c[2]) > -4) continue;
      const P = (x, z) => { const p = ctx.toWorld(x, 0, z); return [x, h(p[0], p[2]) + 0.09, z]; }; facing(B.via, [0, 1, 0], P(X[0], Z[1]), P(X[1], Z[1]), P(X[1], Z[0]), P(X[0], Z[0]));
    }
  };
  // A lot without a house: a walled plot with vegetable beds and a few fruit trees.
  const plot = (x0, x1, z0, z1, lo, hi) => {
    const a = x0 + 0.8, b = x1 - 0.8, c = z0 + 0.8, e = z1 - 0.8, at = (x, z) => { const p = ctx.toWorld(x, 0, z); return h(p[0], p[2]); };
    if (GFX.lean) { if (hi - lo < 1.6) { box(B.stucco, a, b, lo - 0.5, hi + 0.3, c, e, { top: false }); B.greens.quad([a, hi + 0.3, e], [b, hi + 0.3, e], [b, hi + 0.3, c], [a, hi + 0.3, c]); ctx.solid(a, b, c, e, hi + 0.3); } } // a phone gets a raised bed
    else if (hi - lo < 2.4) {
      for (const [p, q, r, s] of [[a, b, c, c + 0.35], [a, b, e - 0.35, e], [a, a + 0.35, c, e], [b - 0.35, b, c, e]]) box(B.stucco, p, q, lo - 0.5, hi + 1.5, r, s); ctx.solid(a, b, c, e, hi + 1.5);
      const w = 2.4, n = Math.max(2, Math.floor((e - c - 2) / w)); for (let k = 0; k < n; k++) { const z = c + 1.4 + k * w; box(k % 3 ? B.greens : B.soil, a + 1.2, b - 1.2, lo - 0.4, Math.max(at(a, z), at(b, z)) + (k % 3 ? 0.4 : 0.16), z, z + w - 1.1); }
    }
    for (let k = GFX.lean ? +(rng() < 0.22) : +(rng() < 0.75); k > 0; k--) { const x = lerp(a + 2, b - 2, rng()), z = lerp(c + 2, e - 2, rng()), p = ctx.toWorld(x, 0, z); trees.push([rng() < 0.55 ? 'olive' : 'oak', p[0], h(p[0], p[2]) - 0.15, p[2], 0.5 + rng() * 0.3]); }
  };
  DISTRICTS2.forEach(([sx, sz, brg], k) => {
    const a = rotY(brg), cos = Math.cos(a), sin = Math.sin(a);
    for (let i = -34; i <= 34; i++) for (let j = -50; j <= 50; j++) {
      const lx = i * (BW + ST), lz = j * (BD + ST), wx = sx + lx * cos + lz * sin, wz = sz - lx * sin + lz * cos, { x0, x1, z0, z1 } = O.in;
      if (wx < OUTER.minX + 300 || wx > OUTER.maxX - 150 || wz < OUTER.minZ + 300 || wz > OUTER.maxZ - 300 || (wx > x0 + 30 && wx < x1 - 30 && wz > z0 + 30 && wz < z1 - 30) || nearest(wx, wz) !== k) continue;
      const den = density(wx, wz); if (den <= 0) continue;
      ctx.begin(wx, 0, wz, a); const inTown = edge(LIMIT, wx, wz) > 0;
      if (inTown) { lane(-BW / 2 - ST / 2, BW / 2 + ST / 2, BD / 2 + 0.6, BD / 2 + ST - 0.6); lane(BW / 2 + 0.6, BW / 2 + ST - 0.6, -BD / 2 - 0.6, BD / 2 + 0.6); }
      const n = rng() < 0.45 ? 2 : 3, cuts = [-BW / 2]; for (let c = 1; c < n; c++) cuts.push(-BW / 2 + (BW * (c + (rng() - 0.5) * 0.4)) / n); cuts.push(BW / 2);
      for (let c = 0; c < n; c++) for (const [q0, q1] of rng() < 0.55 ? [[-BD / 2, 0], [0, BD / 2]] : [[-BD / 2, BD / 2]]) {
        const bare = rng() > den; if (bare && !inTown) continue;
        let ok = true, lo = Infinity, hi = -Infinity;
        for (let u = 0; u <= 3 && ok; u++) for (let v = 0; v <= 3 && ok; v++) { const p = ctx.toWorld(lerp(cuts[c] + 1.3, cuts[c + 1] - 1.3, u / 3), 0, lerp(q0 + 1.3, q1 - 1.3, v / 3)); // a little inside the lot: houses share their walls
          if (!clear(p[0], p[2], 2.5)) ok = false; else { const y = h(p[0], p[2]); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
        if (ok && bare) { if (cuts[c + 1] - cuts[c] > 6) plot(cuts[c], cuts[c + 1], q0, q1, lo, hi); } else if (ok && hi - lo < 8) house(cuts[c], cuts[c + 1], q0, q1, lo, (lo + hi) / 2, edge(LIMIT, wx, wz) > 300 ? 4.6 : 3);
      }
    }
  });

  // ---------- the boundary stones, and the hut of the customs men ----------
  for (const r of O.roads) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az); let was = edge(LIMIT, ax, az);
    for (let u = 4; u < L; u += 4) {
      const x = lerp(ax, bx, u / L), z = lerp(az, bz, u / L), now = edge(LIMIT, x, z), crossed = was > 0 && now <= 0; was = now; if (!crossed) continue;
      const turn = Math.atan2(bx - ax, bz - az); // +z looks out along the road
      for (const s of both) {
        const o = s * (r.w / 2 + 1.6), px = x + Math.cos(turn) * o, pz = z - Math.sin(turn) * o; if (terrain.padAt(px, pz, 1) || O.riverEdge(px, pz)[0] < 20) continue;
        ctx.begin(px, h(px, pz), pz, turn); box(B.travertine, -0.55, 0.55, -0.6, 0.2, -0.4, 0.4); box(B.travertine, -0.42, 0.42, 0.2, 1.9, -0.26, 0.26); ctx.solid(-0.5, 0.5, -0.35, 0.35, 1.9);
        frieze(ctx, 'IMP CAESAR M AVRELIVS', 0.27, 1.5, 1.66, 0.74); frieze(ctx, 'ET COMMODVS AVG', 0.27, 1.2, 1.36, 0.7);
      }
      const o = r.w / 2 + 9, hx = x + Math.cos(turn) * o, hz = z - Math.sin(turn) * o; if (!clear(hx, hz, 4)) continue;
      ctx.begin(hx, h(hx, hz), hz, turn - Math.PI / 2); box(B.plain0 ?? B.stucco, -5, 5, -1.5, 3.4, -3, 3, { top: false }); gable(B.roof, B.stucco, -5, 5, 3.4, -3, 3, { rise: 1.2, over: 0.5, alongX: true }); B.door.quad([-0.8, 0, 3.02], [0.8, 0, 3.02], [0.8, 2.3, 3.02], [-0.8, 2.3, 3.02], [0, 0, 1, 1]);
      B.roof.quad([-5, 2.5, 5.6], [5, 2.5, 5.6], [5, 3.2, 3], [-5, 3.2, 3]); for (const p of [-4.7, -1.6, 1.6, 4.7]) { limb(B.wood, [p, -0.5, 5.3], [p, 2.6, 5.3], 0.1); } ctx.solid(-5, 5, -3, 3, 3.4);
    }
  }

  // ---------- tombs along the roads outside ----------
  for (const r of O.roads) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    for (const s of both) for (let u = 6 + rng() * 10; u < L - 6;) {
      const kind = rng(), w = kind < 0.12 ? 15 : kind < 0.2 ? 9 : 5 + rng() * 2.5, off = r.w / 2 + 2.4 + w / 2 + rng() * 1.5, x = ax + tx * u - tz * s * off, z = az + tz * u + tx * s * off, li = edge(LIMIT, x, z);
      u += w + 2 + rng() * rng() * 34 * (1 + Math.max(0, -li - 350) / 500);
      if (li > -25 || li < -900 || Math.abs(x) > 2820 || O.inner(x, z) || !clear(x, z, w / 2) || !clear(x + tx * w / 2, z + tz * w / 2, 1)) continue;
      ctx.begin(x, h(x, z), z, Math.atan2(tz * s, -tx * s)); tomb(kind, w); stat.tombs++;
    }
  }
  function tomb(kind, w) { // the front is on +z, towards the road
    const a = w / 2, brick = rng() < 0.6 ? B.brick : B.travertine;
    if (kind < 0.12) { // a round tomb under a mound of earth
      const n = 26, R = a, H = 4.5 + rng() * 2, P = (q, f, y) => [Math.sin(f) * q, y, Math.cos(f) * q];
      box(B.travertine, -R - 0.4, R + 0.4, -2, 1.1, -R - 0.4, R + 0.4);
      for (let k = 0; k < n; k++) { const f = (k / n) * TAU, g = ((k + 1) / n) * TAU, m = (f + g) / 2, out = [Math.sin(m), 0, Math.cos(m)]; for (const [q, y0, y1, buf] of [[R * 0.96, 1.1, H, B.ashlar], [R, H, H + 0.7, B.fine]]) facing(buf, out, P(q, f, y0), P(q, g, y0), P(q, g, y1), P(q, f, y1)); facing(B.greens, [0, 1, 0], P(R, f, H + 0.7), P(R, g, H + 0.7), P(0.4, g, H + 3.4), P(0.4, f, H + 3.4)); }
      B.door.quad([-0.7, 1.1, R * 0.96 + 0.03], [0.7, 1.1, R * 0.96 + 0.03], [0.7, 3.1, R * 0.96 + 0.03], [-0.7, 3.1, R * 0.96 + 0.03], [0, 0, 1, 1]); ctx.solid(-R, R, -R, R, H + 1);
    } else if (kind < 0.2) { // a tower in two stages
      box(brick, -a * 0.7, a * 0.7, -2, 5, -a * 0.7, a * 0.7); box(B.travertine, -a * 0.78, a * 0.78, 5, 5.5, -a * 0.78, a * 0.78, { bottom: true }); box(brick, -a * 0.5, a * 0.5, 5.5, 10, -a * 0.5, a * 0.5); gable(B.roof, brick, -a * 0.5, a * 0.5, 10, -a * 0.5, a * 0.5, { rise: 1.6, over: 0.3 }); ctx.solid(-a * 0.7, a * 0.7, -a * 0.7, a * 0.7, 10);
    } else if (kind < 0.42) { // an altar on steps
      const b = Math.min(a, 2.2); box(B.travertine, -b - 0.6, b + 0.6, -1.5, 0.4, -b - 0.2, b + 0.2); box(B.travertine, -b - 0.2, b + 0.2, 0.4, 0.8, -b + 0.2, b - 0.2); box(B.fine, -b + 0.2, b - 0.2, 0.8, 3, -b + 0.7, b - 0.7); box(B.fine, -b, b, 3, 3.35, -b + 0.5, b - 0.5, { bottom: true }); for (const s of both) { box(B.fine, s * (b - 0.35) - 0.25, s * (b - 0.35) + 0.25, 3.35, 3.8, -b + 0.6, b - 0.6); } if (!GFX.lean) frieze(ctx, 'DIS MANIBVS', b - 0.68, 2.2, 2.55, b * 1.5); ctx.solid(-b, b, -b + 0.3, b - 0.3, 3.4);
    } else { // a small brick house for the family's ashes
      const d = a * (0.9 + rng() * 0.4), H = 3.4 + rng() * 1.8; box(brick, -a, a, -2, H, -d, d, { top: false }); gable(B.roof, brick, -a, a, H, -d, d, { rise: a * 0.42, over: 0.35 }); box(B.travertine, -a - 0.12, a + 0.12, -2, 0.35, -d - 0.12, d + 0.12);
      for (const s of both) box(B.travertine, s * a - 0.22, s * a + 0.22, 0.35, H, d - 0.3, d + 0.1); box(B.travertine, -0.95, 0.95, 0.35, 2.6, d, d + 0.1); B.door.quad([-0.6, 0.35, d + 0.12], [0.6, 0.35, d + 0.12], [0.6, 2.2, d + 0.12], [-0.6, 2.2, d + 0.12], [0, 0, 1, 1]); box(B.fine, -0.9, 0.9, 2.75, 3.25, d, d + 0.08); ctx.solid(-a, a, -d, d, H);
    }
  }

  // ---------- farms and villas ----------
  // The land round a farm: vines on their props, corn, beans and cabbages, each field inside its hedge.
  function fields(kind) {
    for (const [cx, cz] of [[48, -14], [-48, -14], [48, 34], [-48, 34], [0, 48]]) {
      const W = 25, D = 20, at = (x, z) => { const p = ctx.toWorld(x, 0, z); return h(p[0], p[2]) - ctx.gy; }; let ok = true;
      for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = ctx.toWorld(cx + u * W, 0, cz + v * D); if (O.inner(p[0], p[2]) || O.garden(p[0], p[2]) > -4 || edge(LIMIT, p[0], p[2]) > -20 || !clear(p[0], p[2], 2)) ok = false; } if (!ok) continue;
      const wide = GFX.lean ? 1.7 : 1, row = (buf, z, w, y0, y1, n = GFX.lean ? 2 : 5) => { for (let k = 0; k < n; k++) { const a = cx - W + 2 + ((2 * W - 4) * k) / n, b = a + (2 * W - 4) / n, y = [at(a, z), at(b, z)], q = (x, yy, zz) => [x, yy, zz], [ya, yb] = y; for (const s of both) buf.quad(q(a, ya + y0, z + s * w), q(b, yb + y0, z + s * w), q(b, yb + y1, z + s * w * 0.7), q(a, ya + y1, z + s * w * 0.7)); buf.quad(q(a, ya + y1, z + w * 0.7), q(b, yb + y1, z + w * 0.7), q(b, yb + y1, z - w * 0.7), q(a, ya + y1, z - w * 0.7)); } };
      const c = kind++ % 4;
      if (c === 0) for (let z = -D + 3; z < D - 2; z += 3.2 * wide) { row(B.greens, cz + z, 0.42, 0.55, 1.7); if (!GFX.lean) for (let x = -W + 2; x <= W - 2; x += 5.1) limb(B.wood, [cx + x, at(cx + x, cz + z) - 0.2, cz + z], [cx + x, at(cx + x, cz + z) + 1.95, cz + z], 0.05); }
      else if (c === 1) for (let z = -D + 3.4; z < D - 2; z += 3.6 * wide) row(B.corn, cz + z, 1.78 * wide, 0, 0.95);
      else for (let z = -D + 2.6; z < D - 2; z += 2.4 * wide) row((z * 10 | 0) % 3 ? B.greens : B.soil, cz + z, 0.75 * wide, 0, (z * 10 | 0) % 3 ? 0.45 : 0.15);
      for (const [a, b, alongX] of [[-D, 0, true], [D, 0, true], [-W, 0, false], [W, 0, false]]) { const L = alongX ? W : D, hn = GFX.lean ? 3 : 5; for (let k = 0; k < hn; k++) { const p = -L + (2 * L * k) / hn, q = p + (2 * L) / hn; if (alongX && a > 0 && k === hn >> 1) continue; const [x0, x1, z0, z1] = alongX ? [cx + p, cx + q, cz + a - 0.45, cz + a + 0.45] : [cx + a - 0.45, cx + a + 0.45, cz + p, cz + q], y = at((x0 + x1) / 2, (z0 + z1) / 2); box(B.greens, x0, x1, y - 0.8, y + 1.25, z0, z1); ctx.solid(x0, x1, z0, z1, y + 1.25); } }
    }
  }
  for (let t = 0; t < 1500 && stat.villas < 46; t++) {
    const x = lerp(-2850, 2500, rng()), z = lerp(-2850, 2650, rng()), li = edge(LIMIT, x, z), g = O.garden(x, z); if (O.inner(x, z) || !(li < -110 && li > -1100)) continue;
    if (g > 0 || [[0, 0], [30, 30], [-30, 30], [30, -30], [-30, -30], [42, 0], [-42, 0], [0, 42], [0, -42]].some(([a, b]) => !clear(x + a, z + b, 5)) || Math.abs(h(x + 25, z) - h(x - 25, z)) + Math.abs(h(x, z + 25) - h(x, z - 25)) > 5) continue;
    if (villas.some((v) => Math.hypot(v[0] - x, v[1] - z) < 210)) continue;
    villas.push([x, z]); ctx.begin(x, h(x, z), z, rng() * TAU); villa(ctx, trees, rng); fields(rng() * 4 | 0); stat.villas++;
  }

  // ---------- trees: thick in the gardens, in clumps and lines over the country ----------
  const want = trees.length + (GFX.lean ? 700 : 2300);
  for (let t = 0; t < 26000 && trees.length < want; t++) {
    const x = lerp(-2950, 2700, rng()), z = lerp(-2950, 2750, rng()); if (O.inner(x, z)) continue;
    const g = O.garden(x, z), li = edge(LIMIT, x, z), mound = Math.hypot((x - MOUND[0]) / MOUND[2], (z - MOUND[1]) / MOUND[3]) < 1.15; if (mound) continue;
    const keep = g > 4 ? 1 : li < -30 ? 0.05 + 0.4 * smooth(0.52, 0.66, fbm(x / 210 + 9, z / 210)) : 0.03; if (rng() > keep || !clear(x, z, 4)) continue;
    let near = false; for (let q = 0; q < 6 && !near; q++) near = solids.inside(x + Math.cos(q) * 4.5, z + Math.sin(q) * 4.5); if (near) continue;
    const p = rng(); trees.push([g > 4 ? (p < 0.4 ? 'cypress' : p < 0.75 ? 'pine' : 'oak') : p < 0.15 ? 'cypress' : p < 0.4 ? 'pine' : p < 0.7 ? 'olive' : 'oak', x, h(x, z) - 0.15, z, 0.75 + rng() * 0.55]);
  }
  for (const t of trees) solids.addOBB(t[1], t[3], 0.3, 0.3, 0, t[2] + 4);
  for (const m of farTrees(ctx, trees, rng)) ctx.extras.push(m);
  stat.farms = villas; stat.trees = trees.length; return stat;
}
const villas = [];

// A country house round a court, with a porch in front, a farm wing and a walled garden behind.
export function villa(ctx, trees, rng) {
  const B = ctx.bufs, W = 17, D = 14, wing = (x0, x1, z0, z1, H, along) => { box(B.plain1 ?? B.stucco, x0, x1, -2.5, H, z0, z1, { top: false }); box(B.dress, x0 - 0.06, x1 + 0.06, -2.5, 0.9, z0 - 0.06, z1 + 0.06, { top: false }); gable(B.roof, B.stucco, x0, x1, H, z0, z1, { rise: Math.min(x1 - x0, z1 - z0) * 0.2, over: 0.6, alongX: along }); ctx.solid(x0, x1, z0, z1, H); };
  wing(-W, W, D - 7, D, 5.6, true); wing(-W, W, -D, -D + 7, 7.4, true); wing(-W, -W + 7, -D + 7, D - 7, 5, false); wing(W - 7, W, -D + 7, D - 7, 5, false);
  for (const [x0, x1, y, z] of [[-W, W, 3.4, D + 0.03]]) for (let x = x0 + 2.2; x < x1 - 1; x += 3.4) { if (Math.abs(x) < 2.6) continue; B.dark.quad([x, y - 0.6, z], [x + 1, y - 0.6, z], [x + 1, y + 0.6, z], [x, y + 0.6, z]); }
  B.door.quad([-1.1, 0, D + 0.05], [1.1, 0, D + 0.05], [1.1, 3, D + 0.05], [-1.1, 3, D + 0.05], [0, 0, 1, 1]);
  box(B.travertine, -9, 9, -1.5, 0.3, D, D + 4.2); ctx.solid(-9, 9, D, D + 4.2, 0.3); for (let i = 0; i < 6; i++) ctx.column(-8 + i * 3.2, 0.3, D + 3.5, 3.6, 0.45, 1); B.roof.quad([-9.6, 4, D + 4.8], [9.6, 4, D + 4.8], [9.6, 5.3, D], [-9.6, 5.3, D]);
  for (const s of both) { box(B.brick, s * W - 0.25, s * W + 0.25, -2, 2.2, -D - 24, -D); ctx.solid(s * W - 0.25, s * W + 0.25, -D - 24, -D, 2.2); for (let k = 0; k < 4; k++) { const p = ctx.toWorld(s * 10, 0, -D - 4 - k * 5.4); trees.push(['cypress', p[0], ctx.terrain.h(p[0], p[2]) - 0.1, p[2], 0.6 + rng() * 0.25]); } }
  box(B.brick, -W, W, -2, 2.2, -D - 24.25, -D - 23.75); ctx.solid(-W, W, -D - 24.25, -D - 23.75, 2.2);
}
