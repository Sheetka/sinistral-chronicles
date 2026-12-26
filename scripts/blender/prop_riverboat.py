"""
scripts/blender/prop_riverboat.py - T0090 - the compact passenger riverboat.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_riverboat.py
  node scripts/convert-3d-model.js assets/models/prop_riverboat.glb

A compact wooden river skiff (T090): 1.72 u long x 0.52 u beam, low freeboard
(gunwale 0.27 u, lantern top 0.58 u) so she sails cleanly under the
prop_canal_bridge arch (0.80 u interior clearance).  Two thwarts, two oars
resting on the gunwales, a stern lantern and a rolled cloth tarp.
Front = Blender -Y, origin at the waterline keel, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_riverboat"
SLOTS = ("wood", "stone_dark", "cloth")
SLOT_GREY = {"wood": 0.42, "stone_dark": 0.30, "cloth": 0.56}
TRI_BUDGET = 260


def build():
    b = K.Builder(NAME)
    # hull: floor, sides, stern, V-prow (bow = +X)
    b.add(K.cube(0.72, 0.21, 0.03), "wood", K.at(0.0, 0.0, 0.06))
    b.add(K.cube(0.72, 0.045, 0.105), "wood", K.at(0.0, 0.205, 0.135))
    b.add(K.cube(0.72, 0.045, 0.105), "wood", K.at(0.0, -0.205, 0.135))
    b.add(K.cube(0.065, 0.25, 0.105), "wood", K.at(-0.785, 0.0, 0.135))
    b.add(K.cube(0.20, 0.21, 0.105), "wood",
          Matrix.Translation((0.79, 0.13, 0.135)) @ Matrix.Rotation(math.radians(-32.0), 4, "Y"))
    b.add(K.cube(0.20, 0.21, 0.105), "wood",
          Matrix.Translation((0.79, -0.13, 0.135)) @ Matrix.Rotation(math.radians(32.0), 4, "Y"))
    # gunwale trim along both sides
    b.add(K.cube(0.72, 0.05, 0.016), "wood", K.at(0.0, 0.21, 0.256))
    b.add(K.cube(0.72, 0.05, 0.016), "wood", K.at(0.0, -0.21, 0.256))
    # two thwarts (benches)
    b.add(K.cube(0.08, 0.16, 0.025), "wood", K.at(-0.22, 0.0, 0.165))
    b.add(K.cube(0.08, 0.16, 0.025), "wood", K.at(0.22, 0.0, 0.165))
    # two oars resting across the gunwales (shaft + blade)
    for sx, deg in ((1.0, 58.0), (-1.0, -58.0)):
        m = (Matrix.Translation((0.05 * sx, 0.24 * sx, 0.29))
             @ Matrix.Rotation(math.radians(deg), 4, "Y"))
        b.add(K.cube(0.42, 0.018, 0.018), "wood", m)
        b.add(K.cube(0.10, 0.014, 0.05), "wood",
              m @ Matrix.Translation((0.46, 0.0, 0.0)))
    # stern lantern: post + arm + iron cage
    b.add(K.cube(0.025, 0.025, 0.16), "wood", K.at(-0.66, 0.0, 0.40))
    b.add(K.cube(0.09, 0.02, 0.02), "wood", K.at(-0.585, 0.0, 0.545))
    b.add(K.cube(0.05, 0.05, 0.07), "stone_dark", K.at(-0.51, 0.0, 0.50))
    # rolled cloth tarp stowed aft
    b.add(K.cube(0.17, 0.09, 0.09), "cloth", K.at(-0.42, -0.10, 0.31))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
