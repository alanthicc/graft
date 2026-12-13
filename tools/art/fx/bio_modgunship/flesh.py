# Dec 13: line the Gemini flesh layer up under the modular gunship hull (bbox fit of the body below the engines),
# cut it in the hull's own art frame, then make an ablation preview: shell plates (pale regions between seams)
# peel off to show the flesh.
import numpy as np, json
from PIL import Image, ImageFilter
from scipy import ndimage
import importlib.util, sys
def load(p): return np.array(Image.open(p).convert('RGB')).astype(np.float32)/255
S=load('src.png'); F=load('flesh_src.png')
def keyed(s):
    bg=np.median(np.concatenate([s[:20,:20].reshape(-1,3),s[-20:,-20:].reshape(-1,3)]),0)
    d=np.linalg.norm(s-bg,axis=-1); al=np.clip((d-0.10)/0.22,0,1); a3=np.maximum(al,1e-3)[...,None]
    return np.clip((s-(1-a3)*bg)/a3,0,1), al
def body(al):
    a=al>0.5; a[:,700:]=False; a[:250]=False; ys,xs=np.where(a); return xs.min(),xs.max(),ys.min(),ys.max()
Srgb,Sal=keyed(S); Frgb,Fal=keyed(F)
ax0,ax1,ay0,ay1=body(Sal); bx0,bx1,by0,by1=body(Fal)
kx=(ax1-ax0)/(bx1-bx0); ky=(ay1-ay0)/(by1-by0)
# warp flesh into the sheet's coordinates
yy,xx=np.mgrid[0:1024,0:1024].astype(np.float32)
fx=bx0+(xx-ax0)/kx; fy=by0+(yy-ay0)/ky
Wrgb=np.stack([ndimage.map_coordinates(Frgb[...,c],[fy,fx],order=1,cval=0) for c in range(3)],-1)
Wal=ndimage.map_coordinates(Fal,[fy,fx],order=1,cval=0)
print('fit kx %.3f ky %.3f'%(kx,ky))
L=json.load(open('layout.json')); s=L['scale']
# the hull crop box (same as cut.py)
def box(al,x0,x1,y0,y1):
    a=al[y0:y1,x0:x1]; ys,xs=np.where(a>0.5); return x0+xs.min(),x0+xs.max()+1,y0+ys.min(),y0+ys.max()+1
hb=box(Sal,0,700,0,1024)
def shrink(rgb,al,b,wa,ha):
    x0,x1,y0,y1=b
    c=np.array(Image.fromarray((rgb[y0:y1,x0:x1]*255).astype(np.uint8)).resize((wa,ha),Image.LANCZOS)).astype(np.float32)/255
    a=np.array(Image.fromarray((al[y0:y1,x0:x1]*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    return np.array(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2,percent=70,threshold=2))).astype(np.float32)/255, a
hull=np.array(Image.open('hull.png')).astype(np.float32)/255; ha,wa=hull.shape[0]-2,hull.shape[1]-2
fc,fa=shrink(Wrgb,Wal,hb,wa,ha)
# amber veins/organ: keep them bright (same as the hull's lights)
r,g,b=fc[...,0],fc[...,1],fc[...,2]; am=((r-b)>0.3)&(r>0.7)&(g>0.38)
fc[am]=fc[am]*0.4+np.array([1.0,0.72,0.25])*0.6
mg=(b-g>0.12)&(r-g>0.25)&(b>0.3); fc[mg]=fc[mg].mean(-1,keepdims=True)*0.6
eng=(b>g+0.05)&(r>0.55)&(np.arange(ha)[:,None]<ha*0.15); fc[eng]=np.array([0.88,0.94,1.0])*fc[eng].max(-1,keepdims=True)
# the flesh lives inside the hull's silhouette only (the hull outline is what you hit)
hs=hull[1:-1,1:-1,3]>0.5
good=(fa>0.85)&ndimage.binary_erosion(fa>0.5,iterations=1)
out=np.zeros_like(hull); out[1:-1,1:-1,:3]=fc; out[1:-1,1:-1,3]=(hs&good).astype(np.float32)
# fill any hull pixel the flesh misses (edges, under the cloth) with the nearest trusted flesh colour
miss=hs&~good
if miss.any():
    idx=ndimage.distance_transform_edt(~good,return_distances=False,return_indices=True)
    out[1:-1,1:-1,:3][miss]=fc[idx[0][miss],idx[1][miss]]; out[1:-1,1:-1,3][miss]=1
out[...,:3]*=out[...,3:]  ; o8=(np.clip(out,0,1)*255+0.5).astype(np.uint8)
# keep the hull's ink outline
ink=(hull[...,3]>0.5)&(hull[...,0]<0.06)&(hull[...,1]<0.07)&(hull[...,2]<0.09)&~np.pad(hs,1)
o8[ink]=[12,14,18,255]
Image.fromarray(o8,'RGBA').save('flesh.png'); print('flesh.png',o8.shape)
# --- shell plates: pale connected regions at full res, mapped to art pixels
pale=(Srgb.mean(-1)>0.55)&(Sal>0.9)&((Srgb[...,0]-Srgb[...,2])<0.2); pale[:, 700:]=False
pale=ndimage.binary_opening(pale,iterations=2)
lab,n=ndimage.label(pale); x0,x1,y0,y1=hb
labA=np.array(Image.fromarray(lab[y0:y1,x0:x1].astype(np.int32)).resize((wa,ha),Image.NEAREST))
sizes=ndimage.sum(np.ones_like(labA),labA,range(n+1)); keep=[i for i in range(1,n+1) if sizes[i]>=12]
print('plates',len(keep))
np.save('plates.npy',np.pad(labA,1)); json.dump(keep,open('plates.json','w'))
