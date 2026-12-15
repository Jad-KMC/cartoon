from PIL import Image
from pathlib import Path
for actor in ['duck','koala']:
    frames=[0,8,11,18,26,28,31,45]
    sheet=Image.new('RGB',(4*300,2*250))
    for j,i in enumerate(frames):
        img=Image.open(Path('build/native')/(actor+'-attention')/f'f{i:03}.png')
        sheet.paste(img.crop((210,100,510,350)),((j%4)*300,j//4*250))
    sheet.save(f'docs/native/{actor}.png')
