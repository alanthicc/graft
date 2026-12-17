"""Torn sockets (Pat Dec 16): six magenta-sheet wounds, fitted by break geometry,
not slapped on. Used: crescent=Ossuary side gun clusters (lateral tear, mirrored),
slit=Ossuary cannon arms (downward rip), oval=Admiral lens bays, stump=Admiral
battery bases. Round/crater cut but unused; Admiral roots skipped (chest flesh
already is that wound)."""
import json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','..'))
SRC=os.path.expanduser('~/workspace/user/files/1797465995614_1_iwy1.png')
OUT=os.path.join(ROOT,'art/pixel')
im=Image.open(SRC).convert('RGB'); a=np.asarray(im).astype(np.int16)
mag=(a[:,:,0]>180)&(a[:,:,1]<110)&(a[:,:,2]>180)
lab,n=ndimage.label(~mag); objs=ndimage.find_objects(lab)
comps=[]
for i,s in enumerate(objs,1):
    if (lab[s]==i).sum()>1000: comps.append((s[0].start,s[1].start,i,s))
comps.sort(key=lambda c:(c[0]//400,c[1]))
# reading order: round oval crescent / slit crater stump
names=['round','oval','crescent','slit','crater','stump']
sizes={'round':(52,52),'oval':(104,64),'crescent':(36,56),'slit':(34,64),'crater':(88,56),'stump':(64,48)}
man=json.load(open(os.path.join(OUT,'manifest.json'))); cut={}
for name,(_,_,i,s) in zip(names,comps):
    m=lab[s]==i
    alpha=np.where(ndimage.binary_erosion(m,iterations=1),255,0).astype(np.uint8)
    rgba=np.dstack([a[s],alpha]).astype(np.uint8)
    # despill magenta fringe
    rgba[alpha==0]=0
    img=Image.fromarray(rgba,'RGBA').resize(sizes[name],Image.LANCZOS)
    arr=np.asarray(img).copy(); arr[:,:,3]=np.where(arr[:,:,3]>110,255,0); arr[arr[:,:,3]==0]=0
    img=Image.fromarray(arr,'RGBA').quantize(colors=64,method=Image.FASTOCTREE)
    key='bio_sock_'+name; img.save(os.path.join(OUT,key+'.png'),optimize=True)
    man[key]={'w':float(sizes[name][0]),'h':float(sizes[name][1]),'px':0.0,'py':0.0}
    cut[name]=img.convert('RGBA'); print(key,sizes[name],os.path.getsize(os.path.join(OUT,key+'.png')))
json.dump(man,open(os.path.join(OUT,'manifest.json'),'w'),indent=1,sort_keys=True)
# proof on actual hulls at game size: Ossuary parts lost; Admiral bay+battery lost (chest section crop)
def paste(base,img,cx,cy,flip=False):
    if flip: img=img.transpose(Image.FLIP_LEFT_RIGHT)
    base.alpha_composite(img,(round(cx-img.width/2),round(cy-img.height/2)))
os_h=Image.open(os.path.join(OUT,'bio_b4.png')).convert('RGBA')
for k,(u,v) in {'TL':(34,145),'BL':(30,194),'TR':(208,145),'BR':(212,194)}.items():
    paste(os_h,cut['crescent'],u,v,flip=k[1]=='L')
for u,v in [(50,262),(192,262)]: paste(os_h,cut['slit'],u,v)
adm=Image.open(os.path.join(OUT,'bio_adm2_hull.png')).convert('RGBA')
# hull centre (361,524.5); bay offset (+-234,213), battery (+-150,150)
for side in [-1,1]:
    paste(adm,cut['oval'],361+side*234,524+213)
    paste(adm,cut['stump'],361+side*150,524+150)
adm_crop=adm.crop((0,560,722,1049)).resize((361,245),Image.LANCZOS)
sheet=Image.new('RGB',(700,430),(16,18,28)); d=ImageDraw.Draw(sheet)
sheet.paste(os_h,(10,40),os_h); sheet.paste(adm_crop,(330,40),adm_crop)
d.text((10,12),'OSSUARY: crescent clusters / slit arms',fill=(240,235,220))
d.text((330,12),'ADMIRAL: oval bays / stump batteries',fill=(240,235,220))
d.text((10,390),'roots skipped: chest flesh already wound; round/crater unused',fill=(200,190,170))
out=os.path.expanduser('~/workspace/goals/graft-game-development/files/graft-torn-sockets-proof-2026-12-16.png')
sheet.save(out); print('proof',out,sheet.size)
