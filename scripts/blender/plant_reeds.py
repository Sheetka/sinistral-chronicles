"""
scripts/blender/plant_reeds.py - F0016 Biome Trees & Plants Pack - canal/shoreline reeds.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/plant_reeds.py
   node scripts/convert-3d-model.js plant_reeds

Eight slender reed stems with four brown cattail heads.  Origin at the ground
contact, +Z up, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "plant_reeds"
SLOTS = ("leaf", "bark")
SLOT_GREY = {"leaf": 0.42, "bark": 0.26}
TRI_BUDGET = 200


def build():
    b = K.Builder(NAME)
    stems = [
        (0.00, 0.00, 0.95),
        (0.10, 0.05, 0.80),
        (-0.08, 0.06, 0.90),
        (0.05, -0.10, 0.72),
        (-0.06, -0.08, 0.85),
        (0.14, -0.02, 0.68),
        (-0.02, 0.12, 0.78),
        (0.02, -0.14, 0.88),
    ]
    for cx, cy, h in stems:
        b.add(K.prism(0.018, 0.012, 0.0, h, 4, cx, cy), "leaf")
    for idx in (0, 1, 2, 5):
        cx, cy, h = stems[idx]
        b.add(K.prism(0.05, 0.0, h, h + 0.16, 4, cx, cy), "bark")
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)