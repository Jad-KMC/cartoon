# Dippa bill: 3/4 talking poses

Approved by Todd on Dec 15, 2026: the rest pose and the talking test (v4).

Todd asked for a bill that turns toward the camera. PR 14 spun the flat drawing
on the page instead, which tipped the tip down. These poses take the closed bill
from the turnaround sheet at the rig's own head angle, so the bill faces the
camera as it should.

- `dippa_bill_rest.png`: the closed bill, cut from `reference-sheets/dippa/turn-v1.png`
  row 2, left.
- `dippa_bill_part.png`, `dippa_bill_open.png`, `dippa_bill_round.png`:
  - **Upper bill:** exactly the rest drawing (≤1/255), cut along the traced painted
    mouth line, so the bill never seems to rotate while Dippa talks.
  - **Lower jaw and mouth inside:** from `speech-v1.png` row 2. They are reshaped by
    the front-to-angled change measured on the turnaround sheet (front vs row 2 left).
  - **Round:** the open pose narrowed 0.76 about the bridge.
- `placement.json`: all four share one canvas. Place each by its image centre in
  HeadVisual (duck `scene.rml`), with no rotation.

This is a 2D build. Astra wires it into Rive in place of PR 14's −15° spin, using
the same clipped, bridge-registered approach.

Rebuild (needs the reference sheets from `origin/production/pip`):

    mkdir -p /tmp/dippa-ref
    git show origin/production/pip:reference-sheets/dippa/turn-v1.png > /tmp/dippa-ref/turn-v1.png
    git show origin/production/pip:reference-sheets/dippa/speech-v1.png > /tmp/dippa-ref/speech-v1.png
    python3 -I tools/bill/yaw.py
    python3 -I tools/bill/export_final.py /tmp/dippa-bill-poses.pkl art/bill/dippa
    python3 -I tools/bill/face2.py /tmp/sheet.png /tmp/talk.mp4   # face stills + talking clip
