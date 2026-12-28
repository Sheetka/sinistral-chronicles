"""
scripts/blender/bld_woods_gate.py - Ticket 31b - the Whispering Woods Gate (bld_woods_gate).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_woods_gate.py

  node scripts/convert-3d-model.js assets/models/bld_woods_gate.glb

A 3 u x 2 u mossy timber-and-stone gate (2.2 u+): two squat stone piers with
moss caps, a timber lintel and small gable roof, iron bar gates and moss
patches. Doorway on the front (Blender -Y).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_woods_gate"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "moss", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42, "ember": 0.86,
             "roof_slate": 0.36, "metal": 0.60, "moss": 0.36, "hollow": 0.16}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 3 wide (X) x 2 deep (Y)
    b.add(K.taper(1.58, 1.08, 1.52, 1.02, 0.00, 0.12), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) squat stone piers: battered footing, body, string band, corbelled
    #    crown + a sloped moss cap
    for cx in (-1.0, 1.0):
        b.add(K.taper(0.48, 0.90, 0.42, 0.85, 0.12, 0.40), "stone_dark", K.at(cx, 0.0, 0.0))
        b.add(K.cube(0.42, 0.85, 0.95), "stone", K.at(cx, 0.0, 1.35))
        b.add(K.cube(0.48, 0.90, 0.06), "stone_dark", K.at(cx, 0.0, 1.62))
        b.add(K.taper(0.42, 0.85, 0.50, 0.93, 2.30, 2.42), "stone_dark", K.at(cx, 0.0, 0.0))
        b.add(K.taper(0.50, 0.93, 0.34, 0.70, 2.42, 2.56), "moss", K.at(cx, 0.0, 0.0))
    # 2) timber lintel + small gable roof over the portal + ridge cap
    b.add(K.cube(0.9, 0.72, 0.18), "wood", K.at(0.0, 0.0, 2.26))
    b.add(K.gable(3.2, 2.0, 0.55), "roof_slate", K.at(0.0, 0.0, 2.38))
    b.add(K.cube(1.4, 0.08, 0.05), "stone_dark", K.at(0.0, 0.0, 2.96))
    # 3) voussoir arch + keystone under the lintel (front face)
    K.arch(b, 0.0, -0.88, 1.40, 0.42, hw=0.08, wy=0.06)
    # 4) iron bar gate (portcullis) + cross bar
    for bx in (-0.38, 0.0, 0.38):
        b.add(K.cube(0.045, 0.05, 0.52), "metal", K.at(bx, -0.3, 1.42))
    b.add(K.cube(0.66, 0.05, 0.04), "metal", K.at(0.0, -0.32, 1.3))
    # 5) dark passage behind the bars
    b.add(K.cube(0.55, 0.05, 0.8), "hollow", K.at(0.0, 0.35, 1.0))
    # 6) warm hanging lantern + bracket
    b.add(K.cube(0.06, 0.2, 0.06), "wood", K.at(0.0, -0.76, 2.02))
    b.add(K.cube(0.1, 0.1, 0.14), "ember", K.at(0.0, -0.82, 1.92))
    # 7) timber gate leaves folded back against the piers
    for dx in (-0.56, 0.56):
        b.add(K.cube(0.07, 0.5, 0.68), "wood", K.at(dx, 0.15, 0.85))
    # 8) moss blotches on the pier faces + threshold step
    b.add(K.cube(0.16, 0.06, 0.12), "moss", K.at(-1.0, -0.88, 0.7))
    b.add(K.cube(0.06, 0.18, 0.12), "moss", K.at(1.42, 0.3, 1.4))
    b.add(K.cube(0.14, 0.06, 0.12), "moss", K.at(1.0, -0.88, 1.0))
    K.moss_tuft(b, -1.3, -0.9, 0.18, 0.14, 0.05, 0.13)
    K.moss_tuft(b, 1.2, 0.9, 0.16, 0.05, 0.16, 0.11)
    b.add(K.cube(0.5, 0.14, 0.09), "stone_dark", K.at(0.0, -0.98, 0.09))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
