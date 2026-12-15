"""Disposable native rigs for the two-grip handoff matrix. Run from repository root."""
from transfer import configure, socket, root, curve
from pathlib import Path
import json, shutil, sys

base=root/'matrix'
specs=json.loads(Path('remotion-studio/src/matrix.json').read_text())
def build(actor,marker):
    rig=configure(actor,marker)
    duck=actor=='duck'
    body=rig.get(307 if duck else 293)
    parent=next(p for p in rig.tree.iter() if body in list(p))
    # Overlay the thumb only once, in front of the shared prop in the compositor.
    thumb=rig.get(302 if duck else 297)
    next(p for p in rig.tree.iter() if thumb in list(p)).remove(thumb)
    if duck:
        cup=rig.image(parent,rig.path/'assets/wing_arm_cup.png')
        cup.attrib.update(x='-31.8',y='35',scaleX='.58926',scaleY='.58854')
    else:
        cup=rig.get(294)
        rig.get(289).remove(cup)
        parent.append(cup)
    rig.bind(body,18,'closedGrip',1)
    rig.bind(cup,18,'openGrip',0)
    rig.save()
    dest=base/actor/('marker' if marker else 'beauty')
    dest.mkdir(exist_ok=True,parents=True)
    for f in ['scene.rml','rive.yaml']:shutil.copyfile(rig.path/f,dest/f)
    shutil.copytree(rig.path/'assets',dest/'assets',dirs_exist_ok=True)
    if not marker:
        shutil.copyfile(rig.path/'assets'/('wing_arm_grip_thumb_front.png' if duck else 'hand_grip_thumb_front.png'),base/(actor+'.png'))
    return rig

def measure(rig,frames):
    rig.capture(frames,'g')
    return [socket(rig.path/f'g{i:03}.png')[0] for i in range(len(frames))]
def pose(i,donor):
    # Use opaque keys until registered in-between drawings exist.
    closed=int(7<=i<=26) if donor else int(i>=21)
    return dict(closedGrip=closed,openGrip=1-closed)

def solve(name,s):
    rev=s.get('reverse',False)
    # The initial grip closes before the presentation. The giver withdraws after contact.
    ds=[]
    for i in range(48):
        a=s['rad']*(curve(i,8,20) if not rev else curve(i,7,20))
        a-=.30*(1-curve(i,0,6)) if not rev else 0
        a+=(.15-s['rad'] if rev else -s['rad']-.28)*curve(i,29,45)
        ds.append(dict(locomotionState=0,presentRad=a,beakPhoneme=1,**pose(i,not rev)))
    dp=measure(duck,ds)
    offset=complex(*s['delta'])
    target=[complex(396+s.get('spacing',0),109)+.8*p-offset for p in dp]
    correction=0j
    for attempt in range(5):
        ks=[]
        for i in range(48):
            u=curve(i,8,21)
            v=curve(i,28,45)
            dest=complex(448,505) if rev else complex(452,453)
            # A stationary target during double contact keeps a single grasp on both ends.
            at=target[23]-14+correction
            p=(1-v)*((1-u)*complex(458,505)+u*at)+v*dest
            ks.append(dict(locomotionState=0,reachRX=p.real,reachRY=p.imag,
                           reachRWeight=curve(i,6,14)*(1-curve(i,36,46) if rev else 1),**pose(i,rev)))
        kp=measure(koala,ks)
        errors=[target[i]-kp[i] for i in range(21,27)]
        print(name,attempt,round(target[23].real,1),round(target[23].imag,1),round(max(map(abs,errors)),2),flush=True)
        if max(map(abs,errors))<3.25:break
        correction+=sum(errors)/len(errors)
    if max(map(abs,errors))>=4:raise ValueError(name+' unreachable')
    (base/(name+'.json')).write_text(json.dumps(dict(duck=ds,koala=ks),indent=1))

if __name__=='__main__':
    for actor in ('duck','koala'): build(actor,False)
    duck=build('duck',True)
    koala=build('koala',True)
    for name,s in specs.items():
        if not sys.argv[1:] or name in sys.argv[1:]:solve(name,s)
