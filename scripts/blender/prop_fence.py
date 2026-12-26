"""
scripts/blender/prop_fence.py - T090 - the Crofts fence segment.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_fence.py
  node scripts/convert-3d-model.js assets/models/prop_fence.glb

A low timber fence segment (T090) for the Crofts and the Apothecary gardens:
two capped posts and two rails, a full 1 u long so neighbouring segments
butt flush along a garden edge.  Runs along Blender X; origin at the ground
centre of the segment, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_fence"
SLOTS = ("wood", "stone_dark")
SLOT_GREY = {"wood": 0.40, "stone_dark": 0.30}
TRI_BUDGET = 100


def build():
    b = K.Builder(NAME)
    for px in (0.44, -0.44):
        b.add(K.cube(0.045, 0.045, 0.24), "wood", K.at(px, 0.0, 0.24))
        b.add(K.cube(0.058, 0.058, 0.02), "stone_dark", K.at(px, 0.0, 0.49))
    b.add(K.cube(0.44, 0.028, 0.025), "wood", K.at(0.0, 0.0, 0.205))
    b.add(K.cube(0.44, 0.028, 0.025), "wood", K.at(0.0, 0.0, 0.345))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
