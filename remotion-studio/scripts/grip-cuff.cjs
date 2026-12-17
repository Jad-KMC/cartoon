// Run after grip-review.cjs. A socket can follow a misplaced hand perfectly.
// Check the painted wrist against the actual cardigan in both cold captures.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require('pngjs');
const {buildSocketSamples} = require('./grip-review.cjs');
const {socket} = require('./socket-probe.cjs');

for (const run of ['run-a', 'run-b']) {
  test(`Dozlo left cuff covers the wrist across all nine grip keys in ${run}`, () => {
    const root = path.resolve(__dirname, '../../build/grip-review', run, 'koala');
    const marker = path.join(root, 'socket-work/socket-L');
    const source = fs.readFileSync(path.join(__dirname, '../../rive-projects/koala/scene.rml'), 'utf8');
    assert.equal(fs.readFileSync(path.join(marker, 'scene.rml'), 'utf8'),
      source.replace('propertyValue="0" viewModelPropertyId="0:69"', 'propertyValue="2" viewModelPropertyId="0:69"'),
      'Stale capture. Run grip-review.cjs first.');
    const keys = new Set();
    for (const {file, data} of buildSocketSamples('koala')) {
      if (data.gripL < 0) continue;
      keys.add(data.gripL);
      const {x, y, rotation} = socket(path.join(marker, file));
      const {width, data: rgba} = PNG.sync.read(fs.readFileSync(path.join(root, 'frames/socket-beauty', file)));
      // Registered art is 144 square, scaled by .44. The socket is at
      // (9,-6) before the left-hand reflection in local Y.
      function color(u, v) {
        const dx = (u - 72) * .44 - 9, dy = -(v - 72) * .44 - 6;
        const px = Math.floor(x + dx * Math.cos(rotation) - dy * Math.sin(rotation));
        const py = Math.floor(y + dx * Math.sin(rotation) + dy * Math.cos(rotation));
        const i = (py * width + px) * 4;
        return rgba.subarray(i, i + 4);
      }
      // Teal knit must occlude the cut edge. The gray palm must remain exposed.
      for (const [u, v] of [[14,102], [20,120], [35,132], [45,133], [36,111]]) {
        const [r, g, b, a] = color(u, v);
        assert.ok(a === 255 && g - r > 25 && b - r > 25, `${file} exposed wrist at ${u},${v}`);
      }
      const [r, g, b, a] = color(68, 68);
      assert.ok(a === 255 && r > 140 && Math.max(r,g,b) - Math.min(r,g,b) < 15, `${file} hidden palm`);
    }
    assert.equal(keys.size, 9);
  });
}
