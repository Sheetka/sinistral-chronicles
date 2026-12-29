"""
scripts/blender/prop_wheelbarrow.py - T0165 - orchard wheelbarrow.

Wheelbarrow with wooden tray and stone_dark iron tub tip.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_wheelbarrow"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 260


def build():
    b = K.Builder(NAME)
    # tray
    b.add(K.cube(0.30, 0.10, 0.05), "wood", K.at(-0.05, 0.0, 0.40))
    # handles
    b.add(K.cube(0.02, 0.34, 0.02), "wood", K.at(-0.15, 0.0, 0.46))
    b.add(K.cube(0.02, 0.34, 0.02), "wood", K.at(0.05, 0.0, 0.46))
    # front wheel hub
    b.add(K.prism(0.085, 0.0, 0.30, 0.44, 8), "stone_dark", K.at(0.22, 0.0, 0.16))
    # wheel axle
    b.add(K.cube(0.02, 0.02, 0.20), "stone_dark", K.at(0.22, 0.0, 0.16))
    # leg supports
    b.add(K.cube(0.025, 0.045, 0.10), "wood", K.at(-0.10, -0.045, 0.34))
    b.add(K.cube(0.025, 0.045, 0.10), "wood", K.at(0.10, -0.045, 0.34))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
