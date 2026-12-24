// Moves reworked after the overnight review. This folder loads last, so a move here replaces the one with the same id.
{const {sin,cos,PI,max}=Math
defineMove({id:'P26d',list:'astra',who:'d',title:'A long hug for the gum tree',scenes:[8],dur:6.4,note:'Made by Astra, then reworked by Claude so both arms go round the trunk.',
 setup(k){k.mesh(new k.T.CylinderGeometry(.085,.115,3.4,24),0xc9b899,k.root,0,1.7,.415);for(let i=0;i<6;i++){const m=k.mesh(new k.T.SphereGeometry(.03,12,8),0xab8969,k.root,.095*sin(i*2),.25+.31*i,.415+.095*cos(i*2));m.scale.set(.8,2.6,.8)}},
 cam:{e:[-3.3,1.25,2.5],t:[0,.80,.14]},
 pose(t,k){const {ss,bump}=k,o=ss(t,.7,1.4),h=ss(t,1.35,2.1),off=1-ss(t,4.7,5.3),dn=1-ss(t,5.2,5.9),a=o*dn,c=h*off,sq=bump(t,2.2,2.7,3.6,4.2),R=s=>[s*(.30-.225*c),.70+.05*sq,.40+.13*c];
  return {d:{reachL:R(1),reachR:R(-1),kL:a,kR:a,LP:[1,-.45,.1],RP:[-1,-.45,.1],LT:[0,.85-.85*a,-.3*a],RT:[0,-.85+.85*a,-.3*a],curlL:.12+.35*c,curlR:.12+.35*c,hip:[0,0,.12*c],hipR:[.09*c,0,.03*sq*sin((t-2.2)*2.6)],chest:[.06*c,0,0],head:[.02*c,-.95*c,.16*c],look:t<1.25?[0,1.5,.42]:t>5.1?[0,1.6,.42]:null,headK:.6,lid:max(ss(t,1.9,2.2)*(1-ss(t,4.4,4.7)),k.blinkAt(t,.5,5.6)),wide:.6*c,brow:.3*c,earL:-.25*c,earR:-.25*c}}}})
}
