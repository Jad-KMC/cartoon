"""Package native review captures. Arguments are gallery and stroke directories."""
import json, math, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path('docs/native/seated')
gallery = Path(sys.argv[1])
def frames(folder):
    return json.loads((folder/'stroke.json').read_text())['frames']

def panel(folder, row, marker=True):
    i = row['frame']
    im = Image.open(folder/'a'/f'f{i:03}.png').convert('RGB')
    if folder != gallery and 21 <= i < 272:
        for x in range(215, 535):
            for y in (630,631):
                if max(im.getpixel((x,y))) < 50:
                    im.putpixel((x,y),(121,173,162))
    key = row['key']
    if key < 0:
        return im
    socket = row['gripR']
    x,y,a = (socket[k] for k in ('x','y','rotation'))
    def place(src, angle, scale, dx=0, dy=0):
        c,s = math.cos(angle)/scale, math.sin(angle)/scale
        matrix = (c,s,src.width/2-c*x-s*y-dx/scale,
                  -s,c,src.height/2+s*x-c*y-dy/scale)
        layer = src.transform(im.size, Image.Transform.AFFINE, matrix, Image.Resampling.BICUBIC)
        im.paste(layer,(0,0),layer)
    place(Image.new('RGBA',(60,10),'#a8a8a8'),a+0.82,1)
    front = Image.open(f'rive-projects/koala/assets/grip_keys/koala_front{key}.png')
    place(front.convert('RGBA'),a,.44,-9,6)
    if marker:
        ImageDraw.Draw(im).ellipse((x-4,y-4,x+4,y+4),outline='#00ffcf',width=2)
    return im

grid = Image.new('RGB',(540,540))
for r in frames(gallery):
    k = r['key']
    crop = panel(gallery,r,False).crop((425,432,525,532))
    grid.paste(crop.resize((180,180)),(k%3*180,k//3*180))
grid.save(gallery/'gallery.png')


if len(sys.argv) < 3:
    sys.exit()
stroke = Path(sys.argv[2])
rows = frames(stroke)
bg = '#1d1d1d'
mint = '#88cfc2'

def label(im,x,y,text,size=20,color=mint):
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',size)
    ImageDraw.Draw(im).text((x,y),text,font=font,fill=color)

sheet = Image.new('RGB',(1200,1180),bg)
label(sheet,28,18,'05C    /    Dozlo drawing seated',32,'#eee8d9')
for j,(i,title) in enumerate([(12,'Stand'),(20,'Lower'),(48,'Seated idle'),(80,'Turn'),
                              (189,'Hold'),(219,'Stroke'),(248,'Finish'),(273,'Rise')]):
    x,y = j%4*300,80+j//4*335
    label(sheet,x+25,y,title)
    sheet.paste(panel(stroke,rows[i]).resize((300,300)),(x,y+24))
label(sheet,24,760,'Right grip   /   key 5     •     grey placeholder     •     measured socket in mint',24,'#eee8d9')
for j,i in enumerate([195,212,225,242]):
    x = j*300
    crop = panel(stroke,rows[i],False).crop((400,402,570,572))
    sheet.paste(crop.resize((300,300)),(x,808))
    s = rows[i]['gripR']
    label(sheet,x+18,1120,f"F{i}    ({s['x']:.1f}, {s['y']:.1f})")
sheet.save(out/'sheet.png')

enc = subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-vcodec','png',
                        '-framerate','24','-i','-','-c:v','libx264','-crf','16','-pix_fmt',
                        'yuv420p','-movflags','+faststart',str(out/'dozlo-sit.mp4')],stdin=subprocess.PIPE)
for row in rows:
    i = row['frame']
    im = Image.new('RGB',(720,780),bg)
    im.paste(panel(stroke,row),(0,60))
    title = ('Stand' if i<12 or i>=282 else 'Sit down' if i<27 else 'Seated idle' if i<171
             else 'Reach' if i<189 else 'Draw' if i<=248 else 'Release' if i<267 else 'Stand up')
    label(im,30,26,'Dozlo   /   '+title,22,'#eee8d9')
    if row['key'] >= 0:
        label(im,323,28,'Grey placeholder   /   mint gripR socket',18)
    im.save(enc.stdin,'PNG',compress_level=1)
enc.stdin.close()
if enc.wait():
    raise RuntimeError('Encoding failed')
