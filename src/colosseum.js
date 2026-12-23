import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable, limb, statue, sweepRibs } from './geobuf.js';
import { victory } from './curia.js';
import { frame, fbox, q } from './facade.js';

// The dress of the Colosseum's outer wall: half-columns in a different order on each storey, the
// attic's pilasters, windows, gilded shields and mast brackets, the entrance numbers, and the
// marble porches at the ends of the two axes.

const V = (a, b) => new THREE.Vector2(a, b);
const bare = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('normal'); n.deleteAttribute('uv'); return n; };

// A smooth column of the given order, `n` diameters tall, made one diameter wide and one unit high.
// The front faces +z.
export function orderColumn(order, n) {
  const plain = order === 'doric'; if (plain) order = 'tuscan'; // the Roman Doric is a Tuscan column without a base
  const parts = [], add = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); parts.push(bare(g)); };
  const ch = { tuscan: 0.5, ionic: 0.55, corinthian: 1.15 }[order], y0 = n - ch;
  const foot = plain ? [V(0.5, 0)] : order === 'tuscan' ? [V(0.62, 0.16), V(0.67, 0.22), V(0.67, 0.3), V(0.62, 0.36), V(0.54, 0.38), V(0.5, 0.46)]
    : [V(0.62, 0.16), V(0.67, 0.2), V(0.67, 0.27), V(0.61, 0.31), V(0.55, 0.35), V(0.55, 0.4), V(0.59, 0.42), V(0.59, 0.48), V(0.54, 0.51), V(0.5, 0.58)];
  if (!plain) add(new THREE.BoxGeometry(1.36, 0.16, 1.36), 0, 0.08, 0);
  add(new THREE.LatheGeometry([...foot, V(0.495, n * 0.35), V(0.47, n * 0.65), V(0.43, y0 - 0.14), V(0.48, y0 - 0.12), V(0.48, y0 - 0.05), V(0.43, y0 - 0.03), V(0.43, y0 + 0.14)], 16));
  if (order === 'tuscan') {
    add(new THREE.LatheGeometry([V(0.43, y0 + 0.14), V(0.47, y0 + 0.15), V(0.47, y0 + 0.19), V(0.5, y0 + 0.2), V(0.6, y0 + 0.29), V(0.62, y0 + 0.33)], 16));
    add(new THREE.BoxGeometry(1.3, 0.17, 1.3), 0, n - 0.085, 0);
  } else if (order === 'ionic') {
    add(new THREE.LatheGeometry([V(0.43, y0 + 0.1), V(0.56, y0 + 0.24), V(0.56, y0 + 0.3)], 16));
    add(new THREE.BoxGeometry(1.1, 0.16, 1.0), 0, y0 + 0.36, 0);
    for (const s of [-1, 1]) for (const [r, l] of [[0.24, 1.04], [0.15, 1.1], [0.06, 1.16]]) { const g = new THREE.CylinderGeometry(r, r, l, 14); g.rotateX(Math.PI / 2); add(g, s * 0.52, y0 + 0.22, 0); }
    add(new THREE.BoxGeometry(1.24, 0.11, 1.12), 0, n - 0.055, 0);
  } else {
    add(new THREE.LatheGeometry([V(0.43, y0), V(0.44, y0 + 0.6), V(0.55, y0 + 0.95), V(0.6, y0 + 1)], 14));
    const tris = [], line = [[0.02, 0], [0.05, 0.45], [0.13, 0.86], [0.25, 1], [0.27, 0.86]], wid = [0.9, 1, 0.8, 0.5, 0.15];
    const leaf = (an, h, hw) => {
      const c = Math.sin(an), s = Math.cos(an), P = (k, e) => { const r = 0.44 + line[k][0] * (0.5 + h * 0.7) + (e ? 0 : 0.035), t = e * hw * wid[k]; return [r * c + t * s, y0 + line[k][1] * h, r * s - t * c]; };
      for (let k = 0; k < 4; k++) for (const e of [-1, 0]) { const a = P(k, e), b = P(k, e + 1), d = P(k + 1, e + 1), f = P(k + 1, e); tris.push(...a, ...b, ...d, ...a, ...d, ...f); }
    };
    for (let i = 0; i < 8; i++) { leaf((i * Math.PI) / 4, 0.42, 0.17); leaf(((i + 0.5) * Math.PI) / 4, 0.74, 0.16); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); parts.push(g);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const v = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 8); v.rotateX(Math.PI / 2); v.rotateY((x * z * Math.PI) / -4); add(v, x * 0.53, y0 + 0.88, z * 0.53); }
    add(new THREE.BoxGeometry(1.28, 0.15, 1.28), 0, n - 0.075, 0);
  }
  const g = toCreasedNormals(mergeGeometries(parts), 0.7); g.scale(1, 1 / n, 1); return g;
}

const STROKES = { // each letter as straight strokes in a box one unit high: [x0, y0, x1, y1], then its width
  I: [[[0, 0, 0, 1]], 0.2], V: [[[0, 1, 0.3, 0], [0.6, 1, 0.3, 0]], 0.72], X: [[[0, 0, 0.6, 1], [0, 1, 0.6, 0]], 0.72], L: [[[0, 1, 0, 0], [0, 0, 0.45, 0]], 0.6],
};
// as the Romans cut them here: always added up, never subtracted (XXXVIIII, LIIII)
const roman = (n) => { let s = ''; for (const [v, c] of [[50, 'L'], [10, 'X'], [5, 'V'], [1, 'I']]) while (n >= v) { s += c; n -= v; } return s; };
function numeral(buf, F, mid, v, size, n) {
  const a = F.P(0, 0, 0), b = F.P(1, 0, 0), c = F.P(0, 0, 1), flip = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0 ? 1 : -1; // so it reads left to right
  const text = [...roman(n)], width = text.reduce((w, t) => w + STROKES[t][1] + 0.1, -0.1) * size, hw = 0.055 * size, w = 0.025;
  let x = -width / 2;
  for (const t of text) {
    for (const [x0, y0, x1, y1] of STROKES[t][0]) {
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ox = (-dy / l) * hw, oy = (dx / l) * hw;
      const P = (px, py, s) => [mid + flip * (x + px * size + s * ox), v + py * size + s * oy, w];
      q(buf, F, P(x0, y0, -1), P(x0, y0, 1), P(x1, y1, 1), P(x1, y1, -1));
    }
    x += (STROKES[t][1] + 0.1) * size;
  }
}

export const ATTIC = { sill: 3.1, wh: 2.1, ww: 1.5, bracket: 7.1 }; // heights above the attic's floor
export const PEDESTAL = 1.75; // under the upper two storeys of half-columns

export function dressColosseum(ctx, o) {
  const { a1, b1, h, bays, D, storeys, arcH, eh, co, crown, quadriga } = o, B = ctx.bufs, T = B.travertine;
  const at = (phi) => { const c = Math.cos(phi), s = Math.sin(phi), l = Math.hypot(c / a1, s / b1); return { x: a1 * c, z: b1 * s, nx: c / a1 / l, nz: s / b1 / l }; };
  const m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const ring = (geom, mat, spots, scale, colour) => { // one instanced mesh for everything alike
    const mesh = new THREE.InstancedMesh(geom, mat, spots.length), tint = colour && new THREE.Color(colour);
    spots.forEach(({ x, y, z, nx, nz }, i) => { const p = ctx.toWorld(x, y, z); rot.setFromAxisAngle(up, ctx.rot + Math.atan2(nx, nz)); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...p), rot, scale)); if (tint) mesh.setColorAt(i, tint); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  };
  const piers = Array.from({ length: bays }, (_, i) => at((i - 0.5) * D));
  ['tuscan', 'ionic', 'corinthian'].forEach((order, st) => {
    const ped = st ? PEDESTAL : 0, y = st * arcH + ped, H = arcH - eh - ped, n = [9, 8.4, 8.7][st], dia = H / n;
    ring(orderColumn(order, n), ctx.M.columnFine, piers.map((p) => ({ ...p, x: p.x + p.nx * co, z: p.z + p.nz * co, y })), new THREE.Vector3(dia, H, dia), '#cab596');
    for (const p of piers) {
      ctx.push(p.x, p.z, Math.atan2(p.nx, p.nz));
      if (st) { box(T, -0.72, 0.72, y - ped, y, -0.2, 0.8); box(T, -0.8, 0.8, y - ped, y - ped + 0.3, -0.2, 0.9); box(T, -0.82, 0.82, y - 0.2, y, -0.2, 0.92, { bottom: true }); }
      else ctx.solid(-0.65, 0.65, -0.55, 0.75, H);
      ctx.pop();
    }
  });

  const y0 = storeys * arcH, ah = h - y0, shields = [];
  for (let i = 0; i < bays; i++) {
    const a = piers[i], b = piers[(i + 1) % bays], F = frame([a.x, a.z], [b.x, b.z], y0, [0, 0]), L = F.L, m0 = L / 2, top = ah - 4;
    // attic: a plinth, a pilaster with base and leafy capital, a moulding under the brackets, three brackets and masts
    fbox(T, F, 0, L, 0, 1.3, 0, 0.12); fbox(T, F, 0, L, 1.3, 1.5, 0, 0.24);
    for (const s of [0, 1]) { // each bay carries half of the pilaster at either end
      const u = (e, w) => (s ? [L - w, L] : [0, w]), slab = (w, v0, v1, d) => fbox(T, F, ...u(0, w), v0, v1, 0, d);
      slab(0.74, 0, 1.5, 0.5); slab(0.72, 1.5, 1.72, 0.52); slab(0.65, 1.72, 1.9, 0.46); slab(0.55, 1.9, top - 1.5, 0.38);
      slab(0.6, top - 1.62, top - 1.5, 0.43); slab(0.55, top - 1.5, top - 0.2, 0.4); slab(0.74, top - 0.2, top, 0.62);
      for (const [v0, l, ks] of [[top - 1.48, 0.55, [0.12, 0.42]], [top - 1.1, 0.75, [0.27, 0.56]]]) for (const k of ks) { // leaves, curling forward
        const c = s ? L - k : k; q(T, F, [c - 0.13, v0, 0.42], [c + 0.13, v0, 0.42], [c + 0.12, v0 + l * 0.8, 0.5], [c - 0.12, v0 + l * 0.8, 0.5]); q(T, F, [c - 0.12, v0 + l * 0.8, 0.5], [c + 0.12, v0 + l * 0.8, 0.5], [c + 0.07, v0 + l, 0.66], [c - 0.07, v0 + l, 0.66]);
      }
    }
    for (const t of [1 / 5, 1 / 2, 4 / 5]) {
      const u = L * t, v = ATTIC.bracket;
      fbox(T, F, u - 0.2, u + 0.2, v - 0.75, v - 0.35, 0, 0.45); fbox(T, F, u - 0.28, u + 0.28, v - 0.35, v, 0, 0.88);
      fbox(B.wood, F, u - 0.13, u + 0.13, v, ah + 5, 0.46, 0.72); fbox(B.bronze, F, u - 0.15, u + 0.15, ah + 4.75, ah + 5.05, 0.44, 0.74);
    }
    if (i % 2) { const { sill: s0, wh, ww } = ATTIC, r = ww / 2; for (const s of [-1, 1]) fbox(T, F, m0 + s * (r + 0.13) - 0.13, m0 + s * (r + 0.13) + 0.13, s0, s0 + wh + 0.26, 0, 0.12); fbox(T, F, m0 - r, m0 + r, s0 + wh, s0 + wh + 0.26, 0, 0.12); }
    else { const p = F.P(m0, ATTIC.sill + ATTIC.wh / 2, 0), n = F.P(m0, 0, 1); shields.push({ x: p[0], y: p[1], z: p[2], nx: n[0] - p[0], nz: n[2] - p[2] }); }
    // entrance numbers, 76 of them: the four doors on the axes had none
    const k = (i - (3 * bays) / 4 + bays) % bays;
    if (k % (bays / 4)) { const F0 = frame([a.x, a.z], [b.x, b.z], 0, [0, 0]); numeral(B.awningRed, F0, m0, (arcH - eh) * crown + 0.68, 0.62, k - Math.floor(k / (bays / 4))); }
    // the senators' twelve arches are framed in white marble, with a gilded line round the arch
    if (i % 5 === 0 && i % 20) {
      const F0 = frame([a.x, a.z], [b.x, b.z], 0, [0, 0]), r = Math.min(L * 0.28, (L - 1.6) / 2), hs = (arcH - eh) * crown - r, W = B.fine, n = 18; // the opening, as bay() cuts it
      const pt = (rr, k, w) => { const t = Math.PI * (1 - k / n); return [m0 + rr * Math.cos(t), hs + rr * Math.sin(t), w]; };
      for (const [buf, r0, r1, w] of [[W, r - 0.03, r + 0.34, 0.13], [W, r + 0.34, r + 0.54, 0.21], [B.gold, r + 0.27, r + 0.33, 0.16]]) for (let k = 0; k < n; k++) {
        q(buf, F0, pt(r0, k, w), pt(r0, k + 1, w), pt(r1, k + 1, w), pt(r1, k, w));
        for (const e of [r0, r1]) q(buf, F0, pt(e, k, 0), pt(e, k + 1, 0), pt(e, k + 1, w), pt(e, k, w), 't');
      }
      for (let k = 0; k < n; k++) q(W, F0, pt(r - 0.03, k, 0), pt(r - 0.03, k + 1, 0), pt(r - 0.03, k + 1, -1.1), pt(r - 0.03, k, -1.1), 't');
      for (const e of [-1, 1]) {
        const box2 = (r0, r1, v0, v1, w0, w1) => fbox(W, F0, m0 + (e > 0 ? r0 : -r1), m0 + (e > 0 ? r1 : -r0), v0, v1, w0, w1);
        box2(r - 0.03, r + 0.42, 0, 0.45, -1.1, 0.24); box2(r - 0.03, r + 0.34, 0.45, hs - 0.5, -1.1, 0.13); box2(r - 0.06, r + 0.54, hs - 0.5, hs - 0.18, -1.1, 0.2); box2(r - 0.1, r + 0.6, hs - 0.18, hs, -1.1, 0.3);
      }
    }
  }
  const disc = new THREE.LatheGeometry([[0, 0.34], [0.2, 0.31], [0.24, 0.2], [0.6, 0.17], [0.98, 0.07], [1.02, 0.13], [1.18, 0.12], [1.22, 0]].map(([r, y]) => V(r, y)), 28); disc.rotateX(Math.PI / 2);
  ring(disc, ctx.M.gold, shields, new THREE.Vector3(1, 1, 1));

  // porches at the four doors on the axes; the emperor's, to the north, carries a gilded four-horse chariot
  for (let g = 0; g < 4; g++) {
    const p = at((g * Math.PI) / 2), H = 9.2, w = 3.3, out = 3.6;
    ctx.push(p.x, p.z, Math.atan2(p.nx, p.nz));
    for (const s of [-1, 1]) {
      box(B.fine, s * w - 0.75, s * w + 0.75, 0, 0.9, out - 0.75, out + 0.75); ctx.column(s * w, 0.9, out, H - 0.9, 0.92, 0, true);
      box(B.fine, s * w - 0.45, s * w + 0.45, 0, H, -0.3, 0.75);
    }
    const X = w + 0.6, Z = out + 0.6;
    for (const [e, y, t] of [[0, H, 0.5], [0.07, H + 0.5, 0.6], [0.3, H + 1.1, 0.18], [0.5, H + 1.28, 0.26]]) box(B.fine, -X - e, X + e, y, y + t, -0.1, Z + e, { bottom: true });
    if (g === 1) { box(B.fine, -X + 0.1, X - 0.1, H + 1.54, H + 2.3, 0.1, Z - 0.1); quadriga({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, H + 2.3, 1.9, 1.05, 'imperator'); } else gable(B.roof, B.fine, -X, X, H + 1.54, 0, Z, { rise: 1.4, over: 0.5 });
    ctx.pop();
  }
}

// The senators' places round the arena: five broad, low steps. `ends` is where each stops, as a part of
// the way from the arena to the outer wall; heights and gaps in metres. `box` is the floor of a box of
// honour above the podium and `half` its half width, `wall` the height of the wall behind, `gap` half an opening in it,
// `seat` the room each senator has: five steps for some 600 of them, after Beste and Rea (2022).
export const SENATE = { ends: [0.0245, 0.0438, 0.0631, 0.0824, 0.107], rise: 0.22, seat: 1.33, box: 1.2, half: 5.25, wall: 1.4, gap: 0.75 };

// A low wooden seat (subsellium) on turned legs, facing +z, and the cushion that goes on it.
export function chair() {
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 6).toNonIndexed();
  const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), parts = [slab(0.62, 0.05, 0.42, 0, 0.415, 0)];
  for (const x of [-0.26, 0.26]) {
    for (const z of [-0.16, 0.16]) parts.push(lathe([[0.022, 0], [0.03, 0.05], [0.018, 0.1], [0.036, 0.22], [0.02, 0.3], [0.032, 0.39]]).translate(x, 0, z));
    parts.push(slab(0.03, 0.035, 0.32, x, 0.12, 0));
  }
  return [mergeGeometries(parts), toCreasedNormals(new THREE.CylinderGeometry(0.5, 0.5, 1, 4, 1).rotateY(Math.PI / 4).scale(0.8, 0.075, 0.54).translate(0, 0.478, 0), 0.6)];
}

export function senatorsSeats(ctx, { a0, b0, da, db, D, bays, podium, clear }) {
  const g = { a0, b0, da, db, D, s0: SENATE.ends[SENATE.ends.length - 1] };
  const B = ctx.bufs, { ends, rise, wall, gap } = SENATE, last = ends.length - 1, spots = [];
  const at = (phi, s, back = 0) => { // `back` metres towards the arena from s, square to the edge of the step
    const a = a0 + s * da, b = b0 + s * db, c = Math.cos(phi), n = Math.sin(phi), l = Math.hypot(c / a, n / b), nx = c / a / l, nz = n / b / l;
    return { x: a * c - nx * back, z: b * n - nz * back, nx, nz, ds: Math.hypot(a * n, b * c) };
  };
  const aisle = (phi, ds) => { const u = phi / D - 2.5; return Math.abs(u - 5 * Math.round(u / 5)) * D * ds; };
  ends.forEach((s, r) => {
    for (let phi = 0; phi < Math.PI * 2;) {
      const p = at(phi, s, 0.34 + (r === last ? 0.35 : 0));
      if (Math.abs(p.x) > clear && aisle(phi, p.ds) > gap + 0.45 && Math.abs(wayAt(phi, g)) * WAY.w > WAY.w + 0.35) spots.push({ ...p, y: podium + r * rise });
      phi += SENATE.seat / p.ds;
    }
  });
  // three more on either side of each box of honour: in the emperor's, for the Vestal Virgins
  for (const e of [-1, 1]) for (const w of [-1, 1]) for (const u of [2.75, 3.5, 4.25]) spots.push({ x: w * u, y: podium + SENATE.box, z: e * (b0 + 1.7), nx: 0, nz: e });
  const m = new THREE.Matrix4(), rot = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const [seat, cushion] = chair();
  for (const [geom, mat, list] of [[seat, ctx.M.wood, spots], [cushion, ctx.M.awningRed, spots.filter((_, i) => (i * 7) % 5 < 4)]]) {
    const mesh = new THREE.InstancedMesh(geom, mat, list.length);
    list.forEach(({ x, y, z, nx, nz }, i) => { const j = Math.round(x * 97 + z * 31) % 7; mesh.setMatrixAt(i, m.compose(new THREE.Vector3(...ctx.toWorld(x, y, z)), rot.setFromAxisAngle(up, ctx.rot + Math.atan2(-nx, -nz) + j * 0.012), one)); });
    mesh.receiveShadow = true; mesh.computeBoundingSphere(); ctx.extras.push(mesh);
  }
  // the low marble wall that parts the senators from the rows behind, open at every stairway
  const y = podium + last * rise, n = 12;
  for (let i = 0; i < bays; i += 5) for (let k = 0; k < n; k++) {
    const mid = (i + 5) * D, way = (i + 5) % 20 !== 0, e = gap / at(mid, ends[last]).ds, from = mid - 2.5 * D + e, to = mid + 2.5 * D - e, h = n / 2, w = way ? wayHalf(mid, g) : 0;
    const A = k < h ? from : mid + w, len = (k < h ? mid - w : to) - A, p0 = A + (len * (k % h)) / h, p1 = A + (len * ((k % h) + 1)) / h;
    const c = at((p0 + p1) / 2, ends[last]); if (Math.abs(c.x) < clear - 0.6) continue;
    const slab = (buf, y0, y1, f, b) => { // from f to b metres in front of the first row
      const F = [at(p0, ends[last], f), at(p1, ends[last], f)], K = [at(p0, ends[last], b), at(p1, ends[last], b)], P = (v, h) => [v.x, h, v.z];
      buf.quad(P(F[0], y0), P(F[1], y0), P(F[1], y1), P(F[0], y1)); buf.quad(P(K[1], y0), P(K[0], y0), P(K[0], y1), P(K[1], y1));
      buf.quad(P(F[0], y1), P(F[1], y1), P(K[1], y1), P(K[0], y1)); buf.quad(P(F[0], y0), P(F[1], y0), P(K[1], y0), P(K[0], y0));
      if (k === 0 || (way && k === h)) buf.quad(P(K[0], y0), P(F[0], y0), P(F[0], y1), P(K[0], y1)); if (k === n - 1 || (way && k === h - 1)) buf.quad(P(F[1], y0), P(K[1], y0), P(K[1], y1), P(F[1], y1));
    };
    slab(B.fine, y, y + 0.16, 0.36, 0); slab(B.fine, y + 0.16, y + wall - 0.12, 0.28, 0.04); slab(B.fine, y + wall - 0.12, y + wall, 0.36, -0.03);
  }
}

// The senators' own ways in: twelve vaulted passages from the ring corridor, midway between the
// stairways, each with a short stair up to a doorway behind their steps. `w` is half the width at the
// door; the walls follow the ribs of the building, so a passage widens outwards. `cut` rows give way to the door.
export const WAY = { w: 0.85, landing: 0.6, tread: 0.3, n: 19, cut: 3 };
// where phi lies across the nearest passage: -1 to 1 is inside it. g: { a0, b0, da, db, s0, D }
export function wayAt(phi, g) {
  const k = Math.round(phi / (5 * g.D)); if (k % 4 === 0) return Infinity;
  const f = k * 5 * g.D; return ((phi - f) * Math.hypot((g.a0 + g.s0 * g.da) * Math.sin(f), (g.b0 + g.s0 * g.db) * Math.cos(f))) / WAY.w;
}
export const wayHalf = (f, g) => WAY.w / Math.hypot((g.a0 + g.s0 * g.da) * Math.sin(f), (g.b0 + g.s0 * g.db) * Math.cos(f));
export function wayStair(d, floor) {
  const j = Math.max(0, Math.ceil((d - WAY.landing) / WAY.tread));
  return j < WAY.n ? floor - (floor * j) / WAY.n : -Infinity;
}

export function senatorsWays(ctx, g) {
  const B = ctx.bufs, { a0, b0, da, db, s0, D, bays, y0, sT, yT, sTop, rows, profile, profY } = g, { landing, tread, n } = WAY, NV = 10, lamps = [], flames = [];
  for (let i = 5; i < bays; i += 5) {
    if (i % 20 === 0) continue;
    const f = i * D, e = wayHalf(f, g), m = (d) => s0 + d / da;
    const P = (u, s, y) => { const p = f + u * e; return [(a0 + s * da) * Math.cos(p), y, (b0 + s * db) * Math.sin(p)]; };
    // a quad turned to face `to`: [across, outwards, up]
    const F = (buf, to, a, b, c, d) => {
      const [p, q, r] = [a, b, c], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, c1 = Math.cos(f), s1 = Math.sin(f);
      nx * (-s1 * to[0] + c1 * to[1]) + ny * to[2] + nz * (c1 * to[0] + s1 * to[1]) >= 0 ? buf.quad(a, b, c, d) : buf.quad(d, c, b, a);
    };
    const block = (buf, u0, u1, sa, sb, ya, yb) => {
      F(buf, [0, -1, 0], P(u0, sa, ya), P(u1, sa, ya), P(u1, sa, yb), P(u0, sa, yb)); F(buf, [0, 1, 0], P(u0, sb, ya), P(u1, sb, ya), P(u1, sb, yb), P(u0, sb, yb));
      F(buf, [-1, 0, 0], P(u0, sa, ya), P(u0, sb, ya), P(u0, sb, yb), P(u0, sa, yb)); F(buf, [1, 0, 0], P(u1, sa, ya), P(u1, sb, ya), P(u1, sb, yb), P(u1, sa, yb));
      F(buf, [0, 0, 1], P(u0, sa, yb), P(u1, sa, yb), P(u1, sb, yb), P(u0, sb, yb)); F(buf, [0, 0, -1], P(u0, sa, ya), P(u1, sa, ya), P(u1, sb, ya), P(u0, sb, ya));
    };
    const ribs = [-1, 1].map((u) => { const c = Math.cos(f + u * e), s = Math.sin(f + u * e); return { x0: a0 * c, z0: b0 * s, x1: (a0 + da) * c, z1: (b0 + db) * s }; });
    // the senators' steps in front of the door, the stair down behind it, and the rows that go on above
    sweepRibs(B.marbleSeats, ribs, [...profile.filter(([s, y]) => s <= s0 && y <= y0), [m(landing), y0]]);
    const steps = [[m(landing), y0]];
    for (let j = 1; j < n; j++) { const y = y0 - (y0 * j) / n; steps.push([m(landing + (j - 1) * tread), y], [m(landing + j * tread), y]); }
    const sF = m(landing + (n - 1) * tread); steps.push([sF, 0.02]);
    sweepRibs(B.tread, ribs, steps); sweepRibs(B.paving, ribs, [[sF, 0.02], [sTop, 0.02]]);
    sweepRibs(B.marbleSeats, ribs, profile.slice(profile.findIndex(([s, y]) => s === sT && y === yT)));
    // walls: a dado of coloured marble under white, up to the spring of a stucco vault that climbs with the stair
    const sB = m(landing + (n + 1) * tread), climb = (s) => Math.max(0, Math.min(1, (sB - s) / (sB - sT)));
    const spring = (s) => 2.3 + climb(s) * (yT - 1.0 - 2.3), crown = (s) => 3.25 + climb(s) * (yT - 0.5 - 3.25);
    const foot = (s) => Math.max(0.02, wayStair((s - s0) * da, y0)), arch = (s, k) => [Math.cos(Math.PI * (1 - k / NV)) * 0.975, spring(s) + (crown(s) - spring(s)) * Math.sin((Math.PI * k) / NV)];
    const line = (s) => { const t = Math.max(0, Math.min(1, (sB - s) / (sB - m(landing)))); return t * y0; }; // the slope the dado follows
    const NB = Math.round(((sTop - sB) * da) / 3.4), hb = 0.17 / da, bandAt = (b) => sB + hb + ((sTop - sB - 2 * hb) * b) / NB;
    const hn = 0.5 / da, niches = [2, 4, 6].map((b) => bandAt(b + 0.5)); // statues in pairs, facing each other between two bands
    const PANEL = (2 * bandAt(1) - 2 * bandAt(0)) * da / 8; // stucco: six panels across the vault, four from band to band; one repeat is two
    const cuts = [sT, ...[1, 2, 3].map((k) => sT + ((sB - sT) * k) / 4), sB, ...niches.flatMap((n) => [n - hn, n + hn]), sTop];
    for (let c = 0; c < cuts.length - 1; c++) {
      const A = cuts[c], C = cuts[c + 1];
      const niche = niches.some((n) => Math.abs(n - (A + C) / 2) < 1e-6);
      if (niche) for (const u of [-1, 1]) {
        // a round-headed niche with a statue on its sill; `back` is how far the wall behind lies, across the passage
        const w = u * 0.975, half = wayHalf(f, g) * Math.hypot((a0 + A * da) * Math.sin(f), (b0 + A * db) * Math.cos(f)), back = w + (u * 0.62) / half, NA = 8, sill = 0.42, sp = 1.72;
        const top = (k) => [(A + C) / 2 - hn * Math.cos((Math.PI * k) / NA), sp + 0.42 * Math.sin((Math.PI * k) / NA)];
        F(B.inner, [-u, 0, 0], P(w, A, 0), P(w, C, 0), P(w, C, sill), P(w, A, sill)); F(B.giallo, [-u, 0, 0], P(back, A, sill), P(back, C, sill), P(back, C, sp - 0.1), P(back, A, sp - 0.1));
        F(B.tread, [0, 0, 1], P(w, A, sill), P(w, C, sill), P(back, C, sill), P(back, A, sill));
        F(B.inner, [0, 1, 0], P(w, A, sill), P(back, A, sill), P(back, A, sp), P(w, A, sp)); F(B.inner, [0, -1, 0], P(w, C, sill), P(back, C, sill), P(back, C, sp), P(w, C, sp));
        for (let k = 0; k < NA; k++) {
          const [s1, y1] = top(k), [s2, y2] = top(k + 1);
          F(B.inner, [-u, 0, 0], P(w, s1, y1), P(w, s2, y2), P(w, s2, 2.3), P(w, s1, 2.3)); F(B.giallo, [-u, 0, 0], P(back, s1, sp - 0.1), P(back, s2, sp - 0.1), P(back, s2, y2), P(back, s1, y1));
          F(B.inner, [0, Math.cos((Math.PI * (k + 0.5)) / NA), -1], P(w, s1, y1), P(w, s2, y2), P(back, s2, y2), P(back, s1, y1));
        }
        block(B.inner, Math.min(w, w - u * 0.05), Math.max(w, w - u * 0.05), A - 0.1 / da, C + 0.1 / da, sill - 0.12, sill);
        const c = P(w + (u * 0.36) / half, (A + C) / 2, 0), o = P(0, (A + C) / 2, 0), nth = (niches.findIndex((n) => Math.abs(n - (A + C) / 2) < 1e-6) * 2 + (u > 0 ? 1 : 0) + i / 5) % 6, who = ['minerva', 'magistrate', 'hercules', 'woman', 'mercury', 'priest'][nth];
        statue({ ...B, fine: who === 'mercury' ? B.cast : B.inner }, c[0], sill, c[2], who === 'minerva' ? 1.3 : 1.42, Math.atan2(o[0] - c[0], o[2] - c[2]), who);
      } else for (const u of [-1, 1]) {
        const w = u * 0.975, v = u * 0.955, strip = (buf, x, lo, hi) => F(buf, [-u, 0, 0], P(x, A, line(A) + lo), P(x, C, line(C) + lo), P(x, C, line(C) + hi), P(x, A, line(A) + hi));
        F(B.inner, [-u, 0, 0], P(w, A, 0), P(w, C, 0), P(w, C, spring(C)), P(w, A, spring(A)));
        strip(B.giallo, v, 0.22, 1.0); strip(B.inner, v - u * 0.01, -0.4, 0.22); strip(B.inner, v - u * 0.02, 1.0, 1.12);
      }
      for (let k = 0; k < NV; k++) { const [ua, ya] = arch(A, k), [ub, yb] = arch(A, k + 1), [uc, yc] = arch(C, k + 1), [ud, yd] = arch(C, k); const m1 = (s) => ((s - bandAt(0)) * da) / PANEL, tk = (j) => (j * 6) / NV / 2;
        const a = [P(ua, A, ya), P(ub, A, yb), P(uc, C, yc), P(ud, C, yd)], t = [[tk(k), m1(A)], [tk(k + 1), m1(A)], [tk(k + 1), m1(C)], [tk(k), m1(C)]];
        const down = (a[1][2] - a[0][2]) * (a[3][0] - a[0][0]) - (a[1][0] - a[0][0]) * (a[3][2] - a[0][2]) < 0; // the vault is seen from below
        B.relief.quadUV(...(down ? a : [a[3], a[2], a[1], a[0]]), ...(down ? t : [t[3], t[2], t[1], t[0]])); }
    }
    // stucco: a raised band across the vault every few metres, and a moulding along its spring
    for (let b = 0; b <= NB; b++) {
      const s = bandAt(b), lower = (k) => { const a = Math.PI * (1 - k / NV); return [Math.cos(a) * 0.955, 2.3 + Math.sin(a) * 0.922]; };
      for (let k = 0; k < NV; k++) {
        const [ua, ya] = lower(k), [ub, yb] = lower(k + 1);
        const w = 0.075 / da; F(B.inner, [-(ua + ub) / 2, 0, -0.6], P(ua, s - w, ya), P(ub, s - w, yb), P(ub, s + w, yb), P(ua, s + w, ya));
      }
    }
    // bronze oil lamps with two wicks, hung on chains between the bands
    for (const b of [1, 4, 7]) {
      const [x, , z] = P(0, bandAt(b + 0.5), 0), y = 2.42, turn = Math.atan2(Math.cos(f), Math.sin(f));
      ctx.push(x, z, turn);
      const hang = (geom, list) => { geom.applyMatrix4(ctx.matrix); list.push(geom); };
      hang(new THREE.LatheGeometry([[0.001, -0.1], [0.05, -0.08], [0.14, -0.02], [0.17, 0.04], [0.15, 0.07], [0.04, 0.09], [0.001, 0.12]].map(([a, h]) => new THREE.Vector2(a, y + h)), 14), lamps);
      for (const e2 of [-1, 1]) {
        limb(B.bronze, [0, y + 0.03, e2 * 0.12], [0, y + 0.06, e2 * 0.29], 0.035); limb(B.bronze, [e2 * 0.13, y + 0.06, 0], [0, y + 0.42, 0], 0.008); limb(B.bronze, [0, y + 0.06, e2 * 0.13], [0, y + 0.42, 0], 0.008);
        for (const [r1, h1] of [[0.028, 0.15], [0.015, 0.1]]) hang(new THREE.LatheGeometry([[r1 * 0.7, 0], [r1, h1 * 0.25], [r1 * 0.6, h1 * 0.6], [0, h1]].map(([a, h]) => new THREE.Vector2(a, y + 0.08 + h)), 8).translate(0, 0, e2 * 0.29), flames);
      }
      limb(B.bronze, [0, y + 0.42, 0], [0, 3.24, 0], 0.01);
      ctx.pop(); ctx.fires.push([...ctx.toWorld(x, y + 0.12, z), 5]);
    }
    for (const u of [-1, 1]) block(B.inner, Math.min(u, u * 0.915), Math.max(u, u * 0.915), sB, sTop, 2.16, 2.3);
    // the open well in front of the door: marble sides with a parapet that steps up with the rows
    const t = 0.24 / WAY.w, up = 0.8, first = rows.findIndex(([, y]) => y > y0 + 0.01);
    for (let r = first; r < first + WAY.cut; r++) {
      const A = r === first ? s0 : rows[r - 1][0], C = rows[r][0], y = rows[r][1] + up;
      for (const u of [-1, 1]) { block(B.fine, u < 0 ? -1 - t : 0.975, u < 0 ? -0.975 : 1 + t, A, C, 0, y - 0.1); block(B.fine, u < 0 ? -1 - t - 0.05 : 0.93, u < 0 ? -0.93 : 1 + t + 0.05, A, C, y - 0.1, y); }
    }
    // the front over the doorway, its frame, and a parapet for the row above
    for (let k = 0; k < NV; k++) { const [ua, ya] = arch(sT, k), [ub, yb] = arch(sT, k + 1); F(B.fine, [0, -1, 0], P(ua, sT - 0.0004, ya), P(ub, sT - 0.0004, yb), P(ub, sT - 0.0004, yT), P(ua, sT - 0.0004, yT)); }
    block(B.fine, -1 - t, 1 + t, sT - 0.0004, sT + 0.24 / da, yT, yT + up - 0.1); block(B.fine, -1 - t - 0.05, 1 + t + 0.05, sT - 0.0016, sT + 0.3 / da, yT + up - 0.1, yT + up);
    block(B.fine, -0.975, 0.975, sT - 0.12 / da, sT, yT - 0.28, yT - 0.06);
    // the mouth of the passage in the corridor: marble jambs and an arch
    const o = sTop + 0.12 / da;
    for (const u of [-1, 1]) { block(B.fine, Math.min(u * 0.96, u * 1.16), Math.max(u * 0.96, u * 1.16), sTop, o, 0, 2.18); block(B.fine, Math.min(u * 0.94, u * 1.2), Math.max(u * 0.94, u * 1.2), sTop, o + 0.0012, 2.18, 2.32); }
    const ring = (k, q) => { const a = Math.PI * (1 - k / NV), g2 = q ? 1.16 : 0.96, hh = 3.25 - 2.3; return [Math.cos(a) * g2, 2.3 + Math.sin(a) * (hh + (q ? 0.26 : -0.03))]; };
    for (let k = 0; k < NV; k++) {
      const [a, b, c, d] = [ring(k, 0), ring(k + 1, 0), ring(k + 1, 1), ring(k, 1)];
      F(B.fine, [0, 1, 0], P(a[0], o, a[1]), P(b[0], o, b[1]), P(c[0], o, c[1]), P(d[0], o, d[1]));
      F(B.fine, [-(a[0] + b[0]) / 2, 0, -0.6], P(a[0], sTop, a[1]), P(b[0], sTop, b[1]), P(b[0], o, b[1]), P(a[0], o, a[1]));
      F(B.fine, [(a[0] + b[0]) / 2, 0, 0.6], P(d[0], sTop, d[1]), P(c[0], sTop, c[1]), P(c[0], o, c[1]), P(d[0], o, d[1]));
    }
    // a path of white marble across the corridor, from the senators' arch to their passage
    sweepRibs(B.tread, [-0.55, 0.55].map((u) => { const c = Math.cos(f + u * e), n1 = Math.sin(f + u * e); return { x0: a0 * c, z0: b0 * n1, x1: (a0 + da) * c, z1: (b0 + db) * n1 }; }), [[sTop, 0.03], [1.012, 0.03]]);
  }
  for (const [list, mat, solid] of [[lamps, ctx.M.bronze, true], [flames, ctx.M.lampFlame, false]]) { const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.receiveShadow = solid; ctx.extras.push(mesh); }
}

// The staircase from the tunnel up to a box of honour: its height d metres behind the back of the box.
const STAIR = { landing: 0.5, tread: 0.3, n: 24 };
export function boxStair(d, floor) {
  const j = Math.max(0, Math.ceil((d - STAIR.landing) / STAIR.tread));
  return j < STAIR.n ? floor - (floor * j) / STAIR.n : -Infinity;
}

// A folding chair of office (sella curulis) with crossed, curving legs, facing +z.
function curule(ctx, x, y, z, turn, k = 1) {
  const B = ctx.bufs; ctx.push(x, z, turn);
  for (const v of [-0.2, 0.2]) for (const s of [-1, 1]) {
    const pt = (t) => [s * 0.33 * k * Math.cos(Math.PI * t) * (1 - 0.25 * Math.sin(Math.PI * t)), y + 0.5 * k * t, v * k];
    for (let i = 0; i < 8; i++) limb(B.gold, pt(i / 8), pt((i + 1) / 8), 0.026 * k);
  }
  for (const s of [-1, 1]) { box(B.gold, (s * 0.33 - 0.035) * k, (s * 0.33 + 0.035) * k, y + 0.48 * k, y + 0.55 * k, -0.27 * k, 0.27 * k, { bottom: true }); limb(B.gold, [s * 0.33 * k, y + 0.03, -0.24 * k], [s * 0.33 * k, y + 0.03, 0.24 * k], 0.02 * k); }
  limb(B.gold, [0, y + 0.25 * k, -0.2 * k], [0, y + 0.25 * k, 0.2 * k], 0.03 * k);
  box(B.awningRed, -0.3 * k, 0.3 * k, y + 0.5 * k, y + 0.59 * k, -0.25 * k, 0.25 * k, { bottom: true });
  ctx.pop();
}

// A box of honour on the podium, in a frame with x running outwards from the arena and z along its
// front: R0 is the arena's edge, xC the back of the box, x2 where the rows begin again, y2 their height.
// Size, marble, height above the senators and a staircase of its own follow Beste and Rea (2022), who
// also allow for a canopy; the rest is invention.
export function honourBox(ctx, { R0, xC, x2, podium, y2, imperial }) {
  const B = ctx.bufs, W = SENATE.half, fy = podium + SENATE.box, xf = R0 - 0.5, bar = fy + 0.95, DW = 0.8;
  const stone = imperial ? B.giallo : B.pavon, cloth = imperial ? B.awningRed : B.awning;
  // the platform, with a cornice on brackets at floor level
  box(B.fine, xf, xC, podium, fy, -W, W);
  box(B.fine, xf - 0.1, xf, fy - 0.3, fy - 0.2, -W, W, { bottom: true }); box(B.fine, xf - 0.24, xf, fy - 0.2, fy, -W - 0.06, W + 0.06, { bottom: true });
  for (let i = 0; i <= 16; i++) { const z = -W + 0.2 + (i * (2 * W - 0.4)) / 16; box(B.fine, xf - 0.2, xf, fy - 0.42, fy - 0.2, z - 0.09, z + 0.09, { bottom: true }); }
  B.inner.quad([xf, fy + 0.004, W], [xC, fy + 0.004, W], [xC, fy + 0.004, -W], [xf, fy + 0.004, -W]);
  B.floor.quad([xf + 0.6, fy + 0.012, W - 0.6], [xC - 0.5, fy + 0.012, W - 0.6], [xC - 0.5, fy + 0.012, -W + 0.6], [xf + 0.6, fy + 0.012, -W + 0.6]);
  // parapet: piers with panels of coloured marble between gilded fillets, and a gilded wreath in the middle
  box(B.fine, xf, xf + 0.24, fy, bar, -W, W); box(B.fine, xf - 0.07, xf + 0.31, bar, bar + 0.1, -W - 0.05, W + 0.05, { bottom: true });
  const cuts = [-W, -3.3, -1.3, 1.3, 3.3, W];
  for (let i = 0; i < 5; i++) {
    const a = cuts[i] + 0.22, b = cuts[i + 1] - 0.22;
    box(B.gold, xf - 0.03, xf, fy + 0.14, bar - 0.1, a, b, { bottom: true }); box(stone, xf - 0.045, xf, fy + 0.19, bar - 0.15, a + 0.05, b - 0.05, { bottom: true });
  }
  for (let i = 0; i < 18; i++) { // the wreath: leaves in pairs round a ring
    const a = (i / 18) * Math.PI * 2, P = (t, r, x) => [xf - x, fy + 0.485 + r * Math.sin(t), r * Math.cos(t)];
    limb(B.gold, P(a, 0.22, 0.07), P(a + 0.35, 0.22, 0.07), 0.022);
    for (const r of [0.165, 0.285]) limb(B.gold, P(a, 0.22, 0.08), P(a + 0.3, r, 0.09), 0.02);
  }
  // sides, and a back wall with a doorway from the stairs
  const head = fy + 2.25, wallTop = fy + 1.7, solid = (x0, x1, z0, z1, h) => ctx.solid(x0, x1, z0, z1, h);
  solid(xf, xf + 0.24, -W, W, bar); solid(xf, R0 + 0.7, -W, W, fy); // the parapet, and the floor where the podium curves away behind it
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    box(B.inner, xf, xC + 0.3, podium, bar, ...z(W - 0.24, W)); box(B.inner, xf, xC + 0.3, bar, bar + 0.1, ...z(W - 0.31, W + 0.05), { bottom: true }); solid(xf, xC + 0.3, ...z(W - 0.24, W), bar);
    box(B.inner, xC, xC + 0.3, podium, wallTop, ...z(DW, W)); box(B.inner, xC - 0.07, xC + 0.37, wallTop, wallTop + 0.12, ...z(DW + 0.3, W + 0.05), { bottom: true }); solid(xC, xC + 0.3, ...z(DW, W), wallTop);
    for (const [a, b] of [[1.3, 2.9], [3.1, 4.8]]) { box(B.gold, xC - 0.02, xC, fy + 0.25, wallTop - 0.2, ...z(a, b), { bottom: true }); box(stone, xC - 0.035, xC, fy + 0.3, wallTop - 0.25, ...z(a + 0.05, b - 0.05), { bottom: true }); }
    box(B.inner, xC - 0.1, xC + 0.35, fy, head, ...z(DW, DW + 0.3)); // door jambs
    // walls of the stair head, and a curtain drawn back beside the door
    box(B.inner, xC + 0.3, x2, 0, y2 - 0.38, ...z(1.9, 2.3)); solid(xC + 0.3, x2, ...z(1.9, 2.3), y2);
    box(B.inner, xC, xC + 0.3, wallTop, y2 - 0.38, ...z(DW + 0.3, 2.3));
    const fold = (i, t) => [xC - 0.13 - 0.05 * (i % 2), fy + 0.05 + t * (head - fy - 0.1), s * (DW + 0.32 - (0.07 + 0.42 * Math.abs(t - 0.35) ** 1.3) * (i / 5))];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) cloth.quad(fold(i, j / 8), fold(i + 1, j / 8), fold(i + 1, (j + 1) / 8), fold(i, (j + 1) / 8));
    // statues in the back corners, on marble bases
    const zs = s * 4.3, xs = xC - 0.62;
    box(B.inner, xs - 0.42, xs + 0.42, fy, fy + 0.12, zs - 0.42, zs + 0.42); box(stone, xs - 0.34, xs + 0.34, fy + 0.12, fy + 0.72, zs - 0.34, zs + 0.34); box(B.inner, xs - 0.42, xs + 0.42, fy + 0.72, fy + 0.84, zs - 0.42, zs + 0.42, { bottom: true });
    solid(xs - 0.42, xs + 0.42, zs - 0.42, zs + 0.42, fy + 0.84);
    statue(imperial ? { fine: B.gold, bronze: B.gold, gold: B.gold } : B, xs, fy + 0.84, zs, 1.95, -Math.PI / 2, imperial ? 'general' : 'magistrate');
    if (!imperial) curule(ctx, R0 + 1.7, fy, s * 0.75, -Math.PI / 2);
    else curule(ctx, R0 + 1.7, fy, s * 1.6, -Math.PI / 2); // for the consuls
  }
  box(B.inner, xC - 0.12, xC + 0.35, head, head + 0.22, -DW - 0.34, DW + 0.34, { bottom: true }); box(B.gold, xC - 0.135, xC - 0.12, head + 0.07, head + 0.15, -DW - 0.2, DW + 0.2);
  box(B.inner, xC, xC + 0.3, head + 0.2, y2 - 0.38, -DW - 0.32, DW + 0.32);
  box(B.fine, xC - 0.2, x2 + 0.02, y2 - 0.38, y2, -2.45, 2.45, { bottom: true });
  for (let j = 0; j < STAIR.n; j++) { const a = xC + (j ? STAIR.landing + (j - 1) * STAIR.tread : 0), h = fy - (fy * j) / STAIR.n; box(B.tread, a, xC + STAIR.landing + j * STAIR.tread, 0, h, -2.3, 2.3); }
  // the emperor's chair on a low dais with a red carpet
  if (imperial) {
    box(B.inner, R0 + 1.0, R0 + 2.75, fy, fy + 0.16, -1.05, 1.05); box(B.inner, R0 + 1.3, R0 + 2.75, fy + 0.16, fy + 0.32, -0.85, 0.85);
    box(B.awningRed, R0 + 0.99, R0 + 2.7, fy, fy + 0.17, -0.5, 0.5); box(B.awningRed, R0 + 1.29, R0 + 2.7, fy + 0.17, fy + 0.33, -0.5, 0.5);
    curule(ctx, R0 + 2.1, fy + 0.33, 0, -Math.PI / 2, 1.35); box(B.gold, R0 + 1.42, R0 + 1.68, fy + 0.33, fy + 0.45, -0.28, 0.28);
    solid(R0 + 1.0, R0 + 2.75, -1.05, 1.05, fy + 0.32);
  }
  // canopy: Corinthian columns, a light entablature, and a cloth roof with a scalloped, fringed edge
  const x0 = R0 + 0.12, x1 = xC - 0.35, ch = 3.3, ye = fy + ch, zc = W - 0.35, e = 0.24;
  for (const x of [x0, x1]) for (const z of [-zc, -1.95, 1.95, zc]) ctx.column(x, fy, z, ch, 0.34, imperial ? 8 : 9, true);
  const ring = (buf, y0, y1, o) => {
    for (const x of [x0, x1]) box(buf, x - o, x + o, y0, y1, -zc - o, zc + o, { bottom: true });
    for (const z of [-zc, zc]) box(buf, x0 + o, x1 - o, y0, y1, z - o, z + o, { bottom: true });
  };
  ring(B.inner, ye, ye + 0.2, 0.19); ring(B.gold, ye + 0.2, ye + 0.25, 0.205); ring(B.inner, ye + 0.25, ye + 0.42, 0.18); ring(B.inner, ye + 0.42, ye + 0.52, 0.3);
  const X = [x0 - 0.3 - e, x1 + 0.3 + e], Z = zc + 0.3 + e, xm = (X[0] + X[1]) / 2, rise = 1.15, zr = Z - (X[1] - X[0]) / 2, yb = ye + 0.53, n = 8;
  const at = (side, u, t) => { // a hipped tent, sagging a little between its ridge and its edges
    const y = yb + rise * (0.72 * t + 0.28 * t * t), l = (Z + (zr - Z) * t) * u, w = (xm - X[0]) * (1 - t);
    return side < 2 ? [xm + (side ? w : -w), y, l] : [xm + u * w, y, (side === 2 ? -1 : 1) * (Z + (zr - Z) * t)];
  };
  for (let side = 0; side < 4; side++) {
    const m = side < 2 ? 14 : 8, N = side < 2 ? 21 : 11;
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const u = (a) => -1 + (2 * a) / m; cloth.quad(at(side, u(i), j / n), at(side, u(i + 1), j / n), at(side, u(i + 1), (j + 1) / n), at(side, u(i), (j + 1) / n)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { // the scallops, edged in gold
      const u = (f) => -1 + (2 * (i + f)) / N, dip = (f) => 0.16 + 0.2 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), A = at(side, u(j / 6), 0), C = at(side, u((j + 1) / 6), 0), ha = dip(j / 6), hc = dip((j + 1) / 6);
      cloth.quad([A[0], A[1] - ha, A[2]], [C[0], C[1] - hc, C[2]], C, A);
      B.gold.quad([A[0], A[1] - ha - 0.045, A[2]], [C[0], C[1] - hc - 0.045, C[2]], [C[0], C[1] - hc, C[2]], [A[0], A[1] - ha, A[2]]);
    }
  }
  if (imperial) for (const s of [-1, 1]) { box(B.fine, x0 - 0.25, x0 + 0.25, ye + 0.5, yb + 0.28, s * zc - 0.25, s * zc + 0.25); victory(B, x0, yb + 0.28, s * zc, 1.15, -Math.PI / 2); }
}
