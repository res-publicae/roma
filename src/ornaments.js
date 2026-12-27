import { GFX } from './device.js';
import { limb } from './geobuf.js';
import { frame, fbox } from './facade.js';

// The fine carving on the monuments, made only while the visitor is near (see nearby.js). The builders note down where a cornice,
// a tiled roof, a doorway or an altar is; the shapes are made from those few numbers. The kinds of ornament are the usual ones of
// imperial temples: brackets and rosettes under the cornice, egg mouldings, lion heads along the gutter, garlands between ox skulls.
// Which building had which is mostly not known, and is invented here.

const LEAN = GFX.lean, TAU = 2 * Math.PI, PIECE = 9;

// ---------- noting down ----------

const note = (ctx, a, c, inside, w) => { if (!ctx.nearby || ctx.unnoted?.((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)) return; ctx.nearby.wall({ a, c, ref: inside, ...w }); };

// A cornice of the ENTAB profile along `path` (as given to sweep), its foot at height `y`, `eh` tall and `off` out from the path.
// `skip`: edges against a wall. `teeth`: it has no dentils yet. `lions`, `swags`: the edges with lion heads, with garlands on the frieze.
export function noteCornice(ctx, path, y, eh, { off = 0, skip = [], teeth = false, lions = [], swags = [], buf = 'fine' } = {}) {
  if (!ctx.nearby) return;
  const n = path.length, W = path.map((p) => ctx.toWorld(p[0], y, p[1])), mid = [0, 0]; for (const p of W) { mid[0] += p[0] / n; mid[1] += p[2] / n; }
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const A = W[i], C = W[(i + 1) % n], L0 = Math.hypot(C[0] - A[0], C[2] - A[2]); if (L0 < 1) continue;
    const tx = (C[0] - A[0]) / L0, tz = (C[2] - A[2]) / L0, F = frame([A[0], A[2]], [C[0], C[2]], 0, mid), o = F.P(0, 0, off), L = L0 + 2 * off, x = o[0] - tx * off, z = o[2] - tz * off;
    const m = Math.max(1, Math.round(L / Math.max(0.42, eh * 0.3) / 4)) * 4, p = L / m, per = Math.max(4, Math.floor(PIECE / p / 4) * 4), back = F.P(L0 / 2, 0, -3); // whole groups of four brackets
    for (let k = 0; k < m; k += per) { const e = Math.min(m, k + per); note(ctx, [x + tx * k * p, z + tz * k * p], [x + tx * e * p, z + tz * e * p], [back[0], back[2]], { kind: 'cornice', y: A[1], yt: A[1] + eh, eh, n: e - k, teeth, lions: lions.includes(i), swags: swags.includes(i), buf }); }
  }
}
// One slope of a tiled roof: the eaves from A to C (local x, z) at height `y`, the ridge `deep` behind them and `rise` higher; `n` rows of tiles.
export function noteTiles(ctx, A, C, inside, y, { deep, rise, n, buf = 'roof' }) {
  if (!ctx.nearby) return;
  const a = ctx.toWorld(A[0], y, A[1]), c = ctx.toWorld(C[0], y, C[1]), r = ctx.toWorld(inside[0], y, inside[1]), per = Math.max(1, Math.floor(PIECE / (Math.hypot(c[0] - a[0], c[2] - a[2]) / n)));
  const at = (k) => [a[0] + ((c[0] - a[0]) * k) / n, a[2] + ((c[2] - a[2]) * k) / n];
  for (let k = 0; k < n; k += per) { const e = Math.min(n, k + per); note(ctx, at(k), at(e), [r[0], r[2]], { kind: 'tiles', y: a[1], yt: a[1] + rise, deep, rise, n: e - k, buf }); }
}
// A temple doorway, `dw` half wide and `dh` high in the middle of the wall of frame F (local), which starts at height F.y0.
export function noteDoor(ctx, F, c, dw, dh) {
  if (!ctx.nearby) return;
  const a = ctx.toWorld(...F.P(c - dw - 1, 0, 0)), b = ctx.toWorld(...F.P(c + dw + 1, 0, 0)), r = ctx.toWorld(...F.P(c, 0, -2));
  note(ctx, [a[0], a[2]], [b[0], b[2]], [r[0], r[2]], { kind: 'door', y: a[1], yt: a[1] + dh + 1.4, dw, dh });
}
// An altar 1.45 m high, half `aw` by `ad`, round (0, z) in the local frame. `ground`: it stands on open ground, with room beside it.
export function noteAltar(ctx, aw, ad, z, ground) {
  if (!ctx.nearby) return;
  const a = ctx.toWorld(-aw, 0, z + ad), c = ctx.toWorld(aw, 0, z + ad), r = ctx.toWorld(0, 0, z);
  note(ctx, [a[0], a[2]], [c[0], c[2]], [r[0], r[2]], { kind: 'altar', y: a[1], yt: a[1] + 2, aw, ad, stands: ground });
}

// ---------- making ----------

const face = (buf, F, a, b, c, d) => { const q = [F.P(...a), F.P(...b), F.P(...c), F.P(...d)]; if (!F.back) q.reverse(); buf.quad(...q); }; // corners anticlockwise as seen from outside
// A low dome on the wall: half `ru` by `rv`, standing `h` out. `m` sides.
function dome(buf, F, u, v, w, ru, rv, h, m = 6, rows = [[1, 0], [0.72, 0.72], [0.02, 1]]) {
  buf.sheet(rows.map(([r, o]) => Array.from({ length: m + 1 }, (_, k) => F.P(u + Math.cos((k / m) * TAU) * ru * r, v + Math.sin((k / m) * TAU) * rv * r, w + o * h))), (i, j) => [(i / m) * ru * 5 / buf.tu, (j * h) / buf.tv], !F.back);
}
// The same lying under a ceiling, looking down.
function boss(buf, F, u, v, w, r, h, m = 8) {
  const at = (k, q, d) => F.P(u + Math.cos((k / m) * TAU) * q, v - d, w + Math.sin((k / m) * TAU) * q);
  buf.sheet([[1, 0.1], [0.4, 0.5], [0.3, 1], [0.02, 1]].map(([q, d]) => Array.from({ length: m + 1 }, (_, k) => at(k, q * r * (q === 1 && k % 2 ? 0.72 : 1), d * h))), (i, j) => [(i * r) / buf.tu, (j * h) / buf.tv], F.back);
}
// A sagging rope from (u0, v) to (u1, v), thickest in the middle.
function swag(buf, F, u0, u1, v, w, sag, r, m = LEAN ? 5 : 10, k = LEAN ? 4 : 6) {
  const c = (t) => [u0 + (u1 - u0) * t, v - sag * (1 - (2 * t - 1) ** 2)], rows = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m, [x, y] = c(t), q = r * (0.45 + 0.55 * Math.sin(Math.PI * t)) * (j % 2 ? 1.1 : 0.94), s = (-4 * sag * (1 - 2 * t)) / (u1 - u0), l = Math.hypot(1, s);
    rows.push(Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * TAU; return F.P(x - (s / l) * Math.cos(a) * q, y + (1 / l) * Math.cos(a) * q, w + Math.sin(a) * q); }));
  }
  buf.sheet(rows, (i, j) => [(i * r) / buf.tu, (j * (u1 - u0)) / m / buf.tv], !F.back);
}
function lion(buf, dark, F, u, v, w, r) { // a lion's head, its mouth the spout of the gutter
  dome(buf, F, u, v, w, r * 1.12, r * 1.15, r * 0.5, LEAN ? 7 : 12, [[1, 0], [0.94, 0.55], [0.62, 0.8], [0.02, 1]]);
  dome(buf, F, u, v + r * 0.1, w + r * 0.35, r * 0.66, r * 0.72, r * 0.55, LEAN ? 6 : 8);
  dome(buf, F, u, v - r * 0.12, w + r * 0.7, r * 0.36, r * 0.3, r * 0.5, 6);
  if (!LEAN) for (const s of [-1, 1]) dome(buf, F, u + s * r * 0.6, v + r * 0.66, w + r * 0.3, r * 0.2, r * 0.22, r * 0.3, 5);
  fbox(dark, F, u - r * 0.17, u + r * 0.17, v - r * 0.44, v - r * 0.34, w + r * 0.5, w + r * 0.98);
}
function skull(buf, F, u, v, w, r) { // an ox skull, as on many altars
  dome(buf, F, u, v + r * 0.35, w, r * 0.5, r * 0.45, r * 0.4, 6); dome(buf, F, u, v - r * 0.35, w, r * 0.27, r * 0.65, r * 0.36, 6);
  for (const s of [-1, 1]) { limb(buf, F.P(u + s * r * 0.35, v + r * 0.6, w + r * 0.1), F.P(u + s * r * 0.85, v + r * 0.75, w + r * 0.12), r * 0.1); limb(buf, F.P(u + s * r * 0.85, v + r * 0.75, w + r * 0.12), F.P(u + s * r * 0.95, v + r * 1.1, w + r * 0.12), r * 0.06); }
}

const EGG = [[1, 0], [0.12, 1]];
function cornice(B, F, { eh, n, teeth, lions, swags, buf }) {
  const b = B[buf], p = F.L / n, Y = (t) => t * eh, hw = Math.min(0.055 * eh, p * 0.24);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * p, side = [[0.09, 0.725], [0.15, 0.722], [0.19, 0.742], [0.226, 0.744], [0.246, 0.76], [0.246, 0.786]]; // a scrolled bracket
    for (let k = 0; k < side.length - 1; k++) { const [w0, v0] = side[k], [w1, v1] = side[k + 1]; face(b, F, [u - hw, Y(v0), w0 * eh], [u + hw, Y(v0), w0 * eh], [u + hw, Y(v1), w1 * eh], [u - hw, Y(v1), w1 * eh]);
      for (const s of [-1, 1]) { const q = [F.P(u + s * hw, Y(v0), w0 * eh), F.P(u + s * hw, Y(v1), w1 * eh), F.P(u + s * hw, Y(0.786), w1 * eh), F.P(u + s * hw, Y(0.786), w0 * eh)]; if ((s > 0) !== F.back) q.reverse(); b.quad(...q); } }
    if (i < n - 1 || F.L > 3) boss(b, F, Math.min(F.L - 0.02, (i + 1) * p), Y(0.776), 0.175 * eh, Math.min(0.05 * eh, p * 0.2), 0.022 * eh, LEAN ? 6 : 8); // a rosette between
    const e = LEAN ? 2 : 4; for (let k = 0; k < e; k++) { const x = (i + (k + 0.5) / e) * p, r = (p / e) * 0.38; dome(b, F, x, Y(0.334), 0.03 * eh, r, 0.017 * eh, 0.03 * eh, 6, EGG); dome(b, F, x, Y(0.646), 0.008 * eh, r, 0.019 * eh, 0.03 * eh, 6, EGG); }
    if (teeth) for (let k = 0; k < 3; k++) { const x = (i + (k + 0.5) / 3) * p, h = p * 0.1; fbox(b, F, x - h, x + h, Y(0.67), Y(0.745), 0.05 * eh, 0.1 * eh); }
    if (lions && i % 4 === 1) lion(b, B.void, F, (i + 1) * p, Y(0.915), 0.288 * eh, 0.075 * eh);
  }
  if (swags) { const k = Math.max(1, Math.round(F.L / (eh * 0.85))), s = F.L / k; for (let i = 0; i < k; i++) { swag(b, F, i * s + 0.09 * eh, (i + 1) * s - 0.09 * eh, Y(0.575), 0.012 * eh, 0.1 * eh, 0.032 * eh); skull(b, F, i * s + 0.001, Y(0.52), 0.004 * eh, 0.075 * eh); if (!LEAN) dome(b, F, (i + 0.5) * s, Y(0.57), 0.004 * eh, 0.035 * eh, 0.035 * eh, 0.025 * eh, 8); } }
}
function tiles(B, F, { deep, rise, n, buf }) { // a row of half-round cover tiles over every joint, from the eaves to the ridge
  const b = B[buf], p = F.L / n, r = Math.min(0.1, p * 0.17), m = LEAN ? 2 : 4, t0 = 0.13 / deep, l = Math.hypot(deep, rise), k = LEAN ? 1 : Math.max(1, Math.round(l / 0.9));
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const u = (i + 0.5) * p, at = (t, q, d) => Array.from({ length: m + 1 }, (_, h) => { const a = (h / m) * Math.PI; return F.P(u - Math.cos(a) * q, (t0 + t * (1 - t0)) * rise + 0.004 + d + Math.sin(a) * q, -(t0 + t * (1 - t0)) * deep); }); b.sheet([at((j + 1) / k, r * 0.9, 0), at(j / k, r, LEAN ? 0 : 0.012)], (h, g) => [(h * 0.08) / b.tu, (g * l) / k / b.tv], F.back); }
}
function door(B, F, { dw, dh }) {
  const b = B.fine, c = F.L / 2, cy = dh + 0.95, n = Math.round((2 * dw + 1.7) / 0.2), p = (2 * dw + 1.7) / n;
  for (let i = 0; i < n; i++) { const u = c - dw - 0.85 + (i + 0.5) * p; fbox(b, F, u - p * 0.3, u + p * 0.3, cy + 0.02, cy + 0.12, 0.3, 0.4); dome(b, F, u, cy - 0.06, 0, p * 0.38, 0.05, 0.05, 5); }
  const roses = (u, v) => { dome(b, F, u, v, 0.13, 0.065, 0.065, 0.03, 8, [[1, 0], [0.9, 0.7], [0.4, 0.45], [0.3, 1], [0.02, 1]]); }, k = Math.max(3, Math.round(dh / 0.5));
  for (const s of [-1, 1]) for (let i = 0; i < k; i++) roses(c + s * (dw + 0.4), (dh * (i + 0.5)) / k);
  const h = Math.max(2, Math.round((2 * dw) / 0.5)); for (let i = 0; i < h; i++) roses(c - dw + (2 * dw * (i + 0.5)) / h, dh + 0.4);
  const g = Math.max(2, Math.round(dw / 0.8)), s = (2 * dw) / g; for (let i = 0; i < g; i++) swag(B.greens, F, c - dw + i * s, c - dw + (i + 1) * s, dh - 0.02, -0.12, Math.min(0.42, dh * 0.08), 0.075); // fresh leaves over the door
}
function altar(B, F, w, ground) {
  const { aw, ad, y } = w, g = Math.max(1, Math.round((2 * aw) / 1.3)), s = (2 * aw) / g;
  for (let i = 0; i < g; i++) swag(B.greens, F, i * s + 0.1, (i + 1) * s - 0.1, 0.98, 0.05, 0.3, 0.07);
  for (let i = 0; i <= g; i++) skull(B.fine, F, Math.min(F.L - 0.14, Math.max(0.14, i * s)), 0.86, 0, 0.15);
  // bowls and fruit left on the edge of the altar, a jug at its foot, and a bronze tripod burning incense on either side
  const turn = (buf, prof, u, v, q, m = LEAN ? 7 : 12) => buf.sheet(prof.map(([r, h]) => Array.from({ length: m + 1 }, (_, k) => F.P(u + Math.sin((k / m) * TAU) * r, v + h, q + Math.cos((k / m) * TAU) * r))), (i, j) => [i * 0.05, j * 0.05], !F.back);
  for (const [u, r] of [[0.22, 0.12], [0.8, 0.09]]) turn(B.cast, [[0.05, 0], [r, 0.05], [r + 0.01, 0.055], [r - 0.012, 0.05], [0.002, 0.02]], aw + u * aw * 0.8, 1.45, -0.14);
  for (const t of stands(w, F, ground)) {
    const q = -ad, v = t.y - y; for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + 0.5, c = Math.sin(a), e = Math.cos(a); limb(B.cast, F.P(t.u + c * 0.24, v, q + e * 0.24), F.P(t.u + c * 0.17, v + 1, q + e * 0.17), 0.016); dome(B.cast, F, t.u + c * 0.24, v + 0.03, q + e * 0.24, 0.035, 0.035, 0.05, 5); limb(B.cast, F.P(t.u + c * 0.21, v + 0.45, q + e * 0.21), F.P(t.u + Math.sin(a + TAU / 3) * 0.21, v + 0.45, q + Math.cos(a + TAU / 3) * 0.21), 0.009); }
    turn(B.cast, [[0.05, 0.86], [0.17, 0.93], [0.23, 1.04], [0.25, 1.05], [0.25, 1.08], [0.21, 1.07], [0.17, 1.01], [0.002, 1]], t.u, v, q); turn(B.void, [[0.18, 1.025], [0.1, 1.06], [0.002, 1.07]], t.u, v, q, 7);
  }
}
// Where the tripods stand: beside the altar, if the ground there is level with its foot and the way past stays wide.
export function stands(w, F, ground) {
  if (!w.stands) return [];
  return [-0.95, F.L + 0.95].map((u) => { const p = F.P(u, 0, -w.ad); return { u, x: p[0], z: p[2], y: ground(p[0], p[2]) }; })
    .filter((t) => Math.abs(t.y - w.y) < 0.4 && ![0.8, 1.3, 1.8].some((d) => { const p = F.P(t.u + (t.u < 0 ? -d : d), 0, -w.ad); return ground.blocked(p[0], p[2], t.y); }));
}

export function adorn(B, ctx, w, ground) {
  ctx.matrix.identity(); const F = frame(w.a, w.c, w.y, w.ref);
  if (w.kind === 'cornice') cornice(B, F, w); else if (w.kind === 'tiles') tiles(B, F, w); else if (w.kind === 'door') door(B, F, w); else altar(B, F, w, ground);
}
