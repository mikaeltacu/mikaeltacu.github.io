/* The end of a star like the Sun: its outer layers go out in rings of glowing gas, blue-green near, orange far, and a small white star stays in the middle. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const R1 = new Float32Array(1024), rr = random(87); for (let i = 0; i < 1024; i++) R1[i] = rr(); const wob = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return R1[i & 1023] * (1 - u) + R1[(i + 1) & 1023] * u; };
const loop = (a, k, s) => { const w = (a / 6.2832 + 1) % 1; return wob(w * k + s) * (1 - smooth(.86, 1, w)) + wob((w - 1) * k + s) * smooth(.86, 1, w); };       // noise round a circle, without a seam
const ramp = list => { const l = list.map(([y, h]) => [y, rgb(h)]); return y => { if (y <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (y < l[i][0]) return mix3(l[i - 1][1], l[i][1], (y - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; }; };
const GAS = ramp([[0, '#2b4f9e'], [.16, '#2f7fae'], [.30, '#58c7c4'], [.42, '#b9efcf'], [.52, '#fdeeb4'], [.62, '#ffc070'], [.72, '#f9824e'], [.82, '#d64b52'], [.92, '#8a3a74'], [1, '#3b2f7c']]), BRIGHT = ramp([[0, '#000000'], [.12, '#2a2a2a'], [.30, '#8a8a8a'], [.44, '#ffffff'], [.62, '#f0f0f0'], [.80, '#8a8a8a'], [1, '#000000']]);
export function nebula(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, cx, cy, R, back, live, gas = [], t = 0; const NIGHT = rgb('#0f1746');
  const place = (a, q) => { const lump = 1 + .22 * (loop(a, 6, 3) - .5) + .16 * (loop(a, 15, 50) - .5) * smooth(.35, 1, q), d = R * q * lump, x = d * Math.cos(a) * 1.10, y = d * Math.sin(a) * .92, c = .92, s = -.39; return [cx + x * c - y * s, cy + x * s + y * c]; };
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, Math.sqrt(W * H) / 410); cx = W * .5; cy = H * .5; R = Math.min(W * .56, H * .56); const r = random(3), n = Math.round(3.7 * W * H / (u * u * 24 * 7)); back = new Strokes(n + 160); gas = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / R, v = r(), g = Math.max(0, 1 - Math.abs(d - .6) / .55), one = mix3(rgb(v < .5 ? '#121a52' : v < .8 ? '#19266c' : '#2a2370'), mix3(GAS(Math.min(1, d)), NIGHT, .30), Math.min(1, .95 * g * (.55 + .6 * r()))); back.put(x, y, d < 1.1 ? a + 1.5708 + .25 * (r() - .5) : a + 1.5708 + .6 * Math.sin(x / 80 / u) * (r() - .2), 0, u * (17 + 17 * r()), u * (5 + 4.6 * r()), 1, r() * 97, one, mix3(one, rgb('#141a52'), .30)); }
    for (let i = 0; i < 110; i++) { const x = r() * W, y = r() * H, z = u * (1.3 + 2.8 * r() ** 3), d = Math.hypot(x - cx, y - cy) / R; if (d < .85 && r() < .8) continue; back.put(x, y, 0, 0, z, z, .5 + .5 * r(), r() * 97, rgb(r() < .3 ? '#ffd9a0' : r() < .5 ? '#cfe0ff' : '#f4f1dc')); }
    P.bake(NIGHT, back);
    for (let i = 0, m = Math.round(11.5 * (R / u) ** 2 / 100); i < m; i++) gas.push([r() * 6.2832, r(), r(), r(), r()]); live = new Strokes(gas.length + 90); };
  const frame = dt => { t += dt; live.n = 0;
    /* each stroke is a piece of gas: it leaves the star, crosses the bright ring and goes out */
    for (const [a, q0, v1, v2, v3] of gas) { const q = (q0 + t * .016 * (1 + .25 * v1)) % 1, d = .10 + .90 * q ** .72, b = BRIGHT(d)[0] / 255 * (.62 + .55 * loop(a, 13, 20 + 6 * d)); if (v2 > .18 + 1.0 * b) continue; const p = place(a, d), out = smooth(.60, 1.02, d) * (.75 + .5 * loop(a, 11, 90)), sw = loop(a, 9, 140) > .5 ? 1 : -1, p2 = place(a + sw * .05 * (1 - out), d + .05 * out), one = mix3(NIGHT, GAS(Math.min(1, d + .07 * (v3 - .5))), Math.min(1, .25 + .95 * b)), two = mix3(NIGHT, GAS(Math.min(1, d + .14 * (v1 - .4))), Math.min(1, .15 + .85 * b));
      live.put(p[0], p[1], Math.atan2(p2[1] - p[1], p2[0] - p[0]) + .34 * (v3 - .5), sw * (1 - out) * .8 / (R * d), u * (10 + 14 * v3) * (.6 + .5 * d), u * (3.1 + 3 * v1), smooth(0, .06, q) * smooth(1, .94, q), 97 * v2, one, two); }
    /* what remains of the star */
    const beat = 1 + .06 * Math.sin(2.1 * t); for (let j = 0; j < 34; j++) { const a = j * 2.399 + .12 * t, q = Math.sqrt((j + .5) / 34), d = u * (7 + 15 * q) * beat; live.put(cx + d * Math.cos(a), cy + d * Math.sin(a), a + 1.5708, 1 / d, u * (8 + 4 * q), u * 3.2, 1 - .55 * q, j * 2.7, mix3(rgb('#dfeaff'), rgb('#5f86d8'), q), mix3(rgb('#a9c4ff'), rgb('#3a5cb8'), q)); }
    live.put(cx, cy, 0, 0, u * 14, u * 14, 1, 5, rgb('#ffffff'), rgb('#eaf2ff')); P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
