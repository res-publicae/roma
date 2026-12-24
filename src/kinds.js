import { box, gable, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { turn } from './pantheon.js';
import { vault } from './thermae.js';
import { trough } from './city.js';
import { GFX } from './device.js';
import { mulberry32 } from './util.js';
import { hanging, hedge, jars, timber } from './fittings.js';
import { area, breadth, clip, dice, inside, inward, less, middle } from './outline.js';

// Blocks that are more than flats over shops. The marble plan shows, behind the shops of ordinary streets, private houses with a
// garden court, sometimes several alike in a row; small baths, a colonnaded court beside a string of rooms from cold to hot; and
// yards with halls on pillars, taken here for workshops. Which block has which, and all that is not on a ground plan, is invented.

const both = [-1, 1];
const span = (p, u) => p.reduce(([a, b], q) => { const t = u[0] * q.x + u[1] * q.z; return [Math.min(a, t), Math.max(b, t)]; }, [Infinity, -Infinity]);

// What a block might be, by its place alone: private houses mostly on the hills, workshops mostly by the river, baths anywhere.
export function wish(p, terrain) {
  const [x, z] = middle(p), r = dice(x, z, 7), high = terrain.base(x, z) > 25, river = terrain.riverEdge(x, z)[0] < 260;
  const house = high ? 0.3 : 0.13, bath = 0.16, work = river ? 0.2 : 0.09;
  return r < house ? 'house' : r < house + bath ? 'bath' : r < house + bath + work ? 'work' : null;
}

// Lays out the court of such a block, or answers null where it does not fit. `q` is the part of the block the court lies in, `i` its
// longest street side, `D` how deep the shops along it are. Lengths `t` run along that side from its first corner, `d` in from it.
export function layout(kind, q, i, court, D, terrain) {
  const A = q[i], C = q[(i + 1) % q.length], L = Math.hypot(C.x - A.x, C.z - A.z), u = [(C.x - A.x) / L, (C.z - A.z) / L], g = inward(q, i), t0 = u[0] * A.x + u[1] * A.z;
  const D1 = g[2] - D, T = (a, s = 1) => [s * u[0], s * u[1], -s * (t0 + a)], N = (d, s = 1) => [s * g[0], s * g[1], s * (g[2] - D - d)]; // lines to clip with
  const at = (t, d) => [A.x + u[0] * t + g[0] * d, A.z + u[1] * t + g[1] * d], depth = span(court, [g[0], g[1]])[1] + D1;
  const strip = clip(court, N(0.6, -1), 'x'); if (!strip || depth < 14) return null;
  let [e0, e1] = span(strip, u); e0 -= t0; e1 -= t0; if (e1 - e0 < 14) return null;
  let lo = Infinity, hi = -Infinity; for (const c of court) { const y = terrain.h(c.x, c.z); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > (kind === 'work' ? 1.8 : 1.4)) return null;
  const s = { kind, u, g, at, D, gates: [], walls: [], wings: [], courts: [], y: hi };
  if (kind === 'house') {
    const k = Math.max(1, Math.min(3, Math.floor((e1 - e0) / 16))), a = Math.min(9, depth * 0.36), w = depth > 20 ? 5 : 0; s.k = k; s.cuts = [];
    for (let j = 0; j < k; j++) {
      const b0 = e0 + ((e1 - e0) * j) / k, b1 = e0 + ((e1 - e0) * (j + 1)) / k, m = (b0 + b1) / 2;
      let own = court; if (j) own = own && clip(own, T(b0 + 0.2), 'wall'); if (j < k - 1) own = own && clip(own, T(b1 - 0.2, -1), 'wall'); if (!own) return null;
      if (j) { s.walls.push([b0, depth]); s.cuts.push({ t: b0, w: 0 }); } s.cuts.push({ t: m, w: 1.5 }); s.gates.push(m);
      if (!w) { s.courts.push({ p: own, garden: true }); continue; }
      const hall = clip(own, N(a, -1), 'wall'), mid = clip(clip(own, N(a), 'court') ?? own, N(a + w, -1), 'court'), back = clip(own, N(a + w), 'wall'); if (!hall || !mid || !back || Math.abs(area(back)) < 60) return null;
      const side = (c) => c.map((v) => ({ ...v, on: v.on === 'court' || v.on === 'gap' ? v.on : 'party' }));
      for (const v of both) { const half = clip(mid, T(m + v * 1.4, v), 'gap'); if (half) s.wings.push(side(half)); }
      s.courts.push({ p: hall, garden: false }, { p: back, garden: true });
    }
    return s;
  }
  // the hall or the bath rooms stand across the back of the court: the widest rectangle that fits there
  let best = null;
  for (let deep = kind === 'bath' ? 12 : 10; deep >= 7; deep -= 1) for (let d1 = depth - 0.4; d1 - deep > 8; d1 -= 1) {
    const r = [d1 - deep, d1].map((d) => { const c = clip(clip(court, N(d - 0.05)) ?? [], N(d + 0.05, -1)); return c ? span(c, u) : [0, 0]; }), x0 = Math.max(r[0][0], r[1][0]) - t0 + 0.3, x1 = Math.min(r[0][1], r[1][1]) - t0 - 0.3, wide = Math.min(27, x1 - x0);
    if (wide < (kind === 'bath' ? 16 : 12)) continue; const score = wide * deep + d1 * 3; if (!best || score > best.score) best = { score, m: (x0 + x1) / 2, wide, deep, d1 };
  }
  if (!best) return null; const front = clip(court, N(best.d1 - best.deep, -1), 'back'); if (!front || Math.abs(area(front)) < 70) return null;
  const m = Math.max(e0 + 3, Math.min(e1 - 3, best.m)); return Object.assign(s, { cuts: [{ t: m, w: 1.5 }], gates: [m], hall: best, courts: [{ p: front, garden: false }] });
}

// A walk under a tiled lean-to round a court, on columns; sides marked `back` have none. Answers the open middle.
function portico(ctx, terrain, p, w, y, { pitch = 3.4, tint = 5, sparse = false } = {}) {
  const B = ctx.bufs, f = p.map((a, i) => (a.on === 'back' ? null : inward(p, i))); let mid = p;
  f.forEach((g) => { if (g && mid) mid = clip(mid, [g[0], g[1], g[2] - w], 'eaves'); }); if (!mid || Math.abs(area(mid)) < 9) return null;
  const drop = 0.26, H = (g, a) => y + (w - (g[0] * a.x + g[1] * a.z + g[2])) * drop;
  f.forEach((g, i) => {
    if (!g) return; let s = clip(p, [-g[0], -g[1], w + 0.25 - g[2]], 'x'); for (let j = 0; j < f.length && s; j++) if (j !== i && f[j]) s = clip(s, less(f[j], g), 'x');
    if (!s) return; const uv = (a) => [(a.x * -g[1] + a.z * g[0]) / B.roof.tu, (g[0] * a.x + g[1] * a.z + g[2]) / B.roof.tv], up = [...s].reverse();
    for (let k = 1; k < up.length - 1; k += 2) { const c = [up[0], up[k], up[k + 1], up[Math.min(k + 2, up.length - 1)]], e = (c[2].x - c[0].x) * (c[3].z - c[1].z) - (c[2].z - c[0].z) * (c[3].x - c[1].x), o = e < 0 ? c : [...c].reverse(); B.roof.quadUV(...o.map((a) => [a.x, H(g, a), a.z]), ...o.map(uv)); }
  });
  const [mx, mz] = middle(mid);
  mid.forEach((a, i) => {
    if (a.on !== 'eaves') return; const b = mid[(i + 1) % mid.length], F = frame([a.x, a.z], [b.x, b.z], 0, [mx, mz]), n = sparse ? 1 : 2 * Math.round((F.L / pitch - 1) / 2) + 1; // an odd number of bays: no column stands in the middle, in the way
    fbox(B.stucco, F, -0.2, F.L + 0.2, y - 0.38, y - 0.02, -0.2, 0.2); B.stucco.quad(F.P(-0.2, y - 0.38, -0.2), F.P(F.L + 0.2, y - 0.38, -0.2), F.P(F.L + 0.2, y - 0.02, -0.2), F.P(-0.2, y - 0.02, -0.2));
    for (let k = 0; k < n; k++) { const c = F.P((F.L * k) / n, 0, 0), h = terrain.h(c[0], c[2]) - 0.05; ctx.column(c[0], h, c[2], y - 0.38 - h, 0.36, tint, false); }
  });
  return mid;
}
// Every material costs a drawing call in each square of the city: away from the places people visit, these stand in with those already there.
const PLAIN = { lead: 'stucco', clay: 'brick', soil: 'greens', pool: 'void', sand: 'travertine', fine: 'stucco', black: 'brick', plank: 'wood', awning: 'stucco', awningRed: 'brick', giallo: 'stucco' }, far = new WeakMap();
const paints = (ctx, near) => { if (near) return ctx.bufs; if (!far.has(ctx.bufs)) far.set(ctx.bufs, new Proxy(ctx.bufs, { get: (o, k) => o[PLAIN[k] ?? k] })); return far.get(ctx.bufs); };
const bed = (p, d) => { let q = p; p.forEach((_, i) => { if (q) { const g = inward(p, i); q = clip(q, [g[0], g[1], g[2] - d], 'x'); } }); return q; };
const turned = (g) => Math.atan2(-g[0], -g[1]); // the turn that makes +z look at the street

// Builds what stands in the court. `row`: the houses round it, dressed.
export function furnish(ctx, terrain, s, row, near, seed) {
  const B = paints(ctx, near), rng = mulberry32(seed), rot = turned(s.g), h = (x, z) => terrain.h(x, z), SL = 0.36;
  // over each way in the upper floor goes on; a private house has a door case with pilasters
  for (const t of s.gates) {
    const [x, z] = s.at(t, s.D / 2), beside = [-2.4, 2.4].map((e) => { const [a, b] = s.at(t + e, s.D / 2); return row.find((r) => inside(r.pts, a, b)); }).filter(Boolean); if (beside.length < 2) continue; const plain = B['plain' + beside[0].tint], flat = beside.every((r) => !r.cap);
    const ends = [0.1, s.D / 2, s.D].map((d) => h(...s.at(t, d))), y0 = Math.max(...ends) + (s.kind === 'house' ? 2.9 : 3.1), y1 = Math.min(...beside.map((r) => r.yt)); if (y1 < y0 + 0.4) continue;
    ctx.push(x, z, rot); box(plain, -1.52, 1.52, y0, y1, -s.D / 2, s.D / 2, { bottom: true, top: flat ? B[beside[0].top] : false }); if (!flat) gable(B.roof, plain, -1.52, 1.52, y1, -s.D / 2, s.D / 2, { rise: (s.D / 2) * SL, over: 0, alongX: true });
    for (const e of both) { const z1 = (e * s.D) / 2; if (!flat) B.roof.quad([-1.52 * e, y1 - 0.5 * SL, z1 + e * 0.5], [1.52 * e, y1 - 0.5 * SL, z1 + e * 0.5], [1.52 * e, y1, z1], [-1.52 * e, y1, z1]); else box(plain, -1.52, 1.52, y1 - 0.1, y1 + 0.12, z1 - 0.15, z1 + 0.04); }
    for (const e of beside.every((r) => r.close) ? both : [1]) { const z1 = (e * s.D) / 2; box(near ? plain : B.stucco, -1.52, 1.52, y1 - 0.3, y1, Math.min(z1, z1 + e * 0.2), Math.max(z1, z1 + e * 0.2), { bottom: true }); }
    ctx.solids.addOBB(x, z, 1.5, s.D / 2, rot, y1, y1, y1 - y0);
    if (s.kind !== 'work') { const M = B.travertine, z1 = s.D / 2, g = ends[0] - 0.5; for (const e of both) box(M, e > 0 ? 1.4 : -1.85, e > 0 ? 1.85 : -1.4, g, y0, z1 - 0.1, z1 + 0.22); box(M, -2.05, 2.05, y0, y0 + 0.4, z1 - 0.1, z1 + 0.34, { bottom: true }); if (s.kind === 'bath') gable(B.roof, M, -2.05, 2.05, y0 + 0.4, z1 - 0.1, z1 + 0.34, { rise: 0.75, over: 0.12 }); }
    ctx.pop();
  }
  for (const [t, depth] of s.walls) { // between neighbours
    const a = s.at(t, s.D), b = s.at(t, s.D + depth), n = 6; for (let k = 0; k < n; k++) { const m = s.at(t, s.D + (depth * (k + 0.5)) / n); if (!row.some((r) => inside(r.pts, ...m)) && !s.wings.length) break; }
    const F = frame(a, b, 0, [a[0] + 99 * s.u[0], a[1] + 99 * s.u[1]]); fbox(B.stucco, F, 0, F.L, s.y - 2, s.y + 3.5, -0.2, 0.2); B.stucco.quad(F.P(0, s.y - 2, -0.2), F.P(F.L, s.y - 2, -0.2), F.P(F.L, s.y + 3.5, -0.2), F.P(0, s.y + 3.5, -0.2)); ctx.solidFrame(F, 0, F.L, -0.2, 0.2, s.y + 3.5);
  }
  const sparse = GFX.lean && !near;
  for (const c of s.courts) {
    const big = Math.abs(area(c.p)), y = s.y + 2.8;
    if (s.kind === 'work') continue;
    // a court too narrow for walks all round has one, on the side of the entrance
    let p = c.p; if (s.kind === 'house' && breadth(p) < (c.garden ? 11 : 8)) { const facing = p.map((_, k) => { const f = inward(p, k); return f[0] * s.g[0] + f[1] * s.g[1]; }), k = facing.indexOf(Math.max(...facing)); p = p.map((v, n) => (n === k ? { ...v, on: 'court' } : { ...v, on: 'back' })); }
    const mid = portico(ctx, terrain, p, big > 330 ? 3 : big > 110 ? 2.5 : 2, y, { sparse: sparse || (s.kind === 'house' && !c.garden), tint: rng() < 0.3 ? 1 : 5, pitch: near ? 3.2 : 3.8 }), open = mid ?? c.p, [x, z] = middle(open);
    if (s.kind === 'bath') { // sand to exercise on
      const q = bed(open, 0.7); if (q) { const g = Math.max(...q.map((a) => h(a.x, a.z))) + 0.05; poly(B.sand, q, g); } continue;
    }
    if (!c.garden) { ctx.push(x, z, rot); const g = h(x, z), w = Math.min(1.5, Math.sqrt(Math.abs(area(open))) * 0.3); box(B.fine, -w, w, g - 0.5, g + 0.28, -w * 0.8, w * 0.8); B.pool.quad([-w + 0.25, g + 0.3, w * 0.8 - 0.25], [w - 0.25, g + 0.3, w * 0.8 - 0.25], [w - 0.25, g + 0.3, 0.25 - w * 0.8], [0.25 - w, g + 0.3, 0.25 - w * 0.8]); ctx.solid(-w, w, -w * 0.8, w * 0.8, g + 0.6); ctx.pop(); continue; }
    garden(ctx, B, open, s, h, rng, near, rot, seed);
  }
  if (!s.hall) return;
  const { m, wide: W, deep: Z, d1 } = s.hall, [x, z] = s.at(m, s.D + d1 - Z / 2), y = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => h(...s.at(m + (a * W) / 2, s.D + d1 - Z / 2 + (b * Z) / 2)))) + 0.05;
  ctx.push(x, z, rot); (s.kind === 'bath' ? bathRooms : hall)(ctx, W, Z, y, rng, near); ctx.pop();
  if (s.kind === 'work') yard(ctx, terrain, s, near, rng);
  if (s.kind === 'bath' && near) { const [a, b] = s.at(m - W * 0.3, s.D + (d1 - Z) / 2); ctx.push(a, b, rot); if (!ctx.solids.inside(a, b)) trough(ctx, h(a, b)); ctx.pop(); }
}
// ---------- a garden ----------
// Gravel paths cross at a basin; between them lie beds of earth, hedged low, with shrubs and a tree or two, and at the far end of the
// long walk there may be a statue. A narrow garden is one long bed. From afar it is only a green.
function garden(ctx, B, open, s, h, rng, near, rot, seed) {
  const q = bed(open, 0.45); if (!q || Math.abs(area(q)) < 7) return;
  const g = Math.max(...q.map((a) => h(a.x, a.z))) + 0.1, [cx, cz] = middle(q), wide = breadth(q), slim = wide < 5, w = Math.min(1.5, wide * 0.2), d = w * 0.64;
  poly(near ? B.sand : B.soil, q, g); q.forEach((a, i) => { const b = q[(i + 1) % q.length], F = frame([a.x, a.z], [b.x, b.z], 0, [cx, cz]); fbox(B.travertine, F, 0, F.L, g - 1, g + 0.08, -0.15, 0.1); });
  const basin = () => { ctx.push(cx, cz, rot); box(B.fine, -w, w, g - 0.3, g + 0.45, -d, d); B.pool.quad([0.22 - w, g + 0.47, d - 0.22], [w - 0.22, g + 0.47, d - 0.22], [w - 0.22, g + 0.47, 0.22 - d], [0.22 - w, g + 0.47, 0.22 - d]); ctx.solid(-w, w, -d, d, g + 1); ctx.pop(); };
  basin();
  const tree = (x, z, k) => ctx.plants.push([rng() < 0.4 ? 'cypress' : rng() < 0.6 ? 'fig' : 'olive', x, g, z, k]);
  if (!near) { if (!GFX.lean) { const v = q[Math.floor(rng() * q.length)]; tree(cx + (v.x - cx) * 0.6, cz + (v.z - cz) * 0.6, 0.42 + rng() * 0.2); } return; }
  const side = (n, e, off) => [n[0] * e, n[1] * e, -e * (n[0] * cx + n[1] * cz) - off], beds = [];
  if (slim) { // two beds, before and behind the basin along its length
    const long = q.map((a, i) => { const b = q[(i + 1) % q.length]; return [b.x - a.x, b.z - a.z]; }).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0], l = Math.hypot(...long), n = [long[0] / l, long[1] / l], in2 = bed(q, 0.3);
    if (in2) for (const e of both) { const c = clip(in2, side(n, e, w + 0.5), 'x'); if (c) beds.push(c); }
  } else { const in2 = bed(q, 0.8); if (in2) for (const e of both) for (const f of both) { const c = clip(clip(in2, side(s.u, e, Math.max(0.7, w * 0.8)), 'x') ?? [], side(s.g, f, Math.max(0.7, d)), 'x'); if (c) beds.push(c); } }
  let trees = 0; const most = slim ? 1 : 3;
  beds.forEach((p, n) => {
    const size = Math.abs(area(p)); if (p.length < 3 || size < 1.2) return; const [x, z] = middle(p);
    poly(B.earth, p, g + 0.14);
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], F = frame([a.x, a.z], [b.x, b.z], 0, [x, z]); if (F.L < 0.3) return; hedge(B.greens, F, 0, F.L, g - 0.05, 0.48, 0.3, seed + n * 17 + i); });
    if (trees < most && size > 5 && rng() < 0.75) { trees++; tree(x, z, 0.42 + rng() * 0.2); }
    const m = Math.min(3, Math.ceil(size / 5)); for (let k = 0; k < m; k++) { const v = p[k % p.length], e = 0.62 - 0.3 * Math.floor(k / p.length); (ctx.shrubs ??= []).push([x + (v.x - x) * e, g + 0.05, z + (v.z - z) * e, 0.5 + rng() * 0.3]); }
  });
  if (!slim && rng() < 0.6) { // the statue looks back down the walk to the entrance
    let t = Infinity; q.forEach((_, i) => { const f = inward(q, i), v = f[0] * s.g[0] + f[1] * s.g[1]; if (v < -0.05) t = Math.min(t, -(f[0] * cx + f[1] * cz + f[2]) / v); });
    if (t > d + 1.6) { ctx.push(cx + s.g[0] * (t - 0.6), cz + s.g[1] * (t - 0.6), rot); box(B.fine, -0.35, 0.35, g - 0.2, g + 0.9, -0.35, 0.35); statue(B, 0, g + 0.9, 0, 1.5, 0, rng() < 0.5 ? 'woman' : 'magistrate'); ctx.solid(-0.35, 0.35, -0.35, 0.35, g + 2); ctx.pop(); }
  }
}
// A level piece of ground.
function poly(buf, p, y) { for (let k = 1; k < p.length - 1; k++) { const a = p[0], b = p[k], c = p[k + 1], up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0, t = up ? [a, b, c] : [a, c, b]; buf.quadUV(...[t[0], t[1], t[2], t[2]].map((v) => [v.x, y, v.z]), ...[t[0], t[1], t[2], t[2]].map((v) => [v.x / buf.tu, v.z / buf.tv])); } }

// ---------- the rooms of a small bath ----------
// From left to right: changing and cold room under tiles, warm room under a vault, hot room under a higher one with a round recess
// to the court, and at the far end the round sweating room under a dome, by the furnace. The doors are shut.
function bathRooms(ctx, W, Z, y, rng, near) {
  const B = paints(ctx, near), x0 = -W / 2, z0 = -Z / 2, z1 = Z / 2, cut = [0, 0.36, 0.56, 0.8, 1].map((f) => x0 + W * f), wall2 = B[rng() < 0.5 ? 'brick' : 'stucco'];
  const room = (i, top) => { box(wall2, cut[i], cut[i + 1], y - 2, y + top, z0, z1, { top: false }); ctx.solid(cut[i], cut[i + 1], z0, z1, y + top + 1); };
  room(0, 6.4); gable(B.roof, wall2, cut[0], cut[1], y + 6.4, z0, z1, { rise: 1.7, over: 0.4 });
  const arch = (i, top, rise) => { room(i, top); const a = cut[i], b = cut[i + 1], r = (b - a) / 2, xm = (a + b) / 2, n = 10; vault(B.stucco, a, b, z0, z1, y + top, rise, false);
    for (const e of both) for (let k = 0; k < n; k++) { const P = (j) => [xm - r * Math.cos((Math.PI * j) / n), y + top + rise * Math.sin((Math.PI * j) / n), e > 0 ? z1 : z0], O = [xm, y + top, e > 0 ? z1 : z0]; if (e > 0) wall2.tri(O, P(k + 1), P(k)); else wall2.tri(O, P(k), P(k + 1)); }
    const w = r * 0.55; B.void.quad([xm - w, y + top - 0.9, z1 + 0.03], [xm + w, y + top - 0.9, z1 + 0.03], [xm + w, y + top + rise * 0.55, z1 + 0.03], [xm - w, y + top + rise * 0.55, z1 + 0.03]); for (const u of [-0.33, 0.33]) box(B.travertine, xm + u * w - 0.08, xm + u * w + 0.08, y + top - 0.9, y + top + rise * 0.55, z1, z1 + 0.1); };
  arch(1, 4.3, 1.5); arch(2, 5.4, 2);
  const o = { n: near ? 20 : 12, x: (cut[2] + cut[3]) / 2, z: z1, f0: -Math.PI / 2, f1: Math.PI / 2 }, r = (cut[3] - cut[2]) * 0.36; // the round recess, its half dome under lead
  turn(wall2, [[r, y - 2], [r, y + 3.4]], o); turn(B.lead, [0, 1, 2, 3, 4].map((k) => [(r + 0.15) * Math.cos((k * Math.PI) / 8), y + 3.4 + r * 0.75 * Math.sin((k * Math.PI) / 8)]), o); ctx.solid(o.x - r * 0.8, o.x + r * 0.8, z1, z1 + r * 0.8, y + 4);
  const a = cut[3], b = cut[4], R = Math.min(b - a, Z) / 2, q = { n: near ? 24 : 14, x: (a + b) / 2, z: z1 - R }; // the round room and, behind it, the furnace yard
  turn(wall2, [[R, y - 2], [R, y + 4.4]], q); turn(B.lead, [0, 1, 2, 3, 4, 5].map((k) => [Math.max(0.3, (R + 0.2) * Math.cos((k * Math.PI) / 10)), y + 4.4 + R * 0.8 * Math.sin((k * Math.PI) / 10)]), q); ctx.solid(a, b, z1 - 2 * R, z1, y + 5);
  if (Z > 2 * R + 1.5) { const zb = z1 - 2 * R; box(B.brick, a, b, y - 2, y + 2.8, z0, zb, { top: B.brick }); ctx.solid(a, b, z0, zb, y + 2.8); for (const u of [0.3, 0.7]) box(B.brick, a + (b - a) * u - 0.3, a + (b - a) * u + 0.3, y + 2.8, y + 7.4, z0 + 0.5, z0 + 1.1); }
  // the way in, with a step and a small window on either side
  const c = (cut[0] + cut[1]) / 2; box(B.travertine, c - 1.3, c + 1.3, y - 1, y + 0.15, z1, z1 + 0.7); for (const s of both) box(B.travertine, c + s * 0.95 - 0.18, c + s * 0.95 + 0.18, y, y + 2.9, z1, z1 + 0.16); box(B.travertine, c - 1.35, c + 1.35, y + 2.9, y + 3.25, z1, z1 + 0.26, { bottom: true }); B.plank.quad([c - 0.78, y + 0.15, z1 + 0.05], [c + 0.78, y + 0.15, z1 + 0.05], [c + 0.78, y + 2.9, z1 + 0.05], [c - 0.78, y + 2.9, z1 + 0.05]);
  for (const s of both) B.void.quad([c + s * 2.3 - 0.4, y + 4, z1 + 0.03], [c + s * 2.3 + 0.4, y + 4, z1 + 0.03], [c + s * 2.3 + 0.4, y + 5.2, z1 + 0.03], [c + s * 2.3 - 0.4, y + 5.2, z1 + 0.03]);
}

// ---------- a workshop ----------
// A tiled hall open to the yard on brick pillars, with what the trade needs: fullers, bakers or carpenters.
function hall(ctx, W, Z, y, rng, near) {
  const B = paints(ctx, near), x0 = -W / 2, x1 = W / 2, z0 = -Z / 2, z1 = Z / 2, H = 4.2, n = Math.max(2, Math.round(W / 4.5)), trade = Math.floor(rng() * 3);
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.4], [x0, x0 + 0.4, z0 + 0.4, z1], [x1 - 0.4, x1, z0 + 0.4, z1]]) { box(B.brick, a, b, y - 2, y + H, c, d); ctx.solid(a, b, c, d, y + H); }
  for (let k = 1; k < n; k++) for (const z of Z > 8 ? [z1 - 0.3, 0] : [z1 - 0.3]) { const x = x0 + (W * k) / n; box(B.brick, x - 0.3, x + 0.3, y - 2, y + H, z - 0.3, z + 0.3, { top: false }); ctx.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, y + H); }
  box(B.wood, x0, x1, y + H, y + H + 0.35, z1 - 0.5, z1 - 0.1, { bottom: true }); gable(B.roof, B.brick, x0, x1, y + H + 0.3, z0, z1, { rise: Z * 0.19, over: 0.5, alongX: true });
  if (GFX.lean && !near) return;
  const water = [B.pool, B.awningRed, B.giallo];
  for (let k = 0; k < n; k++) {
    const x = x0 + (W * (k + 0.5)) / n, z = z0 + 1.9;
    if (trade === 0) { box(B.stucco, x - 1.3, x + 1.3, y - 0.2, y + 0.85, z - 0.9, z + 0.9); const c = water[k % 3]; c.quad([x - 1.1, y + 0.87, z + 0.7], [x + 1.1, y + 0.87, z + 0.7], [x + 1.1, y + 0.87, z - 0.7], [x - 1.1, y + 0.87, z - 0.7]); ctx.solid(x - 1.3, x + 1.3, z - 0.9, z + 0.9, y + 0.95); }
    else if (trade === 1 && k === 0) { const o = { n: 14, x, z }; box(B.brick, x - 1.6, x + 1.6, y - 0.2, y + 0.9, z - 1.3, z + 1.3); turn(B.brick, [[1.35, y + 0.9], [1.25, y + 1.5], [0.9, y + 2.05], [0.3, y + 2.3]], o); B.void.quad([x - 0.4, y + 1, z + 1.36], [x + 0.4, y + 1, z + 1.36], [x + 0.4, y + 1.6, z + 1.33], [x - 0.4, y + 1.6, z + 1.33]); ctx.solid(x - 1.6, x + 1.6, z - 1.3, z + 1.3, y + 2.3); }
    else if (trade === 1) { const o = { n: 12, x, z }; turn(B.travertine, [[0.95, y - 0.2], [0.95, y + 0.4], [0.5, y + 0.4]], o); turn(B.black, [[0.55, y + 0.4], [0.5, y + 0.75], [0.27, y + 1.15], [0.52, y + 1.6], [0.42, y + 1.6], [0.1, y + 1.2]], o); box(B.wood, x - 1.1, x + 1.1, y + 1.1, y + 1.2, z - 0.05, z + 0.05, { bottom: true }); ctx.solid(x - 0.9, x + 0.9, z - 0.9, z + 0.9, y + 1.6); }
    else { const t = 0.4 + rng() * 0.7; for (let j = 0; j < 3; j++) box(B[j % 2 ? 'wood' : 'plank'], x - 1.6 + j * 0.12, x + 1.6 - j * 0.12, y + j * 0.32, y + 0.28 + j * 0.32, z - t, z + t); ctx.solid(x - 1.6, x + 1.6, z - t, z + t, y + 1); }
  }
}
function yard(ctx, terrain, s, near, rng) {
  if (GFX.lean && !near) return;
  const B = paints(ctx, near), p = s.courts[0].p, [cx, cz] = middle(p), rot = turned(s.g), cloth = ['awning', 'awningRed', 'giallo', 'awning'];
  for (let k = 0; k < 4; k++) { // racks of cloth, or timber and crates, clear of the way through
    const v = p[Math.floor(rng() * p.length)], x = cx + (v.x - cx) * 0.6, z = cz + (v.z - cz) * 0.6, y = terrain.h(x, z); if (ctx.solids.inside(x, z) || Math.abs((x - s.at(s.gates[0], 0)[0]) * s.u[0] + (z - s.at(s.gates[0], 0)[1]) * s.u[1]) < 2.6) continue;
    ctx.push(x, z, rot);
    if (rng() < 0.55) { for (const e of both) box(B.wood, e * 1.4 - 0.05, e * 1.4 + 0.05, y - 0.2, y + 2.1, -0.05, 0.05); box(B.wood, -1.5, 1.5, y + 2.02, y + 2.1, -0.04, 0.04, { bottom: true }); hanging(B[cloth[k]], -1.25, 1.25, y + 0.5, y + 2.1, Math.floor(x * 13 + z * 7)); ctx.solid(-1.45, 1.45, -0.1, 0.1, y + 2.1); }
    else { const r = mulberry32(Math.floor(Math.abs(x * 11 + z * 5))); if (r() < 0.5) timber(B, 0.95, 0.5, y - 0.05, y + 0.8, r, near, B.plank); else jars(B, 0.95, 0.5, y - 0.03, r, near); ctx.solid(-0.9, 1, -0.5, 0.5, y + 0.8); }
    ctx.pop();
  }
}
