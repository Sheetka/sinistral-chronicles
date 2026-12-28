"""
scripts/blender/bld_watermill.py - Ticket 31b - the Watermill (bld_watermill).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_watermill.py

  node scripts/convert-3d-model.js assets/models/bld_watermill.glb

A tall narrow 3 u x 3 u timber-and-stone millhouse with an external spoked
wooden waterwheel on the canal-facing front (Blender -Y), a steep slate roof
and a small water-stained mossy base. Doorway on the front.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_watermill"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "moss", "metal")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "moss": 0.36, "metal": 0.60}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 3 wide (X) x 3 deep (Y)
    b.add(K.taper(1.60, 1.60, 1.54, 1.54, 0.00, 0.12), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) stone base + proud string course
    b.add(K.cube(1.5, 1.5, 0.74), "stone", K.at(0.0, 0.0, 0.86))
    b.add(K.cube(1.56, 1.56, 0.06), "stone_dark", K.at(0.0, 0.0, 1.28))
    # 2) jettied timber upper storey + front corbels
    b.add(K.cube(1.38, 1.38, 0.58), "wood", K.at(0.0, 0.0, 2.19))
    for cx in (-0.9, 0.9):
        b.add(K.cube(0.12, 0.1, 0.18), "stone_dark", K.at(cx, -1.45, 1.79))
    # 3) steep slate gable roof + ridge cap
    b.add(K.gable(3.2, 3.2, 0.9), "roof_slate", K.at(0.0, 0.0, 2.48))
    b.add(K.cube(1.4, 0.08, 0.05), "stone_dark", K.at(0.0, 0.0, 3.41))
    # 4) external spoked wooden waterwheel on the canal-facing front
    wc = (0.5, -1.78, 1.12)      # wheel centre
    wr = 0.86
    for i in range(8):
        a = 2.0 * math.pi * i / 8.0
        m = K.at(wc[0], wc[1], wc[2]) @ K.Matrix.Rotation(a, 4, "Y") @ K.at(0.0, 0.0, wr)
        b.add(K.cube(0.1, 0.17, 0.26), "wood", m)
    for i in range(4):
        a = math.pi * i / 2.0
        m = K.at(wc[0], wc[1], wc[2]) @ K.Matrix.Rotation(a, 4, "Y") @ K.at(0.0, 0.0, 0.47)
        b.add(K.cube(0.04, 0.06, 0.45), "wood", m)
    b.add(K.cube(0.15, 0.2, 0.15), "wood", K.at(wc[0], wc[1] + 0.02, wc[2]))
    b.add(K.cube(0.05, 0.28, 0.05), "metal", K.at(wc[0], -1.5, wc[2]))
    # 5) doorway on the front-left: voussoir arch + wood door + step
    b.add(K.cube(0.52, 0.08, 0.66), "stone_dark", K.at(-0.62, -1.52, 0.62))
    K.arch(b, -0.62, -1.59, 0.62, 0.30, hw=0.07, wy=0.05)
    b.add(K.cube(0.28, 0.05, 0.48), "wood", K.at(-0.62, -1.58, 0.52))
    b.add(K.taper(0.4, 0.11, 0.36, 0.09, 0.0, 0.06), "stone_dark", K.at(-0.62, -1.55, 0.0))
    # 6) small framed windows up the upper storey (front + left flank)
    b.add(K.cube(0.3, 0.05, 0.34), "stone_dark", K.at(-0.62, -1.41, 2.2))
    b.add(K.cube(0.2, 0.022, 0.24), "ember", K.at(-0.62, -1.43, 2.2))
    b.add(K.cube(0.05, 0.3, 0.34), "stone_dark", K.at(-1.42, 0.0, 2.2))
    b.add(K.cube(0.03, 0.2, 0.24), "ember", K.at(-1.45, 0.0, 2.2))
    # 7) water-stained moss at the mill base
    b.add(K.cube(0.4, 0.06, 0.12), "moss", K.at(-0.9, -1.55, 0.18))
    b.add(K.cube(0.06, 0.5, 0.12), "moss", K.at(1.53, 0.4, 0.18))
    K.moss_tuft(b, -1.2, 1.4, 0.20, 0.12, 0.05, 0.13)
    K.moss_tuft(b, 0.8, 1.52, 0.22, 0.05, 0.14, 0.10)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
