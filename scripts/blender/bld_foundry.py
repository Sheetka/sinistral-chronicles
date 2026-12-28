"""
scripts/blender/bld_foundry.py - Ticket 31b - the Foundry Annex (bld_foundry).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_foundry.py

  node scripts/convert-3d-model.js assets/models/bld_foundry.glb

A heavy 7 u wide x 9 u deep industrial gothic hall. T0134 look pass: battered
plinth, string course + eaves cornice, battered corner piers with sloped caps,
a sawtooth slate roof (three bays) with ridge caps, twin iron smokestacks with
corbel rings + sloped caps, a voussoir-arch loading door, a framed glowing
furnace grate, an iron coal hopper and moss at the base. Front = Blender -Y.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_foundry"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16,
             "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 7 wide (X) x 9 deep (Y)
    b.add(K.taper(3.60, 4.60, 3.54, 4.54, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) hall walls to 2.0 + string course + eaves cornice
    b.add(K.cube(3.5, 4.5, 0.93), "stone", K.at(0.0, 0.0, 1.07))
    b.add(K.cube(3.56, 4.56, 0.06), "stone_dark", K.at(0.0, 0.0, 1.36))
    b.add(K.taper(3.52, 4.52, 3.57, 4.57, 1.88, 2.02), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 2) battered corner piers with sloped caps (the old flat pilasters)
    for sx in (-3.45, 3.45):
        for sy in (-4.45, 4.45):
            K.buttress(b, sx, sy, 2.02, hw=0.18, hd=0.18)
    # 3) sawtooth slate roof: three gable bays, ridges along the depth (Y)
    for xoff in (-2.32, 0.0, 2.32):
        b.add(K.gable_y(2.35, 9.1, 0.85), "roof_slate", K.at(xoff, 0.0, 2.02))
        b.add(K.cube(0.08, 4.3, 0.05), "stone_dark", K.at(xoff, 0.0, 2.89))
    # 4) twin iron smokestacks: battered skirt, shaft, corbel rings + sloped cap
    for cx in (-1.7, 1.7):
        b.add(K.taper(0.36, 0.36, 0.30, 0.30, 2.02, 2.5), "stone_dark",
              K.at(cx, 2.8, 0.0))
        b.add(K.prism(0.3, 0.26, 2.5, 4.6, 6, cx=cx, cy=2.8), "metal")
        b.add(K.prism(0.32, 0.32, 3.4, 3.56, 6, cx=cx, cy=2.8), "stone_dark")
        b.add(K.taper(0.40, 0.40, 0.30, 0.30, 4.6, 4.86), "stone_dark",
              K.at(cx, 2.8, 0.0))
    # 5) wide double loading doors on the front left: frame + voussoir arch + leaves
    b.add(K.cube(0.98, 0.10, 0.98), "stone_dark", K.at(-1.7, -4.51, 0.98))
    K.arch(b, -1.7, -4.58, 1.15, 0.5, hw=0.10, wy=0.07)
    b.add(K.cube(0.33, 0.06, 0.72), "wood", K.at(-2.03, -4.57, 0.74))
    b.add(K.cube(0.33, 0.06, 0.72), "wood", K.at(-1.37, -4.57, 0.74))
    b.add(K.taper(0.62, 0.16, 0.56, 0.13, 0.0, 0.07), "stone_dark", K.at(-1.7, -4.53, 0.0))
    # 6) glowing furnace grate centred on the front, framed, with metal bars
    b.add(K.cube(1.02, 0.12, 0.86), "stone_dark", K.at(0.35, -4.50, 0.98))
    b.add(K.cube(0.72, 0.06, 0.54), "ember", K.at(0.35, -4.56, 0.98))
    for bx in (-0.24, -0.05, 0.14, 0.33):
        b.add(K.cube(0.03, 0.05, 0.58), "metal", K.at(0.35 + bx + 0.09, -4.59, 0.98))
    b.add(K.cube(1.12, 0.14, 0.10), "stone_dark", K.at(0.35, -4.50, 0.42))
    # 7) narrow glowing vent slits down the sides, framed
    for sx in (-3.54, 3.54):
        for sy in (-2.2, 0.0, 2.2):
            b.add(K.cube(0.06, 0.22, 0.44), "stone_dark", K.at(sx, sy, 1.42))
            b.add(K.cube(0.04, 0.15, 0.35), "ember", K.at(sx + (-0.02 if sx < 0 else 0.02), sy, 1.42))
    # 8) iron coal hopper on the right flank (hoppered box + legs)
    b.add(K.cube(0.42, 0.42, 0.34), "metal", K.at(2.9, 1.6, 2.55))
    b.add(K.taper(0.28, 0.28, 0.42, 0.42, 2.21, 2.38), "metal", K.at(2.9, 1.6, 0.0))
    for lx in (-0.36, 0.36):
        b.add(K.cube(0.05, 0.05, 0.7), "stone_dark", K.at(2.9 + lx, 1.6, 1.51))
    # 9) a dark roof vent on the front wall
    b.add(K.cube(0.2, 0.05, 0.3), "hollow", K.at(2.6, -4.51, 1.45))
    # 10) moss at the base
    K.moss_tuft(b, -3.3, -4.0, 0.24, 0.24, 0.06, 0.22)
    K.moss_tuft(b, 3.2, 3.6, 0.22, 0.30, 0.05, 0.18)
    K.moss_tuft(b, -2.6, 4.4, 0.16, 0.06, 0.40, 0.14)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
