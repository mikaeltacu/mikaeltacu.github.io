/* A galaxy painted in brush strokes, one per star. A stroke is the short arc the star covers around the present moment.
   Two sources: "wave", stars on near-circular orbits crowded by a two-armed density wave, which can turn for ever;
   "run", stars taken from the N-body simulation, 25 snapshots, with the local density contrast of the disc at each. */
const NOISE = `
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
const PATH = {
  wave: `
layout(location=1) in vec4 a;           // radius, angle, two random numbers
const float COT=2.35, WP=1.55;
float omega(float R){ return 1./sqrt(R*R+.05); }
vec3 star(float ds){ float R=a.x,W=omega(R),t=uT+ds/(R*W+.05), e=.2*smoothstep(.05,.3,R)*(1.-.35*smoothstep(.75,1.05,R));
  float th=a.y+W*t, p=2.*(th-WP*t)+2.*COT*log(R+.03); return vec3(R*(1.-e*cos(p))*vec2(cos(th+.5*e*sin(p)),sin(th+.5*e*sin(p))),.5-.5*sin(p)); }
void setup(){}`,
  run: `
layout(location=1) in vec2 a;           // radius and angle in a snapshot
layout(location=4) in vec2 a2;          // and in the next one
layout(location=2) in float b; layout(location=5) in float b2;   // density contrast in both
layout(location=3) in vec2 q;           // two random numbers
float r_,g_,d_;
void setup(){ float r=mix(a.x,a2.x,uW)*12., e=2.08/sqrt(max(r,.3)*max(r,.3)+.2025), d=(a2.y-a.y)*6.28318531-e; d=e+d-6.28318531*floor(d/6.28318531+.5); g_=a.y*6.28318531+uW*d; r_=r/8.6; d_=mix(b,b2,uW); }
vec3 star(float ds){ float th=g_+ds/max(r_,.04); return vec3(r_*vec2(cos(th),sin(th)),d_); }`
};
PATH.free = `
layout(location=1) in vec4 a;           // position, direction, curvature, computed by the page at each frame
layout(location=4) in vec2 b;           // light, and how far the stroke is painted
layout(location=3) in vec2 q;           // two random numbers
void setup(){}
vec3 star(float ds){ float c=cos(a.z),s=sin(a.z),h=.5*a.w*ds*ds; return vec3(a.xy+vec2(c,s)*ds+vec2(-s,c)*h,b.x); }`;
const VS = kind => `#version 300 es
precision highp float;
layout(location=0) in vec2 c;           // along the stroke, across it
uniform float uT,uW,uL,uB,uGrow,uRound; uniform vec2 uR,uC; uniform vec4 uV; uniform vec3 uP[12]; uniform vec3 uTone;
out vec2 v; flat out float sd; flat out vec3 k1,k2; flat out float asp; out float ed;
${NOISE}${PATH[kind]}
vec2 put(vec2 p){ p.y*=uV.y; float co=cos(uV.z),si=sin(uV.z); return uC+uV.x*vec2(co*p.x-si*p.y,si*p.x+co*p.y); }
void main(){ setup(); vec2 rn=${kind === 'wave' ? 'a.zw' : 'q'}; sd=rn.x*91.7+rn.y*13.; float n1=h1(sd),n2=h1(sd+3.1),n3=h1(sd+7.7);
  vec3 m=star(0.); float r=${kind === 'free' ? '.5' : 'length(m.xy)'}, far=smoothstep(.8,1.15,r), grow=clamp(uGrow*1.35-n3*.35,0.,1.)${kind === 'free' ? '*b.y' : ''};
  float L=uL*(.55+.9*n1)*mix(.45,1.,smoothstep(0.,.35,r))*grow, B=uB*(.55+.85*n2*n2+.15*n3)*mix(.7,1.,smoothstep(0.,.3,r))*(1.-.35*far)*sqrt(grow);
  if(uRound>0.){ B=uB*(.72+.5*n2)*sqrt(grow); L=B*(1.02+.3*n1); }
  vec2 p=put(star(c.x*L).xy), p2=put(star(c.x*L+.004).xy), u=normalize(p2-p); p+=vec2(-u.y,u.x)*c.y*B*uV.x*.5; v=c; asp=L/B; ed=grow;
  float lit=smoothstep(uTone.x,uTone.y,m.z+.28*(n2-.5)), core=1.-smoothstep(.06,.34,r+.1*(n1-.5)); lit=clamp(max(lit*(1.-.75*far),core),0.,1.);
  int i=int(n1*3.999), j=int(n3*3.999); vec3 sh=uP[i], md=uP[4+j], li=uP[8+i]; if(core>.5) li=mix(li,uP[11],.65);
  k1=lit<.5?mix(sh,md,lit*2.):mix(md,li,lit*2.-1.); vec3 o=lit<.5?mix(sh,md,min(1.,lit*2.+.5)):mix(md,li,lit); k1*=.93+.14*n2; k2=mix(o,uP[8+j],.25*lit);
  gl_Position=vec4(p/uR*2.-1.,0.,1.); gl_Position.y*=1.; }`;
const FS = `#version 300 es
precision highp float; in vec2 v; flat in float sd; flat in vec3 k1,k2; flat in float asp; in float ed; out vec4 o; uniform vec3 uTone; uniform float uRound;
${NOISE}
void main(){ float u=v.x*2.,y=v.y; vec2 q=vec2(v.x*asp*.5+sd*3.7,y+sd); float br=vn(q*vec2(.8,1.5)), fine=vn(q*vec2(.7,3.4)+9.);
  float end=1.-smoothstep(.55,1.02,abs(u)+.34*(br-.5)+.3*(fine-.5)), side=1.-smoothstep(.72,1.,abs(y)+.22*(br-.5)); float al=end*side*smoothstep(.02,.3,fine+.75-.55*smoothstep(.1,1.,u)); 
  /* a round dab instead of a drawn stroke */
  if(uRound>0.){ float d=length(vec2(u,y))+.16*(br-.5)+.1*(fine-.5); al=(1.-smoothstep(.8,.97,d)); }
  if(al<.02) discard;
  vec3 c=mix(k1,k2,smoothstep(.42,.68,br)); float hi=(vn(q*vec2(.7,3.4)+9.+vec2(0.,.5))-fine); c*=1.+uTone.z*hi; c+=uTone.z*.10*max(0.,-y)*side; o=vec4(c*al,al); }`;
const GV = `#version 300 es
precision highp float; layout(location=0) in vec2 c; layout(location=1) in vec4 a; uniform vec2 uR,uC; uniform float uB,uT; uniform vec4 uV; uniform vec3 uG[4]; uniform vec4 uE; uniform float uFlat; out vec2 v; flat out float sd; flat out vec3 k1,k2; flat out float asp; out float ed;
${NOISE}
void main(){ sd=a.z*77.+a.w*9.; vec2 p=a.xy*uR; float n=h1(sd),n2=h1(sd+1.7),L=uB*(6.+7.*n),B=uB*(1.1+1.3*n2); if(uFlat>1.){ B=uB*(2.6+2.*n2); L=B*(1.05+.35*n); } vec2 d=p-uC; float co=cos(-uV.z),si=sin(-uV.z); vec2 e=vec2(co*d.x-si*d.y,(si*d.x+co*d.y)/uV.y); vec2 g=normalize(vec2(-e.y,e.x)+1e-4); if(uFlat>0.) g=normalize(vec2(1.,.16*sin(p.y/uR.y*9.+p.x/uR.x*4.)+.25*(n-.5))); g=vec2(g.x,g.y*uV.y); g=normalize(vec2(cos(uV.z)*g.x-sin(uV.z)*g.y,sin(uV.z)*g.x+cos(uV.z)*g.y));
  float cur=c.x*L/max(length(d),uB*6.)*.8*(1.-uFlat); vec2 g2=vec2(g.x*cos(cur)-g.y*sin(cur),g.x*sin(cur)+g.y*cos(cur)); p+=g2*c.x*L+vec2(-g2.y,g2.x)*c.y*B*.5; v=c; asp=L/B; ed=1.;
  float edge=min((a.x-uE.w)*uE.x,min(a.y*uE.z,(1.-a.y)*uE.y)); float s=smoothstep(0.,1.,edge+.6*(n-.5)); int i=int(n2*2.999); k1=mix(uG[0],uG[1+i],s*(.35+.65*n)); k2=mix(k1,uG[1+int(n*2.999)],.4*s); gl_Position=vec4(p/uR*2.-1.,0.,1.); }`;
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const SEG = 7, NK = 25;

export async function painter(cv, S) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: !!S.keep, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: n => c[n] ??= gl.getUniformLocation(p, n) }; };
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const att = (l, n, t, norm, stride, off, div) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, stride, off); gl.vertexAttribDivisor(l, div); };
  const strip = []; for (let i = 0; i <= SEG; i++) strip.push(i / SEG - .5, -1, i / SEG - .5, 1); const sb = buf(new Float32Array(strip)), NV = 2 * SEG + 2;
  const rnd = rng(S.seed ?? 5), P = prog(VS(S.kind), FS), Q = prog(GV, FS); let N = S.n, main = gl.createVertexArray(), back = gl.createVertexArray(), pb, db;
  gl.bindVertexArray(main); gl.bindBuffer(gl.ARRAY_BUFFER, sb); att(0, 2, gl.FLOAT, false, 0, 0, 0);
  if (S.kind === 'wave') {
    const d = new Float32Array(4 * N); for (let i = 0; i < N;) { const R = -.44 * Math.log(1 - rnd() * .955); if (R > 1.18) continue; d.set([R, rnd() * 6.2831853, rnd(), rnd()], 4 * i++); } buf(d); att(1, 4, gl.FLOAT, false, 0, 0, 1);
  } else if (S.kind === 'free') {
    const r2 = new Float32Array(2 * N); for (let i = 0; i < 2 * N; i++) r2[i] = rnd(); buf(r2); att(3, 2, gl.FLOAT, false, 0, 0, 1); pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, 24 * N, gl.DYNAMIC_DRAW); att(1, 4, gl.FLOAT, false, 24, 0, 1); att(4, 2, gl.FLOAT, false, 24, 16, 1);
  } else {
    /* for each snapshot: radius and angle on 12 bits, contrast on 8 */
    const raw = new Uint8Array(await (await fetch(S.src)).arrayBuffer()), M = raw.length / (4 * NK), pos = new Uint16Array(2 * M * NK), den = new Uint8Array(M * NK), r2 = new Float32Array(2 * M); for (let i = 0; i < M * NK; i++) { const a = raw[4 * i], b = raw[4 * i + 1], c = raw[4 * i + 2]; pos[2 * i] = (a << 4 | b >> 4) * 16; pos[2 * i + 1] = ((b & 15) << 8 | c) * 16; den[i] = raw[4 * i + 3]; } for (let i = 0; i < 2 * M; i++) r2[i] = rnd();
    N = Math.min(S.n, M); S.M = M; buf(r2); att(3, 2, gl.FLOAT, false, 0, 0, 1); pb = buf(pos); db = buf(den);
  }
  gl.bindVertexArray(back); gl.bindBuffer(gl.ARRAY_BUFFER, sb); att(0, 2, gl.FLOAT, false, 0, 0, 0); let NB = 0, bb = gl.createBuffer();
  const G = S.ground.map(lin), T = S.paint.flatMap(lin); let W = 0, H = 0, D = 1;
  return {
    size(w, h, d) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); const s = S.wash(w, h), r = rng(3); NB = Math.min(5000, Math.round(3.2 * w * h / (s * s * 14))); const a = new Float32Array(4 * NB); for (let i = 0; i < NB; i++) a.set([r() * 1.06 - .03, r() * 1.06 - .03, r(), r()], 4 * i); gl.bindVertexArray(back); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); att(1, 4, gl.FLOAT, false, 0, 0, 1); },
    draw(t, grow = 1) {
      const w = cv.width, h = cv.height, V = S.view(W, H), s = V.s * D; gl.viewport(0, 0, w, h); gl.clearColor(...G[0], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const com = X => { gl.useProgram(X.p); gl.uniform2f(X.u('uR'), w, h); gl.uniform2f(X.u('uC'), V.x * w, (1 - V.y) * h); gl.uniform4f(X.u('uV'), s, V.ci, V.pa, 0); gl.uniform3f(X.u('uTone'), S.tone[0], S.tone[1], S.tone[2]); };
      com(Q); gl.uniform1f(Q.u('uB'), S.wash(W, H) * D); gl.uniform3fv(Q.u('uG'), G.flat()); const e = S.edge(W, H); gl.uniform4f(Q.u('uE'), W / e[0], H / e[1], H / e[2], (e[3] || 0) / W); gl.uniform1f(Q.u('uFlat'), S.round ? 2 : S.kind === 'free' ? 1 : 0); gl.uniform1f(Q.u('uRound'), S.round ? 1 : 0); gl.bindVertexArray(back); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NV, NB);
      com(P); gl.uniform1f(P.u('uGrow'), grow); gl.uniform1f(P.u('uRound'), S.round ? 1 : 0); gl.uniform1f(P.u('uL'), S.stroke[0]); gl.uniform1f(P.u('uB'), S.stroke[1]); gl.uniform3fv(P.u('uP'), T); gl.bindVertexArray(main);
      if (S.kind === 'wave') gl.uniform1f(P.u('uT'), t); else if (S.kind === 'free') { gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.model.at(t)); } else { const q = Math.min(NK - 1.0001, Math.max(0, t)), k = Math.floor(q), M = S.M; gl.uniform1f(P.u('uW'), q - k);
        gl.bindBuffer(gl.ARRAY_BUFFER, pb); att(1, 2, gl.UNSIGNED_SHORT, true, 4, 4 * M * k, 1); att(4, 2, gl.UNSIGNED_SHORT, true, 4, 4 * M * (k + 1), 1); gl.bindBuffer(gl.ARRAY_BUFFER, db); att(2, 1, gl.UNSIGNED_BYTE, true, 1, M * k, 1); att(5, 1, gl.UNSIGNED_BYTE, true, 1, M * (k + 1), 1); }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NV, N);
    }
  };
}
