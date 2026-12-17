#!/usr/bin/env python3
"""Build remotion-studio/src/episodes/animatic/ep01_animatic.json from lines.json (actual audio durations)."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
STUDIO_ROOT = HERE.parent.parent
LINES_PATH = HERE / "lines.json"
OUT_JSON = STUDIO_ROOT / "src" / "episodes" / "animatic" / "ep01_animatic.json"

SCENE_SPECS = [
    {
        "scene": 1,
        "id": "ep01_s01_the_knock",
        "title": "01 · The knock",
        "startSec": 0,
        "endSec": 25,
        "plate": {"id": "hollow_ext", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_doorstep"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "run_excited", "mark": "walk_off"},
                {"sec": 1.2, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_viewer"},
                {"sec": 8.5, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_knock"},
                {"sec": 13.0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_knock"},
                {"sec": 20.0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_knock"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "A2 patter past door · double back · H5/H6 look at viewer"},
            {"sec": 3, "text": "Snore rattles mail slot · whisper to viewer"},
            {"sec": 8, "text": "V1 invitation · P10 knock x3 (1s apart)"},
            {"sec": 13, "text": "Mail slot squeak · Dozlo sleepy eye (E13)"},
            {"sec": 18, "text": "Slot clicks shut · 2s silent hold"},
            {"sec": 22, "text": "Slot eye reappears lower · Dozlo gets up"},
        ],
    },
    {
        "scene": 2,
        "id": "ep01_s02_theme",
        "title": "02 · Theme",
        "startSec": 25,
        "endSec": 40,
        "plate": {
            "id": "hollow_ext",
            "crop": "wide",
            "layers": [
                {"sec": 0, "name": "set_door_closed", "visible": False},
                {"sec": 0, "name": "set_door_open", "visible": True},
            ],
        },
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_doorstep"},
                {"sec": 4, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "dozlo_doorstep"},
                {"sec": 13.5, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "walk_off"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "hop", "mark": "dippa_knock"},
                {"sec": 5, "x": 0, "y": 0, "locomotion": "hop", "mark": "dippa_viewer"},
                {"sec": 13.5, "x": 0, "y": 0, "locomotion": "hop", "mark": "walk_off"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "Door opens into sunlight · theme song"},
            {"sec": 8, "text": "A10 Dozlo walk · A8 Dippa hop"},
            {"sec": 14, "text": "A3 stop · one extra hop -> pencil tap"},
        ],
    },
    {
        "scene": 3,
        "id": "ep01_s03_hold_still",
        "title": "03 · Hold still",
        "startSec": 40,
        "endSec": 100,
        "plate": {"id": "hollow_int", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "seated", "mark": "dozlo_table"},
                {"sec": 29, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "dozlo_table"},
                {"sec": 32, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "pantry"},
                {"sec": 56, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "pantry"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_sit", "mark": "dippa_cushion"},
                {"sec": 19, "x": 0, "y": 0, "locomotion": "run_excited", "mark": "dippa_cushion"},
                {"sec": 23, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_across"},
                {"sec": 32, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_cushion"},
                {"sec": 37, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "window"},
                {"sec": 48, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_cushion"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "A15/A16 seated · P7 draw · Dippa poses on cushion"},
            {"sec": 19, "text": "A2 patter across room · Dozlo looks up at empty cushion"},
            {"sec": 29, "text": "P4 put down pencil · A10 walk to pantry"},
            {"sec": 33, "text": "P19 hold board · touches curl · moves to round window"},
            {"sec": 48, "text": "Wing to beak · P19 hide board behind back"},
            {"sec": 51, "text": "H5/H6 Dozlo glance at viewer · P3 pick up gum leaf · hide board behind cushion"},
        ],
    },
    {
        "scene": 4,
        "id": "ep01_s04_runaway_leaf",
        "title": "04 · The runaway leaf",
        "startSec": 100,
        "endSec": 155,
        "plate": {"id": "trail", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "log_wait"},
                {"sec": 6, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "stone_step"},
                {"sec": 49, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "stone_step"},
                {"sec": 52, "x": 0, "y": 0, "locomotion": "reach_grab", "mark": "branch_lift"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "log_wait"},
                {"sec": 8, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "stone_step"},
                {"sec": 16, "x": 0, "y": 0, "locomotion": "run_excited", "mark": "leaf_chase_left"},
                {"sec": 21, "x": 0, "y": 0, "locomotion": "run_excited", "mark": "leaf_chase_right"},
                {"sec": 25, "x": 0, "y": 0, "locomotion": "hop", "mark": "leaf_chase_left"},
                {"sec": 50, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "branch_lift"},
            ],
        },
        "worldFx": [
            {
                "id": "s04_red_leaf",
                "kind": "driftingLeaf",
                "seed": 401,
                "startSec": 15,
                "endSec": 26,
                "hideAfterSec": 48,
                "start": [740, 140],
                "end": [680, 560],
                "swayPx": 130,
                "swayCycles": 2.4,
                "endRotation": -10,
                "scale": 1.15,
            }
        ],
        "animaticNotes": [
            {"sec": 0, "text": "A10 Dozlo walk · A1 Dippa waddle behind"},
            {"sec": 3, "text": "Step over stone · mirror ear scratch · A3 soft bump"},
            {"sec": 15, "text": "Red gum leaf drifts · P14 cup wings · chase left/right"},
            {"sec": 25, "text": "A8 hop · empty wings · leaf lands on head"},
            {"sec": 30, "text": "V2 H5/H6 look at viewer · 3s hold · check under wing"},
            {"sec": 42, "text": "A4 turn round · leaf slips onto beak (E12) · P21 satchel"},
            {"sec": 51, "text": "Dozlo lifts prickly branch · creek in earshot"},
        ],
    },
    {
        "scene": 5,
        "id": "ep01_s05_careful_plan",
        "title": "05 · A very careful plan",
        "startSec": 155,
        "endSec": 195,
        "plate": {"id": "creek_bend", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_bank"},
                {"sec": 30, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "dozlo_bank"},
                {"sec": 34, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_bank_far_side"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "pebble_spot"},
                {"sec": 14, "x": 0, "y": 0, "locomotion": "wade_water", "mark": "dippa_shallows"},
            ],
        },
        "worldFx": [
            {"id": "s05_sky_ripple", "kind": "ripple", "seed": 501, "startSec": 1, "durationSec": 2.4, "x": 980, "y": 930, "maxRadius": 130, "ringCount": 2},
            {"id": "s05_pebble_slip", "kind": "ripple", "seed": 502, "startSec": 13, "durationSec": 1.8, "x": 1020, "y": 945, "maxRadius": 110, "ringCount": 2},
            {"id": "s05_boat_launch", "kind": "ripple", "seed": 503, "startSec": 27, "durationSec": 2.2, "x": 920, "y": 935, "maxRadius": 140, "ringCount": 3},
        ],
        "animaticNotes": [
            {"sec": 0, "text": "Blue sky ripples in creek · spot blue pebble"},
            {"sec": 10, "text": "P3 pinch pebble · slips into shallows"},
            {"sec": 16, "text": "Wade in shallows · tail up, beak down · plop"},
            {"sec": 21, "text": "Dozlo pulls toe dry · bark boat + twig"},
            {"sec": 32, "text": "Dozlo changes sides · boat sails past · both track"},
        ],
    },
    {
        "scene": 6,
        "id": "ep01_s06_treasure_satchel",
        "title": "06 · Dippa's Treasure Satchel",
        "startSec": 195,
        "endSec": 252,
        "plate": {
            "id": "creek_bend",
            "crop": "wide",
            "camera": [
                {"sec": 0, "crop": "wide"},
                {"sec": 34, "crop": "two_shot"},
                {"sec": 48, "crop": "wide"},
            ],
        },
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_bank"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_shallows"},
                {"sec": 18, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "pebble_spot"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "H5/H6 Dippa turns to viewer · P21 satchel wiggles"},
            {"sec": 6, "text": "10s satchel chant (shake once, shake twice)"},
            {"sec": 16, "text": "P21 net, cup, giant wooden spoon rise out"},
            {"sec": 34, "text": "Overhead fan of 3 tools · V3 invitation (3s hold)"},
            {"sec": 49, "text": "P3 Dozlo lifts net · P4 Dippa packs cup & spoon"},
        ],
    },
    {
        "scene": 7,
        "id": "ep01_s07_staying_dry",
        "title": "07 · Staying dry",
        "startSec": 252,
        "endSec": 292,
        "plate": {"id": "creek_bend", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "reach_grab", "mark": "dozlo_bank"},
                {"sec": 24, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_bank"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "wade_water", "mark": "dippa_shallows"},
                {"sec": 10, "x": 0, "y": 0, "locomotion": "wade_water", "mark": "net_rim"},
                {"sec": 26, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_shallows"},
            ],
        },
        "worldFx": [
            {"id": "s07_wade_ripple", "kind": "ripple", "seed": 701, "startSec": 10, "durationSec": 2.0, "x": 980, "y": 950, "maxRadius": 115, "ringCount": 2},
            {"id": "s07_nose_plip", "kind": "drop", "seed": 702, "startSec": 36, "fallDurationSec": 0.5, "splashDurationSec": 0.45, "start": [635, 620], "end": [635, 955], "scale": 1.35},
        ],
        "animaticNotes": [
            {"sec": 0, "text": "P22 net extended from bank · stone slides"},
            {"sec": 10, "text": "A1 waddle around stone in shallows · steady net rim"},
            {"sec": 15, "text": "Nudge blue pebble into net · lift together"},
            {"sec": 26, "text": "P5 tip pebble into satchel · B5 mighty shake dry"},
            {"sec": 36, "text": "Single drop off Dozlo's nose (plip) · laugh"},
        ],
    },
    {
        "scene": 8,
        "id": "ep01_s08_wheres_yellow",
        "title": "08 · Where's yellow?",
        "startSec": 292,
        "endSec": 337,
        "plate": {
            "id": "glade",
            "crop": "wide",
            "camera": [
                {"sec": 0, "crop": "wide"},
                {"sec": 8, "crop": "wattle"},
                {"sec": 21, "crop": "canopy"},
            ],
        },
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "hug", "mark": "hug_tree"},
                {"sec": 20, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "hug_tree"},
                {"sec": 24, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "canopy"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "behind_log"},
                {"sec": 8, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "wattle"},
                {"sec": 21, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "canopy"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "Dozlo hugs gum tree to dry · P21 check treasures behind log"},
            {"sec": 8, "text": "Wattle corner · bee having breakfast · leave flowers"},
            {"sec": 21, "text": "Canopy corner (zero yellow) · P3 flip green leaf x2"},
            {"sec": 33, "text": "V4 H5/H6 look at viewer (3s hold) · H14 look over both shoulders"},
        ],
    },
    {
        "scene": 9,
        "id": "ep01_s09_first_flight",
        "title": "09 · First flight",
        "startSec": 337,
        "endSec": 392,
        "plate": {"id": "glade", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "log_low"},
                {"sec": 21, "x": 0, "y": 0, "locomotion": "crouch", "mark": "log_low"},
                {"sec": 33, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "log_low"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "behind_log"},
                {"sec": 22, "x": 0, "y": 0, "locomotion": "hop", "mark": "log_high"},
                {"sec": 31, "x": 570, "y": 640, "scale": 0.78, "flipX": True, "locomotion": "duck_fly"},
                {"sec": 34, "x": 570, "y": 510, "scale": 0.78, "flipX": True, "locomotion": "duck_fly"},
            ],
        },
        "worldFx": [
            {
                "id": "s09_butterfly",
                "kind": "butterfly",
                "seed": 909,
                "wingHz": 6,
                "scale": 1.15,
                "waypoints": [
                    {"sec": 0, "x": 1440, "y": 460, "hold": True},
                    {"sec": 6, "x": 1440, "y": 460},
                    {"sec": 12, "x": 1240, "y": 540},
                    {"sec": 16, "x": 1000, "y": 560, "orbit": {"cx": 1000, "cy": 640, "radius": 110, "turns": 1}},
                    {"sec": 21, "x": 1000, "y": 560},
                    {"sec": 31, "x": 920, "y": 240},
                    {"sec": 52, "x": 1820, "y": 210},
                ],
            }
        ],
        "animaticNotes": [
            {"sec": 0, "text": "Yellow butterfly lands on log · wing mimic"},
            {"sec": 16, "text": "B7 flutter x3 · butterfly circles Dippa"},
            {"sec": 21, "text": "Dozlo crouch at log_low · A8 hop to log_high · B12 head as a step"},
            {"sec": 31, "text": "Track rise against sky · Dozlo stands up · B7 flying!"},
            {"sec": 44, "text": "Pull back reveal on Dozlo's head · butterfly sails across creek"},
        ],
    },
    {
        "scene": 10,
        "id": "ep01_s10_disappointment",
        "title": "10 · A little disappointment",
        "startSec": 392,
        "endSec": 417,
        "plate": {"id": "puddle_bend", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "sniff_leaves"},
                {"sec": 6, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "bend_exit"},
                {"sec": 18, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "bend_exit"},
                {"sec": 21, "x": 0, "y": 0, "locomotion": "seated", "mark": "dozlo_puddle"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_puddle"},
                {"sec": 12, "x": 0, "y": 0, "locomotion": "idle_sit", "mark": "dippa_puddle"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "Watch far bank · Dozlo sniffs leaves beyond bend"},
            {"sec": 6, "text": "H5/H6 confide to viewer · open empty wing"},
            {"sec": 12, "text": "A16 sit by puddle · satchel beside · quiet peep-peep"},
            {"sec": 18, "text": "A10 Dozlo returns · A15 sit beside · B14 lean on arm"},
        ],
    },
    {
        "scene": 11,
        "id": "ep01_s11_someone_in_water",
        "title": "11 · Someone in the water",
        "startSec": 417,
        "endSec": 472,
        "plate": {"id": "puddle_bend", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "seated", "mark": "dozlo_puddle"},
                {"sec": 50, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "dozlo_puddle"},
                {"sec": 55, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "bend_exit"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_sit", "mark": "dippa_puddle"},
                {"sec": 43, "x": 0, "y": 0, "locomotion": "flutter", "mark": "dippa_puddle"},
                {"sec": 51, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "dippa_puddle"},
                {"sec": 55, "x": 0, "y": 0, "locomotion": "walk_calm", "mark": "bend_exit"},
            ],
        },
        "worldFx": [
            {"id": "s11_puddle_ring", "kind": "ripple", "seed": 1101, "startSec": 15, "durationSec": 2.2, "x": 760, "y": 905, "maxRadius": 125, "ringCount": 2},
            {"id": "s11_yellow_feather", "kind": "driftingLeaf", "seed": 1102, "startSec": 43, "endSec": 47, "start": [680, 560], "end": [680, 740], "swayPx": 45, "swayCycles": 1.6, "scale": 0.75},
        ],
        "animaticNotes": [
            {"sec": 0, "text": "A15/A16 seated · three clues by puddle"},
            {"sec": 15, "text": "Puddle ripple spreads & fades · lean over water"},
            {"sec": 23, "text": "V5 H5/H6 look at viewer (3s hold) · P13 raise one wing"},
            {"sec": 43, "text": "B7 delighted flutter · P14 cup wings · tiny yellow feather"},
            {"sec": 51, "text": "A10 Dozlo makes room · walk home side by side"},
        ],
    },
    {
        "scene": 12,
        "id": "ep01_s12_now_its_home",
        "title": "12 · Now it's home",
        "startSec": 472,
        "endSec": 532,
        "plate": {"id": "hollow_int", "variant": "golden", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "seated", "mark": "dozlo_table"},
                {"sec": 40, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_table"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_sit", "mark": "dippa_cushion"},
                {"sec": 40, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_cushion"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "P19 retrieve board · lift between them · P21 open satchel"},
            {"sec": 11, "text": "Press red leaf & blue pebble onto board"},
            {"sec": 17, "text": "P5 hand over yellow feather · touch curled line"},
            {"sec": 24, "text": "P7 pick up pencil · A16 hold still · P13 raise one wing"},
            {"sec": 40, "text": "B7 flutter · hang finished board on peg above cushion"},
            {"sec": 43, "text": "V6 colors recap (holds at leaf, pebble, feather)"},
        ],
    },
    {
        "scene": 13,
        "id": "ep01_s13_come_knock_again",
        "title": "13 · Come knock again",
        "startSec": 532,
        "endSec": 557,
        "plate": {"id": "hollow_int", "variant": "golden", "crop": "wide"},
        "characters": {
            "koala": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dozlo_table"},
                {"sec": 16, "x": 0, "y": 0, "locomotion": "wave", "mark": "dozlo_table"},
            ],
            "duck": [
                {"sec": 0, "x": 0, "y": 0, "locomotion": "idle_stand", "mark": "dippa_cushion"},
            ],
        },
        "animaticNotes": [
            {"sec": 0, "text": "4s quiet hold beside picture in golden light"},
            {"sec": 4, "text": "Dozlo yawn · Dippa eyes close swaying upright"},
            {"sec": 9, "text": "B14 cheek settles against Dozlo's arm"},
            {"sec": 16, "text": "H5/H6 goodbye wave to viewer · drift to picture · fade at 9:17"},
        ],
    },
]


def main():
    data = json.loads(LINES_PATH.read_text(encoding="utf-8"))
    lines_by_scene: dict[int, list] = {}
    for ln in data["lines"]:
        lines_by_scene.setdefault(ln["scene"], []).append(ln)

    scenes_out = []
    for spec in SCENE_SPECS:
        sc_num = spec["scene"]
        sc_start = spec["startSec"]
        sc_dur = spec["endSec"] - sc_start
        dialogue = []
        for ln in lines_by_scene.get(sc_num, []):
            rel_start = max(0.0, round(ln["cueSec"] - sc_start, 2))
            rel_end = round(rel_start + ln["durationSec"], 2)
            # Map 'both' to 'duck' for CharacterId typing in EpisodeScene while preserving text
            spk = "koala" if ln["speaker"] == "koala" else "duck"
            dialogue.append(
                {
                    "id": ln["id"],
                    "speaker": spk,
                    "startSec": rel_start,
                    "endSec": rel_end,
                    "text": ln["text"],
                    "audioFile": ln["audioFile"],
                }
            )

        scene_obj = {
            "id": spec["id"],
            "title": spec["title"],
            "durationSec": sc_dur,
            "backgroundPath": "",
            "plate": spec["plate"],
            "characters": spec["characters"],
            "dialogue": dialogue,
            "animaticNotes": spec["animaticNotes"],
        }
        if "worldFx" in spec:
            scene_obj["worldFx"] = spec["worldFx"]
        scenes_out.append(scene_obj)

    episode = {
        "episodeNumber": 1,
        "title": "Where's Yellow? (Timed Animatic)",
        "fps": 30,
        "width": 1920,
        "height": 1080,
        "scenes": scenes_out,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(episode, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    total_dur = sum(s["durationSec"] for s in scenes_out)
    total_lines = sum(len(s["dialogue"]) for s in scenes_out)
    print(f"build-animatic-json.py: wrote {OUT_JSON.name} ({len(scenes_out)} scenes, {total_dur}s, {total_lines} dialogue cues).")


if __name__ == "__main__":
    main()
