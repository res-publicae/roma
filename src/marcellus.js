import * as THREE from 'three';
import { box, gable, statue, sweep, sweepRibs } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel, reveal } from './curia.js';
import { orderColumn, chair } from './colosseum.js';

// The Theatre of Marcellus. The outer wall follows the measurements of what still stands: 41 arches
// on a diameter of 129.8 m, a Doric storey of 9.53 m and an Ionic one of 10.35 m, theatre masks on the
// keystones, and a closed Corinthian attic of 12.12 m that is restored. Stage, side halls and the
// court behind them are known only in plan, from the marble plan of the city.
//
// Everything here is laid out round the middle of the half circle: seats at z < 0, stage at z > 0.

const N = 41, D = Math.PI / N, R = 64.9, PIER = 2.06, RI = 59.3;              // arches; outer face, pier depth, corridor's inner wall
const Y1 = 9.53, Y2 = 19.88, H = 32, R0 = 18.5;                               // floors, top; radius of the orchestra
const PASS = [2, 8, 14, 26, 32, 38], ROOM = 20, UP = [5, 11, 20, 29, 35];     // bays: ways in, stuccoed room, upper stairs
const HALF = 0.0272, OUT = 36.45, W1 = 34.2, DOOR = 2.4;                      // half angle of a passage, where it comes up, first walkway
const BACK = 12.6, REAR = 22, WAY = 4.6, X0 = 40, X1 = 43.5;                  // stage wall, back of the building, side ways, stage and hall

// the seats: [inner radius, outer radius, height], three low steps for senators, then three banks
const ROWS = (() => {
  const a = (Y2 - 3.15) / 40, out = []; let r = R0, y = 0;
  const add = (run, rise) => { y += rise; out.push([r, r + run, y]); r += run; };
  for (let i = 0; i < 3; i++) add(1.2, 0.25);
  for (const [n, wall] of [[14, a], [15, 1.2], [12, 1.2]]) for (let i = 0; i < n; i++) add(i === n - 1 && n !== 12 ? 2.35 : 0.75, i ? a : wall);
  return out;
})();
const RG = ROWS.at(-1)[1];                                                    // where the top gallery starts
const level = (r) => (r >= RG ? Y2 : (ROWS.find((w) => r < w[1]) ?? ROWS[0])[2]);
const WALLS = ROWS.filter((w, i) => i && w[2] - ROWS[i - 1][2] > 1);          // the rows that stand behind a walkway
const Y0 = ROWS[16][2], ramp = (r) => (r < 35 ? Y0 : (Y0 * (RI - r)) / (RI - 35)); // floor of a passage
const phi = (i) => Math.PI + i * D, pt = (r, f) => [r * Math.cos(f), r * Math.sin(f)];
const flat = (buf, r0, r1, f0, f1, y0, y1 = y0) => { const [a, b, c, d] = [pt(r0, f0), pt(r0, f1), pt(r1, f1), pt(r1, f0)]; buf.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]); };
const both = [-1, 1];

// A theatre mask one unit high, facing +z: a domed face with brows, nose, pitted eyes and a gaping mouth
// under a roll of hair. `glad` turns the corners of the mouth up.
function mask(glad) {
  const nu = 16, nv = 22, g = (x, s) => Math.exp(-(x * x) / (s * s)), pos = [];
  const P = (i, j) => {
    const u = (i / nu) * 2 - 1, v = (j / nv) * 2 - 1, w = 0.4 * Math.sqrt(Math.max(0, 1 - 0.8 * v * v * (v < 0 ? 1.05 : 0.5))), x = u * w, y = v / 2;
    let z = 0.3 * Math.sqrt(Math.max(0, 1 - u * u * 0.98));
    z += 0.1 * g(y - 0.17 - (glad ? 0.05 : -0.05) * g(Math.abs(x) - 0.15, 0.1), 0.035) * g(x, 0.27);        // brows
    z += 0.13 * g(x, 0.045) * g(y - 0.01, 0.1) + 0.05 * g(Math.abs(x) - 0.17, 0.08) * g(y + 0.06, 0.08);     // nose, cheeks
    z -= 0.17 * g(Math.abs(x) - 0.145, 0.05) * g(y - 0.09, 0.035);                                          // eyes
    const m = y + 0.24 - (glad ? 2.2 : -2.2) * x * x;
    z += 0.07 * g(Math.hypot(x / 0.17, m / 0.1) - 1, 0.3); z -= 0.24 * (Math.hypot(x / 0.17, m / 0.1) < 0.8 ? 1 : 0); // lips, mouth
    if (y > 0.27) z += 0.09 + 0.025 * Math.sin(x * 55);                                                      // hair
    return [x, y, z];
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
}

export function marcellus(ctx, { cz }) {
  const B = ctx.bufs, T = B.travertine;
  ctx.push(0, cz);
  const same = (geom, mat, spots, scale, tint) => { // one instanced mesh for everything alike; spots are [x, y, z, turn]
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, y, z, a = 0], i) => { mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...ctx.toWorld(x, y, z)), rot.setFromAxisAngle(up, ctx.rot + a), scale)); if (tint) mesh.setColorAt(i, new THREE.Color(tint)); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };
  const ringAt = (r, y) => Array.from({ length: N + 1 }, (_, i) => { const p = pt(r, phi(i)); return [p[0], y, p[1], Math.atan2(p[0], p[1])]; });
  outside(); seats(); ways(); sides(); stage(); behind(); footing();
  ctx.pop();

  function outside() {
    const path = Array.from({ length: N + 1 }, (_, i) => pt(R, phi(i)));
    const ent = (y, h, e) => [[0, y], [e, y], [e, y + h * 0.3], [e + 0.05, y + h * 0.32], [e + 0.05, y + h * 0.36], [e, y + h * 0.37], [e, y + h * 0.7], [e + 0.14, y + h * 0.76], [e + 0.5, y + h * 0.82], [e + 0.5, y + h * 0.93], [e + 0.6, y + h], [0, y + h]];
    for (let i = 0; i < N; i++) {
      const F = frame(path[i], path[i + 1], 0, [0, 0], false, i * 4.97), G = { ...F, y0: 0 }, L = F.L, m = L / 2;
      const a1 = { u0: m - 1.365, u1: m + 1.365, v0: 0, v1: 5.375, rise: 1.365 }, a2 = { u0: m - 1.45, u1: m + 1.45, v0: Y1, v1: Y1 + 5.99, rise: 1.45 };
      panel(T, G, 0, L, 0, Y1, [a1]); panel(T, G, 0, L, Y1, Y2, [a2]);
      for (const o of [a1, a2]) {
        reveal(T, G, o, 0, -PIER); panel(B.ashlar, G, 0, L, o === a1 ? 0 : Y1, o === a1 ? Y1 : Y2, [o], -PIER);
        for (const [a, b] of [[0, o.u0], [o.u1, L]]) fbox(T, G, a, b, o.v1 - 0.42, o.v1, 0, 0.13); // impost
        const n = 10, c = (rr, k, w) => { const t = Math.PI * (1 - k / n); return [m + rr * Math.cos(t), o.v1 + rr * Math.sin(t), w]; };
        for (let k = 0; k < n; k++) { q(T, G, c(o.rise, k, 0.08), c(o.rise, k + 1, 0.08), c(o.rise + 0.45, k + 1, 0.08), c(o.rise + 0.45, k, 0.08)); q(T, G, c(o.rise + 0.45, k, 0), c(o.rise + 0.45, k + 1, 0), c(o.rise + 0.45, k + 1, 0.08), c(o.rise + 0.45, k, 0.08), 't'); }
      }
      ctx.solidFrame(G, -0.1, a1.u0, -PIER, 0.45, Y1); ctx.solidFrame(G, a1.u1, L + 0.1, -PIER, 0.45, Y1);
      fbox(T, G, 0, L, Y1, Y1 + 1.23, 0, 0.16); fbox(T, G, a2.u0, a2.u1, Y1, Y1 + 1.23, -0.7, 0); // the plinth of the upper order is the parapet of its arches
      for (let k = 0; k < 4; k++) fbox(T, G, ((k + 1) * L) / 5 - 0.2, ((k + 1) * L) / 5 + 0.2, 7.68 + 0.68, 7.68 + 1.28, 0.3, 0.37); // triglyphs
      // the closed top storey: plinth, wall, and a mast bracket over every pilaster
      panel(T, G, 0, L, Y2, H, []); fbox(T, G, 0, L, Y2, Y2 + 1.2, 0, 0.14); fbox(T, G, 0, L, H - 5.2, H - 5, 0, 0.12);
      q(B.stucco, G, [0, Y2, -1.6], [L, Y2, -1.6], [L, H, -1.6], [0, H, -1.6]); q(T, G, [0, H, 0], [L, H, 0], [L, H, -1.6], [0, H, -1.6], 't');
    }
    path.forEach(([x, z], i) => {
      ctx.push(x, z, Math.atan2(x, z));
      for (const [y, h, w, d] of [[7.68, 1.85, 0.55, 0.92], [Y1 + 8.4, 1.95, 0.52, 0.98]]) { box(T, -w, w, y, y + h * 0.72, 0.1, d - 0.14, { bottom: true }); box(T, -w - 0.12, w + 0.12, y + h * 0.72, y + h, 0.1, d + 0.12, { bottom: true }); } // the entablature steps forward over each column
      box(T, -0.68, 0.68, Y1, Y1 + 1.23, 0, 1.05); box(T, -0.74, 0.74, Y1 + 1.08, Y1 + 1.23, 0, 1.12);
      const y = Y2 + 1.2, t = H - 2.2; box(T, -0.58, 0.58, y, y + 0.35, 0, 0.42); box(T, -0.47, 0.47, y + 0.35, t - 1, 0, 0.3); // Corinthian pilaster
      for (const [k, w, d] of [[0, 0.5, 0.36], [0.33, 0.55, 0.42], [0.66, 0.62, 0.5]]) box(T, -w, w, t - 1 + k, t - 0.72 + k, 0, d, { bottom: true });
      if (i && i < N) { box(T, -0.3, 0.3, H - 4.6, H - 4, 0, 0.95, { bottom: true }); box(B.wood, -0.13, 0.13, H - 4, H + 3.6, 0.5, 0.76); }
      ctx.pop();
    });
    sweep(T, path, ent(7.68, 1.85, 0.3), false); sweep(T, path, ent(Y1 + 8.4, 1.95, 0.3), false); sweep(T, path, ent(H - 2.2, 2.2, 0.32), false);
    // half-columns: Doric without bases, Ionic on pedestals
    const front = (r, y) => ringAt(r, y), s1 = 0.9, s2 = 0.815;
    same(orderColumn('doric', 7.68 / s1), ctx.M.columnFine, front(R + 0.1, 0), new THREE.Vector3(s1, 7.68, s1), '#cab596');
    same(orderColumn('ionic', 7.17 / s2), ctx.M.columnFine, front(R + 0.24, Y1 + 1.23), new THREE.Vector3(s2, 7.17, s2), '#cab596');
    // masks on the keystones, comic and tragic by turns
    for (const g of [0, 1]) same(mask(!!g), ctx.M.fine, [[6.98, 1], [Y1 + 7.62, 1]].flatMap(([y], s) => Array.from({ length: N }, (_, i) => i).filter((i) => (i + s) % 2 === g).map((i) => { const p = pt(R * Math.cos(D / 2) + 0.02, phi(i + 0.5)); return [p[0], y, p[1], Math.atan2(p[0], p[1])]; })), new THREE.Vector3(1.35, 1.3, 1.35));
  }

  function seats() {
    const s = (r) => (r - R0) / (R - R0), rib = (f) => { const a = pt(R0, f), b = pt(R, f); return { x0: a[0], z0: a[1], x1: b[0], z1: b[1] }; };
    const prof = (r0, r1, y) => { const p = [[s(r0), y]]; for (const [a, b, h] of ROWS) if (b > r0 + 0.01 && a < r1 - 0.01) p.push([s(Math.max(a, r0)), h], [s(b), h]); return p; };
    const ribs = (f0, f1) => { const l = [f0]; for (let i = 0; i <= N; i++) if (phi(i) > f0 + 0.01 && phi(i) < f1 - 0.01) l.push(phi(i)); return [...l, f1].map(rib); };
    const upper = [...prof(W1, RG, Y0), [s(RG), Y2], [s(R - 1.6), Y2]], over = [...prof(OUT, RG, ramp(OUT) + DOOR), [s(RG), Y2], [s(R - 1.6), Y2]];
    sweepRibs(B.marbleSeats, ribs(phi(0), phi(N)), prof(R0, W1, 0), { capBuf: B.ashlar });
    let f = phi(0);
    for (const i of [...PASS, N]) {
      const mid = i === N ? phi(N) + HALF : phi(i + 0.5);
      sweepRibs(B.marbleSeats, ribs(f, mid - HALF), upper, { capBuf: B.ashlar, caps: [f === phi(0), i === N] });
      if (i < N) sweepRibs(B.marbleSeats, ribs(mid - HALF, mid + HALF), over, { caps: [false, false] });
      f = mid + HALF;
    }
    // steps between the blocks of seats, and three up the wall behind each walkway
    const step = (a, r0, r1, y0, y1, w = 0.42) => { const p = pt(1, a); ctx.push(0, 0, Math.atan2(p[0], p[1])); box(T, -w, w, y0, y1, r0, r1); ctx.pop(); };
    ROWS.forEach(([r, , y], k) => {
      if (k < 3) return;
      const y0 = ROWS[k - 1][2];
      for (const b of k < 17 ? [...PASS, ROOM] : UP) { const a = phi(b + 0.5); if (y - y0 > 1) for (const j of [1, 2]) step(a, r - 0.9 + (j - 1) * 0.45, r, y0 + (j - 1) * 0.4, y0 + j * 0.4, 0.7); else step(a, r - 0.36, r, y0, (y + y0) / 2); }
    });
    for (const b of UP) step(phi(b + 0.5), RG - 0.36, RG, ROWS.at(-1)[2], (ROWS.at(-1)[2] + Y2) / 2);
    // the senators' place: a low marble wall behind it, chairs on its steps
    for (let i = 0; i < 2 * N; i++) { const a = phi(i / 2), c = phi((i + 1) / 2), m = Math.floor(i / 2); if ([...PASS, ROOM].includes(m)) continue; const [p, q2, u, v] = [pt(22.1, a), pt(22.1, c), pt(22.3, c), pt(22.3, a)], y = 0.7, t = 2.05; B.fine.quad([q2[0], y, q2[1]], [p[0], y, p[1]], [p[0], t, p[1]], [q2[0], t, q2[1]]); B.fine.quad([v[0], y, v[1]], [u[0], y, u[1]], [u[0], t, u[1]], [v[0], t, v[1]]); flat(B.fine, 22.05, 22.35, a, c, t); }
    const spots = []; for (let k = 0; k < 3; k++) { const r = R0 + 0.75 + k * 1.2, n = Math.floor((Math.PI * r) / 1.35); for (let i = 1; i < n; i++) { const a = Math.PI + (Math.PI * i) / n, p = pt(r, a); if ([...PASS, ROOM].some((b) => Math.abs(a - phi(b + 0.5)) * r < 0.75)) continue; spots.push([p[0], ROWS[k][2], p[1], Math.atan2(-p[0], -p[1])]); } }
    const [seat, cushion] = chair(), one = new THREE.Vector3(1.1, 1.1, 1.1); same(seat, ctx.M.wood, spots, one); same(cushion, ctx.M.awningRed, spots, one);
    // roofed gallery round the top, and the awning on its masts
    ringAt(RG + 0.6, Y2).forEach(([x, y, z, a], i) => { const p = ctx.toWorld(x, y, z); ctx.columns.push([...p, 5, 0.62, ctx.rot + a, i % 2 ? 6 : 7, false]); });
    for (let i = 0; i < N; i++) {
      const a = phi(i), b = phi(i + 1);
      flat(B.wood, RG + 0.2, R - 1.6, b, a, Y2 + 5.55, Y2 + 7); flat(B.roof, RG - 0.1, R - 1.6, a, b, Y2 + 5.75, Y2 + 7.3);
      const F = frame(pt(RG + 0.9, a), pt(RG + 0.9, b), 0, [0, 0], true); fbox(B.fine, F, 0, F.L, Y2 + 5, Y2 + 5.7, -0.6, 0.02);
      const cloth = i % 5 === 2 ? B.awningRed : B.awning, n = 5, at = (k) => { const t = k / n; return [R - 2 - t * 25, H + 3.4 - t * 8 - 1.5 * Math.sin(Math.PI * t)]; };
      for (let k = 0; k < n; k++) { const [r0, y0] = at(k), [r1, y1] = at(k + 1); flat(cloth, r1, r0, a + D * 0.06, b - D * 0.06, y1, y0); }
      const [re, ye] = at(n), p = pt(re, a), o = pt(re, b); B.wood.quad([p[0], ye, p[1]], [o[0], ye, o[1]], [o[0], ye + 0.2, o[1]], [p[0], ye + 0.2, p[1]]);
    }
  }

  // The corridor behind the arches, and what opens off it: six ramps up to the first walkway, a
  // stuccoed room on the axis, and shops and stores in the other bays.
  function ways() {
    const wall = (r, a, b, y0, y1, buf) => { const p = pt(r, a), o = pt(r, b); buf.quad([o[0], y0, o[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [o[0], y1, o[1]]); };
    for (let i = 0; i < N; i++) {
      const a = phi(i), b = phi(i + 1), m = phi(i + 0.5), l = m - HALF, r = m + HALF, top = i === ROOM ? 3.4 : 2.9;
      flat(B.paving, RI, R - PIER, a, b, 0.06); flat(B.stucco, RI, R - PIER, b, a, Y1 - 0.35); flat(B.paving, RI, R - PIER, a, b, Y1); flat(B.stucco, RI, R - PIER, b, a, Y2 - 0.4);
      wall(RI, a, b, Y1, Y2 - 0.4, B.shadePlaster); wall(RI, a, l, 0, Y1, B.ashlar); wall(RI, r, b, 0, Y1, B.ashlar); wall(RI, l, r, top, Y1, B.ashlar);
      const inner = PASS.includes(i) ? OUT : i === ROOM ? 47 : i % 2 ? 53.5 : 0;
      if (!inner) { wall(RI - 0.35, l, r, 0, top, B.door); continue; } // a store, shut
      const fl = PASS.includes(i) ? ramp : () => 0.06, cl = PASS.includes(i) ? (x) => Math.max(ramp(x) + DOOR, 0) : () => top, skin = i === ROOM ? B.fine : B.shadePlaster, rs = PASS.includes(i) ? [OUT, 44, 52, RI] : [inner, RI];
      for (let k = 0; k < rs.length - 1; k++) {
        const [p, o] = [rs[k], rs[k + 1]], hi = (x) => (x === RI ? top : cl(x));
        flat(B.paving, p, o, l, r, fl(p), fl(o)); flat(i === ROOM ? B.coffer : B.stucco, p, o, r, l, hi(p), hi(o));
        for (const e of [l, r]) { const u = pt(p, e), v = pt(o, e), Q = [[u[0], fl(p), u[1]], [v[0], fl(o), v[1]], [v[0], hi(o), v[1]], [u[0], hi(p), u[1]]]; if (e === l) Q.reverse(); skin.quad(...Q); }
      }
      if (PASS.includes(i)) { // where it comes up among the seats, between parapets
        flat(B.paving, W1, 35, l, r, Y0); flat(B.paving, 35, OUT, l, r, Y0, ramp(OUT));
        for (const e of both) { ctx.push(0, 0, Math.atan2(...pt(1, m + e * (HALF + 0.004)))); for (const [r0, r1, y] of ROWS.filter((w) => w[0] >= W1 - 0.01 && w[0] < OUT - 0.01)) box(B.fine, -0.13, 0.13, 5.5, y + 0.85, r0, r1); ctx.pop(); }
        const h = pt(1, m); ctx.push(0, 0, Math.atan2(h[0], h[1])); box(B.fine, -1.1, 1.1, level(OUT) - 0.1, level(OUT) + 0.85, OUT - 0.02, OUT + 0.24); ctx.pop();
        continue;
      }
      wall(inner, l, r, 0, top, skin);
      ctx.push(0, 0, Math.atan2(...pt(1, m)));
      if (i === ROOM) { box(B.fine, -0.5, 0.5, 0, 1, 47.4, 48.3); statue(B, 0, 1, 47.85, 1.9, 0, 'woman'); ctx.solid(-0.5, 0.5, 47.4, 48.3, 2); }
      else { box(B.stucco, -1.5, 0.4, 0, 0.95, RI - 0.9, RI - 0.3); box(B.fine, -1.5, 0.45, 0.95, 1.01, RI - 0.95, RI - 0.25); ctx.solid(-1.5, 0.4, RI - 0.9, RI - 0.3, 1); for (const y of [1.2, 1.8]) box(B.wood, -1.2, 1.2, y, y + 0.05, inner, inner + 0.4, { bottom: true }); }
      ctx.pop();
    }
  }

  // The two ways in between seats and stage, vaulted over, with a box for magistrates at the inner end;
  // and the halls beside the stage: three aisles and an apse.
  function sides() {
    for (const s of both) {
      const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]), top = level(30.5);
      box(B.ashlar, ...X(21, R), 4.7, top, 0, WAY, { bottom: true, top: B.paving });
      // the end of the seating: corridor and gallery closed by a wall, open below into the way in
      const F = frame([s * (RI - 0.6), 0], [s * R, 0], 0, [0, -5]), o = { u0: 0.9, u1: 3.3, v0: 0, v1: 2.9, rise: 1.2 };
      panel(B.ashlar, F, 0, F.L, 0, Y2, [o]); reveal(B.ashlar, F, o, 0, -0.6); panel(B.ashlar, F, 0, F.L, 0, Y1, [o], -0.6);
      for (const [a, b] of [[0, o.u0], [o.u1, F.L]]) ctx.solidFrame(F, a, b, -0.6, 0, Y1);
      const G = frame([s * RG, 0], [s * R, 0], 0, [0, -5]); panel(T, G, 0, G.L, Y2, H, []); panel(B.stucco, G, 0, G.L, Y2, H, [], -0.4); q(T, G, [0, H, 0], [G.L, H, 0], [G.L, H, -0.4], [0, H, -0.4], 't');
      // a stepped parapet down the edge of the seats, leaving a way through to the box
      for (const [r0, r1, y] of ROWS) if (r1 < 29.3 || r0 > 31.4) box(B.fine, ...X(r0, r1), y - 0.4, y + 0.9, -0.28, 0);
      box(B.fine, ...X(21, 21.25), top, top + 0.9, 0, WAY); box(B.fine, ...X(31.6, 31.9), top, top + 2.4, 0, WAY); box(B.gold, ...X(20.96, 21.29), top + 0.9, top + 0.98, 0, WAY);
      { const F2 = frame([s * 21, 0], [s * R, 0], 0, [0, -5]); ctx.solidFrame(F2, 0, 10.6, 0, WAY, top, top - 4.7); ctx.solidFrame(F2, 10.6, F2.L, 0, WAY, top + 2.4, top - 2.3); ctx.solidFrame(F2, 0, 0.25, 0, WAY, top + 0.9, top - 3.8); }
      const [seat, cushion] = chair(), spots = [1.2, 2.3, 3.4].map((z) => [s * 22.4, top, z, (-s * Math.PI) / 2]), one = new THREE.Vector3(1.15, 1.15, 1.15); same(seat, ctx.M.wood, spots, one); same(cushion, ctx.M.awningRed, spots, one);
      const E = frame([s * R, 0], [s * R, WAY], 0, [0, 0]), e = { u0: 0.75, u1: WAY - 0.75, v0: 0, v1: 2.9, rise: 1.4 }; // its street door
      panel(T, E, 0, WAY, 0, top + 0.9, [e]); reveal(T, E, e, 0, -0.8); panel(B.ashlar, E, 0, WAY, 0, 4.7, [e], -0.8); fbox(T, E, 0, WAY, top + 0.5, top + 0.9, 0, 0.35); q(T, E, [0, top + 0.9, 0], [WAY, top + 0.9, 0], [WAY, top + 0.9, -0.5], [0, top + 0.9, -0.5], 't');
      for (const [a, b] of [[0, e.u0], [e.u1, WAY]]) ctx.solidFrame(E, a, b, -0.8, 0, 4.6);
      hall(s, X);
    }
  }
  function hall(s, X) {
    const h = 14.5, xm = s * 54.2, za = WAY, zb = REAR, t = 0.9, ref = [xm, 13], hw = (R - X1) / 2;
    const walls = { front: frame([xm - hw, za], [xm + hw, za], 0, ref), back: frame([xm - hw, zb], [xm + hw, zb], 0, ref), side: frame([s * R, za], [s * R, zb], 0, ref) };
    const door = [{ u0: hw - 1.8, u1: hw + 1.8, v0: 0, v1: 2.6, rise: 1.8 }], ap = [{ u0: hw - 3.4, u1: hw + 3.4, v0: 0, v1: 5.4, rise: 3.4 }], win = [3.2, 8.7, 14.2].map((u) => ({ u0: u - 0.9, u1: u + 0.9, v0: 8.4, v1: 10.4, rise: 0.9 }));
    for (const [k, ops, len] of [['front', door, 2 * hw], ['back', ap, 2 * hw], ['side', win, zb - za]]) {
      const F = walls[k]; panel(T, F, 0, len, 0, h, ops); panel(B.fine, F, 0, len, 0, 1.6, ops.filter((o) => o.v0 < 1).map((o) => ({ ...o, v1: 1.6, rise: 0 })), -t); panel(B.stucco, F, 0, len, 1.6, h - 1.5, ops.map((o) => ({ ...o, v0: Math.max(o.v0, 1.6) })), -t);
      for (const o of ops) reveal(T, F, o, 0, -t);
      const cuts = [0, ...ops.filter((o) => o.v0 < 1).flatMap((o) => [o.u0, o.u1]), len]; for (let i = 0; i < cuts.length; i += 2) ctx.solidFrame(F, cuts[i], cuts[i + 1], -t, 0, h);
    }
    const I = frame([s * (X1 + 0.05), za], [s * (X1 + 0.05), zb], 0, ref, true); panel(B.fine, I, 0, zb - za, 0, 1.6, []); panel(B.stucco, I, 0, zb - za, 1.6, h - 1.5, []);
    B.floor.quad([xm - hw + t, 0.1, zb], [xm + hw - t, 0.1, zb], [xm + hw - t, 0.1, za], [xm - hw + t, 0.1, za]); B.coffer.quad([xm - hw, h - 1.5, za], [xm + hw, h - 1.5, za], [xm + hw, h - 1.5, zb], [xm - hw, h - 1.5, zb]);
    for (const e of both) { for (const z of [7.4, 11.3, 15.2, 19.1]) ctx.column(xm + e * 4.6, 0.1, z, 7.6, 0.8, e > 0 ? 6 : 7, true); box(B.fine, xm + e * 4.6 - 0.42, xm + e * 4.6 + 0.42, 7.7, 8.6, za + t, zb - t, { bottom: true }); box(B.stucco, xm + e * 4.6 - 0.3, xm + e * 4.6 + 0.3, 8.6, h - 1.5, za + t, zb - t); }
    // apse: a half round with a half dome, and a statue in it
    const n = 10, P = (r, k, z = zb - 0.9) => { const a = (Math.PI * k) / n; return [xm + r * Math.cos(a), z + r * Math.sin(a)]; };
    for (let k = 0; k < n; k++) {
      const a = P(3.4, k), b = P(3.4, k + 1), c = P(4, k), d = P(4, k + 1);
      B.fine.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 5.4, b[1]], [a[0], 5.4, a[1]]); T.quad([d[0], 0, d[1]], [c[0], 0, c[1]], [c[0], 9, c[1]], [d[0], 9, d[1]]);
      B.floor.tri([xm, 0.1, zb - 0.9], [b[0], 0.1, b[1]], [a[0], 0.1, a[1]]);
      for (let j = 0; j < 4; j++) { const g = (i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)], [c0, s0] = g(j), [c1, s1] = g(j + 1), p = (r, kk, sn, y) => { const w = P(r, kk); return [w[0], y + r * sn, w[1]]; }; B.stucco.quad(p(3.4 * c0, k, s0 / Math.max(c0, 1e-6), 5.4), p(3.4 * c0, k + 1, s0 / Math.max(c0, 1e-6), 5.4), p(3.4 * Math.max(c1, 1e-6), k + 1, s1 / Math.max(c1, 1e-6), 5.4), p(3.4 * Math.max(c1, 1e-6), k, s1 / Math.max(c1, 1e-6), 5.4)); }
      B.roof.tri([d[0], 9, d[1]], [c[0], 9, c[1]], [xm, 11, zb]);
      const f = frame(c, d, 0, [xm, zb - 0.9]); ctx.solidFrame(f, 0, f.L, -0.6, 0, 6);
    }
    box(B.fine, xm - 0.7, xm + 0.7, 0, 1.3, zb + 0.6, zb + 1.8); statue(B, xm, 1.3, zb + 1.2, 2.6, Math.PI, s > 0 ? 'general' : 'woman'); ctx.solid(xm - 0.7, xm + 0.7, zb + 0.6, zb + 1.8, 3);
    sweep(T, [[xm - hw, za], [xm + hw, za], [xm + hw, zb], [xm - hw, zb]], [[0, h - 1.2], [0.1, h - 1.1], [0.1, h - 0.6], [0.5, h - 0.4], [0.5, h - 0.1], [0, h]]);
    gable(B.roof, T, xm - hw, xm + hw, h, za, zb, { rise: 3.2 });
  }

  function stage() {
    const YS = 1.5, top = 24.1;
    B.floor.quad([-21, 0.08, WAY], [21, 0.08, WAY], [21, 0.08, 0], [-21, 0.08, 0]);
    for (let i = 0; i < N; i++) { const a = pt(R0, phi(i)), b = pt(R0, phi(i + 1)), u = B.floor.tu, t = (p) => [p[0] / u, -p[1] / u]; B.floor.quadUV([0, 0.08, 0], [0, 0.08, 0], [b[0], 0.08, b[1]], [a[0], 0.08, a[1]], [0, 0], [0, 0], t(b), t(a)); }
    // the platform, its marble front broken by niches, with two little stairs
    box(B.fine, -X0, X0, 0, YS, WAY, BACK, { top: B.plank }); ctx.solid(-X0, X0, WAY, BACK, YS);
    const A = frame([-X0, WAY], [X0, WAY], 0, [0, 9]); fbox(B.fine, A, 0, 2 * X0, YS - 0.18, YS, 0, 0.16); fbox(B.fine, A, 0, 2 * X0, 0, 0.2, 0, 0.12);
    for (let x = 2; x < 2 * X0 - 1; x += 3) { fbox(x % 2 ? B.pavon : B.giallo, A, x - 0.7, x + 0.7, 0.35, 1.18, 0, 0.03); fbox(B.fine, A, x + 1.3, x + 1.7, 0.2, YS - 0.18, 0, 0.1); }
    for (const s of both) for (let k = 0; k < 3; k++) { const x = s * 9, z = WAY - 1.2 + k * 0.4; box(B.fine, x - 1, x + 1, 0, 0.375 * (k + 1), z, WAY); ctx.solid(x - 1, x + 1, z, WAY, 0.375 * (k + 1)); }
    // the stage wall: straight, three storeys of coloured columns in pairs with statues between, three doors
    const F = frame([-X0, BACK], [X0, BACK], 0, [0, 20]), at = (x, hw, v0, v1) => ({ u0: X0 + x - hw, u1: X0 + x + hw, v0, v1 }), doors = [at(-16, 1.3, YS, 6.3), at(0, 1.8, YS, 7.9), at(16, 1.3, YS, 6.3)];
    panel(B.fine, F, 0, 2 * X0, YS, top, doors);
    for (const o of doors) { reveal(B.giallo, F, o, 0, -0.9); q(B.door, F, [o.u0, o.v0, -0.9], [o.u1, o.v0, -0.9], [o.u1, o.v1, -0.9], [o.u0, o.v1, -0.9]); for (const [a, b, c, d] of [[o.u0 - 0.35, o.u0, YS, o.v1 + 0.35], [o.u1, o.u1 + 0.35, YS, o.v1 + 0.35], [o.u0, o.u1, o.v1, o.v1 + 0.35]]) fbox(B.giallo, F, a, b, c, d, 0, 0.12); for (const u of [-0.5, 0.5]) for (const v of [0.2, 0.5, 0.8]) fbox(B.bronze, F, (o.u0 + o.u1) / 2 + u - 0.09, (o.u0 + o.u1) / 2 + u + 0.09, YS + (o.v1 - YS) * v - 0.09, YS + (o.v1 - YS) * v + 0.09, -0.9, -0.8); }
    let kind = 0;
    for (const [n, y, pod, ch, ent] of [[0, YS, 1.1, 7.2, 1.1], [1, 10.9, 0.7, 5.6, 0.9], [2, 18.1, 0.6, 4.6, 0.8]]) {
      const zc = BACK - 1.6 + n * 0.12, z0 = zc - 0.75, dia = ch / 9.2;
      fbox(B.fine, F, 0, 2 * X0, y + pod + ch, y + pod + ch + ent, 0, 0.35); fbox(B.fine, F, 0, 2 * X0, y + pod + ch + ent * 0.7, y + pod + ch + ent, 0, 0.6);
      for (const x of [9.3, 22.6, 29.4, 36].flatMap((v) => [-v, v])) {
        const w = 2.15;
        box(B.fine, x - w, x + w, y, y + pod, z0, BACK, { bottom: n > 0 }); box(B.pavon, x - w + 0.25, x + w - 0.25, y + 0.2, y + pod - 0.2, z0 - 0.03, z0);
        if (!n) ctx.solid(x - w, x + w, z0, BACK, y + pod + 2);
        for (const e of both) { const p = ctx.toWorld(x + e * 1.55, y + pod, zc); ctx.columns.push([...p, ch, dia, ctx.rot + Math.PI, [7, 6, 7][n], true]); }
        const c = y + pod + ch; box(B.fine, x - w, x + w, c, c + ent * 0.7, z0 + 0.1, BACK, { bottom: true }); box(B.fine, x - w - 0.2, x + w + 0.2, c + ent * 0.7, c + ent, z0 - 0.2, BACK, { bottom: true });
        fbox([B.pavon, B.giallo, B.pavon][n], F, X0 + x - 0.95, X0 + x + 0.95, y + pod + 0.1, y + pod + ch * 0.8, 0, 0.04);
        if (n < 2) statue(B, x, y + pod, BACK - 0.75, ch * 0.46, Math.PI, ['minerva', 'woman', 'hercules', 'figure', 'mercury'][kind++ % 5]);
      }
      for (const x of n ? [-16, 16] : []) { fbox(B.giallo, F, X0 + x - 1.4, X0 + x + 1.4, y + pod + 0.2, y + pod + ch * 0.8, 0, 0.05); }
    }
    // the four great columns of dark red African marble round the middle door, and Marcellus above it
    for (const e of both) { box(B.fine, ...(e > 0 ? [2.1, 6.1] : [-6.1, -2.1]), YS, YS + 1.1, BACK - 2.3, BACK); ctx.solid(...(e > 0 ? [2.1, 6.1] : [-6.1, -2.1]), BACK - 2.3, BACK, 5); for (const x of [2.8, 5.3]) ctx.columns.push([...ctx.toWorld(e * x, YS + 1.1, BACK - 1.6), 9.6, 1.06, ctx.rot + Math.PI, 2, true]); }
    box(B.fine, -6.2, 6.2, 12.2, 13.4, BACK - 2.3, BACK, { bottom: true }); gable(B.fine, B.fine, -6.2, 6.2, 13.4, BACK - 2.5, BACK, { rise: 1.9, over: 0.25 });
    fbox(B.pavon, F, X0 - 2, X0 + 2, 16, 22, 0, 0.05); box(B.fine, -1.3, 1.3, 15.2, 16.4, BACK - 1.7, BACK, { bottom: true }); statue(B, 0, 16.4, BACK - 0.9, 4, Math.PI, 'general');
    // walls at either end of the stage, and its timber roof
    for (const s of both) {
      const X = s > 0 ? [X0, X1] : [-X1, -X0]; box(T, ...X, 0, top + 3, WAY, BACK); ctx.solid(...X, WAY, BACK, top);
      const S = frame([s * (X0 - 0.02), WAY], [s * (X0 - 0.02), BACK], 0, [s * 60, 8]); panel(B.fine, S, 0, BACK - WAY, YS, top, []); fbox(B.giallo, S, 2.4, 5.6, YS, 6.2, 0, 0.1); fbox(B.door, S, 2.8, 5.2, YS, 5.8, 0, 0.13); fbox(B.fine, S, 0, BACK - WAY, 9.8, 10.9, 0, 0.3); fbox(B.fine, S, 0, BACK - WAY, 17.2, 18.1, 0, 0.3); fbox(B.pavon, S, 2.4, 5.6, 11.8, 16, 0, 0.05);
    }
    B.coffer.quad([-X0, top + 2.6, WAY - 0.6], [X0, top + 2.6, WAY - 0.6], [X0, top, BACK], [-X0, top, BACK]);
    B.roof.quad([-X1 - 0.4, top + 3, BACK + 0.2], [-X1 - 0.4, top + 4.2, WAY - 1], [X1 + 0.4, top + 4.2, WAY - 1], [X1 + 0.4, top + 3, BACK + 0.2]);
    box(B.fine, -X1, X1, top + 2.4, top + 4, WAY - 0.9, WAY - 0.4, { bottom: true });
  }

  // Behind the stage: dressing rooms with a six-columned porch, and a round-backed court towards the
  // river with two small temples, perhaps those of Piety and Diana that the theatre displaced.
  function behind() {
    const top = 24.1, F = frame([-X1, REAR], [X1, REAR], 0, [0, 15]), c = (x) => X1 + x, xs = Array.from({ length: 14 }, (_, i) => -39 + i * 6);
    const doors = [-6, 0, 6].map((x) => ({ u0: c(x) - 1.2, u1: c(x) + 1.2, v0: 0.3, v1: 4.6 })), row = (v0, v1, r) => xs.map((x) => ({ u0: c(x) - 0.8, u1: c(x) + 0.8, v0, v1, rise: r }));
    for (const [a, b, ops, buf] of [[0, 9.6, doors, B.door], [9.6, 16.8, row(11.4, 13.4, 0.8), B.void], [16.8, top, row(18.6, 20.4, 0.8), B.void]]) { panel(T, F, 0, 2 * X1, a, b, ops); for (const o of ops) { reveal(T, F, o, 0, -0.5); q(buf, F, [o.u0, o.v0, -0.5], [o.u1, o.v0, -0.5], [o.u1, o.v1 + (o.rise ?? 0), -0.5], [o.u0, o.v1 + (o.rise ?? 0), -0.5]); } fbox(T, F, 0, 2 * X1, b - 0.5, b, 0, 0.3); }
    for (const s of both) { const S = frame([s * X1, BACK], [s * X1, REAR], 0, [0, 15]); panel(T, S, 0, REAR - BACK, 0, top, []); fbox(T, S, 0, REAR - BACK, top - 0.5, top, 0, 0.3); }
    ctx.solid(-X1, X1, BACK, REAR, top); gable(B.roof, T, -X1, X1, top, BACK, REAR, { rise: 2.9, alongX: true });
    for (let i = 0; i <= 15; i++) { const u = (i / 15) * 2 * X1; fbox(T, F, Math.max(0, u - 0.45), Math.min(2 * X1, u + 0.45), 0, 9.1, 0, 0.22); }
    box(T, -13.5, 13.5, 0, 0.3, REAR, REAR + 5); ctx.solid(-13.5, 13.5, REAR, REAR + 5, 0.3);
    for (let i = 0; i < 6; i++) ctx.column(-12.5 + i * 5, 0.3, REAR + 4.2, 7.4, 0.85, 0, true);
    box(B.fine, -13.3, 13.3, 7.7, 8.7, REAR + 3.7, REAR + 4.7, { bottom: true }); for (const s of both) box(B.fine, ...(s > 0 ? [12.3, 13.3] : [-13.3, -12.3]), 7.7, 8.7, REAR, REAR + 3.7, { bottom: true });
    B.coffer.quad([-12.6, 8.2, REAR], [12.6, 8.2, REAR], [12.6, 8.2, REAR + 3.8], [-12.6, 8.2, REAR + 3.8]); B.roof.quad([-13.8, 8.7, REAR + 5.2], [13.8, 8.7, REAR + 5.2], [13.8, 9.5, REAR], [-13.8, 9.5, REAR]);
    const n = 22, P = (k) => [X0 * Math.cos((Math.PI * k) / n), REAR + 4 + 13 * Math.sin((Math.PI * k) / n)];
    for (let k = 0; k < n; k++) { const E = frame(P(k), P(k + 1), 0, [0, REAR]); q(B.brick, E, [0, 0, 0], [E.L, 0, 0], [E.L, 4.6, 0], [0, 4.6, 0]); q(B.stucco, { ...E, back: !E.back }, [0, 0, -0.8], [E.L, 0, -0.8], [E.L, 4.6, -0.8], [0, 4.6, -0.8]); fbox(T, E, 0, E.L, 4.6, 4.85, -0.95, 0.15); fbox(B.fine, E, 0, 0.7, 0, 4.6, -1, -0.8); ctx.solidFrame(E, 0, E.L, -0.8, 0, 4.85); }
    for (const s of both) {
      ctx.push(s * 21, REAR + 8.2, Math.PI);
      box(T, -3, 3, 0, 0.9, -3.6, 3); for (let k = 0; k < 3; k++) box(T, -2.2, 2.2, 0, 0.9 - 0.3 * k, 3 + k * 0.35, 3.35 + k * 0.35);
      ctx.solid(-3, 3, -3.6, 3, 0.9); ctx.solid(-2.2, 2.2, 3, 3.35, 0.9); ctx.solid(-2.2, 2.2, 3.35, 3.7, 0.6); ctx.solid(-2.2, 2.2, 3.7, 4.05, 0.3);
      box(B.fine, -2.5, 2.5, 0.9, 5.3, -3.3, 0.8); box(B.door, -0.75, 0.75, 0.9, 3.8, 0.8, 0.86); ctx.solid(-2.5, 2.5, -3.3, 0.8, 5.3);
      for (const x of [-2.4, -0.95, 0.95, 2.4]) ctx.column(x, 0.9, 2.5, 4.4, 0.48, 0, true);
      box(B.fine, -2.8, 2.8, 5.3, 5.95, -3.4, 2.8, { bottom: true }); gable(B.roof, B.fine, -2.8, 2.8, 5.95, -3.4, 2.8, { rise: 1.2, over: 0.3 });
      ctx.pop();
    }
  }

  // What the walker stands on, found from the distance and angle round the middle of the half circle.
  function footing() {
    const polar = (x, z) => { const r = Math.hypot(x, z); if (z >= 0 || r < R0 || r > R) return null; const f = Math.atan2(z, x) + 2 * Math.PI; return [r, f, Math.min(N - 1, Math.floor((f - Math.PI) / D))]; };
    const hollow = (r, f, i) => { if (Math.abs(f - phi(i + 0.5)) > HALF) return null; if (PASS.includes(i)) return r > W1 ? ramp(r) : null; return r > (i === ROOM ? 47 : i % 2 ? 53.5 : 99) ? 0.06 : null; };
    const near = (l, r, f, w) => l.some((b) => Math.abs(f - phi(b + 0.5)) * r < w);
    const seat = (r, f, i, x, z) => {
      let y = level(r);
      if (z > -0.28 && Math.abs(x) < RG && (Math.abs(x) < 29.3 || Math.abs(x) > 31.4)) return y + 0.9;
      for (const w of WALLS) if (r < w[0] && r > w[0] - 0.9 && near(UP, r, f, 0.7)) return y + (r > w[0] - 0.45 ? 0.8 : 0.4);
      if (r > 22.1 && r < 22.3 && ![...PASS, ROOM].includes(i)) return y + 1.3;
      if (r > W1 && r < OUT + 0.24 && PASS.includes(i) && Math.abs(f - phi(i + 0.5)) * r < HALF * r + 0.28) return y + 0.85; // parapet of a way up
      return y;
    };
    const on = (fn, thick) => ctx.custom(R + 1, (x, z) => { const p = polar(x, z); return p ? fn(...p, x, z) : -Infinity; }, thick);
    on((r, f, i, x, z) => (r > RI ? -Infinity : hollow(r, f, i) ?? seat(r, f, i, x, z)));
    on((r, f, i, x, z) => (r <= RI && r >= OUT && hollow(r, f, i) !== null ? seat(r, f, i, x, z) : -Infinity), 0.4);
    on((r) => (r > RI ? Y2 : -Infinity), 0.5); on((r) => (r > RI ? Y1 : -Infinity), 0.4); on((r) => (r > R - 1.6 ? H : -Infinity), H - Y2);
  }
}
