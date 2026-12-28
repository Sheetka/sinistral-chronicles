"""
scripts/blender/bld_chapel.py - Ticket 31b - the Covenant Chapel (bld_chapel).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_chapel.py

  node scripts/convert-3d-model.js assets/models/bld_chapel.glb

A tall 6 u wide x 8 u deep gothic stone nave. T0134 look pass: battered plinth,
proud string course + eaves cornice, battered buttresses with sloped caps,
framed lancet windows, a corbelled belfry crown with sloped-cap merlons under
the pointed spire, a voussoir-arch doorway with keystone and moss at the base.
Doorway on the front (Blender -Y).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_chapel"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16,
             "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134): the sloped faces give the toon ramp a step
    b.add(K.taper(3.10, 4.10, 3.04, 4.04, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) nave walls to 2.84 + proud string course + eaves cornice band
    b.add(K.cube(3.0, 4.0, 1.35), "stone", K.at(0.0, 0.0, 1.49))
    b.add(K.cube(3.06, 4.06, 0.07), "stone_dark", K.at(0.0, 0.0, 1.93))
    b.add(K.taper(3.02, 4.02, 3.07, 4.07, 2.70, 2.84), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 2) steep slate gable roof, ridge along the depth (Y) + ridge cap
    b.add(K.gable_y(6.3, 8.4, 1.5), "roof_slate", K.at(0.0, 0.0, 2.84))
    b.add(K.cube(0.09, 4.15, 0.06), "stone_dark", K.at(0.0, 0.0, 4.37))
    # 3) buttresses down both flanks: battered footing + shaft + sloped cap
    for sx in (-3.05, 3.05):
        for sy in (-2.7, -0.9, 0.9, 2.7):
            K.buttress(b, sx, sy, 2.70, hw=0.16, hd=0.22)
    # 4) framed lancet windows down both flanks (frame + amber pane + sill)
    for sx in (-3.03, 3.03):
        for sy in (-1.8, 0.0, 1.8):
            b.add(K.cube(0.06, 0.24, 0.68), "stone_dark", K.at(sx, sy, 1.75))
            b.add(K.cube(0.05, 0.16, 0.56), "ember", K.at(sx + (0.02 if sx > 0 else -0.02), sy, 1.75))
            b.add(K.cube(0.10, 0.28, 0.05), "stone_dark", K.at(sx, sy, 1.03))
    # 5) belfry tower at the nave front: battered skirt, string band, corbelled
    #    crown, louvres, sloped-cap merlons, pointed spire + iron finial
    b.add(K.taper(0.88, 0.88, 0.80, 0.80, 2.84, 3.12), "stone_dark", K.at(0.0, -2.0, 0.0))
    b.add(K.cube(0.8, 0.8, 0.85), "stone", K.at(0.0, -2.0, 3.97))
    b.add(K.taper(0.80, 0.80, 0.86, 0.86, 4.54, 4.68), "stone_dark", K.at(0.0, -2.0, 0.0))
    for lx in (-0.2, 0.2):
        b.add(K.cube(0.17, 0.04, 0.42), "hollow", K.at(lx, -2.42, 4.32))
    for mx in (-0.62, 0.62):
        for my in (-0.62, 0.62):
            K.merlon(b, mx, -2.0 + my, 4.68, 0.12, 0.12, h=0.12)
    spire_m = K.at(0.0, -2.0, 0.0) @ K.Matrix.Rotation(math.pi / 4.0, 4, "Z")
    b.add(K.prism(0.92, 0.0, 4.80, 6.8, 4), "roof_slate", spire_m)
    b.add(K.cube(0.03, 0.03, 0.32), "metal", K.at(0.0, -2.0, 7.06))
    for fx in (-0.09, 0.09):
        b.add(K.cube(0.03, 0.03, 0.24), "metal", K.at(fx, -2.0, 7.22))
    # 6) front: two framed lancets + the voussoir-arch recessed doorway
    for wx in (-1.7, 1.7):
        K.frame_win(b, wx, -4.03, 1.75, 0.22, 0.34)
    b.add(K.cube(0.95, 0.10, 1.30), "stone_dark", K.at(0.0, -4.02, 1.30))
    K.arch(b, 0.0, -4.09, 0.82, 0.55, hw=0.10, wy=0.10)
    b.add(K.cube(0.6, 0.06, 0.74), "wood", K.at(0.0, -4.10, 0.74))
    b.add(K.cube(0.05, 0.05, 0.78), "metal", K.at(0.0, -4.12, 0.74))
    b.add(K.taper(0.55, 0.14, 0.50, 0.12, 0.0, 0.07), "stone_dark", K.at(0.0, -4.05, 0.0))
    b.add(K.taper(0.65, 0.19, 0.55, 0.14, 0.0, 0.03), "stone_dark", K.at(0.0, -4.08, 0.0))
    # 7) moss at the wall base
    K.moss_tuft(b, -2.6, -3.98, 0.22, 0.22, 0.05, 0.20)
    K.moss_tuft(b, 2.9, -2.6, 0.20, 0.10, 0.05, 0.16)
    K.moss_tuft(b, -2.95, 3.3, 0.18, 0.05, 0.35, 0.14)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
