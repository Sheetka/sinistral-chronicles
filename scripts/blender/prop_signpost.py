"""
scripts/blender/prop_signpost.py - T0166 - overworld directional signpost.

Wooden post with directional arms.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_signpost"
SLOTS = ("wood",)
SLOT_GREY = {"wood": 0.40}
TRI_BUDGET = 120


def build():
    b = K.Builder(NAME)
    # post
    b.add(K.cube(0.04, 0.04, 0.95), "wood", K.at(0.0, 0.0, 0.475))
    # three directional arms
    b.add(K.cube(0.16, 0.03, 0.03), "wood", K.at(0.12, 0.0, 0.95))
    b.add(K.cube(0.16, 0.03, 0.03), "wood", K.at(-0.10, -0.08, 0.85))
    b.add(K.cube(0.16, 0.03, 0.03), "wood", K.at(0.06, 0.06, 0.75))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
