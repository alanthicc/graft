# the lit paintings into the game: python3 place.py <game folder> [menus] [ending] [opening]
import sys,os,cv2,numpy as np,importlib.util
from PIL import Image
D='/mnt/project-files/high-orbit-ui/new-wren-in-game/';U='/mnt/project-files/high-orbit-ui/';G=sys.argv[1];INK=np.array([9,7,10],np.float32)
sp=importlib.util.spec_from_file_location('finish',U+'print-finish/finish.py');fin=importlib.util.module_from_spec(sp);sp.loader.exec_module(fin)
rd=lambda p:cv2.imread(p)[:,:,:3]
def put(n,im,scale):
    b=U+'print-finish/before/'+n+'.webp';old=U+'print-finish/before/'+n+'-old-wren.webp'
    if os.path.exists(b) and not os.path.exists(old): os.replace(b,old)
    im=im.clip(0,255).astype(np.uint8);w=lambda p,o,q:Image.fromarray(np.dstack([o[...,2::-1],o[...,3:]])).save(p,quality=q,method=4,exact=True)
    w(b,im,95);w(G+'/art/ui/front/'+n+'.webp',fin.finish(im,scale,.8),92);print(n,im.shape)
def solid(im,thr=22,grow=13,close=61):   # his shape against the black on his left, everything inside it filled
    m=(im.max(2)>thr).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));e=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k))
    P=120;m=cv2.copyMakeBorder(m,P,P,P,P,cv2.BORDER_REPLICATE);m=cv2.morphologyEx(cv2.dilate(m,e(grow)),cv2.MORPH_CLOSE,e(close));n,l,st,_=cv2.connectedComponentsWithStats(m);m=(l==1+st[1:,4].argmax()).astype(np.uint8)
    n,l=cv2.connectedComponents(1-m);m=(l!=l[P+600,2]).astype(np.float32)
    return cv2.GaussianBlur(cv2.erode(m,e(5)),(0,0),1.5)[P:-P,P:-P]
def dark(e):      # black is let through: over the menus' ink it looks exactly as painted, and no edge shows when his light goes down
    a=np.clip((e-INK).max(2)/40,0,1);a=cv2.GaussianBlur(a,(0,0),.8);A=np.maximum(a,.02)[...,None];return np.dstack([np.where(a[...,None]<.03,INK,(INK+(e-INK)/A).clip(0,255)),a*255])
def menus():
    # over us, cut from the red: where red fades into his ink line, that fading is the transparency
    r=cv2.resize(rd(D+'raw-standing.png'),None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4).astype(np.float32);l=rd(D+'lit-standing.png').astype(np.float32);bg=np.array([1,0,139],np.float32)
    s=(np.abs(r-bg).max(2)<42).astype(np.uint8);n,c,st,_=cv2.connectedComponentsWithStats(s,connectivity=4);keep=np.zeros(n,bool);keep[1:]=st[1:,4]>70;s=keep[c].astype(np.uint8)
    near=cv2.dilate(s,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))>0;gb=np.maximum(r[...,0],r[...,1]);mix=near&(gb<30+.12*r[...,2])
    a=np.ones(r.shape[:2],np.float32);a[mix]=1-np.clip(r[...,2][mix]/136,0,1);a[s>0]=0;a[a<.06]=0;l[mix]=INK
    put('wren_standing',np.dstack([l,a*255])[:,850:2610],1.47)
    e=rd(D+'lit-eye.png').astype(np.float32);x=np.arange(e.shape[1])[None]/2.;y=np.arange(e.shape[0])[:,None]/2.
    k=np.clip((x-(735-.17*y))/75,0,1);k=np.where(y<470,np.maximum(k,np.clip((470-y)/40,0,1)),k)[...,None];k=k*np.where(y>300,np.clip((1185-x)/25,0,1),1)[...,None];e=INK+(e-INK)*k   # his jacket sinks into the dark on the left, his hair does not
    a=solid(e);a=np.maximum(a,np.clip((x-860)/60,0,1));put('wren_eye',np.dstack([e,a*255])[:,1300:2408],1.4)
    e=rd(D+'lit-alone.png').astype(np.float32);put('wren_alone',dark(e)[:,660:2688],1.4)
    e=rd(U+'wren-alternate-study/glove.png').astype(np.float32);put('wren_fist',dark(e)[:,730:2310],1.4)
def ending():
    r=cv2.resize(rd(D+'raw-ending.png'),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);d=(r.max(2)<13).astype(np.uint8);d[:,1500:]=0;d=cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
    n,l=cv2.connectedComponents(d);m=(l==l[400,400]).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8));p=cv2.copyMakeBorder(m,60,60,60,60,cv2.BORDER_REPLICATE).astype(np.float32);m=(cv2.GaussianBlur(p,(0,0),9)[60:-60,60:-60]>.5).astype(np.uint8);cv2.imwrite(D+'ending-window.png',(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)*255).astype(np.uint8))
    f=rd(D+'lit-ending.png');win=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2);R={'wide':(0,0,2688,1512,1920),'near':(950,98.125,1500,843.75,1920),'near_out':(950,98.125,1572,868.75,2012),'wren':(785,215.625,1900,1068.75,1920),'wren2':(1245,148.4375,1250,703.125,1920)}
    def cut(im,n,edge=(0,0,0)): x,y,w,h,px=R[n];k=px/w;return cv2.warpAffine(im,np.float32([[k,0,-x*k],[0,k,-y*k]]),(px,round(h*k)),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderValue=edge).astype(np.float32)
    def save(n,im,cool=False): o=fin.finish(im.clip(0,255).astype(np.uint8),1.,.8,cool);Image.fromarray(np.dstack([o[...,2::-1],o[...,3:]])).save(G+'/art/ending/'+n+'.webp',quality=90,method=4);print(n,o.shape)
    ink=INK.tolist()
    for n in('wide','near'):
        c,g=cut(f,n,ink),cut(win,n)[...,None];save(n,np.dstack([np.where(g<.98,(c-INK*g)/np.maximum(1-g,.02),INK),(1-g)*255]))
    save('near_out',cut(rd('/mnt/project-files/story/high-orbit-ending/pictures/kill-out.png'),'near_out',ink),True)
    e=rd(D+'lit-eye.png').astype(np.float32);e*=np.clip((2680-np.arange(e.shape[1]))/150.,0,1)[None,:,None]
    for n in('wren','wren2'): save(n,cut(e.astype(np.uint8),n)*np.float32([.92,.86,.82]))
def hangar():     # the same two pictures as tools/godot/ending_art.py makes, from the hangar with him in his new clothes
    im=rd(D+'hangar-new-wren.png');w,h=1997,round(1512*1997/2688);im=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255;Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    r=np.clip((im[...,2]-im[...,1]*1.5-.1)*2.2,0,1)*(np.hypot((X/w-.5)*16/9,Y/h-.295)<.22);g=cv2.GaussianBlur(r,(0,0),38)[...,None]*np.float32([.05,.04,.5]);r=r[...,None]
    for n,o in(('hangar_lo',im*(1-.25*r)+g*.15),('hangar_hi',im*(1+.4*r)+g*.9)): o=fin.finish((o*255).clip(0,255).astype(np.uint8),1.,.8);print(n,o.shape,cv2.imread(G+'/art/ending/'+n+'.webp').shape);Image.fromarray(o[...,::-1]).save(G+'/art/ending/'+n+'.webp',quality=90,method=4)
def opening():
    W,H=1920,1080;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);X,Y=xx/W,yy/H;src=open('/mnt/project-files/story/high-orbit-opening/source/bake.py').read();i=src.index('P=[(');ns={};exec(src[i:src.index('K=4')],ns);P=ns['P']      # the old roots, which fit: both paintings copy the old framing
    S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));vig=(1-.35*np.clip(np.hypot(X-.5,Y-.5)*1.5-.35,0,1))[...,None];noise=np.random.default_rng(1).normal(0,.006,(H,W,1)).astype(np.float32);RED=np.float32([40,30,255])
    def roots(tr,skip=(),extra=()):
        T=np.full((1512,2688),9.,np.float32);r=np.random.default_rng(4)
        for k,(pts,t0,t1,wd) in enumerate([(tr(p),a,b,c) for p,a,b,c in P]+list(extra)):
            if k in skip: continue
            q=[np.float32(p) for p in pts];q=[q[0]]+q+[q[-1]];o=[.5*(2*q[i]+(q[i+1]-q[i-1])*z+(2*q[i-1]-5*q[i]+4*q[i+1]-q[i+2])*z*z+(3*q[i]-q[i-1]-3*q[i+1]+q[i+2])*z**3) for i in range(1,len(q)-2) for z in np.linspace(0,1,24,endpoint=False)]
            o=(np.array(o)+np.convolve(r.normal(0,2.2,len(o)),np.ones(9)/9,'same')[:,None])*2
            for i in range(len(o)-1): z=i/len(o);cv2.line(T,tuple(int(v) for v in o[i]),tuple(int(v) for v in o[i+1]),t0+(t1-t0)*z,max(2,int(round((11-6.5*z)*wd))),cv2.LINE_8)
        return T
    def bake(n,raw,lit,T,win,ps,skin,k0):
        a=cv2.resize(rd(D+raw),(2688,1512),interpolation=cv2.INTER_CUBIC).max(2);a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,((33,33) if n!='neck' else (17,17)))).astype(np.float32);K=cv2.GaussianBlur(S(skin[0],skin[1],cv2.GaussianBlur(a,(0,0),1.5)),(0,0),1.2);l=rd(D+lit).astype(np.float32)/255;x,y,w=win;k=W/w;M=np.float32([[k,0,-x*k],[0,k,-y*k]]);cam=lambda q:cv2.warpAffine(q,M,(W,H),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        im=cam(l)
        for nm,p in ps:
            c=cv2.GaussianBlur(np.clip((p-T)/.03+.5,0,1).astype(np.float32),(0,0),1.3);v=cam(np.clip(c*1.3,0,1)*K)[...,None];h=cam((cv2.GaussianBlur(c,(0,0),13)*1.5+cv2.GaussianBlur(c,(0,0),42)*1.6)*(.12+.88*K))[...,None]
            for s,B in(('lo',0.),('hi',1.)):
                o=im*k0*(.80+.35*B);o=o*(1-.75*v)+v*np.float32([.10,.07,.62+.38*B])*(.55+.75*B)+v*max(0,B-.4)*.5+h*RED/255*(.06+.42*B)
                Image.fromarray((np.clip(o*vig+noise,0,1)*255).round().astype(np.uint8)[...,::-1]).save(f'{G}/art/opening/{nm}_{s}.webp',quality=90,method=4)
        print(n)
    nk=lambda p:[((a-550)*1344/430,(b-251.1)*1344/430) for a,b in p];fc=lambda p:[((a-448)*3.36,(b-125.5)*3.36) for a,b in p]
    bake('neck','raw-neck.png','lit-neck.png',roots(nk),(0,0,2688),[(f'neck{j}',p) for j,p in enumerate((.10,.28,.44,.60,.78,1.))],(48,80),.95)
    T=roots(fc);bake('far','raw-face.png','lit-face.png',T,(0,0,2688),[('far',1.)],(50,78),.9);bake('face','raw-face.png','lit-face.png',T,(380,130,2060),[('face',1.)],(50,78),.9)
if __name__=='__main__':
    for n in sys.argv[2:]: globals()[n]()
