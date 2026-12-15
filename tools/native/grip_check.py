"""Compare native keys at one clock time so idle cannot fake articulation."""
from matrix import build, base, socket
from PIL import Image
import numpy as np

def check(actor,row,sheet):
    steps=list(range(9))+list(range(7,-1,-1))
    for marker in (False,True):
        rig=build(actor,marker)
        for anim in rig.tree.iter("LinearAnimation"):
            for child in list(anim):anim.remove(child)
        rig.save()
        batch=['advance 100ms','screenshot warm.png']
        for i,key in enumerate(steps):
            batch.extend(f'data gripKey{k}={int(k==key)}' for k in range(9))
            batch.extend(['advance 0ms',f'screenshot test{i}.png'])
        (rig.path/'keys.txt').write_text('\n'.join(batch)+'\n')
        rig.call(['rive','.','--commands=keys.txt'])
        files=[rig.path/f'test{i}.png' for i in range(len(steps))]
        if marker:
            poses=[socket(f) for f in files]
            assert len(set(poses))==1
            p=poses[0][0]
        else:
            images=[Image.open(f).convert('RGB') for f in files]
    x,y=round(p.real),round(p.imag)
    tiles=[im.crop((x-48,y-48,x+48,y+48)) for im in images]
    print(p,len({t.tobytes() for t in tiles}),len({im.tobytes() for im in images}))
    assert len({t.tobytes() for t in tiles})==9
    for i,t in enumerate(tiles):
        assert t.tobytes()==tiles[-1-i].tobytes()
        if i<9:sheet.paste(t,(96*i,96*row))
    print(actor,'9 distinct native keys, reversible, fixed grip',p)

if __name__=='__main__':
    base.mkdir(parents=True,exist_ok=True)
    sheet=Image.new('RGB',(864,192))
    for row,actor in enumerate(('duck','koala')):check(actor,row,sheet)
    sheet.save('docs/native/matrix/keys.png')
