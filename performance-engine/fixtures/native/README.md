# Native diagnostic inputs (test inputs only)

`contacts.json` is Astra's native handoff probe output (Native-probes package,
local branch native/probes based on 48e9fcc, tools/native/handoff.py), copied
unchanged. It holds 48 samples at 12 Hz per actor with measured `gripR`
transforms (720 artboard px from the top left, rotation clockwise in radians
from +x, unmirrored, read from temporary markers) and logical feather
ownership. Contact samples 21-26, transfer at 26, approach from 7.

Probe stage: koala artboard top-left at (126, 12) scale 1, duck at (522, 121)
scale 0.8; the two grips sit 105 stage px apart horizontally.

These are diagnostic measurements used as test inputs. They are not
production NativeResults, are not native evidence for any control, and the
tests wrap them as `mock: true` records.
