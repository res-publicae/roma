import { GFX } from './device.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GeoBuf, drawStatue, box, limb } from './geobuf.js';
import { statue as nearStatue } from './statue-near.js';
import { horse } from './builders.js';

// Statues as instances, with two levels of detail. Every statue recorded during the build
// (ctx.statues: position, height, facing, role, materials) is drawn as one instance of a template
// built once per role, at unit height facing +z. Far away that is the simple turned figure; within
// NEAR metres of the viewer it is swapped for the detailed one. A few hundred statues of a few
// hundred triangles each are cheap; only the handful near the viewer pay for detail, so the
// detailed version can be as fine as a simplified scan.
// A giant fills the view from further off, so for the Colossus the distance grows with its size.
const NEAR = 45, MOVE = 1.5, nearOf = (st) => (st.role === 'colossus' ? 160 : NEAR);

// Roles that have a sculpted mesh (models/statues/<name>-near.glb and -far.glb, 1 unit tall,
// soles at the origin, facing +z, made from a photograph: see models/statues/README.md). They
// replace the procedural figure for that role once loaded; roles without one, or whose file is
// missing, keep it. Small figures in reliefs keep it on purpose.
// Horses, horseman and chariot are sculpted in code at life size, on the ground under the horse; 'team-left'
// is the chariot horse mirrored, so a team does not step in unison.
const MESHES = {
  magistrate: 'togatus', general: 'prima-porta', woman: 'herculaneum-woman', priest: 'via-labicana',
  dacian: 'dacian', caryatid: 'caryatid',
  horse: 'horse', team: 'team-horse', 'team-left': 'team-horse', mounted: 'rider', chariot: 'quadriga', colossus: 'colossus',
  hercules: 'hercules', mercury: 'mercury', minerva: 'minerva', jupiter: 'jupiter', marsyas: 'marsyas',
  jove: 'jove', goddess: 'goddess', pallas: 'pallas', castor: 'castor', apollo: 'apollo', // the first three enthroned
  orator: 'orator', captain: 'captain', matron: 'matron', venus: 'venus', seated: 'seated', saturn: 'saturn', pax: 'pax', // and so are these last three
  philosopher: 'philosopher', bacchus: 'bacchus', athlete: 'athlete', ceres: 'ceres', empress: 'empress', heros: 'heros',
  trajan: 'trajan', caesar: 'caesar', imperator: 'imperator', joviter: 'joviter', // two more riders for 'horse', and two more chariots
  'horse-left': 'horse', 'mounted-left': 'rider', 'caesar-left': 'caesar', // the same riders turning the other way
};
const MIRRORED = new Set(['team-left', 'horse-left', 'mounted-left', 'caesar-left']);

// Figures without a name of their own. Where one would stand near its double, another of its kind takes its place.
const LADIES = ['woman', 'matron', 'ceres', 'empress', 'venus'], TOGAS = ['magistrate', 'orator', 'priest', 'philosopher'], ARMED = ['general', 'captain', 'heros', 'castor'], YOUTHS = ['mercury', 'athlete', 'bacchus', 'hercules'];
const KIN = Object.fromEntries([LADIES, TOGAS, ARMED, YOUTHS].flatMap((l) => l.filter((r) => !['castor', 'hercules', 'mercury', 'venus'].includes(r)).map((r) => [r, [r, ...l.filter((o) => o !== r)]])));
const RIDERS = ['mounted', 'caesar', 'mounted-left', 'caesar-left', 'trajan'], NEARBY = 45;
function vary(list) {
  const seen = new Map(), cell = (v) => Math.floor(v / NEARBY), around = (st) => { const l = []; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) l.push(...(seen.get(`${cell(st.x) + i},${cell(st.z) + k}`) ?? [])); return l; };
  const add = (st) => { const k = `${cell(st.x)},${cell(st.z)}`; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(st); };
  const best = (st, kin) => { const near = around(st), d = (r) => near.reduce((m, o) => (o.role === r ? Math.min(m, Math.hypot(o.x - st.x, o.z - st.z)) : m), NEARBY); return kin.reduce((a, r) => (d(r) > d(a) + 0.5 ? r : a)); }; // the first one unless another keeps further from its double
  const at = (st) => `${st.x.toFixed(2)},${st.y.toFixed(2)},${st.z.toFixed(2)}`, horses = new Map(list.filter((st) => st.role === 'horse').map((st) => [at(st), st]));
  for (const st of list) {
    if (KIN[st.role]) st.role = best(st, KIN[st.role]);
    else if (st.role === 'mounted' || st.role === 'caesar') { const horse = horses.get(at(st)); if (horse) { st.role = best(st, [st.role, ...RIDERS.filter((r) => r !== st.role)]); if (st.role !== 'trajan' && !st.role.endsWith('-left') && around(st).some((o) => o.role === 'horse')) st.role += '-left'; horse.role = st.role.endsWith('-left') ? 'horse-left' : 'horse'; add(horse); } }
    else continue;
    add(st);
  }
}

// Simple stand-ins for the roles that are not a standing figure.
const SIMPLE = {
  horse: (B) => horse(B.fine, 0, 0, 0, 1, true),
  team: (B) => horse(B.fine, 0, 0, 0, 1, true),
  'team-left': (B) => horse(B.fine, 0, 0, 0, 1, false), 'horse-left': (B) => horse(B.fine, 0, 0, 0, 1, false),
  ...Object.fromEntries(['mounted', 'trajan', 'caesar', 'mounted-left', 'caesar-left'].map((r) => [r, (B) => drawStatue(B, 0, 1.25, 0.1, 1.75, 0, 3)])),
  ...Object.fromEntries(['chariot', 'imperator', 'joviter'].map((r) => [r, (B) => {
    box(B.fine, -0.5, 0.5, 0.5, 1.3, -2.4, -1.45);
    for (const s of [-1, 1]) box(B.fine, s * 0.68 - 0.04, s * 0.68 + 0.04, 0.1, 0.9, -2.35, -1.55, { bottom: true });
    limb(B.fine, [0, 0.6, -1.5], [0, 1.6, 0.3], 0.04);
    drawStatue(B, 0, 0.55, -1.95, 1.8, 0, 3);
  }])),
  colossus: (B) => {
    drawStatue(B, 0, 0, 0, 1.8, 0, 0);
    for (let i = -3; i <= 3; i++) { const a = i * 0.436; limb(B.fine, [Math.sin(a) * 0.09, 1.72 + Math.cos(a) * 0.09, 0], [Math.sin(a) * 0.43, 1.72 + Math.cos(a) * 0.43, 0], 0.008); }
  },
};

// The same shape seen in a mirror (left and right swapped), for unindexed geometry.
function mirror(src) {
  const g = src.clone();
  for (const name of ['position', 'normal']) {
    const a = g.getAttribute(name), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < a.count; i += 3) { // swap two corners so the faces still point outwards
      v.fromBufferAttribute(a, i + 1); w.fromBufferAttribute(a, i + 2);
      a.setX(i, -a.getX(i)); a.setXYZ(i + 1, -w.x, w.y, w.z); a.setXYZ(i + 2, -v.x, v.y, v.z);
    }
  }
  g.computeBoundingSphere();
  return g;
}

// One kind, drawn by `gen` at the origin, split by role: 'body' (marble, bronze or gold) and
// 'spear' (the second material some kinds carry). Faces with an invalid point are dropped.
function template(gen, kind) {
  const ctx = { matrix: new THREE.Matrix4() }, dummy = new THREE.MeshBasicMaterial();
  const body = new GeoBuf(ctx, dummy, 1), spear = new GeoBuf(ctx, dummy, 1);
  gen(kind === 1 ? { fine: body, bronze: body, gold: spear } : { fine: body, bronze: spear, gold: spear }, 0, 0, 0, 1, 0, kind);
  const merge = (buf) => {
    const gs = buf.build('t').map((m) => m.geometry);
    if (!gs.length) return null;
    const g = gs.length > 1 ? mergeGeometries(gs) : gs[0], pos = g.getAttribute('position').array, idx = g.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      if ([idx[i], idx[i + 1], idx[i + 2]].every((v) => Number.isFinite(pos[v * 3]) && Number.isFinite(pos[v * 3 + 1]) && Number.isFinite(pos[v * 3 + 2]))) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) pos[i] = 0;
    g.setIndex(keep); g.computeBoundingSphere();
    return g;
  };
  return { body: merge(body), spear: merge(spear) };
}

// Keep only what is drawn, with a byte for each part of a normal.
function pack(g) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const a = g.getAttribute('normal'), out = new Int8Array(a.count * 4); for (let i = 0; i < a.count; i++) { out[i * 4] = Math.round(a.getX(i) * 127); out[i * 4 + 1] = Math.round(a.getY(i) * 127); out[i * 4 + 2] = Math.round(a.getZ(i) * 127); }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 4, true));
  g.computeBoundingSphere();
}

export function buildStatues(ctx) {
  const group = new THREE.Group(), list = ctx.statues; vary(list);
  const far = [0, 1, 2, 3].map((k) => template(drawStatue, k)), near = [0, 1, 2, 3].map((k) => template(nearStatue, k));
  const simple = Object.fromEntries(Object.entries(SIMPLE).map(([role, gen]) => [role, template(gen, 0)]));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const place = (st) => { q.setFromAxisAngle(up, st.face); return m.compose(v.set(st.x, st.y, st.z), q, sc.set(st.h, st.h, st.h)); };

  // one group of meshes per (role, body material, spear material)
  const groups = new Map();
  list.forEach((st) => {
    const key = `${st.role}|${st.body.uuid}|${st.spear.uuid}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { role: st.role, kind: st.kind, body: st.body, spear: st.spear, items: [] }));
    g.items.push(st);
  });
  const meshes = [];
  for (const g of groups.values()) {
    const mk = (geom, mat, n) => {
      if (!geom) return null;
      const im = new THREE.InstancedMesh(geom, mat, n);
      im.castShadow = im.receiveShadow = true; im.name = 'statues'; group.add(im);
      return im;
    };
    const f = simple[g.role] ?? far[g.kind], n = simple[g.role] ?? near[g.kind];
    g.far = [mk(f.body, g.body, g.items.length), mk(f.spear, g.spear, g.items.length)].filter(Boolean);
    g.near = [mk(n.body, g.body, g.items.length), mk(n.spear, g.spear, g.items.length)].filter(Boolean);
    g.items.forEach((st, i) => { place(st); for (const im of g.far) im.setMatrixAt(i, m); });
    for (const im of g.far) im.computeBoundingSphere();
    for (const im of g.near) im.count = 0;
    meshes.push(g);
  }

  // Each frame (when the viewer has moved): statues within NEAR metres go into the detailed meshes, those further
  // off into the simple ones, and those too far away to make out into neither. Drawing all of them everywhere, once
  // more for every shadow map, was most of the work of a frame.
  let lx = Infinity, lz = Infinity;
  group.userData.lod = (p) => {
    if (Math.hypot(p.x - lx, p.z - lz) < MOVE) return;
    lx = p.x; lz = p.z; let upto = 0; // how many shadow maps show a difference: a statue swapped nearby in the first two, one that comes or goes far off in all
    for (const g of meshes) {
      let n = 0, f = 0;
      for (const st of g.items) {
        const d = Math.hypot(st.x - p.x, st.z - p.z, (st.y - p.y) * 0.5), close = d < nearOf(st);
        const as = close ? 2 : d > st.h * GFX.statueReach ? 0 : 1; if (st.as !== as) { upto = Math.max(upto, as && st.as ? 2 : 4); st.as = as; }
        if (!as) continue;
        place(st);
        if (close) { for (const im of g.near) im.setMatrixAt(n, m); n++; } else { for (const im of g.far) im.setMatrixAt(f, m); f++; }
      }
      for (const im of g.far) { im.count = f; im.instanceMatrix.needsUpdate = true; if (f) im.computeBoundingSphere(); }
      for (const im of g.near) { im.count = n; im.instanceMatrix.needsUpdate = true; if (n) im.computeBoundingSphere(); }
    }
    if (upto) group.userData.changed?.(upto);
  };
  // swap in the sculpted meshes as they arrive (the city is usable meanwhile)
  const loader = new GLTFLoader();
  const geometryOf = async (url) => {
    const gltf = await loader.loadAsync(url), gs = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry; g.applyMatrix4(o.matrixWorld); gs.push(g.index ? g.toNonIndexed() : g); } });
    const g = gs.length > 1 ? mergeGeometries(gs) : gs[0];
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    // A zero-length normal (faces that cancel out) makes the lighting NaN, and bloom spreads one
    // NaN pixel into a black square: give such vertices their face's normal instead.
    const nrm = g.getAttribute('normal'), pos = g.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < nrm.count; i++) {
      const x = nrm.getX(i), y = nrm.getY(i), z = nrm.getZ(i), l = Math.hypot(x, y, z);
      if (Number.isFinite(l) && l > 1e-6) continue;
      const f = i - (i % 3); a.fromBufferAttribute(pos, f); b.fromBufferAttribute(pos, f + 1); c.fromBufferAttribute(pos, f + 2);
      const n = b.sub(a).cross(c.sub(a)); if (n.lengthSq() < 1e-20) n.set(0, 1, 0); n.normalize();
      nrm.setXYZ(i, n.x, n.y, n.z);
    }
    g.computeBoundingSphere();
    return g;
  };
  // Each file is unpacked into several copies on the way, so only a few are open at a time: all at once took a phone over its limit.
  const queue = Object.entries(MESHES).filter(([role]) => meshes.some((g) => g.role === role));
  const fetchRole = async ([role, name]) => {
    try {
      let [n, f] = await Promise.all([geometryOf(`models/statues/${name}-near.glb`), geometryOf(`models/statues/${name}-far.glb`)]);
      if (MIRRORED.has(role)) { n = mirror(n); f = mirror(f); }
      pack(n); pack(f);
      for (const g of meshes) {
        if (g.role !== role) continue;
        for (const [ims, geom] of [[g.near, n], [g.far, f]]) {
          ims[0].geometry = geom; ims[0].boundingSphere = null;  // the body
          if (ims[0].count) ims[0].computeBoundingSphere();
          for (const im of ims.slice(1)) im.visible = false;     // the sculpture has no separate spear
        }
      }
      group.userData.changed?.();
      tris[role] = { near: n.attributes.position.count / 3, far: f.attributes.position.count / 3 };
    } catch (e) { console.warn('statue mesh not loaded:', name, e.message); }
  };
  const tris = {};
  group.userData.loaded = Promise.all(Array.from({ length: GFX.lean ? 3 : 12 }, async () => { while (queue.length) await fetchRole(queue.shift()); }));
  group.userData.meshTris = tris;
  group.userData.count = list.length;
  group.userData.roles = Object.fromEntries([...new Set(list.map((st) => st.role))].map((r) => [r, list.filter((st) => st.role === r).length]));
  group.userData.triangles = (lod) => [0, 1, 2, 3].map((k) => (lod[k].body?.index.count ?? 0) / 3 + (lod[k].spear?.index.count ?? 0) / 3);
  group.userData.tris = { far: group.userData.triangles(far), near: group.userData.triangles(near) };
  return group;
}
