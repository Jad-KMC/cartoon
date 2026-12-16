"""Compare native markers at identical points in the ongoing idle cycle."""
import json, shutil
from pathlib import Path
from probe import Rig
from transfer import socket
from matrix import base

def check(actor):
    rig=object.__new__(Rig)
    rig.path=base/'weights'/actor
    shutil.copytree(base/actor/'marker',rig.path,dirs_exist_ok=True)
    target=(325,400) if actor=='duck' else (510,455)
    def replay(weights,left=0):
        frames=[dict(locomotionState=0,reachLX=320,reachLY=450,reachLWeight=left,
                     reachRX=target[0],reachRY=target[1],reachRWeight=w) for w in weights]
        rig.capture(frames,'weight')
        return [socket(rig.path/f'weight{i:03}.png')[0] for i in range(len(weights))]
    neutral=replay([0]*9)
    full=replay([1]*9)
    weights=[0,0,.5,.5,1,1,.5,0,0]
    test=replay(weights)
    independent=replay(weights,1)
    for i,w in enumerate(weights):
        if not w:assert abs(test[i]-neutral[i])<1
        elif w==1:assert abs(test[i]-full[i])<1
        else:
            length=abs(full[i]-neutral[i])
            assert length>20 and all(.25*length<abs(p-test[i])<.8*length for p in (neutral[i],full[i]))
        assert abs(test[i]-independent[i])<1
    return dict(weights=weights,target=target,**{k:[[p.real,p.imag] for p in points] for k,points in
                [('neutral',neutral),('full',full),('test',test),('leftEnabled',independent)]})

if __name__=='__main__':
    result={a:check(a) for a in ('duck','koala')}
    Path('docs/native/matrix/weights.json').write_text(json.dumps(result,indent=1)+'\n')
