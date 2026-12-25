// Play, scrub and look around, on World Studio's own buttons. The film is made from this same S08.show(frame), so the page and the film cannot differ.
window.runStudio=async WS=>{
const S=await startScene(WS),{canvas,R,T,cam,V}=WS,LAST=S.LAST,F=30;window.WS=WS
const $=id=>document.getElementById(id),fresh=id=>{const a=$(id),b=a.cloneNode(true);a.replaceWith(b);return b} // a copy without the old page's own listeners
const [play,prev,next,seek,rate,loop,save,back,film,wide,other,look,cc]=['playWalk','prevWalk','nextWalk','seekWalk','speedWalk','loopWalk','saveWalk','restoreWalk','storyWalk','wideWalk','otherWalk','freeWalk','subtitles'].map(fresh)
document.title='World Studio · Where’s yellow? · 3D';document.querySelector('#mast a').href='Wheres-yellow-3D.mp4';seek.max=LAST;$('sprigMode')?.remove();film.textContent='Film camera'
const near=(name,w)=>{const b=document.createElement('button');b.textContent=name;look.before(b);b.onclick=()=>{const q=(w==='p'?S.E.k.dippaHead():S.E.k.dozloHead()).toArray();q[1]-=.2;view(b,{e:[q[0]-.35,q[1]+.35,q[2]+(w==='p'?2.7:3.4)],t:q,fov:25})};return b}
const css=document.createElement('style');css.textContent='body #view{position:relative!important;width:min(100vw,calc((100dvh - 236px)*1.77778))!important}body #view #captionLine{position:absolute!important;bottom:4%!important}#shots{display:flex!important;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 9px 9px}#shots button{padding:4px 11px;font-size:13px}';document.head.append(css)
const shots=document.createElement('nav');shots.id='shots';shots.setAttribute('aria-label','Go to a shot');shots.style.order=getComputedStyle($('tools')).order;$('tools').after(shots);$('view').append($('captionLine'))
let f=0,run=false,free=null,on=film,t0=0,f0=0,dirty=true,captions=true,saved=null
const audio=new Audio('Guide.wav');audio.preload='auto'
const names=['Hug','Treasures','In the satchel','Now yellow','Off we go','Something yellow','The bee','Letting go','To the sprig','A leaf','Other side','Still green','Can you see?','Behind me?']
const jumps=S.SHOTS.map((q,i)=>{const b=document.createElement('button');b.textContent=names[i];b.onclick=()=>{go(q[0]);view(film,null)};shots.append(b);return b})
// which approved move is playing
const ACTS=[[0,'Dozlo hugs the tree (P26d, E10d)'],[90,'Dippa counts her treasures (P21p)'],[234,'Dippa notices something yellow (H11p)'],[300,'Dippa waddles (A1p), Dozlo walks (A10d)'],[384,'Dippa sees the wattle'],[440,'Dippa pulls the wattle close (P1p)'],[636,'Dippa lets it spring back (P4p)'],[766,'Dippa waddles (A1p), Dozlo walks (A10d)'],[930,'Dippa picks the leaf (P3p)'],[1047,'Dippa turns the leaf over (P16p)'],[1268,'They wait (B4p, B4d)'],[1312,'Dippa asks us and listens (H5p)'],[1484,'Dippa looks for her own tail (H14p)']]
const go=x=>{f=Math.max(0,Math.min(LAST,Math.round(x)));if(run)begin();dirty=true}
const begin=()=>{t0=performance.now();f0=f;audio.playbackRate=+rate.value;audio.currentTime=f/F;audio.play().catch(()=>{})}
const stop=()=>{run=false;audio.pause();dirty=true}
const view=(b,c)=>{free=c;on=b;dirty=true}
const render=()=>{S.show(f,free);seek.value=f;$('counter').textContent=`${(f/F).toFixed(2)} s / ${((LAST+1)/F).toFixed(1)} s`;play.textContent=run?'Pause':'Play';$('hintWalk').textContent=ACTS.filter(a=>a[0]<=f).pop()[1]
 const l=captions&&S08_CAPTIONS.find(l=>f>=l.start&&f<l.end);$('captionLine').textContent=l?l.text:'';$('captionLine').style.visibility=l?'visible':'hidden'
 for(const b of [film,wide,other,dippa,dozlo,look])b.classList.toggle('active',b===on);const i=S.shotAt(f);jumps.forEach((b,j)=>b.classList.toggle('active',j===i))}
const tick=()=>{if(run){const a=!audio.paused&&audio.readyState>2?audio.currentTime*F:f0+(performance.now()-t0)*F/1000*+rate.value,n=Math.min(LAST,Math.floor(a));if(n!==f){f=n;dirty=true}if(f>=LAST){if(loop.checked){f=0;begin()}else stop()}}if(dirty){dirty=false;render()}requestAnimationFrame(tick)}
const toggle=()=>{if(run)return stop();if(f>=LAST)f=0;run=true;begin();dirty=true}
play.onclick=toggle;prev.onclick=()=>{stop();go(f-1)};next.onclick=()=>{stop();go(f+1)};seek.oninput=()=>go(+seek.value);rate.onchange=()=>{if(run)begin()}
cc.onclick=()=>{captions=!captions;cc.textContent=captions?'CC ✓':'CC';dirty=true}
film.onclick=()=>view(film,null);wide.onclick=()=>view(wide,{e:[6.6,2.1,10.2],t:[6.6,.95,1.8],fov:30});other.onclick=()=>view(other,{e:[6.2,1.9,-3.2],t:[6.3,.8,1.8],fov:38})
const dippa=near('Dippa','p'),dozlo=near('Dozlo','d')
const spin=fn=>{const c=free??S.camera(f),n={e:[...c.e],t:[...c.t],fov:c.fov};fn(n);n.e[1]=Math.max(n.e[1],S.E.terrain(n.e[0],n.e[2])+.08);view(look,n)}
look.onclick=()=>spin(()=>{})
save.onclick=()=>{const c=free??S.camera(f);saved={...c,f}};back.onclick=()=>{if(saved){go(saved.f);view(look,{e:[...saved.e],t:[...saved.t],fov:saved.fov})}}
// drag to orbit, shift-drag or right-drag to slide, scroll to zoom
let drag=null;const box=$('view'),only=fn=>e=>{e.stopImmediatePropagation();e.preventDefault();fn(e)},listen=(n,fn)=>box.addEventListener(n,only(fn),{capture:true,passive:false})
listen('contextmenu',()=>{});listen('pointerdown',e=>{drag=[e.clientX,e.clientY,e.button||e.shiftKey];box.setPointerCapture?.(e.pointerId)});for(const n of ['pointerup','pointercancel'])listen(n,()=>drag=null)
listen('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag[0]=e.clientX;drag[1]=e.clientY
 spin(c=>{const v=c.e.map((x,i)=>x-c.t[i]),r=Math.hypot(...v),a=Math.atan2(v[0],v[2]),b=Math.asin(v[1]/r);if(drag[2]){const s=r*.0011,X=[-dx*s*Math.cos(a),dy*s,dx*s*Math.sin(a)];c.e=c.e.map((x,i)=>x+X[i]);c.t=c.t.map((x,i)=>x+X[i])}
  else{const A=a-dx*.006,B=Math.max(-.25,Math.min(1.45,b+dy*.005));c.e=[c.t[0]+r*Math.cos(B)*Math.sin(A),c.t[1]+r*Math.sin(B),c.t[2]+r*Math.cos(B)*Math.cos(A)]}})})
listen('wheel',e=>spin(c=>{const v=c.e.map((x,i)=>x-c.t[i]),r=Math.hypot(...v),q=Math.max(.6,Math.min(14,r*Math.exp(e.deltaY*.0012)))/r;c.e=c.t.map((x,i)=>x+v[i]*q)}))
addEventListener('keydown',e=>{const k=e.key;if(k!==' '&&k!=='ArrowLeft'&&k!=='ArrowRight')return;e.preventDefault();e.stopImmediatePropagation();if(k===' ')toggle();else{stop();go(f+(k==='ArrowLeft'?-1:1))}},true)
S.go=go;S.state=()=>({f,run,free:!!free});window.S08=S
if(!location.hash.includes('still')){R.setPixelRatio(1);R.setSize(1600,900,false);cam.aspect=16/9;requestAnimationFrame(tick)}}
