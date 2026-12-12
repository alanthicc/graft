# Dec 12 (Pat sent it; "push it all to the test build"): his Gemini deep-space far layer for the bio Stage 2, cut onto the grid: 360 art px wide, loops top to bottom (bottom band crossfaded into the top), 64 colours, 2x device px
import numpy as np, json, sys
from PIL import Image
import os; ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..')); src=os.path.join(ROOT,'art/gen/bioarmour/s2bg_far_gemini_v1.png')
im=Image.open(src).convert('RGB').resize((360,1080),Image.LANCZOS)
a=np.asarray(im).astype(float)
B=160   # blend the bottom band into the top so it loops
top=a[:B].copy(); bot=a[-B:].copy()
w=np.linspace(0,1,B)[:,None,None]
# new image = rows B.. end, with its last B rows crossfaded toward the first B rows
b=a[B:].copy(); b[-B:]=bot*(1-w)+top*w
b=b  # height 1080-B = 920
out=Image.fromarray(np.clip(b,0,255).astype(np.uint8)).quantize(64,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB')
print(out.size, np.asarray(out).mean())
out.resize((out.width*2,out.height*2),Image.NEAREST).save(os.path.join(ROOT,'art/pixel/bio_far.png'))
mp=os.path.join(ROOT,'art/pixel/manifest.json'); m=json.load(open(mp)); m['bio_far']={'w':360,'h':out.height}
json.dump(m,open(mp,'w'),indent=1,sort_keys=True)
