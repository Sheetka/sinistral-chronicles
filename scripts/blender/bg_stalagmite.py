"""
scripts/blender/bg_stalagmite.py - battlefield midground silhouettes, pass 2:
the cave teeth cluster (bg_stalagmite) for the battle cyclorama.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_stalagmite.py

  node scripts/convert-3d-model.js assets/models/bg_stalagmite.glb

A cluster of cave teeth for the battle-cyclorama parallax band (bible
14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact, +Z up
(glTF turns it +Y), 1 tile = 1 unit, ~1.6 u wide x ~1.9 u tall. A low
rubble mound carries ten pointed stalagmites of mixed height plus three
snapped stumps - chunky facets read as dark teeth at distance.
Tint slots: rock + rock_light.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_stalagmite"
SLOTS = ("rock", "rock_light")
SLOT_GREY = {"rock": 0.30, "rock_light": 0.44}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rot_y(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def rot_z(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Z")


def place(x, y, z, heading=0.0, lean=0.0):
    return Matrix.Translation((x, y, z)) @ rot_z(heading) @ rot_y(lean)


def tooth(b, x, y, z, r, h, heading=0.0, lean=0.0, mat="rock", sides=6):
    """A pointed stalagmite grown from (x,y,z), fanned + leaned."""
    b.add(K.prism(r, 0.0, 0.0, h, sides), mat, place(x, y, z, heading, lean))


def stump(b, x, y, z, r, h, heading=0.0, lean=0.0):
    """A snapped-off blunt stub - a tapering prism, no point."""
    b.add(K.prism(r, r * 0.42, 0.0, h, 6), "rock_light", place(x, y, z, heading, lean))


def build():
    b = K.Builder(NAME)
    # 0) the low rubble mound the cluster grows out of
    b.add(K.prism(0.66, 0.40, 0.00, 0.16, 6), "rock", K.at(0.0, 0.0, 0.0))
    # 1) the tall teeth: back row of five, leaning outward a touch
    tooth(b, -0.42, 0.18, 0.12, 0.115, 1.45, 30.0, 6.0, "rock")
    tooth(b, -0.10, 0.24, 0.12, 0.135, 1.85, 0.0, 2.0, "rock")
    tooth(b, 0.24, 0.20, 0.12, 0.120, 1.62, -25.0, -5.0, "rock")
    tooth(b, 0.50, 0.08, 0.10, 0.095, 1.28, -45.0, -9.0, "rock")
    tooth(b, -0.62, 0.02, 0.08, 0.085, 1.10, 60.0, 11.0, "rock")
    # 2) the front row of five shorter teeth
    tooth(b, -0.28, -0.28, 0.06, 0.080, 0.86, 20.0, 8.0, "rock")
    tooth(b, 0.02, -0.34, 0.06, 0.090, 0.98, 0.0, -3.0, "rock")
    tooth(b, 0.30, -0.26, 0.06, 0.078, 0.80, -20.0, -7.0, "rock")
    tooth(b, 0.56, -0.34, 0.04, 0.062, 0.62, -50.0, -12.0, "rock")
    tooth(b, -0.52, -0.38, 0.04, 0.060, 0.58, 45.0, 12.0, "rock")
    # 3) three snapped stumps
    stump(b, 0.18, 0.42, 0.12, 0.070, 0.40, 10.0, -4.0)
    stump(b, -0.36, 0.40, 0.10, 0.060, 0.34, -20.0, 5.0)
    stump(b, 0.44, 0.32, 0.10, 0.055, 0.30, 35.0, -8.0)
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
