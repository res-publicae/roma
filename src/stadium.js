import * as THREE from 'three';
import { box, gable, statue } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { facing } from './vestals.js';
import { chair } from './colosseum.js';

// The so-called Stadium of the Palatine: a garden of 160 by 48 m sunk beside the Domus Augustana, shaped
// like a small circus with its southern end curved. A portico of two storeys ran round it, piers faced with
// marble below and marble columns above, and in the middle of the east side a great half-domed exedra stood
// at gallery level over three rooms. Plan and sizes are known; the orders, the roof, the stairs, the
// planting and the furniture are restored.
//
// +x points west, to the palace; +z north, to the Forum; y = 0 is the garden, Y1 the gallery and the palace.

const XC = 18.5, XW = 24, ZC = 69.5, ZN = 75, D = XW - XC;             // colonnade, back wall, their north ends, depth
const FL = 0.3, Y1 = 9, Y2 = 14.6, TOP = 17.4, T = 2;                  // floors, upper beam, top and thickness of the wall
const NS = 34, NA = 9, NN = 9, STEP = (ZC + 72.6) / NS;                // bays on a side, round the curve, across the north
const E0 = 14, E1 = 20, ZE = ZC - 17 * STEP, HW = 3 * STEP;            // the bays the exedra takes, its middle and half width
const SIDE = 3.5, DECK = 30.2, both = [-1, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];

export function stadium(ctx) {
  const B = ctx.bufs, st = stations(), n = st.length, seg = (i) => [st[i], st[(i + 1) % n]];
  const at = (p, m) => [p.c[0] + ((p.w[0] - p.c[0]) * m) / D, p.c[1] + ((p.w[1] - p.c[1]) * m) / D]; // m metres back from the colonnade
  const same = (geom, mat, spots, s) => { // one instanced mesh for everything alike
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(s, s, s);
    spots.forEach(([p, a], i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...p), rot.setFromAxisAngle(up, a), v)));
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };
  const seats = [];
  portico(); walls(); stairs(); gate(); decks(); exedra(); garden();
  const [seat, cushion] = chair(); same(seat, ctx.M.wood, seats, 1.25); same(cushion, ctx.M.awningRed, seats, 1.25);

  // Points round the portico, each with a place on the colonnade (c) and one on the back wall (w).
  function stations() {
    const l = [], add = (side, k, cx, cz, wx, wz) => l.push({ side, k, c: [cx, cz], w: [wx, wz] }), z = (k) => ZC - k * STEP;
    add('w', 0, XC, ZC, XW, ZN); for (let k = 1; k < NS; k++) add('w', k, XC, z(k), XW, z(k));
    const mid = -51.2, rc = Math.hypot(XC, 72.6 + mid), rw = Math.hypot(XW, 75 + mid), tc = Math.asin(XC / rc), tw = Math.asin(XW / rw);
    for (let j = 0; j <= NA; j++) { const t = 1 - (2 * j) / NA; add(j < NA ? 's' : 'e', j < NA ? j : NS - 1, rc * Math.sin(t * tc), mid - rc * Math.cos(t * tc), rw * Math.sin(t * tw), mid - rw * Math.cos(t * tw)); }
    for (let k = NS - 1; k > 0; k--) add('e', k - 1, -XC, z(k), -XW, z(k));
    add('n', 0, -XC, ZC, -XW, ZN); for (let k = 1; k < NN; k++) { const x = -XC + (2 * XC * k) / NN; add('n', k, x, ZC, x, ZN); }
    return l; // side and k name the bay that starts here; on the east k counts from the north
  }
  function strip(buf, i, m0, y0, m1, y1, way) { // a band along bay i between two depths and heights
    const [a, b] = seg(i), p = [at(a, m0), at(b, m0), at(b, m1), at(a, m1)], y = [y0, y0, y1, y1];
    let d = way; if (typeof way === 'number') { const v = [a.c[0] + b.c[0] - a.w[0] - b.w[0], a.c[1] + b.c[1] - a.w[1] - b.w[1]], L = Math.hypot(...v); d = [(way * v[0]) / L, 0, (way * v[1]) / L]; } // 1 looks at the garden, -1 away
    facing(buf, d, ...p.map((v, j) => [v[0], y[j], v[1]]));
  }

  function portico() {
    for (let i = 0; i < n; i++) {
      const s = st[i], [a, b] = seg(i), north = s.side === 'n', ex = s.side === 'e' && s.k >= E0 && s.k < E1;
      const F = frame(a.w, b.w, 0, [(a.w[0] + b.w[0] - a.c[0]) , (a.w[1] + b.w[1] - a.c[1])]); // w = 0 at the back wall, growing towards the garden
      strip(B.paving, i, -0.95, FL, D, FL, UP); strip(B.fine, i, -0.95, -0.4, -0.95, FL, 1); ctx.solidFrame(F, 0, F.L, 0, D + 0.95, FL);
      // beam and cornice of the lower storey, and the floor of the gallery
      strip(B.fine, i, -0.6, 7, 0.6, 7, DOWN); strip(B.fine, i, -0.6, 7, -0.6, 7.9, 1); strip(B.fine, i, -0.95, 7.9, -0.6, 7.9, DOWN); strip(B.fine, i, -0.95, 7.9, -0.95, 8.2, 1); strip(B.fine, i, -0.95, 8.2, -0.45, 8.2, UP); strip(B.fine, i, -0.45, 8.2, -0.45, Y1, 1); strip(B.fine, i, 0.6, 7, 0.6, 7.6, -1);
      if (!north) {
        const N = 7, V = (k) => { const t = Math.PI * (k / N); return [0.6 + ((D - 0.6) * (1 - Math.cos(t))) / 2, 7 + 1.45 * Math.sin(t)]; };
        for (let k = 0; k < N; k++) strip(B.coffer, i, ...V(k), ...V(k + 1), [0, -1, 0]);
        strip(B.fine, i, D - 0.16, 6.8, D - 0.16, 7.05, 1); strip(B.fine, i, D - 0.16, 7.05, D, 7.05, UP); strip(B.fine, i, D - 0.16, 6.8, D, 6.8, DOWN);
        strip(B.paving, i, -0.45, Y1, D, Y1, UP); ctx.solidFrame(F, 0, F.L, 0, D + 0.45, Y1, 0.9);
      }
      if (ex) continue;
      strip(B.fine, i, -0.13, Y1, -0.13, Y1 + 0.95, 1); strip(B.fine, i, 0.13, Y1, 0.13, Y1 + 0.95, -1); strip(B.fine, i, -0.2, Y1 + 0.95, 0.2, Y1 + 0.95, UP); strip(B.fine, i, -0.2, Y1 + 0.85, -0.2, Y1 + 0.95, 1); strip(B.fine, i, 0.2, Y1 + 0.85, 0.2, Y1 + 0.95, -1);
      const G = frame(a.c, b.c, 0, [a.w[0], a.w[1]]); ctx.solidFrame(G, 0, G.L, -0.2, 0.2, Y1 + 1, 1.9);
      strip(B.fine, i, -0.36, Y2, 0.36, Y2, DOWN); strip(B.fine, i, -0.36, Y2, -0.36, Y2 + 0.6, 1); strip(B.fine, i, 0.36, Y2, 0.36, Y2 + 0.7, -1); strip(B.fine, i, -0.7, Y2 + 0.6, -0.36, Y2 + 0.6, DOWN); strip(B.fine, i, -0.7, Y2 + 0.6, -0.7, Y2 + 0.9, 1);
      strip(B.wood, i, 0.36, Y2 + 0.7, D, Y2 + 0.7, DOWN); strip(B.roof, i, -0.8, Y2 + 0.92, D + 0.1, 17, [0, 1, 0]);
    }
    st.forEach((s) => { // piers with a half column of red marble in front, green-veined columns over them
      const a = Math.atan2(s.c[0] - s.w[0], s.c[1] - s.w[1]); ctx.push(...s.c, a);
      box(B.fine, -0.6, 0.6, FL, 7, -0.55, 0.45); box(B.fine, -0.7, 0.7, FL, FL + 0.3, -0.65, 0.92); box(B.fine, -0.68, 0.68, 6.7, 7, -0.63, 0.6, { bottom: true }); ctx.column(0, FL + 0.3, 0.45, 6.4, 0.62, 2, true); ctx.solid(-0.7, 0.7, -0.65, 0.9, Y1);
      const ex = Math.abs(s.c[1] - ZE) < HW - 0.1 && s.c[0] < 0;
      if (!ex) { ctx.column(0, Y1 + 1, 0, Y2 - Y1 - 1, 0.5, 4, true); box(B.fine, -0.36, 0.36, Y1, Y1 + 1, -0.36, 0.36); box(B.fine, -0.42, 0.42, Y1, Y1 + 0.16, -0.42, 0.42); }
      ctx.pop();
    });
  }

  // The back wall, painted inside, with doors and statues; outside brick with pilasters.
  function walls() {
    for (let i = 0; i < n; i++) {
      const s = st[i], [a, b] = seg(i), mid = [(a.w[0] + b.w[0]) / 2, (a.w[1] + b.w[1]) / 2], g = [(a.c[0] + b.c[0]) / 2, (a.c[1] + b.c[1]) / 2], out = [2 * mid[0] - g[0], 2 * mid[1] - g[1]];
      if (s.side === 'e' && s.k >= E0 && s.k < E1) continue;
      const F = frame(a.w, b.w, 0, out), m = F.L / 2, oa = at(a, D + T), ob = at(b, D + T), O = frame(oa, ob, 0, g), om = O.L / 2;
      const way = (s.side === 'n' && s.k === 4) || (s.side === 'w' && s.k === 17), win = s.side === 's', hw = way ? 1.3 : 0.75;
      const up = way ? [{ u0: m - hw, u1: m + hw, v0: Y1, v1: Y1 + 3.4 }] : win ? [{ u0: m - hw, u1: m + hw, v0: Y1 + 1, v1: Y1 + 3.6 }] : [];
      const clip = (y0, y1) => up.filter((o) => o.v0 < y1 && o.v1 > y0).map((o) => ({ ...o, v0: Math.max(y0, o.v0), v1: Math.min(y1, o.v1) }));
      for (const y of [FL, Y1]) { // a painted dado, a marble moulding and a pale wall above it, in both storeys
        const e = y === FL ? 7.05 : Y2 + 0.7; panel(B.fresco, F, 0, F.L, y, y + 1.6, clip(y, y + 1.6)); panel(B.painted, F, 0, F.L, y + 1.6, e, clip(y + 1.6, e));
        if (!(y === Y1 && up.length)) fbox(B.fine, F, 0, F.L, y + 1.55, y + 1.68, 0, 0.05); fbox(B.giallo, F, 0, F.L, e - 1, e - 0.86, 0, 0.03);
        fbox(B.fine, F, -0.35, 0.35, y, e - 0.2, 0, 0.12); fbox(B.fine, F, -0.45, 0.45, e - 0.5, e - 0.2, 0, 0.2);
      }
      const base = win ? -9 : Y1 - 1.5, oo = up.map((o) => ({ ...o, u0: om - hw, u1: om + hw }));
      panel(B.brick, O, 0, O.L, base, TOP, oo); for (const [y0, y1, w] of [[Y1 - 0.2, Y1 + 0.35, 0.14], [TOP - 1.4, TOP - 1, 0.14], [TOP - 0.35, TOP, 0.4]]) if (!(way && y0 < Y1)) fbox(B.travertine, O, 0, O.L, y0, y1, 0, w);
      fbox(B.brick, O, -0.45, 0.45, base, TOP - 1.4, 0, 0.18); fbox(B.travertine, O, -0.55, 0.55, TOP - 1.9, TOP - 1.4, 0, 0.26);
      strip(B.travertine, i, D - 0.1, 17, D - 0.1, TOP, 1); strip(B.travertine, i, D - 0.1, TOP, D + T + 0.4, TOP, UP);
      for (const o of up) { reveal(B.fine, F, o, 0, -T); for (const [G, c] of [[F, m], [O, om]]) { for (const e of both) fbox(B.fine, G, c + e * (hw + 0.12) - 0.12, c + e * (hw + 0.12) + 0.12, o.v0, o.v1, 0, 0.08); fbox(B.fine, G, c - hw - 0.3, c + hw + 0.3, o.v1, o.v1 + 0.3, 0, 0.14); fbox(B.fine, G, c - hw - 0.3, c + hw + 0.3, o.v0 - (way ? 0 : 0.18), o.v0 + (way ? 0.02 : 0), 0, 0.12); } }
      if (way) { ctx.solidFrame(F, 0, m - hw, -T, 0, TOP); ctx.solidFrame(F, m + hw, F.L, -T, 0, TOP); ctx.solidFrame(F, m - hw, m + hw, -T, 0, Y1); fbox(B.paving, F, m - hw, m + hw, Y1 - 0.1, Y1 + 0.02, -T, 0); } else ctx.solidFrame(F, -0.2, F.L + 0.2, -T, 0, TOP); // overlapping, so no gap opens between the walls of the curve
      // below, shut doors to the palace cellars and statues in turn; above, statues
      const k = i % 4, P = (w) => { const p = F.P(m, 0, w); return [p[0], p[2]]; }, face = Math.atan2(g[0] - mid[0], g[1] - mid[1]);
      const figure = (y, role) => { const [x, z] = P(0.6); ctx.push(x, z, face); box(B.fine, -0.45, 0.45, y, y + 0.9, -0.4, 0.4); box(B.fine, -0.52, 0.52, y + 0.9, y + 1.02, -0.47, 0.47, { bottom: true }); statue(B, 0, y + 1.02, 0, 1.95, 0, role); ctx.pop(); ctx.solidFrame(F, m - 0.5, m + 0.5, 0, 1.1, y + 3, 2.9); };
      if (s.side === 'n') continue;
      if (k === 1) { fbox(B.door, F, m - 0.75, m + 0.75, FL, 3.1, 0, 0.06); fbox(B.wood, F, m - 0.04, m + 0.04, FL, 3.1, 0.06, 0.1); for (const e of both) { fbox(B.fine, F, m + e * 0.88 - 0.13, m + e * 0.88 + 0.13, FL, 3.1, 0, 0.12); fbox(B.bronze, F, m + e * 0.2 - 0.05, m + e * 0.2 + 0.05, 1.5, 1.6, 0.06, 0.14); } fbox(B.fine, F, m - 1.1, m + 1.1, 3.1, 3.4, 0, 0.18); }
      if (k === 3) figure(FL, ['woman', 'priest', 'magistrate'][(i >> 2) % 3]);
      if (k === 1 && !up.length && i % 8 === 1) figure(Y1, ['magistrate', 'woman'][(i >> 3) % 2]);
    }
  }

  // Across the north end two flights go down against the wall from the landing inside the upper gate.
  function stairs() {
    const x0 = 3, x1 = XC, zs = 72.5, N = 50, run = (x1 - x0) / N, rise = (Y1 - FL) / N, slab = (a, b, c, d) => {
      box(B.paving, a, b, Y1 - 0.4, Y1, c, d, { bottom: false }); facing(B.stucco, DOWN, [a, Y1 - 0.4, c], [b, Y1 - 0.4, c], [b, Y1 - 0.4, d], [a, Y1 - 0.4, d]); ctx.solidFrame(frame([a, c], [b, c], 0, [0, -999]), 0, b - a, 0, d - c, Y1, 0.9); };
    slab(-XC, XC, ZC - 0.45, zs); box(B.fine, -x0, x0, FL, Y1, zs, ZN); ctx.solid(-x0, x0, zs, ZN, Y1); B.paving.quad([-x0, Y1 + 0.005, ZN], [x0, Y1 + 0.005, ZN], [x0, Y1 + 0.005, zs], [-x0, Y1 + 0.005, zs]);
    for (const e of both) {
      const F = frame([e * x0, zs + 0.2], [e * x1, zs + 0.2], 0, [0, ZN]); // out towards the garden; the flight lies behind
      for (let k = 0; k < N; k++) { const y = Y1 - (k + 1) * rise, u = k * run; fbox(B.fine, F, u, u + run, FL - 0.05, y, zs + 0.2 - ZN, 0); }
      ctx.push(e * x0, (zs + 0.2 + ZN) / 2, e * Math.PI / 2); ctx.solid(-(ZN - zs - 0.2) / 2, (ZN - zs - 0.2) / 2, 0, x1 - x0, Y1, FL); ctx.pop();
      fbox(B.fine, F, 0, F.L, Y1 - 0.4, Y1 + 0.95, 0, 0.2); fbox(B.fine, { ...F, back: F.back }, 0, F.L, Y1 + 0.95, Y1 + 1.05, -0.05, 0.25);
      facing(B.fine, [0, 0, 1], [e * x0, Y1 - 0.4, zs + 0.2], [e * x1, Y1 - 0.4, zs + 0.2], [e * x1, Y1 + 0.95, zs + 0.2], [e * x0, Y1 + 0.95, zs + 0.2]);
      ctx.solidFrame(F, 0, F.L, 0, 0.2, Y1 + 1.05, 2); const a = Math.min(e * x1, e * (x1 + 0.2)), b = Math.max(e * x1, e * (x1 + 0.2)); box(B.fine, a, b, Y1 - 0.4, Y1 + 1.05, zs, ZN, { bottom: true }); ctx.solidFrame(frame([a, zs], [b, zs], 0, [0, -999]), 0, 0.2, 0, ZN - zs, Y1 + 1.05, 2);
    }
  }

  // The gate from the palace level: a small porch of two columns.
  function gate() {
    const z = ZN + T; box(B.fine, -3, 3, Y1 - 0.6, Y1 + 0.05, z, z + 3.2); for (const e of both) { ctx.column(e * 2.3, Y1 + 0.05, z + 2.5, 5, 0.58, 3, true); fbox(B.fine, frame([-3, z], [3, z], 0, [0, 0]), 3 + e * 2.3 - 0.3, 3 + e * 2.3 + 0.3, Y1, Y1 + 5.05, 0, 0.22); }
    box(B.fine, -2.75, 2.75, Y1 + 5.05, Y1 + 5.7, z, z + 2.95, { bottom: true }); box(B.fine, -3.05, 3.05, Y1 + 5.7, Y1 + 5.95, z, z + 3.25, { bottom: true }); gable(B.roof, B.fine, -3.05, 3.05, Y1 + 5.95, z, z + 3.25, { rise: 1.2, over: 0.12 });
  }

  // Paved walks round the top, at the level of the palace.
  function decks() {
    const deck = (a, b, c, d) => { box(B.travertine, a, b, -2, Y1 + 0.04, c, d, { top: false }); B.paving.quad([a, Y1 + 0.04, d], [b, Y1 + 0.04, d], [b, Y1 + 0.04, c], [a, Y1 + 0.04, c]); ctx.solid(a, b, c, d, Y1 + 0.04); };
    deck(XW + T, DECK, -76, ZN + T); deck(-DECK - 1, -XW - T, -76, ZE - HW - SIDE); deck(-DECK - 1, -XW - T, ZE + HW + SIDE, ZN + T); deck(-DECK - 1, DECK, ZN + T, ZN + T + 6);
    for (const e of both) { const a = e > 0 ? XW + T : -DECK - 1, b = e > 0 ? DECK : -XW - T; box(B.travertine, a, b, Y1, Y1 + 1, -76, -75.6); ctx.solid(a, b, -76, -75.6, Y1 + 1.1); } // a rail where the hill falls away
  }

  // The exedra, where the emperor sat: a half dome over a floor level with the gallery, and three rooms
  // below it that open on the garden. Local +z looks at the garden, z = 0 is the portico's back wall.
  function exedra() {
    const R = 9.5, Ro = 11.3, SP = 18.4, HI = 29.6, W1 = 1, NZ = 16, F1 = D + 1.6, BACK = -17, W2 = HW + SIDE;
    ctx.push(-XW, ZE, Math.PI / 2);
    const F = frame([-HW, 0], [HW, 0], 0, [0, -10]), rooms = [[-7.7, 2.6, 6, 1.5], [0, 3.6, 7.6, 2.6], [7.7, 2.6, 6, 1.5]];
    const thickSlab = (a, b, c, d, top, thick) => ctx.solidFrame(frame([a, c], [b, c], 0, [0, -999]), 0, b - a, 0, d - c, top, thick);
    // the rooms
    const doors = rooms.map(([x, , , h]) => ({ u0: x + HW - h, u1: x + HW + h, v0: FL, v1: h > 2 ? 4 : 4.4, rise: h > 2 ? 2.4 : 1.5 }));
    panel(B.fine, F, 0, 2 * HW, FL, 7.05, doors); let u = 0;
    for (const o of doors) { reveal(B.fine, F, o, 0, -W1); ctx.solidFrame(F, u, o.u0, -W1, 0, Y1); u = o.u1; } ctx.solidFrame(F, u, 2 * HW, -W1, 0, Y1); thickSlab(-W2, W2, BACK, 0, Y1, 0.9);
    let edge = -W2;
    rooms.forEach(([x, h, deep, dh], i) => {
      const a = x - h, b = x + h, z = -deep - W1, S = 5, N = 8, rise = 2, V = (k) => { const t = Math.PI * (1 - k / N); return [x + h * Math.cos(t), S + rise * Math.sin(t)]; };
      B.floor.quad([a, FL, 0], [b, FL, 0], [b, FL, z], [a, FL, z]); ctx.solid(a, b, z, 0, FL); ctx.solid(edge, a, BACK, -W1, Y1); ctx.solid(a, b, BACK, z, Y1); edge = b;
      for (const [y0, y1, buf] of [[FL, 1.9, B.fresco], [1.9, S, B.painted]]) { facing(buf, [0, 0, 1], [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]); for (const e of both) facing(buf, [-e, 0, 0], [x + e * h, y0, -W1], [x + e * h, y0, z], [x + e * h, y1, z], [x + e * h, y1, -W1]); }
      for (let k = 0; k < N; k++) { const [xa, ya] = V(k), [xb, yb] = V(k + 1); facing(B.coffer, [x - (xa + xb) / 2, S - (ya + yb) / 2 - 0.01, 0], [xa, ya, -W1], [xb, yb, -W1], [xb, yb, z], [xa, ya, z]); facing(B.painted, [0, 0, 1], [xa, S, z], [xb, S, z], [xb, yb, z], [xa, ya, z]); }
      const In = frame([a, -W1], [b, -W1], 0, [x, 9]); panel(B.painted, In, 0, 2 * h, FL, S + rise, [{ u0: h - dh, u1: h + dh, v0: FL, v1: dh > 2 ? 4 : 4.4, rise: dh > 2 ? 2.4 : 1.5 }]);
      if (i === 1) { // a fountain with a nymph over it
        box(B.fine, x - 2.6, x + 2.6, FL, 0.9, z, z + 0.25); box(B.fine, x - 2.6, x + 2.6, FL, 0.9, z + 2.55, z + 2.8); for (const e of both) box(B.fine, x + e * 2.45 - 0.15, x + e * 2.45 + 0.15, FL, 0.9, z + 0.25, z + 2.55); B.pool.quad([x - 2.3, 0.72, z + 2.55], [x + 2.3, 0.72, z + 2.55], [x + 2.3, 0.72, z + 0.25], [x - 2.3, 0.72, z + 0.25]); ctx.solid(x - 2.6, x + 2.6, z, z + 2.8, 1.4);
        box(B.pavon, x - 0.6, x + 0.6, FL, 1.7, z + 0.2, z + 1.2); box(B.fine, x - 0.7, x + 0.7, 1.7, 1.82, z + 0.1, z + 1.3, { bottom: true }); statue(B, x, 1.82, z + 0.7, 2.3, 0, 'woman'); box(B.pool, x - 0.05, x + 0.05, 0.72, 1.35, z + 1.2, z + 1.24);
      } else { box(B.pavon, x - 0.5, x + 0.5, FL, 1.3, z + 0.3, z + 1.3); box(B.fine, x - 0.6, x + 0.6, 1.3, 1.42, z + 0.2, z + 1.4, { bottom: true }); statue(B, x, 1.42, z + 0.8, 2.1, 0, i ? 'priest' : 'magistrate'); ctx.solid(x - 0.6, x + 0.6, z + 0.2, z + 1.4, 3); }
    });
    ctx.solid(edge, W2, BACK, -W1, Y1);
    // floor, and the terrace round the outside of the apse
    B.floor.quad([-R, Y1 + 0.05, 0], [R, Y1 + 0.05, 0], [R, Y1 + 0.05, -W1], [-R, Y1 + 0.05, -W1]);
    const arc = (r, k) => { const t = (Math.PI * k) / NZ; return [r * Math.cos(t), -W1 - r * Math.sin(t)]; }, top = Y1 + 0.04;
    for (let k = 0; k < NZ; k++) { const [a, c] = arc(R, k), [b, d] = arc(R, k + 1); facing(B.floor, UP, [a, Y1 + 0.05, c], [b, Y1 + 0.05, d], [b, Y1 + 0.05, -W1], [a, Y1 + 0.05, -W1]); }
    facing(B.travertine, [0, 0, -1], [-W2, -2, BACK], [W2, -2, BACK], [W2, top, BACK], [-W2, top, BACK]); for (const e of both) facing(B.travertine, [e, 0, 0], [e * W2, -2, BACK], [e * W2, -2, -T], [e * W2, top, -T], [e * W2, top, BACK]);
    B.paving.quad([-W2, top, -T], [W2, top, -T], [W2, top, BACK], [-W2, top, BACK]); for (const e of both) B.paving.quad([e > 0 ? HW : -W2, top, 0], [e > 0 ? W2 : -HW, top, 0], [e > 0 ? W2 : -HW, top, -T], [e > 0 ? HW : -W2, top, -T]);
    // the great arch, 19 m wide
    const op = { u0: HW - R, u1: HW + R, v0: Y1, v1: SP, rise: R }; panel(B.fine, F, 0, 2 * HW, Y1, HI, [op]); reveal(B.fine, F, op, 0, -W1);
    const Bk = frame([-HW, -W1], [HW, -W1], 0, [0, 9]); panel(B.brick, Bk, 0, 2 * HW, Y1, HI, [op]);
    for (const e of both) { facing(B.brick, [e, 0, 0], [e * HW, Y1, 0], [e * HW, Y1, -W1], [e * HW, HI, -W1], [e * HW, HI, 0]); ctx.solidFrame(F, e < 0 ? 0 : HW + R, e < 0 ? HW - R : 2 * HW, -W1, 0, HI, HI - Y1); fbox(B.giallo, F, HW + e * 11 - 0.8, HW + e * 11 + 0.8, Y1 + 0.6, SP - 1.6, 0, 0.06); }
    box(B.fine, -HW - 0.4, HW + 0.4, HI - 0.6, HI, -W1 - 0.4, 0.5, { bottom: true }); box(B.fine, -HW - 0.2, HW + 0.2, HI - 1.4, HI - 1.1, -W1 - 0.2, 0.25, { bottom: true });
    for (const x of [-10.6, 0, 10.6]) { box(B.fine, x - 0.6, x + 0.6, HI, HI + 0.8, -0.9, 0.3); statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, x, HI + 0.8, -0.3, 2.6, 0, x ? 'woman' : 'general'); }
    // the apse: marble panels, a cornice, painted wall and a coffered half dome
    const ring = (buf, r0, y0, r1, y1, dir) => { for (let k = 0; k < NZ; k++) { const p = arc(r0, k), r = arc(r0, k + 1), a = arc(r1, k), b = arc(r1, k + 1), t = (Math.PI * (k + 0.5)) / NZ; facing(buf, Array.isArray(dir) ? dir : [dir * Math.cos(t), y1 !== y0 && r1 !== r0 ? (dir > 0 ? 1 : -1) * Math.abs(r1 - r0) / Math.abs(y1 - y0) : 0, -dir * Math.sin(t)], [p[0], y0, p[1]], [r[0], y0, r[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } };
    ring(B.pavon, R, Y1, R, Y1 + 1.1, -1); ring(B.fine, R, Y1 + 1.1, R, 14.4, -1); ring(B.painted, R, 14.4, R, SP, -1);
    for (const [y0, y1, d] of [[Y1 + 1.05, Y1 + 1.2, 0.07], [14.2, 14.6, 0.2], [SP - 0.4, SP, 0.25]]) { ring(B.fine, R - d, y0, R - d, y1, -1); ring(B.fine, R - d, y0, R, y0, DOWN); ring(B.fine, R - d, y1, R, y1, UP); }
    for (let k = 0; k < 8; k++) { const b0 = (Math.PI * k) / 16, b1 = (Math.PI * (k + 1)) / 16; ring(B.coffer, R * Math.cos(b0), SP + R * Math.sin(b0), R * Math.cos(b1), SP + R * Math.sin(b1), -1); }
    for (let k = 0; k < NZ; k++) { const p = arc(R, k), r = arc(R, k + 1), G = frame(p, r, 0, arc(R + 5, k + 0.5)); ctx.solidFrame(G, -0.25, G.L + 0.25, -(Ro - R), 0, HI, HI - Y1); const c = G.L / 2; if (k % 3 !== 2 && k !== 0 && k !== 15) fbox(k % 2 ? B.giallo : B.pavon, G, c - 0.6, c + 0.6, Y1 + 1.6, 13.7, 0, 0.05); fbox(B.fine, G, -0.16, 0.16, Y1 + 1.2, 14.2, 0, 0.1); }
    for (const k of [2.5, 5.5, 10.5, 13.5]) { const [x, z] = arc(R - 0.8, k), a = Math.atan2(-x, -W1 - z); ctx.push(x, z, a); box(B.pavon, -0.5, 0.5, Y1, Y1 + 1.2, -0.5, 0.5); box(B.fine, -0.6, 0.6, Y1 + 1.2, Y1 + 1.35, -0.6, 0.6, { bottom: true }); statue(B, 0, Y1 + 1.35, 0, 2.4, 0, ['general', 'woman', 'priest', 'magistrate'][Math.floor(k / 3) % 4]); ctx.pop(); thickSlab(x - 0.6, x + 0.6, z - 0.6, z + 0.6, Y1 + 4, 3.9); }
    // outside: a brick drum and the stepped shell of the dome
    ring(B.brick, Ro, Y1, Ro, 21.2, 1); for (const [y0, y1, d] of [[Y1, Y1 + 0.6, 0.12], [SP - 3, SP - 2.6, 0.14], [20.7, 21.2, 0.4]]) { ring(B.travertine, Ro + d, y0, Ro + d, y1, 1); ring(B.travertine, Ro, y1, Ro + d, y1, UP); ring(B.travertine, Ro, y0, Ro + d, y0, DOWN); }
    for (let k = 0; k <= NZ; k += 2) { const p = arc(Ro, Math.min(k, NZ - 0.05)), r = arc(Ro, k + 0.4), G = frame(p, k < NZ ? r : arc(Ro, k - 0.4), 0, [0, -W1]); fbox(B.brick, G, 0, G.L, Y1 + 0.6, 20.7, 0, 0.22); }
    ring(B.travertine, 10.8, 21.2, Ro, 21.2, UP); ring(B.stucco, 10.8, 21.2, 10.8, 22.6, 1); ring(B.travertine, 10, 22.6, 10.8, 22.6, UP); ring(B.stucco, 10, 22.6, 10, 23.7, 1); const RS = 10.6, b0 = Math.asin((23.7 - SP) / RS); ring(B.travertine, RS * Math.cos(b0), 23.7, 10, 23.7, UP);
    for (let k = 0; k < 6; k++) { const a = b0 + ((Math.PI / 2 - b0) * k) / 6, b = b0 + ((Math.PI / 2 - b0) * (k + 1)) / 6; ring(B.stucco, RS * Math.cos(a), SP + RS * Math.sin(a), RS * Math.cos(b), SP + RS * Math.sin(b), 1); }
    // in front, a porch of tall yellow columns that breaks forward over the garden
    box(B.fine, -HW - 0.6, HW + 0.6, 8.2, Y1, D + 0.4, F1 + 0.6, { bottom: true }); box(B.fine, -HW - 0.85, HW + 0.85, 7.9, 8.2, D + 0.9, F1 + 0.9, { bottom: true }); box(B.fine, -HW - 0.6, HW + 0.6, 7, 7.9, D + 0.95, F1 + 0.6, { bottom: true }); B.paving.quad([-HW - 0.5, Y1 + 0.012, F1 + 0.5], [HW + 0.5, Y1 + 0.012, F1 + 0.5], [HW + 0.5, Y1 + 0.012, D - 0.5], [-HW - 0.5, Y1 + 0.012, D - 0.5]); thickSlab(-HW - 0.6, HW + 0.6, D, F1 + 0.6, Y1, 0.9);
    for (let k = -3; k <= 3; k++) { const x = k * STEP; box(B.fine, x - 0.6, x + 0.6, 0, 7, F1 - 0.6, F1 + 0.5); box(B.fine, x - 0.7, x + 0.7, 0, 0.6, F1 - 0.7, F1 + 0.6); ctx.column(x, Y1, F1, 8.2, 0.88, 3, true); ctx.solid(x - 0.6, x + 0.6, F1 - 0.6, F1 + 0.5, Y1); box(B.fine, x - 0.58, x + 0.58, Y1, Y1 + 0.12, F1 - 0.58, F1 + 0.58); }
    box(B.fine, -HW, HW, Y1, Y1 + 0.95, F1 - 0.13, F1 + 0.13); box(B.fine, -HW, HW, Y1 + 0.95, Y1 + 1.05, F1 - 0.2, F1 + 0.2, { bottom: true }); thickSlab(-HW, HW, F1 - 0.2, F1 + 0.2, Y1 + 1.05, 1.9);
    for (const e of both) { const x = e * HW; box(B.fine, x - 0.13, x + 0.13, Y1, Y1 + 1, D, F1); thickSlab(x - 0.2, x + 0.2, D, F1, Y1 + 1.05, 1.9); box(B.fine, x - 0.45, x + 0.45, 17.2, 18.3, 0, F1, { bottom: true }); box(B.painted, x - 0.12, x + 0.12, Y2 + 0.7, 17.2, 0, D - 0.3); }
    box(B.fine, -HW - 0.45, HW + 0.45, 17.2, 18.3, F1 - 0.45, F1 + 0.45, { bottom: true }); box(B.fine, -HW - 0.9, HW + 0.9, 18.3, 18.65, 0, F1 + 0.9, { bottom: true }); facing(B.coffer, DOWN, [-HW, 17.9, 0], [HW, 17.9, 0], [HW, 17.9, F1], [-HW, 17.9, F1]);
    // the emperor's seat on a low dais, others beside it, and a carpet
    box(B.pavon, -2.6, 2.6, Y1, Y1 + 0.18, -5.6, -2.2); box(B.fine, -2, 2, Y1 + 0.18, Y1 + 0.36, -5.2, -2.7); thickSlab(-2.6, 2.6, -5.6, -2.2, Y1 + 0.2, 1); thickSlab(-2, 2, -5.2, -2.7, Y1 + 0.38, 1); box(B.awningRed, -0.9, 0.9, Y1 + 0.36, Y1 + 0.38, -5.1, -2.72);
    box(B.gold, -0.5, 0.5, Y1 + 0.75, Y1 + 0.87, -4.6, -3.8); box(B.awningRed, -0.44, 0.44, Y1 + 0.87, Y1 + 0.97, -4.55, -3.85); for (const e of both) for (const f of both) box(B.gold, e * 0.42 - 0.05, e * 0.42 + 0.05, Y1 + 0.38, Y1 + 0.75, -4.2 + f * 0.33 - 0.05, -4.2 + f * 0.33 + 0.05); thickSlab(-0.55, 0.55, -4.65, -3.75, Y1 + 1.3, 1);
    for (const e of both) for (const [x, z] of [[3.6, -3], [4.9, -2.7], [6.2, -2.4]]) seats.push([ctx.toWorld(e * x, Y1 + 0.02, z), ctx.rot]);
    ctx.pop();
  }

  // The garden, after Pliny's description of his own: planes, box hedges and cypresses, with a line of
  // water and statues down the middle ending in two half-round basins, where a circus has its turning posts.
  function garden() {
    const flat = (buf, a, b, c, d, y = 0.05) => { buf.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c]); ctx.solid(a, b, c, d, 0.05); };
    const tree = (kind, x, z, s) => { const p = ctx.toWorld(x, 0, z); ctx.plants.push([kind, p[0], p[1] - 0.05, p[2], s]); };
    for (const e of both) flat(B.sand, e > 0 ? 13.6 : -17.5, e > 0 ? 17.5 : -13.6, -66, 68.5); flat(B.sand, -13.6, 13.6, 63, 68.5); flat(B.sand, -13.6, 13.6, ZE - 2.5, ZE + 2.5, 0.055); flat(B.sand, -13.6, 13.6, -66, -61);
    const basin = (p, jets) => { // a marble kerb round water
      const c = [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length], xs = p.map((v) => v[0]), zs = p.map((v) => v[1]);
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], F = frame(a, b, 0, c); fbox(B.fine, F, 0, F.L, -0.3, 0.5, -0.4, 0); fbox(B.fine, F, -0.05, F.L + 0.05, 0.5, 0.6, -0.46, 0.06); q(B.fine, { ...F, back: !F.back }, [0, 0.2, -0.4], [F.L, 0.2, -0.4], [F.L, 0.5, -0.4], [0, 0.5, -0.4]); facing(B.pool, UP, [a[0], 0.42, a[1]], [b[0], 0.42, b[1]], [c[0], 0.42, c[1]], [c[0], 0.42, c[1]]); });
      ctx.solid(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), 1.1);
      for (const [x, z] of jets) { box(B.fine, x - 0.25, x + 0.25, 0, 0.8, z - 0.25, z + 0.25); for (const [w, d] of [[0.05, 0.02], [0.02, 0.05]]) box(B.pool, x - w, x + w, 0.8, 1.7, z - d, z + d); }
    };
    const half = (z, e, r) => Array.from({ length: 13 }, (_, i) => { const t = (Math.PI * i) / 12; return [r * Math.cos(t), z + e * r * Math.sin(t)]; });
    basin(half(50, 1, 4.6), [[0, 51.8]]); basin(half(-50, -1, 4.6), [[0, -51.8]]);
    for (const [a, b] of [[6, 22], [28, 44], [-23, -8], [-44, -29]]) basin([[-0.9, a], [0.9, a], [0.9, b], [-0.9, b]], [[0, (a + b) / 2]]);
    const figure = (x, z, role, face, h = 2) => { box(B.fine, x - 0.75, x + 0.75, 0, 0.25, z - 0.75, z + 0.75); box(B.ashlar, x - 0.5, x + 0.5, 0.25, 1.5, z - 0.5, z + 0.5); box(B.fine, x - 0.62, x + 0.62, 1.5, 1.66, z - 0.62, z + 0.62, { bottom: true }); statue(B, x, 1.66, z, h, face, role); ctx.solid(x - 0.75, x + 0.75, z - 0.75, z + 0.75, 3); };
    figure(0, 25, 'general', 0); figure(0, -26, 'priest', Math.PI); figure(0, 46.9, 'hercules', 0, 2.3); figure(0, -46.9, 'mercury', Math.PI, 2.2);
    for (const e of both) {
      for (const [a, b] of [[6, 25], [29, 48], [-26, -8], [-48, -30]]) { ctx.solid(e * 4.2 - 0.6, e * 4.2 + 0.6, a, b, 1.1); for (let z = a + 0.4; z < b; z += 0.85) (ctx.shrubs ??= []).push([...ctx.toWorld(e * 4.2, -0.1, z), 0.62]); }
      for (let k = 0; k < 9; k++) { const z = 57 - k * 14; if (Math.abs(z - ZE) > 4) tree('oak', e * 8.6, z, 0.72); if (k < 8 && Math.abs(z - 7 - ZE) > 4) figure(e * 11.6, z - 7, ['woman', 'magistrate', 'priest', 'minerva'][(k + (e > 0 ? 2 : 0)) % 4], (-e * Math.PI) / 2); }
      for (let k = 0; k < 4; k++) { const t = 0.12 + k * 0.17; tree('cypress', e * 25 * Math.sin(t), -51.2 + (k > 2 ? 1 : 0) - 23.2 * Math.cos(t), 0.7); }
    }
  }
}
