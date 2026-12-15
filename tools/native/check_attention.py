from probe import *
from PIL import Image
import numpy as np
out=Path('docs/native')
report={}
for a in pins:
    src=root/(a+'-attention')
    trace=json.loads((src/'trace.json').read_text())
    # Replay the same full stream before changing any project.
    rig=Rig(a,'repeat')
    rig.head();rig.save()
    rig.capture(trace)
    errors=[]
    for i in range(len(trace)):
        def read(d):return np.asarray(Image.open(d/f'f{i:03}.png')).astype(int)
        errors.append(int(abs(read(src)-read(rig.path)).max()))
    print(a,'cold replay',max(errors),flush=True)
    report[a]={'coldReplayMaxChannelDelta':max(errors)}
    assert max(errors)==0
    # Compare neutral-offset child node against a fresh native baseline.
    control=Rig(a,'reference')
    frames=[{k:v for k,v in trace[i].items() if k in ('locomotionState','emotionState','beakPhoneme','mouthPhoneme')} for i in range(24)]
    control.save();control.capture(frames)
    candidate=Rig(a,'zero')
    aim=add(candidate.get(232),'Node',id=candidate.uid(),name='HeadAim',x=0,y=0)
    candidate.bind(aim,15,'headTiltRad')
    for c in candidate.tree.iter():
        if c.get('targetId')=='0:232' and c.get('name','').startswith('Head'):c.set('targetId',aim.get('id'))
    candidate.save();candidate.capture([dict(d,headTiltRad=0) for d in frames])
    # Isolate binding effects from implicit evaluation on each CLI data write.

    control_cmd=(candidate.path/'commands.txt').read_text().replace('data headTiltRad=0.000000','data outfitId=0.000000')
    (control.path/'control.txt').write_text(control_cmd)
    control.call(['rive','.','--commands=control.txt'])
    diffs=[]
    for i in range(len(frames)):
        diffs.append(int(abs(read(control.path)-read(candidate.path)).max()))
    assert max(diffs)==0
    print(a,'neutral child',max(diffs),flush=True)
    report[a]['zeroOffsetMaxChannelDelta']=max(diffs)
    # Assess displayed viewer and neutral against the kit passed through Rive.
    if a=='duck':
        ref=Rig(a,'viewer-reference')
        ref.save()
        original=ref.path/'assets/eyes_open.png'
        for case,idx in [('neutral',0),('viewer',45)]:
            shutil.copyfile(kit/f'reference/open/{case}.png',original)
            # Exact prior timing and action transitions are needed at the viewer hold.
            cmd=(src/'commands.txt').read_text().splitlines()
            keep=['locomotionState','emotionState','beakPhoneme']
            output=[('data outfitId=0.000000' if l.startswith('data ') and l.split()[1].split('=')[0] not in keep else l) for l in cmd if not l.startswith('screenshot') or l==f'screenshot f{idx:03}.png']
            (ref.path/'ref.txt').write_text('\n'.join(output)+'\n')
            ref.call(['rive','.','--commands=ref.txt'])
            i=idx
            e=abs(read(src)-read(ref.path))[165:280,235:420,:3]
            assert e.mean()<1
            print(case,e.mean(),e.max(),(e.max(2)>16).sum(),flush=True)
            report[a][case]=dict(mean=float(e.mean()),max=int(e.max()),over16=int((e.max(2)>16).sum()))
(out/'attention-checks.json').write_text(json.dumps(report,indent=2))
