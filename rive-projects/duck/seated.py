"""Dippa's seated cut-outs and approved satchel banks, layered onto the production rig."""
import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET

KIT = Path(__file__).resolve().parents[2] / "world-kit/characters/dippa"


def install(scene, keyed_obj, kf_double, kf_id, make_sm_layer):
    assets, clips, layers = [], [], []
    parts = {}
    for group in ("seated_34", "satchel_states"):
        for part in json.loads((KIT / group / "parts.json").read_text())["parts"]:
            parts[part["name"]] = part
    for index, (name, part) in enumerate(parts.items()):
        part["asset"] = 80000 + index
        file = Path(part["file"]).name
        assets.append(f'<ImageAsset id="0:{part["asset"]}" name="{name}" file="assets/{file}"/>')

    def image(name, x, y, scale, rotation=0):
        return (f'<Image name="{name}" assetId="0:{parts[name]["asset"]}" '
                f'x="{x:.4f}" y="{y:.4f}" scaleX="{scale}" scaleY="{scale}" rotation="{rotation}"/>')

    def wrap(tag, number, before, after):
        nonlocal scene
        stop = scene.index(f'id="0:{number}"')
        start = scene.rindex("<" + tag + " ", 0, stop)
        depth = 0
        for token in re.finditer(fr'</?{tag}\b[^>]*>', scene[start:]):
            depth += -1 if token[0].startswith("</") else int(not token[0].endswith("/>"))
            if depth == 0:
                stop = start + token.end()
                scene = scene[:start] + before + scene[start:stop] + after + scene[stop:]
                return
        raise ValueError(number)

    # Align the approved torso's seatContact to the rig's y=656 floor.
    scale = .64
    torso = parts["torso_seated_34"]
    seat_x, seat_y = torso["pivots"]["seatContact"]
    origin = (356 - seat_x * scale, 656 - seat_y * scale)

    def anchored(name, pivot, position):
        part = parts[name]
        p = part["pivots"][pivot]
        return tuple(position[i] - p[i] * scale for i in range(2))

    def point(name, pivot, top_left):
        p = parts[name]["pivots"][pivot]
        return tuple(top_left[i] + p[i] * scale for i in range(2))

    def placed(name, top_left):
        w, h = parts[name]["size"]
        return image(name, top_left[0] + w*scale/2, top_left[1] + h*scale/2, scale)

    def leg(side, hip):
        leg_name, foot_name = "leg_seated_"+side, "foot_seated_"+side
        leg_origin = anchored(leg_name, "hip", point("torso_seated_34", hip, origin))
        foot_origin = anchored(foot_name, "ankle", point(leg_name, "ankle", leg_origin))
        return placed(foot_name, foot_origin) + placed(leg_name, leg_origin)

    # Rive draws the first child on top. The near foot/leg sits in front
    # of the belly and the far foot/leg behind it.
    def seat_layer(number, content):
        return f'<Node id="0:{number}" opacity="0" y="-108">{content}</Node>'

    wrap("Node", 349, seat_layer(80020, leg("near", "hipR")), seat_layer(80021, placed("torso_seated_34", origin)))
    wrap("Node", 414, "", seat_layer(80022, leg("far", "hipL")))

    # Keep the legacy Solo (including the neutral mesh sampling) intact.
    def satchel(name):
        return image(name, 20, 44, .58, .06)
    states = [
        (0, 832),
        (1, 80031),
        (2, 80032),
        (3, 80033),
    ]
    variants = (
        f'<Node id="0:80031">{satchel("satchel_check")}</Node>'
        f'<Node id="0:80032">{satchel("satchel_open_front")}{satchel("satchel_flap_open_back")}</Node>'
        f'<Node id="0:80033">{satchel("satchel_bulge_front")}{satchel("satchel_flap_open_back")}</Node>'
    )
    wrap("Solo", 832, '<Node id="0:80034"><Solo id="0:80030" activeComponentId="0:832">', variants + '</Solo></Node>')
    wrap("Solo", 833, '<Node id="0:80035">', '</Node>')
    # Outfit 1 still suppresses every worn variant.
    for outfit, opacity in ((530, 1), (531, 0), (532, 1)):
        start = scene.index(f'id="0:{outfit}"')
        end = scene.index("</LinearAnimation>", start)
        scene = scene[:end] + keyed_obj("0:80030", [(18, [kf_double(0, opacity, False)])]) + scene[end:]

    ground = parts["satchel_ground"]
    gx, gy = ground["pivots"]["restContact"]
    gw, gh = ground["size"]
    ground_image = image("satchel_ground", 545 + (gw/2-gx)*scale, 656 + (gh/2-gy)*scale, scale)
    wrap("Shape", 399, f'<Node id="0:80036" opacity="0">{ground_image}</Node>', '')

    def add_clip(number, name, duration, tracks, loop=False):
        clip = [f'<LinearAnimation id="0:{number}" name="{name}" duration="{duration}" fps="60" loopValue="{"loop" if loop else "oneShot"}">']
        for target, values in tracks.items():
            clip.append(keyed_obj(f"0:{target}", [
                (key, [kf_double(frame, value, cubic) for frame, value, cubic in keys])
                for key, keys in values.items()
            ]))
        clips.append("\n".join(clip + ["</LinearAnimation>"]))

    def fixed(value):
        return [(0, value, False)]

    def posture_tracks(mode):
        standing, sitting, seated, rising = range(4)
        if mode == standing:
            delta = fixed(0)
            blend = fixed(0)
        elif mode == seated:
            delta = fixed(108)
            blend = fixed(1)
        else:
            # Settle over 600ms. Compress the standing torso and cut to
            # the seated drawing at the deep bend without ghosted limbs.
            delta = [(0, 0, True), (6, -2, True), (26, 102, True), (36, 108, True)]
            blend = [(0, 0, False), (21 if mode == sitting else 15, 1, False)]
            if mode == rising:
                delta = [(36-f, v, c) for f, v, c in reversed(delta)]
                blend = [(0, 1, False), (15, 0, False)]
        def transform(keys, fn):
            return [(f, fn(v), c) for f, v, c in keys]

        tracks = {}
        for target in (80020, 80021, 80022):
            tracks[target] = {14: transform(delta, lambda v: v-108), 18: blend}
        for target in (351, 360, 370, 363, 373):
            tracks[target] = {18: transform(blend, lambda v: 1-v)}
        tracks[351][17] = transform(delta, lambda v: round(.64-.12*max(0, v)/108, 5))
        # Tail root and wing shoulders shift to the approved seated pivots.
        for target, x, y, dx, dy in ((235, 8, 68, 9, 11),
                                      (260, 34, 58, -5, -19),
                                      (270, 34, -68, -5, 25)):
            tracks[target] = {
                90: transform(delta, lambda v: round(x+dx*v/108, 5)),
                91: transform(delta, lambda v: round(y+dy*v/108, 5)),
            }
        # Shorten the standing strap/pouch transform to follow the seated
        # torso. Retain shoulder contact and keep the worn pouch above the floor.
        anchor_x, _ = point("torso_seated_34", "satchelAnchor", origin)
        for target in (80034, 80035):
            tracks[target] = {
                13: transform(delta, lambda v: round((anchor_x-376)*v/108, 5)),
                17: transform(delta, lambda v: round(1-.22*max(0, v)/108, 5)),
            }
        if mode != standing:
            tracks[231] = {15: fixed(0)}
            tracks[230] = {91: transform(delta, lambda v: 504+v), 15: fixed(-1.5708)}
            # Wings follow the descending skeleton, while planted standing
            # feet retain the normal IK until the cut-out takes over.
            for target, initial, shift, y in ((222, 274, 25, 512), (223, 418, -19, 514)):
                tracks[target] = {
                    13: transform(delta, lambda v: initial+shift*v/108),
                    14: transform(delta, lambda v: y+v),
                }
        return tracks

    for mode, name in enumerate(("standing", "sit_down", "seated_idle", "stand_up")):
        add_clip(80100+mode, "dippa_"+name, 36 if mode in (1, 3) else 1, posture_tracks(mode), mode == 2)
    layers.append(make_sm_layer("DippaPosture", "0:83", [(i, f"0:{80110+i}", f"0:{80100+i}") for i in range(4)]))

    for state, child in states:
        clip = 80120+state
        clips.append(f'<LinearAnimation id="0:{clip}" name="satchel_state_{state}" duration="1">'
                     + keyed_obj("0:80030", [(296, [kf_id(0, f"0:{child}")])]) + "</LinearAnimation>")
    layers.append(make_sm_layer("SatchelState", "0:84", [(i, f"0:{80130+i}", f"0:{80120+i}") for i in range(4)]))
    for value in (0, 1):
        add_clip(80140+value, f"satchel_ground_{value}", 1, {
            80034: {18: fixed(1-value)}, 80035: {18: fixed(1-value)}, 80036: {18: fixed(value)},
        })
    layers.append(make_sm_layer("SatchelGround", "0:85", [(i, f"0:{80150+i}", f"0:{80140+i}") for i in range(2)]))

    for prop, name in ((83, "posture"), (84, "satchelState"), (85, "satchel_ground")):
        scene = scene.replace("<ViewModelInstance ", f'<ViewModelPropertyNumber name="{name}" id="0:{prop}"/>\n        <ViewModelInstance ', 1)
        scene = scene.replace("</ViewModelInstance>", f'<ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:{prop}"/>\n        </ViewModelInstance>', 1)
    for token, rows in (("<ViewModel ", assets), ("<StateMachine ", clips), ("</StateMachine>", layers)):
        scene = scene.replace(token, "\n".join(rows+[token]), 1)
    ET.fromstring(scene)
    return scene
