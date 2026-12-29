"""
scripts/blender/prop_campfire.py - T0166 - forest campfire.

A stone ring around charred logs and embers.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_campfire"
SLOTS = ("stone_dark", "wood", "ember")
SLOT_GREY = {"stone_dark": 0.30, "wood": 0.40, "ember": 0.75}
TRI_BUDGET = 300


def build():
    b = K.Builder(NAME)
    # stone ring (6 blocks in a hexagon)
    for i in range(6):
        import math
        a = math.radians(60 * i)
        b.add(K.cube(0.06, 0.06, 0.05), "stone_dark",
              K.at(0.28 * math.cos(a), 0.28 * math.sin(a), 0.05))
    # charred logs crossing the fire
    b.add(K.cube(0.30, 0.035, 0.035), "wood", K.at(0.0, 0.0, 0.07))
    b.add(K.cube(0.035, 0.30, 0.035), "wood", K.at(0.0, 0.0, 0.07))
    # ember bed
    b.add(K.cube(0.14, 0.14, 0.03), "ember", K.at(0.0, 0.0, 0.05))
    # flame cone
    b.add(K.prism(0.06, 0.0, 0.05, 0.30, 5), "ember", K.at(0.0, 0.0, 0.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
