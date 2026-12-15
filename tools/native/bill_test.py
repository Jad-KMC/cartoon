from probe import Rig,root
from PIL import Image
from pathlib import Path
def row(rig):
    rig.capture([dict(locomotionState=0,beakPhoneme=k) for k in [1,0,2,3,4,5,6]])
    frames=[Image.open(rig.path/f'f{i:03}.png') for i in range(7)]
    sheet=Image.new('RGB',(7*264,179))
    for i,f in enumerate(frames):sheet.paste(f.crop((180,179,444,358)),(264*i,0))
    return sheet
if __name__=='__main__':
    sheet=Image.new('RGB',(1848,358))
    for i in range(2):
        rig=Rig('duck','bill'+str(i),correct=bool(i))
        rig.save()
        sheet.paste(row(rig),(0,i*179))
    sheet.save('docs/native/bill-check.png')
