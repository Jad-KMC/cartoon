from probe import Rig
from bill import install
from PIL import Image
sheet=Image.new('RGB',(4*312,3*308))
for j,angle in enumerate([0,-10,-15]):
    r=Rig('duck','placement'+str(j),correct=False)
    install(r,angle=angle)
    r.save()
    r.capture([dict(locomotionState=0,beakPhoneme=v) for v in [1,0,2,3]])
    for i in range(4):
        img=Image.open(r.path/f'f{i:03}.png')
        sheet.paste(img.crop((188,72,500,380)),(312*i,308*j))
sheet.save('build/bill/placements.png')
