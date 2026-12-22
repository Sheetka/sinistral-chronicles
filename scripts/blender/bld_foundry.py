"""
scripts/blender/bld_foundry.py - Ticket 31b - the Foundry Annex (bld_foundry).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_foundry.py

  node scripts/convert-3d-model.js assets/models/bld_foundry.glb

A heavy 7 u wide x 9 u deep industrial gothic hall (1.9 u+ walls): dark stone
masonry with corner pilasters, a sawtooth slate roof (three bays), twin riveted
iron smokestacks at the back, a glowing orange furnace grate, an iron coal
hopper and wide double loading doors on the front (Blender -Y).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_foundry"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # plinth + hall, 7 wide (X) x 9 deep (Y), walls to 1.9 u
    b.add(K.cube(3.56, 4.56, 0.1), "stone_dark", K.at(0.0, 0.0, 0.1))
    b.add(K.cube(3.5, 4.5, 0.9), "stone", K.at(0.0, 0.0, 1.0))
    # dark stone corner pilasters
    for sx in (-3.45, 3.45):
        for sy in (-4.45, 4.45):
            b.add(K.cube(0.18, 0.18, 0.95), "stone_dark", K.at(sx, sy, 0.95))
    # sawtooth slate roof: three gable bays, ridges along the depth (Y)
    for xoff in (-2.32, 0.0, 2.32):
        b.add(K.gable_y(2.35, 9.1, 0.85), "roof_slate", K.at(xoff, 0.0, 1.9))
    # twin riveted iron smokestacks at the back + cap rings
    for cx in (-1.7, 1.7):
        b.add(K.prism(0.3, 0.26, 1.9, 4.5, 6, cx=cx, cy=2.8), "metal")
        b.add(K.prism(0.36, 0.36, 4.5, 4.78, 6, cx=cx, cy=2.8), "stone_dark")
        b.add(K.prism(0.32, 0.32, 3.1, 3.24, 6, cx=cx, cy=2.8), "stone_dark")
    # wide double loading doors on the front left (frame + two wood leaves)
    b.add(K.cube(0.86, 0.09, 0.86), "stone_dark", K.at(-1.7, -4.46, 0.82))
    b.add(K.cube(0.33, 0.06, 0.72), "wood", K.at(-2.03, -4.52, 0.74))
    b.add(K.cube(0.33, 0.06, 0.72), "wood", K.at(-1.37, -4.52, 0.74))
    # glowing orange furnace grate centred on the front, with metal bars
    b.add(K.cube(0.92, 0.1, 0.72), "stone_dark", K.at(0.35, -4.46, 0.86))
    b.add(K.cube(0.72, 0.06, 0.54), "ember", K.at(0.35, -4.52, 0.86))
    for bx in (-0.24, -0.05, 0.14, 0.33):
        b.add(K.cube(0.03, 0.05, 0.58), "metal", K.at(0.35 + bx + 0.09, -4.55, 0.86))
    # narrow glowing vent slits down the sides
    for sx in (-3.52, 3.52):
        for sy in (-2.2, 0.0, 2.2):
            b.add(K.cube(0.05, 0.16, 0.36), "ember", K.at(sx, sy, 1.25))
    # iron coal hopper on the right flank (hoppered box + legs)
    b.add(K.cube(0.42, 0.42, 0.34), "metal", K.at(2.9, 1.6, 2.35))
    b.add(K.cube(0.28, 0.28, 0.26), "metal", K.at(2.9, 1.6, 1.85))
    for lx in (-0.36, 0.36):
        b.add(K.cube(0.05, 0.05, 0.5), "stone_dark", K.at(2.9 + lx, 1.6, 1.3))
    # a dark roof vent / chimney shadow slot on the front wall
    b.add(K.cube(0.2, 0.05, 0.3), "hollow", K.at(2.6, -4.51, 1.45))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
