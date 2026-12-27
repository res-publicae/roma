import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { WEATHER } from './materials.js';

// Light thrown back by sunlit ground and walls. A small map round the visitor, one metre to a texel, keeps which ground lies in the sun (red)
// and whether the air some way above it does (green), read from the shadow maps and then blurred. Every surface looks up what lies in front of it.
// The map wraps round, so a place keeps its texel while the visitor walks, and what the shadow maps do not cover just now stays as it was.
const S = 256;
const target = () => new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

export class Glow {
  constructor(csm) {
    this.csm = csm; this.raw = target(); this.half = target(); this.soft = target(); this.n = 0; this.fresh = true;
    this.look = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader,
      uniforms: { eye: { value: new THREE.Vector2() }, near: { value: [null, null, null, null] }, turn: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, wHeight: WEATHER.wHeight, wMap: WEATHER.wMap },
      fragmentShader: `#include <packing>
        varying vec2 vUv; uniform vec2 eye; uniform sampler2D near[ 4 ], wHeight; uniform mat4 turn[ 4 ]; uniform vec4 wMap;
        float at( int i, vec3 q ){ vec4 t = i == 0 ? texture2D( near[ 0 ], q.xy ) : i == 1 ? texture2D( near[ 1 ], q.xy ) : i == 2 ? texture2D( near[ 2 ], q.xy ) : texture2D( near[ 3 ], q.xy ); return step( q.z, unpackRGBAToDepth( t ) ); }
        float lit( vec3 p ){
          for ( int i = 0; i < 4; i ++ ) { vec4 q = turn[ i ] * vec4( p, 1.0 ); q.xyz /= q.w; if ( all( greaterThan( q.xy, vec2( 0.01 ) ) ) && all( lessThan( q.xy, vec2( 0.99 ) ) ) && q.z < 1.0 ) return at( i, q.xyz - vec3( 0.0, 0.0, 0.00001 ) ); }
          return -1.0;
        }
        void main(){
          vec2 p = vUv * ${S}.0; p += floor( ( eye - p ) / ${S}.0 + 0.5 ) * ${S}.0; vec2 h = p * wMap.xy + wMap.zw;
          if ( max( abs( h.x - 0.5 ), abs( h.y - 0.5 ) ) > 0.5 ) { gl_FragColor = vec4( 0.5, 0.7, 0.0, 1.0 ); return; } // beyond the height map: neither one nor the other
          float y = texture2D( wHeight, h ).r, a = lit( vec3( p.x, y + 0.6, p.y ) ), b = lit( vec3( p.x, y + 6.0, p.y ) );
          if ( a < 0.0 || b < 0.0 ) discard;
          gl_FragColor = vec4( a, b, 0.0, 1.0 );
        }` }));
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader, uniforms: { from: { value: null }, way: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D from; uniform vec2 way; void main(){ vec4 s = vec4( 0.0 ); float w = 0.0; for ( int i = -6; i <= 6; i ++ ) { float k = exp( - float( i * i ) / 14.0 ); s += k * texture2D( from, vUv + way * float( i ) ); w += k; } gl_FragColor = s / w; }` }));
    WEATHER.gMap.value = this.soft.texture;
  }
  // `again`: the sun has moved, or the visitor has jumped
  update(renderer, eye, sun, colour, power, again) {
    WEATHER.gEye.value.set(eye.x, eye.z); WEATHER.gSun.value.set(colour.r, colour.g, colour.b).multiplyScalar(power); WEATHER.gHigh.value = Math.max(0, sun.y);
    if (!again && this.n++ % 8) return;
    const maps = this.csm.lights.map((l) => l.shadow.map?.texture); if (maps.some((m) => !m)) return;
    const u = this.look.material.uniforms, was = renderer.getRenderTarget(), clear = renderer.autoClear; u.eye.value.set(eye.x, eye.z);
    this.csm.lights.forEach((l, i) => { u.near.value[i] = maps[i]; u.turn.value[i].copy(l.shadow.matrix); });
    renderer.autoClear = false;
    renderer.setRenderTarget(this.raw); this.look.render(renderer);
    for (const [from, to, x, y] of [[this.raw, this.half, 1 / S, 0], [this.half, this.soft, 0, 1 / S]]) { this.blur.material.uniforms.from.value = from.texture; this.blur.material.uniforms.way.value.set(x, y); renderer.setRenderTarget(to); this.blur.render(renderer); }
    renderer.setRenderTarget(was); renderer.autoClear = clear;
  }
}
