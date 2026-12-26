# The scrape and the ring crack (scripts/scrape.gd): gz_grain<closeness>_<take>.wav and gz_crack<ring>.wav, synthesized. Run: python3 tools/godot/graze_sfx.py
import numpy as np,wave,os
R=44100;rng=np.random.default_rng(7);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../godot/audio/sfx')
def bp(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/R)
    return np.fft.irfft(F/(1+(lo/np.maximum(f,1))**6)/(1+(f/hi)**6),len(x))
def save(n,x):
    x=x/np.abs(x).max()*.95;w=wave.open(f'{OUT}/gz_{n}.wav','wb');w.setparams((1,2,R,0,'NONE',''));w.writeframes((x*32767).astype('<i2').tobytes());w.close()
# dry glass grains: a few tiny fractures plus short inharmonic rings
for lv,(lo,hi,dur,f0,ring) in enumerate([(2600,6500,.05,3600,.15),(3600,9500,.06,5000,.3),(4800,14000,.075,6700,.5)]):
    for v in range(4):
        n=int(R*dur);t=np.arange(n)/R;x=np.zeros(n)
        for j in range(5+3*lv):
            s=int(rng.uniform(0,.6)*n*(j>0));m=n-s
            x[s:]+=rng.normal(size=m)*np.exp(-t[:m]/rng.uniform(.0015,.005))*rng.uniform(.4,1)
        x=bp(x,lo,hi)
        for k in (1,1.37,1.83,2.21): x+=ring*.45*np.sin(2*np.pi*f0*k*rng.uniform(.94,1.06)*t)*np.exp(-t/rng.uniform(.006,.014))
        save(f'grain{lv}_{v}',x*np.minimum(1,(n-np.arange(n))/300))
for ri,(dur,low) in enumerate([(.24,130),(.34,95),(.5,65)]):
    n=int(R*dur);t=np.arange(n)/R
    x=2.2*bp(rng.normal(size=n),900,15000)*np.exp(-t/.006)          # the snap
    for j in range(14+10*ri):                                       # the arcs after it
        s=int(n*rng.beta(1,3.2));m=n-s
        x[s:]+=bp(rng.normal(size=m) if m>64 else np.zeros(m),1800,12000)*np.exp(-t[:m]/rng.uniform(.001,.005))*rng.uniform(.3,1.1)*np.exp(-s/R/(dur*.45)) if m>64 else 0
    gate=(np.sin(2*np.pi*110*t+3*np.sin(2*np.pi*23*t))>.3)
    x+=.5*bp(rng.normal(size=n)*gate,1200,8000)*np.exp(-t/(dur*.28))  # electric buzz
    x+=(.5+.35*ri)*np.sin(2*np.pi*(low*t+low*.03*(1-np.exp(-t/.03))))*np.exp(-t/(.05+.03*ri))
    save(f'crack{ri}',np.tanh(1.4*x/np.abs(x).max()*1.5)*np.minimum(1,(n-np.arange(n))/1500))
# RED: heat, not glass. gz_sear<closeness>_<take>: a low spitting hiss with no ring in it; gz_brand: the close one that pays, a short sear
rng=np.random.default_rng(11)
def spit(n,lo,hi,rate,t0,t1):
    x=np.zeros(n)
    for s in np.nonzero(rng.random(n)<rate/R)[0]:
        m=min(n-s,int(.02*R));q=np.arange(m)/R
        x[s:s+m]+=rng.normal(size=m)*np.exp(-q/rng.uniform(t0,t1))*rng.uniform(.3,1)
    return bp(x,lo,hi)
for lv,(lo,hi,dur) in enumerate([(350,1500,.13),(450,2300,.16)]):
    for v in range(4):
        n=int(R*dur);t=np.arange(n)/R
        x=bp(rng.normal(size=n),lo,hi)*.55+spit(n,lo,hi*1.3,260+240*lv,.001,.004)*1.3
        x=x/np.abs(x).max()+.35*np.sin(2*np.pi*(150-30*lv)*t)*np.exp(-t/.04)
        save(f'sear{lv}_{v}',x*np.minimum(1,t/.008)*np.exp(-t/(dur*.45))*np.minimum(1,(n-np.arange(n))/500))
n=int(R*.34);t=np.arange(n)/R      # a short sear with only a soft knock under it (Pat, Dec 26: the first, with a deep thump, was "way to heavy loud")
x=bp(rng.normal(size=n),700,3200)*np.exp(-t/.075)*(1+.4*np.sin(2*np.pi*31*t))
x=x/np.abs(x).max()*.8+spit(n,800,3600,420,.001,.004)*np.exp(-t/.1)*.7
x+=.22*np.sin(2*np.pi*(150*t+1.2*(1-np.exp(-t/.02))))*np.exp(-t/.03)
save('brand',x*np.minimum(1,t/.004)*np.minimum(1,(n-np.arange(n))/2000))
