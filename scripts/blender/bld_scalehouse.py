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
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16,
             "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 6 wide (X) x 4 deep (Y)
    b.add(K.taper(3.08, 2.08, 3.02, 2.02, 0.00, 0.12), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) rubble-stone ground floor + proud string course
    b.add(K.cube(3.0, 2.0, 0.61), "stone", K.at(0.0, 0.0, 0.73))
    b.add(K.cube(3.06, 2.06, 0.06), "stone_dark", K.at(0.0, 0.0, 1.06))
    # 2) jettied timber upper storey + front corbels + corner posts
    b.add(K.cube(2.86, 1.92, 0.42), "wood", K.at(0.0, 0.0, 1.76))
    for cx in (-2.2, -0.75, 0.75, 2.2):
        b.add(K.cube(0.12, 0.1, 0.18), "stone_dark", K.at(cx, -1.96, 1.42))
    for sx in (-2.78, 2.78):
        b.add(K.cube(0.08, 0.08, 0.44), "wood", K.at(sx, -1.94, 1.76))
    for sx in (-1.35, 1.35):
        b.add(K.cube(0.08, 0.08, 0.44), "wood", K.at(sx, -1.94, 1.76))
    # 3) steep slate roof (ridge along the width) + ridge cap
    b.add(K.gable(6.2, 4.35, 1.05), "roof_slate", K.at(0.0, 0.0, 1.97))
    b.add(K.cube(2.9, 0.08, 0.05), "stone_dark", K.at(0.0, 0.0, 3.05))
    # 4) doorway: voussoir arch + wood door + threshold step
    b.add(K.cube(0.74, 0.08, 0.72), "stone_dark", K.at(0.0, -2.01, 0.66))
    K.arch(b, 0.0, -2.08, 0.62, 0.36, hw=0.08, wy=0.06)
    b.add(K.cube(0.44, 0.05, 0.52), "wood", K.at(0.0, -2.07, 0.55))
    b.add(K.taper(0.56, 0.13, 0.5, 0.11, 0.0, 0.06), "stone_dark", K.at(0.0, -2.04, 0.0))
    # 5) overhanging loading awning (front) + its two posts
    b.add(K.cube(2.4, 0.55, 0.07), "wood", K.at(0.0, -2.32, 1.86))
    for sx in (-2.2, 2.2):
        b.add(K.cube(0.06, 0.06, 0.5), "wood", K.at(sx, -2.58, 1.4))
    # 6) barred shuttered windows: upper front pair (frame + glow + metal bars)
    for wx in (-1.62, 1.62):
        b.add(K.cube(0.42, 0.05, 0.5), "stone_dark", K.at(wx, -1.99, 1.76))
        b.add(K.cube(0.32, 0.03, 0.4), "ember", K.at(wx, -2.02, 1.76))
        b.add(K.cube(0.48, 0.055, 0.05), "stone_dark", K.at(wx, -1.99, 1.24))
        for bx in (-0.1, 0.1):
            b.add(K.cube(0.025, 0.035, 0.42), "metal", K.at(wx + bx, -2.04, 1.76))
    # 7) ground-floor shuttered window (dark, wood shutters) on the left
    b.add(K.cube(0.32, 0.03, 0.36), "hollow", K.at(-1.6, -2.02, 0.74))
    for ox in (-0.28, 0.28):
        b.add(K.cube(0.12, 0.04, 0.4), "wood", K.at(-1.6 + ox, -2.0, 0.74))
    # 8) hanging brass scale bracket over the doorway
    b.add(K.cube(0.05, 0.32, 0.05), "metal", K.at(0.92, -2.26, 2.0))
    b.add(K.cube(0.03, 0.03, 0.22), "metal", K.at(0.92, -2.44, 1.8))
    b.add(K.cube(0.15, 0.15, 0.03), "metal", K.at(0.92, -2.44, 1.6))
    # 9) moss at the base
    K.moss_tuft(b, -2.7, -1.98, 0.20, 0.22, 0.05, 0.15)
    K.moss_tuft(b, 2.5, 1.0, 0.16, 0.06, 0.34, 0.13)
    K.moss_tuft(b, 1.4, -1.99, 0.14, 0.05, 0.18, 0.11)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
