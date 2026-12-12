import math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_dilation
D='/home/user/pship/'; BG=np.array([255,0,117.])/255
ANG=[-45,-30,-15,0,15,30,45]
SX, SY = 94/864, 125/1152          # picture px -> art px (render canvas), +1 for the outline pad
# ---- height map of the open body (same as ship_bank.py) to move the hips/nozzles with the bank ----
def key(path):
    s=np.array(Image.open(path).convert('RGB')).astype(np.float32)/255
    d=np.sqrt(((s-BG)**2).sum(-1))*255; return s, np.clip((d-40)/80,0,1)
wa=np.load('/home/user/p3cut/wa.npy'); wb=np.load('/home/user/p3cut/wb.npy')
sA,aA=key(D+'body_0.png'); sB,aB=key(D+'body_3.png')
core=((aA>.5)&~binary_dilation(wa,iterations=4))|((aB>.5)&~binary_dilation(wb,iterations=4))
def hm(src,al):
    m=al>.5; body=m&core; wing=m&~core
    db=np.clip(distance_transform_edt(body)/150,0,1); dw=np.clip(distance_transform_edt(wing)/30,0,1)
    det=gaussian_filter(src.mean(-1),3.5)-gaussian_filter(src.mean(-1),22)
    h=0.8*gaussian_filter(np.sqrt(db*(2-db))+0.22*np.sqrt(dw*(2-dw)),4)+0.45*det; h[~m]=0; return np.clip(h,0,None)/0.8
HM=gaussian_filter(hm(sA,aA),6)
ZK=1.6*864/5.92
def P(x,y,a):
    """picture point on the hull -> art px in the frame banked a degrees"""
    z=HM[int(y),int(x)]*ZK; r=math.radians(a)
    return 1+(432+(x-432)*math.cos(r)+z*math.sin(r))*SX, 1+y*SY
# ---- frames ----
import os
FR={(p,a):Image.open(f'{D}art/p{p if os.path.exists(f"{D}art/p{p}_{a:+03d}.png") else 0}_{a:+03d}.png').convert('RGBA') for p in range(4) for a in ANG}
FW,FH=FR[(0,0)].size
# ---- sash tails: own sprite each, rows shift sideways (whole art px) ----
T=Image.open(D+'tails_hi.png'); TA=np.array(T)
def tail_sprite(x0,x1):
    c=T.crop((x0,730,x1,1106)); w=round((x1-x0)*SX); h=round(376*SY)
    ca=np.array(c).astype(np.float32); rgb0=ca[...,:3]/255; d=np.sqrt(((rgb0-BG)**2).sum(-1))*255
    a=np.clip((d-40)/80,0,1)*(ca[...,3]>0); a3=np.maximum(a[...,None],.02); rgb0=np.clip((rgb0-BG*(1-a3))/a3,0,1)
    ins=a>.97; _,(iy,ix)=distance_transform_edt(~ins,return_indices=True); rgb0=rgb0[iy,ix]
    c=Image.fromarray(np.dstack([rgb0*255,a*255]).astype(np.uint8),'RGBA')
    rgb=np.array(c.convert('RGB').resize((w,h),Image.LANCZOS)); al=np.array(c.split()[3].resize((w,h),Image.BOX))>110
    o=np.zeros((h+2,w+2,4),np.uint8); o[1:-1,1:-1][al,:3]=rgb[al]; o[1:-1,1:-1][al,3]=255
    p=o[...,3]>0; q=np.pad(p,1); ring=(q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:])&~p; o[ring]=[12,14,18,255]
    return o
TL=tail_sprite(170,352); TR=tail_sprite(512,692)
TLx,TRx=170*SX,512*SX            # art x of each sprite's left edge (before the pad)
TROOT=(344,736),(520,738)
def draw_tail(img, spr, left, root_pic, a, lag, t, ph, mirror):
    rx,ry=P(root_pic[0],root_pic[1],a); x0=rx-(root_pic[0]*SX+1)+left
    h=spr.shape[0]; top=round(ry-2)
    px=img.load()
    for r in range(h):
        u=r/(h-1)
        dx=lag*u**1.5 + (0.6+1.6*u)*u*math.sin(t*2*math.pi*2.6-5.5*u+ph)
        xs=round(x0+dx)
        row=spr[r]
        for c in np.where(row[:,3]>0)[0]:
            X,Y=xs+c,top+r
            if 0<=X<img.width and 0<=Y<img.height: px[X,Y]=tuple(row[c])
# ---- trinket chain: verlet links between the hips, charms on short strings ----
BR=[(132,98,58),(92,68,40)]; DK=(46,34,22)
CHARMS={  # small sprites, (dx,dy,colour) from the hook point
 'tooth':[(0,0,(236,228,208)),(1,0,(236,228,208)),(0,1,(236,228,208)),(1,1,(188,174,144)),(0,2,(200,188,160)),(1,2,(150,138,112)),(0,3,(150,138,112))],
 'ring':[(-1,0,(150,112,64)),(0,0,(176,136,84)),(1,0,(150,112,64)),(-1,1,(118,86,48)),(1,1,(118,86,48)),(-1,2,(86,62,34)),(0,2,(86,62,34)),(1,2,(86,62,34))],
 'bead':[(0,0,(200,86,100)),(1,0,(150,40,58)),(0,1,(150,40,58)),(1,1,(96,22,36))],
 'pod':[(0,0,(226,218,196)),(-1,1,(226,218,196)),(0,1,(150,40,58)),(1,1,(200,188,160)),(-1,2,(200,188,160)),(0,2,(120,30,46)),(1,2,(170,158,130)),(0,3,(150,138,112))],
}
CH=[(4,'bead',2),(6,'tooth',4),(8,'ring',3),(10,'pod',6),(12,'bead',3)]
class Chain:
    def __init__(s):
        s.A=(350,612); s.B=(516,716); s.N=15
        a=P(*s.A,0); b=P(*s.B,0)
        s.p=np.array([[a[0]+(b[0]-a[0])*i/(s.N-1), a[1]+(b[1]-a[1])*i/(s.N-1)+4*math.sin(math.pi*i/(s.N-1))] for i in range(s.N)])
        s.q=s.p.copy(); s.L=1.45*math.hypot(b[0]-a[0],b[1]-a[1])/(s.N-1)
        s.c=[[s.p[i]+[0,l],s.p[i]+[0,l]] for i,_,l in CH]
    def step(s,a,acc,dt):
        g=np.array([-0.35*acc,60.0])     # "gravity" = drag behind the ship, plus the push of its sideways acceleration
        for arr in [s.p]+[cc for cc in s.c]:
            pass
        v=(s.p-s.q)*0.96; s.q=s.p.copy(); s.p=s.p+v+g*dt*dt
        A=np.array(P(*s.A,a)); B=np.array(P(*s.B,a))
        for _ in range(12):
            s.p[0]=A; s.p[-1]=B
            for i in range(s.N-1):
                d=s.p[i+1]-s.p[i]; L=np.hypot(*d)+1e-6; k=(L-s.L)/L*0.5
                if i>0: s.p[i]+=d*k
                if i+1<s.N-1: s.p[i+1]-=d*k
        s.p[0]=A; s.p[-1]=B
        for (i,_,l),cc in zip(CH,s.c):
            pv=(cc[0]-cc[1])*0.93; cc[1]=cc[0].copy(); cc[0]=cc[0]+pv+g*dt*dt
            d=cc[0]-s.p[i]; L=np.hypot(*d)+1e-6; cc[0]=s.p[i]+d/L*l
    def draw(s,img):
        px=img.load(); k=0
        def put(x,y,col):
            if 0<=x<img.width and 0<=y<img.height: px[x,y]=col+(255,)
        pts=[(round(x),round(y)) for x,y in s.p]
        for i in range(len(pts)-1):
            (x0,y0),(x1,y1)=pts[i],pts[i+1]; n=max(abs(x1-x0),abs(y1-y0),1)
            for j in range(n+1):
                x=round(x0+(x1-x0)*j/n); y=round(y0+(y1-y0)*j/n); put(x,y+1,DK); 
        for i in range(len(pts)-1):
            (x0,y0),(x1,y1)=pts[i],pts[i+1]; n=max(abs(x1-x0),abs(y1-y0),1)
            for j in range(n+1):
                x=round(x0+(x1-x0)*j/n); y=round(y0+(y1-y0)*j/n); put(x,y,BR[k%2]); k+=1
        for (i,nm,l),cc in zip(CH,s.c):
            x0,y0=pts[i]; x1,y1=round(cc[0][0]),round(cc[0][1])
            n=max(abs(x1-x0),abs(y1-y0),1)
            for j in range(1,n): put(round(x0+(x1-x0)*j/n),round(y0+(y1-y0)*j/n),BR[1])
            for dx,dy,col in CHARMS[nm]: put(x1+dx,y1+dy,col)
            put(x1+1,y1+len(CHARMS[nm])//2+1,DK) if nm!='ring' else None
# ---- flames ----
CY=[(12,42,44),(35,122,118),(63,200,204),(133,252,251),(220,255,254)]
def flame(img,cx,top,L,w):
    px=img.load()
    for y in range(L):
        t=1-y/max(L-1,1); half=max(1,round(w/2*(0.3+0.7*t)))
        for x in range(round(cx)-half,round(cx)+half):
            e=min(x-(round(cx)-half),round(cx)+half-1-x)
            k=1 if e==0 else (2 if e==1 or t<0.35 else (3 if e==2 or t<0.7 else 4))
            if 0<=x<img.width and 0<=top+y<img.height and px[x,top+y][3]==0: px[x,top+y]=CY[k]+(255,)
def ship(p,a,t,lag,chain,fl):
    img=Image.new('RGBA',(FW+40,FH+16),(0,0,0,0)); ox=20
    lay=Image.new('RGBA',img.size,(0,0,0,0))
    draw_tail(lay,TL,TLx+ox,TROOT[0],a,lag,t,0.0,False)
    draw_tail(lay,TR,TRx+ox,TROOT[1],a,lag,t,1.9,True)
    img.alpha_composite(lay); img.alpha_composite(FR[(p,a)],(ox,0))
    for cx in (365,504):
        X,Y=P(cx,965,a); fl_img=Image.new('RGBA',img.size,(0,0,0,0)); flame(img,X+ox,int(Y),fl,5)
    ch=Image.new('RGBA',img.size,(0,0,0,0)); chain.draw(ch); img.alpha_composite(ch,(ox,0))
    return img, ox
if __name__=='__main__':
    bgi=Image.open('/home/user/graft/art/pixel/bio_far.png').convert('RGBA'); bgi=bgi.resize((bgi.width//2,bgi.height//2),Image.NEAREST)
    Z=1; VW,VH=300,150; fps=30; frames=[]; close=[]
    # script: (t0,t1,vx target, focus)
    def ctrl(t):
        f=3.6<=t<5.9
        for t0,t1,v in ((0.7,1.5,1),(2.1,2.9,-1),(4.0,4.7,1),(4.9,5.6,-1)):
            if t0<=t<t1: return v,f
        return 0,f
    x=VW/2; vx=0; ang=0.0; lag=0.0; lv=0.0; hk=0.0; chain=Chain(); prevvx=0
    for n in range(int(6.6*fps)):
        t=n/fps; dt=1/fps; d,f=ctrl(t); vmax=95 if not f else 42
        nvx=d*vmax; acc=(nvx-vx)/dt; vx=nvx; x+=vx*dt
        tgt=45*vx/95; ang+=max(-220*dt,min(220*dt,tgt-ang))
        a=min(ANG,key=lambda q:abs(q-ang))
        # tails trail opposite the motion, spring with a little damping (one swing, then settles)
        lt=-vx*0.06; lv+=( (lt-lag)*60 - lv*9 )*dt; lag+=lv*dt
        hk=min(1,hk+dt*5) if f else max(0,hk-dt*5); p=round(hk*3)
        for _ in range(2): chain.step(a,acc/2,dt/2)
        s,ox=ship(p,a,t,lag,chain,9+2*((n//2)%2))
        fr=Image.new('RGBA',(VW,VH),(8,6,12,255))
        oy=int(t*14)%(bgi.height-VH); fr.alpha_composite(bgi.crop((60,bgi.height-VH-oy,60+VW,bgi.height-oy)))
        fr.alpha_composite(s,(round(x-FW/2-ox),VH-FH-14))
        cl=Image.new('RGBA',(140,FH+24),(10,8,14,255)); cl.alpha_composite(s,(70-FW//2-ox,10)); close.append(cl.convert('RGB'))
        fr=fr.resize((VW*Z,VH*Z),Image.NEAREST).convert('RGB'); frames.append(fr)
    frames[0].save(D+'bank2_preview.webp',save_all=True,append_images=frames[1:],duration=int(1000/fps),loop=0,lossless=True,method=4)
    close[0].save(D+'bank2_close.webp',save_all=True,append_images=close[1:],duration=int(1000/fps),loop=0,lossless=True,method=4)
    frames[40].save(D+'still2_40.png'); frames[130].save(D+'still2_130.png')
    print('webp',len(frames))
