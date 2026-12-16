"""Check the four native 36 px captures against cues, Rive inputs and cold PNGs."""
import json
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from PIL import Image

from speech_render import attention_data, jaw

DOC = Path('docs/native/speech')
BUILD = Path('build/native')


def read(path):
    return json.loads(path.read_text())


def check(line, cues, held):
    tag = line + ('-rest' if held else '') + '-winner'
    mapping = read(DOC / f'speech-mapping-{tag}.json')
    folder = BUILD / ('duck-speech-winner-' + mapping['cacheKey'])
    rows = mapping['samples']
    assert mapping['holdRest'] == held and mapping['curveVersion'] == 'speech-curve-2'
    assert mapping['cap'] == 36 and mapping['sampleRate'] == 30
    if line == 'dippa-range' and not held:
        assert rows == read(DOC / 'stages/trace-v2-36.json')['rows']
    node = ET.parse(folder / 'scene.rml').find(".//Node[@name='SpeechBill']")
    placement = read(jaw.KIT / 'placement.json')['headVisual']
    assert float(node.get('rotation')) == placement['rotation'] == 0
    for attr in ('x', 'y', 'scaleX', 'scaleY'):
        assert float(node.get(attr)) == placement.get(attr, placement['scale'])
    family = jaw.Family()
    for key in mapping['index']:
        art = np.asarray(Image.open(folder / 'assets' / ('speech_' + key + '.png')))
        mask = family.upper_mask & ((art[..., 3] > 0) | (family.rest[..., 3] > 0))
        if key == jaw.key(0, 0):
            mask = slice(None)
        assert np.array_equal(art[mask], family.rest[mask]), key
    contacts = set()
    silence = changes = 0
    different = []
    trace = read(folder / 'trace.json')
    assert len(trace) == len(rows)
    for i, (row, data) in enumerate(zip(rows, trace)):
        pick = row['pick']
        assert row['i'] == i and 0 <= pick[0] <= 36
        selected = mapping['index'][jaw.key(*pick)]
        assert [k for k, v in data.items() if k.startswith('speechPose') and v] == [f'speechPose{selected:02d}']
        assert all(data[k] == v for k, v in attention_data(row['t']).items())
        t = round(i / 30 - 1, 8)
        cue = next((c for c in cues if c['start'] <= t < c['end']), {'value': 'X'})
        if cue['value'] == 'A':
            contacts.add(cue['start'])
            assert pick == [0, 0], i
        if cue['value'] == 'X':
            silence += 1
            changes += int(any(pick))
        png = f'f{i:03}.png'
        if (folder / png).read_bytes() != (BUILD / 'cold' / folder.name / png).read_bytes():
            different.append(i)
    assert len(contacts) == sum(c['value'] == 'A' for c in cues) == 9
    assert not held or changes == 0
    print(tag, len(rows), 'frames, 9 contacts,', changes, 'non-rest of', silence, 'silent, replay differences', different)
    assert not different


if __name__ == '__main__':
    for name, path in [('dippa-range', Path('tools/speech/fixtures/dippa-range.json')),
                       ('dippa-range-say', BUILD / 'bench/out/range.json')]:
        for hold in (False, True):
            check(name, read(path)['mouthCues'], hold)
