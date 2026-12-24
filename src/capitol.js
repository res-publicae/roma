import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing, band, beam } from './vestals.js';
import { trophy } from './fora.js';

// The Area Capitolina: the precinct of Jupiter Optimus Maximus on the southern summit of the Capitoline,
// a levelled terrace on retaining walls, closed by porticoes and crowded with small temples, altars,
// statues and trophies. The main gate opened where the Clivus Capitolinus came up from the Forum; a
// stair of a hundred steps climbed to the Porta Pandana at the southern corner. Written sources name the
// monuments, but almost nothing of them is left, so their places here are a reading of those texts.
//
// +z is the front of the temple (south-east), +x the side of the Forum; y = 0 is the square.

const X0 = -56, X1 = 64, Z0 = -44, Z1 = 86;                    // outer faces of the precinct
const C = [-49.5, 57.5, -37.5, 79.5];                          // line of the colonnade
const FL = 0.15, COLH = 6.6, WALL = 9.4, T = 0.9, FOOT = -15;  // floor, columns, wall, its thickness, foot of the retaining walls
const NX = 30, NZ = 33, GZ = C[2] + (24.5 * (C[3] - C[2])) / NZ, GW = 3.6; // bays; middle and half width of the main gate
const PX = -44, PW = 1.7;                                      // the Porta Pandana
const both = [-1, 1], DOWN = [0, -1, 0], OUTER = [X0, X1, Z0, Z1];

export function capitol(ctx, o, temple, quadriga, arch) {
  const B = ctx.bufs, GILT = { fine: B.gold, bronze: B.gold, gold: B.gold }, CAST = { fine: B.cast, bronze: B.cast, gold: B.gold };
  const add = (geoms, mat, shadow = true) => { const m = new THREE.Mesh(geoms.length > 1 ? mergeGeometries(geoms) : geoms[0], mat); m.castShadow = m.receiveShadow = shadow; ctx.extras.push(m); };
  const lathe = (pts, x, y, z, seg = 12) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg); g.translate(x, y, z); g.applyMatrix4(ctx.matrix); return g; };

  jupiter(); portico(); walls(); mainGate(); steps(); shrines(); altars(); monuments(); hut();

  // Domitian's temple: three rows of columns before a cella with a door for each of the three gods,
  // and Jupiter's four-horse chariot on the roof with Mars and Venus at the corners.
  function jupiter() {
    temple(ctx, { ...o, noAltar: true, sinePostico: true, deep: true, triple: true, triad: true, cult: [
      { who: ['goddess'], order: 'columns', floor: 'cubes', tint: 4 }, { who: ['jove'], gilt: true, order: 'columns', tint: 3, h: 9, panel: 'porfido', floor: 'squares' }, { who: ['pallas'], floor: 'cubes', order: 'columns', tint: 4 }], crown: (yp, yc, z, xe, s) => {
      if (s > 0) {
        box(B.fine, -5.6, 5.6, yp - 1.7, yp + 0.5, z - 5.2, z + 0.3); quadriga(GILT, 0, yp + 0.5, z - 1.9, 1.75, 'joviter');
      } else { box(B.fine, -0.7, 0.7, yp - 0.3, yp + 0.6, z - 0.6, z + 0.6); statue(GILT, 0, yp + 0.6, z, 3.4, Math.PI, 'minerva'); }
      for (const e of both) { box(B.fine, e * xe - 0.7, e * xe + 0.7, yc - 0.2, yc + 0.8, z - 0.6, z + 0.6); statue(GILT, e * xe, yc + 0.8, z, 3.2, s > 0 ? 0 : Math.PI, s < 0 ? 'priest' : e < 0 ? 'general' : 'woman'); }
    } });
    // gilded shields along the architrave
    const zf = o.d / 2 - Math.min(o.podium * 1.5, o.d * 0.25), y = o.podium + o.colH + o.colH * 0.11, F = frame([-o.w / 2 + 1, zf - 0.72], [o.w / 2 - 1, zf - 0.72], 0, [0, 0]);
    for (let i = 0; i < 11; i++) disc(F, F.L * ((i + 0.5) / 11), y, 0.62, 0.02);
    for (const s of both) for (const [z, role] of [[zf + 1.2, 'general'], [zf + 4.6, 'magistrate']]) { // on the walls beside the steps
      if (z > zf + 2) continue; const x = s * (o.w / 2 - 0.5); box(B.fine, x - 0.6, x + 0.6, o.podium, o.podium + 0.9, z - 0.6, z + 0.6); statue(CAST, x, o.podium + 0.9, z, 2.6, 0, role);
    }
  }
  function disc(F, u, v, r, w) { const n = 14, P = (a, k, d) => F.P(u + Math.cos(a) * r * k, v + Math.sin(a) * r * k, w + d); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, dir = [F.P(0, 0, 1)[0] - F.P(0, 0, 0)[0], 0, F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2]]; facing(B.gold, dir, P(a, 1, 0.02), P(b, 1, 0.02), P(b, 0.82, 0.12), P(a, 0.82, 0.12)); facing(B.gold, dir, P(a, 0.82, 0.12), P(b, 0.82, 0.12), P(0, 0, 0.2), P(0, 0, 0.2)); } }

  function portico() {
    const inner = [C[0] + 0.7, C[1] - 0.7, C[2] + 0.7, C[3] - 0.7], y = FL + COLH;
    band(B.paving, OUTER, FL, inner, FL); beam(B.fine, inner, -0.3, FL - 0.004, 0.08);
    ctx.solid(X0, X1, C[3] - 0.7, Z1, FL); ctx.solid(X0, X1, Z0, C[2] + 0.7, FL); ctx.solid(X0, C[0] + 0.7, Z0, Z1, FL); ctx.solid(C[1] - 0.7, X1, Z0, Z1, FL);
    const post = (x, z) => ctx.column(x, FL, z, COLH, 0.7, 4, true);
    for (let i = 0; i <= NX; i++) for (const z of [C[2], C[3]]) post(C[0] + ((C[1] - C[0]) * i) / NX, z);
    for (let i = 1; i < NZ; i++) for (const x of [C[0], C[1]]) { const z = C[2] + ((C[3] - C[2]) * i) / NZ; if (!(x > 0 && Math.abs(z - GZ) < 2)) post(x, z); }
    beam(B.fine, C, y, y + 0.7, 0.36); beam(B.fine, C, y + 0.7, y + 0.95, 0.55);
    band(B.wood, OUTER, y + 0.6, C, y + 0.6, DOWN); band(B.roof, OUTER, WALL + 0.3, [C[0] + 0.8, C[1] - 0.8, C[2] + 0.8, C[3] - 0.8], y + 0.9);
  }

  // One side of the enclosure: painted inside, stuccoed outside, on a tufa retaining wall `drop` deep.
  function side(a, b, ops, drop) {
    const F = frame(a, b, 0, [4, 20]), I = { ...F, back: !F.back }, L = F.L, cut = (v0, v1) => ops.filter((e) => e.v0 < v1 && e.v1 + (e.rise ?? 0) > v0).map((e) => ({ ...e, v0: Math.max(v0, e.v0), v1: Math.min(v1, e.v1) }));
    panel(B.travertine, F, 0, L, 0, WALL, ops); panel(B.fresco, I, 0, L, 0, 1.9, cut(0, 1.9).map((e) => ({ ...e, rise: 0 })), -T); panel(B.painted, I, 0, L, 1.9, WALL, cut(1.9, WALL), -T);
    let r = 0; for (const e of [...ops.filter((d) => d.v0 < 0.3), { u0: L }]) { fbox(B.fine, I, r, e.u0, 1.85, 2, -T - 0.06, -T); r = e.u1; }
    let u = 0; for (const e of [...ops, null]) { const end = e ? e.u0 : L; ctx.solidFrame(F, u, end, -T, 0, WALL); if (e) { if (e.v0 > 0.3) ctx.solidFrame(F, e.u0, e.u1, -T, 0, WALL); u = e.u1; } }
    for (const e of ops) { reveal(B.fine, F, e, 0, -T); for (const [G, w] of [[F, 0], [F, -T - 0.1]]) { for (const s of both) { const c = s < 0 ? e.u0 : e.u1; fbox(B.fine, G, c - 0.16 + s * 0.16, c + 0.16 + s * 0.16, e.v0, e.v1, w, w + 0.1); } fbox(B.fine, G, e.u0 - 0.4, e.u1 + 0.4, e.v1 + (e.rise ?? 0), e.v1 + (e.rise ?? 0) + 0.3, w, w + 0.14); } if (e.v0 > 0.3) fbox(B.bronze, F, e.u0, e.u1, e.v0 + 0.9, e.v0 + 0.96, -0.5, -0.44); }
    fbox(B.travertine, F, 0, L, WALL - 0.1, WALL + 0.32, -T, 0.4); fbox(B.travertine, F, 0, L, WALL - 1.1, WALL - 0.75, 0, 0.12); fbox(B.travertine, F, 0, L, -0.9, 0, 0, 0.3);
    const n = Math.round(L / 6), w = L / n, way = ops.find((e) => e.v0 === 0), rising = (c) => way && c > way.u0 - 24 && c < way.u1 + 24; // by a gate the ground comes up to the threshold: no buttresses or arches there
    for (let i = 0; i <= n; i++) { const c = Math.min(L - 0.45, Math.max(0.45, i * w)); if (!ops.some((e) => c > e.u0 - 0.8 && c < e.u1 + 0.8)) { fbox(B.travertine, F, c - 0.35, c + 0.35, 0, WALL - 1.6, 0, 0.16); fbox(B.travertine, F, c - 0.45, c + 0.45, WALL - 1.6, WALL - 1.1, 0, 0.22); } if (drop > 5 && !rising(c)) fbox(B.peperino, F, c - 0.8, c + 0.8, -drop, -0.9, 0, 1); }
    const arches = drop > 5 ? Array.from({ length: n }, (_, i) => ({ u0: (i + 0.5) * w - 1.5, u1: (i + 0.5) * w + 1.5, v0: -drop, v1: -4.4, rise: 1.5 })).filter((e) => !rising((e.u0 + e.u1) / 2)) : [];
    panel(B.peperino, F, 0, L, -drop, 0, arches); for (const e of arches) { reveal(B.peperino, F, e, 0, -0.7); q(B.peperino, F, [e.u0, -drop, -0.7], [e.u1, -drop, -0.7], [e.u1, -2.9, -0.7], [e.u0, -2.9, -0.7]); }
    return F;
  }
  function walls() {
    const view = (L, skip) => { const n = 12, w = L / n; return Array.from({ length: n }, (_, i) => ({ u0: (i + 0.5) * w - 1.1, u1: (i + 0.5) * w + 1.1, v0: 2.1, v1: 4.6, rise: 1.1 })).filter((e) => !skip || e.u0 > skip[1] + 1 || e.u1 < skip[0] - 1); }; // windows over the river and the valley
    const door = { u0: PX - X0 - PW, u1: PX - X0 + PW, v0: 0, v1: 3.4, rise: PW };
    side([X0, Z0], [X0, Z1], view(Z1 - Z0), -FOOT); side([X0, Z1], [X1, Z1], [door, ...view(X1 - X0, [door.u0, door.u1])].sort((a, b) => a.u0 - b.u0), -FOOT);
    side([X1, Z0], [X1, Z1], [{ u0: GZ - Z0 - GW, u1: GZ - Z0 + GW, v0: 0, v1: 6.2 }], -FOOT); side([X0, Z0], [X1, Z0], [], 4);
    // statues against the back walls, and the bronze tablets of treaties and laws between them
    for (let i = 0; i < 9; i++) for (const s of both) { const z = -30 + i * 11.6; if (s > 0 && Math.abs(z - GZ) < 7) continue; plinth(s < 0 ? X0 + T + 0.75 : X1 - T - 0.75, z, 0.55, 1.1, -s * Math.PI / 2, (i + (s > 0)) % 3 ? B : CAST, ['magistrate', 'woman', 'priest', 'magistrate', 'general'][(i * 2 + (s > 0)) % 5], 1.95, FL); }
    const F = frame([X0, Z1 - T], [X1, Z1 - T], 0, [0, 999]);
    for (let i = 0; i < 12; i++) { const u = 23 + i * 8, m = u + (i % 2) * 0.4; if ((m % 10) > 3.4 && (m % 10) < 6.6) continue; fbox(B.cast, F, m - 0.6, m + 0.6, 2.4, 4.2, 0, 0.05); for (let k = 0; k < 7; k++) fbox(B.bronze, F, m - 0.48, m + 0.48 - ((k * 37) % 5) * 0.06, 4 - k * 0.22, 4.06 - k * 0.22, 0.05, 0.06); }
  }

  // The gate towards the Forum, bronze doors standing open, and the arch of Scipio Africanus on the road.
  function mainGate() {
    ctx.push(X1, GZ, Math.PI / 2);
    const h = 7.4, d = 0.8, W = 6.3, z = 4.6, y = 0.1 + h;
    box(B.travertine, -W - 0.3, W + 0.3, -6, 0.1, 0, z + 0.9); ctx.solid(-W - 0.3, W + 0.3, 0, z + 0.9, 0.1);
    for (const x of [-5.6, -2.5, 2.5, 5.6]) { ctx.column(x, 0.1, z, h, d, 0, true); if (Math.abs(x) > 3) fbox(B.fine, frame([-W, 0], [W, 0], 0, [0, -9]), x + W - 0.4, x + W + 0.4, 0, y, 0, 0.3); }
    for (const [a, b, c, e] of [[-W, W, z - 0.42, z + 0.42], [-W, -W + 0.84, 0, z - 0.42], [W - 0.84, W, 0, z - 0.42]]) box(B.fine, a, b, y, y + 0.9, c, e, { bottom: true });
    box(B.fine, -W - 0.35, W + 0.35, y + 0.9, y + 1.25, -0.2, z + 0.8, { bottom: true }); B.coffer.quad([-W, y + 0.1, 0], [W, y + 0.1, 0], [W, y + 0.1, z], [-W, y + 0.1, z]);
    gable(B.roof, B.fine, -W - 0.35, W + 0.35, y + 1.25, -T, z + 0.8, { rise: 2, over: 0.15 }); statue(GILT, 0, y + 3.3, z + 0.4, 1.8, 0, 'jupiter');
    for (const s of both) { const a = s * GW, b = s * (GW - 0.12); box(B.door, Math.min(a, b), Math.max(a, b), 0.15, 6.1, -T - 3.3, -T); for (const v of [1, 2.7, 4.4]) for (const u of [0.35, 1.9]) box(B.gold, Math.min(b, b - s * 0.05), Math.max(b, b - s * 0.05), v, v + 1.2, -T - u - 1, -T - u); ctx.solid(Math.min(a, b), Math.max(a, b), -T - 3.3, -T, 6); }
    ctx.push(0, 10.5); arch(ctx, { w: 11.5, d: 3.6, h: 11.5, figures: 7 }); // seven gilded statues and two horses stood on it, two marble basins before it
    for (const s of both) statue(GILT, s * 4.6, 11.9, -0.2, 0.9, 0, 'horse');
    ctx.pop();
    for (const s of both) { const x = s * 8.4, zz = 9.5; box(B.fine, x - 0.35, x + 0.35, -0.6, 0.75, zz - 0.35, zz + 0.35); add([lathe([[0.3, 0.7], [0.75, 0.82], [1.05, 1.08], [1.08, 1.16], [0.96, 1.16], [0.85, 1.02]], x, 0, zz, 20)], ctx.M.marbleFlat); add([lathe([[0.93, 1.09], [0, 1.09]], x, 0, zz, 20)], ctx.M.pool, false); ctx.solid(x - 0.9, x + 0.9, zz - 0.9, zz + 0.9, 1.16); }
    ctx.pop();
  }

  // The Centus Gradus: a hundred steps in four flights from the river side to the Porta Pandana.
  function steps() {
    ctx.push(PX, Z1); const w = 2.6, R = 0.35;
    let y = 0, z = 0; const land = (l) => { box(B.travertine, -w, w, y - 9, y, z, z + l); rail(y, y, l); ctx.solid(-w, w, z, z + l, y); z += l; };
    function rail(ya, yb, l) { for (const s of both) { const a = s > 0 ? w : -w - 0.55, b = s > 0 ? w + 0.55 : -w; const V = [[a, z], [b, z], [b, z + l], [a, z + l]], t = [ya, ya, yb, yb]; facing(B.travertine, [0, 1, 0], ...V.map((v, i) => [v[0], t[i] + 0.95, v[1]])); for (const x of [a, b]) facing(B.peperino, [x === a ? -1 : 1, 0, 0], [x, ya - 9, z], [x, yb - 9, z + l], [x, yb + 0.95, z + l], [x, ya + 0.95, z]); facing(B.peperino, [0, 0, 1], [a, yb - 9, z + l], [b, yb - 9, z + l], [b, yb + 0.95, z + l], [a, yb + 0.95, z + l]); ctx.solid(a, b, z, z + l, ya + 1.1, yb + 1.1); } }
    land(3.5);
    for (const [n, l] of [[20, 13], [33, 18.5], [33, 18.5], [14, 7]]) {
      const run = l / n, y1 = y - n * R; for (let i = 0; i < n; i++) box(B.travertine, -w, w, y - 9, y - (i + 1) * R, z + i * run, z + (i + 1) * run);
      ctx.solid(-w, w, z, z + l, y, y1); rail(y, y1, l); z += l; y = y1; if (n !== 14) land(2.6);
    }
    for (const s of both) { box(B.peperino, s * 3.3 - 0.8, s * 3.3 + 0.8, y - 2, y + 2.4, z - 0.2, z + 1.4); box(B.travertine, s * 3.3 - 0.95, s * 3.3 + 0.95, y + 2.4, y + 2.7, z - 0.35, z + 1.55, { bottom: true }); statue(B, s * 3.3, y + 2.7, z + 0.6, 2.2, 0, 'priest'); ctx.solid(s * 3.3 - 0.8, s * 3.3 + 0.8, z - 0.2, z + 1.4, y + 2.7); }
    ctx.pop();
  }

  // The small temples round the square.
  function shrines() {
    const at = (x, z, a, p, more) => { ctx.push(x, z, a); temple(ctx, { noAltar: true, ...p }); more?.(); ctx.pop(); };
    at(46, 68, -Math.PI / 2, { w: 13, d: 20, podium: 1.8, colH: 8.4, cols: 6, porch: 2, cellaMat: 'fine', cult: { who: ['jupiter'], h: 4, panel: 'verde' } }, () => { // Jupiter Tonans, the "doorkeeper": all of marble, bells along the gable
      const ey = 1.8 + 8.4 + 8.4 * 0.22, zf = 10 - 2.7, bells = []; for (let i = 0; i < 13; i++) bells.push(lathe([[0.02, 0.34], [0.07, 0.3], [0.1, 0.12], [0.16, 0], [0.13, 0.01]], -6 + i, ey - 0.42, zf + 0.35, 8)); add(bells, ctx.M.bronze);
      for (const s of both) plinth(s * 4.6, 12.2, 0.6, 1.3, 0, CAST, 'castor', 2.1); // Castor and Pollux stood before it
    });
    at(-36, 66, Math.PI / 2, { w: 13, d: 19, podium: 2.2, colH: 8, cols: 6, porch: 2, cult: { who: ['woman'], h: 3.6, wall: 'painted', floor: 'mosaic' } });                              // Fides
    at(-38.5, 9, 0, { w: 11.5, d: 17, podium: 2, colH: 7.4, cols: 4, porch: 2, cult: { who: ['goddess'], wall: 'painted', floor: 'mosaic' } });                                      // Ops
    at(45.5, 13, -Math.PI / 2, { w: 12.5, d: 17, podium: 2.2, colH: 8.2, cols: 4, porch: 2, cellaMat: 'fine', cult: { who: ['jupiter'], h: 3.8 } });       // Jupiter Custos, facing the right side of the great temple
    at(-39.5, -17, 0, { w: 8.5, d: 12.5, podium: 1.2, colH: 5.4, cols: 4, porch: 1, cult: { wall: 'painted', panel: 'fresco', floor: 'mosaic', extra: spoils } });                                 // Jupiter Feretrius, small and very old
    at(46, -16, -Math.PI / 2, { w: 10, d: 13, podium: 0.8, colH: 5.8, cols: 4, porch: 1, cult: { wall: 'painted', panel: 'fresco', floor: 'mosaic', extra: (c, r) => statue(GILT, 0, 0.84, r.z0 + 3.4, 1, 0, 'chariot') } });                            // the shed of the sacred chariots
    const p = ctx.toWorld(-46.3, 0, -4.5); ctx.plants.push(['oak', p[0], p[1] - 0.05, p[2], 0.5]);                      // Romulus hung his spoils on an oak
  }

  // Jupiter Feretrius had no statue: his sceptre and flint, and armour taken from enemy kings.
  function spoils(c, r) {
    box(B.inner, -0.7, 0.7, r.y, r.y + 1.1, r.z0 + 0.5, r.z0 + 1.5); ctx.solid(-0.7, 0.7, r.z0 + 0.5, r.z0 + 1.5, r.y + 1.1); box(B.black, 0.15, 0.45, r.y + 1.1, r.y + 1.3, r.z0 + 0.85, r.z0 + 1.1); limb(B.gold, [-0.35, r.y + 1.1, r.z0 + 1], [-0.35, r.y + 2.9, r.z0 + 0.9], 0.03);
    const shields = [];
    for (const s of both) for (const z of [r.z0 + 2, r.z0 + 4.4]) { // shields over crossed spears, hung on the walls
      const g = new THREE.LatheGeometry([[0, 0.16], [0.1, 0.15], [0.13, 0.1], [0.42, 0.05], [0.5, 0.06], [0.52, 0.0]].reverse().map(([a, b]) => new THREE.Vector2(a, b)), 24);
      g.rotateZ((s * Math.PI) / 2).translate(s * (r.a - 0.22), r.y + 2.3, z).applyMatrix4(ctx.matrix); shields.push(g);
      for (const e of both) { const x = s * (r.a - 0.17); limb(B.wood, [x, r.y + 1.3, z - e * 0.65], [x, r.y + 3.2, z + e * 0.65], 0.02); limb(B.cast, [x, r.y + 3.2, z + e * 0.65], [x, r.y + 3.45, z + e * 0.735], 0.035); }
    }
    add(shields, ctx.M.bronze);
  }

  // A statue on a moulded pedestal: half width r, height h.
  function plinth(x, z, r, h, face, bufs, role, size, y = 0) {
    box(B.fine, x - r - 0.14, x + r + 0.14, y - 0.2, y + 0.24, z - r - 0.14, z + r + 0.14); box(B.ashlar, x - r, x + r, y + 0.24, y + h - 0.18, z - r, z + r); box(B.fine, x - r - 0.12, x + r + 0.12, y + h - 0.18, y + h, z - r - 0.12, z + r + 0.12, { bottom: true });
    statue(bufs, x, y + h, z, size, face, role); ctx.solid(x - r - 0.14, x + r + 0.14, z - r - 0.14, z + r + 0.14, y + h);
  }

  // The great altar before the steps, its fire burning, and lesser ones about the square.
  function altars() {
    const z = 45.5; for (let i = 0; i < 4; i++) { const g = 1.6 - i * 0.4; box(B.fine, -4.4 - g, 4.4 + g, -0.2, 0.22 * (i + 1), z - 2.4 - g, z + 2.4 + g); ctx.solid(-4.4 - g, 4.4 + g, z - 2.4 - g, z + 2.4 + g, 0.22 * (i + 1)); }
    const y = 0.88; box(B.fine, -3.4, 3.4, y, y + 0.35, z - 1.5, z + 1.5); box(B.ashlar, -3.1, 3.1, y + 0.35, y + 1.55, z - 1.25, z + 1.25); box(B.fine, -3.35, 3.35, y + 1.55, y + 1.8, z - 1.45, z + 1.45, { bottom: true }); ctx.solid(-3.4, 3.4, z - 1.5, z + 1.5, y + 1.8);
    for (const s of both) { box(B.fine, s * 3.1 - 0.22, s * 3.1 + 0.22, y + 1.8, y + 2.15, z - 1.4, z + 1.4); const F = frame([-3.1, z + s * 1.25], [3.1, z + s * 1.25], 0, [0, z]); for (let i = 0; i < 9; i++) { const c = F.P(0.6 + i * 0.625, y + 0.4, 0.08); statue(B, c[0], c[1], c[2], 1.05, s > 0 ? 0 : Math.PI, 'figure'); } for (const x of [-2.9, 2.9]) fbox(B.fine, F, x + 3.1 - 0.12, x + 3.1 + 0.12, y + 0.35, y + 1.55, 0, 0.12); }
    box(B.dark, -1.6, 1.6, y + 1.8, y + 1.9, z - 0.9, z + 0.9); for (let i = 0; i < 7; i++) limb(B.wood, [-1.2 + i * 0.4, y + 1.95, z - 0.8], [-1.1 + i * 0.4, y + 2.05, z + 0.8], 0.09); for (let i = 0; i < 4; i++) limb(B.wood, [-1.4, y + 2.12, z - 0.6 + i * 0.4], [1.4, y + 2.12, z - 0.55 + i * 0.4], 0.08);
    const fl = []; for (const [x, dz, k] of [[-0.75, 0, 0.9], [0, 0.1, 1.25], [0.75, -0.05, 0.95]]) fl.push(lathe([[0.5, 0], [0.48, 0.2], [0.36, 0.6], [0.18, 1.1], [0.05, 1.5], [0, 1.65]].map(([a, b]) => [a * k, b * k]), x, y + 2.05, z + dz, 10)); add(fl, ctx.M.flame, false); ctx.fires.push(ctx.toWorld(0, y + 2.7, z));
    for (const [x, zz, r] of [[-30, 26, 0], [31, 26, 1], [-14, 64, 2], [30, 60, 3], [36, 1, 4], [-13, 72, 5]]) { box(B.fine, x - 0.75, x + 0.75, -0.1, 0.25, zz - 0.55, zz + 0.55); box(r % 2 ? B.ashlar : B.fine, x - 0.58, x + 0.58, 0.25, 1.05, zz - 0.4, zz + 0.4); box(B.fine, x - 0.72, x + 0.72, 1.05, 1.22, zz - 0.52, zz + 0.52, { bottom: true }); for (const s of both) box(B.fine, x + s * 0.6 - 0.1, x + s * 0.6 + 0.1, 1.22, 1.36, zz - 0.5, zz + 0.5); ctx.solid(x - 0.75, x + 0.75, zz - 0.55, zz + 0.55, 1.36); }
  }

  function monuments() {
    // Carvilius' colossal Jupiter, said to be visible from the Alban Mount
    { const x = -21, z = 58; box(B.travertine, x - 3, x + 3, -0.2, 0.5, z - 3, z + 3); box(B.peperino, x - 2.3, x + 2.3, 0.5, 3.6, z - 2.3, z + 2.3); box(B.travertine, x - 2.6, x + 2.6, 3.6, 4, z - 2.6, z + 2.6, { bottom: true }); statue(CAST, x, 4, z, 9.5, Math.PI / 8, 'jupiter'); ctx.solid(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 13); ctx.solid(x - 3, x + 3, z - 3, z + 3, 0.5); }
    // Jupiter on a column, turned to the Forum in 63 BC
    { const x = 23, z = 60; box(B.fine, x - 1.9, x + 1.9, -0.2, 0.35, z - 1.9, z + 1.9); box(B.fine, x - 1.3, x + 1.3, 0.35, 2.5, z - 1.3, z + 1.3); box(B.fine, x - 1.5, x + 1.5, 2.5, 2.8, z - 1.5, z + 1.5, { bottom: true }); ctx.column(x, 2.8, z, 12, 1.25, 3, true); box(B.fine, x - 0.62, x + 0.62, 14.8, 15.5, z - 0.62, z + 0.62, { bottom: true }); statue(GILT, x, 15.5, z, 3.6, Math.PI / 2, 'jupiter'); ctx.solid(x - 1.5, x + 1.5, z - 1.5, z + 1.5, 18); ctx.solid(x - 1.9, x + 1.9, z - 1.9, z + 1.9, 0.35); }
    // the kings of Rome and Brutus, who drove them out, in old bronze
    for (let i = 0; i < 8; i++) plinth(i < 4 ? -25.5 + i * 5 : 17.5 + (i - 4) * 4.6, 75.2, 0.6, 1.5, Math.PI, CAST, i % 3 === 1 ? 'priest' : 'magistrate', 2.05);
    // Bocchus hands over Jugurtha to Sulla: a black marble base with Victories and trophies in relief
    { const x = 17, z = 42; box(B.travertine, x - 2.5, x + 2.5, -0.2, 0.3, z - 1.5, z + 1.5); box(B.black, x - 2.1, x + 2.1, 0.3, 1.8, z - 1.1, z + 1.1); box(B.black, x - 2.3, x + 2.3, 1.8, 2, z - 1.3, z + 1.3, { bottom: true }); ctx.solid(x - 2.4, x + 2.4, z - 1.4, z + 1.4, 2);
      for (let i = 0; i < 5; i++) statue({ fine: B.black, bronze: B.black, gold: B.black }, x - 1.6 + i * 0.8, 0.45, z + 1.16, 1.2, 0, 'figure'); for (const [dx, role, a] of [[-1.3, 'dacian', 0.9], [0, 'general', 0], [1.3, 'dacian', -0.9]]) statue(CAST, x + dx, 2, z, 1.95, a, role); }
    plinth(-17, 42, 1.1, 1.9, 0.25, CAST, 'hercules', 4.2); // a colossal Hercules carried off from Tarentum
    // the trophies of Marius
    for (const z of [32, 38]) { const x = 41; box(B.fine, x - 1.1, x + 1.1, -0.2, 0.3, z - 1.1, z + 1.1); box(B.ashlar, x - 0.85, x + 0.85, 0.3, 1.9, z - 0.85, z + 0.85); box(B.fine, x - 1, x + 1, 1.9, 2.1, z - 1, z + 1, { bottom: true }); trophy(B, x, 2.1, z, 3.4, -Math.PI / 2); ctx.solid(x - 1.1, x + 1.1, z - 1.1, z + 1.1, 5); }
    // the generals on horseback of the Caecilii Metelli
    for (const [x, z] of [[-40, 29], [51, 40.5]]) { box(B.fine, x - 0.95, x + 0.95, -0.2, 0.3, z - 1.8, z + 1.8); box(B.ashlar, x - 0.75, x + 0.75, 0.3, 2, z - 1.55, z + 1.55); box(B.fine, x - 0.9, x + 0.9, 2, 2.2, z - 1.7, z + 1.7, { bottom: true }); for (const r of ['horse', 'mounted']) statue(CAST, x, 2.2, z, 1, 0, r); ctx.solid(x - 0.95, x + 0.95, z - 1.8, z + 1.8, 4); }
    // the sacred geese that once woke the garrison
    [[0, 0, 0.3], [1.1, 0.5, 1.2], [-0.8, 1.3, -0.6], [1.9, -0.8, 2.4], [0.5, 2.1, 0.1], [-1.9, 0.2, 1.8]].forEach(([dx, dz, a], i) => goose(ctx, -31 + dx * 1.3, 38 + dz * 1.3, a, i % 3 !== 1));
  }

  // The hut of Romulus, thatch on posts and clay, kept in repair through the centuries.
  function hut() {
    thatchHut(ctx, -39.5, 45);
    for (let i = 0; i < 4; i++) { const s = [[-4.2, 0, 0.12, 4.4], [4.2, 0, 0.12, 4.4], [0, -4.4, 4.2, 0.12]][i]; if (s) { const x = -39.5 + s[0], z = 45 + s[1]; box(B.travertine, x - s[2], x + s[2], -0.1, 0.6, z - s[3], z + s[3]); ctx.solid(x - s[2], x + s[2], z - s[3], z + s[3], 0.6); } }
  }
}

// A round-ended hut of posts and clay under thatch, its door towards +z, on ground at height y.
export function thatchHut(ctx, x, z, y = 0) {
  const add = (geoms, mat) => { const m = new THREE.Mesh(geoms.length > 1 ? mergeGeometries(geoms) : geoms[0], mat); m.castShadow = m.receiveShadow = true; ctx.extras.push(m); };
  ctx.push(x, z); ctx.matrix.multiply(new THREE.Matrix4().makeTranslation(0, y, 0)); ctx.gy += y; const wall = [], posts = [];
  wall.push(new THREE.CylinderGeometry(2.3, 2.35, 1.9, 22, 1, true, Math.PI / 2 + 0.24, 2 * Math.PI - 0.48)); wall[0].scale(1, 1, 1.25); wall[0].translate(0, 0.95, 0); wall[0].applyMatrix4(ctx.matrix); const clay = ctx.M.basket.clone(); clay.color.set('#8f7455'); add(wall, clay);
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 + 0.26 + ((2 * Math.PI - 0.52) * i) / 11, g = new THREE.CylinderGeometry(0.08, 0.1, 2.1, 7); g.translate(Math.sin(a) * 2.4, 1.05, Math.cos(a) * 3); g.applyMatrix4(ctx.matrix); posts.push(g); }
  const ridge = new THREE.CylinderGeometry(0.1, 0.1, 3.4, 7); ridge.rotateX(Math.PI / 2); ridge.translate(0, 4.02, 0); ridge.applyMatrix4(ctx.matrix); posts.push(ridge); add(posts, ctx.M.wood);
  // the thatch: bundles of reed in three layers, their ends uneven
  const roof = []; for (const [r0, r1, y0, y1] of [[3.15, 2.1, 1.55, 2.62], [2.3, 1.15, 2.42, 3.5], [1.35, 0.12, 3.3, 4.12]]) { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 132, 5, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = i % 133, n = (k % 132) * 12.9898, j = Math.sin(n) * 43758.5, f = j - Math.floor(j), low = p.getY(i) < 0 ? 1 : 0.4; p.setXYZ(i, p.getX(i) * (1 + 0.07 * f * low), p.getY(i) - 0.22 * f * low, p.getZ(i) * (1 + 0.07 * f * low)); } g.computeVertexNormals(); g.scale(1, 1, 1.22); g.translate(0, (y0 + y1) / 2, 0); g.applyMatrix4(ctx.matrix); roof.push(g); } const thatch = ctx.M.basket.clone(); thatch.color.set('#7f6d4c'); thatch.flatShading = true; add(roof, thatch);
  ctx.solid(-2.4, 2.4, -2.9, 2.9, 3.5); ctx.gy -= y; ctx.pop();
}

// A goose about 0.85 m high: head up, or down to feed.
export function goose(ctx, x, z, a, up) {
  const B = ctx.bufs, V = (y, zz) => new THREE.Vector3(0, y, zz); ctx.push(x, z, a);
  const body = new THREE.SphereGeometry(1, 12, 8); { const p = body.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = p.getZ(i), t = Math.max(0, -k); p.setXYZ(i, p.getX(i) * 0.135 * (1 - 0.45 * t), p.getY(i) * 0.135 * (1 - 0.5 * t) + 0.09 * t * t, k * 0.27); } body.computeVertexNormals(); }
  const head = up ? V(0.83, 0.25) : V(0.13, 0.5), neck = up ? [V(0.42, 0.12), V(0.52, 0.23), V(0.68, 0.22), head] : [V(0.42, 0.14), V(0.44, 0.33), V(0.28, 0.43), head];
  const parts = [body.translate(0, 0.38, -0.04), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck), 8, 0.036, 7), new THREE.SphereGeometry(0.05, 8, 6).scale(0.85, 0.9, 1.2).translate(0, head.y, head.z + 0.015)];
  for (const s of [-1, 1]) parts.push(new THREE.SphereGeometry(1, 8, 6).scale(0.03, 0.085, 0.2).rotateX(-0.12).translate(s * 0.125, 0.4, -0.1)); // folded wings
  const m = new THREE.Mesh(mergeGeometries(parts).applyMatrix4(ctx.matrix), ctx.M.marbleFlat); m.castShadow = m.receiveShadow = true; ctx.extras.push(m);
  limb(B.giallo, [0, head.y - 0.005, head.z + 0.05], [0, head.y - (up ? 0.025 : 0.07), head.z + (up ? 0.14 : 0.11)], 0.02);
  for (const s of [-1, 1]) { limb(B.giallo, [s * 0.06, 0.02, 0.01], [s * 0.06, 0.28, -0.02], 0.013); box(B.giallo, s * 0.06 - 0.035, s * 0.06 + 0.035, 0, 0.015, 0, 0.09); }
  ctx.pop();
}
