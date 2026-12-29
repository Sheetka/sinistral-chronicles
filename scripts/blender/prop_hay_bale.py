"""
scripts/blender/prop_hay_bale.py - T0165 - orchard hay bale.

A round hay bale for orchards and cottages.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_hay_bale"
SLOTS = ("cloth",)
SLOT_GREY = {"cloth": 0.56}
TRI_BUDGET = 150


def build():
    b = K.Builder(NAME)
    # hay bale disc (0..0.24)
    b.add(K.prism(0.24, 0.20, 0.0, 0.12, 10), "cloth")
    b.add(K.prism(0.20, 0.24, 0.12, 0.24, 10), "cloth")
    # binding twine band
    b.add(K.cube(0.26, 0.022, 0.02), "cloth", K.at(0.0, 0.0, 0.06))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
