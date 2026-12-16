"""Bake the fixed production library. RML rebuilds need only the checked-in PNGs."""
import json
from pathlib import Path

import jaw
from curve import round_cap_for

dest = Path(__file__).resolve().parents[2] / 'rive-projects/duck/assets'
dest.mkdir(exist_ok=True)
placement = json.loads((jaw.KIT / 'placement.json').read_text())
assert placement['headVisual'] == dict(x=-35.423, y=14.808, scale=0.75819, rotation=0)
family = jaw.Family()
for level in (0, .5, 1):
    for opening in range(1 + (round_cap_for(36) if level else 36)):
        jaw.to_png(family.draw(opening, level), dest / ('speech_' + jaw.key(opening, level) + '.png'))
