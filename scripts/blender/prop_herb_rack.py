"""
scripts/blender/prop_herb_rack.py - T0165 - drying herb rack.

Wooden frame with hanging herb bundles (leaf), for the Apothecary.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_herb_rack"
SLOTS = ("wood", "leaf")
SLOT_GREY = {"wood": 0.40, "leaf": 0.34}
TRI_BUDGET = 200


def build():
    b = K.Builder(NAME)
    # upright posts
    b.add(K.cube(0.03, 0.03, 0.45), "wood", K.at(0.25, 0.0, 0.225))
    b.add(K.cube(0.03, 0.03, 0.45), "wood", K.at(-0.25, 0.0, 0.225))
    # crossbar
    b.add(K.cube(0.54, 0.025, 0.025), "wood", K.at(0.0, 0.0, 0.42))
    # hanging herb bundles (leaf cones)
    for hx in (-0.15, 0.0, 0.15):
        b.add(K.prism(0.045, 0.0, 0.36, 0.46, 5), "leaf", K.at(hx, 0.0, 0.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
