// Capture-only script (Astra section 7, docs/native/capture-timing/PROPOSAL.md). Copied verbatim from the
// proposal: applies every [name, value] pair of one capturePacket write within that write's single native tick.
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
