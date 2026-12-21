"""Optional standalone shader evidence: EGL/GLES 3 surfaceless renderer.
Translates only Godot canvas declarations to GLSL ES; actual fragment math unchanged.
This is not a Godot gameplay capture. Run from any directory with Mesa EGL, numpy/Pillow.
Args: shader-dir art.png output-dir.
"""
from pathlib import Path
import ctypes as C
import re, sys
import numpy as np
from PIL import Image, ImageDraw

D=Path(sys.argv[1]); ART=Path(sys.argv[2]); OUT=Path(sys.argv[3]); OUT.mkdir(exist_ok=True,parents=True)
E=C.CDLL("libEGL.so.1"); G=C.CDLL("libGLESv2.so.2")
i=C.c_int; u=C.c_uint; p=C.c_void_p; f=C.c_float; s=C.c_char_p
def bind(lib,name,ret,args):
    fn=getattr(lib,name);fn.restype=ret;fn.argtypes=args;return fn
def egl(name,ret,args):return bind(E,name,ret,args)
def gl(name,ret,args):return bind(G,name,ret,args)
d=egl("eglGetPlatformDisplay",p,[u,p,p])(0x31DD,None,None)
a=i();b=i()
assert egl("eglInitialize",u,[p,C.POINTER(i),C.POINTER(i)])(d,C.byref(a),C.byref(b))
assert egl("eglBindAPI",u,[u])(0x30A0)
attrs=(i*15)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038,0,0)
cfg=p(); n=i()
assert egl("eglChooseConfig",u,[p,p,p,i,p])(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
W,H=480,600
surf=egl("eglCreatePbufferSurface",p,[p,p,p])(d,cfg,(i*5)(0x3057,W,0x3056,H,0x3038))
ctx=egl("eglCreateContext",p,[p,p,p,p])(d,cfg,None,(i*3)(0x3098,3,0x3038))
assert surf and ctx and egl("eglMakeCurrent",u,[p,p,p,p])(d,surf,surf,ctx)
print("Renderer:",gl("glGetString",s,[u])(0x1F01).decode())
def compile_shader(kind,src):
    sh=gl("glCreateShader",u,[u])(kind)
    src=src.encode(); csrc=s(src)
    gl("glShaderSource",None,[u,i,p,p])(sh,1,C.byref(csrc),None)
    gl("glCompileShader",None,[u])(sh)
    ok=i();gl("glGetShaderiv",None,[u,u,p])(sh,0x8B81,C.byref(ok))
    if not ok.value:
        log=C.create_string_buffer(16384);gl("glGetShaderInfoLog",None,[u,i,p,p])(sh,len(log),None,log)
        raise RuntimeError(log.value.decode())
    return sh
vs=compile_shader(0x8B31,"""#version 300 es
out vec2 UV;
void main(){vec2 pos=vec2((gl_VertexID==1)?3.0:-1.0,(gl_VertexID==2)?3.0:-1.0); gl_Position=vec4(pos,0.,1.); UV=vec2((pos.x+1.)*.5,(1.-pos.y)*.5);}
""")
def program(path):
    code=path.read_text()
    code=re.sub(r'^shader_type.*?;|^render_mode.*?;','',code,flags=re.M)
    code=re.sub(r'(uniform\s+\w+\s+\w+)\s*(?:\:[^;=]+)?\s*(?:=[^;]+)?;',r'\1;',code)
    code=code.replace("void fragment()","void main()").replace("COLOR =","fragColor =")
    fs=compile_shader(0x8B30,"#version 300 es\nprecision highp float;\nin vec2 UV; out vec4 fragColor;\n"+code)
    prog=gl("glCreateProgram",u,[])()
    for sh in (vs,fs):gl("glAttachShader",None,[u,u])(prog,sh)
    gl("glLinkProgram",None,[u])(prog);ok=i();gl("glGetProgramiv",None,[u,u,p])(prog,0x8B82,C.byref(ok))
    if not ok.value:
        log=C.create_string_buffer(16384);gl("glGetProgramInfoLog",None,[u,i,p,p])(prog,len(log),None,log);raise RuntimeError(log.value.decode())
    return prog
tex=u();gl("glGenTextures",None,[i,p])(1,C.byref(tex));gl("glBindTexture",None,[u,u])(0x0DE1,tex)
img=Image.open(ART).convert("RGBA"); data=np.ascontiguousarray(img)
for key,val in [(0x2800,0x2601),(0x2801,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:
    gl("glTexParameteri",None,[u,u,i])(0x0DE1,key,val)
gl("glTexImage2D",None,[u,i,i,i,i,i,u,u,p])(0x0DE1,0,0x8058,img.width,img.height,0,0x1908,0x1401,data.ctypes.data)
gl("glViewport",None,[i,i,i,i])(0,0,W,H)
old=program(D/"leech_hollow_mantle.gdshader");new=program(D/"leech_hollow_lensed.gdshader")
def render(prog,clock,depth=3.,opening=1.,flash=1.,drift=0.,intake=0.):
    gl("glUseProgram",None,[u])(prog)
    loc=gl("glGetUniformLocation",i,[u,s])
    for k,v in dict(logical_size=(240.,300.),heart_uv=(.5,.56),screen_origin=(60.,332.),opening=opening,depth=depth,clock=clock,intake=intake,flash_k=flash,drift=drift,mantle_size=(136.,190.),fold_gain=1.28).items():
        l=loc(prog,k.encode())
        if l<0: continue
        if isinstance(v,tuple):gl("glUniform2f",None,[i,f,f])(l,*v)
        else:gl("glUniform1f",None,[i,f])(l,v)
    gl("glUniform1i",None,[i,i])(loc(prog,b"mantle_art"),0)
    gl("glDrawArrays",None,[u,i,i])(4,0,3)
    pix=np.zeros((H,W,4),np.uint8)
    gl("glReadPixels",None,[i,i,i,i,u,u,p])(0,0,W,H,0x1908,0x1401,pix.ctypes.data)
    err=gl("glGetError",u,[])();assert err==0,hex(err)
    return Image.fromarray(np.flipud(pix).copy(),"RGBA")
def bg(im,c):
    base=Image.new("RGBA",im.size,c+(255,));base.alpha_composite(im);return base.convert("RGB")
def bbox(im):
    return im.getchannel("A").point(lambda a:255 if a>=128 else 0).getbbox()
# Four time samples across a full slow breath. Compare approved contour.
panels=[("Previous thin mantle",render(old,0.8)),("New lensing / t=0.8",render(new,0.8)),("New lensing / t=2.7",render(new,2.7))]
sheet=Image.new("RGB",(W*3,2*H+40),(20,19,27));draw=ImageDraw.Draw(sheet)
for k,(label,im) in enumerate(panels):
    draw.text((k*W+20,8),label,fill=(235,228,244))
    for j,c in enumerate([(17,16,23),(110,108,115)]):
        sheet.paste(bg(im,c),(k*W,24+j*H))
    print(label,"alpha bbox",bbox(im))
sheet.save(OUT/"hollow-lensing-render-proof.jpg",quality=92)
# Real rendered cutouts, no image editing. Temporal proof GIF: three-second field, native scale.
frames=[]
for j in range(38):
    im=render(new,j/10.)
    frames.append(bg(im,(20,18,26)).crop((85,130,400,570)).quantize(colors=48,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE))
frames[0].save(OUT/"hollow-lensing-motion.gif",save_all=True,append_images=frames[1:],duration=100,loop=0,optimize=True)
closed=np.array(render(new,1.,opening=0.))
assert closed[:,:,3].max()==0
for z in range(4):
    for fl in (.32,1.):
        for clock in (0.,1.9,3.8,16.):
            im=render(new,clock,depth=float(z),flash=fl,drift=-.8)
            rect=bbox(im);assert rect and rect[0]>5 and rect[1]>5 and rect[2]<W-5 and rect[3]<H-5
print("GLES: both shaders compiled and rendered; closed alpha zero; 32 depth/soft/time bounds checks pass.")
