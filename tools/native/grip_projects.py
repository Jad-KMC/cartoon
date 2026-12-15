"""Bake donor-dependent controls and matching unmarked and marker projects."""
from handoff import solve
from transfer import configure,root,pins
from pathlib import Path
import shutil
solve()
for actor in pins:
    for kind in ['marker','beauty']:
        rig=configure(actor,kind=='marker')
        dest=root/'grip'/actor/kind
        dest.mkdir(parents=True,exist_ok=True)
        for name in ('scene.rml','rive.yaml','trace.json'):
            shutil.copyfile(rig.path/name,dest/name)
        shutil.copytree(rig.path/'assets',dest/'assets',dirs_exist_ok=True)
