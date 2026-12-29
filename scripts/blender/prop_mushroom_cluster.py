"""
scripts/blender/prop_mushroom_cluster.py - T0166 - forest fungi cluster.

A cluster of pale mushrooms with mossy soil at the foot.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_mushroom_cluster"
SLOTS = ("leaf", "moss")
SLOT_GREY = {"leaf": 0.34, "moss": 0.30}
TRI_BUDGET = 170


def build():
    b = K.Builder(NAME)
    # soil base
    b.add(K.cube(0.18, 0.18, 0.04), "moss", K.at(0.0, 0.0, 0.04))
    # three mushroom stems + caps (stacked cones)
    for mx, mh in ((-0.10, 0.10), (0.0, 0.16), (0.10, 0.08)):
        b.add(K.prism(0.025, 0.015, 0.0, mh, 5), "leaf", K.at(mx, 0.0, 0.08))
        b.add(K.prism(0.07, 0.0, 0.0, 0.06, 5), "leaf", K.at(mx, 0.0, 0.08 + mh + 0.06))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
