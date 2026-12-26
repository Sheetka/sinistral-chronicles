"""
scripts/blender/prop_market_stall.py - T090 - the Wellmarket covered stall.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_market_stall.py
  node scripts/convert-3d-model.js assets/models/prop_market_stall.glb

A covered wooden market stall (T090) for The Wellmarket: four posts, a plank
counter with a front skirt, a tilted striped awning (cloth / wood / cloth
panels) and counter goods - crates, herb bundles (leaf) and a cloth sack.
Front = Blender -Y, origin at the ground centre, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_market_stall"
SLOTS = ("wood", "cloth", "leaf", "stone_dark")
SLOT_GREY = {"wood": 0.42, "cloth": 0.56, "leaf": 0.34, "stone_dark": 0.30}
TRI_BUDGET = 240


def build():
    b = K.Builder(NAME)
    # four corner posts (awning ridge at 1.10 u)
    for px, py in ((0.45, 0.30), (0.45, -0.30), (-0.45, 0.30), (-0.45, -0.30)):
        b.add(K.cube(0.04, 0.04, 0.55), "wood", K.at(px, py, 0.55))
    # counter + front skirt
    b.add(K.cube(0.44, 0.30, 0.06), "wood", K.at(0.0, 0.0, 0.39))
    b.add(K.cube(0.44, 0.04, 0.17), "wood", K.at(0.0, -0.26, 0.22))
    # tilted striped awning: cloth / wood / cloth panels over the posts
    for px, mat in ((-0.30, "cloth"), (0.0, "wood"), (0.30, "cloth")):
        m = (Matrix.Translation((px, 0.05, 1.16))
             @ Matrix.Rotation(math.radians(-16.0), 4, "X"))
        b.add(K.cube(0.19, 0.34, 0.025), mat, m)
    # counter goods: two crates, herb bundles, a cloth sack
    b.add(K.cube(0.09, 0.09, 0.06), "wood", K.at(-0.25, 0.10, 0.48))
    b.add(K.cube(0.08, 0.08, 0.05), "wood", K.at(-0.06, -0.13, 0.475))
    for hx, hy in ((0.16, 0.14), (0.28, -0.06), (0.38, 0.18)):
        b.add(K.prism(0.045, 0.0, 0.45, 0.58, 5), "leaf", K.at(hx, hy, 0.0))
    b.add(K.cube(0.06, 0.06, 0.05), "cloth", K.at(0.06, 0.20, 0.475))
    # iron tie-rods bracing the awning front edge
    b.add(K.cube(0.02, 0.02, 0.20), "stone_dark", K.at(0.42, -0.28, 0.99))
    b.add(K.cube(0.02, 0.02, 0.20), "stone_dark", K.at(-0.42, -0.28, 0.99))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
