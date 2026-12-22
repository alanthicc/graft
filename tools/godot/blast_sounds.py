"""The sounds of the random explosions (Pat, Dec 22 3:14 PM: the polished B). His own recordings lead (sx_small_kill, sx_big_enemy); under
them a crack, torn noise closing from bright to dark, a falling thump, a crackle, a rumble on the big ones and a short room. A few versions
of each, so no two kills in a row are the same; blasts.gd plays a small pop from a third set for every blast you see, left, middle or right.
sfx.gd gives each kind one slot: a new one takes over from the last.
usage: python3 tools/godot/blast_sounds.py     (writes godot/audio/sfx/blast/*.ogg)"""
import os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=44100; H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','godot','audio','sfx'); O=os.path.join(H,'blast'); os.makedirs(O,exist_ok=True)
def rec(f): return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',os.path.join(H,f+'.mp3'),'-ar',str(SR),'-ac','1','-f','f32le','-']),'f4').astype(float)
SM,BG=rec('sx_small_kill'),rec('sx_big_enemy')
flt=lambda x,k,f: sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
pitch=lambda x,r: np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def fade(x,ms=45): n=int(ms*SR/1000); x=x.copy(); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; return x
def shape(x,d,up): return x*(1+(up-1)*np.exp(-np.arange(len(x))/SR/d))
def boom(rg,dur,f0,f1,d,drive,click):
    n=int(dur*SR); t=np.arange(n)/SR; w=rg.normal(0,1,n); hi=flt(w,'high',1800*rg.uniform(.8,1.3))*env(n,.0006,.016*rg.uniform(.7,1.4)); out=np.zeros(n)
    for fc,dd,g in ((5200,.045,.9),(1900,.10,1.0),(620,.20,1.1)): out+=g*flt(w,'low',fc*rg.uniform(.85,1.2))*env(n,.0015,dd*d*rg.uniform(.85,1.2))/max(.08,np.sqrt(fc/SR*2))*.42
    return np.tanh(drive*(click*1.1*hi+.62*out+1.15*np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/(.045*d)))/SR)*env(n,.002,.13*d)))*.8
def crackle(rg,n,z):
    x=np.zeros(n)
    for _ in range(int(rg.integers(14,26)*z)+3): i=int(min(n-400,rg.exponential(.16*z+.03)*SR+.03*SR)); m=int(rg.integers(60,320)); x[i:i+m]+=rg.normal(0,1,m)*np.exp(-np.arange(m)/(m*.22))*rg.uniform(.2,1)
    return flt(flt(x,'high',900),'low',6500)
rs=np.random.default_rng(8); n_=int(.55*SR); IR=np.stack([flt(flt(rs.normal(0,1,n_),'low',2600),'high',180)*np.exp(-np.arange(n_)/SR/.13) for _ in (0,1)],1); IR[:int(.012*SR)]=0; IR/=np.sqrt((IR**2).sum(0))
def room(parts,T,dry=(),pan=0,tail=200):
    m=np.zeros(int(T*SR))
    for x,t,g in parts: i=int(t*SR); x=fade(x)[:len(m)-i]; m[i:i+len(x)]+=x*g
    a=(pan*.6+1)*np.pi/4; b=np.stack([m*np.cos(a),m*np.sin(a)],1)*1.414; w=np.stack([fftconvolve(b[:,c]*.5,IR[:,c])[:len(m)] for c in (0,1)],1); b=b+w*.55
    for x,t,g in dry: i=int(t*SR); x=fade(x,200)[:len(m)-i]; b[i:i+len(x)]+=(x*g)[:,None]
    f=int(tail*SR/1000); b[-f:]*=(np.cos(np.linspace(0,np.pi/2,f))**2)[:,None]; return b
S={}; rg=np.random.default_rng(14)
for i in range(8): S[f'small{i}']=room([(shape(pitch(SM,rg.uniform(.86,1.18)),.012,1.5),0,.62),(boom(rg,.40,rg.uniform(170,230),rg.uniform(58,76),rg.uniform(.55,.8),2.0,1.0),0,.34),(crackle(rg,int(.5*SR),.6),.05,.13)],.95)
for i in range(6):
    n=int(1.9*SR); q=np.tanh(flt(flt(rg.normal(0,1,n),'low',150),'high',30)*env(n,.09,.50)*7)
    S[f'big{i}']=room([(shape(pitch(BG,rg.uniform(.88,1.06)),.02,1.6),0,.78),(boom(rg,1.15,rg.uniform(135,165),rg.uniform(33,40),1.8,2.2,1.25),0,.50),(crackle(rg,int(1.1*SR),1.6),.10,.26)],2.2,[(q,.06,.27)],0,350)
for s,z in enumerate((.25,.5,.9)):
    for i in range(4):
        for p,pan in enumerate((-.8,0,.8)): S[f'pop{s}_{i}_{p}']=room([(flt(boom(rg,.09+.24*z,230-100*z,100-45*z,.26+.5*z,1.8,.95),'high',110),0,.15+.17*z)],.30+.35*z,(),pan,90)
pk=max(np.abs(x).max() for x in S.values()); g=.93/pk
for k,x in S.items():
    y=x*g; wavfile.write('/tmp/_b.wav',SR,(np.clip(y,-1,1)*32767).astype('i2')); subprocess.check_call(['ffmpeg','-v','error','-y','-i','/tmp/_b.wav','-c:a','libvorbis','-q:a','5',os.path.join(O,k+'.ogg')])
r=lambda x:np.sqrt((x[:int(.2*SR)]**2).mean()); print(len(S),'sounds, scale %.2f'%g,'| first 0.2 s: old small %.3f new small %.3f | old big %.3f new big %.3f'%(r(SM)*.85,np.mean([r(S[f"small{i}"]*g) for i in range(8)]),r(BG),np.mean([r(S[f"big{i}"]*g) for i in range(6)])))
