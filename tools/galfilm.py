"""Film of gal.py: face-on view with the edge-on view above. python galfilm.py [test]
"""
import numpy as np, sys, subprocess, json, scipy.ndimage as nd
W, H1, R = 800, 116, 9.6; BLUE = np.array([38, 70, 196.]); RED = np.array([214, 58, 24.])
D = np.load('gal_G.npz'); X = D['X']; L0 = D['L0'].astype(float); n = X.shape[1]; Rc = 4.07 # corotation of the three-armed wave, from galspeed.py
hot = np.abs(L0 - Rc) < .06; hot &= np.cumsum(hot) <= 1300; nf = len(X)
def ink(cnt, s): return np.arcsinh(cnt/s)
def pan(x, y, hx, hy, w, h):
    c = np.histogram2d(y, x, (h, w), ((-hy, hy), (-hx, hx)))[0]; return c[::-1]
def dots(x, y, hx, hy, w, h):
    m = np.zeros((h, w)); i = ((x + hx)/2/hx*w).astype(int); j = ((hy - y)/2/hy*h).astype(int)
    for a in (0, 1, 2):
        for b in (0, 1, 2): k = (i + a >= 0) & (i + a < w) & (j + b >= 0) & (j + b < h); m[j[k] + b, i[k] + a] = 1
    return m
def frame(q):
    x = X[q].astype(np.float32); g = nd.gaussian_filter; hz = R*H1/W; out = []
    for (a, b, hy, h, s) in ((0, 2, hz, H1, 9.), (0, 1, R, W, .55)):
        d = g(pan(x[:, a], x[:, b], R, hy, W, h), 1.15); t = .5*ink(d, s*n/220000); e = dots(x[hot, a], x[hot, b], R, hy, W, h)[..., None]
        im = np.exp(t[..., None]*np.log(BLUE/255)); im = im*(1 - .85*e) + .85*e*RED/255; out.append(im)
    return (np.concatenate(out)*258).clip(0, 255).astype(np.uint8)
if __name__ == '__main__':
    if len(sys.argv) > 1:
        from PIL import Image; k = np.linspace(0, nf - 1, 10).astype(int); f = [frame(q)[::2, ::2] for q in k]; Image.fromarray(np.concatenate([np.concatenate(f[:5], 1), np.concatenate(f[5:], 1)])).save('m.png'); print(k)
    else:
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{W+H1}', '-r', '20', '-i', '-', '-c:v', 'libx264', '-crf', '33', '-preset', 'slow', '-vf', 'scale=640:-2:flags=area', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '../media/galaxy.mp4'], stdin=subprocess.PIPE)
        from multiprocessing import get_context
        with get_context('fork').Pool(4) as pool:
            for f in pool.imap(frame, range(nf), 4): p.stdin.write(f.tobytes())
        p.stdin.close(); p.wait()
