import { box, gable, statue } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing, band, beam } from './vestals.js';

// The Claudium, the precinct of the Deified Claudius as Vespasian completed it: a terrace of 177.6 by
// 199.8 m on the end of the Caelian, held up by a rough travertine front with shops towards the Palatine,
// vaulted rooms towards the Colosseum and Nero's wall of fountain niches on the east. On top a portico
// 9.5 m wide, a garden of hedges in a U, and the temple. The walls are known from their remains; portico,
// gateways, stairs and the look of the temple are restored from fragments and the marble plan.
//
// +z points west, to the Palatine; -x north, to the Colosseum; y = 0 is the top of the terrace.

const X = 100, Z = 89, CX = 90.5, CZ = 79.5, FL = 0.15;                      // outside, colonnade, floor of the portico
const COLH = 8.04, WALL = 11.6;                                              // columns and back wall of the portico
export const FOOT = { west: 33, north: 30, east: 36, south: 45, top: 50 };   // street levels, metres above the sea
const DW = FOOT.top - FOOT.west, DN = FOOT.top - FOOT.north, DE = FOOT.top - FOOT.east, DS = FOOT.top - FOOT.south;
const DEEP = 6.6, T = 1.1, SHOP = 5.2;                                       // the shops in the terrace: depth, wall, height
const both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0], OUTER = [-X, X, -Z, Z], COLS = [-CX, CX, -CZ, CZ];
const rnd = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };

export function claudius(ctx, temple) {
  const B = ctx.bufs;
  terrace(); west(); north(); east(); south(); garden();
  ctx.push(0, -14); temple(ctx, { w: 22.5, d: 52, podium: 4.2, colH: 17.68, cols: 6, porch: 3, steps: 20, text: 'DIVO CLAVDIO AVGVSTO S P Q R', cult: { who: ['magistrate'], h: 6, order: 'columns', tint: 2, panel: 'verde', floor: 'cubes', niches: ['woman', 'priest'] } }); ctx.pop();

  // floor, portico and the ground the walker stands on
  function terrace() {
    const inner = [-85, 85, -74, 74];
    band(B.paving, OUTER, FL, [-CX + 0.7, CX - 0.7, -CZ + 0.7, CZ - 0.7], FL); band(B.travertine, [-CX + 0.7, CX - 0.7, -CZ + 0.7, CZ - 0.7], 0.06, inner, 0.06); beam(B.fine, [-CX + 0.6, CX - 0.6, -CZ + 0.6, CZ - 0.6], -0.2, FL, 0.1);
    // the terrace is solid, but for the shops in its western and northern edges
    const full = (a, b, c, d) => ctx.solid(a, b, c, d, FL), over = (a, b, c, d, thick) => ctx.solidFrame(frame([a, c], [b, c], 0, [0, -999]), 0, b - a, 0, d - c, FL, thick);
    full(-X, X, 74, 82); over(-X, X, 82, Z, DW - SHOP); full(-93, -85, -Z, 82); over(-X, -93, -Z, 82, DN - SHOP); full(-93, X, -Z, -74); full(85, X, -74, 82);
    const nx = 44, nz = 39, gap = (v, w) => Math.abs(v) < w;
    for (let i = 0; i <= nx; i++) for (const s of both) { const x = -CX + (2 * CX * i) / nx; if (!(s > 0 && gap(x, 12))) post(x, s * CZ); }
    for (let i = 1; i < nz; i++) for (const s of both) { const z = -CZ + (2 * CZ * i) / nz; if (!(s < 0 && gap(z, 12))) post(s * CX, z); }
    function post(x, z) { ctx.column(x, FL, z, COLH, 0.86, 6, true); ctx.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, COLH); }
    const y = FL + COLH; beam(B.fine, COLS, y, y + 0.85, 0.42); beam(B.fine, COLS, y + 0.85, y + 1.15, 0.62);
    band(B.wood, OUTER, y + 0.5, COLS, y + 0.5, DOWN); band(B.roof, OUTER, WALL + 0.35, [-CX + 0.95, CX - 0.95, -CZ + 0.95, CZ - 0.95], y + 1.1);
  }

  // One side of the portico's back wall, painted inside, with a doorway `gate` metres wide in the middle.
  // Outside, pilasters and a cornice; `w` sets how far apart, so they stand over those of the wall below.
  function back(F, buf, gate, high = 6, w = 6.4) {
    const m = F.L / 2, o = gate ? [{ u0: m - gate / 2, u1: m + gate / 2, v0: 0, v1: high }] : [], G = { ...F, y0: 0, back: !F.back };
    const at = { ...F, y0: 0, P: (u, v, w) => { const p = F.P(u, 0, w); return [p[0], v, p[2]]; } };
    panel(buf, at, 0, F.L, 0, WALL, o); const In = { ...at, back: !at.back };
    panel(B.fresco, In, 0, F.L, 0, 1.9, o.map((e) => ({ ...e, v1: 1.9 })), -0.8); panel(B.fine, In, 0, F.L, 1.9, 2.1, o.map((e) => ({ ...e, v0: 1.9, v1: 2.1 })), -0.8); panel(B.painted, In, 0, F.L, 2.1, WALL, o.map((e) => ({ ...e, v0: 2.1 })), -0.8);
    for (const e of o) reveal(B.fine, at, e, 0, -0.8);
    q(B.travertine, at, [0, WALL, 0.3], [F.L, WALL, 0.3], [F.L, WALL + 0.35, 0.3], [0, WALL + 0.35, 0.3]); q(B.travertine, at, [0, WALL, 0], [F.L, WALL, 0], [F.L, WALL, 0.3], [0, WALL, 0.3], 't'); q(B.travertine, at, [0, WALL + 0.35, 0.3], [F.L, WALL + 0.35, 0.3], [F.L, WALL + 0.35, -0.8], [0, WALL + 0.35, -0.8], 't');
    const n = Math.round(F.L / w), clear = gate > 4 ? 13.5 : gate ? 4 : 0; fbox(B.travertine, at, 0, F.L, WALL - 1.5, WALL - 0.95, 0, 0.24); fbox(B.travertine, at, 0, F.L, WALL - 0.3, WALL, 0, 0.55); if (!gate) fbox(B.travertine, at, 0, F.L, 0, 0.7, 0, 0.24); else for (const [a, b] of [[0, m - clear], [m + clear, F.L]]) fbox(B.travertine, at, a, b, 0, 0.7, 0, 0.24);
    for (let i = 0; i <= n; i++) { const u = Math.min(F.L - 0.4, Math.max(0.4, (i * F.L) / n)); if (Math.abs(u - m) < clear) continue; fbox(B.travertine, at, u - 0.4, u + 0.4, 0.7, WALL - 2, 0, 0.2); fbox(B.travertine, at, u - 0.55, u + 0.55, WALL - 2, WALL - 1.5, 0, 0.32); }
    const cut = [0, ...o.flatMap((e) => [e.u0, e.u1]), F.L]; for (let i = 0; i < cut.length; i += 2) ctx.solidFrame(F, cut[i], cut[i + 1], -0.8, 0, WALL, WALL + 0.3);
    return at;
  }

  // A shop in the foot of the terrace: a vault, a counter and shelves.
  function shop(F, o, k) {
    const a = o.u0 - 0.5, b = o.u1 + 0.5, m = (a + b) / 2, D = -DEEP, r = (b - a) / 2, n = 6, V = (i) => { const t = Math.PI * (1 - i / n); return [m + r * Math.cos(t), SHOP - r * 0.8 + r * 0.75 * Math.sin(t)]; };
    q(B.shadePlaster, F, [a, 0, D], [b, 0, D], [b, SHOP, D], [a, SHOP, D]); for (const u of [a, b]) q(B.shadePlaster, F, [u, 0, -T], [u, 0, D], [u, SHOP, D], [u, SHOP, -T], 's'); q(B.paving, F, [a, 0.08, 0], [b, 0.08, 0], [b, 0.08, D], [a, 0.08, D], 't');
    for (let i = 0; i < n; i++) { const p = V(i), s = V(i + 1); q(B.stucco, F, [p[0], p[1], -T], [s[0], s[1], -T], [s[0], s[1], D], [p[0], p[1], D], 't'); }
    fbox(B.stucco, F, o.u0, m + 0.35, 0, 0.95, -T - 0.7, -T); fbox(B.fine, F, o.u0, m + 0.4, 0.95, 1.02, -T - 0.75, -T + 0.05); ctx.solidFrame(F, o.u0, m + 0.35, -T - 0.7, -T, 1.02 - (F.drop ?? 0), 1.1);
    for (const v of [1.3, 1.9]) fbox(B.wood, F, a + 0.2, b - 0.2, v, v + 0.05, D, D + 0.35);
    for (let i = 0; i < 4; i++) fbox(k % 2 ? B.brick : B.bronze, F, a + 0.4 + i * 0.6, a + 0.65 + i * 0.6, 1.95, 2.25, D + 0.05, D + 0.28);
    const y = SHOP - F.drop; for (const [c, d] of [[a - 0.4, a], [b, b + 0.4]]) ctx.solidFrame(F, c, d, D, 0, y, SHOP + 0.5); for (const [c, d] of [[a, o.u0], [o.u1, b]]) ctx.solidFrame(F, c, d, -T, 0, y, SHOP + 0.5); ctx.solidFrame(F, a, b, D - 0.4, D, y, SHOP + 0.5);
  }
  function shut(F, u0, u1) { ctx.solidFrame(F, u0, u1, -DEEP, 0, 0); } // a bay nobody can enter
  function dim(F, o, deep, buf = B.shade) { reveal(B.shadePlaster, F, o, -0.02, -deep); const h = o.v1 + (o.rise ?? 0); q(buf, F, [o.u0, o.v0, -deep], [o.u1, o.v0, -deep], [o.u1, h, -deep], [o.u0, h, -deep]); }

  // The travertine front: flat-headed openings below, arches above, and half-worked pilasters of which only the capitals were ever finished.
  function west() {
    const F = { ...frame([-X, Z], [X, Z], -DW, [0, 0]), drop: DW }, C = 15, n = 17, w = (X - C) / n;
    for (const s of both) for (let i = 0; i < n; i++) {
      const u0 = s < 0 ? i * w : X + C + i * w, u1 = u0 + w, m = (u0 + u1) / 2, lo = { u0: m - 1.45, u1: m + 1.45, v0: 0, v1: 4.3 }, up = { u0: m - 1.45, u1: m + 1.45, v0: 8.3, v1: 12.1, rise: 1.45 };
      panel(B.travertine, F, u0, u1, 0, 7.9, [lo]); panel(B.travertine, F, u0, u1, 7.9, DW, [up]); reveal(B.travertine, F, lo, 0, -T); reveal(B.travertine, F, up, 0, -T);
      for (let k = 0; k < 5; k++) fbox(B.travertine, F, lo.u0 + k * 0.58 + 0.02, lo.u0 + (k + 1) * 0.58 - 0.02, 4.3, 5.35, 0, 0.1 + 0.16 * rnd(u0 * 3 + k)); // the wedges of the flat arch, left rough
      const kk = 9; for (let k = 0; k < kk; k++) { const a = Math.PI * (1 - (k + 0.04) / kk), b = Math.PI * (1 - (k + 0.96) / kk), P = (r, t, o) => [m + r * Math.cos(t), 12.1 + r * Math.sin(t), o], e = 0.08 + 0.18 * rnd(u0 * 7 + k); q(B.travertine, F, P(1.45, a, e), P(1.45, b, e), P(2.25, b, e), P(2.25, a, e)); q(B.travertine, F, P(2.25, a, 0), P(2.25, b, 0), P(2.25, b, e), P(2.25, a, e), 't'); q(B.travertine, F, P(1.45, a, e), P(1.45, b, e), P(1.45, b, 0), P(1.45, a, 0), 't'); }
      const open = i % 3 !== 1 && i > 1 && i < n - 1 ? 1 : 0;
      if (open) shop(F, lo, i); else { shut(F, u0, u1); fbox(B.door, F, lo.u0, lo.u1, 0, 4.3, -T - 0.1, -T); }
      dim(F, up, 3.2, B.shadePlaster); fbox(B.travertine, F, up.u0, up.u1, 8.3, 9.2, -0.5, -0.15);
      if (open) { ctx.solidFrame(F, u0, lo.u0 - 0.85, -DEEP, 0, 0); ctx.solidFrame(F, lo.u1 + 0.85, u1, -DEEP, 0, 0); }
    }
    for (const s of both) for (let i = 0; i <= n; i++) { // the pilasters: rough drums, finished Doric capitals
      const u = s < 0 ? i * w : X + C + i * w;
      for (const [v0, v1] of [[0, 6.5], [8.6, 14.1]]) {
        const k = Math.round((v1 - v0) / 0.92), h = (v1 - v0) / k;
        for (let j = 0; j < k; j++) { const r = rnd(u * 5 + j + v0), hw = 0.52 + 0.14 * rnd(u + j * 3 + v0); fbox(B.travertine, F, u - hw, u + hw, v0 + j * h + 0.03, v0 + (j + 1) * h - 0.03, 0, 0.32 + 0.3 * r); }
        fbox(B.travertine, F, u - 0.5, u + 0.5, v1, v1 + 0.45, 0, 0.42); fbox(B.travertine, F, u - 0.66, u + 0.66, v1 + 0.45, v1 + 0.75, 0, 0.6);
      }
    }
    for (const [a, b] of [[0, X - C], [X + C, 2 * X]]) for (const [v0, v1, e] of [[7.25, 7.9, 0.45], [7.9, 8.3, 0.7], [14.85, 15.6, 0.45], [15.6, 16.1, 0.8]]) fbox(B.travertine, F, a, b, v0, v1, 0, e);
    back(F, B.travertine, 12, 8.6, 5);
    ctx.push(0, Z); stairs(C, DW, 0.52); gateway(13.22); ctx.pop();
  }

  // Towards the Colosseum: three tiers of brick-faced vaulted rooms with a level front, the lowest let as shops.
  function north() {
    const F = { ...frame([-X, -Z], [-X, Z], -DN, [0, 0]), drop: DN }, C = 13, n = 15, w = (Z - C) / n;
    for (const s of both) for (let i = 0; i < n; i++) {
      const u0 = s < 0 ? i * w : Z + C + i * w, m = u0 + w / 2, lo = { u0: m - 1.6, u1: m + 1.6, v0: 0, v1: 2.7, rise: 1.6 }, mid = { u0: m - 1.5, u1: m + 1.5, v0: 7.4, v1: 10.6, rise: 1.5 }, up = { u0: m - 0.8, u1: m + 0.8, v0: 14.6, v1: 16.2, rise: 0.8 };
      panel(B.brick, F, u0, u0 + w, 0, 6.4, [lo]); panel(B.brick, F, u0, u0 + w, 6.4, 13.4, [mid]); panel(B.brick, F, u0, u0 + w, 13.4, DN, [up]);
      for (const o of [lo, mid, up]) { reveal(B.brick, F, o, 0, -T * 0.6); const r = (o.u1 - o.u0) / 2, k = 10; for (let j = 0; j < k; j++) { const P = (t, d, e) => [m + d * Math.cos(Math.PI * (1 - t / k)), o.v1 + d * Math.sin(Math.PI * (1 - t / k)), e]; q(B.travertine, F, P(j, r, 0.05), P(j + 1, r, 0.05), P(j + 1, r + 0.35, 0.05), P(j, r + 0.35, 0.05)); } }
      dim(F, mid, 2.8, B.shadePlaster); dim(F, up, 1.6, B.void);
      const open = i % 3 !== 0 && i > 1 && i < n - 1 && !(s > 0 && i > n - 4); // the street climbs at the western end
      if (open) { shop(F, lo, i); ctx.solidFrame(F, u0, lo.u0 - 0.85, -DEEP, 0, 0); ctx.solidFrame(F, lo.u1 + 0.85, u0 + w, -DEEP, 0, 0); } else { shut(F, u0, u0 + w); fbox(B.door, F, lo.u0, lo.u1, 0, 4.3, -T - 0.1, -T * 0.6); }
    }
    for (const [a, b] of [[0, Z - C], [Z + C, 2 * Z]]) for (const [v0, v1, e] of [[6.2, 6.6, 0.2], [13.2, 13.6, 0.2], [19, 19.6, 0.35]]) fbox(B.travertine, F, a, b, v0, v1, 0, e);
    back(F, B.stucco, 10, 8, 5.07);
    ctx.push(-X, 0, -Math.PI / 2); stairs(C, DN, 0.52); gateway(11); ctx.pop();
  }

  // A great flight of steps from the street, on a block that stands out from the terrace; +z leads down it.
  function stairs(hw, drop, slope) {
    const L = 6, n = Math.round(drop / 0.2), run = 0.2 / slope, w = hw - 2.4, end = L + n * run;
    box(B.travertine, -hw, hw, -drop - 1, 0.06, -0.3, L, { top: B.paving }); ctx.solid(-hw, hw, 0, L, FL);
    for (let i = 0; i < n; i++) { const y = -((i + 1) * drop) / n, z = L + i * run; B.travertine.quad([-w, y, z], [w, y, z], [w, y + drop / n, z], [-w, y + drop / n, z]); B.travertine.quad([-w, y, z + run], [w, y, z + run], [w, y, z], [-w, y, z]); }
    ctx.solid(-w, w, L, end, 0, -drop);
    for (const s of both) { // stepped side walls carrying statues
      const k = 4, l = (n * run) / k, X2 = s > 0 ? [w, hw] : [-hw, -w];
      for (let i = 0; i < k; i++) { const y = -(i * drop) / k + 0.9, z = L + i * l; box(B.travertine, ...X2, -drop - 1, y, z, z + l); box(B.fine, X2[0] - 0.12, X2[1] + 0.12, y - 0.25, y + 0.06, z - 0.05, z + l + 0.12, { bottom: true }); ctx.solid(...X2, z, z + l, y); statue(B, (X2[0] + X2[1]) / 2, y + 0.06, z + l - 1.3, 2.6, 0, ['general', 'woman', 'magistrate', 'priest'][(i + (s > 0 ? 2 : 0)) % 4]); }
      box(B.fine, s * (hw - 0.4) - 0.3, s * (hw - 0.4) + 0.3, 0, 1, 0, L); ctx.solid(s * (hw - 0.4) - 0.3, s * (hw - 0.4) + 0.3, 0, L, 1);
    }
  }
  // A gateway at the head of the steps: six Corinthian columns outside, four towards the garden.
  function gateway(h) {
    const k = h / 13.22, d = h / 9.8, xs = [2.9, 6.9, 10.7].flatMap((v) => [-v, v]).map((v) => v * (k < 1 ? 0.95 : 1)), W = Math.max(...xs) + d * 0.7, zo = 4.4, zi = -9.6, y = FL + h, e = h * 0.2;
    const col = (x, z) => { ctx.column(x, FL, z, h, d, 0, true); ctx.solid(x - d * 0.5, x + d * 0.5, z - d * 0.5, z + d * 0.5, h); };
    for (const x of xs) col(x, zo); for (const x of xs) if (Math.abs(x) > 6 || Math.abs(x) < 4) col(x, zi);
    for (const z of [zo, zi]) { box(B.fine, -W, W, y, y + e * 0.75, z - d * 0.5, z + d * 0.5, { bottom: true }); }
    for (const s of both) box(B.fine, s > 0 ? W - d : -W, s > 0 ? W : -W + d, y, y + e * 0.75, zi, zo, { bottom: true });
    for (const s of both) { box(B.fine, s > 0 ? W - d : -W, s > 0 ? W : -W + d, FL + 9, y, zi + d * 0.5, -0.8, { bottom: true }); } // above the portico roof the sides are closed
    box(B.fine, -W - 0.5, W + 0.5, y + e * 0.75, y + e, zi - d * 0.5 - 0.5, zo + d * 0.5 + 0.5, { bottom: true });
    B.coffer.quad([-W, y + 0.05, zi], [W, y + 0.05, zi], [W, y + 0.05, zo], [-W, y + 0.05, zo]);
    const g = k < 1 ? 5 : 6, H = k < 1 ? 8 : 8.6, A = frame([-W, 0], [W, 0], 0, [0, -9]); // marble facing of the wall round the doorway
    const o = [{ u0: W - g, u1: W + g, v0: 0, v1: H }]; panel(B.fine, A, 0, 2 * W, 0, y, o, 0.06); for (const [a, b, c, f] of [[W - g - 0.7, W - g, 0, H + 0.7], [W + g, W + g + 0.7, 0, H + 0.7], [W - g, W + g, H, H + 0.7]]) fbox(B.fine, A, a, b, c, f, 0.06, 0.32);
    facing(B.fine, [0, 0, -1], [-W, WALL, -0.8], [W, WALL, -0.8], [W, y, -0.8], [-W, y, -0.8]);
    gable(B.roof, B.fine, -W - 0.3, W + 0.3, y + e, zi - d * 0.5 - 0.3, zo + d * 0.5 + 0.3, { rise: W * 0.27, over: 0.3 });
  }

  // Nero's fountain wall, dry since Vespasian gave its water back to the city: niches square and round by turns, between pairs of columns.
  function east() {
    const F = { ...frame([-X, -Z], [X, -Z], -DE, [0, 0]), drop: DE }, n = 15, w = (2 * X) / n, ops = [], deep = 3.4;
    for (let i = 0; i < n; i++) { const m = (i + 0.5) * w, h = i === 7 ? 4.4 : 3.4, round = i % 2 === 1; ops.push(round ? { u0: m - h, u1: m + h, v0: 1.7, v1: 9.6 - h + (i === 7 ? 0.9 : 0), rise: h, round } : { u0: m - h, u1: m + h, v0: 1.7, v1: 9.4 }); }
    panel(B.brick, F, 0, 2 * X, 0, DE, ops); fbox(B.travertine, F, 0, 2 * X, 1.35, 1.7, 0, 0.12); fbox(B.travertine, F, 0, 2 * X, 10.9, 11.3, 0, 0.3); fbox(B.travertine, F, 0, 2 * X, DE - 0.6, DE - 0.1, 0, 0.5);
    for (const o of ops) {
      const m = (o.u0 + o.u1) / 2, r = (o.u1 - o.u0) / 2;
      if (o.round) {
        const k = 10, P = (t, y, c = 1) => { const a = Math.PI * (1 - t / k); return [m + r * c * Math.cos(a), y, -r * c * Math.sin(a)]; };
        for (let j = 0; j < k; j++) { q(B.brick, F, P(j, o.v0), P(j + 1, o.v0), P(j + 1, o.v1), P(j, o.v1)); q(B.travertine, F, [m, o.v0, 0], [m, o.v0, 0], P(j + 1, o.v0), P(j, o.v0), 't'); for (let a = 0; a < 4; a++) { const c = (t) => Math.cos((t * Math.PI) / 8), s = (t) => o.v1 + r * Math.sin((t * Math.PI) / 8); q(B.stucco, F, P(j, s(a), c(a)), P(j + 1, s(a), c(a)), P(j + 1, s(a + 1), c(a + 1)), P(j, s(a + 1), c(a + 1))); } }
        fbox(B.fine, F, m - r + 0.2, m + r - 0.2, 0, 1.15, 0, 1.5); q(B.pool, F, [m - r + 0.5, 1.02, 0], [m + r - 0.5, 1.02, 0], [m + r - 0.5, 1.02, 1.2], [m - r + 0.5, 1.02, 1.2], 't'); fbox(B.fine, F, m - r + 0.2, m + r - 0.2, 1.15, 1.25, 1.2, 1.55); // a basin at its foot, kept as a street fountain
      } else { reveal(B.brick, F, o, 0, -deep); q(B.brick, F, [o.u0, o.v0, -deep], [o.u1, o.v0, -deep], [o.u1, o.v1, -deep], [o.u0, o.v1, -deep]); }
      const p = F.P(m, o.v0, o.round ? -r * 0.45 : -1.7), face = Math.PI; box(B.fine, p[0] - 0.8, p[0] + 0.8, p[1], p[1] + 1.2, p[2] - 0.6, p[2] + 0.6); statue(B, p[0], p[1] + 1.2, p[2], 3.3, face, ['woman', 'hercules', 'minerva', 'mercury', 'figure'][Math.round(m) % 5]);
    }
    for (let i = 0; i <= n; i++) { // a pedestal with two columns before each pier, and its piece of entablature
      const c = i * w, a = Math.max(0, c - 2.5), b = Math.min(2 * X, c + 2.5);
      fbox(B.travertine, F, a, b, 0, 1.7, 0, 2.1); fbox(B.travertine, F, a, b, 1.55, 1.75, 0, 2.25); fbox(B.travertine, F, a, b, 9.75, 10.9, 0, 1.95); fbox(B.travertine, F, a, b, 10.9, 11.4, 0, 2.3); fbox(B.travertine, F, a, b, 11.4, 12.6, 0, 1.5);
      for (const u of [c - 1.7, c + 1.7]) if (u > 0 && u < 2 * X) { const p = F.P(u, 1.7, 1.25); ctx.column(p[0], p[1], p[2], 8.05, 0.84, 5, true); fbox(B.travertine, F, u - 0.42, u + 0.42, 1.7, 9.75, 0, 0.2); }
    }
    ctx.solid(-X, X, -Z - 2.2, -Z, 1.7 - DE); back(F, B.stucco, 0, 0, 13.33 / 2);
  }

  // The hill side: a low buttressed wall, and a plain gate up from the street.
  function south() {
    const F = { ...frame([X, -Z], [X, Z], -DS, [0, 0]), drop: DS }, w = 3, n = Math.round(DS / 0.2), run = 0.36;
    panel(B.brick, F, 0, 2 * Z, 0, DS); for (let i = 0; i <= 28; i++) { const u = (i / 28) * 2 * Z; if (Math.abs(u - Z) > 5) fbox(B.brick, F, Math.max(0, u - 0.7), Math.min(2 * Z, u + 0.7), 0, DS - 0.4, 0, 0.8); } fbox(B.travertine, F, 0, 2 * Z, DS - 0.4, DS, 0, 0.35);
    back(F, B.stucco, 4, 4.6);
    ctx.push(X, 0, Math.PI / 2); box(B.travertine, -w - 0.6, w + 0.6, -DS - 1, 0.06, 0, 2.4); ctx.solid(-w - 0.6, w + 0.6, 0, 2.4, FL);
    for (let i = 0; i < n; i++) box(B.travertine, -w, w, -DS - 0.5, -((i + 1) * DS) / n, 2.4 + i * run, 2.4 + (i + 1) * run); ctx.solid(-w, w, 2.4, 2.4 + n * run, 0, -DS);
    for (const s of both) { const a = s > 0 ? [w, w + 0.6] : [-w - 0.6, -w]; box(B.brick, ...a, -DS - 1, 0.95, 0, 2.4); for (let i = 0; i < 4; i++) { const z = 2.4 + (i * n * run) / 4; box(B.brick, ...a, -DS - 1, 0.95 - (i * DS) / 4, z, z + (n * run) / 4); ctx.solid(...a, z, z + (n * run) / 4, 0.95 - (i * DS) / 4); } ctx.solid(...a, 0, 2.4, 0.95); }
    for (const s of both) ctx.column(s * 2.7, 0.06, 1.2, 5, 0.55, 5, true); box(B.travertine, -3.3, 3.3, 5.06, 5.8, 0, 1.6, { bottom: true }); gable(B.travertine, B.travertine, -3.3, 3.3, 5.8, 0, 1.6, { rise: 1.3, over: 0.15 }); ctx.pop();
  }

  // Paving before the temple and, round its other three sides, double lines on the marble plan that
  // are read as hedges with watering channels.
  function garden() {
    for (const r of [[-22, 22, -46, 74], [22, 85, 11, 16], [-85, -22, 11, 16]]) ctx.solid(...r, 0.05); // no grass on the paving
    B.paving.quad([-22, 0.05, 74], [22, 0.05, 74], [22, 0.05, -46], [-22, 0.05, -46]); for (const s of both) B.paving.quad(...(s > 0 ? [[22, 0.05, 16], [85, 0.05, 16], [85, 0.05, 11], [22, 0.05, 11]] : [[-85, 0.05, 16], [-22, 0.05, 16], [-22, 0.05, 11], [-85, 0.05, 11]]));
    const hedge = (x0, x1, z0, z1) => { // clipped, a little narrower at the top, with a marble channel on either side
      const along = z1 - z0 > x1 - x0, b = 0.16, h = 0.95, a = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], c = [[x0 + b, z0 + b], [x1 - b, z0 + b], [x1 - b, z1 - b], [x0 + b, z1 - b]], N = [[0, 0.2, -1], [1, 0.2, 0], [0, 0.2, 1], [-1, 0.2, 0]];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(B.greens, N[i], [a[i][0], 0, a[i][1]], [a[j][0], 0, a[j][1]], [c[j][0], h, c[j][1]], [c[i][0], h, c[i][1]]); }
      facing(B.greens, UP, ...c.map(([x, z]) => [x, h, z])); ctx.solid(x0, x1, z0, z1, 1.1);
      for (const s of both) { const e = [0.45, 0.8].map((v) => (s > 0 ? (along ? x1 : z1) + v : (along ? x0 : z0) - v)).sort((p, r) => p - r), R = along ? [e[0], e[1], z0, z1] : [x0, x1, e[0], e[1]]; box(B.fine, R[0], R[1], 0, 0.1, R[2], R[3]); const m = along ? [e[0] + 0.09, e[1] - 0.09, z0, z1] : [x0, x1, e[0] + 0.09, e[1] - 0.09]; B.pool.quad([m[0], 0.105, m[3]], [m[1], 0.105, m[3]], [m[1], 0.105, m[2]], [m[0], 0.105, m[2]]); }
    };
    const tree = (x, z, kind, s) => { const p = ctx.toWorld(x, 0, z); ctx.plants.push([kind, p[0], p[1] - 0.05, p[2], s]); };
    for (const s of both) for (let k = 0; k < 6; k++) { const x = s * (28 + k * 10.4); hedge(x - 0.6, x + 0.6, -44, 10); hedge(x - 0.6, x + 0.6, 17, 70); if (k < 5) for (let j = 0; j < 8; j++) if ((j + k) % 2) tree(x + s * 5.2, -40 + j * 15, k % 2 ? 'cypress' : 'oak', k % 2 ? 0.75 : 0.55); }
    for (let k = 0; k < 3; k++) { const z = -51 - k * 8.4; for (const s of both) hedge(s > 0 ? 3 : -80.6, s > 0 ? 80.6 : -3, z - 0.6, z + 0.6); if (k < 2) for (let j = 0; j < 10; j++) tree(-72 + j * 16, z - 4.2, 'cypress', 0.75); }
    { // the emperor on horseback, and Agrippina and Britannicus beside the steps
      const G = { fine: B.gold, bronze: B.gold, gold: B.gold };
      box(B.fine, -1.7, 1.7, 0, 0.35, 38.6, 43.4); box(B.ashlar, -1.2, 1.2, 0.35, 2.8, 39.1, 42.9); box(B.fine, -1.4, 1.4, 2.8, 3.1, 38.9, 43.1, { bottom: true }); box(B.bronze, -0.85, 0.85, 1.1, 2.1, 42.9, 42.95); ctx.solid(-1.7, 1.7, 38.6, 43.4, 3.1);
      for (const part of ['horse', 'mounted']) statue(G, 0, 3.1, 41, 1.6, 0, part);
      for (const [x, role, h] of [[-15, 'woman', 2.4], [15, 'magistrate', 2]]) { box(B.fine, x - 0.9, x + 0.9, 0, 0.3, 11.1, 12.9); box(B.ashlar, x - 0.65, x + 0.65, 0.3, 1.9, 11.35, 12.65); box(B.fine, x - 0.8, x + 0.8, 1.9, 2.1, 11.2, 12.8, { bottom: true }); ctx.solid(x - 0.9, x + 0.9, 11.1, 12.9, 2.1); statue(B, x, 2.1, 12, h, 0, role); }
    }
    for (const s of both) { // two basins before the temple
      const x = s * 14; box(B.fine, x - 4, x + 4, 0, 0.5, 34, 34.4); box(B.fine, x - 4, x + 4, 0, 0.5, 49.6, 50); box(B.fine, x - 4, x - 3.6, 0, 0.5, 34.4, 49.6); box(B.fine, x + 3.6, x + 4, 0, 0.5, 34.4, 49.6); B.pool.quad([x - 3.6, 0.36, 49.6], [x + 3.6, 0.36, 49.6], [x + 3.6, 0.36, 34.4], [x - 3.6, 0.36, 34.4]); ctx.solid(x - 4, x + 4, 34, 50, 0.95);
    }
  }
}
