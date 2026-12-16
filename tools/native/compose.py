from pathlib import Path
from PIL import Image
import math, json, subprocess
root=Path('build/native')
out=Path('docs/native')
bench=root/'bench'
ff=(bench/'node_modules/@remotion/compositor-darwin-arm64').resolve()
def movie(folder,name,audio=None,fps=12):
    args=['./ffmpeg','-loglevel','error','-y','-framerate',str(fps),'-i',str(folder.resolve()/'f%03d.png')]
    if audio:args+=['-itsoffset','1','-i',str(audio.resolve()),'-c:a','aac','-af','apad','-shortest']
    subprocess.run(args+['-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',str((out/name).resolve())],cwd=ff,check=True)
def sprite(canvas,image,anchor,pos,r,sx,sy):
    c=math.cos(r);s=math.sin(r)
    trans=(c/sx,s/sx,anchor[0]-(c*pos.real+s*pos.imag)/sx,-s/sy,c/sy,anchor[1]+(s*pos.real-c*pos.imag)/sy)
    canvas.alpha_composite(image.transform(canvas.size,Image.Transform.AFFINE,trans,Image.Resampling.BICUBIC))
def compose():
    info=json.loads((root/'measured.json').read_text())
    capture=Path('remotion-studio/public/captures/native_feather')
    plate=Image.open(bench/'public/assets/backgrounds/bg_playroom.jpg').convert('RGBA').resize((1280,720))
    feather=Image.open(bench/'public/assets/props/learning_nature/blue_feather.png').convert('RGBA')
    dest=root/'stage';dest.mkdir(exist_ok=True)
    sheet=Image.new('RGB',(3*310,2*180))
    picks=[0,17,21,26,30,46]
    for i in range(48):
        stage=plate.copy()
        grips={}
        for a in ['koala','duck']:
            d=a=='duck'
            origin=complex(126,12)+(complex(396,109) if d else 0)
            scale=.8 if d else 1
            ms=info[a][i]['ms']
            frame=Image.open(capture/a/f'{ms}.png').convert('RGBA')
            if d:frame=frame.resize((576,576),Image.Resampling.LANCZOS)
            stage.alpha_composite(frame,(int(origin.real),int(origin.imag)))
            sock=info[a][i]['sockets']['gripR']
            grips[a]=(origin+scale*complex(sock['x'],sock['y']),sock['rotation'])
        owners=[a for a in grips if info[a][i]['ownership']['feather']]
        assert len(owners)==1
        pos=grips[owners[0]][0]-(105 if owners[0]=='duck' else 0)
        sprite(stage,feather,(19,146),pos,.943,.94,.94)
        for a,(p,r) in grips.items():
            d=a=='duck'
            file='wing_arm_grip_thumb_front.png' if d else 'hand_grip_thumb_front.png'
            img=Image.open(root/(a+'-transfer')/'assets'/file).convert('RGBA')
            if d:sprite(stage,img,(115-50.2/.62,97+8/.54),p,r,.62*.8,.54*.8)
            else:sprite(stage,img,(75+9/.44,75-6/.44),p,r,.44,.44)
        stage.convert('RGB').save(dest/f'f{i:03}.png')
        if i in picks:
            j=picks.index(i)
            sheet.paste(stage.crop((530,365,840,545)),(j%3*310,j//3*180))
    sheet.save(out/'handoff.png')
    movie(dest,'handoff.mp4')
    Image.open(dest/'f026.png').resize((800,450)).save(out/'bill-scene.png')
if __name__=='__main__':
    compose()
    for a in ['duck','koala']:movie(root/(a+'-attention'),a+'.mp4',bench/'public'/(a+'.wav'))
