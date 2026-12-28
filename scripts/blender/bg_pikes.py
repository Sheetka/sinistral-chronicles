"""
scripts/blender/bg_pikes.py - T0135 - battlefield midground silhouette:
the leaning pike cluster with a tattered banner (bg_pikes).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_pikes.py

  node scripts/convert-3d-model.js assets/models/bg_pikes.glb

A battlefield warning-cluster for the T0084 battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~1.0 u wide x ~1.4 u tall -
a low mound, five leaning 4-gon pales with pointed tips (two snapped
short), a crossbar, and a torn banner of three thin cloth panels
(the prop_banner thickness precedent).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_pikes"
SLOTS = ("bark", "cloth")
SLOT_GREY = {"bark": 0.30, "cloth": 0.55}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rot_y(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def rot_z(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Z")


def place(x, y, z, rz=0.0, ry=0.0):
    m = Matrix.Translation((x, y, z))
    if rz:
        m = m @ rot_z(rz)
    if ry:
        m = m @ rot_y(ry)
    return m


def pale(b, x, y, z, heading, lean, length, tipped=True):
    """A 4-gon stake grown from (x,y,z), fanned by heading + lean."""
    b.add(K.prism(0.045, 0.035, 0.00, length, 4), "bark", place(x, y, z, rz=heading, ry=lean))
    if tipped:
        b.add(K.prism(0.048, 0.0, 0.00, 0.16, 4), "bark",
              place(x, y, z, rz=heading, ry=lean) @ Matrix.Translation((0.0, 0.0, length)))


def build():
    b = K.Builder(NAME)
    # 0) the low mound the cluster stands in
    b.add(K.prism(0.40, 0.26, 0.00, 0.12, 6), "bark", K.at(0.0, 0.0, 0.0))
    # 1) five leaning pales, each fanned a different way
    pale(b, -0.22, -0.10, 0.05, 200.0, 14.0, 1.02)
    pale(b, 0.20, -0.14, 0.05, -15.0, 10.0, 1.06)
    pale(b, -0.02, 0.20, 0.05, 100.0, 6.0, 1.10)
    pale(b, 0.26, 0.16, 0.05, -60.0, 16.0, 0.98)
    pale(b, 0.02, 0.00, 0.05, 30.0, 3.0, 1.02)
    # 2) two snapped-off short stakes
    b.add(K.prism(0.04, 0.03, 0.00, 0.38, 4), "bark", place(-0.34, 0.22, 0.04, rz=150.0, ry=20.0))
    b.add(K.prism(0.04, 0.03, 0.00, 0.26, 4), "bark", place(0.38, -0.28, 0.04, rz=-80.0, ry=-14.0))
    # 3) the crossbar spanning the two front pales
    b.add(K.cube(0.03, 0.03, 0.36), "bark", place(0.0, -0.12, 0.88, ry=90.0, rz=-8.0))
    # 4) the tattered banner: main panel + two torn tails
    b.add(K.cube(0.24, 0.02, 0.30), "cloth", place(0.0, -0.16, 0.70, rz=6.0))
    b.add(K.cube(0.10, 0.02, 0.14), "cloth", place(-0.07, -0.16, 0.48, rz=-8.0))
    b.add(K.cube(0.07, 0.02, 0.09), "cloth", place(0.09, -0.16, 0.53, rz=10.0))
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
