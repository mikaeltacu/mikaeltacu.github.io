/* What moves in the paintings. Each model fills, for every stroke: position, direction, curvature, light, share painted. */
const TAU = 2 * Math.PI, rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* Electrons in a wave of constant amplitude, x'' = -sin x. The light is the velocity at time 0, which each electron keeps. */
export function wave(n, cells) {
  const r = rng(8), X0 = new Float64Array(n), V0 = new Float64Array(n), W = cells * TAU, o = new Float32Array(6 * n); for (let i = 0; i < n; i++) { X0[i] = (r() - .5) * W; V0[i] = (r() - .5) * 7.6; }
  let x = X0.slice(), v = V0.slice(), T = 0; const h = .04;
  const run = d => { for (let i = 0; i < n; i++) { let p = v[i] - .5 * d * Math.sin(x[i]), q = x[i] + d * p; v[i] = p - .5 * d * Math.sin(q); x[i] = q > W / 2 ? q - W : q < -W / 2 ? q + W : q; } };
  return { n, at(t) {
    if (t < T) { x = X0.slice(); v = V0.slice(); T = 0; } while (T + h <= t) { run(h); T += h; } const d = t - T;
    for (let i = 0; i < n; i++) { const a = -Math.sin(x[i]), u = v[i] + d * a, X = x[i] + d * v[i], s2 = u * u + a * a + .02, s = Math.sqrt(s2), k = 6 * i; o[k] = X; o[k + 1] = u; o[k + 2] = Math.atan2(a, u); /* curvature of the orbit: (u' x F) / |F|^3 */ o[k + 3] = (u * (-Math.cos(X) * u) - a * a) / (s2 * s); o[k + 4] = Math.max(0, Math.min(1, .5 + V0[i] / 4.6)); o[k + 5] = Math.min(1, .35 + s * .9); }
    return o; } };
}

/* Ions of a dense liquid in two dimensions: molecular dynamics with a screened repulsion. Strokes drift along the lines of
   equal potential around them, live a few seconds, and are painted again elsewhere. */
export function ions(n, W, H) {
  const r = rng(5), M = Math.round(W * H * 1.02), X = new Float64Array(2 * M), V = new Float64Array(2 * M), F = new Float64Array(2 * M), g = Math.ceil(Math.sqrt(M * W / H)), gy = Math.ceil(M / g), G = 170, K = 1.7, h = .008;
  const gs = () => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) * 1.41; }, wrap = (d, L) => d - L * Math.round(d / L);
  for (let i = 0; i < M; i++) { X[2 * i] = ((i % g) + .5 + .5 * (Math.floor(i / g) % 2) + .2 * gs()) / g * W; X[2 * i + 1] = (Math.floor(i / g) + .5 + .1 * gs()) / gy * H; V[2 * i] = gs(); V[2 * i + 1] = gs(); }
  const force = () => { F.fill(0); for (let i = 0; i < M; i++) for (let j = 0; j < i; j++) { const a = wrap(X[2 * i] - X[2 * j], W), b = wrap(X[2 * i + 1] - X[2 * j + 1], H), q = a * a + b * b; if (q > 9) continue; const d = Math.sqrt(q) + .02, f = G * Math.exp(-K * d) * (1 / d + K) / (d * d); F[2 * i] += f * a; F[2 * i + 1] += f * b; F[2 * j] -= f * a; F[2 * j + 1] -= f * b; } };
  const step = () => { for (let i = 0; i < 2 * M; i++) { V[i] += .5 * h * F[i]; X[i] += h * V[i]; } force(); let e = 0; for (let i = 0; i < 2 * M; i++) { V[i] += .5 * h * F[i]; e += V[i] * V[i]; } const c = Math.sqrt(1 + .02 * (2 * M / e - 1)); for (let i = 0; i < 2 * M; i++) V[i] *= c; };
  force(); for (let i = 0; i < 700; i++) step();
  const S = new Float64Array(4 * n), o = new Float32Array(6 * n); for (let i = 0; i < n; i++) { S[4 * i] = r() * W; S[4 * i + 1] = r() * H; S[4 * i + 2] = r(); S[4 * i + 3] = .13 + .12 * r(); }
  /* cells of side 1 hold the ions, so that a stroke looks only at its neighbours */
  const cx = Math.floor(W), cy = Math.floor(H), L = Array.from({ length: cx * cy }, () => []), sort = () => { for (const l of L) l.length = 0; for (let i = 0; i < M; i++) { const a = X[2 * i] - W * Math.floor(X[2 * i] / W), b = X[2 * i + 1] - H * Math.floor(X[2 * i + 1] / H); L[Math.min(cx - 1, Math.floor(a / W * cx)) * cy + Math.min(cy - 1, Math.floor(b / H * cy))].push(i); } };
  let P = 0, gx = 0, gy_ = 0, ux = 0, uy = 0, hxx = 0, hxy = 0, hyy = 0; const Q = 4.2;
  const field = (x, y) => { P = gx = gy_ = ux = uy = hxx = hxy = hyy = 0; const a0 = Math.floor(x / W * cx), b0 = Math.floor(y / H * cy); let w = 1e-9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of L[((a0 + a) % cx + cx) % cx * cy + ((b0 + b) % cy + cy) % cy]) { const p = wrap(x - X[2 * i], W), q = wrap(y - X[2 * i + 1], H), e = Math.exp(-Q * (p * p + q * q)), f = 2 * Q * e; P += e; gx -= p * f; gy_ -= q * f; hxx += f * (2 * Q * p * p - 1); hyy += f * (2 * Q * q * q - 1); hxy += f * 2 * Q * p * q; w += e; ux += e * V[2 * i]; uy += e * V[2 * i + 1]; } ux /= w; uy /= w; };
  const SLOW = .07; let T = 0, acc = 0;
  return { n, at(t) {
    const d = Math.max(0, Math.min(.1, t - T)); T = t; if (d) { acc += d * SLOW; while (acc >= h) { step(); acc -= h; } } sort();
    for (let i = 0; i < n; i++) {
      const s = 4 * i, k = 6 * i; S[s + 2] += d * S[s + 3]; if (S[s + 2] >= 1) { S[s + 2] = 0; S[s] = r() * W; S[s + 1] = r() * H; }
      field(S[s], S[s + 1]); const m = Math.hypot(gx, gy_) + 1e-6, c = -gy_ / m, e = gx / m, sp = .3 * m / (m + .5), p = P; S[s] += d * (sp * c + SLOW * ux); S[s + 1] += d * (sp * e + SLOW * uy);
      const x = S[s] - W * Math.floor(S[s] / W), y = S[s + 1] - H * Math.floor(S[s + 1] / H);
      o[k] = x - W / 2; o[k + 1] = y - H / 2; o[k + 2] = Math.atan2(e, c); o[k + 3] = Math.max(-9, Math.min(9, (hxx * c * c + 2 * hxy * c * e + hyy * e * e) / m)); o[k + 4] = Math.min(1, Math.max(0, (p - .2) / .8)); const a = S[s + 2]; o[k + 5] = Math.min(1, a * 6, (1 - a) * 5) * Math.min(1, .5 + 3 / (3 + Math.abs(o[k + 3])));
    } return o; } };
}

/* Atoms of a cooling vapour, from a molecular dynamics run: position, direction and number of neighbours at 80 times. */
export async function vapour(n, src) {
  const buf = await (await fetch(src)).arrayBuffer(), [W, H, N, K] = new Float32Array(buf, 0, 4), A = new Uint8Array(buf, 16), o = new Float32Array(6 * N), wrap = (d, L) => d - L * Math.round(d / L), D = new Float32Array(K * N * 4);
  for (let i = 0; i < K * N; i++) { const a = A[5 * i], b = A[5 * i + 1], c = A[5 * i + 2]; D[4 * i] = (a << 4 | b >> 4) / 4096 * W; D[4 * i + 1] = ((b & 15) << 8 | c) / 4096 * H; D[4 * i + 2] = A[5 * i + 3] / 256 * Math.PI; D[4 * i + 3] = A[5 * i + 4] / 255; }
  const at = (k, i, j) => D[4 * (Math.max(0, Math.min(K - 1, k)) * N + i) + j];
  return { n: N, at(t) {
    const k = Math.min(K - 2, Math.floor(t)), u = t - k;
    for (let i = 0; i < N; i++) {
      /* a smooth curve through the four nearest times */
      const s = 6 * i, x1 = at(k, i, 0), y1 = at(k, i, 1), ax = wrap(at(k - 1, i, 0) - x1, W), ay = wrap(at(k - 1, i, 1) - y1, H), bx = wrap(at(k + 1, i, 0) - x1, W), by = wrap(at(k + 1, i, 1) - y1, H), cx = bx + wrap(at(k + 2, i, 0) - at(k + 1, i, 0), W), cy = by + wrap(at(k + 2, i, 1) - at(k + 1, i, 1), H);
      const f = (a, b, c) => .5 * u * ((b - a) + u * ((2 * a + 4 * b - c) + u * (-a - 3 * b + c))), x = x1 + f(ax, bx, cx), y = y1 + f(ay, by, cy); o[s] = x - W * Math.floor(x / W) - W / 2; o[s + 1] = y - H * Math.floor(y / H) - H / 2;
      const p = at(k, i, 2), q = at(k + 1, i, 2); let e = q - p; e -= Math.PI * Math.round(e / Math.PI); o[s + 2] = p + u * e; o[s + 3] = 0; o[s + 4] = (1 - u) * at(k, i, 3) + u * at(k + 1, i, 3); o[s + 5] = .62 + .38 * Math.min(1, 2 * o[s + 4]);
    } return o; } };
}
