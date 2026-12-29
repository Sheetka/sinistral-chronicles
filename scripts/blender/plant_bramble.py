"""
scripts/blender/plant_bramble.py - F0016 Biome Trees & Plants Pack - bramble bush.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/plant_bramble.py
   node scripts/convert-3d-model.js plant_bramble

A low tangled bramble: six arching woody stems and a scatter of leaf clumps.
Origin at the ground contact, +Z up, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "plant_bramble"
SLOTS = ("bark", "leaf", "leaf_dark")
SLOT_GREY = {"bark": 0.26, "leaf": 0.42, "leaf_dark": 0.30}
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
    stems = [(30.0, 55.0), (90.0, 45.0), (150.0, 60.0),
             (210.0, 50.0), (270.0, 58.0), (330.0, 48.0)]
    for az, tilt in stems:
        b.add(K.prism(0.025, 0.0, 0.0, 0.42, 4), "bark",
              tr(0.0, 0.0, 0.02, ry=tilt, rz=az))
    for i in range(5):
        az = 72.0 * i
        tilt = 30.0 + 10.0 * (i % 3)
        mat = "leaf_dark" if i % 2 else "leaf"
        b.add(K.prism(0.09, 0.0, 0.0, 0.22, 4), mat,
              tr(0.0, 0.0, 0.10, ry=tilt, rz=az + 20.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)