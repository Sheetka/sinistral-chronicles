"""
scripts/blender/prop_waystone.py - T0166 - mossy carved waystone.

An upright standing stone with moss banding.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_waystone"
SLOTS = ("stone", "moss")
SLOT_GREY = {"stone": 0.52, "moss": 0.30}
TRI_BUDGET = 150


def build():
    b = K.Builder(NAME)
    # main stone slab, top slightly narrower
    b.add(K.taper(0.18, 0.10, 0.12, 0.06, 0.0, 1.30), "stone", K.at(0.0, 0.0, 0.0))
    # moss band at base
    b.add(K.cube(0.20, 0.10, 0.05), "moss", K.at(0.0, 0.0, 0.05))
    # carving notch
    b.add(K.cube(0.05, 0.02, 0.25), "moss", K.at(0.0, 0.10, 0.70))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
