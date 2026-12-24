// Two worked examples, one per character. Copy their shape.
defineMove({id:'A1p',list:'claude',who:'p',title:'Waddle walk',scenes:[1,3,4,7,11],dur:4.6,
 setup:k=>({w:k.walk({who:'p',path:[[-1.15,0],[1.0,0]],t0:.5,step:.23,yaw0:.5,yaw1:.35})}),
 cam:{e:[0,.95,4.6],t:[0,.55,0]},
 pose(t,k,b){const {ss}=k;return {p:{...k.waddle(b.w,t),look:[ss(t,3.4,3.7)*.6+1.2,.75,2.2],lid:k.blinkAt(t,.3,2.2,4.1)}}}})
defineMove({id:'P9d',list:'astra',who:'d',title:'Wave',scenes:[13],dur:3.6,
 cam:{e:[0,1.05,4.4],t:[0,.80,0]},
 pose(t,k){const {bump,lerp}=k,u=bump(t,.4,.85,2.5,3.0),h=Math.sin((t-.6)*8)*u;return {d:{look:[0,1.05,4.4],L:[lerp(1.62,2.24+.08*h,u),lerp(-3.22,-1.06,u),lerp(-.24,.56,u)+.9*Math.sin(Math.PI*u)*.4],LP:[lerp(.4,1,u),lerp(-.2,-1,u),lerp(-1,-.2,u)],LT:[0,lerp(.85,Math.PI-.35,u),.24*h],spread:.8*u,chest:[0,0,.05*u],head:[0,0,-.09*u],open:.3*bump(t,.8,1.0,1.8,2.2),wide:.5*u,brow:.5*u,lid:k.blinkAt(t,.35,3.2)}}}})
