"""Run at the repository root. Requires Rive, Pillow, Alex, Rhubarb and FFmpeg."""
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont
from dozlo_drawn_frames import STUDIO, cue_at

out = Path('docs/native/dozlo-production')
work = Path('build/dozlo-production')
work.mkdir(parents=True, exist_ok=True)
kit = json.loads(Path('art/eye_kit/koala/manifest.json').read_text())['expressions']
ff = os.getenv('FFMPEG', 'ffmpeg')
wav = work/'speech.wav'
subprocess.run(['say','-v','Alex','-r','165','-o',wav,'--data-format=LEI16@24000',
                'Look, a bee is having breakfast.'], check=True)
cue = work/'speech.json'
subprocess.run(['rhubarb','-f','json','-o',cue,wav], check=True)
cues = json.loads(cue.read_text())['mouthCues']


def pose(yaw, x=0, y=0, lid=0, worried=False, r=0, l=0, mouth=0, tilt=0):
    data = dict(headYaw=yaw, headTilt=tilt, emotionState=2 if worried else 0,
                mouthPhoneme=mouth, lidR=lid, lidL=lid, browR=r, browL=l)
    eyes = kit['worried' if worried else 'open']['eyes']
    for side in ('near', 'far'):
        radii = eyes[side]['gazeEnvelope']['radiiPx']
        angle = math.atan2(y, x)*len(radii)/(2*math.pi)
        i = math.floor(angle)
        radius = radii[i] + (angle-i)*(radii[(i+1)%len(radii)]-radii[i])
        for axis, v in zip('XY', (x,y)):
            data[side+'Pupil'+axis] = v*radius/max(1, math.hypot(x,y))
    return data


def schedule(view):
    gaze, blink, brows = [], [], []
    for talking in (False, True):
        for y in (-1,0,1):
            for x in (-1,0,1):
                for _ in range(8):
                    t = (len(gaze)-72)/24
                    mouth = STUDIO['koala'][cue_at(cues,t)] if talking and t < cues[-1]['end'] else 0
                    gaze.append(pose(view,x,y,mouth=mouth))
    steps = [0]*6+[4,11,17,19,20,20,20,19,14,7,2]+[0]*7
    for x,y,w in [(0,0,False),(-.35,0,False),(1,-1,False),(-.35,0,True)]:
        blink.extend(pose(view,x,y,n,w) for n in steps)
    for k in range(36):
        t = min(1,max(0,(k-6)/24))
        u = t*t*(3-2*t)
        blink.append(pose(1-u if view else u,-.35,0,steps[max(0,min(23,k-7))],tilt=.25*math.sin(math.pi*t)))
    for worried in (False, True):
        for r,l in [(1,0),(0,1),(-1,-1),(1,1)]:
            for k in range(16):
                v = min(1,k/4,(15-k)/4)
                brows.append(pose(view,-.35,0,0,worried,r*v,l*v))
    return dict(gaze=gaze, blink=blink, brows=brows)


def render(view, seq):
    path = work/str(view)
    shutil.copytree('rive-projects/koala',path,dirs_exist_ok=True,ignore=shutil.ignore_patterns('build'))
    lines = []
    files = []
    last = {}
    for i,d in enumerate(seq):
        if i:
            lines.append(f'advance {round(i*1000/24)-round((i-1)*1000/24)}ms')
        lines.extend(f'data {k}={v:.6f}' for k,v in d.items() if last.get(k)!=v)
        lines.append('advance 0ms')
        if not i:
            lines += ['screenshot warm0.png','screenshot warm1.png']
        files.append(f'f{i:03}.png')
        lines.append('screenshot '+files[-1])
        last = d
    def run(tag):
        dest = path/tag
        dest.mkdir(exist_ok=True)
        (path/'review.txt').write_text('\n'.join(lines).replace('screenshot ',f'screenshot {tag}/')+'\n')
        result = subprocess.run(['rive','.','--commands=review.txt'],cwd=path,
                                capture_output=True,text=True,check=True)
        assert not any(line.startswith('err ') for line in result.stdout.splitlines())
        return [hashlib.sha256((dest/f).read_bytes()).digest() for f in files]
    first = run('first')
    assert first == run('cold')
    print(view,len(seq),'identical cold frames',flush=True)


shots = [schedule(v) for v in (0,1)]
for v, clips in enumerate(shots):
    seq = sum(clips.values(), [])
    for a,b in zip(clips["blink"],clips["blink"][1:]):
        if (a['headYaw'] < .5) != (b['headYaw'] < .5):
            assert a['lidL']==b['lidL']==20
    render(v,seq)

offset = 0
for name, frames in shots[0].items():
    args = [ff, '-loglevel','error','-y']
    for v in range(2):
        args += ['-framerate','24','-start_number',str(offset),'-i',work/str(v)/'first/f%03d.png']
    if name == 'gaze':
        args += ['-i',wav,'-af','adelay=3000:all=1,apad','-c:a','aac']
    args += ['-filter_complex','[0:v]crop=480:420:120:82[a];[1:v]crop=480:420:120:82[b];[a][b]hstack',
             '-t',str(len(frames)/24),'-c:v','libx264','-crf','15','-pix_fmt','yuv420p',
             '-movflags','+faststart',out/(name+'.mp4')]
    subprocess.run(args,check=True)
    offset += len(frames)

sheet = Image.new('RGB',(1264,1058),'#192429')
draw = ImageDraw.Draw(sheet)
def label(x,y,text,size,color='#EDF4F4'):
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',size)
    draw.text((x,y),text,font=font,fill=color)

label(24,16,'Dozlo    /    Production attention',32)
label(24,63,'Front',21,'#91DCCD')
label(642,63,'Right three-quarter',21,'#91DCCD')
for j, (n,title) in enumerate([(168,'Viewer'),(76,'Speech'),(225,'Worried · 95%'),
                              (226,'Worried · closed'),(282,'Right brow'),(298,'Left brow')]):
    for v in range(2):
        x = 24+618*v+304*(j%2)
        y = 102+318*(j//2)
        with Image.open(work/str(v)/'first'/f'f{n:03}.png') as frame:
            sheet.paste(frame.crop((154,108,574,500)).resize((294,274),Image.Resampling.LANCZOS),(x,y))
        label(x+4,y+282,title,18)
sheet.save(out/'sheet.png')
