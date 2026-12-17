import {gripWorld,ownershipAt,propPose,sampleAt,socketAt} from '@wattle/performance-engine';
import type {ValidatedResults} from '@wattle/performance-engine';
import type {CharacterId,EpisodeScene} from '../types/episode';
import {ground} from './rig';

import anchors from '../grip-anchors.json';

function ease(t:number,a:number,b:number){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

export function transferFrame(scene:EpisodeScene,v:ValidatedResults,frame:number,mirror=false){
  const m=v.manifest,h=m.handoffs[0],support=h.support;
  if(!support?.setDown || scene.props?.length!==1 || scene.props[0].id!==h.prop)throw Error('Expected one shared sprite and support');
  const art=anchors[h.prop as keyof typeof anchors];
  const place=(a:CharacterId)=>scene.characters[a][0];
  const {owner,pose}=propPose(v,h,frame,place,a=>ground[a],()=> 'gripR');
  const grips=(['koala','duck'] as const).map(a=>{
    const s=sampleAt(m,a,frame),r=v.byPass.get(s.pass)?.samples[s.id];
    if(ownershipAt(v,a,h.prop,frame)!==(a===owner))throw Error('Competing or missing owner');
    if(r?.visible?.[h.prop]!==false)throw Error('Duplicate or unknown native sprite');
    const key=Array.from({length:9},(_,k)=>k).filter(k=>s.data['gripKey'+k]===1);
    if(key.length!==1)throw Error('Expected one grip drawing');
    const grip=gripWorld(socketAt(v,a,'gripR',frame),place(a),ground[a]);
    return {...grip,a,placement:place(a),key:key[0],scale:(place(a).scale??1)*(s.data.wingScale??1),ms:s.ms};
  });
  const [k,d]=grips,ms=k.ms;
  const boundary=m.actors[h.from]!.frames.findIndex((_,i)=>sampleAt(m,h.from,i).ms>=h.transferMs);
  const angle=(a:CharacterId,f:number)=>socketAt(v,a,'gripR',f).rotation;
  // A compliant grip follows the donor. Rebase at transfer so changing owners
  // does not rotate the sprite. Return it to horizontal on the tabletop.
  const turn=owner==='world'?pose.rotation:ms<h.transferMs?
    .22*(angle(h.from,frame)-.55)*ease(ms,1167,1667):
    .22*(angle(h.from,boundary)-.55+angle(h.to,frame)-angle(h.to,boundary))*
      (1-ease(ms,h.transferMs,support.setDown.ms-83));
  const dx=art.span*Math.cos(turn),dy=art.span*Math.sin(turn);
  const error=Math.hypot(d.x-k.x-dx,d.y-k.y-dy);
  if(ms>=h.contactMs&&ms<=h.transferMs&&
     (error>=4||!Number.isFinite(error)||k.key!==8||d.key!==8))throw Error('Unreachable or open contact');
  const x=pose.x-(owner==='duck'?dx:0),y=pose.y-(owner==='duck'?dy:0);
  const [sx,sy]=art.duck.map((c,i)=>c-art.koala[i]);
  const table=support.pickup.y+art.bottom;
  const bottom=art.edge.map(([u,v])=>({x:x+u*Math.cos(turn)-v*Math.sin(turn),
    y:y+u*Math.sin(turn)+v*Math.cos(turn)})).reduce((a,b)=>a.y>b.y?a:b);
  const gap=table-bottom.y;
  if(gap< -1 || (owner==='world'&&Math.abs(gap)>.01))throw Error('Invalid support contact '+gap);
  const reflect=(x:number)=>mirror?1280-x:x;
  return {grips:grips.map(g=>mirror?{...g,x:reflect(g.x),rotation:Math.PI-g.rotation,
    placement:{...g.placement,x:reflect(g.placement.x),flipX:true}}:g),
    shadowX:reflect(bottom.x),owner,error,ms,anchor:art.koala,scale:art.span/Math.hypot(sx,sy),table,gap,
    rotation:turn-Math.atan2(sy,sx),x:reflect(x),y,tip:[reflect(x+dx),y+dy]};
}
