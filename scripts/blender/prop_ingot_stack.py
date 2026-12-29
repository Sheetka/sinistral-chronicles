"""
scripts/blender/prop_ingot_stack.py - T0165 - Foundry ingot stack.

Stacked metal ingots and a coal lump, for the Foundry Annex.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_ingot_stack"
SLOTS = ("stone_dark", "metal")
SLOT_GREY = {"stone_dark": 0.30, "metal": 0.34}
TRI_BUDGET = 240


def build():
    b = K.Builder(NAME)
    # coal lump (0..0.10)
    b.add(K.prism(0.14, 0.095, 0.0, 0.10, 6), "stone_dark")
    # four ingots stacked on the coal
    for hx in (-0.10, -0.06, 0.0, 0.06):
        b.add(K.cube(0.035, 0.085, 0.055), "metal", K.at(hx, 0.0, 0.155))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
