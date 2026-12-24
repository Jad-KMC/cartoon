;(()=>{
 const {move,at,wing,mix,hand,paw,bend,add}=Astra
 const curl=[-.326,.407,.117]
 move('P1p','A finger on the curl',[3,12],3.9,(k,p)=>{
  const board=at(p.board(),[-.37,.407,.227],[0,1.42,0])
  k.box(-.37,0,.23,.07,.247,.35)
  return {board}
 },({B,blink})=>{
  const u=B(.49,1.36,2.48,3.23)
  return {p:{look:mix([0,.83,2],curl,B(.17,.59,2.74,3.23)),roll:.02*u,brow:.6*u,handR:{open:.5*u},lid:blink(.39,2.85)}}
 },({B},t,k)=>wing(k,curl,B(.52,1.46,2.43,3.22)),{e:[.78,.84,2.97],t:[-.13,.57,.04]})
 // One path, reversed for setting down. Keep the grip stationary while the fingers close.
 function transfer(id,title,scene,kind,ground,lift,rot,turn,h,down=false,extra){
  const d=id.split('-')[0].endsWith('d'),who=d?'d':'p'
  const clock=t=>down?4.4-t:t
  function path(t,k){
   const {B,S}=Astra.beat(clock(t),k),u=S(1.96,3.17),a=S(.53,1.49)
   const target=mix(ground,lift,u)
   target[1]+=.034*Math.sin(Math.PI*u)+.045*B(.55,1.06,1.06,1.52)
   const grip=S(1.52,1.89),low=B(.38,1.4,2.01,3.09)
   return {target,grip,low,a,u,track:S(.1,.55)*(1-S(3.25,3.76)),contact:S(1.78,1.96)}
  }
  move(id,title,[scene],down?5:4.4,(k,p)=>{
   const item=['picture','bark','net'].includes(kind)?p.group():typeof p[kind]==='function'?p[kind]():p.leaf(kind)
   if(kind==='picture')item.add(at(p.board(),[-.225,-.025,0]))
   if(kind==='bark')item.add(at(p.bark(),[-.103,0,0]))
   if(kind==='net')item.add(at(p.net(),[-.166,0,0]))
   if(h>0)k.box(ground[0]-.116,0,ground[2]+(extra===cushion?-.025:.082),.42,h,extra===cushion?.118:.42,h<.2?0xb59368:0x589793)
   extra?.(k,p)
   return {item}
  },({blink},t,k)=>{
   const {target,grip,low,a,track}=path(t,k)
   const look=mix([0,d?1:.78,2],target,1-(1-track)**3)
   if(d)return {d:{...paw(target,a,.06+.65*grip),...bend(low*(h>.2?.26:.89)),look,lid:blink(down?3.61:.92),head:[0,0,.055*low]}}
   return {p:{look,crouch:low*(h>.18?.42:1),lean:.19*low,roll:.09*low,handR:{open:a*(1-grip),close:.85*grip},lid:blink(down?3.57:.84),brow:.09*grip,wR:{reach:target,k:a,max:1.04,face:[-.12,.24,1],roll:.74}}}
  },(_,t,k,b)=>{
   const {target,a,u,contact}=path(t,k)
   if(!d){
    // Preserve the wing's volume through the lift. Only match length while planted.
    const W=k.duck.userData.rig.wing[-1]
    W.scale.setScalar(1+(W.scale.x-1)*k.bump(clock(t),1.16,1.52,1.97,2.31))
    W.updateMatrixWorld(true)
   }
   at(b.item,mix(ground,hand(k,who),contact),mix(rot,turn,kind==='pencil'?k.ss(u,.18,1):u))
  },{e:[-1.28,d?1.43:1.06,d?3.82:2.82],t:[-.15,d?.71:.54,.08]})
 }
 transfer('P3d','Pick up the pencil',12,'pencil',[-.366,.424,.233],[-.31,.69,.398],[0,0,1.57],[.18,0,.45],.41)
 transfer('P3d-bark','Bark from the bank',5,'bark',[-.398,.202,.239],[-.32,.504,.35],[0,Math.PI,0],[0,2.73,-.26],.168)
 transfer('P3d-net','Lift the long handle',6,'net',[-.39,.369,.312],[-.358,.572,.43],[0,3.14,0],[0,3.29,.135],.35,false,k=>k.box(-.94,0,.29,.39,.23,.41,0x589793))
 transfer('P3p','Find the drawing',3,'picture',[-.332,.355,.109],[-.368,.476,.102],[0,0,0],[.04,.38,-.095],.17)
 transfer('P3p-green','Green leaf from a low root',8,'green',[-.233,.215,.075],[ -.34,.502,.134],[1.77,0,.78],[.13,0,.58],.171)
 transfer('P3p-red','Lift the red leaf free',4,'red',[-.332,.355,.109],[-.374,.48,.107],[1.69,0,.72],[-.22,.1,.87],.319)
 function cushion(k){k.cushion(-.572,.372,.332,.55)}
 transfer('P3p-out','Retrieve the hidden board',12,'picture',[-.332,.355,.109],[-.37,.513,.105],[0,0,0],[-.16,.18,-.08],.17,false,cushion)
 transfer('P4d','Put the pencil down',3,'pencil',[-.366,.424,.233],[-.31,.69,.398],[0,0,1.57],[.18,0,.45],.41,true)
 transfer('P4d-bark','Bark on the bank',5,'bark',[-.398,.202,.239],[-.32,.504,.35],[0,Math.PI,0],[0,2.73,-.26],.168,true)
 transfer('P4d-twig','Balance the forked twig',5,'twig',[-.397,.252,.22],[-.32,.58,.35],[0,0,1.57],[.11,0,.35],.168,true,(k,p)=>at(p.bark(),[-.512,.202,.22]))
 transfer('P4p','Slip it behind the cushion',3,'picture',[-.332,.355,.109],[-.37,.513,.105],[0,0,0],[-.16,.18,-.08],.17,true,cushion)
 const root=[-.999,.642,.092]
 const tip=a=>add(root,[.69*Math.cos(a),.69*Math.sin(a),0])
 function angle(t,k){return k.keys(t,[[0,-.22],[.7,-.22],[1.01,-.275],[1.28,-.25],[1.69,.21],[2.07,.095],[2.39,.143],[2.7,.119]])}
 move('P4p-release','Let the wattle spring back',[8],3.9,(k,p)=>{
  k.trunk(root[0],root[2],.077)
  return {sprig:p.branch(true)}
 },({S,B,blink},t,k)=>({p:{headK:.47,look:mix(tip(angle(t,k)),[0,.82,2],S(2.65,3.19)),handR:{close:.84*(1-S(1,1.28)),open:B(1,1.3,1.83,2.21)},lid:blink(1.51,2.9),jaw:.27*B(1.28,1.6,2.1,2.6)}}),
 ({S},t,k,b)=>{
  wing(k,add(tip(angle(Math.min(t,1.28),k)),[.004,0,.019]),1-S(1.31,2.2),-1,.89)
  at(b.sprig,root,[0,0,angle(t,k)])
 },{e:[-.4,.8,3.18],t:[-.374,.573,.03]})
 move('P1p-wattle','Reach for yellow',[8],3.5,(k,p)=>{
  k.trunk(root[0],root[2],.077)
  return {sprig:p.branch(true)}
 },({B,S,blink})=>({p:{headK:.47,look:mix([0,.84,2],tip(-.06),S(.18,.69)),brow:.64*S(.3,.74),handR:{open:B(.55,1.14,1.6,2.01),close:.81*S(1.6,2.02)},lid:blink(.43)}}),
 ({S},t,k,b)=>{
  const a=-.06-.16*S(2.04,2.86)
  wing(k,add(tip(a),[.004,0,.019]),S(.62,1.54),-1,.89)
  at(b.sprig,root,[0,0,a])
 },{e:[-.4,.8,3.18],t:[-.374,.573,.03]})
})()
