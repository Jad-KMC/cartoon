// Capture-only copy of a rig for packet timing (Astra section 7, docs/native/capture-timing/PROPOSAL.md).
// Rive CLI 1.14.1 spends one native tick per `data` write, so the engine's packet streams write each
// sample's changes as one `data capturePacket=[...]` line and seed the opening values here, before load.
// The production rigs never change: this patches the temporary copy that matte, ownership and
// socket replays already make.
const fs = require('node:fs');
const path = require('node:path');

const PROPERTY = 'capturePacket';
const tag = (source, re, what) => {
  const all = [...source.matchAll(re)];
  if (all.length !== 1) throw Error('Packet fixture: expected one ' + what + ', found ' + all.length);
  return all[0];
};
const attr = (text, name) => new RegExp('\\b' + name + '="([^"]*)"').exec(text)?.[1];

/** Names written by the packets of a command stream (to check they exist before a native run). */
function packetNames(batch) {
  const names = new Set();
  for (const m of batch.matchAll(new RegExp('^data ' + PROPERTY + '=(.*)$', 'gm')))
    for (const [name] of JSON.parse(m[1])) names.add(name);
  return names;
}

/**
 * Patch scene.rml text: add the capturePacket string property (instance value "[]"), set every seeded
 * number in the default instance, then let packet/attach.cjs add the script nodes. Throws on any
 * seeded or packet name the rig does not have, so a typo never fails silently inside the script.
 */
function patchSource(source, seed, batch = '') {
  if (source.includes('name="' + PROPERTY + '"')) throw Error('Packet fixture: rig already has ' + PROPERTY);
  let max = 0;
  for (const m of source.matchAll(/\bid="0:(\d+)"/g)) max = Math.max(max, Number(m[1]));
  const nextId = () => '0:' + (++max);
  const prop = name => {
    const m = tag(source, new RegExp('<ViewModelPropertyNumber\\b[^>]*\\bname="' + name.replace(/\W/g, '\\$&') + '"[^>]*>', 'g'), 'number property ' + name);
    return {text: m[0], index: m.index, id: attr(m[0], 'id')};
  };
  for (const name of packetNames(batch)) if (!(name in seed)) prop(name);
  for (const [name, value] of Object.entries(seed)) {
    if (!Number.isFinite(value)) throw Error('Packet fixture: seed ' + name + ' is not finite');
    const {id} = prop(name);
    const inst = tag(source, new RegExp('<ViewModelInstanceNumber\\b[^>]*\\bviewModelPropertyId="' + id + '"[^>]*>', 'g'), 'instance value for ' + name);
    const text = inst[0].replace(/\bpropertyValue="[^"]*"/, 'propertyValue="' + value + '"');
    source = source.slice(0, inst.index) + text + source.slice(inst.index + inst[0].length);
  }
  // The packet property sits beside the rig's numbers, in the same ViewModel and default instance.
  const id = nextId();
  const first = tag(source, /<ViewModel\b[^>]*>\s*<ViewModelPropertyNumber\b[^>]*>/g, 'rig ViewModel');
  const at = first.index + first[0].length;
  source = source.slice(0, at) + '\n        <ViewModelPropertyString name="' + PROPERTY + '" id="' + id + '" />' + source.slice(at);
  const inst = tag(source, /<ViewModelInstance\b[^>]*>/g, 'default ViewModelInstance');
  const end = inst.index + inst[0].length;
  source = source.slice(0, end) + '\n            <ViewModelInstanceString propertyValue="[]" viewModelPropertyId="' + id + '" />' + source.slice(end);
  return require('./packet/attach.cjs').attach(source, {nextId});
}

/** Write the non-RML parts of the fixture into a project copy: scripting on, and the script itself. */
function prepareDir(dir) {
  const yaml = path.join(dir, 'rive.yaml');
  const text = fs.readFileSync(yaml, 'utf8');
  if (!/^scripting:/m.test(text)) fs.writeFileSync(yaml, text.replace(/\n*$/, '\n') + 'scripting: wasm\n');
  fs.copyFileSync(path.join(__dirname, 'packet', 'packet.as'), path.join(dir, 'packet.as'));
}

/** True when the stream needs the fixture (the engine's packet streams always start with this pin). */
const isPacket = (batch, seed) => !!seed || new RegExp('^data ' + PROPERTY + '=', 'm').test(batch);

/** The packet script reports a bad name or packet on the console; treat it as a failed run. */
function checkRun(stdout, stderr) {
  if (/Invalid capture (packet|field)/.test(String(stdout) + String(stderr))) throw Error('Packet fixture rejected a packet:\n' + stdout + stderr);
}

module.exports = {PROPERTY, patchSource, prepareDir, packetNames, isPacket, checkRun};
