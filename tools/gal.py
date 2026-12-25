"""3D N-body disc galaxy on a cylindrical polar grid (the approach of Sellwood's GALAXY code).
Units G = V = 1. The disc is fully self-gravitating (harmonics 0 <= m <= MM); a rigid spherical halo supplies
what is missing for a flat rotation curve. Quiet start, optional groove in angular momentum."""
import numpy as np, scipy.fft as sf, sys, json, time
from numba import njit, prange, get_thread_id, get_num_threads, set_num_threads
NR, NP, NZ, MM, DZ, EPS, A0, BB = 110, 64, 33, 8, .09, .1, .9, None
RG = 13.; BB = np.log(1 + RG/A0)/(NR - 1); rg = A0*(np.exp(BB*np.arange(NR)) - 1)
@njit(parallel=True, fastmath=True)
def kernel(rg, nz, dz, mm, eps, nq=1200):
    n = len(rg); K = np.zeros((mm + 1, nz, n, n), np.float32); ct = np.cos((np.arange(nq) + .5)*np.pi/nq); cm = np.zeros((mm + 1, nq))
    for m in range(mm + 1): cm[m] = np.cos(m*(np.arange(nq) + .5)*np.pi/nq)
    for i in prange(n):
        s = np.zeros(mm + 1)
        for j in range(i + 1):
            for k in range(nz):
                c = rg[i]**2 + rg[j]**2 + (k*dz)**2 + eps*eps; d = 2*rg[i]*rg[j]; s[:] = 0
                for q in range(nq):
                    f = 1/np.sqrt(c - d*ct[q])
                    for m in range(mm + 1): s[m] += f*cm[m, q]
                for m in range(mm + 1): K[m, k, i, j] = -s[m]/nq; K[m, k, j, i] = -s[m]/nq
    return K
@njit(parallel=True, fastmath=True)
def deposit(x, w, nr, np_, nz, a0, bb, dz, nt):
    out = np.zeros((nt, nr, np_, nz), np.float32); n = len(x); ch = (n + nt - 1)//nt
    for t in prange(nt):
        o = out[t]
        for i in range(t*ch, min(n, (t + 1)*ch)):
            r = np.sqrt(x[i, 0]**2 + x[i, 1]**2); u = np.log(1 + r/a0)/bb; p = np.arctan2(x[i, 1], x[i, 0])/(2*np.pi)*np_; z = x[i, 2]/dz + (nz - 1)/2
            if u >= nr - 1 or z < 0 or z >= nz - 1: continue
            if p < 0: p += np_
            a = int(u); b = int(p); c = int(z); fa = u - a; fb = p - b; fc = z - c; b %= np_; b1 = (b + 1) % np_
            for (A, wa) in ((a, 1 - fa), (a + 1, fa)):
                for (B, wb) in ((b, 1 - fb), (b1, fb)): o[A, B, c] += w*wa*wb*(1 - fc); o[A, B, c + 1] += w*wa*wb*fc
    return out
@njit(parallel=True, fastmath=True)
def kick(x, v, G, gh, nr, np_, nz, a0, bb, dz, dt, drift):
    for i in prange(len(x)):
        X, Y, Z = x[i, 0], x[i, 1], x[i, 2]; r = np.sqrt(X*X + Y*Y) + 1e-9; s = np.sqrt(r*r + Z*Z); u = np.log(1 + s/a0)/bb; ax = ay = az = 0.
        if u < nr - 1: a = int(u); h = gh[a] + (gh[a + 1] - gh[a])*(u - a)
        else: h = 1/s
        ax = -h*X/s; ay = -h*Y/s; az = -h*Z/s
        u = np.log(1 + r/a0)/bb; z = Z/dz + (nz - 1)/2
        if u < nr - 1 and z >= 0 and z < nz - 1:
            p = np.arctan2(Y, X)/(2*np.pi)*np_
            if p < 0: p += np_
            a = int(u); b = int(p); c = int(z); fa = u - a; fb = p - b; fc = z - c; b %= np_; b1 = (b + 1) % np_; g0 = g1 = g2 = 0.
            for (A, wa) in ((a, 1 - fa), (a + 1, fa)):
                for (B, wb) in ((b, 1 - fb), (b1, fb)):
                    for (C, wc) in ((c, 1 - fc), (c + 1, fc)):
                        q = wa*wb*wc; g0 += q*G[A, B, C, 0]; g1 += q*G[A, B, C, 1]; g2 += q*G[A, B, C, 2]
            ax += (g0*X - g1*Y)/r; ay += (g0*Y + g1*X)/r; az += g2
        else: # off the grid: disc as a point mass
            ax -= gh[nr]*X/s**3; ay -= gh[nr]*Y/s**3; az -= gh[nr]*Z/s**3
        v[i, 0] += ax*dt; v[i, 1] += ay*dt; v[i, 2] += az*dt
        if drift: x[i, 0] += v[i, 0]*dt; x[i, 1] += v[i, 1]*dt; x[i, 2] += v[i, 2]*dt
class Grid:
    def __init__(s, nt): s.nt = nt; K = kernel(rg, NZ, DZ, MM, EPS); K = np.concatenate([K, np.zeros((MM + 1, 1, NR, NR), np.float32)[:, :1], K[:, :0:-1]], 1)[:, :2*NZ]; s.K = np.ascontiguousarray(sf.rfft(K, axis=1).real.astype(np.float32))
    def field(s, x, w):
        rho = deposit(x, w, NR, NP, NZ, A0, BB, DZ, s.nt).sum(0); f = sf.rfft(rho, axis=1)[:, :MM + 1]; f = sf.fft(f, 2*NZ, axis=2)          # r, m, kz
        n = 2*NZ; idx = np.minimum(np.arange(n), n - np.arange(n)); q = f.transpose(1, 2, 0)[..., None]; k = s.K[:, idx]
        p = (k @ q.real + 1j*(k @ q.imag))[..., 0]; p = NP*sf.ifft(p, axis=1)[:, :NZ].transpose(2, 0, 1); full = np.zeros((NR, NP//2 + 1, NZ), np.complex64); full[:, :MM + 1] = p
        m = np.arange(NP//2 + 1)[None, :, None]; P = sf.irfft(full, NP, axis=1); T = sf.irfft(1j*m*full, NP, axis=1); G = np.empty((NR, NP, NZ, 3), np.float32)
        G[..., 0] = -np.gradient(P, axis=0)/(BB*(rg + A0))[:, None, None]; G[0, ..., 0] = 0; r = rg.copy(); r[0] = 1; G[..., 1] = -T/r[:, None, None]; G[0, ..., 1] = 0; G[..., 2] = -np.gradient(P, DZ, axis=2); return G, f
def make(N, xi, Q, groove, Lg, wg, beta, rc=.45, z0=.09, Rt=7., cop=18, seed=1, amp=0.):
    rng = np.random.default_rng(seed); r = np.linspace(1e-3, 9, 9000); tap = lambda r: 1/(1 + np.exp((r - Rt)/.25)); Sig = lambda r: xi/(2*np.pi*np.sqrt(r*r + rc*rc))*tap(r); Vc = lambda r: r/np.sqrt(r*r + rc*rc)
    cum = np.cumsum(2*np.pi*r*Sig(r))*(r[1] - r[0]); M = cum[-1]; Om2 = 1/(r*r + rc*rc); kap = np.sqrt(4*Om2 + r*np.gradient(Om2, r)); sr = np.minimum(Q*3.36*Sig(r)/kap, .55*Vc(r) + .08) + .015
    sp2 = sr**2*kap**2/(4*Om2); ls = np.log(xi/(2*np.pi*np.sqrt(r*r + rc*rc))*sr**2); vm = np.sqrt(np.maximum(.05*Vc(r)**2, Vc(r)**2 + sr**2*(1 - sp2/sr**2 + r*np.gradient(ls, r))))
    n = N//cop; R = np.empty(0); L = lambda R, v: R*v; out = []; tries = kept = 0
    while kept < n:
        k = 2*n; q = np.interp(rng.random(k), cum/M, r); vt = np.interp(q, r, vm) + np.sqrt(np.interp(q, r, sp2))*rng.standard_normal(k); vr = np.interp(q, r, sr)*rng.standard_normal(k)
        ok = rng.random(k) < (1 + beta*wg**2/((q*vt - Lg)**2 + wg**2) if groove else 1); out.append(np.stack([q, vr, vt], 1)[ok]); tries += k; kept += ok.sum()
    o = np.concatenate(out)[:n]; w = M*(kept/tries)/(n*cop); z = z0*np.arctanh(rng.uniform(-.995, .995, n)); vz = rng.standard_normal(n); ph = rng.uniform(0, 2*np.pi, n); X = np.empty((n*cop, 3), np.float32); V = X.copy(); g = X[:, 0].copy()
    for c in range(cop):
        a = ph + 2*np.pi*c/cop; a = a + amp*rng.standard_normal(n); s = 1 if c % 2 else -1; C, S = np.cos(a), np.sin(a); u = slice(c*n, (c + 1)*n)
        X[u] = np.stack([o[:, 0]*C, o[:, 0]*S, s*z], 1); V[u] = np.stack([o[:, 1]*C - o[:, 2]*S, o[:, 1]*S + o[:, 2]*C, s*vz], 1)
    return X, V, w, Vc, z0
def run(tag, N, T, dt=.05, every=2., nt=4, save=None, **k):
    set_num_threads(nt); g = Grid(nt); X, V, w, Vc, z0 = make(N, **k); G, _ = g.field(X, w)
    base = -G[:, :, NZ//2, 0].mean(1); r = rg.copy(); gh = np.maximum(0, np.where(r > 0, Vc(r)**2/np.maximum(r, 1e-6), 0) - base)                       # rigid halo: what the disc lacks
    zz = (np.arange(NZ) - NZ//2)*DZ; az = G[..., 2].mean(1) - gh[:, None]*zz/np.maximum(np.sqrt(r[:, None]**2 + zz**2), .05); d = np.cosh(zz/z0)**-2.; fz = np.linspace(0, 1.2, 400); s2 = []
    for i in range(NR): a = -np.interp(fz, zz, az[i]); h = np.cosh(fz/z0)**-2.; s2.append(max(1e-4, (h*a).sum()/h.sum()*z0*1.0)) # <K_z> * z0 for sech^2 (hydrostatic at the mid-plane)
    R = np.hypot(X[:, 0], X[:, 1]); V[:, 2] *= np.sqrt(np.interp(R, rg, s2)); GH = np.append(gh, w*len(X)); L0 = X[:, 0]*V[:, 1] - X[:, 1]*V[:, 0]
    st = int(round(every/dt)); F = []; Lz = []; A = []; t0 = time.time(); ns = int(round(T/dt)); kick(X, V, G, GH, NR, NP, NZ, A0, BB, DZ, dt/2, False); X += V*dt; sub = np.random.default_rng(0).permutation(len(X))[:save or len(X)]
    for s in range(1, ns + 1):
        if s % st == 1 or st == 1: F.append(X[sub].astype(np.float16)); Lz.append((X[sub, 0]*V[sub, 1] - X[sub, 1]*V[sub, 0]).astype(np.float16))
        G, f = g.field(X, w)
        if s % 20 == 0: b = (rg > 2) & (rg < 6); c = f[:, :, 0]; A.append([s*dt] + [float(abs(c[b, m].sum())/abs(c[b, 0].sum())) for m in range(1, 7)])
        kick(X, V, G, GH, NR, NP, NZ, A0, BB, DZ, dt, True)
        if s % 400 == 0: a = A[-1]; print(tag, f'{s*dt:.0f}', ' '.join(f'{q:.4f}' for q in a[1:]), 'zrms %.3f' % X[np.abs(X[:, 2]) < 2, 2].std(), 'L %.4f' % (np.mean(X[:, 0]*V[:, 1] - X[:, 1]*V[:, 0])/L0.mean()), f'{(time.time()-t0)/s*1e3:.0f}ms', flush=True)
    np.savez(f'gal_{tag}.npz', X=np.array(F), L=np.array(Lz), L0=L0[sub], A=np.array(A), every=every)
if __name__ == '__main__': k = json.loads(sys.argv[1]); run(**k)
