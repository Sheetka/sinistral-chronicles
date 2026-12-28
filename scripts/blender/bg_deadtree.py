"""
scripts/blender/bg_deadtree.py - T0135 - battlefield midground silhouette:
the leaning dead tree (bg_deadtree).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_deadtree.py

  node scripts/convert-3d-model.js assets/models/bg_deadtree.glb

A bare, windblown tree for the T0084 battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~1.0 u wide x ~2.0 u tall,
leaning hard toward +X. Chunky flat facets - it reads as a dark silhouette
at distance behind the battle diorama, so detail is deliberately absent.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_deadtree"
SLOTS = ("bark",)
SLOT_GREY = {"bark": 0.26}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rot_y(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def rot_z(deg):
    return Matrix.Rotation(math.radians(deg), 4, "Z")


def place(x, y, z, heading=0.0, lean=0.0):
    """Translate to the part base, fan by heading (Z), then lean (Y)."""
    return Matrix.Translation((x, y, z)) @ rot_z(heading) @ rot_y(lean)


def limb(b, x, y, z, heading, lean, length, thick, material="bark"):
    """A tapering limb grown from (x,y,z) - a box taper 0..length."""
    b.add(K.taper(thick, thick, thick * 0.45, thick * 0.45, 0.0, length),
          material, place(x, y, z, heading, lean))


def build():
    b = K.Builder(NAME)
    # 0) root flare + three leaning trunk segments (lean grows 8 -> 22 -> 34 deg)
    b.add(K.prism(0.240, 0.155, 0.00, 0.18, 6), "bark")
    b.add(K.prism(0.155, 0.125, 0.00, 0.62, 6), "bark", place(0.0, 0.0, 0.14, 0.0, 8.0))
    b.add(K.prism(0.125, 0.095, 0.00, 0.55, 6), "bark", place(0.086, 0.0, 0.754, 0.0, 22.0))
    b.add(K.prism(0.095, 0.055, 0.00, 0.50, 6), "bark", place(0.292, 0.0, 1.264, 0.0, 34.0))
    # 1) snapped top spire
    b.add(K.prism(0.050, 0.0, 0.00, 0.34, 5), "bark", place(0.572, 0.0, 1.679, 0.0, 34.0))
    # 2) five main limbs (one a broken stub) fanning off the trunk
    limb(b, 0.10, 0.00, 0.55, 20.0, 55.0, 0.55, 0.055)
    limb(b, 0.12, -0.05, 0.68, 160.0, 70.0, 0.45, 0.050)
    limb(b, 0.25, 0.05, 1.05, 340.0, 48.0, 0.60, 0.050)
    limb(b, 0.32, 0.00, 1.22, 90.0, 75.0, 0.40, 0.060)   # the broken stub
    limb(b, 0.45, 0.00, 1.45, 20.0, 30.0, 0.55, 0.045)
    limb(b, 0.50, 0.06, 1.55, 200.0, 80.0, 0.28, 0.045)
    # 3) four bare twigs off the limb tips
    limb(b, 0.55, 0.00, 1.02, 340.0, 25.0, 0.30, 0.028)
    limb(b, 0.78, 0.00, 1.60, 20.0, 12.0, 0.28, 0.026)
    limb(b, 0.20, -0.08, 1.05, 160.0, 45.0, 0.24, 0.026)
    limb(b, 0.66, 0.10, 1.75, 90.0, 60.0, 0.22, 0.024)
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
