import * as THREE from 'three';
import { box, gable, statue, sweep } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { orderColumn } from './colosseum.js';

// The Tabularium: a blind stone base 73.6 m long that lifts the hill's edge above the Forum, on it a
// gallery of eleven arches between Doric half columns (each arch 7.5 m high and 3.5 m wide), which
// linked the two summits of the Capitoline. These still stand. The Corinthian storey above is lost but
// for fragments; its portico, record rooms and porch are restored here from the common reading of the
// building as an archive. In a recess at the back stands the little Temple of Veiovis.
//
// +z faces the Forum; y = 0 is the ground before the base; the square behind lies level with the top floor.

const W = 36.8, ZF = 5, ZB = -18, Y1 = 12.5, Y2 = 22.5, Y3 = 32.7;          // half length, front, back; floors and eaves
const N = 11, BAY = 67 / N, T = 1.2, GB = -1.2;                             // the gallery's bays, wall, back wall
const SX = -30, RUN = 17.5, S0 = -5.2, S1 = -2.2, HOLE = -17.7;             // the stair up: start, length, sides, where the floor above opens
const CUT = [-W, -22, -8, 8, 22, W], REAR = -35;                            // walls between the record rooms; edge of the terrace
const both = [-1, 1];
const BASE = [[0.5, 0], [0.5, 0.7], [0.3, 0.95], [0.12, 1.05], [0, 1.2]];

export function tabularium(ctx) {
  const B = ctx.bufs;
  const same = (geom, mat, spots, scale, tint) => { // one instanced mesh for everything alike
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, y, z, a = 0, c], i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...ctx.toWorld(x, y, z)), rot.setFromAxisAngle(up, ctx.rot + a), scale)); if (tint || c) mesh.setColorAt(i, new THREE.Color(c ?? tint)); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };
  const slab = (x0, x1, z0, z1, top, thick) => ctx.solidFrame(frame([x0, z0], [x1, z0], 0, [0, -999]), 0, x1 - x0, 0, z1 - z0, top, thick);
  const flat = (buf, x0, x1, y, z0, z1) => buf.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  const ceil = (buf, x0, x1, y, z0, z1) => buf.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  // A wall with openings between two points, `ref` on its inner side; heights of openings count from y0.
  const wall = (a, b, y0, y1, ref, ops, out, inn, t = 1, trim = B.travertine) => {
    const F = frame(a, b, y0, ref), I = { ...F, back: !F.back }, h = y1 - y0, L = F.L;
    if (out) panel(out, F, 0, L, 0, h, ops); if (inn) panel(inn, I, 0, L, 0, h, ops, -t);
    let u = 0; for (const o of ops) { reveal(trim, F, o, 0, -t); ctx.solidFrame(F, u, o.u0, -t, 0, y1, h); u = o.u1; if (o.v0 > 0.3) ctx.solidFrame(F, o.u0, o.u1, -t, 0, y0 + o.v0, o.v0); ctx.solidFrame(F, o.u0, o.u1, -t, 0, y1, h - o.v1); }
    ctx.solidFrame(F, u, L, -t, 0, y1, h); return F;
  };
  const trim = (F, o, w = 0.35, buf = B.travertine) => { for (const [a, b, c, d] of [[o.u0 - w, o.u0, o.v0, o.v1 + w], [o.u1, o.u1 + w, o.v0, o.v1 + w], [o.u0, o.u1, o.v1, o.v1 + w]]) fbox(buf, F, a, b, c, d, 0, 0.12); fbox(buf, F, o.u0 - w - 0.15, o.u1 + w + 0.15, o.v1 + w, o.v1 + w + 0.2, 0, 0.3); };

  base(); gallery(); stair(); ends(); upper(); porch(); ctx.push(-28.6, 0, 0); veiovis(); ctx.pop();

  // Peperino blocks, a row of small windows lighting the corridor inside, and the door that the Temple of Vespasian blocked.
  function base() {
    const F = frame([-W, ZF], [W, ZF], 0, [0, -9]), ops = [];
    for (let i = 0; i < N; i++) { const m = W - 33.5 + (i + 0.5) * BAY; ops.push({ u0: m - 0.45, u1: m + 0.45, v0: 7.6, v1: 9.3 }); }
    const door = { u0: 16.9, u1: 19.4, v0: 0, v1: 4 }; // round the corner of the temple, filled with masonry
    panel(B.peperino, F, 0, 2 * W, 0, 6, [door]); reveal(B.peperino, F, door, 0, -0.4); q(B.peperino, F, [door.u0, 0, -0.4], [door.u1, 0, -0.4], [door.u1, 4, -0.4], [door.u0, 4, -0.4]); fbox(B.travertine, F, door.u0 - 0.5, door.u1 + 0.5, 4, 4.6, 0, 0.1);
    panel(B.peperino, F, 0, 2 * W, 6, Y1, ops); for (const o of ops) { reveal(B.peperino, F, o, 0, -1.4); q(B.void, F, [o.u0, o.v0, -1.4], [o.u1, o.v0, -1.4], [o.u1, o.v1, -1.4], [o.u0, o.v1, -1.4]); fbox(B.travertine, F, o.u0 - 0.2, o.u1 + 0.2, o.v0 - 0.25, o.v0, 0, 0.12); }
    fbox(B.fine, F, 12.6, 15.4, 2.6, 3.7, 0, 0.08); // the plaque naming Lutatius Catulus
    for (const s of both) { const E = frame([s * W, ZF], [s * W, REAR], 0, [0, -9]); panel(B.peperino, E, 0, E.L, -3, Y1, []); panel(B.peperino, E, ZF - ZB, E.L, Y1, Y2, []); }
    box(B.peperino, -W, W, Y1, Y2 - 0.02, REAR, REAR + 0.5, { top: false });
    sweep(B.peperino, [[-W, REAR], [-W, ZF], [W, ZF], [W, REAR]], BASE, false);
    for (const [y, h, e] of [[6, 0.3, 0.12], [Y1 - 0.75, 0.35, 0.18], [Y1 - 0.4, 0.4, 0.4]]) fbox(B.travertine, F, 0, 2 * W, y, y + h, 0, e);
    ctx.solid(-W, W, S0, ZF, Y1);
    ctx.solid(-W, W, REAR, S0, Y2); // the hill side is filled up to the top floor
  }

  // Eleven bays, each under its own cloister vault.
  function gallery() {
    const F = frame([-W, ZF], [W, ZF], Y1, [0, -9]), I = { ...F, back: !F.back }, h = Y2 - Y1, ops = [], z1 = ZF - T, X = 33.5, cols = [];
    for (let i = 0; i < N; i++) { const m = W - X + (i + 0.5) * BAY; ops.push({ u0: m - 1.75, u1: m + 1.75, v0: 0, v1: 5.75, rise: 1.75 }); }
    panel(B.peperino, F, 0, 2 * W, 0, h, ops); panel(B.peperino, I, W - X, W + X, 0, h, ops, -T);
    for (const o of ops) {
      const m = (o.u0 + o.u1) / 2; reveal(B.peperino, F, o, 0, -T); fbox(B.travertine, F, o.u0, o.u1, 0, 0.95, -0.75, -0.35); fbox(B.travertine, F, o.u0, o.u1, 0.95, 1.07, -0.85, -0.25);
      for (const u of [o.u0, o.u1]) fbox(B.travertine, F, u - (u < m ? 0.5 : 0.02), u + (u < m ? 0.02 : 0.5), 5.45, 5.75, -T, 0.12);
      fbox(B.travertine, F, m - 0.28, m + 0.28, 7.45, 7.95, 0, 0.16);
    }
    let u = 0; for (const o of ops) { ctx.solidFrame(F, u, o.u0, -T, 0, Y2 - 0.4, h - 0.4); ctx.solidFrame(F, o.u0, o.u1, -0.85, -0.25, Y1 + 1.07, 1.07); u = o.u1; } ctx.solidFrame(F, u, 2 * W, -T, 0, Y2 - 0.4, h - 0.4);
    for (let i = 0; i <= N; i++) { const x = -X + i * BAY; cols.push([x, Y1, ZF + 0.08]); fbox(B.peperino, F, W + x - 0.75, W + x + 0.75, 0, 7.95, 0, 0.1); }
    for (const s of both) fbox(B.peperino, F, W + s * (W - 0.7) - 0.7, W + s * (W - 0.7) + 0.7, 0, 7.95, 0, 0.18);
    same(orderColumn('doric', 7.95 / 1.02), ctx.M.columnFine, cols, new THREE.Vector3(1.02, 7.95, 1.02), '#b3a58e');
    // architrave, triglyphs, cornice
    fbox(B.travertine, F, 0, 2 * W, 7.95, 8.55, 0, 0.55); fbox(B.travertine, F, 0, 2 * W, 8.55, 8.65, 0, 0.62); fbox(B.peperino, F, 0, 2 * W, 8.65, 9.4, 0, 0.5); fbox(B.travertine, F, 0, 2 * W, 9.4, 9.6, 0, 0.8); fbox(B.travertine, F, 0, 2 * W, 9.6, h, 0, 1.1);
    const nt = N * 4; for (let i = 0; i <= nt; i++) { const c = W - X + (i * 2 * X) / nt; for (const d of [-0.22, 0, 0.22]) fbox(B.travertine, F, c + d - 0.08, c + d + 0.08, 8.65, 9.4, 0.5, 0.58); }
    // inside
    flat(B.paving, -W, W, Y1 + 0.02, GB, ZF); ctx.solid(-W, W, GB, ZF, Y1);
    const back = N * BAY, K = frame([-X, GB], [X, GB], Y1, [0, -9]), doors = []; // it looks out, towards the Forum
    for (let i = 0; i < N; i += 2) if (i !== 0) { const m = (i + 0.5) * BAY; doors.push({ u0: m - 0.75, u1: m + 0.75, v0: 0, v1: 3 }); }
    const up = { u0: 0.7, u1: 2.7, v0: 0, v1: 3.2 }; panel(B.peperino, K, 0, back, 0, h, [up, ...doors]);
    for (const o of [up, ...doors]) { reveal(B.travertine, K, o, 0, o === up ? S1 - GB : -0.4); trim(K, o, 0.25); if (o !== up) { fbox(B.door, K, o.u0, o.u1, 0, o.v1, -0.42, -0.32); fbox(B.bronze, K, (o.u0 + o.u1) / 2 - 0.02, (o.u0 + o.u1) / 2 + 0.02, 0.1, o.v1 - 0.1, -0.32, -0.29); } }
    ctx.solidFrame(K, 0, up.u0, S1 - GB, 0, Y2 - 0.6, h - 0.6); ctx.solidFrame(K, up.u1, back, S1 - GB, 0, Y2 - 0.6, h - 0.6); ctx.solidFrame(K, up.u0, up.u1, S1 - GB, 0, Y2 - 0.6, h - 3.8);
    for (let i = 0; i < N; i++) {
      const a = -X + i * BAY, b = a + BAY, m = (a + b) / 2, c = (GB + z1) / 2, hz = (z1 - GB) / 2, hx = BAY / 2 - 0.45, ys = Y1 + 6.9, k = 6, R = 2.4;
      for (const x of i ? [a] : []) { for (const [p, r] of [[z1 - 0.7, z1], [GB, GB + 0.7]]) box(B.peperino, x - 0.45, x + 0.45, Y1, ys, p, r); box(B.peperino, x - 0.45, x + 0.45, ys - 0.5, Y2 - 0.6, GB, z1, { bottom: true }); for (const [p, r] of [[z1 - 0.7, z1], [GB, GB + 0.7]]) slab(x - 0.45, x + 0.45, p, r, ys, 6.9); }
      const P = (t) => [Math.cos((t / k) * Math.PI / 2), ys + R * Math.sin((t / k) * Math.PI / 2)];
      for (let t = 0; t < k; t++) { const [s0, y0] = P(t), [s1, y1] = P(t + 1), g = (s, y) => [[m - hx * s, y, c - hz * s], [m + hx * s, y, c - hz * s], [m + hx * s, y, c + hz * s], [m - hx * s, y, c + hz * s]], A = g(s0, y0), C = g(s1, y1); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; B.shadePlaster.quad(A[e], A[f], C[f], C[e]); } }
    }
    for (const i of [1, 3, 5, 7, 9]) { const x = -X + (i + 0.5) * BAY; box(B.fine, x - 0.45, x + 0.45, Y1, Y1 + 1.1, GB, GB + 0.8); statue(B, x, Y1 + 1.1, GB + 0.4, 2.1, 0, ['magistrate', 'woman', 'priest'][i % 3]); slab(x - 0.45, x + 0.45, GB, GB + 0.8, Y1 + 1.1, 1.1); }
  }

  // The way up behind the gallery's back wall, coming out in one of the record rooms.
  function stair() {
    const n = 56, rise = (Y2 - Y1) / n, run = RUN / n, end = SX + RUN;
    flat(B.paving, -W + 1, SX, Y1 + 0.02, S0, S1);
    for (let i = 0; i < n; i++) { const x = SX + i * run, y = Y1 + i * rise; B.travertine.quad([x, y, S0], [x, y, S1], [x, y + rise, S1], [x, y + rise, S0]); B.travertine.quad([x, y + rise, S1], [x + run, y + rise, S1], [x + run, y + rise, S0], [x, y + rise, S0]); }
    for (const [z, d] of [[S0, 1], [S1, -1]]) { const p = [[-W + 1, Y1, z], [end, Y1, z], [end, Y2, z], [-W + 1, Y2, z]]; if (d > 0) B.shadePlaster.quad(...p); else B.shadePlaster.quad(p[1], p[0], p[3], p[2]); }
    B.shadePlaster.quad([-W + 1, Y1, S1], [-W + 1, Y1, S0], [-W + 1, Y2, S0], [-W + 1, Y2, S1]); ceil(B.shadePlaster, -W + 1, HOLE, Y2 - 0.5, S0, S1); B.shadePlaster.quad([HOLE, Y2 - 0.5, S1], [HOLE, Y2 - 0.5, S0], [HOLE, Y2, S0], [HOLE, Y2, S1]);
    ctx.push(SX, (S0 + S1) / 2, Math.PI / 2); ctx.solid(-1.5, 1.5, 0, RUN, Y1, Y2); ctx.pop();
    for (const [a, b, c, d] of [[HOLE - 0.25, HOLE, S0 - 0.25, S1 + 0.1], [HOLE, end, S0 - 0.25, S0], [HOLE, end, S1 - 0.1, S1 + 0.1]]) { box(B.travertine, a, b, Y2, Y2 + 1, c, d); slab(a, b, c, d, Y2 + 1, 1); }
  }

  // The gallery runs out at both ends on a landing against the hill.
  function ends() {
    for (const s of both) {
      const x = s * W, d = { v0: 0, v1: 4.6 }, F = wall([x, ZF], [x, GB], Y1, Y2 - 0.6, [0, 0], [{ u0: 1.9, u1: 4.5, ...d }], B.peperino, null, W - 33.5); trim(F, { u0: 1.9, u1: 4.5, ...d });
      const I = { ...F, back: !F.back }; panel(B.peperino, I, 0, ZF - GB, 0, 9.4, [{ u0: 1.9, u1: 4.5, ...d }], -(W - 33.5)); panel(B.peperino, F, ZF - GB, ZF - ZB, 0, Y2 - Y1, []); ctx.solidFrame(F, ZF - GB, ZF - ZB, -1, 0, Y2 - 0.6, 9.4);
      fbox(B.travertine, F, 0, ZF - ZB, 9.6, 10, 0, 0.5); panel(B.peperino, F, 0, ZF - GB, 9.4, 10, []);
      const a = s > 0 ? W : -W - 13.4, b = a + 13.4; box(B.peperino, a, b, -2, Y1, -1.4, 4.6, { top: B.paving }); ctx.solid(a, b, -1.4, 4.6, Y1);
      for (const [c, e] of [[-1.4, -0.9], [4.1, 4.6]]) { box(B.travertine, a, b, Y1, Y1 + 1, c, e); slab(a, b, c, e, Y1 + 1, 1); }
    }
  }

  // The lost storey: a Corinthian portico on the Forum side, five rooms for the records behind it.
  function upper() {
    const n = 22, xs = Array.from({ length: n + 1 }, (_, i) => -W + 0.8 + (i * (2 * W - 1.6)) / n), H = Y3 - 1.6 - Y2, za = ZF - 0.8, zw = -1, mid = [-15, 0, 15], cz = ZB;
    flat(B.paving, -W, HOLE, Y2 + 0.01, ZB, ZF); flat(B.paving, SX + RUN, W, Y2 + 0.01, ZB, ZF); flat(B.paving, HOLE, SX + RUN, Y2 + 0.01, S1, ZF); flat(B.paving, HOLE, SX + RUN, Y2 + 0.01, ZB, S0);
    slab(-W, W, S1, ZF, Y2, 0.6); slab(-W, HOLE, S0, S1, Y2, 0.5); ctx.solid(SX + RUN, W, S0, S1, Y2);
    for (const x of xs) { ctx.column(x, Y2, za, H, 0.92, 5, true); }
    for (let i = 0; i < n; i++) { box(B.travertine, xs[i] + 0.46, xs[i + 1] - 0.46, Y2 + 0.9, Y2 + 1.05, za - 0.2, za + 0.2, { bottom: true }); for (let k = 0; k < 7; k++) { const x = xs[i] + 0.62 + k * 0.35; box(B.travertine, x - 0.05, x + 0.05, Y2, Y2 + 0.9, za - 0.06, za + 0.06, { top: false }); } slab(xs[i], xs[i + 1], za - 0.2, za + 0.2, Y2 + 1.05, 1.05); }
    const y = Y3 - 1.6, P = [[-W, ZB], [-W, ZF - 0.3], [W, ZF - 0.3], [W, ZB]];
    box(B.travertine, -W, W, y, Y3, za - 0.5, za + 0.5, { bottom: true }); sweep(B.travertine, P, [[0, y], [0.05, y + 0.5], [0.12, y + 0.55], [0.12, y + 0.62], [0.04, y + 0.65], [0.04, y + 1.05], [0.2, y + 1.15], [0.6, y + 1.25], [0.6, y + 1.42], [0.72, Y3], [0, Y3]]);
    ceil(B.coffer, -W, W, y + 0.02, zw, za);
    // walls: painted plaster within the portico, stone on the hill side
    const O = (list, hw, h) => list.map((x) => ({ u0: x + W - hw, u1: x + W + hw, v0: 0, v1: h })), front = O([-29.4, -10.2, 0, 15, 29.4], 1.1, 4.4); front[2] = O([0], 1.7, 5.8)[0];
    const F = wall([-W, zw], [W, zw], Y2, Y3, [0, -9], front, B.painted, B.painted, 0.8, B.fine); for (const o of front) trim(F, o, 0.35, B.fine);
    let u = 0; for (const o of [...front, { u0: 2 * W, u1: 2 * W }]) { fbox(B.fresco, F, u, o.u0 - 0.35, 0, 1.6, 0, 0.03); fbox(B.fine, F, u, o.u0 - 0.35, 1.6, 1.75, 0, 0.06); u = o.u1 + 0.35; }
    const rear = [{ u0: W - 1.7, u1: W + 1.7, v0: 0, v1: 5.8 }], wins = []; for (const x of [-32, -26.5, -18, -12, 12, 18, 26.5, 32]) wins.push({ u0: x + W - 0.7, u1: x + W + 0.7, v0: 4.6, v1: 6.8 });
    const K = wall([-W, cz], [W, cz], Y2, Y3, [0, -9], [...wins.slice(0, 4), ...rear, ...wins.slice(4)], B.peperino, B.painted, 0.8); trim(K, rear[0]); for (const o of wins) { trim(K, o, 0.22); for (const t of [-0.35, 0, 0.35]) fbox(B.bronze, K, (o.u0 + o.u1) / 2 + t - 0.025, (o.u0 + o.u1) / 2 + t + 0.025, o.v0, o.v1, -0.4, -0.35); }
    for (const s of both) { const E = wall([s * W, zw], [s * W, ZB], Y2, Y3, [0, -9], [], B.peperino, B.painted, 0.8); fbox(B.travertine, E, 0, E.L, 0, 0.5, 0, 0.15); }
    for (const x of CUT.slice(1, 5)) { box(B.painted, x - 0.3, x + 0.3, Y2, y, ZB + 0.8, zw - 0.8, { top: false }); slab(x - 0.3, x + 0.3, ZB, zw, Y3, Y3 - Y2); }
    ceil(B.wood, -W, W, y - 0.6, ZB, zw); for (let x = -W + 2; x < W; x += 2.3) box(B.wood, x - 0.15, x + 0.15, y - 0.95, y - 0.6, ZB + 0.8, zw - 0.8, { top: false, bottom: true });
    // record rooms: cupboards round the walls, filled with tied bundles of tablets, and a table
    const books = [], tone = ['#6b4526', '#8a5a30', '#a8794a', '#4d3220', '#7d2f22'], cupboard = (x0, x1, z0, z1, way) => {
      const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0; box(B.wood, x0, x1, Y2, Y2 + 0.25, z0, z1); box(B.wood, x0, x1, Y2 + 2.75, Y2 + 2.9, z0, z1, { bottom: true });
      if (along) box(B.wood, x0, x1, Y2 + 0.25, Y2 + 2.75, way > 0 ? z0 : z1 - 0.06, way > 0 ? z0 + 0.06 : z1); else box(B.wood, way > 0 ? x0 : x1 - 0.06, way > 0 ? x0 + 0.06 : x1, Y2 + 0.25, Y2 + 2.75, z0, z1);
      for (const v of [0.85, 1.5, 2.1]) box(B.wood, x0, x1, Y2 + v, Y2 + v + 0.05, z0, z1, { bottom: true });
      const k = Math.round(L / 1.6); for (let i = 0; i <= k; i++) { const c = (L * i) / k; if (along) box(B.wood, Math.max(x0, x0 + c - 0.04), Math.min(x1, x0 + c + 0.04), Y2 + 0.25, Y2 + 2.75, z0, z1); else box(B.wood, x0, x1, Y2 + 0.25, Y2 + 2.75, Math.max(z0, z0 + c - 0.04), Math.min(z1, z0 + c + 0.04)); }
      for (const v of [0.25, 0.9, 1.55, 2.15]) for (let c = 0.22; c < L - 0.15; c += 0.29) { const r = Math.abs(Math.sin(c * 91.7 + x0 * 13.1 + v * 47.3)); if (r < 0.16) continue; const p = along ? [x0 + c, (z0 + z1) / 2] : [(x0 + x1) / 2, z0 + c]; books.push([p[0], Y2 + v + 0.05, p[1], along ? 0 : Math.PI / 2, tone[Math.floor(r * 49.9) % 5]]); }
      slab(x0, x1, z0, z1, Y2 + 2.9, 2.9);
    };
    for (let i = 0; i < 5; i++) if (i !== 2) {
      const a = CUT[i] + (i ? 0.3 : 0.8), b = CUT[i + 1] - (i < 4 ? 0.3 : 0.8), zi = ZB + 0.8, zo = zw - 0.8, stairs = i === 1;
      cupboard(a, b, zi, zi + 0.45, 1); cupboard(a, a + 0.45, zi + 0.6, stairs ? -6 : zo - 0.3, 1); cupboard(b - 0.45, b, zi + 0.6, stairs ? -7.5 : zo - 0.3, -1);
      const m = (a + b) / 2, z = -11.5; box(B.wood, m - 1.8, m + 1.8, Y2 + 0.8, Y2 + 0.88, z - 0.5, z + 0.5, { bottom: true }); for (const s of both) box(B.wood, m + s * 1.5 - 0.08, m + s * 1.5 + 0.08, Y2, Y2 + 0.8, z - 0.4, z + 0.4); slab(m - 1.8, m + 1.8, z - 0.5, z + 0.5, Y2 + 0.88, 0.88); for (const d of [-1, -0.2, 0.9]) books.push([m + d, Y2 + 0.88, z, d, tone[2]]);
      for (const s of both) { box(B.wood, m + s * 0.9 - 0.25, m + s * 0.9 + 0.25, Y2, Y2 + 0.45, z + 0.8, z + 1.2); }
    }
    const book = new THREE.BoxGeometry(1, 1, 1); book.translate(0, 0.5, 0); same(book, new THREE.MeshStandardMaterial({ roughness: 0.85 }), books, new THREE.Vector3(0.19, 0.36, 0.28));
    // the hall in the middle: laws on bronze tablets
    flat(B.floor, -7.7, 7.7, Y2 + 0.03, ZB + 0.8, zw - 0.8);
    for (const s of both) {
      const G = frame([s * 7.7, ZB + 0.8], [s * 7.7, zw - 0.8], Y2, [s * 20, -9]); fbox(B.fresco, G, 0, G.L, 0, 1.1, 0, 0.03); fbox(B.fine, G, 0, G.L, 1.1, 1.22, 0, 0.07);
      for (let k = 0; k < 5; k++) { const c = 1.6 + k * 3.05; for (const v of [1.6, 3.9]) { fbox(B.fine, G, c - 0.85, c + 0.85, v - 0.1, v + 2.1, 0, 0.05); fbox(B.cast, G, c - 0.75, c + 0.75, v, v + 2, 0.05, 0.09); for (let l = 0; l < 9; l++) fbox(B.dark, G, c - 0.62, c + 0.62 - (l % 3) * 0.12, v + 0.22 + l * 0.19, v + 0.25 + l * 0.19, 0.09, 0.093); } }
      box(B.fine, s * 5.4 - 0.5, s * 5.4 + 0.5, Y2, Y2 + 1.2, zw - 1.9, zw - 0.9); statue(B, s * 5.4, Y2 + 1.2, zw - 1.4, 2.3, Math.PI, s > 0 ? 'magistrate' : 'priest'); slab(s * 5.4 - 0.5, s * 5.4 + 0.5, zw - 1.9, zw - 0.9, Y2 + 1.2, 1.2);
    }
    gable(B.roof, B.peperino, -W, W, Y3, ZB, ZF - 0.3, { rise: 4.4, over: 0.6, alongX: true });
    for (const s of both) { const zm = (ZB + ZF - 0.3) / 2; box(B.fine, s * W - 0.5, s * W + 0.5, Y3 + 4.3, Y3 + 4.8, zm - 0.5, zm + 0.5); statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, s * W, Y3 + 4.8, zm, 2.4, 0, 'figure'); }
  }

  // The entrance from the square on the hill, and the paved terrace in front of it.
  function porch() {
    const z = -23.5, h = 7.6, y = Y2 + h; flat(B.paving, -19, W, Y2 + 0.01, REAR, ZB); flat(B.paving, -W, -19, Y2 + 0.01, -20, ZB);
    for (const x of [-6.6, -2.4, 2.4, 6.6]) ctx.column(x, Y2, z, h, 0.86, 5, true);
    box(B.travertine, -7.3, 7.3, y, y + 1.1, z - 0.45, ZB, { bottom: true }); box(B.travertine, -7.7, 7.7, y + 1.1, y + 1.35, z - 0.85, ZB, { bottom: true });
    gable(B.roof, B.travertine, -7.3, 7.3, y + 1.35, z - 0.45, ZB + 4, { rise: 2, over: 0.4 });
    for (const x of [-12, 12, 20, 28]) { box(B.fine, x - 0.7, x + 0.7, Y2, Y2 + 0.25, -29.7, -28.3); box(B.ashlar, x - 0.5, x + 0.5, Y2 + 0.25, Y2 + 1.8, -29.5, -28.5); statue(B, x, Y2 + 1.8, -29, 2.3, Math.PI, ['general', 'magistrate', 'woman', 'priest'][Math.abs(x) % 4 ? 2 : (x / 4 + 8) % 4]); slab(x - 0.7, x + 0.7, -29.7, -28.3, Y2 + 1.8, 1.8); }
  }

  // Broader than deep: a cella of 15 by 8.9 m with four Ionic columns before the middle of its long side.
  function veiovis() {
    const f = Y2 + 1.5, zA = -20.6, zC = zA - 8.9, zP = zC - 4, h = 6.4, t = 0.6, V = B.travertine;
    ctx.solid(-7.8, 7.8, zC - 0.3, zA + 0.3, f); ctx.solid(-4.3, 4.3, zP - 0.3, zC, f); box(V, -7.8, 7.8, Y2 - 0.2, f, zC - 0.3, zA + 0.3, { top: B.floor }); box(V, -4.3, 4.3, Y2 - 0.2, f, zP - 0.3, zC, { top: B.paving });
    for (const p of [[[-7.8, zC - 0.3], [-7.8, zA + 0.3], [7.8, zA + 0.3], [7.8, zC - 0.3]]]) { sweep(V, p, [[0.2, Y2], [0.2, Y2 + 0.2], [0, Y2 + 0.4]], false); sweep(V, p, [[0, f - 0.25], [0.15, f - 0.12], [0.15, f], [0, f]], false); }
    for (let i = 0; i < 7; i++) box(V, -3.6, 3.6, Y2, f - ((i + 1) * 1.5) / 8, zP - 0.3 - (i + 1) * 0.36, zP - 0.3 - i * 0.36); ctx.solid(-3.6, 3.6, zP - 2.9, zP - 0.3, Y2, f);
    for (const s of both) { const a = s > 0 ? 3.6 : -4.3; box(V, a, a + 0.7, Y2, f, zP - 2.4, zP - 0.3); slab(a, a + 0.7, zP - 2.4, zP - 0.3, f, 1.5); }
    const door = [{ u0: 6.4, u1: 8.6, v0: 0, v1: 4 }], F = wall([-7.5, zC], [7.5, zC], f, f + h, [0, zA], door, B.painted, B.giallo, t); trim(F, door[0]);
    for (const [a, b] of [[[-7.5, zC], [-7.5, zA]], [[7.5, zC], [7.5, zA]], [[-7.5, zA], [7.5, zA]]]) { const G = wall(a, b, f, f + h, [0, (zA + zC) / 2], [], B.painted, B.giallo, t), I = { ...G, back: !G.back }; for (const u of [0.3, G.L - 0.3]) fbox(V, G, u - 0.3, u + 0.3, 0, h, 0, 0.1); panel(B.pavon, I, t, G.L - t, 0, 1.5, [], -t - 0.03); }
    ceil(B.coffer, -7, 7, f + h - 0.3, zC, zA); same(orderColumn('ionic', 5.6 / 0.62), ctx.M.columnFine, [-3.8, -1.45, 1.45, 3.8].map((x) => [x, f, zP + 0.25]), new THREE.Vector3(0.62, 5.6, 0.62), '#d8cdb6'); for (const x of [-3.8, -1.45, 1.45, 3.8]) slab(x - 0.35, x + 0.35, zP - 0.1, zP + 0.6, f + 5.6, 5.6);
    box(V, -4.2, 4.2, f + 5.6, f + h, zP - 0.1, zC, { bottom: true }); const p = [[-7.5, zC], [-7.5, zA], [7.5, zA], [7.5, zC]]; sweep(V, p, [[0, f + h - 0.8], [0.1, f + h - 0.7], [0.1, f + h - 0.3], [0.45, f + h - 0.1], [0.45, f + h], [0, f + h]]);
    gable(B.roof, V, -7.5, 7.5, f + h, zC, zA, { rise: 1.9, over: 0.45, alongX: true }); gable(B.roof, V, -4.2, 4.2, f + h, zP - 0.1, zC + 3, { rise: 1.5, over: 0.35 });
    box(B.fine, -1.1, 1.1, f, f + 0.9, zA - 2.4, zA - 0.9); statue(B, 0, f + 0.9, zA - 1.6, 3.5, Math.PI, 'mercury'); slab(-1.1, 1.1, zA - 2.4, zA - 0.9, f + 0.9, 0.9); box(B.fine, -0.45, 0.45, f, f + 0.95, zA - 4.6, zA - 3.9); slab(-0.45, 0.45, zA - 4.6, zA - 3.9, f + 0.95, 0.95);
  }
}
