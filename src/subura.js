import { box, gable, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { facing } from './vestals.js';
import { turn } from './pantheon.js';
import { wall, floor, level, pool, peristyle, figure, door } from './thermae.js';
import { front, trough } from './city.js';
import { GFX } from './device.js';
import { BLOCKS, CARVED, DOTS } from './suburaplan.js';
import { BLOCKS as REST, STORES } from './centreplan.js';

// The Subura, the crowded quarter behind the imperial fora, built as a trial of housing after the marble plan of
// Rome: blocks shaped by their streets, rows of shops along the fronts, courts and gardens inside. Where pieces of
// the plan survive, the carved houses stand on their own outlines; the rest is invented in the same manner.

const UP = [0, 1, 0], DOWN = [0, -1, 0], both = [-1, 1], SLOPE = 0.36, FLOOR = 3.1, GROUND = 3.6;
export const REGION = { x0: 440, x1: 1160, z0: -700, z1: -40 };
// Ground laid out by the trial. Along its edge some blocks are drawn in, and some are left to the older housing altogether, so that
// the two run into each other without a straight seam (see `LAID` below).
export const inSubura = (x, z, m = 0) => {
  const R = REGION; if (!(x > R.x0 - m && x < R.x1 + m && z > R.z0 - m && z < R.z1 + m)) return false;
  const px = Math.min(R.x1 - 0.5, Math.max(R.x0 + 0.5, x)), pz = Math.min(R.z1 - 0.5, Math.max(R.z0 + 0.5, z));
  return !GIVEN.some(({ was, now, box: b }) => px > b[0] && px < b[1] && pz > b[2] && pz < b[3] && inside(was, px, pz) && !(now && (inside(now, px, pz) || gapTo(now, px, pz) < 3)));
};

// ---------- outlines ----------
// An outline is a list of corners { x, z, on }: `on` says what the side from here to the next corner faces. 'street', 'court'
// and 'gap' (the passage into a court) are open sides; 'party' is shared with a neighbour, 'cut' runs through the middle of a house.
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2;
const middle = (p) => { let x = 0, z = 0; for (const a of p) { x += a.x; z += a.z; } return [x / p.length, z / p.length]; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].z > z !== p[j].z > z && x < ((p[j].x - p[i].x) * (z - p[i].z)) / (p[j].z - p[i].z) + p[i].x) c = !c; return c; };
const gapTo = (p, x, z) => p.reduce((m, a, i) => { const b = p[(i + 1) % p.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(m, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); }, Infinity);
const dice = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }; // chance that depends on the place alone
const round = (p) => { const n = p.length; return area(p) > 0 ? p.map((_, j) => ({ ...p[n - 1 - j], on: p[(2 * n - 2 - j) % n].on })) : p; }; // seen from the street, each side runs from left to right
// The part of a convex outline where f(x, z) = a x + b z + c is not negative; the new side is marked `on`.
function clip(p, [a, b, c], on) {
  const out = [], f = (q) => a * q.x + b * q.z + c;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], u = f(A), v = f(B), t = u / (u - v), m = { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t };
    if (u >= 0) { out.push(A); if (v < 0) out.push({ ...m, on }); } else if (v >= 0) out.push({ ...m, on: A.on });
  }
  const q = out.filter((A, i) => { const B = out[(i + 1) % out.length]; return Math.hypot(A.x - B.x, A.z - B.z) > 0.02; });
  return q.length > 2 && Math.abs(area(q)) > 0.05 ? q : null;
}
// Metres in from the side that starts at corner i, as a line to clip with.
const inward = (p, i) => { const A = p[i], B = p[(i + 1) % p.length], l = Math.hypot(B.x - A.x, B.z - A.z), a = (B.z - A.z) / l, b = -(B.x - A.x) / l; return [a, b, -a * A.x - b * A.z]; };
// The blocks as built: those at the edge drawn in by up to 24 m, about two in five given up.
const GIVEN = [], LAID = BLOCKS.flatMap((p) => {
  const R = REGION, e = 1.5, [cx, cz] = middle(p.map(([x, z]) => ({ x, z }))), side = [(q) => q[0] < R.x0 + e, (q) => q[0] > R.x1 - e, (q) => q[1] < R.z0 + e, (q) => q[1] > R.z1 - e].map((f) => p.some(f));
  if (!side.some(Boolean)) return [p];
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...zs) - Math.min(...zs), was = p.map(([x, z]) => ({ x, z }));
  const box = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1];
  if (dice(cx, cz, 1) < 0.42) { GIVEN.push({ was, now: null, box }); return []; }
  // sliced along a slightly slanting line, so that no corner moves out into a street
  let now = was; const near = Math.min(24, wide * 0.5), far = Math.min(24, deep * 0.5), t = [2, 3, 4, 5].map((k) => dice(cx, cz, k));
  const cut = (a, b, c) => { now = clip(now, [a, b, c]) ?? now; }, skew = (l) => ((t[1] - 0.5) * 8) / Math.max(20, l);
  if (side[0]) cut(1, skew(deep), -(R.x0 + t[0] * near) - skew(deep) * cz); if (side[1]) cut(-1, skew(deep), R.x1 - t[0] * near - skew(deep) * cz);
  if (side[2]) cut(skew(wide), 1, -(R.z0 + t[2] * far) - skew(wide) * cx); if (side[3]) cut(skew(wide), -1, R.z1 - t[2] * far - skew(wide) * cx);
  GIVEN.push({ was, now, box }); return [now.map((q) => [q.x, q.z])];
});
const less = (f, g) => [f[0] - g[0], f[1] - g[1], f[2] - g[2]];
// Cuts an outline with corners that point inwards into convex parts, each cut halving such a corner.
function convex(p, depth = 0) {
  const n = p.length; if (depth > 14) return [p];
  for (let i = 0; i < n; i++) {
    const A = p[(i + n - 1) % n], B = p[i], C = p[(i + 1) % n], u = [B.x - A.x, B.z - A.z], v = [C.x - B.x, C.z - B.z], lu = Math.hypot(...u), lv = Math.hypot(...v);
    if (n < 4 || (u[0] * v[1] - u[1] * v[0]) / (lu * lv) < 0.03) continue; // turns outwards, or hardly at all
    let d = [u[0] / lu - v[0] / lv, u[1] / lu - v[1] / lv]; const ld = Math.hypot(...d); if (ld < 1e-6) continue; d = [d[0] / ld, d[1] / ld];
    let best = Infinity, at = -1, where; // the side the cut meets first
    for (let k = 1; k < n - 1; k++) {
      const P = p[(i + k) % n], Q = p[(i + k + 1) % n], e = [Q.x - P.x, Q.z - P.z], det = d[0] * -e[1] + d[1] * e[0]; if (Math.abs(det) < 1e-9) continue;
      const rx = P.x - B.x, rz = P.z - B.z, t = (rx * -e[1] + rz * e[0]) / det, s = (d[0] * rz - d[1] * rx) / det;
      if (t > 0.05 && s >= -1e-6 && s <= 1 + 1e-6 && t < best) { best = t; at = k; where = { x: B.x + d[0] * t, z: B.z + d[1] * t }; }
    }
    if (at < 0) continue;
    const one = [], two = [{ ...where, on: p[(i + at) % n].on }];
    for (let k = 0; k <= at; k++) one.push(p[(i + k) % n]); one.push({ ...where, on: 'cut' });
    for (let k = at + 1; k < n; k++) two.push(p[(i + k) % n]); two.push({ ...B, on: 'cut' });
    return [...convex(one, depth + 1), ...convex(two, depth + 1)].filter((q) => q.length > 2 && Math.abs(area(q)) > 0.5);
  }
  return [p];
}
const open = (on) => on === 'street' || on === 'court' || on === 'gap';

// ---------- one house ----------
// `parts`: the convex pieces of its outline; `deep`: how far in the roof climbs before it comes down again to a court.
function house(ctx, terrain, h, rng, state) {
  const B = ctx.bufs, { pts, yb, gy, yt, storeys, tint, centre, fine } = h, wall2 = B['plaster' + tint], n = pts.length, [mx, mz] = h.mid;
  const uo = rng() < 0.5 ? 0 : 0.5;
  for (let i = 0; i < n; i++) {
    const A = pts[i], C = pts[(i + 1) % n], len = Math.hypot(C.x - A.x, C.z - A.z); if (len < 0.3) continue;
    if (!open(A.on)) { // a wall shared with a neighbour shows only above the lower of the two
      if (A.on === 'party') bareWall(ctx, h, A, C, state); continue;
    }
    const a = [A.x, A.z], c = [C.x, C.z], shops = A.on === 'street', out = inward(pts, i), ref = [(A.x + C.x) / 2 + out[0], (A.z + C.z) / 2 + out[1]], cuts = h.fronts?.[i] || null;
    if ((shops ? fine : h.close) && len > 1.6) front(ctx, terrain, a, c, ref, { yb, gy, yt, centre, storeys, tint, seed: state.count * 7 + i, shops, wide: 4.7, cuts, room: (x, z) => inside(pts, x, z) });
    else {
      if (shops) { const nb = Math.max(1, Math.round(len / 4.6)) / 2; B.shop.quad([a[0], yb, a[1]], [c[0], yb, c[1]], [c[0], gy, c[1]], [a[0], gy, a[1]], [uo, 0, uo + nb, 1]); } else B['plain' + tint].quad([a[0], yb, a[1]], [c[0], yb, c[1]], [c[0], gy, c[1]], [a[0], gy, a[1]]);
      const nb = Math.max(1, Math.round(len / 3.2)) / 4, u4 = ((state.count * 7 + i * 3) % 4) / 4, v4 = ((state.count * 5) % 4) / 4;
      wall2.quad([a[0], gy, a[1]], [c[0], gy, c[1]], [c[0], yt, c[1]], [a[0], yt, a[1]], [u4, v4, u4 + nb, v4 + (storeys - 1) / 4]);
    }
    if (A.on === 'gap') bareWall(ctx, h, A, C, state, yt);
    if (!shops) continue;
    const F = frame(a, c, 0, ref); if (!fine && !GFX.lean) { for (const [y, w] of [[gy + 0.12, 0.18], [yt, 0.24]]) B.stucco.quad(F.P(0, y - 0.27, w), F.P(len, y - 0.27, w), F.P(len, y, w), F.P(0, y, w)); } // from afar only the face of a moulding shows
    // a tiled lean-to over the shops, narrower in an alley, and on taller houses in the wider streets a timber balcony
    const main = terrain.roadDist((A.x + C.x) / 2, (A.z + C.z) / 2, false) < 4, d = main ? 1.5 : 0.8;
    if (len > 5 && rng() < 0.55) B.roof.quad(F.P(0.2, gy + 0.15, 0), F.P(len - 0.2, gy + 0.15, 0), F.P(len - 0.2, gy + 0.15 - d * 0.4, d), F.P(0.2, gy + 0.15 - d * 0.4, d));
    if (main && storeys >= 3 && len > 8 && rng() < 0.35) { const vb = gy + 3.05, u0 = 1 + rng() * (len - 8) * 0.5, u1 = Math.min(len - 1, u0 + 6 + rng() * 6); fbox(B.wood, F, u0, u1, vb - 0.18, vb, 0, 1); fbox(B.wood, F, u0, u1, vb, vb + 0.95, 0.92, 1); }
  }
  roof(ctx, h);
  const R = Math.max(...pts.map((p) => Math.hypot(p.x - mx, p.z - mz)));
  ctx.solids.addCustom(mx, mz, R, (x, z) => (inside(pts, x, z) ? yt : -Infinity));
  if (!h.head) state.count++;
}
// How far the roof has climbed at a point of the house: from the nearest open side, down again towards a court, and no further than `cap`.
const climb = (h, part, x, z) => { let d = part.some((a) => open(a.on)) || h.cap < 90 ? h.cap : 0; part.forEach((a, i) => { if (open(a.on)) { const f = inward(part, i); d = Math.min(d, f[0] * x + f[1] * z + f[2]); } }); return Math.max(0, d) * SLOPE; };
const climbAt = (h, x, z) => { let best = null, bd = Infinity; for (const p of h.parts) { let d = 0; p.forEach((a, i) => { const f = inward(p, i); d = Math.max(d, -(f[0] * x + f[1] * z + f[2])); }); if (d < bd) { bd = d; best = p; } } return climb(h, best, x, z); };

function bareWall(ctx, h, A, C, state, from) {
  const len = Math.hypot(C.x - A.x, C.z - A.z), nx = -(inward([A, C], 0)[0]), nz = -(inward([A, C], 0)[1]), mx = (A.x + C.x) / 2 + nx * 0.4, mz = (A.z + C.z) / 2 + nz * 0.4;
  let y0 = from; if (y0 === undefined) { const by = state.row.find((o) => o !== h && inside(o.pts, mx, mz)); y0 = by ? by.yt : h.yb; if (y0 >= h.yt - 0.05) return; }
  const n = 4, B = ctx.bufs['plain' + h.tint], P = (k) => { const t = k / n, x = A.x + (C.x - A.x) * t, z = A.z + (C.z - A.z) * t; return [x, h.yt + climbAt(h, x - nx * 0.05, z - nz * 0.05), z]; };
  if (y0 < h.yt - 0.05) B.quad([A.x, y0, A.z], [C.x, y0, C.z], [C.x, h.yt, C.z], [A.x, h.yt, A.z]);
  for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1); if (len > 0.5 && p[1] + q[1] > 2 * h.yt + 0.05) B.quad([p[0], h.yt, p[2]], [q[0], h.yt, q[2]], q, p); }
}
// A flat face with several corners, its tiles running down the slope: `u` is the way the eaves run.
function plane(buf, pts, u, dir = UP) {
  const o = pts[0], k = Math.hypot(1, SLOPE), uv = (p) => { const dx = p[0] - o[0], dz = p[2] - o[2]; return [(dx * u[0] + dz * u[1]) / buf.tu, (k * (dx * u[1] - dz * u[0])) / buf.tv]; };
  for (let i = 1; i < pts.length - 1; i += 2) {
    const q = [pts[0], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]], a = q[0], b = q[2], c = q[1], d = q[3], e = [b[0] - a[0], b[2] - a[2]], g = [d[0] - c[0], d[2] - c[2]];
    const ny = e[1] * g[0] - e[0] * g[1], t = ny * dir[1] >= 0 ? q : [...q].reverse(); buf.quadUV(...t, ...t.map(uv));
  }
}
function roof(ctx, h) {
  const B = ctx.bufs, y = h.yt;
  if (!h.cap) { terrace(ctx, h); return; }
  for (const part of h.parts) {
    const sides = part.map((a, i) => (open(a.on) ? inward(part, i) : null)), high = h.cap * SLOPE;
    if (h.cap > 90 && !sides.some(Boolean)) { plane(B.roof, part.map((p) => [p.x, y, p.z]), [1, 0]); continue; }
    if (h.cap < 90) { let top = part; for (const f of sides) if (f && top) top = clip(top, [f[0], f[1], f[2] - h.cap], 'cut'); if (top) plane(h.cap < 6 ? B[h.top] : B.roof, top.map((p) => [p.x, y + high - (h.cap < 6 ? 0.25 : 0), p.z]), [1, 0]); }
    sides.forEach((f, i) => {
      if (!f) return;
      let face = part; if (h.cap < 90) face = clip(face, [-f[0], -f[1], h.cap - f[2]], 'cut');
      for (let j = 0; j < sides.length && face; j++) if (j !== i && sides[j]) face = clip(face, less(sides[j], f), 'cut');
      if (!face) return;
      const A = part[i], C = part[(i + 1) % part.length], l = Math.hypot(C.x - A.x, C.z - A.z), u = [(C.x - A.x) / l, (C.z - A.z) / l];
      plane(B.roof, face.map((p) => [p.x, y + Math.max(0, f[0] * p.x + f[1] * p.z + f[2]) * SLOPE, p.z]), u);
      const o = part[i].on === 'gap' ? 0.25 : 0.5; // the eaves stand out over the street
      plane(B.roof, [[A.x - f[0] * o, y - o * SLOPE, A.z - f[1] * o], [C.x - f[0] * o, y - o * SLOPE, C.z - f[1] * o], [C.x, y, C.z], [A.x, y, A.z]], u);
    });
  }
}

// A flat roof behind a low parapet, sometimes with a room built on it.
function terrace(ctx, h) {
  const B = ctx.bufs, y = h.yt, p = h.pts, far = !h.fine && GFX.lean;
  for (const part of h.parts) plane(B[h.top], part.map((a) => [a.x, y - 0.5, a.z]), [1, 0]);
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (far || !h.fine && !open(a.on) || a.on === 'cut' || Math.hypot(a.x - b.x, a.z - b.z) < 0.6) return; const f = inward(p, i), F = frame([a.x, a.z], [b.x, b.z], 0, [(a.x + b.x) / 2 + f[0], (a.z + b.z) / 2 + f[1]]); fbox(B['plain' + h.tint], F, 0, F.L, y - 0.5, y + 0.12, -0.3, 0.04); });
  if (dice(...h.mid, 4) > 0.6) return;
  const k = p.reduce((m, a, i) => { const l = (j) => Math.hypot(p[j].x - p[(j + 1) % p.length].x, p[j].z - p[(j + 1) % p.length].z); return l(i) > l(m) ? i : m; }, 0), f = inward(p, k), w = 2.4, d = 2;
  ctx.push(h.mid[0], h.mid[1], Math.atan2(-f[0], -f[1]));
  if ([[-w, -d], [w, -d], [w, d], [-w, d]].every(([u, v]) => { const q = ctx.toWorld(u, 0, v); return inside(p, q[0], q[2]) && gapTo(p, q[0], q[2]) > 0.6; })) { box(B['plain' + h.tint], -w, w, y - 0.5, y + 2.2, -d, d, { top: false }); gable(B.roof, B['plain' + h.tint], -w, w, y + 2.2, -d, d, { rise: 0.8, over: 0.35, alongX: true }); }
  ctx.pop();
}

// ---------- the invented blocks ----------
// A row of houses follows each side of the block, as deep as a shop with a room behind it; the middle is left open as a court,
// reached by a passage. A block too narrow for that is built over.
// `store`: a warehouse, always with a court to load in, and low.
const LONG = GFX.lean ? 42 : 37; // about how long a house is
function block(corners, rng, out, store = false) {
  const p = round(corners.map(([x, z]) => ({ x, z, on: 'street' }))), whole = Math.abs(area(p)), parts = convex(p).map((q) => q.map((a) => (a.on === 'cut' ? { ...a, on: 'party' } : a)));
  let D = (store ? 8 : 9.4) + rng() * 2; const courts = [], ring = (d) => { courts.length = 0; let sum = 0; for (const q of parts) { let c = q; q.forEach((a, i) => { if (a.on === 'street' && c) { const f = inward(q, i); c = clip(c, [f[0], f[1], f[2] - d], 'edge'); } }); if (c) { const s = Math.abs(area(c)); if (s > 6) { courts.push(c); sum += s; } } } return sum; };
  const big = whole > 900, share = big ? ring(D) / whole : 0; if (share > 0.24) { D += 2.2; ring(D); }
  const yard = courts.reduce((s, c) => s + Math.abs(area(c)), 0); if (!big || yard < 45) { D = Infinity; courts.length = 0; }
  const lots = [];
  parts.forEach((q, of) => {
    const f = q.map((a, i) => (a.on === 'street' ? inward(q, i) : null));
    if (!f.some(Boolean)) { lots.push({ q, len: 0, of }); return; }
    f.forEach((g, i) => {
      if (!g) return; let r = q; if (D < 99) r = clip(r, [-g[0], -g[1], D - g[2]], 'court');
      for (let j = 0; j < f.length && r; j++) if (j !== i && f[j]) r = clip(r, less(f[j], g), 'party');
      if (r && Math.abs(area(r)) > 3) lots.push({ q: r, g, len: Math.hypot(q[(i + 1) % q.length].x - q[i].x, q[(i + 1) % q.length].z - q[i].z), A: q[i], C: q[(i + 1) % q.length], of });
    });
  });
  const row = [], longest = lots.reduce((m, l) => (l.len > (m?.len ?? 0) ? l : m), null);
  const add = (l, q) => { if (Math.abs(area(q)) > 14) { const e = { pts: q, parts: [q], cap: Infinity, size: Math.abs(area(q)) }; row.push(e); (l.row ??= []).push(e); } };
  for (const l of lots) {
    const pass = courts.length && l === longest && l.len > 15, k = Math.max(pass ? 2 : 1, Math.round(l.len / LONG));
    if (k === 1) { add(l, l.q); continue; }
    const u = [(l.C.x - l.A.x) / l.len, (l.C.z - l.A.z) / l.len], t0 = u[0] * l.A.x + u[1] * l.A.z, cut = (t) => [u[0], u[1], -(t0 + t)], gap = pass ? 1 + Math.floor(rng() * (k - 1)) : -1;
    let rest = l.q; for (let m = 1; m <= k && rest; m++) {
      const t = (l.len * m) / k + (m < k ? (rng() - 0.5) * 5 : 0), w = m === gap ? 1.5 : 0; if (m === k) { add(l, rest); break; }
      const c = cut(t - w), d = cut(t + w), one = clip(rest, [-c[0], -c[1], -c[2]], w ? 'gap' : 'party'); if (one) add(l, one); rest = clip(rest, d, w ? 'gap' : 'party');
    }
  }
  // round a corner, the last lot of one side and the first of the next are often one house
  const head = (e) => (e.head ? head(e.head) : e);
  lots.forEach((l, i) => {
    const n = lots[i + 1]?.of === l.of ? lots[i + 1] : lots.find((o) => o.of === l.of); if (!n || n === l || !l.row || !n.row) return;
    const a = head(l.row[l.row.length - 1]), b = head(n.row[0]), least = Math.min(a.size, b.size); if (a === b || (least > 90 && (a.size + b.size > 620 || rng() > 0.75))) return;
    b.head = a; a.size += b.size;
  });
  row.sort((a, b) => !!a.head - !!b.head); for (const e of row) if (e.head) e.head = head(e);
  out.push({ row, courts, yard, store, tall: store ? 1.7 : 2.2 + rng() * 1.9 });
}

function dress(ctx, terrain, h, rng, focus, tall) {
  const B = h.pts; h.mid = middle(B); let lo = Infinity, hi = -Infinity, street = 0, n = 0, wide = 0, m = 0;
  B.forEach((a, i) => { const b = B[(i + 1) % B.length]; for (const t of [0, 0.5]) { const y = terrain.h(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); lo = Math.min(lo, y); hi = Math.max(hi, y); if (a.on === 'street') { street += y; n++; if (terrain.roadDist((a.x + b.x) / 2, (a.z + b.z) / 2, false) < 4) { wide += y; m++; } } } });
  h.drop = hi - lo;
  const size = Math.abs(area(B)), main = m > 0;
  h.storeys = size < 45 && !h.head ? 2 : Math.max(2, Math.min(5, Math.round(tall + (main ? 0.5 : 0) + (rng() - 0.5) * 2.2))); // at most five, by Trajan's limit of sixty feet
  h.centre = Math.max(m ? wide / m + 0.4 : n ? street / n : (lo + hi) / 2, hi - 2.8); // the ground floor is level with the main street; behind, the house may be dug into the slope
  h.yb = lo - 1; h.gy = h.centre + GROUND; h.yt = h.gy + (h.storeys - 1) * FLOOR; h.tint = Math.floor(rng() * ctx.plasterCount);
  // roofs: mostly tiled, some flat terraces, plastered or of brick and mortar
  const d = dice(...h.mid, 3); if (h.cap > 90 && d < 0.22) { h.cap = 0; h.top = d < 0.14 ? 'stucco' : 'brick'; } else h.top = h.cap < 90 && d < 0.45 ? 'stucco' : 'brick';
  if (h.head && Math.abs(h.centre - h.head.centre) > 1.3) h.head = null; // streets at different levels: two houses after all
  if (h.head) for (const k of ['storeys', 'centre', 'gy', 'yt', 'tint', 'cap', 'top']) h[k] = h.head[k];
  const within = (f) => focus.some(([x, z, r]) => (h.mid[0] - x) ** 2 + (h.mid[1] - z) ** 2 < (r * f) ** 2);
  h.fine = within(1); h.close = within(GFX.lean ? 0.3 : 0.6); // windows round the courts are cut out only nearer by
}

// Builds the houses of the given blocks and furnishes their courts.
function raise(ctx, terrain, blocks, rng, focus, state) {
  for (const b of blocks) {
    for (const q of b.row) dress(ctx, terrain, q, rng, focus, b.tall);
    b.row = b.row.filter((q) => q.drop < 9); // not across a cliff
    state.row = b.row; for (const q of b.row) house(ctx, terrain, q, rng, state);
    if (b.yard < 45) continue; state.courts++;
    // in the court: trees in a garden, or a fountain and a few pots
    const big = b.courts.reduce((m, c) => (Math.abs(area(c)) > Math.abs(area(m)) ? c : m)), [x, z] = middle(big), garden = !b.store && rng() < 0.4;
    const clear = (px, pz, r) => ![0, 1, 2, 3, 4, 5].some((k) => ctx.solids.inside(px + Math.cos(k * 1.047) * r, pz + Math.sin(k * 1.047) * r));
    if (garden) for (const c of b.row.some((q) => q.fine) ? b.courts : [big]) for (let k = b.row.some((q) => q.fine) ? Math.min(3, 1 + Math.floor(Math.abs(area(c)) / 150)) : GFX.lean ? 0 : 1; k > 0; k--) { const [cx, cz] = middle(c), v = c[Math.floor(rng() * c.length)], t = rng() * 0.7, px = cx + (v.x - cx) * t, pz = cz + (v.z - cz) * t; if (clear(px, pz, 2.4)) ctx.plants.push([rng() < 0.4 ? 'cypress' : rng() < 0.6 ? 'fig' : 'olive', px, terrain.h(px, pz) - 0.1, pz, 0.45 + rng() * 0.25]); }
    else if (clear(x, z, 2)) { ctx.push(x, z, rng() * 6.283); trough(ctx, terrain.h(x, z)); ctx.pop(); }
  }
}

// The rest of the centre in the same manner, all of it invented. `pause` is awaited now and then with the share done.
export async function buildCentre(ctx, terrain, rng, focus, pause) {
  const state = { count: 0, courts: 0 }, all = [...REST.map((p) => [p, false]), ...STORES.map((p) => [p, true])], N = 120;
  for (let i = 0; i < all.length; i += N) {
    const blocks = []; ctx.begin(0, 0, 0, 0);
    for (const [p, store] of all.slice(i, i + N)) block(Array.from({ length: p.length / 2 }, (_, k) => [p[2 * k], p[2 * k + 1]]), rng, blocks, store);
    raise(ctx, terrain, blocks, rng, focus, state); await pause(Math.min(1, (i + N) / all.length));
  }
  return { houses: state.count, courts: state.courts, blocks: all.length };
}

export function buildSubura(ctx, terrain, rng, focus) {
  const state = { count: 0, courts: 0 }, blocks = [], h = (x, z) => terrain.h(x, z), B = ctx.bufs; ctx.begin(0, 0, 0, 0);
  for (const b of LAID) block(b, rng, blocks);
  const carved = CARVED.map(({ pts, fronts }) => {
    const raw = pts.map(([x, z, shared]) => ({ x, z, on: shared ? 'party' : 'street' })), p = round(raw);
    return { pts: p, parts: convex(p), cap: 4.2, fronts: p === raw ? fronts : null };
  });
  blocks.push({ row: carved, courts: [], yard: 0, tall: 3.4 });
  raise(ctx, terrain, blocks, rng, focus, state);
  // columns and piers on the carved pieces, each joined to the next by a beam
  let last = null; const post = B.travertine;
  for (const [x, z] of DOTS) {
    if (ctx.solids.inside(x, z)) { last = null; continue; }
    const y = h(x, z); ctx.column(x, y, z, 3.1, 0.42, 0, false); box(post, x - 0.3, x + 0.3, y - 0.8, y + 0.02, z - 0.3, z + 0.3);
    if (last && Math.hypot(x - last[0], z - last[2]) < 6.5) { const y1 = Math.max(y, last[1]) + 3.1, F = frame([last[0], last[2]], [x, z], 0, [last[0] + 99, last[2] + 57]); for (const e of both) { facing(B.stucco, e > 0 ? UP : DOWN, F.P(0, y1 + (e > 0 ? 0.4 : -0.05), -0.24), F.P(F.L, y1 + (e > 0 ? 0.4 : -0.05), -0.24), F.P(F.L, y1 + (e > 0 ? 0.4 : -0.05), 0.24), F.P(0, y1 + (e > 0 ? 0.4 : -0.05), 0.24)); fbox(B.stucco, F, 0, F.L, y1 - 0.05, y1 + 0.4, e * 0.24 - 0.01, e * 0.24 + 0.01); } }
    last = [x, y, z];
  }
  return { houses: state.count, courts: state.courts };
}

// ---------- the Porticus of Livia ----------
// Dedicated in 7 BC on the site of a rich man's palace that Augustus pulled down: a garden inside a double colonnade, famous for one
// great vine that shaded all its walks, with an altar of Concord in the middle. The outline, the double row of columns, the
// niches and the stair from the Clivus Suburanus are on the marble plan; heights, planting and the look of the altar are restored.
// +z faces the street.
export function porticuslivia(ctx) {
  const B = ctx.bufs, W = 41, N = 59, H = 9.6, M = 13, c = [0, 0], doors = [door(W - 9, 1.8, 4), door(W, 2.6, 5.4), door(W + 9, 1.8, 4)];
  for (const [x0, x1, z0, z1] of [[-W - 0.4, W + 0.4, N, N + 0.4], [-W - 0.4, W + 0.4, -N - 0.4, -N], [-W - 0.4, -W, -N, N], [W, W + 0.4, -N, N]]) box(B.ashlar, x0, x1, -8, 0.08, z0, z1); // the platform
  wall(ctx, [-W, N], [W, N], c, H, { doors, inn: 'painted', dado: 'porfido' }); wall(ctx, [-W, -N], [W, -N], c, H, { doors: [door(W, 1.8, 3.8)], inn: 'painted', dado: 'porfido' });
  for (const s of both) wall(ctx, [s * W, -N], [s * W, N], c, H, { inn: 'painted', dado: 'porfido' });
  peristyle(ctx, -W + 1.2, W - 1.2, -N + 1.2, N - 1.2, { m: M, colH: 6.6, tints: [1, 2], pitch: 4.4, mid: null });
  const a = W - 1.2 - M / 2, b = N - 1.2 - M / 2, nx = Math.round((2 * a) / 4.4), nz = Math.round((2 * b) / 4.4); // the second row, halfway to the wall
  for (let i = 0; i <= nx; i++) for (const s of both) ctx.column(-a + (2 * a * i) / nx, 0.15, s * b, 7.4, 0.8, 3, false); for (let i = 1; i < nz; i++) for (const s of both) ctx.column(s * a, 0.15, -b + (2 * b * i) / nz, 7.4, 0.8, 3, false);
  // niches in the long walls, square and round in turn, with statues
  for (const s of both) for (let i = 0; i < 7; i++) { const z = -45 + i * 15, F = frame([s * (W - 1.2), z - 2], [s * (W - 1.2), z + 2], 0, [0, z], true); fbox(B.fine, F, 0.2, 3.8, 0.15, 5.4, 0, 0.12); fbox(B.void, F, 0.7, 3.3, 0.9, 4.9, 0.12, 0.14); figure(ctx, s * (W - 2.1), z, -s * Math.PI / 2, ['matron', 'apollo', 'venus', 'philosopher', 'woman', 'mercury', 'priest'][i], false); }
  // the garden: walks, fountains in the corners, the vine on its trellis, and the altar
  const gx = W - 1.2 - M, gz = N - 1.2 - M; floor(ctx, 'paving', -2.4, 2.4, -gz + 0.6, gz - 0.6, 0.06); for (const s of both) floor(ctx, 'paving', ...(s > 0 ? [2.4, gx - 0.6] : [-gx + 0.6, -2.4]), -2.4, 2.4, 0.06);
  for (const s of both) for (const e of both) { pool(ctx, ...(s > 0 ? [gx - 9, gx - 3] : [3 - gx, 9 - gx]), ...(e > 0 ? [gz - 9, gz - 3] : [3 - gz, 9 - gz]), 0.6); }
  for (const e of both) for (let k = 0; k < 6; k++) { const z = e * (14 + k * 5); for (const s of both) { box(B.wood, s * 3 - 0.09, s * 3 + 0.09, 0, 2.9, z - 0.09, z + 0.09); if (k % 2 === 0) ctx.plants.push(['vine', ...ctx.toWorld(s * 3.6, -0.1, z + 1.2), 0.85]); } box(B.wood, -3.5, 3.5, 2.9, 3.04, z - 0.07, z + 0.07, { bottom: true }); }
  for (const e of both) for (const s of both) box(B.wood, s * 3 - 0.07, s * 3 + 0.07, 3.04, 3.16, ...(e > 0 ? [13.5, 39.5] : [-39.5, -13.5]), { bottom: true });
  for (const s of both) for (const z of [-26, -12, 12, 26]) ctx.plants.push([Math.abs(z) > 20 ? 'cypress' : 'oak', ...ctx.toWorld(s * 15, -0.1, z), 0.62]);
  for (const [x0, x1, z0, z1] of [[-7, 7, 6.4, 7], [-7, 7, -7, -6.4], [6.4, 7, -6.4, 6.4], [-7, -6.4, -6.4, 6.4]]) { const across = x1 - x0 > 2; for (const s of across ? both : [0]) { const [p, q] = across ? (s > 0 ? [2, 7] : [-7, -2]) : [x0, x1]; box(B.fine, p, q, 0, 3.4, z0, z1); box(B.fine, p - 0.15, q + 0.15, 3.4, 3.7, z0 - 0.15, z1 + 0.15, { bottom: true }); ctx.solid(p, q, z0, z1, 3.7); } }
  floor(ctx, 'floor', -6.4, 6.4, -6.4, 6.4, 0.1); for (let i = 0; i < 3; i++) box(B.fine, -2.4 + i * 0.35, 2.4 - i * 0.35, 0.1 + i * 0.22, 0.32 + i * 0.22, -1.8 + i * 0.35, 1.8 - i * 0.35); box(B.fine, -1.2, 1.2, 0.7, 1.9, -0.7, 0.7); box(B.fine, -1.35, 1.35, 1.9, 2.05, -0.85, 0.85, { bottom: true }); ctx.solid(-2.4, 2.4, -1.8, 1.8, 1.9);
  // the broad stair down to the street, and the porch at its head
  const S = 12, n = 28, drop = 4.8, L = 9.6; box(B.travertine, -S, S, -8, 0.08, N + 0.4, N + 3.4); ctx.solid(-S, S, N, N + 3.4, 0.08);
  for (let i = 0; i < n; i++) { const y = 0.08 - (i * drop) / n, z = N + 3.4 + (i * L) / n; box(B.travertine, -S, S, y - 1.5, y, z, z + L / n + 0.02); }
  ctx.solid(-S, S, N + 3.4, N + 3.4 + L, 0.08, 0.08 - drop); for (const s of both) { const q = s > 0 ? [S, S + 1.2] : [-S - 1.2, -S]; box(B.travertine, ...q, -8, 0.9, N + 0.4, N + 6); ctx.solid(...q, N + 0.4, N + 6, 0.9); statue(B, s * (S + 0.6), 0.9, N + 5, 2.5, 0, s > 0 ? 'matron' : 'general'); }
}

// ---------- the Fountain of Orpheus ----------
// Martial, who lived near by, describes it: Orpheus at the top of a wet theatre, with the beasts and the eagle round him. The marble
// plan shows a great round basin with two small ones where the street forks.
export function orpheus(ctx) {
  const B = ctx.bufs, o = { n: 36 };
  turn(B.travertine, [[3.3, -0.6], [3.3, 0.18], [2.9, 0.18], [2.9, 0.85], [2.55, 0.85], [2.55, 0.5]], o); turn(B.pool, [[2.56, 0.66], [1.9, 0.66]], o);
  turn(B.fine, [[2, 0.4], [2, 1.15], [1.55, 1.15], [1.55, 1.6], [1.1, 1.6], [1.1, 2.05], [0.7, 2.05], [0.7, 2.5], [0, 2.5]], o);
  statue({ fine: B.cast, bronze: B.cast, gold: B.gold }, 0, 2.5, 0, 2.1, 0, 'apollo'); ctx.solid(-2.9, 2.9, -2, 2, 2.5); ctx.solid(-2, 2, -2.9, 2.9, 2.5);
  for (const s of both) { const q = { ...o, x: s * 5.1 }; turn(B.travertine, [[1.5, -0.6], [1.5, 0.75], [1.2, 0.75], [1.2, 0.4]], q); turn(B.pool, [[1.21, 0.58], [0, 0.58]], q); box(B.fine, s * 5.1 - 0.2, s * 5.1 + 0.2, 0.3, 1.5, -0.2, 0.2); ctx.solid(s * 5.1 - 1.3, s * 5.1 + 1.3, -1.3, 1.3, 0.9); }
}
