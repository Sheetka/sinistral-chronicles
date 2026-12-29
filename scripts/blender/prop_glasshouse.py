"""
scripts/blender/prop_glasshouse.py - T0165 - Apothecary glasshouse.

Small timber frame with glass panes, for Selina's Apothecary Gardens.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_glasshouse"
SLOTS = ("wood", "glass_warm")
SLOT_GREY = {"wood": 0.40, "glass_warm": 0.80}
TRI_BUDGET = 500


def build():
    b = K.Builder(NAME)
    # four corner posts
    for px in (0.30, -0.30):
        for pz in (0.30, -0.30):
            b.add(K.cube(0.03, 0.03, 0.60), "wood", K.at(px, 0.0, pz))
    # roof plate
    b.add(K.cube(0.66, 0.03, 0.66), "wood", K.at(0.0, 0.0, 0.66))
    # four glass panes (front/back/left/right slabs)
    b.add(K.cube(0.60, 0.025, 0.30), "glass_warm", K.at(0.0, -0.31, 0.30))
    b.add(K.cube(0.60, 0.025, 0.30), "glass_warm", K.at(0.0, 0.31, 0.30))
    b.add(K.cube(0.025, 0.60, 0.30), "glass_warm", K.at(-0.31, 0.0, 0.30))
    b.add(K.cube(0.025, 0.60, 0.30), "glass_warm", K.at(0.31, 0.0, 0.30))
    # soil mound inside
    b.add(K.cube(0.40, 0.40, 0.06), "glass_warm", K.at(0.0, 0.0, 0.04))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
