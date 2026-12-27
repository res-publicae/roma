import * as THREE from 'three';
import { GFX } from './device.js';
import { GeoBuf, box, limb } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { jars, rafter, hanging } from './fittings.js';
import { drape } from './city.js';
import { adorn, stands } from './ornaments.js';
import { mulberry32 } from './util.js';

// The smallest things on the house fronts, made only while the visitor is near: rows of tiles along the eaves, rafters, brackets,
// signs, and goods set out between the shops. All of it is invented. The builders only note down where each wall stands (a few
// numbers); its shapes are made from that when the visitor comes within GFX.nearby metres, a little in every picture, and thrown away behind.
// Goods stand within half a metre of the wall and stop a walker; the rest is on the walls or hangs above head height.

const CELL = 40, LEAN = GFX.lean, SLOPE = 0.36, TAU = 2 * Math.PI, NEEDS = ['roof', 'wood', 'plank', 'clay', 'void', 'greens', 'cloth', 'painted', 'fresco', 'sand', 'shutter', 'cast', 'awning', 'awningRed', 'travertine', 'fine', 'bronze'];

export class Nearby {
  constructor(scene, bufs, ground, upload, solids) {
    this.scene = scene; this.solids = solids; this.ground = ground; ground.blocked = (x, z, y) => solids.at(x, z).some((s) => { if (s.goods) return false; const t = s.fn(x, z); return t > y + 0.5 && (s.thick === undefined || t - s.thick < y + 1.8); }); this.upload = upload; this.cells = new Map(); this.on = true; this.job = null; this.changed = () => {};
    this.ctx = { matrix: new THREE.Matrix4(), solids: true }; this.bufs = Object.fromEntries(NEEDS.map((k) => [k, new GeoBuf(this.ctx, bufs[k].material, bufs[k].tu, bufs[k].tv)])); this.stats = { walls: 0, cells: 0, triangles: 0, longest: 0 };
  }

  // Notes down a wall: { a, c } its ends, `ref` a point inside, and what there is on it.
  wall(w) {
    const x = (w.a[0] + w.c[0]) / 2, z = (w.a[1] + w.c[1]) / 2, key = Math.floor(x / CELL) * 4096 + Math.floor(z / CELL) + (w.kind ? 2 ** 26 : 0); // the carving on monuments (ornaments.js) goes in squares of its own, made from a little nearer
    let s = this.cells.get(key); if (!s) this.cells.set(key, (s = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y1: -Infinity, walls: [], meshes: null, reach: w.kind ? Math.min(55, GFX.nearby) : GFX.nearby }));
    for (const p of [w.a, w.c]) { s.x0 = Math.min(s.x0, p[0]); s.x1 = Math.max(s.x1, p[0]); s.z0 = Math.min(s.z0, p[1]); s.z1 = Math.max(s.z1, p[1]); } s.y1 = Math.max(s.y1, w.yt); s.walls.push(w); this.stats.walls++;
  }

  #away(s, p) { return Math.hypot(Math.max(s.x0 - p.x, 0, p.x - s.x1), Math.max(s.z0 - p.z, 0, p.z - s.z1), Math.max(0, p.y - s.y1)); }
  #next(eye) { let best = null, bd = this.on ? Infinity : 0; for (const s of this.cells.values()) if (!s.meshes) { const d = this.#away(s, eye); if (d < bd && d < s.reach) { bd = d; best = s; } } return best && [best, bd]; }

  // Called before every picture. `spare`: how many milliseconds it may take.
  update(eye, spare = GFX.lean ? 2 : 2.5) {
    const t0 = performance.now(), most = spare * 3;
    if (!this.at || this.at.distanceTo(eye) > 2) { // no need to look round again before the eye has moved
      this.at = eye.clone(); this.idle = false; for (const s of this.cells.values()) if (s.meshes && this.#away(s, eye) > s.reach * 1.3) this.#drop(s);
    }
    while (this.job || !this.idle) {
      if (!this.job) { const n = this.#next(eye); if (!n) { this.idle = true; if (this.fresh) { this.fresh = false; this.changed(); } break; } this.job = { s: n[0], i: 0 }; if (n[1] < 12) spare = most; } // right beside the visitor: sooner
      const { job } = this;
      if (job.i < job.s.walls.length) { const w = job.s.walls[job.i++]; (w.kind ? adorn : dress)(this.bufs, this.ctx, w, this.ground); } else { this.#put(job.s); this.job = null; }
      if (performance.now() - t0 > spare) break;
    }
    this.stats.longest = Math.max(this.stats.longest, performance.now() - t0);
  }
  settle(eye) { this.at = null; this.update(eye, Infinity); }

  #put(s) {
    s.meshes = []; this.fresh = true; this.stats.cells++; this.block(s);
    for (const k in this.bufs) for (const m of this.bufs[k].build(k)) {
      m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); m.matrixAutoUpdate = false; m.userData.n = m.geometry.index.count / 3; this.stats.triangles += m.userData.n; this.upload(m, true); this.scene.add(m); s.meshes.push(m);
    }
  }
  // The goods of a square get in a walker's way as long as they are there.
  block(s) {
    s.solid = []; for (const w of s.walls) for (const g of plan(w, this.ground)) if (g.goods) { const [half, deep] = GOODS[g.goods], F = frame(w.a, w.c, 0, w.ref), p = F.P(g.u, 0, deep / 2); s.solid.push(this.solids.addOBB(p[0], p[2], half, deep / 2 + 0.05, Math.atan2(-F.tz, F.tx), g.y + 1.6)); }
    for (const w of s.walls) if (w.stands) { const F = frame(w.a, w.c, 0, w.ref); for (const t of stands(w, F, this.ground)) s.solid.push(this.solids.addOBB(t.x, t.z, 0.26, 0.26, 0, t.y + 1.05)); }
    for (const o of s.solid) o.goods = true;
  }
  #drop(s) { for (const o of s.solid) this.solids.remove(o); for (const m of s.meshes) { this.scene.remove(m); m.geometry.dispose(); this.stats.triangles -= m.userData.n; } s.meshes = null; this.stats.cells--; this.stale = true; }
  set(on) { this.on = on; this.at = null; this.job = null; for (const k in this.bufs) this.bufs[k].seal(); if (!on) for (const s of this.cells.values()) if (s.meshes) this.#drop(s); this.changed(); }
  *meshes() { for (const s of this.cells.values()) if (s.meshes) yield* s.meshes; }
}

// Half-round cover tiles running down a roof edge: from `w0` (up the slope) to `w1` (the eaves), height given by `y(w)`.
function covers(B, F, u0, u1, w0, w1, y, seed) {
  const R = mulberry32(seed), n = Math.max(1, Math.round((u1 - u0) / (LEAN ? 0.45 : 0.3))), p = (u1 - u0) / n, r = LEAN ? 0.1 : 0.078, m = LEAN ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const c = u0 + p * (i + 0.5) + (R() - 0.5) * 0.025, e = w1 + 0.03 + (R() - 0.5) * 0.05, lift = R() * 0.012, arc = (w, k) => { const a = (k / m) * Math.PI; return F.P(c - Math.cos(a) * r, y(w) + 0.004 + lift + Math.sin(a) * r, w); };
    B.roof.sheet([w0, e].map((w) => Array.from({ length: m + 1 }, (_, k) => arc(w, k))), (k, j) => [(k * 0.08) / B.roof.tu, (j ? e - w0 : 0) / B.roof.tv], F.back);
    const mid = F.P(c, y(e) + lift, e - 0.02); for (let k = 0; k < m; k += 2) { const q = [mid, arc(e, k), arc(e, k + 1), arc(e, Math.min(m, k + 2))]; if (F.back) q.reverse(); B.clay.quad(...q); }
  }
}

// A sunk basket or tub of things to sell, round `x`, `z` on the ground at `y`.
function basket(B, x, y, z, r, h, what, R) {
  const m = LEAN ? 6 : 10, ring = (q, v) => Array.from({ length: m + 1 }, (_, k) => [x + Math.sin((k / m) * TAU) * q, y + v, z + Math.cos((k / m) * TAU) * q]);
  B.sand.sheet([ring(r * 0.78, 0), ring(r, h * 0.7), ring(r * 1.04, h), ring(r * 0.9, h), ring(r * 0.86, h * 0.86)], (i, j) => [i / m, j * 0.2]);
  const lump = (a, b, c, s) => { const k = LEAN ? 4 : 6, row = (e, q) => Array.from({ length: k + 1 }, (_, i) => [a + Math.sin((i / k) * TAU) * q * s, b + e * s, c + Math.cos((i / k) * TAU) * q * s]); B[what].sheet([row(-0.5, 0.86), row(0.35, 0.93), row(0.85, 0.5), row(1, 0.02)], (i, j) => [i / k, j * 0.3]); };
  const s = r * 0.33; for (let i = 0; i < (LEAN ? 5 : 8); i++) { const a = i * 2.4, d = i ? r * 0.58 : 0; lump(x + Math.sin(a) * d, y + h * 0.9 + (i ? 0 : s * 0.7), z + Math.cos(a) * d, s * (0.88 + R() * 0.24)); }
}

// Everything on one wall. `lean`: how far a tiled lean-to over the shops stands out; `balcony`: where one begins and ends.
function dress(B, ctx, { a, c, ref, gy, yt, eave, lean, balcony, bays, seed, foot, shops }, ground) {
  const R = mulberry32(seed + 401), F = frame(a, c, 0, ref), L = F.L, n1 = F.P(0, 0, 1), rot = Math.atan2(n1[0] - a[0], n1[2] - a[1]); ctx.matrix.identity();
  if (eave) {
    const y = (w) => yt - w * SLOPE; covers(B, F, 0.02, L - 0.02, eave - 0.62, eave, y, seed + 1);
    for (let i = 0, n = Math.max(1, Math.round(L / (LEAN ? 1.1 : 0.62))); i <= n; i++) { const u = 0.06 + ((L - 0.12) * i) / n; rafter(B.wood, F.P(u, yt - 0.02, 0), F.P(u, y(eave) - 0.015, eave - 0.03), 0.042); }
  }
  if (lean) {
    const y = (w) => gy + 0.15 - w * 0.4, u0 = 0.2, u1 = L - 0.2; covers(B, F, u0, u1, 0.02, lean, y, seed + 2);
    for (let i = 0, n = Math.max(1, Math.round((u1 - u0) / (LEAN ? 1.1 : 0.62))); i <= n; i++) { const u = u0 + 0.05 + ((u1 - u0 - 0.1) * i) / n; rafter(B.wood, F.P(u, y(0) - 0.015, 0), F.P(u, y(lean) - 0.015, lean - 0.03), 0.038); }
    const e = lean - 0.16; limb(B.wood, F.P(u0, y(e) - 0.13, e), F.P(u1, y(e) - 0.13, e), 0.055);
    const k = Math.max(1, bays); for (let i = 0; i <= k; i++) { const u = Math.min(u1 - 0.1, Math.max(u0 + 0.1, (L * i) / k)); limb(B.wood, F.P(u, y(e) - 0.18 - e * 0.55, 0.02), F.P(u, y(e) - 0.17, e), 0.045); } // brackets
  }
  if (balcony) {
    const [u0, u1] = balcony, v = gy + 3.05, n = Math.max(1, Math.round((u1 - u0) / 1.05));
    for (let i = 0; i <= n; i++) { const u = u0 + 0.08 + ((u1 - u0 - 0.16) * i) / n; fbox(B.wood, F, u - 0.06, u + 0.06, v - 0.34, v - 0.18, 0, 1.1); fbox(B.wood, F, u - 0.05, u + 0.05, v, v + 0.99, 1, 1.045); if (i < n) for (const [p, q] of [[0.05, 0.13], [0.45, 0.53], [0.84, 0.93]]) fbox(B.wood, F, u + 0.05, u + (u1 - u0 - 0.16) / n - 0.05, v + p, v + q, 1, 1.03); }
    fbox(B.wood, F, u0 - 0.03, u1 + 0.03, v + 0.95, v + 1.0, 0.89, 1.06);
    for (let i = 0; i < n; i++) { const r = R(), u = u0 + ((u1 - u0) * (i + 0.5)) / n; if (r < 0.3) drape(B.cloth, { ...F, P: (p, q, w) => F.P(p, q, w + 0.96) }, u - 0.4, u + 0.4, v + 1.0, Math.floor(r * 1e4)); else if (r < 0.5) limb(B.wood, F.P(u, v - 0.18, 0.95), F.P(u, v - 0.52, 0.95), 0.012), limb(B.clay, F.P(u, v - 0.52, 0.95), F.P(u, v - 0.7, 0.95), 0.08); }
  }
  for (const { u, y, room, goods, over, trade, t, seed: own } of plan({ a, c, ref, gy, bays, seed, foot, lean, shops }, ground)) { // between the shops
    const o = F.P(u, 0, 0), Q = mulberry32(own); ctx.matrix.makeRotationY(rot).setPosition(o[0], 0, o[2]);
    if (goods) GOODS[goods][2](B, y, Q, { t, room, trade, ctx, o });
    if (over === 'sign') sign(B, y + 2.86, trade, t, Q); else if (over === 'lamp') { const v = y + 2.55; limb(B.cast, [0, v, 0], [0, v + 0.05, 0.34], 0.012); limb(B.cast, [0, v + 0.05, 0.32], [0, v - 0.22, 0.32], 0.006); lathe(B.clay, [[0.03, -0.32], [0.085, -0.29], [0.095, -0.26], [0.07, -0.235], [0.02, -0.22], [0.002, -0.22]], 0, v, 0.32); limb(B.clay, [0, v - 0.27, 0.38], [0, v - 0.25, 0.47], 0.022); }
    else if (over === 'strings') { limb(B.wood, [-0.42, y + 2.45, 0.1], [0.42, y + 2.45, 0.1], 0.02); for (const x of [-0.42, 0.42]) limb(B.wood, [x, y + 2.45, 0], [x, y + 2.45, 0.1], 0.015); for (let k = 0; k < 4; k++) { const x = -0.33 + k * 0.22, buf = B[Q() < 0.6 ? 'clay' : 'greens'], n = LEAN ? 4 : 7; limb(B.sand, [x, y + 2.45, 0.1], [x, y + 2.3, 0.1], 0.008); for (let j = 0; j < n; j++) ball(buf, x + Math.sin(j * 2.4) * 0.035, y + 2.3 - (j * 0.5) / n, 0.1 + Math.cos(j * 2.4) * 0.035, LEAN ? 0.055 : 0.042); } } // onions and greens hung to dry
    else if (over === 'shrine') shrine(B, y + 1.25);
  }
  ctx.matrix.identity();
}

// What stands or hangs at each pier between two shops. It follows from the notes alone, so that it is always the same. `shops`: what is painted in each bay (materials.js).
const TRADES = { 0: ['stools', 'amphorae', 'bowls'], 2: ['amphorae', 'amphorae', 'barrel', 'sacks'], 3: ['rack', 'rack', 'bench'], 4: ['loaves', 'loaves', 'quern', 'sacks', 'firewood'], 6: ['baskets', 'baskets', 'crates'], 7: ['bowls', 'bowls', 'amphorae'], none: ['plant', 'plant', 'bench', 'ladder', 'firewood', 'broom'] };
const ALL = [0, 2, 3, 4, 6, 7, 8, 9, 10], NONE = 'none';
export function plan({ a, c, ref, gy, bays, seed, foot, lean, shops }, ground) {
  if (!bays) return []; const F = frame(a, c, 0, ref), L = F.L, R = mulberry32(seed + 733), out = [];
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(L - 0.5, Math.max(0.5, (L * i) / bays)), p = F.P(u, 0, 0.3), y = ground(p[0], p[2]), [w, o, t, k, m, own] = [R(), R(), R(), R(), R(), Math.floor(R() * 1e9)], room = gy - y;
    if (room < 2.3 || room > 6 || L < 2) continue;
    const sell = shops ? [shops[i], shops[i - 1]].filter((s) => s in TRADES) : [ALL[Math.floor(k * ALL.length)]], trade = sell[sell.length > 1 && k < 0.5 ? 1 : 0] ?? NONE, list = TRADES[trade] ?? TRADES.none; // the shop to one side or the other
    let goods = null, over = null;
    if (y > foot - 1.3 && y < foot + 1.2 && w < 0.72) { goods = list[Math.floor(m * list.length)]; if (goods === 'ladder' && lean) goods = 'broom'; }
    if (goods && [0.75, 1.1, 1.5, 1.95].some((d) => [-0.5, 0, 0.5].some((e) => { const q = F.P(u + e, 0, d); return ground.blocked(q[0], q[2], y); }))) goods = null; // a narrow way stays clear
    if (room > 2.95 && trade !== NONE && o < 0.42) over = 'sign'; else if (room > 2.9 && trade === 6 && o < 0.75) over = 'strings'; else if (room > 2.7 && o > 0.8) over = 'lamp'; else if (trade === NONE && o < 0.22 && goods !== 'ladder') { over = 'shrine'; goods = null; }
    if (goods || over) out.push({ u, y, room, goods, over, trade, t, seed: own });
  }
  return out;
}

// A turned shape round an upright axis: `prof` is a list of [radius, height].
const lathe = (buf, prof, x, y, z, m = LEAN ? 7 : 12) => buf.sheet(prof.map(([r, v]) => Array.from({ length: m + 1 }, (_, k) => [x + Math.sin((k / m) * TAU) * r, y + v, z + Math.cos((k / m) * TAU) * r])), (i, j) => [(i / m) * Math.max(...prof.map((p) => p[0])) * 6 / buf.tu, prof[j][1] / buf.tv]);
const ball = (buf, x, y, z, r) => lathe(buf, [[0.02 * r, -r], [0.8 * r, -0.6 * r], [r, 0], [0.75 * r, 0.66 * r], [0.02 * r, r]], x, y, z, LEAN ? 4 : 6);

// Each kind: half its width, how far it stands out from the wall, and how it is made, with the wall at z = 0 and the street towards +z.
const GOODS = {
  amphorae: [0.5, 0.44, (B, y, R, { ctx, o }) => { const m = ctx.matrix, e = m.elements; m.setPosition(o[0] + e[8] * 0.24, 0, o[2] + e[10] * 0.24); jars(B, 0.34, 0.2, y - 0.04, R, true); m.setPosition(o[0], 0, o[2]); }],
  baskets: [0.47, 0.46, (B, y, R, { t }) => { const k = Math.floor(t * 3); basket(B, -0.25, y, 0.24, 0.21, 0.3, ['greens', 'clay', 'sand'][k], R); basket(B, 0.24, y, 0.22, 0.19, 0.26, ['clay', 'sand', 'greens'][k], R); }],
  loaves: [0.47, 0.44, (B, y, R) => { for (const s of [-0.38, 0.38]) box(B.wood, s - 0.03, s + 0.03, y - 0.1, y + 0.62, 0.08, 0.38, { top: false }); box(B.shutter, -0.46, 0.46, y + 0.62, y + 0.67, 0.04, 0.43, { bottom: true }); for (let k = 0; k < 8; k++) if (R() < 0.85) lathe(B.sand, [[0.075, 0], [0.09, 0.03], [0.06, 0.065], [0.002, 0.075]], -0.34 + (k % 4) * 0.225, y + 0.67, k < 4 ? 0.14 : 0.33, LEAN ? 5 : 8); }],
  bench: [0.5, 0.4, (B, y, R, { t }) => { box(B.shutter, -0.48, 0.48, y + 0.4, y + 0.46, 0.05, 0.38, { bottom: true }); for (const s of [-0.4, 0.4]) box(B.wood, s - 0.035, s + 0.035, y - 0.1, y + 0.4, 0.08, 0.35, { top: false }); if (t < 0.4) basket(B, 0.2, y + 0.46, 0.21, 0.13, 0.16, 'sand', R); }],
  crates: [0.34, 0.5, (B, y) => { box(B.plank, -0.3, 0.28, y - 0.1, y + 0.42, 0.03, 0.46); box(B.plank, -0.2, 0.2, y + 0.42, y + 0.72, 0.06, 0.38); for (const s of [0.06, 0.28]) box(B.wood, -0.32, 0.3, y + s, y + s + 0.06, 0.46, 0.48); }],
  ladder: [0.24, 0.48, (B, y, R, { room }) => { const h = Math.min(2.9, room - 0.4); for (const s of [-0.2, 0.2]) limb(B.wood, [s, y - 0.03, 0.44], [s, y + h, 0.05], 0.026); for (let v = 0.3; v < h - 0.1; v += 0.3) { const z = 0.44 - (0.39 * v) / h; limb(B.wood, [-0.2, y + v, z], [0.2, y + v, z], 0.016); } }],
  stools: [0.5, 0.5, (B, y) => { lathe(B.shutter, [[0.2, 0.6], [0.235, 0.6], [0.235, 0.64], [0.002, 0.64]], -0.2, y, 0.25); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; limb(B.wood, [-0.2 + Math.sin(a) * 0.18, y - 0.04, 0.25 + Math.cos(a) * 0.18], [-0.2 + Math.sin(a) * 0.1, y + 0.6, 0.25 + Math.cos(a) * 0.1], 0.018); }
    for (const [x, z] of [[-0.29, 0.21], [-0.13, 0.31]]) lathe(B.clay, [[0.02, 0], [0.04, 0.03], [0.045, 0.08], [0.036, 0.08], [0.002, 0.03]], x, y + 0.64, z, 6); box(B.shutter, 0.14, 0.46, y + 0.36, y + 0.41, 0.08, 0.4, { bottom: true }); for (const u of [0.18, 0.42]) for (const v of [0.12, 0.36]) limb(B.wood, [u, y - 0.04, v], [u, y + 0.36, v], 0.018); }], // a table with cups, and a stool
  bowls: [0.46, 0.4, (B, y, R) => { for (const x of [-0.3, 0, 0.3]) { let v = 0; const r = 0.13, n = 2 + Math.floor(R() * 4); for (let k = 0; k < n; k++, v += 0.055) lathe(B.clay, k === n - 1 ? [[0.06, 0], [r, 0.09], [r + 0.012, 0.095], [r - 0.012, 0.09], [0.002, 0.035]] : [[0.06, 0], [r, 0.09], [r - 0.02, 0.095]], x + (R() - 0.5) * 0.012, y + v, 0.2, LEAN ? 7 : 12); } }],
  barrel: [0.27, 0.48, (B, y) => { lathe(B.shutter, [[0.17, -0.05], [0.205, 0.18], [0.215, 0.38], [0.205, 0.58], [0.175, 0.78], [0.155, 0.78], [0.15, 0.72], [0.002, 0.72]], 0, y, 0.24); for (const [v, r] of [[0.12, 0.202], [0.3, 0.218], [0.46, 0.218], [0.64, 0.202]]) lathe(B.cast, [[r, v - 0.018], [r + 0.004, v], [r, v + 0.018]], 0, y, 0.24); }],
  sacks: [0.46, 0.42, (B, y, R) => { for (const [x, h] of [[-0.24, 0.52], [0.2, 0.44]]) { const q = 0.9 + R() * 0.2; lathe(B.sand, [[0.15 * q, -0.02], [0.2 * q, 0.1], [0.2 * q, 0.26], [0.13 * q, h * 0.8], [0.05, h * 0.88], [0.09, h], [0.002, h * 0.93]], x, y, 0.21); } }],
  rack: [0.5, 0.36, (B, y, R, { ctx, o }) => { for (const s of [-0.46, 0.46]) { limb(B.wood, [s, y - 0.03, 0.18], [s, y + 1.62, 0.18], 0.022); limb(B.wood, [s, y + 0.02, 0.04], [s, y + 0.02, 0.34], 0.022); } limb(B.wood, [-0.5, y + 1.58, 0.18], [0.5, y + 1.58, 0.18], 0.018);
    const m = ctx.matrix, e = m.elements; m.setPosition(o[0] + e[8] * 0.14, 0, o[2] + e[10] * 0.14); let x = -0.42; while (x < 0.3) { const w = 0.2 + R() * 0.12; hanging(B[R() < 0.4 ? 'awning' : R() < 0.5 ? 'awningRed' : 'cloth'], x, Math.min(0.44, x + w), y + 0.5 + R() * 0.4, y + 1.59, Math.floor(R() * 1e6)); x += w + 0.03; } m.setPosition(o[0], 0, o[2]); }], // cloth for sale
  quern: [0.28, 0.5, (B, y) => { lathe(B.travertine, [[0.24, -0.05], [0.24, 0.32], [0.21, 0.34], [0.12, 0.42], [0.1, 0.5], [0.2, 0.74], [0.17, 0.76], [0.06, 0.62]], 0, y, 0.25); limb(B.wood, [-0.26, y + 0.52, 0.25], [0.26, y + 0.52, 0.25], 0.022); }], // a hand mill
  firewood: [0.46, 0.4, (B, y, R) => { for (let l = 0; l < 4; l++) for (let k = 0; k < 4 - (l % 2); k++) { const z = 0.07 + (k + (l % 2) / 2) * 0.09, e = R() * 0.06; limb(R() < 0.6 ? B.wood : B.shutter, [-0.4 + e, y + 0.04 + l * 0.078, z], [0.38 + e, y + 0.04 + l * 0.078, z], 0.036); } }],
  broom: [0.36, 0.42, (B, y) => { limb(B.wood, [0.16, y + 0.3, 0.3], [0.2, y + 1.5, 0.03], 0.014); lathe(B.sand, [[0.09, 0], [0.075, 0.16], [0.02, 0.36]], 0.15, y, 0.32, 6); lathe(B.shutter, [[0.12, 0], [0.15, 0.26], [0.135, 0.26], [0.13, 0.2], [0.002, 0.2]], -0.18, y, 0.2); lathe(B.cast, [[0.143, 0.18], [0.147, 0.2], [0.148, 0.22]], -0.18, y, 0.2); }], // and a bucket
  plant: [0.26, 0.48, (B, y, R) => { lathe(B.clay, [[0.12, -0.03], [0.17, 0.26], [0.19, 0.27], [0.19, 0.32], [0.16, 0.32], [0.002, 0.28]], 0, y, 0.24); limb(B.wood, [0, y + 0.28, 0.24], [0, y + 0.6, 0.24], 0.016); for (let k = 0; k < (LEAN ? 4 : 8); k++) { const a = k * 2.4, d = k ? 0.1 : 0; ball(B.greens, Math.sin(a) * d, y + 0.6 + (k % 4) * 0.1, 0.24 + Math.cos(a) * d, 0.1 + R() * 0.03); } }], // a bay bush in a pot
};

// A small shrine to the gods of the crossroads, let into the wall.
function shrine(B, v) {
  box(B.travertine, -0.36, 0.36, v - 0.08, v, 0, 0.24, { bottom: true }); for (const s of [-0.29, 0.29]) box(B.travertine, s - 0.045, s + 0.045, v, v + 0.62, 0, 0.13); box(B.travertine, -0.38, 0.38, v + 0.62, v + 0.7, 0, 0.19, { bottom: true });
  for (const z of [0.17]) { B.travertine.tri([-0.38, v + 0.7, z], [0.38, v + 0.7, z], [0, v + 0.92, z]); B.roof.quad([0.4, v + 0.69, z + 0.02], [0.4, v + 0.69, 0], [0, v + 0.93, 0], [0, v + 0.93, z + 0.02]); B.roof.quad([-0.4, v + 0.69, 0], [-0.4, v + 0.69, z + 0.02], [0, v + 0.93, z + 0.02], [0, v + 0.93, 0]); }
  B.fresco.quad([-0.25, v, 0.02], [0.25, v, 0.02], [0.25, v + 0.62, 0.02], [-0.25, v + 0.62, 0.02]); lathe(B.clay, [[0.05, 0], [0.06, 0.02], [0.03, 0.035], [0.002, 0.035]], 0.08, v, 0.15, 7); lathe(B.travertine, [[0.045, 0], [0.04, 0.2], [0.02, 0.27], [0.035, 0.32], [0.002, 0.37]], -0.08, v, 0.08, 7);
}

// The signs, as flat pieces on a square one unit high: [ink, corners...]. Ink 0 stands out from the ground of the sign, 1 is the ground again, 2 leaves.
const oval = (x, y, r, q = r, n = 10) => Array.from({ length: n / 2 }, (_, k) => [[x, y], ...[0, 1, 2].map((j) => { const a = ((2 * k + j) / n) * TAU; return [x + Math.cos(a) * r, y + Math.sin(a) * q]; })]);
const ink = (i, ...quads) => quads.map((q) => [i, q]), bar = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], trap = (y0, r0, y1, r1) => [[-r0, y0], [r0, y0], [r1, y1], [-r1, y1]];
const EMBLEMS = {
  0: ink(0, trap(0.1, 0.17, 0.16, 0.17), trap(0.16, 0.035, 0.4, 0.035), trap(0.4, 0.1, 0.58, 0.25), trap(0.58, 0.25, 0.86, 0.28)), // a cup: a tavern
  2: ink(0, trap(0.06, 0.05, 0.34, 0.2), trap(0.34, 0.2, 0.6, 0.18), trap(0.6, 0.18, 0.74, 0.06), trap(0.74, 0.06, 0.94, 0.09), [[-0.06, 0.88], [-0.06, 0.94], [-0.2, 0.66], [-0.17, 0.62]], [[0.17, 0.62], [0.2, 0.66], [0.06, 0.94], [0.06, 0.88]]), // a wine jar
  3: ink(0, trap(0.08, 0.24, 0.62, 0.17), trap(0.62, 0.17, 0.88, 0.14), [[-0.36, 0.56], [-0.27, 0.5], [-0.14, 0.7], [-0.14, 0.88]], [[0.27, 0.5], [0.36, 0.56], [0.14, 0.88], [0.14, 0.7]]), // a tunic
  4: [...ink(0, ...oval(0, 0.5, 0.36)), ...ink(1, bar(-0.3, 0.48, 0.3, 0.52), bar(-0.02, 0.2, 0.02, 0.8), [[-0.2, 0.68], [-0.23, 0.71], [0.2, 0.32], [0.23, 0.29]].reverse(), [[-0.23, 0.29], [-0.2, 0.32], [0.23, 0.71], [0.2, 0.68]])], // a loaf scored in eight
  6: [...ink(0, ...[[-0.2, 0.66], [0, 0.68], [0.2, 0.66], [-0.1, 0.49], [0.1, 0.49], [0, 0.31], [0, 0.14]].flatMap(([x, y]) => oval(x, y, 0.105, 0.105, 6))), ...ink(2, [[0, 0.76], [0.3, 0.8], [0.18, 0.96], [0, 0.92]], [[0, 0.76], [0, 0.92], [-0.2, 0.96], [-0.26, 0.82]])], // grapes
  7: [...ink(0, ...oval(0, 0.4, 0.27, 0.27), trap(0.08, 0.13, 0.16, 0.1), trap(0.6, 0.09, 0.82, 0.08), trap(0.82, 0.13, 0.9, 0.15), [[0.2, 0.5], [0.33, 0.62], [0.09, 0.84], [0.09, 0.76]])], // a jug
  8: ink(0, bar(-0.045, 0.06, 0.045, 0.62), bar(-0.27, 0.62, 0.2, 0.86), [[0.2, 0.66], [0.32, 0.72], [0.32, 0.76], [0.2, 0.82]]), // a hammer
  9: [...ink(0, [[-0.36, 0.5], [-0.06, 0.32], [0.22, 0.5], [-0.06, 0.68]], [[0.16, 0.5], [0.36, 0.3], [0.29, 0.5], [0.36, 0.7]]), ...ink(1, ...oval(-0.22, 0.54, 0.03, 0.03, 4))], // a fish
  10: ink(0, bar(-0.32, 0.2, 0.32, 0.29), [[-0.32, 0.29], [0.08, 0.29], [0, 0.46], [-0.22, 0.38]], [[0.04, 0.29], [0.3, 0.29], [0.3, 0.74], [0.08, 0.74]]), // a shoe
};
// A sign hung out over the street at height `v`: a square board, a round one, or for a tavern sometimes a bunch of ivy.
function sign(B, v, trade, t, R) {
  const s = 0.44 + t * 0.14, zc = 0.24 + s / 2, yc = v - 0.13 - s / 2; limb(B.wood, [0, v, 0], [0, v, s + 0.32], 0.026); limb(B.wood, [0, v - 0.3, 0.01], [0, v - 0.02, 0.3], 0.018);
  if (trade === 0 && R() < 0.4) { limb(B.cast, [0, v - 0.2, zc], [0, v, zc], 0.007); for (let k = 0; k < (LEAN ? 6 : 14); k++) ball(B.greens, Math.sin(k * 2.4) * 0.1, v - 0.22 - (k % 5) * 0.075, zc + Math.cos(k * 2.4) * 0.1, 0.07 + R() * 0.03); return; }
  const red = R() < 0.45, round = R() < 0.35, ground = B[red ? 'fresco' : 'painted'], inks = [B[red ? 'painted' : 'fresco'], ground, B.greens], face = (e, buf, d, q) => { const c = q.map(([a, b]) => [e * d, yc + b, zc - e * a]); buf.quad(...c); };
  if (round) { const n = 12, P = (r, k, x) => [x, yc + Math.sin((k / n) * TAU) * r, zc + Math.cos((k / n) * TAU) * r], h = s / 2; B.shutter.sheet([-0.024, 0.024].map((x) => Array.from({ length: n + 1 }, (_, k) => P(h, k, x))), (i, j) => [i * 0.1, j * 0.05]); for (const e of [-1, 1]) { for (const q of oval(0, 0, h, h, n)) face(e, B.shutter, 0.024, q); for (const q of oval(0, 0, h * 0.88, h * 0.88, n)) face(e, ground, 0.03, q); } }
  else { box(B.shutter, -0.024, 0.024, yc - s / 2, yc + s / 2, zc - s / 2, zc + s / 2, { bottom: true }); for (const e of [-1, 1]) face(e, ground, 0.03, bar(-s * 0.44, -s * 0.44, s * 0.44, s * 0.44)); }
  for (const z of round ? [zc] : [zc - s * 0.38, zc + s * 0.38]) limb(B.cast, [0, yc + s / 2, z], [0, v, z], 0.007);
  const k = s * (round ? 0.68 : 0.8); for (const e of [-1, 1]) for (const [i, q] of EMBLEMS[trade] ?? []) face(e, inks[i], i === 1 ? 0.042 : 0.036, q.map(([a, b]) => [a * k, (b - 0.5) * k]));
}
