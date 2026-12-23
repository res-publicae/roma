import { box, gable, sweep, statue, limb } from './geobuf.js';
import { frame, fbox, q } from './facade.js';

// The Curia Julia as it stood between Domitian and the fire of 283: a plain, very tall block on the
// plan of 23 by 28 m proved by its foundations, with one bronze door, three great latticed windows
// and Victories on the roof (after the Humboldt University reconstruction). The Senate's hall
// inside is laid out like the one Diocletian rebuilt on the same foundations, which survives.

const X = 11.5, Z = 14, H = 25.2, RISE = 4.6;       // outside: half width, half depth, eaves, gable
const XI = 8.8, ZI = 12.6, YF = 1.2, YC = YF + 21;  // the hall: half width, half depth, floor, ceiling

// Openings in a wall: [u0, u1] along it, sill v0, springing v1, and the rise of a curved head.
const head = (o, u) => { const m = (o.u0 + o.u1) / 2, k = (u - m) / ((o.u1 - o.u0) / 2); return o.v1 + (o.rise ?? 0) * Math.sqrt(Math.max(0, 1 - k * k * (o.flat ?? 1))) - (o.rise ?? 0) * Math.sqrt(1 - (o.flat ?? 1)); };
const cuts = (o) => { const n = o.rise ? 12 : 1; return Array.from({ length: n + 1 }, (_, i) => o.u0 + ((o.u1 - o.u0) * i) / n); };
// One face of a wall between ua and ub, va and vb, leaving the openings out.
export function panel(buf, F, ua, ub, va, vb, ops = [], w = 0) {
  const r = (a, b, c, d) => { if (b - a > 1e-6 && d - c > 1e-6) q(buf, F, [a, c, w], [b, c, w], [b, d, w], [a, d, w]); };
  let u = ua;
  for (const o of ops) {
    r(u, o.u0, va, vb); r(o.u0, o.u1, va, o.v0);
    const c = cuts(o); for (let i = 0; i < c.length - 1; i++) q(buf, F, [c[i], head(o, c[i]), w], [c[i + 1], head(o, c[i + 1]), w], [c[i + 1], vb, w], [c[i], vb, w]);
    u = o.u1;
  }
  r(u, ub, va, vb);
}
// The sides, sill and head of an opening, from w0 to w1 through the wall.
export function reveal(buf, F, o, w0, w1) {
  for (const u of [o.u0, o.u1]) q(buf, F, [u, o.v0, w0], [u, head(o, u), w0], [u, head(o, u), w1], [u, o.v0, w1], 's');
  q(buf, F, [o.u0, o.v0, w0], [o.u1, o.v0, w0], [o.u1, o.v0, w1], [o.u0, o.v0, w1], 't');
  const c = cuts(o); for (let i = 0; i < c.length - 1; i++) q(buf, F, [c[i], head(o, c[i]), w0], [c[i + 1], head(o, c[i + 1]), w0], [c[i + 1], head(o, c[i + 1]), w1], [c[i], head(o, c[i]), w1], 't');
}
function lattice(buf, F, o, w, pitch = 0.42) {
  const n = Math.round((o.u1 - o.u0) / pitch), du = (o.u1 - o.u0) / n, m = Math.round((o.v1 - o.v0) / pitch), dv = (o.v1 - o.v0) / m;
  for (let i = 1; i < n; i++) { const u = o.u0 + i * du; fbox(buf, F, u - 0.035, u + 0.035, o.v0, head(o, u), w - 0.05, w + 0.05); }
  for (let j = 1; j <= m; j++) { const v = o.v0 + j * dv; fbox(buf, F, o.u0, o.u1, v - 0.035, v + 0.035, w - 0.04, w + 0.04); }
}

// A gilded winged Victory standing on a globe and holding out a wreath; h is her height.
export function victory(B, x, y, z, h, face = 0) {
  const G = { fine: B.gold, bronze: B.gold, gold: B.gold }, c = Math.cos(face), s = Math.sin(face), r = h * 0.17;
  const W = (a, b, d) => [x + (a * c + d * s) * h, y + 1.9 * r + b * h, z + (-a * s + d * c) * h];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) { // the globe
    const P = (t, p) => [x + r * Math.sin(t) * Math.cos(p), y + r + r * Math.cos(t), z + r * Math.sin(t) * Math.sin(p)];
    const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI, d = (j / 16) * 6.2832, e = ((j + 1) / 16) * 6.2832;
    B.gold.quad(P(a, d), P(b, d), P(b, e), P(a, e));
  }
  statue(G, x, y + 1.9 * r, z, h, face, 'woman');
  for (const sd of [-1, 1]) { // wings: a raised arm, long feathers hanging from it, short ones over their roots
    const arm = (t) => [0.05 + 0.2 * t, 0.8 + 0.24 * Math.sin(t * 1.5)];
    for (const [n, l0, l1, wd, dz] of [[11, 0.26, 0.5, 0.042, 0], [8, 0.13, 0.22, 0.045, 0.018]]) for (let k = 0; k < n; k++) {
      const t = k / (n - 1), p = arm(t), an = -1.45 + 2.15 * t * t, len = l0 + (l1 - l0) * t, dx = Math.cos(an), dy = Math.sin(an);
      const pt = (v, e) => { const g = wd * e * (v < 0.7 ? 0.75 + 0.36 * v : Math.sqrt(Math.max(0, 1 - ((v - 0.7) / 0.3) ** 2))); return W(sd * (p[0] + dx * len * v - dy * g), p[1] + dy * len * v + dx * g, dz - 0.09 - 0.07 * t - 0.05 * v - 0.004 * (k % 2)); };
      for (let i = 0; i < 7; i++) B.gold.quad(pt(i / 7, -1), pt((i + 1) / 7, -1), pt((i + 1) / 7, 1), pt(i / 7, 1));
    }
    for (let i = 0; i < 6; i++) { const p = arm(i / 6), r2 = arm((i + 1) / 6); limb(B.gold, W(sd * p[0], p[1], -0.08 - (0.07 * i) / 6), W(sd * r2[0], r2[1], -0.08 - (0.07 * (i + 1)) / 6), 0.026 * h); }
  }
  const m = [0.24, 0.98, 0.2], R = 0.1; // the wreath, in her raised hand
  limb(B.gold, W(0.13, 0.78, 0.02), W(0.24, 0.88, 0.18), 0.026 * h);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, b = ((i + 1) / 12) * 6.2832; limb(B.gold, W(m[0] + R * Math.cos(a), m[1] + R * Math.sin(a), m[2]), W(m[0] + R * Math.cos(b), m[1] + R * Math.sin(b), m[2]), 0.018 * h); }
}

export function curia(ctx) {
  const B = ctx.bufs, rect = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
  const f = { front: frame([-X, Z], [X, Z], 0, [0, 0]), back: frame([-X, -Z], [X, -Z], 0, [0, 0]), left: frame([-X, -Z], [-X, Z], 0, [0, 0]), right: frame([X, -Z], [X, Z], 0, [0, 0]) };
  const g = { front: frame([-XI, ZI], [XI, ZI], 0, [0, 0], true), back: frame([-XI, -ZI], [XI, -ZI], 0, [0, 0], true), left: frame([-XI, -ZI], [-XI, ZI], 0, [0, 0], true), right: frame([XI, -ZI], [XI, ZI], 0, [0, 0], true) };
  // openings, by their middle; `at` turns them into places along a wall whose middle is at c
  const at = (c, m, hw, v0, v1, more) => ({ u0: c + m - hw, u1: c + m + hw, v0, v1, ...more });
  const DW = 1.65, DH = YF + 6, door = (c) => at(c, 0, DW, YF, DH);
  const front3 = (c) => [-4.9, 0, 4.9].map((m) => at(c, m, 1.5, 11.6, 15.4, { rise: 1.2, flat: 0.75 }));
  const high = (c) => [at(c, 0, 1.2, 16.4, 20, { rise: 1, flat: 0.75 })];
  const YB = 9.4;

  // ---- outside: marble slabs below, courses of white blocks (stucco, in fact) above ----
  panel(B.fine, f.front, 0, 2 * X, -1, YB, [door(X)]); panel(B.ashlar, f.front, 0, 2 * X, YB, H, front3(X));
  panel(B.fine, f.back, 0, 2 * X, -1, YB); panel(B.ashlar, f.back, 0, 2 * X, YB, H, high(X));
  for (const k of ['left', 'right']) { panel(B.fine, f[k], 0, 2 * Z, -1, YB); panel(B.ashlar, f[k], 0, 2 * Z, YB, H, high(Z)); }
  const walls = [['front', X, Z - ZI, front3], ['back', X, Z - ZI, high], ['left', Z, X - XI, high], ['right', Z, X - XI, high]];
  for (const [k, c, t, ops] of walls) for (const o of ops(c)) {
    reveal(B.fine, f[k], o, 0, -t); lattice(B.door, f[k], o, -0.45);
    fbox(B.fine, f[k], o.u0 - 0.3, o.u1 + 0.3, o.v0 - 0.3, o.v0, 0, 0.22);
    for (const [a, b] of [[o.u0 - 0.28, o.u0], [o.u1, o.u1 + 0.28]]) fbox(B.fine, f[k], a, b, o.v0, o.v1, 0, 0.1);
    const e = cuts(o); for (let i = 0; i < e.length - 1; i++) { const a = [e[i], head(o, e[i])], b = [e[i + 1], head(o, e[i + 1])]; q(B.fine, f[k], [a[0], a[1], 0.1], [b[0], b[1], 0.1], [b[0], b[1] + 0.32, 0.1], [a[0], a[1] + 0.32, 0.1]); q(B.fine, f[k], [a[0], a[1] + 0.32, 0.1], [b[0], b[1] + 0.32, 0.1], [b[0], b[1] + 0.32, 0], [a[0], a[1] + 0.32, 0], 't'); }
  }
  // plinth (stopping at the door), string course, and a cornice on brackets
  const base = [[0.3, -1], [0.3, 0.5], [0.22, 0.58], [0.16, 0.8], [0.05, 0.9], [0, 0.95]];
  sweep(B.fine, [[-2.6, Z], [-X, Z], [-X, -Z], [X, -Z], [X, Z], [2.6, Z]], base, false);
  sweep(B.fine, rect, [[0, YB - 0.1], [0.1, YB - 0.04], [0.1, YB + 0.14], [0.24, YB + 0.22], [0.24, YB + 0.36], [0, YB + 0.42]]);
  sweep(B.fine, rect, [[0, H - 1.7], [0.08, H - 1.64], [0.08, H - 1.44], [0, H - 1.38], [0, H - 0.86], [0.16, H - 0.78], [0.16, H - 0.42], [0.86, H - 0.42], [0.86, H - 0.16], [0.95, H - 0.04], [0.95, H], [0, H]]);
  for (const [F, L] of [[f.front, 2 * X], [f.back, 2 * X], [f.left, 2 * Z], [f.right, 2 * Z]]) { const n = Math.round(L / 1.05); for (let i = 0; i <= n; i++) { const u = (i / n) * (L - 0.5) + 0.25; fbox(B.fine, F, u - 0.15, u + 0.15, H - 0.72, H - 0.42, 0.16, 0.74); } }
  // roof, raking cornices, Victories
  const YR = H + 0.4;
  box(B.ashlar, -X, X, H, YR, -Z, Z, { top: false });
  gable(B.roof, B.ashlar, -X, X, YR, -Z, Z, { rise: RISE, over: 1 });
  const yr = (x) => YR - 0.02 + RISE * (1 - Math.abs(x) / X), xe = X + 0.95;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) for (const [t, w0, w1] of [[0.26, 0, 0.95], [0.6, 0, 0.2]]) {
    const z0 = sz * (Z + w0), z1 = sz * (Z + w1);
    B.fine.quad([sx * xe, yr(xe) - t, z1], [0, yr(0) - t, z1], [0, yr(0), z1], [sx * xe, yr(xe), z1]);
    B.fine.quad([sx * xe, yr(xe) - t, z0], [0, yr(0) - t, z0], [0, yr(0) - t, z1], [sx * xe, yr(xe) - t, z1]);
  }
  for (const sz of [-1, 1]) {
    const fc = sz > 0 ? 0 : Math.PI;
    box(B.fine, -0.5, 0.5, yr(0) - 0.4, yr(0) + 0.5, sz * (Z + 0.3) - 0.45, sz * (Z + 0.3) + 0.45); victory(B, 0, yr(0) + 0.5, sz * (Z + 0.3), 2.5, fc);
    for (const sx of [-1, 1]) { const x = sx * (X + 0.35); box(B.fine, x - 0.4, x + 0.4, yr(x) - 0.3, yr(x) + 0.45, sz * (Z + 0.35) - 0.4, sz * (Z + 0.35) + 0.4); victory(B, x, yr(x) + 0.45, sz * (Z + 0.35), 1.9, fc); }
  }
  // the door: steps, frame and small pediment; the bronze leaves stand open into the hall
  const ns = 7, tr = 0.34;
  for (let i = 0; i < ns; i++) box(B.fine, -2.5, 2.5, -1, (YF * (ns - i)) / ns, Z + i * tr, Z + (i + 1) * tr);
  const od = door(X); reveal(B.fine, f.front, od, 0.02, -(Z - ZI));
  for (const [e, wd, pr] of [[0, 0.32, 0.24], [0.32, 0.22, 0.16], [0.54, 0.12, 0.08]]) {
    for (const s of [-1, 1]) { const a = X + s * (DW + e), b = X + s * (DW + e + wd); fbox(B.fine, f.front, Math.min(a, b), Math.max(a, b), YF, DH + e + wd, 0, pr); }
    fbox(B.fine, f.front, X - DW - e, X + DW + e, DH + e, DH + e + wd, 0, pr);
  }
  { const y = DH + 1, w = DW + 1.05; // cornice on two brackets, and the pediment over it
    fbox(B.fine, f.front, X - w + 0.12, X + w - 0.12, y - 0.32, y, 0, 0.3); fbox(B.fine, f.front, X - w, X + w, y, y + 0.22, 0, 0.62);
    for (const s of [-1, 1]) { const u = X + s * (w - 0.25); fbox(B.fine, f.front, u - 0.14, u + 0.14, y - 1, y - 0.3, 0, 0.26); fbox(B.fine, f.front, u - 0.14, u + 0.14, y - 0.55, y, 0.26, 0.48); }
    const P = (u, v, d) => f.front.P(u, v, d), rs = 0.85; B.fine.tri(P(X - w, y + 0.22, 0.2), P(X + w, y + 0.22, 0.2), P(X, y + 0.22 + rs, 0.2));
    for (const s of [-1, 1]) { const a = [X + s * w, y + 0.22], b = [X, y + 0.22 + rs]; for (const [d0, d1, h0, h1] of [[0.62, 0.62, 0, 0.2], [0, 0.62, 0.2, 0.2], [0.2, 0.62, 0, 0]]) B.fine.quad(P(a[0], a[1] + h0, d0), P(b[0], b[1] + h0, d0), P(b[0], b[1] + h1, d1), P(a[0], a[1] + h1, d1)); }
  }
  for (const s of [-1, 1]) {
    const a = s * DW, b = s * (DW - 0.11), l = Math.min(a, b), r = Math.max(a, b), z0 = ZI - DW + 0.02, z1 = ZI + 0.02;
    box(B.door, l, r, YF + 0.03, DH - 0.03, z0, z1);
    for (let k = 0; k < 4; k++) { // sunk panels with studs, on both faces
      const v0 = YF + 0.3 + k * 1.42, v1 = v0 + 1.2;
      box(B.door, l - 0.035, r + 0.035, v0, v1, z0 + 0.2, z1 - 0.2, { bottom: true }); box(B.door, l - 0.07, r + 0.07, v0 + 0.16, v1 - 0.16, z0 + 0.36, z1 - 0.36, { bottom: true });
      for (let j = 0; j < 5; j++) { const z = z0 + 0.12 + (j * (z1 - z0 - 0.24)) / 4; box(B.gold, l - 0.05, r + 0.05, v0 - 0.15, v0 - 0.07, z - 0.04, z + 0.04, { bottom: true }); }
    }
  }

  // ---- the hall ----
  const Y1 = YF + 4.4, Y2 = YF + 14, niches = (c) => [-7.4, 0, 7.4].map((m, i) => at(c, m, 0.85, YF + 5.4, YF + (i === 1 ? 7.9 : 8.6), i === 1 ? { rise: 0.85, flat: 1 } : {}));
  const inner = [['front', XI, [door(XI)], [], front3(XI)], ['back', XI, [], [], high(XI)], ['left', ZI, [], niches(ZI), high(ZI)], ['right', ZI, [], niches(ZI), high(ZI)]];
  for (const [k, c, low, mid, top] of inner) {
    const F = g[k], L = 2 * c;
    // marble veneer to two thirds of the height, plain stucco above
    const hall = k === 'front' ? [[YF, Y1, []], [Y1, DH + 0.4, []]] : [[YF, Y1, []]];
    if (k === 'front') { panel(B.giallo, F, 0, L, YF, DH + 0.4, low); panel(B.inner, F, 0, L, DH + 0.4, H, top); } else {
      panel(B.giallo, F, 0, L, hall[0][0], Y1, low); panel(B.inner, F, 0, L, Y1, Y2, mid); panel(B.inner, F, 0, L, Y2, YC, top);
    }
    const free = (a, b, v0, v1) => ![...low, ...mid, ...top].some((o) => a < o.u1 + 0.5 && b > o.u0 - 0.5 && v0 < o.v1 + (o.rise ?? 0) + 0.7 && v1 > o.v0 - 0.7);
    const n = Math.round(L / 2.1), bw = L / n;
    for (let i = 0; i < n; i++) {
      const a = i * bw + 0.24, b = (i + 1) * bw - 0.24;
      for (const [v0, v1] of [[YF + 1, Y1 - 0.45], [YF + 10.2, Y2 - 0.7]]) if (free(a, b, v0, v1)) { fbox(B.inner, F, a, b, v0, v1, 0, 0.03); fbox(B.pavon, F, a + 0.13, b - 0.13, v0 + 0.13, v1 - 0.13, 0, 0.045); }
    }
    const strip = (v, h, d) => { const o = low[0]; if (o && v < o.v1 + 0.5) { fbox(B.inner, F, 0, o.u0 - 0.1, v, v + h, 0, d); fbox(B.inner, F, o.u1 + 0.1, L, v, v + h, 0, d); } else fbox(B.inner, F, 0, L, v, v + h, 0, d); };
    strip(YF, 0.45, 0.1); strip(YF + 0.45, 0.12, 0.06); strip(Y1 - 0.1, 0.16, 0.12); strip(Y1 + 0.06, 0.1, 0.2);
    if (k !== 'front') { strip(Y2 - 0.3, 0.2, 0.14); strip(Y2 - 0.1, 0.16, 0.34); }
    strip(YC - 0.7, 0.3, 0.16); strip(YC - 0.4, 0.4, 0.45);
    // niches framed by little columns on brackets, the middle one arched
    for (const o of mid) {
      const um = (o.u0 + o.u1) / 2, t = o.v1 + (o.rise ?? 0);
      reveal(B.inner, F, o, 0, -0.85); const e = cuts(o); for (let i = 0; i < e.length - 1; i++) q(B.pavon, F, [e[i], o.v0, -0.85], [e[i + 1], o.v0, -0.85], [e[i + 1], head(o, e[i + 1]), -0.85], [e[i], head(o, e[i]), -0.85]);
      for (const s of [-1, 1]) {
        const u = um + s * 1.17; fbox(B.inner, F, u - 0.18, u + 0.18, o.v0 - 0.5, o.v0 - 0.2, 0, 0.34);
        limb(B.giallo, F.P(u, o.v0 - 0.05, 0.24), F.P(u, t + 0.05, 0.24), 0.11); fbox(B.inner, F, u - 0.17, u + 0.17, t + 0.03, t + 0.2, 0, 0.38);
      }
      fbox(B.inner, F, um - 1.42, um + 1.42, o.v0 - 0.2, o.v0, 0, 0.44); fbox(B.inner, F, um - 1.38, um + 1.38, t + 0.2, t + 0.42, 0, 0.4); fbox(B.inner, F, um - 1.5, um + 1.5, t + 0.42, t + 0.54, 0, 0.56);
      if (o.rise) { const ap = F.P(um, t + 1.2, 0.3); B.inner.tri(F.P(um - 1.5, t + 0.54, 0.3), F.P(um + 1.5, t + 0.54, 0.3), ap); for (const s of [-1, 1]) B.inner.quad(F.P(um + s * 1.5, t + 0.54, 0), F.P(um + s * 1.5, t + 0.54, 0.56), F.P(um, t + 1.24, 0.56), F.P(um, t + 1.24, 0)); }
      const p = F.P(um, o.v0, -0.4); statue(B, p[0], p[1], p[2], 2.15, k === 'left' ? Math.PI / 2 : -Math.PI / 2, o.rise ? 'general' : 'magistrate');
    }
  }
  // two doors at the back, towards the Forum of Caesar
  for (const m of [-6.7, 6.7]) {
    const c = XI + m, w = 0.95, t = YF + 3.5; fbox(B.inner, g.back, c - w - 0.3, c + w + 0.3, YF, t + 0.3, 0, 0.14); fbox(B.inner, g.back, c - w - 0.45, c + w + 0.45, t + 0.3, t + 0.5, 0, 0.34);
    for (const s of [-1, 1]) { const a = s < 0 ? c - w : c + 0.02, b = s < 0 ? c - 0.02 : c + w; fbox(B.door, g.back, a, b, YF, t, 0, 0.18); for (let i = 0; i < 3; i++) fbox(B.door, g.back, a + 0.16, b - 0.16, YF + 0.25 + i * 1.08, YF + 1.15 + i * 1.08, 0.18, 0.23); }
  }
  // ceiling of gilded coffers; inlaid floor down the middle
  B.coffer.quad([-XI, YC, -ZI], [XI, YC, -ZI], [XI, YC, ZI], [-XI, YC, ZI]);
  const SX = 4.6, ZS0 = -9, ZS1 = 11.8, ZP = -8.4;
  B.floor.quad([-SX, YF, ZI], [SX, YF, ZI], [SX, YF, ZP], [-SX, YF, ZP]);
  B.inner.quad([-XI, YF, ZP], [XI, YF, ZP], [XI, YF, -ZI], [-XI, YF, -ZI]);
  for (const s of [-1, 1]) B.inner.quad([s * SX, YF, ZI], [s * XI, YF, ZI], [s * XI, YF, ZP], [s * SX, YF, ZP]);
  // three broad low steps along each side, with the senators' benches
  const tiers = [[4.6, 0.2], [5.95, 0.4], [7.3, 0.6]];
  for (const s of [-1, 1]) tiers.forEach(([x0, h], i) => {
    const x1 = i < 2 ? tiers[i + 1][0] : XI, a = Math.min(s * x0, s * x1), b = Math.max(s * x0, s * x1), y = YF + h;
    box(i % 2 ? B.giallo : B.pavon, a, b, YF, y - 0.04, ZS0, ZS1, { top: false });
    box(B.inner, a - (s < 0 ? 0 : 0.03), b + (s < 0 ? 0.03 : 0), y - 0.04, y, ZS0 - 0.03, ZS1 + 0.03);
    const xb = s * (x0 + 0.85), n = 6, L = (ZS1 - ZS0) / n;
    for (let k = 0; k < n; k++) {
      const z0 = ZS0 + k * L + 0.22, z1 = ZS0 + (k + 1) * L - 0.22;
      box(B.wood, xb - 0.2, xb + 0.2, y + 0.38, y + 0.44, z0, z1, { bottom: true });
      for (const z of [z0 + 0.2, (z0 + z1) / 2, z1 - 0.2]) box(B.wood, xb - 0.16, xb + 0.16, y, y + 0.38, z - 0.04, z + 0.04);
    }
  });
  // the president's platform, two chairs of office, and the altar and statue of Victory
  box(B.inner, -4.2, 4.2, YF, YF + 0.2, -ZI, -8.7); box(B.pavon, -3.8, 3.8, YF + 0.2, YF + 0.4, -ZI, -9.1);
  for (const x of [-1.5, 1.5]) { // folding stools with crossed legs
    const y = YF + 0.4, z = -10; box(B.wood, x - 0.32, x + 0.32, y + 0.5, y + 0.56, z - 0.22, z + 0.22, { bottom: true });
    for (const dz of [-0.18, 0.18]) for (const s of [-1, 1]) limb(B.gold, [x - s * 0.28, y, z + dz], [x + s * 0.28, y + 0.5, z + dz], 0.025);
  }
  const ped = (x, z, a, b, y, h) => { const r = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]; box(B.inner, x - a, x + a, y, y + h, z - b, z + b); sweep(B.inner, r, [[0.14, y], [0.14, y + 0.16], [0.03, y + 0.28], [0, y + 0.3]]); sweep(B.inner, r, [[0, y + h - 0.24], [0.12, y + h - 0.1], [0.14, y + h], [0, y + h]]); };
  ped(0, -11.6, 0.75, 0.7, YF + 0.4, 2); victory(B, 0, YF + 2.4, -11.6, 2.3);
  ped(0, -7.4, 0.62, 0.45, YF, 1.1);

  // ---- what you can walk on, and what stops you ----
  ctx.custom(21, (x, z) => {
    const ax = Math.abs(x);
    if (ax > X || Math.abs(z) > Z) { if (ax > 2.5 || z < Z || z > Z + ns * tr) return -Infinity; return (YF * (ns - Math.floor((z - Z) / tr))) / ns; }
    if (ax < DW - 0.1 && z >= ZI - DW) return YF;
    if (ax > XI || Math.abs(z) > ZI) return H;
    if (ax < 0.9 && z < -10.8) return YF + 2.4;
    if (ax < 0.75 && Math.abs(z + 7.4) < 0.6) return YF + 1.1;
    if (ax < 4.2 && z < -8.7) return YF + (ax < 3.8 && z < -9.1 ? 0.4 : 0.2);
    if (ax > SX && z > ZS0 && z < ZS1) {
      const i = ax > 7.3 ? 2 : ax > 5.95 ? 1 : 0, L = (ZS1 - ZS0) / 6, u = (z - ZS0) % L;
      return YF + tiers[i][1] + (Math.abs(ax - tiers[i][0] - 0.85) < 0.2 && u > 0.22 && u < L - 0.22 ? 0.44 : 0); // up onto a bench, not through it
    }
    if (ax < DW + 0.08 && z > ZI - DW) return DH;
    return YF;
  });
  ctx.custom(21, (x, z) => (Math.abs(x) > X || Math.abs(z) > Z ? -Infinity : YR + RISE * (1 - Math.abs(x) / X)), 3.4); // the roof
}
