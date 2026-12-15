#!/usr/bin/env python3
"""Inventory what a Rive RML rig actually exposes, from the RML itself.

Reads one scene.rml and writes a JSON inventory: artboard, ViewModel inputs
and the states each value selects, animations and what they key, constraints
and their targets, IK chains, solos and images. It reports only what is in
the file. It does not say whether a control looks right; that is native
evidence and lives in the rig contract.

Usage:
  python3 -I tools/rig_inventory.py RML OUT.json --rig duck --rev c214db2...
  python3 -I tools/rig_inventory.py --from-git REV:rive-projects/duck/scene.rml OUT.json --rig duck
"""
import argparse
import json
import subprocess
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

# Rive core property keys seen in these rigs. Unknown keys are reported by number.
PROPERTY_KEYS = {
    13: "x", 14: "y", 15: "rotation", 16: "scaleX", 17: "scaleY", 18: "opacity",
    89: "length", 90: "rootBoneX", 91: "rootBoneY", 172: "constraintStrength",
    296: "soloActiveComponentId", 636: "viewModelNumber",
}
CONSTRAINTS = {"IKConstraint", "TranslationConstraint", "RotationConstraint",
               "ScaleConstraint", "DistanceConstraint", "TransformConstraint",
               "FollowPathConstraint"}


def load(args):
    if args.from_git:
        text = subprocess.run(["git", "show", args.from_git], check=True,
                              capture_output=True, text=True).stdout
        return ET.fromstring(text), args.from_git
    return ET.parse(args.rml).getroot(), str(args.rml)


def inventory(root, rig, rev, source):
    ids = {}
    parent = {}
    for el in root.iter():
        for child in el:
            parent[child] = el
        if "id" in el.attrib:
            ids[el.attrib["id"]] = el

    def name(i):
        el = ids.get(i)
        return el.attrib.get("name", el.tag) if el is not None else None

    def owner(el):
        p = parent.get(el)
        while p is not None and "name" not in p.attrib:
            p = parent.get(p)
        return p.attrib.get("name") if p is not None else None

    art = root.find(".//Artboard")
    vm = root.find(".//ViewModel")
    props = {p.attrib["id"]: p.attrib["name"] for p in vm.iter("ViewModelPropertyNumber")} if vm is not None else {}
    defaults = {}
    for inst in root.iter("ViewModelInstanceNumber"):
        defaults.setdefault(inst.attrib["viewModelPropertyId"], float(inst.attrib.get("propertyValue", 0)))

    anims = {}
    for a in root.iter("LinearAnimation"):
        keyed = defaultdict(set)
        for ko in a.iter("KeyedObject"):
            for kp in ko.iter("KeyedProperty"):
                k = int(kp.attrib["propertyKey"])
                keyed[name(ko.attrib["objectId"]) or ko.attrib["objectId"]].add(PROPERTY_KEYS.get(k, str(k)))
        anims[a.attrib["id"]] = {
            "name": a.attrib["name"], "fps": int(a.attrib.get("fps", 60)),
            "frames": int(a.attrib.get("duration", 0)), "loop": a.attrib.get("loopValue", "oneShot"),
            "keys": {o: sorted(v) for o, v in sorted(keyed.items())},
        }

    inputs = {}
    for layer in root.iter("StateMachineLayer"):
        states = {s.attrib["id"]: anims.get(s.attrib.get("animationId"), {}).get("name")
                  for s in layer.iter("AnimationState")}
        for tr in layer.iter("StateTransition"):
            ctx = tr.find(".//DataBindContext")
            val = tr.find(".//TransitionValueNumberComparator")
            if ctx is None or val is None:
                continue
            prop = ctx.attrib["sourcePathIds"].split("-")[-1]
            entry = inputs.setdefault(props.get(prop, prop), {
                "property": prop, "type": "number", "default": defaults.get(prop, 0),
                "layer": layer.attrib.get("name"), "values": {}, "transitionMs": set()})
            entry["values"][str(int(float(val.attrib["value"])))] = states.get(tr.attrib["stateToId"])
            entry["transitionMs"].add(int(tr.attrib.get("duration", 0)))
    for p_id, p_name in props.items():
        inputs.setdefault(p_name, {"property": p_id, "type": "number", "default": defaults.get(p_id, 0),
                                   "layer": None, "values": {}, "transitionMs": set()})
    for v in inputs.values():
        v["transitionMs"] = sorted(v["transitionMs"])

    # Bindings that drive an object property directly (not state-machine conditions).
    in_condition = {ctx for c in root.iter("TransitionViewModelCondition") for ctx in c.iter("DataBindContext")}
    bound = []
    for ctx in root.iter("DataBindContext"):
        if ctx in in_condition:
            continue
        key = int(ctx.attrib["propertyKey"])
        bound.append({"property": props.get(ctx.attrib["sourcePathIds"].split("-")[-1]),
                      "propertyKey": key, "meaning": PROPERTY_KEYS.get(key), "on": owner(ctx)})

    keyed_by = defaultdict(list)
    for a in anims.values():
        for obj in a["keys"]:
            keyed_by[obj].append(a["name"])

    constraints = []
    for el in root.iter():
        if el.tag in CONSTRAINTS:
            t = name(el.attrib.get("targetId"))
            constraints.append({
                "type": el.tag, "name": el.attrib.get("name"), "id": el.attrib.get("id"),
                "on": owner(el), "target": t, "targetId": el.attrib.get("targetId"),
                "strength": float(el.attrib.get("strength", 1)),
                "targetKeyedBy": sorted(keyed_by.get(t, [])),
            })

    solos = []
    for s in root.iter("Solo"):
        kids = [c.attrib.get("name") for c in s if "name" in c.attrib]
        solos.append({"name": s.attrib.get("name"), "id": s.attrib.get("id"),
                      "active": name(s.attrib.get("activeComponentId")), "children": kids,
                      "keyedBy": sorted(keyed_by.get(s.attrib.get("name"), []))})

    bones = sorted({el.attrib["name"] for el in root.iter() if el.tag in ("Bone", "RootBone") and "name" in el.attrib})
    return {
        "inventoryVersion": 1,
        "rig": rig,
        "revision": rev,
        "source": source,
        "artboard": {"name": art.attrib.get("name"), "width": int(float(art.attrib["width"])),
                     "height": int(float(art.attrib["height"]))},
        "inputs": dict(sorted(inputs.items())),
        "dataBindings": bound,
        "animations": sorted(anims.values(), key=lambda a: a["name"]),
        "constraints": constraints,
        "ikChains": [c for c in constraints if c["type"] == "IKConstraint"],
        "solos": solos,
        "bones": [{"name": b, "keyedBy": sorted(keyed_by.get(b, []))} for b in bones],
        "images": sorted({a.attrib.get("name") for a in root.iter("ImageAsset")}),
        "clippingShapes": sum(1 for _ in root.iter("ClippingShape")),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("rml", nargs="?", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--rig", required=True, choices=["koala", "duck"])
    ap.add_argument("--rev", default="")
    ap.add_argument("--from-git", help="REV:path, read with git show")
    args = ap.parse_args()
    if not args.rml and not args.from_git:
        sys.exit("give an RML path or --from-git")
    root, source = load(args)
    rev = args.rev or (args.from_git.split(":")[0] if args.from_git else "")
    data = inventory(root, args.rig, rev, source)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(data, indent=1) + "\n")
    print(f"{args.rig}: {len(data['inputs'])} inputs, {len(data['animations'])} animations, "
          f"{len(data['constraints'])} constraints, {len(data['solos'])} solos -> {args.out}")


if __name__ == "__main__":
    main()
