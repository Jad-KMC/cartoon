"""Compare fresh production Rive frames and export the Samantha review movie.

Run the native commands in CLAUDE_HANDOFF_2026-12-16_PRODUCTION.md first.
No probe controls or art are installed here.
"""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

from compose import movie

root = Path('build/mouth')
docs = Path('docs/native/speech')


def frames(voice):
    folder = root / voice
    mapping = json.loads((docs / f'speech-mapping-{voice}-rest-winner.json').read_text())
    commands = (folder / 'commands.txt').read_text()
    names = re.findall(r'^screenshot (\d+\.png)$', commands, re.M)
    assert len(names) == len(mapping['samples'])
    for run in ['warm', 'coldwarm']:
        log = (folder / run / 'capture.log').read_text()
        assert not re.search(r'^err ', log, re.M)
    for name, row in zip(names, mapping['samples']):
        assert name == f"{round(row['i'] * 1000 / 30)}.png"
        frame = folder / 'warm' / name
        assert frame.read_bytes() == (folder / 'coldwarm' / name).read_bytes(), frame
        yield row, frame


def main():
    for voice in ['dippa-range', 'dippa-range-say']:
        shots = list(frames(voice))
        print(voice, len(shots), 'identical production replays')

    # Samantha is the second track. Keep its frame ordering and one-second audio offset.
    seq = root / 'sequence'
    seq.mkdir(exist_ok=True)
    poses = {}
    for row, frame in shots:
        dst = seq / f"f{row['i']:03}.png"
        dst.write_bytes(frame.read_bytes())
        poses.setdefault(tuple(row['pick']), (row['i'], frame))
    assert len(list(seq.glob('f*.png'))) == len(shots)
    sheet = Image.new('RGB', (8*150, ((len(poses)+7)//8)*142))
    for i, ((jaw, rounding), (f, frame)) in enumerate(sorted(poses.items())):
        x, y = i%8*150, i//8*142
        with Image.open(frame) as img:
            sheet.paste(img.crop((250,234,400,359)), (x,y))
        ImageDraw.Draw(sheet).text((x+3,y+126), f'f{f:03}   {jaw}px   r{rounding:g}', fill='white')
    sheet.save(docs / 'production-dippa-36.png')
    movie(seq, 'speech/production-dippa-samantha.mp4', Path('build/native/bench/public/range.wav'), fps=30)


if __name__ == '__main__':
    main()
