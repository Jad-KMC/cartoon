;(()=>{const {mix,nrm,add,dir,beat}=R2,{redo}=R3,{sin,PI,max}=Math,of=id=>MOVES.find(m=>m.id===id)
// the net from underneath: palm up, the thumb on the side of the ring
const under=g=>({...g,d:g.d.map(v=>-v),n:[0,1,.15],w:1.2,pole:[.9,-.75,-.4]})
{const m=of('P22d');redo('P22d',{note:'He holds the handle from underneath, palm up, while the net goes in behind the pebble and turns up with it.',pose(t,k,b){const d=m.pose(t,k,b).d;return {d:{...d,gripL:under(d.gripL)}}}})}
const sh=w=>({...w,sh:[-.045,0,.05],grip:{...w.grip,max:1.08}})
for(const id of ['P22d-lift','P22p']){const m=of(id);redo(id,{note:'The same heavy lift with a much calmer head: the effort is in her legs and wings. He holds the handle from underneath.',
 pose(t,k,b){const {S,B}=beat(t,k),a=m.pose(t,k,b),work=B(.6,.9,2.7,3.2),slow=work*sin(t*9);return {d:{...a.d,gripL:under(a.d.gripL),head:[0,0,0]},p:{...a.p,wL:sh(a.p.wL),wR:sh(a.p.wR),roll:.004*slow,crouch:.78*(1-S(1.3,2.95))+.008*slow,head:[.02*work,0,.012*slow],crown:[.02*slow,0,0]}}}})}
})()
