"""Build Dozlo from the approved production body and drawn head template plus the eye kit."""
from base64 import b64decode, b64encode
from copy import deepcopy
from pathlib import Path
import json
import math
import re
import shutil
import xml.etree.ElementTree as ET

project = Path(__file__).resolve().parent
kit = project.parents[1] / 'art/eye_kit/koala'
apertures = json.loads((kit / 'apertures.json').read_text())['expressions']
props = ['farPupilX', 'farPupilY', 'nearPupilX', 'nearPupilY',
         'lidR', 'lidL', 'browR', 'browL']
assets, clips, layers = [], [], []
sub = ET.SubElement


def xml(elements, depth):
    lines = []
    for element in elements:
        ET.indent(element, space='    ', level=depth)
        lines.append('    '*depth + ET.tostring(element, encoding='unicode'))
    return '\n'.join(lines)


def image(parent, expr, stem, **attrs):
    file = f'assets/{expr}_{stem}.png'
    src = kit / 'painted_lids' if '_lid_' in stem else kit
    shutil.copyfile(src / expr / (stem+'.png'), project / file)
    asset = f'0:{99001+len(assets)}'
    assets.append(ET.Element('ImageAsset', file=file, name=expr+'_'+stem, id=asset))
    return sub(parent, 'Image', name=stem, assetId=asset, **attrs)


def eye_index(expr, side):
    return 2*int(expr == 'worried') + side


def eye(expr, i):
    side = ('near', 'far')[i]
    j = eye_index(expr, i)
    base = 91000 + 50*j
    node = ET.Element('Node', name=expr+side, id=f'0:{88510+j}')
    # Rotate around the inner brow tip in the expression canvas.
    x, y = pivots[expr][i]
    brow = sub(node, 'Node', name=side+'Brow', id=f'0:{base}', x=str(x), y=str(y))
    image(brow, expr, 'brow_'+side, x=str(-x), y=str(-y))
    image(node, expr, side+'_rim')
    mask = sub(node, 'Shape', id=f'0:{base+1}', name=side+'Opening')
    path = sub(mask, 'PointsPath', isClosed='true')
    for vx, vy in apertures[expr]['eyes'][side]['imageLocal']:
        sub(path, 'StraightVertex', x=str(vx), y=str(vy))
    clip = sub(node, 'Node', name=side+'Clipped')
    sub(clip, 'ClippingShape', sourceId=mask.get('id'))
    lids = sub(clip, 'Solo', id=f'0:{base+2}', activeComponentId=f'0:{base+10}')
    sub(lids, 'Node', name='Open', id=f'0:{base+10}')
    for n in range(1, 21):
        image(lids, expr, f'{side}_lid_{5*n:03}', id=f'0:{base+10+n}',
              scaleX='0.25', scaleY='0.25')
    reg = sub(clip, 'Node', name='PupilRegistration', id=f'0:{88531+j}')
    pupil = image(reg, expr, side+'_pupil', id=f'0:{base+3}')
    for k in range(2):
        sub(pupil, 'DataBindContext', propertyKey=str(13+k),
            sourcePathIds=f'0:40-0:{52-2*i+k}')
    image(node, expr, side+'_white', id=f'0:{base+4}')
    return node


def track(anim, target, values):
    obj = sub(anim, 'KeyedObject', objectId=f'0:{target}')
    for key, value in values.items():
        prop = sub(obj, 'KeyedProperty', propertyKey=str(key))
        if key == 296:
            sub(prop, 'KeyFrameId', frame='0', value=f'0:{value}')
        else:
            sub(prop, 'KeyFrameDouble', frame='0', value=str(value), interpolationType='hold')


def layer(name, entry):
    root = ET.Element('StateMachineLayer', name=name)
    layers.append(root)
    any_state = sub(root, 'AnyState', y='-140')
    sub(root, 'ExitState', x='400', y='-140')
    sub(sub(root, 'EntryState'), 'StateTransition', stateToId=f'0:{entry}')
    return root, any_state


def condition(transition, prop, value, op='equal'):
    test = sub(transition, 'TransitionViewModelCondition', opValue=op)
    comp = sub(test, 'TransitionPropertyViewModelComparator')
    sub(sub(comp, 'BindablePropertyNumber'), 'DataBindContext',
        sourcePathIds=f'0:40-0:{prop}', propertyKey='636')
    sub(test, 'TransitionValueNumberComparator', value=str(value))


pivots = {'open': [(-40, -45), (43, -45)], 'worried': [(-32, -48.5), (37, -48.5)]}
parts = {expr: xml([eye(expr, i) for i in range(2)], 7) for expr in pivots}
for i in range(2):
    start = 92000 + i*100
    name = props[4+i]
    root, any_state = layer(name, start+50)
    for n in range(21):
        aid = start+n
        anim = ET.Element('LinearAnimation', name=f'{name}_{n}', duration='1', id=f'0:{aid}')
        clips.append(anim)
        for expr in pivots:
            base = 91000 + 50*eye_index(expr, i)
            track(anim, base+2, {296: base+10+n})
            for target in (base+3, base+4):
                track(anim, target, {18: int(n < 20)})
        condition(sub(any_state, 'StateTransition', stateToId=f'0:{aid+50}'), 54+i, n)
        sub(root, 'AnimationState', id=f'0:{aid+50}', animationId=f'0:{aid}', x=str(n*160), y='100')

    name = props[6+i]
    root, _ = layer(name, start+90)
    blend = sub(root, 'BlendState1DViewModel', id=f'0:{start+90}', x='160', y='100')
    sub(sub(blend, 'BindablePropertyNumber'), 'DataBindContext',
        sourcePathIds=f'0:40-0:{56+i}', propertyKey='636')
    for v in (-1, 0, 1):
        aid = start+80+v
        anim = ET.Element('LinearAnimation', name=f'{name}_{v}', duration='1', id=f'0:{aid}')
        clips.append(anim)
        for expr in pivots:
            track(anim, 91000+50*eye_index(expr, i),
                  {14: pivots[expr][i][1]-6*v, 15: math.radians((6-12*i)*v)})
        sub(blend, 'BlendAnimation1D', value=str(v), animationId=f'0:{aid}')

# Stretch each existing mouth drawing about its horizontal centre or its
# painted top edge. The latter prevents vertical stretch creeping into the nose.
# The six top offsets are (image height / 2 - first alpha row) * 0.62,
# in the order of MouthSolo children 371..376.
mouth_top_offsets = (10.54, 15.19, 14.26, 14.88, 6.20, 13.02)
for name, pid, base, axis in (
    ('mouthStretchX', 92, 93000, 16),
    ('mouthStretchY', 93, 93010, 17),
):
    root, _ = layer(name, base)
    blend = sub(root, 'BlendState1DViewModel', id=f'0:{base}', x='160')
    sub(sub(blend, 'BindablePropertyNumber'), 'DataBindContext',
        sourcePathIds=f'0:40-0:{pid}', propertyKey='636')
    for i, stretch in enumerate((0, 0.3)):
        aid = f'0:{base+i+1}'
        clip = ET.Element('LinearAnimation', name=f'{name}_{i}', duration='1', id=aid)
        clips.append(clip)
        for target, top in enumerate(mouth_top_offsets, 371):
            values = {axis: round(0.62 * (1 + stretch), 6)}
            if axis == 17:
                values[14] = round(top * stretch, 6)
            track(clip, target, values)
        sub(blend, 'BlendAnimation1D', value=str(stretch), animationId=aid)

# The original textures avoid resampling at exact rest. Every deviation enables
# the drawn surfaces, including gaze-only shots at the default yaw.
root, any_state = layer('PreserveRest', 88032)
rest = sub(any_state, 'StateTransition', stateToId='0:88032')
for p in [47, 48, *range(50, 58)]:
    condition(rest, p, int(p == 47))
    condition(sub(any_state, 'StateTransition', stateToId='0:88033'), p, int(p == 47), 'notEqual')
for i in range(2):
    sub(root, 'AnimationState', id=f'0:{88032+i}', animationId=f'0:{88030+i}', x=str(i*160), y='100')

# A zero-length joint composes lean with the existing animated spine.
for name, pid, base, target, key, gain, values in [
    ('bodyLean', 70, 65010, 65000, 15, 0.12, (-1, 0, 1, 4)),
    ('headPitch', 180, 100010, 100000, 15, 0.32, (-1, 0, 1)),
    ('breath', 71, 65020, 65002, 14, -3, (0, 1)),
]:
    root, _ = layer(name, base)
    blend = sub(root, 'BlendState1DViewModel', id=f'0:{base}', x='160')
    sub(sub(blend, 'BindablePropertyNumber'), 'DataBindContext',
        sourcePathIds=f'0:40-0:{pid}', propertyKey='636')
    for i, v in enumerate(values):
        aid = f'0:{base+i+1}'
        clip = ET.Element('LinearAnimation', name=f'{name}_{i}', duration='1', id=aid)
        clips.append(clip)
        offset = 1.5707963 if name == "headPitch" else 0
        track(clip, target, {key: offset + gain*v})
        sub(blend, 'BlendAnimation1D', value=str(v), animationId=aid)



def pin_ear_meshes(scene, ears):
    """Subdivide the outer triangles at a pin line without changing the UV mapping."""
    root = ET.fromstring(scene)
    motions = {'R': {}, 'L': {}}
    selections = {'R': [], 'L': []}
    projection_tracks = {}
    for animation in root.iter('LinearAnimation'):
        if animation.get('name').startswith(('drawnYaw', 'drawnTilt')):
            projection_tracks[animation.get('id')] = {
                (obj.get('objectId'), int(prop.get('propertyKey'))): float(prop[0].get('value'))
                for obj in animation for prop in obj
            }
    projection_vertices = {aid: [] for aid in projection_tracks}

    for index, (view, side, pin_profile, previous_lift) in enumerate(ears):
        name = f'dozlo_{view}_ear{side}'
        rest_image = root.find(f".//Image[@name='{name}']")
        lift_image = deepcopy(rest_image)
        solo_id = 75500+index*3
        selections[side].append((solo_id, solo_id+1, solo_id+2))
        rest_image.set('id', f'0:{solo_id+1}')
        rest_image.tail = None
        lift_image.set('id', f'0:{solo_id+2}')
        lift_image.set('name', name+'_lift')
        lift_image.tail = None
        mesh = lift_image.find('Mesh')
        mesh.set('name', name+'_lift_mesh')
        vertices = list(mesh)
        first_vertex_id = 75100+index*64
        old_vertex_ids = [v.get('id') for v in vertices]
        for i, vertex in enumerate(vertices):
            vertex.set('id', f'0:{first_vertex_id+i}')
        for aid, tracks in projection_tracks.items():
            for i, original_id in enumerate(old_vertex_ids):
                for key in (24, 25):
                    if (original_id, key) in tracks:
                        projection_vertices[aid].append((first_vertex_id+i, {key: tracks[original_id, key]}))
        direction = -1 if side == 'R' else 1
        rows = sorted({float(v.get('y')) for v in vertices})
        pins = dict(zip(rows, pin_profile, strict=True))
        distance = [
            direction*float(v.get('x'))-pins[float(v.get('y'))] for v in vertices
        ]
        moving = {i for i, d in enumerate(distance) if d > 0}
        # Lift is keyed in image-local units. Preserve the requested five
        # additional pixels after the image's artboard scale is applied.
        lift = previous_lift + 5/float(lift_image.get('scaleY'))
        edge_vertices = {}

        def pin_vertex(a, b):
            edge = tuple(sorted((a, b)))
            if edge in edge_vertices:
                return edge_vertices[edge]
            va, vb = (vertices[i] for i in edge)
            t = distance[edge[0]]/(distance[edge[0]]-distance[edge[1]])
            oid = f'0:{first_vertex_id+len(mesh)}'
            terms = {k: float(va.get(k))*(1-t)+float(vb.get(k))*t for k in ('x', 'y', 'u', 'v')}
            edge_vertices[edge] = len(mesh)
            sub(mesh, 'MeshVertex', id=oid, **{k: f'{v:.9f}' for k, v in terms.items()})
            for aid, tracks in projection_tracks.items():
                for k, key in (('x', 24), ('y', 25)):
                    av = (old_vertex_ids[edge[0]], key)
                    bv = (old_vertex_ids[edge[1]], key)
                    if av in tracks or bv in tracks:
                        projected = tracks.get(av, float(va.get(k)))*(1-t) + tracks.get(bv, float(vb.get(k)))*t
                        projection_vertices[aid].append((int(oid.split(':')[1]), {key: projected}))
            return edge_vertices[edge]

        old = b64decode(mesh.get('triangleIndexBytes'))
        triangles = []
        for offset in range(0, len(old), 3):
            triangle = old[offset:offset+3]
            for want_moving in (True, False):
                polygon = []
                for a, b in zip(triangle, triangle[1:]+triangle[:1]):
                    if (a in moving) == want_moving:
                        polygon.append(a)
                    if (a in moving) != (b in moving):
                        polygon.append(pin_vertex(a, b))
                for i in range(1, len(polygon)-1):
                    triangles.extend((polygon[0], polygon[i], polygon[i+1]))
        mesh.set('triangleIndexBytes', b64encode(bytes(triangles)).decode())
        for i in sorted(moving):
            vertex = vertices[i]
            y = float(vertex.get('y'))
            # The top fur lifts most. The lower contour eases back toward rest.
            strength = max(0, min(1, (80-y)/100))
            motions[side][int(vertex.get('id').split(':')[1])] = (y, y-lift*strength)

        # Retain the original triangulation at zero so rest pixels, including
        # the pitched head, take exactly the same rasterization path.
        solo = ET.Element('Solo', id=f'0:{solo_id}', name=name+'_mesh_choice',
                          activeComponentId=rest_image.get('id'))
        solo.extend((rest_image, lift_image))
        output = xml([solo], 6).lstrip()
        scene, replaced = re.subn(r'<Image [^>]*name="'+name+r'">.*?</Image>',
                                 lambda _: output, scene, count=1, flags=re.S)
        assert replaced == 1

    for aid, extra in projection_vertices.items():
        animation = ET.Element('LinearAnimation')
        for target, values in extra:
            track(animation, target, values)
        scene = re.sub(r'<LinearAnimation [^>]*id="'+aid+r'"[^>]*>',
                       lambda m: m[0]+'\n'+xml(list(animation), 3), scene, count=1)
    return scene, motions, selections


scene = (project / 'production.rml.in').read_text()
# Keep the cardigan shoulder attached to the torso during a close-to-chin
# reach. The original sleeve has no torso influence and rotates off the
# painted armhole. Preserve the accepted legacy mesh at pinShoulderL=0.
shoulder_weights = (1, 1, .65, .15, 0, 0, 0)
for image_id, base in ((380, 93400), (391, 93410)):
    pattern = rf'<Image [^>]*id="0:{image_id}">[\s\S]*?</Image>'
    match = re.search(pattern, scene)
    assert match is not None
    original = match.group()
    pinned = ET.fromstring(original)
    pinned.set('id', f'0:{base+2}')
    pinned.set('name', pinned.get('name')+'_Pinned')
    mesh = pinned.find('Mesh')
    if mesh.get('id'):
        mesh.set('id', f'0:{base+3}')
    skin = mesh.find('Skin')
    sub(skin, 'Tendon', boneId='0:231', name='TorsoShoulderPin',
        xx='0', xy='-1', yx='1', yy='0', tx='360', ty='438')
    for vertex in mesh:
        weight = vertex.find('Weight')
        if weight is None:
            continue
        row = round(float(vertex.get('v'))*6)
        pin = round(255*shoulder_weights[row])
        if not pin:
            continue
        packed, indices = int(weight.get('values')), int(weight.get('indices'))
        upper = sum((packed >> (8*i)) & 255 for i in range(4)
                    if (indices >> (8*i)) & 255 == 1)
        upper = round(upper*(255-pin)/255)
        fore = 255-pin-upper
        weight.set('values', str(upper + (fore << 8) + (pin << 16)))
        weight.set('indices', str(1 + (2 << 8) + (3 << 16)))
    legacy = original.replace(f'id="0:{image_id}"', f'id="0:{base+1}"', 1)
    wrapper = (f'<Solo name="CardiganShoulderPin{image_id}" id="0:{image_id}" '
               f'activeComponentId="0:{base+1}">\n{legacy}\n'
               + xml([pinned], 4) + '\n            </Solo>')
    scene = scene[:match.start()] + wrapper + scene[match.end():]

# The cardigan texture itself contains a painted grey armhole. During the
# pinned reach a small portion can still show below the moving sleeve.
# Clip adjacent knit from the same image over the oval, in torso coordinates.
# The original drawing stays in place and the patch is off at the default.
cardigan = re.search(r'<Image [^>]*id="0:345"\s*/>', scene)
assert cardigan is not None
legacy = cardigan.group().replace('id="0:345"', 'id="0:93502"')
cover = """<Node name="CardiganBody" id="0:345">
                    <Node name="CoveredArmhole" id="0:93500" opacity="0">
                        <Shape x="-60.9" y="-36.11" rotation="0.26" id="0:93501">
                            <Ellipse width="41" height="66"/>
                        </Shape>
                        <Node name="ExistingKnitPatch">
                            <ClippingShape sourceId="0:93501"/>
                            <Image x="-52.2" y="10" scaleX="0.58" scaleY="0.58" assetId="0:100"/>
                        </Node>
                    </Node>
                    """ + legacy + """
                </Node>"""
scene = scene[:cardigan.start()] + cover + scene[cardigan.end():]

root, any_state = layer('pinShoulderL', 93420)
for active in (0, 1):
    state, aid = 93420+active, 93422+active
    condition(sub(any_state, 'StateTransition', stateToId=f'0:{state}'), 94, active)
    sub(root, 'AnimationState', id=f'0:{state}', animationId=f'0:{aid}', x=str(160*(active+1)), y='100')
    clip = ET.Element('LinearAnimation', name=f'pinShoulderL_{active}', duration='1', id=f'0:{aid}')
    clips.append(clip)
    for image_id, base in ((380, 93400), (391, 93410)):
        track(clip, image_id, {296: base+1+active})
    track(clip, 93500, {18: active})

scene, ear_motion, ear_selections = pin_ear_meshes(scene, [
    # Each profile runs from the crown to the bottom of the cutout. The
    # crown can flex farther inward while the lower join keeps its overlap.
    ('front', 'R', (105, 129, 154, 154, 154), 9),
    ('front', 'L', (105, 129, 154, 154, 154), 9),
    ('34', 'R', (70, 100, 126, 126, 126), 9),
    ('34', 'L', (110, 127, 159, 159, 159), 8),
])
for side, pid, base in [('R', 90, 75010), ('L', 91, 75020)]:
    name = 'ear' + side
    root, _ = layer(name, base)
    blend = sub(root, 'BlendState1DViewModel', id=f'0:{base}', x='160')
    sub(sub(blend, 'BindablePropertyNumber'), 'DataBindContext',
        sourcePathIds=f'0:40-0:{pid}', propertyKey='636')
    for amount in (0, 1):
        aid = f'0:{base+amount+1}'
        clip = ET.Element('LinearAnimation', name=f'{name}_{amount}', duration='1', id=aid)
        clips.append(clip)
        for target, heights in ear_motion[side].items():
            track(clip, target, {25: heights[amount]})
        sub(blend, 'BlendAnimation1D', value=str(amount), animationId=aid)

    selector_id = base+4
    selector, transitions = layer(name+'Mesh', selector_id)
    for active in (0, 1):
        state = selector_id+active
        transition = sub(transitions, 'StateTransition', stateToId=f'0:{state}')
        condition(transition, pid, 0, 'greaterThan' if active else 'equal')
        clip = ET.Element('LinearAnimation', name=f'{name}Mesh_{active}', duration='1',
                          id=f'0:{selector_id+2+active}')
        clips.append(clip)
        for solo, rest, lift in ear_selections[side]:
            track(clip, solo, {296: lift if active else rest})
        sub(selector, 'AnimationState', id=f'0:{state}', animationId=clip.get('id'),
            x=str(160*active), y='100')

# The legacy rest plate contains baked ears. Expose the split head during
# an ear cue, leaving the existing eye and expression selection independent.
root, any_state = layer('EarSurface', 75030)
neutral = sub(any_state, 'StateTransition', stateToId='0:75030')
for pid in (90, 91):
    condition(neutral, pid, 0)
    condition(sub(any_state, 'StateTransition', stateToId='0:75031'), pid, 0, 'greaterThan')
for active in (0, 1):
    clip = ET.Element('LinearAnimation', name=f'earSurface_{active}', duration='1',
                      id=f'0:{75032+active}')
    clips.append(clip)
    if active:
        track(clip, 351, {18: 0})
        track(clip, 88500, {18: 1})
    sub(root, 'AnimationState', id=f'0:{75030+active}', animationId=clip.get('id'),
        x=str(160*active), y='100')


def curve(clip, target, key, points, hold=False):
    obj = sub(clip, 'KeyedObject', objectId=f'0:{target}')
    prop = sub(obj, 'KeyedProperty', propertyKey=str(key))
    for frame, value in points:
        sub(prop, 'KeyFrameDouble', frame=str(frame), value=str(value),
            interpolationType='hold' if hold else 'linear')


legacy_idle = ET.fromstring(scene).find(".//LinearAnimation[@id='0:800']")
legacy_transition = ET.Element('StateTransition')
condition(legacy_transition, 80, 0)
parts['legacy_idle_condition'] = xml(list(legacy_transition), 6)

# Start with the stock neutral hand/foot setup so exiting an action resets
# the same targets and drawing selections on either standing base.
idle_transitions, idle_states = [], []
for seated, state_id in enumerate((70000, 70001)):
    animation_id = state_id + 2
    idle = deepcopy(legacy_idle)
    idle.tail = None
    idle.attrib.update(id=f'0:{animation_id}', fps='60', duration='330',
                       name=('calm_stand', 'calm_seated_base')[seated])
    for keyed_object in idle:
        for prop in keyed_object:
            del prop[1:]
            frame = prop[0]
            del frame[:]
            if frame.tag == 'KeyFrameDouble':
                frame.set('interpolationType', 'linear')
            target = keyed_object.get('objectId')
            key = prop.get('propertyKey')
            if (target, key) == ('0:232', '15'):
                frame.set('value', '0')
            if not seated and (target, key) in {('0:230', '91'), ('0:231', '15')}:
                neutral = float(frame.get('value'))
                for f in range(0, 331, 10):
                    phase = math.tau*f/330
                    value = neutral + (1-math.cos(phase) if key == '91'
                                       else .002*math.sin(phase))
                    if not f:
                        frame.set('value', f'{value:.6f}')
                    else:
                        sub(prop, 'KeyFrameDouble', frame=str(f),
                            value=f'{value:.6f}', interpolationType='linear')
    clips.append(idle)
    transition = ET.Element('StateTransition', stateToId=f'0:{state_id}', duration='120')
    condition(transition, 42, 0)
    condition(transition, 80, 1)
    condition(transition, 72, 0, 'notEqual' if seated else 'equal')
    idle_transitions.append(transition)
    idle_states.append(ET.Element('AnimationState', id=f'0:{state_id}',
                                  x=str(180+180*seated), y='160',
                                  animationId=f'0:{animation_id}'))
parts['calm_idle_transitions'] = xml(idle_transitions, 5)
parts['calm_idle_states'] = xml(idle_states, 4)

root, any_state = layer('Posture', 65030)
for i, name in enumerate(('standing', 'sit_down', 'seated_idle', 'stand_up', 'calm_seated')):
    calm_seated = i == 4
    state, aid = ('0:70004', '0:70005') if calm_seated else (f'0:{65030+i}', f'0:{65040+i}')
    transition = sub(any_state, 'StateTransition', stateToId=state)
    condition(transition, 72, 2 if calm_seated else i)
    if i in (2, 4):
        condition(transition, 80, int(calm_seated))
    sub(root, 'AnimationState', id=state, animationId=aid, x=str(160*i), y='100')
    idle = i in (2, 4)
    clip = ET.Element('LinearAnimation', name=name, id=aid, duration='180' if idle else '36',
                      loopValue='loop' if idle else 'oneShot')
    clips.append(clip)
    if not i:
        track(clip, 65003, {18: 0})
        track(clip, 65004, {18: 1})
        track(clip, 65005, {14: 80})
        continue
    # Switch the leg drawing at the deepest bend. Reverse the same arc to rise.
    descent = [(0, 0), (6, -3), (12, 4), (24, 43), (29, 49), (36, 46)]
    if i == 3:
        descent = [(36-f, y) for f, y in reversed(descent)]
    if calm_seated:
        descent = [(0, 46)]
    elif idle:
        descent = [(f, 44.5+1.5*math.cos(math.tau*f/180)) for f in range(0, 181, 10)]
    curve(clip, 230, 91, [(f, 514+y) for f, y in descent])
    # Keep the paw level with the descent and add one pixel at full sit.
    # That extra extension brings both elbows under the 20-degree target.
    for target in (222, 223):
        curve(clip, target, 14, [(f, 514+y+y/46) for f, y in descent])
    if not idle:
        # Slide the ankles toward the soles in the seated drawing before the cut.
        for target, start, end in ((220, 310, 366), (221, 394, 467)):
            slide = [(0, start), (14, start), (19, start+15), (24, end)]
            if i == 3:
                slide = [(36-f, x) for f, x in reversed(slide)]
            curve(clip, target, 13, slide)
    seated = [(0, 1)] if idle else ([(0, 0), (24, 1)] if i == 1 else [(0, 1), (13, 0)])
    curve(clip, 65005, 14, [(f, 80*(1-v)) for f, v in seated], True)
    curve(clip, 65003, 18, seated, True)
    curve(clip, 65004, 18, [(f, 1-v) for f, v in seated], True)

parts.update(clips=xml(clips, 2), assets=xml(reversed(assets), 1), layers=xml(layers, 3),
             properties=xml([ET.Element('ViewModelPropertyNumber', name=name, id=f'0:{p}')
                             for p, name in enumerate(props, 50)] + [ET.Element('ViewModelPropertyNumber', name=n, id=f'0:{p}')
                             for p, n in [(70, 'bodyLean'), (71, 'breath'), (72, 'posture'),
                                          (80, 'calmIdle'), (90, 'earR'), (91, 'earL'),
                                          (92, 'mouthStretchX'), (93, 'mouthStretchY'), (94, 'pinShoulderL'), (180, 'headPitch')]], 2),
             defaults=xml([ET.Element('ViewModelInstanceNumber', propertyValue='0',
                                      viewModelPropertyId=f'0:{p}') for p in [*range(50, 58), 70, 71, 72, 80, 90, 91, 92, 93, 94, 180]], 3))
for key, content in parts.items():
    scene = scene.replace('@'+key+'@', content)
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from grips import install
scene = install(scene, "koala")
ET.fromstring(scene)
(project / 'scene.rml').write_text(scene)
