import { box, gable, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { turn } from './pantheon.js';

// The two public baths of the Campus Martius. Both stood until the Renaissance, when Palladio and others
// drew their plans; what rose above the ground, and every surface indoors, is restored.

const both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];
export const door = (u, w = 1.6, v1 = 3.4, rise = w) => ({ u0: u - w, u1: u + w, v0: 0, v1, rise });
export const win = (u, w, v0, v1, rise = w) => ({ u0: u - w, u1: u + w, v0, v1, rise });

// A wall from A to B, brick outside and plastered or veneered inside, with doors and, above `at`, windows.
// `ref`: a point indoors. A marble dado runs along the inside when `dado` names one.
export function wall(ctx, A, Bp, ref, h, { doors = [], wins = [], at = 6, t = 1.2, out = 'brick', inn = 'stucco', dado, trim = true } = {}) {
  const B = ctx.bufs, F = frame(A, Bp, 0, ref), I = frame(A, Bp, 0, ref, true), L = F.L, s = wins.length ? at : h;
  for (const [f, buf, w] of [[F, B[out], 0], [I, B[inn], t]]) { panel(buf, f, 0, L, 0, s, doors, w); if (wins.length) panel(buf, f, 0, L, s, h, wins, w); }
  if (dado) { let u = 0; for (const o of [...doors, { u0: L, u1: L }]) { if (o.u0 - u > 0.2) fbox(B[dado], I, u, o.u0, 0, 2.2, t, t + 0.05), fbox(B.fine, I, u, o.u0, 2.2, 2.4, t, t + 0.12); u = o.u1; } }
  for (const o of [...doors, ...wins]) reveal(B[o.v0 > 0 ? inn : 'travertine'], F, o, 0, -t);
  for (const o of doors) for (const f of [F, I]) { const w = f === F ? 0 : t; for (const [a, b] of [[o.u0 - 0.35, o.u0], [o.u1, o.u1 + 0.35]]) fbox(B.travertine, f, a, b, 0, o.v1, w, w + 0.1); }
  if (trim) { fbox(B.travertine, F, 0, L, h - 0.7, h - 0.35, 0, 0.25); fbox(B.travertine, F, 0, L, h - 0.35, h, 0, 0.55); }
  const [a, b, c, d] = [[0, 0], [L, 0], [L, -t], [0, -t]].map(([u, w]) => F.P(u, h, w)); facing(B.travertine, UP, a, b, c, d);
  let u = 0; for (const o of [...doors, { u0: L, u1: L }]) { if (o.u0 - u > 0.05) ctx.solidFrame(F, u, o.u0, -t, 0, h); u = o.u1; }
}
// A thin facing on the far side of a wall that a neighbouring room shares.
export function lining(ctx, buf, A, Bp, ref, h, doors = []) { const F = frame(A, Bp, 0, ref); panel(ctx.bufs[buf], F, 0, F.L, 0, h, doors, 0.04); }
export const level = (buf, dir, x0, x1, z0, z1, y) => facing(buf, dir, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
export function floor(ctx, buf, x0, x1, z0, z1, y = 0.08) { level(ctx.bufs[buf], UP, x0, x1, z0, z1, y); ctx.solid(x0, x1, z0, z1, y); }
// A round floor or ceiling, in strips so that its pattern stays square.
export function disc(buf, dir, cx, cz, R, y, half = false) { // `half`: only its north side
  for (let k = -12; k < (half ? 0 : 12); k++) { const a = (R * k) / 12, b = (R * (k + 1)) / 12, h0 = Math.sqrt(Math.max(0, R * R - a * a)), h1 = Math.sqrt(Math.max(0, R * R - b * b)); facing(buf, dir, [cx - h0, y, cz + a], [cx + h0, y, cz + a], [cx + h1, y, cz + b], [cx - h1, y, cz + b]); }
}
// A coffered vault over a room, springing at y and rising `rise`; the walls close its ends.
export function vault(buf, x0, x1, z0, z1, y, rise, alongX) {
  const n = 14, m = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2, r = alongX ? (z1 - z0) / 2 : (x1 - x0) / 2, len = alongX ? x1 - x0 : z1 - z0, ru = buf.tu, arc = (Math.PI * (r + rise)) / 2;
  for (let i = 0; i < n; i++) {
    const p = (k) => { const a = (Math.PI * k) / n; return [m - r * Math.cos(a), y + rise * Math.sin(a)]; }, [a, ya] = p(i), [b, yb] = p(i + 1), u0 = (arc * i) / n / ru, u1 = (arc * (i + 1)) / n / ru, v = len / buf.tv;
    const P = (c, yy, l) => (alongX ? [l, yy, c] : [c, yy, l]), [l0, l1] = alongX ? [x0, x1] : [z0, z1];
    if (alongX) buf.quadUV(P(a, ya, l0), P(b, yb, l0), P(b, yb, l1), P(a, ya, l1), [u0, 0], [u1, 0], [u1, v], [u0, v]);
    else buf.quadUV(P(a, ya, l1), P(b, yb, l1), P(b, yb, l0), P(a, ya, l0), [u0, v], [u1, v], [u1, 0], [u0, 0]);
  }
}
// A bathing pool with a marble rim and a step round it.
export function pool(ctx, x0, x1, z0, z1, h = 0.55, blocks = true) {
  const B = ctx.bufs, e = 0.45;
  for (const [a, b, c, d] of [[x0, x0 + e, z0, z1], [x1 - e, x1, z0, z1], [x0 + e, x1 - e, z0, z0 + e], [x0 + e, x1 - e, z1 - e, z1]]) box(B.fine, a, b, 0, h, c, d);
  for (const [a, b, c, d] of [[x0 - 0.4, x1 + 0.4, z1, z1 + 0.4], [x0 - 0.4, x1 + 0.4, z0 - 0.4, z0], [x0 - 0.4, x0, z0, z1], [x1, x1 + 0.4, z0, z1]]) box(B.fine, a, b, 0, h * 0.5, c, d);
  level(B.pool, UP, x0 + e, x1 - e, z0 + e, z1 - e, h - 0.16); if (blocks) ctx.solid(x0, x1, z0, z1, Math.max(h, 1)); // too high to step up on: nobody walks on the water
}
// A colonnade round the inside of a court, under a lean-to roof against its walls.
export function peristyle(ctx, x0, x1, z0, z1, { m = 5.5, colH = 6.4, tints = [1], pitch = 4, mid = 'sand' } = {}) {
  const B = ctx.bufs, a = x0 + m, b = x1 - m, c = z0 + m, d = z1 - m, nx = Math.round((b - a) / pitch), nz = Math.round((d - c) / pitch), dia = colH / 9, y = colH + 0.15, yb = y + 0.95, yt = yb + 1.7;
  const col = (x, z, i) => ctx.column(x, 0.15, z, colH, dia, tints[i % tints.length], false);
  for (let i = 0; i <= nx; i++) { col(a + ((b - a) * i) / nx, c, i); col(a + ((b - a) * i) / nx, d, i); } for (let i = 1; i < nz; i++) { col(a, c + ((d - c) * i) / nz, i); col(b, c + ((d - c) * i) / nz, i); }
  for (const [p, q, r, s] of [[a - 0.45, b + 0.45, c - 0.4, c + 0.4], [a - 0.45, b + 0.45, d - 0.4, d + 0.4], [a - 0.4, a + 0.4, c, d], [b - 0.4, b + 0.4, c, d]]) { box(B.fine, p, q, y, yb, r, s, { bottom: true }); box(B.fine, p - 0.2, q + 0.2, yb - 0.22, yb, r - 0.2, s + 0.2, { bottom: true }); }
  const o = 0.7, I = [[a + o, d - o], [b - o, d - o], [b - o, c + o], [a + o, c + o]], O = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(B.roof, UP, [I[i][0], yb, I[i][1]], [I[j][0], yb, I[j][1]], [O[j][0], yt, O[j][1]], [O[i][0], yt, O[i][1]]); facing(B.wood, DOWN, [I[i][0], yb - 0.05, I[i][1]], [I[j][0], yb - 0.05, I[j][1]], [O[j][0], yt - 0.12, O[j][1]], [O[i][0], yt - 0.12, O[i][1]]); }
  for (const [p, q, r, s] of [[x0, x1, z0, c + 0.6], [x0, x1, d - 0.6, z1], [x0, a + 0.6, c + 0.6, d - 0.6], [b - 0.6, x1, c + 0.6, d - 0.6]]) floor(ctx, 'mosaic', p, q, r, s, 0.15);
  if (mid) floor(ctx, mid, a + 0.6, b - 0.6, c + 0.6, d - 0.6, 0.06);
}
export const lid = (ctx, x0, x1, z0, z1, h, rise = 2.4) => gable(ctx.bufs.roof, ctx.bufs.brick, x0, x1, h, z0, z1, { rise, over: 0.6, alongX: x1 - x0 > z1 - z0 });
export function figure(ctx, x, z, face, role, bronze) {
  const B = ctx.bufs; box(B.fine, x - 0.55, x + 0.55, 0, 1.2, z - 0.55, z + 0.55); box(B.fine, x - 0.65, x + 0.65, 1.2, 1.35, z - 0.65, z + 0.65, { bottom: true });
  statue(bronze ? { fine: B.cast, bronze: B.cast, gold: B.gold } : B, x, 1.35, z, 2.3, face, role); ctx.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.35);
}
// A great round basin on a foot, for splashing with cold water.
export function basin(ctx, x, z, k = 1) {
  const B = ctx.bufs, o = { n: 28, x, z };
  turn(B.porfido, [[0.95, 0], [0.95, 0.18], [0.5, 0.35], [0.42, 0.8], [0.6, 0.95], [2, 1.25], [2.35, 1.6], [2.4, 1.72], [2.25, 1.72]].map(([r, y]) => [r * k, y]), o); turn(B.porfido, [[2.25 * k, 1.72], [1.9 * k, 1.45]], { ...o, inside: true });
  disc(B.pool, UP, x, z, 2.12 * k, 1.62); ctx.solid(x - 1.7 * k, x + 1.7 * k, z - 1.7 * k, z + 1.7 * k, 1.7);
}
// A closed round sweating room under a lead dome.
export function sweatRoom(ctx, x, z, r, y0, h) {
  const B = ctx.bufs, o = { n: 36, x, z };
  turn(B.brick, [[r, 0], [r, y0 + h]], o); turn(B.travertine, [[r, y0 + h - 0.6], [r + 0.4, y0 + h - 0.4], [r + 0.5, y0 + h], [r - 0.4, y0 + h + 0.1]], o);
  const p = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 1.38; p.push([(r - 0.4) * Math.cos(a), y0 + h + 0.1 + (r - 0.4) * 0.8 * Math.sin(a)]); } turn(B.lead ?? B.roof, p, o);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; ctx.push(x + Math.sin(a) * (r - 0.02), z + Math.cos(a) * (r - 0.02), a); box(B.travertine, -0.95, 0.95, y0 + h * 0.3, y0 + h * 0.75, -0.3, 0.1); box(B.void, -0.7, 0.7, y0 + h * 0.36, y0 + h * 0.7, 0, 0.12); ctx.pop(); }
}

// The Baths of Nero: the first laid out symmetrically about one axis, the pattern of every great bath after
// them. They face north: the swimming pool, open to the sky, between two colonnaded exercise courts; the cold
// hall between two changing rooms; then the warm room, and the hot hall standing out to the south for the sun.
// Columns of grey and of pink granite come from the site, and so does a great granite tub.
export function nerobaths(ctx) {
  const B = ctx.bufs, W = 95, N = 60, M = 12, S = -20, C = 30, HC = 12, HF = 24;
  floor(ctx, 'squares', -C, C, M, N);
  // north front: a porch in the middle, and a door to each court
  wall(ctx, [-W, N], [W, N], [0, 0], HC, { doors: [door(33, 2, 3.6), door(95, 3, 5), door(157, 2, 3.6)], at: 7.8, wins: [10, 20, 45, 55, 69, 77, 113, 121, 135, 145, 170, 180].map((u) => win(u, 1.3, 8.2, 9)) });
  box(B.travertine, -9, 9, -0.5, 0.08, N, N + 6.5); ctx.solid(-9, 9, N, N + 6.5, 0.08);
  for (const x of [-7.5, -3.9, 3.9, 7.5]) ctx.column(x, 0.08, N + 5.2, 8.6, 0.92, Math.abs(x) > 5 ? 1 : 2, true);
  box(B.fine, -8.4, 8.4, 8.7, 9.8, N, N + 6, { bottom: true }); gable(B.roof, B.fine, -8.4, 8.4, 9.8, N, N + 6, { rise: 2.3, over: 0.4 });
  for (const s of both) {
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), inner = [s * 62, 0];
    wall(ctx, [s * W, S], [s * W, N], [0, 20], HC, { doors: [door(60, 1.8)], at: 7.8, wins: [6, 14, 22, 44, 52, 68, 76].map((u) => win(u, 1.3, 8.2, 9)) });
    // the exercise court, and the changing room behind it with benches and clothes shelves
    wall(ctx, [s * C, M], [s * C, N], inner, HC, { doors: [door(10, 1.8), door(38, 1.8)], out: 'stucco', inn: 'painted' });
    wall(ctx, [s * C, M], [s * W, M], [s * 62, 30], HC, { doors: [door(20, 1.8), door(45, 1.8)], out: 'stucco', inn: 'painted' });
    peristyle(ctx, ...X(C + 1.2, W - 1.2), M + 1.2, N - 1.2, { tints: [1, 2] });
    for (const [x, r, b] of [[46, 'castor', true], [62, 'hercules', false], [78, 'apollo', true]]) figure(ctx, s * x, M + 9.4, 0, r, b);
    floor(ctx, 'mosaic', ...X(C, W), S, M); wall(ctx, [s * C, S], [s * W, S], [s * 62, 0], HC, { at: 7.8, wins: [12, 26, 40, 54].map((u) => win(u, 1.7, 8.2, 8.9)), dado: 'giallo' });
    level(B.coffer, DOWN, ...X(C, W), S, M, 10.6); lid(ctx, ...X(C, W), S, M, HC, 3.4);
    for (let i = 0; i < 6; i++) for (const z of [-12, 4]) { const x = s * (39 + i * 9.4); ctx.column(x, 0.08, z, 9.4, 0.98, 3, false); }
    for (const z of [-12, 4]) box(B.fine, ...X(C + 1, W - 1), 9.45, 10.6, z - 0.55, z + 0.55, { bottom: true });
    box(B.fine, ...X(C + 5, W - 3), 0, 0.5, S + 1.2, S + 1.75); ctx.solid(...X(C + 5, W - 3), S + 1.2, S + 1.75, 0.5); for (const y of [1.5, 2.1]) box(B.wood, ...X(C + 5, W - 3), y, y + 0.06, S + 1.2, S + 1.65, { bottom: true }); for (let i = 0; i < 25; i++) { const x = s * (C + 5.5 + i * 2.4); box(B.wood, x - 0.04, x + 0.04, 1.2, 2.5, S + 1.2, S + 1.66); }
  }
  // the swimming pool between them, with statues against the front wall
  pool(ctx, -19, 19, 21, 50, 0.7);
  for (const [x, r] of [[-25, 'venus'], [-15, 'mercury'], [15, 'apollo'], [25, 'matron']]) figure(ctx, x, N - 2.4, Math.PI, r);
  for (const s of both) for (const z of [24, 34, 47]) figure(ctx, s * 27.4, z, -s * Math.PI / 2, ['captain', 'hercules', 'castor'][(z / 10 | 0) - 2] ?? 'captain', true);
  // the cold hall, open to the pool through three great arches, under a coffered vault; a plunge in each corner
  wall(ctx, [-C, M], [C, M], [0, 0], HF, { doors: [door(11, 4.4, 7), door(30, 4.4, 7), door(49, 4.4, 7)], inn: 'inner', dado: 'pavon' });
  wall(ctx, [-C, S], [C, S], [0, 0], HF, { doors: [door(30, 2.2, 4.4)], at: 7, wins: [9, 18, 42, 51].map((u) => win(u, 1.8, 8, 11)), inn: 'inner', dado: 'pavon' });
  for (const s of both) wall(ctx, [s * C, S], [s * C, M], [0, 0], HF, { doors: [door(16, 1.8)], at: 12.6, wins: [win(8.5, 1.8, 13.6, 15.6), win(16, 3, 13.6, 16.4), win(23.5, 1.8, 13.6, 15.6)], inn: 'inner', dado: 'pavon' });
  floor(ctx, 'floor', -C, C, S, M); vault(B.coffer, -C, C, S + 1, M - 1, 13.8, 8.4, true); lid(ctx, -C, C, S, M, HF, 4.6);
  for (const x of [-20.6, -9.4, 9.4, 20.6]) for (const [z, e] of [[M - 2.9, 1], [S + 2.9, -1]]) { ctx.column(x, 0.08, z, 11.4, 1.25, Math.abs(x) > 15 ? 1 : 2, true); box(B.fine, x - 0.95, x + 0.95, 11.5, 13.8, Math.min(z - 0.95 * e, z + 2 * e), Math.max(z - 0.95 * e, z + 2 * e), { bottom: true }); }
  for (const s of both) { const x = [s * 28.4, s * 23.2].sort((a, b) => a - b); pool(ctx, ...x, S + 2, S + 9, 0.8); pool(ctx, ...x, M - 9, M - 2, 0.8); }
  basin(ctx, 0, -4, 1.25);
  // the warm room, and the closed sweating rooms either side of it
  const T = -34, E = -56;
  floor(ctx, 'cubes', -11, 11, T, S); for (const s of both) wall(ctx, [s * 11, T], [s * 11, S], [0, -27], 14, { inn: 'giallo' }); vault(B.stucco, -11, 11, T, S, 8.4, 4.6, false); lid(ctx, -11, 11, T, S, 14, 2);
  for (const s of both) { const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]); box(B.brick, ...X(12, 46), 0, 9.5, -50, S - 0.1); ctx.solid(...X(11, 46), -50, S, 9.5); fbox(B.travertine, frame([s * 12, -50], [s * 46, -50], 0, [0, 0]), 0, 34, 9, 9.5, 0, 0.5); fbox(B.travertine, frame([s * 46, -50], [s * 46, S], 0, [0, -30]), 0, 30, 9, 9.5, 0, 0.5); sweatRoom(ctx, s * 29, -35, 11, 9.5, 5);
    for (const x of [22, 30, 38]) { box(B.travertine, s * x - 1.5, s * x + 1.5, 0, 3.4, -50.35, -50); box(B.void, s * x - 1.1, s * x + 1.1, 0, 3, -50.45, -50.2); } } // stoke-holes of the furnaces
  lining(ctx, 'giallo', [-11, S], [11, S], [0, 0], 13.2, [door(11, 2.2, 4.4)]); lining(ctx, 'giallo', [-11, T], [11, T], [0, -45], 13.2, [door(11, 2.2, 4.4)]);
  for (const s of both) lining(ctx, 'giallo', [s * C, S + 1.2], [s * C, M], [0, 0], 10.6, [door(14.8, 1.8)]);
  // the hot hall: tall windows to the sun, an apse, a hot pool on either hand and the granite tub in the middle
  const HH = 21, ap = 9.5;
  floor(ctx, 'floor', -17, 17, E, T); wall(ctx, [-17, T], [17, T], [0, -45], HH, { doors: [door(17, 2.2, 4.4)], inn: 'giallo', dado: 'porfido' });
  for (const s of both) wall(ctx, [s * 17, E], [s * 17, T], [0, -45], HH, { at: 4, wins: s ? [win(3.2, 1.5, 4.6, 9.4)] : [], inn: 'giallo', dado: 'porfido' });
  wall(ctx, [-17, E], [17, E], [0, -45], HH, { doors: [{ u0: 17 - ap, u1: 17 + ap, v0: 0, v1: 9.2, rise: ap - 0.8 }], inn: 'giallo' });
  vault(B.coffer, -17, 17, E, T, 11.6, 8, false); lid(ctx, -17, 17, E, T, HH, 4);
  const n = 9, p = (r, i) => { const a = Math.PI + (Math.PI * i) / n; return [Math.cos(a) * r, E + Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { const a = p(ap + 1.2, i), b = p(ap + 1.2, i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [0, E], 10.2, { at: 3, wins: [win(L / 2, 1, 3.8, 7.6)], t: 1, inn: 'giallo' }); }
  for (const [buf, r, ins] of [[B.inner, ap + 0.2, true], [B.lead ?? B.roof, ap + 1.2, false]]) { const q = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; q.push([r * Math.cos(a), 10.1 + (r - 0.6) * Math.sin(a)]); } turn(buf, q, { n: 24, f0: Math.PI / 2, f1: 1.5 * Math.PI, inside: ins, z: E }); }
  disc(B.floor, UP, 0, E, ap + 0.2, 0.075); ctx.solid(-6.5, 6.5, E - 6.5, E, 0.08);
  for (const s of both) pool(ctx, ...(s > 0 ? [10, 15.6] : [-15.6, -10]), E + 2.6, T - 2.6, 0.9);
  basin(ctx, 0, E - 1.5, 1.7);
}

// The Baths of Agrippa, older and on the plain old plan: rooms of every shape set side by side round one great
// round hall 25 m across, half of which still stands as the Arco della Ciambella. Lysippus' Apoxyomenos, a
// bronze athlete scraping himself clean, stood at the entrance: here another bronze stands in for it.
export function agrippabaths(ctx) {
  const B = ctx.bufs, W = 49, ZN = 57, ZS = -57, CZ = 5, R = 12.5, t = 1.6, n = 24;
  // the round hall, with a door on each axis and statues between
  const pt = (r, i) => { const a = ((i - 0.5) / n) * Math.PI * 2; return [Math.sin(a) * r, CZ + Math.cos(a) * r]; }, ro = (R + t) / Math.cos(Math.PI / n);
  for (let i = 0; i < n; i++) { const a = pt(ro, i), b = pt(ro, i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [0, CZ], 11, { t, doors: i % 6 === 0 ? [door(L / 2, 1.35, 3.6)] : [], at: 6.4, wins: i % 6 === 3 ? [win(L / 2, 0.9, 7, 8.6)] : [], inn: 'inner', dado: 'verde' }); }
  disc(B.floor, UP, 0, CZ, R + 1.5, 0.1); ctx.solid(-9, 9, CZ - 9, CZ + 9, 0.1);
  const arc = (r, y, top) => { const p = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * top; p.push([r * Math.cos(a), y + r * Math.sin(a)]); } return p; };
  turn(B.fine, [[R + 0.1, 10.2], [R - 0.35, 10.5], [R - 0.35, 10.9], [R + 0.1, 11]], { n: 48, z: CZ, inside: true }); turn(B.coffer, arc(R + 0.1, 11, 1.37), { n: 48, z: CZ, inside: true });
  turn(B.brick, [[R + t, 10.9], [R + t, 13], [R + t - 0.8, 13], [R + t - 0.8, 15], [R + 0.1, 15.2]], { n: 48, z: CZ }); turn(B.lead ?? B.roof, arc(R + 1.1, 11, 1.38).filter((q) => q[1] > 14.6), { n: 48, z: CZ }); turn(B.fine, [[2.65, 24.6], [2.95, 24.6], [2.95, 25], [2.45, 25], [2.45, 23.1]], { n: 24, z: CZ });
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; figure(ctx, Math.sin(a) * (R - 1.4), CZ + Math.cos(a) * (R - 1.4), a + Math.PI, ['venus', 'hercules', 'apollo', 'matron', 'mercury', 'castor', 'orator', 'minerva'][i], i % 3 === 1); }
  basin(ctx, 0, CZ, 1.3);
  // north: the way in, a passage lined with columns behind a porch
  floor(ctx, 'mosaic', -8, 8, CZ + R, 44); for (const s of both) { wall(ctx, [s * 8, CZ + R + 0.6], [s * 8, 44], [0, 30], 9.5, { at: 5.6, wins: [6, 13, 20].map((u) => win(u, 0.9, 6, 7)), inn: 'painted', dado: 'giallo' }); for (const z of [24, 30, 36, 42]) ctx.column(s * 5.2, 0.08, z, 6.6, 0.74, 4, true); box(B.fine, s * 5.2 - 0.5, s * 5.2 + 0.5, 6.7, 7.6, CZ + R + 1.6, 43, { bottom: true }); }
  level(B.coffer, DOWN, -8, 8, CZ + R + 1, 44, 8.6); lid(ctx, -8, 8, CZ + R + 1.4, 44, 9.5, 2.2);
  wall(ctx, [-8, 44], [8, 44], [0, 30], 9.5, { doors: [door(8, 2, 4)], inn: 'painted' }); box(B.travertine, -8, 8, -0.5, 0.08, 44, 50); ctx.solid(-8, 8, 44, 50, 0.08);
  for (const x of [-6.6, -2.8, 2.8, 6.6]) ctx.column(x, 0.08, 49, 7.2, 0.8, 0, true); box(B.fine, -7.4, 7.4, 7.28, 8.2, 44, 49.8, { bottom: true }); gable(B.roof, B.fine, -7.4, 7.4, 8.2, 44, 49.8, { rise: 2, over: 0.4 });
  for (const s of both) figure(ctx, s * 10.4, 48.6, 0, s < 0 ? 'castor' : 'hercules', true);
  // west: the long exercise court. East: the cold hall, the hot hall and the changing rooms
  const w0 = -W, w1 = -15.4, y0 = -14, r = [[w0, y0], [w1, y0], [w1, ZN], [w0, ZN]], rc = [-32, 20];
  wall(ctx, r[0], r[1], rc, 9, { inn: 'painted' }); wall(ctx, r[1], r[2], rc, 9, { doors: [door(19, 1.6)], inn: 'painted' }); wall(ctx, r[3], r[2], rc, 9, { doors: [door(17, 1.8)], inn: 'painted' }); wall(ctx, r[0], r[3], rc, 9, { inn: 'painted' });
  peristyle(ctx, w0 + 1.2, w1 - 1.2, y0 + 1.2, ZN - 1.2, { m: 5, colH: 5.6, tints: [5], pitch: 3.6 });
  { const x0 = 15.4, x1 = W, z0 = -8, z1 = 30, c = [32, 10], H = 14; // the cold hall
    wall(ctx, [x0, z0], [x0, z1], c, H, { doors: [door(13, 1.6)], at: 8, wins: [26, 33].map((u) => win(u, 1.2, 8.6, 10.4)), inn: 'inner', dado: 'verde' }); wall(ctx, [x1, z0], [x1, z1], c, H, { at: 6, wins: [7, 15, 23, 31].map((u) => win(u, 1.5, 6.6, 10)), inn: 'inner', dado: 'verde' });
    wall(ctx, [x0, z1], [x1, z1], c, H, { doors: [door(17, 1.6)], inn: 'inner', dado: 'verde' }); wall(ctx, [x0, z0], [x1, z0], c, H, { doors: [door(17, 1.6)], inn: 'inner', dado: 'verde' });
    floor(ctx, 'squares', x0, x1, z0, z1); level(B.coffer, DOWN, x0, x1, z0, z1, 12.6); lid(ctx, x0, x1, z0, z1, H, 3.6); pool(ctx, 26, 42, 2, 22, 0.75);
    for (const x of [22.6, 45]) for (const z of [-2, 5, 12, 19, 26]) ctx.column(x, 0.08, z, 11, 1.15, 3, true); for (const x of [22.6, 45]) box(B.fine, x - 0.65, x + 0.65, 11.1, 12.6, z0 + 1, z1 - 1, { bottom: true }); }
  { const x0 = 15.4, x1 = W, z0 = ZN - 26, z1 = ZN, c = [32, 44], H = 8.5; // the changing rooms
    wall(ctx, [x0, z0], [x0, z1], c, H, { at: 4.6, wins: [6, 13, 20].map((u) => win(u, 0.8, 5.2, 6)), inn: 'painted' }); wall(ctx, [x1, z0], [x1, z1], c, H, { at: 4.6, wins: [6, 13, 20].map((u) => win(u, 0.8, 5.2, 6)), inn: 'painted' }); wall(ctx, [x0, z1], [x1, z1], c, H, { doors: [door(17, 1.8)], inn: 'painted' });
    lining(ctx, 'painted', [x0 + 1.2, 30], [x1 - 1.2, 30], [32, 10], 7.6, [door(15.8, 1.6)]);
    floor(ctx, 'mosaic', x0, x1, z0 - 1, z1); level(B.wood, DOWN, x0, x1, z0, z1, 7.6); lid(ctx, x0, x1, z0, z1, H, 3); for (const x of [x0 + 1.2, x1 - 1.8]) { box(B.fine, x, x + 0.6, 0, 0.5, z0 + 3, z1 - 3); ctx.solid(x, x + 0.6, z0 + 3, z1 - 3, 0.5); } for (const x of [27, 38]) for (const z of [38, 49]) ctx.column(x, 0.08, z, 7.5, 0.8, 5, false); }
  { const x0 = 15.4, x1 = W, z0 = -40, z1 = -8, c = [32, -24], H = 13, ap = 7; // the hot hall, its apse to the south
    lining(ctx, 'giallo', [x0, z1], [x1, z1], [32, 10], 12.4, [door(17, 1.6)]);
    wall(ctx, [x0, z0], [x0, z1], c, H, { at: 5, wins: [8, 16, 24].map((u) => win(u, 1.3, 5.6, 8.4)), inn: 'giallo', dado: 'porfido' }); wall(ctx, [x1, z0], [x1, z1], c, H, { at: 5, wins: [8, 16, 24].map((u) => win(u, 1.6, 5.6, 8.8)), inn: 'giallo', dado: 'porfido' });
    wall(ctx, [x0, z0], [x1, z0], c, H, { doors: [{ u0: 16.8 - ap, u1: 16.8 + ap, v0: 0, v1: 5.4, rise: 5 }], inn: 'giallo' }); floor(ctx, 'cubes', x0, x1, z0, z1); vault(B.coffer, x0, x1, z0, z1, 7.4, 4.8, false); lid(ctx, x0, x1, z0, z1, H, 3.4);
    const k = 7, p = (rr, i) => { const a = Math.PI + (Math.PI * i) / k; return [32.2 + Math.cos(a) * rr, z0 + Math.sin(a) * rr]; }; for (let i = 0; i < k; i++) { const a = p(ap + 1.2, i), b = p(ap + 1.2, i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [32.2, z0], 6.4, { at: 2.4, wins: [win(L / 2, 0.8, 2.8, 4.6)], t: 1, inn: 'giallo' }); }
    for (const [buf, rr, ins] of [[B.inner, ap + 0.2, true], [B.lead ?? B.roof, ap + 1.2, false]]) turn(buf, arc(rr, 6.3, Math.PI / 2), { n: 20, f0: Math.PI / 2, f1: 1.5 * Math.PI, inside: ins, x: 32.2, z: z0 });
    disc(B.floor, UP, 32.2, z0, ap + 0.2, 0.075); ctx.solid(27.5, 37, z0 - 4.6, z0, 0.08); basin(ctx, 32.2, z0 - 1.2, 1.1); pool(ctx, 41.5, 47.4, -36, -12, 0.9); }
  // south: a garden court with plane trees and a pool, and the old sweating room in its corner
  wall(ctx, [w0, ZS], [15.4, ZS], [0, 0], 5, { doors: [door(49, 1.8, 2.8)], inn: 'painted' }); wall(ctx, [w0, ZS], [w0, y0], [0, 0], 5, { inn: 'painted' }); pool(ctx, -7, 7, -42, -20, 0.6);
  sweatRoom(ctx, -35, -36, 8.5, 0, 9); ctx.custom(60, (x, z) => (Math.hypot(x + 35, z + 36) < 8.6 ? 9 : -Infinity));
  for (const [x, z] of [[-12, -16], [-13, -30], [-13, -46], [11, -20], [11, -34], [11, -48], [-20, -52]]) ctx.plants.push(['oak', ...ctx.toWorld(x, 0, z), 0.8]);
}

// The Baths of Titus, opened with the Colosseum in 80 and set on the hill above it. The plan is Palladio's: the
// cold hall with an apse, between exercise courts and changing rooms; a small warm room; then two hot halls side by
// side, a passage between them, looking south over a walled garden terrace. From its front a broad stair came down
// eighteen metres to the square of the Colosseum, and met a portico of brick piers of which the stumps are still
// there. Heights, surfaces indoors, the planting and the porticoes of the terrace are restored.
export function titusbaths(ctx) {
  const B = ctx.bufs, W = 52.5, N = -58, M = -32, S = -4, HF = 19, H = 9, X = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);
  // the cold hall: three bays, plunge pools behind columns in the corners, an apse to the north
  const ap = 6;
  wall(ctx, [-17, N], [17, N], [0, -45], HF, { doors: [{ u0: 17 - ap, u1: 17 + ap, v0: 0, v1: 6.4, rise: ap - 0.6 }], at: 13.4, wins: [6, 17, 28].map((u) => win(u, 2, 14, 15.4)), inn: 'inner' });
  wall(ctx, [-17, M], [17, M], [0, -45], HF, { doors: [door(17, 2, 4.4)], at: 13.4, wins: [6, 17, 28].map((u) => win(u, 2, 14, 15.4)), inn: 'inner', dado: 'pavon' });
  for (const s of both) wall(ctx, [s * 17, N], [s * 17, M], [0, -45], HF, { doors: [door(13, 1.8, 3.8)], at: 13, wins: [win(13, 3, 13.4, 14.4)], inn: 'inner', dado: 'pavon' });
  floor(ctx, 'floor', -17, 17, N, M); vault(B.coffer, -16, 16, N + 1, M - 1, 12.4, 5, true); lid(ctx, -17, 17, N, M, HF, 3.6);
  for (const s of both) for (const [z, e] of [[N + 6.6, -1], [M - 6.6, 1]]) {
    const zs = [z, z + e * 5.2].sort((a, b) => a - b); pool(ctx, ...X(s, 10, 15.6), ...zs, 0.7); ctx.column(s * 9.2, 0.08, z - e * 0.9, 10.2, 1.1, 2, true); box(B.fine, ...X(s, 8.3, 16), 10.3, 12.4, z - e * 0.9 - 0.7, z - e * 0.9 + 0.7, { bottom: true });
  }
  apse(ctx, 0, N, ap, 'pavon', 9); basin(ctx, 0, N - 0.6, 1.1);
  // the exercise courts and, beyond them, the changing rooms
  for (const s of both) {
    const c = [s * 26, -45], d = [s * 44, -45];
    wall(ctx, [s * 17, N], [s * 35, N], c, H, { inn: 'painted' }); wall(ctx, [s * 17, M], [s * 35, M], c, H, { doors: [door(9, 1.6)], out: 'stucco', inn: 'painted' });
    wall(ctx, [s * 35, N], [s * 35, M], c, H, { doors: [door(13, 1.6)], out: 'painted', inn: 'painted' }); lining(ctx, 'painted', [s * 17, N], [s * 17, M], [0, -45], H, [door(13, 1.8, 3.8)]);
    peristyle(ctx, ...X(s, 17.1, 33.8), N + 1.2, M - 1.2, { m: 3.6, colH: 5.2, tints: [s > 0 ? 1 : 5], pitch: 3.2 });
    wall(ctx, [s * 35, N], [s * W, N], d, H, { inn: 'stucco', dado: 'giallo' }); wall(ctx, [s * W, N], [s * W, M], d, H, { at: 5.4, wins: [5, 13, 21].map((u) => win(u, 1.2, 5.8, 6.6)), inn: 'painted', dado: 'giallo' });
    wall(ctx, [s * 35, M], [s * W, M], d, H, { doors: [door(9, 1.6)], out: 'stucco', inn: 'painted', dado: 'giallo' });
    floor(ctx, 'mosaic', ...X(s, 35, W), N, M); level(B.wood, DOWN, ...X(s, 35, W), N, M, 8); lid(ctx, ...X(s, 35, W), N, M, H, 2.8);
    for (const [z, e] of [[N + 1.2, 1], [M - 1.2, -1]]) for (const [a, b] of [[36, 41.6], [46.4, 51]]) { const zs = [z, z + e * 0.6].sort((p, q) => p - q); box(B.fine, ...X(s, a, b), 0, 0.5, ...zs); ctx.solid(...X(s, a, b), ...zs, 0.5); for (const y of [1.5, 2.1]) box(B.wood, ...X(s, a, b), y, y + 0.06, ...zs, { bottom: true }); }
    figure(ctx, s * 49.6, -45, -s * Math.PI / 2, s > 0 ? 'hercules' : 'castor', true);
    // two halls for talk and reading, painted as Famulus painted Nero's house next door
    for (const [a, b, r, dd] of [[20, 36, 'apollo', 'pavon'], [36, W, 'orator', 'verde']]) {
      const m = (a + b) / 2, k = [s * m, -18], w = b - a;
      wall(ctx, [s * a, S], [s * b, S], k, H, { doors: [door(w / 2, 1.7)], at: 5.6, wins: [3, w - 3].map((u) => win(u, 1.1, 6, 6.8)), inn: 'painted', dado: dd });
      if (b === W) wall(ctx, [s * b, M], [s * b, S], k, H, { at: 5.4, wins: [6, 14, 22].map((u) => win(u, 1.2, 5.8, 6.6)), inn: 'painted', dado: dd }); else wall(ctx, [s * b, M], [s * b, S], k, H, { doors: [door(14, 1.5)], out: 'painted', inn: 'painted', dado: dd });
      lining(ctx, 'painted', [s * a, M], [s * b, M], [s * m, -45], 8, [door(a === 20 ? 6 : 8, 1.6)].map((o) => (a === 20 ? { ...o, u0: 4.4, u1: 7.6 } : { ...o, u0: 6.4, u1: 9.6 })));
      floor(ctx, a === 20 ? 'cubes' : 'mosaic', ...X(s, a, b), M, S); level(B.coffer, DOWN, ...X(s, a, b), M, S, 8); lid(ctx, ...X(s, a, b), M, S, H, 2.6);
      for (const z of [-26, -10]) for (const e of both) { const x = s * m + e * (w / 2 - 2); B.fresco.quad([x - 1, 2.6, z], [x + 1, 2.6, z], [x + 1, 4.8, z], [x - 1, 4.8, z]); }
      figure(ctx, s * m, -18, 0, r); 
    }
  }
  // the warm room, with the furnaces and stairs closed off either side
  wall(ctx, [-8, -20], [8, -20], [0, -26], 12, { doors: [door(8, 1.7, 3.6)], out: 'giallo', inn: 'giallo', dado: 'porfido' }); lining(ctx, 'giallo', [-8, M], [8, M], [0, -45], 11.6, [door(8, 2, 4.4)]);
  floor(ctx, 'cubes', -8, 8, M, -20); vault(B.stucco, -8, 8, M, -20, 7, 3.6, false); lid(ctx, -8, 8, M, -20, 12, 1.8);
  for (const s of both) {
    wall(ctx, [s * 8, M], [s * 8, -20], [0, -26], 12, { inn: 'giallo', dado: 'porfido' }); basin(ctx, s * 5, -26, 0.7);
    ctx.solid(...X(s, 8, 20), M, -25, 11); ctx.solid(...X(s, 8, 8.2), -25, -20, 11); ctx.solid(...X(s, 15.8, 20), -25, -20, 11); level(B.roof, UP, ...X(s, 8, 20), M, -20, 11); for (const [a, b, d] of [[[s * 17, M], [s * 20, M], [s * 18, -20]], [[s * 20, M], [s * 20, S], [s * 12, -20]]]) { const F = frame(a, b, 0, d); panel(B.brick, F, 0, F.L, H, 11); }
    // the hot halls: a pool, an apse with a basin, tall windows to the sun
    const x0 = 3.4, x1 = 20, c = [s * 12, -9], Z = 2, HH = 15, r = 3.2, um = 12 - x0;
    wall(ctx, [s * x0, -20], [s * x1, -20], c, HH, { doors: [{ u0: um - r, u1: um + r, v0: 0, v1: 4.4, rise: r }], inn: 'giallo' }); apse(ctx, s * 12, -20, r, 'giallo', 5.6, false);
    wall(ctx, [s * x0, Z], [s * x1, Z], c, HH, { doors: [], at: 1, wins: [3.4, 8.3, 13.2].map((u) => win(u, 1.6, 1.6, 8.6)), inn: 'giallo' });
    wall(ctx, [s * x0, -20], [s * x0, Z], c, HH, { doors: [door(14, 1.3, 2.8)], out: 'giallo', inn: 'giallo', dado: 'porfido' }); wall(ctx, [s * x1, -20], [s * x1, Z], c, HH, { doors: [door(8, 1.4, 3)], inn: 'giallo', dado: 'porfido', at: 9.6, wins: [win(6, 1.4, 10, 11), win(16, 1.4, 10, 11)] });
    lining(ctx, 'painted', [s * x1, M], [s * x1, S], c, 8, [door(20, 1.4, 3)]);
    floor(ctx, 'floor', ...X(s, x0, x1), -20, Z); vault(B.coffer, ...X(s, x0, x1), -20, Z, 8.8, 4.6, false); lid(ctx, ...X(s, x0, x1), -20, Z, HH, 3); pool(ctx, ...X(s, 7, 17), -4.6, 0.4, 0.8); basin(ctx, s * 12, -20.4, 0.8);
  }
  // the passage between them, out to the terrace
  floor(ctx, 'mosaic', -3.4, 3.4, -20, 2); wall(ctx, [-3.4, 2], [3.4, 2], [0, -8], 10, { doors: [door(3.4, 1.6, 3.4)], inn: 'giallo' }); vault(B.stucco, -3.4, 3.4, -20, 2, 5.4, 2.6, false); lid(ctx, -3.4, 3.4, -20, 2, 10, 1);
  box(B.travertine, -5, 5, -0.4, 0.08, 2, 5); for (const s of both) { ctx.column(s * 4, 0.08, 4.3, 5.6, 0.62, 3, true); } box(B.fine, -4.8, 4.8, 5.68, 6.5, 2, 4.9, { bottom: true }); gable(B.roof, B.fine, -4.8, 4.8, 6.5, 2, 4.9, { rise: 1.4, over: 0.3 });

  // the terrace: a garden with porticoes down two sides, a pool on the axis and a balustrade over the valley
  const E = 60, walk = (a, b, c, d) => floor(ctx, 'paving', a, b, c, d, 0.05);
  for (const s of both) {
    wall(ctx, [s * W, S], [s * W, E], [0, 28], 6.4, { doors: s < 0 ? [door(26.1, 1.6, 2.8)] : [], inn: 'painted', t: 1 });
    for (let i = 0; i <= 14; i++) ctx.column(s * 46.6, 0.15, -1 + i * 4.2, 4.6, 0.52, 0, false);
    box(B.fine, ...X(s, 46.2, 47), 4.75, 5.4, S, E - 1, { bottom: true }); const [p, q0] = [s * 45.8, s * (W - 1)]; facing(B.roof, UP, [p, 5.4, S], [p, 5.4, E - 0.8], [q0, 6.4, E - 0.8], [q0, 6.4, S]); facing(B.wood, DOWN, [p, 5.35, S], [p, 5.35, E - 0.8], [q0, 6.3, E - 0.8], [q0, 6.3, S]);
    floor(ctx, 'mosaic', ...X(s, 45.8, W - 1), S, E - 1, 0.15); walk(...X(s, 20, 45.8), S, 1); walk(...X(s, 3, 45.8), 50, E); walk(...X(s, 3, 20), 2, 5);
    for (const z of [12, 26, 40]) for (const x of [16, 27, 38]) ctx.plants.push([x === 27 ? 'cypress' : 'oak', ...ctx.toWorld(s * x, 0, z), x === 27 ? 0.8 : 0.7]);
    for (const [z, r] of [[9, 'venus'], [24, 'captain'], [40, 'mercury']]) figure(ctx, s * 5.2, z, -s * Math.PI / 2, r, z === 24);
    box(B.travertine, ...X(s, 10, W), -3, 1, E, E + 0.6); box(B.travertine, ...X(s, 9.9, W), 1, 1.14, E - 0.1, E + 0.7, { bottom: true }); ctx.solid(...X(s, 10, W), E, E + 0.6, 1.14); figure(ctx, s * 12, 56.4, 0, s > 0 ? 'hercules' : 'apollo', true);
  }
  walk(-3, 3, 5, E); pool(ctx, -2.4, 2.4, 14, 36, 0.5);
  // the great stair, in two flights
  const D = 18, HS = 10, runs = [[E + 1, 0, 76, -8.4], [79, -8.4, 95, -D]];
  box(B.travertine, -HS, HS, -4, 0.06, E - 2, E + 1); ctx.solid(-HS, HS, E - 2, E + 1, 0.06); B.travertine.quad([-HS, -8.4, 79], [HS, -8.4, 79], [HS, -8.4, 76], [-HS, -8.4, 76]); ctx.solid(-HS, HS, 76, 79, -8.4);
  for (const [z0, y0, z1, y1] of runs) {
    const n = Math.round((y0 - y1) / 0.3), dz = (z1 - z0) / n, dy = (y0 - y1) / n; ctx.solid(-HS, HS, z0, z1, y0, y1);
    for (let i = 0; i < n; i++) { const z = z0 + i * dz, y = y0 - (i + 1) * dy; B.travertine.quad([-HS, y, z], [HS, y, z], [HS, y + dy, z], [-HS, y + dy, z]); B.travertine.quad([-HS, y, z + dz], [HS, y, z + dz], [HS, y, z], [-HS, y, z]); }
  }
  // its side walls, high enough to hold back the hill
  const flight = (z) => (z < E + 1 ? 0 : z < 76 ? (-8.4 * (z - E - 1)) / (75 - E) : z < 79 ? -8.4 : Math.max(-D, -8.4 - (9.6 * (z - 79)) / 16));
  for (const s of both) for (let z = E; z < 95; z += 2.5) {
    let g = -D; for (const x of [12, 14, 16]) for (const e of [0, 2.5]) { const w = ctx.toWorld(s * x, 0, z + e); g = Math.max(g, ctx.terrain.h(w[0], w[2]) - ctx.gy); }
    const h = Math.max(flight(z) + 1.1, g + 0.5), b = X(s, HS, HS + 1.6); box(B.ashlar, ...b, -D - 1, h, z, z + 2.5); box(B.travertine, ...X(s, HS - 0.12, HS + 1.72), h, h + 0.22, z, z + 2.5, { bottom: true }); ctx.solid(...b, z, z + 2.5, h + 0.2);
  }
  // the portico at its foot
  { const y = -D, a = -45, b = -11.8, L = b - a, n = 7; ctx.lower(y, () => {
    wall(ctx, [a, 99], [b, 99], [-28, 95], 7.4, { doors: Array.from({ length: n }, (_, i) => door(((i + 0.5) * L) / n, 1.55, 3.7)), inn: 'stucco', t: 1.1 }); wall(ctx, [a, 91], [b, 91], [-28, 95], 7.4, { inn: 'painted', t: 0.6 });
    for (let i = 0; i <= n; i++) ctx.column(a + (i * L) / n + (i ? i === n ? -0.5 : 0 : 0.5), 0, 99.1, 6.6, 0.75, 0, false);
    floor(ctx, 'paving', a, b, 91, 99, 0.06); level(B.stucco, DOWN, a, b, 91, 99, 6.6); level(B.travertine, UP, a, b, 91, 99, 7.4); });
  }
}
// An apse on the north side of a hall whose wall runs along z: `r` clear, its wall `h` high under a half dome.
export function apse(ctx, x, z, r, inn, h, dome = true, lit = null) { // `lit`: [split, half width, foot, spring] of a window in each face
  const B = ctx.bufs, n = r > 7 ? 11 : 7, t = 0.8, p = (i) => { const a = Math.PI + (Math.PI * i) / n; return [x + Math.cos(a) * (r + t), z + Math.sin(a) * (r + t)]; };
  for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); wall(ctx, a, b, [x, z], h, { t, inn, trim: dome, ...(lit ? { at: lit[0], wins: [win(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, ...lit.slice(1))] } : {}) }); }
  for (const [buf, q, ins] of [[B.inner, r + 0.1, true], ...(dome ? [[B.lead ?? B.roof, r + t, false]] : [])]) { const l = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; l.push([q * Math.cos(a), h - 0.1 + q * 0.94 * Math.sin(a)]); } turn(buf, l, { n: 20, f0: Math.PI / 2, f1: 1.5 * Math.PI, inside: ins, x, z }); }
  disc(B.floor, UP, x, z, r + 0.1, 0.075, true); level(B.floor, UP, x - r, x + r, z, z + 1.3, 0.075); ctx.solid(x - r * 0.7, x + r * 0.7, z - r * 0.7, z, 0.08); ctx.solid(x - r * 0.94, x + r * 0.94, z - r * 0.3, z + 1.2, 0.08);
}
