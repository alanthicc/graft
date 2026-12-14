import sys, math, random
import numpy as np
from PIL import Image
sys.path.insert(0,'/home/user/graft/tools/art')
from onramps import FAM
random.seed(7)
W,H=360,640
# ---- ramps
G=np.array(FAM["grey"],float); Lg=G@[.299,.587,.114]
SR=[]
for c in FAM["steel_blue"][:9]:
    c=np.array(c,float); l=c@[.299,.587,.114]; gg=G[np.argmin(abs(Lg-l))]; SR.append((c+gg)/2)
SR=[np.array((10,13,22),float)]+SR          # S0 = deep shadow
FR=[]
for c in FAM['flesh'][0:10]:
    c=np.array(c,float); l=c@[.299,.587,.114]; FR.append(c*0.62+l*0.38)
AR=[np.array(c,float) for c in FAM['amber']]
XR=[np.array(c,float) for c in FAM['fire']]
HZ=[np.array(FAM['amber'][1],float)*0.9, np.array(FAM['amber'][3],float)*0.85]  # dull hazard ochre
# ---- layers: material + level
MAT=np.zeros((H,W),np.int8)   # 0 steel 1 flesh 2 amber 3 fire 4 hazard
LV=np.full((H,W),3,np.int16)
yy,xx=np.mgrid[0:H,0:W]
CHK=((yy+xx)%2==0)

def rect(x0,y0,x1,y1,v,mat=0):
    MAT[y0:y1,x0:x1]=mat; LV[y0:y1,x0:x1]=v
def bevel(x0,y0,x1,y1,hi,lo):
    LV[y0,x0:x1]=hi; LV[y0:y1,x0]=hi; LV[y1-1,x0:x1]=lo; LV[y0:y1,x1-1]=lo
def shade_mask(mask,k=2,soft=2):
    # darken steel under mask by k steps, dither the soft border
    m=mask&(MAT==0)
    LV[m]=np.maximum(LV[m]-k,0)
def drop_shadow(obj,dx=8,dy=10,k=2):
    sh=np.zeros_like(obj)
    for t in range(1,max(dx,dy)+1):
        ox=round(dx*t/max(dx,dy)); oy=round(dy*t/max(dx,dy))
        sh[oy:,ox:]|=obj[:H-oy,:W-ox]
    sh&=~obj
    # dithered outer fringe: last 2 px
    core=np.zeros_like(obj)
    for t in range(1,max(dx,dy)-1):
        ox=max(0,round((dx-2)*t/max(dx,dy))); oy=max(0,round((dy-2)*t/max(dx,dy)))
        core[oy:,ox:]|=obj[:H-oy,:W-ox]
    fringe=sh&~core
    shade_mask(sh&~fringe,k); shade_mask(fringe&CHK,k)

# ---- 1 floor: 32x32 plates
for py in range(0,H,32):
    for px in range(0,W,32):
        r=random.random()
        base=3
        rect(px,py,px+32,py+32,base)
        LV[py+31,px:px+32]=1
        if px+31<W: LV[py:py+32,px+31]=1        # seam
        LV[py,px:px+31]=4; LV[py:py+31,px]=4               # lit edge
        if px+32>W: continue
        if r<0.25:   # split into 4 sub panels
            LV[py+15,px+1:px+31]=2; LV[py+1:py+31,px+15]=2
            LV[py+16,px+1:px+31]=4; LV[py+1:py+31,px+16]=4
        elif r<0.40: # rivets
            for (a,b) in ((4,4),(4,26),(26,4),(26,26)):
                LV[py+a,px+b]=5; LV[py+a+1,px+b+1]=1; LV[py+a,px+b+1]=3; LV[py+a+1,px+b]=3
        elif r<0.48: # vent grille
            for k in range(8,24,3):
                LV[py+k,px+8:px+24]=0; LV[py+k+1,px+8:px+24]=4
            bevel(px+7,py+7,px+25,py+25,1,4)
        elif r<0.56: # inset hatch
            bevel(px+6,py+6,px+26,py+26,1,5); LV[py+7:py+25,px+7:px+25]=2

# ---- 2 trench (full height, loops)
TX0,TX1=164,198
rect(TX0,0,TX1,H,0)
LV[:,TX0:TX0+2]=6; LV[:,TX0+2]=2                     # left lip lit
LV[:,TX1-3:TX1]=1; LV[:,TX1-1]=2                      # right lip in shade
LV[:,TX0+3:TX0+8]=0                                   # shadow from left wall
LV[:,TX1-9:TX1-3]=3; LV[:,TX1-9]=4                    # lit east inner wall face
LV[CHK[:,TX0+8:TX0+11]&True, ] if False else None
sl=LV[:,TX0+8:TX0+11]; sl[CHK[:,TX0+8:TX0+11]]=1
for y in range(0,H,8):                                 # wall ribs
    LV[y,TX1-9:TX1-3]=2
for y in range(12,H,40):                               # amber lights in the floor
    MAT[y:y+5,TX0+15:TX0+19]=2; LV[y:y+5,TX0+15:TX0+19]=6
    LV[y,TX0+15:TX0+19]=9; LV[y+1:y+4,TX0+16:TX0+18]=10
    for (gy,gx) in ((y-1,TX0+15),(y-1,TX0+17),(y+5,TX0+16),(y+5,TX0+18),(y+2,TX0+13),(y+2,TX0+20)):
        MAT[gy,gx]=2; LV[gy,gx]=4

# ---- 3 raised building (chamfered), top left
def building(x0,y0,x1,y1,ch=8,face=7):
    obj=np.zeros((H,W),bool)
    for y in range(y0,y1+face):
        for x in range(x0,x1):
            dy=min(y-y0,(y1+face)-1-y); dx=min(x-x0,x1-1-x)
            if dx+dy>=ch: obj[y,x]=True
    drop_shadow(obj,10,12,2)
    top=obj&(yy<y1)
    facem=obj&(yy>=y1)
    MAT[obj]=0
    LV[top]=5; LV[facem]=2
    # face bands
    LV[facem&(yy==y1)]=3; LV[facem&(yy>=y1+face-2)]=1
    # rim light / dark on top
    e=top&~(np.roll(top,1,0)&np.roll(top,1,1))
    LV[e]=7
    e2=top&~(np.roll(top,-1,0)&np.roll(top,-1,1))
    LV[e2&~e]=3
    # edge outline darkest
    out=obj&~(np.roll(obj,1,0)&np.roll(obj,-1,0)&np.roll(obj,1,1)&np.roll(obj,-1,1))
    LV[out&~e]=0
    return obj,top
b,top=building(30,70,226,182,ch=10,face=9)
# inner raised roof block
b2,top2=building(70,96,180,152,ch=6,face=6)
LV[top2]=6
e=top2&~(np.roll(top2,1,0)&np.roll(top2,1,1)); LV[e]=8
# roof vents + panel lines
for x in range(44,64,4): LV[110:150,x]=3; LV[110:150,x+1]=6
LV[118:120,190:214]=3; LV[120,190:214]=7
for x in (198,206): bevel(x,128,x+6,160,7,2); LV[129:159,x+1:x+5]=4
# side blocks (struts) left/right
for (x0,y0) in ((22,98),(22,138),(220,98),(220,138)):
    o,t=building(x0,y0,x0+16,y0+22,ch=3,face=4)
# hazard band on the building front
for x in range(40,216):
    for y in range(184,188):
        if ((x+y)//4)%2==0 and MAT[y,x]==0 and LV[y,x]>=1: MAT[y,x]=4; LV[y,x]=0
        elif MAT[y,x]==0: MAT[y,x]=4; LV[y,x]=1

# ---- 4 fuel tanks (pixel spheres), lower left
def tank(cx,cy,r):
    obj=(xx-cx)**2+(yy-cy)**2<=r*r
    drop_shadow(obj,9,11,2)
    nx=(xx-cx)/r; ny=(yy-cy)/r; nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1))
    lgt=(-0.55*nx-0.6*ny+0.58*nz)
    v=np.clip(lgt*7+1.2,1,7)
    lv=np.floor(v).astype(int); frac=v-lv
    lv=np.where((frac>0.5)&CHK,lv+1,lv)
    MAT[obj]=0; LV[obj]=lv[obj]
    ring=obj&((xx-cx)**2+(yy-cy)**2>(r-2)**2); LV[ring]=np.minimum(LV[ring],2)
    cap=(xx-cx+3)**2+(yy-cy+3)**2<=(r*0.35)**2
    capr=cap&~((xx-cx+3)**2+(yy-cy+3)**2<=(r*0.35-2)**2)
    LV[capr]=2; LV[cap&~capr]=6
    return obj
tanks=[tank(48,470,24),tank(104,470,24),tank(48,526,24),tank(104,526,24)]
# connecting pipes between tanks
for (x0,x1,y) in ((72,80,470),(72,80,526)):
    LV[y-3:y+3,x0:x1]=5; LV[y-3,x0:x1]=7; LV[y+2,x0:x1]=2
for (x,y0,y1) in ((48,494,502),(104,494,502)):
    LV[y0:y1,x-3:x+3]=5; LV[y0:y1,x-3]=7; LV[y0:y1,x+2]=2

# ---- 5 horizontal pipe over the trench
PY=300
pobj=(yy>=PY)&(yy<PY+14)
drop_shadow(pobj,0,8,2)
band=[7,6,6,5,5,4,4,4,3,3,2,2,1,0]
for i,v in enumerate(band): LV[PY+i,:]=v; MAT[PY+i,:]=0
for x in range(6,W-6,44):   # flanges
    LV[PY-2:PY+16,x:x+5]=5; LV[PY-2,x:x+5]=8; LV[PY-2:PY+16,x]=7; LV[PY+15,x:x+5]=1; LV[PY-2:PY+16,x+4]=2
    MAT[PY-2:PY+16,x:x+5]=0
# elbow block where it meets the right side
o,t=building(250,286,290,330,ch=5,face=5)

# ---- 6 landing pad, lower right
cx,cy,R=262,520,62
pad=(xx-cx)**2+(yy-cy)**2<=R*R
LV[pad]=2
rim=pad&((xx-cx)**2+(yy-cy)**2>(R-3)**2)
ang=np.arctan2(yy-cy,xx-cx)
LV[rim&(ang<-0.3)&(ang>-2.6)]=5; LV[rim&~((ang<-0.3)&(ang>-2.6))]=1
for rr,w in ((44,3),(24,2)):
    ring=pad&(np.abs(np.sqrt((xx-cx)**2+(yy-cy)**2)-rr)<w/2+0.3)
    dash=((np.degrees(ang)+360)%45)<32
    MAT[ring&dash]=4; LV[ring&dash]=1
# ---- 7 hazard stripes along the trench edges near the pad
for y in list(range(420,452))+list(range(590,620)):
    for x in range(TX1,TX1+6):
        MAT[y,x]=4; LV[y,x]=1 if ((x+y)//4)%2==0 else 0

# ---- 8 flesh masses
FL=np.zeros((H,W),bool); FLV=np.zeros((H,W),float)
def lump(cx,cy,r):
    m=(xx-cx)**2+(yy-cy)**2<=r*r
    nx=(xx-cx)/r; ny=(yy-cy)/r; nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1))
    l=(-0.55*nx-0.6*ny+0.58*nz)
    new=m&(~FL | (l>FLV-0.15))
    FLV[new]=l[new]; FL[m]=True
def tendril(x,y,ang,length,w):
    pts=[]
    for i in range(length):
        ang+=random.uniform(-0.25,0.25)
        x+=math.cos(ang); y+=math.sin(ang)
        ww=max(2,round(w*(1-0.75*i/length)))
        m=(xx-x)**2+(yy-y)**2<=(ww/2+0.3)**2
        FL[m]=True; FLV[m]=np.maximum(FLV[m]*0,0.15) if False else 0.2
        if i>8 and random.random()<0.04 and w>4:
            tendril(x,y,ang+random.choice((-0.9,0.9)),int((length-i)*0.6),w-1)
def mass(cx,cy,n,rr):
    for k in range(n):
        a=random.uniform(0,6.28); d=random.uniform(0,rr*0.9)
        lump(cx+math.cos(a)*d,cy+math.sin(a)*d,random.uniform(rr*0.35,rr*0.6))
    for k in range(6):
        a=k*1.05+random.uniform(0,0.5)
        tendril(cx+math.cos(a)*rr*0.7,cy+math.sin(a)*rr*0.7,a,random.randint(18,34),7)
random.seed(11)
mass(252,236,9,32)      # creeping over the building corner
mass(140,596,8,26)      # by the tanks / bottom
mass(318,402,7,22)
# keep flesh out of the loop seam
FL[:4]=False; FL[-4:]=False
drop_shadow(FL,4,5,2)
v=np.clip(FLV*7+2,1,8); lv=np.floor(v).astype(int)
lv=np.where(((v-lv)>0.5)&CHK,lv+1,lv)
MAT[FL]=1; LV[FL]=lv[FL]
edge=FL&~(np.roll(FL,1,0)&np.roll(FL,-1,0)&np.roll(FL,1,1)&np.roll(FL,-1,1))
LV[edge]=0
# glossy highlight specks on big lumps
hi=FL&(FLV>0.93)
LV[hi]=9

# ---- 9 small fires + smoke
def fire(cx,cy):
    shape=["....1.....","...12..1..","...121.12.","..12321121",".1234321.1","12344321..","1234443211",".12344321.","..123321..","...1221..."]
    for j,row in enumerate(shape):
        for i,ch in enumerate(row):
            if ch!='.':
                MAT[cy+j,cx+i]=3; LV[cy+j,cx+i]=[0,3,4,6,8][int(ch)]
    sm=((xx-(cx-4))**2+(yy-(cy-6))**2<=49)|((xx-(cx-12))**2+(yy-(cy-13))**2<=36)|((xx-(cx-19))**2+(yy-(cy-19))**2<=20)
    m=sm&(MAT==0); LV[m]=np.where(CHK[m],0,1)[...]
fire(60,262); fire(214,402)

# ---- render
out=np.zeros((H,W,3))
ramps={0:SR,1:FR,2:AR,3:XR,4:HZ}
for m,R in ramps.items():
    sel=MAT==m
    li=np.clip(LV[sel],0,len(R)-1)
    out[sel]=np.array(R)[li]
img=Image.fromarray(np.clip(out,0,255).astype(np.uint8))
img.save('/tmp/tk/tk.png')
print('colours',len(set(map(tuple,np.asarray(img).reshape(-1,3)))))
