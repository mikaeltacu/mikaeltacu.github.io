/* A wave that fades without collisions. Below, each electron keeps its velocity (upwards) and moves along: f = f0(v) (1 + a cos(k x - k v t)). The bands lean over and become thinner.
   Above, the density of the electrons, which is the sum over all velocities at each place: 1 + a exp(-(k t)^2 / 2) cos kx, with the thermal velocity equal to 1. Nothing is lost below, and nothing remains above. */
import { painter, play, wash, Strokes, rgb, mix3, random } from './strokes.js?v=10ccf18c';
const C = Object.fromEntries(Object.entries({ night: '#0e1540', deep: '#16206a', blue: '#2450a0', teal: '#3f8fae', ice: '#a5d0cf', plum: '#5a3a86', rose: '#d9798a', coral: '#ff8a55', gold: '#ffd27a', pale: '#fff1cc', mist: '#2b3a86' }).map(([k, v]) => [k, rgb(v)]));
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), END = 16, RATE = .92;
const lower = (d, S) => { for (let i = 0; i < S.n; i++) S.g[8 * i + 1] = Math.max(S.g[8 * i + 1] + d, d + 7); return S; };
export function mixing(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, y1, y2, Sv, back, live, sea = [], f = [], t = 1.6; const K = 6.2832 * 2, VM = 2.7;
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.6, Math.max(.8, Math.min(W / 400, H / 440))); y1 = H * .27; y2 = H * .335; Sv = (H - y2) / (2 * VM); const r = random(12), n = Math.round(W * H / (140 * u * u)); back = new Strokes(n + 40); sea = []; f = [];
    for (let i = 0; i < n; i++) { const y = H * (i / n * 1.02 - .01), c = mix3(C.night, C.mist, y < y2 ? .55 * r() : .25 * r()); back.put(r() * (W + 40) - 20, y, .12 * (r() - .5), 0, u * (30 + 26 * r()), u * (9 + 6 * r()), 1, r() * 97, c, mix3(c, C.deep, .5)); }
    for (let i = 0; i < 20; i++) { const z = u * (1.4 + 2 * r() ** 3); back.put(r() * W, r() * y1 * .45, 0, 0, z, z, .5 + .5 * r(), r() * 97, C.pale); }
    P.bake(C.night, back, lower(y2, wash(W, H - y2, u, r, (x, y) => { const v = VM * (1 - 2 * y / (H - y2)), g = Math.exp(-v * v / 2); return mix3(C.night, mix3(C.plum, C.rose, .35 * g), .12 + .62 * g); })));
    const m = Math.round(W * (y1 * .8) / (58 * u * u)); for (let i = 0; i < m; i++) sea.push([r() * 1.08 - .04, r(), r(), r(), r()]); sea.sort((a, b) => b[1] - a[1]);
    const q = Math.min(3600, Math.round(1.25 * W * (H - y2) / (46 * u * u))); for (let i = 0; i < q; i++) f.push([r(), (i + r()) / q, r(), r(), r()]); for (let i = q - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; } live = new Strokes(m + q + 20); };
  const frame = dt => { t += dt; live.n = 0; const T = t % END, on = smooth(T / .9) * (1 - smooth((T - END + .9) / .8)), s = Math.max(0, T - .9) * RATE, D = Math.exp(-s * s / 2) * on;
    /* the density: a sea seen from the side */
    const y0 = H * .165, A = H * .085 * D; for (const [x, q, v1, v2, v3] of sea) { const c0 = Math.cos(K * x), sl = K / W * A * Math.sin(K * x), y = y0 - A * c0 * (1 - .75 * q) + q * (y1 - y0) + 2 * u, lit = Math.max(0, 1 - q * 4), up = .5 + .5 * c0 * D; let c = mix3(mix3(C.teal, C.blue, Math.min(1, q * 1.5)), C.deep, .55 * q * (.6 + .4 * v1)); c = mix3(c, up > .55 ? C.gold : C.ice, lit * (.35 + .5 * up) * (.5 + .5 * v2)); live.put(x * W, y, Math.atan(sl) * (1 - .6 * q), 0, u * (14 + 13 * v3), u * (3.6 + 3 * v2), 1, 97 * v1, c, mix3(c, C.ice, .22)); }
    /* the electrons, sorted by velocity */
    const dir = Math.atan2(-Sv, W * s / K), gap = s > .05 ? Sv * 6.2832 / s : 1e3, thin = Math.min(1, gap / (24 * u) + .25);
    for (const [x, q, v1, v2, v3] of f) { const v = VM * (1 - 2 * q), g = Math.exp(-v * v / 2), y = y2 + q * (H - y2), c1 = Math.cos(K * x - v * s) * on, e = .5 + .5 * c1; let hot = mix3(v1 < .45 ? C.coral : C.gold, C.rose, .5 * (1 - g)), cold = mix3(v1 < .5 ? C.blue : C.teal, C.plum, .4 * (1 - g)), c = mix3(cold, hot, smooth((e - .30) / .42)); c = mix3(C.night, c, .16 + .84 * g ** .55); live.put(x * W, y, dir + .08 * (v2 - .5), 0, u * (12 + 11 * v3) * (.65 + .35 * thin), u * (4.4 + 3 * v2) * (.45 + .55 * thin), 1, 97 * v1, c, mix3(c, e > .5 ? C.pale : C.teal, .2 * g)); }
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
