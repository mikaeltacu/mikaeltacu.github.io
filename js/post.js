/* Starts the paintings of a post, each one when it comes near the screen. Where WebGL 2 is missing or lost, a still picture takes the place (css/post.css). */
const START = {
  aurora: () => import('./aurora.js?v=6153c943').then(m => m.scene), descent: () => import('./descent.js?v=e0a68b68').then(m => m.descent), surf: () => import('./surf.js?v=08135b7b').then(m => m.surf), eye: () => import('./eye.js?v=41433907').then(m => m.eye),
  jupiter: () => import('./jupiter.js?v=6468acf2').then(m => m.jupiter), probe: () => import('./probe.js?v=ac736eb3').then(m => m.probe), metal: () => import('./metal.js?v=d78c192e').then(m => m.metal), field: () => import('./field.js?v=ef9ecee3').then(m => m.field),
  embers: () => import('./embers.js?v=5a5f9c1a').then(m => m.embers), nebula: () => import('./nebula.js?v=fbb4fc0d').then(m => m.nebula), queue: () => import('./queue.js?v=0ece2623').then(m => m.queue), pace: () => import('./pace.js?v=db8b7f3a').then(m => m.pace) };
const near = new IntersectionObserver(list => { for (const { isIntersecting, target: cv } of list) { if (!isIntersecting) continue; near.unobserve(cv); const still = () => cv.parentNode.classList.add('still'); cv.addEventListener('webglcontextlost', still);
  START[cv.dataset.paint]().then(start => start(cv, { touch: true }) || still()).catch(e => { console.warn(cv.dataset.paint, e); still(); }); } }, { rootMargin: '400px' });
document.querySelectorAll('canvas[data-paint]').forEach(cv => {
  /* the minute of the probe, under its painting */
  if (cv.dataset.paint === 'probe') { const at = document.querySelector('[data-minute]'); let last = -1; cv.addEventListener('minute', e => { if (e.detail !== last) at.textContent = last = e.detail; }); }
  near.observe(cv); });
document.querySelectorAll('.top details a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
