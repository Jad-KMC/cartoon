from transfer import *
n=48
touch=21
handoff=26
def solve():
    donor=render('duck',duckframes(n))
    # 80% size with a common floor. Grip points are 105 stage pixels apart.
    target=[complex(396,109)+.8*p-105 for p,r in donor]
    corr=0j
    for attempt in range(3):
        frames=[]
        for i in range(n):
            u=curve(i,7,touch)
            v=curve(i,handoff+1,44)
            at=target[min(i,handoff)]-complex(14,0)+corr
            dest=(1-v)*at+v*complex(456,466)
            p=complex(458,505)*(1-u)+u*dest
            frames.append(dict(locomotionState=0,reachRX=p.real,reachRY=p.imag,reachRWeight=curve(i,7,14)))
        recv=render('koala',frames,False)
        errors=[target[i]-recv[i][0] for i in range(touch,handoff+1)]
        print(attempt,errors,flush=True)
        if max(map(abs,errors))<3:break
        corr+=sum(errors)/len(errors)
    rig=configure('koala',False)
    rig.capture(frames)
    doc={'touch':touch,'handoff':handoff,'errorsPx':list(map(abs,errors))}
    for a,pts in [('duck',donor),('koala',recv)]:
        doc[a]=[dict(ms=round(i*1000/12),sockets=dict(gripR=dict(x=p.real,y=p.imag,rotation=r)),ownership=dict(feather=(i<handoff)==(a=='duck'))) for i,(p,r) in enumerate(pts)]
    (out/'contacts.json').write_text(json.dumps(doc,indent=1))
    if max(map(abs,errors))>4:raise ValueError('contact drift')
if __name__=='__main__':solve()
