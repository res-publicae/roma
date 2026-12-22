// What the machine can manage. Phones and tablets get lighter graphics; `?mobile` and `?desktop`
// after the address force one or the other.
const q = new URLSearchParams(location.search);
export const MOBILE = q.has('mobile') || (!q.has('desktop') && matchMedia('(hover: none) and (pointer: coarse)').matches);

// shadowEvery: each shadow map is redrawn on one frame in so many, and on which one of them.
export const GFX = MOBILE
  ? { pixelRatio: 1.5, minRatio: 0.75, samples: 2, shadowMap: 1024, shadowEvery: [[1, 0], [2, 0], [4, 1], [8, 3]], occlusion: false, bloom: false, paving: 1024, treesNear: 45, grass: 400, grassReach: 15, adapt: true }
  : { pixelRatio: 2, minRatio: 2, samples: 4, shadowMap: 2048, shadowEvery: [[1, 0], [1, 0], [2, 0], [4, 1]], occlusion: true, bloom: true, paving: 2048, treesNear: 95, grass: 1000, grassReach: 25, adapt: false };
