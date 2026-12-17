#!/usr/bin/env python3
"""Builds src/episodes/eng_test.json, the 40-second ENG-TEST scene, from the beats in the ENG-TEST script doc
(https://claude.ai/artifact/D62MQJobAhejzSXfMpY1Q5) and the stand-in voice timings in cues.json.
Run make-voices.py first. Staging is Astra's approved transfer geometry: Dozlo x486, Dippa x810 at 0.8."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
cues = json.loads((HERE / 'cues.json').read_text())

KOALA_X, DUCK_X, KOALA_Y, DUCK_Y = 486, 810, 656, 656.2
GIVE_X = 715          # Dippa steps in to here for the handoff: Dozlo's seated left arm reaches 158 px from its shoulder (world x436, y412),
                      # hers 99 px from hers (x GIVE_X+43, y438), and the hands must end 105 px apart (the feather's grip span).
WALK_FROM = 1350      # a waddle that does not slide covers 90 px/s (contract stride 112 px/s x 0.8), so she starts in the room, not offscreen
FEATHER = dict(x=695, y=498, scale=0.95)            # on the side table, within Dippa's right-wing reach from GIVE_X
FEATHER_GRIP = {'koala': [19, 146], 'duck': [84, 56]}
FEATHER_SIZE = [136, 174]

def grip_world(g, pose):
    s = pose['scale']
    return (pose['x'] + (g[0] - FEATHER_SIZE[0] / 2) * s, pose['y'] + (g[1] - FEATHER_SIZE[1] / 2) * s)

pick = grip_world(FEATHER_GRIP['duck'], FEATHER)               # Dippa's wing meets the quill's duck grip
PRESENT = (622.5, 440)                                         # where both grips meet: midpoint, hands 105 px apart
HALF_SPAN = 52.7                                               # half the feather's grip span at scale 0.95 (REACH_SOLVE.md)

# Leaf outline, as the pencil hand's goal points (sec, x, y): Dozlo's measured seated stroke region (hand x +80..+200 from him,
# y 481..506). The tip lands about (+33, +35) from the hand, so the line is on the paper at x599-719, y513-542.
LEAF = [(0.8, 566, 498), (2.0, 590, 484), (3.4, 620, 478), (5.0, 652, 482), (6.4, 686, 498),
        (8.5, 660, 504), (11.0, 628, 507), (12.8, 596, 505), (13.6, 568, 499)]

LINES = [  # id, speaker, start sec, cue id
    ('d.ooh', 'duck', 8.3, 'dippa_ooh'), ('d.look', 'duck', 10.5, 'dippa_look'),
    ('k.what', 'koala', 15.4, 'dozlo_what'), ('d.treasure', 'duck', 20.6, 'dippa_treasure'),
    ('k.thanks', 'koala', 26.0, 'dozlo_thanks'), ('d.bee', 'duck', 35.6, 'dippa_bee')]

dialogue = [{
    'id': i, 'speaker': who, 'startSec': t, 'endSec': round(t + cues[c]['durationSec'], 2), 'text': cues[c]['text'],
    'audioFile': 'audio/eng_test/%s.wav' % c, 'rhubarb': {'mouthCues': cues[c]['mouthCues']}} for i, who, t, c in LINES]

ms = lambda s: int(round(s * 1000))
P = lambda id, actor, at, dur, action, **kw: {'id': id, 'actor': actor, 'start': {'atMs': at}, 'durationMs': dur, 'action': action, **kw}
pt = lambda x, y: {'kind': 'point', 'x': round(x, 1), 'y': round(y, 1)}
eyes = lambda a: {'kind': 'actor', 'id': a, 'anchor': 'eyes'}

# Beat times (ms). Doc sections are 5 s each. Dozlo keeps the feather after the take (no set-down: the engine only puts a prop
# back for a recipient that is near the table, and his hand cannot reach it from the easel).
DRAW_END, PICKUP, CONTACT, TRANSFER = 13600, 20000, 24600, 25400
BUZZ = 30500

scene = {
    'id': 'eng_test', 'title': 'ENG-TEST: Dozlo draws, Dippa interrupts, hands over the feather, a bee buzzes, Dippa tells us',
    'durationSec': 40, 'backgroundPath': 'backgrounds/bg_eng_test_hollow.jpg', 'mixer': True, 'dippaSpeech': 'speech-curve-2',
    'performanceVersion': 1, 'seed': 40,
    'characters': {
        'koala': [{'sec': 0, 'x': KOALA_X, 'y': KOALA_Y, 'locomotion': 'seated'}],
        'duck': [{'sec': 0, 'x': WALK_FROM, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'idle_stand'},
                 {'sec': 2.0, 'x': WALK_FROM, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'walk_calm'},
                 {'sec': 8.0, 'x': DUCK_X, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'idle_stand'},
                 {'sec': 10.4, 'x': DUCK_X, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'hop'},
                 {'sec': 16.8, 'x': DUCK_X, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'walk_calm'},
                 {'sec': 17.8, 'x': GIVE_X, 'y': DUCK_Y, 'scale': 0.8, 'locomotion': 'idle_stand'}]},
    'props': [
        {'id': 'pencil', 'spritePath': 'props/eng_test/pencil.png', 'size': [150, 44], 'grips': {'koala': [60, 22]}, 'holdAngle': 0.82,
         'keyframes': [{'sec': 0, 'x': 560, 'y': 520, 'scale': 0.55}]},
        {'id': 'stroke_guide', 'spritePath': 'props/eng_test/pencil.png',
         'keyframes': [{'sec': t, 'x': x, 'y': y, 'visible': False} for t, x, y in LEAF]},
        {'id': 'feather', 'spritePath': 'props/learning_nature/blue_feather.png', 'size': FEATHER_SIZE, 'grips': FEATHER_GRIP,
         'keyframes': [{'sec': 0, **FEATHER}]}],
    'propOwners': {'pencil': 'koala', 'feather': None},
    'dialogue': dialogue,
    'sfx': [{'id': 'buzz', 'startSec': BUZZ / 1000, 'audioFile': 'audio/eng_test/buzz.wav', 'volume': 0.8}],
    'drawLine': {'prop': 'pencil', 'actor': 'koala', 'startMs': 800, 'endMs': DRAW_END, 'tip': [146, 22],
                 'color': '#5a3a28', 'width': 5, 'zIndex': 12},
    'performances': [
        # 0-14 s: Dozlo draws the leaf outline (eyes on the tip, head a beat later, then a slow blink and up at Dippa).
        P('k.draw', 'koala', 800, DRAW_END - 800, 'draw_stroke', target={'kind': 'prop', 'id': 'stroke_guide', 'mode': 'track'}),
        P('k.blink', 'koala', 14000, 450, 'blink'),
        P('k.up', 'koala', 14500, 5400, 'hold_focus', target=eyes('duck'), intensity=0.6),
        P('k.tilt', 'koala', 15300, 4200, 'react', overrides=[{'channel': 'headPitch', 'value': 0.3, 'easeInMs': 500, 'easeOutMs': 600}]),
        # 5-10 s: Dippa waddles in, spots the feather, brows up, leans in; then turns to Dozlo.
        P('d.spot', 'duck', 7600, 1800, 'look_at', target=pt(*pick), intensity=0.9),
        P('d.brows', 'duck', 7800, 2000, 'react', overrides=[{'channel': 'browL', 'value': 0.8, 'easeInMs': 250, 'easeOutMs': 400},
                                                             {'channel': 'browR', 'value': 0.8, 'easeInMs': 250, 'easeOutMs': 400}]),
        # Lean in toward the feather (the automatic lean from a look is small, so author it): positive = toward her forward direction.
        P('d.lean', 'duck', 7600, 2200, 'react', overrides=[{'channel': 'bodyLean', 'value': 0.7, 'easeInMs': 500, 'easeOutMs': 600}]),
        P('d.turn', 'duck', 9800, 8200, 'look_at', target=eyes('koala'), intensity=0.7),
        # 20-25 s: Dippa picks up the feather and presents it; 25-30 s: Dozlo takes it with his free (left) paw, thanks her,
        # then sets it back on the table. The pencil stays in his right paw.
        P('d.pick', 'duck', 18800, 1800, 'reach', side='R', target=pt(*pick)),
        P('d.present', 'duck', 20600, 5200, 'reach', side='R', target=pt(PRESENT[0] + HALF_SPAN, PRESENT[1])),
        P('d.give', 'duck', CONTACT, TRANSFER - CONTACT, 'give', side='R', prop='feather', to='koala', approachStartMs=23800,
          support={'pickup': {'ms': PICKUP, **{'x': FEATHER['x'], 'y': FEATHER['y']}, 'rotation': 0}}),
        P('k.take', 'koala', 23800, 4400, 'reach', side='L', target=pt(PRESENT[0] - HALF_SPAN, PRESENT[1])),
        P('k.dippa', 'koala', 20400, 9600, 'hold_focus', target=eyes('duck'), intensity=0.6),
        P('d.dozlo', 'duck', 18000, 11800, 'hold_focus', target=eyes('koala')),
        # 30-35 s: a buzz from offscreen right. Dippa snaps eyes and head; Dozlo's eyes go first, head follows slowly.
        P('d.buzz', 'duck', BUZZ, 4200, 'look_at', target=pt(1600, 330), intensity=1.0),
        P('k.buzz', 'koala', BUZZ + 450, 3750, 'hold_focus', target=pt(1600, 330)),  # eyes only: Dozlo's head turn is not wired yet
        # 35-40 s: Dippa turns to the viewer (the approved +0.35 look) and holds it.
        P('d.viewer', 'duck', 35000, 4900, 'hold_focus', target={'kind': 'viewer'})],
}
doc = {'episodeNumber': 0, 'title': 'ENG-TEST: 40-second Dozlo and Dippa test scene', 'fps': 30, 'width': 1920, 'height': 1080,
       'steppedCharacterFps': 30, 'scenes': [scene]}
out = HERE.parent.parent / 'src' / 'episodes' / 'eng_test.json'
out.write_text(json.dumps(doc, indent=1) + '\n')
print(out)
