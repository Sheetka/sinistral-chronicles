"""
scripts/blender/prop_ruined_cart.py - T0166 - overworld ruined cart.

A broken wagon wheel and frame, roadside wreckage.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_ruined_cart"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 240


def build():
    b = K.Builder(NAME)
    # axle
    b.add(K.cube(0.45, 0.02, 0.02), "wood", K.at(0.0, 0.0, 0.14))
    # one upright hub / broken wheel stubs
    b.add(K.prism(0.10, 0.06, 0.04, 0.16, 8), "stone_dark", K.at(0.0, 0.0, 0.12))
    b.add(K.prism(0.10, 0.06, 0.04, 0.16, 8), "stone_dark", K.at(0.45, 0.0, 0.12))
    # snapped frame beam leaning
    b.add(K.cube(0.55, 0.025, 0.025), "wood",
          K.at(0.0, -0.06, 0.18))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
