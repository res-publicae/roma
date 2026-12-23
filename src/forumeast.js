import * as THREE from 'three';
import { box, gable, limb, statue, sweep } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { frieze } from './cella.js';

// The east end of the Forum: the triple arch of Augustus, the spring of Juturna, and the small
// shrines along the Basilica Aemilia. Of the arch the foundations of the four piers are left; the
// rest follows coins of 19 to 16 BC. The shrine of Janus is known only from coins of Nero.

const both = [-1, 1];
const ring = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * Math.cos((-i / n) * Math.PI * 2), r * Math.sin((-i / n) * Math.PI * 2)]);
const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const all = (b) => ({ fine: b, bronze: b, gold: b });

// ---------- the arch of Augustus, over the street between Castor and the Deified Julius ----------
export function archAugustus(ctx, { quadriga }) {
  const B = ctx.bufs, W = 8.5, D = 2.62, C = 3.9, HC = 11.2, HT = 14.4, HS = 7.6; // half width, half depth, half the middle block, its cornice, its attic, the side cornices
  const mid = { u0: W - 2.1, u1: W + 2.1, v0: 0, v1: 6.4, rise: 2.1 }, side = (s) => ({ u0: W + s * 6.2 - 1.15, u1: W + s * 6.2 + 1.15, v0: 0, v1: 4.9 });
  for (const s of both) { // two faces alike
    const F = frame([-s * W, s * D], [s * W, s * D], 0, [0, 0]);
    panel(B.fine, F, W - C, W + C, 0, HT, [mid]);
    for (const t of both) {
      const o = side(t), a = t < 0 ? 0 : W + C, b = t < 0 ? W - C : 2 * W;
      panel(B.fine, F, a, b, 0, HS, [o]);
      for (const [u, v] of [[o.u0 - 0.3, o.u0], [o.u1, o.u1 + 0.3]]) fbox(B.fine, F, u, v, 0, 4.9, 0, 0.1); // door frame, half-columns, tablets of the Fasti
      fbox(B.fine, F, o.u0 - 0.45, o.u1 + 0.45, 4.9, 5.3, 0, 0.16); fbox(B.fine, F, o.u0 - 0.55, o.u1 + 0.55, 5.3, 5.45, 0, 0.3);
      for (const u of [a + 0.5, b - 0.5]) { const c = F.P(u, 0, 0.12); fbox(B.fine, F, u - 0.45, u + 0.45, 0, 0.5, 0, 0.62); ctx.column(c[0], 0.5, c[2], HS - 1.6, 0.62, 0, true); }
      fbox(B.fine, F, a, b, HS - 1.1, HS - 0.75, 0, 0.5); fbox(B.fine, F, a, b, HS - 0.75, HS - 0.3, 0, 0.44); for (let u = a + 0.3; u < b - 0.2; u += 0.62) fbox(B.fine, F, u, u + 0.26, HS - 0.74, HS - 0.32, 0.44, 0.49);
      fbox(B.fine, F, a, b, HS - 0.3, HS, 0, 0.75);
    }
    reveal(B.fine, F, mid, 0, -D); for (const t of both) reveal(B.fine, F, side(t), 0, -D);
    for (const u of [mid.u0, mid.u1]) fbox(B.fine, F, u - 0.55, u + 0.55, 6.05, 6.4, 0, 0.14);
    for (let k = 0; k < 14; k++) { // moulded band round the arch
      const p = (i, r) => { const a = Math.PI - (Math.PI * i) / 14; return [W + Math.cos(a) * r, 6.4 + Math.sin(a) * r]; }, [a, b, c, d] = [p(k, 2.1), p(k + 1, 2.1), p(k + 1, 2.6), p(k, 2.6)];
      B.fine.quad(F.P(...a, 0.12), F.P(...b, 0.12), F.P(...c, 0.12), F.P(...d, 0.12)); B.fine.quad(F.P(...d, 0.12), F.P(...c, 0.12), F.P(...c, 0), F.P(...d, 0));
    }
    fbox(B.fine, F, W - 0.4, W + 0.4, 8.3, HC - 1.5, 0, 0.4);
    for (const u of [W - 3.15, W + 3.15]) { const c = F.P(u, 0, 0.2); fbox(B.fine, F, u - 0.6, u + 0.6, 0, 1.5, 0, 0.8); ctx.column(c[0], 1.5, c[2], HC - 3, 0.84, 0, true); }
    fbox(B.fine, F, W - C, W + C, HC - 1.5, HC - 0.9, 0, 0.7); fbox(B.fine, F, W - C, W + C, HC - 0.9, HC - 0.35, 0, 0.64); fbox(B.fine, F, W - C - 0.2, W + C + 0.2, HC - 0.35, HC, 0, 1.05);
    ctx.push(0, 0, s > 0 ? 0 : Math.PI); // the inscription
    frieze(ctx, 'SENATVS POPVLVSQVE ROMANVS', D + 0.03, HC + 1.75, HC + 2.35, 6.6); frieze(ctx, 'IMP CAESARI DIVI IVLI F COS QVINCT', D + 0.03, HC + 1.1, HC + 1.65, 6.9); frieze(ctx, 'RE PVBLICA CONSERVATA', D + 0.03, HC + 0.45, HC + 1, 5.6);
    ctx.pop();
    // the lists of consuls and triumphs, cut on slabs inside the side passages
    for (const t of both) for (const u of [side(t).u0, side(t).u1]) { const x = s * (u - W), n = u === side(t).u0 ? 1 : -1; for (const [a, b, m] of [[1.2, 4.3, B.ashlar]]) box(m, Math.min(x, x + n * s * 0.05), Math.max(x, x + n * s * 0.05), a, b, s > 0 ? 0.3 : -D + 0.3, s > 0 ? D - 0.3 : -0.3, { bottom: true }); }
  }
  box(B.fine, -C - 0.25, C + 0.25, HT - 0.4, HT, -D - 0.4, D + 0.4, { bottom: true });
  for (const s of both) { // ends of the blocks, and the pediments of the lower ones
    B.fine.quad([s * W, 0, s * D], [s * W, 0, -s * D], [s * W, HS, -s * D], [s * W, HS, s * D]);
    B.fine.quad([s * C, HS - 0.4, s * D], [s * C, HS - 0.4, -s * D], [s * C, HT, -s * D], [s * C, HT, s * D]);
    const a = Math.min(s * C, s * W), b = Math.max(s * C, s * W); box(B.fine, a, b, HS - 0.05, HS, -D - 0.7, D + 0.7, { bottom: true }); gable(B.ashlar, B.fine, a, b, HS, -D - 0.45, D + 0.45, { rise: 1.25, over: 0.25 });
    for (const t of both) { box(B.fine, s * 6.2 - 0.35, s * 6.2 + 0.35, HS + 0.9, HS + 1.5, t * 1.9 - 0.35, t * 1.9 + 0.35); statue(B, s * 6.2, HS + 1.5, t * 1.9, 1.9, t > 0 ? 0 : Math.PI, 'dacian'); } // Parthians
    for (const [x0, x1] of [[2.1, 5.05], [7.35, W]]) ctx.solid(Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), -D - 0.5, D + 0.5, x0 < 3 ? HT : HS);
  }
  quadriga(all(B.gold), 0, HT, 0.2, 1.05);
}

// ---------- the spring of Juturna, where Castor and Pollux watered their horses ----------
export function juturna(ctx) {
  const B = ctx.bufs, p = rect(-2.6, 2.6, -2.6, 2.6);
  box(B.ashlar, -6.5, 6.5, -0.5, 0.06, -9, 9);
  sweep(B.fine, p, [[0.6, 0], [0.6, 0.5], [0.66, 0.6], [0.66, 0.75], [0, 0.75], [0, 0.1]]);
  B.pool.quad([-2.6, 0.45, 2.6], [2.6, 0.45, 2.6], [2.6, 0.45, -2.6], [-2.6, 0.45, -2.6]);
  for (const s of both) { ctx.solid(s > 0 ? 2.6 : -3.25, s > 0 ? 3.25 : -2.6, -3.25, 3.25, 1.6); ctx.solid(-2.6, 2.6, s > 0 ? 2.6 : -3.25, s > 0 ? 3.25 : -2.6, 1.6); }
  box(B.travertine, -1.5, 1.5, 0, 1.1, -0.9, 0.9); box(B.fine, -1.62, 1.62, 1.1, 1.28, -1.02, 1.02, { bottom: true });
  for (const s of both) { statue(B, s * 0.95, 1.28, -0.1, 0.92, 0, 'horse'); statue(B, s * 0.42, 1.28, 0.5, 1.75, 0, 'castor'); }
  // the chapel: two columns before a niche with the nymph; a well-head and an altar in front of it
  ctx.push(0, -6.6);
  box(B.ashlar, -2.1, 2.1, 0, 4.3, -1.9, -1.4); for (const s of both) { box(B.ashlar, s > 0 ? 1.65 : -2.1, s > 0 ? 2.1 : -1.65, 0, 4.3, -1.4, 0.5); ctx.column(s * 1.85, 0.4, 1.25, 3.5, 0.4, 4, true); box(B.fine, s * 1.85 - 0.3, s * 1.85 + 0.3, 0, 0.4, 0.95, 1.55); }
  box(B.inner, -1.65, 1.65, 0, 0.9, -1.4, 0.1); statue(B, 0, 0.9, -0.7, 2.2, 0, 'woman');
  box(B.fine, -2.25, 2.25, 3.9, 4.5, -1.95, 1.6, { bottom: true }); frieze(ctx, 'IVTVRNAI S', 1.63, 4.02, 4.36, 2.6); gable(B.roof, B.fine, -2.25, 2.25, 4.5, -1.95, 1.6, { rise: 1.15, over: 0.25 });
  ctx.solid(-2.15, 2.15, -1.95, 0.6, 5); ctx.pop();
  ctx.push(-1.5, -3.95); sweep(B.fine, ring(0.45, 18), [[0.1, 0], [0.1, 0.1], [0, 0.18], [0, 0.75], [0.08, 0.84], [-0.12, 0.84], [-0.12, 0.2]]); ctx.solid(-0.5, 0.5, -0.5, 0.5, 1.6); ctx.pop();
}

// ---------- along the Basilica Aemilia; local frame of the square (forum.js), -x towards the basilica ----------
export function eastSquare(ctx, { pedestal, altar, tribunal }) {
  const B = ctx.bufs, at = (x, z, r, fn) => { ctx.push(x, z, r); fn(); ctx.pop(); };

  // Venus Cloacina: a round marble platform over the great drain, with a railing and two statues
  at(-37.5, -28, Math.PI / 2, () => {
    sweep(B.fine, ring(1.7), [[0.12, -0.2], [0.12, 0.14], [0, 0.2], [0, 0.62], [0.1, 0.7], [0.1, 0.82], [-1.7, 0.82]]);
    for (let k = 0; k < 2; k++) box(B.fine, -0.6, 0.6, 0, 0.27 * (k + 1), 1.6, 2.5 - k * 0.4);
    for (let i = 3; i < 26; i++) { const a = Math.PI / 2 + ((i - 0.5) / 28) * Math.PI * 2 + 0.05, b = a + 0.224, P = (t, y) => [Math.cos(t) * 1.6, y, Math.sin(t) * 1.6]; limb(B.cast, P(a, 0.82), P(a, 1.6), 0.02); for (const y of [1.2, 1.6]) limb(B.cast, P(a, y), P(b, y), 0.022); }
    for (const s of both) { box(B.fine, s * 0.65 - 0.28, s * 0.65 + 0.28, 0.82, 1.15, -0.5, 0.06); statue(B, s * 0.65, 1.15, -0.22, 1.5, 0, 'woman'); }
    ctx.solid(-1.75, 1.75, -1.75, 1.75, 1.7);
  });

  // Janus Geminus: a bronze-clad passage with a door at either end, open because Rome is at war
  at(-46, 1, Math.PI / 2, () => {
    const W = 1.9, L = 2.7, H = 4.4;
    box(B.travertine, -W - 0.5, W + 0.5, -0.4, 0.1, -L - 0.5, L + 0.5);
    for (const s of both) {
      const a = s > 0 ? W - 0.45 : -W, b = s > 0 ? W : -W + 0.45; box(B.ashlar, a, b, 0.1, 2.9, -L, L); box(B.cast, a - 0.03, b + 0.03, 0.1, 0.5, -L - 0.03, L + 0.03); ctx.solid(a, b, -L, L, 6);
      for (let i = 0; i < 8; i++) { const z = -L + 0.35 + (i * (2 * L - 0.7)) / 7; box(B.cast, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, 2.9, 3.7, z - 0.05, z + 0.05); } // a lattice under the roof
      box(B.cast, a, b, 2.9, 3, -L, L); box(B.cast, a, b, 3.65, 3.8, -L, L, { bottom: true });
      for (const t of both) { // leaves of the doors, folded back against the walls
        const x = s * (W - 0.5), z0 = t > 0 ? L - 1.45 : -L + 0.1; box(B.door, x - 0.05, x + 0.05, 0.12, 3.1, z0, z0 + 1.35, { bottom: true }); for (let k = 0; k < 4; k++) box(B.gold, x - 0.07, x + 0.07, 0.45 + k * 0.75, 0.52 + k * 0.75, z0 + 0.12, z0 + 1.23, { bottom: true });
      }
    }
    for (const t of both) { box(B.cast, -W, W, 3.2, 3.8, t * L - 0.15, t * L + 0.15, { bottom: true }); box(B.cast, -W - 0.25, W + 0.25, 3.8, H - 0.35, t > 0 ? L - 0.3 : -L - 0.25, t > 0 ? L + 0.25 : -L + 0.3, { bottom: true }); }
    box(B.wood, -W, W, 3.8, H - 0.35, -L, L, { bottom: true }); box(B.bronze, -W - 0.3, W + 0.3, H - 0.35, H, -L - 0.3, L + 0.3, { bottom: true });
  });

  // Trajan enthroned with Italia before him: the group shown on the marble reliefs that fence it in
  at(9, -30, 0, () => {
    box(B.travertine, -4.3, 4.3, -0.3, 0.12, -3.1, 3.1);
    box(B.ashlar, -1.6, 1.6, 0.12, 1.75, -1.7, 1.3); sweep(B.fine, rect(-1.6, 1.6, -1.7, 1.3), [[0.2, 0.12], [0.2, 0.35], [0, 0.55]]); sweep(B.fine, rect(-1.6, 1.6, -1.7, 1.3), [[0, 1.5], [0.15, 1.62], [0.15, 1.8], [-1.4, 1.8]]);
    box(B.cast, -1.1, 1.1, 0.75, 1.3, 1.3, 1.33); ctx.solid(-1.75, 1.75, -1.85, 1.45, 3.5);
    statue(all(B.cast), -0.35, 1.8, -0.75, 2.9, 0, 'seated'); statue(all(B.cast), 0.95, 1.8, 0.7, 1.75, -2.2, 'matron');
    for (const s of both) { // the two plutei
      const x = s * 3.7; box(B.fine, x - 0.16, x + 0.16, 0.12, 1.7, -2.7, 2.7); box(B.fine, x - 0.26, x + 0.26, 0.12, 0.32, -2.8, 2.8); box(B.fine, x - 0.26, x + 0.26, 1.62, 1.82, -2.8, 2.8, { bottom: true });
      for (let i = 0; i < 11; i++) statue(B, x + s * 0.12, 0.34, -2.4 + i * 0.48, 1.18 + ((i * 7) % 3) * 0.03, s * (Math.PI / 2) + (i % 3 - 1) * 0.5, i % 4 === 2 ? 'woman' : 'magistrate');
      ctx.solid(x - 0.26, x + 0.26, -2.8, 2.8, 2);
    }
  });
  at(-10, -34, 0, tribunal); at(-13.5, -13, 0.1, () => altar(ctx)); at(14, -10, -0.2, () => altar(ctx));

  // money-changers' tables and book stalls in front of the basilica
  const R = (i) => { const v = Math.sin(i * 53.7) * 941.3; return v - Math.floor(v); };
  [-54, -47.5, -41, -17, -10.5].forEach((z, i) => at(-33.5 - R(i) * 1.5, z, Math.PI / 2 + (R(i + 9) - 0.5) * 0.2, () => stall(ctx, i, i % 2)));
}

// A market stall under an awning; `books` puts scroll boxes on the table in place of crockery.
export function stall(ctx, i = 0, books = false) {
  const B = ctx.bufs, cloth = B[i % 3 ? 'awning' : 'awningRed'];
  for (const u of both) for (const v of both) limb(B.wood, [u * 1.5, 0, v * 1.05], [u * 1.5, v > 0 ? 2.15 : 2.6, v * 1.05], 0.045);
  cloth.quad([-1.7, 2.12, 1.4], [1.7, 2.12, 1.4], [1.7, 2.68, -1.2], [-1.7, 2.68, -1.2]); cloth.quad([1.7, 2.1, 1.4], [-1.7, 2.1, 1.4], [-1.7, 2.66, -1.2], [1.7, 2.66, -1.2]); cloth.quad([-1.7, 1.85, 1.41], [1.7, 1.85, 1.41], [1.7, 2.12, 1.4], [-1.7, 2.12, 1.4]);
  box(B.wood, -1.4, 1.4, 0.8, 0.87, 0.1, 0.85, { bottom: true }); for (const u of both) box(B.wood, u * 1.25 - 0.05, u * 1.25 + 0.05, 0, 0.8, 0.18, 0.78);
  for (let k = 0; k < 7; k++) { const x = -1.2 + k * 0.4, z = 0.3 + ((k * 5 + i) % 3) * 0.14; if (books) box(B[k % 2 ? 'wood' : 'awning'], x - 0.13, x + 0.13, 0.87, 1.12, z - 0.12, z + 0.12); else { const m = B[['cast', 'roof', 'gold', 'roof'][(k + i) % 4]]; limb(m, [x, 0.87, z], [x, 1.02 + (k % 3) * 0.05, z], 0.075); } }
  box(B.wood, -1.1, 0.1, 0, 0.42, -0.9, -0.45); ctx.solid(-1.5, 1.5, 0.05, 0.9, 1.6); for (const u of both) for (const v of both) ctx.solid(u * 1.5 - 0.06, u * 1.5 + 0.06, v * 1.05 - 0.06, v * 1.05 + 0.06, 2.2);
}

// ---------- in front of the Temple of the Deified Julius ----------
// A speaker's platform as wide as the temple, hung with rams from the ships taken at Actium, with a round
// altar in a niche where Caesar was cremated. Stairs at either end lead up to it, and from it the temple's
// own steps go on. The niche, altar and platform are known; the stairs, height and railing are restored.
export function julianRostra(ctx, { w, ph, sd, d }, ramGeometry) {
  const B = ctx.bufs, h = 3, x = w / 2, zb = d / 2 - sd + sd * (1 - h / ph), z1 = d / 2 + 11.5, R = 4, K = 10, zs = z1 - 5.2, W = 4;
  const arc = (k) => { const a = Math.PI + (k * Math.PI) / K; return [R * Math.cos(a), z1 + R * Math.sin(a)]; };
  for (const s of both) { const a = s > 0 ? R : -x, b = s > 0 ? x : -R; box(B.ashlar, a, b, 0, h, zb, z1, { top: B.floor }); ctx.solid(a, b, zb, z1, h); }
  B.floor.quad([-R, h, z1 - R], [R, h, z1 - R], [R, h, zb], [-R, h, zb]); ctx.solid(-R, R, zb, z1 - R, h);
  for (let k = 0; k < K; k++) { // the niche
    const a = arc(k), b = arc(k + 1), F = frame(a, b, 0, [0, z1], true);
    fbox(B.fine, F, 0, F.L, 0, h, -0.25, 0); fbox(B.fine, F, 0, F.L, h, h + 0.95, -0.25, 0); fbox(B.fine, F, 0, F.L, h - 0.3, h, 0, 0.12); ctx.solidFrame(F, 0, F.L, -0.35, 0, h + 0.95);
    B.floor.quad([a[0], h, a[1]], [b[0], h, b[1]], [b[0], h, z1 - R], [a[0], h, z1 - R]);
    ctx.solid(Math.min(a[0], b[0]), Math.max(a[0], b[0]), z1 - R, Math.min(a[1], b[1]), h);
  }
  ctx.push(0, z1 - 1.4); sweep(B.fine, ring(0.95), [[0.25, 0], [0.25, 0.16], [0.08, 0.3], [0, 0.4], [0, 1.05], [0.14, 1.18], [0.14, 1.3], [-0.95, 1.3]]); ctx.solid(-1, 1, -1, 1, 2); ctx.pop();
  const m = [];
  for (const s of both) {
    const X = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], bar = (buf, a, b, y0, y1, c, e, o) => box(buf, ...X(a, b), y0, y1, c, e, o);
    bar(B.fine, R, x, 0, 0.35, z1, z1 + 0.22); bar(B.fine, R, x, h - 0.35, h, z1, z1 + 0.22, { bottom: true });
    bar(B.fine, R, x, h, h + 0.95, z1 - 0.3, z1); ctx.solid(...X(R, x), z1 - 0.3, z1, h + 0.95);
    for (const u of [5.6, 8.5, 11.4]) m.push([s * u, 1.55]);
    // the stair at this end: from the front back to a landing level with the platform
    const n = 11; for (let i = 0; i < n; i++) { const a = z1 - ((z1 - zs) * i) / n, b = z1 - ((z1 - zs) * (i + 1)) / n, y = (h * (i + 1)) / n; bar(B.travertine, x, x + W, 0, y, b, a); ctx.solid(...X(x, x + W), b, a, y); }
    bar(B.ashlar, x, x + W, 0, h, zb + 1, zs, { top: B.floor }); ctx.solid(...X(x, x + W), zb + 1, zs, h);
    bar(B.fine, x + W, x + W + 0.35, 0, h + 0.95, zb + 1, zs); ctx.solid(...X(x + W, x + W + 0.35), zb + 1, zs, h + 0.95);
    bar(B.fine, x, x + W + 0.35, 0, h + 0.95, zb + 0.65, zb + 1); ctx.solid(...X(x, x + W + 0.35), zb + 0.65, zb + 1, h + 0.95);
    bar(B.fine, x - 0.3, x, h, h + 0.95, zs + 0.2, z1); ctx.solid(...X(x - 0.3, x), zs + 0.2, z1, h + 0.95);
  }
  const rams = new THREE.InstancedMesh(ramGeometry(), ctx.M.cast, m.length), t = new THREE.Matrix4();
  m.forEach(([u, y], i) => rams.setMatrixAt(i, t.makeTranslation(u, y, z1).premultiply(ctx.matrix)));
  rams.castShadow = rams.receiveShadow = true; rams.name = 'rams'; rams.computeBoundingSphere(); ctx.extras.push(rams);
}

// ---------- the Regia, office of the chief priest ----------
// Its odd five-sided outline is known, with three rooms in a row on the south and a court behind them. Here
// were kept the spears and shields of Mars, and a shrine of Ops, goddess of plenty. Marble walls after the
// rebuilding of 36 BC; the heights, the porch, the roof and the furnishings are restored.
export function regia(ctx) {
  const B = ctx.bufs, x0 = -13.5, x1 = 11.8, z0 = 3.5, z1 = 12, T = 0.5, H = 5.6, fl = 0.3, hc = 3.6, dh = 3;
  const wallX = (a, b, z, h, ops = [], y = 0) => { let u = a; for (const c of [...ops, null]) { const e = c == null ? b : c - 0.8; box(B.fine, u, e, y, h, z, z + T); ctx.solid(u, e, z, z + T, h); if (c != null) { box(B.fine, c - 0.8, c + 0.8, dh, h, z, z + T, { bottom: true }); box(B.giallo, c - 1, c - 0.8, 0, dh + 0.2, z - 0.05, z + T + 0.05); box(B.giallo, c + 0.8, c + 1, 0, dh + 0.2, z - 0.05, z + T + 0.05); u = c + 0.8; } } };
  const doors = [-9, 0, 8], walls = [x0, -4.75, 4.25, x1 - T];
  box(B.floor, x0, x1, -0.3, fl, z0, z1); ctx.solid(x0, x1, z0, z1, fl);
  wallX(x0, x1, z0, H, doors); wallX(x0, x1, z1 - T, H); for (const x of walls) { box(B.fine, x, x + T, 0, H, z0, z1); ctx.solid(x, x + T, z0, z1, H); }
  B.coffer.quad([x0, 4.6, z0], [x1, 4.6, z0], [x1, 4.6, z1], [x0, 4.6, z1]);
  sweep(B.fine, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [[0.12, 0], [0.12, 0.5], [0, 0.62]]); sweep(B.fine, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [[0, H - 0.5], [0.12, H - 0.42], [0.12, H - 0.25], [0.35, H - 0.12], [0.35, H], [0, H]]);
  gable(B.roof, B.fine, x0, x1, H, z0, z1, { rise: 1.7, alongX: true, over: 0.4 });
  for (let i = 0; i < 6; i++) { const x = x0 + 2.1 + i * 4.22; box(B.fine, x - 0.3, x + 0.3, 0.6, H - 0.5, z1, z1 + 0.1); } // pilasters towards the street
  // the shrine of Mars: spears in a rack, shields on the wall, an altar
  for (let i = 0; i < 7; i++) { const x = -11.6 + i * 0.75; limb(B.wood, [x, fl, z1 - 0.9], [x, 3.1, z1 - 0.65], 0.03); limb(B.cast, [x, 3.1, z1 - 0.65], [x, 3.5, z1 - 0.62], 0.05); }
  box(B.wood, -12, -6.7, 1.5, 1.6, z1 - 0.86, z1 - 0.72); for (const u of [-11.9, -6.8]) box(B.wood, u - 0.06, u + 0.06, fl, 1.6, z1 - 0.86, z1 - 0.72); ctx.solid(-12, -6.7, z1 - 1, z1 - T, 3);
  statue(B, -12.1, fl, 7.6, 2.1, Math.PI / 2, 'general'); ctx.solid(-12.6, -11.6, 7.1, 8.1, 3);
  // the hearth room between, and the shrine of Ops
  sweepAt(0, 8, () => { sweep(B.fine, ring(1.1), [[0.2, fl], [0.2, fl + 0.15], [0, fl + 0.25], [0, fl + 0.5], [-1.1, fl + 0.5]]); sweep(B.void, ring(0.7), [[0, fl + 0.52], [-0.7, fl + 0.52]]); ctx.solid(-1.1, 1.1, -1.1, 1.1, 1.4); });
  box(B.fine, 7.2, 8.8, fl, 1.3, z1 - 1.9, z1 - 0.6); ctx.solid(7.1, 8.9, z1 - 2, z1 - T, 3); statue(B, 8, 1.3, z1 - 1.2, 2.1, Math.PI, 'woman');
  function sweepAt(x, z, fn) { ctx.push(x, z); fn(); ctx.pop(); }
  // the court, with a porch before the rooms, a well, an altar and two laurels
  const P = [[x1, z0], [12.4, 1], [-4, -12.6], [-7.5, -11.6], [x0, -3], [x0, z0]];
  B.paving.quad([x0, 0.06, z0], [x1, 0.06, z0], [12.4, 0.06, 1], [x0, 0.06, -3]); B.paving.quad([x0, 0.06, -3], [12.4, 0.06, 1], [-4, 0.06, -12.6], [-7.5, 0.06, -11.6]);
  for (let i = 0; i < P.length - 1; i++) {
    const F = frame(P[i], P[i + 1], 0, [0, -2]), L = F.L, gate = i === 1 ? [L * 0.42 - 1, L * 0.42 + 1] : null;
    for (const [a, b] of gate ? [[0, gate[0]], [gate[1], L]] : [[0, L]]) { fbox(B.ashlar, F, a, b, -0.3, hc, -T, 0); fbox(B.fine, F, a, b, 0, 0.5, 0, 0.1); fbox(B.fine, F, a, b, hc, hc + 0.25, -T - 0.12, 0.12); ctx.solidFrame(F, a, b, -T, 0, hc); }
    if (gate) { const [a, b] = gate; for (const u of [a - 0.35, b]) fbox(B.fine, F, u, u + 0.35, 0, hc + 0.5, -T - 0.1, 0.15); fbox(B.fine, F, a - 0.5, b + 0.5, 2.9, hc + 0.5, -T - 0.15, 0.2); }
  }
  for (const x of [-11.5, -4.5, 4.5, 9.8]) { ctx.column(x, 0.1, z0 - 2.4, 3.3, 0.42, 0, 'doric'); ctx.solid(x - 0.25, x + 0.25, z0 - 2.65, z0 - 2.15, 3); }
  box(B.fine, x0 + 0.5, 11, 3.4, 3.75, z0 - 2.65, z0 - 2.15, { bottom: true }); B.roof.quad([x0 + 0.5, 3.7, z0 - 2.9], [x0 + 0.5, 4.5, z0], [11, 4.5, z0], [11, 3.7, z0 - 2.9]); B.wood.quad([x0 + 0.5, 3.66, z0 - 2.9], [11, 3.66, z0 - 2.9], [11, 4.46, z0], [x0 + 0.5, 4.46, z0]);
  sweepAt(-7.5, -4.5, () => { sweep(B.travertine, ring(0.6), [[0.12, 0], [0.12, 0.12], [0, 0.2], [0, 0.8], [0.08, 0.9], [-0.16, 0.9], [-0.16, 0.2]]); sweep(B.void, ring(0.45), [[0, 0.4], [-0.45, 0.4]]); ctx.solid(-0.7, 0.7, -0.7, 0.7, 1.6); });
  box(B.fine, -2.2, -0.8, 0, 1.15, -5.6, -4.6); box(B.fine, -2.35, -0.65, 1.15, 1.3, -5.75, -4.45, { bottom: true }); ctx.solid(-2.3, -0.7, -5.7, -4.5, 1.8);
  for (const [x, z] of [[-4.8, -9.3], [4.2, -3.2]]) { const p = ctx.toWorld(x, 0, z); ctx.plants.push(['olive', p[0], p[1], p[2], 0.7]); }
}
