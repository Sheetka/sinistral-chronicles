"""
scripts/blender/bld_watchpost.py - Ticket 31b - the Watchpost (bld_watchpost).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_watchpost.py

  node scripts/convert-3d-model.js assets/models/bld_watchpost.glb

A fortified 5 u x 3 u stone guardhouse (1.9 u+ walls): dark stone block on a
plinth, a crenellated parapet rim, a recessed iron-strapped door, arrow-slit
windows and a mounted brass beacon bracket over the door (front = Blender -Y).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_watchpost"
SLOTS = ("stone", "stone_dark", "wood", "ember", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "metal": 0.60, "hollow": 0.16, "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 5 wide (X) x 3 deep (Y)
    b.add(K.taper(2.58, 1.58, 2.52, 1.52, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) fortified stone block + proud string course + cornice band
    b.add(K.cube(2.5, 1.5, 0.90), "stone", K.at(0.0, 0.0, 1.04))
    b.add(K.cube(2.56, 1.56, 0.06), "stone_dark", K.at(0.0, 0.0, 1.36))
    b.add(K.taper(2.52, 1.52, 2.58, 1.58, 1.88, 2.00), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 2) parapet band + sloped-cap merlons around the top
    b.add(K.cube(2.56, 1.56, 0.07), "stone_dark", K.at(0.0, 0.0, 2.07))
    for mx in (-2.2, -1.1, 0.0, 1.1, 2.2):
        K.merlon(b, mx, -1.4, 2.14, 0.14, 0.10)
        K.merlon(b, mx, 1.4, 2.14, 0.14, 0.10)
    for my in (-0.5, 0.5):
        K.merlon(b, -2.4, my, 2.14, 0.10, 0.14)
        K.merlon(b, 2.4, my, 2.14, 0.10, 0.14)
    # 3) door buttresses flanking the recessed doorway
    for sx in (-1.35, 1.35):
        K.buttress(b, sx, -1.55, 1.95, hw=0.12, hd=0.10)
    # 4) recessed doorway: voussoir arch, wood door, two iron straps, step
    b.add(K.cube(0.62, 0.09, 0.70), "stone_dark", K.at(0.0, -1.53, 0.66))
    K.arch(b, 0.0, -1.60, 0.68, 0.32, hw=0.07, wy=0.05)
    b.add(K.cube(0.34, 0.05, 0.54), "wood", K.at(0.0, -1.59, 0.52))
    for sz in (0.42, 0.72):
        b.add(K.cube(0.33, 0.03, 0.04), "metal", K.at(0.0, -1.62, sz))
    b.add(K.taper(0.5, 0.12, 0.45, 0.10, 0.0, 0.06), "stone_dark", K.at(0.0, -1.56, 0.0))
    # 5) arrow-slit windows, framed: front pair + flank pair
    for wx in (-1.9, 1.9):
        b.add(K.cube(0.09, 0.06, 0.50), "stone_dark", K.at(wx, -1.51, 1.35))
        b.add(K.cube(0.05, 0.04, 0.40), "hollow", K.at(wx, -1.52, 1.35))
    for wy in (-0.4, 0.4):
        b.add(K.cube(0.06, 0.09, 0.50), "stone_dark", K.at(-2.51, wy, 1.35))
        b.add(K.cube(0.04, 0.05, 0.40), "hollow", K.at(-2.52, wy, 1.35))
    # 6) mounted brass beacon bracket over the door (arm + cresset cup + ember)
    b.add(K.cube(0.05, 0.3, 0.05), "metal", K.at(1.0, -1.76, 1.86))
    b.add(K.cube(0.16, 0.16, 0.04), "metal", K.at(1.0, -1.92, 1.62))
    b.add(K.cube(0.11, 0.11, 0.15), "ember", K.at(1.0, -1.92, 1.76))
    # 7) moss at the base
    K.moss_tuft(b, -2.2, -1.52, 0.20, 0.20, 0.05, 0.16)
    K.moss_tuft(b, 2.3, 0.8, 0.18, 0.06, 0.30, 0.13)
    K.moss_tuft(b, -1.0, 1.52, 0.24, 0.05, 0.12, 0.14)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
