import * as THREE from 'three';
import { box, limb, statue } from './geobuf.js';
import { frame, fbox, bayRun } from './facade.js';
import { frieze } from './cella.js';
import { facing } from './vestals.js';
import { stoa } from './tiber.js';

// Hadrian's Pantheon. The building still stands, so its sizes are known: a round room 43.3 m wide and as
// high, a wall 6 m thick with seven deep niches, a dome of five rows of 28 coffers round an opening 8.9 m
// across, and a porch of sixteen granite columns 14.15 m tall. The marble of the attic, the statues, the
// eagle in the gable and the gilded bronze tiles are restored; so is the colonnaded square in front.
//
// The middle of the round room is the origin and the porch looks along +z.

const R = 21.65, OUT = 27.9, Y = 1.3, Y1 = Y + 13.1, YS = Y + 21.65, EYE = 4.45, TAU = Math.PI * 2; // room, outer wall, floor, first cornice, foot of the dome, opening
const NW = 0.206, DEEP = 4.3, NH = Y + 10.75;                                 // half angle, depth and height of a niche
const DW = 3.1, DH = 11.6, ZB = 34, ZF = 49.3, HX = 17.1, CH = 14.15, both = [-1, 1]; // doorway; wall behind the porch, its front columns, half its width
const at = (r, f) => [Math.sin(f) * r, Math.cos(f) * r];                       // f = 0 at the door

// A surface of revolution through `pts` [r, y], seen from inside or outside, between two angles.
export function turn(buf, pts, { n = 64, f0 = 0, f1 = TAU, inside = false, x = 0, z = 0 } = {}) {
  let v = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], l = Math.hypot(r1 - r0, y1 - y0), rm = Math.max(r0, r1);
    for (let i = 0; i < n; i++) {
      const a = f0 + ((f1 - f0) * i) / n, b = f0 + ((f1 - f0) * (i + 1)) / n, P = (r, y, f) => [x + Math.sin(f) * r, y, z + Math.cos(f) * r], u0 = (a * rm) / buf.tu, u1 = (b * rm) / buf.tu, v0 = v / buf.tv, v1 = (v + l) / buf.tv;
      const A = P(r0, y0, a), D = P(r0, y0, b), E = P(r1, y1, b), G = P(r1, y1, a);
      if (inside) buf.quadUV(D, A, G, E, [u1, v0], [u0, v0], [u0, v1], [u1, v1]); else buf.quadUV(A, D, E, G, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    }
    v += l;
  }
}

export function pantheon(ctx) {
  const B = ctx.bufs, GOLD = { fine: B.gold, bronze: B.gold, gold: B.gold }, inn = (buf, f, a, b, c, d) => facing(buf, [-Math.sin(f), 0, -Math.cos(f)], a, b, c, d);
  shell(); dome(); room(); floor(); block(); porch(); square(); neptune();

  function shell() {
    const fd = Math.asin((HX - 0.5) / OUT), o = { n: 80, f0: fd, f1: TAU - fd };
    turn(B.travertine, [[OUT + 0.4, -2], [OUT + 0.4, 1.2], [OUT, 1.5]], o); turn(B.ashlar, [[OUT, 1.5], [OUT, 13.2]], o); turn(B.stucco, [[OUT, 13.2], [OUT, 30.4]], { ...o, f0: 0, f1: TAU });
    for (const y of [13.2, 22.3, 30.4]) turn(B.travertine, [[OUT, y - 0.9], [OUT + 0.2, y - 0.7], [OUT + 0.25, y - 0.35], [OUT + 1, y - 0.2], [OUT + 1.05, y], [OUT, y + 0.05]], { n: 80 });
    // relieving arches of tile showing in the upper wall
    for (let i = 0; i < 16; i++) { const f = ((i + 0.5) / 16) * TAU; if (Math.cos(f) > 0.75) continue; ctx.push(...at(OUT + 0.03, f), f); for (const y of [15.6, 24.4]) for (let k = 0; k < 10; k++) { const p = (r, j) => { const t = (Math.PI * j) / 10; return [Math.cos(t) * r, y + Math.sin(t) * r, 0]; }; B.brick.quad(p(2.6, k), p(3.3, k), p(3.3, k + 1), p(2.6, k + 1)); } ctx.pop(); }
    // stepped rings, then the smooth cap of gilded tiles round the opening
    const st = [[OUT - 0.2, 30.4]]; let r = OUT - 1.1, y = 31.6; st.push([OUT - 0.2, 30.45]);
    for (let k = 0; k < 7; k++) { st.push([r, k ? y - 1.05 : 30.45], [r, y]); r -= 1.42 + k * 0.05; y += 1.05; }
    const top = Y + 43.3 + 1.2, last = st.at(-1), cap = [last]; for (let k = 1; k <= 12; k++) { const t = k / 12; cap.push([last[0] + (EYE + 0.7 - last[0]) * t, last[1] + (top - last[1]) * Math.sin((t * Math.PI) / 2) ** 0.92]); }
    turn(B.bronze, st, { n: 80 }); turn(B.bronze, cap, { n: 80 });
    turn(B.gold, [[EYE + 0.75, top - 0.1], [EYE + 0.75, top + 0.35], [EYE, top + 0.35]], { n: 48 }); turn(B.cast, [[EYE, Y + 43.3 - 0.75], [EYE, top + 0.35]], { n: 48, inside: true });
  }

  function dome() {
    const S = B.inner, p = (r, a, f) => { const [x, z] = at(Math.cos(a) * r, f); return [x, YS + Math.sin(a) * r, z]; }, rad = Math.PI / 180, W = TAU / 28;
    const E = [3.5, 18.5, 32, 43.6, 53.4, 61.5].map((v) => v * rad), end = Math.acos(EYE / R);
    turn(S, [0, 1.75, 3.5].map((v) => [Math.cos(v * rad) * R, YS + Math.sin(v * rad) * R]), { n: 56, inside: true });
    turn(S, [61.5, 66, 70, 74, end / rad].map((v) => [Math.cos(v * rad) * R, YS + Math.sin(v * rad) * R]), { n: 56, inside: true });
    for (let i = 0; i < 28; i++) for (let k = 0; k < 5; k++) {
      const f = (i + 0.5) * W, dn = -Math.sin((E[k] + E[k + 1]) / 2), dh = Math.cos((E[k] + E[k + 1]) / 2), d = [-Math.sin(f) * dh, dn, -Math.cos(f) * dh];
      // nested frames, each set back; the steps are cut deeper below than above, to be seen from the floor
      let c = [E[k], E[k + 1], f - W / 2, f + W / 2, R];
      const quad = (e) => [p(e[4], e[0], e[2]), p(e[4], e[0], e[3]), p(e[4], e[1], e[3]), p(e[4], e[1], e[2])];
      const h = E[k + 1] - E[k];
      for (const [m, lo, hi] of [[0.13, 0.12, 0.12], [0.085, 0.1, 0.06], [0.085, 0.1, 0.06]]) {
        const n = [c[0] + h * lo, c[1] - h * hi, c[2] + W * m, c[3] - W * m, c[4]], o = quad(c), q = quad(n), b = [...n.slice(0, 4), n[4] + 0.34], z = quad(b);
        for (let j = 0; j < 4; j++) { const l = (j + 1) % 4; facing(S, d, o[j], o[l], q[l], q[j]); const mid = [0, 1, 2].map((t) => (q[0][t] + q[2][t]) / 2 - (q[j][t] + q[l][t]) / 2); facing(S, mid, q[j], q[l], z[l], z[j]); }
        c = b;
      }
      facing(S, d, ...quad(c));
      const m = p(c[4] - 0.12, (c[0] + c[1]) / 2, f), s = 0.42 * (1 - k * 0.12), U = [Math.cos(f), 0, -Math.sin(f)], V = [Math.sin(f) * dn, dh, Math.cos(f) * dn]; // a gilded rosette
      for (let j = 0; j < 8; j++) { const t = (j / 8) * TAU, g = ((j + 0.5) / 8) * TAU, e = ((j + 1) / 8) * TAU, X = (a, w) => m.map((v, i2) => v + (U[i2] * Math.cos(a) + V[i2] * Math.sin(a)) * s * w); facing(B.gold, d, m, X(t, 0.55), X(g, 1), X(e, 0.55)); }
    }
  }

  function room() {
    const arch = new Set([0, 4]), RA = R * Math.sin(NW), YA = Y + 11.3; // the door and the apse opposite rise in arches through the cornice
    const mid = (i) => (i * Math.PI) / 4, wall = (buf, r, f0, f1, y0, y1, n = 6) => turn(buf, [[r, y0], [r, y1]], { n, f0, f1, inside: true });
    const ledge = (f0, f1, list, n) => { for (const [y, h, d] of list) { turn(B.inner, [[R, y], [R - d, y], [R - d, y + h], [R, y + h]], { n, f0, f1, inside: true }); } };
    const ENT = [[Y + 10.75, 0.5, 0.18], [Y + 11.25, 0.42, 0.26], [Y + 11.67, 0.75, 0.16], [Y + 12.42, 0.3, 0.55], [Y + 12.72, 0.38, 0.85]];
    for (let i = 0; i < 8; i++) {
      const c = mid(i), f0 = c + NW, f1 = c + Math.PI / 4 - NW;
      // wall between two niches
      wall(B.inner, R, f0, f1, Y, Y + 10.75); wall(B.pavon, R - 0.04, f0 + 0.03, f1 - 0.03, Y + 0.8, Y + 1.9); wall(B.giallo, R - 0.04, f0 + 0.03, f1 - 0.03, Y + 2.2, Y + 9.6); ledge(f0, f1, [[Y, 0.5, 0.18], [Y + 1.95, 0.2, 0.16], [Y + 9.7, 0.18, 0.12]], 5);
      wall(B.porfido, R - 0.06, f0 + 0.05, f1 - 0.05, Y + 7.9, Y + 9.3, 5);
      ledge(f0, f1, ENT, 6); wall(B.porfido, R - 0.18, f0, f1, Y + 11.75, Y + 12.35);
      for (const f of [f0 + 0.022, f1 - 0.022]) { ctx.push(...at(R, f), f); box(B.giallo, -0.45, 0.45, Y + 0.5, Y + 9.6, -0.22, 0); box(B.inner, -0.52, 0.52, Y, Y + 0.5, -0.32, 0); box(B.inner, -0.55, 0.55, Y + 9.6, Y + 10.75, -0.34, 0, { bottom: true }); ctx.pop(); }
      aedicula((f0 + f1) / 2, i);
      if (arch.has(i)) big(i, c); else niche(i, c);
      // attic: blind windows between thin porphyry pilasters
      const as = arch.has(i) ? [] : [c]; as.push(c + Math.PI / 8, c + Math.PI / 4 - NW * 0.98 + 0.03 - 0.06);
      if (!arch.has(i)) wall(B.inner, R, c - NW, c + NW, Y1, YS); wall(B.inner, R, f0, f1, Y1, YS);
      for (const f of [c - NW * 0.55, c + NW * 0.55, c + Math.PI / 8 - 0.085, c + Math.PI / 8 + 0.085]) {
        if (arch.has(i) && Math.abs(f - c) < NW) continue;
        ctx.push(...at(R - 0.02, f), f + Math.PI); const w = 0.95, y = Y1 + 1.5; box(B.inner, -w - 0.3, w + 0.3, y - 0.3, y + 4.4, -0.05, 0.12); box(B.verde, -w, w, y, y + 3.6, 0.1, 0.16); box(B.inner, -w - 0.5, w + 0.5, y + 4, y + 4.25, 0, 0.42, { bottom: true }); B.inner.tri([-w - 0.5, y + 4.25, 0.4], [w + 0.5, y + 4.25, 0.4], [0, y + 5.1, 0.4]); ctx.pop();
        for (const s of both) { const g = f + s * 0.079; ctx.push(...at(R, g), g); box(B.porfido, -0.2, 0.2, Y1 + 0.5, YS - 1.2, -0.12, 0); box(B.inner, -0.26, 0.26, YS - 1.2, YS - 0.75, -0.18, 0, { bottom: true }); ctx.pop(); }
      }
    }
    turn(B.inner, [[R, YS - 0.75], [R - 0.15, YS - 0.7], [R - 0.2, YS - 0.35], [R - 0.65, YS - 0.2], [R - 0.7, YS], [R, YS + 0.02]], { n: 96, inside: true });

    // an arch in the curved wall, with a half dome (the apse) or a barrel vault (the way in) behind it
    function big(i, c) {
      const n = 14, h = (f) => YA + Math.sqrt(Math.max(0, RA * RA - (R * Math.sin(f)) ** 2));
      for (let k = 0; k < n; k++) { const a = -NW + (2 * NW * k) / n, b = -NW + (2 * NW * (k + 1)) / n, P = (f, y, r = R) => { const [x, z] = at(r, c + f); return [x, y, z]; }; inn(B.inner, c, P(a, h(a)), P(b, h(b)), P(b, YS), P(a, YS));
        const k2 = 1.12, g = (f) => [f * k2, YA + Math.sqrt(Math.max(0, (RA * k2) ** 2 - (R * Math.sin(f * k2)) ** 2))]; const [a2, ya] = g(a), [b2, yb] = g(b); inn(B.inner, c, P(a, h(a), R - 0.2), P(b, h(b), R - 0.2), P(b2, yb, R - 0.2), P(a2, ya, R - 0.2)); }
      ctx.push(0, 0, c);
      const z0 = R * Math.cos(NW), S = B.shadePlaster;
      if (i === 4) {
        for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + (Math.PI * k) / 16, b = a + Math.PI / 16, P = (t, y, r = RA) => [Math.sin(t) * r, y, z0 + Math.cos(t) * r], d = [-Math.sin(a), 0, -Math.cos(a)];
          facing(B.inner, d, P(a, Y), P(b, Y), P(b, Y + 1), P(a, Y + 1)); facing(B.pavon, d, P(a, Y + 1), P(b, Y + 1), P(b, Y + 9.4), P(a, Y + 9.4)); facing(B.inner, d, P(a, Y + 9.4), P(b, Y + 9.4), P(b, YA), P(a, YA));
          for (let j = 0; j < 8; j++) { const u = (j / 8) * Math.PI / 2, v = ((j + 1) / 8) * Math.PI / 2; facing(S, [d[0] * Math.cos(u), -Math.sin(v), d[2] * Math.cos(u)], P(a, YA + Math.sin(u) * RA, Math.cos(u) * RA), P(b, YA + Math.sin(u) * RA, Math.cos(u) * RA), P(b, YA + Math.sin(v) * RA, Math.cos(v) * RA), P(a, YA + Math.sin(v) * RA, Math.cos(v) * RA)); } }
        B.squares.quad([-RA, Y + 0.05, z0 + RA], [RA, Y + 0.05, z0 + RA], [RA, Y + 0.05, z0 - 0.4], [-RA, Y + 0.05, z0 - 0.4]);
        for (const s of both) { ctx.column(s * (RA + 0.75), Y, z0 - 1.15, 10.75, 1.12, 4, true); box(B.inner, s * (RA + 0.75) - 0.75, s * (RA + 0.75) + 0.75, Y + 10.75, Y1, z0 - 1.9, z0 + 0.1, { bottom: true }); }
        plinth(0, z0 + 1.6, 1.5, 1.7); statue(GOLD, 0, Y + 1.7, z0 + 1.6, 5.4, Math.PI, 'jove');
      } else {
        for (const s of both) facing(B.inner, [-s, 0, 0], [s * RA, Y, z0 - 0.1], [s * RA, Y, ZB - 2], [s * RA, YA, ZB - 2], [s * RA, YA, z0 - 0.1]);
        for (let k = 0; k < 14; k++) { const a = (Math.PI * k) / 14, b = (Math.PI * (k + 1)) / 14, P = (t, z) => [Math.cos(t) * RA, YA + Math.sin(t) * RA, z]; facing(S, [-Math.cos(a), -1, 0], P(a, z0 - 0.1), P(b, z0 - 0.1), P(b, ZB - 2), P(a, ZB - 2)); }
        B.inner.quad([-RA, Y + 0.05, ZB + 0.1], [RA, Y + 0.05, ZB + 0.1], [RA, Y + 0.05, z0 - 0.6], [-RA, Y + 0.05, z0 - 0.6]);
      }
      ctx.pop();
    }

    // three round and three four-sided niches behind pairs of columns
    function niche(i, c) {
      ctx.push(0, 0, c);
      const z0 = R * Math.cos(NW), w = R * Math.sin(NW), round = i === 2 || i === 6, S = B.shadePlaster, zb = z0 + DEEP;
      const line = round ? Array.from({ length: 13 }, (_, k) => { const t = -Math.PI / 2 + (Math.PI * k) / 12; return [Math.sin(t) * w, z0 + Math.cos(t) * DEEP]; }) : [[-w, z0], [-w * 0.92, zb], [w * 0.92, zb], [w, z0]];
      for (let k = 0; k < line.length - 1; k++) { const [a, b] = [line[k], line[k + 1]], d = [-(a[0] + b[0]) / 2, 0, z0 - (a[1] + b[1]) / 2 - 0.01]; for (const [buf, y0, y1] of [[B.inner, Y, Y + 1], [i % 4 === 1 ? B.giallo : B.pavon, Y + 1, Y + 8.6], [B.inner, Y + 8.6, NH]]) facing(buf, d, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
        facing(S, [0, -1, 0], [a[0], NH, a[1]], [b[0], NH, b[1]], [b[0], NH, z0 - 0.5], [a[0], NH, z0 - 0.5]); facing(B.squares, [0, 1, 0], [a[0], Y + 0.05, a[1]], [b[0], Y + 0.05, b[1]], [b[0], Y + 0.05, z0 - 0.4], [a[0], Y + 0.05, z0 - 0.4]); }
      ctx.pop();
      const f0 = c - NW, f1 = c + NW; ledge(f0, f1, ENT, 6); turn(B.porfido, [[R - 0.18, Y + 11.75], [R - 0.18, Y + 12.35]], { n: 6, f0, f1, inside: true }); facing(B.inner, [0, -1, 0], ...[[f0, R - 0.6], [f1, R - 0.6], [f1, R + 0.6], [f0, R + 0.6]].map(([f, r]) => { const [x, z] = at(r, f); return [x, NH, z]; }));
      ctx.push(0, 0, c);
      for (const s of both) ctx.column(s * w * 0.36, Y, z0 + 0.35, 10.75, 1.1, [8, 7][i % 2], true);
      plinth(0, zb - 1.5, 0.8, 1.5); statue(B, 0, Y + 1.5, zb - 1.5, 3.2, Math.PI, ['', 'apollo', 'venus', 'mercury', '', 'pallas', 'general', 'hercules'][i]);
      for (const s of both) if (!round) { plinth(s * w * 0.68, zb - 1.2, 0.5, 1.2); statue(B, s * w * 0.68, Y + 1.2, zb - 1.2, 2.2, Math.PI, s < 0 ? 'woman' : 'magistrate'); }
      ctx.pop();
    }
    function plinth(x, z, h, y) { box(B.inner, x - h, x + h, Y, Y + y, z - h, z + h); box(B.giallo, x - h * 0.8, x + h * 0.8, Y + 0.3, Y + y - 0.3, z - h - 0.02, z + h * 0.5); ctx.solid(x - h, x + h, z - h, z + h, Y + y + 2); }

    // a small shrine against the wall: two columns under a gable, pointed and rounded by turns
    function aedicula(f, i) {
      ctx.push(...at(R - 0.02, f), f + Math.PI);
      const w = 1.75, d = 1.25, y = Y + 1.55, t = y + 4.9;
      box(B.inner, -w - 0.5, w + 0.5, Y, y, 0, d + 0.5); box(B.pavon, -w + 0.4, w - 0.4, Y + 0.35, y - 0.3, d + 0.4, d + 0.53);
      for (const s of both) { ctx.column(s * w, y, d, 4.9, 0.52, [8, 2, 6, 8][i % 4], true); box(B.giallo, s * w - 0.25, s * w + 0.25, y, t, 0, 0.15); }
      box(B.inner, -1.1, 1.1, y + 0.4, y + 4, -0.02, 0.1); box(B.verde, -0.95, 0.95, y + 0.5, y + 3.9, 0, 0.14);
      box(B.inner, -w - 0.35, w + 0.35, t, t + 0.75, 0, d + 0.35, { bottom: true }); box(B.inner, -w - 0.55, w + 0.55, t + 0.75, t + 0.95, 0, d + 0.6, { bottom: true });
      const g = t + 0.95, wz = w + 0.55, top = i % 2 ? (u) => 1.15 * Math.sqrt(1 - Math.min(1, (u / (wz * 1.12)) ** 2)) - 0.5 * 0 : (u) => 1.25 * (1 - Math.abs(u) / wz), N = 10;
      for (let k = 0; k < N; k++) { const a = -wz + (2 * wz * k) / N, b = -wz + (2 * wz * (k + 1)) / N, ya = g + Math.max(0.02, top(a)), yb = g + Math.max(0.02, top(b)); facing(B.inner, [0, 0, 1], [a, g, d + 0.3], [b, g, d + 0.3], [b, yb, d + 0.3], [a, ya, d + 0.3]); for (const [z, h0, h1] of [[d + 0.6, 0, 0.22]]) facing(B.inner, [0, 0, 1], [a, ya + h0, z], [b, yb + h0, z], [b, yb + h1, z], [a, ya + h1, z]); facing(B.inner, [0, 1, 0], [a, ya + 0.22, 0], [b, yb + 0.22, 0], [b, yb + 0.22, d + 0.6], [a, ya + 0.22, d + 0.6]); facing(B.inner, [0, -1, 0], [a, ya, d + 0.3], [b, yb, d + 0.3], [b, yb, d + 0.6], [a, ya, d + 0.6]); }
      statue(i % 3 ? B : { fine: B.cast, bronze: B.cast, gold: B.gold }, 0, y, 0.75, 2.5, 0, ['castor', 'woman', 'priest', 'magistrate', 'minerva', 'caryatid', 'general', 'apollo'][i]);
      ctx.solid(-w - 0.5, w + 0.5, -0.4, d + 0.5, y + 6); ctx.pop();
    }
  }

  // The floor: a chequer of squares and of roundels set in squares, in porphyry, granite and yellow marble.
  function floor() {
    const p = 3.06, n = 7; turn(B.inner, [[R + 0.3, Y + 0.03], [0, Y + 0.03]], { n: 64 });
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = i * p, z = j * p; if (Math.hypot(Math.abs(x) + 1.35, Math.abs(z) + 1.35) > R - 0.7) continue;
      const h = 1.32, k = (i + j) & 1, sq = (buf, s, y) => buf.quad([x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s], [x - s, y, z - s]);
      sq(k ? B.giallo : B.pavon, h, Y + 0.045);
      if (k) turn(((i - j) >> 1) & 1 ? B.porfido : B.peperino, [[1.16, Y + 0.06], [0, Y + 0.06]], { n: 20, x, z }); else sq(((i + j) >> 1) & 1 ? B.porfido : B.inner, 0.8, Y + 0.06);
    }
    // wall and niches as one solid; the room itself is a floor
    const inNiche = (d, f) => { const g = Math.abs(((f + Math.PI / 8 + TAU) % (Math.PI / 4)) - Math.PI / 8); return g < NW - 0.02 && d < R + DEEP - 0.6; };
    ctx.custom(OUT + 0.4, (x, z) => { const d = Math.hypot(x, z); if (d > OUT + 0.4) return -Infinity; if (z > 0 && Math.abs(x) < DW) return Y; if (d < R || inNiche(d, Math.atan2(x, z))) return Y; return d > R + 4 && z > 0 && Math.abs(x) < HX ? 30 : 31; });
  }

  // The block that joins the round room to the porch: the bronze doors, and a colossal statue on either side.
  function block() {
    const F = frame([-HX, ZB], [HX, ZB], 0, [0, 0]), top = 30.4, c = HX, o = 9.6;
    const P = (a, b, y0, y1, z = ZB, buf = B.ashlar) => buf.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]);
    const N = 2.35; // half width of the statue niches
    P(-HX, -o - N, 0, 17); P(-o + N, -DW, 0, 17); P(DW, o - N, 0, 17); P(o + N, HX, 0, 17); P(-DW, DW, Y + DH, 17); P(-HX, HX, 17, top, ZB, B.stucco);
    for (const s of both) {
      ctx.push(s * o, ZB); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (Math.PI * k) / 10, b = a + Math.PI / 10, p = (t, y, r = N) => [Math.sin(t) * r, y, -Math.cos(t) * r], d = [-Math.sin(a + 0.15), 0, Math.cos(a + 0.15)], h = Y + 9.4;
        facing(B.pavon, d, p(a, Y), p(b, Y), p(b, h), p(a, h)); for (let j = 0; j < 5; j++) { const u = (j / 5) * Math.PI / 2, v = ((j + 1) / 5) * Math.PI / 2; facing(B.shadePlaster, [d[0], -Math.sin(v), d[2]], p(a, h + Math.sin(u) * N, Math.cos(u) * N), p(b, h + Math.sin(u) * N, Math.cos(u) * N), p(b, h + Math.sin(v) * N, Math.cos(v) * N), p(a, h + Math.sin(v) * N, Math.cos(v) * N)); }
        const x0 = Math.sin(a) * N, x1 = Math.sin(b) * N, y0 = h + Math.cos(a) * N, y1 = h + Math.cos(b) * N; B.ashlar.quad([x0, y0, 0], [x1, y1, 0], [x1, 17, 0], [x0, 17, 0]); }
      box(B.fine, -1.35, 1.35, Y, Y + 2, -1.9, 0.2); statue(B, 0, Y + 2, -0.75, 5.4, 0, s < 0 ? 'general' : 'magistrate'); ctx.pop(); ctx.solid(s * o - 1.35, s * o + 1.35, ZB - 1.9, ZB + 0.2, Y + 4);
      const e = s * HX; facing(B.ashlar, [s, 0, 0], [e, 0, 20], [e, 0, ZB], [e, 13.2, ZB], [e, 13.2, 20]); facing(B.stucco, [s, 0, 0], [e, 13.2, 20], [e, 13.2, ZB], [e, top, ZB], [e, top, 20]);
      for (const y of [13.2, 22.3, top]) box(B.travertine, s < 0 ? e - 0.9 : e, s < 0 ? e : e + 0.9, y - 0.5, y, 20, ZB + 0.3, { bottom: true });
      ctx.solid(Math.min(s * DW, e), Math.max(s * DW, e), 24, ZB, top);
      for (const u of [DW + 1.35, HX - 0.75]) { box(B.fine, s * u - 0.7, s * u + 0.7, Y, Y + 0.8, ZB, ZB + 0.45); box(B.fine, s * u - 0.6, s * u + 0.6, Y + 0.8, Y + CH - 1.5, ZB, ZB + 0.3); box(B.fine, s * u - 0.75, s * u + 0.75, Y + CH - 1.5, Y + CH, ZB, ZB + 0.5, { bottom: true }); }
    }
    box(B.travertine, -HX - 0.9, HX + 0.9, top - 0.5, top, ZB, ZB + 0.9, { bottom: true }); B.bronze.quad([-HX, top, ZB], [HX, top, ZB], [HX, top, 20], [-HX, top, 20]);
    // a second gable marked on the block, above the porch roof
    for (const s of both) for (const [h, d] of [[0, 0.35], [0.5, 0.7]]) { const p = (x, y, z) => [s * x, y + h, z]; const A = [p(HX, 21.2, ZB + d), p(0, 28.2, ZB + d), p(0, 28.7, ZB + d), p(HX, 21.7, ZB + d)]; facing(B.travertine, [0, 0, 1], ...A); facing(B.travertine, [0, 1, 0], A[3], A[2], [0, 28.7 + h, ZB], [s * HX, 21.7 + h, ZB]); facing(B.travertine, [0, -1, 0], A[0], A[1], [0, 28.2 + h, ZB], [s * HX, 21.2 + h, ZB]); }
    // the doorway, a grille over the doors, and the leaves standing open into the passage
    const zi = ZB - 2.1;
    for (const s of both) { facing(B.fine, [-s, 0, 0], [s * DW, Y, ZB], [s * DW, Y, zi], [s * DW, Y + DH, zi], [s * DW, Y + DH, ZB]); fbox(B.fine, F, c + s * (DW + 0.45) - 0.45, c + s * (DW + 0.45) + 0.45, Y, Y + DH + 0.9, 0, 0.28); box(B.fine, s < 0 ? -4.6 : DW, s < 0 ? -DW : 4.6, Y, 16.5, zi - 0.15, zi); }
    fbox(B.fine, F, c - DW, c + DW, Y + DH, Y + DH + 0.9, 0, 0.28); fbox(B.fine, F, c - DW - 1.2, c + DW + 1.2, Y + DH + 0.9, Y + DH + 1.35, 0, 0.7); box(B.fine, -DW, DW, Y + DH, 16.8, zi - 0.15, ZB, { bottom: true, top: false });
    for (let k = 1; k < 9; k++) box(B.cast, -DW + (k * 2 * DW) / 9 - 0.06, -DW + (k * 2 * DW) / 9 + 0.06, Y + 8.4, Y + DH, zi + 0.4, zi + 0.55); box(B.cast, -DW, DW, Y + 8.1, Y + 8.45, zi + 0.3, zi + 0.65, { bottom: true }); box(B.cast, -DW, DW, Y + 9.9, Y + 10.05, zi + 0.38, zi + 0.57, { bottom: true });
    for (const s of both) { const x0 = s < 0 ? -DW - 0.02 : DW - 0.2, x1 = x0 + 0.22, z0 = zi - 3; box(B.door, x0, x1, Y + 0.08, Y + 8.05, z0, zi, { bottom: true }); for (let r = 0; r < 3; r++) { const y = Y + 0.4 + r * 2.55; box(B.door, x0 - 0.05, x1 + 0.05, y, y + 2.2, z0 + 0.35, zi - 0.35, { bottom: true }); for (const e of [0.35, 2.5]) limb(B.gold, [s * (DW - 0.24), y + 0.1, z0 + e], [s * (DW - 0.3), y + 0.1, z0 + e], 0.07); } ctx.solid(x0, x1, z0, zi, Y + 8); }
    box(B.tread, -DW, DW, Y, Y + 0.07, zi, ZB + 0.3);
  }

  function porch() {
    const sp = (2 * HX - 1.55) / 7, X = (i) => -HX + 0.775 + i * sp, z2 = ZF - 4.7, z3 = ZF - 9.4, dia = 1.48;
    box(B.travertine, -HX - 0.6, HX + 0.6, -2, Y, 24, ZF + 1.2); ctx.solid(-HX - 0.6, HX + 0.6, 24, ZF + 1.2, Y); B.pavon.quad([-HX, Y + 0.03, ZF + 0.6], [HX, Y + 0.03, ZF + 0.6], [HX, Y + 0.03, ZB], [-HX, Y + 0.03, ZB]);
    for (let k = 0; k < 5; k++) box(B.travertine, -HX - 0.6, HX + 0.6, -1, Y - ((k + 1) * Y) / 6, ZF + 1.2 + k * 0.4, ZF + 1.6 + k * 0.4); ctx.solid(-HX - 0.6, HX + 0.6, ZF + 1.2, ZF + 3.3, Y, 0);
    for (let i = 0; i < 8; i++) ctx.column(X(i), Y, ZF, CH, dia, 1, false);
    for (const z of [z2, z3]) for (const i of [0, 2, 5, 7]) ctx.column(X(i), Y, z, CH, dia, 2, false);
    // round the porch slabs of grey and yellow between bands
    for (let i = 0; i < 7; i++) for (const z of [ZF, z2, z3]) { const x = X(i) + sp / 2; turn(i & 1 ? B.porfido : B.giallo, [[1.25, Y + 0.045], [0, Y + 0.045]], { n: 20, x, z: z - 2.35 }); }
    const ct = Y + CH, eh = 3.1, ex = HX - 0.05, ez = ZF + 0.68, top = ct + eh, prof = [[0, 0], [0.32, 0.03], [0.34, 0.09], [0.66, 0.02], [0.72, 0.1], [0.8, 0.3], [0.86, 0.75], [0.96, 0.8], [1, 0.9]];
    const run = (a, b, n) => { for (let k = 0; k < prof.length - 1; k++) { const [v0, o0] = prof[k], [v1, o1] = prof[k + 1], p = (e, v, o) => [e[0] + n[0] * o, ct + v * eh, e[1] + n[1] * o]; const m = (e, o) => [e[0] + (e === a ? -1 : 1) * 0, e[1]]; const A = m(a, o0), D = m(b, o0); facing(B.fine, [n[0], v1 - v0 < 0.05 ? 1 : o1 > o0 ? -0.2 : 0, n[1]], p(A, v0, o0), p(D, v0, o0), p(D, v1, o1), p(A, v1, o1)); } };
    run([-ex - 0.9, ez], [ex + 0.9, ez], [0, 1]); for (const s of both) run([s * ex, ez + 0.9], [s * ex, ZB], [s, 0]);
    // beams over the columns, the coffered aisles between them
    for (const i of [0, 2, 5, 7]) box(B.fine, X(i) - 0.62, X(i) + 0.62, ct, ct + 1.4, ZB, ez, { bottom: true }); box(B.fine, -ex, ex, ct, ct + 1.4, ZF - 0.65, ZF + 0.6, { bottom: true });
    for (const [a, b] of [[0, 2], [2, 5], [5, 7]]) facing(B.coffer, [0, -1, 0], [X(a), ct + 1.3, ZB], [X(b), ct + 1.3, ZB], [X(b), ct + 1.3, ez], [X(a), ct + 1.3, ez]);
    frieze(ctx, 'M AGRIPPA L F COS TERTIVM FECIT', ez + 0.12, ct + eh * 0.42, ct + eh * 0.68, 2 * ex - 3);
    // gable: the wall set back behind its raking cornice, gilded tiles, and in the middle an eagle in an oak wreath
    const xe = ex + 0.9, rise = 7.4, g = top + rise; B.fine.tri([-ex, top, ez - 0.25], [ex, top, ez - 0.25], [0, g, ez - 0.25]);
    for (const s of both) {
      for (const [h0, h1, d0, d1] of [[-0.75, -0.45, 0.05, 0.15], [-0.45, -0.1, 0.55, 0.75], [-0.1, 0.12, 0.9, 1]]) { facing(B.fine, [0, 0, 1], [s * xe, top + h0 + 0.35, ez + d0], [0, g + h0 + 0.35, ez + d0], [0, g + h1 + 0.35, ez + d1], [s * xe, top + h1 + 0.35, ez + d1]); facing(B.fine, [0, -1, 0], [s * xe, top + h0 + 0.35, ez - 0.25], [0, g + h0 + 0.35, ez - 0.25], [0, g + h0 + 0.35, ez + d0], [s * xe, top + h0 + 0.35, ez + d0]); }
      facing(B.bronze, [s, 1, 0], [s * (xe + 0.05), top + 0.48, ez + 1.02], [0, g + 0.48, ez + 1.02], [0, g + 0.48, ZB], [s * (xe + 0.05), top + 0.48, ZB]);
    }
    const cy = top + 2.75, zf = ez - 0.12;
    for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU, r = 1.95 + (k % 2 ? 0.16 : -0.16); limb(B.gold, [Math.cos(a) * r, cy + Math.sin(a) * r, zf + 0.1], [Math.cos(a + 0.24) * (r + 0.1), cy + Math.sin(a + 0.24) * (r + 0.1), zf + 0.2], 0.13); }
    limb(B.gold, [0, cy - 0.75, zf + 0.15], [0, cy + 0.35, zf + 0.35], 0.42); limb(B.gold, [0, cy + 0.6, zf + 0.35], [0.2, cy + 0.85, zf + 0.45], 0.2);
    for (const s of both) { for (let k = 0; k < 9; k++) { const t = k / 8, x = s * (0.25 + t * 1.15), y = cy + 0.3 + Math.sin(t * 2.4) * 0.75; limb(B.gold, [x, y, zf + 0.2], [x + s * (0.12 + t * 0.35), y - 1.25 + t * 0.35, zf + 0.08], 0.09); } limb(B.gold, [s * 0.2, cy - 0.8, zf + 0.2], [s * 0.3, cy - 1.35, zf + 0.2], 0.08); for (const k of [0, 1, 2]) limb(B.gold, [s * (2.4 + k * 1.4), cy - 1.6 - k * 0.12, zf + 0.1], [s * (3.4 + k * 1.6), cy - 1.95 + (k % 2) * 0.5, zf + 0.1], 0.14); }
  }

  // The long square in front, between porticoes, entered from the north through an arch-like gate.
  function square() {
    const z0 = ZF + 7, z1 = 142, L = z1 - z0, m = (z0 + z1) / 2, w = 30;
    for (const s of both) stoa(ctx, s * w, m, -s * Math.PI / 2, L, { depth: 6.5, colH: 6.6, tint: 1, back: 'giallo' });
    stoa(ctx, 0, z1 - 1, Math.PI, 2 * w, { depth: 6.5, colH: 6.6, tint: 1, gap: 9, back: 'giallo' });
    const z = z0 + 38; for (const [r, y0, y1] of [[6, 0, 0.3], [5, 0.3, 0.6]]) box(B.fine, -r, r, y0, y1, z - r * 0.7, z + r * 0.7); // an arch with a chariot group once stood in the square; here its place is held by an altar and two bronzes
    box(B.fine, -1.6, 1.6, 0.6, 2, z - 0.9, z + 0.9); box(B.fine, -1.8, 1.8, 2, 2.25, z - 1.1, z + 1.1, { bottom: true }); ctx.solid(-6, 6, z - 4.2, z + 4.2, 0.3); ctx.solid(-5, 5, z - 3.5, z + 3.5, 0.6); ctx.solid(-1.8, 1.8, z - 1.1, z + 1.1, 2.25);
    for (const s of both) for (const [x, d, r] of [[17, 12, 'horse'], [17, 34, 'mounted'], [17, 58, 'general'], [8, 58, 'magistrate']]) { const big2 = r === 'horse' || r === 'mounted', b = big2 ? [1, 1.9] : [0.7, 0.7]; box(B.fine, s * x - b[0], s * x + b[0], 0, 2.1, z0 + d - b[1], z0 + d + b[1]); for (const part of big2 ? ['horse', s < 0 ? 'trajan' : r === 'horse' ? 'mounted' : 'caesar'] : [r]) statue({ fine: B.cast, bronze: B.cast, gold: B.gold }, s * x, 2.1, z0 + d, big2 ? 1.25 : 2.3, 0, part); ctx.solid(s * x - b[0], s * x + b[0], z0 + d - b[1], z0 + d + b[1], 3); }
  }

  // Against the back, the hall known as the Basilica of Neptune.
  function neptune() {
    const x = 22.5, z0 = -51, z1 = -31.5, h = 19, ref = [0, (z0 + z1) / 2];
    for (const [a, b] of [[[-x, z0], [x, z0]], [[x, z0], [x, z1]], [[-x, z1], [-x, z0]]]) { bayRun(ctx, a, b, 0, 11, ref, 6.4, { mat: 'brick', kind: 'arch', depth: 0.6, back: 'stucco' }); bayRun(ctx, a, b, 11, h, ref, 6.4, { mat: 'brick', kind: 'window', ww: 2, wh: 3.4 }); }
    box(B.stucco, -x, x, 0, h, z1 - 0.1, z1); B.roof.quad([-x - 0.6, h, z0 - 0.6], [-x - 0.6, h + 4, ref[1]], [x + 0.6, h + 4, ref[1]], [x + 0.6, h, z0 - 0.6]); B.roof.quad([-x - 0.6, h + 4, ref[1]], [-x - 0.6, h, z1 + 0.6], [x + 0.6, h, z1 + 0.6], [x + 0.6, h + 4, ref[1]]);
    for (const s of both) facing(B.brick, [s, 0, 0], [s * x, h, z0], [s * x, h, z1], [s * x, h + 3.9, ref[1]], [s * x, h + 3.9, ref[1]]);
    box(B.travertine, -5, 5, 0, h - 5, z1, -26); ctx.solid(-x, x, z0, z1, h); ctx.solid(-5, 5, z1, -26, h - 5);
  }
}
