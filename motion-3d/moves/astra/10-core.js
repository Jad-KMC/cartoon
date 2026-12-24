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
 },({B},t,k)=>wing(k,curl,B(.52,1.46,2.43,3.22)),{e:[.32,.84,2.97],t:[-.13,.57,.04]})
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
  move(id,title,[scene],4.4,(k,p)=>{
   const item=kind==='picture'?p.group():typeof p[kind]==='function'?p[kind]():p.leaf(kind)
   if(kind==='picture')item.add(at(p.board(),[-.225,-.025,0]))
   if(h>0)k.box(ground[0]-.116,0,ground[2]+.082,.42,h,.42,h<.2?0xb59368:0x589793)
   extra?.(k,p)
   return {item}
  },({blink},t,k)=>{
   const {target,grip,low,a,track}=path(t,k)
   const look=mix([0,d?1:.78,2],target,1-(1-track)**3)
   if(d)return {d:{...paw(target,a,.06+.65*grip),...bend(low*(h>.2?.26:.89)),look,lid:blink(.41,3.57),head:[0,0,.055*low]}}
   return {p:{look,crouch:low*(h>.16?.42:1),lean:.19*low,roll:.09*low,handR:{open:a*(1-grip),close:.85*grip},lid:blink(.35,3.56),brow:.44*grip}}
  },(_,t,k,b)=>{
   const {target,a,u,contact}=path(t,k)
   if(!d)wing(k,target,a)
   at(b.item,mix(ground,hand(k,who),contact),mix(rot,turn,u))
  },{e:[-1.28,d?1.43:1.06,d?3.82:2.82],t:[-.15,d?.71:.54,.08]})
 }
 transfer('P3d','Pick up the pencil',12,'pencil',[-.366,.424,.233],[-.31,.69,.398],[0,0,1.57],[.18,0,.45],.41)
 transfer('P3d-bark','Bark from the bank',5,'bark',[-.343,.202,.207],[-.32,.504,.35],[0,Math.PI,0],[0,2.76,-.14],.168)
 transfer('P3d-net','Lift the long handle',6,'net',[-.39,.369,.29],[-.358,.572,.389],[0,3.14,0],[0,3.43,.29],.35,false,k=>k.box(-.96,0,.29,.44,.23,.41,0x589793))
 transfer('P3p','Find the drawing',3,'picture',[-.332,.355,.109],[-.37,.531,.108],[0,0,0],[.04,.38,-.095],.17)
 transfer('P3p-green','Green leaf from a low root',8,'green',[-.233,.203,.075],[ -.34,.502,.134],[1.77,0,.78],[.13,0,.58],.159)
 transfer('P3p-red','Lift the red leaf free',4,'red',[-.332,.355,.109],[-.374,.48,.107],[1.69,0,.72],[-.22,.1,.87],.319)
 function cushion(k){k.cushion(-.572,.35,.356,.57)}
 transfer('P3p-out','Retrieve the hidden board',12,'picture',[-.332,.355,.109],[-.367,.564,.101],[0,0,0],[-.16,.18,-.08],.17,false,cushion)
})()
