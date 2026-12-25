/* Two white dwarfs of the same age, opened. The heart is hot, and electrons carry its heat out through a layer of dense matter.
   On the left the nuclei stop them often; on the right they pass easily, so this star cools faster. The difference is made larger than it is. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
import { HEART, GLOW } from './queue.js?v=0ece2623';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const NIGHT = rgb('#101a4c'), PLUM = rgb('#43285f'), WINE = rgb('#6d3158'), tri = x => { const f = ((x % 1) + 1) % 1; return f < .5 ? 4 * f - 1 : 3 - 4 * f; };
export function pace(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, S, R, back, live, heart = [], crust = [], ions = [], runs = [], t = 7; const RUN = 11, HOLD = 6;
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, W / 400); R = Math.min(W * .222, H * .43); S = [[W * .262, H * .5], [W * .738, H * .5]]; const r = random(9), n = Math.round(3.6 * W * H / (u * u * 24 * 7)); back = new Strokes(n + 50); heart = []; crust = []; ions = []; runs = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, v = r(), w = S.map(c => 1 / ((x - c[0]) ** 2 + (y - c[1]) ** 2)), a = Math.atan2(-w[0] * (x - S[0][0]) - w[1] * (x - S[1][0]) + 1e-6, w[0] * (y - S[0][1]) + w[1] * (y - S[1][1])) - 1.5708, d = Math.min(...S.map(c => Math.hypot(x - c[0], y - c[1]))) / R, one = mix3(rgb(v < .5 ? '#141d5a' : v < .8 ? '#1b2a74' : '#2a2c80'), rgb('#4a3f8c'), Math.min(.7, .8 * Math.exp(-(d - 1) * 2.2) * (.4 + r()))); back.put(x, y, a + 1.5708 + .22 * (r() - .5), 0, u * (15 + 16 * r()), u * (4.8 + 4.4 * r()), 1, r() * 97, one, mix3(one, rgb('#0b1136'), .35)); }
    for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, z = u * (1.3 + 2.2 * r() ** 3); if (S.every(c => Math.hypot(x - c[0], y - c[1]) > 1.35 * R)) back.put(x, y, 0, 0, z, z, .5 + .5 * r(), r() * 97, rgb(r() < .3 ? '#ffd9a0' : '#f4f1dc')); }
    P.bake(NIGHT, back);
    for (let s = 0; s < 2; s++) { for (let i = 0; i < 210; i++) heart.push([s, r() * 6.2832, Math.sqrt(r()), r(), r(), r()]); for (let i = 0; i < 560; i++) crust.push([s, r() * 6.2832, .60 + .40 * Math.sqrt(r()), r(), r(), r()]);
      const pts = []; for (let k = 0; k < 1500 && pts.length < 44; k++) { const a = r() * 6.2832, d = .67 + .29 * r(), x = d * Math.cos(a), y = d * Math.sin(a); if (pts.every(p => Math.hypot(p[0] - x, p[1] - y) > .185)) pts.push([x, y, r()]); } for (const p of pts) ions.push([s, ...p]);
      for (let i = 0; i < 190; i++) runs.push([s, r() * 6.2832, r(), r(), r(), r()]); }
    live = new Strokes(heart.length + crust.length + 2 * ions.length + runs.length + 20); };
  const frame = dt => { t += dt; live.n = 0; const T = t % (RUN + HOLD), f = Math.min(1, T / RUN), k = 1 - .999 * smooth(RUN + HOLD - .7, RUN + HOLD - .05, T), age = [5.0 * f ** 1.2, 10 * f ** 1.05], hot = age.map(HEART), glow = age.map(GLOW);
    for (const [s, a, d, v1, v2, v3] of crust) { const p = S[s], c = mix3(v1 < .5 ? PLUM : WINE, glow[s], .16 + .22 * (1 - d) * 2.5); live.put(p[0] + R * d * Math.cos(a), p[1] + R * d * Math.sin(a), a + 1.5708 + .2 * (v2 - .5), 1 / (R * d), u * (11 + 9 * v2), u * (4.4 + 3 * v3), 1, 97 * v1, c, mix3(c, rgb('#241a4c'), .4)); }
    for (let s = 0; s < 2; s++) live.put(S[s][0], S[s][1], 0, 0, R * 1.36, R * 1.36, 1, 5 + s, mix3(hot[s], glow[s], .55), mix3(hot[s], glow[s], .8));
    for (const [s, a0, q, v1, v2, v3] of heart) { const p = S[s], d = .62 * R * q, a = a0 + .10 * t * (s ? 1 : -1) * (1.2 - q), c = mix3(hot[s], glow[s], Math.min(1, .15 + .75 * q * q + .25 * (v1 - .5))); live.put(p[0] + d * Math.cos(a), p[1] + d * Math.sin(a), a + 1.5708, 1 / Math.max(6, d), Math.min(u * (11 + 8 * v2), 5 * u + 1.2 * d), u * (4.2 + 3 * v3), 1, 97 * v1, c, mix3(c, glow[s], .5)); }
    for (const [s, x, y, v] of ions) { const p = S[s], X = p[0] + R * x + u * Math.sin(2.1 * t + 9 * v), Y = p[1] + R * y + u * Math.sin(1.8 * t + 17 * v); live.put(X, Y, 0, 0, u * 8.6, u * 8.6, 1, 50 * v, rgb('#2b1c50'), rgb('#3b2560')); live.put(X - u * 1.2, Y - u * 1.3, 0, 0, u * 3.2, u * 3, .85, 80 * v, rgb('#c08fc4'), rgb('#a878b8')); }
    /* the electrons: out from the heart, thrown from side to side on the left, almost straight on the right */
    for (const [s, a0, q0, v1, v2, v3] of runs) { const speed = s ? .26 + .08 * v1 : .085 + .03 * v1, q = (q0 + t * speed) % 1, place = q => { const amp = (s ? .018 : .24) * smooth(.02, .2, q) * smooth(1.02, .72, q), d = R * (.60 + .74 * q), a = a0 + amp * tri(q * (s ? 2 : 7) + v2); return [S[s][0] + d * Math.cos(a), S[s][1] + d * Math.sin(a)]; }, p = place(q), p2 = place(q + .012), out = smooth(.52, .60, q), fade = smooth(0, .06, q) * (1 - smooth(.62, 1, q)); if (out > 0 && v3 > (s ? .95 : .45)) continue; const c = mix3(mix3(rgb('#fff0c0'), hot[s], .45), glow[s], .35 * v3); live.put(p[0], p[1], Math.atan2(p2[1] - p[1], p2[0] - p[0]), 0, u * (s ? 13 + 7 * v1 : 6.5 + 2.5 * v1), u * (s ? 2.1 + .9 * v3 : 2.6 + 1.4 * v3), fade * .95, 97 * v2, c, mix3(c, glow[s], .4)); }
    if (k < 1) for (const p of S) for (let i = 0; i < 1; i++) live.put(p[0], p[1], 0, 0, R * 2.9, R * 2.9, 1 - k, 5, NIGHT, NIGHT);
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
