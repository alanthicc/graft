import numpy as np, json
from PIL import Image
from scipy import ndimage
hull=np.array(Image.open('hull.png')).astype(np.float32)/255; fl=np.array(Image.open('flesh.png')).astype(np.float32)/255
lab=np.load('plates.npy'); keep=json.load(open('plates.json')); L=json.load(open('layout.json'))
rng=np.random.default_rng(7)
# peel order: lowest plates first (closest to the player's fire), a little shuffled
cy={k:np.mean(np.where(lab==k)[0]) for k in keep}; order=sorted(keep,key=lambda k:-cy[k]+rng.normal(0,12))
def frame(frac):
    gone=order[:round(len(order)*frac)]; m=np.isin(lab,gone)
    m=ndimage.binary_dilation(m,iterations=1)&(hull[...,3]>0.5)&~((hull[...,0]<0.06)&(hull[...,3]>0.5)&~ndimage.binary_erosion(hull[...,3]>0.5))
    o=hull.copy(); o[m]=fl[m]
    rim=m&~ndimage.binary_erosion(m); o[rim,:3]*=0.55   # dark lip where the plate tore away
    return o
def withpods(o,pod):
    im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8),'RGBA'); out=Image.new('RGBA',(im.width+40,im.height+20)); out.alpha_composite(im,(20,0))
    P=Image.open(pod); pv=L['pivots'][0]
    for sx,sy in L['sockets']: out.alpha_composite(P,(round(20+sx-pv[0]),round(sy-pv[1])))
    return out
# cloth and engine glow never peel: keep the hull's own pixels where no plate is
top=np.zeros(lab.shape,bool); top[:int(lab.shape[0]*0.3)]=True
cloth=top&(hull[...,3]>0.5)&(np.abs(hull[...,0]-hull[...,2])<0.12)&(hull[...,:3].mean(-1)<0.5)
fl2=fl.copy(); fl2[cloth]=hull[cloth]; fl=fl2
fr=[withpods(frame(0),'pod_shut.png'),withpods(frame(0.35),'pod_shut.png'),withpods(frame(0.7),'pod_open.png'),withpods(fl,'pod_open.png')]
for i,f in enumerate(fr): f.save(f'abl_{i}.png')
k=3; W=sum(f.width*k+16 for f in fr)+16; sh=Image.new('RGBA',(W,fr[0].height*k+32),(24,22,28,255)); x=16
for f in fr: sh.alpha_composite(f.resize((f.width*k,f.height*k),Image.NEAREST),(x,16)); x+=f.width*k+16
sh.convert('RGB').save('ablate_sheet.png'); print(sh.size)
