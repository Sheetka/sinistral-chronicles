"""
scripts/blender/bld_inn.py - Ticket 31 - the Walled Lamp Inn (bld_inn).

Scripted modelling only (D140 pattern, follows town_elcid.py):

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_inn.py

then embed for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/bld_inn.glb

What it builds (bible 14.5, Ticket 31 / T0134 look pass):
  * `bld_inn` - ONE flat-shaded mesh, origin on the ground at the centre of the
    footprint, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit, the
    doorway on the front (Blender -Y = the game's camera-facing side):
    a two-storey gothic inn 6 u wide x 5 u deep (~3.4 u tall) - battered
    plinth, rubble-stone ground floor with a proud string course, jettied
    timber upper floor on corbels, a steep slate gable roof with ridge cap +
    two framed gable dormers, a stone chimney with corbel ring + sloped cap,
    a voussoir-arch doorway with keystone over the iron-strapped timber
    double door, a hanging lamp sign, framed ember windows and moss at the
    base.
  * named materials = tint slots: `stone`, `stone_dark`, `wood`, `ember`,
    `roof_slate`, `metal`, `moss` (the game swaps every material by name for
    the palette colour)

Blender axes: X = the inn's LEFT, -Y = its FRONT, +Z = up.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_inn"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134), 6 wide (X) x 5 deep (Y)
    b.add(K.taper(3.10, 2.60, 3.04, 2.54, 0.00, 0.14), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 1) rubble-stone ground floor + proud string course
    b.add(K.cube(3.0, 2.5, 0.68), "stone", K.at(0.0, 0.0, 0.82))
    b.add(K.cube(3.06, 2.56, 0.06), "stone_dark", K.at(0.0, 0.0, 1.20))
    # 2) jettied timber upper floor (overhangs the front) + corbels under it
    b.add(K.cube(2.9, 2.65, 0.5), "wood", K.at(0.0, -0.15, 2.0))
    for cx in (-2.3, -0.8, 0.8, 2.3):
        b.add(K.cube(0.14, 0.12, 0.22), "stone_dark", K.at(cx, -2.52, 1.62))
    # 3) steep slate roof (ridge along X) + gable end walls + ridge cap
    b.add(K.gable(6.2, 5.35, 1.05), "roof_slate", K.at(0.0, -0.12, 2.25))
    for gx in (-2.9, 2.9):
        b.add(K.cube(0.14, 2.3, 0.5), "wood", K.at(gx, -0.12, 2.72))
    b.add(K.cube(2.95, 0.08, 0.05), "stone_dark", K.at(0.0, -0.12, 3.33))
    # 4) two gable dormers on the roof, each with a framed ember window
    for dx in (-1.5, 1.5):
        b.add(K.cube(0.55, 0.42, 0.35), "wood", K.at(dx, -0.9, 3.05))
        b.add(K.cube(0.62, 0.48, 0.10), "roof_slate", K.at(dx, -0.9, 3.35))
        b.add(K.cube(0.22, 0.04, 0.18), "stone_dark", K.at(dx, -1.13, 3.05))
        b.add(K.cube(0.15, 0.022, 0.13), "ember", K.at(dx, -1.15, 3.05))
    # 5) big stone chimney (right rear): shaft, corbel ring, sloped cap
    b.add(K.cube(0.21, 0.21, 0.70), "stone_dark", K.at(1.7, 1.5, 3.4))
    b.add(K.cube(0.30, 0.30, 0.08), "stone", K.at(1.7, 1.5, 4.10))
    b.add(K.taper(0.34, 0.34, 0.19, 0.19, 4.14, 4.30), "stone_dark", K.at(1.7, 1.5, 0.0))
    # 6) doorway: recessed surround, voussoir arch + keystone, timber double
    #    door with iron straps, two battered threshold steps
    b.add(K.cube(0.74, 0.10, 1.02), "stone_dark", K.at(0.0, -2.52, 0.96))
    K.arch(b, 0.0, -2.59, 0.92, 0.42, hw=0.09, wy=0.06)
    b.add(K.cube(0.26, 0.06, 0.80), "wood", K.at(-0.14, -2.58, 0.80))
    b.add(K.cube(0.26, 0.06, 0.80), "wood", K.at(0.14, -2.58, 0.80))
    b.add(K.cube(0.54, 0.05, 0.05), "metal", K.at(0.0, -2.60, 0.48))
    b.add(K.cube(0.54, 0.05, 0.05), "metal", K.at(0.0, -2.60, 1.05))
    b.add(K.taper(0.58, 0.15, 0.52, 0.13, 0.0, 0.07), "stone_dark", K.at(0.0, -2.55, 0.0))
    b.add(K.taper(0.68, 0.20, 0.58, 0.15, 0.0, 0.03), "stone_dark", K.at(0.0, -2.58, 0.0))
    # 7) hanging lamp sign over the door (bracket + warm lamp)
    b.add(K.cube(0.05, 0.05, 0.42), "wood", K.at(1.0, -2.62, 1.55))
    b.add(K.cube(0.05, 0.42, 0.05), "wood", K.at(1.0, -2.83, 1.75))
    b.add(K.cube(0.11, 0.11, 0.16), "ember", K.at(1.0, -2.83, 1.58))
    # 8) windows: framed warm pair on the upper front + framed ground-floor sides
    for wx in (-1.7, 1.7):
        K.frame_win(b, wx, -2.83, 2.05, 0.30, 0.24)
    for sy in (0.6, -0.9):
        b.add(K.cube(0.06, 0.5, 0.44), "stone_dark", K.at(-3.08, sy, 0.82))
        b.add(K.cube(0.04, 0.38, 0.34), "ember", K.at(-3.11, sy, 0.82))
    # 9) moss at the wall base
    K.moss_tuft(b, -2.6, -2.54, 0.22, 0.18, 0.05, 0.17)
    K.moss_tuft(b, 2.4, 2.4, 0.18, 0.06, 0.30, 0.14)
    K.moss_tuft(b, -1.2, 2.5, 0.20, 0.05, 0.16, 0.12)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)