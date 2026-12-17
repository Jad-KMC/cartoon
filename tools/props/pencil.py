# Code-drawn stubby pencil for ENG-TEST (free). Soft dark-brown outline like the show's props.
from PIL import Image, ImageDraw, ImageFilter
S=4; W,H=150,44
img=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(img)
ol=(74,52,38,255); w=3*S
cy=H*S//2; r=13*S
# body (yellow, hex hint by two tones)
d.rounded_rectangle([34*S,cy-r,108*S,cy+r],radius=3*S,fill=(246,196,72,255),outline=ol,width=w)
d.rectangle([36*S,cy-r+w,106*S,cy-4*S],fill=(252,214,104,255))
d.line([36*S,cy+4*S,106*S,cy+4*S],fill=(222,166,52,255),width=2*S)
# ferrule
d.rectangle([22*S,cy-r,38*S,cy+r],fill=(196,200,206,255),outline=ol,width=w)
for x in (27,32): d.line([x*S,cy-r+w,x*S,cy+r-w],fill=(150,154,162,255),width=2*S)
# eraser
d.rounded_rectangle([6*S,cy-r+S,26*S,cy+r-S],radius=6*S,fill=(240,150,160,255),outline=ol,width=w)
# wood cone and graphite tip
d.polygon([(106*S,cy-r),(142*S,cy),(106*S,cy+r)],fill=(236,206,160,255),outline=ol)
d.line([(106*S,cy-r),(142*S,cy),(106*S,cy+r)],fill=ol,width=w,joint='curve')
d.polygon([(130*S,cy-4*S),(144*S,cy),(130*S,cy+4*S)],fill=(70,64,62,255))
img=img.resize((W,H),Image.LANCZOS)
img.save(__import__('pathlib').Path(__file__).resolve().parents[2]/'remotion-studio/public/assets/props/eng_test/pencil.png')
