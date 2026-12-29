/* Four discs of stars, seen from above. The stars go round anticlockwise at the same speed at every radius, so the angular speed is 1 / r; r = 1 is the edge of the disc. */
import { painter, play, wash, Strokes, rgb, mix3, random } from './strokes.js?v=10ccf18c';
const C = Object.fromEntries(Object.entries({ night: '#0b1134', sky: '#121b52', sky2: '#1d2b76', haze: '#34358c', plum: '#4b3a86', dusk: '#6a5a9c', blue: '#2f62ac', teal: '#3f93ae', ice: '#b4dedf', mint: '#93cbbd', core: '#ffe2a8', gold: '#ffc968', sun: '#ff9a4c', coral: '#ff6f52', rose: '#e5918c', wine: '#7a3a6a', white: '#fff4d6' }).map(([k, v]) => [k, rgb(v)]));
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), turn = p => Math.atan2(Math.sin(p), Math.cos(p));
/* the night around the disc, its first coat and its heart; tint(q) is the colour of the disc at radius q */
const table = (P, W, H, seed, tint) => { const R = Math.min(W * .47, H * .47), u = Math.max(.8, Math.min(1.6, R / 190)), cx = W / 2, cy = H / 2, r = random(seed), n = Math.round(W * H / (110 * u * u)), back = new Strokes(n + 40), base = new Strokes(640);
  for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, c = mix3(C.night, C.sky2, .25 + .6 * r()); back.put(x, y, Math.atan2(y - cy, x - cx) + 1.5708 + .3 * (r() - .5), 0, u * (22 + 20 * r()), u * (6 + 5 * r()), 1, r() * 97, c, mix3(c, C.haze, .25)); }
  for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, z = u * (1.3 + 2.2 * r() ** 3); if (Math.hypot(x - cx, y - cy) > 1.06 * R) back.put(x, y, 0, 0, z, z, .5 + .5 * r(), r() * 97, C.white); }
  for (let i = 0; i < 620; i++) { const q = 1.01 * (1 - i / 620) ** .60, a = i * 2.39996, c = tint(q); base.put(cx + R * q * Math.cos(a), cy + R * q * Math.sin(a), a + 1.5708, 0, u * (30 + 12 * r()), u * (14 + 5 * r()), .95 * smooth((1.05 - q) / .24), r() * 97, c, mix3(c, C.sky2, .3)); }
  P.bake(C.night, wash(W, H, u, r, () => mix3(C.night, C.sky2, .35 + .4 * r())), back, base); return { R, u, cx, cy, r }; };
const heart = (L, T, size, t) => { for (let i = 0; i < 46; i++) { const q = size * Math.sqrt(1 - i / 46), a = i * 2.39996 - t * .5; L.put(T.cx + T.R * q * Math.cos(a), T.cy + T.R * q * Math.sin(a), a + 1.5708, 0, T.u * (6 + 60 * q), T.u * (5 + 14 * q), 1, i * 2.3, mix3(C.white, i % 3 ? C.gold : C.rose, Math.min(1, q / size * .9)), C.core); } L.put(T.cx, T.cy, 0, 0, T.R * size * .8, T.R * size * .8, 1, 3, C.white, C.core); };

/* 1. A row of stars. The distance 1 is 15 kpc and the speed 236 km/s, so a star at the distance of the Sun, 8.15 kpc, goes round in 212 million years. The clock runs from 0 to 1000 million years. */
export function winding(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; const MYR = 236 * 1.02271e-3 / 15, RUN = 15, HOLD = 3.2; let T, gas = [], row = [], live, t = 0, told = -1;
  const lay = (W, H) => { T = table(P, W, H, 61, q => mix3(mix3(C.sky, C.haze, .55 * (1 - q) + .12), C.plum, .4 * Math.exp(-q * 3))); const { R, u, r } = T, m = Math.min(1700, Math.round(R * R / (26 * u * u))); gas = Array.from({ length: m }, () => [.05 + .95 * Math.sqrt(r()), r() * 6.2832, r(), r(), r()]); row = Array.from({ length: 1500 }, (_, i) => [.055 + .945 * (i + r()) / 1500, i % 2, (r() - .5) * (r() < .3 ? .10 : .05), r(), r(), r()]).sort((a, b) => a[4] - b[4]); live = new Strokes(m + 1500 + 80); };
  const frame = dt => { t += dt; live.n = 0; const { R, u, cx, cy } = T, c = t % (RUN + HOLD), k = Math.max(0, c - 1.1) / (RUN - 1.1), age = 1000 * Math.min(1, k), s = age * MYR, on = smooth(c / .8) * (1 - smooth((c - RUN - HOLD + .7) / .65));
    for (const [q, a0, v1, v2, v3] of gas) { const a = a0 - s / q, c0 = v1 < .05 ? C.ice : mix3(v1 < .5 ? C.sky2 : C.haze, C.dusk, .5 * v2 * (1.1 - q)); live.put(cx + R * q * Math.cos(a), cy + R * q * Math.sin(a), a + 1.5708, 0, u * (v1 < .05 ? 4 : 8 + 9 * v3), u * (v1 < .05 ? 3.4 : 3 + 2.4 * v2), .92, 97 * v1, c0, mix3(c0, C.sky, .3)); }
    for (const [q, side, off, v1, v2, v3] of row) { const a = side * Math.PI - .9 - s / q, stretch = Math.hypot(1, s / q), dir = a + Math.atan2(s / q, 1), d = off / stretch ** .8, X = cx + R * (q * Math.cos(a) - d * Math.sin(dir)), Y = cy + R * (q * Math.sin(a) + d * Math.cos(dir)), thin = Math.max(.42, 1 / stretch ** .35), c0 = mix3(v1 < .55 ? C.gold : C.core, v1 < .18 ? C.sun : C.white, .5 * v2); live.put(X, Y, dir, 0, u * Math.min(22, 8 + 3 * stretch), u * (4.2 + 2.4 * v3) * thin, on * (.7 + .3 * v2), 97 * v1, mix3(c0, C.dusk, .28 * (1 - thin)), mix3(c0, C.white, .4)); }
    heart(live, T, .050, t); { const q = 8.15 / 15, a = Math.PI - .9 - s / q, x = cx + R * q * Math.cos(a), y = cy + R * q * Math.sin(a); live.put(x, y, 0, 0, u * 17, u * 17, .9 * on, 7, C.night, C.night); live.put(x, y, 0, 0, u * 12, u * 12, on, 3, C.coral, mix3(C.coral, C.sun, .4)); }
    P.draw([live, true]); const now = Math.round(age / 10) * 10; if (now !== told) { told = now; cv.dispatchEvent(new CustomEvent('myr', { detail: now })); } };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}

/* 2. A density wave, after Kalnajs (1973). In the frame of the pattern the stars follow closed ovals, each one turned a little from the next; the ovals crowd along two arms. The stars go through the arms and the pattern stays. */
export function ovals(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; const E = .115, X = 3.05, NO = 25, WP = .062, V = .16; let T, S = [], live, t = 0;
  const lay = (W, H) => { T = table(P, W, H, 62, q => mix3(mix3(C.sky, C.plum, .55), C.wine, .45 * Math.exp(-q * 2.2))); const { r } = T; S = []; for (let j = 0; j < NO; j++) { const a = .085 + .84 * (j / (NO - 1)) ** .92, n = Math.round(13 + 108 * a); for (let i = 0; i < n; i++) S.push([a, (i + .35 * r()) / n * 6.2832, r(), r(), r()]); } live = new Strokes(S.length + 90 + 7 * 9); };
  const orbit = (a, th, c) => { const axis = X * Math.log(a / .3) - .4, z = 2 * (th - axis), e = E * smooth(a * 6), q = a * (1 + e * Math.cos(z)), dq = -2 * a * e * Math.sin(z), gap = 1 + e * Math.cos(z) + 2 * e * X * Math.sin(z), f = th - WP * t; return [q * Math.cos(f), -q * Math.sin(f), Math.atan2(-(dq * Math.sin(f) + q * Math.cos(f)), dq * Math.cos(f) - q * Math.sin(f)), 1 / Math.max(.22, gap)]; };
  const frame = dt => { t += dt; live.n = 0; const { R, u, cx, cy } = T;
    for (const [a, th0, v1, v2, v3] of S) { const th = th0 + (V / a - .02) * t, [x, y, d, near] = orbit(a, th), g = smooth((near - .85) / 1.5), out = smooth((.97 - a) / .12); let c = mix3(mix3(C.haze, C.dusk, .5 * v2), C.teal, .25 * v1); c = mix3(c, mix3(C.mint, C.ice, v2), g); live.put(cx + R * x, cy + R * y, d, 0, u * (12 + 6 * v3 + 4 * g), u * (3.2 + 1.6 * v1 + 1.2 * g), .55 + .45 * Math.max(g, .4 + .6 * out), 97 * v1, c, mix3(c, C.white, .15 + .4 * g)); }
    /* a few stars to follow */
    for (let k = 0; k < 5; k++) { const a = [.30, .43, .56, .69, .82][k], th = k * 2.4 + 1 + (V / a - .02) * t; for (let i = 8; i >= 0; i--) { const [x, y, d] = orbit(a, th - i * .034 / a ** .6); if (i) live.put(cx + R * x, cy + R * y, d, 0, u * 11, u * (5.4 - .45 * i), .85 * (1 - i / 9), i * 5.3 + k, C.sun, C.rose); else live.put(cx + R * x, cy + R * y, 0, 0, u * 12.5, u * 12.5, 1, k, C.coral, mix3(C.coral, C.sun, .45)); } }
    heart(live, T, .052, t); P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}

/* 3. Swing amplification. A faint wave whose arms lean forwards is turned round by the rotation; as it swings, the gravity of the stars makes it stronger, and then it fades.
   GAIN is the response of a stellar disc with a flat rotation curve, Q = 1.2, two arms with X = 2 (Julian and Toomre 1966), against the angular speed times the time from the moment when the arm is radial, from -3.2 to 14.8 in steps of 0.4. */
const GAIN = [0, .021, .031, .035, .039, .044, .048, .054, .064, .082, .114, .166, .237, .328, .439, .572, .721, .858, .958, 1, .967, .854, .666, .422, .148, -.125, -.352, -.476, -.499, -.441, -.323, -.178, -.038, .075, .149, .182, .178, .139, .08, .023, -.02, -.045, -.054, -.049, -.037, -.022];
const gain = s => { if (s < -3.2) return .03; const x = Math.min(44.99, (s + 3.2) / .4), i = Math.floor(x); return GAIN[i] + (GAIN[i + 1] - GAIN[i]) * (x - i); };
export function swing(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; const RUN = 14.5; let T, S = [], live, t = 2;
  const lay = (W, H) => { T = table(P, W, H, 63, q => mix3(mix3(C.sky, C.wine, .42), C.plum, .4 * q)); const { R, u, r } = T, m = Math.min(3300, Math.round(2.6 * R * R / (34 * u * u))); S = Array.from({ length: m }, () => [.10 + .90 * r() ** .62, r() * 6.2832, r(), r(), r()]); live = new Strokes(m + 90); };
  const frame = dt => { t += dt; live.n = 0; const { R, u, cx, cy } = T, c = t % RUN, s = -1.25 + 4.05 * c / RUN, on = smooth(c / 1.2) * (1 - smooth((c - RUN + 1.1) / 1));
    for (const [q0, p0, v1, v2, v3] of S) { const w = s / q0, g = gain(w) * on, e = Math.sign(g) * Math.abs(g) ** .45, z = 2 * p0, q = q0, a = -(p0 - .30 * e * Math.sin(z) / 2 + .5) - w + .12 * s, k = e * Math.cos(z), side = -Math.atan2(w, 1); let col = mix3(mix3(C.haze, C.wine, .35 + .4 * v1), C.dusk, .4 * v2); col = k > 0 ? mix3(col, mix3(v1 < .5 ? C.coral : C.gold, C.core, .35 * v2), smooth(k * 1.25)) : mix3(col, C.sky, .55 * smooth(-k * 1.1)); const dir = a + 1.5708, arm = a - side, mix = smooth(Math.max(0, k) * 1.6), A = Math.cos(dir) * (1 - mix) + Math.cos(arm) * mix * (Math.cos(arm - dir) < 0 ? -1 : 1), B = Math.sin(dir) * (1 - mix) + Math.sin(arm) * mix * (Math.cos(arm - dir) < 0 ? -1 : 1); live.put(cx + R * q * Math.cos(a), cy + R * q * Math.sin(a), Math.atan2(B, A), 0, u * (11 + 9 * v3), u * (3.6 + 2.6 * v2), Math.min(1, smooth((1.02 - q) / .22) + .25 * v2), 97 * v1, col, mix3(col, C.white, .12 + .25 * Math.max(0, k))); }
    heart(live, T, .055, t); P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}

/* 4. Recurrent spirals, after Sellwood and Carlberg. A spiral grows from a groove, where it turns with the stars, and fades; the stars that it has scattered at its Lindblad resonance leave another groove, from which the next one grows.
   Corotation at .375 with two arms, resonance at 1.707 x .375 = .64; then corotation at .64 with three arms, resonance at .529 x .64 = .34, drawn at .375 so that the cycle closes. The grooves are drawn much deeper than they are. */
export function grooves(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; const HALF = 10, RC = [.375, .64], M = [2, 3], V = .17; let T, S = [], live, t = 1.2;
  const lay = (W, H) => { T = table(P, W, H, 64, q => mix3(mix3(C.sky, C.blue, .5 - .25 * q), C.haze, .3)); const { R, u, r } = T, m = Math.min(3500, Math.round(2.9 * R * R / (34 * u * u))); S = Array.from({ length: m }, () => [.10 + .90 * r() ** .60, r() * 6.2832, r(), r(), r()]); live = new Strokes(m + 90 + 2 * 130); };
  const frame = dt => { t += dt; live.n = 0; const { R, u, cx, cy } = T, c = t % (2 * HALF), now = [0, 1].map(k => ((c - k * HALF) % (2 * HALF) + 2 * HALF) % (2 * HALF));
    /* the spiral from groove k lives from 0 to 10; the groove is dug from 16.5 to 19.5 of the cycle before, and fills up from 5 to 9 */
    const amp = now.map(x => smooth((x - .6) / 4) * (1 - smooth((x - 6.3) / 3.4))), dug = now.map(x => x > 12 ? smooth((x - 16) / 3) : 1 - smooth((x - 4.2) / 3.6));
    for (const [q, a0, v1, v2, v3] of S) { const a = a0 - V * t / q; let k = 0; for (let i = 0; i < 2; i++) { const l = Math.log(q / RC[i]), inn = Math.log(1 - 1.4142 / M[i]), out = Math.log(1 + 1.4142 / M[i]), w = l < 0 ? l / inn : l / out; if (w > 1.25) continue; k += amp[i] * (1 - smooth((w - .45) / .8)) * Math.cos(M[i] * (-a - V * t / RC[i]) + M[i] * 2.5 * l + i); }
      let hole = 0; for (let i = 0; i < 2; i++) hole += dug[i] * (1 - .35 * amp[i]) * Math.exp(-(((q - RC[i]) / .024) ** 2)); hole = Math.min(1, hole);
      let col = mix3(mix3(C.sky2, C.blue, .35 + .35 * v1), C.teal, .35 * v2); col = k > 0 ? mix3(col, mix3(v1 < .4 ? C.gold : C.ice, C.core, .5 * v2), smooth(k * 1.2)) : mix3(col, C.sky, .5 * smooth(-k)); col = mix3(col, C.night, .92 * hole); live.put(cx + R * q * Math.cos(a), cy + R * q * Math.sin(a), a + 1.5708 - .32 * smooth(k * 1.3), 0, u * (11 + 9 * v3), u * (3.6 + 2.6 * v2), Math.min(1, smooth((1.02 - q) / .22) + .25 * v2), 97 * v1, col, mix3(col, C.white, (.12 + .25 * Math.max(0, k)) * (1 - hole))); }
    for (let i = 0; i < 2; i++) if (dug[i] > .02) for (let j = 0; j < 130; j++) { const a = j / 130 * 6.2832 - V * t / RC[i], q = RC[i] + .015 * Math.sin(j * 7.3); live.put(cx + R * q * Math.cos(a), cy + R * q * Math.sin(a), a + 1.5708, 0, u * 19, u * 5.8, .62 * dug[i] * (1 - .55 * amp[i]), j * 1.3, C.night, C.sky); }
    heart(live, T, .055, t); P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set: x => { t = x; } };
}
