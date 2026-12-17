"""Check Dippa's native foot plants against the performance engine travel rate."""
import json
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCENE = ROOT / "rive-projects/duck/scene.rml"
CONTRACT = ROOT / "performance-engine/contract/rig-contract.json"


class DippaWaddleWalkTest(unittest.TestCase):
    def test_ground_contact(self):
        rig = json.loads(CONTRACT.read_text())["rigs"]["duck"]
        speed = rig["stride"]["walk_calm"]["pxPerSec"]
        scene = ET.parse(SCENE)
        walk = scene.find(".//LinearAnimation[@name='waddle_walk']")
        self.assertEqual(walk.get("id"), "0:501")
        self.assertEqual(walk.get("loopValue"), "loop")
        self.assertEqual((walk.get("fps"), walk.get("duration")), ("24", "16"))

        def samples(node, prop):
            path = f"./KeyedObject[@objectId='0:{node}']/KeyedProperty[@propertyKey='{prop}']"
            keys = walk.find(path).findall("KeyFrameDouble")
            for key in keys:
                self.assertEqual(key.get("interpolationType"), "linear")
            points = [(int(k.get("frame")), float(k.get("value"))) for k in keys]
            self.assertEqual(points[0][0], 0)
            self.assertEqual(points[-1], (16, points[0][1]))
            values = []
            for (a, x), (b, y) in zip(points, points[1:]):
                self.assertLess(a, b)
                values.extend(x + (y-x)*i/(b-a) for i in range(b-a))
            return values

        for node, visual, start, floor in [(220, 373, 0, 615), (221, 363, 8, 621)]:
            x, y, pitch = samples(node, 13), samples(node, 14), samples(visual, 15)
            for phase in range(16):
                f = (start + phase) % 16
                if phase <= 9:
                    self.assertAlmostEqual(x[f]-x[start], phase*speed/24, delta=.01)
                    self.assertEqual(y[f], floor)
                    self.assertEqual(pitch[f], 0)
                else:
                    self.assertLess(y[f], floor)
            self.assertLess(pitch[(start+11) % 16], 0)
            self.assertGreater(pitch[(start+14) % 16], 0)


if __name__ == "__main__":
    unittest.main()
