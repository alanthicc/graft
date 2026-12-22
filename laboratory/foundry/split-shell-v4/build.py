from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import numpy as np, json, math, hashlib

src=Path('.graft-local/concepts'); out=Path('.graft-local/split-shell-v4-rig')
for d in ['parts','states','plates']: (out/d).mkdir(exist_ok=True)
S=4; W,H=166,98; shift=18
design=Image.open(src/'SplitShell-v4-modular-design.png').convert('RGB')
def matte(box):
    im=design.crop(box).convert('RGBA'); a=np.array(im); r,g,b=[a[:,:,i].astype(int) for i in range(3)]
    # Color matte plus component-specific exclusion of printed labels.
    mask=(r>b+4)&(r>18)
    yy,xx=np.indices(mask.shape); xx+=box[0]; yy+=box[1]
    mask &= ~(((xx<125)&(yy<170))|((xx>550)&(xx<612)&(yy<145))|((xx>1120)&(xx<1175)&(yy<150)))
    binary=Image.fromarray((mask*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    # Floodfill on a copied writable L image, using the outer background only.
    fill=Image.new('L',(binary.width+2,binary.height+2),0); fill.paste(binary,(1,1))
    ImageDraw.floodfill(fill,(0,0),128)
    mask=np.array(fill)[1:-1,1:-1]!=128
    a[:,:,3]=mask*255
    return Image.fromarray(a)
def blank(): return Image.new('RGBA',(W*S,H*S))
def put(img,box):
    a=blank(); x,y,w,h=box
    img=img.resize((round(w*S),round(h*S)),Image.Resampling.LANCZOS)
    a.alpha_composite(img,(round((x+shift)*S),round(y*S))); return a
def native(im):
    im=im.resize((W,H),Image.Resampling.LANCZOS)
    im.putalpha(im.getchannel('A').point(lambda a:255 if a>=128 else 0)); return im
def save(im,path): native(im).save(out/path)
# One coherent registered exposed chassis from the approved auxiliary sheet.
# Exact orb spacing is retained. Extend only the lower chassis to the legacy nose.
core=matte((515,80,1023,475))
width=508*(38/163); left=46-(688-515)*(38/163)
top=28-(230-80)*.2
whole=blank()
whole.alpha_composite(put(core.crop((0,0,508,240)),(left,top,width,48)))
whole.alpha_composite(put(core.crop((0,240,508,395)),(left,46,width,49)))
# Separate the central spine directly from that single coherent chassis.
c=np.array(whole); xx=np.arange(W*S)/S-shift
center=(xx>=55)&(xx<=75)
body_pixels=c.copy(); body_pixels[:,center,3]=0
spine_pixels=c.copy(); spine_pixels[:,~center,3]=0
body=Image.fromarray(body_pixels); spine=Image.fromarray(spine_pixels)
# retain source side silhouette from the approved matching modular design.
halves={}
for side,box,target in [('L',(60,80,385,460),(0,4,64,85)),('R',(1148,80,1474,460),(66,4,64,85))]:
    half=put(matte(box),target); halves[side]=half
    save(half,f'parts/half_{side}.png')
    a=np.array(half); mask=a[:,:,3]>0
    yy,xx=np.indices(mask.shape); x=(xx/S-shift-target[0])/target[2]; y=(yy/S-target[1])/target[3]
    # Register 5 curved horizontal strata each comprising three connected pieces.
    curve=.10*np.sin((x-.5)*math.pi)*(1 if side=='L' else -1)
    bands=np.clip(np.floor((y+curve)*5),0,4).astype(int); sectors=np.clip(np.floor(x*3),0,2).astype(int)
    ids=(4-bands)*3+sectors
    for i in range(15):
        plate=a.copy(); plate[:,:,3]=np.where(mask&(ids==i),a[:,:,3],0)
        save(Image.fromarray(plate),f'plates/{side}_{i:02d}.png')
    # Underpaint drawn from the approved exposed body, constrained inside armor.
    crop=matte((1058,740,1270,895) if side=='L' else (1270,740,1472,895))
    back=put(crop,(target[0]+10,19,49,60)); ba=np.array(back)
    ba[:,:,3]=np.minimum(ba[:,:,3],a[:,:,3]); save(Image.fromarray(ba),f'parts/underpaint_{side}.png')
save(body,'parts/body.png'); save(spine,'parts/spine.png')
# Native masks partition the half exactly at the art grid, including fractional boundary pixels.
for side in ['L','R']:
    h=Image.open(out/f'parts/half_{side}.png').convert('RGBA'); ha=np.array(h)
    ps=[np.array(Image.open(out/f'plates/{side}_{i:02d}.png').convert('RGBA')) for i in range(15)]
    yy,xx=np.indices((H,W)); x=(xx-shift-(0 if side=='L' else 66))/64; y=(yy-4)/85
    # Keep an intact dart assembly separate from the ablating armor.
    polygon=[(132,163),(130,150),(148,133),(175,117),(206,92),(224,85),(245,85),(256,98),(253,113),(238,131),(215,148),(177,169),(148,178)]
    if side=='R': polygon=[(1544-a,b) for a,b in polygon]
    bx,by=(60,80) if side=='L' else (1148,80)
    bw=325 if side=='L' else 326
    dm=Image.new('L',(W,H)); ImageDraw.Draw(dm).polygon([(shift+(0 if side=='L' else 66)+(a-bx)*64/bw,4+(b-by)*85/380) for a,b in polygon],fill=255)
    dart=ha.copy(); dart[:,:,3]=np.where(np.array(dm)>0,ha[:,:,3],0)
    Image.fromarray(dart).save(out/f'parts/dart_{side}.png')
    ha[:,:,3]=np.where(np.array(dm)>0,0,ha[:,:,3])
    bands=4-np.clip(np.floor((y+.10*np.sin((x-.5)*math.pi)*(1 if side=='L' else -1))*5),0,4).astype(int)
    ids=np.full((H,W),-1,int)
    for band in range(5):
        py,px=np.where((bands==band)&(ha[:,:,3]>0))
        order=np.argsort(px,kind='stable')
        for sector,group in enumerate(np.array_split(order,3)): ids[py[group],px[group]]=band*3+sector
    for i in range(15):
        pp=ha.copy(); pp[:,:,3]=np.where(ids==i,ha[:,:,3],0); Image.fromarray(pp).save(out/f'plates/{side}_{i:02d}.png')
    assert all(Image.open(out/f'plates/{side}_{i:02d}.png').getbbox() for i in range(15))
def load(p): return Image.open(out/p).convert('RGBA')
def render(g,l,r):
    im=load('parts/body.png')
    for side,n,d in [('L',l,-g),('R',r,g)]:
        if n>=15: continue
        if n: im.alpha_composite(load(f'parts/underpaint_{side}.png'),(d,0))
        for i in range(n,15): im.alpha_composite(load(f'plates/{side}_{i:02d}.png'),(d,0))
        im.alpha_composite(load(f'parts/dart_{side}.png'),(d,0))
    im.alpha_composite(load('parts/spine.png'))
    return im
for g in range(19):
    for l,r in [(0,0),(5,0),(10,0),(15,0),(0,5),(0,10),(0,15),(15,15)]:
        render(g,l,r).save(out/f'states/g{g:02d}_L{l:02d}_R{r:02d}.png')
for side in ['L','R']:
    a=Image.new('RGBA',(W,H))
    for i in range(15): a.alpha_composite(load(f'plates/{side}_{i:02d}.png'))
    a.alpha_composite(load(f'parts/dart_{side}.png'))
    assert np.array_equal(np.array(a)[:,:,3],np.array(load(f'parts/half_{side}.png'))[:,:,3])
    assert np.array_equal(np.array(a)[np.array(a)[:,:,3]>0],np.array(load(f'parts/half_{side}.png'))[np.array(a)[:,:,3]>0])
# comparison 1x, plus 3x
legacy=Image.open(src/'SplitShell-legacy-gameplay.png').convert('RGB')
concept=Image.open(src/'SplitShell-v4-gameplay.png').convert('RGB')
sheet=Image.new('RGB',(W*4,4*(H+18)),(18,25,33)); draw=ImageDraw.Draw(sheet)
def row(y,im,label): sheet.paste(im,(0,y+18)); draw.text((3,y+2),label,fill='white')
row(0,legacy,'LEGACY: closed / open / broken')
row(H+18,concept,'APPROVED CONCEPT: closed / open / broken')
for ri,states in enumerate([[(0,0,0),(18,0,0),(18,15,0),(18,0,15)],[(9,0,0),(18,5,0),(18,10,0),(18,15,15)]]):
    y=(ri+2)*(H+18)
    for i,(g,l,r) in enumerate(states):
        im=render(g,l,r); sheet.paste(im,(i*W,y+18),im); draw.text((i*W+3,y+2),f'gap {g} / lost {l}:{r}',fill='white')
sheet.save(out/'comparison.png'); sheet.resize((sheet.width*2,sheet.height*2),Image.Resampling.NEAREST).save(out/'comparison-2x.png')
# Debug proof of unchanged physics points, separately marked.
debug=Image.new('RGB',(W*3,H+18),(18,25,33)); d=ImageDraw.Draw(debug)
for i,g in enumerate([0,9,18]):
    x=i*W; im=render(g,0,0); debug.paste(im,(x,18),im)
    for cx,cy,r in [(65,49,34),(21-g,47,22),(109+g,47,22)]:
        a=x+shift+cx; b=18+cy; d.ellipse((a-r,b-r,a+r,b+r),outline='lime',width=1)
    for px,py in [(30-g,12),(101+g,12),(46,28),(47,46),(84,28),(83,46),(62,36),(62,94)]:
        a=x+shift+px; b=18+py; d.rectangle((a-1,b-1,a+1,b+1),outline='cyan')
    d.text((x+3,2),f'gap {g}',fill='white')
debug.save(out/'anchors.png')
reg={'frame':[166,98],'pivot':[83,49],'legacyFrame':[130,98],'halfSlide':[0,18],'halfCenters':[[21,47,22],[109,47,22]],'body':[65,49,34],'dartPorts':[[30,12],[101,12]],'fixedOrbs':[[46,28],[47,46],[84,28],[83,46]],'ring':[62,36],'nose':[62,94],'plateCountPerHalf':15,'plateOrder':'bottom-first, three subslices per curved band','sourceHashes':{n:hashlib.sha256((src/n).read_bytes()).hexdigest() for n in ['SplitShell-v4.png','SplitShell-v4-modular-design.png']},'status':'visual review only; not production'}
(out/'registration.json').write_text(json.dumps(reg,indent=2))
print('PASS 30 independently registered native platelets, exact full-half recomposition, 152 state frames')








