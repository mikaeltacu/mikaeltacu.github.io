/* The research blog on the home page: each painting starts when it comes near the screen. A still picture stays where WebGL 2 is missing. */
const START = { aurora: () => import('./aurora.js?v=6153c943').then(m => m.scene), jupiter: () => import('./jupiter.js?v=6468acf2').then(m => m.jupiter), embers: () => import('./embers.js?v=5a5f9c1a').then(m => m.embers) };
const near = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { near.unobserve(e.target); START[e.target.dataset.paint]().then(start => start(e.target)).catch(x => console.warn(x)); } }, { rootMargin: '300px' });
document.querySelectorAll('.blog canvas[data-paint]').forEach(c => near.observe(c));
/* on a phone, « Blog » in the open menu closes it and goes down to the paintings */
document.querySelectorAll('.top details a[href="#blog"]').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
