"""Procedural original GRAFT projectile art. Requires numpy and Pillow.
Run: python build_filament_atlas.py [output_directory]
All dimensions are fixed by leech_filaments.gd. No source images are used.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

OUT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
OUT.mkdir(parents=True,exist_ok=True)
W,H,N,S=80,144,16,2
# pixel coordinates: 2 pixels per world unit; hit anchor (40,12)
X,Y=np.meshgrid((np.arange(W*S)+.5)/S-40,(np.arange(H*S)+.5)/S-12)
rows=["base","d1","d2","d3","braid1","braid2","braid3","maw"]
# normal-alpha compositing in premultiplied space before final straight-alpha conversion
def over(dst,rgb,a):
    a=np.clip(a,0,1)[...,None]
    dst[...,:3]=rgb*a+dst[...,:3]*(1-a)
    dst[...,3:]=a+dst[...,3:]*(1-a)

def ribbon(dst, phase, length,width,amp,mode,side=1,branch=0):
    u=np.clip((Y+5)/length,0,1)
    active=(Y>=-5)&(Y<=length-5)
    # Persistent S-profile, travel and curl are phase-shifted, not whole-sprite bobbing.
    if mode=="braid":
        center=side*amp*np.sin(phase-u*np.pi*3.7)*np.sin(np.pi*u)**.65
        depth=.58+.42*(.5+.5*side*np.cos(phase-u*np.pi*3.7))
    else:
        center=side*amp*(.66*np.sin(u*np.pi*1.65)+.34*np.sin(phase-u*np.pi*3.3))*np.sin(np.pi*u)**.75
        depth=1.
    if branch:
        start=.17 if branch>0 else .35
        v=np.clip((u-start)/(1-start),0,1)
        center+=branch*amp*1.10*np.sin(np.pi*v*.92)*np.sqrt(v)
        active &= u>=start
        profile=np.sin(np.pi*v)**.75
    else:
        profile=np.sin(np.pi*u)**.60
    # Narrow near the tip, fuller just behind it, then taper to a hair.
    twist=.66+.34*np.cos(phase-u*8.5+side*.7)**2
    half=np.maximum(.13,width*profile*twist*(1.12-.48*u))
    dist=np.abs(X-center)
    # The aperture is dark pigment; thin edges are shaded, not additive.
    alpha=np.clip((half-dist+.40)/.8,0,1)*active
    edge=np.clip((dist-half+1.85)/1.85,0,1)
    flowing=(.5+.5*np.sin(phase*1-u*12.0+side*.8))**3
    face=(.62+.38*flowing)*depth
    # A subtle backlit fringe, with one silver edge and violet shadow edge.
    bright=np.where(X<center,.80,1.0)
    silver=np.stack([.61+.33*face,.55+.38*face,.78+.19*face],axis=-1)
    silver=silver*bright[...,None]
    black=np.array([.009,.005,.022])
    rgb=black+(silver-black)*(edge[...,None]**0.88)
    # elongated specular glint at the tip, never a round pink orb
    tip=np.exp(-((u-.055)/.05)**2)*np.exp(-((X-center)/max(width*.4,.65))**2)
    rgb=rgb*(1-tip[...,None]*.8)+np.array([.94,.94,1.0])*tip[...,None]*.8
    if mode=="braid": alpha *= .70+.30*depth
    # very narrow violet fringe, too dim to resemble hostile fire
    halo=np.exp(-((dist-half)/1.5)**2)*.17*active*(.35+.65*profile)
    over(dst,np.array([.39,.27,.64]),halo)
    over(dst,rgb,alpha)
    if width>=2.8 and not branch and (mode!="braid" or side==1):
        sy=.25+.045*np.sin(phase)
        star=np.exp(-((u-sy)*length/0.54)**2-((X-center+.2)/.52)**2)*.75*(dist<half*.65)*active
        over(dst,np.array([.82,.81,.96]),star)

def frame(name,j):
    phase=2*np.pi*j/N
    dst=np.zeros((*X.shape,4),np.float32)
    if name=="base":
        ribbon(dst,phase,60,2.05,2.1,"side")
    elif name.startswith("braid"):
        d=int(name[-1]); length=76+10*d; amp=5.0+2.1*d
        # Complementary side phases alternate the brighter crossing strand.
        back=np.zeros_like(dst); front=np.zeros_like(dst)
        ribbon(back,phase,length,2.4+d*.33,amp,"braid",-1)
        ribbon(front,phase,length,2.4+d*.33,amp,"braid",1)
        def composite(a,b): return a+b*(1-a[...,3:])
        flip=np.cos(phase-np.clip((Y+5)/length,0,1)*np.pi*3.7)>0
        dst=np.where(flip[...,None],composite(front,back),composite(back,front))
    elif name=="maw":
        ribbon(dst,phase,111,3.45,12.2,"braid",-1)
        ribbon(dst,phase,111,3.45,12.2,"braid",1)
        ribbon(dst,phase+.7,103,2.2,8.5,"side",1,1)
        ribbon(dst,phase+1.9,100,1.9,8.8,"side",-1,-1)
    else:
        d=int(name[-1]); length=62+12*d; amp=8.0+1.9*d
        if d>=2: ribbon(dst,phase+.2,length*.94,1.65+d*.13,amp,"side",1,1)
        if d>=3: ribbon(dst,phase+1.1,length*.82,1.45,amp*.9,"side",1,-1)
        ribbon(dst,phase,length,2.65+d*.45,amp,"side")
    # Downsample premultiplied to avoid dark matte; then unpremultiply.
    dst=dst.reshape(H,S,W,S,4).mean(axis=(1,3))
    a=dst[...,3:]
    rgb=np.divide(dst[...,:3],a,out=np.zeros_like(dst[...,:3]),where=a>1e-5)
    return Image.fromarray(np.uint8(np.clip(np.concatenate([rgb,a],axis=-1)*255+.5,0,255)),"RGBA")

atlas=Image.new("RGBA",(W*N,H*len(rows)))
for i,name in enumerate(rows):
    for j in range(N): atlas.paste(frame(name,j),(j*W,i*H))
atlas.save(OUT/"fx_leech_filament_atlas.png",optimize=True)
# Native-scale frame samples on contrasting backgrounds. No external images.
proof=Image.new("RGB",(W*len(rows),H*2+28),(18,17,25))
from PIL import ImageDraw
draw=ImageDraw.Draw(proof)
for i,name in enumerate(rows):
    draw.text((i*W+3,3),name,fill=(220,213,240))
    tile=atlas.crop((5*W,i*H,6*W,(i+1)*H))
    proof.paste(tile,(i*W,22),tile)
    draw.rectangle((i*W,22+H,(i+1)*W-1,21+H*2),fill=(106,105,108))
    proof.paste(tile,(i*W,22+H),tile)
proof.save(OUT/"leech-filament-native-proof.png")
print(atlas.size)
