import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { CSM } from 'three/addons/csm/CSM.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { mulberry32, rotY, rad, clamp } from './util.js';
import { Glow } from './glow.js';
import { makeMaterials, WEATHER, FLAME, weatherPatch } from './materials.js';
import { Terrain, Solids } from './terrain.js';
import { Ctx, BUILDERS, buildColumns } from './builders.js';
import { buildStatues } from './statues.js';
import { buildStreets } from './city.js';
import { buildSubura, buildCentre, inSubura } from './subura.js';
import { buildTrees, Grass } from './trees.js';
import { Player } from './player.js';
import { touchControls } from './touch.js';
import { GFX, MOBILE, SAFE } from './device.js';
import { openHDR, STOPS } from './hdr.js';
import { Nearby } from './nearby.js';
import { Areas } from './areas.js';
import { Hidden } from './hidden.js';
import { Shadows } from './shadows.js';
import { Outskirts, buildOuter, OUTER } from './outer.js';
import { SITES, WORKS, OLDWALL, CLAUDIA, CLAUDIA_EAST, ZONES, HILLS, LEVELS, ROADS, RIVER, BOUNDS, PLACES, YEAR } from './sites.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, GFX.pixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.52;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.4, 9000);

// ---------- sky and light ----------
let hillLight = new THREE.Color(1.3, 1.25, 1.15); // how brightly the far hills are lit
const sky = new Sky(); sky.scale.setScalar(10000); scene.add(sky);
const envScene = new THREE.Scene(), envSky = new Sky(); envSky.scale.setScalar(10000); envScene.add(envSky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;

// The sun casts shadows through four nested shadow maps (cascades), so shadows stay sharp
// at your feet and still reach across the whole city. The last one runs to the horizon,
// because anything beyond the final cascade would receive no sunlight at all.
const SPLITS = [50, 250, 1200, 9000];
const csm = new CSM({ camera, parent: scene, cascades: 4, maxFar: 9000, mode: 'custom', shadowMapSize: GFX.shadowMap,
  customSplitsCallback: (n, near, far, breaks) => { for (const s of SPLITS) breaks.push(s / far); },
  lightDirection: new THREE.Vector3(-1, -1, -1).normalize(), lightIntensity: 4, lightNear: 1, lightFar: 24000, lightMargin: 600, shadowBias: -0.000004 });
csm.fade = true;
{ // A surface turned away from the sun gets none of its light, so it need not ask the shadow maps, which takes longer than the rest of its colour.
  const asks = '( directLight.visible && receiveShadow )', of = 'lights_fragment_begin', parts = THREE.ShaderChunk[of].split('directionalLightShadow = directionalLightShadows[ i ];');
  if (parts.length < 2 || !parts[1].includes(asks)) console.warn('three.js has changed: shadows are looked up everywhere');
  THREE.ShaderChunk[of] = parts.map((t, i) => (i ? t.replace(asks, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 )') : t)).join('directionalLightShadow = directionalLightShadows[ i ];');
}
// The bias is a fraction of the shadow camera's whole depth range, which is 24 km here, so it
// must be tiny: -0.0002 meant 4.8 m, and the foot of every tree, column and wall cast no shadow,
// leaving each shadow floating several metres away from what cast it. -0.000004 is about 10 cm.
// The normal bias keeps lit surfaces free of speckle; it grows with each coarser cascade.
csm.lights.forEach((l, i) => { l.shadow.normalBias = 0.15 + i * 0.3; });

const shadows = new Shadows(csm, GFX.shadowEvery, new THREE.Box3(new THREE.Vector3(OUTER.minX, 0, OUTER.minZ), new THREE.Vector3(OUTER.maxX, 230, OUTER.maxZ)));

// Dust and haze, added to the finished picture from the depth of each pixel (see the haze pass).
const HAZE_GAIN = 1.5;
const HAZE = { tScene: { value: null }, tShade: { value: null }, shaded: { value: 0 }, tDepth: { value: null }, invProj: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() },
  camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3() }, hazeCol: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() } };

const hemi = new THREE.HemisphereLight('#dde2ea', '#b09a7a', 0.7);
scene.add(hemi);
scene.environmentIntensity = 0.38; // the open sky alone would tint every shaded wall blue: in a city much of the light is thrown back by warm stone
// Firelight: only the four fires nearest the camera are lit at any moment, each fading out
// with distance so that the hand-over from one to the next is never seen.
const fireLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ff9238', 0, 26, 2); scene.add(l); return l; });
let fireT = 0;
function updateFires(dt) {
  fireT += dt; FLAME.uTime.value = fireT;
  const c = camera.position, near = [];
  for (const f of world.fires) {
    if (Math.abs(f[1] - c.y) > 7) continue; // not this floor
    const d = Math.hypot(f[0] - c.x, f[2] - c.z);
    if (d < (f[4] ?? (f[3] ? 14 : 50))) near.push([d, f]); // a fifth number: seen across a great hall, from this far
  }
  near.sort((a, b) => a[0] - b[0]);
  fireLights.forEach((l, i) => {
    const n = near[i];
    if (!n) { l.intensity = 0; return; }
    const ph = n[1][0] * 1.3 + n[1][2] * 0.7, flick = 0.86 + 0.09 * Math.sin(fireT * 11 + ph) + 0.05 * Math.sin(fireT * 23.7 + ph * 2);
    l.position.set(n[1][0], n[1][1], n[1][2]);
    // a fourth number marks an oil lamp: how bright it is, against 48 for a brazier
    l.distance = n[1][4] ? 20 : n[1][3] ? 11 : 26;
    l.intensity = n[1][3] ? n[1][3] * flick * (1 - clamp((n[0] - (n[1][4] ?? 14) + 6) / 6, 0, 1)) : 48 * flick * (1 - clamp((n[0] - 30) / 18, 0, 1));
  });
}
const sunDir = new THREE.Vector3(), glow = new Glow(csm); let glowNew = 3;
let hour = 16.5;

function setTime(h) {
  hour = clamp(h, 6.5, 19);
  const t = (hour - 6) / 12.5, el = Math.max(Math.sin(Math.PI * t) * rad(68), rad(-4)), az = rad(90 + ((hour - 6) / 12) * 180);
  sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const low = 1 - clamp(el / rad(35), 0, 1);
  for (const s of [sky, envSky]) {
    const u = s.material.uniforms;
    u.turbidity.value = 2.5 + low * 5; u.rayleigh.value = 1.1 + low * 1.6; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.copy(sunDir);
  }
  csm.lightDirection.copy(sunDir).negate();
  const col = new THREE.Color('#fff3e0').lerp(new THREE.Color('#ff9d5c'), low * low);
  const power = 4.6 * clamp(el / rad(8), 0, 1) * (1 - low * 0.25);
  for (const l of csm.lights) { l.color.copy(col); l.intensity = power; }
  hillLight.copy(col).multiplyScalar(0.3 + power * 0.24);
  hemi.intensity = 0.5 + 0.5 * clamp(el / rad(25), 0.1, 1);
  const day = clamp(el / rad(12), 0.15, 1);
  HAZE.hazeCol.value.set('#c3d0dc').lerp(new THREE.Color('#e0b98f'), low * 0.85).multiplyScalar(HAZE_GAIN * (0.5 + 0.5 * day));
  HAZE.sunCol.value.copy(col).multiplyScalar(HAZE_GAIN * 0.9 * day);
  HAZE.sunDir.value.copy(sunDir);
  shadows.all(); glowNew = 3;
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 1, 20000);
  scene.environment = envRT.texture;
}

// ---------- post-processing: ambient occlusion, tone mapping, colour grade ----------
// The scene is drawn once into a target that keeps its depth buffer, and the ambient-occlusion
// pass works from that depth at half resolution. (The stock setup draws the whole city a
// second time just to get depth and normals, which was most of the frame.)
class ScenePass extends Pass {
  constructor() {
    super();
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: GFX.samples, depthTexture: new THREE.DepthTexture(1, 1) });
    this.needsSwap = false; // the haze pass reads the picture from here, so that it need not be copied
  }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(r) { r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera); }
}
const scenePass = new ScenePass();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
composer.addPass(scenePass);
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.setGBuffer(scenePass.rt.depthTexture); // set after construction: passing it to the constructor trips a bug in this three.js version
gtao.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 10 });
gtao.output = GTAOPass.OUTPUT.Off; gtao.needsSwap = false; // it only works out the shade; the haze pass lays it over the picture
gtao.enabled = GFX.occlusion;
composer.addPass(gtao);
// Haze: a thin layer of dust lying over the city and a thicker, fainter one above it. How much
// of each a sightline passes through is worked out exactly, so distant buildings fade, valleys
// look dustier than hilltops, and the air glows towards the sun.
HAZE.tDepth.value = scenePass.rt.depthTexture;
const hazePass = new ShaderPass({
  uniforms: HAZE,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tScene, tShade, tDepth; uniform float shaded; uniform mat4 invProj, camWorld; uniform vec3 camPos, sunDir, hazeCol, sunCol; varying vec2 vUv;
    float layer(float a, float H, float y0, float dy, float t){
      float k = dy / H, e = a * exp(-max(camPos.y - y0, -H) / H);
      return e * (abs(k) < 1e-5 ? t : (1.0 - exp(clamp(-k * t, -40.0, 40.0))) / k);
    }
    void main(){
      vec4 c = texture2D(tScene, vUv); if (shaded > 0.0) c.rgb *= texture2D(tShade, vUv).rgb;
      float d = texture2D(tDepth, vUv).x;
      vec4 v = invProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v /= v.w;
      float t = length(v.xyz), sky = 1.0;
      vec3 dir = normalize((camWorld * vec4(v.xyz, 0.0)).xyz);
      if (d >= 1.0) {                                   // sky, or the plain beyond the city
        if (dir.y < -1e-4) t = min((camPos.y - 6.2) / -dir.y, 30000.0);
        else { t = 30000.0; sky = 0.3; }
      }
      float od = sky * (layer(0.00042, 55.0, 12.0, dir.y, t) + layer(0.00011, 900.0, 12.0, dir.y, t));
      float glow = pow(max(dot(dir, sunDir), 0.0), 5.0);
      vec3 haze = hazeCol + sunCol * glow * 0.55;
      gl_FragColor = vec4(mix(c.rgb, haze, 1.0 - exp(-od)), c.a);
    }`,
});
hazePass.uniforms = hazePass.material.uniforms = HAZE; // share the live values rather than a copy
HAZE.tScene.value = scenePass.rt.texture; HAZE.tShade.value = gtao.pdRenderTarget.texture; HAZE.shaded.value = GFX.occlusion ? 1 : 0;
composer.addPass(hazePass);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.7, 1.6);
{ const full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(Math.ceil(w / 2), Math.ceil(h / 2)); } // a glow is a blur: half resolution looks the same and costs less
// Bloom blurs and spreads its input, so a single invalid (NaN) pixel would grow into a black square:
// its first pass treats such pixels as black.
bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(
  'vec4 texel = texture2D( tDiffuse, vUv );',
  'vec4 texel = texture2D( tDiffuse, vUv );\n\t\t\tif ( any( isnan( texel ) ) || any( isinf( texel ) ) ) texel = vec4( 0.0 );');
bloom.enabled = GFX.bloom;
composer.addPass(bloom);
// Tone mapping squeezes the light into what an ordinary screen can show; the light as it was
// goes along in alpha, for screens that can show more (see hdr.js).
const output = new OutputPass();
output.uniforms.hdrOn = output.material.uniforms.hdrOn = { value: 0 };
// The colour grade follows at once, in the same step.
output.material.fragmentShader = output.material.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float hdrOn;').replace(/}\s*$/, `
      vec3 light = texture2D( tDiffuse, vUv ).rgb * toneMappingExposure;
      float shine = 0.5 * dot( light, vec3( 0.2126, 0.7152, 0.0722 ) ) + 0.5 * max( light.r, max( light.g, light.b ) );
      vec3 c = gl_FragColor.rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.14);                              // a little more saturation
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.4);               // gentle film contrast curve
      c *= mix(vec3(0.97, 0.99, 1.05), vec3(1.05, 1.0, 0.94), smoothstep(0.15, 0.7, l)); // cool shadows, warm lights
      float v = smoothstep(1.2, 0.35, length(vUv - 0.5) * 1.45);
      c *= mix(0.7, 1.0, v);                                  // vignette
      // sunlit stone shines a little over white, gold and flames more, the sun's glare four times
      float x = max(shine - 0.5, 0.0), gain = min(1.0 + 1.9 * x * x / (x + 0.12), 4.0);
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; // hides the steps in the sky
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0 - hdrOn * clamp(log2(gain) / ${STOPS}.0 + (gain > 1.0 ? grain / 255.0 : 0.0), 0.0, 1.0));
}`);
composer.addPass(output);
let post = true;

// ---------- build the city ----------
// The bar on the start screen. Building is one long run of work, during which the browser cannot
// draw, so it pauses for a moment at each step, though not more often than the eye can follow.
let lastPause = 0;
function progress(part, message) {
  const pc = Math.round(part * 100);
  $('bar').setAttribute('aria-valuenow', pc); $('bar').firstElementChild.style.transform = `scaleX(${part})`;
  if (message) $('startmsg').textContent = `${message}… ${pc}%`;
}
async function step(part, message, always = true) {
  if (!always && performance.now() - lastPause < 150) return;
  progress(part, message);
  // a hidden tab draws no frames, so do not wait for one there
  await new Promise((go) => { if (document.hidden) setTimeout(go); else { const t = setTimeout(go, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); go(); })); } });
  lastPause = performance.now();
}

// The high ground that closes the view: the Alban hills to the south-east, the Sabine mountains behind
// Tibur to the east and north-east, lower ridges to the north and west. A band of silhouettes, far off in the haze.
function hills() {
  const n = 180, R = 8300, pos = [], col = [], idx = [], bump = (a, c, w) => Math.exp(-((Math.atan2(Math.sin(a - c), Math.cos(a - c)) / w) ** 2)), D = Math.PI / 180;
  const height = (a) => { const r = 0.5 + 0.22 * Math.sin(a * 11 + 1) + 0.16 * Math.sin(a * 23 + 2) + 0.12 * Math.sin(a * 47); return 60 + r * 90 + r * 520 * bump(a, 128 * D, 0.3) + (0.4 + r) * 560 * bump(a, 72 * D, 0.5) + r * 200 * bump(a, 330 * D, 0.5); };
  for (let i = 0; i <= n; i++) { // `a` is a compass bearing: north is -z, east +x
    const a = (i / n) * Math.PI * 2, x = Math.sin(a) * R, z = -Math.cos(a) * R, h = height(a);
    for (const [y, c] of [[5, [0.17, 0.18, 0.09]], [h * 0.5, [0.11, 0.135, 0.075]], [h, [0.13, 0.145, 0.1]]]) { pos.push(x, y, z); col.push(...c); }
    if (i < n) for (const k of [0, 1]) { const p = i * 3 + k; idx.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = -0.5; m.name = 'hills'; m.material.color.copy(hillLight); hillLight = m.material.color;
  return m;
}
// The graphics chip needs several seconds, the first time, to turn the materials into programs of its own. It does so by itself while
// the city is being built, if it is told early what will be drawn: every material on a plain shape, and some on shapes that stand in many places.
const CROWDS = ['cast', 'gold', 'fine', 'inner', 'bronze', 'black', 'wood', 'awningRed', 'roofFlat', 'basalt', 'bark'], TINTED = ['column', 'columnFine', 'leaves', 'sprays', 'needles', 'bark', 'blade'];
let programs = Promise.resolve();
function prepare({ M, all }) {
  const stage = new THREE.Group(), shape = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); if (n) g.setAttribute('color', new THREE.Float32BufferAttribute(n * 3, n)); return g; }, plain = shape(0), three = shape(3), four = shape(4);
  const fit = (m) => (m === M.outland || (GFX.lean && m === M.ground) ? four : m.vertexColors ? three : plain);
  for (const m of all) stage.add(new THREE.Mesh(fit(m), m));
  for (const [names, tinted] of [[CROWDS, false], [TINTED, true]]) for (const k of names) { const o = new THREE.InstancedMesh(fit(M[k]), M[k], 1); if (tinted) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); stage.add(o); }
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(scenePass.rt);
  programs = Promise.race([renderer.compileAsync(stage, camera, scene), new Promise((go) => setTimeout(go, 60000))]);
  renderer.setRenderTarget(was);
}

async function build() {
  const mats = await makeMaterials((part) => progress(0.02 + 0.18 * part, 'Quarrying stone'));
  if (GFX.lean) letGoMaps(mats.all); // before the building starts, which needs the room
  await step(0.3, 'Raising the seven hills');
  const t0 = performance.now();
  for (const m of mats.all) {
    csm.setupMaterial(m);
    // on top of the shadow patch: the ground's own patch, and weathering where a surface has it
    const shadowPatch = m.onBeforeCompile, own = m.userData.patch, age = m.userData.weather;
    if (!own && !age) continue;
    m.onBeforeCompile = (shader, r) => { shadowPatch.call(m, shader, r); if (own) own(shader); if (age) weatherPatch(shader, age, m.userData.kind); };
    m.customProgramCacheKey = () => (own ? own.key ?? 'own' : '') + (age ? 'aged' : '');
  }
  prepare(mats);
  const rng = mulberry32(180);

  const sites = SITES.filter((s) => s.built <= YEAR).map((s) => ({ ...s, x: s.xz[0], z: s.xz[1], a: rotY(s.bearing) }));
  const terrain = new Terrain({ bounds: BOUNDS, step: 3, levels: LEVELS, hills: HILLS, pads: [], roads: ROADS, river: RIVER });
  const outer = new Outskirts(terrain, RIVER); outer.keep.push([OLDWALL, 4], [CLAUDIA, 6], [CLAUDIA_EAST, 6]);
  const pads = [], late = [];
  for (const zn of ZONES) {
    (zn.late ? late : pads).push({ id: zn.id, name: zn.name, cx: zn.xz[0], cz: zn.xz[1], hw: zn.w / 2, hd: zn.d / 2, a: rotY(zn.bearing),
      ground: zn.ground ?? 0, flatten: zn.flatten !== false, blend: zn.blend ?? 10, color: zn.color, ellipse: !!zn.ellipse, zone: true, bare: zn.bare, trees: !!zn.trees });
  }
  for (const s of sites) {
    s.ground = s.ground ?? terrain.base(s.x, s.z);
    const pp = s.pad || {}, m = pp.margin ?? 6;
    pads.push({ id: s.id, name: s.name, note: s.note, cx: pp.xz?.[0] ?? s.x, cz: pp.xz?.[1] ?? s.z, // a plot need not lie centred on its building
      hw: (pp.w ?? s.p.w ?? 20) / 2 + m, hd: (pp.d ?? s.p.d ?? 20) / 2 + m, a: s.a,
      ground: s.ground, flatten: true, blend: pp.blend ?? 10, color: pp.color === undefined ? 'paved' : pp.color, ellipse: !!pp.ellipse, trees: !!pp.trees });
  }
  pads.push(...late);
  terrain.setPads(pads);
  scene.add(terrain.build(mats.M.ground)); scene.add(outer.build(mats.M.outland));
  { // terrain heights as a texture, for the weathering shader
    const { nx, nz, step, H } = terrain;
    const ht = new THREE.DataTexture(Float32Array.from(H), nx, nz, THREE.RedFormat, THREE.FloatType);
    ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
    WEATHER.wHeight.value = ht;
    WEATHER.wMap.value.set(1 / (step * nx), 1 / (step * nz), (-BOUNDS.minX / step + 0.5) / nx, (-BOUNDS.minZ / step + 0.5) / nz);
  }

  const water = new THREE.Mesh(new THREE.PlaneGeometry(OUTER.maxX - OUTER.minX, OUTER.maxZ - OUTER.minZ), mats.M.water);
  water.rotation.x = -Math.PI / 2; water.position.set((OUTER.minX + OUTER.maxX) / 2, 6.6, (OUTER.minZ + OUTER.maxZ) / 2);
  water.receiveShadow = true; scene.add(water);
  // Flat land out to the horizon so the modelled area does not end at a visible edge.
  const far = new THREE.Mesh(new THREE.CircleGeometry(9000, 48), mats.M.far);
  far.rotation.x = -Math.PI / 2; far.position.y = 6.2;
  // Drawn straight after the sky and kept out of the depth buffer: it lies under everything, and
  // at that distance depth is too coarse for ambient occlusion, which showed up as stripes.
  far.material.depthWrite = false; far.renderOrder = -1; sky.renderOrder = -2;
  scene.add(far);
  scene.add(hills());
  const solids = new Solids();
  const ctx = new Ctx(mats, solids);
  ctx.terrain = terrain;
  const hidden = ctx.hidden = new Hidden(); hidden.ground = (x, z) => terrain.h(x, z);
  const nearby = ctx.nearby = new Nearby(scene, ctx.bufs, (x, z) => { let y = terrain.h(x, z); for (const s of solids.at(x, z)) { if (s.goods) continue; const t = s.fn(x, z); if (s.thick === undefined && t > y && t < y + 0.6) y = t; } return y; }, sendOver, solids);
  const areas = new Areas(scene, Object.fromEntries(Object.entries(ctx.bufs).map(([k, b]) => [k, b.material])), sendOver);
  // what is finished is put away before going on, so that the whole city is never open at once
  const tidy = async () => { let n = 0; for (const k in ctx.bufs) n += ctx.bufs[k].held; if (n > (GFX.lean ? 1.5e6 : 6e6)) await areas.take(ctx.bufs); };
  let done = 0;
  for (const s of sites) {
    await step(0.4 + 0.25 * (done++ / sites.length), `Building: ${s.name}`, false);
    const fn = BUILDERS[s.type];
    if (!fn) { console.warn('no builder for', s.type); continue; }
    ctx.begin(s.x, s.ground, s.z, s.a);
    const by = s.cut && sites.find((t) => t.id === s.cut); // another building stands in this one's corner
    if (by) ctx.trim(() => fn(ctx, s.p), by.x, by.z, by.a, by.p.w / 2, by.p.d / 2); else fn(ctx, s.p);
    await tidy();
  }
  for (const w of WORKS) { // long things that follow the ground: heights in metres above sea level
    await step(0.65, `Building: ${w.name}`, false);
    ctx.begin(0, 0, 0, 0); BUILDERS[w.type](ctx, w.p); await tidy();
  }
  await step(0.65, 'Letting apartments');
  const subura = buildSubura(ctx, terrain, mulberry32(64), [[720, -385, GFX.houses * 0.5]]); await tidy(); // by the Porticus of Livia
  outer.apart = (x, z) => inSubura(x, z, 3);
  const near = [...PLACES.slice(0, 8).map((p) => [p[1], p[2], GFX.houses]), [-560, 220, GFX.houses * 0.45]]; // full street fronts here
  const centre = await buildCentre(ctx, terrain, mulberry32(271), near, async (f) => { await tidy(); await step(0.65 + 0.03 * f, 'Letting apartments', false); });
  const houses = subura.houses + centre.houses;
  buildStreets(ctx, terrain, solids, ROADS, mulberry32(418)); await tidy();
  await step(0.69, 'Building out to the customs boundary');
  const out = await buildOuter(ctx, terrain, solids, mulberry32(175), async (f) => { await tidy(); await step(0.69 + 0.03 * f, 'Building out to the customs boundary', false); });
  await step(0.72, 'Planting trees');
  const trees = buildTrees(ctx, terrain, solids, rng, BOUNDS);

  if (GFX.lean) handOver(scene.getObjectByName('terrain'));
  await areas.take(ctx.bufs); if (GFX.lean) ctx.bufs = {};
  await areas.finish(); areas.changed = () => { shadows.changed(); hidden.stale = true; }; nearby.changed = () => { shadows.changed(2); hidden.stale = true; }; // it lies within 75 m, which the two maps for further off do not show
  { const cast = renderer.shadowMap.render; scene.onBeforeRender = () => hidden.gather(); scene.onAfterRender = () => hidden.done(); renderer.shadowMap.render = function (lights, of, eye) { if (of !== scene) return cast.call(this, lights, of, eye); hidden.shadows(); cast.call(this, lights, of, eye); hidden.draw(); }; }
  await step(0.8, 'Raising columns and statues');
  const columns = buildColumns(ctx); scene.add(columns);
  const statues = buildStatues(ctx); scene.add(statues);
  statues.userData.changed = trees.changed = (upto) => shadows.changed(upto);
  for (const m of ctx.extras) scene.add(m);
  for (const m of trees.meshes) scene.add(m);
  scene.traverse((o) => { if (o.name === 'fine column shadows') hidden.shadowOnly(o); else if (o.isInstancedMesh && /^(trees|statues|columns|fine columns.*)$/.test(o.name)) hidden.crowd(o); });
  const grass = new Grass(scene, mats.M.blade, terrain, solids);
  await step(0.85, 'Bringing in the sculptures');
  await Promise.race([statues.userData.loaded, new Promise((go) => setTimeout(go, 15000))]); // the simple figures do until they come

  const stats = { sites: sites.length, houses: houses + out.houses, subura, centre, outer: out, columns: ctx.columns.length, statues: ctx.statues.length, trees: trees.count, solids: solids.count,
    photos: `${mats.photos}/${mats.photoTotal}`, ms: Math.round(performance.now() - t0) };
  console.log('Roma built', stats);
  return { terrain, solids, pads, stats, fires: ctx.fires, rooms: ctx.rooms, areas, nearby, hidden, columns, statues, trees, grass };
}

// ---------- high dynamic range ----------
let hdr = null, hdrWanted = !new URLSearchParams(location.search).has('sdr');
function useHDR(on) {
  hdrWanted = on;
  const showing = !!hdr && on && post; // without the effects there is no light in alpha to show
  output.uniforms.hdrOn.value = showing ? 1 : 0;
  if (hdr) hdr.canvas.hidden = !showing;
  document.body.classList.toggle('hdr', showing);
}
const findHDR = async () => { if (!hdr && GFX.hdr) { hdr = await openHDR(canvas, () => { hdr = null; useHDR(hdrWanted); }); useHDR(hdrWanted); } };
matchMedia('(dynamic-range: high)').addEventListener('change', (e) => { // the window moved to another screen
  if (e.matches) findHDR(); else if (hdr) { hdr.close(); hdr = null; useHDR(hdrWanted); }
});

// ---------- run ----------
let world, player, last = performance.now(), placeTimer = 0, areaTimer = 1, frames = 0, fpsT = 0, fps = 0;

function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  gtao.setSize(Math.round((w * renderer.getPixelRatio()) / 2), Math.round((h * renderer.getPixelRatio()) / 2));
  camera.aspect = w / h;
  // upright, a phone would see only a slit of the city, so the view is opened up
  camera.fov = clamp((2 * Math.atan(Math.tan(rad(25)) / camera.aspect) * 180) / Math.PI, 68, 85);
  camera.updateProjectionMatrix();
  csm.updateFrustums();
  shadows.all();
}
addEventListener('resize', resize);

// On phones the resolution follows the frame rate: down when pictures come too slowly, and up
// again while there is time to spare, but never back to a resolution that proved too much.
let slowT = 0, slowN = 0, ratioCap = GFX.pixelRatio;
function adapt(ms) {
  if (ms > 250) { slowT = slowN = 0; return; } // back from another tab
  slowT += ms;
  if (++slowN < 45) return;
  const mean = slowT / slowN, was = renderer.getPixelRatio(); slowT = slowN = 0;
  let to = was;
  if (mean > 37 && was > GFX.minRatio) { to = Math.max(GFX.minRatio, was * 0.85); ratioCap = to; } // phones saving power hold 30 a second, which is fine
  else if (mean < 18.5 && was < ratioCap - 0.01) to = Math.min(ratioCap, was * 1.1);
  if (to !== was) { renderer.setPixelRatio(to); resize(); }
}

let showFlying = () => {}; // keeps the touch buttons in step
function go(i) {
  const p = PLACES[i];
  if (p) player.teleport(p[1], p[2], p[3], p[4]);
  showFlying();
  shadows.all();
}

// Phones only: hand everything to the graphics chip and let go of the copies the page keeps, the
// canvases above all, which hold several hundred megabytes. A lost context reloads the page, so
// nothing is needed twice.
// Sends shapes to the graphics chip at once, by drawing one triangle of each where nobody sees it.
const plain = new THREE.MeshBasicMaterial(), nowhere = new THREE.WebGLRenderTarget(1, 1), blind = new THREE.Camera();
function sendOver(mesh, release = GFX.lean) { const g = new THREE.Group(), was = mesh.parent; g.add(mesh); handOver(g, release); g.remove(mesh); was?.add(mesh); }
function handOver(root, release = true) {
  const stage = new THREE.Scene(), ranges = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    if (release) for (const a of [...Object.values(g.attributes), g.index]) if (a?.array) a.onUpload(function () { this.array = null; });
    ranges.push([g, g.drawRange.count]); g.setDrawRange(0, 3);
    const m = new THREE.Mesh(g, plain); m.frustumCulled = false; stage.add(m);
  });
  const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(nowhere); renderer.render(stage, blind); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadows;
  for (const [g, n] of ranges) g.setDrawRange(0, n);
}
function letGo(root) {
  const mats = new Set();
  root.traverse((o) => {
    if (o.geometry) {
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (o.isInstancedMesh && !g.boundingBox) g.computeBoundingBox(); // for hidden.js
      for (const a of [...Object.values(g.attributes), g.index]) if (a && a.isBufferAttribute && a.array) a.onUpload(function () { this.array = null; });
    }
    for (const m of [o.material, o.customDepthMaterial].flat()) if (m) mats.add(m);
  });
  letGoMaps(mats);
}
function letGoMaps(mats) {
  const maps = new Set();
  for (const m of mats) for (const k in m) if (m[k]?.isTexture) maps.add(m[k]);
  for (const t of maps) if (t.image) renderer.initTexture(t);
  for (const { source: s } of maps) {
    const im = s.data;
    if (!(im instanceof HTMLCanvasElement || im instanceof HTMLImageElement)) continue;
    s.data = { width: im.width, height: im.height };
    if (im instanceof HTMLCanvasElement) im.width = im.height = 0; else im.src = '';
  }
}

function updatePlace() {
  let best = null, area = Infinity;
  for (const p of world.terrain.pads) {
    if (world.terrain.padDist(p, player.x, player.z) < 12) {
      const a = p.hw * p.hd * (p.zone ? 4 : 1);
      if (a < area) { area = a; best = p; }
    }
  }
  $('place').textContent = best ? best.name : '';
  $('note').textContent = best && best.note ? best.note : '';
  const hh = Math.floor(hour), mm = Math.round((hour - hh) * 60);
  $('status').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${player.fly ? 'flying' : 'walking'} · ${fps} fps${hdr && hdrWanted && post ? ' · HDR' : ''}${SAFE ? ' · light' : ''}${post ? '' : ' · effects off'}`;
}

function frame(now) {
  requestAnimationFrame(frame);
  tick(now);
}

function tick(now) {
  if (GFX.adapt && player.enabled) adapt(now - last);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  player.update(dt);
  camera.updateMatrixWorld();
  csm.update();
  if ((areaTimer += dt) > 0.25) { areaTimer = 0; world.areas.update(camera.position.clone()); }
  world.terrain.detail(camera.position); // before every picture: after a jump, coarse ground would bury the kerbs at one's feet
  world.nearby.update(camera.position); if (world.nearby.stale) { world.nearby.stale = false; world.hidden.stale = true; }
  world.columns.userData.lod(camera.position);
  world.statues.userData.lod(camera.position);
  world.trees.update(camera.position);
  if (world.hidden.on) { world.hidden.update(camera, () => [...world.areas.meshes(), ...world.nearby.meshes()], world.hidden.stale); world.hidden.stale = false; }
  world.grass.update(camera.position);
  shadows.update();
  updateFires(dt);
  sky.position.copy(camera.position);
  HAZE.invProj.value.copy(camera.projectionMatrixInverse); HAZE.camWorld.value.copy(camera.matrixWorld); HAZE.camPos.value.copy(camera.position);
  glow.update(renderer, camera.position, sunDir, csm.lights[0].color, csm.lights[0].intensity, glowNew > 0 && glowNew-- > 0);
  if (post) composer.render(dt); else renderer.render(scene, camera);
  if (hdr && hdrWanted && post) hdr.show();
  frames++; fpsT += dt; placeTimer += dt;
  if (fpsT >= 1) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }
  if (placeTimer > 0.3) { placeTimer = 0; updatePlace(); }
}

async function start() {
  let ready = false, wanted = false; // a tap that comes too early opens the city once it stands
  const enter = () => { wanted = true; if (ready) { $('start').classList.add('hidden'); player.enabled = true; } };
  $('start').addEventListener('click', enter);
  resize();
  setTime(hour);
  world = await build();
  if (GFX.lean) letGo(scene);
  player = new Player(camera, canvas, world.terrain, world.solids);
  go(0);

  const list = $('places'), clock = $('clock');
  const closeMenu = () => { document.body.classList.remove('menu'); $('menu').setAttribute('aria-expanded', 'false'); };
  const flying = () => { document.body.classList.toggle('flying', player.fly); $('fly').textContent = player.fly ? 'Walk' : 'Fly'; };
  touchControls(player, canvas, $, { closeMenu, fly: () => { player.toggleFly(); flying(); },
    menu: () => { clock.value = hour; $('menu').setAttribute('aria-expanded', String(document.body.classList.toggle('menu'))); } });
  if (MOBILE) document.body.classList.add('touch');
  clock.addEventListener('input', () => setTime(+clock.value));
  showFlying = flying; flying();
  PLACES.forEach((p, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<span>${i < 9 ? i + 1 : i === 9 ? 0 : '·'}</span>${p[0]}`;
    b.addEventListener('click', () => { go(i); b.blur(); closeMenu(); });
    list.appendChild(b);
  });
  addEventListener('keydown', (e) => {
    if (!player.enabled) return;
    if (e.code === 'KeyF') { player.toggleFly(); showFlying(); }
    else if (e.code === 'BracketRight') setTime(hour + 0.5);
    else if (e.code === 'BracketLeft') setTime(hour - 0.5);
    else if (e.code === 'KeyH') $('help').classList.toggle('hidden');
    else if (e.code === 'KeyP') { post = !post; useHDR(hdrWanted); }
    else if (e.code === 'KeyT') useHDR(!hdrWanted);
    else if (e.code === 'Digit0') go(9);
    else if (/^Digit[1-9]$/.test(e.code)) go(+e.code.slice(5) - 1);
  });

  await step(0.9, 'Setting out what is near');
  player.update(0); world.terrain.detail(camera.position); await world.areas.settle(camera.position.clone()); world.nearby.settle(camera.position);
  await step(0.95, 'Opening the gates');
  await programs; // on a slow machine they may still be on their way
  findHDR(); // no need to wait for it
  tick(performance.now()); // the first picture is the slow one: every surface is prepared for it
  progress(1); $('bar').classList.add('hidden');

  const s = world.stats;
  $('startmsg').textContent = `${s.sites} monuments, ${s.houses.toLocaleString()} apartment blocks and ${s.columns.toLocaleString()} columns are standing.`;
  if (MOBILE) $('go').textContent = 'TAP TO ENTER';
  $('go').classList.remove('hidden');
  ready = true; if (wanted) enter();

  // Debug handle; `shot` draws one frame on demand (useful when the tab is in the background).
  window.rome = { glow, player, world, scene, renderer, camera, csm, shadows, gtao, composer, bloom, go, setTime, enter: () => $('start').click(),
    setPost: (v) => { post = v; useHDR(hdrWanted); }, useHDR, hdr: () => hdr, shot: () => { placeTimer = 1; tick(performance.now()); } };
  requestAnimationFrame(frame);
}

// A phone short of memory may take the graphics away; say so rather than freeze.
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  $('startmsg').textContent = 'The device ran short of graphics memory and closed the city.';
  $('go').textContent = 'RELOAD'; $('go').classList.remove('hidden'); $('bar').classList.add('hidden');
  $('start').classList.remove('hidden'); $('start').addEventListener('click', () => location.reload());
});

setTimeout(() => {
  start().catch((err) => { console.error(err); $('startmsg').textContent = 'Could not build the city: ' + err.message; });
}, 60);
