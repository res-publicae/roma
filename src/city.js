import { box, statue } from './geobuf.js';
import { frame, fbox, q, bay } from './facade.js';
import { mulberry32, polyDist } from './util.js';

// A cloth laid over a window sill at height v and hanging down outside in soft folds, its hem uneven.
function drape(buf, F, u0, u1, v, seed) {
  const R = mulberry32(seed + 5), n = 7, k = seed % 4, long = 0.5 + R() * 0.35, tu = (t) => (k + 0.03 + 0.94 * t) / 4;
  const face = (a, b, c, d, t0, t1, y0, y1) => { const P = [a, b, c, d].map((p) => F.P(...p)), T = [[tu(t0), y0], [tu(t1), y0], [tu(t1), y1], [tu(t0), y1]]; if (F.back) { P.reverse(); T.reverse(); } buf.quadUV(...P, ...T); };
  const at = (i) => { const t = i / n, fold = i % 2 ? 0.06 + R() * 0.03 : 0; return { t, u: u0 + (u1 - u0) * t, top: 0.1 + fold * 0.4, low: 0.1 + fold * 1.5, hem: v - long - R() * 0.05 - 0.04 * Math.sin(t * 5 + seed) }; };
  for (let i = 0, a = at(0); i < n; i++) {
    const b = at(i + 1);
    face([a.u, a.hem, a.low], [b.u, b.hem, b.low], [b.u, v + 0.03, b.top], [a.u, v + 0.03, a.top], a.t, b.t, 0, 0.85);
    face([a.u, v + 0.03, a.top], [b.u, v + 0.03, b.top], [b.u, v + 0.04, -0.2], [a.u, v + 0.04, -0.2], a.t, b.t, 0.85, 1);
    a = b;
  }
}

// One street front of an apartment block, built in full. Ground floor: a row of shops, each a
// wide opening under a timber beam with a room behind it, some with a masonry counter, some
// shuttered, some under an awning. Above: a window to every bay on every floor, set into the
// wall, with shutters open, closed or missing.
// `wide`: about how wide each shop is; `cuts`: where the walls between them meet the front, if that is known.
// `room(x, z)`: is this point within the house? With it, no shop is deeper than its house, floors step
// down with the street, and a wall without a shop gets a small high window or a back door.
export function front(ctx, terrain, A, Bp, ref, { yb, gy, yt, centre, storeys, tint, seed, shops, wide = 3.3, cuts = null, room = null }) {
  const B = ctx.bufs, R = mulberry32(seed + 11), name = 'plain' + tint, W = B[name];
  const F = frame(A, Bp, 0, ref), L = F.L, us = [0];
  for (const e of [...(cuts ?? []).filter((u) => u < L - 2), L]) { const a = us[us.length - 1], n = Math.max(1, Math.round((e - a) / (cuts ? 5.6 : wide))); for (let i = 1; i <= n; i++) us.push(a + ((e - a) * i) / n); }
  const nb = us.length - 1;
  const hatch = (u, v) => { if (v + 0.7 > gy - 0.25) return; fbox(B.stucco, F, u - 0.46, u + 0.46, v - 0.1, v, 0, 0.08); B.void.quad(F.P(u - 0.36, v, 0.02), F.P(u + 0.36, v, 0.02), F.P(u + 0.36, v + 0.7, 0.02), F.P(u - 0.36, v + 0.7, 0.02)); };
  const G = shops && R() < 0.4 ? B.brick : W; // brick-faced or plastered at street level
  // the foot of a plastered front was often painted, mostly red, where it got splashed and rubbed
  const luck = mulberry32(seed + 977), foot = shops && G === W && luck() < 0.65 ? B[luck() < 0.7 ? 'fresco' : 'painted'] : null, dado = (u0, u1, g) => { if (foot && u1 - u0 > 0.1) foot.quad(F.P(u0, Math.max(yb, g - 0.5), 0.012), F.P(u1, Math.max(yb, g - 0.5), 0.012), F.P(u1, Math.min(g + 1.15, gy - 0.3), 0.012), F.P(u0, Math.min(g + 1.15, gy - 0.3), 0.012)); };
  const at = (u) => [A[0] + ((Bp[0] - A[0]) * u) / L, A[1] + ((Bp[1] - A[1]) * u) / L];
  for (let k = 0; k < nb; k++) {
    const ub = us[k], ue = us[k + 1], bl = ue - ub, m = F.P(ub + bl / 2, 0, 0.6), g = terrain.h(...((p) => [p[0], p[2]])(ctx.toWorld(m[0], 0, m[2])));
    let kind = R(); const extra = R(), deep = (w) => [ub + 0.1, ue - 0.1].every((u) => { const c = F.P(u, 0, w), p = ctx.toWorld(c[0], 0, c[2]); return room(p[0], p[2]); });
    if (room && kind >= 0.08 && !deep(-3.05)) kind = deep(-0.6) ? 0.2 : 0; // too shallow for a room to look into: shut, or a plain wall
    if (!shops || bl < 2.6 || g > centre + (room ? 1.2 : 0.5) || (!room && g < centre - 1.1) || kind < 0.08) {
      q(G, F, [ub, yb, 0], [ue, yb, 0], [ue, gy, 0], [ub, gy, 0]); dado(ub, ue, g);
      if (room && bl >= 1.8) {
        const u = ub + bl / 2; if (extra < 0.3 && g < gy - 2.6) { fbox(B.wood, F, u - 0.62, u + 0.62, g + 2.1, g + 2.3, 0, 0.07); q(B.shutter, F, [u - 0.5, g - 0.1, 0.02], [u + 0.5, g - 0.1, 0.02], [u + 0.5, g + 2.1, 0.02], [u - 0.5, g + 2.1, 0.02]); }
        else for (const v of bl > 4 ? [ub + bl * 0.28, ub + bl * 0.72] : [u]) hatch(v, Math.max(g + 1.7, gy - 1.4));
      }
    }
    else {
      const s0 = ub + 0.45, s1 = ue - 0.45, sill = (room ? g : centre) + 0.12, top = room ? Math.min(sill + 2.75, gy - 0.35) : centre + 2.75, dp = 0.45, back = -3;
      q(G, F, [ub, yb, 0], [s0, yb, 0], [s0, gy, 0], [ub, gy, 0]);
      q(G, F, [s1, yb, 0], [ue, yb, 0], [ue, gy, 0], [s1, gy, 0]);
      q(G, F, [s0, top, 0], [s1, top, 0], [s1, gy, 0], [s0, gy, 0]);
      q(G, F, [s0, yb, 0], [s1, yb, 0], [s1, sill, 0], [s0, sill, 0]);
      q(G, F, [s0, sill, 0], [s0, top, 0], [s0, top, -dp], [s0, sill, -dp], 's');
      q(G, F, [s1, sill, 0], [s1, top, 0], [s1, top, -dp], [s1, sill, -dp], 's');
      q(B.wood, F, [s0, top, 0], [s1, top, 0], [s1, top, -dp], [s0, top, -dp], 't');
      q(B.stone, F, [s0, sill, 0], [s1, sill, 0], [s1, sill, -dp], [s0, sill, -dp], 't');
      fbox(B.wood, F, s0 - 0.22, s1 + 0.22, top, top + 0.26, 0, 0.07); // the beam over the opening
      dado(ub, s0, g); dado(s1, ue, g); fbox(B.travertine, F, s0 - 0.12, s1 + 0.12, sill - 0.3, sill + 0.02, 0, 0.16); // and the stone threshold
      if (G === W && gy - top > 0.95 && luck() < 0.6) for (let i = 0, n = 6, w = (s1 - s0) / 2 + 0.2, m = (s0 + s1) / 2, y = (t) => top + 0.3 + 0.34 * (1 - t * t); i < n; i++) { // a relieving arch of brick shows through the plaster
        const t0 = (2 * i) / n - 1, t1 = (2 * (i + 1)) / n - 1; B.brick.quad(F.P(m + w * t0, y(t0), 0.014), F.P(m + w * t1, y(t1), 0.014), F.P(m + w * t1 * 1.06, y(t1) + 0.24, 0.014), F.P(m + w * t0 * 1.06, y(t0) + 0.24, 0.014)); }
      if (kind < 0.3) { // shut for the day: a wall of planks dropped into the threshold
        q(B.shutter, F, [s0, sill, -0.18], [s1, sill, -0.18], [s1, top, -0.18], [s0, top, -0.18]);
      } else { // open: the room behind
        const i0 = ub + 0.12, i1 = ue - 0.12;
        q(W, F, [i0, sill, back], [i1, sill, back], [i1, top + 0.4, back], [i0, top + 0.4, back]); if (luck() < 0.6) B.void.quad(F.P(i1 - 1.1, sill, back + 0.03), F.P(i1 - 0.3, sill, back + 0.03), F.P(i1 - 0.3, sill + 1.95, back + 0.03), F.P(i1 - 1.1, sill + 1.95, back + 0.03)); // the door to the back room
        q(W, F, [i0, sill, -dp], [i0, top + 0.4, -dp], [i0, top + 0.4, back], [i0, sill, back], 's');
        q(W, F, [i1, sill, -dp], [i1, top + 0.4, -dp], [i1, top + 0.4, back], [i1, sill, back], 's');
        q(W, F, [i0, sill, -dp], [s0, sill, -dp], [s0, top + 0.4, -dp], [i0, top + 0.4, -dp]);
        q(W, F, [s1, sill, -dp], [i1, sill, -dp], [i1, top + 0.4, -dp], [s1, top + 0.4, -dp]);
        B.wood.quad(F.P(i0, top + 0.4, -dp), F.P(i1, top + 0.4, -dp), F.P(i1, top + 0.4, back), F.P(i0, top + 0.4, back));
        B.stone.quad(F.P(i0, sill, -dp), F.P(i1, sill, -dp), F.P(i1, sill, back), F.P(i0, sill, back));
        if (kind < 0.7) { // a masonry counter across part of the front, with pots sunk into its top
          const c1 = s0 + (s1 - s0) * 0.62;
          fbox(B.stucco, F, s0, c1, sill, sill + 0.95, -0.85, -0.12);
          fbox(B.fine, F, s0 - 0.02, c1 + 0.04, sill + 0.95, sill + 1.0, -0.88, -0.09);
          for (let u = s0 + 0.35; u < c1 - 0.2; u += 0.55) fbox(B.dark, F, u - 0.15, u + 0.15, sill + 1.0, sill + 1.012, -0.62, -0.32);
          fbox(B.wood, F, i0 + 0.1, i1 - 0.1, sill + 1.7, sill + 1.76, back + 0.02, back + 0.4); // a shelf on the back wall
          for (let u = i0 + 0.4; u < i1 - 0.3; u += 0.42) fbox(B.brick, F, u - 0.11, u + 0.11, sill + 1.76, sill + 2.05, back + 0.1, back + 0.32);
        } else { // or goods stacked inside: sacks and crates
          fbox(B.plank, F, s0 + 0.2, s0 + 1.0, sill, sill + 0.6, -1.9, -1.1); fbox(B.plank, F, s0 + 0.35, s0 + 0.95, sill + 0.6, sill + 1.1, -1.8, -1.2);
          fbox(B.sand, F, s1 - 1.0, s1 - 0.2, sill, sill + 0.42, -1.6, -0.9);
        }
      }
      if (room && gy - top > 1.9) for (const u of bl > 4 ? [ub + bl * 0.28, ub + bl * 0.72] : [ub + bl / 2]) hatch(u, (top + gy) / 2 - 0.2); // light for the loft over a tall shop
      if (extra < 0.22) { // a cloth awning on two poles
        const cloth = extra < 0.08 ? B.awningRed : B.awning;
        cloth.quad(F.P(s0 - 0.1, top + 0.55, 0.02), F.P(s1 + 0.1, top + 0.55, 0.02), F.P(s1 + 0.1, top - 0.2, 1.5), F.P(s0 - 0.1, top - 0.2, 1.5));
        for (const u of [s0, s1]) fbox(B.wood, F, u - 0.035, u + 0.035, g - 0.2, top - 0.2, 1.42, 1.49);
      }
    }
    // the floors above
    for (let st = 1; st < storeys; st++) for (let half = bl > 4 ? 2 : 1, i = 0; i < half; i++) { // two windows over a wide shop
      const wl = bl / half, wb = ub + i * wl;
      const y0 = gy + (st - 1) * 3.1, sh = R(), small = st === storeys - 1 && storeys > 3;
      const ww = small ? 0.75 : 0.95, wh = small ? 1.0 : 1.4, sl = small ? 1.3 : 1.0;
      bay(ctx, at(wb), at(wb + wl), y0, y0 + 3.1, ref, { kind: wl < 1.8 ? 'blank' : 'window', mat: name, pil: false, cornice: false, ww, wh, sill: sl, depth: 0.32, uo: wb });
      if (wl < 1.8) continue;
      const w0 = wb + (wl - ww) / 2, w1 = w0 + ww, v0 = y0 + sl, v1 = v0 + wh;
      if (sh < 0.3) q(B.shutter, F, [w0, v0, -0.1], [w1, v0, -0.1], [w1, v1, -0.1], [w0, v1, -0.1]); // shutters closed
      else if (sh < 0.75) { fbox(B.shutter, F, w0 - ww / 2 - 0.03, w0 - 0.03, v0, v1, 0, 0.045); fbox(B.shutter, F, w1 + 0.03, w1 + ww / 2 + 0.03, v0, v1, 0, 0.045); } // folded back
      else if (sh < 0.83) fbox(B.shutter, F, w0, w1, v0 - 0.02, v1, 0.02, 0.07); // a hinged board propped shut
      const more = luck(); if (sh >= 0.3 && sh < 0.75 || sh >= 0.83) {
        if (more < 0.09) drape(B.cloth, F, w0 + 0.06, w1 - 0.1, v0, Math.floor(more * 1000)); // bedding out to air
        else if (more < 0.2) for (let u = w0 + 0.2; u < w1 - 0.1; u += 0.32) { fbox(B.brick, F, u - 0.09, u + 0.09, v0, v0 + 0.17, -0.12, 0.05); fbox(B.greens, F, u - 0.12, u + 0.12, v0 + 0.17, v0 + 0.36, -0.14, 0.08); } // pots of herbs
      }
    }
  }
  fbox(W, F, 0, L, gy - 0.14, gy + 0.1, 0, 0.13); // string course over the shops
  fbox(W, F, 0, L, yt - 0.3, yt, 0, 0.2);          // and a plain cornice under the eaves
}

// A public fountain in the current frame: a stone trough of water with a pier and spout behind.
export function trough(ctx, y) {
  const B = ctx.bufs;
    for (const s of [-1, 1]) {
      box(B.travertine, -0.95, 0.95, y - 0.4, y + 0.8, s > 0 ? 0.5 : -0.65, s > 0 ? 0.65 : -0.5);
      box(B.travertine, s > 0 ? 0.8 : -0.95, s > 0 ? 0.95 : -0.8, y - 0.4, y + 0.8, -0.5, 0.5);
    }
    B.pool.quad([-0.8, y + 0.64, 0.5], [0.8, y + 0.64, 0.5], [0.8, y + 0.64, -0.5], [-0.8, y + 0.64, -0.5]);
    box(B.travertine, -0.22, 0.22, y + 0.8, y + 1.5, -0.65, -0.42);
    box(B.travertine, -0.28, 0.28, y + 1.5, y + 1.58, -0.7, -0.38, { bottom: true });
    box(B.bronze, -0.045, 0.045, y + 1.08, y + 1.16, -0.42, -0.2);
    box(B.pool, -0.02, 0.02, y + 0.64, y + 1.1, -0.235, -0.205, { top: false });
    ctx.solid(-0.95, 0.95, -0.65, 0.65, y + 0.8);
}

// The main roads get a kerb and a raised pavement down each side, stepping stones across at
// intervals, and now and then a fountain. Nothing is built where a road runs through a
// monument's precinct, meets another road, or where a building already stands.
export function buildStreets(ctx, terrain, solids, roads, rng) {
  const B = ctx.bufs, K = 0.25, W = 1.0;
  ctx.begin(0, 0, 0, 0);
  for (const road of roads) {
    if (road.walk) continue;
    // stations every couple of metres along the road
    const st = [];
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.2));
      for (let k = i ? 1 : 0; k <= n; k++) st.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    const N = st.length, tan = st.map((p, i) => { const a = st[Math.max(i - 2, 0)], b = st[Math.min(i + 2, N - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const others = roads.filter((r) => r !== road);
    const free = (x, z) => !terrain.padAt(x, z, 2) && !solids.inside(x, z) && terrain.riverEdge(x, z)[0] > 18 && others.every((r) => polyDist(x, z, r.pts) > r.w / 2 + 2.5);
    const okBoth = new Array(N).fill(true);
    for (const side of [-1, 1]) {
      const at = (i, o) => [st[i][0] + tan[i][1] * side * o, st[i][1] - tan[i][0] * side * o];
      const o0 = road.w / 2 + K, o1 = o0 + W;
      const ok = st.map((_, i) => { const m = at(i, (o0 + o1) / 2), e = at(i, o1 + 0.3); return free(m[0], m[1]) && free(e[0], e[1]); });
      const P = st.map((_, i) => { const a = at(i, o0), k = at(i, o0 + 0.3), b = at(i, o1), y = Math.max(terrain.h(a[0], a[1]), terrain.h(b[0], b[1])) + 0.22; return { a, k, b, y }; });
      const cap = (p) => B.travertine.quad([p.a[0], p.y - 0.8, p.a[1]], [p.b[0], p.y - 0.8, p.b[1]], [p.b[0], p.y, p.b[1]], [p.a[0], p.y, p.a[1]]);
      for (let i = 0; i < N; i++) {
        if (!ok[i]) okBoth[i] = false;
        if (i === N - 1 || !ok[i] || !ok[i + 1]) continue;
        const p = P[i], q2 = P[i + 1];
        B.stone.quad([p.k[0], p.y, p.k[1]], [q2.k[0], q2.y, q2.k[1]], [q2.b[0], q2.y, q2.b[1]], [p.b[0], p.y, p.b[1]]);
        B.travertine.quad([p.a[0], p.y, p.a[1]], [q2.a[0] - tan[i][0] * 0.03, q2.y, q2.a[1] - tan[i][1] * 0.03], [q2.k[0] - tan[i][0] * 0.03, q2.y, q2.k[1] - tan[i][1] * 0.03], [p.k[0], p.y, p.k[1]]);
        B.travertine.quad([p.a[0], p.y - 0.8, p.a[1]], [q2.a[0] - tan[i][0] * 0.03, q2.y - 0.8, q2.a[1] - tan[i][1] * 0.03], [q2.a[0] - tan[i][0] * 0.03, q2.y, q2.a[1] - tan[i][1] * 0.03], [p.a[0], p.y, p.a[1]]);
        B.stone.quad([p.b[0], p.y - 0.8, p.b[1]], [q2.b[0], q2.y - 0.8, q2.b[1]], [q2.b[0], q2.y, q2.b[1]], [p.b[0], p.y, p.b[1]]);
        if (i === 0 || !ok[i - 1]) cap(p);
        if (i + 2 >= N || !ok[i + 2]) cap(q2);
        // a fountain against the pavement every so often
        if (i % 55 === (side > 0 ? 20 : 47) && ok[Math.max(i - 1, 0)]) {
          const c = at(i, o1 + 0.75), y = terrain.h(c[0], c[1]);
          if (free(c[0], c[1]) && free(...at(i, o1 + 1.6))) { ctx.push(c[0], c[1], Math.atan2(-tan[i][1], tan[i][0]) + (side > 0 ? 0 : Math.PI)); trough(ctx, y); ctx.pop(); }
        }
      }
    }
    // stepping stones from pavement to pavement
    for (let i = 14; i < N - 4; i += 21) {
      if (!okBoth[i] || !okBoth[i + 1]) continue;
      const n = Math.round(road.w / 1.7), r = Math.atan2(-tan[i][1], tan[i][0]);
      for (let k = 0; k < n; k++) {
        const o = -road.w / 2 + (road.w * (k + 0.5)) / n, x = st[i][0] + tan[i][1] * o, z = st[i][1] - tan[i][0] * o, y = terrain.h(x, z);
        ctx.push(x, z, r); box(B.travertine, -0.48, 0.48, y - 0.3, y + 0.24, -0.36, 0.36); ctx.pop();
      }
    }
  }

  // The open squares: honorific statues on pedestals, columns carrying a gilded figure, and
  // altars, set out on a loose grid wherever the paving is clear.
  for (const zn of terrain.pads.filter((p) => p.zone && !p.bare)) {
    const G = 24;
    for (let lx = -zn.hw + 8; lx <= zn.hw - 8; lx += G) for (let lz = -zn.hd + 8; lz <= zn.hd - 8; lz += G) {
      const jx = lx + (rng() - 0.5) * 9, jz = lz + (rng() - 0.5) * 9, pick = rng(), kind = Math.floor(rng() * 4);
      const x = zn.cx + jx * zn.cos + jz * zn.sin, z = zn.cz - jx * zn.sin + jz * zn.cos;
      let clear = pick < 0.6 && terrain.roadDist(x, z) > 3;
      for (let a = 0; a < 8 && clear; a++) { const cx = x + Math.cos(a * 0.785) * 4.5, cz2 = z + Math.sin(a * 0.785) * 4.5, pd = terrain.padAt(cx, cz2, 4); if (solids.inside(cx, cz2) || (pd && (!pd.zone || pd.bare))) clear = false; }
      if (!clear || solids.inside(x, z)) continue;
      const y = terrain.h(x, z);
      ctx.begin(x, 0, z, zn.a + (jx > 0 ? Math.PI / 2 : -Math.PI / 2)); // facing in across the square
      if (pick < 0.36) { // a statue on a tall pedestal with a bronze inscription plate
        box(B.fine, -0.85, 0.85, y - 0.3, y + 0.25, -0.85, 0.85); box(B.ashlar, -0.62, 0.62, y + 0.25, y + 1.95, -0.62, 0.62);
        box(B.fine, -0.8, 0.8, y + 1.95, y + 2.15, -0.8, 0.8, { bottom: true });
        box(B.bronze, -0.42, 0.42, y + 0.85, y + 1.5, 0.62, 0.64);
        statue(B, 0, y + 2.15, 0, 2.5, 0, kind);
        ctx.solid(-0.85, 0.85, -0.85, 0.85, y + 2.15);
      } else if (pick < 0.48) { // an honorary column
        box(B.fine, -1.1, 1.1, y - 0.3, y + 0.3, -1.1, 1.1); box(B.ashlar, -0.85, 0.85, y + 0.3, y + 1.5, -0.85, 0.85);
        box(B.fine, -1.0, 1.0, y + 1.5, y + 1.7, -1.0, 1.0, { bottom: true });
        ctx.column(0, y + 1.7, 0, 9.5, 1.05, 0, true);
        box(B.fine, -0.5, 0.5, y + 11.2, y + 11.5, -0.5, 0.5, { bottom: true });
        statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, y + 11.5, 0, 2.4, 0, kind);
        ctx.solid(-1.1, 1.1, -1.1, 1.1, y + 1.7);
      } else { // an altar on a step
        box(B.fine, -1.5, 1.5, y - 0.3, y + 0.22, -1.1, 1.1); box(B.fine, -1.0, 1.0, y + 0.22, y + 1.25, -0.6, 0.6);
        box(B.fine, -1.12, 1.12, y + 1.25, y + 1.4, -0.72, 0.72, { bottom: true });
        for (const sx of [-1, 1]) box(B.fine, sx * 0.95 - 0.17, sx * 0.95 + 0.17, y + 1.4, y + 1.62, -0.72, 0.72);
        box(B.gold, -0.5, 0.5, y + 0.55, y + 0.95, 0.6, 0.62);
        ctx.solid(-1.5, 1.5, -1.1, 1.1, y + 1.4);
      }
    }
  }
}
