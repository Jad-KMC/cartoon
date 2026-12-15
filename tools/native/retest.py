from transfer import *
report={}
for a in pins:
    report[a]={}
    rig=Rig(a,'reach')
    rig.reach();rig.save()
    # A shared command cadence is important when testing release.
    frames=[]
    for i in range(36):
        w=curve(i%18,2,7)-curve(i%18,10,15)
        frames.append(dict(locomotionState=(7 if a=='duck' else 3) if i<18 else 1,
            reachLX=258-17*w,reachLY=513-65*w,reachRX=435+45*w,reachRY=513-77*w,
            reachLWeight=w if i<18 else w*.7,reachRWeight=w*.8 if i<18 else w))
    rig.capture(frames)
    command=(rig.path/'commands.txt').read_text()
    import re
    (rig.path/'control.txt').write_text(re.sub(r'(data reach[LR]Weight=).*',r'\g<1>0',command).replace('screenshot f','screenshot b'))
    rig.call(['rive','.','--commands=control.txt'])
    for i in [0,8,15,16,17,26,33,34,35]:
        c,b=[np.asarray(Image.open(rig.path/f'{q}{i:03}.png')) for q in 'fb']
        count=int(np.any(c!=b,axis=2).sum())
        delta=int(abs(c.astype(int)-b.astype(int)).max())
        report[a][i]=dict(changed=count,maxChannelDelta=delta)
        if i in [8,26]:assert count>1000
        else:assert delta<=1
(out/'reach.json').write_text(json.dumps(report,indent=2)+'\n')
