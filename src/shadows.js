import * as THREE from 'three';

// The sun and the city stand still, so a shadow map stays right until the view leaves the ground it covers, the sun moves, or
// something that casts a shadow is swapped for another version. Its grid is fixed to the world: a map kept from
// before gives the very same shadows as a new one. This decides which of the four maps have to be drawn again.

const UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Vector3(), EXTRA = 100; // how much further towards the sun a map reaches than it has to

export class Shadows {
  // `every`: a map is drawn on at most one frame in so many, and on which one. `city`: the box that holds all that casts a shadow.
  constructor(csm, every, city) {
    this.csm = csm; this.every = every; this.city = city; this.frame = 0; this.on = true; this.drawn = 0;
    this.maps = csm.lights.map(() => ({ stale: true, now: true, x: 0, y: 0, z: 0 })); this.reach = csm.lightMargin; csm.lightMargin += EXTRA;
    for (const l of csm.lights) l.shadow.autoUpdate = false;
    this.turn = new THREE.Matrix4(); this.view = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.box = new THREE.Box3(); this.town = new THREE.Box3();
  }

  // Something that casts a shadow has changed version, within `upto` maps from the eye: they are drawn again one a frame, the nearest
  // first, so that no single frame takes much longer than the others.
  changed(upto = 4) { for (let i = 0; i < upto; i++) this.maps[i].stale = true; }
  // After a jump or a change of time or window, all of them are wrong and are drawn at once.
  all() { for (const m of this.maps) m.now = true; }

  // Called after csm.update(), once everything that depends on the eye has been set for this picture.
  update() {
    const { csm, v, box, town, turn, view } = this, c = this.city; this.frame++;
    turn.lookAt(ZERO, csm.lightDirection, UP).invert(); view.multiplyMatrices(turn, csm.camera.matrixWorld);
    town.makeEmpty(); for (let k = 0; k < 8; k++) town.expandByPoint(v.set(k & 1 ? c.max.x : c.min.x, k & 2 ? c.max.y : c.min.y, k & 4 ? c.max.z : c.min.z).applyMatrix4(turn));
    const due = csm.lights.map((light, i) => {
      const m = this.maps[i], [n, at] = this.every[i], s = light.shadow, cam = s.camera, half = cam.right, { near, far } = csm.frustums[i].vertices;
      if (m.now || (!this.on && this.frame % n === at)) return true;
      if (this.frame % n === at) { // does the map still cover this share of the view, as far as shadows can fall there?
        const more = i < 3 ? 1 + 0.25 * csm.breaks[i] : 1, less = i ? 1 - 0.25 * csm.breaks[i - 1] : 1; // neighbouring maps fade into each other
        box.makeEmpty(); for (let k = 0; k < 4; k++) { box.expandByPoint(v.copy(near[k]).multiplyScalar(less).applyMatrix4(view)); box.expandByPoint(v.copy(far[k]).multiplyScalar(more).applyMatrix4(view)); }
        const sun = Math.min(box.max.z + this.reach, town.max.z), edge = half - s.normalBias - (6 * half) / s.mapSize.x; box.intersect(town);
        return !box.isEmpty() && (box.min.x < m.x - edge || box.max.x > m.x + edge || box.min.y < m.y - edge || box.max.y > m.y + edge || sun > m.z);
      }
      return false;
    });
    if (!due.includes(true)) { const i = this.maps.findIndex((m) => m.stale); if (i >= 0) due[i] = true; }
    csm.lights.forEach((light, i) => {
      const m = this.maps[i], s = light.shadow;
      if (due[i]) { s.needsUpdate = true; m.stale = m.now = false; v.copy(light.position).applyMatrix4(turn); m.x = v.x; m.y = v.y; m.z = v.z - s.camera.near; this.drawn++; }
    });
  }
}
