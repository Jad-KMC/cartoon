// Second round, after Todd's notes of Dec 24. This folder loads last, so a move here replaces the one with the same id.
// Rules: palms and the insides of wings face the middle of the body; nothing passes through anything; heads glide (headEase); one finger points.
window.R2=(()=>{const {sin,cos,PI,max,min}=Math
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u),nrm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},add=(a,b)=>a.map((x,i)=>x+b[i]),dir=(a,b,u)=>nrm(mix(nrm(a),nrm(b),u))
const beat=(t,k)=>({S:(a,b)=>k.ss(t,a,b),B:(...x)=>k.bump(t,...x),K:(...x)=>k.keys(t,x),blink:(...x)=>k.blinkAt(t,...x)})
// a small weight shift and arm settle so the arm that is not working still lives
const idleL=(t,u)=>({L:[1.62+.03*sin(t*1.3),-3.20,-.10+.10*u+.03*sin(t*1.1)],LT:[.06*u,.85,0],curlL:.24})
const redo=(id,o)=>{const m=MOVES.find(x=>x.id===id);if(!m)console.error('no move to replace: '+id);defineMove({...m,after:undefined,setup:undefined,round:2,...o})}
return {mix,nrm,add,dir,beat,idleL,redo}})()
