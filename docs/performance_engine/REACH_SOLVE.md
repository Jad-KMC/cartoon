# Reach solve: hands land where the prop needs them

Astra's Dec 17 hands probe showed three problems that one-off staging fixes would only hide:

- The rigs' IK moves a wrist or wing-tip target, but a prop is held at the grip socket. The socket sat 16 px from the aim on Dozlo's paw and 62 px on Dippa's wing.
- The feather's two grip points are about 100 px apart on screen, but the paws met 139 px apart. The feather then jumped about 33 px when it changed owner.
- The seated stroke drew about 91 px of a 120 px guide.

The pipeline now handles this on its own:

1. **Goals are socket positions.** A hand event's target is where the grip socket must land. The mixer records every full-weight goal in the manifest (`reachGoals`) and aims the IK through `performance-engine/contract/reach-calibration.json` (`aim()` in `src/reach.ts`). That file holds measured (IK target -> socket) pairs per `actor.side.posture`. The fit and inversion happen in (arc, radius) coordinates about the shoulder, where an arm's map is close to a shift.
2. **Handoffs use the prop's own grips.** When a prop lists `grips` for both characters, the giver presents the point midway between the grips at its reach target. Each hand's goal is its own grip on the prop, so the hands end up exactly the grip span apart. The default orientation keeps the two grips level, with the giver's grip on the giver's side. `handoffRotation` overrides it. The recipient can simply reach for `{"kind": "prop", "id": "<prop>"}`.
3. **Out-of-reach goals stop the plan.** Shoulder positions and arm lengths from the RML (`envelopes`) give `E_REACH` with how many px to move the characters, before anything renders. Draft plans (`mode: plan`) only warn.
4. **Capture closes the loop.** `capture.cjs` captures, compares every measured socket with its goal (`reach-report.json` next to the results), learns the pairs, re-plans and re-captures. It stops when every goal is within 3 px, or reports "stopped improving" when a goal is out of reach. Production mode fails on that. What it learns is written back to `reach-calibration.json`. Commit that file with the capture so later scenes land on the first try. `--no-reach-solve` skips the loop.
5. **The compositor never pops.** During the contact window the held point slides from the giver's grip on the giver's socket to the recipient's grip on the recipient's socket, so even a residual mismatch shows as a smooth slide. Held props follow a smoothed socket angle (Gaussian, about ±100 ms), so a wrist snap on reach release does not jerk the prop.

Re-learn from captures already on disk: `node remotion-studio/scripts/reach-solve.cjs <episode.json> [capturesRoot]`.
The calibration was seeded from Astra's round 2 results (`remotion-studio/scripts/fixtures/hands-round2`).
