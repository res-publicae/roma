// Outlines of houses, blocks and courts.
// An outline is a list of corners { x, z, on }: `on` says what the side from here to the next corner faces. 'street', 'court'
// and 'gap' (the passage into a court) are open sides; 'party' is shared with a neighbour, 'cut' runs through the middle of a house.
export const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2;
export const middle = (p) => { let x = 0, z = 0; for (const a of p) { x += a.x; z += a.z; } return [x / p.length, z / p.length]; };
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].z > z !== p[j].z > z && x < ((p[j].x - p[i].x) * (z - p[i].z)) / (p[j].z - p[i].z) + p[i].x) c = !c; return c; };
export const gapTo = (p, x, z) => p.reduce((m, a, i) => { const b = p[(i + 1) % p.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(m, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); }, Infinity);
export const dice = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }; // chance that depends on the place alone
export const round = (p) => { const n = p.length; return area(p) > 0 ? p.map((_, j) => ({ ...p[n - 1 - j], on: p[(2 * n - 2 - j) % n].on })) : p; }; // seen from the street, each side runs from left to right
// The part of a convex outline where f(x, z) = a x + b z + c is not negative; the new side is marked `on`.
export function clip(p, [a, b, c], on) {
  const out = [], f = (q) => a * q.x + b * q.z + c;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], u = f(A), v = f(B), t = u / (u - v), m = { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t };
    if (u >= 0) { out.push(A); if (v < 0) out.push({ ...m, on }); } else if (v >= 0) out.push({ ...m, on: A.on });
  }
  const q = out.filter((A, i) => { const B = out[(i + 1) % out.length]; return Math.hypot(A.x - B.x, A.z - B.z) > 0.02; });
  return q.length > 2 && Math.abs(area(q)) > 0.05 ? q : null;
}
// Metres in from the side that starts at corner i, as a line to clip with.
export const inward = (p, i) => { const A = p[i], B = p[(i + 1) % p.length], l = Math.hypot(B.x - A.x, B.z - A.z), a = (B.z - A.z) / l, b = -(B.x - A.x) / l; return [a, b, -a * A.x - b * A.z]; };
export const less = (f, g) => [f[0] - g[0], f[1] - g[1], f[2] - g[2]];
// Cuts an outline with corners that point inwards into convex parts, each cut halving such a corner.
export function convex(p, depth = 0) {
  const n = p.length; if (depth > 14) return [p];
  for (let i = 0; i < n; i++) {
    const A = p[(i + n - 1) % n], B = p[i], C = p[(i + 1) % n], u = [B.x - A.x, B.z - A.z], v = [C.x - B.x, C.z - B.z], lu = Math.hypot(...u), lv = Math.hypot(...v);
    if (n < 4 || (u[0] * v[1] - u[1] * v[0]) / (lu * lv) < 0.03) continue; // turns outwards, or hardly at all
    let d = [u[0] / lu - v[0] / lv, u[1] / lu - v[1] / lv]; const ld = Math.hypot(...d); if (ld < 1e-6) continue; d = [d[0] / ld, d[1] / ld];
    let best = Infinity, at = -1, where; // the side the cut meets first
    for (let k = 1; k < n - 1; k++) {
      const P = p[(i + k) % n], Q = p[(i + k + 1) % n], e = [Q.x - P.x, Q.z - P.z], det = d[0] * -e[1] + d[1] * e[0]; if (Math.abs(det) < 1e-9) continue;
      const rx = P.x - B.x, rz = P.z - B.z, t = (rx * -e[1] + rz * e[0]) / det, s = (d[0] * rz - d[1] * rx) / det;
      if (t > 0.05 && s >= -1e-6 && s <= 1 + 1e-6 && t < best) { best = t; at = k; where = { x: B.x + d[0] * t, z: B.z + d[1] * t }; }
    }
    if (at < 0) continue;
    const one = [], two = [{ ...where, on: p[(i + at) % n].on }];
    for (let k = 0; k <= at; k++) one.push(p[(i + k) % n]); one.push({ ...where, on: 'cut' });
    for (let k = at + 1; k < n; k++) two.push(p[(i + k) % n]); two.push({ ...B, on: 'cut' });
    return [...convex(one, depth + 1), ...convex(two, depth + 1)].filter((q) => q.length > 2 && Math.abs(area(q)) > 0.5);
  }
  return [p];
}
// How wide an outline without inner corners is where it is narrowest.
export const breadth = (p) => Math.min(...p.map((_, i) => { const g = inward(p, i); return Math.max(...p.map((v) => g[0] * v.x + g[1] * v.z + g[2])); }));
// 'gate' is the side towards a passage that the house reaches over: a wall below, but the roof runs on across it.
export const open = (on) => on === 'street' || on === 'court' || on === 'gap';
