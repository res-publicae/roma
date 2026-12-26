import * as THREE from 'three';
import { GFX } from './device.js';
import { sortOut, squeeze } from './squares.js';

// Loading by area. The builders make the whole city once; it is then kept twice. A thinned version, without
// the pieces too small to be seen from a distance, always stands. The full version of each square is kept
// aside, packed tight on a phone, and goes to the graphics chip only while the visitor is near that square.

const KINDS = { Int8: Int8Array, Uint16: Uint16Array, Uint32: Uint32Array, Float32: Float32Array };
const canPack = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
const pause = () => new Promise((go) => setTimeout(go));

export class Areas {
  constructor(scene, materials, upload) {
    this.scene = scene; this.materials = materials; this.upload = upload;
    this.squares = new Map(); // key -> { box, parcels, state, meshes }
    this.thin = new Map(); // material and far square -> the pieces of its thinned version
    this.farMeshes = []; this.stats = { full: 0, thin: 0, stored: 0 }; this.changed = () => {};
    try { this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = () => { this.ready = true; }; this.worker.onerror = () => {}; } catch (_) { /* then the page does it all itself */ }
  }

  // Takes what the buffers hold so far. The work on it goes on beside the building, one batch at a time, so that little is open at once.
  async take(bufs) {
    const list = Object.keys(bufs).flatMap((name) => bufs[name].seal().map((c) => ({ name, ...c })));
    await this.batch; this.batch = this.#ask(list).then((done) => this.#file(done)); this.batch.catch(() => {}); // whoever waits for it next hears of a failure
  }

  #ask(list) {
    const how = { least: GFX.farDetail, wide: GFX.lean ? 4 : 3, pack: GFX.lean && canPack };
    if (!this.ready) return sortOut(list, how);
    return new Promise((good, bad) => {
      this.worker.onmessage = ({ data }) => (data.error ? bad(new Error(data.error)) : good(data)); this.worker.onerror = (e) => bad(new Error(e.message || 'the second core gave up'));
      this.worker.postMessage({ list, how }, list.flatMap((c) => [c.pos.buffer, c.nrm.buffer, c.uv.buffer, c.idx.buffer]));
    });
  }

  // Each square's share is in one parcel: many small ones are slow to open.
  #file({ out, parcels }) {
    for (const { name, key, fx, fz, n, box: [x0, x1, z0, z1, y1], thin } of out) {
      let s = this.squares.get(key);
      if (!s) this.squares.set(key, (s = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y1: -Infinity, parcels: [], state: 'far', meshes: [], seen: [] }));
      s.x0 = Math.min(s.x0, x0); s.x1 = Math.max(s.x1, x1); s.z0 = Math.min(s.z0, z0); s.z1 = Math.max(s.z1, z1); s.y1 = Math.max(s.y1, y1); this.stats.full += n;
      if (!thin) continue;
      const id = `${name} ${fx} ${fz}`; if (!this.thin.has(id)) this.thin.set(id, { name, parts: new Map() });
      const parts = this.thin.get(id).parts; if (!parts.has(key)) parts.set(key, []); parts.get(key).push(thin);
    }
    for (const [key, p] of parcels) { this.squares.get(key).parcels.push(p); if (p.data) this.stats.stored += p.data.byteLength; else for (const [, parts] of p.list) for (const a of parts) this.stats.stored += a.byteLength; }
  }

  async #unpack(p) {
    if (p.list) return p.list;
    const b = await squeeze([p.data], new DecompressionStream('deflate-raw')); let at = 0;
    return p.what.map(([name, parts]) => [name, parts.map(([kind, n]) => { const K = KINDS[kind], L = n * K.BYTES_PER_ELEMENT, a = at % K.BYTES_PER_ELEMENT ? new K(b.slice(at, at + L)) : new K(b, at, n); at += L; return a; })]);
  }

  #mesh(name, list, lay) { // joins pieces into one mesh; `lay` hears where each piece's triangles begin
    const len = [0, 1, 2, 3].map((k) => list.reduce((s, p) => s + p[k].length, 0)), one = list.length === 1, verts = len[0] / 3, g = new THREE.BufferGeometry();
    const out = one ? [...list[0]] : [new Float32Array(len[0]), new Float32Array(len[1]), new (verts < 65535 ? Uint16Array : Uint32Array)(len[2]), new list[0][3].constructor(len[3])];
    if (one && verts < 65535 && out[2].BYTES_PER_ELEMENT === 4) out[2] = Uint16Array.from(out[2]);
    const at = [0, 0, 0, 0];
    for (const p of list) {
      lay?.(p, at[2], p[2].length); if (one) break;
      const base = at[0] / 3; out[0].set(p[0], at[0]); out[1].set(p[1], at[1]); out[3].set(p[3], at[3]); for (let i = 0; i < p[2].length; i++) out[2][at[2] + i] = p[2][i] + base;
      for (let k = 0; k < 4; k++) at[k] += p[k].length;
    }
    g.setAttribute('position', new THREE.BufferAttribute(out[0], 3)); g.setAttribute('normal', new THREE.BufferAttribute(out[3], GFX.lean ? 4 : 3, GFX.lean)); g.setAttribute('uv', new THREE.BufferAttribute(out[1], 2)); g.setIndex(new THREE.BufferAttribute(out[2], 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, this.materials[name]); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }

  // Everything is built: put up the thinned city.
  async finish() {
    await this.batch; this.worker?.terminate(); this.worker = null; this.ready = false;
    for (const [id, { name, parts }] of this.thin) {
      const spans = new Map(), list = [], owner = new Map(); for (const [key, ps] of parts) for (const p of ps) { list.push(p); owner.set(p, key); }
      const m = this.#mesh(name, list, (p, start, count) => { const k = owner.get(p), s = spans.get(k); if (s) s[1] += count; else spans.set(k, [start, count]); });
      this.stats.thin += m.geometry.index.count / 3; m.userData.spans = spans; this.farMeshes.push(m);
      for (const key of spans.keys()) this.squares.get(key).seen.push(m);
      this.thin.delete(id); this.upload(m, true); this.scene.add(m);
    }
  }

  // Leaves out of a thinned mesh the squares that stand in full.
  #refresh(m) {
    const { spans } = m.userData, left = [...spans].filter(([k]) => this.squares.get(k).state !== 'near').map(([, s]) => s), g = m.geometry, mat = this.materials[m.name];
    m.visible = left.length > 0; g.clearGroups(); m.material = mat;
    if (left.length && left.length < spans.size) { for (const [start, count] of left) g.addGroup(start, count, 0); m.material = [mat]; }
  }

  #away(s, p) { return Math.hypot(Math.max(s.x0 - p.x, 0, p.x - s.x1), Math.max(s.z0 - p.z, 0, p.z - s.z1), Math.max(0, p.y - s.y1)); }

  // Called every so often with the eye's position: drops what lies behind, fetches what comes near.
  update(eye) {
    this.eye = eye;
    for (const s of this.squares.values()) if (s.state === 'near' && this.#away(s, eye) > GFX.reach * 1.35) this.#drop(s);
    if (!this.busy) this.busy = this.#fetch(false).catch((e) => console.error('loading by area', e)).finally(() => { this.busy = null; });
    return this.busy;
  }
  async settle(eye) { this.eye = eye; await this.busy; await this.#fetch(true); }

  #next() { let best = null, bd = GFX.reach; for (const s of this.squares.values()) if (s.state === 'far') { const d = this.#away(s, this.eye); if (d < bd) { bd = d; best = s; } } return best; }

  async #fetch(atOnce) {
    for (let s; (s = this.#next()); ) {
      const meshes = []; let sent = 0; s.state = 'coming';
      const all = new Map(); for (const p of s.parcels) for (const [name, parts] of await this.#unpack(p)) { if (!all.has(name)) all.set(name, []); all.get(name).push(parts); }
      for (const [name, list] of all) {
        const m = this.#mesh(name, list); let size = 0; for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) size += a.array.byteLength;
        this.upload(m, true); meshes.push(m); // a little at a time, so that walking stays smooth
        if (!atOnce && (sent += size) > 1.5e6) { sent = 0; await pause(); }
      }
      if (!atOnce && this.#away(s, this.eye) > GFX.reach * 1.35) { for (const m of meshes) m.geometry.dispose(); s.state = 'far'; continue; } // gone past already
      s.meshes = meshes; s.state = 'near'; for (const m of meshes) this.scene.add(m); for (const m of s.seen) this.#refresh(m); this.changed();
    }
  }

  #drop(s) {
    for (const m of s.meshes) { this.scene.remove(m); m.geometry.dispose(); }
    s.meshes = []; s.state = 'far'; for (const m of s.seen) this.#refresh(m); this.changed();
  }
  *meshes() { for (const s of this.squares.values()) yield* s.meshes; for (const m of this.farMeshes) if (m.visible) yield m; }
  count() { let near = 0; for (const s of this.squares.values()) if (s.state === 'near') near++; return { near, of: this.squares.size, ...this.stats, storedMB: Math.round(this.stats.stored / 1048576) }; }
}

