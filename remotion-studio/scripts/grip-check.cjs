// Run after --mode=probe --native-grip. No mock data are used for measurements.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const E=require('@wattle/performance-engine');
const {loadCapture}=require('../.rig/lib/capture-load');
const {ground}=require('../.rig/lib/rig');
const fixture=require('./grip-scene.json');
const scene=fixture.scenes[0];
const sample=Object.values(require('../../performance-engine/fixtures/results/handoff/results/duck.0.json').samples)[0];
const read=async file=>JSON.parse(fs.readFileSync('public/'+file));
async function check(){
  const {manifest:m,results:v}=await loadCapture(scene,30,12,read);
  const records=[...v.byPass.values()];
  assert.equal(records.length,3);
  const report={planId:m.planId,passes:{},errors:[],switchFrame:null,displayFrames:m.durationFrames};
  const points={duck:[],koala:[],touch:21,handoff:26,errorsPx:[]};
  for(const r of records){
    assert.ok(!r.mock && r.calibration.revision===m.probeCalibration[r.actor]);
    report.passes[r.pass]=Object.keys(r.samples).length;
    for(const s of Object.values(r.samples)){
      assert.deepEqual(Object.keys(s).sort(),Object.keys(sample).sort());
      assert.deepEqual(Object.keys(s.sockets.gripR).sort(),Object.keys(sample.sockets.gripR).sort());
      assert.ok(fs.existsSync('public/captures/'+scene.id+'/'+r.actor+'/'+s.file));
    }
  }
  const actors=['duck','koala'];
  const placement=a=>scene.characters[a][0];
  const h=m.handoffs[0];
  for(const actor of actors){
    for(const s of m.actors[actor].samples){
      const r=v.byPass.get(s.pass).samples[s.id];
      points[actor].push({ms:s.ms,sockets:r.sockets,ownership:r.ownership});
    }
  }
  for(let f=0;f<m.durationFrames;f++){
    const pose=E.propPose(v,h,f,placement,a=>ground[a],()=> 'gripR');
    const owners=actors.filter(a=>E.ownershipAt(v,a,'feather',f));
    assert.deepEqual(owners,[pose.owner]);
    assert.equal(pose.owner,f<65?'duck':'koala');
    if(pose.owner==='koala')report.switchFrame??=f;
    const ms=E.sampleAt(m,'duck',f).ms;
    if(ms>=h.contactMs&&ms<=h.transferMs){
      const [d,k]=actors.map(a=>E.gripWorld(E.socketAt(v,a,'gripR',f),placement(a),ground[a]));
      const error=Math.hypot(d.x-k.x-105,d.y-k.y);
      assert.ok(error<4);
      if(!report.errors.some(x=>x.ms===ms)){
        report.errors.push({ms,error});
        points.errorsPx.push(error);
      }
    }
  }
  assert.equal(report.errors.length,6);
  report.maxErrorPx=Math.max(...points.errorsPx);
  report.validation=E.validateResults(m,records).errors;
  assert.deepEqual(report.validation,[]);
  const broken=structuredClone(records);
  delete broken[0].calibration;
  assert.ok(E.validateResults(m,broken).errors.some(x=>x.includes('calibration')));
  console.log(JSON.stringify(report,null,2));
  fs.writeFileSync('../docs/native/manifest-review.json',JSON.stringify(report,null,2)+'\n');
  fs.writeFileSync('../build/native/measured.json',JSON.stringify(points));
}
check().catch(e=>{console.error(e);process.exitCode=1;});
