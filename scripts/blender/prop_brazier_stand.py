"""
scripts/blender/prop_brazier_stand.py - T0166 - Sinistral Peak tall brazier.

A tall iron/stone brazier with an ember bowl.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_brazier_stand"
SLOTS = ("metal", "stone_dark", "ember")
SLOT_GREY = {"metal": 0.34, "stone_dark": 0.30, "ember": 0.62}
TRI_BUDGET = 260


def build():
    b = K.Builder(NAME)
    # stone base
    b.add(K.cube(0.20, 0.20, 0.10), "stone_dark", K.at(0.0, 0.0, 0.10))
    # tall iron pedestal
    b.add(K.cube(0.05, 0.05, 0.80), "metal", K.at(0.0, 0.0, 0.90))
    # bowl rim
    b.add(K.cube(0.18, 0.18, 0.025), "metal", K.at(0.0, 0.0, 1.26))
    # ember bed
    b.add(K.cube(0.14, 0.14, 0.04), "ember", K.at(0.0, 0.0, 1.28))
    # snaps: broken posts at corners
    b.add(K.cube(0.025, 0.025, 0.35), "metal", K.at(-0.15, -0.15, 0.85))
    b.add(K.cube(0.025, 0.025, 0.35), "metal", K.at(0.15, 0.15, 0.85))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
