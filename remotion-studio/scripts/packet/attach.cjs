// ASTRA TO FILL IN (section 7b): add packet.as to a capture copy of the rig as a ScriptAsset and add
// one ScriptedDrawable that runs it in the rig's artboard, exactly as in the section 7 prototype.
// packet-fixture.cjs has already added the capturePacket string property, its "[]" instance value,
// the seeded opening values, `scripting: wasm` in rive.yaml and packet.as next to scene.rml.
//
// attach(source, {nextId}) gets the patched scene.rml text and a function that hands out free
// "0:N" ids, and returns the text with the script nodes added. Throw if the artboard is not found.
function attach(source, {nextId}) {
  const artboards = [...source.matchAll(/<Artboard\b[^>]*>/g)].filter(m => !/\/>$/.test(m[0]));
  if (artboards.length !== 1) {
    throw Error('Packet timing: expected exactly one Artboard opening tag, found ' + artboards.length + '.');
  }
  const artboard = artboards[0];
  const assetId = nextId();
  const drawableId = nextId();
  const scriptAsset = `<ScriptAsset file="packet.as" name="packet" id="${assetId}"/>`;
  const scriptedDrawable = `<ScriptedDrawable scriptAssetId="${assetId}" id="${drawableId}" name="CapturePacket"/>`;
  const at = artboard.index;
  return source.slice(0, at) + scriptAsset + artboard[0] + scriptedDrawable +
    source.slice(at + artboard[0].length);
}
module.exports = {attach, ready: true};
