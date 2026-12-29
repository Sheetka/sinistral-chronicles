"""
scripts/blender/prop_well.py - T0165 - the Elcid Village Well.

A stone well with timber frame, shingled roof and a hanging bucket.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_well"
SLOTS = ("wood", "stone_dark", "stone")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30, "stone": 0.52}
TRI_BUDGET = 400


def build():
    b = K.Builder(NAME)
    # stone basin ring, sits on the ground
    b.add(K.prism(0.34, 0.30, 0.0, 0.26, 6), "stone")
    b.add(K.prism(0.30, 0.28, 0.26, 0.34, 6), "stone_dark")
    # dark inner well mouth
    b.add(K.prism(0.26, 0.26, 0.34, 0.36, 6), "stone_dark")
    # four timber frame posts
    for px in (0.28, -0.28):
        for py in (0.28, -0.28):
            b.add(K.cube(0.035, 0.035, 0.40), "wood", K.at(px, py, 0.50))
    # top beams across the frame
    b.add(K.cube(0.40, 0.035, 0.035), "wood", K.at(0.0, 0.28, 0.90))
    b.add(K.cube(0.40, 0.035, 0.035), "wood", K.at(0.0, -0.28, 0.90))
    # two pitched roof slabs
    b.add(K.cube(0.30, 0.42, 0.025), "stone_dark",
          K.at(0.16, 0.0, 0.99))
    b.add(K.cube(0.30, 0.42, 0.025), "stone_dark",
          K.at(-0.16, 0.0, 0.99))
    # hanging bucket in the shaft
    b.add(K.cube(0.07, 0.07, 0.075), "wood", K.at(0.0, 0.0, 0.55))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
