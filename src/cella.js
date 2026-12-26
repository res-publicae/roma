import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, limb, statue } from './geobuf.js';
import { frame, fbox, q } from './facade.js';
import { panel } from './curia.js';
import { LETTERS, WIDE } from './forum.js';

// The inside of a temple: one tall room (the cella) behind the great bronze doors, with marble
// walls, a coffered ceiling and the god's statue on a base against the far wall. What is known of
// each temple (columns, niches, an apse, who was worshipped) is given in `cult`, in sites.js:
//   who     the statues on the base, left to right          h      their height, or a share of the room's
//   gilt    gilded instead of marble                        order  'columns' free-standing on a plinth, or pilasters
//   tint    colour of the columns                           niches statues in the side walls (roles, in turn)
//   floor   'floor' (circles and lozenges), 'squares', 'cubes' or 'mosaic'
//   apse    a half-domed recess for the statue              wall, panel  marbles of the walls
//   extra   anything else kept there: a name from EXTRAS, or a function (ctx, room)
export const WALL = 0.7; // the front wall, as deep as the doorway in it
const both = [-1, 1];

// Bronze leaves standing open into the room, hinged at the edges of a doorway 2 * dw wide.
function leaves(B, dw, dh, y, z) {
  for (const s of both) {
    const a = s * (dw + 0.03), b = s * (dw + 0.17), l = Math.min(a, b), r = Math.max(a, b), z0 = z - dw + 0.05, z1 = z - 0.02;
    box(B.door, l, r, y + 0.05, y + dh - 0.04, z0, z1, { bottom: true });
    for (let k = 0; k < 4; k++) {
      const v0 = y + dh * (0.04 + k * 0.24), v1 = v0 + dh * 0.2, m = dw * 0.13;
      box(B.door, l - 0.04, r + 0.04, v0, v1, z0 + m, z1 - m, { bottom: true });
      box(B.door, l - 0.08, r + 0.08, v0 + m, v1 - m, z0 + 2 * m, z1 - 2 * m, { bottom: true });
      for (let j = 0; j < 5; j++) { const zz = z0 + 0.1 + (j * (z1 - z0 - 0.2)) / 4; box(B.gold, l - 0.05, r + 0.05, v0 - dh * 0.024, v0 - dh * 0.012, zz - 0.05, zz + 0.05, { bottom: true }); }
    }
  }
}

// A tall bronze lamp stand with a burning bowl, h metres to the flame.
function lampStand(ctx, x, y, z, h, light, flames) {
  const B = ctx.bufs;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832 + 0.5; limb(B.bronze, [x + Math.cos(a) * h * 0.16, y, z + Math.sin(a) * h * 0.16], [x, y + h * 0.14, z], 0.028); }
  limb(B.bronze, [x, y + h * 0.12, z], [x, y + h - 0.1, z], 0.034);
  for (const v of [0.14, 0.5, 0.86]) box(B.bronze, x - 0.06, x + 0.06, y + h * v - 0.04, y + h * v + 0.04, z - 0.06, z + 0.06, { bottom: true });
  box(B.bronze, x - 0.2, x + 0.2, y + h - 0.1, y + h, z - 0.2, z + 0.2, { bottom: true });
  for (const [dx, dz, k] of [[0, 0, 1], [0.11, 0.05, 0.7], [-0.1, -0.06, 0.75]]) {
    const g = new THREE.LatheGeometry([[0.05, 0], [0.075, 0.08], [0.045, 0.22], [0, 0.36]].map(([r, v]) => new THREE.Vector2(r * k, v * k)), 8);
    g.translate(x + dx, y + h, z + dz); g.applyMatrix4(ctx.matrix); flames.push(g);
  }
  ctx.solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2, y + h);
  ctx.fires.push([...ctx.toWorld(x, y + h + 0.5, z), light, 30]);
}
function burn(ctx, flames) { const m = new THREE.Mesh(mergeGeometries(flames), ctx.M.lampFlame); m.castShadow = false; ctx.extras.push(m); }

// A moulded pedestal; returns the height of its top.
function pedestal(ctx, x0, x1, z0, z1, y, h, mat) {
  const B = ctx.bufs, k = Math.min(0.2, h * 0.14);
  box(mat, x0, x1, y, y + h - 0.02, z0, z1); // its top lies under the moulding's
  for (const [e, a, b] of [[k, 0, k * 1.2], [k * 0.5, k * 1.2, k * 1.7], [k * 0.6, h - k * 1.5, h - k * 0.9], [k, h - k * 0.9, h]]) box(B.inner, x0 - e, x1 + e, y + a, y + b, z0 - e, z1 + e, { bottom: true });
  ctx.solid(x0 - k, x1 + k, z0 - k, z1 + k, y + h);
  return y + h;
}

// The room: from -a to a, from its back wall z0 to the inside of the front wall z1, floor y,
// ceiling ct, entered from +z by a door 2 * dw by dh.
export function cella(ctx, { a, z0, z1, y, ct, dw, dh, cult }) {
  const B = ctx.bufs, H = ct - y, D = z1 - z0, big = H > 9, wall = B[cult.wall ?? 'inner'], pan = B[cult.panel ?? 'pavon'], flames = [];
  const cols = cult.order === 'columns' && a > 4, plinth = cols ? Math.min(1.4, H * 0.09) : 0, pj = cols ? Math.min(2, a * 0.17) : 0.24; // how far the order stands out
  const hc = H * (big ? 0.6 : 0.74), y1 = y + hc, eh = Math.max(0.35, H * 0.05);     // the order's top, and its entablature
  const ra = cult.apse ? Math.min(a * 0.62, D * 0.26) : 0, da = ra * 0.8, zb = z0 + da; // the wall the apse opens in
  const L = z1 - zb, g = {
    left: frame([-a, zb], [-a, z1], 0, [0, (zb + z1) / 2], true), right: frame([a, zb], [a, z1], 0, [0, (zb + z1) / 2], true),
    back: frame([-a, zb], [a, zb], 0, [0, (zb + z1) / 2], true), front: frame([-a, z1], [a, z1], 0, [0, (zb + z1) / 2], true) };

  ctx.rooms.push({ at: ctx.toWorld(0, y, z1), a: ctx.rot, depth: D, half: a, height: H, dw }); // for checking: the threshold, which way it faces, its size

  // floor: an inlaid carpet of coloured marble inside a white border
  const e = Math.min(1.1, a * 0.16), yf = y + 0.04;
  B[cult.floor ?? 'floor'].quad([-a + e, yf, z1 - e], [a - e, yf, z1 - e], [a - e, yf, z0], [-a + e, yf, z0]);
  for (const s of both) { const u = s * a, v = s * (a - e); B.tread.quad([Math.min(u, v), yf, z1], [Math.max(u, v), yf, z1], [Math.max(u, v), yf, z0], [Math.min(u, v), yf, z0]); }
  B.tread.quad([-a + e, yf, z1], [a - e, yf, z1], [a - e, yf, z1 - e], [-a + e, yf, z1 - e]);
  B.tread.quad([-dw, yf, z1 + WALL], [dw, yf, z1 + WALL], [dw, yf, z1], [-dw, yf, z1]);

  // openings: the door, the niches between the bays, the mouth of the apse
  const nb = Math.max(2, Math.round(L / Math.min(5, Math.max(2.6, H * 0.36)))), bw = L / nb, nh = Math.min(hc * 0.42, 4.2), nw = Math.min(bw * 0.25, nh * 0.3), nv = y + plinth + hc * 0.16;
  const niches = cult.niches ? Array.from({ length: nb }, (_, i) => ({ u0: (i + 0.5) * bw - nw, u1: (i + 0.5) * bw + nw, v0: nv, v1: nv + nh - nw, rise: nw })) : [];
  const mouth = ra ? { u0: a - ra, u1: a + ra, v0: y, v1: y1 + eh * 1.6 - (big ? 0 : ra * 0.6), rise: Math.min(ra, H * 0.32) } : null;
  const door = { u0: a - dw, u1: a + dw, v0: y, v1: y + dh };
  const sides = [['left', L, niches], ['right', L, niches], ['back', 2 * a, mouth ? [mouth] : []], ['front', 2 * a, [door]]];
  for (const [k, len, ops] of sides) {
    const F = g[k], hits = (u0, u1, v0, v1) => ops.some((o) => u0 < o.u1 + 0.05 && u1 > o.u0 - 0.05 && v0 < o.v1 + (o.rise ?? 0) + 0.05 && v1 > o.v0 - 0.05);
    panel(wall, F, 0, len, y, ct, ops);
    // mouldings that stop at whatever is cut through them
    const strip = (v, h, d, buf = B.inner) => { let u = 0; for (const o of ops) if (v < o.v1 + (o.rise ?? 0) && v + h > o.v0) { if (o.u0 - 0.12 > u) fbox(buf, F, u, o.u0 - 0.12, v, v + h, 0, d); u = o.u1 + 0.12; } if (len > u) fbox(buf, F, u, len, v, v + h, 0, d); };
    if (!plinth || k === 'front' || k === 'back') { strip(y, 0.42, 0.1); strip(y + 0.42, 0.1, 0.05); }
    strip(y1, eh * 0.45, 0.16); strip(y1 + eh * 0.45, eh * 0.3, 0.1); strip(y1 + eh * 0.75, eh * 0.25, 0.34);
    if (big) { strip(ct - eh * 1.1, eh * 0.6, 0.2); strip(ct - eh * 0.5, eh * 0.5, 0.42); } else strip(ct - 0.25, 0.25, 0.2);
    // bays: pilasters below and above, sheets of coloured marble between them
    const n = k === 'left' || k === 'right' ? nb : Math.max(2, Math.round((2 * a) / bw)), w = len / n, pw = Math.min(0.42, w * 0.09);
    for (let i = 0; i <= n; i++) {
      const u = Math.min(len - pw, Math.max(pw, i * w));
      for (const [v0, v1] of [[y + plinth, y1], [y1 + eh, ct - eh]]) {
        if (v1 - v0 < 1 || (v0 > y1 && !big) || hits(u - pw, u + pw, v0, v1)) continue;
        fbox(B.inner, F, u - pw, u + pw, v0, v1, 0, 0.12); fbox(B.inner, F, u - pw * 1.25, u + pw * 1.25, v0, v0 + 0.3, 0, 0.18); fbox(B.gold, F, u - pw * 1.2, u + pw * 1.2, v1 - pw * 1.9, v1 - 0.06, 0, 0.17);
      }
      if (i === n) break;
      const u0 = i * w + pw + 0.22, u1 = (i + 1) * w - pw - 0.22, lo = y + plinth + 0.75, dado = y + plinth + hc * 0.13;
      for (const [v0, v1, buf] of [[lo, dado, B.giallo], [Math.max(dado, lo - 0.3) + 0.3, y1 - 0.45, pan], [y1 + eh + 0.4, ct - eh - 0.45, B.giallo]]) {
        if (v1 - v0 < 0.4 || u1 - u0 < 0.4 || (v0 > y1 && !big)) continue;
        if (!hits(u0, u1, v0, v1)) { fbox(B.inner, F, u0, u1, v0, v1, 0, 0.03); fbox(buf, F, u0 + 0.12, u1 - 0.12, v0 + 0.12, v1 - 0.12, 0, 0.05); }
      }
    }
  }
  // the front wall is as thick as the doorway, whose sides the facade has already drawn
  leaves(B, dw, dh, y, z1);
  niches.forEach((o, i) => { for (const [k, s] of [['left', 1], ['right', -1]]) {
    const F = g[k], um = (o.u0 + o.u1) / 2, N = 10, top = o.v1 + o.rise, P = (j, w) => { const t = Math.PI * (1 - j / N); return [um + nw * Math.cos(t), nw * 0.85 * -Math.sin(t) + w]; };
    for (let j = 0; j < N; j++) { // a round-backed niche with a shell-shaped head
      const [u, w] = P(j, 0), [u2, w2] = P(j + 1, 0); q(pan, F, [u, o.v0, w], [u2, o.v0, w2], [u2, o.v1, w2], [u, o.v1, w]);
      for (let r = 0; r < 4; r++) { const A = (r / 4) * 1.5708, C = ((r + 1) / 4) * 1.5708, X = (uu, ww, t) => [um + (uu - um) * Math.cos(t), o.v1 + nw * Math.sin(t), ww * Math.cos(t)]; q(B.inner, F, X(u, w, A), X(u2, w2, A), X(u2, w2, C), X(u, w, C)); }
      q(B.tread, F, [um, o.v0, 0], [u, o.v0, w], [u2, o.v0, w2], [um, o.v0, 0], 't');
    }
    for (const e2 of both) { const u = um + e2 * (nw + 0.14); fbox(B.inner, F, u - 0.12, u + 0.12, o.v0, top + 0.12, 0, 0.12); }
    fbox(B.inner, F, um - nw - 0.4, um + nw + 0.4, o.v0 - 0.22, o.v0, 0, 0.3); fbox(B.inner, F, um - nw - 0.36, um + nw + 0.36, top + 0.12, top + 0.34, 0, 0.26);
    const p = F.P(um, o.v0, -nw * 0.3); statue(B, p[0], p[1], p[2], (nh - 0.1) * 0.86, (s * Math.PI) / 2, cult.niches[(i + (s > 0 ? 0 : 1)) % cult.niches.length]);
  } });
  if (mouth) { // the apse: a curved wall under a half dome
    const N = 16, M = 6, P = (i, t) => { const f = Math.PI * (1 - i / N); return [ra * Math.cos(f) * Math.cos(t), mouth.v1 + mouth.rise * Math.sin(t), zb - da * Math.sin(f) * Math.cos(t)]; };
    for (let i = 0; i < N; i++) {
      const p = P(i, 0), r = P(i + 1, 0), low = (c, v) => [c[0], v, c[2]], W = (buf, v0, v1) => { const u0 = (i / N) * ra * 3, u1 = ((i + 1) / N) * ra * 3; buf.quadUV(low(p, v0), low(r, v0), low(r, v1), low(p, v1), [u0 / buf.tu, v0 / buf.tv], [u1 / buf.tu, v0 / buf.tv], [u1 / buf.tu, v1 / buf.tv], [u0 / buf.tu, v1 / buf.tv]); };
      W(B.giallo, y, y + hc * 0.13); W(pan, y + hc * 0.13, mouth.v1);
      for (let j = 0; j < M; j++) { const A = (j / M) * 1.5708, C = ((j + 1) / M) * 1.5708; B.coffer.quadUV(P(i, A), P(i + 1, A), P(i + 1, C), P(i, C), [i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]); }
    }
    for (const s of both) { const u = a + s * (ra + 0.35); fbox(B.inner, g.back, u - 0.3, u + 0.3, y, mouth.v1, 0, 0.3); fbox(B.gold, g.back, u - 0.36, u + 0.36, mouth.v1 - 0.6, mouth.v1 - 0.1, 0, 0.36); fbox(B.inner, g.back, u - 0.42, u + 0.42, mouth.v1 - 0.1, mouth.v1 + 0.2, 0, 0.42); }
  }
  // free-standing columns down each side, on a plinth, with their own entablature
  if (cols) {
    const dia = (hc - plinth) / 9.5, zs = zb + 0.02, ze = z1 - Math.max(dw + 0.5, 1.4), len = ze - zs, xi = a - pj;
    for (const s of both) {
      const l = s < 0 ? -a : xi, r = s < 0 ? -xi : a;
      box(B.inner, l, r, y, y + plinth, zs, ze); box(B.inner, l - (s > 0 ? 0.1 : 0), r + (s < 0 ? 0.1 : 0), y + plinth - 0.18, y + plinth, zs, ze + 0.1, { bottom: true }); box(B.inner, l - (s > 0 ? 0.12 : 0), r + (s < 0 ? 0.12 : 0), y, y + 0.24, zs, ze + 0.12);
      ctx.solid(l, r, zs, ze, y + plinth);
      const m = Math.max(2, Math.round(len / bw)), x = s * (xi + dia * 0.72);
      for (let i = 0; i <= m; i++) ctx.column(x, y + plinth, zs + dia * 0.8 + (i * (len - dia * 1.6)) / m, hc - plinth, dia, cult.tint ?? 3, true);
      const x0 = s * (xi + dia * 0.72 - dia * 0.45), bl = Math.min(x0, s * a), br = Math.max(x0, s * a);
      box(B.inner, bl, br, y1, y1 + eh * 0.75, zs, ze, { bottom: true }); box(B.inner, bl - (s > 0 ? 0.3 : 0), br + (s < 0 ? 0.3 : 0), y1 + eh * 0.75, y1 + eh, zs, ze + 0.3, { bottom: true });
    }
  }

  // the god on a base at the far end, an offering table and lamps before it
  const inA = !!ra, room = inA ? ra * 0.8 : a - (cols ? pj + 0.5 : 0.7), nS = cult.who?.length ?? 0;
  let zf = z0 + (inA ? da : 0) + 0.4;
  if (nS) {
    const seated = (r) => ['jove', 'goddess', 'pallas', 'seated', 'saturn', 'pax'].includes(r), sit = cult.who.some(seated), bh = cult.base ?? Math.max(0.8, Math.min(2.4, H * 0.13));
    let h = cult.h ?? Math.min(H * (sit ? 0.52 : 0.42), 9); h = Math.min(h, (room * 2) / nS / (sit ? 0.56 : 0.5));
    const pitch = Math.min((room * 2) / nS, h * (sit ? 0.72 : 0.62)), hw = Math.min(room, (pitch * nS) / 2), dp = Math.min(h * (sit ? 0.72 : 0.42), D * 0.34), zc = inA ? zb - da * 0.32 : z0 + 0.35 + dp / 2;
    const yt = pedestal(ctx, -hw, hw, zc - dp / 2, zc + dp / 2, y, bh, B[cult.baseMat ?? 'giallo']), G = cult.gilt ? { fine: B.gold, bronze: B.gold, gold: B.gold, cast: B.gold } : { fine: B.inner, bronze: B.bronze, gold: B.gold };
    cult.who.forEach((r, i) => statue(G, (i - (nS - 1) / 2) * pitch, yt, zc + (sit ? h * 0.04 : 0), h * (cult.sizes?.[i] ?? 1), 0, r));
    zf = zc + dp / 2;
    const lh = Math.min(2.3, H * 0.24), lx = Math.min(hw + 0.7, room - 0.1);
    for (const s of both) lampStand(ctx, s * lx, y, zf + 0.9, lh, big ? (a > 6 ? 16 : 8) : 7, flames);
    if (D > 9 && a > 2.6) { const t = Math.min(0.9, a * 0.2), zt = zf + Math.min(2.6, D * 0.16); pedestal(ctx, -t, t, zt - t * 0.5, zt + t * 0.5, y, 1.05, B.inner); limb(B.gold, [-t * 0.4, y + 1.05, zt], [-t * 0.4, y + 1.35, zt], 0.07); box(B.gold, t * 0.1, t * 0.6, y + 1.05, y + 1.12, zt - 0.18, zt + 0.18); }
  }
  const extra = typeof cult.extra === 'string' ? EXTRAS[cult.extra] : cult.extra;
  extra?.(ctx, { a: a - (cols ? pj : 0), z0, z1, y, ct, zf, flames });
  if (flames.length) burn(ctx, flames);

  // what stops the walker: walls, the front on either side of the door, its open leaves
  const t = 0.5;
  ctx.solid(-a - t, -a, z0 - t, z1 + WALL, ct); ctx.solid(a, a + t, z0 - t, z1 + WALL, ct); ctx.solid(-a, a, z0 - t, z0, ct);
  if (ra) for (const s of both) ctx.solid(Math.min(s * a, s * ra), Math.max(s * a, s * ra), z0, zb, ct);
  for (const s of both) { ctx.solid(Math.min(s * a, s * dw), Math.max(s * a, s * dw), z1, z1 + WALL, ct); ctx.solid(Math.min(s * dw, s * (dw + 0.18)), Math.max(s * dw, s * (dw + 0.18)), z1 - dw, z1, y + dh); }
}

// The round temples: a ring wall with one door, open inside. r is the inside radius of the wall.
export function rotunda(ctx, { r, t = 0.6, y, ct, dw, dh, cult }) {
  const B = ctx.bufs, N = 40, half = Math.asin(dw / r), at = (rad, f) => [Math.sin(f) * rad, Math.cos(f) * rad], flames = []; // f = 0 at the door, +z
  ctx.rooms.push({ at: ctx.toWorld(0, y, r), a: ctx.rot, depth: 2 * r, half: r, height: ct - y, dw });
  const f = (i) => half + ((2 * Math.PI - 2 * half) * i) / N;
  const curve = (buf, rad, v0, v1, inward) => { for (let i = 0; i < N; i++) { const [x, z] = at(rad, f(i)), [x2, z2] = at(rad, f(i + 1)), u = (f(i) * rad) / buf.tu, u2 = (f(i + 1) * rad) / buf.tu, a = [x, v0, z], b = [x2, v0, z2], c = [x2, v1, z2], d = [x, v1, z], V = [v0 / buf.tv, v1 / buf.tv];
    if (inward) buf.quadUV(b, a, d, c, [u2, V[0]], [u, V[0]], [u, V[1]], [u2, V[1]]); else buf.quadUV(a, b, c, d, [u, V[0]], [u2, V[0]], [u2, V[1]], [u, V[1]]); } };
  const ledge = (buf, r0, r1, v) => { for (let i = 0; i < N; i++) { const a = at(r0, f(i)), b = at(r1, f(i)), c = at(r1, f(i + 1)), d = at(r0, f(i + 1)); buf.quad([a[0], v, a[1]], [b[0], v, b[1]], [c[0], v, c[1]], [d[0], v, d[1]]); } };
  curve(B.fine, r + t, y, ct, false); curve(B.inner, r, y, ct, true);
  for (const [v, h, p] of [[y, 0.45, 0.12], [y + 1.5, 0.16, 0.14], [ct - 0.9, 0.3, 0.14], [ct - 0.35, 0.35, 0.3]]) { curve(B.inner, r - p, v, v + h, true); ledge(B.inner, r - p, r, v + h); }
  curve(B.pavon, r - 0.03, y + 0.55, y + 1.45, true); curve(B[cult.wall ?? 'giallo'], r - 0.03, y + 1.75, ct - 1, true);
  for (let i = 0; i < 12; i++) { const a = Math.PI / 12 + (i * Math.PI) / 6; if (Math.cos(a) * r > 0 && Math.abs(Math.sin(a) * r) < dw + 0.3) continue; ctx.push(...at(r - 0.12, a), a); box(B.inner, -0.22, 0.22, y + 0.45, ct - 0.9, -0.08, 0.1); box(B.gold, -0.27, 0.27, ct - 1.4, ct - 1, -0.13, 0.1, { bottom: true }); ctx.pop(); }
  // the doorway: jambs through the wall, lintel and the wall over it, open leaves
  const zi = Math.cos(half) * r, zo = Math.cos(half) * (r + t) + 0.1, wo = dw * (1 + t / r);
  for (const s of both) { const a = s * dw, b = s * (wo + 0.4); box(B.fine, Math.min(a, b), Math.max(a, b), y, y + dh, zi - 0.05, zo + 0.12); ctx.solid(Math.min(a, b), Math.max(a, b), zi - 0.05, zo + 0.12, ct); ctx.solid(Math.min(s * dw, s * (dw + 0.18)), Math.max(s * dw, s * (dw + 0.18)), zi - dw, zi, y + dh); }
  box(B.fine, -wo - 0.4, wo + 0.4, y + dh, y + dh + 0.45, zi - 0.05, zo + 0.12, { bottom: true }); box(B.fine, -wo - 0.6, wo + 0.6, y + dh + 0.45, y + dh + 0.65, zi - 0.05, zo + 0.35, { bottom: true });
  box(B.fine, -wo, wo, y + dh + 0.6, ct, zi, zo, { top: false }); box(B.tread, -dw, dw, y, y + 0.05, zi - 0.05, zo + 0.12);
  leaves(B, dw, dh, y, zi - 0.03);
  // floor and ceiling
  const disc = (buf, r0, r1, v, up) => { for (let i = 0; i < 48; i++) { const a = at(r0, (i / 48) * 6.2832), b = at(r1, (i / 48) * 6.2832), c = at(r1, ((i + 1) / 48) * 6.2832), d = at(r0, ((i + 1) / 48) * 6.2832), P = (p) => [p[0], v, p[1]]; if (up) buf.quad(P(a), P(b), P(c), P(d)); else buf.quad(P(d), P(c), P(b), P(a)); } };
  disc(B.floor, 0, r - 0.8, y + 0.045, true); disc(B.tread, r - 0.8, r, y + 0.045, true); disc(B.coffer, 0, r, ct - 0.01, false);
  ctx.custom(r + t, (x, z) => { const d = Math.hypot(x, z); return d > r && d < r + t && !(z > 0 && Math.abs(x) < dw) ? ct : -Infinity; });
  if (cult.hearth) { // Vesta had no statue: the fire that never went out burned on a round hearth
    for (const [rad, v0, v1] of [[1.5, 0, 0.3], [1.15, 0.3, 1.0], [1.3, 1.0, 1.15]]) { const g = new THREE.CylinderGeometry(rad, rad, v1 - v0, 28); const m = new THREE.Mesh(g.translate(0, y + (v0 + v1) / 2, 0).applyMatrix4(ctx.matrix), ctx.M.inner); m.castShadow = m.receiveShadow = true; ctx.extras.push(m); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; limb(B.wood, [Math.cos(a) * 0.75, y + 1.2, Math.sin(a) * 0.75], [-Math.cos(a) * 0.25, y + 1.45, -Math.sin(a) * 0.25], 0.07); }
    const fl = [[-0.3, 0.1, 0.8], [0, 0, 1.2], [0.32, -0.12, 0.85]].map(([x, z, k]) => new THREE.LatheGeometry([[0.4, 0], [0.38, 0.15], [0.28, 0.5], [0.13, 0.95], [0.04, 1.3], [0, 1.45]].map(([a, b]) => new THREE.Vector2(a * k, b * k)), 12).translate(x, y + 1.15, z).applyMatrix4(ctx.matrix));
    ctx.extras.push(new THREE.Mesh(mergeGeometries(fl), ctx.M.flame)); ctx.solid(-1.2, 1.2, -1.2, 1.2, y + 1.15); ctx.fires.push(ctx.toWorld(0, y + 2.4, 0));
  } else {
    const yt = pedestal(ctx, -1.1, 1.1, -r + 0.9, -r + 2.7, y, 1.3, B.giallo); statue({ fine: B.gold, bronze: B.gold, gold: B.gold }, 0, yt, -r + 1.8, cult.h ?? 3.6, 0, cult.who[0]);
    for (const s of both) lampStand(ctx, s * 1.9, y, -r + 2.6, 2, 9, flames); burn(ctx, flames);
  }
}

// Spoils of Jerusalem in the Temple of Peace: the seven-branched lampstand and the golden table.
function jerusalem(ctx, { a, y, zf }) {
  const G = ctx.bufs.gold, x = -Math.min(a * 0.45, 6), z = zf + 3.2, B = ctx.bufs, yt = pedestal(ctx, x - 0.9, x + 0.9, z - 0.7, z + 0.7, y, 0.9, B.pavon);
  for (const [w, v] of [[0.55, 0], [0.42, 0.12], [0.28, 0.24]]) box(G, x - w, x + w, yt + v, yt + v + 0.12, z - w * 0.8, z + w * 0.8);
  limb(G, [x, yt + 0.3, z], [x, yt + 2, z], 0.05);
  for (let k = 1; k <= 3; k++) for (const s of both) for (let i = 0; i < 6; i++) { const p = (t) => [x + s * k * 0.24 * Math.sin(t), yt + 2 - k * 0.24 * Math.cos(t) * 1.15, z]; limb(G, p((i / 6) * 1.5708), p(((i + 1) / 6) * 1.5708), 0.035); }
  for (let k = -3; k <= 3; k++) box(G, x + k * 0.24 - 0.07, x + k * 0.24 + 0.07, yt + 1.98, yt + 2.12, z - 0.07, z + 0.07, { bottom: true });
  const xt = -x, y2 = pedestal(ctx, xt - 1.1, xt + 1.1, z - 0.8, z + 0.8, y, 0.5, B.pavon);
  for (const s of both) for (const e of both) limb(G, [xt + s * 0.6, y2, z + e * 0.32], [xt + s * 0.6, y2 + 0.85, z + e * 0.32], 0.045);
  box(G, xt - 0.72, xt + 0.72, y2 + 0.85, y2 + 0.95, z - 0.42, z + 0.42, { bottom: true });
  for (const s of both) for (let i = 0; i < 4; i++) box(B.giallo, xt + s * 0.33 - 0.24, xt + s * 0.33 + 0.24, y2 + 0.96 + i * 0.07, y2 + 1.02 + i * 0.07, z - 0.22, z + 0.22);
}

// The state treasury in the Temple of Saturn: iron-bound chests down both sides, and the standards of the legions.
function treasury(ctx, { a, y, z1, zf }) {
  const B = ctx.bufs, n = Math.max(2, Math.floor((z1 - zf - 5) / 2.3));
  for (const s of both) for (let i = 0; i < n; i++) {
    const x = s * (a - 0.75), z = zf + 2.4 + i * 2.3, h = 0.8;
    box(B.wood, x - 0.42, x + 0.42, y + 0.06, y + h, z - 0.75, z + 0.75); ctx.solid(x - 0.42, x + 0.42, z - 0.75, z + 0.75, y + h);
    for (const e of [-0.6, 0, 0.6]) box(B.bronze, x - 0.45, x + 0.45, y + 0.05, y + h + 0.03, z + e - 0.05, z + e + 0.05);
    box(B.gold, x - s * 0.47 - 0.03, x - s * 0.47 + 0.03, y + 0.45, y + 0.62, z + 0.2, z + 0.38, { bottom: true });
  }
  for (const s of both) for (let i = 0; i < 3; i++) { const x = s * (a - 0.5 - i * 0.5), z = zf + 0.35; limb(B.wood, [x, y, z], [x, y + 3, z], 0.025); box(B.gold, x - 0.16, x + 0.16, y + 3, y + 3.22, z - 0.05, z + 0.05, { bottom: true }); for (let k = 0; k < 3; k++) box(B.gold, x - 0.11, x + 0.11, y + 1.9 + k * 0.32, y + 2.12 + k * 0.32, z - 0.03, z + 0.04, { bottom: true }); }
}
// The comet that was taken for Caesar's soul, over his statue's head.
function star(ctx, { y, z0, ct }) {
  const G = ctx.bufs.gold, v = Math.min(ct - 1.6, y + 8.6), z = z0 + 0.35;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 1.5708, r = i % 2 ? 0.7 : 1.05, c = Math.cos(a), s = Math.sin(a); for (const e of both) G.quad([0, v, z + 0.16], [-s * 0.17 * e + c * 0.25, v + c * 0.17 * e + s * 0.25, z + 0.04], [c * r, v + s * r, z + 0.04], [c * r, v + s * r, z + 0.04]); }
}
const EXTRAS = { jerusalem, treasury, star };

// Gilded bronze letters along a frieze: on the face at z, between heights y0 and y1, no wider than w.
export function frieze(ctx, text, z, y0, y1, w) {
  const total = [...text].reduce((t, c) => t + (WIDE[c] ?? 1) + 0.3, -0.3), s = Math.min((y1 - y0) / 1.4, w / total), v0 = (y0 + y1) / 2 - 0.7 * s;
  let u = (-total / 2) * s;
  for (const c of text) {
    for (const [a, b, d, e] of LETTERS[c] ?? []) {
      const l = Math.hypot(d - a, e - b), P = (x, y, g) => [u + (x + g) * s, v0 + (y - g) * s, z + (g ? 0 : 0.02)];
      for (const [buf, k, m, g] of [[ctx.bufs.black, 0.13, 0.09, 0.03], [ctx.bufs.gold, 0.085, 0.04, 0]]) { // each letter on its own dark edge, so that it reads against the marble
        const ex = ((d - a) / l) * m, ey = ((e - b) / l) * m, nx = (-(e - b) / l) * k, ny = ((d - a) / l) * k;
        const p = [P(a - ex + nx, b - ey + ny, g), P(a - ex - nx, b - ey - ny, g), P(d + ex - nx, e + ey - ny, g), P(d + ex + nx, e + ey + ny, g)]; buf.quad(p[0], p[1], p[2], p[3]);
      }
    }
    u += ((WIDE[c] ?? 1) + 0.3) * s;
  }
}

// The altar's fittings: a rolled bolster at each end of the top, and a fire laid between them.
export function altarTop(ctx, a, z, d, y) {
  const B = ctx.bufs;
  for (const s of both) for (let i = 0; i < 8; i++) { const p = (k) => [y + 0.13 - 0.13 * Math.cos((k / 8) * 6.2832), 0.13 * Math.sin((k / 8) * 6.2832)], [y1, x1] = p(i), [y2, x2] = p(i + 1), x = s * (a - 0.16); B.fine.quad([x + x1, y1, z - d], [x + x2, y2, z - d], [x + x2, y2, z + d], [x + x1, y1, z + d]); for (const e of both) B.fine.tri([x, y + 0.13, z + e * d], [x + x1, y1, z + e * d], [x + x2, y2, z + e * d]); }
  box(B.black, -a * 0.45, a * 0.45, y, y + 0.05, z - d * 0.6, z + d * 0.6);
  for (let i = 0; i < 5; i++) limb(B.wood, [-a * 0.36 + i * a * 0.18, y + 0.1, z - d * 0.5], [-a * 0.36 + ((i * 2) % 5) * a * 0.18, y + 0.16, z + d * 0.5], 0.05);
}

// Vesta's temple was closed between its columns by bronze screens, except in front of the door.
export function screens(ctx, r, n, turn, y) {
  const B = ctx.bufs, h = 1.7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + turn, b = ((i + 1) / n) * 6.2832 + turn, m = (a + b) / 2; if (Math.sin(m) > 0.97) continue;
    const A = [Math.cos(a) * r, Math.sin(a) * r], C = [Math.cos(b) * r, Math.sin(b) * r], P = (t, v) => [A[0] + (C[0] - A[0]) * t, y + v, A[1] + (C[1] - A[1]) * t];
    for (const v of [0.08, h - 0.35, h]) limb(B.bronze, P(0.14, v), P(0.86, v), 0.028);
    for (let k = 0; k < 6; k++) { const t = 0.2 + k * 0.12; limb(B.bronze, P(t, 0.08), P(Math.min(0.86, t + 0.18), h - 0.35), 0.013); limb(B.bronze, P(t, 0.08), P(Math.max(0.14, t - 0.18), h - 0.35), 0.013); }
    const g = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2]; ctx.push(g[0], g[1], Math.atan2(-(C[1] - A[1]), C[0] - A[0])); const l = Math.hypot(C[0] - A[0], C[1] - A[1]) / 2; ctx.solid(-l, l, -0.12, 0.12, y + h); ctx.pop();
  }
}
