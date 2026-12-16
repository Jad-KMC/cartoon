"""Run from main with a local Dozlo rig commit and Rhubarb JSON as arguments."""
import json
import sys
from pathlib import Path
from probe import Rig, add, envelope, pins
from dozlo_frames import frames

kit = Path('art/eye_kit/koala')
manifest = json.loads((kit/'manifest.json').read_text())['expressions']
aps = json.loads((kit/'apertures.json').read_text())['expressions']


def painted(rig):
    for expr, num in [('open',361), ('worried',363)]:
        node = rig.get(num)
        node.tag = 'Node'
        del node.attrib['assetId']
        for side in ('near','far'):
            src = kit/expr
            group = add(node,'Node',name=expr+side)
            rig.image(group,src/f'brow_{side}.png')
            rig.image(group,src/f'{side}_rim.png')
            mask = add(group,'Shape',name=side+'Opening',id=rig.uid())
            path = add(mask,'PointsPath',isClosed='true')
            for x,y in aps[expr]['eyes'][side]['imageLocal']:
                add(path,'StraightVertex',x=x,y=y)
            clip = add(group,'Node',name=side+'Clipped')
            add(clip,'ClippingShape',sourceId=mask.get('id'))
            for step in range(5,101,5):
                lid = rig.image(clip,kit/'painted_lids'/expr/f'{side}_lid_{step:03}.png')
                lid.attrib.update(scaleX='0.25',scaleY='0.25')
                rig.bind(lid,18,f'{side}Lid{step}')
            pupil = rig.image(clip,src/f'{side}_pupil.png')
            for key,axis in [(13,'X'),(14,'Y')]:
                rig.bind(pupil,key,side+'Pupil'+axis)
            white = rig.image(group,src/f'{side}_white.png')
            for layer in (white,pupil):
                rig.bind(layer,18,side+'Visible',1)


def native(d):
    d = d.copy()
    x,y = d.pop('gazeX'),d.pop('gazeY')
    closure = round(d.pop('closure')*20)*5
    for side in ('near','far'):
        eye = manifest['worried' if d['emotionState']==2 else 'open']['eyes'][side]
        d[side+'PupilX'],d[side+'PupilY'] = envelope(eye['gazeEnvelope']['radiiPx'],x,y)
        for step in range(5,101,5):
            d[f'{side}Lid{step}'] = int(step==closure)
        d[side+'Visible'] = int(closure!=100)
    return d


if __name__ == '__main__':
    pins['koala'] = sys.argv[1]
    rig = Rig('koala','dozlo')
    painted(rig)
    rig.save()
    (rig.path/'properties.json').write_text(json.dumps(rig.params))
    for job in sys.argv[3:] or ['blink','head','talk']:
        seq = [native(d) for d in frames(job,json.loads(Path(sys.argv[2]).read_text()))]
        rig.capture(seq,job,24,2)
        (rig.path/f'{job}.txt').write_bytes((rig.path/'commands.txt').read_bytes())
