// ASTRA TO FILL IN (section 7b): add packet.as to a capture copy of the rig as a ScriptAsset and add
// one ScriptedDrawable that runs it in the rig's artboard, exactly as in the section 7 prototype.
// packet-fixture.cjs has already added the capturePacket string property, its "[]" instance value,
// the seeded opening values, `scripting: wasm` in rive.yaml and packet.as next to scene.rml.
//
// attach(source, {nextId}) gets the patched scene.rml text and a function that hands out free
// "0:N" ids, and returns the text with the script nodes added. Throw if the artboard is not found.
function attach(source, {nextId}) { // eslint-disable-line no-unused-vars
  throw Error('Packet timing: remotion-studio/scripts/packet/attach.cjs still needs the ScriptAsset and ' +
    'ScriptedDrawable RML from the section 7 prototype (Astra). Capture with the default legacy timing until then.');
}
module.exports = {attach, ready: false};
