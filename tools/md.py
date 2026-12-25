import numpy as np, sys, json
from numba import njit, prange
@njit
def cells(x,L,rc):
    n=x.shape[0]; m=max(3,int(L/rc)); head=-np.ones((m,m,m),np.int64); nxt=-np.ones(n,np.int64)
    for i in range(n):
        c=(x[i]/L*m).astype(np.int64)%m
        nxt[i]=head[c[0],c[1],c[2]]; head[c[0],c[1],c[2]]=i
    return head,nxt,m
@njit
def neigh(x,L,rl,mx):
    n=x.shape[0]; head,nxt,m=cells(x,L,rl); nn=np.zeros(n,np.int64); nl=np.zeros((n,mx),np.int32)
    for i in range(n):
        c=(x[i]/L*m).astype(np.int64)%m
        for a in range(-1,2):
            for b in range(-1,2):
                for d in range(-1,2):
                    j=head[(c[0]+a)%m,(c[1]+b)%m,(c[2]+d)%m]
                    while j>=0:
                        if j!=i:
                            r2=0.
                            for k in range(3):
                                h=x[i,k]-x[j,k]; h-=L*np.rint(h/L); r2+=h*h
                            if r2<rl*rl: nl[i,nn[i]]=j; nn[i]+=1
                        j=nxt[j]
    return nl,nn
@njit(parallel=True,fastmath=True)
def f_lj(x,L,nl,nn,rc):
    n=x.shape[0]; F=np.zeros((n,3)); U=np.zeros(n); sh=4*(rc**-12-rc**-6)
    for i in prange(n):
        for q in range(nn[i]):
            j=nl[i,q]; dx=x[i,0]-x[j,0]; dy=x[i,1]-x[j,1]; dz=x[i,2]-x[j,2]
            dx-=L*np.rint(dx/L); dy-=L*np.rint(dy/L); dz-=L*np.rint(dz/L); r2=dx*dx+dy*dy+dz*dz
            if r2<rc*rc:
                s=1/r2; s6=s*s*s; g=24*s*s6*(2*s6-1); F[i,0]+=g*dx; F[i,1]+=g*dy; F[i,2]+=g*dz; U[i]+=2*(s6*s6-s6)-sh/2
    return F,U
# Cleri & Rosato (1993) second-moment tight-binding, Al
A,XI,P,Q,R0=0.1221,1.316,8.612,2.516,4.05/np.sqrt(2)
@njit(fastmath=True)
def tap(r,r1,r2):
    if r<r1: return 1.,0.
    if r>=r2: return 0.,0.
    t=(r-r1)/(r2-r1); return 1-t*t*t*(10-15*t+6*t*t), -30*t*t*(1-t)*(1-t)/(r2-r1)
@njit(parallel=True,fastmath=True)
def f_al(x,L,nl,nn,rc):
    n=x.shape[0]; rho=np.zeros(n); U=np.zeros(n); F=np.zeros((n,3)); r1=rc-0.8
    for i in prange(n):
        for q in range(nn[i]):
            j=nl[i,q]; r2=0.
            for k in range(3):
                h=x[i,k]-x[j,k]; h-=L*np.rint(h/L); r2+=h*h
            if r2<rc*rc:
                r=np.sqrt(r2); s,_=tap(r,r1,rc); rho[i]+=XI*XI*np.exp(-2*Q*(r/R0-1))*s; U[i]+=A*np.exp(-P*(r/R0-1))*s
        U[i]-=np.sqrt(rho[i])
    for i in prange(n):
        for q in range(nn[i]):
            j=nl[i,q]; dx=x[i,0]-x[j,0]; dy=x[i,1]-x[j,1]; dz=x[i,2]-x[j,2]
            dx-=L*np.rint(dx/L); dy-=L*np.rint(dy/L); dz-=L*np.rint(dz/L); r2=dx*dx+dy*dy+dz*dz
            if r2<rc*rc:
                r=np.sqrt(r2); s,ds=tap(r,r1,rc); er=A*np.exp(-P*(r/R0-1)); eb=XI*XI*np.exp(-2*Q*(r/R0-1))
                dv=2*(er*ds-P/R0*er*s)-0.5*(1/np.sqrt(rho[i])+1/np.sqrt(rho[j]))*(eb*ds-2*Q/R0*eb*s)
                g=-dv/r; F[i,0]+=g*dx; F[i,1]+=g*dy; F[i,2]+=g*dz
    return F,U
def run(ff,x,v,L,m,dt,steps,Tf,gam,rc,skin,mx,every,kB=1.,seed=1):
    """BAOAB Langevin. Tf(step)=target T"""
    rng=np.random.default_rng(seed); nl,nn=neigh(x%L,L,rc+skin,mx); x0=x.copy(); F,U=ff(x%L,L,nl,nn,rc); X=[];S=[]
    for s in range(steps+1):
        if s%every==0:
            X.append((x%L).astype(np.float32)); S.append((s*dt,Tf(s),m*(v**2).sum()/(3*len(x)*kB),U.sum()/len(x)))
        v+=.5*dt*F/m; x+=.5*dt*v
        if gam>0:
            c=np.exp(-gam*dt); v=c*v+np.sqrt((1-c*c)*kB*Tf(s)/m)*rng.standard_normal(v.shape)
        x+=.5*dt*v
        if ((x-x0)**2).sum(1).max()>(skin/2)**2: nl,nn=neigh(x%L,L,rc+skin,mx); x0=x.copy(); assert nn.max()<mx
        F,U=ff(x%L,L,nl,nn,rc); v+=.5*dt*F/m
    return np.array(X),np.array(S)
@njit
def clusters(x,L,rc):
    nl,nn=neigh(x,L,rc,64); n=len(x); lab=-np.ones(n,np.int64); st=np.zeros(n,np.int64); size=[0]; size.pop()
    for i in range(n):
        if lab[i]<0:
            c=len(size); lab[i]=c; t=1; st[0]=i; k=0
            while t:
                t-=1; a=st[t]; k+=1
                for q in range(nn[a]):
                    j=nl[a,q]
                    if lab[j]<0: lab[j]=c; st[t]=j; t+=1
            size.append(k)
    return lab,np.array(size)
def lattice_al(m,a): 
    b=np.array([[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]]); g=np.stack(np.meshgrid(*[range(m)]*3,indexing='ij'),-1).reshape(-1,3); return ((g[:,None]+b).reshape(-1,3)+.25)*a
if __name__=='__main__':
    rng=np.random.default_rng(3); w=sys.argv[1]
    if w=='check':
        a=4.05; x=lattice_al(6,a); L=6*a
        for rc in (6.5,7.5):
            for aa in (3.95,4.0,4.05,4.1):
                y=lattice_al(6,aa); nl,nn=neigh(y,6*aa,rc+.3,200); print(rc,aa,f_al(y,6*aa,nl,nn,rc)[1].mean())
        x=x+rng.normal(0,.1,x.shape); nl,nn=neigh(x%L,L,7,200); F,U=f_al(x%L,L,nl,nn,6.5); h=1e-5;y=x.copy();y[5,1]+=h;z=x.copy();z[5,1]-=h
        print('force',F[5,1],-(f_al(y%L,L,nl,nn,6.5)[1].sum()-f_al(z%L,L,nl,nn,6.5)[1].sum())/2/h)
        fs=1.0/10.1805057; m=26.9815  # A, eV, amu: t unit 10.18 fs
        X,S=run(f_al,lattice_al(6,a),rng.normal(0,np.sqrt(8.617e-5*600/m),x.shape),L,m,1*fs,3000,lambda s:0,0,6.5,.6,220,300,8.617e-5); H=1.5*8.617e-5*S[:,2]+S[:,3]; print('NVE drift eV/atom',H-H[0], S[:,2])
    if w=='lj':
        N=4000; L=(N/.03)**(1/3); g=int(np.ceil(N**(1/3))); x=np.stack(np.meshgrid(*[np.arange(g)]*3),-1).reshape(-1,3)[:N]*(L/g)+.5
        dt=.005; hot=2000; ramp=60000; tot=170000
        T=lambda s:1.6 if s<hot else max(.45,1.6-1.15*(s-hot)/ramp)
        X,S=run(f_lj,x.astype(float),rng.normal(0,1.26,(N,3)),L,1.,dt,tot,T,.1,2.5,.6,140,500)
        np.savez('lj.npz',X=X,S=S,L=L)
        for i in range(0,len(X),20):
            l,z=clusters(X[i].astype(float),L,1.5); z2=z[z>=10]; print(S[i].round(3),'n10',len(z2),'max',z.max(),'mono',(z==1).sum())
    if w=='al':
        a=4.05; M=8; x=lattice_al(M,a); L=M*a; fs=1/10.1805057; m=26.9815; kB=8.617e-5
        tot=24000; T=lambda s:300 if s<1500 else min(11604,300+(11304)*(s-1500)/19000)
        X,S=run(f_al,x,rng.normal(0,np.sqrt(kB*300/m),x.shape),L,m,1*fs,tot,T,.02*10.18/10,6.5,.6,220,80,kB)
        np.savez('al.npz',X=X,S=S,L=L); print(S[::25].round(3))
