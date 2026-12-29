"""
scripts/blender/prop_anvil.py - T0165 - Foundry anvil on stump.

A forged anvil on a wooden chopping block, for the Foundry Annex.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_anvil"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 180


def build():
    b = K.Builder(NAME)
    # chopping stump (0..0.30)
    b.add(K.prism(0.10, 0.075, 0.0, 0.30, 8), "wood")
    # anvil face slab (0.30..0.46)
    b.add(K.cube(0.12, 0.07, 0.03), "stone_dark", K.at(0.0, 0.0, 0.43))
    # anvil body (0.30..0.41)
    b.add(K.cube(0.085, 0.055, 0.055), "stone_dark", K.at(0.0, 0.0, 0.355))
    # horn
    b.add(K.cube(0.05, 0.04, 0.07), "stone_dark", K.at(-0.055, 0.0, 0.385))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
