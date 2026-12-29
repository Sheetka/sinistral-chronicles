"""
scripts/blender/prop_notice_board.py - T0165 - watchpost/gates notice board.

Roofed wooden notice board for the Watchpost and Gates.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_notice_board"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 160


def build():
    b = K.Builder(NAME)
    # post
    b.add(K.cube(0.035, 0.035, 0.55), "wood", K.at(0.0, 0.0, 0.275))
    # board
    b.add(K.cube(0.45, 0.02, 0.30), "wood", K.at(0.0, 0.0, 0.55))
    # small roof
    b.add(K.cube(0.50, 0.03, 0.35), "stone_dark", K.at(0.0, 0.0, 0.72))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
