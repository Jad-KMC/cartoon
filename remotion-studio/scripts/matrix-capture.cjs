// Separate from the episode runner. Only the registered diagnostic scenes are accepted.
const {captureScene,preflight}=require('./capture.cjs');
const {matrixProbe}=require('./grip-probe.cjs');
const {checkManifest}=require('@wattle/performance-engine');
const {fixture}=require('./matrix-fixture.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const root='../build/native/matrix';
function run(name){
  const script=fixture(name),scene=script.scenes[0];
  preflight(scene);
  const grip=matrixProbe(root,name);
  const m=grip.prepare(script,'probe');
  assert.deepEqual(checkManifest(m),[]);
  captureScene(scene,m,grip);
  const dir='public/captures/'+scene.id;
  for(const actor of ['duck','koala'])for(let k=0;k<=8;k++){
    const file=actor+'_front'+k+'.png';
    fs.copyFileSync(root+'/'+file,dir+'/'+file);
  }
  fs.writeFileSync(dir+'/scene.json',JSON.stringify(scene,null,1));
  console.log('Captured',name);
}
if(require.main===module){
  const names=process.argv.slice(2);
  for(const name of names.length?names:Object.keys(require('../src/matrix.json')))run(name);
}
