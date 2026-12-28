"""
scripts/blender/bg_pillar_ruin.py - T0135 - battlefield midground silhouette:
the broken gothic pillar stack (bg_pillar_ruin).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_pillar_ruin.py

  node scripts/convert-3d-model.js assets/models/bg_pillar_ruin.glb

A shattered wayside pillar for the T0084 battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~0.9 u wide x ~1.65 u tall -
battered plinth, two octagonal drums, one tilted and snapped off jagged,
plus a fallen drum and rubble at the foot.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_pillar_ruin"
SLOTS = ("stone", "stone_dark")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rot_y(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def rot_x(deg):
    return Matrix.Rotation(math.radians(deg), 4, "X")


def rot_z(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Z")


def place(x, y, z, rx=0.0, ry=0.0, rz=0.0):
    m = Matrix.Translation((x, y, z))
    if rx:
        m = m @ rot_x(rx)
    if ry:
        m = m @ rot_y(ry)
    if rz:
        m = m @ rot_z(rz)
    return m


def build():
    b = K.Builder(NAME)
    # 0) battered plinth + base ring
    b.add(K.taper(0.42, 0.42, 0.34, 0.36, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    b.add(K.prism(0.34, 0.30, 0.14, 0.34, 8), "stone", K.at(0.0, 0.0, 0.0))
    # 1) the standing half: lower drum + band ring
    b.add(K.prism(0.26, 0.245, 0.34, 0.92, 8), "stone", K.at(0.0, 0.0, 0.0))
    b.add(K.prism(0.285, 0.285, 0.92, 1.02, 8), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 2) the tilted, snapped-off upper drum
    b.add(K.prism(0.235, 0.215, 0.00, 0.44, 8), "stone", place(0.02, 0.0, 1.02, ry=9.0))
    # 3) jagged broken stump + two shards on the break
    b.add(K.taper(0.21, 0.21, 0.15, 0.11, 0.00, 0.20), "stone", place(0.089, 0.0, 1.455, ry=-14.0))
    b.add(K.cube(0.07, 0.06, 0.09), "stone_dark", place(0.10, 0.10, 1.66, ry=-30.0, rz=25.0))
    b.add(K.cube(0.055, 0.05, 0.07), "stone_dark", place(0.16, -0.09, 1.70, ry=-20.0, rz=-40.0))
    # 4) the fallen drum, rolled to one side
    b.add(K.prism(0.19, 0.19, 0.00, 0.34, 6), "stone", place(0.58, -0.34, 0.19, rx=90.0))
    # 5) rubble at the foot
    b.add(K.taper(0.10, 0.08, 0.06, 0.045, 0.00, 0.13), "stone_dark",
          place(-0.45, 0.17, 0.0, rz=30.0, ry=12.0))
    b.add(K.taper(0.085, 0.065, 0.055, 0.04, 0.00, 0.11), "stone_dark",
          place(0.34, 0.45, 0.0, rz=-50.0, ry=-10.0))
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
