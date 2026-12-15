"""Native rest and 4 s speaking sample with the approved painted bill."""
from probe import Rig,root
from compose import movie,bench,out
from PIL import Image
import json

def run():
    rig=Rig('duck','bill-talk')
    rig.save()
    rig.capture([dict(locomotionState=0,beakPhoneme=i) for i in [1,0,2,3]],'pose')
    sheet=Image.new('RGB',(1200,288))
    for i in range(4):
        frame=Image.open(rig.path/f'pose{i:03}.png')
        if i==0:frame.save(out/'bill-rest.png')
        sheet.paste(frame.crop((200,80,500,368)),(300*i,0))
    sheet.save(out/'bill-poses.png')
    cues=json.loads((bench/'out/duck.json').read_text())['mouthCues']
    values=dict(zip('XABCDEFGH',[1,0,1,2,2,3,3,4,4]))
    frames=[]
    for i in range(48):
        t=i/12-1
        v=next((values[c['value']] for c in cues if c['start']<=t<c['end']),1)
        frames.append(dict(locomotionState=0,beakPhoneme=v))
    rig.capture(frames)
    movie(rig.path,'bill-talk.mp4',bench/'public/duck.wav')
if __name__=='__main__':run()
