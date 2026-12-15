import {gripWorld,ownershipAt,propPose,sampleAt,socketAt} from '@wattle/performance-engine';
import type {ValidatedResults} from '@wattle/performance-engine';
import type {CharacterId,EpisodeScene} from '../types/episode';
import {ground} from './rig';

// Source pixel coordinates on each painted prop, koala end first.
const anchors = {feather:[[19,146],[84,56]],daisy:[[96,154],[87,209]]};
export function transferFrame(scene:EpisodeScene,v:ValidatedResults,frame:number,delta:number[],mirror=false){
  const m=v.manifest, h=m.handoffs[0];
  const place=(a:CharacterId)=>{
    const key=scene.characters[a][0];
    return mirror?{...key,x:1280-key.x,flipX:true}:key;
  };
  const {owner}=propPose(v,h,frame,place,a=>ground[a],()=> 'gripR');
  if(scene.props?.length!==1 || scene.props[0].id!==h.prop) throw Error('Expected one shared sprite');
  const grips=(['koala','duck'] as const).map(a=>{
    const s=sampleAt(m,a,frame),r=v.byPass.get(s.pass)?.samples[s.id];
    if(ownershipAt(v,a,h.prop,frame)!==(a===owner))throw Error('Competing or missing owner');
    if(r?.visible?.[h.prop]!==false)throw Error('Duplicate or unknown native sprite');
    const grip=gripWorld(socketAt(v,a,'gripR',frame),place(a),ground[a]);
    return {...grip,a,placement:place(a),closed:s.data.closedGrip,scale:place(a).scale??1,ms:s.ms};
  });
  const [k,d]=grips,[dx,dy]=delta;
  const error=Math.hypot(d.x-k.x-(mirror?-dx:dx),d.y-k.y-dy);
  if(k.ms>=h.contactMs&&k.ms<=h.transferMs&&
     (error>=4||!Number.isFinite(error)||k.closed!==1||d.closed!==1))throw Error('Unreachable or open contact');
  const [p,q]=anchors[h.prop as keyof typeof anchors];
  const sx=q[0]-p[0], sy=q[1]-p[1];
  const scale=Math.hypot(dx,dy)/Math.hypot(sx,sy);
  const t=k.ms/1000;
  const ease=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)};
  // Settle before double contact, then turn gently into the recipient's grip.
  const rotation=Math.atan2(dy,dx)-Math.atan2(sy,sx)
    +.20*(1-ease((t-.67)/.98))-.28*ease((t-2.42)/1.25);
  const anchor=owner==='duck'?q:p;
  const holding=owner==='duck'?d:k;
  // Pin the initial prop to the measured pickup location while the giver approaches.
  const pickupFrame=18; // First display frame of the 583 ms closing key at 30 fps.
  const pickup=sampleAt(m,owner,pickupFrame);
  const pos=k.ms<pickup.ms?gripWorld(socketAt(v,owner,'gripR',pickupFrame),place(owner),ground[owner]):holding;
  return {grips,owner,error,ms:k.ms,anchor,scale,rotation,x:pos.x,y:pos.y};
}
