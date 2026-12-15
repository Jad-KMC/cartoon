"""Disposable native rigs for the two-grip handoff matrix. Run from repository root."""
from transfer import configure, socket, root, curve
from pathlib import Path
import json, shutil, sys, subprocess, copy, cmath, math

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
    subprocess.run(['node','remotion-studio/scripts/grip-keys.cjs',actor,rig.path/'assets',base],check=True)
    for k in range(9):
        drawing=rig.image(parent,base/f'{actor}_body{k}.png')
        drawing.attrib.update({a:v for a,v in body.attrib.items() if a in ('x','y','rotation','scaleX','scaleY')})
        rig.bind(drawing,18,'gripKey'+str(k),int(k==0))
    parent.remove(body)
    if duck:
        # The grab art normally bypasses WingRIK. Follow its upper bone while reaching.
        from probe import add
        follow=add(rig.get(301),"RotationConstraint",targetId="0:260",strength=0)
        rig.bind(follow,172,"reachRWeight")
        for key in (16,17):rig.bind(parent,key,"wingScale",1)
    rig.save()
    dest=base/actor/('marker' if marker else 'beauty')
    dest.mkdir(exist_ok=True,parents=True)
    for f in ['scene.rml','rive.yaml']:shutil.copyfile(rig.path/f,dest/f)
    shutil.copytree(rig.path/'assets',dest/'assets',dirs_exist_ok=True)
    return rig


anchors=json.loads(Path('remotion-studio/src/grip-anchors.json').read_text())
N=48
def pose(i,donor):
    closure=curve(i,4,10)-curve(i,26,32) if donor else curve(i,15,21)-curve(i,40,44)
    return {f'gripKey{k}':int(k==round(closure*8)) for k in range(9)}

def capture(rig,frames):
    rig.capture(frames,'g')
    return [socket(rig.path/f'g{i:03}.png',frames[i].get('wingScale',1)) for i in range(N)]

def solve(name,s,*,negative=False):
    # Solve on the unmirrored stage. The replay reflects the whole scene once.
    # Read the actual stage placements used by the diagnostic compositor.
    scene=json.loads(subprocess.check_output(['node','-e',
        f"console.log(JSON.stringify(require('./remotion-studio/scripts/matrix-fixture.cjs').fixture('{name}').scenes[0]))"]))
    event=scene['performances'][0]
    giver,receiver=event['actor'],event['to']
    first=next(i for i in range(N) if round(i*1000/12)>=event['approachStartMs'])
    art=anchors[s['prop']]
    axis=complex(*art['duck'])-complex(*art['koala'])
    registration=art['span']/axis
    span=art['span']
    trace={}
    def fit(actor,targets,start,end,locked):
        rig=copy.copy(rigs[actor])
        rig.path=base/'work'/('unreachable' if negative else name)/actor
        shutil.copytree(base/actor/'marker',rig.path,dirs_exist_ok=True)
        duck=actor=='duck'
        key=scene['characters'][actor][0]
        scale=key.get('scale',1)
        origin=complex(key['x'],key['y'])-scale*complex(360,669 if duck else 644)
        local=[(p-origin)/scale for p in targets]
        frames=[]
        for i,p in enumerate(local):
            w=curve(i,start,start+(4 if actor==giver else 8))*(1-curve(i,end,47 if end==44 else end+8))
            # Seed the wrist 14 artboard pixels behind the paw socket. The
            # fixed wing mounting angle is removed before the measured fit.
            data=dict(locomotionState=0,reachRX=p.real if duck else p.real-14,reachRY=p.imag,reachRWeight=w)
            if duck:
                angle=cmath.phase((p-complex(414,396))/complex(-82,43))
                data.update(presentRad=w*(angle-1.36),wingScale=1,beakPhoneme=1)
            frames.append(dict(**data,**pose(i,actor==giver)))
        for attempt in range(6):
            poses=capture(rig,frames)
            errors=[p-q[0] for p,q in zip(local,poses)]
            peak=max(abs(errors[i])*scale for i in locked)
            print(name,actor,attempt,round(peak,2),flush=True)
            if peak<1.1:break
            if attempt==5 or peak>90:raise ValueError(name+' unreachable '+actor+' '+str(peak))
            for i,(d,e,(p,t)) in enumerate(zip(frames,errors,poses)):
                w=d['reachRWeight']
                if w<1:continue
                if duck:
                    radius=complex(-82,43)*cmath.exp(1j*t)*d['wingScale']
                    ratio=(radius+e)/radius
                    d['presentRad']+=w*cmath.phase(ratio)
                    d['wingScale']=max(.80,min(1.20,d['wingScale']*(1+w*(abs(ratio)-1))))
                else:
                    d['reachRX']+=w*e.real
                    d['reachRY']+=w*e.imag
        trace[actor]=frames
        return [(origin+scale*p,t) for p,t in poses]
    def rest(which,actor):
        a=s[which]
        return complex(a['x'],a['y'])+(span if actor=='duck' else 0)
    home=rest('pickup',giver)
    donor=[]
    for i in range(N):
        u=curve(i,10,24)
        wave=(s['perturb']*9+5)*math.sin(math.pi*curve(i,13,26))
        if giver=='duck':
            angle=-.46+(s['rad']+.46)*u+wave/85
            k=scene['characters']['duck'][0]
            meet=complex(k['x'],k['y'])+k['scale']*(complex(54,-273)+complex(-82,43)*cmath.exp(1j*angle))
            p=home+(meet-home)*curve(i,10,14)
        else:
            p=home+(complex(663,432)-home)*u+complex(.3,-1)*wave
        donor.append(p)
    native=fit(giver,donor,0,32,range(4,33))
    trace['donor']=[[p.real,p.imag,t] for p,t in native]
    dest=rest('setDown',receiver)
    recipient=[]
    handoff=round((event['start']['atMs']+event['durationMs'])*12/1000)
    for i in range(N):
        if i<first:
            recipient.append(dest)
            continue
        p,t=native[min(i,handoff)]
        rotation=.22*(t-.55)*curve(min(i,handoff),14,20)
        target=p+(-1 if giver=='duck' else 1)*axis*registration*cmath.exp(1j*rotation)
        recipient.append(target+(dest-target)*curve(i,32,39))
    fit(receiver,recipient,first,44,range(21,45))
    if negative:
        raise AssertionError('Off-stage destination was accepted')
    (base/(name+'.json')).write_text(json.dumps(trace,indent=1)+'\n')

def reject_unreachable():
    bad=copy.deepcopy(specs['daisy_low'])
    bad['setDown']['x']+=700
    try:
        solve('daisy_low',bad,negative=True)
    except ValueError as error:
        if 'unreachable koala' not in str(error):raise
        print('Expected negative:',error)

if __name__=='__main__':
    base.mkdir(parents=True,exist_ok=True)
    for actor in ('duck','koala'):build(actor,False)
    rigs={actor:build(actor,True) for actor in ('duck','koala')}
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs=[pool.submit(solve,name,specs[name]) for name in (sys.argv[1:] or specs)]
        for job in jobs:job.result()
    if not sys.argv[1:]:reject_unreachable()
