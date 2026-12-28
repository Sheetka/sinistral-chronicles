"""
scripts/blender/plant_wildflowers.py - F0016 Biome Trees & Plants Pack - wildflower clump.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/plant_wildflowers.py
   node scripts/convert-3d-model.js plant_wildflowers

Six short stems, each topped with a small faceted blossom.  Origin at the ground
contact, +Z up, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "plant_wildflowers"
SLOTS = ("leaf", "cloth")
SLOT_GREY = {"leaf": 0.42, "cloth": 0.55}
TRI_BUDGET = 200


def build():
    b = K.Builder(NAME)
    stems = [
        (0.00, 0.00, 0.42),
        (0.10, 0.04, 0.34),
        (-0.09, 0.05, 0.38),
        (0.05, -0.09, 0.30),
        (-0.05, -0.07, 0.36),
        (0.12, -0.06, 0.28),
    ]
    for cx, cy, h in stems:
        b.add(K.prism(0.014, 0.012, 0.0, h, 4, cx, cy), "leaf")
        b.add(K.prism(0.05, 0.0, h, h + 0.10, 4, cx, cy), "cloth")
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)