"""
scripts/blender/bg_conifer.py - battlefield midground silhouettes, pass 2:
the conifer cluster (bg_conifer) for the battle cyclorama.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_conifer.py

  node scripts/convert-3d-model.js assets/models/bg_conifer.glb

A stand of four dark conifers for the battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~1.6 u wide x ~2.6 u tall.
Each tree is a tapered trunk + four stacked 6-gon cone tiers; the tiers
are chunky facets on purpose - the cluster reads as a dark pine line at
distance behind the battle diorama. Tint slots: bark + leaf.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_conifer"
SLOTS = ("bark", "leaf")
SLOT_GREY = {"bark": 0.26, "leaf": 0.34}
TRI_BUDGET = 300
TRI_FLOOR = 150


def cert(x, y, z, r, h, sides=6):
    """An upward cone grown from (x,y,z) - a conifer tier."""
    return K.prism(r, 0.0, 0.0, h, sides, cx=0.0, cy=0.0)


def tree(b, x, y, z, height, trunk_r, tiers=4):
    """One conifer: tapered trunk + stacked cone tiers shrinking upward."""
    b.add(K.taper(trunk_r, trunk_r, trunk_r * 0.55, trunk_r * 0.55, 0.0, height * 0.36),
          "bark", K.at(x, y, z))
    zt = z + height * 0.18
    span = height * 0.82
    step = span / tiers
    for i in range(tiers):
        f = float(i) / float(tiers)
        r = (trunk_r * 5.2) * (1.0 - f * 0.62)
        h = step * (1.55 - f * 0.25)
        b.add(cert(0.0, 0.0, 0.0, r, h, 6), "leaf", K.at(x, y, zt + i * step * 0.82))


def build():
    b = K.Builder(NAME)
    # four pines, tallest at the back-middle, smaller ones flanking
    tree(b, 0.00, 0.20, 0.0, 2.55, 0.070, 4)
    tree(b, -0.58, -0.08, 0.0, 1.95, 0.060, 4)
    tree(b, 0.62, -0.14, 0.0, 2.15, 0.064, 4)
    tree(b, 0.20, -0.42, 0.0, 1.45, 0.048, 3)
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
