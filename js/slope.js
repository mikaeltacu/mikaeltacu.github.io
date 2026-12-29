/* The hill of the velocities: its height is the number of electrons that have each velocity. The band marks the velocity of the wave.
   In the band the slower electrons are sped up and the faster ones slowed down; there are more of the former, so the wave above loses energy, and the hill levels off in the band.
   The wave is drawn nearer to the top of the hill than a real one, so that the slope can be seen. */
import { painter, play, wash, Strokes, rgb, mix3, random } from './strokes.js?v=10ccf18c';
const C = Object.fromEntries(Object.entries({ night: '#0f1740', sky: '#18246a', sky2: '#2a3a8e', haze: '#4a4a98', foot: '#1c3a86', blue: '#2f64a8', teal: '#4c9ab0', mint: '#9cc9bf', gold: '#ffd98a', sun: '#ffb04e', coral: '#f2795c', rose: '#e6a19a', pale: '#fff0c8', dusk: '#3a2f78', ice: '#bfe6e2' }).map(([k, v]) => [k, rgb(v)]));
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), VW = 1.40, B = .56, END = 15;
export function slope(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, base, top, back, live, hill = [], gas = [], t = 4;
  const X = v => W * (.335 + .172 * v), F = v => Math.exp(-v * v / 2), MEAN = (() => { let s = 0; for (let i = 0; i < 40; i++) s += F(VW - B + 2 * B * (i + .5) / 40); return s / 40; })();
  const win = v => smooth((1.42 - Math.abs(v - VW) / B) / .62), band = v => smooth((1.06 - Math.abs(v - VW) / B) / .12), f = (v, s) => F(v) + s * win(v) * (MEAN - F(v));
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.6, Math.max(.8, Math.min(W / 400, H / 440))); base = H * .955; top = H * .60; const r = random(5), n = Math.round(W * H / (100 * u * u)); back = new Strokes(n + 60 + Math.ceil(130 * W / 400)); hill = []; gas = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = H * (1.02 * (i / n) - .01), e = y / H, c = mix3(mix3(C.sky, C.sky2, Math.min(1, e * 1.5)), C.haze, Math.max(0, e - .35) * 1.1 * r()); back.put(x, y, .25 * Math.sin(x / W * 5 + e * 6) + .3 * (r() - .5), 0, u * (24 + 22 * r()), u * (7 + 6 * r()), 1, r() * 97, c, mix3(c, r() < .5 ? C.night : C.haze, .28)); }
    for (let i = 0; i < 36; i++) { const z = u * (1.4 + 2.2 * r() ** 3); back.put(r() * W, r() * H * .5, 0, 0, z, z, .5 + .5 * r(), r() * 97, C.pale); }
    for (let i = 0; i < 130 * W / 400; i++) { const y = base + (H - base) * (1.25 * r() - .12), c = mix3(C.night, C.foot, .5 * r()); back.put(r() * (W + 40) - 20, y, .04 * (r() - .5), 0, u * (30 + 26 * r()), u * (6 + 4 * r()), 1, r() * 97, c, C.dusk); }
    P.bake(C.night, wash(W, H, u, r, (x, y) => mix3(C.sky, C.sky2, Math.min(1, 1.3 * y / H))), back);
    const m = Math.min(3000, Math.round(W * H / (62 * u * u))); for (let i = 0; i < m; i++) { const v = -2.15 + 6.3 * r(), q = Math.sqrt(r()); if (F(v) * top * q < 2 && r() < .8) { i--; continue; } hill.push([v, q, r(), r(), r()]); } hill.sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < 74; i++) gas.push([r(), r(), r(), r()]); live = new Strokes(m + 700); };
  const frame = dt => { t += dt; live.n = 0; const T = t % END, s = smooth((T - 1) / 8.5) * (1 - smooth((T - END + 1.3) / 1.2)), left = X(VW - B), right = X(VW + B);
    /* the light at the velocity of the wave */
    for (let i = 0; i < 70; i++) { const a = i * .618 % 1, b = i * .414 % 1, y0 = H * .25, y1 = base - top * f(VW - B + 2 * B * a, s); live.put(left + (right - left) * a, y0 + (y1 - y0) * b, 1.5708, 0, H * .10, u * (2.2 + 2 * (i * .73 % 1)), .13 + .12 * Math.sin(t * .8 + i), i * 3.7, C.rose, C.gold); }
    for (const [v, q, v1, v2, v3] of hill) { const fv = f(v, s), h = top * fv, y = base - q * h, d = (f(v + .04, s) - f(v - .04, s)) / .08, a = Math.atan2(-q * top * d, W * .172), w = band(v), e = q * Math.min(1, .35 + fv * .8); let c = e < .45 ? mix3(C.foot, C.blue, e / .45) : e < .8 ? mix3(C.blue, C.teal, (e - .45) / .35) : mix3(C.teal, C.mint, (e - .8) / .2); c = mix3(c, v1 < .5 ? C.dusk : C.night, .30 * v2); if (w > 0) c = mix3(c, v < VW ? mix3(C.coral, C.sun, .5 * v1) : mix3(C.rose, C.dusk, .45 * v1), w * (.52 + .3 * v2)); live.put(X(v), y, a, 0, u * (13 + 12 * v3) * (.6 + .4 * Math.min(1, h / (60 * u))), Math.min(u * (5 + 4 * v2), 3 + h * .3), 1, 97 * v1, c, mix3(c, q > .9 ? C.pale : C.teal, .25)); }
    /* the electrons in the band: from the left they gain velocity, from the right they lose it, and there are more of them where the hill is higher */
    for (const [a, b, v1, v2] of gas) { const p = (a + t * (.13 + .05 * v1)) % 1, slow = v2 < .5, v = VW + (slow ? -1 : 1) * B * (1.02 - .95 * p), y = base - top * F(VW - B) * (.03 + .95 * b), h = top * f(v, s); if (base - y > h - 5 * u) continue; const k = Math.min(1, p * 6, (1 - p) * 5), c = slow ? C.pale : C.ice, d = slow ? C.gold : C.teal; live.put(X(v) + (slow ? -1 : 1) * u * 8, y, slow ? 0 : Math.PI, 0, u * 17, u * 2.6, .75 * k, 97 * v1, d, d); live.put(X(v), y, 0, 0, u * 7.4, u * 7.4, k, 31 * v1, c, d); }
    /* the wave */
    const A = H * .062 * (1 - .84 * s), y0 = H * .155, K = 6.2832 * 3.1 / W, n = Math.round(W / (7 * u)); for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) { const x = (i + .5 * (l % 2) + .5) * W / n, ph = K * x - 2.3 * t, y = y0 + A * Math.sin(ph) + (l - 1) * 5.2 * u, a = Math.atan(A * K * Math.cos(ph)), lit = .5 - .5 * Math.sin(ph); live.put(x, y, a, -A * K * K * Math.sin(ph) * .8, u * 17, u * (5.4 - .8 * l), 1, i * 3.1 + l * 17, mix3(l ? C.teal : C.mint, l === 2 ? C.blue : C.gold, lit * .75), l ? C.mint : C.pale); }
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
