const fs=require('node:fs'),assert=require('node:assert/strict');
const {loadCapture}=require('../.rig/lib/capture-load');
const {transferFrame}=require('../.rig/lib/transfer-frame');
const {sampleAt,validateResults}=require('@wattle/performance-engine');
const {fixture}=require('./matrix-fixture.cjs');
const specs=require('../src/matrix.json');
const read=async file=>JSON.parse(fs.readFileSync('public/'+file));
async function check(name){
  const scene=fixture(name).scenes[0], {results:v,manifest:m}=await loadCapture(scene,30,12,read);
  const {delta,prop,reverse}=specs[name];
  const [h]=m.handoffs;
  assert.equal(h.from,reverse?'koala':'duck');
  assert.equal(m.durationFrames,120);
  const sampleCount=[...v.byPass.values()].reduce((n,r)=>n+Object.keys(r.samples).length,0);
  assert.equal(sampleCount,96);
  const run=f=>transferFrame(scene,v,f,delta);
  const frames=Array.from({length:120},(_,i)=>run(i));
  const contacts=new Map();
  for(const [f,p] of frames.entries()){
    const mirror=transferFrame(scene,v,f,delta,true);
    assert.ok(Math.abs(mirror.x+p.x-1280)<1e-6 && Math.abs(mirror.y-p.y)<1e-6);
    assert.ok(Math.abs(mirror.error-p.error)<1e-6);
    assert.equal(p.owner,f<65?h.from:h.to);
    if(p.ms>=h.contactMs&&p.ms<=h.transferMs)contacts.set(p.ms,p.error);
    for(const g of p.grips){
      const s=sampleAt(m,g.a,f);
      assert.ok(fs.existsSync('public/captures/'+scene.id+'/'+g.a+'/'+s.file));
      assert.ok(g.closed===0||g.closed===1);
      assert.equal(g.closed+s.data.openGrip,1);
      if(f===0||f===119||f===18)assert.equal(g.closed,+(f===18?g.a===h.from:f===119&&g.a===h.to));
    }
    if(f<18)assert.deepEqual([p.x,p.y,p.rotation],[frames[0].x,frames[0].y,frames[0].rotation]);
    assert.deepEqual(run((f*73)%120),frames[(f*73)%120]);
  }
  assert.equal(contacts.size,6);
  const k=p=>p.grips[0], d=p=>p.grips[1];
  const jump=Math.hypot(frames[65].x-frames[64].x+(reverse?-1:1)*delta[0],frames[65].y-frames[64].y+(reverse?-1:1)*delta[1]);
  assert.ok(jump<4,'Owner switch jumps '+jump);
  const clone=()=>validateResults(m,structuredClone([...v.byPass.values()])).results;
  const guard=(change,re)=>{
    const broken=clone();
    const s=sampleAt(m,h.from,60);
    change(broken.byPass.get(s.pass).samples[s.id]);
    assert.throws(()=>transferFrame(scene,broken,60,delta),re);
  };
  guard(r=>delete r.sockets.gripR,/Missing socket/);
  guard(r=>r.visible[prop]=true,/Duplicate/);
  guard(r=>r.ownership[prop]=false,/owner/);
  const other=clone(),s=sampleAt(m,h.to,60);
  other.byPass.get(s.pass).samples[s.id].ownership[prop]=true;
  assert.throws(()=>transferFrame(scene,other,60,delta),/Competing/);
  assert.throws(()=>transferFrame(scene,v,60,[900,0]),/Unreachable/);
  if(name==='daisy_low')assert.throws(()=>transferFrame(scene,v,60,[35,14]),/Unreachable/);
  assert.throws(()=>transferFrame({...scene,props:[...scene.props,...scene.props]},v,60,delta),/one shared/);
  const at=frames[60];
  return {planId:m.planId,sampleCount,from:h.from,to:h.to,switchFrame:65,delta,
    contactY:[k(at).y,d(at).y],errorsPx:Object.fromEntries(contacts),
    peak:Math.max(...contacts.values()),switchMotionPx:jump};
}
(async()=>{
  const report={};
  for(const name of Object.keys(specs)){
    const r=report[name]=await check(name);
    console.log(name,r.peak.toFixed(2),r.switchMotionPx.toFixed(2),r.contactY.map(Math.round));
  }
  for(const prop of ['feather','daisy']){
    const ys=['low','mid','high'].map(h=>report[prop+'_'+h].contactY);
    for(const j of [0,1])assert.ok(ys[0][j]-ys[1][j]>12 && ys[1][j]-ys[2][j]>12);
  }
  fs.writeFileSync('../docs/native/matrix/report.json',JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
