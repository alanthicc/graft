#!/usr/bin/env python3
"""The Ossuary as a solid (Pat, Dec 26: "she needs to be dense", "i want this done right"): her depth and her flanks from Pat's three paintings.
1. build(): points that can be recognised in the front view and in a side view (LR, LL by eye, on a 900 px grid; more found round them by SIFT)
   give, for every point of the front, how far it moves when she turns: that is its depth. Saved as depth.npz, one map a side, in game pixels.
2. under(): the side painting turned back to each pose and laid UNDER the hull. Nothing of it shows when she is level. Bone, faces and arms are
   taken out of it, because the hull drawn over it brings its own; the colours are fitted to the game's.
(the three pictures are kept in the project files, ossuary-banking/side-art/tool-input)
usage: python3 tools/godot/ossuary_depth.py <folder with F.png (front), R.png, L.png, all 1254 square>; then ossuary_bank.py and its mesh step
writes tools/godot/ossuary_depth.npz and godot/art/side/ossuary_{l,r}N.png"""
import os, sys
import cv2, numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
T=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','..','godot','art')
POSES=20; K=1254/900
F=cv2.imread(f'{T}/F.png')
def game():
    from PIL import Image
    c=Image.new('RGBA',(242,331),(20,28,38,255))
    for k in ['bio_b4']+['bio_b4_'+q for q in ('TL','BL','TR','BR','AL','AR')]: c.alpha_composite(Image.open(f'{ART}/{k}.png').convert('RGBA'))
    return np.asarray(c)[...,2::-1].astype('f4')
# F point : R point / L point (900 scale)
LR=[(460,805,339,805),(448,32,466,32),(470,32,484,30),(364,20,412,15),(151,347,185,360),(400,153,375,148),(345,110,270,115),(598,118,585,118),
(678,247,525,248),(665,282,512,280),(700,278,540,280),(238,247,202,260),(217,278,190,288),(252,278,212,288),(240,440,183,444),(213,460,165,462),(242,475,190,477),
(677,442,508,446),(703,460,533,468),(676,475,503,484),(460,376,325,380),(545,385,400,390),(460,422,330,425),(662,138,612,133),(757,313,668,317),
(718,362,592,355),(735,500,605,522),(428,730,305,728),(493,730,352,732),(335,565,265,570),(585,570,443,575),(324,420,251,425),(590,445,442,452),(280,585,222,580),(640,585,512,585)]
LL=[(460,805,586,805),(448,32,515,30),(470,32,532,32),(364,20,462,13),(151,347,228,348),(400,153,511,145),(327,257,448,255),(132,250,185,230),(257,122,341,112),
(345,110,440,110),(598,118,630,118),(238,247,388,240),(217,278,370,270),(252,278,404,274),(678,247,745,252),(665,282,735,284),(700,278,769,280),
(240,440,413,442),(213,460,386,465),(242,475,416,477),(677,442,768,440),(703,460,793,461),(676,475,767,474),(377,386,540,388),(460,376,616,379),(544,386,674,392),(460,422,608,422),
(662,138,698,146),(757,313,780,325),(718,362,750,362),(735,500,768,512),(198,362,325,345),(182,500,297,522),(428,730,570,730),(493,730,620,728),(335,565,476,565),(585,570,667,575),
(324,420,480,422),(588,445,690,447),(280,585,405,575),(640,585,706,580)]
gF=cv2.cvtColor(F,6)
sift=cv2.SIFT_create(12000,contrastThreshold=.006)
def build(n):
    lm=np.array(LR if n=='R' else LL,float)*K; S=cv2.imread(f'{T}/{n}.png'); gS=cv2.cvtColor(S,6)
    kf,df=sift.detectAndCompute(gF,None); ks,ds=sift.detectAndCompute(gS,None)
    ks_=np.array([k.pt for k in ks]); P=lm[:,:2]; Q=lm[:,2:]
    for it,(rad,sm) in enumerate([(40,40),(26,20),(18,10)]):      # guided matches: near where the landmarks say
        f=RBFInterpolator(P/100,Q,smoothing=.5)
        kp=np.array([k.pt for k in kf]); pr=f(kp/100); f0=RBFInterpolator(lm[:,:2]/100,lm[:,2:],smoothing=.05)(kp/100);         t=cKDTree(ks_); near=t.query_ball_point(pr,rad); PP=[];QQ=[]
        for i,c in enumerate(near):
            if len(c)<2: continue
            d=np.linalg.norm(ds[c]-df[i],axis=1); o=np.argsort(d)
            far=[j for j in o[1:] if np.hypot(*(ks_[c[j]]-ks_[c[o[0]]]))>4]
            if d[o[0]]<260 and np.abs(ks_[c[o[0]]]-f0[i]).max()<22 and (not far or d[o[0]]<.8*d[far[0]]): PP.append(kp[i]);QQ.append(ks_[c[o[0]]])
        PP=np.array(PP);QQ=np.array(QQ)
        # neighbours must agree
        D=QQ-PP; tt=cKDTree(PP); _,ix=tt.query(PP,k=9); med=np.median(D[ix],axis=1); ok=np.abs(D-med).max(1)<9
        u,iu=np.unique(np.round(PP[ok]/6),axis=0,return_index=True)
        print(n,it,len(PP),ok.sum(),len(iu)); P=np.vstack([lm[:,:2],PP[ok][iu]]);Q=np.vstack([lm[:,2:],QQ[ok][iu]])
    np.savez(f'{T}/m{n}.npz',P=P,Q=Q)
    g=np.mgrid[0:1254:12,0:1254:12]; yy,xx=g; q=RBFInterpolator(P/100,Q,smoothing=.6)(np.c_[xx.ravel(),yy.ravel()]/100)
    m=[cv2.resize(q[:,i].reshape(xx.shape).astype('f4'),(1260,1260),interpolation=cv2.INTER_CUBIC)[:1254,:1254] for i in (0,1)]
    np.save(f'{T}/f{n}.npy',np.stack(m))
SC=.264; OX=43.0; CX=126.1; TH=np.radians(42); PIV={'R':138.,'L':213.}; W,H=242,331; SS=4; PAD=48
G=game()
f=cv2.warpAffine(cv2.GaussianBlur(F,(0,0),1.6),np.float32([[SC,0,-OX],[0,SC,0]]),(W,H),flags=cv2.INTER_LINEAR).astype('f4')
def feat(c): c=c/255; b,g,r=c[...,0],c[...,1],c[...,2]; return np.stack([np.ones_like(b),b,g,r,b*b,g*g,r*r,b*g,g*r,b*r],-1)
m=(np.abs(f-G).max(2)<70); m[100:205,65:190]=0; m&=(f.max(2)>40)
C,*_=np.linalg.lstsq(feat(f[m]),G[m],rcond=None); print('colour err',np.abs(feat(f[m])@C-G[m]).mean(), m.sum())
def recolor(i): return np.clip(feat(i.astype('f4'))@C,0,255)
WALL=[(0,600),(60,640),(190,665),(260,728),(500,735),(620,690),(700,610),(900,560)]
def depth(n):      # Z of the front view, game px, from field
    q=np.load(f'{T}/f{n}.npy')[0]; u=np.arange(W)+.5; v=np.arange(H)+.5; mx=((u+OX)/SC).astype('f4'); my=(v/SC).astype('f4')
    xs=cv2.remap(q,np.tile(mx,(H,1)),np.tile(my[:,None],(1,W)),1,borderMode=cv2.BORDER_REPLICATE)*SC
    z=(xs-PIV[n]-(u-CX)*np.cos(TH))/np.sin(TH); return z if n=='L' else -z
def side(n):
    S=cv2.imread(f'{T}/{n}.png'); d=np.load(f'{T}/m{n}.npz'); P,Q=d['P'],d['Q']
    g=RBFInterpolator(np.c_[Q[:,0],P[:,1]]/100,np.c_[P[:,0],Q[:,1]],smoothing=.6)
    a=np.arange(0,1260,12.); xx,yy=np.meshgrid(a,a); r=g(np.c_[xx.ravel(),yy.ravel()]/100).reshape(len(a),len(a),2).astype('f4')
    bg=S[4,4].astype(int); al=(np.abs(S.astype(int)-bg).max(2)>11).astype('u1'); al=cv2.morphologyEx(al,cv2.MORPH_CLOSE,np.ones((7,7),'u1'))
    N,l,st,_=cv2.connectedComponentsWithStats(al); al=(l==1+np.argmax(st[1:,4])).astype('u1')
    inv,l2,s2,_=cv2.connectedComponentsWithStats(1-al); 
    for i in range(1,inv):
        if s2[i,4]<1500: al[l2==i]=1
    al=cv2.erode(al,np.ones((3,3),'u1'))
    poly={'R':[[(30,890),(30,740),(165,595),(262,590),(262,690),(130,890)],[(380,890),(380,780),(440,660),(455,612),(505,585),(565,612),(560,690),(490,890)]],
          'L':[[(340,740),(345,690),(370,610),(420,580),(465,600),(470,740),(470,890),(370,890)],[(675,640),(690,590),(745,585),(840,760),(890,890),(760,890)]]}[n]
    cut=np.zeros_like(al)
    for p in poly: cv2.fillPoly(cut,[(np.array(p)*K).astype(int)],1)
    c=S.astype(int); bone=((c[...,2]>120)&(c[...,2]-c[...,0]<75)&(c[...,0]>75)).astype('u1'); bone=cv2.morphologyEx(bone,cv2.MORPH_OPEN,np.ones((5,5),'u1')); bone=cv2.dilate(cv2.morphologyEx(bone,cv2.MORPH_CLOSE,np.ones((15,15),'u1')),np.ones((27,27),'u1'))
    x=np.arange(1254)/K; keep=(x<150) if n=='L' else (x>770); bone[:,keep]=0
    hole=((bone|cut)&al); S2=cv2.resize(S,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); h2=cv2.resize(hole,(627,627),interpolation=0)
    fill=cv2.resize(cv2.inpaint(S2,(h2|(1-cv2.resize(al,(627,627),interpolation=0))),6,cv2.INPAINT_TELEA),(1254,1254))
    S=np.where(hole[...,None]>0,fill,S); al[cut>0]=0
    # rectified rows
    R=(np.arange(H*SS)+.5)/SS/SC; X=np.arange(1254,dtype='f4'); big=lambda i:cv2.remap(r[...,i],np.tile(X/12,(H*SS,1)),np.tile((R/12).astype('f4')[:,None],(1,1254)),1)
    xf,yr=big(0),big(1); xs=np.tile(X,(H*SS,1))
    img=cv2.remap(S,xs,yr,1).astype('f4'); a=cv2.remap(al*255,xs,yr,1).astype('f4')/255
    wall=np.interp(R/K,*zip(*WALL)).astype('f4')
    if n=='L': wall=920-wall; xf=np.maximum(xf,wall[:,None]*K)
    else: xf=np.minimum(xf,wall[:,None]*K)
    far=np.abs(X/K-(460))/420
    img=recolor(img)*np.clip(1.12-.22*far[None,:,None],.6,1)
    return img*a[...,None],a,xf*SC-OX,xs*SC
def under(s,n,deg):
    img,a,xf,xs=s; p=abs(np.radians(deg)); b=np.sin(p)/np.sin(TH); w=np.sin(TH-p)/np.sin(TH)
    x=w*(xf-CX)+b*(xs-PIV[n])+CX+PAD; x=np.maximum.accumulate(x,1)+np.arange(1254)*1e-4
    out=np.zeros((H*SS,(W+2*PAD)*SS,4),'f4'); t=(np.arange((W+2*PAD)*SS)+.5)/SS; cols=np.arange(1254,dtype='f4')
    mp=np.stack([np.interp(t,x[y],cols,left=0,right=0) for y in range(H*SS)]).astype('f4'); yy=np.tile(np.arange(H*SS,dtype='f4')[:,None],(1,len(t)))
    o=cv2.remap(np.dstack([img,a]).astype('f4'),mp,yy,1); o=cv2.resize(o,(W+2*PAD,H),interpolation=cv2.INTER_AREA)
    A=o[...,3]; rgb=o[...,:3]/np.maximum(A[...,None],1e-3); return np.dstack([np.clip(rgb,0,255),np.where(A>.5,255,0)]).astype('u1')
if __name__=='__main__':
    for n in 'RL': build(n)
    np.savez_compressed(f'{HERE}/ossuary_depth.npz',**{n:np.round(depth(n)*8).astype('i2') for n in 'RL'})
    os.makedirs(f'{ART}/side',exist_ok=True)
    for n in 'RL':
        s=side(n)
        for p in range(1,POSES+1): cv2.imwrite(f'{ART}/side/ossuary_{"r" if n=="L" else "l"}{p}.png',under(s,n,p))
