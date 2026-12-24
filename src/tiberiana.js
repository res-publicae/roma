import { box, gable } from './geobuf.js';
import { frame, fbox, bayRun } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { statue } from './geobuf.js';
import { palaceKit } from './augustana.js';
import { turn } from './pantheon.js';
import { wall, lining, floor, level, vault, pool, peristyle, lid, figure, basin, door, win } from './thermae.js';

// The Domus Tiberiana, the oldest of the palaces, begun by Tiberius and pushed out towards the Forum by those who
// came after him. Marcus Aurelius lived here for more than twenty years as heir. Most of it still lies under the
// Farnese Gardens. What is known: a large arcaded court with rooms to the north; to the south two rows of rooms with
// a broad corridor between them, the outer row being eighteen vaulted chambers behind a portico, where soldiers
// scratched their names; an oval fish pond at the south-east corner; Nero's long corridor down the east side, stuccoed
// and floored with mosaic; a library with the imperial archive; and above all the tall arches on which Domitian,
// Trajan and Hadrian carried the palace out over the slope, with an open gallery behind a marble parapet.
// Which room was which, the heights, the colours, the planting and the loggia on top are restored.
//
// +z looks north-east over the Forum, +x north-west to the Velabrum; y = 0 is the hilltop, LOW the floor of the gallery.

const E = 55, IN = 38, H = 13, S0 = -16, N0 = 34, TX = 75, TZ = 88, GX = 12, LOW = -8, AX = 9, both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];

export function tiberiana(ctx) {
  const B = ctx.bufs, { couch } = palaceKit(ctx);
  arches(); ctx.lower(LOW, gallery); rampHouse(); stair(); ctx.upstairs(terrace);
  northRooms(); westRooms(); longCorridor(); southRooms(); guardRooms(); court(); yard(); surfaces();

  // A room with walls of its own on all four sides. `n`, `s`, `w`, `e` give each side its openings, by their place in the plan.
  function room(x0, x1, z0, z1, h, inn, dado, sides = {}) {
    const c = [(x0 + x1) / 2, (z0 + z1) / 2], L = { n: [[x0, z1], [x1, z1], x0], s: [[x0, z0], [x1, z0], x0], w: [[x1, z0], [x1, z1], z0], e: [[x0, z0], [x0, z1], z0] };
    for (const k in L) {
      const [a, b, o] = L[k], { doors = [], wins = [], at = 5, out = 'imperial' } = sides[k] ?? {}, shift = (q) => q.map((d) => ({ ...d, u0: d.u0 - o, u1: d.u1 - o })).sort((p, q) => p.u0 - q.u0);
      wall(ctx, a, b, c, h, { doors: shift(doors), wins: shift(wins), at, out, inn, dado, trim: false });
    }
  }
  // Dress a wall that runs from A to B and faces away from `ref`: a dado and painted panels indoors, pilasters outside. `gaps`: [centre, half width] of openings.
  function deco(A, Bp, ref, gaps, { dado = 'porfido', panels = true, step = 5.4, w = 0 } = {}) {
    const F = frame(A, Bp, 0, ref), clear = (u, k) => gaps.every(([c, q]) => Math.abs(u - c) > q + k), n = Math.max(1, Math.round(F.L / step)); let u = 0;
    for (const [c, q] of [...gaps, [F.L + 1, 1]].sort((a, b) => a[0] - b[0])) { const e = Math.min(F.L, c - q - 0.35); if (e - u > 0.3) { fbox(B[dado], F, u, e, 0, 1.5, w, w + 0.06); fbox(B.fine, F, u, e, 1.5, 1.66, w, w + 0.11); } u = c + q + 0.35; }
    if (panels) for (let i = 0; i < n; i++) { const c = ((i + 0.5) * F.L) / n, k = i % 2 ? 1.5 : 0.95; if (!clear(c, k + 0.3)) continue; fbox(B.fine, F, c - k, c + k, 2.2, 4.4, w, w + 0.05); fbox(i % 2 ? B.fresco : B.verde, F, c - k + 0.12, c + k - 0.12, 2.32, 4.28, w, w + 0.08); }
  }
  function pilasters(A, Bp, ref, h, gaps, step = 5.5) {
    const F = frame(A, Bp, 0, ref), n = Math.round(F.L / step);
    for (let i = 0; i <= n; i++) { const c = Math.min(F.L - 0.45, Math.max(0.45, (i * F.L) / n)); if (gaps.every(([g, q]) => Math.abs(c - g) > q + 0.8)) { fbox(B.dress, F, c - 0.55, c + 0.55, 0, 0.5, 0, 0.3); fbox(B.dress, F, c - 0.42, c + 0.42, 0.5, h - 1.2, 0, 0.2); fbox(B.dress, F, c - 0.55, c + 0.55, h - 1.2, h - 0.8, 0, 0.3); } }
    fbox(B.dress, F, 0, F.L, h - 0.8, h - 0.4, 0, 0.35); fbox(B.dress, F, 0, F.L, h - 0.4, h, 0, 0.6);
  }
  function eaves(x0, x1, z0, z1, h, rise) { lid(ctx, x0, x1, z0, z1, h, rise); }
  function hedge(x0, x1, z0, z1, y = 0) { ctx.solid(x0, x1, z0, z1, y + 1.1); const dx = x1 - x0, dz = z1 - z0, n = Math.round(Math.max(dx, dz) / 0.95); for (let i = 0; i <= n; i++) (ctx.shrubs ??= []).push([...ctx.toWorld(dx > dz ? x0 + (dx * i) / n : (x0 + x1) / 2, y - 0.1, dx > dz ? (z0 + z1) / 2 : z0 + (dz * i) / n), 0.64]); }
  function tree(kind, x, z, k, y = -0.05) { ctx.plants.push([kind, ...ctx.toWorld(x, y, z), k]); }

  // The arches that hold the palace up, tier on tier down the slope; the hill hides what stands inside it.
  function arches() {
    const o = { mat: 'brick', kind: 'arch', depth: 2.8, back: 'brick', pilW: 0.9, cornice: true }, c = [0, 20], bl = 5.25;
    const north = (x, y) => bayRun(ctx, [x, TZ], [TX, TZ], y, y + 8, c, bl, o), west = (z, y) => bayRun(ctx, [TX, z], [TX, TZ], y, y + 8, c, bl, o);
    bayRun(ctx, [-E, TZ], [GX, TZ], LOW, 0, c, bl, o); bayRun(ctx, [TX, -E], [TX, 42], LOW, 0, c, bl, o);
    north(1.5, -16); west(4, -16); north(22.5, -24); west(25, -24); north(33, -32); west(46, -32); north(33, -40); west(46, -40);
    ctx.solid(-E, GX, TZ - 1, TZ, 0); ctx.solid(TX - 1, TX, -E, 42, 0); ctx.solid(TX - 20, TX, -E - 0.6, -E, 0); box(B.brick, E, TX, -4, 0.1, -E - 0.6, -E); box(B.brick, -E - 0.4, -E, -3, 0.1, E, TZ);
  }
  // The gallery behind the top tier: Domitian's loggia with its marble parapet, looking out over the Forum.
  function gallery() {
    const c = [40, 84], d = [71, 60], h = -LOW - 0.1, bays = (L, k = 5.25) => Array.from({ length: Math.round(L / k) }, (_, i, a = Math.round(L / k)) => ((i + 0.5) * L) / a), lights = (L) => ({ at: 1.05, wins: bays(L).map((u) => win(u, 1.75, 1.1, 4.6)), inn: 'painted' });
    wall(ctx, [GX, TZ], [TX, TZ], c, h, lights(TX - GX)); { const L = lights(TZ - 42), wins = L.wins.slice(0, -1); wall(ctx, [TX, 42], [TX, TZ], d, h, { ...L, doors: [{ u0: 42.1, u1: 44.7, v0: 0, v1: 1.05, rise: 0 }], wins: [...wins, { u0: 42.1, u1: 44.7, v0: 1.05, v1: 3.2, rise: 0.01 }] }); }
    wall(ctx, [GX, 80], [67, 80], c, h, { inn: 'painted', dado: 'porfido', trim: false, t: 0.6 }); wall(ctx, [67, 42], [67, 80], d, h, { doors: [door(6.5, 1.5, 3.4)], inn: 'painted', dado: 'porfido', trim: false, t: 0.6 });
    wall(ctx, [GX, 80], [GX, TZ], c, h, { doors: [door(4, 1.7, 3.6)], inn: 'painted', trim: false }); wall(ctx, [67, 42], [TX, 42], d, h, { inn: 'painted', dado: 'porfido', trim: false });
    floor(ctx, 'mosaic', GX, TX, 80, TZ); floor(ctx, 'mosaic', 67, TX, 42, 80); level(B.coffer, DOWN, GX, TX, 80, TZ, 7.1); level(B.coffer, DOWN, 67, TX, 42, 80, 7.1);
    for (const [L, P] of [[TX - GX, (u) => [[GX + u - 2.3, TZ - 1.5], [GX + u + 2.3, TZ - 0.9]]], [TZ - 42, (u) => [[TX - 1.5, 42 + u - 2.3], [TX - 0.9, 42 + u + 2.3]]]]) for (const u of L < 50 ? bays(L).slice(0, -1) : bays(L)) { const [[a, b], [e, f]] = P(u); box(B.fine, a, e, 0.98, 1.16, b, f, { bottom: true }); }
    ['magistrate', 'matron', 'general', 'minerva', 'orator', 'woman'].forEach((r, i) => figure(ctx, 19 + i * 9, 81.4, 0, r)); ['apollo', 'venus', 'hercules'].forEach((r, i) => figure(ctx, 68.4, 57 + i * 8, Math.PI / 2, r, i === 2));
    for (let i = 0; i < 6; i++) { const x = 14.6 + i * 9 + (i ? 0 : 0.6), F = frame([GX, 80.6], [67, 80.6], 0, [40, 70]); fbox(B.fine, F, x + 6 - GX, x + 9 - GX, 2.9, 5.4, 0, 0.06); fbox(B.fresco, F, x + 6.15 - GX, x + 8.85 - GX, 3.05, 5.25, 0, 0.09); }
  }
  // The ramp up from the Forum behind the Temple of Castor: seven flights, one over the other, in a tall brick
  // building. Four of them still stand; the way it joins the gallery is restored.
  function rampHouse() {
    const [a, b, c, d, e, f] = [75.9, 76.7, 80, 80.6, 83.9, 84.7], z0 = 83.2, z1 = 117.2, S = 87.4, N1 = 113, Y0 = -33.9, Y1 = LOW + 0.08, rise = (Y1 - Y0) / 7, H1 = LOW + 5.6 - Y0;
    const slab = (x0, x1, p, q, y0, y1, th) => { const w = ctx.toWorld((x0 + x1) / 2, 0, (p + q) / 2); ctx.solids.addOBB(w[0], w[2], (x1 - x0) / 2, (q - p) / 2, ctx.rot, ctx.gy + y0, ctx.gy + y1, th); };
    const deck = (x0, x1, p, q, y0, y1) => { const at = (y) => [[x0, y0 + y, p], [x1, y0 + y, p], [x1, y1 + y, q], [x0, y1 + y, q]]; facing(B.paving, UP, ...at(0)); facing(B.stucco, DOWN, ...at(-0.5)); for (const [z, y, s] of [[p, y0, -1], [q, y1, 1]]) facing(B.travertine, [0, 0, s], [x0, y, z], [x1, y, z], [x1, y - 0.5, z], [x0, y - 0.5, z]); slab(x0, x1, p, q, y0, y1, 0.6); };
    for (let k = 0; k < 7; k++) { const lo = Y0 + k * rise, hi = lo + rise, even = k % 2 === 0; deck(...(even ? [d, e] : [b, c]), S, N1, even ? hi : lo, even ? lo : hi); if (k) { if (even) deck(b, e, N1, z1 - 0.8, lo, lo); else deck(b, e, z0 + 0.8, S, lo, lo); } }
    deck(b, e, z0 + 0.8, S, Y1, Y1); floor(ctx, 'paving', b, e, N1, z1 + 1.2, Y0); // the top landing, and the floor at the foot
    box(B.brick, c, d, Y0 - 2, Y1 + 1, S, N1); ctx.solid(c, d, S, N1, Y1 + 1); box(B.brick, b, c, Y0 - 1, Y0 + 6.7, N1 - 0.4, N1); slab(b, c, N1 - 0.4, N1, Y0 + 6.7, Y0 + 6.7, 9); fbox(B.door, frame([b, N1], [c, N1], Y0, [b, 90]), 1, 2.3, 0, 2.5, 0, 0.06);
    ctx.lower(Y0, () => {
      const inside = [(a + f) / 2, 100], side = (A, Bp, ops, gap) => { const F = frame(A, Bp, 0, inside), I = frame(A, Bp, 0, inside, true), L = F.L; panel(B.brick, F, 0, L, -3, H1, ops); panel(B.stucco, I, 0, L, 0, H1, ops, 0.8); for (const o of ops) reveal(o.v1 - o.v0 > 2.6 ? B.travertine : B.stucco, F, o, 0, -0.8); for (const v of [H1 * 0.36, H1 * 0.7]) fbox(B.travertine, F, 0, L, v, v + 0.4, 0, 0.2); fbox(B.travertine, F, 0, L, H1 - 0.5, H1, 0, 0.5); if (gap) { ctx.solidFrame(F, 0, gap[0], -0.8, 0, H1); ctx.solidFrame(F, gap[1], L, -0.8, 0, H1); } else ctx.solidFrame(F, 0, L, -0.8, 0, H1); };
      const slits = (n, dy) => Array.from({ length: n }, (_, i) => { const u = 5.5 + i * 3.6, v = 4.5 + ((i * 7 + dy) % 6) * 3.9; return win(u, 0.55, v, v + 1.6); });
      side([a, z1], [f, z1], [door(4.4, 1.5, 3, 1)], [2.9, 5.9]); side([a, z0], [f, z0], []); side([f, z0], [f, z1], slits(8, 1)); side([a, z0], [a, z1], [{ u0: 0.9, u1: 3.5, v0: 25.98, v1: 29.2, rise: 0.01 }, ...slits(8, 3)], [0.9, 3.5]);
      lid(ctx, a, f, z0, z1, H1, 2);
    });
    slab(a, b, 84.1, 86.7, Y1, Y1, 40); box(B.paving, 73.6, b, Y1 - 0.5, Y1, 84.1, 86.7, { bottom: true }); slab(74.9, b, 84.1, 86.7, Y1, Y1, 40); // across to the gallery
    for (const z of [83.9, 86.7]) { box(B.brick, TX - 0.1, a + 0.1, Y1 - 0.4, Y1 + 3.5, z, z + 0.2); ctx.solid(TX - 0.1, a + 0.1, z, z + 0.2, Y1 + 3.5); } box(B.roof, TX - 0.1, a + 0.1, Y1 + 3.3, Y1 + 3.5, 83.9, 86.9, { bottom: true });
  }
  // The stair from the terrace down to it.
  function stair() {
    const x0 = 62, x1 = 67, z0 = 30, z1 = 46, y0 = 0.15, y1 = LOW + 0.08, n = 28, dz = (z1 - z0) / n, dy = (y0 - y1) / n;
    ctx.solid(x0, x1, z0, z1, y0, y1); ctx.solid(x0, x1, z1, 51, y1); level(B.travertine, UP, x0, x1, z1, 51, y1);
    for (let i = 0; i < n; i++) { const z = z0 + i * dz, y = y0 - (i + 1) * dy; facing(B.travertine, [0, 0, 1], [x0, y, z], [x1, y, z], [x1, y + dy, z], [x0, y + dy, z]); level(B.travertine, UP, x0, x1, z, z + dz, y); }
    facing(B.painted, [1, 0, 0], [x0, LOW, z0], [x0, LOW, 51], [x0, 0.15, 51], [x0, 0.15, z0]); facing(B.painted, [-1, 0, 0], [x1, LOW, z0], [x1, LOW, 42], [x1, 0.15, 42], [x1, 0.15, z0]); facing(B.painted, [0, 0, -1], [x0, LOW, 51], [x1, LOW, 51], [x1, 0.15, 51], [x0, 0.15, 51]);
    { const F = frame([x1, 42], [x1, 51], LOW, [71, 60]); for (const [a, b, c, d] of [[0, 5, 0, 8.1], [8, 9, 0, 8.1], [5, 8, 4.9, 8.1]]) fbox(B.painted, F, a, b, c, d, 0, 0.05); }
    ctx.solid(x0 - 0.4, x0, z0, 51, 0); ctx.solid(x0 - 0.4, x1, 51, 51.4, 0); ctx.solid(x1, x1 + 0.4, z0, 42, 0);
  }
  // The terrace above: gardens before the state rooms, and a white loggia along the edge.
  function terrace() {
    for (const [a, b, c, d] of [[-E, TX, E, TZ], [E, 62, -E, E], [67, TX, -E, E], [62, 67, -E, 30], [62, 67, 51, E]]) floor(ctx, 'paving', a, b, c, d, 0.15);
    for (const [a, b, c, d] of [[61.7, 62, 30, 51.3], [67, 67.3, 30, 51.3], [62, 67, 51, 51.3]]) { box(B.travertine, a, b, 0.15, 1.1, c, d); box(B.travertine, a - 0.08, b + 0.08, 1.1, 1.24, c - 0.08, d + 0.08, { bottom: true }); ctx.solid(a, b, c, d, 1.24); }
    const h = 5.6, y = 0.15, dia = 0.62, loggia = (P, L, alongX) => {
      const n = Math.round(L / 4.4), rect = (u0, u1, w0, w1) => { const a = P(u0, w0), b = P(u1, w1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
      const bx = (buf, u0, u1, w0, w1, y0, y1) => { const [a, b, c, d] = rect(u0, u1, w0, w1); box(buf, a, b, y0, y1, c, d, { bottom: true }); };
      for (let i = 0; i <= n; i++) for (const w of [0.7, 5.6]) { const p = P((L * i) / n, w); ctx.column(p[0], y, p[1], h, dia, 0, false); }
      for (const w of [0.7, 5.6]) { bx(B.fine, -0.4, L + 0.4, w - 0.36, w + 0.36, y + h, y + h + 0.9); bx(B.fine, -0.5, L + 0.5, w - 0.5, w + 0.5, y + h + 0.72, y + h + 0.9); }
      bx(B.fine, 0, L, 0.55, 0.85, y, 1.05); bx(B.fine, 0, L, 0.48, 0.92, 1.05, 1.18); { const r = rect(0, L, 0.5, 0.9); ctx.solid(r[0], r[1], r[2], r[3], 1.18); }
      const r = rect(-0.4, L + 0.4, 0.3, 6); level(B.coffer, DOWN, r[0], r[1], r[2], r[3], y + h + 0.85); gable(B.roof, B.fine, r[0], r[1], y + h + 0.9, r[2], r[3], { rise: 1.4, over: 0.45, alongX });
    };
    loggia((u, w) => [-E + 0.5 + u, TZ - w], TX + E - 1, true); loggia((u, w) => [TX - w, -E + 0.5 + u], TZ + E - 7.2, false);
    pool(ctx, -3.4, 3.4, 61, 77, 0.6);
    for (const s of both) {
      figure(ctx, s * 6.4, 69, -s * Math.PI / 2, s > 0 ? 'venus' : 'apollo'); for (const [a, b] of [[10, 24], [28, 42]]) for (const z of [61, 77]) hedge(...(s > 0 ? [a, b] : [-b, -a]), z - 0.5, z + 0.5, 0.15);
      for (const x of [14, 32]) { const q = s > 0 ? [x - 3.4, x + 9] : [-x - 9, -x + 3.4]; floor(ctx, 'soil', ...q, 63, 75, 0.2); for (const u of [0.2, 0.8]) tree('oak', q[0] + (q[1] - q[0]) * u, 69, 0.62, 0.15); tree('cypress', (q[0] + q[1]) / 2, 69, 0.62, 0.15); }
    }
    for (const z of [-44, -30, -4, 10, 22]) { box(B.fine, 63.4, 65, 0.15, 0.9, z - 0.8, z + 0.8); level(B.soil, UP, 63.6, 64.8, z - 0.6, z + 0.6, 0.92); ctx.solid(63.4, 65, z - 0.8, z + 0.8, 1); (ctx.shrubs ??= []).push([...ctx.toWorld(64.2, 0.8, z), 0.8]); }
  }

  // North of the court: an audience hall between a library and a dining room, all looking on the terrace.
  function northRooms() {
    const arch = { u0: -2.6, u1: 2.6, v0: 0, v1: 5, rise: 2.6 }, small = (x) => door(x, 1.5, 3.6);
    room(-14, 14, N0, E, 18, 'inner', 'pavon', { n: { doors: [small(-9), arch, small(9)], at: 9.4, wins: [-9, 0, 9].map((x) => win(x, 1.7, 10, 11.6)) }, s: { doors: [arch], out: 'painted', at: 13.4, wins: [win(0, 2.4, 13.8, 14)] }, w: { doors: [door(44.5, 1.6, 3.6)] }, e: { doors: [door(44.5, 1.6, 3.6)] } });
    floor(ctx, 'floor', -14, 14, N0, E); vault(B.coffer, -12.8, 12.8, N0, E, 11.6, 5, false); eaves(-14, 14, N0, E, 18, 4);
    for (const s of both) for (const z of [38.6, 50.4]) { ctx.column(s * 11.2, 0.08, z, 9.6, 1.05, 3, true); box(B.fine, ...(s > 0 ? [10.4, 12.8] : [-12.8, -10.4]), 9.68, 11.6, z - 0.8, z + 0.8, { bottom: true }); }
    for (const [x, z, f, r] of [[-11.4, 41.8, 1, 'general'], [11.4, 41.8, -1, 'magistrate'], [-11.4, 47.4, 1, 'priest'], [11.4, 47.4, -1, 'matron']]) figure(ctx, x, z, f * Math.PI / 2, r); basin(ctx, 0, 44.5, 0.8);
    // the library, with the archive of the emperors
    const lit = [19.5, 26, 32.5];
    room(14, IN, N0, E, H, 'inner', undefined, { n: { doors: [door(26, 1.5, 3.4)], at: 6.6, wins: lit.map((x) => win(x, 1.5, 7.4, 8.8)) }, s: { doors: [door(26, 1.5, 3.4)], out: 'painted' }, e: { doors: [door(44.5, 1.6, 3.6)] }, w: { doors: [door(44.5, 1.3, 3)], out: 'painted' } });
    floor(ctx, 'squares', 14, IN, N0, E); level(B.coffer, DOWN, 14, IN, N0, E, 11); eaves(14, E, N0, E, H, 3);
    const shelf = (x, z, r) => { ctx.push(x, z, r); for (const y of [0.35, 5.2]) { box(B.fine, -1.4, 1.4, y - 0.27, y, 0, 0.7); box(B.wood, -1.25, 1.25, y, y + 3.2, 0, 0.42); for (let k = 0; k < 4; k++) box(B.fresco, -1.1, 1.1, y + 0.2 + k * 0.76, y + 0.66 + k * 0.76, 0.42, 0.46); box(B.fine, -1.5, 1.5, y + 3.2, y + 3.5, 0, 0.6, { bottom: true }); } ctx.solid(-1.4, 1.4, -0.2, 0.7, 4); ctx.pop(); };
    for (const z of [37.4, 40.6, 48.4, 51.6]) { shelf(IN - 1.2, z, -Math.PI / 2); shelf(15.2, z, Math.PI / 2); } for (const x of [18, 21.4, 30.6, 34]) shelf(x, N0 + 1.2, 0);
    box(B.fine, 34.9, IN - 1.2, 4.6, 4.9, N0 + 1.2, E - 1.2, { bottom: true }); for (const [a, b, c, d] of [[34.9, 35, N0 + 1.2, E - 1.2]]) box(B.cast, a, b, 5.8, 5.88, c, d); for (const z of [36.6, 41.9, 47.2, 52.4]) { ctx.column(35.3, 0.08, z, 4.5, 0.5, 4, true); }
    for (const x of [22, 30]) { box(B.wood, x - 1.7, x + 1.7, 0.78, 0.88, 43.4, 45.6, { bottom: true }); for (const a of both) box(B.wood, x + a * 1.5 - 0.08, x + a * 1.5 + 0.08, 0.08, 0.78, 43.6, 45.4); ctx.solid(x - 1.7, x + 1.7, 43.4, 45.6, 0.88); for (let k = 0; k < 4; k++) box(B.stucco, x - 1.3 + k * 0.75, x - 0.75 + k * 0.75, 0.88, 0.96, 44 + (k % 2) * 0.5, 44.12 + (k % 2) * 0.5); }
    // the dining room
    room(-IN, -14, N0, E, H, 'painted', 'giallo', { n: { doors: [door(-26, 2.2, 4.2)], at: 6.6, wins: [-33, -26, -19].map((x) => win(x, 1.5, 7.4, 8.8)) }, s: { doors: [door(-26, 1.5, 3.4)], out: 'painted' }, w: { doors: [door(44.5, 1.6, 3.6)] }, e: { doors: [door(44.5, 1.3, 3)], out: 'painted' } });
    floor(ctx, 'cubes', -IN, -14, N0, E); level(B.coffer, DOWN, -IN, -14, N0, E, 10); eaves(-49, -14, N0, E, H, 3); for (const x of [-33, -29.6, -22.4, -19]) couch(x, 38.4); for (const x of [-34, -18.6]) couch(x, 50); for (const [z, r] of [[41, 'woman'], [48, 'venus']]) figure(ctx, -36, z, Math.PI / 2, r);
    // the heir's own bath at the west corner, between his bedroom and the library
    room(IN, E, N0, E, H, 'painted', 'pavon', { n: { at: 5, wins: [win(43, 1.2, 5.6, 7.4), win(50, 1.2, 5.6, 7.4)] }, w: { at: 5, wins: [win(40, 1.2, 5.6, 7.4), win(48, 1.2, 5.6, 7.4)] }, s: { doors: [door(51.7, 1.1, 2.8)], out: 'painted' }, e: { doors: [door(44.5, 1.3, 3)], out: 'painted' } });
    floor(ctx, 'mosaic', IN, E, N0, E); vault(B.inner, IN + 1.2, E - 1.2, N0, E, 7.4, 3.2, false); pool(ctx, 41, 52, 47.4, 53, 0.7); figure(ctx, 46.5, 37, 0, 'venus'); box(B.fine, 39.4, 40, 0.08, 0.55, 36.4, 42); ctx.solid(39.4, 40, 36.4, 42, 0.55); ctx.push(52.4, 41); basin(ctx, 0, 0, 0.45); ctx.pop();
    // the pantry on the other side, by the dining room and Nero's corridor
    room(-49, -IN, N0, E, H, 'painted', undefined, { n: { at: 5, wins: [win(-43.5, 1.2, 5.6, 7.4)] }, w: { doors: [door(44.5, 1.3, 3)], out: 'painted' }, e: { doors: [door(44.5, 1.3, 2.8)], out: 'painted' } });
    floor(ctx, 'paving', -49, -IN, N0, E); level(B.wood, DOWN, -49, -IN, N0, E, 8); hearth(-47.8, -39.2, 52.4); jars(-47, 36.2, 4, 2); table(-43.5, 38.4, 2.6);
  }
  // West of it: a study and a bedroom either side of a hall that leads out to the terrace.
  function westRooms() {
    const sun = (a, b) => ({ at: 2.4, wins: [a, b].map((z) => win(z, 1.3, 2.8, 5)) });
    room(IN, E, 2, 16, H, 'painted', 'verde', { e: { doors: [door(AX, 2, 4)], out: 'painted' }, w: { doors: [door(AX, 2, 4)], at: 7.4, wins: [win(AX, 1.4, 7.8, 8.4)] }, n: { doors: [door(46.5, 1.4, 3.2)] }, s: { doors: [door(46.5, 1.4, 3.2)] } });
    room(IN, E, 16, N0, H, 'painted', 'pavon', { e: { out: 'painted' }, w: sun(21.5, 28.5), s: { doors: [door(46.5, 1.4, 3.2)] }, n: { doors: [door(51.7, 1.1, 2.8)] } }); room(IN, E, S0, 2, H, 'giallo', 'porfido', { e: { out: 'painted' }, w: sun(-10.5, -3.5), n: { doors: [door(46.5, 1.4, 3.2)] } });
    floor(ctx, 'floor', IN, E, 2, 16); floor(ctx, 'mosaic', IN, E, 16, N0); floor(ctx, 'squares', IN, E, S0, 2); vault(B.coffer, IN + 1.2, E - 1.2, 3.2, 14.8, 7.6, 3.4, true); vault(B.inner, IN + 1.2, E - 1.2, 16, N0, 6.2, 3.6, false); vault(B.inner, IN + 1.2, E - 1.2, S0, 2, 6.2, 3.6, false); eaves(IN, E, S0, N0, H, 3);
    figure(ctx, 41.4, 13.2, Math.PI, 'minerva'); figure(ctx, 51.6, 13.2, Math.PI, 'general', true);
    // the heir's bed on a low step, and a chest at its foot
    box(B.fine, 43.4, 49.6, 0.08, 0.26, 28.6, 32.8); ctx.solid(43.4, 49.6, 28.6, 32.8, 0.26); box(B.wood, 45.3, 47.7, 0.26, 0.75, 29.4, 32.6); box(B.porfido, 45.35, 47.65, 0.75, 0.95, 29.45, 32.2); box(B.fine, 45.5, 47.5, 0.95, 1.12, 31.7, 32.5); box(B.wood, 45.2, 47.8, 0.26, 1.7, 32.5, 32.7); ctx.solid(45.2, 47.8, 29.3, 32.8, 1); figure(ctx, 41, 31, Math.PI, 'priest');
    // the study: a table, a chair, rolls in a cupboard; Marcus wrote and read whenever he was let alone
    box(B.wood, 44.6, 48.4, 0.8, 0.9, -8.6, -7, { bottom: true }); for (const s of both) box(B.wood, 46.5 + s * 1.6 - 0.1, 46.5 + s * 1.6 + 0.1, 0.08, 0.8, -8.4, -7.2); ctx.solid(44.6, 48.4, -8.6, -7, 0.9); for (let k = 0; k < 4; k++) box(B.stucco, 45 + k * 0.8, 45.6 + k * 0.8, 0.9, 0.98, -8 + (k % 2) * 0.4, -7.9 + (k % 2) * 0.4); box(B.wood, 46.1, 46.9, 0.08, 0.55, -10.4, -9.6); box(B.wood, 46.1, 46.9, 0.55, 1.2, -10.5, -10.4); ctx.solid(46.1, 46.9, -10.5, -9.6, 1);
    for (const x of [42, 51]) { box(B.wood, x - 1.3, x + 1.3, 0.08, 3, S0 + 1.2, S0 + 1.8); for (let k = 0; k < 3; k++) box(B.fresco, x - 1.15, x + 1.15, 0.4 + k * 0.85, 0.95 + k * 0.85, S0 + 1.8, S0 + 1.84); ctx.solid(x - 1.3, x + 1.3, S0, S0 + 1.9, 3); } figure(ctx, 46.5, S0 + 2.4, 0, 'orator');
  }
  // Nero's corridor down the whole east side, with the way in from the square before the Domus Flavia.
  function longCorridor() {
    const slits = []; for (let z = -51; z < 54; z += 6) if (Math.abs(z - AX) > 3) slits.push(win(z, 0.7, 3.5, 3.9)); const way = door(AX, 2, 3.9, 0.9);
    room(-E, -49, -E, E, H, 'painted', 'porfido', { e: { doors: [way], at: 4.9, wins: [] , out: 'imperial' }, w: { doors: [door(-40, 1.6, 3), way, door(44.5, 1.3, 2.8)] }, n: { doors: [door(-52, 1.3, 3)] }, s: { doors: [door(-52, 1.3, 3)] } });
    for (const w of slits) { const F = frame([-E, -E], [-E, E], 0, [-52, 0]), u = (w.u0 + w.u1) / 2 + E; fbox(B.dress, F, u - 0.9, u + 0.9, 3.2, 3.4, 0, 0.2); fbox(B.void, F, u - 0.7, u + 0.7, 3.4, 4.6, 0, 0.04); for (const y of [7.4]) { fbox(B.dress, F, u - 0.95, u + 0.95, y - 0.2, y, 0, 0.2); fbox(B.void, F, u - 0.75, u + 0.75, y, y + 2.2, 0, 0.04); fbox(B.dress, F, u - 0.95, u + 0.95, y + 2.2, y + 2.4, 0, 0.12); } }
    floor(ctx, 'mosaic', -E, -49, -E, E); vault(B.coffer, -53.8, -50.2, -E, E, 4.6, 1.8, false); eaves(-E, -49, -E, E, H, 1.2);
    for (const z of [-46, -28, -20, -6, 22, 34, 46]) { box(B.fine, -53.8, -53.68, 2.5, 4.4, z - 1.3, z + 1.3); box(B.fresco, -53.7, -53.64, 2.65, 4.25, z - 1.15, z + 1.15); }
    for (const z of [-33, -13, 0, 18, 40]) { box(B.cast, -50.32, -50.2, 2.6, 3, z - 0.1, z + 0.1); }
    // the entrance hall, and a porch before it
    room(-49, -IN, 2, 16, H, 'inner', 'verde', { e: { doors: [way] }, w: { doors: [door(AX, 2, 4)], out: 'painted', at: 7.4, wins: [win(AX, 1.4, 7.8, 8.4)] }, n: { doors: [door(-41, 1.1, 2.7)] }, s: { doors: [door(-41, 1.1, 2.7)] } }); floor(ctx, 'floor', -49, -IN, 2, 16); vault(B.coffer, -47.8, -39.2, 3.2, 14.8, 7.2, 3.6, true); for (const s of both) figure(ctx, -45.6, AX + s * 4.6, s > 0 ? Math.PI : 0, s > 0 ? 'captain' : 'general');
    // a waiting room on one side of it, the doorkeepers on the other
    for (const [a, b, k] of [[S0, 2, 'n'], [16, N0, 's']]) { room(-49, -IN, a, b, H, 'painted', 'giallo', { [k]: { doors: [door(-41, 1.1, 2.7)] }, e: { out: 'painted' }, w: { out: 'painted', at: 5, wins: [win((a + b) / 2, 1.2, 5.6, 7.2)] } }); floor(ctx, k === 'n' ? 'cubes' : 'mosaic', -49, -IN, a, b); level(B.coffer, DOWN, -49, -IN, a, b, 8); box(B.travertine, -47.8, -47.1, 0.08, 0.55, a + 2, b - 2); ctx.solid(-47.8, -47.1, a + 2, b - 2, 0.55); }
    figure(ctx, -43.5, S0 + 2.4, 0, 'pax'); table(-43.5, 26, 2.4); box(B.wood, -40.6, -39.3, 0.08, 1.1, 30, 32.6); ctx.solid(-40.6, -39.3, 30, 32.6, 1.1); eaves(-49, -IN, S0, N0, H, 2.4); lining(ctx, 'painted', [-IN, S0], [-IN, 2], [-45, 0], H); lining(ctx, 'painted', [-IN, 16], [-IN, N0], [-45, 20], H);
    box(B.travertine, -60, -E, -0.5, 0.15, AX - 6, AX + 6); ctx.solid(-60, -E, AX - 6, AX + 6, 0.15); for (const z of [-5.1, -2.2, 2.2, 5.1]) ctx.column(-59.2, 0.15, AX + z, 5.6, 0.64, 1, true); box(B.fine, -59.7, -E, 5.75, 6.8, AX - 5.7, AX + 5.7, { bottom: true }); gable(B.roof, B.fine, -59.8, -E, 6.8, AX - 5.8, AX + 5.8, { rise: 1.8, over: 0.35, alongX: true });
  }
  // South of the court: a banqueting hall between closed rooms, along the broad corridor.
  function southRooms() {
    const z0 = -37, c = [0, -26], side = (x) => door(x, 1.5, 3.4);
    room(-14, 14, z0, S0, 16, 'inner', 'giallo', { n: { doors: [side(-9), door(0, 2.4, 4.6), side(9)], out: 'painted', at: 9.6, wins: [-9, 0, 9].map((x) => win(x, 1.6, 10, 11.4)) }, s: { doors: [door(0, 2, 3.6, 1.4)] } }); floor(ctx, 'floor', -14, 14, z0, S0); level(B.coffer, DOWN, -14, 14, z0, S0, 14.2); eaves(-14, 14, z0, S0, 16, 3.4);
    for (const s of both) { for (const z of [-33.4, -29, -24, -19.6]) ctx.column(s * 11, 0.08, z, 12.4, 1.1, 2, true); box(B.fine, ...(s > 0 ? [10.3, 12.8] : [-12.8, -10.3]), 12.48, 14.2, z0 + 1.2, S0 - 1.2, { bottom: true }); for (const z of [-32, -26.5, -21]) couch(s * 7, z); figure(ctx, s * 5.4, z0 + 2.2, 0, s > 0 ? 'hercules' : 'mercury', true); }
    // two rooms on either side, each with a door to the court and one to the corridor
    for (const [a, b, x, fl, dado] of [[-49, -26, -32, 'squares', 'verde'], [-26, -14, -20, 'cubes', 'giallo'], [14, 26, 20, 'paving', undefined], [26, E, 32, 'mosaic', 'porfido']]) {
      const d = door(x, 1.05, 2.2, 0.9), lit = { at: 6, wins: [win(x, 1.1, 6.8, 8.6)] }; room(a, b, z0, S0, H, 'painted', dado, { n: { doors: [d], out: 'painted', ...lit }, s: { doors: [d], out: 'painted' }, ...(b === E ? { w: { at: 6, wins: [win(-30, 1.2, 6.8, 8.6), win(-22, 1.2, 6.8, 8.6)] } } : {}) });
      floor(ctx, fl, a, b, z0, S0); level(B.coffer, DOWN, a, b, z0, S0, 10);
    }
    for (const [a, b] of [[-49, -14], [14, E]]) eaves(a, b, z0, S0, H, 3);
    // the shrine of the household gods; a small dining room; the kitchen store; the clerks who kept the emperor's letters
    box(B.fine, -45.4, -42.6, 0.08, 1.2, -27.6, -25.4); box(B.fine, -45.6, -42.4, 1.2, 1.4, -27.8, -25.2); ctx.solid(-45.4, -42.6, -27.6, -25.4, 1.4); for (const [z, r] of [[-32.5, 'minerva'], [-26.5, 'jupiter'], [-20.5, 'mercury']]) figure(ctx, -47, z, Math.PI / 2, r, r === 'mercury'); figure(ctx, -28.4, -26.5, -Math.PI / 2, 'priest');
    for (const z of [-31.5, -22.5]) couch(-23.2, z); couch(-16.8, -26.8);
    jars(15.9, -34.6, 2, 5); jars(23.1, -34.6, 2, 5); table(23, -20.4, 2.2);
    for (const x of [40, 46]) for (const z of [-31, -23]) table(x, z, 2.8, true); for (const z of [-34, -30, -26, -22, -18.6]) { box(B.wood, 53.2, 53.8, 0.08, 3, z - 1.3, z + 1.3); for (let k = 0; k < 3; k++) box(B.fresco, 53.14, 53.2, 0.4 + k * 0.85, 0.95 + k * 0.85, z - 1.15, z + 1.15); ctx.solid(53, 53.8, z - 1.3, z + 1.3, 3); } figure(ctx, 28.4, -34.4, 0, 'orator');
    lining(ctx, 'painted', [-14, z0], [14, z0], c, 8.4, [door(14, 2, 3.6, 1.4)]);
    // the corridor
    floor(ctx, 'mosaic', -49, E, -43, z0); vault(B.inner, -49, E, -43, z0, 5, 2.4, true); lining(ctx, 'painted', [-49, -43], [E, -43], [0, -50], 7.6, [door(-20.1 + 49, 1.1, 2.6)]);
    wall(ctx, [E, -43], [E, z0], [40, -40], 9, { doors: [door(3, 1.6, 3)], at: 5.4, wins: [], out: 'imperial', inn: 'painted', trim: false }); lining(ctx, 'painted', [-49, -43], [-49, z0], [-52, -40], 7.6, [door(3, 1.6, 3)]); eaves(-49, E, -E, z0, 9, 2.6);
  }
  // Things to furnish the working rooms with: a table with rolls or bowls, wine jars, and a brick hearth.
  function table(x, z, w, rolls) {
    box(B.wood, x - w / 2, x + w / 2, 0.78, 0.88, z - 0.6, z + 0.6, { bottom: true }); for (const s of both) box(B.wood, x + s * (w / 2 - 0.2) - 0.08, x + s * (w / 2 - 0.2) + 0.08, 0.08, 0.78, z - 0.5, z + 0.5); ctx.solid(x - w / 2, x + w / 2, z - 0.6, z + 0.6, 0.88);
    for (let k = 0; k < 4; k++) { const u = x - w / 2 + 0.3 + (k * (w - 0.6)) / 4; box(rolls ? B.stucco : B.roof, u, u + (rolls ? 0.45 : 0.22), 0.88, rolls ? 0.95 : 1.02, z - 0.2 + (k % 2) * 0.25, z - 0.08 + (k % 2) * 0.25 + (rolls ? 0 : 0.1)); }
    if (rolls) { box(B.wood, x - 0.35, x + 0.35, 0.08, 0.52, z - 1.6, z - 1); ctx.solid(x - 0.35, x + 0.35, z - 1.6, z - 1, 0.52); }
  }
  function jars(x, z, nx, nz) { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) turn(B.roof, [[0.12, 0.05], [0.34, 0.45], [0.4, 0.85], [0.2, 1.2], [0.15, 1.42], [0.22, 1.5]], { n: 10, x: x + i * 0.95, z: z + k * 0.95 }); ctx.solid(x - 0.4, x + nx * 0.95 - 0.55, z - 0.4, z + nz * 0.95 - 0.55, 1.5); }
  function hearth(x0, x1, z) { box(B.brick, x0, x1, 0.08, 0.95, z, z + 1.4); box(B.travertine, x0, x1, 0.95, 1.05, z - 0.06, z + 1.4); for (let x = x0 + 0.8; x < x1 - 0.8; x += 1.9) { box(B.void, x - 0.4, x + 0.4, 0.15, 0.65, z - 0.02, z); turn(B.cast, [[0.16, 1.05], [0.3, 1.2], [0.27, 1.45], [0.31, 1.5]], { n: 12, x: x + 0.3, z: z + 0.6 }); } ctx.solid(x0, x1, z, z + 1.4, 1.05); }
  // Eighteen vaulted rooms in a row, the quarters of the guard, behind a portico on the south.
  function guardRooms() {
    const n = 18, x0 = -49, L = (E - x0) / n, z0 = -E, z1 = -43, X = (i) => x0 + (i + 0.5) * L, mid = 5;
    wall(ctx, [x0, z0], [E, z0], [0, -49], 9, { doors: Array.from({ length: n }, (_, i) => door((i + 0.5) * L, 1.1, 2.6)), at: 5.2, wins: Array.from({ length: n }, (_, i) => win((i + 0.5) * L, 0.6, 6.6, 7.4)), out: 'painted', inn: 'painted', t: 0.8, trim: false });
    wall(ctx, [x0, z1], [E, z1], [0, -49], 9, { doors: [door(X(4) + 49, 1.1, 2.6)], inn: 'painted', t: 0.6, trim: false }); wall(ctx, [E, z0], [E, z1], [0, -49], 9, { inn: 'painted', out: 'imperial', t: 0.4, trim: false });
    floor(ctx, 'paving', x0, E, z0, z1);
    for (let i = 0; i < n; i++) {
      const x = X(i), a = x - L / 2, b = x + L / 2; if (i) { box(B.painted, a - 0.25, a + 0.25, 0, 5.4, z0 + 0.8, z1 - 0.6); ctx.solid(a - 0.25, a + 0.25, z0 + 0.8, z1 - 0.6, 5.4); }
      vault(i === mid + 5 ? B.fresco : B.inner, a + (i ? 0.25 : 0), b - 0.25, z0 + 0.8, z1 - 0.6, 3.2, 1.9, false); if (i === 4) continue; // the fifth is the way through
      const s = i % 2 ? 1 : -1; for (const z of [-46, -50.4]) { const q = [x + s * 1.75 - 0.5, x + s * 1.75 + 0.5]; box(B.wood, ...q, 0.35, 0.5, z - 1, z + 1, { bottom: true }); for (const e of both) box(B.wood, ...q, 0.08, 0.35, z + e * 0.9 - 0.06, z + e * 0.9 + 0.06); box(B.porfido, q[0] + 0.03, q[1] - 0.03, 0.5, 0.62, z - 0.95, z + 0.6); ctx.solid(...q, z - 1, z + 1, 0.62); }
      const w = x - s * 2.2; box(B.wood, w - 0.35, w + 0.35, 0.08, 0.7, -46.6, -45.2); ctx.solid(w - 0.35, w + 0.35, -46.6, -45.2, 0.7); for (let k = 0; k < 3; k++) box(B.wood, w - 0.02 - s * 0.1, w + 0.02 - s * 0.1, 0.08, 2.5, -49.4 - k * 0.4, -49.36 - k * 0.4); // a chest, and spears against the wall
    }
    const m = 24, y = 0.15, h = 4.4, zc = -E - 5.4; floor(ctx, 'paving', x0 - 6, E, zc - 0.7, z0, y);
    for (let i = 0; i <= m; i++) ctx.column(x0 - 5.4 + ((E - x0 + 4.8) * i) / m, y, zc, h, 0.52, 0, false); box(B.fine, x0 - 6, E, y + h, y + h + 0.75, zc - 0.34, zc + 0.34, { bottom: true });
    facing(B.roof, UP, [x0 - 6, 5.3, zc - 0.7], [E, 5.3, zc - 0.7], [E, 6.5, z0], [x0 - 6, 6.5, z0]); facing(B.wood, DOWN, [x0 - 6, 5.25, zc - 0.6], [E, 5.25, zc - 0.6], [E, 6.4, z0], [x0 - 6, 6.4, z0]);
  }
  // The great court: a colonnade all round a garden, with a long pool on the axis of the audience hall.
  function court() {
    peristyle(ctx, -IN, IN, S0, N0, { m: 6, colH: 6.4, tints: [3, 0], pitch: 4.25, mid: null }); const cross = (a, b, c, d) => floor(ctx, 'paving', a, b, c, d, 0.06);
    cross(-31.4, 31.4, 7, 11); cross(-2.6, 2.6, -9.4, 27.4); cross(-31.4, 31.4, -9.4, -7.4); cross(-31.4, 31.4, 25.4, 27.4); ctx.push(0, AX); basin(ctx, 0, 0, 1.1); ctx.pop();
    for (const s of both) for (const t of both) {
      const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), Z = (a, b) => (t > 0 ? [AX + a, AX + b] : [AX - b, AX - a]); hedge(...X(4, 30.4), ...Z(3, 4)); hedge(...X(4, 30.4), ...Z(14.6, 15.6)); hedge(...X(4, 5), ...Z(5, 14)); hedge(...X(29.4, 30.4), ...Z(5, 14));
      for (const x of [10, 24]) tree('oak', s * x, AX + t * 9.4, 0.7); tree('cypress', s * 17, AX + t * 9.4, 0.7); figure(ctx, s * 17, AX + t * 5.6, t > 0 ? Math.PI : 0, s > 0 ? (t > 0 ? 'mercury' : 'venus') : t > 0 ? 'castor' : 'woman', t > 0);
    }
  }
  // The yard on the south, and at its corner an oval pond with steps going down into it, for fish.
  function yard() {
    const cx = -40, cz = -69, n = 28, P = (r, k) => { const a = (k * 2 * Math.PI) / n; return [cx + Math.cos(a) * (r + 4), cz + Math.sin(a) * r]; };
    for (let k = 0; k < n; k++) { const ring = (r0, y0, r1, y1, buf, d) => { const [a, b, c, e] = [P(r0, k), P(r0, k + 1), P(r1, k + 1), P(r1, k)]; facing(buf, d, [a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [e[0], y1, e[1]]); }, m = P(1, k + 0.5), out = [m[0] - cx, 0, m[1] - cz], back = [-out[0], 0, -out[2]];
      ring(5, 0, 5, 0.7, B.travertine, out); ring(5, 0.7, 4.4, 0.7, B.travertine, UP); ring(4.4, 0.7, 4.4, 0.52, B.travertine, back); ring(4.4, 0.52, 3.9, 0.52, B.travertine, UP); ring(3.9, 0.52, 3.9, 0.36, B.travertine, back); ring(3.9, 0.36, 0, 0.36, B.pool, UP); }
    for (const [a, b] of [[8.8, 1.8], [7.4, 3.6], [4.6, 4.7]]) ctx.solid(cx - a, cx + a, cz - b, cz + b, 1);
    statue(B, cx, 0.2, cz, 1.7, Math.PI, 'mercury'); for (const x of [-10, 12, 34]) { tree('oak', x, -70, 0.8); box(B.travertine, x + 7, x + 10, 0, 0.5, -70.4, -69.6); ctx.solid(x + 7, x + 10, -70.4, -69.6, 0.5); }
  }
  function surfaces() {
    deco([-49, -37], [E, -37], [0, -20], [[49, 2], [17, 1.4], [29, 1.4], [69, 1.4], [81, 1.4]], { dado: 'giallo' }); deco([-49, -43], [E, -43], [0, -50], [[(4.5 * 104) / 18, 1.1]], { dado: 'giallo' }); // the broad corridor
    deco([-IN, S0], [IN, S0], [0, -30], [[29, 1.5], [IN, 2.4], [47, 1.5], [6, 1.4], [18, 1.4], [58, 1.4], [70, 1.4]]); deco([-IN, N0], [IN, N0], [0, 45], [[12, 1.5], [IN, 2.6], [64, 1.5]]); // round the court
    for (const s of both) deco([s * IN, S0], [s * IN, N0], [s * 50, 0], [[AX - S0, 2]]);
    for (const [a, b, c, q] of [[[-36.8, 35.2], [-36.8, 53.8], [-60, 45], [[9.3, 1.3]]], [[-15.2, 35.2], [-15.2, 53.8], [0, 45], [[9.3, 1.6]]], [[-36.8, 35.2], [-15.2, 35.2], [-26, 20], [[10.8, 1.5]]]]) deco(a, b, c, q, { dado: 'giallo', step: 4.4, w: 0.06 });
    for (const [z0, z1, z] of [[17.2, 32.8, N0], [S0 + 1.2, 0.8, 1.5]]) deco([39.2, z0], [39.2, z1], [20, 0], [], { step: 3.9, w: 0.06, dado: z === N0 ? 'pavon' : 'porfido' });
    deco([-50.2, -53.8], [-50.2, 53.8], [-40, 0], [[AX + 53.8, 2], [13.8, 1.6], [98.3, 1.3]], { w: 0.06 });
    pilasters([-E, E], [-14, E], [0, 40], H, [[3, 1.3], [29, 2.2], [22, 1.5], [36, 1.5]]); pilasters([14, E], [E, E], [0, 40], H, [[12, 1.5], [5.5, 1.5], [18.5, 1.5]]); pilasters([-14, E], [14, E], [0, 40], 18, [[14, 2.6], [5, 1.7], [23, 1.7]]);
    pilasters([E, S0 - 21], [E, E], [0, 0], H, [[46, 2], [26.5, 1.3], [33.5, 1.3], [58.5, 1.3], [65.5, 1.3]]); pilasters([-E, -E], [-E, E], [0, 0], H, Array.from({ length: 18 }, (_, i) => [4 + i * 6, 0.1]).concat([[AX + E, 6]]), 6);
  }
}
