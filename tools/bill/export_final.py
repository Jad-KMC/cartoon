"""Write the four Dippa bill poses (one shared canvas) and their HeadVisual placement.

Usage: python3 -I tools/bill/export_final.py <poses.pkl> <out_dir>
"""
import json, os, pickle, sys
import numpy as np
from PIL import Image

P = pickle.load(open(sys.argv[1], 'rb'))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
al = np.zeros(P['rest'].shape[:2], bool)
for k in ['rest', 'part', 'open', 'round']:
    al |= P[k][..., 3] > 0
ys, xs = np.nonzero(al)
x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
for k in ['rest', 'part', 'open', 'round']:
    Image.fromarray(P[k][y0:y1, x0:x1]).save(f'{out}/dippa_bill_{k}.png')
# duck scene.rml HeadVisual: eyes_open (211x139) at (-22, -66) x0.82; pupils from art/eye_kit/duck
RP = np.array([(-22 + (36.89 - 105.5) * .82, -66 + (98.92 - 69.5) * .82),
               (-22 + (162.73 - 105.5) * .82, -66 + (98.94 - 69.5) * .82)])
T_P = np.array([(128.7, 631.9), (240.4, 635.6)])  # turn-v1 row 2 left pupils
k = 243.38 / 321.0  # rig head width / turnaround head width
t = RP.mean(0) - k * T_P.mean(0)
pos = (k * np.array([(x0 + x1) / 2, (y0 + y1) / 2]) + t).round(3).tolist()
json.dump({'note': 'Dippa 3/4 bill poses, all one canvas. Upper bill identical in every pose (traced mouth line). '
                   'Place in HeadVisual (duck scene.rml) by image centre, no rotation.',
           'canvasPx': [int(x1 - x0), int(y1 - y0)],
           'headVisual': {'x': pos[0], 'y': pos[1], 'scale': round(k, 5), 'rotation': 0},
           'poses': {'rest': 'closed (turnaround art)', 'part': 'small opening', 'open': 'wide opening',
                     'round': 'oo (open narrowed 0.76 about the bridge)'},
           'source': 'reference-sheets/dippa/turn-v1.png row 2 left (rest, upper bill) + speech-v1.png row 2 '
                     '(lower jaw, reshaped to the 3/4 angle)'}, open(f'{out}/placement.json', 'w'), indent=1)
print('wrote', out, pos)
