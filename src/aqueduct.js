import { box, gable, limb } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { frieze } from './cella.js';

// The branch of the Aqua Claudia that Nero carried over the Caelian on arches (arcus Caelimontani) and
// Domitian took on across the valley to the Palatine. It passes over the older arch of Dolabella and
// Silanus. The line follows what is left of the piers; heights, the second tier across the valley and
// the tank at the end are restored.

const PITCH = 10.4, SPAN = 7.7, T = 1.25, CH = 2.3; // pier to pier, opening, half the thickness, height of the channel
const both = [-1, 1];

export function aqueduct(ctx, { route, y0, y1, mat = 'brick', dolabella: at = 2, tank = true }) {
  const B = ctx.bufs, ter = ctx.terrain;
  const lens = route.slice(1).map((b, i) => Math.hypot(b[0] - route[i][0], b[1] - route[i][1])), total = lens.reduce((a, b) => a + b);
  let run = 0;
  route.slice(1).forEach((b, i) => {
    const a = route[i], L = lens[i], n = Math.max(1, Math.round(L / PITCH)), p = L / n, s0 = run;
    ctx.push(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    // the water falls gently; within a stretch the arches are level
    const top = y0 + ((y1 - y0) * (s0 + L / 2)) / total, F = frame([0, T], [L, T], 0, [0, 0]), G = frame([0, -T], [L, -T], 0, [0, 0]);
    const floor = top - CH, crown = floor - 0.9, spring = crown - SPAN / 2, ground = (u) => { const w = ctx.toWorld(u, 0, 0); return ter.h(w[0], w[2]); };
    const arcade = (v0, vs, vt, lows) => { // a row of arches springing at vs, solid up to vt
      const ops = Array.from({ length: n }, (_, k) => ({ u0: k * p + (p - SPAN) / 2, u1: k * p + (p + SPAN) / 2, v0, v1: vs, rise: SPAN / 2 })).filter((_, k) => !lows?.has(k));
      for (const H of [F, G]) {
        panel(B[mat], H, 0, L, v0, vt, ops);
        for (const o of ops) for (const [c, d] of [[o.u0 - 0.5, o.u0 + 0.12], [o.u1 - 0.12, o.u1 + 0.5]]) fbox(B.travertine, H, c, d, vs - 0.4, vs, 0, 0.14);
      }
      for (const o of ops) reveal(B[mat], F, o, 0, -2 * T);
    };
    arcade(spring - 0.5, spring, floor);
    // channel: two mouldings and a stone lid
    for (const H of [F, G]) { panel(B[mat], H, 0, L, floor, top - 0.25, []); fbox(B.travertine, H, 0, L, floor - 0.1, floor + 0.28, 0, 0.26); fbox(B.travertine, H, 0, L, top - 0.45, top - 0.25, 0, 0.16); }
    box(B.travertine, 0, L, top - 0.25, top, -T - 0.24, T + 0.24, { bottom: true });
    // where the ground lies far below, a second tier of arches ties the piers together
    const low = crown - 15.5, deep = new Set();
    for (let k = 0; k < n; k++) if (Math.min(ground(k * p), ground((k + 1) * p)) > low - SPAN / 2 - 2.6) deep.add(k);
    if (deep.size < n) {
      const ops = Array.from({ length: n }, (_, k) => k).filter((k) => !deep.has(k));
      for (const k of ops) {
        const o = { u0: k * p + (p - SPAN) / 2, u1: k * p + (p + SPAN) / 2, v0: low - SPAN / 2 - 0.5, v1: low - SPAN / 2, rise: SPAN / 2 };
        for (const H of [F, G]) { panel(B[mat], H, k * p, (k + 1) * p, o.v0, low + 1.3, [o]); fbox(B.travertine, H, k * p, (k + 1) * p, low + 1.3, low + 1.55, -0.1, 0.2); for (const [c, d] of [[o.u0 - 0.5, o.u0 + 0.12], [o.u1 - 0.12, o.u1 + 0.5]]) fbox(B.travertine, H, c, d, o.v1 - 0.4, o.v1, 0, 0.14); }
        reveal(B[mat], F, o, 0, -2 * T);
        box(B.travertine, k * p, (k + 1) * p, low + 1.3, low + 1.55, -T, T);
      }
    }
    // the piers, a little stouter below; the first and last of a stretch are shared with its neighbour
    for (let k = 0; k <= n; k++) {
      const u = k * p, g = ground(u), end = k === 0 || k === n, h = (p - SPAN) / 2 + (end ? 0.35 : 0), t = T + (end ? 0.35 : 0);
      if (k === n && i < route.length - 2) continue;
      box(B[mat], u - h, u + h, g - 3, end ? floor : spring - 0.3, -t, t);
      box(B.travertine, u - h - 0.25, u + h + 0.25, g - 3, g + 1.1, -t - 0.25, t + 0.25);
      ctx.solid(u - h - 0.25, u + h + 0.25, -t - 0.25, t + 0.25, top);
    }
    if (i === at) dolabella(p, ground(p * 1.5), spring);
    if (tank && i === route.length - 2) castellum(L, ground(L + 3), top);
    ctx.pop();
    run += L;
  });

  // The Arch of Dolabella and Silanus, consuls in AD 10: one travertine arch, with the aqueduct set on top of it.
  function dolabella(p, g, spring) {
    const u0 = p, u1 = 2 * p, D = 2.1, top = Math.min(g + 9.4, spring - 0.4), o = { u0: 1.5 * p - 2.2, u1: 1.5 * p + 2.2, v0: g - 0.2, v1: g + 4.3, rise: 2.2 };
    for (const [H, s] of [[frame([0, D], [9, D], 0, [0, 0]), 1], [frame([0, -D], [9, -D], 0, [0, 0]), -1]]) {
      panel(B.travertine, H, u0, u1, g - 2, top, [{ ...o, v0: g - 2 }]);
      for (const [a, b] of [[u0, o.u0], [o.u1, u1]]) fbox(B.travertine, H, a, b, o.v1 - 0.35, o.v1, 0, 0.18);
      fbox(B.travertine, H, u0, u1, g + 7.1, g + 7.45, 0, 0.3); fbox(B.travertine, H, u0 - 0.2, u1 + 0.2, top - 0.35, top, 0, 0.35);
      ctx.push(1.5 * p, 0, s < 0 ? Math.PI : 0); frieze(ctx, 'P DOLABELLA C IVNIVS SILANVS COS EX S C', D + 0.02, g + 7.55, g + 8.6, p - 0.8); ctx.pop();
    }
    reveal(B.travertine, frame([0, D], [9, D], 0, [0, 0]), o, 0, -2 * D);
    box(B.travertine, u0, u0 + 0.02, g - 2, top, -D, D); box(B.travertine, u1 - 0.02, u1, g - 2, top, -D, D);
    B.travertine.quad([u0, top, D], [u1, top, D], [u1, top, -D], [u0, top, -D]);
    ctx.solid(u0, o.u0, -D, D, top); ctx.solid(o.u1, u1, -D, D, top);
  }

  // The tank on the Palatine from which the water was shared out through lead pipes.
  function castellum(L, g, top) {
    const x0 = L - 0.5, x1 = L + 9, h = 5.5;
    box(B[mat], x0, x1, g - 6, top + 1.4, -h, h, { top: false }); gable(B.roof, B[mat], x0, x1, top + 1.4, -h, h, { rise: 1.8, over: 0.5 });
    for (const y of [g + 0.6, top - 3, top + 1]) { box(B.travertine, x0 - 0.15, x1 + 0.15, y, y + 0.35, -h - 0.15, h + 0.15); }
    for (const s of both) for (const x of [x0 + 2.4, x0 + 4.75, x0 + 7.1]) box(B[mat], x - 0.4, x + 0.4, g - 6, top - 3, s * h - 0.35, s * h + 0.35);
    B.door.quad([x1 + 0.03, g, 0.8], [x1 + 0.03, g, -0.8], [x1 + 0.03, g + 2.6, -0.8], [x1 + 0.03, g + 2.6, 0.8]);
    for (const z of [-3.2, -2.6, 2.6, 3.2]) limb(B.cast, [x1 + 0.25, g - 1, z], [x1 + 0.25, top - 2.6, z], 0.13);
    ctx.solid(x0, x1, -h, h, top + 1.4);
  }
}
