"""
scripts/blender/tree_willow.py - F0016 Biome Trees & Plants Pack - the weeping willow.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/tree_willow.py
  node scripts/convert-3d-model.js tree_willow

A short thick trunk + six drooping leaf curtains that flare wide near the
ground.  Origin at the foot of the trunk, +Z up, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "tree_willow"
SLOTS = ("bark", "leaf", "leaf_dark")
SLOT_GREY = {"bark": 0.26, "leaf": 0.42, "leaf_dark": 0.30}
TRI_BUDGET = 300


def tr(x, y, z, rx=0.0, ry=0.0, rz=0.0):
    """Translate after rotating the part: rx, then ry, then rz, then move."""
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
    # the trunk: a short thick 6-sided prism
    b.add(K.prism(0.16, 0.10, 0.0, 0.55, 6), "bark")
    # six hanging curtains: wide at the bottom, narrow where they meet the crown
    for i in range(6):
        az = 60.0 * i
        tilt = 12.0 + 6.0 * (i % 3)
        mat = "leaf_dark" if i % 3 == 2 else "leaf"
        b.add(K.prism(0.17, 0.02, -0.55, 0.0, 4), mat,
              tr(0.0, 0.0, 0.60, ry=tilt, rz=az))
    # two upward limb stubs at the crown
    b.add(K.prism(0.03, 0.0, 0.0, 0.35, 4), "bark", tr(0.06, 0.0, 0.55, ry=-30.0))
    b.add(K.prism(0.03, 0.0, 0.0, 0.30, 4), "bark",
          tr(-0.05, -0.04, 0.55, ry=35.0, rz=40.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)