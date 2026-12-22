"""
scripts/blender/bld_gatehouse.py - Ticket 31b - the North / South Gatehouse (bld_gatehouse).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_gatehouse.py

  node scripts/convert-3d-model.js assets/models/bld_gatehouse.glb

A 5 u x 2 u fortified town gate (2.2 u+): twin crenellated stone bastions
flanking an arched portal with iron portcullis bars and an overhead stone
walkway. Doorway on the front (Blender -Y).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_gatehouse"
SLOTS = ("stone", "stone_dark", "wood", "ember", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # plinth, 5 wide (X) x 2 deep (Y)
    b.add(K.cube(2.56, 1.06, 0.1), "stone_dark", K.at(0.0, 0.0, 0.1))
    # twin stone bastions (to 2.4 u)
    for cx in (-1.7, 1.7):
        b.add(K.cube(0.8, 1.0, 1.2), "stone", K.at(cx, 0.0, 1.2))
    # stone walkway arch over the portal + its slate/stone deck
    b.add(K.cube(0.95, 0.9, 0.24), "stone", K.at(0.0, 0.0, 1.98))
    b.add(K.cube(1.94, 1.0, 0.06), "stone_dark", K.at(0.0, 0.0, 2.28))
    # crenellations on the bastion tops
    for cx in (-1.7, 1.7):
        for my in (-0.75, -0.25, 0.25, 0.75):
            b.add(K.cube(0.55, 0.14, 0.15), "stone_dark", K.at(cx, my, 2.47))
    # walkway merlons + front parapet lip
    for mx in (-0.7, 0.0, 0.7):
        b.add(K.cube(0.22, 0.14, 0.14), "stone_dark", K.at(mx, -0.86, 2.44))
    b.add(K.cube(1.94, 0.08, 0.2), "stone_dark", K.at(0.0, -0.96, 2.42))
    # iron portcullis bars + a cross bar in the portal opening
    for bx in (-0.6, -0.3, 0.0, 0.3, 0.6):
        b.add(K.cube(0.04, 0.05, 0.46), "metal", K.at(bx, -0.2, 1.5))
    b.add(K.cube(0.95, 0.05, 0.04), "metal", K.at(0.0, -0.22, 1.4))
    # dark passage behind the bars (so the portal reads deep)
    b.add(K.cube(0.85, 0.05, 0.75), "hollow", K.at(0.0, 0.4, 1.0))
    # warm door sconces on the inner bastion faces
    for sx in (-0.86, 0.86):
        b.add(K.cube(0.1, 0.1, 0.16), "ember", K.at(sx, -0.86, 1.5))
    # timber arch trim / gate doors folded open
    for dx in (-0.82, 0.82):
        b.add(K.cube(0.08, 0.6, 0.75), "wood", K.at(dx, 0.2, 0.85))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
