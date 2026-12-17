"""Build a scrub-controlled copy of the native duck walk for CLI capture only."""
import copy
import sys
import xml.etree.ElementTree as ET

root = ET.fromstring(sys.stdin.read())
vm = root.find(".//ViewModel[@name='DuckRigVM']")
art = root.find(".//Artboard[@name='DuckRig']")
walk = art.find("./LinearAnimation[@name='waddle_walk']")
state = art.find(f".//AnimationState[@animationId='{walk.get('id')}']")
duration = int(walk.get('duration'))
if duration != 16 or walk.get('fps') != '24':
    raise ValueError('Update walk-clock.cjs for new waddle timing')

prop = max(int(e.get('id').split(':')[1]) for e in root.iter() if e.get('id', '').startswith('0:')) + 1
ET.SubElement(vm, 'ViewModelPropertyNumber', name='walkPhase', id=f'0:{prop}')
ET.SubElement(vm.find('ViewModelInstance'), 'ViewModelInstanceNumber',
              propertyValue='0', viewModelPropertyId=f'0:{prop}')
state.tag = 'BlendState1DViewModel'
del state.attrib['animationId']
ET.SubElement(ET.SubElement(state, 'BindablePropertyNumber'), 'DataBindContext',
              sourcePathIds=f'0:40-0:{prop}', propertyKey='636')


def sample(track, frame):
    keys = list(track)
    left = next(k for k in reversed(keys) if int(k.get('frame')) <= frame)
    value = left.get('value')
    if left.tag == 'KeyFrameDouble' and left is not keys[-1]:
        if left.get('interpolationType') != 'linear':
            raise ValueError('Expected linear walk keys')
        right = keys[keys.index(left)+1]
        a, b = int(left.get('frame')), int(right.get('frame'))
        value = str(float(value)+(float(right.get('value'))-float(value))*(frame-a)/(b-a))
    track[:] = [ET.Element(left.tag, frame='0', value=value)]
    if left.tag == 'KeyFrameDouble':
        track[0].set('interpolationType', 'hold')


index = list(art).index(walk)
art.remove(walk)
idle = art.find("./LinearAnimation[@name='idle_talk']")
# Each possible final step has its own short blend to the neutral stance.
# Sample idle at frame zero, where all tracks have explicit reset keys.
for frame in range(duration+1+2*duration):
    stopping = frame > duration
    neutral = stopping and frame % 2 == 0
    phase = (frame-duration-1)//2 if stopping else frame
    pose = copy.deepcopy(idle if neutral else walk)
    pose.attrib = dict(duration='1', name=f'WalkPose{frame}', id=f'0:{prop+1+frame}')
    for track in pose.iter('KeyedProperty'):
        if neutral:
            track[:] = [track[0]]
            if track[0].tag == 'KeyFrameDouble':
                track[0][:] = []
                track[0].set('interpolationType', 'hold')
        else:
            sample(track, phase)
    art.insert(index+frame, pose)
    ET.SubElement(state, 'BlendAnimation1D', value=str(frame), animationId=pose.get('id'))
sys.stdout.write(ET.tostring(root, encoding='unicode'))
