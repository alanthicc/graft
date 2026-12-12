import numpy as np, sys
from PIL import Image, ImageFilter
from scipy import ndimage
SRC=sys.argv[1] if len(sys.argv)>1 else '/mnt/project-files/game/gemini/player_ship_v8_illustration.png'
OUT=sys.argv[2] if len(sys.argv)>2 else 'ship_v8.png'
W=int(sys.argv[3]) if len(sys.argv)>3 else 72
INK=(12,14,18)
WINE=[(0x1c,0x04,0x08),(0x2a,0x06,0x0c),(0x3a,0x0a,0x12),(0x5c,0x10,0x1e),(0x7e,0x18,0x2a),(0x98,0x1f,0x31),(0xb3,0x2c,0x3e),(0xb8,0x60,0x6a),(0xc2,0x7a,0x80)]
src=np.asarray(Image.open(SRC).convert('RGB')).astype(np.int16)
r,g,b=src[...,0],src[...,1],src[...,2]
bg=(r-g>70)&(b-g>70)&(r>140)&(b>140)
ys,xs=np.where(~bg); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
k=(x1-x0)/(W-2); h=int(np.ceil((y1-y0)/k))+2
cx,cy=(x0+x1)/2,(y0+y1)/2; box=(cx-W/2*k,cy-h/2*k,cx+W/2*k,cy+h/2*k)
m=(~bg).astype(np.float32)
pre=Image.fromarray((src*m[...,None]).clip(0,255).astype(np.uint8)).resize((W,h),Image.BOX,box=box)
cov=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize((W,h),Image.BOX,box=box)).astype(float)/255
col=(np.asarray(pre).astype(float)/np.maximum(cov[...,None],1e-3)).clip(0,255).astype(np.uint8)
col=np.asarray(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1,70,1))).astype(int)
op=cov>0.5
R,G,B=col[...,0],col[...,1],col[...,2]
fringe=op&(R-G>40)&(B-G>40)&(np.abs(R-B)<60); op&=~fringe
lab,n=ndimage.label(op); sz=ndimage.sum(op,lab,range(1,n+1)); op=lab==(np.argmax(sz)+1)
lum=(R+G+B)/3
red=op&(R>G+30)&(R>B+15)
yy,xx=np.mgrid[0:h,0:W]
rc=np.where(red); ccy,ccx=(np.median(rc[0]),np.median(rc[1])) if len(rc[0]) else (h*.6,W/2)
rl,rn=ndimage.label(red,structure=np.ones((3,3)));rsz=ndimage.sum(red,rl,range(1,rn+1))
for q in range(rn):
    if rsz[q]<4: red[rl==q+1]=False
fr2=op&~red&(R-G>18)&(B-G>18)
col[fr2]=np.repeat(((R+G+B)/3)[fr2][:,None],3,1)
R,G,B=col[...,0],col[...,1],col[...,2]
cyan=op&(B-R>70)&(G-R>50)&(B>140)
st=op&~red&~cyan
q=Image.fromarray(col[st].astype(np.uint8).reshape(1,-1,3)).quantize(26,method=Image.Quantize.MEDIANCUT,kmeans=4)
idx=np.asarray(Image.fromarray(col.astype(np.uint8)).quantize(palette=q,dither=Image.Dither.NONE))
pal=np.array(q.getpalette()[:78]).reshape(-1,3)
out=np.zeros((h+2,W+2,4),np.uint8)
o=out[1:-1,1:-1]
o[st,:3]=pal[idx[st]]
for y,x in zip(*np.where(red)): o[y,x,:3]=WINE[min(8,int(lum[y,x]/24))]
cp=[(0x2f,0x9c,0xb8),(0x51,0xc7,0xea),(0x9cf if False else 0x9c,0xf4,0xf6)]
for y,x in zip(*np.where(cyan)): o[y,x,:3]=cp[min(2,int((lum[y,x]-110)/45))] if lum[y,x]>110 else cp[0]
o[op,3]=255
full=out[...,3]>0
ring=ndimage.binary_dilation(full,structure=[[0,1,0],[1,1,1],[0,1,0]])&~full
out[ring,:3]=INK; out[ring,3]=255
Image.fromarray(out).save(OUT)
ys,xs=np.where(cyan); print(OUT,out.shape[1],out.shape[0],'colours',len({tuple(c) for c in out[out[...,3]>0][:,:3]}),'core',(int(xs.mean())+1,int(ys.mean())+1) if len(xs) else None,'red',red.sum())
