import * as THREE from 'three';
import { mulberry32 } from './util.js';
import { GFX } from './device.js';

// To keep a sunlit surface from shading itself, its shadow is looked up a little way off, along its normal. Most surfaces here are seen from both
// sides, and one whose normal points away from the viewer would look it up inside the wall and come out dark. So that normal is turned towards the
// viewer first. Columns, statues and trees (drawn as many copies) are closed shapes with true normals, and stay as they are.
const LOOKUP = 'vec4 shadowWorldPosition;', chunk = THREE.ShaderChunk.shadowmap_vertex;
if (!chunk.includes(LOOKUP)) console.warn('three.js has changed: surfaces seen from behind may shade themselves');
THREE.ShaderChunk.shadowmap_vertex = chunk.replace(LOOKUP, `${LOOKUP}
#if defined( DOUBLE_SIDED ) && defined( USE_SHADOWMAP ) && ! defined( USE_INSTANCING )
  if ( dot( shadowWorldNormal, cameraPosition - worldPosition.xyz ) < 0.0 ) shadowWorldNormal = - shadowWorldNormal;
#endif`);

// Surfaces. Plain stone, brick, tile, plaster, sand and paving use photographed CC0 texture
// sets from Poly Haven (polyhaven.com), kept in the textures/ folder so the model works
// offline. Walls with openings (windows, shops, arcades) are still painted onto canvases, over
// a photographed base. A file missing from textures/ is fetched from Poly Haven instead, and if
// that fails too, that surface falls back to its fully painted version.

// The Tiber beyond the edges of the modelled ground: north by the Milvian bridge, west round the Vatican
// field, and south towards the sea.
const TIBER = [
  [[-1477, -3195], [-1627, -3365], [-2050, -3500], [-2500, -3900], [-1900, -4600], [-900, -4800], [-500, -5600], [-900, -8800]],
  [[-1478, -1202], [-1700, -1160], [-1930, -1000], [-1930, -720], [-1760, -500], [-1572, -245], [-1465, -139]],
  [[-887, 3040], [-961, 3241], [-1361, 3458], [-1909, 3505], [-1700, 4700], [-3000, 5400], [-3900, 6500], [-6000, 7600]],
];
const PHOTO = { ground: 'stone_tiles_02', stone: 'white_sandstone_blocks_02', brick: 'medieval_red_brick',
  roof: 'clay_roof_tiles_02', plaster: 'white_rough_plaster', sand: 'sand_01' };
const LOCAL = new URL('../textures/', import.meta.url).href;
const REMOTE = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/';
const url = (id, map) => `${id}_${map}_1k.jpg`;

function loadOne(src) {
  return new Promise((res) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    const t = setTimeout(() => res(null), 10000);
    im.onload = () => { clearTimeout(t); res(im); };
    im.onerror = () => { clearTimeout(t); res(null); };
    im.src = src;
  });
}
async function loadImg(file) {
  return (await loadOne(LOCAL + file)) || loadOne(REMOTE + file.replace(/_(diff|nor_gl)_1k\.jpg$/, '') + '/' + file);
}

// ---------- weathering ----------
// Every wall, roof and pavement is aged in the shader from where it stands in the world rather
// than from its texture coordinates, so no two buildings weather alike and the repeat of the
// photographs is broken up: slow drifts of tone, blotchy stains, dark streaks running down
// walls, and a band of splashed dirt where a wall meets the ground. `wHeight` is the terrain
// height map, which is how a wall knows how far above the ground each point is.
function noiseTex(seed) {
  const S = 256, d = new Uint8Array(S * S * 4), rng = mulberry32(seed);
  const lat = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rng(); return [a, n]; };
  const samp = ([L, n], u, v) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
    let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const g = (a, b) => L[(b % n) * n + (a % n)];
    return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy;
  };
  const chans = [[4, 8, 16, 32], [5, 10, 20, 40], [16, 32, 64], [3, 6, 12]].map((ns) => ns.map(lat));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    chans.forEach((oct, c) => {
      let v = 0, w = 0, a = 1;
      for (const o of oct) { v += samp(o, x / S, y / S) * a; w += a; a *= 0.55; }
      d[(y * S + x) * 4 + c] = Math.max(0, Math.min(255, ((v / w - 0.5) * 2.1 + 0.5) * 255));
    });
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// time, shared with the fire shader
export const FLAME = { uTime: { value: 0 } };
export const WEATHER = { wHeight: { value: null }, wNoise: { value: null }, wMap: { value: new THREE.Vector4() },
  gMap: { value: null }, gEye: { value: new THREE.Vector2() }, gSun: { value: new THREE.Vector3() }, gHigh: { value: 1 } }; // the last four: light thrown back by sunlit ground and walls (glow.js)

// The skin of a surface from close by, 55 cm to a tile: how it slopes (red, green), its tone (blue) and its pits (alpha). Stone has crystals, the slanting
// strokes of a claw chisel worn nearly flat, and small pits; plaster has sand and the sweep of the float.
function skin(seed, stone) {
  const S = 512, rng = mulberry32(seed), h = new Float32Array(S * S), tone = new Float32Array(S * S), pit = new Float32Array(S * S);
  const layer = (to, nx, ny, amount, shape = (v) => v) => { // smooth noise, nx by ny cells to a tile
    const L = new Float32Array(nx * ny); for (let i = 0; i < L.length; i++) L[i] = rng() - 0.5;
    for (let y = 0; y < S; y++) { const v = (y / S) * ny, j = v | 0, b = v - j, fy = b * b * (3 - 2 * b), r0 = j * nx, r1 = ((j + 1) % ny) * nx;
      for (let x = 0; x < S; x++) { const u = (x / S) * nx, i = u | 0, a = u - i, fx = a * a * (3 - 2 * a), i1 = (i + 1) % nx, p = L[r0 + i] + (L[r0 + i1] - L[r0 + i]) * fx, q = L[r1 + i] + (L[r1 + i1] - L[r1 + i]) * fx; to[y * S + x] += shape(p + (q - p) * fy) * amount; } }
  };
  if (stone) { layer(h, 9, 9, 1.2); layer(h, 42, 42, 0.7); layer(h, 128, 128, 0.55); layer(h, 256, 256, 0.35); layer(tone, 14, 14, 0.25); layer(tone, 90, 90, 0.4); layer(tone, 256, 256, 0.6); }
  else { layer(h, 5, 7, 2.6); layer(h, 24, 9, 1.0); layer(h, 170, 170, 0.6); layer(h, 256, 256, 0.55); layer(tone, 8, 11, 0.45); layer(tone, 60, 60, 0.3); layer(tone, 256, 256, 0.5); }
  const at = (x, y) => (((y % S) + S) % S) * S + (((x % S) + S) % S);
  for (let n = stone ? 420 : 26; n--;) { // strokes
    const x = rng() * S, y = rng() * S, len = stone ? 14 + rng() * 26 : 50 + rng() * 110, a = stone ? 0.9 + (rng() - 0.5) * 0.35 : rng() * 0.9 - 0.45, deep = (stone ? 0.35 : 0.28) * (0.4 + rng()), w = stone ? 1.6 : 1.1;
    for (let t = 0; t < len; t += 0.7) { const cx = x + Math.cos(a) * t, cy = y + Math.sin(a) * t, e = Math.sin((Math.PI * t) / len); for (let d = -3; d <= 3; d++) h[at(Math.round(cx - Math.sin(a) * d), Math.round(cy + Math.cos(a) * d))] -= deep * e * Math.exp(-(d * d) / (w * w)) * 0.7; }
  }
  for (let n = stone ? 110 : 60; n--;) { // pits
    const x = Math.round(rng() * S), y = Math.round(rng() * S), R = 1 + rng() * rng() * (stone ? 5 : 4), q = 0.5 + rng() * 0.8;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const k = Math.max(0, 1 - Math.hypot(i, j * (1 + q)) / R); if (k > 0) { const o = at(x + i, y + j); h[o] -= 1.3 * Math.min(1, k * 1.6); pit[o] = Math.max(pit[o], Math.min(1, k * 1.8)); } }
  }
  const d = new Uint8Array(S * S * 4), b = (v) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x; d[o * 4] = b(0.5 + (h[at(x + 1, y)] - h[at(x - 1, y)]) * 0.28); d[o * 4 + 1] = b(0.5 + (h[at(x, y + 1)] - h[at(x, y - 1)]) * 0.28); d[o * 4 + 2] = b(0.5 + tone[o] * 0.75); d[o * 4 + 3] = b(pit[o]); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
export const SKINS = {};

// `kind`: which skin, how rough it is, how strongly veined, and how much of the staining stays from close by
export function weatherPatch(shader, amount, kind = ['stone', 0, 0, 1]) {
  SKINS.stone ??= skin(91, true); SKINS.plaster ??= skin(92, false);
  Object.assign(shader.uniforms, WEATHER, { wAmt: { value: amount }, wSkin: { value: SKINS[kind[0]] }, wKind: { value: new THREE.Vector3(kind[1], kind[2], kind[3]) } });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying float vWSide;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 side = abs( inverseTransformDirection( transformedNormal, viewMatrix ) ); vWSide = side.x > side.z ? 1.0 : 0.0; } // which way a wall runs: settled for the whole face
      { vec4 wp = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vWPos = ( modelMatrix * wp ).xyz; }`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying float vWSide;\nuniform sampler2D wHeight, wNoise, wSkin, gMap;\nuniform vec4 wMap;\nuniform float wAmt, gHigh;\nuniform vec2 gEye;\nuniform vec3 gSun, wKind;\nvec3 wLean = vec3( 0.0 );\nfloat wHigh = 3.0, wRub = 0.0;')
    .replace('#include <metalnessmap_fragment>', 'roughnessFactor = clamp( roughnessFactor + wRub, 0.05, 1.0 );\n#include <metalnessmap_fragment>')
    .replace('#include <clearcoat_normal_fragment_begin>', 'normal = normalize( normal - ( viewMatrix * vec4( wLean, 0.0 ) ).xyz );\n#include <clearcoat_normal_fragment_begin>')
    .replace('#include <aomap_fragment>', `#if NUM_DIR_LIGHTS > 0
      { // light thrown back by the sunlit ground and walls in front of this place
        vec3 wN = inverseTransformDirection( normal, viewMatrix ); float gOff = smoothstep( 88.0, 116.0, distance( vWPos.xz, gEye ) ); vec2 g = vec2( 0.5, 0.7 );
        if ( gOff < 1.0 ) g = mix( 0.5 * ( textureLod( gMap, ( vWPos.xz + wN.xz * 3.0 ) / 256.0, 0.0 ).rg + textureLod( gMap, ( vWPos.xz + wN.xz * 10.0 ) / 256.0, 0.0 ).rg ), g, gOff );
        float up = max( wHigh, 0.0 ), ground = g.r * ( 0.5 - 0.5 * wN.y ) / ( 1.0 + 0.05 * up ), walls = mix( g.g, g.r, 0.35 ) * ( 0.75 - 0.25 * wN.y );
        reflectedLight.indirectDiffuse += 1.25 * gSun * ( vec3( 0.46, 0.385, 0.29 ) * ground * gHigh + vec3( 0.42, 0.35, 0.26 ) * walls * ( 0.35 + 0.65 * sqrt( 1.0 - gHigh * gHigh ) ) ) * BRDF_Lambert( material.diffuseColor );
      }
      #endif
      #include <aomap_fragment>`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // Worked out from places measured from the eye: measured from the middle of the city they are too coarse, and neighbouring pixels disagree.
        vec3 wn = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
        float wall = 1.0 - smoothstep( 0.35, 0.75, abs( dot( wn, viewMatrix[ 1 ].xyz ) ) );
        vec2 wAt = vWPos.xz * wMap.xy + wMap.zw; // the height map covers only the centre
        float hg = max( abs( wAt.x - 0.5 ), abs( wAt.y - 0.5 ) ) > 0.5 ? 3.0 : vWPos.y - texture2D( wHeight, wAt ).r;
        vec2 c = wall > 0.5 ? ( vWSide > 0.5 ? vWPos.zy : vWPos.xy ) : vWPos.xz;
        vec4 big = texture2D( wNoise, vWPos.xz / 120.0 + vWPos.y / 260.0 );
        vec4 mid = texture2D( wNoise, c / 14.0 );
        float fine = texture2D( wNoise, c / 3.3 ).r;
        float run = texture2D( wNoise, vec2( c.x / 6.0, c.y / 80.0 ) ).b;
        wHigh = hg;
        vec3 col = diffuseColor.rgb;
        float px = max( length( dFdx( vViewPosition ) ), length( dFdy( vViewPosition ) ) ), close = ( 1.0 - smoothstep( 0.004, 0.022, px ) );
        if ( close * wKind.x > 0.0 ) {
          vec4 s = texture2D( wSkin, c / 0.55 ), s2 = texture2D( wSkin, mat2( 0.8, 0.6, -0.6, 0.8 ) * c / 1.9 ); vec2 lean = ( s.xy + s2.yx * 0.6 - 0.8 ) * wKind.x * close; // two sizes, turned, so that no repeat shows
          wLean = wall > 0.5 ? ( vWSide > 0.5 ? vec3( 0.0, lean.y, lean.x ) : vec3( lean, 0.0 ) ) : vec3( lean.x, 0.0, lean.y );
          col *= 1.0 + close * wKind.x * ( ( s.b - 0.5 ) * 0.5 + ( s2.b - 0.5 ) * 0.4 ); col *= 1.0 - close * 0.24 * max( s.a, s2.a * smoothstep( 0.45, 0.7, mid.r ) ); wRub = close * ( ( s.b - 0.5 ) * 0.3 + 0.2 * s.a );
          fine += ( s2.b - 0.5 ) * 0.5 * close; // stains with a broken edge instead of a soft one
        }
        if ( wKind.y > 0.0 && px < 0.08 ) { // veins: where a slow noise passes through its middle
          // The beds lie aslant through the stone itself, so that veins run on round corners, columns and curved walls.
          vec3 bed = vWPos + 1.6 * vec3( big.g, big.b, 0.0 ); vec2 w = vec2( dot( bed, vec3( 0.58, 0.71, 0.4 ) ), dot( bed, vec3( 0.6, -0.25, -0.76 ) ) );
          float v = abs( texture2D( wNoise, w / vec2( 3.4, 17.0 ) ).a - 0.5 ), v2 = texture2D( wNoise, w / vec2( 1.1, 6.5 ) + 0.3 ).b;
          float tint = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), pale = wKind.y < 1.5 ? 1.0 : 0.5 * smoothstep( 0.62, 0.74, min( diffuseColor.b, diffuseColor.r ) / max( tint, 0.01 ) ) * smoothstep( 0.3, 0.5, tint ); // columns share one material: only white marble is veined, not granite or travertine
          col *= mix( vec3( 1.0 ), vec3( 0.74, 0.76, 0.79 ), 0.8 * wKind.y * pale * ( 0.7 * ( 1.0 - smoothstep( 0.0, 0.05 + px, v ) ) * smoothstep( 0.35, 0.75, mid.r ) + 0.45 * smoothstep( 0.5, 0.85, v2 ) ) * ( 1.0 - smoothstep( 0.02, 0.08, px ) ) );
        }
        col *= mix( 1.0, 0.8 + 0.4 * big.r, wAmt );                                  // slow drift of tone
        col *= mix( vec3( 1.0 ), mix( vec3( 1.05, 1.0, 0.93 ), vec3( 0.95, 1.0, 1.04 ), big.a ), wAmt ); // warmer here, greyer there
        col *= 1.0 - 0.26 * wAmt * wKind.z * smoothstep( 0.45, 0.8, mid.g * 0.6 + fine * 0.4 ); // stains
        col *= 1.0 - wall * wAmt * 0.2 * smoothstep( 0.5, 0.9, run ) * ( 0.35 + mid.g ); // streaks down walls
        float dirt = wall * exp( -max( hg, 0.0 ) / ( 0.5 + 2.2 * mid.r ) );         // splashed dirt at the foot of a wall
        col = mix( col, col * vec3( 0.52, 0.46, 0.38 ) + vec3( 0.025, 0.02, 0.015 ), clamp( dirt * wAmt * 0.95, 0.0, 0.85 ) );
        float lichen = ( 1.0 - wall ) * smoothstep( 2.0, 5.0, hg ) * smoothstep( 0.55, 0.8, mid.r * 0.7 + fine * 0.3 );
        col *= 1.0 - 0.3 * wAmt * lichen;                                           // dark patches on roofs
        diffuseColor.rgb = col;
      }`);
}

function finish(t, srgb = true) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
const imgTex = (img, srgb = true) => finish(new THREE.Texture(img), srgb);

// Canvas texture. Drawing code works in a w x h space; `scale` multiplies the real resolution.
function tex(w, h, draw, scale = 1) {
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g, w, h);
  return finish(new THREE.CanvasTexture(c));
}

// Like tex(), but the openings and trim are drawn on their own layer, which also yields a
// normal map: dark features read as recessed, light ones as raised, so painted windows and
// shopfronts still catch the light along their edges.
function texFeat(w, h, drawBase, drawFeat, scale = 1, strength = 2.4) {
  const mk = () => { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); g.scale(scale, scale); return [c, g]; };
  const [c, g] = mk(), [fc, fg] = mk();
  drawBase(g, w, h); drawFeat(fg, w, h);
  const W = c.width, H = c.height, src = fg.getImageData(0, 0, W, H).data, ht = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = src[i * 4 + 3] / 255, l = (0.3 * src[i * 4] + 0.6 * src[i * 4 + 1] + 0.1 * src[i * 4 + 2]) / 255;
    ht[i] = 0.75 * (1 - a) + l * a;
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fc, 0, 0); fc.width = fc.height = 0; // emptied at once: Safari is slow to clear away canvases
  const nc = document.createElement('canvas'); nc.width = W; nc.height = H;
  const ng = nc.getContext('2d'), out = ng.createImageData(W, H), o = out.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xl = (x - 1 + W) % W, xr = (x + 1) % W, yu = (y - 1 + H) % H, yd = (y + 1) % H;
    const dx = (ht[y * W + xl] - ht[y * W + xr]) * strength, dy = (ht[yd * W + x] - ht[yu * W + x]) * strength;
    const k = 1 / Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    o[i] = (dx * k * 0.5 + 0.5) * 255; o[i + 1] = (dy * k * 0.5 + 0.5) * 255; o[i + 2] = (k * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  return { map: finish(new THREE.CanvasTexture(c)), normalMap: finish(new THREE.CanvasTexture(nc), false) };
}

function mottle(g, w, h, rng, n, amt, max = 3) {
  for (let i = 0; i < n; i++) {
    const s = 1 + rng() * max;
    g.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${rng() * amt})` : `rgba(255,255,255,${rng() * amt})`;
    const x = rng() * w, y = rng() * h;
    if (s < 3) { g.fillRect(x, y, s, s); continue; }
    // the larger ones are faint clouds, built up in rings so that they have no edge
    const e = 0.45 + ((x * 7) % 1) * 0.5, turn = (x + y) % 3.14; g.globalAlpha = 0.2;
    for (const k of [2.4, 1.9, 1.4, 0.9]) { g.beginPath(); g.ellipse(x, y, s * k, s * k * e, turn, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
  }
}

// Fill with a photograph (repeated `reps` times across) washed towards a colour, or the flat colour.
function photoBase(g, w, h, img, color, wash, reps = 1) {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  if (!img) return false;
  const s = w / reps;
  for (let x = 0; x < w; x += s) for (let y = 0; y < h; y += s) g.drawImage(img, x, y, s, s);
  g.globalAlpha = wash; g.fillStyle = color; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  return true;
}

function washed(img, color, wash) { return tex(1024, 1024, (g, w, h) => photoBase(g, w, h, img, color, wash)); }

// Grey, evenly bright copy of a photograph, so vertex colours can tint it.
// Roman street paving: big many-sided blocks of dark lava fitted tightly together, each one
// slightly domed and worn, with earth packed into the joints. The outlines are worked out from
// scattered points (each stone is the ground nearest one point); the grain of the stone comes
// from a photograph when one is available. Returns a colour map and a matching normal map.
function basalt(seed, img) {
  const S = GFX.paving, N = 14, rng = mulberry32(seed), px = new Float32Array(N * N), py = new Float32Array(N * N), tone = new Float32Array(N * N), warm = new Float32Array(N * N), tilt = new Float32Array(N * N * 2);
  for (let i = 0; i < N * N; i++) { px[i] = (i % N) + 0.12 + rng() * 0.76; py[i] = Math.floor(i / N) + 0.12 + rng() * 0.76; tone[i] = rng(); warm[i] = rng(); tilt[i * 2] = rng() - 0.5; tilt[i * 2 + 1] = rng() - 0.5; }
  let grain = null;
  if (img) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(img, x * S / 2, y * S / 2, S / 2, S / 2); grain = g.getImageData(0, 0, S, S).data; c.width = c.height = 0; }
  const c = document.createElement('canvas'), nc = document.createElement('canvas'); c.width = c.height = nc.width = nc.height = S;
  const g = c.getContext('2d'), ng = nc.getContext('2d'), out = g.createImageData(S, S), o = out.data, nout = ng.createImageData(S, S), no = nout.data, ht = new Float32Array(S * S);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let gsum = 0;
  const bump = (9 * S) / 2048;
  if (grain) { for (let i = 0; i < S * S; i += 16) gsum += grain[i * 4 + 1]; gsum /= (S * S) / 16; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * N, v = (y / S) * N, cu = Math.floor(u), cv = Math.floor(v);
    let d1 = 1e9, d2 = 1e9, i1 = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ci = cu + di, cj = cv + dj, id = ((cj + N) % N) * N + ((ci + N) % N);
      const qx = px[id] + ci - ((ci + N) % N), qy = py[id] + cj - ((cj + N) % N), d = (qx - u) ** 2 + (qy - v) ** 2;
      if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = qx; ay = qy; i1 = id; } else if (d < d2) { d2 = d; bx = qx; by = qy; }
    }
    const e = (d2 - d1) / (2 * Math.hypot(bx - ax, by - ay) + 1e-6); // distance to the edge of the stone
    const k = (y * S + x) * 4, gr = grain ? grain[k + 1] / gsum : 1, gd = Math.max(0.55, Math.min(1.45, 1 + (gr - 1) * 0.9));
    const joint = sm(0.012, 0.045, e), body = 0.62 + 0.3 * tone[i1], edge = 0.86 + 0.14 * sm(0.03, 0.22, e);
    const w = warm[i1] * 0.07, l = body * gd * edge;
    o[k] = 255 * (joint * l * (1 + w) + (1 - joint) * 0.3); o[k + 1] = 255 * (joint * l + (1 - joint) * 0.265); o[k + 2] = 255 * (joint * l * (1 - w) + (1 - joint) * 0.21); o[k + 3] = 255;
    ht[y * S + x] = joint * (0.55 + 0.45 * sm(0.03, 0.4, e)) + tone[i1] * 0.1 + ((u - ax) * tilt[i1 * 2] + (v - ay) * tilt[i1 * 2 + 1]) * 0.22 + (gd - 1) * 0.12;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const xl = (x - 1 + S) % S, xr = (x + 1) % S, yu = (y - 1 + S) % S, yd = (y + 1) % S;
    const dx = (ht[y * S + xl] - ht[y * S + xr]) * bump, dy = (ht[yd * S + x] - ht[yu * S + x]) * bump, kk = 1 / Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    no[i] = (dx * kk * 0.5 + 0.5) * 255; no[i + 1] = (dy * kk * 0.5 + 0.5) * 255; no[i + 2] = (kk * 0.5 + 0.5) * 255; no[i + 3] = 255;
  }
  g.putImageData(out, 0, 0); ng.putImageData(nout, 0, 0);
  const normalMap = finish(new THREE.CanvasTexture(nc), false); normalMap.repeat.set(0.5, 0.5);
  return { map: finish(new THREE.CanvasTexture(c)), normalMap };
}

function neutral(img) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, 1024, 1024);
  const d = g.getImageData(0, 0, 1024, 1024), p = d.data;
  let sum = 0;
  for (let i = 0; i < p.length; i += 4) sum += 0.3 * p[i] + 0.6 * p[i + 1] + 0.1 * p[i + 2];
  const k = (0.8 * 255) / (sum / (p.length / 4));
  for (let i = 0; i < p.length; i += 4) {
    const l = (0.3 * p[i] + 0.6 * p[i + 1] + 0.1 * p[i + 2]) * k;
    for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, l * 0.8 + p[i + j] * k * 0.2);
  }
  g.putImageData(d, 0, 0);
  return finish(new THREE.CanvasTexture(c));
}

// ---------- painted fallbacks for plain surfaces ----------

// Fine stucco on a palace front: smooth lime plaster with marble dust, marked out while wet to look like
// drafted blocks. Six courses and two blocks and a half to a 4.8 m tile; kept in repair, so no flaking.
function drafted(seed) {
  const rows = 6, per = 3;
  return texFeat(512, 512, (g, w, h) => {
    const rng = mulberry32(seed), rh = h / rows, bw = w / per; g.fillStyle = '#efe6d3'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let b = -1; b < per; b++) { g.fillStyle = rng() < 0.5 ? `rgba(120,92,56,${rng() * 0.05})` : `rgba(255,255,255,${rng() * 0.09})`; g.fillRect(b * bw + (r % 2) * bw / 2, r * rh, bw, rh); }
    mottle(g, w, h, rng, 1500, 0.02, 3);
  }, (g, w, h) => {
    const rh = h / rows, bw = w / per;
    for (let r = 0; r < rows; r++) { const cut = (x, y, a, b) => { g.fillStyle = 'rgba(122,100,72,0.34)'; g.fillRect(x, y, a, b); }; cut(0, r * rh, w, 3); for (let b = -1; b < per; b++) cut(b * bw + (r % 2) * bw / 2, r * rh, 3, rh); }
  }, 1, 1.8);
}
// Plain, well kept plaster, with only the faintest unevenness of the brush.
function limewash(seed) { return tex(256, 256, (g, w, h) => { g.fillStyle = '#f3ecdf'; g.fillRect(0, 0, w, h); mottle(g, w, h, mulberry32(seed), 900, 0.025, 4); }); }

function ashlar(seed) {
  return tex(256, 256, (g, w, h) => {
    const rng = mulberry32(seed);
    g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows, bw = 96;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2) + rng() * 10;
      for (let x = -bw; x < w + bw; x += bw) {
        g.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${rng() * 0.08})` : `rgba(255,255,255,${rng() * 0.08})`;
        g.fillRect(x + off, r * rh, bw, rh);
        g.fillStyle = 'rgba(40,30,20,0.28)'; g.fillRect(x + off, r * rh, 1.5, rh);
      }
      g.fillStyle = 'rgba(40,30,20,0.3)'; g.fillRect(0, r * rh, w, 1.5);
    }
    mottle(g, w, h, rng, 2500, 0.07);
  });
}

function brick(seed) {
  return tex(256, 256, (g, w, h) => {
    const rng = mulberry32(seed);
    g.fillStyle = '#a9643f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) {
      g.fillStyle = 'rgba(232,214,190,0.5)'; g.fillRect(0, y, w, 1.2);
      const off = rng() * 30;
      for (let x = -30; x < w; x += 30) {
        g.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${rng() * 0.14})` : `rgba(255,220,180,${rng() * 0.12})`;
        g.fillRect(x + off, y + 1.2, 29, 3.8);
      }
    }
    mottle(g, w, h, rng, 1500, 0.06);
  });
}

function roofTiles(seed) {
  return tex(256, 256, (g, w, h) => {
    const rng = mulberry32(seed);
    g.fillStyle = '#b26c47'; g.fillRect(0, 0, w, h);
    const cols = 8, cw = w / cols, rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${rng() * 0.16})` : `rgba(255,210,170,${rng() * 0.14})`;
      g.fillRect(c * cw, r * rh, cw, rh);
    }
    for (let c = 0; c < cols; c++) {
      const x = c * cw, gr = g.createLinearGradient(x, 0, x + 11, 0);
      gr.addColorStop(0, 'rgba(60,25,10,0.5)'); gr.addColorStop(0.35, 'rgba(240,170,120,0.55)'); gr.addColorStop(1, 'rgba(70,30,12,0.5)');
      g.fillStyle = gr; g.fillRect(x, 0, 11, h);
    }
    for (let r = 0; r < rows; r++) { g.fillStyle = 'rgba(50,20,8,0.4)'; g.fillRect(0, r * rh, w, 2.5); }
  });
}

// Normal map for column shafts: 24 shallow vertical grooves (flutes) round the drum.
function flutes() {
  const W = 64, c = document.createElement('canvas'); c.width = W; c.height = 4;
  const g = c.getContext('2d'), im = g.createImageData(W, 4), p = im.data;
  for (let x = 0; x < W; x++) {
    const t = x / W, f = t < 0.14 ? 0 : -(2 * ((t - 0.14) / 0.86) - 1) * 0.85, k = 1 / Math.hypot(f, 1);
    for (let y = 0; y < 4; y++) { const i = (y * W + x) * 4; p[i] = (f * k * 0.5 + 0.5) * 255; p[i + 1] = 128; p[i + 2] = (k * 0.5 + 0.5) * 255; p[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
  const tx = finish(new THREE.CanvasTexture(c), false);
  tx.repeat.set(24, 1);
  return tx;
}

// Dressed marble: smooth, faintly veined, for mouldings and sculpture...
function veined(g, w, h, rng, n) {
  g.fillStyle = '#ece4d3'; g.fillRect(0, 0, w, h);
  mottle(g, w, h, rng, 2600, 0.05, 11);
  g.lineWidth = 0.7;
  for (let i = 0; i < n; i++) {
    let x = rng() * w, y = rng() * h, a = rng() * 6.283;
    g.strokeStyle = `rgba(112,104,96,${0.07 + rng() * 0.13})`;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += (rng() - 0.5) * 0.9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
    g.stroke();
  }
}
const once = (make) => { const kept = new Map(); return (...a) => { const k = a.join(); if (!kept.has(k)) kept.set(k, make(...a)); return kept.get(k); }; }; // several materials share a texture: it is painted once
const fineMarble = once((seed) => { return tex(512, 512, (g, w, h) => veined(g, w, h, mulberry32(seed), 26)); });

// ...and the same cut into large, tightly jointed blocks for walls and podiums: eight courses and
// three blocks to a 4.8 m tile, each block a slightly different tone.
const marbleBlocks = once((seed, rows = 8, per = 3) => {
  return texFeat(512, 512, (g, w, h) => {
    const rng = mulberry32(seed); veined(g, w, h, rng, 30);
    const rh = h / rows, bw = w / per;
    for (let r = 0; r < rows; r++) for (let b = -1; b < per; b++) {
      g.fillStyle = rng() < 0.6 ? `rgba(96,74,44,${rng() * 0.16})` : `rgba(255,255,255,${rng() * 0.12})`;
      g.fillRect(b * bw + (r % 2) * bw / 2, r * rh, bw, rh);
    }
  }, (g, w, h) => {
    const rh = h / rows, bw = w / per;
    g.fillStyle = 'rgba(70,60,48,0.6)';
    for (let r = 0; r < rows; r++) {
      g.fillRect(0, r * rh, w, 1.6);
      for (let b = -1; b < per; b++) g.fillRect(b * bw + (r % 2) * bw / 2, r * rh, 1.6, rh);
    }
  }, 1, 1.6);
});

// The carved band that winds up Trajan's Column: one turn of it, drawn slanting so that the
// copies stacked up the shaft join into a single spiral. The figures are only suggested: rows
// of small upright shapes standing on the band's ground line.
function spiralRelief(seed) {
  const t = texFeat(1024, 128, (g, w, h) => {
    const rng = mulberry32(seed); g.fillStyle = '#e6dcc8'; g.fillRect(0, 0, w, h); mottle(g, w, h, rng, 2600, 0.07, 4);
  }, (g, w, h) => {
    const rng = mulberry32(seed + 1);
    for (const oy of [-h, 0, h]) {
      g.strokeStyle = 'rgba(70,60,48,0.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-2, h + oy); g.lineTo(w + 2, oy); g.stroke();
    }
    for (let i = 0; i < 150; i++) {
      const x = rng() * w, yb = h - (x * h) / w, sc = 0.8 + rng() * 0.35, a = 0.55 + rng() * 0.4, kind = rng();
      for (const oy of [-h, 0, h]) {
        g.fillStyle = 'rgba(58,48,36,0.4)'; g.fillRect(x + h * 0.09 * sc, yb + oy - h * 0.7 * sc, h * 0.07, h * 0.66 * sc); // the shadowed hollow beside each figure
        g.fillStyle = `rgba(255,250,238,${a})`;
        if (kind < 0.8) { // a standing figure
          g.beginPath(); g.ellipse(x, yb + oy - h * 0.36 * sc, h * 0.085 * sc, h * 0.3 * sc, 0, 0, 7); g.fill();
          g.beginPath(); g.arc(x, yb + oy - h * 0.74 * sc, h * 0.075 * sc, 0, 7); g.fill();
        } else g.fillRect(x - h * 0.3, yb + oy - h * 0.55, h * 0.6, h * 0.45); // a wall, a boat, a wagon
      }
    }
  }, 2, 3.2);
  t.map.repeat.set(1, 23); t.normalMap.repeat.set(1, 23);
  return t;
}

// Inlaid floor of coloured marbles: squares holding diamonds and discs, as in the great halls.
function opusSectile(seed) {
  return tex(512, 512, (g, w, h) => {
    const rng = mulberry32(seed), S = w / 2;
    const stone = { white: '#ded7c9', yellow: '#cfa962', purple: '#6b3340', green: '#506a55', grey: '#8b8790', veined: '#cfc3c6' };
    const fill = (c) => { g.fillStyle = stone[c]; };
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = i * S, y = j * S, alt = (i + j) % 2;
      fill(alt ? 'veined' : 'white'); g.fillRect(x, y, S, S);
      fill(alt ? 'yellow' : 'grey'); g.fillRect(x + S * 0.09, y + S * 0.09, S * 0.82, S * 0.82);
      if (alt) { fill('purple'); g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.33, 0, 6.283); g.fill(); fill('white'); g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.12, 0, 6.283); g.fill(); }
      else { fill('yellow'); g.beginPath(); g.moveTo(x + S / 2, y + S * 0.12); g.lineTo(x + S * 0.88, y + S / 2); g.lineTo(x + S / 2, y + S * 0.88); g.lineTo(x + S * 0.12, y + S / 2); g.fill();
        fill('green'); g.fillRect(x + S * 0.36, y + S * 0.36, S * 0.28, S * 0.28); }
      g.strokeStyle = 'rgba(40,32,26,0.5)'; g.lineWidth = 1.2; g.strokeRect(x, y, S, S); g.strokeRect(x + S * 0.09, y + S * 0.09, S * 0.82, S * 0.82);
    }
    mottle(g, w, h, rng, 5000, 0.07, 6);
    g.lineWidth = 0.8;
    for (let k = 0; k < 40; k++) { let x = rng() * w, y = rng() * h, a = rng() * 6.283; g.strokeStyle = `rgba(255,255,255,${0.04 + rng() * 0.08})`; g.beginPath(); g.moveTo(x, y);
      for (let q = 0; q < 8; q++) { a += (rng() - 0.5); x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); }
  });
}

// Other temple floors: 'squares' of purple-veined marble framed in dark red-and-grey africano (as
// in the Temple of Mars Ultor), 'cubes' seen in perspective, a pavement of three marbles (as found
// in the Temple of Castor), and an old 'mosaic' of white tesserae with a black key pattern.
function templeFloor(seed, kind) {
  return tex(512, 512, (g, w, h) => {
    const rng = mulberry32(seed), poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,32,28,0.4)'; g.lineWidth = 1.2; g.stroke(); };
    if (kind === 'squares') {
      g.fillStyle = '#5d4346'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(178,140,132,0.5)', 'rgba(52,44,50,0.6)', 'rgba(150,96,88,0.45)'][i % 3]; g.beginPath(); g.ellipse(rng() * w, rng() * h, 3 + rng() * 11, 2 + rng() * 6, rng() * 3, 0, 6.283); g.fill(); }
      for (const [x, y] of [[0, 0], [w / 2, 0], [0, h / 2], [w / 2, h / 2]]) { g.fillStyle = '#d9cbc9'; g.fillRect(x + 26, y + 26, w / 2 - 52, h / 2 - 52); g.strokeStyle = 'rgba(40,30,30,0.5)'; g.lineWidth = 1.5; g.strokeRect(x + 26, y + 26, w / 2 - 52, h / 2 - 52); }
    } else if (kind === 'cubes') {
      const a = w / 6, b = h / 4; // each cube: a light lid over a grey and a dark side
      for (let r = -1; r < 3; r++) for (let c = -1; c < 7; c += 2) for (const [ox, oy] of [[0, 0], [1, 1]]) {
        const x = (c + ox + 0) * a, y = (r * 2 + oy) * b, t = b / 3;
        poly('#e4dccb', [x, y], [x + a, y - t], [x + 2 * a, y], [x + a, y + t]); poly('#8f8a8b', [x, y], [x + a, y + t], [x + a, y + b + t], [x, y + b]); poly('#5c3a40', [x + 2 * a, y], [x + a, y + t], [x + a, y + b + t], [x + 2 * a, y + b]);
      }
    } else {
      const n = 64, s = w / n, key = ['11111110', '10000010', '10111010', '10101010', '10100010', '10111110', '10000000', '11111111'];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const K = (i < 32) !== (j < 32), on = K ? key[(j >> 1) % 8][(i >> 1) % 8] === '1' : i % 32 === 15 && j % 32 === 15, v = on ? 48 + rng() * 26 : 206 + rng() * 34; g.fillStyle = `rgb(${v},${v * 0.965},${v * 0.9})`; g.fillRect(i * s, j * s, s - 0.6, s - 0.6); }
    }
    mottle(g, w, h, rng, 4000, 0.06, 7);
  });
}

// One coffer of a timber ceiling: a frame of beams round a stepped, painted panel with a gilt rosette.
function coffers(seed) {
  return texFeat(256, 256, (g, w, h) => {
    const rng = mulberry32(seed); g.fillStyle = '#6a4a2c'; g.fillRect(0, 0, w, h); mottle(g, w, h, rng, 1800, 0.1, 5);
  }, (g, w, h) => {
    g.fillStyle = 'rgba(70,46,26,1)'; g.fillRect(w * 0.16, h * 0.16, w * 0.68, h * 0.68);
    g.fillStyle = 'rgba(38,26,18,1)'; g.fillRect(w * 0.23, h * 0.23, w * 0.54, h * 0.54);
    g.fillStyle = 'rgba(30,40,70,1)'; g.fillRect(w * 0.29, h * 0.29, w * 0.42, h * 0.42);
    g.fillStyle = 'rgba(214,170,78,1)'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.1, 0, 6.283); g.fill();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * 0.11, h / 2 + Math.sin(a) * w * 0.11, w * 0.045, 0, 6.283); g.fill(); }
  }, 1, 3);
}

// Stucco relief for a vault, white on white: square panels, each a moulded frame round a rosette or
// a medallion by turns. One repeat is two panels by two.
function stucco(seed) {
  return texFeat(256, 256, (g, w, h) => { g.fillStyle = '#ece4d4'; g.fillRect(0, 0, w, h); mottle(g, w, h, mulberry32(seed), 1200, 0.035, 4); }, (g) => {
    const ring = (x, y, r, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); };
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * 128, y = r * 128, m = x + 64, n = y + 64;
      g.fillStyle = '#ddd3c0'; g.fillRect(x + 14, y + 14, 100, 100);                      // the sunk field
      g.strokeStyle = '#fbf6ea'; g.lineWidth = 5; g.strokeRect(x + 12, y + 12, 104, 104);  // its frame, a double moulding
      g.lineWidth = 2.5; g.strokeRect(x + 21, y + 21, 86, 86);
      if ((r + c) % 2) { // a rosette: two rings of petals
        for (const [k, d, a, b] of [[8, 21, 13, 6], [8, 11, 8, 4]]) for (let i = 0; i < k; i++) {
          const t = ((i + (d < 15 ? 0.5 : 0)) / k) * 6.283; g.save(); g.translate(m + Math.cos(t) * d, n + Math.sin(t) * d); g.rotate(t);
          g.fillStyle = '#fbf6ea'; g.strokeStyle = '#b9ad98'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 6.283); g.fill(); g.stroke(); g.restore();
        }
        g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(m, n, 5, 0, 6.283); g.fill();
      } else { // a medallion with a wreath and a star
        ring(m, n, 33, '#fbf6ea', 5); ring(m, n, 25, '#b9ad98', 1.5);
        for (let i = 0; i < 24; i++) { const t = (i / 24) * 6.283; g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(m + Math.cos(t) * 28, n + Math.sin(t) * 28, 2.2, 0, 6.283); g.fill(); }
        g.beginPath(); for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283, q = i % 2 ? 7 : 20; g.lineTo(m + Math.cos(t) * q, n + Math.sin(t) * q); } g.closePath(); g.fillStyle = '#fffaf0'; g.fill();
      }
    }
  }, 2, 1.6);
}

// Plant textures are data rather than canvas: a canvas forgets the colour of clear pixels, which
// would put a dark rim round every leaf.
function plantTex(seed, draw) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.lineCap = 'round'; draw(g, mulberry32(seed), S);
  const d = g.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4), av = [0, 0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; for (let k = 0; k < 3; k++) av[k] += d[i + k] * a; av[3] += a; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, o = ((S - 1 - y) * S + x) * 4, a = d[i + 3] / 255, solid = Math.min(1, a * 3);
    for (let k = 0; k < 3; k++) out[o + k] = d[i + k] * solid + (av[k] / av[3]) * (1 - solid);
    out[o + 3] = d[i + 3];
  }
  const t = finish(new THREE.DataTexture(out, S, S, THREE.RGBAFormat));
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  return t;
}
const hsl = (r, h, s, l) => `hsl(${h + (r() - 0.5) * 22},${s + (r() - 0.5) * 14}%,${l + (r() - 0.5) * 26}%)`;

// pine: tufts of long needles bursting from the ends of twigs
function needleTex(seed) {
  return plantTex(seed, (g, r, S) => {
    for (let i = 0; i < 17; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * S * 0.33, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      for (let k = 0; k < 46; k++) {
        const b = r() * 6.283, l = S * (0.07 + r() * 0.075); g.strokeStyle = hsl(r, 82, 30, 66); g.lineWidth = 1.5 + r() * 1.1;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * 0.6, y + Math.sin(b) * l * 0.6, x + Math.cos(b + 0.2) * l, y + Math.sin(b + 0.2) * l + 3); g.stroke();
      }
    }
  });
}
// cypress: upright feathers of tiny scales
function sprayTex(seed) {
  return plantTex(seed, (g, r, S) => {
    for (let i = 0; i < 15; i++) {
      const x0 = S * (0.24 + r() * 0.52), y0 = S * (0.5 + r() * 0.46), len = S * (0.3 + r() * 0.3), lean = (x0 / S - 0.5) * 0.5 + (r() - 0.5) * 0.25;
      for (let t = 0; t < 1; t += 0.045) {
        const x = x0 + lean * len * t, y = y0 - len * t, w = S * 0.05 * (1 - t * 0.8);
        for (const s of [-1, 1]) { g.strokeStyle = hsl(r, 86, 26, 62); g.lineWidth = 3.2 - t * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * w * (0.6 + r() * 0.7), y - w * (0.9 + r() * 0.8)); g.stroke(); }
      }
    }
  });
}
// oak, olive and the like: small pointed leaves along twigs
function leafTex(seed) {
  return plantTex(seed, (g, r, S) => {
    for (let i = 0; i < 15; i++) {
      const a = r() * 6.283, x0 = S / 2 + Math.cos(a) * S * 0.08, y0 = S / 2 + Math.sin(a) * S * 0.08, len = S * (0.2 + r() * 0.2), b = a + (r() - 0.5);
      g.strokeStyle = '#8a7a58'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(b) * len, y0 + Math.sin(b) * len); g.stroke();
      for (let k = 0; k < 11; k++) {
        const t = (k + 1) / 11, c = b + (k % 2 ? 1 : -1) * (0.5 + r() * 0.5), l = S * (0.04 + r() * 0.022), x = x0 + Math.cos(b) * len * t, y = y0 + Math.sin(b) * len * t;
        g.fillStyle = hsl(r, 78, 26, 64); g.beginPath(); g.ellipse(x + Math.cos(c) * l, y + Math.sin(c) * l, l, l * 0.42, c, 0, 6.283); g.fill();
      }
    }
  });
}
// turf seen from above: thousands of short blades lying every way
function turf(seed) {
  return tex(512, 512, (g, w, h) => {
    const r = mulberry32(seed); g.fillStyle = '#a9a690'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 15000; i++) {
      const x = r() * w, y = r() * h, a = r() * 6.283, l = 5 + r() * 13, v = 105 + (i / 15000) * 90 + r() * 45;
      g.strokeStyle = `rgba(${v + 6},${v + 4},${v * 0.82},0.75)`; g.lineWidth = 1 + r() * 1.2;
      for (const ox of x < 20 ? [0, w] : x > w - 20 ? [0, -w] : [0]) for (const oy of y < 20 ? [0, h] : y > h - 20 ? [0, -h] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
  });
}
// bark: long, broken, upright plates with dark furrows between
function barkTex(seed) {
  return texFeat(256, 512, (g, w, h) => { g.fillStyle = '#7a6350'; g.fillRect(0, 0, w, h); mottle(g, w, h, mulberry32(seed), 5000, 0.14, 5); }, (g, w, h) => {
    const r = mulberry32(seed + 1);
    for (let i = 0; i < 130; i++) {
      const x = r() * w, y = r() * h, l = 30 + r() * 90;
      g.strokeStyle = `rgba(48,36,27,${0.35 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 4;
      for (const oy of [-h, 0]) for (const ox of [-w, 0, w]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + 9 * Math.sin(i), y + oy + l * 0.5, x + ox + 5 * Math.cos(i * 2), y + oy + l); g.stroke(); }
    }
  }, 1, 3);
}

function speckled(base, seed, n = 3000, amt = 0.1) {
  return tex(256, 256, (g, w, h) => { const rng = mulberry32(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); mottle(g, w, h, rng, n, amt, 4); });
}

// ---------- painted walls with openings ----------

function plaster(g, w, h, rng, img) {
  if (!photoBase(g, w, h, img, '#f1eadc', 0.8, 2)) mottle(g, w, h, rng, 3000, 0.05, 5);
  for (let i = 0; i < 26; i++) {
    const x = rng() * w, len = 30 + rng() * 140;
    const gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, `rgba(70,55,40,${0.05 + rng() * 0.07})`); gr.addColorStop(1, 'rgba(70,55,40,0)');
    g.save(); g.translate(x, rng() * h); g.fillStyle = gr; g.fillRect(0, 0, 3 + rng() * 8, len); g.restore();
  }
}

// Beside a painted wall, for every point of it: how far behind the front it stands, how thick it is, and for round things which way the
// surface leans. `metre`: metres to a unit of the drawing; `out`: how far things may stand out before the wall; `least`: the thinnest thing
// the line of sight can't step over.
function depthPicture(w, h, fine, metre, deep, out, least) {
  const W = w * fine, H = h * fine, far = new Uint8Array(W * H * 4), span = deep + out; let at = 0, thick = span;
  const byte = (m) => Math.max(0, Math.min(255, Math.round((m / span) * 255)));
  const mark = (x0, y0, cw, ch, round) => {
    for (let Y = Math.max(0, Math.ceil(y0 * fine - 0.5)); Y + 0.5 < Math.min(H, (y0 + ch) * fine); Y++) for (let X = Math.max(0, Math.ceil(x0 * fine - 0.5)); X + 0.5 < Math.min(W, (x0 + cw) * fine); X++) {
      const o = ((H - 1 - Y) * W + X) * 4; let d = at, th = thick, nx = 0, ny = 0;
      if (typeof round === 'function') { if (!round((X + 0.5) / fine, (Y + 0.5) / fine)) continue; } else if (round) {
        const u = ((X + 0.5) / fine - x0) / (cw / 2) - 1, v = round === 'ball' ? ((Y + 0.5) / fine - y0) / (ch / 2) - 1 : 0, q = 1 - u * u - v * v; if (q <= (GFX.lean ? 0.16 : 0.05)) continue; // not the very rim, where the paint is blurred
        const b = Math.sqrt(q), R = (cw / 2) * metre, e = (v * cw) / ch, l = Math.hypot(u, e, b); nx = u / l; ny = -e / l; d += R * (1 - b); th = Math.max(least, 2 * R * b);
      }
      far[o] = byte(d + out); far[o + 1] = byte(th); far[o + 2] = 128 + Math.round(nx * 127); far[o + 3] = 128 + Math.round(ny * 127);
    }
  };
  return { mark, at: (m, th = thick) => { at = m; thick = th; }, done: () => { const t = new THREE.DataTexture(far, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; } };
}

// Upper storeys of an apartment block: 4 bays x 4 storeys per repeat, no two windows quite alike. The
// light layer of each window also shapes the normal map, so sills and frames catch the sun.
const FLAT_DEEP = 0.64, FLAT_OUT = 0.16; // metres behind and before the wall
function insulaWall(seed, img) {
  const rng = mulberry32(seed * 31), own = mulberry32(seed * 53), pick = (...l) => l[Math.floor(rng() * l.length)], M = 12.5 / 1024, least = GFX.lean ? 0.06 : 0.026;
  const pic = depthPicture(1024, 1024, GFX.lean ? 1 : 2, M, FLAT_DEEP, FLAT_OUT, least), at = (m, th = 1) => pic.at(m, Math.max(th, least));
  at(0); pic.mark(0, 0, 1024, 1024);
  const t = texFeat(1024, 1024, (g, w, h) => {
    plaster(g, w, h, mulberry32(seed), img);
    for (let r = 0; r < 4; r++) { // plaster fallen away from the brick here and there, and grime under the eaves of each floor
      const y = r * 256; const gr = g.createLinearGradient(0, y, 0, y + 34); gr.addColorStop(0, 'rgba(70,50,34,0.34)'); gr.addColorStop(1, 'rgba(70,50,34,0)'); g.fillStyle = gr; g.fillRect(0, y, w, 34);
      if (!(r % 2)) continue;
      const x = rng() * 760, y1 = y + 176, ring = Array.from({ length: 26 }, (_, k) => { const t = (k / 26) * 6.283, q = 0.78 + 0.16 * Math.sin(t * 3 + x) + rng() * 0.12; return [x + 70 + Math.cos(t) * 46 * q, y1 + 30 + Math.sin(t) * 24 * q]; });
      const within = (a, b) => { let odd = false; for (let i = 0, j = 25; i < 26; j = i++) { const [p, q] = ring[i], [u, v] = ring[j]; if (q > b !== v > b && a < ((u - p) * (b - q)) / (v - q) + p) odd = !odd; } return odd; };
      g.save(); g.beginPath(); for (const [a, b] of ring) g.lineTo(a, b); g.clip(); g.fillStyle = '#b3a288'; g.fillRect(x, y1 - 10, 140, 90); // the mortar, and in it the bricks in their courses
      for (let k = -2; k < 15; k++) for (let n = -1; n < 7; n++) { g.fillStyle = `hsl(${15 + own() * 9},${38 + own() * 14}%,${39 + own() * 14}%)`; g.fillRect(x + n * 23 + (k % 2 ? 11 : 0), y1 + k * 4.6, 21.6, 3.5); }
      g.restore(); at(0.025); pic.mark(x, y1 - 10, 140, 90, within);
    }
  }, (g) => {
    const put = (col, x, y, cw, ch) => { g.fillStyle = col; g.fillRect(x, y, cw, ch); pic.mark(x, y, cw, ch); };
    const ball = (col, x, y, rx, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); pic.mark(x - rx, y - ry, rx * 2, ry * 2, 'ball'); };
    // cloth hanging in soft folds, a strip at a time; with `from` and `to` only a stripe woven into it, measured up from the hem
    const folds = (col, x, y, cw, long, m, swing, n, from = 0, to = 0) => { const N = Math.ceil(cw / 0.75); for (let k = 0; k < N; k++) { const t = k / N, w = t * n * 6.283 + Math.sin(t * 7) * 0.8, l = long(t); at(m - swing * Math.sin(w), m < 0 ? 1 : 0.04); const y0 = from ? y + l - from : y, h = from ? from - to : l; put(col, x + t * cw, y0, cw / N + 0.2, h); const s = Math.cos(w) * 0.55 + Math.sin(w) * 0.45; g.fillStyle = s > 0 ? `rgba(255,238,210,${s * 0.16})` : `rgba(28,16,8,${-s * 0.42})`; g.fillRect(x + t * cw, y0, cw / N + 0.2, h); } };
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const small = rng() < 0.16, ww = small ? 50 : 66 + rng() * 14, wh = small ? 62 : 98 + rng() * 14, cx = c * 256 + 128 + (rng() - 0.5) * 22, top = r * 256 + 178 - wh, x = cx - ww / 2;
      g.fillStyle = 'rgba(60,45,30,0.15)'; g.fillRect(x - 3, top + wh, ww + 6, 26 + rng() * 34); // streaks below the sill
      if (!small && rng() < 0.55) { // a relieving arch of brick, its bricks standing on end
        g.save(); g.beginPath(); g.moveTo(x - 9, top + 2); g.quadraticCurveTo(cx, top - 34, x + ww + 9, top + 2); g.clip(); g.fillStyle = '#b3a288'; g.fillRect(x - 12, top - 34, ww + 24, 40);
        for (let k = -14; k <= 14; k++) { g.save(); g.translate(cx, top + 62); g.rotate(k * 0.052); g.fillStyle = `hsl(${15 + own() * 9},${42 + own() * 14}%,${40 + own() * 13}%)`; g.fillRect(-1.9, -96, 3.8, 50); g.restore(); } g.restore(); }
      at(0.08); put('#5c4027', x - 6, top - 6, ww + 12, wh + 12); g.fillStyle = 'rgba(255,220,170,0.16)'; g.fillRect(x - 6, top + wh + 1, ww + 12, 2); // the frame, set back in the wall
      const gr = g.createLinearGradient(0, top, 0, top + wh); gr.addColorStop(0, '#0f0d0b'); gr.addColorStop(1, '#352c24'); g.fillStyle = gr; g.fillRect(x, top, ww, wh); at(FLAT_DEEP - 0.02); pic.mark(x, top, ww, wh);
      const kind = pick('open', 'half', 'shut', 'folded', 'folded', 'lattice'), wood = pick('#7a5733', '#66523a', '#5f6a55', '#8a4a34');
      const leaf = (a, b, m) => { // a shutter: two stiles, three rails and slats between
        const th = m < 0 ? 1 : 0.045; at(m, th); put(wood, a, top, b, wh); g.save(); g.beginPath(); g.rect(a, top, b, wh); g.clip(); grain(g, a, top, b, wh, own, 26);
        for (let y = top + 7; y < top + wh - 6; y += 5) { if (Math.abs(y - top - wh / 2) < 5) continue; at(m + 0.014, th - 0.014); pic.mark(a + 5, y, b - 10, 2.2); g.fillStyle = 'rgba(24,14,6,0.55)'; g.fillRect(a + 5, y, b - 10, 1.7); g.fillStyle = 'rgba(255,225,175,0.16)'; g.fillRect(a + 5, y + 1.8, b - 10, 1.2); }
        g.strokeStyle = 'rgba(30,18,8,0.55)'; g.lineWidth = 1; g.strokeRect(a + 0.5, top + 0.5, b - 1, wh - 1); g.strokeRect(a + 5, top + 6, b - 10, wh - 12); g.restore();
      };
      if (kind === 'half') leaf(x, ww / 2, 0.1); if (kind === 'shut') { leaf(x, ww / 2 - 0.7, 0.1); leaf(cx + 0.7, ww / 2 - 0.7, 0.1); } if (kind === 'folded') { leaf(x - ww / 2 - 7, ww / 2, -0.055); leaf(x + ww + 7, ww / 2, -0.055); }
      if (kind === 'lattice') { at(0.11, 0.035); for (let k = 1; k < 5; k++) { put('#8b6b47', x + (ww * k) / 5 - 1.5, top, 3, wh); } at(0.1, 0.035); for (let k = 1; k < 7; k++) { const y = top + (wh * k) / 7 - 1.5; put('#8b6b47', x, y, ww, 3); g.fillStyle = 'rgba(30,18,8,0.4)'; g.fillRect(x, y + 2.2, ww, 0.8); } }
      if ((kind === 'open' || kind === 'folded') && own() < 0.4) { // a curtain drawn to one side, behind the frame
        const cw = ww * (0.26 + own() * 0.14), cx0 = own() < 0.5 ? x : x + ww - cw, col = ['#83493a', '#a08f6e', '#61706a'][Math.floor(own() * 3)];
        folds(col, cx0, top, cw, () => wh, 0.18, 0.018, 5); g.fillStyle = 'rgba(12,8,5,0.3)'; g.fillRect(cx0, top, cw, 16);
      }
      at(-0.1); put('#d8cfbd', x - 10, top + wh + 5, ww + 20, 8); g.fillStyle = 'rgba(70,52,36,0.35)'; g.fillRect(x - 10, top + wh + 11.6, ww + 20, 1.4); // the sill
      const airing = kind === 'open' && rng() < 0.6; if (airing) { const cl = pick('#96604c', '#a98f68', '#cfc4ac'), cw = ww * 0.62, hem = (t) => 34 + 3 * Math.sin(t * 9 + c) + 1.5 * Math.sin(t * 23 + r), cx0 = x + 8; folds(cl, cx0, top + wh + 2, cw, hem, -0.128, 0.014, 4.5); folds('#5e3f30', cx0, top + wh + 2, cw, hem, -0.13, 0.014, 4.5, 8, 5.5); } // bedding hung out to air
      if (kind !== 'open') rng(); if (kind === 'folded' ? own() < 0.5 : kind === 'open' && !airing) for (let k = 0; k < 3; k++) { // pots of herbs on the sill of an open window
        const a = x + 11 + k * 22, b = top + wh + 5; at(-0.09); g.fillStyle = '#9a5c3a'; g.fillRect(a - 6, b - 13, 12, 13); pic.mark(a - 6, b - 13, 12, 13, 'tub'); at(-0.1); g.fillStyle = '#b06c47'; g.fillRect(a - 7.2, b - 15, 14.4, 3); pic.mark(a - 7.2, b - 15, 14.4, 3, 'tub');
        for (let m = 0; m < 26; m++) { const q = own() * 6.283, d = Math.sqrt(own()), hue = 74 + own() * 34; at(-0.12 + d * 0.05); ball(`hsl(${hue},${26 + own() * 20}%,${20 + own() * 20}%)`, a + Math.cos(q) * d * 9.5, b - 22 + Math.sin(q) * d * 7.5, 2 + own() * 1.5, 1.7 + own() * 1.2); }
      }
    }
    for (let r = 0; r < 4; r += 2) { const y = r * 256 + 244; at(-0.05); put('#cdbfa6', 0, y + 3, 1024, 9); at(-0.09); put('#d6c9b1', 0, y, 1024, 4); g.fillStyle = 'rgba(70,52,36,0.3)'; g.fillRect(0, y + 4, 1024, 1); g.fillRect(0, y + 12, 1024, 1.4); } // a moulding every other floor
  }, GFX.lean ? 0.75 : 2);
  t.depth = pic.done();
  return t;
}

// The limewashed plaster of house fronts: brush strokes, hair cracks, small chips where the darker mortar shows.
function limed(seed, img) {
  return tex(1024, 1024, (g, w, h) => {
    const rng = mulberry32(seed); if (!photoBase(g, w, h, img, '#efe7d6', 0.82)) mottle(g, w, h, rng, 3000, 0.05, 5);
    for (let i = 0; i < 420; i++) { const x = rng() * w, y = rng() * h, l = 40 + rng() * 120; g.strokeStyle = rng() < 0.5 ? `rgba(255,252,240,${0.05 + rng() * 0.08})` : `rgba(150,125,95,${0.03 + rng() * 0.05})`; g.lineWidth = 6 + rng() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 30, y + l); g.stroke(); }
    for (let i = 0; i < 9; i++) { let x = rng() * w, y = rng() * h; g.strokeStyle = 'rgba(95,75,55,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (rng() - 0.5) * 34, y += 8 + rng() * 18); g.stroke(); }
    for (let i = 0; i < 16; i++) { const x = rng() * w, y = rng() * h, a = 3 + rng() * 11; g.fillStyle = `rgba(${150 + rng() * 25},${118 + rng() * 15},90,0.55)`; g.beginPath(); for (let k = 0; k < 11; k++) { const t = (k / 11) * 6.283, d = a * (0.6 + rng() * 0.6); g.lineTo(x + Math.cos(t) * d * 1.3, y + Math.sin(t) * d); } g.fill(); }
  }, GFX.lean ? 0.5 : 1);
}
const grain = (g, x, y, w, h, rng, n, up = true) => { for (let i = 0; i < n; i++) { g.fillStyle = rng() < 0.6 ? `rgba(35,20,8,${0.05 + rng() * 0.16})` : `rgba(255,225,180,${0.03 + rng() * 0.09})`; if (up) g.fillRect(x + rng() * w, y + rng() * h * 0.6, 0.6 + rng() * 1.6, h * (0.15 + rng() * 0.4)); else g.fillRect(x + rng() * w * 0.6, y + rng() * h, w * (0.15 + rng() * 0.4), 0.6 + rng() * 1.6); } };
// Shutters, doors and the plank walls that closed a shop: upright boards, 4 m across, with their joints and nails.
function boards(seed) {
  const n = 22, rng = mulberry32(seed);
  return texFeat(1024, 1024, (g, w, h) => {
    for (let i = 0; i < n; i++) { const x = (i * w) / n, bw = w / n + 1, l = 27 + rng() * 11, c = 24 + rng() * 9; g.fillStyle = `hsl(${c},${28 + rng() * 14}%,${l}%)`; g.fillRect(x, 0, bw, h); g.save(); g.beginPath(); g.rect(x, 0, bw, h); g.clip(); grain(g, x, 0, bw, h, rng, 46); for (let k = 0; k < 3; k++) { const y = rng() * h; g.fillStyle = 'rgba(30,16,6,0.5)'; g.beginPath(); g.ellipse(x + bw * (0.25 + rng() * 0.5), y, 3, 6, 0, 0, 7); g.fill(); } g.restore(); }
  }, (g, w, h) => { for (let i = 0; i < n; i++) { const x = (i * w) / n; g.fillStyle = '#120b05'; g.fillRect(x - 1.5, 0, 3.5, h); for (let y = 40; y < h; y += 170) { g.fillStyle = '#d8c7a8'; g.globalAlpha = 0.25; g.fillRect(x + w / n / 2 - 2, y, 4, 4); g.globalAlpha = 1; } } }, GFX.lean ? 0.5 : 1, 2);
}

// Street level seen from further off: shops (tabernae), 8 bays x 1 storey per repeat, their rooms dim rather than black.
// The plaster is left pale: `shopColours` gives it the colour of each house.
const SHOPS = 8, SHOP_DEEP = 2.6;
function shopWall(seed, img) {
  const rng = mulberry32(seed), B = 256, open = [184, 128, 176, 150, 190, 84, 168, 140], pick = (l) => l[Math.floor(rng() * l.length)];
  const fine = GFX.lean ? 1 : 2, M = 0.0155, pic = depthPicture(B * SHOPS, 256, fine, M, SHOP_DEEP, 0, GFX.lean ? 0.3 : 0.06), { mark } = pic;
  let flatDeep = 0; const back_ = (m, th = SHOP_DEEP) => { flatDeep = m; pic.at(m, th); };
  mark(0, 0, B * SHOPS, 256);
  const t = texFeat(B * SHOPS, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 1024) { g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, 0, 1024, h); g.clip(); plaster(g, 1024, h, rng, img); g.restore(); }
    g.fillStyle = 'rgba(142,58,42,0.85)'; g.fillRect(0, h * 0.64, w, h * 0.36); g.fillStyle = 'rgba(240,225,190,0.8)'; g.fillRect(0, h * 0.63, w, 3);
    mottle(g, w, h, rng, 4400, 0.05, 4);
  }, (g, w, h) => {
    let flat = false; // shade, which has no place of its own
    open.forEach((ow, c) => {
      const x = c * B + (B - ow) / 2 + [-6, 8, 0, -10, 4, -44, 10, -4][c], top = c === 5 ? 60 : 52, H = h - top, L = H - 46, put = (col, a, b, cw, ch) => { g.fillStyle = col; g.fillRect(x + a, top + b, cw, ch); if (!flat) mark(x + a, top + b, cw, ch); };
      const tub = (col, a, b, cw, ch) => { flat = true; put(col, a, b, cw, ch); flat = false; mark(x + a, top + b, cw, ch, 'tub'); };
      const oval = (col, a, b, rx, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(x + a, top + b, rx, ry, 0, 0, 7); g.fill();
        const R = Math.max(rx, ry), lit = g.createRadialGradient(x + a - rx * 0.35, top + b - ry * 0.45, 0, x + a, top + b, R * 1.05); lit.addColorStop(0, 'rgba(255,235,200,0.2)'); lit.addColorStop(0.45, 'rgba(255,235,200,0)'); lit.addColorStop(1, 'rgba(20,10,4,0.42)'); g.fillStyle = lit; g.fill(); mark(x + a - rx, top + b - ry, rx * 2, ry * 2, 'ball'); };
      const jar = (col, a, b, w2, tall) => { oval(col, a, b - tall * 0.42, w2, tall * 0.42); const m = flatDeep; pic.at(m + w2 * 0.6 * M); tub(col, a - w2 * 0.38, b - tall, w2 * 0.76, tall * 0.3); pic.at(m + w2 * 0.45 * M); tub(col, a - w2 * 0.55, b - tall, w2 * 1.1, 2.5); pic.at(m); };
      const planks = (a, b, n) => { for (let k = 0; k < n; k++) put(k % 2 ? '#6a4a2c' : '#775534', a + (k * b) / n, 0, b / n - 1.5, H); };
      const shelf = (y, a, b) => { back_(SHOP_DEEP - 0.35, 0.25); put('#6e4f31', a, y, b - a, 5); for (let u = a + 8; u < b - 6; u += 13) if (rng() < 0.8) jar(pick(['#8a5538', '#9c7048', '#75593f', '#a58a68']), u + rng() * 3, y, 4 + rng() * 1.8, 11 + rng() * 9); };
      if (c !== 5 && c !== 6) { g.strokeStyle = '#a5633f'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 10, top - 14); g.quadraticCurveTo(x + ow / 2, top - 46, x + ow + 10, top - 14); g.stroke(); } // relieving arch
      const back = g.createLinearGradient(0, top, 0, h); back.addColorStop(0, '#33281f'); back.addColorStop(0.35, '#604d3c'); back.addColorStop(1, '#7d6855'); g.fillStyle = back; g.fillRect(x, top, ow, H); back_(SHOP_DEEP); mark(x, top, ow, L); flat = true;
      put('rgba(15,10,6,0.45)', 0, 0, 20, H); put('rgba(15,10,6,0.3)', ow - 14, 0, 14, H); flat = false; // the side walls in shade
      if (c === 0) { shelf(40, 26, 160); shelf(74, 26, 160); back_(0.3, 0.55); put('#93836d', 0, L - 50, ow * 0.6, 50); put('#cdbfa6', 0, L - 55, ow * 0.6 + 3, 6); for (let k = 0; k < 4; k++) put('#2a1d13', 12 + k * 24, L - 54, 13, 4); } // a counter
      if (c === 1) back_(0.18); if (c === 1) planks(0, ow, 8); // shut
      if (c === 2) { shelf(60, 70, 160); back_(1.1, 0.32); for (let k = 0; k < 5; k++) jar(['#8c5a38', '#9d7450'][k % 2], 20 + k * 20, L - 1, 9, 44 + (k % 3) * 9); back_(0.7, 0.4); for (let k = 0; k < 3; k++) oval('#a8946c', ow - 48 + k * 15, L - 13 - (k % 2) * 7, 11, 14); } // jars and sacks
      if (c === 3) { back_(0.18); planks(0, ow * 0.44, 4); back_(0.5, 0.12); for (let k = 0; k < 3; k++) put(['#8f4a38', '#a89770', '#6d7052'][k], ow * 0.52 + k * 20, 12, 16, 46); } // half shut, cloth hung up for sale
      if (c === 4) { shelf(46, 96, 170); back_(SHOP_DEEP - 0.04, 0.04); put('#241a13', 34, 24, 40, 84); back_(0.45, 0.7); put('#7a5a3a', 14, L - 46, ow - 28, 7); back_(0.47, 0.14); for (const a of [20, ow - 28]) put('#5a4028', a, L - 39, 7, 39); back_(0.55, 0.26); for (let k = 0; k < 9; k++) oval(pick(['#9a7040', '#a87f4d', '#8a6238']), 28 + k * 16.5, L - 51, 8, 5); } // loaves on a table, a doorway behind
      if (c === 5) { for (let k = 0; k < 6; k++) { back_(0.15 + k * 0.33); put(['#8b7b66', '#7d6e5a', '#6e604e', '#5e5142', '#4d4236', '#3d342a'][k], 4, L - 13 - k * 13, ow - 8, 13); put('rgba(225,205,170,0.35)', 4, L - 13 - k * 13, ow - 8, 2); put('rgba(20,12,6,0.5)', 4, L - 2 - k * 13, ow - 8, 2); } back_(0.12); put('#2b2119', 118, 6, 34, 40); back_(0); put('#6a4a2c', 114, 1, 42, 5); } // a stair to the flats, and a small window beside it
      if (c === 6) { for (let k = 0; k < 4; k++) { const a = 30 + k * 36; back_(0.35, 0.45); put('#5a4028', a - 13, L - 16, 4, 16); put('#5a4028', a + 9, L - 16, 4, 16); const two = [['#6b7a3a', '#7f8a48'], ['#8a3f2c', '#a65a38'], ['#b08d42', '#94733a'], ['#5d3b4a', '#75505e']][k];
        for (let q = 0; q < 3; q++) { back_(0.47 - q * 0.05); for (let m = 0; m < 6 - (q === 0); m++) oval(pick(two), a - 12.5 + (q === 0) * 2.4 + m * 5 + (rng() - 0.5) * 1.4, L - 47.5 + q * 3.3 + (rng() - 0.5) * 1.4, 3.5 + rng() * 0.6, 3.5 + rng() * 0.4); } // three rows, the hindmost highest
        back_(0.35); tub('#8d6c44', a - 17, L - 39, 34, 23); flat = true; for (let y = 0; y < 23; y += 4) for (let u = 0; u < 34; u += 4) put((u + y) % 8 ? 'rgba(52,34,16,0.2)' : 'rgba(225,190,130,0.12)', a - 17 + u, L - 39 + y, 3.4, 3.2); flat = false; } flat = true; put('#33271c', 0, 0, ow, 20); flat = false; back_(0.4, 0.14); for (let k = 0; k < 6; k++) { const a = 24 + k * 23, d = 10 + rng() * 12, col = pick(['#6f7044', '#94825c', '#7c5a3a']); put('#8a7a5c', a - 0.5, 20, 1.5, d); for (let m = 0; m < 5; m++) oval(col, a + (rng() - 0.5) * 6, 22 + d + m * 4, 4.5, 4); } } // baskets of fruit and greens, bunches hung to dry
      if (c === 7) { back_(0.18); planks(0, ow * 0.3, 3); planks(ow * 0.7, ow * 0.3, 3); back_(0.9, 0.4); put('#5b4029', ow * 0.32, L - 38, ow * 0.36, 6); for (let k = 0; k < 3; k++) jar('#8c5a38', ow * 0.4 + k * 14, L - 38, 5, 16); shelf(52, ow * 0.32, ow * 0.68); } // two leaves standing open
      back_(0); put('#54391f', -10, -14, ow + 20, 14); put('#8f8371', 0, L + 6, ow, H - L); put('#cbbd9f', -4, L, ow + 8, 7); // the beam, and the stone threshold
    });
  }, GFX.lean ? 0.75 : 2);
  t.depth = pic.done();
  for (const m of [t.map, t.normalMap]) m.repeat.set(2 / SHOPS, 1); // walls are measured out two bays to the unit
  return t;
}
// Painted shops take the colour of the house above without a material for each colour. The height coordinate runs from 2k to 2k + 1,
// which looks the same to the texture: k = 0 leaves it as painted, else 1 + tint + 6 x base (0 red, 1 ochre, 2 none).
export const shopRow = (tint, base) => 2 * (1 + tint + 6 * base);
// Near by, the paint is given depth: the line of sight is followed in through the opening until it meets something, so that counters, jars and
// back walls move against each other as one walks past. The flat wall itself stays one flat wall.
const inward = (near, far) => `        vec3 px = dFdx( vViewPosition ), py = dFdy( vViewPosition ), n = cross( px, py ); float away = length( vViewPosition ), deep = 1.0 - smoothstep( ${near}.0, ${far}.0, away ), nn = dot( n, n );
        if ( deep > 0.0 && nn > 0.0 ) {
          // where the line of sight has got to, in texture terms, for each metre behind the front
          vec3 look = - vViewPosition / away; n *= inversesqrt( nn ); if ( dot( n, look ) > 0.0 ) n = - n;
          vec3 o = ( look + n * dot( - n, look ) ) / max( - dot( n, look ), 0.2 ); // vViewPosition points back at the eye, hence the signs below
          float a = dot( px, px ), b = dot( px, py ), c = dot( py, py ), e = - dot( o, px ), f = - dot( o, py ), k = a * c - b * b;
          vec2 go = ( inDx * ( c * e - b * f ) + inDy * ( a * f - b * e ) ) / k * deep;
`;
function shopColours(tints, depth) {
  const list = { value: tints.map((c) => new THREE.Color(c)) };
  const patch = (shader) => {
    shader.uniforms.shopTints = list; shader.uniforms.shopDepth = { value: depth };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShop;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvShop = floor( uv.y * 0.5 + 0.01 );');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vShop;\nuniform vec3 shopTints[${tints.length}];\nuniform sampler2D shopDepth;\nconst float SHOP_DEEP = ${SHOP_DEEP.toFixed(2)};\nvec2 shopAt( vec2 p ) { return textureLod( shopDepth, p, 0.0 ).rg * SHOP_DEEP; }\nbool shopIn( vec2 p, float t ) { vec2 d = shopAt( p ); return t >= d.x && t <= d.x + d.y; }`).replace('#include <map_fragment>', `
      vec2 shopUv = vMapUv, shopLean = vec2( 0.0 ); bool shopBare = false; float shopSun = 1.0, shopNear = 0.0; vec2 inDx = dFdx( vMapUv ), inDy = dFdy( vMapUv ); float shopShade = 1.0;
      {
${inward(40, 70)}          if ( shopAt( vMapUv ).x > 0.02 ) {
            float t0 = 0.0, t1 = SHOP_DEEP; bool met = false;
            for ( int i = 1; i <= SHOP_STEPS; i ++ ) { float t = SHOP_DEEP * ( float( i ) - 0.02 ) / float( SHOP_STEPS ); if ( shopIn( vMapUv + go * t, t ) ) { t1 = t; met = true; break; } t0 = t; }
            if ( met ) for ( int i = 0; i < 6; i ++ ) { float m = 0.5 * ( t0 + t1 ); if ( shopIn( vMapUv + go * m, m ) ) t1 = m; else t0 = m; }
            shopUv = vMapUv + go * t1; vec2 there = shopAt( shopUv ), d = sign( go ) * vec2( 2.0 / 2048.0, 2.0 / 256.0 );
            float side = met ? smoothstep( 0.03, 0.12, t1 - there.x ) : 0.0; // the flank of something, not its face
            shopNear = deep;
            if ( ! met ) shopBare = true; // the back wall
            else if ( there.x < 0.02 ) { // round the corner of the opening
              if ( shopAt( shopUv - vec2( 3.0 * d.x, 0.0 ) ).x > 0.02 ) shopUv.x += sign( go.x ) * ( 0.004 + 0.008 * abs( fract( t1 * 1.7 ) * 2.0 - 1.0 ) ); else shopUv.y += 1.5 * d.y;
              shopShade = mix( 1.0, mix( 0.8, 0.22, sqrt( t1 / SHOP_DEEP ) ), deep );
            } else { shopShade = 1.0 - 0.45 * side * deep; vec2 l = floor( textureLod( shopDepth, shopUv, 0.0 ).ba * 255.0 + 0.5 ) - 128.0; shopLean = l / 127.0 * deep; }
            #if NUM_DIR_LIGHTS > 0
            { // the sun comes in by the opening only: from the place met, back out to the front
              vec3 sun = directionalLights[ 0 ].direction; float up = dot( n, sun ), lit = 0.0;
              if ( up > 0.02 ) {
                vec3 s = ( sun - n * up ) / up; float es = - dot( s, px ), fs = - dot( s, py ); vec2 out_ = ( inDx * ( c * es - b * fs ) + inDy * ( a * fs - b * es ) ) / k;
                for ( int i = 0; i < 4; i ++ ) { vec2 p = vMapUv + go * t1 + out_ * t1 * ( 0.97 + 0.02 * float( i ) ); lit += abs( floor( p.y ) - floor( vMapUv.y ) ) < 0.5 && shopAt( p ).x > 0.02 ? 0.25 : 0.0; }
              }
              shopSun = mix( 1.0, lit, smoothstep( 0.05, 0.2, t1 ) * deep );
            }
            #endif
          }
        }
      }
      vec4 shopInk = textureGrad( map, shopUv, inDx, inDy ); if ( shopBare ) { float x = 1.0 - fract( shopUv.y ) / 0.8, rough = 0.78 + 0.44 * texture2D( wNoise, shopUv * vec2( 1.7, 0.9 ) ).r; shopInk.rgb = mix( shopInk.rgb, rough * mix( mix( vec3( 0.033, 0.021, 0.014 ), vec3( 0.117, 0.074, 0.045 ), clamp( x / 0.35, 0.0, 1.0 ) ), vec3( 0.205, 0.138, 0.091 ), clamp( ( x - 0.35 ) / 0.65, 0.0, 1.0 ) ), shopNear ); }
      diffuseColor *= shopInk;
      if ( vShop > 0.5 ) {
        int k = int( vShop + 0.5 ) - 1, base = k / 6;
        vec3 wall = shopTints[ k - base * 6 ], c = diffuseColor.rgb;
        float low = 1.0 - smoothstep( 0.355, 0.37, fract( shopUv.y ) );
        float red = low * smoothstep( 2.9, 3.6, c.r / max( c.g, 0.001 ) );            // the painted base
        float lime = smoothstep( 0.2, 0.42, c.b );                                    // bare plaster is the only pale thing here
        c = mix( c, c * wall, lime );
        if ( base == 1 ) c = mix( c, vec3( 1.65, 3.7, 2.3 ) * c, red );
        if ( base == 2 ) c = mix( c, wall * 1.95 * c.r, red );
        diffuseColor.rgb = c;
      }
      diffuseColor.rgb *= shopShade;`).replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', '( shopBare ? vec4( 0.5, 0.5, 1.0, 1.0 ) : textureGrad( normalMap, shopUv, inDx, inDy ) )') + '\nif ( shopLean != vec2( 0.0 ) ) normal = normalize( tbn * vec3( shopLean, sqrt( max( 0.05, 1.0 - dot( shopLean, shopLean ) ) ) ) );').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= shopSun; reflectedLight.directSpecular *= shopSun;').replace('#include <common>', `#define SHOP_STEPS ${GFX.lean ? 12 : 44}\n#include <common>`);
  };
  patch.key = 'shops';
  return patch;
}
// The painted upper floors have depth in the same way: windows stand back in the wall; sills, shutters, mouldings and pots stand out before
// it and throw their shadows on it. Plaster and boards get the grain of the walls and shutters that are built.
function flatFronts(depth, lime, rough) {
  const patch = (shader) => {
    Object.assign(shader.uniforms, { flatDepth: { value: depth }, flatLime: { value: lime }, flatRough: { value: rough } });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#define FLAT_FORE ${GFX.lean ? 5 : 16}
#define FLAT_STEPS ${GFX.lean ? 17 : 42}
#define FLAT_SUN 22
#include <common>
uniform sampler2D flatDepth, flatLime, flatRough;
const float FLAT_SPAN = ${(FLAT_DEEP + FLAT_OUT).toFixed(2)}, FLAT_OUT = ${FLAT_OUT.toFixed(2)};
vec2 flatAt( vec2 p ) { return textureLod( flatDepth, p, 0.0 ).rg * FLAT_SPAN - vec2( FLAT_OUT, 0.0 ); }
bool flatIn( vec2 p, float t ) { vec2 d = flatAt( p ); return t >= d.x && t <= d.x + d.y; }`).replace('#include <map_fragment>', `
      vec2 inDx = dFdx( vMapUv ), inDy = dFdy( vMapUv ), flatUv = vMapUv, flatLean = vec2( 0.0 ); float flatSun = 1.0, flatShade = 1.0, flatWall = 0.0, flatRoom = 0.0;
      {
${inward(35, 60)}
            float t0 = - FLAT_OUT, t1 = 0.0; bool met = false; // in fine steps before the wall, longer ones within
            for ( int i = 1; i <= FLAT_STEPS; i ++ ) { t1 = i <= FLAT_FORE ? FLAT_OUT * ( float( i ) / float( FLAT_FORE ) - 1.0 ) + 0.0005 : ( FLAT_SPAN - FLAT_OUT ) * float( i - FLAT_FORE ) / float( FLAT_STEPS - FLAT_FORE ); if ( flatIn( vMapUv + go * t1, t1 ) ) { met = true; break; } t0 = t1; }
            if ( met ) for ( int i = 0; i < 6; i ++ ) { float m = 0.5 * ( t0 + t1 ); if ( flatIn( vMapUv + go * m, m ) ) t1 = m; else t0 = m; }
            flatUv = vMapUv + go * t1; vec4 raw = textureLod( flatDepth, flatUv, 0.0 ); vec2 there = raw.rg * FLAT_SPAN - vec2( FLAT_OUT, 0.0 ), d = sign( go ) * vec2( 1.5 / 1024.0 );
            float side = smoothstep( 0.008, 0.02, t1 - there.x ) * deep; bool plain = abs( there.x ) < 0.002;
            if ( side > 0.0 ) { // the flank of something, not its face: from below, above or beside
              bool upright = abs( flatAt( flatUv - vec2( 0.0, d.y ) ).x - there.x ) < 0.002;
              flatShade = mix( 1.0, upright ? 0.72 : go.y > 0.0 ? 0.5 : 1.05, side );
              if ( plain ) flatUv += upright ? vec2( 3.0 * d.x, 0.0 ) : vec2( 0.0, 3.0 * d.y );
            }
            flatRoom = met ? smoothstep( 0.3, 0.5, t1 ) * deep : deep; if ( ! met ) { side = 0.0; flatShade = 1.0; plain = false; raw.ba = vec2( 128.0 / 255.0 ); } // the room behind: too dim to make anything out
            flatShade *= mix( 1.0, 0.6, deep * smoothstep( 0.1, 0.3, t1 ) );
            flatWall = plain ? 1.0 - smoothstep( 12.0, 34.0, away ) : 0.0;
            flatLean = ( floor( raw.ba * 255.0 + 0.5 ) - 128.0 ) / 127.0 * deep;
            #if NUM_DIR_LIGHTS > 0
            { // what stands between this place and the sun
              vec3 sun = directionalLights[ 0 ].direction; float up = dot( n, sun );
              if ( up > 0.02 ) {
                vec3 s = ( sun - n * up ) / max( up, 0.18 ); float es = - dot( s, px ), fs = - dot( s, py ), reach = t1 + FLAT_OUT - 0.004; vec2 out_ = ( inDx * ( c * es - b * fs ) + inDy * ( a * fs - b * es ) ) / k, from = vMapUv + go * t1;
                for ( int i = 0; i < FLAT_SUN; i ++ ) { float m = 0.004 + reach * ( float( i ) + 0.5 ) / float( FLAT_SUN ); if ( flatIn( from + out_ * m, t1 - m ) ) { flatSun = 1.0 - deep; break; } }
              }
            }
            #endif
        }
      }
      vec4 flatInk = textureGrad( map, flatUv, inDx, inDy );
      if ( flatWall > 0.0 ) flatInk.rgb *= mix( vec3( 1.0 ), textureGrad( flatLime, flatUv * 3.125, inDx * 3.125, inDy * 3.125 ).rgb / vec3( LIME_MEAN ), flatWall );
      flatInk.rgb = mix( flatInk.rgb, vec3( 0.012, 0.0095, 0.0075 ), flatRoom );
      diffuseColor *= flatInk; diffuseColor.rgb *= flatShade;`.replace('LIME_MEAN', lime.mean.map((v) => v.toFixed(3)).join(', '))).replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'textureGrad( normalMap, flatUv, inDx, inDy )') + `
      if ( dot( flatLean, flatLean ) > 0.001 ) normal = normalize( tbn * vec3( flatLean, sqrt( max( 0.05, 1.0 - dot( flatLean, flatLean ) ) ) ) );
      else if ( flatWall > 0.0 ) normal = normalize( normal + tbn * vec3( ( textureGrad( flatRough, flatUv * 3.125, inDx * 3.125, inDy * 3.125 ).xy * 2.0 - 1.0 ) * 0.5 * flatWall, 0.0 ) );`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= flatSun; reflectedLight.directSpecular *= flatSun;');
  };
  patch.key = 'upper floors';
  return patch;
}
// Bedding and cloths hung from the windows: four faded weaves side by side.
function weaves(seed) {
  return tex(256, 128, (g, w, h) => {
    const rng = mulberry32(seed);
    [['#a3705c', '#c9b795'], ['#cfc3a8', '#7d8790'], ['#b89a62', '#8a5a44'], ['#8b8f72', '#cbbf9f']].forEach(([a, b], k) => {
      const x = k * 64; g.fillStyle = a; g.fillRect(x, 0, 64, h); g.fillStyle = b;
      if (k % 2) { g.fillRect(x, h - 26, 64, 5); g.fillRect(x, h - 17, 64, 9); } else for (let i = 6; i < 64; i += 16) g.fillRect(x + i, 0, k ? 3 : 6, h);
    });
    mottle(g, w, h, rng, 1500, 0.07, 3);
    for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(60,45,30,0.06)'; g.fillRect(0, y, w, 1); }
  });
}

// Small leaves close together, for clipped hedges and beds; from afar their colours even out to one green.
function foliage(seed) {
  return tex(512, 512, (g, w, h) => {
    const rng = mulberry32(seed), C = ['#4c5728', '#5f6b32', '#75803f', '#8a9450', '#9ba35e']; g.fillStyle = '#515c2b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = rng() * w, y = rng() * h, r = 3.5 + rng() * 3.5, a = rng() * 6.283; g.fillStyle = C[Math.min(4, Math.floor((i / 9000) * 3 + rng() * 2.4))]; for (const [p, q] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { if (x + p < -9 || x + p > w + 9 || y + q < -9 || y + q > h + 9) continue; g.beginPath(); g.ellipse(x + p, y + q, r, r * 0.55, a, 0, 6.283); g.fill(); } }
  });
}

function seats(seed, img) {
  return tex(256, 256, (g, w, h) => {
    const rng = mulberry32(seed);
    if (!photoBase(g, w, h, img, '#d6cdba', 0.5, 1)) mottle(g, w, h, rng, 1800, 0.08);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(40,30,20,0.45)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, y + 5, w, 4); }
  }, 2);
}

// Adjusts the light a material takes from its surroundings (sky colours, as GLSL vec3s): `diffuse`
// for the soft light falling on it, `mirror` for what it reflects.
function surroundings(key, diffuse, mirror) {
  const patch = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      irradiance *= ${diffuse}; iblIrradiance *= ${diffuse}; radiance *= ${mirror};`);
  };
  patch.key = key;
  return patch;
}

let travBlocks; // the block pattern of travertine, shared with peperino
export async function makeMaterials(onLoad = () => {}) { // onLoad: told what part of the photographs has arrived
  const keys = Object.keys(PHOTO);
  let got = 0; const get = (file) => loadImg(file).then((im) => { onLoad(++got / (2 * keys.length)); return im; });
  const loaded = await Promise.all(keys.flatMap((k) => [get(url(PHOTO[k], 'diff')), get(url(PHOTO[k], 'nor_gl'))]));
  const D = {}, N = {};
  keys.forEach((k, i) => { D[k] = loaded[i * 2]; N[k] = loaded[i * 2 + 1] ? imgTex(loaded[i * 2 + 1], false) : null; });
  const photos = keys.filter((k) => D[k]).length;

  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, side: THREE.DoubleSide, ...o });
  const nm = (k, s = 1) => (N[k] ? { normalMap: N[k], normalScale: new THREE.Vector2(s, s) } : {});
  const ins = insulaWall(14, D.plaster), shp = shopWall(15, D.plaster), relief = new THREE.Vector2(1.6, 1.6);
  const T = {
    stone: D.stone ? washed(D.stone, '#efe8d8', 0.25) : ashlar(11),
    brick: D.brick ? washed(D.brick, '#d09a72', 0.55) : brick(12), // Roman brick was a warm orange-red, lighter than the medieval wall in the photograph
    roof: D.roof ? imgTex(D.roof) : roofTiles(13),
    stucco: D.plaster ? washed(D.plaster, '#ebe2d2', 0.6) : speckled('#ebe2d2', 20, 2500, 0.06),
    sand: D.sand ? washed(D.sand, '#d2bb90', 0.35) : speckled('#cdb68c', 19),
    ground: D.ground ? neutral(D.ground) : speckled('#f0f0f0', 21, 6000, 0.13),
    soft: speckled('#d4d4d4', 22, 9000, 0.16),
    seats: seats(18, D.stone),
  };
  const cut = { vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide };
  const M = {
    marble: std({ map: T.stone, color: '#fffaf0', roughness: 0.8, ...nm('stone', 0.8) }),
    stone: std({ map: T.stone, color: '#b9ab94', ...nm('stone', 1.2) }),
    brick: std({ map: T.brick, color: D.brick ? '#fff0e0' : '#ffffff', ...nm('brick') }),
    stucco: std({ map: T.stucco, ...nm('plaster', 0.5) }),
    roof: std({ map: T.roof, roughness: 0.85, ...nm('roof', 1.4) }),
    // Metals are true metals: nearly all their colour comes from what they reflect.
    bronze: std({ color: '#d9a650', metalness: 0.85, roughness: 0.5, ...nm('roof', 0.8) }), // gilded bronze: roof tiles, letters, fittings
    gold: std({ color: '#e3ac4c', metalness: 0.95, roughness: 0.36 }),                      // gilded statues
    cast: std({ color: '#94724a', metalness: 0.88, roughness: 0.42 }),                      // bare statue bronze, browner than gilding
    palace: std({ map: ins.map, normalMap: ins.normalMap, normalScale: relief, color: '#f5eee0' }),
    shop: std({ map: shp.map, normalMap: shp.normalMap, normalScale: relief }),
    seats: std({ map: T.seats }),
    void: std({ color: '#2b231c', roughness: 1 }),   // the dark behind an opening
    wood: std({ map: tex(256, 256, (g, w, h) => { const rng = mulberry32(61); g.fillStyle = '#f0ece6'; g.fillRect(0, 0, w, h); grain(g, 0, 0, w, h, rng, 260, false); }), color: '#74502f', roughness: 0.9 }),
    shutter: (() => { const t = boards(62); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), color: '#fff2e2', roughness: 0.88 }); })(),
    sand: std({ map: T.sand, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...nm('sand', 0.6) }),
    dark: std({ color: '#3a2a1b', metalness: 0.35, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    // untextured variants for round primitives
    marbleFlat: std({ color: '#efe8da', roughness: 0.75 }),
    column: std({ color: '#f1ebdf', roughness: 0.7, normalMap: flutes(), normalScale: new THREE.Vector2(1, 1) }),
    fine: std({ map: fineMarble(31), color: '#e9dfcc', roughness: 0.62 }),
    ashlar: (() => { const t = marbleBlocks(32); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1, 1), color: '#e6dbc6', roughness: 0.68 }); })(),
    travertine: (() => { const t = travBlocks = marbleBlocks(36, 8, 3); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), color: '#d9c7a6', roughness: 0.86 }); })(),
    peperino: std({ map: travBlocks.map, normalMap: travBlocks.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), color: '#c4b8a1', roughness: 0.9 }), // the grey-brown tuff of the Tabularium
    // awning cloth: a little self-lit so the underside looks like sun coming through linen
    awning: std({ color: '#e6d8ba', roughness: 1, emissive: '#7a6644', emissiveIntensity: 0.55 }),
    awningRed: std({ color: '#a8503a', roughness: 1, emissive: '#5a2418', emissiveIntensity: 0.55 }),
    plank: std({ color: '#a98758', roughness: 0.95 }),
    cloth: std({ map: weaves(64), roughness: 1 }),
    hatch: std({ color: '#a98758', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), // boards lying in the sand, which is itself drawn a little forward
    // fire: a see-through, self-lit sheet that licks and tears as it rises (v runs from base to tip)
    flame: new THREE.ShaderMaterial({
      uniforms: FLAME, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform float uTime; varying vec2 vUv; varying float vPh;
        void main(){
          vUv = uv; vec3 p = position; float k = uv.y * uv.y;
          vPh = floor(p.x * 0.5) * 1.7 + floor(p.z * 0.5) * 2.3;      // a different rhythm for each fire
          float t = uTime + vPh;
          p.x += (sin(t * 7.3 + p.y * 5.0) + 0.6 * sin(t * 13.1 + p.z * 9.0)) * 0.085 * k;
          p.z += (cos(t * 6.1 + p.y * 6.0) + 0.6 * sin(t * 11.7 + p.x * 9.0)) * 0.085 * k;
          p.y += (sin(t * 9.0) * 0.5 + sin(t * 15.7 + uv.x * 6.283) * 0.5) * 0.16 * k;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vPh;
        void main(){
          float t = uTime + vPh, a = vUv.x * 6.2832;
          float n = sin(a * 3.0 + vUv.y * 9.0 - t * 8.0) * sin(a * 5.0 - vUv.y * 13.0 + t * 5.5) * 0.5 + 0.5;
          n = mix(n, sin(a * 2.0 + t * 3.0 - vUv.y * 20.0) * 0.5 + 0.5, 0.4);
          float body = clamp(1.25 * (1.0 - vUv.y) - n * vUv.y * 1.1, 0.0, 1.0);
          vec3 col = mix(vec3(1.0, 0.82, 0.42), vec3(1.0, 0.3, 0.04), smoothstep(0.0, 0.85, vUv.y + n * 0.25));
          gl_FragColor = vec4(col * body * body * 2.6, 1.0);
        }`,
    }),
    floor: std({ map: opusSectile(34), roughness: 0.32 }),
    coffer: (() => { const t = coffers(35); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(2, 2), roughness: 0.7 }); })(),
    glow: std({ color: '#000000', emissive: '#e4ecff', emissiveIntensity: 2.2 }), // daylight seen through a window from indoors
    columnFine: std({ color: '#e4dac6', roughness: 0.66 }), // fully modelled columns: the flutes are real
    door: std({ color: '#7a6238', metalness: 0.45, roughness: 0.45 }),
    roofFlat: std({ color: '#b26c47' }),
    brickFlat: std({ color: '#a9643f' }),
    spiral: (() => { const t = spiralRelief(52); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(3, 3), color: '#ddd2ba', roughness: 0.7 }); })(),
    imperial: (() => { const t = drafted(51); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.7, 0.7), color: '#f0dfc0', roughness: 0.8 }); })(), // the fine stucco of the palace walls, kept in repair
    dress: std({ map: limewash(52), color: '#f4e9d6', roughness: 0.7 }), // and their pilasters, cornices and door frames
    lead: std({ color: '#8e8c86', roughness: 0.7, metalness: 0.05, envMapIntensity: 0.6 }), // sheet lead over the domes
    basket: std({ color: '#b3915a', roughness: 1 }),
    pool: std({ color: '#5e6852', roughness: 0.1, metalness: 0 }), // still, shallow water, greenish over its stone floor
    film: std({ color: '#ffffff', roughness: 0.06, transparent: true, depthWrite: false, defines: { USE_UV: '' } }), // a thin sheet of running water
    // surfaces deep under a roof, where little of the sky reaches (see `shade` below)
    shade: (() => { const t = marbleBlocks(36, 8, 3); return std({ map: t.map, normalMap: t.normalMap, color: '#d9c7a6', roughness: 0.9 }); })(),
    shadePlaster: std({ color: '#cdbfa4', roughness: 0.95 }),
    marbleSeats: (() => { const t = marbleBlocks(39, 8, 3); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), color: '#e6dcc9', roughness: 0.78 }); })(),
    inner: std({ map: fineMarble(36), color: '#ebe2d2', roughness: 0.55 }),   // white marble indoors, out of the rain
    relief: (() => { const t = stucco(39); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.6, 1.6), color: '#ebe2d2', roughness: 0.85 }); })(),
    tread: std({ map: fineMarble(36), color: '#e6dac4', roughness: 0.6 }),  // the same white marble, underfoot
    paving: (() => { const t = marbleBlocks(36, 8, 3); return std({ map: t.map, normalMap: t.normalMap, color: '#e6dac4', roughness: 0.7 }); })(),
    painted: std({ map: limewash(53), color: '#ecd3a2', roughness: 0.9 }), // painted plaster indoors, well kept
    fresco: std({ map: fineMarble(37), color: '#a8452f', roughness: 0.85 }), // the same in deep red
    lava: std({ color: '#4c4844', roughness: 0.95 }),
    giallo: std({ map: fineMarble(37), color: '#dcb673', roughness: 0.5 }),  // yellow Numidian marble, for wall veneer
    pavon: std({ map: fineMarble(38), color: '#d3bfbd', roughness: 0.5 }),   // purple-veined Phrygian marble
    ripple: std({ color: '#ffffff', roughness: 0.12, transparent: true, depthWrite: false, defines: { USE_UV: '' } }), // the surface of a fountain basin, over `pool`
    fruit: std({ color: '#8a3b2b', roughness: 0.7 }),
    greens: std({ map: foliage(67), roughness: 0.9 }), corn: std({ map: speckled('#b39a52', 26, 9000, 0.3), roughness: 1 }),
    basalt: std({ color: '#4a4b4a', roughness: 0.45 }),
    granite: std({ color: '#a87866', roughness: 0.55 }),
    // plants: cards of needles, sprays and leaves, cut out by the texture (see trees.js)
    needles: std({ map: needleTex(61), color: '#969d68', roughness: 0.85, ...cut }), sprays: std({ map: sprayTex(62), color: '#8c9866', roughness: 0.9, ...cut }), leaves: std({ map: leafTex(63), color: '#a1a76e', roughness: 0.75, ...cut }),
    blade: std({ color: '#c3cf8e', roughness: 0.85, vertexColors: true }), soil: std({ map: speckled('#6b5238', 24, 9000, 0.25), roughness: 1 }), earth: std({ map: speckled('#64452a', 27, 9000, 0.09), roughness: 1 }),
    bark: (() => { const t = barkTex(64); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), color: '#ffffff', roughness: 1, vertexColors: true }); })(),
    verde: std({ map: fineMarble(40), color: '#a2ae98', roughness: 0.5 }),   // green marble of Carystus
    porfido: std({ map: fineMarble(42), color: '#a06a60', roughness: 0.5 }), // red Egyptian porphyry
    squares: std({ map: templeFloor(43, 'squares'), roughness: 0.34 }), cubes: std({ map: templeFloor(44, 'cubes'), roughness: 0.36 }), mosaic: std({ map: templeFloor(45, 'mosaic'), roughness: 0.6 }),
    black: std({ map: fineMarble(39), color: '#2f2b28', roughness: 0.55, envMapIntensity: 0.45 }), // the black marble of the Lapis Niger
    ground: (() => { const t = basalt(41, D.ground); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.5, 1.5), vertexColors: true, roughness: 0.95, side: THREE.FrontSide }); })(),
    water: std({ color: '#6c6b47', roughness: 0.22, metalness: 0.1, side: THREE.FrontSide }),
    far: std({ color: '#ffffff', roughness: 1, side: THREE.FrontSide }),
    outland: std({ color: '#ffffff', vertexColors: true, roughness: 1, side: THREE.FrontSide }), // the ground of the outer city and the fields round it
  };
  const viaRelief = M.ground.normalMap.clone(); viaRelief.repeat.set(1, 1); // the ground takes its map at half the scale, the roads do not
  M.via = std({ map: M.ground.map, normalMap: viaRelief, normalScale: new THREE.Vector2(1.3, 1.3), color: '#7d766b', roughness: 0.93 }); // the great roads outside the centre
  const tints = ['#f1e3c6', '#e9cb93', '#e2b98f', '#dba682', '#f5f0e7', '#d39876'];
  M.plaster = tints.map((c) => std({ map: ins.map, normalMap: ins.normalMap, normalScale: relief, color: c }));
  // the same colours as bare plaster, for house fronts whose windows and shops are built rather than painted
  M.shop.userData.patch = shopColours(tints, shp.depth);
  const lime = limed(63, D.plaster); M.plain = tints.map((c) => std({ map: lime, color: c, ...nm('plaster', 0.5) }));
  { // the mean colour of the plaster, in linear light
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(lime.image, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) m[i % 4] += ((d[i] / 255) ** 2.2) / 256; lime.mean = m;
  }
  const fronts = flatFronts(ins.depth, lime, N.plaster ?? ins.normalMap); for (const m of M.plaster) m.userData.patch = fronts;

  // The sky is all these materials are given to reflect, and it is blue and rather dim. Metals get the
  // light of the sunlit stone around them as well. The inlaid floors lie under porticoes, where most
  // of the sky is hidden and the light comes in off the pavement, so theirs is warmer.
  for (const k of ['bronze', 'gold']) M[k].userData.patch = surroundings('gilded', 'vec3(1.0)', 'vec3(2.1, 1.88, 1.55)');
  M.cast.userData.patch = surroundings('cast', 'vec3(1.0)', 'vec3(1.95, 1.8, 1.6)');
  M.pool.userData.patch = surroundings('still water', 'vec3(1.0, 0.95, 0.82)', 'vec3(0.5, 0.45, 0.36)'); // walls and trees stand round a pool, so it mirrors less sky than the open sea
  M.floor.userData.patch = surroundings('indoors', 'vec3(1.45, 1.14, 0.82)', 'vec3(0.9, 0.72, 0.54)');

  // Running water: wet streaks that darken the stone, with brighter threads sliding down them.
  // u counts round the surface, v is metres up it.
  // The country round the city: fields, orchards and groves out to the horizon, with the Tiber running on
  // through them. Worked out from the place on the ground, and evened out where it is too far off to see.
  // Trodden earth, close to: grit from a photograph, turned and mixed so that it does not repeat, with gravel lying in patches. From further
  // off it evens out to a plain 1, so only the ground near the viewer changes. `eSlope` is the lie of the grains, east and south.
  const grit = D.sand && N.sand ? neutral(D.sand) : null, EARTH = grit ? `
      uniform sampler2D earthMap, earthNor; vec2 eSlope = vec2( 0.0 );
      float eHash( vec2 p ){ p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 + p.y ); }
      vec3 earth( vec2 p ){
        float px = max( length( dFdx( p ) ), length( dFdy( p ) ) ), near = 1.0 - smoothstep( 0.008, 0.05, px );
        mat2 turned = mat2( 0.8, 0.6, -0.6, 0.8 ); vec2 q = turned * p / 2.9;
        float part = smoothstep( 0.4, 0.6, texture2D( wNoise, p / 5.3 ).g ), stony = smoothstep( 0.42, 0.72, texture2D( wNoise, p / 13.0 + 0.37 ).r );
        vec3 c = mix( texture2D( earthMap, p / 1.7 ).rgb, texture2D( earthMap, q ).rgb, part ) * 1.62; c = mix( vec3( 1.07, 1.02, 0.95 ), vec3( 1.0 ), 0.4 ) * max( 0.62, 1.04 + ( dot( c, vec3( 0.3, 0.6, 0.1 ) ) - 1.0 ) * 0.7 );
        eSlope = mix( texture2D( earthNor, p / 1.7 ).xy * 2.0 - 1.0, ( texture2D( earthNor, q ).xy * 2.0 - 1.0 ) * turned, part ) * 1.3;
        if ( near > 0.0 ) for ( int k = 0; k < EARTH_SIZES; k ++ ) { // two sizes of stones, each in its own square of a grid
          float size = k == 0 ? 0.13 : 0.31; vec2 g = p / size + float( k ) * 17.0, id = floor( g ), f = fract( g ) - 0.5; float h = eHash( id ), h2 = eHash( id + 41.0 ), h3 = eHash( id + 83.0 );
          if ( h > ( k == 0 ? 0.2 + 0.55 * stony : 0.06 + 0.16 * stony ) ) continue;
          float a = h2 * 6.283, rad = 0.1 + 0.14 * h3; f -= ( vec2( h2, h3 ) - 0.5 ) * 0.45; vec2 d = vec2( f.x * cos( a ) + f.y * sin( a ), ( f.y * cos( a ) - f.x * sin( a ) ) * ( 1.2 + 0.7 * h2 ) );
          float l = length( d ) / rad, w = max( px / ( size * rad ), 0.08 ), on = ( 1.0 - smoothstep( 1.0 - w, 1.0 + w, l ) ) * near;
          c *= 1.0 - 0.35 * near * ( 1.0 - smoothstep( 1.0, 1.5, l ) ) * ( 1.0 - on ); // the earth packed round it
          c = mix( c, mix( vec3( 0.6, 0.57, 0.55 ), vec3( 1.42, 1.36, 1.25 ), h3 ), on * 0.85 ); eSlope = mix( eSlope, f / rad * 0.75, on );
        }
        return c;
      }`.replace('EARTH_SIZES', GFX.lean ? 1 : 2) : `
      vec2 eSlope = vec2( 0.0 ); vec3 earth( vec2 p ){ return vec3( 1.0 ); }`;
  const onEarth = (shader) => { if (grit) { shader.uniforms.earthMap = { value: grit }; shader.uniforms.earthNor = { value: N.sand }; } };
  const LIE = 'normal = normalize( normal + ( viewMatrix * vec4( eSlope.x, 0.0, eSlope.y, 0.0 ) ).xyz * eMuch );';
  const country = (town) => (shader) => {
    const pt = (l) => l.map(([x, z]) => `vec2(${x.toFixed(1)},${z.toFixed(1)})`).join(','), N = TIBER.map((l) => l.length);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;').replace('#include <project_vertex>', '#include <project_vertex>\nvLand = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    if (town) { onEarth(shader); shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${LIE}`); }
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vLand; float eMuch = 0.0;${town ? EARTH : ''}
      float h2( vec2 p ){ p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 + p.y ); }
      float soft( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      float seg( vec2 p, vec2 a, vec2 b ){ vec2 d = b - a; return distance( p, a + d * clamp( dot( p - a, d ) / dot( d, d ), 0.0, 1.0 ) ); }
      ${TIBER.map((l, i) => `float river${i}( vec2 p ){ vec2 q[${N[i]}] = vec2[${N[i]}]( ${pt(l)} ); float d = 1e6; for( int i = 0; i < ${N[i] - 1}; i++ ) d = min( d, seg( p, q[ i ], q[ i + 1 ] ) ); return d; }`).join('\n')}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vLand; float px = max( length( dFdx( p ) ), length( dFdy( p ) ) );
        vec2 g = p / 135.0 + 0.6 * vec2( soft( p / 420.0 ), soft( p / 390.0 + 7.0 ) ), id = floor( g ), f = fract( g ); // the plots
        float one = 1e3, two = 1e3; vec2 cell = id;
        for( int j = -1; j <= 1; j++ ) for( int i = -1; i <= 1; i++ ){ vec2 o = vec2( i, j ), c = id + o; float d = length( o + 0.2 + 0.6 * vec2( h2( c ), h2( c + 19.0 ) ) - f ); if( d < one ){ two = one; one = d; cell = c; } else two = min( two, d ); }
        float k = h2( cell + 3.0 ), v = h2( cell + 11.0 );
        vec3 field = k < 0.2 ? vec3( 0.25, 0.225, 0.11 ) : k < 0.5 ? vec3( 0.135, 0.155, 0.062 ) : k < 0.76 ? vec3( 0.175, 0.175, 0.078 ) : k < 0.86 ? vec3( 0.155, 0.115, 0.07 ) : vec3( 0.095, 0.12, 0.05 );
        field *= 0.85 + 0.3 * v;
        float a = v * 6.283, rows = sin( dot( p, vec2( cos( a ), sin( a ) ) ) * 1.5 ); field *= ( 1.0 + 0.09 * rows * ( 1.0 - smoothstep( 0.4, 1.6, px ) ) ) * ( 0.8 + 0.4 * soft( p / 31.0 ) ); // furrows, vines, lines of trees
        field = mix( vec3( 0.07, 0.095, 0.04 ), field, max( smoothstep( 0.02, 0.05, two - one ), smoothstep( 10.0, 40.0, px ) ) ); // hedges between
        float wood = smoothstep( 0.52, 0.62, soft( p / 520.0 + 40.0 ) * 0.75 + soft( p / 95.0 ) * 0.25 ); field = mix( field, vec3( 0.055, 0.078, 0.032 ) * ( 0.7 + 0.6 * soft( p / 9.0 ) ), wood );
        field = mix( field, vec3( 0.145, 0.15, 0.07 ), smoothstep( 20.0, 160.0, px ) );
        ${town ? `eMuch = vColor.a * ( 1.0 - smoothstep( 0.0, 0.025, vColor.g - vColor.r ) ); vec3 grit = mix( vec3( 1.0 ), earth( p ), eMuch );
        diffuseColor = vec4( mix( field, vColor.rgb * grit * mix( mix( 0.72, 0.86, eMuch ) + mix( 0.56, 0.28, eMuch ) * soft( p / 1.7 ) * ( 0.6 + 0.8 * soft( p / 9.0 ) ), 1.0, smoothstep( 1.0, 6.0, px ) ), vColor.a ), 1.0 );` : `
        float r = min( min( river0( p ), river1( p ) ), river2( p ) ) + ( soft( p / 60.0 ) - 0.5 ) * 8.0;
        field = mix( vec3( 0.1, 0.125, 0.05 ), field, smoothstep( 48.0, 95.0, r ) );
        diffuseColor.rgb = mix( vec3( 0.2, 0.2, 0.13 ), field, smoothstep( 40.0, 44.0, r ) );`}
      }`);
  };
  M.far.userData.patch = country(false); M.far.userData.patch.key = 'country';
  M.outland.userData.patch = country(true); M.outland.userData.patch.key = 'country and town';
  M.shade.userData.patch = M.shadePlaster.userData.patch = surroundings('shade', 'vec3(0.44, 0.39, 0.33)', 'vec3(0.2)');
  M.inner.userData.patch = M.relief.userData.patch = M.giallo.userData.patch = M.pavon.userData.patch = M.verde.userData.patch = M.porfido.userData.patch = surroundings('indoor walls', 'vec3(1.2, 1.06, 0.92)', 'vec3(0.8, 0.72, 0.62)');
  // steps and paving indoors face up, to a sky that is not there: lit like the inlaid floors
  M.tread.userData.patch = M.paving.userData.patch = M.squares.userData.patch = M.cubes.userData.patch = M.mosaic.userData.patch = surroundings('indoors', 'vec3(1.45, 1.14, 0.82)', 'vec3(0.9, 0.72, 0.54)');
  // the flame of an oil lamp: the same fire, but it hardly sways
  M.lampFlame = new THREE.ShaderMaterial({ uniforms: FLAME, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: M.flame.vertexShader.replaceAll('* k;', '* 0.12 * k;'), fragmentShader: M.flame.fragmentShader });
  M.film.userData.patch = (shader) => {
    shader.uniforms.uTime = FLAME.uTime; shader.uniforms.wetNoise = WEATHER.wNoise;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform sampler2D wetNoise;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wet = smoothstep( 0.3, 0.62, texture2D( wetNoise, vec2( vUv.x * 0.4, vUv.y * 0.03 + uTime * 0.012 ) ).r );
        float thread = smoothstep( 0.55, 0.85, texture2D( wetNoise, vec2( vUv.x * 1.6, vUv.y * 0.035 + uTime * 0.05 ) ).b );
        diffuseColor.rgb = mix( vec3( 0.17, 0.17, 0.14 ), vec3( 0.62, 0.68, 0.69 ), thread );
        diffuseColor.a = 0.1 + 0.3 * wet + 0.2 * thread;`);
  };
  M.film.userData.patch.key = 'film';
  // Water in a basin round a fountain: greener than open sky, with rings running out from the foot.
  // v is metres from where the water lands.
  M.ripple.userData.patch = (shader) => {
    shader.uniforms.uTime = FLAME.uTime; shader.uniforms.wetNoise = WEATHER.wNoise;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform sampler2D wetNoise;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n1 = texture2D( wetNoise, vec2( vUv.x * 0.4, vUv.y * 0.11 - uTime * 0.02 ) ).r;
        float n2 = texture2D( wetNoise, vec2( vUv.x * 1.2, vUv.y * 0.3 - uTime * 0.05 ) ).b;
        float ring = smoothstep( 0.35, 1.0, sin( vUv.y * 11.0 - uTime * 4.0 + n1 * 9.0 ) ) * ( 0.3 + 0.7 * n2 ) * exp( -vUv.y * 0.75 );
        float froth = smoothstep( 0.4, 0.8, n2 ) * exp( -vUv.y * 9.0 );
        float light = clamp( ring * 0.38 + froth, 0.0, 1.0 );
        diffuseColor.rgb = mix( vec3( 0.13, 0.2, 0.18 ), vec3( 0.66, 0.74, 0.75 ), light );
        diffuseColor.a = mix( 0.5, 0.7, light );`);
  };
  M.ripple.userData.patch.key = 'ripple';

  // Leaves keep the light of the crown they belong to, whichever way each card is turned, let some sun
  // through, and are fattened with distance, where a shrunken texture would otherwise thin them out.
  for (const m of [M.needles, M.sprays, M.leaves, M.blade]) {
    const cards = m !== M.blade;
    m.userData.patch = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\nnonPerturbedNormal = normal;\n#endif');
      if (cards) shader.fragmentShader = shader.fragmentShader
        .replace('#include <alphatest_fragment>', `{ vec2 px = vMapUv * 256.0; float lod = max( 0.0, 0.5 * log2( max( dot( dFdx( px ), dFdx( px ) ), dot( dFdy( px ), dFdy( px ) ) ) ) ); diffuseColor.a *= 1.0 + lod * 0.28; }
          #include <alphatest_fragment>`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 0.34, 0.33, 0.13 );');
    };
    m.userData.patch.key = cards ? 'leaf' : 'blade';
  }

  const slabs = marbleBlocks(33, 6, 4);
  // The ground shows paving only where `aPave` says so; grass, earth and sand get a soft grain instead.
  M.ground.userData.patch = (shader) => {
    shader.uniforms.map2 = { value: T.soft }; shader.uniforms.turf = { value: turf(65) };
    shader.uniforms.map3 = { value: slabs.map }; onEarth(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPave;\nvarying float vPave;\nvarying vec2 vEarth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPave = aPave; vEarth = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPave;\nuniform sampler2D map2, map3, turf;\nfloat gCobble = 1.0, eMuch = 0.0;\nvarying vec2 vEarth;' + EARTH)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D( map, vMapUv * 0.5 );   // one repeat of the paving is 9 m across
        // drifts of dust and trodden earth lying over the stones, and patches worn smooth
        float gDust = smoothstep( 0.5, 0.8, texture2D( wNoise, vMapUv * 0.43 ).r * 0.6 + texture2D( wNoise, vMapUv * 0.09 ).g * 0.4 ) * 0.7;
        float gWorn = smoothstep( 0.45, 0.75, texture2D( wNoise, vMapUv * 0.27 ).b );
        sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, vec3( 1.02, 0.95, 0.82 ) * ( 0.82 + 0.18 * sampledDiffuseColor.g ), gDust );
        vec3 softGrain = texture2D( map2, vMapUv * 0.37 ).rgb * 1.12;
        float gGreen = smoothstep( 0.0, 0.025, vColor.g - vColor.r );
        vec3 blades = texture2D( turf, vMapUv * 2.1 ).rgb * 0.62 + texture2D( turf, vMapUv.yx * 1.1 + 0.3 ).rgb * 0.5;
        blades = max( vec3( 0.12 ), ( blades - 0.62 ) * 3.4 + 0.72 );
        softGrain = mix( softGrain, blades * mix( vec3( 1.12, 1.0, 0.8 ), vec3( 0.92, 1.0, 0.95 ), texture2D( wNoise, vMapUv * 0.16 ).r ), gGreen ); // drier here, greener there
        // squares and precincts are laid in rectangular slabs, set out on the Forum's axis
        gCobble = smoothstep( 0.5, 0.78, min( vPave, 1.0 ) + ( texture2D( wNoise, vMapUv * 0.6 ).r - 0.5 ) * 0.5 ); // turf ends in a ragged edge
        float slab = clamp( vPave - 1.0, 0.0, 1.0 );
        vec2 sw = vMapUv * 4.5;
        vec2 su = vec2( sw.x * 0.9063 + sw.y * 0.4226, sw.x * 0.4226 - sw.y * 0.9063 ) / 4.8;
        eMuch = ( 1.0 - gGreen ) * ( 1.0 - gCobble ) * ( 1.0 - slab ); if ( eMuch > 0.0 ) softGrain *= mix( vec3( 1.0 ), earth( vEarth ), eMuch );
        sampledDiffuseColor.rgb = mix( softGrain, sampledDiffuseColor.rgb, gCobble );
        sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( map3, su ).rgb, slab );
        diffuseColor *= sampledDiffuseColor;
      #endif`)
      .replace('#include <normal_fragment_maps>', 'vec3 flatN = normal;\n#include <normal_fragment_maps>\nnormal = normalize( mix( flatN, normal, gCobble * ( 1.0 - clamp( vPave - 1.0, 0.0, 1.0 ) ) * ( 1.0 - 0.75 * gDust ) ) );\n' + LIE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.48, gCobble * ( 1.0 - clamp( vPave - 1.0, 0.0, 1.0 ) ) * ( 1.0 - gDust ) * gWorn * smoothstep( 0.45, 0.7, sampledDiffuseColor.g ) );');
  };

  // name -> [material, tile size in metres (1 = caller supplies texture coordinates)]
  const bufs = {
    verde: [M.verde, 2.6], porfido: [M.porfido, 2.6], squares: [M.squares, 4.4], cubes: [M.cubes, 2.4], mosaic: [M.mosaic, 2.2], soil: [M.soil, 2], clay: [M.roofFlat, 1], earth: [M.earth, 2], corn: [M.corn, 2], black: [M.black, 2],
    marble: [M.marble, 4.2], stone: [M.stone, 4.2], peperino: [M.peperino, 4.8], brick: [M.brick, 2.6], stucco: [M.stucco, 4],
    roof: [M.roof, 2.6], bronze: [M.bronze, 2.6], gold: [M.gold, 1], cast: [M.cast, 1], lead: [M.lead, 2.6], inner: [M.inner, 3], relief: [M.relief, 1], tread: [M.tread, 3], paving: [M.paving, 4.8], shade: [M.shade, 4.8], shadePlaster: [M.shadePlaster, 4], marbleSeats: [M.marbleSeats, 4.8], giallo: [M.giallo, 3], pavon: [M.pavon, 2], palace: [M.palace, 12.8],
    shop: [M.shop, 1], painted: [M.painted, 4], dress: [M.dress, 4], fresco: [M.fresco, 4], seats: [M.seats, 5.6], sand: [M.sand, 3], dark: [M.dark, 1], void: [M.void, 1], wood: [M.wood, 1], shutter: [M.shutter, 4], door: [M.door, 1], fine: [M.fine, 3], ashlar: [M.ashlar, 4.8], floor: [M.floor, 2.4], awning: [M.awning, 1], awningRed: [M.awningRed, 1], flame: [M.flame, 1], plank: [M.plank, 1], cloth: [M.cloth, 1], hatch: [M.hatch, 1], travertine: [M.travertine, 4.8], coffer: [M.coffer, 1.5], glow: [M.glow, 1], imperial: [M.imperial, 4.8], pool: [M.pool, 1], greens: [M.greens, 2], via: [M.via, 9],
  };
  M.plaster.forEach((m, i) => { bufs['plaster' + i] = [m, 1]; });
  M.plain.forEach((m, i) => { bufs['plain' + i] = [m, 4]; });
  // how strongly each surface weathers (marble was kept clean; plaster and tile were not)
  WEATHER.wNoise.value = noiseTex(77);
  const age = { marble: 0.55, stone: 1, brick: 0.9, stucco: 1, roof: 1, palace: 0.6, shop: 1, seats: 0.7, sand: 0.5,
    peperino: 0.7, marbleFlat: 0.55, column: 0.55, columnFine: 0.6, door: 0.5, fine: 0.6, ashlar: 0.65, floor: 0.35, coffer: 0.3, cast: 0.6, awning: 0.4, awningRed: 0.4, shade: 0.5, shadePlaster: 0.6, marbleSeats: 0.4, plank: 0.9, shutter: 0.8, cloth: 0.5, hatch: 0.6, travertine: 1, roofFlat: 1, brickFlat: 0.9, spiral: 0.7, imperial: 0.22, dress: 0.25, painted: 0.2, lead: 0.4, granite: 0.4, ground: 0.6, outland: 0.5, via: 0.7, wood: 0.6, bark: 0.3, far: 0.5 };
  for (const k in age) M[k].userData.weather = age[k];
  // what each surface is like from close by (see weatherPatch)
  const lime2 = ['plaster', 0.55, 0, 0.8], cutStone = ['stone', 0.7, 0, 0.7], marble = ['stone', 0.42, 1, 0.3];
  for (const k of ['fine', 'ashlar', 'marbleFlat', 'column', 'columnFine', 'marbleSeats', 'relief', 'spiral', 'imperial']) if (M[k]) M[k].userData.kind = marble;
  for (const k of ['column', 'columnFine', 'marbleFlat']) M[k].userData.kind = ['stone', 0.42, 2, 0.3];
  for (const k of ['marble', 'stone', 'travertine', 'peperino', 'seats']) if (M[k]) M[k].userData.kind = cutStone;
  for (const k of ['stucco', 'painted', 'dress', 'shadePlaster', 'palace', 'shop']) if (M[k]) M[k].userData.kind = lime2;
  for (const m of [...M.plaster, ...M.plain]) m.userData.kind = lime2;
  for (const k of ['brick', 'brickFlat', 'roofFlat']) M[k].userData.kind = ['stone', 0.5, 0, 0.8];
  M.granite.userData.kind = ['stone', 0.35, 0, 0.6];
  // Indoors: polished, so only a fine grain; kept dry, so not weathered (but the shader has to be there).
  for (const [k, vein] of [['inner', 0.8], ['tread', 0.8], ['relief', 0], ['giallo', 0.7], ['pavon', 1], ['verde', 1], ['porfido', 0], ['floor', 0], ['squares', 0], ['cubes', 0], ['mosaic', 0]]) { M[k].userData.kind = ['stone', 0.22, vein, 0.3]; M[k].userData.weather ??= 0.001; }
  // Block joints worked out afresh from close by, so that they stay sharp: a narrow slot between edges worn round, with chips out of them.
  const joints = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvec2 jLean = vec2( 0.0 );').replace('#include <color_fragment>', `#include <color_fragment>
      {
        float jp = max( length( dFdx( vViewPosition ) ), length( dFdy( vViewPosition ) ) ), jn = ( 1.0 - smoothstep( 0.004, 0.018, jp ) );
        if ( jn > 0.0 ) {
          vec2 q = vec2( vMapUv.x * 3.0, ( 1.0 - vMapUv.y ) * 8.0 ); q.x -= mod( floor( q.y ), 2.0 ) * 0.5; vec2 f = fract( q + 0.5 ) - 0.5, m = f * vec2( 1.6, 0.6 ); // metres from the nearest joint
          float rag = texture2D( wNoise, vMapUv * 4.8 / 0.9 ).r, chip = smoothstep( 0.6, 0.78, rag ) * 0.022, e = 0.003, r = 0.011 + chip; vec2 a = abs( m );
          float slot = 1.0 - smoothstep( e, e + 0.002 + jp, min( a.x, a.y ) ); vec2 turn = ( 1.0 - smoothstep( vec2( e ), vec2( r ), a ) ) * sign( m );
          diffuseColor.rgb *= 1.0 - jn * ( 0.62 * slot + 0.12 * max( abs( turn.x ), abs( turn.y ) ) ); jLean = - vec2( turn.x, - turn.y ) * 0.75 * jn * ( 1.0 - slot );
        }
      }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif ( dot( jLean, jLean ) > 0.0001 ) normal = normalize( normal + tbn * vec3( jLean, 0.0 ) );');
  };
  joints.key = 'joints'; for (const k of ['ashlar', 'travertine']) M[k].userData.patch ??= joints;
  M.plaster.forEach((m) => { m.userData.weather = 1.1; });
  M.plain.forEach((m) => { m.userData.weather = 0.9; });
  const all = [...Object.values(M).filter((m) => m.isMaterial && !m.isShaderMaterial), ...M.plaster, ...M.plain];
  return { M, bufs, all, plasterCount: tints.length, photos, photoTotal: keys.length };
}
