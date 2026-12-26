"""
scripts/blender/prop_bench.py - T090 - the Chapel Close bench.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_bench.py
  node scripts/convert-3d-model.js assets/models/prop_bench.glb

A stone-footed timber bench (T090) for Chapel Close and the Wellmarket:
two stone plinth feet, a plank seat and a tilted backrest on wood uprights.
Front = Blender -Y, origin at the ground centre, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_bench"
SLOTS = ("stone", "wood", "stone_dark")
SLOT_GREY = {"stone": 0.52, "wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 140


def build():
    b = K.Builder(NAME)
    # stone plinth feet
    b.add(K.cube(0.07, 0.11, 0.24), "stone", K.at(0.42, 0.0, 0.24))
    b.add(K.cube(0.07, 0.11, 0.24), "stone", K.at(-0.42, 0.0, 0.24))
    # plank seat with a dark edge trim
    b.add(K.cube(0.58, 0.13, 0.045), "wood", K.at(0.0, 0.0, 0.525))
    b.add(K.cube(0.58, 0.135, 0.012), "stone_dark", K.at(0.0, 0.0, 0.478))
    # backrest: uprights + tilted slab
    b.add(K.cube(0.035, 0.035, 0.30), "wood", K.at(0.42, -0.11, 0.66))
    b.add(K.cube(0.035, 0.035, 0.30), "wood", K.at(-0.42, -0.11, 0.66))
    b.add(K.cube(0.58, 0.03, 0.11), "wood",
          Matrix.Translation((0.0, -0.115, 0.79))
          @ Matrix.Rotation(math.radians(-8.0), 4, "X"))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
