const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {PNG} = require('pngjs');

// Match the approved speech renderer's untimed Metal warmup. Keep scratch
// draws private to the capture process, including replays for later passes.
// Packet streams (Astra section 7) seed the opening beakPhoneme or carry it in a packet instead.
function nativeBatch(batch, seed) {
  const packed = [...batch.matchAll(/^data capturePacket=(.*)$/gm)].some(m =>
    JSON.parse(m[1]).some(([k, v]) => k === 'beakPhoneme' && v >= 7));
  if (!/^data beakPhoneme=(?:[7-9]|[1-9]\d+)$/m.test(batch) && !(seed?.beakPhoneme >= 7) && !packed) return batch;
  return batch.replace(/^advance 0ms\n/m, line => line + 'screenshot warmup.png\n'.repeat(6));
}

// Rive 1.14.1 clears the Metal target to opaque #1d1d1d. Render identical
// commands over two known backgrounds to recover straight RGBA, including shadows.
// packet = {seed} for the engine's packet timing: replay a capture copy patched by packet-fixture.cjs.
function capture(project, dest, batch, owner, packet) {
  const fixture = require('./packet-fixture.cjs');
  if (fixture.isPacket(batch, packet?.seed) && !packet?.seed) throw Error('Packet commands need the track\'s packetSeed');
  const names = [...batch.matchAll(/^screenshot (.+)$/gm)].map(m=>m[1]);
  if (!names.length || names.some(n=>!/^[-\w]+\.png$/.test(n))) throw Error('Expected local PNG names');
  let source = fs.readFileSync(path.join(project,'scene.rml'),'utf8');
  // walk-clock worked around the same per-write tick for the walk; packet timing makes it unnecessary.
  if (!packet && source.includes('name="waddle_walk"') && /^data locomotionState=1$/m.test(batch)) {
    const copy = spawnSync('python3', ['-I', path.join(__dirname, 'walk-clock.py')],
      {input:source, encoding:'utf8', maxBuffer:32*1024*1024});
    if (copy.status !== 0) throw copy.error ?? Error(copy.stderr);
    source = copy.stdout;
    batch = require('./walk-clock.cjs').clockBatch(batch);
  }
  const shadow = /<Shape [^>]*name="GroundShadow"[^>]*>[\s\S]*?<\/Shape>/;
  if (!shadow.test(source)) throw Error('Missing ground shadow');
  const tmp = fs.mkdtempSync(path.join(dest,'matte-'));
  try {
    fs.cpSync(path.join(project,'assets'),path.join(tmp,'assets'),{recursive:true});
    fs.copyFileSync(path.join(project,'rive.yaml'),path.join(tmp,'rive.yaml'));
    if (packet) {
      source = fixture.patchSource(source, packet.seed, batch);
      fixture.prepareDir(tmp);
    }
    fs.writeFileSync(path.join(tmp,'frames.txt'),nativeBatch(batch, packet?.seed));
    function replay(color) {
      const plate = '<Shape x="360" y="360" name="Matte"><Rectangle width="724" height="724"/><Fill><SolidColor colorValue="FF'+color+'"/></Fill></Shape>';
      fs.writeFileSync(path.join(tmp,'scene.rml'),source.replace(shadow,'$&'+plate));
      const run = spawnSync('rive',['.','--commands=frames.txt'],{cwd:tmp,encoding:'utf8',maxBuffer:32*1024*1024});
      if (run.error || run.status !== 0 || /^err /m.test(run.stdout))
        throw run.error ?? Error(run.stderr+'\n'+run.stdout);
      if (packet) fixture.checkRun(run.stdout, run.stderr);
    }
    for (const color of ['000000','FFFFFF']) {
      replay(color);
      for (const name of names) {
        const file = path.join(tmp,name);
        const black = file+'.black';
        if (color==='000000') {fs.renameSync(file,black); continue;}
        const img = PNG.sync.read(fs.readFileSync(black));
        const white = PNG.sync.read(fs.readFileSync(file));
        const b = img.data, w = white.data;
        if ([white,img].some(p=>p.width!==720 || p.height!==720) || b[0]!==0 || w[0]!==255)
          throw Error('Invalid matte '+name+' '+b[0]+' '+w[0]);
        for (let i=0;i<b.length;i+=4) {
          const r=w[i]-b[i], g=w[i+1]-b[i+1], blue=w[i+2]-b[i+2];
          if (Math.max(r,g,blue)-Math.min(r,g,blue)>5 || Math.min(r,g,blue)<-2)
            throw Error('Matte mismatch '+name+' '+i+' '+[r,g,blue]);
          const a=b[i+3]=Math.min(255,255-Math.round((r+g+blue)/3));
          for(let c=i;c<i+3;c++) b[c]=a ? Math.min(255,Math.round(b[c]*255/a)) : 0;
        }
        fs.writeFileSync(path.join(dest,name),PNG.sync.write(img));
      }
    }
    if (owner) require('./ownership.cjs').probe(tmp,dest,names,owner,replay);
  } finally {fs.rmSync(tmp,{recursive:true,force:true});}
}
module.exports = {capture,nativeBatch};
