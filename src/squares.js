import { apart } from './apart.js';

// What is done with each batch of finished shapes before it is put away (areas.js). It needs nothing but numbers, so that it
// can run beside the building, on another core (worker.js), or in the page itself where that is not to be had.

const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
export const squeeze = async (parts, way) => new Response(new Blob(parts).stream().pipeThrough(way)).arrayBuffer();

// `list`: one entry for every material and square, { name, key, fx, fz, pos, nrm, uv, idx }. Gives back the reach of each and its
// thinned version, and the squares' parcels.
export async function sortOut(list, { least, wide, pack }) {
  apart(list);
  const out = list.map((c) => ({ name: c.name, key: c.key, fx: c.fx, fz: c.fz, n: c.idx.length / 3, box: reach(c.pos), thin: thinOut(c, least ** 2, wide) }));
  const share = new Map(); for (const c of list) { if (!share.has(c.key)) share.set(c.key, []); share.get(c.key).push([c.name, [c.pos, c.uv, c.idx, c.nrm]]); }
  const parcels = [];
  for (const [key, of] of share) {
    share.delete(key);
    if (!pack) { parcels.push([key, { list: of }]); continue; }
    const what = of.map(([name, parts]) => [name, parts.map((a) => [a.BYTES_PER_ELEMENT === 1 ? 'Int8' : a instanceof Float32Array ? 'Float32' : a.BYTES_PER_ELEMENT === 2 ? 'Uint16' : 'Uint32', a.length])]);
    parcels.push([key, { what, data: await squeeze(of.flatMap(([, parts]) => parts.map(bytes)), new CompressionStream('deflate-raw')) }]);
  }
  return { out, parcels };
}

function reach(p) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; if (p[i + 1] > y1) y1 = p[i + 1]; }
  return [x0, x1, z0, z1, y1];
}

// Keeps the triangles with a side long enough to matter from afar.
function thinOut({ pos, nrm, uv, idx }, least, w) {
  const map = new Int32Array(pos.length / 3).fill(-1), keep = [], from = [];
  const side = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (side(a, b) < least && side(b, c) < least && side(c, a) < least) continue;
    for (const i of [a, b, c]) { if (map[i] < 0) { map[i] = from.length; from.push(i); } keep.push(map[i]); }
  }
  if (!keep.length) return null;
  const n = from.length, P = new Float32Array(n * 3), N = new nrm.constructor(n * w), U = new Float32Array(n * 2);
  from.forEach((i, k) => { for (let j = 0; j < 3; j++) P[k * 3 + j] = pos[i * 3 + j]; for (let j = 0; j < w; j++) N[k * w + j] = nrm[i * w + j]; U[k * 2] = uv[i * 2]; U[k * 2 + 1] = uv[i * 2 + 1]; });
  return [P, U, Uint32Array.from(keep), N];
}

// Everything in an answer that can be handed from one core to the other without copying.
export const loose = ({ out, parcels }) => [...out.flatMap((o) => (o.thin ? o.thin.map((a) => a.buffer) : [])), ...parcels.flatMap(([, p]) => (p.data ? [p.data] : p.list.flatMap(([, parts]) => parts.map((a) => a.buffer))))];
