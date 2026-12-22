"""
scripts/blender/bld_scalehouse.py - Ticket 31b - the Scalehouse (bld_scalehouse).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_scalehouse.py

  node scripts/convert-3d-model.js assets/models/bld_scalehouse.glb

A 6 u wide x 4 u deep gothic counting hall: rubble-stone ground floor, timber-
braced upper storey on a stone plinth, steep slate roof, an overhanging loading
awning, barred shuttered windows and a hanging brass scale bracket over the
doorway. Doorway on the front (Blender -Y = the game's camera-facing side).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_scalehouse"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # stone plinth + ground floor, 6 wide (X) x 4 deep (Y)
    b.add(K.cube(3.05, 2.05, 0.08), "stone_dark", K.at(0.0, 0.0, 0.08))
    b.add(K.cube(3.0, 2.0, 0.60), "stone", K.at(0.0, 0.0, 0.74))
    # jettied timber upper storey
    b.add(K.cube(2.86, 1.92, 0.42), "wood", K.at(0.0, 0.0, 1.72))
    # steep slate roof (ridge along the width)
    b.add(K.gable(6.2, 4.35, 1.05), "roof_slate", K.at(0.0, 0.0, 2.14))
    # timber corner posts + braces on the upper front
    for sx in (-2.78, 2.78):
        b.add(K.cube(0.08, 0.08, 0.44), "wood", K.at(sx, -1.94, 1.72))
    for sx in (-1.35, 1.35):
        b.add(K.cube(0.08, 0.08, 0.44), "wood", K.at(sx, -1.94, 1.72))
    # arched doorway: dark frame + wood door + lintel
    b.add(K.cube(0.62, 0.07, 0.62), "stone_dark", K.at(0.0, -2.0, 0.64))
    b.add(K.cube(0.44, 0.05, 0.52), "wood", K.at(0.0, -2.05, 0.58))
    b.add(K.cube(0.78, 0.1, 0.09), "stone_dark", K.at(0.0, -2.0, 1.3))
    # overhanging loading awning (front) + its two posts
    b.add(K.cube(2.4, 0.55, 0.07), "wood", K.at(0.0, -2.32, 1.86))
    for sx in (-2.2, 2.2):
        b.add(K.cube(0.06, 0.06, 0.5), "wood", K.at(sx, -2.58, 1.4))
    # barred shuttered windows: upper front pair (warm glow + metal bars)
    for wx in (-1.62, 1.62):
        b.add(K.cube(0.42, 0.05, 0.5), "stone_dark", K.at(wx, -1.99, 1.72))
        b.add(K.cube(0.32, 0.03, 0.4), "ember", K.at(wx, -2.02, 1.72))
        for bx in (-0.1, 0.1):
            b.add(K.cube(0.025, 0.035, 0.42), "metal", K.at(wx + bx, -2.04, 1.72))
    # ground-floor shuttered window (dark, wood shutters) on the left
    b.add(K.cube(0.32, 0.03, 0.36), "hollow", K.at(-1.6, -2.02, 0.74))
    for ox in (-0.28, 0.28):
        b.add(K.cube(0.12, 0.04, 0.4), "wood", K.at(-1.6 + ox, -2.0, 0.74))
    # hanging brass scale bracket over the doorway
    b.add(K.cube(0.05, 0.32, 0.05), "metal", K.at(0.92, -2.26, 2.0))
    b.add(K.cube(0.03, 0.03, 0.22), "metal", K.at(0.92, -2.44, 1.8))
    b.add(K.cube(0.15, 0.15, 0.03), "metal", K.at(0.92, -2.44, 1.6))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
