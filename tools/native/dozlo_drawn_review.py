"""Two drawn Dozlo views against the rejected warp, on the same 24 fps track."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import wave

from dozlo_drawn_frames import frames, FPS
from dozlo_review import native, painted
from probe import Rig, pins

root = Path('build/views')
output = Path('docs/native/dozlo-drawn-turn')
project = Path('rive-projects/koala')
old_commit = '6989796'
ff = os.environ.get('FFMPEG', 'ffmpeg')


def record():
    root.mkdir(parents=True, exist_ok=True)
    cues = []
    for num, text in enumerate(('Hmm. Slow and see.', 'Look, a bee is having breakfast.'), 1):
        wav = root/f'{num}.wav'
        cue = root/f'{num}.json'
        subprocess.run(['say','-v','Alex','-r','165','-o',wav,'--data-format=LEI16@24000',text],check=True)
        subprocess.run(['rhubarb','-f','json','-o',cue,wav],check=True)
        cues.append(json.loads(cue.read_text()))
    return cues


def render(path, seq, extra):
    data = [dict(native(d), **extra) for d in seq]
    last = {}
    lines = []
    for i, d in enumerate(data):
        if i:
            lines.append(f'advance {round(i*1000/FPS)-round((i-1)*1000/FPS)}ms')
        lines.extend(f'data {k}={v:.6f}' for k,v in d.items() if last.get(k)!=v)
        lines.append('advance 0ms')
        if not i:
            lines.extend(['screenshot warmup0.png','screenshot warmup1.png'])
        lines.append(f'screenshot f{i:03}.png')
        last = d
    (path/'review.txt').write_text('\n'.join(lines)+'\n')
    def run():
        result = subprocess.run(['rive','.','--commands=review.txt'],cwd=path,
                                capture_output=True,text=True,check=True)
        (path/'review.log').write_text(result.stdout+result.stderr)
        if any(line.startswith('err ') for line in result.stdout.splitlines()):
            raise RuntimeError(path/'review.log')
        return [hashlib.sha256((path/f'f{i:03}.png').read_bytes()).hexdigest() for i in range(len(seq))]
    first = run()
    if first != run():
        raise RuntimeError('Cold replay mismatch in '+str(path))
    print(path,len(seq),'frames matched',flush=True)


def main():
    output.mkdir(parents=True, exist_ok=True)
    seq,a,b = frames(*record())
    (root/'timing.json').write_text(json.dumps(seq,indent=1))
    new = root/'drawn'
    shutil.copytree(project,new,dirs_exist_ok=True,ignore=shutil.ignore_patterns('build'))
    render(new,seq,{'drawnAttention':1})
    pins['koala'] = old_commit
    old = Rig('koala','old-drawn-comparison')
    painted(old)
    old.save()
    render(old.path,seq,{})
    with wave.open(str(root/'speech.wav'),'wb') as audio:
        audio.setparams((1,2,24000,0,'NONE','not compressed'))
        for num,start in [(1,a),(2,b)]:
            with wave.open(str(root/f'{num}.wav'),'rb') as src:
                assert (src.getnchannels(),src.getsampwidth(),src.getframerate()) == (1,2,24000)
                audio.writeframes(bytes(2*(start*1000-audio.tell())))
                audio.writeframes(src.readframes(src.getnframes()))
        audio.writeframes(bytes(2*(len(seq)*1000-audio.tell())))
    def encode(name, *args):
        subprocess.run([ff,'-v','error','-y',*args,
                        '-c:v','libx264','-crf','14','-pix_fmt','yuv420p',
                        '-c:a','aac','-movflags','+faststart',output/name],check=True)
    def stream(path):
        return ['-framerate',str(FPS),'-i',path/'f%03d.png']
    encode('turn.mp4',*stream(new),'-i',root/'speech.wav')
    encode('comparison.mp4',*stream(old.path),*stream(new),'-i',root/'speech.wav','-filter_complex',
           '[0:v][1:v]hstack=inputs=2[vid]','-map','[vid]','-map','2:a')


if __name__ == '__main__':
    main()
