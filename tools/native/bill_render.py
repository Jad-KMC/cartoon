"""Regenerate Dippa's clips and test all speech shapes without changing motion."""
from probe import *
from transfer import configure
from bill_test import row
from PIL import Image
if __name__=='__main__':
    for label in ['attention','transfer']:
        old=root/('duck-'+label)
        frames=json.loads((old/'trace.json').read_text())
        if label=='attention':
            rig=Rig('duck','attention')
            rig.head();rig.save()
        else:rig=configure('duck',False)
        rig.capture(frames)
    for i in range(2):
        rig=Rig('duck','bill'+str(i),correct=bool(i))
        rig.save()
        if not i:sheet=Image.new('RGB',(1848,358))
        sheet.paste(row(rig),(0,i*179))
    sheet.save('docs/native/bill-check.png')
