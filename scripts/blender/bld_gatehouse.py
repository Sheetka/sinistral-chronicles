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
SLOTS = ("stone", "stone_dark", "wood", "ember", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "metal": 0.60, "hollow": 0.16, "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 5 wide (X) x 2 deep (Y)
    b.add(K.taper(2.58, 1.08, 2.52, 1.02, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) twin stone bastions: battered footing, body, string band, corbelled crown
    for cx in (-1.7, 1.7):
        b.add(K.taper(0.86, 1.04, 0.80, 1.00, 0.14, 0.50), "stone_dark", K.at(cx, 0.0, 0.0))
        b.add(K.cube(0.8, 1.0, 0.85), "stone", K.at(cx, 0.0, 1.35))
        b.add(K.cube(0.86, 1.06, 0.06), "stone_dark", K.at(cx, 0.0, 1.62))
        b.add(K.taper(0.80, 1.00, 0.92, 1.12, 2.20, 2.34), "stone_dark", K.at(cx, 0.0, 0.0))
        for my in (-0.75, -0.25, 0.25, 0.75):
            K.merlon(b, cx, my, 2.34, 0.28, 0.14)
    # 2) stone walkway arch over the portal + its deck
    b.add(K.cube(0.95, 0.9, 0.24), "stone", K.at(0.0, 0.0, 1.98))
    b.add(K.cube(1.94, 1.0, 0.06), "stone_dark", K.at(0.0, 0.0, 2.28))
    # 3) voussoir arch + keystone framing the portal mouth (front face)
    K.arch(b, 0.0, -0.95, 1.52, 0.52, hw=0.09, wy=0.08)
    # 4) walkway merlons with sloped caps + front parapet lip
    for mx in (-0.7, 0.0, 0.7):
        K.merlon(b, mx, -0.86, 2.34, 0.11, 0.07)
    b.add(K.cube(1.94, 0.08, 0.2), "stone_dark", K.at(0.0, -0.96, 2.42))
    # 5) iron portcullis bars + a cross bar in the portal opening
    for bx in (-0.6, -0.3, 0.0, 0.3, 0.6):
        b.add(K.cube(0.04, 0.05, 0.46), "metal", K.at(bx, -0.2, 1.5))
    b.add(K.cube(0.95, 0.05, 0.04), "metal", K.at(0.0, -0.22, 1.4))
    # 6) dark passage behind the bars (so the portal reads deep)
    b.add(K.cube(0.85, 0.05, 0.75), "hollow", K.at(0.0, 0.4, 1.0))
    # 7) warm door sconces on the inner bastion faces
    for sx in (-0.86, 0.86):
        b.add(K.cube(0.1, 0.1, 0.16), "ember", K.at(sx, -0.86, 1.5))
    # 8) timber gate leaves folded open against the bastions
    for dx in (-0.82, 0.82):
        b.add(K.cube(0.08, 0.6, 0.75), "wood", K.at(dx, 0.2, 0.85))
    # 9) moss at the base
    K.moss_tuft(b, -2.3, -0.9, 0.20, 0.16, 0.05, 0.16)
    K.moss_tuft(b, 2.2, 0.8, 0.18, 0.20, 0.05, 0.14)
    K.moss_tuft(b, -1.4, 1.0, 0.22, 0.05, 0.14, 0.12)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
