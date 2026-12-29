"""
scripts/blender/tree_pine_tall.py - F0016 Biome Trees & Plants Pack - the tall pine.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/tree_pine_tall.py
   node scripts/convert-3d-model.js tree_pine_tall

A tall conifer: a 6-sided trunk with three stacked foliage tiers.
Origin at the foot of the trunk, +Z up, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "tree_pine_tall"
SLOTS = ("bark", "leaf", "leaf_dark")
SLOT_GREY = {"bark": 0.26, "leaf": 0.42, "leaf_dark": 0.30}
TRI_BUDGET = 300


def build():
    b = K.Builder(NAME)
    # trunk: 6-sided prism, 0.9 u tall
    b.add(K.prism(0.10, 0.06, 0.0, 0.9, 6), "bark")
    # tier A foliage
    b.add(K.prism(0.40, 0.24, 0.9, 1.32, 6), "leaf")
    # tier B foliage: narrower
    b.add(K.prism(0.36, 0.20, 1.32, 1.74, 6), "leaf")
    # tier C foliage: darkest tier
    b.add(K.prism(0.32, 0.15, 1.74, 2.12, 6), "leaf_dark")
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)