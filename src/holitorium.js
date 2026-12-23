import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, limb, statue, sweep } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { altarTop } from './cella.js';
import { turn } from './pantheon.js';
import { stall } from './forumeast.js';

// The temples between the Theatre of Marcellus, the Capitoline and the river: Bellona, the three of the
// Forum Holitorium (the vegetable market) and the pair at Sant'Omobono. Their sites and plans follow the
// remains; heights, colours, furnishings and most of what stands around them are restored.
// In every frame +z is the front, y = 0 the ground.

const both = [-1, 1];
const cast = (B) => ({ fine: B.cast, bronze: B.cast, gold: B.gold });
const rect = (x, z, a, b = a) => [[x - a, z + b], [x + a, z + b], [x + a, z - b], [x - a, z - b]];
const mesh = (ctx, geoms, mat) => { const m = new THREE.Mesh(mergeGeometries(geoms), mat); m.castShadow = m.receiveShadow = true; ctx.extras.push(m); };

// A moulded base of stone; returns its top.
export function plinth(ctx, x, z, a, b, h, mat = ctx.bufs.travertine) {
  box(mat, x - a, x + a, 0, h, z - b, z + b);
  sweep(ctx.bufs.fine, rect(x, z, a, b), [[0.14, 0], [0.14, 0.14], [0.03, 0.26], [0, 0.3]]); sweep(ctx.bufs.fine, rect(x, z, a, b), [[0, h - 0.28], [0.12, h - 0.14], [0.14, h - 0.12], [0.14, h], [0, h]]);
  ctx.solid(x - a, x + a, z - b, z + b, h); return h;
}

// ---------- Bellona ----------

// The gilded portrait shields of the Claudii hang along the walls; before the steps stands the column over
// which a spear was thrown to declare a war.
export function bellona(ctx, o, temple) {
  const shields = (c, r) => {
    const g = [], n = 5;
    for (const s of both) for (let i = 0; i < n; i++) {
      const z = r.z0 + 3.5 + ((r.z1 - r.z0 - 6) * i) / (n - 1), y = r.y + 3.3, x = s * (r.a - 0.12);
      const disc = new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); disc.scale(1, 0.22, 1); disc.rotateZ((s * Math.PI) / 2); disc.translate(x, y, z);
      const head = new THREE.SphereGeometry(0.17, 10, 8); head.scale(0.8, 1.2, 1); head.translate(x - s * 0.2, y + 0.06, z); const rim = new THREE.TorusGeometry(0.62, 0.05, 6, 20); rim.rotateY(Math.PI / 2); rim.translate(x, y, z);
      g.push(disc, head, rim);
    }
    mesh(c, g.map((q) => q.applyMatrix4(c.matrix)), c.M.gold);
  };
  temple(ctx, { ...o, cult: { ...o.cult, extra: shields } });
  const z = o.d / 2 + 9, B = ctx.bufs, y = plinth(ctx, 0, z, 0.8, 0.8, 1); ctx.column(0, y, z, 4.4, 0.55, 5, 'doric'); box(B.travertine, -0.4, 0.4, y + 4.4, y + 4.6, z - 0.4, z + 0.4); statue(cast(B), 0, y + 4.6, z, 1.3, 0, 'minerva');
}

// ---------- the vegetable market and its three temples ----------

export function holitorium(ctx, temple) {
  const B = ctx.bufs, at = (x, z, a, fn) => { ctx.push(x, z, a); fn(); ctx.pop(); };
  // Janus, next to the theatre: Ionic, without columns behind
  at(16, -7, 0, () => temple(ctx, { w: 14, d: 26, podium: 2, colH: 8, cols: 6, peripteral: true, sinePostico: true, order: 'ionic', ctint: 9, noAltar: true, text: 'IANO', cult: { who: ['jupiter'], h: 3.2, wall: 'painted', panel: 'fresco', floor: 'mosaic' } }));
  // Juno Sospita, the largest: Ionic, three rows deep in front
  at(0, -8, 0, () => temple(ctx, { w: 15, d: 30, podium: 2.4, colH: 9.4, cols: 6, peripteral: true, deep: true, order: 'ionic', ctint: 9, noAltar: true, text: 'IVNONI SOSPITAE', cult: { who: ['pallas'], h: 3.2, order: 'pilasters', panel: 'giallo', floor: 'cubes' } }));
  // Hope: small, plain and Doric, its travertine columns under white stucco
  at(-14.4, -6, 0, () => temple(ctx, { w: 11, d: 25, podium: 1.6, colH: 6.3, dia: 0.86, cols: 6, peripteral: true, order: 'doric', noAltar: true, antefix: 'roof', text: 'SPEI', cult: { who: ['woman'], h: 2.6, wall: 'painted', panel: 'fresco', floor: 'squares' } }));

  // an altar before each
  for (const [x, z] of [[16, 9.6], [0, 10.4], [-14.4, 9.4]]) { const y = plinth(ctx, x, z, 1.2, 0.7, 1.2, B.fine); at(x, 0, 0, () => altarTop(ctx, 1.25, z, 0.72, y)); }
  // the market: stalls in two rows, and the bronze elephant that gave its name to a corner of it
  [[-19, 16.5, 0.1], [-9, 16.5, -0.05], [6.5, 16.8, 0.08], [12, 16.4, -0.1], [21.5, 16.6, 0.05], [-14, 21.5, Math.PI], [7, 21.7, Math.PI + 0.1], [17.5, 21.4, Math.PI - 0.08]].forEach(([x, z, a], i) => at(x, z, a, () => stall(ctx, i)));
  const h = plinth(ctx, -1.5, 18.5, 1.3, 2.3, 1.5); elephant(ctx, -1.5, h, 18.5, 0.85);
}

// A figure put together from balls and tapering tubes; `g` collects the parts.
export function modeller() {
  const g = [], ball = (r, sx, sy, sz, px, py, pz) => { const s = new THREE.SphereGeometry(r, 18, 12); s.scale(sx, sy, sz); s.translate(px, py, pz); g.push(s); };
  const tube = (pts, r0, r1, n = 12) => { // a limb that tapers along a curve
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), t = new THREE.TubeGeometry(c, n, 1, 10), pos = t.getAttribute('position'), P = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, P); const r = r0 + ((r1 - r0) * i) / n; for (let j = 0; j <= 10; j++) { const q = i * 11 + j; pos.setXYZ(q, P.x + (pos.getX(q) - P.x) * r, P.y + (pos.getY(q) - P.y) * r, P.z + (pos.getZ(q) - P.z) * r); } }
    t.computeVertexNormals(); g.push(t);
  };
  return { g, ball, tube };
}

// An elephant in bronze, k times life size, facing +z.
function elephant(ctx, x, y, z, k) {
  const { g, ball, tube } = modeller();
  ball(0.8, 0.86, 0.95, 1.5, 0, 1.75, -0.2); ball(0.62, 0.9, 1.05, 0.9, 0, 1.95, 0.75); ball(0.5, 0.86, 1.1, 0.9, 0, 2.2, 1.35); ball(0.36, 1.1, 0.8, 0.8, 0, 2.55, 1.35); // barrel, shoulders, head, brow
  for (const s of both) {
    tube([[s * 0.4, 1.6, 0.75], [s * 0.42, 0.9, 0.82 + s * 0.12], [s * 0.42, 0.06, 0.78 + s * 0.2]], 0.29, 0.2); tube([[s * 0.4, 1.6, -0.95], [s * 0.42, 0.85, -0.86 - s * 0.1], [s * 0.42, 0.06, -1 - s * 0.18]], 0.34, 0.2);
    for (const [zz, o] of [[0.8, s * 0.2], [-0.98, -s * 0.18]]) ball(0.24, 1, 0.45, 1.1, s * 0.42, 0.08, zz + o);
    ball(0.5, 0.12, 1, 0.8, s * 0.56, 2.12, 1.08); tube([[s * 0.2, 1.92, 1.68], [s * 0.26, 1.6, 2.05], [s * 0.24, 1.68, 2.42]], 0.07, 0.02); // ears, tusks
  }
  tube([[0, 2.15, 1.62], [0, 1.7, 1.98], [0, 1.0, 2.04], [0, 0.55, 2.16], [0, 0.6, 2.46]], 0.2, 0.07, 18); tube([[0, 2.0, -1.35], [0, 1.6, -1.52], [0, 1.05, -1.5]], 0.05, 0.03);
  const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(k, k, k)); mesh(ctx, g.map((q) => q.applyMatrix4(m).applyMatrix4(ctx.matrix)), ctx.M.cast);
  box(ctx.bufs.cast, x - 0.75 * k, x + 0.75 * k, y - 0.01, y + 0.05, z - 1.6 * k, z + 2.3 * k);
}

// ---------- Fortuna and Mater Matuta, at Sant'Omobono ----------

export function omobono(ctx, temple, quadriga) {
  const B = ctx.bufs, W = 23.5, D = 22, Y = 1, ST = 1.6;
  // the travertine platform the two share, with steps along the street
  box(B.stone, -W, W, -3, Y - 0.25, -D, D - ST, { top: false }); box(B.travertine, -W - 0.12, W + 0.12, Y - 0.25, Y, -D - 0.12, D - ST, { bottom: true, top: B.paving }); ctx.solid(-W, W, -D, D - ST, Y);
  for (let i = 0; i < 3; i++) box(B.travertine, -W, W, -1, (Y * (3 - i)) / 4, D - ST + (i * ST) / 3, D - ST + ((i + 1) * ST) / 3);
  ctx.solid(-W, W, D - ST, D, Y, 0);
  ctx.lower(Y, () => {
    const one = { w: 17, d: 27, podium: 1.5, colH: 8.6, cols: 4, porch: 2, noAltar: true, engaged: true, ctint: 9, roof: 'roof' };
    for (const [x, text, cult] of [[13.5, 'FORTVNAE', { who: ['goddess'], h: 3.6, gilt: true, panel: 'giallo', floor: 'squares' }], [-13.5, 'MATRI MATVTAE', { who: ['matron'], h: 3, panel: 'verde', floor: 'cubes' }]]) {
      ctx.push(x, -8); temple(ctx, { ...one, text, cult }); ctx.pop();
      altarU(x, 11.4);
    }
    // bases for the bronzes that Fulvius Flaccus brought from Volsinii, a round one between two square
    turn(B.fine, [[1.75, 0], [1.75, 0.2], [1.55, 0.35], [1.5, 1], [1.7, 1.15], [1.7, 1.3], [0, 1.3]], { n: 28, z: -1 }); ctx.solid(-1.4, 1.4, -2.4, 0.4, 1.3); statue(cast(B), 0, 1.3, -1, 2.1, 0, 'hercules');
    for (const [z, who] of [[-8, 'mercury'], [-14, 'castor']]) { const y = plinth(ctx, 0, z, 1.1, 1.1, 1.3); for (const s of both) statue(cast(B), s * 0.5, y, z, 1.7, s * 0.3, s < 0 ? who : 'woman'); }
    ctx.push(0, 14); gate(); ctx.pop();
  });

  function altarU(x, z) { // an old altar shaped like a U, with cushion mouldings
    for (const [a, b, c, d] of [[-1.7, 1.7, -0.9, -0.1], [-1.7, -0.9, -0.1, 0.9], [0.9, 1.7, -0.1, 0.9]]) box(B.peperino, x + a, x + b, 0, 1.1, z + c, z + d);
    const U = [[-1.7, 0.9], [-0.9, 0.9], [-0.9, -0.1], [0.9, -0.1], [0.9, 0.9], [1.7, 0.9], [1.7, -0.9], [-1.7, -0.9]].map(([a, b]) => [x + a, z + b]);
    sweep(B.peperino, U, [[0, 0], [0.16, 0.06], [0.2, 0.18], [0.16, 0.3], [0, 0.36]]); sweep(B.peperino, U, [[0, 0.74], [0.16, 0.8], [0.2, 0.92], [0.16, 1.04], [0, 1.1]]);
    ctx.push(x, 0); altarTop(ctx, 1.6, z - 0.5, 0.38, 1.1); ctx.pop(); ctx.solid(x - 1.8, x + 1.8, z - 1, z + 1, 1.1);
  }

  // The gate of triumphs: an arch open on all four sides, under a gilded chariot.
  function gate() {
    const A = 4.2, R = 1.65, V = 4.7, HC = 8.2, HT = 10.8;
    for (let k = 0; k < 4; k++) {
      ctx.push(0, 0, (k * Math.PI) / 2);
      const F = frame([-A, A], [A, A], 0, [0, 0]), o = { u0: A - R, u1: A + R, v0: 0, v1: V, rise: R };
      panel(B.fine, F, 0, 2 * A, 0, HT, [o]); reveal(B.fine, F, o, 0, -(A - R));
      panel(B.inner, frame([R, R], [-R, R], 0, [0, 0]), 0, 2 * R, V, V + R + 0.5, [{ u0: 0, u1: 2 * R, v0: V, v1: V, rise: R }]);
      for (let i = 0; i < 14; i++) { const p = (j, r) => { const a = Math.PI - (Math.PI * j) / 14; return [A + Math.cos(a) * r, V + Math.sin(a) * r]; }, [a, b, c, d] = [p(i, R), p(i + 1, R), p(i + 1, R + 0.45), p(i, R + 0.45)]; B.fine.quad(F.P(...a, 0.12), F.P(...b, 0.12), F.P(...c, 0.12), F.P(...d, 0.12)); B.fine.quad(F.P(...d, 0.12), F.P(...c, 0.12), F.P(...c, 0), F.P(...d, 0)); }
      for (const u of [A - R, A + R]) fbox(B.fine, F, u - 0.5, u + 0.5, V - 0.35, V, 0, 0.16);
      for (const u of [0.75, 2 * A - 0.75]) { fbox(B.fine, F, u - 0.55, u + 0.55, 0, 1.3, 0, 0.75); const c = F.P(u, 0, 0.22); ctx.column(c[0], 1.3, c[2], HC - 2.7, 0.72, 3, true); fbox(B.marble, F, u - 0.5, u + 0.5, HC + 0.3, HT - 0.5, 0, 0.12); }
      fbox(B.marble, F, 2.1, 2 * A - 2.1, HC + 0.35, HT - 0.55, 0, 0.1); // a relief on the attic
      ctx.pop();
    }
    const S = rect(0, 0, A);
    sweep(B.fine, S, [[0, HC - 1.4], [0.6, HC - 1.4], [0.6, HC - 0.9], [0.55, HC - 0.88], [0.55, HC - 0.4], [0.95, HC - 0.2], [1, HC], [0, HC]]); sweep(B.fine, S, [[0, HT - 0.4], [0.3, HT - 0.15], [0.35, HT], [0, HT]]);
    box(B.fine, -A, A, HT - 0.05, HT, -A, A); B.coffer.quad([-R, V + R + 0.45, -R], [R, V + R + 0.45, -R], [R, V + R + 0.45, R], [-R, V + R + 0.45, R]);
    for (const x of both) for (const z of both) ctx.solid(Math.min(x * R, x * A), Math.max(x * R, x * A), Math.min(z * R, z * A), Math.max(z * R, z * A), HT);
    quadriga({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, HT, 0.4, 1.05, 'imperator');
  }
}
