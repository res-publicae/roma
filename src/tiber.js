import { box, gable, limb, statue } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { frieze } from './cella.js';
import { facing } from './vestals.js';

// The Tiber: its bridges, the island and the river front. The Pons Fabricius still stands and the
// middle arch of the Pons Cestius is known from before 1888; of the others only piers or their place
// are known. The island was cased in travertine as a ship, of which a stretch of the prow survives;
// where the temple, the obelisk and the porticoes for the sick stood on it is partly a guess.

const both = [-1, 1], BED = 3.6;

// A bridge from `a` to `b` (world), its road rising in a curve from the banks to `crown`.
//   from: the height of the road at a, if not the ground's.  spans: [middle, width, rise] of each arch, in metres from a.  flood: middles of small arches through the piers
export function bridge(ctx, { a, b, w, crown, spans = [], spring, rise, flood = [], text, herms, timber, from }) {
  const B = ctx.bufs, L = Math.hypot(b[0] - a[0], b[1] - a[1]), hw = w / 2;
  ctx.push(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
  const at = (u) => { const p = ctx.toWorld(u, 0, 0); return ctx.terrain.h(p[0], p[2]); }, ya = from ?? Math.max(at(-1), 8.3) + 0.12, yb = Math.max(at(L + 1), 8.3) + 0.12;
  const road = (u) => { const t = Math.min(1, Math.max(0, u / L)), e = ya + (yb - ya) * t; return e + (crown - (ya + yb) / 2) * Math.sin(Math.PI * t) ** (timber ? 0.6 : 0.8); };
  const P = 0.42, PH = 1.0; // parapet
  ctx.custom(L + 2, (x, z) => (x < 0 || x > L || Math.abs(z) > hw ? -Infinity : road(x) + (Math.abs(z) > hw - P ? PH : 0)), 2.2);
  if (timber) trestles(); else masonry();
  ctx.pop();

  function masonry() {
    spans = spans.map(([c, s, r = rise]) => [c, s, Math.min(r, road(c) - spring - 1.1)]); // no arch rises through the road
    const under = (u) => { // the lowest masonry at u
      for (const [c, s, r = rise] of spans) { const d = Math.abs(u - c); if (d < s / 2 - 1e-6) { const R = (s * s / 4 + r * r) / (2 * r); return spring + r - R + Math.sqrt(Math.max(0, R * R - d * d)); } }
      return BED;
    };
    const cut = new Set([0, L]);
    for (const [c, s] of spans) for (let k = 0; k <= 16; k++) cut.add(+(c - (s / 2) * Math.cos((Math.PI * k) / 16)).toFixed(4));
    for (let u = 3; u < L; u += 3) cut.add(u);
    const FW = 1.25, F0 = 9.1, F1 = 10.9, hole = (u) => { const c = flood.find((f) => Math.abs(u - f) < FW); return c === undefined ? null : [F0, F1 + Math.sqrt(FW * FW - (u - c) ** 2)]; };
    for (const f of flood) for (let k = 0; k <= 8; k++) cut.add(+(f - FW * Math.cos((Math.PI * k) / 8)).toFixed(4));
    const us = [...cut].filter((u) => u >= 0 && u <= L).sort((x, y) => x - y), T = B.travertine;
    for (let i = 0; i < us.length - 1; i++) {
      const u = us[i], v = us[i + 1]; if (v - u < 1e-3) continue;
      const e = 1e-4, lo = [under(u + e), under(v - e)], hi = [road(u), road(v)], h = hole((u + v) / 2) && [hole(u + e) ?? [F0, F1], hole(v - e) ?? [F0, F1]], open = lo[0] > BED + 0.1 || lo[1] > BED + 0.1;
      for (const s of both) {
        const z = s * hw, f = (buf, y0, y1, y2, y3, o = 0) => facing(buf, [0, 0, s], [u, y0, z + s * o], [v, y1, z + s * o], [v, y2, z + s * o], [u, y3, z + s * o]);
        const ring = open ? 0.95 : 0; // a ring of long wedge-shaped stones round each arch, standing slightly proud
        if (ring) { f(T, lo[0], lo[1], lo[1] + ring, lo[0] + ring, 0.12); facing(T, [0, 1, 0], [u, lo[0] + ring, z], [v, lo[1] + ring, z], [v, lo[1] + ring, z + s * 0.12], [u, lo[0] + ring, z + s * 0.12]); facing(T, [0, -1, 0], [u, lo[0], z], [v, lo[1], z], [v, lo[1], z + s * 0.12], [u, lo[0], z + s * 0.12]); }
        if (h) { f(B.peperino, lo[0], lo[1], h[1][0], h[0][0]); f(B.peperino, h[0][1], h[1][1], hi[1] - 0.35, hi[0] - 0.35); }
        else f(B.peperino, lo[0] + ring, lo[1] + ring, Math.max(lo[1] + ring, hi[1] - 0.35), Math.max(lo[0] + ring, hi[0] - 0.35));
        // string course at road level, parapet
        f(T, hi[0] - 0.35, hi[1] - 0.35, hi[1], hi[0], 0.22); facing(T, [0, 1, 0], [u, hi[0], z], [v, hi[1], z], [v, hi[1], z + s * 0.22], [u, hi[0], z + s * 0.22]); facing(T, [0, -1, 0], [u, hi[0] - 0.35, z], [v, hi[1] - 0.35, z], [v, hi[1] - 0.35, z + s * 0.22], [u, hi[0] - 0.35, z + s * 0.22]);
        f(T, hi[0], hi[1], hi[1] + PH, hi[0] + PH); const zi = s * (hw - P);
        facing(T, [0, 0, -s], [u, hi[0], zi], [v, hi[1], zi], [v, hi[1] + PH, zi], [u, hi[0] + PH, zi]); facing(T, [0, 1, 0], [u, hi[0] + PH, zi], [v, hi[1] + PH, zi], [v, hi[1] + PH, z], [u, hi[0] + PH, z]);
      }
      if (open) facing(B.peperino, [0, -1, 0], [u, lo[0], -hw], [v, lo[1], -hw], [v, lo[1], hw], [u, lo[0], hw]);
      if (h) { facing(T, [0, 1, 0], [u, F0, -hw], [v, F0, -hw], [v, F0, hw], [u, F0, hw]); facing(T, [0, -1, 0], [u, h[0][1], -hw], [v, h[1][1], -hw], [v, h[1][1], hw], [u, h[0][1], hw]); }
      B.paving.quad([u, hi[0], hw - P], [v, hi[1], hw - P], [v, hi[1], P - hw], [u, hi[0], P - hw]);
    }
    for (const f of flood) for (const s of both) facing(T, [-s, 0, 0], [f + s * FW, F0, -hw], [f + s * FW, F0, hw], [f + s * FW, F1, hw], [f + s * FW, F1, -hw]);
    for (const [c, s] of spans) for (const e of both) facing(B.peperino, [-e, 0, 0], [c + (e * s) / 2, BED, -hw], [c + (e * s) / 2, BED, hw], [c + (e * s) / 2, spring, hw], [c + (e * s) / 2, spring, -hw]);
    // piers: pointed against the current, rounded behind
    for (let i = 0; i < spans.length - 1; i++) {
      const p0 = spans[i][0] + spans[i][1] / 2, p1 = spans[i + 1][0] - spans[i + 1][1] / 2, m = (p0 + p1) / 2, r = (p1 - p0) / 2, y = 8.7;
      for (const s of both) {
        const pts = s < 0 ? [[p0, -hw], [m, -hw - r * 1.5], [p1, -hw]] : [[p1, hw], [m + r * 0.7, hw + r * 0.7], [m, hw + r], [m - r * 0.7, hw + r * 0.7], [p0, hw]];
        for (let k = 0; k < pts.length - 1; k++) { const [c, d] = [pts[k], pts[k + 1]], n = [(c[0] + d[0]) / 2 - m, 0, s * 3]; facing(T, n, [c[0], BED, c[1]], [d[0], BED, d[1]], [d[0], y, d[1]], [c[0], y, c[1]]); const V = [m, y + 1.5, s * hw]; const up = (d[0] - c[0]) * (V[2] - c[1]) - (d[1] - c[1]) * (V[0] - c[0]) < 0; T.tri([c[0], y, c[1]], up ? [d[0], y, d[1]] : V, up ? V : [d[0], y, d[1]]); }
      }
    }
    if (text) for (const [c, s] of spans) for (const e of both) { ctx.push(c, 0, e < 0 ? Math.PI : 0); frieze(ctx, text, hw + 0.03, spring + rise + 1.02, spring + rise + 1.55, s * 0.8); ctx.pop(); }
    if (herms) for (const u of [8, L - 8]) for (const s of both) { // four-faced herms, which gave the bridge its later name
      const z = s * (hw - P / 2), y = road(u); box(B.fine, u - 0.2, u + 0.2, y, y + 1.75, z - 0.2, z + 0.2);
      box(B.fine, u - 0.17, u + 0.17, y + 1.75, y + 2.2, z - 0.17, z + 0.17); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { limb(B.fine, [u + dx * 0.15, y + 1.8, z + dz * 0.15], [u + dx * 0.17, y + 2.12, z + dz * 0.17], 0.1); }
    }
  }

  // The Pons Sublicius was always of timber, put together without iron.
  function trestles() {
    const W = B.plank, n = Math.round(L / 7);
    for (let i = 0; i <= n; i++) {
      const u = (i * L) / n, y = road(u) - 0.35;
      for (const z of [-hw + 0.3, 0, hw - 0.3]) limb(B.wood, [u, BED - 1, z * 1.35], [u, y - 0.3, z], 0.19);
      box(W, u - 0.2, u + 0.2, y - 0.4, y, -hw - 0.3, hw + 0.3, { bottom: true });
      if (i % 2) { limb(B.wood, [u, 7.2, -hw - 0.2], [u, y - 0.5, hw - 0.4], 0.11); limb(B.wood, [u, 7.2, hw + 0.2], [u, y - 0.5, -hw + 0.4], 0.11); }
      if (i === n) break;
      const v = ((i + 1) * L) / n, y2 = road(v) - 0.35;
      for (const z of [-hw + 0.3, -hw / 3, hw / 3, hw - 0.3]) limb(B.wood, [u, y + 0.14, z], [v, y2 + 0.14, z], 0.15);
      const a0 = [u, y + 0.35], b0 = [v, y2 + 0.35];
      facing(W, [0, 1, 0], [u, a0[1], -hw], [v, b0[1], -hw], [v, b0[1], hw], [u, a0[1], hw]); facing(W, [0, -1, 0], [u, a0[1] - 0.1, -hw], [v, b0[1] - 0.1, -hw], [v, b0[1] - 0.1, hw], [u, a0[1] - 0.1, hw]);
      for (const s of both) { const z = s * (hw - 0.2); for (const h of [0.5, 1]) limb(B.wood, [u, a0[1] + h, z], [v, b0[1] + h, z], 0.06); limb(B.wood, [u, a0[1] - 0.3, z], [u, a0[1] + 1.1, z], 0.08); facing(W, [0, 0, s], [u, a0[1] - 0.3, s * hw], [v, b0[1] - 0.3, s * hw], [v, b0[1], s * hw], [u, a0[1], s * hw]); }
    }
  }
}

// A river boat lying along local z, bow towards +z. y is the waterline.
export function boat(ctx, x, y, z, turn, k = 1, sail = true) {
  const B = ctx.bufs, L = 7 * k, S = [[-1, 0.35, 1.7, 0.5], [-0.8, 0.75, 1.25, -0.1], [-0.4, 1, 1, -0.45], [0.2, 1, 1, -0.45], [0.65, 0.8, 1.15, -0.25], [0.9, 0.35, 1.6, 0.3], [1, 0.04, 2.1, 1.2]].map(([t, w, h, b]) => [t * L, w * 2.1 * k, y + h * k, y + b * k]);
  ctx.push(x, z, turn);
  for (let i = 0; i < S.length - 1; i++) {
    const [z0, w0, h0, b0] = S[i], [z1, w1, h1, b1] = S[i + 1];
    for (const s of both) {
      facing(B.plank, [s, -0.3, 0], [s * w0, h0, z0], [s * w1, h1, z1], [s * w1 * 0.62, b1, z1], [s * w0 * 0.62, b0, z0]);
      facing(B.plank, [-s, 0.3, 0], [s * (w0 - 0.09), h0, z0], [s * (w1 - 0.09), h1, z1], [s * w1 * 0.55, b1 + 0.15, z1], [s * w0 * 0.55, b0 + 0.15, z0]);
      facing(B.wood, [0, 1, 0], [s * (w0 + 0.07), h0 + 0.04, z0], [s * (w1 + 0.07), h1 + 0.04, z1], [s * (w1 - 0.14), h1 + 0.04, z1], [s * (w0 - 0.14), h0 + 0.04, z0]); facing(B.wood, [s, 0, 0], [s * (w0 + 0.07), h0 - 0.14, z0], [s * (w1 + 0.07), h1 - 0.14, z1], [s * (w1 + 0.07), h1 + 0.04, z1], [s * (w0 + 0.07), h0 + 0.04, z0]);
    }
    if (i && i < 5) facing(B.plank, [0, 1, 0], [-w0 * 0.75, Math.max(b0, y + 0.1 * k) + 0.2, z0], [-w1 * 0.75, Math.max(b1, y + 0.1 * k) + 0.2, z1], [w1 * 0.75, Math.max(b1, y + 0.1 * k) + 0.2, z1], [w0 * 0.75, Math.max(b0, y + 0.1 * k) + 0.2, z0]);
  }
  { const [z0, w0, h0, b0] = S[0]; facing(B.plank, [0, 0, -1], [-w0, h0, z0], [w0, h0, z0], [w0 * 0.62, b0, z0], [-w0 * 0.62, b0, z0]); }
  for (const f of [-0.45, 0.1, 0.5]) limb(B.wood, [-1.9 * k, y + 0.85 * k, f * L], [1.9 * k, y + 0.85 * k, f * L], 0.08 * k); // thwarts
  limb(B.wood, [2.2 * k, y + 1.7 * k, -0.86 * L], [2.6 * k, y - 0.5, -1.02 * L], 0.09 * k); // steering oar
  const m = y + 7.5 * k; limb(B.wood, [0, y, 0.15 * L], [0, m, 0.15 * L], 0.11 * k);
  if (sail) { limb(B.wood, [-2.9 * k, m - 0.8 * k, 0.17 * L], [2.9 * k, m - 0.8 * k, 0.17 * L], 0.08 * k); for (let i = -3; i <= 3; i++) limb(B.awning, [i * 0.8 * k - 0.4 * k, m - 1 * k, 0.17 * L + 0.05], [i * 0.8 * k + 0.4 * k, m - 1 * k, 0.17 * L + 0.05], 0.24 * k); } // the sail furled on its yard
  for (const [a, b, c] of [[0, S[6][2], L * 0.97], [0, S[0][2], -L * 0.95]]) limb(B.wood, [0, m - 0.3, 0.15 * L], [a, b, c], 0.025);
  let i = 0; for (const [cx, cz] of [[-0.7, -0.22], [0.1, -0.25], [0.8, -0.2], [-0.4, 0], [0.5, -0.02]]) { const px = cx * k, pz = cz * L; if (i++ % 2) box(B.wood, px - 0.35, px + 0.35, y + 0.25, y + 0.95, pz - 0.35, pz + 0.35); else limb(B.roof, [px, y + 0.3, pz], [px, y + 1.05, pz], 0.24); }
  ctx.pop();
}

// The embankment on the city side, from z0 to z1 (world): a wall of squared stone with mooring rings and a
// paved walk behind it, steps down to the water, the mouth of the great drain, and boats alongside.
export function quay(ctx, { z0, z1, drain, ships }) {
  const B = ctx.bufs, ter = ctx.terrain, WL = 6.6;
  const mid = (z) => { for (const c of [ter.river[2], ter.river[4]]) for (let i = 1; i < c.pts.length; i++) { const [ax, az] = c.pts[i - 1], [bx, bz] = c.pts[i]; if (z >= az && z <= bz) return ax + ((bx - ax) * (z - az)) / (bz - az); } return -700; }; // the middle of the channel on the city side
  const edge = (z, e) => { let x = mid(z); for (let i = 0; i < 700 && ter.riverEdge(x, z)[0] < e; i++) x += 0.25; return x; };
  const st = [], N = Math.round((z1 - z0) / 8);
  for (let i = 0; i <= N; i++) { const z = z0 + ((z1 - z0) * i) / N, a = edge(z, 4), b = edge(z, 17); st.push([a, z, b, Math.max(9.2, ...[0, 0.3, 0.6, 0.8].map((t) => ter.h(b + (a - b) * t, z) + 0.12))]); }
  for (let i = 1; i < st.length; i++) st[i][3] = Math.max(st[i - 1][3] - 0.35, Math.min(st[i - 1][3] + 0.35, st[i][3])); // no sudden steps
  const crossed = (x, z) => ter.pads.find((p) => p.name.startsWith('Pons') && ter.padDist(p, x, z) < -2.5);
  for (let i = 0; i < N; i++) {
    const [a, z, b, y] = st[i], [a2, zz, b2, yy] = st[i + 1], stair = i % 9 === 4 && !crossed(a, z) && !crossed(a2, zz) && Math.abs(drain - z) > 14;
    const n = [-(zz - z), 0, a2 - a];
    facing(B.peperino, n, [a, 3, z], [a2, 3, zz], [a2, yy - 0.4, zz], [a, y - 0.4, z]);
    facing(B.travertine, n, [a - 0.2, y - 0.4, z], [a2 - 0.2, yy - 0.4, zz], [a2 - 0.2, yy, zz], [a - 0.2, y, z]); facing(B.travertine, [0, -1, 0], [a - 0.2, y - 0.4, z], [a2 - 0.2, yy - 0.4, zz], [a2, yy - 0.4, zz], [a, y - 0.4, z]);
    facing(B.travertine, [0, 1, 0], [a - 0.2, y, z], [a2 - 0.2, yy, zz], [a2 + 0.8, yy, zz], [a + 0.8, y, z]); facing(B.paving, [0, 1, 0], [a + 0.8, y, z], [a2 + 0.8, yy, zz], [b2, yy, zz], [b, y, z]);
    facing(B.peperino, [1, 0, 0], [b, y - 2, z], [b2, yy - 2, zz], [b2, yy, zz], [b, y, z]);
    // a mooring stone with a hole through it, and a bollard
    if (i % 3 === 1) { box(B.travertine, a - 0.55, a, y - 1.5, y - 0.95, z - 0.3, z + 0.3, { bottom: true }); limb(B.travertine, [a + 0.7, y - 0.2, z], [a + 0.7, y + 0.6, z], 0.2); }
    if (stair) for (let k = 0; k < 9; k++) box(B.travertine, a - 1.6, a + 0.1, 5.5, y - (k * (y - WL)) / 9, z + k * 0.62, z + (k + 1) * 0.62);
  }
  // one walkable surface for the whole length
  for (let i = 0; i < N; i++) {
    const [a, z, b, y] = st[i], [a2, zz, b2, yy] = st[i + 1], cz = (z + zz) / 2, cx = (a + b2) / 2;
    ctx.solids.addCustom(cx, cz, Math.abs(b - a) + 12, (x, w) => { if (w < z || w >= zz) return -Infinity; const t = (w - z) / (zz - z), l = a + (a2 - a) * t, r = b + (b2 - b) * t; return x < l - 0.2 || x > r ? -Infinity : y + (yy - y) * t; });
  }
  { // Cloaca Maxima: three rings of wedge stones round the mouth
    const i = Math.max(0, st.findIndex((s) => s[1] > drain) - 1), [a, z, , y] = st[i], [a2, zz] = st[i + 1], x = a + ((a2 - a) * (drain - z)) / (zz - z);
    ctx.push(x - 0.35, drain, Math.atan2(-(zz - z), a2 - a)); const c = 6.4;
    for (let k = 0; k < 14; k++) { const p = (r, j) => { const t = (Math.PI * j) / 14; return [Math.cos(t) * r, c + Math.sin(t) * r]; }, ring = (buf, r0, r1, w) => { const [A, D, E, G] = [p(r0, k), p(r0, k + 1), p(r1, k + 1), p(r1, k)]; facing(buf, [0, 0, 1], [...A, w], [...D, w], [...E, w], [...G, w]); }; ring(B.void, 0, 1.5, 0.02); ring(B.peperino, 1.5, 2, 0.35); ring(B.travertine, 2, 2.4, 0.45); ring(B.peperino, 2.4, 2.75, 0.55); const [A, D] = [p(2.75, k), p(2.75, k + 1)]; facing(B.peperino, [A[0], 0.6, 0], [...A, 0], [...D, 0], [...D, 0.55], [...A, 0.55]); }
    ctx.pop();
  }
  for (const s of ships) { const a = edge(s, 4), c = edge(s + 6, 4); boat(ctx, a - 3.4, WL, s, Math.atan2(c - a, 6) + (s % 4 ? 0 : Math.PI), s % 3 ? 1 : 1.35, s % 5 !== 0); }
  // cargo on the wharf: stacks of jars and bales, and a treadwheel-less crane of two poles
  for (const s of [418, 436, 462]) { const i = st.findIndex((t) => t[1] > s), y = st[i][3], x = st[i][0] + 4; for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - r; k++) limb(B.roof, [x + (k % 3) * 0.55 + r * 0.2, y + 0.1 + r * 0.55, s + Math.floor(k / 3) * 0.6], [x + (k % 3) * 0.55 + r * 0.2, y + 0.75 + r * 0.55, s + Math.floor(k / 3) * 0.6], 0.2); box(B.awning, x + 3, x + 4.6, y, y + 1, s, s + 1.2); box(B.wood, x + 3, x + 4, y, y + 0.8, s + 2, s + 3); ctx.solids.addOBB(x + 0.6, s + 0.3, 1.1, 0.8, 0, y + 1.7); ctx.solids.addOBB(x + 3.8, s + 1.5, 0.9, 1.6, 0, y + 1); }
  { const i = st.findIndex((t) => t[1] > 452), [x, z, , y] = st[i], top = [x - 1.4, y + 8, z]; for (const s of both) limb(B.wood, [x + 1.2, y, z + s * 1.6], top, 0.15); limb(B.wood, [x + 6, y + 0.2, z], top, 0.03); limb(B.wood, top, [x - 1.4, y + 1.6, z], 0.03); limb(B.wood, [x + 0.8, y + 1.4, z - 1.3], [x + 0.8, y + 1.4, z + 1.3], 0.18); box(B.fine, x - 2, x - 0.8, y + 0.9, y + 1.6, z - 0.5, z + 0.5, { bottom: true }); }
}

// ---------- the island ----------
// +x is the city side, +z downstream; y = 0 is 10.6 m above the sea, 4 m over the water.
const HULL = [[-140, 0.5], [-136, 5], [-131, 11], [-120, 17.5], [-100, 25], [-70, 31], [-40, 33.5], [40, 33.5], [75, 30.5], [102, 24], [122, 15], [134, 7.5], [141, 1.2]];
const DECK = 0.3, wide = (z) => { for (let i = 0; i < HULL.length - 1; i++) if (z >= HULL[i][0] && z <= HULL[i + 1][0]) return HULL[i][1] + ((HULL[i + 1][1] - HULL[i][1]) * (z - HULL[i][0])) / (HULL[i + 1][0] - HULL[i][0]); return 0; };

export function island(ctx, temple) {
  const B = ctx.bufs, T = B.travertine, gate = { 1: -22, [-1]: -27 }, lift = (z) => (z > 100 ? ((z - 100) / 41) ** 2 * 2.6 : z < -112 ? ((-112 - z) / 24) ** 2 * 1.6 : 0); // the rail sweeps up to stem and stern
  const zs = [-140]; for (let z = -136; z < 141; z += 4) zs.push(z); for (const g of [-25.4, -18.6, -30.3, -23.7]) zs.push(g); zs.push(141); zs.sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], b = zs[i + 1], wa = wide(a), wb = wide(b), m = (a + b) / 2;
    T.quad([-wa, DECK, a], [-wb, DECK, b], [wb, DECK, b], [wa, DECK, a]);
    for (const s of both) {
      const f = (buf, o0, y0, o1, y1, la = 0, lb = 0) => facing(buf, [s, 0.01, 0], [s * (wa + o0), y0 + la, a], [s * (wb + o0), y0 + lb, b], [s * (wb + o1), y1 + lb, b], [s * (wa + o1), y1 + la, a]);
      const la = lift(a), lb = lift(b), open = Math.abs(m - gate[s]) < 3.3;
      f(T, -1.2, -7.5, 0, -1.5); f(T, 0.35, -1.5, 0.35, -0.9); f(T, 0, -0.9, 0, 0.3); f(T, 0.45, -2.6, 0.45, -2.2); // hull, wales
      for (const [y, o] of [[-0.9, 0.35], [-2.2, 0.45]]) facing(T, [0, 1, 0], [s * wa, y, a], [s * wb, y, b], [s * (wb + o), y, b], [s * (wa + o), y, a]);
      if (open) continue;
      f(T, 0, 0.3, 0, 1.25, la, lb); facing(T, [0, 1, 0], [s * (wa - 0.45), 1.25 + la, a], [s * (wb - 0.45), 1.25 + lb, b], [s * (wb + 0.12), 1.25 + lb, b], [s * (wa + 0.12), 1.25 + la, a]);
      facing(T, [-s, 0, 0], [s * Math.max(0, wa - 0.45), DECK, a], [s * Math.max(0, wb - 0.45), DECK, b], [s * Math.max(0, wb - 0.45), 1.25 + lb, b], [s * Math.max(0, wa - 0.45), 1.25 + la, a]);
    }
  }
  ctx.custom(142, (x, z) => { const w = wide(z); if (Math.abs(x) > w || w === 0) return -Infinity; return Math.abs(x) > w - 0.45 && Math.abs(z - gate[x > 0 ? 1 : -1]) > 3.3 ? 1.25 + lift(z) : DECK; });
  // the stem, the carved oar-boxes, and the god's staff with its snake below a bust, as on the surviving stones
  limb(T, [0, -5, 140.8], [0, 5.2, 142.6], 0.55); limb(T, [0, 5.2, 142.6], [0, 6.3, 141.2], 0.45); limb(T, [0, -5, -139.6], [0, 3.8, -141.2], 0.6); limb(T, [0, 3.8, -141.2], [0, 5.6, -139.2], 0.45);
  for (const s of both) for (const z of [84, 112]) {
    const w = wide(z), a = Math.atan2(wide(z + 1) - wide(z - 1), 2) * s; ctx.push(s * (w + 0.1), z, s * Math.PI / 2 - a * 0);
    limb(B.fine, [0, -0.9, 0.35], [0, -4.4, -0.1], 0.13); let p = null; for (let k = 0; k <= 22; k++) { const t = k / 22, q2 = [Math.sin(t * 14) * 0.34, -4.2 + t * 3, 0.3 - (1 - t) * 0.4]; if (p) limb(B.fine, p, q2, 0.09); p = q2; }
    limb(B.fine, [0, -0.2, 0.3], [0, 0.35, 0.35], 0.32); limb(B.fine, [-0.5, -0.55, 0.3], [0.5, -0.55, 0.3], 0.26);
    ctx.pop();
  }
  // Aesculapius, looking up the island towards the bridges, with his well in front of the steps
  ctx.push(0, 72, Math.PI); temple(ctx, { w: 18, d: 34, podium: 3, colH: 10.4, cols: 6, porch: 2, text: 'AESCVLAPIO SACRVM', cult: { who: ['jove'], h: 4.6, gilt: true, order: 'columns', tint: 4, panel: 'verde', floor: 'cubes' } }); ctx.pop();
  for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, b = ((k + 1) / 16) * 6.2832, P = (r, y, t) => [6.5 + Math.cos(t) * r, y, 44 + Math.sin(t) * r], n = [Math.cos(a), 0, Math.sin(a)]; facing(B.fine, n, P(0.95, DECK, a), P(0.95, DECK, b), P(0.95, 1.3, b), P(0.95, 1.3, a)); facing(B.fine, [0, 1, 0], P(0.65, 1.3, a), P(0.65, 1.3, b), P(0.95, 1.3, b), P(0.95, 1.3, a)); facing(B.void, [-n[0], 0, -n[2]], P(0.65, DECK, a), P(0.65, DECK, b), P(0.65, 1.3, b), P(0.65, 1.3, a)); }
  ctx.solid(5.5, 7.5, 43, 45, 1.3);
  // the obelisk that stood for the mast
  for (const [r, y0, y1] of [[2.2, DECK, 0.7], [1.7, 0.7, 1.1], [1.2, 1.1, 3.4], [1.35, 3.4, 3.7]]) box(B.fine, -r, r, y0, y1, 14 - r, 14 + r);
  { const c = (r, y) => [[-r, y, 14 - r], [r, y, 14 - r], [r, y, 14 + r], [-r, y, 14 + r]], A = c(0.72, 3.7), D = c(0.48, 15.5), N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; facing(B.porfido, N[i], A[i], A[j], D[j], D[i]); facing(B.gold, N[i], D[i], D[j], [0.01 * D[j][0], 16.5, 14], [0.01 * D[i][0], 16.5, 14.001]); } }
  ctx.solid(-1.7, 1.7, 12.3, 15.7, 3.7);
  // Faunus at the upstream end, Jupiter Jurarius beside the way to the bridge
  ctx.push(0, -88, 0); temple(ctx, { w: 11, d: 19, podium: 1.8, colH: 7.6, cols: 4, porch: 2, text: 'FAVNO', cult: { who: ['marsyas'], h: 2.6, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }); ctx.pop();
  ctx.push(-20, 30, Math.PI / 2); temple(ctx, { w: 9, d: 15, podium: 1.4, colH: 6.4, cols: 4, porch: 1, text: 'IOVI IVRARIO', cult: { who: ['jupiter'], h: 2.6, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }); ctx.pop();
  // porticoes where the sick slept, waiting for the god to come to them in a dream
  stoa(ctx, 22.5, 41, -Math.PI / 2, 58, { depth: 7, colH: 5.2, y: DECK, beds: true }); stoa(ctx, -21.5, -56, Math.PI / 2, 44, { depth: 7, colH: 5.2, y: DECK, beds: true });
  for (const [x, z] of [[-9, 40], [10, -45], [-9, -48], [12, 22], [6, 104], [-6, 106], [0, 118], [9, -112], [-9, -112]]) { ctx.plants.push([z > 90 || z < -90 ? 'cypress' : 'oak', ...ctx.toWorld(x, DECK, z), 0.7]); }
  for (const [x, z, r, a] of [[-5, 41, 'woman', Math.PI], [9, -6, 'magistrate', 1.2], [-9, -2, 'priest', -1.2]]) { box(B.fine, x - 0.55, x + 0.55, DECK, 1.7, z - 0.55, z + 0.55); statue(B, x, 1.7, z, 2.1, a, r); ctx.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 1.7); }
}

// A straight portico: its middle at (x, z), looking along local +z after `turn`, L long. A row of columns in
// front of a painted back wall, a coffered ceiling and a tiled lean-to roof.
export function stoa(ctx, x, z, turn, L, { depth = 7, colH = 6, y = 0, tint = 0, fine = false, gap = 0, double = false, wall = true, beds = false, step = 0.3, back = 'painted', pitch } = {}) {
  const B = ctx.bufs, h = L / 2, eh = colH * 0.17, f = y + step, ct = f + colH, dia = colH / 9.2, n = Math.max(2, Math.round(L / (pitch ?? colH * 0.46)));
  ctx.push(x, z, turn);
  box(B.travertine, -h, h, y - 0.6, f, -depth, 0.7); ctx.solid(-h, h, -depth, 0.7, f);
  for (let i = 0; i <= n; i++) { const u = -h + dia + ((L - 2 * dia) * i) / n; if (gap && Math.abs(u) < gap / 2) continue; ctx.column(u, f, 0, colH, dia, tint, fine); if (double) ctx.column(u, f, -depth / 2, colH, dia, tint, false); }
  for (const [b0, b1, o] of [[0, 0.45, 0], [0.45, 0.8, 0.06], [0.8, 1, 0.32]]) box(B.fine, -h, h, ct + eh * b0, ct + eh * b1, -dia * 0.45 - o, dia * 0.45 + o, { bottom: true });
  facing(B.coffer, [0, -1, 0], [-h, ct + 0.02, -depth], [h, ct + 0.02, -depth], [h, ct + 0.02, 0], [-h, ct + 0.02, 0]);
  const yr = ct + eh + depth * 0.24, zo = dia * 0.45 + 0.55; B.roof.quad([-h - 0.3, ct + eh, zo], [h + 0.3, ct + eh, zo], [h + 0.3, yr, -depth - 0.3], [-h - 0.3, yr, -depth - 0.3]);
  for (const s of both) facing(B.stucco, [s, 0, 0], [s * h, ct, 0], [s * h, ct, -depth], [s * h, yr, -depth], [s * h, ct + eh, 0]);
  if (wall) {
    const holes = gap ? [[-h, -gap / 2], [gap / 2, h]] : [[-h, h]];
    for (const [a, b] of holes) { box(B.stucco, a, b, y - 1, yr + 0.35, -depth - 0.7, -depth); q2(B[back], a, b, f + 1.1, ct, -depth + 0.03); q2(B.pavon, a, b, f, f + 1.1, -depth + 0.05); ctx.solid(a, b, -depth - 0.7, -depth, yr);
      box(B.travertine, a, b, y - 1, y + 0.9, -depth - 0.85, -depth - 0.7); box(B.travertine, a, b, yr - 0.1, yr + 0.35, -depth - 0.95, -depth - 0.7, { bottom: true }); const np = Math.max(1, Math.round((b - a) / 5.5)); for (let k = 0; k <= np; k++) { const u = a + 0.4 + ((b - a - 0.8) * k) / np; box(B.travertine, u - 0.36, u + 0.36, y + 0.9, yr - 0.1, -depth - 0.86, -depth - 0.7); } box(B.roof, a - 0.1, b + 0.1, yr + 0.35, yr + 0.5, -depth - 0.85, -depth + 0.15, { bottom: true }); }
    if (gap) { const g = gap / 2, t = f + colH * 0.8, z1 = -depth - 1.5, z2 = -depth - 0.7; for (const s of both) box(B.fine, s < 0 ? -g - 0.9 : g, s < 0 ? -g : g + 0.9, y, t, z1, z2 + 0.75); box(B.fine, -g - 1.1, g + 1.1, t, t + 0.9, z1 - 0.1, z2, { bottom: true }); box(B.fine, -g - 1.5, g + 1.5, t + 0.9, t + 1.2, z1 - 0.5, z2, { bottom: true }); gable(B.roof, B.fine, -g - 1.5, g + 1.5, t + 1.2, z1 - 0.5, z2, { rise: gap * 0.13, over: 0.1 });
      box(B.stucco, -gap / 2, gap / 2, f + colH * 0.8, yr + 0.35, -depth - 0.7, -depth, { bottom: true }); }
  }
  if (beds) for (let u = -h + 2; u < h - 2; u += 3.1) { box(B.wood, u - 0.95, u + 0.95, f + 0.3, f + 0.42, -depth + 0.4, -depth + 1.25, { bottom: true }); box(B.awning, u - 0.9, u + 0.9, f + 0.42, f + 0.55, -depth + 0.42, -depth + 1.22); box(B.awningRed, u - 0.95, u + 0.35, f + 0.55, f + 0.6, -depth + 0.4, -depth + 1.27); for (const s of both) for (const w of [0.48, 1.17]) box(B.wood, u + s * 0.85 - 0.05, u + s * 0.85 + 0.05, f, f + 0.3, w - depth - 0.05, w - depth + 0.05); ctx.solid(u - 0.95, u + 0.95, -depth + 0.4, -depth + 1.25, f + 0.55); }
  ctx.pop();
  function q2(buf, a, b, y0, y1, w) { buf.quad([a, y0, w], [b, y0, w], [b, y1, w], [a, y1, w]); }
}
