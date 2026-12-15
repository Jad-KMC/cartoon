const fs=require('node:fs'),assert=require('node:assert/strict');
const {loadCapture}=require('../.rig/lib/capture-load');
const {transferFrame}=require('../.rig/lib/transfer-frame');
const {sampleAt,validateResults}=require('@wattle/performance-engine');
const {fixture}=require('./matrix-fixture.cjs');
const specs=require('../src/matrix.json');
const read=async file=>JSON.parse(fs.readFileSync('public/'+file));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(p,a)=>a==='koala'?p:{x:p.tip[0],y:p.tip[1]};
const grip=(p,a)=>p.grips.find(g=>g.a===a);
const dir='../docs/native/matrix/';
const paths={};
async function check(name){
  const scene=fixture(name).scenes[0], {results:v,manifest:m}=await loadCapture(scene,30,12,read);
  const {prop,reverse}=specs[name];
  const [h]=m.handoffs;
  assert.equal(h.from,reverse?'koala':'duck');
  assert.equal(m.durationFrames,120);
  const sampleCount=[...v.byPass.values()].reduce((n,r)=>n+Object.keys(r.samples).length,0);
  assert.equal(sampleCount,96);
  for(const actor of [h.from,h.to]){
    const hash=require('node:crypto').createHash('sha256');
    for(const kind of ['beauty','marker']){
      const rml=fs.readFileSync('../build/native/matrix/'+actor+'/'+kind+'/scene.rml','utf8');
      hash.update(rml);
      for(const [,id] of rml.matchAll(/<ImageAsset [^>]*file="[^"]*(?:feather|daisy)[^"]*"[^>]*id="([^"]+)"/gi))
        assert.ok(!rml.includes('assetId="'+id+'"'),'Embedded prop in '+actor);
      if(actor==='duck'){
        assert.match(rml,/name="BlockOwnership" id="0:315" activeComponentId="0:316"/);
        assert.ok(!rml.includes('objectId="0:315"'));
      }
    }
    assert.equal(m.probeCalibration[actor],hash.digest('hex'),'Stale project '+actor);
  }
  const trace=JSON.parse(fs.readFileSync('../build/native/matrix/'+name+'.json'));
  for(const a of [h.from,h.to])for(const [i,s] of m.actors[a].samples.entries())
    for(const [k,value] of Object.entries(trace[a][i]))assert.equal(s.data[k],Number(value.toFixed(6)),'Stale trace '+name+' '+s.id+' '+k);
  const run=f=>transferFrame(scene,v,f);
  const frames=paths[name]=Array.from({length:120},(_,i)=>run(i));
  const contacts=new Map(),switches=[],restErrors=[];
  const {pickup,setDown}=h.support;
  const actorIds=[h.from,h.to];
  for(const [f,p] of frames.entries()){
    const mirror=transferFrame(scene,v,f,true);
    assert.ok(Math.abs(mirror.x+p.x-1280)<1e-6 && Math.abs(mirror.y-p.y)<1e-6);
    assert.ok(Math.abs(mirror.tip[0]+p.tip[0]-1280)<1e-6);
    for(const a of actorIds)assert.ok(Math.abs(grip(mirror,a).x+grip(p,a).x-1280)<1e-6);
    const owner=p.ms<pickup.ms||p.ms>=setDown.ms?'world':p.ms<h.transferMs?h.from:h.to;
    assert.equal(p.owner,owner);
    if(owner==='world'){
      const rest=p.ms<pickup.ms?pickup:setDown;
      assert.equal(dist(p,rest),0);
      assert.ok(Math.abs(p.gap)<.01);
      assert.equal(p.rotation,frames[0].rotation);
    }else assert.equal(grip(p,owner).key,8);
    if(p.ms>=h.contactMs&&p.ms<=h.transferMs){
      contacts.set(p.ms,p.error);
      assert.ok(p.gap>10);
    }
    if(p.ms>=333&&p.ms<=pickup.ms || p.ms>=setDown.ms&&p.ms<=3667){
      const a=p.ms<=pickup.ms?h.from:h.to;
      restErrors.push(dist(grip(p,a),point(p,a)));
    }
    if(f&&owner!==frames[f-1].owner){
      const movement=actorIds.map(a=>dist(point(p,a),point(frames[f-1],a)));
      assert.ok(Math.max(...movement)<4,name+' switch '+f+': '+movement);
      switches.push({frame:f,owner,movement});
    }
    for(const g of p.grips){
      const s=sampleAt(m,g.a,f);
      for(const file of [g.a+'/'+s.file,g.a+'_front'+g.key+'.png'])
        assert.ok(fs.existsSync('public/captures/'+scene.id+'/'+file));
      if(g.a===h.to&&p.ms<h.approachStartMs)assert.equal(s.data.reachRWeight,0);
    }
    assert.deepEqual(run((f*73)%120),frames[(f*73)%120]);
  }
  assert.equal(switches.length,3);
  assert.ok(Math.max(...restErrors)<4);
  assert.equal(contacts.size,6);
  for(const a of actorIds){
    const weights=m.actors[a].samples.map(s=>s.data.reachRWeight);
    assert.ok([0,.5,1].every(w=>weights.includes(w))&&weights.at(-1)===0);
    assert.ok(new Set(frames.map(p=>grip(p,a).key)).size>=5);
    assert.equal(grip(frames.at(-1),a).key,0);
  }
  const shared=frames.filter(p=>contacts.has(p.ms));
  const motion=actorIds.map(a=>Math.max(...shared.map(p=>dist(grip(shared[0],a),grip(p,a)))));
  assert.ok(Math.min(...motion)>1,name+' stationary contact '+motion);
  const clone=()=>validateResults(m,structuredClone([...v.byPass.values()])).results;
  const guard=(a,f,change,re)=>{
    const broken=clone(),s=sampleAt(m,a,f);
    change(broken.byPass.get(s.pass).samples[s.id]);
    assert.throws(()=>transferFrame(scene,broken,f),re);
  };
  guard(h.from,60,r=>delete r.sockets.gripR,/Missing socket/);
  guard(h.from,60,r=>r.visible[prop]=true,/Duplicate/);
  guard(h.from,60,r=>r.ownership[prop]=false,/owner/);
  guard(h.to,60,r=>r.ownership[prop]=true,/Competing/);
  guard(h.from,0,r=>r.ownership[prop]=true,/Competing/);
  guard(h.to,60,r=>r.sockets.gripR.x+=900,/Unreachable/);
  if(name==='daisy_low'){
    // Replay the original failed spacing (98 px instead of 50), with no retuning.
    guard('koala',60,r=>r.sockets.gripR.x-=48,/Unreachable/);
  }
  for(const props of [[],[...scene.props,...scene.props]])
    assert.throws(()=>transferFrame({...scene,props},v,60),/one shared/);
  const stale=structuredClone([...v.byPass.values()]);
  const donor=sampleAt(m,h.from,60);
  stale.find(r=>r.pass===donor.pass).samples[donor.id].sockets.gripR.x++;
  assert.ok(!validateResults(m,stale).results);
  await assert.rejects(loadCapture({...scene,title:'stale'},30,12,read),/Stale capture/);
  for(const change of [-10,10]){
    const bad=structuredClone(m);
    bad.handoffs[0].support.setDown.y+=change;
    assert.throws(()=>transferFrame(scene,{...v,manifest:bad},119),/support contact/);
  }
  return {planId:m.planId,revisions:m.probeCalibration,sampleCount,from:h.from,to:h.to,switches,
    contactY:frames[60].grips.map(g=>g.y),errorsPx:Object.fromEntries(contacts),motion,
    peak:Math.max(...contacts.values()),restPeak:Math.max(...restErrors),
    switchMotionPx:Math.max(...switches.flatMap(s=>s.movement))};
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
  for(const [base,shift] of [['feather_mid','shift_feather'],['return_feather','shift_return']]){
    const r=report[shift];
    r.responsePx=[r.from,r.to].map(a=>dist(grip(paths[base][53],a),grip(paths[shift][53],a)));
    assert.ok(r.responsePx.every(d=>d>3));
  }
  fs.mkdirSync(dir+'inputs',{recursive:true});
  for(const name in report)fs.copyFileSync('../build/native/matrix/'+name+'.json',dir+'inputs/'+name+'.json');
  fs.writeFileSync(dir+'report.json',JSON.stringify(report,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
