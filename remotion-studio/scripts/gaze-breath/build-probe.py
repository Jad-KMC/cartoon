#!/usr/bin/env python3
"""Writes src/episodes/gaze_breath_probe.json: the probe for F5 (breathing on the calm base), H7 (gaze lock) and
H15 (eyes follow a moving world effect). Staging is the approved ENG-TEST geometry: Dozlo seated at x486, Dippa at
x810, both at scale 0.8 (324 px apart). Run from remotion-studio: python3 scripts/gaze-breath/build-probe.py"""
import json, pathlib

KOALA = [{"sec": 0, "x": 486, "y": 640, "scale": 0.8, "locomotion": "seated"}]
DUCK = [{"sec": 0, "x": 810, "y": 650, "scale": 0.8, "locomotion": "idle_stand"}]
BG = "backgrounds/bg_woodland_trail_log.jpg"

def look(id, actor, start, dur, target, action="hold_focus", intensity=None):
    p = {"id": id, "actor": actor, "start": {"atMs": start}, "durationMs": dur, "action": action, "target": target}
    if intensity is not None: p["intensity"] = intensity
    return p

partner = lambda other: {"kind": "actor", "id": other, "anchor": "eyes"}

def exchange(id, title, mixer):
    return {"id": id, "title": title, "durationSec": 8, "backgroundPath": BG, "mixer": mixer,
            "performanceVersion": 1, "seed": 21, "characters": {"koala": KOALA, "duck": DUCK},
            "performances": [
                look("k.a", "koala", 800, 3000, partner("duck"), intensity=0.6),
                # 500 ms gap at the same partner, as in ENG-TEST (k.up -> k.dippa): gaze lock bridges it.
                look("k.b", "koala", 4300, 3300, partner("duck"), intensity=0.6),
                look("d.a", "duck", 600, 7000, partner("koala"), action="look_at", intensity=0.7),
            ]}

butterfly = {"id": "fly", "kind": "butterfly", "seed": 901, "wingHz": 6, "scale": 1.1, "waypoints": [
    {"sec": 0.2, "x": 440, "y": 320},
    {"sec": 1.8, "x": 640, "y": 420},
    {"sec": 2.6, "x": 650, "y": 470, "hold": True},
    {"sec": 3.6, "x": 650, "y": 470},
    {"sec": 4.2, "x": 620, "y": 380, "orbit": {"cx": 650, "cy": 420, "radius": 90, "turns": 1}},
    {"sec": 6.0, "x": 760, "y": 330},
    {"sec": 7.6, "x": 880, "y": 300},
]}

script = {
    "episodeNumber": 0,
    "title": "Probe F5/H7/H15: gaze lock on the partner (off, then on), eyes follow a butterfly, calm breathing",
    "fps": 30, "width": 1920, "height": 1080, "steppedCharacterFps": 30,
    "scenes": [
        exchange("gaze_lock_off", "H7 before: mixer v1, Dozlo's eyes show only part of each look and drop in the gap", True),
        exchange("gaze_lock_on", "H7 after: both stay on each other for the whole exchange", {"gazeLock": True}),
        {"id": "track_butterfly", "title": "H15: both follow the butterfly through the flight, landing, circle and exit",
         "durationSec": 8, "backgroundPath": BG, "mixer": {"gazeLock": True}, "performanceVersion": 1, "seed": 22,
         "characters": {"koala": KOALA, "duck": DUCK}, "worldFx": [butterfly],
         "performances": [
             look("k.fly", "koala", 400, 7400, {"kind": "fx", "id": "fly"}, intensity=0.5),
             look("d.fly", "duck", 300, 7500, {"kind": "fx", "id": "fly"}, action="look_at", intensity=0.6),
         ]},
        {"id": "calm_breath", "title": "F5: calm idle base, slow chest rise only (Dozlo seated, Dippa standing)",
         "durationSec": 10, "backgroundPath": BG, "mixer": {"calm": True}, "performanceVersion": 1, "seed": 23,
         "characters": {"koala": KOALA, "duck": DUCK}, "performances": []},
    ],
}
out = pathlib.Path(__file__).resolve().parents[2] / "src" / "episodes" / "gaze_breath_probe.json"
out.write_text(json.dumps(script, indent=2) + "\n")
print("wrote", out)
