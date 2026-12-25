// The painting at the top of a page. It paints itself once, then moves; it stops off screen, in a hidden tab, on Pause,
// and stays still when the system asks for reduced motion.
import { painter } from './paint.js?v=d8a0b8bb';
import { wave, ions, vapour } from './models.js?v=f1015de1';
const small = innerWidth < 820;
const SCENES = {
  home: {
    kind: 'wave', n: small ? 5200 : 7600, rate: .08, t0: 3, tone: [.2, .92, .5], stroke: small ? [.16, .034] : [.145, .027],
    ground: ['#17205c', '#1c2a78', '#22307f', '#2a2468'],
    paint: ['#2b3c9e', '#1f5f8f', '#4a3f9a', '#2f6f86', '#5d78c8', '#9a7cc4', '#4f9aa8', '#cf7f9c', '#f0c08a', '#f39f94', '#f6e2b4', '#fbf1d6'],
    wash: (w, h) => Math.max(5.5, Math.min(w, h) * .011), edge: (w, h) => small ? [1, 120, 110, -w] : [w * .16, 130, 1, w * .2],
    view: (w, h) => small ? { x: .5, y: .5, s: Math.min(w * .52, h * .53), ci: .74, pa: .5 } : { x: .665, y: .55, s: Math.min(h * .535, w * .305), ci: .7, pa: .42 }
  },
  gravity: {
    kind: 'run', src: 'data/stars.bin', n: small ? 5200 : 7000, rate: .62, t0: 0, end: 24, still: 12.5, tone: [.42, .82, .5], stroke: small ? [.13, .03] : [.115, .023],
    ground: ['#e9ebf3', '#d6dcec', '#dfdaeb', '#e8e1e4'],
    paint: ['#3a55a8', '#4b7fa6', '#6a5fae', '#4f8f8c', '#6f8fd0', '#9c88cc', '#7fb3b4', '#cf86a4', '#e7805a', '#ecab4c', '#dc6478', '#f3c765'],
    wash: (w, h) => Math.max(5.5, Math.min(w, h) * .012), edge: (w, h) => [1, h * .12, h * .12, -w],
    view: (w, h) => small ? { x: .5, y: .5, s: w * .53, ci: .96, pa: 0 } : { x: .5, y: .5, s: Math.min(h * .78, w * .4), ci: .66, pa: -.2 }
  },
  /* phase space: position across, velocity upwards */
  plasma: {
    kind: 'free', n: small ? 4300 : 9500, make: n => wave(n, small ? 1 : 3), rate: .55, t0: 0, end: 23, still: 9, tone: [.1, .9, .5], stroke: small ? [.44, .105] : [.42, .088],
    ground: ['#f4e6de', '#ecd3cd', '#e6d0dc', '#f3dcc4'],
    paint: ['#2f4a8f', '#3a6f97', '#53479a', '#3f8790', '#c06a9a', '#8f6fb8', '#d98aa0', '#7f8fc9', '#e4572e', '#f0a030', '#d83a4e', '#f6c14e'],
    wash: (w, h) => Math.max(5.5, Math.min(w, h) * .012), edge: (w, h) => [1, h * .08, h * .08, -w], view: (w, h) => ({ x: .5, y: .5, s: h / 6.1, ci: 1, pa: 0 })
  },
  /* ions of a dense liquid; the strokes run along the lines of equal potential */
  wdm: {
    kind: 'free', n: small ? 3600 : 5600, make: n => ions(n, small ? 6 : 12, small ? 6 : 7), rate: 1, t0: 0, still: 4, tone: [.06, .94, .5], stroke: small ? [.36, .085] : [.4, .1],
    ground: ['#2b0f24', '#3d1430', '#4a1a2c', '#35163f'],
    paint: ['#5a1c4a', '#7a1f3d', '#43205e', '#8a2a35', '#c4342f', '#d9512b', '#a92c55', '#e06a3a', '#f6a63c', '#fbd27a', '#f58a4b', '#fff0c4'],
    wash: (w, h) => Math.max(5.5, Math.min(w, h) * .012), edge: (w, h) => [1, h * .1, h * .1, -w], view: (w, h) => ({ x: .5, y: .5, s: Math.max(w / (small ? 4.6 : 10), h / 5.4), ci: 1, pa: 0 })
  },
  nano: {
    kind: 'free', n: 3000, make: n => vapour(n, 'data/vapour.bin'), rate: 2, t0: 0, end: 78.9, still: 50, tone: [.1, .8, .5], stroke: [1.7, 1.7], round: true,
    ground: ['#d9e8e4', '#abd0d0', '#bcd2e4', '#c0dec4'],
    paint: ['#5f9fa6', '#6fa8b8', '#7fb09a', '#8aa8cc', '#3f8f86', '#4f7fae', '#5aa07a', '#7f86c4', '#e58fae', '#f3b6c4', '#d9698f', '#f7dfc9'],
    wash: (w, h) => Math.max(6, Math.min(w, h) * .014), edge: (w, h) => [1, h * .08, h * .08, -w], view: (w, h) => ({ x: .5, y: .5, s: Math.max(w / 150, h / (small ? 64 : 84)), ci: 1, pa: 0 })
  }
};
/* The other pages show the same subjects in another light, in a narrower band. */
const again = (k, o) => ({ ...SCENES[k], ...o });
Object.assign(SCENES, {
  about: again('home', {
    n: small ? 4600 : 9000, rate: .06, stroke: small ? [.13, .029] : [.1, .02], tone: [.2, .92, .5], ground: ['#f5e4df', '#efcfcb', '#e7cfdf', '#f5dcc2'],
    paint: ['#7c6bb0', '#a77bb4', '#5f86b8', '#c583a6', '#d98fae', '#e8a39a', '#a895cf', '#efb08c', '#e2643f', '#f0a13a', '#d8476a', '#f7c559'],
    edge: (w, h) => [1, h * .15, h * .15, -w], view: (w, h) => ({ x: small ? .5 : .6, y: .56, s: Math.max(w * .42, h * .8), ci: .5, pa: .12 })
  }),
  publications: again('wdm', {
    n: small ? 3400 : 6200, make: n => ions(n, small ? 6 : 15, 6), rate: .8, tone: [.1, .95, .45], ground: ['#e3e9f4', '#cbd8ee', '#d9dcf0', '#d3e4ee'],
    paint: ['#b4c6e6', '#a9bfe0', '#c3c3e8', '#a9d0de', '#7f9fd6', '#8a92d2', '#6fa9c6', '#95a9e0', '#2f55ae', '#3a3f9c', '#1f6f9c', '#1f2f7a'],
    edge: (w, h) => [1, h * .15, h * .15, -w], view: (w, h) => ({ x: .5, y: .5, s: Math.max(w / (small ? 4.6 : 13), h / 4.6), ci: 1, pa: 0 })
  }),
  teaching: again('plasma', {
    n: small ? 4300 : 9500, ground: ['#e4ecdc', '#cfe0c6', '#dbe6bf', '#c9e0d6'],
    paint: ['#2f7a6a', '#4b9270', '#2f6f8a', '#5a8f4e', '#9dbb58', '#79b58c', '#c2bf52', '#5aa7a0', '#f0b93a', '#e98a3c', '#f4d35e', '#ef6f4a'],
    edge: (w, h) => [1, h * .12, h * .12, -w], view: (w, h) => ({ x: .5, y: .5, s: Math.max(h / 5.4, w / (small ? 5.9 : 18)), ci: 1, pa: 0 })
  }),
  contact: again('nano', {
    ground: ['#17205c', '#1f2f7a', '#23407f', '#2c2a6e'], tone: [.1, .8, .45],
    paint: ['#3a5aa8', '#4a78b8', '#5a5fb4', '#3f8aa0', '#5f7fd0', '#6a9ac8', '#8a7cc8', '#58a6b0', '#f6b24a', '#fbd27a', '#f58a5a', '#fff0c4'],
    edge: (w, h) => [1, h * .15, h * .15, -w], view: (w, h) => ({ x: .5, y: .5, s: Math.max(w / 160, h / (small ? 50 : 46)), ci: 1, pa: 0 })
  })
});
export async function mount(box) {
  const cv = box.querySelector('canvas'), b = box.querySelector('button'), S = SCENES[box.dataset.art], calm = matchMedia('(prefers-reduced-motion: reduce)');
  let P = null; try { if (S.make) { S.model = await S.make(S.n); S.n = S.model.n; } P = await painter(cv, S); } catch (e) { console.error(e); } if (!P) { box.classList.add('flat'); if (b) b.hidden = true; return; }
  let t = calm.matches ? S.still ?? S.t0 : S.t0, grow = calm.matches ? 1 : 0, on = !calm.matches, seen = true, last = 0, raf = 0, w = 0, h = 0, slow = 0, D = Math.min(2, devicePixelRatio || 1), gone = false;
  const paint = () => gone || P.draw(t, grow);
  const fit = () => { const r = cv.getBoundingClientRect(); if (!r.width || (r.width === w && Math.abs(r.height - h) < 1)) return; w = r.width; h = r.height; P.size(w, h, Math.min(D, Math.sqrt(3.2e6 / (w * h)))); paint(); box.classList.add('on'); };
  const step = now => {
    raf = 0; if (!on || !seen || document.hidden || gone) return; const dt = now - last;
    if (dt >= 30) {
      /* a device that cannot follow gets fewer pixels, not a jerky picture */
      if (dt > 55 && dt < 400 && D > 1 && ++slow > 12) { slow = 0; D = Math.max(1, D * .75); w = 0; fit(); }
      const s = Math.min(dt, 80) / 1000; if (S.end && t >= S.end) { grow -= s / 1.6; if (grow <= 0) { grow = 0; t = 0; } } else { grow = Math.min(1, grow + s / 2.4); t += s * S.rate; if (S.end) t = Math.min(t, S.end); }
      paint(); last = now;
    }
    raf = requestAnimationFrame(step);
  };
  const go = () => { if (b) b.textContent = on ? 'Pause' : 'Play'; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  b?.addEventListener('click', () => { on = !on; go(); }); calm.addEventListener('change', () => { on = !calm.matches; grow = 1; paint(); go(); }); cv.addEventListener('webglcontextlost', () => { gone = true; box.classList.add('flat'); });
  document.addEventListener('visibilitychange', go); new IntersectionObserver(e => { seen = e[0].isIntersecting; go(); }).observe(cv); new ResizeObserver(fit).observe(cv); fit(); go();
  if (location.hash === '#probe') window.art = { set(x) { on = false; t = x; grow = 1; paint(); }, get t() { return t; } };
}
document.querySelectorAll('[data-art]').forEach(mount);
