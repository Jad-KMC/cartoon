"""Check Pip's RML contracts. Pass --render to capture a fresh diagnostic set."""
from pathlib import Path
import json
import os
import subprocess
import sys
import tempfile
from xml.etree import ElementTree as ET

os.chdir(Path(__file__).resolve().parent)
if not __debug__:
    raise RuntimeError('Run without -O to enable assertions')
scene = Path('scene.rml')
original = scene.read_bytes()
with tempfile.TemporaryDirectory() as d:
    from build_duck_v3_rml import build_rml
    build_rml(Path(d) / 'scene.rml')
    for art in (Path(d) / 'assets').glob('eye_*.png'):
        assert art.read_bytes() == (Path('assets') / art.name).read_bytes(), art.name
    assert original == (Path(d) / 'scene.rml').read_bytes(), 'Rebuild scene.rml'
root = ET.fromstring(original)
ids = {e.attrib['id']:e for e in root.iter() if 'id' in e.attrib}
assert len(ids) == len(root.findall('.//*[@id]'))
assert all(Path(i.attrib['file']).read_bytes().startswith(b'\x89PNG') for i in root.findall('ImageAsset'))
assert not root.findall(".//*[@name='StudioBg']")
for layer, size, start, prop in [
    ('LocomotionLayer',10,500,42), ('EmotionLayer',5,510,43),
    ('BeakLipSyncLayer',92,520,44), ('OutfitLayer',3,530,45)
]:
    ts = root.findall(f".//StateMachineLayer[@name='{layer}']/AnyState/StateTransition")
    assert len(ts) == size
    for n,t in enumerate(ts):
        assert t.find('.//DataBindContext').get('sourcePathIds') == f'0:40-0:{prop}'
        assert int(t.find('.//TransitionValueNumberComparator').get('value')) == n
        speech = prop == 44 and n >= 7
        clip = f'0:{40200+n if speech else start+n}'
        assert ids[t.attrib['stateToId']].get('animationId') == clip
        if speech:
            image = ids[f'0:{40100+n}']
            assert ids[clip].find(".//KeyedObject[@objectId='0:340']/KeyedProperty/*").get('value') == image.get('id')
            assert [float(image.get(k)) for k in ('x','y','scaleX','scaleY','rotation')] == [-35.423,14.808,.75819,.75819,0]
            offset, rounding = (7, 0) if n < 44 else (44, 50) if n < 68 else (68, 100)
            name = f'jaw{n-offset:02d}_r{rounding:03d}'
            assert image.get('name') == name
            assert ids[image.get('assetId')].get('file') == f'assets/speech_{name}.png'

            frontal = ids[f'0:{40600+n}']
            assert ids[clip].find(".//KeyedObject[@objectId='0:40700']/KeyedProperty/*").get('value') == frontal.get('id')
            assert ids[frontal.get('assetId')].get('file') == f'assets/front_{name}.png'

def keys(anim, node, prop=296):
    path = f"./KeyedObject[@objectId='0:{node}']/KeyedProperty[@propertyKey='{prop}']"
    return [(int(k.attrib['frame']),k.attrib['value']) for k in ids[f'0:{anim}'].find(path)]

# Every speech drawing moves as one unit. The neutral three-quarter
# registration must survive the correction at frontal yaw.
for slot in range(7, 92):
    for animation, x in [(801, -35.423), (802, -52.423), (803, -35.423)]:
        assert keys(animation, 40100+slot, 13) == [(0, str(x))], (slot, animation)

for i in range(341,348):
    bill = ids[f'0:{i}']
    assert float(bill.get('x')) <= -48
    mesh = bill.find('Mesh')
    assert len(mesh.findall('ContourMeshVertex')) == 63
    left = [float(v.get('x')) for v in mesh if v.get('u') == '0.000000']
    assert left[3] < left[0]-20, 'Bill tip should lead the bridge'
assert ids['0:309'].find(".//Solo[@id='0:315']") is not None
for n in range(10):
    near = 314 if n in (3,5) else 312 if n == 4 else 310
    assert keys(500+n,309) == [(0,f'0:{near}')]
    assert keys(500+n,315) == {
        3:[(0,'0:316'),(10,'0:306')], 5:[(0,'0:306'),(14,'0:316')]
    }.get(n,[(0,'0:316')])
for anim in [503,505]:
    assert ids[f'0:{anim}'].get('loopValue') == 'oneShot'
for node, prop in [(230,90),(230,91),(230,15),(231,15),(232,15),(265,15)]:
    contact = keys(503,node,prop)
    assert contact[1][0] == 8 and contact[2][0] == 12 and contact[1][1] == contact[2][1]
    assert keys(505,node,prop) == [(24-f,v) for f,v in reversed(keys(503,node,prop))]
for node,flat in [(366,367),(376,377)]:
    assert keys(504,node) == [(0,f'0:{flat}')]
for node in [220,221]:
    for p,axis in [(13,'x'),(14,'y')]:
        assert [float(v) for _,v in keys(504,node,p)] == [float(ids[f'0:{node}'].get(axis))]
for i,(bandana,satchel) in enumerate([(1,1),(1,0),(0,1)]):
    assert [float(keys(530+i,j,18)[0][1]) for j in range(410,414)] == [bandana,satchel]*2
assert len({keys(510+n,330)[0][1] for n in range(4)}) == 4
assert len({keys(520+n,340)[0][1] for n in range(7)}) == 7
assert [v for _,v in keys(514,330)] == ['0:331','0:334','0:332','0:334','0:331']
subprocess.run(['rive','.','--verify'],check=True)
assert not json.loads(subprocess.check_output(['rive','inspect','.','--summary']))['problems']
print('Pip contract checks passed',flush=True)

if '--render' not in sys.argv:
    sys.exit(0)
qa = Path(tempfile.mkdtemp(prefix='pip-qa-',dir='.'))
print('Fresh captures:', qa.resolve(), flush=True)
commands = []

def data(**args):
    for k,v in args.items():
        commands.append(f'data {k}={v}')

def shot(dt,name):
    commands.extend([f'advance {dt}ms', f'screenshot {qa}/{name}.png'])

def frames(tag, samples):
    prev = 0
    for frame in samples:
        # Never sample just BEFORE a discrete key, e.g. release at 583.333 ms.
        ms = (frame*1000+23)//24
        shot(ms-prev, f'{tag}_{frame:03d}')
        prev = ms

for e in range(4):
    for b in range(7):
        data(emotionState=e, beakPhoneme=b)
        shot(200, f'face_{e}{b}')
data(emotionState=4, beakPhoneme=1)
frames('blink', range(7))
actions = {
    1:[3,6,12,18,24], 2:[6,10,15,21,24,32],
    3:[0,3,9,10,11,24,48,96], 5:[0,3,13,14,15,24],
    4:[3,4,8,12,15], 6:[5,12,18,25,36],
    7:[3,6,12,18,24], 8:[3,8,12], 9:[3,6,12]
}
for outfit in range(3):
    data(outfitId=outfit, emotionState=0)
    for action, samples in actions.items():
        data(locomotionState=action, emotionState=int(action==9),
             beakPhoneme=4 if action==9 else 1)
        frames(f'o{outfit}_l{action}', samples)
        if action != 3:  # release must start in the held pose
            data(locomotionState=0, emotionState=0, beakPhoneme=1)
            commands.append('advance 200ms')
    for dest in (0,1):
        data(locomotionState=3)
        commands.append('advance 1200ms')
        data(locomotionState=dest)
        for dt,t in [(0,0),(50,50),(50,100),(100,200)]:
            shot(dt, f'cut{outfit}_{dest}_{t:03d}')
(qa / "commands.txt").write_text('\n'.join(commands)+'\n')
if subprocess.run(['rive','.',f'--commands={qa}/commands.txt']).returncode:
    sys.exit('Pip capture failed. Visual QA remains open.')
expected=[Path(c.split()[1]) for c in commands if c.startswith('screenshot ')]
assert len(expected) == len(set(expected)) == 197
for path in expected:
    header=path.read_bytes()[:26]
    assert header.startswith(b'\x89PNG') and header[25] in (4,6), path
print(len(expected),'captures generated. Inspect the PNGs before sign-off.')
