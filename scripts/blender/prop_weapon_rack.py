"""
scripts/blender/prop_weapon_rack.py - T0165 - foundry/market weapon rack.

Wooden rack holding spears and swords; low-poly silhouette read.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_weapon_rack"
SLOTS = ("wood", "metal")
SLOT_GREY = {"wood": 0.40, "metal": 0.34}
TRI_BUDGET = 220


def build():
    b = K.Builder(NAME)
    # upright posts
    b.add(K.cube(0.035, 0.035, 0.70), "wood", K.at(0.30, 0.0, 0.35))
    b.add(K.cube(0.035, 0.035, 0.70), "wood", K.at(-0.30, 0.0, 0.35))
    # horizontal rails
    b.add(K.cube(0.64, 0.03, 0.035), "wood", K.at(0.0, 0.0, 0.70))
    b.add(K.cube(0.64, 0.03, 0.035), "wood", K.at(0.0, 0.0, 0.30))
    b.add(K.cube(0.64, 0.03, 0.035), "wood", K.at(0.0, 0.0, 0.10))
    # spears leaning (metal, thin long blades)
    b.add(K.cube(0.02, 0.02, 0.60), "metal", K.at(0.25, -0.08, 0.55))
    b.add(K.cube(0.02, 0.02, 0.55), "metal", K.at(0.22, -0.05, 0.55))
    b.add(K.cube(0.02, 0.02, 0.50), "metal", K.at(0.19, -0.02, 0.55))
    # swords hanging
    b.add(K.cube(0.015, 0.015, 0.42), "metal", K.at(-0.22, 0.06, 0.62))
    b.add(K.cube(0.015, 0.015, 0.38), "metal", K.at(-0.20, 0.04, 0.62))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
