// Leaves out of the picture what stands wholly behind houses, and the trees, columns and statues out of view. It is worked
// out before each picture from where the eye is, so nothing turns up late, and what is left out still casts its shadow.
//
// Round the eye lie narrow sectors. In each, a house hides everything behind it that lies below the line of sight over its
// walls. For a set of distances every sector keeps the steepest such line among the houses that end nearer than that.
//
// One result serves for a while: what is hidden by a house drawn in by STEP on every open side stays hidden by the whole house
// while the eye moves less than STEP. In the same way the view is taken a little wider than it is, until the eye has turned by TWIST.
import { clip, inward } from './outline.js';
import { GFX } from './device.js';

const SECTORS = 4096, RINGS = 30, FIRST = 6, GROWTH = 1.2, REACH = GFX.lean ? 260 : 420, TURN = SECTORS / (2 * Math.PI), CELL = 60, CEILING = 24, STEP = 0.7, TWIST = 0.1;
const ringOf = (d) => Math.log(d / FIRST) / Math.log(GROWTH);

export class Hidden {
  constructor() { this.cells = new Map(); this.lines = new Float32Array(SECTORS * RINGS); this.at = [NaN, NaN, NaN]; this.view = new Float64Array(16); this.list = []; this.on = true;
    this.crowds = []; this.never = []; this.turn = 0; this.near = new Float32Array(SECTORS); this.end = new Float32Array(SECTORS); }

  // A house: its outline, convex, and the height below which nothing can be seen through it.
  add(outline, top) {
    let pts = outline; outline.forEach((a, i) => { if (pts && a.on !== 'party' && a.on !== 'cut') { const f = inward(outline, i); pts = clip(pts, [f[0], f[1], f[2] - STEP], 'street'); } }); if (!pts || pts.length < 3) return; top -= STEP;
    const p = new Float32Array(pts.length * 2); let x = 0, z = 0; pts.forEach((a, i) => { p[2 * i] = a.x; p[2 * i + 1] = a.z; x += a.x / pts.length; z += a.z / pts.length; });
    let r = 0; for (const a of pts) r = Math.max(r, Math.hypot(a.x - x, a.z - z));
    const key = Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); if (!this.cells.has(key)) this.cells.set(key, []); this.cells.get(key).push({ p, x, z, r, top });
  }

  #look(ex, ey, ez) {
    const L = this.lines, { near, end } = this; L.fill(-1e9);
    const n = Math.ceil(REACH / CELL), ci = Math.floor(ex / CELL), cj = Math.floor(ez / CELL);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const h of this.cells.get(i * 4096 + j) ?? []) {
      const dx = h.x - ex, dz = h.z - ez, d = Math.hypot(dx, dz); if (d > REACH || d < h.r + 0.6) continue; // not the house one stands against
      const mid = Math.atan2(dz, dx), p = h.p, m = p.length, up = h.top - ey;
      // the sectors whose middle line meets the house, and where that line enters and leaves it
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k < m; k += 2) { let a = Math.atan2(p[k + 1] - ez, p[k] - ex) - mid; if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; if (a < lo) lo = a; if (a > hi) hi = a; }
      const s0 = Math.ceil((mid + lo) * TURN), s1 = Math.floor((mid + hi) * TURN), w = s1 - s0 + 1; if (w < 1) continue;
      for (let s = 0; s < w; s++) { near[s] = Infinity; end[s] = 0; }
      for (let k = 0; k < m; k += 2) {
        const q = (k + 2) % m, ax = p[k] - ex, az = p[k + 1] - ez, bx = p[q] - ex, bz = p[q + 1] - ez, cross = ax * bz - az * bx; if (Math.abs(cross) < 1e-6) continue;
        let a = Math.atan2(az, ax) - mid, b = Math.atan2(bz, bx) - mid; if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; if (b > Math.PI) b -= 2 * Math.PI; else if (b < -Math.PI) b += 2 * Math.PI;
        if (a > b) { const t = a; a = b; b = t; }
        const from = Math.max(s0, Math.ceil((mid + a) * TURN)), to = Math.min(s1, Math.floor((mid + b) * TURN)), ux = bx - ax, uz = bz - az;
        for (let s = from; s <= to; s++) { const c = COS[s & (SECTORS - 1)], f = SIN[s & (SECTORS - 1)], t = cross / (c * uz - f * ux); if (t < near[s - s0]) near[s - s0] = t; if (t > end[s - s0]) end[s - s0] = t; }
      }
      for (let s = 0; s < w; s++) {
        if (!(end[s] > 0) || near[s] <= 0) continue;
        const ring = Math.max(0, Math.ceil(ringOf(end[s]))); if (ring >= RINGS) continue;
        const slope = up / (up > 0 ? near[s] : end[s]), at = ((s + s0) & (SECTORS - 1)) * RINGS + ring; if (slope > L[at]) L[at] = slope;
      }
    }
    for (let s = 0; s < SECTORS; s++) for (let r = 1, a = s * RINGS + 1; r < RINGS; r++, a++) if (L[a - 1] > L[a]) L[a] = L[a - 1];
  }

  // Whether a box, given by its corners, lies behind houses all the way across.
  #behind(b, ex, ey, ez) {
    const x0 = b.min.x - ex, x1 = b.max.x - ex, z0 = b.min.z - ez, z1 = b.max.z - ez, nx = Math.max(x0, 0, -x1), nz = Math.max(z0, 0, -z1), dn = Math.hypot(nx, nz); if (dn < FIRST) return false;
    const ring = Math.min(RINGS - 1, Math.floor(ringOf(dn))), up = b.max.y - ey, slope = up / (up > 0 ? dn : Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1))) + 1e-4;
    const mid = Math.atan2(z0 + z1, x0 + x1); let lo = 0, hi = 0;
    for (let k = 0; k < 4; k++) { let a = Math.atan2(k & 1 ? z1 : z0, k & 2 ? x1 : x0) - mid; if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; if (a < lo) lo = a; if (a > hi) hi = a; }
    const L = this.lines, s1 = Math.ceil((mid + hi) * TURN); for (let s = Math.floor((mid + lo) * TURN); s <= s1; s++) if (L[(s & (SECTORS - 1)) * RINGS + ring] < slope) return false;
    return true;
  }

  // Many copies of one shape (trees, columns, statues), all standing upright. `mesh.count` stays the number of all of them.
  crowd(mesh) { this.crowds.push({ mesh, seen: mesh.count, all: 0, version: -1, turn: -1, shape: null, r: 0, top: 0, low: 0 }); }
  shadowOnly(mesh) { this.never.push(mesh); }

  // Puts the copies that can be seen before the others.
  #sort(c, ex, ey, ez) {
    const { mesh } = c, a = mesh.instanceMatrix, M = a.array, C = mesh.instanceColor?.array, F = this.sides, L = this.lines, low = this.low;
    if (c.shape !== mesh.geometry) { const g = (c.shape = mesh.geometry); if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; c.r = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)); c.top = b.max.y; c.low = b.min.y; }
    const seen = (i) => {
      const o = i * 16, s = Math.hypot(M[o], M[o + 2]), t = M[o + 5], dx = M[o + 12] - ex, dz = M[o + 14] - ez, r = c.r * s, up = M[o + 13] + c.top * t - ey, down = M[o + 13] + c.low * t - ey, my = (up + down) / 2, R = r + (up - down) / 2 + STEP;
      for (let k = 0; k < 16; k += 4) if (F[k] * dx + F[k + 1] * my + F[k + 2] * dz < -R) return false;
      const d = Math.sqrt(dx * dx + dz * dz), dn = d - r; if (!low || dn < FIRST) return true;
      const ring = Math.min(RINGS - 1, Math.floor(ringOf(dn))), slope = up / (up > 0 ? dn : d + r) + 1e-4, mid = Math.atan2(dz, dx), half = Math.asin(r / d), s1 = Math.ceil((mid + half) * TURN);
      for (let q = Math.floor((mid - half) * TURN); q <= s1; q++) if (L[(q & (SECTORS - 1)) * RINGS + ring] < slope) return true;
      return false;
    };
    let i = 0, j = mesh.count - 1, swapped = false;
    for (;;) {
      while (i <= j && seen(i)) i++;
      while (j > i && !seen(j)) j--;
      if (i >= j) break;
      for (let k = 0; k < 16; k++) { const t = M[i * 16 + k]; M[i * 16 + k] = M[j * 16 + k]; M[j * 16 + k] = t; }
      if (C) for (let k = 0; k < 3; k++) { const t = C[i * 3 + k]; C[i * 3 + k] = C[j * 3 + k]; C[j * 3 + k] = t; }
      swapped = true; i++; j--;
    }
    c.seen = i; if (swapped) { a.needsUpdate = true; if (C) mesh.instanceColor.needsUpdate = true; }
    c.version = a.version;
  }

  // `stale`: the set of meshes has changed since the last picture.
  update(camera, meshes, stale) {
    const eye = camera.position, [x, y, z] = this.at, V = this.view, W = camera.matrixWorldInverse.elements, P = camera.projectionMatrix.elements;
    const moved = !(Math.hypot(eye.x - x, eye.y - y, eye.z - z) < STEP); let turned = moved || P[0] !== this.wide || P[5] !== this.tall;
    if (!turned) { const trace = V[0] * W[0] + V[1] * W[1] + V[2] * W[2] + V[4] * W[4] + V[5] * W[5] + V[6] * W[6] + V[8] * W[8] + V[9] * W[9] + V[10] * W[10]; turned = trace < 1 + 2 * Math.cos(TWIST); } // the angle between two rotations
    if (moved) {
      this.at = [eye.x, eye.y, eye.z]; this.low = eye.y - this.ground(eye.x, eye.z) < CEILING; // from higher up houses hide next to nothing
      if (this.low) this.#look(eye.x, eye.y, eye.z);
    }
    if (moved || stale) { this.list.length = 0; if (this.low) for (const m of meshes()) if (this.#behind(m.geometry.boundingBox, ...this.at)) this.list.push(m); }
    if (turned) { this.turn++; // the four sides of the view, pointing inwards
      V.set(W); this.wide = P[0]; this.tall = P[5]; const F = (this.sides ??= new Float64Array(16));
      [[0, 1], [0, -1], [1, 1], [1, -1]].forEach(([axis, way], n) => { const p = 1 / Math.tan(Math.atan(1 / P[axis ? 5 : 0]) + TWIST), l = Math.hypot(p, 1); for (let k = 0; k < 3; k++) F[n * 4 + k] = (way * p * W[k * 4 + axis] - W[k * 4 + 2]) / l; });
    }
    for (const c of this.crowds) if (c.mesh.visible && (c.turn !== this.turn || c.version !== c.mesh.instanceMatrix.version || c.shape !== c.mesh.geometry || c.all !== c.mesh.count)) { this.#sort(c, ...this.at); c.all = c.mesh.count; c.turn = this.turn; }
  }
  // three.js draws the shadows after it has gathered what the picture shows and before it draws that. The shadows need everything.
  gather() { if (!this.on) return; for (const m of this.list) m.layers.mask = 0; for (const m of this.never) m.layers.mask = 0; for (const c of this.crowds) if (!c.seen) c.mesh.layers.mask = 0; }
  shadows() { for (const m of this.list) m.layers.mask = 1; for (const m of this.never) m.layers.mask = 1; for (const c of this.crowds) c.mesh.layers.mask = 1; }
  draw() { if (this.on) for (const c of this.crowds) { c.all = c.mesh.count; c.mesh.count = c.seen; } }
  done() { if (this.on) for (const c of this.crowds) c.mesh.count = c.all; }
}
const COS = Float64Array.from({ length: SECTORS }, (_, s) => Math.cos(s / TURN)), SIN = Float64Array.from({ length: SECTORS }, (_, s) => Math.sin(s / TURN));
