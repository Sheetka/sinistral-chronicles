"""
scripts/blender/prop_hedge.py - F0021 - Elcid grass-lawn dressing.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_hedge.py
  node scripts/convert-3d-model.js assets/models/prop_hedge.glb

A low hedge / shrub cluster (F0021): bark-crown base with leaf mounds on top,
for dressing the bare Elcid lawns. Front = Blender -Y, origin at ground centre,
1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_hedge"
SLOTS = ("bark", "leaf")
SLOT_GREY = {"bark": 0.34, "leaf": 0.50}
TRI_BUDGET = 200


def leaf_mound(b, cx, cy, r, z0, z1):
    b.add(K.prism(r * 0.95, r * 0.70, z0, z1, 6, cx, cy), "leaf")
    b.add(K.prism(r * 0.55, r * 0.25, z0, z1, 6, cx, cy), "leaf")


def build():
    b = K.Builder(NAME)
    # trunk base rings (two staggered crowns)
    b.add(K.prism(0.20, 0.17, 0.0, 0.14, 8), "bark")
    b.add(K.prism(0.17, 0.12, 0.14, 0.20, 8), "bark")
    # leaf mounds
    leaf_mound(b, -0.08, 0.02, 0.22, 0.18, 0.44)
    leaf_mound(b, 0.10, -0.06, 0.20, 0.16, 0.42)
    leaf_mound(b, 0.00, 0.14, 0.18, 0.14, 0.40)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
