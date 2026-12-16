"""Review and label native renders without retouching the character."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from xml.etree import ElementTree as ET

root = Path('build/views')
out = Path('docs/native/dozlo-drawn-turn')
seq = json.loads((root/'timing.json').read_text())
rig = ET.parse('rive-projects/koala/scene.rml')
for view in ('Front','RightThreeQuarter'):
    assert len(rig.findall(f'.//Node[@name="{view}"]/Image/Mesh')) == 4
for pose in ('front','34'):
    base = Path('rive-projects/koala/assets')
    src = Image.open(base/f'head_blank_{pose}.png').convert('RGBA')
    stack = Image.new('RGBA',src.size)
    for layer in ['base','earL','earR','nose']:
        stack.alpha_composite(Image.open(base/f'dozlo_{pose}_{layer}.png').convert('RGBA'))
    assert all(s==t or s[3]==t[3]==0 for s,t in zip(src.get_flattened_data(),stack.get_flattened_data()))
changes = [i for i in range(1,len(seq)) if (seq[i-1]['headYaw']<.5)!=(seq[i]['headYaw']<.5)]
assert len(changes)==2
assert all(seq[i]['closure']==seq[i-1]['closure']==1 for i in changes)
print('Closed switches',changes)
sheet = Image.new('RGB',(1056,840),'#171A1D')
d = ImageDraw.Draw(sheet)
def label(x,y,text,size,color='#F3F2EB'):
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',size)
    d.text((x,y),text,font=font,fill=color)
def frame(i):
    return Image.open(root/'drawn'/f'f{i:03}.png').convert('RGB')
label(28,19,'Dozlo   /   Drawn head turn',30)
for j, title in enumerate(['Front','Three-quarter right']):
    x = 24+j*512
    ids = [i for i,f in enumerate(seq) if f['headYaw']==float(j)]
    rest = next(i for i in ids if seq[i]['gazeX']==-.35 and not seq[i]['mouthPhoneme'] and seq[i]['closure']==0)
    shut = next(i for i in ids if seq[i]['closure']==1)
    speak = next(i for i in ids if seq[i]['mouthPhoneme'] in (1,3) and seq[i]['closure']==0)
    label(x+5,72,title,23,'#A9DDCE')
    sheet.paste(frame(rest).crop((115,65,611,513)),(x,110))
    for k,(i,caption) in enumerate([(shut,'Blink'),(speak,'Speech')]):
        xx = x+k*252
        sheet.paste(frame(i).crop((175,110,555,430)).resize((244,205),Image.Resampling.LANCZOS),(xx,570))
        label(xx+6,788,caption,18)
sheet.save(out/'views.jpg',quality=97,subsampling=0)
