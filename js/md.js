/* Pre-computed molecular dynamics: the film, and a chart that follows its clock. Codes in tools/. */
import { fit, BLUE, RED, INK, GREY, RULE, css, label } from './stage.js?v=f761742b';
export async function md(root) {
  const v = root.querySelector('video'), cv = root.querySelector('.trace'), read = root.querySelector('.read');
  const b = root.querySelector('.run'), at = +v.dataset.at; let begun = false;
  b.addEventListener('click', () => { if (v.paused) { begun = true; v.play().catch(() => { v.controls = true; }); } else v.pause(); });
  v.addEventListener('play', () => { b.textContent = 'Pause'; });
  v.addEventListener('pause', () => { b.textContent = v.ended ? 'Play again' : 'Resume'; });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(v);
  if (!cv) return;
  const d = await (await fetch(v.dataset.series)).json(), S = d.series, n = S.length;
  const axes = (g, w, h, l, b) => { g.strokeStyle = RULE; g.lineWidth = 1; g.beginPath(); g.moveTo(l, h - b + .5); g.lineTo(w - 8, h - b + .5); g.stroke(); g.fillStyle = GREY; };
  const draw = () => {
    const i = Math.min(n - 1, Math.floor((begun ? v.currentTime : at) * d.fps)), s = S[i], [g, w, h] = fit(cv), l = 34, b = 28, t = 26;
    if (d.arms) {
      axes(g, w, h, l, b); const X = q => l + q / S[n - 1][0] * (w - l - 8), top = d.top, Y = y => h - b - y / top * (h - b - t), A = d.arms, col = { 2: INK, 3: css(RED), 4: css(BLUE) };
      for (const p of [0.35, 1]) [2, 3, 4].forEach((k, z) => { g.globalAlpha = p === 1 ? 1 : 0.25; g.strokeStyle = col[k]; g.lineWidth = 2; g.beginPath(); let c = 0; for (const a of A) if (p < 1 || a[0] <= s[0]) g[c++ ? 'lineTo' : 'moveTo'](X(a[0]), Y(a[z + 1])); g.stroke(); });
      g.globalAlpha = 1; g.textAlign = 'left'; [2, 3, 4].forEach((k, z) => { g.fillStyle = col[k]; label(g, '*m* = ' + k, l + 8 + z * 66, 16); });
      g.fillStyle = GREY; g.textAlign = 'center'; for (let x = 0; x <= 400; x += 100) g.fillText(x, X(x) + (x ? (x === 400 ? -8 : 0) : 4), h - 8); g.textAlign = 'right'; for (let y = 0.1; y < top; y += 0.1) { g.strokeStyle = RULE; g.lineWidth = 1; g.fillText(Math.round(y * 100) + '%', l - 4, Y(y) + 4); }
      read.innerHTML = `<var>t</var> = ${Math.round(s[0])}, ${(s[0] / (2 * Math.PI * 4)).toFixed(1)} rotations at <var>R</var> = 4`;
    } else if (d.gr) {
      axes(g, w, h, l, b); const k = Math.min(d.gr.length - 1, i / d.gr_every), a = d.gr[Math.floor(k)], c = d.gr[Math.min(d.gr.length - 1, Math.floor(k) + 1)], u = k % 1, R = 9, top = 5, X = r => l + (r - 2) / (R - 2) * (w - l - 8), Y = y => h - b - Math.min(y, top) / top * (h - b - t);
      g.textAlign = 'center'; for (let r = 2; r <= 8; r += 2) g.fillText(r + ' Å', X(r) + (r === 2 ? 8 : 0), h - 8); g.textAlign = 'right'; for (const y of [1, 3, 5]) { g.fillText(y, l - 8, Y(y) + 4); g.strokeStyle = RULE; g.beginPath(); g.moveTo(l, Y(y)); g.lineTo(w - 8, Y(y)); g.stroke(); }
      const path = f => { g.beginPath(); let m = 0; for (let j = 20; j < 90; j++) g[m++ ? 'lineTo' : 'moveTo'](X((j + .5) * d.gr_dr), Y(f(j))); g.stroke(); };
      g.lineWidth = 1; g.strokeStyle = css(BLUE); g.globalAlpha = .45; path(j => d.gr[1][j]); g.globalAlpha = 1; g.lineWidth = 2.2; g.strokeStyle = css(RED); path(j => a[j] * (1 - u) + c[j] * u);
      read.innerHTML = `<var>t</var> = ${(s[0]).toFixed(2)} ps, <var>T</var> = ${Math.round(s[2] / 50) * 50} K`;
    } else {
      axes(g, w, h, l, b); const X = j => l + j / (n - 1) * (w - l - 8), mN = Math.max(...S.map(q => q[2])), mD = Math.max(...S.map(q => q[3])), Y = (y, m) => h - b - y / m * (h - b - t);
      const line = (c, m, k, e) => { g.strokeStyle = css(c); g.lineWidth = 2; g.beginPath(); let z = 0; for (let j = 0; j <= e; j++) if (k !== 3 || S[j][2] > 2) g[z++ ? 'lineTo' : 'moveTo'](X(j), Y(S[j][k], m)); g.stroke(); };
      g.globalAlpha = .22; line(BLUE, mN, 2, n - 1); line(RED, mD, 3, n - 1); g.globalAlpha = 1; line(BLUE, mN, 2, i); line(RED, mD, 3, i);
      const pk = S.findIndex(q => q[2] === mN); g.textAlign = 'left'; g.fillStyle = css(BLUE); g.fillText('number of clusters', X(pk) + 10, Y(mN, mN) + 2); g.textAlign = 'right'; g.fillStyle = css(RED); g.fillText('mean size', w - 8, Y(S[n - 1][3], mD) - 8 < 14 ? 14 : Y(S[n - 1][3], mD) - 8);
      g.fillStyle = GREY; g.textAlign = 'center'; for (let x = 0; x <= 800; x += 200) g.fillText(x, X(x / S[n - 1][0] * (n - 1)) + (x ? 0 : 4), h - 8);
      read.innerHTML = `<var>t</var> = ${Math.round(s[0])}, <var>T</var> = ${s[1].toFixed(2)}, ${s[2]} cluster${s[2] === 1 ? "" : "s"}, largest ${s[4]} atoms`;
    }
    if (!v.paused) requestAnimationFrame(draw);
  };
  v.addEventListener('play', draw); v.addEventListener('seeked', draw); draw(); addEventListener('resize', draw);
}
