/* A spiral galaxy, seen in the frame of its arms. The stars turn at the same speed at every radius, so they overtake the arms; each lights up as it passes through one. */
import { painter, play, wash, Strokes, rgb, mix3, random } from './strokes.js?v=10ccf18c';
const C = Object.fromEntries(Object.entries({ night: '#0a1030', sky: '#111a4e', sky2: '#1c2a72', haze: '#33348a', plum: '#4b3a86', dusk: '#6a5a9c', old: '#d9a873', core: '#ffe2a8', white: '#fff6de', blue: '#4a86d0', ice: '#b9e0f0', pink: '#ff8f9a', coral: '#ff7a5c', dust: '#23173c' }).map(([k, v]) => [k, rgb(v)]));
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), COT = 1 / Math.tan(.35), V = .13, WP = V / 1.05, A0 = -.62 - COT * Math.log(1.10 / .3);
export function whirl(cv, { keep = false } = {}) {
  const P = painter(cv, { keep }); if (!P) return null; let W, H, u, R, cx, cy, S = [], live, t = 0, tilt = -.5, squash = .86;
  const place = (r, a) => { const x = r * Math.cos(a), y = r * Math.sin(a) * squash; return [cx + R * (x * Math.cos(tilt) - y * Math.sin(tilt)), cy + R * (x * Math.sin(tilt) + y * Math.cos(tilt))]; };
  const heading = (a, turn) => { const x = -Math.sin(a + turn), y = Math.cos(a + turn) * squash; return Math.atan2(x * Math.sin(tilt) + y * Math.cos(tilt), x * Math.cos(tilt) - y * Math.sin(tilt)); };
  /* the phase of a star in the arms: 0 on the crest, negative before it. Rotation is anticlockwise, the arms trail. */
  const phase = (r, a) => { const p = 2 * (-a + COT * Math.log(r / .3) + A0) + .22 * Math.sin(17 * Math.log(r) + 3 * a); return Math.atan2(Math.sin(p), Math.cos(p)); }, speed = r => V / Math.hypot(r, .10) - WP;
  const lay = (w, h) => { W = w; H = h; const wide = W > 700; R = wide ? Math.min(H * .49, W * .30) : Math.min(W * .50, H * .46); u = Math.max(.8, Math.min(1.7, R / 200)); cx = W * .5; cy = H * .5; const r = random(51);
    const flow = (x, y) => Math.atan2(x - cx, cy - y);
    const ground = (x, y) => { const d = Math.hypot(x - cx, (y - cy) * 1.1) / R; return mix3(mix3(C.night, C.sky, .55 + .3 * Math.sin(x / W * 4 + y / H * 3)), C.plum, Math.min(.75, .95 * Math.exp(-Math.max(0, d - .45) * 3.2))); };
    const n = Math.round(1.1 * W * H / (62 * u * u)), back = new Strokes(n + 260); for (let i = 0; i < n; i++) { const x = r() * (W + 40) - 20, y = r() * (H + 20) - 10, v = r(), c = mix3(ground(x, y), v < .5 ? C.sky2 : v < .8 ? C.haze : C.night, .15 + .4 * r()); back.put(x, y, flow(x, y) + .2 * (r() - .5), 0, u * (18 + 18 * r()), u * (4.6 + 4 * r()), 1, r() * 97, c, mix3(c, C.haze, .3)); }
    const glow = new Strokes(700); for (let i = 0; i < 620; i++) { const q = 1.02 * (1 - i / 620) ** .62, a = i * 2.39996, [x, y] = place(q, a), c = mix3(mix3(C.sky2, C.dusk, .55 * (1 - .5 * q)), C.old, Math.min(1, 1.3 * Math.exp(-q * 5))); glow.put(x, y, heading(a, 0), 0, u * (30 + 14 * r()), u * (14 + 5 * r()), .9 * smooth((1.04 - q) / .22), r() * 97, c, mix3(c, C.plum, .35)); }
    for (let i = 0; i < 46 * Math.max(1, W / 700); i++) { const x = r() * W, y = r() * H; if (Math.hypot(x - cx, y - cy) < 1.12 * R) continue; const z = u * (1.4 + 3 * r() ** 4); back.put(x, y, 0, 0, z, z, .6 + .4 * r(), r() * 97, r() < .3 ? C.core : C.white); }
    P.bake(C.night, wash(W, H, u, r, ground), back, glow);
    const m = Math.min(3900, Math.round(3.1 * R * R / (30 * u * u) * squash)); S = Array.from({ length: m }, () => { const q = .035 + .99 * r() ** .70; return [q, r() * 6.2832, r(), r(), r(), r()]; }).sort((a, b) => b[0] - a[0]); live = new Strokes(m + 10); };
  const frame = dt => { t += dt; live.n = 0;
    for (const [q, a0, v1, v2, v3, v4] of S) { const a = a0 - speed(q) * t, p = phase(q, a), dusty = Math.exp(-(((p + .74) / .30) ** 2)), beads = .80 + .32 * Math.sin(21 * Math.log(q) + 2.6 * Math.sin(a)), crest = (p > -.40 ? Math.exp(-((p / (p < 0 ? .30 : .95)) ** 2)) : 0) * beads, near = Math.exp(-(((p - .3) / 1.25) ** 2)), out = smooth((1.05 - q) / .35), arm = smooth((q - .10) / .16) * (.35 + .65 * out), old = Math.exp(-q * 4.6), side = 1 - .25 * smooth((q - .85) / .2);
      let c = mix3(mix3(C.sky2, C.dusk, .55 * side * (1 - q * .55) + .3 * v2), C.old, Math.min(1, old * 1.5)); c = mix3(c, C.blue, .42 * near * arm); c = mix3(c, C.core, smooth((.20 - q) / .15)); let c2 = mix3(c, C.haze, .4);
      if (dusty > .35 && arm > .1) { c = mix3(c, C.dust, .8 * dusty * arm); c2 = mix3(c, C.plum, .3); }
      let len = 11 + 9 * v3, wid = 3.5 + 2.6 * v4; if (crest * arm > .12) { const g = Math.min(1, crest * arm * 1.35); c = mix3(c, mix3(C.blue, C.ice, .25 + .75 * v2), g * (.55 + .45 * v3)); c2 = mix3(c, C.white, .55 * g); if (v1 < .11 && p > -.25 && p < .5 && q > .2) { c = mix3(C.pink, C.coral, v2 * .8); c2 = C.white; len = 7.5; wid = 6.2; } else if (v1 > .9 && g > .4) { c = C.white; c2 = C.ice; len = 6; wid = 5; } }
      if (q > .84 && crest * arm < .15 && v4 > 1.02 - (q - .84) * 5) continue; const [x, y] = place(q, a), turn = -(.10 + .16 * crest) * smooth(q * 5); live.put(x, y, heading(a, turn), 0, u * len * (.55 + .45 * Math.min(1, q * 4)), u * wid * (.8 + .2 * Math.min(1, q * 4)), 1, 97 * v1, c, c2); }
    for (let i = 0; i < 5; i++) live.put(cx, cy, i * 1.26, 0, R * (.15 - .014 * i), R * (.135 - .012 * i), .75, 5 + 17 * i, mix3(C.core, C.white, .4 + .15 * i), C.core);
    P.draw([live, true]); };
  play(cv, P, lay, frame); return { frame, set(T) { t = T; } };
}
