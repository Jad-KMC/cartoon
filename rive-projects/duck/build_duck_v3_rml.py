#!/usr/bin/env python3
"""
Dippa's production rig. Run this script to regenerate scene.rml beside it.
The artboard is transparent. Frames are at 24 fps. Locomotion state 3
reaches empty and claims the triangle at f10. Hide the matching external
prop at contact. The last pose holds until another action. Enter state 5
from that held pose and restore the external prop at f14. Stage props at
the wing contact height. State 4 flutters with planted feet. States 6–9
are dabble, wave, point and giggle. Pair giggle with emotion 1 and beak 4.
Emotion 4 plays a short blink with existing eye sprites. Return to 0 to
re-arm. All previous indices and RML IDs are preserved.
"""
import json
import shutil
import xml.etree.ElementTree as ET
import math
import base64

from pathlib import Path
OUT_RML = Path(__file__).with_name("scene.rml")
TRI_BYTES = "AAEQABAPAQIDAQMQDxARDxEOEAMEEAQRDhESDhINEQQFEQUSDRITDRMMEgUGEgYTDBMUDBQLEwYHEwcUCxQJCwkKFAcIFAgJ"


def bone_world_tendon(wx, wy, wrot, bone_id, name):
    c = math.cos(wrot)
    s = math.sin(wrot)
    return (
        f'<Tendon xx="{c:.6f}" xy="{s:.6f}" yx="{-s:.6f}" yy="{c:.6f}" '
        f'tx="{wx:.2f}" ty="{wy:.2f}" boneId="{bone_id}" name="{name}"/>'
    )


def pack_weight(w1_frac):
    w1 = max(0, min(255, int(round(w1_frac * 255))))
    w2 = 255 - w1
    if w2 == 0:
        return 'values="255" indices="1"'
    if w1 == 0:
        return 'values="255" indices="2"'
    return f'values="{w1 + w2 * 256}" indices="513"'


def make_21v_mesh(mesh_name, mesh_id, half_w, half_h, skin_tx, skin_ty, skin_name,
                  sh_wx, sh_wy, el_wx, el_wy, tip_wx, tip_wy, b1_id, b2_id,
                  weight_table=None):
    b1_wrot = math.atan2(el_wy - sh_wy, el_wx - sh_wx)
    b2_wrot = math.atan2(tip_wy - el_wy, tip_wx - el_wx)
    table = weight_table if weight_table is not None else [1.0, 1.0, 0.85, 0.50, 0.15, 0.0, 0.0]

    ys = [-half_h + (2.0 * half_h * i / 6.0) for i in range(7)]
    vs = [0.0, 0.1667, 0.3333, 0.5000, 0.6667, 0.8333, 1.0]

    contour = [
        (-half_w, ys[0], 0.0, vs[0], 0),
        (0.0,     ys[0], 0.5, vs[0], 0),
        (half_w,  ys[0], 1.0, vs[0], 0),
        (half_w,  ys[1], 1.0, vs[1], 1),
        (half_w,  ys[2], 1.0, vs[2], 2),
        (half_w,  ys[3], 1.0, vs[3], 3),
        (half_w,  ys[4], 1.0, vs[4], 4),
        (half_w,  ys[5], 1.0, vs[5], 5),
        (half_w,  ys[6], 1.0, vs[6], 6),
        (0.0,     ys[6], 0.5, vs[6], 6),
        (-half_w, ys[6], 0.0, vs[6], 6),
        (-half_w, ys[5], 0.0, vs[5], 5),
        (-half_w, ys[4], 0.0, vs[4], 4),
        (-half_w, ys[3], 0.0, vs[3], 3),
        (-half_w, ys[2], 0.0, vs[2], 2),
        (-half_w, ys[1], 0.0, vs[1], 1),
    ]
    interior = [(0.0, ys[i], 0.5, vs[i], i) for i in range(1, 6)]

    lines = [f'<Mesh triangleIndexBytes="{TRI_BYTES}" name="{mesh_name}" id="{mesh_id}">']
    for x, y, u, v, r_idx in contour:
        lines.append(f'    <ContourMeshVertex x="{x:.2f}" y="{y:.2f}" u="{u:.4g}" v="{v:.4g}"><Weight {pack_weight(table[r_idx])}/></ContourMeshVertex>')
    for x, y, u, v, r_idx in interior:
        lines.append(f'    <MeshVertex x="{x:.2f}" y="{y:.2f}" u="{u:.4g}" v="{v:.4g}"><Weight {pack_weight(table[r_idx])}/></MeshVertex>')
    lines.append(f'    <Skin tx="{skin_tx:.2f}" ty="{skin_ty:.2f}" name="{skin_name}">')
    lines.append(f'        {bone_world_tendon(sh_wx, sh_wy, b1_wrot, b1_id, skin_name + "T1")}')
    lines.append(f'        {bone_world_tendon(el_wx, el_wy, b2_wrot, b2_id, skin_name + "T2")}')
    lines.append('    </Skin>')
    lines.append('</Mesh>')
    return "\n".join(lines)


def kf_double(frame, value, cubic=True):
    if cubic:
        return (
            f'<KeyFrameDouble frame="{frame}" interpolationType="cubic" value="{value}">'
            f'<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>'
            f'</KeyFrameDouble>'
        )
    return f'<KeyFrameDouble frame="{frame}" interpolationType="hold" value="{value}"/>'


def kf_id(frame, value):
    return f'<KeyFrameId frame="{frame}" value="{value}"/>'


def keyed_obj(obj_id, prop_tracks):
    out = [f'            <KeyedObject objectId="{obj_id}">']
    for pk, kfs in prop_tracks:
        out.append(f'                <KeyedProperty propertyKey="{pk}">')
        for kf in kfs:
            out.append(f'                    {kf}')
        out.append('                </KeyedProperty>')
    out.append('            </KeyedObject>')
    return "\n".join(out)


def bill_mesh(width, height, closed, start, yaw_tracks):
    # Project the bill toward screen left. Keep the right cheek hinge fixed,
    # shorten the far half and let the tip lead the nostril bridge.
    indices = []
    vertices = []
    for row in range(7):
        v = row/6
        for col in range(9):
            u = col/8
            tip = math.sin(math.pi*v)
            x = width*(u-.5) - (22 if closed else 13)*tip*(1-u) + 11*(1-tip)*(1-u)
            y = height*(v-.5) + (10 if closed else 6)*u - 5
            if closed:
                y -= 10*math.exp(-((u-.24)/.23)**2)*tip
            # Reverse the projection, never the texture or the phoneme.
            vid = start + row*9 + col
            for angle, tracks in yaw_tracks.items():
                px = width*(u-.5)
                py = height*(v-.5)
                if angle < 0:
                    px, py = x, y
                if angle > 0:
                    px += ((22 if closed else 13)*tip - 11*(1-tip))*u
                    py += (10 if closed else 2)*(1-u) - 5
                    if closed:
                        py -= 10*math.exp(-((u-.76)/.23)**2)*tip
                if angle >= 0:
                    strength = (angle+1)/2
                    if not closed:
                        # Broaden the near half of the lower jaw on right turns.
                        jaw = max(0, min(1, (v-.28)*3))
                        px += strength*(22*(1-u)**2 + (7 + 6*jaw)*math.sin(math.pi*u))
                        py += strength*(.5-u)*7*tip
                    py += 3*strength
                if start in (1600, 1700):
                    # Align the two readings of the same painted pucker at
                    # the frontal opening. Only the tip projects sideways.
                    side = angle if start == 1600 else -angle
                    q = (0,.37,.51,.65,.75,.82,.89,.96,1)[col]
                    blend = (0,.08,.5,1,1,.85,.25)[row]
                    # Keep opposing outer contours registered across the blend.
                    front = u+(q-u)*blend
                    edge = (0, .025, .065, .095, .13, .13, .06)[row]
                    center = width*(front-.5-edge*max(0,1-2*front))
                    px = x if side < 0 else center
                    py = y if side < 0 else height*(v-.5)
                tracks[vid] = {24: round(px, 3), 25: round(py, 3)}
            vertices.append(f'<ContourMeshVertex id="0:{vid}" x="{x:.3f}" y="{y:.3f}" u="{u:.6f}" v="{v:.6f}"/>')
            if row and col:
                k = row*9+col
                indices.extend((k-10,k-9,k,k-10,k,k-1))
    triangles = base64.b64encode(bytes(indices)).decode()
    return f'<Mesh triangleIndexBytes="{triangles}">' + ''.join(vertices) + '</Mesh>'


def axis(name, prop, base, poses):
    animations, blends = [], []
    for idx, (value, tracks) in enumerate(poses):
        aid = f"0:{base+idx+1}"
        animations.append(f'<LinearAnimation duration="1" name="{name}_{idx}" id="{aid}">')
        for target, values in tracks.items():
            animations.append(keyed_obj(f"0:{target}", [(key, [kf_double(0, val, False)]) for key, val in values.items()]))
        animations.append('</LinearAnimation>')
        blends.append(f'<BlendAnimation1D value="{value}" animationId="{aid}"/>')
    layer = f"""<StateMachineLayer name="{name}">
        <AnyState y="-140"/><ExitState x="320" y="-140"/><EntryState><StateTransition stateToId="0:{base}"/></EntryState>
        <BlendState1DViewModel x="180" id="0:{base}">
            <BindablePropertyNumber><DataBindContext sourcePathIds="0:40-0:{prop}" propertyKey="636"/></BindablePropertyNumber>
            {''.join(blends)}
        </BlendState1DViewModel>
    </StateMachineLayer>"""
    return "\n".join(animations), layer


def portrait_mesh(width, height, start, yaw, tilt, kind):
    """Separate horizontal and vertical channels on a common texture grid."""
    vertices, indices = [], []
    for row in range(11):
        for col in range(11):
            u, v = col/10, row/10
            k = row*11+col
            vid = start+k
            x, y = width*(u-.5), height*(v-.5)
            if kind == 'head':
                # Move the crest and painted blush inside a stable skull.
                crest = max(0, 1-v*4) * math.sin(math.pi*u)
                cheek = math.exp(-((v-.73)/.14)**2)
                dx = 17*crest + 14*cheek*math.sin(math.pi*u)**0.6
                dy = 11*crest + 12*cheek
            elif kind == 'eyes':
                dx = 18 - 0.13*(abs(x)-65) - 6*max(0,1-3*v)
                dy = (8+19*min(1, v*2)) if v < .5 else 27
            else:
                # Pin the lower bag while following the neck at the strap.
                dx, dy = 9*max(0,1-2*v), 6*max(0,1-2*v)
            for angle, tracks in yaw.items():
                tracks[vid] = {24: round(x + dx*(angle+1), 4)}
            for pitch, tracks in tilt.items():
                tracks[vid] = {25: round(y + dy*pitch, 4)}
            vertices.append(f'<ContourMeshVertex id="0:{vid}" x="{x}" y="{y}" u="{u:.8f}" v="{v:.8f}"/>')
            if row and col:
                indices.extend((k-12,k-11,k,k-12,k,k-1))
    triangles = base64.b64encode(bytes(indices)).decode()
    return f'<Mesh triangleIndexBytes="{triangles}">' + ''.join(vertices) + '</Mesh>'


def rest_switch():
    # Metal samples subdivided textures slightly differently. At exactly the
    # accepted pose use the original quads. The mesh starts at the same UVs.
    clips = []
    for moving in (0, 1):
        clips.append(f'<LinearAnimation duration="1" name="portrait_{moving}" id="0:{820+moving}">')
        for solo, original, warped in [(830,330,930),(831,325,925),(832,411,911),(833,413,913)]:
            clips.append(keyed_obj(f'0:{solo}', [(296,[kf_id(0,f"0:{warped if moving else original}")])]))
        clips.append('</LinearAnimation>')
    layer = f"""<StateMachineLayer name="PortraitSampling">
        <AnyState y="-140">
            <StateTransition stateToId="0:822">{condition(46,-1,'equal')}{condition(47,0,'equal')}</StateTransition>
            <StateTransition stateToId="0:823">{condition(46,-1,'notEqual')}</StateTransition>
            <StateTransition stateToId="0:823">{condition(47,0,'notEqual')}</StateTransition>
        </AnyState>
        <ExitState x="320" y="-140"/><EntryState><StateTransition stateToId="0:822"/></EntryState>
        <AnimationState x="180" animationId="0:820" id="0:822"/>
        <AnimationState x="360" animationId="0:821" id="0:823"/>
    </StateMachineLayer>"""
    return "\n".join(clips), layer


def condition(prop, value, op):
    return (f'<TransitionViewModelCondition opValue="{op}">'
            '<TransitionPropertyViewModelComparator><BindablePropertyNumber>'
            f'<DataBindContext sourcePathIds="0:40-0:{prop}" propertyKey="636"/>'
            '</BindablePropertyNumber></TransitionPropertyViewModelComparator>'
            f'<TransitionValueNumberComparator value="{value}"/>'
            '</TransitionViewModelCondition>')


def attention(horizontal, vertical, make_layer, output):
    """Keep the original sampling path at neutral, including turned poses."""
    kit = Path(__file__).resolve().parents[2] / 'art/eye_kit/duck'
    apertures = json.loads((kit / 'apertures.json').read_text())['expressions']
    (output / 'assets').mkdir(exist_ok=True)
    props = ['farPupilX', 'farPupilY', 'nearPupilX', 'nearPupilY',
             'lidR', 'lidL', 'browR', 'browL', 'browDrop']
    assets, clips, layers = [], [], []
    eyes = ET.Element('Solo', name='AttentionEyes', id='0:50000', activeComponentId='0:50001')
    # Inner tips in the kit canvases, far (R) then near (L).
    pivots = {'open': [(40, 12), (159, 12)], 'worried': [(49, 5), (148, 5)],
              'sleepy': [(48, 10), (157, 10)]}
    for offset, expr in [(1, 'open'), (3, 'worried'), (4, 'sleepy')]:
        spec = apertures[expr]
        w, h = spec['canvas']
        face = ET.SubElement(eyes, 'Node', name=expr, id=f'0:{50000+offset}',
                             x='-22', y='-66', scaleX='0.82', scaleY='0.82')

        def image(parent, stem, **kwargs):
            name = f'eye_{expr}_{stem}'
            file = f'assets/{name}.png'
            src = kit / expr / (stem + '.png')
            shutil.copyfile(src, output / file)
            asset = f'0:{52000+len(assets)}'
            assets.append(f'<ImageAsset file="{file}" name="{name}" id="{asset}"/>')
            return ET.SubElement(parent, 'Image', name=name, assetId=asset, **kwargs)

        for i, side in enumerate(('far', 'near')):
            base = 51000 + offset*100 + i*50
            eye = ET.SubElement(face, 'Node', name=side, id=f'0:{base}')
            # Local affine approximation of portrait_mesh across each eye.
            for a, tracks in horizontal.items():
                tracks[base] = {13: 26.45*(a+1), 16: 1+(-.13 if i else .13)*(a+1)}
            for p, tracks in vertical.items():
                tracks[base] = {14: 27*p}
            x, y = pivots[expr][i]
            x, y = x-w/2, y-h/2
            # The upper edge follows the crest less than the pupil line.
            anchor = ET.SubElement(eye, 'Node', id=f'0:{base+5}')
            for a, tracks in horizontal.items():
                tracks[base+5] = {13: -4.5*(a+1)/tracks[base][16]}
            for p, tracks in vertical.items():
                tracks[base+5] = {14: -16*p}
            # Production brow baseline is independent of expression lift.
            # Zero retains the approved legacy sampling path.
            baseline = ET.SubElement(anchor, 'Node', name=side+'BrowBaseline')
            ET.SubElement(baseline, 'DataBindContext', propertyKey='14', sourcePathIds='0:40-0:58')
            brow = ET.SubElement(baseline, 'Node', id=f'0:{base+1}', x=str(x), y=str(y), name=side+'Brow')
            image(brow, 'brow_'+side, x=str(-x), y=str(-y))
            # As in the native probe, 100% replaces the entire interior.
            # Mask the giggle sprite below its brows, one half per eye.
            mask = ET.SubElement(eye, 'Shape', id=f'0:{base+6}')
            ET.SubElement(mask, 'Rectangle', width='103', height='72',
                          x='52' if i else '-52', y='36')
            closure = ET.SubElement(eye, 'Solo', id=f'0:{base+7}', activeComponentId=f'0:{base+8}')
            closed = ET.SubElement(closure, 'Node', id=f'0:{base+9}', name=side+'Closed')
            ET.SubElement(closed, 'ClippingShape', sourceId=mask.get('id'))
            ET.SubElement(closed, 'Image', assetId='0:116', y=str(2/.82))
            eye = ET.SubElement(closure, 'Node', id=f'0:{base+8}', name=side+'Visible')
            image(eye, side+'_rim')
            if expr == 'sleepy':
                image(eye, side+'_lidfix')
            lids = ET.SubElement(eye, 'Solo', id=f'0:{base+3}', activeComponentId=f'0:{base+10}')
            ET.SubElement(lids, 'Node', id=f'0:{base+10}', name='Open')
            for n in range(1, 20):
                image(lids, f'{side}_lid_{5*n:03}', id=f'0:{base+10+n}')
            interior = ET.SubElement(eye, 'Node', id=f'0:{base+4}', name=side+'Interior')
            mask = ET.SubElement(interior, 'Shape', name=side+'Opening', id=f'0:{base+2}')
            path = ET.SubElement(mask, 'PointsPath', isClosed='true')
            for vx, vy in spec['eyes'][side]['imageLocal']:
                ET.SubElement(path, 'StraightVertex', x=str(vx), y=str(vy))
            clip = ET.SubElement(interior, 'Node', name=side+'Clipped')
            ET.SubElement(clip, 'ClippingShape', sourceId=mask.get('id'))
            pupil = image(clip, side+'_pupil')
            for k in range(2):
                ET.SubElement(pupil, 'DataBindContext', propertyKey=str(13+k),
                              sourcePathIds=f'0:40-0:{50+i*2+k}')
            image(interior, side+'_white')

    for i in range(2):
        states = []
        for n in range(21):
            aid = 53000 + i*100 + n
            states.append((n, f'0:{aid+50}', f'0:{aid}'))
            clips.append(f'<LinearAnimation duration="1" name="{props[4+i]}_{n}" id="0:{aid}">')
            for offset in (1, 3, 4):
                base = 51000 + offset*100 + i*50
                clips.append(keyed_obj(f'0:{base+3}', [(296, [kf_id(0, f'0:{base+10+(n if n < 20 else 0)}')])]))
                clips.append(keyed_obj(f'0:{base+7}', [(296, [kf_id(0, f'0:{base+8+int(n == 20)}')])]))
            clips.append('</LinearAnimation>')
        layers.append(make_layer(props[4+i], f'0:{54+i}', states))
        poses = []
        for lift in (-1, 0, 1):
            tracks = {}
            for offset, expr in [(1, 'open'), (3, 'worried'), (4, 'sleepy')]:
                y = pivots[expr][i][1] - apertures[expr]['canvas'][1]/2
                tracks[51001+offset*100+i*50] = {14: y-6*lift, 15: math.radians((-6 if i else 6)*lift)}
            poses.append((lift, tracks))
        anim, layer = axis(props[6+i], 56+i, 54000+i*10, poses)
        clips.append(anim)
        layers.append(layer)

    # A single switch prevents layered texture filtering from changing legacy frames.
    for n, child in enumerate((50010, 50000)):
        clips.extend([f'<LinearAnimation duration="1" name="attention_{n}" id="0:{54100+n}">',
                      keyed_obj('0:50011', [(296, [kf_id(0, f'0:{child}')])]), '</LinearAnimation>'])
    neutral = ''.join(condition(p, 0, 'equal') for p in range(50, 50 + len(props)))
    transitions = [f'<StateTransition stateToId="0:54102">{neutral}</StateTransition>']
    for e in (1, 4):
        transitions.append(f'<StateTransition stateToId="0:54102">{condition(43,e,"equal")}</StateTransition>')
    for p in range(50, 50 + len(props)):
        terms = ''.join(condition(k, v, 'notEqual') for k, v in [(43,1), (43,4), (p,0)])
        transitions.append(f'<StateTransition stateToId="0:54103">{terms}</StateTransition>')
    layers.append(f"""<StateMachineLayer name="EyeSource">
        <AnyState y="-140">{''.join(transitions)}</AnyState>
        <ExitState x="320" y="-140"/><EntryState><StateTransition stateToId="0:54102"/></EntryState>
        <AnimationState x="180" animationId="0:54100" id="0:54102"/>
        <AnimationState x="360" animationId="0:54101" id="0:54103"/>
    </StateMachineLayer>""")
    ET.indent(eyes)
    return (ET.tostring(eyes, encoding='unicode'), '\n'.join(assets), '\n'.join(clips),
            '\n'.join(layers), '\n'.join(f'<ViewModelPropertyNumber name="{name}" id="0:{p}"/>'
                                       for p, name in enumerate(props, 50)),
            '\n'.join(f'<ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:{p}"/>'
                      for p in range(50, 50 + len(props))))


def build_rml(output=OUT_RML):
    rest, rest_layer = rest_switch()
    # -1 is the accepted three-quarter left view. Positive pitch looks down.
    horizontal = {a: {3491: {13: 40*(a+1)}, 410: {13: 12+5*(a+1)},
                      412: {13: 12+5*(a+1)}} for a in (-1,0,1)}
    vertical = {p: {3491: {14: 18*p, 17: 1-.13*abs(p)}, 410: {14: -20+4*p},
                    412: {14: -20+4*p}} for p in (-1,0,1)}
    bills = [bill_mesh(w,h,i==1,1000+100*i,horizontal)
             for i,(w,h) in enumerate([(130,96),(138,84),(144,108),(112,110),
                                       (148,104),(142,84),(118,86)])]
    # Center the legacy worried bill at frontal yaw; preserve its three-quarter placement.
    for angle, tracks in horizontal.items():
        tracks[346] = {13: -48 - 14*(1-abs(angle))}
    pucker_mesh = bill_mesh(118,86,False,1700,horizontal)
    # Limit the overlay to the short interval where the tip faces camera.
    pucker, pucker_layer = axis('PuckerDirection', 46, 850, [
        (a, {347: {18: left}, 348: {18: right}})
        for a, left, right in [(-.1,1,0), (0,1,.5), (.05,1,1), (.1,0,1)]])
    head = portrait_mesh(296,298,2000,horizontal,vertical,'head')
    eyes = [portrait_mesh(w,h,2200+i*200,horizontal,vertical,'eyes')
            for i,(w,h) in enumerate([(211,139),(205,110),(211,130),(219,134)])]
    straps = [portrait_mesh(316,371,3000+i*200,horizontal,vertical,'strap') for i in range(2)]
    # ==================== SKELETON GEOMETRY (720x720, GROUND Y=656) ====================
    PELVIS_X, PELVIS_Y = 356.0, 504.0
    PELVIS_LEN = 74.0
    TORSO_Y = PELVIS_Y - PELVIS_LEN  # 430.0
    TORSO_LEN = 140.0

    # AVIAN 2-BONE BIRD LEGS (Claude's 6-point biomechanical anatomy):
    # - Hip pivots raised 1/3 up INSIDE yellow belly fluff & shifted forward under center of mass (316/476, 382/482)
    # - Hidden upper thigh (72px) tucked behind belly fluff + visible orange tarsus/shin (74px) below backward-bending bird-heel (hock)!
    # - Total leg length = 146px (> 139.4px standing distance -> natural micro-bend & zero stretching!)
    # - Zero-overlap 3/4-left foot stance: far ankle (306, 615), near ankle (392, 621) at scale 0.56!
    HIP_L_X, HIP_L_Y = 316.0, 476.0
    HIP_R_X, HIP_R_Y = 382.0, 482.0
    LEG_L_X, ANKLE_L_Y = 310.0, 615.0
    LEG_R_X, ANKLE_R_Y = 398.0, 621.0
    THIGH_LEN = 72.0
    SHIN_LEN = 74.0
    KNEE_L_Y = HIP_L_Y + THIGH_LEN   # 548.0 (bird-heel/hock right at lower belly edge!)
    KNEE_R_Y = HIP_R_Y + THIGH_LEN   # 554.0

    # Exact sub-pixel bind-pose alignment for leg_left_v4.png (92x230) & leg_right_v4.png (92x232) at scale 0.6316
    # Bind bones hang straight down from HIP_X to HIP_X, HIP_Y + 146 (622 / 628) so Skin Tendons match mesh pixels cleanly!
    BIND_ANKLE_L_Y = HIP_L_Y + THIGH_LEN + SHIN_LEN  # 622.0
    BIND_ANKLE_R_Y = HIP_R_Y + THIGH_LEN + SHIN_LEN  # 628.0
    LEG_L_IMG_X = HIP_L_X + 2.84
    LEG_R_IMG_X = HIP_R_X - 2.21
    LEG_L_IMG_Y = BIND_ANKLE_L_Y - 63.79  # 558.21
    LEG_R_IMG_Y = BIND_ANKLE_R_Y - 64.42  # 563.58

    # Fluffy yellow tail right behind pear-shaped duckling bottom
    TAIL_WX, TAIL_WY, TAIL_WROT = 424.0, 496.0, -0.40
    TAIL_LX = -(TAIL_WY - PELVIS_Y)
    TAIL_LY = (TAIL_WX - PELVIS_X)
    TAIL_LROT = TAIL_WROT + math.pi / 2

    # Wings seated cleanly on fluffy duckling shoulders
    SH_R_WX, SH_R_WY = 414.0, 396.0
    EL_R_WX, EL_R_WY = 428.0, 456.0
    TP_R_WX, TP_R_WY = 422.0, 516.0
    UW_R_LEN = math.hypot(EL_R_WX - SH_R_WX, EL_R_WY - SH_R_WY)
    FW_R_LEN = math.hypot(TP_R_WX - EL_R_WX, TP_R_WY - EL_R_WY)
    UW_R_WROT = math.atan2(EL_R_WY - SH_R_WY, EL_R_WX - SH_R_WX)
    FW_R_WROT = math.atan2(TP_R_WY - EL_R_WY, TP_R_WX - EL_R_WX)
    UW_R_LX = -(SH_R_WY - TORSO_Y)
    UW_R_LY = (SH_R_WX - PELVIS_X)
    UW_R_LROT = UW_R_WROT + math.pi / 2
    FW_R_LROT = FW_R_WROT - UW_R_WROT

    SH_L_WX, SH_L_WY = 288.0, 396.0
    EL_L_WX, EL_L_WY = 274.0, 454.0
    TP_L_WX, TP_L_WY = 274.0, 512.0
    UW_L_LEN = math.hypot(EL_L_WX - SH_L_WX, EL_L_WY - SH_L_WY)
    FW_L_LEN = math.hypot(TP_L_WX - EL_L_WX, TP_L_WY - EL_L_WY)
    UW_L_WROT = math.atan2(EL_L_WY - SH_L_WY, EL_L_WX - SH_L_WX)
    FW_L_WROT = math.atan2(TP_L_WY - EL_L_WY, TP_L_WX - EL_L_WX)
    UW_L_LX = -(SH_L_WY - TORSO_Y)
    UW_L_LY = (SH_L_WX - PELVIS_X)
    UW_L_LROT = UW_L_WROT + math.pi / 2
    FW_L_LROT = FW_L_WROT - UW_L_WROT

    GRAB_LX = -(SH_R_WY - TORSO_Y)
    GRAB_LY = (SH_R_WX - PELVIS_X)
    GRAB_LROT = math.pi / 2

    wing_r_mesh = make_21v_mesh(
        "WingRMesh", "0:311", 47.88, 85.88, 422.0, 458.0, "WingRSkin",
        SH_R_WX, SH_R_WY, EL_R_WX, EL_R_WY, TP_R_WX, TP_R_WY, "0:260", "0:261"
    )
    wing_l_mesh = make_21v_mesh(
        "WingLMesh", "0:391", 47.12, 82.08, 278.0, 458.0, "WingLSkin",
        SH_L_WX, SH_L_WY, EL_L_WX, EL_L_WY, TP_L_WX, TP_L_WY, "0:270", "0:271"
    )
    # Bird-leg weight profile: hidden upper thigh (rows 0..2), smooth backward-bending bird-heel at row 3 (y=548/554), rigid orange tarsus rows 4..6!
    leg_bird_weights = [1.0, 1.0, 0.86, 0.48, 0.10, 0.0, 0.0]
    leg_r_mesh = make_21v_mesh(
        "LegRMesh", "0:361", 29.05, 73.26, LEG_R_IMG_X, LEG_R_IMG_Y, "LegRSkin",
        HIP_R_X, HIP_R_Y, HIP_R_X, KNEE_R_Y, HIP_R_X, BIND_ANKLE_R_Y, "0:250", "0:251",
        weight_table=leg_bird_weights
    )
    leg_l_mesh = make_21v_mesh(
        "LegLMesh", "0:371", 29.05, 72.63, LEG_L_IMG_X, LEG_L_IMG_Y, "LegLSkin",
        HIP_L_X, HIP_L_Y, HIP_L_X, KNEE_L_Y, HIP_L_X, BIND_ANKLE_L_Y, "0:240", "0:241",
        weight_table=leg_bird_weights
    )

    # ==================== ANIMATION TIMELINES ====================
    # NOTE: PelvisBone (0:230) is a <RootBone>, whose x/y propertyKeys are 90 and 91 (NOT Node 13/14)!
    anim_idle = "\n".join([
        '        <LinearAnimation fps="24" duration="48" loopValue="loop" name="idle_talk" id="0:500">',
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(24, 356), kf_double(48, 356)]),
            ("91", [kf_double(0, 504), kf_double(24, 508), kf_double(48, 504)]),
            ("15", [kf_double(0, -1.5708), kf_double(24, -1.556), kf_double(48, -1.5708)]),
        ]),
        keyed_obj("0:231", [("15", [kf_double(0, 0.0), kf_double(24, 0.02), kf_double(48, 0.0)])]),
        keyed_obj("0:232", [("15", [kf_double(0, 0.0), kf_double(16, -0.04), kf_double(34, 0.03), kf_double(48, 0.0)])]),
        keyed_obj("0:235", [("15", [kf_double(0, TAIL_LROT), kf_double(12, TAIL_LROT + 0.16), kf_double(24, TAIL_LROT - 0.10), kf_double(36, TAIL_LROT + 0.14), kf_double(48, TAIL_LROT)])]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        keyed_obj("0:220", [("13", [kf_double(0, LEG_L_X)]), ("14", [kf_double(0, ANKLE_L_Y)])]),
        keyed_obj("0:221", [("13", [kf_double(0, LEG_R_X)]), ("14", [kf_double(0, ANKLE_R_Y)])]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 274), kf_double(24, 268), kf_double(48, 274)]),
            ("14", [kf_double(0, 512), kf_double(24, 516), kf_double(48, 512)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 418), kf_double(24, 424), kf_double(48, 418)]),
            ("14", [kf_double(0, 514), kf_double(24, 518), kf_double(48, 514)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0)])]),
        keyed_obj("0:373", [("15", [kf_double(0, 0)]), ("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:363", [("15", [kf_double(0, 0)]), ("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)])]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:315", [("296",[kf_id(0,"0:316")])]),
        keyed_obj("0:394", [("15",[kf_double(0,0)])]),
        keyed_obj("0:396", [("15",[kf_double(0,0)])]),
        keyed_obj("0:399", [("16", [kf_double(0, 1.0)]), ("17", [kf_double(0, 1.0)]), ("18", [kf_double(0, 1.0)])]),
        '        </LinearAnimation>',
    ])

    # Three short steps/s. Keep the plant linear even when sampled at 30/60 fps.
    # One frame of double support lets weight settle before the trailing heel rises.
    def cycle(sample, offset=0, phases=range(0, 16, 2)):
        frames = {0, 16} | {(phase-offset) % 16 for phase in phases}
        return [f'<KeyFrameDouble frame="{f}" interpolationType="linear" '
                f'value="{sample((f+offset) % 16):.6f}"/>' for f in sorted(frames)]

    def leg_walk(offset, target, visual, x, floor):
        # Roll off the toes, fold the hock, then open the web ahead of touchdown.
        swing_x = {10: 24, 12: 10, 13: -4, 15: -23}
        lift = {10: 10, 12: 28, 13: 24, 15: 6}
        pitch = {11: -.30, 12: -.32, 14: .045}
        return [
            keyed_obj(f"0:{target}", [
                ("13", cycle(lambda f: x + ((f-4.5)*112/24 if f <= 9 else swing_x[f]), offset, (0, 9, *swing_x))),
                ("14", cycle(lambda f: floor if f <= 9 else floor-lift[f], offset, (0, 9, *lift))),
            ]),
            keyed_obj(f"0:{visual}", [
                ("15", cycle(lambda f: 0 if f <= 9 else pitch[f], offset, (0, 9, *pitch))),
                ("16", [kf_double(0, 1)]), ("17", [kf_double(0, 1)]),
            ]),
            keyed_obj(f"0:{visual+1}", [("172", [kf_double(0, 0)])]),
            keyed_obj(f"0:{visual+3}", [("296", [kf_id(0, f"0:{visual+4}")])]),
        ]

    # Weight moves over the supporting leg. Let the head counter-roll and the
    # tail follow a beat later. Keep the wings close to the satchel.
    def sway(f):
        return -math.sin((f-.5)*math.pi/8)

    def rise(f):
        return math.cos((f-1)*math.pi/4)

    anim_walk = "\n".join([
        '        <LinearAnimation fps="24" duration="16" loopValue="loop" name="waddle_walk" id="0:501">',
        keyed_obj("0:230", [
            ("90", cycle(lambda f: PELVIS_X + 10*sway(f))),
            ("91", cycle(lambda f: 508 + 3.5*rise(f))),
            ("15", cycle(lambda f: -math.pi/2 + .043*sway(f))),
        ]),
        keyed_obj("0:231", [("15", cycle(lambda f: -.022 - .014*sway(f)))]),
        keyed_obj("0:232", [("15", cycle(lambda f: .018 - .038*sway(f-1) + .009*rise(f-1)))]),
        keyed_obj("0:235", [("15", cycle(lambda f: TAIL_LROT + .09*sway(f-1) + .045*rise(f-1)))]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        *leg_walk(0, 220, 373, LEG_L_X - 6, ANKLE_L_Y),
        *leg_walk(8, 221, 363, LEG_R_X + 5, ANKLE_R_Y),
        keyed_obj("0:222", [
            ("13", cycle(lambda f: 270 + 9*sway(f) + 10*math.cos(f*math.pi/8))),
            ("14", cycle(lambda f: 512 + 4*rise(f) - 4*sway(f))),
        ]),
        keyed_obj("0:223", [
            ("13", cycle(lambda f: 417 + 9*sway(f) - 12*math.cos(f*math.pi/8))),
            ("14", cycle(lambda f: 514 + 4*rise(f) + 4*sway(f))),
        ]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:315", [("296",[kf_id(0,"0:316")])]),
        keyed_obj("0:394", [("15",[kf_double(0,0)])]),
        keyed_obj("0:396", [("15",[kf_double(0,0)])]),
        keyed_obj("0:399", [
            ("16", cycle(lambda f: 1 + .025*rise(f))),
            ("17", [kf_double(0, 1)]), ("18", [kf_double(0, 1)]),
        ]),
        '        </LinearAnimation>',
    ])

    anim_hop = "\n".join([
        '        <LinearAnimation fps="24" duration="32" loopValue="loop" name="bouncy_hop" id="0:502">',
        # 32-frame Avian Long-Jump Hop (Hidden Thigh + Backward Bird-Heel + Held Airborne Tuck + Pre-Landing Extension):
        # f0: Neutral standing
        # f6..f8: CROUCH — Pelvis drops +46px (Y=550), hidden thigh rotates & bird-heel folds BACKWARD toward tail, feet stay FLAT planted, arms FORWARD!
        # f11: STRAIGHT-LEG TIPTOE PUSH-OFF — legs extend straight (dist~144px), body lifts above neutral (Y=488), up on bent toes!
        # f14..f17: AIRBORNE TUCK — whole body high in air (Y=426), legs FOLD UP UNDER BELLY with feet TRAILING BACK (+42px), arms FORWARD & HIGHER!
        # f19: PRE-LANDING EXTENSION — legs reach forward-down toward floor BEFORE touchdown!
        # f21: TOE-FIRST CONTACT under center of mass (Y=488, bent toes on floor)
        # f22..f25: FLAT SLAP + BACKWARD-HEEL ABSORPTION SQUAT (Y=546, feet flat, knees/heels fold backward)
        # f32: Neutral recovery
        keyed_obj("0:230", [
            ("90", [kf_double(0, 356), kf_double(6, 368), kf_double(8, 368), kf_double(11, 346), kf_double(15, 336), kf_double(17, 336), kf_double(19, 342), kf_double(21, 348), kf_double(24, 364), kf_double(32, 356)]),
            ("91", [kf_double(0, 504), kf_double(6, 548), kf_double(8, 550), kf_double(11, 488), kf_double(15, 426), kf_double(17, 428), kf_double(19, 464), kf_double(21, 488), kf_double(24, 546), kf_double(32, 504)]),
            ("15", [kf_double(0, -1.5708), kf_double(6, -1.72), kf_double(8, -1.73), kf_double(11, -1.67), kf_double(15, -1.62), kf_double(17, -1.62), kf_double(19, -1.60), kf_double(21, -1.60), kf_double(24, -1.71), kf_double(32, -1.5708)]),
        ]),
        keyed_obj("0:231", [
            ("15", [kf_double(0, 0.0), kf_double(6, -0.09), kf_double(8, -0.10), kf_double(11, -0.05), kf_double(15, -0.02), kf_double(17, -0.02), kf_double(21, -0.02), kf_double(24, -0.09), kf_double(32, 0.0)]),
        ]),
        keyed_obj("0:232", [
            ("15", [kf_double(0, 0.0), kf_double(6, 0.22), kf_double(8, 0.23), kf_double(11, 0.14), kf_double(15, 0.08), kf_double(17, 0.08), kf_double(21, 0.06), kf_double(24, 0.20), kf_double(32, 0.0)]),
        ]),
        keyed_obj("0:235", [
            ("15", [kf_double(0, TAIL_LROT), kf_double(6, TAIL_LROT - 0.22), kf_double(8, TAIL_LROT - 0.24), kf_double(11, TAIL_LROT + 0.14), kf_double(15, TAIL_LROT + 0.34), kf_double(17, TAIL_LROT + 0.32), kf_double(21, TAIL_LROT + 0.12), kf_double(24, TAIL_LROT - 0.24), kf_double(32, TAIL_LROT)]),
        ]),
        keyed_obj("0:265", [("15", [kf_double(0, GRAB_LROT)])]),
        # FEET: Planted FLAT (f0..f9) -> Tiptoe push-off (f11) -> FOLDED HIGH & TRAILING BACK IN AIR (f14..f17!)
        #       -> Pre-landing forward-down extension (f19) -> Tiptoe contact under CoM (f21) -> Flat slap & absorb (f22..f32)!
        keyed_obj("0:220", [
            ("13", [kf_double(0, LEG_L_X), kf_double(9, LEG_L_X), kf_double(11, 318), kf_double(14, 344), kf_double(17, 346), kf_double(19, 308), kf_double(21, LEG_L_X), kf_double(22, LEG_L_X), kf_double(32, LEG_L_X)]),
            ("14", [kf_double(0, ANKLE_L_Y), kf_double(9, ANKLE_L_Y), kf_double(11, ANKLE_L_Y - 10), kf_double(14, 496), kf_double(17, 500), kf_double(19, 576), kf_double(21, ANKLE_L_Y - 9), kf_double(22, ANKLE_L_Y), kf_double(32, ANKLE_L_Y)]),
        ]),
        keyed_obj("0:221", [
            ("13", [kf_double(0, LEG_R_X), kf_double(9, LEG_R_X), kf_double(11, 408), kf_double(14, 420), kf_double(17, 422), kf_double(19, 396), kf_double(21, LEG_R_X), kf_double(22, LEG_R_X), kf_double(32, LEG_R_X)]),
            ("14", [kf_double(0, ANKLE_R_Y), kf_double(9, ANKLE_R_Y), kf_double(11, ANKLE_R_Y - 10), kf_double(14, 502), kf_double(17, 506), kf_double(19, 582), kf_double(21, ANKLE_R_Y - 9), kf_double(22, ANKLE_R_Y), kf_double(32, ANKLE_R_Y)]),
        ]),
        keyed_obj("0:376", [("296", [kf_id(0, "0:377"), kf_id(10, "0:379"), kf_id(12, "0:378"), kf_id(20, "0:379"), kf_id(22, "0:377")])]),
        keyed_obj("0:366", [("296", [kf_id(0, "0:367"), kf_id(10, "0:369"), kf_id(12, "0:368"), kf_id(20, "0:369"), kf_id(22, "0:367")])]),
        keyed_obj("0:374", [("172", [kf_double(0, 0.0), kf_double(11, 0.0), kf_double(14, 0.85), kf_double(18, 0.85), kf_double(20, 0.0), kf_double(32, 0.0)])]),
        keyed_obj("0:364", [("172", [kf_double(0, 0.0), kf_double(11, 0.0), kf_double(14, 0.85), kf_double(18, 0.85), kf_double(20, 0.0), kf_double(32, 0.0)])]),
        keyed_obj("0:373", [("15", [kf_double(0, 0)]),
            ("16", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 1.05), kf_double(22, 1.10), kf_double(24, 1.05), kf_double(28, 1.0), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 0.95), kf_double(22, 0.89), kf_double(24, 0.95), kf_double(28, 1.0), kf_double(32, 1.0)]),
        ]),
        keyed_obj("0:363", [("15", [kf_double(0, 0)]),
            ("16", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 1.05), kf_double(22, 1.10), kf_double(24, 1.05), kf_double(28, 1.0), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(20, 1.0), kf_double(21, 0.95), kf_double(22, 0.89), kf_double(24, 0.95), kf_double(28, 1.0), kf_double(32, 1.0)]),
        ]),
        keyed_obj("0:222", [
            ("13", [kf_double(0, 274), kf_double(6, 214), kf_double(8, 212), kf_double(11, 188), kf_double(15, 166), kf_double(17, 166), kf_double(21, 202), kf_double(24, 224), kf_double(32, 274)]),
            ("14", [kf_double(0, 512), kf_double(6, 490), kf_double(8, 492), kf_double(11, 412), kf_double(15, 304), kf_double(17, 306), kf_double(21, 424), kf_double(24, 496), kf_double(32, 512)]),
        ]),
        keyed_obj("0:223", [
            ("13", [kf_double(0, 418), kf_double(6, 334), kf_double(8, 332), kf_double(11, 302), kf_double(15, 280), kf_double(17, 280), kf_double(21, 316), kf_double(24, 344), kf_double(32, 418)]),
            ("14", [kf_double(0, 514), kf_double(6, 492), kf_double(8, 494), kf_double(11, 412), kf_double(15, 306), kf_double(17, 308), kf_double(21, 426), kf_double(24, 498), kf_double(32, 514)]),
        ]),
        keyed_obj("0:309", [("296", [kf_id(0, "0:310")])]),
        keyed_obj("0:389", [("296", [kf_id(0, "0:390")])]),
        keyed_obj("0:315", [("296",[kf_id(0,"0:316")])]),
        keyed_obj("0:394", [("15",[kf_double(0,0)])]),
        keyed_obj("0:396", [("15",[kf_double(0,0)])]),
        keyed_obj("0:399", [
            ("16", [kf_double(0, 1.0), kf_double(6, 1.18), kf_double(8, 1.18), kf_double(11, 0.90), kf_double(15, 0.56), kf_double(17, 0.56), kf_double(21, 0.94), kf_double(23, 1.28), kf_double(25, 1.20), kf_double(32, 1.0)]),
            ("17", [kf_double(0, 1.0), kf_double(6, 1.10), kf_double(8, 1.10), kf_double(11, 0.90), kf_double(15, 0.56), kf_double(17, 0.56), kf_double(21, 0.94), kf_double(23, 1.18), kf_double(25, 1.12), kf_double(32, 1.0)]),
            ("18", [kf_double(0, 1.0), kf_double(6, 1.0), kf_double(8, 1.0), kf_double(11, 0.84), kf_double(15, 0.34), kf_double(17, 0.34), kf_double(21, 0.90), kf_double(23, 1.0), kf_double(25, 1.0), kf_double(32, 1.0)]),
        ]),
        '        </LinearAnimation>',
    ])

    # All actions share the idle skeleton tracks. A single Solo selects either
    # the normal wing or the grip, preventing opacity crossfades between them.
    def action(animation_id, name, frames, poses, near=310, far=390, block=((0,316),), loop=False):
        mode = "loop" if loop else "oneShot"
        tracks = [
            f'        <LinearAnimation fps="24" duration="{frames}" loopValue="{mode}" name="{name}" id="0:{animation_id}">'
        ]
        for target, defaults in [
            (230, {90:356, 91:504, 15:-1.5708}), (231,{15:0}), (232,{15:0}),
            (235,{15:TAIL_LROT}), (265,{15:GRAB_LROT}),
            (220,{13:LEG_L_X, 14:ANKLE_L_Y}), (221,{13:LEG_R_X,14:ANKLE_R_Y}),
            (222,{13:274,14:512}), (223,{13:418,14:514}),
            (374,{172:0}), (364,{172:0}), (373,{15:0,16:1,17:1}), (363,{15:0,16:1,17:1}),
            (399,{16:1,17:1,18:1}), (394,{15:0}), (396,{15:0})
        ]:
            tracks.append(keyed_obj(f"0:{target}", [
                (str(prop), [kf_double(t,v) for t,v in poses.get((target,prop), [(0,value)])])
                for prop,value in defaults.items()
            ]))
        for target, keys in [(376,[(0,377)]),(366,[(0,367)]),(309,[(0,near)]),
                             (389,[(0,far)]),(315,block)]:
            tracks.append(keyed_obj(f"0:{target}",[("296",[kf_id(t,f"0:{v}") for t,v in keys])]))
        return "\n".join(tracks+['        </LinearAnimation>'])

    # A slow, shallow rise keeps the planted foot targets fixed. Wing
    # targets follow the pelvis vertically, and the tail has no rotation.
    def calm_rise(frame):
        return 0.8 * (1 - math.cos(math.tau * frame / 132))

    calm_pose = {
        (target, key): [(f, y + calm_rise(f)) for f in range(0, 133, 4)]
        for target, key, y in ((230, 91, 504), (222, 14, 512), (223, 14, 514))
    }
    calm_pose[231, 15] = [(f, .001 * math.sin(math.tau*f/132)) for f in range(0, 133, 4)]
    calm_idle = action(70000, "calm_idle", 132, calm_pose, loop=True)
    tail_wag = action(70001, "tail_wag", 48, {
        (235, 15): [(f, TAIL_LROT + delta)
                    for f, delta in [(0, 0), (12, .16), (24, -.10), (36, .14), (48, 0)]],
    })

    # Lean left over the support. Hold the contact pose across the ownership cut.
    grab = {
        (230,90):[(0,356),(10,292),(24,356)],
        (230,91):[(0,504),(10,550),(24,504)],
        (230,15):[(0,-1.5708),(10,-1.82),(24,-1.54)],
        (231,15):[(0,0),(10,-0.22),(24,0.03)],
        (232,15):[(0,0),(10,0.18),(24,-0.05)],
        (235,15):[(0,TAIL_LROT),(10,TAIL_LROT+0.25),(24,TAIL_LROT)],
        (265,15):[(0,GRAB_LROT-0.12),(10,GRAB_LROT+0.15),(24,GRAB_LROT+0.20)],
        (222,13):[(0,274),(10,244),(24,232)],
        (222,14):[(0,512),(10,490),(24,428)]
    }
    for key, (start, contact, end) in grab.items():
        grab[key] = [start, (8,contact[1]), (12,contact[1]), end]
    anim_grab = action(503,"grab_block",24,grab,near=314,block=[(0,316),(10,306)])
    reverse = {k:[(24-t,v) for t,v in reversed(keys)] for k,keys in grab.items()}
    release = action(505,"release_block",24,reverse,near=314,block=[(0,306),(14,316)])

    # Leave both flat feet and the full shadow planted throughout the flutter.
    anim_fly = action(504,"flap_fly",16,{
        (230,91):[(0,516),(8,503),(16,516)],
        (231,15):[(0,-0.05),(8,0.03),(16,-0.05)],
        (232,15):[(0,0.06),(8,-0.04),(16,0.06)],
        (235,15):[(0,TAIL_LROT+0.30),(8,TAIL_LROT),(16,TAIL_LROT+0.30)],
        (222,13):[(0,210),(8,224),(16,210)], (222,14):[(0,350),(8,466),(16,350)],
        (223,13):[(0,500),(8,486),(16,500)], (223,14):[(0,350),(8,466),(16,350)]
    },near=312,far=392,loop=True)
    dabble = action(506,"dabble",36,{
        (230,91):[(0,504),(12,556),(25,554),(36,504)],
        (230,15):[(0,-1.57),(12,-1.88),(25,-1.88),(36,-1.57)],
        (231,15):[(0,0),(12,-0.43),(25,-0.43),(36,0)],
        (232,15):[(0,0),(12,-0.26),(18,-0.15),(25,-0.28),(36,0)],
        (235,15):[(0,TAIL_LROT),(12,TAIL_LROT-0.30),(25,TAIL_LROT-0.18),(36,TAIL_LROT)]
    })
    wave = action(507,"wave",24,{(394,15):[(0,-0.36),(6,0.31),(12,-0.36),(18,0.31),(24,-0.36)]},far=394,loop=True)
    point = action(508,"point",12,{(396,15):[(0,-0.4),(8,0.09),(12,0)]},far=396)
    giggle = action(509,"giggle",12,{
        (230,91):[(0,504),(6,512),(12,504)],
        (232,15):[(0,0),(6,0.08),(12,0)],
        (235,15):[(0,TAIL_LROT),(6,TAIL_LROT+0.16),(12,TAIL_LROT)]
    },loop=True)

    def solo_anim(anim_id, name, solo_id, target_id, front=None):
        return "\n".join([
            f'        <LinearAnimation duration="1" name="{name}" id="{anim_id}">',
            keyed_obj(solo_id, [("296", [kf_id(0, target_id)])]),
            *([keyed_obj("0:40700", [(296, [kf_id(0, front)])])] if front else []),
            keyed_obj("0:3490", [(18, [kf_double(0, int(target_id == "0:347"), False)])]),
            '        </LinearAnimation>',
        ])

    # The original quads and the turn meshes share one blink schedule.
    def emotion_clip(index, name, frames):
        timing = 'fps="24" duration="6" loopValue="oneShot"' if index == 4 else 'duration="1"'
        lines = [f'<LinearAnimation {timing} name="{name}" id="0:{510+index}">']
        for solo in ((330, 930) if index in (1, 4) else (330, 930, 50000)):
            keys = [kf_id(t, f'0:{solo+offset}') for t, offset in frames]
            lines.append(keyed_obj(f'0:{solo}', [(296, keys)]))
        return "\n".join(lines + ['</LinearAnimation>'])

    anims_emo = "\n".join([
        emotion_clip(4, "blink", [(0,1),(1,4),(2,2),(4,4),(5,1)]),
        emotion_clip(0, "emo_open", [(0,1)]),
        emotion_clip(1, "emo_giggle", [(0,2)]),
        emotion_clip(2, "emo_worried", [(0,3)]),
        emotion_clip(3, "emo_sleepy", [(0,4)]),
    ])
    anims_beak = "\n".join([
        solo_anim("0:520", "beak_quack", "0:340", "0:341"),
        solo_anim("0:521", "beak_smile", "0:340", "0:342"),
        solo_anim("0:522", "beak_ah", "0:340", "0:343"),
        solo_anim("0:523", "beak_oh", "0:340", "0:344"),
        solo_anim("0:524", "beak_grin", "0:340", "0:345"),
        solo_anim("0:525", "beak_worried", "0:340", "0:346"),
        solo_anim("0:526", "beak_blow", "0:340", "0:347"),
    ])

    # beakPhoneme 0..6 retains every legacy gesture. The next 85 states
    # select one complete registered drawing, without mixing the two outlines.
    speech_assets, speech_images, speech_states, front_images = [], [], [], []
    # One discrete drawing at a time. The two views share the same jaw slot.
    for angle, tracks in horizontal.items():
        tracks[40700] = {13: -17*(1-abs(angle))}
    for rounding, limit in [(0, 36), (50, 23), (100, 23)]:
        for jaw in range(limit + 1):
            n = 7 + len(speech_states)
            name = f"jaw{jaw:02d}_r{rounding:03d}"
            asset, image = f"0:{40000+n}", f"0:{40100+n}"
            clip, state = f"0:{40200+n}", f"0:{40300+n}"
            # At frontal yaw the shared legacy projection overshoots the
            # eye midpoint by 17 px for the painted speech canvas. Translate
            # each whole drawing identically, retaining its three-quarter rest.
            for angle, tracks in horizontal.items():
                tracks[40100+n] = {13: -35.423 - 17*(1-abs(angle))}
            speech_assets.append(
                f'    <ImageAsset file="assets/speech_{name}.png" name="{name}" id="{asset}"/>')
            speech_images.append(
                f'                <Image x="-35.423" y="14.808" scaleX="0.75819" scaleY="0.75819" '
                f'rotation="0" assetId="{asset}" name="{name}" id="{image}"/>')
            front = f"0:{40600+n}"
            speech_assets.append(
                f'    <ImageAsset file="assets/front_{name}.png" name="front_{name}" id="0:{40500+n}"/>')
            front_images.append(
                f'                <Image x="-35.423" y="16" scaleX="0.75819" scaleY="0.80" '
                f'rotation="0" assetId="0:{40500+n}" name="front_{name}" id="{front}"/>')
            anims_beak += "\n" + solo_anim(clip, name, "0:340", image, front)
            speech_states.append((n, state, clip))
    speech_assets = "\n".join(speech_assets)
    speech_images = "\n".join(speech_images)
    front_images = "\n".join(front_images)
    cutoff = 0.44
    for i, target in enumerate((340, 40700)):
        anims_beak += f"""
        <LinearAnimation duration="1" name="billView_{i}" id="0:{40702+i}">
{keyed_obj('0:40701', [(296, [kf_id(0, f'0:{target}')])])}
        </LinearAnimation>"""
    bill_layer = f"""<StateMachineLayer name="BillView">
        <AnyState y="-140">
            <StateTransition stateToId="0:40704">{condition(44,7,'lessThan')}</StateTransition>
            <StateTransition stateToId="0:40704">{condition(46,-cutoff,'lessThan')}</StateTransition>
            <StateTransition stateToId="0:40704">{condition(46,cutoff,'greaterThan')}</StateTransition>
            <StateTransition stateToId="0:40705">
                {condition(44,7,'greaterThanOrEqual')}
                {condition(46,-cutoff,'greaterThanOrEqual')}
                {condition(46,cutoff,'lessThanOrEqual')}
            </StateTransition>
        </AnyState>
        <ExitState x="320" y="-140"/><EntryState><StateTransition stateToId="0:40704"/></EntryState>
        <AnimationState x="180" animationId="0:40702" id="0:40704"/>
        <AnimationState x="360" animationId="0:40703" id="0:40705"/>
    </StateMachineLayer>"""

    # Outfit timelines toggling BandanaFront/Back (0:410 / 0:412) & SatchelFront/Back (0:411 / 0:413) opacities!
    def outfit_anim(anim_id, name, band_op, sat_op):
        return "\n".join([
            f'        <LinearAnimation duration="1" name="{name}" id="{anim_id}">',
            keyed_obj("0:410", [("18", [kf_double(0, band_op, cubic=False)])]),
            keyed_obj("0:412", [("18", [kf_double(0, band_op, cubic=False)])]),
            keyed_obj("0:411", [("18", [kf_double(0, sat_op, cubic=False)])]),
            keyed_obj("0:911", [("18", [kf_double(0, sat_op, cubic=False)])]),
            keyed_obj("0:413", [("18", [kf_double(0, sat_op, cubic=False)])]),
            keyed_obj("0:913", [("18", [kf_double(0, sat_op, cubic=False)])]),
            '        </LinearAnimation>',
        ])

    anims_outfit = "\n".join([
        outfit_anim("0:530", "outfit_both",    1.0, 1.0),  # #3 Red Bandana + #10 Explorer Satchel
        outfit_anim("0:531", "outfit_bandana", 1.0, 0.0),  # #3 Red Bandana Only
        outfit_anim("0:532", "outfit_satchel", 0.0, 1.0),  # #10 Explorer Satchel Only
    ])

    lean_clips, lean_layer = axis('bodyLean', 70, 65010, [
        (v, {65000: {'15': -0.12*v}}) for v in (-1, 0, 1)
    ])

    breath_clips, breath_layer = axis('breath', 81, 70010, [
        (v, {70009: {'90': 2*v}}) for v in (0, 1)
    ])

    def make_sm_layer(layer_name, vm_prop_id, states, trans_dur=0, extra_conditions=None):
        lines = [
            f'            <StateMachineLayer name="{layer_name}">',
            '                <AnyState x="160" y="-140">',
        ]
        for val, st_id, _ in states:
            dur_attr = f' duration="{trans_dur}"' if trans_dur > 0 else ''
            lines.append(
                f'                    <StateTransition stateToId="{st_id}"{dur_attr}>'
                f'<TransitionViewModelCondition opValue="equal">'
                f'<TransitionPropertyViewModelComparator><BindablePropertyNumber>'
                f'<DataBindContext sourcePathIds="0:40-{vm_prop_id}" propertyKey="636"/>'
                f'</BindablePropertyNumber></TransitionPropertyViewModelComparator>'
                f'<TransitionValueNumberComparator value="{val}"/>'
                f'</TransitionViewModelCondition>'
                f'{(extra_conditions or {}).get(st_id, "")}</StateTransition>'
            )
        lines.append('                </AnyState>')
        lines.append(f'                <ExitState x="{180 * (len(states) + 1)}" y="-140"/>')
        lines.append(f'                <EntryState x="0" y="0"><StateTransition stateToId="{states[0][1]}"/></EntryState>')
        for idx, (_, st_id, anim_id) in enumerate(states):
            lines.append(f'                <AnimationState x="{160 + idx * 160}" y="0" animationId="{anim_id}" id="{st_id}"/>')
        lines.append('            </StateMachineLayer>')
        return "\n".join(lines)

    sm_loco = make_sm_layer("LocomotionLayer", "0:42", [
        (0, "0:710", "0:500"),
        (1, "0:711", "0:501"),
        (2, "0:712", "0:502"),
        (3, "0:713", "0:503"),
        *[(n, f"0:{710+n}", f"0:{500+n}") for n in range(4,10)],
        (0, "0:70002", "0:70000"),
        (0, "0:70003", "0:70001"),
    ], trans_dur=100, extra_conditions={
        "0:710": condition(80, 0, "equal"),
        "0:70002": condition(80, 1, "equal") + condition(82, 0, "equal"),
        "0:70003": condition(80, 1, "equal") + condition(82, 1, "equal"),
    })
    sm_emo = make_sm_layer("EmotionLayer", "0:43", [
        (0, "0:720", "0:510"),
        (1, "0:721", "0:511"),
        (2, "0:722", "0:512"),
        (3, "0:723", "0:513"),
        (4, "0:724", "0:514"),
    ])
    sm_beak = make_sm_layer("BeakLipSyncLayer", "0:44", [
        (0, "0:730", "0:520"),
        (1, "0:731", "0:521"),
        (2, "0:732", "0:522"),
        (3, "0:733", "0:523"),
        (4, "0:734", "0:524"),
        (5, "0:735", "0:525"),
        (6, "0:736", "0:526"),
        *speech_states,
    ])
    # Reorder the existing soft wing for an opted-in chin reach. Keeping
    # the default behind the bandana preserves the approved rest and outfits.
    wing_front_clips = "\n".join(
        f'<LinearAnimation duration="1" name="wingFrontR_{active}" id="0:{95003+active}">'
        + keyed_obj('0:95000', [(121, [kf_id(0, f'0:{95002-active}')])])
        + '</LinearAnimation>'
        for active in (0, 1))
    wing_front_layer = make_sm_layer("wingFrontR", "0:92", [
        (0, "0:95005", "0:95003"), (1, "0:95006", "0:95004")
    ])
    sm_outfit = make_sm_layer("OutfitLayer", "0:45", [
        (0, "0:740", "0:530"),
        (1, "0:741", "0:531"),
        (2, "0:742", "0:532"),
    ])

    (eye_nodes, eye_assets, eye_clips, eye_layers, eye_props, eye_defaults) = attention(
        horizontal, vertical, make_sm_layer, output.parent)
    yaw, yaw_layer = axis('headYaw', 46, 800, horizontal.items())
    tilt, tilt_layer = axis('headTilt', 47, 810, vertical.items())
    rml = f'''<Rive version="1" kind="fragment">
    <!-- ==================== BABY DUCK v3.0 ASSETS (BANDANA #3 + SATCHEL #10) ==================== -->
    <ImageAsset file="assets/torso_naked_34.png" name="torso_naked_34" id="0:100"/>
    <ImageAsset file="assets/bandana_front.png" name="bandana_front" id="0:160"/>
    <ImageAsset file="assets/bandana_back.png" name="bandana_back" id="0:161"/>
    <ImageAsset file="assets/satchel_front.png" name="satchel_front" id="0:162"/>
    <ImageAsset file="assets/satchel_back.png" name="satchel_back" id="0:163"/>
    <ImageAsset file="assets/duck_tail.png" name="duck_tail" id="0:101"/>
    <ImageAsset file="assets/wing_wave.png" name="wing_wave" id="0:154"/>
    <ImageAsset file="assets/wing_point.png" name="wing_point" id="0:155"/>
    <ImageAsset file="assets/wing_left.png" name="wing_left" id="0:102"/>
    <ImageAsset file="assets/wing_right.png" name="wing_right" id="0:103"/>
    <ImageAsset file="assets/wing_arm_grip.png" name="wing_arm_grip" id="0:151"/>
    <ImageAsset file="assets/wing_arm_grip_thumb_front.png" name="wing_arm_grip_thumb_front" id="0:152"/>
    <ImageAsset file="assets/prop_blue_triangle.png" name="prop_blue_triangle" id="0:153"/>
    <ImageAsset file="assets/fly_wing_left.png" name="fly_wing_left" id="0:104"/>
    <ImageAsset file="assets/fly_wing_right.png" name="fly_wing_right" id="0:105"/>
    <ImageAsset file="assets/leg_left_v4.png" name="leg_left_v4" id="0:106"/>
    <ImageAsset file="assets/leg_right_v4.png" name="leg_right_v4" id="0:107"/>
    <ImageAsset file="assets/foot_flat_v4.png" name="foot_flat_v4" id="0:108"/>
    <ImageAsset file="assets/foot_flat_v4.png" name="foot_flat_near_v4" id="0:109"/>
    <ImageAsset file="assets/foot_lifted_v4.png" name="foot_lifted_v4" id="0:110"/>
    <ImageAsset file="assets/foot_tiptoe_v4.png" name="foot_tiptoe_v4" id="0:112"/>
    <ImageAsset file="assets/head_blank_34.png" name="head_blank_34" id="0:111"/>

    <ImageAsset file="assets/eyes_open.png" name="eyes_open" id="0:115"/>
    <ImageAsset file="assets/eyes_giggle.png" name="eyes_giggle" id="0:116"/>
    <ImageAsset file="assets/eyes_worried.png" name="eyes_worried" id="0:117"/>
    <ImageAsset file="assets/eyes_sleepy.png" name="eyes_sleepy" id="0:118"/>

    <ImageAsset file="assets/beak_quack_small.png" name="beak_quack_small" id="0:120"/>
    <ImageAsset file="assets/beak_smile_34.png" name="beak_smile_34" id="0:121"/>
    <ImageAsset file="assets/beak_ah.png" name="beak_ah" id="0:122"/>
    <ImageAsset file="assets/beak_oh.png" name="beak_oh" id="0:123"/>
    <ImageAsset file="assets/beak_grin.png" name="beak_grin" id="0:124"/>
    <ImageAsset file="assets/beak_worried.png" name="beak_worried" id="0:125"/>
    <ImageAsset file="assets/beak_blow.png" name="beak_blow" id="0:126"/>

{speech_assets}
{eye_assets}
    <ViewModel defaultInstanceId="0:41" name="DuckRigVM" id="0:40">
        <ViewModelPropertyNumber name="locomotionState" id="0:42"/>
        <ViewModelPropertyNumber name="emotionState" id="0:43"/>
        <ViewModelPropertyNumber name="beakPhoneme" id="0:44"/>
        <ViewModelPropertyNumber name="outfitId" id="0:45"/>

        <ViewModelPropertyNumber name="headYaw" id="0:46"/>
        <ViewModelPropertyNumber name="headTilt" id="0:47"/>
{eye_props}
        <ViewModelPropertyNumber name="bodyLean" id="0:70"/>
        <ViewModelPropertyNumber name="calmIdle" id="0:80"/>
        <ViewModelPropertyNumber name="breath" id="0:81"/>
        <ViewModelPropertyNumber name="tailWag" id="0:82"/>
        <ViewModelPropertyNumber name="wingFrontR" id="0:92"/>
        <ViewModelInstance exports="true" name="Default" id="0:41">
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:42"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:43"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:44"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:45"/>
            <ViewModelInstanceNumber propertyValue="-1" viewModelPropertyId="0:46"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:47"/>
{eye_defaults}
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:70"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:80"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:81"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:82"/>
            <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:92"/>
        </ViewModelInstance>
    </ViewModel>

    <Artboard defaultStateMachineId="0:700" viewModelId="0:40" viewModelInstanceId="0:41" styleId="0:5" width="720" height="720" name="DuckRig" id="0:2">
        <LayoutComponentStyle name="Artboard Style" id="0:5"/>
        <!-- 1. SKELETON -->
        <Node x="0" y="0" name="RigRoot" id="0:210">
            <Node x="{LEG_L_X:.1f}" y="{ANKLE_L_Y:.1f}" name="FootTargetL" id="0:220"/>
            <Node x="{LEG_R_X:.1f}" y="{ANKLE_R_Y:.1f}" name="FootTargetR" id="0:221"/>
            <Node x="{TP_L_WX:.1f}" y="{TP_L_WY:.1f}" name="WingTargetL" id="0:222"/>
            <Node x="{TP_R_WX:.1f}" y="{TP_R_WY:.1f}" name="WingTargetR" id="0:223"/>

            <RootBone x="{PELVIS_X:.1f}" y="{PELVIS_Y:.1f}" length="{PELVIS_LEN:.1f}" rotation="-1.5707963" name="PelvisBone" id="0:230">
                <RootBone x="{-(HIP_L_Y - PELVIS_Y):.2f}" y="{(HIP_L_X - PELVIS_X):.2f}" length="{THIGH_LEN:.1f}" rotation="3.1415927" name="ThighLBone" id="0:240">
                    <Bone length="{SHIN_LEN:.1f}" rotation="0" name="ShinLBone" id="0:241">
                        <IKConstraint targetId="0:220" parentBoneCount="1" invertDirection="true" name="LegLIK" id="0:242"/>
                        <Node x="{SHIN_LEN:.1f}" y="0" rotation="-1.5707963" name="AnkleLNode" id="0:243"/>
                    </Bone>
                </RootBone>

                <RootBone x="{-(HIP_R_Y - PELVIS_Y):.2f}" y="{(HIP_R_X - PELVIS_X):.2f}" length="{THIGH_LEN:.1f}" rotation="3.1415927" name="ThighRBone" id="0:250">
                    <Bone length="{SHIN_LEN:.1f}" rotation="0" name="ShinRBone" id="0:251">
                        <IKConstraint targetId="0:221" parentBoneCount="1" invertDirection="true" name="LegRIK" id="0:252"/>
                        <Node x="{SHIN_LEN:.1f}" y="0" rotation="-1.5707963" name="AnkleRNode" id="0:253"/>
                    </Bone>
                </RootBone>

                <RootBone x="{TAIL_LX:.2f}" y="{TAIL_LY:.2f}" length="44" rotation="{TAIL_LROT:.6f}" name="TailBone" id="0:235"/>

                <Bone length="0" name="LeanPivot" id="0:65000">
                <RootBone length="0" name="ChestRise" id="0:70009">
                <Bone length="{TORSO_LEN:.1f}" rotation="0" name="TorsoBone" id="0:231">
                    <RootBone x="{GRAB_LX:.2f}" y="{GRAB_LY:.2f}" length="96" rotation="{GRAB_LROT:.6f}" name="GrabArmBone" id="0:265"/>

                    <RootBone x="{UW_R_LX:.2f}" y="{UW_R_LY:.2f}" length="{UW_R_LEN:.2f}" rotation="{UW_R_LROT:.6f}" name="UpperWingRBone" id="0:260">
                        <Bone length="{FW_R_LEN:.2f}" rotation="{FW_R_LROT:.6f}" name="ForeWingRBone" id="0:261">
                            <IKConstraint targetId="0:223" parentBoneCount="1" invertDirection="true" name="WingRIK" id="0:262"/>
                            <Node x="{FW_R_LEN:.2f}" y="0" rotation="0" name="WingTipRNode" id="0:263"/>
                        </Bone>
                    </RootBone>

                    <RootBone x="{UW_L_LX:.2f}" y="{UW_L_LY:.2f}" length="{UW_L_LEN:.2f}" rotation="{UW_L_LROT:.6f}" name="UpperWingLBone" id="0:270">
                        <Bone length="{FW_L_LEN:.2f}" rotation="{FW_L_LROT:.6f}" name="ForeWingLBone" id="0:271">
                            <IKConstraint targetId="0:222" parentBoneCount="1" invertDirection="true" name="WingLIK" id="0:272"/>
                            <Node x="{FW_L_LEN:.2f}" y="0" rotation="0" name="WingTipLNode" id="0:273"/>
                        </Bone>
                    </RootBone>

                    <Bone length="88" rotation="0" name="HeadBone" id="0:232"/>
                </Bone>
                </RootBone>
                </Bone>
            </RootBone>
        </Node>

        <!-- 2. VISUAL LAYERS — FRONT (TOP) TO BACK (BOTTOM) -->

        <!-- [LAYER 1] FEATHERED WING-MITTEN BLOCK GRAB ASSEMBLY (SLIMMED TO MATCH NORMAL WING WIDTH!) -->


        <!-- FRONT BANDANA: cover the near wing root in standing and seated poses. -->
        <Node x="0" y="0" rotation="1.5707963" name="BandanaFrontAnchor" id="0:80037">
            <TranslationConstraint targetId="0:231" strength="1" name="BandFPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="BandFRot"/>
            <Image x="12" y="-20" scaleX="0.54" scaleY="0.54" rotation="-0.08" assetId="0:160" name="BandanaFrontImg" id="0:410"/>
        </Node>

        <!-- [LAYER 2] NEAR / RIGHT SOFT-MESH WING (IN FRONT OF SATCHEL STRAP) -->
        <Solo activeComponentId="0:310" name="WingNearModeSolo" id="0:309">
            <Image x="422" y="458" assetId="0:103" name="WingNearSoft" id="0:310">
                <DrawRules drawTargetId="0:95002" name="WingNearDepth" id="0:95000">
                    <DrawTarget drawableId="0:410" placementValue="before" name="AboveBandana" id="0:95001"/>
                    <DrawTarget drawableId="0:410" placementValue="after" name="BelowBandana" id="0:95002"/>
                </DrawRules>
                {wing_r_mesh}
            </Image>
            <Node name="GripMode" id="0:314">
                <Node x="0" y="0" name="GrabAssembly" id="0:301">
                    <TranslationConstraint targetId="0:265" strength="1" name="GrabPos"/>
                    <RotationConstraint targetId="0:265" strength="1" copyFactor="1" offset="true" name="GrabRot"/>
                    <Image x="-31.8" y="35.0" scaleX="0.62" scaleY="0.54" assetId="0:152" name="WingThumbFrontImg" id="0:302"/>
                    <Solo name="BlockOwnership" id="0:315" activeComponentId="0:316">
                        <Node name="Empty" id="0:316"/>
                        <Image x="-92.0" y="27.5" scaleX="0.60" scaleY="0.60" rotation="0.23" assetId="0:153" name="BlueTriangleBlockImg" id="0:306"/>
                    </Solo>
                    <Image x="-31.8" y="35.0" scaleX="0.62" scaleY="0.54" assetId="0:151" name="WingGripBodyImg" id="0:307"/>
                </Node>
            </Node>
            <Node x="0" y="0" rotation="-1.29" name="FlyWingNearAnchor" id="0:312">
                <TranslationConstraint targetId="0:260" strength="1" name="FlyWingRPos"/>
                <RotationConstraint targetId="0:260" strength="0.72" copyFactor="1" offset="true" name="FlyWingRRot"/>
                <Image x="58" y="-52" scaleX="0.82" scaleY="0.82" rotation="0.16" assetId="0:105" name="FlyWingRightImg" id="0:313"/>
            </Node>
        </Solo>

        <!-- [LAYER 3] HEAD VISUAL (+10% WIDER EYES, LOWER BEAK y=-1, RAISED +16px ABOVE NECK!) -->
        <Node x="0" y="0" rotation="1.5707963" name="HeadVisual" id="0:320">
            <TranslationConstraint targetId="0:232" strength="1" name="HeadPos"/>
            <RotationConstraint targetId="0:232" strength="1" copyFactor="1" offset="true" name="HeadRot"/>

            <!-- Both painted views share the same cheek hinge. -->
            <Node name="BillProjection" id="0:3491">
            <Node name="PuckerOverlay" id="0:3490" opacity="0">
                <Image x="-50" y="4" scaleX="-0.82" scaleY="0.82" assetId="0:126" name="PuckerRight" id="0:348">{pucker_mesh}</Image>
            </Node>
            <Solo name="BillView" id="0:40701" activeComponentId="0:340">
            <Solo name="FrontBeakSolo" id="0:40700" activeComponentId="0:40607">
{front_images}
            </Solo>
            <Solo activeComponentId="0:341" name="BeakSolo" id="0:340">
                <Image x="-48" y="4" scaleX="0.82" scaleY="0.82" assetId="0:120" name="Beak_Quack" id="0:341">{bills[0]}</Image>
                <Image x="-48" y="5" scaleX="0.80" scaleY="0.80" assetId="0:121" name="Beak_Smile" id="0:342">{bills[1]}</Image>
                <Image x="-48" y="5"  scaleX="0.80" scaleY="0.80" assetId="0:122" name="Beak_Ah" id="0:343">{bills[2]}</Image>
                <Image x="-48" y="5"  scaleX="0.82" scaleY="0.82" assetId="0:123" name="Beak_Oh" id="0:344">{bills[3]}</Image>
                <Image x="-48" y="5"  scaleX="0.82" scaleY="0.82" assetId="0:124" name="Beak_Grin" id="0:345">{bills[4]}</Image>
                <Image x="-48" y="5" scaleX="0.82" scaleY="0.82" assetId="0:125" name="Beak_Worried" id="0:346">{bills[5]}</Image>
                <Image x="-50" y="4" scaleX="0.82" scaleY="0.82" assetId="0:126" name="Beak_Blow" id="0:347">{bills[6]}</Image>
{speech_images}
            </Solo>
            </Solo>

            </Node>
            <!-- +10% Wider Soulful Eyes & Lifted Brows! -->
            <Solo name="EyeSource" id="0:50011" activeComponentId="0:50010">
{eye_nodes}
            <Node id="0:50010" name="LegacyEyes">
            <Solo name="EyeSampling" activeComponentId="0:330" id="0:830">
            <Solo activeComponentId="0:331" name="EyesSolo" id="0:330">
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:115" name="Eyes_Open" id="0:331"/>
                <Image x="-22" y="-64" scaleX="0.82" scaleY="0.82" assetId="0:116" name="Eyes_Giggle" id="0:332"/>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:117" name="Eyes_Worried" id="0:333"/>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:118" name="Eyes_Sleepy" id="0:334"/>
            </Solo>
            <Solo activeComponentId="0:931" name="TurnEyesSolo" id="0:930">
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:115" name="TurnEyes_Open" id="0:931">{eyes[0]}</Image>
                <Image x="-22" y="-64" scaleX="0.82" scaleY="0.82" assetId="0:116" name="TurnEyes_Giggle" id="0:932">{eyes[1]}</Image>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:117" name="TurnEyes_Worried" id="0:933">{eyes[2]}</Image>
                <Image x="-22" y="-66" scaleX="0.82" scaleY="0.82" assetId="0:118" name="TurnEyes_Sleepy" id="0:934">{eyes[3]}</Image>
            </Solo>
            </Solo>

            </Node>
            </Solo>
            <Solo activeComponentId="0:325" id="0:831">
                <Image x="-8" y="-68" scaleX="0.86" scaleY="0.86" assetId="0:111" name="DuckHeadBlank" id="0:325"/>
                <Image x="-8" y="-68" scaleX="0.86" scaleY="0.86" assetId="0:111" name="TurnDuckHeadBlank" id="0:925">{head}</Image>
            </Solo>
        </Node>

        <!-- [LAYER 4] OUTFIT FRONT SATCHEL #10 ON TORSO -->
        <Node x="0" y="0" rotation="1.5707963" name="OutfitFrontAnchor" id="0:409">
            <TranslationConstraint targetId="0:231" strength="1" name="OutFPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="OutFRot"/>
            <Solo activeComponentId="0:411" id="0:832">
                <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:162" name="SatchelFrontImg" id="0:411"/>
                <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:162" name="TurnSatchelFrontImg" id="0:911">{straps[0]}</Image>
            </Solo>
        </Node>

        <!-- [LAYER 5] BARE FLUFFY BUTTER-YELLOW DUCKLING TORSO (ZERO LEG OBSTRUCTION!) -->
        <Node x="0" y="0" rotation="1.5707963" name="TorsoNakedVisual" id="0:349">
            <TranslationConstraint targetId="0:231" strength="1" name="TorsoPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="TorsoRot"/>
            <Image x="4" y="2" scaleX="0.64" scaleY="0.64" assetId="0:100" name="Torso_Naked" id="0:351"/>
        </Node>

        <!-- [LAYER 6] OUTFIT BACK LAYERS (BANDANA INNER NECK LOOP + SATCHEL BACK STRAP BEHIND TORSO!) -->
        <Node x="0" y="0" rotation="1.5707963" name="OutfitBackAnchor" id="0:414">
            <TranslationConstraint targetId="0:231" strength="1" name="OutBPos"/>
            <RotationConstraint targetId="0:231" strength="1" copyFactor="1" offset="true" name="OutBRot"/>
            <Image x="12" y="-20" scaleX="0.54" scaleY="0.54" rotation="-0.08" assetId="0:161" name="BandanaBackImg" id="0:412"/>
            <Solo activeComponentId="0:413" id="0:833">
                <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:163" name="SatchelBackImg" id="0:413"/>
                <Image x="20" y="44" scaleX="0.58" scaleY="0.58" rotation="0.06" assetId="0:163" name="TurnSatchelBackImg" id="0:913">{straps[1]}</Image>
            </Solo>
        </Node>

        <!-- [LAYER 7] NEAR / ANATOMICAL LEFT SOFT-MESH LEG (HIGH KNEE y=540, EXTENDED BALL-AND-SOCKET ANKLE y=621!) -->
        <Image x="{LEG_R_IMG_X:.2f}" y="{LEG_R_IMG_Y:.2f}" assetId="0:107" name="LegRMeshImg" id="0:360">
            {leg_r_mesh}
        </Image>

        <!-- [LAYER 8] NEAR / ANATOMICAL LEFT BALL-AND-SOCKET WEBBED FOOT (ZERO CALF STALK, ZERO FOOT OVERLAP!) -->
        <Node x="0" y="0" name="FootRVisual" id="0:363">
            <TranslationConstraint targetId="0:253" strength="1" name="FootRPos"/>
            <RotationConstraint targetId="0:253" strength="0" copyFactor="1" offset="true" name="FootRRotFollow" id="0:364"/>
            <Solo activeComponentId="0:367" name="FootRShapeSolo" id="0:366">
                <Image x="-25.81" y="8.70" scaleX="0.58" scaleY="0.58" assetId="0:109" name="FootR_FlatNear34" id="0:367"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:110" name="FootR_Lifted" id="0:368"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:112" name="FootR_TiptoeContact" id="0:369"/>
            </Solo>
        </Node>

        <!-- [LAYER 9] FAR / ANATOMICAL RIGHT SOFT-MESH LEG (HIDDEN THIGH, BACKWARD BIRD-HEEL y=548!) -->
        <Image x="{LEG_L_IMG_X:.2f}" y="{LEG_L_IMG_Y:.2f}" assetId="0:106" name="LegLMeshImg" id="0:370">
            {leg_l_mesh}
        </Image>

        <!-- [LAYER 10] FAR / ANATOMICAL RIGHT BALL-AND-SOCKET WEBBED FOOT (ZERO CALF STALK, ZERO FOOT OVERLAP!) -->
        <Node x="0" y="0" name="FootLVisual" id="0:373">
            <TranslationConstraint targetId="0:243" strength="1" name="FootLPos"/>
            <RotationConstraint targetId="0:243" strength="0" copyFactor="1" offset="true" name="FootLRotFollow" id="0:374"/>
            <Solo activeComponentId="0:377" name="FootLShapeSolo" id="0:376">
                <Image x="-25.81" y="8.70" scaleX="0.58" scaleY="0.58" assetId="0:108" name="FootL_FlatSide" id="0:377"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:110" name="FootL_Lifted" id="0:378"/>
                <Image x="-22.33" y="15.08" scaleX="0.58" scaleY="0.58" assetId="0:112" name="FootL_TiptoeContact" id="0:379"/>
            </Solo>
        </Node>

        <!-- [LAYER 11] WAGGING YELLOW TAIL -->
        <Node x="0" y="0" rotation="0.40" name="TailVisual" id="0:356">
            <TranslationConstraint targetId="0:235" strength="1" name="TailPos"/>
            <RotationConstraint targetId="0:235" strength="1" copyFactor="1" offset="true" name="TailRot"/>
            <Image x="24" y="-8" scaleX="0.82" scaleY="0.82" assetId="0:101" name="DuckTailImg" id="0:357"/>
        </Node>

        <!-- [LAYER 12] FAR / LEFT SOFT-MESH WING -->
        <Solo activeComponentId="0:390" name="WingFarModeSolo" id="0:389">
            <Image x="278" y="458" assetId="0:102" name="WingFarSoft" id="0:390">
                {wing_l_mesh}
            </Image>
            <Node name="WaveAnchor" id="0:394">
                <TranslationConstraint targetId="0:270" strength="1" name="WaveShoulder"/>
                <Image x="-40" y="-35" scaleX="0.90" scaleY="0.90" assetId="0:154" name="Wave" id="0:395"/>
            </Node>
            <Node name="PointAnchor" id="0:396">
                <TranslationConstraint targetId="0:270" strength="1" name="PointShoulder"/>
                <Image x="-44" y="-10" scaleX="0.95" scaleY="0.95" assetId="0:155" name="Point" id="0:397"/>
            </Node>
            <Node x="0" y="0" rotation="-1.86" name="FlyWingFarAnchor" id="0:392">
                <TranslationConstraint targetId="0:270" strength="1" name="FlyWingLPos"/>
                <RotationConstraint targetId="0:270" strength="0.72" copyFactor="1" offset="true" name="FlyWingLRot"/>
                <Image x="-76" y="-54" scaleX="0.82" scaleY="0.82" rotation="-0.18" assetId="0:104" name="FlyWingLeftImg" id="0:393"/>
            </Node>
        </Solo>

        <!-- [LAYER 13 — VERY BOTTOM] GROUND CONTACT SHADOW -->
        <Shape x="352" y="656" name="GroundShadow" id="0:399">
            <Ellipse width="210" height="32" name="ShadowOval"/>
            <Fill name="ShadowFill">
                <SolidColor colorValue="2E524234" name="ShadowColor"/>
            </Fill>
        </Shape>

        <!-- ==================== ANIMATION TIMELINES ==================== -->
{lean_clips}
{breath_clips}
{anim_idle}
{calm_idle}
{tail_wag}
{anim_walk}
{anim_hop}
{anim_grab}
{anim_fly}
{release}
{dabble}
{wave}
{point}
{giggle}
{anims_emo}
{anims_beak}
{anims_outfit}
{yaw}
{tilt}
{rest}
{pucker}
{eye_clips}
{wing_front_clips}

        <!-- ==================== STATE MACHINE (MainRig) ==================== -->
        <StateMachine name="MainRig" id="0:700">
{sm_loco}
{sm_emo}
{sm_beak}
{sm_outfit}
{yaw_layer}
{tilt_layer}
{rest_layer}
{pucker_layer}
{eye_layers}
{bill_layer}
{lean_layer}
{breath_layer}
{wing_front_layer}
        </StateMachine>
    </Artboard>
</Rive>
'''
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from grips import install
    rml = install(rml, "duck")
    from seated import install as install_seated
    rml = install_seated(rml, keyed_obj, kf_double, kf_id, make_sm_layer)
    with open(output, "w", encoding="utf-8") as f:
        f.write(rml)
    print(f"Wrote {output} ({len(rml.encode())} bytes)")


if __name__ == "__main__":
    build_rml()
