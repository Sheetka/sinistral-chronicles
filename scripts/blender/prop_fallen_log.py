"""
scripts/blender/prop_fallen_log.py - T0166 - Whispering Woods fallen log.

A mossy hollow trunk lying on the forest floor.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_fallen_log"
SLOTS = ("bark", "moss")
SLOT_GREY = {"bark": 0.36, "moss": 0.30}
TRI_BUDGET = 260


def build():
    b = K.Builder(NAME)
    # trunk body lying along X
    b.add(K.cube(0.55, 0.10, 0.10), "bark", K.at(0.0, 0.0, 0.10))
    # hollow end (dark) - moss covering the top
    b.add(K.cube(0.50, 0.07, 0.03), "moss", K.at(0.0, 0.0, 0.21))
    # broken stump nub
    b.add(K.cube(0.06, 0.12, 0.16), "bark", K.at(-0.42, 0.0, 0.16))
    # moss patch
    b.add(K.cube(0.18, 0.06, 0.04), "moss", K.at(0.20, 0.0, 0.22))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
