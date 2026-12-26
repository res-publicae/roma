import { box, gable, limb, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { facing } from './vestals.js';
import { turn } from './pantheon.js';
import { wall, floor, level, pool, peristyle, figure, door } from './thermae.js';
import { front, trough } from './city.js';
import { GFX } from './device.js';
import { mulberry32 } from './util.js';
import { shopRow } from './materials.js';
import { area, clip, convex, dice, gapTo, inside, inward, less, middle, open, round } from './outline.js';
import { furnish, layout, wish } from './kinds.js';
import { crates, hedge, jars, rafter, sacks, shed as hut, timber, wagon } from './fittings.js';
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

// ---------- one house ----------
// A row of painted shops, in the colour of the house. Each bay (on a phone each pair) is picked by lot, never the same twice running.
function painted(buf, h, a, c, len, seed) {
  const R = mulberry32(seed * 7919 + 3), n = Math.max(1, Math.round(len / 4.6)), step = GFX.lean ? 2 : 1, luck = mulberry32(h.tint * 31 + Math.round(h.mid[0] * 7 + h.mid[1] * 13))(), v = shopRow(h.tint, luck < 0.55 ? 0 : luck < 0.8 ? 1 : 2);
  const at = (k) => [a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n];
  const sold = []; for (let k = 0, was = -1; k < n; k += step) {
    let b = Math.floor(R() * 8); if (b === was) b = (b + 3) % 8; was = (b + step - 1) % 8;
    const e = Math.min(n, k + step), p = at(k), q = at(e); buf.quad([p[0], h.yb, p[1]], [q[0], h.yb, q[1]], [q[0], h.gy, q[1]], [p[0], h.gy, p[1]], [b / 2, v, (b + e - k) / 2, v + 1]);
    for (let j = k; j < e; j++) sold.push((b + j - k) % 8);
  }
  return sold; // what each bay shows
}
// `parts`: the convex pieces of its outline; `deep`: how far in the roof climbs before it comes down again to a court.
function house(ctx, terrain, h, rng, state) {
  const B = ctx.bufs, { pts, yb, gy, yt, storeys, tint, centre, fine } = h, wall2 = B['plaster' + tint], n = pts.length, [mx, mz] = h.mid;
  const uo = rng() < 0.5 ? 0 : 0.5;
  for (let i = 0; i < n; i++) {
    const A = pts[i], C = pts[(i + 1) % n], len = Math.hypot(C.x - A.x, C.z - A.z); if (len < 0.3) continue;
    const note = open(A.on) && h.cap && ctx.nearby ? { a: [A.x, A.z], c: [C.x, C.z], ref: null, gy, yt, eave: A.on === 'gap' ? 0.25 : 0.5, lean: 0, balcony: null, bays: 0, seed: state.count * 53 + i * 7, foot: centre } : null;
    let sold = null; if (!open(A.on) && A.on !== 'gate') { // a wall shared with a neighbour shows only above the lower of the two
      if (A.on === 'party') bareWall(ctx, h, A, C, state); continue;
    }
    const a = [A.x, A.z], c = [C.x, C.z], shops = A.on === 'street', out = inward(pts, i), ref = [(A.x + C.x) / 2 + out[0], (A.z + C.z) / 2 + out[1]], cuts = h.fronts?.[i] || null;
    if ((shops ? fine : h.close) && len > 1.6) front(ctx, terrain, a, c, ref, { yb, gy, yt, centre, storeys, tint, seed: state.count * 7 + i, shops, wide: 4.7, cuts, room: (x, z) => inside(pts, x, z) });
    else {
      if (shops) sold = painted(B.shop, h, a, c, len, state.count * 13 + i * 5);
      else B['plain' + tint].quad([a[0], yb, a[1]], [c[0], yb, c[1]], [c[0], gy, c[1]], [a[0], gy, a[1]]);
      const nb = Math.max(1, Math.round(len / 3.2)) / 4, u4 = ((state.count * 7 + i * 3) % 4) / 4, v4 = ((state.count * 5) % 4) / 4;
      wall2.quad([a[0], gy, a[1]], [c[0], gy, c[1]], [c[0], yt, c[1]], [a[0], yt, a[1]], [u4, v4, u4 + nb, v4 + (storeys - 1) / 4]);
    }
    if (A.on === 'gap' || A.on === 'gate') bareWall(ctx, h, A, C, state, yt);
    if (note) { note.ref = ref; note.shops = sold; if (shops && !cuts) note.bays = Math.max(1, Math.round(len / (fine ? 4.7 : 4.6))); ctx.nearby.wall(note); }
    if (!shops) continue;
    const F = frame(a, c, 0, ref); if (!fine && !GFX.lean) { for (const [y, w] of [[gy + 0.12, 0.18], [yt, 0.24]]) B.stucco.quad(F.P(0, y - 0.27, w), F.P(len, y - 0.27, w), F.P(len, y, w), F.P(0, y, w)); } // from afar only the face of a moulding shows
    // a tiled lean-to over the shops, narrower in an alley, and on taller houses in the wider streets a timber balcony
    if (state.plain && (GFX.lean || len < 7)) continue;
    const main = (state.main ?? ((x, z) => terrain.roadDist(x, z, false) < 4))((A.x + C.x) / 2, (A.z + C.z) / 2), d = main ? 1.5 : 0.8;
    if (len > 5 && rng() < 0.55) { if (note) note.lean = d; B.roof.quad(F.P(0.2, gy + 0.15, 0), F.P(len - 0.2, gy + 0.15, 0), F.P(len - 0.2, gy + 0.15 - d * 0.4, d), F.P(0.2, gy + 0.15 - d * 0.4, d)); }
    if (main && storeys >= 3 && len > 8 && rng() < 0.35) { const vb = gy + 3.05, u0 = 1 + rng() * (len - 8) * 0.5, u1 = Math.min(len - 1, u0 + 6 + rng() * 6); if (note) note.balcony = [u0, u1]; fbox(B.wood, F, u0, u1, vb - 0.18, vb, 0, 1); fbox(B.wood, F, u0, u1, vb, vb + 0.95, 0.92, 1); }
  }
  roof(ctx, h);
  const R = Math.max(...pts.map((p) => Math.hypot(p.x - mx, p.z - mz)));
  ctx.solids.addCustom(mx, mz, R, (x, z) => (inside(pts, x, z) ? yt : -Infinity)); ctx.hidden?.add(pts, yt - 0.6); // a terrace lies a little below its parapet
  if (!h.head && !h.part) state.count++;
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
// Some blocks hold private houses, a small bath or a workshop instead (kinds.js).
function block(corners, rng, out, terrain, store = false, plain = false) {
  const p = round(corners.map(([x, z]) => ({ x, z, on: 'street' }))), whole = Math.abs(area(p)), parts = convex(p).map((q) => q.map((a) => (a.on === 'cut' ? { ...a, on: 'party' } : a)));
  let D = (store ? 8 : 9.4) + rng() * 2, plan = null; const courts = [], ring = (d) => { courts.length = 0; let sum = 0; for (const q of parts) { let c = q; q.forEach((a, i) => { if (a.on === 'street' && c) { const f = inward(q, i); c = clip(c, [f[0], f[1], f[2] - d], 'edge'); } }); if (c) { const s = Math.abs(area(c)); if (s > 6) { courts.push(c); c.of = q; sum += s; } } } return sum; };
  const kind = plain || store || whole < 1100 ? null : wish(p, terrain);
  if (kind) {
    const D0 = D; D = 6.4 + rng(); ring(D); const c = courts.reduce((m, c) => (m && Math.abs(area(m)) >= Math.abs(area(c)) ? m : c), null);
    if (c) { const q = c.of, len = (i) => Math.hypot(q[i].x - q[(i + 1) % q.length].x, q[i].z - q[(i + 1) % q.length].z); let i = -1; q.forEach((a, k) => { if (a.on === 'street' && (i < 0 || len(k) > len(i))) i = k; }); if (i >= 0) plan = layout(kind, q, i, c, D, terrain); if (plan) plan.A = q[i]; }
    if (!plan) D = D0;
  }
  const big = whole > 900, share = big ? ring(D) / whole : 0; if (share > 0.24 && !plan) { D += 2.2; ring(D); }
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
  const row = [], longest = plan ? lots.find((l) => l.A === plan.A) : lots.reduce((m, l) => (l.len > (m?.len ?? 0) ? l : m), null);
  const add = (l, q) => { if (Math.abs(area(q)) > 14) { const e = { pts: q, parts: [q], cap: Infinity, size: Math.abs(area(q)) }; row.push(e); (l.row ??= []).push(e); } };
  for (const l of lots) {
    const pass = courts.length && l === longest && l.len > 15, k = Math.max(pass ? 2 : 1, Math.round(l.len / LONG));
    if (k === 1) { add(l, l.q); continue; }
    const u = [(l.C.x - l.A.x) / l.len, (l.C.z - l.A.z) / l.len], t0 = u[0] * l.A.x + u[1] * l.A.z, cut = (t) => [u[0], u[1], -(t0 + t)], gap = pass ? 1 + Math.floor(rng() * (k - 1)) : -1;
    if (plan && l === longest) { // a way in for every house, and a wall between neighbours
      let rest = l.q, n = 0; for (const { t, w } of plan.cuts) { const c = cut(t - w), one = rest && clip(rest, [-c[0], -c[1], -c[2]], w ? 'gate' : 'party'); if (one) { add(l, one); if (n++ % 2 && plan.kind === 'house') row[row.length - 1].part = true; } rest = rest && clip(rest, cut(t + w), w ? 'gate' : 'party'); }
      if (rest) { add(l, rest); if (plan.kind === 'house') row[row.length - 1].part = true; } continue;
    }
    let rest = l.q; for (let m = 1; m <= k && rest; m++) {
      const t = (l.len * m) / k + (m < k ? (rng() - 0.5) * 5 : 0), w = m === gap ? 1.5 : 0; if (m === k) { add(l, rest); break; }
      const c = cut(t - w), d = cut(t + w), one = clip(rest, [-c[0], -c[1], -c[2]], w ? 'gap' : 'party'); if (one) add(l, one); rest = clip(rest, d, w ? 'gap' : 'party');
    }
  }
  if (plan) for (const e of row) e.low = plan.kind === 'house' ? 2 : 3;
  // round a corner, the last lot of one side and the first of the next are often one house
  const head = (e) => (e.head ? head(e.head) : e);
  lots.forEach((l, i) => {
    const n = lots[i + 1]?.of === l.of ? lots[i + 1] : lots.find((o) => o.of === l.of); if (!n || n === l || !l.row || !n.row) return;
    const a = head(l.row[l.row.length - 1]), b = head(n.row[0]), least = Math.min(a.size, b.size); if (a === b || (least > 90 && (a.size + b.size > 620 || rng() > 0.75))) return;
    b.head = a; a.size += b.size;
  });
  if (plan) for (const w of plan.wings) row.push({ pts: w, parts: [w], cap: Infinity, size: Math.abs(area(w)), low: 1, part: true });
  // along the front with the ways in, each house takes its height from the one before, so that the roof runs on over the passages
  if (plan && longest.row) for (let i = 1; i < longest.row.length; i++) { const a = head(longest.row[i - 1]), b = head(longest.row[i]); let o = a; while (o && o !== b) o = o.twin; if (!o && !b.twin) b.twin = a; }
  const rank = (e) => (e.head ? 1000 : e.twin ? 1 + rank(e.twin) : 0);
  row.sort((a, b) => rank(a) - rank(b)); for (const e of row) if (e.head) e.head = head(e);
  out.push({ row, courts, yard, store, plan, tall: store ? 1.7 : 2.2 + rng() * 1.9 });
}

function dress(ctx, terrain, h, rng, focus, tall) {
  const B = h.pts; h.mid = middle(B); let lo = Infinity, hi = -Infinity, street = 0, n = 0, wide = 0, m = 0;
  B.forEach((a, i) => { const b = B[(i + 1) % B.length]; for (const t of [0, 0.5]) { const y = terrain.h(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); lo = Math.min(lo, y); hi = Math.max(hi, y); if (a.on === 'street') { street += y; n++; if (terrain.roadDist((a.x + b.x) / 2, (a.z + b.z) / 2, false) < 4) { wide += y; m++; } } } });
  h.drop = hi - lo;
  const size = Math.abs(area(B)), main = m > 0;
  h.storeys = size < 45 && !h.head ? 2 : Math.max(2, Math.min(5, Math.round(tall + (main ? 0.5 : 0) + (rng() - 0.5) * 2.2))); // at most five, by Trajan's limit of sixty feet
  if (h.low) h.storeys = Math.min(h.low, h.storeys);
  h.centre = Math.max(m ? wide / m + 0.4 : n ? street / n : (lo + hi) / 2, hi - 2.8); // the ground floor is level with the main street; behind, the house may be dug into the slope
  h.yb = lo - 1; h.gy = h.centre + GROUND; h.yt = h.gy + (h.storeys - 1) * FLOOR; h.tint = Math.floor(rng() * ctx.plasterCount);
  // roofs: mostly tiled, some flat terraces, plastered or of brick and mortar
  const d = dice(...h.mid, 3); if (h.cap > 90 && d < 0.22 && h.low !== 1) { h.cap = 0; h.top = d < 0.14 ? 'stucco' : 'brick'; } else h.top = h.cap < 90 && d < 0.45 ? 'stucco' : 'brick';
  if (h.head && Math.abs(h.centre - h.head.centre) > 1.3) h.head = null; // streets at different levels: two houses after all
  if (h.twin && Math.abs(h.centre - h.twin.centre) <= 1.5) for (const k of ['storeys', 'centre', 'gy', 'yt', 'tint', 'cap', 'top']) h[k] = h.twin[k];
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
    if (b.plan) { const [x, z] = middle(b.plan.courts[0].p); furnish(ctx, terrain, b.plan, b.row, focus.some(([a, c, r]) => (a - x) ** 2 + (c - z) ** 2 < r * r), Math.floor(dice(x, z, 9) * 1e6)); state[b.plan.kind] = (state[b.plan.kind] ?? 0) + (b.plan.k ?? 1); continue; }
    // in the court: trees in a garden, or a fountain and a few pots; in larger ones also sheds, lean-tos, beds and stacked goods
    for (const c of b.courts) if (Math.abs(area(c)) > 130) fitOut(ctx, terrain, b, c, focus);
    const big = b.courts.reduce((m, c) => (Math.abs(area(c)) > Math.abs(area(m)) ? c : m)), [x, z] = middle(big), garden = !b.store && rng() < 0.4;
    const clear = (px, pz, r) => ![0, 1, 2, 3, 4, 5].some((k) => { const q = [px + Math.cos(k * 1.047) * r, pz + Math.sin(k * 1.047) * r]; return ctx.solids.inside(...q) || left(ctx, ...q); });
    if (garden) for (const c of b.row.some((q) => q.fine) ? b.courts : [big]) for (let k = b.row.some((q) => q.fine) ? Math.min(3, 1 + Math.floor(Math.abs(area(c)) / 150)) : GFX.lean ? 0 : 1; k > 0; k--) { const [cx, cz] = middle(c), v = c[Math.floor(rng() * c.length)], t = rng() * 0.7, px = cx + (v.x - cx) * t, pz = cz + (v.z - cz) * t; if (clear(px, pz, 2.4)) ctx.plants.push([rng() < 0.4 ? 'cypress' : rng() < 0.6 ? 'fig' : 'olive', px, terrain.h(px, pz) - 0.1, pz, 0.45 + rng() * 0.25]); }
    else if (clear(x, z, 2)) { ctx.push(x, z, rng() * 6.283); trough(ctx, terrain.h(x, z)); ctx.pop(); }
  }
}

// What people put up in a large court, all of it invented: a tiled lean-to on posts along the longest wall, then by lot kitchen beds,
// a shed or stacks of timber and jars. A warehouse has goods and a shed. Posts, sheds and stacks stand in the way of walkers; beds do not.
// Ground where a stack was left out because it would stand in the kitchen beds. It still counts as taken, or everything placed later would shift.
const skipped = new WeakMap(), left = (ctx, x, z) => (skipped.get(ctx.solids) ?? []).some(([a, b, w, h, u, f]) => Math.abs(x - a) < w + h && Math.abs(z - b) < w + h && Math.abs((x - a) * u[0] + (z - b) * u[1]) < w && Math.abs((x - a) * f[0] + (z - b) * f[1]) < h);
function fitOut(ctx, terrain, b, c, focus) {
  if (!skipped.has(ctx.solids)) skipped.set(ctx.solids, []); const gone = skipped.get(ctx.solids);
  const B = ctx.bufs, [cx, cz] = middle(c), near = focus.some(([x, z, r]) => (cx - x) ** 2 + (cz - z) ** 2 < r * r), fine = mulberry32(Math.floor(dice(cx, cz, 13) * 1e6)), roll = mulberry32(Math.floor(dice(cx, cz, 11) * 1e6)), len = (k) => Math.hypot(c[k].x - c[(k + 1) % c.length].x, c[k].z - c[(k + 1) % c.length].z);
  let i = -1; c.forEach((a, k) => { if (a.on !== 'party' && a.on !== 'cut' && (i < 0 || len(k) > len(i))) i = k; }); if (i < 0) return;
  const f = inward(c, i), A = c[i], L = len(i), u = [(c[(i + 1) % c.length].x - A.x) / L, (c[(i + 1) % c.length].z - A.z) / L], deep = Math.max(...c.map((a) => f[0] * a.x + f[1] * a.z + f[2])), size = Math.abs(area(c)), rot = Math.atan2(-f[0], -f[1]);
  const at = (t, d) => [A.x + u[0] * t + f[0] * d, A.z + u[1] * t + f[1] * d], doors = b.row.flatMap((q) => q.pts.filter((a) => a.on === 'gap' || a.on === 'gate'));
  // a rectangle `t` along the wall and `d` out from it: its lowest and highest ground, if it fits with `gap` metres to spare
  const fits = (t, d, w, h, gap, way = 0) => {
    let lo = Infinity, hi = -Infinity;
    for (const [p, q] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [0, 0]]) { const [x, z] = at(t + p * w, d + q * h); if (!inside(c, x, z) || gapTo(c, x, z) < gap || ctx.solids.inside(x, z) || left(ctx, x, z)) return null; const y = terrain.h(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const [x, z] = at(t, d); if (way && doors.some((a) => Math.hypot(a.x - x, a.z - z) < way + Math.max(w, h))) return null; return hi - lo < 1.5 ? [lo, hi] : null;
  };
  const put = (t, d, fn) => { const [x, z] = at(t, d); ctx.push(x, z, rot); fn(); ctx.pop(); };
  const shed = (t, d, w, h) => { const g = fits(t, d, w, h, 0.9, 3); if (!g) return false; const y = g[1] + 2.5, wall = B['plain' + b.row[0].tint] ?? B.stucco; put(t, d, () => { hut(B, wall, w, h, g[0], g[1], y, near); ctx.solid(-w, w, -h, h, y); }); return true; };
  let beds = null;
  const stack = (t, d) => { const w = 1.2 + roll() * 1.4, h = 0.7 + roll() * 0.4, g = fits(t, d, w, h, 0.5, 2.5); if (!g) return; const jars_ = roll() < 0.5, y = g[1] + (jars_ ? 0.75 : 0.9 + roll() * 0.7); if (beds && Math.abs(t - beds[0]) < w + beds[2] + 0.3 && Math.abs(d - beds[1]) < h + beds[3] + 0.3) { gone.push([...at(t, d), w, h, u, f]); return; } put(t, d, () => { if (GFX.lean && !near) box(jars_ ? B.brick : B.wood, -w, w, g[0] - 0.3, y, -h, h); else if (jars_) jars(B, w, h, g[0] + (g[1] - g[0]) * 0.4, fine, near); else timber(B, w, h, g[0] + (g[1] - g[0]) * 0.3, y + 0.3, fine, near, near ? B.plank : B.wood); ctx.solid(-w, w, -h, h, y); }); };
  if (L > 11 && deep > 8 && roll() < 0.8) { // the lean-to
    const w = 2.6, l = Math.min(L - 4, 7 + roll() * 16), t0 = 2 + roll() * (L - 4 - l), n = Math.max(2, Math.round(l / (GFX.lean ? 6 : 3.6))), g = fits(t0 + l / 2, w / 2 + 0.2, l / 2, w / 2 - 0.1, 0);
    if (g) { const y = g[1] + 2.4, P = (t, d, v) => { const [x, z] = at(t, d); return [x, v, z]; }; facing(B.roof, UP, P(t0, 0.03, y + 0.95), P(t0 + l, 0.03, y + 0.95), P(t0 + l, w + 0.4, y), P(t0, w + 0.4, y)); for (let k = 0; k <= n; k++) put(t0 + 0.2 + ((l - 0.4) * k) / n, w, () => { box(B.wood, -0.09, 0.09, g[0] - 0.3, y + 0.12, -0.09, 0.09, { top: false }); ctx.solid(-0.12, 0.12, -0.12, 0.12, y); });
      if (!GFX.lean) { limb(B.wood, P(t0, w, y + 0.03), P(t0 + l, w, y + 0.03), 0.07); for (let k = 0, m = Math.round(l / (near ? 1.1 : 1.6)); k <= m; k++) { const t = t0 + 0.08 + ((l - 0.16) * k) / m; rafter(B.wood, P(t, 0.04, y + 0.93), P(t, w + 0.33, y + 0.01), 0.045); } } } // a beam and rafters carry the tiles
  }
  const kind = roll();
  if (!b.store && kind < 0.55) { // kitchen beds, as large as the court allows
    let w = L * 0.4, h = deep * 0.3, t = L / 2, d = deep * 0.56, g = null; [t, d] = [(cx - A.x) * u[0] + (cz - A.z) * u[1], (cx - A.x) * f[0] + (cz - A.z) * f[1] + (deep > 12 ? 1 : 0)];
    for (let k = 0; k < 7 && !(g = fits(t, d, w, h, 1.6)); k++) { w *= 0.84; h *= 0.84; }
    if (g && w > 1.6 && h > 1.5) { beds = [t, d, w, h]; const n = Math.max(1, Math.round((2 * h) / (GFX.lean ? 4 : 2.3))), p = (2 * h) / n; put(t, d, () => { for (let k = 0; k < n; k++) { const z = -h + p * k; if (k % 3 === 1 && n >= 3) continue; if (!near || p < 1.4) { box(B.greens, -w, w, g[0] - 0.3, g[1] + 0.32, z + 0.3, z + p - 0.3); continue; }
      box(B.earth, -w, w, g[0] - 0.3, g[1] + 0.1, z + 0.3, z + p - 0.3); const m = Math.max(1, Math.floor((p - 0.6) / 0.55)), F = { back: true, P: (u, v, d) => [u, v, d] }; // rows of cabbages and beans on raised earth
      for (let j = 0; j < m; j++) hedge(B.greens, F, 0.1 - w, w - 0.1, g[1] + 0.08, 0.22 + 0.2 * ((j + k) % 2), 0.34, k * 9 + j, z + 0.3 + ((p - 0.6) * (j + 0.5)) / m + 0.17); } }); }
  } else if (size > 200) { const t = L * (0.3 + roll() * 0.4); for (const d of [deep - 3.4, deep - 6, deep * 0.6]) if (shed(t, d, 2.4 + roll() * 1.6, 1.9)) break; }
  for (let k = b.store ? 5 : 2; k > 0; k--) stack(L * (0.12 + roll() * 0.76), deep * (0.25 + roll() * 0.65));
  if (!b.store || size < 260) return;
  // a warehouse yard: goods in rows, with lanes between them wide enough for a cart. The middle stays free for the fountain.
  const more = mulberry32(Math.floor(dice(cx, cz, 17) * 1e6)), rows = Math.max(1, Math.floor((deep - 5) / 5.2)), step = (deep - 5) / rows;
  for (let j = 0; j < rows; j++) for (let t = 3.2 + more() * 2; t < L - 3 || t < 40; t += 5.6 + more() * 1.6) {
    const d = 3.2 + step * (j + 0.5) + (more() - 0.5) * 0.7, [x, z] = at(t, d), some = more(), g = Math.hypot(x - cx, z - cz) > 4.5 && some < 0.72 && fits(t, d, 2.9, 2.1, 0.2, 2.5); if (g) goods(ctx, x, z, rot, g, more, near);
  }
}
// One lot of goods, at most 3.8 m by 2 m, on ground between g[0] and g[1]. It stands in the way of walkers, but
// only once the trees are planted (trees.js): a tree refused for its sake would move all those drawn by lot after it.
function goods(ctx, x, z, rot, g, rng, near = false) {
  const B = ctx.bufs, r = rng(), w = 1.45 + rng() * 0.5, h = 0.96, y = g[0] + (g[1] - g[0]) * 0.4, turn = (rng() - 0.5) * 0.16; ctx.push(x, z, rot + turn); const solid = (a, b, top) => ctx.goods.push([x, z, a, b, ctx.rot, ctx.gy + top]);
  if (r < 0.26) { jars(B, w, h, y, rng, near && !GFX.lean); solid(w, h, y + 1.1); }
  else if (r < 0.46) { timber(B, w, h, y, y + 0.8 + rng() * 0.7, rng, near, B.plank); solid(w, h, y + 1.2); }
  else if (r < 0.68) { crates(B, 1.9, 0.7, y, rng); solid(1.8, 0.6, y + 1.3); }
  else if (r < 0.88) { sacks(B, w, h, y, rng); solid(w, h, y + 0.9); }
  else { wagon(B, y, rng); solid(1.35, 0.95, y + 1.4); }
  ctx.pop();
}

// The rest of the centre in the same manner, all of it invented. `pause` is awaited now and then with the share done.
export async function buildCentre(ctx, terrain, rng, focus, pause) {
  const state = { count: 0, courts: 0 }, all = [...REST.map((p) => [p, false]), ...STORES.map((p) => [p, true])], N = 120;
  for (let i = 0; i < all.length; i += N) {
    const blocks = []; ctx.begin(0, 0, 0, 0);
    for (const [p, store] of all.slice(i, i + N)) block(Array.from({ length: p.length / 2 }, (_, k) => [p[2 * k], p[2 * k + 1]]), rng, blocks, terrain, store);
    raise(ctx, terrain, blocks, rng, focus, state); await pause(Math.min(1, (i + N) / all.length));
  }
  const { count: houses, row, ...rest } = state; return { houses, blocks: all.length, ...rest };
}

// The outer city: the same blocks, but no private houses, baths or workshops among them and less on the fronts.
// `main(x, z)` tells whether a front stands on one of the great roads, `height(x, z)` how high the houses are there.
export async function buildPlain(ctx, terrain, rng, { town, stores, main, height, pause }) {
  const state = { count: 0, courts: 0, plain: true, main }, all = [...town.map((p) => [p, false]), ...stores.map((p) => [p, true])], N = 150, sort = [0, 0, 0];
  for (let i = 0; i < all.length; i += N) {
    const blocks = []; ctx.begin(0, 0, 0, 0);
    for (const [flat, store] of all.slice(i, i + N)) {
      const p = Array.from({ length: flat.length / 2 }, (_, k) => [flat[2 * k], flat[2 * k + 1]]);
      if (store) { const k = depot(ctx, terrain, p, rng, blocks); sort[k]++; if (k) continue; }
      block(p, rng, blocks, terrain, store, true); if (!store) { const b = blocks[blocks.length - 1], [x, z] = middle(p.map(([u, v]) => ({ x: u, z: v }))); b.tall = height(x, z) + rng() * 1.3; }
    }
    raise(ctx, terrain, blocks, rng, [], state); await pause?.(Math.min(1, (i + N) / all.length));
  }
  return { houses: state.count, blocks: all.length, courts: state.courts, stores: sort };
}
// Two kinds of warehouse from piece 33abc of the marble plan: 1, long rows of rooms back to back with a yard between; 2, deep narrow
// halls opening on an arcade. Returns 0 where the block suits neither: that one gets rooms round a court, after piece 92.
const DEPOT = { 1: { deep: 19, yard: 11 }, 2: { deep: 20, yard: 9 } };
function depot(ctx, terrain, corners, rng, out) {
  const p = round(corners.map(([x, z]) => ({ x, z, on: 'street' }))), [mx, mz] = middle(p), r = dice(mx, mz, 5), kind = r < 0.4 ? 1 : r < 0.7 ? 2 : 0;
  if (!kind || convex(p).length > 1) return 0;
  const len = (i) => Math.hypot(p[i].x - p[(i + 1) % p.length].x, p[i].z - p[(i + 1) % p.length].z), i = p.reduce((m, _, k) => (len(k) > len(m) ? k : m), 0), f = inward(p, i), { deep, yard } = DEPOT[kind];
  const far = Math.max(...p.map((a) => f[0] * a.x + f[1] * a.z + f[2])), most = Math.max(1, Math.floor((far + yard) / (deep + yard))), n = (far + yard) / most - yard > 25 ? most + 1 : most, pitch = (far + yard) / n; if (len(i) < 30 || pitch - yard < 13) return 0; // no row deeper than two rooms back to back
  const row = [];
  for (let k = 0; k < n; k++) {
    const t0 = k * pitch, t1 = Math.min(far, t0 + pitch - yard); let q = clip(p, [f[0], f[1], f[2] - t0], 'street'); q = q && clip(q, [-f[0], -f[1], t1 - f[2]], 'street');
    if (k < n - 1) lane(ctx, terrain, p, i, f, t1 + (kind === 2 ? 4.2 + (yard - 4.2) / 2 : yard / 2), kind);
    if (q && Math.abs(area(q)) > 120) { row.push({ pts: q, parts: [q], cap: Infinity, size: Math.abs(area(q)), low: kind }); if (kind === 2 && k < n - 1) arcade(ctx, terrain, q, f, t1); }
  }
  if (!row.length) return 0; out.push({ row, courts: [], yard: 0, store: true, tall: 1.7 }); return kind;
}
// Goods along the middle of a yard between two rows, leaving a way past on either side and the ends open.
function lane(ctx, terrain, p, i, f, d, kind) {
  const A = p[i], C = p[(i + 1) % p.length], L = Math.hypot(C.x - A.x, C.z - A.z), u = [(C.x - A.x) / L, (C.z - A.z) / L], rot = Math.atan2(-f[0], -f[1]), rng = mulberry32(Math.floor(dice(A.x + f[0] * d, A.z + f[1] * d, 19) * 1e6)), at = (t, e) => [A.x + u[0] * t + f[0] * (d + e), A.z + u[1] * t + f[1] * (d + e)];
  for (let t = -20 + rng() * 5; t < L + 20; t += 6 + rng() * 6) {
    if (rng() < 0.22 || ![-7, 0, 7].every((s) => inside(p, ...at(t + s, 0)))) continue;
    const hs = [[0, 0], [-2, -1], [2, -1], [2, 1], [-2, 1]].map(([a, b]) => terrain.h(...at(t + a, b))), g = [Math.min(...hs), Math.max(...hs)]; if (g[1] - g[0] < 1) goods(ctx, ...at(t, 0), rot, g, rng);
  }
}
// Piers with a tiled roof along the far side of a row of halls, 4 m out over the yard.
function arcade(ctx, terrain, q, f, t) {
  const B = ctx.bufs, on = q.filter((a) => Math.abs(f[0] * a.x + f[1] * a.z + f[2] - t) < 0.1); if (on.length < 2) return;
  const [a, b] = on, L = Math.hypot(b.x - a.x, b.z - a.z), u = [(b.x - a.x) / L, (b.z - a.z) / L], n = Math.max(2, Math.round(L / (GFX.lean ? 9 : 4.6))), at = (s, d) => [a.x + u[0] * s + f[0] * d, a.z + u[1] * s + f[1] * d];
  let top = -Infinity; for (let k = 0; k <= n; k++) top = Math.max(top, terrain.h(...at((L * k) / n, 3.6))); top += 3.1;
  for (let k = 0; k <= n; k++) { const [x, z] = at(0.4 + ((L - 0.8) * k) / n, 3.6); box(B.brick, x - 0.35, x + 0.35, terrain.h(x, z) - 0.6, top, z - 0.35, z + 0.35, { top: false }); ctx.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, top); }
  const P = (s, d, y) => { const [x, z] = at(s, d); return [x, y, z]; };
  facing(B.roof, UP, P(0, 0, top + 1.6), P(L, 0, top + 1.6), P(L, 4.2, top + 0.1), P(0, 4.2, top + 0.1));
  facing(B.brick, [f[0], 0, f[1]], P(0, 3.95, top - 0.5), P(L, 3.95, top - 0.5), P(L, 3.95, top + 0.15), P(0, 3.95, top + 0.15));
}

export function buildSubura(ctx, terrain, rng, focus) {
  const state = { count: 0, courts: 0 }, blocks = [], h = (x, z) => terrain.h(x, z), B = ctx.bufs; ctx.begin(0, 0, 0, 0);
  for (const b of LAID) block(b, rng, blocks, terrain);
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
  const { count: houses, row, ...rest } = state; return { houses, ...rest };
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
