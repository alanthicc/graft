# Dec 12: Pat's Gemini dark shell gunship (bioarmour_darkgunship_gemini_v1.png). Key by distance to the sampled
# background colour (this magenta is red-heavy, cut5's key missed it), unmix edges, LANCZOS to art size, amber lights
# only where bright (the rust prongs stay rust), 1 px ink outline.
import numpy as np
from PIL import Image, ImageFilter
def cut(path, wa, name):
    src=np.array(Image.open(path).convert('RGB')).astype(np.float32)/255
    bg=np.median(np.concatenate([src[:20,:20].reshape(-1,3),src[:20,-20:].reshape(-1,3),src[-20:,:20].reshape(-1,3),src[-20:,-20:].reshape(-1,3)]),0)
    d=np.linalg.norm(src-bg,axis=-1); alpha=np.clip((d-0.10)/0.22,0,1)
    a3=np.maximum(alpha,1e-3)[...,None]; rgb=np.clip((src-(1-a3)*bg)/a3,0,1)
    ys,xs=np.where(alpha>0.5); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    rgb=rgb[y0:y1,x0:x1]; alpha=alpha[y0:y1,x0:x1]; H,W=alpha.shape
    r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    amb=(((r-b)>0.35)&(r>0.8)&(g>0.42)&(g<0.8)).astype(np.float32)*alpha
    ha=round(H*wa/W)
    c=np.array(Image.fromarray((rgb*255).astype(np.uint8)).resize((wa,ha),Image.LANCZOS)).astype(np.float32)/255
    a=np.array(Image.fromarray((alpha*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    am=np.array(Image.fromarray((amb*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    c=np.array(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2,percent=70,threshold=2))).astype(np.float32)/255
    k=np.clip(am*2.0,0,1)[...,None]; c=c*(1-k)+np.array([1.0,0.72,0.25])*k
    if (am>0.3).any(): c[am>np.percentile(am[am>0.3],70)]=[1.0,0.93,0.7]
    # engine glow came out pink after unmixing (pink is kept for enemy bullets): make it pale warm white
    pk=(c[...,0]>0.6)&(c[...,2]>0.35)&(c[...,1]<c[...,2]-0.05)&(np.arange(ha)[:,None]<ha*0.12)
    c[pk]=np.array([1.0,0.95,0.85])*c[pk].max(-1,keepdims=True)
    solid=a>0.5
    # unmix overshoot leaves green specks on the rim: pull them to a dark neutral
    e=solid&~(np.roll(solid,1,0)&np.roll(solid,-1,0)&np.roll(solid,1,1)&np.roll(solid,-1,1))
    gr=e&(c[...,1]>np.maximum(c[...,0],c[...,2])+0.03); c[gr]=c[gr].mean(-1,keepdims=True)*0.5
    solid=a>0.5; s2=np.pad(solid,1); c2=np.pad(c,((1,1),(1,1),(0,0)))
    p=np.pad(s2,1); ring=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~s2
    o=np.zeros(s2.shape+(4,),np.uint8); o[s2,:3]=np.clip(c2[s2]*255+0.5,0,255); o[s2,3]=255; o[ring]=[12,14,18,255]
    Image.fromarray(o,'RGBA').save(name); print(name,o.shape,'bg',bg)
cut("bioarmour_darkgunship_gemini_v1.png",128,"dk_s.png"); cut("bioarmour_darkgunship_gemini_v1.png",176,"dk_l.png")
