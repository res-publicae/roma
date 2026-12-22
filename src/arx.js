import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue } from './geobuf.js';
import { frame, fbox } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { goose, thatchHut } from './capitol.js';

// The Arx, the old citadel on the northern summit of the Capitoline. Nothing certain is left of it above
// ground: the texts name the Temple of Juno Moneta, the mint that worked beside it until the fire of 64,
// the auguraculum where the augurs watched for birds from a thatched hut, a small temple of Concord and
// the red flag that was raised as a signal. Their places on this terrace are a reconstruction.
//
// +z is the front of the temple (towards the square behind the Tabularium), y = 0 the ground of the summit.

const X0 = -44, X1 = 15, Z0 = -34, Z1 = 26, FL = 0.06, FOOT = -8.5; // the terrace, its paving, the square below
const SW = 4, both = [-1, 1];                                       // half width of the stair

export function arx(ctx, o, temple) {
  const B = ctx.bufs, CAST = { fine: B.cast, bronze: B.cast, gold: B.gold };
  const add = (geoms, mat) => { const m = new THREE.Mesh(mergeGeometries(geoms), mat); m.castShadow = m.receiveShadow = true; ctx.extras.push(m); };
  const lathe = (pts, x, y, z, seg = 14) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg).translate(x, y, z).applyMatrix4(ctx.matrix);

  temple(ctx, { ...o, cult: { ...o.cult, extra: records } });
  ctx.push(-33, -9, Math.PI / 2);
  temple(ctx, { noAltar: true, w: 9, d: 14, podium: 1.6, colH: 6, cols: 4, porch: 2, antefix: 'roof', cult: { who: ['goddess'], h: 3, wall: 'painted', panel: 'fresco', floor: 'mosaic' } });
  ctx.pop();
  terrace(); stair(); mint(); augurs(); signal(); monuments();

  function terrace() {
    B.paving.quad([X0, FL, Z1], [X1, FL, Z1], [X1, FL, Z0], [X0, FL, Z0]); ctx.solid(X0, X1, Z0, Z1, FL);
    // the retaining wall over the lower square: squared tufa with blind arches either side of the stair
    const F = frame([X0, Z1], [X1, Z1], 0, [0, 0]), L = F.L, arches = [];
    for (const c of [-15.5, -11.5, -7.5, 7.4, 11.4]) arches.push({ u0: c - X0 - 1.35, u1: c - X0 + 1.35, v0: FOOT - 1, v1: -3.4, rise: 1.35 });
    panel(B.peperino, F, 0, L, FOOT - 1, FL, arches);
    for (const e of arches) { reveal(B.peperino, F, e, 0, -0.8); fbox(B.peperino, F, e.u0 - 0.1, e.u1 + 0.1, FOOT - 1, -1.9, -1, -0.8); }
    fbox(B.travertine, F, 0, L, -0.55, -0.2, 0, 0.18); fbox(B.travertine, F, 0, L, FOOT - 1, FOOT + 0.9, 0, 0.22);
    for (const [a, b] of [[[X1, Z1], [X1, Z0]], [[X0, Z0], [X0, Z1]], [[X1, Z0], [X0, Z0]]]) { const G = frame(a, b, 0, [0, 0]); panel(B.peperino, G, 0, G.L, FOOT - 1, FL, []); }
    // a parapet towards the city; the old battlemented wall of the citadel on the two outer sides
    const low = (G, u0, u1) => { fbox(B.peperino, G, u0, u1, 0, 1, -0.5, 0); fbox(B.travertine, G, u0 - 0.04, u1 + 0.04, 1, 1.16, -0.58, 0.08); ctx.solidFrame(G, u0, u1, -0.5, 0, 1.16); };
    low(F, 0, -X0 - SW); low(F, -X0 + SW, L);
    const E = frame([X1, Z1], [X1, Z0], 0, [0, 0]); low(E, 0, 45); low(E, 48.6, E.L); // a gap opens on the grass of the hill
    for (const [a, b] of [[[X0, Z0], [X0, Z1]], [[X1, Z0], [X0, Z0]]]) {
      const G = frame(a, b, 0, [0, 0]); fbox(B.stone, G, 0, G.L, 0, 2.5, -0.9, 0); fbox(B.stone, G, 0, G.L, 0, 0.5, 0, 0.15); ctx.solidFrame(G, 0, G.L, -0.9, 0, 3.4);
      const n = Math.round(G.L / 2.3), w = G.L / n; for (let i = 0; i < n; i++) { fbox(B.stone, G, (i + 0.25) * w, (i + 0.78) * w, 2.5, 3.35, -0.55, 0); fbox(B.travertine, G, (i + 0.22) * w, (i + 0.81) * w, 3.35, 3.45, -0.6, 0.05); }
    }
  }

  // The Gradus Monetae: a broad stair in two flights from the square up to the temple.
  function stair() {
    const n = 15, run = 0.42, R = (FL - FOOT) / (2 * n); let y = FL, z = Z1;
    const rail = (ya, yb, l) => { for (const s of both) {
      const a = Math.min(s * SW, s * (SW + 0.6)), b = a + 0.6, D = FOOT - 1;
      facing(B.travertine, [0, 1, 0], [a, ya + 1, z], [b, ya + 1, z], [b, yb + 1, z + l], [a, yb + 1, z + l]);
      for (const x of [a, b]) facing(B.peperino, [x === a ? -1 : 1, 0, 0], [x, D, z], [x, D, z + l], [x, yb + 1, z + l], [x, ya + 1, z]);
      ctx.solid(a, b, z, z + l, ya + 1.1, yb + 1.1);
    } };
    for (let f = 0; f < 2; f++) {
      for (let i = 0; i < n; i++) box(B.travertine, -SW, SW, FOOT - 1, y - (i + 1) * R, z + i * run, z + (i + 1) * run);
      ctx.solid(-SW, SW, z, z + n * run, y, y - n * R); rail(y, y - n * R, n * run); y -= n * R; z += n * run;
      if (!f) { box(B.travertine, -SW, SW, FOOT - 1, y, z, z + 2.2); ctx.solid(-SW, SW, z, z + 2.2, y); rail(y, y, 2.2); z += 2.2; }
    }
    for (const s of both) { // two pedestals at the foot, and two at the head
      const x = s * (SW + 0.3); box(B.travertine, x - 0.75, x + 0.75, FOOT - 1, FOOT + 1.9, z - 0.2, z + 1.3); box(B.fine, x - 0.88, x + 0.88, FOOT + 1.9, FOOT + 2.15, z - 0.33, z + 1.43, { bottom: true });
      statue(CAST, x, FOOT + 2.15, z + 0.55, 2.3, 0, s < 0 ? 'general' : 'magistrate'); ctx.solid(x - 0.75, x + 0.75, z - 0.2, z + 1.3, FOOT + 2.15);
      box(B.travertine, x - 0.5, x + 0.5, 0, 1.5, Z1 - 0.8, Z1 + 0.2); statue(B, x, 1.5, Z1 - 0.3, 1.9, 0, 'woman'); ctx.solid(x - 0.5, x + 0.5, Z1 - 0.8, Z1 + 0.2, 1.5);
    }
  }

  // Kept in the temple: the linen books of the magistrates, the standard foot in bronze, and scales.
  function records(c, r) {
    const rolls = [];
    for (const s of both) for (let i = 0; i < 2; i++) {
      const z = r.z1 - 3.4 - i * 3, x = s * (r.a - 0.32), face = s * (r.a - 0.62), in0 = Math.min(face, face + s * 0.5), in1 = Math.max(face, face + s * 0.5);
      box(B.wood, Math.min(face, s * r.a), Math.max(face, s * r.a), r.y + 2.3, r.y + 2.45, z - 1.15, z + 1.15, { bottom: true });
      box(B.wood, x + s * 0.24 - 0.05, x + s * 0.24 + 0.05, r.y, r.y + 2.3, z - 1.1, z + 1.1);
      for (const e of [-1.1, 0, 1.1]) box(B.wood, in0, in1, r.y, r.y + 2.3, z + e - 0.04, z + e + 0.04);
      for (let k = 0; k < 4; k++) {
        const v = r.y + 0.12 + k * 0.55; box(B.wood, in0, in1, v - 0.04, v, z - 1.1, z + 1.1, { bottom: true });
        for (let j = 0; j < 9; j++) if ((j * 5 + k * 3 + i) % 7) { const zz = z - 0.95 + j * 0.235 + (j > 4 ? 0.02 : 0); rolls.push(new THREE.CylinderGeometry(0.075 + ((j + k) % 3) * 0.009, 0.08, 0.36, 9).rotateZ(Math.PI / 2).rotateX((j * 7 + k) % 5).translate(face + s * (0.21 + ((j * 3 + k) % 4) * 0.02), v + 0.088, zz).applyMatrix4(ctx.matrix)); }
      }
      ctx.solid(Math.min(face, s * r.a), Math.max(face, s * r.a), z - 1.15, z + 1.15, r.y + 2.45);
    }
    add(rolls, ctx.M.awning);
    const x = r.a - 1.7, z = r.zf + 2.6, y = r.y; // the foot on its stone, and the balance on a table opposite
    box(B.inner, x - 0.35, x + 0.35, y, y + 1.05, z - 0.3, z + 0.3); box(B.bronze, x - 0.148, x + 0.148, y + 1.05, y + 1.08, z - 0.03, z + 0.03); for (const e of [-0.13, 0, 0.13]) box(B.gold, x + e - 0.008, x + e + 0.008, y + 1.08, y + 1.086, z - 0.03, z + 0.03);
    ctx.solid(x - 0.35, x + 0.35, z - 0.3, z + 0.3, y + 1.1);
    box(B.inner, -x - 0.6, -x + 0.6, y + 0.75, y + 0.85, z - 0.35, z + 0.35, { bottom: true }); for (const e of both) box(B.inner, -x + e * 0.42 - 0.07, -x + e * 0.42 + 0.07, y, y + 0.75, z - 0.28, z + 0.28);
    limb(B.bronze, [-x, y + 0.85, z], [-x, y + 1.55, z], 0.018); limb(B.bronze, [-x - 0.36, y + 1.5, z], [-x + 0.36, y + 1.5, z], 0.012);
    const pans = []; for (const e of both) { const px = -x + e * 0.35; for (const [dx, dz] of [[0.1, 0], [-0.05, 0.09], [-0.05, -0.09]]) limb(B.bronze, [px, y + 1.5, z], [px + dx, y + 1.02, z + dz], 0.004); pans.push(lathe([[0, 0], [0.08, 0.008], [0.125, 0.035]], px, y + 1, z, 16)); }
    const M = ctx.M.bronze.clone(); M.side = THREE.DoubleSide; add(pans, M); ctx.solid(-x - 0.6, -x + 0.6, z - 0.35, z + 0.35, y + 0.85);
  }

  // The old mint. Coining moved away after the fire of 64, so its furnaces are cold.
  function mint() {
    const x0 = -41, x1 = -19, z0 = -32, z1 = -22, H = 4.8, T = 0.6;
    const wall = (a, b, ops) => {
      const F = frame(a, b, 0, [-30, -27]), I = { ...F, back: !F.back }, L = F.L;
      panel(B.brick, F, 0, L, 0, H, ops); panel(B.painted, I, 0, L, 0, H, ops, -T); for (const e of ops) { reveal(B.travertine, F, e, 0, -T); if (e.v0 > 0.3) fbox(B.travertine, F, e.u0 - 0.12, e.u1 + 0.12, e.v0 - 0.14, e.v0, 0, 0.12); }
      let u = 0; for (const e of [...ops.filter((d) => d.v0 < 0.3), null]) { ctx.solidFrame(F, u, e ? e.u0 : L, -T, 0, H); if (e) u = e.u1; }
      fbox(B.travertine, F, 0, L, H - 0.35, H, 0, 0.14);
    };
    const win = (c) => ({ u0: c - 0.55, u1: c + 0.55, v0: 1.7, v1: 3.1, rise: 0.55 });
    wall([x0, z1], [x1, z1], [win(3), win(6.6), { u0: 9.4, u1: 12.6, v0: 0, v1: 3 , rise: 0 }, win(15.4), win(19)]);
    wall([x1, z0], [x0, z0], []); wall([x0, z0], [x0, z1], [win(5)]); wall([x1, z1], [x1, z0], [win(5)]);
    B.travertine.quad([x0, FL + 0.03, z1], [x1, FL + 0.03, z1], [x1, FL + 0.03, z0], [x0, FL + 0.03, z0]);
    // the roof with its ridge along the front, on trusses that show inside
    ctx.push(-30, -27, Math.PI / 2); gable(B.roof, B.brick, -5, 5, H, -11, 11, { rise: 2.3, over: 0.5 }); ctx.pop();
    for (const s of both) facing(B.wood, [0, -1, 0], [x0 + T, H + 0.02, -27 + s * 4.4], [x1 - T, H + 0.02, -27 + s * 4.4], [x1 - T, H + 2, -27], [x0 + T, H + 2, -27]);
    for (let i = 0; i < 5; i++) { const x = x0 + 3 + i * 4; box(B.wood, x - 0.13, x + 0.13, H - 0.32, H, z0 + T, z1 - T, { bottom: true }); limb(B.wood, [x, H, -27], [x, H + 1.9, -27], 0.09); }
    // two melting furnaces against the back wall, soot above the mouths
    for (const x of [-37, -23]) {
      box(B.brick, x - 1.3, x + 1.3, 0, 1.5, z0 + T, z0 + T + 1.7); box(B.brick, x - 0.9, x + 0.9, 1.5, 2.5, z0 + T, z0 + T + 1.3); box(B.brick, x - 0.45, x + 0.45, 2.5, H + 1.2, z0 + T, z0 + T + 0.8);
      box(B.black, x - 0.5, x + 0.5, 0.35, 1.05, z0 + T + 1.69, z0 + T + 1.72); box(B.black, x - 0.35, x + 0.35, 1.6, 2.1, z0 + T + 1.29, z0 + T + 1.32); ctx.solid(x - 1.3, x + 1.3, z0, z0 + T + 1.7, 2.5);
    }
    // anvils on oak stumps with the lower die set in them, punches and hammers beside
    for (let i = 0; i < 4; i++) {
      const x = -37.5 + i * 2.6 + (i > 1 ? 6.6 : 0), z = -26.4 + (i % 2) * 1.6; add([lathe([[0, 0], [0.42, 0], [0.36, 0.3], [0.38, 0.62], [0, 0.62]], x, FL, z)], ctx.M.wood);
      box(B.black, x - 0.17, x + 0.17, 0.68, 0.86, z - 0.17, z + 0.17); limb(B.bronze, [x, 0.86, z], [x, 0.93, z], 0.045); limb(B.black, [x + 0.24, 0.7, z + 0.2], [x + 0.27, 0.92, z + 0.22], 0.03);
      limb(B.wood, [x - 0.5, 0.12, z + 0.35], [x - 0.36, 0.62, z + 0.12], 0.018); limb(B.black, [x - 0.44, 0.64, z + 0.12], [x - 0.27, 0.62, z + 0.12], 0.045); ctx.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.86);
    }
    // the counting table, trays of blanks and struck coins, and chests by the end wall
    box(B.wood, -32.6, -27.4, 0.82, 0.9, -30.6, -29.6, { bottom: true }); for (const x of [-32.3, -30, -27.7]) box(B.wood, x - 0.07, x + 0.07, 0, 0.82, -30.5, -29.7); ctx.solid(-32.6, -27.4, -30.6, -29.6, 0.9);
    for (let t = 0; t < 4; t++) { const x = -32 + t * 1.3; box(B.wood, x - 0.35, x + 0.35, 0.9, 0.93, -30.35, -29.85); for (let k = 0; k < 14; k++) { const cx = x - 0.27 + (k % 7) * 0.09, cz = -30.2 + Math.floor(k / 7) * 0.16 + ((k * 7) % 3) * 0.02; box(t % 2 ? B.bronze : B.inner, cx - 0.018, cx + 0.018, 0.93, 0.935 + (k % 3) * 0.006, cz - 0.018, cz + 0.018); } }
    for (const z of [-30, -28.4]) { box(B.wood, -20.9, -19.8, FL, 0.75, z - 0.6, z + 0.6); for (const e of [-0.42, 0.42]) box(B.bronze, -20.93, -19.77, FL, 0.78, z + e - 0.04, z + e + 0.04); ctx.solid(-20.9, -19.8, z - 0.6, z + 0.6, 0.78); }
  }

  // The auguraculum: a low platform squared to the sky, boundary stones round it, the augur's hut and seat.
  function augurs() {
    const cx = -31, cz = 11, h = 6.2; ctx.push(cx, cz);
    box(B.stone, -h - 0.35, h + 0.35, 0, 0.24, -h - 0.35, h + 0.35); box(B.travertine, -h, h, 0.24, 0.48, -h, h); ctx.solid(-h - 0.35, h + 0.35, -h - 0.35, h + 0.35, 0.24); ctx.solid(-h, h, -h, h, 0.48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) { const x = i * (h - 0.4), z = j * (h - 0.4); box(B.peperino, x - 0.2, x + 0.2, 0.48, 1.35, z - 0.2, z + 0.2); facing(B.fine, [i || 0.01, 0, j], [x + i * 0.21 - (i ? 0 : 0.12), 0.95, z + j * 0.21 - (j ? 0 : 0.12)], [x + i * 0.21 + (i ? 0 : 0.12), 0.95, z + j * 0.21 + (j ? 0 : 0.12)], [x + i * 0.21 + (i ? 0 : 0.12), 1.15, z + j * 0.21 + (j ? 0 : 0.12)], [x + i * 0.21 - (i ? 0 : 0.12), 1.15, z + j * 0.21 - (j ? 0 : 0.12)]); ctx.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 1.35); }
    box(B.travertine, 1.9, 2.7, 0.48, 0.95, 3.2, 3.9); box(B.travertine, 1.9, 2.7, 0.95, 1.5, 3.2, 3.36); ctx.solid(1.9, 2.7, 3.2, 3.9, 0.95); // the stone seat
    ctx.pop(); thatchHut(ctx, cx - 1.2, cz - 1.6, 0.48);
  }

  // The red flag on the citadel, flown while the people were assembled or when an enemy was near.
  function signal() {
    const x = -40, z = 22, y = 11; box(B.peperino, x - 1.4, x + 1.4, 0, 0.9, z - 1.4, z + 1.4); box(B.travertine, x - 1.55, x + 1.55, 0.9, 1.08, z - 1.55, z + 1.55, { bottom: true }); ctx.solid(x - 1.4, x + 1.4, z - 1.4, z + 1.4, 1.08);
    limb(B.wood, [x, 1, z], [x, y, z], 0.1); limb(B.gold, [x, y, z], [x, y + 0.35, z], 0.1); for (const [dx, dz] of [[1, 0], [-0.5, 0.87], [-0.5, -0.87]]) limb(B.wood, [x + dx, 1.05, z + dz], [x, 3.2, z], 0.05);
    const P = (u, v) => [x + u * 3, y - 0.2 - v * 1.9 - u * 0.25, z + Math.sin(u * 7) * 0.22 * u];
    for (let i = 0; i < 8; i++) for (const s of both) facing(B.awningRed, [0, 0, s], P(i / 8, 0), P((i + 1) / 8, 0), P((i + 1) / 8, 1), P(i / 8, 1));
  }

  function monuments() {
    const plinth = (x, z, h, face, role, size, bufs = CAST) => {
      box(B.fine, x - 0.85, x + 0.85, 0, 0.3, z - 0.85, z + 0.85); box(B.ashlar, x - 0.65, x + 0.65, 0.3, h - 0.18, z - 0.65, z + 0.65); box(B.fine, x - 0.78, x + 0.78, h - 0.18, h, z - 0.78, z + 0.78, { bottom: true });
      statue(bufs, x, h, z, size, face, role); ctx.solid(x - 0.85, x + 0.85, z - 0.85, z + 0.85, h);
    };
    plinth(-11.5, 21.5, 1.7, 0.5, 'general', 2.5);                                                          // Camillus, who vowed the temple
    plinth(12, 21.5, 1.7, -0.5, 'magistrate', 2.3); plinth(-20, -4, 1.4, 1.57, 'magistrate', 2.1); plinth(-20, -14, 1.4, 1.57, 'priest', 2.1, B);
    for (const [x, z, a, up] of [[-16, 7, 0.4, 1], [-14.6, 8.2, 1.5, 1], [-17.3, 8.9, -0.8, 0], [-15.2, 10.4, 2.6, 1], [-18.2, 6.2, 0.9, 1], [-13.6, 5.6, -1.7, 0], [-16.6, 11.8, 0.1, 1]]) goose(ctx, x, z, a, up); // sacred to Juno
    box(B.stone, -19.6, -17.2, 0, 0.42, 13, 14); box(B.pool, -19.4, -17.4, 0.42, 0.425, 13.2, 13.8); ctx.solid(-19.6, -17.2, 13, 14, 0.42);
    for (const x of [-26, -22.5]) { box(B.travertine, x - 1.1, x + 1.1, 0.38, 0.5, 23.6, 24.2, { bottom: true }); for (const e of [-0.8, 0.8]) box(B.travertine, x + e - 0.14, x + e + 0.14, 0, 0.38, 23.65, 24.15); ctx.solid(x - 1.1, x + 1.1, 23.6, 24.2, 0.5); }
    for (const [kind, x, z, s] of [['olive', -21.5, 18.5, 0.95], ['oak', -13.8, -24.5, 0.6], ['cypress', 12.6, -30.5, 0.8], ['cypress', 12.6, -25.5, 0.7], ['olive', -41, -16.5, 0.8], ['cypress', -17, -31.3, 0.75]]) {
      const p = ctx.toWorld(x, 0, z); ctx.plants.push([kind, p[0], p[1], p[2], s]);
      for (const [a, b, c, d] of [[-1, 1, -1, -0.8], [-1, 1, 0.8, 1], [-1, -0.8, -0.8, 0.8], [0.8, 1, -0.8, 0.8]]) box(B.travertine, x + a, x + b, 0, 0.32, z + c, z + d);
      B.soil.quad([x - 0.8, FL + 0.12, z + 0.8], [x + 0.8, FL + 0.12, z + 0.8], [x + 0.8, FL + 0.12, z - 0.8], [x - 0.8, FL + 0.12, z - 0.8]); ctx.solid(x - 1, x + 1, z - 1, z + 1, 0.32);
    }
  }
}
