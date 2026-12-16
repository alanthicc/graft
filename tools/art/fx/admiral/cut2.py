"""Admiral spectacle parts ingestion (Dec 14): magenta unmix/despill, hard alpha, one shrink, quantize. Sources art/gen/bioarmour/admiral2/."""
import os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','..','..'))
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
SRC=os.path.join(ROOT,'art/gen/bioarmour/admiral2')
OUT=os.path.join(ROOT,'art/pixel')
PARTS={'bio_adm2_hull':('pale-admiral-hull-base-pat-2026-12-14.png',722),
'bio_adm2_shoulder':('pale-admiral-shoulder-shell-pat-2026-12-14.png',213),
'bio_adm2_heart':('pale-admiral-heart-body-pat-2026-12-14.png',148),'bio_adm2_heart_free':('pale-admiral-heart-body-pat-2026-12-14.png',122),
'bio_adm2_iris':('pale-admiral-iris-door-pat-2026-12-14.png',110),'bio_adm2_iris_pod':('pale-admiral-iris-door-pat-2026-12-14.png',72),
'bio_adm2_battery':('pale-admiral-thorn-battery-pat-2026-12-14.png',76),
'bio_adm2_finroot':('pale-admiral-fin-root-pat-2026-12-14.png',78),
'bio_adm2_knot':('pale-admiral-artery-knot-pat-2026-12-15.png',38)}   # Pat Dec 15 artery knot, trimmed vs r15 hitbox
# bio_adm2_mask_cracked (Pat Dec 15): registered overlay, gen scaled .415 at hull (168,632), crop hull (286,760)-(436,950) = 150x190, edge-feathered, drawn e.y+331
# bio_adm2_heart_damaged (Pat Dec 15): gen scaled .9 offset (4,4) into free-heart ref canvas, crop (66,84)-(722,1011), cut 122x169 palette, alpha ramp dmg*1.6 in squash
def key(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)
    # magenta distance: bg where R,B high, G low
    d=np.minimum(a[...,0],a[...,2])-a[...,1]
    cand=d>60
    lab,_=ndimage.label(cand)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border))
    alpha=np.where(bg,0,255).astype(np.uint8)
    alpha=ndimage.binary_erosion(alpha>0,iterations=2).astype(np.uint8)*255
    # despill: clamp magenta cast
    rgb=a.copy(); spill=np.minimum(rgb[...,0],rgb[...,2])-rgb[...,1]
    m=spill>0
    rgb[...,0]=np.where(m,rgb[...,0]-spill*1.0,rgb[...,0])
    rgb[...,2]=np.where(m,rgb[...,2]-spill*1.0,rgb[...,2])
    out=np.dstack([np.clip(rgb,0,255),alpha]).astype(np.uint8)
    return Image.fromarray(out,'RGBA')
man=json.load(open(os.path.join(OUT,'manifest.json')))
for name,(f,tw) in PARTS.items():
    if len(sys.argv)>1 and name not in sys.argv[1:]: continue
    im=key(Image.open(os.path.join(SRC,f)))
    bbox=im.getchannel('A').getbbox(); im=im.crop(bbox)
    th=round(im.height*tw/im.width); im=im.resize((tw,th),Image.LANCZOS)
    # hard alpha
    a=np.asarray(im).copy(); a[...,3]=np.where(a[...,3]>110,255,0)
    im=Image.fromarray(a,'RGBA')
    # palette PNG (Claude Dec 14: lossless, keeps test page under 32 MiB publish limit)
    q=im.quantize(colors=64,method=Image.FASTOCTREE)
    q.save(os.path.join(OUT,name+'.png'),optimize=True)
    man[name]={'w':float(tw),'h':float(th),'px':0.0,'py':0.0}
    print(name,tw,th,os.path.getsize(os.path.join(OUT,name+'.png')))
# old hero/dmg/heart superseded by adm2 parts: drop from manifest (files stay in repo)
for k in ('bio_adm','bio_adm_dmg','bio_adm_heart'): man.pop(k,None)
json.dump(man,open(os.path.join(OUT,'manifest.json'),'w'),indent=1,sort_keys=True)
print('manifest updated')
