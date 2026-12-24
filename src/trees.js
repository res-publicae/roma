import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './util.js';
import { GFX } from './device.js';

// Trees, shrubs and grass. A tree is a trunk with boughs that carry pads of foliage; each pad is a
// cloud of small cards painted with needles or leaves, around a dark core that stops the sky from
// showing straight through. Every kind has a near version and one with fewer, larger cards.

// ---------- geometry ----------

class Cards {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.idx = []; }
  // A square card at p, facing f, turned by `roll`; lit as if its surface faced n.
  add(p, f, n, w, h, roll, shade) {
    const F = new THREE.Vector3(...f).normalize(), U = new THREE.Vector3(0, 1, 0);
    if (Math.abs(F.y) > 0.95) U.set(1, 0, 0);
    const R = new THREE.Vector3().crossVectors(U, F).normalize(); U.crossVectors(F, R);
    const c = Math.cos(roll), s = Math.sin(roll), i = this.pos.length / 3, l = Math.hypot(...n) || 1;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = (a * c - b * s) * w / 2, y = (a * s + b * c) * h / 2;
      this.pos.push(p[0] + R.x * x + U.x * y, p[1] + R.y * x + U.y * y, p[2] + R.z * x + U.z * y);
      this.nrm.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push((a + 1) / 2, (b + 1) / 2); this.col.push(shade, shade, shade);
    }
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  build() { return geometry(this); }
}
function geometry({ pos, nrm, uv, col, idx }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); return g;
}

// A bough: a round tube through `pts`, with a radius at each. Colours are plain bark.
function limb(pts, radii, seg, tint = 1) {
  const o = { pos: [], nrm: [], uv: [], col: [], idx: [] }, t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let v = 0;
  pts.forEach((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)];
    t.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize();
    a.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); b.crossVectors(t, a);
    if (i) v += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]);
    for (let k = 0; k <= seg; k++) {
      const an = (k / seg) * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), n = [a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s];
      o.pos.push(p[0] + n[0] * radii[i], p[1] + n[1] * radii[i], p[2] + n[2] * radii[i]); o.nrm.push(...n);
      o.uv.push((k / seg) * Math.max(1, Math.round(radii[0] * 5)), v / 1.6); o.col.push(tint, tint, tint);
    }
    if (i) for (let k = 0; k < seg; k++) { const e = i * (seg + 1) + k, f = e - seg - 1; o.idx.push(f, e + 1, e, f, f + 1, e + 1); }
  });
  return geometry(o);
}

// The dark heart of a clump of leaves.
function core(p, rx, ry, rz) {
  const g = new THREE.IcosahedronGeometry(1, 0); g.scale(rx, ry, rz); g.translate(...p);
  const n = g.getAttribute('position').count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = 0.2; c[i * 3 + 1] = 0.27; c[i * 3 + 2] = 0.12; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex([...Array(n).keys()]); return g;
}

// Cards scattered over an ellipsoid pad; `eye` is the point the whole crown is shaded from.
function pad(cards, r, p, rx, ry, count, size, eye, y0, y1, under = 0.35) {
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1, a = r() * 6.283, up = u < -under ? -u * 0.6 : u, low = up < 0, k = Math.sqrt(1 - up * up), d = 0.72 + r() * 0.36;
    const n = [k * Math.cos(a), up, k * Math.sin(a)], q = [p[0] + n[0] * rx * d, p[1] + n[1] * ry * d, p[2] + n[2] * rx * d];
    const o = [q[0] - eye[0] + n[0] * 1.2, (q[1] - eye[1]) * 0.8 + n[1] * 1.6 + 0.5, q[2] - eye[2] + n[2] * 1.2];
    const t = Math.max(0, Math.min(1, (q[1] - y0) / (y1 - y0))), s = size * (0.8 + r() * 0.45);
    cards.add(q, [n[0] + (r() - 0.5) * 0.9, n[1] * 0.8 + (r() - 0.3) * 0.7, n[2] + (r() - 0.5) * 0.9], o, s, s, r() * 6.283, (0.5 + 0.55 * t) * (low ? 0.8 : 1) * (0.85 + r() * 0.3));
  }
}

// Crown pads on boughs. kind: how high, how wide, how flat. Returns near and far versions.
function branching(seed, o) {
  const r = mulberry32(seed), near = new Cards(), far = new Cards(), wood = [], woodFar = [];
  const lean = [(r() - 0.5) * o.lean, (r() - 0.5) * o.lean], n = 7, pts = [], rad = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lean[0] * t * t + Math.sin(t * 5 + seed) * o.twist, o.trunk * t - (i ? 0 : 0.5), lean[1] * t * t + Math.cos(t * 4 + seed) * o.twist - Math.cos(seed) * o.twist]); rad.push(o.r * (1 - 0.45 * t) * (i ? 1 : 1.45)); }
  wood.push(limb(pts, rad, 9)); woodFar.push(limb([pts[0], pts[4], pts[n]], [rad[0], rad[4], rad[n]], 5));
  const top = pts[n], eye = [top[0], top[1] + o.eye, top[2]], y0 = top[1] + o.low, y1 = top[1] + o.high + o.ry;
  const pads = [];
  for (let b = 0; b < o.boughs; b++) {
    const a = (b / o.boughs) * 6.283 + r() * 0.7, from = pts[n - (b % 3)], reach = o.reach * (0.6 + r() * 0.35), y = top[1] + o.low + (o.high - o.low) * (0.35 + r() * 0.4);
    const mid = [from[0] + Math.cos(a) * reach * 0.45, from[1] + (y - from[1]) * 0.62, from[2] + Math.sin(a) * reach * 0.45], end = [top[0] + Math.cos(a) * reach, y, top[2] + Math.sin(a) * reach];
    const w = limb([from, mid, end], [o.r * 0.42, o.r * 0.28, o.r * 0.14], 5); wood.push(w); woodFar.push(limb([from, end], [o.r * 0.4, o.r * 0.12], 3));
    for (let f = -1; f <= 1; f++) {
      const a2 = a + f * (0.42 + r() * 0.2), d = reach * (f ? 1.02 + r() * 0.2 : 1.12), e = [top[0] + Math.cos(a2) * d, y + o.ry * 0.3 + r() * o.ry * 0.7, top[2] + Math.sin(a2) * d];
      wood.push(limb([mid, [(mid[0] + e[0]) / 2, (mid[1] + e[1]) / 2 - 0.1, (mid[2] + e[2]) / 2], e], [o.r * 0.2, o.r * 0.13, o.r * 0.06], 4));
      pads.push([e, o.rx * (0.75 + r() * 0.4)]);
    }
  }
  for (let i = 0; i < o.crown; i++) { const a = i * 2.4, d = o.reach * 0.62 * Math.sqrt((i + 0.3) / o.crown); pads.push([[top[0] + Math.cos(a) * d, top[1] + o.high - (d / o.reach) ** 2 * o.dome - r() * 0.4, top[2] + Math.sin(a) * d], o.rx * (0.85 + r() * 0.35)]); }
  for (const [p, rx] of pads) {
    pad(near, r, p, rx, o.ry, o.cards, o.size, eye, y0, y1, 0.75); pad(far, r, p, rx * 0.9, o.ry * 0.9, 7, o.size * 2, eye, y0, y1, 0.6);
    const c = core([p[0], p[1] + o.ry * 0.12, p[2]], rx * 0.42, o.ry * 0.26, rx * 0.42); wood.push(c); woodFar.push(c);
  }
  return { near: [near.build(), mergeGeometries(wood)], far: [far.build(), mergeGeometries(woodFar)] };
}

// Cypress: a tight column of upright sprays, widest a third of the way up.
function cypress(seed) {
  const r = mulberry32(seed), H = 11.5 + r() * 2.5, W = 1.0 + r() * 0.3, near = new Cards(), far = new Cards();
  const wide = (t) => W * Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + 0.91 * Math.pow(t, 0.62))), 0.8);
  for (const [cards, n, w, h] of [[near, 420, 0.62, 1.25], [far, 90, 1.25, 2.3]]) for (let i = 0; i < n; i++) {
    const t = Math.pow((i + r()) / n, 1.12) * 0.98, a = i * 2.39996 + r() * 0.5, lump = 1 + 0.16 * Math.sin(a * 3 + t * 21 + seed), d = wide(t) * lump * (0.8 + r() * 0.26);
    const c = Math.cos(a), s = Math.sin(a), k = 1 - 0.45 * t;
    cards.add([c * d, 0.45 + t * H + h * 0.15, s * d], [c + (r() - 0.5) * 0.7, 0.12, s + (r() - 0.5) * 0.7], [c, 0.35, s], w * k * (0.8 + r() * 0.5), h * k * (0.8 + r() * 0.4), (r() - 0.5) * 0.45, (0.5 + 0.42 * t) * (0.75 + r() * 0.45));
  }
  const prof = []; for (let i = 0; i <= 9; i++) prof.push(new THREE.Vector2(Math.max(0.02, wide(i / 9) * 0.74), 0.55 + (i / 9) * H));
  const lathe = new THREE.LatheGeometry(prof, 9), n = lathe.getAttribute('position').count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = 0.16; col[i * 3 + 1] = 0.22; col[i * 3 + 2] = 0.11; }
  lathe.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const wood = mergeGeometries([limb([[0, -0.4, 0], [0, 1.6, 0]], [0.24, 0.17], 7), lathe]);
  return { near: [near.build(), wood], far: [far.build(), wood] };
}

function shrub(seed) {
  const r = mulberry32(seed), c = new Cards(), w = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.9 + r(), d = i ? 0.55 + r() * 0.3 : 0, p = [Math.cos(a) * d, 0.4 + r() * 0.2, Math.sin(a) * d]; pad(c, r, p, 0.62, 0.5, 18, 0.7, [0, 0, 0], 0, 1.1, 0.1); w.push(core(p, 0.2, 0.18, 0.2)); }
  return [c.build(), mergeGeometries(w)];
}

const PINE = { trunk: 8.6, r: 0.36, lean: 2, twist: 0.12, boughs: 6, reach: 4.1, low: 0.2, high: 2.6, dome: 1.5, eye: -1.5, rx: 1.5, ry: 0.62, crown: 9, cards: 32, size: 1.1 };
const OAK = { trunk: 2.6, r: 0.27, lean: 0.8, twist: 0.1, boughs: 6, reach: 2.3, low: 0.5, high: 3.6, dome: 1.3, eye: 1, rx: 1.15, ry: 0.95, crown: 8, cards: 26, size: 0.8 };
const OLIVE = { trunk: 1.7, r: 0.24, lean: 0.7, twist: 0.13, boughs: 5, reach: 1.6, low: 0.4, high: 2.3, dome: 0.8, eye: 0.6, rx: 0.8, ry: 0.62, crown: 5, cards: 24, size: 0.6 };

// ---------- planting ----------

const NEAR = GFX.treesNear, SHADED = GFX.lean ? 200 : 450, BUSHES = GFX.lean ? 110 : 280; // how far off a tree is drawn in full, a tree still casts a shadow, and a bush is still drawn

// Does a tree here stand in a lot of goods? Then it is made too small to see, rather than left out, so that the others stay as they are.
export const amongGoods = (ctx, x, z) => ctx.goods.some(([a, b, w, h, turn]) => { const p = x - a, q = z - b, c = Math.cos(turn), s = Math.sin(turn); return Math.abs(p * c - q * s) < w + 1.6 && Math.abs(p * s + q * c) < h + 1.6; });
// `ctx.plants` lists trees set by hand in particular places: [kind, x, y, z, size]; `ctx.shrubs` the bushes of hedges: [x, y, z, size].
export function buildTrees(ctx, terrain, solids, rng, bounds, attempts = 11500) {
  const M = ctx.M, kinds = { pine: M.needles, cypress: M.sprays, oak: M.leaves, olive: M.leaves, fig: M.leaves, vine: M.leaves }, make = {
    pine: (v) => branching(900 + v, { ...PINE, trunk: PINE.trunk + v * 1.1, reach: PINE.reach + v * 0.4 }), cypress: (v) => cypress(700 + v),
    oak: (v) => branching(500 + v, { ...OAK, trunk: OAK.trunk + v * 0.4 }), olive: (v) => branching(300 + v, OLIVE), fig: (v) => branching(520 + v, OAK), vine: (v) => branching(350 + v, { ...OLIVE, trunk: 3.6, r: 0.1, reach: 1.9, low: 0, high: 0.8, ry: 0.4 }) };
  const sets = {}, set = (k, v) => (sets[k + v] ??= { kind: k, v, items: [] }), shrubs = [[], []];
  let count = 0;
  const plant = (kind, x, y, z, s = 1, colour) => { set(kind, Math.floor(rng() * 3)).items.push({ x, y, z, s, r: rng() * 6.283, w: 0.88 + rng() * 0.28, colour: colour ?? tint(rng, kind) }); count++; };
  for (const t of ctx.plants ?? []) plant(...t);
  (ctx.shrubs ?? []).forEach(([x, y, z, s], i) => shrubs[i % 2].push({ x, y, z, s, r: rng() * 6.283, w: 0.95 + rng() * 0.15, colour: tint(rng, 'oak') })); // hedges
  for (let i = 0; i < attempts; i++) {
    const x = bounds.minX + 20 + rng() * (bounds.maxX - bounds.minX - 40), z = bounds.minZ + 20 + rng() * (bounds.maxZ - bounds.minZ - 40);
    const at = terrain.padAt(x, z, 2), garden = at && at.trees && terrain.padAt(x, z, -4) === at, open = !at && terrain.noHouse(x, z) > 0.2;
    if (!garden && !open) continue;
    if (garden && rng() < 0.55) continue;
    const north = z < -1160; if (north && rng() < 0.74) continue; // wide open country, seen mostly from afar
    if (terrain.roadDist(x, z) < 4 || terrain.riverEdge(x, z)[0] < 25 || solids.inside(x, z)) continue;
    let crowded = false; // keep crowns clear of walls, colonnades and roofs
    for (let q = 0; q < 8 && !crowded; q++) if (solids.inside(x + Math.cos(q * 0.785) * 5, z + Math.sin(q * 0.785) * 5)) crowded = true;
    if (crowded) continue;
    const pick = rng(), y = terrain.h(x, z);
    plant(pick < 0.36 ? 'cypress' : pick < 0.74 ? 'pine' : 'oak', x, y - 0.1, z, 0.75 + rng() * 0.5);
    if (open) for (let k = 0; k < (north ? 1 : 4); k++) { // undergrowth on the open slopes
      const a = rng() * 6.283, d = 2 + rng() * 11, sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d;
      if (terrain.padAt(sx, sz, 2) || terrain.noHouse(sx, sz) < 0.2 || terrain.roadDist(sx, sz) < 2 || solids.inside(sx, sz)) continue;
      shrubs[k % 2].push({ x: sx, y: terrain.h(sx, sz) - 0.12, z: sz, s: 0.6 + rng() * 1.1, r: rng() * 6.283, w: 0.8 + rng() * 0.5, colour: tint(rng, 'oak') });
    }
  }
  for (const g of [...Object.values(sets).map((g) => g.items), ...shrubs]) for (const t of g) if (amongGoods(ctx, t.x, t.z)) t.s = 1e-4;
  for (const [x, z, a, b, turn, top] of ctx.goods) solids.addOBB(x, z, a, b, turn, top);
  for (const g of Object.values(sets)) for (const t of g.items) { const r = 0.34 * t.s; solids.addOBB(t.x, t.z, r, r, 0, t.y + 4); }
  const meshes = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
  const put = (mesh, i, t, plain) => { mesh.setMatrixAt(i, m4.compose(v.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.r), sc.set(t.s * t.w, t.s, t.s * t.w))); mesh.setColorAt(i, plain ? white : t.colour); };
  const inst = (geom, mat, n) => { const m = new THREE.InstancedMesh(geom, mat, n); m.setColorAt(0, white); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'trees'; meshes.push(m); return m; };
  const groups = Object.values(sets).map((g) => {
    const t = make[g.kind](g.v), n = g.items.length, pair = (l) => [inst(l[0], kinds[g.kind], n), inst(l[1], M.bark, n)];
    const dim = pair(t.far); for (const m of dim) m.castShadow = false;
    return { items: g.items, sets: [pair(t.near), pair(t.far), dim], reach: [NEAR, SHADED, Infinity] };
  });
  shrubs.forEach((l, k) => { if (!l.length) return; const [a, b] = shrub(120 + k), ma = inst(a, M.leaves, l.length), mb = inst(b, M.bark, l.length); mb.castShadow = false; groups.push({ items: l, sets: [[ma, mb]], reach: [BUSHES] }); });
  let last = null;
  const update = (p) => { // hand each tree to the version for its distance as the viewer moves
    if (last && Math.hypot(p.x - last.x, p.z - last.z, p.y - last.y) < 6) return;
    last = { x: p.x, y: p.y, z: p.z }; out.changed?.();
    for (const g of groups) {
      const n = g.sets.map(() => 0);
      for (const t of g.items) { const d = Math.hypot(t.x - p.x, t.z - p.z, t.y - p.y), k = g.reach.findIndex((r) => d < r); if (k < 0) continue; const i = n[k]++, [l, w] = g.sets[k]; put(l, i, t); put(w, i, t, true); }
      g.sets.forEach((l, k) => { for (const m of l) { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } });
    }
  };
  const out = { meshes, count, update }; update({ x: 0, y: 0, z: 0 });
  return out;
}

// Trees that are only ever seen in their distant version, for the outer city: [kind, x, y, z, size], drawn square by square.
export function farTrees(ctx, list, rng) {
  const M = ctx.M, make = { pine: () => branching(900, PINE), cypress: () => cypress(700), oak: () => branching(500, OAK), olive: () => branching(300, OLIVE) }, leaf = { pine: M.needles, cypress: M.sprays, oak: M.leaves, olive: M.leaves };
  const sets = new Map(), shape = {}, out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const t of list) { const k = `${t[0]} ${Math.floor(t[1] / 1100)} ${Math.floor(t[3] / 1100)}`; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(t); }
  for (const items of sets.values()) {
    const kind = items[0][0], far = (shape[kind] ??= make[kind]().far), pair = far.map((g, i) => new THREE.InstancedMesh(g, i ? M.bark : leaf[kind], items.length));
    items.forEach(([, x, y, z, s], i) => { m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, rng() * 6.283), sc.set(s, s, s)); const c = tint(rng, kind); pair[0].setMatrixAt(i, m4); pair[1].setMatrixAt(i, m4); pair[0].setColorAt(i, c); });
    pair.forEach((m, i) => { m.name = 'trees'; m.castShadow = !i; m.receiveShadow = true; m.computeBoundingSphere(); out.push(m); });
  }
  return out;
}

function tint(rng, kind) {
  const [h, s, l] = kind === 'olive' ? [0.2, 0.08, 0.78] : kind === 'cypress' ? [0.27, 0.12, 0.72] : [0.22, 0.16, 0.8];
  return new THREE.Color().setHSL(h + (rng() - 0.5) * 0.09, s + rng() * 0.12, l + (rng() - 0.5) * 0.24);
}

// ---------- grass ----------

const CH = 8, REACH = GFX.grassReach;

// Tufts of real blades round the viewer, wherever the ground is green. They are planted square by
// square as you walk, a couple of squares a frame, and shrink away towards the edge.
export class Grass {
  constructor(scene, material, terrain, solids) {
    Object.assign(this, { scene, material, terrain, solids }); this.squares = new Map();
    const r = mulberry32(41), o = { pos: [], nrm: [], uv: [], col: [], idx: [] };
    for (let b = 0; b < 7; b++) {
      const a = r() * 6.283, d = r() * 0.2, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.283, h = 0.1 + r() * 0.13, w = 0.008 + r() * 0.006, bend = h * (0.25 + r() * 0.6), c = Math.cos(f), s = Math.sin(f), i = o.pos.length / 3;
      for (const [k, t] of [[-1, 0], [1, 0], [-0.7, 0.55], [0.7, 0.55], [0, 1]]) {
        o.pos.push(x + k * w * -s + bend * t * t * c, h * t - 0.01, z + k * w * c + bend * t * t * s); o.nrm.push(c * 0.25, 1, s * 0.25); o.uv.push(0, t);
        const sh = 0.55 + 0.75 * t; o.col.push(sh, sh, sh);
      }
      o.idx.push(i, i + 1, i + 3, i, i + 3, i + 2, i + 2, i + 3, i + 4);
    }
    this.geom = geometry(o);
  }
  grow(cx, cz) {
    const list = [], r = mulberry32((cx * 73856093) ^ (cz * 19349663)), { terrain, solids } = this;
    for (let i = 0; i < GFX.grass; i++) {
      const x = (cx + r()) * CH, z = (cz + r()) * CH, g = terrain.green(x, z), keep = r(), s = 0.7 + r() * 0.8, t = r() * 6.283, tone = 0.8 + r() * 0.5;
      if (!g || keep > g[3] || solids.inside(x, z)) continue;
      list.push([x, terrain.h(x, z), z, s, t, g, tone]);
    }
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(this.geom, this.material, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
    list.forEach(([x, y, z, s, t, g, tone], i) => { m.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, t), sc.set(s, s, s))); m.setColorAt(i, c.setRGB(g[0] * tone * 1.12, g[1] * tone, g[2] * tone * 0.9)); });
    m.receiveShadow = true; m.name = 'grass'; m.computeBoundingSphere(); this.scene.add(m);
    return m;
  }
  update(p, all = false) {
    const high = p.y - this.terrain.h(p.x, p.z) > 25, cx = Math.floor(p.x / CH), cz = Math.floor(p.z / CH), n = Math.ceil(REACH / CH);
    let left = all ? Infinity : 2;
    for (const [k, s] of this.squares) if (high || Math.hypot(s.x - p.x, s.z - p.z) > REACH + CH * 1.5) { if (s.mesh) { this.scene.remove(s.mesh); s.mesh.dispose(); } this.squares.delete(k); }
    if (high) return;
    for (let d = 0; d <= n && left > 0; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== d || left <= 0) continue;
      const x = (cx + i + 0.5) * CH, z = (cz + j + 0.5) * CH, k = `${cx + i},${cz + j}`;
      if (Math.hypot(x - p.x, z - p.z) > REACH + CH * 0.7 || this.squares.has(k)) continue;
      const mesh = this.grow(cx + i, cz + j); this.squares.set(k, { x, z, mesh }); if (mesh) left--;
    }
  }
}
