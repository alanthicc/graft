"""Banking for ships built from layers (Split Shell, Gunship): every layer is turned by the same rounded body, so plates, rims and
lights stay locked together. The paint is the ship's own; the far side drops away, the near side swings up, light moves across it.
roll(layers, whole, deg) -> layers. whole = the level ship drawn together: its outline and paint give the body its height."""
import numpy as np, cv2
S=4
def body(whole, depth, open_, relief=1.0):
    H,W=whole.shape[:2]; m=whole[...,3]>100
    b=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(open_,open_)))>0
    xs=np.nonzero(m)[1]; cx=(xs.min()+xs.max())/2; hw=np.zeros(H,'f4')
    for y in range(H):
        q=np.nonzero(b[y])[0]; hw[y]=max(abs(q-cx))+.5 if len(q) else 0
    hw=cv2.GaussianBlur(hw[:,None],(1,41),0)[:,0]; R=hw.max(); X=(np.arange(W)[None]-cx)/np.maximum(hw[:,None],1)
    z=(np.sqrt(np.clip(1-X*X,0,1))*(hw[:,None]*.55+R*.45)*depth).astype('f4')
    bf=b.astype('f4'); bz=lambda q,s: cv2.GaussianBlur((q*bf).astype('f4'),(0,0),s)/np.maximum(cv2.GaussianBlur(bf,(0,0),s),1e-3)
    full=bz(z,8.0); z=np.where(b,bz(z,5.0),full)
    lum=whole[...,:3].mean(2).astype('f4'); rel=cv2.GaussianBlur(np.clip((lum-cv2.GaussianBlur(lum,(0,0),9))/60,-1,1),(0,0),1.8)
    ins=np.clip((cv2.distanceTransform(m.astype('u1'),cv2.DIST_L2,3)-2)/6,0,1); z=z+rel*relief*ins
    # rods, horns and hooks stand straight up from where they are mounted: each column keeps the height of the first body pixel under it
    # (or over it, at the tail), so they slide with the mount and never curl or tear
    for x in range(W):
        q=np.nonzero(b[:,x])[0]
        if len(q): y0=min(q[0]+6,q[-1]); y1=max(q[-1]-3,q[0]); z[:y0,x]=z[y0,x]; z[y1:,x]=np.where(m[y1:,x],z[y1,x],z[y1:,x])
    top_=cv2.GaussianBlur(z.astype('f4'),(0,0),2.2); first=np.where(b.any(0),b.argmax(0),H)
    for x in range(W): z[:max(0,min(H,first[x]+6)),x]=top_[:max(0,min(H,first[x]+6)),x]
    # outside the outline the height carries on, so a layer that pokes past it turns with its mount
    far=cv2.inpaint(np.clip(z*255/max(z.max(),1),0,255).astype('u1'),(~m).astype('u1'),3,cv2.INPAINT_TELEA).astype('f4')*z.max()/255
    return cv2.GaussianBlur(np.where(m,z,far),(0,0),1.6),cx,R*depth
def place(x, y, z, cx, top, deg, lift=0.0):
    """where a point of the level ship goes when it tilts, and how wide the hull is drawn there (1 = as level)"""
    a=np.radians(deg); H,W=z.shape
    def f(u):
        zz=z[int(np.clip(y,0,H-1)),int(np.clip(round(u),0,W-1))]+lift-top*.35; return ((u-cx)*np.cos(a)+zz*np.sin(a))*(1+(-(u-cx)*np.sin(a)+zz*np.cos(a))/520)+cx
    return f(x),float(np.clip((f(x+6)-f(x-6))/12,.68,1.12))
def hang(layer, x, y, z, cx, top, deg, sway=0.0, lift=0.0, pad=0):
    """cloth on a mount at (x, y): it goes where the mount goes, narrows with it, and its foot swings out a little against the turn"""
    nx,k=place(x,y,z,cx,top,deg,lift); H,W=layer.shape[:2]; o=np.zeros((H,W+2*pad,4),'u1'); ys=np.nonzero(layer[...,3].any(1))[0]; y1=ys.max()
    if not deg: nx,k=x,1.0
    for r in ys:
        q=np.nonzero(layer[r,:,3]>100)[0]
        if not len(q): continue
        u=max(0,(r-y)/max(1,y1-y)); off=nx+pad-np.sin(np.radians(deg))*sway*u*u; l=int(np.ceil(off+(q[0]-.5-x)*k)); e=int(np.ceil(off+(q[-1]+.5-x)*k))
        for X in range(l,e):
            t=int(np.clip(round((X-off)/k+x),0,W-1))
            if 0<=X<o.shape[1] and layer[r,t,3]>100: o[r,X]=layer[r,t]
    return o
def roll(layer, z, cx, top, deg, lift=0.0, shade=.8, pad=0, hung=128, soft=False):
    """hung: small loose bits below this row (chains, tags, hooks) move whole with the spot they hang from, never squeezed or crumbled"""
    bits=[]; m0=(layer[...,3]>100).astype('u1')
    if hung is not None and deg:
        thick=cv2.dilate(cv2.morphologyEx(m0,cv2.MORPH_OPEN,np.ones((7,7),'u1')),np.ones((3,3),'u1')); nl,lab,st,_=cv2.connectedComponentsWithStats(((m0>0)&(thick==0)).astype('u1'),connectivity=8); src=layer; layer=layer.copy()
        for q in range(1,nl):
            Y0,h_,n_=st[q,1],st[q,3],st[q,4]
            if Y0<hung or n_<6 or n_>260: continue
            w=lab==q; c=(cv2.dilate(w.astype('u1'),np.ones((3,3),'u1'))>0)&(m0>0)&~w; ty,tx=np.nonzero(c)
            if not len(tx): ty,tx=[Y0],[np.nonzero(w[Y0])[0].mean()]
            bits.append((w,int(round(np.median([place(u,v,z,cx,top,deg,lift)[0]-u for u,v in zip(tx,ty)]))))); layer[w]=0
    H,W=layer.shape[:2]; m=layer[...,3]>(6 if soft else 100); up=lambda a,i: cv2.resize(a,(W*S,H*S),interpolation=i)
    Z=up((z+lift).astype('f4'),cv2.INTER_LINEAR); C=up(layer[...,:3].astype('f4'),cv2.INTER_NEAREST); M=up(m.astype('u1'),cv2.INTER_NEAREST)>0; A=up(layer[...,3].astype('f4'),cv2.INTER_NEAREST)
    gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),S*1.2)); n=np.dstack([-gx,-gy,np.full_like(Z,1/S)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    Lt=np.array([-.42,-.55,.72]); Lt/=np.linalg.norm(Lt); l0=np.clip((n*Lt).sum(2),0,1); YY,XX=np.nonzero(M); a=np.radians(deg); ca,sa=np.cos(a),np.sin(a)
    x3=XX/S-cx; z3=Z[YY,XX]-top*.35; X2=x3*ca+z3*sa; D=-x3*sa+z3*ca; X2=X2*(1+D/520)+cx; nr=n[YY,XX]
    n2=np.stack([nr[:,0]*ca+nr[:,2]*sa,nr[:,1],-nr[:,0]*sa+nr[:,2]*ca],1); sh=np.clip(1+shade*(np.clip(n2@Lt,0,1)-l0[YY,XX]),.62,1.22)
    P=W+2*pad; buf=np.zeros((H*S,P*S,4),'f4'); zb=np.full((H*S,P*S),-1e9,'f4'); o=np.argsort(D); col=np.dstack([C[YY,XX]*sh[:,None]])[0] if False else np.concatenate([C[YY,XX]*sh[:,None],A[YY,XX,None]],1); px=np.round((X2+pad)*S).astype(int)
    for dx in (1,0): q=np.clip(px+dx,0,P*S-1)[o]; buf[YY[o],q]=col[o]; zb[YY[o],q]=D[o]
    cov=zb>-1e8; cov=cv2.morphologyEx(cov.astype('u1'),cv2.MORPH_CLOSE,np.ones((3,15),'u1'))>0; hole=cov&(zb<-1e8); bl=cv2.blur(buf,(17,1))/np.maximum(cv2.blur((zb>-1e8).astype('f4'),(17,1)),.05)[...,None]; buf[hole]=bl[hole]
    c4=cov.reshape(H,S,P,S).mean((1,3)); sm=(buf*cov[...,None]).reshape(H,S,P,S,4).mean((1,3))/np.maximum(c4,.01)[...,None]; mid=buf[S//2::S,S//2::S]; ok=cov[S//2::S,S//2::S]
    rgb=np.where(ok[...,None],mid*.65+sm*.35,sm); al=c4>=.5; k,lb,st,_=cv2.connectedComponentsWithStats(al.astype('u1'),connectivity=8)
    for q in range(1,k):
        if st[q,4]<8: al[lb==q]=False
    out=np.clip(rgb,0,255); out[...,3]=np.where(al,np.maximum(out[...,3],0),0); out=out.astype('u1')
    for w,dx in bits:
        ys,xs=np.nonzero(w); X=xs+dx+pad; ok=(X>=0)&(X<out.shape[1]); out[ys[ok],X[ok]]=src[ys[ok],xs[ok]]
    return out
