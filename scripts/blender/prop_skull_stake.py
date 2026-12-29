"""
scripts/blender/prop_skull_stake.py - T0166 - impaled skull warning post.

An impaled skull on a sharp post.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_skull_stake"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 140


def build():
    b = K.Builder(NAME)
    # post (0..1.00)
    b.add(K.cube(0.035, 0.035, 0.50), "wood", K.at(0.0, 0.0, 0.50))
    # sharpened top (1.00..1.18)
    b.add(K.prism(0.04, 0.0, 1.00, 1.18, 4), "wood")
    # impaled skull (0.98..1.10)
    b.add(K.prism(0.08, 0.07, 0.98, 1.10, 6), "stone_dark")
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
