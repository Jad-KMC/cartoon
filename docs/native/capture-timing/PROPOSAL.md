# Capture timing proposal

Rive CLI 1.14.1 advances the native clock by one 60 Hz tick for every successful `data` command. This holds for repeated values, changing numbers, booleans and strings. Eight `advance 0ms` commands cost zero ticks before and after writes. Space-separated, comma-separated and JSON-object multi-assignment attempts were rejected. The CLI also rejected a negative advance. At 30 fps there are two native ticks per display interval, so seven individual writes already exceed the budget before any explicit advance.

## Batch the numeric bindings in the capture copy

One `data capturePacket=…` line can carry the ordered array of changed numeric bindings. A capture-only ViewModel string listener applies all of them during that one native tick. In a smoke test on each rig, one packet applied three different named controls and advanced the one-shot marker one tick. See [measurements](timing.json) for the probes and per-frame marks.

At 30 fps, advance one native tick, write the packet, settle at zero, then shoot. For an interval with no writes, advance two ticks and keep the same zero-time settle. Compute relative advances from absolute target time. In the sample loop the packet represents every change in that sample, including discrete cues. Seed initial values in the capture-only ViewModel instance before loading, then pin `advance 0ms` at the shared replay origin. The demonstration used a common, explicit pre-roll for both streams. A production integration should test non-30 fps schedules separately and reject an interval with insufficient time for a packet.

Apply the same patch and the same initialization to beauty, matte, ownership and socket replays. A replay can suppress its screenshots outside its own segment while retaining all of its time advances and packets.

### Original stream at one sample

```text
advance 33ms
data nearPupilX=2
data farPupilX=1.6
data nearPupilY=3
data farPupilY=2.4
data reachRX=452
data reachRY=506
data bodyLean=0.1
advance 0ms
screenshot 033.png
```

### Packet stream at the same sample and the next one

```text
advance 0ms
# 30 fps sample at 33 ms
advance 1
data capturePacket=[["nearPupilX",2],["farPupilX",1.6],["nearPupilY",3],["farPupilY",2.4],["reachRX",452],["reachRY",506],["bodyLean",0.1]]
advance 0ms
screenshot 033.png
# 30 fps sample at 67 ms, with no binding changes
advance 2
advance 0ms
screenshot 067.png
```

## Capture fixture

This is a disposable Rive project patch. Add `scripting: wasm` to its `rive.yaml`. Add a `ViewModelPropertyString` named `capturePacket` with the matching `ViewModelInstanceString` set to `[]`. Attach `packet.as` as a `ScriptAsset` with one `ScriptedDrawable` in the artboard. Allocate IDs in the disposable copy and validate each session’s complete set of numeric bindings before capture. The geometry and production controls stay in the production scene.

```typescript
import { Context, Node } from "rive/host";
import { PropertyNumber, PropertyString, ViewModel } from "rive/data";
import { Dynamic } from "rive/dynamic";
import { parseJson } from "rive/json";

export class CapturePacket extends Node {
    private model: ViewModel? = null;
    private packet: PropertyString? = null;

    override init(context: Context): bool {
        const model = context.viewModel();
        if (model === null) return false;
        const packet = model.getString("capturePacket");
        if (packet === null) return false;
        this.model = model;
        this.packet = packet;
        packet.addListenerWith(this, (self: CapturePacket): void => self.apply());
        return true;
    }

    apply(): void {
        const packet = this.packet;
        const model = this.model;
        if (packet === null || model === null) return;
        const parsed = parseJson(packet.value);
        if (!parsed.ok) {
            console.error("Invalid capture packet");
            return;
        }
        const entries = Dynamic.asArray(parsed.value);
        const targets = new Array<PropertyNumber>();
        const values = new Array<f64>();
        for (let i = 0; i < entries.length; i++) {
            const name = Dynamic.asString(Dynamic.at(entries[i], 0));
            const target = model.getNumber(name);
            const number = Dynamic.asNumberOrNull(Dynamic.at(entries[i], 1));
            if (target === null || number === null) {
                console.error("Invalid capture field: " + name);
                return;
            }
            targets.push(target);
            values.push(number.value);
        }
        for (let i = 0; i < targets.length; i++) {
            targets[i].value = values[i];
        }
    }
}
```

## Measured playback at 30 fps

Each ten-second comparison runs a continuous gaze sweep, a moving right reach target and a lean. The rig loops in calm idle, then gets its one-shot cue at display frame 216. Scratch markers are keyed directly on the corresponding idle and one-shot animations. Idle period is measured between successive wrap frames. One-shot duration is the interval from the cue to the authored endpoint.

| Rig and one-shot | Original one-shot | Packet one-shot | Authored | Original idle | Packet idle |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Dozlo sit](koala-timing.mp4) | 4 frames / 0.133 s | 18 frames / 0.600 s | 0.600 s | 36–37 frames | 165 frames / 5.500 s |
| [Dippa tail wag](duck-timing.mp4) | 14 frames / 0.467 s | 60 frames / 2.000 s | 2.000 s | 36–37 frames | 165 frames / 5.500 s |

All 300 corrected native PNGs per rig matched the corresponding cold replay byte for byte. The production serializer and capture integration are Claude’s follow-up.
