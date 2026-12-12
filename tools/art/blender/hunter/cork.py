"""Stage-end corkscrew preview for the hunter ship: full roll frames every 15 degrees (with an underside), tails squash
and flip with the roll, chain shows only while the top faces up, stepped cyan flames grow into the afterburner."""
import math, numpy as np, glob, os
from PIL import Image
import preview2 as pv
exec(open('/home/user/pship/shrink.py').read().split("for f in sorted")[0])
D='/home/user/pship/'
for f in sorted(glob.glob(D+'roll/*.png')):
    a=int(os.path.basename(f)[3:-4]); shrink(f).save(f'{D}art/r_{a:+04d}.png')
RF={0:Image.open(D+'art/p0_+00.png').convert('RGBA')}
for a in range(-165,181,15):
    if a: RF[a]=Image.open(f'{D}art/r_{a:+04d}.png').convert('RGBA')
def rframe(a):
    a=((a+180)%360)-180; k=int(round(a/15))*15
    if k==-180: k=180
    return RF[k], k
def ship(a,t,lag,chain,fl):
    fr,k=rframe(a); FW,FH=fr.size
    img=Image.new('RGBA',(FW+40,FH+40),(0,0,0,0)); ox=20
    lay=Image.new('RGBA',img.size,(0,0,0,0))
    pv.draw_tail(lay,pv.TL,pv.TLx+ox,pv.TROOT[0],0,lag,t,0.0,False)
    pv.draw_tail(lay,pv.TR,pv.TRx+ox,pv.TROOT[1],0,lag,t,1.9,True)
    c=math.cos(math.radians(k)); cx=ox+FW/2
    if abs(c)<0.999:   # tails turn with the hull about its long axis: narrow, then flip
        L=np.array(lay); out=np.zeros_like(L)
        for x in range(L.shape[1]):
            xs=cx+(x+0.5-cx)/max(abs(c),0.08)*(1 if c>=0 else -1)
            xi=int(math.floor(xs))
            if 0<=xi<L.shape[1]: out[:,x]=L[:,xi]
        lay=Image.fromarray(out)
    img.alpha_composite(lay); img.alpha_composite(fr,(ox,0))
    for nx in (365,504):
        X,Y=pv.P(nx,965,k); pv.flame(img,X+ox,int(Y),fl,5+(2 if fl>14 else 0))
    if abs(k)<=45:
        ch=Image.new('RGBA',img.size,(0,0,0,0)); chain.draw(ch); img.alpha_composite(ch,(ox,0))
    return img,ox,k
if __name__=='__main__':
    VW,VH=150,300; fps=30; frames=[]
    bgi=Image.open('/home/user/graft/art/pixel/bio_far.png').convert('RGBA'); bgi=bgi.resize((bgi.width//2,bgi.height//2),Image.NEAREST)
    chain=pv.Chain(); lag=0; lv=0; a=0.0; y0=VH-70
    T_HOLD, T_CORK, T_FAST = 0.6, 2.6, 0.35
    for n in range(int((T_HOLD+T_CORK+T_FAST+0.6)*fps)):
        t=n/fps; dt=1/fps
        if t<T_HOLD: y=y0; turn=0; fl=9+2*((n//2)%2)
        elif t<T_HOLD+T_CORK:
            s=(t-T_HOLD)/T_CORK; turn=3.5*360*(s**1.8)               # slow then fast
            y=y0-VH/3*s*s; fl=12+round(6*s)+2*((n//2)%2)
        else:
            s=(t-T_HOLD-T_CORK)/T_FAST; turn=3.5*360+720*s
            y=y0-VH/3-(VH)*s*s*1.6; fl=26+3*((n//2)%2)
        dturn=turn-a; a=turn
        lt=6*math.copysign(min(1,abs(dturn)/40),dturn) if t>T_HOLD else 0; lv+=((lt-lag)*60-lv*9)*dt; lag+=lv*dt
        for _ in range(2): chain.step(0,0,dt/2)
        s_,ox,k=ship(a,t,lag,chain,fl)
        fr=Image.new('RGBA',(VW,VH),(8,6,12,255)); oy=int(t*14+(t>T_HOLD+T_CORK)*(t-T_HOLD-T_CORK)*400)%(bgi.height-VH)
        fr.alpha_composite(bgi.crop((100,bgi.height-VH-oy,100+VW,bgi.height-oy)))
        X=round(VW/2-s_.width/2); Y=round(y-60)
        tmp=Image.new('RGBA',(VW,VH),(0,0,0,0)); 
        if Y>-s_.height: tmp.paste(s_,(X,Y)); fr.alpha_composite(tmp)
        frames.append(fr.convert('RGB').resize((VW*2,VH*2),Image.NEAREST))
    frames[0].save(D+'cork_preview.webp',save_all=True,append_images=frames[1:]+[frames[0]]*20,duration=int(1000/fps),loop=0,lossless=True,method=4)
    print('ok',len(frames))
