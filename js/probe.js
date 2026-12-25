/* The Galileo probe, 7 December 1995. It hangs under its parachute and the clouds go up past it: white ammonia, brown sulphur, grey water, then the dark.
   It calls once in a while, for fifty-eight minutes. There is no ground. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const R1 = new Float32Array(4096), rr = random(71); for (let i = 0; i < 4096; i++) R1[i] = rr();
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => R1[(a * 57 + b * 131) & 4095]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const ramp = list => { const l = list.map(([y, h]) => [y, rgb(h)]); return y => { if (y <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (y < l[i][0]) return mix3(l[i - 1][1], l[i][1], (y - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; }; };
const LIGHT = ramp([[0, '#3d479c'], [.10, '#8d83bf'], [.17, '#fbe3cf'], [.27, '#fff8e4'], [.36, '#fbdcab'], [.45, '#eba66b'], [.55, '#c97048'], [.64, '#9c6574'], [.72, '#8792c0'], [.80, '#4a4c86'], [.88, '#372a58'], [1, '#1b1436']]);
const DARK = ramp([[0, '#27307c'], [.10, '#544f9c'], [.17, '#a5749c'], [.27, '#cb9184'], [.36, '#b8704f'], [.45, '#8c4437'], [.55, '#652f38'], [.64, '#472d4c'], [.72, '#343c74'], [.80, '#2b2c5e'], [.88, '#20183f'], [1, '#0e0a22']]);
export const FALL = 19, MINUTES = 58, REST = 3.2;
export function probe(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, L, list = [], puffs = [], live, t = 2, back;
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, Math.sqrt(W * H) / 400); L = 5.4 * H; const r = random(5), n = Math.round(1.7 * W * (L + H) / (u * u * 24 * 7.4)); list = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 60) - 30, z = r() * (L + H), q = Math.min(1, z / L), a = vn(x / (120 * u) + 3, z / (44 * u)), b = vn(x / (44 * u) + 40, z / (24 * u) + 9), lit = smooth(.32, .80, .6 * a + .4 * b + .14 * (r() - .5)); list.push([x, z, 1.0 * (a - .5) + .8 * (b - .5) + .3 * (r() - .5), u * (15 + 17 * r()), u * (4.8 + 4.6 * r()), r() * 97, mix3(DARK(q), LIGHT(q), .12 + .72 * lit), mix3(DARK(q), LIGHT(q), .66 * lit), 1]); }
    /* then the clouds, one heap after another: lit from above on the left, dark below; the nearest pass at the sides */
    puffs = []; const many = Math.round(17 * (L + H) / H * Math.max(1, W / H)); for (let i = 0; i < many; i++) { const near = i / many, z = r() * (L + .7 * H), side = near > .72, k = Math.min(1, z / L), rx = u * (44 + 66 * r()) * (.75 + .8 * near), ry = rx * (.42 + .24 * r()), x = side ? (r() < .5 ? -.02 - .12 * r() : 1.02 + .12 * r()) * W : r() * W, m = Math.round(rx * ry / (u * u * 26)), part = [];
      for (let j = 0; j < m; j++) { const q = Math.sqrt(r()), an = r() * 6.2832, nx = q * Math.cos(an), ny = q * Math.sin(an); if (ny > .35 + .3 * r()) continue; const lump = .20 * Math.sin(3 * an + i) + .13 * Math.sin(7 * an + 2 * i), lit = smooth(-.42, .78, -.98 * ny - .45 * nx + lump * q + .22 * (r() - .5)); part.push([nx * rx * (1 + lump * .5), ny * ry * (1 + lump), Math.atan2(nx * ry, -ny * rx) + .25 * (r() - .5), u * (13 + 15 * r()), u * (5 + 4.5 * r()), r() * 97, mix3(DARK(k), LIGHT(k), .05 + .95 * lit), mix3(DARK(k), LIGHT(k), Math.max(0, lit - .28 * r()))]); }
      part.sort((a, b) => b[1] - a[1]); puffs.push({ x, z, near, part }); }
    live = new Strokes(9000); back = new Strokes(4); P.bake(rgb('#12102e'), back); };
  const frame = dt => { t += dt; live.n = 0; const T = t % (FALL + REST), q = Math.min(1, T / FALL), y0 = q * (L - H * .62), dim = smooth(0, .7, T) * (1 - smooth(FALL + 1.2, FALL + REST - .2, T)), N = rgb('#12102e');
    const ink = (x, y, dir, len, wid, sd, one, two, cover) => { if (y > -26 * u && y < H + 26 * u) live.put(x, y, dir, 0, len, wid, cover, sd, dim < .99 ? mix3(N, one, dim) : one, dim < .99 ? mix3(N, two, dim) : two); };
    /* the ground: broad bands of the colour of each depth, so that no hole is left between the finer strokes */
    for (let y = -30 * u; y < H + 40 * u; y += 20 * u) { const k = Math.min(1, (y + y0) / L); ink(W / 2, y, 0, W * 1.7, 52 * u, 7 + y / (20 * u), mix3(DARK(k), LIGHT(k), .42), mix3(DARK(k), LIGHT(k), .28), 1); }
    for (const [x, z, dir, len, wid, sd, one, two, c] of list) ink(x, z - y0, dir, len, wid, sd, one, two, c);
    const heap = p => { const speed = .86 + .42 * p.near, y = H * .3 + (p.z - y0 - H * .3) * speed, x = p.x + u * (4 + 8 * p.near) * Math.sin(.25 * t + p.z); if (y > -110 * u && y < H + 110 * u) for (const [dx, dy, dir, len, wid, sd, one, two] of p.part) ink(x + dx, y + dy, dir, len, wid, sd, one, two, 1); };
    for (const p of puffs) if (p.near <= .72) heap(p);
    /* the parachute and the probe */
    const on = dim * (1 - .55 * smooth(FALL - .5, FALL + 1.8, T)), cx = W * .5 + 7 * u * Math.sin(.42 * t), py = H * .30 + 3 * u * Math.sin(.9 * t), a = .10 * Math.sin(1.1 * t), ca = Math.cos(a), sa = Math.sin(a), at = (x, y) => [cx + u * (x * ca - y * sa), py + u * (x * sa + y * ca)], S = 1.18;
    const mark = (x, y, dir, bend, len, wid, c1, c2, sd, cover = 1) => { const p = at(x * S, y * S), k = on; live.put(p[0], p[1], dir + a, bend / (u * S), len * u * S, wid * u * S, cover, sd, mix3(N, rgb(c1), k), mix3(N, rgb(c2), k)); };
    if (on > .02) { for (let i = 0; i < 9; i++) { const f = (i - 4) / 4, x1 = 43 * f, y1 = -3 + 7 * (1 - f * f) * .5; const x2 = 3.2 * f, y2 = 92; mark((x1 + x2) / 2, (y1 + y2) / 2, Math.atan2(y2 - y1, x2 - x1), 0, Math.hypot(x2 - x1, y2 - y1) * 1.04, 1.5, '#fff3da', '#e9d3c4', i * 3.1, .8); }
      for (let i = 0; i < 26; i++) { const row = i % 3, f = ((i / 3 | 0) - 4) / 4, wide = [46, 40, 24][row], x = wide * f, y = [-6, -18, -29][row] + [10, 15, 10][row] * f * f, tilt = [.45, .75, .8][row] * f; mark(x, y, tilt, .004, [17, 16, 13][row], [11, 11, 9][row], (i / 3 | 0) % 2 ? '#ff7a4e' : '#fff6e2', (i / 3 | 0) % 2 ? '#e2553a' : '#f4d9b8', i * 5.7); }
      for (const [x, y, dir, len, wid, c1, c2, sd] of [[0, 101, 0, 24, 18, '#6b5a74', '#4d4264', 3], [-3, 97, .1, 17, 9, '#f1c98b', '#d8a065', 11], [2, 106, 0, 20, 8, '#8f7a86', '#5c4d6b', 23], [-5, 95, .1, 7, 3.6, '#fff8e4', '#ffe3ae', 37]]) mark(x, y, dir, 0, len, wid, c1, c2, sd);
      /* its calls to the orbiter, as long as it can */
      if (T < FALL) for (let k = 0; k < 3; k++) { const e = (t * .55 + k / 3) % 1, rad = 26 + 74 * e, f = Math.sin(Math.PI * Math.min(1, e * 1.25)) * .9; for (let j = -2; j <= 2; j++) { const an = -Math.PI / 2 + j * .20; mark(rad * Math.cos(an), -26 + rad * Math.sin(an), an + Math.PI / 2, 1 / rad, rad * .23, 3, '#fff3b8', '#ffd98a', j + 7 * k, f * (1 - .22 * Math.abs(j))); } } }
    for (const p of puffs) if (p.near > .72) heap(p);
    P.draw([live, true]); cv.dispatchEvent(new CustomEvent('minute', { detail: T < FALL ? Math.floor(q * MINUTES) : MINUTES })); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
