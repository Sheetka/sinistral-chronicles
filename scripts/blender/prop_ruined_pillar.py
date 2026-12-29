"""
scripts/blender/prop_ruined_pillar.py - T0166 - Sinistral Peak ruined pillar.

A broken basalt column with a snapped top.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_ruined_pillar"
SLOTS = ("stone_dark", "stone")
SLOT_GREY = {"stone_dark": 0.30, "stone": 0.52}
TRI_BUDGET = 150


def build():
    b = K.Builder(NAME)
    # base plinth
    b.add(K.cube(0.28, 0.28, 0.12), "stone_dark", K.at(0.0, 0.0, 0.12))
    # shaft
    b.add(K.cube(0.18, 0.18, 0.60), "stone", K.at(0.0, 0.0, 0.72))
    # jagged broken top
    b.add(K.prism(0.16, 0.0, 1.32, 1.55, 4), "stone_dark", K.at(0.0, 0.0, 0.0))
    # fallen fragment
    b.add(K.cube(0.10, 0.10, 0.08), "stone", K.at(0.30, 0.12, 0.08))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
