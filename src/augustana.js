import { box, gable } from './geobuf.js';
import { frame, fbox, bayRun } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { wall, lining, floor, level, vault, pool, peristyle, lid, figure, door, win } from './thermae.js';

// The Domus Augustana, the emperor's own part of Domitian's palace. Two courts lie one behind the other on the
// hilltop: a garden, then a great pool with a little temple, perhaps of Minerva, on an island reached by a bridge.
// South of them the hill was cut away for a third court ten metres lower, with a portico of two storeys, a fountain
// of four shields of the Amazons, and two eight-sided halls. A curving gallery closed the south end, over the
// Circus. The order of the rooms is known; heights, columns, colours, planting and furniture are restored, the
// curving gallery is set at the upper level, and rooms not modelled are shown as closed ranges.
//
// +x points west, to the state rooms; +z north, to the Forum; y = 0 is the hilltop, LOW the lower court.

const W = 34, IN = 27, GN = 75, FN = 93, WAY = [-8.6, 30.4], H = 18, HR = 12, LOW = -10, both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];
const PX = 20, PN = -27, PS = -63, HX = 14, HN = -33, HS = -57; // back walls of the lower portico, and its open middle
const X = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

// Pieces shared by both wings of the palace: roofs, closed ranges with their faces, and couches.
export function palaceKit(ctx) {
  const B = ctx.bufs;
  const roof = (x0, x1, z0, z1, h, rise, alongX) => gable(B.roof, B.imperial, x0 - 0.35, x1 + 0.35, h, z0 - 0.35, z1 + 0.35, { rise, alongX });
  // one face of a closed range: dressed stone below and windows above outside, painted under the porticoes
  function face(A, Bp, ref, h, inside) {
    const up = { mat: 'imperial', kind: 'window', ww: 1.3, wh: 2.5, sill: 1.56, depth: 0.3, pilW: 0.7 }, F = frame(A, Bp, 0, ref), off = (P) => [P[0] + (F.P(0, 0, 0.35)[0] - A[0]), P[1] + (F.P(0, 0, 0.35)[2] - A[1])];
    if (inside) { lining(ctx, 'painted', A, Bp, ref, 9.2); fbox(B.giallo, F, 0, F.L, 0, 1.5, 0, 0.09); fbox(B.fine, F, 0, F.L, 1.5, 1.66, 0, 0.14); const n = Math.max(1, Math.round(F.L / 7)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * F.L) / n; if (i % 2) { fbox(B.fine, F, u - 1.5, u + 1.5, 2.3, 4.9, 0, 0.06); fbox(B.fresco, F, u - 1.38, u + 1.38, 2.42, 4.78, 0, 0.09); } else { fbox(B.fine, F, u - 1, u + 1, 0, 3.3, 0, 0.15); fbox(B.door, F, u - 0.8, u + 0.8, 0.12, 3.05, 0, 0.19); fbox(B.fine, F, u - 1.2, u + 1.2, 3.3, 3.55, 0, 0.3); } } }
    for (let y = inside ? 9.2 : 0, k = 0; y < h - 1; k++) { const y1 = inside ? (h > 13 && !k ? 13.6 : h) : y + 6; bayRun(ctx, off(A), off(Bp), y, Math.min(y1, h), ref, 4.6, inside ? { ...up, wh: Math.min(1.9, (y1 - y) * 0.5), sill: 0.9 } : y ? up : { mat: 'ashlar', kind: 'blank', pilW: 0.8 }); y = y1; }
  }
  function range(x0, x1, z0, z1, h, faces) { // faces: letters for the sides that show, capitals under a portico
    box(B.imperial, x0, x1, 0, h, z0, z1, { top: false }); ctx.solid(x0, x1, z0, z1, h); const c = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const f of faces) { const k = f.toLowerCase(), i = f !== k; const [a, b] = { n: [[x0, z1], [x1, z1]], s: [[x0, z0], [x1, z0]], w: [[x1, z0], [x1, z1]], e: [[x0, z0], [x0, z1]] }[k]; face(a, b, c, h, i); }
  }
  function couch(x, z, y = 0.15) { // a couch with bolsters, and a low table
    if (y !== 0.15) { ctx.lower(y - 0.15, () => couch(x, z)); return; }
    for (const a of both) for (const b of both) box(B.cast, x + a * 0.9 - 0.06, x + a * 0.9 + 0.06, 0.15, 0.6, z + b * 0.35 - 0.06, z + b * 0.35 + 0.06);
    box(B.wood, x - 1.05, x + 1.05, 0.55, 0.68, z - 0.45, z + 0.45, { bottom: true }); box(B.porfido, x - 1, x + 1, 0.68, 0.84, z - 0.42, z + 0.42); for (const a of both) box(B.porfido, x + a * 0.85 - 0.14, x + a * 0.85 + 0.14, 0.84, 1.08, z - 0.4, z + 0.4);
    ctx.solid(x - 1.05, x + 1.05, z - 0.45, z + 0.45, 0.85); box(B.cast, x - 0.05, x + 0.05, 0.15, 0.7, z + 1.1, z + 1.2); box(B.fine, x - 0.45, x + 0.45, 0.7, 0.76, z + 0.8, z + 1.5, { bottom: true }); ctx.solid(x - 0.45, x + 0.45, z + 0.8, z + 1.5, 0.76);
  }
  return { roof, face, range, couch };
}

export function augustana(ctx, { temple, porch }) {
  const B = ctx.bufs, slab = (a, b, c, d) => { floor(ctx, 'paving', a, b, c, d, 0.15); };
  const { roof, face, range, couch } = palaceKit(ctx);
  ctx.push(0, -9, 0); // the pool court, not the middle of the house, is z = 0 below
  ctx.lower(LOW, lowerCourt); stair();
  ctx.upstairs(() => { ranges(); entrance(); garden(); passage(); lake(); southRooms(); gallery(); exedra(); });
  ctx.pop();

  function ranges() {
    range(-W, -7, GN, FN, H, 'nes'); range(7, W, GN, FN, H, 'nws'); roof(-W, W, GN, FN, H, 3.2, true);
    for (const s of both) for (const x of [[-IN, -7], [7, IN]]) if (x[0] * s > 0) lining(ctx, 'painted', [x[0], GN - 0.1], [x[1], GN - 0.1], [0, 88], 8.8);
    // the long sides, with a way through on the east to the walk beside the sunken garden, and on the west to the state rooms
    for (const s of both) { const c = WAY[s > 0 ? 1 : 0], f = s > 0 ? 'wE' : 'eW'; range(...X(s, IN, W), PN, c - 2, H, f); range(...X(s, IN, W), c + 2, GN, H, f); }
    for (const s of both) { roof(...X(s, IN, W), PN, GN, H, 2, false); range(...X(s, 25, W), PS, PN, H, s > 0 ? 'w' : 'e'); range(...X(s, 30, W), -75, PS, H, (s > 0 ? 'wse' : 'esw')); roof(...X(s, 25, W), -75, PN, H, 3.4, false); }
    for (const s of both) range(...X(s, 5, IN), 17, 27, HR, 'NS'); roof(-IN, IN, 17, 27, HR, 2, true);
  }
  function passage() {
    for (const s of both) {
      const m = WAY[s > 0 ? 1 : 0], z0 = m - 2, z1 = m + 2, c = [(s * (IN + W)) / 2, m]; wall(ctx, [s * W, z0], [s * W, z1], c, H, { doors: [door(2, 1.2, 2.8)], out: 'imperial', inn: 'painted', trim: false }); wall(ctx, [s * IN, z0], [s * IN, z1], c, H, { doors: [door(2, 1.2, 2.8)], out: 'painted', inn: 'painted', t: 0.8, trim: false });
      for (const z of [z0 + 0.05, z1 - 0.05]) { const F = frame([s * W, z], [s * IN, z], 0, [c[0], z < m ? m - 12 : m + 12]); panel(B.painted, F, 0, F.L, 0, 5.6); fbox(B.giallo, F, 0, F.L, 0, 1.4, 0, 0.04); }
      level(B.coffer, DOWN, ...X(s, IN, W), z0, z1, 5.5); floor(ctx, 'mosaic', ...X(s, IN, W + 0.6), z0, z1, 0.12);
    }
    // and from the garden court to the pool
    for (const [z, r] of [[27, 22], [17, 22]]) wall(ctx, [-5, z], [5, z], [0, r], HR, { doors: [door(5, 2.6, 4.2)], out: 'painted', inn: 'painted', t: 0.8, trim: false });
    for (const s of both) { const F = frame([s * 5, 17], [s * 5, 27], 0, [s * 9, 22]); panel(B.painted, F, 0, 10, 0, 7); fbox(B.pavon, F, 0, 10, 0, 1.8, 0, 0.05); fbox(B.fine, F, 0, 10, 1.8, 1.95, 0, 0.1); }
    vault(B.coffer, -5, 5, 17, 27, 6.4, 3, false); floor(ctx, 'squares', -5, 5, 17, 27, 0.15);
  }
  function entrance() {
    porch(ctx, { x0: -W, x1: W, d: 2 * FN, sh: 6, e: 0.35, st: 0.6 });
    wall(ctx, [-7, FN + 0.35], [7, FN + 0.35], [0, 84], H, { doors: [door(7, 2, 5, 0.01)], out: 'imperial', inn: 'fine', t: 1.2, trim: false }); wall(ctx, [-7, GN - 0.1], [7, GN - 0.1], [0, 84], H, { doors: [door(7, 3.2, 4.6)], out: 'imperial', inn: 'fine', t: 1, trim: false });
    for (const s of both) {
      const F = frame([s * 7, GN], [s * 7, FN], 0, [s * 12, 84]); panel(B.inner, F, 0, 18, 0, 9); fbox(B.verde, F, 0, 18, 0, 2, 0, 0.05); fbox(B.fine, F, 0, 18, 2, 2.2, 0, 0.12); fbox(B.fine, F, 0, 18, 8.5, 9, 0, 0.35);
      for (const z of [78.5, 84, 89.5]) ctx.column(s * 6, 0.15, z, 7.6, 0.8, 3, true); box(B.fine, ...X(s, 5.4, 7), 7.75, 8.5, GN, FN, { bottom: true });
      for (const [z, r] of [[81.2, s > 0 ? 'magistrate' : 'matron'], [86.8, s > 0 ? 'general' : 'woman']]) figure(ctx, s * 6, z, -s * Math.PI / 2, r);
    }
    floor(ctx, 'floor', -7, 7, GN, FN + 0.3, 0.15); vault(B.coffer, -7, 7, GN, FN, 9, 4, false);
  }
  function garden() {
    peristyle(ctx, -IN, IN, 27, GN, { m: 5.5, colH: 6.4, tints: [3, 4], pitch: 4, mid: null });
    // a long bed of water with planting on either side of it
    pool(ctx, -5, 5, 38, 64, 0.5); for (const s of both) {
      figure(ctx, s * 7.6, 51, -s * Math.PI / 2, s > 0 ? 'venus' : 'apollo'); for (const z of [40, 62]) figure(ctx, s * 7.6, z, -s * Math.PI / 2, z > 50 ? 'captain' : 'mercury', true);
      for (const [k, x, z, h] of [['oak', 14.5, 41, 0.42], ['oak', 14.5, 51, 0.45], ['oak', 14.5, 61, 0.42], ['cypress', 18.5, 36.5, 0.5], ['cypress', 18.5, 46, 0.5], ['cypress', 18.5, 56, 0.5], ['cypress', 18.5, 65.5, 0.5]]) ctx.plants.push([k, ...ctx.toWorld(s * x, 0, z), h]);
    }
  }
  function lake() {
    peristyle(ctx, -IN, IN, -17, 17, { m: 5.5, colH: 6.4, tints: [2, 5], pitch: 4.6, mid: 'paving' });
    pool(ctx, -19, 19, -9.4, 9.4, 0.5, false); for (const [a, b, c, d] of [[-19, -7.8, -9.4, 9.4], [-7.8, 7.8, 5.2, 9.4], [-7.8, 7.8, -9.4, -5.2], [7.8, 19, 1.3, 9.4], [7.8, 19, -9.4, -1.3]]) ctx.solid(a, b, c, d, 1.8);
    // the island and its temple, and the bridge from the west end
    const y = 0.95; box(B.fine, -7.6, 7.6, 0.2, y, -5, 5); box(B.fine, -7.8, 7.8, y - 0.16, y, -5.2, 5.2, { bottom: true }); ctx.solid(-7.8, 7.8, -5.2, 5.2, y);
    ctx.push(-1.2, 0, Math.PI / 2); ctx.lower(y, () => temple(ctx, { w: 6, d: 9, podium: 0.9, colH: 4.6, cols: 4, cult: { who: ['minerva'], h: 2.4, floor: 'cubes', panel: 'verde' } })); ctx.pop();
    const x0 = 7.6, x1 = 19, n = 4, F = frame([x0, 1.3], [x1, 1.3], 0, [17, 0]), G = frame([x0, -1.3], [x1, -1.3], 0, [17, 0]), p = F.L / n, ops = Array.from({ length: n }, (_, i) => ({ u0: i * p + 0.4, u1: (i + 1) * p - 0.4, v0: 0.2, v1: 0.36, rise: 0.36 }));
    for (const f of [F, G]) { panel(B.fine, f, 0, F.L, 0.2, y, ops); fbox(B.fine, f, 0, F.L, y, y + 0.5, -0.24, 0); fbox(B.fine, f, 0, F.L, y + 0.5, y + 0.6, -0.3, 0.06); ctx.solidFrame(f, 0, F.L, -0.24, 0, y + 0.95); } for (const o of ops) reveal(B.fine, F, o, 0, -2.6);
    level(B.paving, UP, x0, x1, -1.3, 1.3, y); ctx.solid(x0, x1, -1.3, 1.3, y); for (let i = 0; i < 3; i++) box(B.fine, x1 + i * 0.4, x1 + (i + 1) * 0.4, 0, y - 0.24 * (i + 1), -1.3, 1.3); ctx.push(x1 + 0.6, 0, Math.PI / 2); ctx.solid(-1.3, 1.3, -0.6, 0.6, y, 0.2); ctx.pop();
    for (const s of both) for (const [x, r] of [[-14, 'mercury'], [13.5, s > 0 ? 'hercules' : 'venus']]) { ctx.push(x, s * 6.6, s > 0 ? Math.PI : 0); figure(ctx, 0, 0, 0, r, x < 0); ctx.pop(); } // figures standing in the water
  }
  // Between the pool and the lower court: a half-round hall on the axis, and a room on either side.
  function southRooms() {
    const N = -17, c = [0, -22];
    wall(ctx, [-IN, N], [IN, N], c, HR, { doors: [door(6, 1.6, 3.6), door(21.4, 1.5, 4.4), door(27, 1.9, 4.8), door(32.6, 1.5, 4.4), door(48, 1.6, 3.6)], out: 'painted', inn: 'painted', dado: 'verde', at: 9.4, wins: [5, 14, 27, 40, 49].map((u) => win(u, 1, 9.8, 10.4)), t: 0.8 });
    wall(ctx, [-IN, PN], [IN, PN], c, HR, { doors: [door(10, 1.3, 3), door(27, 1.7, 4), door(44, 1.3, 3)], out: 'painted', inn: 'painted', dado: 'verde', at: 9.4, wins: [5, 14, 27, 40, 49].map((u) => win(u, 1, 9.8, 10.4)), t: 0.8 });
    roof(-IN, IN, PN, N, HR, 2, true); slab(-IN, IN, PN, N);
    const n = 9, R = 8.6, p = (i) => { const a = Math.PI + (Math.PI * i) / n; return [Math.cos(a) * (R + 0.4), N - 0.8 + Math.sin(a) * (R + 0.4)]; };
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [0, N], 8, { t: 0.4, doors: i === 4 ? [door(L / 2, 1.25, 3)] : [], inn: 'giallo', dado: 'pavon', trim: false }); if (i !== 4 && i % 2) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = (R - 1) / (R + 0.4); figure(ctx, m[0] * k, N + (m[1] - N) * k, Math.atan2(-m[0], N - m[1]), ['', 'matron', '', 'orator', '', 'priest', '', 'venus'][i]); } }
    level(B.coffer, DOWN, -9, 9, PN + 0.8, N - 0.8, 7.9); for (let k = 0; k < 9; k++) { const a = (R * k) / 9, h = (q) => Math.sqrt(R * R - q * q); for (const s of both) facing(B.floor, UP, [s * a, 0.17, N], [s * (a + R / 9), 0.17, N], [s * (a + R / 9), 0.17, N - 0.8 - h(a + R / 9 - 0.001)], [s * a, 0.17, N - 0.8 - h(a)]); }
    for (const s of both) {
      wall(ctx, [s * 11, PN], [s * 11, N], [s * 20, -22], 8, { inn: 'verde', t: 0.6, trim: false }); face([s * IN, PN + 0.8], [s * IN, N - 0.8], [s * 40, -22], 9.3, true);
      level(B.squares, UP, ...X(s, 11.6, IN), PN + 0.8, N - 0.8, 0.17); level(B.coffer, DOWN, ...X(s, 11, IN), PN, N, 7.9);
      for (const [z, k] of [[PN + 0.8, 1], [N - 0.8, -1]]) { const F = frame([s * 11.6, z], [s * IN, z], 0, [s * 20, z - k]); for (const u of [2.2, 12.9]) { fbox(B.fine, F, u - 1.3, u + 1.3, 3.1, 6.3, 0, 0.05); fbox(B.fresco, F, u - 1.18, u + 1.18, 3.22, 6.18, 0, 0.08); } }
      figure(ctx, s * 13.4, -22, s * Math.PI / 2, s > 0 ? 'apollo' : 'minerva'); couch(s * 23.6, -24.6); couch(s * 24.4, -20.4);
    }
  }
  // The upper storey of the lower court: a gallery to look down from.
  function gallery() {
    for (const [a, b, c, d] of [[-PX, PX, HN, PN], [-PX, PX, PS, HS], [HX, PX, HS, HN], [-PX, -HX, HS, HN]]) { slab(a, b, c, d); level(B.coffer, DOWN, a, b, c, d, -1.05); }
    const ring = [[-HX, HN], [HX, HN], [HX, HS], [-HX, HS]], e = [];
    for (let i = 0; i < 4; i++) {
      const A = ring[i], Bp = ring[(i + 1) % 4], F = frame(A, Bp, 0, [0, -45], true), n = Math.round(F.L / 4); // out towards the gap
      fbox(B.fine, F, -0.3, F.L + 0.3, -1.6, 0.15, -0.5, 0.3); fbox(B.fine, F, -0.45, F.L + 0.45, -0.1, 0.17, 0.3, 0.5); fbox(B.fine, F, 0, F.L, 0.15, 1.05, -0.13, 0.13); fbox(B.fine, F, -0.2, F.L + 0.2, 1.05, 1.17, -0.2, 0.2); ctx.solidFrame(F, 0, F.L, -0.2, 0.2, 1.3);
      for (let k = 0; k < n; k++) { const q = F.P((k * F.L) / n, 0, 0); box(B.fine, q[0] - 0.32, q[0] + 0.32, 0.15, 1.2, q[2] - 0.32, q[2] + 0.32); ctx.column(q[0], 1.2, q[2], 4.6, 0.5, 4, true); }
      fbox(B.fine, F, -0.3, F.L + 0.3, 5.8, 6.6, -0.35, 0.35); fbox(B.fine, F, -0.6, F.L + 0.6, 6.4, 6.62, -0.5, 0.6);
    }
    const I = [[-HX + 0.6, HN - 0.6], [HX - 0.6, HN - 0.6], [HX - 0.6, HS + 0.6], [-HX + 0.6, HS + 0.6]], O = [[-25, PN], [25, PN], [25, PS], [-25, PS]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(B.roof, UP, [I[i][0], 6.62, I[i][1]], [I[j][0], 6.62, I[j][1]], [O[j][0], 9, O[j][1]], [O[i][0], 9, O[i][1]]); facing(B.wood, DOWN, [I[i][0], 6.5, I[i][1]], [I[j][0], 6.5, I[j][1]], [O[j][0], 8.8, O[j][1]], [O[i][0], 8.8, O[i][1]]); }
    for (const s of both) { wall(ctx, [s * (PX + 0.8), PS], [s * (PX + 0.8), PN], [0, -45], 8.2, { doors: s > 0 ? [door(32.6, 1.2, 2.8)] : [], out: 'stucco', inn: 'painted', dado: 'giallo', t: 0.8, trim: false }); for (const z of [-39, -51]) figure(ctx, s * (PX - 0.9), z, -s * Math.PI / 2, z > -45 ? 'woman' : 'magistrate'); }
  }
  // The south front: an arcaded gallery curving inward between two wings, looking over the Circus.
  function exedra() {
    const R = 57.2, zc = -123.7, n = 13, t0 = Math.asin(30 / R), p = (i, r = R) => { const a = -t0 + (2 * t0 * i) / n; return [Math.sin(a) * r, zc + Math.cos(a) * r]; };
    for (let i = 0; i < n; i++) {
      const a = p(i), b = p(i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]);
      wall(ctx, a, b, [(a[0] + b[0]) / 2, -50], 8.6, { t: 0.9, doors: [door(L / 2, 1.5, 4.4)], out: 'travertine', inn: 'painted' }); const c = p(i, R - 0.25); ctx.column(c[0], 0, c[1], 7.4, 0.7, 0, false);
      facing(B.paving, UP, [a[0], 0.15, a[1]], [b[0], 0.15, b[1]], [b[0], 0.15, PS], [a[0], 0.15, PS]); facing(B.coffer, DOWN, [a[0], 7.8, a[1]], [b[0], 7.8, b[1]], [b[0], 7.8, PS], [a[0], 7.8, PS]); facing(B.roof, UP, [a[0], 8.62, a[1]], [b[0], 8.62, b[1]], [b[0], 10, PS], [a[0], 10, PS]);
      const m = Math.max(a[1], b[1]); ctx.solid(a[0], b[0], Math.min(a[1], b[1]), PS, 0.15);
    }
    box(B.travertine, -30, 30, -2, 0.06, -76, PS, { top: false }); level(B.paving, UP, -30, 30, -76, PS, 0.06); ctx.solid(-30, 30, -76, PS, 0.06); // a paved terrace in the hollow of the curve
    wall(ctx, [-30, PS], [30, PS], [0, -70], 10, { doors: [17, 30, 43].map((u) => door(u, 1.6, 3.6)), out: 'painted', inn: 'painted', dado: 'pavon', t: 0.6, trim: false });
    for (const s of both) { lining(ctx, 'painted', [s * 29.95, -75], [s * 29.95, PS], [s * 40, -70], 7.8); figure(ctx, s * 27.6, -66, -s * Math.PI / 2, s > 0 ? 'general' : 'matron', true); }
  }
  // The lower court, built with y = 0 at its own floor.
  function lowerCourt() {
    const c = [0, -45], h = 9;
    floor(ctx, 'mosaic', -PX, PX, PS, PN, 0.08); level(B.paving, UP, -HX, HX, HS, HN, 0.1);
    wall(ctx, [PX + 0.8, PS], [PX + 0.8, PN], c, h, { doors: [door(7.7, 1.2, 2.8)], out: 'stucco', inn: 'painted', dado: 'pavon', t: 0.8, trim: false }); wall(ctx, [-PX - 0.8, PS], [-PX - 0.8, PN], c, h, { doors: [door(18, 3, 3.4)], out: 'stucco', inn: 'painted', dado: 'pavon', t: 0.8, trim: false });
    wall(ctx, [-PX - 0.8, PN + 0.8], [PX + 0.8, PN + 0.8], c, h, { doors: [door(7.8, 1.5, 3.4), door(20.8, 1.9, 3.8), door(33.8, 1.5, 3.4)], out: 'stucco', inn: 'painted', dado: 'pavon', t: 0.8, trim: false }); wall(ctx, [-PX - 0.8, PS - 0.8], [PX + 0.8, PS - 0.8], c, h, { inn: 'painted', dado: 'pavon', t: 0.8, trim: false });
    for (const [x, r] of [[-12, 'orator'], [-4, 'venus'], [4, 'apollo'], [12, 'priest']]) figure(ctx, x, PS + 1, 0, r);
    for (const [a, b, m] of [[[-HX, HN], [HX, HN], 7], [[-HX, HS], [HX, HS], 7], [[-HX, HN], [-HX, HS], 6], [[HX, HN], [HX, HS], 6]]) for (let i = 0; i <= m; i++) { if (a[0] === b[0] && (i === 0 || i === m)) continue; ctx.column(a[0] + ((b[0] - a[0]) * i) / m, 0.1, a[1] + ((b[1] - a[1]) * i) / m, 8.3, 0.88, i % 2 ? 5 : 2, true); }
    // the fountain of the four shields
    pool(ctx, -10.4, 10.4, -52.6, -37.4, 0.6); const r = 3.3; for (const s of both) { pelta(s * 5, -45 + 0.9, r, 0); pelta(s * 5, -45 - 0.9, r, Math.PI); } figure(ctx, 0, -45, 0, 'venus', true);
    // two eight-sided halls under groined domes, with a square room between them
    for (const s of both) {
      const cx = s * 13, cz = -20.3, ro = 5.9 / Math.cos(Math.PI / 8), P = (i, q = ro) => { const a = Math.PI + ((i - 0.5) * Math.PI) / 4; return [cx + Math.sin(a) * q, cz + Math.cos(a) * q]; };
      for (let i = 0; i < 8; i++) {
        const a = P(i), b = P(i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [cx, cz], 5.8, { t: 0.7, doors: i ? [] : [door(L / 2, 1.5, 3.4)], inn: s > 0 ? 'giallo' : 'verde', dado: 'pavon', trim: false });
        for (let k = 0; k < 4; k++) { const f = (j) => { const t = (j * Math.PI) / 8; return [ro * Math.cos(t), 5.7 + 3 * Math.sin(t)]; }, [q0, y0] = f(k), [q1, y1] = f(k + 1), A = P(i, q0), D = P(i + 1, q0), E = P(i + 1, q1), G = P(i, q1); facing(B.coffer, [cx - (A[0] + D[0]) / 2, -4, cz - (A[1] + D[1]) / 2], [A[0], y0, A[1]], [D[0], y0, D[1]], [E[0], y1, E[1]], [G[0], y1, G[1]]); }
        if (i % 2) { const m = P(i + 0.5, 4.3); figure(ctx, m[0], m[1], Math.atan2(cx - m[0], cz - m[1]), ['mercury', 'matron', 'hercules', 'woman'][(i - 1) / 2]); }
      }
      floor(ctx, 'floor', cx - 6.2, cx + 6.2, PN, cz + 6, 0.1);
      wall(ctx, [s * 6.8, PN + 0.8], [s * 6.8, -15], [0, -20], 8, { t: 0.5, inn: 'fine', dado: 'porfido', trim: false });
    }
    wall(ctx, [-6.8, -15], [6.8, -15], [0, -20], 8, { t: 0.5, inn: 'fine', dado: 'porfido', trim: false }); lining(ctx, 'fine', [-6.8, PN + 0.8], [6.8, PN + 0.8], c, 8, [door(6.8, 1.9, 3.8)]);
    floor(ctx, 'squares', -6.8, 6.8, PN, -15, 0.09); vault(B.coffer, -6.8, 6.8, PN + 0.8, -15, 5.4, 2.9, false); figure(ctx, 0, -17.2, Math.PI, 'minerva'); for (const s of both) ctx.column(s * 3.2, 0.09, -17.2, 5.2, 0.6, 3, true);
    // a fountain room on the east
    { const F = frame([-24.6, -50], [-24.6, -40], 0, [-30, -45]); panel(B.pavon, F, 0, 10, 0, 7.4); for (const z of [-50, -40]) { const G = frame([-24.6, z], [-20.8, z], 0, [-22, z < -45 ? -60 : -30]); panel(B.pavon, G, 0, G.L, 0, 7.4); } ctx.solid(-25.4, -24.6, -51, -39, 8.9); for (const z of [-50.6, -39.4]) ctx.solid(-25, -20.8, z - 0.6, z + 0.6, 8.9);
      level(B.coffer, DOWN, -24.6, -20.8, -50, -40, 7.4); floor(ctx, 'cubes', -24.6, -20, -50, -40, 0.09); pool(ctx, -24.6, -22.2, -49, -41, 0.6); for (const z of [-48, -42]) figure(ctx, -23.6, z, Math.PI / 2, 'woman'); }
  }
  // Two scallops cut from a half circle: the shield of an Amazon, seen from above.
  function pelta(x, z, R, turn) {
    const n = 20, y0 = 0.3, y1 = 0.72, r = R / 2, at = (i) => { const u = -R + (2 * R * i) / n; return [u, Math.sqrt(Math.max(0, r * r - (Math.abs(u) - r) ** 2)), Math.sqrt(Math.max(0, R * R - u * u))]; };
    ctx.push(x, z, turn);
    for (let i = 0; i < n; i++) { const [a, a0, a1] = at(i), [b, b0, b1] = at(i + 1); facing(B.fine, UP, [a, y1, a0], [b, y1, b0], [b, y1, b1], [a, y1, a1]); facing(B.fine, [a + b, 0, a1 + b1], [a, y0, a1], [b, y0, b1], [b, y1, b1], [a, y1, a1]); facing(B.fine, [0, 0, -1], [a, y0, a0], [b, y0, b0], [b, y1, b0], [a, y1, a0]); }
    ctx.pop();
  }
  // The stair on the west, from the gallery down to the court.
  function stair() {
    const x0 = PX + 0.8, x1 = 24.4, z0 = -53.5, z1 = -32.5, n = 40, run = (z1 - z0) / n, rise = (0.15 - LOW - 0.1) / n;
    for (let i = 0; i < n; i++) { const z = z1 - i * run, y = 0.15 - (i + 1) * rise; B.travertine.quad([x0, y, z], [x1, y, z], [x1, y, z - run], [x0, y, z - run]); facing(B.travertine, [0, 0, -1], [x0, y, z], [x1, y, z], [x1, y + rise, z], [x0, y + rise, z]); }
    ctx.solid(x0, x1, z0, z1, LOW + 0.1, 0.15); level(B.paving, UP, x0 - 0.8, x1, z1, -28, 0.15); ctx.solid(x0 - 0.8, x1, z1, -28, 0.15); level(B.paving, UP, x0 - 0.8, x1, -57, z0, LOW + 0.1); ctx.solid(x0 - 0.8, x1, -57, z0, LOW + 0.1);
    facing(B.painted, [-1, 0, 0], [x1, LOW, -57], [x1, LOW, -28], [x1, 6.6, -28], [x1, 6.6, -57]); facing(B.painted, [0, 0, 1], [x0, LOW, -57], [x1, LOW, -57], [x1, 6.6, -57], [x0, 6.6, -57]); facing(B.painted, [0, 0, -1], [x0, LOW, -28], [x1, LOW, -28], [x1, 6.6, -28], [x0, 6.6, -28]); level(B.stucco, DOWN, x0, x1, -57, -28, 6.6);
    ctx.solid(x1, x1 + 0.7, -57.6, -27.4, H); ctx.solid(x0, x1, -57.6, -57, 6.6); ctx.solid(x0, x1, -28, -27, 6.6);
  }
}
