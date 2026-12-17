"""Frozen closure, native sprite and live action checks. Run from repository root."""
import hashlib
import shutil
import subprocess
import tempfile
from pathlib import Path


def capture(folder, commands):
    (folder / 'checks.txt').write_text('\n'.join(commands) + '\n')
    run = subprocess.run(['rive', '.', '--commands=checks.txt'], cwd=folder,
                         capture_output=True, text=True, check=True)
    if any(line.startswith('err ') for line in run.stdout.splitlines()):
        raise RuntimeError(run.stdout)
    return {p.stem: hashlib.sha256(p.read_bytes()).digest() for p in folder.glob('*.png')}


def check(actor, root):
    project = Path('rive-projects') / actor
    koala = actor == 'koala'
    commands = ['advance 0ms', 'advance 250ms']
    for side in 'RL':
        for key in range(9):
            commands.extend([f'data grip{side}={key}', 'advance 0ms', f'screenshot {side}{key}.png'])
        commands.append(f'data grip{side}=-1')
    commands.extend([f'data locomotionState={4 if koala else 3}', 'advance 1200ms', 'screenshot shown.png',
                     'data hideNativeProps=1', 'advance 0ms', 'screenshot hidden.png',
                     'data hideNativeProps=0', 'advance 0ms', 'screenshot restored.png'])
    frames = capture(shutil.copytree(project, root / 'keys'), commands)
    for side in 'RL':
        assert len({frames[side + str(key)] for key in range(9)}) == 9, (actor, side)
    assert frames['shown'] == frames['restored'] != frames['hidden']

    # Compare a continuously playing action with and without an IK override.
    # Hold the drawing fixed so changing keys cannot masquerade as reaching.
    runs = []
    for enabled in (0, 1):
        commands = ['advance 0ms', 'data gripR=4', 'data gripL=4', 'advance 0ms']
        for action in (0, 3 if koala else 7, 1):
            commands.extend([f'data locomotionState={action}', 'advance 250ms'])
            for side in 'RL':
                x = 510 if side == 'R' else 200
                commands.extend([f'data reach{side}X={x}', f'data reach{side}Y=392'])
                for index, weight in enumerate((0, .5, 1, .5, 0)):
                    # Refresh the constraint at zero time, as in grip-review.cjs.
                    commands.extend([f'data reach{side}Weight=1e-30', 'advance 0ms',
                                     f'data reach{side}Weight={weight*enabled}', 'advance 0ms', 'advance 83ms',
                                     f'screenshot {action}{side}{index}.png'])
        runs.append(capture(shutil.copytree(project, root / str(enabled)), commands))
    for action in (0, 3 if koala else 7, 1):
        for side in 'RL':
            for index in range(5):
                key = f'{action}{side}{index}'
                assert (runs[0][key] == runs[1][key]) == (index in (0, 4)), (actor, key)
    print(actor, 'passed closure, prop and idle/wave/walk reach checks')


if __name__ == '__main__':
    Path('build').mkdir(exist_ok=True)
    for name in ('duck', 'koala'):
        with tempfile.TemporaryDirectory(dir='build') as folder:
            check(name, Path(folder))
