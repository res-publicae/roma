import * as THREE from 'three';
import { GFX } from './device.js';
import { GeoBuf, box, limb } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { jars, rafter } from './fittings.js';
import { drape } from './city.js';
import { mulberry32 } from './util.js';

// The smallest things on the house fronts, made only while the visitor is near: rows of tiles along the eaves, rafters, brackets,
// signs, and goods set out between the shops. All of it is invented. The builders only note down where each wall stands (a few
// numbers); its shapes are made from that when the visitor comes within GFX.nearby metres, a little in every picture, and thrown away behind.
// Nothing here stands further than half a metre out from the wall, or it hangs above head height, so it is left out of what stops a walker.

const CELL = 40, LEAN = GFX.lean, SLOPE = 0.36, TAU = 2 * Math.PI, NEEDS = ['roof', 'wood', 'plank', 'clay', 'void', 'greens', 'cloth', 'painted', 'fresco', 'sand', 'shutter', 'cast'];

export class Nearby {
  constructor(scene, bufs, ground, upload) {
    this.scene = scene; this.ground = ground; this.upload = upload; this.cells = new Map(); this.on = true; this.job = null; this.changed = () => {};
    this.ctx = { matrix: new THREE.Matrix4(), solids: true }; this.bufs = Object.fromEntries(NEEDS.map((k) => [k, new GeoBuf(this.ctx, bufs[k].material, bufs[k].tu, bufs[k].tv)])); this.stats = { walls: 0, cells: 0, triangles: 0, longest: 0 };
  }

  // Notes down a wall: { a, c } its ends, `ref` a point inside, and what there is on it.
  wall(w) {
    const x = (w.a[0] + w.c[0]) / 2, z = (w.a[1] + w.c[1]) / 2, key = Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
    let s = this.cells.get(key); if (!s) this.cells.set(key, (s = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y1: -Infinity, walls: [], meshes: null }));
    for (const p of [w.a, w.c]) { s.x0 = Math.min(s.x0, p[0]); s.x1 = Math.max(s.x1, p[0]); s.z0 = Math.min(s.z0, p[1]); s.z1 = Math.max(s.z1, p[1]); } s.y1 = Math.max(s.y1, w.yt); s.walls.push(w); this.stats.walls++;
  }

  #away(s, p) { return Math.hypot(Math.max(s.x0 - p.x, 0, p.x - s.x1), Math.max(s.z0 - p.z, 0, p.z - s.z1), Math.max(0, p.y - s.y1)); }
  #next(eye) { let best = null, bd = this.on ? GFX.nearby : 0; for (const s of this.cells.values()) if (!s.meshes) { const d = this.#away(s, eye); if (d < bd) { bd = d; best = s; } } return best && [best, bd]; }

  // Called before every picture. `spare`: how many milliseconds it may take.
  update(eye, spare = GFX.lean ? 2 : 2.5) {
    const t0 = performance.now(), most = spare * 3;
    if (!this.at || this.at.distanceTo(eye) > 2) { // no need to look round again before the eye has moved
      this.at = eye.clone(); this.idle = false; for (const s of this.cells.values()) if (s.meshes && this.#away(s, eye) > GFX.nearby * 1.3) this.#drop(s);
    }
    while (this.job || !this.idle) {
      if (!this.job) { const n = this.#next(eye); if (!n) { this.idle = true; if (this.fresh) { this.fresh = false; this.changed(); } break; } this.job = { s: n[0], i: 0 }; if (n[1] < 12) spare = most; } // right beside the visitor: sooner
      const { job } = this;
      if (job.i < job.s.walls.length) dress(this.bufs, this.ctx, job.s.walls[job.i++], this.ground); else { this.#put(job.s); this.job = null; }
      if (performance.now() - t0 > spare) break;
    }
    this.stats.longest = Math.max(this.stats.longest, performance.now() - t0);
  }
  settle(eye) { this.at = null; this.update(eye, Infinity); }

  #put(s) {
    s.meshes = []; this.fresh = true; this.stats.cells++;
    for (const k in this.bufs) for (const m of this.bufs[k].build(k)) {
      m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); m.matrixAutoUpdate = false; m.userData.n = m.geometry.index.count / 3; this.stats.triangles += m.userData.n; this.upload(m, true); this.scene.add(m); s.meshes.push(m);
    }
  }
  #drop(s) { for (const m of s.meshes) { this.scene.remove(m); m.geometry.dispose(); this.stats.triangles -= m.userData.n; } s.meshes = null; this.stats.cells--; this.stale = true; }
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
function dress(B, ctx, { a, c, ref, gy, yt, eave, lean, balcony, bays, seed, foot }, ground) {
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
  if (!bays) return;
  for (let i = 0; i <= bays; i++) { // between the shops
    const u = Math.min(L - 0.5, Math.max(0.5, (L * i) / bays)), p = F.P(u, 0, 0.3), y = ground(p[0], p[2]), what = R(), over = R(), t = R(), room = gy - y;
    if (room < 2.3 || room > 6) continue; const o = F.P(u, 0, 0); ctx.matrix.makeRotationY(rot).setPosition(o[0], 0, o[2]);
    if (y > foot - 1.3 && y < foot + 1.2) {
      if (what < 0.2) { ctx.matrix.setPosition(...F.P(u, 0, 0.24)); jars(B, 0.34, 0.2, y - 0.04, R, true); ctx.matrix.setPosition(o[0], 0, o[2]); }
      else if (what < 0.42) { const k = ['greens', 'clay', 'sand'][Math.floor(t * 3)], m = ['clay', 'sand', 'greens'][Math.floor(t * 3)]; basket(B, -0.25, y, 0.24, 0.21, 0.3, k, R); basket(B, 0.24, y, 0.22, 0.19, 0.26, m, R); }
      else if (what < 0.56) { box(B.shutter, -0.48, 0.48, y + 0.4, y + 0.46, 0.05, 0.38, { bottom: true }); for (const s of [-0.4, 0.4]) box(B.wood, s - 0.035, s + 0.035, y - 0.1, y + 0.4, 0.08, 0.35, { top: false }); if (t < 0.5) basket(B, 0.2, y + 0.46, 0.21, 0.13, 0.16, 'sand', R); } // a bench
      else if (what < 0.68) { box(B.plank, -0.3, 0.28, y - 0.1, y + 0.42, 0.03, 0.46); box(B.plank, -0.2, 0.2, y + 0.42, y + 0.72, 0.06, 0.38); for (const s of [0.06, 0.28]) box(B.wood, -0.32, 0.3, y + s, y + s + 0.06, 0.46, 0.48); } // crates
      else if (what < 0.76 && !lean) { const h = Math.min(2.9, room - 0.4); for (const s of [-0.2, 0.2]) limb(B.wood, [s, y - 0.03, 0.44], [s, y + h, 0.05], 0.026); for (let v = 0.3; v < h - 0.1; v += 0.3) { const z = 0.44 - (0.39 * v) / h; limb(B.wood, [-0.2, y + v, z], [0.2, y + v, z], 0.016); } } // a ladder
    }
    if (over < 0.4 && room > 2.95) { // a board hung out over the street
      const v = y + 2.86, s = 0.42 + t * 0.16; limb(B.wood, [0, v, 0], [0, v, s + 0.32], 0.026); limb(B.wood, [0, v - 0.3, 0.01], [0, v - 0.02, 0.3], 0.018);
      box(B.shutter, -0.022, 0.022, v - 0.12 - s * 0.72, v - 0.12, 0.22, 0.22 + s, { bottom: true }); for (const z of [0.28, 0.16 + s]) limb(B.cast, [0, v - 0.13, z], [0, v, z], 0.007);
      const buf = B[t < 0.5 ? 'fresco' : 'painted'], y0 = v - 0.09 - s * 0.72, y1 = v - 0.15; for (const e of [-1, 1]) { const q = [[e * 0.024, y0, 0.25], [e * 0.024, y0, 0.19 + s], [e * 0.024, y1, 0.19 + s], [e * 0.024, y1, 0.25]]; if (e > 0) q.reverse(); buf.quad(...q);
        const zc = 0.22 + s / 2, k = (y1 - y0) / 1.1, ink = B[t < 0.5 ? 'painted' : 'fresco'], sig = [[[0.06, 0], [0.2, 0.32]], [[0.2, 0.32], [0.17, 0.6]], [[0.17, 0.6], [0.06, 0.74]], [[0.1, 0.76], [0.1, 0.88]]]; // what is sold here: a jar
        for (const [[r0, v0], [r1, v1]] of sig) { const c = [[-r0, v0], [r0, v0], [r1, v1], [-r1, v1]].map(([a, b]) => [e * 0.027, y0 + (0.1 + b) * k, zc + a * k]); if (e > 0) c.reverse(); ink.quad(...c); } }
    } else if (over < 0.6 && room > 2.7) { // or a lamp
      const v = y + 2.55; limb(B.cast, [0, v, 0], [0, v + 0.05, 0.34], 0.012); limb(B.cast, [0, v + 0.05, 0.32], [0, v - 0.22, 0.32], 0.006); box(B.cast, -0.05, 0.05, v - 0.3, v - 0.22, 0.22, 0.42, { bottom: true });
    }
  }
  ctx.matrix.identity();
}
