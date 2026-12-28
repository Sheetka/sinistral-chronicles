"""
scripts/blender/bg_arch_ruin.py - T0135 - battlefield midground silhouette:
the single-standing ruined arch (bg_arch_ruin).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_arch_ruin.py

  node scripts/convert-3d-model.js assets/models/bg_arch_ruin.glb

A lone survivor arch for the T0084 battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~1.7 u wide x ~1.8 u tall -
two battered piers carrying a T0134-grammar K.arch voussoir ring (proud
keystone), one pier crowned by a broken wall stub, rubble at the foot.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_arch_ruin"
SLOTS = ("stone", "stone_dark")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rot_z(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Z")


def rot_y(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def place(x, y, z, ry=0.0, rz=0.0):
    m = Matrix.Translation((x, y, z))
    if ry:
        m = m @ rot_y(ry)
    if rz:
        m = m @ rot_z(rz)
    return m


def build():
    b = K.Builder(NAME)
    # 0) the two surviving piers: battered footing + 6-gon shaft + impost cap
    for sx in (-0.52, 0.52):
        b.add(K.taper(0.16, 0.13, 0.12, 0.10, 0.00, 0.16), "stone_dark", K.at(sx, 0.0, 0.0))
        b.add(K.prism(0.11, 0.10, 0.16, 1.05, 6), "stone", K.at(sx, 0.0, 0.0))
        b.add(K.taper(0.15, 0.13, 0.11, 0.09, 1.05, 1.18), "stone_dark", K.at(sx, 0.0, 0.0))
    # 1) the voussoir ring (T0134 grammar helper) springing off both imposts
    K.arch(b, 0.0, -0.10, 1.18, 0.42, hw=0.10, wy=0.10, n=7)
    # 2) the broken wall stub riding the left pier
    b.add(K.cube(0.10, 0.09, 0.16), "stone", place(-0.72, 0.0, 1.34, rz=12.0))
    b.add(K.cube(0.08, 0.07, 0.10), "stone_dark", place(-0.70, 0.06, 1.50, ry=10.0, rz=-18.0))
    # 3) rubble at the foot
    b.add(K.taper(0.10, 0.08, 0.06, 0.045, 0.00, 0.13), "stone_dark",
          place(-0.80, 0.22, 0.0, rz=25.0, ry=12.0))
    b.add(K.taper(0.085, 0.065, 0.055, 0.04, 0.00, 0.11), "stone_dark",
          place(0.74, -0.30, 0.0, rz=-40.0, ry=-10.0))
    b.add(K.cube(0.09, 0.08, 0.07), "stone", place(0.10, 0.34, 0.0, rz=60.0))
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
