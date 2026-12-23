import * as THREE from 'three';
import { box, sweep, statue, limb } from './geobuf.js';
import { ramGeometry } from './builders.js';
import { eastSquare } from './forumeast.js';

// What stood in the open square of the Forum. Its axis runs along local z, with the Rostra at the
// +z end; -x is the side of the Curia and the Basilica Aemilia, +x that of the Basilica Julia.

const ring = (r, n = 28) => Array.from({ length: n }, (_, i) => [r * Math.cos((-i / n) * Math.PI * 2), r * Math.sin((-i / n) * Math.PI * 2)]);
const rect = (a, b) => [[-a, b], [a, b], [a, -b], [-a, -b]];

// A moulded pedestal with a bronze inscription plate on its front.
function pedestal(ctx, a, b, h) {
  const B = ctx.bufs;
  box(B.fine, -a - 0.3, a + 0.3, -0.3, 0.2, -b - 0.3, b + 0.3); box(B.ashlar, -a, a, 0.2, h, -b, b);
  sweep(B.fine, rect(a, b), [[0.16, 0.2], [0.16, 0.34], [0.08, 0.42], [0.03, 0.52], [0, 0.54]]);
  sweep(B.fine, rect(a, b), [[0, h - 0.26], [0.05, h - 0.2], [0.13, h - 0.12], [0.13, h], [0, h]]);
  box(B.cast, -a * 0.72, a * 0.72, h * 0.42, h * 0.76, b, b + 0.025);
  ctx.solid(-a - 0.3, a + 0.3, -b - 0.3, b + 0.3, h + 1.5);
}

// Capital letters as strokes on a grid 1 wide and 1.4 high.
export const LETTERS = {
  B: [[0, 0, 0, 1.4], [0, 1.4, 0.6, 1.3], [0.6, 1.3, 0.6, 0.8], [0.6, 0.8, 0, 0.72], [0.6, 0.76, 0.72, 0.4], [0.72, 0.4, 0.6, 0.08], [0.6, 0.08, 0, 0]], C: [[0.95, 1.2, 0.5, 1.4], [0.5, 1.4, 0.05, 0.95], [0.05, 0.95, 0.05, 0.45], [0.05, 0.45, 0.5, 0], [0.5, 0, 0.95, 0.2]],
  G: [[0.95, 1.2, 0.5, 1.4], [0.5, 1.4, 0.05, 0.95], [0.05, 0.95, 0.05, 0.45], [0.05, 0.45, 0.5, 0], [0.5, 0, 0.95, 0.15], [0.95, 0.15, 0.95, 0.6]], M: [[0, 0, 0.15, 1.4], [0.15, 1.4, 0.55, 0.2], [0.55, 0.2, 0.95, 1.4], [0.95, 1.4, 1.1, 0]],
  O: [[0.5, 1.4, 0.05, 0.95], [0.05, 0.95, 0.05, 0.45], [0.05, 0.45, 0.5, 0], [0.5, 0, 0.95, 0.45], [0.95, 0.45, 0.95, 0.95], [0.95, 0.95, 0.5, 1.4]], Q: [[0.5, 1.4, 0.05, 0.95], [0.05, 0.95, 0.05, 0.45], [0.05, 0.45, 0.5, 0], [0.5, 0, 0.95, 0.45], [0.95, 0.45, 0.95, 0.95], [0.95, 0.95, 0.5, 1.4], [0.55, 0.3, 1.05, -0.2]],
  T: [[0.45, 0, 0.45, 1.4], [0, 1.4, 0.9, 1.4]], X: [[0, 0, 0.95, 1.4], [0, 1.4, 0.95, 0]],
  A: [[0, 0, 0.5, 1.4], [0.5, 1.4, 1, 0], [0.22, 0.5, 0.78, 0.5]], D: [[0, 0, 0, 1.4], [0, 1.4, 0.6, 1.3], [0.6, 1.3, 0.95, 0.7], [0.95, 0.7, 0.6, 0.1], [0.6, 0.1, 0, 0]],
  E: [[0, 0, 0, 1.4], [0, 0, 0.7, 0], [0, 0.72, 0.6, 0.72], [0, 1.4, 0.7, 1.4]], F: [[0, 0, 0, 1.4], [0, 0.72, 0.6, 0.72], [0, 1.4, 0.7, 1.4]], I: [[0.2, 0, 0.2, 1.4]], L: [[0, 0, 0, 1.4], [0, 0, 0.7, 0]],
  H: [[0, 0, 0, 1.4], [0.8, 0, 0.8, 1.4], [0, 0.72, 0.8, 0.72]],
  N: [[0, 0, 0, 1.4], [0, 1.4, 0.9, 0], [0.9, 0, 0.9, 1.4]], P: [[0, 0, 0, 1.4], [0, 1.4, 0.65, 1.3], [0.65, 1.3, 0.65, 0.75], [0.65, 0.75, 0, 0.65]],
  R: [[0, 0, 0, 1.4], [0, 1.4, 0.65, 1.3], [0.65, 1.3, 0.65, 0.78], [0.65, 0.78, 0, 0.7], [0.3, 0.7, 0.8, 0]], S: [[0.05, 0.1, 0.5, 0], [0.5, 0, 0.75, 0.35], [0.75, 0.35, 0.1, 1], [0.1, 1, 0.3, 1.4], [0.3, 1.4, 0.75, 1.3]],
  V: [[0, 1.4, 0.5, 0], [0.5, 0, 1, 1.4]],
};
export const WIDE = { M: 1.15, B: 0.8, X: 0.95, T: 0.9, I: 0.4, E: 0.75, F: 0.75, L: 0.75, P: 0.75, S: 0.8, R: 0.85, ' ': 0.55 };

// Bronze letters let into the paving, to be read by someone facing +z.
function pavingText(ctx, text, z, s) {
  const total = [...text].reduce((t, c) => t + (WIDE[c] ?? 1) + 0.28, 0) * s;
  let u = -total / 2;
  for (const c of text) {
    for (const [a, b, d, e] of LETTERS[c] ?? []) {
      const l = Math.hypot(d - a, e - b), nx = (-(e - b) / l) * 0.075, ny = ((d - a) / l) * 0.075, P = (x, y) => [-(u + x * s), 0.02, z + y * s];
      ctx.bufs.bronze.quad(P(a + nx, b + ny), P(a - nx, b - ny), P(d - nx, e - ny), P(d + nx, e + ny));
    }
    u += ((WIDE[c] ?? 1) + 0.28) * s;
  }
}

// A low fence of marble posts and rails round a rectangle.
function fence(ctx, a, b) {
  const B = ctx.bufs, c = rect(a, b);
  c.forEach((p, i) => {
    const q = c[(i + 1) % 4], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.3);
    for (let k = 0; k < n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; box(B.fine, x - 0.09, x + 0.09, -0.2, 0.95, z - 0.09, z + 0.09); box(B.fine, x - 0.12, x + 0.12, 0.95, 1.02, z - 0.12, z + 0.12, { bottom: true }); }
    for (const y of [0.4, 0.8]) box(B.fine, Math.min(p[0], q[0]) - 0.035, Math.max(p[0], q[0]) + 0.035, y, y + 0.08, Math.min(p[1], q[1]) - 0.035, Math.max(p[1], q[1]) + 0.035, { bottom: true });
    ctx.solid(Math.min(p[0], q[0]) - 0.1, Math.max(p[0], q[0]) + 0.1, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + 0.1, 1.6);
  });
}

function altar(ctx) {
  const B = ctx.bufs;
  box(B.fine, -1, 1, -0.3, 0.18, -0.8, 0.8); box(B.fine, -0.6, 0.6, 0.18, 1.1, -0.42, 0.42);
  sweep(B.fine, rect(0.6, 0.42), [[0.12, 0.18], [0.12, 0.27], [0, 0.38]]); sweep(B.fine, rect(0.6, 0.42), [[0, 0.95], [0.12, 1.05], [0.12, 1.14], [-0.4, 1.14]]);
  for (const s of [-1, 1]) limb(B.fine, [s * 0.58, 1.2, -0.5], [s * 0.58, 1.2, 0.5], 0.1);
  ctx.solid(-0.8, 0.8, -0.6, 0.6, 1.8);
}

export function forumSquare(ctx) {
  const B = ctx.bufs, G = { fine: B.gold, bronze: B.gold, gold: B.gold }, C = { fine: B.cast, bronze: B.cast, gold: B.cast };
  const at = (x, z, r, fn) => { ctx.push(x, z, r); fn(); ctx.pop(); };
  const rider = (m, who = 'mounted') => { pedestal(ctx, 0.8, 1.6, 2.3); for (const part of ['horse', who]) statue(m, 0, 2.3, 0, 1.2, 0, part); };
  const standing = (role, m = B, h = 2.1) => { pedestal(ctx, 0.55, 0.55, 1.6); statue(m, 0, 1.6, 0, h, 0, role); };
  const onColumn = (role) => {
    pedestal(ctx, 0.95, 0.95, 1.9); ctx.column(0, 1.9, 0, 8.5, 1, 2, true);
    box(B.fine, -0.45, 0.45, 10.4, 10.75, -0.45, 0.45, { bottom: true }); statue(G, 0, 10.75, 0, 2.4, 0, role);
  };

  // honorary statues along both long sides, looking in over the square
  const S = -Math.PI / 2, N = Math.PI / 2, X = 24;
  [[-52, () => standing('magistrate')], [-44, () => rider(C, 'caesar')], [-35, () => standing('general')], [-26, () => onColumn('general')], [-17, () => standing('magistrate', C)],
    [-8, () => rider(G, 'trajan')], [1, () => standing('magistrate')], [10, () => onColumn('magistrate')], [19, () => standing('general')], [28, () => rider(C)], [37, () => standing('magistrate')]].forEach(([z, f]) => at(X, z, S, f));
  [[-50, () => standing('magistrate', C)], [-40, () => standing('woman')], [-30, () => rider(C, 'caesar')], [-19, () => standing('magistrate')], [-9, () => standing('general')], [2, () => rider(G)], [13, () => standing('magistrate', C)]].forEach(([z, f]) => at(-X, z, N, f));

  // the Lacus Curtius: a kerbed, uneven plot of old tufa paving with a round well-head and altars
  at(-5, 6, 0.12, () => {
    const p = [[-5, 4.4], [4.6, 3.6], [4.2, -3.8], [-4.4, -4.6]];
    sweep(B.travertine, p, [[0.35, -0.2], [0.35, 0.16], [-0.25, 0.16], [-0.25, 0.04]]);
    B.stone.quad([p[0][0], 0.06, p[0][1]], [p[1][0], 0.06, p[1][1]], [p[2][0], 0.06, p[2][1]], [p[3][0], 0.06, p[3][1]]);
    ctx.push(-1.6, 0); sweep(B.fine, ring(0.85), [[0.12, 0], [0.12, 0.12], [0, 0.2], [0, 0.8], [0.1, 0.9], [0.1, 1], [-0.2, 1], [-0.2, 0.3]]); sweep(B.void, ring(0.7), [[0, 0.35], [-0.7, 0.35]]); ctx.solid(-0.9, 0.9, -0.9, 0.9, 1.6); ctx.pop();
    at(2.2, -1.4, 0.3, () => altar(ctx)); at(2, 1.8, -0.2, () => altar(ctx));
  });

  // the fig, the olive and the vine that grew in the middle of the square, with Marsyas beside them
  at(11, 24, 0, () => {
    fence(ctx, 3.2, 2.6);
    sweep(B.travertine, rect(3, 2.4), [[0.4, -0.2], [0.4, 0.1], [0, 0.1], [0, 0.03]]);
    B.soil.quad([-3, 0.05, 2.4], [3, 0.05, 2.4], [3, 0.05, -2.4], [-3, 0.05, -2.4]);
    for (const x of [1.9, 2.7]) for (const z of [-1.3, 0.7]) limb(B.wood, [x, 0, z], [x, 2.2, z], 0.05);
    for (const x of [1.9, 2.7]) limb(B.wood, [x, 2.2, -1.5], [x, 2.2, 0.9], 0.045);
    for (const [kind, x, z, s] of [['fig', -1.6, 0.4, 0.72], ['olive', 0.5, -0.9, 0.85], ['vine', 2.3, -0.3, 0.5]]) { const p = ctx.toWorld(x, 0, z); ctx.plants.push([kind, p[0], p[1], p[2], s]); }
  });
  at(5.2, 24, Math.PI, () => { pedestal(ctx, 0.6, 0.6, 1.5); statue(C, 0, 1.5, 0, 2, 0, 'marsyas'); });

  // the praetor's tribunal: a low platform with his folding chair, and benches for the parties
  const tribunal = () => {
    box(B.ashlar, -3.2, 3.2, -0.3, 0.95, -2, 2); sweep(B.fine, rect(3.2, 2), [[0, 0.8], [0.1, 0.88], [0.1, 0.98], [-0.3, 0.98]]); ctx.solid(-3.2, 3.2, -2, 2, 0.95);
    for (let i = 0; i < 4; i++) { box(B.fine, 3.2 + (3 - i) * 0.32, 3.52 + (3 - i) * 0.32, -0.2, 0.19 * (i + 1), -0.8, 0.8); ctx.solid(3.2 + (3 - i) * 0.32, 3.52 + (3 - i) * 0.32, -0.8, 0.8, 0.19 * (i + 1)); }
    for (const z of [-0.65, -0.25]) for (const s of [-1, 1]) { limb(B.cast, [s * 0.3, 0.98, z], [0, 1.26, z], 0.022); limb(B.cast, [0, 1.26, z], [-s * 0.3, 1.5, z], 0.022); }
    box(B.awningRed, -0.34, 0.34, 1.5, 1.57, -0.72, -0.18, { bottom: true });
    for (const [x, z] of [[-1.6, 3.6], [1.6, 3.6], [-1.6, 4.8], [1.6, 4.8]]) { box(B.wood, x - 1.1, x + 1.1, 0.4, 0.46, z - 0.17, z + 0.17, { bottom: true }); for (const s of [-1, 1]) box(B.wood, x + s * 0.9 - 0.04, x + s * 0.9 + 0.04, 0, 0.4, z - 0.14, z + 0.14); ctx.solid(x - 1.1, x + 1.1, z - 0.17, z + 0.17, 0.46); }
  };
  at(-9, 29, Math.PI, tribunal);
  eastSquare(ctx, { pedestal, altar, tribunal });

  // the name of the praetor who relaid the paving
  pavingText(ctx, 'L NAEVIVS L F SVRDINVS PR', 37, 0.32);

  // the column of Duilius, hung with the rams of captured ships
  at(-15, 47, 2.6, () => {
    pedestal(ctx, 0.95, 0.95, 2); ctx.column(0, 2, 0, 6.4, 0.95, 0);
    const m = [], mt = new THREE.Matrix4(), r = new THREE.Matrix4();
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.push([s, 3.5 + i * 1.35]);
    const rams = new THREE.InstancedMesh(ramGeometry(), ctx.M.cast, m.length);
    m.forEach(([s, y], i) => rams.setMatrixAt(i, mt.makeRotationY((s * Math.PI) / 2).setPosition(s * 0.38, y, 0).multiply(r.makeScale(0.75, 0.75, 0.75)).premultiply(ctx.matrix)));
    rams.castShadow = rams.receiveShadow = true; rams.name = 'rams'; rams.computeBoundingSphere(); ctx.extras.push(rams);
    box(B.fine, -0.42, 0.42, 8.4, 8.65, -0.42, 0.42, { bottom: true }); statue(C, 0, 8.65, 0, 2, 0, 'general');
  });

  // the Golden Milestone, by the end of the Rostra
  at(19.5, 58, 0, () => {
    sweep(B.fine, ring(1.5), [[0.2, -0.3], [0.2, 0.22], [0, 0.22], [0, 0.4], [-0.12, 0.5], [-0.12, 1.05], [0, 1.15], [0, 1.3], [-0.95, 1.3]]);
    sweep(B.gold, ring(0.575), [[0.12, 1.3], [0.12, 1.45], [0, 1.6], [0, 4.7], [0.08, 4.78], [0.08, 4.95], [0, 5], [-0.57, 5.12]]);
    for (let l = 0; l < 14; l++) for (let k = 0; k < 40; k++) { // the names of cities and their distances
      if ((k * 7 + l * 3) % 11 < 2) continue;
      const t = (k / 40) * 6.283, c = Math.cos(t), s = Math.sin(t), y = 4.4 - l * 0.19, w = 0.028, P = (o, v) => [c * 0.583 - s * o, v, s * 0.583 + c * o];
      B.cast.quad(P(-w, y), P(w, y), P(w, y + 0.1), P(-w, y + 0.1));
    }
    ctx.solid(-1.35, 1.35, -1.35, 1.35, 3);
  });

  // the Black Stone, in front of the Curia
  at(-21, 40, 0, () => {
    B.black.quad([-1.75, 0.03, 2], [1.75, 0.03, 2], [1.75, 0.03, -2], [-1.75, 0.03, -2]);
    for (const [x0, x1, z0, z1] of [[-2, -1.8, -2.2, 2.2], [1.8, 2, -2.2, 2.2], [-1.8, 1.8, -2.2, -2]]) { box(B.fine, x0, x1, -0.2, 0.85, z0, z1); ctx.solid(x0, x1, z0, z1, 1.5); }
  });
}
