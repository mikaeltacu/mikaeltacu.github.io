/* Starts the paintings of a post, or of the page with all the posts, each one when it comes near the screen. Where WebGL 2 is missing or lost, a still picture takes the place (css/post.css). */
const START = {
  aurora: () => import('./aurora.js?v=b6821f3b').then(m => m.scene), descent: () => import('./descent.js?v=c68f89d5').then(m => m.descent), surf: () => import('./surf.js?v=ba25b994').then(m => m.surf), eye: () => import('./eye.js?v=375bad2d').then(m => m.eye),
  jupiter: () => import('./jupiter.js?v=553a098f').then(m => m.jupiter), probe: () => import('./probe.js?v=741dd217').then(m => m.probe), metal: () => import('./metal.js?v=dc3886b8').then(m => m.metal), field: () => import('./field.js?v=079cbaf5').then(m => m.field),
  swell: () => import('./swell.js?v=956d90d1').then(m => m.swell), slope: () => import('./slope.js?v=04fa8d18').then(m => m.slope), mixing: () => import('./mixing.js?v=08aad770').then(m => m.mixing), echo: () => import('./echo.js?v=91363ebc').then(m => m.echo), large: () => import('./large.js?v=8a55c5be').then(m => m.large),
  whirl: () => import('./whirl.js?v=006839db').then(m => m.whirl), ...Object.fromEntries(['winding', 'ovals', 'swing', 'grooves'].map(n => [n, () => import('./disc.js?v=cf7b72b0').then(m => m[n])])),
  embers: () => import('./embers.js?v=4b0ec849').then(m => m.embers), nebula: () => import('./nebula.js?v=c7843334').then(m => m.nebula), queue: () => import('./queue.js?v=650a1d90').then(m => m.queue), pace: () => import('./pace.js?v=28b1b1c0').then(m => m.pace) };
const near = new IntersectionObserver(list => { for (const { isIntersecting, target: cv } of list) { if (!isIntersecting) continue; near.unobserve(cv); const still = () => cv.parentNode.classList.add('still'); cv.addEventListener('webglcontextlost', still);
  START[cv.dataset.paint]().then(start => start(cv, { touch: !cv.closest('a') }) || still()).catch(e => { console.warn(cv.dataset.paint, e); still(); }); } }, { rootMargin: '400px' });
document.querySelectorAll('canvas[data-paint]').forEach(cv => {
  /* the minute of the probe, under its painting */
  if (cv.dataset.paint === 'probe') { const at = document.querySelector('[data-minute]'); let last = -1; cv.addEventListener('minute', e => { if (e.detail !== last) at.textContent = last = e.detail; }); }
  /* the time under the row of stars that winds up */
  if (cv.dataset.paint === 'winding') cv.addEventListener('myr', e => { document.querySelector('[data-myr]').textContent = e.detail; });
  near.observe(cv); });
document.querySelectorAll('.top details a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
