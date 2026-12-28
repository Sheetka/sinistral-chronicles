"""
scripts/blender/tree_birch.py - F0016 Biome Trees & Plants Pack - the slender birch.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/tree_birch.py
   node scripts/convert-3d-model.js tree_birch

A slim pale-trunked tree with a small airy canopy of four faceted leaf pyramids.
Origin at the foot of the trunk, +Z up, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "tree_birch"
SLOTS = ("bark", "leaf", "leaf_dark")
SLOT_GREY = {"bark": 0.26, "leaf": 0.42, "leaf_dark": 0.30}
TRI_BUDGET = 300


def tr(x, y, z, rx=0.0, ry=0.0, rz=0.0):
    m = Matrix.Translation((x, y, z))
    if rz:
        m = m @ Matrix.Rotation(math.radians(rz), 4, "Z")
    if ry:
        m = m @ Matrix.Rotation(math.radians(ry), 4, "Y")
    if rx:
        m = m @ Matrix.Rotation(math.radians(rx), 4, "X")
    return m


def build():
    b = K.Builder(NAME)
    # slender trunk
    b.add(K.prism(0.085, 0.055, 0.0, 0.80, 6), "bark")
    # secondary stem
    b.add(K.prism(0.025, 0.0, 0.0, 0.45, 4), "bark", tr(0.05, 0.0, 0.72, ry=25.0))
    # airy canopy of four small 4-sided pyramids
    b.add(K.prism(0.16, 0.0, 0.0, 0.34, 4), "leaf", tr(0.0, 0.0, 0.92))
    b.add(K.prism(0.13, 0.0, 0.0, 0.30, 4), "leaf",
          tr(0.14, -0.05, 0.82, ry=20.0, rz=30.0))
    b.add(K.prism(0.12, 0.0, 0.0, 0.28, 4), "leaf_dark",
          tr(-0.13, 0.06, 0.85, ry=-18.0, rz=210.0))
    b.add(K.prism(0.10, 0.0, 0.0, 0.24, 4), "leaf", tr(0.02, 0.10, 1.08))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)