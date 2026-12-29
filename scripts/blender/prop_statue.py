"""
scripts/blender/prop_statue.py - T0165 - chapel statue.

Weathered stone plinth with a hooded figure silhouette.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_statue"
SLOTS = ("stone", "stone_dark")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30}
TRI_BUDGET = 300


def build():
    b = K.Builder(NAME)
    # plinth
    b.add(K.cube(0.30, 0.22, 0.30), "stone", K.at(0.0, 0.0, 0.30))
    # plinth top slab
    b.add(K.cube(0.34, 0.26, 0.03), "stone_dark", K.at(0.0, 0.0, 0.45))
    # hooded figure: cloak body
    b.add(K.cube(0.10, 0.08, 0.16), "stone_dark", K.at(0.0, 0.0, 0.65))
    # hood
    b.add(K.prism(0.08, 0.0, 0.72, 0.80, 4), "stone_dark", K.at(0.0, 0.0, 0.0))
    # robe drape
    b.add(K.cube(0.07, 0.05, 0.14), "stone", K.at(0.0, 0.0, 0.58))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
