/* Jupiter opened. Under the clouds, the metal: its currents run round the axis, and the magnetic field they make goes out through the clouds.
   Every stroke of the sky lies along this field, that of a magnet tilted by ten degrees. */
import { painter, play, Strokes, rgb, mix3, random } from './strokes.js?v=ea9d78ae';
import { BAND, wind } from './jupiter.js?v=6468acf2';
const RAD = Math.PI / 180, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const NIGHT = rgb('#101a4c'), DEEP = rgb('#0b1136'), LINE = ['#eef0ff', '#b9c8ff', '#8ea6f2', '#7a7be0', '#5f58b8'].map(rgb), GOLD = ['#fff3cf', '#ffd98a', '#ffb557', '#ff8a52', '#d9603f'].map(rgb), PINK = rgb('#ff9ecb'), VIOLET = rgb('#a57bff');
const TILT = 8 * RAD, MAG = 18 * RAD, METAL = .84, SHELLS = [1.35, 1.75, 2.3, 3.1, 4.3, 6.2];
export function field(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, cx, cy, R, back, live, bands = [], rings = [], lines = [], t = 0;
  const cT = Math.cos(TILT), sT = Math.sin(TILT), cB = Math.cos(-14 * RAD), sB = Math.sin(-14 * RAD);
  /* a point of the ball: latitude, longitude, distance; place, depth and direction of the wind */
  const at = (q, l, d) => { const sq = Math.sin(q), cq = Math.cos(q), sl = Math.sin(l), cl = Math.cos(l), x = cq * sl, z0 = cq * cl, y = sq * cB - z0 * sB, z = sq * sB + z0 * cB, dx = cq * cl, dy = cq * sl * sB; return [cx + R * d * (cT * x + sT * y), cy + R * d * (sT * x - cT * y), z, Math.atan2(sT * dx - cT * dy, cT * dx + sT * dy), Math.max(.35, Math.hypot(dx, dy)), x, y]; };
  const open = (q, l) => l > -4 * RAD && l < 172 * RAD && Math.abs(q) < 74 * RAD;
  /* the window seen on the screen: latitude and longitude of the point of the outer ball under a place */
  const under = (X, Y) => { const a = (X - cx) / R, b = (Y - cy) / R, x = cT * a + sT * b, y = sT * a - cT * b, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return [Math.asin(Math.max(-1, Math.min(1, y * cB + z * sB))), Math.atan2(x, z * cB - y * sB), Math.hypot(a, b)]; };
  const lit = (x, y, z) => .20 + .80 * smooth(-.25, .85, -.55 * x + .38 * y + .72 * z);
  const lay = (w, h) => { W = w; H = h; u = Math.min(1.5, Math.sqrt(W * H) / 425); R = Math.min(W, H) * .285; cx = W * .5; cy = H * .5; const r = random(44), n = Math.round(3.6 * W * H / (u * u * 24 * 7)); back = new Strokes(n + 60); bands = []; rings = []; lines = [];
    const dir = (x, y) => { const a = (x - cx) / R, b = -(y - cy) / R, d2 = a * a + b * b, m = [Math.sin(MAG), Math.cos(MAG)], k = 3 * (a * m[0] + b * m[1]) / d2, bx = k * a - m[0], by = k * b - m[1]; return Math.atan2(-by, bx); };
    for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, v = r(), d = Math.hypot(x - cx, y - cy) / R, g = Math.exp(-(d - 1) * 1.1), one = mix3(rgb(v < .5 ? '#141d5a' : v < .8 ? '#1b2a74' : '#2a2c80'), rgb('#3f3f9c'), Math.min(.8, .75 * g * (.4 + r()))); if (d > .97) back.put(x, y, dir(x, y) + .12 * (r() - .5), 0, u * (17 + 18 * r()), u * (4.6 + 4.4 * r()), 1, r() * 97, one, mix3(one, DEEP, .35)); }
    for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, z = u * (1.3 + 2.4 * r() ** 3); if (Math.hypot(x - cx, y - cy) > 1.1 * R) back.put(x, y, 0, 0, z, z, .5 + .5 * r(), r() * 97, rgb(r() < .3 ? '#ffd9a0' : '#f4f1dc')); }
    /* the ball, painted once under the strokes that move: clouds on the left, the cut and the metal on the right */
    const ball = new Strokes(2600); for (let i = 0; i < ball.max; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * .985, x = cx + R * d * Math.cos(a), y = cy + R * d * Math.sin(a), [q, l] = under(x, y), X = cT * d * Math.cos(a) + sT * d * Math.sin(a), Y = sT * d * Math.cos(a) - cT * d * Math.sin(a), g = lit(X, Y, Math.sqrt(1 - d * d)), v = r(), inside = open(q, l); let one, two; if (!inside) { one = mix3(rgb('#1a1a52'), mix3(BAND(q / RAD + 5 * (v - .5)), rgb('#5a3f7a'), .22), g); two = mix3(rgb('#1a1a52'), BAND(q / RAD + 8 * (r() - .5)), .85 * g); } else if (d > METAL * .99) { one = rgb(v < .5 ? '#5b2f4a' : '#7a4048'); two = rgb('#3a2150'); } else { one = mix3(rgb('#8a3f48'), rgb('#f0984e'), g * (.6 + .4 * v)); two = mix3(rgb('#6a3050'), rgb('#d9703f'), g); }
      ball.put(x, y, inside && d > METAL ? a + 1.5708 : TILT + .1 * (r() - .5), 0, u * (12 + 10 * r()), u * (5 + 3 * r()), 1, r() * 97, one, two); }
    P.bake(NIGHT, back, ball);
    const k = (R / u) ** 2 / 62; for (let i = 0; i < 21 * k; i++) { const q = Math.asin(2 * r() - 1), d = q / RAD; bands.push([q, r() * 6.2832, .035 + .05 * wind(d), r(), r(), r(), BAND(d + 4 * (r() - .5)), BAND(d + 8 * (r() - .5))]); }
    /* the currents in the metal, as rings round the axis: quickest and brightest near the equator */
    for (let i = 0; i < 17 * k; i++) { const q = Math.asin(2 * r() - 1); rings.push([q, r() * 6.2832, r(), r(), r()]); }
    /* the field lines: both sides, several shells */
    SHELLS.forEach((L, s) => { const th0 = Math.asin(Math.sqrt(METAL * .98 / L)); for (const side of [-1, 1]) { const m = Math.round(R / u * (L ** .8) * .78); for (let i = 0; i < m; i++) lines.push([L * (1 + .035 * (r() - .5)), side, th0, r(), r(), r(), s]); } });
    live = new Strokes(bands.length + rings.length + lines.length + 500); };
  const frame = dt => { t += dt; live.n = 0; const sM = Math.sin(MAG), cM = Math.cos(MAG);
    const line = front => { for (const [L, side, th0, a0, v1, v2, s] of lines) { const f = (a0 + t * .030 / Math.sqrt(L)) % 1, th = th0 + (Math.PI - 2 * th0) * f, d = L * Math.sin(th) ** 2, pt = a => { const e = L * Math.sin(a) ** 2, x = side * e * Math.sin(a), y = e * Math.cos(a); return [cx + R * (x * cM + y * sM), cy - R * (-x * sM + y * cM)]; }, p = pt(th), p2 = pt(th + .03); if (p[0] < -30 || p[0] > W + 30 || p[1] < -30 || p[1] > H + 30) continue; const near = Math.exp(-(d - 1) * .55), ends = smooth(0, .04, f) * smooth(1, .96, f), c = Math.min(3.99, 4 * (1 - near) * .9 + .9 * v1), i = c | 0; live.put(p[0], p[1], Math.atan2(p2[1] - p[1], p2[0] - p[0]), 0, u * (10 + 9 * v2), u * (2 + 2.4 * near + 1.3 * v1), ends * (.55 + .45 * near), 97 * v2, mix3(LINE[i], LINE[i + 1], c - i), LINE[Math.min(4, i + 1)]); } };
    line();
    /* the metal ball seen through the opening, then the edge of the opening, then the clouds outside it */
    for (const [q, l0, v1, v2, v3] of rings) { const l = ((l0 + t * (.30 + .34 * Math.cos(q) ** 2)) % 6.2832 + 9.4248) % 6.2832 - 3.1416, p = at(q, l, METAL); if (p[2] < .05) continue; const [uq, ul] = under(p[0], p[1]); if (!open(uq, ul)) continue; const g = lit(p[5], p[6], p[2]), c = Math.min(3.99, 4.2 * (1 - g) + 1.1 * v1), i = c | 0; live.put(p[0], p[1], p[3] + .10 * (v2 - .5), 0, u * (10 + 11 * v2) * p[4], u * (2.8 + 2.4 * v3), 1, 97 * v3, mix3(GOLD[i], GOLD[i + 1], c - i), GOLD[Math.min(4, i + 1)]); }
    for (const [q, l0, w, v1, v2, v3, c1, c2] of bands) { const l = ((l0 + t * w) % 6.2832 + 9.4248) % 6.2832 - 3.1416, p = at(q, l, 1); if (p[2] < .02 || open(q, l)) continue; const g = lit(p[5], p[6], p[2]), sh = c => mix3(rgb('#1a1a52'), c, g); live.put(p[0], p[1], p[3] + .12 * (v2 - .5), 0, u * (9 + 9 * v1) * p[4], u * (3 + 2.4 * v3), 1, 97 * v3, sh(c1), sh(c2)); }
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
