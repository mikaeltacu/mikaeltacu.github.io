"""Pattern speeds: power of the m-fold density in (radius, frequency), after the spirals are up."""
import numpy as np,sys,json
D=np.load(f'gal_{sys.argv[1]}.npz');X=D['X'];ev=float(D['every']);a,b=[int(float(v)/ev) for v in sys.argv[2:4]];re=np.arange(1,8.01,.25)
for m in (2,3,4):
    S=[]
    for q in range(a,min(b,len(X))):
        x=X[q].astype(np.float32);r=np.hypot(x[:,0],x[:,1]);i=np.digitize(r,re);t=np.exp(-1j*m*np.arctan2(x[:,1],x[:,0]));c=np.bincount(i,minlength=len(re)+1).clip(1);S.append((np.bincount(i,t.real,len(re)+1)+1j*np.bincount(i,t.imag,len(re)+1))/c)
    S=np.array(S)[:,1:-1];w=np.hanning(len(S))[:,None];F=np.abs(np.fft.fft(S*w,1024,axis=0))**2;om=-2*np.pi*np.fft.fftfreq(1024,ev)/m;P=(F*(re[:-1]+.125)).sum(1)
    o=[];Q=P.copy()
    for _ in range(3): k=Q.argmax();o.append(f'Op={om[k]:.3f} Rc={1/om[k] if om[k] else 0:.2f} P={Q[k]/P.max():.2f}');Q[np.abs(om-om[k])<.05]=0
    print('m',m,'power %.3g'%P.max(),' | '.join(o),'peak radius',re[F[P.argmax()].argmax()])
