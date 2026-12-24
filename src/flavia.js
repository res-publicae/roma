import { box, gable, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { wall, lining, floor, level, pool, figure, door, win } from './thermae.js';
import { palaceKit } from './augustana.js';

// The Domus Flavia, the state wing of Domitian's palace, finished in 92 by the architect Rabirius. Three rooms
// face the forecourt on the north: the throne room (Aula Regia) between the so-called Basilica, perhaps the
// emperor's council chamber, and a room probably used by the guard. Behind them lies a colonnaded court with
// a fountain in the shape of an eight-sided maze, and south of that the banqueting hall, the Cenatio Iovis, looking
// through great windows at an oval fountain on either hand. The plan is known; no wall stands to its full height, and
// the upper orders, ceilings, colours, statues and furniture are restored.
//
// +x points west, +z north to the Forum, y = 0 is the hilltop. The Domus Augustana adjoins on the east.

const E = 50, IN = 30, N = 60.35, C = 20, H = 18, HC = 14, HH = 28, CE = 22.5, both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];
const X = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

export function flavia(ctx, { porch }) {
  const B = ctx.bufs, { roof, range, couch } = palaceKit(ctx), basalt = { fine: B.cast, bronze: B.cast, gold: B.gold };
  for (const sg of [1, -1]) porch(ctx, { x0: sg > 0 ? -E : -39, x1: sg > 0 ? E : 39, d: 120, sh: 6, e: 0.35, sg, st: 0.6, axis: true });
  outside(); aula(); basilica(); guardRoom(); court(); diningRooms(); octagon(); passage(); cenatio(); for (const s of both) nymphaeum(s);

  function outside() { // closed ranges at the four corners
    for (const s of both) {
      const o = s > 0 ? 'w' : 'e';
      range(...X(s, 36, E), C, 60, H, o + 'n' + 's'); roof(...X(s, 36, E), C, 60, H, 2.6, false);
      const e = s > 0 ? 39.6 : E; // on the west the palace steps back beside the Temple of Apollo
      range(...X(s, 38, e), -60, -C, H, o + 'ns' + (s > 0 ? 'E' : 'W')); roof(...X(s, 38, e), -60, -C, H, s > 0 ? 0.5 : 2.4, false);
      range(...X(s, 17.2, 38), -60, -56, HC, 'Ns'); roof(...X(s, 17.2, 38), -60, -56, HC, 1, true);
    }
    // marble on the front under the porch: a dado between the doors, a pilaster behind every column, and two statues
    const F = frame([-36, N], [36, N], 0.6, [0, 0]), gaps = [[-26.6, 1.9], [0, 2.8], [26.8, 2]]; let u = 0;
    for (const [x, w] of [...gaps, [36, 0]]) { const e = x - w + 36; fbox(B.pavon, F, u, e, 0.35, 1.9, 0, 0.08); fbox(B.fine, F, u, e, 0, 0.35, 0, 0.16); fbox(B.fine, F, u, e, 1.9, 2.12, 0, 0.16); u = x + w + 36; }
    for (let i = 0; i < 20; i++) { const x = -44 + (88 * i) / 19; if (Math.abs(x) > 35 || gaps.some(([g, w]) => Math.abs(x - g) < w + 0.4)) continue; const v = x + 36; fbox(B.fine, F, v - 0.42, v + 0.42, 2.12, 8.8, 0, 0.2); fbox(B.fine, F, v - 0.55, v + 0.55, 8.8, 9.5, 0, 0.32); }
    ctx.lower(0.6, () => { for (const s of both) figure(ctx, s * 4.9, N + 1.1, 0, s > 0 ? 'captain' : 'general', true); });
    upperStair(); link();
    roof(-36, -17.2, C, 60, H, 2.6, false); roof(17.2, 36, C, 60, H, 2.6, false);
  }

  // Behind the guard room, the stair to the upper gallery of the court: two flights round a wall.
  function upperStair() {
    const x0 = -36, x1 = -17.2, z1 = 41, y2 = 7.7, ym = 3.9, F = frame([x0, C], [x1, C], 0, [-26, 30]), I = frame([x0, C], [x1, C], 0, [-26, 30], true), T = 1;
    const lo = { u0: 14.2, u1: 16.6, v0: 0, v1: 3.3, rise: 0.01 }, up = { u0: 8.4, u1: 10.8, v0: y2, v1: y2 + 2.8, rise: 0.01 }, ops = [up, lo];
    panel(B.painted, F, 0, F.L, 0, H, ops); panel(B.painted, I, 0, F.L, 0, H, ops, T); for (const o of ops) reveal(B.travertine, F, o, 0, -T);
    for (const o of ops) { for (const u of [o.u0 - 0.3, o.u1]) fbox(B.fine, F, u, u + 0.3, o.v0, o.v1, 0, 0.12); fbox(B.fine, F, o.u0 - 0.5, o.u1 + 0.5, o.v1, o.v1 + 0.3, 0, 0.3); }
    for (const [a, b] of [[0, lo.u0 - 0.3], [lo.u1 + 0.3, F.L]]) { fbox(B.giallo, F, a, b, 0, 1.5, 0, 0.09); fbox(B.fine, F, a, b, 1.5, 1.66, 0, 0.14); } for (const u of [3, 7, 11]) { fbox(B.fine, F, u - 1.5, u + 1.5, 2.3, 4.9, 0, 0.06); fbox(B.fresco, F, u - 1.38, u + 1.38, 2.42, 4.78, 0, 0.09); }
    ctx.solidFrame(F, 0, up.u0, -T, 0, H); ctx.solidFrame(F, up.u0, up.u1, -T, 0, y2); ctx.solidFrame(F, up.u1, lo.u0, -T, 0, H); ctx.solidFrame(F, lo.u0, lo.u1, -T, 0, H, H - 3.3); ctx.solidFrame(F, lo.u1, F.L, -T, 0, H);
    const [a, b, c, d] = [-29, -23.8, -23.2, x1], s = C + T, z0 = 23, zt = 37.5, e = 40.4;
    lining(ctx, 'painted', [x0, z1 - 0.6], [x1, z1 - 0.6], [-26, 60], 13); ctx.solid(x0, x1, e, z1, H); box(B.painted, a - 0.3, a, 0, 13, s, e); ctx.solid(a - 0.3, a, s, e, H); level(B.coffer, DOWN, a, d, s, e, 13);
    box(B.painted, b, c, 0, y2 + 1, s, zt); box(B.fine, b - 0.06, c + 0.06, y2 + 1, y2 + 1.12, s, zt, { bottom: true }); ctx.solid(b, c, s, zt, y2 + 1.1); floor(ctx, 'paving', c, d, C, z0, 0.15);
    const flight = (p, q, za, zb, ya, yb) => { const n = 21; for (let i = 0; i < n; i++) { const A = za + ((zb - za) * i) / n, Z = za + ((zb - za) * (i + 1)) / n, y = ya + ((yb - ya) * (i + 1)) / n; box(B.travertine, p, q, 0, y, Math.min(A, Z), Math.max(A, Z)); } if (za < zb) ctx.solid(p, q, za, zb, ya, yb); else ctx.solid(p, q, zb, za, yb, ya); };
    flight(c, d, z0, zt, 0.15, ym); flight(a, b, zt, z0, ym, y2); box(B.travertine, a, d, 0, ym, zt, e); ctx.solid(a, d, zt, e, ym); box(B.travertine, a, b, 0, y2, s, z0); ctx.solid(a, b, s, z0, y2);
    // the gallery itself: its floor, the parapet, and the walls behind it
    ctx.lower(y2, () => ctx.upstairs(() => {
      for (const [p, q, r, t] of [[-IN, IN, 14.1, C], [-IN, IN, -C, -14.1], [-IN, -24.1, -14.1, 14.1], [24.1, IN, -14.1, 14.1]]) ctx.solid(p, q, r, t, 0);
      for (const k of both) { ctx.solid(-24.5, 24.5, k * 14.5 - 0.2, k * 14.5 + 0.2, 0.9); ctx.solid(k * 24.5 - 0.2, k * 24.5 + 0.2, -14.5, 14.5, 0.9); ctx.solid(k * IN - 0.1 + k * 0.4, k * IN + 0.1 + k * 0.4, -C, C, 4); }
      ctx.solid(-IN, IN, -C - 0.5, -C, 4); ctx.solid(-IN, x0 + up.u0, C, C + 0.5, 4); ctx.solid(x0 + up.u1, IN, C, C + 0.5, 4);
    }));
  }
  // A covered walk from the west door to the long corridor of the Domus Tiberiana, which Nero had built to join the palaces.
  function link() {
    const a = 50.4, b = 63.6, z0 = -7, z1 = 1.8, h = 4.6; floor(ctx, 'mosaic', a, b, z0, z1, 0.1); for (const z of [z0 + 0.4, z1 - 0.4]) { for (const x of [51.2, 55.2, 59.2, 63.2]) ctx.column(x, 0.1, z, h, 0.52, 1, true); box(B.fine, a, b, h + 0.1, h + 0.9, z - 0.32, z + 0.32, { bottom: true }); }
    level(B.coffer, DOWN, a, b, z0, z1, h + 0.85); gable(B.roof, B.fine, a, b, h + 0.9, z0, z1, { rise: 1.7, over: 0.4, alongX: true });
  }

  // The shell shared by the throne room and the banqueting hall: front wall at z1, a shallow apse in the back wall
  // with a passage on either side of it, clerestory windows under a coffered ceiling.
  function greatHall(z1, zb, { front, side, tint, tint2, dado, field, fl, faces }) {
    const z0 = zb + 6.35, c = [0, (z0 + z1) / 2], len = z1 - zb, hi = (L, n) => Array.from({ length: n }, (_, i) => win((L * (i + 0.5)) / n, 1.5, 16.6, 19.4));
    const back = [door(5.2, 1.4, 3.4, 0.01), door(29.2, 1.4, 3.4, 0.01)];
    wall(ctx, [-17.2, z1], [17.2, z1], c, HH, { doors: front, at: 15.5, wins: hi(34.4, 5), out: 'imperial', inn: 'inner', dado });
    for (const s of both) wall(ctx, [s * 17.2, zb], [s * 17.2, z1], c, HH, { doors: side(s), at: 15.5, wins: hi(len, 6).slice(1), out: 'imperial', inn: 'inner', dado });
    wall(ctx, [-17.2, zb], [17.2, zb], c, HH, { doors: back, out: 'imperial', inn: 'fine', trim: true });
    wall(ctx, [-16, z0 - 0.8], [16, z0 - 0.8], c, CE, { doors: [door(4, 1.4, 3.4, 0.01), { u0: 11, u1: 21, v0: 0, v1: 7, rise: 5 }, door(28, 1.4, 3.4, 0.01)], out: 'fine', inn: 'inner', dado, t: 0.8, trim: false });
    floor(ctx, fl, -16, 16, z0 - 0.8, z1 - 1.2, 0.15); level(B.coffer, DOWN, -16, 16, z0 - 0.8, z1 - 1.2, CE); gable(B.roof, B.imperial, -17.8, 17.8, HH, zb - 0.6, z1 + 0.6, { rise: 6, alongX: false });
    // the passages beside the apse
    for (const s of both) {
      const a = zb + 1.2, b = z0 - 0.8; floor(ctx, 'mosaic', ...X(s, 10.6, 13.4), zb, z0, 0.15); level(B.stucco, DOWN, ...X(s, 10.6, 13.4), a, b, 4);
      for (const [x, r] of [[10.6, 9], [13.4, 15]]) { const F = frame([s * x, a], [s * x, b], 0, [s * r, a]); panel(B.painted, F, 0, F.L, 0, 4); fbox(B[dado], F, 0, F.L, 0, 1.3, 0, 0.04); }
      ctx.solid(...X(s, 5.5, 10.6), a, b, CE); ctx.solid(...X(s, 13.4, 16), a, b, CE);
    }
    // the apse and its half dome
    const n = 9, d = b0(z0, zb), P = (i, k = 1) => { const t = Math.PI + (Math.PI * i) / n; return [Math.cos(t) * 5.3 * k, z0 - 0.7 + Math.sin(t) * d * k]; };
    for (let i = 0; i < n; i++) {
      wall(ctx, P(i), P(i + 1), [0, z0], 7.1, { t: 0.15, inn: field, dado, trim: false });
      for (let k = 0; k < 5; k++) { const f = (j) => [Math.cos((j * Math.PI) / 10), 7 + 5 * Math.sin((j * Math.PI) / 10)], [r0, y0] = f(k), [r1, y1] = f(k + 1), a = P(i, r0), b = P(i + 1, r0), e = P(i + 1, r1), g = P(i, r1), m = P(i + 0.5); facing(B.coffer, [-m[0], -4, z0 - m[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [e[0], y1, e[1]], [g[0], y1, g[1]]); }
    }
    for (let i = 0; i < 3; i++) box(B.fine, -5 - i * 0.4, 5 + i * 0.4, 0.15, 0.75 - i * 0.2, z0 - (i ? 0.5 : d + 0.5), z0 + 1.6 + i * 0.4); ctx.solid(-5, 5, z0 - d - 0.4, z0 + 1.8, 0.75);
    // two orders of columns along the long walls, breaking forward, with a frieze between them
    const m = 5, zs = Array.from({ length: m + 1 }, (_, i) => z0 + 0.9 + ((z1 - 3 - z0) * i) / m);
    for (const s of both) {
      for (const z of zs) {
        box(B.fine, ...X(s, 13.9, 16), 0.15, 1.25, z - 0.75, z + 0.75); ctx.solid(...X(s, 13.9, 16), z - 0.75, z + 0.75, 4); ctx.column(s * 14.7, 1.25, z, 8, 0.92, tint, true);
        box(B.fine, ...X(s, 13.9, 16), 9.25, 10.8, z - 0.75, z + 0.75, { bottom: true }); box(B.fine, ...X(s, 13.6, 16), 10.8, 11.1, z - 1, z + 1, { bottom: true }); ctx.column(s * 15, 11.1, z, 3.6, 0.5, tint2, false); box(B.fine, ...X(s, 14.5, 16), 14.7, 15.4, z - 0.6, z + 0.6, { bottom: true });
      }
      const F = frame([s * 16, z0], [s * 16, z1 - 1.2], 0, [s * 30, 0 + c[1]]);
      fbox(B.fine, F, 0, F.L, 9.25, 10.8, 0, 0.3); fbox(B.fine, F, 0, F.L, 10.8, 11.1, 0, 0.6); fbox(B[dado], F, 0, F.L, 9.75, 10.35, 0.3, 0.34); fbox(B.fine, F, 0, F.L, 14.7, 15.4, 0, 0.35);
      for (let i = 0; i < m; i++) { const u = (zs[i] + zs[i + 1]) / 2 - z0; fbox(B[field], F, u - 1.7, u + 1.7, 11.7, 14.2, 0, 0.06); }
    }
    for (const [z, r] of [[z0, z0 - 9], [z1 - 1.2, z1 + 9]]) { const F = frame([-16, z], [16, z], 0, [0, r]); fbox(B.fine, F, 0, 32, 12.6, 13.4, 0, 0.35); fbox(B[dado], F, 0, 32, 13.4, 15, 0, 0.05); for (const y of [CE - 1]) fbox(B.fine, F, 0, 32, y, CE, 0, 0.5); }
    // veneer on the end walls: pilasters, coloured panels in marble frames, and a second tier above
    for (const [z, q, list, top] of [[z0, z0 - 9, [[4, 1.5, 4.4], [8.4, 1.1, 2.9], [23.6, 1.1, 2.9], [28, 1.5, 4.4]], CE - 1.8], [z1 - 1.2, z1 + 9, faces, 15]]) {
      const F = frame([-16, z], [16, z], 0, [0, q]); for (const [a, b] of [[0, 10.1], [21.9, 32]]) { fbox(B.fine, F, a, b, 9.25, 9.7, 0, 0.3); fbox(B[dado], F, a, b, 9.7, 10.3, 0, 0.22); fbox(B.fine, F, a, b, 10.3, 10.8, 0, 0.4); }
      for (const [u, w, v] of list) { fbox(B.fine, F, u - w, u + w, v, 8.5, 0, 0.06); fbox(B[field], F, u - w + 0.18, u + w - 0.18, v + 0.18, 8.32, 0, 0.09); }
      for (const u of [1.1, 6.6, 10, 22, 25.4, 30.9]) if (!list.some(([c, w]) => Math.abs(c - u) < w + 0.3)) { fbox(B.giallo, F, u - 0.3, u + 0.3, 0.5, 8.7, 0, 0.16); fbox(B.fine, F, u - 0.42, u + 0.42, 8.7, 9.25, 0, 0.26); fbox(B.fine, F, u - 0.42, u + 0.42, 0.15, 0.6, 0, 0.24); }
      if (top > 16) for (const u of [3.4, 9.7, 16, 22.3, 28.6]) { fbox(B.fine, F, u - 2.5, u + 2.5, 15.9, top, 0, 0.06); fbox(B[u === 16 ? dado : field], F, u - 2.3, u + 2.3, 16.1, top - 0.2, 0, 0.09); }
    }
    return { z0, zs, d };
  }
  function b0(z0, zb) { return z0 - 0.7 - (zb + 1.2) - 0.35; }

  // The throne room: eight colossal figures in columned niches, and the throne in the apse.
  function aula() {
    const { z0, zs } = greatHall(N, C, { front: [door(17.2, 2.4, 6.4, 0.01)], side: () => [door(35, 1.4, 3.6, 0.01)], tint: 5, tint2: 3, dado: 'pavon', field: 'porfido', fl: 'floor', faces: [[4, 1.9, 2.9], [10, 1.9, 2.9], [22, 1.9, 2.9], [28, 1.9, 2.9]] });
    const who = [['hercules', 'mars', 'apollo', 'minerva'], ['castor', 'venus', 'mercury', 'jupiter']];
    for (const s of both) for (let i = 0; i < 4; i++) {
      const k = i, z = (zs[k] + zs[k + 1]) / 2, x = s * 15.2, role = who[s > 0 ? 0 : 1][i];
      box(B.porfido, ...X(s, 14, 16), 0.15, 1.7, z - 1, z + 1); box(B.fine, ...X(s, 13.9, 16), 1.7, 1.9, z - 1.1, z + 1.1, { bottom: true }); ctx.solid(...X(s, 13.9, 16), z - 1.1, z + 1.1, 4);
      const F = frame([s * 16, z - 1.6], [s * 16, z + 1.6], 0, [s * 30, z]); fbox(B.verde, F, 0.1, 3.1, 1.9, 7.6, 0, 0.05); for (const u of [0.05, 2.9]) fbox(B.giallo, F, u, u + 0.25, 1.9, 7.6, 0, 0.3); fbox(B.fine, F, -0.1, 3.3, 7.6, 8.1, 0, 0.5);
      statue(i % 3 ? B : basalt, x - s * 0.2, 1.9, z, 4.2, -s * Math.PI / 2, role === 'mars' ? 'captain' : role);
    }
    throne(0, z0 - 2.4, 0.75);
    for (const s of both) { figure(ctx, s * 7.6, z0 + 1.2, 0, s > 0 ? 'general' : 'magistrate'); lampstand(s * 5.9, z0 + 3.6); }
  }
  function throne(x, z, y) {
    box(B.porfido, x - 1.6, x + 1.6, y, y + 0.3, z - 1, z + 1.5); box(B.fine, x - 0.75, x + 0.75, y + 0.3, y + 0.95, z - 0.6, z + 0.6); box(B.porfido, x - 0.68, x + 0.68, y + 0.95, y + 1.08, z - 0.5, z + 0.6);
    box(B.fine, x - 0.8, x + 0.8, y + 0.3, y + 2.5, z - 0.8, z - 0.55); box(B.gold, x - 0.55, x + 0.55, y + 1.2, y + 2.3, z - 0.55, z - 0.51); for (const s of both) { box(B.fine, x + s * 0.75 - 0.12, x + s * 0.75 + 0.12, y + 0.3, y + 1.45, z - 0.6, z + 0.6); box(B.gold, x + s * 0.75 - 0.16, x + s * 0.75 + 0.16, y + 1.45, y + 1.6, z - 0.6, z + 0.68); }
    box(B.fine, x - 0.45, x + 0.45, y + 0.3, y + 0.5, z + 0.75, z + 1.2); ctx.solid(x - 0.9, x + 0.9, z - 0.8, z + 0.8, y + 2.4);
  }
  function lampstand(x, z) { box(B.cast, x - 0.3, x + 0.3, 0.15, 0.25, z - 0.3, z + 0.3); box(B.cast, x - 0.045, x + 0.045, 0.25, 2, z - 0.045, z + 0.045); box(B.gold, x - 0.28, x + 0.28, 2, 2.1, z - 0.28, z + 0.28, { bottom: true }); ctx.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 1.9); }

  // The Basilica: a nave and two aisles, and a deep apse at the south end for the emperor's chair.
  function basilica() {
    const x0 = 17.2, x1 = 36, z0 = 31, c = [26.8, 45], cx = 26.8, r = 4.6;
    wall(ctx, [x0, N], [x1, N], c, H, { doors: [door(cx - x0, 1.6, 4.6, 0.01)], at: 12, wins: [3.4, 9.6, 15.8].map((u) => win(u, 1, 12.6, 14)), out: 'imperial', inn: 'inner', dado: 'giallo', trim: false });
    lining(ctx, 'inner', [x0, C], [x0, N], c, 12.9, [door(35, 1.4, 3.6, 0.01)]); lining(ctx, 'inner', [x1 - 0.05, z0], [x1 - 0.05, N], [60, 45], 12.9);
    wall(ctx, [x0, z0 - 0.8], [x1, z0 - 0.8], c, 13, { doors: [door(2.8, 1.2, 3.2, 0.01), { u0: cx - x0 - r, u1: cx - x0 + r, v0: 0, v1: 5.6, rise: r }], out: 'stucco', inn: 'inner', dado: 'giallo', t: 0.8, trim: false });
    wall(ctx, [x0, C], [x1, C], c, H, { doors: [door(2.8, 1.2, 3.2, 0.01)], out: 'painted', inn: 'stucco', t: 0.8, trim: false });
    floor(ctx, 'squares', x0, x1, z0 - 0.8, N - 1.2, 0.15); level(B.coffer, DOWN, x0, x1, z0, N - 1.2, 12.9);
    floor(ctx, 'mosaic', 18.6, 21.4, C, z0, 0.15); level(B.stucco, DOWN, 18.6, 21.4, C, z0, 3.6); for (const [x, q] of [[18.6, 10], [21.4, 30]]) { const F = frame([x, C + 0.8], [x, z0 - 0.8], 0, [q, 25]); panel(B.painted, F, 0, F.L, 0, 3.6); fbox(B.pavon, F, 0, F.L, 0, 1.3, 0, 0.04); } ctx.solid(17.2, 18.6, C, z0, H); ctx.solid(21.4, 22.1, C, z0 - 0.8, H);
    const n = 9, P = (i, k = 1) => { const t = Math.PI + (Math.PI * i) / n; return [cx + Math.cos(t) * (r + 0.2) * k, z0 - 0.7 + Math.sin(t) * (r + 0.2) * k]; };
    for (let i = 0; i < n; i++) { wall(ctx, P(i, 1.04), P(i + 1, 1.04), [cx, z0], 5.8, { t: 0.2, inn: 'giallo', dado: 'porfido', trim: false }); for (let k = 0; k < 5; k++) { const f = (j) => [Math.cos((j * Math.PI) / 10), 5.6 + r * Math.sin((j * Math.PI) / 10)], [r0, y0] = f(k), [r1, y1] = f(k + 1), a = P(i, r0), b = P(i + 1, r0), e = P(i + 1, r1), g = P(i, r1), m = P(i + 0.5); facing(B.coffer, [cx - m[0], -4, z0 - m[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [e[0], y1, e[1]], [g[0], y1, g[1]]); } }
    box(B.fine, cx - 4, cx + 4, 0.15, 0.7, z0 - 4.6, z0 + 0.4); box(B.fine, cx - 4.4, cx + 4.4, 0.15, 0.42, z0 + 0.4, z0 + 0.9); ctx.solid(cx - 4, cx + 4, z0 - 5, z0 + 0.6, 0.7); throne(cx, z0 - 3, 0.7);
    for (const s of both) {
      const x = cx + s * 4.6; box(B.fine, x - 0.5, x + 0.5, 7.6, 8.8, z0, N - 1.2, { bottom: true }); box(B.fine, x - 0.4, x + 0.4, 12.2, 12.9, z0, N - 1.2, { bottom: true });
      for (let i = 0; i < 7; i++) { const z = z0 + 2.2 + i * 3.95; ctx.column(x, 0.15, z, 7.45, 0.82, 3, true); ctx.column(x, 8.8, z, 3.4, 0.44, 4, false); }
      for (const z of [36, 41, 46]) { const q = cx + s * 2.6; box(B.wood, q - 0.28, q + 0.28, 0.55, 0.66, z - 1.6, z + 1.6, { bottom: true }); for (const e of [-1.4, 1.4]) box(B.wood, q - 0.22, q + 0.22, 0.15, 0.55, z + e - 0.08, z + e + 0.08); ctx.solid(q - 0.28, q + 0.28, z - 1.6, z + 1.6, 0.66); } // benches for the council
    }
    for (const [x, q] of [[x0 + 0.04, 0], [x1 - 0.09, 60]]) {
      const F = frame([x, z0], [x, N - 1.2], 0, [q, 45]), gap = q ? [] : [[22.6, 25.4]]; // the way to the throne room
      for (const [a, e] of gap.length ? [[0, 22.6], [25.4, F.L]] : [[0, F.L]]) { fbox(B.giallo, F, a, e, 0.15, 1.9, 0, 0.06); fbox(B.fine, F, a, e, 1.9, 2.1, 0, 0.14); } fbox(B.fine, F, 0, F.L, 7.6, 8.4, 0, 0.3);
      for (let i = 0; i < 7; i++) { const u = 2.2 + i * 3.95, v = !q && Math.abs(u - 24) < 2.8 ? 4.4 : 2.7; fbox(B.fine, F, u - 1.4, u + 1.4, v, 6.9, 0, 0.09); fbox(B[i % 2 ? 'porfido' : 'verde'], F, u - 1.22, u + 1.22, v + 0.18, 6.72, 0, 0.12); }
    }
    figure(ctx, 34.4, 38, -Math.PI / 2, 'philosopher'); figure(ctx, 34.4, 51, -Math.PI / 2, 'magistrate');
  }

  // The room east of the throne room, once taken for a chapel: shown as the guard's, with shields and spears.
  function guardRoom() {
    const x0 = -36, x1 = -17.2, z0 = 41, c = [-26.6, 50];
    wall(ctx, [x0, N], [x1, N], c, H, { doors: [door(9.4, 1.5, 4.2, 0.01)], at: 7, wins: [3.4, 15.4].map((u) => win(u, 1, 7.6, 9)), out: 'imperial', inn: 'painted', dado: 'porfido', trim: false });
    lining(ctx, 'painted', [x1, C], [x1, N], c, 10.4, [door(35, 1.4, 3.6, 0.01)]); lining(ctx, 'painted', [x0 + 0.05, z0], [x0 + 0.05, N], [-60, 50], 10.4); lining(ctx, 'painted', [x0, z0], [x1, z0], [-26, 30], 10.4);
    floor(ctx, 'mosaic', x0, x1, z0, N - 1.2, 0.15); level(B.coffer, DOWN, x0, x1, z0, N - 1.2, 10.3);
    box(B.fine, -29.2, -24, 0.15, 0.6, z0, z0 + 3); ctx.solid(-29.2, -24, z0, z0 + 3, 0.6); box(B.porfido, -27.7, -25.5, 0.6, 1.7, z0 + 0.5, z0 + 2.3); statue(basalt, -26.6, 1.7, z0 + 1.4, 3.8, 0, 'general'); ctx.solid(-27.7, -25.5, z0 + 0.5, z0 + 2.3, 4);
    const F = frame([x0 + 0.1, z0], [x0 + 0.1, N - 1.2], 0, [-60, 50]);
    for (let i = 0; i < 6; i++) { const u = 2.4 + i * 2.6; fbox(B.porfido, F, u - 0.5, u + 0.5, 1.5, 2.9, 0, 0.14); fbox(B.gold, F, u - 0.14, u + 0.14, 2.05, 2.35, 0.14, 0.24); fbox(B.wood, F, u + 0.9, u + 0.95, 0.3, 3.2, 0.1, 0.15); fbox(B.cast, F, u + 0.88, u + 0.97, 3.2, 3.55, 0.09, 0.16); }
    box(B.wood, -34.6, -34, 0.55, 0.67, z0 + 2, z0 + 15, { bottom: true }); for (const z of [3, 8.5, 14]) box(B.wood, -34.55, -34.05, 0.15, 0.55, z0 + z - 0.08, z0 + z + 0.08); ctx.solid(-34.6, -34, z0 + 2, z0 + 15, 0.67);
  }

  // The court: two storeys of columns round a pool with an eight-sided maze of low walls, water between them.
  function court() {
    const a = 24.5, d = 14.5, y1 = 6.4, y2 = 7.7, nx = 12, nz = 7;
    for (const [p, q, r, t] of [[-IN, IN, d - 0.6, C], [-IN, IN, -C, -d + 0.6], [-IN, -a + 0.6, -d + 0.6, d - 0.6], [a - 0.6, IN, -d + 0.6, d - 0.6]]) { floor(ctx, 'mosaic', p, q, r, t, 0.15); level(B.coffer, DOWN, p, q, r, t, y1 + 0.75); }
    floor(ctx, 'paving', -a + 0.6, a - 0.6, -d + 0.6, d - 0.6, 0.06);
    const pts = []; for (let i = 0; i <= nx; i++) for (const s of both) pts.push([-a + (2 * a * i) / nx, s * d]); for (let j = 1; j < nz; j++) for (const s of both) pts.push([s * a, -d + (2 * d * j) / nz]);
    pts.forEach(([x, z]) => { ctx.column(x, 0.15, z, y1 - 0.15, 0.7, 3, true); box(B.fine, x - 0.28, x + 0.28, y2, y2 + 0.9, z - 0.28, z + 0.28); ctx.column(x, y2 + 0.9, z, 3.1, 0.42, 5, false); });
    const o = 0.7, R = [[-a, d], [a, d], [a, -d], [-a, -d]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, F = frame(R[i], R[j], 0, [0, 0], true), L = F.L;
      fbox(B.fine, F, -0.4, L + 0.4, y1, y2, -0.4, 0.4); fbox(B.fine, F, -0.6, L + 0.6, y2 - 0.25, y2, 0.4, 0.65); fbox(B.pavon, F, 0, L, y1 + 0.45, y1 + 0.95, 0.4, 0.43); fbox(B.fine, F, 0, L, y2, y2 + 0.8, -0.1, 0.1); fbox(B.fine, F, -0.3, L + 0.3, y2 + 4, y2 + 4.6, -0.3, 0.3); fbox(B.fine, F, -0.6, L + 0.6, y2 + 4.4, y2 + 4.62, -0.4, 0.55);
      const I = [[-a + o, d - o], [a - o, d - o], [a - o, -d + o], [-a + o, -d + o]], O = [[-IN, C], [IN, C], [IN, -C], [-IN, -C]], y = y2 + 4.62;
      facing(B.roof, UP, [I[i][0], y, I[i][1]], [I[j][0], y, I[j][1]], [O[j][0], y + 1.4, O[j][1]], [O[i][0], y + 1.4, O[i][1]]); facing(B.wood, DOWN, [I[i][0], y - 0.08, I[i][1]], [I[j][0], y - 0.08, I[j][1]], [O[j][0], y + 1.3, O[j][1]], [O[i][0], y + 1.3, O[i][1]]);
      facing(B.paving, UP, [R[i][0], y2, R[i][1]], [R[j][0], y2, R[j][1]], [O[j][0], y2, O[j][1]], [O[i][0], y2, O[i][1]]);
    }
    pool(ctx, -20.5, 20.5, -11.6, 11.6, 0.6);
    const oct = (r, i) => { const t = ((i + 0.5) * Math.PI) / 4, q = r / Math.cos(Math.PI / 8); return [Math.sin(t) * q, Math.cos(t) * q]; };
    [10.2, 8.6, 7, 5.4, 3.8].forEach((r, k) => { for (let i = 0; i < 8; i++) { const F = frame(oct(r, i), oct(r, i + 1), 0, [0, 0]), m = F.L / 2, gap = (i + (k % 2 ? 4 : 0)) % 8 === 7 || (i + (k % 2 ? 2 : 6)) % 8 === 7; for (const [u, v] of gap ? [[0, m - 0.55], [m + 0.55, F.L]] : [[0, F.L]]) { fbox(k % 2 ? B.giallo : B.fine, F, u, v, 0.2, 0.86, -0.42, 0); fbox(B.fine, F, u, v, 0.86, 0.94, -0.48, 0.06); } } });
    for (let i = 0; i < 8; i++) { const [x, z] = oct(2, i); box(B.fine, x - 0.3, x + 0.3, 0.2, 1.3, z - 0.3, z + 0.3); } box(B.porfido, -1.2, 1.2, 0.2, 1.7, -1.2, 1.2); statue(basalt, 0, 1.7, 0, 2.6, 0, 'venus');
    for (const s of both) for (const z of [-7, 7]) { box(B.fine, s * 16.6 - 0.6, s * 16.6 + 0.6, 0.2, 1.3, z - 0.6, z + 0.6); statue(basalt, s * 16.6, 1.3, z, 2.1, -s * Math.PI / 2, z > 0 ? 'apollo' : 'mercury'); }
  }

  // Rooms opening on the long sides of the court: four to dine in, with couches round three sides.
  function diningRooms() {
    const side = [[1, [[9.2, C], [-C, -9.2]], [14.6, 0, -14.6]], [-1, [[-5.8, C], [-C, -11.4]], [7, -8.6, -15.7]]];
    for (const [s, rooms, ds] of side) {
      const mid = [s * 40, 0], cut = ds.map((z, i) => door(z + C, i === 1 ? 1.3 : 1.9, i === 1 ? 2.8 : 3.6)).sort((p, q) => p.u0 - q.u0);
      wall(ctx, [s * IN, -C], [s * IN, C], mid, HC, { doors: cut, out: 'painted', inn: 'painted', dado: 'verde', t: 0.8, trim: false });
      wall(ctx, [s * E, -C], [s * E, C], mid, HC, { doors: [cut[1]], at: 6, wins: [4, 11, 29, 36].map((u) => win(u, 0.9, 6.6, 8.4)), out: 'imperial', inn: 'painted', dado: 'verde' });
      roof(...X(s, IN, E), -C, C, HC, 2.2, false);
      for (const [a, b] of rooms) {
        const m = (a + b) / 2, z0 = a, z1 = b; floor(ctx, s > 0 ? 'cubes' : 'squares', ...X(s, IN, E - 1.2), z0, z1, 0.15); level(B.coffer, DOWN, ...X(s, IN, E), z0, z1, 9.6);
        for (const [z, q] of [[z0, z0 - 9], [z1, z1 + 9]]) { const F = frame([s * IN, z], [s * E, z], 0, [s * 40, q]); panel(B.painted, F, 0, F.L, 0, 9.6); fbox(B.verde, F, 0, F.L, 0, 2.2, 0, 0.05); fbox(B.fine, F, 0, F.L, 2.2, 2.4, 0, 0.1); for (const u of [4.5, 10, 15.5]) { fbox(B.fine, F, u - 1.6, u + 1.6, 3.4, 6.2, 0, 0.05); fbox(B.fresco, F, u - 1.48, u + 1.48, 3.52, 6.08, 0, 0.08); } ctx.solid(...X(s, IN + 0.8, E - 1.2), Math.min(z, q > z ? z + 0.8 : z - 0.8), Math.max(z, q > z ? z + 0.8 : z - 0.8), 9.6); }
        for (const x of [37.5, 43]) for (const z of [z0 + 1.8, z1 - 3]) couch(s * x, z); figure(ctx, s * 47.4, m, -s * Math.PI / 2, ['woman', 'apollo', 'matron', 'venus'][(s > 0 ? 0 : 2) + (m > 0 ? 0 : 1)]);
      }
    }
  }
  // The eight-sided hall in the middle of the west side, the way in from that side.
  function octagon() {
    const cx = 39.4, ro = 7.4 / Math.cos(Math.PI / 8), P = (i, q = ro) => { const t = Math.PI / 2 + ((i - 0.5) * Math.PI) / 4; return [cx + Math.sin(t) * q, Math.cos(t) * q]; };
    for (let i = 0; i < 8; i++) {
      const a = P(i), b = P(i + 1), L = Math.hypot(a[0] - b[0], a[1] - b[1]); wall(ctx, a, b, [cx, 0], 6.6, { t: 0.5, doors: i % 4 ? [] : [door(L / 2, 1.3, 2.8)], inn: i % 2 ? 'verde' : 'giallo', dado: 'pavon', trim: false });
      for (let k = 0; k < 4; k++) { const f = (j) => [ro * Math.cos((j * Math.PI) / 8), 6.5 + 4 * Math.sin((j * Math.PI) / 8)], [q0, y0] = f(k), [q1, y1] = f(k + 1), A = P(i, q0), D = P(i + 1, q0), K = P(i + 1, q1), G = P(i, q1); facing(B.coffer, [cx - (A[0] + D[0]) / 2, -4, -(A[1] + D[1]) / 2], [A[0], y0, A[1]], [D[0], y0, D[1]], [K[0], y1, K[1]], [G[0], y1, G[1]]); }
      if (i % 2) { const m = P(i + 0.5, 5.6); figure(ctx, m[0], m[1], Math.atan2(cx - m[0], -m[1]), ['mercury', 'minerva', 'captain', 'matron'][(i - 1) / 2]); }
    }
    floor(ctx, 'floor', IN, E, -7.5, 7.5, 0.16);
    for (const z of both) { const F = frame([46.4, z * 1.5], [48.8, z * 1.5], 0, [48, z * 9]); panel(B.painted, F, 0, F.L, 0, 5); ctx.solid(46.4, 48.8, ...X(z, 1.5, 7), 6); const G = frame([IN + 0.8, z * 1.5], [32.4, z * 1.5], 0, [31, z * 9]); panel(B.painted, G, 0, G.L, 0, 5); ctx.solid(IN + 0.8, 32.4, ...X(z, 1.5, 7), 6); }
    for (const [p, q] of [[46.4, 48.8], [IN + 0.8, 32.4]]) level(B.stucco, DOWN, p, q, -1.5, 1.5, 4.5);
    for (const z of [-2.6, 2.6]) ctx.column(E + 2.6, 0.1, z, 4.8, 0.55, 3, true); box(B.fine, E + 0.35, E + 3.1, 4.9, 5.6, -3.2, 3.2, { bottom: true }); gable(B.roof, B.fine, E + 0.3, E + 3.1, 5.6, -3.2, 3.2, { rise: 1.1, alongX: true, over: 0.2 }); box(B.travertine, E, E + 3.4, -0.5, 0.1, -3.4, 3.4); ctx.solid(E, E + 3.4, -3.4, 3.4, 0.1);
  }
  // The way through the east side to the emperor's own house.
  function passage() {
    for (const z of [-10.55, -6.65]) { const F = frame([-E, z], [-IN, z], 0, [-40, z < -8 ? -20 : 0]); panel(B.painted, F, 0, F.L, 0, 5.6); fbox(B.giallo, F, 0, F.L, 0, 1.4, 0, 0.04); }
    level(B.coffer, DOWN, -E, -IN, -10.6, -6.6, 5.5); floor(ctx, 'mosaic', -E - 2.5, -IN, -10.6, -6.6, 0.12);
  }

  // The banqueting hall: open to the court through three wide doors, and by windows to the fountains at its sides.
  function cenatio() {
    const W = [13, 19, 25, 31].map((u) => ({ u0: u - 1.7, u1: u + 1.7, v0: 0.9, v1: 5, rise: 1.7 }));
    const { z0, d } = greatHall(-C, -N, { front: [door(7.2, 1.9, 5), door(17.2, 2.9, 6), door(27.2, 1.9, 5)], side: () => [...W, door(36.4, 1.1, 3.2, 1.1)], tint: 2, tint2: 0, dado: 'porfido', field: 'giallo', fl: 'floor', faces: [[2, 1.1, 2.9], [10.4, 1.2, 2.9], [21.6, 1.2, 2.9], [30, 1.1, 2.9]] });
    for (const s of both) { const F = frame([s * 17.2, -N], [s * 17.2, -C], 0, [0, -40]); for (const o of W) { ctx.solidFrame(F, o.u0 - 0.1, o.u1 + 0.1, -1.2, 0, 2.5); fbox(B.fine, F, o.u0 - 0.2, o.u1 + 0.2, 0.78, 0.95, -1.3, 0.2); } }
    couch(0, z0 - d + 1.7, 0.75); for (const s of both) { lampstand(s * 6.3, z0 + 3); for (const z of [-48, -43, -38, -33]) for (const x of [4.6, 9.6]) couch(s * x, z); }
  }
  // An open court with an oval fountain, set about with yellow columns.
  function nymphaeum(s) {
    const cx = s * 27.6, cz = -38, n = 28, el = (i, a, b) => { const t = (i * 2 * Math.PI) / n; return [cx + Math.cos(t) * a, cz + Math.sin(t) * b]; };
    floor(ctx, 'paving', ...X(s, 17.2, 38), -56, -C, 0.1);
    wall(ctx, [s * 17.2, -C], [s * 38, -C], [s * 27, -38], HC, { doors: [door(6, 1.4, 3.2)], out: 'painted', inn: 'painted', dado: 'pavon', t: 0.8 });
    for (const [a, b, h, buf] of [[4.7, 9.4, 0.7, 'fine'], [2.9, 6.6, 1.3, 'giallo'], [1.4, 3.8, 1.9, 'fine']]) {
      for (let i = 0; i < n; i++) { const F = frame(el(i, a, b), el(i + 1, a, b), 0, [cx, cz]); fbox(B[buf], F, 0, F.L, 0.1, h, -0.45, 0); fbox(B.fine, F, 0, F.L, h, h + 0.09, -0.52, 0.07); const p = el(i, a - 0.4, b - 0.4), q = el(i + 1, a - 0.4, b - 0.4); facing(B.pool, UP, [cx, h - 0.12, cz], [cx, h - 0.12, cz], [q[0], h - 0.12, q[1]], [p[0], h - 0.12, p[1]]); }
    }
    ctx.solid(cx - 4.4, cx + 4.4, cz - 6, cz + 6, 1.6); ctx.solid(cx - 2.6, cx + 2.6, cz - 9.2, cz + 9.2, 1.6); box(B.porfido, cx - 0.6, cx + 0.6, 0.2, 2.6, cz - 0.6, cz + 0.6); statue(B, cx, 2.6, cz, 2.2, -s * Math.PI / 2, s > 0 ? 'mercury' : 'venus');
    for (let i = 0; i < 8; i++) ctx.column(s * 35, 0.1, -54 + i * 4.6, 6.2, 0.68, 3, true); box(B.fine, ...X(s, 34.6, 35.4), 6.3, 7.2, -56, -C - 0.8, { bottom: true });
    facing(B.roof, UP, [s * 34.3, 7.2, -56], [s * 34.3, 7.2, -C - 0.8], [s * 38, 8.7, -C - 0.8], [s * 38, 8.7, -56]); facing(B.wood, DOWN, [s * 34.3, 7.15, -56], [s * 34.3, 7.15, -C - 0.8], [s * 38, 8.6, -C - 0.8], [s * 38, 8.6, -56]);
  }
}
