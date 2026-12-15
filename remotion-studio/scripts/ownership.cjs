const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require('pngjs');

// Reuse the exact timing and draw order of the beauty pass. In the temporary
// copy only, red tags the covering limb and green tags the held sprite.
function probe(tmp, dest, names, id, replay) {
  const prop = id === 'duck' ? 'prop_blue_triangle.png' : 'blue_feather.png';
  const limb = id === 'duck' ? ['wing_right.png','wing_arm_grip_thumb_front.png']
    : ['hand_relaxed.png','hand_grip_thumb_front.png'];
  const assets = path.join(tmp,'assets');
  for (const name of [prop,...limb]) fs.accessSync(path.join(assets,name));
  for (const name of fs.readdirSync(assets).filter(n=>n.endsWith('.png'))) {
    const file = path.join(assets,name);
    const img = PNG.sync.read(fs.readFileSync(file));
    for (let i=0;i<img.data.length;i+=4) {
      img.data[i] = limb.includes(name) ? 255 : 0;
      img.data[i+1] = name===prop ? 255 : 0;
      img.data[i+2] = 0;
    }
    fs.writeFileSync(file,PNG.sync.write(img));
  }
  replay('000000');
  const ownership = {};
  for (const name of names) {
    const mask = PNG.sync.read(fs.readFileSync(path.join(tmp,name)));
    const img = PNG.sync.read(fs.readFileSync(path.join(dest,name)));
    let pixels = 0;
    for (let i=0;i<img.data.length;i+=4) {
      // Ignore the translucent brown ground shadow (all channels below 64).
      if (mask.data[i+1]>128) pixels++;
      // Keep both the gripping limb and its prop in front of any support.
      const coverage = mask.data[i]+mask.data[i+1];
      img.data[i+3] = coverage>64 ? Math.min(img.data[i+3],coverage) : 0;
      if (!img.data[i+3]) img.data.fill(0,i,i+3);
    }
    const ms = name.slice(0,-4);
    ownership[ms] = pixels>0;
    fs.writeFileSync(path.join(dest,'front-'+name),PNG.sync.write(img));
  }
  fs.writeFileSync(path.join(dest,'ownership.json'),JSON.stringify(ownership));
}
module.exports = {probe};
