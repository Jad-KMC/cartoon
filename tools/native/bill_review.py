"""Review the painted bill on native frames. Point BEFORE at the prior unchanged clip sources."""
from pathlib import Path
import numpy as np
from PIL import Image
import sys
from probe import root

old=Path(sys.argv[1])
out=Path('docs/native')
for label in ['duck-transfer','duck-attention']:
    a,b=old/label,root/label
    assert (a/'commands.txt').read_bytes()==(b/'commands.txt').read_bytes()
    changes=[]
    for i in range(48):
        name=f'f{i:03}.png'
        before,after=(np.asarray(Image.open(d/name)) for d in [a,b])
        y,x=np.where((before!=after).any(axis=2))
        changes.append([x.min(),y.min(),x.max(),y.max()])
    print(label,'changed pixel bounds',np.min(changes,0)[:2],np.max(changes,0)[2:])
sheet=Image.new('RGB',(660,286))
for j,path in enumerate([old,root]):
    im=Image.open(path/'duck-transfer'/'f026.png')
    sheet.paste(im.crop((183,80,513,366)),(j*330,0))
sheet.save(out/'bill-before-after.png')
