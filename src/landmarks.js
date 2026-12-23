import * as THREE from 'three';
import { GFX } from './device.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue, sweep } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { frieze } from './cella.js';
import { facing } from './vestals.js';
import { stoa } from './tiber.js';
import { turn } from './pantheon.js';
import { obelisk, granite } from './north.js';
import { villa } from './outer.js';

// Landmarks of the outer city, and the last monuments missing nearer in: the tomb of Hadrian, the burning
// grounds of the emperors, the plot where the Column of Marcus Aurelius was to stand, the camp of the
// Praetorians, the pyramid of Cestius, the warehouses of the river port and the Claudian aqueducts' gate.

const both = [-1, 1], TAU = Math.PI * 2, all = (b) => ({ fine: b, bronze: b, gold: b });
const rect = (a, b) => [[-a, b], [a, b], [a, -b], [-a, -b]];

// Lamps and braziers whose flames go into one mesh.
function flame(ctx, list, x, y, z, k = 1) {
  const g = new THREE.LatheGeometry([[0.05, 0], [0.075, 0.08], [0.045, 0.22], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a * k, b * k)), 8); g.translate(x, y, z); g.applyMatrix4(ctx.matrix); list.push(g);
}

// ---------- the Mausoleum of Hadrian; the door is on +z, towards the bridge ----------
export function hadrian(ctx, _, quadriga) {
  const B = ctx.bufs, W = 44.5, HB = 12, R = 32, HD = 32, DW = 1.9, Y = 0.3, r0 = 18.5, r1 = 21.5, UP = 11.1, fs = 0.166, fe = -25 * (Math.PI / 180), turnAll = TAU + fe - fs;
  const P = (r, f, y = 0) => [Math.sin(f) * r, y, Math.cos(f) * r], rise = (f) => Y + (UP - Y) * Math.min(1, Math.max(0, (f - fs) / turnAll));
  // the square base, faced with marble, with the names of the dead over the door
  const door = { u0: W - DW, u1: W + DW, v0: 0, v1: 6.4, rise: DW };
  [[[-W, W], [W, W]], [[W, W], [W, -W]], [[W, -W], [-W, -W]], [[-W, -W], [-W, W]]].forEach(([a, b], k) => {
    const F = frame(a, b, 0, [0, 0]); panel(B.ashlar, F, 0, F.L, -2, HB - 1, k ? [] : [{ ...door, v0: -2 }]); fbox(B.fine, F, 0, F.L, HB - 1.9, HB - 1.65, 0, 0.12);
    for (const [c, d] of k ? [[0, F.L]] : [[0, door.u0], [door.u1, F.L]]) { fbox(B.travertine, F, c, d, -2, 0.7, 0, 0.5); fbox(B.fine, F, c, d, 0.7, 1, 0, 0.3); }
    for (const u of [0, F.L - 1.8]) { fbox(B.fine, F, u, u + 1.8, 1, HB - 2.2, 0, 0.25); fbox(B.fine, F, u - 0.12, u + 1.92, HB - 2.9, HB - 2.2, 0, 0.4); }
    for (let i = 0; i < 19; i++) { const u = 4 + (i * (F.L - 8)) / 18; if (!k && Math.abs(u - W) < 22) continue; fbox(B.fine, F, u - 0.22, u + 0.22, HB - 1.6, HB - 1.05, 0, 0.2); if (i < 18) for (let q = 0; q < 6; q++) { const g = (F.L - 8) / 18, a0 = u + 0.3 + (q * (g - 0.6)) / 6, a1 = a0 + (g - 0.6) / 6, s = (t) => HB - 1.15 - 0.42 * Math.sin((Math.PI * t) / 6); if (!k && Math.abs(u + g - W) < 22) break; limb(B.fine, F.P(a0, s(q), 0.12), F.P(a1, s(q + 1), 0.12), 0.09); } } // ox skulls and garlands
  });
  sweep(B.fine, rect(W, W), [[0, HB - 1], [0.3, HB - 0.85], [0.45, HB - 0.5], [0.8, HB - 0.35], [0.8, HB], [-0.4, HB]]);
  frieze(ctx, 'IMP CAES TRAIANO HADRIANO AVG ET DIVAE SABINAE', W + 0.04, HB - 3.3, HB - 2.3, 40); frieze(ctx, 'IMP CAES T AELIO HADRIANO ANTONINO AVG PIO', W + 0.04, HB - 4.5, HB - 3.6, 34);
  { const n = 96, S = W - 0.4; for (let k = 0; k < n; k++) { const f = (k / n) * TAU, g = ((k + 1) / n) * TAU, sq = (t) => S / Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t))); facing(B.travertine, [0, 1, 0], P(R, f, HB), P(R, g, HB), P(sq(g), g, HB), P(sq(f), f, HB)); } } // terrace round the drum
  for (const s of both) for (const t of both) { box(B.fine, s * 41 - 1.4, s * 41 + 1.4, HB, HB + 2, t * 41 - 1, t * 41 + 1); statue(all(B.cast), s * 41, HB + 2, t * 41, 3.6, t > 0 ? 0 : Math.PI, 'horse'); statue(all(B.cast), s * 41 - s * 2.6, HB, t * 41, 3, t > 0 ? 0 : Math.PI, 'castor'); }
  // the drum with its pilasters, a ring of statues, the mound planted with cypresses, and Hadrian in his chariot
  turn(B.travertine, [[R + 0.5, HB], [R + 0.5, HB + 1], [R, HB + 1.2], [R, HD - 1.6]], { n: 96 }); turn(B.fine, [[R, HD - 1.6], [R + 0.3, HD - 1.4], [R + 0.3, HD - 0.8], [R + 1, HD - 0.5], [R + 1, HD], [R - 0.8, HD], [R - 0.8, HD - 0.6]], { n: 96 });
  for (let i = 0; i < 36; i++) { const f = ((i + 0.5) / 36) * TAU; ctx.push(Math.sin(f) * R, Math.cos(f) * R, f); box(B.fine, -0.62, 0.62, HB + 1.2, HD - 2.6, -0.2, 0.32); box(B.fine, -0.8, 0.8, HD - 2.6, HD - 1.6, -0.2, 0.5, { bottom: true }); box(B.fine, -0.6, 0.6, HD, HD + 1, -1.2, 0.2); statue(B, 0, HD + 1, -0.5, 3, 0, ['general', 'woman', 'magistrate', 'hercules', 'goddess', 'apollo'][i % 6]); ctx.pop(); }
  turn(B.greens, [[R - 0.8, HD - 0.6], [R - 5, HD + 1.4], [R - 14, HD + 4.4], [9, HD + 6.4]], { n: 64 });
  for (const [r, n, y] of [[26, 26, HD + 1.6], [17.5, 18, HD + 4.4]]) for (let i = 0; i < n; i++) { const p = ctx.toWorld(...P(r, (i / n) * TAU, y - 0.25)); ctx.plants.push(['cypress', p[0], p[1], p[2], 0.55]); }
  const yt = HD + 6; box(B.ashlar, -8, 8, yt - 1, yt + 8, -8, 8); sweep(B.fine, rect(8, 8), [[0.5, yt - 0.6], [0.5, yt + 0.8], [0, yt + 1.2]]); sweep(B.fine, rect(8, 8), [[0, yt + 6.6], [0.3, yt + 6.8], [0.7, yt + 7.5], [0.7, yt + 8], [-7.9, yt + 8]]);
  for (const s of both) for (const t of both) for (const k of [0, 1]) { const u = s * 7.3, v = t * 7.3; if (k) box(B.fine, u - 0.6, u + 0.6, yt + 1.2, yt + 6.6, t * 8 - 0.1, t * 8 + 0.1 + 0.15 * t); else box(B.fine, s * 8 - 0.12, s * 8 + 0.12, yt + 1.2, yt + 6.6, v - 0.6, v + 0.6); }
  quadriga(all(B.gold), 0, yt + 8, 0, 5.2, 'joviter');

  // inside: the passage, the hall with Hadrian's statue, the ramp that climbs once round, and the burial chamber
  const T = (buf, n, a, b, y0, y1) => facing(buf, n, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]), lamps = [];
  const lamp = (x, y, z) => { box(B.cast, x - 0.15, x + 0.15, y - 0.1, y, z - 0.15, z + 0.15, { bottom: true }); flame(ctx, lamps, x, y, z); };
  facing(B.mosaic, [0, 1, 0], [-DW, Y, 23.9], [DW, Y, 23.9], [DW, Y, W + 0.5], [-DW, Y, W + 0.5]); box(B.travertine, -DW - 1, DW + 1, -1, Y, W, W + 1.6); box(B.travertine, -DW - 1, DW + 1, -1, 0.12, W + 1.6, W + 2.2);
  for (const s of both) { T(B.giallo, [-s, 0, 0], [s * DW, 24], [s * DW, W], Y - 0.3, 6.4); fbox(B.fine, frame([s * DW, 24], [s * DW, W], 0, [s * 9, 34]), 0, W - 24, 6.15, 6.4, 0, 0.12); for (const z of [28, 34, 40]) { box(B.cast, s * DW - (s > 0 ? 0.3 : 0), s * DW + (s > 0 ? 0 : 0.3), 2.5, 2.6, z - 0.1, z + 0.1, { bottom: true }); flame(ctx, lamps, s * (DW - 0.22), 2.6, z); } }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI, b = ((i + 1) / 10) * Math.PI, p = (t, z) => [Math.cos(t) * DW, 6.4 + Math.sin(t) * DW, z]; facing(B.stucco, [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0], p(a, 24), p(b, 24), p(b, W), p(a, W)); }
  const V = 3.5, z0 = 16, z1 = 24, VH = 9.4; facing(B.floor, [0, 1, 0], [-V, Y, z0], [V, Y, z0], [V, Y, z1], [-V, Y, z1]); facing(B.coffer, [0, -1, 0], [-V, VH, z0], [V, VH, z0], [V, VH, z1], [-V, VH, z1]);
  T(B.giallo, [0, 0, 1], [-V, z0], [V, z0], Y, VH); T(B.giallo, [1, 0, 0], [-V, z0], [-V, z1], Y, VH);
  for (const s of both) T(B.giallo, [0, 0, -1], [s * DW, z1], [s * V, z1], Y, VH); T(B.giallo, [0, 0, -1], [-DW, z1], [DW, z1], 6.4 + DW, VH); for (let i = 0; i < 8; i++) { const a = -DW + (i / 8) * 2 * DW, b = a + DW / 4, y = (x) => 6.4 + Math.sqrt(Math.max(0, DW * DW - x * x)); facing(B.giallo, [0, 0, -1], [a, y(a), z1], [b, y(b), z1], [b, 6.4 + DW, z1], [a, 6.4 + DW, z1]); }
  const za = 18.17, zb = 21.21; T(B.giallo, [-1, 0, 0], [V, z0], [V, za], Y, VH); T(B.giallo, [-1, 0, 0], [V, zb], [V, z1], Y, VH); T(B.giallo, [-1, 0, 0], [V, za], [V, zb], Y + 5, VH);
  for (const x of [-V + 0.05, V - 0.05]) for (const y of [Y, VH - 0.5]) for (const [a, b] of x > 0 && y < 1 ? [[z0, za], [zb, z1]] : [[z0, z1]]) box(B.fine, Math.min(x, x - Math.sign(x) * 0.12), Math.max(x, x - Math.sign(x) * 0.12), y, y + 0.35, a, b, { bottom: true });
  box(B.fine, -1.3, 1.3, Y, 1.9, z0 + 0.1, z0 + 2.1); frieze(ctx, 'HADRIANVS AVGVSTVS', z0 + 2.12, 1, 1.4, 2.2); statue(B, 0, 1.9, z0 + 1.1, 4.6, 0, 'jove'); for (const s of both) { box(B.porfido, s * 2.6 - 0.25, s * 2.6 + 0.25, Y, 1.5, z0 + 1, z0 + 1.5); lamp(s * 2.6, 1.6, z0 + 1.25); }
  ctx.fires.push([...ctx.toWorld(0, 3.4, 20.5), 1, 30]);
  const n = 84, f1 = TAU + fe + 0.075; for (let i = 0; i < n; i++) {
    const f = fs + ((f1 - fs) * i) / n, g = fs + ((f1 - fs) * (i + 1)) / n, m = (f + g) / 2, y = rise(f), v = rise(g), out = [Math.sin(m), 0, Math.cos(m)], back = out.map((q) => -q), end = g > TAU + fe - 0.075;
    facing(B.mosaic, [0, 1, 0], P(r0, f, y), P(r0, g, v), P(r1, g, v), P(r1, f, y)); const c = (t) => 3.6 + 1.5 * Math.sin(Math.PI * t);
    for (let q = 0; q < 6; q++) { const a = q / 6, b = (q + 1) / 6, ra = r0 + 3 * a, rb = r0 + 3 * b; facing(B.brick, [-(rb + ra - r0 - r1) * out[0] * 0.3, -1, -(rb + ra - r0 - r1) * out[2] * 0.3], P(ra, f, y + c(a)), P(ra, g, v + c(a)), P(rb, g, v + c(b)), P(rb, f, y + c(b))); }
    facing(B.fine, back, P(r1, f, y), P(r1, g, v), P(r1, g, v + 1.6), P(r1, f, y + 1.6)); facing(B.brick, back, P(r1, f, y + 1.6), P(r1, g, v + 1.6), P(r1, g, v + 3.6), P(r1, f, y + 3.6));
    if (!end) { facing(B.fine, out, P(r0, f, y), P(r0, g, v), P(r0, g, v + 1.6), P(r0, f, y + 1.6)); facing(B.brick, out, P(r0, f, y + 1.6), P(r0, g, v + 1.6), P(r0, g, v + 3.6), P(r0, f, y + 3.6)); }
    if (i % 9 === 4) { const p = P(r1 - 0.2, m); lamp(p[0], y + 2.3, p[2]); if (i % 18 === 4) ctx.fires.push([...ctx.toWorld(p[0] * 0.95, y + 2.6, p[2] * 0.95), 0.8, 20]); }
  }
  { const p = P(r0, f1), q = P(r1, f1); facing(B.brick, [-Math.cos(f1), 0, Math.sin(f1)], [p[0], UP, p[2]], [q[0], UP, q[2]], [q[0], UP + 5.1, q[2]], [p[0], UP + 5.1, p[2]]); }
  const K = 1.3, C = 4, dx = Math.sin(fe), dz = Math.cos(fe), at = (u, v) => [dx * v + dz * u, dz * v - dx * u], CH = UP + 9; // the straight way in to the middle
  for (const s of both) { const a = at(s * K, (C + dx * s * K) / dz), b = at(s * K, r0 + 0.02); T(B.giallo, [-dz * s, 0, dx * s], a, b, UP, UP + 3.7); }
  { const a = at(-K, (C - dx * K) / dz), b = at(K, (C + dx * K) / dz), c = at(K, r0 + 0.05), d = at(-K, r0 + 0.05); facing(B.mosaic, [0, 1, 0], [a[0], UP, a[1]], [b[0], UP, b[1]], [c[0], UP, c[1]], [d[0], UP, d[1]]); facing(B.stucco, [0, -1, 0], [a[0], UP + 3.7, a[1]], [b[0], UP + 3.7, b[1]], [c[0], UP + 3.7, c[1]], [d[0], UP + 3.7, d[1]]);
    T(B.verde, [0, 0, -1], [-C, C], [a[0], C], UP, CH); T(B.verde, [0, 0, -1], [b[0], C], [C, C], UP, CH); T(B.verde, [0, 0, -1], [a[0], C], [b[0], C], UP + 3.7, CH); }
  facing(B.floor, [0, 1, 0], [-C, UP, -C], [C, UP, -C], [C, UP, C], [-C, UP, C]); facing(B.coffer, [0, -1, 0], [-C, CH, -C], [C, CH, -C], [C, CH, C], [-C, CH, C]);
  for (const [k, t] of [[1, Math.PI / 2], [2, Math.PI], [3, -Math.PI / 2]]) { // three arched recesses for the urns
    ctx.push(0, 0, t + Math.PI); const F = frame([-C, -C], [C, -C], 0, [0, -9]), o = { u0: C - 1.6, u1: C + 1.6, v0: UP, v1: UP + 2.6, rise: 1.6 }; panel(B.verde, F, 0, 2 * C, UP, CH, [o]); reveal(B.pavon, F, o, 0, -1.4); T(B.pavon, [0, 0, 1], [-1.6, -C - 1.4], [1.6, -C - 1.4], UP, UP + 4.3);
    box(B.fine, -1.3, 1.3, UP, UP + 0.5, -C - 1.3, -C - 0.1); box(k === 2 ? B.porfido : B.fine, -1.1, 1.1, UP + 0.5, UP + 1.5, -C - 1.15, -C - 0.25); box(k === 2 ? B.porfido : B.fine, -1.2, 1.2, UP + 1.5, UP + 1.75, -C - 1.25, -C - 0.15, { bottom: true }); frieze(ctx, k === 2 ? 'HADRIANVS' : k === 1 ? 'SABINA' : 'ANTONINVS PIVS', -C - 0.23, UP + 0.8, UP + 1.2, 1.9);
    sweep(B.gold, Array.from({ length: 12 }, (_, i) => [0.05 * Math.cos((-i / 12) * TAU), -C - 0.7 + 0.05 * Math.sin((-i / 12) * TAU)]), [[0.12, UP + 1.75], [0.05, UP + 1.85], [0.26, UP + 2.1], [0.24, UP + 2.35], [0.08, UP + 2.5], [-0.04, UP + 2.65]]); for (const s of both) box(B.fine, s * 2.4 - 0.3, s * 2.4 + 0.3, UP, UP + 6, -C, -C + 0.15); ctx.pop();
  }
  box(B.fine, -4, 4, CH - 1.3, CH - 0.9, -C, -C + 0.2); for (const s of both) lamp(s * 3.4, UP + 1.5, -3.4), box(B.cast, s * 3.4 - 0.05, s * 3.4 + 0.05, UP, UP + 1.4, -3.45, -3.35); ctx.fires.push([...ctx.toWorld(0, UP + 3.2, 0), 1, 24]);
  const fl = new THREE.Mesh(mergeGeometries(lamps), ctx.M.lampFlame); fl.castShadow = false; ctx.extras.push(fl);

  // the precinct wall: marble piers with gilded peacocks and bronze railings between
  const Q = 52, m = 13, pit = (2 * Q) / m, peacock = (x, y, z, t) => { const c = Math.cos(t), s = Math.sin(t), g = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c]; limb(B.gold, g(0, 0, 0.05), g(0, 0.35, 0), 0.05); limb(B.gold, g(0, 0.32, -0.25), g(0, 0.55, 0.28), 0.17); limb(B.gold, g(0, 0.55, 0.26), g(0, 1.02, 0.36), 0.07); limb(B.gold, g(0, 1.02, 0.34), g(0, 1.02, 0.5), 0.07); limb(B.gold, g(0, 0.4, -0.2), g(0, 0.05, -1.25), 0.11); };
  for (let k = 0; k < 4; k++) { ctx.push(0, 0, (k * Math.PI) / 2); for (let i = 0; i <= m; i++) { const x = -Q + i * pit; if (i < m) { box(B.travertine, x - 0.6, x + 0.6, -1.5, 3.2, Q - 0.6, Q + 0.6); box(B.fine, x - 0.8, x + 0.8, 3.2, 3.6, Q - 0.8, Q + 0.8, { bottom: true }); if (i % 2 === 0) peacock(x, 3.6, Q, 0); ctx.solid(x - 0.6, x + 0.6, Q - 0.6, Q + 0.6, 3.6); if (k === 0 && i === 6) continue; box(B.travertine, x + 0.6, x + pit - 0.6, -1.5, 0.6, Q - 0.25, Q + 0.25); for (const y of [0.75, 2.6]) limb(B.cast, [x, y, Q], [x + pit, y, Q], 0.05); for (let q = 1; q < 16; q++) limb(B.cast, [x + (q * pit) / 16, 0.6, Q], [x + (q * pit) / 16, 2.85, Q], 0.022); ctx.solid(x, x + pit, Q - 0.25, Q + 0.25, 2.8); } } ctx.pop(); }

  ctx.custom(W * 1.45, (x, z) => {
    const r = Math.hypot(x, z); if (Math.abs(x) > W + 0.1 || z < -W - 0.1 || z > W + 2.2) return -Infinity;
    if (z > W + 0.1) return Math.abs(x) < DW + 1 ? (z > W + 1.6 ? 0.12 : Y) : -Infinity;
    if (Math.abs(x) < DW && z > 23.5) return Y; if (Math.abs(x) < V && z > z0 && z < z1) return Math.abs(x) < 1.3 && z < z0 + 2.1 ? 6 : Y;
    if (Math.abs(x) < C && Math.abs(z) < C) return UP; const v = x * dx + z * dz, u = x * dz - z * dx; if (Math.abs(u) < K && v > 3 && v < r0 + 0.3) return UP;
    if (r > r0 && r < r1) { const f = (Math.atan2(x, z) + TAU) % TAU; if (f > fs - 0.02 && f < f1) return rise(f); }
    return r < R ? HD + 2 : HB;
  });
}

// ---------- a burning ground of the emperors: a pyre platform inside two railed squares ----------
export function ustrinum(ctx, { round }) {
  const B = ctx.bufs;
  if (round) { // Augustus's, which Strabo saw: a wall of white marble, an iron fence round it, and poplars inside
    turn(B.fine, [[13, -0.5], [13, 2.1], [12.4, 2.1], [12.4, -0.5]], { n: 48, f0: 0.13, f1: TAU - 0.13 }); for (const s of both) box(B.fine, s * 2.1 - 0.5, s * 2.1 + 0.5, -0.5, 2.6, 12.1, 13.3);
    for (let i = 1; i < 44; i++) { const f = (i / 44) * TAU; if (f < 0.2 || f > TAU - 0.2) continue; const x = Math.sin(f) * 15, z = Math.cos(f) * 15; limb(B.cast, [x, -0.3, z], [x, 1.8, z], 0.04); const g = ((i + 1) / 44) * TAU; if (g < TAU - 0.2) for (const y of [0.6, 1.5]) limb(B.cast, [x, y, z], [Math.sin(g) * 15, y, Math.cos(g) * 15], 0.03); }
    box(B.travertine, -4, 4, -0.4, 0.5, -4, 4); box(B.black, -2.8, 2.8, 0.5, 0.62, -2.8, 2.8); ctx.solid(-4, 4, -4, 4, 0.55); for (let i = 0; i < 9; i++) { const f = 0.5 + (i / 9) * (TAU - 0.6); ctx.plants.push(['cypress', ...ctx.toWorld(Math.sin(f) * 8.6, -0.1, Math.cos(f) * 8.6), 0.9]); }
    ctx.custom(16, (x, z) => { const r = Math.hypot(x, z); return Math.abs(x) < 1.6 && z > 0 ? -Infinity : r > 12.4 && r < 13 ? 2.1 : r > 14.9 && r < 15.1 ? 1.8 : -Infinity; }); return;
  }
  const ring = (a, H, step, gap) => { // travertine posts with iron bars between
    for (let k = 0; k < 4; k++) { ctx.push(0, 0, (k * Math.PI) / 2); const n = Math.round((2 * a) / step), p = (2 * a) / n; for (let i = 0; i < n; i++) { const x = -a + i * p; box(B.travertine, x - 0.3, x + 0.3, -0.6, H, a - 0.3, a + 0.3); box(B.fine, x - 0.38, x + 0.38, H, H + 0.15, a - 0.38, a + 0.38, { bottom: true }); ctx.solid(x - 0.3, x + 0.3, a - 0.3, a + 0.3, H); if (gap && k === 0 && Math.abs(x + p / 2) < p * 0.6) continue; for (const y of [0.35, H - 0.35]) limb(B.cast, [x, y, a], [x + p, y, a], 0.035); for (let q = 1; q < 6; q++) limb(B.cast, [x + (q * p) / 6, 0.1, a], [x + (q * p) / 6, H - 0.15, a], 0.02); ctx.solid(x, x + p, a - 0.1, a + 0.1, H); } ctx.pop(); }
  };
  box(B.travertine, -15.6, 15.6, -1, 0.12, -15.6, 15.6); ctx.solid(-15.6, 15.6, -15.6, 15.6, 0.12); ring(15, 2.2, 3.33, true); ring(11.5, 1.7, 3.28, true);
  for (let i = 0; i < 3; i++) { const a = 6.5 - i * 0.5, y = 0.12 + (i + 1) * 0.42; box(B.fine, -a, a, y - 0.42, y, -a, a); ctx.solid(-a, a, -a, a, y); } box(B.ashlar, -5, 5, 1.38, 3.4, -5, 5); sweep(B.fine, rect(5, 5), [[0.25, 1.38], [0.25, 1.7], [0, 1.95]]); sweep(B.fine, rect(5, 5), [[0, 3], [0.25, 3.15], [0.4, 3.45], [-0.6, 3.45]]); box(B.black, -4.4, 4.4, 3.3, 3.42, -4.4, 4.4); ctx.solid(-5, 5, -5, 5, 3.45);
  frieze(ctx, 'DIVO ANTONINO ET DIVAE FAVSTINAE', 5.03, 2.2, 2.7, 8.4);
}

// ---------- the plot where the Column of Marcus Aurelius was to rise: cleared, with the first marble brought in ----------
export function columnsite(ctx) {
  const B = ctx.bufs, a = 15, drum = (x, z, r, h, lying) => { if (lying) { for (let i = 0; i < 18; i++) { const f = (i / 18) * TAU, g = ((i + 1) / 18) * TAU, p = (t, u) => [x + u, r + Math.sin(t) * r, z + Math.cos(t) * r]; facing(B.fine, [0, Math.sin((f + g) / 2), Math.cos((f + g) / 2)], p(f, -h / 2), p(g, -h / 2), p(g, h / 2), p(f, h / 2)); } for (const s of both) for (let i = 0; i < 18; i++) { const f = (i / 18) * TAU, g = ((i + 1) / 18) * TAU; facing(B.fine, [s, 0, 0], [x + s * h / 2, r, z], [x + s * h / 2, r + Math.sin(f) * r, z + Math.cos(f) * r], [x + s * h / 2, r + Math.sin(g) * r, z + Math.cos(g) * r], [x + s * h / 2, r, z]); } ctx.solid(x - h / 2, x + h / 2, z - r, z + r, 2 * r); } else { turn(B.fine, [[r, 0], [r, h], [0.5, h]], { n: 28, x, z }); ctx.solid(x - r * 0.9, x + r * 0.9, z - r * 0.9, z + r * 0.9, h); } };
  box(B.travertine, -5.5, 5.5, -1, 0.7, -8.5, 2.5); box(B.travertine, -4.8, 4.8, 0.7, 1.3, -7.8, 1.8); box(B.ashlar, -4, 0.5, 1.3, 2.1, -7, -3); ctx.solid(-5.5, 5.5, -8.5, 2.5, 0.7); ctx.solid(-4.8, 4.8, -7.8, 1.8, 1.3); ctx.solid(-4, 0.5, -7, -3, 2.1);
  drum(9.5, -9, 1.85, 1.5); drum(9.8, -3.2, 1.85, 1.5); drum(9, 5.5, 1.85, 1.5, true);
  for (let i = 0; i < 9; i++) { const x = -11.5 + (i % 3) * 2.3, z = 4.5 + Math.floor(i / 3) * 2.4, h = 0.8 + ((i * 7) % 3) * 0.2; box(B.fine, x - 0.95, x + 0.95, -0.1, h, z - 0.7, z + 0.7); ctx.solid(x - 0.95, x + 0.95, z - 0.7, z + 0.7, h); }
  // a crane worked by a treadwheel
  const tip = [2.6, 13.5, -4], foot = [6.6, 0, -4]; for (const s of both) limb(B.wood, [foot[0], 0, foot[2] + s * 1.7], tip, 0.17); limb(B.wood, [foot[0] - 0.7, 2.4, -5.3], [foot[0] - 0.7, 2.4, -2.7], 0.12); limb(B.cast, tip, [14, 0, -4], 0.03); limb(B.cast, tip, [2.6, 5, -4], 0.03); box(B.fine, 1.8, 3.4, 3.9, 5, -4.6, -3.4, { bottom: true });
  for (const s of both) for (let i = 0; i < 16; i++) { const p = (t) => [foot[0] + 0.4, 2.4 + Math.sin(t) * 2.1, -4 + Math.cos(t) * 2.1], q = p((i / 16) * TAU), v = p(((i + 1) / 16) * TAU); q[0] += s * 0.55; v[0] += s * 0.55; limb(B.wood, q, v, 0.07); if (s > 0) limb(B.plank, [q[0] - 1.1, q[1], q[2]], q, 0.05); if (i % 4 === 0) limb(B.wood, [q[0], 2.4, -4], q, 0.05); }
  ctx.solid(5.9, 7.6, -6.2, -1.8, 4);
  for (let k = 0; k < 4; k++) { ctx.push(0, 0, (k * Math.PI) / 2); for (let x = -a; x < a - 0.1; x += 3) { limb(B.wood, [x, -0.3, a], [x, 1.7, a], 0.07); if (k === 0 && Math.abs(x + 1.5) < 2) continue; for (const y of [0.6, 1.2]) limb(B.wood, [x, y, a], [x + 3, y, a], 0.045); ctx.solid(x, x + 3, a - 0.1, a + 0.1, 1.6); } ctx.pop(); }
  B.awning.quad([-13, 2.5, -13.5], [-6, 2.5, -13.5], [-6, 3.2, -9.5], [-13, 3.2, -9.5]); for (const x of [-12.8, -6.2]) { limb(B.wood, [x, 0, -13.3], [x, 2.6, -13.3], 0.07); limb(B.wood, [x, 0, -9.7], [x, 3.2, -9.7], 0.07); } box(B.plank, -12, -7, 0, 0.9, -12.6, -11.4); ctx.solid(-12, -7, -12.6, -11.4, 0.9);
}

// A walled range of rooms with doors down one long side (+z), and a lean-to walk in front of them.
function range(ctx, x, z, t, L, { D = 9, H = 6, buf = 'brick', walk = 0, pitch = 5, two = false } = {}) {
  const B = ctx.bufs, h = L / 2, n = Math.max(1, Math.round(L / pitch)), p = L / n; ctx.push(x, z, t);
  box(B[buf], -h, h, -2, H, -D, 0, { top: false }); gable(B.roof, B[buf], -h, h, H, -D, 0, { rise: D * 0.17, over: 0.5, alongX: true }); ctx.solid(-h, h, -D, 0, H);
  for (let i = 0; i < n; i++) { const u = -h + (i + 0.5) * p; B.door.quad([u - 0.75, 0, 0.04], [u + 0.75, 0, 0.04], [u + 0.75, 2.5, 0.04], [u - 0.75, 2.5, 0.04], [0, 0, 1, 1]); if (!GFX.lean) box(B.travertine, u - 1, u + 1, 2.5, 2.8, 0, 0.12, { bottom: true }); if (two) B.dark.quad([u - 0.35, 4, 0.04], [u + 0.35, 4, 0.04], [u + 0.35, 5, 0.04], [u - 0.35, 5, 0.04]); }
  if (walk) { B.roof.quad([-h, 3.2, walk + 0.5], [h, 3.2, walk + 0.5], [h, 4, 0], [-h, 4, 0]); for (let i = 0; i <= n; i++) { const u = -h + i * p; box(B[buf], u - 0.3, u + 0.3, -1, 3.2, walk - 0.3, walk + 0.3); ctx.solid(u - 0.3, u + 0.3, walk - 0.3, walk + 0.3, 3.2); } box(B[buf], -h, h, 2.8, 3.2, walk - 0.3, walk + 0.3, { bottom: true }); }
  ctx.pop();
}

// A straight wall with a gate in the middle, seen from both sides, with towers beside the gate.
function gated(ctx, t, off, L, { H, T, gate = 4, buf = 'brick', towers = 0 }) {
  const B = ctx.bufs, h = L / 2; ctx.push(0, 0, t); const o = { u0: h - gate / 2, u1: h + gate / 2, v0: -2, v1: H * 0.55, rise: gate / 2 }, F = frame([-h, off], [h, off], 0, [0, 0]), G = frame([-h, off - T], [h, off - T], 0, [0, off + 9]);
  for (const f of [F, G]) panel(B[buf], f, 0, L, -2, H, [o]); reveal(B[buf], F, o, 0, -T); B[buf].quad([-h, H, off], [h, H, off], [h, H, off - T], [-h, H, off - T]); fbox(B.travertine, F, 0, L, H - 0.7, H - 0.45, 0, 0.2);
  for (let u = -h; u < h - 1; u += 2.4) box(B[buf], u, u + 1.3, H, H + 1, off - 0.5, off); for (const s of both) ctx.solid(s > 0 ? gate / 2 : -h, s > 0 ? h : -gate / 2, off - T, off, H);
  for (const s of both) { const x = s * (gate / 2 + 3.2); box(B[buf], x - 2.6, x + 2.6, -2, H + 3.5, off - T - 0.6, off + 1.2); gable(B.roof, B[buf], x - 2.6, x + 2.6, H + 3.5, off - T - 0.6, off + 1.2, { rise: 1.2, over: 0.4 }); ctx.solid(x - 2.6, x + 2.6, off - T - 0.6, off + 1.2, H + 3.5); }
  for (let i = 1; i <= towers; i++) for (const s of both) { const x = s * (gate / 2 + 6 + (i * (h - gate / 2 - 8)) / (towers + 1)); box(B[buf], x - 2, x + 2, -2, H + 2, off - T, off + 0.5); ctx.solid(x - 2, x + 2, off - T, off + 0.5, H + 2); }
  ctx.pop();
}

// ---------- the camp of the Praetorian Guard; +z looks to the city ----------
export function praetoria(ctx, { w, d }) {
  const B = ctx.bufs, X = w / 2 - 2, Z = d / 2 - 2, wall = { H: 4.7, T: 2.1, towers: 4 };
  gated(ctx, 0, Z, 2 * X, wall); gated(ctx, Math.PI, Z, 2 * X, wall); gated(ctx, Math.PI / 2, X, 2 * Z, wall); gated(ctx, -Math.PI / 2, X, 2 * Z, wall);
  for (const t of [0, 1, 2, 3]) { ctx.push(0, 0, (t * Math.PI) / 2); const L = t % 2 ? Z : X, o = t % 2 ? X : Z; for (const s of both) range(ctx, s * (L / 2 + 6), o - 2.1 - 6, Math.PI, L - 26, { D: 6, H: 4.2, pitch: 4 }); ctx.pop(); } // rooms along the inside of the wall
  // barracks in pairs across a lane, either side of the two main streets
  for (const s of both) for (const t of both) for (let i = 0; i < 6; i++) { const z = t * (30 + i * 23), x = s * (X / 2 - 1); if (Math.abs(z) > Z - 22 || (t > 0 && i === 0 && false)) continue; range(ctx, x, z, t * s > 0 ? 0 : Math.PI, X - 44, { D: 9, H: 6.4, two: true, pitch: 4.6, buf: i % 2 ? 'stucco' : 'brick' }); }
  // headquarters where the streets meet: a shrine for the standards in a colonnaded court
  ctx.push(0, 0); box(B.travertine, -13, 13, -0.5, 0.25, -13, 13); ctx.solid(-13, 13, -13, 13, 0.25); box(B.travertine, -5, 5, 0.25, 1.4, -10, -1); ctx.solid(-5, 5, -10, -1, 1.4); for (let k = 0; k < 4; k++) { box(B.fine, -5, 5, 0.25, 1.4 - (k + 1) * 0.23, -1 + k * 0.4, -0.6 + k * 0.4); ctx.solid(-5, 5, -1 + k * 0.4, -0.6 + k * 0.4, 1.4 - (k + 1) * 0.23); }
  box(B.ashlar, -4.4, 4.4, 1.4, 7, -9.6, -4.4, { top: false }); ctx.solid(-4.4, 4.4, -9.6, -4.4, 7); for (const x of [-4, -1.4, 1.4, 4]) ctx.column(x, 1.4, -1.6, 5.6, 0.62); box(B.fine, -4.8, 4.8, 7, 7.8, -9.9, -1, { bottom: true }); gable(B.roof, B.fine, -4.8, 4.8, 7.8, -9.9, -1, { rise: 1.7, over: 0.4 }); B.door.quad([-1.1, 1.4, -4.36], [1.1, 1.4, -4.36], [1.1, 5, -4.36], [-1.1, 5, -4.36], [0, 0, 1, 1]);
  for (const s of both) { box(B.fine, s * 8 - 1, s * 8 + 1, 0.25, 2.2, 5, 8); statue(all(B.cast), s * 8, 2.2, 6.5, 2.9, 0, s > 0 ? 'imperator' : 'general'); ctx.solid(s * 8 - 1, s * 8 + 1, 5, 8, 4); for (let i = 0; i < 5; i++) { const x = s * (2 + i * 0.6); limb(B.wood, [x, 1.4, -4], [x, 5, -4.1], 0.03); box(B.gold, x - 0.16, x + 0.16, 4.4, 4.75, -4.2, -4.1); } } ctx.pop();
}

// ---------- the pyramid of Gaius Cestius, built within 330 days, as it says itself ----------
export function pyramid(ctx) {
  const B = ctx.bufs, a = 14.75, H = 36.4; box(B.travertine, -a - 0.5, a + 0.5, -2, 0.8, -a - 0.5, a + 0.5);
  for (let k = 0; k < 4; k++) { ctx.push(0, 0, (k * Math.PI) / 2); const n = 12; for (let i = 0; i < n; i++) { const y0 = 0.8 + (H * i) / n, y1 = 0.8 + (H * (i + 1)) / n, p = a * (1 - i / n), q = a * (1 - (i + 1) / n); facing(B.ashlar, [0, 0.4, 1], [-p, y0, p], [p, y0, p], [q, y1, q], [-q, y1, q]); } ctx.pop(); }
  for (const t of [0, Math.PI]) { ctx.push(0, 0, t); ctx.matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0, a - 0.02)).multiply(new THREE.Matrix4().makeTranslation(0, 0.8, 0)).multiply(new THREE.Matrix4().makeRotationX(-Math.atan(a / H))); frieze(ctx, 'C CESTIVS L F POB EPVLO PR TR PL', 0.06, 15, 16.3, 13); frieze(ctx, 'VII VIR EPVLONVM', 0.06, 13, 14.2, 9); ctx.pop(); }
  for (const s of both) for (const t of both) { ctx.push(s * (a + 2.4), t * (a + 2.4)); ctx.column(0, 0.9, 0, 6.4, 0.7); box(B.fine, -0.8, 0.8, -0.8, 0.9, -0.8, 0.8); box(B.fine, -0.5, 0.5, 7.3, 7.6, -0.5, 0.5, { bottom: true }); if (t > 0) statue(all(B.cast), 0, 7.6, 0, 1.9, 0, 'magistrate'); ctx.pop(); }
  ctx.custom(23, (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m > a + 0.5 ? -Infinity : 0.8 + H * Math.max(0, 1 - m / a); });
}

// ---------- the Horrea Galbae: three long courts of storerooms side by side ----------
export function galbae(ctx, { w, d }) {
  const B = ctx.bufs, X = w / 2 - 1, Z = d / 2 - 1, cw = (2 * X) / 3;
  for (let i = 0; i < 3; i++) { ctx.push(-X + cw * (i + 0.5), 0); const in2 = cw / 2 - 12; for (const s of both) range(ctx, s * in2, 0, -s * Math.PI / 2, 2 * Z - 26, { D: 11.6, H: 7.6, walk: 4, pitch: 5.4, two: true }); range(ctx, 0, -Z + 12, 0, 2 * in2 + 23, { D: 11.6, H: 7.6, two: true }); for (const s of both) range(ctx, s * (cw / 4 + 1.6), Z - 12, Math.PI, cw / 2 - 4, { D: 11.6, H: 7.6, two: true });
    box(B.travertine, -2.6, 2.6, 5, 6.4, Z - 12.2, Z + 0.4, { bottom: true }); for (const s of both) { box(B.travertine, s * 2.2 - 0.5, s * 2.2 + 0.5, -1, 5, Z - 0.6, Z + 0.4); } frieze(ctx, 'HORREA GALBIANA', Z + 0.43, 5.3, 6, 4.8);
    for (let k = 0; k < 7; k++) { const x = (((k * 37) % 9) - 4) * 1.5, z = -40 + k * 12; box(B.plank, x - 0.7, x + 0.7, 0, 1.1, z - 0.6, z + 0.6); box(B.plank, x + 0.8, x + 1.8, 0, 0.8, z - 0.4, z + 0.5); ctx.solid(x - 0.7, x + 1.8, z - 0.6, z + 0.6, 1.1); } ctx.pop(); }
}

// ---------- the Porticus Aemilia: fifty vaulted aisles stepping down to the river on +z ----------
export function emporium(ctx, { w, d }) {
  const B = ctx.bufs, X = w / 2 - 1, n = 50, p = (2 * X) / n, r = p / 2, steps = 4, D = (d - 4) / steps, z1 = d / 2 - 2;
  for (let k = 0; k < steps; k++) {
    const zf = z1 - k * D, zb = zf - D, y = 8 + k * 1.5, F = frame([-X, zf], [X, zf], 0, [0, -999]), ops = Array.from({ length: n }, (_, i) => (k ? { u0: i * p + 1.7, u1: (i + 1) * p - 1.7, v0: y - 1.6, v1: y + 0.6, rise: 1 } : { u0: i * p + 1.1, u1: (i + 1) * p - 1.1, v0: -2, v1: y - 2.8, rise: r - 1.1 }));
    panel(B.peperino, F, 0, 2 * X, k ? y - 1.6 : -2, y, ops.map((o) => (k ? { ...o, v1: y - 0.2, rise: 0.15 } : o))); B.dark.quad([-X, k ? y - 1.6 : -1, zf - 0.9], [X, k ? y - 1.6 : -1, zf - 0.9], [X, y, zf - 0.9], [-X, y, zf - 0.9]);
    for (let i = 0; i < n; i++) { const c = -X + (i + 0.5) * p, m = 6, q = (a) => [c - Math.cos(a) * r, y + Math.sin(a) * r * 0.62]; for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI, b = ((j + 1) / m) * Math.PI, [ax, ay] = q(a), [bx, by] = q(b); facing(B.lead, [-Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0], [ax, ay, zf + 0.25], [bx, by, zf + 0.25], [bx, by, zb], [ax, ay, zb]); facing(B.peperino, [0, 0, 1], [ax, y, zf], [bx, y, zf], [bx, by, zf], [ax, ay, zf]); if (k === steps - 1) facing(B.peperino, [0, 0, -1], [ax, y, zb], [bx, y, zb], [bx, by, zb], [ax, ay, zb]); } }
    for (const s of both) facing(B.peperino, [s, 0, 0], [s * X, -2, zf], [s * X, -2, zb], [s * X, y, zb], [s * X, y, zf]); if (k === steps - 1) facing(B.peperino, [0, 0, -1], [-X, -2, zb], [X, -2, zb], [X, y, zb], [-X, y, zb]);
  }
  ctx.solid(-X, X, z1 - steps * D, z1 - 0.8, 12);
}

// ---------- the double arch that carried the Aqua Claudia and the Anio Novus over two roads ----------
export function portamaggiore(ctx) {
  const B = ctx.bufs, h = 16, D = 3.1, H = 24.5, ops = both.map((s) => ({ u0: h + s * 5.6 - 3.2, u1: h + s * 5.6 + 3.2, v0: -2, v1: 10.6, rise: 3.2 }));
  for (const t of [0, Math.PI]) {
    ctx.push(0, 0, t); const F = frame([-h, D], [h, D], 0, [0, 0]); panel(B.travertine, F, 0, 2 * h, -2, H, ops); if (!t) for (const o of ops) reveal(B.travertine, F, o, 0, -2 * D);
    for (const c of [-13.4, 0, 13.4]) { // a gabled window framed by rough half-columns in every pier
      for (const s of both) { for (let y = 3; y < 9.5; y += 1.1) box(B.travertine, c + s * 1.75 - 0.5, c + s * 1.75 + 0.5, y, y + 0.95, D, D + 0.62); box(B.travertine, c + s * 1.75 - 0.6, c + s * 1.75 + 0.6, 9.6, 10.3, D, D + 0.75, { bottom: true }); } box(B.travertine, c - 2.5, c + 2.5, 10.3, 11.3, D, D + 0.8, { bottom: true });
      B.travertine.tri([c - 2.6, 11.3, D + 0.75], [c + 2.6, 11.3, D + 0.75], [c, 12.7, D + 0.75]); box(B.travertine, c - 2.4, c + 2.4, 2.4, 3, D, D + 0.8, { bottom: true }); B.dark.quad([c - 0.95, 3, D + 0.03], [c + 0.95, 3, D + 0.03], [c + 0.95, 8.4, D + 0.03], [c - 0.95, 8.4, D + 0.03]);
    }
    for (const y of [14.4, 17.6, 20.8, H - 0.5]) fbox(B.travertine, F, 0, 2 * h, y, y + 0.5, 0, 0.45);
    frieze(ctx, 'TI CLAVDIVS DRVSI F CAISAR AVGVSTVS GERMANICVS', D + 0.04, 15.3, 17, 28); frieze(ctx, 'IMP CAESAR VESPASIANVS AVGVST PONTIF MAX', D + 0.04, 18.6, 20.2, 27); frieze(ctx, 'IMP T CAESAR DIVI F VESPASIANVS AVGVSTVS', D + 0.04, 21.8, 23.4, 27); ctx.pop();
  }
  for (const s of both) facing(B.travertine, [s, 0, 0], [s * h, -2, D], [s * h, -2, -D], [s * h, H, -D], [s * h, H, D]); B.travertine.quad([-h, H, D], [h, H, D], [h, H, -D], [-h, H, -D]);
  for (const [a, b] of [[-h, -8.8], [-2.4, 2.4], [8.8, h]]) ctx.solid(a, b, -D - 0.6, D + 0.6, H);
}

// ---------- the tomb of the baker Eurysaces, shaped like his kneading tubs ----------
export function eurysaces(ctx) {
  const B = ctx.bufs, a = 3.4, b = 2.9; box(B.peperino, -a, a, -1.5, 1.2, -b, b); box(B.travertine, -a + 0.1, a - 0.1, 1.2, 4, -b + 0.1, b - 0.1);
  for (let k = 0; k < 4; k++) { ctx.push(0, 0, (k * Math.PI) / 2); const L = k % 2 ? b : a, o = k % 2 ? a : b, n = k % 2 ? 4 : 5; for (let i = 0; i < n; i++) { const x = -L + 0.6 + (i * (2 * L - 1.2)) / (n - 1); turn(B.travertine, [[0.42, 1.2], [0.42, 4]], { n: 10, x, z: o - 0.1 }); } box(B.fine, -L - 0.1, L + 0.1, 4, 4.7, o - 0.4, o + 0.1, { bottom: true }); frieze(ctx, 'EST HOC MONVMENTVM MARCEI VERGILEI EVRYSACIS', o + 0.12, 4.15, 4.55, 2 * L - 0.4);
    B.travertine.quad([-L, 4.7, o], [L, 4.7, o], [L, 8.4, o], [-L, 8.4, o]); for (let r = 0; r < 3; r++) for (let i = 0; i < n - 1; i++) { const x = -L + 1.1 + (i * (2 * L - 2.2)) / (n - 2), y = 5.35 + r * 1.2; for (let j = 0; j < 12; j++) { const f = (j / 12) * TAU, g = ((j + 1) / 12) * TAU; facing(B.travertine, [0, 0, 1], [x + Math.cos(f) * 0.34, y + Math.sin(f) * 0.34, o + 0.14], [x + Math.cos(g) * 0.34, y + Math.sin(g) * 0.34, o + 0.14], [x + Math.cos(g) * 0.5, y + Math.sin(g) * 0.5, o + 0.01], [x + Math.cos(f) * 0.5, y + Math.sin(f) * 0.5, o + 0.01]); facing(B.dark, [0, 0, 1], [x, y, o + 0.02], [x + Math.cos(f) * 0.34, y + Math.sin(f) * 0.34, o + 0.02], [x + Math.cos(g) * 0.34, y + Math.sin(g) * 0.34, o + 0.02], [x, y, o + 0.02]); } }
    box(B.fine, -L - 0.15, L + 0.15, 8.4, 9.2, o - 0.5, o + 0.15, { bottom: true }); ctx.pop(); }
  gable(B.roof, B.travertine, -a, a, 9.2, -b, b, { rise: 1.1, over: 0.2, alongX: true }); ctx.solid(-a, a, -b, b, 9);
}

// ---------- the obelisk on the site of Caligula's circus, long out of use, with tombs beside it ----------
export function vatican(ctx) { const list = []; obelisk(ctx, list, 0, 0, 25.5, 3); granite(ctx, list); box(ctx.bufs.travertine, -14, 14, -1, 0.15, -3.6, 3.6); }

// ---------- a garden palace on the hills ----------
export function hortus(ctx, { w, d }) {
  const B = ctx.bufs, trees = []; ctx.push(0, -d / 4); villa(ctx, trees, () => 0.5); ctx.pop(); for (const [k, x, y, z, s] of trees) ctx.plants.push([k, x, y, z, s]);
  for (const s of both) stoa(ctx, s * (w / 2 - 6), d / 5, -s * Math.PI / 2, d * 0.46, { depth: 5, colH: 4.6, tint: 1, back: 'fresco' });
  box(B.travertine, -9, 9, -0.6, 0.45, d / 5 - 15, d / 5 + 15); box(B.pool, -8.2, 8.2, 0.3, 0.34, d / 5 - 14.2, d / 5 + 14.2); ctx.solid(-9, 9, d / 5 - 15, d / 5 + 15, 1.1); for (const s of both) for (let i = 0; i < 4; i++) { const z = d / 5 - 12 + i * 8; box(B.fine, s * 11 - 0.4, s * 11 + 0.4, -0.3, 1.2, z - 0.4, z + 0.4); statue(B, s * 11, 1.2, z, 1.9, -s * Math.PI / 2, ['venus', 'apollo', 'hercules', 'maid'][i]); ctx.solid(s * 11 - 0.4, s * 11 + 0.4, z - 0.4, z + 0.4, 2.8); }
}

// ---------- what is left of the old wall of the Republic ----------
export function oldwall(ctx, { pts }) {
  const B = ctx.bufs, ter = ctx.terrain, T = 1.9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 9), p = L / n; ctx.push(ax, az, Math.atan2(-(bz - az), bx - ax));
    for (let k = 0; k < n; k++) {
      const u = k * p, w = ctx.toWorld(u + p / 2, 0, 0), g = ter.h(w[0], w[2]), broken = Math.sin(k * 1.7 + i * 4.1) + Math.sin(k * 0.61 + i); if (broken < -0.95 || (ter.outer && ter.outer.roadDist(w[0], w[2]) < 7) || ter.roadDist(w[0], w[2]) < 7) continue;
      const H = g + 6.4 + Math.min(0, broken) * 3 + ((k * 7) % 3) * 0.35; box(B.peperino, u, u + p, g - 3, H, -T, T); box(B.peperino, u, u + p, g - 3, g + 1.6, -T - 0.3, T + 0.3); ctx.solid(u, u + p, -T - 0.3, T + 0.3, H);
    }
    ctx.pop();
  }
}
