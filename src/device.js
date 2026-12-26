// What the machine can manage. Phones and tablets get lighter graphics; `?mobile` and `?desktop`
// after the address force one or the other.
const q = new URLSearchParams(location.search);
export const MOBILE = q.has('mobile') || (!q.has('desktop') && matchMedia('(hover: none) and (pointer: coarse)').matches);

// reach: how far round the visitor the city stands in full, in metres; beyond that, pieces with no side as
// long as farDetail are left out (areas.js).
// statueReach: a statue is drawn up to this many times its own height away.
// shadowEvery: each shadow map is redrawn on at most one frame in so many, and on which one of them (shadows.js).
export const GFX = MOBILE
  ? { pixelRatio: 1.5, minRatio: 0.75, samples: 2, shadowMap: 1024, shadowEvery: [[1, 0], [2, 0], [4, 1], [8, 3]], occlusion: false, bloom: false, paving: 1024, treesNear: 45, columnsNear: 50, grass: 400, grassReach: 15, adapt: true, lean: true, reach: 200, nearby: 30, farDetail: 1.5, statueReach: 120, houses: 150, hdr: true }
  : { pixelRatio: 2, minRatio: 2, samples: 4, shadowMap: 2048, shadowEvery: [[1, 0], [1, 0], [2, 0], [4, 1]], occlusion: true, bloom: true, paving: 2048, treesNear: 95, columnsNear: 160, grass: 1000, grassReach: 25, adapt: false, lean: false, reach: 650, nearby: 75, farDetail: 0.9, statueReach: 400, houses: 400, hdr: true };

// If the page died while it was being looked at, the browser usually reloads it. The mark left
// behind then says so, and for the next week the city opens there with the least it can do with.
// `?safe` asks for that, `?full` forgets about it.
const MARK = 'roma-open', KEEP = 'roma-safe', WEEK = 7 * 864e5;
const mark = (on) => { try { if (on) localStorage.setItem(MARK, Date.now()); else localStorage.removeItem(MARK); } catch (_) { /* private browsing */ } };
let died = false;
try {
  if (q.has('full')) { localStorage.removeItem(MARK); localStorage.removeItem(KEEP); }
  if (MOBILE && Date.now() - (+localStorage.getItem(MARK) || 0) < 600000) localStorage.setItem(KEEP, Date.now());
  died = MOBILE && Date.now() - (+localStorage.getItem(KEEP) || 0) < WEEK;
} catch (_) { /* private browsing */ }
export const SAFE = q.has('safe') || died;
if (SAFE) Object.assign(GFX, { pixelRatio: 1, samples: 0, treesNear: 30, grass: 150, houses: 60, reach: 120, farDetail: 2, statueReach: 80, hdr: false });
if (MOBILE) {
  mark(true);
  addEventListener('pagehide', () => mark(false));
  document.addEventListener('visibilitychange', () => mark(!document.hidden));
}
