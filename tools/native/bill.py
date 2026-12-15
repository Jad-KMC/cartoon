"""Place the four registered, transparent three-quarter bill drawings in HeadVisual."""
import copy
import json
from pathlib import Path
from struct import unpack

KIT = Path('art/bill/dippa')
# Legacy slots 4–6 have no dedicated drawings in the four-pose diagnostic kit.
POSES = ('part', 'rest', 'open', 'round', 'part', 'rest', 'round')

def install(rig):
    placement = json.loads((KIT/'placement.json').read_text())
    transform = placement['headVisual']
    if transform['rotation'] != 0:
        raise ValueError('Use the approved three-quarter art with zero rotation')
    assets = {}
    for index, pose in enumerate(POSES):
        node = rig.get(341 + index)
        name = node.get('name')
        node.clear()
        node.tag = 'Node'
        node.attrib.update(id=f'0:{341+index}', name=name,
                             x=str(transform['x']), y=str(transform['y']),
                             scaleX=str(transform['scale']), scaleY=str(transform['scale']),
                             rotation='0')
        # The native PNG alpha already clips the painted edge. Keep the common canvas.
        src = KIT/f'dippa_bill_{pose}.png'
        if list(unpack('>II', src.read_bytes()[16:24])) != placement['canvasPx']:
            raise ValueError(f'Unregistered bill pose {src}')
        if pose not in assets:
            assets[pose] = rig.image(node,src)
        else:
            node.append(copy.deepcopy(assets[pose]))
