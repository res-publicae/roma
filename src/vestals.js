import * as THREE from 'three';
import { box, gable, statue, sweep } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { orderColumn, chair } from './colosseum.js';
import { shrub } from './fora.js';

// The House of the Vestals as Trajan and Hadrian left it: a court 69 m long with storeyed porticoes and
// three pools in a row, a vaulted hall with three small rooms on either side at the east end, service
// rooms along the Palatine, and a shrine beside the entrance. The plan is known; what each room was for,
// the upper floors and the decoration are largely restored.
//
// +x points west, to the round temple and the Forum; +z north, to the Via Sacra; -z to the Palatine.

const XE = -31, XW = 38, ZS = -10, ZN = 14.5, X = 46, Z = 23, ZC = 2.25;      // walls of the court, outside, long axis
const COURT = [XE, XW, ZS, ZN], COL = [-27, 34, -6, 10.5];                    // [x0, x1, z0, z1] of walls and colonnade
const FL = 0.2, F1 = 6, F2 = 10, EAVES = 12, TOP = 15.5, T = 0.5, CEIL = 4.9; // floors, eaves, the third storey on the south
const XN = 32, ZW = 9;                                                        // where the north and west ranges end
const N = 12, W = (XW - XE) / N, HALL = 4.2, BACK = -45, STAIR = 8;           // rooms on a long side, half width of the hall
const ROOMS = { south: { 1: 'mill', 3: 'kitchen', 5: 'dining', 10: 'bed' }, north: { 2: 'bed', 5: 'bed', 9: 'bed' } };
const both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];

export const facing = (buf, [x, y, z], a, b, c, d) => { // a four-cornered face turned to look along (x, y, z)
  const u = [0, 1, 2].map((i) => c[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - b[i]);
  const s = (u[1] * v[2] - u[2] * v[1]) * x + (u[2] * v[0] - u[0] * v[2]) * y + (u[0] * v[1] - u[1] * v[0]) * z;
  if (s < 0) buf.quad(b, a, d, c); else buf.quad(a, b, c, d);
};
const grow = ([a, b, c, d], m) => [a - m, b + m, c - m, d + m];
const corners = ([a, b, c, d], y) => [[a, y, c], [b, y, c], [b, y, d], [a, y, d]];
export const band = (buf, r0, y0, r1, y1, way = UP) => { const a = corners(r0, y0), b = corners(r1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(buf, way, a[i], a[j], b[j], b[i]); } };
const sides = ([a, b, c, d], t) => [[a - t, b + t, c - t, c + t], [a - t, b + t, d - t, d + t], [a - t, a + t, c + t, d - t], [b - t, b + t, c + t, d - t]];
export const beam = (buf, r, y0, y1, t) => { for (const [a, b, c, d] of sides(r, t)) box(buf, a, b, y0, y1, c, d, { bottom: true }); };

export function vestals(ctx) {
  const B = ctx.bufs;
  const same = (geom, mat, spots, scale, tint) => { // one instanced mesh for everything alike
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, y, z, a = 0], i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...ctx.toWorld(x, y, z)), rot.setFromAxisAngle(up, ctx.rot + a), scale)); if (tint) mesh.setColorAt(i, new THREE.Color(tint)); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };
  const slab = (x0, x1, z0, z1, top, thick) => ctx.solidFrame(frame([x0, z0], [x1, z0], 0, [0, -999]), 0, x1 - x0, 0, z1 - z0, top, thick); // solid only down to `thick` below its top
  const seats = []; // stools for all the rooms, drawn together
  // The north-west corner is cut back to leave room for the round temple of Vesta.
  court(); garden(); ranges(); hall(); entrance(); outside();
  const [seat, cushion] = chair(), one = new THREE.Vector3(1, 1, 1); same(seat, ctx.M.wood, seats, one); same(cushion, ctx.M.awningRed, seats, one);

  function court() {
    const edge = grow(COL, 0.45), [x0, x1, z0, z1] = COL, spots = [], nx = 16, nz = 5;
    B.paving.quad([x0, 0.06, z1], [x1, 0.06, z1], [x1, 0.06, z0], [x0, 0.06, z0]);
    band(B.paving, COURT, FL, grow(COL, -0.45), FL); beam(B.fine, grow(COL, -0.4), 0, FL, 0.06);
    const ring = (y, thick, r = grow(COL, -0.45)) => { const [a, b, c, d] = COURT, [e, f, g, h] = r; slab(a, b, c, g, y, thick); slab(a, b, h, d, y, thick); slab(a, e, g, h, y, thick); slab(f, b, g, h, y, thick); };
    ring(FL); ring(F1, 0.35);
    for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) spots.push([x0 + ((x1 - x0) * i) / nx, z]);
    for (let i = 1; i < nz; i++) for (const x of [x0, x1]) spots.push([x, z0 + ((z1 - z0) * i) / nz]);
    // green-veined cipollino below, a red breccia above, with white capitals and beams
    for (const [x, z] of spots) { ctx.column(x, FL, z, F1 - 0.8 - FL, 0.56, 4, true); ctx.column(x, F1 + 0.04, z, F2 - 0.5 - F1 - 0.04, 0.42, 2, true); ctx.solid(x - 0.28, x + 0.28, z - 0.28, z + 0.28, F1); }
    beam(B.fine, COL, F1 - 0.8, F1 - 0.08, 0.3); beam(B.fine, COL, F1 - 0.16, F1 + 0.04, 0.44);
    beam(B.fine, COL, F1 + 0.04, F1 + 0.9, 0.07); beam(B.fine, COL, F1 + 0.9, F1 + 1, 0.13);
    for (const [a, b, c, d] of sides(COL, 0.13)) slab(a, b, c, d, F1 + 1, 1);
    beam(B.fine, COL, F2 - 0.5, F2, 0.26);
    band(B.coffer, COURT, F1 - 0.32, COL, F1 - 0.32, DOWN); band(B.paving, COURT, F1, COL, F1);
    band(B.wood, COURT, F2 + 1.1, edge, F2 - 0.03, DOWN); band(B.roof, COURT, F2 + 1.25, grow(COL, -0.6), F2 + 0.02);
    // the chief Vestals, on bases between the columns
    const base = (x, z, face, k) => { box(B.fine, x - 0.42, x + 0.42, FL, FL + 0.16, z - 0.42, z + 0.42); box(B.fine, x - 0.34, x + 0.34, FL + 0.16, FL + 1.2, z - 0.34, z + 0.34); box(B.fine, x - 0.41, x + 0.41, FL + 1.2, FL + 1.34, z - 0.41, z + 0.41, { bottom: true }); statue(B, x, FL + 1.34, z, 1.85 + (k % 3) * 0.05, face, 'woman'); ctx.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, FL + 3); };
    for (let i = 0; i < nx; i += 2) { const x = x0 + ((x1 - x0) * (i + 0.5)) / nx; base(x, z0, 0, i); base(x + (x1 - x0) / nx, z1, Math.PI, i + 1); }
    for (const [x, f] of [[x0, Math.PI / 2], [x1, -Math.PI / 2]]) for (const z of [z0 + 1.65, z1 - 1.65]) base(x, z, f, 1);
  }

  // Three pools on the long axis, the middle one with a corner cut off, between low clipped beds.
  function garden() {
    const pool = (p, jet) => {
      const c = [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], F = frame(a, b, 0, c); fbox(B.fine, F, 0, F.L, 0, 0.42, -0.35, 0); fbox(B.fine, F, -0.06, F.L + 0.06, 0.42, 0.52, -0.42, 0.06); q(B.fine, { ...F, back: !F.back }, [0, 0.2, -0.35], [F.L, 0.2, -0.35], [F.L, 0.42, -0.35], [0, 0.42, -0.35]); facing(B.pool, UP, [c[0], 0.36, c[1]], [a[0], 0.36, a[1]], [b[0], 0.36, b[1]], [c[0], 0.36, c[1]]); });
      const xs = p.map((v) => v[0]), zs = p.map((v) => v[1]); ctx.solid(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), 0.95);
      for (const x of jet) { box(B.fine, x - 0.2, x + 0.2, 0, 0.62, ZC - 0.2, ZC + 0.2); for (const a of [0, 1]) { const d = a ? [0.02, 0.05] : [0.05, 0.02]; box(B.pool, x - d[0], x + d[0], 0.62, 1.35, ZC - d[1], ZC + d[1]); } }
    };
    const rect = (x, hx, hz) => [[x - hx, ZC - hz], [x + hx, ZC - hz], [x + hx, ZC + hz], [x - hx, ZC + hz]];
    pool([[-6.7, ZC - 2.3], [15.5, ZC - 2.3], [15.5, ZC + 2.3], [-8.5, ZC + 2.3], [-8.5, ZC - 0.5]], [-3, 3.5, 10]);
    pool(rect(-19, 2.2, 2.2), [-19]); pool(rect(26, 2.2, 2.2), [26]);
    for (const s of both) for (const [a, b] of [[-22, -13], [-9, 1.5], [5.5, 16], [20, 29]]) {
      const c = ZC + s * 5.1; box(B.fine, a, b, 0, 0.16, c - 0.75, c + 0.75, { top: B.greens }); ctx.solid(a, b, c - 0.75, c + 0.75, 0.9);
      for (let x = a + 0.7, k = 0; x < b - 0.4; x += 1.05, k++) shrub(B.greens, x, 0.14, c + (k % 2 ? 0.24 : -0.24), 0.42 + (k % 3) * 0.05, 0.55 + (k % 4) * 0.08);
    }
  }

  function door(F, m, half, v0, v1, w = -0.3) { fbox(B.door, F, m - half, m + half, v0, v1, w - 0.06, w); fbox(B.wood, F, m - 0.03, m + 0.03, v0, v1, w, w + 0.03); for (const e of both) fbox(B.bronze, F, m + e * 0.16 - 0.04, m + e * 0.16 + 0.04, v0 + 1, v0 + 1.1, w, w + 0.06); }
  function trim(F, o, buf = B.fine) { fbox(buf, F, o.u0 - 0.17, o.u0, o.v0, o.v1, 0, 0.07); fbox(buf, F, o.u1, o.u1 + 0.17, o.v0, o.v1, 0, 0.07); fbox(buf, F, o.u0 - 0.22, o.u1 + 0.22, o.v1, o.v1 + 0.2, 0, 0.11); }
  function windows(F, buf, ms, half, v0, v1) { const ops = ms.map((m) => ({ u0: m - half, u1: m + half, v0, v1 })); for (const o of ops) { reveal(buf, F, o, 0, -0.35); q(B.void, F, [o.u0, v0, -0.35], [o.u1, v0, -0.35], [o.u1, v1, -0.35], [o.u0, v1, -0.35]); fbox(B.travertine, F, o.u0 - 0.12, o.u1 + 0.12, v0 - 0.14, v0, 0, 0.1); fbox(B.wood, F, (o.u0 + o.u1) / 2 - 0.03, (o.u0 + o.u1) / 2 + 0.03, v0, v1, -0.3, -0.25); } return ops; }

  // A room behind the wall of frame F, entered through opening o, and what stands in it.
  function room(F, u0, u1, deep, o, kind) {
    const skin = kind === 'dining' ? B.giallo : kind === 'bed' ? B.painted : B.shadePlaster, floor = kind === 'dining' ? B.floor : kind === 'bed' ? B.paving : B.travertine, a = u0 + 0.15, b = u1 - 0.15, m = (u0 + u1) / 2, D = -deep;
    q(skin, F, [a, 0, D], [b, 0, D], [b, CEIL, D], [a, CEIL, D]); for (const u of [a, b]) q(skin, F, [u, 0, -T], [u, 0, D], [u, CEIL, D], [u, CEIL, -T], 's');
    q(B.wood, F, [a, CEIL, -T], [b, CEIL, -T], [b, CEIL, D], [a, CEIL, D], 't'); q(floor, F, [a, FL, 0], [b, FL, 0], [b, FL, D], [a, FL, D], 't'); ctx.solidFrame(F, u0, u1, D, 0, FL);
    panel(skin, F, a, b, 0, CEIL, [o], -T);
    ctx.solidFrame(F, u0 - 0.15, a, D, -T, F1); ctx.solidFrame(F, b, u1 + 0.15, D, -T, F1); ctx.solidFrame(F, u0, u1, D - 0.6, D, F1);
    const solid = (c, d, e, f, h) => ctx.solidFrame(F, c, d, e, f, h), P = (u, w) => { const p = F.P(u, 0, w); return [p[0], p[2]]; };
    if (kind === 'bed') { // a bed, a chest, a stool, a lampstand, and a painted band round the walls
      fbox(B.wood, F, a + 0.1, a + 1.15, FL, FL + 0.45, D + 0.15, D + 2.25); fbox(B.stucco, F, a + 0.14, a + 1.11, FL + 0.45, FL + 0.62, D + 0.2, D + 2.2); fbox(B.awningRed, F, a + 0.12, a + 1.13, FL + 0.62, FL + 0.65, D + 0.85, D + 2.21); fbox(B.awning, F, a + 0.25, a + 1, FL + 0.62, FL + 0.76, D + 0.25, D + 0.65); fbox(B.wood, F, a + 0.08, a + 1.17, FL, FL + 1, D + 0.08, D + 0.16); solid(a, a + 1.2, D, D + 2.3, 1.1);
      fbox(B.wood, F, b - 1.3, b - 0.1, FL, FL + 0.62, D + 0.1, D + 0.7); fbox(B.bronze, F, b - 0.8, b - 0.6, FL + 0.36, FL + 0.5, D + 0.7, D + 0.73); solid(b - 1.35, b, D, D + 0.75, 1);
      fbox(B.bronze, F, a + 1.45, a + 1.5, FL, FL + 1.45, D + 0.3, D + 0.35); fbox(B.bronze, F, a + 1.36, a + 1.59, FL + 1.45, FL + 1.5, D + 0.21, D + 0.44); fbox(B.bronze, F, a + 1.36, a + 1.59, FL, FL + 0.04, D + 0.21, D + 0.44);
      for (const u of [a, b]) { const e = u === a ? 0.02 : -0.02; q(B.fresco, F, [u + e, 0, -T], [u + e, 0, D], [u + e, 1.4, D], [u + e, 1.4, -T], 's'); q(B.fine, F, [u + e, 1.4, -T], [u + e, 1.4, D], [u + e, 1.48, D], [u + e, 1.48, -T], 's'); } fbox(B.fresco, F, a, b, 0, 1.4, D, D + 0.02); fbox(B.fine, F, a, b, 1.4, 1.48, D, D + 0.03); seats.push([...[P(m + 0.5, D + 1.6)].map(([x, z]) => [x, FL, z])[0], 0.4]);
    } else if (kind === 'dining') { // three couches round a table
      for (const [c, d, e, f] of [[a + 0.1, a + 1.3, D + 0.4, D + 4], [b - 1.3, b - 0.1, D + 0.4, D + 4], [a + 1.3, b - 1.3, D + 0.2, D + 1.4]]) { fbox(B.wood, F, c, d, FL, FL + 0.4, e, f); fbox(B.bronze, F, c, d, FL + 0.3, FL + 0.42, e, f + 0.02); fbox(B.awningRed, F, c + 0.04, d - 0.04, FL + 0.42, FL + 0.58, e + 0.04, f - 0.04); solid(c, d, e, f, 1); }
      fbox(B.fine, F, m - 0.5, m + 0.5, FL + 0.62, FL + 0.7, D + 2.2, D + 3.2); fbox(B.fine, F, m - 0.12, m + 0.12, FL, FL + 0.62, D + 2.58, D + 2.82); solid(m - 0.5, m + 0.5, D + 2.2, D + 3.2, 1);
      fbox(B.pavon, F, a, b, 0, 1.1, D, D + 0.03); fbox(B.fine, F, a, b, 1.1, 1.2, D, D + 0.06);
    } else if (kind === 'mill') { // two hourglass mills of dark lava on round bases, and sacks of grain
      for (const [u, w] of [[m - 1.1, D + 2], [m + 1.2, D + 4.4]]) {
        const [x, z] = P(u, w), V = (r, y) => new THREE.Vector2(r, y); ctx.extra(new THREE.LatheGeometry([V(0.95, 0), V(0.95, 0.5), V(0.8, 0.58), V(0, 0.58)], 20), ctx.M.shadePlaster, x, FL, z);
        ctx.extra(new THREE.LatheGeometry([V(0.36, 0.5), V(0.42, 0.62), V(0.24, 1.02), V(0.22, 1.1), V(0.24, 1.18), V(0.44, 1.6), V(0.38, 1.6), V(0.12, 1.15)], 18), ctx.M.lava, x, FL, z);
        fbox(B.wood, F, u - 1.1, u + 1.1, FL + 1.06, FL + 1.15, w - 0.05, w + 0.05); solid(u - 0.8, u + 0.8, w - 0.8, w + 0.8, 1.8);
      }
      for (let i = 0; i < 4; i++) shrub(B.awning, a + 0.5, FL, D + 0.6 + i * 0.75, 0.36, 0.8); solid(a, a + 0.9, D, D + 3.3, 1.1);
    } else if (kind === 'kitchen') { // a masonry hearth with wood stored under it, a table and jars
      fbox(B.brick, F, a, b, FL, FL + 0.85, D, D + 1.1); fbox(B.travertine, F, a, b, FL + 0.85, FL + 0.95, D, D + 1.15); for (const u of [m - 1.6, m, m + 1.6]) fbox(B.void, F, u - 0.4, u + 0.4, FL + 0.1, FL + 0.6, D + 1.09, D + 1.11);
      for (const u of [m - 1.5, m - 0.3, m + 1.1]) { const [x, z] = P(u, D + 0.55), V = (r, y) => new THREE.Vector2(r, y); fbox(B.void, F, u - 0.35, u + 0.35, FL + 0.95, FL + 0.97, D + 0.25, D + 0.85); ctx.extra(new THREE.LatheGeometry([V(0, 0.08), V(0.18, 0.1), V(0.25, 0.24), V(0.19, 0.36), V(0.22, 0.4)], 14), ctx.M.bronze, x, FL + 0.95, z); }
      solid(a, b, D, D + 1.15, 1.15); fbox(B.wood, F, a + 0.3, a + 1.2, FL + 0.8, FL + 0.88, D + 2.6, D + 5); for (const w of [D + 2.7, D + 4.8]) fbox(B.wood, F, a + 0.4, a + 1.1, FL, FL + 0.8, w, w + 0.1); solid(a + 0.3, a + 1.2, D + 2.6, D + 5, 1.1);
    }
  }

  // The four walls round the court, with the rooms behind the long ones.
  function ranges() {
    const mid = (i) => (i + 0.5) * W;
    const wall = (F, ops, high) => { // marble to shoulder height, painted plaster above
      panel(B.fine, F, 0, F.L, 0, 1.7, ops.map((o) => ({ ...o, v1: 1.7 }))); panel(B.painted, F, 0, F.L, 1.7, F1, ops.map((o) => ({ ...o, v0: 1.7 })));
      let u = 0; for (const o of [...ops, { u0: F.L, u1: F.L }]) { fbox(B.giallo, F, u, o.u0 - 0.17 * (o.u0 < F.L), 1.55, 1.7, 0, 0.05); for (let p = u + 0.5; p + 1 < o.u0 - 0.3; p += 1.3) fbox(B.pavon, F, p, p + 0.95, 0.45, 1.35, 0, 0.025); u = o.u1 + 0.17; }
      u = 0; for (const o of ops) { ctx.solidFrame(F, u, o.u0, -T, 0, high); u = o.u1; reveal(B.fine, F, o, 0, -T); trim(F, o); } ctx.solidFrame(F, u, F.L, -T, 0, high);
    };
    const upper = (F, ms, high, extra = []) => { // the gallery: shut doors, and small windows over its roof
      const ds = [...ms.map((m) => ({ u0: m - 0.55, u1: m + 0.55, v0: F1, v1: F1 + 2.3 })), ...extra].sort((a, b) => a.u0 - b.u0);
      panel(B.painted, F, 0, F.L, F1, F2 + 1, ds); fbox(B.giallo, F, 0, F.L, F1 + 3.2, F1 + 3.35, 0, 0.03);
      for (const o of ds) { reveal(B.fine, F, o, 0, -T); trim(F, o); if (!o.open) door(F, (o.u0 + o.u1) / 2, 0.55, o.v0, o.v1); }
      const gaps = extra.filter((o) => o.walk), cut = [0, ...gaps.flatMap((o) => [o.u0, o.u1]), F.L]; for (let i = 0; i < cut.length; i += 2) ctx.solidFrame(F, cut[i], cut[i + 1], -T, 0, high, high - F1 + 0.9);
    };
    for (const s of both) {
      const F = frame([XE, s > 0 ? ZN : ZS], [XW, s > 0 ? ZN : ZS], 0, [0, s * 60]), list = ROOMS[s > 0 ? 'north' : 'south'], deep = 7.4, high = s > 0 ? EAVES : TOP, u = STAIR * W, stair = s < 0;
      const ops = Array.from({ length: s > 0 ? N - 1 : N }, (_, i) => { const h = list[i] === 'dining' ? 1.5 : 0.65, m = stair && i === STAIR ? u + 1.45 : mid(i); return { u0: m - h, u1: m + h, v0: 0, v1: h > 1 ? 3.5 : 2.6, i }; });
      wall(F, ops, F1); if (stair) stairs(F, u);
      for (const o of ops) { const i = o.i; if (list[i]) room(F, i * W, (i + 1) * W, deep, o, list[i]); else if (!(stair && i === STAIR)) { door(F, mid(i), 0.65, 0, 2.6); ctx.solidFrame(F, i * W, (i + 1) * W, -deep, -0.3, F1); } }
      upper(F, Array.from({ length: N }, (_, i) => mid(i)).filter((_, i) => !(stair && i === STAIR)), high, stair ? [{ u0: u + 3.45, u1: u + 4.75, v0: F1, v1: F1 + 2.4, open: true, walk: true }] : []);
      const clear = Array.from({ length: N }, (_, i) => mid(i));
      if (s < 0) panel(B.stucco, F, 0, F.L, F2 + 1, TOP, windows(F, B.stucco, clear, 0.5, 12.8, 14.2)); else panel(B.stucco, F, 0, F.L, F2 + 1, EAVES);
      ctx.solid(-X, s > 0 ? XN : X, s > 0 ? ZN + deep : -Z, s > 0 ? Z : ZS - deep, high);
      for (const [a, b] of [[-X, XE], [XW, X]]) if (s < 0 || b < 0) ctx.solid(a, b, s > 0 ? ZN : -Z, s > 0 ? Z : ZS, high);
    }
    const We = frame([XW, ZS], [XW, ZN], 0, [80, 0]), c = ZC - ZS, Ea = frame([XE, ZS], [XE, ZN], 0, [-80, 0]);
    wall(We, [{ u0: c - 1.6, u1: c + 1.6, v0: 0, v1: 3.9 }], F1); upper(We, [4, 8.5, 16, 20.5], EAVES); panel(B.stucco, We, 0, We.L, F2 + 1, EAVES);
    wall(Ea, [{ u0: c - HALL + 0.3, u1: c + HALL - 0.3, v0: 0, v1: F1 - 1 }], F1); upper(Ea, [3.6, 21], EAVES, [{ u0: c - 2.4, u1: c + 2.4, v0: F1 + 0.95, v1: F1 + 2.9, open: true }]); panel(B.stucco, Ea, 0, Ea.L, F2 + 1, EAVES);
  }

  // Up to the gallery: a flight to a landing at the back and another returning, either side of a wall.
  function stairs(F, u) {
    const a = u + 0.3, m0 = u + 2.65, m1 = u + 2.95, b = u + W - 0.3, D = -5.9, E = -7.4, n = 14, run = (-D - T) / n, rise = (F1 - FL) / (2 * n + 1), top = F2 + 0.6;
    for (const [k0, u0, u1, w] of [[0, a, m0, (k) => -T - k * run], [n + 1, m1, b, (k) => D + k * run]]) for (let k = 0; k < n; k++) { const y = FL + (k0 + k + 1) * rise, w0 = w(k), w1 = w(k + 1); fbox(B.travertine, F, u0, u1, 0, y, Math.min(w0, w1), Math.max(w0, w1)); if (k0) q(B.travertine, { ...F, back: !F.back }, [u0, y - rise, w0], [u1, y - rise, w0], [u1, y, w0], [u0, y, w0]); ctx.solidFrame(F, u0, u1, Math.min(w0, w1), Math.max(w0, w1), y); }
    const y = FL + (n + 1) * rise; fbox(B.travertine, F, a, b, 0, y, E, D); ctx.solidFrame(F, a, b, E, D, y); fbox(B.travertine, F, m1, b, F1 - 0.3, F1, -T, 0); fbox(B.travertine, F, a, m0, 0, FL, -T, 0);
    ctx.solidFrame(F, m1, b, -T, 0, F1, 0.35); ctx.solidFrame(F, a, m0, -T, 0, FL);
    q(B.shadePlaster, F, [a, 0, E], [b, 0, E], [b, top, E], [a, top, E]); for (const [p, w1] of [[a, E], [b, E]]) q(B.shadePlaster, F, [p, 0, -T], [p, 0, w1], [p, top, w1], [p, top, -T], 's');
    fbox(B.shadePlaster, F, m0, m1, 0, F1 + 1, D, -T); ctx.solidFrame(F, m0, m1, D, -T, F1 + 1);
    q(B.shadePlaster, { ...F, back: !F.back }, [a, F1, -T], [m0, F1, -T], [m0, top, -T], [a, top, -T]); q(B.wood, F, [a, top, -T], [b, top, -T], [b, top, E], [a, top, E], 't');
    for (const [c, d] of [[u - 0.1, a], [b, u + W + 0.1]]) ctx.solidFrame(F, c, d, E, -T, TOP); ctx.solidFrame(F, a, b, E - 0.5, E, TOP);
  }

  // The vaulted hall at the east end, with King Numa at the back and a room for each of the six Vestals.
  function hall() {
    const x0 = BACK, x1 = XE - T, z = (s) => ZC + s * HALL, SP = 5.2, n = 12;
    B.floor.quad([x0, FL, z(1)], [XE, FL, z(1)], [XE, FL, z(-1)], [x0, FL, z(-1)]); ctx.solid(x0, XE, z(-1), z(1), FL);
    for (const e of both) ctx.column(XE - 0.25, FL, ZC + e * 1.7, F1 - 1 - FL, 0.52, 7, true); for (const e of both) ctx.solid(XE - 0.55, XE, ZC + e * 1.7 - 0.3, ZC + e * 1.7 + 0.3, F1);
    const arc = (k) => [ZC - HALL * Math.cos((k / n) * Math.PI), SP + HALL * Math.sin((k / n) * Math.PI)], Bk = frame([x0, z(-1)], [x0, z(1)], 0, [x0 - 9, 0]);
    for (let k = 0; k < n; k++) { const [za, ya] = arc(k), [zb, yb] = arc(k + 1); facing(B.coffer, [0, ZC === 0 ? -1 : -(ya + yb) / 2 + SP - 0.01, ZC - (za + zb) / 2], [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]); facing(B.painted, [1, 0, 0], [x0, SP, za], [x0, SP, zb], [x0, yb, zb], [x0, ya, za]); }
    q(B.fine, Bk, [0, 0, 0], [2 * HALL, 0, 0], [2 * HALL, SP, 0], [0, SP, 0]); fbox(B.fine, Bk, 0, 2 * HALL, SP - 0.35, SP, 0, 0.2); fbox(B.pavon, Bk, HALL - 1.4, HALL + 1.4, 1.2, 4.5, 0, 0.05); for (const e of both) fbox(B.giallo, Bk, HALL + e * 2.7 - 0.8, HALL + e * 2.7 + 0.8, 1.2, 4.5, 0, 0.05);
    panel(B.shadePlaster, { ...frame([x1, z(-1)], [x1, z(1)], 0, [XE + 9, 0]) }, 0, 2 * HALL, F1 - 1, F1 + 0.95);
    ctx.solid(-X, x0, ZS, ZN, EAVES);
    box(B.fine, x0 + 0.3, x0 + 1.7, FL, 1.35, ZC - 0.7, ZC + 0.7); box(B.fine, x0 + 0.2, x0 + 1.8, 1.35, 1.5, ZC - 0.8, ZC + 0.8, { bottom: true }); statue(B, x0 + 1, 1.5, ZC, 2.3, Math.PI / 2, 'priest'); ctx.solid(x0, x0 + 1.8, ZC - 0.8, ZC + 0.8, 3.5);
    for (const s of both) {
      const F = frame([x0, z(s)], [x1, z(s)], 0, [-38, s * 60]), w = F.L / 3, ops = [0, 1, 2].map((i) => ({ u0: (i + 0.5) * w - 0.65, u1: (i + 0.5) * w + 0.65, v0: 0, v1: 2.7 }));
      panel(B.fine, F, 0, F.L, 0, SP, ops); fbox(B.fine, F, 0, F.L, SP - 0.35, SP, 0, 0.2); let u = 0;
      for (const [i, o] of ops.entries()) { reveal(B.fine, F, o, 0, -T); trim(F, o, B.giallo); room(F, i * w, (i + 1) * w, 6.8, o, 'bed'); ctx.solidFrame(F, u, o.u0, -T, 0, F1); u = o.u1; fbox(B.pavon, F, o.u0 - 1.05, o.u0 - 0.4, 0.9, 3.9, 0, 0.03); } ctx.solidFrame(F, u, F.L, -T, 0, F1);
      const e = ZC + s * (HALL + 6.8), g = s > 0 ? ZN : ZS; ctx.solid(x0, XE, Math.min(e, g), Math.max(e, g), F1);
    }
  }

  // The way in from the temple through the west range, and the shrine to the right of it.
  function entrance() {
    const c = ZC, F = frame([X, -Z], [X, ZW], 0, [0, 0]), m = c + Z, h = 1.6, H = 4.5, o = { u0: m - h, u1: m + h, v0: 0, v1: 3.9 };
    for (const e of both) { const G = frame([XW + T, c + e * h], [X - T, c + e * h], 0, [42, c + e * 30]); q(B.fine, G, [0, 0, 0], [G.L, 0, 0], [G.L, 1.7, 0], [0, 1.7, 0]); q(B.painted, G, [0, 1.7, 0], [G.L, 1.7, 0], [G.L, H, 0], [0, H, 0]); fbox(B.giallo, G, 0, G.L, 1.6, 1.75, 0, 0.04); }
    ctx.solid(XW, X, ZS, c - h, EAVES); ctx.solid(XW, X, c + h, ZW, EAVES);
    B.paving.quad([XW, FL, c + h], [X, FL, c + h], [X, FL, c - h], [XW, FL, c - h]); ctx.solid(XW, X + 0.4, c - h, c + h, FL); box(B.travertine, X, X + 0.4, 0, FL, c - h - 0.6, c + h + 0.6); B.coffer.quad([XW, H, c - h], [X, H, c - h], [X, H, c + h], [XW, H, c + h]);
    for (const [x, n] of [[XW + T, 1], [X - T, -1]]) facing(B.painted, [n, 0, 0], [x, 3.9, c - h], [x, 3.9, c + h], [x, H, c + h], [x, H, c - h]);
    for (const e of both) { const z = c + e * (h - 0.06); box(B.bronze, X - 1.9, X - 0.4, FL, 3.8, z - 0.05, z + 0.05); fbox(B.fine, F, m + e * 2.1 - 0.35, m + e * 2.1 + 0.35, 0, 4.4, 0, 0.35); fbox(B.fine, F, m + e * 2.1 - 0.45, m + e * 2.1 + 0.45, 4.05, 4.4, 0, 0.45); }
    ctx.push(X, c, Math.PI / 2); box(B.fine, -2.8, 2.8, 4.4, 5.1, 0, 0.6, { bottom: true }); gable(B.fine, B.fine, -2.8, 2.8, 5.1, 0, 0.6, { rise: 1.1, over: 0.15 }); ctx.pop();
    // the shrine: two Ionic columns on a podium, thought to have sheltered an image of Vesta
    ctx.push(X, -4.4, Math.PI / 2);
    box(B.fine, -1.9, 1.9, 0, 1.5, 0, 2.5); box(B.fine, -2, 2, 1.38, 1.5, 0, 2.6, { bottom: true }); box(B.fine, -2, 2, 0, 0.22, 0, 2.62); ctx.solid(-2, 2, 0, 2.6, 6);
    same(orderColumn('ionic', 8.6), ctx.M.columnFine, both.map((e) => [e * 1.45, 1.5, 2.05]), new THREE.Vector3(3.5 / 8.6, 3.5, 3.5 / 8.6), '#efe6d6');
    for (const e of both) box(B.fine, e * 1.45 - 0.2, e * 1.45 + 0.2, 1.5, 5, 0, 0.22); box(B.pavon, -1.25, 1.25, 1.5, 5, 0, 0.06);
    box(B.fine, -1.75, 1.75, 5, 5.65, 0, 2.35, { bottom: true }); box(B.fine, -1.95, 1.95, 5.65, 5.85, 0, 2.55, { bottom: true }); gable(B.roof, B.fine, -1.95, 1.95, 5.85, 0, 2.55, { rise: 0.95, over: 0.12 });
    statue(B, 0, 1.5, 0.95, 2.3, 0, 'woman'); ctx.pop();
    outer(F, [o]);
  }

  // One outer wall in brick: three rows of windows on the Palatine side, two elsewhere.
  function outer(F, ops = [], high = EAVES) {
    const n = Math.round(F.L / 4.6), ms = Array.from({ length: n }, (_, i) => ((i + 0.5) * F.L) / n), free = ms.filter((m) => !ops.some((o) => m > o.u0 - 6.2 && m < o.u1 + 1.8));
    panel(B.brick, F, 0, F.L, 0, F1, [...ops, ...windows(F, B.brick, free, 0.4, 3.3, 4.5)].sort((a, b) => a.u0 - b.u0)); for (const o of ops) reveal(B.fine, F, o, 0, -T);
    panel(B.brick, F, 0, F.L, F1, EAVES, windows(F, B.brick, ms, 0.55, 7.6, 9.4)); if (high > EAVES) panel(B.brick, F, 0, F.L, EAVES, high, windows(F, B.brick, ms, 0.5, 12.8, 14.2));
  }
  function outside() {
    outer(frame([-X, Z], [XN, Z], 0, [0, 0])); outer(frame([XN, ZN], [XN, Z], 0, [0, 18])); outer(frame([XN, ZN], [XW, ZN], 0, [36, 0])); outer(frame([XW, ZW], [XW, ZN], 0, [0, 12])); outer(frame([XW, ZW], [X, ZW], 0, [42, 0])); outer(frame([-X, -Z], [X, -Z], 0, [0, 0]), [], TOP); outer(frame([-X, -Z], [-X, Z], 0, [0, 0]));
    for (const s of both) { const F = frame([s * X, -Z], [s * X, ZS], 0, [0, -16]); panel(B.brick, F, 0, F.L, EAVES, TOP, windows(F, B.brick, [3, 6.5, 10], 0.5, 12.8, 14.2)); const G = frame([s > 0 ? XW : -X, ZS], [s > 0 ? X : XE, ZS], 0, [0, -60]); panel(B.stucco, G, 0, G.L, EAVES, TOP); }
    const r = [[-X, -Z], [X, -Z], [X, ZW], [XW, ZW], [XW, ZN], [XN, ZN], [XN, Z], [-X, Z]];
    sweep(B.travertine, r, [[0, F1 - 0.1], [0.1, F1 - 0.04], [0.1, F1 + 0.1], [0, F1 + 0.16]]); sweep(B.travertine, r, [[0, EAVES - 0.5], [0.1, EAVES - 0.42], [0.1, EAVES - 0.25], [0.35, EAVES - 0.16], [0.35, EAVES], [0, EAVES + 0.04]]);
    sweep(B.travertine, [[-X, -Z], [X, -Z], [X, ZS], [-X, ZS]], [[0, TOP - 0.4], [0.35, TOP - 0.16], [0.35, TOP], [0, TOP + 0.04]]);
    gable(B.roof, B.brick, -X, XN, EAVES, ZN, Z, { rise: 2, alongX: true }); gable(B.roof, B.brick, -X, X, TOP, -Z, ZS, { rise: 3, alongX: true });
    gable(B.roof, B.brick, XW, X, EAVES, ZS + 0.5, ZW, { rise: 1.9 }); gable(B.roof, B.stucco, -X, XE, EAVES, ZS + 0.5, ZN + 3, { rise: 2 });
  }
}
