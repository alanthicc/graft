import numpy as np, wave, sys
SR=44100
def save(p,x):
    x=x/np.max(np.abs(x))*0.9
    w=wave.open(p,'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
rng=np.random.default_rng(7)
out=sys.argv[1]
# tl_surge: the T3 aura coming up: a deep sub drop (90 -> 38 Hz) with a hard transient, a rising airy swell, a crackle tail
t=np.arange(int(SR*0.9))/SR
f=38+52*np.exp(-t*7); ph=2*np.pi*np.cumsum(f)/SR
sub=np.sin(ph)*np.exp(-t*3.2)
body=np.sin(2*ph)*0.35*np.exp(-t*6)
click=rng.normal(0,1,len(t))*np.exp(-t*120)*0.8
n=rng.normal(0,1,len(t)); n=np.convolve(n,np.ones(24)/24,'same')
swell=n*np.clip(t/0.18,0,1)*np.exp(-np.clip(t-0.18,0,None)*5)*1.2
crack=(rng.random(len(t))<0.004)*rng.normal(0,1,len(t))*np.exp(-t*4)*1.5
x=sub*1.0+body+click+swell*0.5+crack
x=np.tanh(x*1.6)
save(out+'/tl_surge.wav',x)
# tl_hum: one low throb of the T3 aura (played on a 0.42 s beat while it is up)
t=np.arange(int(SR*0.46))/SR
env=np.sin(np.pi*np.clip(t/0.46,0,1))**1.5
ph=2*np.pi*55*t+0.6*np.sin(2*np.pi*7*t)
x=(np.sin(ph)+0.4*np.sin(2*ph)+0.15*np.sin(3*ph))*env
save(out+'/tl_hum.wav',np.tanh(x*1.3))
# sh_shing: SHEAR's sword coming up on Focus: a metallic ring (inharmonic partials) over a fast noise swish
t=np.arange(int(SR*0.7))/SR
ring=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for a,f,d in ((1.0,1870,5),(0.7,2630,7),(0.5,3410,9),(0.35,4920,12),(0.3,940,4)))
n=rng.normal(0,1,len(t)); n=n-np.convolve(n,np.ones(6)/6,'same')
sw=n*np.exp(-((t-0.035)/0.03)**2)*1.4
thump=np.sin(2*np.pi*(70+60*np.exp(-t*30))*t)*np.exp(-t*14)*0.8
save(out+'/sh_shing.wav',np.tanh((ring*0.6+sw+thump)*1.2))
