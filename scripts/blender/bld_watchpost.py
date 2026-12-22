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
SLOTS = ("stone", "stone_dark", "wood", "ember", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # plinth + fortified stone block, 5 wide (X) x 3 deep (Y), walls to 2.0 u
    b.add(K.cube(2.56, 1.56, 0.1), "stone_dark", K.at(0.0, 0.0, 0.1))
    b.add(K.cube(2.5, 1.5, 0.95), "stone", K.at(0.0, 0.0, 1.05))
    # parapet band + merlons around the top
    b.add(K.cube(2.56, 1.56, 0.07), "stone_dark", K.at(0.0, 0.0, 2.04))
    for mx in (-2.2, -1.1, 0.0, 1.1, 2.2):
        b.add(K.cube(0.28, 0.16, 0.15), "stone_dark", K.at(mx, -1.4, 2.22))
        b.add(K.cube(0.28, 0.16, 0.15), "stone_dark", K.at(mx, 1.4, 2.22))
    for my in (-0.5, 0.5):
        b.add(K.cube(0.16, 0.28, 0.15), "stone_dark", K.at(-2.4, my, 2.22))
        b.add(K.cube(0.16, 0.28, 0.15), "stone_dark", K.at(2.4, my, 2.22))
    # recessed doorway: dark stone frame, wood door, two iron straps
    b.add(K.cube(0.5, 0.08, 0.64), "stone_dark", K.at(0.0, -1.52, 0.62))
    b.add(K.cube(0.34, 0.05, 0.54), "wood", K.at(0.0, -1.56, 0.56))
    for sz in (0.42, 0.72):
        b.add(K.cube(0.33, 0.03, 0.04), "metal", K.at(0.0, -1.59, sz))
    # arrow-slit windows: front pair + flank pair
    for wx in (-1.6, 1.6):
        b.add(K.cube(0.06, 0.05, 0.42), "hollow", K.at(wx, -1.51, 1.2))
    for wy in (-0.4, 0.4):
        b.add(K.cube(0.05, 0.06, 0.42), "hollow", K.at(-2.51, wy, 1.2))
    # mounted brass beacon bracket over the door (arm + cresset cup + ember)
    b.add(K.cube(0.05, 0.3, 0.05), "metal", K.at(1.0, -1.76, 1.86))
    b.add(K.cube(0.16, 0.16, 0.04), "metal", K.at(1.0, -1.92, 1.62))
    b.add(K.cube(0.11, 0.11, 0.15), "ember", K.at(1.0, -1.92, 1.76))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
