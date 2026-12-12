import numpy as np
from PIL import Image, ImageFilter
src=np.array(Image.open('src.png').convert('RGB')).astype(np.float32)/255
m=np.clip((np.minimum(src[...,0],src[...,2])-src[...,1]-0.25)/0.45,0,1); alpha=1-m
rgb=src.copy(); lim=np.minimum(rgb[...,0],rgb[...,2]); ex=np.clip(lim-rgb[...,1]-0.08,0,None)
rgb[...,0]-=ex*0.9; rgb[...,2]-=ex*0.9
y0,y1,x0,x1=116,1049,76,789
rgb=rgb[y0:y1,x0:x1]; alpha=alpha[y0:y1,x0:x1]; H,W=alpha.shape
r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
amb=(((r-b)>0.27)&(r>0.55)&(g<0.75)).astype(np.float32)*alpha
print('amber px',amb.sum())
def cut(wa,name):
    ha=round(H*wa/W)
    # colour: Lanczos on solid-filled rgb (keeps contrast), alpha: box
    fill=rgb.copy(); 
    im=Image.fromarray((np.clip(fill,0,1)*255).astype(np.uint8))
    c=np.array(im.resize((wa,ha),Image.LANCZOS)).astype(np.float32)/255
    a=np.array(Image.fromarray((alpha*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    am=np.array(Image.fromarray((amb*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    # unsharp
    ci=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2,percent=70,threshold=2))
    c=np.array(ci).astype(np.float32)/255
    # amber core: where any amber fell, paint glow ramp
    k=np.clip(am*2.5,0,1)[...,None]
    glow=np.array([1.0,0.72,0.25]); hot=np.array([1.0,0.93,0.7])
    c=c*(1-k)+(glow*(1-k*0.0))*k
    core=am>np.percentile(am[am>0],70) if (am>0).any() else am>1
    c[core]=hot
    solid=a>0.5
    s2=np.pad(solid,1); c2=np.pad(c,((1,1),(1,1),(0,0)))
    p=np.pad(s2,1); ring=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~s2
    o=np.zeros(s2.shape+(4,),np.uint8); o[s2,:3]=np.clip(c2[s2]*255+0.5,0,255); o[s2,3]=255; o[ring]=[12,14,18,255]
    img=Image.fromarray(o,'RGBA'); img.save(name+'.png')
    print(name,img.size,len(np.unique(o[o[...,3]>0][:,:3],axis=0)))
cut(112,'bio_s'); cut(176,'bio_l')
