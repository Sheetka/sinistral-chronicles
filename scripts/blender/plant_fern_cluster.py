"""
scripts/blender/plant_fern_cluster.py - F0016 Biome Trees & Plants Pack - fern cluster.

   "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
       --background --python scripts/blender/plant_fern_cluster.py
   node scripts/convert-3d-model.js plant_fern_cluster

A low rosette of nine arching fronds fanning out from a single root point.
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

NAME = "plant_fern_cluster"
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
    for i in range(9):
        az = 40.0 * i
        tilt = 35.0 + 10.0 * (i % 3)
        h = 0.40 + 0.06 * (i % 2)
        mat = "leaf_dark" if i % 2 else "leaf"
        b.add(K.prism(0.02, 0.0, 0.0, h, 4), mat, tr(0.0, 0.0, 0.02, ry=tilt, rz=az))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)