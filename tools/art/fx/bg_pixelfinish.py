import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0,'/home/user/graft/tools/art')
from onramps import FAM
a=np.asarray(Image.open('/tmp/bgs3/bg3_fix3.png').convert('RGB')).astype(float)
H,W,_=a.shape
r,g,b=a[...,0],a[...,1],a[...,2]
L=0.299*r+0.587*g+0.114*b
S0=np.asarray(Image.open('/tmp/bgs3/src3.png').convert('RGB').resize((W,H),Image.BOX)).astype(float)
sr,sg,sb=S0[...,0],S0[...,1],S0[...,2]
hot=(sr>130)&(sb<sg*0.8)&(sr>sb*1.6)
lab,n=ndi.label(hot); sz=ndi.sum(hot,lab,range(1,n+1)); big=np.isin(lab,np.where(sz>=12)[0]+1)
fire=hot&big; lights=hot&~big
print('fire px',fire.sum())
Ls=0.299*sr+0.587*sg+0.114*sb
amb=lights
fl=(r>g*1.3)&(r>b*1.15)&~fire&~amb
ink=(L<30)&~fl
steel=~(fire|amb|fl|ink)
def km1(v,k,it=30):
    c=np.quantile(v,np.linspace(.05,.95,k))
    for _ in range(it):
        lab=np.argmin(np.abs(v[:,None]-c[None]),1)
        c=np.array([v[lab==i].mean() if (lab==i).any() else c[i] for i in range(k)])
    return np.sort(c)
G=np.array(FAM["grey"],float); Lg=G@[.299,.587,.114]
SR=[]
for c in FAM["steel_blue"][:8]:
    c=np.array(c,float); l=c@[.299,.587,.114]; gg=G[np.argmin(abs(Lg-l))]; SR.append((c+gg)/2)
FR=[]
for c in FAM['flesh'][1:12]:
    c=np.array(c,float); l=c@[.299,.587,.114]; FR.append(c*0.6+l*0.4)
# steel levels -> ramp steps
cs=km1(L[steel],6); steps_s=[0,1,2,3,4,5]
ls=np.argmin(np.abs(L[...,None]-cs[None,None]),2)
cf=km1(L[fl],6); steps_f=[0,1,2,4,5,7]
lf=np.argmin(np.abs(L[...,None]-cf[None,None]),2)
idx=np.full((H,W),-1)  # steel index
idx[steel]=np.array(steps_s)[ls[steel]]
fidx=np.full((H,W),-1); fidx[fl]=np.array(steps_f)[lf[fl]]
# majority clean: replace isolated pixels
def clean(ix,mask):
    out=ix.copy()
    for y in range(1,H-1):
        for x in range(1,W-1):
            if not mask[y,x]: continue
            n=ix[y-1:y+2,x-1:x+2].ravel(); v=ix[y,x]
            if (n==v).sum()<=1:
                vals,cnt=np.unique(n[n>=0],return_counts=True)
                if len(vals): out[y,x]=vals[np.argmax(cnt)]
    return out
idx=clean(idx,steel); fidx=clean(fidx,fl)
# bevels on steel next to ink: raised side test
up=np.roll(ink,1,0); left=np.roll(ink,1,1); dn=np.roll(ink,-1,0); rt=np.roll(ink,-1,1)
def far(ix,dy,dx,d=4):
    return np.roll(np.roll(ix,d*dy,0),d*dx,1)
bev=idx.copy()
hi=steel&(up|left)&~(dn|rt)
# compare with region across the line (3-4 px up-left)
across=np.maximum(far(idx,1,0),far(idx,0,1))
bev[hi&(idx>=across)]+=2
lo=steel&(dn|rt)&~(up|left)
bev[lo]-=1
idx=np.clip(bev,0,7)
# dither bands between adjacent steel steps (lighter side, 1px, checker)
chk=((np.arange(H)[:,None]+np.arange(W)[None])%2==0)
d=idx.copy()
for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
    nb=np.roll(np.roll(idx,dy,0),dx,1)
    m=steel&(nb>=0)&(nb==idx-1)&chk&np.roll(np.roll(steel,dy,0),dx,1)
    d[m]=idx[m]-1
idx=d
# flesh bevel + dither
fd=fidx.copy()
for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
    nb=np.roll(np.roll(fidx,dy,0),dx,1)
    m=fl&(nb>=0)&(nb<fidx)&chk
    fd[m]=nb[m]
fidx=fd
out=np.zeros((H,W,3))
out[steel]=np.array(SR)[idx[steel]]
out[fl]=np.array(FR)[np.clip(fidx[fl],0,len(FR)-1)]
out[ink]=(12,15,24)
AR=np.array(FAM['amber'],float); out[amb]=AR[np.clip(((Ls[amb]-110)/30).astype(int)+9,9,11)]
FI=np.array(FAM['fire'],float); out[fire]=FI[np.clip(((Ls[fire]-90)/30).astype(int)+2,2,6)]
img=Image.fromarray(out.astype(np.uint8)); img.save('pxf.png')
print('colours',len(np.unique(out.reshape(-1,3),axis=0)))
before=Image.open('/tmp/bgs3/bg3_fix3.png').convert('RGB')
sh=Image.new('RGB',(W*4+16,H*2),(10,11,15))
sh.paste(before.resize((W*2,H*2),Image.NEAREST),(0,0)); sh.paste(img.resize((W*2,H*2),Image.NEAREST),(W*2+16,0)); sh.save('cmp.png')
# zoom crops
z=Image.new('RGB',(2*480+16,480),(10,11,15))
z.paste(before.crop((40,90,160,210)).resize((480,480),Image.NEAREST),(0,0)); z.paste(img.crop((40,90,160,210)).resize((480,480),Image.NEAREST),(496,0)); z.save('zoom.png')
