import { box, gable, limb } from './geobuf.js';
import { frame, fbox, bayRun } from './facade.js';
import { panel } from './curia.js';
import { facing } from './vestals.js';
import { turn } from './pantheon.js';
import { wall, lining, floor, level, disc, vault, pool, peristyle, lid, figure, basin, apse, door, win } from './thermae.js';

// The Baths of Trajan, dedicated in 109, by Apollodorus of Damascus: the first of the truly great baths, with the
// bathing block set in a walled garden. The front of the block is level with the garden's north-east wall, where one came in, and is the
// same on both sides of its axis: entrance, open swimming pool, cold hall, a small warm room, and the hot hall
// standing out to the south-west for the afternoon sun; to right and left a domed rotunda, a changing hall, an exercise
// court and lesser hot rooms. Round the garden ran a portico, with halls for books in the two far corners, a
// fountain house in each near one, and a great curve of seats for watching the games. The plan comes from the marble
// plan of Rome and from drawings of the Renaissance; heights, surfaces, statues and planting are restored.
//
// +z points north-east, to the entrance; y = 0 is the platform.

const W = 95, N = 157, BACK = -63, C = 32, F0 = 54, F1 = 88, PX = 149, PN = 94, LZ = -93, PS = -120, both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];
const X = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);
const arch = (u, r, v1, rise = r) => ({ u0: u - r, u1: u + r, v0: 0, v1, rise });

export function trajanbaths(ctx) {
  const B = ctx.bufs, HF = 30, HW = 13;
  // The rooms of the block are measured from the middle of the hot hall, the garden from the middle of the plot, BACK metres further on.
  ctx.push(0, BACK);
  entrance(); swimming(); coldHall(); warmRoom(); hotHall();
  for (const s of both) { rotunda(s); changing(s); exercise(s); hotRooms(s); furnaces(s); }
  ctx.pop(); for (const s of both) precinct(s);
  exedra(); garden(); ctx.push(-62, -158, (-171.9 * Math.PI) / 180); bathSteps(ctx, { L: 76.7, drop: 22 }); ctx.pop(); floor(ctx, 'paving', -64.5, -59.5, -158, PS, 0.05);

  // a closed part of the block, with arcaded brick on the sides that show
  function closed(x0, x1, z0, z1, h, faces) {
    ctx.solid(x0, x1, z0, z1, h); level(B.roof, UP, x0, x1, z0, z1, h); const c = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const f of faces) { const [a, b] = { n: [[x0, z1], [x1, z1]], s: [[x0, z0], [x1, z0]], w: [[x1, z0], [x1, z1]], e: [[x0, z0], [x0, z1]] }[f]; for (let k = 0; k < 2; k++) bayRun(ctx, a, b, (k * h) / 2, ((k + 1) * h) / 2, c, 5.2, { mat: 'brick', kind: k ? 'arch' : 'blank', depth: 0.4, pilW: 0.8 }); }
  }
  // a cross vault: two barrels meeting along the diagonals, so that light can come in high on every side
  function groin(buf, x0, x1, z0, z1, y, rise) {
    const n = 8, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2, h = (u) => y + rise * Math.sqrt(Math.max(0, 1 - u * u)), at = (i) => -Math.cos((Math.PI * i) / (2 * n));
    for (const turned of [false, true]) for (const e of both) for (let i = 0; i < 2 * n; i++) {
      const u0 = at(i), u1 = at(i + 1), P = (u, v) => (turned ? [cx + v * rx, h(u), cz + u * rz] : [cx + u * rx, h(u), cz + v * rz]);
      facing(buf, DOWN, P(u0, e * Math.abs(u0)), P(u1, e * Math.abs(u1)), P(u1, e), P(u0, e));
    }
  }
  // a dome of coffers inside and lead outside, on a round wall
  function dome(x, z, r, y, open) {
    const p = (q, k) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * k; return [q * Math.cos(a), y + q * 0.92 * Math.sin(a)]; }), k = open ? Math.acos(open / r) : Math.PI / 2;
    turn(B.coffer, p(r, k), { n: 32, x, z, inside: true }); turn(B.lead ?? B.roof, p(r + 0.9, k), { n: 32, x, z });
    if (open) turn(B.travertine, [[open + 0.9, y + (r + 0.9) * 0.92 * Math.sin(k)], [open + 0.5, y + (r + 0.9) * 0.92 * Math.sin(k) + 0.5], [open - 0.1, y + (r + 0.9) * 0.92 * Math.sin(k) + 0.4], [open - 0.1, y + r * 0.92 * Math.sin(k) - 0.2]], { n: 32, x, z });
  }
  function columns(x, z, h, dia, tint, top) { ctx.column(x, 0.08, z, h, dia, tint, true); if (top) box(B.fine, x - dia * 0.7, x + dia * 0.7, h + 0.08, top, z - dia * 0.7, z + dia * 0.7, { bottom: true }); }

  // The way in: a porch of eight columns, a vestibule, and closed service rooms to right and left.
  function entrance() {
    const c = [0, 148];
    wall(ctx, [-15, N], [15, N], c, 17, { doors: [door(6, 1.6, 4), door(15, 2.6, 6), door(24, 1.6, 4)], at: 9.5, wins: [6, 15, 24].map((u) => win(u, 1.6, 10.4, 12.4)), inn: 'inner', dado: 'verde' });
    wall(ctx, [-15, 140], [15, 140], c, 17, { doors: [arch(15, 4, 5)], out: 'stucco', inn: 'inner', dado: 'verde' }); for (const s of both) wall(ctx, [s * 15, 140], [s * 15, N], c, 17, { doors: [door(10.6, 1.3, 3)], inn: 'inner', dado: 'verde' });
    floor(ctx, 'floor', -15, 15, 140, N); vault(B.coffer, -15, 15, 141, N - 1, 10.6, 5, true); lid(ctx, -15, 15, 140, N, 17, 3);
    for (const s of both) { figure(ctx, s * 11.6, 143.4, 0, s > 0 ? 'hercules' : 'venus'); service(s); }
    box(B.travertine, -15, 15, -0.6, 0.08, N, N + 7); ctx.solid(-15, 15, N, N + 7, 0.08);
    for (let i = 0; i < 8; i++) columns(-13.3 + i * 3.8, N + 6, 9.4, 1, 1); box(B.fine, -14.2, 14.2, 9.48, 11, N, N + 6.9, { bottom: true }); gable(B.roof, B.fine, -14.2, 14.2, 11, N, N + 6.9, { rise: 3.4, over: 0.5 });
    const F = frame([-14, N + 6.95], [14, N + 6.95], 0, [0, 100]); fbox(B.pavon, F, 3, 25, 9.85, 10.65, 0, 0.04);
  }
  // The service rooms beside the entrance: a cloakroom, the latrine, then the store where fuel came in from the street.
  function service(s) {
    const c = [s * 60, 148], cross = (x, ref) => wall(ctx, [s * x, 140], [s * x, N], [s * ref, 148], HW, { doors: [door(8.5, 1.3, 2.8)], out: 'painted', inn: 'painted', t: 0.6, trim: false }), n = 15, L = (W - 15) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const at = (q) => [s * (15 + q * L), N], way = i === 12 && !k; bayRun(ctx, at(i), at(i + 1), (k * HW) / 2, ((k + 1) * HW) / 2, c, 9, { mat: 'brick', kind: k || way ? 'arch' : 'blank', open: way, depth: way ? 0.8 : 0.4, pilW: 0.8 }); if (!way && !k) ctx.solid(...X(s, 15 + i * L, 15 + (i + 1) * L), N - 0.8, N, HW); }
    { const F = frame([s * 15, N - 0.86], [s * W, N - 0.86], 0, [s * 60, 999]), u = 12.5 * L; panel(B.painted, F, 0, F.L, 0, HW, [{ u0: u - 1.6, u1: u + 1.6, v0: 0, v1: 5.2, rise: 0.01 }]); }
    wall(ctx, [s * 15, 140], [s * W, 140], c, HW, { t: 0.6, out: 'stucco', inn: 'painted', trim: false }); wall(ctx, [s * W, 140], [s * W, N], c, HW, { t: 0.8, inn: 'painted' }); cross(40, 60); cross(64, 80);
    level(B.roof, UP, ...X(s, 15, W), 140, N, HW); level(B.stucco, DOWN, ...X(s, 15, W), 140, N, 9); for (const [a, b, f] of [[15, 40, 'mosaic'], [40, 64, 'squares'], [64, W, 'paving']]) floor(ctx, f, ...X(s, a, b), 140, N);
    // cloakroom: open cupboards above a bench, and the counter where one paid
    for (const z of [140.6, 155.5]) { box(B.fine, ...X(s, 20, 38), 0.08, 0.55, z, z + 0.7); ctx.solid(...X(s, 20, 38), z, z + 0.7, 0.55); }
    for (let x = 20.6; x < 38; x += 1.5) { box(B.wood, ...X(s, x, x + 0.1), 1.6, 2.9, 140.6, 141.1); box(B.wood, ...X(s, x, x + 0.1), 1.6, 2.9, 155.7, 156.2); } for (const y of [1.55, 2.2, 2.9]) { box(B.wood, ...X(s, 20.4, 38), y, y + 0.08, 140.6, 141.1, { bottom: true }); box(B.wood, ...X(s, 20.4, 38), y, y + 0.08, 155.7, 156.2, { bottom: true }); }
    box(B.pavon, ...X(s, 26, 31), 0.08, 1, 147.8, 148.6); box(B.fine, ...X(s, 25.8, 31.2), 1, 1.12, 147.6, 148.8, { bottom: true }); ctx.solid(...X(s, 26, 31), 147.8, 148.6, 1.1);
    // latrine: marble seats over the drain on both long sides, and running water in the gutter before them
    for (const [z, o] of [[140.6, 1], [156.2, -1]]) { const q = [z, z + o * 0.9].sort((a, b) => a - b), g = [z + o * 1.15, z + o * 1.4].sort((a, b) => a - b); box(B.fine, ...X(s, 42, 63), 0.08, 0.52, ...q); ctx.solid(...X(s, 42, 63), ...q, 0.52); for (let x = 42.6; x < 63; x += 0.8) { box(B.void, ...X(s, x, x + 0.24), 0.5, 0.525, z + o * 0.45 - 0.13, z + o * 0.45 + 0.13); } level(B.pool, UP, ...X(s, 42, 63), ...g, 0.1); }
    figure(ctx, s * 61.4, 145.6, -s * Math.PI / 2, 'woman'); ctx.push(s * 52, 148.3); basin(ctx, 0, 0, 0.5); ctx.pop();
    // fuel store: stacks of logs, and a furnace mouth in the wall towards the baths
    const F = frame([s * 64.6, 140.6], [s * 94, 140.6], 0, [s * 80, 0]); for (const u of [6, 14, 22]) { fbox(B.brick, F, u - 1.5, u + 1.5, 0, 2.6, 0, 0.5); fbox(B.void, F, u - 0.7, u + 0.7, 0.2, 1.5, 0.5, 0.52); } ctx.solid(...X(s, 69, 89), 140.6, 141.2, 2.6);
    for (const x of [67, 72, 87, 91]) { for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++) limb(B.wood, [s * (x - 1.6), 0.3 + r * 0.42, 152.6 + r * 0.24 + k * 0.48], [s * (x + 1.6), 0.3 + r * 0.42, 152.6 + r * 0.24 + k * 0.48], 0.23), box(B.wood, ...X(s, x - 1.58, x + 1.58), 0.12 + r * 0.42, 0.48 + r * 0.42, 152.42 + r * 0.24 + k * 0.48, 152.78 + r * 0.24 + k * 0.48); ctx.solid(...X(s, x - 1.7, x + 1.7), 152.3, 155, 1.6); }
  }
  // The swimming pool, open to the sky, with columns on all four sides.
  function swimming() {
    const c = [0, 114];
    wall(ctx, [-C, 140], [C, 140], c, HW, { doors: [arch(32, 4, 5)], out: 'stucco', inn: 'painted', t: 1 });
    for (const s of both) { wall(ctx, [s * C, F1], [s * C, 140], c, HW, { doors: [door(16, 2, 4)], out: 'stucco', inn: 'painted', t: 1 }); closed(...X(s, C, 63), 121, 140, HW, ''); }
    peristyle(ctx, -C + 1, C - 1, F1 + 0.2, 139, { m: 5.4, colH: 8, tints: [1, 2], pitch: 4.6, mid: 'paving' });
    pool(ctx, -19, 19, 99, 129, 0.7);
    for (const s of both) for (const [z, r] of [[97, 'venus'], [114, 'castor'], [131, 'apollo']]) figure(ctx, s * 22.6, z, -s * Math.PI / 2, r, z === 114);
  }
  // The cold hall, the heart of the building: eight great granite columns carry the vault, and a plunge fills each corner.
  function coldHall() {
    const c = [0, 71];
    wall(ctx, [-C, F1], [C, F1], c, HF, { doors: [arch(11, 4.4, 5.4, 4), arch(32, 4.4, 5.4, 4), arch(53, 4.4, 5.4, 4)], at: 15.6, wins: [11, 32, 53].map((u) => win(u, 5, 17, 18.4)), inn: 'inner', dado: 'pavon' });
    wall(ctx, [-C, F0], [C, F0], c, HF, { doors: [door(32, 2.4, 5)], at: 15.6, wins: [11, 32, 53].map((u) => win(u, 5, 17, 18.4)), inn: 'inner', dado: 'pavon' });
    for (const s of both) {
      wall(ctx, [s * C, F0], [s * C, F1], c, HF, { doors: [door(17, 2.4, 5)], at: 15.6, wins: [win(17, 6, 17, 18.4)], inn: 'inner', dado: 'pavon' });
      for (const z of [F0 + 2.2, F1 - 2.2]) { const e = z < 71 ? 1 : -1;
        for (const x of [10.6, 29.6]) { columns(s * x, z, 12.6, 1.5, x < 20 ? 2 : 1); box(B.fine, s * x - 1.2, s * x + 1.2, 12.68, 15.4, ...[z - e * 1.2, z + e * 1.2].sort((a, b) => a - b), { bottom: true }); }
        pool(ctx, ...X(s, 13, 27), ...[z - e * 0.6, z + e * 6].sort((a, b) => a - b), 0.8);
      }
      figure(ctx, s * 28.6, 63.8, -s * Math.PI / 2, s > 0 ? 'hercules' : 'athlete', true); figure(ctx, s * 28.6, 78.2, -s * Math.PI / 2, s > 0 ? 'apollo' : 'matron');
    }
    floor(ctx, 'floor', -C, C, F0, F1); for (let i = -1; i < 2; i++) groin(B.coffer, (i - 0.5) * (2 * C / 3), (i + 0.5) * (2 * C / 3), F0 + 1.2, F1 - 1.2, 15.4, 10.4); lining(ctx, 'painted', [-C, F1], [C, F1], [0, 71], 11.4, [arch(11, 4.4, 5.4, 4), arch(32, 4.4, 5.4, 4), arch(53, 4.4, 5.4, 4)]); lid(ctx, -C, C, F0, F1, HF, 5.5); basin(ctx, 0, 71, 1.6);
    for (const z of [F0 + 1.2, F1 - 1.2]) { const F = frame([-C, z], [C, z], 0, [0, z < 71 ? 0 : 140]); fbox(B.fine, F, 0, 64, 14.4, 15.4, 0, 0.5); }
  }
  // The warm room, between closed furnace rooms.
  function warmRoom() {
    const c = [0, 39], H = 17; for (const s of both) { wall(ctx, [s * 12, 24], [s * 12, F0], c, H, { inn: 'giallo', dado: 'porfido' }); pool(ctx, ...X(s, 6.4, 10.4), 33, 45, 0.7); closed(...X(s, 12, C), 41, F0, HW, ''); }
    lining(ctx, 'giallo', [-12, F0], [12, F0], [0, 71], 15.6, [door(12, 2.4, 5)]); floor(ctx, 'cubes', -12, 12, 24, F0); vault(B.inner, -10.8, 10.8, 24, F0, 9.6, 5.4, false); lining(ctx, 'giallo', [-12, 24], [12, 24], [0, 0], 15.6, [door(12, 2.2, 4.6)]); lid(ctx, -12, 12, 24, F0, H, 2.6);
  }
  // The hot hall: an apse with a hot bath on three sides, high windows, a coffered vault.
  function hotHall() {
    const S = -26, T = 24, H = 28, c = [0, 0];
    wall(ctx, [-19, T], [19, T], c, H, { doors: [door(19, 2.2, 4.6)], at: 19.6, wins: [win(19, 4, 21, 22)], inn: 'giallo', dado: 'porfido' });
    wall(ctx, [-19, S], [19, S], c, H, { doors: [arch(19, 9.6, 8, 8.6)], at: 19.6, wins: [win(19, 5, 21, 22)], inn: 'giallo', dado: 'porfido' });
    for (const s of both) wall(ctx, [s * 19, S], [s * 19, T], c, H, { doors: [arch(17, 8, 7, 7), door(40, 1.7, 3.6)], at: 17.4, wins: [8, 19, 30, 41].map((u) => win(u, 2.4, 18.4, 20.6)), inn: 'giallo', dado: 'porfido' });
    for (const [x, z, r, rot] of [[0, S, 9.6, 0], [19, -9, 8, -Math.PI / 2], [-19, -9, 8, Math.PI / 2]]) {
      ctx.push(x, z, rot); apse(ctx, 0, 0, r, 'giallo', r + 0.6, true, [3, 1.1, 3.6, r - 2]); const q = r - 1.6; // a half-round hot bath, up a step
      turn(B.fine, [[q + 0.5, 0], [q + 0.5, 0.9], [q, 0.9], [q, 0.6]], { n: 18, f0: Math.PI / 2, f1: 1.5 * Math.PI }); box(B.fine, -q - 0.5, q + 0.5, 0, 0.9, -0.5, 0); box(B.fine, -q - 0.5, q + 0.5, 0, 0.45, 0, 0.5);
      for (let k = 0; k < 10; k++) { const a = -q + (2 * q * k) / 10, b = a + q / 5, h = (v) => -Math.sqrt(Math.max(0, q * q - v * v)); facing(B.pool, UP, [a, 0.74, -0.4], [b, 0.74, -0.4], [b, 0.74, h(b)], [a, 0.74, h(a)]); } ctx.solid(-q - 0.5, q + 0.5, -q * 0.75, 0, 1.1); ctx.pop();
    }
    floor(ctx, 'floor', -19, 19, S, T); vault(B.coffer, -17.8, 17.8, S, T, 17, 9.4, false); lid(ctx, -19, 19, S, T, H, 5);
    for (const s of both) for (const z of [S + 2.4, 1.6, 9.4, T - 2.6]) { columns(s * 16.2, z, 12, 1.3, 3); box(B.fine, ...X(s, 15, 17.8), 12.08, 14, z - 1, z + 1, { bottom: true }); }
    basin(ctx, 0, 0, 2);
  }

  // A round domed room beside the swimming pool, with statues in its niches and a round cold pool.
  function rotunda(s) {
    const cx = s * 47.5, cz = 104, r = 14, n = 16, p = (i) => { const a = ((i - 0.5) * 2 * Math.PI) / n; return [cx + Math.sin(a) * (r + 0.6), cz + Math.cos(a) * (r + 0.6)]; };
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [cx, cz], 12, { t: 0.6, doors: i % 4 === 0 && i ? [door(L / 2, 1.7, 3.6)] : [], inn: 'inner', dado: 'verde', trim: false }); if (i % 4 === 2) { const q = ((i * 2 * Math.PI) / n); figure(ctx, cx + Math.sin(q) * (r - 1.6), cz + Math.cos(q) * (r - 1.6), q + Math.PI, ['minerva', 'mercury', 'venus', 'captain'][(i - 2) / 4], i % 8 === 2); } }
    disc(B.floor, UP, cx, cz, r + 0.2, 0.09); ctx.solid(...X(s, C, 63), F1, 120, 0.08); turn(B.fine, [[r + 0.05, 11.2], [r - 0.4, 11.5], [r - 0.5, 12], [r, 12]], { n: 32, x: cx, z: cz, inside: true });
    turn(B.brick, [[r + 0.9, 12], [r + 0.9, 15]], { n: 32, x: cx, z: cz }); dome(cx, cz, r, 12, 2.6);
    turn(B.fine, [[5.6, 0.09], [5.6, 0.6], [5, 0.6], [5, 0.4]], { n: 28, x: cx, z: cz }); disc(B.pool, UP, cx, cz, 5.1, 0.46); ctx.solid(cx - 4.4, cx + 4.4, cz - 4.4, cz + 4.4, 1); ctx.solid(cx - 5.4, cx + 5.4, cz - 2.6, cz + 2.6, 1); ctx.solid(cx - 2.6, cx + 2.6, cz - 5.4, cz + 5.4, 1);
    // the masonry round it, as a flat roof about the drum
    level(B.mosaic, UP, ...X(s, C, 63), F1, 121, 0.07); wall(ctx, [s * C, 121], [s * 63, 121], [cx, 104], HW, { t: 0.5, inn: 'stucco', trim: false });
    for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, b = ((i + 1) * Math.PI) / 16, sq = (t) => { const k = 1 / Math.max(Math.abs(Math.sin(t)) / 15.5, Math.abs(Math.cos(t)) / 16.5); return [cx + Math.sin(t) * k, HW - 0.02, cz + 0.5 + Math.cos(t) * k]; }, o = (t) => [cx + Math.sin(t) * 14.8, HW - 0.02, cz + Math.cos(t) * 14.8]; facing(B.roof, UP, o(a), o(b), sq(b), sq(a)); }
  }
  // A changing hall beyond it, with benches and shelves for clothes.
  function changing(s) {
    const c = [s * 79, 104], a = 63, H = HW;
    wall(ctx, [s * a, F1], [s * a, 121], c, H, { doors: [door(16, 1.8, 3.8)], out: 'stucco', inn: 'painted', dado: 'giallo', trim: false }); wall(ctx, [s * W, F1], [s * W, 121], c, H, { at: 6.4, wins: [6, 13.5, 21, 28].map((u) => win(u, 1.6, 7, 8.6)), inn: 'painted', dado: 'giallo' });
    wall(ctx, [s * a, 121], [s * W, 121], c, H, { t: 0.6, inn: 'painted', dado: 'giallo', trim: false }); closed(...X(s, 63, W), 121, 140, HW, s > 0 ? 'w' : 'e');
    floor(ctx, 'squares', ...X(s, a, W), F1, 121); level(B.coffer, DOWN, ...X(s, a, W), F1, 121, 11.4); lid(ctx, ...X(s, a, W), F1, 121, H, 3.6);
    for (const x of [71, 87]) for (const z of [96, 112]) { columns(s * x, z, 9.6, 1.05, 4); } for (const x of [71, 87]) box(B.fine, s * x - 0.6, s * x + 0.6, 9.68, 11.4, F1, 121, { bottom: true });
    for (const [z0, z1] of [[119, 119.7]]) { const q = X(s, 65, 93); box(B.fine, ...q, 0, 0.5, z0, z1); ctx.solid(...q, z0, z1, 0.5); for (const y of [1.5, 2.1]) box(B.wood, ...q, y, y + 0.06, z1 - 0.5, z1 + 0.6, { bottom: true }); for (let i = 0; i <= 14; i++) { const x = s * (65 + i * 2); box(B.wood, x - 0.04, x + 0.04, 1.2, 2.5, z1 - 0.5, z1 + 0.6); } }
    for (const z of [96, 112]) figure(ctx, s * 92.6, z, -s * Math.PI / 2, z < 100 ? 'athlete' : 'philosopher', z < 100);
  }
  // The exercise court, sanded and open, with columns all round.
  function exercise(s) {
    const c = [s * 63, 64], S = 40;
    lining(ctx, 'painted', [s * (C + 0.05), S], [s * (C + 0.05), F1], [0, 64], HW, [door(31, 2.4, 5)]);
    wall(ctx, [s * C, F1], [s * W, F1], c, HW, { doors: [door(15.5, 1.8, 3.8), door(47, 1.8, 3.8)], out: 'stucco', inn: 'painted', t: 0.8 });
    wall(ctx, [s * C, S], [s * W, S], c, HW, { doors: [door(51, 1.8, 3.8)], out: 'stucco', inn: 'painted', t: 0.8 }); wall(ctx, [s * W, S], [s * W, F1], c, HW, { doors: [door(24, 2.2, 4.4)], at: 9.8, wins: [5, 14, 34, 43].map((u) => win(u, 1, 10.4, 11.2)), inn: 'painted' });
    peristyle(ctx, ...X(s, C + 0.2, W - 1.2), S + 0.8, F1 - 0.8, { m: 5, colH: 7, tints: [3, 5], pitch: 4.4 });
    for (const [x, z, r] of [[46, 52, 'hercules'], [80, 52, 'mercury'], [46, 76, 'castor'], [80, 76, 'apollo']]) figure(ctx, s * x, z, z < 60 ? 0 : Math.PI, r, true);
  }
  // Three lesser hot rooms on the sunny side, each with its own bath: from the hot hall out to the garden.
  function hotRooms(s) {
    const Z0 = 4, Z1 = 40, H = HW, r = [[19, 45, 'cubes', 'verde'], [45, 70, 'mosaic', 'pavon'], [70, W, 'squares', 'porfido']];
    lining(ctx, 'giallo', [s * 19, Z0], [s * 19, 24], [0, 14], 11.6, [door(10, 1.7, 3.6)]); closed(...X(s, 12, 19), 24, 41, H, ''); lining(ctx, 'giallo', [s * 19.03, 24], [s * 19.03, Z1], [0, 30], 11.6);
    closed(...X(s, 19, C), Z1 - 0.4, 41, H, '');
    for (const [a, b, fl, dado] of r) {
      const m = (a + b) / 2, k = [s * m, 22], L = b - a, last = b === W;
      wall(ctx, [s * a, Z0], [s * b, Z0], k, H, { doors: last ? [door(L / 2, 1.9, 3.8)] : [], at: 2.6, wins: last ? [5, 20].map((u) => win(u, 1.6, 3.2, 6.2)) : [5, L / 2, L - 5].map((u) => win(u, 2, 3, 8)), inn: 'giallo', dado });
      if (!last) wall(ctx, [s * b, Z0], [s * b, Z1], k, H, { doors: [door(10, 1.7, 3.6)], out: 'giallo', inn: 'giallo', dado, trim: false, t: 0.9 }); else wall(ctx, [s * b, Z0], [s * b, Z1], k, H, { at: 2.6, wins: [7, 18, 29].map((u) => win(u, 1.7, 3, 5.4)), inn: 'giallo', dado });
      lining(ctx, 'giallo', [s * a, Z1], [s * b, Z1], [s * m, 60], 11.6, last ? [door(13, 1.8, 3.8)] : []);
      floor(ctx, fl, ...X(s, a, b), Z0, Z1); vault(last ? B.coffer : B.inner, ...X(s, a, b), Z0, Z1, 7.4, 4.2, false); lid(ctx, ...X(s, a, b), Z0, Z1, H, 3);
      if (!last) { pool(ctx, ...X(s, a + 4, b - 4), 27, 37, 0.8); basin(ctx, s * m, 9.4, 0.8); } else { figure(ctx, s * 90.6, 30, -s * Math.PI / 2, 'venus'); figure(ctx, s * 90.6, 14, -s * Math.PI / 2, 'priest'); }
    }
  }

  // The garden wall with its portico, a fountain house near the entrance and a hall for books in the far corner.
  function portico(A, Bp, depth = 6, n) {
    const F = frame(A, Bp, 0, [0, 0]), m = n ?? Math.round(F.L / 5.6); // `w` runs outwards, to the wall
    for (let i = 0; i <= m; i++) { const q = F.P((F.L * i) / m, 0, 0); ctx.column(q[0], 0.15, q[2], 5.6, 0.62, 0, false); }
    fbox(B.fine, F, -0.4, F.L + 0.4, 5.75, 6.6, -0.35, 0.35); fbox(B.fine, F, -0.6, F.L + 0.6, 6.4, 6.62, -0.55, 0.5);
    facing(B.roof, UP, F.P(-0.6, 6.62, -0.7), F.P(F.L + 0.6, 6.62, -0.7), F.P(F.L + 0.6, 8.4, depth), F.P(-0.6, 8.4, depth)); facing(B.wood, DOWN, F.P(-0.6, 6.55, -0.6), F.P(F.L + 0.6, 6.55, -0.6), F.P(F.L + 0.6, 8.3, depth), F.P(-0.6, 8.3, depth));
  }
  function precinct(s) {
    const g = [0, 0], H = 9.4;
    wall(ctx, [s * PX, PS], [s * PX, PN], g, H, { doors: [{ u0: LZ - PS - 16, u1: LZ - PS + 16, v0: 0, v1: 8.2, rise: 0.01 }, door(120, 2.4, 4.2)], inn: 'painted', dado: 'porfido', t: 1 }); portico([s * (PX - 7), PS + 7], [s * (PX - 7), PN - 7]); floor(ctx, 'mosaic', ...X(s, PX - 7.8, PX - 1), PS + 1, PN - 1, 0.15);
    // near corner: a half-round fountain house, eleven niches under a half dome
    wall(ctx, [s * W, PN], [s * PX, PN], g, H, { doors: [arch(24, 11.6, 5, 3.4)], inn: 'painted', dado: 'porfido', t: 1 }); portico([s * (W + 0.5), PN - 7], [s * (PX - 7), PN - 7]); floor(ctx, 'mosaic', ...X(s, W, PX - 7.8), PN - 7.8, PN - 1, 0.15);
    ctx.push(s * 119, PN, Math.PI); apse(ctx, 0, 0, 12.4, 'pavon', 9.4, true);
    turn(B.fine, [[9.6, 0], [9.6, 0.9], [9, 0.9], [9, 0.5]], { n: 24, f0: Math.PI / 2, f1: 1.5 * Math.PI }); box(B.fine, -9.6, 9.6, 0, 0.9, -1.2, -0.6); for (let k = 0; k < 10; k++) { const h = (v) => -Math.sqrt(Math.max(0, 85 - v * v)), a = -9.2 + 1.84 * k; facing(B.pool, UP, [a, 0.7, -1], [a + 1.84, 0.7, -1], [a + 1.84, 0.7, Math.min(-1, h(a + 1.84))], [a, 0.7, Math.min(-1, h(a))]); } ctx.solid(-9.6, 9.6, -7.6, -0.6, 1.1);
    for (let i = 1; i < 6; i++) { const a = Math.PI / 2 + (i * Math.PI) / 6, x = Math.sin(a) * 10.9, z = Math.cos(a) * 10.9; figure(ctx, x, z, a + Math.PI, ['venus', 'woman', 'mercury', 'matron', 'venus'][i - 1]); } ctx.pop();
    // by the far corner, opening off the long side: two storeys of niches for the book rolls, behind a screen of columns
    const r = 17; wall(ctx, [s * 38, PS], [s * PX, PS], g, H, { doors: s < 0 ? [door(24, 1.8, 3.6)] : [], inn: 'painted', dado: 'porfido', t: 1 }); portico([s * 39, PS + 7], [s * (PX - 7), PS + 7]); floor(ctx, 'mosaic', ...X(s, 38, PX - 7.8), PS + 1, PS + 7.8, 0.15);
    ctx.push(s * PX, LZ, (-s * Math.PI) / 2); apse(ctx, 0, 0, r, 'inner', 12, true); box(B.fine, -r - 0.8, r + 0.8, 8.2, 12, -0.9, 0.1, { bottom: true }); for (const x of [-12, -7.2, -2.4, 2.4, 7.2, 12]) ctx.column(x, 0.1, -0.5, 8.1, 0.86, 3, true);
    for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + ((i + 0.5) * Math.PI) / 9; ctx.push(Math.sin(a) * 16.4, Math.cos(a) * 16.4, a + Math.PI); for (const y of [0.6, 6.2]) { box(B.fine, -1.5, 1.5, y - 0.25, y, 0, 0.7); box(B.wood, -1.3, 1.3, y, y + 3.4, -0.1, 0.3); for (let k = 0; k < 4; k++) box(B.fresco, -1.15, 1.15, y + 0.2 + k * 0.8, y + 0.7 + k * 0.8, 0.3, 0.34); box(B.fine, -1.6, 1.6, y + 3.4, y + 3.75, -0.1, 0.6, { bottom: true }); } ctx.solid(-1.5, 1.5, -0.6, 0.7, 4.4); ctx.pop(); }
    turn(B.fine, [[r, 5.2], [r - 0.9, 5.3], [r - 0.9, 5.65], [r, 5.65]], { n: 26, f0: Math.PI / 2, f1: 1.5 * Math.PI, inside: true }); figure(ctx, 0, -8, 0, s > 0 ? 'philosopher' : 'minerva'); for (const x of [-6, 6]) { box(B.wood, x - 1.4, x + 1.4, 0.75, 0.85, -7, -5.8, { bottom: true }); for (const e of both) box(B.wood, x + e * 1.2 - 0.08, x + e * 1.2 + 0.08, 0.08, 0.75, -6.9, -5.9); ctx.solid(x - 1.4, x + 1.4, -7, -5.8, 0.85); } ctx.pop();
  }
  // Below ground: the passage by which slaves brought wood to the furnaces under the lesser hot rooms. A stair goes down in
  // the paved yard before them. Such passages ran under all the great baths; the line of this one is restored.
  function furnaces(s) {
    const D = -5.2, w = 2.2, Z0 = -32.5, Z1 = -22, Z2 = -1, R = 11, n = 30;
    ctx.push(s * 84, 0);
    ctx.lower(D, () => {
      for (const e of both) wall(ctx, [e * (w + 1.2), Z0], [e * (w + 1.2), Z2], [0, -20], 5.15, { inn: 'brick', trim: false });
      wall(ctx, [-w, Z1], [w, Z1], [0, Z2], 5.15, { doors: [arch(w, 1.55, 2.5)], inn: 'brick', trim: false, t: 0.8 });
      wall(ctx, [-w - 1.2, Z2 + 1.2], [w + 1.2, Z2 + 1.2], [0, -20], 5.15, { inn: 'brick', trim: false });
      floor(ctx, 'paving', -w, w, Z1, Z2, 0.05); vault(B.brick, -w, w, Z1 + 0.8, Z2, 2.7, 1.7, false);
      // the furnace mouths, with a fire in each, and the wood stacked opposite
      for (const x of [-1.15, 1.15]) { box(B.travertine, x - 0.85, x + 0.85, 0.05, 2, Z2 - 0.25, Z2); box(B.void, x - 0.5, x + 0.5, 0.35, 1.5, Z2 - 0.3, Z2 - 0.2); ctx.fires.push([...ctx.toWorld(x, 0.75, Z2 - 0.45), 6, 14]); }
      ctx.solid(-w, w, Z2 - 0.3, Z2, 3);
      for (const z of [-18, -12]) { const e = z % 12 ? 1 : -1; for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - r; k++) limb(B.wood, [e * (w - 0.18), 0.2 + r * 0.24, z + k * 0.28 + r * 0.14], [e * (w - 1.05), 0.2 + r * 0.24, z + k * 0.28 + r * 0.14], 0.13, 0.12, 6); ctx.solid(...X(e, w - 1.1, w), z - 0.2, z + 1.4, 1.1); }
      for (const z of [-20, -9]) { const e = z === -20 ? -1 : 1; box(B.travertine, ...X(e, w - 0.35, w), 1.75, 1.85, z - 0.2, z + 0.2); limb(B.cast, [e * (w - 0.18), 1.85, z], [e * (w - 0.18), 1.98, z], 0.1, 0.06, 8); ctx.fires.push([...ctx.toWorld(e * (w - 0.3), 2.08, z), 3, 12]); }
    });
    for (let i = 0; i < n; i++) { const a = Z0 + ((Z1 - Z0) * i) / n, b = Z0 + ((Z1 - Z0) * (i + 1)) / n, y = 0.05 + (D * (i + 1)) / n; box(B.travertine, -w, w, y - 1, y, a, b + 0.02); }
    ctx.solid(-w, w, Z0, Z1, 0.05, D + 0.05);
    ctx.upstairs(() => {
      for (const e of both) { floor(ctx, 'paving', ...X(e, w, R), -36, Z1, 0.05); box(B.travertine, ...X(e, w, w + 0.45), 0, 0.95, Z0, Z1); ctx.solid(...X(e, w, w + 0.45), Z0, Z1, 0.95); }
      floor(ctx, 'paving', -w, w, -36, Z0, 0.05); floor(ctx, 'paving', -R, R, Z1, 4, 0.05); box(B.travertine, -w - 0.45, w + 0.45, 0, 0.95, Z1, Z1 + 0.45); ctx.solid(-w - 0.45, w + 0.45, Z1, Z1 + 0.45, 0.95);
      // two vents that let the smoke and some light through
      for (const z of [-17, -9]) { box(B.brick, -0.7, 0.7, 0, 0.8, z - 0.7, z + 0.7); box(B.void, -0.45, 0.45, 0.8, 0.83, z - 0.45, z + 0.45); ctx.solid(-0.7, 0.7, z - 0.7, z + 0.7, 0.8); }
    });
    ctx.pop();
  }
  // The great curve of seats in the middle of the far side, facing the track.
  function exedra() {
    const r0 = 21, n = 13, dr = 1.1, up = 0.45, r1 = r0 + n * dr, f = { n: 40, f0: Math.PI / 2, f1: 1.5 * Math.PI, z: PS, inside: true }, p = [[r0, 0], [r0, 0.9]];
    for (let i = 0; i < n; i++) p.push([r0 + (i + 1) * dr, 0.9 + i * up], [r0 + (i + 1) * dr, 0.9 + (i + 1) * up]); p.push([36.4, 0.9 + n * up]); turn(B.seats, p, f);
    for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + ((k + 0.5) * Math.PI) / 7; ctx.push(Math.sin(a) * r0, PS + Math.cos(a) * r0, a); for (let i = 0; i <= n; i++) for (const h of both) { const z = i * dr + (h > 0 ? 0.55 : 0) - 0.55, y = 0.45 + i * up + (h > 0 ? 0.225 : 0); box(B.travertine, -0.6, 0.6, y - 0.4, y + 0.01, z, z + 0.56); } ctx.pop(); }
    ctx.push(0, PS, 0); ctx.custom(38, (x, z) => { const r = Math.hypot(x, z); return z > 0 || r < r0 - 0.6 || r > 36.6 ? -Infinity : r < r0 ? 0.45 : 0.9 + Math.min(n, Math.floor((r - r0) / dr)) * up; }); ctx.pop();
    const m = 18, q = (i) => { const a = Math.PI + (Math.PI * i) / m; return [Math.cos(a) * 37.4, PS + Math.sin(a) * 37.4]; };
    for (let i = 0; i < m; i++) wall(ctx, q(i), q(i + 1), [0, PS], 13, { t: 1, inn: 'painted' }); // the back wall
    for (let i = 0; i <= 26; i++) { const a = Math.PI / 2 + (i * Math.PI) / 26; ctx.column(Math.sin(a) * 34.6, 0.9 + n * up, PS + Math.cos(a) * 34.6, 4.4, 0.5, i % 2 ? 1 : 0, false); }
    turn(B.fine, [[34.3, 11.15], [34.3, 11.9], [34.9, 11.9]], f); turn(B.wood, [[34.2, 11.15], [36.6, 11.9]], f); turn(B.roof, [[34, 11.95], [37.2, 13.1]], f);
    for (const s of both) { box(B.travertine, ...X(s, r0 - 0.4, 38), 0, 1.2, PS - 0.2, PS + 0.5); wall(ctx, [s * 38, PS - 1], [s * 38, PS + 7], [0, PS], 9.4, { t: 1, inn: 'painted' }); }
  }
  // Paths, a sanded track, and pools between the trees.
  function garden() {
    const path = (a, b, c, d) => floor(ctx, 'paving', a, b, c, d, 0.05);
    for (const s of both) { path(...X(s, 29, 73), -65.5, -59.5); path(...X(s, W, PX - 8), -65.5, -59.5); path(...X(s, W, PX - 8), -2, 4); path(...X(s, 120, 126), -59.5, 84); }
    floor(ctx, 'sand', -36, 36, PS + 1, -100, 0.06); disc(B.sand, UP, 0, PS, 21, 0.055, true); level(B.sand, UP, -21, 21, PS, PS + 1, 0.055); for (let k = 0; k < 8; k++) { const h = Math.sqrt(441 - (k * 2.6) ** 2); ctx.solid(-h, h, PS - (k + 1) * 2.6, PS - k * 2.6 + (k ? 0 : 1), 0.055); } for (const s of both) { floor(ctx, 'sand', ...X(s, 36, PX - 10), -110, -100, 0.06); pool(ctx, ...X(s, 37, 69), -86, -74, 0.6); figure(ctx, s * 53, -70, 0, s > 0 ? 'venus' : 'apollo'); box(B.gold, s * 32 - 0.3, s * 32 + 0.3, 0, 2.4, -104.3, -103.7); }
const hedge = (x0, x1, z0, z1) => { ctx.solid(x0, x1, z0, z1, 1.1); const dx = x1 - x0, dz = z1 - z0, n = Math.round(Math.max(dx, dz) / 0.95); for (let i = 0; i <= n; i++) (ctx.shrubs ??= []).push([...ctx.toWorld(dx > dz ? x0 + (dx * i) / n : (x0 + x1) / 2, -0.1, dx > dz ? (z0 + z1) / 2 : z0 + (dz * i) / n), 0.66]); };
    const tree = (kind, x, z, k) => ctx.plants.push([kind, ...ctx.toWorld(x, -0.05, z), k]);
    for (const s of both) {
      for (const [a, b] of [[-55, -4], [6, 82]]) for (const x of [117, 129]) hedge(...X(s, x - 0.5, x + 0.5), a, b); // along the long walk
      for (const [a, b] of [[98, 114], [132, 139]]) for (const z of [-68.5, -56.5]) hedge(...X(s, a, b), z - 0.5, z + 0.5);
      for (const x of [105, 138]) for (let z = -40; z < 82; z += 16) if (Math.abs(z - 1) > 6) tree('oak', s * x, z, 0.85); // planes for shade
      for (const x of [112, 134]) for (const z of [-44, -10, 12, 52, 74]) tree('cypress', s * x, z, 0.75);
      for (const x of [104, 120, 136]) tree('oak', s * x, -84, 0.9); for (const x of [36, 53, 70, 100, 130]) tree('cypress', s * x, -93, 0.8);
      for (const [z, r, m] of [[-28, 'hercules', true], [28, 'matron', false], [80, 'mercury', true]]) figure(ctx, s * 131.5, z, -s * Math.PI / 2, r, m);
      figure(ctx, s * 33, -70, 0, s > 0 ? 'minerva' : 'philosopher'); figure(ctx, s * 31, -96, Math.PI, s > 0 ? 'bacchus' : 'captain', true);
    }
  }
}

// The steps from the garden's back gate down to the Via Labicana: `S` is where they start and end, [x, z] in the plot, with
// the fall between them. Remains of such a way have not been found; the terrace needed one.
export function bathSteps(ctx, { L, drop }) {
  const B = ctx.bufs, n = Math.round(drop / 0.17), w = 2.6;
  for (let i = 0; i < n; i++) { const y = -(i * drop) / n, z = (i * L) / n; box(B.travertine, -w, w, y - 1.2, y, z, z + L / n + 0.02); }
  for (const s of both) { for (let k = 0; k < 14; k++) { const a = (k * L) / 14, b = ((k + 1) * L) / 14, y = -(k * drop) / 14; box(B.travertine, ...X(s, w, w + 0.5), y - 3, y + 0.9, a, b); ctx.solid(...X(s, w, w + 0.5), a, b, y + 0.9); } figure(ctx, s * (w + 1.3), -0.6, Math.PI, s > 0 ? 'hercules' : 'apollo', true); }
  ctx.solid(-w, w, 0, L, 0, -drop);
}

// The Sette Sale, the cistern that fed the baths: nine vaulted tanks side by side, joined by openings set on the slant,
// so that the water kept moving. Eight of them are full here; the middle one has been drained and can be walked.
export function settesale(ctx) {
  const B = ctx.bufs, W2 = 20.5, D = 29, H = 9, t = 0.7, w = (2 * W2 - 2.4 - 8 * t) / 9, zi = D - 1.2;
  wall(ctx, [-W2, D], [W2, D], [0, 0], H, { doors: [door(W2, 1.2, 2.6)], inn: 'stucco' }); wall(ctx, [-W2, -D], [W2, -D], [0, 0], H, { inn: 'stucco' }); for (const s of both) wall(ctx, [s * W2, -D], [s * W2, D], [0, 0], H, { inn: 'stucco' });
  const F = frame([-W2, D], [W2, D], 0, [0, 0]); for (let i = 0; i <= 9; i++) { const u = Math.min(2 * W2 - 0.5, Math.max(0.5, (i * 2 * W2) / 9)); fbox(B.brick, F, u - 0.5, u + 0.5, 0, H - 0.7, 0, 0.5); }
  for (let i = 0; i < 9; i++) if (i !== 4) { const u = ((i + 0.5) * 2 * W2) / 9; fbox(B.void, F, u - 0.9, u + 0.9, 1.6, 4.4, 0, 0.03); fbox(B.travertine, F, u - 1.1, u + 1.1, 4.4, 4.7, 0, 0.2); fbox(B.travertine, F, u - 1.1, u + 1.1, 1.3, 1.6, 0, 0.2); }
  for (let i = 0; i < 9; i++) {
    const a = -W2 + 1.2 + i * (w + t); vault(B.stucco, a, a + w, -zi, zi, 6, 1.8, false);
    if (i === 4) floor(ctx, 'paving', a, a + w, -zi, D); else { level(B.pool, UP, a, a + w, -zi, zi, 0.75); ctx.solid(a, a + w, -zi, zi, 1.1); }
    if (i < 8) wall(ctx, [a + w, -zi], [a + w, zi], [a + w + 9, 0], 7, { doors: [0, 1, 2, 3].map((k) => door(7 + k * 13.6 + ((i % 4) - 1.5) * 2.4, 1, 2.6)), out: 'stucco', inn: 'stucco', t, trim: false });
  }
  level(B.paving, UP, -W2, W2, -D, D, H); box(B.travertine, -2, 2, -0.4, 0.08, D, D + 1.6); ctx.solid(-2, 2, D, D + 1.6, 0.08);
}
