import numpy as np
from PIL import Image
from scipy import ndimage as nd
R='/mnt/project-files/graft-repo/bioarmour/'
A=np.asarray(Image.open(R+'player_hunter_gemini_v3.png').convert('RGB')).astype(float)
bg=np.array([255,0,117])
fg=np.sqrt(((A-bg)**2).sum(-1))>120
H,W=A.shape[:2]; yy,xx=np.mgrid[:H,:W]
br=A.mean(-1); sat=A.max(-1)-A.min(-1)
dark=(br<120)&fg
cl=nd.binary_opening(dark,np.ones((3,3)))
reg=(yy>728)&((xx<348)|(xx>516))
t=cl&reg
lab,n=nd.label(nd.binary_dilation(t,np.ones((5,5)))); sz=nd.sum(t,lab,range(1,n+1))
keep=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>2000])&fg&reg
keep=nd.binary_closing(keep,np.ones((5,5)))&fg&reg
np.save('tailmask.npy',keep)
o=A.copy(); o[keep]=o[keep]*0.4+np.array([0,255,0])*0.6
Image.fromarray(o.astype(np.uint8)).resize((432,576)).save('tailmask.png')
for side,s in (('L',xx<432),('R',xx>=432)):
    ys,xs=np.where(keep&s); print(side,xs.min(),xs.max(),ys.min(),ys.max(),len(xs))
