"""
scripts/blender/prop_hanging_cage.py - T0166 - iron gibbet cage on crooked post.

Hanging iron gibbet cage, woods/peak/dungeon dressing.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_hanging_cage"
SLOTS = ("metal", "wood")
SLOT_GREY = {"metal": 0.34, "wood": 0.40}
TRI_BUDGET = 260


def build():
    b = K.Builder(NAME)
    # crooked post
    b.add(K.cube(0.03, 0.03, 1.10), "wood", K.at(0.0, -0.06, 0.55))
    # cage: small box
    b.add(K.cube(0.18, 0.18, 0.24), "metal", K.at(0.0, -0.06, 0.95))
    # bars front face
    b.add(K.cube(0.18, 0.02, 0.06), "metal", K.at(0.0, -0.06, 0.88))
    b.add(K.cube(0.18, 0.02, 0.06), "metal", K.at(0.0, -0.06, 1.02))
    # chain links
    b.add(K.cube(0.04, 0.04, 0.05), "metal", K.at(0.0, -0.06, 0.72))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
