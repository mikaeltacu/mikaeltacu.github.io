/* The brush of the site, with a colour for every stroke.
   A stroke is eight numbers, x, y, direction, curvature, length, width, cover (0 to 1), seed, in CSS pixels with y downwards,
   and two colours that mix in its bristles. Strokes that never move are painted once and kept as a picture. */
const NOISE = `
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 c; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 k1; layout(location=4) in vec4 k2;
uniform vec2 uR; uniform float uD; out vec2 v; flat out float sd,asp,cover; flat out vec3 q1,q2;
vec2 on(float s){ float co=cos(a.z),si=sin(a.z),h=.5*a.w*s*s; return a.xy+vec2(co,si)*s+vec2(-si,co)*h; }
void main(){ float L=b.x,B=b.y; vec2 p=on(c.x*L),t=on(c.x*L+.02*L+1e-4)-p,u=t/max(length(t),1e-6); p+=vec2(-u.y,u.x)*c.y*B*.5;
  v=c; sd=b.w; asp=L/max(B,1e-6); cover=b.z; q1=k1.rgb; q2=k2.rgb; gl_Position=vec4(p*uD/uR*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); if(b.z<.01) gl_Position=vec4(2.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; flat in float sd,asp,cover; flat in vec3 q1,q2; out vec4 o; uniform float uRel;
${NOISE}
void main(){ float u=v.x*2.,y=v.y; vec2 q=vec2(v.x*asp*.5+sd*3.7,y+sd); float al,br=vn(q*vec2(.8,1.5)),fine=vn(q*vec2(.7,3.4)+9.),side=1.;
  if(asp<1.35){ float d=length(vec2(u,y))+.16*(br-.5)+.1*(fine-.5); al=1.-smoothstep(.78,.97,d); }
  else { float end=1.-smoothstep(.55,1.02,abs(u)+.34*(br-.5)+.3*(fine-.5)); side=1.-smoothstep(.72,1.,abs(y)+.22*(br-.5)); al=end*side*smoothstep(.02,.3,fine+.75-.55*smoothstep(.1,1.,u)); }
  al*=cover; if(al<.02) discard; vec3 c=mix(q1,q2,smoothstep(.42,.68,br)); float hi=vn(q*vec2(.7,3.4)+vec2(9.,9.5))-fine; c*=1.+uRel*hi; c+=uRel*.10*max(0.,-y)*side; o=vec4(c*al,al); }`;
const VQ = `#version 300 es
layout(location=0) in vec2 c; out vec2 v; void main(){ v=vec2(c.x+.5,c.y*.5+.5); gl_Position=vec4(c.x*2.,c.y,0.,1.); }`;
const FQ = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uT; void main(){ o=texture(uT,v); }`;
const SEG = 7, NV = 2 * SEG + 2;
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const random = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* A list of strokes. put() fills the next one, or stroke i. */
export class Strokes {
  constructor(n) { this.max = n; this.n = 0; this.g = new Float32Array(8 * n); this.c = new Uint8Array(8 * n); }
  put(x, y, dir, bend, len, wid, cover, seed, k1, k2 = k1, i = this.n++) {
    if (i >= this.max) return; const g = this.g, c = this.c, j = 8 * i; g[j] = x; g[j + 1] = y; g[j + 2] = dir; g[j + 3] = bend; g[j + 4] = len; g[j + 5] = wid; g[j + 6] = cover; g[j + 7] = seed;
    c[j] = k1[0]; c[j + 1] = k1[1]; c[j + 2] = k1[2]; c[j + 4] = k2[0]; c[j + 5] = k2[1]; c[j + 6] = k2[2];
  }
}

/* A first coat of wide strokes laid in rows, so that no ground shows between the strokes above. colour(x, y) gives one colour, or two. */
export const wash = (W, H, u, r, colour, turn = 0) => { const gx = 24 * u, gy = 7 * u, nx = Math.ceil(W / gx) + 2, ny = Math.ceil(H / gy) + 2, S = new Strokes(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i - .5 + .8 * (r() - .5) + .5 * (j % 2)) * gx, y = (j - .5 + .5 * (r() - .5)) * gy, c = colour(x, Math.max(0, Math.min(H, y)), r), two = Array.isArray(c[0]); S.put(x, y, turn + .1 * (r() - .5), 0, u * (50 + 26 * r()), u * (15 + 5 * r()), 1, r() * 97, two ? c[0] : c, two ? c[1] : c); } return S; };

export function painter(cv, { relief = .22, keep = false } = {}) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: keep, powerPreference: 'low-power' }); if (!gl) return null;
  const shader = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const program = (a, b) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, a)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, b)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => at[n] ??= gl.getUniformLocation(p, n) }; };
  const P = program(VS, FS), Q = program(VQ, FQ), strip = []; for (let i = 0; i <= SEG; i++) strip.push(i / SEG - .5, -1, i / SEG - .5, 1);
  const shape = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const held = new Map(); let W = 1, H = 1, D = 1, tex = null, fbo = null;
  const hold = (S, moving) => { let h = held.get(S); if (!h) { h = { v: gl.createVertexArray(), g: gl.createBuffer(), c: gl.createBuffer() }; held.set(S, h); gl.bindVertexArray(h.v); gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, h.g); gl.bufferData(gl.ARRAY_BUFFER, S.g.byteLength, gl.DYNAMIC_DRAW); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }
      gl.bindBuffer(gl.ARRAY_BUFFER, h.c); gl.bufferData(gl.ARRAY_BUFFER, S.c.byteLength, gl.DYNAMIC_DRAW); for (const [l, o] of [[3, 0], [4, 4]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.UNSIGNED_BYTE, true, 8, o); gl.vertexAttribDivisor(l, 1); } h.fresh = true; }
    if (moving || h.fresh || S.dirty) { gl.bindBuffer(gl.ARRAY_BUFFER, h.g); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.g, 0, 8 * S.n); gl.bindBuffer(gl.ARRAY_BUFFER, h.c); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.c, 0, 8 * S.n); h.fresh = S.dirty = false; } return h; };
  const paint = (S, moving) => { if (!S.n) return; const h = hold(S, moving); gl.useProgram(P.p); gl.uniform2f(P.u('uR'), cv.width, cv.height); gl.uniform1f(P.u('uD'), D); gl.uniform1f(P.u('uRel'), relief); gl.bindVertexArray(h.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NV, Math.min(S.n, S.max)); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    size(w, h, d) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, cv.width, cv.height); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); fbo ??= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
    /* paints lists that never move into the picture kept behind */
    bake(ground, ...lists) { const g = ground.map(x => x / 255); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...g, 1); gl.clear(gl.COLOR_BUFFER_BIT); for (const S of lists) { S.dirty = true; paint(S); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
    /* one frame: the kept picture, then each list; [list, true] for one whose strokes have moved */
    draw(...lists) { gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(Q.u('uT'), 0); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, NV); gl.enable(gl.BLEND); for (const [S, moving] of lists) paint(S, moving); }
  };
}

/* Calls frame(dt) about thirty times a second while the canvas is on screen and the tab visible; lay(w, h) when its size changes.
   A device that cannot follow gets fewer pixels, not a jerky picture. With reduced motion, frame(0) is called once, and again after wake(). */
export function play(cv, P, lay, frame) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let w = 0, h = 0, D = Math.min(2, devicePixelRatio || 1), slow = 0, raf = 0, last = 0, seen = false, gone = false;
  const fit = () => { const r = cv.getBoundingClientRect(); if (!r.width || (r.width === w && Math.abs(r.height - h) < 1)) return; w = r.width; h = r.height; P.size(w, h, Math.min(D, Math.sqrt(3.2e6 / (w * h)))); lay(w, h); frame(0); cv.classList.add('on'); };
  const step = now => { raf = 0; if (!seen || document.hidden || gone) return; const dt = now - last;
    if (dt >= 30) { if (dt > 55 && dt < 400 && D > 1 && ++slow > 12) { slow = 0; D = Math.max(1, D * .75); w = 0; fit(); } last = now; frame(calm.matches ? 0 : Math.min(dt, 80) / 1000); if (calm.matches) return; }
    raf = requestAnimationFrame(step); };
  const wake = () => { if (!raf && !gone && seen) { last = performance.now() - 33; raf = requestAnimationFrame(step); } };
  cv.addEventListener('webglcontextlost', () => { gone = true; cv.classList.remove('on'); }); document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(cv); new ResizeObserver(fit).observe(cv); fit(); return { wake, calm };
}
