// Upright and level faces that lie in the same place. Where two blocks end in one plane, the graphics chip cannot tell which
// face is in front, and patches of one jump through the other at every step. Before a part of the city is put away, such
// faces are moved a few millimetres apart, each the way it looks: bare masonry goes behind plaster, paint and marble, and
// otherwise the larger behind the smaller, as a wall does behind its details.

const STEP = 0.004, SAME = 0.003, LEAST = 0.1, MOST = 6; // metres between two layers; how close counts as one plane; the smallest overlap that matters; the most layers
const TURNS = 256, DEEP = 1, LONG = 6, LOOSE = 0.3, SLOTS = 1 << 20; // faces are looked up by the way they face, the distance of their plane and the place along it, loosely, as a short face tells its direction only roughly
const BARE = new Set(['brick', 'ashlar', 'stone', 'peperino']);
const C0 = Math.cos(0.3), S0 = Math.sin(0.3); // two faces back to back count as facing one way; the line between the two halves runs where few walls do

// `parts`: what the buffers handed over (see GeoBuf.seal), each with the `name` of its material: their corners are moved in place.
export function apart(parts) {
  let n = 0; for (const p of parts) n += p.idx.length / 3;
  const part = new Uint16Array(n), first = new Uint32Array(n), many = new Uint8Array(n), size = new Float32Array(n), layers = new Uint8Array(n), F = new Float64Array(n * 7); // F: normal x, z; distance of the plane; reach along it and in height
  let k = 0;
  parts.forEach(({ pos, idx }, w) => {
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t]; if (idx[t + 1] !== a + 1 || idx[t + 2] !== a + 2) continue; // part of a curved sheet
      const four = idx[t + 3] === a && idx[t + 4] === a + 2 && idx[t + 5] === a + 3, c = four ? 4 : 3, o = a * 3; if (four) t += 3;
      const b = o + (four ? 3 : 0), d = o + (four ? 9 : 3), e = o + 6; // the two diagonals of a quad, two sides of a triangle
      const ux = pos[e] - pos[o], uy = pos[e + 1] - pos[o + 1], uz = pos[e + 2] - pos[o + 2], vx = pos[d] - pos[b], vy = pos[d + 1] - pos[b + 1], vz = pos[d + 2] - pos[b + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 0.02 || (Math.abs(ny) > 0.02 * l && Math.abs(ny) < 0.9999 * l)) continue;
      if (Math.abs(ny) > 0.5 * l) { // a level face: x takes the place of the reach along the wall, z that of the height
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0, q = o; i < c; i++, q += 3) { const x = pos[q], z = pos[q + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        if (x1 - x0 < LEAST || z1 - z0 < LEAST) continue;
        const f = k * 7; F[f] = F[f + 1] = 0; F[f + 2] = pos[o + 1]; F[f + 3] = x0; F[f + 4] = x1; F[f + 5] = z0; F[f + 6] = z1;
        part[k] = w; first[k] = a; many[k] = c + ((ny > 0) === four ? 8 : 0); size[k] = l; k++; continue;
      }
      let h = Math.sqrt(nx * nx + nz * nz); const back = nx * C0 + nz * S0 < 0; if (back) h = -h;
      const X = nx / h, Z = nz / h; let t0 = Infinity, t1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0, q = o; i < c; i++, q += 3) { const u = pos[q + 2] * X - pos[q] * Z, y = pos[q + 1]; if (u < t0) t0 = u; if (u > t1) t1 = u; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (t1 - t0 < LEAST || y1 - y0 < LEAST) continue;
      const f = k * 7; F[f] = X; F[f + 1] = Z; F[f + 2] = pos[o] * X + pos[o + 2] * Z; F[f + 3] = t0; F[f + 4] = t1; F[f + 5] = y0; F[f + 6] = y1;
      part[k] = w; first[k] = a; many[k] = c + (back !== four ? 8 : 0); size[k] = l; k++; // the 8 says that it looks along that normal, not against it
    }
  });
  // Do two faces that share a plane truly overlap? They do unless some edge of one has the whole other beyond it.
  const P = [new Float64Array(8), new Float64Array(8)];
  const flat = (i, out, X, Z) => { const { pos } = parts[part[i]], c = many[i] & 7; for (let n = 0, q = first[i] * 3; n < c; n++, q += 3) { out[n * 2] = X || Z ? pos[q + 2] * X - pos[q] * Z : pos[q]; out[n * 2 + 1] = X || Z ? pos[q + 1] : pos[q + 2]; } return c; };
  const clear = (a, n, b, m) => {
    let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += a[i * 2] * a[j * 2 + 1] - a[j * 2] * a[i * 2 + 1]; }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = a[j * 2] - a[i * 2], ey = a[j * 2 + 1] - a[i * 2 + 1], l = Math.sqrt(ex * ex + ey * ey) * (area < 0 ? -1 : 1); if (Math.abs(l) < 1e-6) continue;
      let far = -Infinity; for (let p = 0; p < m; p++) { const v = (ex * (b[p * 2 + 1] - a[i * 2 + 1]) - ey * (b[p * 2] - a[i * 2])) / l; if (v > far) far = v; }
      if (far < LEAST * 0.5) return true;
    }
    return false;
  };
  const slot = (a, d, t) => (Math.imul(a, 73856093) ^ Math.imul(d, 19349663) ^ Math.imul(t, 83492791)) >>> 12, heads = new Int32Array(SLOTS).fill(-1);
  let next = new Int32Array(k * 2), who = new Int32Array(k * 2), held = 0;
  const bare = parts.map((p) => (BARE.has(p.name) ? 0 : 1));
  const order = new Uint32Array(k).map((_, i) => i).sort((a, b) => bare[part[a]] - bare[part[b]] || size[b] - size[a] || a - b);
  for (const i of order) {
    const f = i * 7, X = F[f], Z = F[f + 1], D = F[f + 2], t0 = F[f + 3], t1 = F[f + 4], y0 = F[f + 5], y1 = F[f + 6], way = many[i] & 8;
    const level = !X && !Z, turn = level ? -9 : ((Math.atan2(Z, X) + Math.PI) / Math.PI) * TURNS, m0 = Math.floor((level ? t0 : t0 - LOOSE) / LONG), m1 = Math.floor((level ? t1 : t1 + LOOSE) / LONG); let layer = 0, mine = 0;
    const v0 = level ? Math.floor(y0 / LONG) : 0, v1 = level ? Math.floor(y1 / LONG) : 0; // level faces are sorted by z as well, and closely by height
    const deep = level ? 0.05 : DEEP, slack = level ? 0.1 : LOOSE;
    for (let a = Math.floor(turn - 0.1); a <= Math.floor(turn + 0.1); a++) for (let d = Math.floor(D / deep - slack); d <= Math.floor(D / deep + slack); d++) for (let m = m0; m <= m1; m++) for (let v = v0; v <= v1; v++) {
      for (let e = heads[slot(a, d, m + v * 4099)]; e >= 0; e = next[e]) {
        const j = who[e], g = j * 7; if (F[g + 5] > y1 - LEAST || F[g + 6] < y0 + LEAST || F[g + 3] > t1 - LEAST || F[g + 4] < t0 + LEAST) continue;
        if (level) { if (F[g] || F[g + 1] || Math.abs(F[g + 2] - D) > SAME) continue; } else {
        if (Math.abs(X * F[g + 1] - Z * F[g]) > 0.003 || X * F[g] + Z * F[g + 1] <= 0) continue;
        const mid = (Math.max(F[g + 3], t0) + Math.min(F[g + 4], t1)) / 2; if (Math.abs((D * X - mid * Z) * F[g] + (D * Z + mid * X) * F[g + 1] - F[g + 2]) > SAME) continue; }
        const need = (many[j] & 8) === way ? layers[j] + 1 : layers[j] ? 0 : 1; if (need <= layer) continue;
        mine = mine || flat(i, P[0], X, Z); const other = flat(j, P[1], X, Z); if (!clear(P[0], mine, P[1], other) && !clear(P[1], other, P[0], mine)) layer = need; // back to back, one step is enough
      }
    }
    if (layer) {
      layer = layers[i] = Math.min(layer, MOST);
      const { pos } = parts[part[i]], s = way ? STEP * layer : -STEP * layer; for (let c = many[i] & 7, q = first[i] * 3; c > 0; c--, q += 3) { if (level) pos[q + 1] += s; else { pos[q] += X * s; pos[q + 2] += Z * s; } }
    }
    const a = Math.floor(turn), d = Math.floor(D / deep);
    for (let m = Math.floor(t0 / LONG); m <= Math.floor(t1 / LONG); m++) for (let v = v0; v <= v1; v++) {
      if (held === who.length) { const w = new Int32Array(held * 2), x = new Int32Array(held * 2); w.set(who); x.set(next); who = w; next = x; }
      const h = slot(a, d, m + v * 4099); who[held] = i; next[held] = heads[h]; heads[h] = held++;
    }
  }
}
