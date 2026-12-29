"""
scripts/blender/plant_tall_grass.py - F0016 Biome Trees & Plants Pack - tall grass tuft.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/plant_tall_grass.py
   node scripts/convert-3d-model.js plant_tall_grass

A meadow tuft of twelve splayed grass blades.  Origin at the ground contact,
+Z up, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "plant_tall_grass"
SLOTS = ("leaf", "leaf_dark")
SLOT_GREY = {"leaf": 0.42, "leaf_dark": 0.30}
TRI_BUDGET = 200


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
    for i in range(12):
        az = 30.0 * i
        tilt = 12.0 + 8.0 * (i % 4)
        h = 0.30 + 0.05 * (i % 3)
        mat = "leaf_dark" if i % 2 else "leaf"
        b.add(K.prism(0.018, 0.0, 0.0, h, 4), mat,
              tr(0.0, 0.0, 0.0, ry=tilt, rz=az))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)