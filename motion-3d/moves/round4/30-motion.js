;(()=>{const {redo,stride}=R4,{sin,cos,PI,abs,max,min,exp}=Math,of=id=>MOVES.find(m=>m.id===id)
// only the arms (and the turn of hips and chest that goes with them) change; everything else stays as Todd saw it
const PARTS=['hipR','chest','L','R','LT','RT','LP','RP','curlL','curlR'],arms=(k,w,t,m)=>{const s=stride(k,w,t,m);return Object.fromEntries(PARTS.map(p=>[p,s[p]]))}
{const m=of('A10d');redo('A10d',{note:'The arms swing about 30% less, stay lower, and the shoulders stay joined to the sweater.',pose(t,k,b){return {d:{...m.pose(t,k,b).d,...arms(k,b.w,t)}}}})}
{const m=of('A3d');redo('A3d',{note:'The arms swing about 30% less, stay lower, and the shoulders stay joined to the sweater. The little swing after he stops is smaller too.',
 pose(t,k,b){const {w}=b,a=m.pose(t,k,b).d,s=arms(k,w,t),q=t-w.t1,E=h=>q>h?exp(-(q-h)*2.6)*sin((q-h)*6.2):0,x=E(.02),f=E(.14),n=v=>[v[0],v[1]+.08*abs(f),v[2]+.22*x];return {d:{...a,...s,chest:a.chest,L:n(s.L),R:n(s.R)}}}})}
{const m=of('A12d');redo('A12d',{note:'Same calmer arms: about 30% less swing, close to his sides, shoulders joined to the sweater.',
 pose(t,k,{w}){const a=m.pose(t,k,{w}).d,s=stride(k,w,t,.8);return {d:{...a,L:s.L,R:s.R,LT:s.LT,RT:s.RT,LP:s.LP,RP:s.RP,curlL:s.curlL,curlR:s.curlR,spread:.15*w.at(t).env}}}})}
// the two walks together keep Todd's approved steps and spacing; Dozlo gets the new arms, swinging with the opposite leg
for(const id of ['A13d','A13p']){const m=of(id);redo(id,{note:'Dozlo has the new arms here too: each arm swings with the opposite leg, low and close to his sides.',
 pose(t,k,b){const a=m.pose(t,k,b);return {...a,d:{...a.d,...arms(k,b.a&&t<2.05?b.a:b.d,t)}}}})}
})()
