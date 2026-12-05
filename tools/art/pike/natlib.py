import sys, numpy as np
sys.path.insert(0, '/home/claude/graft/tools/art/spire/gemini')
import native as N
from PIL import Image
def nat(path):
    a = np.array(Image.open(path).convert('RGB')).astype(float)
    px, py = N.phase(a, 1), N.phase(a, 0); P = N.P
    xs = np.arange(px + P/2, a.shape[1]-2, P); ys = np.arange(py + P/2, a.shape[0]-2, P)
    o = np.zeros((len(ys), len(xs), 4), np.uint8)
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            c = np.median(a[int(y)-1:int(y)+2, int(x)-1:int(x)+2].reshape(-1,3), 0)
            o[j,i,:3] = c; o[j,i,3] = 0 if (c[0]>170 and c[2]>170 and c[1]<110) else 255
    m = o[...,3]>0; r,g,b = [o[...,k].astype(int) for k in range(3)]
    o[m & (r-g>90) & (b-g>90)] = 0
    return o, (px, py)
