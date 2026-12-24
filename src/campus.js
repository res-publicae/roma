import { box, gable, statue, sweepRibs } from './geobuf.js';
import { bay } from './facade.js';
import { facing } from './vestals.js';
import { stoa } from './tiber.js';
import { turn } from './pantheon.js';

// The Campus Martius: theatres, the stadium for athletes, the precincts and temples between them. Places
// and overall sizes follow the remains and the marble plan; everything above ground is restored.

const both = [-1, 1];
const lifted = (ctx, y, fn) => { ctx.push(0, 0); ctx.gy += y; ctx.matrix.elements[13] += y; fn(); ctx.gy -= y; ctx.pop(); };

// A free-standing theatre, laid out like that of Marcellus: seats at z < 0, stage at z > 0.
//   R, R0 outer wall and orchestra.  H height of the outer wall, in `tiers` rows of arches
//   engaged: colour of the half-columns on each row (else pilasters).  Stage: `storeys`, `tints` of its columns,
//   `panels` of marble behind them, `gilt` mouldings, `porches` standing forward round its doors, `onyx` columns
export function theatre(ctx, o) {
  const { R, R0, H, tiers, bays, back = 14, mat = 'travertine', shrine, roofed } = o, B = ctx.bufs, TOP = H - 4.6, RG = R - 5, pt = (r, i, n = bays) => { const f = Math.PI + (Math.PI * i) / n; return [Math.cos(f) * r, Math.sin(f) * r]; };
  for (let i = 0; i < bays; i++) for (let t = 0; t < tiers; t++) {
    const y0 = (TOP * t) / tiers, y1 = (TOP * (t + 1)) / tiers; bay(ctx, pt(R, i), pt(R, i + 1), y0, y1, [0, 0], { mat, depth: 2.4, pil: !o.engaged, pilW: 1, archivolt: t === 0, parapet: t ? 1 : 0, open: t === 0, inner: 'stucco' });
    if (o.engaged) { const [x, z] = pt(R + 0.22, i), h = (y1 - y0) * 0.88 - 0.7, p = ctx.toWorld(x, y0 + 0.7, z), a = Math.atan2(x, z); ctx.columns.push([...p, h, h / 9, ctx.rot + a, o.engaged[t], false]); ctx.push(0, 0, a); box(B[mat], -0.62, 0.62, y0, y0 + 0.7, R - 0.2, R + 0.85); box(B[mat], -0.6, 0.6, y0 + 0.7 + h, y1, R - 0.2, R + 0.8, { bottom: true }); ctx.pop(); }
  }
  for (let i = 0; i < bays; i++) { bay(ctx, pt(R, i), pt(R, i + 1), TOP, H, [0, 0], { mat, kind: i % 2 ? 'window' : 'blank', ww: 1.1, wh: 1.4 }); if (i) { const [x, z] = pt(R + 0.7, i); box(B.wood, x - 0.13, x + 0.13, H - 2.6, H + 3.4, z - 0.13, z + 0.13); } }
  // seats: rows 0.8 m deep in two banks with a walk between, a roofed gallery at the top
  const n = Math.floor((RG - R0 - 2) / 0.8), rise = (TOP - 1.2) / n, mid = Math.round(n * 0.55), row = (k) => R0 + k * 0.8 + (k > mid ? 2 : 0), rowY = (k) => 1.2 + (k + 1) * rise;
  const s = (r) => (r - R0) / (R - 0.8 - R0), prof = [[0, 0], [0, 1.2 + rise]];
  for (let k = 0; k < n; k++) { const e = k === n - 1 ? RG : row(k + 1); prof.push([s(e), rowY(k)]); prof.push([s(e), k === n - 1 ? TOP : rowY(k + 1)]); } prof.push([1, TOP]);
  const ribs = Array.from({ length: bays + 1 }, (_, i) => { const a = pt(R0, i), b = pt(R - 0.8, i); return { x0: a[0], z0: a[1], x1: b[0], z1: b[1] }; });
  // the seats stop at the corridor that runs round behind the street arches; the top rows and gallery lie over it
  const RI = R - 6.4, VH = TOP / tiers - 0.7, sI = s(RI), cut = prof.findIndex((p) => p[0] > sI), yI = prof[cut - 1][1], over = [[sI, yI], ...prof.slice(cut)];
  sweepRibs(B.marbleSeats, ribs, over);
  // Ways up from the corridor: stairs in tunnels under the seats, coming out into the open among the rows.
  const RISE = 0.38, up = (r) => RISE * (RI - r), lv = (r) => { for (let k = n - 1; k >= 0; k--) if (r >= row(k)) return rowY(k); return 0; }, stairs = bays >= 30 ? 7 : 5; // as many as the flights between the blocks
  let rE = RI, rO = RI; while (rE > R0 && lv(rE) > up(rE)) { if (lv(rE) > up(rE) + 2.9) rO = rE; rE -= 0.05; } const wide = 0.95 / rE; // rO: where the tunnel opens, rE: where it meets the seats
  const holes = rE < R0 + 1.5 ? [] : Array.from({ length: stairs - 1 }, (_, j) => j + 1).filter((j) => !shrine || Math.abs(j / stairs - 0.5) * Math.PI * (R - 21) > shrine.w / 2 + 4), hi = (j) => (j / stairs) * bays, hw = (wide / Math.PI) * bays;
  const rib = (i) => { const a = pt(R0, i), b = pt(R - 0.8, i); return { x0: a[0], z0: a[1], x1: b[0], z1: b[1] }; }, edges = [0, ...holes.flatMap((j) => [hi(j) - hw, hi(j) + hw]), bays], spans = [];
  for (let k = 0; k < edges.length; k += 2) spans.push([edges[k], edges[k + 1]]);
  for (const [a, b] of spans) { const l = [a]; for (let i = Math.floor(a) + 1; i < b - 1e-6; i++) l.push(i); l.push(b); sweepRibs(B.marbleSeats, l.map(rib), [...prof.slice(0, cut), [sI, yI]], { capBuf: B.ashlar }); }
  for (const j of holes) {
    const e = [rib(hi(j) - hw), rib(hi(j) + hw)], P = (r, k) => pt(r, hi(j) + k * hw), at = (r, y, k) => { const p = P(r, k); return [p[0], y, p[1]]; }, inn = P(1, 0), back = [-inn[0], 0, -inn[1]], out = [inn[0], 0, inn[1]];
    const low = prof.slice(0, cut).filter((p) => p[0] < s(rE)), high = prof.slice(0, cut).filter((p) => p[0] > s(rO));
    sweepRibs(B.marbleSeats, e, [...low, [s(rE), lv(rE)]]); sweepRibs(B.marbleSeats, e, [[s(rO), lv(rO)], ...high, [sI, yI]]);
    facing(B.travertine, back, at(rO, up(rO) + 2.5, -1), at(rO, up(rO) + 2.5, 1), at(rO, lv(rO), 1), at(rO, lv(rO), -1)); facing(B.stucco, [0, -1, 0], at(rO, up(rO) + 2.5, -1), at(rO, up(rO) + 2.5, 1), at(RI, 2.5, 1), at(RI, 2.5, -1));
    const m = Math.round(up(rE) / 0.19); for (let k = 0; k < m; k++) { const ra = RI + ((rE - RI) * k) / m, rb = RI + ((rE - RI) * (k + 1)) / m, y0 = (up(rE) * k) / m, y1 = (up(rE) * (k + 1)) / m; facing(B.travertine, out, at(ra, y0, -1), at(ra, y0, 1), at(ra, y1, 1), at(ra, y1, -1)); facing(B.travertine, [0, 1, 0], at(ra, y1, -1), at(ra, y1, 1), at(rb, y1, 1), at(rb, y1, -1)); }
  }
  const hole = (x, z) => { const t = (((Math.atan2(z, x) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI) / Math.PI * stairs, k = Math.round(t); return holes.includes(k) && Math.abs(t - k) * Math.PI / stairs < wide; };
  if (holes.length) ctx.custom(R, (x, z) => { const r = Math.hypot(x, z); return z > 0 || r < rO || r > RI || !hole(x, z) ? -Infinity : lv(r); }, 0.5);
  for (const e of [ribs[0], ribs[bays]]) for (let j = 0; j < over.length - 1; j++) { const [a, ya] = over[j], [b, yb] = over[j + 1], P = (t, y) => [e.x0 + (e.x1 - e.x0) * t, y, 0]; if (b > a) facing(B.ashlar, [0, 0, 1], P(a, VH), P(b, VH), P(b, yb), P(a, ya)); }
  const half = { n: bays, f0: Math.PI / 2, f1: 1.5 * Math.PI }, w0 = R - 2.4, vr = (w0 - RI) / 2; // vault, wall between the ways up, then the floor
  const part = (a, b) => ({ n: Math.max(1, Math.round(b - a)), f0: 1.5 * Math.PI - (Math.PI * b) / bays, f1: 1.5 * Math.PI - (Math.PI * a) / bays });
  for (const [a, b] of spans) { turn(B.stucco, [[RI, 1.5], [RI, VH - 1.7]], part(a, b)); turn(B.porfido, [[RI, 0], [RI, 1.5]], part(a, b)); } for (const j of holes) { turn(B.stucco, [[RI, 2.5], [RI, VH - 1.7]], part(hi(j) - hw, hi(j) + hw)); turn(B.travertine, [[RI + 0.02, 2.5], [RI + 0.15, 2.5], [RI + 0.15, 2.85], [RI + 0.02, 2.85]], part(hi(j) - hw * 1.3, hi(j) + hw * 1.3)); }
  turn(B.stucco, [[RI, VH - 1.7], ...Array.from({ length: 7 }, (_, k) => { const a = (Math.PI * (k + 1)) / 8; return [RI + vr - vr * Math.cos(a), VH - 1.7 + 1.7 * Math.sin(a)]; }), [w0, VH - 1.7]], half); turn(B.paving, [[R - 0.3, 0.06], [RI, 0.06]], half);
  for (let i = 1; i < bays - 1; i++) if (i % 3 === 1 && holes.every((j) => Math.abs(i + 0.5 - hi(j)) > 1.4)) { const [x, z] = pt(1, i + 0.5); ctx.push(0, 0, Math.atan2(x, z)); box(B.travertine, -1.15, 1.15, 0, 3.1, RI - 0.1, RI + 0.14, { bottom: true }); box(B.door, -0.85, 0.85, 0.06, 2.8, RI, RI + 0.2); ctx.pop(); }
  const level = (r) => { if (r >= RG) return TOP; for (let k = n - 1; k >= 0; k--) if (r >= row(k)) return rowY(k); return 0; };
  const st = bays >= 30 ? 7 : 5; // stairs between the blocks: walkable as ramps, down to the orchestra
  const slope = (r) => (r < R0 - 1.6 ? 0 : r < R0 ? ((r - R0 + 1.6) / 1.6) * (1.2 + rise) : r > RG ? TOP : level(r));
  for (let j = 0; j < st; j++) { const f = Math.PI + (Math.PI * (j + 0.5)) / st; ctx.push(0, 0, Math.atan2(Math.cos(f), Math.sin(f))); for (let k = 0; k < 4; k++) box(B.travertine, -0.75, 0.75, 0, ((1.2 + rise) * (k + 1)) / 5, R0 - 1.6 + k * 0.4, R0); for (let k = 0; k < n; k++) { const a = row(k) - (k ? 0.4 : 0); if (k) box(B.travertine, -0.5, 0.5, rowY(k - 1), rowY(k) - rise / 2, a, row(k), {}); } ctx.pop(); }
  ctx.custom(R + 1, (x, z) => { const r = Math.hypot(x, z); return z > 0 || r > R + 0.4 || r <= R - 1.2 ? -Infinity : H; }, H - VH); ctx.custom(R + 1, (x, z) => { const r = Math.hypot(x, z); return z > 0 || r <= RI || r > R - 1.2 ? -Infinity : level(r); }, TOP - VH);
  ctx.custom(R + 1, (x, z) => { const r = Math.hypot(x, z); if (z > 0 || r > RI) return -Infinity; if (r > rE && hole(x, z)) return up(r) || 0.01; const t = ((Math.atan2(z, x) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) / Math.PI * st, on = Math.abs((t % 1) - 0.5) * Math.PI * r / st < 0.8; return on ? slope(r) || -Infinity : r < R0 ? -Infinity : level(r); });
  B.travertine.quad([-R, 0.04, 6.5], [R, 0.04, 6.5], [R, 0.04, 0], [-R, 0.04, 0]); for (let i = 0; i < bays; i++) { const a = pt(R0, i), b = pt(R0, i + 1); facing(B.travertine, [0, 1, 0], [0, 0.04, 0], [a[0], 0.04, a[1]], [b[0], 0.04, b[1]], [0, 0.04, 0.01]); }
  for (let k = 0; k < 24; k++) { const r = R0 - 2, a = (r * k) / 24, b = (r * (k + 1)) / 24, h = B.floor.tu * Math.floor(Math.sqrt(r * r - b * b) / B.floor.tu); if (h) B.floor.quadUV([-h, 0.06, -a], [h, 0.06, -a], [h, 0.06, -b], [-h, 0.06, -b], [-h / B.floor.tu, a / B.floor.tv], [h / B.floor.tu, a / B.floor.tv], [h / B.floor.tu, b / B.floor.tv], [-h / B.floor.tu, b / B.floor.tv]); }
  // gallery: columns, beam, tiled roof
  for (let i = 0; i <= bays * 2; i++) { const [x, z] = pt(RG + 0.6, i, bays * 2); if (shrine && Math.abs(x) < shrine.w / 2 + 2) continue; const p = ctx.toWorld(x, TOP, z); ctx.columns.push([...p, 3.5, 0.42, ctx.rot, i % 3 ? 0 : 3, false]); ctx.solids.addOBB(p[0], p[2], 0.25, 0.25, ctx.rot, p[1] + 3.5, p[1] + 3.5, 3.4); } // solid only up here: the corridor passes beneath
  for (let i = 0; i < bays * 2; i++) { const g = (r) => [pt(r, i, bays * 2), pt(r, i + 1, bays * 2)], [a, b] = g(RG + 0.2), [c, d] = g(RG + 1), [e, f] = g(R + 0.4), m = a.map((v, k) => -(v + b[k]) / 2); if (shrine && Math.abs(a[0]) < shrine.w / 2 + 2) continue;
    facing(B.fine, [m[0], 0, m[1]], [a[0], TOP + 3.5, a[1]], [b[0], TOP + 3.5, b[1]], [b[0], TOP + 4.1, b[1]], [a[0], TOP + 4.1, a[1]]); facing(B.fine, [0, -1, 0], [a[0], TOP + 3.5, a[1]], [b[0], TOP + 3.5, b[1]], [d[0], TOP + 3.5, d[1]], [c[0], TOP + 3.5, c[1]]);
    facing(B.roof, [m[0], 60, m[1]], [a[0] + m[0] * 0.006, TOP + 4.05, a[1] + m[1] * 0.006], [b[0] + m[0] * 0.006, TOP + 4.05, b[1] + m[1] * 0.006], [f[0], H + 0.5, f[1]], [e[0], H + 0.5, e[1]]); facing(B.wood, [0, -1, 0], [a[0], TOP + 4, a[1]], [b[0], TOP + 4, b[1]], [f[0], H + 0.4, f[1]], [e[0], H + 0.4, e[1]]); }
  if (shrine) { // a temple standing at the top of the seats on a projecting block
    const w = shrine.w / 2 + 1.5, z0 = -R - 13, z1 = -R + 21; box(B[mat], -w, w, 0, TOP, z0, -R + 7); box(B[mat], -w, w, TOP - 12, TOP, -R + 7, z1, { bottom: true }); ctx.solid(-w, w, z0, z1, TOP);
    for (const [a, b] of [[[-w, z0 - 0.05], [w, z0 - 0.05]], [[w + 0.05, z0], [w + 0.05, -R + 3]], [[-w - 0.05, -R + 3], [-w - 0.05, z0]]]) for (let t = 0; t < tiers; t++) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 5.6)); for (let i = 0; i < m; i++) { const p = (k) => [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]; bay(ctx, p(i), p(i + 1), (TOP * t) / tiers, (TOP * (t + 1)) / tiers, [0, (z0 - R) / 2], { mat, depth: 0.9, pilW: 1 }); } }
    lifted(ctx, TOP, () => { ctx.push(0, (z0 + z1) / 2 - 1.5); shrine.temple(ctx, { w: shrine.w, d: 32, podium: 1.6, colH: 11, cols: 6, porch: 2, noAltar: true, text: shrine.text, cult: shrine.cult }); ctx.pop(); });
  }
  stage();

  // stage, its wall in tiers of coloured columns with statues between them, and the rooms behind
  function stage() {
    const w = R * 0.72, zs = 6.5, zw = zs + 7.5, ze = back + 8, sh = Math.min(H, o.stageH ?? H), nt = o.storeys ?? 3, th = (sh - 3) / nt;
    box(B.fine, -w, w, 0, 1.4, zs, zs + 0.5); box(B.plank, -w, w, 0.9, 1.4, zs + 0.4, zw + 0.1); ctx.solid(-w, w, zs, zw, 1.4); for (const s2 of both) { for (let k = 0; k < 5; k++) box(B.travertine, s2 * (R0 * 0.8) - 1, s2 * (R0 * 0.8) + 1, 0, 1.4 - k * 0.28, zs - 0.35 * (k + 1), zs - 0.35 * k); ctx.solid(s2 * R0 * 0.8 - 1, s2 * R0 * 0.8 + 1, zs - 1.75, zs, 0, 1.4); }
    for (let k = -w + 1.4; k < w; k += 2.8) box(B.pavon, k - 1, k + 1, 0.25, 1.15, zs - 0.06, zs);
    box(B.ashlar, -w, w, 0, sh, zw + 1.2, ze + 4); ctx.solid(-w, w, zw + 0.9, ze + 4, sh);
    const m = 2 * Math.round(w / 4.4) + 1, p = (2 * w - 2) / m, X = (i) => -w + 1 + i * p, roles = ['woman', 'apollo', 'general', 'hercules', 'mercury', 'priest', 'pallas', 'magistrate'];
    for (let t = 0; t < nt; t++) {
      const y = 1.4 + t * th, ch = th * 0.8, dia = ch / 9.4;
      B[(o.panels ?? ['giallo', 'pavon', 'giallo'])[t % 3]].quad([-w, y, zw + 1.17], [w, y, zw + 1.17], [w, y + ch, zw + 1.17], [-w, y + ch, zw + 1.17]);
      for (let i = 0; i <= m; i++) { ctx.column(X(i), y + 0.5, zw + 0.3, ch - 0.5, dia, (o.tints ?? [3, 2, 4])[(t + (i >> 1)) % (o.tints ?? [3, 2, 4]).length]); box(B.fine, X(i) - 0.55, X(i) + 0.55, y, y + 0.5, zw - 0.25, zw + 1.2); }
      for (let i = 0; i < m; i++) { const x = (X(i) + X(i + 1)) / 2, c = (m - 1) / 2; if (t === 0 && [c, c - 3, c + 3].includes(i)) { const dw = i === c ? 1.4 : 1.05; box(B.fine, x - dw - 0.3, x + dw + 0.3, y, y + ch * 0.75, zw + 1.05, zw + 1.25); box(B.door, x - dw, x + dw, y, y + ch * 0.7, zw + 1.1, zw + 1.32); } else if ((i + t) % 2 === 0) { box(B.fine, x - 0.5, x + 0.5, y, y + 0.9, zw + 0.2, zw + 1.15); statue(B, x, y + 0.9, zw + 0.7, Math.min(2.4, ch * 0.55), Math.PI, roles[(i + t * 3) % 8]); } }
      box(B.fine, -w, w, y + ch, y + th - 0.25, zw - 0.2, zw + 1.2, { bottom: true }); box(o.gilt ? B.gold : B.fine, -w - 0.1, w + 0.1, y + th - 0.25, y + th, zw - 0.6, zw + 1.2, { bottom: true });
      if (o.gilt) box(B.gold, -w, w, y + ch, y + ch + 0.12, zw - 0.26, zw - 0.2);
      if (o.porches && t < 2) for (const i of [(m - 1) / 2 - 3, (m - 1) / 2, (m - 1) / 2 + 3]) { // a pair of columns standing forward under a gable, round each door and over it
        const a = X(i), b = X(i + 1), z = zw - 1.5; for (const x of [a, b]) { ctx.column(x, y + 0.5, z, ch - 0.5, dia, o.porches, true); box(B.fine, x - 0.55, x + 0.55, y, y + 0.5, z - 0.55, z + 0.55); }
        box(B.fine, a - 0.6, b + 0.6, y + ch, y + th - 0.25, z - 0.5, zw - 0.2, { bottom: true }); if (t) gable(o.gilt ? B.gold : B.fine, B.fine, a - 0.6, b + 0.6, y + th - 0.25, z - 0.5, zw, { rise: 1.1, over: 0.2 }); else box(B.fine, a - 0.8, b + 0.8, y + th - 0.25, y + th, z - 0.7, zw - 0.6, { bottom: true }); }
    }
    if (o.onyx) for (const k of [-3, 0, 3]) for (const s2 of both) { const x = X((m - 1) / 2 + k) + p / 2 + s2 * (p / 2 + 0.05); box(B.pavon, x - 0.4, x + 0.4, 1.4, 1.9, zw - 2, zw - 1.2); ctx.column(x, 1.9, zw - 1.6, 2.7, 0.34, 8, true); statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, x, 4.6, zw - 1.6, 0.9, Math.PI, 'woman'); }
    for (const s2 of both) { box(B.ashlar, s2 < 0 ? -w - 1.4 : w, s2 < 0 ? -w : w + 1.4, 0, sh, zs, ze + 4); ctx.solid(s2 < 0 ? -w - 1.4 : w, s2 < 0 ? -w : w + 1.4, zs, ze + 4, sh); }
    if (roofed) { // an odeon was a hall for music under one great timber roof
      const y = H + 0.4, N = bays; const ap = [0, y + R * 0.3, -R * 0.12]; for (let i = 0; i < N; i++) { const a = pt(R + 0.9, i), b = pt(R + 0.9, i + 1); facing(B.roof, [0, 1, 0], [a[0], y, a[1]], [b[0], y, b[1]], ap, [ap[0] + 0.01, ap[1], ap[2]]); facing(B.wood, [0, -1, 0], [a[0], y - 0.2, a[1]], [b[0], y - 0.2, b[1]], [ap[0], ap[1] - 0.3, ap[2]], [ap[0] + 0.01, ap[1] - 0.3, ap[2]]); }
      const zf = ze + 4.8; for (const [a, b] of [[[R + 0.9, 0], [w + 2, zf]], [[w + 2, zf], [-w - 2, zf]], [[-w - 2, zf], [-R - 0.9, 0]]]) { facing(B.roof, [0, 1, 0], [a[0], y, a[1]], [b[0], y, b[1]], ap, [ap[0] + 0.01, ap[1], ap[2]]); facing(B.wood, [0, -1, 0], [a[0], y - 0.2, a[1]], [b[0], y - 0.2, b[1]], [ap[0], ap[1] - 0.3, ap[2]], [ap[0] + 0.01, ap[1] - 0.3, ap[2]]); }
      for (const s2 of both) { facing(B.stucco, [s2, 0, 0.4], [s2 * R, 7, 0], [s2 * (w + 1.4), 7, zs + 0.2], [s2 * (w + 1.4), y, zs + 0.2], [s2 * R, y, 0]); }
    } else { box(B.wood, -w - 1.4, w + 1.4, sh, sh + 0.35, zs - 0.6, zw + 1.4, { bottom: true }); gable(B.roof, B.ashlar, -w - 1.4, w + 1.4, sh + 0.35, zs - 0.6, ze + 4, { rise: 2.6, over: 0.5, alongX: true }); }
  }
}

// Pompey's theatre with the temple of Venus above the seats, and the portico behind the stage: a park of
// plane trees between colonnades, with the hall at its far end where Caesar was killed.
export function pompey(ctx, temple) {
  const B = ctx.bufs;
  theatre(ctx, { R: 75, R0: 22, H: 32, tiers: 3, bays: 44, back: 15, stageH: 27, engaged: [1, 2, 1], gilt: true, porches: 2, tints: [1, 2], panels: ['pavon', 'giallo', 'verde'], shrine: { w: 21, temple, text: 'VENERI VICTRICI', cult: { who: ['venus'], h: 4.8, gilt: true, order: 'columns', tint: 3, panel: 'pavon', floor: 'floor' } } });
  const z0 = 36, z1 = 186, w = 66, m = (z0 + z1) / 2, L = z1 - z0;
  for (const s of both) stoa(ctx, s * (w - 9), m, -s * Math.PI / 2, L, { depth: 9, colH: 7, double: true, gap: 9, back: 'fresco', tint: 1, pitch: 4 });
  for (const s of both) stoa(ctx, s * 38, z1 - 9, Math.PI, 38, { depth: 9, colH: 7, back: 'fresco', tint: 1, pitch: 4 });
  stoa(ctx, 0, z0, 0, 2 * (w - 9), { depth: 6, colH: 7, back: 'fresco', tint: 1, pitch: 4 });
  // the curia
  ctx.push(0, z1 - 3, Math.PI); const TOP = 14;
  box(B.travertine, -12, 12, -1, 1.2, -13, 13.5); ctx.solid(-12, 12, -13, 13.5, 1.2); for (let k = 0; k < 4; k++) box(B.travertine, -12, 12, -1, 0.96 - k * 0.24, 13.5 + k * 0.4, 13.9 + k * 0.4); ctx.solid(-12, 12, 13.5, 15.2, 1.2, 0);
  temple(ctx, { w: 24, d: 32, podium: 1.8, colH: 11, cols: 4, porch: 2, noAltar: true, text: 'CVRIA POMPEI', cult: { who: ['general'], h: 3.4, order: 'columns', tint: 4, panel: 'pavon', floor: 'squares' } }); ctx.pop();
  for (const s of both) for (const x of [16, 25, 34]) for (let z = z0 + 16; z < z1 - 34; z += 10.5) ctx.plants.push(['oak', ...ctx.toWorld(s * (x + ((z * 7) % 3) * 0.4), 0, z), 0.85 + ((z * 13) % 5) * 0.05]);
  for (const z of [z0 + 34, z0 + 84]) { box(B.fine, -5, 5, 0, 0.6, z - 9, z + 9, { top: false }); for (const [a, b, c, d] of [[-5, -4.4, z - 9, z + 9], [4.4, 5, z - 9, z + 9], [-4.4, 4.4, z - 9, z - 8.4], [-4.4, 4.4, z + 8.4, z + 9]]) box(B.fine, a, b, 0, 0.6, c, d); B.pool.quad([-4.4, 0.42, z + 8.4], [4.4, 0.42, z + 8.4], [4.4, 0.42, z - 8.4], [-4.4, 0.42, z - 8.4]); ctx.solid(-5, 5, z - 9, z + 9, 0.95); box(B.fine, -0.7, 0.7, 0, 1.6, z - 0.7, z + 0.7); statue(B, 0, 1.6, z, 2.2, 0, z < 90 ? 'marsyas' : 'mercury'); }
  for (const s of both) for (let i = 0; i < 6; i++) { const z = z0 + 14 + i * 20, x = s * 9.5; box(B.fine, x - 0.6, x + 0.6, 0, 1.5, z - 0.6, z + 0.6); statue(i % 2 ? B : { fine: B.cast, bronze: B.cast, gold: B.gold }, x, 1.5, z, 2.1, -s * Math.PI / 2, ['woman', 'hercules', 'caryatid', 'apollo', 'magistrate', 'castor'][i]); ctx.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.5); }
}

// The theatre of Balbus with the walled court (crypta) behind it.
export function balbus(ctx) {
  const B = ctx.bufs;
  theatre(ctx, { R: 45, R0: 13, H: 21, tiers: 2, bays: 27, back: 13, stageH: 18, storeys: 3, mat: 'peperino', engaged: [5, 5], tints: [3, 0], panels: ['porfido', 'verde', 'pavon'], onyx: true });
  const z0 = 32, z1 = 72, w = 34; for (const s of both) stoa(ctx, s * (w - 6), (z0 + z1) / 2, -s * Math.PI / 2, z1 - z0, { depth: 6, colH: 6 }); stoa(ctx, 0, z1 - 6, Math.PI, 2 * w - 12, { depth: 6, colH: 6, gap: 6 });
  for (const x of [-15, 0, 15]) ctx.plants.push(['oak', ...ctx.toWorld(x, 0, 50), 0.8]);
}

// Domitian's stadium for foot races and wrestling: 275 m long, closed in a half circle at +z.
export function domitian(ctx) {
  const B = ctx.bufs, RO = 53, RI = 27, HB = 15.5, TOP = 19, z0 = -137.5, zc = 84.5, path = (r) => { const p = []; const n = 33; for (let i = 0; i <= n; i++) p.push([r, z0 + ((zc - z0) * i) / n]); for (let i = 1; i < 24; i++) { const a = (Math.PI * i) / 24; p.push([Math.cos(a) * r, zc + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) p.push([-r, zc - ((zc - z0) * i) / n]); return p; };
  const out = path(RO), inn = path(RI), N = out.length - 1, mid = N / 2, side = [16, N - 17]; // bays left open as ways in: the head of the curve, and the middle of each side
  const gate = (i) => Math.abs(i + 0.5 - mid) < 1.1 || side.includes(i), G = 7.4;
  for (let i = 0; i < N; i++) {
    const ref = [0, Math.min(zc, (out[i][1] + out[i + 1][1]) / 2)], open = gate(i);
    bay(ctx, out[i], out[i + 1], 0, 9.2, ref, { mat: 'travertine', depth: 2.4, pilW: 1.1, archivolt: true, open, crown: 0.86, noSolid: true });
    bay(ctx, out[i], out[i + 1], 9.2, 18, ref, { mat: 'travertine', depth: 2.2, pilW: 1, parapet: 1, statue: i % 3 === 1 ? ['woman', 'apollo', 'mercury', 'hercules', 'castor'][i % 5] : undefined });
    bay(ctx, out[i], out[i + 1], 18, 21.4, ref, { mat: 'travertine', kind: 'blank', pil: false });
  }
  const rows = 24, run = (RO - 4 - RI) / rows, y0 = 3, s = (r) => (r - RI) / (RO - RI), row = (k) => y0 + ((k + 1) * (HB - y0)) / rows, level = (d) => (d > RO - 4 ? TOP - 3.5 : row(Math.max(0, Math.min(rows - 1, Math.floor((d - RI) / run)))));
  const prof = [[0, y0 + 1]]; for (let k = 0; k < rows; k++) prof.push([s(RI + k * run + 0.001), row(k)], [s(RI + (k + 1) * run), row(k)]); prof.push([s(RO - 0.8), HB]);
  const low = [[0, 0], [0, y0 + 1]], rib = (i) => ({ x0: inn[i][0], z0: inn[i][1], x1: out[i][0], z1: out[i][1] }), all = out.map((_, i) => rib(i));
  sweepRibs(B.marbleSeats, all, prof, { capBuf: B.ashlar });
  for (let i = 0; i < N; i++) if (!gate(i)) { sweepRibs(B.fine, [rib(i), rib(i + 1)], low); facing(B.pavon, [-inn[i][0], 0, i > 33 && i < N - 33 ? zc - inn[i][1] : 0], ...[[i, 0.7], [i + 1, 0.7], [i + 1, 2.5], [i, 2.5]].map(([j, y]) => [inn[j][0] * 0.998, y, inn[j][1] > zc ? zc + (inn[j][1] - zc) * 0.998 : inn[j][1]])); }
  // the ways in run under the seats between plain walls, open to the sky where the seats are lowest
  for (let i = 0; i < N; i++) if (gate(i)) { for (const [j, k] of [[i, i + 1], [i + 1, i]]) { if (gate(k > j ? i - 1 : i + 1)) continue; const a = inn[j], b = out[j], n = [out[k][0] - b[0], 0, out[k][1] - b[1]]; facing(B.stucco, n, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], HB - 1, b[1]], [a[0], y0 + 0.6, a[1]]); } facing(B.stucco, [0, -1, 0], [inn[i][0], y0 + 0.5, inn[i][1]], [inn[i + 1][0], y0 + 0.5, inn[i + 1][1]], [out[i + 1][0], HB - 1, out[i + 1][1]], [out[i][0], HB - 1, out[i][1]]); }
  const inGate = (x, z) => { if (z > zc) return Math.abs(Math.atan2(x, z - zc)) < Math.PI / 24 - 0.012; const p = (zc - z0) / 33, c = z0 + 16.5 * p; return Math.abs(z - c) < p / 2 - 0.35; };
  const d0 = (x, z) => (z > zc ? Math.hypot(x, z - zc) : Math.abs(x)), stair = (z) => { const u = (((z - z0) % 27) + 27) % 27; return u > 12.5 && u < 14.5; };
  ctx.custom(152, (x, z) => { if (z < z0 || z > zc + RO + 0.5) return -Infinity; const d = d0(x, z); if (d < RI - 3 || d > RO + 0.5) return -Infinity; if (inGate(x, z)) return -Infinity; if (d < RI) return z < zc && stair(z) ? ((d - RI + 3) / 3) * row(0) : -Infinity; return d > RO - 1 ? 21.4 : d < RI + 0.4 && !(z < zc && stair(z)) ? y0 + 1 : level(d); });
  ctx.custom(152, (x, z) => { if (z < z0 || !inGate(x, z)) return -Infinity; const d = d0(x, z); return d < RI + 3 || d > RO - 0.6 ? -Infinity : level(d); }, 1);
  for (let z = z0 + 13.5; z < zc; z += 27) for (const s2 of both) { for (let k = 0; k < 8; k++) { const a = s2 * (RI - 3 + k * 0.375); box(B.travertine, Math.min(a, s2 * RI), Math.max(a, s2 * RI), 0, ((k + 1) * row(0)) / 9, z - 1, z + 1); } for (let k = 1; k < rows; k++) { const a = s2 * (RI + k * run); box(B.travertine, Math.min(a, a - s2 * 0.4), Math.max(a, a - s2 * 0.4), row(k - 1), row(k) - 0.26, z - 0.6, z + 0.6); } }
  // gallery round the top
  const gal = path(RO - 3.4); gal.forEach(([x, z], i) => { if (i % 1 === 0) ctx.column(x, HB, z, 4.4, 0.5, i % 4 ? 0 : 3); });
  for (let i = 0; i < N; i++) { const [a, b, c, d] = [gal[i], gal[i + 1], out[i + 1], out[i]], n = [a[0] - d[0], 0, a[1] - d[1]]; facing(B.fine, n, [a[0], HB + 4.4, a[1]], [b[0], HB + 4.4, b[1]], [b[0], HB + 5.1, b[1]], [a[0], HB + 5.1, a[1]]); facing(B.wood, [0, -1, 0], [a[0], HB + 4.42, a[1]], [b[0], HB + 4.42, b[1]], [c[0], HB + 4.42, c[1]], [d[0], HB + 4.42, d[1]]); const k = 1.012; facing(B.roof, [0, 1, 0], [a[0] + n[0] * 0.15, HB + 5, a[1] + n[2] * 0.15], [b[0] + n[0] * 0.15, HB + 5, b[1] + n[2] * 0.15], [c[0] * k, 21.7, c[1] > zc ? zc + (c[1] - zc) * k : c[1]], [d[0] * k, 21.7, d[1] > zc ? zc + (d[1] - zc) * k : d[1]]); }
  // the flat end: a two-storeyed front with three gates
  for (let i = 0; i < 7; i++) { const a = -RI + (i * 2 * RI) / 7, b = -RI + ((i + 1) * 2 * RI) / 7, open = i === 1 || i === 3 || i === 5; for (const [y, y1, op] of [[0, 9.2, open], [9.2, 17, false]]) bay(ctx, [a, z0], [b, z0], y, y1, [0, 0], { mat: 'travertine', depth: op ? 4 : 1.4, pilW: 1.1, archivolt: true, open: op, statue: !op && y ? 'magistrate' : undefined }); if (!open) ctx.solid(a, b, z0, z0 + 4, 17); }
  box(B.travertine, -RI, RI, 9.2, 17, z0 + 1.45, z0 + 4, { bottom: true }); box(B.travertine, -RI, RI, 16.6, 17.4, z0 - 0.7, z0 + 4.4, { bottom: true }); for (let i = 0; i < 7; i++) if (i % 2 === 0) { const a = -RI + (i * 2 * RI) / 7; box(B.travertine, a, a + (2 * RI) / 7, 0, 9.2, z0 + 1.45, z0 + 4); }
  for (const x of both) for (let y = 0; y < 1; y++) facing(B.ashlar, [0, 0, -1], [x * RI, 0, z0], [x * RO, 0, z0], [x * RO, HB, z0], [x * RI, y0 + 1, z0]);
  // the ground: raked sand, a starting line of stone and turning posts
  const z2 = z0 + 4; B.sand.quad([-RI, 0.06, zc], [RI, 0.06, zc], [RI, 0.06, z2], [-RI, 0.06, z2]); for (let i = 0; i < 24; i++) { const a = (Math.PI * i) / 24, b = (Math.PI * (i + 1)) / 24; facing(B.sand, [0, 1, 0], [0, 0.06, zc], [Math.cos(a) * RI, 0.06, zc + Math.sin(a) * RI], [Math.cos(b) * RI, 0.06, zc + Math.sin(b) * RI], [0, 0.06, zc + 0.01]); }
  for (const z of [z0 + 26, zc]) { box(B.fine, -20, 20, 0, 0.09, z - 0.35, z + 0.35); for (const x of [-9, 0, 9]) { box(B.fine, x - 0.45, x + 0.45, 0, 0.6, z - 0.45, z + 0.45); box(B.fine, x - 0.18, x + 0.18, 0.6, 1.9, z - 0.18, z + 0.18); box(B.gold, x - 0.14, x + 0.14, 1.9, 2.2, z - 0.14, z + 0.14); ctx.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 2); } }
}

// The four old temples in a row that face the back of Pompey's portico (Largo Argentina), looking east.
export function argentina(ctx, temple, tholos) {
  const at = (x, fn) => { ctx.push(x, 0); fn(); ctx.pop(); };
  at(41, () => temple(ctx, { w: 16, d: 28, podium: 2.4, colH: 8.6, cols: 6, peripteral: true, cult: { who: ['goddess'], h: 3, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }));
  at(16.5, () => { ctx.push(0, 1); tholos(ctx, { r: 9, podium: 2.4, colH: 9.4, w: 19, d: 19, cult: { who: ['goddess'], h: 3.6 } }); ctx.pop(); });
  at(-8, () => temple(ctx, { w: 16, d: 29, podium: 2.6, colH: 9, cols: 4, porch: 2, cult: { who: ['woman'], h: 3, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }));
  at(-36, () => temple(ctx, { w: 23, d: 35, podium: 2.4, colH: 10.6, cols: 6, porch: 2, text: 'LARIBVS PERMARINIS', cult: { who: ['castor', 'castor'], h: 3.4, order: 'columns', tint: 4, panel: 'pavon', floor: 'squares' } }));
  for (const x of [29, 4, -21.5]) ctx.plants.push(['cypress', ...ctx.toWorld(x, 0, 8), 0.7]);
}

// The Saepta, built for voting and by now a place to stroll, see shows and buy fine things: a square 300 m
// long between marble porticoes, that of the Argonauts on one side and that of Meleager on the other.
export function saepta(ctx, { w, d }) {
  const B = ctx.bufs, x = w / 2, z = d / 2;
  for (const s of both) stoa(ctx, s * (x - 11), 0, -s * Math.PI / 2, d - 20, { depth: 10, colH: 8.4, double: true, back: 'fresco', pitch: 5 });
  for (const s of both) stoa(ctx, 0, s * (z - 11), s > 0 ? Math.PI : 0, w - 24, { depth: 10, colH: 8.4, gap: 12, back: 'fresco', pitch: 5 });
  const cols = ['awningRed', 'awning'], R = (i) => { const v = Math.sin(i * 91.7) * 4371.3; return v - Math.floor(v); };
  for (let i = 0; i < 34; i++) { // stalls of dealers in furniture, bronzes and glass
    const sx = (i & 1 ? 1 : -1) * (14 + R(i) * 14), sz = -z + 34 + (i / 34) * (d - 68), a = R(i + 50) < 0.5 ? 0 : Math.PI / 2; ctx.push(sx, sz, a);
    for (const u of both) for (const v of both) box(B.wood, u * 1.9 - 0.05, u * 1.9 + 0.05, 0, v > 0 ? 2.3 : 2.8, v * 1.3 - 0.05, v * 1.3 + 0.05); facing(B[cols[i % 2]], [0, 1, 0], [-2.2, 2.25, 1.6], [2.2, 2.25, 1.6], [2.2, 2.85, -1.5], [-2.2, 2.85, -1.5]); facing(B[cols[i % 2]], [0, -1, 0], [-2.2, 2.23, 1.6], [2.2, 2.23, 1.6], [2.2, 2.83, -1.5], [-2.2, 2.83, -1.5]);
    box(B.wood, -1.8, 1.8, 0.8, 0.9, 0.2, 1.1, { bottom: true }); for (const u of both) box(B.wood, u * 1.6 - 0.05, u * 1.6 + 0.05, 0, 0.8, 0.3, 1); for (let k = 0; k < 5; k++) { const u = -1.5 + k * 0.72; box(B[['cast', 'fine', 'roof', 'cast', 'wood'][(k + i) % 5]], u - 0.14, u + 0.14, 0.9, 1.15 + R(i * 9 + k) * 0.3, 0.5, 0.8); } ctx.solid(-1.9, 1.9, 0.2, 1.1, 1.1); ctx.pop();
  }
  for (let i = 0; i < 9; i++) { const sz = -z + 30 + i * ((d - 60) / 8); if (i % 2) for (const s of both) ctx.plants.push(['oak', ...ctx.toWorld(s * 5.5, 0, sz), 0.9]); else { box(B.fine, -1.1, 1.1, 0, 1.8, sz - 1.1, sz + 1.1); statue({ fine: B.cast, bronze: B.cast, gold: B.gold }, 0, 1.8, sz, 2.8, 0, ['mercury', 'hercules', 'castor', 'apollo', 'general'][i / 2]); ctx.solid(-1.1, 1.1, sz - 1.1, sz + 1.1, 2); } }
}

// A temple, or two side by side, in a square closed by porticoes (the Hadrianeum; the Portico of Octavia).
export function precinct(ctx, { w, d, temples, colH = 8, tint = 0, depth = 7, gap = 10, double = false }, temple) {
  const x = w / 2 - depth - 0.8, z = d / 2 - depth - 0.8;
  for (const s of both) stoa(ctx, s * x, 0, -s * Math.PI / 2, d - 1.6, { depth, colH, tint, double, back: 'giallo' });
  stoa(ctx, 0, -z, 0, 2 * x - 1.4, { depth, colH, tint, back: 'giallo' }); stoa(ctx, 0, z, Math.PI, 2 * x - 1.4, { depth, colH, tint, gap, back: 'giallo' });
  for (const t of temples) { ctx.push(t.x ?? 0, t.z ?? 0); temple(ctx, t); ctx.pop(); }
}
