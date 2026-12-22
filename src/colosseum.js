import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, gable } from './geobuf.js';
import { frame, fbox, q } from './facade.js';

// The dress of the Colosseum's outer wall: half-columns in a different order on each storey, the
// attic's pilasters, windows, gilded shields and mast brackets, the entrance numbers, and the
// marble porches at the ends of the two axes.

const V = (a, b) => new THREE.Vector2(a, b);
const bare = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('normal'); n.deleteAttribute('uv'); return n; };

// A smooth column of the given order, `n` diameters tall, made one diameter wide and one unit high.
// The front faces +z.
function orderColumn(order, n) {
  const parts = [], add = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); parts.push(bare(g)); };
  const ch = { tuscan: 0.5, ionic: 0.55, corinthian: 1.15 }[order], y0 = n - ch;
  const foot = order === 'tuscan' ? [V(0.62, 0.16), V(0.67, 0.22), V(0.67, 0.3), V(0.62, 0.36), V(0.54, 0.38), V(0.5, 0.46)]
    : [V(0.62, 0.16), V(0.67, 0.2), V(0.67, 0.27), V(0.61, 0.31), V(0.55, 0.35), V(0.55, 0.4), V(0.59, 0.42), V(0.59, 0.48), V(0.54, 0.51), V(0.5, 0.58)];
  add(new THREE.BoxGeometry(1.36, 0.16, 1.36), 0, 0.08, 0);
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
    if (g === 1) { box(B.fine, -X + 0.1, X - 0.1, H + 1.54, H + 2.3, 0.1, Z - 0.1); quadriga({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, H + 2.3, 1.9, 1.05); } else gable(B.roof, B.fine, -X, X, H + 1.54, 0, Z, { rise: 1.4, over: 0.5 });
    ctx.pop();
  }
}
