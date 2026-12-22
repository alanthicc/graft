"""The random explosions (Pat, Dec 22 1:40 to 2:43 PM). Bakes a box of parts, never whole explosions: single blasts and the smoke each
leaves, in eight sizes and a few shapes each, all made from Pat's Gemini fireballs (several balls of different size, turn and
age boiling through each other, over-exposed at birth, ripped open at the end). godot/scripts/blasts.gd rolls a new explosion from
them for every kill. Also each enemy's body points (rig.py: read from its own picture), so a blast can run along the body; an enemy
that is not in the list works too, from its hit circles.
usage: python3 tools/art/fx/blasts/bake.py [fire] [points]"""
import sys, os, json, numpy as np, cv2
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','..')
from PIL import Image
SHEETS=('round_blast_gemini_v2','arm_blast_gemini_v1','long_blast_gemini_v1')      # Pat's Gemini fires: the round one (Dec 19), the lopsided one with arms and the long one (Dec 22)
def cells(name):
    S=np.asarray(Image.open(os.path.join(ROOT,'art','gen','fx',name+'.png')).convert('RGB')).astype('f4'); M=np.array([255,0,255],'f4'); a=np.clip(1-(S[...,2]-S[...,1])/255,0,1); a[a<.06]=0; fg=np.clip((S-(1-a[...,None])*M)/np.maximum(a[...,None],1e-3),0,255)
    C=[np.dstack([fg,a*255]).astype('f4')[(i//4)*256:(i//4)*256+256,(i%4)*256:(i%4)*256+256] for i in range(16)]; y,x=np.mgrid[:256,:256]
    return C,[((x*c[...,3]).sum()/c[...,3].sum(),(y*c[...,3]).sum()/c[...,3].sum()) for c in C],[2*np.sqrt((c[...,3]>128).sum()/np.pi) for c in C]
SRC=[cells(n) for n in SHEETS]
def noise(rg,n,s): return cv2.resize(rg.random((s+3,s+3)).astype('f4'),(n+8,n+8),interpolation=cv2.INTER_CUBIC)[4:n+4,4:n+4]
_b={}
def ball(src,k,X,Y,ang,fl,sh=0):
    C,CC,_=SRC[sh]
    t=np.radians(ang); xs=(X*np.cos(t)-Y*np.sin(t))*(-1 if fl else 1); ys=X*np.sin(t)+Y*np.cos(t)
    return cv2.remap(C[src],(xs*k+CC[src][0]).astype('f4'),(ys*k+CC[src][1]).astype('f4'),cv2.INTER_LINEAR,borderValue=0)
def burst(v,size):
    """one blast: a few painted fireballs of different size and age boiling through each other, so every v has its own outline.
    Hot at once, swelling fast, then ripped open from inside. No smoke, nothing drawn: only the painted fire and its light."""
    size=int(size)
    if (v,size) in _b: return _b[v,size]
    rg=np.random.default_rng(1000+v); z=3; n=int(size*2.2)|1; N=n*z; out=[]; m=int(rg.integers(3,6)); lean=rg.random()*6.283
    dx,dy=noise(rg,N,4)-.5,noise(rg,N,4)-.5; tear=.55*noise(rg,N,8)+.45*noise(rg,N,20); tear=(tear-tear.min())/(tear.max()-tear.min())
    P=[(0,0,rg.uniform(.62,.80),rg.random()*360,rg.random()<.5,0,v%len(SRC))]
    for q in range(m): a=lean+rg.normal(0,1.5); R=rg.uniform(.20,.40); P.append((np.cos(a)*R,np.sin(a)*R,rg.uniform(.34,.60),rg.random()*360,rg.random()<.5,int(rg.integers(0,2)),int(rg.integers(len(SRC)))))
    P=[P[0]]+sorted(P[1:],key=lambda p:-p[2])
    for i in range(10):
        w=[.66,.88,.99,1.03,1.06,1.09,1.12,1.15,1.18,1.2][i]*size*z; Y,X=np.mgrid[:N,:N].astype('f4'); X-=N/2; Y-=N/2; X+=dx*size*z*.05; Y+=dy*size*z*.05
        rgb=np.zeros((N,N,3),'f4'); al=np.zeros((N,N),'f4')
        for px,py,s,an,fl,late,sh in P:
            sc=max(0,i-late); src=[1,2,3,4,4,5,5,6,6,6][sc]; e=[.55,.85,1,1.05,1.1,1.14,1.18,1.2,1.22,1.24][i]
            if i<late: continue
            q=ball(src,SRC[sh][2][src]/(w*s),X-px*e*size*z,Y-py*e*size*z,an+i*2,fl,sh); b=np.clip((q[...,3]/255-.25)/.5,0,1); hotk=q[...,:3].max(-1)/255; b=b*np.where(al>.5,np.clip((hotk-.25)*2.2,0,1),1); rgb=rgb*(1-b[...,None])+q[...,:3]*b[...,None]; al=np.maximum(al,b)
        sat=(rgb.max(-1)-rgb.min(-1))/np.maximum(rgb.max(-1),1); lum=rgb.max(-1)/255; soft=cv2.GaussianBlur((lum*np.clip(sat*1.3,0,1)).astype('f4'),(0,0),max(1.5,size*z*.03)); g=[1.75,1.42,1.22,1.12,1.06,1.0,.96,.9,.8,.68][i]; x=(rgb/255)**1.28*g; ov=np.maximum(x-1,0).sum(-1,keepdims=True); rgb=255*np.clip(x+ov*.35,0,1)
        keep=al>.5
        if i>=4: e=[.10,.27,.45,.62,.76,.88][i-4]; keep&=(tear*.70+soft*.60)>e; rgb=np.where(((sat<.42)&(lum<.55))[...,None],np.array([112,34,20.]),rgb)      # grey is smoke; pale and bright is the hottest fire
        p=np.dstack([rgb*keep[...,None],keep*255.]).astype('f4'); p=cv2.resize(p,(n,n),interpolation=cv2.INTER_AREA); a2=p[...,3]/255; col=p[...,:3]/np.maximum(a2[...,None],1e-3)
        col=np.clip(col+.28*(col-cv2.GaussianBlur(col,(0,0),1.0)),0,255); o=np.dstack([col,(a2>.5)*255.]).astype('f4'); out.append(o); dk=(o[...,3]>0)&(o[...,:3].max(-1)<70); o[dk,:3]=np.array([92,26,18.])      # no black specks
    _b[v,size]=out; return out
_s={} 
SMK=np.array([(9,7,11),(17,13,18),(27,21,28),(42,34,41),(62,52,58)],float)
def puff(v,size):
    """twelve frames of the painted smoke the fire leaves: dark, lit from inside for a moment, torn from the start, thinning as it drifts"""
    size=int(size)
    if (v,size) in _s: return _s[v,size]
    rg=np.random.default_rng(7000+v); z=3; n=int(size*2.1)|1; N=n*z; out=[]; lean=rg.random()*6.283; dx,dy=noise(rg,N,4)-.5,noise(rg,N,4)-.5; tear=.8*noise(rg,N,5)+.2*noise(rg,N,12); tear=(tear-tear.min())/(tear.max()-tear.min())
    P=[(0,0,rg.uniform(.55,.75),rg.random()*360,rg.random()<.5,v%len(SRC))]
    for q in range(int(rg.integers(3,5))): a=lean+rg.normal(0,1.4); R=rg.uniform(.22,.44); P.append((np.cos(a)*R,np.sin(a)*R,rg.uniform(.32,.55),rg.random()*360,rg.random()<.5,int(rg.integers(len(SRC)))))
    for i in range(12):
        u=i/11; src=[7,8,8,9,9,10,10,10,11,11,12,12][i]; w=(1.02+.42*u)*size*z; e=1.0+.55*u; Y,X=np.mgrid[:N,:N].astype('f4'); X-=N/2; Y-=N/2; X+=dx*size*z*(.10+.10*u); Y+=dy*size*z*(.10+.10*u); L=np.zeros((N,N),'f4'); al=L.copy(); H=L.copy()
        for px,py,s,an,fl,sh in P:
            q=ball(src,SRC[sh][2][9]/(w*s),X-px*e*size*z,Y-py*e*size*z,an+i*3,fl,sh); b=np.clip((q[...,3]/255-.2)/.5,0,1); l=q[...,:3].mean(-1)/255; h=np.clip((q[...,0]-q[...,2]-40)/140,0,1); L=L*(1-b)+l*b; H=H*(1-b)+h*b; al=np.maximum(al,b)
        x=np.clip(L*3.0,0,.999)*4; k=x.astype(int); k=np.clip(k,0,3); f=(x-k)[...,None]; rgb=SMK[k]*(1-f)+SMK[k+1]*f; hot=(H*np.interp(i,[0,2,5],[1,.7,0]))[...,None]; rgb=rgb*(1-hot)+np.array([205,66,24.])*hot
        keep=(al>.5)&(tear>(.12+.62*u**1.2)); p=np.dstack([rgb*keep[...,None],keep*255.]).astype('f4'); p=cv2.resize(p,(n,n),interpolation=cv2.INTER_AREA); a2=p[...,3]/255; out.append(np.dstack([p[...,:3]/np.maximum(a2[...,None],1e-3),(a2>.5)*255.*np.interp(u,[0,.35,1],[.95,.85,.0])]))
    _s[v,size]=out; return out

SIZES={16:(6,4),22:(8,4),30:(8,4),40:(8,4),54:(8,4),72:(6,4),96:(6,3),126:(4,2)}      # size: (fires, smokes); the game turns and mirrors each, so x8
OUT=os.path.join(ROOT,'godot','art','blast'); AW=2048
def bake():
    items=[]
    for size,(nf,ns) in SIZES.items():
        for v in range(nf):
            for i,f in enumerate(burst(v+size,size)): items.append((f'f{size}_{v}_{i}',f))
        for v in range(ns):
            for i,f in enumerate(puff(v+size,size)): items.append((f's{size}_{v}_{i}',f))
    for R in (24,48,80,128):                                          # the light: white-hot to ember, in even steps, no disc edge
        y,x=np.mgrid[-R:R+1,-R:R+1]; k=np.clip(1-np.hypot(x,y)/R,0,1); c=np.stack([np.full(k.shape,255.),118+134*k**1.6,40+195*k**2.6],-1); items.append((f'g{R}',np.dstack([c,255*k**1.9])))
    boxes={}; pack=[]
    for n,f in items:
        f=np.clip(f,0,255).round().astype('u1'); yy,xx=np.where(f[...,3]>0); c=f.shape[0]//2
        if not len(yy): continue
        y0,y1,x0,x1=yy.min(),yy.max()+1,xx.min(),xx.max()+1; pack.append((n,f[y0:y1,x0:x1],x0-c,y0-c))
    pack.sort(key=lambda p:-p[1].shape[0]); sheets=[]; cur=None
    for n,f,ox,oy in pack:
        h,w=f.shape[:2]
        if cur is None or (cur[1]+w+1>AW and cur[2]+cur[3]+h+1>AW): cur=[np.zeros((AW,AW,4),'u1'),0,0,0]; sheets.append(cur)
        if cur[1]+w+1>AW: cur[1]=0; cur[2]+=cur[3]+1; cur[3]=0
        if cur[2]+h>AW: cur=[np.zeros((AW,AW,4),'u1'),0,0,0]; sheets.append(cur)
        cur[0][cur[2]:cur[2]+h,cur[1]:cur[1]+w]=f; boxes[n]=[len(sheets)-1,cur[1],cur[2],w,h,int(ox),int(oy)]; cur[1]+=w+1; cur[3]=max(cur[3],h)
    os.makedirs(OUT,exist_ok=True)
    for i,q in enumerate(sheets): Image.fromarray(q[0][:min(AW,q[2]+q[3]+1)]).save(f'{OUT}/sheet{i}.png')
    json.dump(dict(sheets=len(sheets),sizes={str(k):list(v) for k,v in SIZES.items()},box=boxes),open(os.path.join(ROOT,'godot','data','blasts.json'),'w'),separators=(',',':')); print(len(boxes),'frames,',len(sheets),'sheets')
def points():
    from rig import rig
    A=os.path.join(ROOT,'godot','art'); I=lambda k:Image.open(os.path.join(A,k+'.png')).convert('RGBA'); M={}
    def cell(k,col,w,h,row=0): return I(k).crop((col*w,row*h,(col+1)*w,(row+1)*h))
    P={'bio_dv_k':I('bio_dv_k3'),'bio_r4_k':I('bio_r4_k3'),'bio_lc_k':I('bio_lc_k3'),'bio_pod_k':I('bio_pv_0'),'kagura':cell('rig/kagura_atlas',3,220,233,1)}
    s=I('bio_r5n_body'); [s.alpha_composite(I(k)) for k in ('bio_r5n_L','bio_r5n_R','bio_r5n_spine')]; P['bio_r5']=s
    s=cell('bio_mg2_rear',0,216,300); s.alpha_composite(cell('bio_mg2_armor',0,216,300)); P['bio_mg']=s
    for k,im in P.items():
        g=rig(im); w,h=im.size; cy,cx=map(float,g['core']); M[k]=dict(z=round(g['size'],1),core=[round(cx-w/2,1),round(cy-h/2,1)],body=[[round(x-w/2,1),round(y-h/2,1),round(d,3),round(r,1)] for x,y,d,r in g['fires']]); print(k,M[k]['z'],len(M[k]['body']))
    json.dump(M,open(os.path.join(ROOT,'godot','data','blast_bodies.json'),'w'),separators=(',',':'))
if __name__=='__main__':
    a=sys.argv[1:] or ['fire','points']
    if 'points' in a: points()
    if 'fire' in a: bake()
