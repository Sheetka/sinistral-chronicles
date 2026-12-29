"""
scripts/blender/prop_bone_cairn.py - T0166 - stacked skulls/bones marker.

Stacked bone marker for woods, peak and dungeon ruins.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_bone_cairn"
SLOTS = ("stone_dark",)
SLOT_GREY = {"stone_dark": 0.30}
TRI_BUDGET = 180


def build():
    b = K.Builder(NAME)
    z = 0.0
    for w, h in ((0.16, 0.10), (0.12, 0.08), (0.08, 0.06), (0.05, 0.04)):
        b.add(K.prism(w * 0.55, 0.0, z, z + h, 5), "stone_dark")
        z += h * 0.7
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
