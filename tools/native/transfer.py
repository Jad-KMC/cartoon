"""Native socket calibration and transfer. Render markers in a separate, identical replay."""
from probe import *
import numpy as np
from PIL import Image
out=Path('docs/native')
def mark(p,x,y):
    for dx,col in [(0,'FFFF00FF'),(24,'FF00FFFF')]:
        q=add(p,'Shape',x=x+dx,y=y)
        add(q,'Rectangle',width=7,height=7)
        add(add(q,'Fill'),'SolidColor',colorValue=col)
        p.remove(q);p.insert(0,q)
def socket(file,scale=1):
    a=np.asarray(Image.open(file))
    pts=[]
    for c in [[255,0,255],[0,255,255]]:
        y,x=np.nonzero(np.all(a[:,:,:3]==c,axis=2))
        if len(x)<20:raise ValueError((file,c,len(x)))
        pts.append(complex(x.mean()+.5,y.mean()+.5))
    v=pts[1]-pts[0]
    assert abs(abs(v)-24*scale)<1.4
    return pts[0],math.atan2(v.imag,v.real)
def configure(actor,markers):
    d=actor=='duck'
    rig=Rig(actor,'transfer')
    rig.reach()
    # Force an existing grip drawing in this diagnostic, without either baked prop.
    for anim in rig.tree.iter('LinearAnimation'):
        for k in list(anim):
            if k.get('objectId') in (['0:309','0:315'] if d else ['0:289']):anim.remove(k)
    if d:
        rig.get(309).set('activeComponentId','0:314')
        p=rig.get(301)
        group=add(p,'Node',name='PresentOffset')
        for img in list(p):
            if img.tag in ('Image','Solo'):p.remove(img);group.append(img)
        rig.bind(group,15,'presentRad')
        if markers:mark(group,-82,43)
    else:
        rig.get(289).set('activeComponentId','0:900')
        p=next(e for e in rig.tree.iter() if e.get('name')=='GripPropSandwich')
        p.remove(rig.get(296))
        if markers:mark(p,9,-6)
    rig.save()
    return rig
def render(actor,frames,beauty=True):
    rig=configure(actor,True)
    rig.capture(frames,'m')
    points=[socket(rig.path/f'm{i:03}.png') for i in range(len(frames))]
    if beauty:
        rig=configure(actor,False)
        rig.capture(frames)
    return points
def duckframes(n):
    return [dict(locomotionState=0,presentRad=.55*(curve(i,2,17)-curve(i,29,44)),beakPhoneme=1) for i in range(n)]
