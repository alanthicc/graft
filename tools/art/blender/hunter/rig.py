"""Rig table for the hunter ship's bank and roll frames: where the heart (pivot), the hull's long axis (roll pivot),
the two nozzles, the two sash tail roots and the two chain hooks land in each frame. Points come from the same height
map the Blender model was built from; ZK is the model's real thickness (TH 0.7) in picture px."""
import json, math, numpy as np
from PIL import Image
import preview as pv
pv.ZK = 0.7 * 864 / 5.92
SX, SY = 94 / 864, 125 / 1152
def P(x, y, a, z=None):
    zz = pv.HM[int(y), int(x)] * pv.ZK if z is None else z; r = math.radians(a)
    return 1 + (432 + (x - 432) * math.cos(r) + zz * math.sin(r)) * SX, 1 + y * SY
HEART = (428.7, 518.4)
pts = {'nl': (347.5, 1009), 'nr': (521.3, 1009), 'tl': (344, 736), 'tr': (520, 738), 'cl': (350, 612), 'cr': (516, 716)}
rig = {'bank': {}, 'roll': {}}
DEEP = 38   # Dec 12 (Pat: at the deepest bank "another copy of the ship on the edge... Doesnt look like one single nose cone"):
            # the ±45 frames are rendered at ±38 with a darker underside, so the far edge reads as the hull's side
for a in range(-45, 46, 15):
    r = a if abs(a) < 45 else (DEEP if a > 0 else -DEEP)
    hx, hy = P(*HEART, r, z=99)
    rig['bank'][a] = {'piv': [round(hx, 2), round(hy, 2)], **{k: [round(P(*v, r)[0] - hx, 2), round(P(*v, r)[1] - hy, 2)] for k, v in pts.items()}}
for a in range(-165, 181, 15):
    ax, ay = P(432, HEART[1], a, z=0)
    rig['roll'][a] = {'piv': [round(ax, 2), round(ay, 2)], **{k: [round(P(*v, a)[0] - ax, 2), round(P(*v, a)[1] - ay, 2)] for k, v in pts.items()}}
rig['roll'][0] = {'piv': [round(P(432, HEART[1], 0, z=0)[0], 2), round(HEART[1] * SY + 1, 2)], **{k: [round(P(*v, 0)[0] - P(432, 0, 0, z=0)[0], 2), round(P(*v, 0)[1] - (HEART[1] * SY + 1), 2)] for k, v in pts.items()}}
# tail sprites (art px, ink outline) and where each sprite's top-left sits from its root
rig['tail'] = {'l': [round(170 * SX - (344 * SX + 1), 2), -2], 'r': [round(512 * SX - (520 * SX + 1), 2), -2]}
D = '/home/user/graft/art/gen/bioarmour/hunter_v3/bank/'
Image.fromarray(pv.TL).save(D + 'tail_l.png'); Image.fromarray(pv.TR).save(D + 'tail_r.png')
json.dump(rig, open(D + 'rig.json', 'w'), indent=1)
print(rig['bank'][45]['piv'], rig['bank'][0]['piv'], rig['bank'][0]['nl'], rig['roll'][90]['piv'], pv.TL.shape)
