"""
scripts/blender/bld_apothecary.py - Ticket 31b - the Apothecary (bld_apothecary).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_apothecary.py

  node scripts/convert-3d-model.js assets/models/bld_apothecary.glb

A 5 u x 5 u crooked timber-and-stone shop: stone ground floor, a jettied timber
upper storey under a steep, slightly tilted slate roof, a warm stone chimney, an
attached glass-paned greenhouse lean-to on the right flank and an herb drying
rack under the front eaves. Doorway on the front (Blender -Y).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_apothecary"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "moss", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "moss": 0.36, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # stone plinth + ground floor, 5 wide (X) x 5 deep (Y)
    b.add(K.cube(2.56, 2.56, 0.08), "stone_dark", K.at(0.0, 0.0, 0.08))
    b.add(K.cube(2.5, 2.5, 0.7), "stone", K.at(0.0, 0.0, 0.78))
    # jettied timber upper storey
    b.add(K.cube(2.42, 2.42, 0.5), "wood", K.at(0.0, 0.0, 1.98))
    # steep crooked slate roof, tilted a little about the Y axis
    roof_m = K.at(0.0, 0.0, 2.48) @ K.Matrix.Rotation(0.07, 4, "Y")
    b.add(K.gable(5.15, 5.2, 1.3), "roof_slate", roof_m)
    # warm stone chimney
    b.add(K.cube(0.3, 0.3, 0.72), "stone_dark", K.at(1.5, 1.5, 3.25))
    b.add(K.cube(0.37, 0.37, 0.09), "stone", K.at(1.5, 1.5, 4.05))
    # greenhouse lean-to on the right flank (posts + panes + slate lid)
    for py in (-1.32, 1.32):
        b.add(K.cube(0.05, 0.05, 0.92), "wood", K.at(3.0, py, 0.92))
    b.add(K.cube(0.03, 1.36, 0.82), "hollow", K.at(3.16, 0.0, 0.96))
    b.add(K.cube(0.03, 1.36, 0.82), "hollow", K.at(2.72, 0.0, 0.96))
    b.add(K.cube(0.5, 1.5, 0.05), "roof_slate", K.at(2.94, 0.0, 1.92))
    # herb drying rack under the front eaves (poles + hanging bundles)
    for px in (-1.9, 1.9):
        b.add(K.cube(0.05, 0.05, 0.45), "wood", K.at(px, -2.62, 1.6))
    b.add(K.cube(2.0, 0.04, 0.04), "wood", K.at(0.0, -2.62, 2.05))
    for hx in (-1.2, 0.0, 1.2):
        b.add(K.cube(0.1, 0.08, 0.16), "moss", K.at(hx, -2.62, 1.88))
    # arched doorway: stone frame + wood door + lintel
    b.add(K.cube(0.56, 0.07, 0.62), "stone_dark", K.at(0.0, -2.52, 0.6))
    b.add(K.cube(0.4, 0.05, 0.52), "wood", K.at(0.0, -2.56, 0.55))
    b.add(K.cube(0.7, 0.1, 0.09), "stone_dark", K.at(0.0, -2.53, 1.26))
    # warm upper windows on the front + one side
    for wx in (-1.32, 1.32):
        b.add(K.cube(0.4, 0.05, 0.44), "stone_dark", K.at(wx, -2.4, 1.98))
        b.add(K.cube(0.28, 0.03, 0.34), "ember", K.at(wx, -2.43, 1.98))
    b.add(K.cube(0.05, 0.4, 0.44), "ember", K.at(-2.44, 0.6, 1.98))
    # ground floor shop window (dim, wood shutter)
    b.add(K.cube(0.4, 0.05, 0.42), "hollow", K.at(-1.4, -2.52, 0.86))
    b.add(K.cube(0.1, 0.05, 0.46), "wood", K.at(-1.7, -2.53, 0.86))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
