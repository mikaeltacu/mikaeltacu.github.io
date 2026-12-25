import numpy as np, sys, subprocess, json
from numba import njit
from md import clusters, neigh
W=720; SS=2; w=sys.argv[1]; test=len(sys.argv)>2
BG=np.array([255,255,255.]); BLUE=np.array([38,70,196.]); RED=np.array([226,72,38.]); PALE=np.array([176,190,226.]); INK=np.array([52,40,110.])
@njit(fastmath=True)
def draw(P,C,R,fog,n,bg):
    img=np.empty((n,n,3),np.float32); img[:]=bg; zb=np.full((n,n),-1e9,np.float32)
    for i in range(len(P)):
        x,y,z=P[i]; r=R[i]
        for a in range(max(0,int(y-r)),min(n,int(y+r)+2)):
            for b in range(max(0,int(x-r)),min(n,int(x+r)+2)):
                dx=(b-x)/r; dy=(a-y)/r; q=dx*dx+dy*dy
                if q<1:
                    h=np.sqrt(1-q); zz=z+h*r
                    if zz>zb[a,b]:
                        zb[a,b]=zz; l=max(0.,-.45*dx-.6*dy+.66*h); s=.62+.42*l; sp=.35*max(0.,l)**24; rim=1. if q<.86 else .8
                        for k in range(3):
                            c=min(255.,C[i,k]*s*rim)+sp*200; img[a,b,k]=min(255.,(1-fog[i])*min(c,255.)+fog[i]*bg[k])
    return img
D=np.load(w+'.npz'); X=D['X']; S=D['S']; L=float(D['L']); n=W*SS; nf=len(X)
def cam(x,th,tilt,rad):
    c=x-L/2; ct,st=np.cos(th),np.sin(th); a=ct*c[:,0]+st*c[:,2]; b=-st*c[:,0]+ct*c[:,2]; y=c[:,1]*np.cos(tilt)-b*np.sin(tilt); z=c[:,1]*np.sin(tilt)+b*np.cos(tilt)
    dist=3.4*L; f=dist/(dist-z); s=n*(.68 if w=='lj' else .62)/L
    P=np.stack([n/2+a*f*s,n/2-y*f*s,z*s],1); return P,rad*s*f,np.clip(.42*(.5-z/(1.3*L)),0,.62)
def col_lj(x):
    lab,z=clusters(x.astype(float),L,1.5); k=z[lab]; u=np.clip(np.log(k/8.)/np.log(50.),0,1)[:,None]
    c=np.where(u<.5,BLUE+(INK-BLUE)*u*2,INK+(RED-INK)*(u*2-1)); q=np.clip((k-1)/9.,0,1)[:,None]
    z10=z[z>=10]; return PALE+(c-PALE)*q, [int(len(z10)), float((z10**(1/3)).mean()) if len(z10) else 0, int(z.max())]
def csp(x):
    nl,nn=neigh(x.astype(float),L,4.6,90); o=np.zeros(len(x))
    for i in range(len(x)):
        d=x[nl[i,:nn[i]]]-x[i]; d-=L*np.rint(d/L); r=(d**2).sum(1); d=d[np.argsort(r)[:12]]
        p=((d[:,None]+d[None])**2).sum(-1); p[np.diag_indices(len(d))]=1e9; o[i]=np.sort(p[np.triu_indices(len(d))])[:6].sum()/(2*(d**2).sum())
    return o
def gr(xs,nb=90,rm=9.):
    h=0
    for x in xs:
        d=x[:,None]-x[None]; d-=L*np.rint(d/L); r=np.sqrt((d**2).sum(-1))[np.triu_indices(len(x),1)]; h=h+np.histogram(r,nb,(0,rm))[0]
    e=np.linspace(0,rm,nb+1); N=len(xs[0]); return h/len(xs)/(N*(N-1)/2)*L**3/(4/3*np.pi*np.diff(e**3))
idx=[20,120,180,nf-1] if test and w=='lj' else [5,120,170,nf-1] if test else range(nf)
if not test:
    base=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{W}','-r','25','-i','-']
    p=subprocess.Popen(base+['-c:v','libx264','-crf','30','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',f'../media/{w}.mp4'],stdin=subprocess.PIPE)
stat=[]; prev=None
for i in idx:
    x=X[i]
    if w=='lj': C,s=col_lj(x); stat.append([float(S[i,0]),float(S[i,1])]+s); rad=.56
    else:
        ii=range(max(0,i-2),min(nf,i+3)); xm=x  # order parameter smoothed over neighbouring frames
        o=csp(x); prev=o if prev is None or test else .75*prev+.25*o; u=np.clip((prev-.010)/.038,0,1)[:,None]; C=np.where(u<.5,BLUE+(INK*1.3-BLUE)*u*2,INK*1.3+(RED-INK*1.3)*(u*2-1)); rad=1.25; stat.append([float(S[i,0]/ (10.1805057/1000)**-1),float(S[i,1]),float(S[i,2]),float(prev.mean())])
    P,R,fog=cam(x,.35+i*.0032,.32,rad); im=draw(P,C,R,fog,n,BG); im=im.reshape(W,SS,W,SS,3).mean((1,3)).astype(np.uint8)
    if test:
        from PIL import Image; Image.fromarray(im).save(f't_{w}_{i}.png')
    else: p.stdin.write(im.tobytes())
if test: print(stat)
else:
    p.stdin.close(); p.wait(); r=lambda a:[[float(f'{v:.4g}') for v in y] for y in a]; out={'fps':25,'series':r(stat)}
    if w=='al': out['gr_dr']=.1; out['gr']=[[round(float(v),2) for v in gr(X[max(0,i-2):i+3])] for i in range(0,nf,4)]; out['gr_every']=4
    json.dump(out,open(f'../media/{w}.json','w'),separators=(',',':'))
