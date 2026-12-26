import { box, gable, limb } from './geobuf.js';
import { facing } from './vestals.js';
import { GFX } from './device.js';
import { mulberry32 } from './util.js';

// Small things about the houses: awnings, hanging cloth, hedges, jars, timber and sheds. All of it is invented. Every shape keeps a side of
// about a metre where it can, so that it is not left out of the thinned city seen from afar (areas.js).

const both = [-1, 1], TAU = 2 * Math.PI, LEAN = GFX.lean;
// A face with its texture given, turned to look outwards whichever way the frame runs: one turned inwards shades itself.
const out = (buf, F, P, T) => { if (!F.back) { P.reverse(); T.reverse(); } buf.quadUV(...P, ...T); };

// A cloth from a wall at height `y1` out to two poles, `d` metres off at height `y0`: it sags between them, and its edge hangs down.
// `B.cloth` holds four weaves side by side; of those only the ones striped lengthwise are used here.
export function canopy(B, F, u0, u1, y1, y0, d, seed) {
  const R = mulberry32(seed + 71), pick = R(), buf = pick < 0.4 ? B.awning : pick < 0.6 ? B.awningRed : B.cloth, k = pick < 0.85 ? 0 : 2;
  const n = Math.max(2, Math.round((u1 - u0) / (LEAN ? 1.6 : 0.82))), m = LEAN ? 1 : 2, W = 2 * Math.max(1, Math.round((u1 - u0) / 2.4)), sag = 0.1 + R() * 0.08, bumps = Array.from({ length: n + 1 }, () => (R() - 0.5) * 0.05);
  const P = (i, j) => { const s = i / n, t = j / m, mid = 1 - (2 * s - 1) ** 2; return F.P(u0 + (u1 - u0) * s, y1 + (y0 - y1) * t - 0.09 * Math.sin(Math.PI * t) - sag * mid * t + (i % n ? bumps[i] * t : 0), 0.02 + d * t); };
  const hem = (i) => { const p = P(i, m); return [p[0], p[1] - (i % 2 ? 0.26 : 0.17), p[2]]; };
  const U = (i) => { const x = (i / n) * W, f = x % 2; return (k + 0.04 + 0.92 * (f > 1 ? 2 - f : f)) / 4; }, put = (a, b, c, e, i, v0, v1) => out(buf, F, [a, b, c, e], [[U(i), v0], [U(i + 1), v0], [U(i + 1), v1], [U(i), v1]]);
  for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) put(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), i, 0.8 - (j + 1) * 0.35, 0.8 - j * 0.35); put(hem(i), hem(i + 1), P(i + 1, m), P(i, m), i, 0, 0.1); }
  if (!LEAN) limb(B.wood, F.P(u0 - 0.08, y1 + 0.02, 0.05), F.P(u1 + 0.08, y1 + 0.02, 0.05), 0.03); // the rod it hangs from
}

// Cloth hung over a rail to dry, from y1 down to about y0, in folds.
export function hanging(buf, x0, x1, y0, y1, seed) {
  const R = mulberry32(seed + 5), n = LEAN ? 3 : 7, at = (i) => { const f = i % 2 ? 0.05 + R() * 0.05 : -0.03; return [x0 + ((x1 - x0) * i) / n, y0 + R() * 0.08, f]; };
  for (let i = 0, a = at(0); i < n; i++) { const b = at(i + 1); buf.quad([a[0], a[1], 0.05 + a[2]], [b[0], b[1], 0.05 + b[2]], [b[0], y1, 0.05 + b[2] * 0.3], [a[0], y1, 0.05 + a[2] * 0.3]); a = b; }
}

// A clipped hedge along the frame, from u0 to u1 and from w = w0 back by d: rounded above and a little uneven.
export function hedge(buf, F, u0, u1, y, h, d, seed, w0 = 0) {
  const R = mulberry32(seed + 31), n = Math.max(1, Math.round((u1 - u0) / (LEAN ? 1.8 : 0.95))), T = buf.tu;
  const prof = LEAN ? [[0, 0], [0.02, 0.8], [-d / 2, 1.05], [-d - 0.02, 0.8], [-d, 0]] : [[0, 0], [0.05, 0.5], [-0.03, 0.9], [-d / 2, 1.06], [-d + 0.03, 0.9], [-d - 0.05, 0.5], [-d, 0]];
  const ring = (i) => prof.map(([w, v], k) => { const e = k && k < prof.length - 1 ? 1 : 0; return F.P(u0 + ((u1 - u0) * i) / n, y + h * v * (1 + e * (R() - 0.5) * 0.16), w0 + w + e * (R() - 0.5) * 0.09); });
  const rows = Array.from({ length: n + 1 }, (_, i) => ring(i)), v = [0]; prof.forEach((p, k) => { if (k) v.push(v[k - 1] + (Math.hypot(p[0] - prof[k - 1][0], h * (p[1] - prof[k - 1][1])) / T)); });
  buf.sheet(prof.map((_, k) => rows.map((r) => r[k])), (i, k) => [(i * (u1 - u0)) / n / T, v[k]], !F.back);
  const q = prof.length - 1; for (const e of [rows[0], [...rows[n]].reverse()]) { if (!F.back) e.reverse(); for (let k = 0; k < q >> 1; k++) buf.quad(e[q - k], e[k], e[k + 1], e[q - k - 1]); }
}

// Jars standing close together on a patch 2w by 2h: rows of wine jars, or a few great storage jars if not `fine`.
export function jars(B, w, h, y, rng, fine) {
  const gap = fine ? 0.46 : 0.95, k = fine ? 1 : 1.75, nx = Math.max(2, Math.floor((2 * w) / gap)), nz = Math.max(1, Math.floor((2 * h) / gap));
  const prof = LEAN ? (fine ? [[0.05, 0], [0.15, 0.3], [0.19, 0.56], [0.15, 0.73], [0.065, 0.84], [0.08, 1]] : [[0.09, 0], [0.22, 0.18], [0.26, 0.36], [0.2, 0.55], [0.13, 0.6], [0.16, 0.65]])
    : fine ? [[0.04, 0], [0.13, 0.25], [0.185, 0.48], [0.175, 0.66], [0.1, 0.76], [0.063, 0.83], [0.063, 0.95], [0.085, 0.985], [0.055, 1]]
      : [[0.08, 0], [0.175, 0.09], [0.24, 0.22], [0.26, 0.35], [0.235, 0.48], [0.138, 0.605], [0.17, 0.64], [0.17, 0.668], [0.125, 0.668]], m = LEAN ? 10 : fine ? 10 : 16;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (rng() < 0.1) continue; const s = k * (0.92 + rng() * 0.14), x = (i - (nx - 1) / 2) * gap + (rng() - 0.5) * 0.05, z = (j - (nz - 1) / 2) * gap + (rng() - 0.5) * 0.05, at = (r, v, q) => [x + Math.sin((q / m) * TAU) * r * s, y + v * s, z + Math.cos((q / m) * TAU) * r * s];
    B.clay.sheet(prof.map(([r, v]) => Array.from({ length: m + 1 }, (_, q) => at(r, v, q))), (i, j) => [i / m, j]);
    const [r, v] = prof[prof.length - 1], t = v - 0.02; for (let q = 0; q < m; q += 2) B.void.quad([x, y + t * s, z], at(r, t, q), at(r, t, q + 1), at(r, t, q + 2)); // the dark inside
    if (fine && !LEAN) { const a = i * 1.3 + j * 0.9, H = (e, w, h, d) => [x + Math.sin(a) * e * w * s + Math.cos(a) * d, y + h * s, z + Math.cos(a) * e * w * s - Math.sin(a) * d], D = 0.018; for (const e of both) for (const [p, q, u, v] of [[0.06, 0.93, 0.13, 0.9], [0.13, 0.9, 0.14, 0.7]]) B.clay.quad(H(e, p, q, -D), H(e, p, q, D), H(e, u, v, D), H(e, u, v, -D)); } // two handles
  }
}

// Felled trunks laid lengthwise in a pile up to `top`, each layer in the hollows of the one below; the sawn ends are lighter. Of the
// trunks inside the pile only the ends are made, and of the outer ones only the sides that can be seen.
export function timber(B, w, h, y, top, rng, fine, ends = B.wood) {
  const r = (fine ? 0.16 : 0.24) + rng() * 0.05, n0 = Math.max(2, Math.floor(h / r)), rows = Math.max(1, Math.min(n0, Math.floor((top - y - r) / (r * 1.74)) + 1));
  for (let l = 0; l < rows; l++) for (let i = 0; i < n0 - l; i++) {
    const z = (i - (n0 - l - 1) / 2) * 2 * r, v = y + r + l * r * 1.74, a = -w + rng() * 0.25, b = w - rng() * 0.25, q = r * (0.9 + rng() * 0.1), C = [0, 1, 2, 3, 4, 5].map((k) => [v + q * Math.sin((k * Math.PI) / 3), z + q * Math.cos((k * Math.PI) / 3)]);
    // the side of a trunk goes round from the first corner that shows to the last
    const lo = i === n0 - l - 1 ? -1 : 0, hi = i === 0 ? 4 : 3; if (l === rows - 1 || lo < 0 || hi > 3) { const K = Array.from({ length: hi - lo + 1 }, (_, k) => (k + lo + 6) % 6); B.wood.sheet(K.map((k) => [[a, ...C[k]], [b, ...C[k]]]), (e, k) => [e * (b - a), k * r]); }
    for (const k of [0, 3]) { const e = [0, 1, 2, 3].map((j) => C[(k + j) % 6]); ends.quad(...e.map((c) => [a, ...c])); ends.quad(...e.reverse().map((c) => [b, ...c])); }
  }
}

// Sacks of grain lying in a heap on a patch 2w by 2h, each layer in the hollows of the one below.
export function sacks(B, w, h, y, rng) {
  const l = 0.42, r = 0.24, nz = Math.max(1, Math.floor(h / l)), n0 = Math.max(2, Math.floor(w / (r * 1.1))), top = 2 + Math.floor(rng() * 2), prof = LEAN ? [[-1, 0.3], [0, 1], [1, 0.3]] : [[-1, 0.12], [-0.8, 0.72], [0, 1], [0.8, 0.72], [1, 0.12]], m = LEAN ? 5 : 7;
  for (let j = 0; j < nz; j++) for (let k = 0; k < top; k++) for (let i = 0; i < n0 - k; i++) {
    if (k && rng() < 0.18) continue; const x = (i - (n0 - k - 1) / 2) * r * 2.15 + (rng() - 0.5) * 0.06, z = (j - (nz - 1) / 2) * l * 2.05 + (rng() - 0.5) * 0.08, v = y + r * 0.76 + k * r * 1.35;
    (rng() < 0.7 ? B.sand : B.stucco).sheet(prof.map(([a, e]) => Array.from({ length: m + 1 }, (_, q) => [x + Math.cos((q / m) * TAU) * r * 1.08 * e, v + Math.sin((q / m) * TAU) * r * 0.8 * e, z + a * l])), (a, b) => [a / m, b * 0.2]);
  }
}
// Crates set down side by side, some with another on top. Two battens run round each.
export function crates(B, w, h, y, rng) {
  const one = (x, z, a, v) => { box(B.plank, x - a, x + a, v, v + 1.5 * a, z - a, z + a); if (LEAN) return; for (const s of both) for (const e of [0.25, 1.15]) { board(B.wood, x - a, x + a, v + e * a, v + (e + 0.18) * a, z + s * a, s, 0.03); facing(B.wood, [s, 0, 0], [x + s * (a + 0.03), v + e * a, z - a], [x + s * (a + 0.03), v + e * a, z + a], [x + s * (a + 0.03), v + (e + 0.18) * a, z + a], [x + s * (a + 0.03), v + (e + 0.18) * a, z - a]); } };
  const n = Math.max(1, Math.floor(w / 0.62)), nz = Math.max(1, Math.floor(h / 0.62));
  for (let i = 0; i < n; i++) for (let j = 0; j < nz; j++) { const a = 0.42 + rng() * 0.12, x = (i - (n - 1) / 2) * 1.24, z = (j - (nz - 1) / 2) * 1.24; one(x, z, a, y); if (rng() < 0.4) one(x + 0.08, z - 0.05, a * 0.8, y + 1.5 * a); }
}
// A two-wheeled cart standing along x with its shaft on the ground, on wheels made of boards.
export function wagon(B, y, rng) {
  box(B.wood, -1.3, 1.3, y + 0.8, y + 0.9, -0.72, 0.72, { bottom: true }); for (const s of both) { board(B.plank, -1.3, 1.3, y + 0.9, y + 1.32, s * 0.68, s, 0.06); board(B.plank, -1.3, 1.3, y + 0.9, y + 1.32, s * 0.68, -s, 0.02); limb(B.wood, [1.2, y + 0.84, s * 0.3], [3.0, y + 0.1, s * 0.12], 0.05); }
  const N = LEAN ? 8 : 14, R = 0.62, c = y + R;
  for (const s of both) { const P = (k, z) => [Math.cos((k / N) * TAU) * R, c + Math.sin((k / N) * TAU) * R, z], a = s * 0.8, b = s * 0.9;
    for (let k = 0; k < N; k++) facing(B.wood, [Math.cos(((k + 0.5) / N) * TAU), Math.sin(((k + 0.5) / N) * TAU), 0], P(k, a), P(k + 1, a), P(k + 1, b), P(k, b));
    for (let k = 0; k < N / 2; k += 1) facing(B.plank, [0, 0, s], P(k, b), P(k + 1, b), P(N - k - 1, b), P(N - k, b)); // boards side by side
    if (!LEAN) limb(B.wood, [0, c, s * 0.88], [0, c, s * 1.0], 0.09); }
  if (rng() < 0.6) sacks(B, 1.1, 0.6, y + 0.9, () => 0.3);
}

// A board or beam laid against a wall across z: front, top, underside and ends, but not the side against the wall. `s` is the way it faces.
function board(buf, x0, x1, y0, y1, z, s, d) {
  const e = z + s * d, f = (a, b, c, g) => (s > 0 ? buf.quad(a, b, c, g) : buf.quad(b, a, g, c));
  f([x0, y0, e], [x1, y0, e], [x1, y1, e], [x0, y1, e]); if (d < 0.06) return;
  f([x0, y1, e], [x1, y1, e], [x1, y1, z], [x0, y1, z]); f([x0, y0, z], [x1, y0, z], [x1, y0, e], [x0, y0, e]); f([x1, y0, e], [x1, y0, z], [x1, y1, z], [x1, y1, e]); f([x0, y0, z], [x0, y0, e], [x0, y1, e], [x0, y1, z]);
}
// A rafter under the tiles, from `a` against the wall out to `b`: underside and flanks; its top lies against the roof.
export function rafter(buf, a, b, k) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l], P = (p, s, d) => [p[0] + s * k * n[0], p[1] - d * 2 * k, p[2] + s * k * n[2]];
  facing(buf, [0, -1, 0], P(a, -1, 1), P(a, 1, 1), P(b, 1, 1), P(b, -1, 1)); facing(buf, [-n[2], 0, n[0]], P(b, -1, 1), P(b, 1, 1), P(b, 1, 0), P(b, -1, 0)); for (const s of both) facing(buf, [s * n[0], 0, s * n[2]], P(a, s, 1), P(b, s, 1), P(b, s, 0), P(a, s, 0));
}
// A shed 2w by 2h with its eaves at `y`, on ground between `lo` and `g`: brick footing, timber corners, a boarded door in front, hatches, and
// a tiled roof on rafters whose ends show.
export function shed(B, wall, w, h, lo, g, y, fine) {
  const rise = h * 0.4, over = 0.4, drop = (over * rise) / h, W = B.wood, t = y - 0.12;
  box(wall, -w, w, lo - 0.4, y, -h, h, { top: false }); gable(B.roof, wall, -w, w, y, -h, h, { rise, over, alongX: true });
  if (LEAN) { board(B.shutter, -0.6, 0.6, g, g + 2, h, 1, 0.04); return; }
  box(B.brick, -w - 0.07, w + 0.07, lo - 0.4, g + 0.32, -h - 0.07, h + 0.07);
  for (const s of both) for (const e of both) box(W, s * w - 0.09, s * w + 0.09, g + 0.32, y, e * h - 0.09, e * h + 0.09, { top: false });
  for (const e of both) board(W, -w, w, t - 0.08, t + 0.06, e * h, e, 0.061);
  board(B.shutter, -0.62, 0.62, g, g + 1.95, h, 1, 0.105); if (fine) for (const v of [0.4, 1.5]) board(W, -0.57, 0.57, g + v, g + v + 0.12, h + 0.105, 1, 0.03); // the door
  for (const s of both) board(W, s * 0.7 - 0.08, s * 0.7 + 0.08, g, g + 2.05, h, 1, 0.14); board(W, -0.9, 0.9, g + 2.05, g + 2.2, h, 1, 0.16); box(B.travertine, -0.8, 0.8, g - 0.3, g + 0.06, h, h + 0.4);
  const hatch = (x, s) => { const z = s * h, c = [[x - 0.3, g + 1.2], [x + 0.3, g + 1.2], [x + 0.3, g + 1.75], [x - 0.3, g + 1.75]].map((p) => [...p, z + s * 0.015]); if (s < 0) c.reverse(); B.void.quad(...c); board(W, x - 0.38, x + 0.38, g + 1.12, g + 1.2, z, s, 0.1); board(W, x - 0.38, x + 0.38, g + 1.75, g + 1.83, z, s, 0.05); board(B.shutter, x + 0.33, x + 0.93, g + 1.2, g + 1.75, z, s, 0.04); };
  if (w > 2.3) hatch(-w + 0.8, 1); hatch(w * 0.3, -1);
  const n = Math.max(3, Math.round((2 * w) / (fine ? 0.75 : 1.1))); // rafter ends, barge boards and the ridge
  for (let i = 0; i <= n; i++) { const x = -w + 0.05 + ((2 * w - 0.1) * i) / n; for (const e of both) rafter(W, [x, y - 0.02, e * h], [x, y - drop * 0.9 - 0.02, e * (h + over * 0.9)], 0.045); }
  for (const s of both) for (const e of both) limb(W, [s * (w + over - 0.04), y - drop - 0.05, e * (h + over)], [s * (w + over - 0.04), y + rise - 0.05, 0], 0.055);
  limb(B.roof, [-w - over, y + rise + 0.02, 0], [w + over, y + rise + 0.02, 0], 0.09);
}
