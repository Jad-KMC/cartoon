"""Native rest and 4 s speaking sample with the approved painted bill."""
import sys
from probe import Rig,root,STUDIO,cue_at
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
    # --legacy rebuilds the PR 16 baseline exactly (12 Hz, A/B swapped); the default uses the studio table
    from cues import LEGACY_PROBE
    legacy='--legacy' in sys.argv
    values=LEGACY_PROBE['duck'] if legacy else STUDIO['duck']
    frames=[]
    for i in range(48):
        t=i/12-1
        v=next((values[c['value']] for c in cues if c['start']<=t<c['end']),1) if legacy else values[cue_at(cues,t)]
        frames.append(dict(locomotionState=0,beakPhoneme=v))
    rig.capture(frames)
    movie(rig.path,'bill-talk-legacy.mp4' if legacy else 'bill-talk.mp4',bench/'public/duck.wav')
if __name__=='__main__':run()
