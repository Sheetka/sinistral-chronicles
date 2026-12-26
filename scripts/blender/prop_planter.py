"""
scripts/blender/prop_planter.py - T090 - Selina's herb planter.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_planter.py
  node scripts/convert-3d-model.js assets/models/prop_planter.glb

A fenced herb garden plot / planter box (T090) for Selina's Apothecary &
Gardens: a stone box with a timber rim, dark soil, six herb cones (leaf)
and a small bean trellis at the back.  Front = Blender -Y, origin at the
ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_planter"
SLOTS = ("stone", "stone_dark", "wood", "leaf")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30, "wood": 0.40, "leaf": 0.34}
TRI_BUDGET = 200


def build():
    b = K.Builder(NAME)
    # stone box + timber rim + soil
    b.add(K.cube(0.55, 0.30, 0.13), "stone", K.at(0.0, 0.0, 0.13))
    b.add(K.cube(0.58, 0.33, 0.02), "wood", K.at(0.0, 0.0, 0.27))
    b.add(K.cube(0.50, 0.25, 0.02), "stone_dark", K.at(0.0, 0.0, 0.26))
    # herb cones at varied heights
    for hx, hy, h in ((-0.35, -0.12, 0.44), (-0.15, 0.10, 0.50),
                      (0.02, -0.16, 0.40), (0.18, 0.12, 0.52),
                      (0.33, -0.08, 0.46), (0.40, 0.14, 0.42)):
        b.add(K.prism(0.05, 0.0, 0.26, h, 5), "leaf", K.at(hx, hy, 0.0))
    # bean trellis at the back: two stakes + a crossbar
    b.add(K.cube(0.02, 0.02, 0.28), "wood", K.at(-0.18, 0.24, 0.40))
    b.add(K.cube(0.02, 0.02, 0.28), "wood", K.at(0.18, 0.24, 0.40))
    b.add(K.cube(0.22, 0.02, 0.02), "wood", K.at(0.0, 0.24, 0.50))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
