import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { altarTop } from './cella.js';
import { stall } from './forumeast.js';
import { modeller, plinth } from './holitorium.js';
import { trough } from './city.js';

// The cattle market by the river, and the port behind it. The Great Altar of Hercules, the bronze bull from
// Aegina and the statue of Vertumnus are recorded by ancient writers; their looks, and everything else here, are restored.

const both = [-1, 1], HIDES = ['#4e2f1d', '#8f7a58', '#33211a', '#a3937a'];
const cast = (B) => ({ fine: B.cast, bronze: B.cast, gold: B.gold });
const add = (ctx, mesh) => { mesh.castShadow = mesh.receiveShadow = true; ctx.extras.push(mesh); };

// An ox or bull, 1.45 m at the shoulder, facing +z. `down`: grazing.
function ox({ bull = false, down = 0 } = {}) {
  const { g, ball, tube } = modeller(), hy = 1.38 - down * 0.85, hz = 1.42 - down * 0.05;
  ball(0.44, 0.8, 0.92, 1.75, 0, 1.0, -0.2); ball(0.42, bull ? 0.92 : 0.8, 1.05, 0.95, 0, 1.08, 0.45); ball(0.38, 0.92, 0.92, 0.95, 0, 1.06, -0.72); // barrel, shoulders, rump
  tube([[0, 1.15, 0.5], [0, (1.24 + hy) / 2, 0.95], [0, hy, hz - 0.12]], bull ? 0.36 : 0.29, 0.17); tube([[0, 0.92, 0.55], [0, 0.72, 0.85], [0, hy - 0.22, hz - 0.18]], 0.13, 0.06); // neck, dewlap
  ball(0.2, 0.85, 0.95, 0.95, 0, hy + 0.02, hz); tube([[0, hy, hz], [0, hy - 0.16, hz + 0.2], [0, hy - 0.3, hz + 0.36]], 0.17, 0.1); ball(0.11, 1, 0.8, 0.8, 0, hy - 0.31, hz + 0.37);
  for (const s of both) {
    tube([[s * 0.1, hy + 0.14, hz], [s * 0.34, hy + 0.18, hz + 0.04], [s * 0.42, hy + 0.42, hz + 0.1]], 0.05, 0.012, 8); ball(0.11, 1.2, 0.45, 0.6, s * 0.26, hy + 0.05, hz - 0.05);
    tube([[s * 0.22, 0.95, 0.5], [s * 0.21, 0.5, 0.56], [s * 0.21, 0.28, 0.52], [s * 0.21, 0.02, 0.54]], 0.17, 0.06); tube([[s * 0.22, 0.95, -0.78], [s * 0.23, 0.55, -0.7], [s * 0.22, 0.36, -0.86], [s * 0.22, 0.02, -0.8]], 0.2, 0.06);
    for (const z of [0.56, -0.78]) ball(0.085, 1, 0.7, 1.2, s * 0.215, 0.05, z);
  }
  tube([[0, 1.22, -1.0], [0, 1.0, -1.14], [0, 0.5, -1.12]], 0.035, 0.03); ball(0.06, 1, 1.9, 1, 0, 0.44, -1.12);
  return mergeGeometries(g);
}

// ---------- goods ----------

// Jars, all copies of one shape: `list` holds [x, y, z, lean] in the present frame.
let JAR = null;
function jars(ctx, list) {
  JAR ??= new THREE.LatheGeometry([[0, 0], [0.04, 0.02], [0.07, 0.14], [0.17, 0.42], [0.19, 0.62], [0.13, 0.78], [0.06, 0.86], [0.06, 1.0], [0.08, 1.04], [0.045, 1.04]].map(([a, b]) => new THREE.Vector2(a, b)), 9);
  const m = new THREE.InstancedMesh(JAR.clone(), ctx.M.roofFlat, list.length), M = new THREE.Matrix4(), R = new THREE.Matrix4();
  list.forEach(([x, y, z, lean = 0], i) => { M.makeTranslation(x, y, z).multiply(R.makeRotationZ(lean)); m.setMatrixAt(i, M.premultiply(ctx.matrix)); });
  m.computeBoundingSphere(); add(ctx, m);
}
const rack = (x, z, nx, nz, y = 0, out = []) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([x + (i - (nx - 1) / 2) * 0.42 + (j % 2) * 0.12, y, z + (j - (nz - 1) / 2) * 0.4, ((i * 7 + j * 3) % 5 - 2) * 0.03]); return out; };
function sacks(ctx, x, z, n, k = 3) { for (let r = 0; r < k; r++) for (let i = 0; i < n - r; i++) for (const e of [0, 1]) limb(ctx.bufs[(i + r) % 3 ? 'awning' : 'sand'], [x + (i - (n - 1 - r) / 2) * 0.6, 0.24 + r * 0.42, z - 0.85 + e * 0.9], [x + (i - (n - 1 - r) / 2) * 0.6, 0.24 + r * 0.42, z - 0.05 + e * 0.9], 0.27); }
function crates(ctx, x, z) { const B = ctx.bufs; for (const [a, b, s, y] of [[0, 0, 0.55, 0], [1.15, 0.1, 0.5, 0], [0.4, 1.15, 0.5, 0], [0.45, 0.35, 0.42, 1.1]]) box(B.plank, x + a - s, x + a + s, y, y + s * 2, z + b - s, z + b + s); }

// A two-wheeled cart with its shaft on the ground, facing +z.
function cart(ctx, load) {
  const B = ctx.bufs, g = [];
  box(B.wood, -0.75, 0.75, 0.78, 0.86, -1.25, 1.25, { bottom: true }); for (const s of both) { box(B.plank, s * 0.75 - 0.04, s * 0.75 + 0.04, 0.86, 1.3, -1.25, 1.25); limb(B.wood, [s * 0.28, 0.8, 1.2], [s * 0.1, 0.12, 3.1], 0.05); }
  box(B.plank, -0.75, 0.75, 0.86, 1.3, -1.29, -1.21); limb(B.wood, [-1, 0.6, 0], [1, 0.6, 0], 0.06);
  for (const s of both) {
    const rim = new THREE.TorusGeometry(0.55, 0.06, 6, 20); rim.rotateY(Math.PI / 2); rim.translate(s * 0.92, 0.6, 0); g.push(rim);
    for (let k = 0; k < 4; k++) { const sp = new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5); sp.rotateX((k * Math.PI) / 4); sp.translate(s * 0.92, 0.6, 0); g.push(sp); }
  }
  add(ctx, new THREE.Mesh(mergeGeometries(g).applyMatrix4(ctx.matrix), ctx.M.wood)); ctx.solid(-1, 1, -1.3, 1.3, 1.3);
  if (load === 'jars') jars(ctx, rack(0, 0, 3, 5, 0.86)); else if (load) { for (let i = 0; i < 3; i++) limb(B.awning, [-0.5 + i * 0.5, 1.1, -0.9], [-0.5 + i * 0.5, 1.1, 0.8], 0.24); }
}

// ---------- the market ----------

export function boarium(ctx) {
  const B = ctx.bufs, T = ctx.terrain, on = (x, z, a, fn) => { ctx.begin(x, T.h(x, z), z, a); fn(); };
  const herd = HIDES.map(() => []), shapes = [ox(), ox({ down: 1 })], M = new THREE.Matrix4();
  const beast = (x, z, a, i, down) => { ctx.push(x, z, a); herd[i % 4].push(shapes[down ? 1 : 0].clone().applyMatrix4(ctx.matrix)); ctx.solid(-0.4, 0.4, -1.1, 1.6, 1.4); ctx.pop(); };

  // The Great Altar: a block of tufa as big as a house, with a stair up its front.
  on(-531, 361, Math.PI, () => {
    const H = 2.6, a = 10.8, b = 7.2, z1 = b - 4.4, n = 13;
    box(B.peperino, -a, a, 0, H, -b, z1); box(B.travertine, -a - 0.2, a + 0.2, H, H + 0.3, -b - 0.2, z1, { bottom: true }); box(B.travertine, -a - 0.25, a + 0.25, 0, 0.45, -b - 0.25, z1 + 0.2);
    for (let i = 0; i < n; i++) box(B.travertine, -4, 4, 0, ((H + 0.3) * (n - i)) / (n + 1), z1 + (i * 4.4) / n, z1 + ((i + 1) * 4.4) / n);
    for (const s of both) { box(B.peperino, s < 0 ? -5 : 4, s < 0 ? -4 : 5, 0, H, z1, b); box(B.travertine, s < 0 ? -5.12 : 3.88, s < 0 ? -3.88 : 5.12, H, H + 0.3, z1, b + 0.12, { bottom: true }); ctx.solid(s < 0 ? -5 : 4, s < 0 ? -4 : 5, z1, b, H + 0.3); }
    ctx.solid(-4, 4, z1, b, H + 0.3, 0); ctx.solid(-a, a, -b, z1, H + 0.3);
    ctx.lower(H + 0.3, () => { const y = plinth(ctx, 0, -2.6, 3.4, 1.3, 1.25, B.fine); altarTop(ctx, 3.45, -2.6, 1.35, y);
      for (const s of both) { plinth(ctx, s * 8.6, -4.6, 0.7, 0.7, 1); } });
    for (const s of both) limb(B.cast, [s * 8.6, H + 1.3, -4.6], [s * 8.6, H + 2.3, -4.6], 0.1);
  });
  on(-523, 345, Math.PI, () => { const y = plinth(ctx, 0, 0, 1, 1, 2.2); statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, y, 0, 2.6, 0, 'hercules'); });
  // the bronze bull that gave the market its sign
  on(-532, 330, Math.PI + 0.35, () => { const y = plinth(ctx, 0, 0, 1.2, 2.3, 1.6); add(ctx, new THREE.Mesh(ox({ bull: true }).applyMatrix4(M.makeScale(1.35, 1.35, 1.35).setPosition(0, y, -0.2)).applyMatrix4(ctx.matrix), ctx.M.cast)); });

  // pens of rails, with the day's cattle
  let k = 0;
  const pen = (x, z, w, d, n) => on(x, z, 0, () => {
    const a = w / 2, b = d / 2, gate = 1.1;
    const rail = (p, r) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]), m = Math.max(1, Math.round(L / 2.2)); for (let i = 0; i <= m; i++) { const u = p[0] + ((r[0] - p[0]) * i) / m, v = p[1] + ((r[1] - p[1]) * i) / m; limb(B.wood, [u, -0.2, v], [u, 1.35, v], 0.08); }
      for (const y of [0.5, 0.86, 1.22]) limb(B.wood, [p[0], y, p[1]], [r[0], y, r[1]], 0.05); ctx.solid(Math.min(p[0], r[0]) - 0.1, Math.max(p[0], r[0]) + 0.1, Math.min(p[1], r[1]) - 0.1, Math.max(p[1], r[1]) + 0.1, 1.3); };
    rail([-a, -b], [a, -b]); rail([-a, b], [a, b]); rail([-a, -b], [-a, b]); rail([a, -b], [a, -gate]); rail([a, gate], [a, b]);
    limb(B.wood, [a, 0.5, gate], [a + 1.9, 0.5, gate + 0.9], 0.05); limb(B.wood, [a, 1.15, gate], [a + 1.9, 1.15, gate + 0.9], 0.05); // the gate stands open
    box(B.travertine, -a + 0.3, -a + 1, 0, 0.6, -1.5, 1.5); box(B.pool ?? B.dark, -a + 0.4, -a + 0.9, 0.55, 0.605, -1.4, 1.4); ctx.solid(-a + 0.3, -a + 1, -1.5, 1.5, 0.6);
    for (let i = 0; i < n; i++, k++) beast(-a + 2.6 + ((i * 2.7) % (w - 4)), -b + 1.9 + ((i * 3.1 + k) % (d - 3.6)), ((k * 2.4) % 6.28), k, k % 3 === 0);
  });
  pen(-550, 324, 9, 8, 3); pen(-550, 334, 9, 8, 2); pen(-550, 344, 9, 8, 3); pen(-600, 276, 10, 8, 3); pen(-600, 287, 10, 8, 2);
  HIDES.forEach((c, i) => { if (herd[i].length) add(ctx, new THREE.Mesh(mergeGeometries(herd[i]), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }))); });

  [[-537, 320, 0.1], [-529, 320.5, -0.1], [-582, 274, 1.6], [-582, 281, 1.5], [-582, 292, 1.65]].forEach(([x, z, a], i) => on(x, z, a, () => stall(ctx, i)));
  for (const [x, z, a, l] of [[-541, 338, 2.4, 'sacks'], [-587, 296, 0.4, 'jars'], [-626, 208, 1.2, 'jars'], [-626, 262, 2.8, 'sacks'], [-624, 318, 0.3, 'jars'], [-628, 366, 3, 'sacks']]) on(x, z, a, () => cart(ctx, l));
  for (const [x, z, a] of [[-519, 334, 0], [-582, 286.5, Math.PI / 2]]) on(x, z, a, () => { trough(ctx, 0); });
  // cargo waiting behind the wharf
  for (const [x, z, a] of [[-631, 200, 0.3], [-629, 280, 0.1], [-627, 300, -0.2], [-630, 352, 0.1], [-630, 385, 0]]) on(x, z, a, () => { sacks(ctx, 0, 0, 4); crates(ctx, 2.6, -0.6); jars(ctx, rack(-2.6, 0, 4, 5)); ctx.solid(-3.5, 4.3, -1.1, 1.1, 1.3); });
  // Vertumnus, god of the turning year, by the shops of the Vicus Tuscus
  on(-274, 68, -1.84, () => { const y = plinth(ctx, 0, 0, 0.7, 0.7, 1.5); statue(cast(B), 0, y, 0, 2.1, 0, 'magistrate'); });
}

// ---------- a warehouse ----------

// Vaulted stores on both sides of a court, with a gate to the street and another to the wharf.
export function horreum(ctx, { w, d }) {
  const B = ctx.bufs, X = w / 2 - 1, Z = d / 2 - 0.5, C = 5.2, t = 0.6, H = 8.2, FL = 4.6, n = 11, bw = (2 * X) / n, stock = [];
  const wall = (z, out, ops, buf = B.brick) => { // a wall along x with openings; `out`: the side its face looks to
    const F = frame([-X, z], [X, z], 0, [0, z - out * 9]), G = frame([-X, z - out * t], [X, z - out * t], 0, [0, z + out * 9]);
    panel(buf, F, 0, 2 * X, 0, H, ops); panel(B.stucco, G, 0, 2 * X, 0, FL, ops);
    let u = 0; for (const o of [...ops, { u0: 2 * X, u1: 2 * X }]) { ctx.solid(-X + u, -X + o.u0, Math.min(z, z - out * t), Math.max(z, z - out * t), H); u = o.u1; }
    for (const o of ops) { reveal(buf, F, o, 0, -t); fbox(B.travertine, F, o.u0 - 0.3, o.u0, 0, o.v1, 0, 0.1); fbox(B.travertine, F, o.u1, o.u1 + 0.3, 0, o.v1, 0, 0.1); if (!o.rise) fbox(B.travertine, F, o.u0 - 0.4, o.u1 + 0.4, o.v1, o.v1 + 0.4, 0, 0.12); }
    for (let i = 0; i < n; i++) { const c = (i + 0.5) * bw; fbox(B.dark, F, c - 0.45, c + 0.45, 6, 6.8, 0, 0.02); fbox(B.travertine, F, c - 0.6, c + 0.6, 5.86, 6, 0, 0.12); }
    fbox(B.travertine, F, 0, 2 * X, FL + 0.4, FL + 0.65, 0, 0.14); fbox(B.travertine, F, 0, 2 * X, H - 0.35, H, 0, 0.25);
    return F;
  };
  const mid = (n - 1) / 2, gate = { u0: mid * bw + 0.7, u1: (mid + 1) * bw - 0.7, v0: 0, v1: 2.7, rise: (bw - 1.4) / 2 };
  for (const s of both) {
    const F = wall(s * Z, s, [gate]);
    fbox(B.travertine, F, gate.u0 - 0.9, gate.u0 - 0.35, 0, FL, 0, 0.3); fbox(B.travertine, F, gate.u1 + 0.35, gate.u1 + 0.9, 0, FL, 0, 0.3); fbox(B.travertine, F, gate.u0 - 1.1, gate.u1 + 1.1, FL + 0.1, FL + 0.7, 0, 0.45);
    wall(s * C, -s, Array.from({ length: n }, (_, i) => (i === mid ? gate : { u0: (i + 0.5) * bw - 0.95, u1: (i + 0.5) * bw + 0.95, v0: 0, v1: 2.9 })));
    const za = Math.min(s * (C + t), s * (Z - t)), zb = Math.max(s * (C + t), s * (Z - t)), zc = (za + zb) / 2;
    for (let i = 0; i <= n; i++) if (i && i < n) { const x = -X + i * bw; box(B.stucco, x - 0.25, x + 0.25, 0, FL, za, zb, { top: false }); ctx.solid(x - 0.25, x + 0.25, za, zb, FL); }
    box(B.stucco, -X, X, FL, FL + 0.1, za, zb, { bottom: true }); // ceiling
    gable(B.roof, B.brick, -X, X, H, Math.min(s * C, s * Z), Math.max(s * C, s * Z), { rise: 2, alongX: true });
    for (let i = 0; i < n; i++) { // what is stored: oil and wine, grain, timber boxes
      if (i === mid) continue;
      const x = -X + (i + 0.5) * bw, kind = (i * 3 + (s > 0 ? 1 : 0)) % 4, back = zc + s * 1.6; ctx.push(x, 0);
      if (kind < 2) { rack(x, back, 9, 8, 0, stock); ctx.solid(-2, 2, back - 1.7, back + 1.7, 1); }
      else if (kind === 2) { sacks(ctx, 0, back, 6, 4); ctx.solid(-1.9, 1.9, back - 0.95, back + 0.95, 1.7); }
      else { crates(ctx, -1.2, back - 0.4); crates(ctx, 0.9, back - 0.2); ctx.solid(-1.8, 2.6, back - 1, back + 1.5, 1.1); }
      ctx.pop();
    }
  }
  for (const s of both) { // the short ends
    const F = frame([s * X, -Z], [s * X, Z], 0, [0, 0]), G = frame([s * (X - t), -C], [s * (X - t), C], 0, [s * 99, 0]);
    panel(B.brick, F, 0, 2 * Z, 0, H); panel(B.brick, G, 0, 2 * C, 0, H); box(B.travertine, Math.min(s * X, s * (X - t)), Math.max(s * X, s * (X - t)), H - 0.05, H + 0.15, -C, C); ctx.solid(Math.min(s * X, s * (X - t)), Math.max(s * X, s * (X - t)), -Z, Z, H);
    fbox(B.travertine, F, 0, 2 * Z, FL + 0.4, FL + 0.65, 0, 0.14);
    for (const v of both) { const inner = frame([s * (X - t), v * (C + t)], [s * (X - t), v * (Z - t)], 0, [s * 99, v * 9]); panel(B.stucco, inner, 0, Z - C - 2 * t, 0, FL); }
  }
  jars(ctx, stock);
  // in the court: scales, a cart, and a shrine to the spirit of the warehouse
  ctx.push(-9, 0, 1.6); cart(ctx, 'jars'); ctx.pop(); ctx.push(13, 1, 0.2); crates(ctx, 0, 0); ctx.solid(-0.6, 1.8, -0.6, 1.7, 1.1); ctx.pop();
  ctx.push(X - 1.6, 0, -Math.PI / 2); { const y = plinth(ctx, 0, 0, 0.8, 0.7, 1.1); statue({ fine: B.fine, bronze: B.fine, gold: B.gold }, 0, y, 0, 1.7, 0, 'mercury'); } ctx.pop();
}
