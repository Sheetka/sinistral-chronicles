"""
scripts/blender/prop_cottage.py - T090 - the south-west Crofts cottage.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_cottage.py
  node scripts/convert-3d-model.js assets/models/prop_cottage.glb

A compact Tudor timber-and-stone cottage (T090), reusable 3-4x around the
south-west Crofts with varied rotations: a rubble-stone ground floor, an
oversailing jetty beam, a timber-framed upper storey, a slate gable roof
(ridge along X), an iron-strapped door, a shuttered window, a ridge chimney
and corner ivy.  Footprint 1.24 x 1.0 u; front = Blender -Y, origin at the
ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_cottage"
SLOTS = ("stone", "stone_dark", "wood", "leaf", "cloth")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30, "wood": 0.40,
             "leaf": 0.34, "cloth": 0.56}
TRI_BUDGET = 320


def build():
    b = K.Builder(NAME)
    # rubble-stone ground floor (walls to 0.90 u)
    b.add(K.cube(0.62, 0.50, 0.45), "stone", K.at(0.0, 0.0, 0.45))
    # oversailing jetty beam + timber-framed upper storey
    b.add(K.cube(0.66, 0.53, 0.045), "wood", K.at(0.0, 0.0, 0.925))
    b.add(K.cube(0.62, 0.50, 0.26), "stone", K.at(0.0, 0.0, 1.04))
    for px, py in ((0.62, 0.50), (0.62, -0.50), (-0.62, 0.50), (-0.62, -0.50)):
        b.add(K.cube(0.055, 0.055, 0.30), "wood", K.at(px, py, 1.04))
    # slate gable roof (ridge along X)
    b.add(K.gable(1.45, 1.25, 0.42), "stone_dark", K.at(0.0, 0.0, 1.17))
    # front (Blender -Y): iron-strapped door + shuttered window
    b.add(K.cube(0.18, 0.03, 0.27), "stone_dark", K.at(0.10, -0.515, 0.25))
    b.add(K.cube(0.13, 0.035, 0.22), "wood", K.at(0.10, -0.515, 0.24))
    b.add(K.cube(0.12, 0.03, 0.10), "stone_dark", K.at(-0.28, -0.515, 0.55))
    b.add(K.cube(0.05, 0.03, 0.13), "wood", K.at(-0.44, -0.515, 0.55))
    # upper-storey window (lit cloth curtain)
    b.add(K.cube(0.10, 0.03, 0.10), "cloth", K.at(-0.20, -0.515, 1.05))
    # ridge chimney with a cap
    b.add(K.cube(0.10, 0.10, 0.20), "stone", K.at(0.42, 0.10, 1.66))
    b.add(K.cube(0.125, 0.125, 0.03), "stone_dark", K.at(0.42, 0.10, 1.855))
    # corner ivy climbing the front-left ground floor
    b.add(K.cube(0.05, 0.03, 0.55), "leaf", K.at(-0.585, -0.505, 0.30))
    b.add(K.cube(0.03, 0.05, 0.40), "leaf", K.at(-0.60, -0.46, 0.42))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
