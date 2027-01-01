"""
scripts/blender/prop_riverboat.py - T0202 - Elcid canal riverboat (enlarged).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_riverboat.py
  node scripts/convert-3d-model.js assets/models/prop_riverboat.glb

Curved planked wooden riverboat, ~1.9x final size in-mesh: hull ~3.2 u long x
~0.98 u beam, gunwale 0.34 u, lantern tops <= 0.62 u so at the smoke-pinned
worldMotion BOATS.scale (0.80) she clears the prop_canal_bridge crown (+0.64 u
over F0044 water at -0.55 u, ~1.19 u gap) with wide margin.
- planked hull with rising sheer to raised bow (+X) and stern (-X), keel strip,
  gunwale cap trim, side strakes, interior ribs
- 3 bench thwarts, 2 stowed oars, coiled rope, sack/crate, low lantern posts at
  bow + stern
- dark-gothic palette: wood / stone_dark (iron lantern boxes) / cloth (rope)
- budget ~400-1,200 tris; origin at the waterline keel; front = Blender -Y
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
TRI_BUDGET = 1200


def build():
    b = K.Builder(NAME)
    L = 1.55       # hull half-length (x)
    B = 0.49       # hull half-beam (y)
    ZW = 0.34      # gunwale above waterline (z)

    # keel strip + floor planks
    b.add(K.cube(L + 0.05, 0.08, 0.08), "wood", K.at(0.0, 0.0, 0.02))
    b.add(K.cube(L - 0.10, 0.90, 0.07), "wood", K.at(0.0, 0.0, 0.07))

    # side shell planking (low amidships, rising sheer at the ends handled by
    # the raised bulkheads; strakes read as plank seams)
    b.add(K.cube(L - 0.06, 0.06, 0.20), "wood", K.at(0.0, B - 0.03, 0.145))
    b.add(K.cube(L - 0.06, 0.06, 0.20), "wood", K.at(0.0, -(B - 0.03), 0.145))
    for zz in (0.185, 0.265):
        b.add(K.cube(L - 0.06, 0.015, 0.018), "wood", K.at(0.0, B - 0.025, zz))
        b.add(K.cube(L - 0.06, 0.015, 0.018), "wood", K.at(0.0, -(B - 0.025), zz))

    # gunwale cap trim along both sides
    b.add(K.cube(L - 0.02, 0.035, 0.02), "wood", K.at(0.0, B - 0.01, ZW))
    b.add(K.cube(L - 0.02, 0.035, 0.02), "wood", K.at(0.0, -(B - 0.01), ZW))

    # raised bow (+X) and stern (-X) bulkheads + forecastle deck tops
    b.add(K.cube(0.30, 0.92, 0.12), "wood", K.at(L - 0.05, 0.0, 0.52))
    b.add(K.cube(0.30, 0.92, 0.12), "wood", K.at(-(L - 0.05), 0.0, 0.52))
    b.add(K.cube(0.35, 0.66, 0.03), "wood", K.at(L + 0.02, 0.0, 0.60))
    b.add(K.cube(0.35, 0.66, 0.03), "wood", K.at(-(L + 0.02), 0.0, 0.60))

    # deck boards (fore-aft planks amidships)
    for xx in (-1.05, -0.55, 0.0, 0.55, 1.05):
        b.add(K.cube(0.035, 0.82, 0.018), "wood", K.at(xx, 0.0, ZW + 0.02))

    # interior ribs
    for xx in (-1.15, -0.60, 0.0, 0.60, 1.15):
        b.add(K.cube(0.014, 0.76, 0.18), "wood", K.at(xx, 0.0, 0.23))

    # three bench thwarts + small center legs
    for xx in (-0.85, 0.0, 0.85):
        b.add(K.cube(0.05, 0.32, 0.04), "wood", K.at(xx, 0.0, ZW + 0.02))
        b.add(K.cube(0.02, 0.03, 0.11), "wood", K.at(xx, 0.0, 0.12))

    # two oars stowed across the gunwales (shaft + blade)
    for sx, deg in ((1.0, 58.0), (-1.0, -58.0)):
        m = (Matrix.Translation((0.06 * sx, 0.22 * sx, ZW + 0.035))
             @ Matrix.Rotation(math.radians(deg), 4, "Y"))
        b.add(K.cube(0.80, 0.014, 0.014), "wood", m)
        b.add(K.cube(0.13, 0.010, 0.06), "wood",
              m @ Matrix.Translation((0.86, 0.0, 0.0)))

    # low lantern posts bow + stern (wood post, iron lantern box)
    for xx in (L + 0.10, -(L + 0.10)):
        b.add(K.cube(0.02, 0.02, 0.24), "wood", K.at(xx, 0.0, 0.46))
        b.add(K.cube(0.06, 0.06, 0.07), "stone_dark", K.at(xx, 0.0, 0.70))

    # coiled rope at the foot of the bow post (cloth)
    b.add(K.prism(0.09, 0.07, 0.00, 0.045, 8), "cloth", K.at(L + 0.05, -0.34, 0.22))

    # stowed sack / crate aft
    b.add(K.cube(0.12, 0.10, 0.09), "wood", K.at(-(L - 0.15), -0.10, 0.24))

    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
