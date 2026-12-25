/* Electrons in a plasma wave whose amplitude grows slowly, in the frame of the wave: phi'' = -b(t)^2 sin(phi), leapfrog.
   Start: uniform in phase and velocity. b, the bounce frequency at the bottom of the trough, grows linearly from 0 to 1.
   Separatrix: v = +-2 b |cos(phi/2)|. An electron is coloured by the value of b when it is captured. */
import { player, fit, label, BLUE, RED, INK, GREY, RULE } from './stage.js?v=f761742b';
const END = 110, DT = 0.1, V = 2.6, P = 2 * Math.PI, EARLY = [120, 18, 8], LATE = [246, 176, 140];
export class Trap {
  constructor(n, seed = 7) {
    const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; this.n = n; this.t = 0;
    this.x = Float64Array.from({ length: n }, () => P * r() - Math.PI); this.v = Float64Array.from({ length: n }, () => 2 * V * (r() - .5) * 1.25); this.at = new Float32Array(n).fill(-1);
  }
  b(t = this.t) { return Math.min(1, t / END); }
  step() {
    const { x, v, at, n } = this, b = this.b(this.t + DT / 2), b2 = b * b;
    for (let i = 0; i < n; i++) {
      x[i] += v[i] * DT / 2; v[i] -= b2 * Math.sin(x[i]) * DT; x[i] += v[i] * DT / 2; if (x[i] > Math.PI) x[i] -= P; else if (x[i] < -Math.PI) x[i] += P;
      const inside = v[i] * v[i] / 2 - b2 * Math.cos(x[i]) < b2; if (inside && at[i] < 0) at[i] = b; else if (!inside) at[i] = -1;
    }
    this.t += DT;
  }
  share() { let c = 0; for (const a of this.at) if (a >= 0) c++; return c / this.n; }
}
export function trap(root) {
  const cv = root.querySelector('.phase'), tr = root.querySelector('.trace'), n = innerWidth < 700 ? 5000 : 11000; let s, log;
  const start = () => { s = new Trap(n); log = [[0, 0]]; };
  const go = k => { for (let i = 0; i < k; i++) s.step(); log.push([s.t, s.share()]); };
  const draw = () => {
    const [g, w, h] = fit(cv), X = x => (x / P + 1) * w / 2, Y = v => h / 2 - v / V * h / 2, b = s.b();
    const bins = 8, q = [[], ...Array.from({ length: bins }, () => [])]; for (let i = 0; i < n; i++) q[s.at[i] < 0 ? 0 : 1 + Math.min(bins - 1, s.at[i] * bins | 0)].push(i);
    q.forEach((l, k) => { const u = (k - .5) / bins, c = k ? EARLY.map((e, j) => u < .5 ? e + (RED[j] - e) * 2 * u : RED[j] + (LATE[j] - RED[j]) * (2 * u - 1)) : BLUE; g.fillStyle = `rgba(${c.map(Math.round)},${k ? .95 : .38})`; const d = k ? 1.9 : 1.5; for (const i of l) for (const m of [-P, 0, P]) { const x = X(s.x[i] + m); if (x > -2 && x < w + 2) g.fillRect(x - d / 2, Y(s.v[i]) - d / 2, d, d); } });
    g.strokeStyle = INK; g.lineWidth = 1.3; for (const e of [1, -1]) { g.beginPath(); for (let i = 0; i <= 240; i++) { const x = (i / 120 - 1) * P; g[i ? 'lineTo' : 'moveTo'](X(x), Y(e * 2 * b * Math.abs(Math.cos(x / 2)))); } g.stroke(); }
    const [c, cw, ch] = fit(tr), l = 40, r = 8, bt = 26, tx = t => l + t / END * (cw - l - r), ty = y => 10 + (1 - y) * (ch - bt - 10); c.strokeStyle = RULE; c.fillStyle = GREY; c.lineWidth = 1; c.textAlign = 'right';
    for (const y of [0, .5, 1]) { c.beginPath(); c.moveTo(l, ty(y)); c.lineTo(cw - r, ty(y)); c.stroke(); c.fillText(y, l - 8, ty(y) + 4); } c.textAlign = 'center'; for (const t of [0, 50, 100]) c.fillText(t, tx(t), ch - 6);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx(0), ty(0)); c.lineTo(tx(s.t), ty(b)); c.stroke(); c.strokeStyle = '#c93a16'; c.beginPath(); log.forEach(([t, y], i) => c[i ? 'lineTo' : 'moveTo'](tx(t), ty(y))); c.stroke();
    if (s.t < 40) return; c.textAlign = 'left'; c.fillStyle = INK; label(c, '*b*', tx(s.t * .62) - 14, ty(b * .62) - 8); c.fillStyle = '#c93a16'; c.textAlign = 'right'; c.fillText('trapped fraction', tx(s.t), ty(log.at(-1)[1]) - 9);
  };
  player(root, { reset: start, draw, ahead: () => { go(2); return s.t >= .8 * END; }, frame: () => { go(1); draw(); return s.t >= END; } });
}
