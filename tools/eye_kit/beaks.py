"""Draw Dippa's bills the way Rive does: through each Image's mesh.

In duck c214db2 every bill Image under BeakSolo carries a 9x7 ContourMesh that
projects the bill to the left (commit "Project all seven bills left"). Drawing
the PNG flat puts the bill in the wrong place and shape. This bakes each bill
through its mesh triangles into a square canvas whose centre is the Image's
local origin, at ss pixels per local unit, so it can be placed like any other
centred image at the Image's x and y with the returned scale.
"""
import base64
import subprocess
import xml.etree.ElementTree as ET

import cv2
import numpy as np
from PIL import Image

PIP_REV = 'c214db2524b245544069ba2f28b8a00a31d4e6c1'
NODES = {'beak_quack_small': 'Beak_Quack', 'beak_smile_34': 'Beak_Smile', 'beak_ah': 'Beak_Ah',
         'beak_oh': 'Beak_Oh', 'beak_grin': 'Beak_Grin', 'beak_worried': 'Beak_Worried', 'beak_blow': 'Beak_Blow'}


def rig_rml(rev=PIP_REV):
    return subprocess.run(['git', 'show', f'{rev}:rive-projects/duck/scene.rml'],
                          check=True, capture_output=True, text=True).stdout


def warped_beaks(assets, rml_text, ss=4):
    """Return {asset_name: (RGBA image centred on the local origin, x, y, scale for that image)}."""
    root = ET.fromstring(rml_text)
    images = {e.get('name'): e for e in root.iter('Image')}
    out = {}
    for asset, node in NODES.items():
        im = images[node]
        src = np.array(Image.open(assets / f'{asset}.png').convert('RGBA'))
        h, w = src.shape[:2]
        mesh = im.find('Mesh')
        verts = [(float(v.get('x')), float(v.get('y')), float(v.get('u')), float(v.get('v')))
                 for v in mesh.iter('ContourMeshVertex')]
        tris = np.frombuffer(base64.b64decode(mesh.get('triangleIndexBytes')), dtype=np.uint8).reshape(-1, 3)
        r = int(np.ceil(max(max(abs(x), abs(y)) for x, y, _, _ in verts))) + 4
        size = 2 * r * ss
        canvas = np.zeros((size, size, 4), np.uint8)
        for t in tris:
            s = np.float32([[verts[i][2] * w, verts[i][3] * h] for i in t])
            d = np.float32([[(verts[i][0] + r) * ss, (verts[i][1] + r) * ss] for i in t])
            layer = cv2.warpAffine(src, cv2.getAffineTransform(s, d), (size, size), flags=cv2.INTER_LINEAR,
                                   borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            mask = np.zeros((size, size), np.uint8)
            cv2.fillConvexPoly(mask, np.int32(np.round(d)), 1)
            mask = cv2.dilate(mask, np.ones((3, 3), np.uint8)) > 0
            canvas[mask] = layer[mask]
        # Kept at ss pixels per local unit; the returned scale already divides by ss.
        out[asset] = (Image.fromarray(canvas), float(im.get('x')), float(im.get('y')), float(im.get('scaleX')) / ss)
    return out
