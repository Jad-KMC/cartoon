"""Compare registered native eye layers with the single-image kit references."""
from probe import *
from PIL import Image
import numpy as np
src=Path('art/eye_kit/koala')
dest=Path('docs/native')
cases=json.loads((src/'reference/reference.json').read_text())['cases']
cases=[c for c in cases if c.get('lid')==0 and c['expression'] in ('open','worried','sleepy')]
assert len(cases)==24
exprs={'open':0,'worried':2,'sleepy':3}
rig=Rig('koala','clip-check')
rig.head()
rig.save()
frames=[]
for c in cases:
    d=dict(locomotionState=0,emotionState=exprs[c['expression']],headTiltRad=0)
    for side in ['near','far']:
        x,y=c['pupilOffsetPx'][side]
        d.update({side+'PupilX':x,side+'PupilY':y,side+'Visible':1,side+'Closed':0})
    frames.append(d)
rig.capture(frames)
# Match write cadence in a rig with canonical pre-composited eye stacks.
ref=Rig('koala','clip-reference')
ref.save()
cmd=(rig.path/'commands.txt').read_text().splitlines()
summary={}
for pose in sorted(set(Path(c['file']).name for c in cases)):
    for expr in exprs:
        shutil.copyfile(src/'reference'/expr/pose,ref.path/'assets'/('eyes_'+expr+'.png'))
    output=[('data outfitId=0.000000' if l.startswith('data ') and l.split()[1].split('=')[0] not in ('locomotionState','emotionState') else l) for l in cmd]
    (ref.path/'ref.txt').write_text('\n'.join(output)+'\n')
    ref.call(['rive','.','--commands=ref.txt'])
    for i,c in enumerate(cases):
        if Path(c['file']).name!=pose:continue
        a,b=[np.asarray(Image.open(r.path/f'f{i:03}.png')).astype(int)[205:342,312:492,:3] for r in (rig,ref)]
        e=abs(a-b)
        summary[c['file']]=dict(mean=float(e.mean()),max=int(e.max()),over16=int((e.max(2)>16).sum()))
sheet=Image.new('RGB',(8*180,3*137))
for i,c in enumerate(cases):
    sheet.paste(Image.open(rig.path/f'f{i:03}.png').crop((312,205,492,342)),(180*(i%8),137*(i//8)))
sheet.save(dest/'koala-clips.png')
(dest/'koala-clips.json').write_text(json.dumps(summary,indent=2)+'\n')
print(len(summary),'cases, worst mean',max(r['mean'] for r in summary.values()))
assert max(r['mean'] for r in summary.values()) < 1, 'Unexpected eye region mismatch'
