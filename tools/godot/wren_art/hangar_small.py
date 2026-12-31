# the tiny Wren in the ending's hangar gets his new clothes (he is a hundred pixels tall on screen): -> hangar-new-wren.png
import cv2,numpy as np
a=cv2.imread('/mnt/project-files/story/high-orbit-ending/pictures/hangar-standing-clean.png').astype(np.float32);K=4;x0,y0,x1,y1=130,860,300,1400
c=cv2.resize(a[y0:y1,x0:x1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC).clip(0,255);o=c.copy();L=(c@np.array([.114,.587,.299],np.float32))[...,None]
def m(*P,bl=2.):
    z=np.zeros(c.shape[:2],np.uint8)
    for p in P: cv2.fillPoly(z,[np.array([((x-x0)*K,(y-y0)*K) for x,y in p],np.int32)],255,cv2.LINE_AA)
    return (cv2.GaussianBlur(z,(0,0),bl).astype(np.float32)/255)[...,None]
rim=np.clip((c[...,:1]-c[...,2:]-2)/8,0,1)*np.clip((L-85)/30,0,1);rim=cv2.GaussianBlur(rim,(0,0),1.)[...,None]
bgc=np.median(c[(1000-y0)*K:(1150-y0)*K,:20*K].reshape(-1,3),0);fig=(np.abs(cv2.GaussianBlur(c,(0,0),1.5)-bgc).max(2)>3.2).astype(np.uint8);E=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k))
fig=cv2.morphologyEx(cv2.morphologyEx(fig,cv2.MORPH_OPEN,E(5)),cv2.MORPH_CLOSE,E(45));fig=cv2.GaussianBlur(fig.astype(np.float32),(0,0),1.5)[...,None]
rail=np.zeros(c.shape[:2]+(1,),np.float32)
for X0,Y0,X1,Y1 in((130,1191,300,1201),(130,1282,300,1290),(235,1200,242,1372),(130,1369,300,1400)): rail[(Y0-y0)*K:(Y1-y0)*K,(X0-x0)*K:(X1-x0)*K]=1
def ap(z,v): global o;z=z*(1-rim)*(1-rail)*fig;o=o*(1-z)+v*z
ramp=lambda col,xs,ys:np.interp(L,xs,ys).astype(np.float32)*np.array(col,np.float32)
SK=(118,142,192);BR=(38,45,64)
# legs first: black trousers, knee plates gone, shins dark steel, black boots
ap(m([(184,1076),(284,1076),(292,1195),(292,1375),(180,1375),(184,1180)])*(1-m([(194,1106),(214,1106),(224,1158),(196,1150)],[(277,1104),(292,1104),(294,1150),(276,1150)])),ramp((20,18,19),[0,20,60,120,220],[.45,.7,1.2,1.8,2.4]))
ap(m([(200,1243),(228,1243),(220,1315),(200,1315)],[(252,1238),(270,1238),(266,1320),(250,1320)]),ramp((74,66,62),[0,40,110,200],[.2,.5,.8,1.35]))
# jacket: collar to waist, sleeves to the elbow
J=m([(196,955),(222,944),(236,948),(248,972),(262,990),(258,1060),(262,1072),(206,1076),(208,1050),(186,1056),(172,1050),(178,1000),(180,970)],[(258,948),(272,955),(278,985),(280,1030),(286,1064),(268,1072),(262,1040),(262,990),(258,970)])
ap(J,ramp(BR,[0,18,40,90,200,255],[.22,.42,.80,1.05,1.30,1.4]))
S=m([(243,966),(262,988),(261,1069),(249,1071),(245,1030)],bl=1.2);ap(S*(1-m([(236,940),(262,970),(264,994),(252,984)])),ramp((150,166,172),[0,18,50,120,255],[.34,.44,.60,.75,.9]))
# bare forearms under the pushed-up sleeves, then black gloves without fingers
F=m([(180,1056),(206,1052),(210,1108),(192,1112)],[(277,1066),(288,1066),(290,1106),(279,1106)]);ap(F,ramp(SK,[0,30,90,170,235],[.36,.44,.52,.64,.78]))
ap(m([(192,1106),(214,1106),(222,1132),(194,1134)],[(277,1102),(291,1102),(293,1130),(277,1130)]),ramp((22,21,22),[0,60,130,220],[.5,.8,1.2,2.]))
ap(m([(180,1050),(208,1046),(210,1056),(180,1061)],bl=1.2),ramp(BR,[0,40,120,220],[.3,.5,.75,1.]))
r=a.copy();r[y0:y1,x0:x1]=cv2.resize(o,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);e=np.zeros(a.shape[:2],np.float32);e[y0+4:y1-4,x0+4:x1-4]=1;r=a*(1-e[...,None])+r*e[...,None]
cv2.imwrite('hangar-new-wren.png',r.clip(0,255).astype(np.uint8))
if __name__=='__main__': q=np.hstack([a[y0:y1,x0:x1],r[y0:y1,x0:x1]])*1.5;cv2.imwrite('/tmp/w.png',cv2.resize(q.clip(0,255).astype(np.uint8),None,fx=2.4,fy=2.4,interpolation=2))
