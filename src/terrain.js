import * as THREE from 'three';
import { GFX } from './device.js';
import { lerp, clamp, smooth, rad, fbm, polyDist } from './util.js';

const COLORS = {
  city: '#9a917f', paved: '#d2cab8', sand: '#cdb68c', garden: '#6f7d49', grass: '#7c8450', scrub: '#6c6a47',
  road: '#5f5b56', mud: '#5d5a42',
};

// Heightfield for the valleys and hills, flattened under each building's footprint ("pad").
export class Terrain {
  constructor({ bounds, step = 3, levels, hills, pads, roads, river }) {
    this.b = bounds; this.step = step; this.levels = levels; this.roads = roads.map((r) => ({ ...r, graded: r.pts[0].length > 2, x0: Math.min(...r.pts.map((p) => p[0])), x1: Math.max(...r.pts.map((p) => p[0])), z0: Math.min(...r.pts.map((p) => p[1])), z1: Math.max(...r.pts.map((p) => p[1])) })); this.river = river;
    this.hills = hills.map((h) => ({ ...h, sb: Math.sin(rad(h.bearing)), cb: Math.cos(rad(h.bearing)) }));
    this.pads = [];
    this.nx = Math.floor((bounds.maxX - bounds.minX) / step) + 1;
    this.nz = Math.floor((bounds.maxZ - bounds.minZ) / step) + 1;
    this.H = new Float32Array(this.nx * this.nz);
    this.setPads(pads);
  }

  setPads(pads) {
    this.pads = pads.map((p) => ({ ...p, cos: Math.cos(p.a), sin: Math.sin(p.a), R: Math.hypot(p.hw, p.hd) + (p.blend ?? 10) + 2 }));
  }

  hillF(h, x, z) {
    const dx = x - h.x, dz = z - h.z;
    const al = dx * h.sb - dz * h.cb, pe = dx * h.cb + dz * h.sb;
    const q = Math.hypot(al / h.ra, pe / h.rb);
    return 1 - smooth(0, h.fall, (q - 1) * Math.min(h.ra, h.rb));
  }

  // Natural ground before any building pads are cut in.
  base(x, z) {
    let sw = 0, sh = 0;
    for (const c of this.levels) {
      const d2 = (x - c[0]) ** 2 + (z - c[1]) ** 2 + 10000, w = 1 / (d2 * d2);
      sw += w; sh += w * c[2];
    }
    let h = sh / sw + (fbm(x / 90, z / 90) - 0.5) * 2.5;
    for (const hl of this.hills) {
      const f = this.hillF(hl, x, z);
      if (f > 0) { const top = hl.h + (fbm(x / 60 + 7, z / 60) - 0.5) * 3; h += Math.max(0, top - h) * f; }
    }
    return h;
  }

  // Strongest "no housing" hill influence at a point (0..1).
  noHouse(x, z) {
    let m = 0;
    for (const h of this.hills) if (h.noHousing) m = Math.max(m, this.hillF(h, x, z));
    return m;
  }

  padDist(p, x, z) {
    const dx = x - p.cx, dz = z - p.cz;
    if (Math.abs(dx) > p.R + 40 || Math.abs(dz) > p.R + 40) return Infinity;
    const lx = dx * p.cos - dz * p.sin, lz = dx * p.sin + dz * p.cos;
    if (p.ellipse) return (Math.hypot(lx / p.hw, lz / p.hd) - 1) * Math.min(p.hw, p.hd);
    const ex = Math.abs(lx) - p.hw, ez = Math.abs(lz) - p.hd;
    return ex > 0 || ez > 0 ? Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) : Math.max(ex, ez);
  }

  // Last pad within `margin` of the point (later pads sit on top of earlier ones), or null.
  padAt(x, z, margin = 0) {
    for (let i = this.pads.length - 1; i >= 0; i--) if (this.padDist(this.pads[i], x, z) < margin) return this.pads[i];
    return null;
  }

  // Metres to the edge of the nearest street or footpath; `walk` asks for one kind only.
  roadDist(x, z, walk) {
    let best = Infinity;
    for (const r of this.roads) if ((walk === undefined || !!r.walk === walk) && Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1) - r.w / 2 < best) best = Math.min(best, polyDist(x, z, r.pts) - r.w / 2);
    return best;
  }

  // Where a street is cut into a slope or banked up over a dip: the height it runs at here, and how fully the ground follows it.
  // Near a junction the closest street counts most, so one street's end does not flatten another.
  graded(x, z, h) {
    const S = 11;
    let sum = 0, yy = 0, hold = 0;
    for (const r of this.roads) {
      if (!r.graded || x < r.x0 - S - r.w || x > r.x1 + S + r.w || z < r.z0 - S - r.w || z > r.z1 + S + r.w) continue;
      let bd = Infinity, y = 0;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az, ay] = r.pts[i], [bx, bz, by] = r.pts[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (d < bd) { bd = d; y = lerp(ay, by, t); }
      }
      const f = 1 - smooth(r.w / 2 + 1.5, r.w / 2 + S, bd), q = f / (bd * bd + 0.5);
      sum += q; yy += q * y; hold = Math.max(hold, f);
    }
    return sum > 0 ? lerp(h, yy / sum, hold) : h;
  }

  // The river is a set of channels {pts, w: half the width of the bed, b: the width of the bank}.
  // Metres from the edge of the nearest bed (negative in it), and that channel's bank.
  riverEdge(x, z) {
    let e = Infinity, b = 10;
    for (const r of this.river) { const d = polyDist(x, z, r.pts) - r.w; if (d < e) { e = d; b = r.b; } }
    return [e, b];
  }

  build(material) {
    const { nx, nz, step, b, H } = this;
    const lean = GFX.lean, col = lean ? new Uint8Array(nx * nz * 4) : new Float32Array(nx * nz * 3); // a phone gets a byte for each part of a colour or a normal
    const nrm = lean ? new Int8Array(nx * nz * 4) : new Float32Array(nx * nz * 3);
    const C = {};
    for (const k in COLORS) { const c = new THREE.Color(COLORS[k]); C[k] = [c.r, c.g, c.b]; }
    const padT = new Float32Array(nx * nz), padK = new Array(nx * nz).fill(null), pave = new Float32Array(nx * nz), green = this.G = new Uint8Array(nx * nz * 4);

    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = b.minX + i * step, z = b.minZ + j * step, k = j * nx + i;
      let h = this.base(x, z), near = Infinity; // near: metres to the closest levelled plot
      for (const p of this.pads) {
        const d = this.padDist(p, x, z);
        if (d === Infinity) continue;
        if (p.flatten && d < near) near = d;
        if (p.flatten && d < p.blend) h = lerp(h, p.ground, 1 - smooth(0, p.blend, d));
        if (p.color && d < 2) { const t = 1 - smooth(-1, 2, d); padT[k] = padK[k] === p.color ? Math.max(padT[k], t) : t; padK[k] = p.color; } // no seam where a paved precinct meets a paved square
        else if (d < 0) { padT[k] = 0; padK[k] = null; }
      }
      if (near > 0) h = lerp(h, this.graded(x, z, h), smooth(0, 2.5, near)); // streets last, so the bank round a plot does not spill over them
      const [re, rb] = this.riverEdge(x, z);
      if (re < rb) h = lerp(4.5, h, smooth(0, rb, re));
      H[k] = h;
    }

    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = b.minX + i * step, z = b.minZ + j * step, k = j * nx + i;
      const hl = H[j * nx + Math.max(i - 1, 0)], hr = H[j * nx + Math.min(i + 1, nx - 1)];
      const hu = H[Math.max(j - 1, 0) * nx + i], hd = H[Math.min(j + 1, nz - 1) * nx + i];
      const slope = Math.max(Math.abs(hr - hl), Math.abs(hd - hu)) / (2 * step);
      let c = C.city.slice(), pv = 1, gr = 0; // gr: how thickly grass grows; pv: how much stone paving shows here (0 = grass, earth, sand)
      const mix = (to, t, paved, grows = 0) => { gr = lerp(gr, grows, t); c[0] = lerp(c[0], to[0], t); c[1] = lerp(c[1], to[1], t); c[2] = lerp(c[2], to[2], t); pv = lerp(pv, paved, t); };
      const n = fbm(x / 14, z / 14);
      mix(C.grass, clamp(this.noHouse(x, z) * 1.6, 0, 1) * (0.55 + n * 0.45), 0, 1);
      mix(C.scrub, smooth(0.25, 0.6, slope), 0, 0.7);
      const rdist = this.roadDist(x, z, false), wdist = this.roadDist(x, z, true);
      if (rdist < 1.5) mix(C.road, 1 - smooth(-0.5, 1.5, rdist), 1);
      if (wdist < 1.5) mix(C.paved, 1 - smooth(-1, 1.5, wdist), 2);
      if (padK[k]) mix(C[padK[k]], padT[k], padK[k] === 'paved' ? 2 : 0, padK[k] === 'garden' || padK[k] === 'grass' ? 1 : 0); // 2 = dressed slabs rather than street cobbles
      if (H[k] < 7.6) mix(C.mud, 1 - smooth(6.6, 7.6, H[k]), 0);
      pave[k] = pv;
      const shade = 0.88 + n * 0.24;
      const w = lean ? 4 : 3, nl = Math.hypot(hl - hr, 2 * step, hu - hd), up = [(hl - hr) / nl, (2 * step) / nl, (hu - hd) / nl];
      for (let m = 0; m < 3; m++) {
        const v = clamp(c[m] * shade, 0, 1); green[k * 4 + m] = Math.round(v * 255);
        col[k * w + m] = lean ? Math.round(v * 255) : v; nrm[k * w + m] = lean ? Math.round(up[m] * 127) : up[m];
      }
      green[k * 4 + 3] = Math.round(smooth(0.45, 0.85, gr) * 255);
    }

    // Drawn as tiles of 160 x 160 squares, so off-screen ground is skipped. Each has its own vertices,
    // few enough that tiles of the same size share one small list of triangles.
    const group = new THREE.Group(); group.name = 'terrain';
    const T = 160, W = lean ? 4 : 3, lists = new Map();
    const triangles = (w, d) => {
      const key = w * 1000 + d; if (lists.has(key)) return lists.get(key);
      const idx = new Uint16Array(w * d * 6); let q = 0;
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, c = a + w + 1; idx[q++] = a; idx[q++] = c; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = c; idx[q++] = c + 1; }
      const list = new THREE.BufferAttribute(idx, 1); lists.set(key, list); return list;
    };
    // The same tile with about an eighth of the triangles, for ground far off on a phone: squares of four by four drawn as four
    // triangles round their middle, but with every point along the edge of the tile, so that it meets its neighbours without gaps.
    const coarse = (w, d) => {
      const key = -(w * 1000 + d); if (lists.has(key)) return lists.get(key);
      const F = 4, idx = [], at = (i, j) => j * (w + 1) + i;
      for (let j = 0; j < d; j += F) for (let i = 0; i < w; i += F) {
        const i1 = Math.min(i + F, w), j1 = Math.min(j + F, d), rim = [], side = (ax, az, bx, bz, all) => { const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az)); for (let k = 0; k < n; k += all ? 1 : n) rim.push(at(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)); };
        side(i, j, i, j1, i === 0); side(i, j1, i1, j1, j1 === d); side(i1, j1, i1, j, i1 === w); side(i1, j, i, j, j === 0);
        const mid = at((i + i1) >> 1, (j + j1) >> 1); for (let k = 0; k < rim.length; k++) if (rim[k] !== mid && rim[(k + 1) % rim.length] !== mid) idx.push(mid, rim[k], rim[(k + 1) % rim.length]);
      }
      const list = new THREE.BufferAttribute(new Uint16Array(idx), 1); lists.set(key, list); return list;
    };
    this.tiles = [];
    for (let tj = 0; tj < nz - 1; tj += T) for (let ti = 0; ti < nx - 1; ti += T) {
      const i1 = Math.min(ti + T, nx - 1), j1 = Math.min(tj + T, nz - 1), w = i1 - ti, d = j1 - tj, n = (w + 1) * (d + 1);
      const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), tc = new col.constructor(n * W), tn = new nrm.constructor(n * W), tp = new Float32Array(n);
      let lo = Infinity, hi = -Infinity, v = 0;
      for (let j = tj; j <= j1; j++) for (let i = ti; i <= i1; i++, v++) {
        const k = j * nx + i, x = b.minX + i * step, z = b.minZ + j * step;
        pos[v * 3] = x; pos[v * 3 + 1] = H[k]; pos[v * 3 + 2] = z; uv[v * 2] = x / 4.5; uv[v * 2 + 1] = z / 4.5; tp[v] = pave[k];
        for (let m = 0; m < W; m++) { tc[v * W + m] = col[k * W + m]; tn[v * W + m] = nrm[k * W + m]; }
        lo = Math.min(lo, H[k]); hi = Math.max(hi, H[k]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(tn, W, lean)); g.setAttribute('color', new THREE.BufferAttribute(tc, W, lean));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aPave', new THREE.BufferAttribute(tp, 1));
      g.setIndex(triangles(w, d));
      const x0 = b.minX + ti * step, x1 = b.minX + i1 * step, z0 = b.minZ + tj * step, z1 = b.minZ + j1 * step;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (lo + hi) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, hi - lo) / 2 + 4);
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = true;
      group.add(mesh); if (lean) this.tiles.push({ g, x0, x1, z0, z1, near: g.index, far: coarse(w, d) });
    }
    return group;
  }

  // On a phone: ground more than `reach` metres off is drawn with fewer triangles.
  detail(eye, reach = 330) {
    for (const t of this.tiles) { const d = Math.hypot(Math.max(t.x0 - eye.x, eye.x - t.x1, 0), Math.max(t.z0 - eye.z, eye.z - t.z1, 0)), want = d > reach ? t.far : t.near; if (t.g.index !== want) t.g.setIndex(want); }
  }

  // Colour of the ground and how thickly grass grows there, or null where none does.
  green(x, z) {
    const { nx, nz, step, b, G } = this, i = Math.round((x - b.minX) / step), j = Math.round((z - b.minZ) / step), k = (j * nx + i) * 4;
    return i < 0 || j < 0 || i >= nx || j >= nz || G[k + 3] <= 0 ? null : [G[k] / 255, G[k + 1] / 255, G[k + 2] / 255, G[k + 3] / 255];
  }

  // Height of the ground at any point; beyond the modelled centre the outskirts know it.
  h(x, z) {
    const b = this.b, o = this.outer;
    return o && (x < b.minX || z < b.minZ || x > b.minX + (this.nx - 1) * this.step || z > b.minZ + (this.nz - 1) * this.step) ? o.h(x, z) : this.mesh(x, z);
  }

  mesh(x, z) {
    const { nx, nz, step, b, H } = this;
    const fx = clamp((x - b.minX) / step, 0, nx - 1.001), fz = clamp((z - b.minZ) / step, 0, nz - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    return lerp(lerp(H[k], H[k + 1], u), lerp(H[k + nx], H[k + nx + 1], u), v);
  }
}

// Things the walker cannot pass through, or can stand on. Each returns the height of its top
// at a point (or -Infinity when the point is outside it). Low tops and ramps can be climbed.
export class Solids {
  constructor(cell = 20) { this.cell = cell; this.map = new Map(); this.count = 0; }

  _add(s) {
    const c = this.cell, out = this.mask, fn = s.fn;
    if (out) s.fn = (x, z) => (out(x, z) ? -Infinity : fn(x, z)); // see Ctx.trim
    for (let ix = Math.floor((s.minx + 4000) / c); ix <= Math.floor((s.maxx + 4000) / c); ix++)
      for (let iz = Math.floor((s.minz + 4000) / c); iz <= Math.floor((s.maxz + 4000) / c); iz++) {
        const key = ix * 4096 + iz;
        let l = this.map.get(key);
        if (!l) this.map.set(key, (l = []));
        l.push(s);
      }
    this.count++; return s;
  }
  remove(s) { // what was put up near the visitor goes again (nearby.js)
    const c = this.cell; this.count--; for (let ix = Math.floor((s.minx + 4000) / c); ix <= Math.floor((s.maxx + 4000) / c); ix++) for (let iz = Math.floor((s.minz + 4000) / c); iz <= Math.floor((s.maxz + 4000) / c); iz++) { const l = this.map.get(ix * 4096 + iz), i = l?.indexOf(s) ?? -1; if (i >= 0) l.splice(i, 1); }
  }

  // Oriented box; top runs from y0 at local z = -hd to y1 at z = +hd (equal for a flat top).
  // `thick` makes it a slab that far down from its top, with open space beneath: an upper floor,
  // a flight of stairs, a pier standing on an upper floor. Without it the solid runs to the ground.
  addOBB(cx, cz, hw, hd, a, y0, y1 = y0, thick) {
    const c = Math.cos(a), s = Math.sin(a), R = Math.hypot(hw, hd);
    return this._add({
      minx: cx - R, maxx: cx + R, minz: cz - R, maxz: cz + R, thick,
      fn: (x, z) => {
        const dx = x - cx, dz = z - cz, lx = dx * c - dz * s;
        if (lx < -hw || lx > hw) return -Infinity;
        const lz = dx * s + dz * c;
        if (lz < -hd || lz > hd) return -Infinity;
        return y0 === y1 ? y0 : y0 + ((y1 - y0) * (lz + hd)) / (2 * hd);
      },
    });
  }

  addCustom(cx, cz, R, fn, thick) { this._add({ minx: cx - R, maxx: cx + R, minz: cz - R, maxz: cz + R, fn, thick }); }

  at(x, z) { return this.map.get(Math.floor((x + 4000) / this.cell) * 4096 + Math.floor((z + 4000) / this.cell)) || EMPTY; }

  inside(x, z) { for (const s of this.at(x, z)) if (s.fn(x, z) !== -Infinity) return true; return false; }
}
const EMPTY = [];
