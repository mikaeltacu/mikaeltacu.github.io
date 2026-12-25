/* White dwarfs in the order of their age. They are born at the top, white; they sink as time passes, and cool. Nothing burns in them.
   The first of the galaxy have gone the furthest down, and below them there is nobody. x is free, y is the time since the birth. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ramp = list => { const l = list.map(([y, h]) => [y, rgb(h)]); return y => { if (y <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (y < l[i][0]) return mix3(l[i - 1][1], l[i][1], (y - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; }; };
/* age in billions of years; the colours are those of the temperature, made stronger */
export const HEART = ramp([[0, '#ffffff'], [.5, '#f4f8ff'], [1.3, '#fffbe6'], [2.6, '#ffedb0'], [4.4, '#ffce74'], [6.2, '#ffa64e'], [8, '#f57a3c'], [10, '#dc5236']]), GLOW = ramp([[0, '#a9c8ff'], [.5, '#a5c3ff'], [1.3, '#e8dfc0'], [2.6, '#f6c878'], [4.4, '#f09c4c'], [6.2, '#d86c3c'], [8, '#b04a3a'], [10, '#83303c']]), RIM = ramp([[0, '#4b70cc'], [.5, '#4a68c0'], [1.3, '#8a80a6'], [2.6, '#b0805c'], [4.4, '#a45848'], [6.2, '#823c48'], [8, '#5f2c4a'], [10, '#46244c']]);
export const TOP = .075, STEP = .0755, LAST = 10.3;                             // place of the birth, and of a billion years, in heights of the picture
export function queue(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, back, live, stars = [], t = 7; const NIGHT = rgb('#101845'), RUN = 9, HOLD = 7;
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, Math.sqrt(W * H) / 440); const r = random(26), n = Math.round(3.5 * W * H / (u * u * 24 * 7)); back = new Strokes(n + 90); stars = [];
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, v = r(), e = y / H, one = mix3(rgb(v < .5 ? '#162064' : v < .8 ? '#1e2d7c' : '#2a2c80'), rgb(v < .6 ? '#0c1138' : '#17133f'), smooth(.15, .95, e)); back.put(x, y, 1.35 + .5 * Math.sin(x / (75 * u) + 1.5 * e) + .3 * (r() - .5), 0, u * (17 + 18 * r()), u * (4.8 + 4.6 * r()), 1, r() * 97, one, mix3(one, rgb('#0a0e30'), .35)); }
    P.bake(NIGHT, back);
    /* born one after another, as far from each other as the picture allows */
    const px = []; for (let i = 0; i < 46; i++) { const birth = LAST * (i + .15 + .7 * r()) / 46; let best = 0, far = -1; for (let k = 0; k < 24; k++) { const x = W * (.30 + .63 * r()); let m = 1e9; for (const [x2, b2] of px) m = Math.min(m, Math.hypot(x - x2, (birth - b2) * STEP * H)); if (m > far) { far = m; best = x; } } px.push([best, birth]); }
    for (const [x, birth] of px) { const s = .82 + .36 * r(), rays = []; for (let j = 0, m = 34; j < m; j++) rays.push([r() * 6.2832, Math.sqrt((j + .3) / m), r(), r()]); stars.push({ x, birth, s, rays, p: r() * 6.28, turn: r() < .5 ? -1 : 1 }); }
    stars.sort((a, b) => a.birth - b.birth); live = new Strokes(stars.length * 40 + 120); };
  const frame = dt => { t += dt; live.n = 0; const T = t % (RUN + HOLD), now = LAST * Math.min(1, T / RUN), end = 1 - smooth(RUN + HOLD - .8, RUN + HOLD - .05, T);
    for (const s of stars) { const age = now - s.birth; if (age < 0) continue; const y = H * (TOP + STEP * age), x = s.x + 2.5 * u * Math.sin(.6 * t + s.p), born = smooth(0, .12, age), hot = Math.exp(-age / 2.6), big = u * s.s * (11.5 + 5.5 * hot + 9 * Math.exp(-((age / .16) ** 2))) * born, k = end;
      const c0 = HEART(age), c1 = GLOW(age), c2 = RIM(age);
      for (const [a0, q, v1, v2] of s.rays) { const reach = big * (.75 + (1.15 + .55 * hot) * q), a = a0 + s.turn * .16 * t * (1.3 - q), c = q < .5 ? mix3(c1, c2, 1.2 * q) : mix3(c2, NIGHT, .9 * (q - .5) + .15 * v1); live.put(x + reach * Math.cos(a), y + reach * Math.sin(a), a + 1.5708, 1 / Math.max(4, reach), Math.max(4 * u, reach * (.50 + .30 * v1)), u * (2.5 + 1.7 * v2) * (.7 + .3 * born), (1 - .55 * q) * k, 97 * v1, c, mix3(c, c2, .5)); }
      live.put(x, y, 0, 0, big * 1.22, big * 1.18, k, 3 + s.p, c0, mix3(c0, c1, .45)); live.put(x - big * .12, y - big * .14, 0, 0, big * .6, big * .56, .9 * k, 9 + s.p, mix3(c0, rgb('#ffffff'), .35), c0); }
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
