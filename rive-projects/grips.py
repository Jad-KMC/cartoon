"""Shared section 4 RML. Leave unrelated template text intact."""
import re
from itertools import count
from xml.etree import ElementTree as ET


def install(scene, actor):
    duck = actor == 'duck'
    ids = count(60000)
    def uid():
        return f'0:{next(ids)}'

    def wrap(tag, num, before, after):
        # Match nested Solos as well as leaf nodes.
        nonlocal scene
        start = scene.index(f'id="0:{num}"')
        start = scene.rindex('<'+tag+' ', 0, start)
        depth = 0
        for token in re.finditer(fr'</?{tag}\b[^>]*>', scene[start:]):
            depth += -1 if token[0].startswith('</') else int(not token[0].endswith('/>'))
            if depth == 0:
                end = start + token.end()
                scene = scene[:start]+before+scene[start:end]+after+scene[end:]
                return
        raise ValueError(num)

    layers, clips, assets = [], [], []
    def selector(name, prop, solo, options):
        layer = ET.Element('StateMachineLayer', name=name, id=uid())
        any_state = ET.SubElement(layer, 'AnyState')
        entry = ET.SubElement(layer, 'EntryState')
        for index, (value, child) in enumerate(options):
            clip, state = uid(), uid()
            clips.append(f'<LinearAnimation duration="1" name="{name}{index}" id="{clip}">'
                         f'<KeyedObject objectId="{solo}"><KeyedProperty propertyKey="296">'
                         f'<KeyFrameId frame="0" value="{child}"/></KeyedProperty></KeyedObject></LinearAnimation>')
            if not index:
                ET.SubElement(entry, 'StateTransition', stateToId=state)
            transition = ET.SubElement(any_state, 'StateTransition', stateToId=state)
            op = 'notEqual' if value is None else 'equal'
            transition.append(ET.fromstring(f"""<TransitionViewModelCondition opValue="{op}">
                <TransitionPropertyViewModelComparator><BindablePropertyNumber>
                <DataBindContext sourcePathIds="0:40-0:{prop}" propertyKey="636"/>
                </BindablePropertyNumber></TransitionPropertyViewModelComparator>
                <TransitionValueNumberComparator value="{value or 0}"/></TransitionViewModelCondition>"""))
            ET.SubElement(layer, 'AnimationState', animationId=clip, id=state, x=str(index*150), y='100')
        ET.indent(layer, space='    ', level=3)
        layers.append(ET.tostring(layer, encoding='unicode'))

    props = []
    marker, empty = uid(), uid()
    modes = [(0, empty)]
    marks = [f'<Node id="{empty}"/>']
    for key in range(9):
        assets.append(f'<ImageAsset file="assets/grip_keys/{actor}_body{key}.png" name="{actor}_body{key}" id="{uid()}"/>')
    for i, side in enumerate('RL'):
        target = 223-i
        old = ET.fromstring(scene).find(f".//*[@id='0:{target}']")
        x, y = old.get('x'), old.get('y')
        prop = 60+3*i
        props.extend([(f'reach{side}X', x), (f'reach{side}Y', y), (f'reach{side}Weight', 0)])
        goal = uid()
        def bind(n, key):
            return f'<DataBindContext sourcePathIds="0:40-0:{n}" propertyKey="{key}"/>'
        extra = f'<Node name="ReachTarget{side}" id="{goal}" x="{x}" y="{y}">{bind(prop,13)}{bind(prop+1,14)}</Node>'
        constraint = f'<TranslationConstraint targetId="{goal}" strength="0">{bind(prop+2,172)}</TranslationConstraint>'
        scene, n = re.subn(fr'(<Node [^>]*id="0:{target}")\s*/>', fr'\1>{constraint}</Node>\n            {extra}', scene)
        assert n == 1
        legacy = (309+80*i) if duck else (289-20*i)
        solo, bank, anchor = uid(), uid(), uid()
        options = [(-1, f'0:{legacy}')]
        drawings = []
        for key, asset in enumerate(assets):
            drawing = uid()
            options.append((key, drawing))
            ref = ET.fromstring(asset).get('id')
            drawings.append(f'<Image assetId="{ref}" id="{drawing}" name="Grip{side}{key}"/>')
        # Keep the old action running inside the first child. New drawings
        # share a rigid transform with the measured origin and direction.
        bone = 260+10*i if duck else 283-20*i
        if duck:
            # A child of the upper bone inherits the solved IK pose.
            ref = uid()
            scene = re.sub(fr'(<RootBone [^>]*id="0:{bone}">)', fr'\1<Node id="{ref}"/>', scene)
            if side == 'L':
                # The far wave is a rigid drawing outside the soft wing mesh.
                # Aim its upper-left axis along the solved wing during reach.
                aim = uid()
                scene = scene.replace(f'<Node id="{ref}"/>',
                                      f'<Node id="{ref}"><Node id="{aim}" rotation="2.423"/></Node>')
                # Preserve the zero path without any rotation decomposition.
                gate, active = uid(), uid()
                sprite = ET.fromstring(scene).find(".//Image[@id='0:395']")
                sprite.set('id', uid())
                sprite.set('name', 'ReachingWave')
                wrap('Image', 395, f'<Solo id="{gate}" activeComponentId="0:395">',
                     f'<Node id="{active}"><RotationConstraint targetId="{aim}" strength="0">'
                     + bind(prop+2, 172) + '</RotationConstraint>'
                     + ET.tostring(sprite, encoding='unicode') + '</Node></Solo>')
                selector('WaveReach', prop+2, gate, [(0, '0:395'), (None, active)])
            bone = ref.split(':')[1]
        follow = (f'<TranslationConstraint targetId="0:{bone}"/>'
                  f'<RotationConstraint targetId="0:{bone}"/>')
        transform = ('rotation="2.6586" scaleY="-1"' if i else 'rotation="-2.6586"') if duck else 'x="10" rotation="0.61"'
        if not duck and i:
            # Reflect the grip angle as well as the art. Center the painted
            # wrist on the left cuff, whose mesh is offset from WristLNode.
            transform = 'x="10" y="7" rotation="-0.61" scaleY="-1"'
        image = 'x="-31.8" y="35" scaleX="0.62" scaleY="0.54"' if duck else 'scaleX="0.44" scaleY="0.44"'
        # One selector for legacy vs grip and one for the registered bank.
        selector('GripMode'+side, 66+i, solo, [options[0]]+[(k, anchor) for k in range(9)])
        selector('GripKey'+side, 66+i, bank, options[1:])
        outer = f'<Solo id="{solo}" activeComponentId="0:{legacy}">'
        inner = (f'<Node id="{anchor}">{follow if duck else ""}<Node {transform}>'
                 f'<Solo {image} id="{bank}" activeComponentId="{options[1][1]}">'
                 + ''.join(drawings) + '</Solo></Node></Node></Solo>')
        wrap('Solo', legacy, outer, inner)
        mode = uid()
        modes.append((i+1, mode))
        mx, my = (-82,43) if duck else (9,-6)
        marks.append(f'<Node id="{mode}" name="grip{side}">{follow}<Node {transform}>')
        for dx, color in [(0,'FFFF00FF'),(24,'FF00FFFF')]:
            marks.append(f'<Shape x="{mx+dx}" y="{my}"><Rectangle width="7" height="7"/>'
                         f'<Fill><SolidColor colorValue="{color}"/></Fill></Shape>')
        marks.append('</Node></Node>')
    selector('SocketReplay', 69, marker, modes)
    overlay = f'<Solo id="{marker}" activeComponentId="{empty}">'+''.join(marks)+'</Solo>'
    scene = re.sub(r'(<Artboard [^>]*>)', r'\1\n        '+overlay, scene, count=1)
    sprite = 315 if duck else 296
    # Wrap the image inside its existing ownership selection.
    parent, hidden, shown = uid(), uid(), uid()
    wrap('Solo' if duck else 'Image', sprite, f'<Solo id="{parent}" activeComponentId="{shown}"><Node id="{shown}">',
         f'</Node><Node id="{hidden}"/></Solo>')
    selector('NativeProps', 68, parent, [(0, shown),(1, hidden)])
    props.extend([('gripR',-1),('gripL',-1),('hideNativeProps',0),('socketPass',0)])
    for n, (name, default) in enumerate(props,60):
        scene = scene.replace('<ViewModelInstance ', f'<ViewModelPropertyNumber name="{name}" id="0:{n}"/>\n        <ViewModelInstance ',1)
        scene = scene.replace('</ViewModelInstance>', f'    <ViewModelInstanceNumber propertyValue="{default}" viewModelPropertyId="0:{n}"/>\n        </ViewModelInstance>',1)
    for token, rows, indent in [('<ViewModel ',assets,4),('<StateMachine ',clips,8),('</StateMachine>',layers,12)]:
        scene = scene.replace(token, ('\n'+' '*indent).join(rows+[token]),1)
    return scene
