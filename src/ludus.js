import * as THREE from 'three';
import { box, statue, sweep } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { orderColumn, chair } from './colosseum.js';

// The Ludus Magnus, Domitian's gladiators' school, as Trajan rebuilt it: a small amphitheatre in a
// court with storeyed porticoes, cells behind them (14 on each long side, 10 on the short ones but
// for the hall), and shops along the streets. Only the northern half has been dug; the rest follows
// the marble plan. The 63 by 42 m given for the "arena" is taken here as its size with the seats:
// only then does it fit the court, and the seats hold about the 3,000 that are reported.

const CX = 32.2, CZ = 21.8, WX = 36.6, WZ = 26.2, OX = 49.5, OZ = 37.2; // half sizes: colonnade, cell walls, outside
const F1 = 5.3, F2 = 9.5, EAVES = 13.6, DEEP = 5.2, T = 0.5;            // upper floors, eaves, depth of a cell, walls
const A0 = 23.2, B0 = 12.7, POD = 2.2, WALK = 0.9, RUN = 0.64, RISE = 0.36, ROWS = 9, GATE = 1.7;
const TOP = POD + ROWS * RISE, SW = WALK + ROWS * RUN, S1 = SW + 1.1;    // the walk along the top: height, start, end
const BOX = { x: 3.2, s: 4.1, y: POD + 3 * RISE };                       // the two boxes on the short axis
// a four-cornered face turned to look along (x, y, z)
const facing = (buf, [x, y, z], a, b, c, d) => {
  const u = [0, 1, 2].map((i) => c[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - b[i]);
  const s = (u[1] * v[2] - u[2] * v[1]) * x + (u[2] * v[0] - u[0] * v[2]) * y + (u[0] * v[1] - u[1] * v[0]) * z;
  if (s < 0) buf.quad(b, a, d, c); else buf.quad(a, b, c, d);
};
const UP = [0, 1, 0], DOWN = [0, -1, 0];
const level = (s) => (s < WALK ? POD : Math.min(TOP, POD + (Math.floor((s - WALK) / RUN) + 1) * RISE));

export function ludus(ctx) {
  const B = ctx.bufs, both = [-1, 1];
  const ring = (buf, x0, z0, y0, x1, z1, y1, way = UP) => { // a sloping or flat band between two rectangles
    const c = (x, z, y) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], a = c(x0, z0, y0), b = c(x1, z1, y1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(buf, way, a[i], a[j], b[j], b[i]); }
  };
  const beam = (buf, x, z, y0, y1, t) => { for (const s of both) { box(buf, -x - t, x + t, y0, y1, s * z - t, s * z + t, { bottom: true }); box(buf, s * x - t, s * x + t, y0, y1, -z + t, z - t, { bottom: true }); } };
  const same = (geom, mat, spots, scale, tint) => { // one instanced mesh for everything alike
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, y, z, a = 0], i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...ctx.toWorld(x, y, z)), rot.setFromAxisAngle(up, ctx.rot + a), scale)); if (tint) mesh.setColorAt(i, new THREE.Color(tint)); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };

  court(); arena(); ranges(); roofs(); gear();

  function court() {
    B.paving.quad([-CX, 0.06, CZ], [CX, 0.06, CZ], [CX, 0.06, -CZ], [-CX, 0.06, -CZ]);
    ring(B.paving, WX, WZ, 0.2, CX - 0.45, CZ - 0.45, 0.2); ring(B.travertine, CX - 0.45, CZ - 0.45, 0.2, CX - 0.45, CZ - 0.45, 0);
    for (const s of both) { ctx.solid(-WX, WX, s > 0 ? CZ - 0.45 : -WZ, s > 0 ? WZ : -CZ + 0.45, 0.2); ctx.solid(s > 0 ? CX - 0.45 : -WX, s > 0 ? WX : -CX + 0.45, -CZ, CZ, 0.2); }
    // two storeys of travertine columns: Tuscan below, Ionic above
    const spots = [], nx = 16, nz = 11;
    for (let i = 0; i <= nx; i++) for (const s of both) spots.push([-CX + (2 * CX * i) / nx, s * CZ]);
    for (let i = 1; i < nz; i++) for (const s of both) spots.push([s * CX, -CZ + (2 * CZ * i) / nz]);
    const h0 = F1 - 0.75 - 0.2, h1 = F2 - 0.55 - F1;
    same(orderColumn('tuscan', 8), ctx.M.columnFine, spots.map(([x, z]) => [x, 0.2, z]), new THREE.Vector3(h0 / 8, h0, h0 / 8), '#cab596');
    same(orderColumn('ionic', 8.6), ctx.M.columnFine, spots.map(([x, z]) => [x, F1, z]), new THREE.Vector3(h1 / 8.6, h1, h1 / 8.6), '#cab596');
    for (const [x, z] of spots) ctx.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, F1);
    beam(B.travertine, CX, CZ, F1 - 0.75, F1, 0.34); beam(B.travertine, CX, CZ, F1 - 0.14, F1 + 0.04, 0.46);
    beam(B.stucco, CX, CZ, F1 + 0.04, F1 + 0.85, 0.09); beam(B.travertine, CX, CZ, F1 + 0.85, F1 + 0.95, 0.14);
    beam(B.travertine, CX, CZ, F2 - 0.55, F2, 0.28);
    ring(B.wood, WX, WZ, F1 - 0.3, CX, CZ, F1 - 0.3, DOWN); ring(B.paving, WX, WZ, F1 + 0.02, CX, CZ, F1 + 0.02);
    ring(B.wood, WX, WZ, F2 + 1.05, CX - 0.6, CZ - 0.6, F2 - 0.03, DOWN); ring(B.roof, WX, WZ, F2 + 1.2, CX - 0.75, CZ - 0.75, F2 + 0.06);
    // a three-cornered fountain in each corner of the court
    for (const sx of both) for (const sz of both) {
      const x = sx * (CX - 0.5), z = sz * (CZ - 0.5), L = 3, a = [x, z], b = [x - sx * L, z], c = [x, z - sz * L];
      const F = frame(b, c, 0, a); fbox(B.fine, F, 0, F.L, 0, 0.75, -0.26, 0); fbox(B.fine, F, 0, F.L, 0.75, 0.86, -0.32, 0.07);
      B.pool.tri([a[0], 0.62, a[1]], [b[0], 0.62, b[1]], [c[0], 0.62, c[1]]);
      box(B.fine, x - 0.35, x + 0.35, 0, 1.5, z - 0.35, z + 0.35); box(B.bronze, x - sx * 0.45 - 0.07, x - sx * 0.45 + 0.07, 1.05, 1.17, z - sz * 0.45 - 0.07, z - sz * 0.45 + 0.07);
      ctx.custom(60, (px, pz) => { const u = sx * (x - px), v = sz * (z - pz); return u > -0.4 && v > -0.4 && u + v < L ? 0.86 : -Infinity; });
    }
  }

  // The little amphitheatre: two halves of an oval of seats, parted by the gates on the long axis.
  function arena() {
    for (let i = 0; i < 40; i++) { // in strips, so that the sand shows no rings
      const [a, b] = [i, i + 1].map((k) => -Math.cos((k / 40) * Math.PI)), za = B0 * Math.sqrt(1 - a * a), zb = B0 * Math.sqrt(Math.max(0, 1 - b * b)), xa = a * A0, xb = b * A0, t = (x, z) => [x / 3, z / 3];
      B.sand.quadUV([xa, 0.1, za], [xb, 0.1, zb], [xb, 0.1, -zb], [xa, 0.1, -za], t(xa, za), t(xb, zb), t(xb, -zb), t(xa, -za));
    }
    for (const s of both) B.sand.quad([s * (A0 - 1), 0.09, GATE], [s * (A0 + S1), 0.09, GATE], [s * (A0 + S1), 0.09, -GATE], [s * (A0 - 1), 0.09, -GATE]);
    const N = 48, at = (s, t, sd) => { const g = Math.asin(GATE / (B0 + s)), p = g + (Math.PI - 2 * g) * t; return [(A0 + s) * Math.cos(p), sd * (B0 + s) * Math.sin(p)]; };
    const stairT = [0.24, 0.76], gap = 0.021, isGap = (t) => stairT.some((u) => Math.abs(u - t) < gap);
    const cuts = [...Array.from({ length: N + 1 }, (_, i) => i / N), ...stairT.flatMap((u) => [u - gap, u + gap])].sort((a, b) => a - b);
    const face = (buf, s, y0, y1, sd, skip, out = s >= S1 || s === 0.24 ? 1 : -1) => { for (let i = 0; i < cuts.length - 1; i++) { if (skip && isGap((cuts[i] + cuts[i + 1]) / 2)) continue; const a = at(s, cuts[i], sd), b = at(s, cuts[i + 1], sd); facing(buf, [out * a[0], 0, out * a[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } };
    const flat = (buf, s0, s1, y, sd, skip) => { for (let i = 0; i < cuts.length - 1; i++) { if (skip && isGap((cuts[i] + cuts[i + 1]) / 2)) continue; const [a, b, c, d] = [at(s0, cuts[i], sd), at(s0, cuts[i + 1], sd), at(s1, cuts[i + 1], sd), at(s1, cuts[i], sd)]; facing(buf, UP, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]); } };
    for (const sd of both) {
      face(B.fine, 0, 0, POD + 0.75, sd); face(B.fine, 0.24, POD, POD + 0.75, sd); flat(B.fine, -0.05, 0.29, POD + 0.75, sd); // marble-faced arena wall
      face(B.pavon, -0.03, 0.25, 0.5, sd);
      flat(B.travertine, 0.24, WALK, POD, sd);
      for (let k = 0; k < ROWS; k++) { const s = WALK + k * RUN; face(B.travertine, s, POD + k * RISE, POD + (k + 1) * RISE, sd); flat(B.travertine, s, k === ROWS - 1 ? S1 - 0.26 : s + RUN, POD + (k + 1) * RISE, sd); }
      face(B.brick, S1, 0, TOP, sd); flat(B.travertine, S1 - 0.26, S1, TOP, sd);
      face(B.brick, S1, TOP, TOP + 0.85, sd, true); face(B.stucco, S1 - 0.26, TOP, TOP + 0.85, sd, true); flat(B.travertine, S1 - 0.32, S1 + 0.06, TOP + 0.85, sd, true);
      flat(B.travertine, S1, S1 + 0.12, TOP + 0.02, sd); face(B.travertine, S1 + 0.12, TOP - 0.22, TOP + 0.02, sd);
      // narrow steps between blocks of seats
      for (const t of [0.12, 0.24, 0.37, 0.63, 0.76, 0.88]) for (let k = 0; k < ROWS; k++) {
        const s = WALK + k * RUN, w = 0.4, a = at(s, t, sd), b = at(s - RUN / 2, t, sd), l = Math.hypot(a[0] - b[0], a[1] - b[1]), nx = (a[0] - b[0]) / l, nz = (a[1] - b[1]) / l, y0 = POD + k * RISE, y1 = y0 + RISE / 2;
        const P = (e, u, y) => [(e ? a : b)[0] - nz * u, y, (e ? a : b)[1] + nx * u];
        facing(B.travertine, UP, P(0, -w, y1), P(0, w, y1), P(1, w, y1), P(1, -w, y1)); facing(B.travertine, [-nx, 0, -nz], P(0, -w, y0), P(0, w, y0), P(0, w, y1), P(0, -w, y1));
        for (const u of [-w, w]) facing(B.travertine, [-nz * u, 0, nx * u], P(0, u, y0), P(1, u, y0), P(1, u, y1), P(0, u, y1));
      }
      // walls of the gateways, stepping up with the seats under a parapet
      for (const e of both) {
        const xs = (s) => e * (A0 + s) * Math.sqrt(1 - (GATE / (B0 + s)) ** 2), edges = [0, WALK, ...Array.from({ length: ROWS - 1 }, (_, k) => WALK + (k + 1) * RUN), S1];
        for (let i = 0; i < edges.length - 1; i++) { const a = xs(edges[i]), b = xs(edges[i + 1]), y = level(edges[i] + 0.01) + 0.75; box(B.fine, Math.min(a, b), Math.max(a, b), 0, y, sd > 0 ? GATE : -GATE - 0.24, sd > 0 ? GATE + 0.24 : -GATE); }
      }
      // the box of honour: marble floor and parapets, seats, and for the emperor's side a canopy
      const z = (s) => sd * (B0 + s), pz = (a, b) => [Math.min(z(a), z(b)), Math.max(z(a), z(b))], X = BOX.x, y = BOX.y;
      box(B.fine, -X, X, POD, y, ...pz(-0.06, BOX.s)); box(B.fine, -X, X, y, y + 0.8, ...pz(-0.06, 0.2)); box(B.gold, -X - 0.04, X + 0.04, y + 0.8, y + 0.88, ...pz(-0.1, 0.24));
      for (const e of both) box(B.fine, e > 0 ? X - 0.2 : -X, e > 0 ? X : -X + 0.2, y, y + 0.8, ...pz(0.2, 2.4));
      box(B.fine, -X, X, y, TOP + 0.4, ...pz(BOX.s - 0.2, BOX.s));
      const roomy = sd < 0 ? [-1.6, 0, 1.6] : [-2.1, -0.7, 0.7, 2.1], [seat, cushion] = chair(), spots = roomy.map((x) => [x, y, z(2), 0]), one = new THREE.Vector3(1.15, 1.15, 1.15);
      same(seat, ctx.M.wood, spots, one); same(cushion, ctx.M.awningRed, spots, one);
      if (sd < 0) {
        for (const e of both) for (const s of [0.45, BOX.s - 0.4]) box(B.gold, e * (X - 0.35) - 0.05, e * (X - 0.35) + 0.05, y, y + 2.7, z(s) - 0.05, z(s) + 0.05);
        const c = [[-X - 0.1, z(0.1)], [X + 0.1, z(0.1)], [X + 0.1, z(BOX.s)], [-X - 0.1, z(BOX.s)]], ap = [0, y + 3.5, z(BOX.s / 2)];
        for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; B.awningRed.tri([a[0], y + 2.7, a[1]], [b[0], y + 2.7, b[1]], ap); B.awningRed.quad([a[0], y + 2.35, a[1]], [b[0], y + 2.35, b[1]], [b[0], y + 2.7, b[1]], [a[0], y + 2.7, a[1]]); }
      }
      // two outside stairs up to the walk along the top
      for (const t of stairT) {
        const p = at(S1, t, sd), nx = p[0] / (A0 + S1) ** 2, nz = p[1] / (B0 + S1) ** 2, n = 15, len = 6.3;
        ctx.push(p[0], p[1], Math.atan2(nx, nz));
        for (let i = 0; i < n; i++) box(B.travertine, -0.95, 0.95, 0, TOP * (1 - i / n), (len * i) / n - (i ? 0 : 0.25), (len * (i + 1)) / n);
        for (const e of both) {
          const x = e * 1.07, a = [0, 0], b = [len, 0], w = 0.12, y0 = TOP + 0.85, y1 = 0.95;
          for (const u of [x - w, x + w]) { const t = (z, y) => [z / 2.6, y / 2.6], c = [[u, 0, 0], [u, 0, len], [u, y1, len], [u, y0, 0]], k = u < x ? [0, 1, 2, 3] : [3, 2, 1, 0]; B.brick.quadUV(...k.map((n) => c[n]), ...k.map((n) => t(c[n][2], c[n][1]))); }
          facing(B.travertine, UP, [x - w - 0.03, y0, 0], [x + w + 0.03, y0, 0], [x + w + 0.03, y1, len], [x - w - 0.03, y1, len]); B.brick.quad([x - w, 0, len], [x + w, 0, len], [x + w, y1, len], [x - w, y1, len]);
          ctx.solid(x - w, x + w, 0, len, y0, y1);
        }
        ctx.solid(-0.95, 0.95, -0.4, len, TOP, 0.1);
        ctx.pop();
      }
    }
    // what the walker stands on: how far out from the arena wall a point lies gives its row
    const doors = both.flatMap((sd) => stairT.map((t) => at(S1, t, sd)));
    ctx.custom(A0 + S1 + 1, (x, z) => {
      if (Math.abs(z) < GATE) return -Infinity;
      const f = (s) => (x / (A0 + s)) ** 2 + (z / (B0 + s)) ** 2;
      if (f(0) < 1 || f(S1) > 1) return -Infinity;
      let lo = 0, hi = S1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (f(m) > 1) lo = m; else hi = m; }
      const y = level(lo);
      if (Math.abs(z) < GATE + 0.24) return y + 0.75;
      if (Math.abs(x) < BOX.x && lo < BOX.s) return lo < 0.24 || lo > BOX.s - 0.2 ? BOX.y + 1.6 : Math.abs(x) > BOX.x - 0.2 && lo < 2.4 ? BOX.y + 0.8 : BOX.y;
      if (lo < 0.24) return POD + 0.75;
      return lo > S1 - 0.26 && !doors.some((d) => Math.hypot(d[0] - x, d[1] - z) < 0.95) ? TOP + 0.85 : y;
    });
  }

  // The four ranges round the court. A row of rooms is laid out along a frame `F`: rooms from u0 to
  // u1 with a door in the middle, `deep` metres back into the building.
  function rooms(F, wall, list, { deep, half, high, skin = 'stucco', ceil = 4.3, shop = false }) {
    for (const [i, r] of list.entries()) {
      const m = (r.u0 + r.u1) / 2;
      q(B[skin], F, [r.u0, 0, -deep], [r.u1, 0, -deep], [r.u1, ceil, -deep], [r.u0, ceil, -deep]);
      for (const u of [r.u0 + 0.15, r.u1 - 0.15]) { q(B[skin], F, [u, 0, -T], [u, 0, -deep], [u, ceil, -deep], [u, ceil, -T], 's'); }
      q(B.wood, F, [r.u0, ceil, -T], [r.u1, ceil, -T], [r.u1, ceil, -deep], [r.u0, ceil, -deep], 't');
      q(B.plank, F, [r.u0, 0.12, 0], [r.u1, 0.12, 0], [r.u1, 0.12, -deep], [r.u0, 0.12, -deep], 't');
      ctx.solidFrame(F, r.u0 - 0.15, r.u0 + 0.15, -deep, -T, ceil); ctx.solidFrame(F, r.u1 - 0.15, r.u1 + 0.15, -deep, -T, ceil);
      ctx.solidFrame(F, r.u0, m - half, -T, 0, ceil); ctx.solidFrame(F, m + half, r.u1, -T, 0, ceil); ctx.solidFrame(F, r.u0, r.u1, -deep - T, -deep, ceil);
      if (shop) { // a masonry counter across part of the front, shelves and jars behind
        fbox(B.stucco, F, m - half, m + 0.45, 0, 0.95, -0.75, -0.1); fbox(B.fine, F, m - half, m + 0.5, 0.95, 1.02, -0.8, -0.05); ctx.solidFrame(F, m - half, m + 0.45, -0.75, 0, 1.02);
        for (const v of [1.3, 1.9]) fbox(B.wood, F, r.u0 + 0.3, r.u1 - 0.3, v, v + 0.05, -deep, -deep + 0.35);
      } else if ((i * 5 + 2) % 7 < 2) { // shut
        fbox(B.door, F, m - half, m + half, 0.12, high, -0.34, -0.26); ctx.solidFrame(F, m - half, m + half, -0.4, -0.2, high);
      } else { // two straw beds, a shelf, and the door standing open
        for (const e of both) { const c = e < 0 ? r.u0 + 0.7 : r.u1 - 0.7; fbox(B.wood, F, c - 0.42, c + 0.42, 0.12, 0.34, -deep + 0.15, -deep + 2.1); fbox(B.stucco, F, c - 0.38, c + 0.38, 0.34, 0.45, -deep + 0.2, -deep + 2.05); fbox((i + e) % 3 ? B.awning : B.awningRed, F, c - 0.4, c + 0.4, 0.45, 0.48, -deep + 0.9, -deep + 2.07); }
        fbox(B.wood, F, m - 0.5, m + 0.5, 1.6, 1.65, -deep, -deep + 0.3); fbox(B.door, F, m + half - 0.02, m + half + 0.05, 0.12, high, -T - 1.1, -T);
      }
    }
  }
  // Doorways or windows with darkness behind them, and the frame round each.
  function holes(F, wall, ops, trim) {
    for (const o of ops) {
      reveal(B[wall], F, o, 0, -T);
      if (!o.open) q(B.void, F, [o.u0, o.v0, -T], [o.u1, o.v0, -T], [o.u1, o.v1, -T], [o.u0, o.v1, -T]);
      if (trim && !o.rise) { fbox(B[trim], F, o.u0 - 0.14, o.u1 + 0.14, o.v1, o.v1 + 0.18, 0, 0.06); if (o.v0 > 1) fbox(B[trim], F, o.u0 - 0.14, o.u1 + 0.14, o.v0 - 0.12, o.v0, 0, 0.09); }
    }
  }
  function ranges() {
    const cells = (w, n, from) => both.flatMap((e) => Array.from({ length: n }, (_, i) => (e < 0 ? { u0: -from - (n - i) * w, u1: -from - (n - 1 - i) * w } : { u0: from + i * w, u1: from + (i + 1) * w })));
    const shift = (l, c) => l.map((r) => ({ u0: r.u0 + c, u1: r.u1 + c })), mids = (l) => l.map((r) => (r.u0 + r.u1) / 2);
    const ops = (ms, half, v0, v1, more) => ms.map((m) => ({ u0: m - half, u1: m + half, v0, v1, ...more })), PASS = 2.1;
    const gate = (c) => ({ u0: c - 1.7, u1: c + 1.7, v0: 0, v1: 2.6, rise: 1.6, open: true });
    const passage = (F, c, len) => { // a way through to the street under a vault
      const V = (k) => { const a = Math.PI - (Math.PI * k) / 10; return [c + 1.7 * Math.cos(a), 2.6 + 1.6 * Math.sin(a)]; };
      for (let k = 0; k < 10; k++) { const a = V(k), b = V(k + 1); q(B.stucco, F, [a[0], a[1], -T], [b[0], b[1], -T], [b[0], b[1], T - len], [a[0], a[1], T - len], 't'); }
      for (const e of both) { q(B.stucco, F, [c + e * 1.7, 0, -T], [c + e * 1.7, 0, T - len], [c + e * 1.7, 2.6, T - len], [c + e * 1.7, 2.6, -T], 's'); ctx.solidFrame(F, c + (e < 0 ? -PASS - 0.1 : 1.7), c + (e < 0 ? -1.7 : PASS + 0.1), -len, 0, F1); }
      q(B.paving, F, [c - 1.7, 0.14, 0], [c + 1.7, 0.14, 0], [c + 1.7, 0.14, -len], [c - 1.7, 0.14, -len], 't');
    };
    const upper = (F, wall, ms, len) => { // the gallery's doors, and windows above its roof
      const d = ops(ms, 0.6, F1 + 0.02, F1 + 2.2), w = ops(ms, 0.45, 11.4, 12.7);
      panel(B[wall], F, 0, len, F1, 10, d); panel(B[wall], F, 0, len, 10, EAVES, w); holes(F, wall, d, 'wood'); holes(F, wall, w, 'travertine');
    };
    for (const s of both) {
      // long sides: cells towards the court, shops towards the street, a passage between
      const list = cells(4.5, 7, PASS), In = frame([-WX, s * WZ], [WX, s * WZ], 0, [0, s * 32]), li = shift(list, WX), d = [...ops(mids(li), 0.65, 0, 2.3, { open: true }), gate(WX)].sort((a, b) => a.u0 - b.u0);
      panel(B.stucco, In, 0, 2 * WX, 1.5, F1, d.map((o) => ({ ...o, v0: 1.5 }))); panel(B.imperial, In, 0, 2 * WX, 0, 1.5, d.map((o) => ({ ...o, v1: 1.5, rise: 0 })));
      panel(B.stucco, In, 0, 2 * WX, 0, 4.3, d, -T); holes(In, 'stucco', d, 'wood'); rooms(In, 'stucco', li, { deep: DEEP, half: 0.65, high: 2.3 });
      upper(In, 'stucco', mids(li), 2 * WX);
      const Out = frame([-OX, s * OZ], [OX, s * OZ], 0, [0, 0]), lo = shift(list, OX), sh = [...ops(mids(lo), 1.45, 0, 2.9, { open: true }), gate(OX)].sort((a, b) => a.u0 - b.u0);
      panel(B.brick, Out, 0, 2 * OX, 0, F1, sh); holes(Out, 'brick', sh, 'wood'); rooms(Out, 'brick', lo, { deep: OZ - WZ - DEEP - T, half: 1.45, high: 2.9, shop: true });
      panel(B.stucco, Out, OX - 33.6, OX + 33.6, 0, 4.3, sh, -T);
      passage(In, WX, OZ - WZ);
      const ms = Array.from({ length: 21 }, (_, i) => OX + (i - 10) * 4.5);
      for (const [a, b, v0, v1] of [[F1, F2, 6.5, 8], [F2, EAVES, 10.8, 12.3]]) { const w = ops(ms, 0.5, v0, v1); panel(B.brick, Out, 0, 2 * OX, a, b, w); holes(Out, 'brick', w, 'travertine'); }
      // short sides: cells, the great gate towards the amphitheatre on the west, the hall on the east
      const hall = s > 0, HW = 6.5, side = hall ? cells(4.4, 4, HW) : cells(4.4, 5, PASS), Si = frame([s * WX, -WZ], [s * WX, WZ], 0, [s * 45, 0]), ls = shift(side, WZ);
      const ds = [...ops(mids(ls), 0.65, 0, 2.3, { open: true }), hall ? { u0: WZ - HW + 0.5, u1: WZ + HW - 0.5, v0: 0, v1: 4.3, open: true, hall } : gate(WZ)].sort((a, b) => a.u0 - b.u0), plain = ds.filter((o) => !o.hall);
      panel(B.stucco, Si, 0, 2 * WZ, 1.5, F1, ds.map((o) => ({ ...o, v0: 1.5 }))); panel(B.imperial, Si, 0, 2 * WZ, 0, 1.5, ds.map((o) => ({ ...o, v1: 1.5, rise: 0 })));
      panel(B.stucco, Si, 0, 2 * WZ, 0, 4.3, ds, -T); holes(Si, 'stucco', plain, 'wood'); rooms(Si, 'stucco', ls, { deep: DEEP, half: 0.65, high: 2.3 });
      upper(Si, 'stucco', shift(cells(4.4, 5, PASS), WZ).map((r) => (r.u0 + r.u1) / 2), 2 * WZ);
      const So = frame([s * OX, -OZ], [s * OX, OZ], 0, [0, 0]), g = hall ? [] : [gate(OZ)];
      panel(B.brick, So, 0, 2 * OZ, 0, F1, g); holes(So, 'brick', g);
      const mz = Array.from({ length: 15 }, (_, i) => OZ + (i - 7) * 4.7);
      for (const [a, b, v0, v1] of [[F1, F2, 6.5, 8], [F2, EAVES, 10.8, 12.3]]) { const w = ops(mz, 0.5, v0, v1); panel(B.brick, So, 0, 2 * OZ, a, b, w); holes(So, 'brick', w, 'travertine'); }
      const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]), hx = 47.5;
      if (hall) shrine(hx, HW); else { passage(Si, WZ, OX - WX); for (const e of both) { fbox(B.fine, So, OZ + e * 2.2 - 0.4, OZ + e * 2.2 + 0.4, 0, 4.4, 0, 0.3); } fbox(B.fine, So, OZ - 2.9, OZ + 2.9, 4.4, 5.1, 0, 0.4); }
      // the solid parts: the corners, with their stairs, and what lies behind the cells
      const wide = hall ? HW : PASS;
      for (const e of both) { const z = (a, b) => (e > 0 ? [a, b] : [-b, -a]); ctx.solid(...x(33.75, OX), ...z(WZ, OZ), EAVES); ctx.solid(...x(WX, OX), ...z(24.2, WZ + 0.1), EAVES); ctx.solid(...x(WX + DEEP, OX), ...z(wide, 24.3), EAVES); }
      if (hall) ctx.solid(hx, OX, -HW, HW, EAVES);
    }
    // plinth and cornices; the low plinth stops at doors, so only the blank corners have it
    const r = [[-OX, -OZ], [OX, -OZ], [OX, OZ], [-OX, OZ]];
    sweep(B.travertine, r, [[0, F1 - 0.1], [0.1, F1 - 0.04], [0.1, F1 + 0.1], [0, F1 + 0.16]]);
    sweep(B.travertine, r, [[0, EAVES - 0.6], [0.12, EAVES - 0.52], [0.12, EAVES - 0.3], [0.4, EAVES - 0.2], [0.4, EAVES], [0, EAVES + 0.05]]);
  }

  // The large room on the short side, thought to be the chapel of the emperors: marble walls, two
  // columns in the opening, and the emperor in armour between Hercules and Mercury.
  function shrine(back, hw) {
    const H = 4.3, x0 = WX + T;
    const F = frame([back, -hw], [back, hw], 0, [back + 5, 0]);
    q(B.fine, F, [0, 0, 0], [2 * hw, 0, 0], [2 * hw, H, 0], [0, H, 0]); fbox(B.giallo, F, 0, 2 * hw, 1.1, 1.3, 0, 0.05);
    for (const e of both) { const G = frame([x0, e * hw], [back, e * hw], 0, [x0, e * 20]); q(B.fine, G, [0, 0, 0], [G.L, 0, 0], [G.L, H, 0], [0, H, 0]); fbox(B.giallo, G, 0, G.L, 1.1, 1.3, 0, 0.05); ctx.solid(WX, back, e > 0 ? hw - 0.5 : -hw - 0.1, e > 0 ? hw + 0.1 : -hw + 0.5, F1); }
    for (const [z, w, h] of [[0, 1.15, 3.95], [-2.6, 0.9, 3.5], [2.6, 0.9, 3.5]]) fbox(B.pavon, F, hw + z - w, hw + z + w, 1.1, h, 0, 0.06); // coloured panels behind the statues
    B.floor.quad([WX, 0.22, hw], [back, 0.22, hw], [back, 0.22, -hw], [WX, 0.22, -hw]); ctx.solid(WX, back, -hw, hw, 0.22);
    B.wood.quad([x0, H - 0.01, -hw], [back, H - 0.01, -hw], [back, H - 0.01, hw], [x0, H - 0.01, hw]);
    for (const e of both) ctx.column(WX + 0.25, 0.22, e * 2.1, H - 0.22, 0.46, 0, true);
    box(B.fine, back - 2.3, back - 0.4, 0.22, 1.1, -3.6, 3.6); ctx.solid(back - 2.3, back, -3.6, 3.6, 3);
    statue(B, back - 1.3, 1.1, 0, 2.5, -Math.PI / 2, 'general'); statue(B, back - 1.3, 1.1, -2.6, 2.1, -Math.PI / 2, 'hercules'); statue(B, back - 1.3, 1.1, 2.6, 2.1, -Math.PI / 2, 'mercury');
    box(B.fine, back - 5, back - 4.2, 0.22, 1.25, -0.45, 0.45); ctx.solid(back - 5, back - 4.2, -0.45, 0.45, 1.25);
  }

  function roofs() {
    const rx = (OX + WX) / 2, rz = (OZ + WZ) / 2, up = EAVES + 2.3;
    ring(B.roof, OX + 0.6, OZ + 0.6, EAVES - 0.05, rx, rz, up); ring(B.roof, rx, rz, up, WX - 0.5, WZ - 0.5, EAVES - 0.05);
    ring(B.wood, WX, WZ, EAVES - 0.1, WX - 0.5, WZ - 0.5, EAVES - 0.1, DOWN); beam(B.roof, rx, rz, up - 0.1, up + 0.12, 0.16);
  }

  // Practice posts in the arena, and racks of wooden swords and shields under the porticoes.
  function gear() {
    for (const [x, z] of [[-14, -4], [-9, 4.5], [-3, -5.5], [4, 5], [10, -4.5], [15, 3]]) { box(B.wood, x - 0.12, x + 0.12, 0, 1.85, z - 0.12, z + 0.12); box(B.plank, x - 0.45, x + 0.45, 1.25, 1.36, z - 0.05, z + 0.05); ctx.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 1.85); }
    for (const s of both) for (const x of [-24.6, -6.6, 6.6, 24.6]) {
      const F = frame([x - 1.05, s * WZ], [x + 1.05, s * WZ], 0.2, [0, s * 40]); // between two doors
      for (const u of [0, 2]) fbox(B.wood, F, u, u + 0.08, 0, 1.5, 0.2, 0.28);
      for (const v of [0.35, 1.3]) fbox(B.wood, F, 0, 2.08, v, v + 0.07, 0.18, 0.3);
      for (let i = 0; i < 6; i++) fbox(B.plank, F, 0.2 + i * 0.14, 0.24 + i * 0.14, 0.42, 1.42, 0.3, 0.33);
      for (let i = 0; i < 2; i++) { const u = 1.1 + i * 0.48; fbox(i ? B.awningRed : B.door, F, u, u + 0.42, 0.25, 1.2, 0.31, 0.36); fbox(B.bronze, F, u + 0.15, u + 0.27, 0.66, 0.8, 0.36, 0.42); }
      ctx.solidFrame(F, 0, 2.08, 0, 0.42, 1.5);
    }
  }
}
