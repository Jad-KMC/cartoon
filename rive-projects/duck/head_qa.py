"""Run with Python 3 and Pillow beside scene.rml. Requires native Rive."""
from pathlib import Path
import os
import subprocess
from PIL import Image, ImageDraw

os.chdir(Path(__file__).resolve().parent)
folder = Path('build/head')
folder.mkdir(parents=True, exist_ok=True)
dest = Path('../../docs/production-qa')
dest.mkdir(parents=True, exist_ok=True)
commands = []
sheets = []


def pose(yaw, pitch, emotion=0, bill=1, action=0, ms=1):
    if emotion == 4:
        commands.extend(['data emotionState=0', 'advance 200ms'])
    for key, value in [('headYaw', yaw), ('headTilt', pitch), ('emotionState', emotion),
                       ('beakPhoneme', bill), ('locomotionState', action)]:
        commands.append(f'data {key}={value}')
    name = folder / f'{len(commands)}.png'
    commands.extend([f'advance {ms}ms', f'screenshot {name}'])
    return name


for outfit, look in enumerate(['bandana + satchel', 'bandana', 'satchel']):
    commands.extend([f'data outfitId={outfit}', 'advance 200ms'])
    for pitch, label in [(-1, 'up'), (0, 'level'), (1, 'down')]:
        rows = [(f'bill {i}', [pose(k/3, pitch, bill=i) for k in range(-3,4)]) for i in range(7)]
        sheets.append((f'{outfit}-{label}', f'{look}    /    {label}', rows,
                       ['-1','-2/3','-1/3','0','+1/3','+2/3','+1']))
    corners = [(-1,-1),(1,-1),(-1,1),(1,1)]
    faces = []
    for e, title in enumerate(['open','giggle','worried','sleepy','blink']):
        faces.append((title, [pose(x,y,e,[1,4,5,1,1][e],ms=95 if e==4 else 4)
                              for x,y in corners]))
        commands.extend(['data emotionState=0','advance 200ms'])
    sheets.append((f'{outfit}-face', look, faces, ['L up','R up','L down','R down']))
    actions = []
    for state, title, ms in [(7,'wave',250),(8,'point',334),(6,'dabble',750),
                             (3,'grab',510),(2,'hop',420),(1,'waddle',250),
                             (4,'flap',170),(9,'giggle',250)]:
        row = []
        for x,y in corners:
            commands.extend(['data locomotionState=0','data emotionState=0','advance 200ms'])
            row.append(pose(x,y,int(state==9),4 if state==9 else 1,state,ms))
        actions.append((title,row))
    sheets.append((f'{outfit}-action', look, actions, ['L up','R up','L down','R down']))
    commands.extend(['data locomotionState=0','data emotionState=0','advance 200ms'])

steps = [-1,-.75,-.5,-.25,0,.25,.5,.75,1]
commands.extend(['data outfitId=0','advance 200ms'])
sheets.append(('pitch', 'pitch at intermediate yaw', [
    (str(x), [pose(x,y,bill=6) for y in steps]) for x in [-.3,-.08,-.04,0,.025,.075,.3]
], [str(y) for y in steps]))

batch = folder/'commands.txt'
batch.write_text('\n'.join(commands)+'\n')
with (folder/'capture.log').open('w') as log:
    subprocess.run(['rive','.',f'--commands={batch}'],stdout=log,stderr=log,check=True)

for slug, title, rows, columns in sheets:
    full = slug.endswith('action')
    width,height = (280,280) if full else (198,240)
    sheet = Image.new('RGB',(80+width*len(columns),60+height*len(rows)),'#1d1d1d')
    draw = ImageDraw.Draw(sheet)
    draw.text((14,6),'Dippa    /    '+title,fill='#ffde8b',font_size=18)
    for c, label in enumerate(columns):
        draw.text((80+width*c+width//2,40),label,anchor='mm',font_size=15)
    for r,(label, names) in enumerate(rows):
        y = 60+r*height
        draw.text((10,y+height//2),label,font_size=15)
        for c,name in enumerate(names):
            with Image.open(name) as frame:
                if not full:
                    frame = frame.crop((174,64,524,488))
                sheet.paste(frame.resize((width,height),Image.Resampling.LANCZOS),(80+width*c,y))
    sheet.save(dest/f'dippa-{slug}.jpg',quality=94,subsampling=0)
