"""
scripts/blender/bg_ridge.py - battlefield midground silhouettes, pass 2:
the far ragged ridge strip (bg_ridge) for the battle cyclorama.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_ridge.py

  node scripts/convert-3d-model.js assets/models/bg_ridge.glb

A long low ridge line for the FAR cyclorama layer (bible 14.5 / 14.10):
ONE flat-shaded mesh, origin at the ground contact, +Z up (glTF turns it
+Y), 1 tile = 1 unit, ~5.0 u wide x ~1.85 u tall. Two overlapping rows of
4-gon pyramid peaks on a low plinth strip, with end buttresses - the
ragged skyline that sits between the sky gradient and the bg_* props.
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

NAME = "bg_ridge"
SLOTS = ("rock", "rock_light")
SLOT_GREY = {"rock": 0.30, "rock_light": 0.44}
TRI_BUDGET = 300
TRI_FLOOR = 150

BACK_H = [1.05, 1.45, 1.15, 1.62, 1.25, 1.50, 1.05, 1.72, 1.18, 1.42, 1.00, 1.22]
FRONT_H = [0.55, 0.78, 0.62, 0.85, 0.70, 0.90, 0.58, 0.82, 0.66, 0.88, 0.60, 0.74]


def peak(b, x, y, z, r, h, sx=1.0, mat="rock"):
    """A 4-gon pyramid peak, widened along X so it reads as a ridge tooth."""
    b.add(K.prism(r, 0.0, 0.0, h, 4), mat, K.at(x, y, z, sx, 1.0, 1.0))


def build():
    b = K.Builder(NAME)
    # 0) the long low plinth strip + its front shelf
    b.add(K.taper(2.50, 0.52, 2.30, 0.38, 0.00, 0.14), "rock_light", K.at(0.0, 0.16, 0.0))
    b.add(K.taper(2.40, 0.30, 2.20, 0.20, 0.00, 0.08), "rock", K.at(0.0, -0.12, 0.0))
    # 1) the back ridge row - twelve ragged peaks, taller and paler
    for i, h in enumerate(BACK_H):
        x = -2.20 + 0.40 * i
        peak(b, x, 0.22, 0.12, 0.38, h, 1.25, "rock_light")
    # 2) the front row - twelve lower, darker spurs that break the skyline
    for i, h in enumerate(FRONT_H):
        x = -1.96 + 0.36 * i
        peak(b, x, -0.08, 0.04, 0.30, h, 1.20, "rock")
    # 3) end buttresses - the strip tapers off into the haze
    b.add(K.taper(0.16, 0.30, 0.06, 0.18, 0.00, 0.46), "rock", K.at(-2.46, 0.10, 0.0))
    b.add(K.taper(0.16, 0.30, 0.06, 0.18, 0.00, 0.40), "rock", K.at(2.46, 0.10, 0.0))
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
