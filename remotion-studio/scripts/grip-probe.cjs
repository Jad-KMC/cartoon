// Diagnostic only. The generated grip assemblies and the baked trace have to match this shot.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {PNG}=require('pngjs');
const E=require('@wattle/performance-engine');
const {adapters}=require('../.rig/lib/rig');
function probe(root,name){
  const matrix=name?JSON.parse(fs.readFileSync(path.join(root,name+'.json'))):null;
  const project=(actor,kind)=>path.join(root,actor,kind);
  function prepare(script,mode){
    assert.equal(mode,'probe','Native marker projects are probe-only');
    assert.deepEqual(script,name?require('./matrix-fixture.cjs').fixture(name):require('./grip-scene.json'),'Use a registered four-second grip fixture');
    const scene=script.scenes[0];
    // Bind only in this generated project. The production capability registry stays untouched.
    const contract=structuredClone(E.CONTRACT);
    const revisions={};
    for(const actor of ['duck','koala']){
      const hash=createHash('sha256');
      for(const kind of ['beauty','marker']){
        const text=fs.readFileSync(path.join(project(actor,kind),'scene.rml'),'utf8');
        hash.update(text);
        for(const name of ['reachRX','reachRY','reachRWeight']){
          assert.ok(text.includes('name="'+name+'"'));
          Object.assign(E.capability(actor,name,contract),{nativeProperty:name,status:'wired'});
        }
      }
      revisions[actor]=hash.digest('hex');
    }
    const {manifest:m,diagnostics}=E.plan(scene,{mode,adapters,contract,fps:script.fps,hz:script.steppedCharacterFps});
    assert.ok(m,JSON.stringify(diagnostics));
    m.probeCalibration=revisions;
    for(const actor of ['duck','koala']){
      const track=m.actors[actor];
      const trace=matrix?matrix[actor]:JSON.parse(fs.readFileSync(path.join(project(actor,'beauty'),'trace.json')));
      assert.equal(trace.length,track.samples.length);
      // Preserve the exact data-write order of the native reference calibration.
      for(const [i,s] of track.samples.entries()){
        assert.equal(s.ms,Math.round(i*1000/m.hz));
        const expected=actor==='duck'?['locomotionState','presentRad','beakPhoneme']:['locomotionState','reachRX','reachRY','reachRWeight'];
        if(name){
          expected.splice(0,expected.length,'locomotionState','reachRX','reachRY','reachRWeight');
          if(actor==='duck')expected.push('presentRad','wingScale','beakPhoneme');
          const keys=Array.from({length:9},(_,k)=>'gripKey'+k);
          expected.push(...keys);
          assert.equal(keys.filter(k=>trace[i][k]===1).length,1);
          assert.ok(keys.every(k=>[0,1].includes(trace[i][k])));
        }
        assert.deepEqual(Object.keys(trace[i]),expected);
        s.data=Object.fromEntries(Object.entries(trace[i]).map(([k,v])=>{
          assert.ok(Number.isFinite(v));return [k,Number(v.toFixed(6))];
        }));
        s.changed=expected.filter(k=>track.samples[i-1]?.data[k]!==s.data[k]);
      }
      for(const p of m.passes.filter(p=>p.actor===actor))
        track.commands[p.id]=E.serialize(track.samples.filter(s=>s.ms<p.toMs),ms=>ms>=p.fromMs);
    }
    m.planId=E.planIdOf(m);
    return m;
  }
  function socket(file,scale=1){
    const {width,height,data}=PNG.sync.read(fs.readFileSync(file));
    assert.equal(width,720);assert.equal(height,720);
    const marks=[[0,0,0],[0,0,0]];
    for(let i=0;i<data.length;i+=4){
      if(data[i+2]!==255||data[i]+data[i+1]!==255||![0,255].includes(data[i]))continue;
      const a=marks[data[i]===255?0:1],px=i/4;
      a[0]+=px%width+.5;a[1]+=Math.floor(px/width)+.5;a[2]++;
    }
    const [[x,y],[u,v]]=marks.map(([x,y,n])=>{
      assert.ok(n>=20*scale*scale&&n<=70*scale*scale,'Missing or ambiguous marker '+file);return [x/n,y/n];
    });
    assert.ok(Math.abs(Math.hypot(u-x,v-y)-24*scale)<1.4,'Invalid marker spacing');
    return {x,y,rotation:Math.atan2(v-y,u-x)};
  }
  function measure(m,pass,dir){
    const cwd=path.join(dir,'markers');
    fs.cpSync(project(pass.actor,'marker'),cwd,{recursive:true});
    const batch=m.actors[pass.actor].commands[pass.id];
    fs.writeFileSync(path.join(cwd,'commands.txt'),batch);
    const p=spawnSync('rive',['.','--commands=commands.txt'],{cwd,encoding:'utf8'});
    if(p.status!==0||/^err /m.test(p.stdout))throw p.error??Error(p.stdout+p.stderr);
    const h=m.handoffs[0],{prop}=h;
    return s=>{
      const gripR=socket(path.join(cwd,s.file),s.data.wingScale);
      if(matrix && pass.actor===h.from){
        const [x,y,angle]=matrix.donor[Math.round(s.ms*m.hz/1000)];
        const a=require('./matrix-fixture.cjs').fixture(name).scenes[0].characters[h.from][0];
        const p=E.gripWorld(gripR,a,require('../.rig/lib/rig').ground[h.from]);
        assert.ok(Math.hypot(p.x-x,p.y-y)<.01 && Math.abs(p.rotation-angle)<.001,'Stale donor replay at '+s.ms);
      }
      return {ownership:{[prop]:E.transferOwner(h,s.ms)===pass.actor},visible:{[prop]:false},sockets:{gripR}};
    };
  }
  return {prepare,project,measure};
}
module.exports={...probe(path.resolve(__dirname,'../../build/native/grip')),matrixProbe:probe};
