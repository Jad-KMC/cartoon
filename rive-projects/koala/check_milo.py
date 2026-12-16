"""Run python3 check_milo.py [--render] from a Milo checkout. Requires Rive CLI."""
from pathlib import Path
import argparse, json, subprocess, tempfile
import xml.etree.ElementTree as ET

project = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--render', action='store_true', help='Also render the QA sequence into a new evidence directory')
args = parser.parse_args()

def require(ok, reason):
    if not ok:
        raise SystemExit(reason)

def run(*argv):
    proc = subprocess.run(['rive', *argv], cwd=project, stdout=subprocess.PIPE, text=True)
    require(proc.returncode == 0, f'Rive exited {proc.returncode}. No sign-off.')
    return proc.stdout

print(run('.', '--verify'))
report = json.loads(run('inspect', '.', '--summary'))
require(report['problems'] == [], report['problems'])
r = ET.parse(project / 'scene.rml')
assets = r.findall('.//ImageAsset')
require(len(assets) == 146, "Expected 42 original, 96 eye and 8 drawn head assets")
for image in assets:
    file = project / image.get('file')
    require(file.is_file() and file.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'), file)
require(r.find('.//Fill[@name="StudioBg"]') is None, 'Studio fill still present')
solo = r.find('.//Solo[@name="HandSoloR"]')
grip = solo.find('Node[@name="FeatherGrip"]')
require([im.get('name') for im in grip.iter('Image')] ==
        ['HandR_Grip_ThumbFront', 'HeldFeather', 'HandR_Grip'], 'Wrong hand stack')
require(len(r.findall('.//Image[@assetId="0:145"]')) == 1, 'Expected one feather')
require(all('opacity' not in el.attrib for el in grip.iter()), 'Grip opacity override')
for ob in r.findall('.//KeyedObject'):
    require(ob.get('objectId') not in ('0:296','0:297'), 'Unexpected independent feather/thumb animation')
clips = {a.get('id'):a for a in r.findall('.//LinearAnimation')}
require(len(clips) == 83, "Expected 35 body/head, 42 lid and 6 brow animations")
controls = {p.get('name') for p in r.findall('.//ViewModelPropertyNumber')}
require(controls == {'locomotionState', 'emotionState', 'mouthPhoneme', 'handPose', 'outfitId',
                     'headYaw', 'headTilt', 'nearPupilX', 'nearPupilY', 'farPupilX', 'farPupilY',
                     'lidR', 'lidL', 'browR', 'browL'}, 'Unexpected production controls')
for side in ('R', 'L'):
    for n in range(21):
        clip = r.find(f'.//LinearAnimation[@name="lid{side}_{n}"]')
        require(len(clip.findall('.//KeyFrameId')) == 2, 'Both expressions require a lid step')
        require([f.get('value') for f in clip.iter('KeyFrameDouble')] ==
                [str(int(n < 20))]*4, 'Check white and pupil visibility')
actions = ['idle_stand','walk_calm','reach_grab','wave_happy','hold_feather',
           'release_feather','point','crouch','hug']
layer = r.find('.//StateMachineLayer[@name="LocomotionLayer"]')
states = {s.get('id'): clips[s.get('animationId')] for s in layer.findall('AnimationState')}
mapped = {int(t.find('.//TransitionValueNumberComparator').get('value')):states[t.get('stateToId')]
          for t in layer.findall('AnyState/StateTransition')}
require({i:a.get('name') for i,a in mapped.items()} == dict(enumerate(actions)), 'Action indexes differ')
for i,clip in mapped.items():
    hand = clip.find('KeyedObject[@objectId="0:289"]')
    keys = [(int(k.get('frame')), k.get('value')) for k in hand.iter('KeyFrameId')]
    require(keys[0][0] == 0, 'Missing initial right hand')
    for frame in range(int(clip.get('duration'))+1):
        current = max(key for key in keys if key[0]<=frame)[1]
        holding = (i==2 and frame>=28) or i==4 or (i==5 and frame<24)
        require((current == grip.get('id')) == holding, f'Feather ownership mismatch in {actions[i]} at {frame}')
# Feet must stay in the same lanes from idle through pickup, hold and release.
for target, x, y in [(220,310,618),(221,394,608)]:
    for index in (0,2,4,5,7):
        node = mapped[index].find(f'KeyedObject[@objectId="0:{target}"]')
        for prop, expected in [(13,x),(14,y)]:
            track = node.find(f'KeyedProperty[@propertyKey="{prop}"]')
            require({float(k.get('value')) for k in track} == {expected}, 'Sliding foot')
for index, frame in [(2,28),(5,23),(7,28)]:
    pelvis = mapped[index].find('KeyedObject[@objectId="0:230"]')
    for prop, expected in [(90,336),(91,536)]:
        key = pelvis.find(f'KeyedProperty[@propertyKey="{prop}"]/KeyFrameDouble[@frame="{frame}"]')
        require(float(key.get('value')) == expected, 'Inconsistent crouch')
commands = (project/'milo_qa.txt').read_text().splitlines()
shots = [c.split()[1] for c in commands if c.startswith('screenshot ')]
require(len(shots) == len(set(shots)) == 127, 'Expected 127 unique screenshots')
require(all(f'miloface_{e}_{m}_12.png' in shots for e in range(4) for m in range(6)), 'Missing face samples')
require(all(any(p.startswith(f'milo_{o}_{i}_') for p in shots) for i in mapped for o in range(3)), 'Missing outfit/action')
print('Static checks passed. Native frame review still required.')
if args.render:
    folder = Path(tempfile.mkdtemp(prefix='milo-qa-',dir=project))
    print(f'Evidence directory: {folder}',flush=True)
    batch = folder/'commands.txt'
    batch.write_text(''.join((c.replace('screenshot ',f'screenshot {folder.name}/')+'\n') for c in commands))
    run('.',f'--commands={batch.relative_to(project)}')
    for name in shots:
        data = (folder/name).read_bytes()
        require(data.startswith(b'\x89PNG\r\n\x1a\n') and data[16:24]==(720).to_bytes(4,'big')*2, name)
    print('Review contact, release, transitions, cuffs, limb motion, outfits and faces before sign-off.')
