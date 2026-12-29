"""
scripts/blender/prop_cairn.py - T0166 - Sinistral Peak trail cairn.

Stacked trail-marker stones.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_cairn"
SLOTS = ("stone", "stone_dark")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30}
TRI_BUDGET = 200


def build():
    b = K.Builder(NAME)
    # stacked stones, decreasing size
    sizes = ((0.26, 0.18, 0.10), (0.20, 0.14, 0.10), (0.15, 0.11, 0.10),
             (0.10, 0.08, 0.10), (0.06, 0.05, 0.08))
    z = 0.0
    for i, (w, d, h) in enumerate(sizes):
        mat = "stone_dark" if i % 2 == 0 else "stone"
        b.add(K.cube(w, d, h), mat, K.at(0.0, 0.0, z + h))
        z += h * 2.0
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
