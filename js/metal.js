/* Hydrogen, from the clouds down to the metal. Above, each molecule keeps its two electrons, which turn around its own two nuclei.
   Below, the nuclei are so close that the electrons belong to nobody and run across. The picture is a cut, deeper is lower. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const C = Object.fromEntries(Object.entries({ night: '#101a4c', deep: '#0c1236', halo: '#8fdcec', halo2: '#4fa3c4', halo3: '#2f6fa8', cream: '#fff6dc', gold: '#ffd783', gold2: '#ffb250', coral: '#ff7d4d', wine: '#7c3357', plum: '#43285f' }).map(([k, v]) => [k, rgb(v)]));
const GAP = 74, TIGHT = 25;                                                    // distance between neighbours, above and below
export function metal(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, back, live, nuclei = [], shells = [], sea = [], grid, cell, t = 0;
  const deep = y => smooth(.44, .70, y / H), gap = y => u * (GAP + (TIGHT - GAP) * smooth(.04, .74, y / H));
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, Math.sqrt(W * H) / 425); const r = random(12), n = Math.round(3.4 * W * H / (u * u * 24 * 7)); back = new Strokes(n); nuclei = []; shells = []; sea = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, v = r(), d = deep(y + 26 * u * (r() - .5)), a = mix3(rgb(v < .5 ? '#141d5a' : v < .8 ? '#1b2a74' : '#242a80'), rgb('#2c3b8c'), .5 * smooth(.1, .5, y / H) * r()), b = mix3(v < .5 ? C.wine : C.plum, v > .8 ? rgb('#a64a4c') : rgb('#5e2d5e'), r()); back.put(x, y, .5 * Math.sin(x / (70 * u) + y / (90 * u)) * (1 - d) + .3 * (r() - .5), 0, u * (16 + 18 * r()), u * (5 + 5 * r()), 1, r() * 97, mix3(a, b, d), mix3(mix3(a, C.deep, .4), mix3(b, C.deep, .3), d)); }
    P.bake(C.night, back);
    /* where the molecules are: no two closer than the gap at their depth */
    const pts = []; for (let k = 0, y = 0; k < 9000; k++) { const x = r() * (W + 60 * u) - 30 * u; y = r() * (H + 40 * u) - 20 * u; const g = gap(y); let ok = true; for (const p of pts) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < (.5 * (g + p[2])) ** 2) { ok = false; break; } if (ok) pts.push([x, y, g]); }
    for (const [x, y, g] of pts) { const d = deep(y), one = { x, y, g, d, a: r() * 6.28, w: (.35 + .4 * r()) * (r() < .5 ? -1 : 1), p1: r() * 6.28, p2: r() * 6.28, sep: g * (.13 + .37 * d) }; nuclei.push(one); if (d < .97) for (let j = 0, m = Math.round(38 * (1 - .6 * d)); j < m; j++) shells.push([one, r() * 6.28, r() < .3 ? .22 + .4 * r() : .62 + .38 * Math.sqrt(r()), r(), r(), r()]); }
    /* the electrons that nobody owns */
    for (let i = 0, m = Math.round(2.15 * W * H * .52 / (u * u * 19 * 6)); i < m; i++) { const y = H * (.46 + .56 * r()); if (r() > smooth(.44, .66, y / H)) continue; sea.push([r() * (W + 60 * u), y, r(), r(), r(), r()]); }
    live = new Strokes(shells.length + sea.length + 5 * nuclei.length + 10); cell = 40 * u; };
  const frame = dt => { t += dt; live.n = 0; grid = new Map();
    for (const m of nuclei) { m.cx = m.x + u * (2.4 + 1.2 * m.d) * Math.sin(1.3 * t + m.p1); m.cy = m.y + u * (2.4 + 1.2 * m.d) * Math.sin(1.1 * t + m.p2); const a = m.a + m.w * t, s = m.sep * (1 + .10 * Math.sin(5 * t + m.p1)); m.ca = Math.cos(a); m.sa = Math.sin(a); m.n = [[m.cx + s * m.ca, m.cy + s * m.sa], [m.cx - s * m.ca, m.cy - s * m.sa]]; if (m.d > .1) for (const p of m.n) { const k = Math.floor(p[0] / cell) + 97 * Math.floor(p[1] / cell); (grid.get(k) ?? grid.set(k, []).get(k)).push(p); } }
    /* the shells: electrons that go round their own molecule */
    for (const [m, a0, q, v1, v2, v3] of shells) { const f = 1 - smooth(.25, .95, m.d + .25 * (v1 - .5)); if (f < .06) continue; const a = a0 + t * (1.1 + .9 * v1) * (m.w > 0 ? 1 : -1), A = m.g * .47 * q, B = m.g * .34 * q, x = A * Math.cos(a), y = B * Math.sin(a), dx = -A * Math.sin(a), dy = B * Math.cos(a), s = m.w > 0 ? 1 : -1; const c1 = mix3(q > .8 ? C.halo : C.halo2, C.gold2, .7 * m.d), c2 = mix3(q > .7 ? C.halo2 : C.halo3, C.coral, .7 * m.d);
      live.put(m.cx + x * m.ca - y * m.sa, m.cy + x * m.sa + y * m.ca, Math.atan2(s * (dx * m.sa + dy * m.ca), s * (dx * m.ca - dy * m.sa)), s / Math.max(8 * u, A), Math.min(1.1 * A, u * (9 + 8 * v2)), u * (2.3 + 2.1 * v3), f * (.55 + .45 * v2), 97 * v1, c1, c2); }
    /* the sea: they all go the same way, and each nucleus on the road bends their path a little */
    for (const e of sea) { const span = W + 60 * u, x = (e[0] + t * u * (58 + 34 * e[2])) % span - 30 * u, y0 = e[1]; let y = y0, sl = 0; const i = Math.floor(x / cell), j = Math.floor(y0 / cell); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = grid.get(i + a + 97 * (j + b)); if (l) for (const p of l) { const dx = x - p[0], dy = y0 - p[1], s2 = 90 * u * u, g = Math.exp(-(dx * dx + dy * dy) / (2 * s2)), push = (dy >= 0 ? 1 : -1) * 5.5 * u * g; y += push; sl -= push * dx / s2; } }
      const d = deep(y0), k = Math.min(1, .25 + d), c1 = e[3] < .44 ? C.gold : e[3] < .74 ? C.gold2 : e[3] < .9 ? C.coral : C.cream; live.put(x, y, Math.atan(sl), 0, u * (12 + 11 * e[4]), u * (3 + 2.8 * e[5]), k, 97 * e[3], c1, e[4] < .5 ? C.gold2 : C.coral); }
    /* the nuclei on top */
    for (const m of nuclei) for (const p of m.n) { live.put(p[0], p[1], 0, 0, u * (8.4 + 1.6 * m.d), u * (8.4 + 1.6 * m.d), 1, m.p1 * 9, mix3(rgb('#ff8a5c'), C.plum, m.d), mix3(rgb('#e0563f'), rgb('#2c1c4c'), m.d)); live.put(p[0] - u * 1.2, p[1] - u * 1.4, 0, 0, u * 3.6, u * 3.4, .9, m.p2 * 7, mix3(C.cream, rgb('#c98fb0'), m.d), mix3(C.cream, rgb('#c98fb0'), m.d)); }
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
