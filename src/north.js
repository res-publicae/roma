import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue, sweep } from './geobuf.js';
import { frame } from './facade.js';
import { panel, reveal } from './curia.js';
import { frieze, altarTop } from './cella.js';
import { facing } from './vestals.js';
import { stoa } from './tiber.js';
import { turn } from './pantheon.js';
import { stall } from './forumeast.js';

// The northern Campus Martius: the sanctuary of Isis, the vote-counting hall, the piazza called the
// Circus Flaminius, and the monuments of Augustus and Antoninus towards the Mausoleum. Plans follow the
// marble plan and the remains where there are any; nearly all of the elevations are restored.

const both = [-1, 1], TAU = Math.PI * 2, all = (b) => ({ fine: b, bronze: b, gold: b });
const rect = (a, b) => [[-a, b], [a, b], [a, -b], [-a, -b]];

// An obelisk of red granite on a stepped base, `h` to the tip. Its parts go into `list`, one mesh for a whole site.
export function obelisk(ctx, list, x, z, h, base = 1.4) {
  const B = ctx.bufs, w = h * 0.062, put = (g, y) => { g = g.toNonIndexed(); g.rotateY(Math.PI / 4); g.translate(x, y, z); g.computeVertexNormals(); g.applyMatrix4(ctx.matrix); return g; };
  box(B.travertine, x - w * 1.9, x + w * 1.9, -0.3, 0.25, z - w * 1.9, z + w * 1.9); box(B.fine, x - w * 1.3, x + w * 1.3, 0.25, base, z - w * 1.3, z + w * 1.3); box(B.fine, x - w * 1.5, x + w * 1.5, base - 0.2, base, z - w * 1.5, z + w * 1.5, { bottom: true });
  const k = Math.SQRT2, t = h * 0.93; list.push(put(new THREE.CylinderGeometry(w * 0.64 * k, w * k, t, 4, 1), base + t / 2)); list.push(put(new THREE.ConeGeometry(w * 0.64 * k, h - t, 4, 1), base + t + (h - t) / 2));
  ctx.solid(x - w * 1.6, x + w * 1.6, z - w * 1.6, z + w * 1.6, base + h);
}
export function granite(ctx, list, mat = ctx.M.granite) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; ctx.extras.push(m); }

// A sphinx lying on its plinth, looking along +z; 2.4 m long.
function sphinxGeometry() {
  const ball = (x, y, z, a, b, c) => { const g = new THREE.SphereGeometry(1, 12, 9); g.scale(a, b, c); g.translate(x, y, z); return g; }, bar = (p, q, r0, r1) => { const d = new THREE.Vector3(...q).sub(new THREE.Vector3(...p)), g = new THREE.CylinderGeometry(r1, r0, d.length(), 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return g; };
  const g = [ball(0, 0.36, -0.15, 0.27, 0.29, 0.85), ball(0, 0.5, 0.52, 0.25, 0.36, 0.3), bar([0, 0.6, 0.55], [0, 0.98, 0.62], 0.17, 0.12), ball(0, 1.08, 0.66, 0.14, 0.19, 0.16), ball(0, 1.12, 0.57, 0.23, 0.2, 0.15), ball(0, 1.02, 0.81, 0.03, 0.05, 0.03)];
  for (const s of both) g.push(ball(s * 0.2, 0.3, -0.72, 0.17, 0.3, 0.33), bar([s * 0.17, 0.1, 0.45], [s * 0.17, 0.09, 1.2], 0.1, 0.075), ball(s * 0.17, 0.09, 1.24, 0.09, 0.08, 0.12), bar([s * 0.24, 0.08, -0.75], [s * 0.25, 0.08, -0.2], 0.1, 0.07), bar([s * 0.2, 1.12, 0.6], [s * 0.17, 0.72, 0.7], 0.08, 0.1));
  g.push(bar([0.1, 0.12, -1], [0.36, 0.08, -0.55], 0.04, 0.03)); return mergeGeometries(g);
}

// ---------- the sanctuary of Isis and Serapis; local +z is north ----------
export function iseum(ctx, _, temple, arch) {
  const B = ctx.bufs, X = 25.2, gr = [], sph = [];
  const at = (x, z, r, fn) => { ctx.push(x, z, r); fn(); ctx.pop(); };
  // the northern court: the way to the temple between sphinxes and obelisks
  for (const s of both) stoa(ctx, s * X, 58, -s * Math.PI / 2, 92, { depth: 6, colH: 6, tint: 1, back: 'fresco', pitch: 4 });
  stoa(ctx, 0, 97.4, Math.PI, 2 * X - 1.4, { depth: 6, colH: 6, tint: 1, back: 'fresco', pitch: 4 });
  at(0, 80, Math.PI, () => temple(ctx, { w: 15, d: 23, podium: 2.6, colH: 8.4, cols: 4, porch: 2, text: 'ISIDI SACRVM', noAltar: true, cult: { who: ['woman'], h: 3.4, order: 'columns', tint: 1, wall: 'painted', panel: 'verde', floor: 'mosaic', niches: ['priest', 'woman'] } }));
  for (const s of both) { for (let i = 0; i < 6; i++) sph.push([s * 5.4, 14 + i * 7.4]); for (const z of [10, 58]) obelisk(ctx, gr, s * 8.6, z, 6.3, 1.3); at(s * 12, 74, Math.PI, () => { box(B.black, -0.6, 0.6, 0, 1.4, -0.6, 0.6); statue(all(B.black), 0, 1.4, 0, 2.3, 0, s > 0 ? 'priest' : 'woman'); ctx.solid(-0.6, 0.6, -0.6, 0.6, 3); }); }
  for (const s of both) for (const z of [24, 40]) ctx.plants.push(['cypress', ...ctx.toWorld(s * 15, 0, z), 0.7]);
  at(0, 61, 0, () => { box(B.fine, -1, 1, 0, 0.2, -0.8, 0.8); box(B.fine, -0.7, 0.7, 0.2, 1.2, -0.5, 0.5); altarTop(ctx, 0.7, 0, 0.5, 1.2); ctx.solid(-0.8, 0.8, -0.6, 0.6, 1.6); });
  const mesh = new THREE.InstancedMesh(sphinxGeometry(), ctx.M.basalt, sph.length), m = new THREE.Matrix4();
  sph.forEach(([x, z], i) => { mesh.setMatrixAt(i, m.makeRotationY(-Math.sign(x) * Math.PI / 2).setPosition(x, 0.85, z).premultiply(ctx.matrix)); box(B.fine, x - 1.35, x + 1.35, -0.2, 0.7, z - 0.5, z + 0.5); box(B.fine, x - 1.45, x + 1.45, 0.7, 0.85, z - 0.58, z + 0.58, { bottom: true }); ctx.solid(x - 1.4, x + 1.4, z - 0.55, z + 0.55, 2); });
  mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'sphinxes'; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  // the open square across the middle, entered through an arch at either end
  for (const s of both) { at(s * 29.5, -15, s * Math.PI / 2, () => arch(ctx, { w: 13, d: 4.4, h: 12, figures: 3 })); for (const [a, b] of [[-37, -21.5], [-8.5, 11.5]]) { const x0 = s > 0 ? 29 : -30, x1 = s > 0 ? 30 : -29; box(B.ashlar, x0, x1, -1, 7, a, b); box(B.fine, x0 - 0.25, x1 + 0.25, 7, 7.5, a, b, { bottom: true }); ctx.solid(x0, x1, a, b, 7.5); } }
  pinecone(ctx, 0, -15);
  for (const s of both) obelisk(ctx, gr, s * 14, -15, 9, 1.8);
  // the Serapeum: a half-round court with a colonnade and the god in a chapel at its middle
  const Z = -65, R = 29, N = 36, P = (r, f) => [Math.sin(f) * r, Z + Math.cos(f) * r], f0 = Math.PI / 2, f1 = 1.5 * Math.PI, o = { n: N, f0, f1, z: Z };
  turn(B.brick, [[R + 0.9, -1], [R + 0.9, 9.4]], o); turn(B.travertine, [[R + 0.9, 9.4], [R + 1.3, 9.6], [R + 1.3, 10], [R - 0.2, 10]], o);
  turn(B.pavon, [[R, 0.3], [R, 1.5]], { ...o, inside: true }); turn(B.fresco, [[R, 1.5], [R, 7.8]], { ...o, inside: true });
  turn(B.travertine, [[R, 0.3], [R - 6.6, 0.3]], o); turn(B.travertine, [[R - 6.6, 0.3], [R - 6.6, -0.3]], { ...o, inside: true });
  turn(B.coffer, [[R - 6.3, 7.1], [R, 7.1]], o); turn(B.fine, [[R - 6.45, 6.3], [R - 6.45, 7.2], [R - 6.8, 7.5]], { ...o, inside: true }); turn(B.fine, [[R - 5.6, 7.2], [R - 5.6, 6.3]].reverse(), o); turn(B.fine, [[R - 6.45, 6.3], [R - 5.6, 6.3]], o); turn(B.roof, [[R - 6.9, 7.5], [R - 0.1, 9.5]], { ...o, inside: true });
  for (let i = 0; i <= 26; i++) { const f = f0 + (Math.PI * i) / 26, [x, z] = P(R - 6, f); if (i !== 13) ctx.column(x, 0.3, z, 6, 0.66, 2, false); }
  for (let i = 0; i < 9; i++) { if (i === 4) continue; const f = f0 + (Math.PI * (i + 0.5)) / 9, [x, z] = P(R - 0.9, f); at(x, z, f + Math.PI, () => { box(B.fine, -0.6, 0.6, 0.3, 1.7, -0.6, 0.6); statue(i % 2 ? all(B.black) : B, 0, 1.7, 0, 2.3, 0, ['priest', 'woman', 'caryatid'][i % 3]); ctx.solid(-0.6, 0.6, -0.6, 0.6, 3); }); }
  at(0, Z - R + 1.8, 0, () => { box(B.porfido, -2.2, 2.2, 0.3, 1.8, -1.7, 1.2); box(B.fine, -2.35, 2.35, 1.8, 2, -1.8, 1.35, { bottom: true }); statue(B, 0, 2, -0.3, 4.4, 0, 'jove'); for (const s of both) ctx.column(s * 2.9, 0.3, 1.2, 6.6, 0.7, 3, true); ctx.solid(-2.4, 2.4, -1.8, 1.4, 5); frieze(ctx, 'SERAPI', 4.9, 6.45, 7.05, 4); });
  turn(B.fine, [[14.2, -0.2], [14.2, 0.55], [13.4, 0.55], [13.4, 0.1]], o); turn(B.pool, [[13.4, 0.35], [0, 0.35]], o); box(B.fine, -14.2, 14.2, -0.2, 0.55, Z, Z + 0.8);
  ctx.custom(36, (x, z) => { const zz = z - Z, r = Math.hypot(x, zz); if (zz > 0.8 || r > 34) return -Infinity; if (r < 14.2) return zz > 0 || r > 13.4 ? 1.5 : 1.5; if (zz > 0 || r > R + 0.9) return -Infinity; return r > R - 0.1 ? 9 : r > R - 6.6 ? 0.3 : -Infinity; });
  for (const s of both) { const a = s > 0 ? R - 0.1 : -32, b = s > 0 ? 32 : -R + 0.1; box(B.brick, a, b, -1, 9.4, Z, -37); ctx.solid(a, b, Z, -37, 9.4); stoa(ctx, s * 17, -40.5, 0, 22, { depth: 5, colH: 6, tint: 2, wall: false }); }
  granite(ctx, gr);

  function pinecone(c, x, z) { // the great bronze pinecone, water running from its scales into a basin
    const parts = [], ring = (r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos((-i / 24) * TAU), z + r * Math.sin((-i / 24) * TAU)]), rad = (t) => 1.25 * Math.sin(Math.PI * (0.16 + t * 0.82)) ** 0.75;
    sweep(B.fine, ring(3.6), [[0.3, -0.2], [0.3, 0.12], [0, 0.2], [0, 0.75], [0.12, 0.9], [-0.35, 0.9], [-0.35, 0.15]]); B.pool && turn(B.pool, [[3.3, 0.62], [0, 0.62]], { n: 24, x, z });
    sweep(B.fine, ring(1), [[0.2, 0], [0.2, 0.9], [0, 1.1], [0, 1.6], [0.25, 1.75], [0.25, 1.95], [-1, 1.95]]);
    const body = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => new THREE.Vector2(rad(i / 12) * 0.93, (i / 12) * 3.6)), 20).toNonIndexed(); parts.push(body);
    for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13, n = 15; for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * TAU, g = new THREE.ConeGeometry(0.2 * (0.45 + rad(t) * 0.55), 0.3, 4).toNonIndexed(); g.rotateX(Math.PI / 2 - 0.5); g.translate(0, t * 3.6, rad(t) * 0.95); g.rotateY(a); parts.push(g); } }
    const g = mergeGeometries(parts.map((p) => { p.computeVertexNormals(); return p; })); g.translate(x, 1.95, z); g.applyMatrix4(c.matrix); const me = new THREE.Mesh(g, c.M.cast); me.castShadow = me.receiveShadow = true; c.extras.push(me);
    c.solid(x - 3.4, x + 3.4, z - 3.4, z + 3.4, 1.6);
  }
}

// ---------- the Diribitorium, where the votes were counted: once the widest roof in Rome, lost in the fire of 80 ----------
export function diribitorium(ctx, { w, d }) {
  const B = ctx.bufs, X = w / 2 - 1, Z = d / 2 - 1, T = 1.5, H = 15.5;
  const side = (A, C, n, door) => { // a wall seen from both sides, with arched doors and windows over them
    const F = frame(A, C, 0, [0, 0]), L = F.L, k = (f) => ({ c: (L * (f + 0.5)) / n });
    const doors = [], wins = []; for (let i = 0; i < n; i++) { const { c } = k(i); if (door(i)) doors.push({ u0: c - 1.9, u1: c + 1.9, v0: 0.1, v1: 4.6, rise: 1.9 }); wins.push({ u0: c - 1.5, u1: c + 1.5, v0: 9, v1: 11.6, rise: 1.5 }); }
    const n0 = F.P(0, 0, 0), n1 = F.P(0, 0, 1), dir = [n1[0] - n0[0], 0, n1[2] - n0[2]], back = dir.map((v) => -v);
    panel(B.travertine, F, 0, L, -1, 7.8, doors); panel(B.stucco, F, 0, L, 7.8, H, wins);
    // the inner face, turned to look inwards
    const inner = frame(F.P(0, 0, -T).filter((_, i) => i !== 1), F.P(L, 0, -T).filter((_, i) => i !== 1), 0, [0, 0], true); panel(B.pavon, inner, 0, L, -1, 1.4, doors.map((q) => ({ ...q, v1: 1.4, rise: 0 }))); panel(B.stucco, inner, 0, L, 1.4, 7.8, doors.map((q) => ({ ...q, v0: 1.4 }))); panel(B.stucco, inner, 0, L, 7.8, H, wins);
    for (const q of [...doors, ...wins]) reveal(B.travertine, F, q, 0, -T);
    facing(B.travertine, [0, 1, 0], F.P(0, H, 0.35), F.P(L, H, 0.35), F.P(L, H, -T - 0.2), F.P(0, H, -T - 0.2));
    for (const [y, e, h] of [[7.8, 0.3, 0.45], [H - 0.5, 0.35, 0.5]]) { facing(B.travertine, dir, F.P(0, y, e), F.P(L, y, e), F.P(L, y + h, e), F.P(0, y + h, e)); facing(B.travertine, [0, -1, 0], F.P(0, y, 0), F.P(L, y, 0), F.P(L, y, e), F.P(0, y, e)); facing(B.travertine, [0, 1, 0], F.P(0, y + h, 0), F.P(L, y + h, 0), F.P(L, y + h, e), F.P(0, y + h, e)); facing(B.travertine, back, F.P(0, y, -T - 0.2), F.P(L, y, -T - 0.2), F.P(L, y + h, -T - 0.2), F.P(0, y + h, -T - 0.2)); }
    for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.6, Math.max(0.6, (L * i) / n)); for (const [a, b] of [[0, 0.32], [-T - 0.32, -T]]) { const p = F.P(u - 0.6, 0, a), q = F.P(u + 0.6, 0, b); box(a < 0 ? B.fine : B.travertine, Math.min(p[0], q[0]), Math.max(p[0], q[0]), -0.5, a < 0 ? H - 1.6 : H - 0.5, Math.min(p[2], q[2]), Math.max(p[2], q[2])); } }
    let u = 0; for (const q of [...doors, { u0: L, u1: L }]) { const p = F.P(u, 0, 0.3), r = F.P(q.u0, 0, -T - 0.3); ctx.solid(Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[2], r[2]), Math.max(p[2], r[2]), H); u = q.u1; }
  };
  side([-X, Z], [X, Z], 11, (i) => i % 2 === 1); side([X, -Z], [-X, -Z], 11, (i) => i % 2 === 1); side([X, Z], [X, -Z], 4, () => false); side([-X, -Z], [-X, Z], 4, () => false);
  // now open to the sky: benches and counting tables under the trees, and the one spare beam, a hundred feet of larch
  for (let i = 0; i < 9; i++) for (const s of both) { const x = -40 + i * 10; box(B.travertine, x - 2.6, x + 2.6, 0, 0.45, s * 17 - 0.35, s * 17 + 0.35); ctx.solid(x - 2.6, x + 2.6, s * 17 - 0.35, s * 17 + 0.35, 0.45); if (i % 2) ctx.plants.push(['oak', ...ctx.toWorld(x, 0, s * 11.5), 0.85]); else { box(B.fine, x - 1.6, x + 1.6, 0.8, 0.95, s * 10 - 0.6, s * 10 + 0.6, { bottom: true }); for (const t of both) box(B.fine, x + t * 1.2 - 0.12, x + t * 1.2 + 0.12, 0, 0.8, s * 10 - 0.5, s * 10 + 0.5); ctx.solid(x - 1.6, x + 1.6, s * 10 - 0.6, s * 10 + 0.6, 1.6); } }
  box(B.wood, -14.8, 14.8, 0.8, 1.25, -0.23, 0.23, { bottom: true }); for (const x of [-12, -4, 4, 12]) { box(B.travertine, x - 0.3, x + 0.3, 0, 0.8, -0.5, 0.5); } ctx.solid(-14.8, 14.8, -0.4, 0.4, 1.7);
  for (const s of both) { ctx.push(s * (X - 5), 0, -s * Math.PI / 2); box(B.fine, -0.9, 0.9, 0, 1.9, -0.9, 0.9); statue(all(B.cast), 0, 1.9, 0, 2.8, 0, s > 0 ? 'general' : 'magistrate'); ctx.solid(-0.9, 0.9, -0.9, 0.9, 4); ctx.pop(); }
}

// ---------- the Circus Flaminius: by now a paved square with statues, two arches and a market ----------
export function flaminius(ctx, { w }, arch) {
  const B = ctx.bufs, x = w / 2 - 6;
  for (const s of both) { ctx.push(s * x, 0, s * Math.PI / 2); arch(ctx, { w: 11.5, d: 4.6, h: 12.5, figures: s < 0 ? 3 : undefined }); ctx.pop(); } // of Germanicus and of Drusus
  ctx.push(0, 0, 0); box(B.travertine, -3.4, 3.4, -0.2, 0.35, -2.9, 2.9); box(B.ashlar, -2.3, 2.3, 0.35, 2.4, -2, 2); sweep(B.fine, rect(2.3, 2), [[0.25, 0.35], [0.25, 0.6], [0, 0.85]]); sweep(B.fine, rect(2.3, 2), [[0, 2.05], [0.2, 2.2], [0.2, 2.45], [-1.9, 2.45]]);
  statue(all(B.gold), 0, 2.45, -0.3, 4.2, Math.PI, 'seated'); ctx.solid(-2.6, 2.6, -2.3, 2.3, 6); ctx.push(0, 0, Math.PI); frieze(ctx, 'DIVO AVGVSTO', 2.04, 1.2, 1.7, 3.6); ctx.pop(); ctx.pop();
  for (let i = 0; i < 10; i++) { const u = -81 + i * 18; if (Math.abs(u) < 6) continue; ctx.push(u, i % 2 ? 15 : -15, i % 2 ? Math.PI : 0); box(B.ashlar, -0.6, 0.6, -0.2, 1.7, -0.6, 0.6); box(B.fine, -0.75, 0.75, 1.7, 1.9, -0.75, 0.75, { bottom: true }); box(B.fine, -0.8, 0.8, -0.2, 0.2, -0.8, 0.8); statue(i % 3 ? B : all(B.cast), 0, 1.9, 0, 2.2, 0, ['general', 'magistrate', 'magistrate', 'castor'][i % 4]); ctx.solid(-0.8, 0.8, -0.8, 0.8, 3); ctx.pop(); }
  for (let i = 0; i < 14; i++) { const u = (i < 7 ? -72 : 22) + (i % 7) * 7.4 + ((i * 37) % 5) * 0.3; ctx.push(u, i % 2 ? 5.5 : -5.5, (i % 2 ? 0 : Math.PI) + (((i * 13) % 7) - 3) * 0.04); stall(ctx, i); ctx.pop(); }
}

// The round temple of Hercules of the Muses, in the portico of Philippus.
export function musarum(ctx, { w, d }, tholos) {
  const B = ctx.bufs, x = w / 2 - 7.8, z = d / 2 - 7.8;
  for (const s of both) stoa(ctx, s * x, 0, -s * Math.PI / 2, d - 1.6, { depth: 7, colH: 7, tint: 1, back: 'fresco' });
  stoa(ctx, 0, -z, 0, 2 * x - 1.4, { depth: 7, colH: 7, tint: 1, back: 'fresco' }); stoa(ctx, 0, z, Math.PI, 2 * x - 1.4, { depth: 7, colH: 7, tint: 1, gap: 11, back: 'fresco' });
  ctx.push(0, -8); tholos(ctx, { r: 9, podium: 2.2, colH: 9.5, cult: { who: ['hercules'], h: 3.6 } }); ctx.pop();
  for (let i = 0; i < 9; i++) { const f = Math.PI * (0.62 + (i / 8) * 0.76), px = Math.sin(f) * 17, pz = -8 + Math.cos(f) * 17; ctx.push(px, pz, f + Math.PI); box(B.ashlar, -0.5, 0.5, -0.2, 1.3, -0.5, 0.5); box(B.fine, -0.6, 0.6, 1.3, 1.45, -0.6, 0.6, { bottom: true }); statue(B, 0, 1.45, 0, 1.9, 0, 'woman'); ctx.solid(-0.6, 0.6, -0.6, 0.6, 3); ctx.pop(); }
  for (const s of both) for (const pz of [4, 20]) ctx.plants.push(['oak', ...ctx.toWorld(s * 21, 0, pz), 0.85]);
}

// ---------- the Mausoleum of Augustus: ringed walls, terraces of cypresses, the emperor on top; the door is on +z ----------
export function mausoleum(ctx) {
  const B = ctx.bufs, R = 44, H = 11.6, DW = 1.9, CH = 5, r0 = 8.6, r1 = 12.6, r2 = 16.6, half = Math.asin((DW + 0.25) / R), P = (r, f) => [Math.sin(f) * r, Math.cos(f) * r];
  const at = (x, z, r, fn) => { ctx.push(x, z, r); fn(); ctx.pop(); };
  const o = { n: 88, f0: half, f1: TAU - half };
  turn(B.travertine, [[R + 0.6, -1], [R + 0.6, 0.9], [R + 0.2, 1.2], [R, 1.3], [R, H - 1.6]], o); turn(B.travertine, [[R, CH + 0.8], [R, H - 1.6]], { n: 2, f0: -half, f1: half });
  turn(B.fine, [[R, H - 1.6], [R + 0.15, H - 1.55], [R + 0.15, H - 0.9], [R + 0.7, H - 0.6], [R + 0.8, H - 0.15], [R + 0.8, H], [R - 0.6, H]], { n: 88 }); turn(B.travertine, [[R - 0.6, H - 0.7], [R - 0.6, H]], { n: 88, inside: true });
  for (let i = 1; i < 44; i++) { const f = (i / 44) * TAU; turn(B.travertine, [[R + 0.22, 1.2], [R + 0.22, H - 1.6]], { n: 1, f0: f - 0.012, f1: f + 0.012 }); for (const s of both) { const a = P(R, f + s * 0.012), b = P(R + 0.22, f + s * 0.012); facing(B.travertine, [s * Math.cos(f), 0, -s * Math.sin(f)], [a[0], 1.2, a[1]], [b[0], 1.2, b[1]], [b[0], H - 1.6, b[1]], [a[0], H - 1.6, a[1]]); } }
  // terraces of earth between the drums
  turn(B.greens, [[R - 0.6, H - 0.7], [27, 15.4]], { n: 64 });
  turn(B.travertine, [[27, 14.5], [27, 22.6]], { n: 64 }); turn(B.fine, [[27, 22.6], [27.5, 22.9], [27.6, 23.4], [26.6, 23.4]], { n: 64 }); turn(B.greens, [[26.6, 23.2], [13.4, 26.4]], { n: 48 });
  for (let i = 0; i < 24; i++) { const f = (i / 24) * TAU; at(...P(27, f), f, () => box(B.travertine, -0.55, 0.55, 14.6, 22.6, -0.1, 0.28)); }
  turn(B.fine, [[13.4, 25.6], [13.4, 27], [11.9, 27.2], [11.9, 33], [12.9, 33.1], [12.9, 34], [13.9, 34.3], [13.9, 34.8], [12.8, 34.8]], { n: 48 }); turn(B.ashlar, [[13.4, 34.7], [3, 38.6]], { n: 48 }); turn(B.fine, [[3, 38], [3, 39.2], [2.4, 39.4], [2.4, 40.2], [2.7, 40.4], [2.7, 40.6], [0, 40.6]], { n: 24 });
  // these columns, like the trees, stand clear of the passages inside: collision reaches down to the ground
  for (let i = 0; i < 16; i++) { const f = ((i + 0.5) / 16) * TAU, [x, z] = P(12.35, f); ctx.column(x, 27.1, z, 5.9, 0.62, 0, false); }
  statue(all(B.cast), 0, 40.6, 0, 5.4, 0, 'general');
  for (const [r, y, n, s, off] of [[39.5, 11.9, 30, 1.05, 0.5], [32.5, 13.5, 22, 1.1, 0.5], [21, 24.3, 16, 0.95, 0.5]]) for (let i = 0; i < n; i++) { const [x, z] = P(r, ((i + off) / n) * TAU); ctx.plants.push(['cypress', ...ctx.toWorld(x, y, z), s]); }

  // the doorway, the two bronze pillars with his deeds, and the pair of plain obelisks
  for (const s of both) { box(B.fine, s > 0 ? DW : -DW - 0.8, s > 0 ? DW + 0.8 : -DW, 0, CH + 0.2, R - 1.4, R + 0.9); ctx.column(s * (DW + 1.7), 0.5, R + 1.7, CH + 0.2, 0.72, 0, true); box(B.fine, s * (DW + 1.7) - 0.6, s * (DW + 1.7) + 0.6, -0.2, 0.5, R - 0.2, R + 2.3); }
  box(B.fine, -DW - 0.8, DW + 0.8, CH - 0.02, CH + 0.9, R - 1.4, R + 0.9, { bottom: true }); box(B.fine, -DW - 2.4, DW + 2.4, CH + 0.7, CH + 1.8, R - 0.6, R + 2.2, { bottom: true }); gable(B.ashlar, B.fine, -DW - 2.5, DW + 2.5, CH + 1.8, R - 0.4, R + 2.3, { rise: 1.6, over: 0.3 }); frieze(ctx, 'IMP CAESARIS AVGVSTI', R + 2.23, CH + 1, CH + 1.55, 6.6);
  for (const s of both) at(s * 8.2, R + 5, 0, () => { box(B.travertine, -1.3, 1.3, -0.2, 0.4, -1.1, 1.1); box(B.fine, -0.95, 0.95, 0.4, 4.3, -0.75, 0.75); box(B.fine, -1.1, 1.1, 4.3, 4.6, -0.9, 0.9, { bottom: true }); for (const t of both) { box(B.cast, -0.78, 0.78, 0.85, 4, t > 0 ? 0.75 : -0.79, t > 0 ? 0.79 : -0.75, { bottom: true }); for (let l = 0; l < 15; l++) box(B.gold, -0.68, 0.68 - ((l * 7) % 4) * 0.08, 1.02 + l * 0.19, 1.07 + l * 0.19, t > 0 ? 0.79 : -0.8, t > 0 ? 0.8 : -0.79, { bottom: true }); } ctx.solid(-1.3, 1.3, -1.1, 1.1, 5); });
  const gr = []; for (const s of both) obelisk(ctx, gr, s * 15.5, R + 7, 14.7, 2.4); granite(ctx, gr);

  // inside: a passage to a ring corridor, and the round chamber with three niches for the urns
  const fd = Math.asin(DW / r2), fi = Math.asin(DW / r1), fc = Math.asin(DW / r0), I = { inside: true }, zc = Math.sqrt(r2 * r2 - DW * DW), z1 = Math.sqrt(r0 * r0 - DW * DW), zb = Math.sqrt(r1 * r1 - DW * DW), V = 5.4, NK = [Math.PI / 2, Math.PI, 1.5 * Math.PI], nw = 1.5, fn = Math.asin(nw / r0);
  turn(B.floor, [[r2 + 0.3, 0.1], [0, 0.1]], { n: 40 }); B.ashlar.quad([-DW, 0.1, R + 0.9], [DW, 0.1, R + 0.9], [DW, 0.1, r2 - 0.5], [-DW, 0.1, r2 - 0.5]);
  for (const s of both) for (const [a, b] of [[zc, R - 1.4], [z1, zb]]) { facing(B.pavon, [-s, 0, 0], [s * DW, 0, a], [s * DW, 0, b], [s * DW, 1.1, b], [s * DW, 1.1, a]); facing(B.inner, [-s, 0, 0], [s * DW, 1.1, a], [s * DW, 1.1, b], [s * DW, 3.6, b], [s * DW, 3.6, a]); }
  for (let k = 0; k < 10; k++) { const p = (i) => { const t = (Math.PI * i) / 10; return [Math.cos(t) * DW, 3.6 + Math.sin(t) * (CH - 3.6 + 0.1)]; }, [a, b] = p(k), [c, e] = p(k + 1), m = (Math.PI * (k + 0.5)) / 10; for (const [z, zz] of [[z1 + 0.02, zb + 0.1], [zc, R - 1.3]]) facing(B.stucco, [-Math.cos(m), -Math.sin(m), 0], [a, b, z], [a, b, zz], [c, e, zz], [c, e, z]); }
  const wall = (r, f, g, y0, y1, buf, inside, n = 40) => turn(buf, [[r, y0], [r, y1]], { n: Math.max(1, Math.round((n * (g - f)) / TAU)), f0: f, f1: g, inside });
  wall(r2, fd, TAU - fd, 0, 1.1, B.pavon, true); wall(r2, fd, TAU - fd, 1.1, V, B.inner, true); wall(r2, -fd, fd, CH, V, B.inner, true, 80); wall(r1, fi, TAU - fi, 0, 1.1, B.pavon, false); wall(r1, fi, TAU - fi, 1.1, V, B.inner, false); wall(r1, -fi, fi, CH, V, B.inner, false, 80);
  turn(B.stucco, [[r1 - 0.1, V], [(r1 + r2) / 2, V + 0.5], [r2 + 0.1, V]], { n: 40 });
  const edge = [fc, ...NK.flatMap((f) => [f - fn, f + fn]), TAU - fc]; for (let i = 0; i < edge.length; i += 2) { wall(r0, edge[i], edge[i + 1], 0, 1.3, B.porfido, true); wall(r0, edge[i], edge[i + 1], 1.3, V, B.giallo, true); } wall(r0, -fc, fc, CH, V, B.giallo, true, 80);
  turn(B.fine, [[r0 + 0.1, V], [r0 - 0.35, V + 0.1], [r0 - 0.35, V + 0.5], [r0 + 0.1, V + 0.5]], { n: 40, inside: true }); turn(B.coffer, Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI / 2; return [Math.cos(t) * r0, V + 0.5 + Math.sin(t) * 4.2]; }), { n: 32, inside: true });
  for (const f of NK) { wall(r0, f - fn, f + fn, 3.9, V, B.giallo, true, 80); at(0, 0, f, () => { const z0 = r0 * Math.cos(fn), z3 = r1 - 0.5; for (const s of both) facing(B.inner, [-s, 0, 0], [s * nw, 0, z0], [s * nw, 0, z3], [s * nw, 3.9, z3], [s * nw, 3.9, z0]); facing(B.verde, [0, 0, -1], [-nw, 0, z3], [nw, 0, z3], [nw, 3.9, z3], [-nw, 3.9, z3]); facing(B.stucco, [0, -1, 0], [-nw, 3.9, z0], [nw, 3.9, z0], [nw, 3.9, z3], [-nw, 3.9, z3]); box(B.fine, -nw, nw, 0, 1.15, z0 + 0.7, z3); for (const x of [-0.9, 0, 0.9]) urn(x, 1.15, z0 + 1.5, x ? 0.75 : 1); }); }
  box(B.fine, -1.1, 1.1, 0.1, 0.5, -1.1, 1.1); box(B.porfido, -0.8, 0.8, 0.5, 1.7, -0.8, 0.8); box(B.fine, -0.95, 0.95, 1.7, 1.9, -0.95, 0.95, { bottom: true }); urn(0, 1.9, 0, 1.7); frieze(ctx, 'AVGVSTVS', 0.83, 0.95, 1.25, 1.2);
  function urn(x, y, z, k) { sweep(B.gold, Array.from({ length: 14 }, (_, i) => [x + 0.06 * k * Math.cos((-i / 14) * TAU), z + 0.06 * k * Math.sin((-i / 14) * TAU)]), [[0.08, 0], [0.08, 0.04], [0, 0.1], [0.14, 0.24], [0.2, 0.42], [0.17, 0.56], [0.06, 0.62], [0.1, 0.66], [0.03, 0.74], [-0.05, 0.84]].map(([a, b]) => [a * k, y + b * k])); }
  const flames = []; // lamps on brackets
  for (const [r, f] of [[r0 - 0.35, 0.9], [r0 - 0.35, TAU - 0.9], [r2 - 0.35, 1.4], [r2 - 0.35, TAU - 1.4], [r2 - 0.35, 2.6], [r2 - 0.35, TAU - 2.6]]) { const [x, z] = P(r, f); limb(B.cast, [x * 1.03, 2.3, z * 1.03], [x, 2.35, z], 0.03); box(B.cast, x - 0.14, x + 0.14, 2.35, 2.45, z - 0.14, z + 0.14, { bottom: true }); const g = new THREE.LatheGeometry([[0.05, 0], [0.075, 0.08], [0.045, 0.22], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 8); g.translate(x, 2.45, z); g.applyMatrix4(ctx.matrix); flames.push(g); ctx.fires.push([...ctx.toWorld(x * 0.93, 2.9, z * 0.93), 9, 24]); }
  for (const s of both) for (const z of [22, 32, 41]) { const x = s * (DW - 0.2); if ((z === 32) === (s > 0)) continue; box(B.cast, x - 0.12, x + 0.12, 2.35, 2.45, z - 0.12, z + 0.12, { bottom: true }); const g = new THREE.LatheGeometry([[0.05, 0], [0.075, 0.08], [0.045, 0.22], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 8); g.translate(x, 2.45, z); g.applyMatrix4(ctx.matrix); flames.push(g); ctx.fires.push([...ctx.toWorld(x * 0.7, 2.9, z), 7, 22]); }
  const fl = new THREE.Mesh(mergeGeometries(flames), ctx.M.lampFlame); fl.castShadow = false; ctx.extras.push(fl);
  const nich = (x, z, r) => NK.some((f) => { const c = Math.cos(f), s = Math.sin(f), u = x * c - z * s, v = x * s + z * c; return Math.abs(u) < nw && v > 0 && v < r0 + 0.5 && r > r0 - 0.3; });
  ctx.custom(R + 0.6, (x, z) => { const r = Math.hypot(x, z); if (r > R + 0.6) return -Infinity; if (Math.abs(x) < DW && z > 4) return 0.1; if (r < r0) return Math.abs(x) < 1.1 && Math.abs(z) < 1.1 ? 3 : 0.1; if (r > r1 && r < r2) return 0.1; if (nich(x, z, r)) return 0.1; return H; });
}

// ---------- the Altar of Augustan Peace; the steps and the main door are on +z ----------
export function arapacis(ctx) {
  const B = ctx.bufs, X = 5.8, Z = 5.3, Y = 1.35, T = 0.45, H = Y + 4.1, W = 1.8;
  box(B.ashlar, -X - 0.5, X + 0.5, -0.5, Y, -Z - 0.5, Z + 0.5); ctx.solid(-X - 0.5, X + 0.5, -Z - 0.5, Z + 0.5, Y);
  for (let i = 0; i < 6; i++) { const y = Y - (i + 1) * (Y / 7); box(B.fine, -W - 0.4, W + 0.4, -0.4, y, Z + 0.5 + i * 0.36, Z + 0.86 + i * 0.36); ctx.solid(-W - 0.4, W + 0.4, Z + 0.5 + i * 0.36, Z + 0.86 + i * 0.36, y); }
  const slab = (x0, x1, z0, z1) => { box(B.fine, x0, x1, Y, H, z0, z1); ctx.solid(x0, x1, z0, z1, H); };
  for (const s of both) { slab(s > 0 ? X - T : -X, s > 0 ? X : -X + T, -Z, Z); for (const t of both) slab(Math.min(s * W, s * X), Math.max(s * W, s * X), t > 0 ? Z - T : -Z, t > 0 ? Z : -Z + T); }
  sweep(B.fine, rect(X, Z), [[0, H - 0.35], [0.12, H - 0.3], [0.2, H - 0.05], [0.2, H + 0.08], [-T, H + 0.08]]);
  const scrolls = [[], []];
  // scrolls of acanthus below, the procession of the imperial family above
  const F = [frame([-X, Z], [X, Z], 0, [0, 0]), frame([X, Z], [X, -Z], 0, [0, 0]), frame([X, -Z], [-X, -Z], 0, [0, 0]), frame([-X, -Z], [-X, Z], 0, [0, 0])];
  F.forEach((f, k) => {
    const L = f.L, gap = k % 2 ? null : [L / 2 - W, L / 2 + W], strips = gap ? [[0, gap[0]], [gap[1], L]] : [[0, L]], n0 = f.P(0, 0, 0), n1 = f.P(0, 0, 1), face = Math.atan2(n1[0] - n0[0], n1[2] - n0[2]);
    for (const [a, b] of strips) {
      const bar = (u0, u1, v0, v1, w) => { const p = f.P(u0, 0, 0), q = f.P(u1, 0, w); box(B.fine, Math.min(p[0], q[0]), Math.max(p[0], q[0]), v0, v1, Math.min(p[2], q[2]), Math.max(p[2], q[2]), { bottom: true }); };
      bar(a, b, Y, Y + 0.18, 0.1); bar(a, b, Y + 1.72, Y + 1.98, 0.07); for (const u of [a, b - 0.32]) bar(u, u + 0.32, Y, H - 0.35, 0.09);
      const m = Math.max(2, Math.round((b - a - 0.7) / 0.95)), step = (b - a - 0.7) / m;
      for (let i = 0; i < m; i++) for (const up of [0, 1]) { // spirals of tendril
        const cu = a + 0.35 + (i + 0.5) * step, cv = Y + 0.58 + up * 0.72, dir = (i + up) % 2 ? 1 : -1;
        const p = f.P(cu, cv, 0.015); scrolls[dir > 0 ? 0 : 1].push([p[0], p[1], p[2], face]);
      }
      const n = Math.max(1, Math.round((b - a - 0.7) / 0.52)); for (let i = 0; i < n; i++) { const p = f.P(a + 0.35 + ((i + 0.5) * (b - a - 0.7)) / n, 0, -0.02); statue(B, p[0], Y + 1.99, p[2], 1.56 + ((i * 5) % 3) * 0.04, face + (k === 1 ? 0.7 : k === 3 ? -0.7 : 0) + ((i % 3) - 1) * 0.25, k % 2 === 0 && i === 1 ? 'goddess' : ['magistrate', 'priest', 'woman', 'magistrate', 'magistrate'][(i + k) % 5]); }
    }
  });
  scrolls.forEach((list, k) => { // a tendril winding into a flower, with leaves along its outer turn
    const s = k ? -1 : 1, pt = (t) => { const r = 0.4 * (1 - t) ** 0.8 + 0.03, a = -Math.PI / 2 + t * 11; return [Math.cos(a) * r * s, Math.sin(a) * r, 0.02]; }, curve = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => new THREE.Vector3(...pt(i / 25))));
    const parts = [new THREE.TubeGeometry(curve, 44, 0.026, 5).toNonIndexed()], ball = (x, y, a, b, r) => { const g = new THREE.SphereGeometry(1, 7, 5).toNonIndexed(); g.scale(a, b, 0.045); g.rotateZ(r); g.translate(x, y, 0.02); parts.push(g); };
    for (let i = 0; i < 6; i++) ball(Math.cos(i * 1.047) * 0.075, Math.sin(i * 1.047) * 0.075, 0.055, 0.032, i * 1.047);
    for (let i = 0; i < 7; i++) { const t = 0.03 + i * 0.07, [x, y] = pt(t), a = Math.atan2(y, x); ball(x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06, 0.1, 0.035, a + s * 0.7); }
    const mesh = new THREE.InstancedMesh(mergeGeometries(parts), ctx.M.fine, list.length), m = new THREE.Matrix4(); list.forEach(([x, y, z, a], i) => mesh.setMatrixAt(i, m.makeRotationY(a).setPosition(x, y, z).premultiply(ctx.matrix)));
    mesh.receiveShadow = true; mesh.name = 'scrolls'; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  });
  for (let k = 0; k < 3; k++) { box(B.fine, -3 + k * 0.35, 3 - k * 0.35, Y, Y + 0.24 * (k + 1), -2.7 + k * 0.3, 2.4 - k * 0.4); ctx.solid(-3 + k * 0.35, 3 - k * 0.35, -2.7 + k * 0.3, 2.4 - k * 0.4, Y + 0.24 * (k + 1)); }
  box(B.fine, -2, 2, Y + 0.72, Y + 1.8, -1.6, 0.4); box(B.fine, -2.15, 2.15, Y + 1.8, Y + 1.95, -1.7, 0.5, { bottom: true }); altarTop(ctx, 2, -0.6, 1, Y + 1.95); ctx.solid(-2.1, 2.1, -1.7, 0.5, Y + 2.6);
}

// ---------- the sundial of Augustus: an obelisk whose noon shadow falls on a line of bronze; +z is north ----------
export function solarium(ctx) {
  const B = ctx.bufs, gr = [], z0 = -30;
  obelisk(ctx, gr, 0, z0, 21.8, 4.6); granite(ctx, gr); const ball = new THREE.SphereGeometry(0.42, 14, 10); ctx.extra(ball, ctx.M.gold, 0, 4.6 + 21.8 + 0.35, z0); limb(B.gold, [0, 26.7, z0], [0, 28.2, z0], 0.05);
  box(B.bronze, -0.07, 0.07, 0, 0.035, z0 + 8, 38); for (let i = 0; i <= 46; i++) { const z = z0 + 9 + i * 1.25, l = i % 5 ? 0.35 : 1.1; box(B.bronze, -l, l, 0, 0.035, z - 0.035, z + 0.035); }
}

// ---------- the column of Antoninus Pius, set up in 161 before the place of his pyre ----------
export function antonine(ctx) {
  const B = ctx.bufs;
  box(B.travertine, -4.4, 4.4, -0.4, 0.2, -4.4, 4.4); box(B.fine, -2.1, 2.1, 0.2, 0.7, -2.1, 2.1); box(B.ashlar, -1.7, 1.7, 0.7, 3.1, -1.7, 1.7); sweep(B.fine, rect(1.7, 1.7), [[0, 2.75], [0.12, 2.85], [0.3, 3], [0.3, 3.2], [-1.6, 3.2]]);
  frieze(ctx, 'DIVO ANTONINO AVG PIO', 1.73, 1.7, 2.1, 2.9); frieze(ctx, 'FILI', 1.73, 1.1, 1.45, 1);
  for (const [a, s] of [[Math.PI / 2, 1], [-Math.PI / 2, 1], [Math.PI, 0]]) { ctx.push(0, 0, a); for (let i = 0; i < 5; i++) statue(B, -1.25 + i * 0.62, 0.85, 1.66, s ? 1.2 : 1.6 - Math.abs(i - 2) * 0.12, 0, s ? 'general' : i === 2 ? 'jove' : 'woman'); ctx.pop(); }
  ctx.column(0, 3.2, 0, 16.6, 1.9, 2, true); box(B.fine, -0.8, 0.8, 19.8, 20.5, -0.8, 0.8, { bottom: true }); statue(all(B.cast), 0, 20.5, 0, 3.6, 0, 'magistrate');
  for (const s of both) for (const t of both) { box(B.fine, s * 4 - 0.15, s * 4 + 0.15, 0.2, 1.5, t * 4 - 0.15, t * 4 + 0.15); } // a bronze railing round it
  for (const s of both) for (const y of [0.6, 1.3]) { limb(B.cast, [-4, y, s * 4], [4, y, s * 4], 0.03); limb(B.cast, [s * 4, y, -4], [s * 4, y, 4], 0.03); }
  for (const s of both) for (let i = 1; i < 16; i++) { const u = -4 + i * 0.5; limb(B.cast, [u, 0.2, s * 4], [u, 1.45, s * 4], 0.016); limb(B.cast, [s * 4, 0.2, u], [s * 4, 1.45, u], 0.016); }
  ctx.solid(-4.1, 4.1, -4.1, 4.1, 3);
}
