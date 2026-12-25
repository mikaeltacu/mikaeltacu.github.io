/* Magic numbers. In a vapour that cools, atoms join and leave the clusters, and the complete ones, with 13, 55 and 147 atoms, become the most numerous.
   Above, three single clusters; below, the number of clusters of each size. Both were computed beforehand (media/magic.json) and are only read here:
   the whole figure is a function of one number, s, from 0 (hot) to 600 (cold). */
import { fit, BLUE, RED, INK, GREY } from './stage.js?v=f761742b';
const SECONDS = 14, SHADES = 6, FLIGHT = 22; // duration of a run, shades of an atom, duration of an arrival or a departure (in s)
const bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), rgb = c => `rgb(${c.map(Math.round)})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), WHITE = [255, 255, 255], DARK = [18, 16, 40];

/* one atom, drawn once for each colour and shade, then only copied */
function atom(r, colour, shade) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), o = Math.ceil(r + 1); c.width = c.height = 2 * o;
  const f = g.createRadialGradient(o - .32 * r, o - .38 * r, 0, o, o, r), base = mix(DARK, colour, .5 + .5 * shade);
  f.addColorStop(0, rgb(mix(base, WHITE, .62))); f.addColorStop(.22, rgb(mix(base, WHITE, .26))); f.addColorStop(.62, rgb(base)); f.addColorStop(1, rgb(mix(base, DARK, .5)));
  g.fillStyle = f; g.beginPath(); g.arc(o, o, r, 0, 7); g.fill(); return c;
}

export async function magic(root) {
  const cv = root.querySelector('canvas'), run = root.querySelector('.run'), slide = root.querySelector('input'), d = await (await fetch(root.dataset.src)).json(), n = bytes(d.n), END = d.steps;
  const clusters = d.clusters.map(({ m, first, jumps, x }) => {
    const q = new Int16Array(bytes(x).buffer), at = []; for (let i = 0; i < q.length; i += 3) { const p = [q[i], q[i + 1], q[i + 2]].map(v => v / d.scale); at.push({ p, r: Math.hypot(...p), w: [0, 1, 2].map(() => 14 + 9 * Math.random()), f: [0, 1, 2].map(() => 7 * Math.random()), here: at.length < first ? 1 : 0, turns: [] }); }
    let k = first; for (const [s, to] of jumps) { for (let i = k; i < to; i++) at[i].turns.push([s, 1]); for (let i = to; i < k; i++) at[i].turns.push([s, -1]); k = to; }
    return { m, first, jumps, at };
  });
  const sum = (v, turns, s) => { for (const [t, by] of turns) v += by * ease((s - t) / FLIGHT); return v; };
  let s = END, id = 0, last = 0, ink = null, size = 0;

  function draw() {
    const [g, w, h] = fit(cv); if (!w) return;
    const px = w / 28, dpr = cv.width / w, x = k => (k + 6) / 180 * w, big = Math.max(24, Math.min(38, w / 17)), mid = 4.1 * px, top = 8.3 * px + big + 12, base = h - 42, p = s / END;
    if (size !== px * dpr) { size = px * dpr; ink = [BLUE, RED].map(c => Array.from({ length: SHADES }, (_, i) => atom(.56 * size, c, i / (SHADES - 1)))); }
    // the number of clusters of each size
    const j = Math.min(d.frames - 2, Math.floor(p * (d.frames - 1))), u = p * (d.frames - 1) - j, step = w / 180;
    const lines = (of, colour, width) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); for (let i = 0; i < d.sizes; i++) { const k = i + d.from_; if (clusters.some(c => c.m === k) !== of) continue; const v = n[j * d.sizes + i] * (1 - u) + n[(j + 1) * d.sizes + i] * u; g.moveTo(x(k), base); g.lineTo(x(k), base - v / 255 * (base - top)); } g.stroke(); };
    g.strokeStyle = '#e4e7ee'; g.lineWidth = 1; g.beginPath(); for (const c of clusters) { g.moveTo(x(c.m), top); g.lineTo(x(c.m), base); } g.stroke();
    lines(false, rgb(mix(WHITE, BLUE, .8)), Math.max(1, .42 * step)); lines(true, rgb(RED), Math.max(2, .75 * step));
    g.strokeStyle = GREY; g.lineWidth = 1; g.beginPath(); g.moveTo(0, base + .5); g.lineTo(w, base + .5); for (const k of [50, 100, 150]) { g.moveTo(x(k), base); g.lineTo(x(k), base + 5); } g.stroke();
    g.fillStyle = GREY; g.textAlign = 'center'; for (const k of [50, 100, 150]) g.fillText(k, x(k), base + 19); g.textAlign = 'right'; g.fillText('atoms per cluster', w, h - 4);
    g.fillStyle = rgb(BLUE); g.textAlign = 'center'; g.fillText('number of clusters', x(101), top + 14);
    // the three clusters: they turn, and the agitation of the atoms dies out
    const turn = .33 + (p - 1) * 4.4, ca = Math.cos(turn), sa = Math.sin(turn), ct = Math.cos(.4), st = Math.sin(.4), shake = .1 * (1 - p), time = p * SECONDS;
    for (const { m, first, jumps, at } of clusters) {
      let k = first, full = 0; for (const [t, to] of jumps) { if (s >= t) k = to; }
      { let was = first; for (const [t, to] of jumps) { full += ((to === m) - (was === m)) * ease((s - t) / FLIGHT); was = to; } }
      const R = at[m - 1].r + .6, list = [];
      for (const a of at) {
        const o = sum(a.here, a.turns, s); if (o < .02) continue;
        const away = a.r ? 1 + (1 - o) * 2 / a.r : 1, q = a.p.map((v, i) => v * away + shake * Math.sin(a.w[i] * time + a.f[i])), X = ca * q[0] + sa * q[2], Z = ca * q[2] - sa * q[0];
        list.push([st * q[1] + ct * Z, X, ct * q[1] - st * Z, o]);
      }
      list.sort((a, b) => a[0] - b[0]);
      for (const [z, X, Y, o] of list) {
        const i = Math.max(0, Math.min(SHADES - 1, Math.round((z / R + .55) / 1.45 * (SHADES - 1)))), b = ink[0][i], e = b.width / dpr, l = x(m) + X * px - e / 2, t = mid - Y * px - e / 2;
        if (full < 1) { g.globalAlpha = o; g.drawImage(b, l, t, e, e); } if (full > 0) { g.globalAlpha = o * full; g.drawImage(ink[1][i], l, t, e, e); }
      }
      g.globalAlpha = 1; g.textAlign = 'center'; g.fillStyle = k === m ? '#c93a16' : INK; g.font = `400 ${big}px "Newsreader Display", Georgia, serif`; g.fillText(k, Math.max(x(m), .6 * big), 8.3 * px + .72 * big);
    }
  }
  const stop = t => { cancelAnimationFrame(id); id = 0; run.textContent = t; }, set = v => { s = v; slide.value = v; draw(); };
  const tick = now => { if (now - last > 30) { set(Math.min(END, s + Math.min(100, now - last) / 1000 / SECONDS * END)); last = now; } if (s < END) id = requestAnimationFrame(tick); else stop('Run again'); };
  run.addEventListener('click', () => { if (id) return stop('Resume'); if (s >= END) s = 0; last = performance.now(); run.textContent = 'Pause'; id = requestAnimationFrame(tick); });
  slide.addEventListener('input', () => { stop(+slide.value < END ? 'Resume' : 'Run again'); s = +slide.value; draw(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && id) stop('Resume'); }).observe(cv); new ResizeObserver(draw).observe(cv); document.fonts.load('400 30px "Newsreader Display"').then(draw);
}
