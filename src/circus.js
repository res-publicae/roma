// The Circus Maximus: how the crowd got in. Arches on the street open on vaulted stairs that rise
// through the seating to the lower walkway, with a shop on each side; from there stepped aisles
// climb between the seats. At the curved end stands the triple Arch of Titus.
import { box, statue } from './geobuf.js';
import { bay } from './facade.js';
import { frieze } from './cella.js';
import { GFX } from './device.js';

export const HALF = 1.5, GAP = 8.7, FOOT = 65; // half width of a stair; half width of the arch's opening; where the steps begin
const PIER = 1.3, ROOM = 60.6, AISLE = 0.65, EVERY = 9, BALK = 0.85;

// What bay `k` (counted from the starting gates) holds at street level
export const bayKind = (k, n) => (k < 6 || k > n - 5 ? null : k % EVERY === 0 ? 'way' : k % EVERY === 1 || k % EVERY === EVERY - 1 ? 'shop' : null);

// g: { r0, r1, zA, w (bay length), n, rows: [[r where the row ends, y]], walk, profY(s), pod, seatTop, top }
export function circusWays(ctx, g) {
  const B = ctx.bufs, { r0, r1, zA, w, n, rows, walk, seatTop } = g, da = r1 - r0, R = (s) => r0 + s * da, S = (r) => (r - r0) / da;
  const W0 = R(rows[walk[0] - 1][0]), W1 = R(rows[walk[0]][0]), Y = rows[walk[0]][1]; // the lower walkway: its two edges and its height
  const floor = (r) => (r <= W1 ? Y : r >= FOOT ? 0.04 : (Y * (FOOT - r)) / (FOOT - W1));
  let OUT = r1; for (const [s, y] of rows) if (R(s) > W1 && y - floor(R(s)) > 3.4) { OUT = R(s); break; } // the stair comes out from under the seats here
  const crown = (r) => floor(OUT) + 2.95 + ((r - OUT) * (6.15 - floor(OUT) - 2.95)) / (r1 - PIER - OUT), zc = (k) => zA + (k + 0.5) * w;
  const steps = Math.round(Y / 0.3), nv = GFX.lean ? 6 : 10;
  const kindAt = (lz) => bayKind(Math.floor((lz - zA) / w), n);

  // one side of the Circus; the frame is turned so that x is the distance from the middle of the track
  const vault = (z, x0, x1, c0, c1, buf) => {
    for (let k = 0; k < nv; k++) {
      const a = (Math.PI * k) / nv, b = (Math.PI * (k + 1)) / nv, P = (t, x, c) => [x, c - HALF + HALF * Math.sin(t), z + HALF * Math.cos(t)];
      buf.quad(P(a, x1, c1), P(a, x0, c0), P(b, x0, c0), P(b, x1, c1));
    }
  };
  const side = (z, e, x0, x1, f0, f1, c0, c1, buf, inset = 0) => { // a wall of the passage, seen from inside
    const v = z + e * (HALF - inset), Q = [[x0, f0, v], [x1, f1, v], [x1, c1, v], [x0, c0, v]]; if (e > 0) Q.reverse(); buf.quad(...Q);
  };
  const way = (z) => {
    const x1 = r1 - PIER;
    B.paving.quad([FOOT, 0.04, z + HALF], [r1, 0.04, z + HALF], [r1, 0.04, z - HALF], [FOOT, 0.04, z - HALF]);
    const dx = (FOOT - W1) / steps, dy = Y / steps;
    for (let k = 0; k < steps; k++) {
      const x = FOOT - k * dx, y0 = k * dy, y1 = y0 + dy;
      B.travertine.quad([x, y0, z + HALF], [x, y0, z - HALF], [x, y1, z - HALF], [x, y1, z + HALF]);
      B.travertine.quad([x - dx, y1, z + HALF], [x, y1, z + HALF], [x, y1, z - HALF], [x - dx, y1, z - HALF]);
    }
    for (const e of [-1, 1]) {
      const c = (x) => crown(x) - HALF;
      side(z, e, OUT, FOOT, floor(OUT) - 0.3, -0.3, c(OUT), c(FOOT), B.ashlar); side(z, e, FOOT, x1, 0, 0, c(FOOT), c(x1), B.ashlar);
      side(z, e, OUT, FOOT, floor(OUT) - 0.3, -0.3, floor(OUT) + 1.0, 1.0, B.porfido, 0.02); // painted dado
      let x = W1; // where it lies open among the seats: the cut sides, with a rail along the top
      for (const [s, y] of rows) {
        const o = Math.min(R(s), OUT); if (R(s) <= W1 + 0.01) continue; if (o <= x) break;
        side(z, e, x, o, floor(x) - 0.3, floor(o) - 0.3, y, y, B.travertine);
        box(B.fine, x, o, y - 0.02, y + BALK, z + e * (HALF + 0.13) - 0.13, z + e * (HALF + 0.13) + 0.13); x = o;
      }
    }
    vault(z, OUT, x1, crown(OUT), crown(x1), B.stucco);
    const yt = g.profY(S(OUT) + 0.002) + BALK; // the wall over the opening
    for (let k = 0; k < nv; k++) {
      const a = (Math.PI * k) / nv, b = (Math.PI * (k + 1)) / nv, P = (t) => [OUT, crown(OUT) - HALF + HALF * Math.sin(t), z + HALF * Math.cos(t)], p = P(a), q = P(b);
      B.fine.quad(q, p, [OUT, yt, p[2]], [OUT, yt, q[2]]);
    }
    box(B.fine, OUT, OUT + 0.26, yt - BALK, yt, z - HALF - 0.26, z + HALF + 0.26);
  };
  const shop = (z, k) => {
    const x1 = r1 - PIER, c = 6.15;
    B.paving.quad([ROOM, 0.04, z + HALF], [r1, 0.04, z + HALF], [r1, 0.04, z - HALF], [ROOM, 0.04, z - HALF]);
    for (const e of [-1, 1]) side(z, e, ROOM, x1, 0, 0, c - HALF, c - HALF, B.ashlar);
    vault(z, ROOM, x1, c, c, B.stucco);
    B.ashlar.quad([ROOM, 0, z + HALF], [ROOM, 0, z - HALF], [ROOM, c, z - HALF], [ROOM, c, z + HALF]);
    box(B.stucco, x1 - 1.0, x1 - 0.4, 0, 0.95, z - HALF, z + 0.35); box(B.fine, x1 - 1.05, x1 - 0.35, 0.95, 1.01, z - HALF, z + 0.4);
    for (const y of [1.1, 1.8, 2.5]) box(B.wood, ROOM, ROOM + 0.45, y, y + 0.05, z - 1.35, z + 1.35, { bottom: true });
    for (let i = 0; i < 7; i++) { const y = [1.15, 1.85, 2.55][i % 3], d = 0.11 + 0.05 * ((i * 7 + k) % 3), v = z - 1.1 + i * 0.36; box(i % 2 ? B.brick : B.wood, ROOM + 0.1, ROOM + 0.1 + d * 2, y, y + 0.22 + d, v - d, v + d); }
    for (let i = 0; i < 3; i++) box(B.wood, ROOM + 0.6 + (i % 2) * 0.1, ROOM + 1.2, 0.04, 0.5 + 0.2 * i, z + 0.2 + i * 0.42 - 0.18, z + 0.2 + i * 0.42 + 0.18); // baskets and crates
  };
  // steps cut between the seats: half as high as a row, one to each row
  const aisle = (z) => {
    for (let r = 0; r < rows.length; r++) {
      const x = r ? R(rows[r - 1][0]) : R(0.03), y1 = rows[r][1], y0 = r ? rows[r - 1][1] : g.pod;
      box(B.travertine, x - 0.38, x + 0.01, y0, (y0 + y1) / 2, z - AISLE, z + AISLE);
    }
  };
  for (const s of [-1, 1]) {
    ctx.push(0, 0, s > 0 ? 0 : Math.PI);
    for (let k = 0; k < n; k++) {
      const kind = bayKind(k, n), z = s * zc(k);
      if (kind === 'way') way(z); else if (kind === 'shop') { shop(z, k); aisle(z); }
    }
    ctx.pop();
  }

  // walking: hollow under the seats in the ways and shops, seats overhead
  const off = (lz) => Math.abs(((lz - zA) / w - Math.floor((lz - zA) / w) - 0.5) * w);
  const under = (r, lz, side) => { // null: solid seating; -1: a wall or furniture; else the height of the floor
    if (lz < zA || lz > zA + n * w) return null;
    const k = Math.floor((lz - zA) / w), kind = bayKind(k, n), t = side * (lz - zc(k));
    if (!kind || Math.abs(t) > HALF) return null;
    const wall = Math.abs(t) > HALF - 0.22; // keeps the eye off the plaster
    if (kind === 'way') return r < W1 ? null : wall ? -1 : floor(r);
    if (r < ROOM) return null;
    return wall || r < ROOM + (t > 0 ? 1.2 : 0.6) || (t < 0.4 && r > r1 - PIER - 1.1 && r < r1 - PIER - 0.3) ? -1 : 0.04;
  };
  const rail = (r, lz, lx) => { // rails that stop you: the front of the seats, the walkways' edges, round each stair head
    if (r < r0 + 0.25) return 0.95;
    const kind = lz < zA + n * w ? kindAt(lz) : null, o = off(lz);
    if (!(kind === 'shop' && o < AISLE)) for (const i of walk) { if (i === walk[0] && g.free(lx, lz)) continue; const e = R(rows[i - 1][0]); if (r >= e && r < e + 0.2) return BALK; }
    if (kind === 'way' && ((r > W1 && r < OUT + 0.26 && o >= HALF && o < HALF + 0.26) || (r >= OUT && r < OUT + 0.26 && o < HALF))) return BALK;
    return 0;
  };
  return { under, rail, W0, OUT, aisleAt: (lz) => kindAt(lz) === 'shop' && off(lz) < AISLE };
}

// The ribs of the seating with the stair openings cut out: calls sweep(ribs, from s, to s) for each stretch
export function cutRibs(ribs, g, OUT, W1s, sweepPart) {
  let run = [ribs[0]];
  for (let i = 0; i < ribs.length - 1; i++) {
    const a = ribs[i], b = ribs[i + 1], straight = a.nz === 0 && Math.abs(b.nz) < 1e-9 && a.z0 !== b.z0, k = Math.round((Math.min(a.z0, b.z0) - g.zA) / g.w);
    if (straight && bayKind(k, g.n) === 'way') {
      const m = (a.z0 + b.z0) / 2, d = Math.sign(b.z0 - a.z0) * HALF, p = { ...a, z0: m - d, z1: m - d }, q = { ...a, z0: m + d, z1: m + d };
      run.push(p); sweepPart(run, 0, 1); sweepPart([p, q], 0, W1s); sweepPart([p, q], (OUT - g.r0) / (g.r1 - g.r0), 1); run = [q];
    }
    run.push(b);
  }
  sweepPart(run, 0, 1);
}

// The Arch of Titus of AD 81 in the middle of the curved end: 17 m wide and 15 deep, three passages,
// four free columns 10 m high on the side of the track, and a bronze chariot. Only fragments survive.
export function archTitusCircus(ctx, z, quadriga) {
  const B = ctx.bufs, W = GAP + 0.04, D = 7.5, P = 1, C = P + 1.4, yc = C + 10, ya = yc + 1.7, h = ya + 5.2, x1 = 4.3;
  ctx.push(0, z, Math.PI); // front (+z) to the track
  box(B.travertine, -W, W, 0, P, -D, D + 2.4); ctx.solid(-W, W, -D, D + 2.4, P);
  for (let k = 0; k < 3; k++) for (const [a, b] of [[D + 2.4, D + 2.4 + 0.4 * (3 - k)], [-D - 0.4 * (3 - k), -D]]) box(B.travertine, -W, W, 0, 0.25 * (k + 1), a, b);
  ctx.solid(-W, W, D + 2.4, D + 3.6, P, 0); ctx.solid(-W, W, -D - 1.2, -D, 0, P);
  for (const s of [-1, 1]) for (const [a, b, cr] of [[-W, -x1, 0.55], [-x1, x1, 0.86], [x1, W, 0.55]]) bay(ctx, [a, s * D], [b, s * D], P, yc, [0, 0], { mat: 'fine', open: true, noSolid: true, depth: D, crown: cr, pil: false, cornice: false, archivolt: true });
  const rc = 2 * x1 * 0.28, rs = (W - x1) * 0.28, xs = (W + x1) / 2;
  for (const s of [-1, 1]) for (const [a, b] of [[rc, xs - rs], [xs + rs, W]]) ctx.solid(Math.min(s * a, s * b), Math.max(s * a, s * b), -D, D, h);
  for (const s of [-1, 1]) {
    for (const x of [(rc + xs - rs) / 2, (xs + rs + W) / 2 - 0.1]) {
      box(B.fine, s * x - 0.72, s * x + 0.72, P, C, D + 0.35, D + 1.8); ctx.column(s * x, C, D + 1.08, 10, 1.05, 0, true);
      box(B.fine, s * x - 0.5, s * x + 0.5, P, yc, -D - 0.22, -D); // pilasters towards the street
      if (x > 5) statue({ fine: B.cast, bronze: B.cast, gold: B.cast }, s * x, ya, D + 1.0, 2.6, 0, s > 0 ? 'captain' : 'general'); // the inscription lies between them
    }
    const panel = B.relief; // spoils and triumph between the columns
    box(B.fine, s * xs - 1.5, s * xs + 1.5, P + 7.3, P + 7.5, D, D + 0.2); panel.quad([s * xs - 1.4, P + 7.5, D + 0.05], [s * xs + 1.4, P + 7.5, D + 0.05], [s * xs + 1.4, P + 9.6, D + 0.05], [s * xs - 1.4, P + 9.6, D + 0.05]); box(B.fine, s * xs - 1.5, s * xs + 1.5, P + 9.6, P + 9.8, D, D + 0.2);
  }
  for (const [o, y0, y1] of [[1.75, yc, yc + 0.6], [1.7, yc + 0.6, yc + 1.15], [2.0, yc + 1.15, yc + 1.4], [2.3, yc + 1.4, ya]]) box(B.fine, -W, W, y0, y1, -D - o * 0.35, D + o, { bottom: true });
  box(B.fine, -W, W, ya, h, -D, D); for (const [o, y0, y1] of [[0.25, ya, ya + 0.4], [0.25, h - 0.55, h - 0.25], [0.5, h - 0.25, h]]) box(B.fine, -W - 0, W, y0, y1, -D - o, D + o, { bottom: true });
  frieze(ctx, 'SENATVS POPVLVSQVE ROMANVS', D + 0.02, h - 2.4, h - 1.1, 13); frieze(ctx, 'IMP TITO CAESARI DIVI VESPASIANI F', D + 0.02, ya + 1.0, ya + 2.2, 13);
  quadriga({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, h, 0.5, 1.5, 'imperator');
  ctx.pop();
}
