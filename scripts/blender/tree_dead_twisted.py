"""
scripts/blender/tree_dead_twisted.py - F0016 Biome Trees & Plants Pack - the dead twisted tree.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/tree_dead_twisted.py
   node scripts/convert-3d-model.js tree_dead_twisted

A bare bark-only snag: leaning, thin trunks with twisting branches, no foliage.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "tree_dead_twisted"
SLOTS = ("bark",)
SLOT_GREY = {"bark": 0.26}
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
    # main leaning trunk
    b.add(K.prism(0.13, 0.11, 0.0, 0.30, 6), "bark")
    # second segment lower down
    b.add(K.prism(0.11, 0.085, 0.0, 0.45, 6), "bark", tr(0.02, 0.0, 0.30, ry=8.0))
    # upper thinner segment
    b.add(K.prism(0.085, 0.05, 0.0, 0.50, 6), "bark",
          tr(0.10, 0.02, 0.72, ry=22.0, rz=15.0))
    # three twisted side branches (short cones)
    for i, rx in enumerate((12.0, 22.0, 30.0)):
        b.add(K.prism(0.025, 0.0, 0.0, 0.42, 4),
              "bark", tr(0.10, 0.05, 0.40, ry=rx, rz=-15.0 - i * 5.0))
    # a very thin apical twig at the very top
    b.add(K.prism(0.015, 0.0, 0.0, 0.25, 4), "bark", tr(-0.02, 0.0, 0.82, ry=-10.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)