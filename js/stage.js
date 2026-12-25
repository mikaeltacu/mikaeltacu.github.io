/* Shared helpers: canvas sizing, run-only-when-visible loop, the two inks. */
export const BLUE = [38, 70, 196], RED = [226, 72, 38], INK = '#15171f', GREY = '#686c78', RULE = '#cfd2da';
export const css = c => `rgb(${c.join(',')})`;
export function fit(cv) {
  const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  g.font = '13px "IBM Plex Sans", system-ui, sans-serif'; return [g, w, h];
}
/* Nothing moves until Run is pressed. Before that, the figure shows one state of the simulation:
   ahead() advances it without drawing and returns true when that state is reached.
   frame() advances and draws, and returns true at the end. reset() goes back to the start. */
export function player(root, { reset, ahead, frame, draw }) {
  const b = root.querySelector('.run'); let mode = 'prep', id = 0;
  const say = t => { b.textContent = t; };
  const go = f => { cancelAnimationFrame(id); id = requestAnimationFrame(f); };
  const prepare = () => { const t0 = performance.now(); let done = false; while (!done && performance.now() - t0 < 14) done = ahead(); if (done) { mode = 'ready'; draw(); } else go(prepare); };
  const tick = () => { if (frame()) { mode = 'end'; say('Run again'); } else go(tick); };
  const run = () => { if (mode !== 'paused') reset(); mode = 'run'; say('Pause'); go(tick); };
  const pause = () => { cancelAnimationFrame(id); mode = 'paused'; say('Resume'); };
  const show = () => { mode = 'prep'; say('Run'); reset(); go(prepare); };
  b.addEventListener('click', () => mode === 'run' ? pause() : run());
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && mode === 'run') pause(); }).observe(root);
  addEventListener('resize', () => { if (mode !== 'run' && mode !== 'prep') draw(); });
  go(show);
  return { get moving() { return mode === 'run'; }, again() { mode === 'run' ? reset() : show(); } };
}
/* Beer-Lambert inks: optical density d lets through (ink/255)^d. */
export const inkLUT = (ink, n = 512, dmax = 2.2) => { const t = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[i * 3 + c] = (Math.max(ink[c], 8) / 255) ** (i / (n - 1) * dmax); return t; };
export function choose(root, on) {
  const b = [...root.querySelectorAll('button')];
  b.forEach(x => x.addEventListener('click', () => { b.forEach(y => y.setAttribute('aria-pressed', y === x)); on(x.dataset.v); }));
}

/* canvas label where *x* marks a variable, set in italic serif like the formulas of the page */
export function label(g, s, x, y) {
  const parts = s.split('*').map((t, i) => [t, i % 2 ? 'italic 15px "STIX Two Text", Georgia, serif' : g.font]), base = g.font;
  const width = parts.map(([t, f]) => { g.font = f; return g.measureText(t).width; }), align = g.textAlign, all = width.reduce((a, b) => a + b, 0);
  let at = align === 'center' ? x - all / 2 : align === 'right' ? x - all : x; g.textAlign = 'left';
  parts.forEach(([t, f], i) => { g.font = f; g.fillText(t, at, y); at += width[i]; }); g.font = base; g.textAlign = align;
}
