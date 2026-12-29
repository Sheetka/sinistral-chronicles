"""
scripts/blender/prop_skeleton_pile.py - T0166 - woods/peak/dungeon creepy dressing.

Scattered ribcage, skull and limb bones.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_skeleton_pile"
SLOTS = ("stone_dark",)
SLOT_GREY = {"stone_dark": 0.30}
TRI_BUDGET = 220


def build():
    b = K.Builder(NAME)
    # skull
    b.add(K.prism(0.09, 0.08, 0.04, 0.10, 6), "stone_dark", K.at(0.0, 0.0, 0.07))
    # ribcage blocks
    b.add(K.cube(0.14, 0.04, 0.08), "stone_dark", K.at(-0.06, 0.0, 0.06))
    b.add(K.cube(0.14, 0.04, 0.08), "stone_dark", K.at(-0.06, 0.0, 0.10))
    b.add(K.cube(0.14, 0.04, 0.08), "stone_dark", K.at(-0.06, 0.0, 0.14))
    # limb bones
    b.add(K.cube(0.02, 0.02, 0.18), "stone_dark", K.at(0.08, 0.0, 0.10))
    b.add(K.cube(0.02, 0.02, 0.18), "stone_dark", K.at(0.10, -0.04, 0.10))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
