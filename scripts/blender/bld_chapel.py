"""
scripts/blender/bld_chapel.py - Ticket 31b - the Covenant Chapel (bld_chapel).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_chapel.py

  node scripts/convert-3d-model.js assets/models/bld_chapel.glb

A tall 6 u wide x 8 u deep gothic stone nave: buttressed walls, a steep slate
gable roof, a pointed four-sided belfry spire at the front, arched recessed
double doors, tall narrow lancet windows with a faint amber interior glow and
an iron tuning-fork finial on the spire tip. Doorway on the front (Blender -Y).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_chapel"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # stone plinth + nave, 6 wide (X) x 8 deep (Y), walls to 2.7 u
    b.add(K.cube(3.12, 4.12, 0.09), "stone_dark", K.at(0.0, 0.0, 0.09))
    b.add(K.cube(3.0, 4.0, 1.35), "stone", K.at(0.0, 0.0, 1.35))
    # steep slate gable roof, ridge along the depth (Y)
    b.add(K.gable_y(6.3, 8.4, 1.5), "roof_slate", K.at(0.0, 0.0, 2.7))
    # buttresses + footings down both flanks
    for sx in (-3.05, 3.05):
        for sy in (-2.7, -0.9, 0.9, 2.7):
            b.add(K.cube(0.16, 0.22, 0.95), "stone_dark", K.at(sx, sy, 0.95))
            b.add(K.cube(0.24, 0.3, 0.14), "stone", K.at(sx, sy, 0.14))
    # belfry tower + pointed spire at the front of the nave
    b.add(K.cube(0.8, 0.8, 0.85), "stone", K.at(0.0, -2.0, 3.55))
    for lx in (-0.2, 0.2):
        b.add(K.cube(0.17, 0.04, 0.42), "hollow", K.at(lx, -2.42, 3.95))
    spire_m = K.at(0.0, -2.0, 0.0) @ K.Matrix.Rotation(math.pi / 4.0, 4, "Z")
    b.add(K.prism(0.92, 0.0, 4.4, 6.4, 4), "roof_slate", spire_m)
    # iron tuning-fork finial on the spire tip
    b.add(K.cube(0.03, 0.03, 0.32), "metal", K.at(0.0, -2.0, 6.7))
    for fx in (-0.09, 0.09):
        b.add(K.cube(0.03, 0.03, 0.24), "metal", K.at(fx, -2.0, 6.86))
    # arched recessed doorway: stone surround + wood double door + arch
    b.add(K.cube(0.85, 0.09, 0.85), "stone_dark", K.at(0.0, -4.02, 0.85))
    b.add(K.cube(0.6, 0.06, 0.74), "wood", K.at(0.0, -4.07, 0.74))
    b.add(K.cube(1.05, 0.12, 0.14), "stone_dark", K.at(0.0, -4.05, 1.78))
    # tall narrow lancet windows down both flanks (frame + amber glow)
    for sx in (-3.03, 3.03):
        for sy in (-1.8, 0.0, 1.8):
            b.add(K.cube(0.06, 0.24, 0.68), "stone_dark", K.at(sx, sy, 1.7))
            b.add(K.cube(0.05, 0.16, 0.56), "ember", K.at(sx + (0.02 if sx > 0 else -0.02), sy, 1.7))
    # two front lancets beside the door
    for wx in (-1.7, 1.7):
        b.add(K.cube(0.22, 0.06, 0.68), "stone_dark", K.at(wx, -4.03, 1.7))
        b.add(K.cube(0.14, 0.05, 0.56), "ember", K.at(wx, -4.06, 1.7))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
